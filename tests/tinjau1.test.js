// Temuan peninjauan putaran 1, diikat supaya tidak kembali.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dunia, HASIL } from './bantu.js';
import { petaKeadaan, perluTerbitanBaru, alasanNaskah } from '../js/hitung.js';
import { penahan, letakNama, sebagianNama, dokKarya, tulisSelisih, kalimatHasil } from '../js/karya.js';
import { keMarkdown, kePolos } from '../js/dok.js';
import { gambarDari } from '../js/repo.js';
import { bacaCadangan } from '../js/cadangan.js';
import { kata } from '../js/teks.js';

const LAMA = 'Warna tas tetap sama sesudah 30 kali cuci.';
async function gugur() {
  const w = dunia();
  const { k } = await w.lengkap({ kalimat: LAMA });
  const { k: lain } = await w.lengkap({ kalimat: 'Jahitan diperbaiki tanpa biaya.' });
  const p = await w.panduan([k, lain], { contoh: 'Tasku 30 kali dicuci, warnanya awet.', koreksi: [{ sebelum: 'Anti luntur!', sesudah: LAMA }] });
  await w.ubah('klaim', k, { kalimat: 'Warna tas tetap sama sesudah 31 kali cuci.' });
  return { w, k, lain, p };
}
test('T1: kalimat klaim yang gugur tidak bisa terbit lagi lewat contoh atau koreksi', async () => {
  const { w, k, lain } = await gugur();
  const terbit = (f) => w.panduan([lain], f);
  await assert.rejects(terbit({ koreksi: [{ sebelum: 'Anti luntur!', sesudah: LAMA }], baca: 'ya' }), /Koreksi 1, sesudah memuat kalimat lama K1/);
  await assert.rejects(terbit({ contoh: 'Kata teman: WARNA tas  tetap sama, sesudah "30" kali cuci!', baca: 'ya' }), /Contoh unggahan memuat kalimat lama K1/);
  await assert.rejects(terbit({ contoh: 'Warna tas tetap sama sesudah 31 kali cuci', baca: 'ya' }), /memuat kalimat K1 yang belum lengkap/);
  await assert.rejects(terbit({ terbuka: `${LAMA} Aku dibayar.`, baca: 'ya' }), /Keterbukaan hubungan memuat/);
  // "sebelum" memang contoh yang salah
  await terbit({ koreksi: [{ sebelum: LAMA, sesudah: 'Jahitan diperbaiki tanpa biaya.' }], baca: 'ya' });
  assert.equal((await w.get('klaim', k)).setuju.kalimat, LAMA);
});
test('T1: contoh dengan kata-kata lain harus dibaca ulang orang kalau daftar kalimatnya berubah', async () => {
  const { w, k, lain } = await gugur();
  const contoh = 'Tasku 30 kali dicuci, warnanya awet.';
  await assert.rejects(w.panduan([lain], { contoh }), /berbeda dari terbitan 1\. Baca ulang/);
  await assert.rejects(w.panduan([lain], { contoh, baca: 'belum' }), /Baca ulang/);
  await w.panduan([lain], { contoh: '' });
  const p = await w.panduan([lain], { contoh });
  assert.equal((await w.get('panduan', p)).nomor, 3);
  assert.ok(!('baca' in (await w.get('panduan', p))));
  await w.taut(k, (await w.bukti()));
  await w.setuju(k);
  await w.panduan([lain, k], { contoh });
});
test('T1: terbitan lama ditandai kalau contohnya memuat klaim lain yang belum lengkap; naskah juga', async () => {
  const w = dunia();
  const { k } = await w.lengkap({ kalimat: 'Tahan 30 kali cuci.' });
  const { k: b } = await w.lengkap({ kalimat: 'Tahan 30 kali cuci mesin.' });
  const p = await w.panduan([k], { contoh: 'Tahan 30 kali cuci mesin.' });
  const n = await w.naskah(['Kata penjual, tahan 30 kali cuci mesin.', { k }]);
  const cek = async () => { const s = await w.s(), peta = petaKeadaan(s, w.hari); return [perluTerbitanBaru(s, peta, s.panduan.get(p)), alasanNaskah(s, peta, s.naskah.get(n))]; };
  assert.deepEqual(await cek(), [[], []]);
  await w.setuju(b, { status: 'ditolak', masa: '' });
  const [panduan, naskah] = await cek();
  assert.deepEqual(panduan, ['Contoh unggahan memuat kalimat K2 yang belum lengkap: "Tahan 30 kali cuci mesin."']);
  assert.equal(naskah.length, 1);
  assert.match(naskah[0], /^baris 1 \(.*\) memuat kalimat K2 yang belum lengkap: "Tahan 30 kali cuci mesin\."$/);
});
test('T1: kalimat yang sama tidak bisa ada di daftar boleh dan jangan, dan yang dilarang tidak lolos di contoh', async () => {
  const w = dunia();
  const { k } = await w.lengkap({ kalimat: 'Tahan 30 kali cuci.' });
  const jangan = (kalimat) => [{ kalimat, alasan: 'belum diuji' }];
  await assert.rejects(w.panduan([k], { jangan: jangan('tahan 30 kali cuci') }), /ada di daftar boleh dan jangan/);
  await assert.rejects(w.panduan([k], { jangan: jangan('Awet selamanya'), contoh: 'Tas ini awet selamanya!' }), /memuat kalimat yang jangan dipakai/);
  await w.panduan([k], { jangan: jangan('Awet'), contoh: 'Tahan 30 kali cuci. Awetnya terasa.' });
});

const klien = async (nama, f) => { const w = dunia(); const id = await w.karya({ klien: nama, sebut: 'tidak', pengganti: 'toko di Bandung', ...f }); return w.get('karya', id); };
test('T2: PT, CV, Tbk, dan Toko di nama klien tidak meloloskan namanya', async () => {
  for (const nama of ['PT Roti Maju', 'PT. Roti Maju', 'P.T. Roti Maju', 'CV. Roti Maju', 'C.V. Roti Maju', 'Roti Maju, PT', 'PT Roti Maju Tbk', 'PT Roti Maju (Persero)', 'Toko Roti Maju', 'UD Roti Maju', 'Roti Maju']) {
    const r = await klien(nama, { tautan: 'https://roti-maju.example/', masalah: 'Kasir Roti Maju salah catat.', batasan: 'Tidak ada apa-apa.' });
    assert.deepEqual(letakNama(r, []), ['Masalah', 'Tautan demo'], nama);
    assert.match(penahan(r, []).join(), /Nama klien masih tertulis/, nama);
  }
  assert.deepEqual(letakNama(await klien('PT Ani', { masalah: 'Animasi dan panitia.' }), []), []);
  assert.deepEqual(letakNama(await klien('PT Ani', { masalah: 'Milik Ani.' }), []), ['Masalah']);
  // nama yang seluruhnya kata umum tetap dicari utuh
  assert.deepEqual(letakNama(await klien('Rumah Makan', { masalah: 'rumah-makan itu' }), []), ['Masalah']);
});
test('T2: sebagian nama tidak menahan, tetapi disebut', async () => {
  const r = await klien('PT Sinar Lestari Abadi', { masalah: 'Kasir Lestari salah catat.', tautan: 'https://sinarlestari.example/', batasan: 'Lampu.' });
  assert.deepEqual(penahan(r, []), []);
  assert.deepEqual(sebagianNama(r, []), ['Masalah ("lestari")', 'Tautan demo ("sinar", "lestari")']);
  assert.deepEqual(sebagianNama({ ...r, sebut: 'boleh' }, []), []);
});
test('T3: "%" yang rusak di tautan tidak menyembunyikan nama', async () => {
  for (const ekor of ['Roti%20Maju?diskon=100%', 'Roti%20Maju/%zz', 'Roti%2520Maju', '%52oti%20%4Daju', 'x%FF/Roti%20Maju', 'Roti+Maju%']) {
    assert.deepEqual(letakNama(await klien('Roti Maju', { tautan: `https://demo.example/${ekor}` }), []), ['Tautan demo'], ekor);
  }
});
test('T4: semua satuan persen memakai poin persen', () => {
  const h = (satuan) => ({ nama: 'X', sebelum: 2000, sesudah: 3000, satuan, periode: '', sumber: '' });
  for (const s of ['%', '% pembeli', 'persen pesanan', 'percent', '\uFF05', 'pembeli (%)', 'Persen', 'persentase klik']) assert.equal(tulisSelisih(h(s)), 'naik 1 poin persen', s);
  assert.equal(kalimatHasil(h('% pembeli')), 'X: 2% pembeli menjadi 3% pembeli sesudah proyek, naik 1 poin persen.');
  assert.equal(kalimatHasil(h('%')), 'X: 2% menjadi 3% sesudah proyek, naik 1 poin persen.');
  assert.equal(tulisSelisih(h('pesanan')), 'naik 50% (1 pesanan)');
  assert.equal(tulisSelisih(h('persenjataan')), 'naik 50% (1 persenjataan)');
});
test('T5: hasil tim di karya sendiri menahan ekspor dan tetap tertulis sebagai hasil tim', async () => {
  const w = dunia();
  const id = await w.karya({ kerja: 'tim', saya: 'Merancang', hasil: [{ ...HASIL, milik: 'tim' }] });
  await w.ubah('karya', id, { kerja: 'sendiri' });
  const r = await w.get('karya', id);
  assert.match(penahan(r, []).join(), /Hasil 1 \(Pesanan\) ditandai hasil tim/);
  assert.match(kePolos(dokKarya(r, [])), /HASIL TIM\n\n- Pesanan/);
});
test('T6: tidak ada judul kosong di teks dan Markdown', async () => {
  const w = dunia();
  const id = await w.karya({ sesudah: 'Rapi.' });
  await w.gambar('karya', id, { sisi: 'sebelum', ket: 'lama' });
  const s = await w.s();
  const dok = dokKarya(s.karya.get(id), gambarDari(s, 'karya', id));
  assert.ok(dok.some((b) => b.j === 'h2' && b.t === 'Sebelum'));
  assert.doesNotMatch(keMarkdown(dok), /## Sebelum/);
  assert.doesNotMatch(kePolos(dok), /SEBELUM/);
  assert.match(keMarkdown(dok), /## Sesudah\n\nRapi\./);
});
test('T7: tautan pertama di baris daftar tetap 44px', () => {
  const css = readFileSync(new URL('../css/style.css', import.meta.url), 'utf8');
  assert.match(css, /\.daftar > li > \.nama:first-child[^{]*\{ min-width: 44px; \}/);
});
test('urungkan sesudah data diganti dari cadangan ditolak', async () => {
  const w = dunia();
  const k = await w.klaim();
  const { potongan } = await w.repo.cadangan();
  const hapus = await w.repo.hapus('klaim', k, 1);
  const p = await bacaCadangan(new Blob(potongan));
  assert.deepEqual(Object.keys(p.kv).filter((x) => x !== 'urut'), []);
  await w.repo.pulihkan(p);
  await w.repo.hapus('klaim', k, (await w.get('klaim', k)).v);
  await assert.rejects(w.lain().urungkan(hapus), /sudah diganti dari cadangan/);
  assert.equal((await w.s()).klaim.size, 0);
});
test('pemecah kata: tanda gabung, huruf Arab berharakat, dan huruf lebar', () => {
  assert.deepEqual(kata('Café  CRE\u0300ME-20%'), ['cafe', 'creme', '20']);
  assert.deepEqual(kata('\u0628\u064E\u0627'), ['\u0628\u0627']);
  assert.deepEqual(kata('\uFF32oti'), ['roti']);
  assert.deepEqual(kata(' !? '), []);
});

// ---------- putaran 2 ----------
test('N3: "50%" bukan "50 ribu", "50 persen" sama dengan "50%", dan pesan mengutip kalimatnya', async () => {
  const w = dunia();
  const { k } = await w.lengkap({ kalimat: 'Tahan lama.' });
  await w.klaim({ kalimat: 'Diskon 50%' });
  await w.panduan([k], { contoh: 'Dapat diskon 50 ribu.' });
  await assert.rejects(w.panduan([k], { contoh: 'Dapat diskon 50 persen!' }), /memuat kalimat K2 yang belum lengkap: "Diskon 50%"/);
  await assert.rejects(w.panduan([k], { alur: [{ langkah: 'Tulis "diskon 50%"', siapa: '', lama: '' }] }), /Langkah 1 memuat/);
});
test('N4: nama satu kata di belakang PT dicari sebagai kata utuh, di tautan tetap di mana pun', async () => {
  for (const [nama, bebas, kena] of [['PT Maju', 'Kemajuan proyek', 'Kasir Maju'], ['CV Karya', 'Hasil karyaku', 'Admin Karyanya'], ['UD Jaya', 'Kota Jayapura', 'Toko Jaya']]) {
    const r = await klien(nama, { masalah: bebas, batasan: kena });
    assert.deepEqual(letakNama(r, []), ['Batasan'], nama);
    assert.match(sebagianNama(r, []).join(), /^Masalah/, nama);
  }
  assert.deepEqual(letakNama(await klien('PT Sinarmas', { tautan: 'https://promosinarmasku.example/' }), []), ['Tautan demo']);
  for (const nama of ['Roti Maju Group', 'Roti Maju Indonesia', 'Roti Maju Bakery', 'PT Roti Maju Nusantara Tbk']) assert.deepEqual(letakNama(await klien(nama, { tautan: 'https://roti-maju.example/' }), []), ['Tautan demo'], nama);
});
test('N5: persen di dalam keterangan satuan bukan satuan persen; "prosen" satuan persen', () => {
  const h = (satuan) => ({ nama: 'X', sebelum: 8000, sesudah: 3000, satuan });
  assert.equal(tulisSelisih(h('rupiah (diskon 10%)')), 'turun 62,5% (5 rupiah (diskon 10%))');
  assert.equal(tulisSelisih(h('prosen')), 'turun 5 poin persen');
  assert.equal(tulisSelisih(h('pembeli (%)')), 'turun 5 poin persen');
});
