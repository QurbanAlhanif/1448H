// Ketukan yang harus tetap bisa dicatat saat sinyal hilang: disimpan di HP dulu, lalu dikirim sesuai urutan.
// Yang disimpan hanya nomor hewan, nomor antrian, dan nomor pesanan, tanpa nama atau nomor HP pequrban.
function antreLokal(nama) {
  const K = 'qurban-' + nama + '-' + CFG.TAHUN; let cadangan = []; // dipakai bila penyimpanan HP tidak tersedia
  const baca = () => { try { return JSON.parse(localStorage.getItem(K)) || cadangan; } catch (e) { return cadangan; } };
  const tulis = l => { cadangan = l; try { l.length ? localStorage.setItem(K, JSON.stringify(l)) : localStorage.removeItem(K); if (l.length) cadangan = []; } catch (e) {} };
  return {
    tambah: x => tulis([...baca(), x]), hapus: no => tulis(baca().filter(x => x.no !== no)), ubah: (no, p) => tulis(baca().map(x => x.no === no ? Object.assign(x, p) : x)),
    milik: () => saya ? baca().filter(x => x.username === saya.username && !!x.uji === !!modeUji) : [], semua: baca
  };
}
const AntreTunda = antreLokal('tunda'), LAYAR_TUNDA = { tandaiSembelih: () => gambarKendali(), tandaiAntre: () => { if (isiAntre) susunAntre(isiAntre); }, lewatiFoto: () => { const w = $('#daftarFoto'); if (w) w.isi(); } };
const gambarTunda = aksi => { if (saya && Sesi.ambil() && !dlg.open) LAYAR_TUNDA[aksi](); };
let kirimTd = false, noTunda = '';
function tundaKirim(aksi, d) { AntreTunda.tambah({ no: acak(), aksi, data: Object.assign({ waktu: Date.now() }, d), username: saya.username, uji: !!modeUji }); setTimeout(() => gambarTunda(aksi)); kirimTunda(); }
// Gangguan sinyal: berhenti dan dicoba lagi sendiri. Ditolak server: ditandai, dilewati, dan menunggu keputusan petugas.
async function kirimTunda(paksa) {
  if (kirimTd || !saya || !Sesi.ambil()) return; kirimTd = true; const siapa = saya.username;
  try {
    for (;;) {
      if (modeUji === false) AntreTunda.semua().filter(x => x.uji && x.username === siapa).forEach(x => AntreTunda.hapus(x.no)); // sisa ujicoba dibuang
      const x = AntreTunda.milik().find(y => paksa ? y.no === paksa : !y.galat); if (!x) break; noTunda = x.no; AntreTunda.ubah(x.no, { coba: 1 }); // setelah pernah dicoba, mungkin sudah sampai di server
      try {
        const r = await panggil(x.aksi, x.data); AntreTunda.hapus(x.no); if (!saya || saya.username !== siapa || !Sesi.ambil()) break;
        if (x.aksi === 'tandaiSembelih') { urutKendali++; isiKendali = r; waktuKendali = Date.now(); gagalKendali = false; }
        else if (x.aksi === 'tandaiAntre') { sibukAntre++; isiAntre = r; if (r.wa) panggil('dorongWa').catch(() => {}); }
        else x.data.ids.forEach(id => { const p = data.pesanan.find(q => q.id === id); if (p) (p.lewat = p.lewat || {})[x.data.tahap] = { alasan: x.data.alasan, keterangan: x.data.keterangan, waktu: new Date(x.data.waktu).toISOString(), oleh: saya.nama }; });
      } catch (e) {
        if (!saya || saya.username !== siapa) break;
        if (e.kode === 'SESI') { keluar(); pesan('Sesi berakhir. Masuk lagi, catatan yang belum terkirim masih tersimpan.', 'salah'); break; }
        if (['JARINGAN', 'SIBUK', 'MODE'].includes(e.kode)) break; // dicoba lagi sendiri
        AntreTunda.ubah(x.no, { galat: e.message });
      }
      gambarTunda(x.aksi); paksa = undefined;
    }
  } finally { kirimTd = false; noTunda = ''; }
}
addEventListener('online', () => kirimTunda());
setInterval(() => { if (saya && navigator.onLine && AntreTunda.milik().some(x => !x.galat)) kirimTunda(); }, 20e3);
// Catatan milik akun lain di HP ini hanya bisa dikirim oleh akun itu.
function ingatkanTundaLain(semua) {
  const o = {}, ada = $('#tundaLain'); if (ada) ada.remove(); AntreTunda.semua().filter(x => (semua || !saya || x.username !== saya.username) && (modeUji === null || !!x.uji === !!modeUji)).forEach(x => { o[x.username] = (o[x.username] || 0) + 1; });
  const l = Object.entries(o); if (l.length) isi.before(h('div.info.salah', { id: 'tundaLain', role: 'status', style: 'margin:12px' }, l.map(([u, n]) => h('p', null, h('b', null, n + ' catatan hari H dari akun ' + u + ' belum terkirim.'), ' Masuk lagi sebagai ' + u + ' di HP ini supaya terkirim.'))));
}
/** Kotak di atas layar: yang masih menunggu sinyal, dan yang ditolak server. */
function kotakTunda(aksi) {
  const l = AntreTunda.milik().filter(x => x.aksi === aksi), tolak = l.filter(x => x.galat), n = l.length - tolak.length;
  return [...(n ? [h('div.info', { role: 'status' }, h('div.baris', { style: 'justify-content:space-between' }, h('b', null, n + ' tanda menunggu terkirim'), h('button.tbl.polos.kecil', { onclick: () => kirimTunda() }, 'Kirim sekarang')), h('small', null, 'Aman tersimpan di HP ini beserta jamnya, dan terkirim sendiri saat ada sinyal. Jangan keluar dari akun dulu.'))] : []),
    ...tolak.map(x => h('div.info.salah', null, h('p', null, h('b', null, (x.data.label || x.data.kunci) + ' ditolak: '), x.galat), h('div.baris', null, h('button.tbl.polos.kecil', { onclick: () => kirimTunda(x.no) }, 'Coba lagi'), h('button.tbl.bahaya.kecil', { onclick: () => { AntreTunda.hapus(x.no); gambarTunda(aksi); } }, 'Buang'))))];
}

/* ===== Kendali hari H: hewan sudah disembelih ===== */
/** Data server ditambah ketukan di HP ini yang belum terkirim. */
function denganTunda(d) {
  const l = AntreTunda.milik().filter(x => x.aksi === 'tandaiSembelih' && !x.galat); if (!l.length) return d;
  return Object.assign({}, d, { unit: d.unit.map(u => l.filter(x => x.data.kunci === u.kunci).reduce((a, x) => x.data.sudah ? a.selesai ? a : Object.assign({}, a, { selesai: { waktu: x.data.waktu, oleh: saya.nama, tunda: true } }) : Object.assign({}, a, { selesai: null }), u)) });
}
const tundaSembelih = x => tundaKirim('tandaiSembelih', { kunci: x.kunci, label: x.patungan ? 'Sapi ' + x.kunci : 'ID#' + x.kunci, sudah: true });
/** Ketukan yang belum pernah dikirim cukup dibuang dari HP. Yang mungkin sudah sampai dibatalkan lewat server. */
function buangTunda(aksi, cocok) { const l = AntreTunda.milik().filter(y => y.aksi === aksi && !y.galat && cocok(y.data)); if (l.some(y => y.coba || y.no === noTunda)) return false; l.forEach(y => AntreTunda.hapus(y.no)); gambarTunda(aksi); return true; }
function urungTunda(x) { if (!buangTunda('tandaiSembelih', d => d.kunci === x.kunci)) tundaKirim('tandaiSembelih', { kunci: x.kunci, label: x.patungan ? 'Sapi ' + x.kunci : 'ID#' + x.kunci, sudah: false, milik: true }); }

/* ===== Antrian sembelih: nomor selesai ===== */
function antreTunda(d) {
  const l = AntreTunda.milik().filter(x => x.aksi === 'tandaiAntre' && !x.galat), k = a => a.jalur + a.nomor; if (!l.length) return d;
  const kena = new Set(d.daftar.filter(a => a.status === 'dipanggil' && l.some(x => x.data.id_antrean === a.id_antrean)).map(k));
  return Object.assign({}, d, { daftar: d.daftar.map(a => a.status === 'dipanggil' && kena.has(k(a)) ? Object.assign({}, a, { status: 'selesai', tunda: true }) : a) });
}
function tundaAntre(g) { tundaKirim('tandaiAntre', { id_antrean: g.orang[0].id_antrean, label: 'Nomor ' + g.label, dari: g.status, ke: 'selesai' }); pesan(g.label + ' selesai' + (g.orang.some(a => a.hewan) ? ', hewannya ditandai sudah disembelih' : '')); }
function urungAntre(g) { if (!buangTunda('tandaiAntre', d => g.orang.some(a => a.id_antrean === d.id_antrean))) pesan('Tandanya sedang dikirim. Tunggu sampai terkirim, lalu tekan Kembalikan.', 'salah'); }
