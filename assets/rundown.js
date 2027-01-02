// Tab Rundown: jadwal acara, tugas, dan kontak koordinator dalam satu halaman. Semua petugas melihat, Admin mengisi.
let isiRun = null, siapaRun = '';
const HARI = ['Ahad', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const hariRun = t => HARI[new Date(t + 'T00:00:00Z').getUTCDay()] + ', ' + t.split('-').reverse().join('/'), jamRun = a => a.mulai.replace(':', '.') + (a.selesai ? '–' + a.selesai.replace(':', '.') : '');
const kiniRun = () => { const s = new Date(Date.now() + 7 * 36e5).toISOString(); return [s.slice(0, 10), s.slice(11, 16)]; };
const perHari = l => { const m = new Map(); l.forEach(a => m.set(a.tanggal, [...(m.get(a.tanggal) || []), a])); return [...m]; };
const timRun = a => isiRun.tim.find(t => t.id_tim === a.id_tim), petugasRun = a => { const t = timRun(a); return [t && 'Tim ' + t.nama, a.pj].filter(Boolean).join(', '); };
// Berlangsung sekarang: sampai jam selesainya, atau sampai acara berikutnya bila jam selesai kosong. Selesai lewat tengah malam dihitung sampai akhir hari.
function sedangRun(a, l, [hari, jam] = kiniRun()) {
  if (a.status === 'selesai' || a.tanggal !== hari || a.mulai > jam) return false;
  const lanjut = l.find(b => b.tanggal === hari && b.mulai > a.mulai), akhir = a.selesai ? (a.selesai > a.mulai ? a.selesai : '24:00') : lanjut ? lanjut.mulai : '24:00'; return jam < akhir;
}
const susunRun = d => { isiRun = d; const w = $('#wadahRun'); if (w) w.replaceChildren(...badanRun()); }, kirimRun = async (aksi, d) => susunRun(await panggil(aksi, d));
function tabRundown() {
  if (siapaRun !== saya.username) { isiRun = null; siapaRun = saya.username; }
  const w = h('div', { id: 'wadahRun', style: 'display:grid;gap:14px' }, h('p.kosong', null, 'Memuat…')); if (isiRun) w.replaceChildren(...badanRun());
  panggil('dataRundown').then(d => { if (!dlg.open || !isiRun) susunRun(d); }).catch(e => { if (e.kode === 'SESI') return keluar(); if (!isiRun) w.replaceChildren(h('div.info.salah', null, e.message)); });
  return [w];
}
// Kontak koordinator dan wakilnya diisi di tab Relawan; di sini hanya kontak di luar tim.
const kontakRun = () => [...isiRun.tim.filter(t => t.koordinator).map(t => ({ nama: t.koordinator, tugas: 'Koordinator ' + t.nama, no_wa: t.no_wa, wakil: t.wakil })), ...isiRun.kontak];
function teksRundown(hari, l) {
  return ['*Rundown Qurban ' + saya.tahun + '*', '*' + hariRun(hari) + '*', '', ...l.map(a => '*' + jamRun(a) + '* ' + a.kegiatan + [a.tempat && '\n   Tempat: ' + a.tempat, petugasRun(a) && '\n   Petugas: ' + petugasRun(a), a.catatan && '\n   ' + a.catatan].filter(Boolean).join('')), '', 'Panitia Qurban Yayasan Al-Hanif'].join('\n');
}
function badanRun() {
  const d = isiRun, admin = punya('admin'), tandai = punya('admin', 'panitia'), kontak = kontakRun(), kosong = d.tim.filter(t => !t.koordinator);
  const baris = a => { const kini = sedangRun(a, d.acara); return h('div.acara' + (kini ? '.kini' : '') + (a.status === 'selesai' ? '.beres' : ''), null, h('b.jam', null, jamRun(a)),
    h('div', null, h('b', null, a.kegiatan), kini && h('span.tanda.LUNAS', null, 'Sekarang'), a.tempat && h('small', null, 'Tempat: ' + a.tempat), petugasRun(a) && h('small', null, 'Petugas: ' + petugasRun(a)), a.catatan && h('small', null, a.catatan)),
    tandai && h('div.baris', null, h('button.tbl.polos.kecil', { onclick: ev => sibuk(ev.currentTarget, 'Menyimpan…', () => kirimRun('tandaiAcara', { id_acara: a.id_acara, selesai: a.status !== 'selesai' })) }, a.status === 'selesai' ? 'Batalkan selesai' : 'Tandai selesai'), admin && h('button.tbl.polos.kecil', { onclick: () => formAcara(a) }, 'Ubah'))); };
  return [h('div.baris', null, admin && h('button.tbl', { onclick: () => formAcara() }, 'Tambah acara'), admin && h('button.tbl.polos', { onclick: formTempel }, 'Tempel banyak acara'), (d.acara.length > 0 || kontak.length > 0) && h('button.tbl.polos', { onclick: () => print() }, 'Cetak')),
    ...(d.acara.length ? perHari(d.acara).map(([t, l]) => h('section.kartu', null, h('div.baris', { style: 'justify-content:space-between' }, h('h2', null, hariRun(t)), h('button.tbl.polos.kecil', { onclick: () => salin(teksRundown(t, l), 'Rundown disalin, tinggal ditempel di grup WhatsApp') }, 'Salin untuk WhatsApp')), l.map(baris)))
      : [h('div.kartu.kosong', null, 'Belum ada acara.' + (admin ? ' Tekan Tambah acara, atau tempel rundown yang sudah ada.' : ' Rundown diisi oleh Admin.'))]),
    h('section.kartu', null, h('div.baris', { style: 'justify-content:space-between' }, h('h2', null, 'Kontak koordinator'), admin && h('button.tbl.polos.kecil', { onclick: () => formKontak() }, 'Tambah kontak')),
      kontak.length ? h('ul.anggota', null, kontak.map(k => h('li', null, h('b', null, k.nama), h('small', null, k.tugas + (k.wakil ? ' · Wakil: ' + k.wakil : '')), h('div.baris', null, k.no_wa ? h('a.tbl.polos.kecil', { href: 'https://wa.me/' + k.no_wa, target: '_blank', rel: 'noopener' }, 'Chat WA') : h('small', null, 'Nomor WhatsApp belum diisi'), k.no_wa && h('a.tbl.polos.kecil', { href: 'tel:+' + k.no_wa }, 'Telepon'), admin && k.id_kontak && h('button.tbl.polos.kecil', { onclick: () => formKontak(k) }, 'Ubah'))))) : h('p', null, 'Belum ada kontak.'),
      tandai && h('small', null, 'Koordinator tim diisi di menu Relawan, bagian Tim.' + (kosong.length ? ' Belum ada koordinatornya: ' + kosong.map(t => t.nama).join(', ') + '.' : '')))];
}
const tombolHapus = (tanya, f) => h('button.tbl.bahaya', { type: 'button', onclick: ev => { if (confirm(tanya)) sibuk(ev.target, 'Menghapus…', f); } }, 'Hapus');
const tanggalAkhir = () => isiRun.acara.length ? isiRun.acara[isiRun.acara.length - 1].tanggal : '';
function formAcara(a) {
  const ref = acak(), v = k => a ? a[k] : '', isi = (n, m, x) => h('input', Object.assign({ name: n, maxlength: m, value: v(n) }, x));
  const f = formulir(a ? 'Ubah acara' : 'Tambah acara', 'Simpan', async x => { await kirimRun('simpanAcara', a ? Object.assign(x, { id_acara: a.id_acara }) : { baris: [x], ref_klien: ref }); dlg.close(); pesan('Acara tersimpan'); },
    bidang('Tanggal', h('input', { name: 'tanggal', type: 'date', required: true, value: a ? a.tanggal : tanggalAkhir() })), h('div.dua', null, bidang('Mulai', h('input', { name: 'mulai', type: 'time', required: true, value: v('mulai') })), bidang('Selesai', h('input', { name: 'selesai', type: 'time', value: v('selesai') }), 'Boleh kosong.')),
    bidang('Kegiatan', isi('kegiatan', 120, { required: true })), bidang('Tempat', isi('tempat', 80, { placeholder: 'Contoh: AHIBS Cikerai' })), bidang('Tim', pilihan('id_tim', [['', 'Tidak ada'], ...isiRun.tim.map(t => [t.id_tim, t.nama])], v('id_tim'))), bidang('Penanggung jawab', isi('pj', 80), 'Boleh kosong bila sudah ada timnya.'), bidang('Catatan', h('textarea', { name: 'catatan', maxlength: 300 }, v('catatan'))));
  if (a) f.append(tombolHapus('Hapus acara "' + a.kegiatan + '"?', async () => { await kirimRun('simpanAcara', { id_acara: a.id_acara, hapus: true }); dlg.close(); pesan('Acara dihapus'); }));
}
/** "06.30-08.00 Sholat Idul Adha | MIAN | Ust. Fulan" menjadi satu acara. Mengembalikan null bila tidak diawali jam. */
function uraiAcara(t) {
  const m = /^\W*(\d{1,2})[.:](\d\d)(?:\s*(?:-|–|—|s\/?d|sampai)\s*(\d{1,2})[.:](\d\d))?(?:\s*WIB\b)?[\s:,|–-]*(.+)$/i.exec(t.trim()); if (!m) return null;
  const j = (a, b) => a === undefined ? '' : a.padStart(2, '0') + ':' + b, [kegiatan, tempat, pj] = m[5].split('|').map(x => x.replace(/\*/g, '').trim()); return kegiatan && +m[1] < 24 && +m[2] < 60 && (m[3] === undefined || (+m[3] < 24 && +m[4] < 60)) ? { mulai: j(m[1], m[2]), selesai: j(m[3], m[4]), kegiatan, tempat: tempat || '', pj: pj || '' } : null;
}
function formTempel() {
  const ref = acak(), hasil = h('small', { role: 'status' }), teks = h('textarea', { rows: 9, required: true, placeholder: '06.30-07.30 Sholat Idul Adha | MIAN\n08.00-08.30 Briefing panitia | AHIBS | Ketua panitia', oninput: () => { const [l, s] = urai(); hasil.textContent = l.length + ' acara terbaca' + (s.length ? '. Belum terbaca: "' + s[0].slice(0, 60) + '"' + (s.length > 1 ? ' dan ' + (s.length - 1) + ' baris lain' : '') : ''); } });
  const urai = () => { const b = teks.value.split('\n').filter(x => x.trim()), l = b.map(uraiAcara); return [l.filter(Boolean), b.filter((x, i) => !l[i])]; };
  formulir('Tempel banyak acara', 'Simpan semua', async x => { const [l, s] = urai(); if (s.length) throw new Error('Baris ini tidak diawali jam: "' + s[0].slice(0, 60) + '". Perbaiki atau hapus dulu.'); await kirimRun('simpanAcara', { baris: l.map(a => Object.assign(a, { tanggal: x.tanggal })), ref_klien: ref }); dlg.close(); pesan(l.length + ' acara tersimpan'); },
    bidang('Tanggal', h('input', { name: 'tanggal', type: 'date', required: true, value: tanggalAkhir() }), 'Satu kali tempel untuk satu hari.'), bidang('Acara, satu baris satu acara', teks, 'Urutannya: jam, kegiatan | tempat | penanggung jawab. Tempat dan penanggung jawab boleh tidak ada.'), hasil);
}
function formKontak(k) {
  const v = n => k ? k[n] : '', f = formulir(k ? 'Ubah kontak' : 'Tambah kontak', 'Simpan', async x => { await kirimRun('simpanKontak', Object.assign(x, { id_kontak: k && k.id_kontak })); dlg.close(); pesan('Kontak tersimpan'); },
    bidang('Nama', h('input', { name: 'nama', required: true, maxlength: 60, value: v('nama') })), bidang('Tugas', h('input', { name: 'tugas', required: true, maxlength: 80, value: v('tugas'), placeholder: 'Contoh: Ketua panitia, dokter hewan' })), bidang('Nomor WhatsApp', h('input', { name: 'no_wa', type: 'tel', value: v('no_wa'), placeholder: '081234567890' }), 'Terlihat oleh semua petugas yang punya akun panel.'));
  if (k) f.append(tombolHapus('Hapus kontak ' + k.nama + '?', async () => { await kirimRun('simpanKontak', { id_kontak: k.id_kontak, hapus: true }); dlg.close(); pesan('Kontak dihapus'); }));
}
function siapkanRundown() {
  if (!saya || tab !== 'rundown' || !isiRun) return; $('#cetak')?.remove(); const tbl = (kepala, l) => h('table.rekap', null, h('thead', null, h('tr', null, kepala.map(k => h('th', null, k)))), h('tbody', null, l.map(b => h('tr', null, b.map(x => h('td', null, x)))))), kontak = kontakRun();
  document.body.append(h('div', { id: 'cetak' }, h('style', null, '@page{size:A4 portrait;margin:12mm}'), h('div.cetakRekap.cetakRundown', null, h('h1', null, 'Rundown qurban ' + saya.tahun), h('p', null, 'Panitia Qurban Yayasan Al-Hanif Cilegon. Dicetak ' + tgl(new Date(), 1) + ' WIB'),
    perHari(isiRun.acara).map(([t, l]) => [h('h2', null, hariRun(t)), tbl(['Jam', 'Kegiatan', 'Tempat', 'Petugas'], l.map(a => [jamRun(a), a.catatan ? h('span', null, a.kegiatan, h('small', null, a.catatan)) : a.kegiatan, a.tempat, petugasRun(a)]))]),
    kontak.length > 0 && [h('h2', null, 'Kontak koordinator'), tbl(['Tugas', 'Nama', 'WhatsApp'], kontak.map(k => [k.tugas, k.nama + (k.wakil ? ' (wakil: ' + k.wakil + ')' : ''), k.no_wa ? k.no_wa.replace(/^62/, '0') : '-']))])));
}
addEventListener('beforeprint', siapkanRundown);
