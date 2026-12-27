// Mengambil nomor baris dari pesan compiler. Teks aslinya tetap ditampilkan utuh.
export function uraiPesan(teks) {
  const hasil = [];
  for (const m of teks.matchAll(/^(?:.*[\\/])?sketch\.ino:(\d+):(\d+): (fatal error|error|warning): (.*)$/gm)) {
    hasil.push({ baris: Number(m[1]), kolom: Number(m[2]), jenis: m[3] === 'warning' ? 'warning' : 'error', pesan: m[4].trim() });
  }
  return hasil;
}
