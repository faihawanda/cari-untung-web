/**
 * Chart.js dengan tema Cari Untung.
 * Spesifikasi: batang ≤ 24px dengan ujung membulat 4px, garis 2px, grid hairline,
 * tooltip saat hover, teks selalu pakai warna teks (bukan warna seri).
 */
import {
    BarController,
    BarElement,
    CategoryScale,
    Chart,
    Filler,
    Legend,
    LinearScale,
    LineController,
    LineElement,
    PointElement,
    Tooltip,
} from 'chart.js';
import { rupiah, rupiahRingkas } from './format.js';

Chart.register(BarController, BarElement, LineController, LineElement, PointElement, CategoryScale, LinearScale, Tooltip, Legend, Filler);

export const WARNA = {
    seri1: '#4d5df0',
    seri2: '#e05a14',
    abu: '#c3c8d2',
    ink: '#121417',
    ink2: '#565b66',
    ink3: '#8b919c',
    grid: '#eceef1',
    surface: '#ffffff',
};

Chart.defaults.font.family = "'Plus Jakarta Sans Variable', ui-sans-serif, system-ui, sans-serif";
Chart.defaults.font.size = 12;
Chart.defaults.color = WARNA.ink2;
Chart.defaults.maintainAspectRatio = false;

const tooltip = {
    backgroundColor: WARNA.ink,
    titleColor: '#ffffff',
    bodyColor: '#e9eaee',
    padding: 12,
    cornerRadius: 12,
    boxPadding: 4,
    usePointStyle: true,
    titleFont: { weight: '600' },
    callbacks: {
        label: (ctx) => ` ${ctx.dataset.label}: ${rupiah(ctx.parsed.y)}`,
    },
};

const sumbuY = {
    beginAtZero: true,
    border: { display: false },
    grid: { color: WARNA.grid, drawTicks: false },
    ticks: { padding: 8, maxTicksLimit: 5, callback: (v) => rupiahRingkas(v) },
};

const sumbuX = {
    border: { color: '#d9dce2' },
    grid: { display: false },
    ticks: { padding: 6, maxRotation: 0, autoSkipPadding: 12 },
};

/**
 * Grafik penjualan harian: batang omzet + garis keuntungan (satu sumbu Rupiah).
 */
export function grafikPenjualan(canvas, { labels, omzet, untung }) {
    return new Chart(canvas, {
        data: {
            labels,
            datasets: [
                {
                    type: 'line',
                    label: 'Keuntungan',
                    data: untung,
                    borderColor: WARNA.seri2,
                    backgroundColor: WARNA.seri2,
                    borderWidth: 2,
                    cubicInterpolationMode: 'monotone',
                    pointRadius: 0,
                    pointHoverRadius: 5,
                    pointHoverBorderWidth: 2,
                    pointHoverBorderColor: WARNA.surface,
                    order: 0,
                },
                {
                    type: 'bar',
                    label: 'Omzet',
                    data: omzet,
                    backgroundColor: WARNA.seri1,
                    hoverBackgroundColor: '#3a49d8',
                    borderRadius: { topLeft: 4, topRight: 4 },
                    borderSkipped: 'bottom',
                    maxBarThickness: 20,
                    categoryPercentage: 0.7,
                    order: 1,
                },
            ],
        },
        options: {
            interaction: { mode: 'index', intersect: false },
            plugins: {
                legend: { display: false },
                tooltip,
            },
            scales: { x: sumbuX, y: sumbuY },
        },
    });
}

/**
 * Perbandingan simulasi: Kondisi awal (abu, de-emphasis) vs Simulasi (biru).
 */
export function grafikSimulasi(canvas, { awal, hasil }) {
    return new Chart(canvas, {
        type: 'bar',
        data: {
            labels: ['Omzet', 'Biaya', 'Keuntungan'],
            datasets: [
                {
                    label: 'Kondisi awal',
                    data: awal,
                    backgroundColor: WARNA.abu,
                    borderRadius: { topLeft: 4, topRight: 4 },
                    borderSkipped: 'bottom',
                    maxBarThickness: 24,
                    categoryPercentage: 0.55,
                    barPercentage: 0.9,
                },
                {
                    label: 'Simulasi',
                    data: hasil,
                    backgroundColor: WARNA.seri1,
                    borderRadius: { topLeft: 4, topRight: 4 },
                    borderSkipped: 'bottom',
                    maxBarThickness: 24,
                    categoryPercentage: 0.55,
                    barPercentage: 0.9,
                },
            ],
        },
        options: {
            interaction: { mode: 'index', intersect: false },
            plugins: { legend: { display: false }, tooltip },
            scales: { x: sumbuX, y: sumbuY },
            animation: { duration: 250 },
        },
    });
}

export function perbaruiData(chart, datasets, labels) {
    if (labels) chart.data.labels = labels;
    datasets.forEach((data, i) => {
        chart.data.datasets[i].data = data;
    });
    chart.update();
}
