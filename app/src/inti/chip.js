// Chip ATmega328P virtual. Menjalankan biner hasil compile, tanpa meniru kode.
import {
  CPU, avrInstruction, AVRIOPort, portBConfig, portCConfig, portDConfig,
  AVRTimer, timer0Config, timer1Config, timer2Config, AVRUSART, usart0Config, PinState,
} from 'avr8js';
import { bacaHex } from './hex.js';

export function buatChip(hex, board, pin) {
  const bytes = bacaHex(hex);
  const cpu = new CPU(new Uint16Array(bytes.buffer));
  const port = {
    B: new AVRIOPort(cpu, portBConfig),
    C: new AVRIOPort(cpu, portCConfig),
    D: new AVRIOPort(cpu, portDConfig),
  };
  for (const cfg of [timer0Config, timer1Config, timer2Config]) new AVRTimer(cpu, cfg);
  new AVRUSART(cpu, usart0Config, board.clockHz);

  const keadaanPin = () => {
    switch (port[pin.port].pinState(pin.bit)) {
      case PinState.High: return 'tinggi';
      case PinState.Low: return 'rendah';
      case PinState.InputPullUp: return 'pullup';
      default: return 'lepas';
    }
  };

  let keadaan = keadaanPin();
  let sejak = 0;
  const lama = { tinggi: 0, rendah: 0, pullup: 0, lepas: 0 };
  const catat = () => {
    lama[keadaan] += cpu.cycles - sejak;
    sejak = cpu.cycles;
    keadaan = keadaanPin();
  };
  port[pin.port].addListener(catat);

  return {
    // Jalankan sejumlah siklus, hasilnya porsi waktu pin di tiap keadaan (0..1).
    jalankan(siklus) {
      const mulai = cpu.cycles;
      for (const k in lama) lama[k] = 0;
      sejak = mulai;
      const akhir = mulai + siklus;
      while (cpu.cycles < akhir) {
        avrInstruction(cpu);
        cpu.tick();
      }
      catat();
      const total = cpu.cycles - mulai;
      return Object.fromEntries(Object.entries(lama).map(([k, v]) => [k, v / total]));
    },
    get keadaan() { return keadaanPin(); },
  };
}
