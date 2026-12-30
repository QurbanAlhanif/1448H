// Form pendaftaran petugas panel dan halaman statusnya. PIN dibuat sendiri oleh pendaftar. Kode pendaftaran diingat di HP ini.
(async () => {
  const isi = $('#isi'), KUNCI = 'qurban-petugas-' + CFG.TAHUN, cari = new URLSearchParams(location.search), kodeUrl = cari.get('t') || ''; let kode = kodeUrl;
  const PILIHAN = Object.keys(INFO_PERAN).filter(k => !PERAN_KHUSUS.includes(k)), simpan = v => { try { v ? localStorage.setItem(KUNCI, v) : localStorage.removeItem(KUNCI); } catch (e) {} };
  if (!kode) try { kode = localStorage.getItem(KUNCI) || ''; } catch (e) {}
  const tombolInfo = teks => h('button.tbl.polos', { type: 'button', onclick: () => bukaInfoPeran([], PILIHAN) }, teks);
  async function status() {
    const r = await panggil('statusPetugas', { kode }), cek = h('button.tbl', null, 'Periksa lagi'), jadi = r.status === 'disetujui'; cek.onclick = () => sibuk(cek, 'Memeriksa…', status);
    isi.replaceChildren(h('section.kartu', null, h('h1', null, 'Pendaftaran petugas ' + r.tahun),
      h('div.info' + (r.status === 'ditolak' || r.status === 'nonaktif' ? '.salah' : ''), { role: 'status' }, { menunggu: 'Pendaftaran sudah masuk dan menunggu persetujuan Admin. Anda belum bisa masuk ke panel.', disetujui: 'Alhamdulillah, akun Anda sudah aktif. Masuk dengan username ini dan PIN yang Anda buat.', ditolak: 'Pendaftaran ini belum disetujui. Silakan hubungi Admin.', nonaktif: 'Akun ini sedang dinonaktifkan. Silakan hubungi Admin.' }[r.status]),
      h('div', null, h('small', { style: 'display:block' }, 'Nama'), h('b', null, r.nama)), h('div', null, h('small', { style: 'display:block' }, 'Username'), h('b', null, r.username)),
      h('div', null, h('small', { style: 'display:block' }, jadi ? 'Peran' : 'Tugas yang diusulkan'), h('b', null, r.peran.map(k => NAMA_PERAN[k] || k).join(', '))),
      jadi ? h('a.tbl', { href: 'panel.html' }, 'Masuk ke panel') : r.status === 'menunggu' && cek,
      h('button.tbl.polos', { type: 'button', onclick: () => bukaInfoPeran(r.peran, jadi ? undefined : PILIHAN) }, 'Lihat penjelasan peran'),
      h('button.tbl.polos', { type: 'button', onclick: () => { simpan(''); kode = ''; history.replaceState(null, '', 'daftar.html'); formDaftar(); } }, 'Daftarkan orang lain')));
  }
  async function formDaftar() {
    let d; try { d = await panggil('infoPetugas'); } catch (e) { return isi.replaceChildren(h('div.info.salah', { role: 'alert' }, e.message)); }
    if (!d.buka) return isi.replaceChildren(h('div.kartu', null, h('h1', null, 'Pendaftaran petugas ' + d.tahun), h('p', null, 'Pendaftaran sedang ditutup. Silakan hubungi Admin.'), h('p', null, 'Sudah punya akun? ', h('a', { href: 'panel.html' }, 'Masuk ke panel'))));
    const ref = acak(), b = h('button.tbl', null, 'Kirim pendaftaran'), pin = (name, a) => h('input', { name, type: 'password', required: true, minlength: 6, maxlength: 40, autocomplete: 'new-password', autocapitalize: 'none', ...a });
    const f = h('form.kartu', { onsubmit: ev => { ev.preventDefault(); sibuk(b, 'Mengirim…', async () => {
      const x = isian(f), minat = [...f.querySelectorAll('[name=minat]:checked')].map(c => c.value);
      if (!minat.length) throw new Error('Pilih minimal satu tugas.'); if (x.pin.trim() !== x.ulang.trim()) throw new Error('PIN dan pengulangannya tidak sama.');
      kode = (await panggil('daftarPetugas', { nama: x.nama, no_wa: x.no_wa, username: x.username, pin: x.pin.trim(), minat: minat.join(','), catatan: x.catatan, situs_web: x.situs_web, ref_klien: ref })).kode;
      simpan(kode); history.replaceState(null, '', 'daftar.html?t=' + kode); await status(); scrollTo(0, 0); }); } },
      h('h1', null, 'Daftar petugas qurban ' + d.tahun), h('p', null, 'Untuk panitia yang perlu masuk ke panel. Akun aktif setelah disetujui Admin. Relawan lapangan tidak memerlukan akun.'),
      bidang('Nama lengkap', h('input', { name: 'nama', required: true, minlength: 3, maxlength: 60, autocomplete: 'name' })),
      bidang('Nomor WhatsApp', h('input', { name: 'no_wa', type: 'tel', required: true, placeholder: '081234567890', autocomplete: 'tel' }), 'Pakai nomor Anda sendiri. Admin mencocokkannya sebelum menyetujui.'),
      h('fieldset.pilihPeran', null, h('legend', null, 'Tugas yang diinginkan'), h('small', null, 'Boleh lebih dari satu. Peran akhirnya ditetapkan Admin.'), tombolInfo('Lihat penjelasan setiap peran'), PILIHAN.map(k => centangPeran('minat', k, false))),
      bidang('Username', h('input', { name: 'username', required: true, minlength: 3, maxlength: 20, autocomplete: 'username', autocapitalize: 'none', spellcheck: 'false', placeholder: 'contoh: ahmad', oninput: ev => { ev.target.value = ev.target.value.toLowerCase().replace(/[^a-z0-9._]/g, ''); } }), 'Huruf kecil atau angka, 3 sampai 20, tanpa spasi.'),
      bidang('Buat PIN', pin('pin'), 'Minimal 6 karakter, boleh huruf dan angka. Jangan memakai PIN bank atau ATM.'), bidang('Ulangi PIN', pin('ulang')),
      h('label.cek', null, h('input', { type: 'checkbox', onchange: ev => ['pin', 'ulang'].forEach(k => { f.elements[k].type = ev.target.checked ? 'text' : 'password'; }) }), 'Tampilkan PIN'),
      bidang('Catatan untuk Admin', h('input', { name: 'catatan', maxlength: 200, placeholder: 'Contoh: kode sales, atau nama tim' }), 'Boleh dikosongkan.'),
      h('input.perangkap', { name: 'situs_web', tabindex: -1, autocomplete: 'off', 'aria-hidden': 'true' }), b, h('p', null, 'Sudah punya akun? ', h('a', { href: 'panel.html' }, 'Masuk ke panel')));
    isi.replaceChildren(f);
  }
  if (kode) try { return await status(); } catch (e) { if (e.kode !== 'HILANG') return isi.replaceChildren(h('div.info.salah', { role: 'alert' }, e.message)); simpan(''); kode = ''; }
  formDaftar();
})();
