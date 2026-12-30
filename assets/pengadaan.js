// Pengadaan hewan: pemeriksaan (QC) di tempat vendor dan rombongan yang diberangkatkan ke Al-Hanif.
const ALASAN_QC = ['Belum cukup umur', 'Cacat', 'Sakit', 'Terlalu kurus', 'Lainnya']; // sama dengan di Kode.gs
let isiPengadaan = null, siapaPengadaan = '';
const jmlBaris = (l, k) => l.reduce((t, b) => t + (b[k] || 0), 0);
function tabPengadaan() {
  if (siapaPengadaan !== saya.username) { isiPengadaan = null; siapaPengadaan = saya.username; }
  const wadah = h('div', { id: 'dataPengadaan', style: 'display:grid;gap:14px' }, h('p.kosong', null, 'Memuat…'));
  const susun = d => { isiPengadaan = d; wadah.replaceChildren(...badanPengadaan(d, susun)); };
  if (isiPengadaan) susun(isiPengadaan);
  panggil('dataPengadaan').then(d => { if (!dlg.open || !isiPengadaan) susun(d); }).catch(e => { if (e.kode === 'SESI') return keluar(); if (!isiPengadaan) wadah.replaceChildren(h('div.info.salah', null, e.message)); });
  return [wadah];
}
function badanPengadaan(d, susun) {
  const l = d.hewan.filter(x => x.pesanan || x.diperiksa || x.berangkat || x.datang), kolom = ['perlu', 'pesanan', 'lolos', 'jalan', 'datang'];
  const catatan = x => x.berangkat > x.lolos ? h('small.minus', null, (x.berangkat - x.lolos) + ' berangkat tanpa catatan QC') : x.lolos > x.berangkat && h('small', null, (x.lolos - x.berangkat) + ' lolos, belum berangkat');
  const tombol = (jenis, id, judul, x) => h('div.baris', null,
    x.ada_foto && h('button.tbl.polos.kecil', { onclick: ev => sibuk(ev.target, 'Membuka…', async () => dialog('Foto', await gambarFoto('fotoPengadaan', { jenis, id }, 'Foto dari ' + x.vendor))) }, 'Lihat foto'),
    x.boleh_hapus && h('button.tbl.polos.kecil', { onclick: () => { const b = h('button.tbl.bahaya', { onclick: () => sibuk(b, 'Menghapus…', async () => { susun(await panggil('hapusPengadaan', { jenis, id })); dlg.close(); pesan('Catatan dihapus'); }) }, 'Ya, hapus'); dialog(judul, h('p', null, x.vendor + ', ' + tgl(x.waktu, 1) + '. Jumlahnya tidak dihitung lagi.'), b); } }, 'Hapus'));
  const kepala = x => tgl(x.waktu, 1) + ' · ' + x.petugas + (x.keterangan ? ' · ' + x.keterangan : '');
  return [h('div.baris', null, h('button.tbl', { onclick: () => formCek(d, susun) }, 'Catat hasil QC'), h('button.tbl.polos', { onclick: () => formBerangkat(d, susun) }, 'Catat keberangkatan')),
    h('section.kartu', null, h('h2', null, 'Kebutuhan hewan'), l.length ? h('div.gulir', null, h('table.rekap', null, h('thead', null, h('tr', null, ['Jenis', 'Masih perlu', 'Pesanan', 'Lolos QC', 'Di jalan', 'Tiba'].map((k, i) => h('th' + (i ? '.angka' : ''), null, k)))),
        h('tbody', null, l.map(x => h('tr', null, h('td', null, x.kelas, catatan(x)), kolom.map(k => h('td.angka', null, k === 'perlu' && x.perlu ? h('b', null, x.perlu) : angka(x[k])))))),
        h('tfoot', null, h('tr', null, h('td', null, 'Jumlah'), kolom.map(k => h('td.angka', null, angka(jmlBaris(l, k)))))))) : h('p', null, 'Belum ada pesanan atau hewan yang diperiksa.'),
      h('small', null, 'Angka dalam ekor. "Masih perlu" adalah pesanan yang belum terpenuhi oleh hewan di kandang dan yang sedang di jalan. Hewan mati atau dikembalikan sudah diperhitungkan.')),
    h('section.kartu', null, h('h2', null, 'Keberangkatan dari vendor'), d.berangkat.length ? h('ul.anggota', null, d.berangkat.map(x => h('li.garis', { style: 'display:grid;gap:8px' }, h('span', null, h('b', null, x.vendor + ', ' + jmlBaris(x.baris, 'ekor') + ' ekor'), h('small', null, x.id_berangkat + ' · ' + kepala(x) + (x.kendaraan ? ' · ' + x.kendaraan : '')), h('small', null, x.baris.map(b => b.kelas + ' ' + b.ekor).join(', ')),
        x.tiba ? h('small', null, h('b', null, 'Tiba ' + tgl(x.tiba.waktu, 1)), ', diterima ' + x.tiba.penerima + ': ', bandingRombongan(x.baris, x.tiba.baris)) : h('small', null, h('b', null, 'Masih di jalan'))), tombol('berangkat', x.id_berangkat, 'Hapus catatan keberangkatan', x)))) : h('p', null, 'Belum ada catatan.')),
    h('section.kartu', null, h('h2', null, 'Hasil QC di vendor'), d.cek.length ? h('ul.anggota', null, d.cek.map(x => h('li.garis', { style: 'display:grid;gap:8px' }, h('span', null, h('b', null, x.vendor + ', ' + jmlBaris(x.baris, 'lolos') + ' lolos dari ' + jmlBaris(x.baris, 'diperiksa')), h('small', null, x.id_cek + ' · ' + kepala(x)),
        x.baris.map(b => h('small', null, b.kelas + ': ' + b.lolos + ' lolos dari ' + b.diperiksa + (b.alasan.length ? ', ' + (b.diperiksa - b.lolos) + ' ditolak (' + b.alasan.join(', ').toLowerCase() + ')' : '')))), tombol('cek', x.id_cek, 'Hapus hasil QC', x)))) : h('p', null, 'Belum ada catatan.'))];
}
// Yang diberangkatkan dibanding yang datang, dihitung per jenis supaya jenis yang tertukar tetap terlihat.
function selisihRombongan(berangkat, datang) {
  const n = (l, k) => (l.find(b => b.kelas === k) || { ekor: 0 }).ekor;
  return [...new Set([...berangkat, ...datang].map(b => b.kelas))].map(k => ({ kelas: k, berangkat: n(berangkat, k), datang: n(datang, k) })).filter(x => x.berangkat !== x.datang);
}
function bandingRombongan(berangkat, datang) {
  const l = selisihRombongan(berangkat, datang);
  return l.length ? h('span.minus', null, l.map(x => x.kelas + ' berangkat ' + x.berangkat + ', datang ' + x.datang).join('; ')) : 'jumlahnya cocok';
}
const isianEkor = (n, label) => h('input', { type: 'number', min: 0, max: 1000, inputmode: 'numeric', 'data-n': n, 'aria-label': label });
function bidangVendor(d) {
  return [bidang('Vendor', h('input', { name: 'vendor', required: true, maxlength: 80, list: 'daftarVendorQc', autocomplete: 'off' })), h('datalist', { id: 'daftarVendorQc' }, [...new Set([...d.cek, ...d.berangkat].map(x => x.vendor))].map(v => h('option', { value: v })))];
}
const akhirPengadaan = ket => [bidang('Foto', h('input', { name: 'foto', type: 'file', accept: 'image/*' }), ket), bidang('Keterangan', h('textarea', { name: 'keterangan', maxlength: 300 }), 'Boleh dikosongkan.')];
const kirimPengadaan = async (aksi, f, i, baris, ref) => { const file = f.elements.foto.files[0]; return panggil(aksi, { waktu: i.waktu, vendor: i.vendor, petugas: i.petugas, kendaraan: i.kendaraan, keterangan: i.keterangan, baris, berkas: file ? await siapkanBerkas(file, true) : null, ref_klien: ref }); };
function formCek(d, susun) {
  const ref = acak(), baris = d.hewan.map(x => {
    const a = isianEkor('diperiksa', 'Diperiksa ' + x.kelas), b = isianEkor('lolos', 'Lolos ' + x.kelas), judul = h('b'), alasan = h('div.alasanQc', { hidden: true }, judul, h('div.baris', null, ALASAN_QC.map(t => h('label.cek', null, h('input', { type: 'checkbox', value: t }), t))));
    const atur = () => { const n = a.value !== '' && b.value !== '' ? a.value - b.value : 0; alasan.hidden = !(n > 0); judul.textContent = n + ' ditolak, alasannya:'; }; a.oninput = b.oninput = atur;
    return h('div', { 'data-k': x.kelas }, h('div.barisHewan', null, h('span', null, x.kelas), a, b), alasan);
  });
  const f = formulir('Hasil QC di vendor', 'Simpan', async i => {
    const l = baris.map(b => ({ kelas: b.dataset.k, diperiksa: b.querySelector('[data-n=diperiksa]').value, lolos: b.querySelector('[data-n=lolos]').value, alasan: [...b.querySelectorAll('.alasanQc input:checked')].map(x => x.value) })).filter(b => b.diperiksa !== '' || b.lolos !== '');
    if (!l.length) throw new Error('Isi jumlah hewan yang diperiksa.');
    for (const b of l) {
      if (b.diperiksa === '' || b.lolos === '') throw new Error(b.kelas + ': isi jumlah diperiksa dan lolos. Isi 0 bila tidak ada yang lolos.');
      if (+b.lolos > +b.diperiksa) throw new Error(b.kelas + ': yang lolos lebih banyak daripada yang diperiksa.');
      if (+b.lolos < +b.diperiksa && !b.alasan.length) throw new Error(b.kelas + ': pilih alasan hewan yang ditolak.');
    }
    susun(await kirimPengadaan('catatCek', f, i, l, ref)); dlg.close(); pesan('Hasil QC tercatat');
  }, bidang('Waktu periksa (WIB)', h('input', { name: 'waktu', type: 'datetime-local', required: true, value: kiniWib() })), ...bidangVendor(d), bidang('Petugas QC', h('input', { name: 'petugas', required: true, maxlength: 120, value: saya.nama }), 'Boleh lebih dari satu nama.'),
    h('div', { style: 'display:grid;gap:8px' }, h('div.barisHewan', null, h('b', null, 'Jumlah (ekor)'), h('small', null, 'Diperiksa'), h('small', null, 'Lolos')), baris, h('small', null, 'Isi jenis yang diperiksa saja.')), ...akhirPengadaan('Boleh dikosongkan.'));
}
function formBerangkat(d, susun) {
  const ref = acak(), baris = d.hewan.map(x => { const sisa = x.lolos - x.berangkat; return h('div.barisHewan.satu', { 'data-k': x.kelas }, h('span', null, x.kelas, sisa > 0 && h('small', { style: 'display:block;text-align:left' }, sisa + ' lolos, belum berangkat')), isianEkor('ekor', 'Berangkat ' + x.kelas)); });
  const f = formulir('Hewan berangkat dari vendor', 'Simpan', async i => {
    const l = baris.map(b => ({ kelas: b.dataset.k, ekor: b.querySelector('input').value })).filter(b => +b.ekor); if (!l.length) throw new Error('Isi jumlah hewan yang berangkat.');
    susun(await kirimPengadaan('catatBerangkat', f, i, l, ref)); dlg.close(); pesan('Keberangkatan tercatat');
  }, h('p', null, 'Satu catatan untuk satu kendaraan, supaya mudah dicocokkan saat tiba.'), bidang('Waktu berangkat (WIB)', h('input', { name: 'waktu', type: 'datetime-local', required: true, value: kiniWib() })), ...bidangVendor(d), bidang('Kendaraan dan sopir', h('input', { name: 'kendaraan', maxlength: 80, placeholder: 'Contoh: Truk A 1234 BC, Pak Rudi' }), 'Boleh dikosongkan.'), bidang('Petugas', h('input', { name: 'petugas', required: true, maxlength: 120, value: saya.nama })),
    h('div', { style: 'display:grid;gap:8px' }, h('div.barisHewan.satu', null, h('b', null, 'Jumlah (ekor)'), h('small', null, 'Berangkat')), baris), ...akhirPengadaan('Foto muatan atau surat jalan. Boleh dikosongkan.'));
}
