// Persiapan hari H: papan sapi patungan (siapa berbagi sapi yang mana) dan rekap jumlah hewan serta bungkusan daging.
const saringSapi = { kelas: '', isi: '' }, pilihSapi = new Set();
const bagianSapi = p => p.utuh ? 7 : 1;
// Satu jenis sapi: kelompok menurut kodenya (SI2), dan pequrban yang belum punya kelompok.
function susunSapi(kelas) {
  const ini = INISIAL[kelas], peta = new Map(), lepas = [];
  data.pesanan.filter(p => p.status !== 'batal' && p.kelas === kelas).sort((a, b) => a.id - b.id).forEach(p => {
    const k = kodeSapi(p.grup);
    if (!k || k[0] !== ini) { if (!p.utuh) lepas.push(p); return; }
    if (!peta.has(k[1])) peta.set(k[1], { no: k[1], kode: ini + k[1], anggota: [], isi: 0 });
    const g = peta.get(k[1]); g.anggota.push(p); g.isi += bagianSapi(p);
  });
  const grup = [...peta.values()].filter(g => g.anggota.some(p => !p.utuh)).sort((a, b) => a.no - b.no);
  return { kelas, grup, lepas, bagian: lepas.length + grup.reduce((t, g) => t + g.anggota.filter(p => !p.utuh).length, 0) };
}
const semuaSapi = () => data.kelas.filter(k => k.slot_per_ekor > 1).map(k => susunSapi(k.kelas)).filter(x => x.bagian);
function teksKurang() {
  const l = semuaSapi().flatMap(x => { const k = data.kelas.find(y => y.kelas === x.kelas); return x.grup.filter(g => g.isi < 7).map(g => '- *' + g.kode + '* (' + x.kelas + '): kurang ' + (7 - g.isi) + ' orang, ' + rp(k.harga_per_slot) + ' per orang'); });
  return l.length ? '*Sapi patungan yang masih kurang peserta*\n\n' + l.join('\n') : '';
}
function tabSapi() {
  const s = saringSapi, atur = punya('admin', 'panitia'), wadah = h('div', { style: 'display:grid;gap:14px' });
  const ada = new Set(data.pesanan.filter(p => p.status !== 'batal').map(p => p.id)); [...pilihSapi].forEach(id => ada.has(id) || pilihSapi.delete(id));
  const orangSapi = p => h('li', null, h(atur && !p.utuh ? 'label.cek' : 'div', null, atur && !p.utuh && h('input', { type: 'checkbox', checked: pilihSapi.has(p.id), onchange: ev => { ev.target.checked ? pilihSapi.add(p.id) : pilihSapi.delete(p.id); isiDaftar(); } }),
    h('span', null, 'ID#' + p.id + ' ' + p.nama_pequrban, h('small', null, [p.utuh && '1 ekor utuh', p.nama_sales, p.waktu_label && 'sudah dikalungi'].filter(Boolean).join(' · ')))));
  const petakSapi = g => h('div.kartu.sapi1' + (g.isi === 7 ? '.penuh' : ''), null, h('div.baris', { style: 'justify-content:space-between' }, h('b', null, g.kode), h('span', null, g.isi > 7 ? 'Kelebihan ' + (g.isi - 7) : g.isi === 7 ? 'Penuh' : 'Kurang ' + (7 - g.isi))),
    h('div.slot', { role: 'img', 'aria-label': g.isi + ' dari 7 bagian terisi' }, Array.from({ length: 7 }, (_, i) => h('i' + (i < g.isi ? '.isi1' : '')))), h('ul.anggota', null, g.anggota.map(orangSapi)));
  const bagianKelas = x => {
    const terpilih = [...x.lepas, ...x.grup.flatMap(g => g.anggota)].filter(p => pilihSapi.has(p.id)), n = terpilih.length;
    const muat = g => g.isi + terpilih.filter(p => !g.anggota.includes(p)).length <= 7;
    const grup = x.grup.filter(g => s.isi !== 'kurang' || g.isi !== 7), kurang = x.grup.reduce((t, g) => t + Math.max(0, 7 - g.isi), 0);
    if (s.isi === 'kurang' && !grup.length && !x.lepas.length) return null;
    const ke = pilihan('ke', [['', 'Pilih tujuan'], ...x.grup.map(g => [g.kode, g.kode + ' (' + g.isi + ' dari 7)', !muat(g) || terpilih.every(p => g.anggota.includes(p))]), ['baru', 'Sapi baru', n > 7], ...(terpilih.some(p => !x.lepas.includes(p)) ? [['lepas', 'Keluarkan dari sapi']] : [])], '', { 'aria-label': 'Pindahkan ke' });
    const b = h('button.tbl', { onclick: () => ke.value ? sibuk(b, 'Menyimpan…', async () => { const r = await panggil('aturSapi', { ids: terpilih.map(p => p.id), ke: ke.value }); terpilih.forEach(p => pilihSapi.delete(p.id)); await selesai(r.kode ? n + ' pequrban masuk ke ' + r.kode : n + ' pequrban dikeluarkan dari sapinya'); }) : pesan('Pilih dulu sapi tujuannya', 'salah') }, 'Pindahkan ' + n);
    return h('section.kartu', null, h('div', null, h('h2', null, x.kelas), h('small', null, [x.bagian + ' pequrban patungan', x.grup.length + ' sapi', kurang && 'kurang ' + kurang + ' orang', x.lepas.length && x.lepas.length + ' belum dibagi'].filter(Boolean).join(' · '))),
      x.lepas.length > 0 && h('div.info', null, h('b', null, 'Belum dibagi ke sapi'), h('ul.anggota', null, x.lepas.map(p => { const li = orangSapi(p), minta = [p.grup && 'Digabung dengan: ' + p.grup, p.catatan && 'Catatan: ' + p.catatan].filter(Boolean).join(' · '); if (minta) li.querySelector('small').after(h('small', null, minta)); return li; }))),
      grup.length > 0 && h('div.petakSapi', null, grup.map(petakSapi)),
      n > 0 && h('div.aksiSapi', null, h('b', null, n + ' dipilih'), ke, b, h('button.tbl.polos', { onclick: () => { terpilih.forEach(p => pilihSapi.delete(p.id)); isiDaftar(); } }, 'Batal')));
  };
  function isiDaftar() {
    const semua = semuaSapi(), l = semua.filter(x => !s.kelas || x.kelas === s.kelas).map(bagianKelas).filter(Boolean);
    wadah.replaceChildren(...(l.length ? l : [h('div.kartu.kosong', null, semua.length ? 'Tidak ada yang cocok dengan pilihan ini.' : 'Belum ada pesanan sapi patungan.')]));
  }
  isiDaftar();
  const ubah = k => ev => { s[k] = ev.target.value; isiDaftar(); };
  return [h('div.kartu', null, h('div.baris', { style: 'justify-content:space-between' }, h('h2', null, 'Pembagian sapi patungan'), h('button.tbl.kecil', { onclick: dialogKelompok }, 'Lembar kelompok'),
      h('button.tbl.polos.kecil', { onclick: async () => { const t = teksKurang(); if (!t) return pesan('Tidak ada sapi yang kurang peserta'); try { await navigator.clipboard.writeText(t); pesan('Daftar kekurangan disalin, siap ditempel di WhatsApp'); } catch (e) { prompt('Salin teks ini:', t); } } }, 'Salin daftar kekurangan')),
    h('p', null, atur ? 'Centang pequrban, lalu pilih sapinya. Kode sapi juga tampil di halaman pequrban dan label kalung.' : 'Sapi yang masih kurang peserta bisa Anda tawarkan. Pembagiannya diatur panitia.')),
    h('div.kartu.saringKalung', null, bidang('Jenis sapi', pilihan('', [['', 'Semua'], ...data.kelas.filter(k => k.slot_per_ekor > 1).map(k => k.kelas)], s.kelas, { onchange: ubah('kelas') })),
      bidang('Tampilkan', pilihan('', [['', 'Semua sapi'], ['kurang', 'Belum penuh saja']], s.isi, { onchange: ubah('isi') }))), wadah];
}

/* ===== Rekap persiapan ===== */
// "3kg Daging + 5 bungkus" menjadi { paha, kg, bungkus }. null bila ada tulisan yang tidak dikenali, supaya dihitung petugas dan tidak hilang diam-diam.
function uraiDaging(t) {
  const o = { paha: 0, kg: 0, bungkus: 0 };
  for (const b of t.trim().split(/\s*(?:&|\+|,(?!\d)|\bdan\b)\s*/i)) {
    const m = /^(\d+(?:[.,]\d+)?)\s*(?:(paha)(?:\s+belakang)?|(kg)(?:\s+daging)?|(bungkus)(?:\s+kupon)?)$/i.exec(b); if (!m) return null;
    o[(m[2] || m[3] || m[4]).toLowerCase()] += Number(m[1].replace(',', '.'));
  }
  return o;
}
function hitungRekap() {
  const aktif = data.pesanan.filter(p => p.status !== 'batal'), cara = Object.keys(KELOLA);
  const hewan = data.kelas.map(k => {
    const l = aktif.filter(p => p.kelas === k.kelas), per = Object.fromEntries(cara.map(c => [c, l.filter(p => p.utuh && p.pengelolaan === c).length])), bagian = l.filter(p => !p.utuh).length;
    const patungan = bagian ? Math.max(Math.ceil(bagian / 7), susunSapi(k.kelas).grup.length) : 0; per.panitia += patungan;
    return { kelas: k.kelas, per, bagian, patungan, jumlah: cara.reduce((t, c) => t + per[c], 0) };
  }).filter(x => x.jumlah);
  const daging = ['Domba dan kambing', 'Sapi'].map(nama => ({ nama, orang: 0, paha: 0, kg: 0, bungkus: 0, sedekah: 0 })), pilih = new Map(), manual = [], kosong = [];
  aktif.filter(p => dikelola(p.pengelolaan)).sort((a, b) => a.id - b.id).forEach(p => {
    const d = daging[/^sapi/i.test(p.kelas) ? 1 : 0], t = (p.request_daging || '').trim(); if (!t) return kosong.push(p);
    if (/^disedekahkan semua\.?$/i.test(t)) { d.sedekah++; return; }
    const u = uraiDaging(t); if (!u) return manual.push(p);
    d.orang++; d.paha += u.paha; d.kg += u.kg; d.bungkus += u.bungkus; const k = d.nama + '|' + t; pilih.set(k, (pilih.get(k) || 0) + 1);
  });
  return { hewan, cara, daging, pilih: [...pilih].map(([k, n]) => [...k.split('|'), n]).sort((a, b) => a[0].localeCompare(b[0]) || b[2] - a[2]), manual, kosong };
}
const angka = n => n ? n.toLocaleString('id-ID') : '-';
/** Perkiraan isi bungkus dari berat hidup hewan yang dikelola Al-Hanif, lalu dikurangi permintaan pequrban. */
function hitungTaksir(r) {
  const t = data.taksir, jenis = k => /^sapi/i.test(k) ? 'sapi' : 'domba', baris = r.hewan.map(x => { const ekor = x.per.panitia + x.per.sendiri, berat = t.berat[x.kelas] || 0; return { kelas: x.kelas, jenis: jenis(x.kelas), ekor, berat, kg: ekor * berat * t[jenis(x.kelas)] / 100 }; }).filter(x => x.ekor);
  const jumlah = [['sapi', 'Sapi', r.daging[1]], ['domba', 'Domba dan kambing', r.daging[0]]].map(([j, nama, d]) => { const kg = baris.reduce((a, x) => a + (x.jenis === j ? x.kg : 0), 0), minta = d.kg + d.bungkus * t.bungkus_kg; return { j, nama, kg, minta, sisa: kg - minta, paha: d.paha }; }).filter(x => x.kg || x.minta);
  return { baris, jumlah, tanpa: baris.filter(x => !x.berat).map(x => x.kelas), bungkus: kg => Math.max(0, Math.floor(kg / t.bungkus_kg + 1e-6)) };
}
function kartuTaksir(r, cetak) {
  if (!data.taksir) return null; const t = data.taksir, x = hitungTaksir(r); if (!x.baris.length) return null; const n = k => k.toLocaleString('id-ID', { maximumFractionDigits: 1 }), b = kg => x.bungkus(kg).toLocaleString('id-ID'), paha = x.jumlah.reduce((a, y) => a + y.paha, 0);
  const tbl = (kepala, baris) => h('div.gulir', null, h('table.rekap', null, h('thead', null, h('tr', null, kepala.map((k, i) => h('th' + (i ? '.angka' : ''), null, k)))), h('tbody', null, baris.map(l => h('tr', null, l.map((y, i) => h('td' + (i ? '.angka' : ''), null, y)))))));
  return h('section.kartu', null, h('div.baris', { style: 'justify-content:space-between' }, h('h2', null, 'Perkiraan jumlah bungkus'), !cetak && punya('admin', 'panitia') && h('button.tbl.polos.kecil', { onclick: formTaksir }, 'Atur perkiraan')),
    tbl(['Jenis', 'Ekor', 'Hasil', 'Bungkus'], x.baris.map(y => [h('span', null, y.kelas, h('small', null, y.berat ? 'Hidup ' + n(y.berat) + ' kg per ekor' : 'Berat hidup belum diisi')), y.ekor, y.berat ? n(y.kg) + ' kg' : '-', y.berat ? b(y.kg) : '-'])),
    tbl(['Dalam bungkus', ...x.jumlah.map(y => y.nama)], [['Perkiraan hasil', ...x.jumlah.map(y => b(y.kg))], ['Permintaan pequrban', ...x.jumlah.map(y => n(y.minta / t.bungkus_kg))], [h('b', null, 'Sisa untuk warga'), ...x.jumlah.map(y => h('b', null, y.sisa < 0 ? 'Kurang ' + n(-y.sisa / t.bungkus_kg) : b(y.sisa)))]]),
    x.tanpa.length > 0 && h('div.info.salah', null, 'Berat hidup belum diketahui: ' + x.tanpa.join(', ') + '. Hasilnya belum ikut dihitung.'),
    h('small', null, 'Perkiraan kasar: ' + n(t.sapi) + '% berat hidup sapi serta ' + n(t.domba) + '% berat hidup domba dan kambing menjadi isi bungkus, tanpa tulang. Satu bungkus ' + n(t.bungkus_kg) + ' kg. Setelah beberapa hewan ditimbang, sesuaikan persennya dengan hasil nyata.' + (paha ? ' Permintaan ' + paha + ' paha belakang belum dikurangkan.' : '') + (r.manual.length + r.kosong.length ? ' Permintaan yang kosong atau perlu dihitung sendiri juga belum dikurangkan.' : '')));
}
function formTaksir() {
  const t = data.taksir, ang = (nama, nilai, maks) => h('input', { name: nama, inputmode: 'decimal', autocomplete: 'off', maxlength: 7, value: nilai ? String(Math.round(nilai * 10) / 10).replace('.', ',') : '', placeholder: maks }), l = data.kelas.filter(k => k.kelas in t.berat);
  formulir('Atur perkiraan bungkus', 'Simpan', async d => { await panggil('aturTaksir', { sapi: d.sapi, domba: d.domba, berat: Object.fromEntries(l.map((k, i) => [k.kelas, d['b' + i]])) }); await selesai('Perkiraan tersimpan'); },
    h('p', null, 'Persen adalah bagian berat hidup yang menjadi isi bungkus: daging, tetelan, dan jeroan, tanpa tulang.'), h('div.dua', null, bidang('Hasil sapi (%)', ang('sapi', t.sapi, '40')), bidang('Hasil domba dan kambing (%)', ang('domba', t.domba, '35'))),
    h('p', null, 'Berat hidup per ekor (kg). Kosongkan untuk mengikuti daftar harga.'), h('div.dua', null, l.map((k, i) => bidang(k.kelas, ang('b' + i, t.berat[k.kelas], 'kg')))));
}
function isiRekap(cetak) {
  const r = hitungRekap(), jml = (l, f) => l.reduce((t, x) => t + f(x), 0), judulCara = { panitia: 'Sembelih panitia', sendiri: 'Sembelih sendiri', kirim: 'Dikirim', ambil: 'Diambil' };
  const tbl = (kepala, baris, kaki) => h('div.gulir', null, h('table.rekap', null, h('thead', null, h('tr', null, kepala.map((k, i) => h('th' + (i ? '.angka' : ''), null, k)))), h('tbody', null, baris.map(b => h('tr', null, b.map((x, i) => h('td' + (i ? '.angka' : ''), null, i ? angka(x) : x))))), kaki && h('tfoot', null, h('tr', null, kaki.map((x, i) => h('td' + (i ? '.angka' : ''), null, i ? angka(x) : x))))));
  const orang = l => h('ul.anggota', null, l.map(p => h('li', null, 'ID#' + p.id + ' ' + p.nama_pequrban, h('small', null, p.kelas + (p.request_daging ? ' · ' + p.request_daging : '')))));
  const pat = r.hewan.filter(x => x.bagian);
  return [h('section.kartu', null, h('h2', null, 'Jumlah hewan (ekor)'), tbl(['Jenis', ...r.cara.map(c => judulCara[c]), 'Jumlah'], r.hewan.map(x => [x.kelas, ...r.cara.map(c => x.per[c]), x.jumlah]), ['Jumlah', ...r.cara.map(c => jml(r.hewan, x => x.per[c])), jml(r.hewan, x => x.jumlah)]),
      pat.length > 0 && h('small', null, 'Termasuk sapi patungan: ' + pat.map(x => x.kelas + ' ' + x.bagian + ' orang untuk ' + x.patungan + ' ekor' + (x.patungan * 7 - x.bagian ? ' (kurang ' + (x.patungan * 7 - x.bagian) + ')' : '')).join(', ') + '.')),
    h('section.kartu', null, h('h2', null, 'Bungkusan daging untuk pequrban'), tbl(['Hewan', 'Pequrban', 'Paha belakang', 'Daging (kg)', 'Bungkus', 'Disedekahkan'], r.daging.map(d => [d.nama, d.orang, d.paha, d.kg, d.bungkus, d.sedekah]), ['Jumlah', ...['orang', 'paha', 'kg', 'bungkus', 'sedekah'].map(k => jml(r.daging, d => d[k]))]),
      h('small', null, 'Hanya hewan yang dikelola Al-Hanif. Daging untuk warga, tamu, dan panitia belum termasuk.'),
      r.manual.length > 0 && h('div.info', null, h('b', null, r.manual.length + ' permintaan perlu dihitung sendiri'), h('small', { style: 'display:block' }, 'Tulisannya bebas, jadi belum masuk jumlah di atas.'), orang(r.manual)),
      r.kosong.length > 0 && h('div.info', null, h('b', null, r.kosong.length + ' pequrban belum mengisi permintaan daging'), orang(r.kosong))),
    kartuTaksir(r, cetak),
    r.pilih.length > 0 && h('section.kartu', null, h('h2', null, 'Rincian isi bungkusan'), tbl(['Permintaan', 'Pequrban'], r.pilih.map(([n, t, j]) => [h('span', null, t, h('small', null, n)), j])))].filter(Boolean);
}
function siapkanRekap() {
  if (!saya || tab !== 'rekap') return; $('#cetak')?.remove();
  document.body.append(h('div', { id: 'cetak' }, h('style', null, '@page{size:A4 portrait;margin:12mm}'), h('div.cetakRekap', null, h('h1', null, 'Rekap persiapan qurban ' + saya.tahun), h('p', null, 'Data ' + tgl(waktuMuat, 1) + ' WIB'), isiRekap(true))));
}
addEventListener('beforeprint', siapkanRekap);
function tabRekap() {
  if (!data.pesanan.some(p => p.status !== 'batal')) return [h('div.kartu.kosong', null, 'Rekap muncul setelah ada pesanan.')];
  return [h('div.kartu', null, h('div.baris', { style: 'justify-content:space-between' }, h('h2', null, 'Rekap persiapan hari H'), h('button.tbl', { onclick: () => { siapkanRekap(); print(); } }, 'Cetak')), h('p', null, 'Dihitung dari semua pesanan yang tidak dibatalkan, termasuk yang belum lunas.')), ...isiRekap()];
}

/* ===== Waktu tutup form pequrban, di tab Harga dan stok ===== */
function kartuForm() {
  const f = data.form; if (!f) return null;
  const lewat = f.dibuka && f.tutup && !f.terbuka;
  return h('div.kartu', null, h('div.baris', { style: 'justify-content:space-between' }, h('div', null, h('b', null, 'Form pequrban ' + (f.terbuka ? 'dibuka' : 'ditutup')), h('small', { style: 'display:block' }, !f.dibuka ? 'Ditutup oleh Admin.' : f.tutup ? (lewat ? 'Tertutup sendiri sejak ' : 'Tertutup sendiri pada ') + tgl(f.tutup, 1) + ' WIB.' : 'Belum ada waktu tutup.')),
    punya('admin') && h('button.tbl.polos.kecil', { onclick: () => {
      const w = h('input', { name: 'tutup', type: 'datetime-local', value: f.tutup ? new Date(+new Date(f.tutup) + 7 * 36e5).toISOString().slice(0, 16) : '' });
      const x = formulir('Form pequrban', 'Simpan', async d => { await panggil('aturForm', { dibuka: x.elements.dibuka.checked, tutup: d.tutup }); await selesai('Pengaturan form tersimpan'); },
        h('label.cek', null, h('input', { type: 'checkbox', name: 'dibuka', checked: f.dibuka }), 'Form menerima pesanan'), bidang('Tutup sendiri pada (WIB)', w, 'Kosongkan bila belum ditentukan. Waktunya tampil di form.'),
        h('p', null, 'Setelah ditutup, sales dan panitia tetap bisa menambah pesanan lewat panel.'));
    } }, 'Atur')));
}
