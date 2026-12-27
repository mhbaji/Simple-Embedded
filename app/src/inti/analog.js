// Rangkaian apa pun -> netlist -> ngspice (WASM).
import { Simulation } from 'eecircuit-engine';
import { ambilKomponen } from './registri.js';

const kunci = (ref) => `${ref.k}.${ref.p}`;

// keadaan: { D13: 'tinggi' | 'rendah' | 'pullup' | 'lepas', ... }
export function buatNetlist({ board, rangkaian, keadaan }) {
  // gabungkan semua titik yang tersambung kabel
  const induk = new Map();
  const akar = (a) => {
    while (induk.has(a)) a = induk.get(a);
    return a;
  };
  for (const w of rangkaian.kabel) {
    const a = akar(kunci(w.dari));
    const b = akar(kunci(w.ke));
    if (a !== b) induk.set(a, b);
  }
  const nama = new Map([[akar('uno.GND'), '0']]);
  const node = (k) => {
    const a = akar(k);
    if (!nama.has(a)) nama.set(a, `n${nama.size}`);
    return nama.get(a);
  };

  const baris = [];
  const model = new Set();
  const dipakai = new Set(rangkaian.kabel.flatMap((w) => [kunci(w.dari), kunci(w.ke)]));

  for (const [pin, k] of Object.entries(keadaan)) {
    if (!dipakai.has(`uno.${pin}`) || k === 'lepas') continue;
    const volt = k === 'rendah' ? 0 : board.tegangan;
    const ohm = k === 'pullup' ? board.resistansiPullup : board.resistansiPin;
    baris.push(`Vp${pin} s${pin} 0 ${volt}`, `Rp${pin} s${pin} ${node(`uno.${pin}`)} ${ohm}`);
  }
  if (dipakai.has('uno.5V')) {
    baris.push(`Vdaya sdaya 0 ${board.tegangan}`, `Rdaya sdaya ${node('uno.5V')} 0.5`);
  }
  for (const k of rangkaian.komponen) {
    const def = ambilKomponen(k.jenis);
    const hasil = def.rakit(k.id, def.pin.map((p) => node(`${k.id}.${p.nama}`)), k.nilai, def);
    baris.push(...hasil.baris);
    if (hasil.model) model.add(hasil.model);
  }
  // jalur ke ground yang sangat lemah supaya titik mengambang tetap bisa dihitung
  for (const n of new Set(nama.values())) if (n !== '0') baris.push(`Rb${n} ${n} 0 1e9`);

  return ['Simple Embedded', 'Vnol nol 0 0', 'Rnol nol 0 1k', ...baris, ...model, '.op', '.end'].join('\n');
}

export function buatPenghitung(board) {
  const sim = new Simulation();
  const simpanan = new Map();
  let siap;
  let antre = Promise.resolve();

  async function jalankan(netlist) {
    siap ??= sim.start();
    await siap;
    sim.setNetList(netlist);
    const hasil = await sim.runSim();
    const arus = {};
    for (const d of hasil.data) {
      const m = /^i\((v.+)\)$/i.exec(d.name);
      if (!m) continue;
      const v = d.values[0];
      arus[m[1].toLowerCase()] = (typeof v === 'number' ? v : v.real) * 1000;
    }
    if (!('vnol' in arus)) throw new Error('ngspice gagal: ' + sim.getError().join(' '));
    return arus;
  }

  // Dihitung hanya saat rangkaian atau keadaan pin berubah. Hasil dalam mA.
  return async function hitung(rangkaian, keadaan) {
    const netlist = buatNetlist({ board, rangkaian, keadaan });
    if (!simpanan.has(netlist)) {
      const janji = antre.then(() => jalankan(netlist));
      antre = janji.catch(() => {});
      if (simpanan.size > 500) simpanan.clear();
      simpanan.set(netlist, janji);
      janji.catch(() => simpanan.delete(netlist));
    }
    const arus = await simpanan.get(netlist);
    const led = {};
    for (const k of rangkaian.komponen) {
      const v = arus[`vs${k.id.toLowerCase()}`];
      if (v !== undefined) led[k.id] = v;
    }
    const pin = {};
    for (const p of Object.keys(keadaan)) {
      const v = arus[`vp${p.toLowerCase()}`];
      if (v !== undefined) pin[p] = Math.abs(v);
    }
    return { led, pin, daya: Math.abs(arus.vdaya ?? 0) };
  };
}
