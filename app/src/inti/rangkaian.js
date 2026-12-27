// Isi rangkaian: komponen dan kabel. Semua fungsi mengembalikan salinan baru.
import { ambilKomponen } from './registri.js';

export const PIN_BOARD = [
  'D13', 'D12', 'D11', 'D10', 'D9', 'D8', 'D7', 'D6', 'D5', 'D4', 'D3', 'D2', 'D1', 'D0',
  'A0', 'A1', 'A2', 'A3', 'A4', 'A5', '5V', 'GND',
];
const JARAK_PIN = 16;
export const BOARD = { id: 'uno', x: 30, y: 16, lebar: 130, tinggi: JARAK_PIN * PIN_BOARD.length + 40 };

export const rangkaianKosong = () => ({ komponen: [], kabel: [] });

export function rangkaianContoh() {
  return {
    komponen: [
      { id: 'R1', jenis: 'resistor', x: 260, y: 60, putar: 0, nilai: { ohm: 220 } },
      { id: 'LED1', jenis: 'led-merah', x: 420, y: 50, putar: 0, nilai: {} },
    ],
    kabel: [
      { dari: { k: 'uno', p: 'D13' }, ke: { k: 'R1', p: '1' } },
      { dari: { k: 'R1', p: '2' }, ke: { k: 'LED1', p: 'A' } },
      { dari: { k: 'LED1', p: 'K' }, ke: { k: 'uno', p: 'GND' } },
    ],
  };
}

export function tambahKomponen(r, jenis, x, y) {
  const def = ambilKomponen(jenis);
  let n = 1;
  while (r.komponen.some((k) => k.id === def.awalan + n)) n++;
  const baru = { id: def.awalan + n, jenis, x, y, putar: 0, nilai: { ...def.nilaiBawaan } };
  return { ...r, komponen: [...r.komponen, baru] };
}

// Salinan komponen (beserta nilainya) dengan id baru, digeser sedikit.
export function gandakanKomponen(r, asal) {
  const dasar = tambahKomponen(r, asal.jenis, asal.x + 20, asal.y + 40);
  const baru = dasar.komponen.at(-1);
  return ubahKomponen(dasar, baru.id, { putar: asal.putar, nilai: { ...asal.nilai } });
}

export function ubahKomponen(r, id, ubahan) {
  return { ...r, komponen: r.komponen.map((k) => (k.id === id ? { ...k, ...ubahan } : k)) };
}

export function hapusKomponen(r, id) {
  return {
    komponen: r.komponen.filter((k) => k.id !== id),
    kabel: r.kabel.filter((w) => w.dari.k !== id && w.ke.k !== id),
  };
}

const sama = (a, b) => a.k === b.k && a.p === b.p;

export function sambung(r, dari, ke) {
  if (sama(dari, ke)) return r;
  const ada = r.kabel.some((w) => (sama(w.dari, dari) && sama(w.ke, ke)) || (sama(w.dari, ke) && sama(w.ke, dari)));
  return ada ? r : { ...r, kabel: [...r.kabel, { dari, ke }] };
}

export const hapusKabel = (r, i) => ({ ...r, kabel: r.kabel.filter((_, n) => n !== i) });

export function posisiPin(r, ref) {
  if (ref.k === 'uno') {
    return { x: BOARD.x + BOARD.lebar, y: BOARD.y + 36 + JARAK_PIN * PIN_BOARD.indexOf(ref.p) };
  }
  const k = r.komponen.find((c) => c.id === ref.k);
  const def = ambilKomponen(k.jenis);
  const pin = def.pin.find((p) => p.nama === ref.p);
  // putar di sekitar titik tengah, kelipatan 90 derajat
  const cx = def.lebar / 2;
  const cy = def.tinggi / 2;
  const rad = (k.putar * Math.PI) / 180;
  const dx = pin.x - cx;
  const dy = pin.y - cy;
  return {
    x: k.x + cx + Math.round(dx * Math.cos(rad) - dy * Math.sin(rad)),
    y: k.y + cy + Math.round(dx * Math.sin(rad) + dy * Math.cos(rad)),
  };
}
