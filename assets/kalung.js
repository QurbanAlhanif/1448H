// Tab Label kalung. Tata letak mengikuti label 1447H. Kertasnya berbeda, jadi domba/kambing dan sapi dicetak terpisah.
// Domba dan kambing: label 100 x 78 mm, delapan per lembar F4 tegak (215 x 330 mm, 2 kolom x 4 baris).
// Sapi: satu lembar A4 mendatar per ekor. Pekurban patungan dikumpulkan dari kode di kolom "Digabung dengan" (contoh SI2).
const CARA_KALUNG = { panitia: 'Dikelola (SP)', sendiri: 'Dikelola (SS)', kirim: 'Dikirim', ambil: 'Diambil sendiri' }; // SP = sembelih panitia, SS = sembelih sendiri
const saringKalung = { hewan: 'kecil', kelola: '', label: 'belum', id: '' };
const perLembar = () => saringKalung.hewan === 'sapi' ? 1 : 8;
// "SI2", "si.2", "SI 2" menjadi ['SI', 2]; null bila bukan kode sapi.
function kodeSapi(s) { const m = /^\s*([a-z]{2,3})[\s.\-]*0*(\d{1,3})\s*$/i.exec(s || ''); return m ? [m[1].toUpperCase(), Number(m[2])] : null; }

function isiKalung() {
  const s = saringKalung, cocok = rentangId(s.id), hasil = [], masalah = [], sapi = new Map();
  if (!cocok) return { label: [], masalah };
  const lolos = p => (!s.kelola || p.pengelolaan === s.kelola) && (!s.label || !p.waktu_label) && cocok(Number(p.id));
  data.pesanan.filter(p => p.status !== 'batal').sort((a, b) => a.id - b.id).forEach(p => {
    const jenis = INISIAL[p.kelas] || p.kelas, besar = /^sapi/i.test(p.kelas), kode = besar && kodeSapi(p.grup);
    if (besar !== (s.hewan === 'sapi')) return;
    if (!besar || (p.utuh && !kode)) { if (lolos(p)) hasil.push({ urut: [0, Number(p.id)], jenis, sapi: besar, pesanan: [p] }); return; }
    if (!kode) { if (lolos(p)) masalah.push('ID#' + p.id + ' ' + p.nama_pequrban + ' (' + p.kelas + ') belum punya kode sapi.'); return; }
    const k = kode.join('.'); if (!sapi.has(k)) sapi.set(k, { urut: [1, kode[0], kode[1]], jenis: k, sapi: true, pesanan: [] });
    sapi.get(k).pesanan.push(p); // anggota selalu lengkap, walaupun hanya sebagian yang cocok dengan saringan
  });
  sapi.forEach((x, k) => {
    if (!x.pesanan.some(lolos)) return;
    const slot = x.pesanan.reduce((t, p) => t + (p.utuh ? 7 : 1), 0), beda = x.pesanan.filter(p => (INISIAL[p.kelas] || p.kelas) !== x.urut[1]);
    if (beda.length) masalah.push(k + ': jenis hewan ID#' + beda.map(p => p.id).join(', #') + ' tidak sesuai dengan kodenya.');
    if (slot > 7) masalah.push(k + ' berisi ' + slot + ' bagian, lebih dari 7.'); else if (slot < 7) masalah.push(k + ' baru terisi ' + slot + ' dari 7 bagian.');
    hasil.push(x);
  });
  hasil.sort((a, b) => a.urut[0] - b.urut[0] || (a.urut[0] ? a.urut[1].localeCompare(b.urut[1]) || a.urut[2] - b.urut[2] : a.urut[1] - b.urut[1]));
  return { label: hasil, masalah };
}

const isiLabel = x => x.sapi
  ? h('div.bingkaiKalung.sapi', null, h('div.atasKalung', null, h('div.idKalung', null, h('small', null, 'NO ID'), h('div.pas', { 'data-maks': 5.4 }, h('span', null, x.pesanan.map(p => Number(p.id)).join(', ')))), h('div.pas', { 'data-maks': 15 }, h('span', null, x.jenis))),
    h('div.namaSapi', null, h('b', null, 'NAMA PEQURBAN'), x.pesanan.length === 1 && x.pesanan[0].utuh ? h('div.pas.satu', { 'data-maks': 9 }, h('span', null, x.pesanan[0].nama_pequrban)) : h('div.pas', { 'data-maks': 4.6 }, h('ol', null, x.pesanan.map(p => h('li', null, p.nama_pequrban))))))
  : h('div.bingkaiKalung', null, h('div.atasKalung', null, h('div.pas', { 'data-maks': 11 }, h('span', null, Number(x.pesanan[0].id))), h('div.pas', { 'data-maks': 11 }, h('span', null, x.jenis)), h('div.pas', { 'data-maks': 5.4 }, h('span', null, CARA_KALUNG[x.pesanan[0].pengelolaan] || ''))),
    h('div.namaKalung', null, h('img', { src: 'ikon/logo.svg', alt: '' }), h('div.pas', { 'data-maks': 13 }, h('span', null, x.pesanan[0].nama_pequrban))));

// Ukuran huruf terbesar yang muat di tiap kotak, tanpa memotong kata. Diukur di tempat tersembunyi selebar label sebenarnya.
function paskanHuruf(u) {
  u.querySelectorAll('.pas').forEach(k => {
    const t = k.firstChild, g = getComputedStyle(k); let a = 1.5, b = Number(k.dataset.maks);
    const muatkah = c => { t.style.fontSize = c + 'cqw'; return t.offsetHeight <= k.clientHeight - parseFloat(g.paddingTop) - parseFloat(g.paddingBottom) + .5 && t.scrollWidth <= k.clientWidth - parseFloat(g.paddingLeft) - parseFloat(g.paddingRight) + .5; };
    if (muatkah(b)) return; while (b - a > .08) { const c = (a + b) / 2; muatkah(c) ? a = c : b = c; } t.style.fontSize = Math.floor(a * 96) / 100 + 'cqw';
  });
}
function labelKalung(l) {
  let u = $('#ukurKalung'); if (!u) document.body.append(u = h('div', { id: 'ukurKalung', 'aria-hidden': 'true' }));
  const el = l.map(x => h('div.label' + (x.sapi ? '.a4' : ''), null, isiLabel(x))); u.replaceChildren(...el);
  paskanHuruf(u);
  u.replaceChildren(); return el;
}
function lembarKalung(l) {
  const el = labelKalung(l), hal = [], n = perLembar();
  for (let i = 0; i < el.length; i += n) hal.push(h(n === 1 ? 'div.lembarSapi' : 'div.lembarF4', null, el.slice(i, i + n)));
  return hal;
}
function siapkanKalung() {
  if (!saya || tab !== 'kalung') return 0;
  $('#cetak')?.remove(); const { label } = isiKalung();
  if (label.length) document.body.append(h('div', { id: 'cetak' }, h('style', null, '@page{size:' + (perLembar() === 1 ? 'A4 landscape' : '215mm 330mm') + ';margin:0}'), lembarKalung(label)));
  return label.length;
}
addEventListener('beforeprint', siapkanKalung);

async function tandaiKalung(l, btn) {
  const belum = l.flatMap(x => x.pesanan).filter(p => !p.waktu_label); let n = 0;
  try { for (const p of belum) { btn.textContent = 'Menandai ' + (n + 1) + ' dari ' + belum.length + '…'; await panggil('tandaiLabel', { id: p.id, label: true }); n++; } }
  catch (e) { e.message = n + ' dari ' + belum.length + ' sudah ditandai, lalu berhenti: ' + e.message; if (n) await muat().catch(() => {}); throw e; }
  await selesai(n + ' pesanan ditandai sudah dikalungi');
}
function tabKalung() {
  const s = saringKalung, petunjuk = h('p'), wadah = h('div', { style: 'display:grid;gap:12px' });
  const cetak = h('button.tbl', { onclick: ev => sibuk(ev.currentTarget, 'Menyiapkan…', async () => { if (!siapkanKalung()) return; await document.fonts.ready; await Promise.all([...document.querySelectorAll('#cetak img')].map(i => i.decode().catch(() => {}))); print(); }) }, '');
  const isiDaftar = () => {
    const { label: l, masalah } = isiKalung(), salah = !rentangId(s.id), isi1 = perLembar(), sapi = isi1 === 1, lembar = Math.ceil(l.length / isi1), belum = l.flatMap(x => x.pesanan).filter(p => !p.waktu_label).length;
    cetak.disabled = !l.length; cetak.textContent = 'Cetak ' + l.length + ' label (' + lembar + ' lembar ' + (sapi ? 'A4' : 'F4') + ')';
    petunjuk.textContent = (sapi ? 'Satu lembar A4 mendatar untuk tiap ekor sapi. Pada jendela cetak, pilih kertas A4' : 'Satu lembar F4 tegak berisi 8 label. Pada jendela cetak, pilih kertas F4 (Folio, 215 × 330 mm)') + ', margin "Tidak ada", dan skala 100%.';
    wadah.replaceChildren(salah ? h('div.info.salah', { role: 'alert' }, 'Nomor ID belum benar. Contoh: 1-50, 63') : '',
      masalah.length ? h('div.info', { role: 'status' }, h('b', null, 'Periksa dulu sebelum mencetak'), h('ul', { style: 'margin:6px 0 0;padding-left:20px' }, masalah.slice(0, 12).map(m => h('li', null, m)), masalah.length > 12 && h('li', null, 'dan ' + (masalah.length - 12) + ' lainnya'))) : '',
      l.length ? h('small', null, lembar > 1 ? 'Contoh lembar pertama dari ' + lembar + '.' : 'Contoh lembar.') : salah ? '' : h('div.kartu.kosong', null, 'Tidak ada label yang cocok dengan pilihan ini.'),
      h('div.contohF4', null, lembarKalung(l.slice(0, isi1))),
      belum ? h('div.kartu', null, h('p', null, 'Setelah label terpasang di hewan, tandai supaya sales tidak bisa lagi mengganti jenis hewannya tanpa persetujuan panitia.'),
        h('button.tbl.polos', { onclick: () => { const b = h('button.tbl', { onclick: () => sibuk(b, 'Menandai…', () => tandaiKalung(l, b)) }, 'Ya, tandai ' + belum + ' pesanan');
          dialog('Tandai sudah dikalungi', h('p', null, belum + ' pesanan pada pilihan ini akan ditandai sudah dikalungi. Lakukan setelah labelnya benar-benar terpasang. Jangan tutup halaman sampai selesai.'), b); } }, 'Tandai ' + belum + ' pesanan sudah dikalungi')) : '');
  };
  const ubah = k => ev => { s[k] = ev.target.value; isiDaftar(); };
  isiDaftar();
  return [h('div.kartu', null, h('div.baris', { style: 'align-items:center;justify-content:space-between' }, h('h2', null, 'Label kalung hewan'), cetak),
    petunjuk),
    h('div.kartu.saringKalung', null, bidang('Jenis hewan', pilihan('', [['kecil', 'Domba dan kambing (F4)'], ['sapi', 'Sapi (A4)']], s.hewan, { onchange: ubah('hewan') })),
      bidang('Pengelolaan', pilihan('', [['', 'Semua'], ['panitia', 'Dikelola (SP), sembelih panitia'], ['sendiri', 'Dikelola (SS), sembelih sendiri'], ['kirim', 'Dikirim'], ['ambil', 'Diambil sendiri']], s.kelola, { onchange: ubah('kelola') })),
      bidang('Kalung', pilihan('', [['belum', 'Belum dikalungi'], ['', 'Semua']], s.label, { onchange: ubah('label') })),
      bidang('Nomor ID', h('input', { value: s.id, placeholder: 'Semua. Contoh: 1-50, 63', oninput: ubah('id') }))), wadah];
}
