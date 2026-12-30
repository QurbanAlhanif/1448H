// Menyimpan tampilan aplikasi supaya cepat terbuka dan tetap muncul saat sinyal hilang.
// Data pesanan TIDAK disimpan: permintaan ke Apps Script selalu langsung ke internet.
// Satu simpanan = satu versi utuh. VERSI, SIDIK, dan ?v= di halaman ditulis oleh alat rakit.js, jangan diubah sendiri.
const VERSI = '35', AWALAN = 'qurban:' + new URL('./', self.location).pathname, SIMPANAN = AWALAN + ':' + VERSI;
const SIDIK = {
 "index.html": "eed145f7c9bde550",
 "panel.html": "5ac63aaca75b4f3d",
 "pesanan.html": "07a6e494134dc338",
 "antrean.html": "e5e27bcbee0ca2df",
 "relawan.html": "e70aa249e01f9b94",
 "daftar.html": "911499f05847860e",
 "panel.webmanifest": "7b5442feee24d065",
 "pesanan.webmanifest": "33aa4826878a7203",
 "assets/gaya.css": "f039817a538caaac",
 "assets/alat.js": "19871e1bb0610dbd",
 "assets/tema.js": "5124d345378946b3",
 "assets/form.js": "343556073dda6cbb",
 "assets/foto.js": "8b731bd9a38e5413",
 "assets/panel.js": "ff5a4d74bc1d9e1e",
 "assets/sertifikat.js": "6051d3782eb48765",
 "assets/cetak.js": "535afa49587fb368",
 "assets/kalung.js": "aea2ed886e6886d5",
 "assets/ceklis.js": "2f820bf0b4ef025b",
 "assets/contoh.js": "56e77cc71787cd0e",
 "assets/persiapan.js": "0b86a4b8e01bbbb4",
 "assets/kirim.js": "ac3220d8982f99a9",
 "assets/hewan.js": "46f675537677f76a",
 "assets/pengadaan.js": "661b97d8c0966986",
 "assets/qr.js": "547ecdf1697a8cdf",
 "assets/antre.js": "66c20993e67d28cf",
 "assets/suara.js": "bbe691c330380716",
 "assets/daging.js": "291942a742a5d27f",
 "assets/pindai.js": "b3f3f0363c31eb23",
 "assets/jsqr.js": "70b3377e7ab18b9c",
 "assets/tim.js": "c3048a0451aa8508",
 "assets/kelompok.js": "b2cf701fca3778a3",
 "assets/rundown.js": "43d0c1e19bc05d06",
 "assets/kendali.js": "b8d36807b8cbba7a",
 "assets/perlengkapan.js": "9dc09d08a25affdc",
 "assets/analisa.js": "361119932e3ebc9f",
 "assets/notulen.js": "35e64fb25e82278a",
 "assets/informasi.js": "8296448b0a52d274",
 "assets/anggaran.js": "373f5da01aaff461",
 "assets/tempel.js": "0dfbb3b01deb9429",
 "assets/relawan.js": "1845b9e7ccbbb2c2",
 "assets/peran.js": "19478cc9d6d79cf5",
 "assets/pendaftar.js": "4360e04ae5e66211",
 "assets/daftar.js": "2f830ff468ab534d",
 "assets/antrean.js": "dae9f404e6f06c5d",
 "assets/pesanan.js": "ca25a40926c47487"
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
