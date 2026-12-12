/**
 * Halaman Masuk / Daftar (Firebase Auth).
 */
import { isFirebaseConfigured } from '../firebase.js';
import { currentUser, daftarEmail, lupaPassword, masukEmail, masukGoogle, pesanErrorAuth, ROUTES } from '../services/auth.js';
import { $, $$, setLoading, toast } from '../lib/ui.js';

const params = new URLSearchParams(window.location.search);
let mode = params.get('mode') === 'daftar' ? 'daftar' : 'masuk';

function tujuan() {
    const next = params.get('next');
    return next && next.startsWith('/') && !next.startsWith('//') ? next : ROUTES.afterLogin;
}

export async function init() {
    if (!isFirebaseConfigured) {
        $('#firebase-warning').hidden = false;
        $$('#auth-form button, #google-btn').forEach((b) => (b.disabled = true));
        return;
    }

    // Sudah login? langsung ke dashboard
    if (await currentUser()) {
        window.location.replace(tujuan());
        return;
    }

    $$('[data-mode]').forEach((btn) => btn.addEventListener('click', () => setMode(btn.dataset.mode)));
    setMode(mode);

    $('#auth-form').addEventListener('submit', onSubmit);
    $('#google-btn').addEventListener('click', onGoogle);
    $('#forgot').addEventListener('click', onForgot);
}

function setMode(m) {
    mode = m;
    $$('[data-mode]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.mode === m)));
    $$('[data-only]').forEach((el) => (el.hidden = el.dataset.only !== m));
    $('#auth-title').textContent = m === 'daftar' ? 'Buat akun gratis' : 'Selamat datang kembali';
    $('#auth-subtitle').textContent =
        m === 'daftar' ? 'Mulai hitung HPP dan pantau untung usahamu.' : 'Masuk untuk melihat kondisi usahamu hari ini.';
    $('#auth-submit').textContent = m === 'daftar' ? 'Daftar & mulai' : 'Masuk';
    $('#a-password').autocomplete = m === 'daftar' ? 'new-password' : 'current-password';
    tampilError('');
}

function tampilError(msg) {
    const el = $('#auth-error');
    el.hidden = !msg;
    el.querySelector('span').textContent = msg;
}

async function onSubmit(e) {
    e.preventDefault();
    tampilError('');
    const email = $('#a-email').value.trim();
    const password = $('#a-password').value;

    if (mode === 'daftar') {
        const nama = $('#a-nama').value.trim();
        const namaUsaha = $('#a-usaha').value.trim();
        if (!nama || !namaUsaha) return tampilError('Nama dan nama usaha wajib diisi.');
    }

    const done = setLoading($('#auth-submit'), mode === 'daftar' ? 'Membuat akun…' : 'Masuk…');
    try {
        if (mode === 'daftar') {
            await daftarEmail({ nama: $('#a-nama').value.trim(), namaUsaha: $('#a-usaha').value.trim(), email, password });
        } else {
            await masukEmail(email, password);
        }
        window.location.href = tujuan();
    } catch (err) {
        console.error(err);
        tampilError(pesanErrorAuth(err));
        done();
    }
}

async function onGoogle() {
    tampilError('');
    try {
        await masukGoogle();
        window.location.href = tujuan();
    } catch (err) {
        console.error(err);
        tampilError(pesanErrorAuth(err));
    }
}

async function onForgot() {
    const email = $('#a-email').value.trim();
    if (!email) return tampilError('Isi email dulu, lalu klik "Lupa password?".');
    try {
        await lupaPassword(email);
        toast('Link reset password sudah dikirim ke email kamu.');
    } catch (err) {
        tampilError(pesanErrorAuth(err));
    }
}
