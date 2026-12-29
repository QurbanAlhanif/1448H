// Pembuat QR Code sendiri (mode byte, koreksi tingkat M, versi 1-10), supaya tidak bergantung pada layanan luar.
function matriksQr(teks) {
  const d = [...new TextEncoder().encode(teks)], EC = [0, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26], BLOK = [0, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5];
  const mentah = v => { let r = (16 * v + 128) * v + 64; if (v > 1) { const n = Math.floor(v / 7) + 2; r -= (25 * n - 10) * n - 55; if (v > 6) r -= 36; } return Math.floor(r / 8); };
  let v = 1; const muat = v => mentah(v) - EC[v] * BLOK[v]; while (v <= 10 && 12 + (v > 9 ? 8 : 0) + d.length * 8 > muat(v) * 8) v++; if (v > 10) throw new Error('Alamat terlalu panjang untuk QR.');
  const bit = [], tulis = (x, n) => { for (let i = n - 1; i >= 0; i--) bit.push(x >>> i & 1); };
  tulis(4, 4); tulis(d.length, v > 9 ? 16 : 8); d.forEach(x => tulis(x, 8)); const maks = muat(v) * 8; tulis(0, Math.min(4, maks - bit.length)); tulis(0, (8 - bit.length % 8) % 8);
  for (let p = 0xec; bit.length < maks; p ^= 0xec ^ 0x11) tulis(p, 8);
  const kata = []; for (let i = 0; i < bit.length; i += 8) kata.push(parseInt(bit.slice(i, i + 8).join(''), 2));
  // Koreksi kesalahan Reed-Solomon pada GF(256)
  const kali = (a, b) => { let z = 0; for (let i = 7; i >= 0; i--) { z = z << 1 ^ (z >>> 7) * 0x11d; z ^= (b >>> i & 1) * a; } return z; };
  const n = EC[v], gen = Array(n).fill(0); gen[n - 1] = 1; for (let i = 0, r = 1; i < n; i++, r = kali(r, 2)) for (let j = 0; j < n; j++) { gen[j] = kali(gen[j], r); if (j + 1 < n) gen[j] ^= gen[j + 1]; }
  const sisa = b => { const r = Array(n).fill(0); b.forEach(x => { const f = x ^ r.shift(); r.push(0); gen.forEach((g, i) => { r[i] ^= kali(g, f); }); }); return r; };
  const total = mentah(v), nb = BLOK[v], pendek = nb - total % nb, pj = Math.floor(total / nb) - n, blok = []; for (let i = 0, k = 0; i < nb; i++) { const b = kata.slice(k, k += pj + (i < pendek ? 0 : 1)); blok.push([b, sisa(b)]); }
  const akhir = []; for (let i = 0; i <= pj; i++) blok.forEach(([b]) => { if (i < b.length) akhir.push(b[i]); }); for (let i = 0; i < n; i++) blok.forEach(([, e]) => akhir.push(e[i]));
  const u = v * 4 + 17, m = Array.from({ length: u }, () => Array(u).fill(0)), tetap = Array.from({ length: u }, () => Array(u).fill(false)), isi = (x, y, w) => { m[y][x] = w ? 1 : 0; tetap[y][x] = true; };
  for (let i = 0; i < u; i++) { isi(6, i, i % 2 === 0); isi(i, 6, i % 2 === 0); }
  [[3, 3], [u - 4, 3], [3, u - 4]].forEach(([cx, cy]) => { for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) { const r = Math.max(Math.abs(x), Math.abs(y)), X = cx + x, Y = cy + y; if (X >= 0 && X < u && Y >= 0 && Y < u) isi(X, Y, r !== 2 && r !== 4); } });
  if (v > 1) { const k = Math.floor(v / 7) + 2, langkah = Math.ceil((v * 4 + 4) / (k * 2 - 2)) * 2, pos = [6]; for (let p = u - 7; pos.length < k; p -= langkah) pos.splice(1, 0, p);
    pos.forEach((cx, i) => pos.forEach((cy, j) => { if (i === 0 && j === 0 || i === 0 && j === k - 1 || i === k - 1 && j === 0) return; for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) isi(cx + x, cy + y, Math.max(Math.abs(x), Math.abs(y)) !== 1); })); }
  const format = topeng => { const a = topeng; let r = a; for (let i = 0; i < 10; i++) r = r << 1 ^ (r >>> 9) * 0x537; const b = (a << 10 | r) ^ 0x5412, g = i => b >>> i & 1; // tingkat M = 00
    for (let i = 0; i < 6; i++) isi(8, i, g(i)); isi(8, 7, g(6)); isi(8, 8, g(7)); isi(7, 8, g(8)); for (let i = 9; i < 15; i++) isi(14 - i, 8, g(i));
    for (let i = 0; i < 8; i++) isi(u - 1 - i, 8, g(i)); for (let i = 8; i < 15; i++) isi(8, u - 15 + i, g(i)); isi(8, u - 8, 1); };
  format(0);
  if (v > 6) { let r = v; for (let i = 0; i < 12; i++) r = r << 1 ^ (r >>> 11) * 0x1f25; const b = v << 12 | r; for (let i = 0; i < 18; i++) { const x = u - 11 + i % 3, y = Math.floor(i / 3); isi(x, y, b >>> i & 1); isi(y, x, b >>> i & 1); } }
  let k = 0; for (let kanan = u - 1; kanan >= 1; kanan -= 2) { if (kanan === 6) kanan = 5; for (let t = 0; t < u; t++) for (let j = 0; j < 2; j++) { const x = kanan - j, y = (kanan + 1 & 2) === 0 ? u - 1 - t : t; if (!tetap[y][x] && k < akhir.length * 8) { m[y][x] = akhir[k >>> 3] >>> 7 - (k & 7) & 1; k++; } } }
  const TOPENG = [(x, y) => (x + y) % 2, (x, y) => y % 2, x => x % 3, (x, y) => (x + y) % 3, (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2, (x, y) => x * y % 2 + x * y % 3, (x, y) => (x * y % 2 + x * y % 3) % 2, (x, y) => ((x + y) % 2 + x * y % 3) % 2];
  const pasang = t => { for (let y = 0; y < u; y++) for (let x = 0; x < u; x++) if (!tetap[y][x] && TOPENG[t](x, y) === 0) m[y][x] ^= 1; };
  const nilai = () => { let s = 0, gelap = 0; const pola = ['10111010000', '00001011101'];
    for (let a = 0; a < 2; a++) for (let i = 0; i < u; i++) { const g = Array.from({ length: u }, (_, j) => a ? m[j][i] : m[i][j]).join(''); (g.match(/0{5,}|1{5,}/g) || []).forEach(r => { s += r.length - 2; }); for (let j = 0; j + 11 <= u; j++) if (pola.includes(g.slice(j, j + 11))) s += 40; }
    for (let y = 0; y < u; y++) for (let x = 0; x < u; x++) { gelap += m[y][x]; if (x + 1 < u && y + 1 < u && m[y][x] === m[y][x + 1] && m[y][x] === m[y + 1][x] && m[y][x] === m[y + 1][x + 1]) s += 3; }
    return s + Math.floor(Math.abs(gelap * 20 - u * u * 10) / (u * u)) * 10; };
  let baik = 0, rendah = Infinity; for (let t = 0; t < 8; t++) { pasang(t); format(t); const s = nilai(); if (s < rendah) { rendah = s; baik = t; } pasang(t); }
  pasang(baik); format(baik); return m;
}
function gambarQr(teks) {
  const m = matriksQr(teks), u = m.length + 8, t = document.createElement('template'); let d = ''; m.forEach((b, y) => b.forEach((x, i) => { if (x) d += 'M' + (i + 4) + ' ' + (y + 4) + 'h1v1h-1z'; }));
  t.innerHTML = '<svg viewBox="0 0 ' + u + ' ' + u + '" role="img" aria-label="Kode QR" shape-rendering="crispEdges"><path fill="#fff" d="M0 0h' + u + 'v' + u + 'H0z"/><path fill="#000" d="' + d + '"/></svg>'; return t.content.firstChild;
}
