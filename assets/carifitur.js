// Pencarian fitur di Menu, untuk akun yang tabnya banyak. Yang dicari: nama tab, kelompoknya, dan isi di bawah ini.
// Tulisan setelah @ = hanya untuk peran itu, karena tombolnya tidak dimiliki peran lain.
let tabKini = [];
const ISI_TAB = {
  pesanan: ['Pesanan baru@admin,panitia,sales', 'Tempel dari WA@admin,panitia,sales', 'Formulir teks WhatsApp@admin,panitia,sales', 'Link form pequrban@admin,panitia,sales', 'Cari ID, nama, atau nomor HP pequrban', 'Bukti bayar dan pembayaran', 'Kwitansi pembayaran PDF', 'Unduh Excel atau spreadsheet@superadmin,database'],
  tagihan: ['Sisa tagihan dan cicilan', 'Ingatkan pembayaran lewat WA', 'Batas waktu pelunasan', 'Jatuh tempo'], sapi: ['Kelompok 7 orang', 'Lembar kelompok', 'Slot sapi yang belum penuh'], izin: ['Permintaan ganti jenis hewan'], koreksi: ['Perbaikan data yang salah'], wa: ['Pesan WhatsApp otomatis yang gagal', 'Kirim ulang pesan WA', 'Dripsender'], informasi: ['Jawab pertanyaan pequrban', 'Status pesanan'],
  iklan: ['Flyer dan brosur harga', 'Teks promosi WhatsApp', 'Daftar harga untuk disebar', 'Terbitkan iklan@admin'],
  foto: ['Foto kandang, hari H, dan sembelih', 'Alasan foto dilewati', 'Kamera dan dokumentasi'], pengadaan: ['Kebutuhan hewan', 'Hasil QC di vendor', 'Keberangkatan dari vendor'], hewan: ['Catat hewan datang', 'Cek harian kandang', 'Lapor sakit atau mati', 'Berita acara', 'Hewan pengganti', 'Kabari pequrban hewannya diganti'],
  kandang: ['Nomor area dan nomor kandang', 'Denah kandang', 'Cari letak hewan', 'Panggilan hewan dan speaker', 'Cetak nomor kandang'], jemput: ['Hewan diambil sendiri'], kirim: ['Surat jalan@admin,panitia,pengiriman', 'Mobil dan sopir@admin,panitia,pengiriman', 'Hewan dimuat dan terkirim', 'Gagal diantar', 'Distribusi hewan hidup'],
  antre: ['Panggil nomor antrian', 'QR pendaftaran antrian', 'Suara panggilan'], kalung: ['Cetak label kalung hewan', 'Nomor ID hewan'], siap: ['Kabari daging siap diambil', 'Tempat pengambilan daging'], ceklis: ['Pengambilan daging', 'Scan QR daging', 'Permintaan daging'], bagi: ['Penerima daging, RT, dan warga', 'Bungkusan daging', 'Daging yang belum dibagikan'], tahap: ['Jam kuliti, cacah, dan timbang', 'Hewan yang sedang diproses', 'Berat hasil tiap hewan'], kupon: ['Kupon QR untuk warga', 'Scan dan tukar kupon', 'Buat dan cetak kupon@admin,panitia', 'Kirim kupon lewat WhatsApp@admin,panitia'], labeldaging: ['Cetak label QR bungkus daging'], timbang: ['Catat timbangan bungkus daging', 'Meja yang dagingnya kurang', 'Bungkus yang ditahan', 'Terlalu banyak tulang', 'Atur meja dan takaran@admin,panitia'],
  rekap: ['Jumlah hewan', 'Bungkusan daging', 'Perkiraan jumlah bungkus', 'Laporan persiapan'], laporan: ['Ringkasan untuk grup WA', 'Simpan laporan PDF', 'Catatan dan saran tahun depan', 'Laporan pertanggungjawaban'], rundown: ['Jadwal acara', 'Kontak koordinator'], relawan: ['Tim dan koordinator@admin,panitia', 'Tambah tim@admin,panitia', 'Input relawan massal@admin,panitia', 'Scan kertas daftar relawan@admin,panitia', 'Pendaftaran relawan@admin,panitia', 'Absen dan kehadiran', 'Cetak nametag@admin,panitia', 'Anggota tim', 'Panitia dan juleha'], alat: ['Daftar barang dan peralatan', 'Peminjaman barang', 'Ceklis barang'], kertas: ['Kertas nama untuk foto penyembelihan'], notulen: ['Hasil rapat', 'Kesimpulan evaluasi', 'Analisa masalah'],
  periksa: ['Verifikasi bukti transfer', 'Sahkan atau tolak pembayaran'], anggaran: ['Biaya operasional dan pengeluaran', 'Pemasukan', 'Laba atau rugi', 'Target hewan', 'Laporan keuangan'], statistik: ['Penjualan per sales', 'Grafik dan jumlah pesanan'], stok: ['Harga hewan', 'Stok hewan', 'Foto contoh hewan', 'Tutup form pesanan@admin'],
  info: ['Informasi Penting', 'Rekening', 'Teks pesan WhatsApp'], sertifikat: ['Tanda tangan ketua panitia', 'Terbitkan sertifikat'], pengguna: ['Akun petugas', 'Kode sales', 'Reset PIN petugas', 'Pendaftaran petugas', 'Peran dan hak akses', 'Tambah pengguna'], ujicoba: ['Aktifkan atau akhiri ujicoba'], kendali: ['Pantau sembelih hari H', 'Tandai hewan disembelih', 'Hal yang perlu ditangani', 'Papan pantau di layar TV'] };
const rapikanCari = s => s.toLowerCase().replace(/antrean/g, 'antrian').replace(/kurban/g, 'qurban').replace(/[^a-z0-9]+/g, ' ').trim();
/** Hasil terurut: nama tab diawali kata itu, nama tab memuatnya, isi tab, lalu nama kelompok. */
function cariFitur(kata) {
  const c = rapikanCari(kata), k = c.split(' '); if (!c) return [];
  const cocok = t => { const w = ' ' + rapikanCari(t); return k.every(x => w.includes(' ' + x)) ? 2 : c.length > 2 && k.every(x => w.includes(x)) ? 1 : 0; };
  const hasil = tabKini.map(([id, nama], urut) => {
    const grup = (GRUP_TAB.find(g => g[1].includes(id)) || [''])[0], isi = (ISI_TAB[id] || []).map(x => x.split('@')).filter(x => !x[1] || punya(...x[1].split(','))).map(x => x[0]);
    const n = cocok(nama), satu = isi.map(x => [cocok(x), x]).sort((a, b) => b[0] - a[0])[0] || [0], semua = cocok([nama, grup, ...isi].join(' '));
    const nilai = n ? 60 + n * 10 + (rapikanCari(nama).startsWith(c) ? 5 : 0) : satu[0] ? 30 + satu[0] * 10 : cocok(grup) ? 20 : semua ? 10 : 0;
    return { nilai, urut, nama, ket: grup + (satu[0] ? ' · ' + satu[1] : ''), buka: () => { tab = id; gambar(); scrollTo(0, 0); } };
  });
  document.querySelectorAll('#akun .butir:not([hidden]),#btnTentang').forEach((b, i) => { const n = cocok(b.textContent); hasil.push({ nilai: n ? 50 + n * 10 : 0, urut: 100 + i, nama: b.textContent, ket: 'Menu', buka: () => b.click() }); });
  return hasil.filter(x => x.nilai).sort((a, b) => b.nilai - a.nilai || a.urut - b.urut).slice(0, 8);
}
/** Dipanggil setiap Menu dibuka. Kotaknya hanya ada bila tabnya cukup banyak sampai terbagi dua baris. */
function siapkanCari(kotak) {
  const w = $('#cariFitur'); w.hidden = !saya || !Sesi.ambil() || tabKini.length <= 7; w.replaceChildren(); kotak.classList.remove('mencari'); if (w.hidden) return;
  const hasil = h('div', { id: 'hasilFitur' }), info = h('small', { role: 'status' });
  const tulis = () => { const ada = !!rapikanCari(kolom.value), l = cariFitur(kolom.value); kotak.classList.toggle('mencari', ada); info.textContent = !ada ? '' : l.length ? l.length + ' fitur' : 'Tidak ditemukan. Coba kata lain, misalnya jadwal, mobil, atau tagihan.';
    hasil.replaceChildren(...l.map(x => h('button.butir.butirFitur', { type: 'button', onclick: x.buka }, h('span', null, h('b', null, x.nama), h('small', null, x.ket))))); };
  const kolom = h('input', { type: 'search', placeholder: 'Cari fitur, misalnya tim', 'aria-label': 'Cari fitur', 'aria-controls': 'hasilFitur', autocomplete: 'off', enterkeyhint: 'go', oninput: tulis, onkeydown: ev => { if (ev.key === 'Enter') { ev.preventDefault(); const b = hasil.querySelector('button'); if (b) { kolom.blur(); b.click(); } } } });
  w.append(kolom, info, hasil); if (matchMedia('(hover:hover) and (pointer:fine)').matches) kolom.focus(); // di HP papan ketik tidak langsung menutupi menu
}
