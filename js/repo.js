// Semua operasi. Tiap perubahan satu transaksi dan diperiksa terhadap isi terbaru di dalam transaksi itu,
// jadi dua tab tidak bisa saling menimpa diam-diam.
import { Ditolak, tolak, Kembar } from './galat.js';
import { hariDari, hariBenar, tulisHari } from './tanggal.js';
import { rapikanBaris, kata, isiTeks, isiBaris, isiTautan } from './teks.js';
import { kosong, isiRupiah, isiDesimal, tulisBulat } from './angka.js';
import { petaKeadaan, halanganKlaim, pemakaiKlaim, kodeKlaim, adaKeterbukaan, pencariKalimat, kalimatTerlarang, contohPerluDibaca, panduanTerbaru } from './hitung.js';
import { susunCadangan } from './cadangan.js';
import * as S from './skema.js';

export { Ditolak, tolak };
const { STORES, KV, BATAS, MAKS, PANJANG: P } = S;
export function idBaru() {
  const b = crypto.getRandomValues(new Uint8Array(12));
  return Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');
}
const BASI = 'Data ini sudah diubah atau dihapus (mungkin di tab lain). Isianmu belum disimpan. Ambil data terbaru, lalu ulangi.';
export const perluCadangan = (s, now) => STORES.some((k) => s[k].size) && (!s.kv.backup || now - s.kv.backup.at > 7 * 86400000);
export const byteGambar = (s) => { let n = 0; for (const g of s.gambar.values()) n += g.ukuran; return n; };
// Nama bagian yang sudah terisi 90 persen atau lebih.
export const hampirPenuh = (s) => [...STORES.filter((k) => s[k].size >= BATAS[k] * 0.9).map((k) => S.NAMA_STORE[k]),
  ...(byteGambar(s) >= S.MAKS_SEMUA_GAMBAR * 0.9 ? ['ukuran gambar'] : [])];
export const gambarDari = (s, untuk, induk) => [...s.gambar.values()].filter((g) => g.untuk === untuk && g.induk === induk)
  .sort((a, b) => (a.sisi === b.sisi ? a.at - b.at || (a.id < b.id ? -1 : 1) : a.sisi === 'sebelum' ? -1 : 1));

function serupa(a, b, abai = []) {
  if (a === b) return true;
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object' || Array.isArray(a) !== Array.isArray(b)) return false;
  return Object.keys({ ...a, ...b }).every((k) => abai.includes(k) || serupa(a[k], b[k]));
}
// Isian bertanda sama: isinya sama berarti ketukan dobel, isinya beda ditolak.
const harusSerupa = (cek) => {
  let ok = false;
  try { ok = cek(); } catch { ok = false; }
  if (!ok) throw new Kembar('Isian ini bertanda sama dengan yang sudah tersimpan (biasanya karena tab digandakan), tetapi isinya berbeda, jadi BELUM disimpan. Periksa dulu yang sudah tersimpan. Kalau isian ini memang tambahan, tekan Simpan sekali lagi.');
};

const pilih = (x, o, label) => (typeof x === 'string' && Object.hasOwn(o, x) ? x : tolak(`${label} belum dipilih.`));
const pilihKosong = (x, o, label) => (x === '' || x === undefined ? '' : pilih(x, o, label));
const tanggal = (d, label) => (hariBenar(d) ? d : tolak(`${label} belum lengkap atau belum benar.`));
const tanggalKosong = (d, label) => (d ? tanggal(d, label) : '');
const daftar = (a) => (Array.isArray(a) ? a : []);
// Baris daftar yang seluruhnya kosong dilewati.
const terisi = (a, kunci) => daftar(a).filter((x) => kunci.some((k) => !kosong(x[k])));
const paling = (a, n, label) => (a.length > n ? tolak(`${label} paling banyak ${n}.`) : a);
// Pilihan di kotak yang belum ditekan Tambahkan tidak boleh hilang diam-diam.
const cekMenggantung = (f) => { if (f.pilihan) tolak('Ada klaim yang sudah dipilih tetapi belum ditambahkan. Tekan "Tambahkan", atau kosongkan pilihannya.'); };

export function createRepo({ db, now = Date.now, newId = idBaru, onChange = () => {}, contoh = false }) {
  let cache = null;
  const hariIni = () => hariDari(now());

  async function muat(t) {
    const rev = (await t.get('kv', 'rev'))?.v || 0;
    if (cache && cache.rev === rev) return cache;
    const s = { rev, rusak: [], kv: {} };
    const semua = await Promise.all(STORES.map((store) => t.all(store)));
    const isi = new Set(await t.keys('berkas'));
    for (const store of STORES) {
      s[store] = new Map();
      for (const row of semua.shift()) {
        if (S.berbentuk(store, row)) s[store].set(row.id, row); else s.rusak.push({ store, row });
      }
    }
    s.rusak.push(...S.lepaskanYatim(s, isi));
    for (const [k, cek] of Object.entries(KV)) {
      const row = await t.get('kv', k);
      if (row === undefined) continue;
      if (cek(row.v)) s.kv[k] = row.v; else s.rusak.push({ store: 'kv', row });
    }
    cache = s;
    return s;
  }
  const baca = () => db.tx('readonly', muat);

  // fn(w, s): w menulis, s isi terbaru (jangan diubah langsung). Kembalikan { hasil, tetap }.
  async function tulis(fn) {
    const patch = [];
    let lama = null;
    let ulang = false;
    const out = await db.tx('readwrite', async (t) => {
      const s = await muat(t);
      lama = s.rev;
      const jumlah = Object.fromEntries(STORES.map((k) => [k, s[k].size]));
      const adaKini = new Map(); // yang ditambah atau dihapus di transaksi ini
      const w = {
        put: async (store, v) => {
          if (STORES.includes(store)) {
            if (!S.berbentuk(store, v)) tolak('Isian belum benar.');
            if (!(adaKini.get(v.id) ?? s[store].has(v.id))) {
              adaKini.set(v.id, true);
              jumlah[store] += 1;
              if (jumlah[store] > BATAS[store]) tolak(`Penyimpanan penuh: paling banyak ${tulisBulat(BATAS[store])} ${S.NAMA_STORE[store]}. Hapus yang tidak dipakai, atau unduh cadangan dulu.`);
            }
          }
          await t.put(store, v); patch.push([store, v.id ?? v.k, v]);
        },
        del: async (store, k) => {
          if (STORES.includes(store) && (adaKini.get(k) ?? s[store].has(k))) { adaKini.set(k, false); jumlah[store] -= 1; }
          await t.del(store, k); patch.push([store, k, undefined]);
        },
        clear: async (store) => { await t.clear(store); ulang = true; },
        putMany: async (store, rows) => { await t.putMany(store, rows); ulang = true; },
        get: t.get,
      };
      const r = await fn(w, s);
      if (r?.tetap) patch.length = 0;
      else await t.put('kv', { k: 'rev', v: s.rev + 1 });
      return r;
    });
    if (out?.tetap) return out.hasil;
    if (ulang || !cache || cache.rev !== lama) cache = null;
    else {
      for (const [store, k, v] of patch) {
        if (store === 'berkas') continue;
        if (store === 'kv') cache.kv[k] = v.v;
        else if (v === undefined) cache[store].delete(k); else cache[store].set(k, v);
      }
      cache.rev = lama + 1;
    }
    onChange();
    return out?.hasil;
  }

  const versi = (ada, v) => { if (!ada || ada.v !== v) tolak(BASI); return ada; };
  const lalu = (d, label) => (d > hariIni() ? tolak(`${label} ${tulisHari(d)} belum tiba.`) : d);
  const nomorBaru = (s, jenis) => {
    let n = s.kv.urut?.[jenis] || 0;
    for (const x of s[jenis].values()) n = Math.max(n, jenis === 'klaim' ? x.kode : x.nomor);
    return n + 1;
  };
  const catatNomor = (w, s, jenis, n) => w.put('kv', { k: 'urut', v: { klaim: 0, panduan: 0, ...s.kv.urut, [jenis]: n } });
  // Klaim yang dipilih: harus ada dan aktif, kecuali memang sudah terpasang sebelumnya.
  const klaimDipilih = (s, id, sudah) => {
    const k = s.klaim.get(id);
    if (!k) tolak('Klaim yang dipilih sudah tidak ada. Pilih lagi.');
    if (k.arsip && !sudah.includes(id)) tolak(`${kodeKlaim(k)} sudah diarsipkan. Pilih klaim lain, atau aktifkan lagi.`);
    return id;
  };

  // ---------- menyusun baris dari isian ----------
  const masaDari = (f, awal, labelAwal, wajib) => {
    const masa = wajib ? pilih(f.masa, S.MASA, 'Masa berlaku') : pilihKosong(f.masa, S.MASA, 'Masa berlaku');
    if (masa !== 'tanggal') return { masa, sampai: '' };
    const sampai = tanggal(f.sampai, 'Tanggal "berlaku sampai"');
    if (sampai < awal) tolak(`Tanggal "berlaku sampai" (${tulisHari(sampai)}) sebelum ${labelAwal} (${tulisHari(awal)}).`);
    return { masa, sampai };
  };
  const SUSUN = {
    bukti(s, f, lama) {
      const jenis = pilih(f.jenis, S.JENIS_BUKTI, 'Jenis bukti');
      const tgl = lalu(tanggal(f.tanggal, 'Tanggal bukti'), 'Tanggal bukti');
      const r = {
        judul: isiTeks(f.judul, P.judul, 'Judul bukti', true), jenis, tautan: isiTautan(f.tautan, P.tautan, 'Tautan sumber'), letak: isiTeks(f.letak, P.letak, 'Letak berkas'),
        tanggal: tgl, ...masaDari(f, tgl, 'tanggal bukti'), izin: Object.hasOwn(S.PERLU_IZIN, jenis) ? pilihKosong(f.izin, S.IZIN, 'Izin pakai') : '', catatan: isiTeks(f.catatan, P.catatan, 'Catatan'),
      };
      if (!r.tautan && !r.letak) tolak('Sumber belum diisi. Tulis tautannya, atau di mana berkasnya disimpan.');
      const pokok = ['judul', 'tautan', 'letak', 'tanggal', 'masa', 'sampai'].some((k) => lama && lama[k] !== r[k]);
      return { ...r, pokok: lama ? lama.pokok + (pokok ? 1 : 0) : 1 };
    },
    klaim(s, f, lama) {
      const kalimat = isiTeks(f.kalimat, P.kalimat, 'Kalimat klaim', true);
      return {
        kode: lama ? lama.kode : nomorBaru(s, 'klaim'), kver: lama ? lama.kver + (lama.kalimat === kalimat ? 0 : 1) : 1, kalimat, produk: isiTeks(f.produk, P.nama, 'Produk', true),
        jenis: pilih(f.jenis, S.JENIS_JANJI, 'Jenis janji'), syarat: isiTeks(f.syarat, P.syarat, 'Syarat'), arsip: lama ? lama.arsip : false, bukti: lama ? lama.bukti : [],
        setuju: lama ? lama.setuju : { pemilik: '', status: 'belum', tanggal: '', masa: '', sampai: '', kalimat: '', syarat: '' },
      };
    },
    materi(s, f, lama) {
      cekMenggantung(f);
      const sudah = lama ? [...lama.klaim, ...lama.alt.map((a) => a.klaim)] : [];
      const r = {
        nama: isiTeks(f.nama, P.nama, 'Nama', true), tempat: isiTeks(f.tempat, P.nama, 'Tempat tayang'), tautan: isiTautan(f.tautan, P.tautan, 'Tautan'), mulai: tanggalKosong(f.mulai, 'Tanggal mulai tayang'), selesai: tanggalKosong(f.selesai, 'Tanggal selesai tayang'),
        pembuka: isiTeks(f.pembuka, P.kalimat, 'Kalimat pembuka'), klaim: paling([...new Set(daftar(f.klaim))], MAKS.klaimMateri, 'Klaim').map((id) => klaimDipilih(s, id, sudah)),
        janji: isiTeks(f.janji, P.kalimat, 'Janji di iklan'), judulHal: isiTeks(f.judulHal, P.kalimat, 'Judul di halaman tujuan'),
      };
      if (r.selesai && !r.mulai) tolak('Tanggal mulai tayang belum diisi, padahal tanggal selesainya ada.');
      if (r.selesai && r.selesai < r.mulai) tolak('Tanggal selesai tayang sebelum tanggal mulai.');
      // Jawaban hanya berlaku untuk dua teks yang dilihat saat menjawab.
      const jawab = pilihKosong(f.sama, S.SAMA, 'Janjinya sama');
      if (jawab && !(r.janji && r.judulHal)) tolak('Isi dulu janji di iklan dan judul di halaman tujuan, baru jawab "janjinya sama?".');
      const dilihat = isiTeks(f.lihatJanji, 1e6, '') === r.janji && isiTeks(f.lihatJudul, 1e6, '') === r.judulHal;
      r.sama = jawab && dilihat ? jawab : '';
      r.alt = [0, 1].map((i) => {
        const a = daftar(f.alt)[i] || {};
        const teks = isiTeks(a.teks, P.kalimat, `Alternatif pembuka ${i + 1}`);
        if (!teks && a.klaim) tolak(`Alternatif pembuka ${i + 1} sudah memilih klaim, tetapi kalimatnya kosong.`);
        if (teks && !a.klaim) tolak(`Alternatif pembuka ${i + 1} belum menaut klaim.`);
        return { teks, klaim: teks ? klaimDipilih(s, a.klaim, sudah) : '' };
      });
      return r;
    },
    naskah(s, f, lama) {
      const sudah = lama ? lama.baris.map((b) => b.klaim) : [];
      return {
        nama: isiTeks(f.nama, P.nama, 'Nama naskah', true), kerangka: pilih(f.kerangka, S.KERANGKA, 'Kerangka'), terbuka: isiTeks(f.terbuka, P.butir, 'Baris keterbukaan'),
        baris: paling(daftar(f.baris), MAKS.baris, 'Baris naskah').map((b, i) => {
          const jenis = pilih(b.jenis, { cerita: 1, klaim: 1 }, `Jenis baris ${i + 1}`);
          return { bagian: isiTeks(b.bagian, P.kecil, `Nama baris ${i + 1}`, true), jenis, teks: jenis === 'cerita' ? isiTeks(b.teks, P.kalimat, `Baris ${i + 1}`) : '', klaim: jenis === 'klaim' && b.klaim ? klaimDipilih(s, b.klaim, sudah) : '' };
        }),
      };
    },
    pesaing: (s, f) => ({
      tanggal: lalu(tanggal(f.tanggal, 'Tanggal dilihat'), 'Tanggal dilihat'), wilayah: isiTeks(f.wilayah, P.nama, 'Wilayah', true), pengiklan: isiTeks(f.pengiklan, P.nama, 'Pengiklan', true), janji: isiTeks(f.janji, P.kalimat, 'Janji', true),
      jenis: pilih(f.jenis, S.JENIS_JANJI, 'Jenis janji'), harga: kosong(f.harga) ? null : isiRupiah(f.harga, 'Harga'), bukti: pilih(f.bukti, S.BUKTI_PESAING, 'Bukti yang ditunjukkan'), tautan: isiTautan(f.tautan, P.tautan, 'Tautan'),
    }),
    karya(s, f) {
      const butir = (t, label) => paling(rapikanBaris(t).split('\n').filter(Boolean), MAKS.butir, label).map((x) => isiTeks(x, P.butir, `Satu butir di "${label}"`));
      const uraian = (k, label) => isiBaris(f[k], P.uraian, label);
      const r = {
        judul: isiTeks(f.judul, P.judul, 'Judul', true), kerja: pilihKosong(f.kerja, S.KERJA, 'Karya sendiri atau tim'), masalah: uraian('masalah', 'Masalah'), batasan: uraian('batasan', 'Batasan'), peran: uraian('peran', 'Peran saya'),
        saya: butir(f.saya, 'Yang saya kerjakan'), orang: butir(f.orang, 'Yang dikerjakan tim atau orang lain'),
        keputusan: paling(terisi(f.keputusan, ['apa', 'alasan']), MAKS.keputusan, 'Keputusan').map((k, i) => ({ apa: isiTeks(k.apa, P.butir, `Keputusan ${i + 1}`, true), alasan: isiTeks(k.alasan, P.catatan, `Alasan keputusan ${i + 1}`) })),
        sebelum: uraian('sebelum', 'Sebelum'), sesudah: uraian('sesudah', 'Sesudah'), tautan: isiTautan(f.tautan, P.tautan, 'Tautan demo'), pelajaran: uraian('pelajaran', 'Pelajaran'),
        klien: isiTeks(f.klien, P.nama, 'Nama klien'), sebut: pilihKosong(f.sebut, S.SEBUT, 'Nama klien boleh disebut'), pengganti: isiTeks(f.pengganti, P.nama, 'Sebutan pengganti'),
      };
      r.hasil = paling(terisi(f.hasil, ['nama', 'sebelum', 'sesudah', 'satuan', 'periode', 'sumber']), MAKS.hasil, 'Hasil').map((h, i) => {
        const x = {
          nama: isiTeks(h.nama, P.nama, `Nama ukuran hasil ${i + 1}`, true), sebelum: kosong(h.sebelum) ? null : isiDesimal(h.sebelum, `Nilai sebelum di hasil ${i + 1}`), sesudah: kosong(h.sesudah) ? null : isiDesimal(h.sesudah, `Nilai sesudah di hasil ${i + 1}`),
          satuan: isiTeks(h.satuan, P.kecil, 'Satuan'), periode: isiTeks(h.periode, P.nama, 'Periode'), sumber: isiTeks(h.sumber, P.butir, 'Sumber hasil'), milik: pilihKosong(h.milik, S.MILIK, 'Milik siapa'),
        };
        if (x.sebelum === null && x.sesudah === null) tolak(`Hasil ${i + 1} (${x.nama}) belum punya angka. Isi nilai sebelum, sesudah, atau keduanya.`);
        return x;
      });
      return r;
    },
  };
  const ABAI = { bukti: ['pokok'], klaim: ['kode', 'kver', 'arsip', 'bukti', 'setuju'] };

  async function simpan(w, s, store, f) {
    const lama = s[store].get(f.id) || null;
    const baru = f.v === undefined || f.v === null;
    if (baru && lama) {
      harusSerupa(() => serupa(lama, SUSUN[store](s, f, null), ['id', 'v', 'at', ...(ABAI[store] || [])]));
      return { tetap: true, hasil: f.id };
    }
    if (!baru) versi(lama, f.v);
    const r = { id: f.id, v: lama ? lama.v + 1 : 1, at: lama ? lama.at : now(), ...SUSUN[store](s, f, lama) };
    if (lama && serupa(lama, r, ['v'])) return { tetap: true, hasil: f.id };
    if (store === 'klaim' && !lama) await catatNomor(w, s, 'klaim', r.kode);
    await w.put(store, r);
    return { hasil: f.id };
  }
  const ubahKlaim = (id, v, fn) => tulis(async (w, s) => {
    const k = versi(s.klaim.get(id), v);
    const r = fn(k, s);
    if (serupa(k, r)) return { tetap: true };
    await w.put('klaim', { ...r, v: k.v + 1 });
    return {};
  });
  const tautkan = (k, s, bukti) => {
    if (!s.bukti.has(bukti)) tolak('Bukti itu sudah tidak ada. Pilih lagi.');
    if (k.bukti.some((t) => t.b === bukti)) return k;
    if (k.bukti.length >= MAKS.taut) tolak(`Satu klaim paling banyak ${MAKS.taut} bukti. Lepas satu dulu.`);
    return { ...k, bukti: [...k.bukti, { b: bukti, nilai: '', kver: 0, pokok: 0 }] };
  };
  const cekRuangGambar = (s, tambah, lepas = 0) => {
    if (byteGambar(s) + tambah - lepas > S.MAKS_SEMUA_GAMBAR) tolak('Ruang gambar penuh (40 MB). Hapus gambar lain dulu.');
  };

  return {
    muat: baca,
    hariIni,

    // ---------- bukti dan klaim ----------
    // tautKe: klaim yang langsung ditautkan (dari tombol "bukti baru untuk klaim ini")
    simpanBukti: (f, tautKe) => tulis(async (w, s) => {
      const r = await simpan(w, s, 'bukti', f);
      if (!tautKe || r.tetap) return r;
      const k = s.klaim.get(tautKe) || tolak('Klaimnya sudah dihapus, jadi bukti ini belum disimpan. Buka Bukti lalu tambahkan dari sana.');
      if (k.bukti.length >= MAKS.taut) tolak(`Satu klaim paling banyak ${MAKS.taut} bukti. Lepas satu dulu.`);
      await w.put('klaim', { ...k, v: k.v + 1, bukti: [...k.bukti, { b: f.id, nilai: '', kver: 0, pokok: 0 }] });
      return r;
    }),
    simpanKlaim: (f) => tulis((w, s) => simpan(w, s, 'klaim', f)),
    taut: (id, v, bukti) => ubahKlaim(id, v, (k, s) => tautkan(k, s, bukti)),
    lepas: (id, v, bukti) => ubahKlaim(id, v, (k) => ({ ...k, bukti: k.bukti.filter((t) => t.b !== bukti) })),
    // pokok: isi bukti yang dilihat pengguna. Kalau sudah lain, jawabannya bukan untuk bukti ini.
    periksa: (id, v, bukti, nilai, pokok) => ubahKlaim(id, v, (k, s) => {
      const b = s.bukti.get(bukti);
      if (!b || b.pokok !== pokok || !k.bukti.some((t) => t.b === bukti)) tolak(BASI);
      if (nilai) pilih(nilai, S.NILAI, 'Jawaban');
      return { ...k, bukti: k.bukti.map((t) => (t.b === bukti ? { b: bukti, nilai, kver: nilai ? k.kver : 0, pokok: nilai ? pokok : 0 } : t)) };
    }),
    // Persetujuan melekat ke kalimat dan syarat yang tertulis saat ini (dijaga lewat versi klaim).
    setuju: (id, v, f) => ubahKlaim(id, v, (k) => {
      const status = pilih(f.status, S.STATUS, 'Status persetujuan');
      const pemilik = isiTeks(f.pemilik, P.nama, 'Pemilik persetujuan', status !== 'belum');
      if (status === 'belum') return { ...k, setuju: { pemilik, status, tanggal: '', masa: '', sampai: '', kalimat: '', syarat: '' } };
      const label = { diminta: 'Tanggal diminta', disetujui: 'Tanggal disetujui', ditolak: 'Tanggal ditolak' }[status];
      const tgl = lalu(tanggal(f.tanggal, label), label);
      return { ...k, setuju: { pemilik, status, tanggal: tgl, ...(status === 'disetujui' ? masaDari(f, tgl, 'tanggal disetujui', true) : { masa: '', sampai: '' }), kalimat: k.kalimat, syarat: k.syarat } };
    }),
    arsipKlaim: (id, v, arsip) => ubahKlaim(id, v, (k) => ({ ...k, arsip })),

    // ---------- materi, naskah, pesaing, karya ----------
    simpanMateri: (f) => tulis((w, s) => simpan(w, s, 'materi', f)),
    simpanNaskah: (f) => tulis((w, s) => simpan(w, s, 'naskah', f)),
    simpanPesaing: (f) => tulis((w, s) => simpan(w, s, 'pesaing', f)),
    simpanKarya: (f) => tulis((w, s) => simpan(w, s, 'karya', f)),

    // ---------- panduan ----------
    // f.boleh: [{ id, kver }] klaim yang dipilih beserta versi kalimat yang dilihat.
    terbitkan: (f) => tulis(async (w, s) => {
      const isi = () => {
        const r = {
          terbuka: isiTeks(f.terbuka, P.butir, 'Keterbukaan hubungan', true), contoh: isiBaris(f.contoh, P.contoh, 'Contoh unggahan'),
          jangan: paling(terisi(f.jangan, ['kalimat', 'alasan']), MAKS.jangan, 'Kalimat yang jangan dipakai').map((x, i) => ({ kalimat: isiTeks(x.kalimat, P.kalimat, `Kalimat jangan dipakai ${i + 1}`, true), alasan: isiTeks(x.alasan, P.butir, `Alasan jangan dipakai ${i + 1}`, true) })),
          koreksi: paling(terisi(f.koreksi, ['sebelum', 'sesudah']), MAKS.koreksi, 'Contoh koreksi').map((x, i) => ({ sebelum: isiTeks(x.sebelum, P.kalimat, `Koreksi ${i + 1}, sebelum`, true), sesudah: isiTeks(x.sesudah, P.kalimat, `Koreksi ${i + 1}, sesudah`, true) })),
          alur: paling(terisi(f.alur, ['langkah', 'siapa', 'lama']), MAKS.alur, 'Langkah persetujuan').map((x, i) => ({ langkah: isiTeks(x.langkah, P.butir, `Langkah ${i + 1}`, true), siapa: isiTeks(x.siapa, P.nama, `Siapa di langkah ${i + 1}`), lama: isiTeks(x.lama, P.kecil, `Lama langkah ${i + 1}`) })),
        };
        if (!adaKeterbukaan(r.terbuka)) tolak('Keterbukaan hubungan harus berupa kalimat.');
        return r;
      };
      const lama = s.panduan.get(f.id);
      if (lama) {
        harusSerupa(() => serupa(lama, isi(), ['id', 'v', 'at', 'nomor', 'tanggal', 'boleh']) && serupa(lama.boleh.map((b) => b.klaim), daftar(f.boleh).map((b) => b.id)));
        return { tetap: true, hasil: f.id };
      }
      cekMenggantung(f);
      const pilihan = paling(daftar(f.boleh), MAKS.boleh, 'Klaim');
      if (!pilihan.length) tolak('Pilih paling sedikit satu klaim yang boleh dipakai.');
      const peta = petaKeadaan(s, hariIni());
      const boleh = pilihan.map(({ id, kver }) => {
        const x = halanganKlaim(s, peta, id);
        if (x.alasan.length) tolak(`${x.kode} belum bisa masuk panduan: ${x.alasan.join(', ')}.`);
        const k = s.klaim.get(id);
        if (k.kver !== kver) tolak(`Kalimat ${x.kode} baru saja berubah. Periksa kalimatnya, lalu pilih lagi.`);
        return { klaim: id, kode: k.kode, kalimat: k.kalimat, syarat: k.syarat, habis: peta.get(id).habis };
      });
      const r = isi();
      const sama = r.jangan.find((x) => boleh.some((b) => kata(b.kalimat).join(' ') === kata(x.kalimat).join(' ')));
      if (sama) tolak(`Kalimat "${sama.kalimat}" ada di daftar boleh dan jangan. Pilih salah satu.`);
      const terlarang = kalimatTerlarang(r, pencariKalimat(s, peta, r.jangan.map((x) => x.kalimat)));
      if (terlarang.length) tolak(`Belum diterbitkan. ${terlarang.join('; ')}. Ganti dulu teksnya.`);
      const sebelumnya = panduanTerbaru(s);
      if (f.baca !== 'ya' && contohPerluDibaca(sebelumnya, boleh, r)) tolak(`Daftar kalimatnya berbeda dari terbitan ${sebelumnya.nomor}. Baca ulang contoh unggahan dan koreksi, lalu pilih "Sudah kubaca ulang".`);
      const nomor = nomorBaru(s, 'panduan');
      await catatNomor(w, s, 'panduan', nomor);
      await w.put('panduan', { id: f.id, v: 1, at: now(), nomor, tanggal: hariIni(), boleh, ...r });
      return { hasil: f.id };
    }),

    // ---------- gambar ----------
    // isi: { data, w, h } dari pengolah gambar. Tanpa isi hanya keterangannya yang diubah.
    simpanGambar: (f, isi) => tulis(async (w, s) => {
      const lama = s.gambar.get(f.id) || null;
      if (f.v === undefined && lama) return { tetap: true, hasil: f.id };
      if (f.v !== undefined) versi(lama, f.v);
      if (!lama && !isi) tolak('Pilih gambarnya dulu.');
      const { untuk, induk } = lama || f;
      const pemilik = s[untuk]?.get(induk) || tolak('Catatan pemilik gambar ini sudah tidak ada.');
      const karya = untuk === 'karya';
      const r = {
        id: f.id, v: lama ? lama.v + 1 : 1, at: lama ? lama.at : now(), untuk, induk, ket: isiTeks(f.ket, P.butir, 'Keterangan gambar'), nama: isiTeks(f.nama, P.judul, 'Nama berkas'),
        izin: karya ? pilih(f.izin, S.IZIN_GAMBAR, 'Izin gambar') : '', sisi: karya ? pilih(f.sisi, S.SISI, 'Sebelum atau sesudah') : '',
        w: isi ? isi.w : lama.w, h: isi ? isi.h : lama.h, ukuran: isi ? isi.data.length : lama.ukuran,
      };
      if (isi && !S.jpegBenar(isi.data)) tolak('Gambar itu tidak bisa disimpan.');
      if (!isi && serupa(lama, r, ['v'])) return { tetap: true, hasil: f.id };
      // satu bukti satu gambar: yang lama diganti
      const ganti = karya ? [] : [...s.gambar.values()].filter((g) => g.untuk === 'bukti' && g.induk === induk && g.id !== f.id);
      if (isi) cekRuangGambar(s, isi.data.length, [...ganti, ...(lama ? [lama] : [])].reduce((a, g) => a + g.ukuran, 0));
      for (const g of ganti) { await w.del('gambar', g.id); await w.del('berkas', g.id); }
      if (ganti.length) await w.put('bukti', { ...pemilik, v: pemilik.v + 1, pokok: pemilik.pokok + 1 });
      await w.put('gambar', r);
      if (isi) await w.put('berkas', { id: f.id, data: isi.data });
      return { hasil: f.id };
    }),
    hapusGambar: (id, v) => tulis(async (w, s) => {
      const g = versi(s.gambar.get(id), v);
      await w.del('gambar', id);
      await w.del('berkas', id);
      const b = g.untuk === 'bukti' ? s.bukti.get(g.induk) : null;
      if (b) await w.put('bukti', { ...b, v: b.v + 1, pokok: b.pokok + 1 });
      return {};
    }),
    byte: (id) => db.tx('readonly', async (t) => (await t.get('berkas', id))?.data || null),

    // ---------- hapus dan urungkan ----------
    hapus: (store, id, v) => tulis(async (w, s) => {
      const row = versi(s[store].get(id), v);
      if (store === 'bukti') {
        const pakai = [...s.klaim.values()].filter((k) => k.bukti.some((t) => t.b === id)).map(kodeKlaim);
        if (pakai.length) tolak(`Bukti ini masih ditautkan ke ${pakai.join(', ')}. Lepas dulu dari klaim itu.`);
      }
      if (store === 'klaim') {
        const p = pemakaiKlaim(s, id);
        if (p.materi.length + p.naskah.length + p.panduan.length) tolak(`${kodeKlaim(row)} sudah dipakai di materi, naskah, atau panduan, jadi tidak bisa dihapus. Arsipkan saja.`);
      }
      const gambar = [];
      if (store === 'bukti' || store === 'karya') {
        for (const g of gambarDari(s, store, id)) {
          gambar.push({ row: g, isi: await w.get('berkas', g.id) });
          await w.del('gambar', g.id);
          await w.del('berkas', g.id);
        }
      }
      await w.del(store, id);
      return { hasil: { store, row, gambar, zaman: s.kv.zaman || 0 } };
    }),
    // Kembalikan yang dihapus, diperiksa terhadap keadaan sekarang. Hasil: pesan tambahan.
    urungkan: ({ store, row, gambar, zaman = 0 }) => tulis(async (w, s) => {
      if ((s.kv.zaman || 0) !== zaman) tolak('Data sudah diganti dari cadangan sesudah ini dihapus, jadi tidak bisa diurungkan. Tekan Tutup.');
      if (s[store].has(row.id)) return { tetap: true, hasil: '' };
      if (s[store].size >= BATAS[store]) tolak(`Tempatnya sudah penuh lagi (${tulisBulat(BATAS[store])} ${S.NAMA_STORE[store]}). Hapus satu yang tidak dipakai, lalu tekan Urungkan lagi.`);
      if (s.gambar.size + gambar.length > BATAS.gambar || byteGambar(s) + gambar.reduce((a, g) => a + g.row.ukuran, 0) > S.MAKS_SEMUA_GAMBAR) tolak('Ruang gambarnya sudah terpakai. Hapus gambar lain dulu, lalu tekan Urungkan lagi.');
      let pesan = '';
      let r = row;
      if (store === 'klaim') {
        const hilang = row.bukti.filter((t) => !s.bukti.has(t.b));
        if (hilang.length) {
          r = { ...row, bukti: row.bukti.filter((t) => s.bukti.has(t.b)) };
          pesan = ` ${hilang.length} bukti yang tadinya tertaut sudah dihapus, jadi tautannya tidak ikut.`;
        }
      } else if (store === 'materi' || store === 'naskah') {
        const ids = store === 'materi' ? [...row.klaim, ...row.alt.map((a) => a.klaim)] : row.baris.map((b) => b.klaim);
        if (ids.some((id) => id && !s.klaim.has(id))) pesan = ' Ada klaim di dalamnya yang sudah dihapus. Pilih klaim lain.';
      }
      await w.put(store, r);
      for (const g of gambar) { await w.put('gambar', g.row); await w.put('berkas', g.isi); }
      return { hasil: pesan };
    }),

    // ---------- cadangan ----------
    // Berkas dibaca lewat transaksi baca saja, jadi tetap keluar walau penyimpanan penuh.
    // Tanda waktu ditulis terpisah dan memakai saat DIBACA, supaya perubahan sesudahnya tidak dianggap ikut.
    cadangan: async () => {
      if (contoh) tolak('Keluar dari contoh dulu untuk mengunduh atau memulihkan cadangan.');
      const at = now();
      const potongan = await db.tx('readonly', async (t) => {
        const s = await muat(t);
        const berkas = new Map((await t.all('berkas')).map((x) => [x.id, x.data]));
        return susunCadangan(s, berkas, at);
      });
      let tanda = true;
      try {
        await tulis(async (w) => { await w.put('kv', { k: 'backup', v: { at } }); return {}; });
      } catch { tanda = false; }
      return { potongan, tanda };
    },
    // p: hasil bacaCadangan. Semua diganti dalam satu transaksi, atau tidak sama sekali.
    pulihkan: (p) => tulis(async (w, s) => {
      if (contoh) tolak('Keluar dari contoh dulu untuk memulihkan cadangan.');
      for (const store of S.SEMUA_STORE) await w.clear(store);
      for (const store of STORES) {
        // versi dinaikkan, supaya isian lama di tab lain tidak dianggap isian terbaru
        await w.putMany(store, [...p.data[store].values()].map((r) => ({ ...r, v: Math.min(1e9, Math.max(r.v, (s[store].get(r.id)?.v || 0) + 1)) })));
      }
      await w.putMany('berkas', [...p.berkas].map(([id, data]) => ({ id, data })));
      if (p.kv.urut) await w.put('kv', { k: 'urut', v: p.kv.urut });
      await w.put('kv', { k: 'zaman', v: (s.kv.zaman || 0) + 1 });
      return {};
    }),
    newId,
  };
}
