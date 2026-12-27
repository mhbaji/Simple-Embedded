// Peringatan merah. Komponen tidak dirusak; peringatan hilang setelah diperbaiki.
export function periksa({ board, led, pin, arusPuncakmA }) {
  const daftar = [];
  const mA = arusPuncakmA.toFixed(0);
  if (arusPuncakmA > led.arusAmanmA) {
    daftar.push({ target: 'led', pesan: `Arus LED ${mA} mA, batas aman ${led.arusAmanmA} mA. Pasang atau perbesar resistor.` });
  }
  if (arusPuncakmA > board.arusMaksPinmA) {
    daftar.push({ target: 'pin', pesan: `Arus pin ${pin.nama} ${mA} mA, melewati maksimum ${board.arusMaksPinmA} mA. Pin bisa rusak.` });
  } else if (arusPuncakmA > board.arusAmanPinmA) {
    daftar.push({ target: 'pin', pesan: `Arus pin ${pin.nama} ${mA} mA, di atas batas aman ${board.arusAmanPinmA} mA.` });
  }
  return daftar;
}
