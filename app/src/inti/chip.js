// Chip ATmega328P virtual. Menjalankan biner hasil compile, tanpa meniru kode.
import {
  CPU, avrInstruction, AVRIOPort, portBConfig, portCConfig, portDConfig,
  AVRTimer, timer0Config, timer1Config, timer2Config, AVRUSART, usart0Config,
  AVRADC, adcConfig, PinState,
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
  const adc = new AVRADC(cpu, adcConfig);

  const baca = () => board.pin.map((p) => HURUF[port[p.port].pinState(p.bit)] ?? 'lepas').join(',');
  let kotor = false;
  for (const p of Object.values(port)) p.addListener(() => (kotor = true));
  let sekarang = baca();

  return {
    get siklus() { return cpu.cycles; },
    // Keadaan semua pin, urut seperti board.pin, dipisah koma.
    keadaan: () => sekarang,
    // Jalankan paling banyak `maks` siklus, berhenti begitu keadaan pin berubah.
    jalankan(maks) {
      const mulai = cpu.cycles;
      while (cpu.cycles - mulai < maks) {
        avrInstruction(cpu);
        cpu.tick();
        if (kotor) {
          kotor = false;
          const baru = baca();
          if (baru !== sekarang) {
            sekarang = baru;
            break;
          }
        }
      }
      return cpu.cycles - mulai;
    },
    aturInput(pin, tinggi) {
      port[pin.port].setPin(pin.bit, tinggi);
    },
    aturAnalog(kanal, volt) {
      adc.channelValues[kanal] = volt;
    },
  };
}
