// Menampilkan susunan dokumen (js/dok.js) di halaman. Yang berkelas "dok" itulah yang tercetak.
import { h, tautanLuar } from './ui.js';
import { tampilGambar } from './gambar.js';

// gambar: baris gambar studi kasus. cetak=false: pratinjau yang belum boleh dicetak.
export function dokDom(dok, gambar = [], cetak = true) {
  return h('article', { class: cetak ? 'dok' : 'dok dok--tahan', 'aria-label': cetak ? 'Isi dokumen' : 'Pratinjau, belum bisa diekspor' }, dok.map((b) => {
    // judul dokumen turun satu tingkat, karena h1 milik halaman
    if (b.j === 'h1') return h('h2', { class: 'dok-judul' }, b.t);
    if (b.j === 'h2') return h('h3', {}, b.t);
    if (b.j === 'ul') return h('ul', {}, b.l.map((x) => h('li', {}, x)));
    if (b.j === 'tautan') return h('p', {}, tautanLuar(b.t));
    if (b.j === 'gambar') { const g = gambar.find((x) => x.id === b.id); return g ? h('figure', {}, tampilGambar(g, b.t), b.t ? h('figcaption', {}, b.t) : null) : null; }
    if (b.j === 'tegas') return h('p', { class: 'baris-teks' }, h('b', {}, b.t));
    return h('p', { class: b.j === 'kecil' ? 'hint' : 'baris-teks' }, b.label ? h('b', {}, `${b.label}: `) : null, b.t);
  }));
}
export async function cetakDok() {
  await Promise.all([...document.querySelectorAll('.dok img')].map((el) => el.decode().catch(() => {})));
  window.print();
}
