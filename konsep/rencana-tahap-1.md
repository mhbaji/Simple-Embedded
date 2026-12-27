# Rencana tahap 1 (Arduino Uno/Nano)

## Kesiapan
Cukup untuk mulai. Yang belum diputuskan bisa diselesaikan sambil jalan:
- Nama aplikasi (sementara: Simple Embedded)
- ngspice: dipakai versi WASM lewat npm, tidak perlu dipasang di Windows (diuji di langkah 1.0)
- Format file proyek dan antarmuka add-on (dirancang di langkah 1.0 dan 1.1)
- Lisensi (sebelum dibagikan)

Risiko terbesar: sambungan emulator AVR dengan simulasi analog. Karena itu diuji paling awal.

## Langkah
| Langkah | Isi | Selesai jika |
|---|---|---|
| 1.0 Prototipe | kerangka Tauri, avr8js menjalankan blink, ngspice menghitung LED + resistor | LED virtual berkedip, tanpa resistor muncul peringatan merah |
| 1.1 Kanvas | pasang komponen dan kabel, data pin, antarmuka add-on | rangkaian bisa dibuat, disimpan, dibuka |
| 1.2 Kode | editor, shortcut, compile lewat arduino-cli | sketch dari editor berjalan di board virtual |
| 1.3 Realisme | peringatan merah, indikator arus, pin khusus, input mengambang, TX/RX | kondisi PRD 5.4 yang relevan lulus uji |
| 1.4 Alat ukur | serial monitor, plotter, multimeter | nilai cocok dengan rangkaian uji |
| 1.5 Komponen | tombol, potensiometer, LDR, LM35, LED, buzzer, servo | semua punya contoh uji |
| 1.6 Proyek | autosave, ekspor/impor, gambar berlabel | proyek pindah komputer tanpa hilang |

Setiap langkah ditutup dengan uji dan pesan commit.
