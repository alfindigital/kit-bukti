// Keadaan klaim, materi, naskah, dan panduan menurut catatan pengguna pada satu hari. Murni.
// Aplikasi hanya memeriksa kelengkapan catatan. Benar tidaknya klaim tetap urusan manusia.
import { tulisHari, geser } from './tanggal.js';
import { PERLU_IZIN } from './skema.js';
import { kata } from './teks.js';

export const kodeKlaim = (k) => `K${k.kode}`;
// Pemeriksaan melekat ke kalimat klaim dan isi pokok bukti yang dilihat saat itu.
export const nilaiTaut = (klaim, t, b) => (t.nilai === '' ? '' : t.kver === klaim.kver && b && t.pokok === b.pokok ? t.nilai : 'ulang');
// Tanggal "sampai" masih berlaku pada hari itu, habis besoknya.
const masa = (r, hari) => (r.masa === 'tanpa' ? 'berlaku' : r.masa === '' ? 'kosong' : hari <= r.sampai ? 'berlaku' : 'habis');

export function keadaanTaut(klaim, t, b, hari) {
  if (!b) return { t, b: null, masa: 'hilang', periksa: '', izin: false, baik: false };
  const izin = !Object.hasOwn(PERLU_IZIN, b.jenis) || b.izin === 'ada' || b.izin === 'tidakperlu';
  const x = { t, b, masa: masa(b, hari), periksa: nilaiTaut(klaim, t, b), izin };
  x.baik = x.masa === 'berlaku' && x.periksa === 'ya' && izin;
  return x;
}
const PERIKSA = { '': ['belumDiperiksa', 'bukti belum diperiksa'], ulang: ['periksaUlang', 'bukti perlu diperiksa ulang'], sebagian: ['sebagian', 'bukti hanya mendukung sebagian'], tidak: ['tidakMendukung', 'bukti tidak mendukung kalimatnya'] };

// Masalah satu bukti: [[kode, teks]]
function masalahTaut(x) {
  if (x.masa === 'hilang') return [['buktiHilang', 'bukti tertaut tidak ditemukan']];
  if (x.masa === 'habis') return [['kedaluwarsa', `bukti kedaluwarsa (${tulisHari(x.b.sampai)})`]];
  const out = [];
  if (x.masa === 'kosong') out.push(['masaKosong', 'masa berlaku bukti belum diisi']);
  if (PERIKSA[x.periksa]) out.push(PERIKSA[x.periksa]);
  if (!x.izin) out.push(['izin', `izin ${PERLU_IZIN[x.b.jenis]} ${x.b.izin === '' ? 'belum diisi' : 'belum ada'}`]);
  return out;
}

export function alasanSetuju(klaim, hari) {
  const s = klaim.setuju;
  const kalimatLama = s.kalimat !== klaim.kalimat;
  const lama = kalimatLama || s.syarat !== klaim.syarat;
  if (s.status === 'disetujui') {
    const out = [];
    if (kalimatLama) out.push(['kalimatLama', 'disetujui untuk kalimat lama']);
    else if (lama) out.push(['syaratLama', 'disetujui untuk syarat lama']);
    if (hari > s.sampai && s.masa === 'tanggal') out.push(['setujuHabis', `persetujuan kedaluwarsa (${tulisHari(s.sampai)})`]);
    return out;
  }
  if (s.status === 'ditolak') return lama ? [['belumSetuju', 'belum disetujui (yang ditolak kalimat lama)']] : [['ditolak', 'ditolak']];
  if (s.status === 'diminta') return [['belumSetuju', lama ? 'belum disetujui (yang diminta kalimat lama)' : `belum disetujui (diminta ${tulisHari(s.tanggal)})`]];
  return [['belumSetuju', 'belum disetujui']];
}

const kecil = (a, b) => (a === '' ? b : b === '' ? a : a < b ? a : b); // '' = tanpa batas
// { lengkap, alasan: [{ kode, teks, rinci }], catatan: [teks], habis: tanggal terakhir masih lengkap ('' = tanpa batas) }
export function keadaan(klaim, bukti, hari) {
  const taut = klaim.bukti.map((t) => keadaanTaut(klaim, t, bukti.get(t.b), hari));
  const baik = taut.filter((x) => x.baik);
  const alasan = [];
  const catatan = [];
  const tambah = (kode, teks, judul) => {
    const ada = alasan.find((a) => a.teks === teks);
    if (ada) ada.rinci.push(judul); else alasan.push({ kode, teks, rinci: judul ? [judul] : [] });
  };
  const nama = (x) => x.b?.judul || '';
  if (!taut.length) tambah('tanpaBukti', 'belum ada bukti');
  else if (!baik.length) {
    if (taut.every((x) => x.masa === 'habis')) {
      const akhir = taut.map((x) => x.b.sampai).sort().at(-1);
      tambah('semuaHabis', `semua bukti kedaluwarsa (terakhir ${tulisHari(akhir)})`);
    } else {
      for (const x of taut) {
        if (x.masa === 'habis') catatan.push(`${nama(x)}: ${masalahTaut(x)[0][1]}`);
        else for (const [kode, teks] of masalahTaut(x)) tambah(kode, teks, nama(x));
      }
    }
  } else {
    for (const x of taut) if (!x.baik) catatan.push(`${nama(x) || 'Satu bukti'}: ${masalahTaut(x).map((m) => m[1]).join(', ')}`);
  }
  for (const [kode, teks] of alasanSetuju(klaim, hari)) tambah(kode, teks);
  const lengkap = !alasan.length;
  let habis = '';
  if (lengkap) {
    const buktiAkhir = baik.some((x) => x.b.masa === 'tanpa') ? '' : baik.map((x) => x.b.sampai).sort().at(-1);
    habis = kecil(buktiAkhir, klaim.setuju.sampai);
  }
  return { lengkap, alasan, catatan, habis, taut };
}
export const segeraHabis = (x, hari) => x.lengkap && x.habis !== '' && x.habis <= geser(hari, 30);

export const petaKeadaan = (s, hari) => new Map([...s.klaim.values()].map((k) => [k.id, keadaan(k, s.bukti, hari)]));
// Alasan satu klaim belum bisa dipakai di materi, naskah, atau panduan. Kosong = tidak ada.
export function halanganKlaim(s, peta, id) {
  const k = s.klaim.get(id);
  if (!k) return { kode: 'Klaim', alasan: ['klaimnya tidak ditemukan'] };
  return { kode: kodeKlaim(k), alasan: [...peta.get(id).alasan.map((a) => a.teks), ...(k.arsip ? ['klaimnya sudah diarsipkan'] : [])] };
}
export const layak = (s, peta, id) => !halanganKlaim(s, peta, id).alasan.length;

// ---------- materi ----------
export const klaimMateri = (m) => [...new Set([...m.klaim, ...m.alt.map((a) => a.klaim).filter(Boolean)])];
export const tayang = (m, hari) => (!m.mulai ? 'belum dijadwalkan' : hari < m.mulai ? 'akan tayang' : m.selesai && hari > m.selesai ? 'selesai' : 'sedang tayang');
export const halanganMateri = (s, peta, m) => klaimMateri(m).map((id) => halanganKlaim(s, peta, id)).filter((x) => x.alasan.length);
export const terpengaruh = (s, peta, hari) => [...s.materi.values()].filter((m) => tayang(m, hari) === 'sedang tayang')
  .map((m) => ({ m, halangan: halanganMateri(s, peta, m) })).filter((x) => x.halangan.length);

export const pemakaiKlaim = (s, id) => ({
  materi: [...s.materi.values()].filter((m) => klaimMateri(m).includes(id)),
  naskah: [...s.naskah.values()].filter((n) => n.baris.some((b) => b.klaim === id)),
  panduan: [...s.panduan.values()].filter((p) => p.boleh.some((b) => b.klaim === id)),
});

// Banyak materi dan naskah yang memakai tiap klaim, dihitung sekali jalan untuk daftar.
export function jumlahPemakai(s) {
  const n = new Map();
  const catat = (ids) => { for (const id of new Set(ids)) if (id) n.set(id, (n.get(id) || 0) + 1); };
  for (const m of s.materi.values()) catat(klaimMateri(m));
  for (const x of s.naskah.values()) catat(x.baris.map((b) => b.klaim));
  return n;
}

// ---------- kalimat klaim di teks bebas ----------
// Mencari kalimat klaim yang belum lengkap, atau versi lamanya, di contoh unggahan, koreksi, dan baris cerita.
// Hanya kalimat yang sama persis kata-katanya. Kalimat terpanjang menang, dan yang boleh dipakai tidak ikut disebut.
const dasarKalimat = new WeakMap();
// kata pertama -> kalimatnya, yang terpanjang dulu
function susunAwal(m) {
  const awal = new Map();
  for (const x of m.values()) { if (awal.has(x.k[0])) awal.get(x.k[0]).push(x); else awal.set(x.k[0], [x]); }
  for (const l of awal.values()) l.sort((a, b) => b.k.length - a.k.length);
  return awal;
}
// "50%" dan "50 persen" sama, tetapi beda dari "50 ribu"
const kataKalimat = (t) => kata(t.replace(/%/g, ' persen '));
const kutip = (t) => { const a = [...t]; return `"${a.length > 80 ? `${a.slice(0, 80).join('')}...` : t}"`; };
function kalimatDikenal(s, peta) {
  if (dasarKalimat.has(peta)) return dasarKalimat.get(peta);
  const m = new Map(), ingat = new Map();
  // kalimat yang sama muncul di banyak terbitan: dipecah sekali saja
  const pecah = (t) => { if (!ingat.has(t)) ingat.set(t, kataKalimat(t)); return ingat.get(t); };
  const catat = (kalimat, sebab) => { const k = pecah(kalimat); if (k.length) m.set(k.join(' '), { k, sebab: sebab && `${sebab}: ${kutip(kalimat)}` }); };
  for (const p of s.panduan.values()) for (const b of p.boleh) catat(b.kalimat, `kalimat lama K${b.kode}`);
  for (const k of s.klaim.values()) catat(k.setuju.kalimat, `kalimat lama ${kodeKlaim(k)}`);
  const siap = (k) => layak(s, peta, k.id);
  for (const k of s.klaim.values()) if (!siap(k)) catat(k.kalimat, `kalimat ${kodeKlaim(k)} yang belum lengkap`);
  for (const k of s.klaim.values()) if (siap(k)) catat(k.kalimat, '');
  dasarKalimat.set(peta, { awal: susunAwal(m), pecah });
  return dasarKalimat.get(peta);
}
export function pencariKalimat(s, peta, jangan = [], bolehJuga = []) {
  const { awal, pecah } = kalimatDikenal(s, peta);
  const khusus = new Map();
  const catat = (l, sebab) => { for (const x of l) { const k = pecah(x); if (k.length) khusus.set(k.join(' '), { k, sebab: sebab && `${sebab}: ${kutip(x)}` }); } };
  catat(bolehJuga, '');
  catat(jangan, 'kalimat yang jangan dipakai');
  const awalKhusus = susunAwal(khusus);
  return (teks) => {
    const t = kataKalimat(teks), out = new Set();
    const cocok = (peta2, i) => peta2.get(t[i])?.find((c) => c.k.every((w, n) => t[i + n] === w));
    for (let i = 0; i < t.length;) {
      const a = cocok(awalKhusus, i), b = cocok(awal, i);
      // sama panjang berarti kalimat yang sama: daftar milik panduan ini yang menang
      const x = a && (!b || a.k.length >= b.k.length) ? a : b;
      if (x?.sebab) out.add(x.sebab);
      i += x ? x.k.length : 1;
    }
    return [...out];
  };
}
// Teks bebas di panduan: [letak, isi]. "Sebelum" di koreksi memang contoh yang salah, jadi tidak diperiksa.
const teksPanduan = (p) => [['Keterbukaan hubungan', p.terbuka], ['Contoh unggahan', p.contoh], ...p.koreksi.map((k, i) => [`Koreksi ${i + 1}, sesudah`, k.sesudah]), ...p.alur.map((a, i) => [`Langkah ${i + 1}`, a.langkah])];
export const kalimatTerlarang = (p, cari) => teksPanduan(p).flatMap(([letak, t]) => cari(t).map((x) => `${letak} memuat ${x}`));
// Contoh ditulis untuk daftar kalimat terbitan sebelumnya. Kalau daftarnya berubah, orang harus membaca ulang contohnya.
export const contohPerluDibaca = (lama, boleh, p) => !!lama && !!(p.contoh.trim() || p.koreksi.some((k) => k.sebelum || k.sesudah))
  && lama.boleh.some((b) => !boleh.some((x) => x.klaim === b.klaim && x.kalimat === b.kalimat && x.syarat === b.syarat));
export const panduanTerbaru = (s) => [...s.panduan.values()].sort((a, b) => b.nomor - a.nomor)[0] || null;

// ---------- naskah ----------
const JANJI = /\d|%|(?:^|[^\p{L}\p{N}])(?:paling|nomor satu|terbaik|termurah|tercepat|terlaris|dijamin|garansi|bergaransi|pasti|gratis|persen|selalu berhasil)(?![\p{L}\p{N}])/iu;
export const mungkinJanji = (teks) => JANJI.test(teks);
export const TANYA_JANJI = 'Kalimat ini memuat janji? Kalau ya, jadikan klaim.';
export const adaKeterbukaan = (t) => /\p{L}{2}/u.test(t);
// Dipakai berulang untuk daftar naskah: disusun sekali per keadaan data.
const simpanan = new WeakMap();
function pencariNaskah(s, peta) {
  if (!simpanan.has(peta)) simpanan.set(peta, pencariKalimat(s, peta));
  return simpanan.get(peta);
}
export function alasanNaskah(s, peta, n) {
  const out = [];
  if (!adaKeterbukaan(n.terbuka)) out.push('baris keterbukaan hubungan belum ada');
  const cari = pencariNaskah(s, peta);
  for (const x of cari(n.terbuka)) out.push(`baris keterbukaan memuat ${x}`);
  n.baris.forEach((b, i) => {
    if (b.jenis !== 'klaim') {
      for (const x of cari(b.teks)) out.push(`baris ${i + 1} (${b.bagian}) memuat ${x}`);
      return;
    }
    if (!b.klaim) { out.push(`baris ${i + 1} (${b.bagian}) belum memilih klaim`); return; }
    const x = halanganKlaim(s, peta, b.klaim);
    if (x.alasan.length) out.push(`${x.kode}: ${x.alasan.join(', ')}`);
  });
  if (!n.baris.some((b) => b.teks || b.klaim)) out.push('naskahnya masih kosong');
  return [...new Set(out)];
}

// ---------- panduan ----------
// Terbitan tidak pernah berubah. Yang diperiksa: apakah klaim di dalamnya masih sama dan masih lengkap.
export function perluTerbitanBaru(s, peta, p) {
  const out = [];
  for (const b of p.boleh) {
    const k = s.klaim.get(b.klaim);
    const x = halanganKlaim(s, peta, b.klaim);
    const alasan = [...x.alasan];
    if (k && k.kalimat !== b.kalimat) alasan.push('kalimatnya sudah diubah');
    if (k && k.syarat !== b.syarat) alasan.push('syaratnya sudah diubah');
    const kini = peta.get(b.klaim)?.habis;
    if (!x.alasan.length && kini && (!b.habis || kini < b.habis)) alasan.push(`sekarang hanya berlaku sampai ${tulisHari(kini)}`);
    if (alasan.length) out.push(`K${b.kode}: ${alasan.join(', ')}`);
  }
  // kalimat di daftar terbitan ini sudah diperiksa di atas; yang dicari di sini klaim lain dan kalimat yang dilarang
  out.push(...kalimatTerlarang(p, pencariKalimat(s, peta, p.jangan.map((x) => x.kalimat), p.boleh.map((b) => b.kalimat))));
  return out;
}

// ---------- iklan pesaing ----------
const hitungPer = (rows, kunci) => {
  const m = new Map();
  for (const r of rows) {
    const label = r[kunci], k = label.toLocaleLowerCase('id');
    if (m.has(k)) m.get(k).n += 1; else m.set(k, { label, n: 1 });
  }
  return [...m.values()].sort((a, b) => b.n - a.n || a.label.localeCompare(b.label, 'id'));
};
export function rekapPesaing(rows) {
  const harga = rows.map((r) => r.harga).filter((x) => x !== null).sort((a, b) => a - b);
  const n = harga.length;
  return {
    n: rows.length, jenis: hitungPer(rows, 'jenis'), wilayah: hitungPer(rows, 'wilayah'),
    harga: n ? { n, min: harga[0], tengah: Math.round((harga[Math.floor((n - 1) / 2)] + harga[Math.floor(n / 2)]) / 2), maks: harga[n - 1] } : null,
    bukti: { ada: rows.filter((r) => r.bukti === 'ada').length, tidak: rows.filter((r) => r.bukti === 'tidak').length, taklihat: rows.filter((r) => r.bukti === 'taklihat').length },
  };
}
export const batasRekap = (n) => `Dari ${n} iklan yang kamu catat, bukan gambaran seluruh pasar.`;
