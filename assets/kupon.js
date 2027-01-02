// Tab Kupon daging: kupon ber-QR sekali pakai untuk warga. QR hanya berisi alamat panel dan kode acak, tanpa data pribadi.
// Sah atau tidaknya selalu diputuskan server, jadi fotokopi atau tangkapan layar kupon yang sudah ditukar akan ditolak.
let isiKupon = null, siapaKupon = '', batasKupon = 60; const saringKupon = { batch: '', isi: '', cari: '' }, cetakKupon = { l: null };
const urusKupon = () => punya('admin', 'panitia'), noKupon = n => String(n).padStart(3, '0'), alamatKupon = kode => alamatWeb + 'panel.html#k=' + kode;
function kodeDariQr(t) { const a = alamatWeb + 'panel.html#k=', m = t.startsWith(a) && /^[a-z0-9]{12}$/.exec(t.slice(a.length)); return m ? m[0] : ''; }
const isiBungkus = b => ['b_sapi', 'b_domba'].filter(k => b[k]).map(k => b[k] + ' bungkus ' + (k === 'b_sapi' ? 'sapi' : 'domba')).join(' + ');
const batchKupon = id => isiKupon.batch.find(b => b.id_batch === id);
/** Kupon dari kelompok yang ditutup dianggap tidak berlaku, tanpa mengubah catatan kuponnya satu per satu. */
const statusKupon = k => k.status === 'belum' && (batchKupon(k.id_batch) || {}).status !== 'aktif' ? 'batal' : k.status;
const STATUS_KUPON = { belum: 'Belum ditukar', dipakai: 'Sudah ditukar', batal: 'Tidak berlaku' };

function tabKupon() {
  if (siapaKupon !== saya.username) { isiKupon = null; siapaKupon = saya.username; Object.assign(saringKupon, { batch: '', isi: '', cari: '' }); }
  const w = h('div', { id: 'wadahKupon', style: 'display:grid;gap:14px' }, h('p.kosong', null, 'Memuat…')); if (isiKupon) w.replaceChildren(...badanKupon());
  muatKupon(w); return [w];
}
function susunKupon(d) { isiKupon = d; const w = $('#wadahKupon'); if (w) w.replaceChildren(...badanKupon()); }
async function muatKupon(w) {
  try { const d = await panggil('dataKupon'); if (!/^(INPUT|SELECT)$/.test(document.activeElement.tagName) || !isiKupon) susunKupon(d); else isiKupon = d; }
  catch (e) { if (e.kode === 'SESI') return keluar(); if (!isiKupon && w) w.replaceChildren(h('div.info.salah', null, e.message)); }
}
function badanKupon() {
  const s = saringKupon, l = isiKupon.kupon.filter(k => batchKupon(k.id_batch)), jml = (a, t) => a.filter(k => statusKupon(k) === t).length, petak = h('div', { style: 'display:grid;gap:12px' });
  const kartu = b => { const a = l.filter(k => k.id_batch === b.id_batch), pakai = jml(a, 'dipakai'), n = b.akhir - b.awal + 1, tutup = b.status !== 'aktif';
    return h('div.kartu', null, h('div.baris', { style: 'justify-content:space-between' }, h('b', null, b.untuk), h('span.tanda' + (tutup ? '.BATAL' : '.LUNAS'), null, tutup ? 'Ditutup' : 'Berlaku')),
      h('small', null, 'Nomor ' + noKupon(b.awal) + '–' + noKupon(b.akhir) + ' · tiap kupon ' + isiBungkus(b) + (b.jam ? ' · ' + b.jam : '') + (b.tempat ? ' · ' + b.tempat : '')),
      h('div.baris', { style: 'justify-content:space-between' }, h('span', null, 'Sudah ditukar'), h('b', null, pakai + ' dari ' + n)), h('div.palang', { role: 'progressbar', 'aria-label': 'Sudah ditukar', 'aria-valuemin': 0, 'aria-valuemax': n, 'aria-valuenow': pakai }, h('i', { style: 'width:' + Math.round(pakai / n * 100) + '%' })),
      urusKupon() && h('div.baris', null, !tutup && h('button.tbl.kecil', { onclick: () => dialogCetakKupon(b) }, 'Cetak'), h('button.tbl.polos.kecil', { onclick: () => dialogTutupKupon(b) }, tutup ? 'Buka lagi' : 'Tutup kupon'))); };
  const isiPetak = () => {
    const c = s.cari.replace(/\D/g, ''), a = l.filter(k => (!s.batch || k.id_batch === s.batch) && (!s.isi || statusKupon(k) === s.isi) && (!c || k.nomor === Number(c)));
    petak.replaceChildren(a.length ? h('div.petakKupon', null, a.slice(0, batasKupon).map(k => { const t = statusKupon(k); return h('button.kupon1.' + t, { type: 'button', 'aria-label': 'Kupon ' + noKupon(k.nomor) + ', ' + STATUS_KUPON[t], onclick: () => dialogKupon(k.nomor) }, h('b', null, noKupon(k.nomor)), h('small', null, t === 'dipakai' ? tgl(k.waktu, 1).slice(-5) : t === 'batal' ? 'batal' : 'belum')); })) : h('div.kartu.kosong', null, 'Tidak ada kupon yang cocok.'),
      a.length > batasKupon ? h('button.tbl.polos', { onclick: () => { batasKupon += 120; isiPetak(); } }, 'Tampilkan lebih banyak (' + (a.length - batasKupon) + ' lagi)') : '');
  };
  isiPetak(); const ubah = k => ev => { s[k] = ev.target.value; batasKupon = 60; isiPetak(); };
  return [h('div.baris', null, h('button.tbl', { onclick: scanKupon }, '📷 Scan kupon'), urusKupon() && h('button.tbl.polos', { onclick: formKupon }, 'Buat kupon')),
    !l.length ? h('div.kartu.kosong', null, 'Belum ada kupon.' + (urusKupon() ? ' Tekan "Buat kupon" untuk warga yang akan mengambil daging.' : ' Kupon dibuat oleh Admin atau Panitia.')) : [
      h('div.angkaKecil', null, [['Belum ditukar', jml(l, 'belum')], ['Sudah ditukar', jml(l, 'dipakai')], ['Tidak berlaku', jml(l, 'batal')]].map(([a, b]) => h('div.kartu', null, h('small', null, a), h('b', null, b)))),
      h('div.petakFoto', null, isiKupon.batch.slice().reverse().map(kartu)),
      h('div.kartu.saringKalung', null, bidang('Nomor kupon', h('input', { type: 'search', inputmode: 'numeric', placeholder: 'Contoh: 12', value: s.cari, oninput: ubah('cari') })), bidang('Untuk', pilihan('', [['', 'Semua'], ...isiKupon.batch.map(b => [b.id_batch, b.untuk + ' (' + noKupon(b.awal) + '–' + noKupon(b.akhir) + ')'])], s.batch, { onchange: ubah('batch') })), bidang('Tampilkan', pilihan('', [['', 'Semua'], ...Object.entries(STATUS_KUPON)], s.isi, { onchange: ubah('isi') }))), petak]].flat().filter(Boolean);
}
function formKupon() {
  const ref = acak(), total = h('small', { role: 'status' }), f = formulir('Buat kupon daging', 'Buat kupon', async d => { const lama = isiKupon ? isiKupon.batch.length : 0; susunKupon(await panggil('buatKupon', Object.assign({ ref_klien: ref }, d))); const b = isiKupon.batch[isiKupon.batch.length - 1]; if (isiKupon.batch.length > lama) dialogCetakKupon(b); else dlg.close(); pesan('Kupon ' + noKupon(b.awal) + '–' + noKupon(b.akhir) + ' sudah dibuat'); },
    bidang('Untuk siapa', h('input', { name: 'untuk', required: true, maxlength: 60, placeholder: 'Warga RT 03' }), 'Tercetak di kupon.'),
    bidang('Jumlah kupon', h('input', { name: 'jumlah', type: 'number', min: 1, max: 500, required: true, inputmode: 'numeric' }), 'Paling banyak 500 sekali buat.'),
    h('div.dua', null, [['b_sapi', 'Bungkus sapi tiap kupon'], ['b_domba', 'Bungkus domba tiap kupon']].map(([k, t]) => bidang(t, h('input', { name: k, type: 'number', min: 0, max: 20, inputmode: 'numeric', value: k === 'b_sapi' ? 1 : '' })))), total,
    bidang('Jam pengambilan', h('input', { name: 'jam', maxlength: 40, placeholder: '13.00–15.00 WIB' }), 'Boleh dikosongkan.'), bidang('Tempat pengambilan', h('input', { name: 'tempat', maxlength: 60, placeholder: 'Halaman Masjid Al-Hanif' }), 'Boleh dikosongkan.'));
  f.addEventListener('input', () => { const d = isian(f), n = Number(d.jumlah) || 0, b = { b_sapi: n * d.b_sapi, b_domba: n * d.b_domba }; total.textContent = isiBungkus(b) ? 'Perlu menyiapkan ' + isiBungkus(b) + '.' : ''; });
}
function dialogTutupKupon(b) {
  const tutup = b.status === 'aktif', k = h('button.tbl' + (tutup ? '.bahaya' : ''), { onclick: () => sibuk(k, 'Menyimpan…', async () => { susunKupon(await panggil('tutupKupon', { id_batch: b.id_batch, tutup })); dlg.close(); pesan(tutup ? 'Kupon ditutup' : 'Kupon berlaku lagi'); }) }, tutup ? 'Ya, tutup' : 'Ya, buka lagi');
  dialog((tutup ? 'Tutup kupon ' : 'Buka lagi kupon ') + b.untuk, h('p', null, tutup ? 'Semua kupon nomor ' + noKupon(b.awal) + '–' + noKupon(b.akhir) + ' yang belum ditukar tidak berlaku lagi. Yang sudah ditukar tetap tercatat. Bisa dibuka lagi.' : 'Kupon yang belum ditukar berlaku lagi.'), k);
}
function dialogKupon(n) {
  const k = isiKupon.kupon.find(x => x.nomor === n), b = batchKupon(k.id_batch), t = statusKupon(k);
  const atur = (ke, teks, kelas) => { const x = h('button.tbl.' + kelas, { onclick: () => sibuk(x, 'Menyimpan…', async () => { susunKupon(await panggil('aturKupon', { nomor: n, ke })); dialogKupon(n); }) }, teks); return x; };
  dialog('Kupon ' + noKupon(n), h('div', null, h('b', null, b.untuk), h('small', { style: 'display:block' }, isiBungkus(b))),
    h('div.info' + (t === 'belum' ? '' : '.salah'), null, STATUS_KUPON[t] + (k.waktu && t === k.status ? ', ' + tgl(k.waktu, 1) + ' oleh ' + k.oleh : '') + (k.penerima ? ', diterima ' + k.penerima : '') + '.'),
    k.kode && t === 'belum' && h('button.tbl', { onclick: () => dialogDigital(k, b) }, 'Kirim lewat WhatsApp'), urusKupon() && t === 'belum' && atur('batal', 'Batalkan kupon ini (hilang)', 'bahaya'),
    k.status === 'dipakai' && (urusKupon() || k.oleh === saya.nama) && atur('belum', 'Urungkan penukaran', 'polos'), urusKupon() && k.status === 'batal' && atur('belum', 'Aktifkan lagi', 'polos'));
}

/* ---------- Cetak: 100 x 63 mm, 10 per lembar F4, sama dengan label daging ---------- */
function lembarKupon(b, l) {
  const el = l.map(k => h('div.label.kp', null, h('div.isiKp', null, h('div.kepalaKp', null, h('img', { src: 'ikon/logo.svg', alt: '' }), h('div', null, h('b', null, 'KUPON DAGING QURBAN ' + saya.tahun), h('small', null, 'Yayasan Al-Hanif Cilegon'))),
    h('div.badanKp', null, h('div.nomorKp', null, noKupon(k.nomor)), h('div.pas.untukKp', { 'data-maks': 6 }, h('span', null, b.untuk)), h('div.pas.isianKp', { 'data-maks': 5 }, h('span', null, isiBungkus(b))), h('div.pas.kapanKp', { 'data-maks': 3.9 }, h('span', null, [b.jam, b.tempat].filter(Boolean).join(' · '))) ),
    h('div.qrKp', null, gambarQr(alamatKupon(k.kode)), h('small', null, noKupon(k.nomor) + ' ' + k.kode.slice(-4))), h('div.kakiKp', null, 'Berlaku satu kali. Serahkan kupon ini saat mengambil daging.')))), hal = [];
  let u = $('#ukurKalung'); if (!u) document.body.append(u = h('div', { id: 'ukurKalung', 'aria-hidden': 'true' }));
  u.replaceChildren(...el); paskanHuruf(u); u.replaceChildren();
  for (let i = 0; i < el.length; i += ISI_LEMBAR) hal.push(h('div.lembarDaging', null, el.slice(i, i + ISI_LEMBAR)));
  return hal;
}
function dialogCetakKupon(b) {
  const semua = () => isiKupon.kupon.filter(k => k.id_batch === b.id_batch && k.status === 'belum' && k.kode), ket = h('small', { role: 'status' }), contoh = h('div.contohF4'), rentang = h('input', { placeholder: 'Semua. Contoh: ' + b.awal + '-' + Math.min(b.akhir, b.awal + 9), oninput: () => lihat() });
  const pilih = () => { const c = rentangId(rentang.value); return c ? semua().filter(k => c(k.nomor)) : []; };
  const cetak = h('button.tbl', { onclick: () => sibuk(cetak, 'Menyiapkan…', async () => {
    const l = pilih(); if (!l.length) return; await Promise.all(['600', '700'].map(x => document.fonts.load(x + ' 20px DINish'))).catch(() => {});
    $('#cetak')?.remove(); cetakKupon.l = h('div', { id: 'cetak' }, h('style', null, '@page{size:215mm 330mm;margin:0}'), lembarKupon(b, l)); await Promise.all([...cetakKupon.l.querySelectorAll('img')].map(i => i.decode().catch(() => {}))); siapkanKupon(); print();
  }) }, 'Cetak');
  const lihat = () => { const l = pilih(); cetak.disabled = !l.length; ket.textContent = l.length ? l.length + ' kupon, ' + Math.ceil(l.length / ISI_LEMBAR) + ' lembar F4. Yang sudah ditukar atau dibatalkan tidak ikut dicetak.' : 'Tidak ada kupon yang bisa dicetak. Periksa nomornya.'; contoh.replaceChildren(...(l.length ? lembarKupon(b, l.slice(0, ISI_LEMBAR)) : [])); };
  dialog('Cetak kupon ' + b.untuk, bidang('Nomor kupon', rentang), ket, cetak, h('small', null, 'Pada jendela cetak, pilih kertas F4 (Folio, 215 × 330 mm), margin "Tidak ada", dan skala 100%. Untuk mengirim satu kupon lewat WhatsApp, tutup jendela ini lalu ketuk nomornya.'), contoh); lihat(); hurufLabel(contoh, lihat);
}
// Dipasang tepat sebelum mencetak, karena tab lain membersihkan lembar cetaknya pada saat yang sama.
function siapkanKupon() { if (cetakKupon.l) { $('#cetak')?.remove(); document.body.append(cetakKupon.l); } }
addEventListener('beforeprint', siapkanKupon);
addEventListener('afterprint', () => { if (cetakKupon.l) { cetakKupon.l.remove(); cetakKupon.l = null; } });

/* ---------- Kupon digital ---------- */
async function gambarKupon(k, b) {
  const L = 1000, T = 1250, F = '"Plus Jakarta Sans", Arial, sans-serif', c = h('canvas', { width: L, height: T }), x = c.getContext('2d'), biru = '#1a2188', logo = await muatGambar('ikon/logo.svg').catch(() => null);
  await Promise.race([Promise.all(['700', '800'].map(t => document.fonts.load(t + ' 40px ' + F))).catch(() => {}), new Promise(r => setTimeout(r, 4000))]);
  const tulis = (t, y, u, warna, tebal = 700) => { x.font = tebal + ' ' + u + 'px ' + F; while (u > 20 && x.measureText(t).width > L - 120) x.font = tebal + ' ' + --u + 'px ' + F; x.fillStyle = warna; x.fillText(t, L / 2, y); };
  x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff'; x.fillRect(0, 0, L, T); x.fillStyle = biru; x.fillRect(0, 0, L, 190); if (logo) { x.fillStyle = '#fff'; x.beginPath(); x.arc(105, 95, 66, 0, 7); x.fill(); x.drawImage(logo, 50, 40, 110, 110); }
  x.save(); x.translate(60, 0); tulis('KUPON DAGING QURBAN ' + saya.tahun, 75, 46, '#fff', 800); tulis('Yayasan Al-Hanif Cilegon', 132, 32, '#fff'); x.restore();
  const m = matriksQr(alamatKupon(k.kode)), u = Math.floor(560 / m.length), s = u * m.length, a = (L - s) / 2; x.fillStyle = '#000'; m.forEach((r, i) => r.forEach((z, j) => { if (z) x.fillRect(a + j * u, 245 + i * u, u, u); }));
  tulis(noKupon(k.nomor) + ' ' + k.kode.slice(-4), 850, 36, '#444'); tulis(b.untuk, 930, 54, biru, 800); tulis(isiBungkus(b), 1000, 42, '#111'); tulis([b.jam, b.tempat].filter(Boolean).join(' · '), 1062, 34, '#111');
  x.fillStyle = '#eef0fb'; x.fillRect(0, T - 120, L, 120); tulis((modeUji ? 'UJICOBA. ' : '') + 'Berlaku satu kali. Tunjukkan QR ini saat mengambil daging.', T - 60, 32, modeUji ? '#a61b1b' : '#111'); return c;
}
async function dialogDigital(k, b) {
  const teks = 'Assalamu\'alaikum,\n\nIni kupon pengambilan daging qurban ' + saya.tahun + ' untuk *' + b.untuk + '*.\n\n*Nomor kupon:* ' + noKupon(k.nomor) + '\n*Isi:* ' + isiBungkus(b) + (b.jam ? '\n*Waktu:* ' + b.jam : '') + (b.tempat ? '\n*Tempat:* ' + b.tempat : '') + '\n\nTunjukkan gambar QR-nya kepada petugas. Kupon hanya berlaku satu kali, jadi mohon tidak diteruskan ke orang lain.\n\nPanitia Qurban Al-Hanif';
  dialog('Kupon ' + noKupon(k.nomor) + ' untuk WhatsApp', h('p.kosong', null, 'Menyiapkan gambar…'));
  const c = await gambarKupon(k, b), blob = await new Promise(r => c.toBlob(r, 'image/png')), nama = 'Kupon daging ' + noKupon(k.nomor) + '.png', f = new File([blob], nama, { type: 'image/png' }), url = URL.createObjectURL(blob); if (!dlg.open) return URL.revokeObjectURL(url);
  const bisa = navigator.canShare && navigator.canShare({ files: [f] }) && matchMedia('(pointer:coarse)').matches, salinTeks = () => salin(tandaiUji(teks), 'Teks disalin');
  dialog('Kupon ' + noKupon(k.nomor) + ' untuk WhatsApp', h('img.bukti', { src: url, alt: 'Kupon daging nomor ' + noKupon(k.nomor) }),
    bisa && h('button.tbl', { onclick: () => { navigator.clipboard?.writeText(tandaiUji(teks)).catch(() => {}); navigator.share({ files: [f] }).catch(e => { if (e.name !== 'AbortError') pesan('Tidak bisa membagikan. Pakai tombol Simpan gambar.', 'salah'); }); } }, 'Bagikan ke WhatsApp'),
    h('a.tbl' + (bisa ? '.polos' : ''), { href: url, download: nama }, 'Simpan gambar'), h('button.tbl.polos', { onclick: salinTeks }, 'Salin teks pengantar'), h('small', null, 'Kirim gambar dan teksnya ke penerima.' + (bisa ? ' Teksnya ikut tersalin, tinggal ditempel.' : '')));
}

/* ---------- Menukar kupon ---------- */
// Memindai langsung menukarnya, supaya antrean cepat. Salah scan bisa diurungkan dari hasilnya.
// Setiap kupon memakai satu ref selama belum dijawab server, jadi mengulang setelah sinyal putus tidak menolak kuponnya sendiri.
const refKupon = new Map();
async function tukarKupon(d, kunci) {
  if (!refKupon.has(kunci)) refKupon.set(kunci, acak());
  const r = await panggil('pakaiKupon', Object.assign({ ref_klien: refKupon.get(kunci) }, d)); refKupon.delete(kunci); return r;
}
function scanKupon() {
  bip(true); let kerja = false, hitung = 0;
  const video = h('video', { playsinline: true, muted: true, autoplay: true }), ket = h('small', { role: 'status' }, 'Menyalakan kamera…'), hasil = h('div', { 'aria-live': 'assertive' }), jumlah = h('small'); video.muted = true;
  const ulang = h('button.tbl.polos', { type: 'button', hidden: true, onclick: () => mulai() }, 'Nyalakan kamera');
  const mulai = () => { ulang.hidden = true; ket.textContent = 'Arahkan kamera ke QR di kupon.'; nyalakanKamera(video, t => { const k = kodeDariQr(t); if (k) return terima({ kode: k }, k); bip(false); tampil(false, 'Bukan kupon daging', 'QR ini bukan kupon daging qurban ' + saya.tahun + '.'); }).catch(e => { ket.textContent = e.message.replace('nomor ID', 'nomor kupon'); ulang.hidden = false; }); };
  const tampil = (baik, judul, teks, ...lain) => hasil.replaceChildren(h('div.hasilKupon' + (baik === null ? '' : baik ? '.sah' : '.tolak'), null, h('b', null, judul), h('span', null, teks), ...lain.filter(Boolean)));
  async function terima(d, kunci) {
    if (kerja) return; kerja = true; tampil(null, 'Memeriksa…', 'Tunggu sebelum menyerahkan daging.');
    try {
      const r = await tukarKupon(d, kunci), k = r.kupon; bip(r.sah);
      if (!r.sah) return tampil(false, k ? 'Kupon ' + noKupon(k.nomor) + ' DITOLAK' : 'Kupon TIDAK DIKENAL', r.alasan === 'dipakai' ? 'Sudah ditukar ' + tgl(k.waktu, 1) + ', dilayani ' + k.oleh + '.' : r.alasan === 'batal' ? 'Kupon ini sudah dibatalkan atau ditutup.' : 'Tidak terdaftar di data kupon. Periksa nomor dan kodenya.');
      jumlah.textContent = ++hitung + ' kupon ditukar sejak jendela ini dibuka.';
      const urung = h('button.tbl.polos.kecil', { type: 'button', onclick: () => sibuk(urung, 'Mengurungkan…', async () => { isiKupon = await panggil('aturKupon', { nomor: k.nomor, ke: 'belum' }); hitung--; jumlah.textContent = ''; tampil(null, 'Kupon ' + noKupon(k.nomor) + ' diurungkan', 'Kupon ini bisa ditukar lagi.'); }) }, 'Salah scan, urungkan');
      tampil(true, 'Serahkan ' + isiBungkus(r), 'Kupon ' + noKupon(k.nomor) + ' sah, untuk ' + r.untuk + '.', urung);
    } catch (e) {
      bip(false); if (e.kode === 'SESI') return keluar(); tampil(false, 'BELUM TERCATAT', e.message + ' Jangan serahkan dulu.', h('button.tbl.polos.kecil', { type: 'button', onclick: () => terima(d, kunci) }, 'Coba lagi'));
    } finally { kerja = false; }
  }
  const nomor = h('input', { inputmode: 'numeric', autocomplete: 'off', placeholder: '012', 'aria-label': 'Nomor kupon', maxlength: 5 }), ekor = h('input', { autocomplete: 'off', autocapitalize: 'none', spellcheck: 'false', placeholder: 'abcd', 'aria-label': 'Empat huruf kode', maxlength: 4 });
  dialog('Scan kupon daging', h('div.layarScan', null, video), ket, ulang, hasil, jumlah, h('form.baris.ketikId', { onsubmit: ev => { ev.preventDefault(); const n = Number(nomor.value.replace(/\D/g, '')), e = ekor.value.trim().toLowerCase(); if (!n) return nomor.focus(); if (e.length !== 4) return ekor.focus(); nomor.value = ekor.value = ''; terima({ nomor: n, ekor: e }, n + e); } },
    h('small', null, 'QR rusak? Ketik nomor dan 4 huruf di bawah QR.'), nomor, ekor, h('button.tbl.polos', null, 'Tukar')));
  dlg.addEventListener('close', () => { if (tab === 'kupon' && $('#wadahKupon')) muatKupon(); }, { once: true }); mulai();
}
/** Kupon yang dipindai dengan kamera HP biasa membuka panel.html#k=kode. Tidak langsung ditukar; petugas menekan tombolnya dulu. */
function bukaKupon() {
  const m = /^#k=([a-z0-9]{12})$/.exec(location.hash); if (!m || !saya || !waktuMuat) return; history.replaceState(null, '', location.pathname);
  if (!data.kupon_tahap) return dialog('Kupon daging', h('div.info', null, 'Kupon ini ditukar oleh petugas pembagian daging. Akun Anda tidak bisa menukarnya.'));
  const b = h('button.tbl', { onclick: () => sibuk(b, 'Memeriksa…', async () => { const r = await tukarKupon({ kode: m[1] }, m[1]), k = r.kupon; bip(r.sah);
    dialog(r.sah ? 'Kupon sah' : 'Kupon ditolak', h('div.hasilKupon' + (r.sah ? '.sah' : '.tolak'), null, h('b', null, r.sah ? 'Serahkan ' + isiBungkus(r) : k ? 'Kupon ' + noKupon(k.nomor) + ' DITOLAK' : 'Kupon TIDAK DIKENAL'), h('span', null, r.sah ? 'Kupon ' + noKupon(k.nomor) + ', untuk ' + r.untuk + '.' : r.alasan === 'dipakai' ? 'Sudah ditukar ' + tgl(k.waktu, 1) + ', dilayani ' + k.oleh + '.' : 'Kupon ini tidak berlaku.'))); }) }, 'Tukar kupon ini');
  tab = 'kupon'; gambar(); dialog('Kupon daging', h('p', null, 'Tekan tombol ini saat daging akan diserahkan. Kupon hanya bisa ditukar satu kali.'), b);
}
addEventListener('hashchange', bukaKupon);
