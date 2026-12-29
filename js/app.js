/* Ayam Krispy web app — single page app, offline ready. */
(function () {
  'use strict';

  var R = window.AKRender;
  var PREFIX = 'ak.';

  /* ---------- small helpers ---------- */

  var ICON = {
    home: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z"/></svg>',
    grid: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M4 8h4V4H4v4zm6 12h4v-4h-4v4zm-6 0h4v-4H4v4zm0-6h4v-4H4v4zm6 0h4v-4h-4v4zm6-10v4h4V4h-4zm-6 4h4V4h-4v4zm6 6h4v-4h-4v4zm0 6h4v-4h-4v4z"/></svg>',
    megaphone: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M18 11v2h4v-2h-4zm-2 6.61c.96.71 2.21 1.65 3.2 2.39.4-.53.8-1.07 1.2-1.6-.99-.74-2.24-1.68-3.2-2.4-.4.54-.8 1.08-1.2 1.61zM20.4 5.6c-.4-.53-.8-1.07-1.2-1.6-.99.74-2.24 1.68-3.2 2.4.4.53.8 1.07 1.2 1.6.96-.72 2.21-1.65 3.2-2.4zM4 9c-1.1 0-2 .9-2 2v2c0 1.1.9 2 2 2h1v4h2v-4h1l5 3V6L8 9H4zm11.5 3c0-1.33-.58-2.53-1.5-3.35v6.69c.92-.81 1.5-2.01 1.5-3.34z"/></svg>',
    book: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M21 5c-1.11-.35-2.33-.5-3.5-.5-1.95 0-4.05.4-5.5 1.5-1.45-1.1-3.55-1.5-5.5-1.5S2.45 4.9 1 6v14.65c0 .25.25.5.5.5.1 0 .15-.05.25-.05C3.1 20.45 5.05 20 6.5 20c1.95 0 4.05.4 5.5 1.5 1.35-.85 3.8-1.5 5.5-1.5 1.65 0 3.35.3 4.75 1.05.1.05.15.05.25.05.25 0 .5-.25.5-.5V6c-.6-.45-1.25-.75-2-1zm0 13.5c-1.1-.35-2.3-.5-3.5-.5-1.7 0-4.15.65-5.5 1.5V8c1.35-.85 3.8-1.5 5.5-1.5 1.2 0 2.4.15 3.5.5v11.5z"/></svg>',
    play: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/></svg>',
    chevron: '<svg class="chev-icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M10 6L8.59 7.41 13.17 12l-4.58 4.59L10 18l6-6z"/></svg>',
    back: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z"/></svg>',
    menu: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M3 18h18v-2H3v2zm0-5h18v-2H3v2zm0-7v2h18V6H3z"/></svg>'
  };

  function esc(v) {
    return String(v == null ? '' : v)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function $(id) { return document.getElementById(id); }

  var store = {
    get: function (k, def) {
      try {
        var v = localStorage.getItem(PREFIX + k);
        return v === null ? def : JSON.parse(v);
      } catch (e) { return def; }
    },
    set: function (k, v) {
      try { localStorage.setItem(PREFIX + k, JSON.stringify(v)); return true; }
      catch (e) { return false; }
    },
    remove: function (k) {
      try { localStorage.removeItem(PREFIX + k); } catch (e) { /* ignore */ }
    },
    clearAll: function () {
      try {
        Object.keys(localStorage).forEach(function (k) {
          if (k.indexOf(PREFIX) === 0) localStorage.removeItem(k);
        });
      } catch (e) { /* ignore */ }
    }
  };

  function debounce(fn, ms) {
    var t = null;
    return function () {
      var args = arguments;
      clearTimeout(t);
      t = setTimeout(function () { fn.apply(null, args); }, ms);
    };
  }

  function toast(msg) {
    var t = $('toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { t.classList.remove('show'); }, 2400);
  }

  function fmtNum(v) {
    var n = Math.round(v);
    var sign = n < 0 ? '-' : '';
    return sign + String(Math.abs(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  }

  function formatRp(v) { return 'Rp' + fmtNum(v); }
  function formatPercent(v) { return v.toFixed(1).replace('.', ',') + '%'; }

  function toNum(str) {
    var n = parseFloat(String(str == null ? '' : str).replace(',', '.'));
    return isNaN(n) ? 0 : n;
  }

  function digitsOnly(input) {
    var v = input.value.replace(/[^\d]/g, '');
    if (v !== input.value) input.value = v;
  }

  /* ---------- modal ---------- */

  var modalRoot = $('modalRoot');

  function closeModal() {
    if (modalRoot._onClose) { modalRoot._onClose(); modalRoot._onClose = null; }
    modalRoot.innerHTML = '';
  }

  function openModal(html, onClose) {
    modalRoot.innerHTML = '<div class="modal-overlay" id="modalOverlay"><div class="modal" role="dialog" aria-modal="true">' + html + '</div></div>';
    modalRoot._onClose = onClose || null;
    $('modalOverlay').addEventListener('click', function (e) {
      if (e.target === $('modalOverlay')) closeModal();
    });
  }

  function confirmDialog(title, message, okLabel, onOk) {
    openModal(
      '<h3>' + esc(title) + '</h3>' +
      '<p>' + esc(message) + '</p>' +
      '<div class="modal-actions">' +
      '<button class="btn btn-outline" id="mCancel">Batal</button>' +
      '<button class="btn btn-primary" id="mOk">' + esc(okLabel) + '</button>' +
      '</div>'
    );
    $('mCancel').onclick = closeModal;
    $('mOk').onclick = function () { closeModal(); onOk(); };
  }

  function showPoster(canvas, name) {
    canvas.toBlob(function (blob) {
      if (!blob) { toast('Gambar gagal dibuat.'); return; }
      var url = URL.createObjectURL(blob);
      var file = null;
      try { file = new File([blob], name + '.png', { type: 'image/png' }); } catch (e) { file = null; }
      var canShare = !!(file && navigator.canShare && navigator.share && navigator.canShare({ files: [file] }));

      openModal(
        '<h3>Gambar siap</h3>' +
        '<div class="modal-poster"><img src="' + url + '" alt="Pratinjau gambar poster"></div>' +
        '<div class="modal-stack">' +
        '<button class="btn btn-primary" id="mDownload">Unduh gambar (PNG)</button>' +
        (canShare ? '<button class="btn btn-gold" id="mShare">Bagikan gambar</button>' : '') +
        '<button class="btn btn-outline" id="mClose">Tutup</button>' +
        '</div>',
        function () { URL.revokeObjectURL(url); }
      );

      $('mClose').onclick = closeModal;
      $('mDownload').onclick = function () {
        var a = document.createElement('a');
        a.href = url;
        a.download = name + '.png';
        document.body.appendChild(a);
        a.click();
        a.remove();
        toast('Gambar diunduh: ' + name + '.png');
      };
      if (canShare) {
        $('mShare').onclick = function () {
          navigator.share({ files: [file], title: 'Poster Ayam Krispy' }).catch(function (err) {
            if (err && err.name !== 'AbortError') toast('Gagal membagikan gambar.');
          });
        };
      }
    }, 'image/png');
  }

  /* ---------- photo picker ---------- */

  var photoInput = $('photoInput');
  var photoCb = null;

  photoInput.addEventListener('change', function () {
    var file = photoInput.files && photoInput.files[0];
    var cb = photoCb;
    photoCb = null;
    if (!file || !cb) return;
    var url = URL.createObjectURL(file);
    var img = new Image();
    img.onload = function () {
      try {
        var maxDim = 1280;
        var scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        var w = Math.max(1, Math.round(img.width * scale));
        var h = Math.max(1, Math.round(img.height * scale));
        var cv = document.createElement('canvas');
        cv.width = w;
        cv.height = h;
        var c = cv.getContext('2d');
        c.fillStyle = '#ffffff';
        c.fillRect(0, 0, w, h);
        c.drawImage(img, 0, 0, w, h);
        var data = cv.toDataURL('image/jpeg', 0.85);
        URL.revokeObjectURL(url);
        cb(data);
      } catch (e) {
        URL.revokeObjectURL(url);
        toast('Foto gagal disimpan.');
      }
    };
    img.onerror = function () {
      URL.revokeObjectURL(url);
      toast('Foto gagal disimpan.');
    };
    img.src = url;
  });

  function choosePhoto(cb) {
    photoCb = cb;
    photoInput.value = '';
    photoInput.click();
  }

  function loadPhoto(key) {
    var data = store.get(key, null);
    if (!data) return Promise.resolve(null);
    return R.loadImage(data).catch(function () { return null; });
  }

  /* ---------- assets ---------- */

  var assets = {};
  var assetsPromise = R.loadFonts().then(function () {
    return Promise.all([
      R.loadImage('assets/logo_emblem.jpg'),
      R.loadImage('assets/menu_ayam.webp'),
      R.loadImage('assets/menu_ricebowl.webp'),
      R.loadImage('assets/menu_family.webp'),
      R.loadImage('assets/cut_chicken.webp')
    ]);
  }).then(function (imgs) {
    assets.logo = imgs[0];
    assets.menuAyam = imgs[1];
    assets.ricebowl = imgs[2];
    assets.family = imgs[3];
    assets.cutChicken = imgs[4];
  }).catch(function (err) {
    console.warn('Asset load failed', err);
  });

  /* ---------- shell / router ---------- */

  var topbar = $('topbar');
  var view = $('view');
  var bottomnav = $('bottomnav');

  var NAV = [
    { route: 'beranda', label: 'Beranda', icon: 'home' },
    { route: 'alat', label: 'Alat', icon: 'grid' },
    { route: 'promosi', label: 'Promosi', icon: 'megaphone' },
    { route: 'tutorial', label: 'Tutorial', icon: 'play' },
    { route: 'panduan', label: 'Panduan', icon: 'book' }
  ];

  function setTopbar(title, showBack) {
    if (!title) {
      topbar.classList.add('hidden');
      topbar.innerHTML = '';
      return;
    }
    topbar.classList.remove('hidden');
    topbar.innerHTML =
      (showBack ? '<button class="top-back" id="topBack" aria-label="Kembali">' + ICON.back + '</button>' : '') +
      '<div class="top-title' + (showBack ? '' : ' no-back') + '">' + esc(title) + '</div>';
    if (showBack) {
      $('topBack').onclick = function () {
        if (history.length > 1) history.back();
        else location.hash = '#/alat';
      };
    }
  }

  function setNav(active) {
    if (!active) {
      bottomnav.classList.add('hidden');
      bottomnav.innerHTML = '';
      return;
    }
    bottomnav.classList.remove('hidden');
    bottomnav.innerHTML = NAV.map(function (n) {
      return '<a class="nav-item' + (n.route === active ? ' active' : '') + '" href="#/' + n.route + '">' +
        ICON[n.icon] + '<span>' + n.label + '</span></a>';
    }).join('');
  }

  function openMediaModal(title, src, kind) {
    var frame = kind === 'video'
      ? '<video controls playsinline preload="metadata" src="' + esc(src) + '" style="width:100%;max-height:60vh;border-radius:12px;background:#000;display:block"></video>'
      : '<iframe src="' + esc(src) + '" title="' + esc(title) + '" style="width:100%;height:60vh;border:0;border-radius:12px;background:#fff"></iframe>';
    openModal(
      '<h3>' + esc(title) + '</h3>' +
      frame +
      '<div class="modal-stack" style="margin-top:12px">' +
      '<button class="btn btn-primary" id="mCloseMedia">Tutup</button>' +
      '</div>'
    );
    $('mCloseMedia').onclick = closeModal;
  }

  var VIEWS = {};
  var TOOL_ROUTES = { kalkulator: 1, menu: 1, checklist: 1, sop: 1 };

  function parseRoute() {
    var h = (location.hash || '').replace(/^#\/?/, '');
    var p = h.split('/').filter(Boolean);
    if (!p.length) return { view: 'beranda', tool: false };
    if (p[0] === 'alat' && p[1]) {
      if (p[1] === 'promosi') return { view: 'promosi', tool: true };
      if (TOOL_ROUTES[p[1]]) return { view: p[1], tool: true };
      return { view: 'alat', tool: false };
    }
    if (p[0] === 'alat') return { view: 'alat', tool: false };
    if (VIEWS[p[0]]) return { view: p[0], tool: false };
    return { view: 'beranda', tool: false };
  }

  function route() {
    closeModal();
    var r = parseRoute();
    view.innerHTML = '';
    window.scrollTo(0, 0);
    VIEWS[r.view](r);
  }

  window.addEventListener('hashchange', route);

  /* =====================================================================
     BERANDA
     ===================================================================== */

  VIEWS.beranda = function () {
    setTopbar(null);
    setNav('beranda');
    var features = ['Kalkulator HPP', 'Template Menu', 'Template Promosi', 'Checklist Usaha', 'SOP Produksi'];
    view.innerHTML =
      '<div class="home">' +
        '<div class="home-header">' +
          '<img class="home-logo" src="assets/logo_emblem.jpg" alt="">' +
          '<div class="home-brand">ayam krispy</div>' +
          '<button class="icon-btn" id="homeMenu" aria-label="Buka daftar alat">' + ICON.menu + '</button>' +
        '</div>' +
        '<div class="home-kicker">5 ALAT BANTU USAHA AYAM KRISPY</div>' +
        '<div class="hero">' +
          '<img src="assets/hero.jpg" alt="Ilustrasi ayam krispy">' +
          '<div class="hero-body">' +
            '<div class="hero-kicker">AYAM KRISPY KITA</div>' +
            '<h1 class="hero-title">Lagi pengin ayam krispy?</h1>' +
            '<p class="hero-sub">Renyah, gurih, pilih saus favoritmu.</p>' +
            '<button class="hero-btn" id="heroBtn">Buka alat bantu</button>' +
          '</div>' +
        '</div>' +
        '<div class="home-sheet">' +
          '<img class="sheet-logo" src="assets/logo_emblem.jpg" alt="">' +
          '<h2 class="sheet-title">Lima alat bantu<br>usaha ayam krispy</h2>' +
          '<p class="sheet-desc">Hitung HPP, susun menu, tulis promosi, cek kesiapan usaha, dan ikuti SOP produksi. Semua dalam satu aplikasi.</p>' +
          '<div class="feature-list">' +
            features.map(function (f) {
              return '<div class="feature-row"><span class="feature-dot">' + ICON.check + '</span><span>' + f + '</span></div>';
            }).join('') +
          '</div>' +
          '<button class="btn btn-primary home-open" id="openTools">BUKA SEMUA ALAT</button>' +
          '<button class="pink-row" id="rowPanduan">' + ICON.book + '<span>Panduan pemakaian aplikasi</span><span class="chev">' + ICON.chevron + '</span></button>' +
          '<div class="home-foot">Ayam Krispy Business Starter Kit</div>' +
        '</div>' +
      '</div>';

    function openTools() { location.hash = '#/alat'; }
    $('openTools').onclick = openTools;
    $('heroBtn').onclick = openTools;
    $('homeMenu').onclick = openTools;
    $('rowPanduan').onclick = function () { location.hash = '#/panduan'; };
  };

  /* =====================================================================
     ALAT
     ===================================================================== */

  var TOOLS = [
    { no: '01', route: 'kalkulator', title: 'Kalkulator HPP', desc: 'Hitung biaya produksi, harga jual dan margin sebelum mulai jualan.' },
    { no: '02', route: 'menu', title: 'Template Menu', desc: 'Poster daftar menu: nama usaha, foto, dan tiga bagian menu berisi nama serta harga.' },
    { no: '03', route: 'promosi', title: 'Template Promosi', desc: 'Poster testimoni pelanggan dan teks siap edit untuk WhatsApp, Instagram, dan pre-order.' },
    { no: '04', route: 'checklist', title: 'Checklist Usaha', desc: 'Periksa kesiapan produk, dapur, dan penjualan sebelum membuka order.' },
    { no: '05', route: 'sop', title: 'SOP Produksi', desc: 'Alur kerja standar untuk menjaga kualitas dan keamanan setiap batch.' }
  ];

  VIEWS.alat = function () {
    setTopbar('Alat Bantu', false);
    setNav('alat');
    view.innerHTML =
      '<div class="page">' +
        '<p class="intro">Pilih alat yang ingin dipakai. Data yang Anda isi tersimpan di perangkat ini.</p>' +
        TOOLS.map(function (t) {
          return '<button class="tool-card" data-route="' + t.route + '">' +
            '<span class="tool-badge">' + t.no + '</span>' +
            '<span class="tool-texts"><span class="tool-title">' + esc(t.title) + '</span><span class="tool-desc">' + esc(t.desc) + '</span></span>' +
            ICON.chevron +
            '</button>';
        }).join('') +
        '<p class="footnote">Ayam Krispy Business Starter Kit</p>' +
      '</div>';

    Array.prototype.forEach.call(view.querySelectorAll('.tool-card'), function (btn) {
      btn.onclick = function () { location.hash = '#/alat/' + btn.getAttribute('data-route'); };
    });
  };

  /* =====================================================================
     KALKULATOR HPP
     ===================================================================== */

  var HPP_MENUS = ['Ayam Krispy Original', 'Rice Bowl Ayam Krispy', 'Ayam Krispy Celup', 'Paket Ayam Keluarga'];
  var COST_DEFS = [
    ['Ayam mentah', '40000'],
    ['Tepung & bumbu', '10000'],
    ['Minyak yang terpakai', '8000'],
    ['Saus / pelengkap', '6000'],
    ['Kemasan', '8000'],
    ['Gas, listrik & air', '3000'],
    ['Upah produksi', '5000'],
    ['Alokasi overhead / biaya lain', '0']
  ];

  VIEWS.kalkulator = function () {
    setTopbar('Kalkulator HPP', true);
    setNav(null);

    var savedMenu = parseInt(store.get('hpp_menu', 0), 10);
    if (isNaN(savedMenu) || savedMenu < 0 || savedMenu >= HPP_MENUS.length) savedMenu = 0;

    view.innerHTML =
      '<div class="page" id="calcPage">' +
        '<p class="intro">Hitung biaya produksi, harga jual dan margin sebelum mulai jualan.</p>' +
        '<div class="card">' +
          '<label class="field-label" for="spMenu">Menu yang dihitung</label>' +
          '<select class="input" id="spMenu">' +
            HPP_MENUS.map(function (m, i) { return '<option value="' + i + '"' + (i === savedMenu ? ' selected' : '') + '>' + esc(m) + '</option>'; }).join('') +
          '</select>' +
          '<div class="row stretch" style="margin-top:12px">' +
            '<div><label class="field-label" for="etQty">Porsi layak jual / batch</label><input class="input num" id="etQty" type="text" inputmode="numeric" maxlength="12" value="' + esc(store.get('hpp_qty', '10')) + '"></div>' +
            '<div><label class="field-label" for="etPrice">Harga jual / porsi (Rp)</label><input class="input num" id="etPrice" type="text" inputmode="numeric" maxlength="12" value="' + esc(store.get('hpp_price', '12000')) + '"></div>' +
          '</div>' +
        '</div>' +
        '<div class="card mt-12">' +
          '<h2 class="card-title">01 / Rincian biaya per batch</h2>' +
          '<div class="cost-head"><span class="c1">KOMPONEN BIAYA</span><span class="c2">BIAYA (RP)</span></div>' +
          '<div class="cost-rows">' +
            COST_DEFS.map(function (d, i) {
              return '<div class="cost-row"><label for="cost' + i + '">' + esc(d[0]) + '</label>' +
                '<input class="input num" id="cost' + i + '" data-cost="' + i + '" type="text" inputmode="numeric" maxlength="12" value="' + esc(store.get('hpp_cost_' + i, d[1])) + '"></div>';
            }).join('') +
          '</div>' +
          '<div class="total-row"><span class="label">Total biaya produksi</span><span class="value" id="totalValue">&mdash;</span></div>' +
        '</div>' +
        '<div class="kpi-grid">' +
          '<div class="kpi"><div class="kpi-label">HPP / PORSI</div><div class="kpi-value" id="kpiHpp">&mdash;</div><div class="kpi-sub">Biaya &divide; porsi layak jual</div></div>' +
          '<div class="kpi"><div class="kpi-label">LABA KOTOR / PORSI</div><div class="kpi-value" id="kpiProfit">&mdash;</div><div class="kpi-sub">Sebelum biaya penjualan</div></div>' +
          '<div class="kpi"><div class="kpi-label">MARGIN KOTOR</div><div class="kpi-value" id="kpiMargin">&mdash;</div><div class="kpi-sub">Laba kotor &divide; harga jual</div></div>' +
        '</div>' +
        '<div class="card mt-12">' +
          '<label class="field-label" for="etFee">Biaya jual / porsi (komisi, promo, dll.)</label>' +
          '<input class="input num" id="etFee" type="text" inputmode="numeric" maxlength="12" value="' + esc(store.get('hpp_fee', '0')) + '">' +
          '<div class="net-row"><div class="label">Estimasi sisa kontribusi / batch*</div><div class="value" id="netValue">&mdash;</div></div>' +
        '</div>' +
        '<div class="note">Angka contoh, bukan harga bahan aktual. Ganti sesuai belanja dan hasil produksi. *Asumsi semua porsi terjual; belum dikurangi biaya tetap lain yang belum dialokasikan atau pajak.</div>' +
        '<div class="btn-row"><button class="btn btn-primary" id="btnSave">Simpan perubahan</button><button class="btn btn-outline" id="btnReset">Reset</button></div>' +
        '<p class="footnote">Ayam Krispy Business Starter Kit &middot; Sesuaikan dengan kondisi usaha Anda.</p>' +
      '</div>';

    var page = $('calcPage');
    var spMenu = $('spMenu');
    var etQty = $('etQty');
    var etPrice = $('etPrice');
    var etFee = $('etFee');
    var costInputs = Array.prototype.slice.call(page.querySelectorAll('[data-cost]'));

    function calc() {
      var total = 0;
      costInputs.forEach(function (inp) { total += Math.max(0, toNum(inp.value)); });
      var qty = parseInt(etQty.value.replace(/[^\d]/g, ''), 10);
      if (isNaN(qty)) qty = 0;
      var price = Math.max(0, toNum(etPrice.value));
      var fee = Math.max(0, toNum(etFee.value));
      $('totalValue').textContent = formatRp(total);

      if (qty > 0) {
        var hpp = total / qty;
        $('kpiHpp').textContent = formatRp(hpp);
        $('kpiProfit').textContent = formatRp(price - hpp);
        $('kpiMargin').textContent = price > 0 ? formatPercent(((price - hpp) / price) * 100) : '\u2014';
        $('netValue').textContent = formatRp(qty * (price - fee) - total);
      } else {
        $('kpiHpp').textContent = '\u2014';
        $('kpiProfit').textContent = '\u2014';
        $('kpiMargin').textContent = '\u2014';
        $('netValue').textContent = '\u2014';
      }
    }

    function persist() {
      store.set('hpp_menu', spMenu.selectedIndex);
      store.set('hpp_qty', etQty.value);
      store.set('hpp_price', etPrice.value);
      store.set('hpp_fee', etFee.value);
      costInputs.forEach(function (inp) { store.set('hpp_cost_' + inp.getAttribute('data-cost'), inp.value); });
    }

    page.addEventListener('input', function (e) {
      if (e.target.classList.contains('num')) digitsOnly(e.target);
      calc();
      persist();
    });
    spMenu.addEventListener('change', function () { persist(); });

    $('btnSave').onclick = function () {
      digitsOnly(etQty); digitsOnly(etPrice); digitsOnly(etFee);
      costInputs.forEach(digitsOnly);
      calc();
      persist();
      toast('Perubahan disimpan.');
    };

    $('btnReset').onclick = function () {
      confirmDialog('Kembalikan ke contoh awal?', 'Isian Kalkulator HPP akan dikembalikan ke angka contoh.', 'Reset', function () {
        ['hpp_menu', 'hpp_qty', 'hpp_price', 'hpp_fee'].forEach(store.remove);
        COST_DEFS.forEach(function (d, i) { store.remove('hpp_cost_' + i); });
        spMenu.selectedIndex = 0;
        etQty.value = '10';
        etPrice.value = '12000';
        etFee.value = '0';
        costInputs.forEach(function (inp, i) { inp.value = COST_DEFS[i][1]; });
        calc();
        toast('Contoh awal dikembalikan.');
      });
    };

    calc();
  };

  /* =====================================================================
     CHECKLIST USAHA
     ===================================================================== */

  var CHECK_SECTIONS = [
    { no: '01', title: 'Produk & biaya', tasks: [
      'Tentukan menu awal dan ukuran porsi.',
      'Uji resep, rasa, kerenyahan dan hasil porsi layak jual.',
      'Hitung HPP setiap menu dan harga jual.',
      'Catat pemasok, stok awal dan batas modal.'
    ] },
    { no: '02', title: 'Peralatan & produksi', tasks: [
      'Siapkan timbangan, alat goreng dan termometer makanan.',
      'Pisahkan area serta alat untuk ayam mentah dan matang.',
      'Siapkan kemasan, label dan informasi alergen.',
      'Tetapkan kapasitas batch dan jam produksi.'
    ] },
    { no: '03', title: 'Penjualan & operasional', tasks: [
      'Siapkan daftar menu, foto asli, harga dan kontak pemesanan.',
      'Tentukan jam order, pembayaran dan pengiriman.',
      'Siapkan materi promosi dan catatan pesanan.',
      'Periksa ketentuan izin usaha dan pangan yang berlaku.'
    ] }
  ];

  VIEWS.checklist = function () {
    setTopbar('Checklist Usaha', true);
    setNav(null);

    var index = 0;
    var sectionsHtml = CHECK_SECTIONS.map(function (sec) {
      var tasksHtml = sec.tasks.map(function (task) {
        var i = index++;
        var checked = store.get('chk_' + i, false) ? ' checked' : '';
        return '<label class="task"><input type="checkbox" data-chk="' + i + '"' + checked + '><span>' + esc(task) + '</span></label>';
      }).join('');
      return '<div class="card mt-12">' +
        '<div class="row" style="gap:10px"><span class="tool-badge sm">' + sec.no + '</span><span class="tool-title">' + esc(sec.title) + '</span></div>' +
        '<div style="margin-top:8px">' + tasksHtml + '</div>' +
        '</div>';
    }).join('');

    view.innerHTML =
      '<div class="page" id="chkPage">' +
        '<p class="intro">Periksa kesiapan produk, dapur, dan penjualan sebelum membuka order.</p>' +
        '<div class="card">' +
          '<div class="progress-head">' +
            '<div class="grow"><div class="progress-kicker">PROGRES PERSIAPAN</div><div class="progress-text" id="progText">0 dari 12 selesai</div></div>' +
            '<div class="progress-target">Target: siap<br>sebelum membuka order</div>' +
          '</div>' +
          '<div class="progress-track"><div class="progress-bar" id="progBar"></div></div>' +
        '</div>' +
        sectionsHtml +
        '<div class="card mt-12">' +
          '<label class="field-label" for="etNote">Catatan / hal yang perlu diselesaikan</label>' +
          '<textarea class="input multiline" id="etNote" placeholder="Contoh: Uji ketahanan kemasan dan hitung ulang HPP rice bowl">' + esc(store.get('chk_note', '')) + '</textarea>' +
        '</div>' +
        '<div class="note">Centang saat tugas benar-benar selesai. Jangan mulai menerima pesanan sebelum kesiapan keamanan pangan dan kapasitas produksi diperiksa.</div>' +
        '<div class="btn-row"><button class="btn btn-primary" id="btnSave">Simpan perubahan</button><button class="btn btn-outline" id="btnReset">Reset</button></div>' +
        '<p class="footnote">Ayam Krispy Business Starter Kit &middot; Sesuaikan dengan kondisi usaha Anda.</p>' +
      '</div>';

    var page = $('chkPage');
    var boxes = Array.prototype.slice.call(page.querySelectorAll('[data-chk]'));
    var etNote = $('etNote');

    function updateProgress() {
      var done = boxes.filter(function (b) { return b.checked; }).length;
      $('progText').textContent = done + ' dari ' + boxes.length + ' selesai';
      $('progBar').style.width = (boxes.length ? (done / boxes.length) * 100 : 0) + '%';
    }

    function persist() {
      boxes.forEach(function (b) { store.set('chk_' + b.getAttribute('data-chk'), b.checked); });
      store.set('chk_note', etNote.value);
    }

    page.addEventListener('change', function (e) {
      if (e.target.hasAttribute('data-chk')) { updateProgress(); persist(); }
    });
    page.addEventListener('input', function (e) {
      if (e.target === etNote) persist();
    });

    $('btnSave').onclick = function () { persist(); toast('Perubahan disimpan.'); };

    $('btnReset').onclick = function () {
      confirmDialog('Kembalikan ke contoh awal?', 'Semua centang dan catatan Checklist Usaha akan dihapus.', 'Reset', function () {
        boxes.forEach(function (b) { store.remove('chk_' + b.getAttribute('data-chk')); b.checked = false; });
        store.remove('chk_note');
        etNote.value = '';
        updateProgress();
        toast('Contoh awal dikembalikan.');
      });
    };

    updateProgress();
  };

  /* =====================================================================
     SOP PRODUKSI
     ===================================================================== */

  var SOP_STEPS = [
    ['01', 'Persiapan area & bahan', 'Cuci tangan dengan sabun. Bersihkan dan sanitasi permukaan. Simpan ayam mentah tertutup pada suhu maksimal 4°C; pisahkan dari makanan matang. Jangan mencuci ayam mentah.'],
    ['02', 'Penimbangan & marinasi', 'Timbang sesuai resep yang sudah diuji. Marinasi di lemari pendingin. Catat kode batch dan waktu; jangan gunakan kembali marinasi mentah sebagai saus.'],
    ['03', 'Penepungan', 'Gunakan alat terpisah untuk bahan mentah. Ikuti takaran resep dan lapisan tepung yang sudah diuji. Buang tepung yang terkontaminasi ayam mentah.'],
    ['04', 'Penggorengan & pemeriksaan', 'Ikuti suhu minyak dan durasi yang telah diuji. Ukur bagian ayam paling tebal dengan termometer: minimal 74°C. Jika belum tercapai, lanjutkan memasak dan ukur ulang.'],
    ['05', 'Pengemasan & pengiriman', 'Gunakan alat bersih dan kemasan layak pangan. Catat waktu matang dan pesanan. Jika ditahan panas, jaga minimal 60°C. Jangan biarkan pangan mudah rusak di suhu ruang lebih dari 2 jam (1 jam bila di atas 32°C).'],
    ['06', 'Penutupan produksi', 'Buang produk yang melewati batas aman. Bersihkan peralatan, catat jumlah porsi, sisa dan masalah batch. Evaluasi hasil sebelum produksi berikutnya.']
  ];

  VIEWS.sop = function () {
    setTopbar('SOP Produksi', true);
    setNav(null);

    view.innerHTML =
      '<div class="page" id="sopPage">' +
        '<p class="intro">Alur kerja standar untuk menjaga kualitas dan keamanan setiap batch.</p>' +
        '<div class="card">' +
          '<label class="field-label" for="etDate">Tanggal produksi</label>' +
          '<input class="input" id="etDate" type="date" value="' + esc(store.get('sop_date', '')) + '">' +
          '<label class="field-label mt" for="etBatch">Kode batch</label>' +
          '<input class="input caps" id="etBatch" type="text" placeholder="Contoh: AK-001" value="' + esc(store.get('sop_batch', '')) + '">' +
          '<label class="field-label mt" for="etPic">Penanggung jawab</label>' +
          '<input class="input" id="etPic" type="text" placeholder="Nama petugas" value="' + esc(store.get('sop_pic', '')) + '">' +
        '</div>' +
        '<div class="card mt-12">' +
          '<h2 class="card-title">Alur kerja standar</h2>' +
          SOP_STEPS.map(function (st) {
            return '<div class="step"><span class="tool-badge lg">' + st[0] + '</span><div class="step-texts"><div class="step-title">' + esc(st[1]) + '</div><div class="step-desc">' + esc(st[2]) + '</div></div></div>';
          }).join('') +
        '</div>' +
        '<div class="card mt-12">' +
          '<h2 class="card-title">Catatan pemeriksaan batch</h2>' +
          '<label class="field-label mt" for="etTemp">Suhu inti terendah (&deg;C)</label>' +
          '<input class="input" id="etTemp" type="text" inputmode="decimal" maxlength="5" placeholder="Hasil ukur" value="' + esc(store.get('sop_temp', '')) + '">' +
          '<label class="field-label mt" for="etPortions">Porsi layak jual</label>' +
          '<input class="input" id="etPortions" type="text" inputmode="numeric" maxlength="5" placeholder="Jumlah" value="' + esc(store.get('sop_portions', '')) + '">' +
          '<label class="field-label mt" for="etTime">Jam selesai masak</label>' +
          '<input class="input" id="etTime" type="time" value="' + esc(store.get('sop_time', '')) + '">' +
          '<label class="task" style="margin-top:12px"><input type="checkbox" id="cbQc"' + (store.get('sop_qc', false) ? ' checked' : '') + '><span>Higiene, suhu, tampilan, kemasan dan batas waktu telah diperiksa.</span></label>' +
          '<div class="status-text status-muted" id="statusText">Status: belum diperiksa.</div>' +
        '</div>' +
        '<div class="note">SOP operasional umum, bukan takaran resep final. Rujukan keamanan pangan:</div>' +
        '<a class="link" href="https://www.foodsafety.gov/keep-food-safe/4-steps-to-food-safety" target="_blank" rel="noopener noreferrer">FoodSafety.gov &mdash; Clean, Separate, Cook, Chill</a><br>' +
        '<a class="link sm" href="https://www.cdc.gov/food-safety/foods/chicken.html" target="_blank" rel="noopener noreferrer">CDC &mdash; Chicken and Food Poisoning</a>' +
        '<div class="btn-row"><button class="btn btn-primary" id="btnSave">Simpan perubahan</button><button class="btn btn-outline" id="btnReset">Reset</button></div>' +
        '<p class="footnote">Ayam Krispy Business Starter Kit &middot; Sesuaikan dengan kondisi usaha Anda.</p>' +
      '</div>';

    var page = $('sopPage');
    var etDate = $('etDate');
    var etBatch = $('etBatch');
    var etPic = $('etPic');
    var etTemp = $('etTemp');
    var etPortions = $('etPortions');
    var etTime = $('etTime');
    var cbQc = $('cbQc');
    var statusText = $('statusText');

    function persist() {
      store.set('sop_date', etDate.value);
      store.set('sop_batch', etBatch.value);
      store.set('sop_pic', etPic.value);
      store.set('sop_temp', etTemp.value);
      store.set('sop_portions', etPortions.value);
      store.set('sop_time', etTime.value);
      store.set('sop_qc', cbQc.checked);
    }

    function updateStatus() {
      var raw = etTemp.value.trim().replace(',', '.');
      var temp = raw === '' ? NaN : parseFloat(raw);
      if (isNaN(temp)) {
        statusText.className = 'status-text status-muted';
        statusText.textContent = 'Status: belum diperiksa.';
      } else if (temp < 74) {
        statusText.className = 'status-text status-danger';
        statusText.textContent = 'Status: JANGAN dilepas \u2014 lanjutkan memasak dan ukur ulang.';
      } else if (cbQc.checked) {
        statusText.className = 'status-text status-ok';
        statusText.textContent = 'Status: pemeriksaan dicatat; pastikan semua kriteria aman terpenuhi.';
      } else {
        statusText.className = 'status-text status-warn';
        statusText.textContent = 'Status: suhu memenuhi minimum; lengkapi pemeriksaan lainnya.';
      }
    }

    page.addEventListener('input', function (e) {
      if (e.target === etTemp) {
        var v = e.target.value.replace(/[^\d.,]/g, '');
        if (v !== e.target.value) e.target.value = v;
        updateStatus();
      } else if (e.target === etPortions) {
        digitsOnly(e.target);
      }
      persist();
    });
    page.addEventListener('change', function () {
      updateStatus();
      persist();
    });

    $('btnSave').onclick = function () { persist(); toast('Perubahan disimpan.'); };

    $('btnReset').onclick = function () {
      confirmDialog('Kembalikan ke contoh awal?', 'Semua isian SOP Produksi akan dihapus dan dikembalikan ke contoh awal.', 'Reset', function () {
        ['sop_date', 'sop_batch', 'sop_pic', 'sop_temp', 'sop_portions', 'sop_time', 'sop_qc'].forEach(store.remove);
        etDate.value = '';
        etBatch.value = '';
        etPic.value = '';
        etTemp.value = '';
        etPortions.value = '';
        etTime.value = '';
        cbQc.checked = false;
        updateStatus();
        toast('Contoh awal dikembalikan.');
      });
    };

    updateStatus();
  };

  /* =====================================================================
     TEMPLATE MENU
     ===================================================================== */

  var MENU_BUSINESS = 'AYAM KRISPY KITA';
  var MENU_TITLES = ['MENU TANPA NASI', 'MENU PAKET NASI + AYAM KRISPY', 'TAMBAHAN'];
  var MENU_ROWS = [
    [
      ['Ayam Crispy Original', 'Rp9.000'],
      ['Ayam Crispy Saus Korean Spicy', 'Rp12.000'],
      ['Ayam Crispy Saus Cheese Sauce', 'Rp12.000'],
      ['Ayam Crispy Saus Honey Garlic', 'Rp12.000'],
      ['Ayam Crispy Saus Smoky BBQ', 'Rp12.000'],
      ['Ayam Crispy Saus Salted Egg', 'Rp12.000'],
      ['Ayam Crispy Saus Sambal Pedas', 'Rp12.000']
    ],
    [
      ['Nasi + Ayam Crispy Original', 'Rp12.000'],
      ['Nasi + Ayam Crispy Saus Korean Spicy', 'Rp15.000'],
      ['Nasi + Ayam Crispy Saus Cheese Sauce', 'Rp15.000'],
      ['Nasi + Ayam Crispy Saus Honey Garlic', 'Rp15.000'],
      ['Nasi + Ayam Crispy Saus Smoky BBQ', 'Rp15.000'],
      ['Nasi + Ayam Crispy Saus Salted Egg', 'Rp15.000'],
      ['Nasi + Ayam Crispy Saus Sambal Pedas', 'Rp15.000']
    ],
    [
      ['Nasi', 'Rp4.000'],
      ['Extra Saus', 'Rp4.000'],
      ['Jamur Crispy', 'Rp5.000'],
      ['Kulit Crispy', 'Rp5.000'],
      ['Usus Crispy', 'Rp5.000']
    ]
  ];

  VIEWS.menu = function () {
    setTopbar('Template Menu', true);
    setNav(null);

    var savedPhoto = store.get('menu_photo', null);
    var business = store.get('menu_business', MENU_BUSINESS);

    var sectionsHtml = MENU_TITLES.map(function (defTitle, s) {
      var title = store.get('menu_sec_' + s, defTitle);
      var rowsHtml = MENU_ROWS[s].map(function (pair, i) {
        var name = store.get('menu_r' + s + '_' + i + '_name', pair[0]);
        var price = store.get('menu_r' + s + '_' + i + '_price', pair[1]);
        return '<div class="menu-row">' +
          '<input class="edit row-name" type="text" placeholder="Nama menu" value="' + esc(name) + '">' +
          '<input class="edit price row-price" type="text" placeholder="Harga" value="' + esc(price) + '">' +
          '</div>';
      }).join('');
      return '<div class="card section-card" data-sec="' + s + '">' +
        '<input class="edit medium bold caps sec-title" type="text" placeholder="Judul bagian" value="' + esc(title) + '">' +
        '<div class="section-hint">Kosongkan nama untuk menghapus baris. Harga boleh dikosongkan.</div>' +
        rowsHtml +
        '</div>';
    }).join('');

    view.innerHTML =
      '<div class="page" id="menuPage">' +
        '<p class="intro">Daftar menu bergaya poster: nama usaha, foto, dan tiga bagian menu berisi nama serta harga.</p>' +
        '<div class="card">' +
          '<label class="field-label" for="etBusinessName">Nama usaha</label>' +
          '<input class="edit medium bold big caps" id="etBusinessName" type="text" value="' + esc(business) + '">' +
          '<div class="field-label mt-lg">Foto menu</div>' +
          '<div class="photo-card" id="itemImageWrap"><img id="itemImage" alt="Foto menu" src="' + esc(savedPhoto || 'assets/menu_ayam.webp') + '"></div>' +
          '<div class="photo-hint">Ketuk foto untuk ganti</div>' +
        '</div>' +
        sectionsHtml +
        '<div class="note">Contoh nama dan harga adalah ilustrasi. Kosongkan nama baris bila tidak dijual. Ketuk foto untuk memilih foto produk sendiri sebelum dipublikasikan.</div>' +
        '<button class="btn btn-gold" id="btnImage" style="margin-top:14px">Jadikan gambar menu</button>' +
        '<div class="btn-row tight"><button class="btn btn-primary" id="btnSave">Simpan perubahan</button><button class="btn btn-outline" id="btnReset">Reset</button></div>' +
        '<p class="footnote">Ayam Krispy Business Starter Kit &middot; Sesuaikan dengan kondisi usaha Anda.</p>' +
      '</div>';

    var page = $('menuPage');
    var etBusinessName = $('etBusinessName');
    var itemImage = $('itemImage');

    function persist() {
      store.set('menu_business', etBusinessName.value);
      Array.prototype.forEach.call(page.querySelectorAll('.section-card'), function (card) {
        var s = card.getAttribute('data-sec');
        store.set('menu_sec_' + s, card.querySelector('.sec-title').value);
        Array.prototype.forEach.call(card.querySelectorAll('.menu-row'), function (row, i) {
          store.set('menu_r' + s + '_' + i + '_name', row.querySelector('.row-name').value);
          store.set('menu_r' + s + '_' + i + '_price', row.querySelector('.row-price').value);
        });
      });
    }

    page.addEventListener('input', persist);

    $('itemImageWrap').onclick = function () {
      choosePhoto(function (data) {
        if (!store.set('menu_photo', data)) {
          toast('Penyimpanan browser penuh. Foto gagal disimpan.');
          return;
        }
        itemImage.src = data;
      });
    };

    $('btnImage').onclick = function () {
      toast('Membuat gambar...');
      assetsPromise.then(function () {
        return loadPhoto('menu_photo').then(function (custom) {
          var sections = Array.prototype.map.call(page.querySelectorAll('.section-card'), function (card) {
            var rows = Array.prototype.map.call(card.querySelectorAll('.menu-row'), function (row) {
              return { name: row.querySelector('.row-name').value, price: row.querySelector('.row-price').value };
            });
            return { title: card.querySelector('.sec-title').value, rows: rows };
          });
          var canvas = R.renderMenu({
            business: etBusinessName.value,
            sections: sections,
            photo: custom || assets.menuAyam,
            logo: assets.logo,
            ricebowl: assets.ricebowl,
            family: assets.family
          });
          showPoster(canvas, 'daftar-menu');
        });
      }).catch(function (err) {
        console.error(err);
        toast('Gambar gagal dibuat.');
      });
    };

    $('btnSave').onclick = function () { persist(); toast('Perubahan disimpan.'); };

    $('btnReset').onclick = function () {
      confirmDialog('Kembalikan ke contoh awal?', 'Isian Template Menu dan foto menu akan dikembalikan ke contoh awal.', 'Reset', function () {
        store.remove('menu_business');
        store.remove('menu_photo');
        MENU_TITLES.forEach(function (_, s) {
          store.remove('menu_sec_' + s);
          MENU_ROWS[s].forEach(function (_, i) {
            store.remove('menu_r' + s + '_' + i + '_name');
            store.remove('menu_r' + s + '_' + i + '_price');
          });
        });
        route();
        toast('Contoh awal dikembalikan.');
      });
    };
  };

  /* =====================================================================
     TEMPLATE PROMOSI
     ===================================================================== */

  var PROMO_DEFAULTS = {
    brand: 'AYAM KRISPY KITA',
    headline: 'AYAM CELUP MADU',
    label1: 'Millenial',
    quote1: 'Ayam celupnya renyah, sausnya melimpah. Pas buat makan siang bareng teman.',
    label2: 'Gen Z',
    quote2: 'Level enaknya bikin balik lagi. Harganya juga ramah kantong.',
    tagline: 'RENYAH, GURIH & LEZAT',
    wa: '08xx-xxxx-xxxx'
  };
  var PROMO_CAPTIONS = [
    'Pre-order ayam krispy dibuka! Ada original, rice bowl, ayam celup, dan paket keluarga. Pilih saus favoritmu, mulai Rp12.000. Pesan sebelum [jam tutup PO] untuk pengambilan [tanggal/jam]. Chat WA [nomor] untuk order.',
    'Makan bareng jadi lebih praktis! Paket keluarga [isi paket] cuma Rp[harga]. Tersedia [hari/jam]. Mau pesan untuk makan siang atau malam? Chat [nomor], ya.',
    'Halo Kak, hari ini kami buka pesanan ayam krispy lagi. Ada pilihan saus [varian]. Kalau mau pesan untuk makan siang, kabari kami sebelum [jam], ya. Terima kasih!'
  ];
  var CAPTION_TITLES = ['01 / Caption pre-order', '02 / Penawaran paket hemat', '03 / Follow-up pelanggan'];

  function copyText(text) {
    function fallback() {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.top = '-1000px';
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand('copy');
        toast('Teks disalin.');
      } catch (e) {
        toast('Teks gagal disalin.');
      }
      ta.remove();
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { toast('Teks disalin.'); }, fallback);
    } else {
      fallback();
    }
  }

  VIEWS.promosi = function (r) {
    setTopbar('Template Promosi', !!r.tool);
    setNav(r.tool ? null : 'promosi');

    var savedPhoto = store.get('promo_photo', null);
    var v = {};
    Object.keys(PROMO_DEFAULTS).forEach(function (k) { v[k] = store.get('promo_' + k, PROMO_DEFAULTS[k]); });

    var captionsHtml = CAPTION_TITLES.map(function (title, i) {
      var text = store.get('promo_caption_' + i, PROMO_CAPTIONS[i]);
      return '<div class="card mt-12">' +
        '<div class="caption-head"><div class="caption-title">' + esc(title) + '</div><button class="btn btn-tonal" data-copy="' + i + '">Salin teks</button></div>' +
        '<textarea class="edit" data-caption="' + i + '" rows="' + (i === 1 ? 3 : 4) + '" style="margin-top:8px">' + esc(text) + '</textarea>' +
        '</div>';
    }).join('');

    view.innerHTML =
      '<div class="page" id="promoPage">' +
        '<p class="intro">Poster testimoni pelanggan dan teks siap edit untuk WhatsApp, Instagram, dan pre-order.</p>' +
        '<div class="card">' +
          '<label class="field-label" for="etBrand">Nama usaha</label>' +
          '<input class="edit bold mid caps" id="etBrand" type="text" value="' + esc(v.brand) + '">' +
          '<label class="field-label mt" for="etHeadline">Judul produk di poster</label>' +
          '<input class="edit black big caps" id="etHeadline" type="text" value="' + esc(v.headline) + '">' +
          '<div class="field-label mt">Foto produk</div>' +
          '<div class="photo-card promo" id="posterImageWrap"><img id="posterImage" alt="Foto produk untuk poster" src="' + esc(savedPhoto || 'assets/cut_chicken.webp') + '"></div>' +
          '<div class="photo-hint">Ketuk foto untuk ganti</div>' +
        '</div>' +
        '<div class="card mt-12">' +
          '<h2 class="card-title" style="font-size:15px">Testimoni 1 (sisi kiri poster)</h2>' +
          '<label class="field-label mt-sm" for="etLabel1">Sebutan pelanggan</label>' +
          '<input class="edit bold mid" id="etLabel1" type="text" value="' + esc(v.label1) + '">' +
          '<label class="field-label mt" for="etQuote1">Kutipan</label>' +
          '<textarea class="edit" id="etQuote1" rows="2">' + esc(v.quote1) + '</textarea>' +
        '</div>' +
        '<div class="card mt-12">' +
          '<h2 class="card-title" style="font-size:15px">Testimoni 2 (sisi kanan poster)</h2>' +
          '<label class="field-label mt-sm" for="etLabel2">Sebutan pelanggan</label>' +
          '<input class="edit bold mid" id="etLabel2" type="text" value="' + esc(v.label2) + '">' +
          '<label class="field-label mt" for="etQuote2">Kutipan</label>' +
          '<textarea class="edit" id="etQuote2" rows="2">' + esc(v.quote2) + '</textarea>' +
        '</div>' +
        '<div class="card mt-12">' +
          '<label class="field-label" for="etTagline">Tagline bawah</label>' +
          '<input class="edit bold mid caps" id="etTagline" type="text" value="' + esc(v.tagline) + '">' +
          '<label class="field-label mt" for="etWa">Nomor WhatsApp</label>' +
          '<input class="edit mid" id="etWa" type="tel" value="' + esc(v.wa) + '">' +
        '</div>' +
        '<button class="btn btn-gold" id="btnImage" style="margin-top:12px">Jadikan gambar poster</button>' +
        captionsHtml +
        '<div class="note">Pakai kutipan dan foto asli pelanggan. Ganti harga, stok, waktu dan kontak sesuai kondisi sebenarnya; gambar contoh adalah ilustrasi.</div>' +
        '<div class="btn-row tight"><button class="btn btn-primary" id="btnSave">Simpan perubahan</button><button class="btn btn-outline" id="btnReset">Reset</button></div>' +
        '<p class="footnote">Ayam Krispy Business Starter Kit &middot; Sesuaikan dengan kondisi usaha Anda.</p>' +
      '</div>';

    var page = $('promoPage');
    var fields = {
      brand: $('etBrand'), headline: $('etHeadline'),
      label_1: $('etLabel1'), quote_1: $('etQuote1'),
      label_2: $('etLabel2'), quote_2: $('etQuote2'),
      tagline: $('etTagline'), wa: $('etWa')
    };
    var posterImage = $('posterImage');
    var captionFields = Array.prototype.slice.call(page.querySelectorAll('[data-caption]'));

    function persist() {
      Object.keys(fields).forEach(function (k) { store.set('promo_' + k, fields[k].value); });
      captionFields.forEach(function (f) { store.set('promo_caption_' + f.getAttribute('data-caption'), f.value); });
    }

    page.addEventListener('input', persist);

    Array.prototype.forEach.call(page.querySelectorAll('[data-copy]'), function (btn) {
      btn.onclick = function () {
        var i = btn.getAttribute('data-copy');
        copyText(captionFields[parseInt(i, 10)].value);
      };
    });

    $('posterImageWrap').onclick = function () {
      choosePhoto(function (data) {
        if (!store.set('promo_photo', data)) {
          toast('Penyimpanan browser penuh. Foto gagal disimpan.');
          return;
        }
        posterImage.src = data;
      });
    };

    $('btnImage').onclick = function () {
      toast('Membuat gambar...');
      assetsPromise.then(function () {
        return loadPhoto('promo_photo').then(function (custom) {
          var canvas = R.renderPromo({
            brand: fields.brand.value,
            headline: fields.headline.value,
            label1: fields.label_1.value,
            quote1: fields.quote_1.value,
            label2: fields.label_2.value,
            quote2: fields.quote_2.value,
            tagline: fields.tagline.value,
            wa: fields.wa.value,
            photo: custom || assets.cutChicken,
            cutout: !custom,
            logo: assets.logo
          });
          showPoster(canvas, 'promosi-ayam-krispy');
        });
      }).catch(function (err) {
        console.error(err);
        toast('Gambar gagal dibuat.');
      });
    };

    $('btnSave').onclick = function () { persist(); toast('Perubahan disimpan.'); };

    $('btnReset').onclick = function () {
      confirmDialog('Kembalikan ke contoh awal?', 'Isian Template Promosi dan foto poster akan dikembalikan ke contoh awal.', 'Reset', function () {
        Object.keys(fields).forEach(function (k) { store.remove('promo_' + k); });
        captionFields.forEach(function (f, i) { store.remove('promo_caption_' + i); });
        store.remove('promo_photo');
        route();
        toast('Contoh awal dikembalikan.');
      });
    };
  };

  /* =====================================================================
     TUTORIAL & EBOOK
     ===================================================================== */

  VIEWS.tutorial = function () {
    setTopbar('Tutorial & Ebook', false);
    setNav('tutorial');

    var items = [
      { kind: 'video', title: 'Video Tutorial 1', desc: 'Tonton panduan usaha ayam krispy.', src: 'media/video-tutorial-1.mp4', thumb: 'media/poster-video-1.jpg' },
      { kind: 'video', title: 'Video Tutorial 2', desc: 'Tonton panduan usaha ayam krispy.', src: 'media/video-tutorial-2.mp4', thumb: 'media/poster-video-2.jpg' },
      { kind: 'pdf', title: 'Bisnis Ayam Krispy Rumahan', desc: 'Buka ebook di aplikasi.', src: 'ebooks/ebook-1.pdf' },
      { kind: 'pdf', title: 'Strategi Jualan Menuju 100 Porsi Sehari', desc: 'Buka ebook di aplikasi.', src: 'ebooks/ebook-2.pdf' },
      { kind: 'pdf', title: 'Rahasia Membangun Brand Sendiri Tanpa Franchise', desc: 'Buka ebook di aplikasi.', src: 'ebooks/ebook-3.pdf' },
      { kind: 'pdf', title: 'Strategi Bikin Pelanggan Repeat Order', desc: 'Buka ebook di aplikasi.', src: 'ebooks/ebook-4.pdf' }
    ];

    view.innerHTML =
      '<div class="page">' +
        '<p class="intro">Video tutorial dan ebook usaha ayam krispy. Semua tersimpan di aplikasi dan bisa dibuka tanpa internet.</p>' +
        items.map(function (it, idx) {
          var thumbInner =
            (it.thumb ? '<img src="' + esc(it.thumb) + '" alt="" loading="lazy">' : '<div class="media-placeholder">' + ICON.book + '</div>') +
            '<span class="media-play">' + ICON.play + '</span>';
          var thumb = '<button type="button" class="media-thumb media-link" data-open-media data-kind="' + esc(it.kind) + '" data-src="' + esc(it.src) + '" data-title="' + esc(it.title) + '" aria-label="' + esc(it.title) + '">' + thumbInner + '</button>';
          return '<div class="card' + (idx ? ' mt-12' : '') + '">' +
            thumb +
            '<div style="margin-top:10px"><span class="tool-title">' + esc(it.title) + '</span><br><span style="color:var(--text-muted);font-size:13px">' + esc(it.desc) + '</span></div>' +
            (it.kind === 'video' ? '' : '<button type="button" class="btn btn-gold" data-open-media data-kind="' + esc(it.kind) + '" data-src="' + esc(it.src) + '" data-title="' + esc(it.title) + '" style="margin-top:12px;display:block;width:100%;text-align:center">Buka Ebook</button>') +
          '</div>';
        }).join('') +
        '<p class="footnote">Ayam Krispy Business Starter Kit</p>' +
      '</div>';

    var mediaBtns = view.querySelectorAll('[data-open-media]');
    Array.prototype.forEach.call(mediaBtns, function (btn) {
      btn.addEventListener('click', function () {
        openMediaModal(btn.getAttribute('data-title'), btn.getAttribute('data-src'), btn.getAttribute('data-kind'));
      });
    });
  };

  /* =====================================================================
     PANDUAN
     ===================================================================== */

  VIEWS.panduan = function () {
    setTopbar('Panduan', false);
    setNav('panduan');

    view.innerHTML =
      '<div class="page">' +
        '<p class="intro">Petunjuk singkat memakai aplikasi dan informasi penting tentang data Anda.</p>' +
        '<div class="card">' +
          '<h2 class="card-title">Cara pakai</h2>' +
          '<p style="margin:8px 0 0;color:var(--text-muted);font-size:13px;line-height:1.55">' +
            '1. Buka menu Alat, lalu pilih salah satu dari 5 alat bantu.<br>' +
            '2. Isi angka, ubah teks bergaris, ganti foto, atau centang checklist sesuai kebutuhan.<br>' +
            '3. Tekan Simpan perubahan. Data tersimpan di browser ini dan tetap ada saat aplikasi ditutup.<br>' +
            '4. Tekan Reset bila ingin kembali ke contoh awal.' +
          '</p>' +
        '</div>' +
        '<div class="card mt-12">' +
          '<h2 class="card-title">Data &amp; penyimpanan</h2>' +
          '<p style="margin:8px 0 0;color:var(--text-muted);font-size:13px;line-height:1.55">Semua data disimpan di browser perangkat ini saja. Aplikasi tidak mengirim data ke mana pun. Menghapus data situs atau menekan tombol di bawah akan menghapus semua isian dan foto pilihan Anda.</p>' +
          '<button class="btn btn-danger-outline" id="btnClearData" style="margin-top:12px">Hapus semua data tersimpan</button>' +
        '</div>' +
        '<div class="note">' +
          '<div style="font-family:\'RMedium\',var(--font);font-weight:500;font-size:14px;color:var(--note-text)">Catatan penting</div>' +
          '<p style="margin:6px 0 0;font-size:13px;line-height:1.55">Harga dan foto merupakan contoh, bukan bukti biaya atau produk aktual. SOP operasional harus disesuaikan dengan resep teruji dan ketentuan usaha pangan setempat. Ganti foto contoh dengan foto produk Anda sendiri sebelum dipublikasikan.</p>' +
          '<a class="link" href="https://www.foodsafety.gov/keep-food-safe/4-steps-to-food-safety" target="_blank" rel="noopener noreferrer">FoodSafety.gov &mdash; Clean, Separate, Cook, Chill</a><br>' +
          '<a class="link sm" href="https://www.cdc.gov/food-safety/foods/chicken.html" target="_blank" rel="noopener noreferrer">CDC &mdash; Chicken and Food Poisoning</a>' +
        '</div>' +
        '<p class="footnote">Ayam Krispy Business Starter Kit &middot; v1.3</p>' +
      '</div>';

    $('btnClearData').onclick = function () {
      confirmDialog('Hapus semua data?', 'Semua isian dan foto pilihan akan dihapus, lalu setiap alat kembali ke contoh awal.', 'Hapus', function () {
        store.clearAll();
        toast('Semua data tersimpan sudah dihapus.');
      });
    };
  };

  /* ---------- start ---------- */

  if (!location.hash) {
    try { history.replaceState(null, '', '#/beranda'); } catch (e) { location.hash = '#/beranda'; }
  }
  route();

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js').catch(function (err) {
        console.warn('SW register failed', err);
      });
    });
  }
})();
