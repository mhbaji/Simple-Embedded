import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buatSimulasi } from '../src/inti/simulasi.js';
import { buatPenghitung } from '../src/inti/analog.js';
import { catatan } from '../src/inti/aturan.js';
import { rangkaianKosong, sambung, tambahKomponen, ubahKomponen } from '../src/inti/rangkaian.js';

const baca = (f) => readFileSync(new URL(f, import.meta.url), 'utf8');
const uno = JSON.parse(baca('../data/uno.json'));
const hitung = buatPenghitung(uno);
const uj = (k, p) => ({ k, p });
const kabel = (...pasangan) => pasangan.reduce((r, [a, b]) => sambung(r, a, b), rangkaianKosong());

// Jalankan per 1 ms, catat apakah pin yang diamati sedang HIGH.
async function contoh(hex, r, kali = 100, pin = 'D13') {
  const sim = buatSimulasi({ hex: baca(hex), board: uno, hitung });
  const hasil = [];
  let terakhir;
  for (let i = 0; i < kali; i++) {
    terakhir = await sim.jalankan(r, JSON.stringify(r), 16000);
    hasil.push(terakhir.keadaan[pin] === 'tinggi' ? 1 : 0);
  }
  return { nyala: hasil.slice(5).reduce((a, b) => a + b, 0) / (kali - 5), hasil, terakhir };
}

test('input ke 5V terbaca HIGH, ke GND terbaca LOW', async () => {
  assert.equal((await contoh('./input-d2.hex', kabel([uj('uno', 'D2'), uj('uno', '5V')]))).nyala, 1);
  assert.equal((await contoh('./input-d2.hex', kabel([uj('uno', 'D2'), uj('uno', 'GND')]))).nyala, 0);
});

test('input mengambang berubah-ubah, tetapi bisa diulang persis', async () => {
  const r = kabel([uj('uno', 'D2'), uj('uno', 'D3')]);
  const a = await contoh('./input-d2.hex', r, 300);
  const b = await contoh('./input-d2.hex', r, 300);
  assert.ok(a.nyala > 0.2 && a.nyala < 0.8, String(a.nyala));
  assert.deepEqual(a.hasil, b.hasil);
  assert.deepEqual(catatan({ board: uno, rangkaian: r, mengambang: a.terakhir.mengambang }).map((c) => c.target), ['D2', 'D3']);
});

test('INPUT_PULLUP: lepas terbaca HIGH, ke GND terbaca LOW', async () => {
  assert.equal((await contoh('./pullup-d2.hex', rangkaianKosong())).nyala, 1);
  assert.equal((await contoh('./pullup-d2.hex', kabel([uj('uno', 'D2'), uj('uno', 'GND')]))).nyala, 0);
});

test('resistor pull-down membuat input stabil LOW', async () => {
  let r = ubahKomponen(tambahKomponen(rangkaianKosong(), 'resistor', 0, 0), 'R1', { nilai: { ohm: 10000 } });
  r = sambung(sambung(r, uj('uno', 'D2'), uj('R1', '1')), uj('R1', '2'), uj('uno', 'GND'));
  const h = await contoh('./input-d2.hex', r);
  assert.equal(h.nyala, 0);
  assert.deepEqual(h.terakhir.mengambang.filter((p) => p === 'D2'), []);
});

test('input melihat perubahan output seketika', async () => {
  const sim = buatSimulasi({ hex: baca('./toggle-baca.hex'), board: uno, hitung });
  const r = kabel([uj('uno', 'D3'), uj('uno', 'D2')]);
  let h;
  for (let i = 0; i < 10; i++) h = await sim.jalankan(r, 'x', 16000);
  assert.equal(h.keadaan.D13, 'tinggi');
});

test('analogRead membaca tegangan pembagi resistor', async () => {
  // 5V - R1 - A0 - R2 - GND
  const bagi = (atas, bawah) => {
    let r = tambahKomponen(tambahKomponen(rangkaianKosong(), 'resistor', 0, 0), 'resistor', 0, 0);
    r = ubahKomponen(r, 'R1', { nilai: { ohm: atas } });
    r = ubahKomponen(r, 'R2', { nilai: { ohm: bawah } });
    for (const [a, b] of [[uj('uno', '5V'), uj('R1', '1')], [uj('R1', '2'), uj('uno', 'A0')], [uj('uno', 'A0'), uj('R2', '1')], [uj('R2', '2'), uj('uno', 'GND')]]) r = sambung(r, a, b);
    return r;
  };
  assert.equal((await contoh('./analog-a0.hex', bagi(1000, 3000), 30, 'D13')).nyala, 1); // 3,75 V
  assert.equal((await contoh('./analog-a0.hex', bagi(1000, 1000), 30, 'D12')).nyala, 1); // 2,5 V
  assert.equal((await contoh('./analog-a0.hex', bagi(3000, 1000), 30, 'D11')).nyala, 1); // 1,25 V
});

test('D1 yang dipakai memberi pemberitahuan', () => {
  const r = kabel([uj('uno', 'D1'), uj('uno', 'D4')]);
  assert.deepEqual(catatan({ board: uno, rangkaian: r }).map((c) => c.target), ['D1']);
});
