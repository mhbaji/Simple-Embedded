import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buatChip } from '../src/inti/chip.js';
import { buatPenghitung } from '../src/inti/analog.js';
import { periksa } from '../src/inti/aturan.js';
import { rangkaianContoh, tambahKomponen, sambung, ubahKomponen, hapusKomponen, rangkaianKosong } from '../src/inti/rangkaian.js';
import { keTeks, dariTeks } from '../src/inti/proyek.js';

const baca = (f) => readFileSync(new URL(f, import.meta.url), 'utf8');
const uno = JSON.parse(baca('../data/uno.json'));
const hitung = buatPenghitung(uno);
const keadaan = (ubah = {}) => ({ ...Object.fromEntries(uno.pin.map((p) => [p.nama, 'lepas'])), ...ubah });
const d13 = keadaan({ D13: 'tinggi' });
const cek = (r, h) => periksa({ board: uno, rangkaian: r, puncak: h }).map((x) => x.target);
const uj = (k, p) => ({ k, p });

test('blink: pin D13 menyala 500 ms lalu mati 500 ms', () => {
  const chip = buatChip(baca('./blink-d13.hex'), uno);
  const d13ke = uno.pin.findIndex((p) => p.nama === 'D13');
  const nyala = [];
  for (let i = 0; i < 20; i++) {
    let sisa = 1_600_000; // 100 ms
    let tinggi = 0;
    while (sisa > 0) {
      const menyala = chip.keadaan().split(',')[d13ke] === 'tinggi';
      const n = chip.jalankan(sisa);
      if (menyala) tinggi += n;
      sisa -= n;
    }
    nyala.push(tinggi / 1_600_000);
  }
  assert.ok(nyala.slice(1, 5).every((v) => v > 0.99), String(nyala));
  assert.ok(nyala.slice(6, 10).every((v) => v < 0.01), String(nyala));
  assert.ok(nyala.slice(11, 15).every((v) => v > 0.99), String(nyala));
});

test('LED dengan 220 ohm: arus aman', async () => {
  const r = rangkaianContoh();
  const h = await hitung(r, d13);
  assert.ok(h.led.LED1 > 9 && h.led.LED1 < 15, String(h.led.LED1));
  assert.deepEqual(cek(r, h), []);
});

test('resistor 0 ohm: peringatan pada LED dan pin', async () => {
  const r = ubahKomponen(rangkaianContoh(), 'R1', { nilai: { ohm: 0 } });
  assert.deepEqual(cek(r, await hitung(r, d13)), ['LED1', 'D13']);
});

test('LED terbalik tidak menyala', async () => {
  let r = rangkaianContoh();
  r = { ...r, kabel: [r.kabel[0], { dari: uj('R1', '2'), ke: uj('LED1', 'K') }, { dari: uj('LED1', 'A'), ke: uj('uno', 'GND') }] };
  assert.ok(Math.abs((await hitung(r, d13)).led.LED1) < 0.001);
});

test('tanpa GND rangkaian tidak bekerja', async () => {
  const r = rangkaianContoh();
  const h = await hitung({ ...r, kabel: r.kabel.slice(0, 2) }, d13);
  assert.ok(Math.abs(h.led.LED1) < 0.001);
});

test('dua LED paralel berbagi satu resistor: arus terbagi', async () => {
  let r = tambahKomponen(rangkaianContoh(), 'led-merah', 0, 0);
  r = sambung(sambung(r, uj('R1', '2'), uj('LED2', 'A')), uj('LED2', 'K'), uj('uno', 'GND'));
  const h = await hitung(r, d13);
  assert.ok(Math.abs(h.led.LED1 - h.led.LED2) < 0.01 && h.led.LED1 > 4 && h.led.LED1 < 8, JSON.stringify(h));
});

test('5V terhubung singkat ke GND diberi peringatan', async () => {
  const r = sambung(rangkaianKosong(), uj('uno', '5V'), uj('uno', 'GND'));
  assert.deepEqual(cek(r, await hitung(r, keadaan())), ['5V']);
});

test('dua pin output berlawanan yang disambung diberi peringatan', async () => {
  const r = sambung(rangkaianKosong(), uj('uno', 'D2'), uj('uno', 'D3'));
  const h = await hitung(r, keadaan({ D2: 'tinggi', D3: 'rendah' }));
  assert.deepEqual(cek(r, h), ['D2', 'D3']);
});

test('hapus komponen ikut menghapus kabelnya', () => {
  const r = hapusKomponen(rangkaianContoh(), 'R1');
  assert.equal(r.komponen.length, 1);
  assert.equal(r.kabel.length, 1);
});

test('simpan lalu buka proyek menghasilkan isi yang sama', () => {
  const isi = { kode: 'void setup(){} void loop(){}', rangkaian: rangkaianContoh() };
  assert.deepEqual(dariTeks(keTeks(isi)), isi);
});

test('file proyek rusak ditolak', () => {
  const r = rangkaianContoh();
  r.komponen[0].id = 'R1 0 0\n.include x';
  assert.throws(() => dariTeks(keTeks({ kode: '', rangkaian: r })), /tidak lengkap/);
  assert.throws(() => dariTeks('bukan json'), /rusak/);
  assert.throws(() => dariTeks('{"a":1}'), /bukan file proyek/);
});
