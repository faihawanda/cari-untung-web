import '@fontsource-variable/plus-jakarta-sans';

/**
 * Setiap halaman Blade menaruh data-page="..." di <body>.
 * Modul halaman dimuat sesuai kebutuhan (code-splitting oleh Vite).
 */
const pages = {
    landing: () => import('./pages/landing.js'),
    auth: () => import('./pages/auth.js'),
    dashboard: () => import('./pages/dashboard.js'),
    kalkulator: () => import('./pages/kalkulator.js'),
    mentor: () => import('./pages/mentor.js'),
};

const page = document.body.dataset.page;

if (pages[page]) {
    pages[page]()
        .then((mod) => mod.init?.())
        .catch((err) => console.error(`[Cari Untung] Gagal memuat halaman "${page}"`, err));
}
