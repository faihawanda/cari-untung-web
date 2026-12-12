/**
 * Halaman Dashboard Keuangan.
 */
import { bindSeedButtons, bootApp, initSaleModal } from './shell.js';
import { deleteSale, listProducts, listSales } from '../services/db.js';
import { indeksKesehatan, lengkapiProduk, nilaiPenjualan, ringkasanKeuangan } from '../lib/calc.js';
import { analisisUsaha, kartuKeputusan, LEVEL } from '../lib/mentor.js';
import { grafikPenjualan, perbaruiData } from '../lib/charts.js';
import { angka, esc, persen, rupiah, tanggalPendek } from '../lib/format.js';
import { $, $$, badgeStatus, icon, toast } from '../lib/ui.js';

const state = {
    uid: null,
    products: [],
    sales: [],
    periode: 30,
    rentangGrafik: 14,
    chart: null,
};

export async function init() {
    const { uid } = await bootApp();
    state.uid = uid;

    initSaleModal(uid, muatData);
    bindSeedButtons(uid, muatData);
    bindSegmented('#period', (days) => {
        state.periode = days;
        $$('[data-period-label]').forEach((el) => (el.textContent = `${days} hari`));
        render();
    });
    bindSegmented('#chart-range', (days) => {
        state.rentangGrafik = days;
        renderGrafik();
    });

    $('#health-toggle').addEventListener('click', (e) => {
        const formula = $('#health-formula');
        formula.hidden = !formula.hidden;
        e.currentTarget.setAttribute('aria-expanded', String(!formula.hidden));
        e.currentTarget.textContent = formula.hidden ? 'Lihat rumus' : 'Tutup rumus';
    });

    $('#recent-sales').addEventListener('click', async (e) => {
        const btn = e.target.closest('[data-delete-sale]');
        if (!btn || !confirm('Hapus catatan penjualan ini?')) return;
        await deleteSale(state.uid, btn.dataset.deleteSale);
        toast('Catatan penjualan dihapus.');
        muatData();
    });

    await muatData();
}

function bindSegmented(selector, onChange) {
    const group = $(selector);
    group.addEventListener('click', (e) => {
        const btn = e.target.closest('button[data-days]');
        if (!btn) return;
        $$('button', group).forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
        onChange(Number(btn.dataset.days));
    });
}

async function muatData() {
    try {
        const [products, sales] = await Promise.all([listProducts(state.uid), listSales(state.uid, 60)]);
        state.products = products.map(lengkapiProduk);
        state.sales = sales;
        render();
    } catch (err) {
        console.error(err);
        toast('Gagal memuat data dari Firestore.', 'error');
    }
}

function render() {
    const kosong = !state.products.length && !state.sales.length;
    $('#empty-state').hidden = !kosong;

    renderKPI();
    renderGrafik();
    renderKesehatan();
    renderKeputusan();
    renderProdukTerbaik();
    renderPenjualanTerakhir();
}

function renderKPI() {
    const r = ringkasanKeuangan(state.sales, { hari: state.periode });

    $('#kpi-omzet').textContent = rupiah(r.omzet);
    $('#kpi-omzet-sub').textContent = `${angka(r.qty)} produk terjual · ${angka(r.transaksi)} catatan`;

    $('#kpi-biaya').textContent = rupiah(r.biaya);
    $('#kpi-biaya-sub').textContent = r.omzet ? `${persen((r.biaya / r.omzet) * 100, 0)} dari omzet` : 'Belum ada penjualan';

    $('#kpi-untung').textContent = rupiah(r.untung);
    $('#kpi-untung-sub').textContent = r.omzet ? `Margin ${persen(r.margin)}` : 'Omzet − biaya produksi';

    const statusIcon = { untung: 'check-circle', impas: 'minus-circle', rugi: 'x-circle', kosong: 'info' }[r.status.key];
    const statusColor = { untung: 'text-good', impas: 'text-warn', rugi: 'text-bad', kosong: 'text-ink-3' }[r.status.key];
    $('#kpi-status').innerHTML = `<span class="${statusColor}">${icon(statusIcon, 'size-7')}</span><span>${esc(r.status.label)}</span>`;
    $('#kpi-status-sub').textContent = {
        untung: 'Keuntungan di atas 2% omzet',
        impas: 'Untung/rugi dalam ±2% omzet',
        rugi: 'Biaya lebih besar dari omzet',
        kosong: 'Catat penjualan untuk melihat status',
    }[r.status.key];
}

function renderGrafik() {
    const r = ringkasanKeuangan(state.sales, { hari: state.rentangGrafik });
    const labels = r.seri.map((d) => tanggalPendek(d.tanggal));
    const omzet = r.seri.map((d) => d.omzet);
    const untung = r.seri.map((d) => d.untung);

    if (!state.chart) {
        state.chart = grafikPenjualan($('#sales-chart'), { labels, omzet, untung });
    } else {
        perbaruiData(state.chart, [untung, omzet], labels);
    }
}

function renderKesehatan() {
    const h = indeksKesehatan({ sales: state.sales, products: state.products });
    $('#health-score').textContent = h.total;
    $('#health-category').textContent = h.kategori.label;
    $('#health-gauge').innerHTML = gaugeTicks(h.total);

    $('#health-components').innerHTML = h.komponen
        .map(
            (k) => `
        <li>
            <div class="flex items-center justify-between text-xs">
                <span class="font-medium text-white/90">${esc(k.label)}</span>
                <span class="tabular font-semibold">${Math.round(k.skor)}/${k.maks}</span>
            </div>
            <div class="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/20">
                <div class="h-full rounded-full bg-lime" style="width:${(k.skor / k.maks) * 100}%"></div>
            </div>
            <p class="mt-1 text-[11px] text-white/65">${esc(k.detail)}</p>
        </li>`,
        )
        .join('');
}

/** Gauge setengah lingkaran berupa garis-garis (gaya "hydration level" di referensi) */
function gaugeTicks(score) {
    const total = 34;
    const terisi = Math.round((score / 100) * total);
    const cx = 100;
    const cy = 104;
    let out = '';
    for (let i = 0; i < total; i++) {
        const sudut = Math.PI - (i / (total - 1)) * Math.PI;
        const r1 = 74;
        const r2 = 94;
        const x1 = cx + r1 * Math.cos(sudut);
        const y1 = cy - r1 * Math.sin(sudut);
        const x2 = cx + r2 * Math.cos(sudut);
        const y2 = cy - r2 * Math.sin(sudut);
        const warna = i < terisi ? '#ccf25c' : 'rgba(255,255,255,0.22)';
        out += `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${warna}" stroke-width="5" stroke-linecap="round"/>`;
    }
    return out;
}

function renderKeputusan() {
    const analisis = analisisUsaha({ products: state.products, sales: state.sales });
    const k = kartuKeputusan(analisis);
    const level = LEVEL[k.level];

    $('#decision').innerHTML = `
        <span class="${level.badge} self-start">${icon(level.ikon, 'size-3.5')}${level.label}</span>
        <h3 class="mt-3 text-lg font-bold leading-snug">${esc(k.judul)}</h3>
        <p class="mt-1.5 text-sm leading-relaxed text-ink-2">${esc(k.pesan)}</p>
        <div class="mt-auto pt-4">
            <div class="flex gap-3 rounded-2xl bg-lime-soft p-4">
                <span class="mt-0.5 grid size-7 shrink-0 place-items-center rounded-full bg-ink text-lime">${icon('arrow-right', 'size-3.5')}</span>
                <p class="text-sm font-medium leading-relaxed text-ink">${esc(k.aksi)}</p>
            </div>
        </div>`;
}

function renderProdukTerbaik() {
    const r = ringkasanKeuangan(state.sales, { hari: state.periode });
    const list = $('#top-products');

    if (!r.produk.length) {
        list.innerHTML = `<li class="rounded-2xl bg-page p-4 text-sm text-ink-2">Belum ada penjualan di periode ini.</li>`;
        return;
    }

    const maks = Math.max(...r.produk.map((p) => Math.max(p.untung, 0)), 1);
    list.innerHTML = r.produk
        .slice(0, 5)
        .map(
            (p, i) => `
        <li class="flex items-center gap-3">
            <span class="grid size-9 shrink-0 place-items-center rounded-full ${i === 0 ? 'bg-lime text-ink' : 'bg-page text-ink-2'} text-sm font-bold">
                ${i === 0 ? icon('trophy', 'size-4') : i + 1}
            </span>
            <div class="min-w-0 flex-1">
                <div class="flex items-baseline justify-between gap-2">
                    <p class="truncate text-sm font-semibold">${esc(p.nama)}</p>
                    <p class="tabular shrink-0 text-sm font-bold">${rupiah(p.untung)}</p>
                </div>
                <div class="mt-1.5 h-1.5 overflow-hidden rounded-full bg-line-soft">
                    <div class="h-full rounded-full bg-brand" style="width:${(Math.max(p.untung, 0) / maks) * 100}%"></div>
                </div>
                <p class="mt-1 text-xs text-ink-3">${angka(p.qty)} terjual · ${persen(Math.max(0, p.porsiUntung), 0)} dari total untung</p>
            </div>
        </li>`,
        )
        .join('');
}

function renderPenjualanTerakhir() {
    const list = $('#recent-sales');
    const terbaru = state.sales.slice(0, 6);

    if (!terbaru.length) {
        list.innerHTML = `<li class="py-3 text-sm text-ink-2">Belum ada catatan. Klik tombol + untuk mencatat penjualan.</li>`;
        return;
    }

    list.innerHTML = terbaru
        .map((s) => {
            const v = nilaiPenjualan(s);
            return `
        <li class="group flex items-center gap-3 py-3">
            <span class="grid size-10 shrink-0 place-items-center rounded-2xl bg-page text-center text-[11px] font-semibold leading-tight text-ink-2">${esc(tanggalPendek(s.tanggal)).replace(' ', '<br>')}</span>
            <div class="min-w-0 flex-1">
                <p class="truncate text-sm font-semibold">${esc(s.productName)}</p>
                <p class="text-xs text-ink-3">${angka(v.qty)} × ${rupiah(s.hargaJual)}</p>
            </div>
            <div class="text-right">
                <p class="tabular text-sm font-bold">${rupiah(v.omzet)}</p>
                <p class="tabular text-xs ${v.untung >= 0 ? 'text-good' : 'text-bad'}">${v.untung >= 0 ? '+' : ''}${rupiah(v.untung)}</p>
            </div>
            <button type="button" data-delete-sale="${esc(s.id)}" class="btn-icon size-8 border-0 opacity-60 hover:opacity-100 lg:opacity-0 lg:group-hover:opacity-100" aria-label="Hapus">
                ${icon('trash', 'size-4')}
            </button>
        </li>`;
        })
        .join('');
}
