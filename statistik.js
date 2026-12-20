/* LiXi statistik — halaman Statistik baru (ringkasan, rentang bulan, grafik). Tidak mengubah app.js.
 * Pasang SETELAH trend12.js dan tablecute3.js:
 *   <script defer src="statistik.js?v=1"></script>
 *
 * - Menambah tombol "Statistik" di navigasi dan <section id="statistik"> setelah Laporan.
 * - Angka per bulan: tabel ringkasan bulanan (lixi_monthly_summary / lixi_monthly_product_summary) bila tersedia,
 *   digabung dengan transaksi yang masih ada. Dipakai yang lebih lengkap, jadi aman setelah Sapu Bersih.
 *   Bila tabel ringkasan belum ada, halaman tetap jalan dari transaksi yang tersisa. Hanya membaca (select).
 * - Grafik digambar sebagai SVG sendiri (tanpa Chart.js), warna mengikuti tema.
 * Memakai global milik app: db, allTxs, status, today, rupiah, hideMoney, esc, page, localDateString. */
(function () {
  'use strict';

  var MAXM = 12, KEY = 'lixiStatRange', TTL = 60000;
  var cache = null, pending = false, range = null;

  function byId(id) { return document.getElementById(id); }
  function num(v) { return Number(v) || 0; }
  function ic(id, cls) { return '<svg class="ic' + (cls ? ' ' + cls : '') + '" aria-hidden="true" focusable="false"><use href="#' + id + '"/></svg>'; }
  function fmtRp(n) { return typeof rupiah === 'function' ? rupiah(n) : 'Rp' + Number(n || 0).toLocaleString('id-ID'); }
  function masked() { return typeof hideMoney !== 'undefined' && hideMoney; }
  function compact(n) {
    if (masked()) return 'Rp•••';
    var a = Math.abs(n), s = n < 0 ? '-' : '';
    if (a >= 1e9) return s + 'Rp' + (a / 1e9).toFixed(1).replace('.', ',').replace(',0', '') + 'M';
    if (a >= 1e6) return s + 'Rp' + (a / 1e6).toFixed(1).replace('.', ',').replace(',0', '') + 'jt';
    if (a >= 1e3) return s + 'Rp' + Math.round(a / 1e3) + 'rb';
    return s + 'Rp' + Math.round(a);
  }

  /* ---------- Ikon navigasi (gaya LiXi: stiker pastel, garis #9a7384, wajah kecil) ---------- */
  var SPRITE = '<symbol id="i-stat" viewBox="0 0 32 32"><g stroke="#9a7384" stroke-width="1.3" stroke-linejoin="round" stroke-linecap="round">' +
    '<rect x="3.5" y="3.5" width="25" height="25" rx="7.5" fill="#e4d6ff"/>' +
    '<rect x="8" y="17.5" width="4.4" height="7.5" rx="2.2" fill="#ffc3d5"/><rect x="13.8" y="12.5" width="4.4" height="12.5" rx="2.2" fill="#fff0a8"/><rect x="19.6" y="8" width="4.4" height="17" rx="2.2" fill="#c9efe6"/>' +
    '<g stroke="none"><circle cx="9" cy="9.3" r="1.1" fill="#6b4a5a"/><circle cx="13" cy="9.3" r="1.1" fill="#6b4a5a"/></g><path d="M9.8 11.3q1.2 1.2 2.4 0" fill="none"/></g></symbol>';

  /* ---------- Bulan & rentang ---------- */
  function shift(key, d) { return typeof shiftMonth === 'function' ? shiftMonth(key, d) : key; }
  function mShort(k) { var p = k.split('-'); return new Date(+p[0], +p[1] - 1, 1).toLocaleDateString('id-ID', { month: 'short' }); }
  function mLong(k) { var p = k.split('-'); return new Date(+p[0], +p[1] - 1, 1).toLocaleDateString('id-ID', { month: 'long', year: 'numeric' }); }
  function curKey() { return String(today()).slice(0, 7); }
  function monthsBetween(a, b) { var out = [], k = a, guard = 0; while (k <= b && guard++ < 60) { out.push(k); k = shift(k, 1); } return out; }
  function loadRange() {
    var r = null;
    try { r = JSON.parse(localStorage.getItem(KEY)); } catch (e) { /* abaikan */ }
    var ok = /^\d{4}-\d{2}$/;
    if (r && ok.test(r.from) && ok.test(r.to)) return { from: r.from, to: r.to };
    return { from: shift(curKey(), -5), to: curKey() };
  }
  function normalize() {
    var note = '';
    if (range.from > range.to) { var t = range.from; range.from = range.to; range.to = t; }
    if (monthsBetween(range.from, range.to).length > MAXM) { range.from = shift(range.to, -(MAXM - 1)); note = 'Rentang dibatasi maksimal ' + MAXM + ' bulan.'; }
    try { localStorage.setItem(KEY, JSON.stringify(range)); } catch (e) { /* abaikan */ }
    var el = byId('stNote'); if (el) el.textContent = note;
  }

  /* ---------- Data ---------- */
  function txMonthStats() {
    var m = {};
    (typeof allTxs !== 'undefined' && allTxs ? allTxs : []).forEach(function (t) {
      var k = String(t.transaction_date || '').slice(0, 7);
      if (!/^\d{4}-\d{2}$/.test(k)) return;
      var o = m[k] || (m[k] = { omzet: 0, cost: 0, count: 0 });
      o.omzet += num(t.price); o.cost += num(t.cost); o.count++;
    });
    return m;
  }
  // transaksi yang masih ada, digabung ringkasan bulanan (dipakai yang jumlah transaksinya lebih banyak)
  function merged() {
    var out = txMonthStats(), s = (cache && cache.summary) || {};
    Object.keys(s).forEach(function (k) { if (!out[k] || s[k].count > out[k].count) out[k] = s[k]; });
    return out;
  }
  async function fetchAll(table, cols, orders, fromKey) {
    var rows = [], off = 0;
    while (true) {
      var q = db.from(table).select(cols);
      if (fromKey) q = q.gte('month', fromKey);
      orders.forEach(function (c) { q = q.order(c, { ascending: true }); });
      var res = await q.range(off, off + 999);
      if (res.error) throw res.error;
      var b = res.data || [];
      if (!b.length) break;
      rows.push.apply(rows, b); off += b.length;
    }
    return rows;
  }
  function needsFetch() {
    if (typeof db === 'undefined' || !db || pending) return false;
    return !(cache && cache.from <= range.from && Date.now() - cache.at < TTL);
  }
  async function fetchData(fromArg) {
    pending = true;
    var from = fromArg || range.from, summary = {}, products = [];
    try {
      (await fetchAll('lixi_monthly_summary', 'month,tx_count,omzet,cost', ['month'])).forEach(function (r) {
        summary[r.month] = { omzet: num(r.omzet), cost: num(r.cost), count: num(r.tx_count) };
      });
      products = await fetchAll('lixi_monthly_product_summary', 'month,product_name,tx_count,omzet,cost', ['month', 'product_name'], from);
    } catch (e) {
      summary = {}; products = [];
      console.warn('Ringkasan bulanan belum tersedia, Statistik memakai transaksi yang ada:', e && e.message ? e.message : e);
    }
    cache = { from: from, at: Date.now(), summary: summary, products: products };
    pending = false;
  }
  function topApps(keys) {
    var acc = {}, ps = (cache && cache.products) || [], txs = (typeof allTxs !== 'undefined' && allTxs) || [];
    keys.forEach(function (k) {
      var rows = ps.filter(function (p) { return p.month === k && num(p.tx_count) > 0; });
      var c = rows.reduce(function (a, p) { return a + num(p.tx_count); }, 0);
      var own = txs.filter(function (t) { return String(t.transaction_date || '').slice(0, 7) === k; });
      if (rows.length && c >= own.length) rows.forEach(function (p) { var n = String(p.product_name || 'Produk').trim(); acc[n] = (acc[n] || 0) + num(p.tx_count); });
      else own.forEach(function (t) { var n = String(t.product_name || 'Produk').trim(); acc[n] = (acc[n] || 0) + 1; });
    });
    return Object.keys(acc).map(function (n) { return { n: n, c: acc[n] }; }).sort(function (a, b) { return b.c - a.c; }).slice(0, 5);
  }

  /* ---------- Grafik SVG ---------- */
  function niceMax(v) {
    if (v <= 0) return 1;
    var p = Math.pow(10, Math.floor(Math.log10(v))), f = v / p;
    return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * p;
  }
  function topRound(x, y, w, h, r) {
    r = Math.min(r, w / 2, h);
    return 'M' + x + ' ' + (y + h) + 'V' + (y + r) + 'Q' + x + ' ' + y + ' ' + (x + r) + ' ' + y + 'H' + (x + w - r) + 'Q' + (x + w) + ' ' + y + ' ' + (x + w) + ' ' + (y + r) + 'V' + (y + h) + 'Z';
  }
  function svgOpen(w, h, label) { return '<svg class="st-svg" viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="' + esc(label) + '"><title>' + esc(label) + '</title>'; }

  // batang berkelompok. series: [{key,cls}], opts: {fmt, pills(row), labels}
  function bars(rows, series, opts) {
    var W = 340, n = rows.length, base = 150, ph = 124, pills = !!opts.pills && n <= 7, H = pills ? 204 : 176;
    var max = 0; rows.forEach(function (r) { series.forEach(function (s) { max = Math.max(max, r[s.key]); }); });
    var top = niceMax(max), gw = (W - 12) / n, bw = Math.max(6, Math.min(22, gw * 0.7 / series.length)), g = '';
    var out = svgOpen(W, H, opts.label);
    [[0, base], [0.5, base - ph / 2], [1, base - ph]].forEach(function (l, i) {
      out += '<line class="st-grid" x1="6" x2="' + (W - 6) + '" y1="' + l[1] + '" y2="' + l[1] + '"/>';
      if (i && opts.axis) out += '<text class="st-axis" x="6" y="' + (l[1] - 4) + '">' + opts.axis(top * l[0]) + '</text>';
    });
    rows.forEach(function (r, i) {
      var cx = 6 + gw * (i + 0.5), total = series.length * bw + (series.length - 1) * 3;
      series.forEach(function (s, j) {
        var v = r[s.key], h = v > 0 ? Math.max(3, v / top * ph) : 0;
        if (!h) return;
        var x = cx - total / 2 + j * (bw + 3);
        out += '<path class="' + s.cls + '" d="' + topRound(+x.toFixed(1), +(base - h).toFixed(1), bw, +h.toFixed(1), 6) + '"/>';
        if (opts.values) out += '<text class="st-val" x="' + (x + bw / 2).toFixed(1) + '" y="' + (base - h - 5).toFixed(1) + '" text-anchor="middle">' + v + '</text>';
      });
      out += '<text class="st-mon" x="' + cx.toFixed(1) + '" y="' + (base + 17) + '" text-anchor="middle">' + mShort(r.k) + '</text>';
      if (pills) out += '<rect class="st-pill" x="' + (cx - 23).toFixed(1) + '" y="' + (base + 26) + '" width="46" height="18" rx="9"/><text class="st-pilltx" x="' + cx.toFixed(1) + '" y="' + (base + 38.5) + '" text-anchor="middle">' + compact(r.profit) + '</text>';
    });
    return out + '</svg>';
  }
  function ring(pct, label) {
    var r = 48, c = 2 * Math.PI * r;
    return '<svg class="st-ringsvg" viewBox="0 0 120 120" role="img" aria-label="' + esc(label) + '"><title>' + esc(label) + '</title>' +
      '<circle class="st-rtrack" cx="60" cy="60" r="' + r + '"/><circle class="st-rfill" cx="60" cy="60" r="' + r + '" stroke-dasharray="' + (c * pct / 100).toFixed(1) + ' ' + c.toFixed(1) + '" transform="rotate(-90 60 60)"/></svg>';
  }
  function donut(parts, total, label) {
    var r = 36, c = 2 * Math.PI * r, off = 0, out = '<svg class="st-donut" viewBox="0 0 100 100" role="img" aria-label="' + esc(label) + '"><title>' + esc(label) + '</title><circle class="st-rtrack" cx="50" cy="50" r="' + r + '" stroke-width="20"/>';
    parts.forEach(function (p) {
      if (!p.v || !total) return;
      var len = c * p.v / total;
      out += '<circle cx="50" cy="50" r="' + r + '" fill="none" stroke-width="20" stroke="' + p.col + '" stroke-dasharray="' + len.toFixed(1) + ' ' + (c - len).toFixed(1) + '" stroke-dashoffset="' + (-off).toFixed(1) + '" transform="rotate(-90 50 50)"/>';
      off += len;
    });
    return out + '<text class="st-donutnum" x="50" y="56" text-anchor="middle">' + total + '</text></svg>';
  }

  /* ---------- Isi halaman ---------- */
  function panel(title, sub, body, cls) {
    return '<div class="panel st-card ' + (cls || '') + '"><h2 class="st-title">' + title + '</h2>' + (sub ? '<div class="st-sub">' + sub + '</div>' : '') + body + '</div>';
  }
  function empty() { return '<div class="st-empty">' + ic('i-ghost') + '<span>Belum ada data di rentang ini.</span></div>'; }

  function draw() {
    var top = byId('stTop'), ch = byId('stCharts'); if (!top || !ch) return;
    normalize();
    if (typeof renderLixiInsight === 'function') { try { renderLixiInsight(); } catch (e) { /* abaikan */ } }
    var from = byId('stFrom'), to = byId('stTo');
    if (from) from.value = range.from; if (to) to.value = range.to;

    var M = merged(), keys = monthsBetween(range.from, range.to), sub = mLong(keys[0]) + ' – ' + mLong(keys[keys.length - 1]);
    var rows = keys.map(function (k) { var s = M[k] || { omzet: 0, cost: 0, count: 0 }; return { k: k, omzet: s.omzet, cost: s.cost, profit: s.omzet - s.cost, count: s.count }; });
    var hasData = rows.some(function (r) { return r.omzet > 0 || r.count > 0; });

    var list = (typeof allTxs !== 'undefined' && allTxs) || [], c = { Aktif: 0, Segera: 0, Expired: 0 };
    list.forEach(function (t) { c[status(t)]++; });
    var total = list.length, run = c.Aktif + c.Segera, pct = total ? Math.round(run / total * 100) : 0;
    var td = today(), pToday = 0; list.forEach(function (t) { if (String(t.transaction_date || '').slice(0, 10) === td) pToday += num(t.price) - num(t.cost); });
    var cm = M[curKey()], pMonth = cm ? cm.omzet - cm.cost : 0, pAll = 0;
    Object.keys(M).forEach(function (k) { pAll += M[k].omzet - M[k].cost; });
    function w(v) { return pAll > 0 ? Math.max(3, Math.min(100, Math.round(v / pAll * 100))) : 3; }

    top.innerHTML =
      '<div class="st-top">' +
      '<div class="panel st-card st-sum"><h2 class="st-title">' + ic('i-sparkle') + ' Ringkasan</h2>' +
        '<div class="st-sumrow"><div class="st-stats">' +
          '<div class="st-stat is-green"><div class="st-lbl">' + ic('i-sun') + ' Order aktif</div><div class="st-num">' + c.Aktif + ' <small>order</small></div></div>' +
          '<div class="st-stat is-yellow"><div class="st-lbl">' + ic('i-bell') + ' Segera berakhir</div><div class="st-num">' + c.Segera + ' <small>akun</small></div><div class="st-note">≤ 3 hari</div></div>' +
        '</div><div class="st-ring">' + ring(pct, 'Order berjalan ' + pct + ' persen') + '<div class="st-ringtx"><b>' + total + '</b><span>total order</span></div></div></div>' +
        '<hr class="st-hr"><h3 class="st-title st-h3">' + ic('i-boba') + ' Keuntungan</h3>' +
        '<div class="st-profits">' +
          [['Hari ini', pToday], ['Bulan ini', pMonth], ['Semua', pAll]].map(function (p) {
            return '<div class="st-pf"><b>' + p[0] + '</b><span class="st-bar"><i style="width:' + w(p[1]) + '%"></i></span><strong>' + fmtRp(p[1]) + '</strong></div>';
          }).join('') +
        '</div></div>' +
      '<div class="panel st-card st-run"><div class="st-runrow"><div><div class="st-lbl">Order berjalan</div><div class="st-big">' + run + ' / ' + total + '</div><div class="st-note">aktif + segera berakhir</div></div>' +
        '<div class="st-ring st-ring-sm">' + ring(pct, 'Order berjalan ' + pct + ' persen') + '<div class="st-ringtx"><b>' + pct + '%</b></div></div></div></div></div>';

    var legend = '<div class="st-legend"><span><i class="d-a"></i>Modal</span><span><i class="d-b"></i>Penjualan</span><span><i class="d-c"></i>Untung</span></div>';
    var apps = topApps(keys), maxApp = apps.length ? apps[0].c : 1;
    var parts = [{ v: c.Aktif, col: 'var(--green)', n: 'Aktif' }, { v: c.Segera, col: '#f1d24d', n: 'Segera' }, { v: c.Expired, col: 'var(--p)', n: 'Expired' }];

    ch.innerHTML = '<div class="st-charts">' +
      panel('Modal vs penjualan', sub, hasData ? bars(rows, [{ key: 'cost', cls: 'st-b-a' }, { key: 'omzet', cls: 'st-b-b' }], { label: 'Grafik modal dan penjualan per bulan', pills: true, axis: compact }) + legend : empty()) +
      panel('Jumlah order per bulan', sub, hasData ? bars(rows, [{ key: 'count', cls: 'st-b-b' }], { label: 'Grafik jumlah order per bulan', values: true }) : empty()) +
      panel('Status order', 'Semua order yang tersimpan', total ?
        '<div class="st-donutrow">' + donut(parts, total, 'Status order') + '<ul class="st-dlist">' + parts.map(function (p) { return '<li><i style="background:' + p.col + '"></i>' + p.n + '<b>' + p.v + '</b></li>'; }).join('') + '</ul></div>' : empty()) +
      panel('Aplikasi terlaris', sub, apps.length ? '<div class="st-apps">' + apps.map(function (a) {
        return '<div class="st-app"><div><b>' + esc(a.n) + '</b><span>' + a.c + 'x</span></div><span class="st-bar"><i style="width:' + Math.max(4, Math.round(a.c / maxApp * 100)) + '%"></i></span></div>';
      }).join('') + '</div>' : empty()) +
      '</div>';
  }

  function render() {
    if (!byId('statistik')) return;
    draw();
    setTimeout(function () {   // grafik tren (Chart.js) hanya mau digambar saat halamannya terlihat
      var sec = byId('statistik');
      if (sec && sec.classList.contains('show') && typeof renderTrendChart === 'function') { try { renderTrendChart(); } catch (e) { /* abaikan */ } }
    }, 0);
    if (needsFetch()) fetchData().then(function () { if (byId('statistik') && byId('statistik').classList.contains('show')) draw(); });
  }

  /* ---------- Pasang halaman & navigasi ---------- */
  function build() {
    if (byId('statistik')) return;
    var lap = byId('laporan'), nav = document.querySelector('.nav'), btnLap = nav && nav.querySelector('[data-page="laporan"]');
    if (!lap || !nav || !btnLap || !document.body) return;
    range = loadRange();

    var sp = document.createElement('div');
    sp.innerHTML = '<svg id="lxStatSprite" width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false">' + SPRITE + '</svg>';
    document.body.appendChild(sp.firstChild);

    var sec = document.createElement('section');
    sec.id = 'statistik'; sec.className = 'page st-page';
    var opts = '', k = curKey();
    for (var i = 0; i < 36; i++) { opts = '<option value="' + k + '">' + mLong(k) + '</option>' + opts; k = shift(k, -1); }
    sec.innerHTML = '<div class="top"><div><h1>Statistik ' + ic('i-stat') + '</h1><div class="muted">Tren lintas bulan, kondisi order, dan aplikasi terlaris. Rincian keuangan satu bulan ada di Laporan.</div></div></div>' +
      '<div id="stTop"></div>' +
      '<div class="panel st-card st-range"><h2 class="st-title">Rentang bulan</h2>' +
        '<div class="st-rrow"><label for="stFrom">Dari</label><select id="stFrom">' + opts + '</select></div>' +
        '<div class="st-rrow"><label for="stTo">Sampai</label><select id="stTo">' + opts + '</select></div>' +
        '<div class="st-note" id="stNote" aria-live="polite"></div></div>' +
      '<div id="stCharts"></div>';
    lap.parentNode.insertBefore(sec, lap.nextSibling);
    // Tren 12 bulan dipindah dari Laporan ke Statistik (Laporan khusus rincian satu bulan)
    var tp = document.querySelector('#laporan .trend-panel');
    if (tp) sec.insertBefore(tp, sec.querySelector('.st-range'));
    // Insight LiXi dipindah dari Dashboard ke Statistik (elemennya tetap diisi lewat id oleh app.js)
    var ins = byId('lixiInsightPanel');
    if (ins) sec.insertBefore(ins, byId('stCharts'));
    ['stFrom', 'stTo'].forEach(function (id) {
      byId(id).addEventListener('change', function () { range = { from: byId('stFrom').value, to: byId('stTo').value }; render(); });
    });

    var b = document.createElement('button');
    b.setAttribute('data-page', 'statistik');
    b.innerHTML = ic('i-stat') + ' <span>Statistik</span>';
    b.onclick = function () { page('statistik'); };
    btnLap.parentNode.insertBefore(b, btnLap.nextSibling);
  }

  /* ---------- Laporan: khusus rincian keuangan satu bulan ---------- */
  function tuneReport() {
    var top = document.querySelector('#laporan .top');
    if (!top) return;
    var h = top.querySelector('h1');
    if (h && h.firstChild && h.firstChild.nodeType === 3) h.firstChild.nodeValue = 'Laporan Bulanan ';
    var m = top.querySelector('.muted');
    if (m) m.textContent = 'Rincian keuangan ' + mLong(monthKeyFromInput()) + '. Untuk tren antar bulan, buka Statistik.';
    if (!top.querySelector('.lx-rep-actions')) {
      var exp = top.querySelector('button'), box = document.createElement('div');
      box.className = 'lx-rep-actions';
      var go = document.createElement('button');
      go.type = 'button'; go.className = 'btn light'; go.innerHTML = ic('i-stat') + ' Lihat tren';
      go.onclick = function () { page('statistik'); };
      if (exp) { exp.parentNode.insertBefore(box, exp); box.appendChild(go); box.appendChild(exp); }
    }
  }

  function wrap(name, fn) {
    var orig = window[name];
    if (typeof orig !== 'function') return;
    window[name] = function (id) {
      var r = fn(orig, this, arguments, id);
      return r;
    };
  }
  wrap('renderPageContent', function (orig, self, args, id) {
    if (id === 'statistik') { render(); return; }
    return orig.apply(self, args);
  });
  wrap('renderReport', function (orig, self, args) {
    var r = orig.apply(self, args);
    try { tuneReport(); } catch (e) { console.warn('Judul Laporan gagal disesuaikan:', e); }
    return r;
  });
  // data transaksi berubah: ringkasan harus diambil ulang
  wrap('loadCustomerProfiles', function (orig, self, args) {
    var r = orig.apply(self, args);
    Promise.resolve(r).then(function () { cache = null; var s = byId('statistik'); if (s && s.classList.contains('show')) render(); });
    return r;
  });

  // dipakai Dashboard (dashboard2.js): angka bulanan yang sudah digabung dengan ringkasan
  window.lxStat = {
    months: merged,
    ensure: function (from) {
      if (typeof db === 'undefined' || !db || pending) return Promise.resolve(false);
      if (cache && cache.from <= from && Date.now() - cache.at < TTL) return Promise.resolve(false);
      return fetchData(from).then(function () { return true; });
    }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build, { once: true });
  else build();
})();
