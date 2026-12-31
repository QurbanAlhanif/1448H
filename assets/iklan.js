// Tab Iklan Qurban: flyer dan teks promosi untuk dibagikan ke WhatsApp. Flyer digambar di perangkat ini dari daftar harga yang berlaku, lengkap dengan QR form milik sales yang membukanya.
let isiIkl = null, siapaIkl = '', gambarIkl = null; // gambarIkl = { kunci, blob, url }
const URUT_JENIS = ['Domba', 'Kambing', 'Sapi'], jutaIkl = n => (n / 1e6).toLocaleString('id-ID', { maximumFractionDigits: 2 }), beratIkl = k => String(k.berat).replace(/\s*kg|±/gi, '').trim();
const jenisIkl = d => URUT_JENIS.concat(d.kelas.map(k => k.jenis)).filter((j, i, l) => l.indexOf(j) === i).map(j => [j, d.kelas.filter(k => k.jenis === j)]).filter(x => x[1].length);
const linkIkl = d => d.sales ? alamatWeb + '?s=' + d.sales.kode : '';
// Tulisan dalam {kurung} diisi otomatis. Admin bisa mengubah teks ini dari panel.
const TEKS_IKLAN = `📢 *QuBAH (Qurban bersama Al-Hanif) {tahun}*
_Daftar harga per {tanggal}_

Yayasan Al-Hanif Al-Atsariyah Cilegon kembali melayani pemesanan hewan qurban dan menyalurkannya kepada masyarakat.

{harga}

=======

*Pembayaran ditransfer ke:*
{rekening}

♦️ Tips: agar bebas biaya transfer dari bank lain, gunakan aplikasi Flip (dompet digital gratis buatan muslim Indonesia). Link: bit.ly/InstalFlip

=======

🔹 *Pemesanan*
{pemesanan}

🔹 *Kenapa harus di Al-Hanif?*
⇨ Berpengalaman lebih dari 19 tahun.
⇨ Harga kompetitif.
⇨ Insya Allah hewan qurban berkualitas dan memenuhi syarat: sehat, bebas anthrax dan penyakit hewan lainnya, serta sesuai ketentuan syar'i.
⇨ Mendapatkan 1/3 bagian daging hewan qurban dengan mengisi formulir.
⇨ Keuntungan penjualan hewan qurban dialokasikan untuk pembangunan masjid AHIBS dan kegiatan sosial.

*Ketentuan daging*
🐏 Domba/Kambing:
A. 5 bungkus
B. 3 bungkus + 1 paha belakang

🐄 Sapi:
C. 10 bungkus
D. 5 bungkus + 1-3 kg daging

*Banyak GRATISNYA*
⇨ *Gratis antar* untuk hewan qurban yang dikirim ke rumah dalam batas radius:
Timur: Griya Serdang
Barat: Grogol
Utara: Panggungrawi
Selatan: Cikerai
Di luar radius itu sampai Merak, Anyer, dan Serang dikenakan biaya antar Rp100-150 ribu/ekor (domba/kambing).
⇨ *Gratis biaya pengelolaan* untuk hewan qurban yang dipesan dan diamanatkan kepada Yayasan Al-Hanif, lalu dagingnya didistribusikan kepada masyarakat sekitar.
⇨ *Gratis pengganti* jika hewan qurban pesanan mati atau sakit sebelum disembelih.

Untuk ketertiban pencatatan, mohon pesan ke 1 petugas saja. Segera beritahu kami jika terlanjur memesan ke 2 petugas berbeda.

📍 *Lokasi kandang & penyembelihan:*
Al-Hanif Islamic Boarding School (AHIBS), Cikerai
Peta: s.id/MapAHIBS

📍 *Lokasi pengambilan daging jatah qurban:*
Teras Masjid Imam An-Nawawi, Cibeber
Peta: s.id/PetaMIAN

•┈┈┈┈•✿❁✿•┈┈┈┈•

Yuk dukung dakwah dengan bagi-bagi berkah: QuBAH (Qurban bersama Al-Hanif)

♻️ *Informasi kegiatan Al-Hanif*
Telegram: t.me/YayasanAlhanif
Facebook: fb.com/YayasanAlhanif
Instagram: instagram.com/YayasanAlhanif
YouTube: youtube.com/YayasanalhanifCilegon
Saluran WA: bit.ly/SalWA-YAH
Grup WA Ikhwan: bit.ly/GrupAlhanif
Grup WA Akhwat: bit.ly/GrupMuslimAH`;
/** Tabel harga dalam huruf berjarak tetap. Lebarnya paling banyak 30 huruf supaya tidak terpotong di HP yang tegak. */
function hargaIkl(d) {
  const G = { Domba: '🐏', Kambing: '🐐', Sapi: '🐄' }, tabel = (kepala, l) => { const lebar = kepala.map((_, i) => Math.max(...[kepala, ...l].map(b => b[i].length))); return '```' + [kepala, ...l].map(b => b.map((s, i) => i ? s.padStart(lebar[i]) : s.padEnd(lebar[i])).join(' ').trimEnd()).join('\n') + '```'; };
  return jenisIkl(d).map(([j, l]) => { const patungan = l.some(k => k.slot > 1), nama = k => k.kelas.replace(patungan ? new RegExp('^' + j + '\\s+(?=.{3})', 'i') : '', '');
    return (G[j] || '🔹') + ' *' + j.toUpperCase() + '*' + (patungan ? ' (harga dalam juta rupiah)' : '') + '\n' + tabel(patungan ? ['Jenis', '±Kg', 'Utuh', '/org'] : ['Jenis', '±Kg', 'Harga'], l.map(k => patungan ? [nama(k), beratIkl(k), jutaIkl(k.utuh), jutaIkl(k.per_slot)] : [nama(k), beratIkl(k), Math.round(k.utuh).toLocaleString('id-ID')])); }).join('\n\n');
}
function teksIkl(d, teks) {
  const s = d.sales, isi = { tahun: d.tahun, tanggal: tgl(Date.now()), harga: hargaIkl(d), rekening: d.rekening || 'Tanyakan nomor rekening kepada sales.', pemesanan: s ? 'Isi formulir: ' + linkIkl(d) + (s.no_wa ? '\nAtau hubungi ' + s.nama + ': wa.me/' + s.no_wa : '') : 'Hubungi sales Al-Hanif langganan Anda.' };
  const t = (teks || d.teks || TEKS_IKLAN).replace(/\{(\w+)\}/g, (a, k) => k in isi ? isi[k] : a); return modeUji ? '*[UJICOBA]* Belum untuk disebarkan ke umum.\n\n' + t : t;
}

/* ---------- Flyer ---------- */
async function gambarFlyer(d) {
  const L = 1080, T = 1350, c = h('canvas', { width: L, height: T }), x = c.getContext('2d'), S = '"Plus Jakarta Sans", system-ui, sans-serif', HIJAU = '#0f5c4d', NILA = '#17305c', EMAS = '#c8963e', TINTA = '#1c2430';
  const [logo] = await Promise.all([muatGambar('ikon/logo.svg').catch(() => null), hurufSertifikat('Qurban ' + d.tahun), Promise.race([Promise.all(['600', '700', '800'].map(b => document.fonts.load(b + ' 30px ' + S))).catch(() => {}), new Promise(r => setTimeout(r, 4000))])]);
  // Tulisan yang terlalu panjang dikecilkan sampai muat.
  const tulis = (t, px, py, u, tebal = 600, warna = TINTA, rata = 'left', maks = 9999, huruf = S) => { x.textAlign = rata; do { x.font = tebal + ' ' + u + 'px ' + huruf; u -= 1; } while (u > 11 && x.measureText(t).width > maks); x.fillStyle = warna; x.fillText(t, px, py); return x.measureText(t).width; };
  const kotak = (px, py, w, t, r) => { x.beginPath(); x.roundRect(px, py, w, t, r); };
  // Latar krem dengan pola bintang delapan yang samar.
  const g = x.createLinearGradient(0, 0, 0, T); g.addColorStop(0, '#fffaf0'); g.addColorStop(1, '#fbeecb'); x.fillStyle = g; x.fillRect(0, 0, L, T); x.strokeStyle = '#c8963e1f'; x.lineWidth = 2;
  for (let py = 60; py < T; py += 120) for (let px = 60; px < L + 60; px += 120) [0, Math.PI / 4].forEach(a => { x.save(); x.translate(px, py); x.rotate(a); x.strokeRect(-30, -30, 60, 60); x.restore(); });
  // Tirai hijau di kedua sudut atas.
  [1, -1].forEach(a => { x.save(); if (a < 0) { x.translate(L, 0); x.scale(-1, 1); } x.beginPath(); x.moveTo(0, 0); x.lineTo(430, 0); x.bezierCurveTo(330, 130, 120, 110, 0, 300); x.closePath(); x.fillStyle = HIJAU; x.fill(); x.beginPath(); x.moveTo(430, 0); x.bezierCurveTo(330, 130, 120, 110, 0, 300); x.strokeStyle = EMAS; x.lineWidth = 7; x.stroke();
    // Lentera
    x.strokeStyle = EMAS; x.lineWidth = 3; x.beginPath(); x.moveTo(62, 0); x.lineTo(62, 248); x.stroke(); x.fillStyle = HIJAU; x.beginPath(); x.moveTo(62, 240); x.lineTo(92, 272); x.lineTo(32, 272); x.fill(); x.fillStyle = '#f6c65b'; x.fillRect(38, 272, 48, 62); x.fillStyle = HIJAU; [36, 59, 82].forEach(q => x.fillRect(q, 272, 6, 62)); x.fillRect(28, 332, 68, 10); x.beginPath(); x.arc(62, 342, 16, 0, Math.PI); x.fill(); x.restore(); });
  // Papan judul.
  x.beginPath(); x.moveTo(250, 44); x.lineTo(830, 44); x.quadraticCurveTo(834, 96, 886, 104); x.lineTo(886, 178); x.quadraticCurveTo(834, 186, 830, 238); x.lineTo(250, 238); x.quadraticCurveTo(246, 186, 194, 178); x.lineTo(194, 104); x.quadraticCurveTo(246, 96, 250, 44); x.closePath(); x.fillStyle = NILA; x.fill(); x.strokeStyle = EMAS; x.lineWidth = 7; x.stroke();
  const SW = '"Berkshire Swash", Georgia, serif'; x.font = '400 92px ' + SW; const lq = x.measureText('Qurban').width; x.font = '800 40px ' + S; const lt = x.measureText(d.tahun).width, m = 540 - (lq + 18 + lt) / 2; tulis('Qurban', m, 134, 92, 400, '#fff', 'left', 9999, SW); tulis(d.tahun, m + lq + 18, 134, 40, 800, '#f6c65b'); tulis('Bersama Al-Hanif', 540, 208, 62, 400, '#fff', 'center', 560, SW);
  if (logo) { x.fillStyle = '#fff'; x.beginPath(); x.arc(962, 100, 82, 0, 7); x.fill(); x.drawImage(logo, 886, 24, 152, 152); }
  tulis('Yayasan Al-Hanif Al-Atsariyah Cilegon', 540, 288, 31, 800, NILA, 'center'); tulis('melayani kaum Muslimin menyediakan hewan qurban', 540, 326, 25, 600, TINTA, 'center'); tulis('dan menyalurkannya kepada masyarakat', 540, 358, 25, 600, TINTA, 'center');
  // Daftar harga: domba dan kambing berdampingan, yang bisa patungan selebar halaman. Jarak baris mengikuti banyaknya jenis.
  const grup = jenisIkl(d), utuh = grup.filter(z => !z[1].some(k => k.slot > 1)), patung = grup.filter(z => z[1].some(k => k.slot > 1)), jalur = []; for (let i = 0; i < utuh.length; i += 2) jalur.push(utuh.slice(i, i + 2)); patung.forEach(z => jalur.push([z]));
  const barisJml = jalur.reduce((n, j) => n + Math.max(...j.map(z => z[1].length)), 0), ruang = 962 - 384, tb = Math.min(37, (ruang - jalur.length * 72 - patung.length * 30) / Math.max(1, barisJml)), u = Math.min(26, tb * .74); let y = 384;
  jalur.forEach(j => {
    const lebar = j.length === 2 ? 470 : 960;
    j.forEach(([nama, l], i) => {
      const px = 60 + i * 490, ada = l.some(k => k.slot > 1), ka = px + lebar;
      x.beginPath(); x.moveTo(px, y); x.lineTo(ka - 20, y); x.lineTo(ka, y + 24); x.lineTo(ka - 20, y + 48); x.lineTo(px, y + 48); x.closePath(); x.fillStyle = HIJAU; x.fill(); x.strokeStyle = EMAS; x.lineWidth = 3; x.stroke(); tulis(nama.toUpperCase(), px + 20, y + 35, 30, 800, '#fff');
      const kol = ada ? [px + 16, px + 510, px + 720, ka - 16] : [px + 16, px + 300, ka - 16]; let py = y + 52;
      if (ada) { ['', 'Berat', 'Harga utuh', 'Per orang'].forEach((t, n) => t && tulis(t, kol[n], py + 24, 20, 700, '#5b6472', 'right')); py += 30; } // satu sapi untuk tujuh orang
      l.forEach((k, n) => { if (n % 2) { x.fillStyle = '#0f5c4d14'; x.fillRect(px, py + 2, lebar, tb); } const by = py + tb * .75, w = n => 'Rp' + jutaIkl(n) + ' jt'; tulis(k.kelas, kol[0], by, u, 700, TINTA, 'left', ada ? 300 : 176); tulis(String(k.berat).replace(/^(?=\d+ ?kg)/i, '±'), kol[1], by, u, 600, TINTA, 'right'); if (ada) tulis(w(k.utuh), kol[2], by, u, 800, NILA, 'right'); tulis(w(ada ? k.per_slot : k.utuh), kol[ada ? 3 : 2], by, u, 800, ada ? HIJAU : NILA, 'right'); py += tb; });
    });
    y += 72 + Math.max(...j.map(z => z[1].length)) * tb + (j.some(z => z[1].some(k => k.slot > 1)) ? 30 : 0);
  });
  // Pembayaran, pemesanan, dan alasan memesan.
  x.strokeStyle = EMAS; x.lineWidth = 3; x.beginPath(); x.moveTo(60, 976); x.lineTo(1020, 976); x.moveTo(540, 996); x.lineTo(540, 1232); x.stroke();
  const lipat = (t, maks, uk, tebal) => { x.font = tebal + ' ' + uk + 'px ' + S; const l = ['']; t.split(/\s+/).forEach(k => { const b = (l[l.length - 1] + ' ' + k).trim(); if (x.measureText(b).width <= maks || !l[l.length - 1]) l[l.length - 1] = b; else l.push(k); }); return l; };
  tulis('Pembayaran ditransfer ke:', 60, 1018, 22, 700, HIJAU); String(d.rekening || 'Tanyakan kepada sales').split('\n').flatMap(b => lipat(b, 455, 25, 800)).slice(0, 2).forEach((b, i) => tulis(b, 60, 1050 + i * 31, 25, 800, NILA, 'left', 455));
  const link = linkIkl(d); let kiri = 60;
  if (link) { const q = matriksQr(link), s = Math.floor(136 / (q.length + 4)), p = s * (q.length + 4); x.fillStyle = '#fff'; x.fillRect(60, 1096, p, p); x.fillStyle = '#000'; q.forEach((b, r) => b.forEach((v, k) => { if (v) x.fillRect(60 + (k + 2) * s, 1096 + (r + 2) * s, s, s); })); kiri = 60 + p + 16; }
  tulis('Pemesanan', kiri, 1126, 26, 800, HIJAU); (link ? ['Scan QR ini untuk', 'mengisi formulir, atau', 'hubungi nomor di bawah.'] : ['Hubungi sales Al-Hanif langganan Anda.']).forEach((b, i) => tulis(b, kiri, 1158 + i * 29, 21, 600, TINTA, 'left', 525 - kiri));
  tulis('Kenapa harus di Al-Hanif?', 566, 1018, 27, 800, HIJAU); let ay = 1054;
  ['Berpengalaman lebih dari 19 tahun.', 'Harga kompetitif.', 'Daging yang diamanahkan disalurkan sebagian besar ke warga Cilegon yang membutuhkan.', 'Keuntungan untuk pembangunan masjid AHIBS dan kegiatan sosial.'].forEach(t => { x.fillStyle = EMAS; x.beginPath(); x.moveTo(566, ay - 15); x.lineTo(576, ay - 7); x.lineTo(566, ay + 1); x.fill(); lipat(t, 430, 20, 600).forEach(b => { tulis(b, 588, ay, 20, 600); ay += 26; }); ay += 4; });
  // Kaki: siluet masjid, lalu nomor yang bisa dihubungi.
  x.fillStyle = HIJAU; x.fillRect(0, 1262, L, 88); [80, 1000].forEach(px => { x.beginPath(); x.moveTo(px - 46, 1264); x.quadraticCurveTo(px - 44, 1246, px, 1236); x.quadraticCurveTo(px + 44, 1246, px + 46, 1264); x.fill(); }); // tidak boleh menyentuh QR di atasnya
  kotak(150, 1276, 780, 58, 29); x.fillStyle = NILA; x.fill(); x.strokeStyle = EMAS; x.lineWidth = 4; x.stroke();
  const s = d.sales; tulis(s ? 'Informasi: ' + s.nama + (s.no_wa ? '  ·  ' + String(s.no_wa).replace(/^62/, '0').replace(/(\d{4})(\d{4})(\d+)/, '$1-$2-$3') : '') : 'Informasi: hubungi sales Al-Hanif', 540, 1315, 28, 800, '#fff', 'center', 730);
  if (modeUji || !d.terbit) { x.save(); x.translate(L / 2, T / 2); x.rotate(-.5); x.textAlign = 'center'; x.font = '800 190px ' + S; x.fillStyle = '#c0392b40'; x.fillText(modeUji ? 'UJICOBA' : 'KONSEP', 0, 60); x.restore(); }
  return c;
}
/** Berkas flyer: gambar yang diunggah Admin bila ada, selain itu digambar sendiri. Disimpan di memori supaya tombol Bagikan langsung bekerja. */
async function berkasFlyer(d) {
  const kunci = JSON.stringify([d.gambar, d.gambar ? '' : [d.kelas, d.sales, d.rekening, d.tahun, d.terbit, modeUji]]); if (gambarIkl && gambarIkl.kunci === kunci) return gambarIkl; let blob;
  if (d.gambar) { const f = await panggil('lihatFlyer'); blob = new Blob([Uint8Array.from(atob(f.base64), c => c.charCodeAt(0))], { type: f.mime }); } else { const c = await gambarFlyer(d); blob = await new Promise(r => c.toBlob(r, 'image/jpeg', .92)); }
  if (gambarIkl) URL.revokeObjectURL(gambarIkl.url); return gambarIkl = { kunci, blob, url: URL.createObjectURL(blob) };
}
const namaFlyer = (d, b) => 'Flyer-Qurban-' + d.tahun + (b.type === 'image/png' ? '.png' : '.jpg');

/* ---------- Tab ---------- */
const susunIkl = d => { isiIkl = d; $('#wadahIkl')?.replaceChildren(...badanIkl()); };
function tabIklan() {
  if (siapaIkl !== saya.username) { isiIkl = null; siapaIkl = saya.username; }
  const w = h('div', { id: 'wadahIkl', style: 'display:grid;gap:14px' }); if (isiIkl) w.replaceChildren(...badanIkl()); else w.append(h('p.kosong', null, 'Memuat…'));
  const awal = JSON.stringify(isiIkl); panggil('dataIklan').then(d => { if (JSON.stringify(d) !== awal) susunIkl(d); }).catch(e => { if (e.kode === 'SESI') return keluar(); if (!isiIkl) w.replaceChildren(h('div.info.salah', null, e.message)); });
  return [w];
}
function badanIkl() {
  const d = isiIkl, admin = punya('admin'); if (!d.terbit && !admin) return [h('div.kartu.kosong', null, 'Iklan qurban sedang disiapkan Admin. Nanti flyer dan teksnya bisa disalin dari sini.')];
  const teks = teksIkl(d), wadah = h('div.flyer', null, h('p.kosong', null, 'Menyiapkan flyer…')), bagi = h('button.tbl', { hidden: true }, 'Bagikan flyer'), unduh = h('a.tbl.polos', { hidden: true }, 'Unduh'), sal = h('button.tbl.polos', { hidden: true }, 'Salin gambar');
  berkasFlyer(d).then(b => {
    wadah.replaceChildren(h('a', { href: b.url, target: '_blank', rel: 'noopener' }, h('img', { src: b.url, alt: 'Flyer qurban ' + d.tahun }))); unduh.href = b.url; unduh.download = namaFlyer(d, b.blob); unduh.hidden = false; const f = new File([b.blob], namaFlyer(d, b.blob), { type: b.blob.type });
    if (navigator.canShare && navigator.canShare({ files: [f] }) && matchMedia('(pointer:coarse)').matches) { bagi.hidden = false; bagi.onclick = () => { navigator.clipboard?.writeText(teks).catch(() => {}); navigator.share({ files: [f] }).catch(e => { if (e.name !== 'AbortError') pesan('Tidak bisa membagikan. Pakai tombol Unduh.', 'salah'); }); }; }
    if (window.ClipboardItem && navigator.clipboard?.write) { sal.hidden = false; sal.onclick = () => sibuk(sal, 'Menyalin…', async () => { try { const g = await createImageBitmap(b.blob), c = h('canvas', { width: g.width, height: g.height }); c.getContext('2d').drawImage(g, 0, 0); await navigator.clipboard.write([new ClipboardItem({ 'image/png': new Promise(r => c.toBlob(r, 'image/png')) })]); } catch (e) { throw new Error('Gambar tidak bisa disalin di perangkat ini. Pakai tombol Unduh.'); } pesan('Flyer disalin, tinggal ditempel di WhatsApp'); }); }
  }).catch(e => { if (e.kode === 'SESI') return keluar(); wadah.replaceChildren(h('div.info.salah', null, e.message)); });
  const terbit = h('button.tbl' + (d.terbit ? '.polos' : '') + '.kecil', { onclick: () => d.terbit ? sibuk(terbit, 'Menyimpan…', async () => { susunIkl(await panggil('aturIklan', { terbit: false })); pesan('Iklan ditarik. Sekarang hanya Admin yang melihatnya.'); }) : konfirmasiTerbit(d) }, d.terbit ? 'Tarik iklan' : 'Terbitkan');
  return [admin && h('div.kartu', null, h('div.baris', { style: 'justify-content:space-between' }, h('div', null, h('b', null, d.terbit ? 'Iklan sudah terbit' : 'Iklan belum terbit'), h('small', { style: 'display:block' }, d.terbit ? 'Semua petugas bisa menyalinnya.' : 'Baru Admin yang melihatnya. Periksa harga dan teksnya, lalu terbitkan.')), h('div.baris', null, terbit, h('button.tbl.polos.kecil', { onclick: formIklan }, 'Atur iklan')))),
    modeUji && h('div.info', null, 'Mode ujicoba sedang aktif. Flyer dan teksnya diberi tanda UJICOBA, dan formulirnya masuk ke data percobaan. Jangan disebarkan dulu ke umum.'),
    h('div.info', null, d.sendiri ? 'Link formulir, QR, dan nomor WhatsApp di iklan ini milik Anda, jadi pesanannya tercatat atas nama Anda.' : d.sales ? 'Pesanan dari iklan ini tercatat atas nama ' + d.sales.nama + '.' : 'Akun Anda tidak punya kode sales, jadi iklan ini tanpa link formulir. Sebutkan nama sales yang bisa dihubungi saat membagikannya.'),
    h('div.duaIklan', null, h('section.kartu', null, h('h2', null, 'Flyer'), wadah, h('div.baris', null, bagi, sal, unduh), h('small', null, 'Cara membagikan: kirim flyernya dulu, lalu tempel teksnya sebagai pesan berikutnya.')),
      h('section.kartu', null, h('div.baris', { style: 'justify-content:space-between' }, h('h2', null, 'Teks WhatsApp'), h('button.tbl', { onclick: () => salin(teks, 'Teks iklan disalin, tinggal ditempel di WhatsApp') }, 'Salin teks')), h('pre.teksIklan', null, teks.split('```').map((b, i) => i % 2 ? h('code', null, '```' + b + '```') : b))))].filter(Boolean);
}
function konfirmasiTerbit(d) {
  const b = h('button.tbl', { onclick: () => sibuk(b, 'Menerbitkan…', async () => { susunIkl(await panggil('aturIklan', { terbit: true })); dlg.close(); pesan('Iklan terbit untuk semua petugas'); }) }, 'Harga sudah benar, terbitkan');
  dialog('Terbitkan iklan', h('p', null, 'Setelah terbit, semua petugas bisa membagikan harga ini ke pequrban:'), h('ul.anggota', null, d.kelas.map(k => h('li', null, h('b', null, k.kelas), h('small', null, rp(k.utuh) + (k.slot > 1 ? ', per orang ' + rp(k.per_slot) : ''))))), h('small', null, 'Harga diubah di tab Harga dan stok.'), b);
}
function formIklan() {
  const d = isiIkl, teks = h('textarea', { name: 'teks', rows: 16, maxlength: 8000, value: d.teks || TEKS_IKLAN }), berkas = h('input', { type: 'file', accept: 'image/*' });
  const f = formulir('Atur iklan', 'Simpan', async x => {
    if (berkas.files[0]) await panggil('unggahFlyer', { berkas: await siapkanBerkas(berkas.files[0], true, 2000) }); const t = x.teks.replace(/\r\n/g, '\n').trim();
    const r = await panggil('aturIklan', { teks: t === TEKS_IKLAN ? '' : t, sales: x.sales, hapus_gambar: !!x.hapus && !berkas.files[0] }); dlg.close(); susunIkl(r); pesan('Iklan tersimpan');
  }, bidang('Teks WhatsApp', teks, 'Diisi otomatis: {tahun}, {tanggal}, {harga}, {rekening}, dan {pemesanan}. Biarkan tulisan itu apa adanya.'), h('button.tbl.polos.kecil', { type: 'button', onclick: () => { teks.value = TEKS_IKLAN; } }, 'Kembalikan teks bawaan'),
    bidang('Sales untuk petugas tanpa kode sales', pilihan('sales', [['', 'Tanpa link formulir'], ...d.pilihan.map(p => [p.kode, p.nama + ' (' + p.kode + ')'])], d.kode_umum), 'Contoh: bila JurKam membagikan iklan, pesanannya tercatat atas nama sales ini.'),
    bidang('Ganti flyer dengan gambar sendiri', berkas, 'Boleh dikosongkan. Flyer otomatis memuat QR dan nomor tiap sales serta mengikuti perubahan harga. Gambar sendiri sama untuk semua petugas.'), d.gambar && h('label.cek', null, h('input', { type: 'checkbox', name: 'hapus', value: '1' }), 'Hapus gambar sendiri, kembali ke flyer otomatis'));
}
