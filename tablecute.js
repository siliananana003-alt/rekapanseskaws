/* LiXi tablecute3 — tahap 3: tabel Produk & Expired + ikon khas baru. Tidak mengubah app.js / tablecute.js / customers.js.
 * Pasang PALING AKHIR (setelah tablecute.js):
 *   <script defer src="tablecute3.js?v=1"></script>
 *
 * Yang dilakukan (hanya mengubah tampilan baris yang sudah dirender, tidak ada akses database):
 *  - Memasang 13 ikon baru gaya LiXi (stiker pastel 32x32, garis #9a7384, wajah kecil):
 *      ikon produk  : pd-gift, pd-play, pd-music, pd-ai, pd-design, pd-shield, pd-game, pd-book, pd-cloud, pd-office
 *      ikon pelengkap: i-hourglass (sisa durasi), i-coin (modal), i-tag (harga jual)
 *  - Tabel Produk  : ikon produk dipilih dari kata kunci pada nama produk (Netflix = layar, Spotify = headphone, dst.),
 *                    paket & durasi jadi chip, modal/harga berikon, pil untung per penjualan, tombol aksi jadi ikon.
 *  - Tabel Expired : avatar hewan yang SAMA dengan tabel transaksi/pelanggan (berdasar nomor WA), tombol
 *                    Ingatkan WA & Perpanjang jadi pil, sisa durasi jadi pil + bar masa aktif, status berikon.
 * Memakai global milik app (bila ada): products, allTxs, rupiah, today, daysUntilExpiry, calendarDaysBetween.
 * Avatar hewan & ikon i-trash berasal dari sprite tablecute.js, jadi file ini harus dimuat SETELAH tablecute.js.
 * Gaya ada di extras.css bagian TAHAP 3. */
(function () {
  'use strict';

  /* ---------- Sprite tambahan (gaya sama dengan sprite di index.html & tablecute.js) ---------- */
  function n1(v) { return Math.round(v * 10) / 10; }
  // cx = titik tengah wajah (bawaan 16), supaya wajah bisa digeser pada bentuk yang tidak simetris
  function face(y, smile, cx) {
    cx = cx == null ? 16 : cx;
    return '<g stroke="none"><circle cx="' + n1(cx - 4) + '" cy="' + y + '" r="1.5" fill="#6b4a5a"/><circle cx="' + n1(cx + 4) + '" cy="' + y + '" r="1.5" fill="#6b4a5a"/>' +
      '<ellipse cx="' + n1(cx - 6.7) + '" cy="' + n1(y + 3) + '" rx="2" ry="1.2" fill="#ff9fbd" opacity=".6"/>' +
      '<ellipse cx="' + n1(cx + 6.7) + '" cy="' + n1(y + 3) + '" rx="2" ry="1.2" fill="#ff9fbd" opacity=".6"/></g>' +
      (smile === false ? '' : '<path d="M' + n1(cx - 1.4) + ' ' + n1(y + 2.2) + 'q1.4 1.7 2.8 0" fill="none"/>');
  }
  function sym(id, body) {
    return '<symbol id="' + id + '" viewBox="0 0 32 32"><g stroke="#9a7384" stroke-width="1.3" stroke-linejoin="round" stroke-linecap="round">' + body + '</g></symbol>';
  }
  var SYMBOLS = [
    /* --- ikon produk --- */
    // kado berpita: bawaan untuk produk yang tidak dikenali
    sym('pd-gift',
      '<rect x="5.5" y="14.5" width="21" height="13.5" rx="3.5" fill="#ffc3d5"/>' +
      '<rect x="3.5" y="10" width="25" height="6.5" rx="3" fill="#e4d6ff"/>' +
      '<rect x="14" y="10" width="4" height="6.5" fill="#fff0a8"/>' +
      '<path d="M16 10Q10.5 3 8.6 6.4Q7.6 9.6 16 10Z" fill="#fff0a8"/><path d="M16 10Q21.5 3 23.4 6.4Q24.4 9.6 16 10Z" fill="#fff0a8"/>' + face(21.5)),
    // layar TV berantena: streaming
    sym('pd-play',
      '<path d="M11 7L8 3M21 7L24 3" fill="none"/>' +
      '<rect x="3.5" y="7" width="25" height="18" rx="5.5" fill="#d6e8ff"/>' +
      '<path d="M10 28.5H22" fill="none"/>' + face(14.5)),
    // headphone berwajah: musik
    sym('pd-music',
      '<path d="M6.5 19V16.5Q6.5 5 16 5T25.5 16.5V19" fill="none" stroke-width="2.2"/>' +
      '<ellipse cx="16" cy="20" rx="7.5" ry="7.8" fill="#fff1e0"/>' +
      '<rect x="3.5" y="15.5" width="6.5" height="11" rx="3.2" fill="#ffc3d5"/><rect x="22" y="15.5" width="6.5" height="11" rx="3.2" fill="#ffc3d5"/>' + face(19.5)),
    // robot mungil: AI
    sym('pd-ai',
      '<path d="M16 8.5V4.8" fill="none"/><circle cx="16" cy="3.8" r="2" fill="#ffc3d5"/>' +
      '<rect x="2.5" y="14.5" width="3.2" height="7" rx="1.6" fill="#e4d6ff"/><rect x="26.3" y="14.5" width="3.2" height="7" rx="1.6" fill="#e4d6ff"/>' +
      '<rect x="5" y="8.5" width="22" height="18" rx="6.5" fill="#d6e8ff"/>' + face(16.5)),
    // palet cat: desain & edit
    sym('pd-design',
      '<path d="M16 4C8.5 4 3.5 9.5 3.5 16.2 3.5 23 9 28 15.5 28c2.4 0 3-1.6 2-3.2-1.2-1.9.3-3.8 2.5-3.8H24c2.8 0 4.5-2 4.5-4.8C28.5 9 23 4 16 4Z" fill="#fff1e0"/>' +
      '<g stroke="none"><circle cx="8.8" cy="12.5" r="2" fill="#ffc3d5"/><circle cx="14.5" cy="8.3" r="2" fill="#fff0a8"/><circle cx="21.5" cy="9" r="2" fill="#c9efe6"/><circle cx="25.2" cy="14" r="1.8" fill="#e4d6ff"/></g>' + face(16.5)),
    // perisai: VPN & keamanan
    sym('pd-shield',
      '<path d="M16 3.5L27 7.5V15C27 21.5 22.5 26 16 28.5C9.5 26 5 21.5 5 15V7.5Z" fill="#c9efe6"/>' + face(15)),
    // stik game berwajah
    sym('pd-game',
      '<path d="M9.5 8.5H22.5C27.5 8.5 29.8 12.5 30.3 18.5 30.7 23.5 28.2 26 25.2 24L22 21H10L6.8 24C3.8 26 1.3 23.5 1.7 18.5 2.2 12.5 4.5 8.5 9.5 8.5Z" fill="#e4d6ff"/>' +
      '<path d="M7.5 12.5V17.5M5 15H10" fill="none" stroke-width="1.8"/>' +
      '<circle cx="24.3" cy="13" r="1.5" fill="#ffc3d5"/><circle cx="26.8" cy="16" r="1.5" fill="#fff0a8"/>' +
      '<g stroke="none"><circle cx="13" cy="13.5" r="1.4" fill="#6b4a5a"/><circle cx="19" cy="13.5" r="1.4" fill="#6b4a5a"/>' +
      '<ellipse cx="11" cy="16.8" rx="1.8" ry="1.1" fill="#ff9fbd" opacity=".6"/><ellipse cx="21" cy="16.8" rx="1.8" ry="1.1" fill="#ff9fbd" opacity=".6"/></g>' +
      '<path d="M14.8 15.3q1.2 1.6 2.4 0" fill="none"/>'),
    // buku bersampul: belajar & e-book
    sym('pd-book',
      '<rect x="5" y="4" width="22" height="24" rx="3.5" fill="#d6e8ff"/>' +
      '<path d="M5 7.5Q5 4 8.5 4H10V28H8.5Q5 28 5 24.5Z" fill="#ffc3d5"/>' + face(14.5, true, 18) +
      '<path d="M21 28V22l2.5 2 2.5-2V28Z" fill="#fff0a8"/>'),
    // awan: penyimpanan
    sym('pd-cloud',
      '<path d="M9.5 25C5.5 25 3.2 22 3.6 18.8 4 15.8 6.5 14.2 9 14.4 9.5 9.8 13 6.5 17 6.5 21.5 6.5 24.5 9.5 24.8 13.5 28 13.8 30 16.6 29.5 19.8 29 23 26.5 25 24 25Z" fill="#d6e8ff"/>' + face(17.5)),
    // lembar dokumen: aplikasi kantor
    sym('pd-office',
      '<path d="M8.5 3.5H20L26.5 10V26.5Q26.5 28.5 24.5 28.5H8.5Q6.5 28.5 6.5 26.5V5.5Q6.5 3.5 8.5 3.5Z" fill="#fff8fb"/>' +
      '<path d="M20 3.5V8Q20 10 22 10H26.5" fill="#ffe3c7"/>' + face(19)),
    /* --- ikon pelengkap --- */
    sym('i-hourglass',
      '<path d="M9.5 5.5H22.5V8C22.5 12 18.5 14 16 16 18.5 18 22.5 20 22.5 24V26.5H9.5V24C9.5 20 13.5 18 16 16 13.5 14 9.5 12 9.5 8Z" fill="#fff8fb"/>' +
      '<path d="M12.2 24.5Q16 19.5 19.8 24.5Z" fill="#ffc3d5" stroke="none"/>' +
      '<rect x="6.5" y="3" width="19" height="3.6" rx="1.8" fill="#e4d6ff"/><rect x="6.5" y="25.4" width="19" height="3.6" rx="1.8" fill="#e4d6ff"/>' +
      '<g stroke="none"><circle cx="14" cy="9" r="1" fill="#6b4a5a"/><circle cx="18" cy="9" r="1" fill="#6b4a5a"/></g>'),
    sym('i-coin', '<circle cx="16" cy="16" r="11.5" fill="#fff0a8"/>' + face(14.5)),
    sym('i-tag',
      '<path d="M4.5 6.5Q4.5 4.5 6.5 4.5H15.5Q17 4.5 18 5.5L27.5 15Q29 16.5 27.5 18L18 27.5Q16.5 29 15 27.5L5.5 18Q4.5 17 4.5 15.5Z" fill="#ffc3d5"/>' +
      '<circle cx="9.5" cy="9.5" r="1.9" fill="#fff8fb"/>' + face(16.2, true, 17.5))
  ].join('');

  // Urutan SAMA dengan tablecute.js supaya pelanggan yang sama mendapat avatar yang sama di semua tabel
  var AVATAR_IDS = ['i-bunny', 'av-cat', 'av-bear', 'av-fox', 'av-panda', 'av-chick', 'av-dog', 'av-hamster'];

  // Ikon produk dipilih dari kata kunci nama produk (urutan penting: yang lebih spesifik lebih dulu)
  var KINDS = [
    ['pd-music', /music|musik|spotify|joox|deezer|tidal|soundcloud|resso/],
    ['pd-ai', /chatgpt|gpt|openai|gemini|claude|copilot|perplexity|midjourney|grok|deepseek|cursor|\bai\b/],
    ['pd-design', /canva|figma|adobe|photoshop|illustrator|capcut|picsart|lightroom|filmora|alight|vsco|procreate|desain|design|premiere/],
    ['pd-shield', /vpn|nord|express|surfshark|proton|antivirus|kaspersky|norton|avast|mcafee|security|keamanan/],
    ['pd-game', /game|steam|roblox|mobile legends|\bml\b|free fire|\bff\b|genshin|pubg|valorant|voucher|diamond|garena|xbox|playstation|\bps\b|nintendo|minecraft/],
    ['pd-book', /duolingo|quizlet|coursera|ruangguru|belajar|grammarly|scribd|skillshare|udemy|course|kursus|kamus|brainly|babbel|wattpad|ebook|buku|kindle|gramedia|ipusnas|\bedu/],
    ['pd-cloud', /google one|gdrive|drive|icloud|dropbox|storage|onedrive|\bmega\b|pcloud|cloud/],
    ['pd-office', /microsoft|office|word|excel|powerpoint|notion|zoom|workspace|365|slack|trello|asana|evernote|\bwps\b|clickup|miro/],
    ['pd-play', /netflix|disney|hbo|viu|vidio|wetv|iqiyi|youtube|prime|bstation|\btv\b|film|movie|stream|apple tv|\bmax\b/]
  ];
  var ACTIONS = [
    { re: /hapus/i, icon: 'i-trash', del: true },
    { re: /duplikat/i, icon: 'i-copy' },
    { re: /edit/i, icon: 'i-pencil' }
  ];

  function byId(id) { return document.getElementById(id); }
  function ensureSprite() {
    if (byId('lxTableSprite3') || !document.body) return;
    var wrap = document.createElement('div');
    wrap.innerHTML = '<svg id="lxTableSprite3" width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false">' + SYMBOLS + '</svg>';
    document.body.appendChild(wrap.firstChild);
  }
  function ic(id, cls) {
    return '<svg class="ic' + (cls ? ' ' + cls : '') + '" aria-hidden="true" focusable="false"><use href="#' + id + '"/></svg>';
  }
  function digits(s) { return String(s || '').replace(/\D/g, ''); }
  function avatarFor(key) {
    var h = 0;
    for (var i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) >>> 0;
    return AVATAR_IDS[h % AVATAR_IDS.length];
  }
  function kindOf(name) {
    var s = String(name || '').toLowerCase();
    for (var i = 0; i < KINDS.length; i++) if (KINDS[i][1].test(s)) return KINDS[i][0];
    return 'pd-gift';
  }
  function addAvatar(cell, iconId, cls) {
    if (!cell || cell.querySelector('.lx-av')) return;
    var av = document.createElement('span');
    av.className = 'lx-av' + (cls ? ' ' + cls : ''); av.setAttribute('aria-hidden', 'true');
    av.innerHTML = ic(iconId);
    cell.insertBefore(av, cell.firstChild);
    cell.classList.add('lx-has-av');
  }
  // memindahkan seluruh isi sel ke satu elemen pembungkus, lalu menaruh ikon di depannya
  function chip(cell, tag, cls, iconId) {
    if (!cell || cell.querySelector('.' + cls.split(' ')[0])) return null;
    var box = document.createElement(tag);
    box.className = cls;
    while (cell.firstChild) box.appendChild(cell.firstChild);
    box.insertAdjacentHTML('afterbegin', ic(iconId));
    cell.appendChild(box);
    return box;
  }
  function idFrom(tr, re) { var m = re.exec(tr.innerHTML); return m ? m[1] : null; }
  function rp(n) { return typeof rupiah === 'function' ? rupiah(n) : 'Rp' + Number(n || 0).toLocaleString('id-ID'); }

  // Tombol aksi jadi ikon (label tetap ada untuk pembaca layar & layar HP/tablet)
  function iconify(cell) {
    if (!cell) return;
    [].forEach.call(cell.querySelectorAll('button'), function (btn) {
      if (btn.classList.contains('lx-ibtn')) return;
      var label = (btn.textContent || '').replace(/\s+/g, ' ').trim(), hit = null;
      for (var i = 0; i < ACTIONS.length; i++) if (ACTIONS[i].re.test(label)) { hit = ACTIONS[i]; break; }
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

  /* ---------- Tabel Produk ---------- */
  function findProduct(id) {
    if (id == null || typeof products === 'undefined' || !products) return null;
    for (var i = 0; i < products.length; i++) if (String(products[i].id) === String(id)) return products[i];
    return null;
  }
  function enhanceProducts() {
    var body = byId('prodTable');
    if (!body) return;
    ensureSprite();
    [].forEach.call(body.rows, function (tr) {
      var td = tr.cells;
      if (td.length < 6) return;   // baris "belum ada produk"

      var b = td[0].querySelector('b');
      addAvatar(td[0], kindOf(b ? b.textContent : ''), 'lx-av-prod');

      chip(td[1], 'span', 'lx-chip lx-chip-pkg', 'i-box');
      chip(td[2], 'span', 'lx-chip lx-chip-dur', 'i-clock');
      chip(td[3], 'span', 'lx-money lx-money-cost', 'i-coin');
      if (chip(td[4], 'span', 'lx-money lx-money-price', 'i-tag')) {
        var p = findProduct(idFrom(tr, /editProduct\((\d+)\)/));
        if (p) {
          var diff = (+p.price || 0) - (+p.cost || 0), pct = +p.price > 0 ? Math.round(diff / +p.price * 100) : null;
          var sub = document.createElement('div'), pill = document.createElement('span');
          sub.className = 'lx-sub';
          pill.className = 'lx-profit lx-profit-sm' + (diff < 0 ? ' lx-neg' : '');
          pill.title = 'Untung per penjualan';
          pill.insertAdjacentHTML('afterbegin', ic('i-boba'));
          pill.appendChild(document.createTextNode(rp(diff) + (pct === null ? '' : ' · ' + pct + '%')));
          sub.appendChild(pill);
          td[4].appendChild(sub);
        }
      }
      iconify(td[5]);
    });
  }

  /* ---------- Tabel Expired ---------- */
  function findTx(id) {
    if (id == null || typeof allTxs === 'undefined' || !allTxs) return null;
    for (var i = 0; i < allTxs.length; i++) if (String(allTxs[i].id) === String(id)) return allTxs[i];
    return null;
  }
  function enhanceExpired() {
    var body = byId('expTable');
    if (!body) return;
    ensureSprite();
    [].forEach.call(body.rows, function (tr) {
      var td = tr.cells;
      if (td.length < 7) return;   // baris "belum ada data langganan"

      var t = findTx(idFrom(tr, /renewTx\((\d+)\)/));
      var nm = td[0].querySelector('b');

      // avatar hewan tetap per pelanggan (kunci sama dengan tablecute.js: nomor WA, cadangan nama)
      var key = digits(t && t.customer_wa) || String(nm ? nm.textContent : '').trim().toLowerCase();
      if (key) addAvatar(td[0], avatarFor(key));

      // "Ingatkan WA" & "Perpanjang" dikelompokkan di bawah nama sebagai pil
      if (!td[0].querySelector('.lx-rowact')) {
        var row = document.createElement('div');
        row.className = 'lx-rowact';
        [].slice.call(td[0].children).forEach(function (el) {
          if (el === nm || el.classList.contains('lx-av')) return;
          if (el.tagName === 'BR') { el.remove(); return; }
          el.removeAttribute('style');   // gaya inline lama dari app.js
          el.classList.add(el.tagName === 'A' ? 'lx-wa-pill' : 'lx-renew-btn');
          row.appendChild(el);
        });
        if (row.children.length) td[0].appendChild(row);
      }

      // sisa durasi: pil + bar masa aktif (hijau → kuning → merah)
      var cell = td[5];
      if (!cell.querySelector('.lx-count')) {
        var d = (t && typeof daysUntilExpiry === 'function') ? daysUntilExpiry(t.expire_date) : NaN;
        var tone = (!isFinite(d) || d < 0) ? 'is-late' : d <= 3 ? 'is-soon' : 'is-ok';
        var text = cell.textContent.trim();
        cell.textContent = '';
        var pill = document.createElement('span');
        pill.className = 'lx-count ' + tone;
        pill.insertAdjacentHTML('afterbegin', ic('i-hourglass'));
        pill.appendChild(document.createTextNode(text));
        cell.appendChild(pill);

        if (t && typeof calendarDaysBetween === 'function' && typeof today === 'function') {
          var total = calendarDaysBetween(t.start_date, t.expire_date), used = calendarDaysBetween(t.start_date, today());
          if (isFinite(total) && total > 0 && isFinite(used)) {
            var pct = Math.max(0, Math.min(100, Math.round(used / total * 100)));
            var meter = document.createElement('span'), fill = document.createElement('i');
            meter.className = 'lx-meter ' + tone;
            meter.setAttribute('role', 'img'); meter.setAttribute('aria-label', 'Masa aktif terpakai ' + pct + ' persen');
            fill.style.width = pct + '%';
            meter.appendChild(fill); cell.appendChild(meter);
          }
        }
      }

      // badge status berikon: Aktif = matahari, Segera = lonceng, Expired = hantu (sama seperti tabel transaksi)
      var bd = td[6].querySelector('.badge');
      if (bd && !bd.classList.contains('lx-has-ic')) {
        var id = bd.classList.contains('bactive') ? 'i-sun' : bd.classList.contains('bsoon') ? 'i-bell' : bd.classList.contains('bexpired') ? 'i-ghost' : '';
        if (id) { bd.insertAdjacentHTML('afterbegin', ic(id)); bd.classList.add('lx-has-ic'); }
      }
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
  wrap('renderProducts', enhanceProducts);
  wrap('renderExpired', enhanceExpired);
})();
