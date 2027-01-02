const isi = $('#isi'), dlg = $('#dlg');
let saya, data = { pesanan: [], kelas: [] }, tab = 'pesanan', orang = [], halaman = 0, perHal = 10, naik = false;
const alamatWeb = new URL('./', location.href).href; // folder tempat panel ini berada
const saring = { cari: '', kelas: '', status: '', kelola: '', sales: '' };
const petugas = () => punya('admin', 'panitia', 'keuangan', 'sales', 'pengiriman', 'database'); // selain ini juru kamera (hanya tab foto) pembagian daging, dan petugas kandang (hanya tab ceklisnya)
const punya = (...r) => saya.peran.some(x => r.includes(x) || (x === 'superadmin' && r.includes('admin'))); // Super Admin bisa semua yang bisa dilakukan Admin
window.keluar = () => { urutMuat++; if (speakerHidup) matikanSpeaker(); waktuMuat = 0; modeUji = null; Sesi.simpan(''); simpanTab(null); if (dlg.open) dlg.close(); $('#akun').hidden = $('#profil').hidden = true; $('#siapa').textContent = $('#peran').textContent = ''; layarMasuk(); ingatkanFotoLain(true); ingatkanTimbangLain(true); ingatkanTundaLain(true); };
const alatIni = /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent) ? 'HP' : 'Komputer', jejak = ke => { panggil('jejak', { ke, alat: alatIni }).catch(() => {}); }; // untuk log aktivitas
$('#btnKeluar').onclick = () => { jejak('keluar'); keluar(); }; $('#btnPin').onclick = () => dialogPin(); $('#btnPeran').onclick = () => bukaInfoPeran(saya.peran); $('#btnTentang').onclick = bukaTentang; $('#btnLog').onclick = () => { location.href = 'log.html'; };
$('#btnPedoman').onclick = () => { location.href = 'pedoman.html#' + saya.peran.join('-'); }; // terbuka langsung pada peran akun ini

function dialog(judul, ...badan) {
  dlg.replaceChildren(h('div.isi', null, h('div.judul', null, h('h2', null, judul), h('button.tutup', { type: 'button', 'aria-label': 'Tutup', onclick: () => dlg.close() }, '×')), ...badan.filter(Boolean)));
  if (!dlg.open) dlg.showModal(); dlg.scrollTop = 0;
}
function formulir(judul, tombol, kirim, ...badan) {
  const b = h('button.tbl', null, tombol), f = h('form', { style: 'display:grid;gap:14px', onsubmit: ev => { ev.preventDefault(); sibuk(b, 'Menyimpan…', () => kirim(isian(f), f)); } }, ...badan, b);
  dialog(judul, f); return f;
}
async function selesai(teks) { if (dlg.open) dlg.close(); pesan(teks); await muat(); }

function layarMasuk() {
  isi.className = 'sempit'; const b = h('button.tbl', null, 'Masuk');
  const f = h('form.kartu', { onsubmit: ev => { ev.preventDefault(); sibuk(b, 'Memeriksa…', async () => { const d = isian(f); const r = await panggil('masuk', { username: d.username.trim(), pin: d.pin.trim(), alat: alatIni }); Sesi.simpan(r.token); saya = r.profil; tandaPin(r.pin_lemah); try { await mulai(); } catch (e) { if (!(e instanceof ReferenceError && pulihkan())) throw e; } }); } },
    h('h1', null, 'Masuk'), bidang('Username', h('input', { name: 'username', required: true, autocomplete: 'username', autocapitalize: 'none' })),
    bidang('PIN', h('input', { name: 'pin', type: 'password', required: true, autocomplete: 'current-password', autocapitalize: 'none' })),
    h('label.cek', null, h('input', { type: 'checkbox', onchange: ev => { f.elements.pin.type = ev.target.checked ? 'text' : 'password'; } }), 'Tampilkan PIN'), b,
    h('div.bantuMasuk', null, h('p', null, 'Belum punya akun? ', h('a', { href: 'daftar.html' }, 'Buat di sini')), h('p', null, 'Lupa PIN? ', h('button.tautan', { type: 'button', onclick: () => layarLupa(f.elements.username.value.trim()) }, 'Reset di sini'))));
  isi.replaceChildren(f);
}
// Lupa PIN: minta kode ke WhatsApp yang tercatat di akun, lalu buat PIN baru.
function layarLupa(awal = '') {
  const b = h('button.tbl', null, 'Kirim kode'), kembali = () => h('p.bantuMasuk', null, h('button.tautan', { type: 'button', onclick: layarMasuk }, 'Kembali ke halaman masuk'));
  const f = h('form.kartu', { onsubmit: ev => { ev.preventDefault(); sibuk(b, 'Mengirim…', async () => { const d = isian(f), username = d.username.trim().toLowerCase(); await panggil('mintaKodePin', { username, no_wa: d.no_wa }); layarKode(username, d.no_wa.trim()); }); } },
    h('h1', null, 'Lupa PIN'), h('p', null, 'Kode dikirim ke nomor WhatsApp yang tercatat di akun Anda.'), bidang('Username', h('input', { name: 'username', required: true, maxlength: 20, value: awal, autocomplete: 'username', autocapitalize: 'none' })),
    bidang('Nomor WhatsApp', h('input', { name: 'no_wa', type: 'tel', required: true, placeholder: '081234567890', autocomplete: 'tel' })), b, kembali());
  function layarKode(username, no) {
    const s = h('button.tbl', null, 'Simpan PIN baru'), pin = name => h('input', { name, type: 'password', required: true, minlength: 6, maxlength: 40, autocomplete: 'new-password', autocapitalize: 'none' });
    const g = h('form.kartu', { onsubmit: ev => { ev.preventDefault(); sibuk(s, 'Menyimpan…', async () => { const d = isian(g); if (d.pin.trim() !== d.ulang.trim()) throw new Error('PIN dan pengulangannya tidak sama.');
      await panggil('pakaiKodePin', { username, kode: d.kode, baru: d.pin.trim() }); layarMasuk(); isi.querySelector('[name=username]').value = username; pesan('PIN baru tersimpan. Silakan masuk.'); }); } },
      h('h1', null, 'Buat PIN baru'), h('div.info', { role: 'status' }, 'Kode 6 angka dikirim ke ', h('b', null, no), ' hanya bila nomor itu tercatat di akun ', h('b', null, username), '. Kode berlaku 10 menit.'),
      bidang('Kode dari WhatsApp', h('input', { name: 'kode', required: true, inputmode: 'numeric', autocomplete: 'one-time-code', maxlength: 9 })), bidang('PIN baru', pin('pin'), 'Minimal 6 karakter, boleh huruf dan angka. Jangan memakai PIN bank atau ATM.'), bidang('Ulangi PIN baru', pin('ulang')),
      h('label.cek', null, h('input', { type: 'checkbox', onchange: ev => ['pin', 'ulang'].forEach(k => { g.elements[k].type = ev.target.checked ? 'text' : 'password'; }) }), 'Tampilkan PIN'), s,
      h('p', null, h('small', null, 'Kode tidak datang dalam 2 menit? Periksa username dan nomor di atas, atau hubungi Admin untuk memastikan nomor yang tercatat.')), h('p.bantuMasuk', null, h('button.tautan', { type: 'button', onclick: () => layarLupa(username) }, 'Minta kode lagi')), kembali());
    isi.replaceChildren(g); g.elements.kode.focus();
  }
  isi.replaceChildren(f);
}
const tabTersimpan = () => { try { return JSON.parse(sessionStorage.getItem('qurban-tab')); } catch (e) { return null; } };
const simpanTab = x => { try { sessionStorage.setItem('qurban-tab', JSON.stringify(x)); } catch (e) {} };
async function mulai() {
  Sesi.peran(saya.peran);
  $('#akun').hidden = $('#profil').hidden = false; $('#btnLog').hidden = !punya('superadmin', 'log'); $('#siapa').textContent = saya.nama; $('#peran').textContent = saya.peran.map(r => NAMA_PERAN[r] || r).join(' · ');
  // Saringan dan daftar pengguna milik akun sebelumnya tidak dibawa. Sales langsung melihat pesanannya sendiri.
  Object.keys(saring).forEach(k => { saring[k] = ''; }); orang = []; halaman = 0; naik = false; pilihSapi.clear(); bersihkanKirim(); bersihkanSiap(); bersihkanRelawan(); Object.assign(saringSapi, { kelas: '', isi: '' });
  if (punya('sales') && !punya('admin', 'panitia', 'keuangan', 'pengiriman')) saring.sales = saya.username;
  tab = !petugas() ? (punya('jurkam') ? 'foto' : punya('daging') ? 'ceklis' : punya('timbang') ? 'timbang' : punya('pengadaan') ? 'pengadaan' : punya('kandang') ? 'jemput' : punya('antrean') ? 'antre' : punya('informasi') ? 'informasi' : punya('koordinator') ? 'relawan' : punya('perlengkapan') ? 'alat' : 'rekap') : punya('keuangan') && !punya('admin', 'sales') ? 'periksa' : 'pesanan';
  const l = tabTersimpan(); if (l && l.u === saya.username) tab = l.tab; // HP kadang memuat ulang halaman sepulang dari kamera
  antreFoto = []; Object.assign(saringFoto, { tahap: '', cari: '', isi: 'belum', batas: 30 }); [saringDaging, saringJemput].forEach(s => Object.assign(s, { cari: '', isi: 'belum', batas: 30 }));
  isi.className = 'lebar'; isi.replaceChildren(h('p.kosong', null, 'Memuat data…')); await muat(); bukaBungkus(); bukaKupon(); bukaRelawan(); ingatkanPin(); ingatkanUji(); ingatkanFotoLain(); ingatkanTimbangLain(); ingatkanTundaLain(); kirimTimbang(); kirimTunda(); kirimAntrean(); // foto yang tertunda dari pemakaian sebelumnya
}
let urutMuat = 0, waktuMuat = 0;
async function muat() {
  const no = ++urutMuat, baru = await panggil('daftar'), daftar = punya('admin') ? await panggil('daftarPengguna') : [];
  if (no !== urutMuat) return; // sudah ada pemuatan yang lebih baru, atau akun sudah keluar
  data = baru; orang = daftar; waktuMuat = Date.now(); const y = scrollY; gambar(); scrollTo(0, y);
}
// Data dimuat ulang tiap 3 menit dan saat kembali ke halaman ini, kecuali petugas sedang mengisi sesuatu.
let sedangSegar = false;
const sedangIsi = () => dlg.open || !!$('#menuId') || tab === 'info' || tab === 'sertifikat' || tab === 'ujicoba' || /^(INPUT|TEXTAREA)$/.test(document.activeElement.tagName);
async function segarkan(jeda) {
  if (sedangSegar || !waktuMuat || document.hidden || sedangIsi() || Date.now() - waktuMuat < jeda) return;
  const no = urutMuat; sedangSegar = true; // muat() setelah menyimpan selalu didahulukan
  try {
    const baru = await panggil('daftar'); if (no !== urutMuat) return;
    data = baru; waktuMuat = Date.now(); if (!sedangIsi()) { const y = scrollY; gambar(); scrollTo(0, y); }
  } catch (e) { if (e.kode === 'SESI' && no === urutMuat) keluar(); } finally { sedangSegar = false; }
}
setInterval(() => segarkan(180e3), 30e3);
document.addEventListener('visibilitychange', () => segarkan(30e3));

// Tab dibagi dua baris: kelompok di atas, isi kelompok di bawah. Akun dengan sedikit tab cukup satu baris.
const GRUP_TAB = [['Pesanan', ['pesanan', 'tagihan', 'sapi', 'izin', 'koreksi', 'wa', 'informasi', 'iklan']], ['Hewan', ['foto', 'pengadaan', 'hewan', 'kandang', 'jemput', 'kirim', 'antre', 'kalung']], ['Daging', ['tahap', 'timbang', 'siap', 'ceklis', 'bagi', 'kupon', 'labeldaging']], ['Persiapan', ['rekap', 'rundown', 'relawan', 'alat', 'kertas', 'notulen', 'laporan']], ['Keuangan', ['periksa', 'anggaran', 'statistik', 'stok']], ['Pengaturan', ['info', 'sertifikat', 'pengguna', 'ujicoba']], ['Hari H', ['kendali']]];
const tabTerakhir = {}; // tab yang terakhir dibuka di tiap kelompok
function susunTab(t, tunggu) {
  const buka = k => () => { tab = k; gambar(); }, tombol = ([k, n]) => h('button', { id: { foto: 'tabFoto', timbang: 'tabTimbang' }[k], role: 'tab', 'aria-selected': String(k === tab), onclick: buka(k) }, n), baris = l => h('div.tabs', { role: 'tablist' }, l.map(tombol));
  if (t.length <= 7) return baris(t);
  const grup = GRUP_TAB.map(([nama, isiG]) => [nama, isiG.map(k => t.find(x => x[0] === k)).filter(Boolean)]).filter(g => g[1].length), kini = grup.find(g => g[1].some(x => x[0] === tab)) || grup[0]; tabTerakhir[kini[0]] = tab;
  return h('nav.duaTab', { 'aria-label': 'Menu panel' }, h('div.grupTab', null, grup.map(g => { const jml = g[1].reduce((j, [k]) => j + (tunggu[k] || 0), 0), ke = (g[1].find(x => x[0] === tabTerakhir[g[0]]) || g[1][0])[0];
    return h('button', { 'aria-pressed': String(g === kini), onclick: buka(ke) }, g[1].length === 1 ? g[1][0][1] : [g[0], jml > 0 && h('i', { 'aria-label': jml + ' menunggu' }, jml)]); })), kini[1].length > 1 && baris(kini[1]));
}
function gambar() {
  const antre = data.pesanan.flatMap(p => p.pembayaran).filter(b => b.status === 'menunggu').length;
  const izin = data.pesanan.filter(mintaTunggu).length, usul = koreksiTunggu().length;
  const t = [petugas() && ['pesanan', 'Pesanan'], punya('admin', 'panitia', 'keuangan', 'sales') && ['tagihan', 'Belum lunas'], punya('admin', 'panitia', 'sales', 'pengiriman', 'jurkam') && ['foto', namaTabFoto()], punya('admin', 'panitia', 'daging') && ['ceklis', 'Ceklis daging'], punya('admin', 'panitia', 'daging', 'sales') && ['siap', 'Daging siap'], punya('admin', 'panitia', 'daging') && ['bagi', 'Distribusi daging'], punya('admin', 'panitia', 'daging') && ['labeldaging', 'Label daging'], data.kupon_tahap && ['tahap', 'Tahapan hewan'], data.kupon_tahap && ['kupon', 'Kupon daging'], data.timbang && ['timbang', namaTabTimbang()], punya('admin', 'panitia', 'sales', 'kandang') && ['jemput', 'Ambil di kandang'], punya('admin', 'panitia', 'pengiriman', 'sales') && ['kirim', 'Pengiriman'], punya('admin', 'panitia', 'pengadaan') && ['pengadaan', 'Pengadaan hewan'], punya('admin', 'panitia', 'kandang') && ['hewan', 'Data hewan'], punya('admin', 'panitia', 'kandang') && ['kandang', 'Area kandang'], punya('admin', 'panitia', 'antrean') && ['antre', 'Antrian sembelih'], punya('admin', 'panitia', 'sales') && ['sapi', 'Sapi patungan'], punya('admin', 'informasi') && ['informasi', 'Pusat informasi'], punya('admin', 'panitia', 'pengawas') && ['rekap', 'Rekap persiapan'], punya('admin', 'panitia', 'koordinator') && ['relawan', hanyaKoor() ? 'Tim saya' : 'Relawan'], ['iklan', 'Iklan Qurban'], ['rundown', 'Rundown'], punya('admin', 'panitia') && ['kendali', 'Kendali hari H'], punya('admin', 'panitia', 'perlengkapan', 'koordinator') && ['alat', 'Perlengkapan'], punya('admin', 'panitia', 'pengawas') && ['notulen', bacaRap() ? 'Evaluasi rapat' : 'Notulen rapat'], data.laporan && ['laporan', 'Laporan akhir'], punya('admin', 'panitia') && ['kertas', 'Kertas nama'], punya('admin', 'panitia') && ['kalung', 'Label kalung'], punya('admin', 'panitia') && ['izin', 'Persetujuan' + (izin ? ' (' + izin + ')' : '')], punya('admin', 'panitia', 'sales') && ['koreksi', 'Koreksi data' + (usul ? ' (' + usul + ')' : '')], 'wa_gagal' in data && ['wa', 'Status WA' + (data.wa_gagal ? ' (' + data.wa_gagal + ')' : '')], punya('superadmin', 'keuangan') && ['periksa', 'Periksa pembayaran' + (antre ? ' (' + antre + ')' : '')], punya('admin', 'panitia', 'keuangan', 'sales') && ['statistik', 'Statistik'], punya('superadmin', 'keuangan') && ['anggaran', 'Anggaran'], punya('admin', 'panitia') && ['stok', 'Harga dan stok'], punya('admin') && ['info', 'Informasi'], punya('superadmin') && ['sertifikat', 'Sertifikat'], punya('admin') && ['pengguna', 'Pengguna' + (data.pendaftar ? ' (' + data.pendaftar + ')' : '')], punya('superadmin') && ['ujicoba', 'Mode ujicoba']].filter(Boolean);
  tabKini = t; if (!t.some(([k]) => k === tab)) tab = t[0][0]; simpanTab({ u: saya.username, tab }); // perannya mungkin baru diubah
  isi.replaceChildren(h('div.judulHal', null, h('div', null, h('h1', null, 'Qurban Al-Hanif ' + saya.tahun), h('div.baris', null, h('b', null, 'Yayasan Al-Hanif Cilegon'), data.form && data.form.dibuka && data.form.tutup && lencanaTutup(data.form.tutup))),
    !['info', 'sertifikat', 'ujicoba'].includes(tab) && h('div.baris', null, h('small', null, 'Data pukul ' + new Date(waktuMuat).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }).replace('.', ':')), h('button.tbl.polos.kecil', { onclick: ev => sibuk(ev.target, 'Memuat…', muat) }, 'Perbarui'))), susunTab(t, { izin, koreksi: usul, wa: data.wa_gagal || 0, periksa: antre }), ['kandang', 'jemput'].includes(tab) && infoCekKandang() || '',
    ...{ pesanan: tabPesanan, tagihan: tabTagihan, foto: tabFoto, ceklis: tabCeklis, jemput: tabJemput, kirim: tabKirim, hewan: tabHewan, kandang: tabKandang, pengadaan: tabPengadaan, antre: tabAntre, siap: tabSiap, bagi: tabBagi, labeldaging: tabLabelDaging, tahap: tabTahap, kupon: tabKupon, timbang: tabTimbang, sapi: tabSapi, informasi: tabInformasi, iklan: tabIklan, rekap: tabRekap, relawan: tabRelawan, rundown: tabRundown, kendali: tabKendali, alat: tabPerlengkapan, notulen: tabNotulen, laporan: tabLaporan, kertas: tabKertas, kalung: tabKalung, periksa: tabPeriksa, izin: tabIzin, koreksi: tabKoreksi, wa: tabWa, statistik: tabStatistik, anggaran: tabAnggaran, stok: tabStok, info: tabInfo, sertifikat: tabSertifikat, pengguna: tabPengguna, ujicoba: tabUjicoba }[tab]());
}
const tabel = (kepala, baris, kosong) => baris.length ? h('div.bingkai.tumpuk', null, h('table', null, h('thead', null, h('tr', null, kepala.map(k => h('th' + (k[0] === '#' ? '.angka' : ''), null, k.replace('#', ''))))), h('tbody', null, baris))) : h('div.kartu.kosong', null, kosong);
const tanda = p => p.status === 'batal' ? h('span.tanda.BATAL', null, 'BATAL') : h('span.tanda.' + p.status_bayar, null, p.status_bayar);
const CEK = { menunggu: 'Menunggu cek mutasi', terverifikasi: 'Sudah dicek', ditolak: 'Ditolak' };

// Yang boleh dilakukan pada satu pesanan; dipakai menu ID dan jendela detail supaya selalu sama.
// Pesanan LUNAS terkunci: tidak bisa dibayar lagi, dan hanya admin atau panitia yang bisa mengubah atau membatalkannya.
function izinPesanan(p) {
  const aktif = p.status !== 'batal', lunas = p.status_bayar === 'LUNAS', kelola = punya('admin', 'panitia'), pegang = p.boleh_ubah || punya('keuangan');
  return { aktif, kirimWa: aktif && pegang, bayar: aktif && pegang && !lunas, ubah: aktif && p.boleh_ubah && (!lunas || kelola), lapor: aktif && punya('admin', 'panitia', 'keuangan', 'sales', 'pengiriman') && (!p.boleh_ubah || (lunas && !kelola)), kunci: aktif && lunas };
}
// Server menyamarkan nomor HP (hp_samar) bagi akun selain sales pemilik pesanan, Super Admin, dan pengiriman. Nomor tersamar tidak bisa dipakai untuk chat.
const bisaWa = p => !!p.no_hp && !p.hp_samar, samarHp = n => n.slice(0, 5) + '•••••' + n.slice(-3);
const waPesanan = (p, isi) => 'https://wa.me/' + (p.no_hp_notifikasi || p.no_hp) + (isi ? '?text=' + encodeURIComponent(isiBuktiPesan(p)) : '');
// Menu di bawah nomor ID, seperti aplikasi 1447H.
function tutupMenu() { const m = $('#menuId'); if (m) m.tutup(); }
function menuPesanan(p, tombol) {
  const lama = $('#menuId'), sama = lama && lama.pemilik === tombol; tutupMenu(); if (sama) return;
  const z = izinPesanan(p), pilih = f => () => { m.tutup(); f(p); };
  const butir = (kelas, teks, f) => h('button.' + kelas, { role: 'menuitem', onclick: pilih(f) }, teks);
  const m = h('div', { id: 'menuId', role: 'menu', 'aria-label': 'Pesanan ID#' + p.id }, butir('biru', '📋 Detail', detail),
    bisaWa(p) && h('a.hijau', { role: 'menuitem', href: waPesanan(p, z.kirimWa), target: '_blank', rel: 'noopener', onclick: () => m.tutup() }, z.kirimWa ? 'Kirim WA' : 'Chat WA'),
    z.ubah && butir('biru', 'Edit data', formPesanan), z.lapor && butir('biru', 'Laporkan koreksi', formKoreksi),
    data.sertifikat && z.kunci && p.link && bisaWa(p) && h('a.hijau', { role: 'menuitem', href: 'https://wa.me/' + (p.no_hp_notifikasi || p.no_hp) + '?text=' + encodeURIComponent(pesanSertifikat(p)), target: '_blank', rel: 'noopener', onclick: () => m.tutup() }, 'Kirim sertifikat'),
    z.bayar && butir('jingga', 'Bayar', formBayar), z.ubah && butir('merah', 'Batalkan', formBatal),
    (z.kunci || !z.aktif) && h('small', null, !z.aktif ? 'Dibatalkan' : z.ubah ? 'Sudah lunas' : 'Terkunci (lunas)'));
  const luar = ev => { if (!m.contains(ev.target) && !tombol.contains(ev.target)) m.tutup(); };
  const gulir = () => m.tutup();
  const tuts = ev => {
    if (ev.key === 'Escape') { m.tutup(); tombol.focus(); return; }
    if (ev.key === 'Tab') return m.tutup();
    if (ev.key !== 'ArrowDown' && ev.key !== 'ArrowUp') return;
    ev.preventDefault(); const l = [...m.querySelectorAll('button,a')], i = l.indexOf(document.activeElement); l[(i + (ev.key === 'ArrowDown' ? 1 : l.length - 1)) % l.length].focus();
  };
  m.pemilik = tombol;
  m.tutup = () => { m.remove(); tombol.setAttribute('aria-expanded', 'false'); tombol.closest('tr').classList.remove('dipilih'); removeEventListener('pointerdown', luar, true); removeEventListener('scroll', gulir, true); removeEventListener('resize', gulir); removeEventListener('keydown', tuts, true); };
  document.body.append(m); tombol.setAttribute('aria-expanded', 'true'); tombol.closest('tr').classList.add('dipilih');
  const r = tombol.getBoundingClientRect(), t = m.offsetHeight; // muncul ke atas bila di bawah tidak cukup tempat
  m.style.left = Math.max(8, Math.min(r.left, innerWidth - m.offsetWidth - 8)) + 'px';
  m.style.top = (r.bottom + t + 12 > innerHeight && r.top - t - 6 > 0 ? r.top - t - 6 : r.bottom + 6) + 'px';
  m.querySelector('button').focus({ preventScroll: true });
  addEventListener('pointerdown', luar, true); addEventListener('scroll', gulir, true); addEventListener('resize', gulir); addEventListener('keydown', tuts, true);
}
// Satu baris tabel pesanan. Mengeklik baris membuka detailnya, kecuali yang diklik tautan atau teks sedang disorot.
function barisPesanan(p) {
  const maps = p.pengelolaan === 'kirim' && urlAman(p.link_maps), bukti = p.pembayaran.filter(b => b.ada_bukti && b.status !== 'ditolak'), aktif = p.status !== 'batal';
  const lihat = ev => bukti.length > 1 ? detail(p) : sibuk(ev.target, 'Membuka…', () => bukaBukti(bukti[0], () => dlg.close(), 'Tutup'));
  return h('tr' + (aktif ? '' : '.dibatalkan'), { onclick: ev => { if (!ev.target.closest('a,button') && !String(getSelection())) detail(p); } },
    h('td', null, h('button.idp', { 'aria-label': 'Menu pesanan ID#' + p.id, 'aria-haspopup': 'menu', 'aria-expanded': 'false', onclick: ev => menuPesanan(p, ev.currentTarget) }, p.id)), h('td.wkt', null, tgl(p.waktu, 1)), h('td', null, p.nama_sales),
    h('td.nm', null, h('b', null, p.sebutan + ' ' + p.nama_pequrban), p.pemesan && h('small', null, 'Pemesan: ' + sebutPemesan(p)), bisaWa(p) ? h('a', { href: 'https://wa.me/' + p.no_hp, target: '_blank', rel: 'noopener', title: 'Chat WhatsApp' }, p.no_hp) : h('small', null, p.no_hp)),
    h('td', null, h('b', null, p.kelas), h('small', null, p.jumlah)),
    h('td.sts', null, tanda(p), aktif && p.sisa > 0 && p.status_bayar !== 'DIPESAN' && h('small', null, 'Sisa ' + rp(p.sisa)), bukti.length > 0 && h('button.tautan', { onclick: lihat }, '🔗 Bukti')),
    h('td.kll', null, KELOLA[p.pengelolaan]),
    h('td.almt', null, p.pengelolaan === 'kirim' ? [h('span', null, '📍 ' + (p.alamat_kirim || '-')), maps && h('a', { href: maps, target: '_blank', rel: 'noopener noreferrer' }, '🔗 Buka Maps')] : p.request_daging ? h('span.dg', null, '🥩 ' + p.request_daging) : '-'),
    h('td.ket', null, p.catatan || '-'));
}
function tabPesanan() {
  const wadah = h('div', { style: 'display:grid;gap:12px' });
  const ubah = k => ev => { saring[k] = ev.target.value; halaman = 0; isiTabel(); };
  const namaSales = [...new Map(data.pesanan.map(p => [p.sales, p.nama_sales]))].filter(([u]) => !punya('sales') || u !== saya.username);
  function isiTabel() {
    const idSaja = /^\s*(id\s*)?#/i.test(saring.cari), c = saring.cari.trim().toLowerCase().replace(/^(id)?\s*#\s*/, ''), hp = c.replace(/[\s-]/g, '').replace(/^(\+62|0)(?=8)/, '62'); // ID#001 dan 0812-… juga dikenali
    const l = data.pesanan.filter(p => (!c || p.id === c || Number(p.id) === Number(c) || !idSaja && (namaCari(p) + ' ' + p.no_hp + ' ' + p.grup).toLowerCase().includes(c) || (/^628\d+$/.test(hp) && ((p.no_hp + ' ' + p.no_hp_notifikasi).includes(hp) || p.hp_samar && hp.length > 9 && [p.no_hp, p.no_hp_notifikasi].includes(samarHp(hp))))) && (!saring.kelas || p.kelas === saring.kelas) && (!saring.kelola || p.pengelolaan === saring.kelola) && (!saring.sales || p.sales === saring.sales) &&
      (!saring.status || (p.status === 'batal' ? 'BATAL' : p.status_bayar) === saring.status)); pesananTampil = l.slice(); if (!naik) l.reverse();
    const hal = Math.min(halaman, Math.max(0, Math.ceil(l.length / perHal) - 1)), awal = hal * perHal, batal = l.filter(p => p.status === 'batal').length; halaman = hal;
    const pindah = n => () => { halaman = hal + n; isiTabel(); wadah.scrollIntoView({ block: 'start' }); };
    if (!l.length) return wadah.replaceChildren(h('div.kartu.kosong', null, data.pesanan.length ? 'Tidak ada pesanan yang cocok dengan pencarian ini.' : 'Belum ada pesanan. ' + (!bolehPesan ? 'Pesanan akan muncul di sini setelah masuk lewat link form atau dicatat petugas sales.' : link ? 'Bagikan link form Anda, atau tekan Pesanan baru.' : 'Tekan Pesanan baru untuk mencatat.')));
    wadah.replaceChildren(h('div.bingkai.daftar', null, h('div.gulir', null, h('table', null,
      h('thead', null, h('tr', null, h('th', { 'aria-sort': naik ? 'ascending' : 'descending' }, h('button.urut', { title: 'Balik urutan', onclick: () => { naik = !naik; halaman = 0; isiTabel(); } }, 'ID ' + (naik ? '▲' : '▼'))), ['Waktu', 'Sales', 'Nama pequrban', 'Jenis HQ', 'Status', 'Kelola', 'Alamat/Request', 'Keterangan'].map(k => h('th', null, k)))),
      h('tbody', null, l.slice(awal, awal + perHal).map(barisPesanan)))),
      h('div.kaki', null, h('b', null, 'Menampilkan ' + (awal + 1) + '-' + Math.min(awal + perHal, l.length) + ' dari ' + l.length + (batal ? ' (' + batal + ' batal)' : '')),
        l.length > perHal && h('div.baris', null, h('button.tbl.polos.kecil', { disabled: !hal, onclick: pindah(-1) }, 'Sebelumnya'), h('button.tbl.polos.kecil', { disabled: awal + perHal >= l.length, onclick: pindah(1) }, 'Berikutnya')))));
  }
  const bolehPesan = punya('admin', 'panitia', 'sales'), link = saya.kode_sales && bolehPesan ? alamatWeb + '?s=' + saya.kode_sales : '';
  isiTabel();
  const urlSalah = punya('admin') && (saya.url_web || '').replace(/\/*$/, '/') !== alamatWeb;
  return [urlSalah && h('div.info', null, 'Link bukti pesanan belum benar. Di Google Sheet, tab Pengaturan, isi url_web dengan ' + alamatWeb + ' lalu muat ulang halaman ini.'),
    link && h('div.kartu', null, h('div.baris', { style: 'justify-content:space-between' }, h('div', { style: 'min-width:0' }, h('b', null, 'Link form untuk pequrban Anda'), h('div', { style: 'overflow-wrap:anywhere' }, link)), h('button.tbl.polos.kecil', { onclick: () => salin(link) }, 'Salin link'))),
    h('div.kartu.saring', null, h('input', { type: 'search', placeholder: 'Cari ID, nama, atau HP', 'aria-label': 'Cari pesanan', value: saring.cari, oninput: ubah('cari') }),
      pilihan('', [['', 'Semua hewan'], ...data.kelas.map(k => k.kelas)], saring.kelas, { 'aria-label': 'Hewan', onchange: ubah('kelas') }),
      pilihan('', [['', 'Semua status'], 'DIPESAN', 'DIBAYAR', 'DICICIL', 'LUNAS', 'BATAL'], saring.status, { 'aria-label': 'Status', onchange: ubah('status') }),
      pilihan('', [['', 'Semua kelola'], ...Object.entries(KELOLA)], saring.kelola, { 'aria-label': 'Pengelolaan', onchange: ubah('kelola') }),
      pilihan('', [['', 'Semua sales'], ...(punya('sales') ? [[saya.username, 'Pesanan saya']] : []), ...namaSales], saring.sales, { 'aria-label': 'Sales', onchange: ubah('sales') }),
      pilihan('', [10, 25, 50, 100].map(n => [n, n + ' baris']), perHal, { 'aria-label': 'Jumlah baris', onchange: ev => { perHal = Number(ev.target.value); halaman = 0; isiTabel(); } }),
      bolehPesan && h('div.duaTombol', null, h('button.tbl', { onclick: () => formPesanan() }, 'Pesanan baru'), h('button.tbl.polos', { onclick: () => formPasteWA() }, 'Tempel dari WA'), h('button.tbl.polos', { onclick: formulirWA }, 'Formulir WA')), tombolEkspor()), wadah].filter(Boolean);
}
async function salin(t, teks) { if (/ID#/.test(t)) t = tandaiUji(t); try { await navigator.clipboard.writeText(t); pesan(teks || 'Link disalin'); } catch (e) { prompt('Salin ini:', t); } }

const hpLokal = n => String(n || '').replace(/^62/, '0');
const tglRingkas = s => new Date(s).toLocaleString('en-GB', { day: '2-digit', month: '2-digit', year: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Asia/Jakarta' }).replace(',', ''); // 24/05/27 07:52
// Nomor yang ujungnya mengeja nama di tombol telepon ditulis seperti 081297-ZAWAWI[929294].
function nomorCantik(n, nama) {
  const no = hpLokal(n), tombol = 'ABC2DEF3GHI4JKL5MNO6PQRS7TUV8WXYZ9', angka = k => k.replace(/./g, c => tombol.slice(tombol.indexOf(c)).match(/\d/)[0]);
  const kata = nama.toUpperCase().split(/[^A-Z]+/).find(k => k.length >= 4 && no.endsWith(angka(k)));
  return kata ? no.slice(0, -kata.length) + '-' + kata + '[' + angka(kata) + ']' : no;
}
// Isi pesan WhatsApp "Bukti Pesan". Baris yang datanya kosong tidak ditampilkan.
function isiBuktiPesan(p) {
  const garis = '━━━━━━━━━━━━━━', baris = (label, nilai) => nilai ? label + ': ' + nilai : null;
  const bayar = p.pembayaran.filter(b => b.status !== 'ditolak').map(b => 'Bayar: ' + rp(b.nominal) + (b.bank ? ' via ' + b.bank : '') + ', ' + tglRingkas(b.tgl_transfer || b.waktu_unggah) + (b.status === 'menunggu' ? ' (menunggu dicek)' : ''));
  return ['*Bukti Pesan Qurban ' + saya.tahun + '*', '*Nomor ID: ' + p.id + '*', 'Tgl pesan: ' + tglRingkas(p.waktu), garis,
    baris('Pemesan', sebutPemesan(p)), 'Pequrban: *' + p.sebutan + ' ' + p.nama_pequrban + '*', 'Hewan: *' + p.kelas + '*, ' + p.jumlah, 'Harga: ' + rp(p.tagihan) + (p.ongkir ? ' (termasuk ongkir ' + rp(p.ongkir) + ')' : ''),
    baris('Kelola', KELOLA[p.pengelolaan]), baris('Req daging', p.request_daging),
    ...(p.pengelolaan === 'kirim' ? [baris('Penerima', p.kirim && p.kirim.tujuan && [p.kirim.tujuan.nama, hpLokal(p.kirim.tujuan.no_hp)].filter(Boolean).join(', ')), baris('Kirim ke', p.alamat_kirim), baris('Waktu kirim', p.tgl_kirim), baris('Keterangan', p.catatan)] : []), 'Status: *' + p.status_bayar + '*', ...bayar, p.sisa > 0 ? 'Sisa: *' + rp(p.sisa) + '*' : null, p.sisa > 0 && batasBayar(p) ? 'Batas bayar: *' + tgl(batasBayar(p), 1) + '*' : null, garis,
    // Rekening hanya ditampilkan bila masih ada yang perlu ditransfer; bukti yang sedang dicek sudah diperhitungkan.
    p.sisa - p.menunggu > 0 && saya.info_rekening ? 'Pembayaran ke:\n' + saya.info_rekening + '\n' : null,
    p.link ? p.selesai ? 'Perkembangan pesanan ada di sini:\n' + p.link + '\n' : '*Informasi penting* (larangan potong kuku, ' + (p.pengelolaan === 'kirim' ? 'jadwal kirim' : p.pengelolaan === 'ambil' ? 'nomor ID' : 'lokasi') + ', grup info) dan perkembangan pesanan ada di sini:\n' + p.link + '\n' : null,
    '_Jazaakumullaahu khairan._', '', '*Sales: ' + p.nama_sales + '*', ...p.wa_sales.map(n => 'WA: ' + nomorCantik(n, p.nama_sales))].filter(x => x !== null).join('\n') + ajakBalas('pesanan');
}
function detail(p) {
  const aktif = p.status !== 'batal', z = izinPesanan(p);
  const maps = urlAman(p.link_maps), kirim = p.pengelolaan === 'kirim';
  dialog('Pesanan ID#' + p.id, h('div.baris', null, tanda(p), p.id_hewan && h('span.tanda', null, 'Hewan ' + p.id_hewan), p.waktu_label && h('span.tanda.kalung', null, 'Sudah dikalungi'), z.kunci && h('small', null, z.ubah ? 'Sudah lunas' : 'Terkunci karena sudah lunas. Bila ada data yang salah, laporkan koreksi.')),
    p.permintaan && ['menunggu', 'ditolak'].includes(p.permintaan.status) && h('div.info' + (p.permintaan.status === 'ditolak' ? '.salah' : ''), null, p.permintaan.status === 'menunggu' ? 'Penggantian ke ' + p.permintaan.kelas + ' menunggu persetujuan panitia.' : 'Penggantian ke ' + p.permintaan.kelas + ' ditolak: ' + p.permintaan.alasan_tolak),
    aktif && p.masalah && p.masalah.kondisi !== 'sembuh' && h('div.info.salah', null, 'Hewan ini dilaporkan ' + KONDISI_HEWAN[p.masalah.kondisi].toLowerCase() + '. ' + PENGGANTI_HEWAN[p.masalah.pengganti] + '.'),
    aktif && p.koreksi.map(k => h('div.info', null, 'Usulan koreksi ' + KOREKSI[k.kolom].toLowerCase() + ' dari ' + k.dilaporkan_oleh + ': ' + k.nilai_baru + (z.ubah ? '' : ' (menunggu persetujuan)'), z.ubah && h('div', { style: 'margin-top:8px' }, h('button.tbl.kecil', { onclick: () => putuskanKoreksi(p, k) }, 'Putuskan')))),
    h('dl.rinci', null, [['Pequrban', p.sebutan + ' ' + p.nama_pequrban], ['Panggilan', p.nama_pendek], ['Pemesan', sebutPemesan(p)], ['WhatsApp', p.no_hp], ['WhatsApp notifikasi', p.no_hp_notifikasi], ['Hewan', p.kelas + ', ' + p.jumlah], ['Pengelolaan', KELOLA[p.pengelolaan]], aktif && p.area > 0 && ['Letak hewan', teksArea(p)], ['Alamat singkat', p.alamat_singkat], kirim && p.kirim && p.kirim.tujuan && ['Penerima di lokasi', [p.kirim.tujuan.nama, p.kirim.tujuan.no_hp].filter(Boolean).join(', ')], kirim && ['Alamat kirim', p.alamat_kirim], ['Peta', kirim && maps && h('a', { href: maps, target: '_blank', rel: 'noopener noreferrer' }, 'Buka peta')], kirim && ['Waktu kirim', p.tgl_kirim], kirim && p.kirim && ['Pengiriman', teksKirim(p.kirim)], ['Permintaan daging', p.request_daging], p.diambil && ['Daging diambil', tgl(p.diambil.waktu, 1) + ', diserahkan ' + p.diambil.oleh], p.hewan_diambil && ['Hewan diambil', tgl(p.hewan_diambil.waktu, 1) + ', diserahkan ' + p.hewan_diambil.oleh], /^sapi/i.test(p.kelas) && ['Digabung dengan', p.grup], ['Catatan', p.catatan], ['Sales', p.nama_sales], ['Dipesan', tgl(p.waktu, 1)], ['Harga', rp(p.harga)], p.ongkir && ['Ongkir', rp(p.ongkir)], ['Sudah diterima', rp(p.terbayar)], ['Sisa', rp(p.sisa)]].filter(x => x && x[1]).map(([a, b]) => [h('dt', null, a), h('dd', null, b)])),
    aktif && p.kirim && p.kirim.status !== 'terkirim' && infoGagal(p), aktif && p.sisa > 0 && batasBayar(p) && h('div.info' + (sudahLewat(batasBayar(p)) ? '.salah' : ''), null, 'Batas pembayaran: ' + teksBatas(batasBayar(p)) + '.'),
    p.pembayaran.length && h('div', { style: 'display:grid;gap:10px' }, h('h2', null, 'Pembayaran'), p.pembayaran.map(b => h('div.baris', { style: 'justify-content:space-between' }, h('span', null, rp(b.nominal) + ' · ' + tgl(b.tgl_transfer || b.waktu_unggah, 1) + (b.bank ? ' · ' + b.bank : ''), b.alasan_tolak && h('small', { style: 'display:block' }, 'Ditolak: ' + b.alasan_tolak)), h('span.baris', null, h('span.tanda.' + b.status, null, CEK[b.status]), b.ada_bukti && h('button.tbl.polos.kecil', { onclick: ev => sibuk(ev.target, 'Membuka…', () => bukaBukti(b, () => detail(p))) }, 'Bukti'), aktif && b.status === 'terverifikasi' && h('button.tbl.polos.kecil', { onclick: ev => sibuk(ev.target, 'Menyiapkan…', () => lihatKwitansi({ no: b.id_bayar, tahun: saya.tahun, id: p.id, pequrban: p.sebutan + ' ' + p.nama_pequrban, pemesan: sebutPemesan(p), hewan: p.kelas + ' ' + p.jumlah, nominal: b.nominal, tgl: tgl(b.tgl_transfer || b.waktu_unggah, 1).replace(' 00:00', ''), bank: b.bank, tagihan: p.tagihan, terbayar: p.terbayar, sisa: p.sisa }, () => detail(p))) }, 'Kwitansi'), punya('superadmin') && b.status !== 'menunggu' && h('button.tbl.polos.kecil', { onclick: () => formPeriksaUlang(p, b) }, 'Periksa ulang'))))),
    h('div.baris', null,
      z.bayar && h('button.tbl', { onclick: () => formBayar(p) }, 'Unggah bukti bayar'),
      z.kirimWa && bisaWa(p) && h('a.tbl.polos', { href: waPesanan(p, true), target: '_blank', rel: 'noopener' }, 'Kirim bukti pesan'),
      bisaWa(p) && h('a.tbl.polos', { href: waPesanan(p), target: '_blank', rel: 'noopener' }, 'Chat WA'),
      z.lapor && h('button.tbl.polos', { onclick: () => formKoreksi(p) }, 'Laporkan koreksi'),
      p.link && h('button.tbl.polos', { onclick: () => salin(p.link) }, 'Salin link pequrban'),
      z.ubah && h('button.tbl.polos', { onclick: () => formPesanan(p) }, 'Ubah data'), z.ubah && !mintaTunggu(p) && h('button.tbl.polos', { onclick: () => formJenis(p) }, 'Ganti jenis hewan'),
      aktif && punya('admin', 'panitia') && h('button.tbl.polos', { onclick: ev => sibuk(ev.target, 'Menyimpan…', async () => { await panggil('tandaiLabel', { id: p.id, label: !p.waktu_label }); await selesai(p.waktu_label ? 'Tanda kalung dilepas' : 'Ditandai sudah dikalungi'); }) }, p.waktu_label ? 'Lepas tanda kalung' : 'Tandai sudah dikalungi'), z.ubah && h('button.tbl.bahaya', { onclick: () => formBatal(p) }, 'Batalkan pesanan')));
}
async function ambilBukti(b) {
  const f = await panggil('lihatBukti', { id_bayar: b.id_bayar });
  const url = URL.createObjectURL(new Blob([Uint8Array.from(atob(f.base64), c => c.charCodeAt(0))], { type: f.mime }));
  return f.mime === 'application/pdf' ? h('a.tbl.polos', { href: url, target: '_blank' }, 'Buka PDF') : h('img.bukti', { src: url, alt: 'Bukti transfer ' + rp(b.nominal) });
}
async function bukaBukti(b, kembali, teks) { const el = await ambilBukti(b); dialog('Bukti transfer ' + rp(b.nominal), el, h('button.tbl.polos', { onclick: kembali }, teks || 'Kembali')); }

const opsiHewan = (nilai) => [['', 'Pilih'], ...data.kelas.filter(k => k.aktif).map(k => { const n = k.slot_per_ekor > 1 ? k.sisa_slot + ' bagian' : k.sisa_ekor; return [k.kelas, k.kelas + ' (sisa ' + n + ')', !k.sisa_slot && k.kelas !== nilai]; })];
function pilihHewan(kelas, jumlah, sendiri) {
  const jml = h('div'), sel = pilihan('kelas', opsiHewan(kelas), kelas, { required: true });
  const atur = () => { const k = data.kelas.find(x => x.kelas === sel.value); jml.replaceChildren(k && k.slot_per_ekor > 1 ? bidang('Jumlah', pilihan('jumlah', [['slot', 'Patungan 1/7 - ' + rp(k.harga_per_slot)], ['utuh', '1 ekor utuh - ' + rp(k.harga_utuh), !k.sisa_ekor && !(sendiri && k.kelas === kelas)]], jumlah || 'slot')) : k ? bidang('Harga', h('input', { value: rp(k.harga_utuh), disabled: true })) : ''); };
  sel.onchange = atur; atur(); return h('div.dua', null, bidang('Jenis hewan', sel), jml);
}
function formPesanan(p, tempel) {
  const kunci = !!p && !!(p.id_hewan || p.waktu_label) && !punya('admin', 'panitia'), v = p || (tempel ? tempel.isi : {}), ref = acak(), tujuan = (p && p.kirim && p.kirim.tujuan) || {}, tutupDaging = !!p && tutupUntukSaya('daging');
  const alamat = h('div', { style: 'display:grid;gap:14px' }, bidang('Alamat kirim', h('textarea', { name: 'alamat_kirim', maxlength: 400 }, v.alamat_kirim)), h('div.dua', null, bidang('Link Google Maps', h('input', { name: 'link_maps', value: v.link_maps || '' })), bidang('Waktu kirim', pilihan('tgl_kirim', ['H-1', 'H-2'], v.tgl_kirim || 'H-1', { disabled: kunci }))), h('div.dua', null, bidang('Penerima di lokasi', h('input', { name: 'tujuan_nama', maxlength: 80, value: tujuan.nama || v.tujuan_nama || '' }), 'Isi bila bukan pequrban sendiri.'), bidang('HP penerima', h('input', { name: 'tujuan_hp', type: 'tel', value: tujuan.no_hp || v.tujuan_hp || '' }))));
  const kelola = pilihan('pengelolaan', [['', 'Pilih'], ...Object.entries(KELOLA)], v.pengelolaan, { required: true, disabled: kunci });
  const saran = h('datalist', { id: 'saranDaging' });
  const atur = () => {
    const f = dlg.querySelector('form').elements, k = data.kelas.find(x => x.kelas === (p ? p.kelas : f.kelas.value)), sapi = !!k && k.slot_per_ekor > 1;
    const opsi = bolehKelola(sapi, p ? !p.utuh : sapi && f.jumlah.value === 'slot'), tanda = opsi.map(o => o[0]).join(), lama = kelola.value;
    if (kelola.dataset.o !== tanda) { kelola.replaceChildren(...pilihan('', [['', 'Pilih'], ...opsi], opsi.some(o => o[0] === lama) ? lama : '').children); kelola.value = opsi.some(o => o[0] === lama) ? lama : ''; kelola.dataset.o = tanda; }
    saran.replaceChildren(...(k ? k.daging.pilihan : []).map(x => h('option', { value: x })));
    daging.hidden = ketDaging.hidden = !dikelola(kelola.value); gabung.hidden = daging.hidden || !sapi; notif.style.gridColumn = gabung.hidden ? '1 / -1' : '';
    alamat.hidden = kelola.value !== 'kirim'; alamat.querySelector('textarea').required = !alamat.hidden;
    ongkir.hidden = alamat.hidden; f.ongkir.disabled = kunci || ongkir.hidden; kotakKelola.style.gridColumn = ongkir.hidden ? '1 / -1' : '';
    hapusOngkir.hidden = !p || kunci || !v.ongkir || !kelola.value || !ongkir.hidden; gambarJatah();
  };
  const inp = (n, atr) => h('input', Object.assign({ name: n, value: v[n] || '', disabled: kunci }, atr));
  // Hanya berlaku bila hewan disembelih di Al-Hanif; server mengosongkannya untuk hewan yang dikirim hidup atau diambil sendiri.
  const daging = bidang('Permintaan daging', inp('request_daging', { oninput: () => gambarJatah(), disabled: tutupDaging, maxlength: 200, list: 'saranDaging', placeholder: 'Pilih atau ketik' }), tutupDaging ? 'Batas perubahannya sudah lewat. Hubungi Admin atau panitia.' : '');
  const ketDaging = h('div', { role: 'status', style: 'display:grid;gap:8px' }), gambarJatah = () => {
    const f = dlg.querySelector('form').elements, k = data.kelas.find(x => x.kelas === (p ? p.kelas : f.kelas.value));
    ketDaging.replaceChildren(...(daging.hidden || !k || !k.daging ? [] : ketJatah({ teks: f.request_daging.value, info: k.daging.info, kelas: k.kelas, patungan: p ? !p.utuh : !!f.jumlah && f.jumlah.value === 'slot', porsi: data.porsi, petugas: true, saran: 'Tetap bisa disimpan bila sudah disetujui pengurus.' })));
  };
  const gabung = bidang('Digabung dengan', inp('grup', { maxlength: 80 }), 'Isi yang sama untuk pequrban satu sapi. Kode sapi seperti SE8 tampil di halaman pequrban; tulisan lain hanya dilihat petugas.');
  // Ongkir hanya untuk hewan yang dikirim; server mengosongkannya untuk pengelolaan lain.
  const kotakKelola = bidang('Pengelolaan', kelola), ongkir = bidang('Ongkir', bacaRp(inp('ongkir', { type: 'number', min: 0, value: v.ongkir || 0 })));
  const hapusOngkir = h('div.info', { role: 'status', hidden: true }, 'Ongkir ' + rp(v.ongkir) + ' akan dihapus dari tagihan saat disimpan, karena hewan tidak dikirim.');
  const notif = bidang('WhatsApp notifikasi', inp('no_hp_notifikasi', { type: 'tel', disabled: false }), 'Isi bila kabar dikirim ke nomor lain.');
  // Sebutan pemesan wajib hanya bila namanya diisi.
  const orang = (p ? p.pemesan : { sebutan: v.pemesan_sebutan, nama: v.pemesan_nama }) || {}, namaPemesan = h('input', { name: 'pemesan_nama', maxlength: 120, value: orang.nama || '', oninput: () => { sebutan.required = !!namaPemesan.value.trim(); } }), sebutan = pilihan('pemesan_sebutan', [['', 'Pilih'], 'Bpk', 'Ibu', 'Sdr', 'Sdri'], orang.sebutan, { required: !!orang.nama });
  const pemesan = data.bisa_pemesan && h('div.dua', null, bidang('Nama pemesan', namaPemesan, 'Isi hanya bila pemesan bukan pequrban, misalnya anak yang memesankan orang tuanya. WhatsApp akan menyapa pemesan.'), bidang('Sebutan pemesan', sebutan));
  const milik = !p && punya('admin', 'panitia') && data.sales ? bidang('Atas nama sales', pilihan('sales', [...(punya('sales') ? [] : [['', 'Pilih']]), ...data.sales, ...(punya('sales') ? [] : [[saya.username, 'Tanpa sales (' + saya.nama + ')']])], v.sales || (punya('sales') ? saya.username : ''), { required: true })) : null;
  formulir(p ? 'Ubah pesanan ID#' + p.id : 'Pesanan baru', 'Simpan', async d => {
    if (d.pengelolaan && d.pengelolaan !== 'kirim') delete d.tgl_kirim;
    if (kelola.value !== 'kirim') { delete d.tujuan_nama; delete d.tujuan_hp; }
    const r = p ? await panggil('ubahPesanan', Object.assign(d, { id: p.id })) : await panggil('tambahPesanan', Object.assign(d, { ref_klien: ref }));
    if (tempel && tempel.beres) tempel.beres();
    await selesai(p ? 'Perubahan tersimpan' : 'Pesanan tersimpan. Kirim bukti pesannya ke pequrban.');
    const baru = !p && data.pesanan.find(x => x.id === r.id); if (baru) detail(baru); // supaya bukti pesan bisa langsung dikirim
  }, ...[tempel && ringkasTempel(tempel), kunci && h('div.info', null, 'Hewan sudah dipasangkan. Yang bisa diubah: alamat, catatan daging, dan nomor HP.'), milik,
    h('div.dua', null, bidang('Sebutan', pilihan('sebutan', [['', 'Pilih'], 'Bpk', 'Ibu', 'Sdr', 'Sdri'], v.sebutan, { required: true, disabled: kunci })), bidang('Nama lengkap', inp('nama_pequrban', { required: true, maxlength: 120 }))),
    h('div.dua', null, bidang('Nama panggilan', inp('nama_pendek', { maxlength: 40 })), bidang('WhatsApp', inp('no_hp', { type: 'tel', required: true, disabled: false }), p && p.hp_samar ? 'Nomor disamarkan. Biarkan seperti ini bila tidak diganti.' : '')),
    pemesan, bidang('Alamat singkat', inp('alamat_singkat', { maxlength: 120, disabled: false })), !p && pilihHewan(v.kelas, v.jumlah), h('div.dua', null, kotakKelola, ongkir), hapusOngkir, alamat,
    saran, daging, ketDaging, h('div.dua', null, gabung, notif),
    bidang('Keterangan lain', h('textarea', { name: 'catatan', maxlength: 500, disabled: kunci }, v.catatan), 'Tampil juga di bukti pesanan pequrban.')].filter(Boolean)); dlg.querySelector('form').addEventListener('change', atur); atur();
}
function formJenis(p) {
  const ajukan = p.waktu_label && !punya('admin', 'panitia'), tutup = tutupUntukSaya('ganti');
  formulir('Ganti jenis hewan ID#' + p.id, ajukan ? 'Ajukan ke panitia' : 'Ganti jenis', async d => { const r = await panggil('gantiJenis', Object.assign(d, { id: p.id, kabari: d.kabari === 'on' && d.alasan !== 'Salah input' })); await selesai(r.menunggu ? 'Permintaan dikirim ke panitia' : 'Jenis hewan diganti'); }, ...[
    ajukan && h('div.info', null, 'Hewan sudah diberi kalung, jadi penggantian perlu persetujuan panitia.'),
    tutup && h('div.info', null, 'Batas ganti jenis sudah lewat pada ' + tgl(batasWaktu('ganti'), 1) + ' WIB. Yang masih bisa diganti hanya hewan sakit atau mati.'),
    h('p', null, 'Sekarang: ' + p.kelas + ', ' + p.jumlah + ', ' + rp(p.harga) + '. Harga mengikuti jenis yang baru.'), pilihHewan(p.kelas, p.utuh ? 'utuh' : 'slot', true),
    bidang('Alasan', pilihan('alasan', [['', 'Pilih'], 'Hewan sakit', 'Hewan mati', ...(tutup ? [] : ['Upgrade', ...(p.waktu_label ? [] : ['Salah input'])])], '', { required: true })), bidang('Keterangan', h('textarea', { name: 'keterangan', maxlength: 300 })), !ajukan && centangKabar()].filter(Boolean));
}
function formPeriksaUlang(p, b) {
  formulir('Periksa ulang pembayaran ID#' + p.id, 'Kembalikan ke antrian', async d => { await panggil('periksaUlang', { id_bayar: b.id_bayar, alasan: d.alasan }); await selesai('Pembayaran kembali ke antrian pemeriksaan'); },
    h('p', null, p.nama_pequrban + ' · ' + rp(b.nominal) + ' · ' + CEK[b.status] + '. Dipakai bila salah menekan Terima atau Tolak. Setelah ini pembayaran harus diperiksa lagi di tab Periksa pembayaran.'),
    bidang('Alasan', h('input', { name: 'alasan', required: true, maxlength: 200, placeholder: 'Contoh: salah klik Tolak' }), 'Tercatat di log.'));
}
function formBatal(p) { formulir('Batalkan pesanan ID#' + p.id, 'Batalkan pesanan', async d => { await panggil('batalkan', Object.assign(d, { id: p.id })); await selesai('Pesanan dibatalkan'); }, h('p', null, p.sebutan + ' ' + p.nama_pequrban + ', ' + p.kelas + '. Stok akan dikembalikan.'), bidang('Alasan', h('textarea', { name: 'alasan', required: true, maxlength: 300 }))); }
function formBayar(p) {
  const ref = acak(), ket = h('small', { role: 'status' }), diketik = new Set();
  let siap = null, urut = 0;
  const f = formulir('Bukti bayar ID#' + p.id, 'Kirim ke admin keuangan', async (d, el) => {
    const berkas = await (siap || siapkanBerkas(el.elements.foto.files[0])); urut++;
    await panggil('unggahBukti', { id: p.id, nominal: d.nominal, bank: d.bank, tgl_transfer: d.tgl_transfer, berkas, ref_klien: ref }); await selesai('Bukti terkirim, menunggu verifikasi');
  }, h('p', null, p.sebutan + ' ' + p.nama_pequrban + '. Sisa tagihan ' + rp(p.sisa) + '.'),
    h('div', { style: 'display:grid;gap:6px' }, bidangFoto('Bukti bayar', '', file => baca(file), true), ket),
    bidang('Nominal transfer', bacaRp(h('input', { name: 'nominal', type: 'number', min: 1, required: true, inputmode: 'numeric', value: p.sisa > 0 ? p.sisa : '' })), 'Ubah sesuai jumlah yang ditransfer bila dicicil.'),
    h('div.dua', null, bidang('Bank pengirim', h('input', { name: 'bank', maxlength: 40, placeholder: 'BSI, BCA, Mandiri, tunai' })), bidang('Waktu transfer', h('input', { name: 'tgl_transfer', type: 'datetime-local' }))));
  f.addEventListener('input', ev => { if (ev.target.name !== 'foto') diketik.add(ev.target.name); }); // isian yang diketik sendiri tidak ditimpa
  if (saya.ai) ket.textContent = 'Bank, waktu, dan nominal akan dibaca otomatis dari foto.';
  async function baca(file) {
    const no = ++urut; siap = null; if (!file) return;
    const janji = siapkanBerkas(file); janji.catch(() => {}); siap = janji;
    if (!saya.ai) return;
    ket.textContent = 'Membaca bukti transfer…';
    try {
      const b = await panggil('bacaBukti', { berkas: await janji }); if (no !== urut) return;
      const terisi = [], isi = (nama, nilai, label) => { if (nilai && !diketik.has(nama)) { f.elements[nama].value = nilai; if (nama === 'nominal') f.elements.nominal.bacaRp(); terisi.push(label); } };
      isi('nominal', b.nominal, 'nominal'); isi('bank', b.bank, 'bank'); isi('tgl_transfer', b.waktu && (b.waktu.length > 10 ? b.waktu : b.waktu + 'T00:00'), b.waktu.length > 10 ? 'waktu' : 'tanggal (jamnya tidak terbaca)');
      ket.textContent = terisi.length ? 'Terisi dari foto: ' + terisi.join(', ') + '. Cocokkan dulu dengan buktinya sebelum dikirim.' : 'Bukti tidak terbaca. Silakan isi manual.';
    } catch (e) { if (no !== urut) return; if (e.kode === 'SESI') return keluar(); ket.textContent = e.message; }
  }
}
const mintaTunggu = p => p.status !== 'batal' && p.permintaan && p.permintaan.status === 'menunggu';
const jumlahMinta = m => /^Sapi/i.test(m.kelas) && m.jumlah === 'slot' ? '1/7 bagian' : '1 ekor';
function tabIzin() {
  return [h('p', null, 'Hewan yang sudah diberi kalung hanya boleh diganti jenisnya dengan persetujuan panitia.'), tabel(['Pequrban', 'Sekarang', 'Diganti menjadi', 'Alasan', 'Diajukan', ''], data.pesanan.filter(mintaTunggu).map(p => { const m = p.permintaan; return h('tr', null,
    h('td', { 'data-l': 'Pequrban' }, h('span', null, h('b', null, p.nama_pequrban), h('small', null, 'ID#' + p.id))), h('td', { 'data-l': 'Sekarang' }, p.kelas + ', ' + p.jumlah), h('td', { 'data-l': 'Diganti menjadi' }, m.kelas + ', ' + jumlahMinta(m)),
    h('td', { 'data-l': 'Alasan' }, h('span', null, m.alasan, m.keterangan && h('small', null, m.keterangan))), h('td', { 'data-l': 'Diajukan' }, h('span', null, m.diminta_oleh, h('small', null, tgl(m.waktu, 1)))), h('td', null, h('button.tbl.kecil', { onclick: () => putuskan(p) }, 'Putuskan'))); }), 'Tidak ada permintaan yang menunggu.')];
}
function putuskan(p) {
  const m = p.permintaan, k = data.kelas.find(x => x.kelas === m.kelas) || {}, baru = jumlahMinta(m) === '1 ekor' ? k.harga_utuh : k.harga_per_slot, al = h('input', { maxlength: 200 }), kabar = m.alasan !== 'Salah input' && centangKabar();
  const kirim = (setuju, teks) => ev => sibuk(ev.target, 'Menyimpan…', async () => { await panggil('putuskanJenis', { id_permintaan: m.id_permintaan, setuju, alasan: al.value, kabari: setuju && !!kabar && kabar.querySelector('input').checked }); await selesai(teks); });
  dialog('Ganti jenis hewan ID#' + p.id, h('dl.rinci', null, [['Pequrban', p.sebutan + ' ' + p.nama_pequrban], ['Sekarang', p.kelas + ', ' + p.jumlah + '\n' + rp(p.harga)], ['Diganti menjadi', m.kelas + ', ' + jumlahMinta(m) + '\n' + rp(baru)], ['Alasan', m.alasan], ['Keterangan', m.keterangan]].filter(x => x[1]).map(([a, b]) => [h('dt', null, a), h('dd', null, b)])),
    h('p', null, 'Setelah disetujui, tagihan mengikuti harga baru dan hewan pengganti perlu diberi kalung baru.'), kabar, h('button.tbl', { onclick: kirim(true, 'Penggantian disetujui') }, 'Setujui'), bidang('Alasan bila ditolak', al), h('button.tbl.bahaya', { onclick: kirim(false, 'Permintaan ditolak') }, 'Tolak'));
}
const KOREKSI = { no_hp: 'Nomor WhatsApp', no_hp_notifikasi: 'WhatsApp notifikasi', alamat_singkat: 'Alamat singkat', alamat_kirim: 'Alamat kirim', link_maps: 'Link Google Maps' };
const koreksiTunggu = () => data.pesanan.filter(p => izinPesanan(p).ubah).flatMap(p => p.koreksi.map(k => [p, k]));
function formKoreksi(p) {
  const lunas = p.status_bayar === 'LUNAS'; // pesanan lunas terkunci untuk sales, jadi panitia yang memutuskan
  const kini = h('small'), nilai = h('textarea', { name: 'nilai', required: true, maxlength: 500 });
  const sel = pilihan('kolom', [['', 'Pilih'], ...Object.entries(KOREKSI).filter(([k]) => p.pengelolaan === 'kirim' || !['alamat_kirim', 'link_maps'].includes(k))], '', { required: true, onchange: () => { kini.textContent = sel.value ? 'Sekarang: ' + (p[sel.value] || 'belum diisi') : ''; } });
  formulir('Laporkan koreksi ID#' + p.id, 'Kirim laporan', async d => { await panggil('laporKoreksi', Object.assign(d, { id: p.id })); await selesai('Koreksi terkirim ke ' + (lunas ? '' : p.nama_sales + ' dan ') + 'panitia'); },
    h('p', null, p.sebutan + ' ' + p.nama_pequrban + '. Data berubah setelah disetujui ' + (lunas ? '' : p.nama_sales + ' atau ') + 'panitia.'),
    bidang('Data yang salah', sel), kini, bidang('Data yang benar', nilai), bidang('Keterangan', h('input', { name: 'keterangan', maxlength: 300, placeholder: 'Contoh: sudah dicek ke tetangganya' })));
}
function tabKoreksi() {
  return [h('p', null, 'Usulan perbaikan dari petugas lain. Pastikan dulu ke pequrban sebelum menyetujui.'), tabel(['Pequrban', 'Data', 'Sekarang', 'Diusulkan', 'Pelapor', ''], koreksiTunggu().map(([p, k]) => h('tr', null,
    h('td', { 'data-l': 'Pequrban' }, h('span', null, h('b', null, p.nama_pequrban), h('small', null, 'ID#' + p.id))), h('td', { 'data-l': 'Data' }, KOREKSI[k.kolom]), h('td', { 'data-l': 'Sekarang' }, p[k.kolom] || '-'), h('td', { 'data-l': 'Diusulkan' }, k.nilai_baru),
    h('td', { 'data-l': 'Pelapor' }, h('span', null, k.dilaporkan_oleh, h('small', null, tgl(k.waktu, 1)))), h('td', null, h('button.tbl.kecil', { onclick: () => putuskanKoreksi(p, k) }, 'Putuskan')))), 'Tidak ada koreksi yang menunggu.')];
}
function putuskanKoreksi(p, k) {
  const al = h('input', { maxlength: 200 });
  const kirim = (setuju, teks) => ev => sibuk(ev.target, 'Menyimpan…', async () => { await panggil('putuskanKoreksi', { id_koreksi: k.id_koreksi, setuju, alasan: al.value }); await selesai(teks); });
  dialog('Koreksi data ID#' + p.id, h('dl.rinci', null, [['Pequrban', p.sebutan + ' ' + p.nama_pequrban], ['Data', KOREKSI[k.kolom]], ['Sekarang', p[k.kolom] || '-'], ['Diusulkan', k.nilai_baru], ['Keterangan', k.keterangan], ['Pelapor', k.dilaporkan_oleh]].filter(x => x[1]).map(([a, b]) => [h('dt', null, a), h('dd', null, b)])),
    h('button.tbl', { onclick: kirim(true, 'Data sudah diperbaiki') }, 'Setujui'), bidang('Alasan bila ditolak', al), h('button.tbl.bahaya', { onclick: kirim(false, 'Koreksi ditolak') }, 'Tolak'));
}
function tabPeriksa() {
  const l = data.pesanan.flatMap(p => p.pembayaran.filter(b => b.status === 'menunggu').map(b => [p, b])).sort((a, b) => new Date(a[1].waktu_unggah) - new Date(b[1].waktu_unggah));
  return [h('p', null, 'Cocokkan setiap bukti dengan mutasi rekening. Yang paling lama menunggu ada di atas.'), tabel(['Transfer', 'Pequrban', '#Nominal', 'Bank', 'Sales', ''], l.map(([p, b]) => h('tr', null, h('td', { 'data-l': 'Transfer' }, tgl(b.tgl_transfer || b.waktu_unggah, 1)), h('td', { 'data-l': 'Pequrban' }, h('span', null, h('b', null, p.nama_pequrban), h('small', null, 'ID#' + p.id + (p.status === 'batal' ? ' · pesanan BATAL' : ' · sisa ' + rp(p.sisa))))), h('td.angka', { 'data-l': 'Nominal' }, rp(b.nominal)), h('td', { 'data-l': 'Bank' }, b.bank || '-'), h('td', { 'data-l': 'Sales' }, p.nama_sales), h('td', null, h('button.tbl.kecil', { onclick: ev => sibuk(ev.target, 'Membuka…', () => periksa(p, b)) }, 'Periksa')))), 'Tidak ada pembayaran yang menunggu.')];
}
async function periksa(p, b) {
  const gbr = await ambilBukti(b), nom = h('input', { type: 'number', value: b.nominal, inputmode: 'numeric' }), al = h('input', { maxlength: 200, placeholder: 'Contoh: belum ada di mutasi' });
  const kirim = (terima, t) => ev => sibuk(ev.target, 'Menyimpan…', async () => { await panggil('periksaBayar', { id_bayar: b.id_bayar, terima, nominal: nom.value, alasan: al.value }); await selesai(t); });
  dialog('Periksa pembayaran ID#' + p.id, h('p', null, p.nama_pequrban + ' · ' + (b.bank || 'bank tidak diisi') + ' · ' + tgl(b.tgl_transfer || b.waktu_unggah, 1)), gbr, bidang('Nominal yang masuk di mutasi', bacaRp(nom)), h('button.tbl', { onclick: kirim(true, 'Pembayaran diterima') }, 'Terima'), bidang('Alasan bila ditolak', al), h('button.tbl.bahaya', { onclick: kirim(false, 'Pembayaran ditolak') }, 'Tolak'));
}
function tabStatistik() {
  const luas = punya('admin', 'panitia', 'keuangan'), l = data.pesanan.filter(p => p.status !== 'batal' && (luas || p.milik)), jml = f => l.reduce((t, p) => t + f(p), 0);
  if (!l.length) return [h('div.kartu.kosong', null, 'Statistik muncul setelah ada pesanan.')];
  const batang = (judul, kunci) => { const m = {}; l.forEach(p => { const k = kunci(p); m[k] = (m[k] || 0) + 1; }); const u = Object.entries(m).sort((a, b) => b[1] - a[1]), x = u[0][1]; return h('section.kartu', null, h('h2', null, judul), u.map(([k, n]) => h('div.batang', null, h('span', null, k), h('span', null, h('i', { style: 'width:' + n / x * 100 + '%' })), h('b', null, n)))); };
  return [h('div.angka3', null, [['Pesanan aktif', l.length], ['Total tagihan', rp(jml(p => p.tagihan))], ['Sudah diterima', rp(jml(p => p.terbayar))], ['Belum diterima', rp(jml(p => Math.max(0, p.sisa)))]].map(([a, b]) => h('div.kartu', null, h('small', null, a), h('div.besar', { style: 'font-size:1.35rem' }, b)))),
    batang('Pesanan per jenis hewan', p => p.kelas), batang('Status pembayaran', p => p.status_bayar), punya('admin', 'panitia', 'keuangan') && batang('Pesanan per sales', p => p.nama_sales)].filter(Boolean);
}
function tabStok() {
  return [kartuForm(), kartuBatas() || '', h('p', null, 'Stok dihitung per ekor. Jenis dengan stok 0 tampil "Habis" di form pequrban.'), tabel(['Jenis', '#Harga utuh', '#Per orang', '#Stok', '#Terjual', '#Sisa', ''], data.kelas.map(k => { const s = k.slot_per_ekor > 1; return h('tr' + (k.aktif ? '' : '.mati'), null, h('td', { 'data-l': 'Jenis' }, h('span', null, h('b', null, k.kelas), h('small', null, k.berat + (k.aktif ? '' : ' · disembunyikan')))), h('td.angka', { 'data-l': 'Harga utuh' }, rp(k.harga_utuh)), h('td.angka', { 'data-l': 'Per orang' }, s ? rp(k.harga_per_slot) : '-'), h('td.angka', { 'data-l': 'Stok' }, k.stok + ' ekor'), h('td.angka', { 'data-l': 'Terjual' }, k.terjual_slot + (s ? ' bagian' : ' ekor')), h('td.angka', { 'data-l': 'Sisa' }, s ? k.sisa_slot + ' bagian' : k.sisa_ekor + ' ekor'),
    h('td', null, h('div.baris', null, punya('admin') && h('button.tbl.polos.kecil', { id: 'contoh-' + k.kelas, onclick: () => formContoh(k) }, namaTombolContoh(k)), h('button.tbl.polos.kecil', { onclick: () => formulir(k.kelas, 'Simpan', async (d, f) => { await panggil('ubahKelas', { kelas: k.kelas, harga_utuh: d.harga_utuh, harga_per_slot: d.harga_per_slot || d.harga_utuh, stok: d.stok, aktif: f.elements.aktif.checked }); await selesai('Harga dan stok tersimpan'); }, h('p', null, 'Harga baru hanya berlaku untuk pesanan berikutnya.'), h('div.dua', null, bidang('Harga 1 ekor', bacaRp(h('input', { name: 'harga_utuh', type: 'number', min: 0, required: true, value: k.harga_utuh }))), s && bidang('Harga per orang (1/7)', bacaRp(h('input', { name: 'harga_per_slot', type: 'number', min: 0, required: true, value: k.harga_per_slot })))), bidang('Stok (ekor)', h('input', { name: 'stok', type: 'number', min: 0, required: true, value: String(k.stok) })), h('label.cek', null, h('input', { type: 'checkbox', name: 'aktif', checked: k.aktif }), 'Tampilkan di form pesanan')) }, 'Ubah')))); }), '')];
}
function tabInfo() {
  const b = h('button.tbl', null, 'Simpan informasi'), kotak = (n, baris) => h('textarea', { name: n, maxlength: 3000, rows: baris }, saya[n]);
  const f = h('form.kartu', { onsubmit: ev => { ev.preventDefault(); sibuk(b, 'Menyimpan…', async () => { saya = await panggil('simpanInfo', isian(f)); gambar(); pesan('Informasi tersimpan'); }); } },
    bidang('Untuk semua pequrban', kotak('info_penting', 7), 'Satu baris menjadi satu poin. Tulis *kata* untuk huruf tebal. {id} dan {tahun} diisi otomatis.'),
    bidang('Tambahan untuk hewan yang dikelola Al-Hanif', kotak('info_penyembelihan', 5), 'Contoh: lokasi penyembelihan dan pembagian daging.'),
    bidang('Tambahan untuk hewan yang dikirim hidup', kotak('info_pengiriman', 3), '{waktu_kirim} diisi otomatis dari pesanan, H-1 atau H-2.'),
    punya('superadmin') && bidang('Rekening pembayaran', kotak('info_rekening', 4), 'Tampil di halaman pesanan dan pesan WhatsApp selama belum lunas. Periksa nomornya dengan teliti.'), b);
  return [h('p', null, 'Informasi ini tampil di halaman pesanan setiap pequrban dan langsung berubah setelah disimpan. Setelah qurbannya tuntas, bagian ini hilang sendiri dari halamannya: hewan dikirim setelah ada foto pengiriman, yang diambil sendiri setelah dicentang di tab Ambil di kandang, yang disedekahkan semua setelah ada foto sembelih, dan yang minta daging setelah dicentang di tab Ceklis daging.'), f];
}
const pesanSertifikat = p => salamWa(p) + 'Alhamdulillah, sertifikat qurban ID#' + p.id + ' sudah terbit. Silakan dibuka dan disimpan dari halaman ini:\n' + p.link + '\n\nJazakumullahu khairan.\nPanitia Qurban Yayasan Al-Hanif' + ajakBalas('sertifikat');
function tabSertifikat() {
  const wadah = h('div', { style: 'display:grid;gap:14px' }, h('p.kosong', null, 'Memuat…'));
  const susun = s => {
    const b = h('button.tbl', null, 'Simpan'), contoh = h('div'), nama = h('input', { value: 'Fulan bin Fulan' });
    let ttd = s.ttd, baru = null, no = 0, tunda;
    const lihat = async () => { const ke = ++no, d = isian(f); try { const c = await gambarSertifikat({ id: '000', sebutan: 'Bpk', nama: nama.value, tahun: s.tahun, tanggal: d.tanggal.trim(), ketua: d.ketua.trim(), ttd, contoh: true }); if (ke === no) contoh.replaceChildren(h('img.bukti', { src: c.toDataURL('image/jpeg', .8), alt: 'Contoh sertifikat' })); } catch (e) { if (ke === no) contoh.replaceChildren(h('div.info.salah', null, e.message)); } };
    const nanti = () => { clearTimeout(tunda); tunda = setTimeout(lihat, 400); };
    const berkas = h('input', { type: 'file', accept: 'image/png,image/jpeg', onchange: async () => { const x = berkas.files[0]; if (!x) return; try { baru = await siapkanBerkas(x, true); ttd = { mime: 'image/jpeg', base64: baru.base64 }; buang.hidden = false; lihat(); } catch (e) { pesan(e.message, 'salah'); } } });
    const buang = h('button.tbl.polos.kecil', { type: 'button', hidden: !ttd, onclick: () => { ttd = baru = null; berkas.value = ''; buang.hidden = true; lihat(); } }, 'Hapus tanda tangan');
    const f = h('form.kartu', { oninput: nanti, onsubmit: ev => { ev.preventDefault(); if (f.elements.dibuka.checked && !ttd && !confirm('Tanda tangan belum diunggah. Tetap terbitkan sertifikat tanpa tanda tangan?')) return; sibuk(b, 'Menyimpan…', async () => { const d = isian(f); const r = await panggil('simpanSertifikat', { dibuka: f.elements.dibuka.checked, tanggal: d.tanggal, ketua: d.ketua, ttd: baru, hapus_ttd: !ttd }); data.sertifikat = r.dibuka; susun(r); pesan(r.dibuka ? 'Tersimpan. Sertifikat terbit untuk pesanan yang lunas.' : 'Tersimpan. Sertifikat belum diterbitkan.'); }); } },
      bidang('Tanggal di sertifikat', h('input', { name: 'tanggal', maxlength: 80, value: s.tanggal, placeholder: 'Contoh: Selasa, 26 Mei 2026 (9 Dzulhijjah 1447H)' })),
      bidang('Nama ketua panitia', h('input', { name: 'ketua', maxlength: 60, value: s.ketua, placeholder: 'Isi setelah ketua ditetapkan' }), 'Boleh dikosongkan dulu lalu disimpan. Sertifikat baru bisa terbit setelah tanggal dan nama ketua diisi.'),
      bidang('Tanda tangan dan stempel', berkas, 'Gambar dengan latar putih atau transparan. Disimpan di folder Drive yang privat.'), h('div', null, buang),
      h('label.cek', null, h('input', { type: 'checkbox', name: 'dibuka', checked: s.dibuka }), 'Terbitkan sertifikat untuk semua pesanan yang sudah lunas'), b);
    wadah.replaceChildren(f, h('section.kartu', null, h('h2', null, 'Contoh hasil'), bidang('Coba dengan nama', nama), contoh)); nama.addEventListener('input', nanti); lihat();
  };
  panggil('lihatSertifikat').then(susun).catch(e => { if (e.kode === 'SESI') return keluar(); wadah.replaceChildren(h('div.info.salah', null, e.message)); });
  return [h('p', null, 'Sertifikat dibuat otomatis dari nama pequrban di pesanan. Pequrban membuka dan menyimpannya sendiri dari halaman pesanannya.'), wadah];
}
// Isi akun untuk dikirim admin ke petugas yang bersangkutan. PIN hanya ada di pesan ini, tidak disimpan di mana pun.
const pesanAkun = (nama, username, pin) => 'Assalamu\'alaikum ' + nama + ',\n\nBerikut akun Anda untuk panel Qurban Al-Hanif ' + saya.tahun + ':\n\nUsername: ' + username + '\nPassword (PIN): ' + pin + '\n\nMasuk di sini:\n' + alamatWeb + 'panel.html\n\nPassword boleh diganti di menu pengaturan (Menu > Ganti PIN).\n\nJazakumullahu khairan.\nPanitia Qurban Yayasan Al-Hanif' + ajakBalas('akun');
const nomorWa = s => (s || '').replace(/\D/g, '').replace(/^0/, '62').replace(/^8/, '628');
// Muncul saat peran Koordinator tim dicentang.
const timOrang = o => (o && o.tim || '').split(',').filter(Boolean), namaTim = id => (data.tim.find(t => t[0] === id) || [])[1] || id;
const pilihTim = o => h('div.pilihTim', { hidden: !(o && o.peran.split(',').includes('koordinator')) }, h('small', null, data.tim.length ? 'Tim yang dipegang:' : 'Belum ada tim. Buat dulu di tab Relawan.'), data.tim.map(([id, n]) => h('label.cek', null, h('input', { type: 'checkbox', name: 'tim', value: id, checked: timOrang(o).includes(id) }), n)));
// Centang peran, dipakai saat membuat akun, mengubahnya, dan menyetujui pendaftar.
const pilihPeran = o => h('div', { style: 'display:grid;gap:8px' }, h('div.baris', { style: 'justify-content:space-between' }, h('b', null, 'Peran'), h('button.tbl.polos.kecil', { type: 'button', onclick: () => bukaInfoPeran() }, 'Penjelasan peran')), Object.keys(INFO_PERAN).filter(r => punya('superadmin') || !PERAN_KHUSUS.includes(r)).map(r => [centangPeran('peran', r, !!o && o.peran.split(',').includes(r), { onchange: r === 'koordinator' && (ev => { ev.target.closest('form').querySelector('.pilihTim').hidden = !ev.target.checked; }) }), r === 'koordinator' && pilihTim(o)]));
function tabPengguna() {
  const f = o => formulir(o ? 'Ubah ' + o.nama : 'Pengguna baru', 'Simpan', async (d, el) => {
    const r = await panggil('simpanPengguna', { baru: !o, username: o ? o.username : d.username, nama: d.nama, no_wa: d.no_wa, no_wa2: d.no_wa2, link_grup: d.link_grup, kode_sales: d.kode_sales, peran: [...el.querySelectorAll('[name=peran]:checked')].map(x => x.value).join(','), tim: [...el.querySelectorAll('[name=tim]:checked')].map(x => x.value).join(','), aktif: !o || el.elements.aktif.checked, reset_pin: !!(o && el.elements.reset && el.elements.reset.checked) });
    if (!r.pin) return selesai('Pengguna tersimpan');
    const username = o ? o.username : d.username.trim().toLowerCase(), wa = nomorWa(d.no_wa);
    dialog('PIN baru', h('p', null, 'Berikan kepada yang bersangkutan. PIN ini hanya tampil sekali.'), h('p', null, 'Username: ', h('b', null, username)), h('div.besar', { style: 'font-family:ui-monospace,monospace' }, r.pin), h('a.tbl', { href: 'https://wa.me/' + wa + '?text=' + encodeURIComponent(pesanAkun(d.nama.trim(), username, r.pin)), target: '_blank', rel: 'noopener noreferrer' }, 'Kirim username dan password ke WA'), !wa && h('small', null, 'Nomor WhatsApp pengguna ini belum diisi, jadi Anda akan diminta memilih kontaknya.'),
      h('button.tbl.polos', { type: 'button', onclick: () => salin(r.pin, 'PIN disalin') }, 'Salin PIN'), h('p', null, 'Minta ia segera menggantinya lewat Menu > Ganti PIN.'));
    await muat(); // PIN ditampilkan dulu, baru data dimuat ulang
  }, h('div.dua', null, bidang('Nama', h('input', { name: 'nama', required: true, value: o ? o.nama : '' })), bidang('Username', h('input', { name: 'username', required: true, disabled: !!o, value: o ? o.username : '', autocapitalize: 'none' }))), h('div.dua', null, bidang('Kode sales', h('input', { name: 'kode_sales', value: o ? o.kode_sales : '' }), 'Dipakai di link form, contoh: ZAW'), bidang('WhatsApp', h('input', { name: 'no_wa', type: 'tel', value: o ? o.no_wa : '' }))), bidang('WhatsApp kedua', h('input', { name: 'no_wa2', type: 'tel', value: o ? o.no_wa2 : '' }), 'Boleh kosong. Ikut tampil di bukti pesan.'), bidang('Link grup WhatsApp', h('input', { name: 'link_grup', type: 'url', maxlength: 200, value: o ? o.link_grup : '', placeholder: 'https://chat.whatsapp.com/…' }), 'Tampil sebagai tombol di halaman pesanan milik pequrban sales ini.'),
    pilihPeran(o), ...(o ? [h('label.cek', null, h('input', { type: 'checkbox', name: 'aktif', checked: o.aktif }), 'Akun aktif'), o.username === saya.username ? h('small', null, 'Untuk mengganti PIN Anda sendiri, pakai Menu > Ganti PIN.') : h('label.cek', null, h('input', { type: 'checkbox', name: 'reset' }), 'Buat PIN acak baru (PIN lama tidak berlaku lagi)')] : []));
  return [...[kartuCadangan()].filter(Boolean), bagianPendaftar(), h('div.baris', null, h('button.tbl', { onclick: () => f() }, 'Tambah pengguna'), h('button.tbl.polos', { onclick: () => bukaInfoPeran(saya.peran) }, 'Penjelasan peran')), tabel(['Nama', 'Username', 'Peran', 'Kode sales', 'Status', ''], orang.map(o => h('tr', null, h('td', { 'data-l': 'Nama' }, o.nama), h('td', { 'data-l': 'Username' }, o.username), h('td', { 'data-l': 'Peran' }, o.peran.split(',').map(r => (NAMA_PERAN[r] || r) + (r === 'koordinator' && o.tim ? ' ' + timOrang(o).map(namaTim).join(', ') : '')).join(', ')), h('td', { 'data-l': 'Kode sales' }, o.kode_sales || '-'), h('td', { 'data-l': 'Status' }, o.aktif ? 'Aktif' : 'Nonaktif'), h('td', null, punya('superadmin') || !o.peran.split(',').some(r => PERAN_KHUSUS.includes(r)) ? h('button.tbl.polos.kecil', { onclick: () => f(o) }, 'Ubah') : h('small', null, 'Diatur Super Admin')))), '')];
}
// PIN yang mudah ditebak diketahui saat masuk, lalu diingat di perangkat ini sampai diganti.
const KUNCI_PIN = 'qurban-pin-lemah', tandaPin = v => { try { v ? localStorage.setItem(KUNCI_PIN, saya.username) : localStorage.removeItem(KUNCI_PIN); } catch (e) {} };
function ingatkanPin() { let u = ''; try { u = localStorage.getItem(KUNCI_PIN); } catch (e) {} if (u && u === saya.username && !dlg.open) dialogPin(true); }
function kartuCadangan() {
  const c = data.cadangan; if (!c) return null; const lama = c.waktu && Date.now() - new Date(c.waktu) > 36 * 36e5;
  return h('section.kartu', null, h('h2', null, 'Cadangan data'), h('p', null, c.waktu ? 'Terakhir ' + tgl(c.waktu, 1) + ' WIB.' : 'Belum ada cadangan.', ' Dibuat sendiri setiap malam dan disimpan 14 hari di folder "Cadangan Data (privat)" di Google Drive.'), (lama || c.galat) && h('div.info.salah', { role: 'alert' }, c.galat ? 'Percobaan terakhir gagal: ' + c.galat : 'Cadangan terakhir sudah lebih dari sehari.'), h('div.baris', null, h('button.tbl.polos.kecil', { onclick: ev => sibuk(ev.currentTarget, 'Menyalin…', async () => { data.cadangan = await panggil('cadangkan'); gambar(); pesan('Cadangan sudah dibuat'); }) }, 'Cadangkan sekarang')));
}
function dialogPin(lemah) { formulir('Ganti PIN', 'Simpan PIN', async d => { ['lama', 'baru', 'ulang'].forEach(k => { d[k] = d[k].trim(); }); if (d.baru !== d.ulang) throw new Error('PIN baru dan pengulangannya tidak sama.'); const r = await panggil('gantiPin', { lama: d.lama, baru: d.baru }); Sesi.simpan(r.token); tandaPin(false); dlg.close(); pesan('PIN sudah diganti'); }, lemah && h('div.info.salah', { role: 'alert' }, 'PIN Anda mudah ditebak orang lain. Ganti sekarang. Pengingat ini muncul setiap panel dibuka sampai PIN-nya diganti.'), bidang('PIN lama', h('input', { name: 'lama', type: 'password', required: true, autocomplete: 'current-password' })), bidang('PIN baru', h('input', { name: 'baru', type: 'password', minlength: 6, required: true, autocomplete: 'new-password' }), 'Minimal 6 karakter.'), bidang('Ulangi PIN baru', h('input', { name: 'ulang', type: 'password', required: true, autocomplete: 'new-password' }))); }

(async () => {
  if (!Sesi.ambil()) return layarMasuk();
  isi.replaceChildren(h('p.kosong', null, 'Memuat data…'));
  try { saya = await panggil('saya'); jejak('buka'); await mulai(); } catch (e) { if (e.kode === 'SESI') return keluar(); if (e instanceof ReferenceError && pulihkan()) return; isi.replaceChildren(h('div.info.salah', null, e.message), h('button.tbl.polos', { onclick: () => location.reload() }, 'Coba lagi')); }
})();
siapkanPasang();
