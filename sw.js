// Menyimpan tampilan aplikasi supaya cepat terbuka dan tetap muncul saat sinyal hilang.
// Data pesanan TIDAK disimpan: permintaan ke Apps Script selalu langsung ke internet.
const AWALAN = 'qurban:' + new URL('./', self.location).pathname, SIMPANAN = AWALAN + ':33';
const BERKAS = ['index.html', 'panel.html', 'pesanan.html', 'antrean.html', 'relawan.html', 'daftar.html', 'config.js', 'panel.webmanifest', 'pesanan.webmanifest', 'assets/gaya.css', 'assets/alat.js', 'assets/tema.js',
  'assets/form.js', 'assets/foto.js', 'assets/panel.js', 'assets/sertifikat.js', 'assets/cetak.js', 'assets/kalung.js', 'assets/ceklis.js', 'assets/contoh.js', 'assets/persiapan.js', 'assets/kirim.js', 'assets/hewan.js', 'assets/pengadaan.js', 'assets/qr.js', 'assets/antre.js', 'assets/suara.js', 'assets/daging.js', 'assets/pindai.js', 'assets/jsqr.js', 'assets/tim.js', 'assets/kelompok.js', 'assets/rundown.js', 'assets/kendali.js', 'assets/perlengkapan.js', 'assets/analisa.js', 'assets/notulen.js', 'assets/informasi.js', 'assets/anggaran.js', 'assets/tempel.js', 'assets/relawan.js', 'assets/peran.js', 'assets/pendaftar.js', 'assets/daftar.js', 'assets/antrean.js', 'assets/pesanan.js', 'ikon/ikon-192.png', 'ikon/logo.svg'];
self.addEventListener('install', e => e.waitUntil(caches.open(SIMPANAN).then(c => c.addAll(BERKAS.map(b => new Request(b, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith(AWALAN + ':') && n !== SIMPANAN).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url), dasar = new URL('./', self.location);
  if (e.request.method !== 'GET' || u.origin !== dasar.origin || !u.pathname.startsWith(dasar.pathname)) return;
  // Kunci simpanan tanpa ?s= dan ?k=, supaya kode pekurban tidak ikut tersimpan.
  const kunci = u.pathname === dasar.pathname ? new URL('index.html', dasar).href : u.origin + u.pathname;
  e.respondWith((async () => {
    const c = await caches.open(SIMPANAN), dariNet = fetch(e.request, { cache: 'no-cache' }).then(r => { if (r.ok) c.put(kunci, r.clone()); return r; });
    dariNet.catch(() => {});
    // Utamakan versi terbaru; pakai simpanan bila internet mati atau lebih dari 4 detik.
    const lambat = new Promise(r => setTimeout(r, 4000)).then(() => c.match(kunci));
    try { return (await Promise.race([dariNet, lambat])) || await dariNet; } catch (x) { return (await c.match(kunci)) || Response.error(); }
  })());
});
