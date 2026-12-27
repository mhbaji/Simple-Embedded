#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use std::{fs, process::Command, time::SystemTime};

/// Compile sketch dengan arduino-cli, hasilnya isi file .hex
#[tauri::command]
async fn compile_sketch(kode: String, fqbn: String) -> Result<String, String> {
    tauri::async_runtime::spawn_blocking(move || compile(&kode, &fqbn))
        .await
        .map_err(|e| e.to_string())?
}

fn compile(kode: &str, fqbn: &str) -> Result<String, String> {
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
            if o.status.success() {
                fs::read_to_string(keluaran.join("sketch.ino.hex")).map_err(|e| e.to_string())
            } else {
                Err(String::from_utf8_lossy(&o.stderr).into_owned())
            }
        });
    let _ = fs::remove_dir_all(&dasar);
    hasil
}

fn main() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![compile_sketch])
        .run(tauri::generate_context!())
        .expect("gagal menjalankan aplikasi");
}
