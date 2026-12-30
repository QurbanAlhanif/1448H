// Menyimpan tampilan aplikasi supaya cepat terbuka dan tetap muncul saat sinyal hilang.
// Data pesanan TIDAK disimpan: permintaan ke Apps Script selalu langsung ke internet.
// Satu simpanan = satu versi utuh. VERSI, SIDIK, dan ?v= di halaman ditulis oleh alat rakit.js, jangan diubah sendiri.
const VERSI = '47', AWALAN = 'qurban:' + new URL('./', self.location).pathname, SIMPANAN = AWALAN + ':' + VERSI;
const SIDIK = {
 "index.html": "0c46ef13962e5ee8",
 "panel.html": "6e73a0adda57049f",
 "pesanan.html": "985432629b5bbf9c",
 "antrean.html": "cda35948cb4c2776",
 "relawan.html": "a13142486d9f6be1",
 "daftar.html": "26b632a239793670",
 "panel.webmanifest": "7b5442feee24d065",
 "pesanan.webmanifest": "33aa4826878a7203",
 "assets/gaya.css": "3c5e0fefb4b22df6",
 "assets/alat.js": "d9e5c03b8b752056",
 "assets/tema.js": "5124d345378946b3",
 "assets/form.js": "cec766362e1fb35a",
 "assets/foto.js": "28cdeaffe63757d6",
 "assets/panel.js": "22a99c52ecaf0e1c",
 "assets/sertifikat.js": "6177dc82193ac6b9",
 "assets/cetak.js": "535afa49587fb368",
 "assets/kalung.js": "aea2ed886e6886d5",
 "assets/ceklis.js": "7dc1cf1ea34971dd",
 "assets/contoh.js": "56e77cc71787cd0e",
 "assets/persiapan.js": "0b86a4b8e01bbbb4",
 "assets/tagihan.js": "1d6073a3e058545d",
 "assets/suratjalan.js": "1542122fb2f78164",
 "assets/cekkandang.js": "7127b962077af42b",
 "assets/kirim.js": "99951d1af2e39aff",
 "assets/hewan.js": "dfa013d431852633",
 "assets/pengadaan.js": "772e62f0d25e2bbf",
 "assets/qr.js": "547ecdf1697a8cdf",
 "assets/antre.js": "202632f41b2eddaf",
 "assets/suara.js": "14f6b5d5040fc752",
 "assets/ujicoba.js": "2b170cac820ac4ac",
 "assets/kandang.js": "769e2f27d1a24630",
 "assets/daging.js": "291942a742a5d27f",
 "assets/pindai.js": "936fd9b017f9302e",
 "assets/jsqr.js": "70b3377e7ab18b9c",
 "assets/tim.js": "c3048a0451aa8508",
 "assets/kelompok.js": "b2cf701fca3778a3",
 "assets/rundown.js": "43d0c1e19bc05d06",
 "assets/kendali.js": "a0339ef37778165c",
 "assets/perlengkapan.js": "9dc09d08a25affdc",
 "assets/analisa.js": "361119932e3ebc9f",
 "assets/notulen.js": "35e64fb25e82278a",
 "assets/informasi.js": "5b1de7ada35a403c",
 "assets/anggaran.js": "373f5da01aaff461",
 "assets/tempel.js": "b391797bfae367a6",
 "assets/relawan.js": "1845b9e7ccbbb2c2",
 "assets/peran.js": "d081d51919aeba4c",
 "assets/pendaftar.js": "65921cc4fa7bdf19",
 "assets/daftar.js": "9950366125462526",
 "assets/antrean.js": "dae9f404e6f06c5d",
 "assets/pesanan.js": "d5c79d796262c7ea"
};
const LAIN = ['config.js', 'ikon/ikon-192.png', 'ikon/logo.svg'];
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
  // Kunci simpanan tanpa ?s= dan ?k=, supaya kode pekurban tidak ikut tersimpan.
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
