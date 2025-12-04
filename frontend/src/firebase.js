import { initializeApp } from "firebase/app";
import { getMessaging, getToken, onMessage } from "firebase/messaging";

// For Push Notifications only, we don't strictly need the full config if we just want to get a token
// But standard init requires it. Since user didn't provide it, I'll use a placeholder or minimal config.
// However, getToken() usually works with just a valid VAPID key on the client side if the project is set up.
// I will use a dummy config for now as the user only provided the VAPID key.
// In a real scenario, the user MUST provide the firebaseConfig object.

const firebaseConfig = {
    apiKey: "AIzaSy...", // Placeholder
    authDomain: "disaster-app.firebaseapp.com",
    projectId: "disaster-app",
    storageBucket: "disaster-app.appspot.com",
    messagingSenderId: "123456789",
    appId: "1:123456789:web:abcdef"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const messaging = getMessaging(app);

export const requestForToken = () => {
    return getToken(messaging, { vapidKey: 'BB9_nUh_8pg-F1SX1TAyIjngzQ7i7V9rAbV0G9dsM1C2KOmF2BKcrRjuvAJmnMsKzC4Lzm_YlUuwYHmgqgpt0FE' })
        .then((currentToken) => {
            if (currentToken) {
                console.log('current token for client: ', currentToken);
                // In a real app, send this to backend
                return currentToken;
            } else {
                console.log('No registration token available. Request permission to generate one.');
                return null;
            }
        })
        .catch((err) => {
            console.log('An error occurred while retrieving token. ', err);
            return null;
        });
};

export const onMessageListener = () =>
    new Promise((resolve) => {
        onMessage(messaging, (payload) => {
            resolve(payload);
        });
    });
