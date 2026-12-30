// Dimuat paling awal supaya warna langsung benar tanpa berkedip. Pilihan tersimpan di HP masing-masing.
const TEMA = { biru: ['Biru Al-Hanif', '#1b2282'], hijau: ['Hijau', '#0e4030'], marun: ['Marun', '#651729'], cokelat: ['Cokelat', '#553517'], gelap: ['Gelap', '#161a38'] };
function pasangTema(t) {
  if (!Object.prototype.hasOwnProperty.call(TEMA, t)) t = document.documentElement.dataset.bawaan || 'biru'; // halaman pekurban memakai bawaan hijau
  document.documentElement.dataset.tema = t;
  const m = document.querySelector('meta[name=theme-color]'); if (m) m.content = document.documentElement.dataset.kop && t === (document.documentElement.dataset.bawaan || 'biru') ? document.documentElement.dataset.kop : TEMA[t][1];
  return t;
}
pasangTema((() => { try { return localStorage.getItem('qurban-tema'); } catch (e) { return ''; } })());
// Berkas aplikasi gagal dimuat atau versinya tercampur: muat ulang sendiri, paling banyak sekali per menit. Hanya saat halaman baru dibuka, jadi isian tidak hilang.
function pulihkan() { try { if (Date.now() - Number(sessionStorage.getItem('pulih') || 0) < 6e4) return false; sessionStorage.setItem('pulih', Date.now()); } catch (x) { return false; } location.reload(); return true; }
addEventListener('error', e => { const t = e.target; if (document.readyState === 'loading' && t && t.tagName === 'SCRIPT' && t.src.startsWith(location.origin)) pulihkan(); }, true);
