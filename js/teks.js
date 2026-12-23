// Teks bersama: perapian isian, tautan, CSV yang tidak dibaca sebagai rumus, nama berkas. Murni.
import { tolak } from './galat.js';

const utuh = (s) => String(s ?? '').replace(/[\uD800-\uDFFF]/gu, '');
export const jumlahHuruf = (s) => { let n = 0; for (const _ of s) n += 1; return n; };
// Satu baris: spasi dirapatkan, karakter kendali dibuang.
export const rapikan = (s) => utuh(s).replace(/\s+/g, ' ').replace(/[\u0000-\u001f\u007f-\u009f]/g, '').trim();
// Banyak baris: pindah baris dipertahankan, paling banyak satu baris kosong berturut-turut.
export const rapikanBaris = (s) => utuh(s).replace(/\r\n?/g, '\n').split('\n').map(rapikan).join('\n').replace(/\n{3,}/g, '\n\n').trim();

// Menutup potongan kalimat sebelum disambung dengan kalimat berikutnya.
export const titik = (t) => (/[.!?]["')]*$/.test(t) ? t : `${t}.`);

// Teks yang kepanjangan ditolak, tidak dipotong diam-diam.
function ukur(t, n, label, wajib) {
  if (wajib && !t) tolak(`${label} belum diisi.`);
  const ada = jumlahHuruf(t);
  if (ada > n) tolak(`${label} terlalu panjang: ${ada} huruf, paling banyak ${n}.`);
  return t;
}
export const isiTeks = (x, n, label, wajib = false) => ukur(rapikan(x), n, label, wajib);
export const isiBaris = (x, n, label, wajib = false) => ukur(rapikanBaris(x), n, label, wajib);

// Hanya http dan https, tanpa nama pengguna atau sandi di alamatnya.
export function tautanBenar(s) {
  if (typeof s !== 'string' || !/^https?:\/\//i.test(s) || /[\s\u0000-\u001f\u007f]/.test(s)) return false;
  try {
    const u = new URL(s);
    return (u.protocol === 'http:' || u.protocol === 'https:') && !!u.hostname && !u.username && !u.password;
  } catch { return false; }
}
export function isiTautan(x, n, label) {
  const t = isiTeks(x, n, label);
  if (t && !tautanBenar(t)) tolak(`${label} harus alamat lengkap yang diawali https:// atau http:// dan tanpa spasi.`);
  return t;
}

// Teks yang bisa dibaca spreadsheet sebagai rumus diberi kutip tunggal. Angka asli dibiarkan.
export function selCsv(v) {
  if (typeof v === 'number') return String(v);
  let s = String(v ?? '');
  if (/^'*(\s*[=+\-@]|[\t\r\n])/.test(s)) s = "'" + s;
  // Excel berbahasa Indonesia memisah kolom di titik koma, jadi awal potongannya ikut dijaga.
  s = s.replace(/[;\t\r\n](?=[\s"]*[=+\-@])/g, "$&'");
  return /[",;\r\n\t]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}
export const csv = (rows) => '\uFEFF' + rows.map((r) => r.map(selCsv).join(',')).join('\r\n') + '\r\n';
export const jadiNama = (s) => rapikan(s).normalize('NFKD').toLowerCase().replace(/\p{M}/gu, '').replace(/[^a-z0-9]+/g, '-').slice(0, 50).replace(/^-+|-+$/g, '');
export const namaBerkas = (awal, hari, akhiran) => `kit-bukti-${awal}-${hari}.${akhiran}`;
// Kata-katanya saja: tanpa tanda baca, beda huruf besar-kecil, dan aksen.
// Pemeriksaan kasar dulu (cepat): sebagian besar teks tidak memuat tanda baca gabung sama sekali.
const MUNGKIN_TANDA = /[\u0300-\u036f\u0483-\u0489\u0591-\u1dff\u20d0-\u20ff\u2cef-\u2cf1\u2de0-\u2dff\u302a-\u309a\ua66f-\uabed\ufb1e\ufe00-\ufe2f]/;
export function kata(s) {
  let t = (/^[\x20-\x7e]*$/.test(s) ? s : s.normalize('NFKD')).toLowerCase();
  if (MUNGKIN_TANDA.test(t)) t = t.replace(/\p{M}+/gu, '');
  return t.match(/[\p{L}\p{N}]+/gu) || [];
}
