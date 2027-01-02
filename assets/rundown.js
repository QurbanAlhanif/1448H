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
// Satu baris kontak, dipakai juga di tab Kendali: nama di kiri, tombol simbol WhatsApp dan telepon di kanan.
const SIMBOL_KONTAK = { wa: '<svg class="ikon isi" viewBox="0 0 24 24" aria-hidden="true"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/></svg>', telepon: '<svg class="ikon" viewBox="0 0 24 24" aria-hidden="true"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>' };
function tombolKontak(jenis, label, atr) { const a = h('a.tbl.polos.kecil.simbol', Object.assign({ title: label, 'aria-label': label }, atr)); a.innerHTML = SIMBOL_KONTAK[jenis]; return a; }
const barisKontak = (k, tag, ...tambahan) => h(tag, null, h('div', null, h('b', null, k.nama), h('small', null, k.tugas + (k.wakil ? ' · Wakil: ' + k.wakil : ''))),
  h('div.aksiKontak', null, k.no_wa ? [tombolKontak('wa', 'Chat WhatsApp ' + k.nama, { href: 'https://wa.me/' + k.no_wa, target: '_blank', rel: 'noopener' }), tombolKontak('telepon', 'Telepon ' + k.nama, { href: 'tel:+' + k.no_wa })] : h('small', null, 'Nomor belum diisi'), tambahan));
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
      kontak.length ? h('ul.anggota', null, kontak.map(k => barisKontak(k, 'li.unitSembelih', admin && k.id_kontak && h('button.tbl.polos.kecil', { onclick: () => formKontak(k) }, 'Ubah')))) : h('p', null, 'Belum ada kontak.'),
      tandai && h('small', null, 'Koordinator tim diisi di tab Relawan, bagian Tim.' + (kosong.length ? ' Belum ada koordinatornya: ' + kosong.map(t => t.nama).join(', ') + '.' : '')))];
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
