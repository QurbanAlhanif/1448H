// Batas waktu dari panduan SMQ, dan daftar pesanan yang belum lunas untuk diingatkan lewat WhatsApp.
const HARI_BATAS = { bayar_kirim: 'Bayar, hewan dikirim hidup', bayar_kelola: 'Bayar, hewan dikelola Al-Hanif atau diambil sendiri', ganti: 'Ganti jenis hewan', daging: 'Ubah permintaan daging' };
const batasWaktu = k => (data && data.batas && data.batas.waktu[k]) || '';
const batasBayar = p => batasWaktu(p.pengelolaan === 'kirim' ? 'bayar_kirim' : 'bayar_kelola');
const sudahLewat = w => !!w && Date.now() > +new Date(w);
const kurangBayar = p => p.sisa - p.menunggu; // bukti yang sedang diperiksa keuangan tidak ditagih lagi
const teksBatas = w => tgl(w, 1) + ' WIB' + (sudahLewat(w) ? ' (sudah lewat)' : '');
// Permintaan daging dan jenis hewan setelah batasnya hanya bisa diubah Admin dan panitia.
const tutupUntukSaya = k => sudahLewat(batasWaktu(k)) && !punya('admin', 'panitia');

function kartuBatas() {
  const b = data.batas; if (!b) return null;
  return h('div.kartu', null, h('div.baris', { style: 'justify-content:space-between' }, h('b', null, 'Batas waktu'), punya('admin') && h('button.tbl.polos.kecil', { onclick: formBatas }, 'Atur')),
    b.hari ? h('ul.anggota', null, [['Idul Adha', tgl(b.hari + 'T00:00:00+07:00')], ...Object.entries(HARI_BATAS).map(([k, n]) => [n, teksBatas(b.waktu[k])])].map(([n, w]) => h('li', null, h('small', null, n), h('b', null, w))))
      : h('p', null, 'Belum berlaku, karena tanggal Idul Adha belum diisi.'));
}
function formBatas() {
  const b = data.batas, contoh = h('div.info', { role: 'status' });
  const f = formulir('Batas waktu', 'Simpan', async d => { await panggil('aturBatas', d); await selesai('Batas waktu tersimpan'); },
    bidang('Tanggal Idul Adha', h('input', { name: 'hari', type: 'date', value: b.hari }), 'Kosongkan bila belum ditetapkan. Selama kosong, tidak ada yang dibatasi.'), bidang('Berlaku sampai jam (WIB)', h('input', { name: 'jam', type: 'time', required: true, value: b.jam })),
    h('p', null, 'Isi berapa hari sebelum Idul Adha. Angka 0 berarti pada hari Idul Adha.'),
    ...Object.entries(HARI_BATAS).map(([k, n]) => bidang(n, h('input', { name: k, type: 'number', min: 0, max: 30, required: true, inputmode: 'numeric', value: b[k] }))), contoh,
    h('small', null, 'Lewat batas bayar, pesanan tidak dibatalkan otomatis; hanya ditandai terlambat. Lewat batas ganti jenis dan permintaan daging, sales tidak bisa mengubahnya lagi, kecuali hewannya sakit atau mati. Admin dan panitia tetap bisa.'));
  const atur = () => { const e = f.elements, dasar = +new Date(e.hari.value + 'T' + (e.jam.value || '00:00') + ':00+07:00'); contoh.hidden = !dasar;
    if (dasar) contoh.replaceChildren(...Object.entries(HARI_BATAS).map(([k, n]) => h('div', null, n + ': ' + tgl(dasar - Number(e[k].value || 0) * 864e5, 1)))); };
  f.addEventListener('input', atur); atur();
}

const isiIngatBayar = p => { const b = batasBayar(p); return salamWa(p) + 'Kami mengingatkan pembayaran hewan qurban ID#' + p.id + ' (' + p.kelas + ', ' + p.jumlah + ').\n\nTotal: ' + rp(p.tagihan) + (p.terbayar ? '\nSudah diterima: ' + rp(p.terbayar) : '') + (p.menunggu ? '\nSedang diperiksa: ' + rp(p.menunggu) : '') + '\nSisa: *' + rp(kurangBayar(p)) + '*' + (b ? '\nBatas pembayaran: *' + tgl(b, 1) + ' WIB*' : '') +
  (saya.info_rekening ? '\n\nPembayaran ke:\n' + saya.info_rekening : '') + '\n\nBila sudah transfer, mohon kirim buktinya ke nomor ini.' + (p.link ? '\n\nRincian pesanan:\n' + p.link : '') + '\n\nJazakumullahu khairan.\n' + (p.milik ? p.nama_sales + '\n' : '') + 'Panitia Qurban Yayasan Al-Hanif' + ajakBalas('tagihan'); };
// Untuk grup sales: hanya ID, nama panggilan, jenis, dan sisa. Nomor HP pequrban tidak ikut.
const isiPerSales = (nama, l) => { const b = ['kirim', 'panitia'].map(k => [k, batasBayar({ pengelolaan: k })]).filter(x => x[1]);
  return ['*Belum lunas, ' + nama + '*', 'Data ' + tgl(waktuMuat, 1) + ' WIB', ...b.map(([k, w]) => 'Batas bayar ' + (k === 'kirim' ? 'hewan dikirim' : 'hewan dikelola/diambil') + ': ' + tgl(w, 1)), '', ...l.map((p, i) => (i + 1) + '. ID#' + p.id + ' ' + p.sebutan + ' ' + (p.nama_pendek || p.nama_pequrban) + (p.pemesan ? ' (pemesan ' + sebutPemesan(p) + ')' : '') + ', ' + p.kelas + ', sisa ' + rp(kurangBayar(p)) + (sudahLewat(batasBayar(p)) ? ' (lewat batas)' : '')), '', 'Jumlah: ' + l.length + ' pesanan, ' + rp(l.reduce((t, p) => t + kurangBayar(p), 0)), 'Mohon pequrbannya diingatkan. Jazakumullahu khairan.'].join('\n'); };
const saringTagih = { sales: '', isi: '' };
function tabTagihan() {
  const semua = data.pesanan.filter(p => p.status !== 'batal' && p.sisa > 0 && (punya('admin', 'panitia', 'keuangan') || p.milik)), tagih = semua.filter(p => kurangBayar(p) > 0), cek = semua.length - tagih.length, telat = tagih.filter(p => sudahLewat(batasBayar(p)));
  if (saringTagih.sales && !tagih.some(p => p.sales === saringTagih.sales)) saringTagih.sales = '';
  const wadah = h('div', { style: 'display:grid;gap:14px' }), jml = l => l.reduce((t, p) => t + kurangBayar(p), 0);
  const baris = p => { const b = batasBayar(p), d = p.diingatkan, ket = h('small', { role: 'status' }), tulis = x => { ket.textContent = x ? 'Diingatkan ' + (x.kali > 1 ? x.kali + ' kali, terakhir ' : '') + tgl(x.waktu, 1) + (x.oleh ? ' oleh ' + x.oleh : '') : 'Belum pernah diingatkan'; }; tulis(d);
    return h('div.garis.barisTagih', null, h('div', null, h('b', null, 'ID#' + p.id + ' ' + p.sebutan + ' ' + p.nama_pequrban), p.pemesan && h('small', null, 'Pemesan: ' + sebutPemesan(p)), h('small', null, p.kelas + ', ' + p.jumlah + ' · ' + KELOLA[p.pengelolaan]), h('span', null, 'Sisa ', h('b', null, rp(kurangBayar(p))), p.menunggu > 0 && ' di luar ' + rp(p.menunggu) + ' yang sedang diperiksa'), b && h('small' + (sudahLewat(b) ? '.minus' : ''), null, 'Batas ' + teksBatas(b)), ket),
      h('div.baris', null, bisaWa(p) && h('a.tbl.kecil', { href: 'https://wa.me/' + (p.no_hp_notifikasi || p.no_hp) + '?text=' + encodeURIComponent(isiIngatBayar(p)), target: '_blank', rel: 'noopener', onclick: () => { panggil('catatIngat', { id: p.id }).then(r => { p.diingatkan = { waktu: r.waktu, kali: r.kali, oleh: saya.nama }; tulis(p.diingatkan); }).catch(e => pesan('Pengingat tidak tercatat. ' + e.message, 'salah')); } }, 'Ingatkan WA'), h('button.tbl.polos.kecil', { onclick: () => detail(p) }, 'Detail'))); };
  function isiDaftar() {
    const l = tagih.filter(p => (!saringTagih.sales || p.sales === saringTagih.sales) && (!saringTagih.isi || (saringTagih.isi === 'telat' ? sudahLewat(batasBayar(p)) : !p.diingatkan))), per = new Map();
    l.sort((a, b) => (batasBayar(a) > batasBayar(b)) - (batasBayar(a) < batasBayar(b)) || a.id - b.id).forEach(p => per.set(p.sales, (per.get(p.sales) || []).concat(p)));
    wadah.replaceChildren(...(l.length ? [...per.values()].sort((a, b) => b.length - a.length).map(x => h('section.kartu', null, h('div.baris', { style: 'justify-content:space-between' }, h('div', null, h('h2', null, x[0].nama_sales), h('small', null, x.length + ' pesanan, sisa ' + rp(jml(x)))), h('button.tbl.polos.kecil', { onclick: () => salin(isiPerSales(x[0].nama_sales, x), 'Daftar disalin. Tempel di WhatsApp.') }, 'Salin daftar')), x.map(baris)))
      : [h('div.kartu.kosong', null, tagih.length ? 'Tidak ada yang cocok dengan pilihan ini.' : 'Tidak ada tagihan yang perlu diingatkan.')]));
  }
  isiDaftar(); const ubah = k => ev => { saringTagih[k] = ev.target.value; isiDaftar(); }, namaSales = [...new Map(tagih.map(p => [p.sales, p.nama_sales]))];
  return [h('div.angkaKecil', null, [['Sisa tagihan', rp(jml(tagih)), 1], ['Belum lunas', tagih.length], ['Lewat batas', data.batas && data.batas.hari ? telat.length : '-'], ['Bukti sedang diperiksa', cek]].map(([a, b, lebar]) => h('div.kartu', { style: lebar && 'grid-column:1/-1' }, h('small', null, a), h('b', null, b)))),
    data.batas && !data.batas.hari && h('div.info', null, 'Batas pembayaran belum berlaku karena tanggal Idul Adha belum diisi.' + (punya('admin') ? ' Isi di menu Harga dan stok, bagian Batas waktu.' : '')),
    tagih.length > 0 && h('div.kartu.saringKalung', null, namaSales.length > 1 && bidang('Sales', pilihan('', [['', 'Semua sales'], ...namaSales], saringTagih.sales, { onchange: ubah('sales') })), bidang('Tampilkan', pilihan('', [['', 'Semua yang belum lunas'], ['telat', 'Lewat batas'], ['belum', 'Belum pernah diingatkan']], saringTagih.isi, { onchange: ubah('isi') }))), wadah].filter(Boolean);
}
