# Kode aplikasi (langkah 1.0: prototipe)

Tauri 2 + Svelte + avr8js + ngspice (WASM), compile memakai arduino-cli.

## Menjalankan
    cd app
    npm install
    npm run tauri dev

Pertama kali perlu beberapa menit (compile Rust). Uji otomatis: `npm test`.

## Isi
- src/inti/  : chip (avr8js), analog (ngspice), aturan peringatan, compile
- src-tauri/ : sisi desktop (menjalankan arduino-cli)
- data/      : data board dan komponen (dipakai ulang GawePCB)
- uji/       : uji otomatis; blink-d13.hex = hasil compile sketch blink untuk pin 13
- addons/    : add-on (antarmukanya di konsep/antarmuka-addon.md)

## Batasan prototipe
Satu rangkaian tetap: pin Uno, resistor, LED, GND. Belum ada kanvas, serial monitor, atau library tambahan.
