// Rangkaian apa pun -> netlist -> ngspice (WASM).
import { Simulation } from 'eecircuit-engine';
import { ambilKomponen } from './registri.js';

const kunci = (ref) => `${ref.k}.${ref.p}`;

// keadaan: { D13: 'tinggi' | 'rendah' | 'pullup' | 'lepas', ... }
export function buatNetlist({ board, rangkaian, keadaan, simpulPin }) {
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

  // nama titik tiap pin yang tersambung, untuk membaca tegangannya
  if (simpulPin) {
    for (const w of rangkaian.kabel) {
      for (const ref of [w.dari, w.ke]) if (ref.k === 'uno') simpulPin[ref.p] = node(kunci(ref));
    }
  }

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

// Titik mana yang punya jalur ke sumber (GND, 5V, pin output atau pull-up) lewat kabel dan resistor.
export function cariInput({ rangkaian, keadaan }) {
  const tetangga = new Map();
  const hubung = (a, b) => {
    if (!tetangga.has(a)) tetangga.set(a, []);
    if (!tetangga.has(b)) tetangga.set(b, []);
    tetangga.get(a).push(b);
    tetangga.get(b).push(a);
  };
  for (const w of rangkaian.kabel) hubung(kunci(w.dari), kunci(w.ke));
  for (const k of rangkaian.komponen) if (k.jenis === 'resistor') hubung(`${k.id}.1`, `${k.id}.2`);

  const antre = ['uno.GND', 'uno.5V'];
  for (const [pin, k] of Object.entries(keadaan)) if (k !== 'lepas') antre.push(`uno.${pin}`);
  const terhubung = new Set(antre);
  while (antre.length) {
    for (const b of tetangga.get(antre.pop()) ?? []) {
      if (!terhubung.has(b)) {
        terhubung.add(b);
        antre.push(b);
      }
    }
  }
  const input = Object.keys(keadaan).filter((p) => keadaan[p] === 'lepas');
  return { mengambang: new Set(input.filter((p) => !terhubung.has(`uno.${p}`))), input };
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
    const volt = { 0: 0 };
    for (const d of hasil.data) {
      const v = d.values[0];
      const nilai = typeof v === 'number' ? v : v.real;
      const i = /^i\((v.+)\)$/i.exec(d.name);
      const t = /^v\((.+)\)$/i.exec(d.name);
      if (i) arus[i[1].toLowerCase()] = nilai * 1000;
      else if (t) volt[t[1].toLowerCase()] = nilai;
    }
    if (!('vnol' in arus)) throw new Error('ngspice gagal: ' + sim.getError().join(' '));
    return { arus, volt };
  }

  // Dihitung hanya saat rangkaian atau keadaan pin berubah. Hasil dalam mA.
  return async function hitung(rangkaian, keadaan) {
    const simpulPin = {};
    const netlist = buatNetlist({ board, rangkaian, keadaan, simpulPin });
    if (!simpanan.has(netlist)) {
      const janji = antre.then(() => jalankan(netlist));
      antre = janji.catch(() => {});
      if (simpanan.size > 500) simpanan.clear();
      simpanan.set(netlist, janji);
      janji.catch(() => simpanan.delete(netlist));
    }
    const { arus, volt: voltSimpul } = await simpanan.get(netlist);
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
    const volt = {};
    for (const [p, n] of Object.entries(simpulPin)) if (p in keadaan) volt[p] = voltSimpul[n] ?? 0;
    const { mengambang } = cariInput({ rangkaian, keadaan });
    return { led, pin, daya: Math.abs(arus.vdaya ?? 0), volt, mengambang };
  };
}
