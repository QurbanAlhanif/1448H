// Data hewan: serah terima saat datang, isi kandang dibanding pesanan, serta hewan sakit atau mati dan penggantinya.
const KONDISI_HEWAN = { sakit: 'Sakit', sembuh: 'Sudah sembuh', mati: 'Mati', dikembalikan: 'Dikembalikan ke vendor' };
const PENGGANTI_HEWAN = { perlu: 'Pengganti belum ada', datang: 'Pengganti sudah datang', tidak: 'Tidak perlu pengganti' };
const urusanHewan = m => m.kondisi === 'sakit' || m.pengganti === 'perlu' || belumKabar(m).length > 0; // masih perlu ditangani
const beda = n => n ? h('span.' + (n < 0 ? 'minus' : 'plus'), null, (n > 0 ? '+' : '') + n) : '0';
// Kabar ke pequrban bila hewannya diganti. Sapi patungan dimiliki beberapa orang, jadi semuanya dikabari.
const belumKabar = m => (m.pemilik || []).filter(o => !o.kabar);
const centangKabar = () => data.fitur_panitia && data.wa_aktif && h('label.cek', null, h('input', { type: 'checkbox', name: 'kabari', checked: true }), h('span', null, 'Kabari pequrban lewat WA otomatis'));
function teksKabar(m) {
  const l = m.pemilik || [], k = l.filter(o => o.kabar), x = k.length && k[k.length - 1].kabar; if (!l.length) return null;
  return h('small', null, x ? (k.length === l.length ? 'Pequrban dikabari ' : k.length + ' dari ' + l.length + ' pequrban dikabari ') + tgl(x.waktu, 1) + (x.cara === 'otomatis' ? ' lewat WA otomatis' : ' oleh ' + x.oleh) : 'Pequrban belum dikabari');
}
function dialogKabar(m, susun) {
  const l = belumKabar(m), b = h('button.tbl', { onclick: () => sibuk(b, 'Mengirim…', async () => { susun(await panggil('kabarGanti', { id_masalah: m.id_masalah })); dlg.close(); pesan('Kabar masuk antrian WhatsApp'); }) }, 'Kirim WA otomatis ke ' + l.length + ' pequrban');
  const manual = o => { const p = data.pesanan.find(x => x.id === o.id); return p && bisaWa(p) && h('a.tbl.polos.kecil', { target: '_blank', rel: 'noopener', href: 'https://wa.me/' + (p.no_hp_notifikasi || p.no_hp) + '?text=' + encodeURIComponent(salamWa(p) + o.teks + (p.link ? '\n\nPantau pesanan di sini:\n' + p.link : '') + '\n\nJazakumullahu khairan.\nPanitia Qurban Yayasan Al-Hanif' + ajakBalas('ganti')),
    onclick: () => { panggil('kabarGanti', { id_masalah: m.id_masalah, id: o.id, manual: true }).then(d => { susun(d); dlg.close(); }).catch(e => pesan(e.message, 'salah')); } }, 'Kabari WA'); };
  dialog('Kabari hewan diganti', h('div.info.pesanWa', null, l[0].teks.replace(/\*/g, '')), h('ul.anggota', null, l.map(o => h('li.baris', { style: 'justify-content:space-between' }, h('span', null, 'ID#' + o.id + ' ' + o.nama), manual(o)))), data.wa_aktif ? b : h('p', null, 'WhatsApp otomatis belum aktif. Hubungi pequrbannya langsung.'));
}
let isiHewan = null, siapaHewan = '';
function tabHewan() {
  if (siapaHewan !== saya.username) { isiHewan = null; siapaHewan = saya.username; }
  const wadah = h('div', { id: 'dataHewan', style: 'display:grid;gap:14px' }, h('p.kosong', null, 'Memuat…'));
  const susun = d => { isiHewan = d; wadah.replaceChildren(...badanHewan(d, susun)); };
  if (isiHewan) susun(isiHewan);
  panggil('dataHewan').then(d => { if (!dlg.open || !isiHewan) susun(d); }).catch(e => { if (e.kode === 'SESI') return keluar(); if (!isiHewan) wadah.replaceChildren(h('div.info.salah', null, e.message)); });
  return [wadah];
}
function badanHewan(d, susun) {
  const kelola = punya('admin', 'panitia'), l = d.hewan.filter(x => x.pesanan || x.datang || x.sakit || x.hilang), jml = k => l.reduce((t, x) => t + x[k], 0), kolom = ['datang', 'hilang', 'keluar', 'sembelih', 'ada'];
  const urus = d.masalah.filter(urusanHewan), beres = d.masalah.filter(m => !urusanHewan(m));
  const barisMasalah = m => h('li.baris', { style: 'justify-content:space-between' }, h('span', null, h('b', null, m.kelas + (m.id_pesanan ? ' ID#' + m.id_pesanan : ', ' + m.ekor + ' ekor')), h('small', null, KONDISI_HEWAN[m.kondisi] + ' · ' + PENGGANTI_HEWAN[m.pengganti]), h('small', null, tgl(m.waktu, 1) + ', ' + m.dicatat_oleh + (m.keterangan ? ' · ' + m.keterangan : '')), teksKabar(m)), h('div.baris', null, belumKabar(m).length > 0 && h('button.tbl.kecil', { onclick: () => dialogKabar(m, susun) }, 'Kabari pequrban'), h('button.tbl.polos.kecil', { onclick: () => cetakMati(m) }, 'Berita acara'), h('button.tbl.polos.kecil', { onclick: () => formMasalah(d, susun, m) }, 'Ubah')));
  return [h('div.baris', null, h('button.tbl', { onclick: () => formDatang(d, susun) }, 'Catat hewan datang'), h('button.tbl.polos', { onclick: () => formMasalah(d, susun) }, 'Lapor sakit atau mati')), ...[kartuCek(d, susun)].filter(Boolean),
    ...((d.jalan || []).length ? [h('section.kartu', null, h('h2', null, 'Di jalan dari vendor'), h('ul.anggota', null, d.jalan.map(r => h('li.garis', { style: 'display:grid;gap:8px' }, h('span', null, h('b', null, r.vendor + ', ' + jmlBaris(r.baris, 'ekor') + ' ekor'), h('small', null, 'Berangkat ' + tgl(r.waktu, 1) + ' · ' + r.petugas + (r.kendaraan ? ' · ' + r.kendaraan : '') + (r.keterangan ? ' · ' + r.keterangan : '')), h('small', null, r.baris.map(b => b.kelas + ' ' + b.ekor).join(', '))),
      h('div.baris', null, h('button.tbl.kecil', { onclick: () => formDatang(d, susun, r) }, 'Catat sudah tiba'), r.ada_foto && h('button.tbl.polos.kecil', { onclick: ev => sibuk(ev.target, 'Membuka…', async () => dialog('Foto keberangkatan', await gambarFoto('fotoPengadaan', { jenis: 'berangkat', id: r.id_berangkat }, 'Foto keberangkatan dari ' + r.vendor))) }, 'Lihat foto'))))))] : []),
    h('section.kartu', null, h('h2', null, 'Isi kandang'), l.length ? h('div.gulir', null, h('table.rekap', null, h('thead', null, h('tr', null, ['Jenis', 'Pesanan', 'Datang', 'Mati/kembali', 'Sudah keluar', 'Disembelih', 'Ada di kandang', 'Lebih/kurang'].map((k, i) => h('th' + (i ? '.angka' : ''), null, k)))),
        h('tbody', null, l.map(x => h('tr', null, h('td', null, x.kelas, x.sakit > 0 && h('small', null, x.sakit + ' sakit')), h('td.angka', null, x.pesanan), kolom.map(k => h('td.angka', null, angka(x[k]))), h('td.angka', null, beda(x.selisih))))),
        h('tfoot', null, h('tr', null, h('td', null, 'Jumlah'), h('td.angka', null, jml('pesanan')), kolom.map(k => h('td.angka', null, angka(jml(k)))), h('td.angka'))))) : h('p', null, 'Belum ada pesanan atau hewan yang datang.'),
      h('small', null, 'Angka dalam ekor. "Sudah keluar" dihitung dari hewan yang ditandai dimuat atau terkirim di menu Pengiriman, dan yang diambil sendiri di kandang. "Disembelih" dihitung dari tombol Selesai di Antrian, menu Kendali hari H, foto sembelih, atau daging yang sudah siap.')),
    h('section.kartu', null, h('h2', null, 'Sakit, mati, dan pengganti'), urus.length ? h('ul.anggota', null, urus.map(barisMasalah)) : h('p', null, 'Tidak ada yang perlu ditangani.'), beres.length > 0 && h('details', null, h('summary', null, beres.length + ' laporan sudah selesai'), h('ul.anggota', { style: 'margin-top:10px' }, beres.map(barisMasalah)))),
    h('section.kartu', null, h('h2', null, 'Riwayat kedatangan'), d.datang.length ? h('ul.anggota', null, d.datang.map(x => { const kurang = x.baris.reduce((t, b) => t + (b.dipesan === null ? 0 : b.ekor - b.dipesan), 0);
      return h('li.garis', { style: 'display:grid;gap:8px' }, h('span', null, h('b', null, x.vendor + ', ' + x.baris.reduce((t, b) => t + b.ekor, 0) + ' ekor'), h('small', null, tgl(x.waktu, 1) + ' · diterima ' + x.penerima + (x.keterangan ? ' · ' + x.keterangan : '')), h('small', null, x.baris.map(b => b.kelas + ' ' + b.ekor + (b.dipesan !== null && b.dipesan !== b.ekor ? ' (dipesan ' + b.dipesan + ')' : '')).join(', ')), kurang !== 0 && h('small', null, 'Selisih dengan pesanan ke vendor: ', beda(kurang)), x.berangkat && h('small', null, 'Dibanding catatan berangkat ' + x.berangkat.id_berangkat + ': ', bandingRombongan(x.berangkat.baris, x.baris))),
        h('div.baris', null, h('button.tbl.polos.kecil', { onclick: () => { cetakDatang(x); print(); } }, 'Cetak berita acara'), x.ada_foto && h('button.tbl.polos.kecil', { onclick: ev => sibuk(ev.target, 'Membuka…', async () => dialog('Foto kedatangan', await gambarFoto('fotoDatang', { id_datang: x.id_datang }, 'Foto kedatangan dari ' + x.vendor))) }, 'Lihat foto'),
          kelola && h('button.tbl.polos.kecil', { onclick: () => { const b = h('button.tbl.bahaya', { onclick: () => sibuk(b, 'Menghapus…', async () => { susun(await panggil('hapusDatang', { id_datang: x.id_datang })); dlg.close(); pesan('Catatan kedatangan dihapus'); }) }, 'Ya, hapus'); dialog('Hapus catatan kedatangan', h('p', null, x.vendor + ', ' + tgl(x.waktu, 1) + '. Jumlahnya tidak lagi dihitung di isi kandang.'), b); } }, 'Hapus'))); })) : h('p', null, 'Belum ada catatan.'))];
}
const kiniWib = () => new Date(Date.now() + 7 * 36e5).toISOString().slice(0, 16);
function formDatang(d, susun, awal) {
  const vendor = [...new Set(d.datang.map(x => x.vendor))], baris = d.hewan.map(x => { const e = n => h('input', { type: 'number', min: 0, max: 1000, inputmode: 'numeric', 'data-n': n, 'aria-label': (n === 'ekor' ? 'Datang ' : 'Dipesan ') + x.kelas }); return h('div.barisHewan', { 'data-k': x.kelas }, h('span', null, x.kelas, h('small', { style: 'display:block;text-align:left' })), e('dipesan'), e('ekor')); });
  // Rombongan yang dipilih: jenisnya naik ke atas dan wajib diisi, tetapi jumlah datangnya tetap dihitung sendiri oleh penerima.
  const jalan = d.jalan || [], rombongan = pilihan('id_berangkat', [['', 'Tidak ada di daftar'], ...jalan.map(r => [r.id_berangkat, r.vendor + ', ' + jmlBaris(r.baris, 'ekor') + ' ekor, ' + tgl(r.waktu, 1)])], awal ? awal.id_berangkat : ''), daftar = h('div', { style: 'display:grid;gap:8px' }, baris);
  const aturRombongan = () => { const r = jalan.find(x => x.id_berangkat === rombongan.value), n = b => r && r.baris.find(x => x.kelas === b.dataset.k); baris.forEach(b => { b.querySelector('small').textContent = n(b) ? 'Berangkat ' + n(b).ekor : ''; b.querySelector('[data-n=ekor]').required = !!n(b); }); daftar.replaceChildren(...baris.filter(n), ...baris.filter(b => !n(b))); if (r) f.elements.vendor.value = r.vendor; };
  rombongan.onchange = aturRombongan;
  const ref = acak(), f = formulir('Hewan datang', 'Simpan', async i => {
    const l = baris.map(b => ({ kelas: b.dataset.k, dipesan: b.querySelector('[data-n=dipesan]').value, ekor: b.querySelector('[data-n=ekor]').value })).filter(b => b.ekor !== '' || b.dipesan !== '').map(b => Object.assign(b, { ekor: b.ekor === '' ? 0 : b.ekor }));
    if (!l.length) throw new Error('Isi jumlah hewan yang datang.');
    const file = f.elements.foto.files[0]; susun(await panggil('catatDatang', { id_berangkat: i.id_berangkat || '', waktu: i.waktu, vendor: i.vendor, penerima: i.penerima, keterangan: i.keterangan, baris: l, berkas: file ? await siapkanBerkas(file, true) : null, ref_klien: ref })); dlg.close(); pesan('Kedatangan hewan tercatat');
  }, ...(jalan.length ? [bidang('Rombongan dari vendor', rombongan, 'Pilih supaya jumlahnya dicocokkan dengan catatan keberangkatan.')] : []), bidang('Waktu datang (WIB)', h('input', { name: 'waktu', type: 'datetime-local', required: true, value: kiniWib() })), bidang('Vendor', h('input', { name: 'vendor', required: true, maxlength: 80, list: 'daftarVendor', autocomplete: 'off' })), h('datalist', { id: 'daftarVendor' }, vendor.map(v => h('option', { value: v }))),
    h('div', { style: 'display:grid;gap:8px' }, h('div.barisHewan', null, h('b', null, 'Jumlah (ekor)'), h('small', null, 'Dipesan'), h('small', null, 'Datang')), daftar, h('small', null, 'Isi jenis yang datang saja. Kolom "Dipesan" boleh dikosongkan; kalau diisi, selisihnya tercatat.')),
    bidang('Diterima oleh', h('input', { name: 'penerima', required: true, maxlength: 80, value: saya.nama })), bidangFoto('Foto hewan atau surat jalan', 'Boleh dikosongkan.'), bidang('Keterangan', h('textarea', { name: 'keterangan', maxlength: 300 }), 'Boleh dikosongkan.'));
  aturRombongan();
}
function formMasalah(d, susun, m) {
  const kelas = m ? null : pilihan('kelas', [['', 'Pilih'], ...d.hewan.map(x => x.kelas)], ''), ekor = h('input', { name: 'ekor', type: 'number', min: 1, max: 1000, value: 1 });
  const id = h('input', { name: 'id_pesanan', inputmode: 'numeric', placeholder: 'Contoh: 12', oninput: () => atur() }), manual = h('div.dua', null, m ? null : [bidang('Jenis hewan', kelas), bidang('Jumlah (ekor)', ekor)]);
  const atur = () => { const ada = !!id.value.trim(); manual.hidden = ada; kelas.required = !ada; ekor.disabled = ada; };
  const kirim = async x => { susun(await panggil('simpanMasalah', Object.assign({ id_masalah: m && m.id_masalah }, x, { kabari: x.kabari === 'on' && x.pengganti === 'datang' }))); dlg.close(); pesan('Laporan tersimpan'); };
  const kabar = d.bisa_kabar && (!m || belumKabar(m).length || (m.id_pesanan && m.pengganti !== 'datang')) && centangKabar();
  const f = formulir(m ? 'Ubah laporan ' + m.kelas + (m.id_pesanan ? ' ID#' + m.id_pesanan : '') : 'Lapor hewan sakit atau mati', 'Simpan', kirim, ...(m ? [] : [bidang('Nomor ID di kalung', id, 'Kosongkan bila hewannya belum dikalungi, lalu isi jenisnya.'), manual]),
    bidang('Kondisi', pilihan('kondisi', Object.entries(KONDISI_HEWAN).filter(([k]) => m || k !== 'sembuh'), m ? m.kondisi : 'sakit')), bidang('Pengganti', pilihan('pengganti', Object.entries(PENGGANTI_HEWAN), m ? m.pengganti : 'tidak'), 'Saat penggantinya datang, catat juga di "Catat hewan datang" supaya isi kandang tepat.'), ...(kabar ? [kabar] : []),
    bidang('Keterangan', h('textarea', { name: 'keterangan', maxlength: 300 }, m ? m.keterangan : ''), 'Tulis kemungkinan penyebabnya. Isinya masuk ke berita acara.'));
  if (m && punya('admin', 'panitia')) f.append(h('button.tbl.bahaya', { type: 'button', onclick: ev => { if (confirm('Hapus laporan ini?')) sibuk(ev.target, 'Menghapus…', () => kirim({ kondisi: m.kondisi, pengganti: m.pengganti, hapus: true })); } }, 'Hapus laporan'));
  if (kabar) { const lihat = () => { kabar.hidden = f.elements.pengganti.value !== 'datang' || (!m && !id.value.trim()); }; f.addEventListener('input', lihat); lihat(); }
  if (!m) atur();
}
let datangCetak = null;
function cetakDatang(x) { datangCetak = x; }
function siapkanDatang() {
  if (!saya || tab !== 'hewan' || !datangCetak) return; const x = datangCetak; datangCetak = null; $('#cetak')?.remove();
  const jml = k => x.baris.reduce((t, b) => t + (b[k] || 0), 0), td = (v, i) => h('td' + (i ? '.angka' : ''), null, v);
  document.body.append(h('div', { id: 'cetak' }, h('style', null, '@page{size:A4 portrait;margin:15mm}'), h('div.cetakRekap', null, h('h1', null, 'Berita acara serah terima hewan qurban ' + saya.tahun), h('p', null, 'Yayasan Al-Hanif Cilegon'),
    h('dl.rinci', null, [['Nomor', x.id_datang], ['Waktu', tgl(x.waktu, 1) + ' WIB'], ['Vendor', x.vendor], ['Diterima oleh', x.penerima], ['Keterangan', x.keterangan || '-']].map(([a, b]) => [h('dt', null, a), h('dd', null, b)])),
    h('table.rekap', null, h('thead', null, h('tr', null, ['Jenis hewan', 'Dipesan', 'Datang', 'Selisih'].map((k, i) => h('th' + (i ? '.angka' : ''), null, k)))), h('tbody', null, x.baris.map(b => h('tr', null, [b.kelas, b.dipesan === null ? '-' : b.dipesan, b.ekor, b.dipesan === null ? '-' : b.ekor - b.dipesan].map(td)))), h('tfoot', null, h('tr', null, ['Jumlah', x.baris.some(b => b.dipesan !== null) ? jml('dipesan') : '-', jml('ekor'), ''].map(td)))),
    x.berangkat && h('p', null, 'Catatan berangkat ' + x.berangkat.id_berangkat + ' (' + tgl(x.berangkat.waktu, 1) + ' WIB, ' + x.berangkat.petugas + '): ', bandingRombongan(x.berangkat.baris, x.baris) , '.'),
    h('div.tandaTangan', null, h('div', null, h('span', null, 'Yang menyerahkan'), h('span', null, '( ........................................ )')), h('div', null, h('span', null, 'Yang menerima'), h('span', null, '( ' + x.penerima + ' )'))))));
}
addEventListener('beforeprint', siapkanDatang);
