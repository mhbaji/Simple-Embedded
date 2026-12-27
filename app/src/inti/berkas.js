// Buka dan simpan file proyek lewat dialog sistem.
import { invoke, isTauri } from '@tauri-apps/api/core';
import { open, save, ask } from '@tauri-apps/plugin-dialog';

const filters = [{ name: 'Proyek Simple Embedded', extensions: ['seproj'] }];
const pastikanDesktop = () => {
  if (!isTauri()) throw new Error('Hanya bisa di aplikasi desktop.');
};

export async function simpan(teks, lokasi) {
  pastikanDesktop();
  let tujuan = lokasi ?? (await save({ filters, defaultPath: 'proyek.seproj' }));
  if (!tujuan) return null;
  if (!tujuan.toLowerCase().endsWith('.seproj')) tujuan += '.seproj';
  await invoke('tulis_proyek', { lokasi: tujuan, isi: teks });
  return tujuan;
}

export async function buka() {
  pastikanDesktop();
  const lokasi = await open({ filters, multiple: false, directory: false });
  if (!lokasi) return null;
  return { lokasi, teks: await invoke('baca_proyek', { lokasi }) };
}

export const bolehBuang = () =>
  ask('Perubahan belum disimpan. Lanjutkan tanpa menyimpan?', { title: 'Simple Embedded', kind: 'warning' });

const filterIno = [{ name: 'Sketch Arduino', extensions: ['ino'] }];

export async function eksporIno(kode) {
  pastikanDesktop();
  let tujuan = await save({ filters: filterIno, defaultPath: 'sketch.ino' });
  if (!tujuan) return null;
  if (!tujuan.toLowerCase().endsWith('.ino')) tujuan += '.ino';
  await invoke('tulis_proyek', { lokasi: tujuan, isi: kode });
  return tujuan;
}

export async function imporIno() {
  pastikanDesktop();
  const lokasi = await open({ filters: filterIno, multiple: false, directory: false });
  return lokasi ? invoke('baca_proyek', { lokasi }) : null;
}
