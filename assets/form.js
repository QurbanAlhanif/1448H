// Foto contoh hewan: digeser dengan jari, tombol, atau panah papan ketik. Foto yang sudah dimuat disimpan selama halaman terbuka.
const contohMuat = {};
const muatContoh = id => contohMuat[id] = contohMuat[id] || panggil('fotoContoh', { id_foto: id }).then(f => URL.createObjectURL(new Blob([Uint8Array.from(atob(f.base64), c => c.charCodeAt(0))], { type: f.mime }))).catch(e => { delete contohMuat[id]; throw e; });
function bukaContoh(k) {
  const n = k.foto.length, hitung = h('small', { 'aria-live': 'polite' }), titik = h('div.titik', { 'aria-hidden': 'true' }, k.foto.map(() => h('i')));
  const slide = k.foto.map((id, i) => h('div.slide', { role: 'group', 'aria-label': 'Foto ' + (i + 1) + ' dari ' + n }));
  const rel = h('div.rel', { tabindex: 0, 'aria-label': 'Foto ' + k.kelas, onscroll: () => tandai() }, slide);
  const isiSlide = i => {
    const s = slide[i]; if (!s || s.dataset.m) return; s.dataset.m = 1; s.replaceChildren(h('small', null, 'Memuat foto…'));
    muatContoh(k.foto[i]).then(u => s.replaceChildren(h('img', { src: u, alt: 'Contoh ' + k.kelas + ', foto ' + (i + 1) })), e => { delete s.dataset.m; s.replaceChildren(h('small', null, e.message), h('button.tbl.polos.kecil', { type: 'button', onclick: () => isiSlide(i) }, 'Coba lagi')); });
  };
  let kini = -1;
  const tandai = () => { const i = Math.max(0, Math.min(n - 1, Math.round(rel.scrollLeft / (rel.clientWidth || 1)))); if (i === kini) return; kini = i;
    hitung.textContent = (i + 1) + ' dari ' + n; [...titik.children].forEach((t, j) => t.classList.toggle('kini', j === i)); mundur.disabled = !i; maju.disabled = i === n - 1; isiSlide(i); isiSlide(i + 1); };
  const ke = i => rel.scrollTo({ left: Math.max(0, Math.min(n - 1, i)) * rel.clientWidth, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  const mundur = h('button.geser.kiri', { type: 'button', 'aria-label': 'Foto sebelumnya', onclick: () => ke(kini - 1) }, '‹'), maju = h('button.geser.kanan', { type: 'button', 'aria-label': 'Foto berikutnya', onclick: () => ke(kini + 1) }, '›');
  const d = h('dialog.contohHewan', { 'aria-label': 'Foto ' + k.kelas, onclose: () => d.remove(), onclick: ev => { if (ev.target === d) d.close(); }, onkeydown: ev => { const a = { ArrowLeft: -1, ArrowRight: 1 }[ev.key]; if (a) { ev.preventDefault(); ke(kini + a); } } },
    h('div.isi', null, h('div.judul', null, h('div', null, h('h2', null, k.kelas), h('small', null, k.berat)), h('button.tutup', { type: 'button', 'aria-label': 'Tutup', onclick: () => d.close() }, '×')),
      h('div.bingkaiRel', null, rel, n > 1 && [mundur, maju]), n > 1 && h('div.kakiRel', null, titik, hitung), h('small', null, 'Foto hanya gambaran ukuran dan bentuk. Hewan Anda bisa berbeda warna dan rupanya.')));
  document.body.append(d); d.showModal(); tandai();
}
(async () => {
  const isi = $('#isi'), kode = new URLSearchParams(location.search).get('s') || '', ref = acak();
  if (!kode) return isi.replaceChildren(h('div.kartu', null, h('h1', null, 'Pesan lewat link sales'), h('p', null, 'Form pesanan dibuka dari link yang diberikan sales Anda. Mintalah link itu kepada sales atau panitia atau ', h('a', { href: './?s=AZ' }, 'klik disini'), '.')), h('a.tbl.polos', { href: 'panel.html' }, 'Masuk sebagai petugas'));
  let info;
  try { info = await panggil('infoForm', { kode_sales: kode }); } catch (e) { return isi.replaceChildren(h('div.info.salah', { role: 'alert' }, e.message)); }
  if (!info.dibuka) return isi.replaceChildren(h('div.info', null, (info.tutup && new Date(info.tutup) <= new Date() ? 'Pemesanan sudah ditutup pada ' + tgl(info.tutup, 1) + ' WIB.' : 'Form pesanan sedang ditutup.') + ' Silakan hubungi ' + info.sales.nama + '.'), info.sales.no_wa && h('a.tbl', { href: 'https://wa.me/' + info.sales.no_wa, target: '_blank', rel: 'noopener' }, 'Hubungi ' + info.sales.nama));

  const hewan = h('div.hewan', { role: 'radiogroup', 'aria-label': 'Jenis hewan' }), jumlah = h('div'), alamat = h('div.kartu', { hidden: true }), daging = h('div.kartu', { hidden: true }), ketKelola = h('small'), ketDaging = h('div', { role: 'status', style: 'display:grid;gap:8px' }), sampul = {}, hrg = {}, teksSisa = {};
  // Sisa hanya berupa jumlah, tanpa nama peserta lain. Server lama belum mengirimnya, jadi keterangannya tidak tampil.
  const habisKelas = k => !k.bisa_slot && !k.bisa_utuh, terbuka = k => k.sisa_slot - k.sisa_ekor * k.slot_per_ekor; // bagian yang masih kosong di sapi patungan yang sedang diisi
  const tulisSisa = k => k.sisa_ekor === undefined || habisKelas(k) ? '' : 'Sisa ' + (k.slot_per_ekor > 1 ? [k.sisa_ekor && k.sisa_ekor + ' ekor', terbuka(k) && terbuka(k) + ' bagian patungan'].filter(Boolean).join(' dan ') : k.sisa_ekor + ' ekor');
  const slotSapi = k => {
    if (k.sisa_ekor === undefined || !k.bisa_slot) return ''; const n = k.slot_per_ekor, kosong = terbuka(k) || n, t = terbuka(k) ? 'Sapi patungan yang sedang diisi: sisa ' + kosong + ' dari ' + n + ' bagian.' : 'Anda akan menjadi peserta pertama di sapi berikutnya: sisa ' + n + ' dari ' + n + ' bagian.';
    return h('div.sisaSlot', null, h('div.slot', { 'aria-hidden': 'true' }, Array.from({ length: n }, (_, i) => h('i' + (i < n - kosong ? '.isi1' : '')))), h('small', null, t));
  };
  const tombolSampul = k => sampul[k.kelas] = h('button.sampul', { type: 'button', 'aria-label': 'Lihat ' + k.foto.length + ' foto ' + k.kelas, onclick: () => bukaContoh(k) }, h('span', null, k.foto.length > 1 ? k.foto.length + ' foto' : 'Lihat'));
  [...new Set(info.kelas.map(k => k.jenis))].forEach(j => {
    hewan.append(h('h3', null, j));
    info.kelas.filter(k => k.jenis === j).forEach(k => {
      const habis = habisKelas(k), sapi = k.slot_per_ekor > 1;
      const baris = (tag, ...awal) => h(tag + (habis ? '.habis' : ''), null, ...awal, h('input', { type: 'radio', name: 'kelas', value: k.kelas, required: true, disabled: habis }),
        h('span', null, h('b', null, k.kelas), h('small', null, k.berat), teksSisa[k.kelas] = h('small.sisa', null, tulisSisa(k))),
        hrg[k.kelas] = h('span.hrg', null, habis ? 'Habis' : rp(sapi ? k.harga_per_slot : k.harga_utuh), !habis && sapi && h('small', null, 'per orang')));
      hewan.append(k.foto && k.foto.length ? h('div.opsi.berfoto', null, tombolSampul(k), baris('label.isiOpsi')) : baris('label.opsi'));
    });
  });
  // Foto hanya gambaran ukuran dan bentuk: membukanya tidak memilih hewan dan tidak ikut terkirim.
  if (Object.keys(sampul).length) panggil('sampulContoh').then(r => Object.entries(r).forEach(([k, m]) => { if (sampul[k]) sampul[k].prepend(h('img', { src: 'data:image/jpeg;base64,' + m, alt: '' })); })).catch(() => {});
  const atur = () => {
    const k = info.kelas.find(x => x.kelas === (form.elements.kelas.value)), kelola = form.elements.pengelolaan.value;
    const lama = jumlah.querySelector('select');
    if (!k || k.slot_per_ekor === 1) jumlah.replaceChildren();
    else if (!lama || lama.dataset.k !== k.kelas) jumlah.replaceChildren(bidang('Jumlah', pilihan('jumlah', [['slot', 'Patungan 1/7 - ' + rp(k.harga_per_slot), !k.bisa_slot], ['utuh', '1 ekor utuh - ' + rp(k.harga_utuh), !k.bisa_utuh]], k.bisa_slot ? 'slot' : 'utuh', { 'data-k': k.kelas })));
    const sapi = !!k && k.slot_per_ekor > 1, patungan = sapi && jumlah.querySelector('select').value === 'slot', sel = form.elements.pengelolaan;
    jumlah.querySelectorAll('.sisaSlot').forEach(e => e.remove()); if (patungan) jumlah.append(slotSapi(k));
    const opsi = bolehKelola(sapi, patungan), tanda = opsi.map(o => o[0]).join();
    if (sel.dataset.o !== tanda) { sel.replaceChildren(...pilihan('', [['', 'Pilih'], ...opsi], opsi.some(o => o[0] === kelola) ? kelola : '').children); sel.value = opsi.some(o => o[0] === kelola) ? kelola : ''; sel.dataset.o = tanda; }
    form.elements.catatan.placeholder = patungan ? 'Contoh: mohon digabung dengan keluarga Pak Ahmad' : ''; // hanya sapi patungan yang bisa digabung
    ketKelola.textContent = patungan ? 'Sapi patungan selalu dikelola Al-Hanif.' : { kirim: 'Hewan dikirim H-1 dalam keadaan hidup untuk disembelih sendiri.', ambil: 'Hewan hidup diambil sendiri di kandang.' }[sel.value] || '';
    alamat.hidden = sel.value !== 'kirim'; alamat.querySelectorAll('textarea,input').forEach(e => { e.disabled = alamat.hidden; });
    const jatah = k && dikelola(sel.value) ? k.daging : null, kunci = jatah ? jatah.pilihan.join() : '';
    if (daging.dataset.o !== kunci) {
      daging.dataset.o = kunci;
      const lain = h('input', { name: 'daging_lain', maxlength: 200, 'aria-label': 'Permintaan lain', placeholder: 'Contoh: 1 paha belakang & 2 bungkus', disabled: true, oninput: () => gambarJatah() });
      daging.replaceChildren(...(jatah ? [h('h2', null, 'Bagian daging untuk pequrban'), h('p', null, 'Boleh diambil, boleh juga disedekahkan semua. ' + jatah.info), h('small', null, '1 bungkus berisi 1/2 kg daging campur (daging, jeroan, tetelan).'),
        h('div.hewan', { role: 'radiogroup', 'aria-label': 'Bagian daging' }, [...jatah.pilihan.map(x => [x, x]), ...(jatah.lain ? [['lain', 'Yang lain']] : [])].map(([v, t]) => h('label.opsi', null, h('input', { type: 'radio', name: 'request_daging', value: v, required: true }), h('span', null, t)))), jatah.lain && lain, ketDaging].filter(Boolean) : []));
    }
    daging.hidden = !jatah;
    const lain = daging.querySelector('[name=daging_lain]'); if (lain) { lain.hidden = lain.disabled = form.elements.request_daging.value !== 'lain'; lain.required = !lain.disabled; }
    gambarJatah();
  };
  const gambarJatah = () => {
    const k = info.kelas.find(x => x.kelas === form.elements.kelas.value), s = jumlah.querySelector('select'), pilih = (form.elements.request_daging || {}).value, lain = daging.querySelector('[name=daging_lain]');
    ketDaging.replaceChildren(...(daging.hidden || !k ? [] : ketJatah({ teks: pilih === 'lain' ? lain.value : pilih, info: k.daging.info, kelas: k.kelas, patungan: !!s && s.value === 'slot', porsi: info.porsi, saran: 'Pesanan tetap bisa dikirim, tetapi panitia belum tentu bisa memenuhinya.' })));
  };
  alamat.append(h('h2', null, 'Pengiriman'), bidang('Alamat kirim', h('textarea', { name: 'alamat_kirim', maxlength: 400, required: true })),
    bidang('Link Google Maps', h('input', { name: 'link_maps', inputmode: 'url' }), 'Boleh dikosongkan. Memudahkan relawan menemukan lokasi.'),
    bidang('Penerima di lokasi', h('input', { name: 'tujuan_nama', maxlength: 80 }), 'Isi bila yang menerima hewannya bukan pequrban sendiri.'), bidang('Nomor HP penerima', h('input', { name: 'tujuan_hp', type: 'tel', placeholder: '081234567890' }), 'Boleh dikosongkan.'));
  const hargaTampil = () => { const k = info.kelas.find(x => x.kelas === form.elements.kelas.value), s = jumlah.querySelector('select'); return s && s.value === 'slot' ? k.harga_per_slot : k.harga_utuh; };
  // Harga berubah atau hewannya keburu habis sejak form dibuka: server menahan pesanannya. Harga dan sisa di layar diperbarui, isian lain tetap.
  const perbaruiKelas = async () => {
    const baru = await panggil('infoForm', { kode_sales: kode }), s = jumlah.querySelector('select'), pilih = s && s.value;
    info.kelas.forEach(k => {
      const b = baru.kelas.find(x => x.kelas === k.kelas), t = hrg[k.kelas], kotak = t.closest('label'), radio = kotak.querySelector('input'); if (!b) return;
      ['harga_utuh', 'harga_per_slot', 'bisa_slot', 'bisa_utuh', 'sisa_ekor', 'sisa_slot'].forEach(f => { k[f] = b[f]; });
      const habis = habisKelas(k), sapi = k.slot_per_ekor > 1; kotak.classList.toggle('habis', habis); radio.disabled = habis; if (habis) radio.checked = false;
      t.replaceChildren(habis ? 'Habis' : rp(sapi ? k.harga_per_slot : k.harga_utuh), ...(!habis && sapi ? [h('small', null, 'per orang')] : [])); teksSisa[k.kelas].textContent = tulisSisa(k);
    });
    jumlah.replaceChildren(); atur(); const s2 = jumlah.querySelector('select'), o = s2 && [...s2.options].find(x => x.value === pilih); if (o && !o.disabled) { s2.value = pilih; atur(); }
  };
  // Pemesan bukan pequrban, misalnya anak yang memesankan orang tuanya. Server lama belum mengenalnya, jadi pilihannya tidak tampil.
  const pemesan = h('div', { hidden: true, style: 'display:grid;gap:14px' }, bidang('Sebutan pemesan', pilihan('pemesan_sebutan', [['', 'Pilih'], 'Bpk', 'Ibu', 'Sdr', 'Sdri'], '', { required: true, disabled: true })),
    bidang('Nama pemesan', h('input', { name: 'pemesan_nama', required: true, disabled: true, maxlength: 120, autocomplete: 'name' }), 'Nama Anda. Kabar lewat WhatsApp ditujukan kepada pemesan.'));
  const untuk = pilihan('', [['', 'Saya sendiri'], ['lain', 'Orang lain, misalnya orang tua']], '', { onchange: () => {
    const lain = untuk.value === 'lain'; pemesan.hidden = !lain; pemesan.querySelectorAll('input,select').forEach(e => { e.disabled = !lain; });
    [['sebutan', 'Sebutan'], ['nama_pequrban', 'Nama lengkap'], ['nama_pendek', 'Nama panggilan']].forEach(([n, t]) => { form.elements[n].closest('label').firstChild.textContent = t + (lain ? ' pequrban' : ''); });
    form.elements.nama_pequrban.autocomplete = lain ? 'off' : 'name'; ketNama.textContent = (lain ? 'Nama orang yang berqurban, bukan nama pemesan. ' : '') + 'Boleh menyertakan bin/binti.'; ketHp.textContent = (lain ? 'Nomor pemesan. ' : '') + 'Kabar pesanan dikirim ke nomor ini.';
  } }), ketNama = h('small', null, 'Boleh menyertakan bin/binti.'), ketHp = h('small', null, 'Kabar pesanan dikirim ke nomor ini.');
  const tombol = h('button.tbl', null, 'Kirim pesanan');
  const form = h('form', { onchange: atur, onsubmit: ev => {
    ev.preventDefault();
    sibuk(tombol, 'Mengirim…', async () => {
      const d = isian(form); if (d.request_daging === 'lain') d.request_daging = d.daging_lain; delete d.daging_lain;
      let r; try { r = await panggil('pesanPublik', Object.assign(d, { kode_sales: kode, ref_klien: ref, harga_tampil: hargaTampil() })); } catch (e) { if (e.kode === 'HARGA' || /sudah habis/.test(e.message)) await perbaruiKelas().catch(() => {}); throw e; }
      const link = 'pesanan.html?k=' + r.kode;
      isi.replaceChildren(h('div.kartu', null, h('h1', null, 'Pesanan ID#' + r.id + ' sudah diterima'), h('p', null, 'Simpan link bukti pesanan ini. Di sana ada informasi penting, pembayaran, dan status hewan qurban Anda.'),
        info.sales.no_wa && h('a.tbl', { href: 'https://wa.me/' + info.sales.no_wa + '?text=' + encodeURIComponent('*#KonfirmasiHQ*\n\nSaya sudah mengisi Formulir Pemesanan Qurban ' + info.tahun + ' atas nama: ' + d.nama_pequrban + (d.pemesan_nama ? '\nPemesan: ' + d.pemesan_sebutan + ' ' + d.pemesan_nama : '') + '\nID#' + r.id), target: '_blank', rel: 'noopener' }, 'Konfirmasi ke ' + info.sales.nama),
        h('a.tbl' + (info.sales.no_wa ? '.polos' : ''), { href: link }, 'Buka bukti pesanan'), h('button.tbl.polos', { onclick: async () => { const u = new URL(link, location.href).href; try { await navigator.clipboard.writeText(u); pesan('Link disalin'); } catch (e) { prompt('Salin link ini:', u); } } }, 'Salin link')));
      scrollTo(0, 0);
    });
  } }, h('div.sempit', { style: 'padding:0' },
    h('div.kartu', null, h('h2', null, 'Data pequrban'), info.bisa_pemesan && bidang('Qurban ini untuk', untuk), info.bisa_pemesan && pemesan,
      bidang('Sebutan', pilihan('sebutan', [['', 'Pilih'], 'Bpk', 'Ibu', 'Sdr', 'Sdri'], '', { required: true })),
      bidang('Nama lengkap', h('input', { name: 'nama_pequrban', required: true, maxlength: 120, autocomplete: 'name' }), ketNama),
      bidang('Nama panggilan', h('input', { name: 'nama_pendek', required: true, maxlength: 40 })),
      bidang('Nomor WhatsApp', h('input', { name: 'no_hp', type: 'tel', required: true, placeholder: '081234567890', autocomplete: 'tel' }), ketHp),
      bidang('Alamat singkat', h('input', { name: 'alamat_singkat', required: true, maxlength: 120 }))),
    h('div.kartu', null, h('h2', null, 'Hewan qurban (HQ)'), hewan, jumlah),
    h('div.kartu', null, h('h2', null, 'Pengelolaan'), bidang('Hewan akan', pilihan('pengelolaan', [['', 'Pilih']], '', { required: true })), ketKelola),
    daging, alamat,
    h('div.kartu', null, bidang('Catatan', h('textarea', { name: 'catatan', maxlength: 500 }), 'Boleh dikosongkan.')),
    h('input.perangkap', { name: 'situs_web', tabindex: -1, autocomplete: 'off', 'aria-hidden': 'true' }), tombol));
  isi.replaceChildren(info.tutup ? h('div.barMundur', null, lencanaTutup(info.tutup), h('small', null, tgl(info.tutup, 1) + ' WIB')) : '', h('div', null, h('h1', null, 'Form pesanan qurban ' + info.tahun), h('p', null, 'Dilayani oleh ' + info.sales.nama)), form);
  atur();
})();
