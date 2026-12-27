import { test } from 'node:test';
import assert from 'node:assert/strict';
import { uraiPesan } from '../src/inti/pesan.js';

test('pesan compiler diurai menjadi baris dan kolom', () => {
  const teks = `sketch.ino: In function 'void setup()':
sketch.ino:4:3: error: 'pinMod' was not declared in this scope
   pinMod(13, OUTPUT);
sketch.ino:9:1: warning: unused variable 'x' [-Wunused-variable]
Error during build: exit status 1`;
  assert.deepEqual(uraiPesan(teks), [
    { baris: 4, kolom: 3, jenis: 'error', pesan: "'pinMod' was not declared in this scope" },
    { baris: 9, kolom: 1, jenis: 'warning', pesan: "unused variable 'x' [-Wunused-variable]" },
  ]);
});

test('path panjang Windows di depan sketch.ino tetap dikenali', () => {
  const d = uraiPesan('C:\\Users\\a\\Temp\\x\\sketch\\sketch.ino:2:5: error: expected \';\'\r\n');
  assert.deepEqual(d, [{ baris: 2, kolom: 5, jenis: 'error', pesan: "expected ';'" }]);
});
