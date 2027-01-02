// Mengunduh pesanan yang tampil di tab Pesanan sebagai berkas .xlsx, bisa dibuka di Excel dan Google Sheets.
// Berkasnya dibuat di perangkat ini tanpa layanan lain. Isinya memuat nomor HP dan alamat, jadi perannya dibatasi.
const PERAN_EKSPOR = ['superadmin', 'database'];
let pesananTampil = []; // diisi tab Pesanan setiap kali saringannya berubah

// Isi sel: teks, angka, atau tanggal. Nomor HP dan ID tetap teks supaya angka 0 di depannya tidak hilang.
const amanXml = s => String(s).replace(/[^\t\n\r\u0020-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/gu, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const hurufKolom = n => (n > 25 ? hurufKolom(Math.floor(n / 26) - 1) : '') + String.fromCharCode(65 + n % 26);
function selXlsx(v, jenis, r, k) {
  const a = 'r="' + hurufKolom(k) + r + '"';
  if (v === undefined || v === null || v === '') return '';
  if (jenis === 'waktu') { const t = +new Date(v); if (!isNaN(t)) return '<c ' + a + ' s="2"><v>' + ((t + 7 * 36e5) / 864e5 + 25569) + '</v></c>'; } // WIB
  if (jenis === 'rp' || jenis === 'angka') return '<c ' + a + ' s="' + (jenis === 'rp' ? 3 : 0) + '"><v>' + (Number(v) || 0) + '</v></c>';
  return '<c ' + a + ' s="4" t="inlineStr"><is><t xml:space="preserve">' + amanXml(v).slice(0, 32000) + '</t></is></c>';
}
// lembar = { nama, kolom: [[judul, lebar, jenis, ambil]], isi: [] }
function lembarXlsx(l) {
  const akhir = hurufKolom(l.kolom.length - 1) + (l.isi.length + 1);
  return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>' +
    l.kolom.map((k, i) => '<col min="' + (i + 1) + '" max="' + (i + 1) + '" width="' + k[1] + '" customWidth="1"/>').join('') + '</cols><sheetData><row r="1">' +
    l.kolom.map((k, i) => '<c r="' + hurufKolom(i) + '1" s="1" t="inlineStr"><is><t>' + amanXml(k[0]) + '</t></is></c>').join('') + '</row>' +
    l.isi.map((x, i) => '<row r="' + (i + 2) + '">' + l.kolom.map((k, j) => selXlsx(k[3](x), k[2], i + 2, j)).join('') + '</row>').join('') + '</sheetData><autoFilter ref="A1:' + akhir + '"/></worksheet>';
}
const TABEL_CRC = Array.from({ length: 256 }, (_, n) => { for (let i = 0; i < 8; i++) n = n & 1 ? n >>> 1 ^ 0xEDB88320 : n >>> 1; return n >>> 0; });
const crc32 = b => { let c = -1; for (const x of b) c = c >>> 8 ^ TABEL_CRC[(c ^ x) & 255]; return (c ^ -1) >>> 0; };
// ZIP tanpa pemampatan, cukup untuk ribuan baris.
function zipXlsx(berkas) {
  const potong = [], pusat = []; let pos = 0;
  const kepala = (pusatnya, n, d, c) => { const b = new DataView(new ArrayBuffer(pusatnya ? 46 : 30)); let o = 0; const u16 = (...l) => l.forEach(v => { b.setUint16(o, v, true); o += 2; }), u32 = (...l) => l.forEach(v => { b.setUint32(o, v, true); o += 4; });
    u32(pusatnya ? 0x02014b50 : 0x04034b50); if (pusatnya) u16(20); u16(20, 0x800, 0, 0, 0x21); u32(c, d.length, d.length); u16(n.length, 0); if (pusatnya) { u16(0, 0, 0); u32(0, pos); } return new Uint8Array(b.buffer); };
  for (const [nama, teks] of berkas) {
    const n = new TextEncoder().encode(nama), d = new TextEncoder().encode(teks), c = crc32(d);
    pusat.push(kepala(true, n, d, c), n); potong.push(kepala(false, n, d, c), n, d); pos += 30 + n.length + d.length;
  }
  const besar = pusat.reduce((j, x) => j + x.length, 0), e = new DataView(new ArrayBuffer(22));
  e.setUint32(0, 0x06054b50, true); e.setUint16(8, berkas.length, true); e.setUint16(10, berkas.length, true); e.setUint32(12, besar, true); e.setUint32(16, pos, true);
  return new Blob([...potong, ...pusat, e], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}
function buatXlsx(lembar) {
  const X = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>', P = 'http://schemas.openxmlformats.org/package/2006/', O = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships', M = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main', T = 'application/vnd.openxmlformats-officedocument.spreadsheetml.';
  const saringan = lembar.map((l, i) => '<definedName name="_xlnm._FilterDatabase" localSheetId="' + i + '" hidden="1">\'' + l.nama + '\'!$A$1:$' + hurufKolom(l.kolom.length - 1) + '$' + (l.isi.length + 1) + '</definedName>').join('');
  return zipXlsx([
    ['[Content_Types].xml', X + '<Types xmlns="' + P + 'content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="' + T + 'sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="' + T + 'styles+xml"/>' + lembar.map((l, i) => '<Override PartName="/xl/worksheets/sheet' + (i + 1) + '.xml" ContentType="' + T + 'worksheet+xml"/>').join('') + '</Types>'],
    ['_rels/.rels', X + '<Relationships xmlns="' + P + 'relationships"><Relationship Id="rId1" Type="' + O + '/officeDocument" Target="xl/workbook.xml"/></Relationships>'],
    ['xl/workbook.xml', X + '<workbook xmlns="' + M + '" xmlns:r="' + O + '"><sheets>' + lembar.map((l, i) => '<sheet name="' + l.nama + '" sheetId="' + (i + 1) + '" r:id="rId' + (i + 1) + '"/>').join('') + '</sheets><definedNames>' + saringan + '</definedNames></workbook>'],
    ['xl/_rels/workbook.xml.rels', X + '<Relationships xmlns="' + P + 'relationships">' + lembar.map((l, i) => '<Relationship Id="rId' + (i + 1) + '" Type="' + O + '/worksheet" Target="worksheets/sheet' + (i + 1) + '.xml"/>').join('') + '<Relationship Id="rId' + (lembar.length + 1) + '" Type="' + O + '/styles" Target="styles.xml"/></Relationships>'],
    // Gaya: 0 biasa, 1 judul kolom, 2 tanggal dan jam, 3 rupiah, 4 teks
    ['xl/styles.xml', X + '<styleSheet xmlns="' + M + '"><numFmts count="1"><numFmt numFmtId="164" formatCode="dd/mm/yyyy\\ hh:mm"/></numFmts><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF1B2282"/></patternFill></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="5"><xf/><xf fontId="1" fillId="2" applyFont="1" applyFill="1"/><xf numFmtId="164" applyNumberFormat="1"/><xf numFmtId="3" applyNumberFormat="1"/><xf numFmtId="49" applyNumberFormat="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>'],
    ...lembar.map((l, i) => ['xl/worksheets/sheet' + (i + 1) + '.xml', lembarXlsx(l)])
  ]);
}

function lembarPesanan(l) {
  const bayar = l.flatMap(p => p.pembayaran.map(b => ({ p, b }))), aktif = l.filter(p => p.status !== 'batal');
  const jenis = [...new Set(aktif.map(p => p.kelas))].map(kelas => { const x = aktif.filter(p => p.kelas === kelas), jml = f => x.reduce((t, p) => t + (f(p) || 0), 0); return { kelas, n: x.length, lunas: x.filter(p => p.status_bayar === 'LUNAS').length, tagihan: jml(p => p.tagihan), terbayar: jml(p => p.terbayar), sisa: jml(p => Math.max(0, p.sisa)) }; });
  const tujuan = p => p.pengelolaan === 'kirim' && p.kirim && p.kirim.tujuan || {}, kirim = f => p => p.pengelolaan === 'kirim' ? f(p) : '';
  return [
    { nama: 'Pesanan', isi: l, kolom: [['ID', 8, '', p => p.id], ['Waktu pesan', 17, 'waktu', p => p.waktu], ['Sales', 18, '', p => p.nama_sales], ['Sebutan', 9, '', p => p.sebutan], ['Nama pequrban', 32, '', p => p.nama_pequrban], ['Panggilan', 16, '', p => p.nama_pendek], ['Pemesan (bila bukan pequrban)', 30, '', sebutPemesan], ['No HP', 16, '', p => hpLokal(p.no_hp)], ['No HP notifikasi', 16, '', p => hpLokal(p.no_hp_notifikasi)],
      ['Jenis hewan', 18, '', p => p.kelas], ['Jumlah', 10, '', p => p.jumlah], ['Kelompok sapi', 14, '', p => p.grup], ['ID hewan', 10, '', p => p.id_hewan], ['Status', 11, '', p => p.status === 'batal' ? 'BATAL' : p.status_bayar], ['Harga', 14, 'rp', p => p.harga], ['Ongkir', 12, 'rp', p => p.ongkir], ['Tagihan', 14, 'rp', p => p.tagihan], ['Sudah diterima', 15, 'rp', p => p.terbayar], ['Menunggu dicek', 15, 'rp', p => p.menunggu], ['Sisa', 14, 'rp', p => p.sisa],
      ['Pengelolaan', 38, '', p => KELOLA[p.pengelolaan] || p.pengelolaan], ['Permintaan daging', 30, '', p => p.request_daging], ['Alamat singkat', 22, '', p => p.alamat_singkat], ['Alamat kirim', 40, '', kirim(p => p.alamat_kirim)], ['Link peta', 30, '', kirim(p => p.link_maps)], ['Waktu kirim', 12, '', kirim(p => p.tgl_kirim)], ['Penerima', 22, '', p => tujuan(p).nama], ['No HP penerima', 16, '', p => hpLokal(tujuan(p).no_hp)], ['Catatan', 36, '', p => p.catatan]] },
    { nama: 'Pembayaran', isi: bayar, kolom: [['ID pesanan', 11, '', x => x.p.id], ['Nama pequrban', 32, '', x => x.p.nama_pequrban], ['Sales', 18, '', x => x.p.nama_sales], ['Tanggal transfer', 17, 'waktu', x => x.b.tgl_transfer], ['Waktu unggah', 17, 'waktu', x => x.b.waktu_unggah], ['Bank', 14, '', x => x.b.bank], ['Nominal', 14, 'rp', x => x.b.nominal], ['Status', 22, '', x => CEK[x.b.status] || x.b.status], ['Alasan ditolak', 30, '', x => x.b.alasan_tolak]] },
    { nama: 'Ringkasan', isi: jenis, kolom: [['Jenis hewan (tanpa yang batal)', 30, '', x => x.kelas], ['Pesanan', 10, 'angka', x => x.n], ['Lunas', 10, 'angka', x => x.lunas], ['Tagihan', 16, 'rp', x => x.tagihan], ['Sudah diterima', 16, 'rp', x => x.terbayar], ['Sisa', 16, 'rp', x => x.sisa]] }
  ];
}
// Data dimuat ulang dulu supaya berkasnya tidak memakai data lama; saringan di tab Pesanan tetap berlaku.
async function unduhExcel() {
  await muat();
  const l = pesananTampil.slice().sort((a, b) => Number(a.id) - Number(b.id)); if (!l.length) throw new Error('Tidak ada pesanan untuk diunduh.');
  const nama = (modeUji ? 'UJICOBA ' : '') + 'Pesanan Qurban ' + saya.tahun + ' ' + new Date(Date.now() + 7 * 36e5).toISOString().slice(0, 16).replace('T', ' ').replace(':', '.') + '.xlsx';
  const url = URL.createObjectURL(buatXlsx(lembarPesanan(l))), a = h('a', { href: url, download: nama }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 60e3);
  pesan(l.length + ' pesanan diunduh. Berkasnya memuat ' + (l.some(p => p.hp_samar) ? 'nama' : 'nomor HP') + ' dan alamat, jadi jangan disebarkan.');
}
const tombolEkspor = () => punya(...PERAN_EKSPOR) && h('div.duaTombol', null, h('button.tbl.polos', { onclick: ev => sibuk(ev.currentTarget, 'Menyiapkan…', unduhExcel) }, 'Unduh Excel'));
