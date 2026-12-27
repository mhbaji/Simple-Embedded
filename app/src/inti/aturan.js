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
  const total = Object.values(puncak.pin).reduce((a, b) => a + b, 0);
  if (total > board.arusMaksTotalmA) {
    daftar.push({ target: 'chip', pesan: `Total arus semua pin ${total.toFixed(0)} mA, maksimum chip ${board.arusMaksTotalmA} mA.` });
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

// Bukan bahaya, hanya pemberitahuan.
export function catatan({ board, rangkaian, mengambang = [] }) {
  const dipakai = new Set(rangkaian.kabel.flatMap((w) => [w.dari, w.ke]).filter((r) => r.k === 'uno').map((r) => r.p));
  const daftar = Object.entries(board.pinKhusus).filter(([p]) => dipakai.has(p)).map(([p, pesan]) => ({ target: p, pesan }));
  for (const p of mengambang) {
    if (dipakai.has(p)) {
      daftar.push({ target: p, pesan: `${p} mengambang: nilainya berubah-ubah. Pasang resistor pull-up atau pull-down, atau pakai INPUT_PULLUP.` });
    }
  }
  return daftar;
}
