// Batas jatah daging pequrban dan perkiraan hasil hewan. Dipakai form pesanan dan panel. Batasnya dibaca dari kalimat "Maksimal ..." di tab JatahDaging, jadi cukup diubah di sana.
// "3kg Daging + 5 bungkus" menjadi { paha, kg, bungkus }. null bila ada tulisan yang tidak dikenali, supaya dihitung petugas dan tidak hilang diam-diam.
function uraiDaging(t) {
  const o = { paha: 0, kg: 0, bungkus: 0 };
  for (const b of t.trim().split(/\s*(?:&|\+|,(?!\d)|\bdan\b)\s*/i)) {
    const m = /^(\d+(?:[.,]\d+)?)\s*(?:(paha)(?:\s+belakang)?|(kg)(?:\s+daging)?|(bungkus)(?:\s+kupon)?)$/i.exec(b); if (!m) return null;
    o[(m[2] || m[3] || m[4]).toLowerCase()] += Number(m[1].replace(',', '.'));
  }
  return o;
}
/** "Maksimal 1 paha + 3 bungkus, atau 5 bungkus saja." menjadi daftar pilihan batas. null bila kalimatnya tidak terbaca. */
function uraiBatas(info) {
  const l = String(info || '').replace(/^\s*maksimal\s*:?\s*/i, '').replace(/[\s.]+$/, '').split(/\s*,?\s*\batau\b\s*/i).map(x => uraiDaging(x.replace(/\s+saja$/i, '')));
  return l.every(Boolean) ? l : null;
}
const sedekahSemua = t => /^disedekahkan semua\.?$/i.test(String(t || '').trim());
/** 'lebih' = melebihi batas, 'pas' = masih dalam batas, 'tidak' = tidak bisa dicocokkan, '' = tidak ada yang diminta. */
function cekJatah(teks, info) {
  const t = String(teks || '').trim(); if (!t || sedekahSemua(t)) return '';
  const u = uraiDaging(t), l = uraiBatas(info); if (!u || !l || u.paha && !l.some(b => b.paha)) return 'tidak';
  const m = Object.assign({}, u); if (m.kg && !l.some(b => b.kg)) { m.bungkus += m.kg * 2; m.kg = 0; } // batasnya tidak menyebut kg: 1 kg disamakan dengan 2 bungkus
  return l.some(b => ['paha', 'kg', 'bungkus'].every(k => m[k] <= b[k])) ? 'pas' : 'lebih';
}
const SEPAHA = .14; // daging satu paha belakang terhadap seluruh daging domba atau kambing (penelitian: 27-29% dari setengah karkas)
/** Perkiraan hasil satu ekor dalam kg sesudah susut. isi = yang masuk bungkus, tanpa tulang. null bila berat hidupnya belum diketahui. */
function hasilHewan(t, kelas) {
  const berat = t && t.berat[kelas]; if (!berat) return null;
  const j = /^sapi/i.test(kelas) ? 'sapi' : 'domba', p = t.bagian ? t.bagian[j] : { daging: t[j], jeroan: 0, tulang: 0 }, x = k => berat * (1 - (t.susut || 0) / 100) * p[k] / 100; // server lama belum memisahkan bagiannya
  return { daging: x('daging'), jeroan: x('jeroan'), tulang: x('tulang'), isi: x('daging') + x('jeroan') };
}
/** Permintaan dibandingkan dengan hasil bagian pequrban itu: seekor, atau sepertujuh sapi patungan. */
function porsiDaging(t, kelas, patungan, teks) {
  const h = hasilHewan(t, kelas), u = h && teks && !sedekahSemua(teks) && uraiDaging(String(teks)); if (!u || u.paha && /^sapi/i.test(kelas)) return null;
  const bagi = patungan ? 7 : 1, murni = !u.bungkus && !u.paha, minta = u.kg + u.bungkus * t.bungkus_kg + u.paha * SEPAHA * h.daging, hasil = (murni ? h.daging : h.isi) / bagi;
  return hasil ? { persen: Math.round(minta / hasil * 100), hasil, murni } : null;
}
/** Keterangan di bawah permintaan daging. Hanya mengingatkan, pesanan tetap bisa disimpan. */
function ketJatah(o) {
  const c = cekJatah(o.teks, o.info), p = porsiDaging(o.porsi, o.kelas, o.patungan, o.teks);
  return [c === 'lebih' && h('div.info.salah', null, h('b', null, 'Melebihi jatah maksimal. '), o.info + ' ' + o.saran), c === 'tidak' && h('small', null, 'Permintaan ini belum bisa dicocokkan dengan jatah. ' + o.info),
    p && h('small', null, 'Kira-kira ' + p.persen + '% dari ' + (p.murni ? 'daging' : 'daging dan jeroan') + (!o.patungan ? ' hewan ini' : o.petugas ? ' bagian pequrban (1/7 sapi)' : ' bagian Anda (1/7 sapi)') + ', perkiraannya ' + p.hasil.toLocaleString('id-ID', { maximumFractionDigits: 1 }) + ' kg.')].filter(Boolean);
}
