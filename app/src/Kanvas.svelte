<script>
  import { ambilKomponen } from './inti/registri.js';
  import { BOARD, PIN_BOARD, posisiPin, sambung, ubahKomponen } from './inti/rangkaian.js';

  let { rangkaian, pilihan = $bindable(), terang = {}, peringatan = [], ubah, mulaiGeser } = $props();

  let svg;
  let awalKabel = $state(null);
  let kursor = $state({ x: 0, y: 0 });
  let geser = null;

  const merah = (t) => peringatan.some((p) => p.target === t);
  const label = (ohm) => (ohm >= 1e6 ? `${ohm / 1e6} MΩ` : ohm >= 1000 ? `${ohm / 1000} kΩ` : `${ohm} Ω`);
  const jalur = (a, b) => `M${a.x} ${a.y} H${(a.x + b.x) / 2} V${b.y} H${b.x}`;
  // Kabel ke board berjalan mendatar dari pin board, baru naik di dekat komponen.
  function jalurKabel(w) {
    const [awal, akhir] = w.ke.k === 'uno' ? [w.ke, w.dari] : [w.dari, w.ke];
    const a = posisiPin(rangkaian, awal);
    const b = posisiPin(rangkaian, akhir);
    return awal.k === 'uno' && akhir.k !== 'uno' ? `M${a.x} ${a.y} H${b.x} V${b.y}` : jalur(a, b);
  }

  function titik(e) {
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse());
    return { x: p.x, y: p.y };
  }

  function tekanKomponen(e, k) {
    e.stopPropagation();
    pilihan = { jenis: 'komponen', id: k.id };
    const p = titik(e);
    geser = { id: k.id, dx: p.x - k.x, dy: p.y - k.y, tercatat: false };
  }

  function gerak(e) {
    kursor = titik(e);
    if (!geser) return;
    const x = Math.max(0, Math.round((kursor.x - geser.dx) / 10) * 10);
    const y = Math.max(0, Math.round((kursor.y - geser.dy) / 10) * 10);
    const k = rangkaian.komponen.find((c) => c.id === geser.id);
    if (!k || (k.x === x && k.y === y)) return;
    if (!geser.tercatat) {
      mulaiGeser();
      geser.tercatat = true;
    }
    ubah(ubahKomponen(rangkaian, geser.id, { x, y }), false);
  }

  function tekanPin(e, ref) {
    e.stopPropagation();
    if (!awalKabel) {
      awalKabel = ref;
      kursor = titik(e);
      return;
    }
    ubah(sambung(rangkaian, awalKabel, ref));
    awalKabel = null;
  }

  function latar() {
    awalKabel = null;
    pilihan = null;
  }

  export function batal() {
    awalKabel = null;
  }
</script>

<svelte:window onpointerup={() => (geser = null)} />

<!-- svelte-ignore a11y_no_static_element_interactions -->
<svg bind:this={svg} viewBox="0 0 640 420" onpointermove={gerak} onpointerdown={latar}>
  <rect x={BOARD.x} y={BOARD.y} width={BOARD.lebar} height={BOARD.tinggi} rx="8" fill="#0f6e74" />
  <text x={BOARD.x + 12} y={BOARD.y + 24} fill="#fff" font-weight="bold">Arduino Uno</text>

  {#each rangkaian.kabel as w, i}
    {const d = $derived(jalurKabel(w))}
    <path {d} class={['kabel', { dipilih: pilihan?.jenis === 'kabel' && pilihan.id === i }]} />
    <path {d} class="sentuh" data-kabel={i}
      onpointerdown={(e) => { e.stopPropagation(); pilihan = { jenis: 'kabel', id: i }; }} />
  {/each}

  {#each rangkaian.komponen as k (k.id)}
    {const def = $derived(ambilKomponen(k.jenis))}
    <g class="komponen" data-id={k.id} onpointerdown={(e) => tekanKomponen(e, k)}
      transform="translate({k.x} {k.y}) rotate({k.putar} {def.lebar / 2} {def.tinggi / 2})">
      {#if pilihan?.jenis === 'komponen' && pilihan.id === k.id}
        <rect x="-4" y="-4" width={def.lebar + 8} height={def.tinggi + 8} class="bingkai" />
      {/if}
      {#if k.jenis === 'resistor'}
        <path d="M0 10 H80" class="kaki" />
        <rect x="14" y="1" width="52" height="18" rx="6" fill="#d9b98a" stroke="#6b5434" />
      {:else if k.jenis === 'led-merah'}
        {const t = $derived(terang[k.id] ?? 0)}
        <path d="M0 20 H60" class="kaki" />
        <circle cx="30" cy="20" r="26" fill="#ff3b30" opacity={t * 0.35} />
        <circle cx="30" cy="20" r="15" fill="#ff3b30" fill-opacity={0.18 + t * 0.82}
          stroke={merah(k.id) ? '#e11d2e' : '#7a1f1a'} stroke-width={merah(k.id) ? 5 : 2} />
        <path d="M37 9 V31" stroke="#7a1f1a" stroke-width="3" />
      {:else}
        <rect width={def.lebar} height={def.tinggi} rx="4" fill="#ddd" stroke="#555" />
      {/if}
    </g>
    <text x={k.x + def.lebar / 2} y={k.y - 8} text-anchor="middle" class="nama">
      {k.id}{k.jenis === 'resistor' ? ` · ${label(k.nilai.ohm)}` : ''}
    </text>
  {/each}

  {#if awalKabel}
    <path d={jalur(posisiPin(rangkaian, awalKabel), kursor)} class="kabel sementara" />
  {/if}

  {#each PIN_BOARD as p}
    {const pos = $derived(posisiPin(rangkaian, { k: 'uno', p }))}
    <text x={pos.x - 12} y={pos.y + 4} text-anchor="end" fill="#fff" class="nama">{p}</text>
    <circle cx={pos.x} cy={pos.y} r="6" class="pin" data-pin="uno.{p}"
      fill={merah(p) ? '#e11d2e' : p === 'GND' ? '#333' : '#f4c542'}
      onpointerdown={(e) => tekanPin(e, { k: 'uno', p })} />
  {/each}

  {#each rangkaian.komponen as k (k.id)}
    {#each ambilKomponen(k.jenis).pin as p}
      {const pos = $derived(posisiPin(rangkaian, { k: k.id, p: p.nama }))}
      <circle cx={pos.x} cy={pos.y} r="6" class="pin" fill="#fff" stroke="#222" stroke-width="2"
        data-pin="{k.id}.{p.nama}" onpointerdown={(e) => tekanPin(e, { k: k.id, p: p.nama })}>
        <title>{k.id} kaki {p.nama}{p.nama === 'A' ? ' (anoda, +)' : p.nama === 'K' ? ' (katoda, -)' : ''}</title>
      </circle>
    {/each}
  {/each}
</svg>

<style>
  svg { width: 100%; flex: 1; min-height: 0; touch-action: none; user-select: none; background: #fafafa; border-radius: 8px; }
  .kabel { fill: none; stroke: #222; stroke-width: 3; }
  .kabel.dipilih { stroke: #2563eb; stroke-width: 5; }
  .kabel.sementara { stroke-dasharray: 6 5; pointer-events: none; }
  .sentuh { fill: none; stroke: transparent; stroke-width: 14; cursor: pointer; }
  .kaki { stroke: #888; stroke-width: 3; }
  .komponen { cursor: grab; }
  .bingkai { fill: none; stroke: #2563eb; stroke-dasharray: 4 3; }
  .pin { cursor: crosshair; }
  .nama { font-size: 12px; pointer-events: none; }
</style>
