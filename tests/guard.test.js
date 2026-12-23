// Aturan keras proyek, diperiksa otomatis.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const read = (p) => readFileSync(new URL(p, root), 'utf8');
const list = (dir) => readdirSync(new URL(`${dir}/`, root)).map((f) => `${dir}/${f}`);
const js = list('js');
const all = [...js, ...list('css'), ...list('tests'), ...list('tools'), 'index.html', 'sw.js', 'manifest.webmanifest', '_headers', 'README.md', 'package.json', 'LICENSE'];
const LOGIC = ['angka', 'tanggal', 'teks', 'hitung', 'karya', 'dok', 'dokumen', 'skema', 'repo', 'cadangan', 'ekspor', 'db', 'contoh', 'galat'];

test('tidak ada innerHTML, eval, penulisan HTML mentah, atau atribut style', () => {
  for (const f of js) assert.doesNotMatch(read(f), /innerHTML|outerHTML|insertAdjacentHTML|DOMParser|document\.write|\beval\(|new Function|[{,]\s*style:|setAttribute\(['"]style|\.style\b|srcdoc|createContextualFragment/, f);
});
test('HTML hanya disusun di js/dok.js, dan setiap teks pengguna di sana lewat esc()', () => {
  for (const f of js) if (f !== 'js/dok.js') assert.doesNotMatch(read(f), /['"`]<(?:p|div|h1|img|a|ul|li)\b/, f);
  const html = read('js/dok.js');
  const isi = html.slice(html.indexOf('export function keHtml'));
  assert.doesNotMatch(isi, /\$\{b\.t\}|\$\{b\.label\}|\$\{judul\}|\$\{x\}/);
  assert.doesNotMatch(isi, /<script|onclick|onerror/i);
});
test('tidak ada em dash atau emoji', () => {
  for (const f of all) assert.ok(!read(f).includes('\u2014'), f);
  for (const f of [...js, 'index.html', 'README.md']) assert.doesNotMatch(read(f), /\p{Extended_Pictographic}/u, f);
});
test('aplikasi tidak memakai kata putusan', () => {
  for (const f of [...js, 'index.html', 'manifest.webmanifest']) assert.doesNotMatch(read(f), /\b(terbukti|aman|sah|lolos|terverifikasi|disahkan|tersertifikasi)\b/i, f);
  // penilaian selalu disebut menurut catatan pengguna, dan tidak ada tanda centang
  assert.match(read('js/view-klaim.js'), /Lengkap menurut catatanmu/);
  for (const f of [...js, ...list('css')]) assert.doesNotMatch(read(f), /[\u2713\u2714\u2705]|\\27(13|14|05)/i, f);
});
test('tidak ada pasal atau aturan hukum, dan tidak ada kalimat sebab-akibat', () => {
  for (const f of js) assert.doesNotMatch(read(f), /\b(pasal|undang-undang|UU No|BPOM|BPJPH|peraturan menteri|berkat (saya|kerja))\b/i, f);
  assert.match(read('js/view-klaim.js'), /aturan yang berlaku untuk jenis produkmu/);
});
test('tidak ada permintaan jaringan ke luar', () => {
  for (const f of [...js, ...list('css'), 'index.html', 'manifest.webmanifest']) {
    const teks = read(f);
    assert.deepEqual(teks.match(/https?:\/\/[^\s'"`)$\\]+/g) || [], [], f);
    assert.doesNotMatch(teks, /XMLHttpRequest|sendBeacon|WebSocket|EventSource|\bfetch\(|@import|url\(|wa\.me|t\.me\//, f);
  }
});
test('tautan pengguna hanya lewat tautanLuar yang memeriksa http/https dan memasang rel', () => {
  assert.match(read('js/ui.js'), /tautanLuar = .*tautanBenar\(url\).*rel: 'noopener noreferrer'/);
  for (const f of js) assert.doesNotMatch(read(f), /href: (?!x?url\b)[a-z]+\.tautan/, f);
});
test('CSP ketat di halaman dan header', () => {
  const want = "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' blob: data:; connect-src 'self'; manifest-src 'self'; worker-src 'self'; base-uri 'none'; form-action 'none'; object-src 'none'";
  assert.ok(read('index.html').includes(`content="${want}"`));
  assert.doesNotMatch(read('index.html'), /<script(?![^>]*src=)|\son\w+=|\sstyle=|unsafe-/);
  assert.ok(read('_headers').includes(`Content-Security-Policy: ${want}; frame-ancestors 'none'`));
});
test('tidak ada dependensi', () => {
  const pkg = JSON.parse(read('package.json'));
  assert.equal(pkg.dependencies, undefined);
  assert.equal(pkg.devDependencies, undefined);
});
test('service worker menyimpan semua berkas aplikasi', () => {
  const sw = read('sw.js');
  for (const f of [...js, ...list('css'), 'manifest.webmanifest', ...list('icons'), './']) assert.ok(sw.includes(`'${f}'`), f);
  assert.doesNotMatch(sw, /'[^']*index\.html'/);
  for (const [, f] of sw.matchAll(/'((?:js|css|icons)\/[^']+)'/g)) assert.ok(existsSync(new URL(f, root)), f);
  assert.ok(sw.includes("startsWith('kit-bukti-')"));
});
const impor = (src) => [...src.matchAll(/^import\s*\{([^}]*)\}\s*from\s*'\.\/([^']+)';/gm)].map((m) => [m[1].split(',').map((x) => x.trim()).filter(Boolean), m[2]]);
test('setiap nama yang diimpor memang diekspor dan memang dipakai', () => {
  for (const f of js) {
    const isi = read(f).replace(/^import .*$/gm, '');
    for (const [names, from] of impor(read(f))) {
      const src = read(`js/${from}`);
      const lewat = [...src.matchAll(/^export\s*\{([^}]*)\}/gm)].flatMap((m) => m[1].split(',').map((x) => x.trim()));
      for (const x of names) {
        const [n, alias] = x.split(/\s+as\s+/);
        assert.ok(lewat.includes(n) || new RegExp(`export\\s+(async\\s+)?(function\\*?|const|let|class)\\s+${n}\\b`).test(src), `${f} mengimpor ${n} dari ${from}`);
        assert.ok(new RegExp(`\\b${alias || n}\\b`).test(isi), `${f} mengimpor ${n} tetapi tidak memakainya`);
      }
    }
  }
});
test('setiap nama ekspor modul lain yang dipakai memang diimpor', () => {
  const semua = new Map();
  for (const f of js) for (const [, n] of read(f).matchAll(/^export\s+(?:async\s+)?(?:function\*?|const|let|class)\s+(\w+)/gm)) semua.set(n, f);
  for (const f of js) {
    const src = read(f).replace(/\/\/.*$/gm, '').replace(/'[^'\n]*'|`[^`$\n]*`/g, "''");
    const punya = new Set([...read(f).matchAll(/(?:const|let|function\*?|class)\s+(\w+)/g)].map((m) => m[1]));
    for (const [, names] of src.matchAll(/^(?:import|export)\s*\{([^}]*)\}/gm)) for (const n of names.split(',')) punya.add(n.trim().split(/\s+as\s+/).at(-1));
    for (const [n, asal] of semua) {
      if (asal === f || punya.has(n) || n.length < 4) continue;
      assert.doesNotMatch(src, new RegExp(`(^|[^.\\w'])${n}\\(`), `${f} memakai ${n} (dari ${asal}) tanpa mengimpor`);
    }
  }
});
test('logika murni tidak menyentuh halaman', () => {
  for (const f of LOGIC) assert.doesNotMatch(read(`js/${f}.js`), /\bdocument\.|\bwindow\.|localStorage\.|sessionStorage|from '\.\/(ui|ctx|view-|form|gambar|dok-dom)/, f);
});
test('sasaran ketuk minimal 44px', () => {
  const css = read('css/style.css');
  for (const [k, n] of [['\\.btn', '48px; min-width: 48px'], ['\\.btn--small', '44px; min-width: 44px'], ['input, select, textarea', '48px'], ['\\.tabs a', '56px'], ['summary', '44px'], ['\\.nama', '44px; min-width: 44px'], ['\\.kalimat', '44px; min-width: 44px'], ['\\.centang', '44px'], ['\\.sub a', '46px; min-width: 44px'], ['\\.luar', '44px; min-width: 44px']]) {
    assert.match(css, new RegExp(`(^|\\n)${k} \\{[^}]*min-height: ${n}`), k);
  }
});
test('warna teks cukup kontras (AA) di tema terang dan gelap', () => {
  const css = read('css/style.css');
  const tema = (sel) => Object.fromEntries([...css.slice(css.indexOf(sel)).split('}')[0].matchAll(/--([\w-]+):\s*(#[0-9a-f]{6})/g)].map((m) => [m[1], m[2]]));
  const lum = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
    .reduce((a, c, i) => a + c * [0.2126, 0.7152, 0.0722][i], 0);
  const rasio = (a, b) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05);
  const gelap = tema(':root[data-theme="gelap"]');
  assert.deepEqual(tema(':root:not([data-theme="terang"])'), gelap, 'dua blok gelap harus sama');
  for (const t of [tema(':root {'), gelap]) {
    for (const [a, b] of [['ink', 'bg'], ['ink', 'surface'], ['muted', 'bg'], ['muted', 'surface'], ['muted', 'note-bg'], ['on-primary', 'primary'], ['bad', 'bg'], ['bad', 'surface'], ['bad', 'bad-bg'], ['ink', 'bad-bg'], ['ink', 'note-bg'], ['on-stabilo', 'stabilo'], ['on-stabilo', 'warn-bg']]) {
      assert.ok(rasio(t[a], t[b]) >= 4.5, `${a} di ${b}: ${rasio(t[a], t[b]).toFixed(2)}`);
    }
    for (const b of ['bg', 'surface']) assert.ok(rasio(t.fokus, t[b]) >= 3, `fokus di ${b}`);
  }
});
