// Suara panggilan antrian: nomor antrian, nomor ID, lalu nama pequrban. Nomor dan kalimatnya dirangkai dari rekaman. Namanya dari suara nama di suaranama.js bila ada, selain itu dibacakan suara browser.
// Pilihan suara diingat di perangkat ini.
const KUNCI_SUARA = 'qurban-suara', bacaSuara = () => { try { return JSON.parse(localStorage.getItem(KUNCI_SUARA)) || {}; } catch (e) { return {}; } };
const daftarSuara = () => window.speechSynthesis ? speechSynthesis.getVoices() : [], bahasaKita = v => /^(id|in)([-_]|$)/i.test(v.lang);
const suaraPria = v => /ardi|andika|\b(male|pria|laki)/i.test(v.name); // Ardi (Edge) dan Andika (Windows)
const nilaiSuara = v => (suaraPria(v) ? 8 : 0) + (/natural|neural/i.test(v.name) ? 4 : 0) + (/google/i.test(v.name) ? 2 : 0) + (v.localService ? 0 : 1);
const suaraIndonesia = () => daftarSuara().filter(bahasaKita).sort((a, b) => nilaiSuara(b) - nilaiSuara(a));
daftarSuara(); // Chrome baru memuat daftar suara setelah diminta sekali
let belSuara = null, noSuara = 0, ucapanJalan = [];

function terbilang(n) {
  const S = ['', 'satu', 'dua', 'tiga', 'empat', 'lima', 'enam', 'tujuh', 'delapan', 'sembilan', 'sepuluh', 'sebelas']; n = Math.floor(Number(n)) || 0;
  const t = n < 12 ? S[n] : n < 20 ? S[n - 10] + ' belas' : n < 100 ? S[Math.floor(n / 10)] + ' puluh ' + terbilang(n % 10) : n < 200 ? 'seratus ' + terbilang(n - 100) : n < 1000 ? S[Math.floor(n / 100)] + ' ratus ' + terbilang(n % 100) : n < 2000 ? 'seribu ' + terbilang(n - 1000) : n < 1e6 ? terbilang(Math.floor(n / 1000)) + ' ribu ' + terbilang(n % 1000) : String(n);
  return t.trim().replace(/ nol$/, '') || 'nol';
}
// Singkatan dibaca lengkap, dan NAMA BERHURUF BESAR tidak dieja huruf demi huruf.
const SINGKATAN = { h: 'Haji', hj: 'Hajah', alm: 'almarhum', almh: 'almarhumah', muh: 'Muhammad', moh: 'Mohammad', abd: 'Abdul', b: 'bin', bt: 'binti', dr: 'dokter', ust: 'Ustadz', dkk: 'dan kawan-kawan' };
function namaUcap(t) {
  return String(t || '').replace(/&/g, ' dan ').replace(/[()\/]/g, ', ').split(/\s+/).map(k => {
    const m = /^([a-z][a-z'’]*)(\.?)(,?)$/i.exec(k); if (!m) return k.replace(/\p{Lu}{3,}/gu, x => x[0] + x.slice(1).toLowerCase());
    const s = SINGKATAN[m[1].toLowerCase()]; if (s && (m[2] || /^(hj|almh?|dkk)$/i.test(m[1]))) return s + m[3];
    return (m[1].length > 1 && m[1] === m[1].toUpperCase() ? m[1][0] + m[1].slice(1).toLowerCase() : m[1]) + m[3];
  }).join(' ').replace(/\s+,/g, ',').replace(/(,\s*)+/g, ', ').replace(/^[,\s]+|[,\s]+$/g, '');
}
// Satu potong ucapan untuk tiap pequrban, supaya nama tidak terpisah dari ID-nya. Sapi patungan bisa berisi beberapa nama.
// Huruf K: suara Microsoft (Edge) membaca "K" dengan benar tetapi "ka" keliru, sedangkan suara Google memakai "ka".
function teksPanggil(g, v) {
  const l = g.orang.map(a => 'Nomor I D, ' + terbilang(a.id) + '. ' + ((PANGGILAN[a.sebutan] || '') + ' ' + namaUcap(a.nama)).trim() + '.');
  l[0] = 'Nomor antrian, ' + ({ D: v && /microsoft/i.test(v.name) ? 'K' : 'ka', S: 'ès' }[g.jalur] || g.jalur) + ', ' + terbilang(g.nomor) + '. ' + l[0]; l[l.length - 1] += ' Silakan menuju tempat penyembelihan. Syukron.'; return l;
}
// Bel bergaya ruang tunggu bank: nada lonceng yang lambat dan bergema. Bunyinya dihitung sendiri, jadi tidak perlu berkas audio. Isi nada: [frekuensi, mulai pada detik ke-].
const NADA_BEL = { tiga: ['Ding dang dong (3 nada)', [[784, 0], [659.3, .7], [523.3, 1.4]]], dua: ['Ding dong (2 nada)', [[659.3, 0], [523.3, .95]]], empat: ['Empat nada', [[659.3, 0], [523.3, .65], [587.3, 1.3], [392, 1.95]]] };
const jenisBel = s => NADA_BEL[s.jenis_bel] ? s.jenis_bel : 'tiga';
function gelombangBel(nada, laju) {
  const akhir = nada[nada.length - 1][1], n = Math.floor((akhir + 3) * laju), x = new Float32Array(n);
  // [kelipatan nada, keras, lama gaung]: nada atas cepat hilang seperti lonceng sungguhan
  nada.forEach(([f, d]) => [[1, 1, .95], [2, .45, .6], [3, .22, .35], [4.2, .1, .15]].forEach(([k, v, lama]) => {
    const w = 2 * Math.PI * f * k / laju; for (let i = Math.floor(d * laju), m = 0; i < n; i++, m++) x[i] += v * Math.min(1, m / laju / .006) * Math.exp(-m / laju / lama) * Math.sin(w * m);
  }));
  [[.031, .3], [.047, .26], [.071, .22]].forEach(([t, g]) => { const j = Math.floor(t * laju); for (let i = n - 1; i >= j; i--) x[i] += g * x[i - j]; }); // gema ruangan
  let puncak = 0; for (let i = 0; i < n; i++) puncak = Math.max(puncak, Math.abs(x[i]));
  const redup = .4 * laju; for (let i = 0; i < n; i++) x[i] = .97 * Math.tanh(1.5 * x[i] / puncak) / Math.tanh(1.5) * Math.min(1, (n - i) / redup); // dikeraskan sampai batas pengeras suara
  return x;
}
let sumberBel = null; const simpananBel = {};
function bunyiBel(s) {
  try {
    belSuara = belSuara || new (window.AudioContext || window.webkitAudioContext)(); belSuara.resume(); const j = jenisBel(s), nada = NADA_BEL[j][1];
    if (!simpananBel[j]) { const x = gelombangBel(nada, belSuara.sampleRate); simpananBel[j] = belSuara.createBuffer(1, x.length, belSuara.sampleRate); simpananBel[j].getChannelData(0).set(x); }
    if (sumberBel) sumberBel.stop(); sumberBel = belSuara.createBufferSource(); sumberBel.buffer = simpananBel[j]; sumberBel.connect(belSuara.destination); sumberBel.start();
    return nada[nada.length - 1][1] * 1000 + 1900; // ucapan mulai setelah nada terakhir mereda
  } catch (e) { return 0; }
}
// Rekaman panggilan: satu berkas berisi 21 potongan. Isi: [mulai, selesai] dalam detik. Ganti angkanya bila rekamannya diganti.
const REKAMAN = { antrian: [.23, 1.66], D: [3.03, 3.52], S: [4.88, 5.43], id: [6.73, 7.9], satu: [9.26, 9.92], dua: [11.27, 11.88], tiga: [13.23, 13.8], empat: [15.14, 15.65], lima: [17.01, 17.62], enam: [18.94, 19.55], tujuh: [20.91, 21.56], delapan: [22.78, 23.57], sembilan: [24.89, 25.72], sepuluh: [27.05, 27.95], sebelas: [29.1, 29.9], belas: [31.22, 31.87], puluh: [33.23, 33.91], ratus: [35.05, 35.8], seratus: [37.15, 38.01], silakan: [39.34, 41.95], syukron: [43.11, 43.88] };
const BERKAS_REKAMAN = 'assets/panggilan.mp3' + new URL(document.currentScript.src).search, AWAL_REKAMAN = .311; // detik saat kata pertama mulai terdengar
let muatRekaman = null, geserRekaman = 0, sumberRekaman = [];
/** Gagal dimuat = null, dan panggilan kembali memakai suara browser seluruhnya. Panggilan berikutnya mencoba memuat lagi. */
function ambilRekaman() {
  return muatRekaman = muatRekaman || (async () => {
    belSuara = belSuara || new (window.AudioContext || window.webkitAudioContext)(); const r = await fetch(BERKAS_REKAMAN); if (!r.ok) throw new Error('rekaman ' + r.status);
    const a = await r.arrayBuffer(), b = await new Promise((ok, gagal) => belSuara.decodeAudioData(a, ok, gagal)), x = b.getChannelData(0);
    // Tiap browser menambah hening yang berbeda di awal MP3, jadi letak potongan disesuaikan dengan kata pertama.
    const i = x.findIndex(v => Math.abs(v) > .02); geserRekaman = i < 0 ? 0 : Math.max(-.1, Math.min(.1, i / b.sampleRate - AWAL_REKAMAN)); return b;
  })().catch(() => { muatRekaman = null; return null; });
}
const hentikanRekaman = () => { sumberRekaman.forEach(n => { try { n.stop(); } catch (e) {} }); sumberRekaman = []; };
const tunda = ms => new Promise(r => setTimeout(r, ms));
/** Isi daftar: nama potongan, angka = jeda dalam detik, atau AudioBuffer = suara nama. */
function putarRekaman(b, l) {
  let t = belSuara.currentTime + .05; const mulai = t;
  l.forEach(k => { if (typeof k === 'number') return void (t += k); const sendiri = typeof k !== 'string', [a, z] = sendiri ? [0, k.duration] : REKAMAN[k], n = belSuara.createBufferSource(); n.buffer = sendiri ? k : b; n.connect(belSuara.destination); n.start(t, sendiri ? 0 : Math.max(0, a + geserRekaman), z - a); sumberRekaman.push(n); t += z - a; });
  return tunda((t - mulai) * 1000 + 50);
}
/** Susunan panggilan: { rekam: [...] } diputar dari rekaman, { ucap } dibacakan browser. Angka di luar rekaman (nol, seribu ke atas) ikut dibacakan browser. */
function susunPanggil(g, nama = new Map()) {
  const l = [], rekam = (...k) => { const u = l[l.length - 1]; u && u.rekam ? u.rekam.push(...k) : l.push({ rekam: k }); }, ucap = t => { const u = l[l.length - 1]; u && u.ucap ? u.ucap += ' ' + t : l.push({ ucap: t }); };
  const angka = n => { const k = terbilang(n).split(/\s+/); k.every(x => REKAMAN[x]) ? rekam(...k) : ucap(k.join(' ') + '.'); };
  rekam('antrian', .1); REKAMAN[g.jalur] ? rekam(g.jalur, .1) : ucap(g.jalur + ','); angka(g.nomor);
  g.orang.forEach(a => { rekam(.35, 'id', .1); angka(a.id); const t = teksNama(a), n = nama.get(kunciNama(t)); n ? rekam(.2, n) : ucap(t); });
  rekam(.15, 'silakan', .25, 'syukron'); return l;
}
function ucapkan(t, v, s) { const u = new SpeechSynthesisUtterance(t); u.lang = 'id-ID'; if (v) u.voice = v; u.rate = s.laju || .9; if (!v || !suaraPria(v)) u.pitch = .7; /* tidak ada suara pria: nadanya direndahkan */ return u; }
/** Nama dibacakan browser. Bila gagal atau macet, panggilan tetap dilanjutkan dengan rekaman. */
const bacakan = (t, v, s, no) => new Promise(ok => {
  if (!window.speechSynthesis) return ok(false); const u = ucapanJalan[0] = ucapkan(t, v, s), batas = setTimeout(() => { if (no === noSuara) speechSynthesis.cancel(); ok(false); }, 5000 + t.length * 200);
  u.onend = () => { clearTimeout(batas); ok(true); }; u.onerror = () => { clearTimeout(batas); ok(false); }; speechSynthesis.speak(u);
});
async function putarPanggilan(g, v, s, no, b, usai) {
  let gagal = false; const nama = await muatNama(g); if (no !== noSuara) return usai(false);
  for (const x of susunPanggil(g, nama)) { suaraSampai = Date.now() + 60e3; if (x.rekam) await putarRekaman(b, x.rekam); else if (!await bacakan(x.ucap, v, s, no)) gagal = true; if (no !== noSuara) return usai(false); }
  suaraSampai = 0; if (gagal) pesan('Nama tidak terbacakan. Periksa internet, atau pilih suara lain di Atur suara.', 'salah'); usai(!gagal);
}
/** usai(berhasil) dipanggil setelah ucapan terakhir selesai atau terputus. g.teks(suara) = isi ucapan sendiri, tanpa nomor antrian. */
let suaraSampai = 0; const suaraDipakai = () => Date.now() < suaraSampai;
function bunyikan(g, paksa, usai = () => {}) {
  if (!window.speechSynthesis && g.teks) return pesan('Perangkat ini tidak bisa membunyikan suara', 'salah');
  const s = bacaSuara(), ada = suaraIndonesia(), v = ada.find(x => x.name === s.nama) || ada[0]; const lengkap = g.orang && g.orang.every(a => adaNama.has(kunciNama(teksNama(a)))); if (!v && daftarSuara().length && !paksa && !lengkap) { dialogSuara(g); return usai(false); }
  const no = ++noSuara; suaraSampai = Date.now() + 60e3; hentikanRekaman(); if (window.speechSynthesis) { speechSynthesis.cancel(); const diam = new SpeechSynthesisUtterance(' '); diam.volume = 0; speechSynthesis.speak(diam); } // membuka izin suara di iPhone selagi masih dalam ketukan
  const rekaman = g.teks ? null : ambilRekaman(); if (belSuara) belSuara.resume();
  setTimeout(async () => {
    const b = rekaman && await Promise.race([rekaman, tunda(5000)]); if (no !== noSuara) return usai(false); if (b) return putarPanggilan(g, v, s, no, b, usai);
    if (!window.speechSynthesis) { suaraSampai = 0; pesan('Rekaman panggilan gagal dimuat. Periksa internet.', 'salah'); return usai(false); }
    ucapanJalan = (g.teks ? g.teks(v) : teksPanggil(g, v)).map(t => { const u = ucapkan(t, v, s); u.onerror = e => { if (no === noSuara) suaraSampai = 0; usai(false); if (no === noSuara && !/interrupted|canceled/.test(e.error)) { noSuara++; speechSynthesis.cancel(); pesan('Suara gagal dibunyikan. Periksa internet, atau pilih suara lain di Atur suara.', 'salah'); } }; return u; }); ucapanJalan[ucapanJalan.length - 1].onend = () => { if (no === noSuara) suaraSampai = 0; usai(true); }; ucapanJalan.forEach(u => speechSynthesis.speak(u));
  }, s.bel === false ? 80 : bunyiBel(s));
}
function dialogSuara(g) {
  const s = bacaSuara(), l = suaraIndonesia(), alami = l.some(v => suaraPria(v) && /natural|neural/i.test(v.name)), contoh = g && g.orang ? g : { jalur: 'D', nomor: 5, orang: [{ id: 27, sebutan: 'Bpk', nama: 'Ahmad Fulan bin Abdullah' }] }, simpan = () => { try { localStorage.setItem(KUNCI_SUARA, JSON.stringify(s)); } catch (e) {} };
  dialog('Atur suara panggilan', l.length ? bidang('Suara untuk nama dan speaker kandang', pilihan('', l.map(v => [v.name, v.name.replace(/ - Indonesian.*$/, '') + (suaraPria(v) ? ' (pria)' : '')]), (l.find(v => v.name === s.nama) || l[0]).name, { onchange: ev => { s.nama = ev.target.value; simpan(); } })) : h('div.info.salah', null, h('b', null, 'Belum ada suara Bahasa Indonesia di browser ini. '), 'Karena itu nama dibaca dengan logat asing.'),
    !alami && h('p', null, 'Agar suaranya pria dan paling alami, buka panel ini di laptop dengan Microsoft Edge. Suara Ardi terpilih sendiri. Perlu internet.' + (l.length && !l.some(suaraPria) ? ' Di browser ini tidak ditemukan suara pria, jadi suara yang ada direndahkan nadanya.' : '') + (l.length ? '' : ' Google Chrome juga punya suara Indonesia. Di HP Android, pasang bahasa Indonesia di Setelan, bagian Text-to-speech.')),
    bidang('Kecepatan membaca nama', pilihan('', [['0.8', 'Pelan'], ['0.9', 'Sedang'], ['1', 'Biasa']], String(s.laju || .9), { onchange: ev => { s.laju = Number(ev.target.value); simpan(); } })), bidang('Bel sebelum memanggil', pilihan('', [...Object.keys(NADA_BEL).map(k => [k, NADA_BEL[k][0]]), ['tanpa', 'Tanpa bel']], s.bel === false ? 'tanpa' : jenisBel(s), { onchange: ev => { s.bel = ev.target.value !== 'tanpa'; if (s.bel) { s.jenis_bel = ev.target.value; bunyiBel(s); } else if (sumberBel) sumberBel.stop(); simpan(); } })), h('button.tbl.polos.kecil', { onclick: () => { if (s.bel !== false) bunyiBel(s); } }, '🔔 Dengarkan bel'),
    h('small', null, 'Nomor dan kalimat panggilan diputar dari rekaman panitia. Nama pequrban memakai suara nama bila sudah diunggah. Nama lain dan speaker kandang memakai suara browser.'), h('button.tbl.polos.kecil', { onclick: ev => sibuk(ev.currentTarget, 'Membuka…', dialogNama) }, 'Unggah suara nama pequrban'), h('small', null, 'Yang dibaca: ' + teksPanggil(contoh).join(' ').replace(', ka,', ', K,').replace('ès', 'S')), h('button.tbl', { onclick: () => bunyikan(contoh, true) }, l.length ? '🔊 Coba suara' : '🔊 Bunyikan apa adanya'), h('small', null, 'Pengaturan ini hanya berlaku di perangkat ini. Suara yang memakai internet mengirim nama dan teks yang dibacakan ke Google atau Microsoft untuk diucapkan.'));
}
