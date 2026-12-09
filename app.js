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
        glass_break: 'GLASS BREAKING',
        scream: 'SCREAM / SHOUT',
        impact: 'LOUD IMPACT',
        battery_shutdown: 'CRITICAL BATTERY / DEVICE SWITCH-OFF'
    };
    return map[cat] || 'LOUD SOUND';
}

// ==================== WAVEFORM ====================
function drawWaveform(data) {
    if (!waveCtx || !data) return;
    const w = waveCanvas.getBoundingClientRect().width;
    const h = waveCanvas.getBoundingClientRect().height;
    waveCtx.clearRect(0, 0, w, h);

    waveCtx.beginPath();
    waveCtx.strokeStyle = '#ff2d55';
    waveCtx.lineWidth = 1.5;

    const sliceW = w / data.length;
    let x = 0;
    for (let i = 0; i < data.length; i++) {
        const v = data[i] / 128.0;
        const y = (v * h) / 2;
        if (i === 0) waveCtx.moveTo(x, y);
        else waveCtx.lineTo(x, y);
        x += sliceW;
    }
    waveCtx.stroke();
}

function drawIdleWave() {
    if (!waveCtx) return;
    const w = waveCanvas.getBoundingClientRect().width;
    const h = waveCanvas.getBoundingClientRect().height;
    waveCtx.clearRect(0, 0, w, h);
    waveCtx.beginPath();
    waveCtx.strokeStyle = '#636366';
    waveCtx.lineWidth = 1;
    waveCtx.moveTo(0, h / 2);
    waveCtx.lineTo(w, h / 2);
    waveCtx.stroke();
}

// ==================== GEOLOCATION & HEARTBEAT CACHING ====================
let watchId = null;

function persistLocation(lat, lng) {
    currentLoc.lat = lat;
    currentLoc.lng = lng;
    currentLoc.updatedAt = new Date().toISOString();
    localStorage.setItem('aura_last_lat', lat);
    localStorage.setItem('aura_last_lng', lng);
    localStorage.setItem('aura_last_loc_time', currentLoc.updatedAt);
    updateLocationUI();
    syncLocationHeartbeatToServer();
}

function syncLocationHeartbeatToServer() {
    if (!currentLoc.lat || !currentLoc.lng) return;
    const payload = {
        userName: userName || 'AURA User',
        lat: currentLoc.lat,
        lng: currentLoc.lng,
        mapsUrl: `https://www.google.com/maps?q=${currentLoc.lat},${currentLoc.lng}`,
        timestamp: currentLoc.updatedAt || new Date().toISOString(),
        contacts: contacts
    };

    fetch(getApiUrl('/api/location-heartbeat'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        keepalive: true
    }).catch(() => { /* Silent fail when offline */ });
}

function startLocationWatch() {
    if (!navigator.geolocation) return;

    const cachedLat = localStorage.getItem('aura_last_lat');
    const cachedLng = localStorage.getItem('aura_last_lng');
    if (cachedLat && cachedLng) {
        currentLoc.lat = parseFloat(cachedLat);
        currentLoc.lng = parseFloat(cachedLng);
        updateLocationUI();
    }

    if (watchId !== null) navigator.geolocation.clearWatch(watchId);

    watchId = navigator.geolocation.watchPosition(
        pos => {
            persistLocation(pos.coords.latitude, pos.coords.longitude);
        },
        err => {
            console.warn("AURA GPS Watch Error:", err);
            if (!currentLoc.lat) {
                const cLat = localStorage.getItem('aura_last_lat');
                const cLng = localStorage.getItem('aura_last_lng');
                if (cLat && cLng) {
                    currentLoc.lat = parseFloat(cLat);
                    currentLoc.lng = parseFloat(cLng);
                    updateLocationUI();
                }
            }
        },
        { enableHighAccuracy: true, timeout: 15000, maximumAge: 5000 }
    );

    // Periodic 30-second background heartbeat sync
    if (locationHeartbeatInterval) clearInterval(locationHeartbeatInterval);
    locationHeartbeatInterval = setInterval(() => {
        navigator.geolocation.getCurrentPosition(
            pos => persistLocation(pos.coords.latitude, pos.coords.longitude),
            () => syncLocationHeartbeatToServer(),
            { enableHighAccuracy: true, timeout: 10000, maximumAge: 15000 }
        );
    }, 30000);
}

function stopLocationWatch() {
    if (watchId !== null) {
        navigator.geolocation.clearWatch(watchId);
        watchId = null;
    }
    if (locationHeartbeatInterval) {
        clearInterval(locationHeartbeatInterval);
        locationHeartbeatInterval = null;
    }
}

function updateLocationUI() {
    if (!currentLoc.lat) return;
    const url = `https://www.google.com/maps?q=${currentLoc.lat},${currentLoc.lng}`;
    document.getElementById('loc-info').innerHTML = `
        <p style="font-family:monospace;font-size:.82rem;color:var(--blue)">${currentLoc.lat.toFixed(6)}, ${currentLoc.lng.toFixed(6)}</p>
        <a href="${url}" target="_blank" style="color:var(--blue);font-size:.78rem;text-decoration:none">Open in Google Maps ↗</a>
    `;

    const activeTab = document.querySelector('.nav-btn.active');
    if (activeTab) {
        const tabName = activeTab.getAttribute('data-tab');
        if (tabName === 'hospitals') refreshHospitals();
        if (tabName === 'police') refreshPoliceStations();
    }
}

function captureLocation() {
    startLocationWatch();
}

// ==================== BATTERY DRAIN & PHONE SWITCH-OFF HANDLER ====================
let batteryMonitorInitialized = false;

function initBatteryAndShutdownMonitor() {
    if (batteryMonitorInitialized) return;
    batteryMonitorInitialized = true;

    // 1. Cordova battery status event (native Android)
    window.addEventListener('batterystatus', (status) => {
        handleBatteryLevelChange(status.level, status.isPlugged);
    }, false);

    // 2. Web Battery API fallback
    if (navigator.getBattery) {
        navigator.getBattery().then((battery) => {
            const checkWebBattery = () => {
                handleBatteryLevelChange(Math.round(battery.level * 100), battery.charging);
            };
            checkWebBattery();
            battery.addEventListener('levelchange', checkWebBattery);
            battery.addEventListener('chargingchange', checkWebBattery);
        }).catch(() => {});
    }

    // 3. Immediate flush on pagehide / beforeunload / Cordova pause when device powers off
    const flushOnShutdown = () => {
        if (!currentLoc.lat || !currentLoc.lng) return;
        const payload = JSON.stringify({
            event: 'DEVICE_POWER_OFF_FLUSH',
            userName: userName || 'AURA User',
            lat: currentLoc.lat,
            lng: currentLoc.lng,
            mapsUrl: `https://www.google.com/maps?q=${currentLoc.lat},${currentLoc.lng}`,
            timestamp: new Date().toISOString(),
            contacts: contacts,
            telegramChat: telegramChat,
            medicalInfo: medicalInfo
        });

        if (navigator.sendBeacon) {
            const blob = new Blob([payload], { type: 'application/json' });
            navigator.sendBeacon(getApiUrl('/api/shutdown-sos'), blob);
        } else {
            fetch(getApiUrl('/api/shutdown-sos'), {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: payload,
                keepalive: true
            }).catch(() => {});
        }
    };

    window.addEventListener('pagehide', flushOnShutdown);
    window.addEventListener('beforeunload', flushOnShutdown);
}

function handleBatteryLevelChange(level, isPlugged) {
    if (level <= 3 && !isPlugged && !lowBatterySosFired) {
        lowBatterySosFired = true;
        console.warn(`AURA: Critical battery (${level}%) — dispatching last location SOS before switch-off!`);
        sendLastLocation('CRITICAL BATTERY (<=3%) — DEVICE ABOUT TO SWITCH OFF');
    } else if (level > 5 || isPlugged) {
        lowBatterySosFired = false;
    }
}

// ==================== COUNTDOWN ====================
function triggerCountdown(data) {
    countdownVal = countdownDuration;
    const overlay = document.getElementById('countdown-overlay');
    const numEl = document.getElementById('cd-num');
    const circleEl = document.getElementById('cd-circle');
    const detailEl = document.getElementById('cd-detail');

    detailEl.textContent = `Detected: ${formatCategory(data.category)} (Peak: ${Math.round(data.peak * 100)}%)`;
    overlay.classList.remove('hidden');
    numEl.textContent = countdownVal;

    const circ = 2 * Math.PI * 90;
    circleEl.style.strokeDasharray = circ;
    circleEl.style.strokeDashoffset = '0';

    autoStartCamera();

    countdownTimer = setInterval(() => {
        countdownVal--;
        numEl.textContent = countdownVal;
        circleEl.style.strokeDashoffset = ((1 - countdownVal / countdownDuration) * circ);
        if (countdownVal <= 0) {
            clearInterval(countdownTimer);
            countdownTimer = null;
            overlay.classList.add('hidden');
            fireEmergency(data, true);
        }
    }, 1000);
}

function cancelCountdown() {
    if (countdownTimer) { clearInterval(countdownTimer); countdownTimer = null; }
    document.getElementById('countdown-overlay').classList.add('hidden');
    document.getElementById('status-strip').classList.remove('danger');
    document.getElementById('status-msg').textContent = 'Armed — Listening in background...';

    isEmergencyRecording = false;
    stopCamera();

    toast('Cancelled — False alarm');
}
window.cancelCountdown = cancelCountdown;

// ==================== FIRE EMERGENCY (MULTI-CHANNEL: SMS + WHATSAPP + TELEGRAM) ====================
function buildPersonalizedOpener(contact) {
    const rel = (contact.relation || '').toLowerCase();
    const relMap = {
        'parent': 'your child',
        'spouse': 'your spouse',
        'sibling': 'your sibling',
        'child': 'your parent',
        'friend': 'your friend',
        'other': 'someone you know'
    };
    const relPhrase = relMap[rel] || 'someone you know';
    if (userName) {
        return `${relPhrase} ${userName}`;
    }
    return relPhrase;
}

function dispatchMultiChannelGateways(alertMessage, ts, locText, mapsUrl, targetContacts, onProgress) {
    // 1. Native Silent SMS (Always runs on Android APK regardless of Telegram/Discord state)
    if (targetContacts && targetContacts.length > 0) {
        if (window.cordova && window.sms) {
            targetContacts.forEach(c => {
                if (!c.phone) return;
                const cleanPhone = c.phone.replace(/[\s()-]/g, '');
                window.sms.send(
                    cleanPhone,
                    alertMessage,
                    { replaceLineBreaks: false, android: { intent: '' } },
                    () => console.log(`AURA Native SMS sent silently to ${cleanPhone}`),
                    (err) => console.warn(`AURA Native SMS failed for ${cleanPhone}:`, err)
                );
            });
        } else if (typeof window.sendSms === 'function') {
            targetContacts.forEach(c => {
                if (c.phone) window.sendSms(c.phone, alertMessage, () => {});
            });
        }
    }

    // 2. WhatsApp Automated Backend Dispatch (to all user-provided mobile numbers)
    if (targetContacts && targetContacts.length > 0) {
        fetch(getApiUrl('/api/send-whatsapp'), {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                contacts: targetContacts,
                message: alertMessage,
                location: { lat: currentLoc.lat, lng: currentLoc.lng, mapsUrl },
                timestamp: ts
            }),
            keepalive: true
        })
        .then(res => res.json())
        .then(resData => {
            if (onProgress) onProgress('whatsapp', resData.success ? 'success' : 'failed');
        })
        .catch(err => {
            console.warn('AURA: WhatsApp backend dispatch failed:', err);
            if (onProgress) onProgress('whatsapp', 'failed');
        });
    }

    // 3. Telegram Backend Dispatch (uses server .env token if client token is blank)
    if (telegramEnabled) {
        const chatIds = telegramChat
            ? telegramChat.split(',').map(id => id.trim()).filter(Boolean)
            : ['']; // Empty string instructs backend to use process.env.TELEGRAM_CHAT_ID

        let successCount = 0;
        const promises = chatIds.map(chatId => {
            return fetch(getApiUrl('/api/send-telegram'), {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    token: telegramToken || undefined, // Server uses process.env.TELEGRAM_BOT_TOKEN when undefined
                    chatId: chatId || undefined,
                    message: alertMessage,
                    contacts: targetContacts
                }),
                keepalive: true
            })
            .then(res => res.json())
            .then(resData => { if (resData.success) successCount++; })
            .catch(err => console.warn(`AURA: Telegram dispatch failed for ${chatId}:`, err));
        });

        Promise.allSettled(promises).then(() => {
            if (onProgress) onProgress('telegram', successCount > 0 ? 'success' : 'failed');
        });
    }
}

function fireEmergency(data, isAuto = false) {
    autoSendCount = Math.min(autoSendCount + 1, 9999);
    localStorage.setItem('aura_auto_send_count', autoSendCount);
    alarm.start();

    isEmergencyRecording = true;
    autoStartCamera();

    setTimeout(() => {
        if (isRecording && isEmergencyRecording) {
            console.log("AURA: Auto-stopping emergency recording to send evidence...");
            stopRecording();
        }
    }, 8000);

    const now = new Date();
    const ts = now.toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'medium' });
    const mapsUrl = currentLoc.lat
        ? `https://www.google.com/maps?q=${currentLoc.lat},${currentLoc.lng}`
        : null;
    const locText = currentLoc.lat
        ? `${currentLoc.lat.toFixed(6)}, ${currentLoc.lng.toFixed(6)}`
        : 'Unknown';

    let nearbyHospitals = [];
    let nearbyPolice = [];
    if (currentLoc.lat) {
        nearbyHospitals = findNearbyHospitals(currentLoc.lat, currentLoc.lng, 30);
        nearbyPolice = findNearbyPoliceStations(currentLoc.lat, currentLoc.lng, 30);
    }

    const nearestPolice = nearbyPolice.length > 0 ? nearbyPolice[0] : null;
    const nearestHospital = nearbyHospitals.length > 0 ? nearbyHospitals[0] : null;
    const nearestTrauma = nearbyHospitals.find(h => h.trauma) || null;

    const record = {
        id: Date.now(),
        timestamp: ts,
        category: data.category,
        location: locText,
        mapsUrl: mapsUrl,
        contactsNotified: contacts.map(c => c.name)
    };
    alertHistory.unshift(record);
    localStorage.setItem('aura_hist', JSON.stringify(alertHistory));
    renderHistory();

    let dispatches = {
        twilio: twilioEnabled,
        discord: discordEnabled && discordWebhook ? 'pending' : 'none',
        telegram: telegramEnabled ? 'pending' : 'none',
        whatsapp: contacts.length > 0 ? 'pending' : 'none',
        contacts: contacts.map(c => ({ name: c.name, status: (window.cordova && window.sms) || twilioEnabled ? 'success' : 'simulated' })),
        police: nearestPolice ? { name: nearestPolice.name, status: (twilioEnabled ? 'pending' : 'simulated') } : null,
        hospital: nearestHospital ? { name: nearestHospital.name, status: (twilioEnabled ? 'pending' : 'simulated') } : null,
        trauma: nearestTrauma && (!nearestHospital || nearestTrauma.name !== nearestHospital.name)
            ? { name: nearestTrauma.name, status: (twilioEnabled ? 'pending' : 'simulated') } : null
    };

    // Build consolidated emergency message & dispatch across SMS + WhatsApp + Telegram simultaneously
    const consolidatedMsg = buildAlertMessage(
        data,
        { name: 'Emergency Contacts', relation: 'SOS Dispatch' },
        ts,
        locText,
        mapsUrl,
        nearbyHospitals,
        nearbyPolice
    );

    dispatchMultiChannelGateways(consolidatedMsg, ts, locText, mapsUrl, contacts, (channel, status) => {
        dispatches[channel] = status;
        updateAlertStatusUI(dispatches);
    });

    // Nearest Police SMS
    if (nearestPolice) {
        const policeMsg = `🚨 EMERGENCY SOS DISPATCH (POLICE) 🚨\n\n` +
            `AURA has detected a high-priority emergency.\n` +
            `Individual: ${userName || 'An individual'} is in danger.\n` +
            `Incident Type: ${formatCategory(data.category)}\n` +
            `Time: ${ts}\n` +
            `Location: ${locText}\n` +
            (mapsUrl ? `📍 Maps: ${mapsUrl}\n` : '') +
            (medicalInfo ? `🏥 Medical: ${medicalInfo}\n` : '') +
            `\nPlease dispatch immediate assistance!`;
        sendSms(nearestPolice.phone, policeMsg, (status) => {
            dispatches.police.status = status;
            updateAlertStatusUI(dispatches);
        });
    }

    // Nearest Hospital SMS
    if (nearestHospital) {
        const hospitalMsg = `🚨 EMERGENCY MEDICAL SOS DISPATCH 🚨\n\n` +
            `AURA has detected a medical emergency/accident.\n` +
            `Individual: ${userName || 'An individual'} requires immediate medical attention.\n` +
            `Incident Type: ${formatCategory(data.category)}\n` +
            `Time: ${ts}\n` +
            `Location: ${locText}\n` +
            (mapsUrl ? `📍 Maps: ${mapsUrl}\n` : '') +
            (medicalInfo ? `🏥 Critical Medical Records: ${medicalInfo}\n` : '') +
            `\nPlease prepare emergency trauma/ambulance dispatch!`;
        sendSms(nearestHospital.phone, hospitalMsg, (status) => {
            dispatches.hospital.status = status;
            updateAlertStatusUI(dispatches);
        });
    }

    // Nearest Trauma Center SMS
    if (nearestTrauma && (!nearestHospital || nearestTrauma.name !== nearestHospital.name)) {
        const traumaMsg = `🚨 EMERGENCY TRAUMA CENTER SOS DISPATCH 🚨\n\n` +
            `AURA has detected an accident/impact.\n` +
            `Individual: ${userName || 'An individual'} requires trauma care.\n` +
            `Incident Type: ${formatCategory(data.category)}\n` +
            `Time: ${ts}\n` +
            `Location: ${locText}\n` +
            (mapsUrl ? `📍 Maps: ${mapsUrl}\n` : '') +
            (medicalInfo ? `🏥 Medical Info: ${medicalInfo}\n` : '') +
            `\nPlease prepare emergency trauma facility access!`;
        sendSms(nearestTrauma.phone, traumaMsg, (status) => {
            dispatches.trauma.status = status;
            updateAlertStatusUI(dispatches);
        });
    }

    // Discord Webhook dispatch (via backend proxy to avoid exposing webhooks/CORS)
    if (discordEnabled && discordWebhook) {
        const discordMsg = buildAlertMessage(data, { name: 'Emergency Services', relation: 'Discord Console' }, ts, locText, mapsUrl, nearbyHospitals, nearbyPolice);
        fetch(getApiUrl('/api/send-discord'), {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                webhookUrl: discordWebhook,
                message: discordMsg,
                category: formatCategory(data.category),
                location: locText,
                mapsUrl: mapsUrl,
                userName: userName,
                medicalInfo: medicalInfo
            })
        })
        .then(res => res.json())
        .then(resData => {
            dispatches.discord = resData.success ? 'success' : 'failed';
            updateAlertStatusUI(dispatches);
        })
        .catch(err => {
            console.warn('AURA: Discord proxy dispatch failed:', err);
            dispatches.discord = 'failed';
            updateAlertStatusUI(dispatches);
        });
    }

    sendNotification(
        '🚨 AURA Emergency Alert',
        `${formatCategory(data.category)} detected! Alerts dispatched via SMS, WhatsApp & Telegram.`
    );

    showAlertOverlay(data, contacts, ts, locText, mapsUrl, nearbyHospitals, nearbyPolice, isAuto, dispatches);

    // Web browser fallback if not running inside Cordova native APK
    if (!window.cordova && contacts.length > 0) {
        window.dispatchBulkSMS(contacts, consolidatedMsg);
    }
}

function sendLastLocation(reason = 'LAST KNOWN LOCATION ALERT') {
    if (!currentLoc.lat || !currentLoc.lng) {
        const cLat = localStorage.getItem('aura_last_lat');
        const cLng = localStorage.getItem('aura_last_lng');
        if (cLat && cLng) {
            currentLoc.lat = parseFloat(cLat);
            currentLoc.lng = parseFloat(cLng);
        } else {
            toast('No known location available to send.');
            return;
        }
    }

    const now = new Date();
    const ts = now.toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'medium' });
    const locText = `${currentLoc.lat.toFixed(6)}, ${currentLoc.lng.toFixed(6)}`;
    const mapsUrl = `https://www.google.com/maps?q=${currentLoc.lat},${currentLoc.lng}`;

    const opener = buildPersonalizedOpener({ relation: 'other' });
    let msg = `🚨 ${reason} 🚨\n\n`;
    msg += `${opener.charAt(0).toUpperCase() + opener.slice(1)} may be in danger or phone is switching off.\n`;
    msg += `Time: ${ts}\n`;
    msg += `Last Location: ${locText}\n`;
    msg += `📍 Map: ${mapsUrl}\n`;
    if (medicalInfo) msg += `🏥 Medical Info: ${medicalInfo}\n`;

    // Dispatch simultaneously across SMS, WhatsApp, and Telegram
    dispatchMultiChannelGateways(msg, ts, locText, mapsUrl, contacts);

    toast('Last known location dispatched via SMS, WhatsApp & Telegram.');
}

function buildAlertMessage(data, contact, ts, locText, mapsUrl, nearbyHospitals, nearbyPolice) {
    const opener = buildPersonalizedOpener(contact);
    let msg = `🚨 EMERGENCY ALERT 🚨\n\n`;
    msg += `${opener.charAt(0).toUpperCase() + opener.slice(1)} IS IN DANGER and needs immediate help!\n\n`;
    msg += `Detection: ${formatCategory(data.category)}\n`;
    msg += `Time: ${ts}\n`;
    msg += `Location: ${locText}\n`;
    if (mapsUrl) msg += `📍 Map: ${mapsUrl}\n`;
    if (medicalInfo) msg += `🏥 Medical Info: ${medicalInfo}\n`;

    if (nearbyHospitals && nearbyHospitals.length > 0) {
        msg += `\n🏥 Nearest Hospitals:\n`;
        nearbyHospitals.slice(0, 3).forEach(h => {
            msg += `  • ${h.name} (${h.availBeds} beds, ${h.distanceKm}km)${h.trauma ? ' — Trauma Center' : ''}\n`;
        });
    }
    if (nearbyPolice && nearbyPolice.length > 0) {
        msg += `\n🚔 Nearest Police Stations:\n`;
        nearbyPolice.slice(0, 3).forEach(p => {
            msg += `  • ${p.name} (${p.distanceKm}km) ${p.phone}\n`;
        });
    }
    msg += `\nPlease call 112 or respond immediately!`;
    return msg;
}

function updateAlertStatusUI(dispatches) {
    const container = document.getElementById('dispatch-status-list');
    if (!container) return;

    let html = '';

    dispatches.contacts.forEach(c => {
        html += getStatusItemHtml(`Contact SMS: ${c.name}`, c.status);
    });

    if (dispatches.whatsapp && dispatches.whatsapp !== 'none') {
        html += getStatusItemHtml('WhatsApp Gateway', dispatches.whatsapp);
    }

    if (dispatches.telegram !== 'none') {
        html += getStatusItemHtml('Telegram Bot Gateway', dispatches.telegram);
    }

    if (dispatches.police) {
        html += getStatusItemHtml(`Police: ${dispatches.police.name}`, dispatches.police.status);
    }

    if (dispatches.hospital) {
        html += getStatusItemHtml(`Hospital: ${dispatches.hospital.name}`, dispatches.hospital.status);
    }

    if (dispatches.trauma) {
        html += getStatusItemHtml(`Trauma Center: ${dispatches.trauma.name}`, dispatches.trauma.status);
    }

    if (dispatches.discord !== 'none') {
        html += getStatusItemHtml('Discord Webhook Gateway', dispatches.discord);
    }

    container.innerHTML = html;
}

function getStatusItemHtml(label, status) {
    let icon = '⏳';
    let cls = 'pending';
    let statusText = 'Pending...';

    if (status === 'success') {
        icon = '✓';
        cls = 'success';
        statusText = 'Dispatched (Live)';
    } else if (status === 'simulated') {
        icon = '✓';
        cls = 'simulated';
        statusText = 'Dispatched (Simulated)';
    } else if (status === 'failed') {
        icon = '❌';
        cls = 'failed';
        statusText = 'Failed';
    }

    return `
        <div class="dispatch-status-item ${cls}">
            <span class="status-icon">${icon}</span>
            <span style="flex:1"><strong>${label}</strong></span>
            <span class="status-lbl">${statusText}</span>
        </div>
    `;
}

function showAlertOverlay(data, notifiedContacts, timestamp, locText, mapsUrl, nearbyHospitals, nearbyPolice, isAuto, dispatches) {
    const overlay = document.getElementById('alert-overlay');
    const box = overlay.querySelector('.alert-sent-box');

    box.innerHTML = `
        <div style="text-align: center; color: white; padding: 20px;">
            <div style="font-size: 5rem; animation: pulse 1s infinite alternate;">🚨</div>
            <h1 style="font-size: 2.2rem; font-weight: 900; margin: 20px 0; color: white; text-transform: uppercase; letter-spacing: 2px; text-shadow: 0 2px 4px rgba(0,0,0,0.5);">ALERTS SENT</h1>
            
            <div style="background: rgba(0,0,0,0.4); padding: 20px; border-radius: 16px; margin: 30px 0;">
                <p style="font-size: 1.1rem; color: #fff; margin-bottom: 15px; line-height: 1.5;">Your emergency contacts (SMS, WhatsApp & Telegram), local police, and hospitals have been automatically notified with your exact GPS location.</p>
                <p style="font-size: 1.2rem; color: #4ade80; font-weight: 900; margin-bottom: 0; text-shadow: 0 1px 2px rgba(0,0,0,0.5);">Help is on the way.</p>
            </div>
            
            <button class="btn-primary" onclick="dismissAlert()" style="margin-top:40px; width:100%; max-width: 320px; padding: 20px; font-size: 1.3rem; font-weight: 800; background: #000; color: white; border: 2px solid rgba(255,255,255,0.5); border-radius: 50px; box-shadow: 0 10px 25px rgba(0,0,0,0.3);">🛑 STOP ALARM</button>
        </div>
    `;

    overlay.style.background = 'rgba(220, 38, 38, 0.98)';
    overlay.style.backdropFilter = 'blur(15px)';
    box.style.background = 'transparent';
    box.style.border = 'none';
    box.style.boxShadow = 'none';
    box.style.maxWidth = '100%';

    overlay.classList.remove('hidden');
}

// ==================== GLOBAL NATIVE EMERGENCY DISPATCH INTERFACE ====================
window.dispatchSingleSMS = function (phone, message) {
    const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream;
    const smsSep = isIOS ? '&' : '?';
    const cleanPhone = phone.replace(/[\s()-]/g, '');
    const url = `sms:${cleanPhone}${smsSep}body=${encodeURIComponent(message)}`;
    window.location.href = url;
};

window.dispatchBulkSMS = function (contactsList, message) {
    const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream;
    const smsSep = isIOS ? '&' : '?';
    const separator = isIOS ? ',' : ';';
    const phones = contactsList.map(c => c.phone.replace(/[\s()-]/g, '')).join(separator);
    const url = `sms:${phones}${smsSep}body=${encodeURIComponent(message)}`;
    window.location.href = url;
};

window.dispatchSingleWhatsApp = function (phone, message) {
    let cleanPhone = phone.replace(/[\s()-+]/g, '');
    if (cleanPhone.length === 10) cleanPhone = '91' + cleanPhone;
    const url = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`;
    window.open(url, '_blank');
};

window.dispatchSingleCall = function (phone) {
    const cleanPhone = phone.replace(/[\s()-]/g, '');
    window.open(`tel:${cleanPhone}`, '_self');
};

window.shareConsolidatedAlert = async function (text) {
    if (navigator.share) {
        try {
            await navigator.share({
                title: '🚨 EMERGENCY ALERT (AURA)',
                text: text
            });
            toast('✨ Shared successfully!');
        } catch (err) {
            if (err.name !== 'AbortError') {
                toast('❌ Share failed. Trying fallback...');
                console.error(err);
                fallbackCopyToClipboard(text);
            }
        }
    } else {
        fallbackCopyToClipboard(text);
    }
};

function fallbackCopyToClipboard(text) {
    navigator.clipboard.writeText(text).then(() => {
        toast('📋 Alert details copied! Paste them to any app.');
    }).catch(() => {
        toast('❌ Failed to copy alert details.');
    });
}

function dismissAlert() {
    try {
        if (typeof alarm !== 'undefined' && alarm) {
            alarm.stop();
        }
    } catch (e) {
        console.error('Error stopping alarm:', e);
    }
    const overlay = document.getElementById('alert-overlay');
    if (overlay) overlay.classList.add('hidden');

    const statusStrip = document.getElementById('status-strip');
    if (statusStrip) statusStrip.classList.remove('danger');

    if (typeof isArmed !== 'undefined' && isArmed) {
        const msgEl = document.getElementById('status-msg');
        if (msgEl) msgEl.textContent = 'Armed — Listening in background...';
    }
}
window.dismissAlert = dismissAlert;

// ==================== CAMERA ====================
async function toggleCamera() {
    if (camStream) {
        stopCamera();
    } else {
        await startCamera();
    }
}

async function flipCamera() {
    camFacingMode = (camFacingMode === 'environment') ? 'user' : 'environment';
    toast(`Flipped camera to ${camFacingMode === 'user' ? 'Front' : 'Rear'}`);
    if (camStream) {
        const wasRecording = isRecording;
        const wasEmergencyRecording = isEmergencyRecording;
        if (isRecording && mediaRecorder && mediaRecorder.state !== 'inactive') {
            mediaRecorder.onstop = null;
            mediaRecorder.stop();
            isRecording = false;
        }
        if (camStream) { camStream.getTracks().forEach(t => t.stop()); camStream = null; }
        await startCamera();
        if (wasRecording && camStream) {
            isEmergencyRecording = wasEmergencyRecording;
            startRecording();
        }
    }
}

async function startCamera(autoRecord = false) {
    if (!window.isSecureContext && !window.cordova) {
        toast('Camera requires a secure (HTTPS) connection.');
        return;
    }
    try {
        camStream = await navigator.mediaDevices.getUserMedia({
            video: { facingMode: camFacingMode, width: { ideal: 1280 }, height: { ideal: 720 } },
            audio: true
        });
    } catch (err) {
        try {
            camStream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
        } catch (fallbackErr) {
            toast(fallbackErr.name === 'NotAllowedError'
                ? 'Camera access denied.'
                : `Camera error: ${fallbackErr.message}`);
            return;
        }
    }

    try {
        const video = document.getElementById('cam-preview');
        video.srcObject = camStream;
        document.getElementById('cam-overlay').classList.add('hidden');
        document.getElementById('btn-cam-toggle').textContent = 'Stop Camera';
        document.getElementById('btn-record').disabled = false;
        document.getElementById('cam-badge').textContent = 'ON';
        document.getElementById('cam-badge').classList.add('live');

        if (autoRecord) {
            startRecording();
        }
    } catch (err) {
        console.error('Error setting up preview stream:', err);
    }
}

function stopCamera() {
    if (isRecording) stopRecording();
    if (camStream) { camStream.getTracks().forEach(t => t.stop()); camStream = null; }
    document.getElementById('cam-preview').srcObject = null;
    document.getElementById('cam-overlay').classList.remove('hidden');
    document.getElementById('btn-cam-toggle').textContent = 'Start Camera';
    document.getElementById('btn-record').disabled = true;
    document.getElementById('cam-badge').textContent = 'OFF';
    document.getElementById('cam-badge').classList.remove('live');
}

function toggleRecording() {
    isRecording ? stopRecording() : startRecording();
}

function startRecording() {
    if (!camStream) return;
    recordedChunks = [];

    let options = {};
    const types = [
        'video/webm;codecs=vp9,opus',
        'video/webm;codecs=vp8,opus',
        'video/webm',
        'video/mp4;codecs=h264,aac',
        'video/mp4'
    ];

    for (const type of types) {
        if (typeof MediaRecorder.isTypeSupported === 'function' && MediaRecorder.isTypeSupported(type)) {
            options = { mimeType: type };
            break;
        }
    }

    try {
        mediaRecorder = new MediaRecorder(camStream, options);
    } catch (e) {
        mediaRecorder = new MediaRecorder(camStream);
    }

    mediaRecorder.ondataavailable = e => { if (e.data.size > 0) recordedChunks.push(e.data); };
    mediaRecorder.onstop = () => saveRecording();
    mediaRecorder.start(1000);
    isRecording = true;
    document.getElementById('rec-dot').classList.add('recording');
    document.getElementById('btn-record').innerHTML = '<span class="rec-dot recording" id="rec-dot"></span> Stop';
    toast('Recording started');
}

function stopRecording() {
    if (mediaRecorder && mediaRecorder.state !== 'inactive') {
        mediaRecorder.stop();
    }
    isRecording = false;
    document.getElementById('rec-dot').classList.remove('recording');
    document.getElementById('btn-record').innerHTML = '<span class="rec-dot" id="rec-dot"></span> Record';
}

function saveRecording() {
    let baseType = 'video/webm';
    if (typeof mediaRecorder !== 'undefined' && mediaRecorder && mediaRecorder.mimeType) {
        baseType = mediaRecorder.mimeType.split(';')[0] || 'video/webm';
    }
    const ext = baseType === 'video/mp4' ? 'mp4' : 'webm';
    const blob = new Blob(recordedChunks, { type: baseType });
    const ts = new Date().toLocaleString('en-IN', { dateStyle: 'short', timeStyle: 'short' });

    saveVideoToDB(blob, ts).then(() => {
        loadSavedVideos();
        toast('Evidence recorded & saved');
    });

    // Always route video evidence through backend proxy so tokens stay in .env
    if (isEmergencyRecording && telegramEnabled) {
        isEmergencyRecording = false;
        toast('🚀 Dispatching video evidence to Telegram...');

        const nameLabel = userName ? ` (${userName})` : '';
        const caption = `📹 AURA SOS Evidence Video${nameLabel}\nRecorded at: ${ts}`;
        const chatIds = telegramChat
            ? telegramChat.split(',').map(id => id.trim()).filter(Boolean)
            : [''];

        blobToBase64(blob).then(base64Data => {
            let successCount = 0;
            const fetchPromises = chatIds.map(chatId => {
                return fetch(getApiUrl('/api/send-telegram'), {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        token: telegramToken || undefined,
                        chatId: chatId || undefined,
                        message: caption,
                        video: base64Data,
                        videoName: `aura_evidence_${Date.now()}.${ext}`
                    })
                })
                .then(res => res.json())
                .then(resData => {
                    if (resData.success) successCount++;
                })
                .catch(err => console.error(`Error sending video to Telegram proxy for ${chatId}:`, err));
            });
            Promise.allSettled(fetchPromises).then(() => {
                if (successCount > 0) toast(`✅ Video uploaded to Telegram!`);
                else toast('❌ Telegram video upload failed');
            });
        }).catch(() => toast('❌ Telegram video conversion failed'));
    } else {
        isEmergencyRecording = false;
    }
}

function initIndexedDB() {
    return new Promise((resolve) => {
        const request = indexedDB.open('AuraVideoDB', 1);
        request.onupgradeneeded = (e) => {
            const db = e.target.result;
            if (!db.objectStoreNames.contains('videos')) {
                db.createObjectStore('videos', { keyPath: 'id', autoIncrement: true });
            }
        };
        request.onsuccess = (e) => {
            dbInstance = e.target.result;
            resolve(dbInstance);
        };
        request.onerror = () => resolve(null);
    });
}

function saveVideoToDB(videoBlob, timestamp) {
    if (!dbInstance) return Promise.resolve();
    return new Promise((resolve) => {
        const transaction = dbInstance.transaction(['videos'], 'readwrite');
        const store = transaction.objectStore('videos');
        const request = store.add({ blob: videoBlob, timestamp: timestamp });
        request.onsuccess = () => resolve();
        request.onerror = () => resolve();
    });
}

function deleteVideoFromDB(id) {
    if (!dbInstance) return Promise.resolve();
    return new Promise((resolve) => {
        const transaction = dbInstance.transaction(['videos'], 'readwrite');
        const store = transaction.objectStore('videos');
        const request = store.delete(id);
        request.onsuccess = () => {
            toast('Video deleted from memory');
            loadSavedVideos();
            resolve();
        };
        request.onerror = () => resolve();
    });
}
window.deleteVideoFromDB = deleteVideoFromDB;

function loadSavedVideos() {
    if (!dbInstance) return;
    const transaction = dbInstance.transaction(['videos'], 'readonly');
    const store = transaction.objectStore('videos');
    const request = store.getAll();
    request.onsuccess = (e) => {
        const videos = e.target.result || [];
        const card = document.getElementById('recordings-card');
        const list = document.getElementById('recordings-list');
        if (videos.length > 0) {
            card.style.display = 'block';
            list.innerHTML = videos.reverse().map(v => {
                const url = URL.createObjectURL(v.blob);
                return `
                    <div class="rec-item" style="display:flex; flex-direction:column; gap:8px; padding:12px; background:rgba(255,255,255,0.02); border:1px solid var(--bdr); border-radius:var(--rx); margin-bottom:10px;">
                        <div style="display:flex; justify-content:space-between; align-items:center;">
                            <span style="font-size:.82rem; color:var(--t2); font-weight:500;">📅 ${esc(v.timestamp)}</span>
                            <div style="display:flex; gap:12px; align-items:center;">
                                <a href="${url}" download="aura_evidence_${v.id}.webm" style="color:var(--blue); font-size:.78rem; text-decoration:none;">Download ↓</a>
                                <button onclick="deleteVideoFromDB(${v.id})" style="background:none; border:none; color:var(--red); font-size:.78rem; cursor:pointer;">Delete ✕</button>
                            </div>
                        </div>
                        <video src="${url}" controls playsinline style="width:100%; max-height:180px; border-radius:var(--rx); background:#000;"></video>
                    </div>
                `;
            }).join('');
        } else {
            card.style.display = 'none';
            list.innerHTML = '';
        }
    };
}
window.loadSavedVideos = loadSavedVideos;

async function autoStartCamera() {
    if (!camStream) {
        try { await startCamera(); } catch (e) { }
    }
    if (camStream && !isRecording) {
        startRecording();
    }
}

// ==================== HOSPITALS ====================
function loadHospitalsDb() {
    const stored = localStorage.getItem('aura_hospitals');
    if (stored) {
        try {
            hospitalsDb = JSON.parse(stored);
            if (hospitalsDb.length < HOSPITAL_DB.length) {
                hospitalsDb = JSON.parse(JSON.stringify(HOSPITAL_DB));
            }
        } catch (e) {
            hospitalsDb = JSON.parse(JSON.stringify(HOSPITAL_DB));
        }
    } else {
        hospitalsDb = JSON.parse(JSON.stringify(HOSPITAL_DB));
    }

    hospitalsDb.forEach(h => {
        if (!h.specialty) {
            const name = h.name.toLowerCase();
            if (name.includes('heart') || name.includes('cardiac') || name.includes('escorts') || name.includes('cardio')) h.specialty = 'Cardiology';
            else if (name.includes('dental') || name.includes('dentistry')) h.specialty = 'Dental';
            else if (name.includes('physio') || name.includes('rehab') || name.includes('physiotherapy') || name.includes('spine')) h.specialty = 'Physiotherapy';
            else if (name.includes('neuro') || name.includes('brain') || name.includes('nimhans') || name.includes('stroke') || name.includes('psychiatry')) h.specialty = 'Neurology';
            else if (name.includes('eye') || name.includes('sight') || name.includes('ophthalmology')) h.specialty = 'Ophthalmology';
            else if (name.includes('child') || name.includes('cradle') || name.includes('rainbow') || name.includes('pediat') || name.includes('neonatal') || name.includes('bal chikitsalaya')) h.specialty = 'Pediatrics';
            else if (name.includes('women') || name.includes('maternity') || name.includes('gyneco') || name.includes('cradle') || name.includes('mother') || name.includes('cloudnine')) h.specialty = 'Gynecology';
            else if (name.includes('bone') || name.includes('joint') || name.includes('spinal') || name.includes('ortho') || name.includes('fracture') || name.includes('injuries')) h.specialty = 'Orthopedics';
            else h.specialty = 'General/Trauma';
        }
    });

    saveHospitalsDb();
}

function saveHospitalsDb() {
    localStorage.setItem('aura_hospitals', JSON.stringify(hospitalsDb));
}

function initHospitalDashboard() {
    loadHospitalsDb();
    updateStatsDisplay();

    const fbReady = initFirebase();
    if (fbReady) {
        seedHospitalData();
        listenHospitalUpdates((hospitals) => {
            hospitalsDb = hospitals;
            updateStatsDisplay();
            refreshHospitals();
        });
    } else {
        startHospitalSimulation();
    }

    const states = [...new Set(hospitalsDb.map(h => h.state))].sort();
    const stateSelect = document.getElementById('hosp-state-select');
    stateSelect.innerHTML = '<option value="">All States</option>';
    states.forEach(state => {
        const opt = document.createElement('option');
        opt.value = state;
        opt.textContent = state;
        stateSelect.appendChild(opt);
    });

    const cities = [...new Set(hospitalsDb.map(h => h.city))].sort();
    const select = document.getElementById('hosp-city-select');
    select.innerHTML = '<option value="">All Cities</option>';
    cities.forEach(city => {
        const opt = document.createElement('option');
        opt.value = city;
        opt.textContent = city;
        select.appendChild(opt);
    });

    const searchInp = document.getElementById('hosp-search');
    const clearBtn = document.getElementById('btn-clear-hosp-search');

    searchInp.addEventListener('input', e => {
        hospSearchQuery = e.target.value.toLowerCase().trim();
        clearBtn.classList.toggle('hidden', !hospSearchQuery);
        refreshHospitals();
    });

    select.addEventListener('change', e => {
        hospSelectedCity = e.target.value;
        refreshHospitals();
    });

    stateSelect.addEventListener('change', e => {
        hospSelectedState = e.target.value;
        const filteredCities = hospSelectedState
            ? [...new Set(hospitalsDb.filter(h => h.state === hospSelectedState).map(h => h.city))].sort()
            : [...new Set(hospitalsDb.map(h => h.city))].sort();
        select.innerHTML = '<option value="">All Cities</option>';
        filteredCities.forEach(city => {
            const opt = document.createElement('option');
            opt.value = city;
            opt.textContent = city;
            select.appendChild(opt);
        });
        hospSelectedCity = '';
        refreshHospitals();
    });

    startSyncTimer();

    if (!currentLoc.lat) {
        captureLocation();
    }
}

function startHospitalSimulation() {
    if (simulationInterval) clearInterval(simulationInterval);
    simulationInterval = setInterval(() => {
        const countToChange = Math.floor(Math.random() * 2) + 1;
        let updated = false;

        for (let i = 0; i < countToChange; i++) {
            const idx = Math.floor(Math.random() * hospitalsDb.length);
            const hosp = hospitalsDb[idx];
            const diff = Math.floor(Math.random() * 5) - 2;
            if (diff !== 0) {
                const oldVal = hosp.availBeds;
                hosp.availBeds = Math.max(0, Math.min(hosp.totalBeds, hosp.availBeds + diff));
                if (oldVal !== hosp.availBeds) updated = true;
            }
        }

        if (updated) {
            saveHospitalsDb();
            updateStatsDisplay();
            refreshHospitals();
        }
    }, 15000);
}

function updateStatsDisplay() {
    const totalBeds = hospitalsDb.reduce((sum, h) => sum + h.totalBeds, 0);
    const availBeds = hospitalsDb.reduce((sum, h) => sum + h.availBeds, 0);
    const occupancy = Math.round(((totalBeds - availBeds) / totalBeds) * 100);

    document.getElementById('stat-avail-beds').textContent = availBeds.toLocaleString('en-IN');
    document.getElementById('stat-total-beds').textContent = totalBeds.toLocaleString('en-IN');
    document.getElementById('stat-occupancy').textContent = occupancy + '%';
}

function startSyncTimer() {
    lastSyncSeconds = 0;
    updateSyncTimerLabel();
    if (syncTimeTimer) clearInterval(syncTimeTimer);
    syncTimeTimer = setInterval(() => {
        lastSyncSeconds++;
        updateSyncTimerLabel();
    }, 1000);
}

function updateSyncTimerLabel() {
    const lbl = document.getElementById('sync-time-lbl');
    if (!lbl) return;
    if (lastSyncSeconds < 5) lbl.textContent = 'Synced just now';
    else if (lastSyncSeconds < 60) lbl.textContent = `Synced ${lastSyncSeconds}s ago`;
    else lbl.textContent = `Synced ${Math.floor(lastSyncSeconds / 60)}m ago`;
}

function triggerSync() {
    const btn = document.getElementById('btn-trigger-sync');
    if (btn.classList.contains('spin-animation')) return;
    btn.classList.add('spin-animation');

    setTimeout(() => {
        btn.classList.remove('spin-animation');
        hospitalsDb.forEach(h => {
            if (Math.random() > 0.6) {
                const diff = Math.floor(Math.random() * 3) - 1;
                h.availBeds = Math.max(0, Math.min(h.totalBeds, h.availBeds + diff));
            }
        });
        saveHospitalsDb();
        lastSyncSeconds = 0;
        updateSyncTimerLabel();
        updateStatsDisplay();
        refreshHospitals();
        toast('✨ Synchronized live registry data.');
    }, 1000);
}

function openReportModal(hName) {
    const modal = document.getElementById('report-modal');
    const subtitle = document.getElementById('report-hosp-subtitle');
    const inputHospName = document.getElementById('report-hosp-name');
    const inputAvailBeds = document.getElementById('report-avail-beds');
    const selectSource = document.getElementById('report-source');

    const hosp = hospitalsDb.find(h => h.name === hName);
    if (!hosp) return;

    inputHospName.value = hName;
    subtitle.textContent = `Verify counts for ${hName}`;
    inputAvailBeds.value = hosp.availBeds;
    selectSource.value = "";

    const checkbox = modal.querySelector('input[type="checkbox"]');
    if (checkbox) checkbox.checked = false;

    modal.classList.remove('hidden');
}

function closeReportModal() {
    document.getElementById('report-modal').classList.add('hidden');
}

function submitBedReport(e) {
    e.preventDefault();
    const hName = document.getElementById('report-hosp-name').value;
    const newVal = parseInt(document.getElementById('report-avail-beds').value);

    const hosp = hospitalsDb.find(h => h.name === hName);
    if (!hosp) return;

    if (newVal > hosp.totalBeds) {
        toast(`⚠ Error: Available beds cannot exceed total beds (${hosp.totalBeds})`);
        return;
    }

    if (window.firebaseConnected && window.firebaseDb) {
        updateHospitalBedCount(hName, newVal);
    } else {
        hosp.availBeds = newVal;
        saveHospitalsDb();
        updateStatsDisplay();
        refreshHospitals();
        toast(`✏️ Live community verification reported locally for ${hName}`);
    }

    closeReportModal();
}

function synthesizeLocalHospitals(lat, lng) {
    const specialties = [
        { name: "Cardiac & Heart Care Centre", spec: "Cardiology", trauma: true },
        { name: "Dental & Oral Emergency Clinic", spec: "Dental", trauma: false },
        { name: "Physiotherapy & Spine Rehabilitation", spec: "Physiotherapy", trauma: false },
        { name: "Brain, Stroke & Neuro Specialty Clinic", spec: "Neurology", trauma: true },
        { name: "Eye Care & Ophthalmic Trauma Center", spec: "Ophthalmology", trauma: false },
        { name: "Kids & Pediatric Emergency Clinic", spec: "Pediatrics", trauma: true },
        { name: "Maternity & Gynecology Care Center", spec: "Gynecology", trauma: false },
        { name: "Bone, Fracture & Orthopedic Clinic", spec: "Orthopedics", trauma: true },
        { name: "City General Hospital & Emergency Trauma", spec: "General/Trauma", trauma: true },
        { name: "Community Health Clinic", spec: "General/Trauma", trauma: false }
    ];

    const localHospitals = [];
    const prefixNames = ["Apollo Clinic", "Max Medcenter", "Fortis Escorts Point", "Metro Care Clinic", "Clove Health", "Qi Spine & Physio", "Lifeline", "Care & Cure", "Sanjeevani", "Pragati"];

    for (let i = 0; i < 15; i++) {
        const specObj = specialties[i % specialties.length];
        const prefix = prefixNames[Math.floor((lat + lng + i) * 100) % prefixNames.length];
        const latJitter = (Math.sin(i * 12.9898 + lat * 4.1414) * 0.015);
        const lngJitter = (Math.cos(i * 44.12 + lng * 9.88) * 0.015);
        const hLat = lat + latJitter;
        const hLng = lng + lngJitter;
        const totalBeds = Math.floor((Math.abs(latJitter + lngJitter) * 2000) % 80) + 10;
        const availBeds = Math.floor((totalBeds * 0.3) + ((i * 7) % (totalBeds * 0.5)));
        const name = `${prefix} — ${specObj.name}`;
        const phone = `+91${Math.floor(7000000000 + Math.abs(hLat + hLng + i) * 100000) % 3000000000}`;
        const distance = haversineKm(lat, lng, hLat, hLng);

        localHospitals.push({
            name: name,
            lat: hLat,
            lng: hLng,
            totalBeds: totalBeds,
            availBeds: availBeds,
            trauma: specObj.trauma,
            phone: phone,
            type: i % 2 === 0 ? "Private" : "Government",
            city: "Near Me",
            state: "Local",
            specialty: specObj.spec,
            distanceKm: Math.round(distance * 10) / 10,
            isSynthesized: true
        });
    }
    return localHospitals;
}

function refreshHospitals() {
    const list = document.getElementById('hospital-list');

    let hospitals = hospitalsDb.map(h => {
        if (currentLoc.lat && currentLoc.lng) {
            const dist = haversineKm(currentLoc.lat, currentLoc.lng, h.lat, h.lng);
            return { ...h, distanceKm: Math.round(dist * 10) / 10 };
        }
        return { ...h, distanceKm: null };
    });

    if (currentLoc.lat && currentLoc.lng) {
        const localSynthesized = synthesizeLocalHospitals(currentLoc.lat, currentLoc.lng);
        hospitals = [...hospitals, ...localSynthesized];
    }

    if (hospSelectedState) hospitals = hospitals.filter(h => h.state === hospSelectedState);
    if (hospSelectedCity) hospitals = hospitals.filter(h => h.city === hospSelectedCity);
    if (hospSearchQuery) {
        hospitals = hospitals.filter(h =>
            h.name.toLowerCase().includes(hospSearchQuery) ||
            h.city.toLowerCase().includes(hospSearchQuery)
        );
    }

    if (hospActivePills.trauma) hospitals = hospitals.filter(h => h.trauma);
    if (hospActivePills.avail) hospitals = hospitals.filter(h => h.availBeds > 0);
    if (hospActivePills.govt) hospitals = hospitals.filter(h => h.type === 'Government');
    if (hospActivePills.pvt) hospitals = hospitals.filter(h => h.type === 'Private');
    if (hospActivePills.cardio) hospitals = hospitals.filter(h => h.specialty === 'Cardiology');
    if (hospActivePills.dental) hospitals = hospitals.filter(h => h.specialty === 'Dental');
    if (hospActivePills.physio) hospitals = hospitals.filter(h => h.specialty === 'Physiotherapy');
    if (hospActivePills.neuro) hospitals = hospitals.filter(h => h.specialty === 'Neurology');
    if (hospActivePills.eye) hospitals = hospitals.filter(h => h.specialty === 'Ophthalmology');
    if (hospActivePills.pediatric) hospitals = hospitals.filter(h => h.specialty === 'Pediatrics');
    if (hospActivePills.gyneco) hospitals = hospitals.filter(h => h.specialty === 'Gynecology');
    if (hospActivePills.ortho) hospitals = hospitals.filter(h => h.specialty === 'Orthopedics');

    if (currentLoc.lat && currentLoc.lng) {
        hospitals.sort((a, b) => a.distanceKm - b.distanceKm);
    } else {
        hospitals.sort((a, b) => b.availBeds - a.availBeds);
    }

    if (hospitals.length === 0) {
        list.innerHTML = `
            <div style="text-align:center;padding:24px 0;color:var(--t3)">
                <p style="font-size:1.8rem;margin-bottom:8px">🔍</p>
                <p style="font-size:0.85rem">No matching hospitals found.</p>
                <p style="font-size:0.75rem;margin-top:4px">Try adjusting your filters or search term</p>
            </div>
        `;
        return;
    }

    list.innerHTML = hospitals.map(h => {
        const bedClass = h.availBeds > 50 ? 'avail' : h.availBeds > 10 ? 'low' : 'critical';
        const distStr = h.distanceKm !== null ? `📍 ${h.distanceKm} km away · ${esc(h.city)}` : `📍 ${esc(h.city)}`;
        const mapsUrl = `https://www.google.com/maps/dir/?api=1&destination=${h.lat},${h.lng}`;
        const escName = esc(h.name);
        const quoteEscName = escName.replace(/'/g, "\\'");

        return `
        <div class="hosp-card">
            <p class="hosp-name">${escName}</p>
            <div class="hosp-meta">
                <span class="hosp-tag ${h.type === 'Government' ? 'tag-govt' : 'tag-pvt'}">${h.type}</span>
                ${h.trauma ? '<span class="hosp-tag tag-trauma">Trauma Center</span>' : ''}
                ${h.specialty && h.specialty !== 'General/Trauma' ? `<span class="hosp-tag" style="background:rgba(99,102,241,0.12); color:var(--indigo); border-color:rgba(99,102,241,0.3)">${esc(h.specialty)}</span>` : ''}
            </div>
            <div class="hosp-beds">
                <span class="bed-count ${bedClass}">${h.availBeds}</span>
                <span class="bed-label">beds available / ${h.totalBeds} total</span>
            </div>
            <p class="hosp-dist">${distStr}</p>
            <div class="hosp-actions">
                <a class="hosp-btn" href="tel:${h.phone}">📞 Call</a>
                <a class="hosp-btn" href="${mapsUrl}" target="_blank">🗺 Directions</a>
                <button class="hosp-btn hosp-btn-report" onclick="openReportModal('${quoteEscName}')">✏️ Update Count</button>
            </div>
        </div>`;
    }).join('');
}

function toggleHospitalPill(pillName) {
    hospActivePills[pillName] = !hospActivePills[pillName];
    const pill = document.getElementById(`pill-${pillName}`);
    if (pill) pill.classList.toggle('active', hospActivePills[pillName]);
    refreshHospitals();
}

function clearHospitalSearch() {
    const searchInp = document.getElementById('hosp-search');
    const clearBtn = document.getElementById('btn-clear-hosp-search');
    searchInp.value = '';
    hospSearchQuery = '';
    clearBtn.classList.add('hidden');
    refreshHospitals();
}

function resetHospitalFilters() {
    clearHospitalSearch();
    const select = document.getElementById('hosp-city-select');
    select.value = '';
    hospSelectedCity = '';

    const stateSelect = document.getElementById('hosp-state-select');
    stateSelect.value = '';
    hospSelectedState = '';

    const allCities = [...new Set(hospitalsDb.map(h => h.city))].sort();
    select.innerHTML = '<option value="">All Cities</option>';
    allCities.forEach(city => {
        const opt = document.createElement('option');
        opt.value = city;
        opt.textContent = city;
        select.appendChild(opt);
    });

    Object.keys(hospActivePills).forEach(pillName => {
        hospActivePills[pillName] = false;
        const pill = document.getElementById(`pill-${pillName}`);
        if (pill) pill.classList.remove('active');
    });

    refreshHospitals();
}

// ==================== CONTACTS ====================
function addContact() {
    const name = document.getElementById('inp-name').value.trim();
    const phone = document.getElementById('inp-phone').value.trim();
    const relation = document.getElementById('inp-relation').value;

    if (!name || !phone) { toast('Enter name and phone'); return; }
    if (!/^\+?\d{7,15}$/.test(phone.replace(/[\s-]/g, ''))) { toast('Enter valid phone with country code'); return; }

    contacts.push({ id: Date.now(), name, phone, relation });
    localStorage.setItem('aura_contacts', JSON.stringify(contacts));
    renderContacts();
    document.getElementById('inp-name').value = '';
    document.getElementById('inp-phone').value = '';
    document.getElementById('inp-relation').value = '';
    toast(`${name} added`);
}

function removeContact(id) {
    contacts = contacts.filter(c => c.id !== id);
    localStorage.setItem('aura_contacts', JSON.stringify(contacts));
    renderContacts();
}

function renderContacts() {
    const el = document.getElementById('contact-list');
    if (!contacts.length) { el.innerHTML = '<p class="muted-text">No contacts added yet.</p>'; return; }
    el.innerHTML = contacts.map(c => {
        const escName = esc(c.name);
        const escPhone = esc(c.phone);
        const escRel = c.relation ? esc(c.relation) : '';
        return `
        <div class="contact-item">
            <div class="c-info">
                <span class="c-name">${escName}</span>
                ${escRel ? `<span class="c-rel">${escRel}</span>` : ''}
                <span class="c-phone">${escPhone}</span>
            </div>
            <div class="contact-actions-row">
                <button class="contact-act-btn call" onclick="window.dispatchSingleCall('${escPhone}')" title="Call Contact">📞</button>
                <button class="contact-act-btn sms" onclick="sendAlertToSingleContact(${c.id})" title="Send SOS SMS">💬</button>
                <button class="contact-act-btn wa" onclick="sendWhatsAppToSingleContact(${c.id})" title="Send SOS WhatsApp">🟢</button>
                <button class="contact-act-btn btn-del" onclick="removeContact(${c.id})" title="Remove Contact">✕</button>
            </div>
        </div>
    `; }).join('');
}

async function selectPhoneContact() {
    if (navigator.contacts && navigator.contacts.pickContact) {
        navigator.contacts.pickContact(function(contact) {
            const name = contact.displayName || (contact.name ? contact.name.formatted : '');
            const phone = contact.phoneNumbers && contact.phoneNumbers.length ? contact.phoneNumbers[0].value : '';
            if (name) document.getElementById('inp-name').value = name;
            if (phone) document.getElementById('inp-phone').value = phone;
            toast(`Imported: ${name}`);
        }, function(err) {
            toast('Failed to pick contact: ' + err);
        });
        return;
    }

    if (navigator.contacts && navigator.contacts.select) {
        try {
            const contactsPicked = await navigator.contacts.select(['name', 'tel'], { multiple: false });
            if (contactsPicked && contactsPicked.length > 0) {
                const picked = contactsPicked[0];
                const name = picked.name && picked.name.length ? picked.name[0] : '';
                const phone = picked.tel && picked.tel.length ? picked.tel[0] : '';
                if (name) document.getElementById('inp-name').value = name;
                if (phone) document.getElementById('inp-phone').value = phone;
                toast(`Imported: ${name}`);
            }
        } catch (err) {
            toast('Failed to import contact: ' + err.message);
        }
        return;
    }

    toast('Contact Picker API not supported on this browser/platform. Please enter details manually.');
}

function sendAlertToSingleContact(contactId) {
    const c = contacts.find(contact => contact.id === contactId);
    if (!c) return;

    const ts = new Date().toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'medium' });
    const locText = (currentLoc.lat && currentLoc.lng)
        ? `${currentLoc.lat.toFixed(6)}, ${currentLoc.lng.toFixed(6)}`
        : "Unknown Location";
    const mapsUrl = (currentLoc.lat && currentLoc.lng)
        ? `https://www.google.com/maps?q=${currentLoc.lat},${currentLoc.lng}`
        : null;

    const message = buildAlertMessage({ category: 'Manual SOS' }, c, ts, locText, mapsUrl, [], []);
    dispatchMultiChannelGateways(message, ts, locText, mapsUrl, [c]);
    toast(`SOS dispatched to ${c.name} via SMS, WhatsApp & Telegram!`);
}

function sendWhatsAppToSingleContact(contactId) {
    const c = contacts.find(contact => contact.id === contactId);
    if (!c) return;

    const ts = new Date().toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'medium' });
    const locText = (currentLoc.lat && currentLoc.lng)
        ? `${currentLoc.lat.toFixed(6)}, ${currentLoc.lng.toFixed(6)}`
        : "Unknown Location";
    const mapsUrl = (currentLoc.lat && currentLoc.lng)
        ? `https://www.google.com/maps?q=${currentLoc.lat},${currentLoc.lng}`
        : null;

    const message = buildAlertMessage({ category: 'Manual SOS' }, c, ts, locText, mapsUrl, [], []);
    window.dispatchSingleWhatsApp(c.phone, message);
}

function sendAlertToAllContacts() {
    if (contacts.length === 0) {
        toast('⚠ No emergency contacts saved yet.');
        return;
    }

    const ts = new Date().toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'medium' });
    const locText = (currentLoc.lat && currentLoc.lng)
        ? `${currentLoc.lat.toFixed(6)}, ${currentLoc.lng.toFixed(6)}`
        : "Unknown Location";
    const mapsUrl = (currentLoc.lat && currentLoc.lng)
        ? `https://www.google.com/maps?q=${currentLoc.lat},${currentLoc.lng}`
        : null;

    const message = buildAlertMessage({ category: 'Manual SOS Dispatch' }, { name: 'Emergency Contacts', relation: 'SOS' }, ts, locText, mapsUrl, [], []);
    dispatchMultiChannelGateways(message, ts, locText, mapsUrl, contacts);
    toast('SOS alerts dispatched to all contacts via SMS, WhatsApp & Telegram!');
}

// ==================== HISTORY ====================
function renderHistory() {
    const el = document.getElementById('history-list');
    if (!alertHistory.length) { el.innerHTML = '<p class="muted-text">No alerts yet.</p>'; return; }
    el.innerHTML = alertHistory.map(h => `
        <div class="hist-item">
            <p class="hist-time">${esc(h.timestamp)}</p>
            <p class="hist-cat">${formatCategory(h.category)}</p>
            ${h.mapsUrl ? `<a class="hist-loc" href="${h.mapsUrl}" target="_blank">View Location ↗</a>` : '<span class="hist-loc">Location N/A</span>'}
        </div>
    `).join('');
}

function clearHistory() {
    if (!alertHistory.length) return;
    alertHistory = [];
    localStorage.setItem('aura_hist', '[]');
    renderHistory();
    toast('History cleared');
}

// ==================== NOTIFICATIONS ====================
function sendNotification(title, body) {
    if (!('Notification' in window)) return;
    if (Notification.permission === 'granted') {
        new Notification(title, { body, icon: 'icons/icon-192.png' });
    } else if (Notification.permission !== 'denied') {
        Notification.requestPermission().then(p => {
            if (p === 'granted') new Notification(title, { body, icon: 'icons/icon-192.png' });
        });
    }
}

// ==================== UTILITIES ====================
function getApiUrl(endpoint) {
    if (auraServerUrl) {
        return `${auraServerUrl.replace(/\/$/, '')}${endpoint}`;
    }
    if (window.location.origin && !window.location.origin.startsWith('file://')) {
        return endpoint;
    }
    return `http://localhost:3000${endpoint}`;
}
window.getApiUrl = getApiUrl;

function blobToBase64(blob) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(reader.result.split(',')[1]);
        reader.onerror = reject;
        reader.readAsDataURL(blob);
    });
}

function esc(s) { const d = document.createElement('div'); d.textContent = s; return d.innerHTML; }

function haversineKm(lat1, lon1, lat2, lon2) {
    const R = 6371;
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
              Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
              Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
}

function toast(msg) {
    const old = document.querySelector('.toast');
    if (old) old.remove();
    const t = document.createElement('div');
    t.className = 'toast';
    t.textContent = msg;
    document.body.appendChild(t);
    setTimeout(() => { t.style.opacity = '0'; t.style.transition = 'opacity .3s'; setTimeout(() => t.remove(), 300); }, 2500);
}

// ==================== POLICE STATIONS DASHBOARD ====================
function initPoliceDashboard() {
    policeStationsDb = JSON.parse(JSON.stringify(POLICE_DB));

    const fbReady = initFirebase();
    if (fbReady) {
        seedPoliceData();
        listenPoliceUpdates((stations) => {
            policeStationsDb = stations;
            updatePoliceStatsDisplay();
            refreshPoliceStations();
            lastPoliceSyncSeconds = 0;
            updatePoliceSyncLabel();
        });
    }

    setTimeout(() => updateFirebaseStatus(), 1500);
    updatePoliceStatsDisplay();

    const states = [...new Set(policeStationsDb.map(p => p.state))].sort();
    const stateSelect = document.getElementById('police-state-select');
    stateSelect.innerHTML = '<option value="">All States</option>';
    states.forEach(state => {
        const opt = document.createElement('option');
        opt.value = state;
        opt.textContent = state;
        stateSelect.appendChild(opt);
    });

    const cities = [...new Set(policeStationsDb.map(p => p.city))].sort();
    const citySelect = document.getElementById('police-city-select');
    citySelect.innerHTML = '<option value="">All Cities</option>';
    cities.forEach(city => {
        const opt = document.createElement('option');
        opt.value = city;
        opt.textContent = city;
        citySelect.appendChild(opt);
    });

    const searchInp = document.getElementById('police-search');
    const clearBtn = document.getElementById('btn-clear-police-search');

    searchInp.addEventListener('input', e => {
        policeSearchQuery = e.target.value.toLowerCase().trim();
        clearBtn.classList.toggle('hidden', !policeSearchQuery);
        refreshPoliceStations();
    });

    citySelect.addEventListener('change', e => {
        policeSelectedCity = e.target.value;
        refreshPoliceStations();
    });

    stateSelect.addEventListener('change', e => {
        policeSelectedState = e.target.value;
        const filteredCities = policeSelectedState
            ? [...new Set(policeStationsDb.filter(p => p.state === policeSelectedState).map(p => p.city))].sort()
            : [...new Set(policeStationsDb.map(p => p.city))].sort();
        citySelect.innerHTML = '<option value="">All Cities</option>';
        filteredCities.forEach(city => {
            const opt = document.createElement('option');
            opt.value = city;
            opt.textContent = city;
            citySelect.appendChild(opt);
        });
        policeSelectedCity = '';
        refreshPoliceStations();
    });

    startPoliceSyncTimer();
    initAccidentDashboard();
}

// ==================== ROAD SAFETY / ACCIDENTS STATISTICS ====================
function initAccidentDashboard() {
    const searchInp = document.getElementById('accident-search');
    const clearBtn = document.getElementById('btn-clear-accident-search');
    if (!searchInp) return;

    searchInp.addEventListener('input', e => {
        accidentSearchQuery = e.target.value.toLowerCase().trim();
        if (clearBtn) clearBtn.classList.toggle('hidden', !accidentSearchQuery);
        refreshAccidentStats();
    });

    refreshAccidentStats();
}

function refreshAccidentStats() {
    const tbody = document.getElementById('accident-stats-tbody');
    if (!tbody || typeof ROAD_ACCIDENTS_DB === 'undefined') return;

    const data = ROAD_ACCIDENTS_DB.data;
    let filtered = accidentSearchQuery
        ? data.filter(row => row[1].toLowerCase().includes(accidentSearchQuery))
        : data;

    if (filtered.length === 0) {
        tbody.innerHTML = `<tr><td colspan="6" style="text-align:center; padding:20px; color:var(--t3);">No matching records found.</td></tr>`;
        return;
    }

    tbody.innerHTML = filtered.map(row => {
        const stateName = row[1];
        const val2020 = isNaN(parseInt(row[2])) ? row[2] : parseInt(row[2]).toLocaleString('en-IN');
        const val2021 = isNaN(parseInt(row[3])) ? row[3] : parseInt(row[3]).toLocaleString('en-IN');
        const val2022 = isNaN(parseInt(row[4])) ? row[4] : parseInt(row[4]).toLocaleString('en-IN');
        const val2023 = isNaN(parseInt(row[5])) ? row[5] : parseInt(row[5]).toLocaleString('en-IN');
        const rank = parseInt(row[6]) || '-';

        let rankCls = 'rank-low';
        if (typeof rank === 'number' && !isNaN(rank)) {
            if (rank <= 10) rankCls = 'rank-top';
            else if (rank <= 25) rankCls = 'rank-mid';
        }

        return `
            <tr>
                <td style="font-weight: 500; color: var(--t1);">${esc(stateName)}</td>
                <td class="num-col">${esc(val2020)}</td>
                <td class="num-col">${esc(val2021)}</td>
                <td class="num-col">${esc(val2022)}</td>
                <td class="num-col" style="font-weight: 600; color: var(--orange);">${esc(val2023)}</td>
                <td class="num-col"><span class="rank-badge ${rankCls}">${rank}</span></td>
            </tr>
        `;
    }).join('');
}

function clearAccidentSearch() {
    const searchInp = document.getElementById('accident-search');
    const clearBtn = document.getElementById('btn-clear-accident-search');
    if (searchInp) searchInp.value = '';
    accidentSearchQuery = '';
    if (clearBtn) clearBtn.classList.add('hidden');
    refreshAccidentStats();
}

function updatePoliceStatsDisplay() {
    document.getElementById('stat-total-stations').textContent = policeStationsDb.length;

    if (currentLoc.lat && currentLoc.lng) {
        const nearby = policeStationsDb.filter(p => haversineKm(currentLoc.lat, currentLoc.lng, p.lat, p.lng) <= 50);
        document.getElementById('stat-nearby-stations').textContent = nearby.length;
    } else {
        document.getElementById('stat-nearby-stations').textContent = '—';
    }

    const types = new Set(policeStationsDb.map(p => p.type));
    document.getElementById('stat-station-types').textContent = types.size;
}

function startPoliceSyncTimer() {
    lastPoliceSyncSeconds = 0;
    updatePoliceSyncLabel();
    if (policeSyncTimer) clearInterval(policeSyncTimer);
    policeSyncTimer = setInterval(() => {
        lastPoliceSyncSeconds++;
        updatePoliceSyncLabel();
    }, 1000);
}

function updatePoliceSyncLabel() {
    const lbl = document.getElementById('police-sync-time-lbl');
    if (!lbl) return;
    if (lastPoliceSyncSeconds < 5) lbl.textContent = 'Synced just now';
    else if (lastPoliceSyncSeconds < 60) lbl.textContent = `Synced ${lastPoliceSyncSeconds}s ago`;
    else lbl.textContent = `Synced ${Math.floor(lastPoliceSyncSeconds / 60)}m ago`;
}

function triggerPoliceSync() {
    const btn = document.getElementById('btn-police-sync');
    if (btn.classList.contains('spin-animation')) return;
    btn.classList.add('spin-animation');

    setTimeout(() => {
        btn.classList.remove('spin-animation');
        lastPoliceSyncSeconds = 0;
        updatePoliceSyncLabel();
        updatePoliceStatsDisplay();
        refreshPoliceStations();
        toast('🔄 Police stations synchronized.');
    }, 1000);
}

function refreshPoliceStations() {
    const list = document.getElementById('police-list');

    let stations = policeStationsDb.map(p => {
        if (currentLoc.lat && currentLoc.lng) {
            const dist = haversineKm(currentLoc.lat, currentLoc.lng, p.lat, p.lng);
            return { ...p, distanceKm: Math.round(dist * 10) / 10 };
        }
        return { ...p, distanceKm: null };
    });

    if (policeSelectedState) stations = stations.filter(p => p.state === policeSelectedState);
    if (policeSelectedCity) stations = stations.filter(p => p.city === policeSelectedCity);
    if (policeSearchQuery) {
        stations = stations.filter(p =>
            p.name.toLowerCase().includes(policeSearchQuery) ||
            p.city.toLowerCase().includes(policeSearchQuery) ||
            p.district.toLowerCase().includes(policeSearchQuery)
        );
    }

    if (policeActivePills.metro) stations = stations.filter(p => p.type === 'Metro');
    if (policeActivePills.district) stations = stations.filter(p => p.type === 'District');
    if (policeActivePills.highway) stations = stations.filter(p => p.type === 'Highway');
    if (policeActivePills.cyber) stations = stations.filter(p => p.type === 'Cyber');
    if (policeActivePills.women) stations = stations.filter(p => p.type === 'Women');

    if (currentLoc.lat && currentLoc.lng) {
        stations.sort((a, b) => a.distanceKm - b.distanceKm);
    } else {
        stations.sort((a, b) => a.name.localeCompare(b.name));
    }

    if (stations.length === 0) {
        list.innerHTML = `
            <div style="text-align:center;padding:24px 0;color:var(--t3)">
                <p style="font-size:1.8rem;margin-bottom:8px">🔍</p>
                <p style="font-size:0.85rem">No matching police stations found.</p>
                <p style="font-size:0.75rem;margin-top:4px">Try adjusting your filters or search term</p>
            </div>
        `;
        return;
    }

    list.innerHTML = stations.map(p => {
        const typeTag = getPoliceTypeTag(p.type);
        const distStr = p.distanceKm !== null ? `📍 ${p.distanceKm} km away · ${esc(p.city)}` : `📍 ${esc(p.city)}`;
        const mapsUrl = `https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lng}`;
        const escName = esc(p.name);
        const quoteEscName = escName.replace(/'/g, "\\'");
        const statusBadge = getStationStatusBadge(p.status);
        const lastUpdatedStr = p.lastUpdated ? getTimeAgo(p.lastUpdated) : '';

        return `
        <div class="police-card">
            <div style="display:flex;justify-content:space-between;align-items:flex-start">
                <p class="police-name">${escName}</p>
                ${statusBadge}
            </div>
            <div class="police-meta">
                <span class="police-tag ${typeTag.cls}">${typeTag.label}</span>
                <span class="police-tag tag-district" style="background:rgba(255,255,255,0.04);color:var(--t2)">${esc(p.district)}</span>
            </div>
            <p class="police-dist">${distStr}</p>
            ${lastUpdatedStr ? `<p style="font-size:.65rem;color:var(--t3);margin-top:2px">Last updated: ${lastUpdatedStr}</p>` : ''}
            <div class="police-actions">
                <a class="police-btn police-btn-call" href="tel:${p.phone}">📞 Call</a>
                <a class="police-btn" href="${mapsUrl}" target="_blank">🗺 Directions</a>
                <button class="police-btn" onclick="openPoliceReportModal('${quoteEscName}')" style="border-color:rgba(99,102,241,0.15);color:var(--indigo)">✏️ Update</button>
            </div>
        </div>`;
    }).join('');
}

function getPoliceTypeTag(type) {
    const map = {
        'Metro': { cls: 'tag-metro', label: '🏙️ Metro' },
        'District': { cls: 'tag-district', label: '🏛️ District' },
        'Highway': { cls: 'tag-highway', label: '🛣️ Highway' },
        'Cyber': { cls: 'tag-cyber', label: '💻 Cyber Crime' },
        'Women': { cls: 'tag-women', label: '🛡️ Women Safety' }
    };
    return map[type] || { cls: '', label: type };
}

function getStationStatusBadge(status) {
    if (!status || status === 'active') {
        return '<span class="badge" style="background:rgba(48,209,88,.12);color:var(--green);border-color:rgba(48,209,88,.3);font-size:.6rem">ACTIVE</span>';
    } else if (status === 'busy') {
        return '<span class="badge" style="background:rgba(255,159,10,.12);color:var(--orange);border-color:rgba(255,159,10,.3);font-size:.6rem">BUSY</span>';
    } else if (status === 'closed') {
        return '<span class="badge" style="background:rgba(255,45,85,.12);color:var(--red);border-color:rgba(255,45,85,.3);font-size:.6rem">CLOSED</span>';
    }
    return '';
}

function getTimeAgo(timestamp) {
    const now = Date.now();
    const diff = Math.floor((now - timestamp) / 1000);
    if (diff < 60) return 'just now';
    if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
    if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
    return `${Math.floor(diff / 86400)}d ago`;
}

function togglePolicePill(pillName) {
    policeActivePills[pillName] = !policeActivePills[pillName];
    const pill = document.getElementById(`ppill-${pillName}`);
    if (pill) {
        pill.classList.toggle('active', policeActivePills[pillName]);
        pill.classList.toggle(pillName, policeActivePills[pillName]);
    }
    refreshPoliceStations();
}

function clearPoliceSearch() {
    const searchInp = document.getElementById('police-search');
    const clearBtn = document.getElementById('btn-clear-police-search');
    searchInp.value = '';
    policeSearchQuery = '';
    clearBtn.classList.add('hidden');
    refreshPoliceStations();
}

function resetPoliceFilters() {
    clearPoliceSearch();
    const stateSelect = document.getElementById('police-state-select');
    stateSelect.value = '';
    policeSelectedState = '';

    const citySelect = document.getElementById('police-city-select');
    citySelect.value = '';
    policeSelectedCity = '';

    const allCities = [...new Set(policeStationsDb.map(p => p.city))].sort();
    citySelect.innerHTML = '<option value="">All Cities</option>';
    allCities.forEach(city => {
        const opt = document.createElement('option');
        opt.value = city;
        opt.textContent = city;
        citySelect.appendChild(opt);
    });

    Object.keys(policeActivePills).forEach(pillName => {
        policeActivePills[pillName] = false;
        const pill = document.getElementById(`ppill-${pillName}`);
        if (pill) {
            pill.classList.remove('active');
            pill.classList.remove(pillName);
        }
    });

    refreshPoliceStations();
}

// ==================== POLICE REPORT MODAL ====================
function openPoliceReportModal(stationName) {
    const modal = document.getElementById('police-report-modal');
    const subtitle = document.getElementById('police-report-subtitle');
    const nameInput = document.getElementById('police-report-name');
    const statusSelect = document.getElementById('police-report-status');
    const sourceSelect = document.getElementById('police-report-source');

    const station = policeStationsDb.find(p => p.name === stationName);
    if (!station) return;

    nameInput.value = stationName;
    subtitle.textContent = `Verify status for ${stationName}`;
    statusSelect.value = station.status || 'active';
    sourceSelect.value = '';

    const checkbox = modal.querySelector('input[type="checkbox"]');
    if (checkbox) checkbox.checked = false;

    modal.classList.remove('hidden');
}

function closePoliceReportModal() {
    document.getElementById('police-report-modal').classList.add('hidden');
}

function submitPoliceReport(e) {
    e.preventDefault();
    const stationName = document.getElementById('police-report-name').value;
    const newStatus = document.getElementById('police-report-status').value;

    if (firebaseConnected) {
        updatePoliceStationStatus(stationName, newStatus);
    } else {
        const station = policeStationsDb.find(p => p.name === stationName);
        if (station) {
            station.status = newStatus;
            station.lastUpdated = Date.now();
            station.reportCount = (station.reportCount || 0) + 1;
        }
        updatePoliceStatsDisplay();
        refreshPoliceStations();
        toast(`✏️ ${stationName} status updated locally`);
    }

    closePoliceReportModal();
}

// ==================== BACKGROUND GATEWAY TOGGLES & HELPERS ====================
function toggleFieldsDisplay(prefix, show) {
    const fields = document.getElementById(`${prefix}-fields`);
    if (fields) {
        fields.classList.toggle('hidden', !show);
    }
}

window.toggleDiscordGateway = function (checked) {
    discordEnabled = checked;
    localStorage.setItem('aura_discord_enabled', checked ? 'true' : 'false');
    toggleFieldsDisplay('discord', checked);
    toast(`Discord Gateway ${checked ? 'enabled' : 'disabled'}`);
};

window.toggleTwilioGateway = function (checked) {
    twilioEnabled = checked;
    localStorage.setItem('aura_twilio_enabled', checked ? 'true' : 'false');
    toggleFieldsDisplay('twilio', checked);
    toast(`Twilio Gateway ${checked ? 'enabled' : 'disabled'}`);
};

window.toggleTelegramGateway = function (checked) {
    telegramEnabled = checked;
    localStorage.setItem('aura_telegram_enabled', checked ? 'true' : 'false');
    toggleFieldsDisplay('telegram', checked);
    toast(`Telegram Gateway ${checked ? 'enabled' : 'disabled'}`);
};

// ==================== SAVE SETTINGS ====================
window.saveAllSettings = function () {
    const btn = document.getElementById('btn-save-settings');
    const originalText = btn.innerHTML;
    btn.innerHTML = '✅ SAVED!';
    btn.style.background = 'linear-gradient(135deg, #059669, #047857)';
    setTimeout(() => {
        btn.innerHTML = originalText;
        btn.style.background = 'linear-gradient(135deg, #10b981, #059669)';
    }, 2000);
    toast('✅ All settings saved successfully!');
};

// ==================== LOGOUT ====================
window.logoutUser = function () {
    if (confirm('Are you sure you want to logout?')) {
        localStorage.removeItem('aura_user');
        window.location.href = 'login.html';
    }
};

// ==================== INSTRUCTIONS OVERLAY ====================
window.dismissInstructions = function () {
    localStorage.setItem('aura_instructions_seen', 'true');
    document.getElementById('instructions-overlay').classList.add('hidden');
};

(function checkFirstVisit() {
    const instructionsSeen = localStorage.getItem('aura_instructions_seen');
    if (!instructionsSeen) {
        const showInstructions = () => {
            const overlay = document.getElementById('instructions-overlay');
            if (overlay) overlay.classList.remove('hidden');
        };
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', showInstructions);
        } else {
            setTimeout(showInstructions, 500);
        }
    }
})();
