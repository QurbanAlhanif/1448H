// Tab Pengguna, bagian atas: membuka link pendaftaran petugas dan memutuskan yang menunggu.
let isiDaf = null;
const linkDaf = () => alamatWeb + 'daftar.html?k=' + isiDaf.link;
const waDaf = (o, peran) => 'https://wa.me/' + o.no_wa + '?text=' + encodeURIComponent('Assalamu\'alaikum ' + o.nama + ',\n\nAkun Anda untuk panel Qurban Al-Hanif ' + saya.tahun + ' sudah aktif.\n\nUsername: ' + o.username + '\nPIN: yang Anda buat saat mendaftar\nPeran: ' + peran.map(k => NAMA_PERAN[k] || k).join(', ') + '\n\nMasuk di sini:\n' + alamatWeb + 'panel.html\n\nJazakumullahu khairan.\nPanitia Qurban Yayasan Al-Hanif');
const teksAjak = () => 'Assalamu\'alaikum,\n\nPendaftaran akun petugas panel Qurban Al-Hanif ' + saya.tahun + ' sudah dibuka. Isi data, pilih tugas, dan buat PIN Anda sendiri di sini:\n' + linkDaf() + '\n\nPenjelasan setiap peran ada di halaman itu. Akun aktif setelah disetujui Admin.\nMohon link ini tidak diteruskan ke luar kepanitiaan.\n\nJazakumullahu khairan.';
function susunDaf(d) { isiDaf = d; data.pendaftar = d.orang.length; const w = $('#wadahDaf'); if (w) w.replaceChildren(...badanDaf()); }
function bagianPendaftar() {
  const w = h('div', { id: 'wadahDaf', style: 'display:grid;gap:12px' }, h('p.kosong', null, 'Memuat pendaftaran…'));
  panggil('dataPendaftar').then(susunDaf).catch(e => { if (e.kode === 'SESI') return keluar(); w.replaceChildren(h('div.info.salah', null, e.message)); });
  return w;
}
function badanDaf() {
  const d = isiDaf, atur = h('button.tbl.kecil' + (d.buka ? '.polos' : ''), { onclick: () => sibuk(atur, 'Menyimpan…', async () => { susunDaf(await panggil('aturPendaftaran', { buka: !d.buka })); pesan(d.buka ? 'Pendaftaran ditutup, link lama tidak berlaku lagi' : 'Pendaftaran dibuka'); }) }, d.buka ? 'Tutup pendaftaran' : 'Buka pendaftaran');
  return [h('div.kartu', null, h('div.baris', { style: 'justify-content:space-between' }, h('div', null, h('b', null, 'Pendaftaran petugas ' + (d.buka ? 'dibuka' : 'ditutup')), h('small', { style: 'display:block' }, d.buka ? 'Bagikan link hanya ke grup panitia. Tutup bila semua sudah mendaftar.' : 'Setiap kali dibuka, linknya baru dan link lama tidak berlaku lagi.')),
    h('div.baris', null, atur, d.buka && h('button.tbl.kecil', { onclick: () => salin(teksAjak(), 'Pesan undangan disalin') }, 'Salin pesan undangan'), d.buka && h('button.tbl.polos.kecil', { onclick: () => salin(linkDaf(), 'Link pendaftaran disalin') }, 'Salin link')))),
    d.orang.length > 0 && h('section.kartu', null, h('h2', null, d.orang.length + ' pendaftar menunggu'), d.orang.map(o => h('div.garis.pendaftar', null, h('div', null, h('b', null, o.nama), h('small', null, 'Username ' + o.username + ' · ' + o.no_wa + ' · ' + tgl(o.waktu, 1)), h('small', null, 'Tugas yang diusulkan: ' + o.minat.split(',').map(k => NAMA_PERAN[k] || k).join(', ')), o.catatan && h('small', null, 'Catatan: ' + o.catatan)),
      h('div.baris', null, h('button.tbl.kecil', { onclick: () => formSetuju(o) }, 'Periksa dan setujui'), h('a.tbl.polos.kecil', { href: 'https://wa.me/' + o.no_wa, target: '_blank', rel: 'noopener noreferrer' }, 'Chat WA'), h('button.tbl.polos.kecil', { onclick: () => tolakDaf(o) }, 'Tolak')))))].filter(Boolean);
}
function formSetuju(o) {
  formulir('Setujui ' + o.nama, 'Setujui dan aktifkan akun', async (x, el) => {
    const pilih = n => [...el.querySelectorAll('[name=' + n + ']:checked')].map(c => c.value), peran = pilih('peran');
    const hasil = await panggil('putusPetugas', { id: o.id, setuju: true, nama: x.nama, kode_sales: x.kode_sales, peran: peran.join(','), tim: pilih('tim').join(',') });
    dialog('Akun sudah aktif', h('p', null, h('b', null, x.nama.trim()), ' bisa masuk dengan username ', h('b', null, o.username), ' dan PIN yang dibuatnya sendiri.'), h('a.tbl', { href: waDaf({ ...o, nama: x.nama.trim() }, peran), target: '_blank', rel: 'noopener noreferrer' }, 'Kabari lewat WhatsApp'), h('button.tbl.polos', { type: 'button', onclick: () => dlg.close() }, 'Selesai'));
    susunDaf(hasil); await muat();
  }, h('div.info', null, 'Pastikan nomor ', h('a', { href: 'https://wa.me/' + o.no_wa, target: '_blank', rel: 'noopener noreferrer' }, o.no_wa), ' memang milik orang ini. Setelah disetujui, ia bisa membuka data sesuai perannya.'),
    bidang('Nama', h('input', { name: 'nama', required: true, maxlength: 60, value: o.nama })), h('small', null, 'Username ' + o.username + (o.catatan ? ' · Catatan: ' + o.catatan : '')), pilihPeran({ peran: o.minat, tim: '' }), bidang('Kode sales', h('input', { name: 'kode_sales', maxlength: 12, autocapitalize: 'characters' }), 'Wajib untuk peran Sales. Dipakai di link form, contoh: ZAW'));
}
function tolakDaf(o) {
  const b = h('button.tbl.bahaya', { onclick: () => sibuk(b, 'Menyimpan…', async () => { susunDaf(await panggil('putusPetugas', { id: o.id, setuju: false })); dlg.close(); pesan('Pendaftaran ditolak'); gambar(); }) }, 'Ya, tolak');
  dialog('Tolak pendaftaran ' + o.nama, h('p', null, 'Akunnya tidak dibuat. Selama pendaftaran masih dibuka, ia bisa mendaftar lagi.'), b);
}
