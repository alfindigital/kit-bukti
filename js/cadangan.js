// Berkas cadangan: JSON biasa, satu catatan per baris, supaya cadangan bergambar bisa dibaca bertahap
// tanpa satu teks raksasa di memori. Murni.
import { Ditolak, tolak } from './galat.js';
import { APP, VERSI_CADANGAN, STORES, KV, BATAS, MAKS_BERKAS, MAKS_SEMUA_GAMBAR, berbentuk, jpegBenar, lepaskanYatim } from './skema.js';

export function keBase64(d) {
  const out = [];
  for (let i = 0; i < d.length; i += 0x6000) out.push(btoa(String.fromCharCode.apply(null, d.subarray(i, i + 0x6000))));
  return out.join('');
}
export function dariBase64(s) {
  const b = atob(s);
  const d = new Uint8Array(b.length);
  for (let i = 0; i < b.length; i += 1) d[i] = b.charCodeAt(i);
  return d;
}

// berkas: Map id -> Uint8Array. Hasilnya potongan teks untuk Blob.
export function susunCadangan(s, berkas, at) {
  const isi = [];
  for (const store of STORES) {
    for (const row of s[store].values()) {
      if (store !== 'gambar') { isi.push(JSON.stringify([store, row])); continue; }
      const d = berkas.get(row.id);
      isi.push(JSON.stringify(jpegBenar(d) && d.length === row.ukuran ? [store, row, keBase64(d)] : ['rusak', { store, row }]));
    }
  }
  for (const [k, v] of Object.entries(s.kv)) if (k !== 'backup') isi.push(JSON.stringify(['kv', { k, v }]));
  for (const x of s.rusak) isi.push(JSON.stringify(['rusak', x]));
  const bagian = [`{"app":"${APP}","versi":${VERSI_CADANGAN},"at":${at},"jumlah":${isi.length},"baris":[\n`];
  isi.forEach((x, i) => bagian.push(i < isi.length - 1 ? `${x},\n` : `${x}\n`));
  bagian.push(']}\n');
  return bagian;
}

async function* baris(blob) {
  const pembaca = blob.stream().pipeThrough(new TextDecoderStream()).getReader();
  let sisa = [];
  for (;;) {
    // berkas bisa hilang atau berubah saat dibaca (dipindah, unduhan belum selesai)
    const { value, done } = await pembaca.read().catch(() => tolak('Berkas tidak bisa dibaca sampai selesai. Pastikan unduhannya sudah selesai, lalu pilih lagi.'));
    if (done) break;
    let mulai = 0;
    for (let i = value.indexOf('\n'); i >= 0; i = value.indexOf('\n', mulai)) {
      sisa.push(value.slice(mulai, i));
      yield sisa.join('');
      sisa = [];
      mulai = i + 1;
    }
    sisa.push(value.slice(mulai));
  }
  const ekor = sisa.join('');
  if (ekor) yield ekor;
}

const BUKAN = 'Ini bukan berkas cadangan Kit Bukti.';
const TERPOTONG = 'Berkas cadangan terpotong atau rusak di bagian bingkainya. Tidak ada yang dipulihkan.';

function penampung() {
  const data = Object.fromEntries(STORES.map((s) => [s, new Map()]));
  const berkas = new Map();
  const rusak = [];
  const kv = {};
  let lama = 0;
  return {
    masuk(pasang) {
      const [store, row, isi] = Array.isArray(pasang) ? pasang : [];
      if (store === 'rusak') { lama += 1; return; }
      if (store === 'kv') {
        if (row && Object.hasOwn(KV, row.k) && KV[row.k](row.v)) kv[row.k] = row.v; else rusak.push({ store: 'kv', row });
        return;
      }
      if (!STORES.includes(store) || !berbentuk(store, row) || data[store].has(row.id)) { rusak.push({ store: String(store), row }); return; }
      if (store === 'gambar') {
        let d = null;
        try { d = dariBase64(isi); } catch { /* diperiksa di bawah */ }
        if (!jpegBenar(d) || d.length !== row.ukuran) { rusak.push({ store, row }); return; }
        berkas.set(row.id, d);
      }
      data[store].set(row.id, row);
    },
    cacat() { rusak.push({ store: 'baris', row: null }); },
    selesai() {
      rusak.push(...lepaskanYatim(data, berkas));
      let total = 0;
      for (const g of data.gambar.values()) total += g.ukuran;
      if (STORES.some((s) => data[s].size > BATAS[s]) || total > MAKS_SEMUA_GAMBAR) tolak('Isi cadangan melebihi batas aplikasi. Tidak dipulihkan.');
      return { data, berkas, kv, rusak, rusakLama: lama, jumlah: Object.fromEntries(STORES.map((s) => [s, data[s].size])) };
    },
  };
}

export async function bacaCadangan(blob) {
  if (blob.size > MAKS_BERKAS) tolak('Berkas terlalu besar.');
  const p = penampung();
  let jumlah = null;
  let n = 0;
  let tutup = false;
  let lain = false;
  for await (const mentah of baris(blob)) {
    const b = mentah.replace(/\r$/, '').replace(/^\uFEFF/, '');
    if (jumlah === null) {
      let kepala = null;
      if (b.endsWith('"baris":[')) { try { kepala = JSON.parse(`${b}]}`); } catch { /* diperiksa di bawah */ } }
      if (!kepala) { lain = true; break; }
      if (kepala.app !== APP) tolak(BUKAN);
      if (kepala.versi !== VERSI_CADANGAN) tolak('Versi cadangan ini tidak dikenal.');
      jumlah = kepala.jumlah;
      continue;
    }
    if (tutup) { if (b.trim()) tolak(TERPOTONG); continue; }
    if (b === ']}') { tutup = true; continue; }
    n += 1;
    let pasang;
    try { pasang = JSON.parse(b.replace(/,$/, '')); } catch { p.cacat(); continue; }
    p.masuk(pasang);
  }
  if (lain) return bacaUtuh(blob);
  if (!tutup || n !== jumlah) tolak(TERPOTONG);
  return p.selesai();
}

// Berkas yang susunan barisnya sudah diubah (misalnya dirapikan editor) dibaca sekaligus.
async function bacaUtuh(blob) {
  let obj;
  try { obj = JSON.parse((await blob.text()).replace(/^\uFEFF/, '')); } catch { throw new Ditolak('Isi berkas rusak, terpotong, atau bukan cadangan Kit Bukti.'); }
  if (!obj || obj.app !== APP || !Array.isArray(obj.baris)) tolak(BUKAN);
  if (obj.versi !== VERSI_CADANGAN) tolak('Versi cadangan ini tidak dikenal.');
  if (obj.baris.length !== obj.jumlah) tolak(TERPOTONG);
  const p = penampung();
  for (const x of obj.baris) p.masuk(x);
  return p.selesai();
}
