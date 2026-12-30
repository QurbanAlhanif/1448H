// Area kandang: letak setiap hewan, pembagian area, dan panggilan hewan lewat speaker di kandang.
// Speaker: satu perangkat di kandang menanyakan panggilan baru tiap 7 detik, lalu membacakannya satu per satu.
let isiKandang = null, siapaKandang = '', urutKandang = 0, cariKandang = '';
const teksArea = n => n ? 'Area ' + n : 'Area belum dicatat', KUNCI_AREA = 'qurban-area-' + CFG.TAHUN;
const namaUnit = x => x.patungan ? 'Sapi ' + x.kunci : 'ID#' + x.kunci, pemilikUnit = x => x.orang[0] + (x.orang.length > 1 ? ' dkk' : '');
const daftarArea = peta => { let n = 0; return peta.kandang.map(k => ({ k, area: Array.from({ length: k.baris * k.kolom }, () => ++n) })); };
const jmlArea = peta => peta.kandang.reduce((t, k) => t + k.baris * k.kolom, 0);

/* ---------- Dipakai di tab lain ---------- */
/** Kotak nomor area di form foto kandang. Area terakhir di HP ini ditawarkan, karena pemotretan biasanya berurutan. */
function bidangArea(p) {
  const peta = data.peta; if (!peta) return null; const maks = jmlArea(peta), sapi = /^sapi/i.test(p.kelas); let akhir = 0; try { akhir = Number(localStorage.getItem(KUNCI_AREA)) || 0; } catch (e) {}
  const i = h('input', { name: 'area', type: 'number', inputmode: 'numeric', min: 1, max: maks, required: !sapi, value: p.area || '', oninput: () => ket() }), info = h('small', { role: 'status' });
  const ket = () => { const n = Number(i.value), lain = n ? new Set(data.pesanan.filter(q => q.area === n && q.hewan && q.hewan !== p.hewan && q.status !== 'batal' && !q.hewan_diambil && !(q.kirim && q.kirim.status)).map(q => q.hewan)).size : 0; info.textContent = !n ? (sapi ? 'Boleh dikosongkan bila sapinya di luar area kandang.' : 'Lihat nomor yang terpasang di kandang (1 sampai ' + maks + ').') : n > maks ? 'Area hanya sampai ' + maks + '.' : lain ? 'Area ' + n + ' sudah berisi ' + lain + ' hewan lain' + (lain >= peta.isi ? ', sudah penuh.' : '.') : 'Area ' + n + ' masih kosong.'; };
  const usul = [akhir, akhir + 1].filter(n => n > 0 && n <= maks && n !== p.area); ket();
  return h('div.bidang', null, h('label.bidang', null, h('span', null, 'Area kandang'), i), usul.length > 0 && akhir > 0 && h('div.baris', null, usul.map(n => h('button.tbl.polos.kecil', { type: 'button', onclick: () => { i.value = n; ket(); } }, 'Area ' + n + (n === akhir ? ' (terakhir)' : '')))), info);
}
const ingatArea = n => { try { if (n) localStorage.setItem(KUNCI_AREA, n); } catch (e) {} };
/** Tombol yang meminta petugas kandang membawa hewannya. sesudah = memuat ulang daftar di tab pemanggil. */
function tombolHewan(kunci, sudah, sesudah) {
  return h('button.tbl.polos.kecil', { onclick: ev => sibuk(ev.currentTarget, 'Memanggil…', async () => { await mintaHewan(kunci); if (sesudah) await sesudah(); }) }, sudah ? '🐑 Panggil hewan lagi' : '🐑 Panggil hewan');
}
async function mintaHewan(kunci) {
  const r = await panggil('panggilHewan', { kunci }), x = r.panggil.find(y => y.kunci === kunci && y.status === 'diminta'); if (speakerHidup) terimaPanggil(r.panggil);
  if (isiKandang) Object.assign(isiKandang, r);
  if (!r.speaker) pesan('Permintaan tercatat, tetapi speaker kandang belum dinyalakan. Suaranya tidak terdengar.', 'salah'); else pesan('Dipanggil lewat speaker kandang' + (x && x.area ? ', area ' + x.area : '. Areanya belum dicatat'));
}

/* ---------- Speaker kandang ---------- */
let speakerHidup = false, speakerGagal = false, tungguUcap = [], sedangUcap = false, sedangDengar = false, panggilTerbaru = []; const didengar = new Map(), KUNCI_SPEAKER = 'qurban-speaker';
/** "Domba Super. Nomor seratus dua. Nama, Khotibul Umam. Di area dua puluh tiga." */
const teksHewan = x => [x.kelas + '. ' + (/^\d+$/.test(x.kunci) ? 'Nomor ' + terbilang(x.kunci) : 'Sapi patungan nomor ' + terbilang(x.kunci.replace(/\D/g, ''))) + '. Nama, ' + namaUcap(x.nama) + (x.jumlah > 1 ? ' dan kawan-kawan' : '') + '. ' + (x.area ? 'Di area ' + terbilang(x.area) + '.' : 'Area belum dicatat.')];
const ingatSpeaker = v => { try { v ? sessionStorage.setItem(KUNCI_SPEAKER, '1') : sessionStorage.removeItem(KUNCI_SPEAKER); } catch (e) {} }, pernahSpeaker = () => { try { return !!sessionStorage.getItem(KUNCI_SPEAKER); } catch (e) { return false; } };
function nyalakanSpeaker() {
  if (!window.speechSynthesis) return pesan('Perangkat ini tidak bisa membunyikan suara', 'salah');
  speakerHidup = true; speakerGagal = false; tungguUcap = []; didengar.clear(); sedangUcap = true; ingatSpeaker(true); gambarSpeaker(); jagaLayar();
  const mulai = () => { sedangUcap = false; clearTimeout(t); ucapBerikut(); }, t = setTimeout(mulai, 12e3);
  bunyikan({ teks: () => ['Speaker kandang siap.'] }, false, mulai); dengarHewan(); // ketukan ini juga membuka izin suara di browser
}
function matikanSpeaker(lapor) { speakerHidup = false; tungguUcap = []; ingatSpeaker(false); gambarSpeaker(); if (lapor) panggil('dengarHewan', { speaker: false }).catch(() => {}); }
async function dengarHewan() {
  if (!speakerHidup || sedangDengar) return; if (!Sesi.ambil()) return matikanSpeaker(); sedangDengar = true;
  try { const r = await panggil('dengarHewan', { speaker: true }); if (speakerGagal) { speakerGagal = false; gambarSpeaker(); } terimaPanggil(r.panggil); }
  catch (e) { if (e.kode === 'SESI') { matikanSpeaker(); keluar(); } else if (!speakerGagal) { speakerGagal = true; gambarSpeaker(); } } finally { sedangDengar = false; }
}
setInterval(dengarHewan, 7e3);
function terimaPanggil(l) {
  panggilTerbaru = l; if (!speakerHidup) return;
  l.forEach(x => { if (x.status !== 'diminta' || didengar.get(x.id_panggil) === x.ulang) return; didengar.set(x.id_panggil, x.ulang); tungguUcap = tungguUcap.filter(y => y.id_panggil !== x.id_panggil); tungguUcap.push(x); }); ucapBerikut();
}
function ucapBerikut() {
  if (!speakerHidup || sedangUcap || !tungguUcap.length) return; if (suaraDipakai()) return void setTimeout(ucapBerikut, 1500); // panggilan antrian di perangkat yang sama didahulukan
  const x = tungguUcap.shift(), kini = panggilTerbaru.find(y => y.id_panggil === x.id_panggil); if (kini && kini.status !== 'diminta') return ucapBerikut(); // sudah dibawa sebelum sempat dibacakan
  sedangUcap = true; let beres = false; const lanjut = baik => { if (beres) return; beres = true; clearTimeout(t); sedangUcap = false; if (baik === false && !x.coba) { x.coba = 1; tungguUcap.unshift(x); } setTimeout(ucapBerikut, 1500); }, t = setTimeout(lanjut, 30e3);
  bunyikan({ teks: () => teksHewan(x) }, true, lanjut);
}
function isiSpeaker() {
  if (speakerHidup) return [h('div.info' + (speakerGagal ? '.salah' : ''), { role: 'status' }, speakerGagal ? 'Tidak tersambung. Panggilan baru belum bisa terdengar, mencoba lagi…' : '🔊 Perangkat ini membacakan panggilan hewan. Biarkan halaman ini terbuka dan layarnya menyala.'), h('div.baris', null, h('button.tbl.polos.kecil', { onclick: () => matikanSpeaker(true) }, 'Matikan speaker'), h('button.tbl.polos.kecil', { onclick: () => dialogSuara() }, 'Atur suara'))];
  return [pernahSpeaker() && h('div.info.salah', { role: 'alert' }, 'Halaman dimuat ulang, jadi speaker berhenti. Nyalakan lagi.'), h('div.baris', null, h('button.tbl' + (pernahSpeaker() ? '' : '.polos') + '.kecil', { onclick: nyalakanSpeaker }, '🔊 Jadikan perangkat ini speaker kandang')), h('small', null, 'Nyalakan hanya di HP atau laptop yang tersambung ke speaker di antara kedua kandang.')].filter(Boolean);
}
const kotakSpeaker = () => h('div.kotakSpeaker', null, isiSpeaker()), gambarSpeaker = () => document.querySelectorAll('.kotakSpeaker').forEach(w => w.replaceChildren(...isiSpeaker()));

/* ---------- Tab Area kandang ---------- */
function tabKandang() {
  if (siapaKandang !== saya.username) { isiKandang = null; siapaKandang = saya.username; cariKandang = ''; }
  const w = h('div', { id: 'wadahKandang', style: 'display:grid;gap:14px' }, h('p.kosong', null, 'Memuat…')); if (isiKandang) w.replaceChildren(...badanKandang()); muatKandang(w); return [w];
}
function susunKandang(d) {
  urutKandang++; isiKandang = Object.assign({}, isiKandang, d); data.peta = isiKandang.peta; const letak = {}; isiKandang.hewan.forEach(x => { letak[x.kunci] = x.area; }); data.pesanan.forEach(p => { if (p.hewan in letak) p.area = letak[p.hewan]; });
  const w = $('#wadahKandang'); if (w) { const y = scrollY; w.replaceChildren(...badanKandang()); scrollTo(0, y); }
}
async function muatKandang(w) { const no = ++urutKandang; try { const d = await panggil('dataKandang'); if (no === urutKandang) susunKandang(d); } catch (e) { if (e.kode === 'SESI') return keluar(); if (!isiKandang && w) w.replaceChildren(h('div.info.salah', null, e.message)); } }
setInterval(() => { const a = document.activeElement; if (saya && tab === 'kandang' && $('#wadahKandang') && !document.hidden && !dlg.open && !(a && a.tagName === 'INPUT')) muatKandang(); }, 15e3);
const cariUnit = t => { const c = t.trim().toLowerCase().replace(/^(id)?\s*#?\s*/, ''); if (!c) return []; return isiKandang.hewan.filter(x => /^\d+$/.test(c) ? x.ids.some(i => Number(i) === Number(c)) : x.kunci.toLowerCase() === c.replace(/[\s.]/g, '') || x.orang.some(o => o.toLowerCase().includes(c))); };
function barisPanggil(x) {
  const tandai = (ke, teks, kelas = '.polos') => h('button.tbl.kecil' + kelas, { onclick: ev => sibuk(ev.currentTarget, 'Menyimpan…', async () => susunKandang(await panggil('tandaiPanggil', { id_panggil: x.id_panggil, ke }))) }, teks);
  return h('div.antre1.panggil', null, h('div.nomorKecil', null, x.area || '?'), h('div', null, h('b', null, x.kelas + (/^\d+$/.test(x.kunci) ? ' ID#' : ' ') + x.kunci), h('small', null, x.nama + (x.jumlah > 1 ? ' dkk' : '') + ' · ' + teksArea(x.area)), h('small', null, 'Diminta ' + tgl(x.waktu, 1).slice(-5) + (x.ulang ? ', dipanggil ' + (x.ulang + 1) + ' kali' : ''))),
    h('div.baris', null, tandai('dibawa', '✓ Sudah dibawa', ''), h('button.tbl.polos.kecil', { onclick: ev => sibuk(ev.currentTarget, 'Memanggil…', async () => { await mintaHewan(x.kunci); await muatKandang(); }) }, '🔊 Panggil ulang'), tandai('batal', 'Batalkan')));
}
function badanKandang() {
  const d = isiKandang, kelola = punya('admin', 'panitia'), minta = d.panggil.filter(x => x.status === 'diminta').sort((a, b) => new Date(a.waktu) - new Date(b.waktu)), dibawa = d.panggil.filter(x => x.status === 'dibawa').sort((a, b) => new Date(b.waktu_ubah) - new Date(a.waktu_ubah));
  const isi = {}; d.hewan.forEach(x => { if (x.area) (isi[x.area] = isi[x.area] || []).push(x); }); const belum = d.hewan.filter(x => !x.area), n = jmlArea(d.peta), hasil = h('div', { style: 'display:grid;gap:10px' });
  const cari = () => { const l = cariUnit(cariKandang); hasil.replaceChildren(...(!cariKandang.trim() ? [] : !l.length ? [h('p', null, 'Tidak ada di kandang. Mungkin sudah disembelih, dikirim, atau diambil.')] : l.slice(0, 8).map(x => barisUnit(x, true)))); }; cari();
  const petak = no => { const l = isi[no] || [], s = !l.length ? 'kosong' : l.length > d.peta.isi ? 'lebih' : l.length === d.peta.isi ? 'penuh' : 'ada'; return h('button.areaSel.' + s, { 'aria-label': 'Area ' + no + ', ' + l.length + ' dari ' + d.peta.isi + ' hewan', onclick: () => dialogArea(no) }, h('b', null, no), h('small', null, l.length + '/' + d.peta.isi)); };
  return [h('section.kartu', null, h('h2', null, 'Panggilan hewan'), minta.length ? minta.map(barisPanggil) : h('p', null, 'Tidak ada hewan yang sedang diminta.'), dibawa.length > 0 && h('details', null, h('summary', null, dibawa.length + ' sudah dibawa'), h('ul.anggota', { style: 'margin-top:10px' }, dibawa.map(x => h('li', null, x.kelas + (/^\d+$/.test(x.kunci) ? ' ID#' : ' ') + x.kunci + ' ' + x.nama, h('small', null, 'Pukul ' + tgl(x.waktu_ubah, 1).slice(-5)))))), kotakSpeaker()),
    h('section.kartu', null, h('h2', null, 'Cari hewan'), bidang('Nomor ID, kode sapi, atau nama', h('input', { type: 'search', value: cariKandang, placeholder: 'Contoh: 102 atau SE1', oninput: ev => { cariKandang = ev.target.value; cari(); } })), hasil),
    h('section.kartu', null, h('div', null, h('h2', null, 'Denah area'), h('small', null, n + ' area, muat ' + n * d.peta.isi + ' ekor. Terisi ' + (d.hewan.length - belum.length) + ' ekor. Ketuk area untuk melihat atau mengisi.')),
      h('div.denah', null, daftarArea(d.peta).map(({ k, area }, i) => [i > 0 && h('div.jeda', null, i === 1 ? '🔊 Speaker' : ''), h('div', null, h('b', null, k.nama), h('small', null, ' area ' + area[0] + ' sampai ' + area[area.length - 1]), h('div.petakArea', { style: '--kolom:' + k.kolom }, area.map(petak)))])),
      h('div.baris', null, kelola && h('button.tbl.polos.kecil', { onclick: formPeta }, 'Atur pembagian area'), h('button.tbl.polos.kecil', { onclick: dialogNomor }, 'Cetak nomor area'), kelola && belum.length < d.hewan.length && h('button.tbl.polos.kecil', { onclick: () => { const b = h('button.tbl.bahaya', { onclick: () => sibuk(b, 'Mengosongkan…', async () => { susunKandang(await panggil('bagiArea', { kosongkan: true })); dlg.close(); pesan('Semua area dikosongkan'); }) }, 'Ya, kosongkan'); dialog('Kosongkan semua area', h('p', null, 'Catatan area ' + (d.hewan.length - belum.length) + ' hewan dihapus. Fotonya tetap ada.'), b); } }, 'Kosongkan semua'))),
    h('section.kartu', null, h('h2', null, belum.length ? belum.length + ' hewan belum punya area' : 'Semua hewan sudah punya area'), belum.length > 0 && h('small', null, 'Areanya diisi saat memotret di kandang (tab Foto hewan), atau langsung di sini.'),
      kelola && belum.some(x => !x.sapi) && h('div.baris', null, h('button.tbl.polos.kecil', { onclick: () => { const b = h('button.tbl', { onclick: () => sibuk(b, 'Membagi…', async () => { const r = await panggil('bagiArea', {}); susunKandang(r); dlg.close(); pesan(r.dibagi + ' hewan sudah dibagi ke area'); }) }, 'Bagi sekarang'); dialog('Bagi area otomatis', h('p', null, belum.filter(x => !x.sapi).length + ' domba dan kambing diisikan ke area yang masih longgar, urut jenis lalu nomor ID, ' + d.peta.isi + ' ekor per area. Sesudah itu hewannya harus benar-benar ditempatkan sesuai daftar.'), h('p', null, 'Pakai ini bila hewan belum ditempatkan. Bila sudah ada di kandang, isi areanya saat memotret. Sapi tidak ikut dibagi.'), b); } }, 'Bagi otomatis')),
      belum.slice(0, 20).map(x => barisUnit(x)), belum.length > 20 && h('small', null, 'Dan ' + (belum.length - 20) + ' lagi. Pakai kotak Cari hewan.'))].filter(Boolean);
}
function barisUnit(x, lengkap) {
  return h('div.garis.unitSembelih', null, h('div', null, h('b', null, namaUnit(x) + ' ' + pemilikUnit(x)), h('small', null, x.kelas + ' · ' + teksArea(x.area))), h('div.baris', null, h('button.tbl.kecil' + (x.area ? '.polos' : ''), { onclick: () => formPindah(x) }, x.area ? 'Pindah' : 'Isi area'), lengkap && dikelola(x.pengelolaan) && tombolHewan(x.kunci, false, () => muatKandang())));
}
const simpanArea = async (kunci, area) => susunKandang(await panggil('simpanArea', { kunci, area }));
function formPindah(x) {
  formulir(namaUnit(x) + ' ' + pemilikUnit(x), 'Simpan', async d => { await simpanArea([x.kunci], Number(d.area)); ingatArea(d.area); dlg.close(); pesan(namaUnit(x) + ' di area ' + d.area); }, h('p', null, x.kelas + ' · ' + teksArea(x.area)), bidang('Pindah ke area', h('input', { name: 'area', type: 'number', inputmode: 'numeric', min: 1, max: jmlArea(isiKandang.peta), required: true })));
}
function dialogArea(no) {
  const l = isiKandang.hewan.filter(x => x.area === no), f = h('form', { style: 'display:grid;gap:10px', onsubmit: ev => { ev.preventDefault(); sibuk(b, 'Menyimpan…', async () => {
    const kata = f.elements.id.value.split(/[,;\n]+|\s+/).filter(Boolean), kunci = kata.map(t => { const x = isiKandang.hewan.find(y => /^\d+$/.test(t.replace(/^(id)?#/i, '')) ? y.ids.some(i => Number(i) === Number(t.replace(/^(id)?#/i, ''))) : y.kunci.toLowerCase() === t.toLowerCase()); if (!x) throw new Error(t + ' tidak ada di kandang.'); return x.kunci; });
    if (!kunci.length) throw new Error('Isi nomor ID hewannya.'); await simpanArea(kunci, no); ingatArea(no); dialogArea(no); pesan('Tersimpan di area ' + no); }); } }), b = h('button.tbl', null, 'Masukkan ke area ' + no);
  f.append(bidang('Tambah hewan', h('input', { name: 'id', autocomplete: 'off', placeholder: 'Contoh: 12, 13, 14' }), 'Nomor ID di kalung. Boleh beberapa sekaligus, dipisah koma.'), b);
  dialog('Area ' + no, h('small', null, l.length + ' dari ' + isiKandang.peta.isi + ' ekor'), l.length ? h('div', { style: 'display:grid;gap:10px' }, l.map(x => h('div.garis.unitSembelih', null, h('div', null, h('b', null, namaUnit(x) + ' ' + pemilikUnit(x)), h('small', null, x.kelas)), h('div.baris', null, h('button.tbl.polos.kecil', { onclick: () => formPindah(x) }, 'Pindah'), h('button.tbl.polos.kecil', { onclick: ev => sibuk(ev.currentTarget, 'Menyimpan…', async () => { await simpanArea([x.kunci], 0); dialogArea(no); }) }, 'Keluarkan'))))) : h('p', null, 'Area ini kosong.'), f);
}
/** Ukuran satu area dari ukuran kandang. Satu lorong melayani dua baris. */
function ukuranArea(k, lorong, isi) { const p = k.panjang / k.kolom, l = (k.lebar - lorong * Math.max(1, Math.floor(k.baris / 2))) / k.baris; return { p, l, luas: p * l, per: p * l / isi }; }
function formPeta() {
  const d = isiKandang.peta, koma = n => (Math.round(n * 100) / 100).toLocaleString('id-ID'), num = (nama, v, atr) => h('input', Object.assign({ name: nama, type: 'number', inputmode: 'decimal', required: true, value: v }, atr)), info = h('div.info', { role: 'status' }), terisi = isiKandang.hewan.some(x => x.area);
  const baca = () => { const e = f.elements, v = n => Number(e[n].value); return { isi: v('isi'), lorong: v('lorong'), kandang: d.kandang.map((k, i) => ({ nama: e['nama' + i].value, panjang: v('panjang' + i), lebar: v('lebar' + i), baris: v('baris' + i), kolom: v('kolom' + i) })) }; };
  const hitung = () => { const x = baca(), n = jmlArea(x), kecil = new Set(isiKandang.hewan.filter(y => !y.sapi).map(y => y.kunci)).size; const u = x.kandang.map(k => ukuranArea(k, x.lorong, x.isi)), ok = u.every(y => y.l > 0 && isFinite(y.per));
    info.className = 'info' + (!ok || u.some(y => y.per < 1) ? ' salah' : ''); info.replaceChildren(h('b', null, n + ' area, muat ' + n * x.isi + ' ekor'), h('div', null, 'Domba dan kambing di kandang menurut pesanan: ' + kecil + ' ekor.'), ...(ok ? x.kandang.map((k, i) => h('div', null, k.nama + ': tiap area ' + koma(u[i].p) + ' × ' + koma(u[i].l) + ' m, ' + koma(u[i].per) + ' m² per ekor' + (u[i].per < 1 ? ' (sempit)' : ''))) : [h('div', null, 'Lorong terlalu lebar untuk kandangnya.')])); };
  const f = formulir('Atur pembagian area', 'Simpan', async () => { susunKandang(await panggil('aturKandang', baca())); dlg.close(); pesan('Pembagian area tersimpan'); },
    terisi && h('div.info.salah', null, 'Sudah ada hewan yang punya area. Bila jumlah area kandang pertama berubah, nomor area sesudahnya ikut bergeser dan nomor yang terpasang harus dicetak ulang.'),
    h('div.dua', null, bidang('Hewan per area', num('isi', d.isi, { min: 1, max: 50 })), bidang('Lebar lorong (m)', num('lorong', d.lorong, { min: 0, max: 10, step: 'any' }))),
    ...d.kandang.map((k, i) => h('fieldset.targetKelas.aturKandang', null, h('legend', null, 'Kandang ' + (i + 1)), bidang('Nama', h('input', { name: 'nama' + i, value: k.nama, maxlength: 30, required: true })), bidang('Panjang (m)', num('panjang' + i, k.panjang, { min: 1, max: 200, step: 'any' })), bidang('Lebar (m)', num('lebar' + i, k.lebar, { min: 1, max: 100, step: 'any' })), bidang('Jumlah baris', num('baris' + i, k.baris, { min: 1, max: 10 })), bidang('Area per baris', num('kolom' + i, k.kolom, { min: 1, max: 50 })))), info);
  f.addEventListener('input', hitung); hitung();
}
let nomorCetak = null;
function dialogNomor() {
  const n = jmlArea(isiKandang.peta);
  formulir('Cetak nomor area', 'Cetak', d => { const a = Number(d.dari), b = Number(d.sampai); if (a > b) throw new Error('Nomor awal lebih besar dari nomor akhir.'); nomorCetak = [a, b]; dlg.close(); siapkanNomor(); print(); }, h('p', null, 'Dua nomor per lembar A4, dipotong di tengah. Pasang di setiap area supaya terlihat dari lorong.'), h('div.dua', null, bidang('Dari area', h('input', { name: 'dari', type: 'number', min: 1, max: n, value: 1, required: true })), bidang('Sampai area', h('input', { name: 'sampai', type: 'number', min: 1, max: n, value: n, required: true }))));
}
function siapkanNomor() {
  if (!saya || tab !== 'kandang' || !nomorCetak || !isiKandang) return; $('#cetak')?.remove(); const [a, b] = nomorCetak;
  const l = daftarArea(isiKandang.peta).flatMap(({ k, area }) => area.map(n => [n, k.nama])).filter(([n]) => n >= a && n <= b), hal = []; for (let i = 0; i < l.length; i += 2) hal.push(l.slice(i, i + 2));
  document.body.append(h('div', { id: 'cetak' }, h('style', null, '@page{size:A4 portrait;margin:0}'), hal.map(x => h('div.halNomor', null, x.map(([n, nama]) => h('div.nomorArea', null, h('span', null, 'AREA'), h('b', null, n), h('small', null, nama)))))));
}
addEventListener('beforeprint', siapkanNomor); addEventListener('afterprint', () => { nomorCetak = null; });
