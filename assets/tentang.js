// Tentang aplikasi, dibuka dari Menu di panel. Isinya umum dan tidak memuat data pesanan.
const ISI_TENTANG = [['Pemesanan', 'Pesan lewat link sales, tempel teks WhatsApp, atau input di panel. Pequrban memantau pesanannya sendiri dari halaman bukti pesanan.'], ['Pembayaran', 'Bukti transfer, pemeriksaan oleh Keuangan, batas waktu bayar, dan pengingat bagi yang belum lunas.'],
  ['Hewan', 'Pengadaan, kedatangan, area dan nomor kandang, cek harian, foto, serta pengiriman dengan surat jalan.'], ['Hari penyembelihan', 'Rundown, antrian, panggilan hewan, dan Kendali hari H.'], ['Daging', 'Permintaan pequrban, label, daging siap diambil, dan pembagian ke warga.'], ['Panitia', 'Relawan, perlengkapan, notulen rapat, anggaran, dan sertifikat.']];
function bukaTentang() {
  const d = h('dialog', { onclose: () => d.remove() });
  d.append(h('div.isi', null, h('div.judul', null, h('h2', null, 'Tentang aplikasi'), h('button.tutup', { type: 'button', 'aria-label': 'Tutup', onclick: () => d.close() }, '×')),
    h('p', null, h('b', null, 'e-QuBaH'), ' (Qurban Bersama Al-Hanif) membantu panitia qurban Yayasan Al-Hanif Cilegon, dari pemesanan sampai pembagian daging. Semua data ada di satu tempat dan cukup dibuka lewat browser di HP atau komputer.'),
    h('ul.anggota', null, ISI_TENTANG.map(([a, b]) => h('li', null, h('b', null, a), h('small', null, b)))),
    h('p', null, 'Setiap petugas punya username dan PIN sendiri, dan hanya melihat menu sesuai tugasnya. PIN tidak boleh diberikan kepada siapa pun.'),
    h('div.garis.catatanRujukan', null, h('small', null, h('b', null, 'Catatan: '), 'Sistem ini merujuk pada file SMQ tahun 2019 (Ustadz Ridjal) dan mengadopsi usulan dalam notulen rapat evaluasi yang tercatat sejak tahun 1441H.')),
    h('button.tbl.polos', { type: 'button', onclick: () => d.close() }, 'Tutup')));
  document.body.append(d); d.showModal(); d.scrollTop = 0;
}
