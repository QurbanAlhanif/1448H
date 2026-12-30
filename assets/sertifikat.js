// Menggambar sertifikat di HP: latar 1447H tanpa nama, tahun, tanggal, dan tanda tangan, lalu isinya ditulis dari data server.
const HURUF_SERTIFIKAT = 'https://fonts.googleapis.com/css2?family=Berkshire+Swash&family=Open+Sans:wght@400;700&display=swap';
let siapHuruf = null;
function hurufSertifikat(nama) {
  siapHuruf = siapHuruf || new Promise(r => document.head.append(h('link', { rel: 'stylesheet', href: HURUF_SERTIFIKAT, onload: r, onerror: () => { siapHuruf = null; r(); } })));
  // Tanpa huruf ini sertifikat tetap jadi, hanya memakai huruf bawaan HP.
  const muat = siapHuruf.then(() => Promise.all([document.fonts.load('80px "Berkshire Swash"', nama), document.fonts.load('33px "Open Sans"'), document.fonts.load('700 33px "Open Sans"')])).catch(() => {});
  return Promise.race([muat, new Promise(r => setTimeout(r, 8000))]);
}
function muatGambar(src) { return new Promise((ok, gagal) => { const g = new Image(); g.onload = () => ok(g); g.onerror = () => gagal(new Error('Gambar sertifikat tidak bisa dimuat. Periksa internet, lalu coba lagi.')); g.src = src; }); }
async function gambarSertifikat(d) {
  const nama = (d.sebutan + ' ' + d.nama).trim();
  const [latar, ttd] = await Promise.all([muatGambar('assets/sertifikat.jpg'), d.ttd ? muatGambar('data:' + d.ttd.mime + ';base64,' + d.ttd.base64) : null, hurufSertifikat(nama)]);
  const c = h('canvas', { width: latar.naturalWidth, height: latar.naturalHeight }), x = c.getContext('2d'); x.drawImage(latar, 0, 0); x.textAlign = 'center';
  // Teks yang terlalu panjang dikecilkan sampai muat.
  const tulis = (teks, y, ukuran, lebar, jenis, warna) => { let u = ukuran; do { x.font = jenis.replace('#', u + 'px'); u -= 2; } while (u > 20 && x.measureText(teks).width > lebar); x.fillStyle = warna; x.fillText(teks, 1000, y); };
  const biasa = '# "Open Sans", sans-serif', tebal = '700 ' + biasa, tinta = '#1f1503';
  tulis(nama, 604, 81, 1180, '# "Berkshire Swash", Georgia, serif', '#4a4a4a');
  tulis('Tebar Qurban Bersama Al Hanif Al Atsariyah ' + d.tahun, 790, 33, 1100, tebal, tinta);
  // Penanda abu-abu hanya muncul di contoh pada panel, tidak pernah di sertifikat pequrban.
  const kosong = '#8a8a8a', tanggal = d.tanggal || (d.contoh && '(Tanggal belum diisi)'), ketua = d.ketua || (d.contoh && '(Nama ketua belum diisi)');
  if (tanggal) tulis(tanggal, 1021, 31, 1000, biasa, d.tanggal ? tinta : kosong);
  tulis('Ketua Panitia', 1064, 31, 600, tebal, tinta);
  if (ttd) { const s = Math.min(420 / ttd.naturalWidth, 240 / ttd.naturalHeight), w = ttd.naturalWidth * s, t = ttd.naturalHeight * s;
    x.globalCompositeOperation = 'multiply'; x.drawImage(ttd, 985 - w / 2, 1180 - t / 2, w, t); x.globalCompositeOperation = 'source-over'; } // latar putih gambar tidak ikut menutupi
  if (!ttd && d.contoh) { x.save(); x.strokeStyle = kosong; x.lineWidth = 3; x.setLineDash([14, 10]); x.strokeRect(790, 1084, 420, 170); x.restore(); tulis('Tanda tangan dan stempel', 1179, 28, 400, biasa, kosong); }
  if (ketua) tulis(ketua, 1300, 35, 640, tebal, d.ketua ? '#000' : kosong);
  if (modeUji && !d.contoh) { x.save(); x.translate(c.width / 2, c.height / 2); x.rotate(-.4); x.font = '700 260px "Open Sans", sans-serif'; x.fillStyle = '#c0392b55'; x.fillText('UJICOBA', 0, 90); x.restore(); }
  return c;
}
const namaSertifikat = d => (modeUji ? 'UJICOBA ' : '') + 'ID ' + d.id + ' ' + d.nama.replace(/[\\/:*?"<>|]+/g, '').trim() + ' - Qurban Bersama Alhanif ' + d.tahun;
// PDF satu halaman A4 mendatar yang berisi gambar sertifikat.
async function pdfDariJpg(jpg, w, t) {
  const b = new Uint8Array(await jpg.arrayBuffer()), e = new TextEncoder(), bagian = [], letak = []; let n = 0;
  const tambah = s => { const u = typeof s === 'string' ? e.encode(s) : s; bagian.push(u); n += u.length; }, L = 842, T = Math.round(L * t / w * 100) / 100, isi = 'q ' + L + ' 0 0 ' + T + ' 0 0 cm /G Do Q';
  const objek = (no, ...s) => { letak[no] = n; tambah(no + ' 0 obj\n'); s.forEach(tambah); tambah('\nendobj\n'); };
  tambah('%PDF-1.4\n'); objek(1, '<</Type/Catalog/Pages 2 0 R>>'); objek(2, '<</Type/Pages/Kids[3 0 R]/Count 1>>');
  objek(3, '<</Type/Page/Parent 2 0 R/MediaBox[0 0 ' + L + ' ' + T + ']/Resources<</XObject<</G 4 0 R>>>>/Contents 5 0 R>>');
  objek(4, '<</Type/XObject/Subtype/Image/Width ' + w + '/Height ' + t + '/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ' + b.length + '>>\nstream\n', b, '\nendstream');
  objek(5, '<</Length ' + isi.length + '>>\nstream\n' + isi + '\nendstream'); const awal = n;
  tambah('xref\n0 6\n0000000000 65535 f \n' + letak.slice(1).map(x => String(x).padStart(10, '0') + ' 00000 n \n').join('') + 'trailer\n<</Size 6/Root 1 0 R>>\nstartxref\n' + awal + '\n%%EOF');
  return new Blob(bagian, { type: 'application/pdf' });
}
