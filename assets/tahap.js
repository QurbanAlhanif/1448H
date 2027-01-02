// Tab Tahapan hewan: kuliti, cacah, dan timbang dicatat jam mulai dan selesainya untuk setiap hewan. Sembelihnya sendiri ditandai di Kendali hari H atau Antrian.
const NAMA_TAHAP = ['Kuliti', 'Cacah', 'Timbang'], saringTahap = { isi: 'proses', cari: '' };
let isiTahap = null, siapaTahap = '', waktuTahap = 0, gagalTahap = false, urutTahap = 0;
const langkahTahap = x => x.tahap.filter(Boolean).length, jamTahap = w => w ? tgl(w, 1).slice(-5).replace(':', '.') : '';
const kataTahap = n => (n % 2 ? 'Selesai ' : 'Mulai ') + NAMA_TAHAP[Math.floor(n / 2)].toLowerCase(); // langkah ke-n, mulai dari 0
const keadaanTahap = x => langkahTahap(x) === 6 ? 'selesai' : x.sembelih ? 'proses' : 'belum';
function tabTahap() {
  if (siapaTahap !== saya.username) { isiTahap = null; siapaTahap = saya.username; }
  const w = h('div', { id: 'wadahTahap', style: 'display:grid;gap:14px' }, h('p.kosong', null, 'Memuat…')); if (isiTahap) w.replaceChildren(...badanTahap());
  muatTahap(w); return [w];
}
function susunTahap(d) { urutTahap++; isiTahap = d; waktuTahap = Date.now(); gagalTahap = false; gambarTahap(); }
function gambarTahap() { const w = $('#wadahTahap'); if (!w || !isiTahap) return; const fokus = document.activeElement === $('#cariTahap'), y = scrollY; w.replaceChildren(...badanTahap()); if (fokus) { const c = $('#cariTahap'); c.focus(); c.setSelectionRange(c.value.length, c.value.length); } scrollTo(0, y); }
async function muatTahap(w) {
  const no = ++urutTahap;
  try { const d = await panggil('dataTahap'); if (no === urutTahap) susunTahap(d); }
  catch (e) { if (e.kode === 'SESI') return keluar(); if (no !== urutTahap) return; gagalTahap = true; if (isiTahap) gambarTahap(); else if (w) w.replaceChildren(h('div.info.salah', null, e.message)); }
}
const lihatTahap = () => saya && tab === 'tahap' && !!$('#wadahTahap') && !document.hidden;
setInterval(() => { if (lihatTahap() && !dlg.open) muatTahap(); }, 30e3);
document.addEventListener('visibilitychange', () => { if (lihatTahap()) muatTahap(); });
/** Tiga tahap dalam satu baris. Dipakai juga di Kendali hari H. */
function barisTahap(x) {
  const n = langkahTahap(x);
  return h('div.barisTahap', null, NAMA_TAHAP.map((t, i) => { const a = x.tahap[i * 2], b = x.tahap[i * 2 + 1]; return h('div' + (b ? '.sudah' : a ? '.kini' : ''), null, h('b', null, t), h('small', null, b ? jamTahap(a) + '–' + jamTahap(b) : a ? 'sejak ' + jamTahap(a) : n === i * 2 && x.sembelih ? 'berikutnya' : 'belum')); }));
}
function badanTahap() {
  const s = saringTahap, d = isiTahap, jml = t => d.unit.filter(x => keadaanTahap(x) === t).length, c = s.cari.trim().toLowerCase().replace(/^(id)?\s*#\s*/, '');
  const ubah = (x, ke, urung, teks, kelas) => h('button.tbl' + kelas, { onclick: ev => sibuk(ev.currentTarget, 'Menyimpan…', async () => susunTahap(await panggil('tandaiTahap', { kunci: x.kunci, ke, urung }))) }, teks);
  const kartu = x => { const n = langkahTahap(x), k = keadaanTahap(x);
    return h('div.kartu', null, h('div.baris', { style: 'justify-content:space-between' }, h('b.kodeTahap', null, x.patungan ? 'Sapi ' + x.kunci : 'ID#' + x.kunci), h('span.tanda' + (k === 'selesai' ? '.LUNAS' : ''), null, k === 'selesai' ? 'Selesai' : k === 'belum' ? 'Belum disembelih' : n % 2 ? 'Sedang di' + NAMA_TAHAP[(n - 1) / 2].toLowerCase() : n ? kataTahap(n - 1) : 'Sudah disembelih')),
      h('small', null, x.kelas + ' · ' + (x.orang.length > 1 ? x.orang.length + ' pequrban' : x.orang[0]) + (x.sembelih && x.sembelih.waktu ? ' · disembelih ' + jamTahap(x.sembelih.waktu) : !x.sembelih && x.jam ? ' · perkiraan ' + x.jam.replace(':', '.') : '')), barisTahap(x),
      (k === 'proses' || n > 0) && h('div.baris', null, k === 'proses' && ubah(x, n + 1, false, kataTahap(n), ''), n > 0 && ubah(x, n - 1, true, 'Urungkan', '.polos.kecil'))); };
  const urut = x => { const n = langkahTahap(x); return n % 2 ? 0 : 1; }; // yang sedang dikerjakan di atas
  const l = d.unit.filter(x => c ? (x.kunci + ' ' + x.orang.join(' ')).toLowerCase().includes(c) : s.isi === 'semua' || keadaanTahap(x) === s.isi).sort((a, b) => urut(a) - urut(b));
  return [h('small', { role: 'status', class: gagalTahap ? 'minus' : '' }, (gagalTahap ? 'Tidak tersambung. Yang tampil adalah data pukul ' : 'Data pukul ') + jamTahap(waktuTahap) + (gagalTahap ? '.' : ', diperbarui sendiri tiap 30 detik.')),
    h('div.angkaKecil', null, [['Belum disembelih', jml('belum')], ['Sedang diproses', jml('proses')], ['Selesai ditimbang', jml('selesai')]].map(([a, b]) => h('div.kartu', null, h('small', null, a), h('b', null, b)))),
    d.lepas > 0 && h('div.info', null, d.lepas + ' bagian sapi patungan belum dibagi ke sapinya, jadi belum tampil di sini.'),
    h('div.kartu.saringKalung', null, bidang('Cari hewan', h('input', { id: 'cariTahap', type: 'search', placeholder: 'ID, kode sapi, atau nama', value: s.cari, oninput: ev => { s.cari = ev.target.value; gambarTahap(); } })), bidang('Tampilkan', pilihan('', [['proses', 'Sedang diproses'], ['belum', 'Belum disembelih'], ['selesai', 'Selesai'], ['semua', 'Semua']], s.isi, { onchange: ev => { s.isi = ev.target.value; gambarTahap(); } }))),
    l.length ? h('div.petakFoto', null, l.map(kartu)) : h('div.kartu.kosong', null, !d.unit.length ? 'Belum ada hewan yang disembelih di Al-Hanif.' : c ? 'Hewan tidak ditemukan.' : s.isi === 'proses' ? 'Belum ada hewan yang perlu diproses. Hewan muncul di sini setelah ditandai sudah disembelih.' : 'Tidak ada yang cocok dengan pilihan ini.')].filter(Boolean);
}
