// Label bungkus daging ber-QR dan pemindainya. QR hanya berisi alamat panel dan nomor ID, tanpa data pribadi.
const alamatBungkus = id => alamatWeb + 'panel.html#d=' + id;
function idDariQr(t) { const a = alamatWeb + 'panel.html#d=', m = t.startsWith(a) && /^\d{1,6}$/.exec(t.slice(a.length)); return m ? m[0] : ''; }
const mintaDaging = p => p.status !== 'batal' && (p.jatah === 'minta' || p.jatah === 'kosong');
const cariId = v => { const n = Number(String(v).replace(/\D/g, '')); return n ? data.pesanan.find(p => Number(p.id) === n) : null; };

/* ---------- Cetak label ---------- */
// Label 100 x 63 mm, 10 per lembar Folio/F4 tegak (215 x 330 mm, 2 kolom x 5 baris). Nomor ID dan kode hewan di dalam gambar anting telinga.
const ISI_LEMBAR = 10, saringLabel = { id: '', isi: 'belum', jumlah: '1', hewan: '' };
const jenisDaging = p => /^sapi/i.test(p.kelas) ? 'SAPI' : /^kambing/i.test(p.kelas) ? 'KAMBING' : 'DOMBA';
function isiLabelDaging() {
  const s = saringLabel, cocok = rentangId(s.id); if (!cocok) return [];
  return data.pesanan.filter(p => mintaDaging(p) && (s.isi === 'semua' || !p.diambil) && (!s.hewan || (jenisDaging(p) === 'SAPI') === (s.hewan === 'sapi')) && cocok(Number(p.id))).sort((a, b) => a.id - b.id);
}
function bentukAnting(garis = 456) { // garis = letak garis pemisah, 0 bila tanpa garis
  const t = document.createElement('template');
  t.innerHTML = '<svg viewBox="0 0 752 268" aria-hidden="true"><g fill="none" stroke="#1a2188" stroke-width="11"><path d="M42 66h62c50 0 48-60 106-60h492a44 44 0 0 1 44 44v168a44 44 0 0 1-44 44H210c-58 0-56-60-106-60H42a36 36 0 0 1-36-36v-64a36 36 0 0 1 36-36z"/><circle cx="81" cy="134" r="30"/>' + (garis ? '<path stroke-width="6" d="M' + garis + ' 58v152"/>' : '') + '</g></svg>'; return t.content.firstChild;
}
function lembarDaging(l) {
  const s = saringLabel, n = Number(s.jumlah), hal = [];
  const el = l.flatMap(p => Array.from({ length: n }, (_, i) => { const kode = /^sapi/i.test(p.kelas) && kodeSapi(p.grup);
    return h('div.label.dg', null, h('div.isiDg', null,
      h('div.atasDg', null, h('div.antingDg', null, bentukAnting(), h('div.pas', { 'data-maks': 12 }, h('span', null, Number(p.id))), h('div.pas', { 'data-maks': 12 }, h('span', null, kode ? kode.join('.') : INISIAL[p.kelas] || p.kelas))),
        h('div.urutDg', null, n > 1 && [h('small', null, 'Bungkus'), h('b', null, (i + 1) + ' dari ' + n)]), h('div.kelolaDg', null, h('img', { src: 'ikon/logo.svg', alt: '' }), h('span', null, CARA_KALUNG[p.pengelolaan] || ''))),
      h('div.pas.namaDg', { 'data-maks': 9 }, h('span', null, p.nama_pequrban)),
      h('div.bawahDg', null, h('div.pesananDg', null, h('small', null, 'Pesanan'), h('div.pas', { 'data-maks': 5.4 }, h('span', null, (p.request_daging || 'Belum diisi').replace(/(\d|[&+]) (?=\S)/g, '$1\u00a0')))), h('div.pas.catatanDg', { 'data-maks': 3.5 }, h('span', null, 'Catatan : ' + (p.catatan || '-'))), h('div.qrDg', null, gambarQr(alamatBungkus(p.id)))))); }));
  let u = $('#ukurKalung'); if (!u) document.body.append(u = h('div', { id: 'ukurKalung', 'aria-hidden': 'true' }));
  u.replaceChildren(...el); paskanHuruf(u); u.replaceChildren();
  for (let i = 0; i < el.length; i += ISI_LEMBAR) hal.push(h('div.lembarDaging', null, el.slice(i, i + ISI_LEMBAR)));
  return hal;
}
function siapkanLabelDaging() {
  if (!saya || tab !== 'labeldaging') return 0;
  $('#cetak')?.remove(); const l = isiLabelDaging();
  if (l.length) document.body.append(h('div', { id: 'cetak' }, h('style', null, '@page{size:215mm 330mm;margin:0}'), lembarDaging(l)));
  return l.length;
}
addEventListener('beforeprint', siapkanLabelDaging);
// Ukuran huruf diukur, jadi contoh digambar ulang begitu huruf labelnya selesai dimuat.
function hurufLabel(wadah, ulang) { Promise.all(['600', '700'].map(b => document.fonts.load(b + ' 20px DINish'))).then(() => { if (wadah.isConnected) ulang(); }).catch(() => {}); }
function tabLabelDaging() {
  const s = saringLabel, wadah = h('div', { style: 'display:grid;gap:12px' }), cetak = h('button.tbl', { onclick: ev => sibuk(ev.currentTarget, 'Menyiapkan…', async () => { if (!siapkanLabelDaging()) return; await document.fonts.ready; await Promise.all([...document.querySelectorAll('#cetak img')].map(i => i.decode().catch(() => {}))); print(); }) }, '');
  const isiDaftar = () => {
    const l = isiLabelDaging(), n = l.length * Number(s.jumlah), kosong = l.filter(p => p.jatah === 'kosong');
    cetak.disabled = !n; cetak.textContent = 'Cetak ' + n + ' label (' + Math.ceil(n / ISI_LEMBAR) + ' lembar F4)';
    wadah.replaceChildren(!rentangId(s.id) ? h('div.info.salah', { role: 'alert' }, 'Nomor ID belum benar. Contoh: 1-50, 63') : '', kosong.length ? h('div.info', null, kosong.length + ' pesanan belum diisi permintaan dagingnya: ID#' + kosong.slice(0, 15).map(p => p.id).join(', #') + (kosong.length > 15 ? ', dan lainnya' : '') + '. Lengkapi dulu sebelum mencetak.') : '',
      n ? h('small', null, 'Contoh lembar pertama.') : h('div.kartu.kosong', null, 'Tidak ada label yang cocok dengan pilihan ini.'), h('div.contohF4', null, lembarDaging(l.slice(0, Math.ceil(ISI_LEMBAR / Number(s.jumlah)))).slice(0, 1)));
  };
  const ubah = k => ev => { s[k] = ev.target.value; isiDaftar(); }; isiDaftar();
  hurufLabel(wadah, isiDaftar);
  return [h('div.kartu', null, h('div.baris', { style: 'align-items:center;justify-content:space-between' }, h('h2', null, 'Label bungkus daging'), cetak), h('p', null, 'Untuk plastik daging tiap pequrban yang minta bagian. Ukuran label 10 × 6,3 cm, 10 per lembar. Pada jendela cetak, pilih kertas F4 (Folio, 215 × 330 mm), margin "Tidak ada", dan skala 100%.')),
    h('div.kartu.saringKalung', null, bidang('Label tiap pesanan', pilihan('', [['1', '1 label'], ['2', '2 label'], ['3', '3 label'], ['4', '4 label']], s.jumlah, { onchange: ubah('jumlah') })),
      bidang('Hewan', pilihan('', [['', 'Semua'], ['kecil', 'Domba dan kambing'], ['sapi', 'Sapi']], s.hewan, { onchange: ubah('hewan') })), bidang('Tampilkan', pilihan('', [['belum', 'Belum diambil'], ['semua', 'Semua']], s.isi, { onchange: ubah('isi') })), bidang('Nomor ID', h('input', { value: s.id, placeholder: 'Semua. Contoh: 1-50, 63', oninput: ubah('id') }))), wadah];
}

/* ---------- Kamera ---------- */
let muatJsqr = null, suara = null;
function pembacaQr() {
  const sendiri = async () => {
    if (!window.jsQR) await (muatJsqr = muatJsqr || new Promise((ok, gagal) => { const s = h('script', { src: 'assets/jsqr.js' }); s.onload = ok; s.onerror = () => { muatJsqr = null; s.remove(); gagal(new Error('Pembaca QR gagal dimuat. Periksa internet, atau ketik nomor ID.')); }; document.head.append(s); }));
    const c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true });
    return async v => { const k = Math.min(1, 720 / Math.max(v.videoWidth, v.videoHeight)); c.width = Math.round(v.videoWidth * k); c.height = Math.round(v.videoHeight * k); x.drawImage(v, 0, 0, c.width, c.height); const r = jsQR(x.getImageData(0, 0, c.width, c.height).data, c.width, c.height, { inversionAttempts: 'dontInvert' }); return r ? r.data : ''; };
  };
  if (!window.BarcodeDetector) return sendiri();
  return BarcodeDetector.getSupportedFormats().then(f => { if (!f.includes('qr_code')) return sendiri(); const d = new BarcodeDetector({ formats: ['qr_code'] }); return async v => { const r = await d.detect(v); return r[0] ? r[0].rawValue : ''; }; }).catch(sendiri);
}
/** Kamera menyala selama jendelanya terbuka, dan selalu dimatikan setelahnya. */
async function nyalakanKamera(video, kena) {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error('Kamera tidak bisa dipakai di peramban ini. Ketik nomor ID saja.');
  let st; try { st = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } } }); }
  catch (e) { throw new Error(e.name === 'NotAllowedError' ? 'Kamera belum diizinkan. Izinkan kamera untuk halaman ini di pengaturan peramban, atau ketik nomor ID.' : 'Kamera tidak bisa dibuka. Tutup aplikasi lain yang memakai kamera, atau ketik nomor ID.'); }
  const hidup = () => video.isConnected && dlg.open;
  jagaLayar(); // layar tidak padam selama memindai
  try {
    if (!hidup()) return; video.srcObject = st; await video.play(); const baca = await pembacaQr(); let akhir = '', lihat = 0;
    while (hidup()) {
      if (st.getVideoTracks()[0].readyState === 'ended') throw new Error('Kamera terhenti. Tekan "Nyalakan kamera".');
      if (video.readyState >= 2 && video.videoWidth && !document.hidden) { const t = await baca(video).catch(() => ''); if (t && hidup()) { const baru = t !== akhir || Date.now() - lihat > 2000; akhir = t; lihat = Date.now(); if (baru) kena(t); } } // label yang sama tidak dibaca berulang selama masih di depan kamera
      await new Promise(r => setTimeout(r, 120));
    }
  } finally { st.getTracks().forEach(t => t.stop()); video.srcObject = null; }
}
function bip(baik) {
  try { suara = suara || new (window.AudioContext || window.webkitAudioContext)(); suara.resume(); const o = suara.createOscillator(), g = suara.createGain(); o.frequency.value = baik ? 1150 : 260; g.gain.value = .25; o.connect(g); g.connect(suara.destination); o.start(); o.stop(suara.currentTime + (baik ? .12 : .4)); } catch (e) {}
  if (navigator.vibrate) navigator.vibrate(baik ? 80 : [150, 80, 150]);
}

/* ---------- Pemindaian ---------- */
// Selama pemindai terbuka datanya tetap disegarkan tiap 2 menit, tanpa menggambar ulang tab di belakangnya.
let tungguTutup = false;
async function segarkanDiam(jeda) {
  if (!saya || !waktuMuat || Date.now() - waktuMuat < jeda) return; const no = urutMuat;
  try { const baru = await panggil('daftar'); if (no === urutMuat) { data = baru; waktuMuat = Date.now(); if (!tungguTutup) { tungguTutup = true; dlg.addEventListener('close', () => { tungguTutup = false; if (saya) gambar(); }, { once: true }); } } } catch (e) {}
}
setInterval(() => { if (dlg.open && dlg.querySelector('.layarScan') && !document.hidden) segarkanDiam(120e3); }, 30e3);
let kabariScan = false;
/** cara: 'ambil' = serahkan ke pequrban (dipastikan satu per satu), 'siap' = tandai siap diambil (berurutan tanpa menekan apa pun). */
function pindai(cara) {
  bip(true); // sekaligus membuka izin suara, karena berasal dari ketukan
  const video = h('video', { playsinline: true, muted: true, autoplay: true }), ket = h('small', { role: 'status' }, 'Menyalakan kamera…'), hasil = h('ul.anggota'), antre = [], sudah = new Set(); let jalan = false, berubah = false; video.muted = true;
  const ulang = h('button.tbl.polos', { type: 'button', hidden: true, onclick: () => mulaiKamera() }, 'Nyalakan kamera');
  const mulaiKamera = () => { ulang.hidden = true; ket.textContent = 'Arahkan kamera ke QR di label.'; nyalakanKamera(video, t => { const id = idDariQr(t); id ? terima(id) : (bip(false), ket.textContent = 'QR ini bukan label daging qurban ' + saya.tahun + '.'); }).catch(e => { ket.textContent = e.message; ulang.hidden = false; }); };
  const lokasi = pilihan('', [['', 'Pilih tempat'], ...data.lokasi_daging], lokasiAkhir, { onchange: ev => { lokasiAkhir = ev.target.value; } });
  const baris = (id, teks, baik) => { const li = h('li', null, h('b' + (baik === false ? '.minus' : ''), null, 'ID#' + id + ' '), h('span', null, teks)); hasil.prepend(li); while (hasil.children.length > 30) hasil.lastChild.remove(); return li; };
  const tolak = (id, teks) => { bip(false); baris(id, teks, false); };
  async function terima(id) {
    if (!cariId(id)) { ket.textContent = 'Mencari ID#' + id + '…'; await segarkanDiam(0); if (!video.isConnected || !dlg.open) return; } // pesanan yang baru masuk
    const p = cariId(id); if (cara === 'ambil') { bip(!!p); return dialogBungkus(id, true); }
    if (!lokasiAkhir) { bip(false); ket.textContent = 'Pilih dulu tempat pengambilannya.'; return; }
    if (!p) return tolak(id, 'tidak ditemukan. Tekan Perbarui, lalu coba lagi.'); if (!mintaDaging(p)) return tolak(p.id, p.status === 'batal' ? 'pesanannya dibatalkan' : 'tidak minta bagian daging'); if (p.diambil) return tolak(p.id, 'sudah diambil ' + tgl(p.diambil.waktu, 1));
    const k = p.id + '|' + lokasiAkhir; if (sudah.has(k)) { ket.textContent = 'ID#' + p.id + ' sudah discan.'; return; }
    if (p.siap && p.siap.lokasi === lokasiAkhir) { bip(true); baris(p.id, 'sudah ditandai siap sebelumnya'); return; }
    ket.textContent = 'ID#' + p.id + ' terbaca. Lanjut ke label berikutnya.'; sudah.add(k); bip(true); antre.push({ p, lokasi: lokasiAkhir, k, kabari: kabariScan, li: baris(p.id, p.nama_pequrban + ', menyimpan…') }); kerjakan();
  }
  async function kerjakan() {
    if (jalan) return; jalan = true;
    while (antre.length) { const x = antre.shift(), t = x.li.lastChild; try { await panggil('siapDaging', { ids: [x.p.id], lokasi: x.lokasi, kabari: x.kabari }); const wa = x.kabari && data.wa_aktif, kini = new Date().toISOString(); const p = cariId(x.p.id) || x.p; p.siap = { waktu: kini, lokasi: x.lokasi, oleh: saya.nama, waktu_kabar: wa ? kini : '', dikabari_oleh: wa ? 'WA otomatis' : '' }; berubah = true; t.textContent = x.p.nama_pequrban + ', siap diambil ✓'; }
      catch (e) { sudah.delete(x.k); bip(false); t.textContent = 'GAGAL: ' + e.message; x.li.firstChild.className = 'minus'; if (e.kode === 'SESI') { jalan = false; return keluar(); } } }
    jalan = false; if (berubah && !dlg.open) { berubah = false; gambar(); }
  }
  const ketik = h('input', { name: 'id', inputmode: 'numeric', autocomplete: 'off', placeholder: 'Nomor ID', 'aria-label': 'Nomor ID' });
  dialog(cara === 'siap' ? 'Scan daging siap diambil' : 'Scan pengambilan daging', cara === 'siap' && bidang('Tempat pengambilan', lokasi), cara === 'siap' && data.wa_aktif && h('label.cek', null, h('input', { type: 'checkbox', checked: kabariScan, onchange: ev => { kabariScan = ev.target.checked; } }), 'Kirim WA otomatis ke pequrban'),
    h('div.layarScan', null, video), ket, ulang, h('form.baris.ketikId', { onsubmit: ev => { ev.preventDefault(); const v = ketik.value.replace(/\D/g, ''); if (!v) return ketik.focus(); ketik.value = ''; terima(v); } }, h('small', null, 'QR tidak terbaca? Ketik nomor ID di label. Untuk ID#012, cukup ketik 12.'), ketik, h('button.tbl.polos', null, cara === 'siap' ? 'Tandai' : 'Cari')), cara === 'siap' && hasil);
  dlg.addEventListener('close', () => { if (berubah) { berubah = false; gambar(); } }, { once: true }); mulaiKamera();
}
/** Isi satu label: dibuka dari pemindai, atau dari kamera HP biasa lewat alamat panel. */
function dialogBungkus(id, lanjut) {
  const p = cariId(id), lagi = lanjut && h('button.tbl.polos', { type: 'button', onclick: () => pindai('ambil') }, 'Scan berikutnya');
  if (!p) return dialog('ID#' + id, h('div.info.salah', null, 'Pesanan tidak ditemukan, atau bukan pesanan Anda.'), lagi);
  const bisa = urusDaging(), simpan = (aksi, isi, sesudah, teks) => ev => sibuk(ev.currentTarget, 'Menyimpan…', async () => {
    let r; try { r = await panggil(aksi, isi()); } catch (e) { if (e.kode === 'SUDAH') { await muat().catch(() => {}); dialogBungkus(id, lanjut); } throw e; }
    sesudah(cariId(id) || p, r); gambar(); if (lanjut) pindai('ambil'); else dlg.close(); pesan('ID#' + p.id + teks); });
  const ke = pilihan('', [['', 'Pilih tempat'], ...data.lokasi_daging], lokasiAkhir, { 'aria-label': 'Tempat pengambilan', onchange: ev => { lokasiAkhir = ev.target.value; } });
  dialog('ID#' + p.id, h('div', null, h('div.besar', null, p.sebutan + ' ' + p.nama_pequrban), h('small', null, p.kelas + (p.grup ? ' · ' + p.grup : ''))),
    p.jatah !== undefined && h('div', { style: 'font-weight:700;overflow-wrap:anywhere' }, '🥩 ' + (p.request_daging || 'Permintaan belum diisi')),
    p.status === 'batal' ? h('div.info.salah', null, 'Pesanan ini dibatalkan.') : !mintaDaging(p) ? h('div.info.salah', null, 'Pesanan ini tidak minta bagian daging.')
      : p.diambil ? h('div.info.salah', { role: 'alert' }, h('b', null, 'Daging sudah diambil'), h('div', null, tgl(p.diambil.waktu, 1) + ', diserahkan ' + p.diambil.oleh)) : h('div.info', null, p.siap ? 'Siap di ' + p.siap.lokasi + ', sejak ' + tgl(p.siap.waktu, 1) : 'Belum ditandai siap diambil'),
    bisa && mintaDaging(p) && !p.diambil && h('button.tbl', { onclick: simpan('tandaiDaging', () => ({ id: p.id, ambil: true }), (q, r) => { q.diambil = { waktu: r.waktu, oleh: saya.nama }; }, ' sudah mengambil daging') }, '✓ Sudah Diambil'),
    bisa && mintaDaging(p) && !p.diambil && !p.siap && !lanjut && h('div.baris', null, ke, h('button.tbl.polos', { onclick: ev => ke.value ? simpan('siapDaging', () => ({ ids: [p.id], lokasi: ke.value }), q => { q.siap = { waktu: new Date().toISOString(), lokasi: ke.value, oleh: saya.nama, waktu_kabar: '', dikabari_oleh: '' }; }, ' ditandai siap diambil')(ev) : pesan('Pilih dulu tempatnya', 'salah') }, 'Tandai siap')), lagi);
}
// Label yang discan dengan kamera HP biasa membuka panel.html#d=12 (daging) atau panel.html#h=12 (kalung hewan).
function bukaBungkus() {
  const k = /^#h=([a-z]{0,3}\d{1,6})$/i.exec(location.hash); if (k && saya && waktuMuat) { history.replaceState(null, '', location.pathname); return dialogKalung(k[1].toUpperCase()); }
  const m = /^#d=(\d{1,6})$/.exec(location.hash); if (!m || !saya || !waktuMuat) return; history.replaceState(null, '', location.pathname);
  if (urusDaging()) { tab = 'ceklis'; gambar(); } dialogBungkus(m[1], false);
}
addEventListener('hashchange', bukaBungkus);
