// Bentuk tiap catatan. Dipakai saat membaca penyimpanan, menyimpan, dan memulihkan cadangan.
import { hariBenar } from './tanggal.js';
import { tautanBenar, jumlahHuruf } from './teks.js';
import { MAKS_RP, MAKS_DESIMAL } from './angka.js';

export const APP = 'kit-bukti';
export const VERSI_CADANGAN = 1;
export const STORES = ['bukti', 'klaim', 'materi', 'naskah', 'pesaing', 'karya', 'panduan', 'gambar'];
// berkas = isi gambar (byte), dipisah dari keterangannya supaya daftar tetap ringan dibaca
export const SEMUA_STORE = [...STORES, 'berkas', 'kv'];
export const BATAS = { bukti: 500, klaim: 500, materi: 200, naskah: 200, pesaing: 1000, karya: 100, panduan: 50, gambar: 100 };
export const NAMA_STORE = { bukti: 'bukti', klaim: 'klaim', materi: 'iklan dan halaman', naskah: 'naskah', pesaing: 'iklan pesaing', karya: 'studi kasus', panduan: 'terbitan panduan', gambar: 'gambar' };
export const MAKS_GAMBAR = 500000; // byte per gambar sesudah diperkecil
export const MAKS_SEMUA_GAMBAR = 40000000;
export const SISI_GAMBAR = 1600;
export const MAKS = { taut: 10, klaimMateri: 20, baris: 20, hasil: 10, butir: 20, keputusan: 10, boleh: 50, jangan: 30, koreksi: 10, alur: 15 };
export const PANJANG = { kalimat: 500, judul: 150, nama: 100, kecil: 40, tautan: 1000, letak: 300, syarat: 300, catatan: 500, butir: 300, uraian: 2000, contoh: 3000 };
// Batas berkas pulihkan diturunkan dari kasus terbesar: semua penuh, teks sepanjang batas dengan huruf 4 byte,
// gambar 40 MB jadi teks base64 (4/3), lalu ditambah ruang seperlima. Diukur di tests/batas.test.js.
const BYTE_TERBESAR = { bukti: 8300, klaim: 9000, materi: 18500, naskah: 47000, pesaing: 7400, karya: 162000, panduan: 350000, gambar: 1700 };
export const MAKS_BERKAS = Math.ceil((STORES.reduce((a, s) => a + BATAS[s] * BYTE_TERBESAR[s], 0) + (MAKS_SEMUA_GAMBAR * 4) / 3) * 1.2);

export const JENIS_BUKTI = { uji: 'Hasil uji', dokumen: 'Dokumen', foto: 'Foto atau tangkapan layar', testimoni: 'Testimoni', data: 'Data sendiri', pemasok: 'Keterangan pemasok', lain: 'Lain' };
export const PERLU_IZIN = { foto: 'foto', testimoni: 'testimoni' };
export const IZIN = { ada: 'Sudah ada izin', belum: 'Belum ada izin', tidakperlu: 'Tidak perlu izin' };
export const MASA = { tanggal: 'Sampai tanggal tertentu', tanpa: 'Tanpa batas' };
export const JENIS_JANJI = { mutu: 'Mutu atau hasil', harga: 'Harga', banding: 'Perbandingan', angka: 'Angka', testimoni: 'Testimoni', garansi: 'Garansi', lain: 'Lain' };
export const NILAI = { ya: 'Ya', sebagian: 'Hanya sebagian', tidak: 'Tidak' };
export const STATUS = { belum: 'Belum diminta', diminta: 'Sudah diminta', disetujui: 'Disetujui', ditolak: 'Ditolak' };
export const SAMA = { ya: 'Ya, sama', beda: 'Beda' };
export const BUKTI_PESAING = { ada: 'Ada', tidak: 'Tidak ada', taklihat: 'Tidak terlihat' };
export const KERANGKA = {
  masalah: { nama: 'Masalah, pakai, hasil', baris: [['Masalah', 'cerita'], ['Saat mencoba', 'cerita'], ['Cara pakai', 'cerita'], ['Hasil', 'klaim'], ['Ajakan', 'cerita']] },
  banding: { nama: 'Cara lama dibanding cara ini', baris: [['Cara lama', 'cerita'], ['Repotnya', 'cerita'], ['Cara ini', 'cerita'], ['Bedanya', 'klaim'], ['Ajakan', 'cerita']] },
  ragu: { nama: 'Menjawab satu keraguan pembeli', baris: [['Keraguan pembeli', 'cerita'], ['Jawaban', 'klaim'], ['Yang perlu diketahui', 'cerita'], ['Ajakan', 'cerita']] },
};
export const KERJA = { sendiri: 'Karya sendiri', tim: 'Karya tim' };
export const MILIK = { saya: 'Hasil kerja saya', tim: 'Hasil tim' };
export const SEBUT = { boleh: 'Boleh disebut', tidak: 'Tidak boleh disebut' };
export const IZIN_GAMBAR = { ada: 'Sudah ada izin', belum: 'Belum ditanya', tidak: 'Tidak diizinkan' };
export const SISI = { sebelum: 'Sebelum', sesudah: 'Sesudah' };

const obj = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
const str = (x, max, min = 0) => typeof x === 'string' && x.length >= min && (x.length <= max || (x.length <= max * 2 && jumlahHuruf(x) <= max));
const bil = (x, lo, hi) => Number.isSafeInteger(x) && x >= lo && x <= hi;
const pilih = (x, o) => typeof x === 'string' && Object.hasOwn(o, x);
const atauKosong = (x, o) => x === '' || pilih(x, o);
const id = (x) => str(x, 40, 1);
const daftar = (x, maks, f) => Array.isArray(x) && x.length <= maks && x.every((y) => f(y));
const unik = (a) => new Set(a).size === a.length;
const tautan = (x) => x === '' || (str(x, PANJANG.tautan) && tautanBenar(x));
const hari = (x) => x === '' || hariBenar(x);
const dasar = (r) => id(r.id) && bil(r.v, 1, 1e9);
const waktu = (r) => bil(r.at, 0, 1e15);
const masaCocok = (r, awal) => (r.masa === 'tanggal' ? hariBenar(r.sampai) && r.sampai >= awal : r.sampai === '' && (r.masa === '' || r.masa === 'tanpa'));
const P = PANJANG;

const setuju = (s) => obj(s) && str(s.pemilik, P.nama) && pilih(s.status, STATUS) && hari(s.tanggal) && str(s.kalimat, P.kalimat) && str(s.syarat, P.syarat)
  && (s.status === 'belum' ? s.tanggal === '' && s.masa === '' && s.sampai === ''
    : !!s.pemilik && hariBenar(s.tanggal) && !!s.kalimat && (s.status === 'disetujui' ? s.masa !== '' && masaCocok(s, s.tanggal) : s.masa === '' && s.sampai === ''));

const BENTUK = {
  bukti: (r) => dasar(r) && waktu(r) && bil(r.pokok, 1, 1e9) && str(r.judul, P.judul, 1) && pilih(r.jenis, JENIS_BUKTI) && tautan(r.tautan) && str(r.letak, P.letak) && !!(r.tautan || r.letak)
    && hariBenar(r.tanggal) && masaCocok(r, r.tanggal) && atauKosong(r.izin, IZIN) && str(r.catatan, P.catatan),
  klaim: (r) => dasar(r) && waktu(r) && bil(r.kode, 1, 1e9) && bil(r.kver, 1, 1e9) && str(r.kalimat, P.kalimat, 1) && str(r.produk, P.nama, 1) && pilih(r.jenis, JENIS_JANJI) && str(r.syarat, P.syarat) && typeof r.arsip === 'boolean'
    && daftar(r.bukti, MAKS.taut, (t) => obj(t) && id(t.b) && atauKosong(t.nilai, NILAI) && bil(t.kver, 0, 1e9) && bil(t.pokok, 0, 1e9)) && unik(r.bukti.map((t) => t.b)) && setuju(r.setuju),
  materi: (r) => dasar(r) && waktu(r) && str(r.nama, P.nama, 1) && str(r.tempat, P.nama) && tautan(r.tautan) && hari(r.mulai) && hari(r.selesai) && (!r.selesai || (!!r.mulai && r.selesai >= r.mulai))
    && str(r.pembuka, P.kalimat) && daftar(r.klaim, MAKS.klaimMateri, id) && unik(r.klaim) && str(r.janji, P.kalimat) && str(r.judulHal, P.kalimat) && atauKosong(r.sama, SAMA) && (r.sama === '' || !!(r.janji && r.judulHal))
    && Array.isArray(r.alt) && r.alt.length === 2 && r.alt.every((a) => obj(a) && str(a.teks, P.kalimat) && (a.teks ? id(a.klaim) : a.klaim === '')),
  naskah: (r) => dasar(r) && waktu(r) && str(r.nama, P.nama, 1) && pilih(r.kerangka, KERANGKA) && str(r.terbuka, P.butir)
    && daftar(r.baris, MAKS.baris, (b) => obj(b) && str(b.bagian, P.kecil, 1) && (b.jenis === 'cerita' ? str(b.teks, P.kalimat) && b.klaim === '' : b.jenis === 'klaim' && b.teks === '' && (b.klaim === '' || id(b.klaim)))),
  pesaing: (r) => dasar(r) && waktu(r) && hariBenar(r.tanggal) && str(r.wilayah, P.nama, 1) && str(r.pengiklan, P.nama, 1) && str(r.janji, P.kalimat, 1) && pilih(r.jenis, JENIS_JANJI) && (r.harga === null || bil(r.harga, 0, MAKS_RP)) && pilih(r.bukti, BUKTI_PESAING) && tautan(r.tautan),
  karya: (r) => dasar(r) && waktu(r) && str(r.judul, P.judul, 1) && atauKosong(r.kerja, KERJA) && ['masalah', 'batasan', 'peran', 'sebelum', 'sesudah', 'pelajaran'].every((k) => str(r[k], P.uraian))
    && daftar(r.saya, MAKS.butir, (x) => str(x, P.butir, 1)) && daftar(r.orang, MAKS.butir, (x) => str(x, P.butir, 1)) && daftar(r.keputusan, MAKS.keputusan, (k) => obj(k) && str(k.apa, P.butir, 1) && str(k.alasan, P.catatan)) && tautan(r.tautan)
    && daftar(r.hasil, MAKS.hasil, (h) => obj(h) && str(h.nama, P.nama, 1) && [h.sebelum, h.sesudah].every((n) => n === null || bil(n, -MAKS_DESIMAL, MAKS_DESIMAL)) && (h.sebelum !== null || h.sesudah !== null) && str(h.satuan, P.kecil) && str(h.periode, P.nama) && str(h.sumber, P.butir) && atauKosong(h.milik, MILIK))
    && str(r.klien, P.nama) && atauKosong(r.sebut, SEBUT) && str(r.pengganti, P.nama),
  panduan: (r) => dasar(r) && waktu(r) && bil(r.nomor, 1, 1e9) && hariBenar(r.tanggal) && daftar(r.boleh, MAKS.boleh, (b) => obj(b) && id(b.klaim) && bil(b.kode, 1, 1e9) && str(b.kalimat, P.kalimat, 1) && str(b.syarat, P.syarat) && hari(b.habis)) && r.boleh.length > 0
    && daftar(r.jangan, MAKS.jangan, (j) => obj(j) && str(j.kalimat, P.kalimat, 1) && str(j.alasan, P.butir, 1)) && str(r.terbuka, P.butir, 1) && str(r.contoh, P.contoh)
    && daftar(r.koreksi, MAKS.koreksi, (k) => obj(k) && str(k.sebelum, P.kalimat, 1) && str(k.sesudah, P.kalimat, 1)) && daftar(r.alur, MAKS.alur, (a) => obj(a) && str(a.langkah, P.butir, 1) && str(a.siapa, P.nama) && str(a.lama, P.kecil)),
  gambar: (r) => dasar(r) && waktu(r) && (r.untuk === 'bukti' || r.untuk === 'karya') && id(r.induk) && str(r.ket, P.butir) && str(r.nama, P.judul) && bil(r.w, 1, SISI_GAMBAR) && bil(r.h, 1, SISI_GAMBAR) && bil(r.ukuran, 1, MAKS_GAMBAR)
    && (r.untuk === 'bukti' ? r.izin === '' && r.sisi === '' : pilih(r.izin, IZIN_GAMBAR) && pilih(r.sisi, SISI)),
};
export function berbentuk(store, row) {
  try { return obj(row) && BENTUK[store](row) === true; } catch { return false; }
}
// Isi gambar selalu JPEG hasil simpan ulang aplikasi ini.
export const jpegBenar = (d) => d instanceof Uint8Array && d.length > 3 && d.length <= MAKS_GAMBAR && d[0] === 0xff && d[1] === 0xd8 && d[2] === 0xff;

export const KV = {
  // nomor terakhir yang pernah dipakai, supaya K3 yang sudah dihapus tidak dipakai lagi oleh klaim lain
  urut: (v) => obj(v) && bil(v.klaim, 0, 1e9) && bil(v.panduan, 0, 1e9),
  backup: (v) => obj(v) && bil(v.at, 0, 1e15),
  // naik tiap kali data diganti dari cadangan, supaya "Urungkan" dari data lama ditolak
  zaman: (v) => bil(v, 0, 1e9),
};

// Gambar tanpa induk atau tanpa isinya dipisah. data: { store: Map }, isi: kumpulan id yang punya byte
export function lepaskanYatim(data, isi) {
  const out = [];
  for (const [k, g] of data.gambar) {
    if (!data[g.untuk].has(g.induk) || !isi.has(k)) { data.gambar.delete(k); out.push({ store: 'gambar', row: g }); }
  }
  return out;
}
