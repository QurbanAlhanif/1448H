// Form pendaftaran relawan dan halaman statusnya. Kode pendaftaran diingat di HP ini.
(async () => {
  const isi = $('#isi'), KUNCI = 'qurban-relawan-' + CFG.TAHUN, cari = new URLSearchParams(location.search); let kode = cari.get('t') || '';
  try { if (/^[a-z0-9]{12}$/.test(kode)) localStorage.setItem(KUNCI, kode); else kode = cari.has('baru') ? '' : localStorage.getItem(KUNCI) || ''; } catch (e) {}
  const lagi = () => h('a.tbl.polos', { href: 'relawan.html?baru' }, 'Daftarkan orang lain');
  async function status() {
    const r = await panggil('statusRelawan', { kode }), alamat = new URL('relawan.html?t=' + kode, location.href).href;
    isi.replaceChildren(h('section.kartu.tiketAntre', null, h('h1', null, 'Relawan qurban ' + r.tahun), h('b', null, r.nama),
      h('div.info' + (r.status === 'diterima' ? '.giliran' : ''), { role: 'status' }, { menunggu: 'Pendaftaran sudah masuk. Tunggu kabar dari panitia.', diterima: r.tim ? 'Diterima di tim ' + r.tim.nama : 'Diterima. Tim akan dikabari panitia.', ditolak: 'Mohon maaf, jumlah relawan tahun ini sudah terpenuhi. Jazakumullahu khairan atas niat baiknya.' }[r.status]),
      r.status === 'diterima' && r.tim && r.tim.koordinator && h('div', null, 'Koordinator: ', h('b', null, r.tim.koordinator)), r.status === 'diterima' && r.tim && r.tim.no_wa && h('a.tbl.polos', { href: 'https://wa.me/' + r.tim.no_wa, target: '_blank', rel: 'noopener' }, 'Hubungi koordinator'),
      r.status === 'diterima' && h('div.qrAntre', { style: 'width:200px' }, gambarQr(new URL('panel.html#r=' + Number(r.id.slice(1)), location.href).href)), r.status === 'diterima' && h('div', null, h('b', null, r.id), h('small', { style: 'display:block' }, r.hadir ? 'Sudah absen hari ini' : 'Tunjukkan QR ini saat absen bila belum memegang nametag.'))),
      h('div.baris', null, h('button.tbl.polos', { onclick: async () => { try { await navigator.clipboard.writeText(alamat); pesan('Link disalin'); } catch (e) { prompt('Salin ini:', alamat); } } }, 'Salin link halaman ini'), lagi()));
  }
  try { if (kode) return await status(); } catch (e) { if (e.kode !== 'HILANG') return isi.replaceChildren(h('div.info.salah', { role: 'alert' }, e.message), h('button.tbl.polos', { onclick: () => location.reload() }, 'Coba lagi')); try { localStorage.removeItem(KUNCI); } catch (x) {} }
  let d; try { d = await panggil('infoRelawan'); } catch (e) { return isi.replaceChildren(h('div.info.salah', { role: 'alert' }, e.message)); }
  if (!d.buka || d.penuh) return isi.replaceChildren(h('div.kartu', null, h('h1', null, 'Relawan qurban ' + d.tahun), h('p', null, d.buka ? 'Mohon maaf, jumlah relawan sudah terpenuhi. Jazakumullahu khairan atas niat baiknya.' : 'Pendaftaran relawan sedang ditutup. Silakan hubungi panitia.')));
  const ref = acak(), b = h('button.tbl', null, 'Daftar jadi relawan');
  const f = h('form.kartu', { onsubmit: ev => { ev.preventDefault(); sibuk(b, 'Mendaftarkan…', async () => { kode = (await panggil('daftarRelawan', Object.assign(isian(f), { ref_klien: ref }))).kode; try { localStorage.setItem(KUNCI, kode); } catch (e) {} history.replaceState(null, '', 'relawan.html?t=' + kode); await status(); scrollTo(0, 0); }); } },
    h('h1', null, 'Daftar relawan qurban ' + d.tahun), bidang('Nama lengkap', h('input', { name: 'nama', required: true, minlength: 3, maxlength: 80, autocomplete: 'name' })), bidang('Nama panggilan', h('input', { name: 'panggilan', maxlength: 30 }), 'Dicetak besar di nametag.'),
    bidang('Nomor WhatsApp', h('input', { name: 'no_wa', type: 'tel', required: true, placeholder: '081234567890', autocomplete: 'tel' }), 'Hanya dipakai panitia dan koordinator tim Anda.'), bidang('Asal atau lembaga', h('input', { name: 'asal', required: true, maxlength: 80, placeholder: 'Contoh: AHIBS, Cikerai' })),
    bidang('Diajak oleh', h('input', { name: 'pengajak', maxlength: 60 }), 'Nama panitia yang mengajak. Boleh dikosongkan.'), d.tim.length > 0 && bidang('Tim yang diminati', pilihan('minat', [['', 'Terserah panitia'], ...d.tim.map(t => [t.id_tim, t.nama])], ''), 'Penempatan akhir ditentukan panitia.'), b);
  isi.replaceChildren(f);
})();
