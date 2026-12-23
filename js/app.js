// Kerangka aplikasi: rute, spanduk, urungkan, ganti hari, mulai.
import { h, fill, button, link, judul, tandaSibuk, gambarDulu } from './ui.js';
import { app, hooks, buka, tema, aksi, tutupContoh, simpanIsian } from './ctx.js';
import { perluCadangan, hampirPenuh } from './repo.js';
import { lupakanGambar } from './gambar.js';
import { viewKlaim, viewSatuKlaim, viewIsiKlaim, viewSetuju } from './view-klaim.js';
import { viewBukti, viewSatuBukti, viewIsiBukti } from './view-bukti.js';
import { viewMateri, viewSatuMateri, viewIsiMateri } from './view-materi.js';
import { viewNaskah, viewSatuNaskah, viewIsiNaskah } from './view-naskah.js';
import { viewPesaing, viewIsiPesaing } from './view-pesaing.js';
import { viewPanduan, viewSatuPanduan, viewIsiPanduan } from './view-panduan.js';
import { viewKarya, viewSatuKarya, viewIsiKarya, viewPratinjau } from './view-karya.js';
import { viewData, unduhCadangan } from './view-data.js';

const main = document.getElementById('main');
const banners = document.getElementById('banners');
const kabar = document.getElementById('kabar');
const dlg = document.getElementById('dlg');

let currentHash = null;
let urutan = 0;
let tertunda = false;
let pesanKabar = '';
let penuh = false;
let urung = null; // { teks, fn, contoh }
let fokusUrung = false;

// nama: [menu, daftar, satu, { baru, ubah, lain }]
const RUTE = {
  '': ['', viewKlaim],
  klaim: ['', null, viewSatuKlaim, { baru: viewIsiKlaim, ubah: viewIsiKlaim, setuju: viewSetuju }],
  bukti: ['', viewBukti, viewSatuBukti, { baru: viewIsiBukti, ubah: viewIsiBukti }],
  materi: ['materi', viewMateri, viewSatuMateri, { baru: viewIsiMateri, ubah: viewIsiMateri }],
  naskah: ['materi', viewNaskah, viewSatuNaskah, { baru: viewIsiNaskah, ubah: viewIsiNaskah }],
  pesaing: ['materi', viewPesaing, null, { baru: viewIsiPesaing, ubah: viewIsiPesaing }],
  panduan: ['materi', viewPanduan, viewSatuPanduan, { baru: viewIsiPanduan }],
  karya: ['karya', viewKarya, viewSatuKarya, { baru: viewIsiKarya, ubah: viewIsiKarya, pratinjau: viewPratinjau }],
  data: ['data', viewData],
};
function cari(name, args) {
  if (!Object.hasOwn(RUTE, name)) return [null, ''];
  const [tab, daftar, satu, lain = {}] = RUTE[name];
  const [a, b] = args;
  if (!a) return [daftar, tab];
  if (a === 'baru') return [lain.baru, tab];
  if (!b) return [satu, tab];
  return [Object.hasOwn(lain, b) && b !== 'baru' ? lain[b] : null, tab];
}

async function render() {
  const giliran = (urutan += 1);
  const hash = location.hash;
  const [name, ...args] = hash.replace(/^#\/?/, '').split('/');
  const [view, tab] = cari(name, args);
  let content, s;
  try {
    s = await app.repo.muat();
    content = view ? view(s, args) : [judul('Halaman tidak ada'), link('Ke daftar klaim', '#/', 'btn--primary')];
  } catch (err) {
    console.warn(err);
    content = [judul('Halaman ini gagal ditampilkan'), h('p', {}, 'Datamu tidak diubah. Muat ulang halaman. Jangan hapus data situs.'), link('Buka Data', '#/data', 'btn--primary')];
  }
  if (giliran !== urutan) return;
  tandaSibuk(false);
  tertunda = false;
  const first = currentHash === null;
  const moved = currentHash !== hash;
  currentHash = hash;
  for (const a of document.querySelectorAll('[data-tab]')) {
    if (a.dataset.tab === tab) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  }
  const y = window.scrollY;
  const el = document.activeElement;
  const focused = el?.id;
  const kursor = el?.type === 'search' || el?.tagName === 'TEXTAREA' ? el.selectionStart : null;
  const terbuka = moved ? [] : [...main.querySelectorAll('details[open][id]')].map((x) => x.id);
  fill(main, content);
  // Halaman yang memuat dokumen hanya mencetak dokumennya (lihat css, bagian print).
  document.body.classList.toggle('ada-dok', !!main.querySelector('.dok'));
  document.title = `${main.querySelector('h1')?.textContent || 'Klaim'} - Kit Bukti`;
  for (const id of terbuka) document.getElementById(id)?.setAttribute('open', '');
  renderBanners(s);
  kabar.textContent = pesanKabar;
  pesanKabar = '';
  window.scrollTo(0, moved ? 0 : y);
  if (fokusUrung && urung) {
    // dialog hapus masih terbuka saat halaman digambar ulang: gambar lagi sesudah tertutup, baru fokus
    if (dlg.open) dlg.addEventListener('close', () => render(), { once: true });
    else {
      fokusUrung = false;
      document.getElementById('urungkan')?.focus();
    }
    return;
  }
  if (dlg.open) return;
  if (moved && !first) main.focus({ preventScroll: true });
  else if (!moved && focused) {
    const baru = document.getElementById(focused) || main;
    baru.focus({ preventScroll: true });
    if (kursor !== null && baru.id === focused) baru.setSelectionRange?.(kursor, kursor);
  }
}

function renderBanners(s) {
  const list = [];
  const banner = (text, cls, ...extra) => list.push(h('div', { class: `banner ${cls}`, role: cls === 'banner--bad' ? 'alert' : null }, h('span', {}, text), ...extra));
  if (app.contoh) {
    banner('DATA CONTOH, semuanya karangan. Isian di sini DIBUANG saat keluar.', 'banner--contoh',
      button('Keluar dari contoh', () => aksi(async () => { urung = null; await tutupContoh(); location.hash = '#/'; }), 'btn--small', { id: 'keluar-contoh' }));
  }
  if (urung && urung.contoh === app.contoh) {
    banner(urung.teks, '', h('span', { class: 'tombol' },
      button('Urungkan', () => aksi(async () => {
        const pesan = await urung.fn();
        urung = null;
        hooks.kabar(`Dikembalikan.${pesan || ''}`);
      }), 'btn--small btn--primary', { id: 'urungkan' }),
      button('Tutup', () => { urung = null; renderBanners(s); main.focus({ preventScroll: true }); }, 'btn--small', { id: 'tutup-urung' })));
  }
  if (tertunda) banner('Data berubah di tab lain, atau hari sudah berganti. Isianmu tidak hilang.', 'banner--bad', button('Muat tampilan terbaru', () => render(), 'btn--small', { id: 'muat-baru' }));
  if (s?.rusak.length) banner(`${s.rusak.length} catatan rusak tidak ikut dihitung. Unduh cadangan, isinya tersimpan di situ.`, 'banner--bad', link('Menu Data', '#/data', 'btn--small'));
  const hampir = s ? hampirPenuh(s) : [];
  if (hampir.length || penuh) banner(`Hampir penuh: ${hampir.join(', ') || 'ruang browser'}. Unduh cadangan, lalu hapus yang tidak dipakai.`, 'banner--bad', link('Menu Data', '#/data', 'btn--small'));
  if (s && !app.contoh && perluCadangan(s, Date.now()) && !location.hash.startsWith('#/data')) {
    banner(s.kv.backup ? 'Cadangan terakhir sudah lebih dari 7 hari.' : 'Belum pernah dicadangkan. Data hanya ada di browser ini.', '',
      button('Unduh cadangan', () => aksi(unduhCadangan), 'btn--small', { id: 'banner-cadangan' }));
  }
  fill(banners, list);
}

// Halaman isian dan dialog tidak digambar ulang di tengah mengetik: cukup diberi tahu.
const sedangMengisi = () => dlg.open || !!main.querySelector('form.isian');
async function segarkan() {
  if (sedangMengisi()) { tertunda = true; renderBanners(await app.repo.muat()); } else await render();
}

// Ketukan dobel tidak boleh mengenai tombol lain yang bergeser ke bawah jari.
let ketukan = { t: -1e9, x: 0, y: 0 };
function saringKetukan(e) {
  const el = e.target.closest?.('button, a.btn');
  if (!el || e.detail === 0) return; // detail 0 = keyboard atau pembaca layar
  const t = performance.now();
  if (t - ketukan.t < 450 && Math.hypot(e.clientX - ketukan.x, e.clientY - ketukan.y) < 30) {
    e.preventDefault();
    e.stopImmediatePropagation();
    return;
  }
  ketukan = { t, x: e.clientX, y: e.clientY };
}

hooks.render = render;
hooks.kabar = (t) => {
  pesanKabar = app.contoh ? `Data contoh (akan dibuang): ${t}` : t;
  kabar.textContent = pesanKabar;
};
hooks.urung = (teks, fn) => { urung = { teks, fn, contoh: app.contoh }; fokusUrung = true; };
hooks.buangUrung = () => { urung = null; };
hooks.ganti = lupakanGambar;
hooks.lain = async (jenis) => {
  if (jenis === 'mode') { if (dlg.open) dlg.close(); urung = null; await buka(); await render(); return; }
  await segarkan();
};

async function mulai() {
  tema.apply();
  document.getElementById('skip').addEventListener('click', (e) => { e.preventDefault(); main.focus(); });
  try {
    await buka();
  } catch (err) {
    console.warn(err);
    fill(main, judul('Penyimpanan diblokir'), h('p', {}, 'Browser ini tidak mengizinkan aplikasi menyimpan data. Jangan pakai mode samaran atau blokir data situs, lalu muat ulang.'));
    return;
  }
  for (const ev of ['input', 'change', 'click']) document.addEventListener(ev, () => queueMicrotask(simpanIsian));
  document.addEventListener('click', saringKetukan, true);
  document.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.repeat) e.preventDefault(); });
  window.addEventListener('hashchange', () => { if (dlg.open) dlg.close(); render(); });
  window.addEventListener('storage', (e) => { if (e.key === 'kitbukti:tema') tema.apply(); });
  // Lewat tengah malam: keadaan klaim dihitung ulang untuk hari yang baru.
  let hari = app.repo.hariIni();
  const cekHari = async () => {
    if (app.repo.hariIni() === hari) return;
    hari = app.repo.hariIni();
    await segarkan();
  };
  setInterval(cekHari, 5000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) cekHari(); });
  await gambarDulu();
  await render();
  try {
    app.persisted = (await navigator.storage?.persisted?.()) || (await navigator.storage?.persist?.()) || false;
    const e = await navigator.storage?.estimate?.();
    penuh = !!e?.quota && e.usage / e.quota > 0.8;
    if (location.hash === '#/data' || penuh) await render();
  } catch { app.persisted = false; }
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    navigator.serviceWorker.register('sw.js').catch(() => { /* mode offline itu bonus */ });
  }
}
mulai();
