/* Poster renderer for the web app. Port of the Android Render.kt (1080 px wide). */
(function (global) {
  'use strict';

  var W = 1080;
  var RED_TOP = '#B2141A';
  var RED_BOTTOM = '#7C0A0F';
  var GOLD = '#F6B93B';
  var WHITE = '#FFFFFF';
  var DARK = '#1F1B18';
  var DARK_SOFT = '#3A2E28';
  var MUTED = '#6E6A60';
  var DEEP = '#5A1712';
  var PLACEHOLDER = '#E7DFD3';

  var FONT_FILES = {
    RRegular: 'assets/fonts/Roboto-Regular.ttf',
    RMedium: 'assets/fonts/Roboto-Medium.ttf',
    RBold: 'assets/fonts/Roboto-Bold.ttf',
    RBlack: 'assets/fonts/Roboto-Black.ttf',
    RItalic: 'assets/fonts/Roboto-Italic.ttf',
    RBoldItalic: 'assets/fonts/Roboto-BoldItalic.ttf'
  };

  var fontsPromise = null;

  function loadFonts() {
    if (fontsPromise) return fontsPromise;
    fontsPromise = Promise.all(
      Object.keys(FONT_FILES).map(function (family) {
        var face = new FontFace(family, 'url("' + FONT_FILES[family] + '")');
        return face.load().then(function (f) {
          document.fonts.add(f);
        });
      })
    ).catch(function (err) {
      console.warn('Font load failed', err);
    });
    return fontsPromise;
  }

  function loadImage(src) {
    return new Promise(function (resolve, reject) {
      var img = new Image();
      img.onload = function () { resolve(img); };
      img.onerror = function () { reject(new Error('Image failed: ' + src)); };
      img.src = src;
    });
  }

  /* ---------- text helpers ---------- */

  function tp(color, size, family, opts) {
    opts = opts || {};
    return {
      color: color,
      size: size,
      family: family,
      italic: !!opts.italic,
      shadow: !!opts.shadow,
      ls: opts.ls || 0,
      alpha: opts.alpha == null ? 1 : opts.alpha
    };
  }

  function setFont(c, p) {
    var family = p.italic ? 'RBoldItalic' : p.family;
    c.font = p.size + 'px "' + family + '"';
  }

  function measure(c, p, text) {
    setFont(c, p);
    if (!p.ls) return c.measureText(text).width;
    var extra = p.ls * p.size;
    var w = 0;
    var chars = Array.from(text);
    for (var i = 0; i < chars.length; i++) {
      w += c.measureText(chars[i]).width;
      if (i < chars.length - 1) w += extra;
    }
    return w;
  }

  function drawText(c, p, text, x, y, align) {
    if (!text) return;
    setFont(c, p);
    var w = measure(c, p, text);
    var sx = x;
    if (align === 'center') sx = x - w / 2;
    else if (align === 'right') sx = x - w;
    c.save();
    c.textAlign = 'left';
    c.textBaseline = 'alphabetic';
    c.fillStyle = p.color;
    c.globalAlpha = p.alpha;
    if (p.shadow) {
      c.shadowColor = 'rgba(0,0,0,0.67)';
      c.shadowBlur = 5;
      c.shadowOffsetX = 0;
      c.shadowOffsetY = 2;
    }
    if (p.ls) {
      var extra = p.ls * p.size;
      var chars = Array.from(text);
      var cx = sx;
      for (var i = 0; i < chars.length; i++) {
        c.fillText(chars[i], cx, y);
        cx += c.measureText(chars[i]).width + extra;
      }
    } else {
      c.fillText(text, sx, y);
    }
    c.restore();
  }

  /** Reduces p.size until text fits on one line, then ellipsizes at the minimum size. */
  function fitLine(c, p, text, maxW, start, minSize) {
    var size = start;
    p.size = size;
    setFont(c, p);
    while (size > minSize && measure(c, p, text) > maxW) {
      size -= 1;
      p.size = size;
      setFont(c, p);
    }
    if (measure(c, p, text) <= maxW) return text;
    while (text.length > 1 && measure(c, p, text + '\u2026') > maxW) {
      text = text.slice(0, -1);
    }
    return text.replace(/\s+$/, '') + '\u2026';
  }

  /** Word-wraps text like Android StaticLayout (left aligned). */
  function block(c, text, p, maxW, spacingMul, align) {
    if (!text || !text.trim()) return null;
    spacingMul = spacingMul || 1.1;
    align = align || 'left';
    setFont(c, p);
    var lineH = p.size * 1.172 * spacingMul;
    var lines = [];
    var paragraphs = text.split('\n');
    for (var pi = 0; pi < paragraphs.length; pi++) {
      var words = paragraphs[pi].trim().split(/\s+/).filter(Boolean);
      if (!words.length) { lines.push(''); continue; }
      var cur = '';
      for (var wi = 0; wi < words.length; wi++) {
        var w = words[wi];
        var candidate = cur ? cur + ' ' + w : w;
        if (measure(c, p, candidate) <= maxW) {
          cur = candidate;
          continue;
        }
        if (cur) { lines.push(cur); cur = ''; }
        // Break a single word that is still too long.
        while (measure(c, p, w) > maxW && w.length > 1) {
          var cut = w.length;
          while (cut > 1 && measure(c, p, w.slice(0, cut)) > maxW) cut--;
          lines.push(w.slice(0, cut));
          w = w.slice(cut);
        }
        cur = w;
      }
      if (cur) lines.push(cur);
    }
    return {
      lines: lines,
      lineH: lineH,
      size: p.size,
      align: align,
      height: lines.length * lineH
    };
  }

  function drawBlock(c, b, x, y) {
    if (!b) return 0;
    var p = { size: b.size, family: 'RBold' };
    for (var i = 0; i < b.lines.length; i++) {
      var base = y + b.size * 0.927 + i * b.lineH + (b.lineH - b.size * 1.172) / 2;
      c.save();
      c.font = b.size + 'px "' + b.fontFamily + '"';
      c.fillStyle = b.color;
      c.textBaseline = 'alphabetic';
      c.textAlign = 'left';
      var lw = c.measureText(b.lines[i]).width;
      var lx = x;
      if (b.align === 'center') lx = x - lw / 2;
      else if (b.align === 'right') lx = x - lw;
      c.fillText(b.lines[i], lx, base);
      c.restore();
    }
    return b.height;
  }

  /** Same as block() but keeps paint info so drawBlock can draw it. */
  function textBlock(c, text, p, maxW, spacingMul, align) {
    var b = block(c, text, p, maxW, spacingMul, align);
    if (!b) return null;
    b.color = p.color;
    b.fontFamily = p.italic ? 'RBoldItalic' : p.family;
    if (p.shadow) b.shadow = true;
    return b;
  }

  /* ---------- image helpers ---------- */

  function roundRect(c, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
  }

  function drawImageRect(c, bmp, x, y, w, h, radius) {
    c.save();
    roundRect(c, x, y, w, h, radius);
    c.clip();
    var scale = Math.max(w / bmp.width, h / bmp.height);
    var dw = bmp.width * scale;
    var dh = bmp.height * scale;
    var left = x + (w - dw) / 2;
    var top = y + (h - dh) / 2;
    c.imageSmoothingEnabled = true;
    c.imageSmoothingQuality = 'high';
    c.drawImage(bmp, left, top, dw, dh);
    c.restore();
  }

  function drawCircleImage(c, bmp, cx, cy, r, ring, ringColor) {
    c.save();
    c.beginPath();
    c.arc(cx, cy, r + ring, 0, Math.PI * 2);
    c.fillStyle = ringColor;
    c.fill();
    if (!bmp) {
      c.beginPath();
      c.arc(cx, cy, r, 0, Math.PI * 2);
      c.fillStyle = PLACEHOLDER;
      c.fill();
      c.restore();
      return;
    }
    c.beginPath();
    c.arc(cx, cy, r, 0, Math.PI * 2);
    c.clip();
    var scale = Math.max((2 * r) / bmp.width, (2 * r) / bmp.height);
    var dw = bmp.width * scale;
    var dh = bmp.height * scale;
    c.imageSmoothingEnabled = true;
    c.imageSmoothingQuality = 'high';
    c.drawImage(bmp, cx - dw / 2, cy - dh / 2, dw, dh);
    c.restore();
  }

  function drawCutout(c, bmp, cx, y, maxW, maxH) {
    var scale = Math.min(maxW / bmp.width, maxH / bmp.height);
    var dw = bmp.width * scale;
    var dh = bmp.height * scale;
    c.imageSmoothingEnabled = true;
    c.imageSmoothingQuality = 'high';
    c.drawImage(bmp, cx - dw / 2, y + (maxH - dh), dw, dh);
  }

  function sparklePath(c, cx, cy, r) {
    c.beginPath();
    c.moveTo(cx, cy - r);
    c.quadraticCurveTo(cx, cy, cx + r, cy);
    c.quadraticCurveTo(cx, cy, cx, cy + r);
    c.quadraticCurveTo(cx, cy, cx - r, cy);
    c.quadraticCurveTo(cx, cy, cx, cy - r);
    c.closePath();
  }

  function heartPath(c, cx, cy, s) {
    c.beginPath();
    c.moveTo(cx, cy + s * 0.45);
    c.bezierCurveTo(cx - s * 1.15, cy - s * 0.25, cx - s * 0.6, cy - s * 1.05, cx, cy - s * 0.42);
    c.bezierCurveTo(cx + s * 0.6, cy - s * 1.05, cx + s * 1.15, cy - s * 0.25, cx, cy + s * 0.45);
    c.closePath();
  }

  function starPath(c, cx, cy, r) {
    var inner = r * 0.45;
    c.beginPath();
    for (var i = 0; i < 10; i++) {
      var angle = ((-90 + i * 36) * Math.PI) / 180;
      var rr = i % 2 === 0 ? r : inner;
      var x = cx + rr * Math.cos(angle);
      var y = cy + rr * Math.sin(angle);
      if (i === 0) c.moveTo(x, y); else c.lineTo(x, y);
    }
    c.closePath();
  }

  /* ---------- Menu poster ---------- */

  function renderMenu(opts) {
    var business = (opts.business || '').trim() || 'AYAM KRISPY KITA';
    var biz = business.toUpperCase();
    var sections = (opts.sections || []).map(function (s) {
      return {
        title: (s.title || '').trim(),
        rows: (s.rows || []).map(function (r) {
          return { name: (r.name || '').trim(), price: (r.price || '').trim() };
        }).filter(function (r) { return r.name.length > 0; })
      };
    }).filter(function (s) { return s.rows.length > 0 || s.title.length > 0; });

    var wf = W;
    var canvas = document.createElement('canvas');
    var c = canvas.getContext('2d');

    var pTitle = tp(GOLD, 74, 'RBlack', { ls: 0.08 });
    var pBiz = tp(WHITE, 78, 'RBlack', { shadow: true });
    var pSec = tp(GOLD, 46, 'RBlack', { shadow: true });
    var pName = tp(WHITE, 34, 'RBold', { shadow: true });
    var pPrice = tp(WHITE, 34, 'RBold', { shadow: true });
    var pBullet = tp(WHITE, 34, 'RBold', { shadow: true });
    var pFoot = tp(WHITE, 22, 'RMedium', { alpha: 170 / 255 });

    var headerBottom = 250;
    var stripR = 92;
    var stripGap = 24;
    var stripTop = headerBottom + 14;
    var stripBottom = stripTop + stripR * 2;
    var afterStrip = stripBottom + 30;

    var rowH = 56;
    var leftX = 64;
    var bulletX = 70;
    var nameX = 112;
    var rightX = wf - 64;
    var nameMaxW = rightX - nameX - 190 - 36;

    // Measure first so the poster height is known.
    var cursor = afterStrip;
    var secTitleBlocks = [];
    var secTitleH = [];
    var secRowTops = [];
    for (var si = 0; si < sections.length; si++) {
      var sec = sections[si];
      var title = fitLine(c, pSec, sec.title.toUpperCase(), wf - leftX * 2, 46, 30);
      var titleSize = pSec.size;
      var tb = textBlock(c, title, tp(GOLD, titleSize, 'RBlack', { shadow: true }), wf - leftX * 2, 1.0);
      secTitleBlocks.push(tb);
      var th = tb ? tb.height : 0;
      secTitleH.push(th);
      cursor += th + 16;
      secRowTops.push(cursor);
      for (var ri = 0; ri < sec.rows.length; ri++) {
        fitLine(c, pName, sec.rows[ri].name, nameMaxW, 34, 24);
        cursor += rowH;
      }
      cursor += 26;
    }
    var footText = 'Dibuat dengan Ayam Krispy Business Starter Kit';
    var footY = cursor + 2;
    var totalH = Math.ceil(footY + 30 + 44);

    canvas.width = W;
    canvas.height = totalH;
    c = canvas.getContext('2d');

    // Red gradient background.
    var bg = c.createLinearGradient(0, 0, 0, totalH);
    bg.addColorStop(0, RED_TOP);
    bg.addColorStop(1, RED_BOTTOM);
    c.fillStyle = bg;
    c.fillRect(0, 0, wf, totalH);

    // Soft glow behind the header.
    var glow = c.createRadialGradient(wf / 2, 60, 0, wf / 2, 60, 340);
    glow.addColorStop(0, 'rgba(255,255,255,0.13)');
    glow.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = glow;
    c.fillRect(0, 0, wf, 420);

    // Header: logos in both corners, title in gold, business name in white.
    drawCircleImage(c, opts.logo || null, 28 + 56, 26 + 56, 54, 4, GOLD);
    drawCircleImage(c, opts.logo || null, wf - 28 - 56, 26 + 56, 54, 4, GOLD);

    var titleText = 'DAFTAR MENU';
    fitLine(c, pTitle, titleText, wf - 420, 74, 44);
    var titleBase = 44 + 70;
    drawText(c, pTitle, titleText, wf / 2, titleBase, 'center');
    var tw = measure(c, pTitle, titleText);
    c.fillStyle = GOLD;
    sparklePath(c, wf / 2 - tw / 2 - 34, titleBase - 26, 15);
    c.fill();
    sparklePath(c, wf / 2 + tw / 2 + 40, titleBase - 48, 10);
    c.fill();

    var bizText = fitLine(c, pBiz, biz, wf - 300, 78, 44);
    drawText(c, pBiz, bizText, wf / 2, titleBase + 84, 'center');

    // Food photos strip under the header.
    var stripPhotos = [opts.photo || null, opts.ricebowl || null, opts.family || null];
    var step = stripR * 2 + stripGap;
    for (var i = 0; i < 3; i++) {
      var cx = wf / 2 + (i - 1) * step;
      var cy = stripTop + stripR;
      c.beginPath();
      c.arc(cx, cy + 6, stripR + 6, 0, Math.PI * 2);
      c.fillStyle = 'rgba(0,0,0,0.4)';
      c.fill();
      drawCircleImage(c, stripPhotos[i], cx, cy, stripR, 5, GOLD);
    }

    // Menu sections.
    var y = afterStrip;
    for (var s2 = 0; s2 < sections.length; s2++) {
      var section = sections[s2];
      drawBlock(c, secTitleBlocks[s2], leftX, y);
      y += secTitleH[s2] + 16;

      var rows = section.rows;
      var priceSize = 34;
      pPrice.size = priceSize;
      var maxPriceW = 0;
      for (var k = 0; k < rows.length; k++) {
        maxPriceW = Math.max(maxPriceW, measure(c, pPrice, rows[k].price || ' '));
      }
      if (maxPriceW > 220) {
        while (priceSize > 22 && maxPriceW > 220) {
          priceSize -= 1;
          pPrice.size = priceSize;
          maxPriceW = 0;
          for (var k2 = 0; k2 < rows.length; k2++) {
            maxPriceW = Math.max(maxPriceW, measure(c, pPrice, rows[k2].price || ' '));
          }
        }
      }
      var availName = rightX - nameX - 34 - maxPriceW;

      for (var r = 0; r < rows.length; r++) {
        var row = rows[r];
        var base = y + 40;
        drawText(c, pBullet, '\u2022', bulletX, base, 'left');
        var name = fitLine(c, pName, row.name, availName, 34, 24);
        drawText(c, pName, name, nameX, base, 'left');

        if (row.price) {
          var price = fitLine(c, pPrice, row.price, 220, 34, 22);
          drawText(c, pPrice, price, rightX, base, 'right');

          var nameEnd = nameX + measure(c, pName, name) + 12;
          var priceStart = rightX - measure(c, pPrice, price) - 12;
          if (priceStart - nameEnd > 40) {
            c.fillStyle = 'rgba(255,255,255,0.6)';
            for (var dx = nameEnd + 4; dx < priceStart; dx += 12) {
              c.beginPath();
              c.arc(dx, base - 11, 2.4, 0, Math.PI * 2);
              c.fill();
            }
          }
        }
        y += rowH;
      }
      y += 26;
    }

    drawText(c, pFoot, footText, wf / 2, footY + 22, 'center');
    return canvas;
  }

  /* ---------- Promo poster ---------- */

  function renderPromo(opts) {
    var wf = W;
    var split = 572;
    var leftX = 56;
    var leftW = 452;
    var rightX = 610;
    var rightW = wf - 48 - rightX;

    var brandTxt = (opts.brand || '').trim() || 'AYAM KRISPY KITA';
    brandTxt = brandTxt.toUpperCase();
    var headTxt = (opts.headline || '').trim() || 'AYAM KRISPY';
    headTxt = headTxt.toUpperCase();
    var lab1 = (opts.label1 || '').trim() || 'Millenial';
    var lab2 = (opts.label2 || '').trim() || 'Gen Z';
    var quote1 = (opts.quote1 || '').trim();
    var quote2 = (opts.quote2 || '').trim();
    var tag = (opts.tagline || '').trim();
    var waTxt = (opts.wa || '').trim();

    var canvas = document.createElement('canvas');
    var c = canvas.getContext('2d');

    var pBrand = tp(DEEP, 30, 'RBlack', { ls: 0.06 });

    // Left column blocks.
    var around = tp(DARK, 60, 'RBlack', { ls: 0.01 });
    var titleBlock = textBlock(c, 'Kata Mereka\nTentang', around, 470, 1.0);
    var titleH = titleBlock ? titleBlock.height : 0;
    var titleTop = 186;

    var pLab1 = tp(DARK, 62, 'RBlack');
    var pQuote1 = tp(DARK_SOFT, 33, 'RBold', { italic: true });
    var lab1Base = titleTop + titleH + 92;
    var quote1Block = textBlock(c, '\u201C' + quote1 + '\u201D', pQuote1, leftW, 1.26);
    var quote1Top = lab1Base + 24;
    var leftBottom = quote1Top + (quote1Block ? quote1Block.height : 0);

    // Right column blocks: fit the headline in at most 3 lines.
    var headBlock = null;
    var headSize = 128;
    while (headSize >= 72) {
      var candidate = textBlock(c, headTxt, tp(WHITE, headSize, 'RBlack'), rightW, 0.96);
      if (!candidate || candidate.lines.length <= 3) {
        headBlock = candidate;
        break;
      }
      headSize -= 4;
    }
    if (!headBlock) headBlock = textBlock(c, headTxt, tp(WHITE, 72, 'RBlack'), rightW, 0.96);
    var headTop = 166;
    var headH = headBlock ? headBlock.height : 0;

    var pLab2 = tp(WHITE, 58, 'RBlack');
    var pQuote2 = tp(WHITE, 33, 'RBold', { italic: true });
    var lab2Base = headTop + headH + 74;
    var quote2Block = textBlock(c, '\u201C' + quote2 + '\u201D', pQuote2, rightW, 1.26);
    var quote2Top = lab2Base + 24;
    var rightBottom = quote2Top + (quote2Block ? quote2Block.height : 0);

    var bodyBottom = Math.max(leftBottom, rightBottom);
    var photoH = opts.cutout ? 560 : 500;
    var photoTop = bodyBottom + 46;
    var footerH = 146;
    var totalH = Math.ceil(photoTop + photoH + footerH);

    canvas.width = W;
    canvas.height = totalH;
    c = canvas.getContext('2d');

    // Split background: white paper on the left, red on the right.
    var paper = c.createLinearGradient(0, 0, 0, totalH);
    paper.addColorStop(0, '#FFFFFF');
    paper.addColorStop(1, '#F2ECE4');
    c.fillStyle = paper;
    c.fillRect(0, 0, split, totalH);
    var red = c.createLinearGradient(split, 0, wf, totalH);
    red.addColorStop(0, RED_TOP);
    red.addColorStop(1, RED_BOTTOM);
    c.fillStyle = red;
    c.fillRect(split, 0, wf - split, totalH);

    // Decorative doodles: hearts on the white side, sparkles on the red side.
    c.fillStyle = '#D01A20';
    heartPath(c, split - 42, quote2Top - 4, 24);
    c.fill();
    heartPath(c, split - 78, quote2Top + 34, 14);
    c.fill();
    c.fillStyle = 'rgba(255,255,255,0.73)';
    sparklePath(c, split + 66, 118, 20);
    c.fill();
    sparklePath(c, wf - 70, 126, 14);
    c.fill();
    // Hand-drawn style squiggle on the white side.
    c.save();
    c.strokeStyle = 'rgba(208,26,32,0.33)';
    c.lineWidth = 5;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(64, quote1Top - 54);
    c.bezierCurveTo(92, quote1Top - 74, 110, quote1Top - 34, 138, quote1Top - 54);
    c.stroke();
    c.restore();

    // Top-left logo in a circle.
    drawCircleImage(c, opts.logo || null, 40 + 48, 32 + 48, 46, 4, GOLD);

    // Brand text next to the logo.
    var brandFit = fitLine(c, pBrand, brandTxt, 380, 30, 18);
    drawText(c, pBrand, brandFit, 156, 76, 'left');

    // Three small badge icons at the top right.
    var badge = 44;
    var badgeY = 38;
    var badgeXs = [wf - 48 - badge * 3 - 20, wf - 48 - badge * 2 - 10, wf - 48 - badge];
    for (var i = 0; i < 3; i++) {
      var bx = badgeXs[i];
      c.fillStyle = i === 0 ? GOLD : i === 1 ? WHITE : DEEP;
      roundRect(c, bx, badgeY, badge, badge, 10);
      c.fill();
      c.fillStyle = i === 0 ? DEEP : i === 1 ? RED_TOP : GOLD;
      var bcx = bx + badge / 2;
      var bcy = badgeY + badge / 2;
      if (i === 0) heartPath(c, bcx, bcy, 11);
      else if (i === 1) starPath(c, bcx, bcy, 12);
      else sparklePath(c, bcx, bcy, 11);
      c.fill();
    }

    // Left column.
    drawBlock(c, titleBlock, leftX, titleTop);
    drawText(c, pLab1, fitLine(c, pLab1, lab1, leftW, 62, 34), leftX, lab1Base, 'left');
    drawBlock(c, quote1Block, leftX, quote1Top);

    // Right column.
    drawBlock(c, headBlock, rightX, headTop);
    drawText(c, pLab2, fitLine(c, pLab2, lab2, rightW, 58, 34), rightX, lab2Base, 'left');
    drawBlock(c, quote2Block, rightX, quote2Top);

    // Product photo.
    if (opts.cutout && opts.photo) {
      drawCutout(c, opts.photo, wf / 2, photoTop, wf - 120, photoH);
    } else {
      var left = leftX;
      var w = wf - leftX * 2;
      c.fillStyle = WHITE;
      roundRect(c, left - 8, photoTop - 8, w + 16, photoH + 16, 40);
      c.fill();
      if (opts.photo) {
        drawImageRect(c, opts.photo, left, photoTop, w, photoH, 34);
      } else {
        c.fillStyle = PLACEHOLDER;
        roundRect(c, left, photoTop, w, photoH, 34);
        c.fill();
      }
    }

    // Footer.
    var footBase = totalH - 108;
    var handle = '@' + brandTxt.toLowerCase().replace(/[^a-z0-9]/g, '');
    if (handle.length > 1) {
      var pHandle = tp(DARK, 22, 'RBold');
      drawText(c, pHandle, fitLine(c, pHandle, handle, 400, 22, 14), leftX, footBase, 'left');
    }
    var pFine = tp(MUTED, 17, 'RMedium');
    drawText(c, pFine, 'Gambar hanya ilustrasi sebagai media promosi.', leftX, footBase + 32, 'left');

    if (tag) {
      var pTag = tp(WHITE, 36, 'RBlack', { italic: true });
      var tagFit = fitLine(c, pTag, tag.toUpperCase(), rightW, 36, 22);
      drawText(c, pTag, tagFit, wf - 48, footBase - 4, 'right');
      var tagW = measure(c, pTag, tagFit);
      c.fillStyle = WHITE;
      roundRect(c, wf - 48 - tagW, footBase + 6, tagW, 4, 2);
      c.fill();
    }
    if (waTxt) {
      var full = waTxt.toUpperCase().indexOf('WA') === 0 ? waTxt : 'WA ' + waTxt;
      var pWa = tp(WHITE, 26, 'RBold');
      drawText(c, pWa, fitLine(c, pWa, full, rightW, 26, 16), wf - 48, footBase + 46, 'right');
    }
    return canvas;
  }

  global.AKRender = {
    W: W,
    loadFonts: loadFonts,
    loadImage: loadImage,
    renderMenu: renderMenu,
    renderPromo: renderPromo
  };
})(window);
