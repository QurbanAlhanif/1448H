// Papan pengiriman hewan: dibagi per mobil, lalu ditandai dimuat dan terkirim. Yang belum terkirim selalu tampil paling atas.
const STATUS_KIRIM = { atur: 'Belum ada mobil', siap: 'Belum dimuat', dimuat: 'Di jalan', terkirim: 'Terkirim' }, URUT_KIRIM = ['atur', 'siap', 'dimuat', 'terkirim'];
const saringKirim = { cari: '', mobil: '', waktu: '', isi: 'belum', batas: 40 }, pilihKirim = new Set(), KUNCI_MOBIL = 'qurban-mobil-' + CFG.TAHUN;
const statusKirim = p => p.kirim.status || (p.kirim.mobil ? 'siap' : 'atur');
const aturKirim = () => punya('admin', 'panitia', 'pengiriman'), sopirSaja = () => punya('pengiriman') && !punya('admin', 'panitia');
const teksKirim = k => k.status === 'terkirim' ? 'Diterima ' + k.penerima + ', ' + tgl(k.waktu_kirim, 1) + (k.nama_mobil ? ' (' + k.nama_mobil + ')' : '') : k.status === 'dimuat' ? 'Di jalan sejak ' + tgl(k.waktu_muat, 1) + ', ' + k.nama_mobil : k.nama_mobil ? k.nama_mobil + ', belum dimuat' : '';
function bersihkanKirim() { pilihKirim.clear(); let m = ''; try { if (sopirSaja()) m = localStorage.getItem(KUNCI_MOBIL) || ''; } catch (e) {} Object.assign(saringKirim, { cari: '', mobil: m, waktu: '', isi: 'belum', batas: 40 }); }
// Pesanan kirim lain dengan nomor WhatsApp yang sama: biasanya satu pequrban yang memesan lebih dari satu.
const sekeluarga = p => { const no = q => q.hp_id || [q.no_hp, q.no_hp_notifikasi].filter(Boolean); return data.pesanan.filter(q => q.id !== p.id && q.kirim && q.status !== 'batal' && no(q).some(n => no(p).includes(n))); };
function waKirim(p) {
  const k = p.kirim, m = data.mobil.find(x => x.id_mobil === k.mobil) || {};
  return 'https://wa.me/' + (p.no_hp_notifikasi || p.no_hp) + '?text=' + encodeURIComponent(salamWa(p) + (k.status === 'terkirim'
    ? 'Alhamdulillah, hewan qurban ID#' + p.id + ' (' + p.kelas + ') sudah sampai dan diterima oleh ' + k.penerima + ' pada ' + tgl(k.waktu_kirim, 1) + ' WIB.'
    : 'Hewan qurban ID#' + p.id + ' (' + p.kelas + ') sedang diantar ke:\n' + p.alamat_kirim + '\n\nMohon ada yang menerima di lokasi.' + (m.sopir ? '\nPengantar: ' + m.sopir + (m.no_wa ? ', wa.me/' + m.no_wa : '') : '')) + (p.link ? '\n\nPantau di sini:\n' + p.link : '') + '\n\nJazakumullahu khairan.\nPanitia Qurban Yayasan Al-Hanif' + ajakBalas(k.status === 'terkirim' ? 'sampai' : 'antar'));
}
async function tandaiKirim(p, ke, isi) {
  try { await panggil('tandaiKirim', Object.assign({ id: p.id, ke, dari: p.kirim.status }, isi)); }
  catch (e) { if (e.kode === 'SUDAH') { if (dlg.open) dlg.close(); await muat().catch(() => {}); } throw e; }
  await selesai('ID#' + p.id + ({ dimuat: ' ditandai sudah dimuat', terkirim: ' ditandai terkirim', gagal: ' dicatat gagal diantar dan kembali ke daftar belum dimuat', hapusGagal: ': catatan gagal kirimnya dihapus' }[ke] || ' dikembalikan ke status sebelumnya'));
  const q = ke === 'terkirim' && data.pesanan.find(x => x.id === p.id); if (q && !q.foto.kirim && bolehFoto(q, 'kirim')) { formFoto(q, 'kirim'); wajibFoto(q, 'kirim'); } // langsung difoto selagi di lokasi
}
const daftarLain = l => h('ul.anggota', null, l.map(q => h('li', null, 'ID#' + q.id + ' ' + q.nama_pequrban, h('small', null, q.kelas + ' · ' + STATUS_KIRIM[statusKirim(q)] + (q.kirim.nama_mobil ? ' · ' + q.kirim.nama_mobil : '')))));
function formTerkirim(p) {
  const lain = sekeluarga(p).filter(q => q.kirim.status !== 'terkirim');
  formulir('Terkirim ID#' + p.id, 'Simpan', d => tandaiKirim(p, 'terkirim', d), h('p', null, p.kelas + ' untuk ' + p.sebutan + ' ' + p.nama_pequrban),
    lain.length > 0 && h('div.info', null, h('b', null, 'Pequrban ini masih punya hewan yang belum terkirim'), daftarLain(lain)),
    bidang('Nama penerima', h('input', { name: 'penerima', required: true, maxlength: 80, value: (p.kirim.tujuan && p.kirim.tujuan.nama) || '' }), 'Orang yang menerima hewannya di lokasi. Namanya tampil di halaman pequrban.'), bidang('Keterangan', h('input', { name: 'keterangan', maxlength: 200 }), 'Boleh dikosongkan.'));
}
function batalKirim(p) {
  const b = h('button.tbl.bahaya', { onclick: () => sibuk(b, 'Menyimpan…', () => tandaiKirim(p, 'batal')) }, 'Ya, batalkan');
  dialog('Batalkan tanda ID#' + p.id, h('p', null, p.kirim.status === 'terkirim' ? 'Tanda terkirim dan nama penerimanya akan dihapus.' : 'Hewan ini akan kembali ke daftar belum dimuat.'), b);
}
function formMobil(m) {
  const f = formulir(m ? 'Ubah mobil' : 'Tambah mobil', 'Simpan', async d => { await panggil('aturMobil', { id_mobil: m && m.id_mobil, nama: d.nama, sopir: d.sopir, no_wa: d.no_wa, aktif: f.elements.aktif.checked }); await muat(); daftarMobil(); pesan('Mobil tersimpan'); },
    bidang('Nama mobil', h('input', { name: 'nama', required: true, maxlength: 40, value: m ? m.nama : '', placeholder: 'Contoh: Mobil 1' })), bidang('Pengantar', h('input', { name: 'sopir', maxlength: 60, value: m ? m.sopir : '' })),
    bidang('WhatsApp pengantar', h('input', { name: 'no_wa', type: 'tel', value: m ? m.no_wa : '' }), 'Boleh dikosongkan. Dicantumkan di pesan "sedang diantar".'), h('label.cek', null, h('input', { type: 'checkbox', name: 'aktif', checked: m ? m.aktif : true }), 'Masih dipakai'));
}
function daftarMobil() {
  dialog('Mobil pengiriman', data.mobil.length ? h('ul.anggota', null, data.mobil.map(m => h('li.baris', { style: 'justify-content:space-between' }, h('span', null, h('b', null, m.nama), h('small', null, [m.sopir, m.no_wa, !m.aktif && 'tidak dipakai'].filter(Boolean).join(' · '))), h('button.tbl.polos.kecil', { onclick: () => formMobil(m) }, 'Ubah')))) : h('p', null, 'Belum ada mobil.'), h('button.tbl', { onclick: () => formMobil() }, 'Tambah mobil'));
}
function tabKirim() {
  const s = saringKirim, atur = aturKirim(), luas = punya('admin', 'panitia', 'pengiriman', 'keuangan');
  const semua = data.pesanan.filter(p => p.status !== 'batal' && p.kirim && (luas || p.milik)), jml = (l, t) => l.filter(p => statusKirim(p) === t).length;
  [...pilihKirim].forEach(id => semua.some(p => p.id === id && p.kirim.status !== 'terkirim') || pilihKirim.delete(id));
  if (s.mobil && s.mobil !== '-' && !data.mobil.some(m => m.id_mobil === s.mobil)) s.mobil = '';
  const wadah = h('div', { style: 'display:grid;gap:12px' });
  const kartu = p => {
    const k = p.kirim, t = statusKirim(p), peta = urlAman(p.link_maps), lain = sekeluarga(p).filter(q => q.kirim.status !== 'terkirim' || k.status !== 'terkirim');
    const judul = [h('span.idp', null, p.id), h('span.tanda.st-' + t, null, STATUS_KIRIM[t])];
    return h('div.kartu', null, atur && t !== 'terkirim' ? h('div.baris', { style: 'justify-content:space-between' }, h('label.cek', null, h('input', { type: 'checkbox', 'aria-label': 'Pilih ID#' + p.id, checked: pilihKirim.has(p.id), onchange: ev => { ev.target.checked ? pilihKirim.add(p.id) : pilihKirim.delete(p.id); isiDaftar(); } }), judul[0]), judul[1]) : h('div.baris', { style: 'justify-content:space-between' }, judul),
      h('div', null, h('b', null, p.sebutan + ' ' + p.nama_pequrban), h('small', { style: 'display:block' }, p.kelas + (p.area && !p.kirim.status ? ' · ' + teksArea(p).toLowerCase() : '') + (p.tgl_kirim ? ' · kirim ' + p.tgl_kirim : '') + (p.waktu_label ? '' : ' · belum dikalungi')), p.pemesan && h('small', { style: 'display:block' }, 'Pemesan: ' + sebutPemesan(p)), p.kirim.tujuan && h('small', { style: 'display:block' }, 'Penerima: ' + [p.kirim.tujuan.nama, p.kirim.tujuan.no_hp && hpLokal(p.kirim.tujuan.no_hp)].filter(Boolean).join(', ')), h('div.alamatKirim', null, p.alamat_kirim || '-'), p.catatan && h('small', { style: 'display:block' }, 'Catatan: ' + p.catatan)),
      (k.mobil || k.status) && h('small', null, teksKirim(k) + (k.keterangan ? '. ' + k.keterangan : '')),
      k.status !== 'terkirim' && infoGagal(p, atur),
      lain.length > 0 && k.status !== 'terkirim' && h('div.info', null, h('b', null, 'Nomor WA yang sama punya ' + lain.length + ' hewan lain'), daftarLain(lain.slice(0, 5))),
      !k.status && p.foto.kirim && h('div.info', null, 'Foto pengiriman sudah ada, tetapi belum ditandai terkirim.'),
      h('div.baris', null, atur && t === 'siap' && h('button.tbl.kecil', { onclick: () => formMuat(p) }, 'Sudah dimuat'), atur && t === 'dimuat' && h('button.tbl.kecil', { onclick: () => formTerkirim(p) }, 'Terkirim'), atur && t === 'dimuat' && h('button.tbl.polos.kecil', { onclick: () => formGagal(p) }, 'Gagal diantar'),
        atur && k.status && !p.foto.kirim && h('button.tbl.kecil', { onclick: () => formFoto(p, 'kirim') }, 'Ambil foto'), k.status && bisaWa(p) && h('a.tbl.polos.kecil', { href: waKirim(p), target: '_blank', rel: 'noopener' }, 'Kabari WA'),
        peta && t !== 'terkirim' && h('a.tbl.polos.kecil', { href: peta, target: '_blank', rel: 'noopener noreferrer' }, 'Peta'), !k.status && bisaWa(p) && h('a.tbl.polos.kecil', { href: 'https://wa.me/' + (p.no_hp_notifikasi || p.no_hp), target: '_blank', rel: 'noopener' }, 'Chat WA'), t !== 'terkirim' && k.tujuan && k.tujuan.no_hp && !p.hp_samar && h('a.tbl.polos.kecil', { href: 'https://wa.me/' + k.tujuan.no_hp, target: '_blank', rel: 'noopener' }, 'Chat penerima'),
        atur && t === 'siap' && p.foto.kirim && h('button.tbl.polos.kecil', { onclick: () => formTerkirim(p) }, 'Terkirim'), atur && k.status && h('button.tbl.polos.kecil', { onclick: () => batalKirim(p) }, 'Batalkan')));
  };
  function isiDaftar() {
    const c = s.cari.trim().toLowerCase().replace(/^(id)?\s*#\s*/, '');
    const l = semua.filter(p => (!c || Number(p.id) === Number(c) || (namaCari(p) + ' ' + p.alamat_kirim + ' ' + p.kelas).toLowerCase().includes(c)) && (!s.mobil || (s.mobil === '-' ? !p.kirim.mobil : p.kirim.mobil === s.mobil)) && (!s.waktu || p.tgl_kirim === s.waktu) && (c || s.isi === 'semua' || (p.kirim.status === 'terkirim') === (s.isi === 'terkirim')))
      .sort((a, b) => URUT_KIRIM.indexOf(statusKirim(a)) - URUT_KIRIM.indexOf(statusKirim(b)) || a.id - b.id);
    const n = pilihKirim.size, ke = pilihan('mobil', [['', 'Pilih mobil'], ...data.mobil.filter(m => m.aktif).map(m => [m.id_mobil, m.nama + (m.sopir ? ' (' + m.sopir + ')' : '')]), ['-', 'Keluarkan dari mobil']], '', { 'aria-label': 'Mobil tujuan' });
    const b = h('button.tbl', { onclick: () => ke.value ? sibuk(b, 'Menyimpan…', async () => { await panggil('aturKirim', { ids: [...pilihKirim], mobil: ke.value === '-' ? '' : ke.value }); pilihKirim.clear(); await selesai(n + ' hewan ' + (ke.value === '-' ? 'dikeluarkan dari mobil' : 'dibagi ke ' + data.mobil.find(m => m.id_mobil === ke.value).nama)); }) : pesan('Pilih dulu mobilnya', 'salah') }, 'Simpan');
    wadah.replaceChildren(l.length ? h('div.petakFoto', null, l.slice(0, s.batas).map(kartu)) : h('div.kartu.kosong', null, !semua.length ? 'Belum ada hewan yang dikirim.' : s.isi === 'belum' && !c && !s.mobil && !s.waktu ? 'Semua hewan sudah terkirim.' : 'Tidak ada yang cocok dengan pilihan ini.'),
      l.length > s.batas ? h('button.tbl.polos', { onclick: () => { s.batas += 40; isiDaftar(); } }, 'Tampilkan lebih banyak') : '',
      n ? h('div.aksiSapi', null, h('b', null, n + ' dipilih'), ke, b, h('button.tbl.polos', { onclick: () => { pilihKirim.clear(); isiDaftar(); } }, 'Batal')) : '');
  }
  isiDaftar();
  const ubah = k => ev => { s[k] = ev.target.value; s.batas = 40; if (k === 'mobil' && sopirSaja()) try { localStorage.setItem(KUNCI_MOBIL, s.mobil); } catch (e) {} isiDaftar(); };
  const per = data.mobil.map(m => [m, semua.filter(p => p.kirim.mobil === m.id_mobil)]).filter(([, l]) => l.length);
  return [h('div.angkaKecil', null, URUT_KIRIM.map(t => h('div.kartu', null, h('small', null, STATUS_KIRIM[t]), h('b', null, jml(semua, t))))),
    (atur || per.length > 0) && h('div.kartu', null, h('div.baris', { style: 'justify-content:space-between' }, h('h2', null, 'Per mobil'), h('div.baris', null, atur && per.length > 0 && h('button.tbl.polos.kecil', { onclick: formSurat }, 'Surat jalan'), atur && h('button.tbl.polos.kecil', { onclick: daftarMobil }, 'Atur mobil'))),
      per.length ? h('ul.anggota', null, per.map(([m, l]) => h('li', null, h('b', null, m.nama + (m.sopir ? ' (' + m.sopir + ')' : '')), h('small', null, jml(l, 'siap') + ' belum dimuat · ' + jml(l, 'dimuat') + ' di jalan · ' + jml(l, 'terkirim') + ' terkirim')))) : h('p', null, data.mobil.length ? 'Centang hewan di bawah, lalu pilih mobilnya.' : 'Tambahkan mobil dulu, lalu centang hewan di bawah dan pilih mobilnya.')),
    h('div.kartu.saringKalung', null, bidang('Cari', h('input', { type: 'search', placeholder: 'ID, nama, atau alamat', value: s.cari, oninput: ubah('cari') })),
      bidang('Mobil', pilihan('', [['', 'Semua mobil'], ['-', 'Belum ada mobil'], ...data.mobil.map(m => [m.id_mobil, m.nama])], s.mobil, { onchange: ubah('mobil') })),
      bidang('Waktu kirim', pilihan('', [['', 'Semua'], 'H-2', 'H-1'], s.waktu, { onchange: ubah('waktu') })), bidang('Tampilkan', pilihan('', [['belum', 'Belum terkirim'], ['terkirim', 'Sudah terkirim'], ['semua', 'Semua']], s.isi, { onchange: ubah('isi') }))), wadah].filter(Boolean);
}
