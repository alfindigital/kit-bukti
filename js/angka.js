// Angka isian dan tulisannya. Desimal disimpan sebagai bilangan bulat seperseribu, jadi tidak ada galat pecahan.
import { tolak } from './galat.js';

export const MAKS_RP = 1e12;
export const MAKS_DESIMAL = 1e15; // seperseribu, jadi 1 triliun
export const kosong = (t) => String(t ?? '').trim() === '';
const pisah = (s) => s.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
export const tulisBulat = (n) => (n < 0 ? '-' : '') + pisah(String(Math.abs(n)));
export const rupiah = (n) => `Rp${tulisBulat(n)}`;

export function isiRupiah(t, label) {
  const s = String(t ?? '').trim().replace(/^rp\.?\s*/i, '');
  if (!/^(\d+|\d{1,3}(\.\d{3})+)$/.test(s)) tolak(`${label} harus angka rupiah bulat, misalnya 25000 atau 25.000.`);
  const n = Number(s.replace(/\./g, ''));
  if (n > MAKS_RP) tolak(`${label} terlalu besar.`);
  return n;
}
export function isiDesimal(t, label) {
  const s = String(t ?? '').trim();
  if (/^-?\d{1,3}\.\d{3}$/.test(s)) {
    const [a, b] = s.split('.');
    tolak(`${label} "${s}" bisa dibaca dua cara. Tulis ${a}${b} atau ${a},${b.replace(/0+$/, '') || '0'}.`);
  }
  const m = /^(-?)(\d+|\d{1,3}(?:\.\d{3}){2,}|\d{1,3}(?:\.\d{3})+(?=,))(?:,(\d{1,3}))?$/.exec(s);
  if (!m) tolak(`${label} harus angka, misalnya 80 atau 2,5 (koma untuk desimal, paling banyak 3 angka di belakangnya).`);
  const n = Number(m[2].replace(/\./g, '')) * 1000 + Number((m[3] || '').padEnd(3, '0'));
  if (n > MAKS_DESIMAL) tolak(`${label} terlalu besar.`);
  return m[1] && n ? -n : n;
}
const pecahan = (n) => { const f = String(n % 1000).padStart(3, '0').replace(/0+$/, ''); return f ? `,${f}` : ''; };
export const tulisDesimal = (n) => (n < 0 ? '-' : '') + pisah(String(Math.floor(Math.abs(n) / 1000))) + pecahan(Math.abs(n));
// Untuk mengisi kotak ubah: tanpa titik ribuan, jadi selalu bisa dibaca lagi dengan nilai yang sama.
export const isianDesimal = (n) => (n === null ? '' : (n < 0 ? '-' : '') + Math.floor(Math.abs(n) / 1000) + pecahan(Math.abs(n)));

// a / b dalam persen, satu angka di belakang koma, setengah dibulatkan ke atas.
export function tulisPersen(a, b) {
  const x = BigInt(Math.abs(a)) * 1000n, y = BigInt(Math.abs(b));
  const p = (x * 2n + y) / (y * 2n);
  if (p === 0n && a !== 0) return 'kurang dari 0,1%';
  return `${pisah(String(p / 10n))}${p % 10n ? `,${p % 10n}` : ''}%`;
}
