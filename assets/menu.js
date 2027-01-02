// Menu panel di samping kiri. Di layar lebar menu tetap tampil dan bisa diciutkan; di HP menu muncul dari kiri di atas halaman.
// Submenu terbuka ke bawah dan menggeser menu lainnya. Hanya satu submenu yang terbuka (akordeon). Yang terbuka dan posisi gulirnya tetap diingat selama halaman ini terbuka.
const Menu = (() => {
  const lebar = matchMedia('(min-width:1100px)'), badan = document.body, terbuka = new Set(); let laci = false, tabLama = '', masuk = false;
  let ciut = false; try { ciut = localStorage.getItem('qurban-menu') === 'ciut'; } catch (e) {}
  const butir = (teks, atr, ...isi) => h('button.butir', Object.assign({ type: 'button' }, atr), h('span', null, teks), ...isi);
  const angka = n => n > 0 && h('i.angkaMenu', { 'aria-label': n + ' menunggu' }, n);

  // Warna tema
  const namaTema = h('small'), warna = h('div.warnaTema', { role: 'group', 'aria-label': 'Warna tema' }, Object.entries(TEMA).map(([k, [n, w]]) => h('button', { type: 'button', 'data-t': k, title: n, 'aria-label': n, onclick: () => { try { localStorage.setItem('qurban-tema', k); } catch (e) {} pasangTema(k); tandaiTema(); } }, h('span', { style: 'background:' + w }, k === 'gelap' && '☾'))));
  const tandaiTema = () => { const kini = document.documentElement.dataset.tema; namaTema.textContent = TEMA[kini][0]; warna.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.t === kini))); };

  // Akun Saya: isi tombol Menu yang lama
  const pasang = butir('Pasang aplikasi', { hidden: true }); tombolPasang.push(pasang);
  const isiAkun = h('div.subMenu', null, h('div', { id: 'akun', hidden: true }, butir('Pedoman panitia', { id: 'btnPedoman' }), butir('Log aktivitas', { id: 'btnLog', hidden: true }), butir('Penjelasan peran', { id: 'btnPeran' }), butir('Ganti PIN', { id: 'btnPin' })), pasang, butir('Tentang aplikasi', { id: 'btnTentang' }), butir('Keluar', { id: 'btnKeluar' }));
  const indukAkun = h('button.butir.induk', { type: 'button', onclick: () => lipat('Akun Saya', indukAkun, isiAkun) }, h('span', null, 'Akun Saya', h('span', { id: 'profil', hidden: true }, h('small', { id: 'siapa' }), h('small', { id: 'peran' }))));

  const daftar = h('div', { id: 'daftarMenu' }), cari = h('div', { id: 'cariFitur', hidden: true });
  const samping = h('nav', { id: 'menuSamping', 'aria-label': 'Menu panel' }, cari, h('div.temaMenu', null, h('div', null, 'Warna tema ', namaTema), warna), daftar, h('div.akunMenu', null, indukAkun, isiAkun));
  const jumlah = h('i.angkaMenu', { hidden: true }), tombol = h('button.tbl.kecil.tombolMenu', { type: 'button', 'aria-controls': 'menuSamping', onclick: () => atur(!tampak()) }, h('span.garis3', { 'aria-hidden': 'true' }), 'Menu', jumlah);
  const tirai = h('div.tiraiMenu', { onclick: () => atur(false) });
  document.querySelector('.kop>div').prepend(tombol); document.querySelector('.kop').after(samping, tirai);

  const tetap = () => lebar.matches && masuk, tampak = () => tetap() ? !ciut : laci;
  function segar() {
    badan.classList.toggle('menuTetap', tetap() && !ciut); badan.classList.toggle('menuLaci', !tetap() && laci); tombol.setAttribute('aria-expanded', String(tampak())); $('#isi').inert = !tetap() && laci;
  }
  function atur(ya) {
    if (tetap()) { ciut = !ya; try { localStorage.setItem('qurban-menu', ya ? 'buka' : 'ciut'); } catch (e) {} } else { laci = ya; if (!ya) bersihkanCari(); }
    segar();
  }
  const bersihkanCari = () => { const k = cari.querySelector('input'); if (k && k.value) siapkanCari(samping); };
  function lipat(nama, induk, isi) {
    const ya = !terbuka.has(nama), atas = induk.getBoundingClientRect().top; terbuka.clear(); if (ya) terbuka.add(nama);
    samping.querySelectorAll('.induk').forEach(x => { const buka = ya && x === induk; x.setAttribute('aria-expanded', String(buka)); x.nextElementSibling.hidden = !buka; });
    samping.scrollTop += induk.getBoundingClientRect().top - atas; // menu yang diketuk tidak bergeser walaupun submenu di atasnya tertutup
    if (ya) { isi.scrollIntoView({ block: 'nearest' }); induk.scrollIntoView({ block: 'nearest' }); }
  }
  function pilih(k) { tab = k; gambar(); scrollTo(0, 0); if (!tetap()) { atur(false); tombol.focus({ preventScroll: true }); } bersihkanCari(); window.gerakGanti?.(); }

  /** Dipanggil setiap panel digambar. t = tab milik akun ini, tunggu = jumlah yang menunggu di tiap tab. */
  function susun(t, tunggu) {
    const baru = !masuk; masuk = true;
    if (baru) { terbuka.clear(); tabLama = ''; }
    const fokus = daftar.contains(document.activeElement) && document.activeElement.dataset.k;
    const satu = ([k, n]) => h('button.butir', { type: 'button', 'data-k': k, 'aria-current': k === tab && 'page', onclick: () => pilih(k) }, h('span', { id: { foto: 'tabFoto', timbang: 'tabTimbang' }[k] }, tunggu[k] ? n.replace(/ \(\d+\)$/, '') : n), angka(tunggu[k]));
    if (t.length <= 7) daftar.replaceChildren(...t.map(satu));
    else {
      const grup = GRUP_TAB.map(([nama, isiG]) => [nama, isiG.map(k => t.find(x => x[0] === k)).filter(Boolean)]).filter(g => g[1].length), kini = grup.find(g => g[1].some(x => x[0] === tab));
      if (tab !== tabLama && kini) { terbuka.clear(); terbuka.add(kini[0]); aturAkun(); } tabLama = tab;
      daftar.replaceChildren(...grup.map(g => {
        if (g[1].length === 1) return satu(g[1][0]);
        const buka = terbuka.has(g[0]), isi = h('div.subMenu', { hidden: !buka }, g[1].map(satu));
        const induk = h('button.butir.induk' + (g === kini ? '.kini' : ''), { type: 'button', 'data-k': 'grup ' + g[0], 'aria-expanded': String(buka), onclick: () => lipat(g[0], induk, isi) }, h('span', null, g[0]), angka(g[1].reduce((j, [k]) => j + (tunggu[k] || 0), 0)));
        return h('div', null, induk, isi);
      }));
    }
    if (fokus) [...daftar.querySelectorAll('button')].find(b => b.dataset.k === fokus)?.focus({ preventScroll: true });
    const semua = Object.values(tunggu).reduce((a, b) => a + b, 0); jumlah.hidden = !semua; jumlah.textContent = semua; jumlah.setAttribute('aria-label', semua + ' menunggu');
    if (baru) { aturAkun(); siapkanCari(samping); segar(); }
  }
  /** Sebelum masuk hanya ada warna tema dan Tentang aplikasi, jadi judul Akun Saya tidak diperlukan. */
  function aturAkun() { indukAkun.hidden = $('#btnKeluar').hidden = !masuk; const ya = terbuka.has('Akun Saya'); indukAkun.setAttribute('aria-expanded', String(ya)); isiAkun.hidden = masuk && !ya; }
  function keluar() { masuk = laci = false; terbuka.clear(); daftar.replaceChildren(); cari.replaceChildren(); cari.hidden = true; jumlah.hidden = true; aturAkun(); segar(); }

  isiAkun.addEventListener('click', e => { if (e.target.closest('.butir') && !tetap()) atur(false); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && !tetap() && laci && !dlg.open) { atur(false); tombol.focus(); } });
  lebar.addEventListener('change', () => { laci = false; segar(); });
  tandaiTema(); aturAkun(); segar(); siapkanPasang();
  return { susun, keluar, pilih };
})();
