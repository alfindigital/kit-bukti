// Catatan iklan pesaing: dicatat manual, direkap apa adanya.
import { h, button, link, hint, note, actions, judul, section, field, teks, pilih, radio, waktu, table, tautanLuar, unduh } from './ui.js';
import { app, aksi, draf, hooks } from './ctx.js';
import { halamanIsian, tombolHapus, tidakAda } from './form.js';
import { menuMateri } from './view-materi.js';
import { rekapPesaing, batasRekap } from './hitung.js';
import { csvPesaing } from './ekspor.js';
import { namaBerkas } from './teks.js';
import { tulisHari } from './tanggal.js';
import { rupiah, tulisBulat } from './angka.js';
import { JENIS_JANJI, BUKTI_PESAING } from './skema.js';

const urut = (s) => [...s.pesaing.values()].sort((a, b) => (a.tanggal === b.tanggal ? b.at - a.at : a.tanggal < b.tanggal ? 1 : -1));
export function viewPesaing(s) {
  const l = urut(s);
  const kepala = [menuMateri('pesaing'), judul('Iklan pesaing', link('Catat iklan', '#/pesaing/baru', 'btn--primary', { id: 'tambah-pesaing' }))];
  if (!l.length) return [...kepala, hint('Belum ada catatan. Tulis iklan yang kamu lihat sendiri. Aplikasi ini tidak mengambil data dari mana pun.')];
  const r = rekapPesaing(l);
  const d = draf('lihat-pesaing', () => ({ n: 30 }));
  const kanan = [null, 'kanan'];
  return [...kepala, note(batasRekap(l.length)),
    section('Rekap', h('div', { class: 'dua-kolom' },
      table('Jenis janji', ['Jenis janji', 'Iklan'], r.jenis.map((x) => [JENIS_JANJI[x.label], tulisBulat(x.n)]), kanan),
      table('Wilayah', ['Wilayah', 'Iklan'], r.wilayah.map((x) => [x.label, tulisBulat(x.n)]), kanan),
      r.harga ? table(`Harga, dari ${r.harga.n} iklan yang harganya kamu isi`, ['Harga', 'Rupiah'], [['Terendah', rupiah(r.harga.min)], ['Tengah', rupiah(r.harga.tengah)], ['Tertinggi', rupiah(r.harga.maks)]], kanan) : hint('Belum ada harga yang diisi.'),
      table('Bukti yang ditunjukkan', ['Bukti', 'Iklan'], Object.entries(BUKTI_PESAING).map(([k, v]) => [v, tulisBulat(r.bukti[k])]), kanan))),
    section(`Catatan (${l.length})`, h('ul', { class: 'daftar' }, l.slice(0, d.n).map((x) => h('li', {}, h('div', {},
      h('a', { href: `#/pesaing/${x.id}/ubah`, class: 'nama', id: `ps-${x.id}` }, x.pengiklan), h('p', {}, x.janji),
      h('small', {}, `${tulisHari(x.tanggal)}, ${x.wilayah}. ${JENIS_JANJI[x.jenis]}. ${x.harga === null ? 'Harga tidak dicatat' : rupiah(x.harga)}. Bukti: ${BUKTI_PESAING[x.bukti].toLowerCase()}.`), x.tautan ? tautanLuar(x.tautan, 'Buka iklannya') : null)))),
      l.length > d.n ? button(`Tampilkan ${Math.min(100, l.length - d.n)} lagi`, () => { d.n += 100; hooks.render(); }, '', { id: 'lagi' }) : null),
    actions(button('Unduh CSV', () => aksi(async () => { const kini = await app.repo.muat(); unduh(namaBerkas(app.contoh ? 'contoh-pesaing' : 'pesaing', app.repo.hariIni(), 'csv'), csvPesaing(urut(kini), app.contoh), 'text/csv'); }), '', { id: 'csv-pesaing' }))];
}

export function viewIsiPesaing(s, [id]) {
  const r = id === 'baru' ? null : s.pesaing.get(id);
  if (id !== 'baru' && !r) return tidakAda('Catatan iklan', '#/pesaing');
  const wilayah = [...new Set([...s.pesaing.values()].map((x) => x.wilayah))];
  const isi = halamanIsian({
    kunci: `pesaing:${id}`, judul: r ? 'Ubah catatan iklan' : 'Catat iklan pesaing', rec: r,
    awal: () => (r ? { ...Object.fromEntries(['tanggal', 'wilayah', 'pengiklan', 'janji', 'jenis', 'bukti', 'tautan'].map((k) => [k, r[k]])), harga: r.harga === null ? '' : String(r.harga) }
      : { tanggal: app.repo.hariIni(), wilayah: '', pengiklan: '', janji: '', jenis: '', bukti: '', tautan: '', harga: '' }),
    bangun: (d) => [
      field('Tanggal dilihat', waktu('ps-tanggal', d, 'tanggal', { max: app.repo.hariIni() })),
      field('Wilayah', teks('ps-wilayah', d, 'wilayah', { list: 'daftar-wilayah' })), h('datalist', { id: 'daftar-wilayah' }, wilayah.map((x) => h('option', { value: x }))),
      field('Pengiklan', teks('ps-pengiklan', d, 'pengiklan')), field('Janjinya', teks('ps-janji', d, 'janji', { rows: '2' })),
      field('Jenis janji', pilih('ps-jenis', d, 'jenis', Object.entries(JENIS_JANJI))),
      field('Harga (rupiah, boleh kosong)', teks('ps-harga', d, 'harga', { inputmode: 'numeric' })),
      radio('ps-bukti', 'Bukti yang ditunjukkan', d, 'bukti', Object.entries(BUKTI_PESAING)),
      field('Tautan (boleh kosong)', teks('ps-tautan', d, 'tautan', { type: 'url', inputmode: 'url' }), 'Alamat lengkap yang diawali https:// atau http://')],
    simpan: (d) => app.repo.simpanPesaing(d), kabar: 'Catatan iklan disimpan.', pulang: () => '#/pesaing', asal: '#/pesaing',
  });
  return r ? [...isi, actions(tombolHapus('pesaing', r, 'catatan iklan ini', '#/pesaing'))] : isi;
}
