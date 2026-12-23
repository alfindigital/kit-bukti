// Iklan dan halaman: daftar, satu materi, dan isiannya.
import { h, link, hint, note, peringatan, actions, judul, section, subMenu, kembali, daftarAlasan, stabilo, field, teks, pilih, radio, waktu, tautanLuar } from './ui.js';
import { app } from './ctx.js';
import { halamanIsian, tombolHapus, tidakAda, pilihBanyakKlaim, pilihanKlaim } from './form.js';
import { petaKeadaan, halanganMateri, tayang, kodeKlaim, terpengaruh } from './hitung.js';
import { daftarTerpengaruh } from './view-klaim.js';
import { tulisHari } from './tanggal.js';
import { SAMA, MAKS } from './skema.js';

export const menuMateri = (aktif) => subMenu('Bagian materi', aktif, [['Iklan', '#/materi', 'materi'], ['Naskah', '#/naskah', 'naskah'], ['Pesaing', '#/pesaing', 'pesaing'], ['Panduan', '#/panduan', 'panduan']]);
export const barisHalangan = (l) => l.map((x) => `${x.kode}: ${x.alasan.join(', ')}`);
const masaTayang = (m, hari) => { const t = tayang(m, hari); return `${t[0].toUpperCase()}${t.slice(1)}${m.mulai ? `, ${tulisHari(m.mulai)}${m.selesai ? ` sampai ${tulisHari(m.selesai)}` : ' tanpa tanggal selesai'}` : ''}`; };
const janjiSama = (m) => (!m.janji && !m.judulHal ? '' : m.sama === '' ? 'Janji iklan dan judul halaman belum dilihat sama tidaknya' : m.sama === 'beda' ? 'Janji iklan dan judul halaman berbeda' : '');
const URUT = { 'sedang tayang': 0, 'akan tayang': 1, 'belum dijadwalkan': 2, selesai: 3 };

export function viewMateri(s) {
  const hari = app.repo.hariIni();
  const peta = petaKeadaan(s, hari);
  const l = [...s.materi.values()].map((m) => ({ m, halangan: halanganMateri(s, peta, m) }))
    .sort((a, b) => URUT[tayang(a.m, hari)] - URUT[tayang(b.m, hari)] || b.halangan.length - a.halangan.length || a.m.nama.localeCompare(b.m.nama, 'id'));
  const kena = terpengaruh(s, peta, hari);
  const sisa = l.filter((x) => !kena.some((k) => k.m.id === x.m.id));
  return [menuMateri('materi'), judul('Iklan dan halaman', link('Tambah iklan atau halaman', '#/materi/baru', 'btn--primary', { id: 'tambah-materi' })),
    kena.length ? section(`Sedang tayang, klaimnya belum lengkap (${kena.length})`, h('div', { class: 'gawat' }, daftarTerpengaruh(kena))) : null,
    sisa.length ? h('ul', { class: 'daftar' }, sisa.map(({ m, halangan }) => h('li', {}, h('div', {},
      h('a', { href: `#/materi/${m.id}`, class: 'nama', id: `m-${m.id}` }, m.nama),
      h('small', {}, `${masaTayang(m, hari)}${m.tempat ? `. ${m.tempat}` : ''}`),
      halangan.length || janjiSama(m) ? daftarAlasan([...barisHalangan(halangan), janjiSama(m)].filter(Boolean)) : null))))
      : l.length ? null : hint('Belum ada. Catat iklan atau halaman jualanmu, lalu pilih klaim yang dipakai di dalamnya.')];
}

export function viewSatuMateri(s, [id]) {
  const m = s.materi.get(id);
  if (!m) return tidakAda('Materi', '#/materi');
  const hari = app.repo.hariIni();
  const peta = petaKeadaan(s, hari);
  const halangan = halanganMateri(s, peta, m);
  const klaim = (k) => { const x = s.klaim.get(k); return x ? h('a', { href: `#/klaim/${k}`, class: 'kalimat' }, h('b', {}, `${kodeKlaim(x)} `), stabilo(x.kalimat)) : 'Klaim tidak ditemukan'; };
  const syarat = (k) => { const x = s.klaim.get(k); return x?.syarat ? h('small', {}, `Syarat yang harus ikut ditulis: ${x.syarat}`) : null; };
  return [
    kembali('iklan dan halaman', '#/materi'), judul(m.nama),
    h('p', {}, `${masaTayang(m, hari)}.${m.tempat ? ` ${m.tempat}.` : ''}`), m.tautan ? h('p', {}, tautanLuar(m.tautan)) : null,
    halangan.length ? h('section', { class: 'block keadaan keadaan--kurang' }, h('h2', {}, `Klaimnya belum lengkap, per ${tulisHari(hari)}`), daftarAlasan(barisHalangan(halangan)))
      : m.klaim.length || m.alt.some((a) => a.klaim) ? h('section', { class: 'block keadaan' }, h('h2', {}, `Semua klaimnya lengkap menurut catatanmu, per ${tulisHari(hari)}`))
        : note('Belum menaut klaim, jadi tidak ada yang bisa diperiksa. Kalau materinya memuat janji, tautkan klaimnya.'),
    m.pembuka ? section('Kalimat pembuka', h('p', {}, m.pembuka)) : null,
    m.klaim.length ? section('Klaim yang dipakai', h('ul', { class: 'daftar' }, m.klaim.map((k) => h('li', {}, h('div', {}, klaim(k), syarat(k)))))) : null,
    m.janji || m.judulHal ? section('Janji iklan dan halaman tujuan', h('dl', { class: 'rinci' }, [['Janji di iklan', m.janji || 'belum diisi'], ['Judul di halaman tujuan', m.judulHal || 'belum diisi'], ['Janjinya sama?', m.sama ? SAMA[m.sama] : 'Belum dilihat']].map(([a, b]) => h('div', {}, h('dt', {}, a), h('dd', {}, b)))),
      m.sama === 'beda' ? peringatan('Kamu menjawab janjinya beda. Samakan salah satunya, lalu jawab lagi.') : null) : null,
    m.alt.some((a) => a.teks) ? section('Alternatif pembuka', h('ul', { class: 'daftar' }, m.alt.filter((a) => a.teks).map((a) => h('li', {}, h('div', {}, h('p', {}, a.teks), klaim(a.klaim), syarat(a.klaim)))))) : null,
    actions(link('Ubah', `#/materi/${id}/ubah`, '', { id: 'ubah' }), tombolHapus('materi', m, 'materi ini', '#/materi')),
  ];
}

export function viewIsiMateri(s, [id]) {
  const m = id === 'baru' ? null : s.materi.get(id);
  if (id !== 'baru' && !m) return tidakAda('Materi', '#/materi');
  const peta = petaKeadaan(s, app.repo.hariIni());
  return halamanIsian({
    kunci: `materi:${id}`, judul: m ? 'Ubah iklan atau halaman' : 'Iklan atau halaman baru', rec: m,
    awal: () => ({
      ...Object.fromEntries(['nama', 'tempat', 'tautan', 'mulai', 'selesai', 'pembuka', 'janji', 'judulHal', 'sama'].map((k) => [k, m ? m[k] : ''])),
      lihatJanji: m?.janji || '', lihatJudul: m?.judulHal || '', klaim: m ? [...m.klaim] : [], alt: m ? m.alt.map((a) => ({ ...a })) : [{ teks: '', klaim: '' }, { teks: '', klaim: '' }], pilihan: '',
    }),
    bangun: (d, gambar) => {
      // Teks diubah sesudah dijawab: jawabannya kembali ke belum dilihat.
      const gugur = () => {
        if (!d.sama || (d.janji === d.lihatJanji && d.judulHal === d.lihatJudul)) return;
        d.sama = '';
        document.getElementById('mt-sama-kosong').checked = true;
      };
      const janji = teks('mt-janji', d, 'janji', { rows: '2' });
      const hal = teks('mt-judul', d, 'judulHal', { rows: '2' });
      for (const el of [janji, hal]) el.addEventListener('input', gugur);
      return [
        field('Nama', teks('mt-nama', d, 'nama'), 'Misalnya: Iklan tas kanvas akhir bulan.'),
        field('Tempat tayang (boleh kosong)', teks('mt-tempat', d, 'tempat'), 'Misalnya: Instagram, etalase marketplace, spanduk.'),
        field('Tautan (boleh kosong)', teks('mt-tautan', d, 'tautan', { type: 'url', inputmode: 'url' }), 'Alamat lengkap yang diawali https:// atau http://'),
        h('div', { class: 'baris-isian' }, field('Mulai tayang', waktu('mt-mulai', d, 'mulai')), field('Selesai tayang', waktu('mt-selesai', d, 'selesai'))),
        hint('Kosongkan tanggal mulai kalau belum dijadwalkan. Kosongkan tanggal selesai kalau tayang terus.'),
        field('Kalimat pembuka (boleh kosong)', teks('mt-pembuka', d, 'pembuka', { rows: '2' })),
        pilihBanyakKlaim(s, peta, d, 'klaim', { label: 'Klaim yang dipakai', maks: MAKS.klaimMateri, gambar }),
        h('fieldset', { class: 'berulang' }, h('legend', {}, 'Kalau iklannya mengarah ke halaman jualan'), hint('Kosongkan kalau tidak.'),
          field('Janji di iklan', janji), field('Judul di halaman tujuan', hal),
          radio('mt-sama', 'Janjinya sama?', d, 'sama', [['', 'Belum dilihat'], ...Object.entries(SAMA)], () => { d.lihatJanji = d.janji; d.lihatJudul = d.judulHal; }, 'Kamu yang menjawab. Mengubah salah satu teksnya mengembalikan jawaban ke belum dilihat.')),
        h('fieldset', { class: 'berulang' }, h('legend', {}, 'Dua alternatif pembuka (boleh kosong)'),
          d.alt.map((a, i) => h('div', { class: 'satu' }, field(`Alternatif ${i + 1}`, teks(`mt-alt-${i}`, a, 'teks', { rows: '2' })), field(`Klaim di alternatif ${i + 1}`, pilih(`mt-altk-${i}`, a, 'klaim', [['', '(tidak ada)'], ...pilihanKlaim(s, peta, undefined, a.klaim)]))))),
      ];
    },
    simpan: (d) => app.repo.simpanMateri(d), kabar: 'Materi disimpan.', pulang: (x) => `#/materi/${x}`, asal: m ? `#/materi/${id}` : '#/materi',
  });
}
