// Keadaan aplikasi: penyimpanan aktif (asli atau contoh), isian yang belum disimpan, tema.
import { openDb, deleteDb } from './db.js';
import { createRepo, idBaru } from './repo.js';
import { Ditolak, jelaskan as jelaskanGalat } from './galat.js';
import { isiContoh } from './contoh.js';
import { beriTahu } from './ui.js';

export const DB_ASLI = 'kitbukti';
export const DB_CONTOH = 'kitbukti-contoh';
const MODE = 'kitbukti:mode';
const TEMA = 'kitbukti:tema';
const FORM = 'kitbukti:isian';

const ambil = (box, k) => { try { return box().getItem(k); } catch { return null; } };
const taruh = (box, k, v) => { try { if (v) box().setItem(k, v); else box().removeItem(k); } catch { /* bukan data penting */ } };
const lokal = () => localStorage;
const sesiTab = () => sessionStorage;

export const hooks = { render: async () => {}, kabar() {}, lain() {}, urung() {}, buangUrung() {}, ganti() {} };
const saluran = 'BroadcastChannel' in self ? new BroadcastChannel('kitbukti') : null;
export const app = { db: null, repo: null, contoh: false, persisted: false };

// ---------- isian yang belum disimpan ----------
let isian = {};
const kunciForm = () => FORM + (app.contoh ? ':contoh' : '');
export const simpanIsian = () => taruh(sesiTab, kunciForm(), Object.keys(isian).length ? JSON.stringify(isian) : '');
export function draf(nama, awal) {
  if (!isian[nama] && awal) isian[nama] = awal();
  return isian[nama];
}
export const buangDraf = (nama) => { delete isian[nama]; simpanIsian(); };
export function buangSemuaIsian() { isian = {}; simpanIsian(); }
export { idBaru };

export async function buka() {
  hooks.ganti();
  app.contoh = ambil(lokal, MODE) === 'contoh';
  const nama = app.contoh ? DB_CONTOH : DB_ASLI;
  app.db?.close();
  app.db = await openDb(nama);
  app.repo = createRepo({ db: app.db, contoh: app.contoh, onChange: () => saluran?.postMessage({ db: nama }) });
  try { isian = JSON.parse(ambil(sesiTab, kunciForm()) || '{}'); } catch { isian = {}; }
}

saluran?.addEventListener('message', (e) => {
  if (e.data?.mode) hooks.lain('mode');
  else if (e.data?.db === (app.contoh ? DB_CONTOH : DB_ASLI)) hooks.lain('data');
});

const bersihContoh = () => taruh(sesiTab, `${FORM}:contoh`, '');
export async function mulaiContoh() {
  await deleteDb(DB_CONTOH);
  const db = await openDb(DB_CONTOH);
  try { await isiContoh(createRepo({ db }), Date.now()); } finally { db.close(); }
  bersihContoh();
  taruh(lokal, MODE, 'contoh');
  await buka();
  saluran?.postMessage({ mode: true });
}
export async function tutupContoh() {
  bersihContoh();
  taruh(lokal, MODE, '');
  await buka();
  saluran?.postMessage({ mode: true });
  await deleteDb(DB_CONTOH);
}

export function jelaskan(err) {
  if (!(err instanceof Ditolak)) console.warn(err);
  return jelaskanGalat(err);
}
// Jalankan satu aksi. Gagal selalu diberitahukan, tidak pernah diam.
export async function aksi(fn, kabar) {
  try {
    await fn();
    if (kabar) hooks.kabar(kabar);
    await hooks.render();
    return true;
  } catch (err) {
    beriTahu(err instanceof Ditolak ? 'Belum bisa' : 'Belum tersimpan', jelaskan(err));
    return false;
  }
}
// Untuk dialog: galat tampil di dalam dialog yang tetap terbuka.
export async function dalamDialog(fn, kabar) {
  try { await fn(); } catch (err) { throw new Error(jelaskan(err)); }
  if (kabar) hooks.kabar(kabar);
  await hooks.render();
  return true;
}

export const tema = {
  get: () => ambil(lokal, TEMA) || '',
  set(v) { taruh(lokal, TEMA, v); this.apply(); },
  apply() {
    const v = this.get();
    if (v === 'terang' || v === 'gelap') document.documentElement.dataset.theme = v;
    else delete document.documentElement.dataset.theme;
  },
};
// Sesudah menyimpan: halaman isian diganti, jadi tombol kembali tidak membukanya lagi.
export function gantiKe(hash) {
  history.replaceState(null, '', hash);
  return hooks.render();
}
