// Halaman antrean sembelih untuk pekurban, dibuka dari QR di lokasi. Tiketnya diingat di HP ini dan diperbarui tiap 30 detik.
(async () => {
  const isi = $('#isi'), cari = new URLSearchParams(location.search), KUNCI = 'qurban-antrean-' + CFG.TAHUN, q = cari.get('q') || '';
  let tiket = []; const data = {}, semula = {};
  try { tiket = JSON.parse(localStorage.getItem(KUNCI) || '[]').filter(t => /^[a-z0-9]{12}$/.test(t)); } catch (e) {}
  const simpan = () => { try { localStorage.setItem(KUNCI, JSON.stringify(tiket)); } catch (e) {} };
  const tambah = t => { if (/^[a-z0-9]{12}$/.test(t || '') && !tiket.includes(t)) { tiket.push(t); simpan(); } };
  tambah(cari.get('t'));
  const petak = h('div', { style: 'display:grid;gap:16px' }), wadahForm = h('div');
  const KATA = a => ({ menunggu: a.depan === 0 ? 'Anda berikutnya. Mohon bersiap di tempat penyembelihan.' : a.depan <= 2 ? a.depan + ' antrean lagi. Mohon bersiap di tempat penyembelihan.' : a.depan + ' antrean lagi sebelum Anda', dipanggil: 'Giliran Anda! Silakan ke tempat penyembelihan ' + a.tempat + '.', selesai: 'Sudah selesai. Semoga Allah menerima qurban Anda.', lewat: 'Nomor Anda sudah dipanggil tetapi belum hadir. Silakan hubungi petugas antrean.', batal: 'Antrean ini sudah dibatalkan.' })[a.status];
  const kartu = a => h('section.kartu.tiketAntre', null, h('small', null, 'Nomor antrean ' + a.tempat), h('div.nomorAntre', null, a.nomor), h('div.info' + (a.status === 'dipanggil' ? '.giliran' : a.status === 'lewat' ? '.salah' : ''), { role: 'status' }, KATA(a)),
    h('div', null, h('b', null, a.sebutan + ' ' + a.nama), h('small', { style: 'display:block' }, 'ID#' + a.id + ' · ' + a.kelas + ' · ' + (a.keperluan === 'sembelih' ? 'menyembelih sendiri' : 'melihat'))),
    a.status === 'menunggu' && h('small', null, a.dipanggil.length ? 'Sedang dipanggil: ' + a.dipanggil.join(', ') : 'Belum ada yang dipanggil'), a.status === 'menunggu' && a.depan > 2 && h('small', null, 'Saat tinggal 2 antrean lagi, pengingat dikirim ke WhatsApp ' + a.no_wa + '.'));
  const gambar = () => petak.replaceChildren(...tiket.filter(t => data[t]).map(t => kartu(data[t])));
  let sibukMuat = false;
  async function muat() {
    if (sibukMuat || !tiket.length) return; sibukMuat = true;
    try { await Promise.all(tiket.slice().map(async t => { try { const a = data[t] = await panggil('statusAntre', { tiket: t }); if (a.status === 'dipanggil' && semula[t] && semula[t] !== 'dipanggil' && navigator.vibrate) navigator.vibrate([400, 200, 400, 200, 600]); semula[t] = a.status; } catch (e) { if (e.kode === 'HILANG') { tiket = tiket.filter(x => x !== t); delete data[t]; simpan(); } else if (!data[t]) pesan(e.message, 'salah'); } })); }
    finally { sibukMuat = false; } gambar();
  }
  function formulirAntre() {
    if (!q) return wadahForm.replaceChildren(tiket.length ? '' : h('div.kartu', null, h('h1', null, 'Antrean sembelih'), h('p', null, 'Untuk mendaftar, scan kode QR yang dipasang di lokasi penyembelihan, atau hubungi petugas antrean.')));
    const b = h('button.tbl', null, 'Ambil nomor antrean'), lain = h('div', { hidden: true }, bidang('Nomor WhatsApp untuk pengingat', h('input', { name: 'no_wa', type: 'tel', placeholder: '081234567890', disabled: true }))), pilih = (v, t) => h('label.opsi', null, h('input', { type: 'radio', name: 'keperluan', value: v, required: true }), h('span', null, t));
    const f = h('form.kartu', { onsubmit: ev => { ev.preventDefault(); sibuk(b, 'Mendaftarkan…', async () => { const d = isian(f); const a = await panggil('daftarAntre', { q, id: d.id, hp4: d.hp4, keperluan: d.keperluan, no_wa: d.no_wa }); tambah(a.tiket); data[a.tiket] = a; semula[a.tiket] = a.status; gambar(); formulirAntre(); scrollTo(0, 0); }); } },
      tiket.length ? h('h2', null, 'Daftarkan ID lain') : h('h1', null, 'Antrean sembelih'), tiket.length ? '' : h('p', null, 'Untuk pekurban yang ingin menyembelih sendiri atau melihat penyembelihan.'),
      bidang('Nomor ID qurban', h('input', { name: 'id', required: true, inputmode: 'numeric', maxlength: 8, autocomplete: 'off', placeholder: 'Contoh: 12' }), 'Ada di bukti pesanan Anda.'), bidang('4 angka terakhir nomor WhatsApp', h('input', { name: 'hp4', required: true, inputmode: 'numeric', pattern: '[0-9]{4}', maxlength: 4, autocomplete: 'off', title: '4 angka' }), 'Nomor yang dipakai saat memesan.'),
      h('div.hewan', { role: 'radiogroup', 'aria-label': 'Keperluan' }, h('b', null, 'Keperluan'), pilih('sembelih', 'Menyembelih sendiri'), pilih('lihat', 'Melihat penyembelihan')),
      h('label.cek', null, h('input', { type: 'checkbox', onchange: ev => { lain.hidden = !ev.target.checked; const i = lain.querySelector('input'); i.disabled = lain.hidden; i.required = !lain.hidden; } }), 'Kirim pengingat ke nomor WhatsApp lain'), lain, b);
    wadahForm.replaceChildren(f);
  }
  await muat(); isi.replaceChildren(petak, wadahForm); formulirAntre();
  setInterval(() => { if (!document.hidden) muat(); }, 30e3); document.addEventListener('visibilitychange', () => { if (!document.hidden) muat(); });
})();
