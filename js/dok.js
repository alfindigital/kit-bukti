// Satu susunan dokumen, tiga keluaran: Markdown, teks polos, dan berkas HTML mandiri. Murni.
// Blok: { j: 'h1' | 'h2' | 'p' | 'tegas' | 'kecil' | 'ul' | 'tautan' | 'gambar', t, l, label, id }
const md = (s) => s.replace(/[\\`*[\]<>]/g, '\\$&').replace(/(^|[^\p{L}\p{N}])_|_(?![\p{L}\p{N}])/gu, (x) => x.replace('_', '\\_'))
  .replace(/^(\s*)([#+\-=~|])/gm, '$1\\$2').replace(/^(\s*\d+)([.)])/gm, '$1\\$2');
const barisMd = (s) => md(s).replace(/\n\n/g, '\u0000').replace(/\n/g, '  \n').replace(/\u0000/g, '\n\n');

// Keluaran teks tanpa gambar: judul yang isinya hanya gambar ikut dibuang, supaya tidak ada judul kosong.
const tanpaGambar = (dok) => dok.filter((b) => b.j !== 'gambar').filter((b, i, l) => b.j !== 'h2' || (l[i + 1] && l[i + 1].j !== 'h2'));
export function keMarkdown(dok) {
  const out = [];
  for (const b of tanpaGambar(dok)) {
    if (b.j === 'h1') out.push(`# ${md(b.t)}`);
    else if (b.j === 'h2') out.push(`## ${md(b.t)}`);
    else if (b.j === 'ul') out.push(b.l.map((x) => `- ${md(x).replace(/\n+/g, ' ')}`).join('\n'));
    else if (b.j === 'tautan') out.push(`<${b.t.replace(/</g, '%3C').replace(/>/g, '%3E')}>`);
    else if (b.j === 'tegas') out.push(`**${md(b.t)}**`);
    else out.push(`${b.label ? `**${md(b.label)}:** ` : ''}${barisMd(b.t)}`);
  }
  return `${out.join('\n\n')}\n`;
}
export function kePolos(dok) {
  const out = [];
  for (const b of tanpaGambar(dok)) {
    if (b.j === 'ul') out.push(b.l.map((x) => `- ${x}`).join('\n'));
    else if (b.j === 'h2') out.push(b.t.toUpperCase());
    else out.push(`${b.label ? `${b.label}: ` : ''}${b.t}`);
  }
  return `${out.join('\n\n')}\n`;
}

const GANTI = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => GANTI[c]);
const GAYA = `body{margin:0;background:#fff;color:#17171b;font:17px/1.55 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;overflow-wrap:anywhere}
main{max-width:720px;margin:0 auto;padding:24px 16px 48px}
h1{font-size:1.9rem;line-height:1.2;margin:0 0 12px}h2{font-size:1.2rem;margin:28px 0 6px;padding-top:10px;border-top:2px solid #17171b}
p{margin:8px 0;white-space:pre-line}ul{margin:8px 0;padding-left:22px}li{margin:4px 0}
figure{margin:12px 0}img{max-width:100%;height:auto;border:1px solid #c9c9cf}figcaption,.kecil{color:#55555e;font-size:.92rem}
@page{size:A4 portrait;margin:15mm}@media print{body{font-size:11pt}main{padding:0;max-width:none}figure,li{break-inside:avoid}h2{break-after:avoid}img{max-height:100mm;width:auto}}`;
// gambar: Map id -> base64 JPEG. Gambar yang tidak ada di peta tidak ditulis sama sekali.
export function keHtml(dok, judul, gambar = new Map()) {
  const isi = dok.map((b) => {
    const label = b.label ? `<b>${esc(b.label)}:</b> ` : '';
    if (b.j === 'h1' || b.j === 'h2') return `<${b.j}>${esc(b.t)}</${b.j}>`;
    if (b.j === 'ul') return `<ul>${b.l.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`;
    if (b.j === 'tautan') return `<p><a href="${esc(b.t)}" rel="noopener noreferrer">${esc(b.t)}</a></p>`;
    if (b.j === 'gambar') return gambar.has(b.id) ? `<figure><img src="data:image/jpeg;base64,${gambar.get(b.id)}" width="${b.w}" height="${b.h}" alt="${esc(b.t)}">${b.t ? `<figcaption>${esc(b.t)}</figcaption>` : ''}</figure>` : '';
    if (b.j === 'tegas') return `<p><b>${esc(b.t)}</b></p>`;
    return `<p${b.j === 'kecil' ? ' class="kecil"' : ''}>${label}${esc(b.t)}</p>`;
  }).filter(Boolean).join('\n');
  return `<!doctype html>\n<html lang="id">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n<title>${esc(judul)}</title>\n<style>${GAYA}</style>\n</head>\n<body>\n<main>\n${isi}\n</main>\n</body>\n</html>\n`;
}
