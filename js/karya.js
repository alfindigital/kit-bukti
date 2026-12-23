// Studi kasus: selisih hasil, pencarian nama klien, penahan ekspor, dan susunan dokumennya. Murni.
import { tulisDesimal, tulisPersen } from './angka.js';
import { titik } from './teks.js';
import { KERJA, SISI, IZIN_GAMBAR } from './skema.js';

const satuanPersen = (s) => /^(%|persen)$/i.test(s.trim());
const nilai = (n, satuan) => (satuanPersen(satuan) ? `${tulisDesimal(n)}%` : `${tulisDesimal(n)}${satuan ? ` ${satuan}` : ''}`);
export function tulisSelisih(h) {
  if (h.sebelum === null || h.sesudah === null) return '';
  const d = h.sesudah - h.sebelum;
  if (d === 0) return 'tidak berubah';
  const arah = d > 0 ? 'naik' : 'turun';
  if (satuanPersen(h.satuan)) return `${arah} ${tulisDesimal(Math.abs(d))} poin persen`;
  const jumlah = nilai(Math.abs(d), h.satuan);
  // sebelum 0 atau minus: persennya tidak punya arti, jadi tidak ditulis
  return h.sebelum > 0 ? `${arah} ${tulisPersen(d, h.sebelum)} (${jumlah})` : `${arah} ${jumlah}`;
}
export function kalimatHasil(h) {
  const isi = h.sebelum === null ? `${nilai(h.sesudah, h.satuan)} sesudah proyek, nilai sebelumnya tidak dicatat`
    : h.sesudah === null ? `${nilai(h.sebelum, h.satuan)} sebelum proyek, nilai sesudahnya tidak dicatat`
      : `${nilai(h.sebelum, h.satuan)} menjadi ${nilai(h.sesudah, h.satuan)} sesudah proyek, ${tulisSelisih(h)}`;
  return `${h.nama}: ${isi}.${h.periode ? ` Periode: ${titik(h.periode)}` : ''}${h.sumber ? ` Sumber: ${titik(h.sumber)}` : ''}`;
}

// ---------- nama klien ----------
const polos = (s) => s.normalize('NFKD').toLowerCase().replace(/\p{M}/gu, '');
const kata = (s) => polos(s).match(/[\p{L}\p{N}]+/gu) || [];
const rapat = (s) => kata(s).join('');
const uraiTautan = (s) => { try { return decodeURIComponent(s); } catch { return s; } };
// Nama 1 sampai 3 huruf dicari sebagai kata utuh ("Ani" bukan "animasi"). Selebihnya dicari di mana pun.
export const namaPendek = (nama) => rapat(nama).length < 4;
export function memuatNama(teks, nama) {
  const cari = rapat(nama);
  if (!cari) return false;
  if (!namaPendek(nama)) return rapat(teks).includes(cari);
  const k = kata(teks);
  for (let i = 0; i < k.length; i += 1) {
    let s = '';
    for (let j = i; j < k.length && s.length < cari.length; j += 1) { s += k[j]; if (s === cari) return true; }
  }
  return false;
}
// Semua tulisan di studi kasus: [letak, teks]
function semuaTeks(r, gambar) {
  const out = [['Judul', r.judul], ['Masalah', r.masalah], ['Batasan', r.batasan], ['Peran saya', r.peran],
    ...r.saya.map((t, i) => [`Yang saya kerjakan, butir ${i + 1}`, t]), ...r.orang.map((t, i) => [`Yang dikerjakan tim atau orang lain, butir ${i + 1}`, t]),
    ...r.keputusan.flatMap((k, i) => [[`Keputusan ${i + 1}`, k.apa], [`Alasan keputusan ${i + 1}`, k.alasan]]),
    ['Sebelum', r.sebelum], ['Sesudah', r.sesudah],
    ...r.hasil.flatMap((h, i) => [[`Hasil ${i + 1}, nama ukuran`, h.nama], [`Hasil ${i + 1}, satuan`, h.satuan], [`Hasil ${i + 1}, periode`, h.periode], [`Hasil ${i + 1}, sumber`, h.sumber]]),
    ['Tautan demo', uraiTautan(r.tautan)], ['Pelajaran', r.pelajaran], ['Sebutan pengganti klien', r.pengganti]];
  gambar.forEach((g, i) => out.push([`Keterangan gambar ${i + 1}`, g.ket], [`Nama berkas gambar ${i + 1}`, g.nama]));
  return out;
}
export const letakNama = (r, gambar) => (r.sebut === 'tidak' && r.klien ? semuaTeks(r, gambar).filter(([, t]) => t && memuatNama(t, r.klien)).map(([l]) => l) : []);

// Yang menahan ekspor final. Tidak ada yang diganti diam-diam.
export function penahan(r, gambar) {
  const out = [];
  if (!r.kerja) out.push('Pilih dulu: karya sendiri atau karya tim.');
  if (r.kerja === 'tim' && !r.saya.length) out.push('Bagian "Yang saya kerjakan" masih kosong. Karya tim harus menyebut bagianmu sendiri.');
  if (r.kerja === 'tim') r.hasil.forEach((h, i) => { if (!h.milik) out.push(`Hasil ${i + 1} (${h.nama}) belum dipilih: hasil kerja saya atau hasil tim.`); });
  if (r.klien && !r.sebut) out.push('Belum dipilih apakah nama klien boleh disebut.');
  if (r.sebut === 'boleh' && !r.klien) out.push('Nama klien dipilih boleh disebut, tetapi namanya belum diisi.');
  if (r.sebut === 'tidak') {
    if (!rapat(r.klien)) out.push('Isi nama klien supaya bisa dicari. Nama itu tidak ikut diekspor.');
    if (!r.pengganti) out.push('Isi sebutan pengganti klien, misalnya "toko roti di Bandung".');
    const letak = letakNama(r, gambar);
    if (letak.length) out.push(`Nama klien masih tertulis di: ${letak.join('; ')}.`);
  }
  return out;
}
export const gambarBoleh = (gambar) => gambar.filter((g) => g.izin === 'ada');

// ---------- dokumen ----------
export function dokKarya(r, gambar, contoh = false) {
  const d = [{ j: 'h1', t: r.judul }];
  const bagian = (judul, t) => { if (t) d.push({ j: 'h2', t: judul }, { j: 'p', t }); };
  const butir = (judul, l) => { if (l.length) d.push({ j: 'h2', t: judul }, { j: 'ul', l }); };
  if (contoh) d.push({ j: 'tegas', t: 'DATA CONTOH, semuanya karangan.' });
  if (r.kerja) d.push({ j: 'p', t: `${KERJA[r.kerja]}.` });
  const klien = r.sebut === 'boleh' ? r.klien : r.sebut === 'tidak' ? r.pengganti : '';
  if (klien) d.push({ j: 'p', label: 'Klien', t: klien });
  bagian('Masalah', r.masalah);
  bagian('Batasan', r.batasan);
  bagian('Peran saya', r.peran);
  butir('Yang saya kerjakan', r.saya);
  butir('Yang dikerjakan tim atau orang lain', r.orang);
  butir('Keputusan penting', r.keputusan.map((k) => (k.alasan ? `${titik(k.apa)} Alasannya: ${k.alasan}` : k.apa)));
  const boleh = gambarBoleh(gambar);
  for (const sisi of ['sebelum', 'sesudah']) {
    const g = boleh.filter((x) => x.sisi === sisi);
    if (r[sisi] || g.length) d.push({ j: 'h2', t: SISI[sisi] });
    if (r[sisi]) d.push({ j: 'p', t: r[sisi] });
    for (const x of g) d.push({ j: 'gambar', id: x.id, w: x.w, h: x.h, t: x.ket });
  }
  const hasil = (judul, l) => butir(judul, l.map(kalimatHasil));
  if (r.kerja === 'tim') {
    hasil('Hasil kerja saya', r.hasil.filter((h) => h.milik === 'saya'));
    hasil('Hasil tim', r.hasil.filter((h) => h.milik === 'tim'));
    hasil('Hasil yang belum dipilih pemiliknya', r.hasil.filter((h) => !h.milik));
  } else hasil('Hasil', r.hasil);
  if (r.hasil.length) d.push({ j: 'kecil', t: 'Angka menunjukkan keadaan sebelum dan sesudah proyek. Penyebab perubahannya tidak disimpulkan.' });
  if (r.tautan) d.push({ j: 'h2', t: 'Tautan demo' }, { j: 'tautan', t: r.tautan });
  bagian('Yang belum berhasil atau pelajaran', r.pelajaran);
  return d;
}
export const gambarTertinggal = (gambar) => gambar.map((g, i) => ({ g, i })).filter((x) => x.g.izin !== 'ada').map(({ g, i }) => `Gambar ${i + 1}${g.ket ? ` (${g.ket})` : ''}: ${IZIN_GAMBAR[g.izin].toLowerCase()}`);
