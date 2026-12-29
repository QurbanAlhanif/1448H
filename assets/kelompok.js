// Lembar kelompok sapi patungan: satu gambar 16:9 per sapi untuk layar, grup WhatsApp, dan cetak A4 mendatar.
let cetakKelompok = null;
const SEBUTAN_PANJANG = { Bpk: 'Bapak', Ibu: 'Ibu', Sdr: 'Saudara', Sdri: 'Saudari' };
function urutanSapi() { // yang sudah dijadwalkan dulu, sisanya menurut kode
  const j = data.jadwal_sapi || [], letak = k => { const i = j.findIndex(x => x.kode === k); return i < 0 ? 1e6 : i; };
  return semuaSapi().flatMap(x => x.grup.map(g => ({ kode: g.kode, kelas: x.kelas, anggota: g.anggota, isi: g.isi, jam: (j.find(y => y.kode === g.kode) || {}).jam || '' }))).sort((a, b) => letak(a.kode) - letak(b.kode));
}
// Kepala sapi sederhana sebagai latar tabel.
function kepalaSapi(x, cx, cy, s) {
  x.save(); x.translate(cx, cy); x.scale(s, s); x.globalAlpha = .07; x.fillStyle = '#1b2282';
  const p = new Path2D('M-62-92C-120-104-150-150-138-196C-116-160-88-146-46-146Q0-160 46-146C88-146 116-160 138-196C150-150 120-104 62-92Q78-60 60 0L46 78Q40 130 0 132Q-40 130-46 78L-60 0Q-78-60-62-92Z'), t = new Path2D('M-74-86Q-130-104-172-70Q-138-34-76-44ZM74-86Q130-104 172-70Q138-34 76-44Z');
  x.fill(p); x.fill(t); x.globalAlpha = .1; x.fillStyle = '#fff'; [-34, 34].forEach(a => { x.beginPath(); x.ellipse(a, -40, 9, 12, 0, 0, 7); x.fill(); }); [-18, 18].forEach(a => { x.beginPath(); x.ellipse(a, 96, 7, 10, 0, 0, 7); x.fill(); }); x.restore();
}
let logoKelompok = null;
async function gambarKelompok(g) {
  const F = '"Plus Jakarta Sans", Arial, sans-serif'; logoKelompok = logoKelompok || await muatGambar('ikon/logo.svg').catch(() => null);
  await Promise.race([Promise.all([document.fonts.load('800 60px ' + F), document.fonts.load('700 34px ' + F)]).catch(() => {}), new Promise(r => setTimeout(r, 4000))]);
  const L = 1600, T = 900, c = h('canvas', { width: L, height: T }), x = c.getContext('2d'), biru = '#1b2282';
  const latar = x.createLinearGradient(0, 0, L, T); latar.addColorStop(0, '#fff9dc'); latar.addColorStop(.3, '#e3f4fb'); latar.addColorStop(1, '#8ed3ec'); x.fillStyle = latar; x.fillRect(0, 0, L, T);
  for (let b = 0; b < 26; b++) for (let k = 0; k < 40; k++) { const r = 5 * (1 - (b * 1.4 + k) / 42); if (r > .5) { x.fillStyle = 'rgba(245,196,60,.35)'; x.beginPath(); x.arc(k * 17 + (b % 2) * 8.5, b * 17, r, 0, 7); x.fill(); } }
  // Teks yang terlalu panjang dikecilkan, dan dipotong bila tetap tidak muat.
  const tulis = (t, px, py, u, lebar, o = {}) => { t = String(t); const f = o.tebal || 700; x.textAlign = o.rata || 'left'; x.textBaseline = 'middle'; x.fillStyle = o.warna || '#0c0f2e'; x.font = f + ' ' + u + 'px ' + F; while (u > (o.min || 20) && x.measureText(t).width > lebar) x.font = f + ' ' + --u + 'px ' + F; if (x.measureText(t).width > lebar) { while (t && x.measureText(t + '…').width > lebar) t = t.slice(0, -1); t += '…'; } x.fillText(t, px, py); };
  if (logoKelompok) { x.fillStyle = '#fff'; x.beginPath(); x.arc(122, 112, 84, 0, 7); x.fill(); x.drawImage(logoKelompok, 47, 37, 150, 150); }
  tulis('KELOMPOK & URUTAN PENYEMBELIHAN', 850, 78, 62, 1240, { rata: 'center', tebal: 800, warna: biru }); tulis('SAPI PATUNGAN QURBAN ' + saya.tahun, 850, 146, 50, 1240, { rata: 'center', tebal: 800, warna: biru });
  tulis(g.jam ? 'Perkiraan waktu penyembelihan: pukul ' + g.jam.replace(':', '.') + ' WIB' : 'Yayasan Al-Hanif Cilegon', 100, 226, 32, 1000); if (g.urut) tulis('Urutan ke-' + g.urut, 1500, 226, 32, 380, { rata: 'right' });
  const A = 100, B = 1500, Y = 260, K = 72, R = 74, k1 = 380, k2 = 450, k3 = 610, k4 = 1330, bawah = Y + K + R * 7;
  x.fillStyle = 'rgba(255,255,255,.55)'; x.fillRect(A, Y, B - A, bawah - Y); x.save(); x.beginPath(); x.rect(k1, Y + K, B - k1, R * 7); x.clip(); kepalaSapi(x, 940, 620, 1.5); x.restore();
  x.fillStyle = '#f5cf5b'; x.fillRect(A, Y, B - A, K); tulis('Sapi', (A + k1) / 2, Y + K / 2, 38, 250, { rata: 'center', tebal: 800 }); tulis('Nama pequrban', (k1 + k4) / 2, Y + K / 2, 38, 800, { rata: 'center', tebal: 800 }); tulis('ID', (k4 + B) / 2, Y + K / 2, 38, 150, { rata: 'center', tebal: 800 });
  tulis(g.kode, (A + k1) / 2, Y + K + R * 3.1, 130, 250, { rata: 'center', tebal: 800, warna: biru }); tulis(g.kelas, (A + k1) / 2, Y + K + R * 4.5, 30, 250, { rata: 'center' });
  // Lebih dari 7 hanya terjadi bila pembagiannya keliru; barisnya tetap ditulis semua supaya terlihat.
  const n = Math.max(7, g.anggota.length), t = R * 7 / n, u = Math.min(33, t * .5);
  for (let i = 0; i < n; i++) { const p = g.anggota[i], y = Y + K + t * (i + .5); tulis(i + 1, (k1 + k2) / 2, y, u, 60, { rata: 'center' }); if (!p) continue; tulis(SEBUTAN_PANJANG[p.sebutan] || p.sebutan, k2 + 14, y, u, k3 - k2 - 24); tulis(p.nama_pequrban, k3 + 14, y, u, k4 - k3 - 28); tulis('#' + p.id, (k4 + B) / 2, y, u, 150, { rata: 'center' }); }
  x.strokeStyle = 'rgba(12,15,46,.75)'; x.lineWidth = 2; x.beginPath(); const garis = (a, b, d, e) => { x.moveTo(a, b); x.lineTo(d, e); };
  x.rect(A, Y, B - A, bawah - Y); garis(A, Y + K, B, Y + K); garis(k1, Y, k1, bawah); [k2, k3].forEach(k => garis(k, Y + K, k, bawah)); garis(k4, Y, k4, bawah); for (let i = 1; i < n; i++) garis(k1, Y + K + t * i, B, Y + K + t * i); x.stroke();
  return c;
}
const jpgKelompok = async g => { const c = await gambarKelompok(g); return new Promise((ok, gagal) => c.toBlob(b => b ? ok(b) : gagal(new Error('Gambar gagal dibuat.')), 'image/jpeg', .92)); };
function dialogKelompok() {
  const l = urutanSapi().map((g, i) => Object.assign(g, { urut: (data.jadwal_sapi || []).some(j => j.kode === g.kode) ? i + 1 : 0 })); if (!l.length) return pesan('Belum ada sapi patungan yang dibagi', 'salah');
  const alamat = new Map(), url = async g => { if (!alamat.has(g.kode)) alamat.set(g.kode, URL.createObjectURL(await jpgKelompok(g))); return alamat.get(g.kode); }, contoh = h('div.contohKelompok'), ket = h('small', { role: 'status' }); let no = 0, tutup = false;
  const siapa = pilihan('', [['', 'Semua sapi (' + l.length + ')'], ...l.map(g => [g.kode, g.kode + (g.jam ? ', ' + g.jam.replace(':', '.') : '') + ' (' + g.isi + ' dari 7)'])], l[0].kode, { onchange: () => susun() }), ambil = () => siapa.value ? l.filter(g => g.kode === siapa.value) : l;
  async function susun() { const n = ++no, g = ambil(); ket.textContent = siapa.value ? '' : 'Contoh sapi pertama. Semuanya ' + l.length + ' lembar.'; try { const s = await url(g[0]); if (n === no) contoh.replaceChildren(h('img', { src: s, alt: 'Lembar kelompok sapi ' + g[0].kode })); } catch (e) { ket.textContent = e.message; } }
  const simpan = h('button.tbl', { onclick: () => sibuk(simpan, 'Menyiapkan…', async () => { const g = ambil(); for (const x of g) { h('a', { href: await url(x), download: 'Sapi ' + x.kode + ' - Qurban ' + saya.tahun + '.jpg' }).click(); if (g.length > 1) await new Promise(r => setTimeout(r, 350)); } pesan(g.length + ' gambar disimpan'); }) }, 'Simpan gambar');
  const cetak = h('button.tbl.polos', { onclick: () => sibuk(cetak, 'Menyiapkan…', async () => { const im = []; for (const g of ambil()) { const i = h('img', { src: await url(g), alt: '' }); await i.decode(); im.push(i); } if (!tutup) { cetakKelompok = im; siapkanKelompok(); print(); } }) }, 'Cetak A4');
  const tayang = h('button.tbl.polos', { onclick: () => sibuk(tayang, 'Menyiapkan…', async () => { const s = []; for (const g of ambil()) s.push(await url(g)); if (!tutup) tayangkan(s); }) }, 'Tayangkan di layar');
  dialog('Lembar kelompok sapi', bidang('Sapi', siapa), contoh, ket, h('div.baris', null, simpan, cetak, tayang), punya('admin', 'panitia') && h('button.tbl.polos', { onclick: dialogJadwal }, 'Atur urutan dan jam'));
  // Tanda tutup dari dialog sebelumnya bisa datang terlambat, jadi pastikan dialog ini memang sudah hilang.
  const beres = () => { if (dlg.open && contoh.isConnected) return; dlg.removeEventListener('close', beres); tutup = true; setTimeout(() => alamat.forEach(u => URL.revokeObjectURL(u)), 6e4); };
  dlg.addEventListener('close', beres); susun();
}
function siapkanKelompok() { if (!saya || tab !== 'sapi' || !cetakKelompok) return; $('#cetak')?.remove(); document.body.append(h('div', { id: 'cetak' }, h('style', null, '@page{size:A4 landscape;margin:0}'), cetakKelompok.map(i => h('div.halKelompok', null, i)))); }
addEventListener('beforeprint', siapkanKelompok); addEventListener('afterprint', () => { cetakKelompok = null; });
// Untuk proyektor atau TV: berganti sendiri tiap 12 detik, klik atau panah untuk pindah.
function tayangkan(s) {
  let i = 0, jam; const im = h('img', { alt: 'Lembar kelompok sapi' }), w = h('dialog.tayangSapi', { onclick: () => ke(1), onkeydown: ev => { const a = { ArrowRight: 1, ' ': 1, ArrowLeft: -1 }[ev.key]; if (a) { ev.preventDefault(); ke(a); } }, onclose: () => usai() }, im, h('button.tbl.polos.kecil', { onclick: ev => { ev.stopPropagation(); usai(); } }, 'Tutup'));
  const layar = () => { if (!document.fullscreenElement) usai(); }, usai = () => { if (!w.isConnected) return; clearInterval(jam); document.removeEventListener('fullscreenchange', layar); if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); w.close(); w.remove(); };
  function ke(a) { i = (i + a + s.length) % s.length; im.src = s[i]; clearInterval(jam); if (s.length > 1) jam = setInterval(() => ke(1), 12000); }
  document.body.append(w); w.showModal(); ke(0); if (w.requestFullscreen) w.requestFullscreen().then(() => { if (w.isConnected) document.addEventListener('fullscreenchange', layar); }).catch(() => {});
}
function dialogJadwal() {
  let l = urutanSapi(); const ul = h('ul.anggota.urutSapi'), mulai = h('input', { type: 'time', value: l[0].jam || '08:00' }), jeda = h('input', { type: 'number', min: 1, max: 180, value: 20 });
  const geser = (i, a) => { const j = i + a; if (j < 0 || j >= l.length) return; const jam = l[i].jam; l[i].jam = l[j].jam; l[j].jam = jam; [l[i], l[j]] = [l[j], l[i]]; isi(); ul.children[j].querySelector(a < 0 ? 'button' : 'button:last-child').focus(); }; // jam mengikuti urutan, bukan sapinya
  function isi() { ul.replaceChildren(...l.map((g, i) => h('li', null, h('span', null, h('b', null, i + 1 + '. ' + g.kode), h('small', null, g.kelas + ', ' + g.isi + ' dari 7')), h('input', { type: 'time', value: g.jam, 'aria-label': 'Jam ' + g.kode, onchange: ev => { g.jam = ev.target.value; } }), h('button.tbl.polos.kecil', { type: 'button', 'aria-label': g.kode + ' lebih awal', disabled: !i, onclick: () => geser(i, -1) }, '↑'), h('button.tbl.polos.kecil', { type: 'button', 'aria-label': g.kode + ' lebih akhir', disabled: i === l.length - 1, onclick: () => geser(i, 1) }, '↓')))); }
  const otomatis = h('button.tbl.polos', { type: 'button', onclick: () => { const m = /^(\d\d):(\d\d)$/.exec(mulai.value), n = Number(jeda.value); if (!m || !(n > 0)) return pesan('Isi jam mulai dan lamanya', 'salah'); const a = m[1] * 60 + +m[2]; if (a + (l.length - 1) * n >= 1440) return pesan('Jamnya melewati tengah malam', 'salah'); l.forEach((g, i) => { const t = a + i * n; g.jam = String(Math.floor(t / 60)).padStart(2, '0') + ':' + String(t % 60).padStart(2, '0'); }); isi(); } }, 'Isi jam semua sapi');
  const simpan = h('button.tbl', { onclick: () => sibuk(simpan, 'Menyimpan…', async () => { data.jadwal_sapi = await panggil('aturJadwalSapi', { daftar: l.map(g => ({ kode: g.kode, jam: g.jam })) }); dlg.close(); pesan('Urutan dan jam tersimpan'); setTimeout(dialogKelompok); }) }, 'Simpan');
  dialog('Urutan dan jam sembelih', h('div.saringKalung', null, bidang('Mulai jam', mulai), bidang('Menit per sapi', jeda)), otomatis, ul, simpan); isi();
}
