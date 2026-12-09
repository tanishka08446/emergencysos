/* ========================================================
   AURA v2 — Main Application Logic
   Sound detection, camera, hospitals, alerts, contacts,
   Background persistence, Multi-channel SOS, Shutdown safety
   ======================================================== */

// ==================== STATE ====================
let isArmed = false;
let detector = null;
let alarm = new AlarmSystem();
let countdownTimer = null;
let countdownVal = 10;
let countdownDuration = parseInt(localStorage.getItem('aura_cd') || '10');
let autoSendThreshold = parseInt(localStorage.getItem('aura_auto_send_threshold') || '3');
let autoSendCount = parseInt(localStorage.getItem('aura_auto_send_count') || '0');
let sensitivity = parseInt(localStorage.getItem('aura_sens') || '65');
let medicalInfo = localStorage.getItem('aura_med') || '';
let userName = localStorage.getItem('aura_username') || '';
let contacts = JSON.parse(localStorage.getItem('aura_contacts') || '[]');
let alertHistory = JSON.parse(localStorage.getItem('aura_hist') || '[]');
let autoArm = localStorage.getItem('aura_autoarm') !== 'false'; // default ON
let instantSos = localStorage.getItem('aura_instant_sos') !== 'false'; // default ON
let currentLoc = {
    lat: parseFloat(localStorage.getItem('aura_last_lat')) || null,
    lng: parseFloat(localStorage.getItem('aura_last_lng')) || null,
    updatedAt: localStorage.getItem('aura_last_loc_time') || null
};
let camFacingMode = 'user';
let dbInstance = null;

// Server URL & Automated emergency recording state
let auraServerUrl = localStorage.getItem('aura_server_url') || '';
let isEmergencyRecording = false;
let lowBatterySosFired = false;
let locationHeartbeatInterval = null;

// Automated Gateway Configurations (No hard-coded tokens in client!)
let discordEnabled = localStorage.getItem('aura_discord_enabled') === 'true';
let discordWebhook = localStorage.getItem('aura_discord_webhook') || '';

let twilioEnabled = localStorage.getItem('aura_twilio_enabled') === 'true';
let twilioSid = localStorage.getItem('aura_twilio_sid') || '';
let twilioToken = localStorage.getItem('aura_twilio_token') || '';
let twilioFrom = localStorage.getItem('aura_twilio_from') || '';

let telegramEnabled = localStorage.getItem('aura_telegram_enabled') !== 'false';
let telegramToken = localStorage.getItem('aura_telegram_token') || '';
let telegramChat = localStorage.getItem('aura_telegram_chat') || '';

// Hospital filters & database state
let hospSearchQuery = '';
let hospSelectedCity = '';
let hospSelectedState = '';
let hospActivePills = { trauma: false, avail: false, govt: false, pvt: false, cardio: false, dental: false, physio: false, neuro: false, eye: false, pediatric: false, gyneco: false, ortho: false };
let hospitalsDb = [];
let syncTimeTimer = null;
let lastSyncSeconds = 0;
let simulationInterval = null;

// Police filters & database state
let policeSearchQuery = '';
let policeSelectedCity = '';
let policeSelectedState = '';
let policeActivePills = { metro: false, district: false, highway: false, cyber: false, women: false };
let policeStationsDb = [];
let policeSyncTimer = null;
let lastPoliceSyncSeconds = 0;
let accidentSearchQuery = '';

// Camera
let camStream = null;
let mediaRecorder = null;
let recordedChunks = [];
let isRecording = false;
let recordings = JSON.parse(localStorage.getItem('aura_recs') || '[]');

// Waveform canvas
let waveCtx = null;
let waveCanvas = null;

// ==================== INIT ====================
document.addEventListener('deviceready', () => {
    console.log('AURA Native: Device Ready');

    // Request background location + SMS + mic permissions on native Android
    if (!localStorage.getItem('aura_permissions_shown')) {
        const modal = document.getElementById('onboarding-modal');
        if (modal) modal.classList.remove('hidden');
    }

    // Initialize Cordova battery & background hooks
    initBatteryAndShutdownMonitor();

    // Auto-arm in background if enabled
    if (autoArm && !isArmed) {
        arm();
    }
}, false);

window.requestInitialPermissions = function() {
    if (window.cordova && cordova.plugins && cordova.plugins.permissions) {
        const permissions = cordova.plugins.permissions;
        const required = [
            permissions.SEND_SMS,
            permissions.ACCESS_FINE_LOCATION,
            permissions.ACCESS_COARSE_LOCATION,
            permissions.ACCESS_BACKGROUND_LOCATION,
            permissions.CAMERA,
            permissions.RECORD_AUDIO,
            permissions.READ_CONTACTS,
            permissions.READ_CALENDAR
        ].filter(Boolean);

        permissions.requestPermissions(required, () => {
            console.log('AURA Native: Permissions granted via onboarding');
            localStorage.setItem('aura_permissions_shown', 'true');
            const modal = document.getElementById('onboarding-modal');
            if (modal) modal.classList.add('hidden');
            if (typeof toast === 'function') toast('Permissions configured successfully!');
        }, err => {
            console.warn('AURA Native: Permissions denied via onboarding', err);
            localStorage.setItem('aura_permissions_shown', 'true');
            const modal = document.getElementById('onboarding-modal');
            if (modal) modal.classList.add('hidden');
            if (typeof toast === 'function') toast('Some permissions denied. App features may be limited.');
        });
    } else {
        localStorage.setItem('aura_permissions_shown', 'true');
        const modal = document.getElementById('onboarding-modal');
        if (modal) modal.classList.add('hidden');
    }
};

document.addEventListener('DOMContentLoaded', () => {
    // Load settings
    document.getElementById('cd-setting').textContent = countdownDuration;
    document.getElementById('sensitivity-slider').value = sensitivity;
    document.getElementById('medical-info').value = medicalInfo;
    document.getElementById('thresh-pct').textContent = sensitivity + '%';
    document.getElementById('user-name-input').value = userName;
    document.getElementById('server-url-input').value = auraServerUrl;

    // Settings listeners
    document.getElementById('medical-info').addEventListener('input', e => {
        medicalInfo = e.target.value;
        localStorage.setItem('aura_med', medicalInfo);
    });

    document.getElementById('user-name-input').addEventListener('input', e => {
        userName = e.target.value.trim();
        localStorage.setItem('aura_username', userName);
    });

    // HTTPS warning for mobile / secure context check (skip if cordova)
    if (!window.isSecureContext && !window.cordova) {
        const secureBanner = document.getElementById('secure-warn-banner');
        if (secureBanner) {
            secureBanner.classList.remove('hidden');
        }
        if (/Android|iPhone|iPad|iPod/i.test(navigator.userAgent)) {
            toast('⚠️ Open via HTTPS for microphone & camera to work on phone');
        }
    }

    // Auto-arm toggle init
    document.getElementById('autoarm-toggle').checked = autoArm;
    document.getElementById('instant-sos-toggle').checked = instantSos;

    // Canvas setup
    waveCanvas = document.getElementById('waveform');
    waveCtx = waveCanvas.getContext('2d');
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);
    drawIdleWave();

    renderContacts();
    initIndexedDB().then(() => {
        loadSavedVideos();
    });
    renderHistory();
    registerSW();
    initHospitalDashboard();
    initPoliceDashboard();
    initBatteryAndShutdownMonitor();

    // Initialize Automated Gateway Settings
    document.getElementById('discord-toggle').checked = discordEnabled;
    document.getElementById('discord-webhook-input').value = discordWebhook;
    toggleFieldsDisplay('discord', discordEnabled);

    document.getElementById('twilio-toggle').checked = twilioEnabled;
    document.getElementById('twilio-sid-input').value = twilioSid;
    document.getElementById('twilio-token-input').value = twilioToken;
    document.getElementById('twilio-from-input').value = twilioFrom;
    toggleFieldsDisplay('twilio', twilioEnabled);

    document.getElementById('telegram-toggle').checked = telegramEnabled;
    document.getElementById('telegram-token-input').value = telegramToken;
    document.getElementById('telegram-chat-input').value = telegramChat;
    toggleFieldsDisplay('telegram', telegramEnabled);

    // Save listeners for gateway settings
    document.getElementById('discord-webhook-input').addEventListener('input', e => {
        discordWebhook = e.target.value.trim();
        localStorage.setItem('aura_discord_webhook', discordWebhook);
    });

    document.getElementById('twilio-sid-input').addEventListener('input', e => {
        twilioSid = e.target.value.trim();
        localStorage.setItem('aura_twilio_sid', twilioSid);
    });
    document.getElementById('twilio-token-input').addEventListener('input', e => {
        twilioToken = e.target.value.trim();
        localStorage.setItem('aura_twilio_token', twilioToken);
    });
    document.getElementById('twilio-from-input').addEventListener('input', e => {
        twilioFrom = e.target.value.trim();
        localStorage.setItem('aura_twilio_from', twilioFrom);
    });

    document.getElementById('telegram-token-input').addEventListener('input', e => {
        telegramToken = e.target.value.trim();
        localStorage.setItem('aura_telegram_token', telegramToken);
    });
    document.getElementById('telegram-chat-input').addEventListener('input', e => {
        telegramChat = e.target.value.trim();
        localStorage.setItem('aura_telegram_chat', telegramChat);
    });
    document.getElementById('server-url-input').addEventListener('input', e => {
        auraServerUrl = e.target.value.trim();
        localStorage.setItem('aura_server_url', auraServerUrl);
    });

    // Auto-arm on load — start listening immediately
    if (autoArm) {
        setTimeout(() => {
            arm();
            if (contacts.length === 0) {
                toast('⚠ No emergency contacts yet — add contacts in the Contacts tab');
            }
        }, 800);
    }
});

function resizeCanvas() {
    const rect = waveCanvas.getBoundingClientRect();
    waveCanvas.width = rect.width * window.devicePixelRatio;
    waveCanvas.height = rect.height * window.devicePixelRatio;
    waveCtx.scale(window.devicePixelRatio, window.devicePixelRatio);
}

function registerSW() {
    if ('serviceWorker' in navigator) {
        try {
            navigator.serviceWorker.register('./sw.js')
                .then(() => console.log('AURA SW registered'))
                .catch(err => console.warn('SW registration failed:', err));
        } catch (e) {
            console.warn('SW registration threw an error synchronously:', e);
        }
    }
}

// ==================== TABS ====================
function switchTab(name) {
    document.querySelectorAll('.tab').forEach(el => el.classList.remove('active'));
    document.querySelectorAll('.nav-btn').forEach(el => el.classList.remove('active'));
    document.getElementById('tab-' + name).classList.add('active');
    document.querySelector(`.nav-btn[data-tab="${name}"]`).classList.add('active');

    if (name === 'hospitals') refreshHospitals();
    if (name === 'police') refreshPoliceStations();
}

// ==================== SETTINGS ====================
function toggleSettings() {
    document.getElementById('settings-panel').classList.toggle('hidden');
}
function adjCountdown(d) {
    countdownDuration = Math.max(3, Math.min(30, countdownDuration + d));
    document.getElementById('cd-setting').textContent = countdownDuration;
    localStorage.setItem('aura_cd', countdownDuration);
}
function updateSensitivity(val) {
    sensitivity = parseInt(val);
    localStorage.setItem('aura_sens', sensitivity);
    document.getElementById('thresh-pct').textContent = sensitivity + '%';
    if (detector) detector.setThreshold(sensitivity / 100);
}
function toggleAutoArm(val) {
    autoArm = val;
    localStorage.setItem('aura_autoarm', val ? 'true' : 'false');
    if (val && !isArmed) {
        arm();
        toast('Auto-arm enabled — now listening');
    }
}

function toggleInstantSos(val) {
    instantSos = val;
    localStorage.setItem('aura_instant_sos', val ? 'true' : 'false');
    toast(`Instant SOS ${val ? 'enabled' : 'disabled'}`);
}

function handleDetection(data) {
    if (data.category === 'crash') {
        fireEmergency(data, true);
    } else {
        if (autoSendCount >= autoSendThreshold) {
            fireEmergency(data, true);
        } else {
            triggerCountdown(data);
        }
    }
}

function toggleArm() {
    isArmed ? disarm() : arm();
}

function arm() {
    isArmed = true;

    // Enable persistent background mode if Cordova plugin is available
    if (window.cordova && cordova.plugins && cordova.plugins.backgroundMode) {
        cordova.plugins.backgroundMode.setDefaults({
            title: 'AURA Emergency SOS Active',
            text: 'Monitoring audio & GPS in background...',
            icon: 'icon',
            color: 'F14F4D',
            silent: false, // Must remain false so Android OS does not kill the service
            resume: true,
            hidden: false,
            bigText: true
        });
        cordova.plugins.backgroundMode.enable();
        cordova.plugins.backgroundMode.on('activate', function() {
            cordova.plugins.backgroundMode.disableWebViewOptimizations();
            console.log('AURA Native: Background mode active — WebView optimizations disabled.');
        });
    }

    document.getElementById('btn-sos').classList.add('armed');
    document.getElementById('sos-txt').textContent = 'LIVE';
    document.getElementById('status-strip').classList.add('armed');
    document.getElementById('status-msg').textContent = 'Armed — Listening in background...';
    document.getElementById('monitor-badge').textContent = 'LIVE';
    document.getElementById('monitor-badge').classList.add('live');

    startLocationWatch();
    startDetector();
}

function disarm() {
    isArmed = false;

    if (window.cordova && cordova.plugins && cordova.plugins.backgroundMode) {
        cordova.plugins.backgroundMode.disable();
    }

    document.getElementById('btn-sos').classList.remove('armed');
    document.getElementById('sos-txt').textContent = 'ARM';
    document.getElementById('status-strip').classList.remove('armed', 'danger');
    document.getElementById('status-msg').textContent = autoArm ? 'Paused — Tap to re-arm' : 'Idle — Tap to arm AURA';
    document.getElementById('monitor-badge').textContent = 'OFF';
    document.getElementById('monitor-badge').classList.remove('live');

    stopLocationWatch();
    stopDetector();
    drawIdleWave();
    document.getElementById('level-bar').style.width = '0%';
    document.getElementById('level-pct').textContent = '0%';
}

// ==================== SOUND DETECTOR ====================
function startDetector() {
    detector = new SoundDetector({
        threshold: sensitivity / 100,
        cooldownMs: 5000,
        onTrigger: (data) => handleDetection(data),
        onLevel: (data) => {
            drawWaveform(data.timeDomain);
            const pct = Math.min(100, Math.round(data.rms * 200));
            document.getElementById('level-bar').style.width = pct + '%';
            document.getElementById('level-pct').textContent = pct + '%';
        }
    });
    detector.start();
}

function stopDetector() {
    if (detector) { detector.stop(); detector = null; }
}

function formatCategory(cat) {
    const map = {
        crash: 'CRASH / IMPACT',
        glass_break: '
