// Penjelasan setiap peran. Dipakai di panel (Menu dan tab Pengguna) dan di form pendaftaran petugas.
// Bila hak suatu peran di server berubah, sesuaikan juga tulisannya di sini.
const INFO_PERAN = {
  sales: { nama: 'Sales', ringkas: 'Mencatat pesanan dan melayani pequrbannya sendiri',
    bisa: ['Menambah dan mengubah pesanan miliknya, termasuk dengan tempel teks dari WhatsApp', 'Mengunggah bukti transfer, melihat status pembayaran, dan mengingatkan pequrban yang belum lunas', 'Melihat sapi patungan, mengabari daging siap, dan mengunggah foto hewan pequrbannya', 'Mencatat hewan yang diambil sendiri di kandang'], tidak: 'Mengubah pesanan milik sales lain dan mengesahkan pembayaran' },
  pengiriman: { nama: 'Pengiriman', ringkas: 'Mengantar hewan qurban hidup sebelum hari H',
    bisa: ['Melihat alamat, peta, dan nomor HP tujuan', 'Mengatur mobil, sopir, dan urutan antar', 'Mencetak surat jalan dan tanda terima', 'Mencocokkan hewan sebelum dimuat, lalu menandai sudah sampai atau gagal diantar', 'Mengunggah foto pengiriman'], tidak: 'Mengubah pesanan dan melihat rincian transfer' },
  jurkam: { nama: 'JurKam', ringkas: 'Juru kamera: memotret hewan pequrban',
    bisa: ['Mengunggah foto di kandang (beserta area dan nomor kandangnya), hari H, dan saat sembelih', 'Melihat hewan mana yang belum difoto, dan mencatat alasannya bila terlewat'], tidak: 'Melihat nomor HP, alamat, dan pembayaran' },
  daging: { nama: 'Pembagian daging', ringkas: 'Menyiapkan dan menyerahkan daging',
    bisa: ['Menandai daging siap dan daging sudah diambil', 'Mencatat bungkusan dan daging yang dibagikan', 'Mencetak label daging dan memindai QR-nya', 'Memindai dan menukar kupon daging warga', 'Mencatat jam kuliti, cacah, dan timbang setiap hewan', 'Mencatat berat hasil setiap hewan', 'Mencatat cek timbangan isi bungkus'], tidak: 'Melihat nomor HP pequrban dan pembayaran' },
  timbang: { nama: 'Pencatat timbangan', ringkas: 'Mencatat hasil timbang bungkus contoh di tiap meja',
    bisa: ['Mencatat Cukup atau Kurang untuk setiap meja, juga saat sinyal hilang', 'Melihat bungkus yang harus ditahan dan menandainya setelah diperbaiki'], tidak: 'Melihat data pequrban, pesanan, dan pembayaran' },
  pengadaan: { nama: 'Pengadaan hewan', ringkas: 'Memilih dan memeriksa hewan di tempat vendor',
    bisa: ['Melihat jumlah hewan yang masih diperlukan per jenis', 'Mencatat hasil QC di vendor: diperiksa, lolos, dan ditolak beserta alasannya', 'Mencatat hewan yang diberangkatkan ke Al-Hanif dan memantau sampai tiba', 'Mengunggah foto hewan dan muatan'], tidak: 'Melihat data pequrban, harga, dan pembayaran' },
  kandang: { nama: 'Petugas kandang', ringkas: 'Mengurus hewan di kandang',
    bisa: ['Mencatat hewan yang datang dan mencocokkannya dengan catatan berangkat dari vendor', 'Mengisi cek kandang harian: jumlah, kesehatan, kalung, dan pakan', 'Mencatat hewan sakit, mati, atau diganti, beserta berita acaranya', 'Mencatat area dan nomor kandang setiap hewan, lalu mencarinya dari nomor ID', 'Membawa hewan yang dipanggil ke penyembelihan, lewat daftar dan speaker kandang', 'Menandai hewan yang diambil pequrban di kandang'], tidak: 'Melihat nomor HP, alamat, dan pembayaran' },
  antrean: { nama: 'Petugas antrian', ringkas: 'Mengatur antrian sembelih pada hari H',
    bisa: ['Membuka antrian dan menambah nomor', 'Memanggil nomor dengan suara', 'Meminta hewannya dibawa lewat speaker kandang', 'Menandai nomor yang sudah selesai, sekaligus hewannya sudah disembelih'], tidak: 'Mengubah pesanan dan melihat pembayaran' },
  koordinator: { nama: 'Koordinator tim', ringkas: 'Memimpin satu tim atau lebih',
    bisa: ['Melihat anggota timnya dan mengabsen mereka', 'Mengurus perlengkapan timnya', 'Melihat meja kemas yang bungkusnya kurang daging'], tidak: 'Melihat tim lain dan data pesanan' },
  perlengkapan: { nama: 'Perlengkapan', ringkas: 'Mengurus alat dan barang semua tim',
    bisa: ['Menambah dan mengubah daftar barang', 'Mencatat barang yang sudah siap dan yang sudah kembali'], tidak: 'Melihat data pesanan' },
  informasi: { nama: 'Pusat informasi', ringkas: 'Menjawab pertanyaan pequrban pada hari H',
    bisa: ['Mencari pequrban dari nama atau nomor ID', 'Melihat status hewan, antrian, dan daging'], tidak: 'Mengubah data serta melihat alamat dan pembayaran' },
  pengawas: { nama: 'Pengawas', ringkas: 'Memantau persiapan tanpa mengubah data',
    bisa: ['Melihat rekap persiapan dan laporan akhir', 'Melihat evaluasi rapat', 'Melihat hasil cek timbangan tiap meja'], tidak: 'Mengubah data apa pun' },
  log: { nama: 'Pemantau log', ringkas: 'Melihat catatan aktivitas semua petugas',
    bisa: ['Membuka halaman Log aktivitas dari Menu', 'Melihat siapa yang masuk dan siapa yang mengubah data, beserta isi perubahannya'], tidak: 'Mengubah data. Isi log memuat data pesanan dan pembayaran, jadi berikan hanya kepada orang yang dipercaya' },
  database: { nama: 'Database', ringkas: 'Mengolah data pesanan di Excel atau Google Sheets',
    bisa: ['Melihat, mencari, dan menyaring semua pesanan', 'Mengunduh daftar pesanan, pembayaran, dan ringkasannya ke Excel'], tidak: 'Mengubah data apa pun. Nomor HP di unduhannya disamarkan, tetapi nama dan alamatnya lengkap, jadi berikan hanya kepada orang yang dipercaya' },
  panitia: { nama: 'Panitia', ringkas: 'Panitia inti yang mengelola pesanan dan pelaksanaan',
    bisa: ['Mengubah semua pesanan dan memutuskan permintaan ganti hewan', 'Mengatur area kandang, sapi patungan, pengiriman, antrian, daging, dan relawan', 'Memantau dan menjalankan hari H dari satu layar, di menu Kendali hari H', 'Menandai hewan sudah disembelih, juga saat sinyal hilang', 'Melihat pesan WA otomatis yang gagal dan mengirimnya ulang', 'Mengatur harga dan stok, serta mencatat notulen rapat', 'Menyusun laporan akhir dan ringkasannya untuk grup WA'], tidak: 'Mengesahkan pembayaran, membuka anggaran, dan mengatur akun pengguna' },
  keuangan: { nama: 'Keuangan', ringkas: 'Memeriksa pembayaran dan mencatat anggaran',
    bisa: ['Memeriksa bukti transfer, lalu mengesahkan atau menolaknya', 'Melihat pesanan yang belum lunas per sales dan mengingatkannya', 'Mencatat anggaran, pemasukan, dan pengeluaran', 'Mencetak laporan akhir, termasuk bagian keuangannya', 'Melihat semua pesanan dan statistik'], tidak: 'Mengubah pesanan' },
  admin: { nama: 'Admin', ringkas: 'Mengurus kegiatan harian aplikasi',
    bisa: ['Mengurus semua pesanan, hewan, antrian, daging, dan relawan', 'Menyetujui petugas dan mengatur akunnya, selain akun Admin dan Keuangan', 'Mengatur informasi, rundown, foto contoh hewan, harga dan stok, serta batas waktu bayar', 'Melihat semua pesanan dan bukti transfernya'], tidak: 'Mengesahkan pembayaran, membuka anggaran, mengubah rekening, menerbitkan sertifikat, dan mengatur akun Admin' },
  superadmin: { nama: 'Super Admin', ringkas: 'Memegang kendali penuh atas aplikasi',
    bisa: ['Semua yang bisa dilakukan peran lain', 'Mengatur akun Admin dan Keuangan', 'Mengesahkan pembayaran dan memeriksanya ulang', 'Mengubah rekening pembayaran, menerbitkan sertifikat, dan membuat cadangan data', 'Mengaktifkan mode ujicoba dan menghapus datanya'], tidak: '' }
};
const PERAN_KHUSUS = ['superadmin', 'admin', 'keuangan', 'log', 'database']; // akunnya hanya bisa diatur Super Admin
const NAMA_PERAN = Object.fromEntries(Object.entries(INFO_PERAN).map(([k, v]) => [k, v.nama]));
// Jendela sendiri, supaya isian di form yang sedang terbuka di belakangnya tidak hilang.
function bukaInfoPeran(milik = [], daftar = Object.keys(INFO_PERAN)) {
  const d = h('dialog', { onclose: () => d.remove() }), satu = k => { const p = INFO_PERAN[k], punyaku = milik.includes(k);
    return h('details.infoPeran', { open: punyaku }, h('summary', null, h('span', null, h('b', null, p.nama), h('small', null, p.ringkas)), punyaku && h('span.tanda', null, 'Peran Anda')),
      h('div', null, h('b', null, 'Yang bisa dilakukan'), h('ul', null, p.bisa.map(t => h('li', null, t))), p.tidak && h('p', null, h('b', null, 'Tidak bisa: '), p.tidak.charAt(0).toLowerCase() + p.tidak.slice(1) + '.'))); };
  d.append(h('div.isi', null, h('div.judul', null, h('h2', null, 'Penjelasan peran'), h('button.tutup', { type: 'button', 'aria-label': 'Tutup', onclick: () => d.close() }, '×')),
    h('p', null, 'Ketuk nama peran untuk melihat tugasnya. Satu orang boleh punya beberapa peran, dan semua petugas bisa melihat rundown.'),
    h('div.daftarPeran', null, daftar.slice().sort((a, b) => milik.includes(b) - milik.includes(a)).map(satu)), h('button.tbl.polos', { type: 'button', onclick: () => d.close() }, 'Tutup')));
  document.body.append(d); d.showModal(); d.scrollTop = 0;
}
// Daftar centang peran, dengan penjelasan singkat di bawah namanya.
const centangPeran = (name, k, terpilih, atr) => h('label.cek.cekPeran', null, h('input', Object.assign({ type: 'checkbox', name, value: k, checked: terpilih }, atr)), h('span', null, h('b', null, INFO_PERAN[k].nama), h('small', null, INFO_PERAN[k].ringkas)));
