/**
 * Helper UI kecil: ikon, toast, modal, tombol loading.
 */
import ICONS from './icons.json';

/** SVG ikon (set ikon yang sama dengan komponen Blade <x-icon>) */
export function icon(name, cls = 'size-5') {
    return `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ''}</svg>`;
}

/** Notifikasi singkat di pojok layar */
export function toast(message, type = 'success') {
    let wrap = document.getElementById('toast-wrap');
    if (!wrap) {
        wrap = document.createElement('div');
        wrap.id = 'toast-wrap';
        wrap.className = 'pointer-events-none fixed inset-x-0 bottom-24 z-[60] flex flex-col items-center gap-2 px-4 lg:bottom-6 lg:items-end lg:pr-6';
        wrap.setAttribute('aria-live', 'polite');
        document.body.appendChild(wrap);
    }
    const styles = {
        success: ['check-circle', 'text-lime'],
        error: ['x-circle', 'text-[#ff8a8a]'],
        info: ['info', 'text-[#a9b1ff]'],
    };
    const [ikon, warna] = styles[type] || styles.info;
    const el = document.createElement('div');
    el.className =
        'pointer-events-auto flex max-w-sm items-center gap-3 rounded-2xl bg-ink px-4 py-3 text-sm font-medium text-white shadow-[var(--shadow-pop)] transition duration-300 translate-y-2 opacity-0';
    el.innerHTML = `<span class="${warna}">${icon(ikon)}</span><span></span>`;
    el.lastElementChild.textContent = message;
    wrap.appendChild(el);
    requestAnimationFrame(() => el.classList.remove('translate-y-2', 'opacity-0'));
    setTimeout(() => {
        el.classList.add('opacity-0');
        setTimeout(() => el.remove(), 300);
    }, 3200);
}

/** Modal sederhana berbasis atribut data-modal */
export function openModal(id) {
    const modal = document.getElementById(id);
    if (!modal) return;
    modal.hidden = false;
    document.body.classList.add('overflow-hidden');
    requestAnimationFrame(() => modal.querySelector('[autofocus], input, select, button')?.focus());
}

export function closeModal(id) {
    const modal = document.getElementById(id);
    if (!modal) return;
    modal.hidden = true;
    document.body.classList.remove('overflow-hidden');
}

export function bindModals(root = document) {
    root.querySelectorAll('[data-open-modal]').forEach((btn) =>
        btn.addEventListener('click', () => openModal(btn.dataset.openModal)),
    );
    root.querySelectorAll('[data-close-modal]').forEach((btn) =>
        btn.addEventListener('click', () => closeModal(btn.closest('[data-modal]').id)),
    );
    document.addEventListener('keydown', (e) => {
        if (e.key !== 'Escape') return;
        document.querySelectorAll('[data-modal]:not([hidden])').forEach((m) => closeModal(m.id));
    });
}

/** Tombol dengan status loading. Mengembalikan fungsi untuk mengembalikan tombol. */
export function setLoading(button, text = 'Menyimpan…') {
    const original = button.innerHTML;
    button.disabled = true;
    button.innerHTML = `<svg class="size-4 animate-spin" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="9" stroke="currentColor" stroke-opacity=".25" stroke-width="3"/><path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>${text}`;
    return () => {
        button.disabled = false;
        button.innerHTML = original;
    };
}

/** Shortcut querySelector */
export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

/** Badge status usaha (warna + ikon + label, tidak warna saja) */
export function badgeStatus(status) {
    const map = {
        untung: ['badge-good', 'check-circle'],
        impas: ['badge-warn', 'minus-circle'],
        rugi: ['badge-bad', 'x-circle'],
        kosong: ['badge-neutral', 'info'],
    };
    const [cls, ikon] = map[status.key] || map.kosong;
    return `<span class="${cls}">${icon(ikon, 'size-3.5')}${status.label}</span>`;
}

/** Badge selisih untuk perbandingan (naik bagus = hijau, kecuali untuk biaya) */
export function badgeDelta(nilai, teks, { naikBagus = true } = {}) {
    if (Math.abs(nilai) < 0.0001) return `<span class="badge-neutral">${teks}</span>`;
    const bagus = nilai > 0 === naikBagus;
    return `<span class="${bagus ? 'badge-good' : 'badge-bad'}">${icon(nilai > 0 ? 'trending-up' : 'trending-down', 'size-3.5')}${teks}</span>`;
}
