// Contoh acuan dari brief.
import test from 'node:test';
import assert from 'node:assert/strict';
import { dunia, HASIL, jpeg } from './bantu.js';
import { petaKeadaan, segeraHabis, terpengaruh, perluTerbitanBaru } from '../js/hitung.js';
import { tulisSelisih, kalimatHasil, dokKarya, penahan, letakNama, gambarBoleh } from '../js/karya.js';
import { keHtml, keMarkdown, kePolos } from '../js/dok.js';
import { dokNaskah, dokPanduan, JUDUL_DRAF } from '../js/dokumen.js';
import { keBase64 } from '../js/cadangan.js';
import { gambarDari } from '../js/repo.js';
import { hariDari } from '../js/tanggal.js';

test('dua klaim: bukti habis kemarin dan tanpa bukti memberi alasan berbeda', async () => {
  const w = dunia('2027-01-04');
  const a = await w.lengkap({}, { masa: 'tanggal', sampai: '2027-01-03' });
  const b = await w.klaim();
  await w.setuju(b);
  assert.deepEqual(await w.alasan(a.k), ['semua bukti kedaluwarsa (terakhir 3 Jan 2027)']);
  assert.deepEqual(await w.alasan(b), ['belum ada bukti']);
});

test('bukti sampai 5 Feb 2027: berlaku pada 5 Feb, kedaluwarsa 6 Feb, menurut jam setempat', async () => {
  const w = dunia('2027-02-05');
  const { k } = await w.lengkap({}, { masa: 'tanggal', sampai: '2027-02-05' });
  const lengkap = async () => (await w.keadaan(k, w.repo.hariIni())).lengkap;
  w.now = new Date(2027, 1, 5, 23, 59, 59).getTime();
  assert.equal(hariDari(w.now), '2027-02-05');
  assert.equal(await lengkap(), true);
  w.now = new Date(2027, 1, 6, 0, 0, 0).getTime();
  assert.equal(await lengkap(), false);
  assert.deepEqual((await w.keadaan(k, '2027-02-06')).alasan.map((x) => x.kode), ['semuaHabis']);
});

test('kalimat klaim lengkap diubah satu huruf: pemeriksaan dan persetujuan gugur, kalimat lama tersimpan', async () => {
  const w = dunia();
  const { k } = await w.lengkap({ kalimat: 'Tas tahan 30 kali cuci' });
  const awal = await w.get('klaim', k);
  await w.ubah('klaim', k, {});
  await w.ubah('klaim', k, { kalimat: '  Tas tahan  30 kali cuci ' });
  assert.deepEqual(await w.get('klaim', k), awal);
  assert.deepEqual(await w.alasan(k), []);
  await w.ubah('klaim', k, { kalimat: 'Tas tahan 80 kali cuci' });
  assert.deepEqual(await w.alasan(k), ['bukti perlu diperiksa ulang', 'disetujui untuk kalimat lama']);
  assert.equal((await w.get('klaim', k)).setuju.kalimat, 'Tas tahan 30 kali cuci');
});
test('isi pokok bukti diubah: diperiksa ulang; catatan saja atau tanpa ubahan: tidak', async () => {
  for (const f of [{ judul: 'Lain' }, { letak: 'rak' }, { tautan: 'https://contoh.example/a' }, { tanggal: '2027-01-02' }, { masa: 'tanggal', sampai: '2027-09-09' }]) {
    const w = dunia();
    const { k, b } = await w.lengkap();
    await w.ubah('bukti', b, {});
    await w.ubah('bukti', b, { catatan: 'baru', jenis: 'dokumen' });
    assert.deepEqual(await w.alasan(k), []);
    await w.ubah('bukti', b, f);
    assert.deepEqual(await w.alasan(k), ['bukti perlu diperiksa ulang'], JSON.stringify(f));
  }
});

test('satu bukti habis, satu masih berlaku dan diperiksa ya: lengkap, yang habis disebut', async () => {
  const w = dunia();
  const { k } = await w.lengkap();
  await w.taut(k, await w.bukti({ judul: 'Uji lama', masa: 'tanggal', sampai: '2027-02-01' }));
  const x = await w.keadaan(k);
  assert.equal(x.lengkap, true);
  assert.deepEqual(x.catatan, ['Uji lama: bukti kedaluwarsa (1 Feb 2027)']);
});

test('selisih: 80 ke 100 naik 25%, sebelum 0 tanpa persen, 2% ke 3% naik 1 poin persen', () => {
  const h = (sebelum, sesudah, satuan = 'pesanan') => ({ nama: 'X', sebelum, sesudah, satuan, periode: '', sumber: '', milik: '' });
  assert.equal(tulisSelisih(h(80000, 100000)), 'naik 25% (20 pesanan)');
  assert.equal(tulisSelisih(h(0, 100000)), 'naik 100 pesanan');
  assert.equal(tulisSelisih(h(null, 100000)), '');
  assert.equal(tulisSelisih(h(2000, 3000, '%')), 'naik 1 poin persen');
  assert.equal(tulisSelisih(h(3000, 2500, 'persen')), 'turun 0,5 poin persen');
  assert.equal(tulisSelisih(h(5000, 5000)), 'tidak berubah');
  assert.equal(kalimatHasil(h(80000, 100000)), 'X: 80 pesanan menjadi 100 pesanan sesudah proyek, naik 25% (20 pesanan).');
  assert.doesNotMatch(kalimatHasil(h(null, 100000)), /naik|turun/);
});

test('proyek tim: bagian saya dan hasil tim terpisah; bagian saya kosong menahan ekspor', async () => {
  const w = dunia();
  const id = await w.karya({ kerja: 'tim', saya: 'Merancang halaman', orang: 'Pemrograman', hasil: [{ ...HASIL, nama: 'Pesanan', milik: 'tim' }, { ...HASIL, nama: 'Halaman jadi', milik: 'saya' }] });
  let r = await w.get('karya', id);
  const teks = kePolos(dokKarya(r, []));
  assert.match(teks, /YANG SAYA KERJAKAN\n\n- Merancang halaman\n\nYANG DIKERJAKAN TIM ATAU ORANG LAIN\n\n- Pemrograman/);
  assert.match(teks, /HASIL KERJA SAYA\n\n- Halaman jadi[^\n]*\n\nHASIL TIM\n\n- Pesanan/);
  assert.deepEqual(penahan(r, []), []);
  await w.ubah('karya', id, { saya: '' });
  r = await w.get('karya', id);
  assert.match(penahan(r, [])[0], /Yang saya kerjakan/);
});

test('gambar tanpa izin: bytenya tidak ada di HTML, teks tetap bisa dibuat', async () => {
  const w = dunia();
  const id = await w.karya();
  const isi = { ada: jpeg(300, 0x41), belum: jpeg(300, 0x42), tidak: jpeg(300, 0x43) };
  for (const izin of Object.keys(isi)) await w.gambar('karya', id, { izin, ket: `ket ${izin}` }, isi[izin]);
  const s = await w.s();
  const g = gambarDari(s, 'karya', id);
  const byte = new Map();
  for (const x of gambarBoleh(g)) byte.set(x.id, keBase64(await w.repo.byte(x.id)));
  const dok = dokKarya(s.karya.get(id), g);
  const html = keHtml(dok, 'x', byte);
  assert.ok(html.includes(keBase64(isi.ada.data)));
  for (const k of ['belum', 'tidak']) { assert.ok(!html.includes(keBase64(isi[k].data).slice(40, 80))); assert.ok(!html.includes(`ket ${k}`)); }
  assert.equal(html.match(/<img /g).length, 1);
  assert.match(keMarkdown(dok), /^# Formulir pesanan/);
});

test('klien Roti Maju tidak boleh disebut: tautan demo ketahuan, ekspor ditahan, letaknya disebut', async () => {
  const w = dunia();
  const id = await w.karya({ klien: 'Roti Maju', sebut: 'tidak', pengganti: 'toko roti di Bandung', tautan: 'https://roti-maju.example/' });
  const r = await w.get('karya', id);
  assert.deepEqual(letakNama(r, []), ['Tautan demo']);
  assert.match(penahan(r, []).join(' '), /Tautan demo/);
  assert.equal(r.tautan, 'https://roti-maju.example/');
  await w.gambar('karya', id, { ket: 'Etalase ROTIMAJU', nama: 'roti_maju-depan.jpg' });
  assert.deepEqual(letakNama(r, gambarDari(await w.s(), 'karya', id)), ['Tautan demo', 'Keterangan gambar 1', 'Nama berkas gambar 1']);
});

test('panduan terbitan 1 tidak berubah sesudah klaimnya diubah, dan perlu terbitan baru', async () => {
  const w = dunia();
  const { k } = await w.lengkap({ kalimat: 'Tahan 30 kali cuci', syarat: 'Cuci tangan' });
  const p = await w.panduan([k]);
  const awal = kePolos(dokPanduan(await w.get('panduan', p)));
  assert.match(awal, /terbitan 1[\s\S]*Tahan 30 kali cuci[\s\S]*Cuci tangan/);
  const perlu = async () => { const s = await w.s(); return perluTerbitanBaru(s, petaKeadaan(s, w.hari), s.panduan.get(p)); };
  assert.deepEqual(await perlu(), []);
  await w.ubah('klaim', k, { kalimat: 'Tahan 40 kali cuci' });
  assert.equal(kePolos(dokPanduan(await w.get('panduan', p))), awal);
  assert.match((await perlu())[0], /^K1: bukti perlu diperiksa ulang, disetujui untuk kalimat lama, kalimatnya sudah diubah$/);
  // sudah lengkap lagi dengan kalimat baru: isi terbitan 1 tetap kalimat lama
  await w.taut(k, (await w.get('klaim', k)).bukti[0].b);
  await w.setuju(k);
  assert.deepEqual(await w.alasan(k), []);
  assert.match((await perlu())[0], /kalimatnya sudah diubah/);
});

test('naskah tanpa baris keterbukaan: hasil salin berjudul draf', async () => {
  const w = dunia();
  const { k } = await w.lengkap();
  const salin = async (id) => { const s = await w.s(); return kePolos(dokNaskah(s, petaKeadaan(s, w.hari), s.naskah.get(id), w.hari)); };
  const tanpa = await salin(await w.naskah(['Tasku basah', { k }], ''));
  assert.ok(tanpa.startsWith(JUDUL_DRAF));
  assert.match(tanpa, /keterbukaan hubungan belum ada/);
  const siap = await salin(await w.naskah(['Tasku basah', { k }]));
  assert.ok(!siap.includes('DRAF'));
  assert.match(siap, /Aku dapat komisi/);
  const kurang = await salin(await w.naskah([{ k: await w.klaim() }]));
  assert.ok(kurang.startsWith(JUDUL_DRAF));
  assert.match(kurang, /K2: belum ada bukti, belum disetujui/);
});

test('materi yang sedang tayang dan klaimnya habis muncul; yang belum atau sudah selesai tidak', async () => {
  const w = dunia();
  const { k } = await w.lengkap({}, { masa: 'tanggal', sampai: '2027-02-05' });
  const m = await w.materi({ mulai: '2027-02-01', klaim: [k] });
  await w.materi({ mulai: '2027-02-07', klaim: [k] });
  await w.materi({ mulai: '2027-01-01', selesai: '2027-02-05', klaim: [k] });
  const s = await w.s();
  const kena = (hari) => terpengaruh(s, petaKeadaan(s, hari), hari).map((x) => x.m.id);
  assert.deepEqual(kena('2027-02-05'), []);
  assert.deepEqual(kena('2027-02-06'), [m]);
  assert.equal(segeraHabis(await w.keadaan(k), '2027-02-05'), true);
});
