// Klaim: daftar menurut keadaan hari ini, satu klaim dengan bukti dan persetujuannya, dan isiannya.
import { h, fill, bertahap, button, link, hint, note, actions, judul, section, subMenu, kembali, daftarAlasan, stabilo, field, teks, pilih, radio, waktu } from './ui.js';
import { app, aksi, draf, mulaiContoh } from './ctx.js';
import { halamanIsian, tombolHapus, tidakAda } from './form.js';
import { petaKeadaan, segeraHabis, terpengaruh, kodeKlaim, pemakaiKlaim, jumlahPemakai, tayang } from './hitung.js';
import { tulisHari } from './tanggal.js';
import { JENIS_JANJI, NILAI, STATUS, MASA, MAKS } from './skema.js';

export const menuKlaim = (aktif) => subMenu('Klaim dan bukti', aktif, [['Klaim', '#/', 'klaim'], ['Bukti', '#/bukti', 'bukti']]);
export const tombolContoh = () => (app.contoh ? null : button('Lihat data contoh', () => aksi(async () => { await mulaiContoh(); location.hash = '#/'; }), '', { id: 'mulai-contoh' }));
export const rinciAlasan = (x) => x.alasan.map((a) => (a.rinci.length ? `${a.teks}: ${a.rinci.join('; ')}` : a.teks));
const LENGKAP = 'Lengkap menurut catatanmu';

function baris(pakai, x, k, hari) {
  return h('li', { class: 'klaim' },
    h('span', { class: 'kode' }, kodeKlaim(k)),
    h('div', { class: 'klaim-isi' },
      h('a', { href: `#/klaim/${k.id}`, id: `k-${k.id}`, class: 'kalimat' }, stabilo(k.kalimat)),
      h('small', {}, `${k.produk}, ${JENIS_JANJI[k.jenis].toLowerCase()}${pakai ? `. Dipakai di ${pakai} materi atau naskah` : ''}`)),
    h('div', { class: 'tepi' },
      x.lengkap ? h('p', { class: segeraHabis(x, hari) ? 'segera' : 'tenang' }, x.habis ? `Lengkap sampai ${tulisHari(x.habis)}` : 'Lengkap, tanpa batas tanggal') : daftarAlasan(rinciAlasan(x)),
      x.catatan.length ? h('small', {}, `Catatan: ${x.catatan.join('; ')}`) : null));
}

export function daftarTerpengaruh(l) {
  return bertahap('lagi-kena', 'daftar', l, ({ m, halangan }) => h('li', {}, h('div', {},
    h('a', { href: `#/materi/${m.id}`, class: 'nama', id: `kena-${m.id}` }, m.nama), m.tempat ? h('small', {}, m.tempat) : null,
    daftarAlasan(halangan.map((x) => `${x.kode}: ${x.alasan.join(', ')}`)))), 20);
}

export function viewKlaim(s) {
  if (!s.klaim.size && !s.bukti.size) {
    return [menuKlaim('klaim'), judul('Klaim'),
      h('p', { class: 'lead' }, 'Catat setiap janji di promosimu, lalu simpan bukti dan persetujuan di baliknya.'),
      actions(link('Tulis klaim pertama', '#/klaim/baru', 'btn--primary', { id: 'tambah-klaim' }), tombolContoh()),
      hint('Aplikasi ini hanya mencatat dan memeriksa kelengkapan. Benar tidaknya kalimatmu tetap kamu yang menilai. Cek juga aturan yang berlaku untuk jenis produkmu.')];
  }
  const hari = app.repo.hariIni();
  const peta = petaKeadaan(s, hari);
  const semua = [...s.klaim.values()].sort((a, b) => a.kode - b.kode);
  const produk = [...new Map(semua.map((k) => [k.produk.toLowerCase(), k.produk])).entries()].sort((a, b) => a[1].localeCompare(b[1], 'id'));
  const d = draf('cari-klaim', () => ({ kata: '', produk: '' }));
  const kena = terpengaruh(s, peta, hari);
  const pakai = jumlahPemakai(s);
  const satu = (k) => baris(pakai.get(k.id) || 0, peta.get(k.id), k, hari);
  const isi = h('div', {});
  const gambar = () => {
    const kata = d.kata.trim().toLowerCase();
    const cocok = semua.filter((k) => (!d.produk || k.produk.toLowerCase() === d.produk) && (!kata || `${kodeKlaim(k)} ${k.kalimat} ${k.produk} ${k.syarat}`.toLowerCase().includes(kata)));
    const aktif = cocok.filter((k) => !k.arsip);
    const x = (k) => peta.get(k.id);
    const kelompok = (id, nama, l, ket) => (l.length ? section(`${nama} (${l.length})`, ket ? hint(ket) : null, bertahap(`lagi-${id}`, 'klaim-daftar', l, satu)) : null);
    const arsip = cocok.filter((k) => k.arsip);
    fill(isi,
      kelompok('belum', 'Belum lengkap', aktif.filter((k) => !x(k).lengkap)),
      kelompok('habis', 'Habis dalam 30 hari', aktif.filter((k) => segeraHabis(x(k), hari)).sort((a, b) => (x(a).habis < x(b).habis ? -1 : 1)), 'Masih lengkap sekarang, tetapi bukti atau persetujuannya segera habis.'),
      kelompok('lengkap', LENGKAP, aktif.filter((k) => x(k).lengkap && !segeraHabis(x(k), hari))),
      aktif.length ? null : hint(semua.length ? 'Tidak ada klaim yang cocok.' : 'Belum ada klaim.'),
      arsip.length ? h('details', { id: 'arsip-klaim' }, h('summary', {}, `Diarsipkan (${arsip.length})`), bertahap('lagi-arsip', 'klaim-daftar', arsip, satu)) : null);
  };
  gambar();
  const cari = teks('cari', d, 'kata', { type: 'search', placeholder: 'Kode atau kata' });
  cari.addEventListener('input', gambar);
  return [menuKlaim('klaim'), judul('Klaim', link('Tambah klaim', '#/klaim/baru', 'btn--primary', { id: 'tambah-klaim' })),
    kena.length ? section(`Sedang tayang, klaimnya belum lengkap (${kena.length})`, h('div', { class: 'gawat' }, daftarTerpengaruh(kena))) : null,
    h('div', { class: 'baris-isian layar' }, field('Cari', cari),
      produk.length > 1 ? field('Produk', pilih('saring-produk', d, 'produk', [['', 'Semua produk'], ...produk], gambar)) : null),
    isi];
}

// ---------- satu klaim ----------
export function viewSatuKlaim(s, [id]) {
  const k = s.klaim.get(id);
  if (!k) return tidakAda('Klaim', '#/');
  const hari = app.repo.hariIni();
  const x = petaKeadaan(s, hari).get(id);
  const kini = `per ${tulisHari(hari)}`;
  const p = pemakaiKlaim(s, id);
  const dipakai = p.materi.length + p.naskah.length + p.panduan.length;
  const jawab = (t, b) => (nilai) => aksi(() => app.repo.periksa(k.id, k.v, t.b, nilai, b.pokok), nilai ? `Jawaban "${NILAI[nilai].toLowerCase()}" disimpan.` : 'Jawaban dikosongkan.');
  const satuBukti = ({ t, b, periksa, masa, izin }, i) => {
    const lepas = button('Lepas', () => aksi(() => app.repo.lepas(k.id, k.v, t.b), 'Bukti dilepas dari klaim ini. Buktinya tetap ada di perpustakaan.'), 'btn--small', { id: `lepas-${i}`, 'aria-label': `Lepas bukti ${b?.judul || ''}` });
    if (!b) return h('li', {}, h('p', {}, 'Bukti tertaut tidak ditemukan.'), lepas);
    const simpan = jawab(t, b);
    return h('li', { class: 'bukti-satu' },
      h('a', { href: `#/bukti/${b.id}`, class: 'nama', id: `b-${i}` }, b.judul),
      h('small', {}, masa === 'habis' ? h('span', { class: 'merah' }, `Kedaluwarsa, berlaku sampai ${tulisHari(b.sampai)}`) : masa === 'kosong' ? h('span', { class: 'merah' }, 'Masa berlaku belum diisi') : b.masa === 'tanpa' ? 'Tanpa batas tanggal' : `Berlaku sampai ${tulisHari(b.sampai)}`, izin ? '' : '. ', izin ? '' : h('span', { class: 'merah' }, 'Izin pakainya belum beres')),
      h('div', { role: 'group', 'aria-label': `Bukti ini mendukung kalimatnya persis? ${b.judul}` },
        h('p', { class: 'tanya' }, 'Bukti ini mendukung kalimatnya persis?', h('small', {}, periksa === '' ? 'Belum diperiksa.' : periksa === 'ulang' ? h('span', { class: 'merah' }, `Perlu diperiksa ulang: kalimat klaim atau isi buktinya berubah. Jawaban lama: ${NILAI[t.nilai].toLowerCase()}.`) : `Jawabanmu: ${NILAI[periksa].toLowerCase()}.`)),
        h('div', { class: 'actions' }, Object.entries(NILAI).map(([v, l]) => button(l, () => simpan(periksa === v ? '' : v), 'btn--small btn--pilih', { id: `nilai-${i}-${v}`, 'aria-pressed': periksa === v ? 'true' : 'false' })), lepas)));
  };
  const d = draf(`taut:${id}`, () => ({ b: '' }));
  const sisa = [...s.bukti.values()].filter((b) => !k.bukti.some((t) => t.b === b.id)).sort((a, b) => a.judul.localeCompare(b.judul, 'id')).map((b) => [b.id, b.judul]);
  const st = k.setuju;
  const lamaKalimat = st.status !== 'belum' && (st.kalimat !== k.kalimat || st.syarat !== k.syarat);
  return [
    kembali('daftar klaim', '#/'),
    h('header', { class: 'kepala' }, h('h1', {}, `Klaim ${kodeKlaim(k)}`)),
    h('p', { class: 'kalimat-besar' }, stabilo(k.kalimat)),
    h('p', {}, `${k.produk}, ${JENIS_JANJI[k.jenis].toLowerCase()}.`, k.syarat ? [h('br'), h('b', {}, 'Syarat yang harus ikut ditulis: '), k.syarat] : ' Tanpa syarat tertulis.'),
    k.arsip ? note('Klaim ini diarsipkan dan tidak muncul di pilihan.') : null,
    h('section', { class: `block keadaan ${x.lengkap ? '' : 'keadaan--kurang'}`, id: 'keadaan' },
      h('h2', {}, x.lengkap ? `${LENGKAP}, ${kini}` : `Belum lengkap, ${kini}`),
      x.lengkap ? h('p', {}, x.habis ? `Tetap lengkap sampai ${tulisHari(x.habis)}, kalau tidak ada yang diubah.` : 'Bukti dan persetujuannya tanpa batas tanggal.') : daftarAlasan(rinciAlasan(x)),
      x.catatan.length ? h('p', {}, h('b', {}, 'Catatan: '), x.catatan.join('; ')) : null),
    section(`Bukti (${k.bukti.length})`,
      k.bukti.length ? h('ul', { class: 'daftar daftar--lebar' }, x.taut.map(satuBukti)) : hint('Belum ada bukti yang ditautkan.'),
      k.bukti.length >= MAKS.taut ? hint(`Sudah ${MAKS.taut} bukti, itu batasnya.`) : [
        sisa.length ? h('div', { class: 'baris-tambah' }, field('Pakai bukti yang sudah ada', pilih('taut-bukti', d, 'b', sisa)),
          button('Tautkan', () => (d.b ? aksi(async () => { await app.repo.taut(k.id, k.v, d.b); d.b = ''; }, 'Bukti ditautkan. Sekarang jawab apakah buktinya mendukung kalimat ini.') : document.getElementById('taut-bukti').focus()), '', { id: 'tautkan' })) : null,
        actions(link('Catat bukti baru untuk klaim ini', `#/bukti/baru/${k.id}`, k.bukti.length ? '' : 'btn--primary', { id: 'bukti-baru' }))]),
    section('Persetujuan',
      h('p', {}, h('b', {}, STATUS[st.status]), st.pemilik ? ` oleh ${st.pemilik}` : '', st.tanggal ? `, ${tulisHari(st.tanggal)}` : '', st.masa === 'tanpa' ? '. Tanpa batas tanggal.' : st.masa === 'tanggal' ? `. Berlaku sampai ${tulisHari(st.sampai)}.` : '.'),
      lamaKalimat ? h('div', { class: 'problem' }, h('p', {}, h('b', {}, st.kalimat !== k.kalimat ? 'Catatan persetujuan ini untuk kalimat lama:' : 'Catatan persetujuan ini untuk syarat lama:')),
        h('p', { id: 'kalimat-lama' }, `"${st.kalimat}"`, st.syarat !== k.syarat ? h('small', {}, st.syarat ? `Syarat saat itu: ${st.syarat}` : 'Saat itu tanpa syarat.') : null), h('p', {}, 'Minta persetujuan lagi untuk yang sekarang.')) : null,
      actions(link(st.status === 'belum' || lamaKalimat ? 'Catat persetujuan' : 'Ubah catatan persetujuan', `#/klaim/${k.id}/setuju`, '', { id: 'ke-setuju' }))),
    dipakai ? section('Dipakai di', h('ul', { class: 'daftar' },
      p.materi.map((m) => h('li', {}, h('a', { class: 'nama', href: `#/materi/${m.id}`, id: `m-${m.id}` }, m.nama), h('small', {}, `Iklan atau halaman, ${tayang(m, hari)}`))),
      p.naskah.map((n) => h('li', {}, h('a', { class: 'nama', href: `#/naskah/${n.id}`, id: `n-${n.id}` }, n.nama), h('small', {}, 'Naskah'))),
      p.panduan.map((n) => h('li', {}, h('a', { class: 'nama', href: `#/panduan/${n.id}`, id: `p-${n.id}` }, `Panduan terbitan ${n.nomor}`), h('small', {}, 'Isinya tetap'))))) : null,
    actions(link('Ubah klaim', `#/klaim/${k.id}/ubah`, '', { id: 'ubah' }),
      button(k.arsip ? 'Aktifkan lagi' : 'Arsipkan', () => aksi(() => app.repo.arsipKlaim(k.id, k.v, !k.arsip), k.arsip ? 'Klaim diaktifkan lagi.' : 'Klaim diarsipkan.'), '', { id: 'arsip' }),
      dipakai ? null : tombolHapus('klaim', k, `klaim ${kodeKlaim(k)}`, '#/')),
    dipakai ? hint('Klaim yang sudah dipakai tidak bisa dihapus, hanya diarsipkan.') : null,
  ];
}

export function viewIsiKlaim(s, [id]) {
  const k = id === 'baru' ? null : s.klaim.get(id);
  if (id !== 'baru' && !k) return tidakAda('Klaim', '#/');
  return halamanIsian({
    kunci: `klaim:${id}`, judul: k ? `Ubah klaim ${kodeKlaim(k)}` : 'Klaim baru', rec: k,
    awal: () => (k ? { kalimat: k.kalimat, produk: k.produk, jenis: k.jenis, syarat: k.syarat } : { kalimat: '', produk: '', jenis: '', syarat: '' }),
    bangun: (d) => [
      field('Kalimat persis yang akan dipakai', teks('kl-kalimat', d, 'kalimat', { rows: '3' }), 'Tulis sama persis dengan yang akan tampil di iklan atau halaman.'),
      k && (k.bukti.length || k.setuju.status !== 'belum') ? note('Mengubah kalimat, walau satu huruf, membuat pemeriksaan bukti dan persetujuannya perlu diulang.') : null,
      field('Produk', teks('kl-produk', d, 'produk', { list: 'daftar-produk' })),
      h('datalist', { id: 'daftar-produk' }, [...new Set([...s.klaim.values()].map((x) => x.produk))].map((x) => h('option', { value: x }))),
      field('Jenis janji', pilih('kl-jenis', d, 'jenis', Object.entries(JENIS_JANJI))),
      field('Syarat yang harus ikut ditulis (boleh kosong)', teks('kl-syarat', d, 'syarat', { rows: '2' }), 'Misalnya batas waktu, ukuran, atau cara pakai.')],
    simpan: (d) => app.repo.simpanKlaim(d), kabar: 'Klaim disimpan.', label: 'Simpan klaim',
    pulang: (hasil) => `#/klaim/${hasil}`, asal: k ? `#/klaim/${id}` : '#/',
  });
}

export function viewSetuju(s, [id]) {
  const k = s.klaim.get(id);
  if (!k) return tidakAda('Klaim', '#/');
  const st = k.setuju;
  // Persetujuan untuk kalimat lama tidak ikut terisi, supaya tidak tersimpan untuk kalimat baru tanpa sengaja.
  const cocok = st.kalimat === k.kalimat && st.syarat === k.syarat;
  return halamanIsian({
    kunci: `setuju:${id}`, judul: `Persetujuan ${kodeKlaim(k)}`, rec: k,
    awal: () => (cocok ? { pemilik: st.pemilik, status: st.status, tanggal: st.tanggal, masa: st.masa, sampai: st.sampai } : { pemilik: st.pemilik, status: '', tanggal: '', masa: '', sampai: '' }),
    bangun: (d, gambar) => {
      const label = { diminta: 'Tanggal diminta', disetujui: 'Tanggal disetujui', ditolak: 'Tanggal ditolak' }[d.status];
      return [
        h('p', {}, 'Persetujuan ini dicatat untuk kalimat berikut:'), h('p', { class: 'kalimat-besar' }, stabilo(k.kalimat)), k.syarat ? h('p', {}, `Syarat: ${k.syarat}`) : null,
        field('Siapa yang berhak menyetujui', teks('st-pemilik', d, 'pemilik'), 'Tulis jabatan atau perannya, misalnya pemilik toko.'),
        radio('st-status', 'Status', d, 'status', Object.entries(STATUS), (v) => gambar(`st-status-${v}`)),
        label ? field(label, waktu('st-tanggal', d, 'tanggal', { max: app.repo.hariIni() })) : null,
        d.status === 'disetujui' ? [radio('st-masa', 'Masa berlaku persetujuan', d, 'masa', Object.entries(MASA), (v) => gambar(`st-masa-${v}`)),
          d.masa === 'tanggal' ? field('Berlaku sampai', waktu('st-sampai', d, 'sampai'), 'Masih berlaku pada tanggal itu, habis besoknya.') : null] : null];
    },
    simpan: (d) => app.repo.setuju(k.id, d.v, d), kabar: 'Persetujuan dicatat.', label: 'Simpan persetujuan',
    pulang: () => `#/klaim/${id}`, asal: `#/klaim/${id}`,
  });
}
