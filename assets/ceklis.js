// Tab Ceklis daging: panitia pembagian daging mencentang pekurban yang sudah mengambil bagiannya.
const saringDaging = { cari: '', isi: 'belum', batas: 30 };
function tabCeklis() {
  const s = saringDaging, wadah = h('div', { style: 'display:grid;gap:12px' }), ubah = k => ev => { s[k] = ev.target.value; s.batas = 30; isiDaftar(); };
  const perlu = p => p.jatah === 'minta' || (p.jatah === 'kosong' && !!p.diambil); // yang belum diisi permintaannya ikut dihitung setelah diambil
  const cocokIsi = { belum: p => perlu(p) && !p.diambil, sudah: p => !!p.diambil, tanpa: p => !perlu(p) };
  function isiDaftar() {
    const c = s.cari.trim().toLowerCase().replace(/^(id)?\s*#\s*/, ''), semua = data.pesanan.filter(p => p.status !== 'batal' && p.jatah).sort((a, b) => a.id - b.id);
    const cari = p => !c || p.id === c || Number(p.id) === Number(c) || (p.nama_pequrban + ' ' + p.nama_pendek + ' ' + p.kelas + ' ' + p.grup).toLowerCase().includes(c);
    const ambil = semua.filter(perlu), kosong = semua.filter(p => p.jatah === 'kosong' && !p.diambil).length;
    const l = semua.filter(p => cari(p) && (c || cocokIsi[s.isi](p))); // saat mencari, semua status tampil supaya petugas langsung tahu keadaannya
    wadah.replaceChildren(h('small', { role: 'status' }, ambil.filter(p => p.diambil).length + ' dari ' + ambil.length + ' pekurban sudah mengambil daging'),
      kosong ? h('div.info', null, kosong + ' pesanan belum diisi permintaan dagingnya. Lihat di pilihan "Tidak minta daging".') : '',
      l.length ? h('div.petakFoto', null, l.slice(0, s.batas).map(kartu)) : h('div.kartu.kosong', null, c ? 'Tidak ada pekurban yang cocok.' : s.isi === 'belum' && ambil.length ? 'Semua daging sudah diambil.' : 'Belum ada data.'),
      l.length > s.batas ? h('button.tbl.polos', { onclick: () => { s.batas += 30; isiDaftar(); } }, 'Tampilkan lebih banyak') : '');
  }
  async function tandai(p, ya) {
    try { const r = await panggil('tandaiDaging', { id: p.id, ambil: ya }); p.diambil = ya ? { waktu: r.waktu, oleh: saya.nama } : null; }
    catch (e) { if (e.kode === 'SUDAH') await muat().catch(() => {}); throw e; } // sudah dicentang petugas lain
    if (dlg.open) dlg.close(); pesan('ID#' + p.id + (ya ? ' sudah mengambil daging' : ' dikembalikan ke belum diambil')); isiDaftar();
  }
  function batal(p) {
    const b = h('button.tbl.bahaya', { onclick: () => sibuk(b, 'Menyimpan…', () => tandai(p, false)) }, 'Ya, belum diambil');
    dialog('Batalkan centang ID#' + p.id, h('p', null, p.sebutan + ' ' + p.nama_pequrban + ' akan kembali ke daftar belum diambil.'), b);
  }
  const kartu = p => h('div.kartu', null, h('div.baris', { style: 'justify-content:space-between' }, h('span.idp', null, p.id), h('small', null, p.diambil ? 'Diambil ' + tgl(p.diambil.waktu, 1) : p.jatah === 'sedekah' ? 'Tidak diambil' : 'Belum diambil')),
    h('div', null, h('b', null, p.sebutan + ' ' + p.nama_pequrban), h('small', { style: 'display:block' }, p.kelas + ', ' + p.jumlah + (p.grup ? ' · ' + p.grup : ''))),
    h('div', { style: 'font-weight:700;overflow-wrap:anywhere' }, '🥩 ' + (p.request_daging || 'Permintaan belum diisi')),
    p.diambil ? h('div.baris', { style: 'justify-content:space-between' }, h('small', null, 'Diserahkan ' + p.diambil.oleh), h('button.tbl.polos.kecil', { onclick: () => batal(p) }, 'Batalkan'))
      : p.jatah !== 'sedekah' ? h('button.tbl', { onclick: ev => sibuk(ev.currentTarget, 'Menyimpan…', () => tandai(p, true)) }, '✓ Sudah diambil') : null);
  isiDaftar();
  return [h('div.kartu.saringKalung', null, bidang('Cari', h('input', { type: 'search', placeholder: 'ID, nama, atau kode sapi', value: s.cari, oninput: ubah('cari') })),
    bidang('Tampilkan', pilihan('', [['belum', 'Belum diambil'], ['sudah', 'Sudah diambil'], ['tanpa', 'Tidak minta daging']], s.isi, { onchange: ubah('isi') }))), wadah];
}
