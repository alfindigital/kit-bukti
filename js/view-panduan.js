// Panduan promosi untuk mitra: tiap terbitan dibekukan.
import { h, fill, button, link, hint, note, actions, judul, kembali, daftarAlasan, field, teks, salin, radio, peringatan } from './ui.js';
import { app, aksi, hooks } from './ctx.js';
import { halamanIsian, tombolHapus, tidakAda, daftarIsian, pilihBanyakKlaim } from './form.js';
import { menuMateri } from './view-materi.js';
import { petaKeadaan, layak, perluTerbitanBaru, pencariKalimat, kalimatTerlarang, contohPerluDibaca, panduanTerbaru } from './hitung.js';
import { dokPanduan, dokPanduanKini } from './dokumen.js';
import { kePolos } from './dok.js';
import { dokDom, cetakDok } from './dok-dom.js';
import { tulisHari } from './tanggal.js';
import { MAKS } from './skema.js';

const terbaru = (s) => [...s.panduan.values()].sort((a, b) => b.nomor - a.nomor);
export function viewPanduan(s) {
  const peta = petaKeadaan(s, app.repo.hariIni());
  const l = terbaru(s);
  return [menuMateri('panduan'), judul('Panduan promosi mitra', link('Buat terbitan baru', '#/panduan/baru', 'btn--primary', { id: 'tambah-panduan' })),
    l.length ? h('ul', { class: 'daftar' }, l.map((p) => { const a = perluTerbitanBaru(s, peta, p); return h('li', {}, h('div', {}, h('a', { href: `#/panduan/${p.id}`, class: 'nama', id: `p-${p.id}` }, `Terbitan ${p.nomor}`), h('small', {}, `${tulisHari(p.tanggal)}, ${p.boleh.length} kalimat boleh dipakai`), a.length ? [h('small', { class: 'merah' }, 'Perlu terbitan baru:'), daftarAlasan(a)] : null)); }))
      : hint('Belum ada terbitan. Panduan berisi kalimat yang boleh dan jangan dipakai mitra. Sesudah terbit, isinya tidak berubah lagi.')];
}

export function viewSatuPanduan(s, [id]) {
  const p = s.panduan.get(id);
  if (!p) return tidakAda('Terbitan', '#/panduan');
  const peta = petaKeadaan(s, app.repo.hariIni());
  const perlu = perluTerbitanBaru(s, peta, p);
  const salinKini = () => aksi(async () => {
    const kini = await app.repo.muat();
    const x = kini.panduan.get(id);
    const hari = app.repo.hariIni();
    if (x && await salin(kePolos(dokPanduanKini(kini, petaKeadaan(kini, hari), x, hari, app.contoh)))) hooks.kabar('Panduan disalin.');
  });
  return [kembali('daftar terbitan', '#/panduan'), judul(`Terbitan ${p.nomor}`),
    perlu.length ? h('section', { class: 'block keadaan keadaan--kurang' }, h('h2', {}, 'Perlu terbitan baru'), h('p', {}, 'Isi terbitan ini tetap. Klaim di dalamnya sudah berbeda dari catatanmu sekarang:'), daftarAlasan(perlu), h('p', {}, 'Kalau disalin atau dicetak, peringatan ini ikut di bagian atas.')) : null,
    dokDom(perlu.length ? dokPanduanKini(s, peta, p, app.repo.hariIni(), app.contoh) : dokPanduan(p, app.contoh)),
    actions(button('Salin teks', salinKini, 'btn--primary', { id: 'salin' }), button('Cetak', () => aksi(async () => { await hooks.render(); await cetakDok(); }), '', { id: 'cetak-panduan' }), tombolHapus('panduan', p, `terbitan ${p.nomor}`, '#/panduan'))];
}

export function viewIsiPanduan(s) {
  const peta = petaKeadaan(s, app.repo.hariIni());
  const lama = panduanTerbaru(s);
  const isiKini = (d) => d.boleh.map((id) => s.klaim.get(id)).filter(Boolean).map((k) => ({ klaim: k.id, kalimat: k.kalimat, syarat: k.syarat }));
  // contoh lama yang memuat kalimat gugur disebut sejak awal, bukan baru saat menerbitkan
  const terlarang = (d) => kalimatTerlarang(d, pencariKalimat(s, peta, d.jangan.map((x) => x.kalimat)));
  const salinan = (l) => (l || []).map((x) => ({ ...x }));
  // Dua bagian ini dihitung ulang setiap kali isian berubah, tanpa menggambar ulang kotak yang sedang diketik.
  const tanda = (d) => JSON.stringify(isiKini(d));
  const bagianHidup = (d) => {
    const awas = h('div', { role: 'status' }), baca = h('div', {});
    let dulu = null;
    const segar = () => {
      // jawaban "sudah" hanya berlaku untuk daftar kalimat yang dilihat saat menjawab
      if (d.baca && d.bacaUntuk !== tanda(d)) d.baca = '';
      const t = terlarang(d), perlu = contohPerluDibaca(lama, isiKini(d), d);
      const kini = JSON.stringify([t, perlu]);
      if (kini === dulu) return;
      dulu = kini;
      fill(awas, t.length ? peringatan(`Perlu diganti sebelum terbit: ${t.join('; ')}.`) : null);
      fill(baca, perlu ? [radio('pd-baca', 'Contoh unggahan dan koreksi masih cocok dengan daftar kalimat sekarang?', d, 'baca', [['ya', 'Sudah kubaca ulang'], ['belum', 'Belum']], () => { d.bacaUntuk = tanda(d); }), hint(`Daftarnya berbeda dari terbitan ${lama.nomor}. Aplikasi hanya mengenali kalimat klaim yang persis sama. Janji yang ditulis dengan kata lain harus kamu lihat sendiri.`)] : null);
    };
    segar();
    return { awas, baca, segar };
  };
  return halamanIsian({
    kunci: 'panduan:baru', judul: 'Terbitan baru', rec: null,
    awal: () => ({ boleh: lama ? lama.boleh.map((b) => b.klaim).filter((k) => layak(s, peta, k)) : [], jangan: salinan(lama?.jangan), terbuka: lama?.terbuka || '', contoh: lama?.contoh || '', koreksi: salinan(lama?.koreksi), alur: salinan(lama?.alur), pilihan: '', baca: '', bacaUntuk: '' }),
    bangun: (d, gambar) => {
      const hidup = bagianHidup(d);
      return h('div', { oninput: hidup.segar }, [
      lama ? note(`Diisi dari terbitan ${lama.nomor}. Klaim yang sekarang belum lengkap tidak ikut di daftar, tetapi contoh unggahan dan koreksinya masih teks lama.`) : null,
      hidup.awas,
      hint('Isian ini hanya tersimpan sementara di tab ini sampai kamu menerbitkannya.'),
      pilihBanyakKlaim(s, peta, d, 'boleh', { label: 'Kalimat yang boleh dipakai', maks: MAKS.boleh, gambar, saring: (k) => peta.get(k.id).lengkap, ket: 'Hanya klaim yang lengkap menurut catatanmu yang bisa dipilih.' }),
      field('Keterbukaan hubungan (wajib)', teks('pd-terbuka', d, 'terbuka', { rows: '2' }), 'Kalimat yang harus ada di setiap unggahan mitra. Contoh: "Aku dapat komisi kalau kamu beli lewat tautanku."'),
      daftarIsian(d, 'jangan', { judul: 'Kalimat yang jangan dipakai', nama: 'Kalimat', maks: MAKS.jangan, gambar, baru: () => ({ kalimat: '', alasan: '' }), tambah: 'Tambah kalimat yang jangan dipakai',
        bangunSatu: (x, i, a) => [field('Kalimatnya', teks(`${a}-a`, x, 'kalimat', { rows: '2' })), field('Alasannya', teks(`${a}-b`, x, 'alasan'))] }),
      field('Contoh unggahan (boleh kosong)', teks('pd-contoh', d, 'contoh', { rows: '5' })),
      daftarIsian(d, 'koreksi', { judul: 'Contoh koreksi', nama: 'Koreksi', maks: MAKS.koreksi, gambar, baru: () => ({ sebelum: '', sesudah: '' }), tambah: 'Tambah contoh koreksi',
        bangunSatu: (x, i, a) => [field('Sebelum', teks(`${a}-a`, x, 'sebelum', { rows: '2' })), field('Sesudah', teks(`${a}-b`, x, 'sesudah', { rows: '2' }))] }),
      daftarIsian(d, 'alur', { judul: 'Alur persetujuan', nama: 'Langkah', maks: MAKS.alur, gambar, baru: () => ({ langkah: '', siapa: '', lama: '' }), tambah: 'Tambah langkah',
        bangunSatu: (x, i, a) => [field('Yang dilakukan', teks(`${a}-a`, x, 'langkah')), h('div', { class: 'baris-isian' }, field('Siapa', teks(`${a}-b`, x, 'siapa')), field('Berapa lama', teks(`${a}-c`, x, 'lama')))] }),
      hidup.baca,
      note('Sesudah diterbitkan, isinya tidak bisa diubah. Untuk memperbaiki, buat terbitan berikutnya.')]);
    },
    // versi kalimat diambil dari data yang sedang tampil di halaman ini
    simpan: (d) => app.repo.terbitkan({ ...d, boleh: d.boleh.map((id) => ({ id, kver: s.klaim.get(id)?.kver })) }),
    kabar: 'Panduan diterbitkan.', label: 'Terbitkan', enter: false, pulang: (x) => `#/panduan/${x}`, asal: '#/panduan',
  });
}
