// Tab Perlengkapan: barang yang dibutuhkan, siapa yang memegang, lalu dihitung saat siap dan saat kembali.
let isiBrg = null, siapaBrg = ''; const saringBrg = { tahap: 'semua', tim: '' };
const SUMBER_BRG = { milik: 'Milik yayasan', pinjam: 'Pinjam', sewa: 'Sewa', beli: 'Beli' };
const semuaBrg = () => punya('admin', 'panitia', 'perlengkapan'), pilihTimBrg = nilai => pilihan('id_tim', [...(semuaBrg() ? [['', 'Belum ada']] : []), ...isiBrg.tim.map(t => [t.id_tim, t.nama])], nilai); // koordinator hanya memilih timnya sendiri
const timBrg = b => isiBrg.tim.find(t => t.id_tim === b.id_tim), kurangBrg = b => Math.max(0, b.butuh - b.siap), luarBrg = b => b.habis ? 0 : b.siap - b.kembali;
const susunBrg = d => { isiBrg = d; const w = $('#wadahBrg'); if (w) w.replaceChildren(...badanBrg()); }, kirimBrg = async (aksi, d) => susunBrg(await panggil(aksi, d));
function tabPerlengkapan() {
  if (siapaBrg !== saya.username) { isiBrg = null; siapaBrg = saya.username; Object.assign(saringBrg, { tahap: 'semua', tim: '' }); }
  const w = h('div', { id: 'wadahBrg', style: 'display:grid;gap:14px' }, h('p.kosong', null, 'Memuat…')); if (isiBrg) w.replaceChildren(...badanBrg());
  panggil('dataBarang').then(d => { if (!dlg.open || !isiBrg) susunBrg(d); }).catch(e => { if (e.kode === 'SESI') return keluar(); if (!isiBrg) w.replaceChildren(h('div.info.salah', null, e.message)); });
  return [w];
}
const tersaringBrg = () => isiBrg.barang.filter(b => (!saringBrg.tim || b.id_tim === (saringBrg.tim === '-' ? '' : saringBrg.tim)) && (saringBrg.tahap === 'siap' ? kurangBrg(b) > 0 : saringBrg.tahap === 'kembali' ? luarBrg(b) > 0 : true));
const perTimBrg = l => [...isiBrg.tim, null].map(t => [t, l.filter(b => t ? b.id_tim === t.id_tim : !timBrg(b))]).filter(x => x[1].length);
const ketBrg = b => [SUMBER_BRG[b.sumber], b.habis && 'habis pakai', b.pj && 'PJ: ' + b.pj, b.keterangan].filter(Boolean).join(' · ');
function teksBrg(tahap) {
  const f = tahap === 'siap' ? kurangBrg : luarBrg, l = tersaringBrg().filter(b => f(b) > 0);
  return l.length && ['*Perlengkapan qurban ' + saya.tahun + ' yang belum ' + (tahap === 'siap' ? 'siap' : 'kembali') + '*', ...perTimBrg(l).flatMap(([t, x]) => ['', '*' + (t ? t.nama : 'Belum ada tim') + '*', ...x.map(b => '- ' + b.nama + ': kurang ' + f(b) + ' dari ' + (tahap === 'siap' ? b.butuh : b.siap) + ' ' + b.satuan + (b.pj ? ' (' + b.pj + ')' : ''))]), '', 'Panitia Qurban Yayasan Al-Hanif'].join('\n');
}
function badanBrg() {
  const d = isiBrg, l = tersaringBrg(), belum = d.barang.filter(b => kurangBrg(b)).length, luar = d.barang.filter(b => luarBrg(b)).length, ulang = () => susunBrg(isiBrg);
  const set = (b, x, teks) => h('button.tbl.kecil' + (x.siap === undefined ? '.polos' : ''), { onclick: ev => sibuk(ev.currentTarget, 'Menyimpan…', () => kirimBrg('tandaiBarang', Object.assign({ id_barang: b.id_barang }, x))) }, teks);
  const baris = b => h('div.acara.barang', null, h('div', null, h('b', null, b.nama), h('small', null, ketBrg(b)), b.catatan_kembali && h('small', null, 'Saat kembali: ' + b.catatan_kembali)),
    h('div.hitung', null, h('span.tanda.' + (kurangBrg(b) ? 'DIPESAN' : 'LUNAS'), null, 'Siap ' + b.siap + '/' + b.butuh + ' ' + b.satuan), !b.habis && b.siap > 0 && h('span.tanda' + (luarBrg(b) ? '' : '.LUNAS'), null, 'Kembali ' + b.kembali + '/' + b.siap)),
    h('div.baris', null, kurangBrg(b) > 0 && set(b, { siap: b.butuh }, 'Siap semua'), luarBrg(b) > 0 && !kurangBrg(b) && set(b, { kembali: b.siap }, 'Kembali semua'), h('button.tbl.polos.kecil', { onclick: () => formHitung(b) }, 'Isi jumlah'), h('button.tbl.polos.kecil', { onclick: () => formBarang(b) }, 'Ubah')));
  if (!semuaBrg() && !d.tim.length) return [h('div.kartu.kosong', null, 'Akun Anda belum dihubungkan ke tim. Hubungi Admin.')];
  return [h('div.baris', null, h('button.tbl', { onclick: () => formBarang() }, 'Tambah barang'), h('button.tbl.polos', { onclick: formTempelBrg }, 'Tempel banyak barang'), d.barang.length > 0 && h('button.tbl.polos', { onclick: () => print() }, 'Cetak ceklis')),
    ...(d.barang.length ? [h('div.angkaKecil', null, [['Jenis barang', d.barang.length], ['Belum siap', belum], ['Belum kembali', luar]].map(([n, v]) => h('div.kartu', null, h('small', null, n), h('b', null, v)))),
      h('div.kartu', null, h('div.dua', null, bidang('Tampilkan', pilihan('', [['semua', 'Semua barang'], ['siap', 'Yang belum siap'], ['kembali', 'Yang belum kembali']], saringBrg.tahap, { onchange: ev => { saringBrg.tahap = ev.target.value; ulang(); } })), bidang('Tim', pilihan('', [['', 'Semua tim'], ...d.tim.map(t => [t.id_tim, t.nama]), ...(semuaBrg() ? [['-', 'Belum ada tim']] : [])], saringBrg.tim, { onchange: ev => { saringBrg.tim = ev.target.value; ulang(); } }))),
        h('div.baris', null, [['siap', 'Salin yang belum siap'], ['kembali', 'Salin yang belum kembali']].map(([k, n]) => h('button.tbl.polos.kecil', { onclick: () => { const t = teksBrg(k); t ? salin(t, 'Daftar disalin, tinggal ditempel di WhatsApp') : pesan('Tidak ada barang yang belum ' + k + ' di tampilan ini'); } }, n)))),
      ...(l.length ? perTimBrg(l).map(([t, x]) => h('section.kartu', null, h('div', null, h('h2', null, t ? t.nama : 'Belum ada tim'), t && t.koordinator && h('small', null, 'Koordinator: ' + t.koordinator)), x.map(baris))) : [h('div.kartu.kosong', null, 'Tidak ada barang di pilihan ini.')])]
      : [h('div.kartu.kosong', null, 'Belum ada barang. Tambahkan satu per satu, atau tempel daftar yang sudah ada.')])];
}
function formHitung(b) {
  const angka = (n, v, m) => h('input', { name: n, type: 'number', min: 0, max: m, value: v, required: true });
  formulir(b.nama, 'Simpan', async x => { if (Number(x.siap) >= b.kembali) { if (Number(x.siap) !== b.siap) await kirimBrg('tandaiBarang', { id_barang: b.id_barang, siap: x.siap }); if ('kembali' in x) await kirimBrg('tandaiBarang', { id_barang: b.id_barang, kembali: x.kembali, catatan_kembali: x.catatan_kembali }); } else { await kirimBrg('tandaiBarang', { id_barang: b.id_barang, kembali: x.kembali, catatan_kembali: x.catatan_kembali }); await kirimBrg('tandaiBarang', { id_barang: b.id_barang, siap: x.siap }); } dlg.close(); pesan('Jumlah tersimpan'); },
    bidang('Sudah siap (' + b.satuan + ')', angka('siap', b.siap, 100000), 'Dibutuhkan ' + b.butuh + '.'), ...(b.habis ? [h('small', null, 'Barang habis pakai, tidak perlu dikembalikan.')] : [bidang('Sudah kembali (' + b.satuan + ')', angka('kembali', b.kembali, 100000)), bidang('Catatan saat kembali', h('textarea', { name: 'catatan_kembali', maxlength: 300, placeholder: 'Contoh: 2 patah, 1 hilang' }, b.catatan_kembali))]));
}
function formBarang(b) {
  const ref = acak(), v = (k, x) => b ? b[k] : x, habis = h('input', { type: 'checkbox', checked: !!v('habis', false) });
  const f = formulir(b ? 'Ubah barang' : 'Tambah barang', 'Simpan', async x => { x.habis = habis.checked; await kirimBrg('simpanBarang', b ? Object.assign(x, { id_barang: b.id_barang }) : { baris: [x], ref_klien: ref }); dlg.close(); pesan('Barang tersimpan'); },
    bidang('Nama barang', h('input', { name: 'nama', required: true, maxlength: 80, value: v('nama', '') })), h('div.dua', null, bidang('Jumlah dibutuhkan', h('input', { name: 'butuh', type: 'number', min: 1, max: 100000, required: true, value: v('butuh', 1) })), bidang('Satuan', h('input', { name: 'satuan', maxlength: 20, value: v('satuan', 'buah') }))),
    bidang('Asal barang', pilihan('sumber', Object.entries(SUMBER_BRG), v('sumber', 'milik'))), h('label.cek', null, habis, 'Habis pakai, tidak perlu dikembalikan'), bidang('Tim yang memakai', pilihTimBrg(v('id_tim', ''))), bidang('Penanggung jawab', h('input', { name: 'pj', maxlength: 80, value: v('pj', '') })), bidang('Keterangan', h('textarea', { name: 'keterangan', maxlength: 300, placeholder: 'Contoh: pinjam dari siapa, disimpan di mana' }, v('keterangan', ''))));
  if (b) f.append(tombolHapus('Hapus ' + b.nama + ' dari daftar?', async () => { await kirimBrg('simpanBarang', { id_barang: b.id_barang, hapus: true }); dlg.close(); pesan('Barang dihapus'); }));
}
/** "Terpal | 3 lembar | Pak Fulan", "Terpal 3 lembar", atau "3 lembar terpal". Tanpa angka berarti 1 buah. */
function uraiBarang(t) {
  const [a, b, pj] = t.replace(/^\s*(?:[-•*]+|\d{1,3}[.)])\s*/, '').replace(/\*/g, '').split('|').map(x => x.trim()), S = '([a-z]+)'; if (!a) return null; let m, nama = a, butuh = 1, satuan = 'buah';
  if (b) { m = new RegExp('^(\\d+)\\s*' + S + '?', 'i').exec(b); if (!m) return null; butuh = +m[1]; satuan = m[2] || satuan; }
  else if ((m = new RegExp('^(.*[a-z)].*?)[\\s:=]+(\\d+)\\s*' + S + '?$', 'i').exec(a))) { nama = m[1].replace(/[\s:=-]+$/, ''); butuh = +m[2]; satuan = m[3] || satuan; }
  else if ((m = new RegExp('^(\\d+)\\s*(buah|lembar|pcs|unit|set|kg|roll|rol|pak|dus|meter|bilah|pasang|ikat|karung|liter|botol)\\s+(.+)$', 'i').exec(a))) { nama = m[3]; butuh = +m[1]; satuan = m[2]; }
  return butuh > 0 ? { nama, butuh, satuan: satuan.toLowerCase(), pj: pj || '' } : null;
}
function formTempelBrg() {
  const ref = acak(), hasil = h('small', { role: 'status' }), teks = h('textarea', { rows: 9, required: true, placeholder: 'Pisau sembelih | 10 buah | Nama PJ\nTerpal 3 lembar\nSpeed cutter', oninput: () => { const [l, s] = urai(); hasil.textContent = l.length + ' barang terbaca' + (l.length ? ', misalnya ' + l[0].nama + ' = ' + l[0].butuh + ' ' + l[0].satuan : '') + (s.length ? '. Belum terbaca: "' + s[0].slice(0, 60) + '"' : ''); } });
  const urai = () => { const b = teks.value.split('\n').filter(x => x.trim()), l = b.map(uraiBarang); return [l.filter(Boolean), b.filter((x, i) => !l[i])]; };
  formulir('Tempel banyak barang', 'Simpan semua', async x => { const [l, s] = urai(); if (s.length) throw new Error('Baris ini belum terbaca: "' + s[0].slice(0, 60) + '".'); await kirimBrg('simpanBarang', { baris: l.map(b => Object.assign(b, { id_tim: x.id_tim, sumber: x.sumber })), ref_klien: ref }); dlg.close(); pesan(l.length + ' barang tersimpan'); },
    bidang('Barang, satu baris satu barang', teks, 'Urutannya: nama | jumlah | penanggung jawab. Tanpa jumlah dihitung 1 buah.'), hasil, bidang('Tim yang memakai', pilihTimBrg('')), bidang('Asal barang', pilihan('sumber', Object.entries(SUMBER_BRG), 'milik')));
}
function siapkanBarang() {
  if (!saya || tab !== 'alat' || !isiBrg) return; $('#cetak')?.remove(); const garis = '( .............................. )';
  document.body.append(h('div', { id: 'cetak' }, h('style', null, '@page{size:A4 portrait;margin:12mm}'), h('div.cetakRekap.cetakRundown', null, h('h1', null, 'Ceklis perlengkapan qurban ' + saya.tahun), h('p', null, 'Panitia Qurban Yayasan Al-Hanif Cilegon. Dicetak ' + tgl(new Date(), 1) + ' WIB'),
    perTimBrg(tersaringBrg()).map(([t, l]) => [h('h2', null, t ? t.nama + (t.koordinator ? ' (' + t.koordinator + ')' : '') : 'Belum ada tim'), h('table.rekap', null, h('thead', null, h('tr', null, ['Barang', 'Butuh', 'Siap', 'Kembali', 'Catatan'].map(k => h('th', null, k)))), h('tbody', null, l.map(b => h('tr', null, [h('span', null, b.nama, h('small', null, ketBrg(b))), b.butuh + ' ' + b.satuan, b.siap || '', b.habis ? 'habis pakai' : b.kembali || '', b.catatan_kembali].map(x => h('td', null, x))))))]),
    h('div.tandaTangan', null, ['Yang menyerahkan', 'Yang menerima'].map(n => h('div', null, h('span', null, n), h('span', null, garis)))))));
}
addEventListener('beforeprint', siapkanBarang);
