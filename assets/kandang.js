// Area kandang: letak setiap hewan, pembagian area, dan panggilan hewan lewat speaker di kandang.
// Speaker: satu perangkat di kandang menanyakan panggilan baru tiap 7 detik, lalu membacakannya satu per satu.
let isiKandang = null, siapaKandang = '', urutKandang = 0, cariKandang = '';
// Satu area bisa berisi beberapa kandang kecil. Nomornya gabungan area dan urutan kandang: 12-3 = area 12, kandang ke-3.
const PETAK_MAKS = 20, ISI_PETAK = 5, KUNCI_AREA = 'qurban-area-' + CFG.TAHUN;
const nomorKandang = (area, petak) => area ? area + (petak ? '-' + petak : '') : '', letakHewan = x => nomorKandang(x.area, x.petak);
const teksArea = x => !x || !x.area ? 'Area belum dicatat' : (x.petak ? 'Kandang ' : 'Area ') + letakHewan(x);
const jmlPetak = (peta, area) => Number((peta.khusus || {})[area]) || Number(peta.petak) || 1;
const namaUnit = x => x.patungan ? 'Sapi ' + x.kunci : 'ID#' + x.kunci, pemilikUnit = x => x.orang[0] + (x.orang.length > 1 ? ' dkk' : '');
const daftarArea = peta => { let n = 0; return peta.kandang.map(k => ({ k, area: Array.from({ length: k.baris * k.kolom }, () => ++n) })); };
const jmlArea = peta => peta.kandang.reduce((t, k) => t + k.baris * k.kolom, 0);

/* ---------- Dipakai di tab lain ---------- */
/** Dua kotak: nomor area dan nomor kandang di dalamnya. isiLain(area, petak) menghitung hewan lain di tempat itu. */
function kotakLetak(peta, x, wajib, isiLain, keterangan) {
  const maks = jmlArea(peta), a = h('input', { name: 'area', type: 'number', inputmode: 'numeric', min: 1, max: maks, required: wajib, value: x.area || '', oninput: () => ket() }), p = h('input', { name: 'petak', type: 'number', inputmode: 'numeric', min: 1, max: PETAK_MAKS, value: x.petak || '', oninput: () => ket() }), info = h('small', { role: 'status' });
  const ket = () => { const n = Number(a.value), m = Number(p.value), ada = n && n <= maks ? jmlPetak(peta, n) : 0; p.placeholder = ada > 1 ? '1 sampai ' + ada : ada ? '1' : ''; if (!n) return void (info.textContent = keterangan); if (n > maks) return void (info.textContent = 'Area hanya sampai ' + maks + '.');
    if (!m && ada > 1) return void (info.textContent = 'Area ' + n + ' punya ' + ada + ' kandang. Isi juga nomor kandangnya.'); const t = m || (x.sapi ? 0 : 1), lain = isiLain(n, t);
    info.textContent = (t ? 'Kandang ' : 'Area ') + nomorKandang(n, t) + (lain ? ' sudah berisi ' + lain + ' hewan lain' + (t && lain >= ISI_PETAK ? ', sudah penuh.' : '.') : ' masih kosong.') + (t > ada ? ' Menurut catatan, area ' + n + ' hanya punya ' + ada + ' kandang. Periksa lagi nomornya.' : ''); };
  ket(); return { isi: (n, m) => { a.value = n; p.value = m || ''; ket(); }, el: h('div', { style: 'display:grid;gap:6px' }, h('div.dua.letakDua', null, bidang('Nomor area', a), bidang('Nomor kandang', p)), info) };
}
/** Di form foto kandang. Tempat terakhir di HP ini ditawarkan, karena pemotretan biasanya berurutan. */
function bidangArea(p) {
  const peta = data.peta; if (!peta) return null; const maks = jmlArea(peta), sapi = /^sapi/i.test(p.kelas); let n = 0, m = 0; try { [n, m] = (localStorage.getItem(KUNCI_AREA) || '').split('-').map(Number); } catch (e) {} n = n || 0; m = m || 0;
  const lain = (a, t) => new Set(data.pesanan.filter(q => q.area === a && (!t || q.petak === t) && q.hewan && q.hewan !== p.hewan && q.status !== 'batal' && !q.hewan_diambil && !(q.kirim && q.kirim.status)).map(q => q.hewan)).size;
  const kotak = kotakLetak(peta, { area: p.area, petak: p.petak, sapi }, !sapi, lain, sapi ? 'Boleh dikosongkan bila sapinya di luar area kandang.' : 'Lihat nomor yang terpasang di kandang, misalnya 12-3. Area 1 sampai ' + maks + '.');
  const usul = !n || n > maks ? [] : [[n, m], m && m < jmlPetak(peta, n) ? [n, m + 1] : n < maks && [n + 1, m ? 1 : 0]].filter(u => u && nomorKandang(...u) !== letakHewan(p));
  return h('div.bidang', null, kotak.el, usul.length > 0 && h('div.baris', null, usul.map(([a, t]) => h('button.tbl.polos.kecil', { type: 'button', onclick: () => kotak.isi(a, t) }, nomorKandang(a, t) + (a === n && t === m ? ' (terakhir)' : '')))));
}
const ingatArea = (n, m) => { try { if (n) localStorage.setItem(KUNCI_AREA, nomorKandang(n, m)); } catch (e) {} };
/** Tombol yang meminta petugas kandang membawa hewannya. sesudah = memuat ulang daftar di tab pemanggil. */
function tombolHewan(kunci, sudah, sesudah) {
  return h('button.tbl.polos.kecil', { onclick: ev => sibuk(ev.currentTarget, 'Memanggil…', async () => { await mintaHewan(kunci); if (sesudah) await sesudah(); }) }, sudah ? '🐑 Panggil hewan lagi' : '🐑 Panggil hewan');
}
async function mintaHewan(kunci) {
  const r = await panggil('panggilHewan', { kunci }), x = r.panggil.find(y => y.kunci === kunci && y.status === 'diminta'); if (speakerHidup) terimaPanggil(r.panggil);
  if (isiKandang) Object.assign(isiKandang, r);
  if (!r.speaker) pesan('Permintaan tercatat, tetapi speaker kandang belum dinyalakan. Suaranya tidak terdengar.', 'salah'); else pesan('Dipanggil lewat speaker kandang' + (x && x.area ? ', ' + teksArea(x).toLowerCase() : '. Areanya belum dicatat'));
}

/* ---------- Speaker kandang ---------- */
let speakerHidup = false, speakerGagal = false, tungguUcap = [], sedangUcap = false, sedangDengar = false, panggilTerbaru = []; const didengar = new Map(), KUNCI_SPEAKER = 'qurban-speaker';
/** "Domba Super. Nomor seratus dua. Nama, Khotibul Umam. Di area dua puluh tiga." */
const teksHewan = x => [x.kelas + '. ' + (/^\d+$/.test(x.kunci) ? 'Nomor ' + terbilang(x.kunci) : 'Sapi patungan nomor ' + terbilang(x.kunci.replace(/\D/g, ''))) + '. Nama, ' + namaUcap(x.nama) + (x.jumlah > 1 ? ' dan kawan-kawan' : '') + '. ' + (x.area ? 'Di area ' + terbilang(x.area) + (x.petak ? ', kandang ' + terbilang(x.petak) : '') + '.' : 'Area belum dicatat.')];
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
  urutKandang++; isiKandang = Object.assign({}, isiKandang, d); data.peta = isiKandang.peta; const letak = {}; isiKandang.hewan.forEach(x => { letak[x.kunci] = x; }); data.pesanan.forEach(p => { if (p.hewan in letak) { p.area = letak[p.hewan].area; p.petak = letak[p.hewan].petak; } });
  const w = $('#wadahKandang'); if (w) { const y = scrollY; w.replaceChildren(...badanKandang()); scrollTo(0, y); }
}
async function muatKandang(w) { const no = ++urutKandang; try { const d = await panggil('dataKandang'); if (no === urutKandang) susunKandang(d); } catch (e) { if (e.kode === 'SESI') return keluar(); if (!isiKandang && w) w.replaceChildren(h('div.info.salah', null, e.message)); } }
setInterval(() => { const a = document.activeElement; if (saya && tab === 'kandang' && $('#wadahKandang') && !document.hidden && !dlg.open && !(a && a.tagName === 'INPUT')) muatKandang(); }, 15e3);
const cariUnit = t => { const c = t.trim().toLowerCase().replace(/^(id)?\s*#?\s*/, ''); if (!c) return []; if (/^\d+-\d+$/.test(c)) return isiKandang.hewan.filter(x => letakHewan(x) === c); return isiKandang.hewan.filter(x => /^\d+$/.test(c) ? x.ids.some(i => Number(i) === Number(c)) : x.kunci.toLowerCase() === c.replace(/[\s.]/g, '') || x.orang.some(o => o.toLowerCase().includes(c))); };
function barisPanggil(x) {
  const tandai = (ke, teks, kelas = '.polos') => h('button.tbl.kecil' + kelas, { onclick: ev => sibuk(ev.currentTarget, 'Menyimpan…', async () => susunKandang(await panggil('tandaiPanggil', { id_panggil: x.id_panggil, ke }))) }, teks);
  return h('div.antre1.panggil', null, h('div.nomorKecil', null, letakHewan(x) || '?'), h('div', null, h('b', null, x.kelas + (/^\d+$/.test(x.kunci) ? ' ID#' : ' ') + x.kunci), h('small', null, x.nama + (x.jumlah > 1 ? ' dkk' : '') + ' · ' + teksArea(x)), h('small', null, 'Diminta ' + tgl(x.waktu, 1).slice(-5) + (x.ulang ? ', dipanggil ' + (x.ulang + 1) + ' kali' : ''))),
    h('div.baris', null, tandai('dibawa', '✓ Sudah dibawa', ''), h('button.tbl.polos.kecil', { onclick: ev => sibuk(ev.currentTarget, 'Memanggil…', async () => { await mintaHewan(x.kunci); await muatKandang(); }) }, '🔊 Panggil ulang'), tandai('batal', 'Batalkan')));
}
function badanKandang() {
  const d = isiKandang, kelola = punya('admin', 'panitia'), minta = d.panggil.filter(x => x.status === 'diminta').sort((a, b) => new Date(a.waktu) - new Date(b.waktu)), dibawa = d.panggil.filter(x => x.status === 'dibawa').sort((a, b) => new Date(b.waktu_ubah) - new Date(a.waktu_ubah));
  const isi = {}; d.hewan.forEach(x => { if (x.area) (isi[x.area] = isi[x.area] || []).push(x); }); const belum = d.hewan.filter(x => !x.area), n = jmlArea(d.peta), hasil = h('div', { style: 'display:grid;gap:10px' });
  const cari = () => { const l = cariUnit(cariKandang); hasil.replaceChildren(...(!cariKandang.trim() ? [] : !l.length ? [h('p', null, 'Tidak ada di kandang. Mungkin sudah disembelih, dikirim, atau diambil.')] : l.slice(0, 8).map(x => barisUnit(x, true)))); }; cari();
  const petak = no => { const l = isi[no] || [], s = !l.length ? 'kosong' : l.length > d.peta.isi ? 'lebih' : l.length === d.peta.isi ? 'penuh' : 'ada'; return h('button.areaSel.' + s, { 'aria-label': 'Area ' + no + ', ' + l.length + ' dari ' + d.peta.isi + ' hewan', onclick: () => dialogArea(no) }, h('b', null, no), h('small', null, l.length + '/' + d.peta.isi)); };
  return [h('section.kartu', null, h('h2', null, 'Panggilan hewan'), minta.length ? minta.map(barisPanggil) : h('p', null, 'Tidak ada hewan yang sedang diminta.'), dibawa.length > 0 && h('details', null, h('summary', null, dibawa.length + ' sudah dibawa'), h('ul.anggota', { style: 'margin-top:10px' }, dibawa.map(x => h('li', null, x.kelas + (/^\d+$/.test(x.kunci) ? ' ID#' : ' ') + x.kunci + ' ' + x.nama, h('small', null, 'Pukul ' + tgl(x.waktu_ubah, 1).slice(-5)))))), kotakSpeaker()),
    h('section.kartu', null, h('h2', null, 'Cari hewan'), bidang('Nomor ID, kode sapi, nama, atau nomor kandang', h('input', { type: 'search', value: cariKandang, placeholder: 'Contoh: 102, SE1, atau 12-3', oninput: ev => { cariKandang = ev.target.value; cari(); } })), hasil),
    h('section.kartu', null, h('div', null, h('h2', null, 'Denah area'), h('small', null, n + ' area, muat ' + n * d.peta.isi + ' ekor. Terisi ' + (d.hewan.length - belum.length) + ' ekor.' + (d.hewan.some(x => x.area && !x.petak && !x.sapi) ? ' ' + d.hewan.filter(x => x.area && !x.petak && !x.sapi).length + ' ekor belum punya nomor kandang.' : '') + ' Ketuk area untuk melihat atau mengisi.')),
      h('div.denah', null, daftarArea(d.peta).map(({ k, area }, i) => [i > 0 && h('div.jeda', null, i === 1 ? '🔊 Speaker' : ''), h('div', null, h('b', null, k.nama), h('small', null, ' area ' + area[0] + ' sampai ' + area[area.length - 1]), h('div.petakArea', { style: '--kolom:' + k.kolom }, area.map(petak)))])),
      h('div.baris', null, kelola && h('button.tbl.polos.kecil', { onclick: formPeta }, 'Atur pembagian area'), h('button.tbl.polos.kecil', { onclick: () => formPetak() }, 'Jumlah kandang'), h('button.tbl.polos.kecil', { onclick: dialogNomor }, 'Cetak nomor'), kelola && belum.length < d.hewan.length && h('button.tbl.polos.kecil', { onclick: () => { const b = h('button.tbl.bahaya', { onclick: () => sibuk(b, 'Mengosongkan…', async () => { susunKandang(await panggil('bagiArea', { kosongkan: true })); dlg.close(); pesan('Semua area dikosongkan'); }) }, 'Ya, kosongkan'); dialog('Kosongkan semua area', h('p', null, 'Catatan area ' + (d.hewan.length - belum.length) + ' hewan dihapus. Fotonya tetap ada.'), b); } }, 'Kosongkan semua'))),
    h('section.kartu', null, h('h2', null, belum.length ? belum.length + ' hewan belum punya area' : 'Semua hewan sudah punya area'), belum.length > 0 && h('small', null, 'Areanya diisi saat memotret di kandang (menu Foto hewan), atau langsung di sini.'),
      kelola && belum.some(x => !x.sapi) && h('div.baris', null, h('button.tbl.polos.kecil', { onclick: () => { const b = h('button.tbl', { onclick: () => sibuk(b, 'Membagi…', async () => { const r = await panggil('bagiArea', {}); susunKandang(r); dlg.close(); pesan(r.dibagi + ' hewan sudah dibagi ke area'); }) }, 'Bagi sekarang'); dialog('Bagi area otomatis', h('p', null, belum.filter(x => !x.sapi).length + ' domba dan kambing diisikan ke area yang masih longgar, urut jenis lalu nomor ID, ' + d.peta.isi + ' ekor per area, lalu ke kandang di dalamnya. Sesudah itu hewannya harus benar-benar ditempatkan sesuai daftar.'), h('p', null, 'Pakai ini bila hewan belum ditempatkan. Bila sudah ada di kandang, isi areanya saat memotret. Sapi tidak ikut dibagi.'), b); } }, 'Bagi otomatis')),
      belum.slice(0, 20).map(x => barisUnit(x)), belum.length > 20 && h('small', null, 'Dan ' + (belum.length - 20) + ' lagi. Pakai kotak Cari hewan.'))].filter(Boolean);
}
function barisUnit(x, lengkap) {
  return h('div.garis.unitSembelih', null, h('div', null, h('b', null, namaUnit(x) + ' ' + pemilikUnit(x)), h('small', null, x.kelas + ' · ' + teksArea(x))), h('div.baris', null, h('button.tbl.kecil' + (x.area ? '.polos' : ''), { onclick: () => formPindah(x) }, x.area ? 'Pindah' : 'Isi area'), lengkap && dikelola(x.pengelolaan) && tombolHewan(x.kunci, false, () => muatKandang())));
}
const simpanArea = async (kunci, area, petak) => susunKandang(await panggil('simpanArea', { kunci, area, petak: petak || '' }));
const isiTempat = kecuali => (a, t) => isiKandang.hewan.filter(y => y.area === a && (!t || y.petak === t) && y.kunci !== kecuali).length;
function formPindah(x) {
  const kotak = kotakLetak(isiKandang.peta, x.area ? { sapi: x.sapi } : x, true, isiTempat(x.kunci), 'Lihat nomor yang terpasang di kandang, misalnya 12-3.');
  formulir(namaUnit(x) + ' ' + pemilikUnit(x), 'Simpan', async d => { await simpanArea([x.kunci], Number(d.area), Number(d.petak)); const y = isiKandang.hewan.find(z => z.kunci === x.kunci) || {}; ingatArea(y.area, y.petak); dlg.close(); pesan(namaUnit(x) + ' di ' + teksArea(y).toLowerCase()); }, h('p', null, x.kelas + ' · ' + teksArea(x)), h('b', null, x.area ? 'Pindah ke' : 'Ditempatkan di'), kotak.el);
}
function dialogArea(no, buka) {
  const peta = isiKandang.peta, l = isiKandang.hewan.filter(x => x.area === no), jml = Math.max(jmlPetak(peta, no), ...l.map(x => x.petak || 0)), tanpa = l.filter(x => !x.petak);
  const pilih = pilihan('petak', Array.from({ length: jml }, (_, i) => [i + 1, 'Kandang ' + nomorKandang(no, i + 1) + ' (' + l.filter(x => x.petak === i + 1).length + ' ekor)']), buka || (Array.from({ length: jml }, (_, i) => i + 1).find(i => !l.some(x => x.petak === i)) || 1));
  const b = h('button.tbl', null, 'Masukkan'), f = h('form', { style: 'display:grid;gap:10px', onsubmit: ev => { ev.preventDefault(); sibuk(b, 'Menyimpan…', async () => {
    const kata = f.elements.id.value.split(/[,;\n]+|\s+/).filter(Boolean), kunci = kata.map(t => { const x = isiKandang.hewan.find(y => /^\d+$/.test(t.replace(/^(id)?#/i, '')) ? y.ids.some(i => Number(i) === Number(t.replace(/^(id)?#/i, ''))) : y.kunci.toLowerCase() === t.toLowerCase()); if (!x) throw new Error(t + ' tidak ada di kandang.'); return x.kunci; }), m = Number(pilih.value);
    if (!kunci.length) throw new Error('Isi nomor ID hewannya.'); await simpanArea(kunci, no, m); ingatArea(no, m); dialogArea(no, m); pesan('Tersimpan di kandang ' + nomorKandang(no, m)); }); } });
  f.append(h('b', null, 'Tambah hewan'), bidang('Ke kandang', pilih), bidang('Nomor ID di kalung', h('input', { name: 'id', autocomplete: 'off', placeholder: 'Contoh: 12, 13, 14' }), 'Boleh beberapa sekaligus, dipisah koma.'), b);
  const baris = x => h('div.garis.unitSembelih', null, h('div', null, h('b', null, namaUnit(x) + ' ' + pemilikUnit(x)), h('small', null, x.kelas)), h('div.baris', null, h('button.tbl.polos.kecil', { onclick: () => formPindah(x) }, 'Pindah'), h('button.tbl.polos.kecil', { onclick: ev => sibuk(ev.currentTarget, 'Menyimpan…', async () => { await simpanArea([x.kunci], 0); dialogArea(no); }) }, 'Keluarkan')));
  const kandang = (nama, y) => h('div.isiPetak', null, h('div.baris', { style: 'justify-content:space-between' }, h('b', null, nama), h('small' + (y.length > ISI_PETAK ? '.minus' : ''), null, y.length ? y.length + ' ekor' + (y.length > ISI_PETAK ? ', lebih dari ' + ISI_PETAK : '') : 'Kosong')), y.map(baris));
  dialog('Area ' + no, h('div.baris', { style: 'justify-content:space-between' }, h('small', null, l.length + ' dari ' + peta.isi + ' ekor, ' + jml + ' kandang'), h('button.tbl.polos.kecil', { onclick: () => formPetak(no) }, 'Ubah jumlah kandang')), Array.from({ length: jml }, (_, i) => kandang('Kandang ' + nomorKandang(no, i + 1), l.filter(x => x.petak === i + 1))), tanpa.length > 0 && kandang('Nomor kandang belum dicatat', tanpa), f);
}
/** Jumlah kandang kecil di dalam satu area, atau di beberapa area berurutan sekaligus. */
function formPetak(no) {
  const n = jmlArea(isiKandang.peta), nomor = (name, value) => h('input', { name, type: 'number', inputmode: 'numeric', min: 1, max: n, required: true, value });
  formulir('Jumlah kandang tiap area', 'Simpan', async d => { susunKandang(await panggil('aturPetak', { dari: d.dari, sampai: d.sampai, jumlah: d.jumlah })); pesan('Jumlah kandang tersimpan'); d.dari === d.sampai ? dialogArea(Number(d.dari)) : dlg.close(); },
    h('p', null, 'Satu kandang bisa untuk satu ekor, atau 2 sampai ' + ISI_PETAK + ' ekor domba dan kambing. Nomornya gabungan area dan urutan, misalnya 12-1, 12-2, dan 12-3.'), h('div.dua', null, bidang('Dari area', nomor('dari', no || 1)), bidang('Sampai area', nomor('sampai', no || n))),
    bidang('Kandang di setiap area', h('input', { name: 'jumlah', type: 'number', inputmode: 'numeric', min: 1, max: PETAK_MAKS, required: true, value: jmlPetak(isiKandang.peta, no || 1) })));
}
/** Ukuran satu area dari ukuran kandang. Satu lorong melayani dua baris. */
function ukuranArea(k, lorong, isi) { const p = k.panjang / k.kolom, l = (k.lebar - lorong * Math.max(1, Math.floor(k.baris / 2))) / k.baris; return { p, l, luas: p * l, per: p * l / isi }; }
function formPeta() {
  const d = isiKandang.peta, koma = n => (Math.round(n * 100) / 100).toLocaleString('id-ID'), num = (nama, v, atr) => h('input', Object.assign({ name: nama, type: 'number', inputmode: 'decimal', required: true, value: v }, atr)), info = h('div.info', { role: 'status' }), terisi = isiKandang.hewan.some(x => x.area);
  const baca = () => { const e = f.elements, v = n => Number(e[n].value); return { isi: v('isi'), petak: v('petak'), lorong: v('lorong'), kandang: d.kandang.map((k, i) => ({ nama: e['nama' + i].value, panjang: v('panjang' + i), lebar: v('lebar' + i), baris: v('baris' + i), kolom: v('kolom' + i) })) }; };
  const hitung = () => { const x = baca(), n = jmlArea(x), kecil = new Set(isiKandang.hewan.filter(y => !y.sapi).map(y => y.kunci)).size; const u = x.kandang.map(k => ukuranArea(k, x.lorong, x.isi)), ok = u.every(y => y.l > 0 && isFinite(y.per));
    info.className = 'info' + (!ok || u.some(y => y.per < 1) ? ' salah' : ''); info.replaceChildren(h('b', null, n + ' area, muat ' + n * x.isi + ' ekor'), h('div', null, 'Domba dan kambing di kandang menurut pesanan: ' + kecil + ' ekor.'), ...(ok ? x.kandang.map((k, i) => h('div', null, k.nama + ': tiap area ' + koma(u[i].p) + ' × ' + koma(u[i].l) + ' m, ' + koma(u[i].per) + ' m² per ekor' + (u[i].per < 1 ? ' (sempit)' : ''))) : [h('div', null, 'Lorong terlalu lebar untuk kandangnya.')])); };
  const f = formulir('Atur pembagian area', 'Simpan', async () => { susunKandang(await panggil('aturKandang', baca())); dlg.close(); pesan('Pembagian area tersimpan'); },
    terisi && h('div.info.salah', null, 'Sudah ada hewan yang punya area. Bila jumlah area kandang pertama berubah, nomor area sesudahnya ikut bergeser dan nomor yang terpasang harus dicetak ulang.'),
    h('div.dua', null, bidang('Hewan per area', num('isi', d.isi, { min: 1, max: 50 })), bidang('Kandang per area', num('petak', d.petak || 1, { min: 1, max: PETAK_MAKS }), 'Area yang jumlahnya berbeda diatur lewat Jumlah kandang.'), bidang('Lebar lorong (m)', num('lorong', d.lorong, { min: 0, max: 10, step: 'any' }))),
    ...d.kandang.map((k, i) => h('fieldset.targetKelas.aturKandang', null, h('legend', null, 'Kandang ' + (i + 1)), bidang('Nama', h('input', { name: 'nama' + i, value: k.nama, maxlength: 30, required: true })), bidang('Panjang (m)', num('panjang' + i, k.panjang, { min: 1, max: 200, step: 'any' })), bidang('Lebar (m)', num('lebar' + i, k.lebar, { min: 1, max: 100, step: 'any' })), bidang('Jumlah baris', num('baris' + i, k.baris, { min: 1, max: 10 })), bidang('Area per baris', num('kolom' + i, k.kolom, { min: 1, max: 50 })))), info);
  f.addEventListener('input', hitung); hitung();
}
let nomorCetak = null;
function dialogNomor() {
  const n = jmlArea(isiKandang.peta), jenis = pilihan('jenis', [['kandang', 'Nomor kandang, 4 per lembar A4'], ['area', 'Nomor area, 2 per lembar A4']], 'kandang');
  formulir('Cetak nomor', 'Cetak', d => { const a = Number(d.dari), b = Number(d.sampai); if (a > b) throw new Error('Nomor awal lebih besar dari nomor akhir.'); nomorCetak = [a, b, d.jenis]; dlg.close(); siapkanNomor(); print(); }, bidang('Yang dicetak', jenis), h('p', null, 'Potong mengikuti garis putus-putus. Pasang di setiap kandang supaya terlihat dari lorong. Jumlah kandang diambil dari catatan tiap area.'), h('div.dua', null, bidang('Dari area', h('input', { name: 'dari', type: 'number', min: 1, max: n, value: 1, required: true })), bidang('Sampai area', h('input', { name: 'sampai', type: 'number', min: 1, max: n, value: n, required: true }))));
}
function siapkanNomor() {
  if (!saya || tab !== 'kandang' || !nomorCetak || !isiKandang) return; $('#cetak')?.remove(); const [a, b, jenis] = nomorCetak, kecil = jenis === 'kandang', per = kecil ? 4 : 2;
  const l = daftarArea(isiKandang.peta).flatMap(({ k, area }) => area.map(n => [n, k.nama])).filter(([n]) => n >= a && n <= b).flatMap(([n, nama]) => kecil ? Array.from({ length: jmlPetak(isiKandang.peta, n) }, (_, i) => [nomorKandang(n, i + 1), 'Area ' + n + ', kandang ke-' + (i + 1)]) : [[String(n), nama]]), hal = []; for (let i = 0; i < l.length; i += per) hal.push(l.slice(i, i + per));
  document.body.append(h('div', { id: 'cetak' }, h('style', null, '@page{size:A4 portrait;margin:0}'), hal.map(x => h('div.halNomor' + (kecil ? '.empat' : ''), null, x.map(([n, nama]) => h('div.nomorArea', null, h('span', null, kecil ? 'KANDANG' : 'AREA'), h('b', { style: kecil && 'font-size:' + Math.min(130, Math.floor(440 / n.length)) + 'pt' }, n), h('small', null, nama)))))));
}
addEventListener('beforeprint', siapkanNomor); addEventListener('afterprint', () => { nomorCetak = null; });
