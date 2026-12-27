// Daftar komponen. Inti dan add-on mendaftar lewat pintu yang sama.
import resistor from '../../data/resistor.json' with { type: 'json' };
import ledMerah from '../../data/led-merah.json' with { type: 'json' };

const komponen = new Map();

// spice(id, [node...], nilai, def) -> { baris: [...], model?: '...' }
export function daftarkanKomponen(def, spice) {
  if (komponen.has(def.id)) throw new Error(`Komponen ${def.id} sudah terdaftar`);
  komponen.set(def.id, { ...def, rakit: spice });
}

export const ambilKomponen = (id) => komponen.get(id);
export const semuaKomponen = () => [...komponen.values()];

daftarkanKomponen(resistor, (id, [a, b], nilai) => ({
  baris: [`R${id} ${a} ${b} ${nilai.ohm > 0 ? nilai.ohm : 0.001}`],
}));

daftarkanKomponen(ledMerah, (id, [a, k], _nilai, def) => ({
  // Vs: sumber 0 V untuk mengukur arus LED
  baris: [`Vs${id} ${a} m${id} 0`, `D${id} m${id} ${k} ${def.model}`],
  model: def.spice,
}));
