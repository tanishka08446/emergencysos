/* ========================================================
   AURA — Firebase Configuration
   Real-time Database for Police Stations
   
   SETUP INSTRUCTIONS:
   1. Go to https://console.firebase.google.com/
   2. Create a new project (e.g., "aura-emergency-sos")
   3. Go to Project Settings → General → Your apps → Web app
   4. Click "Add app" → Register app
   5. Copy the firebaseConfig object and replace below
   6. Go to Realtime Database → Create Database → Start in TEST mode
   7. Done! Your police data will sync in real-time
   ======================================================== */

const FIREBASE_CONFIG = {
    apiKey: "YOUR_API_KEY",
    authDomain: "YOUR_PROJECT.firebaseapp.com",
    databaseURL: "https://YOUR_PROJECT-default-rtdb.firebaseio.com",
    projectId: "YOUR_PROJECT",
    storageBucket: "YOUR_PROJECT.appspot.com",
    messagingSenderId: "YOUR_SENDER_ID",
    appId: "YOUR_APP_ID"
};

// ==================== FIREBASE INIT ====================
let firebaseApp = null;
let firebaseDb = null;
let firebaseConnected = false;

function initFirebase() {
    // Check if Firebase SDK is loaded and config is set
    if (typeof firebase === 'undefined') {
        console.warn('AURA: Firebase SDK not loaded. Using local police data.');
        return false;
    }

    if (firebaseApp) {
        return true;
    }

    if (FIREBASE_CONFIG.apiKey === 'YOUR_API_KEY') {
        console.warn('AURA: Firebase not configured. Using local police data. See firebase-config.js for setup instructions.');
        return false;
    }

    try {
        firebaseApp = firebase.initializeApp(FIREBASE_CONFIG);
        firebaseDb = firebase.database();
        firebaseConnected = true;
        console.log('AURA: Firebase connected successfully ✓');

        // Monitor connection state
        const connRef = firebase.database().ref('.info/connected');
        connRef.on('value', (snap) => {
            firebaseConnected = snap.val() === true;
            updateFirebaseStatus();
        });

        return true;
    } catch (err) {
        console.error('AURA: Firebase initialization failed:', err);
        return false;
    }
}

// ==================== POLICE DATA — FIREBASE CRUD ====================

/**
 * Seed police stations into Firebase if empty
 */
function seedPoliceData() {
    if (!firebaseDb) return;

    const ref = firebaseDb.ref('police_stations');
    ref.once('value').then((snapshot) => {
        if (!snapshot.exists() || snapshot.numChildren() === 0) {
            console.log('AURA: Seeding police stations to Firebase...');
            const data = {};
            POLICE_DB.forEach((station, i) => {
                const key = `station_${String(i).padStart(3, '0')}`;
                data[key] = {
                    ...station,
                    lastUpdated: Date.now(),
                    reportCount: 0,
                    status: 'active' // active | busy | closed
                };
            });
            ref.set(data).then(() => {
                console.log(`AURA: Seeded ${POLICE_DB.length} police stations ✓`);
            });
        } else {
            console.log(`AURA: Firebase already has ${snapshot.numChildren()} police stations`);
        }
    });
}

/**
 * Listen for real-time police station updates
 */
function listenPoliceUpdates(callback) {
    if (!firebaseDb) return;

    const ref = firebaseDb.ref('police_stations');
    ref.on('value', (snapshot) => {
        const data = snapshot.val();
        if (data) {
            const stations = Object.values(data);
            console.log(`AURA: Real-time update — ${stations.length} police stations`);
            callback(stations);
        }
    });
}

/**
 * Update a police station's status in Firebase
 */
function updatePoliceStationStatus(stationName, newStatus) {
    if (!firebaseDb) {
        toast('⚠ Firebase not connected. Cannot update.');
        return;
    }

    const ref = firebaseDb.ref('police_stations');
    ref.once('value').then((snapshot) => {
        const data = snapshot.val();
        if (!data) return;

        const key = Object.keys(data).find(k => data[k].name === stationName);
        if (key) {
            ref.child(key).update({
                status: newStatus,
                lastUpdated: Date.now(),
                reportCount: (data[key].reportCount || 0) + 1
            }).then(() => {
                toast(`✅ ${stationName} status updated to "${newStatus}"`);
            });
        }
    });
}

/**
 * Report a new police station (crowdsourced)
 */
function addPoliceStationToFirebase(station) {
    if (!firebaseDb) {
        toast('⚠ Firebase not connected.');
        return;
    }

    const ref = firebaseDb.ref('police_stations');
    const newRef = ref.push();
    newRef.set({
        ...station,
        lastUpdated: Date.now(),
        reportCount: 0,
        status: 'active',
        crowdsourced: true
    }).then(() => {
        toast(`✅ New station "${station.name}" added to live database`);
    });
}

// ==================== HOSPITAL DATA — FIREBASE CRUD ====================

/**
 * Seed hospitals into Firebase if empty
 */
function seedHospitalData() {
    if (!firebaseDb) return;

    const ref = firebaseDb.ref('hospitals');
    ref.once('value').then((snapshot) => {
        if (!snapshot.exists() || snapshot.numChildren() === 0) {
            console.log('AURA: Seeding hospitals to Firebase...');
            const data = {};
            HOSPITAL_DB.forEach((hosp, i) => {
                const key = `hospital_${String(i).padStart(3, '0')}`;
                data[key] = {
                    ...hosp,
                    lastUpdated: Date.now(),
                    reportCount: 0
                };
            });
            ref.set(data).then(() => {
                console.log(`AURA: Seeded ${HOSPITAL_DB.length} hospitals ✓`);
            });
        } else {
            console.log(`AURA: Firebase already has ${snapshot.numChildren()} hospitals`);
        }
    });
}

/**
 * Listen for real-time hospital updates
 */
function listenHospitalUpdates(callback) {
    if (!firebaseDb) return;

    const ref = firebaseDb.ref('hospitals');
    ref.on('value', (snapshot) => {
        const data = snapshot.val();
        if (data) {
            const hospitals = Object.values(data);
            console.log(`AURA: Real-time update — ${hospitals.length} hospitals`);
            callback(hospitals);
        }
    });
}

/**
 * Update a hospital's available beds in Firebase
 */
function updateHospitalBedCount(hospName, newBeds) {
    if (!firebaseDb) {
        toast('⚠ Firebase not connected. Cannot update.');
        return;
    }

    const ref = firebaseDb.ref('hospitals');
    ref.once('value').then((snapshot) => {
        const data = snapshot.val();
        if (!data) return;

        const key = Object.keys(data).find(k => data[k].name === hospName);
        if (key) {
            ref.child(key).update({
                availBeds: newBeds,
                lastUpdated: Date.now(),
                reportCount: (data[key].reportCount || 0) + 1
            }).then(() => {
                toast(`✅ ${hospName} beds updated to ${newBeds} ✓`);
            });
        }
    });
}

/**
 * Report a new hospital (crowdsourced)
 */
function addHospitalToFirebase(hospital) {
    if (!firebaseDb) {
        toast('⚠ Firebase not connected.');
        return;
    }

    const ref = firebaseDb.ref('hospitals');
    const newRef = ref.push();
    newRef.set({
        ...hospital,
        lastUpdated: Date.now(),
        reportCount: 0,
        crowdsourced: true
    }).then(() => {
        toast(`✅ New hospital "${hospital.name}" added to live database`);
    });
}

/**
 * Update Firebase connection status in UI
 */
function updateFirebaseStatus() {
    const indicator = document.getElementById('firebase-status-led');
    const label = document.getElementById('firebase-status-lbl');
    if (!indicator || !label) return;

    if (firebaseConnected) {
        indicator.style.background = 'var(--green)';
        indicator.style.boxShadow = '0 0 6px var(--green)';
        label.textContent = 'Live Database Connected';
    } else if (FIREBASE_CONFIG.apiKey !== 'YOUR_API_KEY') {
        indicator.style.background = 'var(--orange)';
        indicator.style.boxShadow = '0 0 6px var(--orange)';
        label.textContent = 'Reconnecting...';
    } else {
        indicator.style.background = 'var(--t3)';
        indicator.style.boxShadow = 'none';
        label.textContent = 'Local Mode (Configure Firebase)';
    }
}
