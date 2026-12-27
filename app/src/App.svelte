<script>
  import uno from '../data/uno.json';
  import Kanvas from './Kanvas.svelte';
  import Editor from './Editor.svelte';
  import { semuaKomponen, ambilKomponen } from './inti/registri.js';
  import { rangkaianContoh, rangkaianKosong, tambahKomponen, ubahKomponen, hapusKomponen, hapusKabel, gandakanKomponen } from './inti/rangkaian.js';
  import { keTeks, dariTeks } from './inti/proyek.js';
  import { simpan, buka, bolehBuang, eksporIno, imporIno } from './inti/berkas.js';
  import { compile } from './inti/compile.js';
  import { uraiPesan } from './inti/pesan.js';
  import { buatSimulasi } from './inti/simulasi.js';
  import { buatPenghitung } from './inti/analog.js';
  import { periksa, gabungPuncak, puncakKosong, catatan } from './inti/aturan.js';

  const hitung = buatPenghitung(uno);
  const KODE_AWAL = `const int LED = 13;

void setup() {
  pinMode(LED, OUTPUT);
}

void loop() {
  digitalWrite(LED, HIGH);
  delay(500);
  digitalWrite(LED, LOW);
  delay(500);
}
`;

  let kode = $state(KODE_AWAL);
  let rangkaian = $state.raw(rangkaianContoh());
  let pilihan = $state(null);
  let riwayat = $state.raw([]);
  let ulang = $state.raw([]);
  let lokasi = $state(null);
  let tersimpan = $state(keTeks({ kode: KODE_AWAL, rangkaian: rangkaianContoh() }));

  let status = $state('Siap. Tekan Jalankan.');
  let galat = $state('');
  let sibuk = $state(false);
  let jalan = $state(false);
  let terang = $state.raw({});
  let peringatan = $state.raw([]);
  let arusLed = $state.raw({});
  let rasio = $state(1);
  let kanvas;
  let editor;
  let keluaran = $state('');
  let diagnostik = $state.raw([]);
  // hasil compile terakhir, dipakai ulang selama kodenya sama
  let terkompilasi = $state.raw(null);
  let salinan = null;

  let berubah = $derived(keTeks({ kode, rangkaian }) !== tersimpan);
  let terpilih = $derived(pilihan?.jenis === 'komponen' ? rangkaian.komponen.find((k) => k.id === pilihan.id) : null);

  // --- edit rangkaian, undo dan redo ---
  function catat() {
    riwayat = [...riwayat.slice(-99), rangkaian];
    ulang = [];
  }
  function ubah(baru, dicatat = true) {
    if (baru === rangkaian) return;
    if (dicatat) catat();
    rangkaian = baru;
  }
  function mundur() {
    if (!riwayat.length) return;
    ulang = [...ulang, rangkaian];
    rangkaian = riwayat.at(-1);
    riwayat = riwayat.slice(0, -1);
    pilihan = null;
    kanvas.batal();
  }
  function maju() {
    if (!ulang.length) return;
    riwayat = [...riwayat, rangkaian];
    rangkaian = ulang.at(-1);
    ulang = ulang.slice(0, -1);
    pilihan = null;
    kanvas.batal();
  }
  function tambah(jenis) {
    const n = rangkaian.komponen.length;
    ubah(tambahKomponen(rangkaian, jenis, 250 + (n % 3) * 120, 130 + (Math.floor(n / 3) % 4) * 70));
    pilihan = { jenis: 'komponen', id: rangkaian.komponen.at(-1).id };
  }
  function hapus() {
    if (!pilihan) return;
    ubah(pilihan.jenis === 'kabel' ? hapusKabel(rangkaian, pilihan.id) : hapusKomponen(rangkaian, pilihan.id));
    pilihan = null;
    kanvas.batal();
  }
  function putar() {
    if (terpilih) ubah(ubahKomponen(rangkaian, terpilih.id, { putar: (terpilih.putar + 90) % 360 }));
  }
  function aturOhm(e) {
    const ohm = Number(e.target.value);
    if (e.target.value === '' || !(ohm >= 0)) {
      e.target.value = terpilih.nilai.ohm;
      return;
    }
    ubah(ubahKomponen(rangkaian, terpilih.id, { nilai: { ...terpilih.nilai, ohm } }));
  }

  // --- proyek ---
  async function aman(aksi) {
    galat = '';
    try {
      await aksi();
    } catch (e) {
      galat = String(e.message ?? e);
    }
  }
  function pakai(isi, asal) {
    berhenti();
    editor.muat(isi.kode);
    diagnostik = [];
    keluaran = '';
    galat = '';
    rangkaian = isi.rangkaian;
    riwayat = [];
    ulang = [];
    pilihan = null;
    kanvas.batal();
    lokasi = asal;
    tersimpan = keTeks(isi);
  }
  const lakukanSimpan = (sebagai = false) =>
    aman(async () => {
      const teks = keTeks({ kode, rangkaian });
      const tujuan = await simpan(teks, sebagai ? null : lokasi);
      if (!tujuan) return;
      lokasi = tujuan;
      tersimpan = teks;
      status = 'Tersimpan.';
    });
  const lakukanBuka = () =>
    aman(async () => {
      if (berubah && !(await bolehBuang())) return;
      const f = await buka();
      if (f) pakai(dariTeks(f.teks), f.lokasi);
    });
  const baru = () =>
    aman(async () => {
      if (berubah && !(await bolehBuang())) return;
      pakai({ kode: KODE_AWAL, rangkaian: rangkaianKosong() }, null);
    });

  const ekspor = () =>
    aman(async () => {
      if (await eksporIno(kode)) status = 'Sketch diekspor.';
    });
  const impor = () =>
    aman(async () => {
      const teks = await imporIno();
      if (teks === null) return;
      // lewat editor biasa supaya bisa di-undo
      editor.ganti(teks);
      diagnostik = [];
    });

  function tombol(e) {
    if (e.defaultPrevented) return; // sudah ditangani editor
    const mengetik = ['INPUT', 'SELECT'].includes(e.target.tagName) || !!e.target.closest?.('.cm-editor');
    const k = e.key.toLowerCase();
    const ctrl = e.ctrlKey || e.metaKey;
    if (ctrl && k === 's') lakukanSimpan(e.shiftKey);
    else if (ctrl && k === 'r') kompilasi();
    else if (ctrl && k === 'u') jalankan();
    else if (mengetik) return;
    else if (ctrl && k === 'z' && !e.shiftKey) mundur();
    else if (ctrl && (k === 'y' || k === 'z')) maju();
    else if (ctrl && k === 'c' && terpilih) salinan = terpilih;
    else if (ctrl && k === 'v' && salinan) {
      ubah(gandakanKomponen(rangkaian, salinan));
      salinan = rangkaian.komponen.at(-1);
      pilihan = { jenis: 'komponen', id: salinan.id };
    } else if (k === 'delete' || k === 'backspace') hapus();
    else if (k === 'r' && !ctrl) putar();
    else if (k === 'escape') kanvas.batal();
    else return;
    e.preventDefault();
  }

  // --- simulasi ---
  let arusPin = $state.raw({});
  let pemberitahuan = $state.raw([]);

  let sim, bingkai, waktuLalu;
  let putaran = 0;
  // Arus tertinggi sejak rangkaian terakhir berubah, supaya peringatan tidak ikut berkedip.
  let puncak = puncakKosong();
  let dihitungUntuk;

  function kosongkanHasil() {
    terang = {};
    arusLed = {};
    peringatan = [];
    arusPin = {};
    pemberitahuan = [];
    puncak = puncakKosong();
    dihitungUntuk = null;
  }
  function berhenti() {
    putaran++;
    cancelAnimationFrame(bingkai);
    jalan = false;
    sibuk = false;
    kosongkanHasil();
  }

  // Compile saja. Mengembalikan hex, atau null bila gagal.
  async function bangun(sumber) {
    galat = '';
    keluaran = '';
    diagnostik = [];
    status = 'Compile...';
    try {
      const h = await compile(sumber, uno.fqbn);
      terkompilasi = { kode: sumber, hex: h.hex };
      keluaran = h.keluaran.trim();
      diagnostik = uraiPesan(h.keluaran);
      status = 'Compile berhasil.';
      return h.hex;
    } catch (e) {
      galat = String(e.message ?? e);
      diagnostik = uraiPesan(galat);
      status = 'Compile gagal.';
      return null;
    }
  }

  async function kompilasi() {
    if (sibuk) return;
    sibuk = true;
    await bangun(kode);
    sibuk = false;
  }

  // "Unggah" ke board virtual: compile bila perlu, lalu jalankan dari awal.
  async function jalankan() {
    if (sibuk) return;
    berhenti();
    const nomor = putaran;
    sibuk = true;
    const hex = terkompilasi?.kode === kode ? terkompilasi.hex : await bangun(kode);
    if (nomor !== putaran) return;
    sibuk = false;
    if (!hex) return;
    try {
      sim = buatSimulasi({ hex, board: uno, hitung });
    } catch (e) {
      galat = String(e.message ?? e);
      status = 'Gagal.';
      return;
    }
    jalan = true;
    status = 'Berjalan';
    waktuLalu = performance.now();
    bingkai = requestAnimationFrame(langkah);
  }

  // Posisi komponen tidak memengaruhi listrik, jadi tidak masuk tanda.
  const tandaListrik = (r) => JSON.stringify([r.komponen.map((k) => [k.id, k.jenis, k.nilai]), r.kabel]);

  async function langkah(waktu) {
    const nomor = putaran;
    try {
      const jeda = waktu - waktuLalu;
      const dt = Math.min(Math.max(jeda, 0), 50);
      rasio = jeda > 0 ? dt / jeda : 1;
      waktuLalu = waktu;
      if (dt > 0) {
        const r = rangkaian;
        const tanda = tandaListrik(r);
        const h = await sim.jalankan(r, tanda, Math.round((dt / 1000) * uno.clockHz));
        if (nomor !== putaran) return;
        if (tanda !== dihitungUntuk) {
          dihitungUntuk = tanda;
          puncak = puncakKosong();
        }
        puncak = gabungPuncak(puncak, h.puncak);
        arusLed = h.led;
        arusPin = h.pin;
        terang = Object.fromEntries(Object.entries(h.led).map(([id, mA]) => [id, Math.min(mA / 12, 1)]));
        peringatan = periksa({ board: uno, rangkaian: r, puncak });
        pemberitahuan = catatan({ board: uno, rangkaian: r, mengambang: h.mengambang });
      }
      bingkai = requestAnimationFrame(langkah);
    } catch (e) {
      if (nomor !== putaran) return;
      berhenti();
      status = 'Gagal';
      galat = String(e.message ?? e);
    }
  }
</script>

<svelte:window onkeydown={tombol} />

{#snippet indikator()}
  {const dipakai = $derived(Object.entries(arusPin).filter(([, mA]) => mA >= 0.05))}
  {const total = $derived(dipakai.reduce((a, [, mA]) => a + mA, 0))}
  <div class="arus-pin">
    {#each dipakai as [p, mA]}
      <label>{p}
        <meter min="0" max={uno.arusMaksPinmA} low={uno.arusAmanPinmA} high={uno.arusAmanPinmA} optimum="0" value={mA}></meter>
        {mA.toFixed(1)} mA
      </label>
    {/each}
    <span>Total pin: <b>{total.toFixed(1)}</b> / {uno.arusMaksTotalmA} mA</span>
  </div>
{/snippet}

<main>
  <section>
    <div class="alat">
      <button onclick={kompilasi} disabled={sibuk} title="Ctrl+R">Compile</button>
      <button class="utama" onclick={jalankan} disabled={sibuk} title="Ctrl+U">Jalankan</button>
      <button onclick={berhenti} disabled={!jalan && !sibuk}>Berhenti</button>
      <button onclick={baru}>Baru</button>
      <button onclick={lakukanBuka}>Buka</button>
      <button onclick={() => lakukanSimpan()} title="Ctrl+S">Simpan</button>
      <button onclick={impor}>Impor .ino</button>
      <button onclick={ekspor}>Ekspor .ino</button>
    </div>
    <div class="info">
      {status}{#if jalan && rasio < 0.95} · {(rasio * 100).toFixed(0)}% waktu nyata{/if}
      · {lokasi ? lokasi.split(/[\\/]/).at(-1) : 'proyek baru'}{berubah ? ' (belum disimpan)' : ''}
      {#if jalan && terkompilasi?.kode !== kode}<b> · kode berubah, tekan Jalankan lagi</b>{/if}
    </div>
    <Editor bind:this={editor} bind:kode {diagnostik} compile={kompilasi} unggah={jalankan} />
    {#if diagnostik.length}
      <div class="daftar">
        {#each diagnostik as d}
          <button class={d.jenis} onclick={() => editor.keBaris(d.baris, d.kolom)}>Baris {d.baris}: {d.pesan}</button>
        {/each}
      </div>
    {/if}
    {#if galat}<pre class="galat">{galat}</pre>{:else if keluaran}<pre class="keluaran">{keluaran}</pre>{/if}
  </section>

  <section>
    <div class="alat">
      {#each semuaKomponen() as k}<button onclick={() => tambah(k.id)}>+ {k.nama}</button>{/each}
      <button onclick={mundur} disabled={!riwayat.length} title="Ctrl+Z">Undo</button>
      <button onclick={maju} disabled={!ulang.length} title="Ctrl+Y">Redo</button>
      <button onclick={putar} disabled={!terpilih} title="R">Putar</button>
      <button onclick={hapus} disabled={!pilihan} title="Delete">Hapus</button>
      {#if terpilih?.jenis === 'resistor'}
        <label>{terpilih.id}
          <input type="number" min="0" step="10" value={terpilih.nilai.ohm} onchange={aturOhm} /> Ω
        </label>
      {/if}
    </div>

    <Kanvas bind:this={kanvas} {rangkaian} bind:pilihan {terang} {peringatan} {ubah} mulaiGeser={catat} />

    {#if jalan}
      <div class="info">
        {#each rangkaian.komponen.filter((k) => ambilKomponen(k.jenis).arusAmanmA) as k}
          <span class="arus">Arus {k.id}: <b>{(arusLed[k.id] ?? 0).toFixed(1)} mA</b></span>
        {/each}
      </div>
    {/if}
    {#if jalan}
      {@render indikator()}
    {/if}
    {#each peringatan as p}<p class="peringatan">{p.pesan}</p>{/each}
    {#each jalan ? pemberitahuan : catatan({ board: uno, rangkaian }) as p}<p class="catatan">{p.pesan}</p>{/each}
    <p class="info">Klik satu titik, lalu titik lain untuk memasang kabel. Geser komponen untuk memindahkan.</p>
  </section>
</main>

<style>
  :global(body) { margin: 0; font-family: system-ui, sans-serif; color: #1c1c1e; background: #f4f4f5; }
  main { display: grid; grid-template-columns: minmax(300px, 2fr) 3fr; gap: 12px; padding: 12px; height: 100vh; box-sizing: border-box; }
  section { display: flex; flex-direction: column; gap: 8px; min-height: 0; min-width: 0; background: #fff; border-radius: 10px; padding: 12px; }
  .alat { display: flex; gap: 6px; align-items: center; flex-wrap: wrap; }
  button, input { font: inherit; padding: 5px 10px; }
  input { width: 90px; }
  .utama { background: #0f6e74; color: #fff; border: 0; border-radius: 6px; }
  .utama:disabled { opacity: 0.5; }
  .daftar { display: flex; flex-direction: column; gap: 4px; max-height: 20%; overflow: auto; }
  .daftar button { text-align: left; border: 0; border-radius: 4px; background: #fff1f1; color: #9b1c1c; }
  .daftar button.warning { background: #fff8e1; color: #7a5b00; }
  .keluaran { max-height: 18%; overflow: auto; background: #f4f4f5; padding: 8px; margin: 0; font-size: 12px; white-space: pre-wrap; }
  .galat { max-height: 30%; overflow: auto; background: #fff1f1; color: #9b1c1c; padding: 8px; margin: 0; white-space: pre-wrap; }
  .info { color: #6b6b70; font-size: 13px; margin: 0; }
  .arus { margin-right: 14px; }
  .arus-pin { display: flex; flex-wrap: wrap; gap: 4px 16px; font-size: 13px; max-height: 70px; overflow: auto; }
  .catatan { background: #fff4d6; color: #6b4e00; border-radius: 6px; padding: 6px 12px; margin: 0; font-size: 13px; }
  .peringatan { background: #e11d2e; color: #fff; border-radius: 6px; padding: 6px 12px; margin: 0; }
</style>
