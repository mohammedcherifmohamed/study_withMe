// DOM Elements
const timerDisplay = {
    minutes: document.getElementById('minutes'),
    seconds: document.getElementById('seconds')
};
const timerControls = {
    start: document.getElementById('start-timer'),
    pause: document.getElementById('pause-timer'),
    reset: document.getElementById('reset-timer')
};
const timeOptions = document.querySelectorAll('.time-option');
const volumeSliders = document.querySelectorAll('.volume-slider');
const soundUpload = document.getElementById('sound-upload');
const bgUpload = document.getElementById('bg-upload');
const bgThumbnails = document.querySelectorAll('.bg-thumbnail');
const themeToggle = document.querySelector('.theme-toggle');
const sidebar = document.querySelector('.sidebar');
const sidebarToggle = document.createElement('button');

// Add sidebar toggle button
sidebarToggle.className = 'sidebar-toggle';
sidebarToggle.innerHTML = '<i class="fas fa-bars"></i>';
document.querySelector('.app-container').appendChild(sidebarToggle);

// Set default background
const defaultBg = document.querySelector('.bg-thumbnail');
if (defaultBg) {
    defaultBg.classList.add('active');
    const bgSource = defaultBg.dataset.source || defaultBg.style.backgroundImage.slice(4, -1).replace(/["']/g, '');
    const isVideo = defaultBg.dataset.isVideo === 'true';
    setBackground(bgSource, isVideo);
}

// Timer State
let timerState = {
    timeLeft: 25 * 60, // 25 minutes in seconds
    isRunning: false,
    timerId: null,
    isWorkPeriod: true,
    studyTime: 25,
    breakTime: 5,
    roundsCompleted: 0
};

// Sound State
let sounds = {};

// Timer Functions
function updateTimerDisplay() {
    const minutes = Math.floor(timerState.timeLeft / 60);
    const seconds = timerState.timeLeft % 60;
    timerDisplay.minutes.textContent = minutes.toString().padStart(2, '0');
    timerDisplay.seconds.textContent = seconds.toString().padStart(2, '0');
}

function updateTimerMode() {
    const modeText = document.getElementById('timer-mode-text');
    if (timerState.isWorkPeriod) {
        modeText.textContent = 'Study Time';
        modeText.style.color = '#4CAF50';
    } else {
        modeText.textContent = 'Break Time';
        modeText.style.color = '#2196F3';
    }
}

function updateRoundCounter() {
    document.getElementById('round-number').textContent = timerState.roundsCompleted;
}

function startTimer() {
    if (timerState.isRunning) return;

    timerState.isRunning = true;

    // Save real start time
    timerState.startTime = Date.now();
    timerState.duration = timerState.timeLeft;

    timerState.timerId = setInterval(() => {
        const elapsed = Math.floor((Date.now() - timerState.startTime) / 1000);
        timerState.timeLeft = timerState.duration - elapsed;

        if (timerState.timeLeft <= 0) {
            timerState.timeLeft = 0;
            updateTimerDisplay();
            clearInterval(timerState.timerId);
            timerState.isRunning = false;

            playNotification(timerState.isWorkPeriod);

            if (timerState.isWorkPeriod) {
                timerState.roundsCompleted++;
                updateRoundCounter();
                timerState.isWorkPeriod = false;
                setTimer(timerState.breakTime);
            } else {
                timerState.isWorkPeriod = true;
                setTimer(timerState.studyTime);
            }

            updateTimerMode();
            startTimer();
            return;
        }

        updateTimerDisplay();
    }, 250); // faster tick for smooth updates
}

function pauseTimer() {
    if (!timerState.isRunning) return;

    clearInterval(timerState.timerId);

    const elapsed = Math.floor((Date.now() - timerState.startTime) / 1000);
    timerState.timeLeft = timerState.duration - elapsed;

    timerState.isRunning = false;
}


function resetTimer() {
    clearInterval(timerState.timerId);
    timerState.isRunning = false;
    if (timerState.isWorkPeriod) {
        timerState.timeLeft = timerState.studyTime * 60;
    } else {
        timerState.timeLeft = timerState.breakTime * 60;
    }
    updateTimerDisplay();
}

function setTimer(minutes) {
    clearInterval(timerState.timerId);
    timerState.isRunning = false;
    timerState.timeLeft = minutes * 60;
    updateTimerDisplay();
}


// Sound Functions
function initializeSound(element) {
    const audio = element.querySelector('audio');
    const slider = element.querySelector('.volume-slider');
    const status = element.querySelector('.sound-status');
    const soundUrl = element.dataset.soundUrl;

    // Create toggle button
    const toggleBtn = document.createElement('button');
    toggleBtn.className = 'sound-toggle';
    toggleBtn.innerHTML = '<i class="fas fa-play"></i>';
    element.insertBefore(toggleBtn, slider);

    // Set up audio source with proper looping
    audio.src = soundUrl;
    audio.loop = true;
    audio.preload = 'metadata';

    // Update status to loading
    status.className = 'sound-status loading';

    // Handle successful loading
    audio.addEventListener('canplaythrough', () => {
        status.className = 'sound-status ready';
        slider.disabled = false;
        audio.volume = slider.value / 100;
    });

    // Handle loading error with retry logic
    let retryCount = 0;
    const maxRetries = 3;

    const handleError = (err) => {
        console.error('Error with sound playback:', err);
        if (retryCount < maxRetries) {
            retryCount++;
            console.log(`Retrying sound load (attempt ${retryCount}/${maxRetries})...`);
            setTimeout(() => {
                audio.load();
            }, 1000 * retryCount);
        } else {
            status.className = 'sound-status error';
            console.error('Failed to load sound after multiple attempts:', soundUrl);
        }
    };

    audio.addEventListener('error', handleError);

    // Ensure proper looping
    audio.addEventListener('ended', () => {
        if (!audio.paused) {
            audio.currentTime = 0;
            audio.play().catch(handleError);
        }
    });

    // Toggle button functionality
    toggleBtn.addEventListener('click', () => {
        if (audio.paused) {
            audio.play().then(() => {
                toggleBtn.innerHTML = '<i class="fas fa-pause"></i>';
            }).catch(handleError);
        } else {
            audio.pause();
            toggleBtn.innerHTML = '<i class="fas fa-play"></i>';
        }
    });

    // Volume control without auto-play
    slider.addEventListener('input', (e) => {
        const volume = e.target.value / 100;
        audio.volume = volume;
    });

    // Monitor playback state
    audio.addEventListener('play', () => {
        console.log('Sound playback started:', soundUrl);
        toggleBtn.innerHTML = '<i class="fas fa-pause"></i>';
    });

    audio.addEventListener('pause', () => {
        console.log('Sound playback paused:', soundUrl);
        toggleBtn.innerHTML = '<i class="fas fa-play"></i>';
    });

    // Start loading the audio
    audio.load();
}

function handleCustomSoundUpload(file) {
    const soundGrid = document.querySelector('.sound-grid');
    const soundItem = document.createElement('div');
    soundItem.className = 'sound-item';

    const audioUrl = URL.createObjectURL(file);

    soundItem.innerHTML = `
        <button class="remove-btn">
            <i class="fas fa-times"></i>
        </button>
        <div class="sound-icon">
            <i class="fas fa-music"></i>
        </div>
        <p>${file.name}</p>
        <div class="sound-status"></div>
        <input type="range" min="0" max="100" value="50" class="volume-slider" disabled>
        <audio preload="none" loop crossorigin="anonymous"></audio>
    `;

    soundGrid.appendChild(soundItem);
    soundItem.dataset.soundUrl = audioUrl;
    initializeSound(soundItem);
}

// Background Functions
function setBackground(source, isVideo = false) {
    const existingVideo = document.querySelector('.video-bg');
    if (existingVideo) {
        existingVideo.remove();
    }

    if (isVideo) {
        const video = document.createElement('video');
        video.className = 'video-bg';
        video.src = source;
        video.autoplay = true;
        video.loop = true;
        video.muted = true;
        document.body.insertBefore(video, document.body.firstChild);
        document.body.style.backgroundImage = 'none';
    } else {
        document.body.style.backgroundImage = `url('${source}')`;
    }
}

function handleBackgroundUpload(file) {
    const imageUrl = URL.createObjectURL(file);
    const isVideo = file.type.startsWith('video/');
    setBackground(imageUrl, isVideo);

    // Add new thumbnail
    const thumbnailsContainer = document.querySelector('.background-thumbnails');
    const bgItem = document.createElement('div');
    bgItem.className = 'bg-item';

    const thumbnail = document.createElement('div');
    thumbnail.className = 'bg-thumbnail';

    // Create thumbnail from video or image
    if (isVideo) {
        const video = document.createElement('video');
        video.src = imageUrl;
        video.addEventListener('loadeddata', () => {
            const canvas = document.createElement('canvas');
            canvas.width = video.videoWidth;
            canvas.height = video.videoHeight;
            canvas.getContext('2d').drawImage(video, 0, 0);
            thumbnail.style.backgroundImage = `url(${canvas.toDataURL()})`;
        });
    } else {
        thumbnail.style.backgroundImage = `url('${imageUrl}')`;
    }

    // Add remove button
    const removeBtn = document.createElement('button');
    removeBtn.className = 'remove-btn';
    removeBtn.innerHTML = '<i class="fas fa-times"></i>';

    bgItem.appendChild(thumbnail);
    bgItem.appendChild(removeBtn);
    thumbnailsContainer.appendChild(bgItem);

    // Update active state
    document.querySelector('.bg-thumbnail.active')?.classList.remove('active');
    thumbnail.classList.add('active');

    // Store background type
    thumbnail.dataset.isVideo = isVideo;
    thumbnail.dataset.source = imageUrl;
}

// Notification Sound - Initialize audio elements for better reliability
const notificationSounds = {
    workComplete: new Audio('notification.mp3'),
    breakComplete: new Audio('notification.mp3')
};

// Preload notification sounds
notificationSounds.workComplete.preload = 'auto';
notificationSounds.breakComplete.preload = 'auto';
notificationSounds.workComplete.volume = 0.7;
notificationSounds.breakComplete.volume = 0.7;

function playNotification(isWorkComplete = true) {
    const audio = isWorkComplete ? notificationSounds.workComplete : notificationSounds.breakComplete;

    // Reset audio to beginning in case it was played before
    audio.currentTime = 0;

    // Play with error handling
    audio.play()
        .then(() => {
            console.log(`Notification played: ${isWorkComplete ? 'Work Complete' : 'Break Complete'}`);
        })
        .catch(err => {
            console.error('Error playing notification:', err);
            // Fallback: try to create a new audio instance
            const fallbackAudio = new Audio(audio.src);
            fallbackAudio.volume = 0.7;
            fallbackAudio.play().catch(e => console.error('Fallback notification also failed:', e));
        });
}

// Event Listeners
timerControls.start.addEventListener('click', startTimer);
timerControls.pause.addEventListener('click', pauseTimer);
timerControls.reset.addEventListener('click', resetTimer);

// Study time options
document.querySelectorAll('.study-time').forEach(option => {
    option.addEventListener('click', () => {
        // Only allow changing if in study mode and timer is not running
        if (timerState.isWorkPeriod && !timerState.isRunning) {
            document.querySelectorAll('.study-time').forEach(btn => btn.classList.remove('active'));
            option.classList.add('active');
            timerState.studyTime = parseInt(option.dataset.time);
            setTimer(timerState.studyTime);
        }
    });
});

// Break time options
document.querySelectorAll('.break-time').forEach(option => {
    option.addEventListener('click', () => {
        // Only allow changing if in break mode and timer is not running
        if (!timerState.isWorkPeriod && !timerState.isRunning) {
            document.querySelectorAll('.break-time').forEach(btn => btn.classList.remove('active'));
            option.classList.add('active');
            timerState.breakTime = parseInt(option.dataset.time);
            setTimer(timerState.breakTime);
        } else if (timerState.isWorkPeriod) {
            // If in study mode, just update the break time preference
            document.querySelectorAll('.break-time').forEach(btn => btn.classList.remove('active'));
            option.classList.add('active');
            timerState.breakTime = parseInt(option.dataset.time);
        }
    });
});

document.querySelectorAll('.sound-item').forEach(initializeSound);

soundUpload.addEventListener('change', (e) => {
    if (e.target.files[0]) {
        handleCustomSoundUpload(e.target.files[0]);
    }
});

bgUpload.addEventListener('change', (e) => {
    if (e.target.files[0]) {
        handleBackgroundUpload(e.target.files[0]);
    }
});

bgThumbnails.forEach(thumbnail => {
    thumbnail.addEventListener('click', () => {
        document.querySelector('.bg-thumbnail.active')?.classList.remove('active');
        thumbnail.classList.add('active');
        const isVideo = thumbnail.dataset.isVideo === 'true';
        setBackground(thumbnail.dataset.source || thumbnail.style.backgroundImage.slice(4, -1).replace(/["']/g, ''), isVideo);
    });
});

// Dark/Light theme toggle
let isDark = true;
themeToggle.addEventListener('click', () => {
    isDark = !isDark;
    document.body.style.setProperty('--overlay-color',
        isDark ? 'rgba(0, 0, 0, 0.5)' : 'rgba(255, 255, 255, 0.5)');
    themeToggle.innerHTML = isDark ?
        '<i class="fas fa-moon"></i>' :
        '<i class="fas fa-sun"></i>';
});

// Remove functionality
document.addEventListener('click', (e) => {
    if (e.target.closest('.remove-btn')) {
        const removeBtn = e.target.closest('.remove-btn');
        const item = removeBtn.closest('.sound-item, .bg-item');

        if (item.classList.contains('sound-item')) {
            // Stop and remove sound
            const audio = item.querySelector('audio');
            audio.pause();
            audio.currentTime = 0; // Reset time before removing
            delete sounds[audio.src];
            item.remove();
        } else if (item.classList.contains('bg-item')) {
            // Remove background if it's active
            const thumbnail = item.querySelector('.bg-thumbnail');
            if (thumbnail.classList.contains('active')) {
                const nextBg = document.querySelector('.bg-thumbnail:not(.active)');
                if (nextBg) {
                    nextBg.classList.add('active');
                    const isVideo = nextBg.dataset.isVideo === 'true';
                    setBackground(nextBg.dataset.source, isVideo);
                }
            }
            item.remove();
        }
    }
});

// Sidebar toggle functionality
let isSidebarVisible = true;
sidebarToggle.addEventListener('click', () => {
    isSidebarVisible = !isSidebarVisible;
    sidebar.style.transform = isSidebarVisible ? 'translateX(0)' : 'translateX(-100%)';
    sidebarToggle.style.transform = isSidebarVisible ? 'translateX(0)' : 'translateX(10px)';
});

// Initialize
updateTimerDisplay();
updateTimerMode();
updateRoundCounter();

// Initialize timerupdateTimerDisplay(); 