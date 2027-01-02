// Kabar daging siap untuk pequrban, dan distribusi daging ke warga, tamu, asatidz, dan pengurus.
const saringSiap = { cari: '', isi: '', lokasi: '', batas: 40 }, pilihSiap = new Set(), JAM_LAMA = 3; // jam sebelum daging yang belum diambil ditandai
let lokasiAkhir = '';
const urusDaging = () => punya('admin', 'panitia', 'daging');
function bersihkanSiap() { pilihSiap.clear(); Object.assign(saringSiap, { cari: '', isi: '', lokasi: '', batas: 40 }); lokasiAkhir = ''; }
const jamSiap = p => Math.floor((Date.now() - new Date(p.siap.waktu)) / 36e5);
const waDaging = p => 'https://wa.me/' + (p.no_hp_notifikasi || p.no_hp) + '?text=' + encodeURIComponent(salamWa(p) + 'Alhamdulillah, daging qurban ID#' + p.id + ' (' + p.kelas + ') *sudah siap diambil* di:\n*' + p.siap.lokasi + '*' + (p.request_daging ? '\n\nBagian daging: ' + p.request_daging : '') + '\n\nMohon segera diambil supaya dagingnya tetap segar, dan sebutkan nomor ID kepada petugas.' + (p.link ? '\n\nPantau di sini:\n' + p.link : '') + '\n\nJazakumullahu khairan.\nPanitia Qurban Yayasan Al-Hanif' + ajakBalas('daging'));
// Teks untuk grup WA sales: hanya nomor ID, dikelompokkan per tempat dan per sales.
function teksGrup(l) {
  const kel = (a, f) => { const m = new Map(); a.forEach(p => { const k = f(p); m.set(k, [...(m.get(k) || []), p]); }); return [...m]; }, id = a => a.map(p => p.id).join(', ');
  return '*Daging sudah siap diambil*\n' + tgl(new Date(), 1) + '\n' + kel(l, p => p.siap.lokasi).map(([t, a]) => '\n*' + t + '*\n' + (a.some(p => p.nama_sales) ? kel(a, p => p.nama_sales || '-').map(([s, b]) => s + ': ' + id(b)).join('\n') : 'ID: ' + id(a))).join('\n') + '\n\nMohon sales mengabari pequrbannya.';
}
function tabSiap() {
  const s = saringSiap, atur = urusDaging(); if (!s.isi) s.isi = atur ? 'belum' : 'siap';
  const semua = data.pesanan.filter(p => p.status !== 'batal' && (p.jatah === 'minta' || p.jatah === 'kosong') && (atur || p.milik)).sort((a, b) => a.id - b.id);
  const st = p => p.diambil ? 'sudah' : p.siap ? 'siap' : 'belum', jml = t => semua.filter(p => st(p) === t).length, lama = semua.filter(p => st(p) === 'siap' && jamSiap(p) >= JAM_LAMA).length;
  [...pilihSiap].forEach(id => semua.some(p => p.id === id && !p.diambil) || pilihSiap.delete(id));
  if (!data.lokasi_daging.includes(s.lokasi)) s.lokasi = '';
  const wadah = h('div', { style: 'display:grid;gap:12px' });
  const kabari = p => ev => { panggil('kabarDaging', { id: p.id }).then(() => { p.siap.waktu_kabar = new Date().toISOString(); p.siap.dikabari_oleh = saya.nama; isiDaftar(); }).catch(() => {}); };
  const batal = p => { const b = h('button.tbl.bahaya', { onclick: () => sibuk(b, 'Menyimpan…', async () => { try { await panggil('batalSiapDaging', { id: p.id }); } catch (e) { if (e.kode === 'SUDAH') { dlg.close(); await muat().catch(() => {}); } throw e; } await selesai('ID#' + p.id + ' dikembalikan ke belum siap'); }) }, 'Ya, belum siap'); dialog('Batalkan tanda siap ID#' + p.id, h('p', null, 'Kabar siap di halaman pequrban juga hilang.' + (p.siap.waktu_kabar ? ' Pequrban ini sudah dikabari, jadi sebaiknya hubungi lagi.' : '')), b); };
  const kartu = p => { const t = st(p), telat = t === 'siap' && jamSiap(p) >= JAM_LAMA, hubungi = bisaWa(p) && (p.milik || punya('admin', 'panitia'));
    return h('div.kartu', null, h('div.baris', { style: 'justify-content:space-between' }, atur && t !== 'sudah' ? h('label.cek', null, h('input', { type: 'checkbox', 'aria-label': 'Pilih ID#' + p.id, checked: pilihSiap.has(p.id), onchange: ev => { ev.target.checked ? pilihSiap.add(p.id) : pilihSiap.delete(p.id); isiDaftar(); } }), h('span.idp', null, p.id)) : h('span.idp', null, p.id), h('span.tanda.st-' + { belum: 'siap', siap: telat ? 'atur' : 'dimuat', sudah: 'terkirim' }[t], null, { belum: 'Belum siap', siap: 'Siap diambil', sudah: 'Sudah diambil' }[t])),
      h('div', null, h('b', null, p.sebutan + ' ' + p.nama_pequrban), h('small', { style: 'display:block' }, p.kelas + (p.grup ? ' · ' + p.grup : '') + (p.pemesan ? ' · pemesan ' + sebutPemesan(p) : '')), h('div', { style: 'overflow-wrap:anywhere' }, '🥩 ' + (p.request_daging || 'Permintaan belum diisi'))),
      t === 'siap' && h('small', null, p.siap.lokasi + ', sejak ' + tgl(p.siap.waktu, 1)), telat && h('div.info.salah', null, 'Sudah ' + jamSiap(p) + ' jam belum diambil.'), t === 'sudah' && h('small', null, 'Diambil ' + tgl(p.diambil.waktu, 1)),
      t === 'siap' && h('small', null, p.siap.waktu_kabar ? 'Dikabari ' + tgl(p.siap.waktu_kabar, 1) + ' (' + p.siap.dikabari_oleh + ')' : 'Pequrban belum dikabari'),
      t === 'siap' && h('div.baris', null, hubungi && h('a.tbl.kecil' + (p.siap.waktu_kabar ? '.polos' : ''), { href: waDaging(p), target: '_blank', rel: 'noopener', onclick: kabari(p) }, p.siap.waktu_kabar ? 'Kabari lagi' : 'Kabari WA'), atur && h('button.tbl.polos.kecil', { onclick: () => batal(p) }, 'Belum siap')));
  };
  function isiDaftar() {
    const c = s.cari.trim().toLowerCase().replace(/^(id)?\s*#\s*/, '');
    const l = semua.filter(p => (c ? Number(p.id) === Number(c) || (namaCari(p) + ' ' + p.kelas + ' ' + p.grup).toLowerCase().includes(c) : st(p) === s.isi) && (!s.lokasi || (p.siap && p.siap.lokasi === s.lokasi)));
    if (s.isi === 'siap' && !c) l.sort((a, b) => new Date(a.siap.waktu) - new Date(b.siap.waktu)); // yang paling lama menunggu di atas
    const n = pilihSiap.size, ke = pilihan('lokasi', [['', 'Pilih tempat'], ...data.lokasi_daging], lokasiAkhir, { 'aria-label': 'Tempat pengambilan', onchange: ev => { lokasiAkhir = ev.target.value; } }), otomatis = h('input', { type: 'checkbox' });
    const b = h('button.tbl', { onclick: () => ke.value ? sibuk(b, 'Menyimpan…', async () => { try { await panggil('siapDaging', { ids: [...pilihSiap], lokasi: ke.value, kabari: otomatis.checked }); } catch (e) { if (e.kode === 'SUDAH') await muat().catch(() => {}); throw e; } pilihSiap.clear(); await selesai(n + ' pesanan ditandai siap diambil'); }) : pesan('Pilih dulu tempatnya', 'salah') }, 'Siap diambil');
    wadah.replaceChildren(l.length ? h('div.petakFoto', null, l.slice(0, s.batas).map(kartu)) : h('div.kartu.kosong', null, !semua.length ? 'Belum ada pequrban yang minta bagian daging.' : 'Tidak ada yang cocok dengan pilihan ini.'),
      l.length > s.batas ? h('button.tbl.polos', { onclick: () => { s.batas += 40; isiDaftar(); } }, 'Tampilkan lebih banyak') : '',
      n ? h('div.aksiSapi', null, h('b', null, n + ' dipilih'), ke, data.wa_aktif && h('label.cek', null, otomatis, 'Kirim WA otomatis ke pequrban'), b, h('button.tbl.polos', { onclick: () => { pilihSiap.clear(); isiDaftar(); } }, 'Batal')) : '');
  }
  isiDaftar(); const ubah = k => ev => { s[k] = ev.target.value; s.batas = 40; isiDaftar(); };
  return [h('div.angkaKecil', null, [['Belum siap', jml('belum')], ['Siap, belum diambil', jml('siap')], ['Lebih dari ' + JAM_LAMA + ' jam', lama], ['Sudah diambil', jml('sudah')]].map(([a, b]) => h('div.kartu', null, h('small', null, a), h('b', null, b)))),
    atur && h('div.baris', null, h('button.tbl.kecil', { onclick: () => pindai('siap') }, '📷 Scan label'), jml('siap') > 0 && h('button.tbl.polos.kecil', { onclick: () => salin(teksGrup(semua.filter(p => st(p) === 'siap')), 'Kabar untuk grup sales disalin') }, 'Salin kabar untuk grup sales'), punya('admin', 'panitia') && h('button.tbl.polos.kecil', { onclick: formLokasi }, 'Atur tempat pengambilan')),
    h('div.kartu.saringKalung', null, bidang('Cari', h('input', { type: 'search', placeholder: 'ID, nama, atau kode sapi', value: s.cari, oninput: ubah('cari') })), bidang('Tampilkan', pilihan('', [['belum', 'Belum siap'], ['siap', 'Siap, belum diambil'], ['sudah', 'Sudah diambil']], s.isi, { onchange: ubah('isi') })), bidang('Tempat', pilihan('', [['', 'Semua tempat'], ...data.lokasi_daging], s.lokasi, { onchange: ubah('lokasi') }))), wadah].filter(Boolean);
}
const formLokasi = () => formulir('Tempat pengambilan daging', 'Simpan', async d => { await panggil('aturLokasi', d); await selesai('Tempat pengambilan tersimpan'); }, bidang('Satu baris satu tempat', h('textarea', { name: 'lokasi', rows: 4, required: true }, data.lokasi_daging.join('\n')), 'Tampil di pesan dan halaman pequrban. Jam ambilnya boleh ikut ditulis, contoh: Serambi Masjid MIAN (14.00-17.00).'));

const KELOMPOK_BAGI = ['Warga dan RT', 'Instansi', 'Tamu', 'Asatidz', 'Pengurus yayasan', 'Panitia', 'Lainnya'], JENIS_BAGI = { b_sapi: 'Bungkus sapi', b_domba: 'Bungkus domba', b_utuh: 'Hewan utuh (ekor)' }, saringBagi = { cari: '', kelompok: '', isi: 'belum' };
let isiBagi = null, siapaBagi = '';
const jumlahBagi = (l, k) => l.reduce((t, x) => t + x[k], 0), kunciBagi = Object.keys(JENIS_BAGI);
const uraiBagi = x => kunciBagi.filter(k => x[k]).map(k => x[k] + ' ' + { b_sapi: 'bungkus sapi', b_domba: 'bungkus domba', b_utuh: 'ekor utuh' }[k]).join(', ') || 'belum ditentukan';
const sisaBagi = p => Object.fromEntries(kunciBagi.map(k => [k, Math.max(0, p[k] - jumlahBagi(p.serah, k))]));
const beresBagi = p => p.serah.length > 0 && !kunciBagi.some(k => sisaBagi(p)[k]);
const angkaBagi = (nilai, kunci = kunciBagi) => h('div.tigaAngka', null, kunci.map(k => bidang(JENIS_BAGI[k], h('input', { name: k, type: 'number', min: 0, max: 100000, inputmode: 'numeric', value: nilai[k] || '' }))));
function tabBagi() {
  if (siapaBagi !== saya.username) { isiBagi = null; siapaBagi = saya.username; }
  const wadah = h('div', { style: 'display:grid;gap:14px' }, h('p.kosong', null, 'Memuat…')), susun = d => { isiBagi = d; wadah.replaceChildren(...badanBagi(d, susun).filter(Boolean)); };
  if (isiBagi) susun(isiBagi);
  panggil('dataBagi').then(d => { if (!dlg.open || !isiBagi) susun(d); }).catch(e => { if (e.kode === 'SESI') return keluar(); if (!isiBagi) wadah.replaceChildren(h('div.info.salah', null, e.message)); });
  return [wadah];
}
function badanBagi(d, susun) {
  const kelola = punya('admin', 'panitia'), s = saringBagi, serah = d.penerima.flatMap(p => p.serah), kosong = KELOMPOK_BAGI.slice(0, 5).filter(k => !d.penerima.some(p => p.kelompok === k)), daftar = h('div', { style: 'display:grid;gap:12px' });
  const kirim = async (aksi, x, teks) => { susun(await panggil(aksi, x)); if (dlg.open) dlg.close(); pesan(teks); };
  const hapus = (jenis, id, judul, teks) => { const b = h('button.tbl.bahaya', { onclick: () => sibuk(b, 'Menghapus…', () => kirim('hapusBagi', { jenis, id }, 'Catatan dihapus')) }, 'Ya, hapus'); dialog(judul, h('p', null, teks), b); };
  const formPenerima = p => { const f = formulir(p ? 'Ubah penerima' : 'Tambah penerima', 'Simpan', x => kirim('simpanPenerima', Object.assign({ id_penerima: p && p.id_penerima }, x), 'Penerima tersimpan'), bidang('Kelompok', pilihan('kelompok', [['', 'Pilih'], ...KELOMPOK_BAGI], p ? p.kelompok : s.kelompok, { required: true })),
      p ? bidang('Nama', h('input', { name: 'nama', required: true, maxlength: 80, value: p.nama })) : bidang('Nama', h('textarea', { name: 'nama', required: true, rows: 3 }), 'Boleh beberapa sekaligus, satu baris satu nama. Rencananya disamakan.'), h('b', null, 'Rencana untuk tiap nama'), angkaBagi(p || {}),
      bidang('Penanggung jawab', h('input', { name: 'pj', maxlength: 60, value: p ? p.pj : '' }), 'Boleh dikosongkan.'), bidang('Keterangan', h('input', { name: 'keterangan', maxlength: 200, value: p ? p.keterangan : '' }), 'Boleh dikosongkan.'));
    if (p) f.append(h('button.tbl.bahaya', { type: 'button', onclick: () => hapus('penerima', p.id_penerima, 'Hapus ' + p.nama, 'Penerima ini dihapus dari daftar.') }, 'Hapus penerima')); };
  const formSerah = p => { const ref = acak(); formulir('Serahkan ke ' + p.nama, 'Simpan', x => kirim('catatSerah', Object.assign({ id_penerima: p.id_penerima, ref_klien: ref }, x), 'Penyerahan tercatat'), h('p', null, 'Rencana: ' + uraiBagi(p) + (p.serah.length ? '. Sudah diserahkan: ' + uraiBagi(Object.fromEntries(kunciBagi.map(k => [k, jumlahBagi(p.serah, k)]))) : '') + '.'), angkaBagi(sisaBagi(p)),
      bidang('Diterima oleh', h('input', { name: 'penerima', required: true, maxlength: 80, value: /^(Tamu|Asatidz|Pengurus yayasan|Panitia)$/.test(p.kelompok) ? p.nama : '' })), bidang('Keterangan', h('input', { name: 'keterangan', maxlength: 200 }), 'Boleh dikosongkan.')); };
  const formBungkus = () => { const ref = acak(); formulir('Catat bungkusan jadi', 'Simpan', x => kirim('catatBungkus', Object.assign({ ref_klien: ref }, x), 'Bungkusan tercatat'), h('p', null, 'Isi jumlah yang baru selesai saja, bukan total. Bungkusan pesanan pequrban tidak dihitung di sini.'), angkaBagi({}, ['b_sapi', 'b_domba']), bidang('Keterangan', h('input', { name: 'keterangan', maxlength: 200 }), 'Boleh dikosongkan, contoh: meja 1.')); };
  const kartu = p => h('div.kartu.penerima1' + (beresBagi(p) ? '.beres' : ''), null, h('div.baris', { style: 'justify-content:space-between' }, h('b', null, p.nama), h('span.tanda.st-' + (beresBagi(p) ? 'terkirim' : p.serah.length ? 'dimuat' : 'siap'), null, beresBagi(p) ? 'Sudah menerima' : p.serah.length ? 'Baru sebagian' : 'Belum menerima')),
    h('small', null, p.kelompok + (p.pj ? ' · PJ ' + p.pj : '') + (p.keterangan ? ' · ' + p.keterangan : '')), h('div', null, 'Rencana: ' + uraiBagi(p)),
    p.serah.map(x => h('div.baris', { style: 'justify-content:space-between' }, h('small', null, '✓ ' + uraiBagi(x) + ', diterima ' + x.penerima + ', ' + tgl(x.waktu, 1) + ' (' + x.oleh + ')' + (x.keterangan ? ' · ' + x.keterangan : '')), h('button.tbl.polos.kecil', { onclick: () => hapus('serah', x.id_serah, 'Batalkan penyerahan', p.nama + ': ' + uraiBagi(x) + '. Catatannya dihapus dari hitungan.') }, 'Batalkan'))),
    h('div.baris', null, h('button.tbl.kecil' + (beresBagi(p) ? '.polos' : ''), { onclick: () => formSerah(p) }, beresBagi(p) ? 'Tambah lagi' : 'Serahkan'), kelola && h('button.tbl.polos.kecil', { onclick: () => formPenerima(p) }, 'Ubah')));
  function isiDaftar() {
    const c = s.cari.trim().toLowerCase(), l = d.penerima.filter(p => (!c || (p.nama + ' ' + p.pj).toLowerCase().includes(c)) && (!s.kelompok || p.kelompok === s.kelompok) && (c || s.isi === 'semua' || beresBagi(p) === (s.isi === 'sudah'))).sort((a, b) => KELOMPOK_BAGI.indexOf(a.kelompok) - KELOMPOK_BAGI.indexOf(b.kelompok) || a.nama.localeCompare(b.nama, 'id'));
    daftar.replaceChildren(l.length ? h('div.petakFoto', null, l.map(kartu)) : h('div.kartu.kosong', null, !d.penerima.length ? 'Belum ada penerima.' : s.isi === 'belum' && !c && !s.kelompok ? 'Semua penerima sudah menerima.' : 'Tidak ada yang cocok dengan pilihan ini.'));
  }
  isiDaftar(); const ubah = k => ev => { s[k] = ev.target.value; isiDaftar(); };
  const kupon = d.kupon || [], dariKupon = (k, f) => kupon.reduce((t, x) => t + (x[k] || 0) * f(x), 0);
  const baris = k => { const siap = jumlahBagi(d.bungkus, k), r = jumlahBagi(d.penerima, k) + dariKupon(k, x => x.dipakai + x.belum), b = jumlahBagi(serah, k) + dariKupon(k, x => x.dipakai), utuh = k === 'b_utuh'; return h('tr', null, h('td', null, JENIS_BAGI[k]), h('td.angka', null, angka(r)), h('td.angka', null, utuh ? '-' : angka(siap)), h('td.angka', null, angka(b)), h('td.angka', null, utuh ? '-' : siap - b < 0 ? h('span.minus', null, siap - b) : angka(siap - b)), h('td.angka', null, angka(d.penerima.reduce((t, p) => t + sisaBagi(p)[k], 0) + dariKupon(k, x => x.belum)))); };
  return [h('div.baris', null, h('button.tbl', { onclick: formBungkus }, 'Catat bungkusan jadi'), kelola && h('button.tbl.polos', { onclick: () => formPenerima() }, 'Tambah penerima'), d.penerima.length > 0 && h('button.tbl.polos', { onclick: () => { cetakBagi = true; siapkanBagi(); print(); } }, 'Cetak daftar')),
    kelola && kosong.length > 0 && h('div.info', null, 'Belum ada penerima di kelompok: ' + kosong.join(', ') + '.'),
    h('section.kartu', null, h('h2', null, 'Hitungan bungkusan'), h('div.gulir', null, h('table.rekap', null, h('thead', null, h('tr', null, ['', 'Rencana', 'Sudah dibungkus', 'Sudah diserahkan', 'Sisa di tempat', 'Belum diserahkan'].map((k, i) => h('th' + (i ? '.angka' : ''), null, k)))), h('tbody', null, kunciBagi.map(baris)))), h('small', null, 'Tidak termasuk jatah pesanan pequrban. "Domba" mencakup kambing.' + (kupon.length ? ' Kupon warga sudah ikut dihitung: ' + kupon.reduce((t, x) => t + x.dipakai, 0) + ' ditukar, ' + kupon.reduce((t, x) => t + x.belum, 0) + ' belum.' : '')),
      d.bungkus.length > 0 && h('details', null, h('summary', null, d.bungkus.length + ' catatan bungkusan'), h('ul.anggota', { style: 'margin-top:10px' }, d.bungkus.map(x => h('li.baris', { style: 'justify-content:space-between' }, h('span', null, uraiBagi(x), h('small', null, tgl(x.waktu, 1) + ', ' + x.oleh + (x.keterangan ? ' · ' + x.keterangan : ''))), h('button.tbl.polos.kecil', { onclick: () => hapus('bungkus', x.id_bungkus, 'Hapus catatan bungkusan', uraiBagi(x) + ', ' + tgl(x.waktu, 1) + '.') }, 'Hapus')))))),
    d.neraca && kartuNeraca(d),
    h('div.kartu.saringKalung', null, bidang('Cari', h('input', { type: 'search', placeholder: 'Nama atau penanggung jawab', value: s.cari, oninput: ubah('cari') })), bidang('Kelompok', pilihan('', [['', 'Semua kelompok'], ...KELOMPOK_BAGI], s.kelompok, { onchange: ubah('kelompok') })), bidang('Tampilkan', pilihan('', [['belum', 'Belum lengkap'], ['sudah', 'Sudah menerima'], ['semua', 'Semua']], s.isi, { onchange: ubah('isi') }))), daftar];
}
/** Neraca daging: berat hasil dari tab Tahapan hewan dikurangi yang sudah keluar. Tulang tidak dihitung karena bukan isi bungkus. */
function kartuNeraca(d) {
  const J = ['sapi', 'domba'], n = d.neraca, hasil = j => n[j].kg.daging + n[j].kg.tetelan + n[j].kg.jeroan, sisa = j => hasil(j) - n[j].pequrban - n[j].warga, kg = x => Math.abs(x) < .005 ? '-' : kgBerat(x), baris = (nama, f, tebal) => h('tr' + (tebal ? '.tebal' : ''), null, h('td', null, nama), J.map(j => { const v = f(j); return h('td.angka', null, v < -.005 ? h('span.minus', null, kg(v)) : kg(v)); }));
  const kurang = J.reduce((t, j) => t + n[j].disembelih - n[j].ditimbang, 0), lepas = n.sapi.lepas + n.domba.lepas, ada = J.some(j => n[j].ditimbang);
  return h('section.kartu', null, h('h2', null, 'Daging yang belum dibagikan'), !ada ? h('p', null, 'Belum ada berat yang dicatat. Isi lewat menu Tahapan hewan, tombol "Catat berat".') : [
    h('div.gulir', null, h('table.rekap', null, h('thead', null, h('tr', null, ['', 'Sapi', 'Domba dan kambing'].map((k, i) => h('th' + (i ? '.angka' : ''), null, k)))), h('tbody', null, baris('Daging', j => n[j].kg.daging), baris('Tetelan dan lemak', j => n[j].kg.tetelan), baris('Jeroan', j => n[j].kg.jeroan), baris('Diambil pequrban', j => n[j].pequrban), baris('Diserahkan ke warga dan penerima lain', j => n[j].warga), baris('Belum dibagikan', sisa, true), baris('Jatah pequrban yang belum diambil', j => n[j].menunggu), baris('Tulang, di luar hitungan', j => n[j].kg.tulang)))),
    h('p', null, J.filter(j => sisa(j) - n[j].menunggu >= d.bungkus_kg).map(j => 'Setelah jatah pequrban disisihkan, sisa ' + (j === 'sapi' ? 'sapi' : 'domba dan kambing') + ' cukup untuk sekitar ' + Math.floor((sisa(j) - n[j].menunggu) / d.bungkus_kg + 1e-6).toLocaleString('id-ID') + ' bungkus.').join(' ')),
    kurang > 0 && h('div.info', null, kurang + ' hewan sudah disembelih tetapi beratnya belum dicatat, jadi sisa sebenarnya lebih banyak.')],
    h('small', null, 'Satu bungkus dihitung ' + kgBerat(d.bungkus_kg) + '.' + (lepas ? ' ' + lepas + ' permintaan pequrban tidak bisa dihitung penuh, misalnya paha atau yang belum diisi.' : '')));
}
let cetakBagi = false;
function siapkanBagi() {
  if (!saya || tab !== 'bagi' || !cetakBagi || !isiBagi) return; $('#cetak')?.remove();
  document.body.append(h('div', { id: 'cetak' }, h('style', null, '@page{size:A4 portrait;margin:12mm}'), h('div.cetakRekap', null, h('h1', null, 'Distribusi daging qurban ' + saya.tahun), h('p', null, 'Yayasan Al-Hanif Cilegon · dicetak ' + tgl(new Date(), 1)),
    KELOMPOK_BAGI.map(k => [k, isiBagi.penerima.filter(p => p.kelompok === k).sort((a, b) => a.nama.localeCompare(b.nama, 'id'))]).filter(([, l]) => l.length).map(([k, l]) => [h('h2', null, k), h('table.rekap.cetakBagi', null, h('thead', null, h('tr', null, ['Nama', 'Rencana', 'Sudah diterima', 'Tanda terima'].map(x => h('th', null, x)))),
      h('tbody', null, l.map(p => h('tr', null, h('td', null, p.nama), h('td', null, uraiBagi(p)), h('td', null, p.serah.map(x => uraiBagi(x)).join('; ')), h('td.ttd')))))]))));
}
addEventListener('beforeprint', siapkanBagi); addEventListener('afterprint', () => { cetakBagi = false; });
