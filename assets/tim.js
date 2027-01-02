// Tab Relawan: pendaftaran, pembagian tim, nametag ber-QR, dan absen.
const saringRel = { cari: '', isi: 'menunggu', tim: '', batas: 40 }, pilihRel = new Set(), WARNA_TIM = ['#1b2282', '#b3261e', '#04724d', '#8a4b00', '#6a1b9a', '#00687a', '#ad1457', '#37474f', '#33691e', '#4e342e', '#1565c0', '#bf360c'];
let isiRel = null, siapaRel = '', cetakTag = null, massal = null;
function bersihkanRelawan() { pilihRel.clear(); isiRel = null; massal = null; Object.assign(saringRel, { cari: '', isi: 'menunggu', tim: '', batas: 40 }); }
const timRel = id => isiRel.tim.find(t => t.id_tim === id), warnaTim = id => WARNA_TIM[((Number(String(id).slice(1)) || 1) - 1) % WARNA_TIM.length], titik = id => h('span.titikTim', { style: '--tim:' + warnaTim(id) });
const hadirKini = o => o.hadir.find(x => x.hari === isiRel.hari), idRel = t => { const a = alamatWeb + 'panel.html#r=', m = t.startsWith(a) && /^\d{1,5}$/.exec(t.slice(a.length)); return m ? m[0] : ''; };
const susunRel = d => { isiRel = d; const w = $('#wadahRel'); if (w) w.replaceChildren(...badanRel()); }, kirimRel = async (aksi, d) => susunRel(await panggil(aksi, d));
function tabRelawan() {
  if (siapaRel !== saya.username) { isiRel = null; siapaRel = saya.username; }
  const w = h('div', { id: 'wadahRel', style: 'display:grid;gap:14px' }, h('p.kosong', null, 'Memuat…')); if (isiRel) w.replaceChildren(...badanRel());
  panggil('dataRelawan').then(d => { if (!dlg.open || !isiRel) susunRel(d); }).catch(e => { if (e.kode === 'SESI') return keluar(); if (!isiRel) w.replaceChildren(h('div.info.salah', null, e.message)); });
  return [w];
}
const waRel = o => { const t = timRel(o.id_tim); return 'https://wa.me/' + o.no_wa + '?text=' + encodeURIComponent('Assalamu\'alaikum ' + o.nama + ',\n\nAlhamdulillah, Anda diterima sebagai ' + o.jenis + ' qurban Al-Hanif ' + saya.tahun + (t ? ' di tim *' + t.nama + '*' : '') + '.' + (t && t.koordinator ? '\nKoordinator: ' + t.koordinator + (t.no_wa ? ', wa.me/' + t.no_wa : '') : '') + '\n\nStatus dan QR untuk absen:\n' + alamatWeb + 'relawan.html?t=' + o.kode + '\n\nJazakumullahu khairan.\nPanitia Qurban Yayasan Al-Hanif' + ajakBalas('relawan')); };
const teksTim = t => { const l = isiRel.orang.filter(o => o.status === 'diterima' && o.id_tim === t.id_tim); return '*Tim ' + t.nama + ', qurban ' + saya.tahun + '*\nKoordinator: ' + (t.koordinator || '-') + (t.wakil ? '\nWakil: ' + t.wakil : '') + '\nAnggota: ' + l.length + ' orang\n\n' + l.map((o, i) => (i + 1) + '. ' + o.nama + (o.no_wa ? ', wa.me/' + o.no_wa : '')).join('\n'); };
// Koordinator tim: hanya anggota timnya, absen, dan daftar untuk grupnya. Server juga hanya mengirim data timnya.
const hanyaKoor = () => punya('koordinator') && !punya('admin', 'panitia');
function badanKoor() {
  const d = isiRel; if (!d.tim.length) return [h('div.kartu.kosong', null, 'Akun Anda belum dihubungkan ke tim. Hubungi Admin.')];
  return [h('div.baris', null, h('button.tbl', { onclick: pindaiAbsen }, '📷 Scan absen')), ...d.tim.map(t => { const l = d.orang.filter(o => o.id_tim === t.id_tim).sort((a, b) => !!hadirKini(a) - !!hadirKini(b) || a.nama.localeCompare(b.nama));
    return h('section.kartu', null, h('div.baris', { style: 'justify-content:space-between' }, h('div', null, h('h2', null, titik(t.id_tim), t.nama), h('small', null, l.length + (t.butuh ? ' dari ' + t.butuh : '') + ' orang · ' + l.filter(hadirKini).length + ' hadir hari ini')), l.length > 0 && h('button.tbl.polos.kecil', { onclick: () => salin(teksTim(t), 'Daftar tim disalin') }, 'Salin daftar')),
      l.length ? h('ul.anggota', null, l.map(o => { const kini = hadirKini(o); return h('li.baris', { style: 'justify-content:space-between' }, h('span', null, h('b', null, o.nama), h('small', null, [o.id, o.jenis === 'panitia' ? 'Panitia' : 'Relawan', o.asal, kini && 'hadir ' + tgl(kini.waktu, 1).slice(-5)].filter(Boolean).join(' · '))),
        h('div.baris', null, h('button.tbl.kecil' + (kini ? '.polos' : ''), { onclick: ev => sibuk(ev.currentTarget, 'Menyimpan…', async () => { await panggil('absenRelawan', { id: o.id, hadir: !kini }); await kirimRel('dataRelawan'); }) }, kini ? 'Batalkan hadir' : 'Hadir'), o.no_wa && h('a.tbl.polos.kecil', { href: 'https://wa.me/' + o.no_wa, target: '_blank', rel: 'noopener' }, 'Chat WA'))); })) : h('p', null, 'Belum ada anggota. Anggota ditambahkan oleh Admin atau Panitia.')); })];
}
function badanRel() {
  if (hanyaKoor()) return badanKoor();
  const d = isiRel, s = saringRel, ada = d.orang.filter(o => o.status === 'diterima'), jml = f => d.orang.filter(f).length, relawan = jml(o => o.jenis === 'relawan' && o.status !== 'ditolak'), wadah = h('div', { style: 'display:grid;gap:12px' }), aktif = d.tim.filter(t => t.aktif);
  [...pilihRel].forEach(id => d.orang.some(o => o.id === id) || pilihRel.delete(id));
  const kartu = o => { const t = timRel(o.id_tim), kini = hadirKini(o), minat = timRel(o.minat);
    return h('div.kartu', null, h('div.baris', { style: 'justify-content:space-between' }, h('label.cek', null, h('input', { type: 'checkbox', 'aria-label': 'Pilih ' + o.nama, checked: pilihRel.has(o.id), onchange: ev => { ev.target.checked ? pilihRel.add(o.id) : pilihRel.delete(o.id); isiDaftar(); } }), h('span.idp', null, o.id)), h('span.tanda.st-' + (kini ? 'terkirim' : { menunggu: 'dimuat', diterima: 'siap', ditolak: 'atur' }[o.status]), null, kini ? 'Hadir ' + tgl(kini.waktu, 1).slice(-5) : { menunggu: 'Menunggu', diterima: 'Diterima', ditolak: 'Ditolak' }[o.status])),
      h('div', null, h('b', null, o.nama), h('small', { style: 'display:block' }, [o.jenis === 'panitia' ? 'Panitia' : 'Relawan', o.asal, o.pengajak && 'diajak ' + o.pengajak].filter(Boolean).join(' · ')), t && h('div', null, titik(t.id_tim), t.nama), o.status === 'menunggu' && h('small', { style: 'display:block' }, 'Minat: ' + (minat ? minat.nama : 'terserah panitia')), o.status === 'diterima' && !o.nametag && h('small', { style: 'display:block' }, 'Nametag belum dicetak')),
      h('div.baris', null, o.status === 'diterima' && h('button.tbl.kecil' + (kini ? '.polos' : ''), { onclick: ev => sibuk(ev.currentTarget, 'Menyimpan…', async () => { await panggil('absenRelawan', { id: o.id, hadir: !kini }); await kirimRel('dataRelawan'); }) }, kini ? 'Batalkan hadir' : 'Hadir'), o.status === 'diterima' && o.no_wa && h('a.tbl.polos.kecil', { href: waRel(o), target: '_blank', rel: 'noopener' }, 'Kabari WA'), o.status !== 'diterima' && o.no_wa && h('a.tbl.polos.kecil', { href: 'https://wa.me/' + o.no_wa, target: '_blank', rel: 'noopener' }, 'Chat WA'), h('button.tbl.polos.kecil', { onclick: () => formOrang(o) }, 'Ubah'))); };
  function isiDaftar() {
    const c = s.cari.trim().toLowerCase(), n = pilihRel.size, F = { menunggu: o => o.status === 'menunggu', diterima: o => o.status === 'diterima', hadir: o => o.status === 'diterima' && hadirKini(o), belum: o => o.status === 'diterima' && !hadirKini(o), ditolak: o => o.status === 'ditolak' };
    const l = d.orang.filter(o => (c ? (o.id + ' ' + o.nama + ' ' + o.panggilan + ' ' + o.asal + ' ' + o.pengajak + ' ' + o.no_wa).toLowerCase().includes(c) : F[s.isi](o)) && (!s.tim || (s.tim === '-' ? !o.id_tim : o.id_tim === s.tim)));
    const ke = pilihan('tim', [['', 'Pilih tim'], ...aktif.map(t => [t.id_tim, t.nama + ' (' + ada.filter(o => o.id_tim === t.id_tim).length + (t.butuh ? '/' + t.butuh : '') + ')'])], '', { 'aria-label': 'Tim' });
    const putus = (status, teks) => async () => { await kirimRel('putusRelawan', { ids: [...pilihRel], status, id_tim: status === 'diterima' ? ke.value : '' }); pilihRel.clear(); if (dlg.open) dlg.close(); susunRel(isiRel); pesan(n + teks); };
    const terima = h('button.tbl', { onclick: () => ke.value ? sibuk(terima, 'Menyimpan…', putus('diterima', ' orang masuk tim')) : pesan('Pilih dulu timnya', 'salah') }, 'Terima di tim ini');
    wadah.replaceChildren(l.length ? h('div.baris', null, h('small', null, l.length + ' orang'), h('button.tbl.polos.kecil', { onclick: () => { l.forEach(o => pilihRel.add(o.id)); isiDaftar(); } }, 'Pilih semua')) : '', l.length ? h('div.petakFoto', null, l.slice(0, s.batas).map(kartu)) : h('div.kartu.kosong', null, d.orang.length ? 'Tidak ada yang cocok dengan pilihan ini.' : 'Belum ada yang terdaftar.'),
      l.length > s.batas ? h('button.tbl.polos', { onclick: () => { s.batas += 40; isiDaftar(); } }, 'Tampilkan lebih banyak') : '',
      n ? h('div.aksiSapi', null, h('b', null, n + ' dipilih'), ke, terima, h('button.tbl.polos', { onclick: () => { const b = h('button.tbl.bahaya', { onclick: () => sibuk(b, 'Menyimpan…', putus('ditolak', ' orang ditolak')) }, 'Ya, tolak ' + n + ' orang'); dialog('Tolak pendaftaran', h('p', null, 'Di halaman pendaftar tertulis bahwa jumlah relawan sudah terpenuhi. Keputusan ini masih bisa diubah.'), b); } }, 'Tolak'), h('button.tbl.polos', { onclick: () => { pilihRel.clear(); isiDaftar(); } }, 'Batal')) : '');
  }
  isiDaftar(); const ubah = k => ev => { s[k] = ev.target.value; s.batas = 40; isiDaftar(); }, buka = h('button.tbl' + (d.buka ? '.polos' : '') + '.kecil', { onclick: () => sibuk(buka, 'Menyimpan…', () => kirimRel('aturRelawan', { buka: !d.buka })) }, d.buka ? 'Tutup pendaftaran' : 'Buka pendaftaran');
  return [h('div.kartu', null, h('div.baris', { style: 'justify-content:space-between' }, h('div', null, h('b', null, 'Pendaftaran relawan ' + (d.buka ? 'dibuka' : 'ditutup')), h('small', { style: 'display:block' }, relawan + ' relawan' + (d.batas ? ' dari batas ' + d.batas : ', belum ada batas jumlah'))), h('div.baris', null, buka, h('button.tbl.polos.kecil', { onclick: () => salin(alamatWeb + 'relawan.html?baru', 'Link pendaftaran disalin') }, 'Salin link'), h('button.tbl.polos.kecil', { onclick: () => formulir('Batas jumlah relawan', 'Simpan', async x => { await kirimRel('aturRelawan', x); dlg.close(); pesan('Batas tersimpan'); }, bidang('Paling banyak', h('input', { name: 'batas', type: 'number', min: 0, max: 1000, value: d.batas || '' }), 'Form tertutup sendiri saat batas tercapai. Kosongkan bila tanpa batas. Panitia tidak dihitung.')) }, 'Atur batas')))),
    h('div.angkaKecil', null, [['Menunggu', jml(o => o.status === 'menunggu')], ['Diterima', ada.length], ['Hadir hari ini', ada.filter(hadirKini).length], ['Nametag belum dicetak', ada.filter(o => !o.nametag).length]].map(([a, b]) => h('div.kartu', null, h('small', null, a), h('b', null, b)))),
    h('div.baris', null, h('button.tbl', { onclick: pindaiAbsen }, '📷 Scan absen'), h('button.tbl.polos', { onclick: () => formOrang() }, 'Tambah orang'), h('button.tbl.polos', { onclick: formMassal }, 'Input massal'), h('button.tbl.polos', { onclick: dialogTag }, 'Cetak nametag')),
    h('section.kartu', null, h('div.baris', { style: 'justify-content:space-between' }, h('h2', null, 'Tim'), h('button.tbl.polos.kecil', { onclick: () => formTim() }, 'Tambah tim')), aktif.length ? h('ul.anggota', null, aktif.map(t => { const l = ada.filter(o => o.id_tim === t.id_tim), kurang = t.butuh - l.length;
        return h('li.baris', { style: 'justify-content:space-between' }, h('span', null, h('b', null, titik(t.id_tim), t.nama), h('small', null, (t.koordinator ? 'Koordinator ' + t.koordinator + (t.wakil ? ', wakil ' + t.wakil : '') : 'Koordinator belum diisi')), h('small', null, l.length + (t.butuh ? ' dari ' + t.butuh : '') + ' orang · ' + l.filter(hadirKini).length + ' hadir hari ini', t.butuh > 0 && kurang !== 0 && h('span.' + (kurang > 0 ? 'minus' : 'plus'), null, kurang > 0 ? ' · kurang ' + kurang : ' · lebih ' + -kurang))),
          h('div.baris', null, l.length > 0 && (t.no_wa ? h('a.tbl.polos.kecil', { href: 'https://wa.me/' + t.no_wa + '?text=' + encodeURIComponent(teksTim(t)), target: '_blank', rel: 'noopener' }, 'Kirim daftar ke koordinator') : h('button.tbl.polos.kecil', { onclick: () => salin(teksTim(t), 'Daftar tim disalin') }, 'Salin daftar')), h('button.tbl.polos.kecil', { onclick: () => formTim(t) }, 'Ubah'))); })) : h('div', null, h('p', null, 'Belum ada tim.'), h('button.tbl.polos', { onclick: ev => sibuk(ev.currentTarget, 'Menyimpan…', () => kirimRel('aturTim', { umum: true })) }, 'Isi dengan tim umum'))),
    h('div.kartu.saringKalung', null, bidang('Cari', h('input', { type: 'search', placeholder: 'Nama, nomor, asal, atau pengajak', value: s.cari, oninput: ubah('cari') })), bidang('Tampilkan', pilihan('', [['menunggu', 'Menunggu keputusan'], ['diterima', 'Diterima'], ['hadir', 'Hadir hari ini'], ['belum', 'Belum hadir hari ini'], ['ditolak', 'Ditolak']], s.isi, { onchange: ubah('isi') })), bidang('Tim', pilihan('', [['', 'Semua tim'], ['-', 'Belum punya tim'], ...d.tim.map(t => [t.id_tim, t.nama])], s.tim, { onchange: ubah('tim') }))), wadah];
}
function formTim(t) {
  const f = formulir(t ? 'Ubah tim' : 'Tambah tim', 'Simpan', async x => { await kirimRel('aturTim', Object.assign(x, { id_tim: t && t.id_tim, aktif: !t || f.elements.aktif.checked })); dlg.close(); pesan('Tim tersimpan'); }, bidang('Nama tim', h('input', { name: 'nama', required: true, maxlength: 50, value: t ? t.nama : '' })), bidang('Koordinator', h('input', { name: 'koordinator', maxlength: 60, value: t ? t.koordinator : '' })),
    bidang('WhatsApp koordinator', h('input', { name: 'no_wa', type: 'tel', value: t ? t.no_wa : '' }), 'Tampil di halaman anggota tim yang sudah diterima.'), bidang('Wakil', h('input', { name: 'wakil', maxlength: 60, value: t ? t.wakil : '' })), bidang('Kebutuhan orang', h('input', { name: 'butuh', type: 'number', min: 0, max: 500, value: t && t.butuh || '' })), t && h('label.cek', null, h('input', { type: 'checkbox', name: 'aktif', checked: t.aktif }), 'Masih dipakai'));
}
function formOrang(o, hadir) {
  const ref = acak(), aktif = isiRel.tim.filter(t => t.aktif || (o && t.id_tim === o.id_tim)), nama = o ? h('input', { name: 'nama', required: true, maxlength: 80, value: o.nama }) : h('textarea', { name: 'nama', required: true, rows: 2 });
  const f = formulir(o ? 'Ubah ' + o.id : 'Tambah orang', 'Simpan', async x => { await kirimRel('simpanRelawan', Object.assign(x, { id: o && o.id, ref_klien: o ? undefined : ref, hadir: !o && f.elements.hadir.checked })); dlg.close(); pesan('Data tersimpan'); }, bidang('Sebagai', pilihan('jenis', [['relawan', 'Relawan'], ['panitia', 'Panitia']], o ? o.jenis : 'relawan')), bidang('Nama lengkap', nama, o ? '' : 'Boleh beberapa sekaligus, satu baris satu nama. Panggilan dan WhatsApp hanya tersimpan bila namanya satu.'),
    bidang('Nama panggilan', h('input', { name: 'panggilan', maxlength: 30, value: o ? o.panggilan : '' }), 'Dicetak besar di nametag. Bila kosong, dipakai nama lengkap.'), bidang('WhatsApp', h('input', { name: 'no_wa', type: 'tel', value: o ? o.no_wa : '' }), 'Boleh dikosongkan.'), bidang('Tim', pilihan('id_tim', [['', 'Belum ditentukan'], ...aktif.map(t => [t.id_tim, t.nama])], o ? o.id_tim : '')),
    bidang('Asal atau lembaga', h('input', { name: 'asal', maxlength: 80, value: o ? o.asal : '' })), bidang('Diajak oleh', h('input', { name: 'pengajak', maxlength: 60, value: o ? o.pengajak : '' })), !o && h('label.cek', null, h('input', { type: 'checkbox', name: 'hadir', checked: !!hadir }), 'Sudah datang, langsung absen hari ini'));
  if (o) f.append(h('button.tbl.bahaya', { type: 'button', onclick: ev => { if (confirm('Hapus ' + o.nama + ' dari daftar?')) sibuk(ev.target, 'Menghapus…', async () => { await kirimRel('simpanRelawan', { id: o.id, jenis: o.jenis, hapus: true }); dlg.close(); pesan('Data dihapus'); }); } }, 'Hapus dari daftar'));
}

/* ---------- Input massal ---------- */
// Satu baris satu orang. Nomor urut di depan dibuang; nomor HP boleh di baris yang sama atau di baris bawahnya.
function uraiDaftar(teks) {
  const l = [];
  String(teks).split('\n').forEach(b => {
    const hp = cariNomor(b)[0] || '', nama = b.replace(/https?:\/\/\S+|wa\.me\/\S+/g, ' ').replace(/\+?\(?\d[\d\s().-]{6,}\d/g, ' ').replace(/^\s*[(#]?\d{1,3}\s*[.):-]*\s*/, '').replace(/[\s,;:|\/()=-]+$/, '').replace(/^[\s,;:|*•·=-]+/, '').replace(/\s+/g, ' ').trim();
    if (!/\p{L}/u.test(nama)) { const a = l[l.length - 1]; if (hp && a && !a.no_wa) a.no_wa = hp; return; }
    if (!hp && /^(no\.?|nomor|nama|daftar)\b.*\b(nama|hp|wa|relawan|panitia|lengkap|telepon)\b/i.test(nama) || /^nama$/i.test(nama)) return;
    l.push({ nama: nama.slice(0, 80), no_wa: hp });
  }); return l;
}
const rapiHp = s => { const n = String(s).replace(/\D/g, ''); return n.startsWith('0') ? '62' + n.slice(1) : n.startsWith('8') ? '62' + n : n; };
/** Isian disimpan di memori sampai tersimpan, supaya tidak hilang bila dialog tertutup tidak sengaja. */
function formMassal() {
  const m = massal = massal || { jenis: 'relawan', asal: '', pengajak: '', id_tim: '', baris: [], ref: acak() }, MAKS = 100, daftar = h('div.massal'), ket = h('small', { role: 'status' }), jml = h('b'); let sibukBaca = false;
  const tempel = h('textarea', { rows: 3, placeholder: '1. Budi Santoso 081234567890\n2. Ahmad Fauzi', 'aria-label': 'Daftar nama' });
  const isiBaris = () => m.baris.filter(b => b.nama.trim() || b.no_wa.trim());
  function periksa() {
    const ada = new Map(isiRel.orang.filter(o => o.no_wa).map(o => [o.no_wa, o])), nama = new Map(isiRel.orang.map(o => [o.nama.toLowerCase(), o])), hpDi = new Map(); let salah = 0;
    m.baris.forEach((b, i) => { const n = b.nama.trim(), hp = rapiHp(b.no_wa); let t = '', keras = true; if (n || hp) t = n.length < 3 ? 'Isi nama lengkapnya.' : hp && !/^628\d{7,12}$/.test(hp) ? 'Nomor HP belum benar. Perbaiki atau kosongkan.' : hp && ada.has(hp) ? 'Nomor ini sudah terdaftar: ' + ada.get(hp).id + ' ' + ada.get(hp).nama + '.' : hp && hpDi.has(hp) ? 'Nomornya sama dengan baris ' + (hpDi.get(hp) + 1) + '.' : '';
      if (!t && nama.has(n.toLowerCase())) { t = 'Nama yang sama sudah ada: ' + nama.get(n.toLowerCase()).id + '. Hapus bila orangnya sama.'; keras = false; } if (hp && !hpDi.has(hp)) hpDi.set(hp, i);
      b.tanda.textContent = t; b.tanda.hidden = !t; b.tanda.className = keras ? 'minus' : ''; if (t && keras) salah++; });
    const n = isiBaris().length; jml.textContent = n + ' orang'; tombol.textContent = n ? 'Simpan ' + n + ' orang' : 'Simpan'; tombol.disabled = !n || salah > 0 || sibukBaca; return salah;
  }
  function satu(b) {
    b.tanda = h('small', { hidden: true }); const tahan = ev => { if (ev.key === 'Enter') { ev.preventDefault(); const l = [...daftar.querySelectorAll('input')], x = l[l.indexOf(ev.target) + 1]; if (x) x.focus(); else tambah([{ nama: '', no_wa: '' }], true); } };
    const el = h('div', null, h('input', { value: b.nama, maxlength: 80, placeholder: 'Nama', 'aria-label': 'Nama', autocomplete: 'off', onkeydown: tahan, oninput: ev => { b.nama = ev.target.value; periksa(); } }), h('input', { value: b.no_wa, type: 'tel', maxlength: 20, placeholder: 'HP (boleh kosong)', 'aria-label': 'Nomor HP', autocomplete: 'off', onkeydown: tahan, oninput: ev => { b.no_wa = ev.target.value; periksa(); } }),
      h('button.tbl.polos.kecil', { type: 'button', 'aria-label': 'Hapus baris', onclick: () => { m.baris.splice(m.baris.indexOf(b), 1); el.remove(); periksa(); } }, '×'), b.tanda); return el;
  }
  /** Mengembalikan jumlah yang masuk; baris yang sama persis (foto yang terulang) dilewati. */
  function tambah(l, fokus) {
    const kunci = b => b.nama.trim().toLowerCase() + '|' + rapiHp(b.no_wa), ada = new Set(m.baris.map(kunci)); let n = 0, lebih = 0;
    if (!fokus) m.baris.filter(b => !b.nama.trim() && !b.no_wa.trim()).forEach(b => m.baris.splice(m.baris.indexOf(b), 1));
    l.forEach(b => { if (!fokus && ada.has(kunci(b))) return; if (m.baris.length >= MAKS) return lebih++; ada.add(kunci(b)); m.baris.push(b); n++; });
    daftar.replaceChildren(...m.baris.map(satu)); periksa(); if (lebih) pesan('Paling banyak ' + MAKS + ' orang sekali simpan. ' + lebih + ' nama belum masuk.', 'salah'); if (fokus) [...daftar.querySelectorAll('input')].at(-2)?.focus(); return n;
  }
  async function baca(berkas) {
    const l = [...berkas]; if (!l.length || sibukBaca) return; sibukBaca = true; tblFoto.forEach(b => { b.disabled = true; }); let n = 0, terbaca = 0; const gagal = []; periksa();
    for (let i = 0; i < l.length; i++) { ket.textContent = 'Membaca kertas' + (l.length > 1 ? ' ' + (i + 1) + ' dari ' + l.length : '') + '… bisa sampai setengah menit.'; try { const r = await panggil('bacaRelawan', { berkas: await siapkanBerkas(l[i], l[i].type !== 'application/pdf', 2200) }); terbaca += r.orang.length; n += tambah(r.orang); } catch (e) { if (e.kode === 'SESI') return keluar(); gagal.push(e.message); } }
    sibukBaca = false; tblFoto.forEach(b => { b.disabled = false; }); periksa(); ket.textContent = (n ? n + ' nama terbaca. Cocokkan dulu dengan kertasnya, terutama ejaan nama dan nomor HP. ' : terbaca ? 'Semua nama di foto ini sudah ada di daftar bawah. ' : gagal.length ? '' : 'Tidak ada daftar nama di foto ini. ') + [...new Set(gagal)].join(' ');
  }
  const pilih = (teks, utama, atr) => { const i = h('input', Object.assign({ type: 'file', hidden: true, onchange: () => { const l = [...i.files]; i.value = ''; baca(l); } }, atr)); return [h('button.tbl' + (utama ? '' : '.polos'), { type: 'button', onclick: () => i.click() }, teks), i]; };
  const tblFoto = saya.ai ? [...pilih('📷 Foto kertas', true, { accept: 'image/*', capture: 'environment' }), ...pilih('Pilih gambar atau PDF', false, { accept: 'image/*,application/pdf', multiple: true })] : [];
  const f = formulir('Input relawan massal', 'Simpan', async () => {
    const l = isiBaris(); if (!l.length) throw new Error('Daftarnya masih kosong.');
    await kirimRel('imporRelawan', { jenis: m.jenis, asal: m.asal, pengajak: m.pengajak, id_tim: m.id_tim, ref_klien: m.ref, baris: l.map(b => ({ nama: b.nama, no_wa: b.no_wa })) }); massal = null; dlg.close(); saringRel.isi = 'diterima'; susunRel(isiRel); pesan(l.length + ' orang tersimpan');
  }, h('p', null, 'Bagian ini diisi sekali untuk semua nama di daftar.'), h('div.dua', null, bidang('Diajak oleh', h('input', { name: 'pengajak', maxlength: 60, required: true, value: m.pengajak })), bidang('Nama lembaga', h('input', { name: 'asal', maxlength: 80, value: m.asal, placeholder: 'Kosongkan bila tidak ada' }))),
    h('div.dua', null, bidang('Sebagai', pilihan('jenis', [['relawan', 'Relawan'], ['panitia', 'Panitia']], m.jenis)), bidang('Tim', pilihan('id_tim', [['', 'Belum ditentukan'], ...isiRel.tim.filter(t => t.aktif).map(t => [t.id_tim, t.nama])], m.id_tim))),
    h('div', { style: 'display:grid;gap:8px' }, h('b', null, 'Kertas daftar relawan'), saya.ai ? h('div.baris', null, tblFoto) : h('div.info', null, 'Pembacaan foto otomatis belum diaktifkan. Tempel atau ketik daftarnya di bawah.'), ket),
    h('details', { open: !saya.ai }, h('summary', null, 'Tempel dari teks'), h('div', { style: 'display:grid;gap:8px;margin-top:8px' }, tempel, h('button.tbl.polos', { type: 'button', onclick: () => { const l = uraiDaftar(tempel.value), n = tambah(l); if (!l.length) return pesan('Belum ada nama di teks itu', 'salah'); tempel.value = ''; ket.textContent = n + ' nama ditambahkan.'; } }, 'Masukkan ke daftar'))),
    h('div.baris', { style: 'justify-content:space-between' }, jml, h('button.tbl.polos.kecil', { type: 'button', onclick: () => tambah([{ nama: '', no_wa: '' }], true) }, 'Tambah baris')), daftar);
  const tombol = f.lastElementChild; f.addEventListener('input', ev => { if (ev.target.name in m) m[ev.target.name] = ev.target.value; }); tambah([]);
}

/* ---------- Nametag ---------- */
// Tanpa o = nametag kosong untuk yang datang mendadak; nama dan timnya ditulis tangan.
const isiTag = o => { const t = o && timRel(o.id_tim), jenis = o ? o.jenis.toUpperCase() : 'RELAWAN';
  return h('div.label.nt', { style: '--tim:' + (t ? warnaTim(t.id_tim) : '#37474f') }, h('div.tag', null, h('div.kopTag', null, h('img', { src: 'ikon/logo.svg', alt: '' }), h('div', null, h('b', null, jenis), h('b', null, 'QURBAN ' + saya.tahun), h('span', null, 'Yayasan Al-Hanif Cilegon'))),
    h('div.badanTag', { style: !o && 'grid-template-rows:minmax(0,1fr)' }, o ? h('div.namaTag', null, h('div.pas', { 'data-maks': 17 }, h('span', null, o.panggilan || o.nama)), o.panggilan && o.panggilan !== o.nama && h('small', null, o.nama)) : h('div.garisTag'), o && h('div.qrTag', null, gambarQr(alamatWeb + 'panel.html#r=' + Number(o.id.slice(1))), h('small', null, o.id))),
    h('div.kakiTag' + (o ? '' : '.tulis'), null, h('div.pas', { 'data-maks': 8 }, h('span', null, t ? 'Tim ' + t.nama : o ? '' : 'Tim:'))))); };
function lembarTag(l) {
  let u = $('#ukurKalung'); if (!u) document.body.append(u = h('div', { id: 'ukurKalung', 'aria-hidden': 'true' })); const el = l.map(isiTag), hal = []; u.replaceChildren(...el); paskanHuruf(u); u.replaceChildren();
  for (let i = 0; i < el.length; i += 8) hal.push(h('div.halTag', null, el.slice(i, i + 8))); return { el, hal };
}
function siapkanTag() { if (!saya || tab !== 'relawan' || !cetakTag || !isiRel) return; $('#cetak')?.remove(); document.body.append(h('div', { id: 'cetak' }, h('style', null, '@page{size:330mm 215mm;margin:0}'), lembarTag(cetakTag).hal)); }
addEventListener('beforeprint', siapkanTag); addEventListener('afterprint', () => { cetakTag = null; });
function dialogTag() {
  const ada = isiRel.orang.filter(o => o.status === 'diterima'), dipilih = ada.filter(o => pilihRel.has(o.id)), contoh = h('div.contohTag'), ket = h('small', { role: 'status' }), jumlah = h('input', { type: 'number', min: 1, max: 80, value: 8, oninput: () => susun() }), bJumlah = bidang('Jumlah nametag kosong', jumlah, 'Nama dan tim ditulis tangan, untuk yang datang tanpa mendaftar. Tidak ada QR-nya, jadi catat juga lewat "Tambah orang".');
  const siapa = pilihan('', [...(dipilih.length ? [['pilih', 'Yang dicentang (' + dipilih.length + ')']] : []), ['baru', 'Belum dicetak (' + ada.filter(o => !o.nametag).length + ')'], ['semua', 'Semua yang diterima (' + ada.length + ')'], ...isiRel.tim.filter(t => ada.some(o => o.id_tim === t.id_tim)).map(t => [t.id_tim, 'Tim ' + t.nama + ' (' + ada.filter(o => o.id_tim === t.id_tim).length + ')']), ['kosong', 'Nametag kosong']], dipilih.length ? 'pilih' : 'baru', { onchange: () => susun() });
  const ambil = () => { const v = siapa.value; return v === 'kosong' ? Array(Math.min(80, Math.max(0, Math.floor(Number(jumlah.value)) || 0))).fill(null) : v === 'pilih' ? dipilih : v === 'baru' ? ada.filter(o => !o.nametag) : v === 'semua' ? ada : ada.filter(o => o.id_tim === v); };
  const tandai = h('button.tbl.polos', { hidden: true, onclick: () => { const ids = ambil().filter(Boolean).map(o => o.id); sibuk(tandai, 'Menyimpan…', async () => { await kirimRel('tandaiNametag', { ids }); dlg.close(); pesan(ids.length + ' nametag ditandai sudah dicetak'); }); } }, 'Tandai sudah dicetak');
  const cetak = h('button.tbl', { onclick: () => sibuk(cetak, 'Menyiapkan…', async () => { await document.fonts.ready; cetakTag = ambil(); siapkanTag(); tandai.hidden = siapa.value === 'kosong'; print(); }) }, 'Cetak');
  function susun() { const l = ambil(), tanpa = l.filter(o => o && !o.id_tim).length; bJumlah.hidden = siapa.value !== 'kosong'; tandai.hidden = true; cetak.disabled = !l.length; ket.textContent = l.length + ' nametag, ' + Math.ceil(l.length / 8) + ' lembar F4.' + (tanpa ? ' ' + tanpa + ' orang belum punya tim.' : ''); contoh.replaceChildren(...(l.length ? lembarTag(l.slice(0, 1)).el : [])); }
  dialog('Cetak nametag', bidang('Untuk siapa', siapa), bJumlah, contoh, ket, h('p', null, 'Ukuran 8 × 10 cm tegak, 8 per lembar, warnanya berbeda tiap tim. Pada jendela cetak, pilih kertas F4 atau Folio (21,5 × 33 cm) mendatar (landscape), margin "Tidak ada", dan skala 100%.'), cetak, tandai); susun();
}

/* ---------- Absen ---------- */
function pindaiAbsen() {
  bip(true); const video = h('video', { playsinline: true, muted: true, autoplay: true }), ket = h('small', { role: 'status' }), hasil = h('ul.anggota'), ketik = h('input', { inputmode: 'numeric', autocomplete: 'off', placeholder: 'Nomor relawan', 'aria-label': 'Nomor relawan' }), antre = [], sudah = new Set(); let jalan = false, berubah = false; video.muted = true;
  const ulang = h('button.tbl.polos', { type: 'button', hidden: true, onclick: () => kamera() }, 'Nyalakan kamera'), kamera = () => { ulang.hidden = true; ket.textContent = 'Arahkan kamera ke QR di nametag atau HP relawan.'; nyalakanKamera(video, t => { const id = idRel(t); id ? terima(id) : (bip(false), ket.textContent = 'QR ini bukan nametag qurban ' + saya.tahun + '.'); }).catch(e => { ket.textContent = e.message; ulang.hidden = false; }); };
  function terima(id) { const n = Number(id); if (sudah.has(n)) { ket.textContent = 'Nomor ' + n + ' sudah discan.'; return; } sudah.add(n); bip(true); const li = h('li', null, h('b', null, 'R' + String(n).padStart(3, '0') + ' '), h('span', null, 'menyimpan…')); hasil.prepend(li); while (hasil.children.length > 30) hasil.lastChild.remove(); ket.textContent = 'Terbaca. Lanjut ke orang berikutnya.'; antre.push({ n, li }); kerjakan(); }
  async function kerjakan() {
    if (jalan) return; jalan = true;
    while (antre.length) { const x = antre.shift(), t = x.li.lastChild; try { const r = await panggil('absenRelawan', { id: x.n, hadir: true }); berubah = true; t.textContent = r.nama + (r.tim ? ', tim ' + r.tim : ', belum punya tim') + (r.sudah ? ' (sudah absen ' + tgl(r.waktu, 1).slice(-5) + ')' : ' ✓'); } catch (e) { sudah.delete(x.n); bip(false); t.textContent = 'GAGAL: ' + e.message; x.li.firstChild.className = 'minus'; if (e.kode === 'SESI') { jalan = false; return keluar(); } } }
    jalan = false; if (!dlg.open) segar();
  }
  const segar = () => { if (berubah && !jalan) { berubah = false; kirimRel('dataRelawan').catch(() => {}); } };
  dialog('Scan absen relawan', h('div.layarScan', null, video), ket, ulang, h('form.baris.ketikId', { onsubmit: ev => { ev.preventDefault(); const v = ketik.value.replace(/\D/g, ''); ketik.value = ''; if (Number(v)) terima(v); } }, h('small', null, 'QR tidak terbaca? Ketik nomor di nametag. Untuk R012, cukup ketik 12.'), ketik, h('button.tbl.polos', null, 'Hadir')), hanyaKoor() ? h('small', null, 'Yang datang tanpa mendaftar dicatat oleh Admin atau Panitia.') : h('button.tbl.polos', { type: 'button', onclick: () => formOrang(null, true) }, 'Datang tanpa mendaftar'), hasil);
  dlg.addEventListener('close', segar, { once: true }); kamera();
}
// Nametag yang discan dengan kamera HP biasa membuka panel.html#r=12.
async function bukaRelawan() {
  const m = /^#r=(\d{1,5})$/.exec(location.hash); if (!m || !saya || !waktuMuat) return; history.replaceState(null, '', location.pathname);
  if (!punya('admin', 'panitia', 'koordinator')) return dialog('Nametag relawan', h('p', null, 'Absen dilakukan oleh Admin, Panitia, atau koordinator timnya.'));
  tab = 'relawan'; try { isiRel = await panggil('dataRelawan'); } catch (e) { return pesan(e.message, 'salah'); } siapaRel = saya.username; gambar(); const o = isiRel.orang.find(x => Number(x.id.slice(1)) === Number(m[1])); if (!o) return dialog('Nametag relawan', h('div.info.salah', null, hanyaKoor() ? 'Orang ini bukan anggota tim Anda.' : 'Nomor ini tidak ada di daftar.'));
  const t = timRel(o.id_tim), kini = hadirKini(o), b = h('button.tbl', { onclick: () => sibuk(b, 'Menyimpan…', async () => { await panggil('absenRelawan', { id: o.id, hadir: true }); await kirimRel('dataRelawan'); dlg.close(); pesan(o.nama + ' hadir'); }) }, 'Hadir hari ini');
  dialog(o.id, h('div.besar', null, o.nama), h('div', null, (o.jenis === 'panitia' ? 'Panitia' : 'Relawan') + (t ? ', tim ' + t.nama : ', belum punya tim')), o.status !== 'diterima' ? h('div.info.salah', null, 'Belum diterima sebagai relawan.') : kini ? h('div.info', null, 'Sudah absen ' + tgl(kini.waktu, 1)) : b);
}
addEventListener('hashchange', bukaRelawan);
