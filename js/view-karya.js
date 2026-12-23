// Bukti karya: daftar studi kasus, isian, gambar, dan pratinjau sebelum ekspor.
import { h, button, link, hint, note, peringatan, actions, judul, section, kembali, daftarAlasan, field, teks, pilih, radio, salin, unduh } from './ui.js';
import { app, aksi, hooks } from './ctx.js';
import { halamanIsian, tombolHapus, tidakAda, daftarIsian } from './form.js';
import { formGambar, hapusGambar } from './view-bukti.js';
import { tampilGambar } from './gambar.js';
import { gambarDari } from './repo.js';
import { dokKarya, penahan, sebagianNama, gambarTertinggal, gambarBoleh, namaPendek, kalimatHasil } from './karya.js';
import { keHtml, keMarkdown } from './dok.js';
import { dokDom, cetakDok } from './dok-dom.js';
import { keBase64 } from './cadangan.js';
import { isianDesimal, tulisBulat } from './angka.js';
import { namaBerkas, jadiNama } from './teks.js';
import { tolak } from './galat.js';
import { KERJA, MILIK, SEBUT, IZIN_GAMBAR, SISI, MAKS } from './skema.js';

export function viewKarya(s) {
  const l = [...s.karya.values()].sort((a, b) => b.at - a.at);
  return [judul('Bukti karya', link('Tulis studi kasus', '#/karya/baru', 'btn--primary', { id: 'tambah-karya' })),
    l.length ? h('ul', { class: 'daftar' }, l.map((r) => { const t = penahan(r, gambarDari(s, 'karya', r.id)); return h('li', {}, h('div', {}, h('a', { href: `#/karya/${r.id}`, class: 'nama', id: `r-${r.id}` }, r.judul), h('small', {}, `${r.kerja ? KERJA[r.kerja] : 'Belum dipilih: sendiri atau tim'}. ${t.length ? `${t.length} hal menahan ekspor` : 'Bisa diekspor'}.`))); }))
      : h('p', { class: 'lead' }, 'Susun satu proyek jadi studi kasus: masalahnya, bagianmu, bagian tim, dan hasilnya.')];
}

export function viewSatuKarya(s, [id]) {
  const r = s.karya.get(id);
  if (!r) return tidakAda('Studi kasus', '#/karya');
  const gambar = gambarDari(s, 'karya', id);
  const tahan = penahan(r, gambar);
  return [kembali('daftar studi kasus', '#/karya'), judul(r.judul),
    h('p', {}, r.kerja ? `${KERJA[r.kerja]}.` : 'Belum dipilih: karya sendiri atau tim.'),
    tahan.length ? h('section', { class: 'block keadaan keadaan--kurang' }, h('h2', {}, 'Yang menahan ekspor'), daftarAlasan(tahan)) : null,
    r.hasil.length ? section('Hasil', h('ul', { class: 'daftar' }, r.hasil.map((x) => h('li', {}, h('div', {}, kalimatHasil(x), r.kerja === 'tim' ? h('small', { class: x.milik ? null : 'merah' }, x.milik ? MILIK[x.milik] : 'Milik siapa: belum dipilih') : null))))) : null,
    actions(link('Lihat pratinjau dan ekspor', `#/karya/${id}/pratinjau`, 'btn--primary', { id: 'ke-pratinjau' }), link('Ubah isi', `#/karya/${id}/ubah`, '', { id: 'ubah' })),
    section(`Gambar (${gambar.length})`,
      gambar.length ? h('ul', { class: 'galeri' }, gambar.map((g, i) => h('li', {}, tampilGambar(g, g.ket || `Gambar ${i + 1}, tanpa keterangan`),
        h('p', {}, h('b', {}, `Gambar ${i + 1}, ${SISI[g.sisi].toLowerCase()}`), g.ket ? `: ${g.ket}` : '. Belum ada keterangan.'),
        h('small', { class: g.izin === 'ada' ? null : 'merah' }, `${IZIN_GAMBAR[g.izin]}${g.izin === 'ada' ? '' : ', tidak ikut ekspor'}. ${tulisBulat(Math.ceil(g.ukuran / 1000))} KB.`),
        actions(button('Ubah', () => formGambar('karya', id, g), 'btn--small', { id: `ubah-g-${i}`, 'aria-label': `Ubah gambar ${i + 1}` }), button('Hapus', () => hapusGambar(g), 'btn--small btn--bahaya', { id: `hapus-g-${i}`, 'aria-label': `Hapus gambar ${i + 1}` }))))) : hint('Belum ada gambar.'),
      actions(button('Tambah gambar', () => formGambar('karya', id), '', { id: 'tambah-gambar' }))),
    actions(tombolHapus('karya', r, 'studi kasus ini', '#/karya', 'Hapus studi kasus'))];
}

export function viewPratinjau(s, [id]) {
  const r = s.karya.get(id);
  if (!r) return tidakAda('Studi kasus', '#/karya');
  const gambar = gambarDari(s, 'karya', id);
  const tahan = penahan(r, gambar);
  const tinggal = gambarTertinggal(gambar);
  const adaGambar = gambarBoleh(gambar).length;
  // Diperiksa lagi saat ditekan: data bisa berubah di tab lain sejak pratinjau digambar.
  const kini = async () => {
    const x = await app.repo.muat();
    const baru = x.karya.get(id) || tolak('Studi kasus ini sudah dihapus.');
    const g = gambarDari(x, 'karya', id);
    if (baru.v !== r.v || JSON.stringify(g) !== JSON.stringify(gambar)) { await hooks.render(); tolak('Isinya baru saja berubah. Lihat dulu pratinjau terbarunya, lalu tekan lagi.'); }
    const t = penahan(baru, g);
    if (t.length) tolak(t.join(' '));
    return dokKarya(baru, g, app.contoh);
  };
  const nama = (akhiran) => namaBerkas(['studi-kasus', app.contoh ? 'contoh' : '', jadiNama(r.judul)].filter(Boolean).join('-'), app.repo.hariIni(), akhiran);
  const html = () => aksi(async () => {
    const dok = await kini();
    const isi = new Map();
    for (const g of gambarBoleh(gambar)) isi.set(g.id, keBase64(await app.repo.byte(g.id) || tolak('Satu gambar tidak bisa dibaca. Muat ulang halaman, lalu coba lagi.')));
    unduh(nama('html'), keHtml(dok, r.judul, isi), 'text/html');
  }, 'Berkas HTML diunduh.');
  const sebagian = sebagianNama(r, gambar);
  return [kembali('studi kasus', `#/karya/${id}`), judul('Pratinjau'),
    tahan.length ? h('section', { class: 'block keadaan keadaan--kurang', id: 'tahan' }, h('h2', {}, 'Ekspor ditahan'), daftarAlasan(tahan), h('p', {}, 'Tidak ada yang diganti otomatis. Betulkan sendiri, lalu kembali ke sini.'), actions(link('Ubah isi', `#/karya/${id}/ubah`, 'btn--primary', { id: 'ubah' }), link('Ubah gambar', `#/karya/${id}`, '', { id: 'ke-gambar' }))) : null,
    tinggal.length ? note(h('b', {}, `${tinggal.length} gambar tidak ikut ekspor: `), tinggal.join('; '), '. Teksnya tetap bisa diunduh.') : null,
    r.kerja === 'tim' && !r.orang.length ? note('Ini karya tim, tetapi bagian yang dikerjakan orang lain masih kosong.') : null,
    adaGambar ? peringatan(`Tulisan, wajah, atau logo di dalam gambar tidak bisa dibaca aplikasi. Lihat sendiri ${adaGambar} gambar di bawah${r.sebut === 'tidak' ? ', pastikan nama kliennya tidak terlihat' : ''}.`) : null,
    sebagian.length ? peringatan(`Sebagian nama klien masih tertulis di: ${sebagian.join('; ')}. Ini tidak menahan ekspor. Pastikan orang tidak bisa menebak kliennya.`) : null,
    r.sebut === 'tidak' && r.klien ? hint(`Yang dicari hanya tulisan yang sama dengan nama klien di isianmu. Singkatan dan nama orang tidak ikut dicari.${namaPendek(r.klien) ? ' Nama ini sangat pendek, jadi hanya dicari sebagai kata utuh.' : ''}`) : null,
    dokDom(dokKarya(r, gambar, app.contoh), gambar, !tahan.length),
    tahan.length ? h('p', { class: 'hanya-cetak' }, 'Studi kasus ini belum bisa dicetak. Buka aplikasinya untuk melihat apa yang menahan.')
      : actions(button('Unduh HTML bergambar', html, 'btn--primary', { id: 'unduh-html' }), button('Unduh teks (Markdown)', () => aksi(async () => { unduh(nama('md'), keMarkdown(await kini()), 'text/markdown'); }, 'Berkas teks diunduh.'), '', { id: 'unduh-md' }),
        button('Salin teks', () => aksi(async () => { if (await salin(keMarkdown(await kini()))) hooks.kabar('Teks studi kasus disalin.'); }), '', { id: 'salin' }), button('Cetak', () => aksi(async () => { await kini(); await cetakDok(); }), '', { id: 'cetak-karya' })),
    tahan.length ? null : hint('Teks tidak memuat gambar. Berkas HTML bisa dibuka tanpa internet.')];
}

const CONTOH = {
  masalah: ['Websitenya jelek.', 'Pembeli harus mengirim tiga pesan sebelum tahu ongkos kirim.'],
  batasan: ['Waktunya mepet.', 'Dua minggu, tanpa mengganti sistem kasir yang ada.'],
  peran: ['Mengerjakan semuanya.', 'Perancang tampilan. Pemrograman dikerjakan orang lain.'],
  keputusan: ['Pakai warna biru.', 'Ongkos kirim ditaruh di halaman pertama, karena itu yang paling sering ditanyakan.'],
  pelajaran: ['Tidak ada kendala.', 'Pembeli lama masih memesan lewat obrolan. Kami belum mencoba cara lain.'],
};
const banding = (k) => h('details', { class: 'banding', id: `banding-${k}` }, h('summary', {}, 'Contoh lemah dan kuat'), h('p', {}, h('b', {}, 'Lemah: '), CONTOH[k][0]), h('p', {}, h('b', {}, 'Kuat: '), CONTOH[k][1]), hint('Contohnya karangan.'));

export function viewIsiKarya(s, [id]) {
  const r = id === 'baru' ? null : s.karya.get(id);
  if (id !== 'baru' && !r) return tidakAda('Studi kasus', '#/karya');
  const TEKS = ['judul', 'kerja', 'masalah', 'batasan', 'peran', 'sebelum', 'sesudah', 'tautan', 'pelajaran', 'klien', 'sebut', 'pengganti'];
  return halamanIsian({
    kunci: `karya:${id}`, judul: r ? 'Ubah studi kasus' : 'Studi kasus baru', rec: r,
    awal: () => ({
      ...Object.fromEntries(TEKS.map((k) => [k, r ? r[k] : ''])), saya: r ? r.saya.join('\n') : '', orang: r ? r.orang.join('\n') : '', keputusan: r ? r.keputusan.map((k) => ({ ...k })) : [],
      hasil: r ? r.hasil.map((x) => ({ ...x, sebelum: isianDesimal(x.sebelum), sesudah: isianDesimal(x.sesudah) })) : [],
    }),
    bangun: (d, gambar) => {
      const uraian = (k, label, ket, baris = '3') => [field(label, teks(`kr-${k}`, d, k, { rows: baris }), ket), CONTOH[k] ? banding(k) : null];
      return [
        hint('Hanya judul yang wajib untuk menyimpan. Bagian yang kosong tidak ikut tampil.'),
        field('Judul', teks('kr-judul', d, 'judul'), 'Apa yang dibuat, untuk siapa.'),
        radio('kr-kerja', 'Dikerjakan', d, 'kerja', Object.entries(KERJA), (v) => gambar(`kr-kerja-${v}`)),
        section('Klien', field('Nama klien (boleh kosong)', teks('kr-klien', d, 'klien'), 'Hanya untuk catatanmu. Baru tampil di ekspor kalau boleh disebut.'),
          radio('kr-sebut', 'Nama klien di ekspor', d, 'sebut', Object.entries(SEBUT), (v) => gambar(`kr-sebut-${v}`)),
          d.sebut === 'tidak' ? field('Sebutan pengganti', teks('kr-pengganti', d, 'pengganti'), 'Misalnya: toko roti di Bandung. Aplikasi akan mencari nama aslinya di semua isian dan menahan ekspor kalau ketemu.') : null),
        section('Cerita proyek',
          uraian('masalah', 'Masalah', 'Apa yang menyulitkan, dan siapa yang mengalaminya?'), uraian('batasan', 'Batasan', 'Waktu, biaya, alat, atau aturan yang membatasi?'), uraian('peran', 'Peran saya', 'Kamu sebagai apa di proyek ini?', '2'),
          field('Yang saya kerjakan', teks('kr-saya', d, 'saya', { rows: '4' }), `Satu baris satu pekerjaan, paling banyak ${MAKS.butir}.${d.kerja === 'tim' ? ' Wajib untuk karya tim.' : ''}`),
          field('Yang dikerjakan tim atau orang lain', teks('kr-orang', d, 'orang', { rows: '3' }), 'Satu baris satu pekerjaan.'),
          daftarIsian(d, 'keputusan', { judul: 'Keputusan penting', nama: 'Keputusan', maks: MAKS.keputusan, gambar, baru: () => ({ apa: '', alasan: '' }), bangunSatu: (x, i, a) => [field('Keputusannya', teks(`${a}-a`, x, 'apa', { rows: '2' })), field('Kenapa memilih itu', teks(`${a}-b`, x, 'alasan', { rows: '2' }))] }), banding('keputusan')),
        section('Sebelum dan sesudah', uraian('sebelum', 'Keadaan sebelum', 'Bagaimana cara kerjanya dulu?'), uraian('sesudah', 'Keadaan sesudah', 'Apa yang sekarang berbeda?'), hint('Gambar ditambahkan sesudah studi kasus ini disimpan.')),
        daftarIsian(d, 'hasil', {
          judul: 'Hasil yang diukur', nama: 'Hasil', maks: MAKS.hasil, gambar, baru: () => ({ nama: '', sebelum: '', sesudah: '', satuan: '', periode: '', sumber: '', milik: '' }),
          bangunSatu: (x, i, a) => [field('Yang diukur', teks(`${a}-a`, x, 'nama'), 'Misalnya: pesanan salah catat per minggu.'),
            h('div', { class: 'baris-isian' }, field('Nilai sebelum', teks(`${a}-sebelum`, x, 'sebelum', { inputmode: 'text' })), field('Nilai sesudah', teks(`${a}-sesudah`, x, 'sesudah', { inputmode: 'text' })), field('Satuan', teks(`${a}-satuan`, x, 'satuan'), 'Untuk persen tulis %')),
            field('Periode', teks(`${a}-periode`, x, 'periode'), 'Misalnya: 4 minggu sebelum dan sesudah.'), field('Sumber angkanya', teks(`${a}-sumber`, x, 'sumber')),
            d.kerja === 'tim' || x.milik === 'tim' ? field('Milik siapa', pilih(`${a}-milik`, x, 'milik', Object.entries(MILIK))) : null],
        }),
        hint('Selisih dan persennya dihitung aplikasi. Kosongkan nilai yang tidak kamu punya.'),
        section('Penutup', field('Tautan demo', teks('kr-tautan', d, 'tautan', { type: 'url', inputmode: 'url' }), 'Alamat lengkap yang diawali https:// atau http://'), uraian('pelajaran', 'Yang belum berhasil atau pelajaran', 'Apa yang akan kamu lakukan berbeda?')),
      ];
    },
    simpan: (d) => app.repo.simpanKarya(d), kabar: 'Studi kasus disimpan.', label: 'Simpan studi kasus', enter: false, pulang: (x) => `#/karya/${x}`, asal: r ? `#/karya/${id}` : '#/karya',
  });
}
