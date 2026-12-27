<script>
  import uno from '../data/uno.json';
  import led from '../data/led-merah.json';
  import { compile } from './inti/compile.js';
  import { buatChip } from './inti/chip.js';
  import { buatPenghitung } from './inti/analog.js';
  import { periksa } from './inti/aturan.js';

  const arus = buatPenghitung(uno, led);

  let kode = $state(`const int LED = 13;

void setup() {
  pinMode(LED, OUTPUT);
}

void loop() {
  digitalWrite(LED, HIGH);
  delay(500);
  digitalWrite(LED, LOW);
  delay(500);
}
`);
  let nomorPin = $state(13);
  let ohm = $state(220);
  let status = $state('Siap. Tekan Jalankan.');
  let galat = $state('');
  let sibuk = $state(false);
  let jalan = $state(false);
  let terang = $state(0);
  let arusSekarang = $state(0);
  let peringatan = $state([]);
  let rasio = $state(1);

  let pin = $derived(uno.pin.find((p) => p.nomor === nomorPin));
  let merahLed = $derived(peringatan.some((p) => p.target === 'led'));
  let merahPin = $derived(peringatan.some((p) => p.target === 'pin'));

  let chip, bingkai, waktuLalu;
  // Arus tertinggi untuk nilai resistor saat ini, supaya peringatan tidak ikut berkedip.
  let puncakTerlihat = 0;
  let ohmPuncak;
  let putaran = 0;

  function berhenti() {
    putaran++;
    cancelAnimationFrame(bingkai);
    jalan = false;
    terang = 0;
    arusSekarang = 0;
    peringatan = [];
    puncakTerlihat = 0;
  }

  async function jalankan() {
    berhenti();
    const nomor = putaran;
    galat = '';
    sibuk = true;
    try {
      status = 'Compile...';
      const hex = await compile(kode, uno.fqbn);
      if (nomor !== putaran) return;
      status = 'Menyiapkan simulasi...';
      await arus('tinggi', ohm);
      chip = buatChip(hex, uno, pin);
      jalan = true;
      status = 'Berjalan';
      waktuLalu = performance.now();
      bingkai = requestAnimationFrame(langkah);
    } catch (e) {
      status = 'Gagal';
      galat = String(e.message ?? e);
    } finally {
      sibuk = false;
    }
  }

  async function langkah(waktu) {
    const nomor = putaran;
    try {
      const dt = Math.min(Math.max(waktu - waktuLalu, 0), 50);
      rasio = waktu - waktuLalu > 0 ? dt / (waktu - waktuLalu) : 1;
      waktuLalu = waktu;
      if (dt > 0) {
        const porsi = chip.jalankan(Math.round((dt / 1000) * uno.clockHz));
        let rata = 0;
        const nilai = ohm;
        if (nilai !== ohmPuncak) {
          ohmPuncak = nilai;
          puncakTerlihat = 0;
        }
        let puncak = 0;
        for (const [keadaan, bagian] of Object.entries(porsi)) {
          if (bagian <= 0) continue;
          const i = await arus(keadaan, nilai);
          rata += i * bagian;
          puncak = Math.max(puncak, i);
        }
        if (nomor !== putaran) return;
        arusSekarang = rata;
        terang = Math.min(rata / 12, 1);
        puncakTerlihat = Math.max(puncakTerlihat, puncak);
        peringatan = periksa({ board: uno, led, pin, arusPuncakmA: puncakTerlihat });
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

<main>
  <section class="kiri">
    <div class="alat">
      <button class="utama" onclick={jalankan} disabled={sibuk}>Jalankan</button>
      <button onclick={berhenti} disabled={!jalan}>Berhenti</button>
      <span>{status}{#if jalan && rasio < 0.95} · {(rasio * 100).toFixed(0)}% waktu nyata{/if}</span>
    </div>
    <textarea bind:value={kode} spellcheck="false" aria-label="Kode sketch"></textarea>
    {#if galat}<pre class="galat">{galat}</pre>{/if}
  </section>

  <section class="kanan">
    <div class="alat">
      <label>Pin
        <select bind:value={nomorPin} onchange={berhenti}>
          {#each uno.pin as p}<option value={p.nomor}>{p.nama}</option>{/each}
        </select>
      </label>
      <label>Resistor
        <select bind:value={ohm}>
          <option value={0}>Tanpa resistor</option>
          <option value={100}>100 Ω</option>
          <option value={220}>220 Ω</option>
          <option value={1000}>1 kΩ</option>
          <option value={10000}>10 kΩ</option>
        </select>
      </label>
    </div>

    <svg viewBox="0 0 440 220" role="img" aria-label="Rangkaian LED">
      <rect x="10" y="30" width="130" height="160" rx="8" fill="#0f6e74" />
      <text x="75" y="62" text-anchor="middle" fill="#fff" font-weight="bold">{uno.nama}</text>
      <text x="130" y="104" text-anchor="end" fill="#fff">{pin.nama}</text>
      <text x="130" y="174" text-anchor="end" fill="#fff">GND</text>
      <circle cx="140" cy="100" r="6" fill={merahPin ? '#e11d2e' : '#f4c542'} />
      <circle cx="140" cy="170" r="6" fill="#444" />

      <path d="M146 100 H200 M270 100 H340 V118" class="kabel" />
      <path d="M340 156 V170 H146" class="kabel" />

      {#if ohm > 0}
        <rect x="200" y="88" width="70" height="24" rx="6" fill="#d9b98a" stroke="#6b5434" />
        <text x="235" y="78" text-anchor="middle">R1 {ohm >= 1000 ? `${ohm / 1000} kΩ` : `${ohm} Ω`}</text>
      {:else}
        <path d="M200 100 H270" class="kabel" />
      {/if}

      <circle cx="340" cy="137" r="34" fill="#ff3b30" opacity={terang * 0.35} />
      <circle cx="340" cy="137" r="19" fill="#ff3b30" fill-opacity={0.18 + terang * 0.82}
        stroke={merahLed ? '#e11d2e' : '#7a1f1a'} stroke-width={merahLed ? 5 : 2} />
      <text x="382" y="142">D1</text>
    </svg>

    <p>Arus LED: <b>{arusSekarang.toFixed(1)} mA</b></p>
    {#each peringatan as p}<p class="peringatan">{p.pesan}</p>{/each}
    <p class="catatan">Nomor pin di kode harus sama dengan pin yang dipilih.</p>
  </section>
</main>

<style>
  :global(body) { margin: 0; font-family: system-ui, sans-serif; color: #1c1c1e; background: #f4f4f5; }
  main { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; padding: 12px; height: 100vh; box-sizing: border-box; }
  section { display: flex; flex-direction: column; gap: 10px; min-height: 0; background: #fff; border-radius: 10px; padding: 12px; }
  .alat { display: flex; gap: 10px; align-items: center; flex-wrap: wrap; }
  button, select { font: inherit; padding: 6px 12px; }
  .utama { background: #0f6e74; color: #fff; border: 0; border-radius: 6px; }
  .utama:disabled { opacity: 0.5; }
  textarea { flex: 1; font: 14px/1.5 Consolas, monospace; padding: 10px; resize: none; }
  .galat { max-height: 30%; overflow: auto; background: #fff1f1; color: #9b1c1c; padding: 8px; margin: 0; white-space: pre-wrap; }
  svg { width: 100%; max-height: 320px; }
  .kabel { fill: none; stroke: #222; stroke-width: 3; }
  .peringatan { background: #e11d2e; color: #fff; border-radius: 6px; padding: 8px 12px; margin: 0; }
  .catatan { color: #6b6b70; font-size: 13px; }
</style>
