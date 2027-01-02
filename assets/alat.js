// Alat bantu bersama. Semua teks dari server dipasang lewat textContent, bukan innerHTML.
const KUNCI_SESI = 'qurban-' + CFG.TAHUN;
const Sesi = {
  ambil() { try { return localStorage.getItem(KUNCI_SESI) || ''; } catch (e) { return Sesi.t || ''; } },
  simpan(t) { Sesi.t = t; try { t ? localStorage.setItem(KUNCI_SESI, t) : localStorage.removeItem(KUNCI_SESI); if (!t) localStorage.removeItem('qurban-peran'); } catch (e) {} },
  peran(l) { try { localStorage.setItem('qurban-peran', l.join()); } catch (e) {} } // dibaca pedoman.html supaya langsung sesuai peran akun
};
// Yang hanya membaca boleh diulang kapan saja. Yang menyimpan hanya diulang bila server menolak karena sibuk, sebab saat itu belum ada yang dikerjakan.
const HANYA_BACA = /^(data|info|status|lihat)[A-Z]|^(daftar|daftarPengguna|daftarContoh|saya|buktiPesanan|buktiBayarPublik|fotoPublik|fotoContoh|sampulContoh|sertifikatPublik|bacaRapat|fotoDatang|fotoPengadaan)$/;
async function panggil(aksi, data) {
  for (let i = 0; ; i++) {
    try { return await panggilSekali(aksi, data); }
    catch (e) { if (i >= 2 || !(e.kode === 'SIBUK' || (e.kode === 'JARINGAN' && !e.habis && navigator.onLine && HANYA_BACA.test(aksi)))) throw e; }
    await new Promise(r => setTimeout(r, 800 * (i + 1) + Math.random() * 1500)); // acak, supaya banyak HP tidak mengulang bersamaan
  }
}
// Mode ujicoba: server menyebutkan modenya di setiap jawaban. Panel dimuat ulang bila modenya berganti di tengah pemakaian.
let modeUji = null, gantiMode = false; const TANDA_UJI = '*[UJICOBA]* Pesan ini hanya percobaan, bukan transaksi sungguhan.\n\n';
function tampilUji() {
  document.body.classList.toggle('uji', !!modeUji); const ada = document.querySelector('.kop .lencanaUji'); if (!modeUji) { if (ada) ada.remove(); return document.querySelector('.pitaUji')?.remove(); } if (ada) return;
  const lencana = h('span.lencanaUji', { title: 'Mode ujicoba sedang aktif' }, 'Ujicoba'), nama = $('#aplikasi'); if (nama) nama.after(lencana); else document.querySelector('.kop .menu').before(lencana);
  document.querySelector('.kop').after(h('div.pitaUji', { role: 'status' }, document.body.classList.contains('pn') ? 'Mode ujicoba. Semua transaksi di sini hanya percobaan dan terpisah dari data asli.' : 'Halaman ini sedang diuji coba. Data yang tampil atau dikirim di sini bukan transaksi sungguhan.'));
}
function aturModeUji(uji, aksi) {
  if (typeof uji !== 'boolean' || uji === modeUji || gantiMode) return; const panel = document.body.classList.contains('pn');
  if (!panel) { if (uji || modeUji === null) { modeUji = uji; tampilUji(); } return; }
  if (modeUji === null || aksi === 'masuk') { modeUji = uji; return tampilUji(); }
  gantiMode = true; const d = document.querySelector('dialog[open]'); if (!d) return location.reload();
  d.addEventListener('close', () => location.reload()); setTimeout(() => pesan('Mode ujicoba baru saja ' + (uji ? 'diaktifkan' : 'berakhir') + '. Tutup jendela ini untuk memuat ulang.', 'salah'), 50);
}
// Pesan WhatsApp tentang transaksi ujicoba diberi tanda. Pesan akun petugas tidak, karena akunnya sungguhan.
const tandaiUji = t => modeUji && t && !t.startsWith('*[UJICOBA]*') && !t.includes('panel.html') ? TANDA_UJI + t : t;
['click', 'auxclick'].forEach(j => document.addEventListener(j, e => {
  const a = modeUji && e.target.closest && e.target.closest('a[href^="https://wa.me/"]'); if (!a) return; const u = new URL(a.href), t = u.searchParams.get('text'); if (t && tandaiUji(t) !== t) a.href = u.origin + u.pathname + '?text=' + encodeURIComponent(tandaiUji(t));
}, true));
async function panggilSekali(aksi, data) {
  if (!/^(https:\/\/|\/)/.test(CFG.API_URL)) throw new Error('config.js belum diisi alamat Web App.');
  // Sinyal buruk bisa membuat permintaan menggantung; setelah batas ini tombolnya kembali bisa ditekan.
  let r, habis = false; const henti = new AbortController(), batas = setTimeout(() => { habis = true; henti.abort(); }, data && data.berkas ? 150e3 : 75e3);
  try {
    const res = await fetch(CFG.API_URL, { method: 'POST', body: JSON.stringify({ aksi, data, token: Sesi.ambil(), uji: modeUji === null ? undefined : modeUji }), signal: henti.signal });
    r = await res.json();
  } catch (x) { const e = new Error(habis ? 'Server belum menjawab. Periksa sinyal dan lihat dulu apakah datanya sudah masuk, lalu coba lagi.' : 'Tidak tersambung ke server. Periksa internet, lalu coba lagi.'); e.kode = 'JARINGAN'; e.habis = habis; throw e; }
  finally { clearTimeout(batas); }
  aturModeUji(r.uji, aksi);
  if (!r.ok) { const e = new Error(r.pesan); e.kode = r.kode; throw e; }
  return r.data;
}
function h(tag, atr, ...anak) {
  const [nama, ...kls] = tag.split('.'), el = document.createElement(nama || 'div');
  if (kls.length) el.className = kls.join(' ');
  for (const [k, v] of Object.entries(atr || {})) {
    if (v === undefined || v === null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v); else if (k === 'value') el.value = v; else el.setAttribute(k, v === true ? '' : v);
  }
  anak.flat(9).forEach(a => { if (a !== null && a !== undefined && a !== false) el.append(a.nodeType ? a : String(a)); });
  return el;
}
const $ = s => document.querySelector(s);
const rp = n => 'Rp' + Math.round(n || 0).toLocaleString('id-ID');
// 28/12/2026, atau 28/12/2026 13:41 bila jam diminta (waktu WIB)
const tgl = (s, jam) => s ? new Date(s).toLocaleString('en-GB', Object.assign({ day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'Asia/Jakarta' }, jam ? { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' } : {})).replace(',', '') : '-';
const acak = () => crypto.randomUUID ? crypto.randomUUID() : Date.now() + '-' + Math.random().toString(36).slice(2);
const urlAman = u => /^https?:\/\//i.test(u || '') ? u : null;
const KELOLA = { panitia: 'Dikelola Al-Hanif, disembelih panitia', sendiri: 'Dikelola Al-Hanif, disembelih sendiri', kirim: 'Dikirim hidup', ambil: 'Diambil sendiri di kandang' };
// Tahap foto hewan, berbeda menurut cara pengelolaannya. Sama dengan TAHAP_KELOLA di server.
const TAHAP = { kandang: 'Foto di kandang', hari_h: 'Foto hari H', sembelih: 'Foto sembelih', kirim: 'Foto pengiriman' };
const TAHAP_KELOLA = { panitia: ['kandang', 'hari_h', 'sembelih'], sendiri: ['kandang', 'hari_h', 'sembelih'], kirim: ['kandang', 'kirim'], ambil: ['kandang'] };
// Pemesan hanya ada bila bukan pequrban sendiri, misalnya anak yang memesankan orang tuanya. WhatsApp menyapa pemesan; label, kalung, dan sertifikat memakai nama pequrban.
const sebutPemesan = p => p.pemesan ? p.pemesan.sebutan + ' ' + p.pemesan.nama : '';
const salamWa = p => 'Assalamu\'alaikum ' + (sebutPemesan(p) || p.sebutan + ' ' + (p.nama_pendek || p.nama_pequrban)) + ',\n\n' + (p.pemesan ? 'Untuk qurban atas nama *' + p.sebutan + ' ' + p.nama_pequrban + '*.\n\n' : '');
// Baris terakhir pesan WhatsApp: penerima diajak membalas, supaya nomor pengirim tidak dianggap spam. [a|b] dipilih acak agar pesannya bervariasi. Sama dengan AJAKAN di server.
const MOHON = '[Mohon balas|Silakan balas|Balas|Tolong balas] ';
const AJAKAN = {
  pesanan: ['*[BENAR|SESUAI|OK]* jika [data pesanannya|data di atas] sudah benar, atau *KOREKSI* jika ada yang perlu [dikoreksi|diperbaiki].'],
  tagihan: ['*SUDAH* jika sudah transfer, atau *BELUM* jika [belum|masih perlu waktu].', '*[OK|IYA|SIAP]* jika [pengingat|pesan] ini sudah [dibaca|diterima].'],
  foto: ['*[OK|SUDAH|IYA]* jika fotonya sudah [dilihat|bisa dibuka].'],
  antar: ['*[SIAP|OK|IYA]* jika sudah ada yang [siap menerima|menunggu] di lokasi.'],
  sampai: ['*[OK|IYA|SUDAH]* jika hewan qurbannya sudah [diterima|sampai].'],
  daging: ['*[OK|SIAP|IYA]* jika [akan segera mengambil|pesan ini sudah dibaca], atau *SUDAH* jika dagingnya sudah diambil.'],
  sertifikat: ['*[OK|BENAR|SESUAI]* jika sertifikatnya sudah benar, atau *KOREKSI* jika ada yang perlu [dikoreksi|diperbaiki].'],
  ganti: ['*[OK|IYA]* jika pesan ini sudah [dibaca|diterima].'],
  relawan: ['*[SIAP|OK|IYA]* jika [siap bertugas|bersedia bertugas], atau *BATAL* jika berhalangan.'],
  akun: ['*[OK|SUDAH|BERHASIL]* jika sudah bisa masuk, atau *BANTU* jika ada kendala.']
};
const acakKata = t => t.replace(/\[([^\]]+)\]/g, (_, x) => { const k = x.split('|'); return k[Math.floor(Math.random() * k.length)]; });
const ajakBalas = jenis => { const l = AJAKAN[jenis]; return '\n\n' + acakKata(MOHON + l[Math.floor(Math.random() * l.length)]); };
const namaCari = p => p.nama_pequrban + ' ' + p.nama_pendek + (p.pemesan ? ' ' + p.pemesan.nama : '');
const dikelola = k => k === 'panitia' || k === 'sendiri';
// Pilihan pengelolaan yang boleh untuk hewan ini.
const bolehKelola = (sapi, patungan) => Object.entries(KELOLA).filter(([k]) => dikelola(k) || (k === 'kirim' ? !patungan : !sapi));
function pesan(teks, jenis) {
  document.querySelectorAll('.toast').forEach(e => e.remove());
  const el = h('div.toast' + (jenis ? '.' + jenis : ''), { role: 'status' }, teks);
  ($('dialog[open]') || document.body).append(el); setTimeout(() => el.remove(), 4500);
}
// Mencegah tombol tertekan dua kali; tombol selalu kembali normal walaupun gagal.
async function sibuk(btn, teks, fn) {
  const asli = btn.textContent; btn.disabled = true; btn.setAttribute('aria-busy', 'true'); btn.textContent = teks;
  try { return await fn(); } catch (e) { if (e.kode === 'SESI' && window.keluar) keluar(); pesan(e.message, 'salah'); }
  finally { btn.disabled = false; btn.removeAttribute('aria-busy'); btn.textContent = asli; }
}
// Angka rupiah dibacakan di bawah kotaknya, supaya salah nol langsung terlihat.
function bacaRp(i) { const s = h('small', { role: 'status' }); i.bacaRp = () => { s.textContent = i.value ? 'Terbaca ' + rp(i.value) : ''; }; i.addEventListener('input', i.bacaRp); i.bacaRp(); return [i, s]; }
// Roda mouse di atas kotak angka tidak boleh mengubah isinya.
document.addEventListener('wheel', () => { const a = document.activeElement; if (a && a.type === 'number') a.blur(); }, { passive: true });
function bidang(label, isi, bantuan) { return h('label.bidang', null, h('span', null, label), isi, bantuan && h('small', null, bantuan)); }
function pilihan(name, opsi, nilai, atr) {
  return h('select', Object.assign({ name }, atr), opsi.map(o => { const [v, t, mati] = Array.isArray(o) ? o : [o, o]; return h('option', { value: v, disabled: mati, selected: String(v) === String(nilai ?? '') }, t); }));
}
const isian = form => Object.fromEntries(new FormData(form));
// Foto dikecilkan di HP sebelum diunggah; PDF dikirim apa adanya.
async function siapkanBerkas(f, foto, sisi = 1600) {
  if (!f || !f.size) throw new Error(foto ? 'Pilih fotonya dulu.' : 'Pilih foto bukti transfer.');
  let b = f;
  if (foto || f.type !== 'application/pdf') {
    let img; try { img = await createImageBitmap(f); } catch (e) { throw new Error('Foto tidak bisa dibaca. Coba JPG' + (foto ? ' atau PNG.' : ', PNG, atau PDF.')); }
    const s = Math.min(1, sisi / Math.max(img.width, img.height)), c = h('canvas', { width: Math.round(img.width * s), height: Math.round(img.height * s) });
    const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height);
    b = await new Promise(r => c.toBlob(r, 'image/jpeg', .82));
  }
  if (b.size > 5 * 1024 * 1024) throw new Error('Ukuran berkas maksimal 5 MB.');
  return { base64: await new Promise((r, x) => { const d = new FileReader(); d.onload = () => r(d.result.split(',')[1]); d.onerror = x; d.readAsDataURL(b); }) };
}
// Hitung mundur penutupan pesanan: hari menurut kalender WIB, lalu jam dan menit pada 24 jam terakhir.
function sisaWaktu(t, kini = Date.now()) {
  const ms = +new Date(t) - kini, hari = x => Math.floor((x + 7 * 36e5) / 864e5), menit = Math.ceil(ms / 6e4);
  return ms <= 0 ? 'Pemesanan ditutup' : ms >= 864e5 ? hari(+new Date(t)) - hari(kini) + ' hari lagi' : menit >= 60 ? Math.floor(menit / 60) + ' jam lagi' : menit + ' menit lagi';
}
function isiMundur(el) { const ms = +new Date(el.dataset.tutup) - Date.now(), s = sisaWaktu(el.dataset.tutup); el.textContent = ms > 0 ? '⏳ Pemesanan tutup ' + s : s; el.classList.toggle('dekat', ms < 3 * 864e5); }
function lencanaTutup(t) { const el = h('span.mundur', { 'data-tutup': t, title: 'Pemesanan ditutup ' + tgl(t, 1) + ' WIB' }); isiMundur(el); return el; }
setInterval(() => document.querySelectorAll('.mundur').forEach(isiMundur), 30e3);
document.querySelectorAll('[data-tahun]').forEach(e => { e.textContent = CFG.TAHUN; });

/* ===== PWA: pasang di HP dan tanda offline ===== */
const iPhone = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const terpasang = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
let tawaran = null;
const tombolPasang = [];
function siapkanPasang() {
  const b = $('#btnPasang'); if (b && !tombolPasang.includes(b)) tombolPasang.push(b);
  tombolPasang.forEach(t => { t.hidden = terpasang || !(tawaran || iPhone); t.onclick = pasangAplikasi; });
}
async function pasangAplikasi() {
  if (tawaran) { const t = tawaran; tawaran = null; t.prompt(); await t.userChoice; siapkanPasang(); }
  else pesan('Tekan tombol Bagikan di Safari, lalu pilih "Tambah ke Layar Utama".');
}
addEventListener('beforeinstallprompt', e => { e.preventDefault(); tawaran = e; siapkanPasang(); });
addEventListener('appinstalled', () => { tawaran = null; siapkanPasang(); pesan('Aplikasi sudah terpasang'); });
const tandaOffline = h('div.offline', { role: 'status', hidden: navigator.onLine }, 'Tidak ada internet. Data belum bisa dimuat atau disimpan' + (document.body.classList.contains('pn') ? ', kecuali foto hewan, cek timbangan, dan tanda sembelih yang menunggu di HP ini.' : '.'));
document.querySelector('.kop').after(tandaOffline);
// Kepala halaman selalu terlihat, jadi bagian lain yang ikut menempel berada tepat di bawahnya.
if (window.ResizeObserver) new ResizeObserver(() => document.documentElement.style.setProperty('--tinggiKop', document.querySelector('.kop').offsetHeight + 'px')).observe(document.querySelector('.kop'));
addEventListener('offline', () => { tandaOffline.hidden = false; }); addEventListener('online', () => { tandaOffline.hidden = true; });
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});

/* ===== Menu di kepala halaman, dengan submenu tema ===== */
(() => {
  const panel = document.body.classList.contains('pn'), butir = (teks, atr, ...isi) => h('button.butir', Object.assign({ type: 'button' }, atr), h('span', null, teks), ...isi);
  const sub = h('div.sub', { role: 'radiogroup', 'aria-label': 'Tema', hidden: true }), nama = h('small');
  const gambar = () => { const kini = document.documentElement.dataset.tema; nama.textContent = TEMA[kini][0];
    sub.querySelectorAll('button').forEach(b => b.setAttribute('aria-checked', String(b.dataset.t === kini))); };
  Object.entries(TEMA).forEach(([k, [n, w]]) => { const b = h('button.butir', { type: 'button', role: 'radio', 'data-t': k, onclick: () => { try { localStorage.setItem('qurban-tema', pasangTema(k)); } catch (e) { pasangTema(k); } gambar(); } }, h('i.contoh', { style: 'background:' + w }), h('span', null, n)); sub.append(b); });
  const tTema = butir('Tema', { 'aria-expanded': 'false', onclick: () => { sub.hidden = !sub.hidden; tTema.setAttribute('aria-expanded', String(!sub.hidden)); } }, nama);
  const kotak = h('div.kotak', { hidden: true }, panel && h('div', { id: 'profil', hidden: true }, h('strong', { id: 'siapa' }), h('small', { id: 'peran' })), panel && h('div', { id: 'cariFitur', hidden: true }), tTema, sub);
  if (document.querySelector('link[rel=manifest]')) { const p = butir('Pasang aplikasi', { hidden: true }); tombolPasang.push(p); kotak.append(p); }
  if (panel) kotak.append(butir('Tentang aplikasi', { id: 'btnTentang' }));
  if (panel) kotak.append(h('div', { id: 'akun', hidden: true }, h('hr'), butir('Pedoman panitia', { id: 'btnPedoman' }), butir('Log aktivitas', { id: 'btnLog', hidden: true }), butir('Penjelasan peran', { id: 'btnPeran' }), butir('Ganti PIN', { id: 'btnPin' }), butir('Keluar', { id: 'btnKeluar' })));
  const buka = h('button.tbl.kecil', { type: 'button', 'aria-expanded': 'false', onclick: () => atur(kotak.hidden) }, 'Menu');
  const atur = ya => { kotak.hidden = !ya; buka.setAttribute('aria-expanded', String(ya)); if (ya && window.siapkanCari) siapkanCari(kotak); if (!ya) { sub.hidden = true; tTema.setAttribute('aria-expanded', 'false'); } };
  const menu = h('div.menu', null, buka, kotak); document.querySelector('.kop>div').append(menu);
  addEventListener('click', e => { if (!menu.contains(e.target) || e.target.closest('#akun,#btnTentang,.butirFitur')) atur(false); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && !kotak.hidden) { atur(false); buka.focus(); } });
  gambar(); siapkanPasang();
})();

/* ===== Gerak halus: isi muncul sekali saat halaman dibuka dan saat ganti tab, tidak saat data disegarkan ===== */
(() => {
  const isi = $('#isi'); if (!isi) return; let jam;
  const gerak = (k, ms) => { clearTimeout(jam); isi.classList.remove('masuk', 'ganti'); void isi.offsetWidth; isi.classList.add(k); jam = setTimeout(() => isi.classList.remove(k), ms); };
  new MutationObserver((_, o) => { if (isi.querySelector(':scope>.kosong:only-child')) return; o.disconnect(); gerak('masuk', 700); }).observe(isi, { childList: true });
  isi.addEventListener('click', e => { if (e.target.closest('.tabs button,.grupTab button')) gerak('ganti', 300); }, true);
  document.addEventListener('touchstart', () => {}, { passive: true }); // supaya tombol terasa ditekan juga di iPhone
})();
