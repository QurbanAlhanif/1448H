// Kode terakhir diingat di HP ini supaya ikon yang terpasang langsung membuka pesanan yang sama.
function kodePesanan() {
  const k = new URLSearchParams(location.search).get('k') || '';
  try { if (/^[a-z0-9]{12}$/.test(k)) localStorage.setItem('qurban-pesanan-' + CFG.TAHUN, k); return k || localStorage.getItem('qurban-pesanan-' + CFG.TAHUN) || ''; } catch (e) { return k; }
}
// Gambar ikon tetap; tidak pernah berisi teks dari server.
const IKON = {
  wa: '<path d="M12 3a9 9 0 0 0-7.8 13.5L3 21l4.6-1.2A9 9 0 1 0 12 3z"/><path d="M9 8.5c0 3.5 3 6.5 6.5 6.5l.8-1.8-2-1-1 .9c-1-.4-2-1.4-2.4-2.4l.9-1-1-2z"/>',
  peta: '<path d="M12 21s7-6.2 7-11a7 7 0 0 0-14 0c0 4.8 7 11 7 11z"/><circle cx="12" cy="10" r="2.5"/>',
  foto: '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="10" r="1.5"/><path d="m4 18 5-5 3 3 3-3 5 5"/>',
  kamera: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
  truk: '<path d="M2 6h12v10H2zM14 10h4l3 3v3h-7z"/><circle cx="7" cy="17.5" r="1.8"/><circle cx="17" cy="17.5" r="1.8"/>'
};
function ikon(n) { const t = document.createElement('template'); t.innerHTML = '<svg class="ikon" viewBox="0 0 24 24" aria-hidden="true">' + IKON[n] + '</svg>'; return t.content.firstChild; }
(async () => {
  const isi = $('#isi'), dlg = $('#dlg'), kode = kodePesanan(); let p;
  // Di iPhone, tanpa manifest ikon akan membuka alamat halaman ini lengkap dengan kodenya.
  if (iPhone) document.querySelector('link[rel=manifest]')?.remove();
  try { p = await panggil('buktiPesanan', { kode }); } catch (e) { return isi.replaceChildren(h('div.info.salah', { role: 'alert' }, e.message)); }
  const rinci = b => h('dl.rinci', null, b.filter(x => x && x[1]).map(([a, c]) => [h('dt', null, a), h('dd', null, c)]));
  const st = { menunggu: 'Sedang dicek panitia', terverifikasi: 'Sudah dicek', ditolak: 'Belum cocok' }, maps = urlAman(p.link_maps);
  const lihat = b => ev => sibuk(ev.target, 'Membuka…', async () => {
    const f = await panggil('buktiBayarPublik', { kode, id_bayar: b.id_bayar });
    const url = URL.createObjectURL(new Blob([Uint8Array.from(atob(f.base64), c => c.charCodeAt(0))], { type: f.mime }));
    dlg.replaceChildren(h('div.isi', null, h('div.judul', null, h('h2', null, 'Bukti bayar ' + rp(b.nominal)), h('button.tutup', { 'aria-label': 'Tutup', onclick: () => dlg.close() }, '×')),
      f.mime === 'application/pdf' ? h('a.tbl.polos', { href: url, target: '_blank' }, 'Buka PDF') : h('img.bukti', { src: url, alt: 'Bukti bayar ' + rp(b.nominal) }))); dlg.showModal();
  });
  // Urutan foto mengikuti cara pengelolaan; fotonya dibuka lewat server memakai kode pesanan ini.
  const tahap = (TAHAP_KELOLA[p.kelola] || []).map(t => [t, TAHAP[t]]);
  const lihatFoto = (t, n) => ev => { const b = ev.currentTarget, ket = b.querySelector('small'), lama = ket.textContent; if (b.disabled) return; b.disabled = true; ket.textContent = 'Membuka…';
    panggil('fotoPublik', { kode, tahap: t }).then(f => { const url = URL.createObjectURL(new Blob([Uint8Array.from(atob(f.base64), c => c.charCodeAt(0))], { type: f.mime }));
      dlg.replaceChildren(h('div.isi', null, h('div.judul', null, h('h2', null, n), h('button.tutup', { 'aria-label': 'Tutup', onclick: () => dlg.close() }, '×')), h('img.bukti', { src: url, alt: n + ' qurban ID#' + p.id }), h('a.tbl.polos', { href: url, download: 'Qurban ' + p.id + ' ' + n + '.jpg' }, 'Simpan foto'))); dlg.showModal(); })
      .catch(e => pesan(e.message, 'salah')).finally(() => { b.disabled = false; ket.textContent = lama; }); };
  const lihatSertifikat = ev => sibuk(ev.target, 'Membuka…', async () => {
    const d = await panggil('sertifikatPublik', { kode }), c = await gambarSertifikat(d), jpg = await new Promise(r => c.toBlob(r, 'image/jpeg', .92));
    const gambar = URL.createObjectURL(jpg), pdf = URL.createObjectURL(await pdfDariJpg(jpg, c.width, c.height)), nama = namaSertifikat(d);
    dlg.replaceChildren(h('div.isi', null, h('div.judul', null, h('h2', null, 'Sertifikat qurban'), h('button.tutup', { 'aria-label': 'Tutup', onclick: () => dlg.close() }, '×')), h('img.bukti', { src: gambar, alt: 'Sertifikat qurban atas nama ' + d.sebutan + ' ' + d.nama }),
      h('a.tbl', { href: pdf, download: nama + '.pdf' }, 'Simpan PDF'), h('a.tbl.polos', { href: gambar, download: nama + '.jpg' }, 'Simpan gambar'))); dlg.showModal();
  });
  // Pequrban mengirim bukti transfernya sendiri; tetap diperiksa admin keuangan sebelum dihitung.
  const tunggu = p.pembayaran.filter(b => b.status === 'menunggu').reduce((t, b) => t + b.nominal, 0);
  const formBukti = () => {
    const ref = acak(), tutup = h('button.tutup', { type: 'button', 'aria-label': 'Tutup', onclick: () => dlg.close() }, '×'), tombol = h('button.tbl', null, 'Kirim bukti'), usul = p.sisa - tunggu;
    const ket = h('small', { role: 'status' }, p.ai && 'Bank, tanggal, jam, dan nominal akan dibaca otomatis dari foto.'), diketik = new Set(); let siap = null, urut = 0;
    const f = h('form.isi', { onsubmit: ev => { ev.preventDefault(); sibuk(tombol, 'Mengirim…', async () => {
      const d = isian(f), berkas = await (siap || siapkanBerkas(f.elements.foto.files[0])); urut++;
      await panggil('unggahBuktiPublik', { kode, nominal: d.nominal, bank: d.bank, tgl_transfer: d.tgl_transfer + (d.jam ? 'T' + d.jam : ''), berkas, ref_klien: ref });
      dlg.addEventListener('close', () => location.reload(), { once: true });
      dlg.replaceChildren(h('div.isi', null, h('h2', null, 'Bukti sudah terkirim'), h('p', null, 'Terima kasih. Panitia akan mencocokkannya dengan mutasi rekening. Hasilnya tampil di halaman ini.'), h('button.tbl', { type: 'button', onclick: () => dlg.close() }, 'Selesai')));
    }); } }, h('div.judul', null, h('h2', null, 'Unggah bukti transfer'), tutup),
      h('p', null, 'Sisa tagihan ' + rp(p.sisa) + '.' + (tunggu ? ' Bukti ' + rp(tunggu) + ' sedang dicek, jadi tidak perlu dikirim lagi.' : '')),
      bidang('Foto atau PDF bukti transfer', h('input', { name: 'foto', type: 'file', accept: 'image/*,application/pdf', required: true, onchange: ev => baca(ev.target.files[0]) })), ket,
      bidang('Nominal transfer', bacaRp(h('input', { name: 'nominal', type: 'number', min: 1, required: true, inputmode: 'numeric', value: usul > 0 ? usul : '' })), 'Ubah sesuai jumlah yang ditransfer bila dicicil.'),
      h('div.dua', null, bidang('Tanggal transfer', h('input', { name: 'tgl_transfer', type: 'date', required: true, max: new Date(Date.now() + 7 * 36e5).toISOString().slice(0, 10) })),
        bidang('Jam transfer (WIB)', h('input', { name: 'jam', type: 'time' }), 'Boleh dikosongkan.')),
      bidang('Bank pengirim', h('input', { name: 'bank', maxlength: 40, placeholder: 'BSI, BCA, Mandiri' }), 'Boleh dikosongkan.'), tombol);
    f.addEventListener('input', ev => { if (ev.target.name !== 'foto') diketik.add(ev.target.name); }); // isian yang diketik sendiri tidak ditimpa
    async function baca(file) {
      const no = ++urut; siap = null; if (!file) return;
      const janji = siapkanBerkas(file); janji.catch(() => {}); siap = janji; if (!p.ai) return;
      ket.textContent = 'Membaca bukti transfer…';
      try {
        const b = await panggil('bacaBuktiPublik', { kode, berkas: await janji }); if (no !== urut) return;
        const terisi = [], isi = (nama, nilai, label) => { if (nilai && !diketik.has(nama)) { f.elements[nama].value = nilai; if (nama === 'nominal') f.elements.nominal.bacaRp(); terisi.push(label); } };
        isi('nominal', b.nominal, 'nominal'); isi('tgl_transfer', b.waktu.slice(0, 10), 'tanggal'); isi('jam', b.waktu.slice(11, 16), 'jam'); isi('bank', b.bank, 'bank');
        ket.textContent = terisi.length ? 'Terisi dari foto: ' + terisi.join(', ') + '. Cocokkan dulu dengan buktinya sebelum dikirim.' : 'Bukti tidak terbaca. Silakan isi manual.';
      } catch (e) { if (no === urut) ket.textContent = e.message; }
    }
    dlg.replaceChildren(f); dlg.showModal();
  };
  // Tahapan qurban: yang sudah lewat, yang sedang ditunggu, dan berikutnya. Server lama belum mengirim datanya, jadi bagiannya tidak tampil.
  const tahapan = () => {
    const s = p.sembelih, g = p.daging || {}, k = p.kirim, l = [['Pesanan dicatat', true, tgl(p.waktu, 1)],
      ['Status pembayaran', p.status_bayar === 'LUNAS', p.status_bayar === 'LUNAS' ? 'Lunas' + (p.lunas_pada ? ', ' + tgl(p.lunas_pada, 1) : '') : 'Belum lunas, ' + (tunggu ? 'bukti transfer sedang dicek panitia' : 'sisa ' + rp(p.sisa))]];
    if (s) {
      l.push(['Hewan disembelih', s.sudah, s.sudah ? s.waktu && tgl(s.waktu, 1) : s.belum_dibagi ? 'Jadwal menyusul setelah kelompok sapi dibagi' : s.jam ? 'Perkiraan pukul ' + s.jam.replace(':', '.') + ' WIB' : 'Menunggu giliran pada hari penyembelihan']);
      // Tahap yang terlewat dicatat tidak ditampilkan lagi setelah dagingnya siap.
      (p.tahap ? ['Dikuliti', 'Dicacah', 'Ditimbang'] : []).forEach((n, i) => { const a = p.tahap[i * 2], b = p.tahap[i * 2 + 1], jam = w => tgl(w, 1).slice(-5).replace(':', '.'); if (b || !(g.siap || g.diambil)) l.push([n, !!b, b ? 'Pukul ' + jam(a) + '–' + jam(b) + ' WIB' : a && 'Sedang berlangsung sejak pukul ' + jam(a) + ' WIB']); });
      if (p.ambil_daging) l.push(['Daging siap diambil', !!(g.siap || g.diambil), g.siap ? g.lokasi + ', sejak ' + tgl(g.siap, 1) : !g.diambil && 'Panitia akan memberi kabar'], ['Daging sudah diambil', !!g.diambil, g.diambil && tgl(g.diambil, 1)]);
    } else if (p.kelola === 'ambil') l.push(['Hewan diambil di kandang', !!p.hewan_diambil, p.hewan_diambil && tgl(p.hewan_diambil, 1)]);
    else l.push(['Hewan diantar', !!k, k ? k.status !== 'terkirim' && 'Sejak ' + tgl(k.waktu, 1) : p.tgl_kirim && 'Jadwal ' + p.tgl_kirim + ' Idul Adha'], ['Hewan diterima', !!k && k.status === 'terkirim', k && k.status === 'terkirim' && k.penerima + ', ' + tgl(k.waktu, 1)]);
    const kini = l.findIndex(x => !x[1]);
    return h('section.tahapan', null, h('h2', null, 'Tahapan Qurban'), h('ol', null, l.map(([n, sudah, ket], i) => h('li' + (sudah ? '.sudah' : i === kini ? '.kini' : ''), { 'aria-current': i === kini ? 'step' : null }, h('b', null, n, h('span.sr', null, sudah ? ' (sudah)' : ' (belum)')), ket && h('small', null, ket)))));
  };
  const foto = Object.fromEntries((p.foto || []).map(f => [f.tahap, f]));

  // Mengubah *tebal* dan alamat https menjadi elemen; teks lain dipasang apa adanya.
  const kaya = t => t.split(/(\*[^*]+\*|https:\/\/[^\s<>"]+)/).filter(Boolean).map(x => /^\*[^*]+\*$/.test(x) ? h('b', null, x.slice(1, -1)) : /^https:/.test(x) ? h('a', { href: x, target: '_blank', rel: 'noopener noreferrer' }, x.replace('https://', '')) : x);
  const info = p.info_penting || [], grup = /^https:\/\/chat\.whatsapp\.com\//.test(p.link_grup || '') && p.link_grup;

  // Tampilan mengikuti halaman pequrban 1447H.
  const label = (nama, ...nilai) => h('div', null, h('div.lbl', null, nama), ...nilai);
  const status = p.batal ? 'BATAL' : p.status_bayar, hewan = /^sapi/i.test(p.kelas) ? '🐄' : /^kambing/i.test(p.kelas) ? '🐐' : '🐑';
  isi.replaceChildren(...[
    p.batal && h('div.info.salah', null, 'Pesanan ini sudah dibatalkan.'),
    h('section.apit', null, label('ID Qurban', h('div.kode', null, '#' + p.id)), label('Tgl Pesan', h('div.kode', null, tgl(p.waktu, 1)))),
    h('section', null, label('Petugas Sales', h('div', null, p.sales.nama || '-'))),
    h('section', null, label('Nama Pequrban', h('h1', null, h('span', null, p.sebutan), ' ' + p.nama), !p.pemesan && h('div.wa', null, ikon('wa'), p.no_hp)),
      p.pemesan && h('div.garis', null, label('Dipesankan oleh', h('b', null, sebutPemesan(p)), h('div.wa', null, ikon('wa'), p.no_hp)))),
    h('section.abu.apit', null, label('Jenis Hewan', h('b', null, hewan + ' ' + p.kelas)), label('Jumlah', h('b', null, p.jumlah)), p.grup && label('Grup', h('b', null, p.grup))),
    p.diganti && h('section.info', null, h('h2', null, 'Hewan qurban sudah diganti'), h('p', null, (p.diganti.lama ? 'Sebelumnya ' + p.diganti.lama + ', sekarang ' + p.kelas + ', ' + p.jumlah + '.' : 'Jenis hewan, nomor ID, dan harganya tetap sama.') + ' Dikabarkan ' + tgl(p.diganti.waktu, 1) + ' WIB.')),
    !p.batal && 'bisa_unggah' in p && tahapan(),
    h('section.hijau', null, label('Metode Pengelolaan', h('div.cara', null, '"' + p.pengelolaan + '"')),
      p.request_daging && h('div.garis', null, label('Request Daging', h('i', null, p.request_daging))),
      p.daging && h('div.garis', null, label('Status Daging', h('b', null, p.daging.diambil ? 'Sudah diambil ' + tgl(p.daging.diambil, 1) : 'Sudah siap diambil di ' + p.daging.lokasi), p.daging.siap && h('small', { style: 'display:block' }, 'Sejak ' + tgl(p.daging.siap, 1) + '. Mohon segera diambil dan sebutkan nomor ID.'))),
      p.kelola === 'kirim' && h('div.garis', null, p.penerima && label('Penerima di Lokasi', h('div', null, p.penerima)), label('Alamat Kirim', h('div', null, p.alamat_kirim || '-')), p.tgl_kirim && label('Waktu Kirim', h('div', null, p.tgl_kirim + ' Idul Adha')),
        p.kirim && label('Status Pengiriman', h('b', null, p.kirim.status === 'terkirim' ? 'Sudah diterima ' + p.kirim.penerima + ', ' + tgl(p.kirim.waktu, 1) : 'Sedang diantar sejak ' + tgl(p.kirim.waktu, 1))),
        maps && h('a.tbl.polos.kecil', { href: maps, target: '_blank', rel: 'noopener noreferrer' }, ikon('peta'), 'Google Maps'))),
    h('section', null, label('Keterangan Lain', h('div.teks', null, p.catatan || '-'))),
    !p.batal && (info.length > 0 || grup) && h('section.info', null, h('h2', null, 'Informasi Penting'), info.length > 0 && h('ul', null, info.map(t => h('li', null, kaya(t)))),
      grup && h('a.tbl', { href: grup, target: '_blank', rel: 'noopener noreferrer' }, ikon('wa'), 'Gabung grup info qurban')),
    h('section.status.' + status, null, h('span', null, 'Status'), h('strong', null, status)),
    h('section.abu', null, rinci([['Harga', rp(p.harga)], p.ongkir && ['Ongkir', rp(p.ongkir)], p.ongkir && ['Total', rp(p.tagihan)], ['Sudah diterima', rp(p.terbayar)], p.sisa > 0 && !p.batal && ['Sisa tagihan', rp(p.sisa)], p.batas_bayar && ['Batas bayar', tgl(p.batas_bayar, 1) + ' WIB']]),
      p.sisa < 0 && h('p', null, 'Kelebihan bayar ' + rp(-p.sisa) + '. Silakan hubungi sales.'),
      p.sisa > 0 && !p.batal && p.info_rekening && h('div.garis', null, label('Pembayaran ke', h('div.teks', null, kaya(p.info_rekening)))),
      p.bisa_unggah && h('button.tbl', { type: 'button', onclick: formBukti }, 'Unggah bukti transfer')),
    ...p.pembayaran.map(b => h('section.abu.bayar', null, label('Tgl Bayar', h('b', null, tgl(b.tgl, 1).replace(' 00:00', ''))), label('Bank', h('b', null, b.bank || '-')), b.ada_bukti ? label('Bukti', h('button.tbl.kecil', { onclick: lihat(b) }, 'Lihat')) : h('div'),
      h('div.bawah', null, h('b', null, rp(b.nominal)), h('span.baris', { style: 'justify-content:flex-end' }, h('span.tanda.' + b.status, null, st[b.status]), !p.batal && b.status === 'terverifikasi' && h('button.tbl.kecil', { type: 'button', onclick: ev => sibuk(ev.target, 'Menyiapkan…', () => lihatKwitansi({ no: b.id_bayar, tahun: p.tahun, id: p.id, pequrban: p.sebutan + ' ' + p.nama, pemesan: sebutPemesan(p), hewan: p.kelas + ' ' + p.jumlah, nominal: b.nominal, tgl: tgl(b.tgl, 1).replace(' 00:00', ''), bank: b.bank, tagihan: p.tagihan, terbayar: p.terbayar, sisa: p.sisa })) }, 'Kwitansi'))))),
    !p.batal && h('section.hijau', null, h('h2', null, ikon('kamera'), 'Dokumentasi Qurban'), tahap.map(([k, n]) => { const f = foto[k], dalam = [ikon(k === 'kirim' ? 'truk' : 'foto'), h('b', null, n), h('small', null, f ? tgl(f.waktu, 1) : 'Belum ada')];
      return f ? h('button.foto', { type: 'button', onclick: lihatFoto(k, n) }, dalam) : h('div.foto.belum', null, dalam); })),
    !p.batal && h('section.kotak1.apit', null, h('div.lbl', null, 'Sertifikat'), p.sertifikat === 'terbit' ? h('button.tbl.kecil', { type: 'button', onclick: lihatSertifikat }, 'Lihat') : h('small', null, p.sertifikat ? 'Terbit setelah lunas' : 'Belum terbit')),
    p.sales.no_wa && h('a.tbl.polos', { href: 'https://wa.me/' + p.sales.no_wa + '?text=' + encodeURIComponent('Assalamu\'alaikum, saya ingin bertanya tentang pesanan qurban ID#' + p.id), target: '_blank', rel: 'noopener' }, ikon('wa'), 'Hubungi Sales (' + p.sales.nama + ')'),
    h('button.tbl.polos', { id: 'btnPasang', hidden: true }, 'Pasang di layar utama HP'),
    h('footer', null, 'Qurban Bersama Al-Hanif (QuBaH) ' + p.tahun, h('br'), 'Dibuka pada: ' + tgl(new Date(), 1), h('br'), '© Yayasan Al-Hanif Cilegon')
  ].filter(Boolean));
  siapkanPasang();
})();
