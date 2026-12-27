// Rangkaian analog: pin board -> resistor -> LED -> GND, dihitung dengan ngspice (WASM).
import { Simulation } from 'eecircuit-engine';

export function buatNetlist({ board, led, keadaan, ohm }) {
  const sumber = keadaan === 'rendah' ? 0 : board.tegangan;
  const rSumber = keadaan === 'pullup' ? board.resistansiPullup : board.resistansiPin;
  // ohm = 0 berarti kabel langsung (tanpa resistor)
  return `Simple Embedded
V1 vcc 0 ${sumber}
Rpin vcc pin ${rSumber}
R1 pin anoda ${ohm > 0 ? ohm : 0.001}
D1 anoda 0 LEDMERAH
${led.spice}
.op
.end`;
}

export function buatPenghitung(board, led) {
  const sim = new Simulation();
  const simpanan = new Map();
  let siap;
  let antre = Promise.resolve();

  async function hitung(keadaan, ohm) {
    siap ??= sim.start();
    await siap;
    sim.setNetList(buatNetlist({ board, led, keadaan, ohm }));
    const hasil = await sim.runSim();
    const galat = sim.getError();
    const arus = hasil.data.find((d) => /v1/i.test(d.name));
    if (!arus) throw new Error('ngspice gagal: ' + galat.join(' '));
    const v = arus.values[0];
    return Math.abs(typeof v === 'number' ? v : v.real) * 1000; // mA
  }

  // Dihitung hanya saat keadaan atau nilai berubah.
  return function arusmA(keadaan, ohm) {
    if (keadaan === 'lepas') return Promise.resolve(0);
    const kunci = `${keadaan}|${ohm}`;
    if (!simpanan.has(kunci)) {
      const janji = antre.then(() => hitung(keadaan, ohm));
      antre = janji.catch(() => {});
      simpanan.set(kunci, janji);
      janji.catch(() => simpanan.delete(kunci));
    }
    return simpanan.get(kunci);
  };
}
