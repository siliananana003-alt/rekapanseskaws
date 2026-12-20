/* LiXi dashboard2 — tampilan awal Dashboard: deretan tanggal minggu ini, kartu "Rekapanku" bermaskot,
 * dan 4 kartu ringkasan (total order, order aktif, segera berakhir, untung bulan ini).
 * Kartu, target omzet, grafik, dan tabel Dashboard yang lama tetap ada di bawahnya. Tidak mengubah app.js.
 * Pasang SETELAH statistik.js:  <script defer src="dashboard2.js?v=1"></script>
 * Hanya membaca data. Angka bulanan memakai window.lxStat (statistik.js) bila ada, cadangan: transaksi yang tersisa.
 * Memakai global milik app: allTxs, status, daysUntilExpiry, monthKeyFromInput, shiftMonth, localDateString, rupiah,
 * openTx, page, toast, esc, lxIc. */
(function () {
  'use strict';

  var DAYS = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
  var bound = false;

  function byId(id) { return document.getElementById(id); }
  function num(v) { return Number(v) || 0; }
  function ic(id, cls) { return '<svg class="ic' + (cls ? ' ' + cls : '') + '" aria-hidden="true" focusable="false"><use href="#' + id + '"/></svg>'; }
  function rp(n) { return typeof rupiah === 'function' ? rupiah(n) : 'Rp' + Number(n || 0).toLocaleString('id-ID'); }
  function mShort(k) { var p = k.split('-'); return new Date(+p[0], +p[1] - 1, 1).toLocaleDateString('id-ID', { month: 'short' }); }
  function mLong(k) { var p = k.split('-'); return new Date(+p[0], +p[1] - 1, 1).toLocaleDateString('id-ID', { month: 'long', year: 'numeric' }); }

  function months() {
    if (window.lxStat && window.lxStat.months) return window.lxStat.months();
    var m = {};
    (allTxs || []).forEach(function (t) {
      var k = String(t.transaction_date || '').slice(0, 7);
      if (!/^\d{4}-\d{2}$/.test(k)) return;
      var o = m[k] || (m[k] = { omzet: 0, cost: 0, count: 0 });
      o.omzet += num(t.price); o.cost += num(t.cost); o.count++;
    });
    return m;
  }

  function weekStrip(list) {
    var now = new Date(), idx = (now.getDay() + 6) % 7, todayKey = localDateString(now), out = '';
    for (var i = 0; i < 7; i++) {
      var d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - idx + i), key = localDateString(d), cnt = 0, pr = 0;
      list.forEach(function (t) { if (String(t.transaction_date || '').slice(0, 10) === key) { cnt++; pr += num(t.price) - num(t.cost); } });
      out += '<button type="button" class="dx-day' + (key === todayKey ? ' is-today' : '') + (cnt ? ' has-tx' : '') + '" data-day="' + key + '" data-cnt="' + cnt + '" data-pr="' + pr + '" aria-label="' + DAYS[d.getDay()] + ' ' + d.getDate() + ', ' + cnt + ' transaksi">' +
        '<small>' + DAYS[d.getDay()] + '</small><strong>' + d.getDate() + '</strong></button>';
    }
    return '<div class="dx-week" role="group" aria-label="Minggu ini">' + out + '</div>';
  }
  function miniBars(rows) {
    var max = Math.max.apply(null, rows.map(function (r) { return r.count; }).concat([1]));
    return '<div class="dx-bars" role="img" aria-label="Jumlah order 6 bulan terakhir">' + rows.map(function (r, i) {
      return '<div class="dx-col"><i class="' + (i === rows.length - 1 ? 'is-last' : '') + '" style="height:' + (r.count ? Math.max(8, Math.round(r.count / max * 100)) : 4) + '%"></i><span>' + mShort(r.k) + '</span></div>';
    }).join('') + '</div>';
  }
  function spark(rows) {
    var W = 160, H = 56, vals = rows.map(function (r) { return r.profit; }), lo = Math.min(0, Math.min.apply(null, vals)), hi = Math.max(1, Math.max.apply(null, vals));
    var pts = rows.map(function (r, i) { return [rows.length === 1 ? W / 2 : 6 + (W - 12) * i / (rows.length - 1), H - 8 - (r.profit - lo) / (hi - lo) * (H - 18)]; });
    var d = pts.map(function (p, i) { return (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1); }).join(''), last = pts[pts.length - 1];
    return '<svg class="dx-spark" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Untung 6 bulan terakhir"><path class="a" d="' + d + 'L' + last[0].toFixed(1) + ' ' + H + 'L' + pts[0][0].toFixed(1) + ' ' + H + 'Z"/><path class="l" d="' + d + '"/><circle cx="' + last[0].toFixed(1) + '" cy="' + last[1].toFixed(1) + '" r="4"/></svg>';
  }

  function render() {
    var sec = byId('dashboard');
    if (!sec || typeof allTxs === 'undefined') return;
    var host = byId('dashRekap');
    if (!host) {
      host = document.createElement('div'); host.id = 'dashRekap'; host.className = 'dx';
      sec.insertBefore(host, sec.firstChild);
    }
    var list = allTxs || [], M = months(), cur = monthKeyFromInput(), keys = [];
    for (var i = 5; i >= 0; i--) keys.push(shiftMonth(cur, -i));
    var rows = keys.map(function (k) { var s = M[k] || { omzet: 0, cost: 0, count: 0 }; return { k: k, count: s.count, profit: s.omzet - s.cost }; });
    var total = 0; Object.keys(M).forEach(function (k) { total += M[k].count; });
    var c = { Aktif: 0, Segera: 0, Expired: 0 }; list.forEach(function (t) { c[status(t)]++; });
    var n = list.length, pct = n ? Math.round((c.Aktif + c.Segera) / n * 100) : 0;
    var soon = list.filter(function (t) { return status(t) === 'Segera'; }).sort(function (a, b) { return String(a.expire_date).localeCompare(String(b.expire_date)); });
    var seg = function (v) { return n ? (v / n * 100).toFixed(1) : 0; };
    var dateTxt = new Date().toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

    host.innerHTML = weekStrip(list) +
      '<div class="panel dx-hero"><div class="dx-herotx"><h2>Rekapanku</h2><div class="dx-date">' + esc(dateTxt) + '</div>' +
        '<div class="dx-chips"><button type="button" class="dx-chip is-warn" data-act="expired">Pengingat (' + soon.length + ')</button><button type="button" class="dx-chip is-main" data-act="new">Catat transaksi baru</button></div></div>' +
        ic('i-bunny', 'dx-mascot') + '</div>' +
      '<div class="dx-cards">' +
        '<div class="panel dx-card"><div class="dx-lbl">Total order</div><div class="dx-big">' + total + '</div>' + miniBars(rows) + '</div>' +
        '<div class="panel dx-card"><div class="dx-lbl">Order aktif</div><div class="dx-big">' + c.Aktif + '</div>' +
          '<div class="dx-stack" role="img" aria-label="Aktif ' + c.Aktif + ', segera ' + c.Segera + ', expired ' + c.Expired + '"><i class="s-a" style="width:' + seg(c.Aktif) + '%"></i><i class="s-b" style="width:' + seg(c.Segera) + '%"></i><i class="s-c" style="width:' + seg(c.Expired) + '%"></i></div>' +
          '<div class="dx-leg"><span><i class="s-a"></i>' + c.Aktif + '</span><span><i class="s-b"></i>' + c.Segera + '</span><span><i class="s-c"></i>' + c.Expired + '</span><b>' + pct + '% aktif</b></div></div>' +
        '<div class="panel dx-card"><div class="dx-lbl">Segera berakhir (≤3 hari)</div><div class="dx-big">' + soon.length + '</div>' +
          (soon.length ? '<div class="dx-soon">' + soon.slice(0, 3).map(function (t) {
            var d = daysUntilExpiry(t.expire_date); return '<button type="button" data-act="expired"><b>' + esc(t.customer_name || 'Pelanggan') + '</b><span>' + (d <= 0 ? 'hari ini' : d + ' hari') + '</span></button>';
          }).join('') + '</div>' : '<div class="dx-ok">' + ic('i-sun') + '<span>Semua aman</span></div>') + '</div>' +
        '<div class="panel dx-card"><div class="dx-lbl">Untung ' + esc(mLong(cur)) + '</div><div class="dx-big dx-money">' + rp(rows[rows.length - 1].profit) + '</div>' + spark(rows) + '</div>' +
      '</div>';

    if (!bound) {
      bound = true;
      host.addEventListener('click', function (e) {
        var day = e.target.closest && e.target.closest('[data-day]'), act = e.target.closest && e.target.closest('[data-act]');
        if (day) {
          var cnt = +day.dataset.cnt, d = new Date(day.dataset.day + 'T00:00:00');
          toast(DAYS[d.getDay()] + ' ' + d.getDate() + ': ' + (cnt ? cnt + ' transaksi, untung ' + rp(+day.dataset.pr) : 'belum ada transaksi'));
        } else if (act) {
          if (act.dataset.act === 'new') { if (typeof openTx === 'function') openTx(); } else page('expired');
        }
      });
    }
    var from = keys[0];
    if (window.lxStat && window.lxStat.ensure) window.lxStat.ensure(from).then(function (fetched) { if (fetched) render(); });
  }

  var orig = window.renderDash;
  if (typeof orig === 'function') {
    window.renderDash = function () {
      var r = orig.apply(this, arguments);
      try { render(); } catch (e) { console.warn('Dashboard baru gagal digambar:', e); }
      return r;
    };
  }
})();
