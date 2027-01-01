// Suara nama pequrban: petugas membuat MP3 dari daftar nama di aplikasi suara, lalu panel memotongnya per nama.
// Disimpan di perangkat ini saja, tidak dikirim ke server dan tidak ikut ke repositori.
const teksNama = a => ((PANGGILAN[a.sebutan] || '') + ' ' + namaUcap(a.nama)).trim() + '.', kunciNama = t => t.toLowerCase().replace(/\s+/g, ' ');
const LAJU_NAMA = 24000, SEKALI_NAMA = 20; let adaNama = new Set(); // kunci nama yang sudah bersuara di perangkat ini
const SimpananNama = (() => {
  let janji = null; const buka = () => janji = janji || new Promise((ok, gagal) => { const r = indexedDB.open('qurban-suara-nama-' + CFG.TAHUN, 1); r.onupgradeneeded = () => r.result.createObjectStore('nama', { keyPath: 'kunci' }); r.onsuccess = () => ok(r.result); r.onerror = () => { janji = null; gagal(r.error); }; });
  const kerja = async (mode, fn) => { const db = await buka(); return new Promise((ok, gagal) => { const t = db.transaction('nama', mode), r = fn(t.objectStore('nama')); t.oncomplete = () => ok(r && r.result); t.onerror = t.onabort = () => gagal(t.error); }); };
  return {
    kunci: () => kerja('readonly', s => s.getAllKeys()), ambil: k => kerja('readonly', s => s.get(k)),
    simpan: l => kerja('readwrite', s => { l.forEach(x => s.put(x)); }), hapus: k => kerja('readwrite', s => s.delete(k))
  };
})();
const segarkanNama = async () => { try { adaNama = new Set(await SimpananNama.kunci()); } catch (e) {} }; segarkanNama();
function jadiBuffer(isi) { belSuara = belSuara || new (window.AudioContext || window.webkitAudioContext)(); const b = belSuara.createBuffer(1, isi.length, LAJU_NAMA), c = b.getChannelData(0); for (let i = 0; i < isi.length; i++) c[i] = isi[i] / 32768; return b; }
/** Suara nama untuk satu panggilan: Map kunci ke AudioBuffer. Nama yang tidak ada di sini dibacakan browser. */
async function muatNama(g) {
  const m = new Map(); for (const a of g.orang) { const k = kunciNama(teksNama(a)); if (adaNama.has(k) && !m.has(k)) try { const x = await SimpananNama.ambil(k); if (x) m.set(k, jadiBuffer(x.isi)); } catch (e) {} } return m;
}
/** Memotong rekaman menjadi n nama pada n-1 jeda terpanjang. yakin = jeda antarnama jelas lebih panjang daripada jeda di dalam nama. */
function potongNama(x, laju, n) {
  const H = Math.round(laju / 100), db = []; for (let i = 0; i + H <= x.length; i += H) { let s = 0; for (let j = i; j < i + H; j++) s += x[j] * x[j]; db.push(10 * Math.log10(s / H + 1e-10)); }
  const batas = Math.max(-58, [...db].sort((a, b) => b - a)[Math.floor(db.length * .05)] - 36), bunyi = db.map(v => v > batas), awal = bunyi.indexOf(true), akhir = bunyi.lastIndexOf(true); if (awal < 0) return null;
  const jeda = []; for (let i = awal; i <= akhir; i++) if (!bunyi[i]) { const a = i; while (!bunyi[i]) i++; if (i - a >= 12) jeda.push([a, i]); }
  jeda.sort((a, b) => b[1] - b[0] - a[1] + a[0]); if (jeda.length < n - 1) return null;
  const pakai = jeda.slice(0, n - 1), lain = jeda[n - 1], yakin = !pakai.length ? !lain || lain[1] - lain[0] < 45 : !lain || pakai[n - 2][1] - pakai[n - 2][0] > 1.25 * (lain[1] - lain[0]); pakai.sort((a, b) => a[0] - b[0]);
  const potongan = []; for (let i = 0; i < n; i++) { const a = i ? pakai[i - 1][1] : awal, z = i < n - 1 ? pakai[i][0] : akhir + 1; potongan.push(x.subarray(Math.max(0, (a - 6) * H), Math.min(x.length, (z + 8) * H))); }
  return { potongan, yakin };
}
// Kerasnya disamakan dengan rekaman panggilan (sekitar -17 dB), tanpa pecah.
function samakanKeras(x) { let s = 0, p = 0; for (const v of x) { s += v * v; p = Math.max(p, Math.abs(v)); } const k = Math.min(.14 / Math.sqrt(s / x.length + 1e-9), .97 / (p || 1)); return Int16Array.from(x, v => Math.round(v * k * 32767)); }
async function bacaMp3(f) {
  const a = await f.arrayBuffer(), o = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(1, 1, LAJU_NAMA);
  try { return (await new Promise((ok, gagal) => o.decodeAudioData(a, ok, gagal))).getChannelData(0); } catch (e) { throw new Error('Berkas suara tidak bisa dibaca. Coba MP3 atau WAV.'); }
}
/** Nama yang mungkin dipanggil: pesanan yang disembelih di Al-Hanif, ditambah yang sudah ada di antrian. */
function namaPerlu() {
  const m = new Map(), isiNama = a => { if (a.nama) { const t = teksNama(a); m.set(kunciNama(t), t); } };
  ((isiAntre && isiAntre.daftar) || []).filter(a => a.status !== 'selesai' && !a.batal).forEach(isiNama); data.pesanan.filter(p => p.status !== 'batal' && dikelola(p.pengelolaan)).forEach(p => isiNama({ sebutan: p.sebutan, nama: p.nama_pequrban })); return m;
}
function putarNama(isi) { const b = jadiBuffer(isi); belSuara.resume(); hentikanRekaman(); const n = belSuara.createBufferSource(); n.buffer = b; n.connect(belSuara.destination); n.start(); sumberRekaman.push(n); }
async function dialogNama() {
  await segarkanNama(); const perlu = namaPerlu(), belum = [...perlu].filter(([k]) => !adaNama.has(k)), l = belum.slice(0, SEKALI_NAMA), sudah = [...perlu].filter(([k]) => adaNama.has(k)), teks = l.map(x => x[1]).join('\n\n'), hasil = h('div', { style: 'display:grid;gap:10px' });
  const kotak = h('textarea', { rows: 8, readonly: true }); kotak.value = teks;
  const baris = (nama, main, ...lain) => h('div.baris', { style: 'justify-content:space-between' }, h('span', null, nama), h('div.baris', null, h('button.tbl.polos.kecil', { type: 'button', 'aria-label': 'Dengarkan ' + nama, onclick: main }, '▶'), ...lain));
  const olah = async ev => {
    const f = ev.target.files[0]; if (!f) return; hasil.replaceChildren(h('p', null, 'Memotong suara…'));
    try {
      const r = potongNama(await bacaMp3(f), LAJU_NAMA, l.length); if (!r) throw new Error('Jeda antarnama tidak cukup. Pastikan berkas ini berisi ' + l.length + ' nama di atas, dengan jeda di antaranya.');
      const isi = r.potongan.map(samakanKeras);
      hasil.replaceChildren(h('div.info' + (r.yakin ? '' : '.salah'), { role: 'status' }, r.yakin ? 'Terpotong menjadi ' + l.length + ' nama. Dengarkan dulu, pastikan suaranya cocok dengan namanya.' : 'Batas antarnama kurang jelas. Dengarkan satu per satu sebelum menyimpan.'), ...l.map(([, t], i) => baris(t, () => putarNama(isi[i]))),
        h('button.tbl', { type: 'button', onclick: e => sibuk(e.currentTarget, 'Menyimpan…', async () => {
          try { await SimpananNama.simpan(l.map(([k], i) => ({ kunci: k, isi: isi[i] }))); } catch (x) { throw new Error('Suara tidak bisa disimpan di perangkat ini. Periksa ruang penyimpanan, dan jangan memakai mode samaran.'); }
          if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); await dialogNama(); pesan('Suara ' + l.length + ' nama tersimpan di perangkat ini');
        }) }, 'Sudah cocok, simpan'));
    } catch (e) { hasil.replaceChildren(h('div.info.salah', { role: 'alert' }, e.message)); } ev.target.value = '';
  };
  dialog('Suara nama pequrban', h('p', null, h('b', null, sudah.length + ' dari ' + perlu.size + ' nama'), ' sudah bersuara di perangkat ini. Nama lain dibacakan suara browser.'),
    l.length > 0 && bidang('1. Salin ' + l.length + ' nama ini ke aplikasi suara Anda', kotak, 'Pakai suara yang sama dengan rekaman panggilan, lalu unduh hasilnya sebagai satu berkas MP3.'),
    l.length > 0 && h('button.tbl.polos.kecil', { type: 'button', onclick: async () => { try { await navigator.clipboard.writeText(teks); pesan('Daftar nama disalin'); } catch (e) { kotak.focus(); kotak.select(); pesan('Tekan Salin pada teks yang terpilih', 'salah'); } } }, 'Salin daftar'),
    l.length > 0 && bidang('2. Pilih berkas suaranya', h('input', { type: 'file', accept: 'audio/*,.mp3,.wav,.m4a', onchange: olah }), belum.length > l.length ? 'Setelah disimpan, ' + (belum.length - l.length) + ' nama berikutnya ditampilkan.' : ''), hasil,
    sudah.length > 0 && h('details', null, h('summary', null, sudah.length + ' nama yang sudah bersuara'), sudah.map(([k, t]) => { const b = baris(t, async () => { const x = await SimpananNama.ambil(k); if (x) putarNama(x.isi); }, h('button.tbl.polos.kecil', { type: 'button', onclick: e => sibuk(e.currentTarget, '…', async () => { await SimpananNama.hapus(k); await dialogNama(); }) }, 'Hapus')); return b; })),
    h('small', null, 'Lakukan ini di perangkat yang dipakai memanggil, karena suaranya hanya tersimpan di sana.'));
}
