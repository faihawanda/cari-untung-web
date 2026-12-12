/**
 * Inisialisasi Firebase (Auth + Firestore).
 *
 * Konfigurasi dibaca dari .env Laravel lewat Vite (semua variabel ber-prefix VITE_).
 * Set VITE_FIREBASE_USE_EMULATOR=true untuk memakai Firebase Emulator lokal.
 */
import { initializeApp } from 'firebase/app';
import { browserLocalPersistence, connectAuthEmulator, indexedDBLocalPersistence, initializeAuth } from 'firebase/auth';
import { connectFirestoreEmulator, initializeFirestore } from 'firebase/firestore';

const env = import.meta.env;

export const useEmulator = env.VITE_FIREBASE_USE_EMULATOR === 'true';

const firebaseConfig = {
    apiKey: env.VITE_FIREBASE_API_KEY || (useEmulator ? 'demo-api-key' : undefined),
    authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
    projectId: env.VITE_FIREBASE_PROJECT_ID || (useEmulator ? 'demo-cari-untung' : undefined),
    storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID,
    appId: env.VITE_FIREBASE_APP_ID,
};

export const isFirebaseConfigured = Boolean(firebaseConfig.apiKey && firebaseConfig.projectId);

let app = null;
let auth = null;
let db = null;

if (isFirebaseConfigured) {
    app = initializeApp(firebaseConfig);
    // initializeAuth tanpa popupRedirectResolver: iframe Google hanya dimuat saat
    // login Google dipakai (lihat masukGoogle), bukan di setiap halaman. Lebih ringan di HP.
    auth = initializeAuth(app, { persistence: [indexedDBLocalPersistence, browserLocalPersistence] });
    auth.languageCode = 'id';
    db = initializeFirestore(app, { ignoreUndefinedProperties: true });

    if (useEmulator) {
        const host = env.VITE_FIREBASE_EMULATOR_HOST || '127.0.0.1';
        connectAuthEmulator(auth, `http://${host}:9099`, { disableWarnings: true });
        connectFirestoreEmulator(db, host, 8080);
    }
} else {
    console.warn('[Cari Untung] Firebase belum dikonfigurasi. Isi VITE_FIREBASE_* di file .env (lihat README).');
}

export { app, auth, db };
