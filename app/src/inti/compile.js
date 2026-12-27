// Compile lewat arduino-cli (dijalankan oleh sisi Rust).
import { invoke, isTauri } from '@tauri-apps/api/core';

export async function compile(kode, fqbn) {
  if (!isTauri()) throw new Error('Compile hanya bisa di aplikasi desktop (npm run tauri dev).');
  return invoke('compile_sketch', { kode, fqbn });
}
