// Menyimpan tampilan aplikasi supaya cepat terbuka dan tetap muncul saat sinyal hilang.
// Data pesanan TIDAK disimpan: permintaan ke Apps Script selalu langsung ke internet.
// Satu simpanan = satu versi utuh. VERSI, SIDIK, dan ?v= di halaman ditulis oleh alat rakit.js, jangan diubah sendiri.
const VERSI = '79', AWALAN = 'qurban:' + new URL('./', self.location).pathname, SIMPANAN = AWALAN + ':' + VERSI;
const SIDIK = {
 "index.html": "13aba96d34a035fc",
 "panel.html": "38af4e58e30388e1",
 "pesanan.html": "a75226ff1666510e",
 "antrean.html": "f832e82ff84c7793",
 "relawan.html": "f4c04c83a60c21c6",
 "log.html": "e0ea0d2654e20208",
 "assets/iklan.js": "7d18318d91e374dd",
 "assets/log.js": "268954a0a2ee59fc",
 "daftar.html": "49d4df5eca1a6982",
 "panel.webmanifest": "7b5442feee24d065",
 "pesanan.webmanifest": "33aa4826878a7203",
 "assets/gaya.css": "7725feac6ef26d15",
 "assets/alat.js": "09d6f314c762102b",
 "assets/tema.js": "eae0d75cbf78b09e",
 "assets/form.js": "4dbc34946d8d16f6",
 "assets/foto.js": "b15f2fab0ef9935e",
 "assets/panel.js": "d737a720fa6223f9",
 "assets/sertifikat.js": "b1f08746dfbc7c82",
 "assets/cetak.js": "4d73557e756d97ba",
 "assets/kalung.js": "4a9e7356017998ac",
 "assets/ceklis.js": "61aca35f7aecd8b3",
 "assets/contoh.js": "f550cb24918486a2",
 "assets/persiapan.js": "7ac163adff951160",
 "assets/ekspor.js": "baf3ccf4b7aa10dd",
 "assets/tagihan.js": "31526b49f9f2a7cc",
 "assets/suratjalan.js": "9593a059ed4c0d97",
 "assets/cekkandang.js": "7127b962077af42b",
 "assets/carifitur.js": "576a6b189ee02c20",
 "assets/tentang.js": "115181d65f011707",
 "assets/kirim.js": "c621366fd48d3d35",
 "assets/hewan.js": "dfa013d431852633",
 "assets/pengadaan.js": "772e62f0d25e2bbf",
 "assets/qr.js": "547ecdf1697a8cdf",
 "assets/antre.js": "0df5febeff4887d4",
 "assets/suara.js": "b81ba9b178427658",
 "assets/suaranama.js": "e8c12262dfeca662",
 "assets/ujicoba.js": "f69db0074b579482",
 "assets/kandang.js": "3c09a38cae96003a",
 "assets/daging.js": "94b113a06a849fb9",
 "assets/timbang.js": "20580d991e0de4f2",
 "assets/pindai.js": "0157a01e0e74f815",
 "assets/jsqr.js": "70b3377e7ab18b9c",
 "assets/kupon.js": "0",
 "assets/tahap.js": "0",
 "assets/tim.js": "5f7dee18ff3252c7",
 "assets/kelompok.js": "b2cf701fca3778a3",
 "assets/rundown.js": "43d0c1e19bc05d06",
 "assets/kendali.js": "53b887394a67b0d4",
 "assets/perlengkapan.js": "9dc09d08a25affdc",
 "assets/analisa.js": "361119932e3ebc9f",
 "assets/notulen.js": "35e64fb25e82278a",
 "assets/informasi.js": "900bf2b4c2e98113",
 "assets/anggaran.js": "2d50faa2a43a80a4",
 "assets/tempel.js": "3f7586c8aad1d222",
 "assets/relawan.js": "1845b9e7ccbbb2c2",
 "assets/peran.js": "c995875fb7e7b6cc",
 "assets/pendaftar.js": "65921cc4fa7bdf19",
 "assets/daftar.js": "9950366125462526",
 "assets/antrean.js": "8d177a226fa620f9",
 "assets/pesanan.js": "2ae5c1f92655d5a0"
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
