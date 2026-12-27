// Menyatukan chip (digital) dan ngspice (analog).
// Tiap keadaan pin berubah, tegangan dihitung lalu dikembalikan ke pin input chip.
import { buatChip } from './chip.js';
import { buatAcak } from './acak.js';
import { gabungPuncak, puncakKosong } from './aturan.js';

const SELANG_DERAU = 32000; // 2 ms pada 16 MHz

export function buatSimulasi({ hex, board, hitung, benih = 1 }) {
  const chip = buatChip(hex, board);
  const acak = buatAcak(benih);
  const derau = board.pin.map(() => ({ tinggi: acak() < 0.5, volt: acak() * board.tegangan }));
  let derauBerikut = SELANG_DERAU;
  let simpanan = new Map();
  let tanda;

  const keObjek = (teks) => {
    const nilai = teks.split(',');
    return Object.fromEntries(board.pin.map((p, i) => [p.nama, nilai[i]]));
  };

  function goyang() {
    for (const d of derau) {
      if (acak() < 0.3) d.tinggi = !d.tinggi;
      d.volt = Math.min(board.tegangan, Math.max(0, d.volt + (acak() - 0.5)));
    }
  }

  function pasangInput(h, keadaan) {
    board.pin.forEach((p, i) => {
      const k = keadaan[p.nama];
      if (k === 'tinggi' || k === 'rendah') return;
      const ambang = h.mengambang.has(p.nama);
      // pin pull-up yang tidak disambung apa pun tetap ditarik ke 5V
      const volt = ambang ? derau[i].volt : (h.volt[p.nama] ?? (k === 'pullup' ? board.tegangan : 0));
      // di antara dua ambang, nilai sebelumnya dipertahankan
      if (ambang) chip.aturInput(p, derau[i].tinggi);
      else if (volt >= board.batasTinggi) chip.aturInput(p, true);
      else if (volt <= board.batasRendah) chip.aturInput(p, false);
      if (p.analog !== undefined) chip.aturAnalog(p.analog, volt);
    });
  }

  return {
    // Jalankan `siklus` dengan rangkaian ini. tandaListrik berubah bila sambungan atau nilai berubah.
    async jalankan(rangkaian, tandaListrik, siklus) {
      if (tandaListrik !== tanda) {
        tanda = tandaListrik;
        simpanan = new Map();
      }
      const lama = new Map();
      let sisa = siklus;
      let h, keadaan;
      while (sisa > 0) {
        const kunci = chip.keadaan();
        let isi = simpanan.get(kunci);
        if (!isi) {
          const k = keObjek(kunci);
          isi = { keadaan: k, hasil: await hitung(rangkaian, k) };
          simpanan.set(kunci, isi);
        }
        ({ hasil: h, keadaan } = isi);
        if (chip.siklus >= derauBerikut) {
          goyang();
          derauBerikut += SELANG_DERAU;
        }
        pasangInput(h, keadaan);
        const n = chip.jalankan(Math.min(sisa, Math.max(1, derauBerikut - chip.siklus)));
        lama.set(kunci, (lama.get(kunci) ?? 0) + n);
        sisa -= n;
      }

      const total = siklus - sisa;
      const led = {};
      const pin = {};
      let puncak = puncakKosong();
      for (const [kunci, n] of lama) {
        const { hasil } = simpanan.get(kunci);
        for (const [id, mA] of Object.entries(hasil.led)) led[id] = (led[id] ?? 0) + (Math.max(mA, 0) * n) / total;
        for (const [p, mA] of Object.entries(hasil.pin)) pin[p] = (pin[p] ?? 0) + (mA * n) / total;
        puncak = gabungPuncak(puncak, hasil);
      }
      return { led, pin, puncak, mengambang: [...(h?.mengambang ?? [])], keadaan };
    },
  };
}
