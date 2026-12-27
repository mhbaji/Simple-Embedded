// Membaca file Intel HEX menjadi isi memori program.
export function bacaHex(teks, ukuran = 0x8000) {
  const data = new Uint8Array(ukuran);
  let dasar = 0;
  let jumlahData = 0;
  for (const baris of teks.split(/\r?\n/)) {
    if (!baris.startsWith(':')) continue;
    const b = baris.slice(1).match(/../g).map((x) => parseInt(x, 16));
    if (b.reduce((a, c) => a + c, 0) & 0xff) throw new Error('File HEX rusak (checksum salah)');
    const [panjang, hi, lo, tipe] = b;
    if (tipe === 1) break;
    if (tipe === 2) dasar = ((b[4] << 8) | b[5]) << 4;
    if (tipe === 4) dasar = ((b[4] << 8) | b[5]) * 0x10000;
    if (tipe !== 0) continue;
    const alamat = dasar + ((hi << 8) | lo);
    if (alamat + panjang > ukuran) throw new Error('Program lebih besar dari memori chip');
    data.set(b.slice(4, 4 + panjang), alamat);
    jumlahData += panjang;
  }
  if (!jumlahData) throw new Error('File HEX kosong');
  return data;
}
