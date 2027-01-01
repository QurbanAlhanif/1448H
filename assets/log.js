// Halaman log aktivitas untuk Super Admin dan akun berperan Pemantau log. Memakai akun dan sesi yang sama dengan panel. Hanya membaca.
(() => {
  const isi = $('#isi'), saring = { rentang: '7', siapa: '', jenis: '', cari: '' }; let l = [], lanjut = 0, orang = [], urut = 0;
  const RENTANG = [['hari', 'Hari ini'], ['kemarin', 'Kemarin'], ['7', '7 hari terakhir'], ['30', '30 hari terakhir'], ['semua', 'Semua']];
  window.keluar = () => { urut++; Sesi.simpan(''); l = []; masuk(); };
  function masuk(ket) {
    isi.className = 'sempit'; const b = h('button.tbl', null, 'Masuk'), f = h('form.kartu', { onsubmit: ev => { ev.preventDefault(); sibuk(b, 'Memeriksa…', async () => { const d = isian(f), r = await panggil('masuk', { username: d.username.trim(), pin: d.pin.trim(), alat: /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent) ? 'HP' : 'Komputer' }); Sesi.simpan(r.token); await buka(r.profil); }); } },
      h('h1', null, 'Log aktivitas'), h('p', null, 'Masuk dengan akun panel Anda.'), ket && h('div.info.salah', { role: 'alert' }, ket), bidang('Username', h('input', { name: 'username', required: true, autocomplete: 'username', autocapitalize: 'none' })), bidang('PIN', h('input', { name: 'pin', type: 'password', required: true, autocomplete: 'current-password', autocapitalize: 'none' })), b);
    isi.replaceChildren(f);
  }
  async function buka(saya) {
    Sesi.peran(saya.peran);
    if (!saya.peran.some(r => r === 'superadmin' || r === 'log')) { isi.className = 'sempit'; return isi.replaceChildren(h('div.kartu', null, h('h1', null, 'Log aktivitas'), h('p', null, 'Akun ' + saya.nama + ' tidak punya akses ke halaman ini. Minta Super Admin menambahkan peran Pemantau log.'), h('div.baris', null, h('a.tbl', { href: 'panel.html' }, 'Buka panel'), h('button.tbl.polos', { onclick: keluar }, 'Ganti akun')))); }
    isi.className = 'lebar'; const wadah = h('div', { id: 'daftarLog', 'aria-live': 'polite', style: 'display:grid;gap:12px' }), siapa = h('span'); let tunda;
    const muat = async (tambah) => {
      const no = ++urut; if (!tambah) wadah.replaceChildren(h('p.kosong', null, 'Memuat…'));
      try { const r = await panggil('dataLog', Object.assign({ sebelum_baris: tambah ? lanjut : 0 }, saring)); if (no !== urut) return; l = tambah ? l.concat(r.baris) : r.baris; lanjut = r.lanjut; if (!orang.length) { orang = r.orang; siapa.replaceChildren(pilihan('', [['', 'Semua orang'], ...orang.map(o => [o.username, o.nama])], saring.siapa, { 'aria-label': 'Nama', onchange: ubah('siapa') })); } gambar(); }
      catch (e) { if (no !== urut) return; if (e.kode === 'SESI') return keluar(); if (tambah) throw e; wadah.replaceChildren(h('div.info.salah', { role: 'alert' }, e.message)); }
    };
    const ubah = k => ev => { saring[k] = ev.target.value; clearTimeout(tunda); tunda = setTimeout(() => muat(), k === 'cari' ? 500 : 0); };
    function gambar() {
      const lagi = h('button.tbl.polos', { onclick: () => sibuk(lagi, 'Memuat…', () => muat(true)) }, l.length ? 'Tampilkan yang lebih lama' : 'Cari di catatan yang lebih lama');
      wadah.replaceChildren(l.length ? h('small', null, l.length + ' catatan' + (lanjut ? ', masih ada yang lebih lama' : '')) : h('div.kartu.kosong', null, lanjut ? 'Belum ketemu di catatan terbaru.' : 'Tidak ada catatan yang cocok.'),
        l.length ? h('div.bingkai.tumpuk', null, h('table.log', null, h('thead', null, h('tr', null, ['Waktu', 'Nama', 'Kegiatan', 'Data', 'Keterangan'].map(k => h('th', null, k)))), h('tbody', null, l.map(baris)))) : '', lanjut ? lagi : '');
    }
    isi.replaceChildren(h('div.judulHal', null, h('div', null, h('h1', null, 'Log aktivitas'), h('p', null, 'Masuk, keluar, dan setiap perubahan data. Melihat data saja tidak dicatat.')), h('div.baris', null, h('button.tbl.polos.kecil', { onclick: ev => sibuk(ev.currentTarget, 'Memuat…', () => muat()) }, 'Perbarui'), h('a.tbl.polos.kecil', { href: 'panel.html' }, 'Panel'), h('button.tbl.polos.kecil', { onclick: keluar }, 'Keluar'))),
      h('div.kartu.saringLog', null, h('input', { type: 'search', placeholder: 'Cari nama, ID, atau kegiatan', 'aria-label': 'Cari', maxlength: 80, value: saring.cari, oninput: ubah('cari') }), pilihan('', RENTANG, saring.rentang, { 'aria-label': 'Rentang waktu', onchange: ubah('rentang') }), siapa, pilihan('', [['', 'Semua kegiatan'], ['akses', 'Masuk dan keluar'], ['kerja', 'Pekerjaan']], saring.jenis, { 'aria-label': 'Jenis', onchange: ubah('jenis') })), wadah);
    orang = []; siapa.append(pilihan('', [['', 'Semua orang']], '', { 'aria-label': 'Nama', disabled: true })); await muat();
  }
  // Nilai yang berupa data JSON ditulis ulang supaya mudah dibaca.
  const rapi = s => { let v; try { v = JSON.parse(s); } catch (e) { return /^[{[]/.test(s) ? s.replace(/[{}[\]"]/g, '').replace(/,(\w+:)/g, ', $1').replace(/(\w+):/g, '$1: ').replace(/_/g, ' ') : s; } return v && typeof v === 'object' ? teks(v) : s; };
  const teks = v => v === null || v === undefined || v === '' ? 'kosong' : Array.isArray(v) ? v.map(teks).join('; ') : typeof v === 'object' ? Object.entries(v).map(([k, x]) => k.replace(/_/g, ' ') + ': ' + teks(x)).join(', ') : v === true ? 'ya' : v === false ? 'tidak' : String(v);
  function baris(o) {
    const a = rapi(o.sebelum), b = rapi(o.sesudah), ket = !a || a === b ? b : !b ? a : a + ' → ' + b, data = o.pesanan ? (o.id === o.pesanan ? '' : o.id + ', ') + 'ID#' + o.pesanan + ' ' + o.pequrban : o.id, warna = { 'gagal masuk': '.BATAL', masuk: '.LUNAS', 'buka panel': '.LUNAS' }[o.aksi] || '';
    return h('tr', null, h('td', { 'data-l': 'Waktu' }, tgl(o.waktu, 1)), h('td', { 'data-l': 'Nama' }, h('span', null, h('b', null, o.nama), o.nama !== o.pengguna && h('small', null, o.pengguna))), h('td', { 'data-l': 'Kegiatan' }, h('span', null, h('span' + (warna ? '.tanda' + warna : ''), null, o.aksi.charAt(0).toUpperCase() + o.aksi.slice(1)), o.uji && h('small', null, 'Ujicoba'))), h('td' + (data ? '' : '.nihil'), { 'data-l': 'Data' }, data || '-'),
      h('td' + (ket ? '' : '.nihil'), { 'data-l': 'Keterangan' }, h('div', null, h('span', null, ket.length > 220 ? ket.slice(0, 220) + '…' : ket || '-'), (o.sebelum && o.sesudah || ket.length > 220) && h('details', null, h('summary', null, 'Rincian'), h('dl', null, [['Baris di tab Log', String(o.baris)], ['Sebelum', a], ['Sesudah', b]].map(([k, v]) => [h('dt', null, k), h('dd', null, v || '-')]))))));
  }
  (async () => { if (!Sesi.ambil()) return masuk(); try { await buka(await panggil('saya')); } catch (e) { if (e.kode === 'SESI') { Sesi.simpan(''); return masuk(); } isi.replaceChildren(h('div.info.salah', { role: 'alert' }, e.message)); } })();
})();
