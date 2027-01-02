// Kwitansi pembayaran sebagai PDF, digambar di HP. Hanya untuk pembayaran yang sudah dicocokkan dengan mutasi rekening.
const SATUAN = ['', 'satu', 'dua', 'tiga', 'empat', 'lima', 'enam', 'tujuh', 'delapan', 'sembilan', 'sepuluh', 'sebelas'];
function terbilangRp(n) {
  n = Math.floor(n); const s = (a, kata, b) => a + ' ' + kata + (b ? ' ' + terbilangRp(b) : ''); if (!n) return 'nol';
  return n < 12 ? SATUAN[n] : n < 20 ? SATUAN[n - 10] + ' belas' : n < 100 ? s(SATUAN[Math.floor(n / 10)], 'puluh', n % 10) : n < 200 ? 'seratus' + (n % 100 ? ' ' + terbilangRp(n % 100) : '') : n < 1e3 ? s(SATUAN[Math.floor(n / 100)], 'ratus', n % 100)
    : n < 2e3 ? 'seribu' + (n % 1e3 ? ' ' + terbilangRp(n % 1e3) : '') : n < 1e6 ? s(terbilangRp(n / 1e3), 'ribu', n % 1e3) : n < 1e9 ? s(terbilangRp(n / 1e6), 'juta', n % 1e6) : s(terbilangRp(n / 1e9), 'miliar', n % 1e9);
}
/** k: {no, tahun, id, pequrban, pemesan, hewan, nominal, tgl, bank, tagihan, terbayar, sisa} */
async function gambarKwitansi(k) {
  const L = 1600, kiri = 90, kanan = L - 90, tinta = '#1e293b', redup = '#5b6678', hijau = '#04855b', c = h('canvas', { width: L, height: 1010 }), x = c.getContext('2d'), huruf = '"Plus Jakarta Sans", sans-serif';
  const [logo] = await Promise.all([muatGambar('ikon/ikon-512.png').catch(() => null), ...[400, 700, 800].map(b => document.fonts.load(b + ' 30px "Plus Jakarta Sans"').catch(() => {}))]); // tanpa logo atau huruf ini kwitansi tetap jadi
  const gaya = (u, b = 400, w = tinta, rata = 'left') => { x.font = b + ' ' + u + 'px ' + huruf; x.fillStyle = w; x.textAlign = rata; };
  const baris = (teks, lebar) => { const l = ['']; String(teks).split(/\s+/).forEach(k => { const coba = (l[l.length - 1] + ' ' + k).trim(); if (x.measureText(coba).width > lebar && l[l.length - 1]) l.push(k); else l[l.length - 1] = coba; }); return l; };
  const garis = y => { x.fillStyle = '#d5dbe3'; x.fillRect(kiri, y, kanan - kiri, 2); };
  x.fillStyle = '#fff'; x.fillRect(0, 0, L, c.height); x.fillStyle = hijau; x.fillRect(0, 0, L, 18);
  if (logo) x.drawImage(logo, kiri, 62, 120, 120);
  gaya(34, 800); x.fillText('Yayasan Al-Hanif Cilegon', kiri + 145, 112); gaya(26, 400, redup); x.fillText('Panitia Qurban ' + k.tahun, kiri + 145, 152);
  gaya(54, 800, hijau, 'right'); x.fillText('KWITANSI', kanan, 118); gaya(26, 400, redup, 'right'); x.fillText('Nomor ' + k.no, kanan, 158); garis(212);
  let y = 274; const isi = (nama, nilai, tebal) => { gaya(28, 400, redup); x.fillText(nama, kiri, y); gaya(30, tebal ? 800 : 600); baris(nilai, kanan - kiri - 360).slice(0, 3).forEach(t => { x.fillText(t, kiri + 360, y); y += 42; }); y += 14; };
  isi('Diterima dari', k.pemesan || k.pequrban, true); const bilang = terbilangRp(k.nominal) + ' rupiah'; isi('Uang sejumlah', bilang[0].toUpperCase() + bilang.slice(1));
  isi('Untuk pembayaran', 'Qurban ' + k.tahun + ', ' + k.hewan + ', ID#' + k.id + (k.pemesan ? ', atas nama ' + k.pequrban : '')); isi('Tanggal transfer', k.tgl + (k.bank ? ', ' + k.bank : ''));
  y += 4; x.fillStyle = '#e8f5ef'; x.fillRect(kiri, y, 620, 120); gaya(56, 800, hijau); x.fillText(rp(k.nominal), kiri + 34, y + 80);
  const kotak = y; [['Total tagihan', rp(k.tagihan)], ['Sudah diterima', rp(k.terbayar)], k.sisa < 0 ? ['Kelebihan bayar', rp(-k.sisa)] : ['Sisa tagihan', k.sisa ? rp(k.sisa) : 'Lunas']].forEach(([a, b], i) => { gaya(26, 400, redup); x.fillText(a, 830, kotak + 30 + i * 42); gaya(28, 700, tinta, 'right'); x.fillText(b, kanan, kotak + 30 + i * 42); });
  y = Math.max(y + 170, 830); garis(y); gaya(23, 400, redup); ['Kwitansi ini dibuat otomatis setelah pembayaran dicocokkan dengan mutasi rekening, jadi sah tanpa tanda tangan.', 'Tagihan dan sisanya sesuai keadaan pada ' + tgl(new Date(), 1) + ' WIB.'].forEach((t, i) => x.fillText(t, kiri, y + 48 + i * 36));
  if (modeUji) { x.save(); x.translate(L / 2, 510); x.rotate(-.3); x.font = '800 230px ' + huruf; x.textAlign = 'center'; x.fillStyle = '#c0392b40'; x.fillText('UJICOBA', 0, 80); x.restore(); }
  return c;
}
async function lihatKwitansi(k, kembali) {
  const c = await gambarKwitansi(k), jpg = await new Promise(r => c.toBlob(r, 'image/jpeg', .92)), gambar = URL.createObjectURL(jpg), pdf = URL.createObjectURL(await pdfDariJpg(jpg, c.width, c.height));
  const nama = (modeUji ? 'UJICOBA ' : '') + 'Kwitansi ' + k.no + ' ID ' + k.id + ' ' + k.pequrban.replace(/[\\/:*?"<>|]+/g, '').trim();
  dlg.replaceChildren(h('div.isi', null, h('div.judul', null, h('h2', null, 'Kwitansi ' + rp(k.nominal)), h('button.tutup', { type: 'button', 'aria-label': 'Tutup', onclick: () => dlg.close() }, '×')), h('img.bukti', { src: gambar, alt: 'Kwitansi nomor ' + k.no + ', ' + rp(k.nominal) }),
    h('a.tbl', { href: pdf, download: nama + '.pdf' }, 'Simpan PDF'), h('a.tbl.polos', { href: gambar, download: nama + '.jpg' }, 'Simpan gambar'), kembali && h('button.tbl.polos', { type: 'button', onclick: kembali }, 'Kembali'))); if (!dlg.open) dlg.showModal(); dlg.scrollTop = 0;
}
