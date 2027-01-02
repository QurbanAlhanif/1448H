// Dua ceklis penyerahan: daging (panitia pembagian daging) dan hewan yang diambil sendiri di kandang (sales pemiliknya atau petugas kandang).
const saringDaging = { cari: '', isi: 'belum', batas: 30 }, saringJemput = { cari: '', isi: 'belum', batas: 30 };
const tabCeklis = () => [h('div', null, h('button.tbl', { onclick: () => pindai('ambil') }, '📷 Scan label')), ...ceklis({ s: saringDaging, aksi: 'tandaiDaging', kunci: 'diambil', nama: 'daging', ikon: '🥩', isi: p => p.request_daging || 'Permintaan belum diisi',
  milik: p => !!p.jatah, perlu: p => p.jatah === 'minta' || (p.jatah === 'kosong' && !!p.diambil), // yang belum diisi permintaannya ikut dihitung setelah diambil
  centang: p => p.jatah !== 'sedekah', batal: () => true, tanpa: 'Tidak minta daging', placeholder: 'ID, nama, atau kode sapi',
  info: l => { const n = l.filter(p => p.jatah === 'kosong' && !p.diambil).length; return n ? n + ' pesanan belum diisi permintaan dagingnya. Lihat di pilihan "Tidak minta daging".' : ''; } })];
function tabJemput() {
  const boleh = p => punya('kandang') || (p.milik && punya('sales')), semua = punya('admin', 'panitia', 'kandang');
  return ceklis({ s: saringJemput, aksi: 'tandaiHewan', kunci: 'hewan_diambil', nama: 'hewan', ikon: '🐑', isi: p => p.kelas + ', ' + p.jumlah,
    milik: p => p.pengelolaan === 'ambil' && (semua || p.milik), perlu: () => true, centang: boleh, batal: p => boleh(p) || punya('admin'), placeholder: 'ID, nama, atau jenis hewan',
    info: () => semua && !punya('kandang') ? 'Centang dilakukan oleh sales pemilik pesanan atau petugas kandang.' : '' });
}
function ceklis(o) {
  const s = o.s, k = o.kunci, wadah = h('div', { style: 'display:grid;gap:12px' }), ubah = n => ev => { s[n] = ev.target.value; s.batas = 30; isiDaftar(); };
  const cocokIsi = { belum: p => o.perlu(p) && !p[k], sudah: p => !!p[k], tanpa: p => !o.perlu(p) };
  function isiDaftar() {
    const c = s.cari.trim().toLowerCase().replace(/^(id)?\s*#\s*/, ''), semua = data.pesanan.filter(p => p.status !== 'batal' && o.milik(p)).sort((a, b) => a.id - b.id);
    const cari = p => !c || p.id === c || Number(p.id) === Number(c) || (namaCari(p) + ' ' + p.kelas + ' ' + p.grup).toLowerCase().includes(c);
    const ambil = semua.filter(o.perlu), info = o.info(semua);
    const l = semua.filter(p => cari(p) && (c || cocokIsi[s.isi](p))); // saat mencari, semua status tampil supaya petugas langsung tahu keadaannya
    wadah.replaceChildren(h('small', { role: 'status' }, ambil.filter(p => p[k]).length + ' dari ' + ambil.length + ' pequrban sudah mengambil ' + o.nama), info ? h('div.info', null, info) : '',
      l.length ? h('div.petakFoto', null, l.slice(0, s.batas).map(kartu)) : h('div.kartu.kosong', null, c ? 'Tidak ada pequrban yang cocok.' : s.isi === 'belum' && ambil.length ? 'Semua ' + o.nama + ' sudah diambil.' : 'Belum ada data.'),
      l.length > s.batas ? h('button.tbl.polos', { onclick: () => { s.batas += 30; isiDaftar(); } }, 'Tampilkan lebih banyak') : '');
  }
  async function tandai(p, ya) {
    try { const r = await panggil(o.aksi, { id: p.id, ambil: ya }); p[k] = ya ? { waktu: r.waktu, oleh: saya.nama } : null; }
    catch (e) { if (e.kode === 'SUDAH') await muat().catch(() => {}); throw e; } // sudah dicentang petugas lain
    if (dlg.open) dlg.close(); pesan('ID#' + p.id + (ya ? ' sudah mengambil ' + o.nama : ' dikembalikan ke belum diambil')); isiDaftar();
  }
  function batal(p) {
    const b = h('button.tbl.bahaya', { onclick: () => sibuk(b, 'Menyimpan…', () => tandai(p, false)) }, 'Ya, belum diambil');
    dialog('Batalkan centang ID#' + p.id, h('p', null, p.sebutan + ' ' + p.nama_pequrban + ' akan kembali ke daftar belum diambil.'), b);
  }
  const kartu = p => h('div.kartu', null, h('div.baris', { style: 'justify-content:space-between' }, h('span.idp', null, p.id), h('small', null, p[k] ? 'Diambil ' + tgl(p[k].waktu, 1) : p.jatah === 'sedekah' ? 'Tidak diambil' : 'Belum diambil')),
    h('div', null, h('b', null, p.sebutan + ' ' + p.nama_pequrban), p.pemesan && h('small', { style: 'display:block' }, 'Pemesan: ' + sebutPemesan(p)), k === 'diambil' && h('small', { style: 'display:block' }, p.kelas + ', ' + p.jumlah + (p.grup ? ' · ' + p.grup : ''))),
    h('div', { style: 'font-weight:700;overflow-wrap:anywhere' }, o.ikon + ' ' + o.isi(p)),
    k === 'hewan_diambil' && !p[k] && h('small', null, teksArea(p)),
    k === 'diambil' && !p[k] && p.siap && h('small', null, 'Siap di ' + p.siap.lokasi),
    p[k] ? h('div.baris', { style: 'justify-content:space-between' }, h('small', null, 'Diserahkan ' + p[k].oleh), o.batal(p) && h('button.tbl.polos.kecil', { onclick: () => batal(p) }, 'Batalkan'))
      : o.centang(p) ? h('button.tbl', { onclick: ev => sibuk(ev.currentTarget, 'Menyimpan…', () => tandai(p, true)) }, '✓ Sudah Diambil') : null);
  isiDaftar();
  return [h('div.kartu.saringKalung', null, bidang('Cari', h('input', { type: 'search', placeholder: o.placeholder, value: s.cari, oninput: ubah('cari') })),
    bidang('Tampilkan', pilihan('', [['belum', 'Belum diambil'], ['sudah', 'Sudah diambil'], ...(o.tanpa ? [['tanpa', o.tanpa]] : [])], s.isi, { onchange: ubah('isi') }))), wadah];
}
