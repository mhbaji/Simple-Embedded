// Chip ATmega328P virtual. Menjalankan biner hasil compile, tanpa meniru kode.
import {
  CPU, avrInstruction, AVRIOPort, portBConfig, portCConfig, portDConfig,
  AVRTimer, timer0Config, timer1Config, timer2Config, AVRUSART, usart0Config, PinState,
} from 'avr8js';
import { bacaHex } from './hex.js';

const HURUF = { [PinState.High]: 'tinggi', [PinState.Low]: 'rendah', [PinState.InputPullUp]: 'pullup' };

export function buatChip(hex, board) {
  const bytes = bacaHex(hex);
  const cpu = new CPU(new Uint16Array(bytes.buffer));
  const port = {
    B: new AVRIOPort(cpu, portBConfig),
    C: new AVRIOPort(cpu, portCConfig),
    D: new AVRIOPort(cpu, portDConfig),
  };
  for (const cfg of [timer0Config, timer1Config, timer2Config]) new AVRTimer(cpu, cfg);
  new AVRUSART(cpu, usart0Config, board.clockHz);

  const baca = () => board.pin.map((p) => HURUF[port[p.port].pinState(p.bit)] ?? 'lepas').join(',');

  let sekarang = baca();
  let sejak = 0;
  let lama = new Map();
  const catat = () => {
    lama.set(sekarang, (lama.get(sekarang) ?? 0) + cpu.cycles - sejak);
    sejak = cpu.cycles;
    sekarang = baca();
  };
  port.B.addListener(catat);
  port.D.addListener(catat);

  return {
    // Jalankan sejumlah siklus. Hasil: daftar gabungan keadaan pin beserta porsi waktunya (0..1).
    jalankan(siklus) {
      const mulai = cpu.cycles;
      lama = new Map();
      sejak = mulai;
      const akhir = mulai + siklus;
      while (cpu.cycles < akhir) {
        avrInstruction(cpu);
        cpu.tick();
      }
      catat();
      const total = cpu.cycles - mulai;
      return [...lama]
        .filter(([, n]) => n > 0)
        .map(([teks, n]) => {
          const nilai = teks.split(',');
          return { porsi: n / total, keadaan: Object.fromEntries(board.pin.map((p, i) => [p.nama, nilai[i]])) };
        });
    },
  };
}
