// Tab Kendali hari H: satu layar untuk operator (Admin dan Panitia). Memperbarui diri tiap 30 detik.
let isiKendali = null, siapaKendali = '', waktuKendali = 0, gagalKendali = false, urutKendali = 0, layarNyala = null, batasSembelih = 6;
const menitLalu = w => Math.floor((Date.now() - new Date(w)) / 6e4), LAMA_PANGGIL = 15, LAMA_HEWAN = 10; // menit sebelum nomor atau hewan yang dipanggil ditandai
function tabKendali() {
  if (siapaKendali !== saya.username) { isiKendali = null; siapaKendali = saya.username; }
  const w = h('div', { id: 'wadahKendali', style: 'display:grid;gap:14px' }, h('p.kosong', null, 'Memuat…')); if (isiKendali) w.replaceChildren(...badanKendali());
  muatKendali(w); return [w];
}
function susunKendali(d) { urutKendali++; isiKendali = d; waktuKendali = Date.now(); gagalKendali = false; gambarKendali(); }
function gambarKendali() { const w = $('#wadahKendali'); if (!w || !isiKendali) return; const buka = [...w.querySelectorAll('details[open]')].map(x => x.id), y = scrollY; w.replaceChildren(...badanKendali()); buka.forEach(id => { const x = id && document.getElementById(id); if (x) x.open = true; }); scrollTo(0, y); }
async function muatKendali(w) {
  const no = ++urutKendali;
  try { const d = await panggil('dataKendali'); if (no === urutKendali) susunKendali(d); }
  catch (e) { if (e.kode === 'SESI') return keluar(); if (no !== urutKendali) return; gagalKendali = true; if (isiKendali) gambarKendali(); else if (w) w.replaceChildren(h('div.info.salah', null, e.message)); }
}
const lihatKendali = () => saya && tab === 'kendali' && !!$('#wadahKendali') && !document.hidden;
setInterval(() => { if (lihatKendali() && !dlg.open) muatKendali(); jagaLayar(); }, 30e3);
document.addEventListener('visibilitychange', () => { if (lihatKendali()) muatKendali(); jagaLayar(); });
// Layar tidak padam di tab ini, di tab Antrian sembelih, dan selama memindai QR (bila browsernya mendukung).
const perluNyala = () => lihatKendali() || (saya && !document.hidden && (speakerHidup || (tab === 'timbang' && bolehTimbang()) || (tab === 'antre' && !!$('#wadahAntre')) || (dlg.open && !!dlg.querySelector('.layarScan'))));
async function jagaLayar() {
  try { if (perluNyala()) { if (!layarNyala && navigator.wakeLock) { layarNyala = await navigator.wakeLock.request('screen'); layarNyala.addEventListener('release', () => { layarNyala = null; }); } } else if (layarNyala) await layarNyala.release(); } catch (e) { layarNyala = null; }
}
/** Acara hari ini dibagi: yang lewat jamnya tapi belum ditandai, yang sedang berjalan, dan yang berikutnya. */
function bagiAcara(l, [hari, jam] = kiniRun()) {
  const ini = l.filter(a => a.tanggal === hari), belum = ini.filter(a => a.status !== 'selesai'), kini = belum.filter(a => sedangRun(a, l, [hari, jam]));
  return { hari: ini.length, selesai: ini.length - belum.length, kini, lewat: belum.filter(a => a.mulai <= jam && !kini.includes(a)), nanti: belum.filter(a => a.mulai > jam), depan: l.find(a => a.tanggal > hari && a.status !== 'selesai') };
}
function perhatianKendali(d, a) {
  const id = l => l.slice(0, 8).map(x => 'ID#' + x).join(', ') + (l.length > 8 ? ', dan ' + (l.length - 8) + ' lagi' : ''), x = [], ke = (teks, t, nama, siap) => x.push([teks, t, nama, siap]);
  if (a.lewat.length) ke(a.lewat.length + ' acara lewat jamnya dan belum ditandai selesai', 'rundown', 'Rundown');
  d.unit.filter(u => u.minta && menitLalu(u.minta) >= LAMA_HEWAN).forEach(u => ke('Hewan ' + (u.patungan ? 'sapi ' + u.kunci : 'ID#' + u.kunci) + (u.area ? ' di ' + teksArea(u).toLowerCase() : '') + ' dipanggil ' + menitLalu(u.minta) + ' menit lalu dan belum dibawa', 'kandang', 'Area kandang'));
  d.masalah.forEach(m => ke(m.kelas + (m.id_pesanan ? ' ID#' + m.id_pesanan : ', ' + m.ekor + ' ekor') + ': ' + KONDISI_HEWAN[m.kondisi].toLowerCase() + (m.pengganti === 'perlu' ? ', pengganti belum ada' : ''), 'hewan', 'Data hewan'));
  if (d.cek_kandang) ke('Kandang belum dicek hari ini', 'hewan', 'Data hewan');
  if (d.gagal.length) ke('Gagal diantar dan perlu diantar ulang: ' + id(d.gagal), 'kirim', 'Pengiriman');
  if (d.kurang.length) ke('Hewan di kandang kurang dari pesanan: ' + d.kurang.map(k => k.kelas + ' ' + k.ekor + ' ekor').join(', '), 'hewan', 'Data hewan');
  if (d.lepas) ke(d.lepas + ' bagian sapi patungan belum dibagi ke sapinya, jadi belum masuk daftar sembelih', 'sapi', 'Sapi patungan');
  ['D', 'S'].forEach(j => { d.antre[j].panggil.filter(n => menitLalu(n.waktu) >= LAMA_PANGGIL).forEach(n => ke('Nomor ' + n.label + ' dipanggil ' + menitLalu(n.waktu) + ' menit lalu dan belum selesai', 'antre', 'Antrian')); if (d.antre[j].lewat.length) ke('Tidak hadir saat dipanggil: ' + d.antre[j].lewat.join(', '), 'antre', 'Antrian'); });
  if (d.timbang) perhatianTimbang(d.timbang).forEach(t => ke(t, 'timbang', 'Cek timbangan'));
  if (d.daging.lama.length) ke('Daging siap lebih dari 3 jam belum diambil: ' + id(d.daging.lama), 'siap', 'Daging siap');
  if (d.daging.belum_kabar.length) ke('Daging siap, pequrbannya belum dikabari: ' + id(d.daging.belum_kabar), 'siap', 'Daging siap');
  if ((d.belum_kabar_ganti || []).length) ke('Hewan pengganti sudah datang, pequrbannya belum dikabari: ' + id(d.belum_kabar_ganti), 'hewan', 'Data hewan');
  if (d.wa_gagal) ke(d.wa_gagal + ' pesan WA otomatis gagal terkirim', 'wa', 'Status WA');
  Object.entries(d.foto_terlewat || {}).forEach(([t, n]) => ke(n + ' pesanan belum punya ' + TAHAP[t].toLowerCase().replace('hari h', 'hari H') + ', dan alasannya belum dicatat', 'foto', 'Catat alasan', () => Object.assign(saringFoto, { tahap: t, isi: 'terlewat', cari: '', batas: 30 })));
  return x;
}
function badanKendali() {
  const d = denganTunda(isiKendali); isiRun = d.rundown; siapaRun = saya.username;
  const a = bagiAcara(d.rundown.acara), buka = t => () => { tab = t; gambar(); scrollTo(0, 0); }, awas = perhatianKendali(d, a), kontak = kontakRun();
  const kartu = (judul, t, nama, ...badan) => h('section.kartu', null, h('div.baris', { style: 'justify-content:space-between' }, h('h2', null, judul), t && h('button.tbl.polos.kecil', { onclick: buka(t) }, nama)), badan);
  const maju = (nama, n, dari) => h('div', null, h('div.baris', { style: 'justify-content:space-between' }, h('span', null, nama), h('b', null, dari ? n + ' dari ' + dari : 'Tidak ada')), dari > 0 && h('div.palang', { role: 'progressbar', 'aria-label': nama, 'aria-valuemin': 0, 'aria-valuemax': dari, 'aria-valuenow': n }, h('i', { style: 'width:' + Math.round(n / dari * 100) + '%' })));
  const acara = (x, status) => h('div.acara' + (status === 'kini' ? '.kini' : ''), null, h('b.jam', null, jamRun(x)), h('div', null, h('b', null, x.kegiatan), status && h('span.tanda.' + (status === 'kini' ? 'LUNAS' : 'BATAL'), null, status === 'kini' ? 'Sekarang' : 'Lewat'), x.tempat && h('small', null, 'Tempat: ' + x.tempat), petugasRun(x) && h('small', null, 'Petugas: ' + petugasRun(x))),
    status && h('div.baris', null, h('button.tbl.polos.kecil', { onclick: ev => sibuk(ev.currentTarget, 'Menyimpan…', async () => { const r = await panggil('tandaiAcara', { id_acara: x.id_acara, selesai: true }); susunKendali(Object.assign({}, isiKendali, { rundown: r })); }) }, 'Tandai selesai')));
  const sudah = d.unit.filter(x => x.selesai), belum = d.unit.filter(x => !x.selesai), jenis = s => [d.unit.filter(x => x.sapi === s && x.selesai).length, d.unit.filter(x => x.sapi === s).length];
  const tandai = (x, ke, teks) => h('button.tbl.kecil' + (ke ? '' : '.polos'), { onclick: ev => ke ? tundaSembelih(x) : x.selesai.tunda ? urungTunda(x) : sibuk(ev.currentTarget, 'Menyimpan…', async () => susunKendali(await panggil('tandaiSembelih', { kunci: x.kunci, sudah: false }))) }, teks);
  const unit = x => h('div.garis.unitSembelih', null, h('div', null, h('b', null, x.patungan ? 'Sapi ' + x.kunci : 'ID#' + x.kunci + ' ' + x.orang[0]), h('small', null, x.kelas + (x.jam ? ' · perkiraan ' + x.jam.replace(':', '.') : '') + (x.sendiri ? ' · menyembelih sendiri' : '')), !x.selesai && h('small', null, teksArea(x) + (x.minta ? ' · hewan dipanggil ' + tgl(x.minta, 1).slice(-5) : '')), x.patungan && h('small', null, x.orang.length + ' pequrban: ' + x.orang.join(', ')), x.selesai && h('small', null, 'Selesai ' + tgl(x.selesai.waktu, 1).slice(-5) + ', ' + x.selesai.oleh + (x.selesai.tunda ? ' · menunggu terkirim' : ''))),
    x.selesai ? !x.selesai.otomatis && tandai(x, false, 'Batalkan') : h('div.baris.duaAksi', null, tandai(x, true, 'Sudah disembelih'), tombolHewan(x.kunci, !!x.minta, () => muatKendali())));
  const antre = j => { const q = d.antre[j]; return h('div.garis.unitSembelih', null, h('div', null, h('small', null, JALUR[j]), h('b.nomorKini', null, q.panggil.length ? q.panggil.map(n => n.label).join(', ') : '–'), h('small', null, q.panggil.length ? 'sedang dipanggil' : 'belum ada yang dipanggil')), h('div', { style: 'text-align:right' }, h('small', null, q.tunggu.length + ' menunggu'), q.tunggu.length > 0 && h('small', null, 'Berikutnya ' + q.tunggu.slice(0, 3).join(', ')), h('small', null, q.selesai + ' selesai'))); };
  return [h('div.baris', { style: 'justify-content:space-between' }, h('small', { role: 'status', class: gagalKendali ? 'minus' : '' }, gagalKendali ? 'Tidak tersambung. Angka di bawah adalah data pukul ' + tgl(waktuKendali, 1).slice(-5) + '. Hewan tetap bisa ditandai sudah disembelih.' : 'Data pukul ' + tgl(waktuKendali, 1).slice(-5) + ', diperbarui sendiri tiap 30 detik.'), h('button.tbl.polos.kecil', { onclick: ev => sibuk(ev.currentTarget, 'Memuat…', () => muatKendali()) }, 'Perbarui sekarang')), ...kotakTunda('tandaiSembelih'),
    h('section.kartu.awasKendali' + (awas.length ? '.ada' : ''), null, h('h2', null, awas.length ? awas.length + ' perlu perhatian' : 'Semua terkendali'), awas.length ? awas.map(([teks, t, nama, siap]) => h('div.unitSembelih', null, h('span', null, teks), h('button.tbl.polos.kecil', { onclick: () => { if (siap) siap(); buka(t)(); } }, nama))) : h('p', null, 'Tidak ada yang perlu ditangani saat ini.')),
    h('div.petakKendali', null,
      kartu('Rundown', 'rundown', 'Buka rundown', a.hari ? h('small', null, a.selesai + ' dari ' + a.hari + ' acara hari ini selesai') : h('p', null, 'Tidak ada acara hari ini.'), a.lewat.map(x => acara(x, 'lewat')), a.kini.map(x => acara(x, 'kini')), a.nanti.length > 0 && h('small', null, h('b', null, 'Berikutnya')), a.nanti.slice(0, 3).map(x => acara(x)), !a.nanti.length && a.depan && h('p', null, 'Acara berikutnya ' + hariRun(a.depan.tanggal) + ' pukul ' + a.depan.mulai.replace(':', '.') + ': ' + a.depan.kegiatan)),
      kartu('Penyembelihan', '', '', d.unit.length ? [maju('Sapi', ...jenis(true)), maju('Domba dan kambing', ...jenis(false)), belum.length ? h('small', null, h('b', null, 'Giliran berikutnya')) : h('p', null, 'Semua hewan sudah disembelih.'), belum.slice(0, batasSembelih).map(unit), belum.length > batasSembelih && h('button.tbl.polos.kecil', { onclick: () => { batasSembelih += 20; gambarKendali(); } }, 'Tampilkan lebih banyak (' + (belum.length - batasSembelih) + ' lagi)'), sudah.length > 0 && h('details', { id: 'sudahSembelih' }, h('summary', null, sudah.length + ' sudah disembelih'), sudah.map(unit))] : h('p', null, 'Belum ada hewan yang disembelih di Al-Hanif.')),
      data.kupon_tahap && d.unit.some(x => x.tahap) && d.unit.length > 0 && kartu('Pengolahan daging', 'tahap', 'Tahapan hewan', NAMA_TAHAP.map((t, i) => maju('Selesai ' + t.toLowerCase(), d.unit.filter(x => x.tahap[i * 2 + 1]).length, d.unit.length)), d.unit.filter(x => langkahTahap(x) % 2).slice(0, 6).map(x => h('div.garis', null, h('small', null, h('b', null, x.patungan ? 'Sapi ' + x.kunci : 'ID#' + x.kunci), ' sedang di' + NAMA_TAHAP[(langkahTahap(x) - 1) / 2].toLowerCase() + ' sejak ' + jamTahap(x.tahap[langkahTahap(x) - 1]))))),
      kartu('Antrian sembelih', 'antre', 'Buka antrian', antre('D'), antre('S'), !d.antre.buka && h('small', null, 'Pendaftaran lewat QR sedang ditutup.')),
      kartu('Daging dan pengantaran', 'siap', 'Daging siap', maju('Daging siap', d.daging.siap, d.daging.perlu), maju('Daging sudah diambil', d.daging.diambil, d.daging.perlu), maju('Hewan hidup sudah dikirim', d.kirim.sudah, d.kirim.perlu), maju('Hewan diambil sendiri di kandang', d.jemput.sudah, d.jemput.perlu)),
      data.papan_berat && kartu('Papan pantau di layar TV', '', '', h('p', null, 'Jamaah melihat kemajuan semua hewan di layar TV, tanpa masuk akun.'), h('button.tbl.polos.kecil', { onclick: ev => sibuk(ev.currentTarget, 'Memuat…', async () => dialogPapan(await panggil('dataPapan'))) }, 'Atur papan pantau')),
      kartu('Kontak koordinator', '', '', kontak.length ? kontak.map(k => h('div.garis.unitSembelih', null, h('div', null, h('b', null, k.nama), h('small', null, k.tugas + (k.wakil ? ' · Wakil: ' + k.wakil : ''))), k.no_wa ? h('div.baris', null, h('a.tbl.polos.kecil', { href: 'https://wa.me/' + k.no_wa, target: '_blank', rel: 'noopener' }, 'Chat WA'), h('a.tbl.polos.kecil', { href: 'tel:+' + k.no_wa }, 'Telepon')) : h('small', null, 'Nomor belum diisi'))) : h('p', null, 'Belum ada. Isi koordinator di menu Relawan bagian Tim, atau kontak lain di menu Rundown.')))];
}
/** Membuka, menutup, dan membagikan alamat papan pantau TV (papan.html). */
function dialogPapan(p) {
  const url = alamatWeb + 'papan.html?p=' + p.kode, atur = (d, teks) => async () => { const r = await panggil('aturPapan', d); dialogPapan(r); pesan(teks); }, tbl = (teks, f, kelas = '.polos') => h('button.tbl' + kelas, { type: 'button', onclick: ev => sibuk(ev.currentTarget, 'Menyimpan…', f) }, teks);
  const nama = h('input', { type: 'checkbox', checked: p.nama, onchange: async ev => { const ya = ev.target.checked; ev.target.disabled = true; try { dialogPapan(await panggil('aturPapan', { nama: ya })); pesan(ya ? 'Nama pequrban ditampilkan' : 'Nama pequrban disembunyikan'); } catch (e) { ev.target.checked = !ya; ev.target.disabled = false; if (e.kode === 'SESI') return keluar(); pesan(e.message, 'salah'); } } });
  dialog('Papan pantau di layar TV', h('p', null, 'Papan pantau sedang ', h('b', null, p.buka ? 'dibuka' : 'ditutup'), '. Isinya nomor hewan, jenis, tahap, dan nomor antrian yang dipanggil. Nomor HP tidak pernah tampil.'),
    h('label.cek', null, nama, 'Tampilkan nama pequrban'), p.buka && h('p', null, 'Buka alamat ini di laptop yang tersambung ke TV, lalu tekan "Layar penuh". Siapa pun yang punya alamatnya bisa melihat papan ini.'), p.buka && h('small', { style: 'overflow-wrap:anywhere' }, url),
    h('div.baris', null, p.buka && h('a.tbl', { href: url, target: '_blank', rel: 'noopener' }, 'Buka papan'), p.buka && h('button.tbl.polos', { type: 'button', onclick: () => salin(url, 'Alamat papan disalin') }, 'Salin alamat'), tbl(p.buka ? 'Tutup papan' : 'Buka papan pantau', atur({ buka: !p.buka }, p.buka ? 'Papan pantau ditutup' : 'Papan pantau dibuka'), p.buka ? '.polos' : '')),
    p.buka && h('button.tbl.polos.kecil', { type: 'button', onclick: ev => { if (confirm('Buat alamat baru? Layar yang memakai alamat lama akan berhenti.')) sibuk(ev.currentTarget, 'Membuat…', atur({ kode_baru: true }, 'Alamat baru dibuat')); } }, 'Buat alamat baru'));
}
