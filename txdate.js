/* LiXi txdate — tanggal mulai otomatis mengikuti tanggal transaksi. Tidak mengubah app.js.
 * Pasang SETELAH polish.js (dan boleh setelah customers.js):
 *   <script defer src="txdate.js?v=1"></script>
 *
 * Aturan:
 *  - Hanya berlaku saat TAMBAH transaksi baru. Saat Edit, tanggal mulai tidak disentuh
 *    (supaya tanggal expired transaksi lama tidak bergeser).
 *  - Tidak berlaku pada form Perpanjang Langganan, karena di sana tanggal mulai sengaja
 *    memakai tanggal expired lama.
 *  - Setelah tanggal mulai berubah, tanggal expired dihitung ulang memakai durasi yang sedang
 *    tampil di form (updateExpire milik app), jadi durasi yang diketik manual tidak ikut ter-reset.
 *
 * Perbaikan iOS: kalender dobel pada kolom tanggal.
 *  polish.js memasang kalender manis lalu mengandalkan input.readOnly untuk menahan kalender bawaan
 *  browser di HP. Safari iOS mengabaikan readonly pada input type="date", jadi sekali ketuk muncul
 *  DUA kalender (kalender manis + picker iOS). Di perangkat sentuh, kolom dibuat tidak menerima
 *  ketukan langsung; ketukan di area kolom diteruskan ke tombol kalender manis.
 * Memakai global milik app: editId, updateExpire. Tidak ada akses database. */
(function () {
  'use strict';

  function byId(id) { return document.getElementById(id); }

  function isRenewForm() {
    var title = byId('modalTitle');
    return !!(title && /Perpanjang/i.test(title.textContent || ''));
  }

  function follow() {
    var date = byId('fDate'), start = byId('fStart');
    if (!date || !start) return;
    if (typeof editId !== 'undefined' && editId) return;   // mode edit: jangan diubah
    if (isRenewForm()) return;                              // mode perpanjang: mulai = expired lama
    if (!date.value || start.value === date.value) return;  // kosong / sudah sama
    start.value = date.value;
    if (typeof updateExpire === 'function') updateExpire(); // hitung ulang tanggal expired
  }

  function fixTouchDouble() {
    var coarse = !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
    if (!coarse) return;
    ['fDate', 'fStart', 'fExpire'].forEach(function (id) {
      var input = byId(id), wrap = input && input.parentNode;
      if (!wrap || !wrap.classList.contains('lx-dwrap') || wrap.dataset.lxTouch) return;
      wrap.dataset.lxTouch = '1';
      input.style.pointerEvents = 'none';      // picker bawaan iOS tidak ikut terbuka
      var btn = wrap.querySelector('.lx-dbtn');
      wrap.addEventListener('click', function (e) {
        if (!btn || (e.target.closest && e.target.closest('.lx-dbtn'))) return;
        btn.click();                           // buka/tutup kalender manis, sama seperti tombol ikon
      });
    });
  }

  function init() {
    fixTouchDouble();
    var date = byId('fDate');
    if (!date || date.dataset.lxFollow) return;
    date.dataset.lxFollow = '1';
    // 'change' dikirim oleh kalender bawaan browser maupun kalender manis di polish.js
    date.addEventListener('change', follow);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
  else init();
})();
