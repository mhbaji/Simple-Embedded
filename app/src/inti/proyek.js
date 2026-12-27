// Format file proyek (.seproj): JSON berisi kode dan rangkaian.
import { ambilKomponen } from './registri.js';
import { PIN_BOARD } from './rangkaian.js';

export const VERSI = 1;

export const keTeks = ({ kode, rangkaian }) =>
  JSON.stringify({ aplikasi: 'simple-embedded', versi: VERSI, board: 'arduino-uno', kode, rangkaian }, null, 2) + '\n';

export function dariTeks(teks) {
  let d;
  try {
    d = JSON.parse(teks);
  } catch {
    throw new Error('File proyek rusak (bukan JSON).');
  }
  if (d?.aplikasi !== 'simple-embedded') throw new Error('Ini bukan file proyek Simple Embedded.');
  if (d.versi > VERSI) throw new Error('Proyek dibuat dengan versi aplikasi yang lebih baru.');
  const r = d.rangkaian;
  const rusak = () => new Error('Isi rangkaian di file proyek tidak lengkap.');
  if (typeof d.kode !== 'string' || !Array.isArray(r?.komponen) || !Array.isArray(r?.kabel)) throw rusak();
  const ids = new Set();
  for (const k of r.komponen) {
    if (!ambilKomponen(k.jenis)) throw new Error(`Komponen "${k.jenis}" belum tersedia. Mungkin perlu add-on.`);
    // id dipakai di netlist, jadi hanya huruf dan angka
    if (!/^[A-Z]+[0-9]+$/.test(k.id) || ids.has(k.id) || !Number.isFinite(k.x) || !Number.isFinite(k.y) || !k.nilai) throw rusak();
    if (k.jenis === 'resistor' && !(Number.isFinite(k.nilai.ohm) && k.nilai.ohm >= 0)) throw rusak();
    ids.add(k.id);
  }
  const pinAda = (ref) => {
    if (ref?.k === 'uno') return PIN_BOARD.includes(ref.p);
    const k = r.komponen.find((c) => c.id === ref?.k);
    return !!k && ambilKomponen(k.jenis).pin.some((p) => p.nama === ref.p);
  };
  if (!r.kabel.every((w) => pinAda(w.dari) && pinAda(w.ke))) throw rusak();
  return { kode: d.kode, rangkaian: r };
}
