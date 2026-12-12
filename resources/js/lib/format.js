/**
 * Helper format angka & tanggal gaya Indonesia.
 */

const rupiahFormatter = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 });

/** 12500 -> "Rp12.500", -3000 -> "-Rp3.000" */
export function rupiah(value) {
    const n = Math.round(Number(value) || 0);
    const sign = n < 0 ? '-' : '';
    return `${sign}Rp${rupiahFormatter.format(Math.abs(n))}`;
}

/** Versi ringkas untuk sumbu grafik / kartu kecil: 1250000 -> "Rp1,3 jt" */
export function rupiahRingkas(value) {
    const n = Number(value) || 0;
    const abs = Math.abs(n);
    const sign = n < 0 ? '-' : '';
    if (abs >= 1_000_000_000) return `${sign}Rp${trim(abs / 1_000_000_000)} M`;
    if (abs >= 1_000_000) return `${sign}Rp${trim(abs / 1_000_000)} jt`;
    if (abs >= 10_000) return `${sign}Rp${trim(abs / 1_000)} rb`;
    return rupiah(n);
}

function trim(n) {
    return new Intl.NumberFormat('id-ID', { maximumFractionDigits: 1 }).format(n);
}

/** Angka biasa dengan pemisah ribuan: 8745 -> "8.745" */
export function angka(value, digits = 0) {
    return new Intl.NumberFormat('id-ID', { maximumFractionDigits: digits }).format(Number(value) || 0);
}

/** 23.456 -> "23,5%" */
export function persen(value, digits = 1) {
    if (!Number.isFinite(Number(value))) return '–';
    return `${new Intl.NumberFormat('id-ID', { maximumFractionDigits: digits }).format(Number(value))}%`;
}

/** Tanda +/− untuk selisih */
export function bertanda(value, formatter = rupiah) {
    const n = Number(value) || 0;
    if (n > 0) return `+${formatter(n)}`;
    if (n < 0) return `−${formatter(Math.abs(n))}`;
    return formatter(0);
}

/** "12.500" / "Rp 12.500" -> 12500 */
export function parseAngka(text) {
    if (typeof text === 'number') return text;
    const digits = String(text ?? '').replace(/[^\d,-]/g, '').replace(',', '.');
    const n = parseFloat(digits);
    return Number.isFinite(n) ? n : 0;
}

/** Date -> "2026-12-11" (zona waktu lokal) */
export function isoDate(date = new Date()) {
    const d = new Date(date);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
}

/** n hari sebelum hari ini sebagai ISO date */
export function hariLalu(n, from = new Date()) {
    const d = new Date(from);
    d.setDate(d.getDate() - n);
    return isoDate(d);
}

/** "2026-12-11" -> "11 Des" */
export function tanggalPendek(iso) {
    const [y, m, d] = iso.split('-').map(Number);
    return new Date(y, m - 1, d).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });
}

/** "Jumat, 11 Desember 2026" */
export function tanggalPanjang(date = new Date()) {
    return new Date(date).toLocaleDateString('id-ID', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
    });
}

/** Sapaan berdasarkan jam */
export function sapaanWaktu(date = new Date()) {
    const h = new Date(date).getHours();
    if (h < 11) return 'Selamat pagi';
    if (h < 15) return 'Selamat siang';
    if (h < 18) return 'Selamat sore';
    return 'Selamat malam';
}

/** Escape string sebelum disisipkan ke innerHTML */
export function esc(value) {
    return String(value ?? '')
        .replaceAll('&', '&amp;')
        .replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;')
        .replaceAll('"', '&quot;')
        .replaceAll("'", '&#39;');
}

/**
 * Input rupiah yang otomatis diberi titik ribuan saat diketik.
 * Pakai atribut data-rupiah pada <input type="text" inputmode="numeric">.
 */
export function bindRupiahInputs(root = document) {
    root.querySelectorAll('input[data-rupiah]').forEach((input) => {
        if (input.dataset.bound) return;
        input.dataset.bound = '1';
        input.addEventListener('input', () => {
            const raw = input.value.replace(/\D/g, '');
            input.value = raw ? rupiahFormatter.format(Number(raw)) : '';
        });
    });
}
