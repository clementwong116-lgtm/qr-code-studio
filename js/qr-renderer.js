/**
 * QR Code Studio — Custom Canvas & Vector SVG Renderer
 * Supports dot styles, finder eye styles, center logo/badges, frames, captions,
 * contrast checking, PNG export, and SVG export.
 */
(function (root) {
  'use strict';

  const LOGO_PRESETS = {
    none: { label: '無圖示', svg: '' },
    link: {
      label: '網址',
      bg: '#E8F3FE',
      color: '#1E6FD9',
      paths: '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>'
    },
    wifi: {
      label: 'Wi-Fi',
      bg: '#FAF3E3',
      color: '#B57B14',
      paths: '<path d="M5 12.55a11 11 0 0 1 14.08 0" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><path d="M1.42 9a16 16 0 0 1 21.16 0" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><path d="M8.53 16.11a6 6 0 0 1 6.95 0" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><circle cx="12" cy="19.5" r="1.4" fill="currentColor"/>'
    },
    whatsapp: {
      label: 'WhatsApp',
      bg: '#E4F7EC',
      color: '#189E4F',
      paths: '<path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/>'
    },
    map: {
      label: '地圖',
      bg: '#E5F6EE',
      color: '#199461',
      paths: '<path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" fill="none" stroke="currentColor" stroke-width="2.2"/><circle cx="12" cy="10" r="3" fill="none" stroke="currentColor" stroke-width="2.2"/>'
    },
    event: {
      label: '活動',
      bg: '#FDEEE8',
      color: '#D45A32',
      paths: '<rect x="3" y="4" width="18" height="18" rx="2.5" fill="none" stroke="currentColor" stroke-width="2.1"/><line x1="16" y1="2" x2="16" y2="6" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/><line x1="8" y1="2" x2="8" y2="6" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/><line x1="3" y1="10" x2="21" y2="10" stroke="currentColor" stroke-width="2.1"/>'
    },
    contact: {
      label: '聯絡人',
      bg: '#FCECF1',
      color: '#D14575',
      paths: '<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><circle cx="12" cy="7" r="4" fill="none" stroke="currentColor" stroke-width="2.2"/>'
    },
    mail: {
      label: '電郵',
      bg: '#EAF3F8',
      color: '#2F799E',
      paths: '<rect x="2" y="4" width="20" height="16" rx="2.5" fill="none" stroke="currentColor" stroke-width="2.1"/><path d="m22 7-10 6L2 7" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/>'
    },
    scan: {
      label: '掃描',
      bg: '#E3F3EE',
      color: '#143B3E',
      paths: '<path d="M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><rect x="8" y="8" width="8" height="8" rx="1.5" fill="currentColor"/>'
    }
  };

  function hexToRgb(hex) {
    const clean = (hex || '#000000').replace('#', '');
    const full = clean.length === 3
      ? clean.split('').map(c => c + c).join('')
      : clean.padEnd(6, '0').slice(0, 6);
    return {
      r: parseInt(full.slice(0, 2), 16),
      g: parseInt(full.slice(2, 4), 16),
      b: parseInt(full.slice(4, 6), 16)
    };
  }

  function relativeLuminance(hex) {
    const { r, g, b } = hexToRgb(hex);
    const toLinear = (v) => {
      const s = v / 255;
      return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
    };
    return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
  }

  function getContrastRatio(fgHex, bgHex) {
    const l1 = relativeLuminance(fgHex);
    const l2 = relativeLuminance(bgHex);
    return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
  }

  function isFinderModule(x, y, size) {
    const inTL = x < 7 && y < 7;
    const inTR = x >= size - 7 && y < 7;
    const inBL = x < 7 && y >= size - 7;
    return inTL || inTR || inBL;
  }

  function buildPresetSvgDataUri(presetKey) {
    const preset = LOGO_PRESETS[presetKey];
    if (!preset || !preset.paths) return null;
    const coloredPaths = preset.paths.replace(/currentColor/g, preset.color);
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 96 96">
      <rect width="96" height="96" rx="22" fill="${preset.bg}"/>
      <g transform="translate(22, 22) scale(2.166)">${coloredPaths}</g>
    </svg>`;
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  }

  function escapeXml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');
  }

  function drawRoundedRectPath(ctx, x, y, w, h, r) {
    const rad = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.arcTo(x + w, y, x + w, y + h, rad);
    ctx.arcTo(x + w, y + h, x, y + h, rad);
    ctx.arcTo(x, y + h, x, y, rad);
    ctx.arcTo(x, y, x + w, y, rad);
    ctx.closePath();
  }

  function computeLayout(options) {
    const qrBoxSize = options.size || 640;
    const frameStyle = options.frameStyle || 'none';
    const caption = (options.caption || '').trim();
    const subcaption = (options.subcaption || '').trim();

    if (frameStyle === 'none') {
      return {
        width: qrBoxSize,
        height: qrBoxSize,
        qrX: 0,
        qrY: 0,
        qrSize: qrBoxSize,
        frameStyle: 'none'
      };
    }

    if (frameStyle === 'bottom-pill') {
      const pad = Math.round(qrBoxSize * 0.06);
      const footerH = Math.round(qrBoxSize * 0.16);
      return {
        width: qrBoxSize + pad * 2,
        height: qrBoxSize + pad * 2 + footerH,
        qrX: pad,
        qrY: pad,
        qrSize: qrBoxSize,
        pad,
        footerH,
        caption: caption || '掃描開啟',
        frameStyle
      };
    }

    if (frameStyle === 'card') {
      const pad = Math.round(qrBoxSize * 0.08);
      const footerH = subcaption ? Math.round(qrBoxSize * 0.24) : Math.round(qrBoxSize * 0.17);
      return {
        width: qrBoxSize + pad * 2,
        height: qrBoxSize + pad * 2 + footerH,
        qrX: pad,
        qrY: pad,
        qrSize: qrBoxSize,
        pad,
        footerH,
        caption: caption || '掃描 QR Code',
        subcaption,
        frameStyle
      };
    }

    // 'poster'
    const pad = Math.round(qrBoxSize * 0.08);
    const headerH = Math.round(qrBoxSize * 0.2);
    const footerH = Math.round(qrBoxSize * 0.14);
    return {
      width: qrBoxSize + pad * 2,
      height: headerH + qrBoxSize + pad * 2 + footerH,
      qrX: pad,
      qrY: headerH + pad,
      qrSize: qrBoxSize,
      pad,
      headerH,
      footerH,
      caption: caption || '掃描立即參與',
      subcaption: subcaption || '使用手機相機對準二維碼即可開啟',
      frameStyle
    };
  }

  function hasCenterLogo(options) {
    return Boolean(
      options.customLogoImg ||
      (options.logoPreset && options.logoPreset !== 'none' && LOGO_PRESETS[options.logoPreset])
    );
  }

  function getLogoExclusionRect(moduleCount, hasLogo) {
    if (!hasLogo) return null;
    // Safe ~21% of matrix width, centered on module boundaries
    const span = Math.max(5, Math.floor(moduleCount * 0.22));
    const oddSpan = span % 2 === 0 ? span + 1 : span;
    const start = Math.floor((moduleCount - oddSpan) / 2);
    return { start, end: start + oddSpan - 1, span: oddSpan };
  }

  function drawFinderOnCanvas(ctx, ox, oy, cell, cornerStyle, fgColor, bgColor) {
    const outerSize = cell * 7;
    const innerSize = cell * 5;
    const coreSize = cell * 3;

    if (cornerStyle === 'circle') {
      const cx = ox + outerSize / 2;
      const cy = oy + outerSize / 2;
      ctx.fillStyle = fgColor;
      ctx.beginPath();
      ctx.arc(cx, cy, outerSize / 2, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = bgColor;
      ctx.beginPath();
      ctx.arc(cx, cy, innerSize / 2, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = fgColor;
      ctx.beginPath();
      ctx.arc(cx, cy, coreSize / 2, 0, Math.PI * 2);
      ctx.fill();
      return;
    }

    const rOuter = cornerStyle === 'rounded' ? cell * 1.9 : 0;
    const rInner = cornerStyle === 'rounded' ? cell * 1.2 : 0;
    const rCore = cornerStyle === 'rounded' ? cell * 0.85 : 0;

    ctx.fillStyle = fgColor;
    drawRoundedRectPath(ctx, ox, oy, outerSize, outerSize, rOuter);
    ctx.fill();

    ctx.fillStyle = bgColor;
    drawRoundedRectPath(ctx, ox + cell, oy + cell, innerSize, innerSize, rInner);
    ctx.fill();

    ctx.fillStyle = fgColor;
    drawRoundedRectPath(ctx, ox + cell * 2, oy + cell * 2, coreSize, coreSize, rCore);
    ctx.fill();
  }

  function renderToCanvas(canvas, qr, options, logoImageObj) {
    const opts = Object.assign({
      size: 640,
      margin: 4,
      fgColor: '#143B3E',
      bgColor: '#FFFFFF',
      dotStyle: 'rounded',
      cornerStyle: 'rounded',
      frameStyle: 'none',
      frameColor: '#143B3E',
      caption: '',
      subcaption: '',
      logoPreset: 'none'
    }, options);

    const layout = computeLayout(opts);
    canvas.width = layout.width;
    canvas.height = layout.height;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = true;

    // 1. Frame Background
    if (layout.frameStyle === 'none') {
      ctx.fillStyle = opts.bgColor;
      ctx.fillRect(0, 0, layout.width, layout.height);
    } else if (layout.frameStyle === 'bottom-pill') {
      ctx.fillStyle = opts.bgColor;
      drawRoundedRectPath(ctx, 0, 0, layout.width, layout.height, Math.round(layout.qrSize * 0.05));
      ctx.fill();
      ctx.strokeStyle = 'rgba(20, 59, 62, 0.14)';
      ctx.lineWidth = Math.max(2, layout.qrSize * 0.004);
      ctx.stroke();

      // Pill badge at bottom
      const pillW = layout.qrSize * 0.86;
      const pillH = layout.footerH * 0.72;
      const pillX = (layout.width - pillW) / 2;
      const pillY = layout.qrY + layout.qrSize + (layout.footerH - pillH) / 2 + layout.pad * 0.15;
      ctx.fillStyle = opts.fgColor;
      drawRoundedRectPath(ctx, pillX, pillY, pillW, pillH, pillH / 2);
      ctx.fill();

      ctx.fillStyle = '#FFFFFF';
      ctx.font = `700 ${Math.round(pillH * 0.44)}px "Noto Sans TC", "PingFang HK", "Microsoft JhengHei", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(layout.caption, layout.width / 2, pillY + pillH / 2 + 1, pillW - 32);
    } else if (layout.frameStyle === 'card') {
      ctx.fillStyle = '#FFFFFF';
      drawRoundedRectPath(ctx, 0, 0, layout.width, layout.height, Math.round(layout.qrSize * 0.055));
      ctx.fill();
      ctx.strokeStyle = 'rgba(20, 59, 62, 0.14)';
      ctx.lineWidth = Math.max(2, layout.qrSize * 0.004);
      ctx.stroke();

      // Subtle inner QR frame
      ctx.fillStyle = opts.bgColor;
      drawRoundedRectPath(ctx, layout.qrX, layout.qrY, layout.qrSize, layout.qrSize, Math.round(layout.qrSize * 0.035));
      ctx.fill();

      const textStartY = layout.qrY + layout.qrSize + layout.pad * 0.55;
      ctx.fillStyle = '#182A2C';
      ctx.font = `700 ${Math.round(layout.qrSize * 0.058)}px "Noto Sans TC", "PingFang HK", "Microsoft JhengHei", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(layout.caption, layout.width / 2, textStartY, layout.qrSize);

      if (layout.subcaption) {
        ctx.fillStyle = '#5D6E70';
        ctx.font = `500 ${Math.round(layout.qrSize * 0.038)}px "Noto Sans TC", "PingFang HK", "Microsoft JhengHei", sans-serif`;
        ctx.fillText(layout.subcaption, layout.width / 2, textStartY + Math.round(layout.qrSize * 0.085), layout.qrSize);
      }
    } else if (layout.frameStyle === 'poster') {
      const r = Math.round(layout.qrSize * 0.05);
      ctx.fillStyle = '#FFFFFF';
      drawRoundedRectPath(ctx, 0, 0, layout.width, layout.height, r);
      ctx.fill();

      // Header band
      ctx.save();
      drawRoundedRectPath(ctx, 0, 0, layout.width, layout.height, r);
      ctx.clip();
      ctx.fillStyle = opts.fgColor;
      ctx.fillRect(0, 0, layout.width, layout.headerH);
      ctx.restore();

      ctx.strokeStyle = 'rgba(20, 59, 62, 0.16)';
      ctx.lineWidth = Math.max(2, layout.qrSize * 0.004);
      drawRoundedRectPath(ctx, 0, 0, layout.width, layout.height, r);
      ctx.stroke();

      // Header text
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `700 ${Math.round(layout.qrSize * 0.068)}px "Noto Sans TC", "PingFang HK", "Microsoft JhengHei", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(layout.caption, layout.width / 2, layout.headerH / 2 + 2, layout.width - layout.pad * 1.5);

      // QR Background box
      ctx.fillStyle = opts.bgColor;
      drawRoundedRectPath(ctx, layout.qrX, layout.qrY, layout.qrSize, layout.qrSize, Math.round(layout.qrSize * 0.03));
      ctx.fill();

      // Footer hint
      ctx.fillStyle = '#516365';
      ctx.font = `500 ${Math.round(layout.qrSize * 0.037)}px "Noto Sans TC", "PingFang HK", "Microsoft JhengHei", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(layout.subcaption, layout.width / 2, layout.qrY + layout.qrSize + layout.pad + layout.footerH * 0.35, layout.width - layout.pad * 1.5);
    }

    // 2. Render QR Matrix
    const n = qr.size;
    const margin = Number(opts.margin ?? 4);
    const totalCells = n + margin * 2;
    const cell = layout.qrSize / totalCells;
    const originX = layout.qrX + margin * cell;
    const originY = layout.qrY + margin * cell;

    const showLogo = Boolean(logoImageObj) || hasCenterLogo(opts);
    const excl = getLogoExclusionRect(n, showLogo);

    // Draw 3 finder eyes
    drawFinderOnCanvas(ctx, originX, originY, cell, opts.cornerStyle, opts.fgColor, opts.bgColor);
    drawFinderOnCanvas(ctx, originX + (n - 7) * cell, originY, cell, opts.cornerStyle, opts.fgColor, opts.bgColor);
    drawFinderOnCanvas(ctx, originX, originY + (n - 7) * cell, cell, opts.cornerStyle, opts.fgColor, opts.bgColor);

    // Draw data modules
    ctx.fillStyle = opts.fgColor;
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) {
        if (!qr.getModule(x, y)) continue;
        if (isFinderModule(x, y, n)) continue;
        if (excl && x >= excl.start && x <= excl.end && y >= excl.start && y <= excl.end) continue;

        const px = originX + x * cell;
        const py = originY + y * cell;

        if (opts.dotStyle === 'square') {
          ctx.fillRect(px, py, Math.ceil(cell + 0.35), Math.ceil(cell + 0.35));
        } else if (opts.dotStyle === 'dots') {
          ctx.beginPath();
          ctx.arc(px + cell / 2, py + cell / 2, cell * 0.43, 0, Math.PI * 2);
          ctx.fill();
        } else if (opts.dotStyle === 'rounded') {
          const inset = cell * 0.06;
          drawRoundedRectPath(ctx, px + inset, py + inset, cell - inset * 2, cell - inset * 2, cell * 0.32);
          ctx.fill();
        } else if (opts.dotStyle === 'classy') {
          // Connected smooth organic style
          const top = y > 0 && qr.getModule(x, y - 1) && !isFinderModule(x, y - 1, n);
          const bottom = y < n - 1 && qr.getModule(x, y + 1) && !isFinderModule(x, y + 1, n);
          const left = x > 0 && qr.getModule(x - 1, y) && !isFinderModule(x - 1, y, n);
          const right = x < n - 1 && qr.getModule(x + 1, y) && !isFinderModule(x + 1, y, n);
          const r = cell * 0.45;
          const rTL = (!top && !left) ? r : 0;
          const rTR = (!top && !right) ? r : 0;
          const rBR = (!bottom && !right) ? r : 0;
          const rBL = (!bottom && !left) ? r : 0;

          const s = cell + 0.35;
          ctx.beginPath();
          ctx.moveTo(px + rTL, py);
          ctx.lineTo(px + s - rTR, py);
          if (rTR) ctx.quadraticCurveTo(px + s, py, px + s, py + rTR);
          ctx.lineTo(px + s, py + s - rBR);
          if (rBR) ctx.quadraticCurveTo(px + s, py + s, px + s - rBR, py + s);
          ctx.lineTo(px + rBL, py + s);
          if (rBL) ctx.quadraticCurveTo(px, py + s, px, py + s - rBL);
          ctx.lineTo(px, py + rTL);
          if (rTL) ctx.quadraticCurveTo(px, py, px + rTL, py);
          ctx.closePath();
          ctx.fill();
        }
      }
    }

    // 3. Draw Center Logo Badge if active
    if (showLogo && excl && logoImageObj) {
      const boxX = originX + excl.start * cell;
      const boxY = originY + excl.start * cell;
      const boxSize = excl.span * cell;
      const pad = boxSize * 0.1;

      ctx.save();
      ctx.fillStyle = opts.bgColor;
      drawRoundedRectPath(ctx, boxX, boxY, boxSize, boxSize, boxSize * 0.24);
      ctx.fill();

      const imgX = boxX + pad;
      const imgY = boxY + pad;
      const imgSize = boxSize - pad * 2;
      drawRoundedRectPath(ctx, imgX, imgY, imgSize, imgSize, imgSize * 0.2);
      ctx.clip();

      // Fit image preserving aspect ratio (cover/contain centered)
      const iw = logoImageObj.naturalWidth || logoImageObj.width || imgSize;
      const ih = logoImageObj.naturalHeight || logoImageObj.height || imgSize;
      const scale = Math.min(imgSize / iw, imgSize / ih);
      const dw = iw * scale;
      const dh = ih * scale;
      ctx.drawImage(logoImageObj, imgX + (imgSize - dw) / 2, imgY + (imgSize - dh) / 2, dw, dh);
      ctx.restore();
    }

    return layout;
  }

  function buildFinderSvg(ox, oy, cell, cornerStyle, fgColor, bgColor) {
    const o = cell * 7;
    const i = cell * 5;
    const c = cell * 3;
    if (cornerStyle === 'circle') {
      const cx = (ox + o / 2).toFixed(2);
      const cy = (oy + o / 2).toFixed(2);
      return [
        `<circle cx="${cx}" cy="${cy}" r="${(o / 2).toFixed(2)}" fill="${fgColor}"/>`,
        `<circle cx="${cx}" cy="${cy}" r="${(i / 2).toFixed(2)}" fill="${bgColor}"/>`,
        `<circle cx="${cx}" cy="${cy}" r="${(c / 2).toFixed(2)}" fill="${fgColor}"/>`
      ].join('');
    }
    const rO = cornerStyle === 'rounded' ? (cell * 1.9).toFixed(2) : '0';
    const rI = cornerStyle === 'rounded' ? (cell * 1.2).toFixed(2) : '0';
    const rC = cornerStyle === 'rounded' ? (cell * 0.85).toFixed(2) : '0';
    return [
      `<rect x="${ox.toFixed(2)}" y="${oy.toFixed(2)}" width="${o.toFixed(2)}" height="${o.toFixed(2)}" rx="${rO}" fill="${fgColor}"/>`,
      `<rect x="${(ox + cell).toFixed(2)}" y="${(oy + cell).toFixed(2)}" width="${i.toFixed(2)}" height="${i.toFixed(2)}" rx="${rI}" fill="${bgColor}"/>`,
      `<rect x="${(ox + cell * 2).toFixed(2)}" y="${(oy + cell * 2).toFixed(2)}" width="${c.toFixed(2)}" height="${c.toFixed(2)}" rx="${rC}" fill="${fgColor}"/>`
    ].join('');
  }

  function renderToSvgString(qr, options, logoDataUri) {
    const opts = Object.assign({
      size: 640,
      margin: 4,
      fgColor: '#143B3E',
      bgColor: '#FFFFFF',
      dotStyle: 'rounded',
      cornerStyle: 'rounded',
      frameStyle: 'none',
      caption: '',
      subcaption: '',
      logoPreset: 'none'
    }, options);

    const layout = computeLayout(opts);
    const n = qr.size;
    const margin = Number(opts.margin ?? 4);
    const totalCells = n + margin * 2;
    const cell = layout.qrSize / totalCells;
    const originX = layout.qrX + margin * cell;
    const originY = layout.qrY + margin * cell;

    const showLogo = Boolean(logoDataUri);
    const excl = getLogoExclusionRect(n, showLogo);

    const parts = [];
    parts.push(`<svg xmlns="http://www.w3.org/2000/svg" width="${layout.width}" height="${layout.height}" viewBox="0 0 ${layout.width} ${layout.height}">`);

    // Frame background
    const fontFamily = `'Noto Sans TC', 'PingFang HK', 'Microsoft JhengHei', sans-serif`;
    if (layout.frameStyle === 'none') {
      parts.push(`<rect width="${layout.width}" height="${layout.height}" fill="${opts.bgColor}"/>`);
    } else if (layout.frameStyle === 'bottom-pill') {
      const r = Math.round(layout.qrSize * 0.05);
      const pillW = layout.qrSize * 0.86;
      const pillH = layout.footerH * 0.72;
      const pillX = (layout.width - pillW) / 2;
      const pillY = layout.qrY + layout.qrSize + (layout.footerH - pillH) / 2 + layout.pad * 0.15;
      parts.push(`<rect x="1" y="1" width="${layout.width - 2}" height="${layout.height - 2}" rx="${r}" fill="${opts.bgColor}" stroke="rgba(20,59,62,0.16)" stroke-width="2"/>`);
      parts.push(`<rect x="${pillX.toFixed(1)}" y="${pillY.toFixed(1)}" width="${pillW.toFixed(1)}" height="${pillH.toFixed(1)}" rx="${(pillH / 2).toFixed(1)}" fill="${opts.fgColor}"/>`);
      parts.push(`<text x="${layout.width / 2}" y="${(pillY + pillH / 2 + 2).toFixed(1)}" text-anchor="middle" dominant-baseline="middle" fill="#FFFFFF" font-family="${fontFamily}" font-size="${Math.round(pillH * 0.44)}" font-weight="700">${escapeXml(layout.caption)}</text>`);
    } else if (layout.frameStyle === 'card') {
      const r = Math.round(layout.qrSize * 0.055);
      const textStartY = layout.qrY + layout.qrSize + layout.pad * 0.55;
      parts.push(`<rect x="1" y="1" width="${layout.width - 2}" height="${layout.height - 2}" rx="${r}" fill="#FFFFFF" stroke="rgba(20,59,62,0.16)" stroke-width="2"/>`);
      parts.push(`<rect x="${layout.qrX}" y="${layout.qrY}" width="${layout.qrSize}" height="${layout.qrSize}" rx="${Math.round(layout.qrSize * 0.035)}" fill="${opts.bgColor}"/>`);
      parts.push(`<text x="${layout.width / 2}" y="${Math.round(textStartY + layout.qrSize * 0.048)}" text-anchor="middle" fill="#182A2C" font-family="${fontFamily}" font-size="${Math.round(layout.qrSize * 0.058)}" font-weight="700">${escapeXml(layout.caption)}</text>`);
      if (layout.subcaption) {
        parts.push(`<text x="${layout.width / 2}" y="${Math.round(textStartY + layout.qrSize * 0.125)}" text-anchor="middle" fill="#5D6E70" font-family="${fontFamily}" font-size="${Math.round(layout.qrSize * 0.038)}" font-weight="500">${escapeXml(layout.subcaption)}</text>`);
      }
    } else if (layout.frameStyle === 'poster') {
      const r = Math.round(layout.qrSize * 0.05);
      parts.push(`<defs><clipPath id="posterClip"><rect width="${layout.width}" height="${layout.height}" rx="${r}"/></clipPath></defs>`);
      parts.push(`<g clip-path="url(#posterClip)"><rect width="${layout.width}" height="${layout.height}" fill="#FFFFFF"/><rect width="${layout.width}" height="${layout.headerH}" fill="${opts.fgColor}"/></g>`);
      parts.push(`<rect x="1" y="1" width="${layout.width - 2}" height="${layout.height - 2}" rx="${r}" fill="none" stroke="rgba(20,59,62,0.16)" stroke-width="2"/>`);
      parts.push(`<text x="${layout.width / 2}" y="${Math.round(layout.headerH / 2 + 2)}" text-anchor="middle" dominant-baseline="middle" fill="#FFFFFF" font-family="${fontFamily}" font-size="${Math.round(layout.qrSize * 0.068)}" font-weight="700">${escapeXml(layout.caption)}</text>`);
      parts.push(`<rect x="${layout.qrX}" y="${layout.qrY}" width="${layout.qrSize}" height="${layout.qrSize}" rx="${Math.round(layout.qrSize * 0.03)}" fill="${opts.bgColor}"/>`);
      parts.push(`<text x="${layout.width / 2}" y="${Math.round(layout.qrY + layout.qrSize + layout.pad + layout.footerH * 0.38)}" text-anchor="middle" fill="#516365" font-family="${fontFamily}" font-size="${Math.round(layout.qrSize * 0.037)}" font-weight="500">${escapeXml(layout.subcaption)}</text>`);
    }

    // Finder eyes
    parts.push(buildFinderSvg(originX, originY, cell, opts.cornerStyle, opts.fgColor, opts.bgColor));
    parts.push(buildFinderSvg(originX + (n - 7) * cell, originY, cell, opts.cornerStyle, opts.fgColor, opts.bgColor));
    parts.push(buildFinderSvg(originX, originY + (n - 7) * cell, cell, opts.cornerStyle, opts.fgColor, opts.bgColor));

    // Data modules
    const modParts = [];
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) {
        if (!qr.getModule(x, y)) continue;
        if (isFinderModule(x, y, n)) continue;
        if (excl && x >= excl.start && x <= excl.end && y >= excl.start && y <= excl.end) continue;

        const px = originX + x * cell;
        const py = originY + y * cell;

        if (opts.dotStyle === 'square') {
          modParts.push(`<rect x="${px.toFixed(2)}" y="${py.toFixed(2)}" width="${(cell + 0.15).toFixed(2)}" height="${(cell + 0.15).toFixed(2)}"/>`);
        } else if (opts.dotStyle === 'dots') {
          modParts.push(`<circle cx="${(px + cell / 2).toFixed(2)}" cy="${(py + cell / 2).toFixed(2)}" r="${(cell * 0.43).toFixed(2)}"/>`);
        } else {
          const inset = opts.dotStyle === 'rounded' ? cell * 0.06 : 0;
          const rx = opts.dotStyle === 'rounded' ? cell * 0.32 : cell * 0.25;
          modParts.push(`<rect x="${(px + inset).toFixed(2)}" y="${(py + inset).toFixed(2)}" width="${(cell - inset * 2 + (inset ? 0 : 0.15)).toFixed(2)}" height="${(cell - inset * 2 + (inset ? 0 : 0.15)).toFixed(2)}" rx="${rx.toFixed(2)}"/>`);
        }
      }
    }
    parts.push(`<g fill="${opts.fgColor}">${modParts.join('')}</g>`);

    // Logo
    if (showLogo && excl) {
      const boxX = originX + excl.start * cell;
      const boxY = originY + excl.start * cell;
      const boxSize = excl.span * cell;
      const pad = boxSize * 0.1;
      const imgSize = boxSize - pad * 2;
      parts.push(`<rect x="${boxX.toFixed(2)}" y="${boxY.toFixed(2)}" width="${boxSize.toFixed(2)}" height="${boxSize.toFixed(2)}" rx="${(boxSize * 0.24).toFixed(2)}" fill="${opts.bgColor}"/>`);
      parts.push(`<image x="${(boxX + pad).toFixed(2)}" y="${(boxY + pad).toFixed(2)}" width="${imgSize.toFixed(2)}" height="${imgSize.toFixed(2)}" href="${logoDataUri}" preserveAspectRatio="xMidYMid meet"/>`);
    }

    parts.push('</svg>');
    return parts.join('');
  }

  root.QrRenderer = {
    LOGO_PRESETS,
    getContrastRatio,
    buildPresetSvgDataUri,
    renderToCanvas,
    renderToSvgString
  };
})(window);
