# Simple Embedded

Simulator rangkaian mikrokontroler desktop (Windows dan Linux). Folder utama: C:\Dev Apps\Simple Embedded

## Acuan
- konsep/PRD-Simulator.md : kebutuhan produk (sumber utama)
- konsep/rencana-tahap-1.md : urutan pengerjaan tahap 1

## Struktur
- app/ : kode aplikasi (app/addons = add-on, app/data = data komponen dan pin, app/uji = rangkaian uji)
- konsep/ : dokumen konsep
- alat/ : skrip bantu

## Aturan kerja
- Jawab dalam Bahasa Indonesia, ringkas (sering dibaca di HP).
- Selesaikan satu langkah dan uji dulu sebelum lanjut.
- Setiap selesai tahap pengembangan, buat pesan commit berbahasa Indonesia yang menjelaskan perubahan, contoh:
  git add -A app && git commit -m "Simpan video lebih cepat: tambah trak audio langsung ke MP4 CameraX (Mp4AudioAppender), cadangan ke gabung ulang"
- Jika dokumen di luar app/ ikut berubah, sertakan di git add.
- Git disambungkan oleh pemilik proyek; jangan push tanpa diminta.
