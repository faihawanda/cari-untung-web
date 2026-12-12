/**
 * Landing page: kalau user sudah login, tombol CTA langsung ke dashboard.
 */
import { currentUser } from '../services/auth.js';

export async function init() {
    const user = await currentUser();
    if (!user) return;

    document.querySelectorAll('[data-cta]').forEach((a) => {
        a.href = '/dashboard';
        if (a.textContent.trim().toLowerCase().startsWith('mulai gratis')) a.textContent = 'Buka dashboard';
    });
    document.querySelectorAll('[data-guest-only]').forEach((el) => el.remove());
}
