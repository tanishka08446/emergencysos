const firebase = require('firebase/app');
require('firebase/auth');

const firebaseConfig = {
    apiKey: "AIzaSyDtVySj-cuKsBm6TOsGY53TI7Y3gkE6xYU",
    authDomain: "emergencysos-aura.firebaseapp.com",
    databaseURL: "https://emergencysos-aura-default-rtdb.asia-southeast1.firebasedatabase.app",
    projectId: "emergencysos-aura",
    storageBucket: "emergencysos-aura.firebasestorage.app",
    messagingSenderId: "640476868836",
    appId: "1:640476868836:web:d6abc4f4e2e97c8c46b2c8",
    measurementId: "G-Q8BNHYMK6K"
};

firebase.initializeApp(firebaseConfig);

firebase.auth().createUserWithEmailAndPassword("test12345@example.com", "testpassword123")
    .then((userCredential) => {
        console.log("Success:", userCredential.user.uid);
        process.exit(0);
    })
    .catch((error) => {
        console.error("Error code:", error.code);
        console.error("Error message:", error.message);
        process.exit(1);
    });
