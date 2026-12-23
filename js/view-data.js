// Cadangan, CSV klaim, tema, dan data contoh.
import { h, button, hint, note, peringatan, actions, judul, section, field, pilih, dialog, beriTahu, unduh, tandaSibuk, gambarDulu } from './ui.js';
import { app, aksi, dalamDialog, jelaskan, buangSemuaIsian, mulaiContoh, tutupContoh, tema, hooks } from './ctx.js';
import { namaBerkas } from './teks.js';
import { BATAS, STORES, NAMA_STORE, MAKS_SEMUA_GAMBAR } from './skema.js';
import { bacaCadangan } from './cadangan.js';
import { byteGambar } from './repo.js';
import { lupakanGambar } from './gambar.js';
import { csvKlaim } from './ekspor.js';
import { tulisBulat, tulisDesimal } from './angka.js';

export async function unduhCadangan() {
  tandaSibuk(true);
  await gambarDulu();
  let hasil;
  try { hasil = await app.repo.cadangan(); } finally { tandaSibuk(false); }
  unduh(namaBerkas('cadangan', app.repo.hariIni(), 'json'), hasil.potongan, 'application/json');
  if (hasil.tanda) hooks.kabar('Cadangan diunduh. Pindahkan ke tempat lain, misalnya kirim ke dirimu sendiri.');
  else beriTahu('Cadangan diunduh, tandanya tidak tersimpan', 'Berkas cadangan sudah keluar. Waktu cadangannya tidak bisa dicatat (penyimpanan penuh atau diblokir), jadi pengingat cadangan akan tetap muncul.');
}

const hitungan = (j) => STORES.filter((k) => j[k]).map((k) => `${tulisBulat(j[k])} ${NAMA_STORE[k]}`).join(', ') || 'belum ada isinya';
const jumlah = (s) => Object.fromEntries(STORES.map((k) => [k, s[k].size]));
const mb = (n) => tulisDesimal(Math.round(n / 100000) * 100); // satu angka di belakang koma
async function pilihBerkas(input) {
  const f = input.files?.[0];
  if (!f) return;
  let p, ada;
  tandaSibuk(true);
  await gambarDulu();
  try {
    p = await bacaCadangan(f);
    ada = await app.repo.muat();
  } catch (err) {
    beriTahu('Berkas tidak bisa dipakai', jelaskan(err));
    return;
  } finally { input.value = ''; tandaSibuk(false); }
  dialog('Pulihkan cadangan?', h('div', {},
    h('p', {}, `Berkas berisi: ${hitungan(p.jumlah)}.`), h('p', {}, `Di perangkat ini sekarang: ${hitungan(jumlah(ada))}.`),
    p.rusak.length ? peringatan(`${p.rusak.length} catatan di berkas rusak dan TIDAK ikut dipulihkan. Klaim yang kehilangan buktinya akan disebut belum lengkap.`) : null,
    p.rusakLama ? peringatan(`Waktu cadangan dibuat, sudah ada ${p.rusakLama} catatan rusak yang dipisah. Catatan itu tidak ikut.`) : null,
    peringatan('Semua data di perangkat ini diganti dengan isi berkas.')),
  [['Ganti data saya', () => dalamDialog(async () => { await app.repo.pulihkan(p); hooks.buangUrung(); buangSemuaIsian(); lupakanGambar(); }, 'Cadangan dipulihkan.'), 'btn--bahaya']]);
}

export function viewData(s) {
  const t = { tema: tema.get() };
  const berkas = h('input', { type: 'file', id: 'berkas', accept: '.json,application/json' });
  berkas.addEventListener('change', () => pilihBerkas(berkas));
  const keluar = (id, ke, cls = '') => button('Keluar dari contoh', () => aksi(async () => { await tutupContoh(); location.hash = ke; }), cls, { id });
  return [
    judul('Data'),
    section('Di mana datanya',
      h('p', {}, 'Semua catatan dan gambar hanya ada di browser di perangkat ini. Tidak ada akun dan tidak ada yang dikirim ke mana pun.'),
      note('Berkas cadangan, CSV, dan ekspor tidak dikunci sandi. Siapa pun yang memegang berkasnya bisa membacanya.'),
      h('dl', { class: 'rinci rinci--angka' }, [...STORES.map((k) => [NAMA_STORE[k], `${tulisBulat(s[k].size)} dari ${tulisBulat(BATAS[k])}`]), ['ukuran gambar', `${mb(byteGambar(s))} dari ${mb(MAKS_SEMUA_GAMBAR)} MB`]].map(([a, b]) => h('div', {}, h('dt', {}, a[0].toUpperCase() + a.slice(1)), h('dd', {}, b))))),
    section('Cadangan',
      app.contoh ? [note('Keluar dari contoh dulu untuk mengunduh atau memulihkan cadangan.'), actions(keluar('keluar-cadangan', '#/data', 'btn--primary'))] : [
        hint(s.kv.backup ? `Cadangan terakhir: ${new Date(s.kv.backup.at).toLocaleString('id')}.` : 'Belum pernah dicadangkan.'),
        actions(button('Unduh cadangan', () => aksi(unduhCadangan), 'btn--primary', { id: 'cadang' })),
        field('Pulihkan dari berkas cadangan', berkas, 'Semua data di perangkat ini diganti. Kamu ditanya dulu sebelum itu terjadi.'),
        hint(app.persisted ? 'Browser setuju tidak menghapus data ini sendiri. Tetap cadangkan: perangkat bisa rusak atau hilang.' : 'Browser belum menjamin data ini tidak dihapus sendiri saat ruang penuh. Cadangkan secara rutin.')],
      s.rusak.length ? peringatan(`${s.rusak.length} catatan rusak di penyimpanan dipisah dan tidak ikut dihitung. Isinya ikut tersimpan di berkas cadangan.`) : null),
    section('Daftar klaim untuk spreadsheet', hint('CSV berisi semua klaim, keadaannya hari ini, dan alasannya. CSV iklan pesaing ada di Materi, Pesaing.'),
      actions(button('Unduh CSV klaim', () => aksi(async () => { const hari = app.repo.hariIni(); unduh(namaBerkas(app.contoh ? 'contoh-klaim' : 'klaim', hari, 'csv'), csvKlaim(await app.repo.muat(), hari, app.contoh), 'text/csv'); }), '', { id: 'csv-klaim' }))),
    section('Tampilan', field('Tema', pilih('tema', t, 'tema', [['', 'Ikut perangkat'], ['terang', 'Terang'], ['gelap', 'Gelap']], (v) => tema.set(v)))),
    section('Data contoh', app.contoh ? actions(keluar('keluar-contoh2', '#/'))
      : [hint('Toko dan proyek karangan untuk mencoba. Disimpan terpisah; data aslimu tidak disentuh.'), actions(button('Lihat data contoh', () => aksi(async () => { await mulaiContoh(); location.hash = '#/'; }), '', { id: 'mulai-contoh' }))]),
  ];
}
