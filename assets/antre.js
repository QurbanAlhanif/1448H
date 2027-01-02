// Tab Antrian sembelih untuk petugas: memanggil nomor, menandai selesai, dan memasang QR pendaftaran.
const JALUR = { D: 'Domba dan kambing', S: 'Sapi' }, PANGGILAN = { Bpk: 'Bapak', Ibu: 'Ibu', Sdr: 'Saudara', Sdri: 'Saudari' };
let isiAntre = null, siapaAntre = '', sibukAntre = 0;
const alamatQr = kode => alamatWeb + 'antrean.html?q=' + kode;
function kelompokAntre(l) {
  const m = new Map(); l.forEach(a => { const k = a.jalur + a.nomor + a.status; if (!m.has(k)) m.set(k, { jalur: a.jalur, nomor: a.nomor, label: a.label, status: a.status, urutan: a.urutan, waktu_panggil: a.waktu_panggil, orang: [] }); m.get(k).orang.push(a); });
  return [...m.values()].sort((a, b) => a.urutan - b.urutan || a.nomor - b.nomor);
}
function tabAntre() {
  if (siapaAntre !== saya.username) { isiAntre = null; siapaAntre = saya.username; }
  const wadah = h('div', { id: 'wadahAntre', style: 'display:grid;gap:14px' }, h('p.kosong', null, 'Memuat…')); if (isiAntre) wadah.replaceChildren(...badanAntre());
  muatAntre(wadah); return [wadah];
}
const susunAntre = d => { isiAntre = d; const w = $('#wadahAntre'); if (w) w.replaceChildren(...badanAntre()); };
async function muatAntre(w) {
  const no = ++sibukAntre;
  try { const d = await panggil('dataAntre'); if (no === sibukAntre) susunAntre(d); } catch (e) { if (e.kode === 'SESI') return keluar(); if (!isiAntre && w) w.replaceChildren(h('div.info.salah', null, e.message)); }
}
setInterval(() => { if (saya && tab === 'antre' && $('#wadahAntre') && !document.hidden && !dlg.open) muatAntre(); }, 15e3);
async function kirimAntre(aksi, d) { sibukAntre++; try { susunAntre(await panggil(aksi, d)); sibukAntre++; if (isiAntre.wa && (d.ke || aksi === 'tambahAntre')) panggil('dorongWa').catch(() => {}); } catch (e) { if (e.kode === 'SUDAH') await muatAntre(); throw e; } }
const tandaiAntre = (g, ke) => kirimAntre('tandaiAntre', { id_antrean: g.orang[0].id_antrean, dari: g.status, ke });
function badanAntre() {
  const d = antreTunda(isiAntre), tbl = (teks, f, kelas = '.polos') => h('button.tbl.kecil' + kelas, { onclick: ev => sibuk(ev.currentTarget, 'Menyimpan…', f) }, teks);
  const orang = g => h('div', null, g.orang.map(a => h('div', null, h('b', null, a.sebutan + ' ' + a.nama), h('small', null, 'ID#' + a.id + ' · ' + a.kelas + (a.grup && kodeSapi(a.grup) ? ' ' + a.grup : '') + ' · ' + (a.keperluan === 'sembelih' ? 'menyembelih sendiri' : 'melihat') + (a.batal ? ' · PESANAN DIBATALKAN' : '')), a.hewan && h('small', null, teksArea(a) + (a.minta && g.status !== 'selesai' ? ' · ' + (a.minta.status === 'dibawa' ? 'hewan sudah dibawa ' : 'hewan dipanggil ') + tgl(a.minta.waktu, 1).slice(-5) : '')), g.status === 'dipanggil' && a.diingatkan === 'panggil' && h('small', null, 'WA panggilan dikirim'), g.status === 'dipanggil' && a.diingatkan === 'gagal' && h('small', null, 'WA panggilan tidak terkirim'), g.status === 'menunggu' && a.diingatkan === 'wa' && h('small', null, 'Pengingat WA dikirim'), g.status === 'menunggu' && a.diingatkan === 'gagal' && h('small', null, 'Pengingat WA tidak terkirim'))));
  const baris = (g, ...tombol) => h('div.antre1' + (g.status === 'dipanggil' ? '.panggil' : '.garis'), null, h('div.nomorKecil', null, g.label), orang(g), tombol.length > 0 && h('div.baris', null, tombol));
  // Hewannya dipanggil lewat speaker kandang. Satu sapi patungan cukup satu tombol.
  const hewan = g => [...new Map(g.orang.filter(a => a.hewan && !a.batal).map(a => [a.hewan, a])).values()].map(a => tombolHewan(a.hewan, !!a.minta, () => muatAntre()));
  const lepas = g => h('button.tbl.polos.kecil', { onclick: () => dialog('Batalkan antrian ' + g.label, h('p', null, 'Pilih pequrban yang keluar dari antrian.'), g.orang.map(a => tbl(a.sebutan + ' ' + a.nama + ' (ID#' + a.id + ')', async () => { await kirimAntre('tandaiAntre', { id_antrean: a.id_antrean, dari: g.status, ke: 'batal' }); dlg.close(); }, '.bahaya')).flat()) }, 'Batalkan');
  const kolom = j => {
    const l = kelompokAntre(d.daftar.filter(a => a.jalur === j)), s = x => l.filter(g => g.status === x), tunggu = s('menunggu'), panggil = s('dipanggil'), lewat = s('lewat'), selesai = s('selesai');
    return h('section.kartu', null, h('div', null, h('h2', null, JALUR[j]), h('small', null, tunggu.length + ' menunggu · ' + selesai.length + ' selesai')),
      panggil.map(g => baris(g, h('button.tbl.kecil', { onclick: () => tundaAntre(g) }, 'Selesai'), hewan(g), h('button.tbl.polos.kecil', { onclick: () => bunyikan(g) }, '🔊 Bunyikan'), tbl('Tidak hadir', () => tandaiAntre(g, 'lewat')), tbl('Batal panggil', () => tandaiAntre(g, 'menunggu')))),
      tunggu.length ? h('button.tbl', { onclick: ev => sibuk(ev.currentTarget, 'Memanggil…', () => tandaiAntre(tunggu[0], 'dipanggil')) }, 'Panggil ' + tunggu[0].label) : h('p', null, 'Tidak ada yang menunggu.'),
      tunggu.map((g, i) => baris(g, ...(i ? [tbl('Panggil duluan', () => tandaiAntre(g, 'dipanggil'))] : []), hewan(g), lepas(g))),
      lewat.length > 0 && h('details', { open: true }, h('summary', null, lewat.length + ' tidak hadir saat dipanggil'), lewat.map(g => baris(g, tbl('Panggil lagi', () => tandaiAntre(g, 'dipanggil')), tbl('Antre lagi di belakang', () => tandaiAntre(g, 'menunggu')), lepas(g)))),
      selesai.length > 0 && h('details', null, h('summary', null, selesai.length + ' selesai'), selesai.map(g => g.orang.some(x => x.tunda) ? baris(g, h('small', null, 'Menunggu terkirim'), h('button.tbl.polos.kecil', { onclick: () => urungAntre(g) }, 'Salah tekan')) : baris(g, tbl('Kembalikan', () => tandaiAntre(g, 'dipanggil'))))));
  };
  return [...kotakTunda('tandaiAntre'), h('div.kartu', null, h('div.baris', { style: 'justify-content:space-between' }, h('div', null, h('b', null, 'Pendaftaran lewat QR ' + (d.buka ? 'dibuka' : 'ditutup')), h('small', { style: 'display:block' }, d.buka ? 'Pequrban bisa mendaftar dengan scan QR di lokasi.' : 'Petugas tetap bisa menambahkan pequrban dan memanggil.')),
      h('div.baris', null, d.kode && h('button.tbl.polos.kecil', { onclick: dialogQr }, 'Lihat dan cetak QR'), tbl(d.buka ? 'Tutup pendaftaran' : 'Buka pendaftaran', () => kirimAntre('aturAntre', { buka: !d.buka }), d.buka ? '.polos' : ''), h('button.tbl.polos.kecil', { onclick: tambahAntre }, 'Tambah pequrban'), h('button.tbl.polos.kecil', { onclick: () => dialogSuara() }, 'Atur suara'))),
      h('div', null, h('b', null, 'Speaker kandang ' + (d.speaker || speakerHidup ? 'menyala' : 'belum menyala')), h('small', { style: 'display:block' }, d.speaker || speakerHidup ? 'Tombol "Panggil hewan" terdengar di kandang.' : 'Nyalakan dulu di perangkat yang tersambung ke speaker kandang, dari menu ini atau menu Area kandang.')), kotakSpeaker(),
      !d.wa && h('div.info', null, 'Pengiriman WhatsApp otomatis belum aktif, jadi pengingat dan panggilan tidak terkirim.')),
    h('div.jalurAntre', null, kolom('D'), kolom('S')),
    punya('admin', 'panitia') && d.daftar.length > 0 && h('div', null, h('button.tbl.polos.kecil', { onclick: () => { const b = h('button.tbl.bahaya', { onclick: () => sibuk(b, 'Mengosongkan…', async () => { await kirimAntre('aturAntre', { kosongkan: true }); dlg.close(); pesan('Antrian dikosongkan'); }) }, 'Ya, kosongkan'); dialog('Kosongkan antrian', h('p', null, 'Semua nomor dihapus dari antrian, dan nomor berikutnya mulai lagi dari 1. Pakai setelah percobaan atau sebelum hari baru.'), b); } }, 'Kosongkan antrian'))].filter(Boolean);
}
function tambahAntre() {
  const siapa = h('small', { role: 'status' }), cari = ev => { const n = Number(ev.target.value.replace(/\D/g, '')), p = n && data.pesanan.find(x => Number(x.id) === n); siapa.textContent = p ? p.sebutan + ' ' + p.nama_pequrban + ', ' + p.kelas + (dikelola(p.pengelolaan) ? '' : ' (tidak disembelih di Al-Hanif)') : n ? 'ID tidak ditemukan' : ''; };
  formulir('Tambah ke antrian', 'Tambahkan', async d => { await kirimAntre('tambahAntre', d); dlg.close(); pesan('Pequrban masuk antrian'); }, bidang('Nomor ID qurban', h('input', { name: 'id', required: true, inputmode: 'numeric', oninput: cari })), siapa,
    bidang('Keperluan', pilihan('keperluan', [['sembelih', 'Menyembelih sendiri'], ['lihat', 'Melihat penyembelihan']], 'sembelih')), h('small', null, 'Pengingat dan panggilan dikirim ke nomor WhatsApp di pesanannya.'));
}
function dialogQr() {
  const baru = h('button.tbl.polos', { onclick: () => { if (confirm('Buat QR baru? QR yang sudah dicetak tidak bisa dipakai lagi.')) sibuk(baru, 'Membuat…', async () => { await kirimAntre('aturAntre', { kode_baru: true }); dialogQr(); }); } }, 'Buat QR baru');
  dialog('QR antrian sembelih', h('div.qrAntre', null, gambarQr(alamatQr(isiAntre.kode))), h('p', null, 'Pasang di lokasi penyembelihan. QR ini tetap berlaku sampai dibuat yang baru.'), h('div.baris', null, h('button.tbl', { onclick: () => { cetakQr = true; siapkanQr(); print(); } }, 'Cetak poster A4'), h('button.tbl.polos', { onclick: () => salin(alamatQr(isiAntre.kode)) }, 'Salin link'), baru));
}
let cetakQr = false;
function siapkanQr() {
  if (!saya || tab !== 'antre' || !cetakQr || !isiAntre) return; $('#cetak')?.remove();
  document.body.append(h('div', { id: 'cetak' }, h('style', null, '@page{size:A4 portrait;margin:15mm}'), h('div.posterQr', null, h('img', { src: 'ikon/logo.svg', alt: '', width: 90, height: 90 }), h('h1', null, 'Antrian Sembelih Qurban ' + saya.tahun), h('p', null, 'Ingin menyembelih sendiri atau melihat? Scan di sini.'), gambarQr(alamatQr(isiAntre.kode)),
    h('ol', null, h('li', null, 'Buka kamera HP, lalu arahkan ke kode QR.'), h('li', null, 'Isi nomor ID qurban dan 4 angka terakhir WhatsApp.'), h('li', null, 'Tunggu panggilan. Pengingat dikirim ke WhatsApp saat tinggal 2 antrian.')), h('p', null, 'Tidak bisa scan? Hubungi petugas antrian.'))));
}
addEventListener('beforeprint', siapkanQr); addEventListener('afterprint', () => { cetakQr = false; });
