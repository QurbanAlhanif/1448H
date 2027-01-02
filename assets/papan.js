// Papan pantau penyembelihan untuk layar TV, dibuka tanpa masuk akun lewat alamat berkode dari Kendali hari H.
// Daftar yang tidak muat di layar TV berganti halaman sendiri. Di HP daftarnya digulir biasa.
(() => {
  const isi = $('#isi'), kode = new URLSearchParams(location.search).get('p') || '', lebar = matchMedia('(min-width:900px)'), GANTI = 12e3, MUAT = 30e3;
  const TAHAP_PAPAN = ['Dikuliti', 'Dicacah', 'Ditimbang'], jam = w => w ? tgl(w, 1).slice(-5).replace(':', '.') : '', langkah = x => x.tahap.filter(Boolean).length;
  let d = null, waktu = 0, gagal = '', putaran = 0, kolom = [];
  const sebut = x => x.patungan ? 'Sapi ' + x.kunci : 'ID#' + x.kunci;
  const terakhir = x => [...x.tahap].reverse().find(Boolean) || (x.sembelih && x.sembelih.waktu) || '';
  const baris = (x, teks, siap) => h('li' + (siap ? '.siap' : ''), null, h('b.kodePapan', null, sebut(x)), h('div', null, x.orang.length ? h('span', null, x.orang.join(', ')) : x.patungan && h('span', null, x.jumlah + ' pequrban'), h('small', null, x.kelas)), h('span.ketPapan', null, teks));
  /** Tahap setelah sembelih baru dipakai di papan bila panitia memang mencatatnya; kalau tidak, hewan dianggap selesai saat disembelih. */
  function susun() {
    const pakai = d.unit.some(langkah), tuntas = x => x.siap || !!x.sembelih && (!pakai || langkah(x) === 6), belum = d.unit.filter(x => !x.sembelih && !x.siap), proses = d.unit.filter(x => x.sembelih && !tuntas(x)), selesai = d.unit.filter(tuntas), baru = (a, b) => new Date(terakhir(b) || 0) - new Date(terakhir(a) || 0);
    const kini = x => { const n = langkah(x); return !n ? 'Disembelih' + (terakhir(x) ? ' ' + jam(terakhir(x)) : '') : n % 2 ? TAHAP_PAPAN[(n - 1) / 2] + ' sejak ' + jam(terakhir(x)) : 'Selesai ' + TAHAP_PAPAN[n / 2 - 1].toLowerCase() + ' ' + jam(terakhir(x)); };
    return { pakai, sudah: d.unit.length - belum.length, kolom: [pakai && ['Sedang dikerjakan', proses.sort(baru).map(x => baris(x, kini(x))), 'Belum ada.'], ['Berikutnya', belum.map(x => baris(x, x.jam ? 'Perkiraan ' + x.jam.replace(':', '.') : 'Menunggu')), 'Semua hewan sudah disembelih. Alhamdulillah.'],
      [pakai ? 'Selesai' : 'Sudah disembelih', selesai.sort((a, b) => b.siap - a.siap || baru(a, b)).map(x => baris(x, x.siap ? 'Daging siap' : terakhir(x) ? 'Selesai ' + jam(terakhir(x)) : 'Selesai', x.siap)), 'Belum ada.']].filter(Boolean) };
  }
  function gambar() {
    if (!d) return isi.replaceChildren(h('p.kosong', { role: 'status' }, gagal || 'Memuat papan pantau…'));
    const s = susun(), maju = (nama, n, dari, kls = '') => h('div' + kls, null, h('span', null, nama), h('p', null, h('b', null, n), ' dari ' + dari), h('div.palang', { role: 'progressbar', 'aria-label': nama, 'aria-valuemin': 0, 'aria-valuemax': dari, 'aria-valuenow': n }, h('i', { style: 'width:' + Math.round(dari ? n / dari * 100 : 0) + '%' })));
    const jenis = (nama, sapi) => { const l = d.unit.filter(x => x.sapi === sapi); return l.length > 0 && maju(nama, l.filter(x => x.sembelih || x.siap).length, l.length); };
    const panggil = [...d.antre.S.map(n => [n, 'tempat sapi']), ...d.antre.D.map(n => [n, 'tempat domba dan kambing'])];
    kolom = s.kolom.map(([judul, l, kosong]) => { const hal = h('small'), ul = h('ul', null, l.length ? l : h('li.kosongPapan', null, kosong)); return { ul, hal, l, el: h('section', null, h('h2', null, judul, h('span', null, l.length), hal), ul) }; });
    isi.replaceChildren(...[d.unit.length ? h('div.majuPapan', null, maju('Sudah disembelih', s.sudah, d.unit.length, '.utama'), jenis('Sapi', true), jenis('Domba dan kambing', false), s.pakai && TAHAP_PAPAN.map((t, i) => maju('Selesai ' + t.toLowerCase(), d.unit.filter(x => x.tahap[i * 2 + 1]).length, d.unit.length))) : '',
      panggil.length > 0 && h('div.panggilPapan', { role: 'status' }, h('span', null, 'Silakan menuju tempat penyembelihan'), panggil.map(([n, t]) => h('div', null, h('b', null, n), h('small', null, t)))),
      d.unit.length ? h('div.kolomPapan', null, kolom.map(k => k.el)) : h('p.kosong', null, 'Belum ada hewan yang disembelih di Al-Hanif.'),
      h('footer', { role: 'status', class: gagal ? 'putus' : '' }, gagal ? gagal + ' Yang tampil adalah data pukul ' + jam(waktu) + '.' : 'Data pukul ' + jam(waktu) + ', diperbarui sendiri.')].filter(Boolean));
    bagi();
  }
  /** Membagi tiap kolom menjadi halaman setinggi layar, lalu menampilkan halaman menurut putaran. */
  function bagi() {
    kolom.forEach(k => {
      k.l.forEach(x => { x.hidden = false; }); k.hal.textContent = ''; if (!lebar.matches || !k.l.length) return;
      const maks = k.ul.clientHeight, hal = [[]], atas = k.l.map(x => x.offsetTop), bawah = k.l.map((x, i) => atas[i] + x.offsetHeight); let awal = atas[0];
      k.l.forEach((x, i) => { if (bawah[i] - awal > maks && hal[hal.length - 1].length) { hal.push([]); awal = atas[i]; } hal[hal.length - 1].push(x); });
      const n = putaran % hal.length; if (hal.length > 1) k.hal.textContent = 'Halaman ' + (n + 1) + ' dari ' + hal.length; k.l.forEach(x => { x.hidden = !hal[n].includes(x); });
    });
  }
  let sibukMuat = false;
  async function muat() {
    if (sibukMuat) return; sibukMuat = true;
    try { d = await panggil('lihatPapan', { kode }); waktu = d.waktu; gagal = ''; }
    catch (e) { if (e.kode === 'HILANG') d = null; gagal = e.kode === 'JARINGAN' ? 'Internet terputus.' : e.message; }
    finally { sibukMuat = false; } gambar();
  }
  const detik = () => { const w = new Date(); $('#jam').replaceChildren(h('b', null, jam(w)), h('small', null, w.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Asia/Jakarta' }))); };
  let nyala = null; const jaga = async () => { try { if (!document.hidden && navigator.wakeLock && !nyala) { nyala = await navigator.wakeLock.request('screen'); nyala.addEventListener('release', () => { nyala = null; }); } } catch (e) { nyala = null; } };
  const penuh = $('#penuh'); penuh.hidden = !document.documentElement.requestFullscreen; penuh.addEventListener('click', () => document.documentElement.requestFullscreen().catch(() => {})); document.addEventListener('fullscreenchange', () => { penuh.hidden = !!document.fullscreenElement; });
  detik(); setInterval(detik, 5e3); jaga(); muat(); setInterval(() => { if (!document.hidden) muat(); jaga(); }, MUAT);
  setInterval(() => { putaran++; bagi(); }, GANTI); document.addEventListener('visibilitychange', () => { if (!document.hidden) { muat(); jaga(); } });
  addEventListener('resize', bagi); if (document.fonts) document.fonts.ready.then(bagi);
})();
