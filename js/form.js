// Halaman isian dengan draf per tab. Isian tidak hilang karena pindah menu, dan tidak menimpa data yang lebih baru.
import { h, fill, button, link, hint, peringatan, actions, judul as judulHalaman, field, dialog, pilih } from './ui.js';
import { app, draf, buangDraf, simpanIsian, idBaru, jelaskan, gantiKe, hooks, dalamDialog } from './ctx.js';
import { kodeKlaim } from './hitung.js';
import { tulisHari } from './tanggal.js';

const potong = (t, n) => { const a = [...t]; return a.length > n ? `${a.slice(0, n).join('')}...` : t; };

// rec: catatan yang diubah (null = baru). pulang(hasil): alamat sesudah simpan. asal: alamat kalau batal.
export function halamanIsian({ kunci, judul, rec, awal, bangun, simpan, pulang, asal, label = 'Simpan', kabar = 'Tersimpan.', enter = true }) {
  const nama = `form:${kunci}`;
  const baru = () => { const nilai = awal(); return { ...nilai, id: rec?.id || idBaru(), v: rec ? rec.v : null, mula: JSON.stringify(nilai) }; };
  let d = draf(nama, baru);
  const tersentuh = () => { const { id, v, mula, ...nilai } = d; return JSON.stringify(nilai) !== mula; };
  // isian yang belum disentuh selalu mengambil data terbaru
  const dikembalikan = tersentuh();
  if (!dikembalikan) { buangDraf(nama); d = draf(nama, baru); }
  simpanIsian();
  const basi = rec && d.v !== rec.v;
  const wadah = h('div', {});
  const pesan = h('p', { class: 'problem', role: 'alert', id: 'pesan-isian', hidden: true });
  const gambar = (fokus) => {
    const f = fokus || document.activeElement?.id;
    fill(wadah, bangun(d, gambar));
    simpanIsian();
    if (f) document.getElementById(f)?.focus({ preventScroll: !fokus });
  };
  gambar();
  const buang = () => { buangDraf(nama); return hooks.render(); };
  let sibuk = false;
  const kirim = async () => {
    if (sibuk) return;
    sibuk = true;
    pesan.hidden = true;
    try {
      const tgl = [...form.querySelectorAll('input[type=date]')].find((x) => x.validity.badInput);
      if (tgl) { tgl.focus(); throw new Error(`${tgl.labels?.[0]?.textContent || 'Tanggal'} belum lengkap.`); }
      let hasil;
      try { hasil = await simpan({ ...d, v: d.v ?? undefined }); } catch (err) {
        // tab digandakan: formulir ini diberi tanda baru, jadi Simpan berikutnya jadi catatan sendiri
        if (err.kembar) { d.id = idBaru(); simpanIsian(); }
        throw new Error(jelaskan(err));
      }
      buangDraf(nama);
      hooks.kabar(kabar);
      await gantiKe(pulang(hasil));
    } catch (err) {
      pesan.textContent = err.message;
      pesan.hidden = false;
      pesan.scrollIntoView({ block: 'center' });
    }
    sibuk = false;
  };
  const batal = () => {
    const keluar = async () => { buangDraf(nama); await gantiKe(asal); };
    if (!tersentuh()) keluar();
    else dialog('Buang isian ini?', h('p', {}, 'Isian yang belum disimpan di halaman ini akan hilang.'), [['Buang isian', keluar, 'btn--bahaya']], 'Lanjut mengisi');
  };
  const form = h('form', { novalidate: true, class: 'isian', onsubmit: (e) => { e.preventDefault(); kirim(); } },
    app.contoh ? peringatan('Ini data contoh. Isian di sini DIBUANG saat keluar dari contoh.') : null,
    basi ? h('div', { class: 'problem' }, h('p', {}, 'Data ini berubah sejak kamu mulai mengisi (mungkin di tab lain). Isianmu masih ada, tetapi tidak akan menimpa.'),
      actions(button('Buang isianku, ambil data terbaru', buang, '', { id: 'ambil-baru' })))
      : dikembalikan ? hint('Isian yang belum disimpan tadi dikembalikan.') : null,
    wadah, pesan,
    actions(h('button', { type: enter ? 'submit' : 'button', class: 'btn btn--primary', id: 'simpan', onclick: enter ? null : kirim }, label), button('Batal', batal, '', { id: 'batal' })));
  return [judulHalaman(judul), form];
}

// Daftar isian berulang: tambah dan hapus baris. bangunSatu(x, i, awalan) menggambar satu baris.
export function daftarIsian(d, kunci, { judul, nama, maks, baru, bangunSatu, gambar, tambah }) {
  const l = d[kunci];
  return h('fieldset', { class: 'berulang' }, h('legend', {}, judul),
    l.map((x, i) => h('div', { class: 'satu', role: 'group', 'aria-label': `${nama} ${i + 1}` },
      h('div', { class: 'satu-kepala' }, h('b', {}, `${nama} ${i + 1}`),
        button('Hapus', () => { l.splice(i, 1); gambar(`tambah-${kunci}`); }, 'btn--small', { id: `hapus-${kunci}-${i}`, 'aria-label': `Hapus ${nama.toLowerCase()} ${i + 1}` })),
      bangunSatu(x, i, `${kunci}-${i}`))),
    l.length < maks ? button(tambah || `Tambah ${nama.toLowerCase()}`, () => { l.push(baru()); gambar(`${kunci}-${l.length - 1}-a`); }, '', { id: `tambah-${kunci}` })
      : hint(`Paling banyak ${maks}.`, h('span', { id: `tambah-${kunci}`, tabindex: '-1' })));
}

// Klaim yang diarsipkan tidak ditawarkan, kecuali yang memang sudah terpasang di isian ini.
export const pilihanKlaim = (s, peta, saring = () => true, terpasang = '') => [...s.klaim.values()].filter((k) => k.id === terpasang || (!k.arsip && saring(k))).sort((a, b) => a.kode - b.kode)
  .map((k) => [k.id, `${kodeKlaim(k)}${k.arsip ? ' (diarsipkan)' : peta.get(k.id).lengkap ? '' : ' (belum lengkap)'}: ${potong(k.kalimat, 80)}`]);

// Kumpulan klaim: pilih satu, tekan Tambahkan. Yang sudah masuk tampil lengkap dengan alasannya.
export function pilihBanyakKlaim(s, peta, d, kunci, { label, maks, gambar, saring, ket }) {
  const ids = d[kunci];
  const opsi = pilihanKlaim(s, peta, (k) => !ids.includes(k.id) && (!saring || saring(k)));
  const isi = ids.map((id) => {
    const k = s.klaim.get(id);
    return h('li', {}, h('span', {}, k ? [h('b', {}, `${kodeKlaim(k)} `), k.kalimat, k.syarat ? h('small', {}, `Syarat: ${k.syarat}`) : null, peta.get(id).lengkap ? (peta.get(id).habis ? h('small', {}, `Lengkap sampai ${tulisHari(peta.get(id).habis)}`) : null) : h('small', { class: 'merah' }, peta.get(id).alasan.map((a) => a.teks).join(', '))] : 'Klaim ini sudah tidak ada'),
      button('Lepas', () => { ids.splice(ids.indexOf(id), 1); gambar(`${kunci}-pilih`); }, 'btn--small', { id: `lepas-${id}`, 'aria-label': `Lepas ${k ? kodeKlaim(k) : 'klaim'}` }));
  });
  return h('fieldset', { class: 'berulang' }, h('legend', {}, label), ket ? hint(ket) : null,
    ids.length ? h('ul', { class: 'daftar' }, isi) : hint('Belum ada klaim yang dipilih.'),
    ids.length >= maks ? hint(`Paling banyak ${maks} klaim.`) : opsi.length || d.pilihan ? h('div', { class: 'baris-tambah' },
      field('Pilih klaim', pilih(`${kunci}-pilih`, d, 'pilihan', opsi)),
      button('Tambahkan', () => { if (!d.pilihan) { document.getElementById(`${kunci}-pilih`).focus(); return; } ids.push(d.pilihan); d.pilihan = ''; gambar(`${kunci}-pilih`); }, '', { id: `${kunci}-tambah` }))
      : hint(s.klaim.size ? 'Tidak ada klaim lain yang bisa dipilih.' : 'Belum ada klaim. Tambah dulu di menu Klaim.', h('span', { id: `${kunci}-pilih`, tabindex: '-1' })));
}

export function konfirmasi(judul, pesan, tombol, fn, kabar, kelas = 'btn--bahaya') {
  dialog(judul, h('p', {}, pesan), [[tombol, () => dalamDialog(fn, kabar), kelas]]);
}
// Hapus dengan konfirmasi, lalu tawarkan Urungkan.
export const tombolHapus = (store, r, sebutan, pulang, label = 'Hapus') => button(label, () => konfirmasi(`Hapus ${sebutan}?`, 'Bisa diurungkan selama kamu belum menghapus yang lain atau menutup halaman ini.', 'Hapus', async () => {
  const x = await app.repo.hapus(store, r.id, r.v);
  hooks.urung(`${sebutan[0].toUpperCase()}${sebutan.slice(1)} dihapus.`, () => app.repo.urungkan(x));
  history.replaceState(null, '', pulang);
}), 'btn--bahaya', { id: 'hapus' });
export const tidakAda = (apa, href) => [judulHalaman(`${apa} tidak ada`), h('p', {}, 'Mungkin sudah dihapus.'), link('Kembali ke daftar', href, 'btn--primary')];
