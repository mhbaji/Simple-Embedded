<script>
  import { onMount } from 'svelte';
  import { basicSetup } from 'codemirror';
  import { EditorState, Prec } from '@codemirror/state';
  import { EditorView, keymap } from '@codemirror/view';
  import { indentWithTab } from '@codemirror/commands';
  import { openSearchPanel } from '@codemirror/search';
  import { setDiagnostics } from '@codemirror/lint';
  import { cpp } from '@codemirror/lang-cpp';

  let { kode = $bindable(), diagnostik = [], compile, unggah } = $props();

  let wadah;
  let editor;

  const perintah = (kunci, fungsi) => ({ key: kunci, preventDefault: true, run: () => (fungsi(), true) });

  const keadaanBaru = (doc) =>
    EditorState.create({
      doc,
      extensions: [
        Prec.highest(keymap.of([
          perintah('Mod-r', () => compile()),
          perintah('Mod-u', () => unggah()),
          { key: 'Mod-h', preventDefault: true, run: openSearchPanel },
        ])),
        basicSetup,
        keymap.of([indentWithTab]),
        cpp(),
        EditorState.phrases.of({
          Find: 'Cari', Replace: 'Ganti', next: 'berikut', previous: 'sebelum', all: 'semua',
          'match case': 'besar-kecil', regexp: 'regex', 'by word': 'per kata',
          replace: 'ganti', 'replace all': 'ganti semua', close: 'tutup',
        }),
        EditorView.contentAttributes.of({ 'aria-label': 'Kode sketch' }),
        EditorView.updateListener.of((u) => {
          if (u.docChanged) kode = u.state.doc.toString();
        }),
      ],
    });

  onMount(() => {
    editor = new EditorView({ state: keadaanBaru(kode), parent: wadah });
    return () => editor.destroy();
  });

  // Dipakai saat membuka proyek: isi diganti dan riwayat undo dikosongkan.
  export function muat(teks) {
    editor.setState(keadaanBaru(teks));
    kode = teks;
  }

  export function ganti(teks) {
    editor.dispatch({ changes: { from: 0, to: editor.state.doc.length, insert: teks } });
  }

  export function keBaris(baris, kolom = 1) {
    const b = editor.state.doc.line(Math.min(Math.max(baris, 1), editor.state.doc.lines));
    editor.dispatch({ selection: { anchor: Math.min(b.from + kolom - 1, b.to) }, scrollIntoView: true });
    editor.focus();
  }

  $effect(() => {
    const doc = editor.state.doc;
    const daftar = diagnostik
      .filter((d) => d.baris >= 1 && d.baris <= doc.lines)
      .map((d) => {
        const b = doc.line(d.baris);
        return { from: Math.min(b.from + d.kolom - 1, b.to), to: b.to, severity: d.jenis, message: d.pesan };
      });
    editor.dispatch(setDiagnostics(editor.state, daftar));
  });
</script>

<div class="wadah" bind:this={wadah}></div>

<style>
  .wadah { flex: 1; min-height: 0; border: 1px solid #d4d4d8; border-radius: 6px; overflow: hidden; }
  .wadah :global(.cm-editor) { height: 100%; font-size: 14px; }
  .wadah :global(.cm-scroller) { font-family: Consolas, monospace; }
</style>
