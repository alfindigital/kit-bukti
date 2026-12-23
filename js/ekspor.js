// CSV klaim dan iklan pesaing. Murni.
import { csv } from './teks.js';
import { JENIS_JANJI, STATUS, BUKTI_PESAING } from './skema.js';
import { kodeKlaim, petaKeadaan, batasRekap } from './hitung.js';

export function csvKlaim(s, hari, contoh = false) {
  const peta = petaKeadaan(s, hari);
  return csv([
    ['Keadaan per', hari, contoh ? 'DATA CONTOH' : ''],
    ['Kode', 'Kalimat', 'Produk', 'Jenis janji', 'Syarat', 'Lengkap menurut catatanmu', 'Alasan', 'Catatan', 'Lengkap sampai', 'Persetujuan', 'Pemilik persetujuan', 'Jumlah bukti', 'Diarsipkan'],
    ...[...s.klaim.values()].sort((a, b) => a.kode - b.kode).map((k) => {
      const x = peta.get(k.id);
      return [kodeKlaim(k), k.kalimat, k.produk, JENIS_JANJI[k.jenis], k.syarat, x.lengkap ? 'ya' : 'belum', x.alasan.map((a) => a.teks).join('; '), x.catatan.join('; '), x.lengkap ? x.habis || 'tanpa batas' : '', STATUS[k.setuju.status], k.setuju.pemilik, k.bukti.length, k.arsip ? 'ya' : ''];
    }),
  ]);
}
export const csvPesaing = (rows, contoh = false) => csv([
  [batasRekap(rows.length), contoh ? 'DATA CONTOH' : ''],
  ['Tanggal dilihat', 'Wilayah', 'Pengiklan', 'Janji', 'Jenis janji', 'Harga (rupiah)', 'Bukti yang ditunjukkan', 'Tautan'],
  ...rows.map((r) => [r.tanggal, r.wilayah, r.pengiklan, r.janji, JENIS_JANJI[r.jenis], r.harga ?? '', BUKTI_PESAING[r.bukti], r.tautan]),
]);
