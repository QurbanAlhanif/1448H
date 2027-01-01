// Pesanan dari teks WhatsApp: teks dibaca di HP ini, lalu mengisi form pesanan biasa. Tidak ada yang tersimpan sebelum tombol Simpan ditekan.
// Urutan penting: label yang lebih khusus ditulis lebih dulu.
const LABEL_TEMPEL = [
  ['lewat', /^(nomor id|no\.? ?id|id|id pesanan|tgl\.? pesan(an)?|tanggal( pesan(an)?)?|tgl|harga|total|bayar|pembayaran|bukti( transfer| pesan.*)?|cek online|radius|link|kode pesan|waktu)$/],
  ['no_hp_notifikasi', /^(no\.?|nomor)? ?(hp|wa|whatsapp)? ?(notif|notifikasi|kabar)( wa| whatsapp)?$/],
  ['tujuan_hp', /^((no\.?|nomor) ?)?(hp|wa|whatsapp|telp\.?|telepon|kontak)( ?\/ ?(hp|wa))? (si )?penerima$/], ['tujuan_nama', /^(nama )?(si )?penerima( di lokasi| hewan)?$/],
  ['no_hp', /^((no\.?|nomor) ?)?(hp|h\.p|wa|w\.a|whatsapp|telp\.?|tlp\.?|telepon|telpon|handphone|kontak|hp ?\/ ?wa|wa ?\/ ?hp|(hp|wa|telepon) (aktif|pe[kq]ur?ban|pemesan))$/],
  ['nama_pendek', /^(nama )?(panggilan|pendek|sapaan)$/], ['sebutan', /^sebutan$/],
  ['nama_pequrban', /^(nama( lengkap)?( (pe[kq]ur?ban|pemesan|(shohibul|sohibul|shahibul) [qk]urban|peserta))?|pe[kq]ur?ban|pemesan|atas nama|a\.?\/?n\.?|(shohibul|sohibul|shahibul) [qk]urban)$/],
  ['link_maps', /^((link|titik) )?((google )?maps?|gmaps|lokasi|share ?lo[ck]|peta)$/],
  ['tgl_kirim', /^(waktu|tgl\.?|tanggal|hari|jadwal) (kirim|pengiriman|antar)$/],
  ['alamat_kirim', /^(alamat (kirim|pengiriman|antar|tujuan)|(di)?kirim ke|(di)?antar ke|tujuan( kirim)?|lokasi (kirim|pengiriman))$/],
  ['alamat_singkat', /^(alamat( singkat| rumah| lengkap)?|domisili|tempat tinggal)$/],
  ['kelas', /^(jenis( hq| hewan( [qk]urban)?| [qk]urban)?|hewan( [qk]urban)?|hq|tipe( hewan)?|pesan(an)?|order)$/], ['jumlah', /^(jumlah( hewan)?|qty|banyaknya)$/],
  ['pengelolaan', /^(status|pengelolaan|kelola|dikelola|penyembelihan|(di)?sembelih)$/],
  ['request_daging', /^((request|req\.?|permintaan|minta|bagian|jatah)( bagian)? daging|request|req|daging)$/],
  ['ongkir', /^(ongkir|ongkos( kirim)?|biaya kirim)$/], ['grup', /^((di)?gabung( dengan)?|grup|kelompok)$/], ['catatan', /^(catatan|keterangan( lain)?|ket\.?|note|nb)$/], ['sales', /^sales$/]];
const NAMA_ISIAN = { sebutan: 'Sebutan', nama_pequrban: 'Nama lengkap', nama_pendek: 'Nama panggilan', no_hp: 'WhatsApp', no_hp_notifikasi: 'WhatsApp notifikasi', alamat_singkat: 'Alamat singkat', kelas: 'Jenis hewan', jumlah: 'Jumlah', pengelolaan: 'Pengelolaan',
  alamat_kirim: 'Alamat kirim', tujuan_nama: 'Penerima di lokasi', tujuan_hp: 'HP penerima', link_maps: 'Link Google Maps', tgl_kirim: 'Waktu kirim', request_daging: 'Permintaan daging', ongkir: 'Ongkir', grup: 'Digabung dengan', catatan: 'Keterangan lain', sales: 'Atas nama sales' };
const PANJANG_ISIAN = { nama_pequrban: 120, nama_pendek: 40, tujuan_nama: 80, alamat_singkat: 120, alamat_kirim: 400, request_daging: 200, grup: 80, catatan: 500, link_maps: 500 };
const LINK_FORM = /\(?https?:\/\/docs\.google\.com\/forms\/\S*/g; // Google Form tahun lalu sudah tidak dipakai, linknya dilewati
const kenaliLabel = s => (LABEL_TEMPEL.find(([, r]) => r.test(s.toLowerCase().replace(/\s+/g, ' ').trim())) || [])[0];
function cariNomor(s) {
  const l = []; for (const m of String(s).matchAll(/(?<![\d/=])(?:(?:https?:\/\/)?wa\.me\/)?((?:\+?62|0)?[\s().-]{0,2}8\d(?:[\s.-]?\d){6,11})(?!\d)/g)) { let n = m[1].replace(/\D/g, ''); n = n.startsWith('62') ? n : '62' + n.replace(/^0/, ''); if (/^628\d{7,12}$/.test(n) && !l.includes(n)) l.push(n); } return l;
}
function cariKelas(s, kelas) { // semua jenis yang disebut; "domba tipe B" sama dengan "Domba B"
  let t = ' ' + s.toLowerCase().replace(/[^a-z0-9]+/g, ' ') + ' '; const ada = [];
  [...kelas].sort((a, b) => b.kelas.length - a.kelas.length).forEach(k => { const r = new RegExp(' ' + k.kelas.toLowerCase().split(/\s+/).join('(?: ?(?:tipe|type|kelas|jenis))? ?') + '(?= )', 'g'); if (r.test(t)) { ada.push(k); t = t.replace(r, ' '); } });
  return ada;
}
function cariKelola(s) {
  const t = s.toLowerCase().replace(/(tidak|tdk|jangan|gak|ga|nggak|bukan)\s+(usah\s+|perlu\s+|mau\s+)?(di)?(kirim|antar|ambil|jemput)\w*/g, ' ');
  if (/(ambil|jemput)\s+(sendiri|(di|ke)\s+kandang)/.test(t) && !/daging/.test(t)) return 'ambil';
  if (/(di)?kirim\s+(hidup|ke)|(minta|mohon|mau|tolong)\s+(di)?(kirim|antar)|di(kirim|antar)\b|antar\s+ke/.test(t) && !/daging|dikirim\s+(bukti|rekening|foto)/.test(t)) return 'kirim';
  if (/(sembelih|potong)\s+sendiri/.test(t)) return 'sendiri';
  return /(sembelih|potong|kelola)\w*\s+(oleh\s+|di\s+|ke\s+)?(panitia|al[\s-]?hanif|yayasan)|(titip|dititip)\w*\s+(sembelih|potong)|^\s*(oleh\s+)?(panitia|al[\s-]?hanif)\s*$/.test(t) ? 'panitia' : '';
}
/** Memisahkan tempelan yang berisi beberapa pesanan. Pesanan yang sama dan dikirim ulang hanya diambil yang terakhir. */
function pisahTempel(teks) {
  const blok = [[]]; let nama = false, batas = -1;
  String(teks).replace(/\r/g, '').split('\n').forEach(b => {
    const kini = blok[blok.length - 1], t = b.replace(/[*_~`]/g, '').replace(/^\s*\[[^\]]{5,40}\][^:]{1,60}:/, '').replace(/^[^\p{L}\p{N}]+/u, ''), m = /^([^:=]{2,28}?)\s*[:=]/.exec(t);
    if (nama && (!b.trim() || /^\s*\[[^\]]{5,40}\]/.test(b) || /pesanan baru|bukti pesan|pemesanan hewan/i.test(b)) && (batas < 0 || /^\s*\[|pesanan baru|bukti pesan|pemesanan hewan/i.test(b) && !kini.slice(batas).some(x => /^\s*\[|pesanan baru|bukti pesan|pemesanan hewan/i.test(x)))) batas = kini.length;
    if (m && kenaliLabel(m[1]) === 'nama_pequrban') { if (nama) { blok.push(batas >= 0 ? kini.splice(batas) : []); batas = -1; } nama = true; }
    blok[blok.length - 1].push(b);
  });
  const peta = new Map(); blok.map(x => x.join('\n').trim()).filter(Boolean).forEach((x, i) => { const d = uraiTempel(x, { kelas: [], sales: [], nomorSales: [], pesanan: [] }).isi, k = d.no_hp ? d.no_hp + (d.nama_pequrban || '').toLowerCase() : 'b' + i; peta.delete(k); peta.set(k, x); });
  return [...peta.values()];
}
/** Mengurai teks menjadi isian form. info: {kelas, sales: [[username, nama]], nomorSales: [], pesanan: []}. Yang tidak yakin dikosongkan dan diberi catatan, bukan ditebak diam-diam. */
function uraiTempel(teks, info) {
  const isi = {}, catatan = [], sisa = [], pengirim = [];
  const mentah = String(teks).replace(LINK_FORM, ' ').replace(/[\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufeff]/g, '').replace(/\u00a0/g, ' ').replace(/\r/g, '');
  const maps = /(?:https?:\/\/)?(?:maps\.app\.goo\.gl|goo\.gl\/maps|maps\.google\.[a-z.]+|(?:www\.)?google\.[a-z.]+\/maps)[^\s*|]*/i.exec(mentah);
  const isiKolom = (k, n) => { n = n.trim(); if (!n || /^[-–.]+$/.test(n)) return; if (isi[k] === undefined) isi[k] = n; else if (isi[k].toLowerCase() !== n.toLowerCase()) { const c = NAMA_ISIAN[k] + ' ada lebih dari satu di teks. Yang dipakai: "' + isi[k] + '".'; if (!catatan.includes(c)) catatan.push(c); } };
  let lewati = false, tunggu = '', akhir = '';
  const potong = [];
  mentah.split('\n').forEach(b => {
    const m = /^\s*\[[^\]]{5,40}\]\s*([^:]{1,60}):\s*/.exec(b) || /^\s*\d{1,2}[/.]\d{1,2}[/.]\d{2,4},?\s+\d{1,2}[.:]\d{2}\s*-\s*([^:]{1,60}):\s*/.exec(b); if (m) { pengirim.push(m[1]); b = b.slice(m[0].length); potong.push(['baru']); }
    b = b.replace(/[*`~]/g, '').replace(/(^|\s)_+|_+(?=\s|$)/g, '$1');
    b.split(/\s\|\s|[,;]\s*(?=[^,;:=]{2,28}[:=])/).forEach((x, i, a) => { // "Nama: A, HP: B" dipisah hanya bila yang berikutnya memang label
      const l = /^([^:=]{2,28})[:=]/.exec(x.trim()); if (i && !(l && kenaliLabel(l[1])) && potong.length && !/\s\|\s/.test(b)) potong[potong.length - 1][1] += ', ' + x.trim(); else potong.push(['baris', x]);
    });
  });
  potong.forEach(([jenis, x]) => {
    if (jenis === 'baru') { lewati = false; tunggu = akhir = ''; return; }
    x = x.replace(/^[^\p{L}\p{N}+(]+/u, '').replace(/^\d{1,2}[.)]\s+/, '').replace(/[^\p{L}\p{N})+.!?:=]+$/u, '').trim(); if (!x) return;
    if (/^(informasi penting|pembayaran ditransfer|tips|jika ada kesalahan|terima ?kasih)/i.test(x)) { lewati = true; tunggu = ''; return; }
    if (/^(klik di sini|pesanan baru|bukti pesan|pemesanan hewan)/i.test(x)) return;
    const m = /^([^:=]{1,28}?)\s*[:=]\s*(.*)$/s.exec(x), k = m && !/^https?$/i.test(m[1]) && kenaliLabel(m[1]);
    if (k === 'sales') { lewati = false; tunggu = 'sales'; if (m[2]) { isi.sales = isi.sales || m[2]; tunggu = ''; lewati = true; } return; }
    if (tunggu === 'sales') { isi.sales = isi.sales || x; tunggu = ''; lewati = true; return; }
    if (k) { lewati = false; akhir = k; tunggu = m[2] ? '' : k; if (k !== 'lewat' && m[2]) isiKolom(k, m[2]); if (k === 'lewat') tunggu = ''; return; }
    if (lewati) return;
    if (tunggu) { akhir = tunggu; isiKolom(tunggu, x); tunggu = ''; return; }
    const p = /^(nama|alamat|hp|no\.? ?hp|wa|no\.? ?wa|a\.?n\.?)\s+(?!saya\b)(.+)$/i.exec(x); if (p) { akhir = kenaliLabel(p[1]); return isiKolom(akhir, p[2]); }
    if (/^alamat/.test(akhir) && isi[akhir] && /^(rt|rw|kel|kec|desa|kota|kab|blok|no|komp|perum|kp|jl|jln|jalan|gg|samping|depan|dekat|belakang|cluster)\b/i.test(x)) { isi[akhir] += ', ' + x; return; }
    akhir = ''; sisa.push(x);
  });
  const th = /\b(14\d\d) ?H\b/i.exec(mentah); if (th && info.tahun && !String(info.tahun).includes(th[1])) catatan.push('Teks ini dari qurban ' + th[1] + 'H. Harga dan pilihan daging mengikuti tahun ini.');
  // Kalimat bebas: hanya mengambil yang jelas, bagian yang belum terpakai ditampilkan ke petugas.
  const pakai = new Set(), bebas = sisa.join('\n'), jenis = cariKelas(isi.kelas || bebas, info.kelas);
  sisa.forEach((x, i) => {
    let a = /(?:atas nama|a\/n|\ba\.n\.?|\ban\.)\s*:?\s+([^,\n(]+?)(?=\s+(?:hp|wa|no|nomor|alamat|domba|sapi|kambing|dikirim|minta)\b|[,.(]|$)/i.exec(x); if (a) { if (!isi.nama_pequrban) isi.nama_pequrban = a[1].trim(); pakai.add(i); }
    a = /\balamat\s*:?\s+(.+?)(?=\s+(?:hp|wa|domba|sapi|kambing|minta|dikirim|disembelih)\b|,\s*(?:hp|wa|no|domba|sapi|kambing|minta|dikirim|disembelih|di\s?sembelih|di\s?kirim)|$)/i.exec(x); if (a) { if (!isi.alamat_singkat) isi.alamat_singkat = a[1].trim(); pakai.add(i); }
    a = /(?:di)?(?:kirim|antar)\s+ke\s*:?\s+([^,\n]+)/i.exec(x); if (a && !/daging/i.test(x)) { if (!isi.alamat_kirim) isi.alamat_kirim = a[1].trim(); pakai.add(i); }
    if (cariKelas(x, info.kelas).length) pakai.add(i);
    const n = cariNomor(x).filter(y => !info.nomorSales.includes(y)); if (n.length) { if (!isi.no_hp) isi.no_hp = n[0]; pakai.add(i); }
    const kel = cariKelola(x); if (kel) { if (!isi.pengelolaan) isi.pengelolaan = x; pakai.add(i); }
    a = /(\d+\s*kg\s+daging[^,\n]*|\d+\s+(?:paha|bungkus|kupon)[^,\n]*|(?:daging(?:nya)?\s+)?di\s?sedekahkan[^,\n]*)/i.exec(x); if (a) { if (!isi.request_daging) isi.request_daging = a[1].trim(); pakai.add(i); }
    if (maps && x.includes(maps[0].slice(0, 25))) pakai.add(i);
  });
  // Rapikan tiap isian
  if (maps) isi.link_maps = maps[0]; else if (isi.link_maps) { if (!isi.alamat_kirim) isi.alamat_kirim = isi.link_maps; delete isi.link_maps; }
  if (!isi.nama_pequrban) { // daftar tanpa label: baris pertama yang tampak seperti nama
    const i = sisa.findIndex((x, n) => !pakai.has(n) && /^[\p{L}.'’ ]{3,60}$/u.test(x) && x.split(/\s+/).length <= 7 && !/\b(assalam\w*|wa ?alaikum\w*|salam|bismillah|mau|ingin|pesan|pesanan|mohon|halo|hai|izin|afwan|qurban|kurban|hewan|berikut|data|baarok\w*|barok\w*|jaz\w*|syukron|admin|ustadz|minta|tolong|bisa|untuk|saya|kirim|daging|ya|ok|oke|siap)\b/i.test(x));
    if (i >= 0 && (sisa.length - pakai.size <= 4)) { isi.nama_pequrban = sisa[i]; pakai.add(i); catatan.push('Nama diambil dari baris "' + sisa[i] + '" karena tidak ada tulisan "Nama". Periksa lagi.'); }
  }
  if (isi.nama_pequrban) { const m = /^(bapak|bpk|bp|pak|ibu|bu|sdri|saudari|sdr|saudara)(?!\s*\/)[.\s]+(.+)$/i.exec(isi.nama_pequrban); if (m) { isi.nama_pequrban = m[2].trim(); isi.sebutan = isi.sebutan || m[1]; } }
  if (isi.sebutan) { const s = isi.sebutan.toLowerCase().replace(/\W/g, ''), n = { bapak: 'Bpk', bpk: 'Bpk', bp: 'Bpk', pak: 'Bpk', ibu: 'Ibu', bu: 'Ibu', sdr: 'Sdr', saudara: 'Sdr', sdri: 'Sdri', saudari: 'Sdri' }[s]; if (n) isi.sebutan = n; else delete isi.sebutan; }
  ['no_hp', 'no_hp_notifikasi', 'tujuan_hp'].forEach(k => { if (!isi[k]) return; const n = cariNomor(isi[k]); if (n.length > 1) catatan.push(NAMA_ISIAN[k] + ' berisi dua nomor. Yang dipakai ' + n[0] + ', yang lain ' + n.slice(1).join(', ') + '.'); if (n[0]) isi[k] = n[0]; else { catatan.push(NAMA_ISIAN[k] + ' "' + isi[k] + '" tidak terbaca sebagai nomor HP.'); delete isi[k]; } });
  if (!isi.no_hp) { const n = [...new Set(pengirim.flatMap(cariNomor))].filter(x => !info.nomorSales.includes(x)); if (n.length === 1) { isi.no_hp = n[0]; catatan.push('WhatsApp diambil dari nomor pengirim pesan. Periksa lagi.'); } }
  const teksJenis = isi.kelas || ''; delete isi.kelas;
  if (jenis.length === 1) {
    const k = jenis[0]; if (!k.aktif || k.sisa_slot < 1) catatan.push(k.kelas + ' sudah habis atau tidak dibuka. Pilih jenis lain.'); else isi.kelas = k.kelas;
  } else if (jenis.length) catatan.push('Teks menyebut beberapa jenis: ' + jenis.map(k => k.kelas).join(', ') + '. Pilih salah satu; satu pesanan untuk satu hewan.');
  else if (teksJenis || /\b(sapi|domba|kambing)\b/i.test(bebas)) catatan.push('Jenis hewan' + (teksJenis ? ' "' + teksJenis + '"' : '') + ' tidak cocok dengan daftar. Pilih sendiri.');
  const jml = ((isi.jumlah || '') + ' ' + teksJenis + ' ' + bebas).toLowerCase(), k = info.kelas.find(x => x.kelas === isi.kelas), banyak = /(?:^|[^\d/])([2-9]|\d{2,3})\s*ekor/.exec(jml) || /^\s*([2-9]|\d{2,3})\s*(?:$|\s)/.exec(isi.jumlah || ''), bagi = /([2-6])\s*\/\s*7|([2-6])\s*(?:slot|bagian)/.exec(jml); delete isi.jumlah;
  if (banyak || bagi) catatan.push('Teks menyebut ' + (banyak || bagi)[0].trim().replace(/^[^\d]+/, '') + (banyak && !/ekor/.test(banyak[0]) ? ' hewan' : '') + '. Satu pesanan hanya untuk satu ekor atau satu bagian, sisanya buat pesanan lagi.');
  if (k && k.slot_per_ekor > 1) {
    if (/\d\s*\/\s*7|patungan|sepertujuh|slot|bagian(?! daging)/.test(jml)) isi.jumlah = 'slot'; else if (/utuh|\b(1|satu)\s*ekor|seekor/.test(jml)) isi.jumlah = 'utuh'; else { isi.jumlah = 'slot'; catatan.push('Jumlah tidak disebut, sementara diisi patungan 1/7. Ganti bila maksudnya 1 ekor utuh.'); }
    if (isi.jumlah === 'utuh' && k.sisa_ekor < 1) { isi.jumlah = 'slot'; catatan.push(k.kelas + ' utuh sudah habis.'); }
  }
  const tulis = isi.pengelolaan || ''; let kel = tulis && (cariKelola(tulis) || (/^\s*(di)?kirim(\s+hidup)?\b/i.test(tulis) ? 'kirim' : /^\s*sendiri\s*$/i.test(tulis) ? 'sendiri' : '')); if (!kel && isi.alamat_kirim) kel = 'kirim'; delete isi.pengelolaan;
  if (kel) { const sapi = !!k && k.slot_per_ekor > 1; if (k && !bolehKelola(sapi, sapi && isi.jumlah === 'slot').some(o => o[0] === kel)) catatan.push(KELOLA[kel] + ' tidak bisa untuk ' + k.kelas + (isi.jumlah === 'slot' ? ' patungan' : '') + '. Pilih pengelolaan lain.'); else isi.pengelolaan = kel; } else if (tulis) catatan.push('Pengelolaan "' + tulis + '" tidak dikenali. Pilih sendiri.');
  if (isi.pengelolaan === 'kirim' && !isi.alamat_kirim && isi.alamat_singkat) { isi.alamat_kirim = isi.alamat_singkat; catatan.push('Alamat kirim disamakan dengan alamat di teks. Ganti bila berbeda.'); }
  if (isi.tgl_kirim) { const m = /h\s*-?\s*([12])\b/i.exec(isi.tgl_kirim); if (m) isi.tgl_kirim = 'H-' + m[1]; else { catatan.push('Waktu kirim "' + isi.tgl_kirim + '" bukan H-1 atau H-2. Pilih sendiri, dan tulis permintaannya di Keterangan lain bila perlu.'); delete isi.tgl_kirim; } }
  if (isi.ongkir) { const n = /gratis|bebas|free/i.test(isi.ongkir) ? 0 : uraiRupiah(isi.ongkir); if (n === null || n > 1e8) { catatan.push('Ongkir "' + isi.ongkir + '" tidak terbaca. Isi sendiri.'); delete isi.ongkir; } else isi.ongkir = n; }
  if (isi.request_daging) isi.request_daging = isi.request_daging.replace(/(bungkus\s+)?\bkupon\b/gi, 'bungkus');
  if (isi.request_daging && k) { const r = s => s.toLowerCase().replace(/\s+/g, ''), c = k.daging.pilihan.find(x => r(x) === r(isi.request_daging)); if (c) isi.request_daging = c; else if (!k.daging.lain && isi.pengelolaan !== 'kirim' && isi.pengelolaan !== 'ambil') catatan.push('Permintaan daging "' + isi.request_daging + '" tidak ada di daftar ' + k.kelas + '. Periksa jatahnya.'); }
  if (isi.sales) { const r = s => s.toLowerCase().replace(/[^a-z]/g, ''), s = (info.sales || []).find(x => r(x[1]) === r(isi.sales)); if (s) isi.sales = s[0]; else delete isi.sales; }
  Object.entries(PANJANG_ISIAN).forEach(([n, maks]) => { if (isi[n] && isi[n].length > maks) { isi[n] = isi[n].slice(0, maks); catatan.push(NAMA_ISIAN[n] + ' terlalu panjang, jadi dipotong. Periksa ujungnya.'); } });
  const lama = isi.no_hp && info.pesanan.filter(p => p.status !== 'batal' && p.no_hp === (p.hp_samar ? samarHp(isi.no_hp) : isi.no_hp)); if (lama && lama.length) catatan.push('Nomor WhatsApp ini ' + (lama.some(p => p.hp_samar) ? 'sepertinya ' : '') + 'sudah punya pesanan: ' + lama.slice(0, 3).map(p => 'ID#' + p.id + ' ' + p.nama_pequrban + ' (' + p.kelas + ')').join(', ') + '. Pastikan ini bukan pesanan yang sama.');
  const kurang = ['sebutan', 'nama_pequrban', 'no_hp', 'alamat_singkat', 'kelas', 'pengelolaan', isi.pengelolaan === 'kirim' ? 'alamat_kirim' : dikelola(isi.pengelolaan) ? 'request_daging' : ''].filter(n => n && !isi[n]).map(n => NAMA_ISIAN[n]);
  return { isi, catatan, kurang, terbaca: Object.keys(isi).filter(n => n !== 'sales' && !(n === 'jumlah')).length, lain: sisa.filter((x, i) => !pakai.has(i) && !/^(wa ?alaikum|assalam|as+alam|bismillah|jaz|syukron|baarok|barok)/i.test(x)) };
}
let tempelan = null; // beberapa pesanan dari satu tempelan: {blok, beres}
function formPasteWA(awal) {
  if (!awal && tempelan && tempelan.beres.size < tempelan.blok.length) return pilihTempel();
  formulir('Pesanan dari teks WhatsApp', 'Isi form', async d => {
    const blok = pisahTempel(d.teks); if (blok.length > 1) { tempelan = { blok, beres: new Set() }; return pilihTempel(); }
    tempelan = null; isiDariTempel(d.teks);
  }, h('textarea.kotakTempel', { name: 'teks', required: true, maxlength: 20000, rows: 10, autofocus: true, 'aria-label': 'Teks WhatsApp', placeholder: 'Paste teks dari Whatsapp disini', value: awal || '' }),
    h('small', null, 'Setelah ini form pesanan tampil dan sudah terisi. Belum ada yang tersimpan sampai Anda menekan Simpan.'));
}
const uraiPanel = teks => uraiTempel(teks, { kelas: data.kelas, sales: data.sales, nomorSales: [...new Set(data.pesanan.flatMap(p => p.wa_sales || []))], pesanan: data.pesanan, tahun: saya.tahun });
function isiDariTempel(teks, beres) {
  const r = uraiPanel(teks); if (!r.terbaca) throw new Error('Tidak ada data pesanan yang terbaca dari teks ini. Periksa teksnya, atau pakai Pesanan baru.');
  formPesanan(null, Object.assign(r, { teks, beres }));
}
function pilihTempel() {
  const { blok, beres } = tempelan;
  dialog('Ada ' + blok.length + ' pesanan di teks ini', h('p', null, 'Satu form untuk satu pesanan. Pilih yang mau diisi. Sisanya tetap ada di sini selama halaman tidak dimuat ulang.'),
    h('div.daftarTempel', null, blok.map((t, i) => { const d = uraiPanel(t).isi; return h('button', { type: 'button', disabled: beres.has(i), onclick: () => { try { isiDariTempel(t, () => beres.add(i)); } catch (e) { pesan(e.message, 'salah'); } } }, h('b', null, [d.sebutan, d.nama_pequrban].filter(Boolean).join(' ') || 'Tanpa nama'), h('small', null, beres.has(i) ? 'Sudah disimpan' : [d.kelas || 'Jenis belum jelas', d.no_hp].filter(Boolean).join(' · '))); })),
    h('button.tbl.polos', { type: 'button', onclick: () => { tempelan = null; formPasteWA(); } }, 'Tempel teks lain'));
}
function ringkasTempel(t) {
  const baris = (judul, l) => l.length > 0 && h('div', null, h('b', null, judul), h('ul', null, l.map(x => h('li', null, x))));
  return h('div.hasilTempel', { role: 'status' }, h('p', null, 'Form sudah diisi dari teks WhatsApp. Cocokkan dulu, baru tekan Simpan.'),
    t.kurang.length > 0 && h('p', null, h('b', null, 'Belum ada di teks, isi manual: '), t.kurang.join(', ') + '.'), baris('Perlu diperiksa', t.catatan), baris('Tulisan yang belum masuk ke form', t.lain.slice(0, 12)),
    h('details', null, h('summary', null, 'Lihat teks aslinya'), h('pre', null, t.teks)), h('button.tbl.polos.kecil', { type: 'button', onclick: () => t.beres ? pilihTempel() : formPasteWA(t.teks) }, t.beres ? 'Pilih pesanan lain' : 'Ubah teks'));
}
