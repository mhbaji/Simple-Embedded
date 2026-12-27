#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use std::{fs, process::Command, time::SystemTime};

#[derive(serde::Serialize)]
struct HasilCompile {
    hex: String,
    keluaran: String,
}

/// Compile sketch dengan arduino-cli, hasilnya isi file .hex dan pesannya
#[tauri::command]
async fn compile_sketch(kode: String, fqbn: String) -> Result<HasilCompile, String> {
    tauri::async_runtime::spawn_blocking(move || compile(&kode, &fqbn))
        .await
        .map_err(|e| e.to_string())?
}

fn compile(kode: &str, fqbn: &str) -> Result<HasilCompile, String> {
    let unik = SystemTime::now()
        .duration_since(SystemTime::UNIX_EPOCH)
        .map_err(|e| e.to_string())?
        .as_nanos();
    let dasar = std::env::temp_dir().join(format!("simple-embedded-{unik}"));
    let sketch = dasar.join("sketch");
    let keluaran = dasar.join("build");
    fs::create_dir_all(&sketch).map_err(|e| e.to_string())?;
    fs::write(sketch.join("sketch.ino"), kode).map_err(|e| e.to_string())?;

    let mut perintah = Command::new("arduino-cli");
    perintah
        .args(["compile", "--fqbn", fqbn, "--output-dir"])
        .arg(&keluaran)
        .arg(&sketch);
    #[cfg(windows)]
    {
        use std::os::windows::process::CommandExt;
        perintah.creation_flags(0x0800_0000); // tanpa jendela konsol
    }

    let hasil = perintah
        .output()
        .map_err(|e| format!("arduino-cli tidak bisa dijalankan: {e}"))
        .and_then(|o| {
            // path folder sementara dibuang supaya pesan menyebut sketch.ino saja
            let awalan = format!("{}{}", sketch.display(), std::path::MAIN_SEPARATOR);
            let bersih = |b: &[u8]| String::from_utf8_lossy(b).replace(&awalan, "");
            if o.status.success() {
                let hex = fs::read_to_string(keluaran.join("sketch.ino.hex")).map_err(|e| e.to_string())?;
                Ok(HasilCompile { hex, keluaran: bersih(&o.stdout) + &bersih(&o.stderr) })
            } else {
                Err(bersih(&o.stderr))
            }
        });
    let _ = fs::remove_dir_all(&dasar);
    hasil
}

/// Hanya file proyek (.seproj) dan sketch (.ino) yang boleh dibaca dan ditulis.
fn cek_berkas(lokasi: &str) -> Result<(), String> {
    let cocok = std::path::Path::new(lokasi)
        .extension()
        .is_some_and(|e| e.eq_ignore_ascii_case("seproj") || e.eq_ignore_ascii_case("ino"));
    cocok.then_some(()).ok_or_else(|| "Bukan file .seproj atau .ino".to_string())
}

#[tauri::command]
fn baca_proyek(lokasi: String) -> Result<String, String> {
    cek_berkas(&lokasi)?;
    fs::read_to_string(&lokasi).map_err(|e| format!("Gagal membuka: {e}"))
}

#[tauri::command]
fn tulis_proyek(lokasi: String, isi: String) -> Result<(), String> {
    cek_berkas(&lokasi)?;
    // tulis ke file sementara dulu supaya file lama tidak rusak bila gagal
    let sementara = format!("{lokasi}.tmp");
    fs::write(&sementara, isi)
        .and_then(|_| fs::rename(&sementara, &lokasi))
        .map_err(|e| format!("Gagal menyimpan: {e}"))
}

fn main() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .invoke_handler(tauri::generate_handler![compile_sketch, baca_proyek, tulis_proyek])
        .run(tauri::generate_context!())
        .expect("gagal menjalankan aplikasi");
}
