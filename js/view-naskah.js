// Naskah demo untuk kreator mitra.
import { h, button, link, hint, note, peringatan, actions, judul, section, kembali, daftarAlasan, field, teks, pilih, radio, salin } from './ui.js';
import { app, aksi, hooks } from './ctx.js';
import { halamanIsian, tombolHapus, tidakAda, daftarIsian, pilihanKlaim } from './form.js';
import { menuMateri } from './view-materi.js';
import { petaKeadaan, alasanNaskah, mungkinJanji, TANYA_JANJI } from './hitung.js';
import { dokNaskah } from './dokumen.js';
import { kePolos } from './dok.js';
import { dokDom, cetakDok } from './dok-dom.js';
import { KERANGKA, MAKS } from './skema.js';

const CONTOH_TERBUKA = 'Aku dapat komisi kalau kamu beli lewat tautanku.';

export function viewNaskah(s) {
  const peta = petaKeadaan(s, app.repo.hariIni());
  const l = [...s.naskah.values()].sort((a, b) => a.nama.localeCompare(b.nama, 'id'));
  return [menuMateri('naskah'), judul('Naskah demo mitra'),
    section('Mulai dari kerangka', h('div', { class: 'actions' }, Object.entries(KERANGKA).map(([k, v]) => link(v.nama, `#/naskah/baru/${k}`, '', { id: `kerangka-${k}` })))),
    l.length ? section(`Naskah (${l.length})`, h('ul', { class: 'daftar' }, l.map((n) => { const a = alasanNaskah(s, peta, n); return h('li', {}, h('div', {}, h('a', { href: `#/naskah/${n.id}`, class: 'nama', id: `n-${n.id}` }, n.nama), h('small', {}, KERANGKA[n.kerangka].nama), a.length ? [h('small', { class: 'merah' }, 'Draf, belum siap dipakai:'), daftarAlasan(a)] : null)); }))) : hint('Belum ada naskah. Pilih satu kerangka, lalu isi barisnya.')];
}

export function viewSatuNaskah(s, [id]) {
  const n = s.naskah.get(id);
  if (!n) return tidakAda('Naskah', '#/naskah');
  const peta = petaKeadaan(s, app.repo.hariIni());
  const tanya = n.baris.map((b, i) => ({ b, i })).filter(({ b }) => b.jenis === 'cerita' && mungkinJanji(b.teks));
  // dihitung ulang saat ditekan, supaya judul draf mengikuti keadaan sekarang
  const salinKini = () => aksi(async () => {
    const kini = await app.repo.muat();
    const x = kini.naskah.get(id);
    if (!x) return;
    const hari = app.repo.hariIni();
    if (await salin(kePolos(dokNaskah(kini, petaKeadaan(kini, hari), x, hari, app.contoh)))) hooks.kabar(alasanNaskah(kini, petaKeadaan(kini, hari), x).length ? 'Disalin sebagai DRAF, BELUM SIAP DIPAKAI.' : 'Naskah disalin.');
  });
  return [kembali('daftar naskah', '#/naskah'), judul('Naskah'),
    tanya.length ? section('Pertanyaan untukmu', h('ul', { class: 'daftar' }, tanya.map(({ b, i }) => h('li', {}, h('div', {}, `Baris ${i + 1} (${b.bagian}): "${b.teks}"`, h('small', {}, TANYA_JANJI)))))) : null,
    dokDom(dokNaskah(s, peta, n, app.repo.hariIni(), app.contoh)),
    actions(button('Salin teks', salinKini, 'btn--primary', { id: 'salin' }), button('Cetak', () => aksi(async () => { await hooks.render(); await cetakDok(); }), '', { id: 'cetak-naskah' }), link('Ubah naskah', `#/naskah/${id}/ubah`, '', { id: 'ubah' }), tombolHapus('naskah', n, 'naskah ini', '#/naskah'))];
}

// #/naskah/baru/<kerangka>, #/naskah/<id>/ubah
export function viewIsiNaskah(s, [id, kerangka]) {
  const n = id === 'baru' ? null : s.naskah.get(id);
  if (id === 'baru' ? !Object.hasOwn(KERANGKA, kerangka || '') : !n) return tidakAda('Naskah', '#/naskah');
  const peta = petaKeadaan(s, app.repo.hariIni());
  return halamanIsian({
    kunci: `naskah:${id}:${n ? '' : kerangka}`, judul: n ? 'Ubah naskah' : `Naskah baru: ${KERANGKA[kerangka].nama}`, rec: n,
    awal: () => (n ? { nama: n.nama, kerangka: n.kerangka, terbuka: n.terbuka, baris: n.baris.map((b) => ({ ...b })) }
      : { nama: '', kerangka, terbuka: '', baris: KERANGKA[kerangka].baris.map(([bagian, jenis]) => ({ bagian, jenis, teks: '', klaim: '' })) }),
    bangun: (d, gambar) => [
      field('Nama naskah', teks('ns-nama', d, 'nama')),
      field('Baris keterbukaan hubungan (wajib)', teks('ns-terbuka', d, 'terbuka', { rows: '2' }), `Penonton perlu tahu hubungan mitra dengan tokomu. Contoh: "${CONTOH_TERBUKA}"`),
      d.terbuka.trim() ? null : actions(button('Pakai kalimat contoh', () => { d.terbuka = CONTOH_TERBUKA; gambar('ns-terbuka'); }, 'btn--small', { id: 'pakai-contoh' })),
      note('Baris "klaim" diisi persis dari daftar klaim. Baris "cerita" untuk yang bukan janji.'),
      daftarIsian(d, 'baris', {
        judul: 'Baris naskah', nama: 'Baris', maks: MAKS.baris, gambar, baru: () => ({ bagian: 'Tambahan', jenis: 'cerita', teks: '', klaim: '' }),
        bangunSatu: (b, i, awalan) => {
          const tanya = hint(TANYA_JANJI);
          const cek = () => { tanya.hidden = !(b.jenis === 'cerita' && mungkinJanji(b.teks)); };
          const kotak = teks(`${awalan}-teks`, b, 'teks', { rows: '2' });
          kotak.addEventListener('input', cek);
          cek();
          return [field('Nama baris', teks(`${awalan}-a`, b, 'bagian')),
            radio(`${awalan}-jenis`, 'Isi baris', b, 'jenis', [['cerita', 'Cerita'], ['klaim', 'Klaim dari daftar']], (v) => gambar(`${awalan}-jenis-${v}`)),
            b.jenis === 'cerita' ? [field('Kalimatnya', kotak), tanya]
              : s.klaim.size || b.klaim ? field('Klaim', pilih(`${awalan}-klaim`, b, 'klaim', pilihanKlaim(s, peta, undefined, b.klaim))) : peringatan('Belum ada klaim. Tulis dulu di menu Klaim. Baris ini boleh disimpan kosong, tetapi naskahnya tetap draf.')];
        },
      })],
    simpan: (d) => app.repo.simpanNaskah(d), kabar: 'Naskah disimpan.', label: 'Simpan naskah', enter: false, pulang: (x) => `#/naskah/${x}`, asal: n ? `#/naskah/${id}` : '#/naskah',
  });
}
