// Tes acak: ribuan langkah dibandingkan dengan penghitung lugu yang tidak memakai kode aplikasi.
// Penghitung lugu mencatat kejadian (apa yang diubah sesudah dijawab) dan memakai nomor hari, bukan teks tanggal.
import test from 'node:test';
import assert from 'node:assert/strict';
import { dunia } from './bantu.js';
import { petaKeadaan, terpengaruh, segeraHabis, jumlahPemakai } from '../js/hitung.js';

function acak(benih) { let x = benih >>> 0; return () => { x = (x + 0x6d2b79f5) >>> 0; let t = x; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const BULAN = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
// nomor hari sejak 1 Jan 2027 -> teks, dihitung dengan mengurangi panjang bulan (2027 dan 2026 bukan kabisat)
function teksHari(n) {
  let y = 2027, m = 0, d = n;
  while (d < 0) { m -= 1; if (m < 0) { m = 11; y -= 1; } d += BULAN[m]; }
  while (d >= BULAN[m]) { d -= BULAN[m]; m += 1; if (m > 11) { m = 0; y += 1; } }
  return `${y}-${String(m + 1).padStart(2, '0')}-${String(d + 1).padStart(2, '0')}`;
}

// ---------- penghitung lugu ----------
function luguKlaim(k, bukti, hari) {
  const sebab = new Set();
  let sampai = Infinity;
  if (k.taut.length === 0) sebab.add('tanpaBukti');
  else {
    let bagus = 0, habis = 0, terjauh = -Infinity;
    const cacat = new Set();
    for (const t of k.taut) {
      const b = bukti.get(t.b);
      if (b.akhir !== null && b.akhir < hari) { habis += 1; continue; }
      let oke = true;
      if (b.akhir === null) { cacat.add('masaKosong'); oke = false; }
      if (!t.jawab) { cacat.add('belumDiperiksa'); oke = false; } else if (t.berubah) { cacat.add('periksaUlang'); oke = false; } else if (t.jawab === 'sebagian') { cacat.add('sebagian'); oke = false; } else if (t.jawab === 'tidak') { cacat.add('tidakMendukung'); oke = false; }
      if ((b.jenis === 'testimoni' || b.jenis === 'foto') && !(b.izin === 'ada' || b.izin === 'tidakperlu')) { cacat.add('izin'); oke = false; }
      if (oke) { bagus += 1; if (b.akhir > terjauh) terjauh = b.akhir; }
    }
    if (bagus === 0) { if (habis === k.taut.length) sebab.add('semuaHabis'); else for (const c of cacat) sebab.add(c); } else sampai = terjauh;
  }
  const s = k.setuju;
  if (s.status === 'disetujui') {
    if (s.kalimat !== k.kalimat) sebab.add('kalimatLama'); else if (s.syarat !== k.syarat) sebab.add('syaratLama');
    if (s.akhir < hari) sebab.add('setujuHabis');
    if (s.akhir < sampai) sampai = s.akhir;
  } else if (s.status === 'ditolak' && s.kalimat === k.kalimat && s.syarat === k.syarat) sebab.add('ditolak');
  else sebab.add('belumSetuju');
  return { sebab: [...sebab].sort(), sampai };
}
function luguTerpengaruh(materi, klaim, bukti, hari) {
  const out = [];
  for (const m of materi.values()) {
    if (m.mulai === null || hari < m.mulai || (m.selesai !== null && hari > m.selesai)) continue;
    let kena = false;
    for (const id of m.klaim) { const k = klaim.get(id); if (k.arsip || luguKlaim(k, bukti, hari).sebab.length) kena = true; }
    if (kena) out.push(m.id);
  }
  return out.sort();
}

async function satu(benih, langkah) {
  const r = acak(benih);
  const int = (n) => Math.floor(r() * n);
  const salah = (a) => a[int(a.length)];
  const w = dunia(teksHari(20));
  let hari = 20;
  const bukti = new Map(), klaim = new Map(), materi = new Map();
  let dicek = 0, lengkap = 0, kena = 0;
  const masa = (awal) => { const p = int(4); return p === 0 ? { masa: 'tanpa', sampai: '', akhir: Infinity } : p === 1 ? { masa: '', sampai: '', akhir: null } : (() => { const n = awal + int(40); return { masa: 'tanggal', sampai: teksHari(n), akhir: n }; })(); };
  const kunciBukti = (b) => [b.judul, b.letak, b.tgl, b.masa, b.sampai].join('|');
  const buat = {
    async bukti() {
      const tgl = hari - int(20), m = masa(tgl);
      const b = { judul: `B${int(3)}`, letak: `L${int(2)}`, tgl, ...m, jenis: salah(['uji', 'testimoni', 'foto']), izin: salah(['', 'ada', 'belum', 'tidakperlu', 'ada']) };
      const id = await w.bukti({ judul: b.judul, letak: b.letak, tanggal: teksHari(tgl), masa: m.masa, sampai: m.sampai, jenis: b.jenis, izin: b.izin });
      bukti.set(id, b);
    },
    async klaim() {
      const k = { kalimat: `Kalimat ${int(3)}`, syarat: salah(['', 'S']), taut: [], arsip: false, setuju: { status: 'belum' } };
      const id = await w.klaim({ kalimat: k.kalimat, syarat: k.syarat });
      klaim.set(id, k);
    },
    async ubahBukti() {
      if (!bukti.size) return;
      const id = salah([...bukti.keys()]), b = bukti.get(id);
      const baru = { ...b };
      const apa = int(5);
      if (apa === 0) baru.judul = `B${int(3)}`;
      if (apa === 1) baru.letak = `L${int(2)}`;
      if (apa === 2) baru.izin = salah(['', 'ada', 'belum']);
      if (apa === 3) Object.assign(baru, masa(b.tgl));
      const izinDipakai = baru.jenis === 'uji' ? '' : baru.izin;
      await w.ubah('bukti', id, { judul: baru.judul, letak: baru.letak, izin: izinDipakai, masa: baru.masa, sampai: baru.sampai, catatan: `c${int(3)}` });
      if (kunciBukti(b) !== kunciBukti(baru)) for (const k of klaim.values()) for (const t of k.taut) if (t.b === id) t.berubah = true;
      bukti.set(id, baru);
    },
    async ubahKlaim() {
      if (!klaim.size) return;
      const id = salah([...klaim.keys()]), k = klaim.get(id);
      const kalimat = r() < 0.5 ? k.kalimat : `Kalimat ${int(3)}`, syarat = r() < 0.7 ? k.syarat : salah(['', 'S']);
      await w.ubah('klaim', id, { kalimat, syarat, produk: `P${int(3)}` });
      if (kalimat !== k.kalimat) for (const t of k.taut) t.berubah = true;
      Object.assign(k, { kalimat, syarat });
    },
    async taut() {
      if (!klaim.size || !bukti.size) return;
      const id = salah([...klaim.keys()]), k = klaim.get(id), b = salah([...bukti.keys()]);
      if (k.taut.some((t) => t.b === b) || k.taut.length >= 10) return;
      await w.taut(id, b, '');
      k.taut.push({ b, jawab: '', berubah: false });
    },
    async jawab() {
      const l = [...klaim].flatMap(([id, k]) => k.taut.map((t) => [id, t]));
      if (!l.length) return;
      const [id, t] = salah(l), nilai = salah(['ya', 'ya', 'ya', 'ya', 'sebagian', 'tidak', '']);
      await w.repo.periksa(id, (await w.get('klaim', id)).v, t.b, nilai, (await w.get('bukti', t.b)).pokok);
      Object.assign(t, { jawab: nilai, berubah: false });
    },
    async lepas() {
      const l = [...klaim].filter(([, k]) => k.taut.length);
      if (!l.length || r() < 0.6) return;
      const [id, k] = salah(l), t = salah(k.taut);
      await w.repo.lepas(id, (await w.get('klaim', id)).v, t.b);
      k.taut = k.taut.filter((x) => x !== t);
    },
    async setuju() {
      if (!klaim.size) return;
      const id = salah([...klaim.keys()]), k = klaim.get(id), status = salah(['disetujui', 'disetujui', 'disetujui', 'diminta', 'ditolak', 'belum']);
      const tgl = hari - int(10);
      let m = masa(tgl);
      if (m.akhir === null) m = { masa: 'tanpa', sampai: '', akhir: Infinity };
      await w.setuju(id, { status, tanggal: teksHari(tgl), masa: m.masa, sampai: m.sampai });
      k.setuju = { status, kalimat: k.kalimat, syarat: k.syarat, akhir: m.akhir };
    },
    async arsip() {
      if (!klaim.size || r() < 0.6) return;
      const id = salah([...klaim.keys()]), k = klaim.get(id);
      k.arsip = !k.arsip;
      await w.repo.arsipKlaim(id, (await w.get('klaim', id)).v, k.arsip);
    },
    async materi() {
      const aktif = [...klaim].filter(([, k]) => !k.arsip).map(([id]) => id);
      const pilih = aktif.filter(() => r() < 0.3).slice(0, 5);
      const alt = aktif.length && r() < 0.3 ? salah(aktif) : '';
      const mulai = r() < 0.2 ? null : hari - 10 + int(25), selesai = mulai === null || r() < 0.4 ? null : mulai + int(20);
      const id = await w.materi({ mulai: mulai === null ? '' : teksHari(mulai), selesai: selesai === null ? '' : teksHari(selesai), klaim: pilih, alt: alt ? [{ teks: 'Pembuka', klaim: alt }] : [] });
      materi.set(id, { id, mulai, selesai, klaim: alt ? [...pilih, alt] : pilih });
    },
    // beberapa langkah sekaligus seperti pengguna yang sedang membereskan satu klaim
    async bereskan() {
      if (!klaim.size) return;
      const id = salah([...klaim.keys()]), k = klaim.get(id);
      for (const t of k.taut) {
        await w.repo.periksa(id, (await w.get('klaim', id)).v, t.b, 'ya', (await w.get('bukti', t.b)).pokok);
        Object.assign(t, { jawab: 'ya', berubah: false });
      }
      const akhir = r() < 0.5 ? Infinity : hari + int(50);
      await w.setuju(id, { tanggal: teksHari(hari), masa: akhir === Infinity ? 'tanpa' : 'tanggal', sampai: akhir === Infinity ? '' : teksHari(akhir) });
      k.setuju = { status: 'disetujui', kalimat: k.kalimat, syarat: k.syarat, akhir };
    },
    async hari() { hari += int(4); w.ke(teksHari(hari)); },
  };
  const nama = Object.keys(buat).filter((x) => x !== 'materi');
  for (let i = 0; i < langkah; i += 1) {
    const pilih = i < 8 ? (i % 2 ? 'klaim' : 'bukti') : r() < 0.05 ? 'materi' : r() < 0.2 ? 'bereskan' : salah(nama.filter((x) => (x === 'klaim' ? klaim.size < 7 : x === 'bukti' ? bukti.size < 9 : true)));
    await buat[pilih]();
    if (!(i % 20)) {
      const n = jumlahPemakai(await w.s());
      for (const id of klaim.keys()) assert.equal(n.get(id) || 0, [...materi.values()].filter((m) => m.klaim.includes(id)).length);
    }
    const s = i % 10 ? await w.s() : await w.lain().muat(); // kadang lewat tab lain, tanpa ingatan
    for (const n of [hari, hari + int(45)]) {
      const teks = teksHari(n), peta = petaKeadaan(s, teks);
      assert.equal(peta.size, klaim.size);
      for (const [id, k] of klaim) {
        const x = peta.get(id), l = luguKlaim(k, bukti, n);
        const jejak = `benih ${benih} langkah ${i} (${pilih}) klaim ${id} hari ${teks}`;
        assert.deepEqual([...new Set(x.alasan.map((a) => a.kode))].sort(), l.sebab, jejak);
        assert.equal(x.lengkap, l.sebab.length === 0, jejak);
        assert.equal(x.habis, l.sebab.length || l.sampai === Infinity ? '' : teksHari(l.sampai), jejak);
        assert.equal(segeraHabis(x, teks), !l.sebab.length && l.sampai - n <= 30, jejak);
        dicek += 1;
        if (x.lengkap) lengkap += 1;
      }
      const t = terpengaruh(s, peta, teks).map((x) => x.m.id).sort();
      assert.deepEqual(t, luguTerpengaruh(materi, klaim, bukti, n), `benih ${benih} langkah ${i} terpengaruh ${teks}`);
      kena += t.length;
    }
  }
  return { dicek, lengkap, kena };
}

test('keadaan klaim dan materi terpengaruh sama dengan penghitung lugu di riwayat acak', async () => {
  const total = { dicek: 0, lengkap: 0, kena: 0 };
  for (let b = 1; b <= 60; b += 1) { const x = await satu(b * 7919, 120); for (const k of Object.keys(total)) total[k] += x[k]; }
  // supaya tes ini tidak lulus karena hampir semua klaimnya kosong
  assert.ok(total.dicek > 50000, JSON.stringify(total));
  assert.ok(total.lengkap > total.dicek * 0.05, JSON.stringify(total));
  assert.ok(total.kena > 1000, JSON.stringify(total));
});
