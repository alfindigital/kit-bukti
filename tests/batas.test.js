// Batas penuh: cadangan terbesar (40 MB gambar dan semua teks sepanjang batas) tetap di bawah batas berkas,
// bisa dipulihkan, dan aplikasi tetap cepat.
import test from 'node:test';
import assert from 'node:assert/strict';
import { dunia, HARI } from './bantu.js';
import { STORES, BATAS, MAKS, PANJANG as P, MAKS_BERKAS, MAKS_GAMBAR, MAKS_SEMUA_GAMBAR, berbentuk } from '../js/skema.js';
import { susunCadangan, bacaCadangan } from '../js/cadangan.js';
import { hampirPenuh } from '../js/repo.js';
import { petaKeadaan, terpengaruh, alasanNaskah, perluTerbitanBaru, rekapPesaing } from '../js/hitung.js';
import { csvKlaim, csvPesaing } from '../js/ekspor.js';

const x = (n) => '\u{20000}'.repeat(n); // 4 byte per huruf
const id = (a, i) => `${a}${String(i).padStart(38, '0')}`;
const URL_PANJANG = `https://a.example/${x(P.tautan - 18)}`;
const larik = (n, f) => Array.from({ length: n }, (_, i) => f(i));
const dasar = (a, i) => ({ id: id(a, i), v: 1e9, at: 1e15 });
function penuh() {
  const klaim20 = larik(MAKS.klaimMateri, (j) => id('k', j));
  return {
    bukti: larik(BATAS.bukti, (i) => ({ ...dasar('b', i), judul: x(P.judul), jenis: 'testimoni', tautan: URL_PANJANG, letak: x(P.letak), tanggal: '2027-01-01', masa: 'tanggal', sampai: '2027-12-12', izin: 'tidakperlu', catatan: x(P.catatan), pokok: 1e9 })),
    klaim: larik(BATAS.klaim, (i) => ({ ...dasar('k', i), kode: 1e6 + i, kver: 1e9, kalimat: x(P.kalimat), produk: x(P.nama), jenis: 'testimoni', syarat: x(P.syarat), arsip: false, bukti: larik(MAKS.taut, (j) => ({ b: id('b', (i + j) % BATAS.bukti), nilai: i % 3 ? 'ya' : 'sebagian', kver: 1e9, pokok: 1e9 })), setuju: { pemilik: x(P.nama), status: 'disetujui', tanggal: '2027-01-01', masa: 'tanggal', sampai: '2027-12-12', kalimat: x(P.kalimat), syarat: x(P.syarat) } })),
    materi: larik(BATAS.materi, (i) => ({ ...dasar('m', i), nama: x(P.nama), tempat: x(P.nama), tautan: URL_PANJANG, mulai: '2027-01-01', selesai: '2027-12-12', pembuka: x(P.kalimat), klaim: klaim20, janji: x(P.kalimat), judulHal: x(P.kalimat), sama: 'beda', alt: larik(2, (j) => ({ teks: x(P.kalimat), klaim: id('k', 100 + j) })) })),
    naskah: larik(BATAS.naskah, (i) => ({ ...dasar('n', i), nama: x(P.nama), kerangka: 'masalah', terbuka: x(P.butir), baris: larik(MAKS.baris, () => ({ bagian: x(P.kecil), jenis: 'cerita', teks: x(P.kalimat), klaim: '' })) })),
    pesaing: larik(BATAS.pesaing, (i) => ({ ...dasar('p', i), tanggal: '2027-01-01', wilayah: x(P.nama), pengiklan: x(P.nama), janji: x(P.kalimat), jenis: 'testimoni', harga: 1e12, bukti: 'taklihat', tautan: URL_PANJANG })),
    karya: larik(BATAS.karya, (i) => ({
      ...dasar('r', i), judul: x(P.judul), kerja: 'sendiri', ...Object.fromEntries(['masalah', 'batasan', 'peran', 'sebelum', 'sesudah', 'pelajaran'].map((k) => [k, x(P.uraian)])), saya: larik(MAKS.butir, () => x(P.butir)), orang: larik(MAKS.butir, () => x(P.butir)),
      keputusan: larik(MAKS.keputusan, () => ({ apa: x(P.butir), alasan: x(P.catatan) })), tautan: URL_PANJANG, hasil: larik(MAKS.hasil, () => ({ nama: x(P.nama), sebelum: 1e15, sesudah: -1e15, satuan: x(P.kecil), periode: x(P.nama), sumber: x(P.butir), milik: 'saya' })), klien: x(P.nama), sebut: 'tidak', pengganti: x(P.nama),
    })),
    panduan: larik(BATAS.panduan, (i) => ({ ...dasar('d', i), nomor: 1e6 + i, tanggal: '2027-01-01', boleh: larik(MAKS.boleh, (j) => ({ klaim: id('k', j), kode: 1e6 + j, kalimat: x(P.kalimat), syarat: x(P.syarat), habis: '2027-12-12' })), jangan: larik(MAKS.jangan, () => ({ kalimat: x(P.kalimat), alasan: x(P.butir) })), terbuka: x(P.butir), contoh: x(P.contoh), koreksi: larik(MAKS.koreksi, () => ({ sebelum: x(P.kalimat), sesudah: x(P.kalimat) })), alur: larik(MAKS.alur, () => ({ langkah: x(P.butir), siapa: x(P.nama), lama: x(P.kecil) })) })),
    gambar: larik(BATAS.gambar, (i) => ({ ...dasar('g', i), untuk: 'karya', induk: id('r', i % BATAS.karya), ket: x(P.butir), nama: x(P.judul), izin: 'belum', sisi: 'sebelum', w: 1600, h: 1600, ukuran: MAKS_SEMUA_GAMBAR / BATAS.gambar })),
  };
}

test('cadangan terbesar di bawah batas berkas, pulih utuh, lebih dari batas ditolak', async () => {
  const data = penuh();
  for (const s of STORES) assert.ok(data[s].every((r) => berbentuk(s, r)), s);
  const isi = new Uint8Array(MAKS_SEMUA_GAMBAR / BATAS.gambar).fill(0xa7);
  isi.set([0xff, 0xd8, 0xff]);
  assert.ok(isi.length <= MAKS_GAMBAR);
  const s = { ...Object.fromEntries(STORES.map((k) => [k, new Map(data[k].map((r) => [r.id, r]))])), kv: { urut: { klaim: 9e8, panduan: 9e8 } }, rusak: [] };
  const berkas = new Map(data.gambar.map((g) => [g.id, isi]));
  const blob = new Blob(susunCadangan(s, berkas, 1e15));
  assert.ok(blob.size <= MAKS_BERKAS, `${blob.size} > ${MAKS_BERKAS}`);
  assert.ok(blob.size > MAKS_BERKAS * 0.7, `batas terlalu longgar: ${blob.size} dari ${MAKS_BERKAS}`);
  const p = await bacaCadangan(blob);
  assert.equal(p.rusak.length, 0);
  const w = dunia(HARI);
  await w.repo.pulihkan(p);
  const st = await w.s();
  for (const k of STORES) assert.equal(st[k].size, BATAS[k], k);
  assert.deepEqual(await w.repo.byte(id('g', 7)), isi);
  assert.equal(hampirPenuh(st).length, STORES.length + 1);
  // penuh: tambah ditolak dengan pesan, ubah dan hapus tetap bisa
  await assert.rejects(w.klaim(), /Penyimpanan penuh: paling banyak 500 klaim/);
  await assert.rejects(w.gambar('karya', id('r', 0)), /Ruang gambar penuh|Penyimpanan penuh/);
  await w.repo.hapus('naskah', id('n', 0), 1e9);
  // menyusun semua halaman tetap cepat
  const mulai = performance.now();
  const peta = petaKeadaan(st, HARI);
  terpengaruh(st, peta, HARI);
  for (const n of st.naskah.values()) alasanNaskah(st, peta, n);
  for (const d of st.panduan.values()) perluTerbitanBaru(st, peta, d);
  rekapPesaing([...st.pesaing.values()]);
  csvKlaim(st, HARI);
  csvPesaing([...st.pesaing.values()]);
  const lama = performance.now() - mulai;
  assert.ok(lama < 2000, `${lama} ms`);
  s.klaim.set('lebih', { ...data.klaim[0], id: 'lebih' });
  await assert.rejects(async () => bacaCadangan(new Blob(susunCadangan(s, berkas, 1))), /melebihi batas/);
});
test('peringatan muncul mulai 90 persen', async () => {
  const w = dunia();
  const isi = penuh().pesaing.slice(0, 900).map((r, i) => ({ ...r, id: `p${i}` }));
  await w.db.tx('readwrite', async (t) => { await t.putMany('pesaing', isi.slice(0, 899)); await t.put('kv', { k: 'rev', v: 5 }); });
  assert.deepEqual(hampirPenuh(await w.s()), []);
  await w.db.tx('readwrite', async (t) => { await t.putMany('pesaing', isi); await t.put('kv', { k: 'rev', v: 6 }); });
  assert.deepEqual(hampirPenuh(await w.s()), ['iklan pesaing']);
});
