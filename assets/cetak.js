// Tab Kertas nama: satu lembar A4 mendatar untuk tiap pekurban, dipegang saat hewannya difoto waktu penyembelihan.
// Tata letak mengikuti generator 1447H. Ukuran memakai cqw (persen lebar lembar), jadi contoh di layar sama dengan hasil cetak.
const INISIAL = { 'Domba B': 'DB', 'Domba A': 'DA', 'Domba Super': 'DS', 'Domba Jumbo': 'DJ', 'Kambing A': 'KA', 'Kambing Super': 'KS', 'Kambing Jumbo': 'KJ',
  'Sapi Ekonomis': 'SE', 'Sapi Super': 'SS', 'Sapi Istimewa': 'SI', 'Sapi Jumbo': 'SJ', 'Sapi Premium C': 'SPC', 'Sapi Premium B': 'SPB', 'Sapi Premium A': 'SPA' }; // sama dengan KODE_TIPE di server
const saringKertas = { sumber: 'pesanan', kelola: '', hewan: '', id: '', teks: '' };
// "1-50, 63" menjadi pemeriksa nomor; null bila tulisannya tidak dikenali.
function rentangId(s) {
  const b = s.replace(/id|#/gi, '').replace(/\s*-\s*/g, '-').split(/[\s,;]+/).filter(Boolean).map(x => /^(\d+)(?:-(\d+))?$/.exec(x));
  return b.every(Boolean) ? n => !b.length || b.some(m => n >= +m[1] && n <= +(m[2] || m[1])) : null;
}
function isiKertas() {
  const s = saringKertas;
  if (s.sumber === 'tempel') return s.teks.split(/\r?\n/).filter(x => x.trim()).map(x => { const [id, jenis, kelola, ...nama] = x.split('\t').map(k => k.trim()); return { id, jenis: jenis || '', kelola: kelola || '', nama: nama.join(' ').trim() }; });
  const cocok = rentangId(s.id); if (!cocok) return [];
  return data.pesanan.filter(p => p.status !== 'batal' && dikelola(p.pengelolaan) && (!s.kelola || p.pengelolaan === s.kelola) && (!s.hewan || /^sapi/i.test(p.kelas) === (s.hewan === 'sapi')) && cocok(Number(p.id)))
    .sort((a, b) => a.id - b.id).map(p => ({ id: p.id, jenis: INISIAL[p.kelas] || p.kelas, kelola: p.pengelolaan === 'panitia' ? 'Sembelih panitia' : 'Sembelih sendiri', nama: p.nama_pequrban }));
}
const lembarKertas = x => h('div.lembar', null, h('div.isiLembar', null,
  h('div.kopLembar', null, h('div', null, h('img', { src: 'ikon/logo.svg', alt: '' })), h('div.judulLembar', null, h('span', null, 'PROGRAM TEBAR QURBAN', h('br'), 'YAYASAN AL-HANIF ' + CFG.TAHUN.replace(/\s*H$/, ' H'))),
    h('div.infoLembar', null, h('b', null, x.jenis), h('b', null, x.id), h('small', null, x.kelola))),
  h('div.namaLembar', null, h('span', { style: 'font-size:' + ukuranNama(x.nama) + 'cqw' }, x.nama))));
// Ukuran huruf terbesar yang masih muat, tanpa memotong kata di tengah. Diukur di lembar tersembunyi selebar 1000px.
const ukuranTersimpan = new Map();
function ukuranNama(nama) {
  if (ukuranTersimpan.has(nama)) return ukuranTersimpan.get(nama);
  let u = $('#ukurLembar'); if (!u) document.body.append(u = h('div', { id: 'ukurLembar', 'aria-hidden': 'true' }, h('div.lembar', null, h('div.isiLembar', null, h('div.kopLembar'), h('div.namaLembar', null, h('span'))))));
  const kotak = u.querySelector('.namaLembar'), t = kotak.firstChild; t.textContent = nama;
  let a = 2, b = 15; while (b - a > .1) { const c = (a + b) / 2; t.style.fontSize = c + 'cqw'; t.scrollHeight <= kotak.clientHeight && t.scrollWidth <= kotak.clientWidth ? a = c : b = c; }
  const hasil = Math.floor(a * 97) / 100; ukuranTersimpan.set(nama, hasil); return hasil;
}
function siapkanCetak() {
  $('#cetak')?.remove(); if (!saya || tab !== 'kertas') return 0;
  const l = isiKertas(); if (l.length) document.body.append(h('div', { id: 'cetak' }, h('style', null, '@page{size:A4 landscape;margin:0}'), l.map(lembarKertas)));
  return l.length;
}
addEventListener('beforeprint', siapkanCetak); // Ctrl+P juga mencetak lembarnya, bukan panelnya
function tabKertas() {
  const s = saringKertas, wadah = h('div', { style: 'display:grid;gap:12px' }), CONTOH = 4;
  const pesananSaja = h('div.kartu.saringFoto', { style: 'grid-column:1/-1' }), tempel = h('div.kartu');
  const cetak = h('button.tbl', { onclick: ev => sibuk(ev.currentTarget, 'Menyiapkan…', async () => { if (!siapkanCetak()) return; await Promise.all([...document.querySelectorAll('#cetak img')].slice(0, 1).map(i => i.decode().catch(() => {}))); print(); }) }, '');
  const isiDaftar = () => {
    const l = isiKertas(), salah = s.sumber === 'pesanan' && !rentangId(s.id), kurang = l.filter(x => !x.nama).length;
    pesananSaja.hidden = s.sumber !== 'pesanan'; tempel.hidden = !pesananSaja.hidden; cetak.disabled = !l.length; cetak.textContent = 'Cetak ' + l.length + ' lembar';
    wadah.replaceChildren(salah ? h('div.info.salah', { role: 'alert' }, 'Nomor ID belum benar. Contoh: 1-50, 63') : '', kurang ? h('div.info.salah', { role: 'alert' }, kurang + ' baris tidak punya nama. Pastikan yang ditempel 4 kolom: ID, inisial hewan, pengelolaan, nama.') : '',
      l.length ? h('small', null, l.length > CONTOH ? 'Contoh ' + CONTOH + ' lembar pertama dari ' + l.length + '.' : 'Contoh ' + l.length + ' lembar.') : salah ? '' : h('div.kartu.kosong', null, s.sumber === 'tempel' ? 'Belum ada data yang ditempel.' : 'Tidak ada pesanan yang cocok.'),
      h('div.contohLembar', null, l.slice(0, CONTOH).map(lembarKertas)));
  };
  const ubah = k => ev => { s[k] = ev.target.value; isiDaftar(); };
  pesananSaja.append(bidang('Penyembelihan', pilihan('', [['', 'Semua yang disembelih di Al-Hanif'], ['panitia', 'Disembelih panitia'], ['sendiri', 'Disembelih sendiri']], s.kelola, { onchange: ubah('kelola') })),
    bidang('Jenis hewan', pilihan('', [['', 'Semua hewan'], ['kecil', 'Domba dan kambing'], ['sapi', 'Sapi']], s.hewan, { onchange: ubah('hewan') })),
    bidang('Nomor ID', h('input', { value: s.id, placeholder: 'Semua. Contoh: 1-50, 63', oninput: ubah('id') })));
  tempel.append(bidang('Data dari Excel', h('textarea', { rows: 6, value: s.teks, style: 'white-space:pre;overflow-x:auto', placeholder: '143\tDS\tSembelih sendiri\tNama pekurban', oninput: ubah('teks') }), 'Salin 4 kolom berurutan dari Excel: ID, inisial hewan, pengelolaan, nama.'));
  isiDaftar();
  return [h('div.kartu', null, h('h2', null, 'Kertas nama untuk foto penyembelihan'), h('p', null, 'Satu lembar A4 mendatar untuk tiap pekurban. Pada jendela cetak, pilih kertas A4 dan skala 100%.'),
    h('div.baris', { style: 'align-items:end;justify-content:space-between' }, bidang('Sumber data', pilihan('', [['pesanan', 'Data pesanan'], ['tempel', 'Tempel dari Excel']], s.sumber, { onchange: ubah('sumber') })), cetak)), pesananSaja, tempel, wadah];
}
