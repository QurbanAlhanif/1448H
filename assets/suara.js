// Suara panggilan antrian: nomor antrian, nomor ID, lalu nama pequrban. Pilihan suara diingat di perangkat ini.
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
function teksPanggil(g) {
  const l = g.orang.map(a => 'Nomor I D, ' + terbilang(a.id) + '. ' + ((PANGGILAN[a.sebutan] || '') + ' ' + namaUcap(a.nama)).trim() + '.');
  l[0] = 'Nomor antrian, ' + ({ D: 'ka', S: 'ès' }[g.jalur] || g.jalur) + ', ' + terbilang(g.nomor) + '. ' + l[0]; l[l.length - 1] += ' Silakan menuju tempat penyembelihan. Terima kasih.'; return l;
}
function bunyiBel() {
  try {
    belSuara = belSuara || new (window.AudioContext || window.webkitAudioContext)(); belSuara.resume(); const t = belSuara.currentTime + .05;
    [[659, 0], [523, .45]].forEach(([f, d]) => [[1, .3], [2, .08]].forEach(([k, v]) => { const o = belSuara.createOscillator(), g = belSuara.createGain(); o.frequency.value = f * k; g.gain.setValueAtTime(.0001, t + d); g.gain.exponentialRampToValueAtTime(v, t + d + .02); g.gain.exponentialRampToValueAtTime(.0001, t + d + 1.1); o.connect(g); g.connect(belSuara.destination); o.start(t + d); o.stop(t + d + 1.2); }));
    return 1350;
  } catch (e) { return 0; }
}
function bunyikan(g, paksa) {
  if (!window.speechSynthesis) return pesan('Perangkat ini tidak bisa membunyikan suara', 'salah');
  const s = bacaSuara(), ada = suaraIndonesia(), v = ada.find(x => x.name === s.nama) || ada[0]; if (!v && daftarSuara().length && !paksa) return dialogSuara(g);
  const no = ++noSuara; speechSynthesis.cancel(); const diam = new SpeechSynthesisUtterance(' '); diam.volume = 0; speechSynthesis.speak(diam); // membuka izin suara di iPhone selagi masih dalam ketukan
  setTimeout(() => { if (no !== noSuara) return; ucapanJalan = teksPanggil(g).map(t => { const u = new SpeechSynthesisUtterance(t); u.lang = 'id-ID'; if (v) u.voice = v; u.rate = s.laju || .9; if (!v || !suaraPria(v)) u.pitch = .7; /* tidak ada suara pria: nadanya direndahkan */ u.onerror = e => { if (no === noSuara && !/interrupted|canceled/.test(e.error)) { noSuara++; speechSynthesis.cancel(); pesan('Suara gagal dibunyikan. Periksa internet, atau pilih suara lain di Atur suara.', 'salah'); } }; return u; }); ucapanJalan.forEach(u => speechSynthesis.speak(u)); }, s.bel === false ? 80 : bunyiBel());
}
function dialogSuara(g) {
  const s = bacaSuara(), l = suaraIndonesia(), alami = l.some(v => suaraPria(v) && /natural|neural/i.test(v.name)), contoh = g && g.orang ? g : { jalur: 'D', nomor: 5, orang: [{ id: 27, sebutan: 'Bpk', nama: 'Ahmad Fulan bin Abdullah' }] }, simpan = () => { try { localStorage.setItem(KUNCI_SUARA, JSON.stringify(s)); } catch (e) {} };
  dialog('Atur suara panggilan', l.length ? bidang('Suara', pilihan('', l.map(v => [v.name, v.name.replace(/ - Indonesian.*$/, '') + (suaraPria(v) ? ' (pria)' : '')]), (l.find(v => v.name === s.nama) || l[0]).name, { onchange: ev => { s.nama = ev.target.value; simpan(); } })) : h('div.info.salah', null, h('b', null, 'Belum ada suara Bahasa Indonesia di browser ini. '), 'Karena itu nama dibaca dengan logat asing.'),
    !alami && h('p', null, 'Agar suaranya pria dan paling alami, buka panel ini di laptop dengan Microsoft Edge. Suara Ardi terpilih sendiri. Perlu internet.' + (l.length && !l.some(suaraPria) ? ' Di browser ini tidak ditemukan suara pria, jadi suara yang ada direndahkan nadanya.' : '') + (l.length ? '' : ' Google Chrome juga punya suara Indonesia. Di HP Android, pasang bahasa Indonesia di Setelan, bagian Text-to-speech.')),
    bidang('Kecepatan', pilihan('', [['0.8', 'Pelan'], ['0.9', 'Sedang'], ['1', 'Biasa']], String(s.laju || .9), { onchange: ev => { s.laju = Number(ev.target.value); simpan(); } })), h('label.cek', null, h('input', { type: 'checkbox', checked: s.bel !== false, onchange: ev => { s.bel = ev.target.checked; simpan(); } }), 'Bunyikan bel sebelum memanggil'),
    h('small', null, 'Yang dibaca: ' + teksPanggil(contoh).join(' ').replace(', ka,', ', K,').replace('ès', 'S')), h('button.tbl', { onclick: () => bunyikan(contoh, true) }, l.length ? '🔊 Coba suara' : '🔊 Bunyikan apa adanya'), h('small', null, 'Pengaturan ini hanya berlaku di perangkat ini. Suara yang memakai internet mengirim teks panggilan ke Google atau Microsoft untuk diucapkan.'));
}
