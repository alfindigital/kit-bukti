import { memDb } from './memdb.js';
import { createRepo } from '../js/repo.js';
import { petaKeadaan } from '../js/hitung.js';

export const HARI = '2027-02-05';
export const jam = (hari, j = 12) => { const [y, m, d] = hari.split('-').map(Number); return new Date(y, m - 1, d, j).getTime(); };
export const jpeg = (n = 40, isi = 7) => { const d = new Uint8Array(n).fill(isi); d.set([0xff, 0xd8, 0xff]); return { data: d, w: 100, h: 80 }; };
export const blob = (potongan) => new Blob(potongan);
export function dunia(hari = HARI) {
  const db = memDb();
  let n = 0;
  const w = {
    db, now: jam(hari), hari,
    ke(h, j) { w.hari = h; w.now = jam(h, j); },
    id: () => `i${(n += 1)}`,
    s: () => w.repo.muat(),
    async get(store, id) { return (await w.s())[store].get(id); },
    async bukti(f = {}, tautKe) { const id = w.id(); await w.repo.simpanBukti({ id, judul: `Bukti ${id}`, jenis: 'uji', tautan: '', letak: 'map biru', tanggal: '2027-01-01', masa: 'tanpa', sampai: '', izin: '', catatan: '', ...f }, tautKe); return id; },
    async klaim(f = {}) { const id = w.id(); await w.repo.simpanKlaim({ id, kalimat: `Kalimat ${id}`, produk: 'Tas', jenis: 'mutu', syarat: '', ...f }); return id; },
    async taut(k, b, nilai = 'ya') {
      await w.repo.taut(k, (await w.get('klaim', k)).v, b);
      if (nilai) await w.repo.periksa(k, (await w.get('klaim', k)).v, b, nilai, (await w.get('bukti', b)).pokok);
    },
    async setuju(k, f = {}) { await w.repo.setuju(k, (await w.get('klaim', k)).v, { pemilik: 'pemilik toko', status: 'disetujui', tanggal: '2027-01-01', masa: 'tanpa', sampai: '', ...f }); },
    async lengkap(f = {}, fb = {}) { const k = await w.klaim(f); const b = await w.bukti(fb); await w.taut(k, b); await w.setuju(k); return { k, b }; },
    async ubah(store, id, f) {
      const lama = await w.get(store, id);
      const nama = { bukti: 'simpanBukti', klaim: 'simpanKlaim', materi: 'simpanMateri', naskah: 'simpanNaskah', karya: 'simpanKarya', pesaing: 'simpanPesaing' }[store];
      const isi = store === 'materi' ? { lihatJanji: lama.janji, lihatJudul: lama.judulHal } : store === 'karya' ? { saya: lama.saya.join('\n'), orang: lama.orang.join('\n'), hasil: lama.hasil.map((h) => ({ ...h, sebelum: h.sebelum === null ? '' : String(h.sebelum / 1000).replace('.', ','), sesudah: h.sesudah === null ? '' : String(h.sesudah / 1000).replace('.', ',') })) } : {};
      await w.repo[nama]({ ...lama, ...isi, ...f });
    },
    async materi(f = {}) { const id = w.id(); await w.repo.simpanMateri({ id, nama: `Materi ${id}`, tempat: '', tautan: '', mulai: '', selesai: '', pembuka: '', klaim: [], janji: '', judulHal: '', sama: '', alt: [], ...f }); return id; },
    async naskah(baris, terbuka = 'Aku dapat komisi kalau kamu beli lewat tautanku.') { const id = w.id(); await w.repo.simpanNaskah({ id, nama: `Naskah ${id}`, kerangka: 'masalah', terbuka, baris: baris.map((b) => (typeof b === 'object' ? { bagian: 'Hasil', jenis: 'klaim', teks: '', klaim: b.k } : { bagian: 'Masalah', jenis: 'cerita', teks: b, klaim: '' })) }); return id; },
    async karya(f = {}) { const id = w.id(); await w.repo.simpanKarya({ ...KARYA, id, ...f }); return id; },
    async gambar(untuk, induk, f = {}, isi = jpeg()) { const id = w.id(); await w.repo.simpanGambar({ id, untuk, induk, ket: '', nama: 'foto.jpg', izin: 'ada', sisi: 'sebelum', ...f }, isi); return id; },
    async panduan(ids, f = {}) {
      const s = await w.s();
      const id = w.id();
      await w.repo.terbitkan({ id, boleh: ids.map((k) => ({ id: k, kver: s.klaim.get(k).kver })), terbuka: 'Aku dapat komisi.', contoh: '', jangan: [], koreksi: [], alur: [], ...f });
      return id;
    },
    async keadaan(k, hari = w.hari) { return petaKeadaan(await w.s(), hari).get(k); },
    async alasan(k, hari) { return (await w.keadaan(k, hari)).alasan.map((a) => a.teks); },
  };
  w.repo = createRepo({ db, now: () => w.now, newId: w.id });
  w.lain = () => createRepo({ db, now: () => w.now, newId: w.id });
  return w;
}
export const KARYA = { judul: 'Formulir pesanan', kerja: 'sendiri', masalah: '', batasan: '', peran: '', saya: '', orang: '', keputusan: [], sebelum: '', sesudah: '', tautan: '', pelajaran: '', hasil: [], klien: '', sebut: '', pengganti: '' };
export const HASIL = { nama: 'Pesanan', sebelum: '80', sesudah: '100', satuan: 'pesanan', periode: '', sumber: '', milik: '' };
