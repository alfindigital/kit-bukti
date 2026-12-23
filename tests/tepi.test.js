// Masukan buruk, gagal simpan, dua tab, urungkan, gambar, dan cadangan rusak.
import test from 'node:test';
import assert from 'node:assert/strict';
import { dunia, HASIL, jpeg, blob, jam } from './bantu.js';
import { createRepo, perluCadangan, hampirPenuh } from '../js/repo.js';
import { bacaCadangan } from '../js/cadangan.js';
import { MAKS, MAKS_GAMBAR, STORES } from '../js/skema.js';
import { petaKeadaan, mungkinJanji, rekapPesaing, batasRekap, alasanNaskah, perluTerbitanBaru } from '../js/hitung.js';
import { letakNama, memuatNama, penahan, dokKarya, tulisSelisih } from '../js/karya.js';
import { keHtml, keMarkdown } from '../js/dok.js';
import { csvKlaim, csvPesaing } from '../js/ekspor.js';
import { selCsv, tautanBenar, isiTautan } from '../js/teks.js';
import { isiDesimal, isiRupiah, isianDesimal, tulisDesimal } from '../js/angka.js';
import { hariBenar } from '../js/tanggal.js';

const tolakTetap = async (w, fn, pola) => {
  const awal = w.db.snapshot();
  await assert.rejects(fn, pola);
  assert.equal(w.db.snapshot(), awal, 'data ikut berubah padahal ditolak');
};
const PESAING = { tanggal: '2027-01-05', wilayah: 'Bandung', pengiklan: 'Toko X', janji: 'Paling murah', jenis: 'harga', harga: '', bukti: 'ada', tautan: '' };

// ---------- masukan buruk ----------
test('isian buruk ditolak dan tidak mengubah apa pun', async () => {
  const w = dunia();
  const k = await w.klaim();
  await w.bukti();
  const gagal = (fn, pola) => tolakTetap(w, fn, pola);
  for (const [f, pola] of [
    [{ judul: '  ' }, /Judul bukti belum diisi/], [{ judul: 'x'.repeat(151) }, /151 huruf, paling banyak 150/], [{ jenis: '' }, /Jenis bukti belum dipilih/], [{ jenis: 'toString' }, /belum dipilih/],
    [{ letak: '' }, /Sumber belum diisi/], [{ tautan: 'javascript:alert(1)' }, /https/], [{ tautan: 'contoh.example' }, /https/], [{ tautan: 'https://a b.example' }, /tanpa spasi/],
    [{ tanggal: '' }, /Tanggal bukti belum lengkap/], [{ tanggal: '?' }, /belum lengkap/], [{ tanggal: '2027-02-30' }, /belum benar/], [{ tanggal: '2027-02-06' }, /belum tiba/],
    [{ masa: 'tanggal', sampai: '?' }, /berlaku sampai/], [{ masa: 'tanggal', sampai: '' }, /berlaku sampai/], [{ masa: 'tanggal', sampai: '2026-12-31' }, /sebelum tanggal bukti/], [{ masa: 'selamanya' }, /Masa berlaku belum dipilih/],
  ]) await gagal(() => w.bukti(f), pola);
  for (const [f, pola] of [[{ kalimat: '' }, /Kalimat klaim belum diisi/], [{ produk: '' }, /Produk/], [{ jenis: '' }, /Jenis janji/], [{ kalimat: 'a'.repeat(501) }, /terlalu panjang/]]) await gagal(() => w.klaim(f), pola);
  for (const [f, pola] of [
    [{ status: '' }, /Status persetujuan belum dipilih/], [{ pemilik: '' }, /Pemilik/], [{ tanggal: '?' }, /Tanggal disetujui belum lengkap/], [{ tanggal: '2027-03-01' }, /belum tiba/], [{ masa: '' }, /Masa berlaku belum dipilih/],
    [{ masa: 'tanggal', sampai: '2026-12-01' }, /sebelum tanggal disetujui/], [{ masa: 'tanggal', sampai: '?' }, /berlaku sampai/],
  ]) await gagal(() => w.setuju(k, f), pola);
  for (const [f, pola] of [
    [{ nama: '' }, /Nama belum diisi/], [{ mulai: '?' }, /mulai tayang/], [{ selesai: '2027-02-01' }, /mulai tayang belum diisi/], [{ mulai: '2027-02-02', selesai: '2027-02-01' }, /selesai tayang sebelum/],
    [{ klaim: ['hilang'] }, /sudah tidak ada/], [{ pilihan: k }, /belum ditambahkan/], [{ sama: 'ya' }, /Isi dulu janji/], [{ alt: [{ teks: 'Pembuka', klaim: '' }] }, /belum menaut klaim/], [{ alt: [{ teks: '', klaim: k }] }, /kalimatnya kosong/],
    [{ klaim: Array.from({ length: MAKS.klaimMateri + 1 }, (_, i) => `x${i}`) }, /paling banyak 20/],
  ]) await gagal(() => w.materi(f), pola);
  for (const [f, pola] of [[{ tanggal: '2027-02-06' }, /belum tiba/], [{ harga: 'murah' }, /rupiah bulat/], [{ harga: '-5' }, /rupiah bulat/], [{ harga: '1.5' }, /rupiah bulat/], [{ bukti: '' }, /Bukti yang ditunjukkan belum dipilih/], [{ wilayah: '' }, /Wilayah/]]) await gagal(() => w.repo.simpanPesaing({ id: 'p', ...PESAING, ...f }), pola);
  for (const [f, pola] of [
    [{ judul: '' }, /Judul/], [{ tautan: 'data:text/html,x' }, /https/], [{ hasil: [{ ...HASIL, sebelum: 'banyak' }] }, /harus angka/], [{ hasil: [{ ...HASIL, sebelum: '', sesudah: '' }] }, /belum punya angka/], [{ hasil: [{ ...HASIL, nama: '' }] }, /Nama ukuran hasil 1/],
    [{ hasil: [{ ...HASIL, sebelum: '1.500' }] }, /dua cara/], [{ hasil: Array(11).fill(HASIL) }, /paling banyak 10/], [{ saya: Array(21).fill('a').join('\n') }, /paling banyak 20/], [{ keputusan: [{ apa: '', alasan: 'karena' }] }, /Keputusan 1/],
  ]) await gagal(() => w.karya(f), pola);
});
test('tidak dipilih tetap tidak dipilih: masa berlaku, izin, dan jawaban tidak punya bawaan', async () => {
  const w = dunia();
  const k = await w.klaim();
  const b = await w.bukti({ jenis: 'testimoni', masa: '' });
  await w.taut(k, b, '');
  await w.setuju(k);
  assert.deepEqual(await w.alasan(k), ['masa berlaku bukti belum diisi', 'bukti belum diperiksa', 'izin testimoni belum diisi']);
  await w.ubah('bukti', b, { masa: 'tanpa', izin: 'belum' });
  await w.repo.periksa(k, (await w.get('klaim', k)).v, b, 'sebagian', 2);
  assert.deepEqual(await w.alasan(k), ['bukti hanya mendukung sebagian', 'izin testimoni belum ada']);
  // izin bukan isi pokok: diubah tanpa menggugurkan pemeriksaan
  await w.ubah('bukti', b, { izin: 'tidakperlu' });
  await w.repo.periksa(k, (await w.get('klaim', k)).v, b, 'ya', 2);
  assert.deepEqual(await w.alasan(k), []);
});
test('persetujuan: ditolak, diminta, kedaluwarsa, syarat berubah, dan kalimat dikembalikan', async () => {
  const w = dunia();
  const { k } = await w.lengkap({ kalimat: 'A satu', syarat: 'S' });
  await w.setuju(k, { status: 'ditolak' });
  assert.deepEqual(await w.alasan(k), ['ditolak']);
  await w.setuju(k, { status: 'diminta' });
  assert.deepEqual(await w.alasan(k), ['belum disetujui (diminta 1 Jan 2027)']);
  await w.setuju(k, { masa: 'tanggal', sampai: '2027-02-05' });
  assert.deepEqual(await w.alasan(k), []);
  assert.deepEqual(await w.alasan(k, '2027-02-06'), ['persetujuan kedaluwarsa (5 Feb 2027)']);
  await w.ubah('klaim', k, { syarat: 'S2' });
  assert.deepEqual(await w.alasan(k), ['disetujui untuk syarat lama']);
  await w.ubah('klaim', k, { syarat: 'S', kalimat: 'A dua' });
  await w.ubah('klaim', k, { kalimat: 'A satu' });
  assert.deepEqual(await w.alasan(k), ['bukti perlu diperiksa ulang'], 'kalimat kembali sama dengan yang disetujui, tetapi bukti tetap harus dilihat lagi');
  await w.ubah('klaim', k, { produk: 'Dompet', jenis: 'harga' });
  assert.deepEqual(await w.alasan(k), ['bukti perlu diperiksa ulang']);
  await w.setuju(k, { status: 'belum', pemilik: '' });
  assert.equal((await w.get('klaim', k)).setuju.kalimat, '');
});
test('semua bukti habis menyebut tanggal terakhir; sebagian habis disebut sebagai catatan', async () => {
  const w = dunia();
  const k = await w.klaim();
  await w.setuju(k);
  for (const sampai of ['2027-01-20', '2027-02-01', '2027-01-10']) await w.taut(k, await w.bukti({ masa: 'tanggal', sampai }));
  assert.deepEqual(await w.alasan(k), ['semua bukti kedaluwarsa (terakhir 1 Feb 2027)']);
  await w.taut(k, await w.bukti({ judul: 'Baru' }), 'tidak');
  const x = await w.keadaan(k);
  assert.deepEqual(x.alasan.map((a) => a.teks), ['bukti tidak mendukung kalimatnya']);
  assert.equal(x.catatan.length, 3);
});
test('angka: yang meragukan ditolak, yang ditulis ulang sama persis', () => {
  for (const s of ['1.500', '-1.500', '1,2345', '1e3', '', ' ', '1..5', '12.34', 'NaN', '٣']) assert.throws(() => isiDesimal(s, 'N'), /N/, s);
  for (const [s, n] of [['80', 80000], ['2,5', 2500], ['-0', 0], ['-3,25', -3250], ['1.234.567', 1234567000], ['1.500,5', 1500500], ['0,001', 1]]) { assert.equal(isiDesimal(s, 'N'), n); assert.equal(isiDesimal(isianDesimal(n), 'N'), n); }
  assert.ok(Object.is(isiDesimal('-0', 'N'), 0));
  assert.equal(tulisDesimal(-1234500), '-1.234,5');
  for (const s of ['12,5', '1.00', '-1', '1000000000001']) assert.throws(() => isiRupiah(s, 'H'));
  assert.equal(isiRupiah('Rp 25.000', 'H'), 25000);
  assert.equal(isiRupiah('0', 'H'), 0);
  assert.equal(tulisSelisih({ sebelum: -5000, sesudah: 5000, satuan: '' }), 'naik 10');
  for (const d of ['2027-02-29', '2027-13-01', '27-01-01', '', null, '2027-1-1']) assert.equal(hariBenar(d), false);
  assert.equal(hariBenar('2028-02-29'), true);
});
test('tautan: hanya http dan https, tanpa sandi di alamatnya', () => {
  for (const s of ['javascript:alert(1)', 'JaVaScRiPt:1', 'data:text/html,1', 'file:///c:/', '//contoh.example', 'https://', 'https://a@contoh.example/', 'https://contoh.example/\u0000']) assert.equal(tautanBenar(s), false, s);
  assert.equal(isiTautan(' HTTPS://contoh.example/a?b=1#c ', 100, 'T'), 'HTTPS://contoh.example/a?b=1#c');
});

// ---------- "janjinya sama?" ----------
test('jawaban janji sama gugur kalau salah satu teks diubah, juga kalau halaman isian tidak menggugurkannya', async () => {
  const w = dunia();
  const f = { janji: 'Mulai 85 ribu', judulHal: 'Tas 85 ribu', sama: 'ya', lihatJanji: 'Mulai 85 ribu', lihatJudul: 'Tas 85 ribu' };
  const m = await w.materi(f);
  assert.equal((await w.get('materi', m)).sama, 'ya');
  await w.ubah('materi', m, { nama: 'Nama lain' });
  assert.equal((await w.get('materi', m)).sama, 'ya');
  for (const g of [{ janji: 'Mulai 95 ribu' }, { judulHal: 'Tas 95 ribu' }]) {
    await w.ubah('materi', m, f);
    await w.ubah('materi', m, g);
    assert.equal((await w.get('materi', m)).sama, '');
  }
});
test('naskah: tanda tanya janji dan alasan draf', async () => {
  for (const t of ['Harga 50 ribu', 'Diskon %', 'Tas PALING ringan', 'nomor satu', 'Dijamin puas', 'ongkir gratis!']) assert.equal(mungkinJanji(t), true, t);
  for (const t of ['Tasku kena kopi', 'Aku memastikan dulu', 'Kepalingan', '']) assert.equal(mungkinJanji(t), false, t);
  const w = dunia();
  const { k } = await w.lengkap();
  const cek = async (id) => { const s = await w.s(); return alasanNaskah(s, petaKeadaan(s, w.hari), s.naskah.get(id)); };
  assert.deepEqual(await cek(await w.naskah(['Cerita', { k }])), []);
  assert.deepEqual(await cek(await w.naskah([{ k: '' }], '-')), ['baris keterbukaan hubungan belum ada', 'baris 1 (Hasil) belum memilih klaim', 'naskahnya masih kosong']);
  const n = await w.naskah([{ k }]);
  await w.repo.arsipKlaim(k, (await w.get('klaim', k)).v, true);
  assert.deepEqual(await cek(n), ['K1: klaimnya sudah diarsipkan']);
});
test('rekap pesaing: harga kosong tidak dihitung 0, jumlah catatan disebut', async () => {
  const w = dunia();
  let i = 0;
  const catat = (f) => w.repo.simpanPesaing({ id: `p${i += 1}`, ...PESAING, ...f });
  assert.equal(rekapPesaing([]).harga, null);
  await catat({});
  await catat({ harga: '100.000', wilayah: 'bandung' });
  await catat({ harga: '50000', wilayah: 'Jakarta', bukti: 'taklihat', jenis: 'mutu' });
  await catat({ harga: '80.001', bukti: 'tidak' });
  await catat({ harga: '60.000' });
  const r = rekapPesaing([...(await w.s()).pesaing.values()]);
  assert.deepEqual(r.harga, { n: 4, min: 50000, tengah: 70001, maks: 100000 });
  assert.deepEqual(r.wilayah, [{ label: 'Bandung', n: 4 }, { label: 'Jakarta', n: 1 }]);
  assert.deepEqual(r.bukti, { ada: 3, tidak: 1, taklihat: 1 });
  assert.equal(batasRekap(r.n), 'Dari 5 iklan yang kamu catat, bukan gambaran seluruh pasar.');
});

// ---------- simpan gagal dan dua tab ----------
test('tiap operasi yang gagal di penulisan mana pun tidak meninggalkan setengah data', async () => {
  const siap = async () => {
    const w = dunia();
    const { k, b } = await w.lengkap();
    const c = await w.karya();
    const g = await w.gambar('karya', c);
    const gb = await w.gambar('bukti', b, { izin: '', sisi: '' });
    const k2 = await w.klaim();
    return { w, k, b, c, g, gb, k2 };
  };
  const aksi = {
    klaimBaru: ({ w }) => w.klaim(), buktiTaut: ({ w, k }) => w.bukti({}, k), panduan: ({ w, k }) => w.panduan([k]), gantiGambar: ({ w, b }) => w.gambar('bukti', b, { izin: '', sisi: '' }, jpeg(50, 9)),
    hapusKarya: async ({ w, c }) => w.repo.hapus('karya', c, (await w.get('karya', c)).v), hapusGambar: async ({ w, gb }) => w.repo.hapusGambar(gb, 1),
  };
  for (const [nama, fn] of Object.entries(aksi)) {
    let gagal = 0;
    for (let n = 1; n < 15; n += 1) {
      const d = await siap();
      const awal = d.w.db.snapshot();
      d.w.db.arm(n);
      let ok = true;
      try { await fn(d); } catch (e) { ok = false; assert.match(e.message, /tiruan/, nama); }
      d.w.db.arm(0);
      if (ok) break;
      gagal += 1;
      assert.equal(d.w.db.snapshot(), awal, `${nama} gagal di tulisan ke-${n}`);
      await fn(d); // sesudah ruang tersedia lagi, aksi yang sama tetap bisa dilakukan
    }
    assert.ok(gagal >= 2, nama);
  }
  const { w } = await siap();
  const awal = w.db.snapshot();
  w.db.failCommit = true;
  await assert.rejects(w.klaim(), /tiruan/);
  w.db.failCommit = false;
  assert.equal(w.db.snapshot(), awal);
  assert.equal((await w.s()).klaim.size, 2);
});
test('dua tab: isian lama tidak menimpa yang lebih baru, dan jawaban untuk isi lama ditolak', async () => {
  const w = dunia();
  const { k, b } = await w.lengkap({ kalimat: 'Awal' });
  const lain = w.lain();
  const lama = (await lain.muat()).klaim.get(k);
  const buktiLama = (await lain.muat()).bukti.get(b);
  await w.ubah('klaim', k, { kalimat: 'Dari tab satu' });
  await assert.rejects(lain.simpanKlaim({ ...lama, kalimat: 'Dari tab dua' }), /sudah diubah/);
  await assert.rejects(lain.setuju(k, lama.v, { status: 'disetujui', pemilik: 'x', tanggal: '2027-01-01', masa: 'tanpa' }), /sudah diubah/);
  assert.equal((await lain.muat()).klaim.get(k).kalimat, 'Dari tab satu');
  // bukti diganti sesudah tab dua membacanya
  await w.ubah('bukti', b, { judul: 'Isi lain' });
  await assert.rejects(lain.periksa(k, (await w.get('klaim', k)).v, b, 'ya', buktiLama.pokok), /sudah diubah/);
  const v = (await w.get('klaim', k)).v;
  await w.repo.hapus('klaim', k, v);
  await assert.rejects(lain.simpanKlaim({ ...lama, v }), /sudah diubah atau dihapus/);
  await assert.rejects(lain.simpanBukti({ id: 'zz', judul: 'x', jenis: 'uji', letak: 'a', tanggal: '2027-01-01', masa: 'tanpa' }, k), /sudah dihapus/);
  assert.equal((await w.s()).bukti.has('zz'), false);
});
test('dua tab menulis bersamaan: kode klaim tidak kembar', async () => {
  const w = dunia();
  const dua = w.lain();
  const f = (id) => ({ id, kalimat: `K ${id}`, produk: 'P', jenis: 'mutu', syarat: '' });
  await Promise.all(Array.from({ length: 20 }, (_, i) => (i % 2 ? dua : w.repo).simpanKlaim(f(`x${i}`))));
  const kode = [...(await w.s()).klaim.values()].map((x) => x.kode).sort((a, b) => a - b);
  assert.deepEqual(kode, Array.from({ length: 20 }, (_, i) => i + 1));
});
test('ketukan dobel aman; tanda sama dengan isi beda ditolak', async () => {
  const w = dunia();
  const f = { id: 'satu', kalimat: 'Kalimat', produk: 'Tas', jenis: 'mutu', syarat: '' };
  await Promise.all([w.repo.simpanKlaim(f), w.repo.simpanKlaim(f)]);
  assert.equal((await w.s()).klaim.size, 1);
  await assert.rejects(w.repo.simpanKlaim({ ...f, kalimat: 'Lain' }), (e) => e.kembar && /BELUM disimpan/.test(e.message));
  const { k } = await w.lengkap();
  await w.lengkap();
  const p = { id: 'pd', boleh: [{ id: k, kver: 1 }], terbuka: 'Aku dapat komisi.', contoh: '', jangan: [], koreksi: [], alur: [] };
  await Promise.all([w.repo.terbitkan(p), w.repo.terbitkan(p)]);
  assert.equal((await w.s()).panduan.size, 1);
  await assert.rejects(w.repo.terbitkan({ ...p, contoh: 'beda' }), /BELUM disimpan/);
});
test('kode klaim dan nomor terbitan tidak pernah dipakai ulang', async () => {
  const w = dunia();
  await w.klaim();
  const b = await w.klaim();
  await w.repo.hapus('klaim', b, 1);
  assert.equal((await w.get('klaim', await w.klaim())).kode, 3);
  const { k } = await w.lengkap();
  const p = await w.panduan([k]);
  await w.repo.hapus('panduan', p, 1);
  assert.equal((await w.get('panduan', await w.panduan([k]))).nomor, 2);
});

// ---------- hapus, arsip, urungkan ----------
test('klaim yang sudah dipakai tidak bisa dihapus, hanya diarsipkan', async () => {
  const w = dunia();
  const { k, b } = await w.lengkap();
  await assert.rejects(w.repo.hapus('bukti', b, 1), /masih ditautkan ke K1/);
  const m = await w.materi({ alt: [{ teks: 'Pembuka', klaim: k }] });
  const v = async () => (await w.get('klaim', k)).v;
  await assert.rejects(w.repo.hapus('klaim', k, await v()), /Arsipkan saja/);
  await w.repo.arsipKlaim(k, await v(), true);
  await w.ubah('materi', m, { nama: 'Masih bisa disimpan' });
  await assert.rejects(w.materi({ klaim: [k] }), /sudah diarsipkan/);
  await w.repo.hapus('materi', m, 2);
  const n = await w.naskah(['x']);
  await assert.rejects(w.naskah([{ k }]), /sudah diarsipkan/);
  assert.ok(n);
  await w.repo.hapus('klaim', k, await v());
  assert.equal((await w.s()).klaim.size, 0);
});
test('urungkan: kembali utuh dengan gambarnya, memeriksa keadaan sekarang, dan memberi jalan keluar', async () => {
  const w = dunia();
  const c = await w.karya();
  const isi = jpeg(500, 3);
  const g = await w.gambar('karya', c, {}, isi);
  const awal = w.db.snapshot();
  const x = await w.repo.hapus('karya', c, 1);
  assert.equal(await w.repo.byte(g), null);
  assert.equal(await w.repo.urungkan(x), '');
  assert.deepEqual(await w.repo.byte(g), isi.data);
  assert.equal(w.db.snapshot().replace(/"rev","v":\d+/, ''), awal.replace(/"rev","v":\d+/, ''));
  assert.equal(await w.repo.urungkan(x), '', 'ditekan dua kali tidak menggandakan');
  // bukti yang tertaut sudah dihapus lebih dulu
  const { k, b } = await w.lengkap();
  const hk = await w.repo.hapus('klaim', k, (await w.get('klaim', k)).v);
  await w.repo.hapus('bukti', b, 1);
  assert.match(await w.repo.urungkan(hk), /1 bukti .* sudah dihapus/);
  assert.deepEqual(await w.alasan(k), ['belum ada bukti']);
  // tempatnya sudah terisi lagi
  const p = await w.panduan([(await w.lengkap()).k]);
  const hp = await w.repo.hapus('panduan', p, 1);
  const baris = hp.row;
  for (let i = 0; i < 50; i += 1) w.db.data.get('panduan').set(`q${i}`, { ...baris, id: `q${i}`, nomor: 100 + i });
  const segar = w.lain();
  await assert.rejects(segar.urungkan(hp), /sudah penuh lagi .*Hapus satu/);
});

// ---------- gambar ----------
test('gambar: batas ukuran, jenis, pemilik, dan penggantian menggugurkan pemeriksaan', async () => {
  const w = dunia();
  const { k, b } = await w.lengkap();
  const c = await w.karya();
  const KB = { izin: '', sisi: '' };
  await assert.rejects(w.gambar('karya', c, { izin: '' }), /Izin gambar belum dipilih/);
  await assert.rejects(w.gambar('karya', c, { sisi: '' }), /Sebelum atau sesudah belum dipilih/);
  await assert.rejects(w.gambar('karya', 'hilang'), /sudah tidak ada/);
  await assert.rejects(w.gambar('karya', c, {}, null), /Pilih gambarnya dulu/);
  await assert.rejects(w.gambar('karya', c, {}, { data: new Uint8Array(20), w: 1, h: 1 }), /tidak bisa disimpan/);
  await assert.rejects(w.gambar('karya', c, {}, jpeg(MAKS_GAMBAR + 1)), /tidak bisa disimpan/);
  await assert.rejects(w.gambar('karya', c, {}, { ...jpeg(), w: 1601 }), /belum benar/);
  const g = await w.gambar('bukti', b, KB);
  assert.deepEqual(await w.alasan(k), [], 'gambar pertama hanya tambahan');
  await w.gambar('bukti', b, KB, jpeg(60, 8));
  assert.equal(await w.repo.byte(g), null);
  assert.equal((await w.s()).gambar.size, 1);
  assert.deepEqual(await w.alasan(k), ['bukti perlu diperiksa ulang']);
  await w.repo.periksa(k, (await w.get('klaim', k)).v, b, 'ya', (await w.get('bukti', b)).pokok);
  const sisa = [...(await w.s()).gambar.values()][0];
  await w.repo.hapusGambar(sisa.id, sisa.v);
  assert.deepEqual(await w.alasan(k), ['bukti perlu diperiksa ulang']);
  assert.equal(w.db.data.get('berkas').size, 0);
});
test('ruang gambar 40 MB dan 100 gambar dijaga, dan diperingatkan sebelum penuh', async () => {
  const w = dunia();
  const c = await w.karya();
  const besar = jpeg(MAKS_GAMBAR);
  const ids = [];
  for (let i = 0; i < 80; i += 1) ids.push(await w.gambar('karya', c, {}, besar));
  assert.deepEqual(hampirPenuh(await w.s()), ['ukuran gambar']);
  await assert.rejects(w.gambar('karya', c), /Ruang gambar penuh/);
  await w.repo.hapusGambar(ids[0], 1);
  for (let i = 0; i < 21; i += 1) await w.gambar('karya', c);
  await assert.rejects(w.gambar('karya', c), /paling banyak 100 gambar/);
});

// ---------- studi kasus ----------
test('nama klien dicari di semua isian, tanpa peduli huruf besar, spasi, dan tanda hubung', async () => {
  for (const t of ['roti maju', 'ROTI-MAJU', 'rotimaju.id', 'di Roti  Maju,', 'roti_maju', 'Rotí Maju', 'https://x.example/roti%20maju']) assert.equal(memuatNama(decodeURIComponent(t), 'Roti Maju'), true, t);
  for (const t of ['roti dan maju', 'maju roti', '']) assert.equal(memuatNama(t, 'Roti Maju'), false, t);
  assert.equal(memuatNama('animasi', 'Ani'), false);
  assert.equal(memuatNama('untuk ani.', 'Ani'), true);
  assert.equal(memuatNama('a n i', 'Ani'), true);
  const w = dunia();
  const N = 'Roti Maju';
  const semua = { judul: N, masalah: N, batasan: N, peran: N, saya: `a\n${N}`, orang: N, keputusan: [{ apa: N, alasan: N }], sebelum: N, sesudah: N, tautan: 'https://x.example/roti%20maju', pelajaran: N, klien: N, sebut: 'tidak', pengganti: N, hasil: [{ nama: N, sebelum: '1', sesudah: '2', satuan: N, periode: N, sumber: N, milik: '' }] };
  const r = await w.get('karya', await w.karya(semua));
  assert.equal(letakNama(r, []).length, 17);
  assert.deepEqual(letakNama({ ...r, sebut: 'boleh' }, []), []);
  const kosong = await w.get('karya', await w.karya({ sebut: 'tidak' }));
  assert.equal(penahan(kosong, []).length, 2, 'nama klien dan sebutan pengganti harus diisi');
  const belum = await w.get('karya', await w.karya({ klien: N }));
  assert.match(penahan(belum, [])[0], /Belum dipilih apakah nama klien/);
  assert.ok(!keMarkdown(dokKarya(belum, [])).includes(N), 'yang belum dipilih tidak ikut tertulis');
  assert.match(penahan(await w.get('karya', await w.karya({ kerja: '' })), [])[0], /sendiri atau karya tim/);
});
test('HTML: teks pengguna di-escape, tanpa skrip, tanpa alamat luar selain tautan demo; judul kosong tidak tampil', async () => {
  const w = dunia();
  const jahat = '<img src=x onerror=alert(1)>"\'&</title><script>';
  const r = await w.get('karya', await w.karya({ judul: jahat, masalah: jahat, saya: jahat, tautan: 'https://contoh.example/?a="><script>', hasil: [{ ...HASIL, nama: jahat, satuan: jahat.slice(0, 30) }] }));
  const html = keHtml(dokKarya(r, []), r.judul);
  assert.doesNotMatch(html, /<script|<img|onerror=alert\(1\)>"|<\/title><s/);
  assert.equal(html.match(/<a /g).length, 1);
  assert.deepEqual([...html.matchAll(/(?:src|href)="([^"]*)"/g)].map((m) => m[1].startsWith('https://contoh.example/')), [true]);
  assert.doesNotMatch(html, /Batasan|Pelajaran|Keputusan|Sebelum<|Yang dikerjakan tim/);
  const md = keMarkdown(dokKarya(await w.get('karya', await w.karya({ judul: '# *a* [b](c)', masalah: '1. x\n- y' })), []));
  assert.ok(md.startsWith('# \\# \\*a\\* \\[b\\](c)'), md);
  assert.match(md, /1\\\. x {2}\n\\- y/);
});
test('hasil tidak pernah menulis sebab-akibat', async () => {
  const w = dunia();
  const r = await w.get('karya', await w.karya({ kerja: 'tim', saya: 'x', hasil: [{ ...HASIL, milik: 'saya' }] }));
  const t = keMarkdown(dokKarya(r, []));
  assert.match(t, /sesudah proyek/);
  assert.match(t, /Penyebab perubahannya tidak disimpulkan/);
  assert.doesNotMatch(t, /berkat|karena saya/i);
});
test('CSV aman dari rumus dan memuat keadaan beserta alasannya', async () => {
  for (const s of ['=1+1', '+1', '-1', '@x', '\t=1', "'=1", ' =1']) assert.match(selCsv(s), /^"?'/, s);
  assert.equal(selCsv('a;=1'), '"a;\'=1"');
  assert.equal(selCsv('a"b,c'), '"a""b,c"');
  const w = dunia();
  await w.klaim({ kalimat: '=HYPERLINK("x")' });
  await w.lengkap({}, { masa: 'tanggal', sampai: '2027-03-01' });
  const c = csvKlaim(await w.s(), w.hari).split('\r\n');
  assert.match(c[2], /^K1,"'=HYPERLINK\(""x""\)",Tas,Mutu atau hasil,,belum,"belum ada bukti; belum disetujui",/);
  assert.match(c[3], /,ya,,,2027-03-01,Disetujui,/);
  assert.match(csvPesaing([]), /Dari 0 iklan yang kamu catat/);
});

// ---------- panduan ----------
test('panduan hanya memuat klaim lengkap, dan kalimat yang dilihat harus sama dengan yang terbit', async () => {
  const w = dunia();
  const { k, b } = await w.lengkap({}, { masa: 'tanggal', sampai: '2027-06-01' });
  await assert.rejects(w.panduan([]), /paling sedikit satu klaim/);
  await assert.rejects(w.panduan([await w.klaim()]), /belum bisa masuk panduan: belum ada bukti, belum disetujui/);
  await assert.rejects(w.panduan([k], { terbuka: ' - ' }), /harus berupa kalimat/);
  await assert.rejects(w.panduan([k], { jangan: [{ kalimat: 'x', alasan: '' }] }), /Alasan jangan dipakai 1/);
  await assert.rejects(w.repo.terbitkan({ id: 'a', boleh: [{ id: k, kver: 9 }], terbuka: 'Aku dibayar.' }), /baru saja berubah/);
  const p = await w.panduan([k]);
  assert.equal((await w.get('panduan', p)).boleh[0].habis, '2027-06-01');
  const perlu = async (h = w.hari) => { const s = await w.s(); return perluTerbitanBaru(s, petaKeadaan(s, h), s.panduan.get(p)); };
  assert.deepEqual(await perlu(), []);
  assert.match((await perlu('2027-06-02'))[0], /kedaluwarsa/);
  // masa berlaku dipendekkan, lalu diperiksa ulang: tanggal di panduan sudah tidak benar
  await w.ubah('bukti', b, { sampai: '2027-03-01' });
  await w.repo.periksa(k, (await w.get('klaim', k)).v, b, 'ya', 2);
  assert.match((await perlu())[0], /sekarang hanya berlaku sampai 1 Mar 2027/);
});

// ---------- cadangan ----------
async function penuhSedikit() {
  const w = dunia();
  const { k } = await w.lengkap({ kalimat: 'Huruf "aneh" \u2028 \u{1F600}\\n' });
  await w.materi({ klaim: [k], mulai: '2027-01-01' });
  await w.naskah(['a', { k }]);
  await w.panduan([k]);
  await w.repo.simpanPesaing({ id: 'ps', ...PESAING });
  const c = await w.karya({ hasil: [HASIL], masalah: 'dua\nbaris' });
  await w.gambar('karya', c, {}, jpeg(70000, 0x1f));
  return w;
}
const isiStore = (s) => STORES.map((x) => [x, [...s[x].values()].map(({ v, ...r }) => r)]);
test('cadangan pulih persis di perangkat lain, termasuk gambar; nomor lama tidak dipakai lagi', async () => {
  const w = await penuhSedikit();
  const { potongan, tanda } = await w.repo.cadangan();
  assert.equal(tanda, true);
  assert.equal(perluCadangan(await w.s(), w.now), false);
  assert.equal(perluCadangan(await w.s(), w.now + 8 * 86400000), true);
  const p = await bacaCadangan(blob(potongan));
  assert.deepEqual(p.rusak, []);
  const d = dunia();
  await d.klaim();
  await d.repo.pulihkan(p);
  assert.deepEqual(isiStore(await d.s()), isiStore(await w.s()));
  assert.deepEqual([...d.db.data.get('berkas').values()], [...w.db.data.get('berkas').values()]);
  assert.equal((await d.get('klaim', await d.klaim())).kode, 2);
  assert.equal((await d.s()).kv.backup, undefined);
  // berkas yang dirapikan editor tetap terbaca
  const rapi = JSON.stringify(JSON.parse(potongan.join('')), null, 2);
  assert.deepEqual((await bacaCadangan(blob([rapi]))).jumlah, p.jumlah);
  assert.deepEqual((await bacaCadangan(blob([potongan.join('').replace(/\n/g, '\r\n')]))).jumlah, p.jumlah);
});
test('sesudah pulihkan, isian dari sebelum pulihkan tidak bisa menimpa', async () => {
  const w = dunia();
  const k = await w.klaim({ kalimat: 'Satu' });
  const p = await bacaCadangan(blob((await w.repo.cadangan()).potongan));
  await w.ubah('klaim', k, { kalimat: 'Dua' });
  const isian = await w.get('klaim', k);
  await w.repo.pulihkan(p);
  await w.ubah('klaim', k, { produk: 'Lain' });
  await assert.rejects(w.repo.simpanKlaim({ ...isian, kalimat: 'Tiga' }), /sudah diubah/);
});
test('tanda waktu gagal ditulis: berkas cadangan tetap keluar dan bisa dipulihkan', async () => {
  const w = await penuhSedikit();
  w.db.arm(1);
  const { potongan, tanda } = await w.repo.cadangan();
  w.db.arm(0);
  assert.equal(tanda, false);
  assert.equal((await bacaCadangan(blob(potongan))).jumlah.klaim, 1);
});
test('cadangan rusak: terpotong ditolak, catatan rusak dipisah dan dihitung', async () => {
  const w = await penuhSedikit();
  const teks = (await w.repo.cadangan()).potongan.join('');
  for (const n of [0, 5, 40, 200, teks.length >> 1, teks.length - 4]) await assert.rejects(bacaCadangan(blob([teks.slice(0, n)])), (e) => e.name === 'Ditolak' || /rusak|terpotong|bukan/.test(e.message), `potong ${n}`);
  const L = teks.split('\n');
  await assert.rejects(bacaCadangan(blob([[...L.slice(0, 2), ...L.slice(3)].join('\n')])), /terpotong/, 'satu baris hilang');
  for (const [t, pola] of [['{}', /bukan berkas cadangan/], ['[1]', /bukan/], ['halo', /rusak|bukan/], [teks.replace('"app":"kit-bukti"', '"app":"lain"'), /bukan/], [teks.replace('"versi":1', '"versi":2'), /Versi/], [`${teks}x`, /terpotong/]]) await assert.rejects(bacaCadangan(blob([t])), pola);
  const cari = (awal) => L.findIndex((x) => x.startsWith(awal));
  const ubah = async (awal, fn) => { const M = [...L]; const i = cari(awal); assert.ok(i > 0, awal); M[i] = fn(M[i]); return bacaCadangan(blob([M.join('\n')])); };
  let p = await ubah('["bukti"', (x) => x.replace('"masa":"tanpa"', '"masa":"selamanya"'));
  assert.equal(p.rusak.length, 1);
  assert.equal(p.jumlah.bukti, 0);
  const d = dunia();
  await d.repo.pulihkan(p);
  const [k] = (await d.s()).klaim.keys();
  assert.deepEqual(await d.alasan(k), ['bukti tertaut tidak ditemukan'], 'klaim yang kehilangan buktinya tidak lengkap');
  p = await ubah('["gambar"', (x) => x.replace(/"[A-Za-z0-9+/=]{200,}"/, '"AAAA"'));
  assert.deepEqual([p.rusak.length, p.jumlah.gambar], [1, 0]);
  p = await ubah('["karya"', (x) => x.slice(0, 30));
  assert.deepEqual([p.rusak.length, p.jumlah.karya, p.jumlah.gambar], [2, 0, 0], 'gambar tanpa induk ikut dipisah');
  p = await ubah('["pesaing"', () => `${L[cari('["klaim"')]}`);
  assert.equal(p.rusak.length, 1, 'id kembar dipisah');
  p = await ubah('["klaim"', (x) => x.replace('"id":', '"__proto__":{"a":1},"id":'));
  assert.equal({}.a, undefined);
});
test('catatan rusak di penyimpanan dipisah, disebut, dan ikut di cadangan', async () => {
  const w = await penuhSedikit();
  w.db.data.get('klaim').set('zz', { id: 'zz', kalimat: 5 });
  const [g] = w.db.data.get('gambar').values();
  w.db.data.get('berkas').set(g.id, { id: g.id, data: 'bukan byte' });
  const lain = w.lain();
  assert.equal((await lain.muat()).rusak.length, 1);
  const p = await bacaCadangan(blob((await lain.cadangan()).potongan));
  assert.equal(p.rusakLama, 2);
  assert.equal(p.jumlah.klaim, 1);
});
test('pemulihan gagal di tulisan mana pun: data lama utuh, tidak tercampur', async () => {
  const w = await penuhSedikit();
  const p = await bacaCadangan(blob((await w.repo.cadangan()).potongan));
  const d = dunia();
  await d.lengkap();
  const awal = d.db.snapshot();
  d.db.arm(0);
  let n = 0;
  for (;;) {
    n += 1;
    d.db.arm(n);
    try { await d.repo.pulihkan(p); break; } catch (e) { assert.match(e.message, /tiruan/); assert.equal(d.db.snapshot(), awal, `tulisan ke-${n}`); }
  }
  assert.ok(n > 12);
  assert.equal((await d.s()).klaim.size, 1);
});
test('mode contoh menolak cadangan dan pulihkan', async () => {
  const w = await penuhSedikit();
  const p = await bacaCadangan(blob((await w.repo.cadangan()).potongan));
  const c = createRepo({ db: w.db, now: () => w.now, contoh: true });
  const awal = w.db.snapshot();
  await assert.rejects(c.cadangan(), /Keluar dari contoh/);
  await assert.rejects(c.pulihkan(p), /Keluar dari contoh/);
  assert.equal(w.db.snapshot(), awal);
});
test('jam perangkat mundur tidak merusak hitungan', async () => {
  const w = dunia('2027-02-05');
  const { k } = await w.lengkap();
  w.ke('2026-12-01');
  assert.deepEqual(await w.alasan(k), []);
  await assert.rejects(w.setuju(k, { tanggal: '2027-01-01' }), /belum tiba/);
  assert.equal(jam('2027-01-01') < jam('2027-01-02'), true);
});
