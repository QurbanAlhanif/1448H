// Tab Cek timbangan: pencatat bertangan bersih mengetuk nomor meja, lalu Cukup atau Kurang. Penimbang tidak memegang HP.
// Setiap ketukan disimpan di HP dulu, lalu dikirim. Bila sinyal hilang, catatannya menunggu dan terkirim sendiri sesuai urutan.
const CONTOH_TIMBANG = 10, BATAS_SELISIH = .04; // 1 contoh mewakili 10 bungkus; selisih sampai 4% dari takaran daging masih diterima (250 g: sampai 240 g)
const AntreTimbang = (() => {
  const K = 'qurban-timbang-' + CFG.TAHUN; let cadangan = []; // dipakai bila penyimpanan HP tidak tersedia
  const baca = () => { try { return JSON.parse(localStorage.getItem(K)) || cadangan; } catch (e) { return cadangan; } };
  const tulis = l => { cadangan = l; try { l.length ? localStorage.setItem(K, JSON.stringify(l)) : localStorage.removeItem(K); if (l.length) cadangan = []; } catch (e) {} };
  return {
    tambah: x => tulis([...baca(), x]), hapus: no => tulis(baca().filter(x => x.no !== no)), ubah: (no, p) => tulis(baca().map(x => x.no === no ? Object.assign(x, p) : x)),
    milik: () => saya ? baca().filter(x => x.username === saya.username && !!x.uji === !!modeUji) : [], semua: baca
  };
})();
let isiTimbang = null, siapaTimbang = '', gagalTimbang = false, kirimT = false, kirimNo = '', urutTimbang = 0;
const bolehTimbang = () => punya('admin', 'panitia', 'daging', 'timbang'), hariWib = w => new Date(+new Date(w) + 7 * 36e5).toISOString().slice(0, 10), jamT = w => tgl(w, 1).slice(-5);
const tahanT = x => x.hasil === 'kurang' && !x.beres, hasilT = x => (x.hasil === 'cukup' ? 'Cukup' : 'Kurang') + (x.gram ? ', daging ' + x.gram + ' g' : '');
const takaranT = () => (isiTimbang && isiTimbang.takaran) || 250, batasT = () => Math.ceil(takaranT() * (1 - BATAS_SELISIH));
/** Catatan server ditambah ketukan di HP ini yang belum terkirim, terbaru di atas. */
function daftarTimbang() {
  let l = ((isiTimbang && isiTimbang.daftar) || []).slice();
  AntreTimbang.milik().forEach(({ aksi, data: d, galat }) => {
    if (aksi === 'catatTimbang') { const ada = l.find(x => x.ref === d.ref), baru = { ref: d.ref, waktu: d.waktu, meja: d.meja, hasil: d.hasil, gram: d.gram, oleh: saya.nama, username: saya.username, beres: null, tunda: true, galat }; if (!ada) l.push(baru); }
    else if (!galat) l = aksi === 'hapusTimbang' ? l.filter(x => x.ref !== d.ref) : l.map(x => x.ref === d.ref ? Object.assign({}, x, { beres: { waktu: d.waktu, oleh: saya.nama } }) : x);
  });
  return l.sort((a, b) => new Date(b.waktu) - new Date(a.waktu));
}
/** Keadaan tiap meja hari ini. Bungkus yang masih ditahan tetap terhitung walaupun dari hari sebelumnya. */
function keadaanMeja(l, jumlah) {
  const hari = hariWib(Date.now()), n = Math.max(jumlah, ...l.filter(x => tahanT(x) || hariWib(x.waktu) === hari).map(x => x.meja));
  return Array.from({ length: n }, (_, i) => { const m = l.filter(x => x.meja === i + 1), ini = m.filter(x => hariWib(x.waktu) === hari);
    return { meja: i + 1, cek: ini.length, kurang: ini.filter(x => x.hasil === 'kurang').length, tahan: m.filter(tahanT).length, sering: ini.slice(0, 5).filter(x => x.hasil === 'kurang').length > 1, akhir: ini[0] }; });
}
/** Kalimat untuk tab Kendali hari H. */
function perhatianTimbang(d) {
  const l = d.daftar.slice().sort((a, b) => new Date(b.waktu) - new Date(a.waktu));
  return keadaanMeja(l, 1).flatMap(m => [m.tahan && 'Meja ' + m.meja + ': ' + m.tahan * CONTOH_TIMBANG + ' bungkus ditahan karena dagingnya kurang', m.sering && 'Meja ' + m.meja + ' sering kurang daging: ' + m.kurang + ' dari ' + m.cek + ' contoh hari ini'].filter(Boolean));
}
function catatT(aksi, d) { AntreTimbang.tambah({ no: acak(), aksi, data: Object.assign({ waktu: Date.now() }, d), username: saya.username, uji: !!modeUji }); gambarTimbang(); kirimTimbang(); }
// Dikirim satu per satu sesuai urutan. Gangguan sinyal: berhenti dan dicoba lagi. Ditolak server: ditandai dan dilewati.
async function kirimTimbang(paksa) {
  if (kirimT || !saya || !Sesi.ambil()) return; kirimT = true; const siapa = saya.username;
  try {
    for (;;) {
      if (modeUji === false) AntreTimbang.semua().filter(x => x.uji && x.username === siapa).forEach(x => AntreTimbang.hapus(x.no)); // sisa ujicoba dibuang
      const x = AntreTimbang.milik().find(y => paksa || !y.galat); if (!x) break; kirimNo = x.no; AntreTimbang.ubah(x.no, { coba: 1 }); // setelah pernah dicoba, mungkin sudah sampai di server
      try { const r = await panggil(x.aksi, x.data); if (!saya || saya.username !== siapa) { AntreTimbang.hapus(x.no); break; } AntreTimbang.hapus(x.no); urutTimbang++; isiTimbang = r; gagalTimbang = false; }
      catch (e) {
        if (!saya || saya.username !== siapa) break;
        if (e.kode === 'SESI') { keluar(); pesan('Sesi berakhir. Masuk lagi, catatan timbangan yang belum terkirim masih tersimpan.', 'salah'); break; }
        if (['JARINGAN', 'SIBUK', 'MODE'].includes(e.kode)) break; // dicoba lagi sendiri
        AntreTimbang.ubah(x.no, { galat: e.message }); if (paksa) break;
      }
      gambarTimbang();
    }
  } finally { kirimT = false; kirimNo = ''; }
  gambarTimbang();
}
addEventListener('online', () => kirimTimbang());
setInterval(() => { if (saya && navigator.onLine && AntreTimbang.milik().some(x => !x.galat)) kirimTimbang(); else if (saya && tab === 'timbang' && !document.hidden && $('#wadahTimbang')) muatTimbang(); }, 30e3);
// Catatan milik akun lain di HP ini hanya bisa dikirim oleh akun itu.
function ingatkanTimbangLain(semua) {
  const o = {}, ada = $('#timbangLain'); if (ada) ada.remove(); AntreTimbang.semua().filter(x => (semua || !saya || x.username !== saya.username) && (modeUji === null || !!x.uji === !!modeUji)).forEach(x => { o[x.username] = (o[x.username] || 0) + 1; });
  const l = Object.entries(o); if (l.length) isi.before(h('div.info.salah', { id: 'timbangLain', role: 'status', style: 'margin:12px' }, l.map(([u, n]) => h('p', null, h('b', null, n + ' catatan timbangan dari akun ' + u + ' belum terkirim.'), ' Masuk lagi sebagai ' + u + ' di HP ini supaya terkirim.'))));
}
const namaTabTimbang = () => { const n = isiTimbang && siapaTimbang === saya.username ? daftarTimbang().filter(tahanT).length : data.timbang.ditahan; return 'Cek timbangan' + (n ? ' (' + n + ')' : ''); };
function tabTimbang() {
  if (siapaTimbang !== saya.username) { isiTimbang = null; gagalTimbang = false; siapaTimbang = saya.username; }
  const w = h('div', { id: 'wadahTimbang', style: 'display:grid;gap:14px' }); susunTimbang(w); muatTimbang(); kirimTimbang(); return [w];
}
async function muatTimbang() {
  const no = ++urutTimbang; try { const d = await panggil('dataTimbang'); if (no !== urutTimbang) return; isiTimbang = d; gagalTimbang = false; } catch (e) { if (e.kode === 'SESI') return keluar(); if (no !== urutTimbang) return; gagalTimbang = e.message; } gambarTimbang();
}
function gambarTimbang() { const w = $('#wadahTimbang'); if (!w || !saya) return; const y = scrollY; susunTimbang(w); if (scrollY !== y) scrollTo(0, y); const t = $('#tabTimbang'); if (t) t.textContent = namaTabTimbang(); }
/** Tombol meja dipakai terus dan hanya isinya yang diganti, supaya ketukan tidak hilang saat data diperbarui. */
function susunTimbang(w) {
  const l = daftarTimbang(), catat = bolehTimbang(), meja = keadaanMeja(l, (isiTimbang && isiTimbang.meja) || 6), tahan = l.filter(tahanT), hari = hariWib(Date.now()), ini = l.filter(x => hariWib(x.waktu) === hari), tunda = AntreTimbang.milik(), tolak = tunda.filter(x => x.galat);
  let petak = w.querySelector('.petakMeja'); if (!petak) { petak = h('div.petakMeja'); }
  while (petak.children.length > meja.length) petak.lastChild.remove();
  while (petak.children.length < meja.length) { const n = petak.children.length + 1; petak.append(catat ? h('button.meja', { type: 'button', onclick: () => formTimbang(n) }) : h('div.meja')); }
  meja.forEach((m, i) => { const e = petak.children[i]; e.className = 'meja' + (m.tahan ? ' tahan' : m.sering ? ' sering' : '');
    e.replaceChildren(h('small', null, 'Meja'), h('b', null, m.meja), h('span', null, m.tahan ? '⚠ Tahan ' + m.tahan * CONTOH_TIMBANG + ' bungkus' : m.sering ? 'Sering kurang' : !m.cek ? 'Belum dicek' : m.akhir.hasil === 'cukup' ? '✓ Cukup' : '✓ Sudah diperbaiki'), h('small', null, m.cek ? m.cek + ' contoh' + (m.kurang ? ', ' + m.kurang + ' kurang' : '') : ' ')); });
  const bolehHapus = x => catat && (x.username === saya.username || punya('admin', 'panitia')) && !x.galat, akhir = catat && ini.find(x => x.username === saya.username);
  const baris = x => h('div.garis.unitSembelih', null, h('div', null, h('b', null, 'Meja ' + x.meja + ' '), h('span.tanda.' + (x.hasil === 'cukup' ? 'LUNAS' : 'BATAL'), null, hasilT(x)), h('small', null, tgl(x.waktu, 1) + ', ' + x.oleh + (x.tunda ? ' · menunggu sinyal' : '')), x.beres && h('small', null, 'Sudah diperbaiki ' + jamT(x.beres.waktu) + ', ' + x.beres.oleh)), bolehHapus(x) && h('button.tbl.polos.kecil', { onclick: () => hapusTimbang(x) }, 'Hapus'));
  const buka = !!(w.querySelector('#riwayatTimbang') || {}).open, kosong = gagalTimbang && !isiTimbang;
  const atas = [catat ? h('p', { class: 'petunjukT' }, 'Ketuk nomor meja setelah bungkus contohnya ditimbang.') : h('p', { class: 'petunjukT' }, 'Hasil pemeriksaan isi bungkus di tiap meja.'),
    gagalTimbang && h('div.info.salah', { role: 'status' }, (kosong ? 'Catatan sebelumnya belum bisa dimuat. ' : 'Data di bawah mungkin belum terbaru. ') + (catat ? 'Anda tetap bisa mencatat.' : gagalTimbang)),
    tunda.length > tolak.length && h('div.info', { role: 'status' }, h('div.baris', { style: 'justify-content:space-between' }, h('b', null, tunda.length - tolak.length + ' catatan menunggu terkirim'), h('button.tbl.polos.kecil', { onclick: () => kirimTimbang() }, 'Kirim sekarang')), h('small', null, 'Aman tersimpan di HP ini dan terkirim sendiri saat ada sinyal.')),
    ...tolak.map(x => h('div.info.salah', null, h('p', null, h('b', null, 'Catatan Meja ' + (x.data.meja || '') + ' ditolak: '), x.galat), h('div.baris', null, h('button.tbl.polos.kecil', { onclick: () => kirimTimbang(true) }, 'Coba lagi'), h('button.tbl.bahaya.kecil', { onclick: () => { AntreTimbang.hapus(x.no); gambarTimbang(); } }, 'Buang')))),
    akhir && h('div.kartu.akhirT', null, h('span', null, 'Terakhir: ', h('b', null, 'Meja ' + akhir.meja + ', ' + hasilT(akhir)), h('small', null, jamT(akhir.waktu))), bolehHapus(akhir) && h('button.tbl.polos.kecil', { onclick: () => hapusTimbang(akhir) }, 'Salah ketuk'))];
  const bawah = [tahan.length > 0 && h('section.kartu.awasKendali.ada', null, h('h2', null, tahan.length * CONTOH_TIMBANG + ' bungkus masih ditahan'), tahan.map(x => h('div.garis.unitSembelih', null, h('div', null, h('b', null, 'Meja ' + x.meja), h('small', null, hasilT(x) + ' · ' + tgl(x.waktu, 1) + ', ' + x.oleh)), catat && !x.galat && h('button.tbl.kecil', { onclick: () => beresTimbang(x) }, 'Sudah diperbaiki')))),
    h('div.angkaKecil', null, [['Contoh diperiksa hari ini', ini.length], ['Dagingnya cukup', ini.filter(x => x.hasil === 'cukup').length], ['Dagingnya kurang', ini.filter(x => x.hasil === 'kurang').length]].map(([a, b]) => h('div.kartu', null, h('small', null, a), h('b', null, b)))),
    l.length > 0 && h('details.kartu', { id: 'riwayatTimbang', open: buka }, h('summary', null, l.length + ' catatan'), l.slice(0, 200).map(baris), l.length > 200 && h('small', null, 'Hanya 200 catatan terbaru yang ditampilkan.')),
    punya('admin', 'panitia') && h('div', null, h('button.tbl.polos.kecil', { onclick: aturTimbang }, 'Atur meja dan takaran'))];
  // Petak meja tidak dilepas dari halaman; hanya bagian di atas dan di bawahnya yang diganti.
  if (!petak.parentNode) w.append(h('div.bagianT'), petak, h('div.bagianT')); const [a, b] = w.querySelectorAll('.bagianT'); a.replaceChildren(...atas.filter(Boolean)); b.replaceChildren(...bawah.filter(Boolean));
}
function formTimbang(meja) {
  const g = h('input', { type: 'number', min: 1, max: 20000, inputmode: 'numeric', oninput: () => atur() }), t = takaranT(), ket = h('small', { role: 'status' });
  const simpan = hasil => () => { const gram = Math.round(Number(g.value)) || 0, ref = acak(); dlg.close(); catatT('catatTimbang', { ref, meja, hasil, gram }); if (hasil === 'kurang') tahanDialog(meja, ref); else pesan('Meja ' + meja + ' tercatat Cukup'); };
  const cukup = h('button.nilaiT.cukup', { type: 'button', onclick: simpan('cukup') }, h('b', null, '✓ Cukup'), h('span', null, t + ' g atau lebih')), kurang = h('button.nilaiT.kurang', { type: 'button', onclick: simpan('kurang') }, h('b', null, '✗ Kurang'), h('span', null, 'Di bawah ' + t + ' g'));
  // Bila beratnya diisi, tombol yang bertentangan dengan angkanya dimatikan.
  const atur = () => { const n = Number(g.value), ada = n > 0, lulus = n >= batasT(); cukup.disabled = ada && !lulus; kurang.disabled = ada && lulus; ket.textContent = !ada ? '' : lulus ? n + ' g termasuk Cukup.' : n + ' g termasuk Kurang.'; };
  dialog('Meja ' + meja, h('p', null, 'Berapa berat dagingnya saja, tanpa campuran?'), h('div.duaNilai', null, cukup, kurang), bidang('Berat daging (gram)', g, 'Boleh dikosongkan. Selisih sampai ' + (t - batasT()) + ' g masih diterima.'), ket);
}
function tahanDialog(meja, ref) {
  dialog('Tahan ' + CONTOH_TIMBANG + ' bungkus Meja ' + meja, h('div.info.salah.besarT', { role: 'alert' }, 'Jangan dibagikan dulu. Daging di bungkus contohnya kurang dari separuh.'),
    h('ol.langkahT', null, ['Pisahkan ' + CONTOH_TIMBANG + ' bungkus terakhir dari meja ini.', 'Minta petugas meja membuka dan menimbang daging setiap bungkus.', 'Keluarkan tulang, lalu tambah daging sampai ' + takaranT() + ' g.', 'Setelah selesai, tekan Sudah diperbaiki di tab ini.'].map(x => h('li', null, x))),
    h('button.tbl', { onclick: () => dlg.close() }, 'Mengerti'), h('button.tbl.polos', { onclick: () => { dlg.close(); buangTimbang(ref); } }, 'Salah ketuk, hapus catatan ini'));
}
/** Catatan yang belum sempat dikirim cukup dibuang dari HP. Yang sudah atau sedang dikirim dihapus lewat server. */
function buangTimbang(ref) {
  const x = AntreTimbang.milik().find(y => y.aksi === 'catatTimbang' && y.data.ref === ref);
  if (x && !x.coba && x.no !== kirimNo) { AntreTimbang.semua().filter(y => y.data.ref === ref && y.username === saya.username).forEach(y => AntreTimbang.hapus(y.no)); gambarTimbang(); } else catatT('hapusTimbang', { ref });
  pesan('Catatan dihapus');
}
function hapusTimbang(x) { dialog('Hapus catatan Meja ' + x.meja + '?', h('p', null, hasilT(x) + ', ' + tgl(x.waktu, 1) + ', ' + x.oleh + '.'), h('button.tbl.bahaya', { onclick: () => { dlg.close(); buangTimbang(x.ref); } }, 'Ya, hapus')); }
function beresTimbang(x) { dialog('Bungkus Meja ' + x.meja + ' sudah diperbaiki?', h('p', null, 'Pastikan ' + CONTOH_TIMBANG + ' bungkusnya sudah ditimbang ulang dan dagingnya minimal ' + takaranT() + ' g.'), h('button.tbl', { onclick: () => { dlg.close(); catatT('beresTimbang', { ref: x.ref }); pesan('Bungkus Meja ' + x.meja + ' boleh dilanjutkan'); } }, 'Ya, sudah diperbaiki')); }
const aturTimbang = () => formulir('Atur meja dan takaran', 'Simpan', async d => { const r = await panggil('aturTimbang', d); urutTimbang++; isiTimbang = r; dlg.close(); gambarTimbang(); pesan('Pengaturan tersimpan'); },
  bidang('Jumlah meja kemas', h('input', { name: 'meja', type: 'number', min: 1, max: 50, required: true, inputmode: 'numeric', value: (isiTimbang && isiTimbang.meja) || 6 })), bidang('Daging paling sedikit per bungkus (gram)', h('input', { name: 'takaran', type: 'number', min: 50, max: 10000, required: true, inputmode: 'numeric', value: takaranT() }), 'Separuh berat bungkus. Untuk bungkus 500 g, isi 250.'));
