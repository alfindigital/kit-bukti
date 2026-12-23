// Data contoh. SEMUANYA KARANGAN, hanya untuk mencoba aplikasi.
import { geser, hariDari } from './tanggal.js';

export async function isiContoh(repo, sekarang) {
  const hari = (n) => geser(hariDari(sekarang), n); // minus = sudah lewat
  let n = 0;
  const id = () => `contoh-${(n += 1)}`;
  const bukti = async (f) => { const i = id(); await repo.simpanBukti({ id: i, tautan: '', letak: '', masa: '', sampai: '', izin: '', catatan: 'Contoh karangan', ...f }); return i; };
  const klaim = async (f, taut = [], setuju = null) => {
    const i = id();
    await repo.simpanKlaim({ id: i, syarat: '', ...f });
    const kini = async () => (await repo.muat()).klaim.get(i);
    for (const [b, nilai] of taut) {
      await repo.taut(i, (await kini()).v, b);
      if (nilai) await repo.periksa(i, (await kini()).v, b, nilai, (await repo.muat()).bukti.get(b).pokok);
    }
    if (setuju) await repo.setuju(i, (await kini()).v, { pemilik: 'Pemilik toko', masa: '', sampai: '', ...setuju });
    return i;
  };
  const setuju = (tgl, sampai) => ({ status: 'disetujui', tanggal: hari(tgl), masa: sampai === null ? 'tanpa' : 'tanggal', sampai: sampai === null ? '' : hari(sampai) });

  const cuci = await bukti({ judul: 'Uji cuci 30 kali tas kanvas', jenis: 'uji', letak: 'Map biru, rak kantor, lembar uji cuci', tanggal: hari(-60), masa: 'tanggal', sampai: hari(300) });
  const harga = await bukti({ judul: 'Daftar harga toko', jenis: 'data', letak: 'Berkas harga-toko di laptop kasir', tanggal: hari(-120), masa: 'tanggal', sampai: hari(-9) });
  const testi = await bukti({ judul: 'Pesan pembeli soal tali tas', jenis: 'testimoni', letak: 'Tangkapan layar di folder ulasan', tanggal: hari(-20), masa: 'tanpa', izin: 'belum' });
  const garansi = await bukti({ judul: 'Lembar aturan garansi jahitan', jenis: 'dokumen', letak: 'Map biru, bagian aturan toko', tanggal: hari(-200), masa: 'tanpa' });
  const pemasok = await bukti({ judul: 'Keterangan bahan dari pemasok kain', jenis: 'pemasok', letak: 'Surat pemasok di map biru', tanggal: hari(-90), masa: 'tanggal', sampai: hari(18) });

  const k1 = await klaim({ kalimat: 'Warna tas kanvas tetap sama sesudah 30 kali cuci tangan.', produk: 'Tas kanvas', jenis: 'mutu', syarat: 'Dicuci tangan dengan air dingin, tanpa pemutih.' }, [[cuci, 'ya']], setuju(-50, 200));
  const k2 = await klaim({ kalimat: 'Harga tas kanvas mulai 85 ribu rupiah.', produk: 'Tas kanvas', jenis: 'harga' }, [[harga, 'ya']], setuju(-100, null));
  const k3 = await klaim({ kalimat: 'Tas paling ringan di kelasnya.', produk: 'Tas kanvas', jenis: 'banding' });
  const k4 = await klaim({ kalimat: 'Jahitan lepas dalam 6 bulan kami perbaiki tanpa biaya.', produk: 'Tas kanvas', jenis: 'garansi', syarat: 'Bawa nota pembelian. Ongkos kirim ditanggung pembeli.' }, [[garansi, 'ya']], setuju(-80, null));
  await klaim({ kalimat: 'Pembeli bilang talinya nyaman dipakai seharian.', produk: 'Tas kanvas', jenis: 'testimoni' }, [[testi, 'sebagian']], { status: 'diminta', tanggal: hari(-3) });
  const k6 = await klaim({ kalimat: 'Dompet ini memakai kain katun tanpa campuran.', produk: 'Dompet kain', jenis: 'mutu' }, [[pemasok, 'ya']], setuju(-85, null));

  const iklan = (f) => repo.simpanMateri({ id: id(), tempat: '', tautan: '', mulai: '', selesai: '', pembuka: '', klaim: [], janji: '', judulHal: '', sama: '', alt: [], ...f });
  await iklan({ nama: 'Iklan tas kanvas akhir bulan', tempat: 'Media sosial', mulai: hari(-12), selesai: hari(10), pembuka: 'Tas yang dipakai tiap hari pasti sering dicuci.', klaim: [k1, k2], janji: 'Harga mulai 85 ribu', judulHal: 'Tas kanvas mulai 95 ribu', lihatJanji: 'Harga mulai 85 ribu', lihatJudul: 'Tas kanvas mulai 95 ribu', sama: 'beda',
    alt: [{ teks: 'Sudah 30 kali dicuci, warnanya begini.', klaim: k1 }, { teks: 'Jahitan lepas? Bawa saja ke toko.', klaim: k4 }] });
  await iklan({ nama: 'Halaman produk dompet kain', tempat: 'Halaman toko', mulai: hari(-40), pembuka: 'Dompet kecil untuk belanja harian.', klaim: [k6] });

  const naskah = (nama, kerangka, terbuka, baris) => repo.simpanNaskah({ id: id(), nama, kerangka, terbuka, baris: baris.map(([bagian, teks, k]) => ({ bagian, jenis: k ? 'klaim' : 'cerita', teks: k ? '' : teks, klaim: k || '' })) });
  const komisi = 'Aku dapat komisi kalau kamu beli lewat tautanku.';
  await naskah('Tas kanvas: noda kopi', 'masalah', komisi, [['Masalah', 'Tasku kena kopi di kereta, padahal baru dipakai seminggu.'], ['Saat mencoba', 'Aku cuci pakai tangan di wastafel.'], ['Cara pakai', 'Peras pelan, lalu jemur di tempat teduh.'], ['Hasil', '', k1], ['Ajakan', 'Lihat pilihan warnanya di tautan profilku.']]);
  await naskah('Tas lama dan tas kanvas', 'banding', komisi, [['Cara lama', 'Dulu aku bawa dua kantong belanja.'], ['Repotnya', 'Yang satu selalu ketinggalan.'], ['Cara ini', 'Sekarang semua masuk satu tas.'], ['Bedanya', '', k3], ['Ajakan', 'Kamu tim satu tas atau dua?']]);
  await naskah('Takut jahitannya lepas', 'ragu', '', [['Keraguan pembeli', 'Jahitan tas kain sering lepas, ya?'], ['Jawaban', '', k4], ['Yang perlu diketahui', 'Simpan notanya di dompet.'], ['Ajakan', 'Tanya dulu ke toko kalau ragu.']]);

  const pesaing = [
    ['Bandung', 'Toko Karangan A', 'Kuat sampai 20 kg', 'mutu', '79000', 'tidak'], ['Bandung', 'Toko Karangan B', 'Paling murah se-Bandung', 'harga', '65000', 'tidak'], ['Bandung', 'Toko Karangan C', 'Garansi satu tahun', 'garansi', '120000', 'ada'],
    ['Bandung', 'Toko Karangan D', 'Lebih awet dari tas biasa', 'banding', '', 'taklihat'], ['Jakarta', 'Toko Karangan E', 'Diskon 50 persen', 'harga', '99000', 'ada'], ['Jakarta', 'Toko Karangan F', 'Dipakai ribuan orang', 'angka', '', 'tidak'],
    ['Jakarta', 'Toko Karangan G', 'Kata pembeli nyaman', 'testimoni', '135000', 'ada'], ['Jakarta', 'Toko Karangan H', 'Kanvas tebal', 'mutu', '110000', 'taklihat'], ['Jakarta', 'Toko Karangan I', 'Harga pabrik', 'harga', '72000', 'tidak'],
    ['Surabaya', 'Toko Karangan J', 'Tidak luntur', 'mutu', '88000', 'tidak'], ['Surabaya', 'Toko Karangan K', 'Beli dua lebih hemat', 'harga', '150000', 'ada'], ['Surabaya', 'Toko Karangan L', 'Ganti baru kalau rusak', 'garansi', '95000', 'tidak'],
    ['Surabaya', 'Toko Karangan M', 'Bintang lima dari pembeli', 'testimoni', '', 'ada'], ['Yogyakarta', 'Toko Karangan N', 'Buatan tangan', 'mutu', '145000', 'ada'], ['Yogyakarta', 'Toko Karangan O', 'Terjual 1.000 tas', 'angka', '85000', 'taklihat'],
  ];
  for (const [i, [wilayah, pengiklan, janji, jenis, h, b]] of pesaing.entries()) await repo.simpanPesaing({ id: id(), tanggal: hari(-2 - i), wilayah, pengiklan, janji, jenis, harga: h, bukti: b, tautan: '' });

  await repo.simpanKarya({
    id: id(), judul: 'Formulir pesanan satu halaman untuk toko roti', kerja: 'tim', masalah: 'Pesanan datang lewat obrolan. Jumlah dan jam ambil sering salah catat.', batasan: 'Waktu tiga minggu. Kasir memakai HP lama.', peran: 'Perancang halaman dan penulis teks.',
    saya: 'Mewawancarai dua kasir\nMerancang formulir satu halaman\nMenulis pesan kesalahan', orang: 'Pemrograman formulir oleh rekan tim\nFoto produk oleh toko',
    keputusan: [{ apa: 'Jam ambil dipilih, bukan diketik.', alasan: 'Tulisan jam bebas sering dibaca berbeda oleh kasir.' }], sebelum: 'Kasir menyalin pesanan dari obrolan ke buku.', sesudah: 'Pembeli mengisi sendiri, kasir tinggal memeriksa.', tautan: '', pelajaran: 'Pembeli lama masih memesan lewat obrolan. Formulirnya belum menampung pesanan kue khusus.',
    hasil: [{ nama: 'Pesanan salah catat per minggu', sebelum: '8', sesudah: '3', satuan: 'pesanan', periode: '4 minggu sebelum dan 4 minggu sesudah', sumber: 'Buku catatan kasir', milik: 'tim' }, { nama: 'Isian formulir yang wajib', sebelum: '11', sesudah: '6', satuan: 'isian', periode: '', sumber: 'Rancangan lama dan baru', milik: 'saya' }],
    klien: 'Roti Contoh Karangan', sebut: 'tidak', pengganti: 'toko roti di Bandung',
  });

  const kver = async (i) => ({ id: i, kver: (await repo.muat()).klaim.get(i).kver });
  await repo.terbitkan({
    id: id(), boleh: [await kver(k1), await kver(k4)], jangan: [{ kalimat: 'Tas paling ringan di kelasnya.', alasan: 'Belum ada perbandingan beratnya.' }], terbuka: komisi,
    contoh: 'Tasku sudah 30 kali dicuci tangan dan warnanya masih sama.\nAku dapat komisi kalau kamu beli lewat tautanku.', koreksi: [{ sebelum: 'Tas ini anti luntur selamanya!', sesudah: 'Warna tas kanvas tetap sama sesudah 30 kali cuci tangan.' }],
    alur: [{ langkah: 'Kirim draf unggahan ke toko', siapa: 'Mitra', lama: '1 hari' }, { langkah: 'Periksa kalimat dan syaratnya', siapa: 'Pemilik toko', lama: '2 hari' }],
  });
}
