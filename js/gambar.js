// Gambar: diperiksa, diperkecil, dan disimpan ulang lewat canvas. Data lokasi di berkas aslinya ikut hilang.
import { tolak } from './galat.js';
import { h } from './ui.js';
import { app } from './ctx.js';
import { MAKS_GAMBAR, SISI_GAMBAR } from './skema.js';

const BUKAN = 'Berkas itu bukan gambar JPEG, PNG, atau WebP.';
const RUSAK = 'Gambar itu rusak atau tidak bisa dibuka browser ini.';
function dikenal(d) {
  const s = String.fromCharCode(...d);
  return s.startsWith('\u00ff\u00d8\u00ff') || s.startsWith('\u0089PNG\r\n\u001a\n') || (s.startsWith('RIFF') && s.slice(8, 12) === 'WEBP');
}
const jadiJpeg = (c, mutu) => new Promise((ok) => { c.toBlob(ok, 'image/jpeg', mutu); });

export async function olahGambar(file) {
  if (file.size > 50000000) tolak('Berkas gambar lebih dari 50 MB. Perkecil dulu.');
  let awal;
  try { awal = new Uint8Array(await file.slice(0, 12).arrayBuffer()); } catch { tolak('Berkas tidak bisa dibaca. Pilih lagi.'); }
  if (!dikenal(awal)) tolak(BUKAN);
  let bmp;
  try { bmp = await createImageBitmap(file, { imageOrientation: 'from-image' }); } catch { tolak(RUSAK); }
  try {
    let skala = Math.min(1, SISI_GAMBAR / Math.max(bmp.width, bmp.height));
    for (let coba = 0; coba < 8; coba += 1) {
      const c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(bmp.width * skala));
      c.height = Math.max(1, Math.round(bmp.height * skala));
      const g = c.getContext('2d');
      if (!g) tolak('Browser ini tidak bisa mengolah gambar.');
      g.fillStyle = '#ffffff'; // bagian tembus pandang jadi putih
      g.fillRect(0, 0, c.width, c.height);
      g.imageSmoothingQuality = 'high';
      g.drawImage(bmp, 0, 0, c.width, c.height);
      for (const mutu of [0.86, 0.75, 0.62]) {
        const b = await jadiJpeg(c, mutu);
        if (!b || b.type !== 'image/jpeg') tolak('Browser ini tidak bisa menyimpan ulang gambar.');
        if (b.size <= MAKS_GAMBAR) return { data: new Uint8Array(await b.arrayBuffer()), w: c.width, h: c.height };
      }
      skala *= 0.75;
    }
  } finally { bmp.close(); }
  return tolak('Gambar itu tidak bisa diperkecil sampai 500 KB. Pakai gambar lain.');
}

// Alamat sementara (blob:) per gambar, dibuat sekali lalu dipakai ulang.
let alamat = new Map();
export function lupakanGambar() {
  for (const p of alamat.values()) p.then((u) => u && URL.revokeObjectURL(u));
  alamat = new Map();
}
function alamatGambar(g) {
  const k = `${g.id}:${g.v}:${g.ukuran}`;
  if (!alamat.has(k)) alamat.set(k, app.repo.byte(g.id).then((d) => (d ? URL.createObjectURL(new Blob([d], { type: 'image/jpeg' })) : ''), () => ''));
  return alamat.get(k);
}
export function tampilGambar(g, alt) {
  const el = h('img', { alt: alt || 'Gambar tanpa keterangan', width: g.w, height: g.h, class: 'foto' });
  alamatGambar(g).then((u) => { if (u) el.src = u; else el.replaceWith(h('p', { class: 'problem' }, 'Gambar ini tidak bisa dibaca dari penyimpanan.')); });
  return el;
}
