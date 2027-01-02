// Tab Pusat informasi: mencari pequrban lalu menjawab status hewan, antrian, dan dagingnya. Hanya melihat, tanpa pembayaran dan nomor HP lengkap.
let isiInf = null, siapaInf = ''; const saringInf = { cari: '' };
const susunInf = d => { isiInf = d; $('#hasilInf')?.replaceChildren(...badanInf()); };
function tabInformasi() {
  if (siapaInf !== saya.username) { isiInf = null; siapaInf = saya.username; saringInf.cari = ''; }
  const hasil = h('div', { id: 'hasilInf', 'aria-live': 'polite', style: 'display:grid;gap:12px' }, isiInf ? badanInf() : h('p.kosong', null, 'Memuat…'));
  const cari = h('input', { type: 'search', placeholder: 'Contoh: 12, Ahmad, atau SI2', value: saringInf.cari, oninput: ev => { saringInf.cari = ev.target.value; if (isiInf) hasil.replaceChildren(...badanInf()); } });
  panggil('dataInformasi').then(susunInf).catch(e => { if (e.kode === 'SESI') return keluar(); if (!isiInf) hasil.replaceChildren(h('div.info.salah', null, e.message)); });
  return [h('div.kartu', null, bidang('Cari pequrban', cari, 'Nomor ID, nama, kode sapi, atau 4 angka terakhir WhatsApp.'), h('small', null, 'Cocokkan nama dan 4 angka terakhir WhatsApp sebelum menjawab. Tekan Perbarui untuk mengambil data terbaru.')), hasil];
}
function cariInf(t) {
  const c = t.trim().toLowerCase().replace(/^(id)?\s*#\s*/, ''); if (!c) return [];
  const cocok = p => Number(p.id) === Number(c) ? 0 : p.hp4.includes(c) ? 1 : !/^\d+$/.test(c) && (namaCari(p) + ' ' + p.grup).toLowerCase().includes(c) ? 2 : -1;
  return isiInf.pesanan.map(p => [cocok(p), p]).filter(x => x[0] >= 0).sort((a, b) => a[0] - b[0]).map(x => x[1]);
}
/** Keadaan satu pesanan dalam kalimat, dari hewan sampai daging. */
function statusInf(p) {
  if (p.status === 'batal') return [['Pesanan', 'Dibatalkan']];
  const l = [], w = x => tgl(x, 1) + ' WIB';
  if (p.pengelolaan === 'kirim') { const s = statusKirim(p); l.push(['Pengiriman', p.foto.kirim || s === 'terkirim' ? 'Sudah terkirim ' + w(p.kirim.waktu_kirim || p.foto.kirim.waktu) + (p.kirim.penerima ? ', diterima ' + p.kirim.penerima : '') : s === 'dimuat' ? 'Dalam perjalanan' + (p.kirim.nama_mobil ? ' dengan ' + p.kirim.nama_mobil : '') : 'Belum berangkat' + (p.tgl_kirim ? ', jadwal ' + p.tgl_kirim : '')]); }
  else if (p.pengelolaan === 'ambil') l.push(['Hewan', p.hewan_diambil ? 'Sudah diambil di kandang ' + w(p.hewan_diambil) : 'Belum diambil di kandang' + (p.area ? ', ada di ' + teksArea(p).toLowerCase() : '')]);
  else {
    const a = p.antre; if (a) l.push(['Antrian', a.nomor + ', ' + (a.status === 'menunggu' ? (a.depan > 0 ? a.depan + ' antrian lagi' : 'berikutnya') : a.status === 'dipanggil' ? 'sedang dipanggil' : a.status === 'selesai' ? 'sudah selesai' : a.status)]);
    l.push(['Penyembelihan', p.foto.sembelih ? 'Sudah disembelih, foto masuk ' + w(p.foto.sembelih.waktu) : p.disembelih ? 'Sudah disembelih ' + w(p.disembelih) : 'Belum disembelih']);
    l.push(['Daging', p.diambil ? 'Sudah diambil ' + w(p.diambil) : p.jatah === 'sedekah' ? 'Disedekahkan semua' : p.siap ? 'Siap diambil di ' + p.siap.lokasi : 'Belum siap']);
  }
  return l;
}
const jawabInf = p => ['*ID#' + p.id + ' ' + p.sebutan + ' ' + p.nama_pequrban + '*', p.kelas + ' (' + p.jumlah + ')', '', ...statusInf(p).map(([a, b]) => a + ': ' + b), '', 'Panitia Qurban Yayasan Al-Hanif'].join('\n');
function badanInf() {
  const l = cariInf(saringInf.cari); if (!saringInf.cari.trim()) return [h('div.kartu.kosong', null, 'Ketik nomor ID atau nama pequrban.')];
  if (!l.length) return [h('div.kartu.kosong', null, 'Tidak ditemukan. Coba nomor ID atau sebagian namanya.')];
  return [...l.slice(0, 20).map(p => h('section.kartu', null, h('div', null, h('span.idp', null, p.id), ' ', h('b', null, p.sebutan + ' ' + p.nama_pequrban), h('small', { style: 'display:block' }, [p.kelas, p.jumlah, kodeSapi(p.grup) && 'sapi ' + p.grup, 'WA akhir ' + p.hp4.join(' / ')].filter(Boolean).join(' · ')), p.pemesan && h('small', { style: 'display:block' }, 'Pemesan: ' + sebutPemesan(p)), h('small', { style: 'display:block' }, KELOLA[p.pengelolaan] + ' · Sales ' + p.sales)),
    h('dl.statusInf', null, [...statusInf(p), p.request_daging && p.status !== 'batal' && ['Permintaan daging', p.request_daging]].filter(Boolean).map(([a, b]) => [h('dt', null, a), h('dd', null, b)])),
    h('div.baris', null, h('button.tbl.kecil', { onclick: () => salin(jawabInf(p), 'Jawaban disalin, tinggal ditempel di WhatsApp') }, 'Salin jawaban'), Object.keys(TAHAP).filter(t => p.foto[t]).map(t => h('button.tbl.polos.kecil', { onclick: ev => sibuk(ev.currentTarget, 'Membuka…', () => bukaFotoInf(p, t)) }, TAHAP[t])), p.wa_sales && h('a.tbl.polos.kecil', { href: 'https://wa.me/' + p.wa_sales, target: '_blank', rel: 'noopener' }, 'Chat sales')))),
    l.length > 20 && h('p.kosong', null, 'Masih ada ' + (l.length - 20) + ' lainnya. Tulis namanya lebih lengkap.')].filter(Boolean);
}
async function bukaFotoInf(p, t) { const g = await gambarFoto('lihatFoto', { id: p.id, tahap: t }, TAHAP[t] + ' ID#' + p.id); dialog(TAHAP[t] + ' ID#' + p.id, h('small', null, 'Diambil ' + tgl(p.foto[t].waktu, 1) + ' WIB'), g); }
