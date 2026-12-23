# Kit Bukti

Menyimpan bukti di balik kalimat promosi, dan menyusun studi kasus portofolio yang memisahkan bagianmu dari bagian tim. Untuk penjual, kreator, dan pekerja lepas. Satu perangkat, tanpa server, tanpa akun, tanpa AI.

**Coba langsung:** https://kit-bukti.toolsbisnis.tech

Aplikasi ini hanya mencatat dan memeriksa kelengkapan. "Lengkap menurut catatanmu" berarti isian yang diminta sudah ada, bukan berarti kalimatnya benar atau sesuai aturan. Cek aturan yang berlaku untuk jenis produkmu.

## Yang bisa dicatat

- **Klaim dan bukti.** Tulis kalimat persis yang akan dipakai, tautkan buktinya, lalu jawab sendiri apakah bukti itu mendukung kalimatnya. Persetujuan dicatat per klaim.
- **Materi.** Iklan dan halaman, naskah demo untuk kreator mitra, catatan iklan pesaing, dan panduan promosi mitra yang isinya dibekukan tiap terbitan.
- **Karya.** Studi kasus dengan hasil terukur dan gambar, keluar sebagai Markdown, satu berkas HTML bergambar, atau cetak A4.
- **Data.** Cadangan JSON dengan gambar, dan CSV klaim serta iklan pesaing.

## Cara keadaan klaim dihitung

Klaim disebut lengkap kalau dua hal ini terpenuhi pada hari itu:

1. Ada minimal satu bukti yang masih berlaku, dijawab "ya", dan izin pakainya beres (untuk testimoni dan foto).
2. Persetujuannya berlaku untuk kalimat dan syarat yang sekarang.

Selain itu, semua alasannya ditulis. Tanggal "sampai" masih berlaku pada hari itu dan habis besoknya, menurut jam perangkat.

| Yang diubah | Akibatnya |
|---|---|
| Kalimat klaim, walau satu huruf | Semua bukti perlu diperiksa ulang, persetujuan jadi "untuk kalimat lama" |
| Syarat klaim | Persetujuan jadi "untuk syarat lama" |
| Judul, sumber, tanggal, atau masa berlaku bukti | Bukti itu perlu diperiksa ulang di semua klaim |
| Gambar bukti diganti atau dihapus | Bukti itu perlu diperiksa ulang |
| Disimpan tanpa ubahan | Tidak ada yang gugur |

Klaim yang sudah dipakai materi, naskah, atau panduan tidak bisa dihapus, hanya diarsipkan. Kode seperti K3 tidak pernah dipakai ulang.

## Yang perlu diketahui tentang studi kasus

- Persen dihitung dari nilai sebelum. Kalau nilai sebelumnya 0 atau kosong, persennya tidak ditulis. Selisih satuan % ditulis sebagai poin persen.
- Hanya gambar berizin "ada" yang ikut ke HTML dan cetakan.
- Kalau nama klien tidak boleh disebut, ekspor ditahan selama nama itu masih tertulis di isian, tautan, keterangan gambar, atau nama berkas. Sebutan seperti PT, CV, dan Toko di depan nama diabaikan. Kalau hanya sebagian nama yang tertulis, aplikasi memberi tahu tetapi tidak menahan. Singkatan, salah ketik, nama orang, dan tulisan di dalam gambar tidak ikut dicari, jadi lihat sendiri pratinjaunya.
- Gambar disimpan ulang sebagai JPEG, paling besar 1.600 piksel dan 500 KB. Data lokasi di foto asli tidak ikut. Bagian tembus pandang jadi putih.

## Datamu

- Disimpan di browser ini saja (IndexedDB). Tidak ada permintaan ke server lain. Tautan hanya dibuka kalau kamu ketuk.
- Cadangan, CSV, dan ekspor **tidak dikunci sandi**. Simpan di tempat yang tidak dilihat orang lain.
- Menghapus data situs atau memakai mode samaran menghilangkan catatan. Unduh cadangan secara rutin.
- Memulihkan cadangan mengganti semua data di perangkat itu, tidak menggabungkan.
- Batas: 500 klaim, 500 bukti, 200 iklan dan halaman, 200 naskah, 1.000 iklan pesaing, 100 studi kasus, 50 terbitan panduan, 100 gambar dengan total 40 MB.

## Menjalankan sendiri

Perlu Node 22 atau lebih baru. Tanpa dependensi dan tanpa build.

```
npm start   # http://localhost:8181
npm test    # semua tes, dua zona waktu
```

Untuk di-host, unggah berkas statisnya (`index.html`, `css/`, `js/`, `icons/`, `sw.js`, `manifest.webmanifest`, `_headers`). Setiap kali berkas aplikasi berubah, naikkan `VERSI` di `sw.js`.

## Lisensi

MIT
