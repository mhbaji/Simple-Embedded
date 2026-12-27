# PRD: Simulator Rangkaian Mikrokontroler (Desktop)

**Status:** Draf 18 · **Tanggal:** 27 Desember 2026 · **Nama produk:** belum ditentukan

Tanda **[Asumsi]** berarti tambahan yang belum dikonfirmasi pemilik ide.

---

## 1. Ringkasan
Aplikasi **desktop** (bukan web) untuk merakit dan menjalankan rangkaian berbasis Arduino (ATmega), ESP32 (termasuk S3), Raspberry Pi Pico, dan STM32 secara virtual, lengkap dengan kodenya.

**Prinsip utama:** simulasi hanya mengganti bentuk fisik. Perilakunya harus sama dengan keadaan nyata. Rangkaian yang gagal di meja kerja juga harus gagal di simulator, dengan alasan yang sama.

## 2. Masalah
- Mencoba ide perlu membeli komponen dulu, dan salah rangkai bisa merusaknya.
- Banyak simulator terlalu "pemaaf": rangkaian jalan di layar, tetapi gagal di dunia nyata.

## 3. Target pengguna
- Utama: pemilik ide sendiri.
- Mungkin nanti dibagikan ke orang lain.

**Pengembangan:** dikerjakan sendiri dengan bantuan AI.

## 4. Tujuan dan bukan tujuan
**Tujuan**
- Rangkaian dan kode yang berhasil di simulator bisa dipindahkan ke perangkat asli tanpa diubah.
- Kesalahan umum muncul sebagai gejala nyata dan bisa didiagnosis.

**Bukan tujuan (versi awal) [Asumsi]**
- Editor desain PCB. Dikerjakan aplikasi terpisah, **GawePCB** (lihat 5.16).
- Simulasi RF, EMI, panas secara detail, dan frekuensi tinggi.
- Raspberry Pi komputer (Linux). "Raspi" berarti **Raspberry Pi Pico (RP2040)**.
- Menggantikan pengujian di perangkat asli untuk produk kritis.

## 5. Kebutuhan fungsional

### 5.1 Editor rangkaian
- Seret dan lepas board serta komponen, sambungkan kabel pin ke pin.
- Breadboard virtual dengan sambungan internal seperti aslinya.
- Nilai komponen bisa diatur (ohm, farad, tegangan, toleransi).
- Simpan dan buka proyek sebagai file lokal, undo/redo.

### 5.2 Komponen awal **[Asumsi]**
| Kelompok | Isi |
|---|---|
| Pasif | resistor, kapasitor, induktor, potensiometer |
| Semikonduktor | dioda, LED, transistor, MOSFET, regulator |
| Input | tombol, sakelar, sensor suhu/jarak/cahaya |
| Output | LED, buzzer, LCD, OLED, motor DC, servo, relay |
| Daya | USB, baterai, catu daya dengan batas arus |
| Alat ukur | multimeter, osiloskop, logic analyzer, serial monitor |

### 5.3 Kode
- Editor kode di dalam aplikasi, bahasa **C/C++ gaya Arduino** (`.ino`, `setup()`, `loop()`).
- Library Arduino bisa dipasang dan dipakai.
- Kode dikompilasi dengan toolchain asli, lalu **hasil binernya** yang dijalankan di chip virtual. Kode tidak ditiru atau ditafsirkan ulang.
- Pesan error kompilasi sama seperti di Arduino IDE.
- Kode yang sama bisa diekspor atau diunggah ke board asli.

**Shortcut editor kode (tahap 1)**

| Shortcut | Fungsi |
|---|---|
| Ctrl+C / Ctrl+X / Ctrl+V | salin, potong, tempel (termasuk dari dan ke aplikasi lain) |
| Ctrl+A | pilih semua |
| Ctrl+Z / Ctrl+Y | undo / redo |
| Ctrl+F / Ctrl+H | cari / ganti **[Asumsi]** |
| Ctrl+/ | jadikan komentar **[Asumsi]** |
| Ctrl+S | simpan **[Asumsi]** |
| Ctrl+R | compile (seperti Arduino IDE) **[Asumsi]** |
| Ctrl+U | upload ke board virtual **[Asumsi]** |

Di area rangkaian, Ctrl+C dan Ctrl+V menyalin komponen beserta nilainya **[Asumsi]**.

### 5.4 Perilaku sesuai kenyataan (inti produk)
| Kondisi | Yang harus terjadi |
|---|---|
| LED tanpa resistor | arus berlebih, peringatan merah |
| TX dan RX tertukar | data serial tidak diterima |
| Baud rate tidak cocok | karakter acak di serial monitor |
| GND tidak disatukan | komunikasi dan pembacaan sinyal kacau |
| Input tanpa pull-up/pull-down | nilai mengambang dan berubah-ubah |
| I2C tanpa pull-up (termasuk dari modul) | perangkat tidak terdeteksi |
| Sinyal 5 V ke pin yang tidak tahan 5 V | peringatan merah |
| Motor atau relay langsung dari pin | arus berlebih, board bisa reset |
| Beban induktif tanpa dioda flyback | lonjakan tegangan, peringatan merah |
| Tanpa kapasitor saat beban menyentak | tegangan turun, board brownout |
| Tombol ditekan | terjadi bouncing |

- **Kesalahan berbahaya cukup diberi peringatan merah** pada komponen atau pin terkait, disertai penyebab singkat. Komponen tidak rusak permanen; setelah rangkaian diperbaiki, peringatan hilang.
- Kesalahan fungsi (TX/RX terbalik, tanpa pull-up, dan sejenisnya) tetap membuat rangkaian tidak bekerja, seperti aslinya.

### 5.5 WiFi ESP32 ke internet asli (tahap 3)
Alur: `ESP32 virtual → WiFi virtual → NAT di aplikasi → internet komputer`

- Kode tetap memakai `WiFi.begin()`; SSID dan password mengikuti WiFi virtual.
- Koneksi keluar (HTTP, MQTT, NTP) diteruskan ke internet komputer.
- Web server di ESP32 diakses lewat *port forwarding*, misalnya `localhost:8080` ke port 80.
- SSID/password salah atau komputer offline membuat koneksi gagal.

**Batasan**
- QEMU resmi Espressif belum mengemulasi WiFi dan BLE; perlu turunan seperti lcgamboa.
- Menurut dokumentasi Velxio, turunan tersebut hanya cocok dengan arduino-esp32 2.0.17, bukan 3.x. Cek ulang saat tahap 3 dimulai.
- Sinyal radio (jarak, gangguan) tidak disimulasikan.

### 5.6 Jembatan ke Arduino asli lewat USB serial (tahap 2)
Aplikasi membaca port serial (COM di Windows, `/dev/ttyUSB*` atau `/dev/ttyACM*` di Linux).

| Mode | Alur |
|---|---|
| Serial diteruskan (dikerjakan pertama) | Arduino asli dan board virtual saling kirim data serial |
| Sensor asli | nilai sensor di Arduino asli menggerakkan sensor virtual |
| Aktuator asli | pin board virtual menggerakkan servo atau relay di Arduino asli |

- Mode sensor dan aktuator memakai sketch jembatan (Firmata atau buatan sendiri).
- Data juga bisa lewat MQTT/HTTP setelah WiFi ESP32 tersedia (tahap 3).

**Batasan:** ada jeda sehingga tidak cocok untuk sinyal sangat cepat, simulasi harus mendekati waktu nyata, dan port tidak boleh sedang dipakai program lain.

### 5.7 Ekspor gambar untuk laporan (tahap 1)
- Satu tombol untuk menyimpan gambar rangkaian utuh (bukan hanya yang terlihat di layar).
- Label otomatis: nama board, nama pin yang dipakai, nama dan nilai komponen (misalnya R1 220 Ω).
- Label bisa ditampilkan atau disembunyikan, dan posisinya bisa digeser supaya tidak menumpuk.
- Format PNG resolusi tinggi dan SVG, atau langsung salin ke clipboard **[Asumsi]**.
- Latar putih agar rapi saat dicetak **[Asumsi]**.
- Pilihan menyertakan daftar komponen, tabel sambungan pin, dan peringatan merah **[Asumsi]**.

### 5.8 Serial plotter (tahap 1)
- Grafik langsung dari data serial, mengikuti format Serial Plotter Arduino IDE.
- Jeda, perbesar, dan simpan sebagai gambar atau CSV **[Asumsi]**.

### 5.9 Ekspor dan impor proyek (tahap 1)
- Satu file proyek berisi rangkaian, kode, nilai komponen, dan daftar library, supaya mudah dipindah atau dibagikan.
- Impor membuka file itu di komputer lain, Windows atau Linux, dan memberi tahu jika ada library atau core yang belum terpasang.
- Impor proyek Wokwi (tahap 2) **[Asumsi]**.

### 5.10 Debugger (tahap 2)
- Breakpoint, jalan per baris, jeda, dan lanjut.
- Melihat nilai variabel dan kondisi pin saat jeda.
- Waktu simulasi ikut berhenti saat jeda.
- Catatan: perlu uji teknis, terutama untuk emulator AVR.

### 5.11 Autosave (tahap 1)
- Proyek tersimpan otomatis secara berkala dan bisa dipulihkan setelah aplikasi tertutup mendadak.

### 5.12 Indikator arus (tahap 1)
- Menampilkan arus per pin dan total board terhadap batasnya, sehingga penyebab peringatan merah terlihat.

### 5.13 Peringatan pin khusus (tahap 1, bertambah mengikuti board)
- Memberi tahu jika pin dengan fungsi khusus dipakai, misalnya D0/D1 Uno (serial) pada tahap 1 atau pin boot ESP32 pada tahap 3.

### 5.14 Contoh proyek (tahap 2)
- Contoh siap pakai: blink, tombol, servo, sensor. Sekaligus menjadi bahan uji aplikasi.

### 5.15 Editor board buatan sendiri (tahap 4)
- Pilih chip yang sudah didukung emulator (misalnya ATmega328P, RP2040, ESP32, STM32).
- Atur nama board, ukuran, gambar, serta posisi dan label pin.
- Tambahkan komponen bawaan board: regulator, kristal, LED, tombol, konektor **[Asumsi]**.
- Board buatan muncul di daftar board dan perilakunya mengikuti komponen yang dipasang, termasuk peringatan merah.

**Ekspor dan impor board**
- Satu board disimpan sebagai satu file, bisa diimpor di komputer lain.
- File proyek menyertakan board buatan yang dipakai, supaya tidak hilang saat dipindah.

### 5.16 Ekspor netlist (tahap 3)
- Mengekspor komponen, nilai, dan sambungan sebagai file netlist format KiCad, untuk diimpor **GawePCB** atau KiCad.
- Alat ukur dan breadboard tidak ikut diekspor.
- Desain jalur dan file Gerber dikerjakan di GawePCB (atau KiCad).
- ID komponen, nama pin, dan nomor pin memakai daftar yang sama dengan GawePCB.
- Tiap komponen punya ID tetap, supaya impor ulang tidak menghapus tata letak di GawePCB.
- Sambungan lewat breadboard diubah menjadi sambungan langsung antar pin.

### 5.17 Board dan komponen tambahan (disamakan dengan GawePCB)
| Item | Dukungan |
|---|---|
| ESP32-S3 | disimulasikan (tahap 3), QEMU Espressif mendukungnya sebagian |
| ESP8266, ESP32-S2 | belum disimulasikan; emulator yang bisa dipakai belum ditemukan. Cek ulang di tahap 3 |
| DS18B20, soil moisture, sensor gas MQ | sensor, tahap 2 |
| RTC, driver L298N dan L293D | modul, tahap 2 |
| Jack DC, modul step-down, terminal block | daya dan konektor, tahap 2 |

## 6. Kebutuhan non-fungsional
- Berjalan offline setelah toolchain terpasang (kecuali fitur yang memang memakai internet).
- Sistem operasi: **Windows dan Linux**. macOS belum masuk rencana.
- Rangkaian kecil (sampai sekitar 30 komponen) berjalan mendekati waktu nyata di laptop biasa. Jika lebih lambat, rasio kecepatannya ditampilkan.
- Hasil simulasi bisa diulang: proyek dan kondisi sama menghasilkan keluaran sama (keacakan memakai *seed*).

## 7. Arsitektur yang diusulkan
```
UI desktop (editor rangkaian + editor kode + alat ukur)
        |
Kompilasi: arduino-cli + core tiap board
        |
Penjadwal waktu simulasi
   |                          |
Emulator chip (digital)   Solver rangkaian (analog, SPICE)
        \______ tegangan & arus pin ______/
```

Kandidat mesin yang sudah ada (perlu uji coba dan cek lisensi):

| Bagian | Kandidat |
|---|---|
| ATmega | avr8js atau simavr |
| RP2040 | rp2040js |
| ESP32 | QEMU fork Espressif atau turunannya |
| STM32 | Renode atau QEMU |
| Analog | ngspice |
| Kerangka desktop | Tauri 2 |
| Tampilan | Svelte, gambar rangkaian dengan SVG |

**Dipilih yang paling ringan:** Tauri memakai webview bawaan sistem, jadi ukuran aplikasi dan pemakaian memori jauh lebih kecil daripada Electron. Emulator berbasis JavaScript tetap bisa dipakai (dijalankan di Web Worker). Di Linux, webview-nya WebKitGTK, sehingga kecepatan harus diuji sejak awal.

### 7.1 Pembagian inti dan add-on (diputuskan)
Yang membuat berat terutama **compiler per board dan mesin emulator**, bukan fitur tampilan.

| Bagian | Isi | Alasan |
|---|---|---|
| Inti | editor rangkaian dan kode, arduino-cli, emulator AVR + core Uno/Nano, ngspice, peringatan merah, indikator arus, peringatan pin, serial monitor dan plotter, multimeter, autosave, ekspor/impor proyek, ekspor gambar | selalu dipakai, relatif ringan |
| Add-on board | Pico; ESP32 (termasuk WiFi virtual); STM32 | paling berat (emulator + core) |
| Add-on fitur | debugger, jembatan USB, impor Wokwi, ekspor netlist, editor board | tidak selalu dipakai |
| Paket konten | sensor dan aktuator lanjutan, contoh proyek | ditambah sesuai kebutuhan |

- Add-on diunduh saat diperlukan, dan bisa dipasang dari file untuk pemakaian offline.
- Saat proyek membutuhkan add-on yang belum ada, aplikasi memberi tahu.
- Semua add-on tetap dikembangkan sesuai tahapan; pengguna memasang yang dibutuhkan saja.
- Sejak tahap 1, inti dan add-on dipisah: antarmuka add-on (board, komponen, menu) dirancang dari awal.
- Pasang dan lepas add-on lewat aplikasi tersedia saat add-on pertama keluar (tahap 2).

## 8. Tahapan rilis
| Tahap | Board dan fitur | Sensor | Aktuator dan output |
|---|---|---|---|
| 1 (MVP) | Arduino Uno/Nano, serial monitor, multimeter, ekspor gambar berlabel, serial plotter, ekspor/impor proyek, autosave, indikator arus, peringatan pin khusus | tombol, potensiometer, LDR, LM35 | LED, buzzer, servo |
| 2 | Pico, I2C/SPI, osiloskop, logic analyzer, jembatan USB ke Arduino asli, debugger, impor Wokwi, contoh proyek | HC-SR04, DHT11/22, PIR, BMP280, MPU6050 | LCD, OLED, motor DC + driver, stepper, relay |
| 3 | ESP32 dan ESP32-S3 (WiFi virtual), STM32, ekspor netlist | sensor bawaan board | memakai komponen tahap 1 dan 2 |
| 4 | beberapa board sekaligus, komponen buatan pengguna, editor board + ekspor/impor | buatan pengguna | buatan pengguna |

Nilai sensor (suhu, jarak, cahaya, gerak) diatur pengguna lewat penggeser saat simulasi berjalan **[Asumsi]**.

## 9. Ukuran keberhasilan
- Sekumpulan rangkaian uji (usulan: 30, termasuk yang sengaja salah) dirakit nyata dan virtual. Target MVP: minimal 90% perilakunya sama.
- Semua kondisi di 5.4 yang masuk tahap tersebut punya uji otomatis.
- Sketch contoh bawaan Arduino yang relevan berjalan tanpa diubah.

## 10. Risiko
| Risiko | Penanganan |
|---|---|
| "Persis seperti nyata" tidak bisa 100% | tetapkan tingkat ketelitian per komponen dan tulis batasannya |
| Dikerjakan sendiri, cakupan terlalu besar | pakai mesin yang sudah ada, selesaikan satu tahap sebelum lanjut |
| Sinkronisasi digital dan analog membuat lambat | analog dihitung hanya saat ada perubahan |
| Emulasi ESP32 dan STM32 belum lengkap (peripheral, WiFi) | mulai dari AVR, daftar peripheral yang didukung dibuat terbuka |
| Efek seperti noise dan decoupling sulit dihitung murni dengan SPICE | tambahkan model perilaku berbasis aturan |
| Lisensi mesin sumber terbuka (sebagian GPL atau sejenis) | cek kewajiban lisensi sebelum aplikasi dibagikan |

## 11. Analisis aplikasi sejenis
Berdasarkan dokumentasi dan ulasan daring per 27 Desember 2026, **bukan uji coba langsung**. Ya = ada, Sbg = sebagian atau terbatas, Tdk = tidak ada, ? = belum dipastikan.

| Fitur | Tinkercad | Wokwi | Velxio | SimulIDE | Proteus | Rencana (tahap) |
|---|---|---|---|---|---|---|
| Aplikasi desktop | Tdk | Sbg (VS Code) | Sbg (berbayar) | Ya | Ya (Windows) | Ya (1) |
| Offline | Tdk | Sbg (berbayar) | Sbg (berbayar / hosting sendiri) | Ya | Ya | Ya (1) |
| Gratis | Ya | Sbg | Sbg | Ya | Tdk | Ya, dipakai sendiri |
| Arduino Uno | Ya | Ya | Ya | Ya | Ya | 1 |
| Raspberry Pi Pico | Tdk | Ya | Ya | ? | ? | 2 |
| ESP32 | Tdk | Ya | Ya | Sbg (eksperimental) | Sbg | 3 |
| STM32 | Tdk | Ya | Ya | Sbg (sumber berbeda) | Ya | 3 |
| Simulasi analog rinci | Sbg | Tdk | Ya (ngspice) | Ya | Ya (SPICE) | 1 |
| WiFi ke internet | Tdk | Ya | Ya | Sbg | ? | 3 |
| Alat ukur | Sbg | Sbg (logic analyzer) | Ya | Ya | Ya | 1 dan 2 |
| Debugger | ? | Ya (GDB) | ? | ? | ? | 2 |
| Komponen buatan sendiri | Tdk | Ya | Ya | ? | ? | 4 |
| Banyak board sekaligus | ? | ? | Ya | ? | ? | 4 |
| Jembatan ke Arduino asli | ? | ? | ? | ? | ? | 2 |
| Gambar berlabel untuk laporan | ? | Sbg (screenshot) | Sbg (ekspor skema, berbayar) | ? | ? | 1 |

**Kesimpulan**
- **Velxio** paling dekat dengan rencana ini. Aplikasi desktop offline-nya termasuk fitur berbayar, dan inti sumber terbukanya berlisensi AGPLv3.
- "Desktop dan offline" saja bukan pembeda: SimulIDE dan Proteus sudah begitu.
- **Pembeda yang masuk akal:** gratis dan ringan, peringatan merah yang menjelaskan salah rangkai, jembatan ke Arduino asli, dan gambar berlabel untuk laporan.

**Sumber:** wokwi.com/pricing, velxio.dev, simulide.org, github.com/SKSasykin/SimulIDE-dev, breadboardhub.com, all3dp.com, zbotic.in, bluegrays.com.

## 12. Keputusan (27 Desember 2026)
| Hal | Keputusan |
|---|---|
| Raspi | Raspberry Pi Pico |
| Pemakaian | sendiri, mungkin dibagikan |
| Pengerjaan | sendiri, dibantu AI |
| Sistem operasi | Windows dan Linux |
| Komponen salah rangkai | cukup peringatan merah |
| Struktur aplikasi | inti ringan + add-on yang bisa dipasang |

## 13. Langkah berikutnya
1. Rancang antarmuka add-on, lalu buat prototipe kecil: Uno + LED + resistor, emulator AVR tersambung ke ngspice.
2. Tambahkan peringatan merah untuk LED tanpa resistor.
3. Lengkapi komponen tahap 1.

**Persiapan untuk GawePCB** (dikembangkan setelah simulator jadi)
- Simpan daftar komponen, ID, nama dan nomor pin sebagai file data terpisah, supaya bisa dipakai ulang GawePCB.
- Pisahkan kode kanvas rangkaian dari logika simulasi, supaya bisa dipakai ulang.

## 14. Yang harus disiapkan (untuk tahap 1)

**Komputer dan software**
- [ ] Laptop/PC Windows atau Linux
- [ ] Node.js (versi LTS)
- [ ] Git, dan akun GitHub untuk cadangan kode
- [ ] VS Code atau editor lain
- [ ] Asisten AI untuk ngoding
- [ ] arduino-cli dan core `arduino:avr`
- [ ] ngspice

- [ ] Rust (lewat rustup)
- [ ] Windows: Microsoft C++ Build Tools dan WebView2
- [ ] Linux: paket pengembangan WebKitGTK

**Dipasang saat proyek dibuat:** Tauri, Svelte, avr8js.

**Perangkat asli untuk pembanding**
- [ ] Arduino Uno atau Nano + kabel USB
- [ ] Breadboard dan kabel jumper
- [ ] Resistor 220 Ω, 1 kΩ, 10 kΩ
- [ ] Kapasitor 100 nF dan 100 µF
- [ ] LED, tombol, potensiometer
- [ ] LDR, LM35, buzzer, servo kecil
- [ ] Multimeter

**Bahan proyek**
- [ ] Nama aplikasi
- [ ] 5 sampai 10 rangkaian dan sketch yang biasa dipakai, untuk bahan uji
- [ ] Catatan kekurangan simulator yang sudah pernah dipakai

