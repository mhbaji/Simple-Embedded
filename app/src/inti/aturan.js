// Peringatan merah. Komponen tidak dirusak; peringatan hilang setelah diperbaiki.
import { ambilKomponen } from './registri.js';

const ARUS_MAKS_DAYA_MA = 500; // batas sumber USB

export function periksa({ board, rangkaian, puncak }) {
  const daftar = [];
  for (const k of rangkaian.komponen) {
    const batas = ambilKomponen(k.jenis).arusAmanmA;
    const mA = puncak.led[k.id] ?? 0;
    if (batas && mA > batas) {
      daftar.push({ target: k.id, pesan: `Arus ${k.id} ${mA.toFixed(0)} mA, batas aman ${batas} mA. Pasang atau perbesar resistor.` });
    }
  }
  for (const [pin, mA] of Object.entries(puncak.pin)) {
    if (mA > board.arusMaksPinmA) {
      daftar.push({ target: pin, pesan: `Arus pin ${pin} ${mA.toFixed(0)} mA, melewati maksimum ${board.arusMaksPinmA} mA. Pin bisa rusak.` });
    } else if (mA > board.arusAmanPinmA) {
      daftar.push({ target: pin, pesan: `Arus pin ${pin} ${mA.toFixed(0)} mA, di atas batas aman ${board.arusAmanPinmA} mA.` });
    }
  }
  if (puncak.daya > ARUS_MAKS_DAYA_MA) {
    daftar.push({ target: '5V', pesan: `Arus dari pin 5V ${puncak.daya.toFixed(0)} mA. Kemungkinan 5V terhubung singkat ke GND.` });
  }
  return daftar;
}

export function gabungPuncak(a, b) {
  const maks = (x, y) => {
    const h = { ...x };
    for (const [k, v] of Object.entries(y)) h[k] = Math.max(h[k] ?? 0, v);
    return h;
  };
  return { led: maks(a.led, b.led), pin: maks(a.pin, b.pin), daya: Math.max(a.daya, b.daya) };
}

export const puncakKosong = () => ({ led: {}, pin: {}, daya: 0 });
