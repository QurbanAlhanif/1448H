// Tab Foto di panel. Setiap foto masuk ke antrean di HP dulu, lalu dikirim; bila sinyal putus, foto menunggu dan dikirim lagi sendiri.
// Antrean hanya berisi nomor pesanan dan fotonya, tanpa nama atau nomor HP pequrban.
const Antrean = (() => {
  let janji = null; const cadangan = new Map(); // dipakai bila penyimpanan HP tidak tersedia (mode samaran)
  const buka = () => janji = janji || new Promise((ok, gagal) => {
    const r = indexedDB.open('qurban-foto-' + CFG.TAHUN, 1);
    r.onupgradeneeded = () => r.result.createObjectStore('foto', { keyPath: 'ref' }); r.onsuccess = () => ok(r.result); r.onerror = () => gagal(r.error);
  });
  const kerja = async (mode, fn) => { const db = await buka(); return new Promise((ok, gagal) => { const t = db.transaction('foto', mode), r = fn(t.objectStore('foto')); t.oncomplete = () => ok(r.result); t.onerror = t.onabort = () => gagal(t.error); }); };
  return {
    async simpan(x) { try { await kerja('readwrite', s => s.put(x)); cadangan.delete(x.ref); return true; } catch (e) { cadangan.set(x.ref, x); return false; } },
    async hapus(ref) { cadangan.delete(ref); try { await kerja('readwrite', s => s.delete(ref)); } catch (e) {} },
    // Foto milik akun lain di HP ini. Hanya akun itu yang bisa mengirimnya, jadi pemakai berikutnya perlu diberi tahu.
    async akunLain(semua) { let l = []; try { l = await kerja('readonly', s => s.getAll()); } catch (e) {} const o = {}; [...l, ...cadangan.values()].filter(x => (semua || !saya || x.username !== saya.username) && (modeUji === null || !!x.uji === !!modeUji)).forEach(x => { o[x.username] = (o[x.username] || 0) + 1; }); return o; },
    async semua() { let l = []; try { l = await kerja('readonly', s => s.getAll()); } catch (e) {} return [...l, ...cadangan.values()].filter(x => saya && x.username === saya.username).sort((a, b) => a.waktu - b.waktu); }
  };
})();
let antreFoto = [], sedangKirim = false; const KUNCI_TAHAP = 'qurban-tahap-' + CFG.TAHUN; // tahap terakhir diingat di HP ini
const saringFoto = { tahap: '', cari: '', isi: 'belum', batas: 30 };
const bolehFoto = (p, t) => p.status !== 'batal' && TAHAP_KELOLA[p.pengelolaan].includes(t) && (punya('admin', 'panitia', 'jurkam') || (p.milik && punya('sales')) || (t === 'kirim' && punya('pengiriman')));
const tahapSaya = () => Object.keys(TAHAP).filter(t => punya('admin', 'panitia', 'sales', 'jurkam') || t === 'kirim');
const dalamAntrean = (id, t) => antreFoto.find(x => x.tahap === t && x.ids.includes(id));

async function ingatkanFotoLain(semua) {
  const l = Object.entries(await Antrean.akunLain(semua)), ada = $('#fotoLain'); if (ada) ada.remove(); if (!l.length) return;
  isi.before(h('div.info.salah', { id: 'fotoLain', role: 'status', style: 'margin:12px' }, l.map(([u, n]) => h('p', null, h('b', null, n + ' foto dari akun ' + u + ' belum terkirim.'), ' Masuk lagi sebagai ' + u + ' di HP ini supaya fotonya terkirim.'))));
}
async function segarkanAntrean() { antreFoto = await Antrean.semua(); const w = $('#antreFoto'); if (w) isiAntrean(w); const n = $('#tabFoto'); if (n) n.textContent = namaTabFoto(); }
const namaTabFoto = () => 'Foto hewan' + (antreFoto.length ? ' (' + antreFoto.length + ')' : '');
// Mengirim satu per satu. Gangguan sinyal: berhenti dan dicoba lagi nanti. Ditolak server: ditandai, menunggu keputusan petugas.
async function kirimAntrean(paksa) {
  if (sedangKirim || !saya || !Sesi.ambil()) return;
  sedangKirim = true; const siapa = saya.username; let berhasil = 0;
  try {
    await segarkanAntrean();
    for (const x of antreFoto.slice()) {
      if (!!x.uji !== !!modeUji) { if (x.uji) await Antrean.hapus(x.ref); continue; } // sisa foto ujicoba dibuang; foto asli menunggu ujicoba selesai
      if (x.galat && !paksa) continue;
      try {
        await panggil('unggahFoto', { ids: x.ids, tahap: x.tahap, area: x.area || 0, petak: x.petak, waktu: x.waktu, ref_klien: x.ref, berkas: { base64: x.base64 } });
        await Antrean.hapus(x.ref); berhasil++;
        x.ids.forEach(id => { const p = data.pesanan.find(q => q.id === id), f = p && p.foto[x.tahap]; if (p && !(f && new Date(f.waktu) > x.waktu)) p.foto[x.tahap] = { waktu: new Date(x.waktu).toISOString(), oleh: saya.nama, username: siapa }; if (p && x.area) { p.area = x.area; p.petak = x.petak || 0; } });
      } catch (e) {
        if (e.kode === 'SESI') { keluar(); pesan('Sesi berakhir. Masuk lagi, foto yang belum terkirim masih tersimpan.', 'salah'); break; }
        if (['JARINGAN', 'SIBUK', 'MODE'].includes(e.kode)) break; // dicoba lagi sendiri
        await Antrean.simpan(Object.assign(x, { galat: e.message }));
      }
      if (!saya || saya.username !== siapa || !Sesi.ambil()) break;
    }
  } finally { sedangKirim = false; }
  if (!Sesi.ambil()) return;
  await segarkanAntrean();
  if (berhasil) { pesan(berhasil + ' foto terkirim'); const w = $('#daftarFoto'); if (w) w.isi(); }
}
addEventListener('online', () => kirimAntrean());
setInterval(() => { if (antreFoto.some(x => !x.galat) && navigator.onLine) kirimAntrean(); }, 60e3);

function isiAntrean(w) {
  w.hidden = !antreFoto.length;
  w.replaceChildren(h('div.baris', { style: 'justify-content:space-between' }, h('b', null, antreFoto.length + ' foto belum terkirim'), h('button.tbl.kecil', { onclick: ev => sibuk(ev.target, 'Mengirim…', () => kirimAntrean(true)) }, 'Kirim sekarang')),
    h('small', null, 'Tersimpan di HP ini dan dikirim sendiri saat ada sinyal. Jangan hapus data browser sebelum semuanya terkirim.'),
    ...antreFoto.map(x => h('div.baris', { style: 'justify-content:space-between' }, h('span', null, x.ids.map(i => 'ID#' + i).join(', ') + ' · ' + TAHAP[x.tahap], x.galat && h('small', { style: 'display:block' }, 'Ditolak: ' + x.galat)),
      h('button.tbl.polos.kecil', { onclick: () => { if (confirm('Buang foto ' + x.ids.map(i => 'ID#' + i).join(', ') + ' yang belum terkirim?')) Antrean.hapus(x.ref).then(segarkanAntrean).then(() => $('#daftarFoto') && $('#daftarFoto').isi()); } }, 'Buang'))));
}

function tabFoto() {
  const tahap = tahapSaya(); if (!tahap.includes(saringFoto.tahap)) { let l = ''; try { l = localStorage.getItem(KUNCI_TAHAP); } catch (e) {} saringFoto.tahap = tahap.includes(l) ? l : tahap[0]; }
  const antre = h('div.kartu', { id: 'antreFoto', hidden: true }), wadah = h('div', { id: 'daftarFoto', style: 'display:grid;gap:12px' });
  const ubah = k => ev => { saringFoto[k] = ev.target.value; saringFoto.batas = 30; if (k === 'tahap') try { localStorage.setItem(KUNCI_TAHAP, saringFoto.tahap); } catch (e) {} isiDaftar(); };
  function isiDaftar() {
    const t = saringFoto.tahap, c = saringFoto.cari.trim().toLowerCase().replace(/^(id)?\s*#\s*/, '');
    const tugas = data.pesanan.filter(p => bolehFoto(p, t)), sudah = p => !!p.foto[t] || !!dalamAntrean(p.id, t), lewat = p => !sudah(p) && !!dilewati(p, t), telat = tugas.filter(p => fotoTerlewat(p, t)).length, alasan = tugas.filter(lewat).length;
    const cocok = p => ({ semua: true, sudah: sudah(p), lewat: lewat(p), terlewat: fotoTerlewat(p, t) })[saringFoto.isi] ?? (!sudah(p) && !lewat(p));
    const l = tugas.filter(p => cocok(p) && (!c || p.id === c || Number(p.id) === Number(c) || (namaCari(p) + ' ' + p.kelas + ' ' + p.grup).toLowerCase().includes(c)));
    wadah.replaceChildren(h('small', null, tugas.filter(sudah).length + ' dari ' + tugas.length + ' pesanan sudah difoto' + (alasan ? ', ' + alasan + ' dilewati dengan alasan' : '')),
      telat && saringFoto.isi !== 'terlewat' ? h('div.info.salah', null, h('p', null, telat + ' pesanan sudah melewati tahap ini tanpa foto. Unggah fotonya, atau catat alasannya.'), h('button.tbl.kecil', { onclick: () => { saringFoto.isi = 'terlewat'; gambar(); } }, 'Lihat dan catat')) : '',
      l.length ? h('div.petakFoto', null, l.slice(0, saringFoto.batas).map(p => kartuFoto(p, t))) : h('div.kartu.kosong', null, tugas.length ? (saringFoto.isi === 'belum' && !c ? 'Tidak ada lagi yang perlu difoto untuk tahap ini.' : 'Tidak ada pesanan yang cocok.') : 'Belum ada pesanan untuk tahap ini.'),
      l.length > saringFoto.batas ? h('button.tbl.polos', { onclick: () => { saringFoto.batas += 30; isiDaftar(); } }, 'Tampilkan lebih banyak') : '');
  }
  wadah.isi = isiDaftar; isiAntrean(antre); isiDaftar();
  return [...kotakTunda('lewatiFoto'), antre, h('div.kartu.saringFoto', null, bidang('Tahap foto', pilihan('', tahap.map(t => [t, TAHAP[t]]), saringFoto.tahap, { onchange: ubah('tahap') })),
    bidang('Tampilkan', pilihan('', [['belum', 'Belum difoto'], ['sudah', 'Sudah difoto'], ...(data.alasan_lewat ? [['terlewat', 'Perlu alasan'], ['lewat', 'Dilewati']] : []), ['semua', 'Semua']], saringFoto.isi, { onchange: ubah('isi') })),
    bidang('Cari', h('input', { type: 'search', placeholder: 'ID, nama, atau hewan', value: saringFoto.cari, oninput: ubah('cari') }))), wadah];
}
function kartuFoto(p, t) {
  const f = p.foto[t], a = dalamAntrean(p.id, t), lewat = !f && !a && dilewati(p, t), hapus = f && (punya('admin', 'panitia') || f.username === saya.username);
  return h('div.kartu', null, h('div.baris', { style: 'justify-content:space-between' }, h('span.idp', null, p.id), h('small', null, a ? 'Menunggu sinyal' : f ? tgl(f.waktu, 1) : lewat ? 'Dilewati' : 'Belum difoto')),
    h('div', null, h('b', null, p.sebutan + ' ' + p.nama_pequrban), h('small', { style: 'display:block' }, p.kelas + ', ' + p.jumlah + (p.grup ? ' · ' + p.grup : '') + (p.area && !p.foto.sembelih ? ' · ' + teksArea(p).toLowerCase() : ''), p.alamat_kirim && h('span', { style: 'display:block;overflow-wrap:anywhere' }, '📍 ' + p.alamat_kirim))),
    lewat && h('div.info', null, h('b', null, 'Foto dilewati: ' + lewat.alasan), h('small', { style: 'display:block' }, (lewat.keterangan ? lewat.keterangan + ' · ' : '') + lewat.oleh + ', ' + tgl(lewat.waktu, 1) + (lewat.tunda ? ' · menunggu terkirim' : ''))), fotoTerlewat(p, t) && h('div.info.salah', null, 'Tahap ini sudah lewat tanpa foto.'),
    h('div.baris', null, h('button.tbl.kecil' + (f || a ? '.polos' : ''), { onclick: () => formFoto(p, t) }, f || a ? 'Ganti foto' : 'Ambil foto'),
      data.alasan_lewat && !f && !a && !lewat && h('button.tbl.polos.kecil', { onclick: () => formLewat(p, t) }, 'Lewati, catat alasan'),
      lewat && !lewat.tunda && h('button.tbl.polos.kecil', { onclick: ev => sibuk(ev.target, 'Menghapus…', async () => { await panggil('batalLewatFoto', { id: p.id, tahap: t }); await muat(); }) }, 'Hapus alasan'),
      f && h('button.tbl.polos.kecil', { onclick: ev => sibuk(ev.target, 'Membuka…', () => bukaFoto(p, t)) }, 'Lihat'),
      f && p.link && bisaWa(p) && h('a.tbl.polos.kecil', { href: 'https://wa.me/' + (p.no_hp_notifikasi || p.no_hp) + '?text=' + encodeURIComponent(pesanFoto(p, t)), target: '_blank', rel: 'noopener' }, 'Kabari WA'),
      hapus && h('button.tbl.polos.kecil', { onclick: () => hapusFoto(p, t) }, 'Hapus')));
}
/** Alasan foto dilewati, dari server atau yang masih menunggu sinyal di HP ini. */
const dilewati = (p, t) => { const x = AntreTunda.milik().find(y => y.aksi === 'lewatiFoto' && !y.galat && y.data.tahap === t && y.data.ids.includes(p.id)); return x ? { alasan: x.data.alasan, keterangan: x.data.keterangan, waktu: x.data.waktu, oleh: saya.nama, tunda: true } : (p.lewat || {})[t]; };
const fotoTerlewat = (p, t) => (p.terlewat || []).includes(t) && !p.foto[t] && !dalamAntrean(p.id, t) && !dilewati(p, t);
function formLewat(p, t, judul) {
  const sapi = q => !p.utuh && !!kodeSapi(p.grup) && q.kelas === p.kelas && q.grup === p.grup, lain = data.pesanan.filter(q => q.id !== p.id && bolehFoto(q, t) && !q.foto[t] && !dalamAntrean(q.id, t) && !dilewati(q, t) && (sapi(q) || fotoTerlewat(q, t))).sort((a, b) => sapi(b) - sapi(a)).slice(0, 49);
  const ket = h('input', { name: 'keterangan', maxlength: 200 }), f = formulir('Foto dilewati ID#' + p.id, 'Simpan alasan', async d => {
    const ids = [p.id, ...[...f.querySelectorAll('[name=lain]:checked')].map(x => x.value)]; tundaKirim('lewatiFoto', { ids, tahap: t, alasan: d.alasan, keterangan: d.keterangan.trim(), label: 'Alasan foto ID#' + p.id }); dlg.close(); pesan('Alasannya tercatat');
  }, judul && h('div.info', null, judul), h('p', null, TAHAP[t] + ' milik ' + p.sebutan + ' ' + p.nama_pequrban + '. Alasannya hanya dilihat petugas, tidak tampil di halaman pequrban.'),
    bidang('Alasan', pilihan('alasan', [['', 'Pilih'], ...data.alasan_lewat], '', { required: true, onchange: ev => { ket.required = ev.target.value === 'Lainnya'; } })), bidang('Keterangan', ket, 'Wajib diisi bila memilih Lainnya.'),
    ...(lain.length ? [h('div', { style: 'display:grid;gap:8px' }, h('b', null, 'Alasan ini juga untuk'), h('div.pilihLain', null, lain.map(q => h('label.cek', null, h('input', { type: 'checkbox', name: 'lain', value: q.id, checked: sapi(q) }), h('span', null, 'ID#' + q.id + ' ' + q.nama_pequrban, h('small', { style: 'display:block' }, sapi(q) ? 'sapi yang sama' : q.kelas))))))] : []),
    judul && h('button.tbl.polos', { type: 'button', onclick: () => { formFoto(p, t); } }, 'Ambil fotonya sekarang'));
}
/** Dipasang setelah formFoto: selama jendelanya ditutup tanpa foto, petugas diminta mencatat alasannya satu kali. */
function wajibFoto(p, t) {
  if (!data.alasan_lewat) return;
  const tutup = () => {
    if (dlg.open) return; // kejadian dari jendela sebelumnya yang baru saja ditutup
    dlg.removeEventListener('close', tutup); const q = Sesi.ambil() && data.pesanan.find(x => x.id === p.id);
    if (q && !q.foto[t] && !dalamAntrean(q.id, t) && !dilewati(q, t)) formLewat(q, t, 'Foto belum diambil. Pilih alasannya, atau ambil fotonya sekarang.');
  };
  dlg.addEventListener('close', tutup);
}
const pesanFoto = (p, t) => salamWa(p) + 'Alhamdulillah, ' + TAHAP[t].toLowerCase().replace('hari h', 'hari H') + ' untuk qurban ID#' + p.id + ' (' + p.kelas + ') sudah bisa dilihat di sini:\n' + p.link + '\n\nJazakumullahu khairan.\nPanitia Qurban Yayasan Al-Hanif' + ajakBalas('foto');
async function gambarFoto(aksi, isi, nama) {
  const f = await panggil(aksi, isi);
  return h('img.bukti', { src: URL.createObjectURL(new Blob([Uint8Array.from(atob(f.base64), c => c.charCodeAt(0))], { type: f.mime })), alt: nama });
}
async function bukaFoto(p, t) { const g = await gambarFoto('lihatFoto', { id: p.id, tahap: t }, TAHAP[t] + ' ID#' + p.id); dialog(TAHAP[t] + ' ID#' + p.id, h('small', null, 'Diambil ' + tgl(p.foto[t].waktu, 1) + ' oleh ' + p.foto[t].oleh), g); }
function hapusFoto(p, t) {
  const b = h('button.tbl.bahaya', { onclick: () => sibuk(b, 'Menghapus…', async () => { await panggil('hapusFoto', { id: p.id, tahap: t }); delete p.foto[t]; dlg.close(); pesan('Foto dihapus dari halaman pequrban'); const w = $('#daftarFoto'); if (w) w.isi(); }) }, 'Hapus foto');
  dialog('Hapus foto ID#' + p.id, h('p', null, TAHAP[t] + ' milik ' + p.sebutan + ' ' + p.nama_pequrban + ' tidak akan tampil lagi di halamannya. Berkasnya tetap ada di folder Drive.'), b);
}
/** Masukan foto dengan dua tombol: kamera belakang HP, atau galeri. Di komputer keduanya membuka pilihan berkas. */
function bidangFoto(label, bantuan, saatPilih, bukti) { // bukti bayar: biasanya tangkapan layar atau PDF, kamera untuk kuitansi tunai
  let url = ''; const kosong = bukti ? 'Belum ada bukti' : 'Belum ada foto', nama = h('small', { role: 'status' }, kosong), lihat = h('img.bukti', { hidden: true, alt: 'Pratinjau foto' });
  const i = h('input', { name: 'foto', type: 'file', accept: 'image/*', hidden: true, onchange: () => {
    const f = i.files[0], gambar = !!f && f.type !== 'application/pdf'; if (url) URL.revokeObjectURL(url); url = f ? URL.createObjectURL(f) : ''; lihat.hidden = !gambar; if (gambar) lihat.src = url; nama.textContent = !f ? kosong : gambar ? 'Foto sudah dipilih' : 'PDF dipilih: ' + f.name; if (saatPilih) saatPilih(f);
  } });
  const buka = kamera => () => { if (kamera) i.setAttribute('capture', 'environment'); else i.removeAttribute('capture'); i.accept = bukti && !kamera ? 'image/*,application/pdf' : 'image/*'; i.click(); }, tombol = (teks, kamera, utama) => h('button.tbl' + (utama ? '' : '.polos'), { type: 'button', onclick: buka(kamera) }, teks);
  return h('div.bidang', { role: 'group', 'aria-label': label }, h('span', null, label), h('div.baris', null, bukti ? [tombol('Pilih gambar atau PDF', false, true), tombol('📷 Foto kuitansi', true)] : [tombol('📷 Buka kamera', true, true), tombol('Pilih dari galeri', false)]), i, nama, lihat, bantuan && h('small', null, bantuan));
}
// Nomor kandang boleh dikosongkan bila areanya hanya punya satu kandang.
const letakFoto = (d, p) => Number(d.petak) || (Number(d.area) && data.peta && !/^sapi/i.test(p.kelas) && jmlPetak(data.peta, Number(d.area)) === 1 ? 1 : 0);
function formFoto(p, t) {
  const patungan = !p.utuh, lain = patungan ? data.pesanan.filter(q => q.id !== p.id && !q.utuh && q.kelas === p.kelas && bolehFoto(q, t)) : [];
  const bobot = q => (p.grup && q.grup === p.grup ? 0 : 2) + (q.foto[t] || dalamAntrean(q.id, t) ? 1 : 0); lain.sort((a, b) => bobot(a) - bobot(b));
  let siap = null, waktu = 0;
  const f = formulir(TAHAP[t] + ' ID#' + p.id, 'Simpan foto', async d => {
    const ids = [p.id, ...[...f.querySelectorAll('[name=lain]:checked')].map(x => x.value)];
    if (ids.length > 7) throw new Error('Satu sapi paling banyak untuk 7 pequrban.');
    const b = await siap; if (!b) throw new Error('Pilih fotonya dulu.');
    const aman = await Antrean.simpan({ ref: acak(), uji: !!modeUji, username: saya.username, ids, tahap: t, area: Number(d.area) || 0, petak: t === 'kandang' ? letakFoto(d, p) : 0, waktu, base64: b.base64 }); if (t === 'kandang') ingatArea(Number(d.area), letakFoto(d, p));
    await segarkanAntrean(); dlg.close(); const w = $('#daftarFoto'); if (w) w.isi();
    kirimAntrean().then(() => { if (!antreFoto.some(x => x.ids.includes(p.id) && x.tahap === t)) return; // sudah terkirim
      pesan(aman ? 'Foto belum terkirim, tetapi sudah tersimpan di HP ini' : 'Foto belum terkirim. Jangan tutup halaman ini.', aman ? '' : 'salah'); });
  }, h('p', null, p.sebutan + ' ' + p.nama_pequrban + ' · ' + p.kelas + ', ' + p.jumlah), p.foto[t] && h('div.info', null, 'Foto baru akan menggantikan foto yang sekarang tampil.'),
    bidangFoto('Foto', '', file => {
      siap = null; if (!file) return;
      const kini = Date.now(); waktu = file.lastModified > kini - 6 * 864e5 && file.lastModified <= kini ? file.lastModified : kini; // jam foto diambil
      siap = siapkanBerkas(file, true); siap.catch(e => pesan(e.message, 'salah'));
    }), t === 'kandang' && bidangArea(p),
    lain.length > 0 && h('div', { style: 'display:grid;gap:8px' }, h('b', null, 'Foto ini juga untuk'), h('small', null, 'Centang pequrban yang berbagi sapi yang sama, paling banyak 6 orang lagi.'),
      h('div.pilihLain', null, lain.map(q => h('label.cek', null, h('input', { type: 'checkbox', name: 'lain', value: q.id }), h('span', null, 'ID#' + q.id + ' ' + q.nama_pequrban, h('small', { style: 'display:block' }, [q.grup, q.foto[t] ? 'sudah ada foto' : ''].filter(Boolean).join(' · '))))))));
}
