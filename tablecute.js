/* LiXi tablecute — tampilan tabel pelanggan & transaksi (tahap 2). Tidak mengubah app.js / customers.js.
 * Pasang PALING AKHIR (setelah txdate.js):
 *   <script defer src="tablecute.js?v=2"></script>
 *
 * Yang dilakukan (hanya mengubah tampilan baris yang sudah dirender, tidak ada akses database):
 *  - Memasang ikon khas LiXi yang belum ada di sprite bawaan (tempat sampah + 7 avatar hewan), gaya sama:
 *    stiker pastel 32x32, garis #9a7384, wajah kecil. Ikon bawaan (i-pencil, i-renew, i-heart, dst.) dipakai ulang.
 *  - Tabel transaksi : profit jadi pil bergelas boba, badge status berikon, sisa hari di bawah tanggal expired,
 *                      tombol aksi jadi ikon.
 *  - Tabel pelanggan : lencana tier (Baru / Langganan / Sultan), tombol aksi jadi ikon.
 *  - Avatar tetap per pelanggan (berdasar nomor WA), tidak berganti saat daftar diurutkan ulang.
 * Memakai global milik app (bila ada): allTxs, daysUntilExpiry. Gaya ada di extras.css bagian TAHAP 2.
 * Dibungkus pada window.renderTx dan window.renderCustomers, jadi harus dimuat SETELAH customers.js
 * (customers.js memasang tombol Edit/Hapus di renderCustomers; tablecute mengubah tampilannya sesudah itu). */
(function () {
  'use strict';

  /* ---------- Sprite tambahan (gaya sama dengan sprite di index.html) ---------- */
  function face(y, smile) {
    return '<g stroke="none"><circle cx="12" cy="' + y + '" r="1.5" fill="#6b4a5a"/><circle cx="20" cy="' + y + '" r="1.5" fill="#6b4a5a"/>' +
      '<ellipse cx="9.3" cy="' + (y + 3) + '" rx="2" ry="1.2" fill="#ff9fbd" opacity=".6"/>' +
      '<ellipse cx="22.7" cy="' + (y + 3) + '" rx="2" ry="1.2" fill="#ff9fbd" opacity=".6"/></g>' +
      (smile === false ? '' : '<path d="M14.6 ' + (y + 2.2) + 'q1.4 1.7 2.8 0" fill="none"/>');
  }
  function sym(id, body) {
    return '<symbol id="' + id + '" viewBox="0 0 32 32"><g stroke="#9a7384" stroke-width="1.3" stroke-linejoin="round" stroke-linecap="round">' + body + '</g></symbol>';
  }
  var SYMBOLS = [
    sym('i-trash',
      '<path d="M12.5 7Q12.5 3.5 16 3.5T19.5 7" fill="none"/>' +
      '<path d="M8 11.5L9.4 26.5Q9.6 28.5 11.8 28.5H20.2Q22.4 28.5 22.6 26.5L24 11.5Z" fill="#e4d6ff"/>' +
      '<rect x="5" y="7" width="22" height="4.8" rx="2.4" fill="#ffc3d5"/>' + face(18.5)),
    sym('av-cat',
      '<path d="M5.5 15L6.8 4.5 14.5 9.8Z" fill="#ffe3c7"/><path d="M26.5 15L25.2 4.5 17.5 9.8Z" fill="#ffe3c7"/>' +
      '<path d="M7.8 11.8l.4-4 3.4 2.3Z" fill="#ffc3d5" stroke="none"/><path d="M24.2 11.8l-.4-4-3.4 2.3Z" fill="#ffc3d5" stroke="none"/>' +
      '<ellipse cx="16" cy="19" rx="12" ry="9.5" fill="#fff1e0"/>' + face(18.5)),
    sym('av-bear',
      '<circle cx="7.6" cy="9.6" r="4.3" fill="#e6c4a4"/><circle cx="24.4" cy="9.6" r="4.3" fill="#e6c4a4"/>' +
      '<circle cx="7.6" cy="9.6" r="2" fill="#ffc3d5" stroke="none"/><circle cx="24.4" cy="9.6" r="2" fill="#ffc3d5" stroke="none"/>' +
      '<ellipse cx="16" cy="19" rx="12" ry="10" fill="#f3d9bf"/>' + face(18.5)),
    sym('av-fox',
      '<path d="M4.8 15.5L6 3.8 14.2 9.8Z" fill="#ffb877"/><path d="M27.2 15.5L26 3.8 17.8 9.8Z" fill="#ffb877"/>' +
      '<path d="M7.3 11.8l.3-3.8 3.2 2.3Z" fill="#fff6ec" stroke="none"/><path d="M24.7 11.8l-.3-3.8-3.2 2.3Z" fill="#fff6ec" stroke="none"/>' +
      '<ellipse cx="16" cy="19" rx="12" ry="9.6" fill="#ffcf9f"/>' +
      '<path d="M5 22Q10.500 20.500 16 26.300Q21.500 20.500 27 22Q24 28 16 28.300Q8 28 5 22Z" fill="#fff8f0" stroke="none"/>' + face(18.5)),
    sym('av-panda',
      '<circle cx="7.6" cy="9.6" r="4.3" fill="#9c8290"/><circle cx="24.4" cy="9.6" r="4.3" fill="#9c8290"/>' +
      '<ellipse cx="16" cy="19" rx="12" ry="10" fill="#fff8fb"/>' +
      '<ellipse cx="12" cy="18.5" rx="3.7" ry="4.3" transform="rotate(-18 12 18.5)" fill="#cdb9c4" stroke="none"/>' +
      '<ellipse cx="20" cy="18.5" rx="3.7" ry="4.3" transform="rotate(18 20 18.5)" fill="#cdb9c4" stroke="none"/>' + face(18.5)),
    sym('av-chick',
      '<path d="M16 9.500Q14.500 5 12 4.500M16 9.500Q16 5 18.500 4" fill="none"/>' +
      '<ellipse cx="16" cy="19" rx="11.500" ry="10.500" fill="#fff0a8"/>' + face(18, false) +
      '<path d="M14 20.300h4L16 22.900Z" fill="#ffb36b"/>'),
    sym('av-dog',
      '<ellipse cx="5.500" cy="15" rx="3.800" ry="7" transform="rotate(12 5.500 15)" fill="#dcb892"/>' +
      '<ellipse cx="26.500" cy="15" rx="3.800" ry="7" transform="rotate(-12 26.500 15)" fill="#dcb892"/>' +
      '<ellipse cx="16" cy="19" rx="11" ry="9.800" fill="#fff1de"/>' +
      '<ellipse cx="21.500" cy="17.500" rx="4.200" ry="4" fill="#ecd0b0" stroke="none"/>' + face(18.5)),
    sym('av-hamster',
      '<circle cx="8.500" cy="10.500" r="3.400" fill="#ffd6b0"/><circle cx="23.500" cy="10.500" r="3.400" fill="#ffd6b0"/>' +
      '<ellipse cx="16" cy="19.500" rx="13" ry="9.800" fill="#ffe8cf"/>' +
      '<path d="M16 10.500q-1.300 2.200 0 3.600" fill="none"/>' + face(19))
  ].join('');
  var AVATAR_IDS = ['i-bunny', 'av-cat', 'av-bear', 'av-fox', 'av-panda', 'av-chick', 'av-dog', 'av-hamster'];
  var ICONS = [
    { re: /hapus/i, icon: 'i-trash', del: true },
    { re: /perpanjang/i, icon: 'i-renew' },
    { re: /edit/i, icon: 'i-pencil' },
    { re: /lihat/i, icon: 'i-search' }
  ];

  function ensureSprite() {
    if (document.getElementById('lxTableSprite') || !document.body) return;
    var wrap = document.createElement('div');
    wrap.innerHTML = '<svg id="lxTableSprite" width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false">' + SYMBOLS + '</svg>';
    document.body.appendChild(wrap.firstChild);
  }
  function ic(id, cls) {
    return '<svg class="ic' + (cls ? ' ' + cls : '') + '" aria-hidden="true" focusable="false"><use href="#' + id + '"/></svg>';
  }
  function digits(s) { return String(s || '').replace(/\D/g, ''); }

  /* ---------- Avatar tetap per pelanggan ---------- */
  function avatarFor(key) {
    var h = 0;
    for (var i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) >>> 0;
    return AVATAR_IDS[h % AVATAR_IDS.length];
  }
  // cell = sel tempat avatar dipasang (diposisikan absolut lewat CSS; hanya tampil di layar >600px)
  function setAvatar(cell, wa, name) {
    if (!cell || cell.querySelector('.lx-av')) return;
    var key = digits(wa) || String(name || '').trim().toLowerCase();
    if (!key) return;
    var av = document.createElement('span');
    av.className = 'lx-av'; av.setAttribute('aria-hidden', 'true');
    av.innerHTML = ic(avatarFor(key));
    cell.insertBefore(av, cell.firstChild);
    cell.classList.add('lx-has-av');
  }

  /* ---------- Tombol aksi jadi ikon (label tetap ada untuk pembaca layar & layar HP) ---------- */
  function iconify(cell) {
    if (!cell) return;
    [].forEach.call(cell.querySelectorAll('button'), function (btn) {
      if (btn.classList.contains('lx-ibtn')) return;
      var label = (btn.textContent || '').replace(/\s+/g, ' ').trim();
      var hit = null;
      for (var i = 0; i < ICONS.length; i++) if (ICONS[i].re.test(label)) { hit = ICONS[i]; break; }
      if (!hit || !label) return;
      if (!btn.getAttribute('aria-label')) btn.setAttribute('aria-label', label);
      btn.title = btn.getAttribute('aria-label');
      btn.classList.add('lx-ibtn');
      if (hit.del) btn.classList.add('lx-ibtn-del');
      var ico = document.createElement('span');
      ico.className = 'lx-ico'; ico.setAttribute('aria-hidden', 'true'); ico.innerHTML = ic(hit.icon);
      var txt = document.createElement('span');
      txt.className = 'lx-ilabel'; txt.textContent = label;
      btn.textContent = '';
      btn.appendChild(ico); btn.appendChild(txt);
    });
  }

  /* ---------- Tabel transaksi ---------- */
  function leftText(d) {
    if (d < 0) return 'telat ' + (-d) + ' hari';
    if (d === 0) return 'habis hari ini';
    return d + ' hari lagi';
  }
  function findTx(tr) {
    // id transaksi diambil dari tombol Edit: onclick="editTx(123)"
    var m = /(?:editTx|renewTx|delTx)\((\d+)\)/.exec(tr.innerHTML);
    if (!m || typeof allTxs === 'undefined' || !allTxs) return null;
    for (var i = 0; i < allTxs.length; i++) if (String(allTxs[i].id) === m[1]) return allTxs[i];
    return null;
  }
  function enhanceTx() {
    var body = document.getElementById('txTable');
    if (!body) return;
    ensureSprite();
    [].forEach.call(body.rows, function (tr) {
      var td = tr.cells;
      if (td.length < 10) return;   // baris "belum ada transaksi"

      // avatar tetap: nomor WA dari tautan Chat WA, cadangan nama
      var link = td[1].querySelector('a[href*="wa.me/"]');
      var wa = link ? (link.getAttribute('href').split('wa.me/')[1] || '') : '';
      var nm = td[1].querySelector('b');
      setAvatar(td[1], wa, nm ? nm.textContent : '');

      // profit jadi pil (ikon gelas boba = simbol profit di Dashboard)
      var pc = td[6];
      if (pc && !pc.querySelector('.lx-profit')) {
        var pill = document.createElement('span');
        var neg = /-/.test(pc.textContent);
        pill.className = 'lx-profit' + (neg ? ' lx-neg' : '');
        while (pc.firstChild) pill.appendChild(pc.firstChild);
        pill.insertAdjacentHTML('afterbegin', ic('i-boba'));
        pc.appendChild(pill);
        pc.classList.add('lx-has-pill');
      }

      // sisa hari di bawah tanggal expired
      var ec = td[7];
      if (ec && !ec.querySelector('.lx-exp') && typeof daysUntilExpiry === 'function') {
        var t = findTx(tr), d = t ? daysUntilExpiry(t.expire_date) : NaN;
        if (isFinite(d)) {
          var box = document.createElement('span');
          box.className = 'lx-exp';
          while (ec.firstChild) box.appendChild(ec.firstChild);
          var small = document.createElement('small');
          small.className = 'lx-left' + (d < 0 ? ' is-late' : d <= 3 ? ' is-soon' : '');
          small.textContent = leftText(d);
          box.appendChild(small);
          ec.appendChild(box);
        }
      }

      // badge status berikon: Aktif = matahari, Segera = lonceng, Expired = hantu
      var b = td[8] && td[8].querySelector('.badge');
      if (b && !b.classList.contains('lx-has-ic')) {
        var id = b.classList.contains('bactive') ? 'i-sun' : b.classList.contains('bsoon') ? 'i-bell' : b.classList.contains('bexpired') ? 'i-ghost' : '';
        if (id) { b.insertAdjacentHTML('afterbegin', ic(id)); b.classList.add('lx-has-ic'); }
      }

      iconify(td[9]);
    });
  }

  /* ---------- Tabel pelanggan ---------- */
  function tierOf(n) {
    if (n >= 10) return { cls: 'lx-tier-3', icon: 'i-crown', text: 'Sultan' };
    if (n >= 3) return { cls: 'lx-tier-2', icon: 'i-heart', text: 'Langganan' };
    return { cls: 'lx-tier-1', icon: 'i-sparkle', text: 'Baru' };
  }
  function enhanceCustomers() {
    var body = document.getElementById('customerTable');
    if (!body) return;
    ensureSprite();
    [].forEach.call(body.rows, function (tr) {
      var td = tr.cells;
      if (td.length < 6) return;   // baris kosong

      var nameBox = td[0].querySelector('.customer-name');
      var first = nameBox && nameBox.firstChild;
      var name = first && first.nodeType === 3 ? first.nodeValue.trim() : '';
      var f2 = td[1].firstChild;   // customers.js membaca nomor dari node teks pertama sel ini: jangan disentuh
      var wa = f2 && f2.nodeType === 3 ? f2.nodeValue.trim() : '';
      setAvatar(td[0], wa, name);

      if (nameBox && !nameBox.querySelector('.lx-tier')) {
        var n = parseInt(td[2].textContent, 10);
        if (isFinite(n)) {
          var tier = tierOf(n), tag = document.createElement('span');
          tag.className = 'lx-tier ' + tier.cls;
          tag.innerHTML = ic(tier.icon);
          tag.appendChild(document.createTextNode(' ' + tier.text));
          tag.title = n + ' pembelian';
          nameBox.appendChild(tag);
        }
      }
      iconify(td[5]);
    });
  }

  function wrap(name, fn) {
    var orig = window[name];
    if (typeof orig !== 'function') return;
    window[name] = function () {
      var r = orig.apply(this, arguments);
      try { fn(); } catch (e) { console.warn('Tampilan tabel (' + name + ') gagal dipercantik:', e); }
      return r;
    };
  }
  ensureSprite();
  wrap('renderTx', enhanceTx);
  wrap('renderCustomers', enhanceCustomers);
})();
