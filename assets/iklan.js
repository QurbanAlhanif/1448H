// Tab Iklan Qurban: flyer dan teks promosi untuk dibagikan ke WhatsApp. Flyer digambar di perangkat ini: latarnya gambar tanpa teks (assets/iklan-latar.jpg),
// lalu harga, rekening, dan QR form milik sales ditulis di atasnya dari data yang berlaku.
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
⇨ Berpengalaman lebih dari 20 tahun.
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
// Tulisan flyer yang bisa diubah Admin. Disimpan di belakang teks WhatsApp, jadi server tidak perlu kolom baru.
const PISAH_IKL = '[[TEKS FLYER]]', FLYER_BAWAAN = {
  pembuka: 'Yayasan Al-Hanif Al-Atsariyah Cilegon\nmelayani kaum Muslimin menyediakan hewan qurban\ndan menyalurkannya kepada masyarakat',
  judul: 'Kenapa harus di Al-Hanif?',
  alasan: 'Berpengalaman lebih dari 20 tahun.\nHarga kompetitif.\nDaging qurban yang diamanahkan pengelolaannya disalurkan sebagian besar ke warga Cilegon yang sangat membutuhkan.\nKeuntungan penjualan hewan qurban dialokasikan untuk pembangunan masjid AHIBS dan kegiatan sosial.',
  lokasi: 'Pesantren AHIBS, Cikerai\ns.id/MapAHIBS'
};
const teksWaIkl = d => String(d.teks || '').split(PISAH_IKL)[0].trim();
function teksFlyer(d) { let ubah = {}; try { ubah = JSON.parse(String(d.teks || '').split(PISAH_IKL)[1] || '{}') || {}; } catch (e) {} return { ...FLYER_BAWAAN, ...ubah }; }
function gabungTeksIkl(wa, flyer) { const ubah = Object.fromEntries(Object.entries(flyer).filter(([k, v]) => v !== FLYER_BAWAAN[k])); return wa + (Object.keys(ubah).length ? '\n\n' + PISAH_IKL + '\n' + JSON.stringify(ubah) : ''); }
/** Tabel harga dalam huruf berjarak tetap. Lebarnya paling banyak 30 huruf supaya tidak terpotong di HP yang tegak. */
function hargaIkl(d) {
  const G = { Domba: '🐏', Kambing: '🐐', Sapi: '🐄' }, tabel = (kepala, l) => { const lebar = kepala.map((_, i) => Math.max(...[kepala, ...l].map(b => b[i].length))); return '```' + [kepala, ...l].map(b => b.map((s, i) => i ? s.padStart(lebar[i]) : s.padEnd(lebar[i])).join(' ').trimEnd()).join('\n') + '```'; };
  return jenisIkl(d).map(([j, l]) => { const patungan = l.some(k => k.slot > 1), nama = k => k.kelas.replace(patungan ? new RegExp('^' + j + '\\s+(?=.{3})', 'i') : '', '');
    return (G[j] || '🔹') + ' *' + j.toUpperCase() + '*' + (patungan ? ' (harga dalam juta rupiah)' : '') + '\n' + tabel(patungan ? ['Jenis', '±Kg', 'Utuh', '/org'] : ['Jenis', '±Kg', 'Harga'], l.map(k => patungan ? [nama(k), beratIkl(k), jutaIkl(k.utuh), jutaIkl(k.per_slot)] : [nama(k), beratIkl(k), Math.round(k.utuh).toLocaleString('id-ID')])); }).join('\n\n');
}
function teksIkl(d, teks) {
  const s = d.sales, isi = { tahun: d.tahun, tanggal: tgl(Date.now()), harga: hargaIkl(d), rekening: d.rekening || 'Tanyakan nomor rekening kepada sales.', pemesanan: s ? 'Isi formulir: ' + linkIkl(d) + (s.no_wa ? '\nAtau hubungi ' + s.nama + ': wa.me/' + s.no_wa : '') : 'Hubungi sales Al-Hanif langganan Anda.' };
  const t = (teks || teksWaIkl(d) || TEKS_IKLAN).replace(/\{(\w+)\}/g, (a, k) => k in isi ? isi[k] : a); return modeUji ? '*[UJICOBA]* Belum untuk disebarkan ke umum.\n\n' + t : t;
}

/* ---------- Flyer ---------- */
// Letak potongan di assets/iklan-hiasan.webp: [x, y, lebar, tinggi].
const HIASAN_IKL = { Domba: [0, 0, 344, 78], Kambing: [350, 0, 396, 78], Sapi: [350, 80, 396, 76], siluet: [0, 160, 340, 248], bsi: [350, 160, 144, 100] };
async function gambarFlyer(d) {
  const L = 1080, T = 1350, c = h('canvas', { width: L, height: T }), x = c.getContext('2d'), S = '"Plus Jakarta Sans", system-ui, sans-serif', SW = '"Berkshire Swash", Georgia, serif', HIJAU = '#0b5a35', NILA = '#0b2f57', EMAS = '#c8963e', TINTA = '#15202b', isi = teksFlyer(d);
  const [latar, hiasan, logo] = await Promise.all([Promise.all(['assets/iklan-latar.jpg', 'assets/iklan-hiasan.webp'].map(muatGambar)).catch(() => { throw new Error('Latar flyer tidak bisa dimuat. Periksa internet, lalu coba lagi.'); }), muatGambar('ikon/logo.svg').catch(() => null), hurufSertifikat('Qurban ' + d.tahun), Promise.race([Promise.all(['600', '700', '800'].map(b => document.fonts.load(b + ' 30px ' + S))).catch(() => {}), new Promise(r => setTimeout(r, 4000))])]).then(([g, l]) => [...g, l]);
  // Tulisan yang terlalu panjang dikecilkan sampai muat.
  const tulis = (t, px, py, u, tebal = 600, warna = TINTA, rata = 'left', maks = 9999, huruf = S) => { x.textAlign = rata; do { x.font = tebal + ' ' + u + 'px ' + huruf; u -= 1; } while (u > 11 && x.measureText(t).width > maks); x.fillStyle = warna; x.fillText(t, px, py); return x.measureText(t).width; };
  const lipat = (t, maks, uk, tebal) => { x.font = tebal + ' ' + uk + 'px ' + S; const l = ['']; t.split(/\s+/).forEach(k => { const b = (l[l.length - 1] + ' ' + k).trim(); if (x.measureText(b).width <= maks || !l[l.length - 1]) l[l.length - 1] = b; else l.push(k); }); return l; };
  const tempel = (n, px, py) => { const [a, b, w, t] = HIASAN_IKL[n]; x.drawImage(hiasan, a, b, w, t, px, py, w, t); }, barisIsi = t => t.split('\n').map(b => b.trim()).filter(Boolean), garis = (...t) => { x.strokeStyle = NILA; x.lineWidth = 3; x.beginPath(); t.forEach(([a, b, e, f]) => { x.moveTo(a, b); x.lineTo(e, f); }); x.stroke(); };
  x.drawImage(latar, 0, 0, L, T);
  // Papan judul dan kalimat pembuka.
  x.font = '400 92px ' + SW; const lq = x.measureText('Qurban').width; x.font = '400 42px ' + SW; const lt = x.measureText(d.tahun).width, m = 540 - (lq + 16 + lt) / 2; tulis('Qurban', m, 166, 92, 400, '#fff', 'left', 9999, SW); tulis(d.tahun, m + lq + 16, 166, 42, 400, '#f6d27a', 'left', 9999, SW); tulis('Bersama Al-Hanif', 540, 230, 58, 400, '#fff', 'center', 500, SW);
  const buka = barisIsi(isi.pembuka).slice(0, 3); buka.forEach((b, i) => tulis(b, 540, 312 + i * 33, i ? 25 : 27, i ? 600 : 800, i ? TINTA : NILA, 'center', 650));
  // Daftar harga. Jarak baris mengikuti banyaknya jenis.
  const grup = jenisIkl(d), patungan = l => l.some(k => k.slot > 1), utuh = grup.filter(z => !patungan(z[1])), patung = grup.filter(z => patungan(z[1])), PITA = 84, harga = n => jutaIkl(n) + ' jt';
  const pita = (nama, px, py, lebar) => { if (HIASAN_IKL[nama] && nama !== 'siluet' && nama !== 'bsi') tempel(nama, px - 8, py); else { x.beginPath(); x.moveTo(px, py + 14); x.lineTo(px + lebar - 24, py + 14); x.lineTo(px + lebar, py + 39); x.lineTo(px + lebar - 24, py + 64); x.lineTo(px, py + 64); x.closePath(); x.fillStyle = HIJAU; x.fill(); x.strokeStyle = EMAS; x.lineWidth = 3; x.stroke(); } tulis(nama.toUpperCase(), px + (HIASAN_IKL[nama] ? 190 : lebar / 2), py + 50, 32, 800, '#fff', 'center', lebar - 120); };
  const tabel = (l, px, py, lebar, tb) => { const u = Math.min(25, tb * .84), ada = patungan(l), ka = px + lebar, kol = ada ? [ka - lebar * .41, ka - lebar * .2, ka - 6] : [ka - lebar * .3, ka - 6];
    if (ada) { ['Berat', 'Utuh', '/orang'].forEach((t, n) => tulis(t, kol[n], py + tb * .74, u * .82, 700, '#5b5a4c', 'right')); py += tb; }
    l.forEach((k, n) => { if (!(n % 2)) { x.fillStyle = '#0b5a3517'; x.fillRect(px - 8, py, lebar + 10, tb); } const by = py + tb * .76; tulis(k.kelas, px, by, u, 700, TINTA, 'left', lebar * (ada ? .345 : .46)); tulis(String(k.berat).replace(/^(?=\d+ ?kg)/i, '±').replace(/\s*kg/i, ' kg'), kol[0], by, u, 600, TINTA, 'right', lebar * (ada ? .26 : .3)); tulis(harga(k.utuh), kol[1], by, u, 800, NILA, 'right', lebar * .24); if (ada) tulis(harga(k.per_slot), kol[2], by, u, 800, HIJAU, 'right', lebar * .2); py += tb; }); };
  const [A, B] = utuh, P = patung[0], ATAS = 398, BAWAH = 890;
  if (A && B && P && utuh.length === 2 && patung.length === 1 && A[1].length <= 5 && B[1].length + P[1].length <= 13) { // susunan biasa: domba di kiri, kambing dan sapi di kanan, gambar hewan di kiri bawah
    const tb = Math.min(32, (BAWAH - ATAS - 2 * PITA - 4) / (B[1].length + P[1].length + 1)), y2 = ATAS + PITA + B[1].length * tb + 4;
    pita(A[0], 130, ATAS, 340); tabel(A[1], 138, ATAS + PITA, 376, tb); pita(B[0], 560, ATAS, 390); tabel(B[1], 568, ATAS + PITA, 400, tb); pita(P[0], 560, y2, 390); tabel(P[1], 470, y2 + PITA, 528, tb); tempel('siluet', 106, 638);
  } else { // jenis bertambah atau berkurang: domba dan sejenisnya berdampingan, yang bisa patungan selebar halaman
    const jalur = []; for (let i = 0; i < utuh.length; i += 2) jalur.push(utuh.slice(i, i + 2)); patung.forEach(z => jalur.push([z]));
    const jml = j => Math.max(...j.map(z => z[1].length + (patungan(z[1]) ? 1 : 0))), tb = Math.min(36, (BAWAH - ATAS - jalur.length * PITA) / Math.max(1, jalur.reduce((n, j) => n + jml(j), 0))); let y = ATAS;
    jalur.forEach(j => { const lebar = j.length === 2 ? 410 : 850; j.forEach(([nama, l], i) => { pita(nama, 120 + i * 440, y, 390); tabel(l, 122 + i * 440, y + PITA - 4, lebar, tb); }); y += PITA + jml(j) * tb; });
  }
  garis([106, 906, 975, 906], [542, 926, 542, 1270]);
  // Pembayaran. Rekening BSI memakai logonya, bank lain cukup tulisannya.
  tulis('Pembayaran ditransfer ke:', 324, 948, 24, 800, TINTA, 'center', 420);
  const rek = String(d.rekening || 'Tanyakan nomor rekening kepada sales.').trim(), pecah = /^([^\d\n]*?)\s*(?:no\.?\s*)?(\d[\d\- .]{6,}\d)\s+(a\.?n\.?\s.+)$/i.exec(rek), bsi = pecah && /\bBSI\b|syariah indonesia/i.test(pecah[1]);
  if (pecah) { const kx = bsi ? 250 : 114, lb = 528 - kx; if (bsi) tempel('bsi', 102, 968); tulis(bsi ? 'Bank Syariah Indonesia' : pecah[1], kx, 998, 21, 700, HIJAU, 'left', lb); tulis(pecah[2], kx, 1034, 36, 800, NILA, 'left', lb); tulis(pecah[3], kx, 1062, 21, 700, TINTA, 'left', lb); }
  else rek.split('\n').flatMap(b => lipat(b, 410, 25, 800)).slice(0, 3).forEach((b, i) => tulis(b, 114, 990 + i * 33, 25, 800, NILA, 'left', 410));
  // Dua kotak QR: formulir milik sales dan peta kandang. Tanpa link, kotaknya berisi logo.
  const kotakQr = (link, px, py, sisi, tepi) => { const q = link && matriksQr(link), s = q ? Math.max(2, Math.floor(sisi / (q.length + tepi * 2))) : 0, p = q ? s * (q.length + tepi * 2) : sisi; x.fillStyle = '#fff'; x.beginPath(); x.roundRect(px, py, p, p, 8); x.fill(); x.strokeStyle = EMAS; x.lineWidth = 2; x.stroke(); if (q) { x.fillStyle = '#000'; q.forEach((b, r) => b.forEach((v, k) => { if (v) x.fillRect(px + (k + tepi) * s, py + (r + tepi) * s, s, s); })); } else if (logo) x.drawImage(logo, px + 8, py + 8, p - 16, p - 16); return p; };
  const link = linkIkl(d), q1 = kotakQr(link, 106, 1082, 118, 3), kiri = 106 + q1 + 14; tulis('Pemesanan', kiri, 1110, 27, 800, HIJAU); (link ? ['Scan QR ini untuk mengisi', 'formulir, atau hubungi', 'nomor di bawah.'] : ['Hubungi sales Al-Hanif', 'langganan Anda.']).forEach((b, i) => tulis(b, kiri, 1140 + i * 27, 21, 600, TINTA, 'left', 530 - kiri));
  const lok = barisIsi(isi.lokasi).slice(0, 2), peta = (/(?:https?:\/\/)?[\w-]+(?:\.[\w-]+)+\/\S+/i.exec(isi.lokasi) || [''])[0], q2 = lok.length && peta ? kotakQr(/^https?:/i.test(peta) ? peta : 'https://' + peta, 236, 1204, 88, 2) : 0;
  if (lok.length) { const lx = q2 ? 236 + q2 + 10 : 300; tulis('Lokasi kandang:', lx, 1228, 20, 800, HIJAU, 'left', 532 - lx); lok.forEach((b, i) => tulis(b, lx, 1252 + i * 23, 18, 600, TINTA, 'left', 532 - lx)); }
  // Alasan memesan: hurufnya mengecil bila isinya panjang.
  tulis(isi.judul, 564, 952, 30, 800, HIJAU, 'left', 430); const alasan = barisIsi(isi.alasan); let ua = 24, larik; do { ua -= 1; larik = alasan.map(t => lipat(t, 400, ua, 600)); } while (ua > 11 && larik.reduce((n, l) => n + l.length, 0) * ua * 1.32 + alasan.length * 7 > 300);
  let ay = 966 + ua; larik.forEach(l => { x.strokeStyle = '#c62f35'; x.lineWidth = 4; x.beginPath(); x.moveTo(567, ay - ua * .66); x.lineTo(575, ay - ua * .33); x.lineTo(567, ay); x.stroke(); l.forEach(b => { tulis(b, 590, ay, ua, 600); ay += ua * 1.32; }); ay += 7; });
  // Kaki: nomor yang bisa dihubungi.
  const s = d.sales; tulis(s ? 'Info: ' + s.nama + (s.no_wa ? ' · ' + String(s.no_wa).replace(/^62/, '0').replace(/(\d{4})(\d{4})(\d+)/, '$1-$2-$3') : '') : 'Info: hubungi sales Al-Hanif', 542, 1336, 25, 800, '#fff', 'center', 390);
  if (modeUji || !d.terbit) { x.save(); x.translate(L / 2, T / 2); x.rotate(-.5); x.textAlign = 'center'; x.font = '800 190px ' + S; x.fillStyle = '#c0392b40'; x.fillText(modeUji ? 'UJICOBA' : 'KONSEP', 0, 60); x.restore(); }
  return c;
}
/** Berkas flyer: gambar yang diunggah Admin bila ada, selain itu digambar sendiri. Disimpan di memori supaya tombol Bagikan langsung bekerja. */
async function berkasFlyer(d) {
  const kunci = JSON.stringify([d.gambar, d.gambar ? '' : [teksFlyer(d), d.kelas, d.sales, d.rekening, d.tahun, d.terbit, modeUji]]); if (gambarIkl && gambarIkl.kunci === kunci) return gambarIkl; let blob;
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
  dialog('Terbitkan iklan', h('p', null, 'Setelah terbit, semua petugas bisa membagikan harga ini ke pequrban:'), h('ul.anggota', null, d.kelas.map(k => h('li', null, h('b', null, k.kelas), h('small', null, rp(k.utuh) + (k.slot > 1 ? ', per orang ' + rp(k.per_slot) : ''))))), h('small', null, 'Harga diubah di menu Harga dan stok.'), b);
}
function formIklan() {
  const d = isiIkl, tf = teksFlyer(d), kolom = (k, rows) => h('textarea', { name: 'f_' + k, rows, maxlength: 700, value: tf[k] }), flyer = { pembuka: kolom('pembuka', 3), judul: h('input', { name: 'f_judul', maxlength: 60, value: tf.judul }), alasan: kolom('alasan', 7), lokasi: kolom('lokasi', 2) }, teks = h('textarea', { name: 'teks', rows: 16, maxlength: 6000, value: teksWaIkl(d) || TEKS_IKLAN }), berkas = h('input', { type: 'file', accept: 'image/*' });
  const f = formulir('Atur iklan', 'Simpan', async x => {
    if (berkas.files[0]) await panggil('unggahFlyer', { berkas: await siapkanBerkas(berkas.files[0], true, 2000) }); const rapi = v => String(v || '').replace(/\r\n/g, '\n').trim(), t = rapi(x.teks).split(PISAH_IKL).join(''), semua = gabungTeksIkl(t === TEKS_IKLAN ? '' : t, Object.fromEntries(Object.keys(flyer).map(k => [k, rapi(flyer[k].value)]))); if (semua.length > 8000) throw new Error('Teks WhatsApp dan teks flyer terlalu panjang. Ringkas ' + (semua.length - 8000) + ' huruf lagi.');
    const r = await panggil('aturIklan', { teks: semua.trim(), sales: x.sales, hapus_gambar: !!x.hapus && !berkas.files[0] }); dlg.close(); susunIkl(r); pesan('Iklan tersimpan');
  }, h('h3', null, 'Teks di flyer'), h('small', null, 'Latar dan teks flyer terpisah. Harga diambil dari menu Harga dan stok, jadi ikut berubah sendiri.' + (d.gambar ? ' Sekarang flyer memakai gambar sendiri, jadi teks ini baru tampil setelah gambar itu dihapus.' : '')),
    bidang('Kalimat pembuka', flyer.pembuka, 'Paling banyak 3 baris. Baris pertama dicetak tebal.'), bidang('Judul alasan', flyer.judul), bidang('Alasan memesan', flyer.alasan, 'Satu baris untuk satu alasan.'), bidang('Lokasi kandang', flyer.lokasi, 'Paling banyak 2 baris. Link di sini dijadikan QR peta.'), h('button.tbl.polos.kecil', { type: 'button', onclick: () => Object.keys(flyer).forEach(k => { flyer[k].value = FLYER_BAWAAN[k]; }) }, 'Kembalikan teks flyer bawaan'),
    h('h3', null, 'Teks WhatsApp'), bidang('Isi pesan', teks, 'Diisi otomatis: {tahun}, {tanggal}, {harga}, {rekening}, dan {pemesanan}. Biarkan tulisan itu apa adanya.'), h('button.tbl.polos.kecil', { type: 'button', onclick: () => { teks.value = TEKS_IKLAN; } }, 'Kembalikan teks WhatsApp bawaan'),
    bidang('Sales untuk petugas tanpa kode sales', pilihan('sales', [['', 'Tanpa link formulir'], ...d.pilihan.map(p => [p.kode, p.nama + ' (' + p.kode + ')'])], d.kode_umum), 'Contoh: bila JurKam membagikan iklan, pesanannya tercatat atas nama sales ini.'),
    bidang('Ganti flyer dengan gambar sendiri', berkas, 'Boleh dikosongkan. Flyer otomatis memuat QR dan nomor tiap sales serta mengikuti perubahan harga. Gambar sendiri sama untuk semua petugas.'), d.gambar && h('label.cek', null, h('input', { type: 'checkbox', name: 'hapus', value: '1' }), 'Hapus gambar sendiri, kembali ke flyer otomatis'));
}
