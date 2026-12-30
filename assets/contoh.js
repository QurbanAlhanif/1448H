// Foto contoh hewan per jenis, diatur Admin dari tab stok. Hanya gambaran ukuran dan bentuk; tidak terkait pesanan.
const MAKS_CONTOH = 8;
// Gambar kecil untuk sampul, dipotong persegi di tengah supaya ringan dimuat di form.
async function gambarMini(file) {
  const g = await createImageBitmap(file), s = Math.min(g.width, g.height), c = h('canvas', { width: 240, height: 240 }), x = c.getContext('2d');
  x.fillStyle = '#fff'; x.fillRect(0, 0, 240, 240); x.drawImage(g, (g.width - s) / 2, (g.height - s) / 2, s, s, 0, 0, 240, 240);
  return c.toDataURL('image/jpeg', .72).split(',')[1];
}
function formContoh(k) {
  const petak = h('div.petakContoh', null, h('p.kosong', null, 'Memuat…')), ket = h('small', { role: 'status' });
  const berkas = h('input', { type: 'file', accept: 'image/*', multiple: true, disabled: true, onchange: () => unggah([...berkas.files]) });
  const susun = l => {
    k.jumlah_foto = l.length; const t = $('#contoh-' + CSS.escape(k.kelas)); if (t) t.textContent = namaTombolContoh(k);
    berkas.disabled = l.length >= MAKS_CONTOH; ket.textContent = l.length + ' dari paling banyak ' + MAKS_CONTOH + ' foto.';
    petak.replaceChildren(...(l.length ? l.map((f, i) => h('figure', null, h('img', { src: 'data:image/jpeg;base64,' + f.mini, alt: 'Foto ' + (i + 1) + ' ' + k.kelas }),
      i ? h('button.tbl.polos.kecil', { type: 'button', onclick: ev => atur(ev.target, f, 'sampul') }, 'Jadikan sampul') : h('span.tanda.kalung', null, 'Sampul'),
      h('button.tbl.bahaya.kecil', { type: 'button', onclick: ev => { if (confirm('Hapus foto ini dari form pesanan?')) atur(ev.target, f, 'hapus'); } }, 'Hapus'))) : [h('p.kosong', null, 'Belum ada foto. Di form, jenis ini tampil tanpa gambar.')]));
  };
  const atur = (b, f, tindakan) => sibuk(b, 'Menyimpan…', async () => susun(await panggil('aturContoh', { id_foto: f.id_foto, tindakan })));
  async function unggah(l) {
    if (!l.length) return;
    berkas.disabled = true; let isi = null, gagal = '';
    for (let i = 0; i < l.length; i++) {
      ket.textContent = 'Mengunggah foto ' + (i + 1) + ' dari ' + l.length + '…';
      try { const b = await siapkanBerkas(l[i], true); isi = await panggil('tambahContoh', { kelas: k.kelas, berkas: b, mini: await gambarMini(l[i]), ref_klien: acak() }); }
      catch (e) { if (e.kode === 'SESI') { dlg.close(); return keluar(); } gagal = 'Foto ke-' + (i + 1) + ' gagal: ' + e.message; break; }
    }
    berkas.value = ''; if (isi) susun(isi); else await ambil();
    pesan(gagal || 'Foto tersimpan dan tampil di form', gagal ? 'salah' : '');
  }
  const ambil = async () => { try { susun(await panggil('daftarContoh', { kelas: k.kelas })); } catch (e) { if (e.kode === 'SESI') { dlg.close(); return keluar(); } petak.replaceChildren(h('div.info.salah', null, e.message)); } };
  dialog('Foto contoh ' + k.kelas, h('p', null, 'Pequrban melihat foto sampul di form, lalu semua foto saat sampulnya diklik. Foto hanya gambaran ukuran dan bentuk, tidak memengaruhi pesanan.'), petak,
    bidang('Tambah foto', berkas, 'Bisa memilih beberapa foto sekaligus. Foto pertama menjadi sampul.'), ket);
  ambil();
}
const namaTombolContoh = k => 'Foto' + (k.jumlah_foto ? ' (' + k.jumlah_foto + ')' : '');
