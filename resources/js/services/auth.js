/**
 * Firebase Authentication: email/password + Google.
 */
import {
    browserPopupRedirectResolver,
    GoogleAuthProvider,
    createUserWithEmailAndPassword,
    onAuthStateChanged,
    sendPasswordResetEmail,
    signInWithEmailAndPassword,
    signInWithPopup,
    signOut,
    updateProfile,
} from 'firebase/auth';
import { auth, isFirebaseConfigured } from '../firebase.js';
import { createProfile, getProfile } from './db.js';

export const ROUTES = {
    login: '/masuk',
    afterLogin: '/dashboard',
};

export async function masukEmail(email, password) {
    const { user } = await signInWithEmailAndPassword(auth, email, password);
    return user;
}

export async function daftarEmail({ nama, namaUsaha, email, password }) {
    const { user } = await createUserWithEmailAndPassword(auth, email, password);
    await updateProfile(user, { displayName: nama });
    await createProfile(user.uid, { namaPemilik: nama, namaUsaha, email });
    return user;
}

export async function masukGoogle() {
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    const { user } = await signInWithPopup(auth, provider, browserPopupRedirectResolver);
    const profile = await getProfile(user.uid);
    if (!profile) {
        await createProfile(user.uid, {
            namaPemilik: user.displayName || 'Juragan',
            namaUsaha: 'Warung Saya',
            email: user.email,
        });
    }
    return user;
}

export function lupaPassword(email) {
    return sendPasswordResetEmail(auth, email);
}

export async function keluar() {
    await signOut(auth);
    window.location.href = ROUTES.login;
}

/** Tunggu status login pertama kali (Firebase memulihkan sesi secara async) */
export function currentUser() {
    if (!isFirebaseConfigured) return Promise.resolve(null);
    return new Promise((resolve) => {
        const unsub = onAuthStateChanged(auth, (user) => {
            unsub();
            resolve(user);
        });
    });
}

/**
 * Guard halaman aplikasi: kalau belum login, lempar ke /masuk.
 * Catatan: proteksi data yang sesungguhnya ada di firestore.rules.
 */
export async function requireUser() {
    const user = await currentUser();
    if (!user) {
        const next = encodeURIComponent(window.location.pathname);
        window.location.replace(`${ROUTES.login}?next=${next}`);
        return new Promise(() => {}); // berhenti di sini sampai redirect
    }
    return user;
}

/** Pesan error Firebase Auth dalam Bahasa Indonesia */
export function pesanErrorAuth(error) {
    const code = error?.code || '';
    const map = {
        'auth/invalid-email': 'Format email tidak valid.',
        'auth/missing-password': 'Password wajib diisi.',
        'auth/weak-password': 'Password minimal 6 karakter.',
        'auth/email-already-in-use': 'Email ini sudah terdaftar. Silakan masuk.',
        'auth/invalid-credential': 'Email atau password salah.',
        'auth/user-not-found': 'Akun tidak ditemukan.',
        'auth/wrong-password': 'Email atau password salah.',
        'auth/too-many-requests': 'Terlalu banyak percobaan. Coba lagi beberapa saat.',
        'auth/popup-closed-by-user': 'Jendela login Google ditutup sebelum selesai.',
        'auth/network-request-failed': 'Koneksi internet bermasalah.',
        'auth/operation-not-allowed': 'Metode login ini belum diaktifkan di Firebase Console.',
    };
    return map[code] || 'Terjadi kesalahan. Coba lagi ya.';
}
