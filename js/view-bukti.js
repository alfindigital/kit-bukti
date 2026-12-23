// Perpustakaan bukti dan isiannya, serta dialog gambar yang dipakai bukti dan studi kasus.
import { h, button, link, hint, note, peringatan, actions, judul, section, kembali, field, teks, pilih, radio, waktu, tautanLuar, dialog, fill } from './ui.js';
import { app, draf, idBaru, dalamDialog, jelaskan } from './ctx.js';
import { halamanIsian, tombolHapus, tidakAda, konfirmasi } from './form.js';
import { menuKlaim } from './view-klaim.js';
import { keadaanTaut, kodeKlaim } from './hitung.js';
import { gambarDari } from './repo.js';
import { olahGambar, tampilGambar } from './gambar.js';
import { tulisHari } from './tanggal.js';
import { tulisBulat } from './angka.js';
import { JENIS_BUKTI, IZIN, MASA, PERLU_IZIN, IZIN_GAMBAR, SISI } from './skema.js';

const KLAIM_KOSONG = { kver: 0 };
const TAUT_KOSONG = { nilai: '' };
// Keadaan bukti sendiri, lepas dari klaim mana pun.
function ringkas(b, hari) {
  const x = keadaanTaut(KLAIM_KOSONG, TAUT_KOSONG, b, hari);
  const masa = x.masa === 'habis' ? h('span', { class: 'merah' }, `Kedaluwarsa, berlaku sampai ${tulisHari(b.sampai)}`) : x.masa === 'kosong' ? h('span', { class: 'merah' }, 'Masa berlaku belum diisi')
    : b.masa === 'tanpa' ? 'Tanpa batas tanggal' : `Berlaku sampai ${tulisHari(b.sampai)}`;
  return [masa, x.izin ? null : [', ', h('span', { class: 'merah' }, `izin ${PERLU_IZIN[b.jenis]} ${b.izin ? 'belum ada' : 'belum diisi'}`)]];
}

export function viewBukti(s) {
  const hari = app.repo.hariIni();
  const d = draf('cari-bukti', () => ({ kata: '' }));
  const semua = [...s.bukti.values()].sort((a, b) => a.judul.localeCompare(b.judul, 'id'));
  const pakai = new Map();
  for (const k of s.klaim.values()) for (const t of k.bukti) pakai.set(t.b, [...(pakai.get(t.b) || []), kodeKlaim(k)]);
  const isi = h('div', {});
  const gambar = () => {
    const kata = d.kata.trim().toLowerCase();
    const l = semua.filter((b) => !kata || `${b.judul} ${b.letak} ${b.tautan} ${b.catatan}`.toLowerCase().includes(kata));
    fill(isi, l.length ? h('ul', { class: 'daftar' }, l.map((b) => h('li', {}, h('div', {},
      h('a', { href: `#/bukti/${b.id}`, class: 'nama', id: `b-${b.id}` }, b.judul),
      h('small', {}, `${JENIS_BUKTI[b.jenis]}, ${tulisHari(b.tanggal)}. `, ringkas(b, hari), pakai.has(b.id) ? `. Dipakai ${pakai.get(b.id).join(', ')}` : '. Belum dipakai klaim'))))) : hint(semua.length ? 'Tidak ada bukti yang cocok.' : 'Belum ada bukti. Satu bukti bisa dipakai banyak klaim.'));
  };
  gambar();
  const cari = teks('cari', d, 'kata', { type: 'search', placeholder: 'Judul atau letak berkas' });
  cari.addEventListener('input', gambar);
  return [menuKlaim('bukti'), judul('Bukti', link('Tambah bukti', '#/bukti/baru', 'btn--primary', { id: 'tambah-bukti' })), semua.length ? h('div', { class: 'layar' }, field('Cari', cari)) : null, isi];
}

export function viewSatuBukti(s, [id]) {
  const b = s.bukti.get(id);
  if (!b) return tidakAda('Bukti', '#/bukti');
  const klaim = [...s.klaim.values()].filter((k) => k.bukti.some((t) => t.b === id));
  const [g] = gambarDari(s, 'bukti', id);
  return [
    kembali('daftar bukti', '#/bukti'), judul(b.judul),
    h('dl', { class: 'rinci' }, [['Jenis', JENIS_BUKTI[b.jenis]], ['Tautan', b.tautan ? tautanLuar(b.tautan) : ''], ['Letak berkas', b.letak], ['Tanggal bukti', tulisHari(b.tanggal)], ['Masa berlaku', h('span', {}, ringkas(b, app.repo.hariIni()))],
      ['Izin pakai', b.izin ? IZIN[b.izin] : ''], ['Catatan', b.catatan]].filter(([, v]) => v).map(([l, v]) => h('div', {}, h('dt', {}, l), h('dd', {}, v)))),
    actions(link('Ubah bukti', `#/bukti/${id}/ubah`, '', { id: 'ubah' }), klaim.length ? null : tombolHapus('bukti', b, 'bukti ini', '#/bukti')),
    section('Gambar', g ? [h('figure', {}, tampilGambar(g, `Gambar bukti: ${b.judul}`), h('figcaption', {}, `${g.nama ? `${g.nama}, ` : ''}${g.w} x ${g.h}, ${tulisBulat(Math.ceil(g.ukuran / 1000))} KB`)),
      actions(button('Ganti gambar', () => formGambar('bukti', id, null, true), '', { id: 'ganti-gambar' }), button('Hapus gambar', () => hapusGambar(g), 'btn--bahaya', { id: 'hapus-gambar' })),
      klaim.length ? hint('Mengganti atau menghapus gambar membuat pemeriksaan bukti ini perlu diulang.') : null]
      : [hint('Boleh kosong. Berguna kalau buktinya berupa foto atau tangkapan layar.'), actions(button('Pasang gambar', () => formGambar('bukti', id), '', { id: 'pasang-gambar' }))]),
    section('Dipakai klaim', klaim.length ? h('ul', { class: 'daftar' }, klaim.map((k) => h('li', {}, h('a', { class: 'nama', href: `#/klaim/${k.id}`, id: `k-${k.id}` }, `${kodeKlaim(k)}: ${k.kalimat}`)))) : hint('Belum dipakai klaim mana pun.'), klaim.length ? hint('Lepas dulu dari semua klaim kalau mau menghapusnya.') : null),
  ];
}

// #/bukti/baru, #/bukti/baru/<klaim>, #/bukti/<id>/ubah
export function viewIsiBukti(s, [id, klaim]) {
  const b = id === 'baru' ? null : s.bukti.get(id);
  if (id !== 'baru' && !b) return tidakAda('Bukti', '#/bukti');
  const k = !b && klaim ? s.klaim.get(klaim) : null;
  const dipakai = b && [...s.klaim.values()].some((x) => x.bukti.some((t) => t.b === id && t.nilai));
  return halamanIsian({
    kunci: `bukti:${id}:${k ? klaim : ''}`, judul: b ? 'Ubah bukti' : 'Bukti baru', rec: b,
    awal: () => Object.fromEntries(['judul', 'jenis', 'tautan', 'letak', 'tanggal', 'masa', 'sampai', 'izin', 'catatan'].map((x) => [x, b ? b[x] : ''])),
    bangun: (d, gambar) => [
      k ? note(`Bukti ini langsung ditautkan ke ${kodeKlaim(k)}: "${k.kalimat}"`) : null,
      dipakai ? note('Mengubah judul, sumber, tanggal, atau masa berlaku membuat pemeriksaan bukti ini di semua klaim perlu diulang.') : null,
      field('Judul bukti', teks('bk-judul', d, 'judul'), 'Misalnya: Uji cuci 30 kali, Maret.'),
      field('Jenis', pilih('bk-jenis', d, 'jenis', Object.entries(JENIS_BUKTI), () => gambar('bk-jenis'))),
      Object.hasOwn(PERLU_IZIN, d.jenis) ? radio('bk-izin', `Izin pakai ${PERLU_IZIN[d.jenis]}`, d, 'izin', Object.entries(IZIN), null, d.jenis === 'testimoni' ? 'Izin dari orang yang memberi testimoni.' : 'Izin dari orang yang ada di foto atau pemilik tangkapan layarnya.') : null,
      h('fieldset', { class: 'berulang' }, h('legend', {}, 'Sumber (isi paling sedikit satu)'),
        field('Tautan', teks('bk-tautan', d, 'tautan', { type: 'url', inputmode: 'url' }), 'Alamat lengkap yang diawali https:// atau http://'),
        field('Atau di mana berkasnya disimpan', teks('bk-letak', d, 'letak'), 'Misalnya: map biru di rak kantor, atau folder Uji di laptop.')),
      field('Tanggal bukti', waktu('bk-tanggal', d, 'tanggal', { max: app.repo.hariIni() })),
      radio('bk-masa', 'Masa berlaku bukti', d, 'masa', Object.entries(MASA), (v) => gambar(`bk-masa-${v}`), 'Boleh dipilih nanti. Selama kosong, klaimnya belum lengkap.'),
      d.masa === 'tanggal' ? field('Berlaku sampai', waktu('bk-sampai', d, 'sampai'), 'Masih berlaku pada tanggal itu, habis besoknya.') : null,
      field('Catatan (boleh kosong)', teks('bk-catatan', d, 'catatan', { rows: '2' }))],
    simpan: (d) => app.repo.simpanBukti(d, k ? klaim : undefined), kabar: k ? 'Bukti disimpan dan ditautkan. Sekarang jawab apakah buktinya mendukung kalimat ini.' : 'Bukti disimpan.', label: 'Simpan bukti',
    pulang: (hasil) => (k ? `#/klaim/${klaim}` : `#/bukti/${hasil}`), asal: k ? `#/klaim/${klaim}` : b ? `#/bukti/${id}` : '#/bukti',
  });
}

export const hapusGambar = (g) => konfirmasi('Hapus gambar?', 'Gambar yang dihapus tidak bisa dikembalikan dari sini. Berkas aslimu tidak disentuh.', 'Hapus gambar', () => app.repo.hapusGambar(g.id, g.v), 'Gambar dihapus.');

// Dialog gambar. Untuk studi kasus: keterangan, sisi, dan izin. g: gambar yang diubah.
export function formGambar(untuk, induk, g = null, ganti = false) {
  const d = { id: g?.id || idBaru(), ket: g?.ket || '', izin: g?.izin || '', sisi: g?.sisi || '', nama: g?.nama || '' };
  const karya = untuk === 'karya';
  let isi = null;
  let kerja = null;
  const lihat = h('div', { role: 'status' });
  const berkas = h('input', { type: 'file', id: 'gb-berkas', accept: 'image/jpeg,image/png,image/webp' });
  const nama = teks('gb-nama', d, 'nama');
  berkas.addEventListener('change', () => {
    const f = berkas.files?.[0];
    isi = null;
    if (!f) { fill(lihat); return; }
    fill(lihat, note('Sedang memperkecil gambar...'));
    const ini = (kerja = olahGambar(f).then((x) => {
      if (kerja !== ini) return;
      isi = x;
      d.nama = [...f.name].slice(0, 150).join('');
      nama.value = d.nama;
      const url = URL.createObjectURL(new Blob([x.data], { type: 'image/jpeg' }));
      const img = h('img', { src: url, alt: 'Pratinjau gambar yang dipilih', class: 'foto foto--kecil' });
      img.addEventListener('load', () => URL.revokeObjectURL(url));
      fill(lihat, img, hint(`Siap disimpan: ${x.w} x ${x.h}, ${tulisBulat(Math.ceil(x.data.length / 1000))} KB. Data lokasi di berkas aslinya tidak ikut.`));
    }).catch((err) => { if (kerja === ini) { berkas.value = ''; fill(lihat, peringatan(jelaskan(err))); } }));
  });
  dialog(g ? 'Ubah keterangan gambar' : ganti ? 'Ganti gambar' : 'Pasang gambar', h('div', {},
    g ? null : [field('Berkas gambar', berkas, 'JPEG, PNG, atau WebP. Diperkecil sampai paling besar 1600 piksel dan 500 KB.'), lihat],
    karya ? [radio('gb-sisi', 'Gambar ini', d, 'sisi', Object.entries(SISI)), field('Keterangan', teks('gb-ket', d, 'ket'), 'Ikut tampil di ekspor dan dibaca pembaca layar.'),
      radio('gb-izin', 'Izin memakai gambar ini', d, 'izin', Object.entries(IZIN_GAMBAR), null, 'Hanya yang sudah ada izin yang ikut ekspor bergambar.')] : null,
    field('Nama berkas (boleh diubah)', nama)),
  [['Simpan gambar', async () => {
    await kerja;
    await dalamDialog(async () => { await app.repo.simpanGambar({ ...d, untuk, induk, v: g?.v }, isi); }, 'Gambar disimpan.');
  }]]);
}
