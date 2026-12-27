import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buatChip } from '../src/inti/chip.js';
import { buatPenghitung } from '../src/inti/analog.js';
import { periksa } from '../src/inti/aturan.js';

const baca = (f) => readFileSync(new URL(f, import.meta.url), 'utf8');
const uno = JSON.parse(baca('../data/uno.json'));
const led = JSON.parse(baca('../data/led-merah.json'));
const d13 = uno.pin.find((p) => p.nomor === 13);
const arus = buatPenghitung(uno, led);

test('blink: pin D13 menyala 500 ms lalu mati 500 ms', () => {
  const chip = buatChip(baca('./blink-d13.hex'), uno, d13);
  const sampel = [];
  for (let i = 0; i < 20; i++) sampel.push(chip.jalankan(1_600_000).tinggi); // per 100 ms
  assert.ok(sampel.slice(1, 5).every((v) => v > 0.99), String(sampel));
  assert.ok(sampel.slice(6, 10).every((v) => v < 0.01), String(sampel));
  assert.ok(sampel.slice(11, 15).every((v) => v > 0.99), String(sampel));
});

test('dengan resistor 220 ohm: arus aman, tanpa peringatan', async () => {
  const mA = await arus('tinggi', 220);
  assert.ok(mA > 9 && mA < 15, String(mA));
  assert.deepEqual(periksa({ board: uno, led, pin: d13, arusPuncakmA: mA }), []);
});

test('tanpa resistor: arus berlebih, peringatan merah pada LED dan pin', async () => {
  const mA = await arus('tinggi', 0);
  assert.ok(mA > 40, String(mA));
  const p = periksa({ board: uno, led, pin: d13, arusPuncakmA: mA });
  assert.deepEqual(p.map((x) => x.target), ['led', 'pin']);
});

test('pin rendah, lepas, dan pull-up tidak menyalakan LED', async () => {
  assert.ok((await arus('rendah', 220)) < 0.001);
  assert.equal(await arus('lepas', 220), 0);
  assert.ok((await arus('pullup', 220)) < 0.2);
});
