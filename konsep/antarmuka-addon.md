# Antarmuka add-on (draf)

Tujuan: board, komponen, dan menu baru bisa ditambahkan tanpa mengubah inti.

## Bentuk add-on
Satu folder di app/addons/<id>/ berisi:
- addon.json : id, nama, versi, versi inti minimum, daftar isi
- board/*.json : data board (format sama dengan app/data/uno.json)
- komponen/*.json : data komponen (format sama dengan app/data/led-merah.json)
- index.js : opsional, untuk perilaku atau menu tambahan

## Yang didaftarkan add-on
| Jenis | Isi |
|---|---|
| board | data pin, FQBN, core arduino-cli yang dibutuhkan, emulator |
| komponen | data pin, model SPICE, batas aman |
| aturan | fungsi pemeriksa yang menghasilkan peringatan merah |
| menu | panel atau perintah tambahan |

## Belum diputuskan (langkah 1.1)
- Cara memasang dari file (tahap 2)
- Apakah add-on boleh membawa kode. Jika ya, hanya pasang dari sumber tepercaya.
