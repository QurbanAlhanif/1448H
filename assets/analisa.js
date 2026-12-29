// Analisa notulen rapat: memecah tempelan menjadi rapat dan poin, lalu mengenali jenis dan bidangnya. Berjalan di perangkat ini, tanpa mengirim isi notulen ke mana pun.
const JENIS_POIN = { masalah: 'Masalah', perbaikan: 'Perlu dilakukan', keputusan: 'Keputusan', baik: 'Sudah baik', catatan: 'Catatan' };
// [bidang, kata di judul bagian, kata di isi poin]
const BIDANG_RAPAT = [
  ['Pengadaan hewan', /pengadaan|pembelian h/, /vendor|survey|pengadaan|garut|lampung|supplier|pembelian hq|hewan datang|kedatangan/g],
  ['Kandang dan perawatan', /kandang|perawatan/, /kandang|pakan|\babk\b|hewan sakit|hq sakit/g],
  ['Penyembelihan dan pengolahan', /pengelolaan|sembelih|pengolahan|cincang|kulit/, /sembelih|juleha|kulit|cincang|penetelan|bilik|perubuh|jeroan|pengelolaan/g],
  ['Pengiriman hewan', /distribusi (hq|hewan)|pengiriman/, /dikirim|pengiriman|terkirim|kloter|armada|mobil|transportasi|gmaps|distribusi hq|sampai jam/g],
  ['Daging dan pembagian', /daging|pembagian|packing|pengemasan/, /packing|bungkus|plastik|pelastik|kresek|jatah|distribusi daging|paket daging|daging pesanan|kupon|daging/g],
  ['Perlengkapan', /perlengkapan|peralatan/, /peralatan|perlengkapan|\balat|terpal|tenda|sound|\btoa\b|pisau|\bht\b|p3k|mesin|speed cutter/g],
  ['Panitia dan relawan', /relawan|panitia|kepanitiaan|\bsdm\b/, /relawan|volunteer|sukarelawan|\bsdm\b|regenerasi|id card|nametag|anggota|koordinator|pelatihan|rundown|rapat koordinasi|kepanitiaan|panitia/g],
  ['Keamanan dan kebersihan', /keamanan|kebersihan/, /keamanan|kehilangan|pelaku|parkir|police line|kebersihan|\bbau\b|pembuangan|pelanggaran|terluka|kecelakaan/g],
  ['Penjualan dan pequrban', /sales|penjualan|pemasaran/, /sales|seles|customer|konsumen|penjualan|fliyer|flyer|broadcast|closing|deadline|pemesanan/g],
  ['Data dan dokumentasi', /data|dokumentasi|aplikasi/, /database|\bdata\b|aplikasi|dokumentasi|\bfoto|label|pendataan|\bweb\b/g],
  ['Keuangan', /keuangan|bendahara|anggaran|budget/, /budget|biaya|profit|benefit|\brp\b|anggaran|harga|keuntungan/g],
  ['Konsumsi', /konsumsi/, /konsumsi|makan siang|sarapan|snack/g]
], BIDANG_LAIN = 'Umum', DAFTAR_BIDANG = [...BIDANG_RAPAT.map(b => b[0]), BIDANG_LAIN];
const BLN = { jan: 1, feb: 2, mar: 3, apr: 4, mei: 5, may: 5, jun: 6, jul: 7, agu: 8, aug: 8, sep: 9, okt: 10, oct: 10, nov: 11, des: 12, dec: 12 };
// Singkatan yang lazim di chat, supaya pengenalan kata tidak meleset. Hanya untuk mencocokkan; tulisan aslinya tetap.
const PANJANG = { utk: 'untuk', dg: 'dengan', dgn: 'dengan', yg: 'yang', krn: 'karena', shg: 'sehingga', msh: 'masih', sdh: 'sudah', blm: 'belum', sblm: 'sebelum', hrs: 'harus', tdk: 'tidak', thn: 'tahun', byk: 'banyak', kpd: 'kepada', thd: 'terhadap', spt: 'seperti', org: 'orang', hny: 'hanya', dlm: 'dalam', lbh: 'lebih', brp: 'berapa', kekurangn: 'kekurangan' };
const luruskan = t => t.toLowerCase().replace(/[²*_~]/g, ' ').replace(/[a-z]+/g, k => PANJANG[k] || k).replace(/\s+/g, ' ');
const bersihBaris = t => t.replace(/[\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g, '').replace(/^\s*\[\d{1,2}[\/.]\d{1,2}[^\]]*\]\s*[^:]{1,60}:\s*/, '').replace(/\s*<Pesan ini diedit>/i, '').trim();
const polos = t => t.replace(/[*_]+/g, '').replace(/^[\s#》>]+/, '').replace(/\s+/g, ' ').trim();

/** Satu tempelan bisa berisi beberapa rapat. Tiap rapat: judul, tahun, tanggal, dan isinya. */
function pecahRapat(teks) {
  const blok = [[]], judul = b => /^[^\w-]*(musyawarah\s*#?\s*\d|(notulen(si)?\s+)?rapat\s+(koordinasi|kordinasi|evaluasi|panitia|perdana|akhir|ke))/i.test(b) && b.length < 90;
  String(teks).replace(/\r/g, '').split('\n').map(bersihBaris).forEach(b => { if (judul(b) && blok[blok.length - 1].filter(x => /^\W*(-|•|\d{1,2}[.)])/.test(x)).length > 2) blok.push([]); blok[blok.length - 1].push(b); });
  return blok.map(l => {
    const isi = l.join('\n').trim(), awal = l.filter(Boolean).slice(0, 14), i = awal.findIndex(judul), pertama = awal[Math.max(i, 0)] || '', lanjut = i >= 0 && awal[i + 1] && /^[\W_]*(koordinasi|kordinasi|evaluasi)/i.test(awal[i + 1]) ? ' ' + awal[i + 1] : '';
    const kepala = awal.join('\n'), m = /(\d{1,2})\s+([a-z]{3})[a-z]*\.?\s+(20\d\d)/i.exec(kepala) || null, n = /\b(\d{1,2})[\/-](\d{1,2})[\/-](20\d\d)\b/.exec(kepala), bln = m && BLN[m[2].toLowerCase()], dua = x => String(x).padStart(2, '0');
    const th = /\b(14[4-9]\d)\s*H?\b/i.exec(kepala); return { judul: polos(pertama + lanjut).slice(0, 100), tahun: th ? th[1] + 'H' : '', tanggal: bln ? m[3] + '-' + dua(bln) + '-' + dua(m[1]) : n ? n[3] + '-' + dua(n[2]) + '-' + dua(n[1]) : '', isi };
  }).filter(r => r.isi).map((r, i, l) => { if (!r.tahun) r.tahun = (l.find(x => x.tahun && x.tanggal && x.tanggal.slice(0, 4) === r.tanggal.slice(0, 4)) || l[i - 1] || r).tahun; return r; });
}
function jenisPoin(teks) {
  const t = luruskan(teks), perlu = /\b(perlu|perlunya|harus|harusnya|diharap\w*|harap|mohon|segera|siapkan|dipersiapkan|usul\w*|saran|sebaiknya|baiknya|alternatif|kedepannya|diusahakan|jangan|himbauan|bisa disediakan|dibutuhkan|membuat)\b/.test(t);
  if (/^\W*(aman|lancar|baik|ok)\W*$/.test(t) || /berjalan lancar|hampir complete|cukup bagus|sudah lebih baik|sangat membantu|improvement|sudah mulai rapi(?!.*(terlewat|tidak))/.test(t) && !/terlewat/.test(t)) return 'baik';
  if (/kendala|terkendala|masalahnya|terjadinya|kecelakaan|ketinggalan|terlewat|terlambat|\btelat\b|kekurangan|kehilangan|\brubuh\b|terluka|kurang (efektif|fokus|persiapan|optimal)|pic tidak hadir|tidak (efektif|tau|tahu|kebagian|ada di)|tidak ada, hanya|gagal|\brusak\b|hancur|berbau|\bbau\b|menghambat|terganggu|masih (banyak|ditemukan|minim|nampak|belum)|belum (terstruktur|menggunakan|optimal)|pesan \d+ dikirim \d+|baru (ter|di)kirim|\d hari terlambat|nearmis|komplain|keluhan|\bmati \d/.test(t) && !/(menghindari|mencegah|(supaya|agar|sehingga)\b[^.]{0,45}\btidak|semisal ada yang rusak)/.test(t)) return 'masalah';
  if (/disepakati|diputuskan|ditiadakan|\bakan (di|kita|tetap|melakukan)|\bdi hold\b|closing|maksimal|mulai (jam|pukul|sekitar)|dimulai/.test(t) && !/\bperlu\b/.test(t)) return 'keputusan';
  return perlu ? 'perbaikan' : 'catatan';
}
function bidangPoin(teks, bagian) {
  const t = luruskan(teks), b = luruskan(bagian || ''); let pilih = BIDANG_LAIN, nilai = 0;
  BIDANG_RAPAT.forEach(([nama, judul, isi]) => { const n = (judul.test(b) ? 1.5 : 0) + Math.min(3, new Set(t.match(isi) || []).size); if (n > nilai) { nilai = n; pilih = nama; } }); return pilih;
}
/** Poin dari isi satu rapat. Kepala surat, daftar hadir, susunan panitia, dan penutup dilewati. */
function uraiPoin(isi) {
  const l = [], semua = isi.split('\n').map(bersihBaris), kepalaNotulen = b => /notulen/i.test(b) && polos(b).length < 40 && !/tambahan/i.test(b), mulai = semua.findIndex(kepalaNotulen); let bagian = '', anak = '', lewati = false, tutup = false;
  semua.slice(mulai + 1).forEach(b => {
    if (!b) { return; } const p = polos(b); if (/^demikian(lah)? /i.test(p)) { tutup = true; return; } if (/notulen/i.test(p) && p.length < 40) { tutup = false; bagian = anak = ''; lewati = false; return; }
    if (tutup || !/[a-z]{3}/i.test(p) || /^(-\s*)?(waktu|jam|hari|tempat|lokasi|tanggal|absensi|daftar hadir|peserta|pimpinan rapat|notulis)\b[^:]{0,40}:/i.test(p) && !l.length || /^(musyawarah\s*#|rapat (koordinasi|evaluasi) )/i.test(p) || /^mohon kerja\s?samanya/i.test(p)) return;
    const butir = /^\W*?(?:[-•▪]|\d{1,2}\s?[.)])\s*/.test(b), tebal = /^(-\s*)?[*_]+[^*]+[*_]+\s*:?\s*$/.test(b);
    if (p.length < 75 && (/》》/.test(b) || tebal || (/:$/.test(p) && (!butir || /^-?\s*(catatan|review|kendala)/i.test(p))) || /^catatan( rapat| tambahan)?$/i.test(p))) {
      if (butir && !/》》/.test(b) && !tebal) { anak = p.replace(/^-\s*|:$/g, ''); return; } // judul kecil, berlaku sampai butir berikutnya
      anak = ''; bagian = p.replace(/^[-\d.)\s]+/, '').replace(/\s*:$/, ''); lewati = /susunan|kepanitiaan|alokasi|tujuan/i.test(bagian); return; }
    if (lewati) return; if (butir && !/^\d/.test(p)) anak = ''; const teks = p.replace(/^(?:[-•▪]|\d{1,2}\s?[.)])\s*/, '').trim(); if (!teks) return;
    if (!butir && l.length && l[l.length - 1].bagian === bagian && !/[.!?]$/.test(l[l.length - 1].isi) && /^[a-z]/.test(teks)) { l[l.length - 1].isi += ' ' + teks; return; }
    if (teks.split(' ').length < 2 && !/^(aman|lancar)\W*$/i.test(teks) || !butir && l.length === 0 && !bagian || /^koord\w* tim\b.*:/i.test(teks)) return;
    l.push({ bagian, anak, isi: teks.slice(0, 600), kendala: /kendala|masalah/i.test(anak) });
  });
  const ada = new Set(); return l.filter(x => { const k = luruskan(x.isi + (x.isi.length < 40 ? x.bagian : '')); return !ada.has(k) && ada.add(k); }).map(x => { const pj = /\bPIC\b\s*:?\s*(?:utk [^(]*)?\(?([A-Z][^(),;]{2,50})/.exec(x.isi); return { jenis: x.kendala && !/^perlu/i.test(x.isi) ? 'masalah' : jenisPoin(x.isi), bidang: bidangPoin(x.isi, x.anak || x.bagian), isi: x.isi.length < 12 && x.bagian ? x.bagian + ': ' + x.isi : x.isi, pj: pj ? pj[1].trim() : '' }; });
}
// Mencari poin yang isinya mirip di rapat lain, tanda masalah itu berulang.
const HENTI = new Set('untuk dengan yang karena sehingga masih sudah belum sebelum harus tidak tahun banyak kepada terhadap seperti orang hanya dalam lebih perlu adanya perlunya bisa akan agar saat atau dari pada juga telah oleh para semua tersebut lagi beberapa setelah ketika kembali terlalu daging hewan qurban pequrban kurban panitia depan proses kegiatan dilakukan menggunakan nantinya kedepannya supaya diharapkan sekitar jumlah'.split(' '));
const kataInti = t => new Set((luruskan(t).match(/[a-z]{4,}/g) || []).filter(k => !HENTI.has(k)).map(k => k.replace(/^(meng|mem|men|me|pen|pem|ber|ter|di|pe|ke)(?=[a-z]{4})/, '').replace(/(nya|kan|an)$/, '')).filter(k => k.length > 3 && !HENTI.has(k)));
function kelompokMirip(poin) {
  const l = poin.filter(p => p.jenis === 'masalah' || p.jenis === 'perbaikan').map(p => ({ p, k: kataInti(p.isi) })), induk = l.map((_, i) => i), akar = i => induk[i] === i ? i : (induk[i] = akar(induk[i])), jml = new Map();
  l.forEach(x => x.k.forEach(k => jml.set(k, (jml.get(k) || 0) + 1))); const bobot = k => Math.log(1 + l.length / jml.get(k));
  for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) {
    if (l[i].p.id_rapat === l[j].p.id_rapat || !l[i].k.size || !l[j].k.size) continue; let sama = 0, n = 0, a = 0, b = 0; l[i].k.forEach(k => { a += bobot(k); if (l[j].k.has(k)) { sama += bobot(k); n++; } }); l[j].k.forEach(k => { b += bobot(k); });
    if ((n >= 3 && sama / Math.min(a, b) >= .5) || (n === 2 && sama / Math.min(a, b) >= .7)) induk[akar(j)] = akar(i);
  }
  const g = new Map(); l.forEach((x, i) => { const r = akar(i); g.set(r, [...(g.get(r) || []), x.p]); }); return [...g.values()].filter(x => new Set(x.map(p => p.id_rapat)).size > 1).sort((a, b) => new Set(b.map(p => p.id_rapat)).size - new Set(a.map(p => p.id_rapat)).size || b.length - a.length);
}
/** Membaca jawaban AI: satu baris satu poin, "JENIS | bidang | isi | penanggung jawab". */
function uraiHasilAi(teks) {
  const J = { masalah: 'masalah', 'perlu dilakukan': 'perbaikan', perbaikan: 'perbaikan', keputusan: 'keputusan', 'sudah baik': 'baik', baik: 'baik', catatan: 'catatan' };
  return String(teks).split('\n').map(b => { const k = b.replace(/^[\s\-•*|\d.)]+/, '').replace(/\*/g, '').split('|').map(x => x.trim()), j = J[(k[0] || '').toLowerCase()]; if (!j || !k[2]) return null; const bid = DAFTAR_BIDANG.find(x => x.toLowerCase() === k[1].toLowerCase()); return { jenis: j, bidang: bid || bidangPoin(k[2], k[1]), isi: k[2].slice(0, 600), pj: /^-?$/.test(k[3] || '') ? '' : k[3].slice(0, 80) }; }).filter(Boolean);
}
