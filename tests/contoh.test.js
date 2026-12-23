// Data contoh: isinya sesuai yang dijanjikan, dan semua dibuat lewat jalur simpan biasa.
import test from 'node:test';
import assert from 'node:assert/strict';
import { dunia } from './bantu.js';
import { isiContoh } from '../js/contoh.js';
import { petaKeadaan, terpengaruh, alasanNaskah, perluTerbitanBaru } from '../js/hitung.js';
import { penahan } from '../js/karya.js';
import { gambarDari } from '../js/repo.js';

for (const hari of ['2027-02-05', '2028-02-29', '2026-12-31']) {
  test(`contoh pada ${hari}`, async () => {
    const w = dunia(hari);
    await isiContoh(w.repo, w.now);
    const s = await w.s();
    const peta = petaKeadaan(s, hari);
    const kode = [...s.klaim.values()].map((k) => peta.get(k.id).alasan.map((a) => a.kode));
    assert.deepEqual(kode, [[], ['semuaHabis'], ['tanpaBukti', 'belumSetuju'], [], ['sebagian', 'izin', 'belumSetuju'], []]);
    assert.equal(s.naskah.size, 3);
    assert.equal(s.pesaing.size, 15);
    assert.equal(s.karya.size, 1);
    assert.deepEqual([...s.naskah.values()].map((n) => alasanNaskah(s, peta, n).length), [0, 1, 1]);
    assert.equal(terpengaruh(s, peta, hari).length, 1);
    const [k] = s.karya.values();
    assert.equal(k.kerja, 'tim');
    assert.deepEqual(penahan(k, gambarDari(s, 'karya', k.id)), []);
    assert.deepEqual(perluTerbitanBaru(s, peta, [...s.panduan.values()][0]), []);
  });
}
