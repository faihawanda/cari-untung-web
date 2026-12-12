/**
 * Halaman AI Mentor Warung.
 *
 * Default: rule-based (lib/mentor.js) — jalan 100% di browser, tanpa API key.
 * Opsional: kalau MENTOR_LLM_ENABLED=true di .env, pertanyaan juga dikirim ke
 * endpoint Laravel /api/mentor/ask yang meneruskan ke LLM. Kalau LLM gagal,
 * otomatis kembali ke jawaban rule-based.
 */
import { bootApp, initSaleModal } from './shell.js';
import { addMentorMessage, clearMentorMessages, listMentorMessages, listProducts, listSales } from '../services/db.js';
import { lengkapiProduk } from '../lib/calc.js';
import { analisisUsaha, CONTOH_PERTANYAAN, jawabPertanyaan, konteksUntukLLM, LEVEL, rekomendasiTeratas } from '../lib/mentor.js';
import { esc, persen, rupiah } from '../lib/format.js';
import { $, badgeStatus, icon, toast } from '../lib/ui.js';

const config = window.CariUntung || {};

const state = {
    uid: null,
    analisis: null,
    sibuk: false,
};

export async function init() {
    const { uid, profile } = await bootApp();
    state.uid = uid;
    initSaleModal(uid, muatAnalisis);

    $('#mentor-mode').textContent = config.llmEnabled ? 'AI (LLM) + rekomendasi berbasis aturan' : 'Rekomendasi berbasis aturan';

    $('#chat-suggestions').innerHTML = CONTOH_PERTANYAAN.map(
        (q) => `<button type="button" class="chip shrink-0" data-question="${esc(q)}">${esc(q)}</button>`,
    ).join('');
    $('#chat-suggestions').addEventListener('click', (e) => {
        const chip = e.target.closest('[data-question]');
        if (chip) tanya(chip.dataset.question);
    });

    $('#chat-form').addEventListener('submit', (e) => {
        e.preventDefault();
        const q = $('#chat-input').value.trim();
        if (q) tanya(q);
    });

    $('#chat-clear').addEventListener('click', async () => {
        if (!confirm('Hapus semua riwayat obrolan dengan mentor?')) return;
        await clearMentorMessages(state.uid);
        $('#chat-log').innerHTML = '';
        sapaan(profile);
        toast('Riwayat obrolan dihapus.');
    });

    await muatAnalisis();
    await muatRiwayat(profile);
}

async function muatAnalisis() {
    try {
        const [products, sales] = await Promise.all([listProducts(state.uid), listSales(state.uid, 60)]);
        state.analisis = analisisUsaha({ products: products.map(lengkapiProduk), sales });
        renderAnalisis();
    } catch (err) {
        console.error(err);
        toast('Gagal memuat data usaha.', 'error');
    }
}

function renderAnalisis() {
    const a = state.analisis;
    const { kesehatan, ringkas30, tren } = a;

    $('#a-score').textContent = kesehatan.total;
    $('#a-category').textContent = kesehatan.kategori.label;
    $('#a-ring').style.strokeDashoffset = String(263.9 * (1 - kesehatan.total / 100));
    $('#a-status').innerHTML = badgeStatus(ringkas30.status);

    $('#a-omzet').textContent = rupiah(ringkas30.omzet);
    $('#a-untung').textContent = rupiah(ringkas30.untung);
    $('#a-margin').textContent = ringkas30.omzet ? persen(ringkas30.margin) : '–';
    $('#a-tren').innerHTML =
        tren.persen === null
            ? '<span class="text-ink-3">–</span>'
            : `<span class="inline-flex items-center gap-1 ${tren.persen >= 0 ? 'text-good' : 'text-bad'}">${icon(tren.persen >= 0 ? 'trending-up' : 'trending-down', 'size-4')}${persen(Math.abs(tren.persen), 0)}</span>`;

    $('#a-findings').innerHTML = a.temuan.length
        ? a.temuan
              .slice(0, 6)
              .map((t) => {
                  const lv = LEVEL[t.level];
                  return `<li class="flex items-start gap-3 rounded-2xl bg-page px-3.5 py-3">
                        <span class="${lv.badge} mt-0.5 shrink-0">${icon(lv.ikon, 'size-3.5')}${lv.label}</span>
                        <span class="text-sm leading-snug">${esc(t.judul)}</span>
                    </li>`;
              })
              .join('')
        : `<li class="rounded-2xl bg-page p-4 text-sm text-ink-2">Belum ada temuan. Tambah produk & catat penjualan dulu.</li>`;

    $('#a-recs').innerHTML = rekomendasiTeratas(a).map(kartuRekomendasi).join('');
}

function kartuRekomendasi(r, i) {
    return `
    <li class="flex gap-3 rounded-2xl border border-line p-4">
        <span class="grid size-8 shrink-0 place-items-center rounded-full ${i === 0 ? 'bg-ink text-lime' : 'bg-page text-ink'} text-sm font-bold">${i + 1}</span>
        <div class="min-w-0">
            <p class="text-sm font-semibold leading-snug">${esc(r.judul)}</p>
            <p class="mt-1 text-sm leading-relaxed text-ink-2">${esc(r.aksi)}</p>
        </div>
    </li>`;
}

/* ------------------------------ Chat ------------------------------------ */

async function muatRiwayat(profile) {
    let riwayat = [];
    try {
        riwayat = await listMentorMessages(state.uid);
    } catch (err) {
        console.error(err);
    }
    if (!riwayat.length) return sapaan(profile);
    riwayat.forEach((m) => (m.role === 'user' ? bubbleUser(m.text) : bubbleMentor(m.jawaban || { pembuka: m.text, poin: [], rekomendasi: [] }, m.source)));
    scrollBawah();
}

function sapaan(profile) {
    const nama = (profile?.namaPemilik || 'Juragan').split(' ')[0];
    bubbleMentor({
        pembuka: `Halo ${nama}! Aku Mentor Warung. Aku sudah membaca data HPP dan penjualanmu. Mau tanya apa hari ini? Kamu juga bisa pilih contoh pertanyaan di bawah.`,
        poin: [],
        rekomendasi: [],
    });
}

async function tanya(pertanyaan) {
    if (state.sibuk || !state.analisis) return;
    state.sibuk = true;
    $('#chat-input').value = '';
    bubbleUser(pertanyaan);
    const loading = bubbleMengetik();
    scrollBawah();

    const jawaban = jawabPertanyaan(pertanyaan, state.analisis);
    let source = 'rule';

    if (config.llmEnabled) {
        try {
            const teks = await tanyaLLM(pertanyaan);
            if (teks) {
                jawaban.pembuka = teks;
                jawaban.poin = [];
                source = 'llm';
            }
        } catch (err) {
            console.warn('LLM tidak tersedia, pakai rule-based.', err);
        }
    } else {
        await new Promise((r) => setTimeout(r, 450)); // jeda kecil biar terasa natural
    }

    loading.remove();
    bubbleMentor(jawaban, source);
    scrollBawah();
    state.sibuk = false;

    // Simpan riwayat ke Firestore (tidak menghalangi UI)
    Promise.all([
        addMentorMessage(state.uid, { role: 'user', text: pertanyaan }),
        addMentorMessage(state.uid, {
            role: 'mentor',
            source,
            text: jawaban.pembuka,
            jawaban: {
                pembuka: jawaban.pembuka,
                poin: jawaban.poin,
                rekomendasi: jawaban.rekomendasi.map(({ judul, aksi, level }) => ({ judul, aksi, level })),
            },
        }),
    ]).catch((err) => console.error('Gagal menyimpan riwayat chat', err));
}

async function tanyaLLM(pertanyaan) {
    const res = await fetch(config.mentorEndpoint, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
            'X-CSRF-TOKEN': document.querySelector('meta[name=csrf-token]').content,
        },
        body: JSON.stringify({ question: pertanyaan, context: konteksUntukLLM(state.analisis) }),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    return data.answer;
}

function bubbleUser(text) {
    $('#chat-log').insertAdjacentHTML(
        'beforeend',
        `<div class="flex justify-end"><div class="max-w-[85%] rounded-3xl rounded-br-lg bg-ink px-4 py-3 text-sm leading-relaxed text-white">${esc(text)}</div></div>`,
    );
}

function bubbleMentor(j, source = 'rule') {
    const poin = j.poin?.length
        ? `<ul class="mt-3 space-y-2">${j.poin.map((p) => `<li class="flex gap-2"><span class="mt-2 size-1.5 shrink-0 rounded-full bg-brand"></span><span>${esc(p)}</span></li>`).join('')}</ul>`
        : '';
    const rekom = j.rekomendasi?.length
        ? `<div class="mt-4 space-y-2">
            <p class="text-xs font-semibold uppercase tracking-wide text-ink-3">Yang bisa kamu lakukan</p>
            ${j.rekomendasi
                .map(
                    (r, i) => `<div class="flex gap-3 rounded-2xl bg-surface p-3">
                    <span class="grid size-6 shrink-0 place-items-center rounded-full bg-lime text-xs font-bold text-ink">${i + 1}</span>
                    <div><p class="text-sm font-semibold leading-snug">${esc(r.judul)}</p><p class="mt-0.5 text-sm text-ink-2">${esc(r.aksi)}</p></div>
                </div>`,
                )
                .join('')}
        </div>`
        : '';
    const pembuka = esc(j.pembuka).replace(/\n/g, '<br>');

    $('#chat-log').insertAdjacentHTML(
        'beforeend',
        `<div class="flex gap-3">
            <span class="grid size-9 shrink-0 place-items-center rounded-full bg-lime text-ink">${icon('sparkles', 'size-4')}</span>
            <div class="max-w-[88%] rounded-3xl rounded-tl-lg bg-page px-4 py-3 text-sm leading-relaxed">
                <p>${pembuka}</p>${poin}${rekom}
                ${source === 'llm' ? `<p class="mt-3 text-[11px] text-ink-3">Dijawab oleh AI berdasarkan data usahamu. Tetap pertimbangkan kondisi di lapangan ya.</p>` : ''}
            </div>
        </div>`,
    );
}

function bubbleMengetik() {
    const el = document.createElement('div');
    el.className = 'flex gap-3';
    el.innerHTML = `<span class="grid size-9 shrink-0 place-items-center rounded-full bg-lime text-ink">${icon('sparkles', 'size-4')}</span>
        <div class="flex items-center gap-1 rounded-3xl rounded-tl-lg bg-page px-4 py-3">
            <span class="size-2 animate-bounce rounded-full bg-ink-3"></span>
            <span class="size-2 animate-bounce rounded-full bg-ink-3 [animation-delay:120ms]"></span>
            <span class="size-2 animate-bounce rounded-full bg-ink-3 [animation-delay:240ms]"></span>
        </div>`;
    $('#chat-log').appendChild(el);
    return el;
}

function scrollBawah() {
    const log = $('#chat-log');
    log.scrollTop = log.scrollHeight;
}
