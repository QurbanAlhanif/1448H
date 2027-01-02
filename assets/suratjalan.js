// Serah terima hewan yang dikirim: cek sebelum dimuat, gagal kirim, lalu surat jalan dan tanda terima untuk dicetak.
const CEK_MUAT = { fisik: 'Hewan sehat, tidak pincang, dan tidak cacat', jenis: 'Jenis hewan sesuai pesanan', label: 'Nomor di kalung sesuai ID dan masih terbaca' };
const ALASAN_GAGAL = ['Tidak ada yang menerima', 'Alamat tidak ditemukan', 'Hewan tidak sesuai pesanan', 'Hewan sakit atau cedera', 'Ditolak penerima', 'Lainnya'];
const lunasKirim = p => p.sisa <= 0 ? 'LUNAS' : 'BELUM LUNAS';
const penerimaKirim = p => (p.kirim.tujuan && p.kirim.tujuan.nama) || p.sebutan + ' ' + p.nama_pequrban, hpPenerima = p => (p.kirim.tujuan && p.kirim.tujuan.no_hp) || p.no_hp_notifikasi || p.no_hp;
function formMuat(p) {
  const lain = sekeluarga(p).filter(q => !q.kirim.status), f = formulir('Muat ID#' + p.id, 'Sudah dimuat', () => tandaiKirim(p, 'dimuat', { cek: Object.fromEntries(Object.keys(CEK_MUAT).map(k => [k, f.elements[k].checked])) }),
    h('p', null, h('b', null, p.kelas), ' untuk ' + p.sebutan + ' ' + p.nama_pequrban + (p.kirim.nama_mobil ? ', ' + p.kirim.nama_mobil : '') + '. Cek hewannya dulu sebelum naik ke mobil.'),
    p.sisa > 0 && h('div.info.salah', null, 'Pesanan ini belum lunas. Tanyakan dulu ke Admin atau panitia sebelum hewannya berangkat.'),
    lain.length > 0 && h('div.info', null, h('b', null, 'Nomor WhatsApp-nya punya hewan lain yang belum dimuat. Pastikan tidak tertinggal.'), daftarLain(lain)),
    ...Object.entries(CEK_MUAT).map(([k, n]) => h('label.cek', null, h('input', { type: 'checkbox', name: k, required: true }), n)), h('small', null, 'Bila ada yang tidak sesuai, jangan dimuat. Laporkan ke petugas kandang.'));
}
function formGagal(p) {
  const ket = h('input', { name: 'keterangan', maxlength: 200 }), f = formulir('Gagal diantar ID#' + p.id, 'Simpan', d => tandaiKirim(p, 'gagal', d), h('p', null, p.kelas + ' untuk ' + penerimaKirim(p) + '. Hewannya kembali ke daftar belum dimuat supaya bisa diantar ulang.'),
    bidang('Alasan', pilihan('alasan', [['', 'Pilih'], ...ALASAN_GAGAL], '', { required: true, onchange: ev => { ket.required = ev.target.value === 'Lainnya'; } })), bidang('Keterangan', ket, 'Tulis juga bila hewannya dititipkan atau minta diantar jam lain.')); return f;
}
const infoGagal = (p, hapus) => { const g = p.kirim.gagal || []; if (!g.length) return null; const x = g[g.length - 1];
  return h('div.info.salah', null, h('b', null, 'Pernah gagal diantar' + (g.length > 1 ? ' ' + g.length + ' kali' : '')), h('div', null, tgl(x.waktu, 1) + ': ' + x.alasan + (x.keterangan ? '. ' + x.keterangan : '') + ' (' + x.oleh + ')'),
    hapus && !p.kirim.status && h('button.tbl.polos.kecil', { style: 'margin-top:8px', onclick: ev => sibuk(ev.currentTarget, 'Menghapus…', () => tandaiKirim(p, 'hapusGagal')) }, 'Salah catat, hapus')); };

let suratCetak = null;
function formSurat() {
  const per = data.mobil.map(m => [m, data.pesanan.filter(p => p.status !== 'batal' && p.kirim && p.kirim.mobil === m.id_mobil && p.kirim.status !== 'terkirim')]).filter(x => x[1].length);
  if (!per.length) return dialog('Surat jalan', h('p', null, 'Belum ada hewan yang dibagi ke mobil. Centang hewannya di menu Pengiriman, lalu pilih mobilnya.'));
  const f = formulir('Surat jalan', 'Cetak', d => { const [m, l] = per.find(x => x[0].id_mobil === d.mobil); suratCetak = { m, l: pilih(l, d.waktu), terima: f.elements.terima.checked, waktu: d.waktu }; if (!suratCetak.l.length) { suratCetak = null; throw new Error('Tidak ada hewan untuk pilihan ini.'); } dlg.close(); siapkanSurat(); print(); },
    bidang('Mobil', pilihan('mobil', per.map(([m, l]) => [m.id_mobil, m.nama + (m.sopir ? ' (' + m.sopir + ')' : '') + ', ' + l.length + ' hewan']), saringKirim.mobil && per.some(x => x[0].id_mobil === saringKirim.mobil) ? saringKirim.mobil : per[0][0].id_mobil)),
    bidang('Waktu kirim', pilihan('waktu', [['', 'Semua yang belum terkirim'], 'H-2', 'H-1'], saringKirim.waktu)), h('label.cek', null, h('input', { type: 'checkbox', name: 'terima', checked: true }), 'Sertakan tanda terima untuk setiap pequrban'),
    h('p', null, 'Surat jalan dibawa pengantar dan dikembalikan ke panitia setelah ditandatangani. Tanda terima dibuat dua: satu untuk penerima, satu dibawa kembali.')), pilih = (l, w) => l.filter(p => !w || p.tgl_kirim === w);
}
function siapkanSurat() {
  if (!saya || !suratCetak) return; const { m, l, terima, waktu } = suratCetak; $('#cetak')?.remove();
  l.sort((a, b) => a.alamat_kirim.localeCompare(b.alamat_kirim) || a.id - b.id); // alamat yang sama berdekatan
  const kolom = ['No', 'ID', 'Hewan', 'Penerima dan alamat', 'Bayar', 'Kandang', 'Cek muat', 'Jam sampai', 'Nama dan tanda tangan penerima'], jumlah = Object.entries(l.reduce((o, p) => (o[p.kelas] = (o[p.kelas] || 0) + 1, o), {})).map(([k, n]) => k + ' ' + n).join(', ');
  const ttd = (...n) => h('div.tandaTangan', { style: 'grid-template-columns:repeat(' + n.length + ',1fr)' }, n.map(([a, b]) => h('div', null, h('span', null, a), h('span', null, '( ' + (b || '........................') + ' )'))));
  const rinciTt = p => [['Nomor ID', p.id], ['Pequrban', p.sebutan + ' ' + p.nama_pequrban], ['Hewan', p.kelas + ', ' + p.jumlah], ['Status bayar', lunasKirim(p)], ['Penerima', penerimaKirim(p) + ', ' + hpLokal(hpPenerima(p))], ['Alamat', p.alamat_kirim || '-'], ['Jadwal', (p.tgl_kirim || '-') + ' Idul Adha'], ['Pengantar', m.nama + (m.sopir ? ', ' + m.sopir : '')], ['Sales', p.nama_sales]];
  const satuTt = (p, untuk) => h('section.tandaTerima', null, h('div.baris', { style: 'justify-content:space-between' }, h('b', null, 'Tanda terima hewan qurban ' + saya.tahun), h('small', null, untuk)), h('dl.rinci', null, rinciTt(p).map(([a, b]) => [h('dt', null, a), h('dd', null, b)])),
    h('p', null, 'Hewan sudah diterima dalam keadaan hidup dan sehat, jenis dan nomor kalungnya sesuai. Diterima tanggal ................ jam ............'), ttd(['Yang menyerahkan', m.sopir], ['Yang menerima']));
  document.body.append(h('div', { id: 'cetak' }, h('style', null, '@page{size:A4 portrait;margin:12mm}'), h('div.cetakRekap.cetakSurat', null,
    h('div', null, h('h1', null, 'Surat jalan hewan qurban ' + saya.tahun), h('p', null, 'Yayasan Al-Hanif Cilegon')), h('dl.rinci', null, [['Mobil', m.nama], ['Pengantar', (m.sopir || '................................') + (m.no_wa ? ', ' + hpLokal(m.no_wa) : '')], ['Jadwal', waktu ? waktu + ' Idul Adha' : 'H-2 dan H-1'], ['Muatan', l.length + ' ekor: ' + jumlah], ['Dicetak', tgl(new Date(), 1) + ' WIB'], ['Jam berangkat', '........................']].map(([a, b]) => [h('dt', null, a), h('dd', null, b)])),
    h('table.rekap', null, h('thead', null, h('tr', null, kolom.map(k => h('th', null, k)))), h('tbody', null, l.map((p, i) => h('tr', null, h('td', null, i + 1), h('td', null, h('b', null, p.id)), h('td', null, p.kelas), h('td', null, h('b', null, penerimaKirim(p)), p.kirim.tujuan && p.kirim.tujuan.nama && h('small', null, 'Pequrban: ' + p.sebutan + ' ' + p.nama_pequrban), h('small', null, hpLokal(hpPenerima(p))), h('small', null, p.alamat_kirim || '-'), p.catatan && h('small', null, 'Catatan: ' + p.catatan), h('small', null, 'Sales: ' + p.nama_sales)), h('td', null, lunasKirim(p)), h('td', null, letakHewan(p) || '-'), h('td', null, ['Sehat', 'Jenis', 'Kalung'].map(k => h('small.kotakCek', null, k))), h('td'), h('td'))))),
    h('small', null, 'Cek muat: centang setelah hewannya dicocokkan di kandang. Bila hewan ditolak atau tidak ada yang menerima, tulis alasannya di kolom terakhir dan bawa kembali ke kandang.'), ttd(['Petugas kandang'], ['Pengantar', m.sopir], ['Diterima kembali oleh panitia'])),
    terima && h('div.cetakRekap.cetakTerima', null, l.map(p => h('div.lembarTerima', null, satuTt(p, 'Untuk penerima'), satuTt(p, 'Dibawa kembali'))))));
}
addEventListener('beforeprint', () => { if (saya && tab === 'kirim') siapkanSurat(); }); addEventListener('afterprint', () => { suratCetak = null; });
