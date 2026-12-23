// Susunan dokumen naskah demo dan panduan mitra. Murni.
import { tulisHari } from './tanggal.js';
import { KERANGKA } from './skema.js';
import { titik } from './teks.js';
import { alasanNaskah, perluTerbitanBaru } from './hitung.js';

export const JUDUL_DRAF = 'DRAF, BELUM SIAP DIPAKAI';
const contohnya = (contoh) => (contoh ? [{ j: 'tegas', t: 'DATA CONTOH, semuanya karangan.' }] : []);

export function dokNaskah(s, peta, n, hari, contoh = false) {
  const alasan = alasanNaskah(s, peta, n);
  const d = alasan.length ? [{ j: 'h1', t: JUDUL_DRAF }, { j: 'ul', l: alasan }, { j: 'h2', t: n.nama }] : [{ j: 'h1', t: n.nama }, { j: 'kecil', t: `Lengkap menurut catatan pembuat naskah per ${tulisHari(hari)}.` }];
  d.push(...contohnya(contoh), { j: 'kecil', t: `Kerangka: ${KERANGKA[n.kerangka].nama}` });
  if (n.terbuka) d.push({ j: 'p', label: 'Keterbukaan (wajib ikut)', t: n.terbuka });
  for (const b of n.baris) {
    const k = b.klaim ? s.klaim.get(b.klaim) : null;
    if (b.jenis === 'cerita' ? b.teks : k) d.push({ j: 'p', label: b.bagian, t: k ? k.kalimat : b.teks });
    if (k?.syarat) d.push({ j: 'p', label: 'Syarat (wajib ikut)', t: k.syarat });
  }
  return d;
}

export function dokPanduan(p, contoh = false) {
  const d = [{ j: 'h1', t: `Panduan promosi untuk mitra, terbitan ${p.nomor}` }, { j: 'p', t: `Diterbitkan ${tulisHari(p.tanggal)}.` }, ...contohnya(contoh)];
  d.push({ j: 'h2', t: 'Kalimat yang boleh dipakai' }, { j: 'p', t: 'Pakai persis seperti tertulis, bersama syaratnya.' },
    { j: 'ul', l: p.boleh.map((b) => `K${b.kode}: "${b.kalimat}"${b.syarat ? ` Syarat yang harus ikut ditulis: ${titik(b.syarat)}` : ''} ${b.habis ? `(Boleh dipakai sampai ${tulisHari(b.habis)}.)` : '(Tanpa batas tanggal.)'}`) });
  if (p.jangan.length) d.push({ j: 'h2', t: 'Kalimat yang jangan dipakai' }, { j: 'ul', l: p.jangan.map((x) => `"${x.kalimat}" Alasannya: ${x.alasan}`) });
  d.push({ j: 'h2', t: 'Keterbukaan hubungan' }, { j: 'p', t: 'Kalimat ini harus ada di setiap unggahan:' }, { j: 'tegas', t: p.terbuka });
  if (p.contoh) d.push({ j: 'h2', t: 'Contoh unggahan' }, { j: 'p', t: p.contoh });
  if (p.koreksi.length) {
    d.push({ j: 'h2', t: 'Contoh koreksi' });
    for (const k of p.koreksi) d.push({ j: 'p', label: 'Sebelum', t: k.sebelum }, { j: 'p', label: 'Sesudah', t: k.sesudah });
  }
  if (p.alur.length) d.push({ j: 'h2', t: 'Alur persetujuan' }, { j: 'ul', l: p.alur.map((a, i) => `Langkah ${i + 1}: ${titik(a.langkah)}${a.siapa ? ` Oleh: ${titik(a.siapa)}` : ''}${a.lama ? ` Lama: ${titik(a.lama)}` : ''}`) });
  return d;
}
// Terbitan basi yang disalin atau dicetak diberi catatan di atasnya. Isi terbitannya sendiri tetap.
export function dokPanduanKini(s, peta, p, hari, contoh = false) {
  const alasan = perluTerbitanBaru(s, peta, p);
  return [...(alasan.length ? [{ j: 'tegas', t: `PERLU TERBITAN BARU. Diperiksa ${tulisHari(hari)}:` }, { j: 'ul', l: alasan }] : []), ...dokPanduan(p, contoh)];
}
