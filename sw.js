// Menyimpan tampilan aplikasi supaya cepat terbuka dan tetap muncul saat sinyal hilang.
// Data pesanan TIDAK disimpan: permintaan ke Apps Script selalu langsung ke internet.
// Satu simpanan = satu versi utuh. VERSI, SIDIK, dan ?v= di halaman ditulis oleh alat rakit.js, jangan diubah sendiri.
const VERSI = '85', AWALAN = 'qurban:' + new URL('./', self.location).pathname, SIMPANAN = AWALAN + ':' + VERSI;
const SIDIK = {
 "index.html": "f4cd886f2a943f41",
 "panel.html": "0a01e4276f069c29",
 "pesanan.html": "5bb4f526c95595f6",
 "antrean.html": "6b5711337430665e",
 "relawan.html": "11b10ec8fb2a54ad",
 "log.html": "6ebaec36029c505a",
 "assets/iklan.js": "7d18318d91e374dd",
 "assets/log.js": "268954a0a2ee59fc",
 "daftar.html": "f94074c2b99e9315",
 "panel.webmanifest": "7b5442feee24d065",
 "pesanan.webmanifest": "33aa4826878a7203",
 "assets/gaya.css": "6e998be1c324c06f",
 "assets/alat.js": "9fccb230fa783cdb",
 "assets/tema.js": "eae0d75cbf78b09e",
 "assets/form.js": "de2b09e978d85132",
 "assets/foto.js": "3e5326f5cd27a7ba",
 "assets/panel.js": "2a9136b2561e6ad3",
 "assets/sertifikat.js": "b1f08746dfbc7c82",
 "assets/cetak.js": "4d73557e756d97ba",
 "assets/kalung.js": "4a9e7356017998ac",
 "assets/ceklis.js": "76596e1115d7a69f",
 "assets/contoh.js": "f550cb24918486a2",
 "assets/persiapan.js": "7ac163adff951160",
 "assets/ekspor.js": "dac479f1064d5e2e",
 "assets/tagihan.js": "2af9e649651a8e90",
 "assets/suratjalan.js": "9593a059ed4c0d97",
 "assets/cekkandang.js": "7127b962077af42b",
 "assets/carifitur.js": "5977d3a7c3863f5a",
 "assets/tentang.js": "115181d65f011707",
 "assets/kirim.js": "6b3d259d2e637c23",
 "assets/hewan.js": "31bf18d1fee7d713",
 "assets/pengadaan.js": "772e62f0d25e2bbf",
 "assets/qr.js": "547ecdf1697a8cdf",
 "assets/antre.js": "9644faa791e11f02",
 "assets/suara.js": "b81ba9b178427658",
 "assets/suaranama.js": "e8c12262dfeca662",
 "assets/ujicoba.js": "f69db0074b579482",
 "assets/kandang.js": "3c09a38cae96003a",
 "assets/daging.js": "cc0a3e64a444d190",
 "assets/timbang.js": "705eb63ab2f7dc20",
 "assets/pindai.js": "0157a01e0e74f815",
 "assets/jsqr.js": "70b3377e7ab18b9c",
 "assets/kupon.js": "04f981fb45fb231b",
 "assets/tahap.js": "db3422d121e28efb",
 "assets/tunda.js": "2a7b238884f46360",
 "assets/wa.js": "e36481d1154e0884",
 "assets/tim.js": "1f765e4bdb2c92d9",
 "assets/kelompok.js": "b2cf701fca3778a3",
 "assets/rundown.js": "43d0c1e19bc05d06",
 "assets/kendali.js": "83746a3b01e99b48",
 "assets/perlengkapan.js": "9dc09d08a25affdc",
 "assets/analisa.js": "361119932e3ebc9f",
 "assets/notulen.js": "35e64fb25e82278a",
 "assets/informasi.js": "bbe144aa3c82c21f",
 "assets/anggaran.js": "2d50faa2a43a80a4",
 "assets/tempel.js": "5bf5a6db6a3b59e4",
 "assets/relawan.js": "1845b9e7ccbbb2c2",
 "assets/peran.js": "73a852431e91465a",
 "assets/pendaftar.js": "e5aaff1e153acc52",
 "assets/daftar.js": "9950366125462526",
 "assets/antrean.js": "8d177a226fa620f9",
 "assets/pesanan.js": "992d4054cd2da322"
};
const LAIN = ['config.js', 'ikon/ikon-192.png', 'ikon/logo.svg', 'assets/panggilan.mp3', 'assets/huruf/dinish-600.woff2', 'assets/huruf/dinish-700.woff2'];
const sidik = async t => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t.replace(/\r/g, ''))))].map(x => x.toString(16).padStart(2, '0')).join('').slice(0, 16);
// Berkas yang isinya belum sesuai versi ini menggagalkan pemasangan; versi lama tetap dipakai dan browser mencoba lagi nanti.
async function pasang() {
  const c = await caches.open(SIMPANAN), ambil = b => fetch(new Request(b, { cache: 'reload' })).then(r => { if (!r.ok) throw new Error(b); return r; });
  await Promise.all([...LAIN.map(async b => c.put(new URL(b, self.location).href, await ambil(b))), ...Object.keys(SIDIK).map(async b => { const r = await ambil(b); if (await sidik(await r.clone().text()) !== SIDIK[b]) throw new Error(b + ' belum versi ' + VERSI); await c.put(new URL(b, self.location).href, r); })]);
  await self.skipWaiting();
}
self.addEventListener('install', e => e.waitUntil(pasang()));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith(AWALAN + ':') && n !== SIMPANAN).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url), dasar = new URL('./', self.location);
  if (e.request.method !== 'GET' || u.origin !== dasar.origin || !u.pathname.startsWith(dasar.pathname)) return;
  // Kunci simpanan tanpa ?s= dan ?k=, supaya kode pequrban tidak ikut tersimpan.
  const nama = u.pathname.slice(dasar.pathname.length) || 'index.html', kunci = new URL(nama, dasar).href, v = nama.startsWith('assets/') && u.searchParams.get('v');
  // Halaman versi lain mengambil berkasnya dari internet saja, tidak dicampur dengan simpanan ini.
  if (v && v !== VERSI) return;
  e.respondWith((async () => {
    const c = await caches.open(SIMPANAN);
    if (v) return (await c.match(kunci)) || fetch(e.request);
    const dariNet = fetch(e.request, { cache: 'no-cache' }), simpan = dariNet.then(r => r.ok && !(nama in SIDIK) ? c.put(kunci, r.clone()) : null).catch(() => {});
    try { e.waitUntil(simpan); } catch (x) {}
    // Halaman: utamakan versi terbaru; pakai simpanan bila internet mati atau lebih dari 4 detik.
    const lambat = new Promise(r => setTimeout(r, 4000)).then(() => c.match(kunci));
    try { return (await Promise.race([dariNet, lambat])) || await dariNet; } catch (x) { return (await c.match(kunci)) || Response.error(); }
  })());
});
