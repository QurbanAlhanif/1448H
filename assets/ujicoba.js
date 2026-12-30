// Tab Mode ujicoba, hanya untuk Super Admin. Selama aktif, server menulis semua transaksi ke Sheet dan folder terpisah.
const ISI_UJI = 'Yang dipisah: pesanan, pembayaran, foto hewan, hewan datang, area kandang, antrian, pengiriman, daging, absen, dan catatan keuangan. Yang tetap satu dengan data asli: akun, harga dan stok, informasi, daftar mobil, tim dan relawan, perlengkapan, rundown, dan notulen.';
const jumlahUji = u => u.jumlah.length ? u.jumlah.map(([n, j]) => j + ' ' + n).join(', ') : 'belum ada transaksi';
const waktuUji = nilai => h('input', { type: 'datetime-local', name: 'sampai', value: nilai || '' });
async function ubahUji(ke, sampai) { await panggil('aturUji', { ke, sampai }); try { sessionStorage.removeItem('uji-nanti'); } catch (e) {} location.reload(); } // mode berganti: semua data dimuat dari awal
function mulaiUji(sampai) {
  const b = h('button.tbl', { onclick: () => sibuk(b, 'Menyiapkan…', () => ubahUji('mulai', sampai)) }, 'Ya, aktifkan');
  dialog('Aktifkan mode ujicoba?', h('p', null, 'Berlaku untuk semua petugas dan form pesanan pequrban. Daftar pesanan akan tampil kosong, dan data asli kembali tampil setelah ujicoba berakhir.'),
    h('div.info.salah', null, 'Jangan mencatat pesanan sungguhan selama ujicoba. Pesan WhatsApp otomatis tetap terkirim ke nomor yang diisi, dengan tanda [UJICOBA].'), b);
}
function akhiriUji(u) {
  const b = h('button.tbl', { onclick: () => sibuk(b, 'Mengakhiri…', () => ubahUji('selesai')) }, 'Ya, akhiri');
  dialog('Akhiri mode ujicoba?', h('p', null, 'Semua petugas kembali ke data asli. Setelah ini Anda bisa memilih menghapus data ujicoba (' + jumlahUji(u) + ') atau menyimpannya terpisah.'), b);
}
// Tawaran setelah ujicoba berakhir, baik lewat tombol maupun karena waktunya habis.
function pilihanUji(u) {
  const hapus = h('button.tbl.bahaya', { onclick: () => { const b = h('button.tbl.bahaya', { onclick: () => sibuk(b, 'Menghapus…', () => ubahUji('hapus')) }, 'Ya, hapus semua');
    dialog('Hapus data ujicoba?', h('p', null, 'Yang dihapus: ' + jumlahUji(u) + ', beserta foto dan bukti transfernya. Data asli tidak ikut terhapus.'), h('p', null, 'Foldernya dipindah ke Sampah Google Drive dan masih bisa dipulihkan selama 30 hari.'), b, h('button.tbl.polos', { onclick: () => tawarkanUji(u) }, 'Kembali')); } }, 'Hapus semua data ujicoba');
  const simpan = h('button.tbl.polos', { onclick: () => sibuk(simpan, 'Menyimpan…', () => ubahUji('simpan')) }, 'Simpan terpisah di Google Drive');
  const lanjut = h('button.tbl.polos', { onclick: () => sibuk(lanjut, 'Mengaktifkan…', () => ubahUji('lanjut', '')) }, 'Lanjutkan ujicoba');
  return [hapus, simpan, lanjut];
}
function tawarkanUji(u) {
  dialog('Masa ujicoba sudah berakhir', h('p', null, 'Data ujicoba sudah tidak tampil di panel. Isinya: ' + jumlahUji(u) + '. Mau diapakan?'), ...pilihanUji(u),
    h('button.tbl.polos', { onclick: () => { try { sessionStorage.setItem('uji-nanti', '1'); } catch (e) {} dlg.close(); } }, 'Nanti saja'));
}
async function ingatkanUji() {
  if (!saya.uji_tunggu) return; try { if (sessionStorage.getItem('uji-nanti')) return; } catch (e) {}
  try { const u = await panggil('lihatUji'); if (u.tunggu && !dlg.open) tawarkanUji(u); } catch (e) {}
}
function tabUjicoba() {
  const wadah = h('div', { style: 'display:grid;gap:14px' }, h('p.kosong', null, 'Memuat…'));
  const susun = u => {
    const w = waktuUji(u.aktif && u.sampai ? new Date(+new Date(u.sampai) + 7 * 36e5).toISOString().slice(0, 16) : ''), bidangWaktu = bidang('Berakhir sendiri pada (WIB)', w, 'Boleh dikosongkan. Ujicoba berjalan sampai Anda mengakhirinya.');
    const ubah = h('button.tbl.polos', { onclick: () => sibuk(ubah, 'Menyimpan…', () => ubahUji('lanjut', w.value)) }, 'Simpan waktu berakhir');
    wadah.replaceChildren(h('section.kartu', null, h('div.baris', null, h('h2', null, 'Mode ujicoba'), u.aktif ? h('span.lencanaUji', null, 'Ujicoba') : h('span.tanda', null, 'Tidak aktif')),
      ...(u.aktif ? [h('p', null, 'Aktif sejak ' + tgl(u.mulai, 1) + ' WIB' + (u.sampai ? ', berakhir ' + tgl(u.sampai, 1) + ' WIB' : '') + '. Isinya: ' + jumlahUji(u) + '.'), h('button.tbl', { onclick: () => akhiriUji(u) }, 'Akhiri ujicoba'), bidangWaktu, ubah]
        : u.tunggu ? [h('div.info', null, 'Ujicoba sudah berakhir. Data ujicobanya masih tersimpan: ' + jumlahUji(u) + '.'), ...pilihanUji(u)]
          : [h('p', null, 'Untuk mencoba aplikasi atau melatih petugas tanpa mengotori data asli. Transaksinya ditulis di Sheet terpisah sejak awal.'), bidangWaktu, h('button.tbl', { onclick: () => mulaiUji(w.value) }, 'Aktifkan mode ujicoba')]),
      h('small', null, ISI_UJI)));
  };
  panggil('lihatUji').then(susun).catch(e => { if (e.kode === 'SESI') return keluar(); wadah.replaceChildren(h('div.info.salah', null, e.message)); });
  return [wadah];
}
