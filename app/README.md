# Kode aplikasi (langkah 1.3: realisme)

Tauri 2 + Svelte + avr8js + ngspice (WASM), compile memakai arduino-cli.

## Menjalankan
    cd app
    npm install
    npm run tauri dev

Pertama kali perlu beberapa menit (compile Rust). Uji otomatis: `npm test`.

## Isi
- src/inti/  : registri komponen, rangkaian, netlist + ngspice, chip (avr8js), aturan peringatan, proyek
- src/Kanvas.svelte : gambar dan edit rangkaian
- src/Editor.svelte : editor kode (CodeMirror)
- src/inti/simulasi.js : menyatukan chip dan ngspice (input, analogRead, input mengambang)
- src-tauri/ : sisi desktop (arduino-cli, baca/tulis file .seproj, dialog)
- data/      : data board dan komponen (dipakai ulang GawePCB)
- uji/       : uji otomatis
- addons/    : add-on (antarmukanya di konsep/antarmuka-addon.md)

## Pintasan
Ctrl+R compile, Ctrl+U jalankan, Ctrl+S simpan, Ctrl+F/H cari dan ganti, Ctrl+/ komentar, Ctrl+Z/Y undo/redo.
Di kanvas: Ctrl+C/V gandakan komponen, R putar, Delete hapus, Esc batal kabel.

## Perilaku yang sudah ditiru
Arus berlebih (LED, pin, total pin, 5V), digitalRead dan analogRead dari tegangan rangkaian,
INPUT_PULLUP, input mengambang (acak dengan benih tetap), pemberitahuan D0/D1.

## Belum ada
Breadboard, autosave, peringatan sebelum menutup aplikasi, komponen selain resistor dan LED, pengelola library (library yang dipasang lewat Arduino IDE dipakai arduino-cli).
