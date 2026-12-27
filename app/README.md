# Kode aplikasi (langkah 1.1: kanvas)

Tauri 2 + Svelte + avr8js + ngspice (WASM), compile memakai arduino-cli.

## Menjalankan
    cd app
    npm install
    npm run tauri dev

Pertama kali perlu beberapa menit (compile Rust). Uji otomatis: `npm test`.

## Isi
- src/inti/  : registri komponen, rangkaian, netlist + ngspice, chip (avr8js), aturan peringatan, proyek
- src/Kanvas.svelte : gambar dan edit rangkaian
- src-tauri/ : sisi desktop (arduino-cli, baca/tulis file .seproj, dialog)
- data/      : data board dan komponen (dipakai ulang GawePCB)
- uji/       : uji otomatis
- addons/    : add-on (antarmukanya di konsep/antarmuka-addon.md)

## Pintasan
Ctrl+R jalankan, Ctrl+S simpan, Ctrl+Z/Y undo/redo, R putar, Delete hapus, Esc batal kabel.

## Belum ada
Breadboard, autosave, peringatan sebelum menutup aplikasi, komponen selain resistor dan LED.
