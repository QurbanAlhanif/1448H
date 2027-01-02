// Tab Laporan akhir: semua hasil qurban dalam satu berkas yang bisa dicetak atau disimpan sebagai PDF, dan ringkasannya untuk grup WhatsApp. Isinya jumlah saja, tanpa nama pequrban.
let isiLap = null, siapaLap = '', uangLap = null, urutLap = 0;
const CATATAN_LAP = { hasil: 'Hal yang berjalan baik', kendala: 'Kendala', saran: 'Saran untuk tahun depan' }, nLap = n => Math.round(n || 0).toLocaleString('id-ID'), bolehUangLap = () => punya('superadmin', 'keuangan');
function tabLaporan() {
  if (siapaLap !== saya.username) { isiLap = uangLap = null; siapaLap = saya.username; }
  const w = h('div', { id: 'wadahLaporan', style: 'display:grid;gap:14px' }, h('p.kosong', null, 'Memuat…')); if (isiLap) w.replaceChildren(...badanLap()); muatLap(w); return [w];
}
function susunLap(d) { urutLap++; isiLap = d; $('#wadahLaporan')?.replaceChildren(...badanLap()); }
async function muatLap(w) {
  const no = ++urutLap;
  try { const [d, u] = await Promise.all([panggil('dataLaporan'), uangLap && panggil('dataAnggaran')]); if (no !== urutLap) return; if (u && uangLap) uangLap = u; susunLap(d); }
  catch (e) { if (e.kode === 'SESI') return keluar(); if (no === urutLap) w.replaceChildren(h('div.info.salah', null, e.message), ...(isiLap ? badanLap() : [])); }
}
const jmlLap = (l, f) => l.reduce((t, x) => t + f(x), 0);
/** Angka yang dipakai bersama oleh laporan dan ringkasan WhatsApp. */
function angkaLap(d) {
  const s = d.hewan.filter(x => x.sapi), o = d.hewan.filter(x => !x.sapi), n = d.neraca, kg = jmlLap([n.sapi, n.domba], x => jmlLap(Object.values(x.kg), y => y)), warga = k => jmlLap(d.bagi, x => x[k]) + (d.kupon[k] || 0);
  return { sapi: jmlLap(s, x => x.sembelih), domba: jmlLap(o, x => x.sembelih), kg, tulang: n.sapi.kg.tulang + n.domba.kg.tulang, timbang: n.sapi.ditimbang + n.domba.ditimbang, wSapi: warga('b_sapi'), wDomba: warga('b_domba'), utuh: jmlLap(d.bagi, x => x.b_utuh), hidup: d.kirim.sudah + d.jemput.sudah };
}
function belumLap(d) {
  const b = (n, t) => n > 0 && nLap(n) + ' ' + t;
  return [b(d.sembelih.ekor - d.sembelih.sudah, 'hewan belum ditandai disembelih'), b(d.belum_dibagi, 'pequrban patungan belum dibagi ke sapi'), b(d.daging.perlu - d.daging.diambil, 'pequrban belum mengambil daging'), b(d.kirim.perlu - d.kirim.sudah, 'hewan belum terkirim'), b(d.jemput.perlu - d.jemput.sudah, 'hewan belum diambil di kandang'),
    b(d.neraca.sapi.disembelih + d.neraca.domba.disembelih - d.neraca.sapi.ditimbang - d.neraca.domba.ditimbang, 'hewan belum dicatat beratnya'), b(d.timbang.belum, 'bungkus kurang masih ditahan')].filter(Boolean);
}
function bagianLap(d) {
  const a = angkaLap(d), kartu = (judul, ...isi) => h('section.kartu', null, h('h2', null, judul), ...isi), hari = w => tgl(w, 1).replace(':', '.'), m = Object.entries(d.masalah), berat = [['sapi', 'Sapi'], ['domba', 'Domba dan kambing']].filter(([k]) => d.neraca[k].disembelih || d.neraca[k].ditimbang);
  const bagi = [...d.bagi.filter(x => x.b_sapi || x.b_domba || x.b_utuh), ...(d.kupon.tukar ? [{ kelompok: 'Kupon warga', penerima: d.kupon.tukar, b_sapi: d.kupon.b_sapi, b_domba: d.kupon.b_domba, b_utuh: 0 }] : [])];
  return [kartu('Ringkasan', tblAng(['', 'Jumlah'], [['Pequrban', nLap(d.pequrban)], ['Sapi disembelih', nLap(a.sapi) + ' ekor'], ['Domba dan kambing disembelih', nLap(a.domba) + ' ekor'], ['Hewan dikirim atau diambil hidup', nLap(a.hidup) + ' ekor'], ['Pequrban yang sudah mengambil daging', nLap(d.daging.diambil) + ' dari ' + nLap(d.daging.perlu)], ...(d.disedekahkan ? [['Pequrban yang menyedekahkan semua dagingnya', nLap(d.disedekahkan)]] : []), ['Bungkus untuk warga dan lembaga', nLap(a.wSapi + a.wDomba)], ['Relawan dan panitia hadir', nLap(d.relawan.hadir) + ' dari ' + nLap(d.relawan.orang)]])),
    kartu('Hewan qurban', d.hewan.length ? h('p', null, 'Dalam ekor. Hidup berarti sudah dikirim atau diambil dalam keadaan hidup.') : '', d.hewan.length ? tblAng(['Jenis', 'Pesan', 'Sembelih', 'Hidup'], d.hewan.map(x => [x.kelas, angka(x.pesanan), angka(x.sembelih), angka(x.keluar)]), ['Jumlah', ...['pesanan', 'sembelih', 'keluar'].map(k => angka(jmlLap(d.hewan, x => x[k])))]) : h('p', null, 'Belum ada pesanan.'),
      d.sembelih.mulai && h('p', null, 'Hewan pertama tercatat disembelih ' + hari(d.sembelih.mulai) + ' WIB, yang terakhir ' + hari(d.sembelih.selesai) + ' WIB.'), m.length > 0 && h('p', null, 'Hewan bermasalah: ' + m.map(([k, n]) => (KONDISI_HEWAN[k] || k).toLowerCase() + ' ' + n + ' ekor').join(', ') + '.')),
    a.kg > 0 && kartu('Berat hasil', tblAng(['', ...berat.map(x => x[1])], [...Object.entries(BAGIAN_BERAT).map(([k, n]) => [n, ...berat.map(([j]) => kgBerat(d.neraca[j].kg[k]))]), ['Hewan yang ditimbang', ...berat.map(([j]) => d.neraca[j].ditimbang + ' dari ' + d.neraca[j].disembelih)]], ['Jumlah', ...berat.map(([j]) => kgBerat(jmlLap(Object.values(d.neraca[j].kg), x => x)))])),
    kartu('Pembagian daging', bagi.length ? tblAng(['Kelompok', 'Penerima', 'Sapi', 'Domba', 'Utuh'], bagi.map(x => [x.kelompok, angka(x.penerima), angka(x.b_sapi), angka(x.b_domba), angka(x.b_utuh)]), ['Jumlah', ...['penerima', 'b_sapi', 'b_domba', 'b_utuh'].map(k => angka(jmlLap(bagi, x => x[k])))]) : h('p', null, 'Belum ada penyerahan yang dicatat.'),
      h('p', null, 'Sapi dan domba dalam bungkus, utuh dalam ekor. Di luar daging untuk pequrban. Satu penerima bisa mewakili satu RT atau satu lembaga.' + (d.kupon.buat ? ' Kupon ditukar ' + nLap(d.kupon.tukar) + ' dari ' + nLap(d.kupon.buat) + '.' : '') + (d.timbang.cek ? ' Cek timbangan ' + nLap(d.timbang.cek) + ' kali, ' + nLap(d.timbang.kurang) + ' di antaranya kurang.' : ''))),
    d.relawan.tim.length > 0 && kartu('Panitia dan relawan', tblAng(['Tim', 'Terdaftar', 'Hadir'], d.relawan.tim.map(t => [t.tim, angka(t.orang), angka(t.hadir)]), ['Jumlah', angka(d.relawan.orang), angka(d.relawan.hadir)]))].filter(Boolean);
}
const catatanLap = d => Object.entries(CATATAN_LAP).filter(([k]) => d.catatan[k]).map(([k, n]) => h('div', null, h('h3', null, n), h('p', { style: 'white-space:pre-line' }, d.catatan[k])));
const keuanganLap = () => uangLap && bolehUangLap() ? bagianRingkas(hitungAnggaran(uangLap, data.pesanan, Object.fromEntries(hitungRekap().hewan.map(x => [x.kelas, x.jumlah])))) : [];
function teksLap(d) {
  const a = angkaLap(d), b = (ada, t) => ada && '- ' + t, bungkus = [a.wSapi && nLap(a.wSapi) + ' bungkus sapi', a.wDomba && nLap(a.wDomba) + ' bungkus domba dan kambing', a.utuh && nLap(a.utuh) + ' ekor utuh'].filter(Boolean).join(', ');
  const isi = [b(d.pequrban, 'Pequrban: ' + nLap(d.pequrban) + ' orang'), b(a.sapi, 'Sapi disembelih: ' + nLap(a.sapi) + ' ekor'), b(a.domba, 'Domba dan kambing disembelih: ' + nLap(a.domba) + ' ekor'), b(a.hidup, 'Hewan dikirim atau diambil hidup: ' + nLap(a.hidup) + ' ekor'), b(a.kg - a.tulang > 0, 'Hasil daging, tetelan, dan jeroan: ' + kgBerat(a.kg - a.tulang) + (a.timbang < d.neraca.sapi.disembelih + d.neraca.domba.disembelih ? ' dari ' + a.timbang + ' hewan yang ditimbang' : '')),
    b(bungkus, 'Dibagikan ke warga dan lembaga: ' + bungkus), b(d.relawan.hadir, 'Panitia dan relawan yang hadir: ' + nLap(d.relawan.hadir) + ' orang')].filter(Boolean);
  return tandaiUji('*Laporan Qurban Al-Hanif ' + d.tahun + '*\n\nAlhamdulillah, berikut hasil pelaksanaan qurban tahun ini:\n\n' + isi.join('\n') + '\n\n_Data per ' + tgl(d.waktu, 1).replace(':', '.') + ' WIB_\n\nJazakumullahu khairan kepada semua pequrban, panitia, dan relawan. Semoga Allah menerima qurban kita semua.\n\nPanitia Qurban Yayasan Al-Hanif Cilegon');
}
function dialogTeksLap() {
  const t = h('textarea', { rows: 16 }); t.value = teksLap(isiLap); const sisa = belumLap(isiLap);
  dialog('Ringkasan untuk grup WA', sisa.length > 0 && h('div.info', null, 'Datanya belum lengkap: ' + sisa.join(', ') + '.'), bidang('Teks', t, 'Boleh diubah dulu. Isinya jumlah saja, tanpa nama dan tanpa uang.'), h('button.tbl', { type: 'button', onclick: () => salin(t.value, 'Ringkasan disalin, siap ditempel di grup WA') }, 'Salin'));
}
function formCatatanLap() {
  const c = isiLap.catatan;
  formulir('Catatan panitia', 'Simpan', async x => { susunLap(await panggil('simpanCatatanLaporan', { ...x, versi: c.versi })); dlg.close(); pesan('Catatan tersimpan'); }, h('p', null, 'Ikut tercetak di laporan akhir, tetapi tidak masuk ringkasan grup WA.'), ...Object.entries(CATATAN_LAP).map(([k, n]) => bidang(n, h('textarea', { name: k, rows: 4, maxlength: 3000 }, c[k]))));
}
function badanLap() {
  const d = isiLap, sisa = belumLap(d), cat = catatanLap(d), atur = punya('admin', 'panitia');
  const uang = bolehUangLap() && h('label.cek', null, h('input', { type: 'checkbox', checked: !!uangLap, onchange: async ev => { const k = ev.target; if (!k.checked) { uangLap = null; return susunLap(isiLap); } k.disabled = true; try { uangLap = await panggil('dataAnggaran'); susunLap(isiLap); } catch (e) { if (e.kode === 'SESI') return keluar(); k.disabled = k.checked = false; pesan(e.message, 'salah'); } } }), h('span', null, 'Sertakan keuangan', h('small', { style: 'display:block' }, 'Hanya Keuangan dan Super Admin yang melihat pilihan ini. Tidak masuk ringkasan grup WA.')));
  return [h('div.kartu', null, h('h2', null, 'Laporan akhir qurban ' + d.tahun), h('p', null, 'Dihitung dari catatan di aplikasi. Untuk menyimpannya sebagai PDF, tekan Cetak lalu pilih Simpan sebagai PDF.'), uang, h('div.baris', null, h('button.tbl', { onclick: () => { siapkanLap(); print(); } }, 'Cetak atau simpan PDF'), h('button.tbl.polos', { onclick: dialogTeksLap }, 'Ringkasan untuk grup WA'))),
    sisa.length > 0 && h('div.info', null, h('b', null, 'Belum lengkap'), h('ul.anggota', null, sisa.map(t => h('li', null, t)))), ...bagianLap(d), ...keuanganLap(),
    (atur || cat.length > 0) && h('section.kartu', null, h('div.baris', { style: 'justify-content:space-between' }, h('h2', null, 'Catatan panitia'), atur && h('button.tbl.polos.kecil', { onclick: formCatatanLap }, cat.length ? 'Ubah' : 'Tulis catatan')), ...(cat.length ? cat : [h('p', null, 'Belum ada catatan. Isi setelah evaluasi.')]), d.catatan.waktu && h('small', null, 'Diubah ' + tgl(d.catatan.waktu, 1) + ' WIB oleh ' + d.catatan.oleh + '.'))].filter(Boolean);
}
let judulLap = '';
function siapkanLap() {
  if (!saya || tab !== 'laporan' || !isiLap) return; $('#cetak')?.remove(); const d = isiLap, cat = catatanLap(d);
  document.body.append(h('div', { id: 'cetak' }, h('style', null, '@page{size:A4 portrait;margin:12mm}'), h('div.cetakRekap', null, h('h1', null, 'Laporan akhir qurban ' + d.tahun), h('p', null, 'Panitia Qurban Yayasan Al-Hanif Cilegon. Data ' + tgl(d.waktu, 1) + ' WIB' + (modeUji ? '. UJICOBA, bukan data sungguhan' : '')), ...bagianLap(d), ...keuanganLap(), cat.length > 0 && h('section.kartu', null, h('h2', null, 'Catatan panitia'), ...cat))));
  if (!judulLap) judulLap = document.title; document.title = (modeUji ? 'UJICOBA ' : '') + 'Laporan akhir qurban ' + d.tahun; // menjadi nama berkas PDF
}
addEventListener('beforeprint', siapkanLap);
addEventListener('afterprint', () => { if (judulLap) { document.title = judulLap; judulLap = ''; } });
