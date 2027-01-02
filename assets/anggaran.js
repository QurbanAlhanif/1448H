// Tab Anggaran: target dan realisasi penjualan, harga beli, biaya, dan laba. Hanya Admin dan Keuangan. Penjualan diambil dari pesanan, sisanya dicatat di sini.
let isiAng = null, siapaAng = '', lihatAng = 'ringkas', batasAng = 40;
const JENIS_UANG = { biaya: 'Pengeluaran operasional', hewan: 'Pembelian hewan', masuk: 'Pemasukan lain', kembali: 'Pengembalian uang pesanan batal' };
const susunAng = d => { isiAng = d; const w = $('#wadahAng'); if (w) w.replaceChildren(...badanAng()); }, kirimAng = async (aksi, d) => susunAng(await panggil(aksi, d));
function tabAnggaran() {
  if (siapaAng !== saya.username) { isiAng = null; siapaAng = saya.username; lihatAng = 'ringkas'; }
  const w = h('div', { id: 'wadahAng', style: 'display:grid;gap:14px' }, h('p.kosong', null, 'Memuat…')); if (isiAng) w.replaceChildren(...badanAng());
  panggil('dataAnggaran').then(d => { if (!dlg.open || !isiAng) susunAng(d); }).catch(e => { if (e.kode === 'SESI') return keluar(); if (!isiAng) w.replaceChildren(h('div.info.salah', null, e.message)); });
  return [w];
}
/** "Rp 1.500.000", "1,5 juta", "500rb" menjadi angka. null bila tidak jelas. */
function uraiRupiah(t) {
  const m = /^(?:rp\.?)?\s*(\d[\d.,]*?)(?:,-|,00)?\s*(juta|jt|ribu|rb|k)?$/i.exec(String(t ?? '').trim()); if (!m) return null;
  const s = m[1], kali = !m[2] ? 1 : /^j/i.test(m[2]) ? 1e6 : 1e3; let n;
  if (/^\d+$/.test(s)) n = +s; else if (kali > 1 && /^\d+,\d{1,3}$/.test(s)) n = +s.replace(',', '.'); else if (/^\d{1,3}([.,])\d{3}(\1\d{3})*$/.test(s)) n = +s.replace(/[.,]/g, ''); else if (kali > 1 && /^\d+[.,]\d{1,3}$/.test(s)) n = +s.replace(',', '.'); else return null;
  n = Math.round(n * kali * 100) / 100; return Number.isInteger(n) ? n : null;
}
/** "Terpal | 2.000.000 | Perlengkapan", "Terpal 2 juta", atau "Terpal: Rp500.000". */
function uraiPos(t, tim) {
  const [a, b, c] = t.replace(/^\s*(?:[-•*]+|\d{1,3}[.)])\s*/, '').replace(/\*/g, '').split('|').map(x => x.trim()); if (!a) return null; let nama = a, rencana;
  if (b !== undefined) rencana = uraiRupiah(b);
  else { const m = /^(.*?[a-z)].*?)[\s:=-]+((?:rp\.?\s*)?\d[\d.,]*(?:,-)?\s*(?:juta|jt|ribu|rb|k)?)$/i.exec(a); if (!m) return null; nama = m[1].replace(/[\s:=-]+$/, ''); rencana = uraiRupiah(m[2]); if (rencana < 1000) return null; }
  if (rencana === null) return null; const k = c && tim.find(x => x.nama.toLowerCase() === c.toLowerCase()); if (c && !k) return null; return { nama, rencana, id_tim: k ? k.id_tim : '' };
}
/** Semua hitungan di satu tempat. butuh = { kelas: ekor yang harus disediakan untuk pesanan aktif }. */
function hitungAnggaran(d, pesanan, butuh) {
  const jml = (l, f) => l.reduce((t, x) => t + f(x), 0), aktif = pesanan.filter(p => p.status !== 'batal'), T = j => d.transaksi.filter(t => t.jenis === j), nom = t => t.nominal, trg = k => d.target.find(t => t.kelas === k) || { target_ekor: 0, harga_beli: 0, harga_jual: 0 };
  const nama = [...new Set([...d.target.filter(t => t.target_ekor).map(t => t.kelas), ...aktif.map(p => p.kelas), ...T('hewan').map(t => t.kelas)])];
  const kelas = nama.map(k => { const t = trg(k), b = T('hewan').filter(x => x.kelas === k), ekor = jml(b, x => x.ekor), uang = jml(b, nom), perlu = butuh[k] || 0; return { kelas: k, target: t.target_ekor, rencana: t.harga_beli, terjual: perlu, jual: jml(aktif.filter(p => p.kelas === k), p => p.harga), dibeli: ekor, beli: uang, rata: ekor ? Math.round(uang / ekor) : 0, kurang: Math.max(0, perlu - ekor) }; });
  const pos = d.pos.map(p => { const pakai = jml(T('biaya').filter(t => t.id_pos === p.id_pos), nom); return { ...p, pakai, sisa: p.rencana - pakai }; }), luar = jml(T('biaya').filter(t => !d.pos.some(p => p.id_pos === t.id_pos)), nom);
  const target = { jual: jml(d.target, t => t.target_ekor * t.harga_jual), beli: jml(d.target, t => t.target_ekor * t.harga_beli), biaya: jml(d.pos, p => p.rencana), ongkir: 0, lain: 0 };
  const nyata = { jual: jml(aktif, p => p.harga), ongkir: jml(aktif, p => p.ongkir), lain: jml(T('masuk'), nom), beli: jml(T('hewan'), nom), biaya: jml(T('biaya'), nom) };
  const laba = x => Object.assign(x, { kotor: x.jual - x.beli, bersih: x.jual + x.ongkir + x.lain - x.beli - x.biaya }); laba(target); laba(nyata);
  // Hewan yang belum dibeli ditaksir memakai harga rencana, atau rata-rata pembelian yang sudah ada. Pos biaya dianggap terpakai sampai penuh.
  const tanpaHarga = kelas.filter(k => k.kurang && !(k.rencana || k.rata)).map(k => k.kelas), akhir = laba({ ...nyata, beli: nyata.beli + jml(kelas, k => k.kurang * (k.rencana || k.rata)), biaya: luar + jml(pos, p => Math.max(p.rencana, p.pakai)) });
  const terima = jml(aktif, p => p.terbayar), masukBatal = jml(pesanan.filter(p => p.status === 'batal'), p => p.terbayar), kembali = jml(T('kembali'), nom); return { target, nyata, akhir, tanpaHarga, kelas, pos, luar, kurang: jml(kelas, k => k.kurang), perlu: jml(kelas, k => k.terjual), terima, kas: terima + masukBatal - kembali + nyata.lain - nyata.beli - nyata.biaya, masukBatal, uangBatal: masukBatal - kembali };
}
const hasilAng = () => hitungAnggaran(isiAng, data.pesanan, Object.fromEntries(hitungRekap().hewan.map(x => [x.kelas, x.jumlah])));
const rpTanda = n => (n < 0 ? '−' : '') + rp(Math.abs(n)), timAng = id => (isiAng.tim.find(t => t.id_tim === id) || {}).nama || '', posAng = id => (isiAng.pos.find(p => p.id_pos === id) || {}).nama || '';
const BARIS_ANG = [['jual', 'Penjualan hewan'], ['beli', 'Pembelian hewan', 1], ['kotor', 'Laba kotor', 2], ['ongkir', 'Ongkos kirim dari pequrban'], ['lain', 'Pemasukan lain'], ['biaya', 'Biaya operasional', 1], ['bersih', 'Laba bersih', 2]];
const tblAng = (kepala, baris, kaki) => h('div.gulir', null, h('table.rekap', null, h('thead', null, h('tr', null, kepala.map((k, i) => h('th' + (i ? '.angka' : ''), null, k)))), h('tbody', null, baris.map(b => h('tr' + (b.tebal ? '.tebal' : ''), null, b.map((x, i) => h('td' + (i ? '.angka' : ''), null, x))))), kaki && h('tfoot', null, h('tr', null, kaki.map((x, i) => h('td' + (i ? '.angka' : ''), null, x))))));
function bagianRingkas(r) {
  const baris = BARIS_ANG.map(([k, n, j]) => { const s = r.nyata[k] - r.target[k], b = [n, r.target[k] ? rpTanda(r.target[k]) : '-', h('span', null, rpTanda(r.nyata[k]), s && r.target[k] ? h('small.' + ((j === 1 ? s <= 0 : s >= 0) ? 'plus' : 'minus'), null, (s > 0 ? '+' : '−') + rp(Math.abs(s))) : '')]; b.tebal = j === 2; return b; });
  const peringatan = [r.kurang > 0 && 'Pembelian hewan belum semua dicatat: masih kurang ' + r.kurang + ' ekor dari ' + r.perlu + ' ekor yang terjual. Laba di kolom Realisasi masih terlalu besar.', r.uangBatal < 0 && 'Pengembalian uang yang dicatat lebih besar ' + rp(-r.uangBatal) + ' daripada uang dari pesanan batal. Periksa lagi catatannya.', r.uangBatal > 0 && 'Ada ' + rp(r.uangBatal) + ' dari pesanan batal yang belum dikembalikan. Uang ini ikut di sisa kas, tetapi tidak dihitung sebagai laba.'].filter(Boolean);
  return [peringatan.length > 0 && h('div.info', null, peringatan.map(t => h('p', null, t))),
    h('section.kartu', null, h('h2', null, 'Target dan realisasi'), h('div.duaAng', null, tblAng(['', 'Target', 'Realisasi'], baris)), h('small', null, 'Angka kecil di bawah Realisasi adalah selisihnya dari target. Penjualan dihitung dari semua pesanan aktif, termasuk yang belum lunas.')),
    h('section.kartu', null, h('h2', null, 'Perkiraan laba akhir'), r.tanpaHarga.length ? h('p', null, 'Belum bisa dihitung. Isi rencana harga beli untuk ' + r.tanpaHarga.join(', ') + ' di Target hewan.') : [h('div.besar', null, rpTanda(r.akhir.bersih)), h('small', null, 'Dari pesanan yang sudah masuk, bila sisa hewan dibeli sesuai harga rencana dan semua anggaran biaya terpakai.')]),
    h('section.kartu', null, h('h2', null, 'Uang yang tercatat'), tblAng(['', 'Jumlah'], [['Diterima dari pequrban (sudah dicek)', rp(r.terima)], ...(r.uangBatal ? [['Uang pesanan batal yang belum dikembalikan', rpTanda(r.uangBatal)]] : []), ['Pemasukan lain', rp(r.nyata.lain)], ['Pembelian hewan', '−' + rp(r.nyata.beli)], ['Biaya operasional', '−' + rp(r.nyata.biaya)]], ['Sisa menurut catatan', rpTanda(r.kas)]), h('small', null, 'Cocokkan dengan saldo rekening dan uang tunai. Belum diterima dari pequrban: ' + rp(Math.max(0, r.nyata.jual + r.nyata.ongkir - r.terima)) + '.')),
    r.kelas.length > 0 && h('section.kartu', null, h('h2', null, 'Per jenis hewan'), tblAng(['Jenis', 'Target', 'Terjual', 'Dibeli', 'Harga beli rencana', 'Harga beli rata-rata', 'Penjualan'], r.kelas.map(k => [k.kelas, k.target || '-', k.terjual || '-', k.dibeli || '-', k.rencana ? rp(k.rencana) : '-', k.rata ? h('span' + (k.rencana && k.rata > k.rencana ? '.minus' : ''), null, rp(k.rata)) : '-', rp(k.jual)])), h('small', null, 'Satuan ekor. Sapi patungan yang belum penuh tetap dihitung satu ekor.'))].filter(Boolean);
}
function bagianBiaya(r) {
  const palang = p => h('div.palang' + (p.sisa < 0 ? '.lebih' : ''), { role: 'img', 'aria-label': 'Terpakai ' + rp(p.pakai) + ' dari ' + rp(p.rencana) }, h('i', { style: 'width:' + (p.rencana ? Math.min(100, p.pakai / p.rencana * 100) : p.pakai ? 100 : 0) + '%' }));
  return [h('div.baris', null, h('button.tbl', { onclick: () => formPos() }, 'Tambah pos biaya'), h('button.tbl.polos', { onclick: formTempelPos }, 'Tempel banyak pos')),
    r.pos.length ? h('section.kartu', null, h('div', null, h('h2', null, 'Anggaran biaya operasional'), h('small', null, 'Terpakai ' + rp(r.nyata.biaya) + ' dari ' + rp(r.target.biaya))), r.pos.map(p => h('div.acara.barang', null, h('div', null, h('b', null, p.nama), h('small', null, [timAng(p.id_tim), p.keterangan].filter(Boolean).join(' · ')), palang(p), h('small', null, rp(p.pakai) + ' dari ' + rp(p.rencana) + ', ', h('span' + (p.sisa < 0 ? '.minus' : ''), null, p.sisa < 0 ? 'lebih ' + rp(-p.sisa) : 'sisa ' + rp(p.sisa)))),
        h('div.baris', null, h('button.tbl.polos.kecil', { onclick: () => formUang(null, { jenis: 'biaya', id_pos: p.id_pos }) }, 'Catat pengeluaran'), h('button.tbl.polos.kecil', { onclick: () => formPos(p) }, 'Ubah')))), r.luar > 0 && h('p', null, 'Pengeluaran di luar pos anggaran: ' + rp(r.luar)))
      : h('div.kartu.kosong', null, 'Belum ada anggaran. Tambahkan kebutuhan tiap tim, misalnya terpal, konsumsi, atau upah tukang.')];
}
function bagianUang() {
  const l = isiAng.transaksi; if (!l.length) return [h('div.kartu.kosong', null, 'Belum ada catatan. Tekan Catat uang untuk pembelian hewan, pengeluaran, atau pemasukan lain.')];
  return [h('section.kartu', null, h('h2', null, 'Catatan uang (' + l.length + ')'), l.slice(0, batasAng).map(t => h('div.acara.barang', null, h('div', null, h('b', null, namaUang(t)), h('small', null, ketUang(t))),
      h('div.hitung', null, h('b.' + (t.jenis === 'masuk' ? 'plus' : 'minus'), null, (t.jenis === 'masuk' ? '+' : '−') + rp(t.nominal)), t.jenis === 'hewan' && h('small', null, rp(t.nominal / t.ekor) + ' per ekor')), h('div.baris', null, h('button.tbl.polos.kecil', { onclick: () => formUang(t) }, 'Ubah')))),
    l.length > batasAng && h('button.tbl.polos', { onclick: () => { batasAng += 40; susunAng(isiAng); } }, 'Tampilkan lebih banyak'))];
}
const namaUang = t => t.jenis === 'hewan' ? 'Beli ' + t.ekor + ' ekor ' + t.kelas : t.uraian, ketUang = t => [t.tanggal.split('-').reverse().join('/'), t.jenis === 'biaya' ? posAng(t.id_pos) || 'Di luar pos anggaran' : JENIS_UANG[t.jenis], t.pihak, t.jenis === 'hewan' && t.uraian, t.keterangan, 'dicatat ' + t.oleh].filter(Boolean).join(' · ');
function badanAng() {
  const r = hasilAng(), ganti = k => () => { lihatAng = k; susunAng(isiAng); };
  return [h('div.baris', null, h('button.tbl', { onclick: () => formUang() }, 'Catat uang'), h('button.tbl.polos', { onclick: formTarget }, 'Target hewan'), h('button.tbl.polos', { onclick: () => print() }, 'Cetak laporan'), h('button.tbl.polos', { onclick: () => salin(teksAng(r), 'Ringkasan disalin, tinggal ditempel di WhatsApp') }, 'Salin ringkasan')),
    h('div.baris', null, [['ringkas', 'Ringkasan'], ['biaya', 'Anggaran biaya'], ['uang', 'Catatan uang']].map(([k, n]) => h('button.tbl.polos.kecil', { 'aria-pressed': String(lihatAng === k), onclick: ganti(k) }, n))),
    ...(lihatAng === 'biaya' ? bagianBiaya(r) : lihatAng === 'uang' ? bagianUang() : bagianRingkas(r))];
}
const teksAng = r => ['*Ringkasan keuangan qurban ' + saya.tahun + '*', 'Per ' + tgl(new Date(), 1) + ' WIB', '', ...BARIS_ANG.map(([k, n, j]) => { const t = n + ': ' + rpTanda(r.nyata[k]) + (r.target[k] ? ' (target ' + rpTanda(r.target[k]) + ')' : ''); return j === 2 ? '*' + t + '*' : t; }), ...(r.kurang ? ['', 'Catatan: pembelian ' + r.kurang + ' ekor belum dicatat, jadi laba masih akan berkurang.'] : [])].join('\n');
// Kotak rupiah: boleh ditulis 1.500.000 atau 1,5 juta; hasil bacaannya tampil di bawahnya.
function kotakRp(name, nilai, label, bantuan) {
  const baca = h('small', { role: 'status' }), i = h('input', { name, autocomplete: 'off', required: true, placeholder: 'Contoh: 1.500.000 atau 1,5 juta', value: nilai || nilai === 0 ? nilai.toLocaleString('id-ID') : '', oninput: () => lihat() });
  const lihat = () => { const n = uraiRupiah(i.value); baca.textContent = !i.value.trim() ? bantuan || '' : n === null ? 'Angkanya belum terbaca.' : rp(n); }; lihat(); return h('label.bidang', null, h('span', null, label), i, baca);
}
const wajibRp = (t, nama) => { const n = uraiRupiah(t); if (n === null) throw new Error(nama + ' belum terbaca. Tulis seperti 1.500.000 atau 1,5 juta.'); return n; };
function formUang(t, awal) {
  const v = Object.assign({ jenis: 'biaya', tanggal: kiniRun()[0], id_pos: '', kelas: '', ekor: '', uraian: '', pihak: '', nominal: '', keterangan: '' }, awal, t), ref = acak(), isiJ = h('div', { style: 'display:grid;gap:14px' }), simpan = () => Object.assign(v, isian(f));
  const jenis = pilihan('jenis', Object.entries(JENIS_UANG).filter(([k]) => k !== 'kembali' || isiAng.bisa_kembali), v.jenis, { onchange: () => { simpan(); susun(); } });
  const f = formulir(t ? 'Ubah catatan' : 'Catat uang', 'Simpan', async x => { x.nominal = wajibRp(x.nominal, 'Jumlah uang'); await kirimAng('simpanTransaksi', Object.assign(x, t ? { id_transaksi: t.id_transaksi } : { ref_klien: ref })); dlg.close(); pesan('Catatan tersimpan'); }, bidang('Jenis', jenis), isiJ,
    kotakRp('nominal', v.nominal, 'Jumlah uang seluruhnya'), bidang('Tanggal', h('input', { name: 'tanggal', type: 'date', required: true, max: kiniRun()[0], value: v.tanggal })), bidang('Keterangan tambahan', h('textarea', { name: 'keterangan', maxlength: 300 }, v.keterangan)));
  const uraian = (label, wajib, contoh) => bidang(label, h('input', { name: 'uraian', required: wajib, maxlength: 120, value: v.uraian, placeholder: contoh })), pihak = (label, wajib) => bidang(label, h('input', { name: 'pihak', required: wajib, maxlength: 80, value: v.pihak }));
  function susun() {
    const j = jenis.value; isiJ.replaceChildren(...(j === 'hewan' ? [h('div.dua', null, bidang('Jenis hewan', pilihan('kelas', data.kelas.map(k => k.kelas), v.kelas)), bidang('Jumlah ekor', h('input', { name: 'ekor', inputmode: 'numeric', pattern: '[0-9]*', maxlength: 4, title: 'Angka bulat', required: true, value: v.ekor }))), pihak('Dibeli dari', true)]
      : j === 'kembali' ? [uraian('Pesanan yang dibatalkan', true, 'Contoh: ID#012 Bpk Ahmad'), pihak('Dikembalikan kepada')] : j === 'masuk' ? [uraian('Dari apa', true, 'Contoh: penjualan kulit, infak'), pihak('Dari siapa')] : [uraian('Untuk apa', true, 'Contoh: beli terpal 3 lembar'), bidang('Pos anggaran', pilihan('id_pos', [['', 'Di luar pos anggaran'], ...isiAng.pos.map(p => [p.id_pos, p.nama])], v.id_pos)), pihak('Dibayar kepada')]));
  }
  susun(); if (t) f.append(tombolHapus('Hapus catatan "' + namaUang(t) + '"?', async () => { await kirimAng('simpanTransaksi', { id_transaksi: t.id_transaksi, hapus: true }); dlg.close(); pesan('Catatan dihapus'); }));
}
function pilihTimAng(nilai) { return bidang('Tim', pilihan('id_tim', [['', 'Umum'], ...isiAng.tim.map(t => [t.id_tim, t.nama])], nilai)); }
function formPos(p) {
  const ref = acak(), f = formulir(p ? 'Ubah pos biaya' : 'Tambah pos biaya', 'Simpan', async x => { x.rencana = wajibRp(x.rencana, 'Anggaran'); await kirimAng('simpanPos', p ? Object.assign(x, { id_pos: p.id_pos }) : { baris: [x], ref_klien: ref }); dlg.close(); pesan('Pos biaya tersimpan'); },
    bidang('Kebutuhan', h('input', { name: 'nama', required: true, maxlength: 80, value: p ? p.nama : '', placeholder: 'Contoh: konsumsi panitia' })), kotakRp('rencana', p ? p.rencana : '', 'Anggaran'), pilihTimAng(p ? p.id_tim : ''), bidang('Keterangan', h('textarea', { name: 'keterangan', maxlength: 300 }, p ? p.keterangan : '')));
  if (p) f.append(tombolHapus('Hapus pos ' + p.nama + '?', async () => { await kirimAng('simpanPos', { id_pos: p.id_pos, hapus: true }); dlg.close(); pesan('Pos biaya dihapus'); }));
}
function formTempelPos() {
  const ref = acak(), hasil = h('small', { role: 'status' }), teks = h('textarea', { rows: 8, required: true, placeholder: 'Terpal | 2.000.000 | Perlengkapan\nKonsumsi panitia 5 juta\nSewa mobil: Rp750.000', oninput: () => { const [l, s] = urai(); hasil.textContent = l.length + ' pos terbaca, jumlah ' + rp(l.reduce((t, p) => t + p.rencana, 0)) + (s.length ? '. Belum terbaca: "' + s[0].slice(0, 60) + '"' : ''); } });
  const urai = () => { const b = teks.value.split('\n').filter(x => x.trim()), l = b.map(x => uraiPos(x, isiAng.tim)); return [l.filter(Boolean), b.filter((x, i) => !l[i])]; };
  formulir('Tempel banyak pos', 'Simpan semua', async x => { const [l, s] = urai(); if (s.length) throw new Error('Baris ini belum terbaca: "' + s[0].slice(0, 60) + '".'); await kirimAng('simpanPos', { baris: l.map(p => ({ ...p, id_tim: p.id_tim || x.id_tim })), ref_klien: ref }); dlg.close(); pesan(l.length + ' pos biaya tersimpan'); }, bidang('Satu baris satu kebutuhan', teks, 'Urutannya: kebutuhan | jumlah | nama tim. Nama tim boleh dikosongkan.'), hasil, pilihTimAng(''));
}
function formTarget() {
  const t = k => isiAng.target.find(x => x.kelas === k.kelas) || { target_ekor: 0, harga_beli: 0, harga_jual: k.harga_utuh }, l = data.kelas.filter(k => k.aktif || t(k).target_ekor);
  formulir('Target hewan', 'Simpan', async x => { await kirimAng('simpanTarget', { baris: l.map((k, i) => ({ kelas: k.kelas, target_ekor: x['ekor' + i] || 0, harga_beli: x['beli' + i].trim() ? wajibRp(x['beli' + i], 'Harga beli ' + k.kelas) : 0, harga_jual: x['jual' + i].trim() ? wajibRp(x['jual' + i], 'Harga jual ' + k.kelas) : 0 })) }); dlg.close(); pesan('Target tersimpan'); },
    h('p', null, 'Harga per ekor. Harga jual awalnya mengikuti harga di menu Harga dan stok.'), l.map((k, i) => { const v = t(k), n = (a, b) => h('input', { name: a + i, autocomplete: 'off', value: b ? b.toLocaleString('id-ID') : '', placeholder: '0' }); return h('fieldset.targetKelas', null, h('legend', null, k.kelas), bidang('Ekor', h('input', { name: 'ekor' + i, inputmode: 'numeric', pattern: '[0-9]*', maxlength: 4, title: 'Angka bulat', value: v.target_ekor || '', placeholder: '0' })), bidang('Harga beli', n('beli', v.harga_beli)), bidang('Harga jual', n('jual', v.harga_jual))); }));
}
function siapkanAnggaran() {
  if (!saya || tab !== 'anggaran' || !isiAng) return; $('#cetak')?.remove(); const r = hasilAng();
  document.body.append(h('div', { id: 'cetak' }, h('style', null, '@page{size:A4 portrait;margin:12mm}'), h('div.cetakRekap', null, h('h1', null, 'Laporan keuangan qurban ' + saya.tahun), h('p', null, 'Panitia Qurban Yayasan Al-Hanif Cilegon. Dicetak ' + tgl(new Date(), 1) + ' WIB'), bagianRingkas(r),
    r.pos.length > 0 && h('section.kartu', null, h('h2', null, 'Biaya operasional'), tblAng(['Kebutuhan', 'Anggaran', 'Terpakai', 'Sisa'], [...r.pos.map(p => [h('span', null, p.nama, timAng(p.id_tim) && h('small', null, timAng(p.id_tim))), rp(p.rencana), rp(p.pakai), rpTanda(p.sisa)]), ...(r.luar ? [['Di luar pos anggaran', '-', rp(r.luar), rpTanda(-r.luar)]] : [])], ['Jumlah', rp(r.target.biaya), rp(r.nyata.biaya), rpTanda(r.target.biaya - r.nyata.biaya)])),
    isiAng.transaksi.length > 0 && h('section.kartu', null, h('h2', null, 'Rincian catatan uang'), tblAng(['Catatan', 'Jumlah'], [...isiAng.transaksi].reverse().map(t => [h('span', null, namaUang(t), h('small', null, ketUang(t))), (t.jenis === 'masuk' ? '+' : '−') + rp(t.nominal)]))))));
}
addEventListener('beforeprint', siapkanAnggaran);
