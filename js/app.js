/**
 * QR Code Studio — Main Interactive Controller
 */
(function () {
  'use strict';

  const { QrCode } = window.QrCodeGen;
  const { LOGO_PRESETS, getContrastRatio, buildPresetSvgDataUri, renderToCanvas, renderToSvgString } = window.QrRenderer;
  const { TOOLS, getToolById } = window.QrTools;

  const STORAGE_KEY = 'qr_code_studio_history_v1';
  const MAX_HISTORY = 24;

  const COLOR_PRESETS = [
    { name: '經典墨綠', fg: '#143B3E', bg: '#FFFFFF' },
    { name: '純黑經典', fg: '#111827', bg: '#FFFFFF' },
    { name: '深海藍', fg: '#1E40AF', bg: '#FFFFFF' },
    { name: '暖酒紅', fg: '#9F1239', bg: '#FFFFFF' },
    { name: '清新薄荷', fg: '#0F6B5E', bg: '#F2FBF7' },
    { name: '典雅深紫', fg: '#5B21B6', bg: '#FFFFFF' }
  ];

  const DEFAULT_STYLE = {
    fgColor: '#143B3E',
    bgColor: '#FFFFFF',
    dotStyle: 'rounded',
    cornerStyle: 'rounded',
    logoPreset: 'none',
    customLogoDataUri: '',
    customLogoName: '',
    frameStyle: 'none',
    caption: '',
    subcaption: '',
    ecc: 'M',
    margin: 4,
    exportSize: 1024
  };

  // Application State
  const state = {
    activeToolId: 'url',
    formValuesByTool: {
      url: { url: 'https://www.example.hk' }
    },
    style: { ...DEFAULT_STYLE },
    currentQr: null,
    currentPayload: '',
    history: []
  };

  const logoImageCache = new Map();
  let toastTimer = null;

  // DOM References
  const el = {
    menuBtn: document.getElementById('menuBtn'),
    historyBtn: document.getElementById('historyBtn'),
    historyCount: document.getElementById('historyCount'),
    helpBtn: document.getElementById('helpBtn'),
    toolSearch: document.getElementById('toolSearch'),
    clearSearchBtn: document.getElementById('clearSearchBtn'),
    searchResultHint: document.getElementById('searchResultHint'),
    categoryBasic: document.getElementById('categoryBasic'),
    categoryDaily: document.getElementById('categoryDaily'),
    basicToolsGrid: document.getElementById('basicToolsGrid'),
    dailyToolsGrid: document.getElementById('dailyToolsGrid'),
    noToolMatch: document.getElementById('noToolMatch'),
    noMatchKeyword: document.getElementById('noMatchKeyword'),
    resetSearchBtn: document.getElementById('resetSearchBtn'),
    startBtn: document.getElementById('startBtn'),
    sampleQuickBtn: document.getElementById('sampleQuickBtn'),
    workspace: document.getElementById('workspace'),

    editorIconBadge: document.getElementById('editorIconBadge'),
    editorTitle: document.getElementById('editorTitle'),
    editorSubtitle: document.getElementById('editorSubtitle'),
    toolTipBox: document.getElementById('toolTipBox'),
    toolForm: document.getElementById('toolForm'),
    fillSampleBtn: document.getElementById('fillSampleBtn'),
    clearFormBtn: document.getElementById('clearFormBtn'),

    resetStyleBtn: document.getElementById('resetStyleBtn'),
    colorPresets: document.getElementById('colorPresets'),
    fgColorInput: document.getElementById('fgColorInput'),
    fgColorText: document.getElementById('fgColorText'),
    bgColorInput: document.getElementById('bgColorInput'),
    bgColorText: document.getElementById('bgColorText'),
    contrastAlert: document.getElementById('contrastAlert'),
    dotStyleOptions: document.getElementById('dotStyleOptions'),
    cornerStyleOptions: document.getElementById('cornerStyleOptions'),
    logoPresetGrid: document.getElementById('logoPresetGrid'),
    customLogoInput: document.getElementById('customLogoInput'),
    uploadLogoLabel: document.getElementById('uploadLogoLabel'),
    removeLogoBtn: document.getElementById('removeLogoBtn'),
    frameStyleOptions: document.getElementById('frameStyleOptions'),
    captionFields: document.getElementById('captionFields'),
    frameCaptionInput: document.getElementById('frameCaptionInput'),
    frameSubcaptionInput: document.getElementById('frameSubcaptionInput'),
    subcaptionFieldGroup: document.getElementById('subcaptionFieldGroup'),
    captionQuickChips: document.getElementById('captionQuickChips'),
    eccSelect: document.getElementById('eccSelect'),
    exportSizeSelect: document.getElementById('exportSizeSelect'),
    marginRange: document.getElementById('marginRange'),
    marginValue: document.getElementById('marginValue'),

    previewStatus: document.getElementById('previewStatus'),
    previewEmpty: document.getElementById('previewEmpty'),
    qrCanvas: document.getElementById('qrCanvas'),
    previewError: document.getElementById('previewError'),
    metaVersion: document.getElementById('metaVersion'),
    metaEcc: document.getElementById('metaEcc'),
    metaLength: document.getElementById('metaLength'),
    togglePayloadBtn: document.getElementById('togglePayloadBtn'),
    payloadDrawer: document.getElementById('payloadDrawer'),
    payloadText: document.getElementById('payloadText'),
    copyPayloadBtn: document.getElementById('copyPayloadBtn'),

    downloadPngBtn: document.getElementById('downloadPngBtn'),
    downloadSvgBtn: document.getElementById('downloadSvgBtn'),
    copyImgBtn: document.getElementById('copyImgBtn'),
    printBtn: document.getElementById('printBtn'),
    saveHistoryBtn: document.getElementById('saveHistoryBtn'),

    drawerBackdrop: document.getElementById('drawerBackdrop'),
    sideDrawer: document.getElementById('sideDrawer'),
    closeDrawerBtn: document.getElementById('closeDrawerBtn'),
    historyList: document.getElementById('historyList'),
    clearHistoryBtn: document.getElementById('clearHistoryBtn'),
    drawerToolList: document.getElementById('drawerToolList'),

    helpModal: document.getElementById('helpModal'),
    helpModalBackdrop: document.getElementById('helpModalBackdrop'),
    closeHelpBtn: document.getElementById('closeHelpBtn'),
    closeHelpConfirmBtn: document.getElementById('closeHelpConfirmBtn'),
    toast: document.getElementById('toast')
  };

  function showToast(msg) {
    el.toast.textContent = msg;
    el.toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      el.toast.classList.remove('show');
    }, 2400);
  }

  function loadImage(dataUri) {
    if (!dataUri) return Promise.resolve(null);
    if (logoImageCache.has(dataUri)) {
      return Promise.resolve(logoImageCache.get(dataUri));
    }
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        logoImageCache.set(dataUri, img);
        resolve(img);
      };
      img.onerror = () => resolve(null);
      img.src = dataUri;
    });
  }

  function getActiveLogoDataUri() {
    if (state.style.customLogoDataUri) return state.style.customLogoDataUri;
    if (state.style.logoPreset && state.style.logoPreset !== 'none') {
      return buildPresetSvgDataUri(state.style.logoPreset);
    }
    return '';
  }

  // ==================== Tool Cards & Drawer List ====================
  function renderToolCards(filterText = '') {
    const q = filterText.trim().toLowerCase();
    const matches = (t) => {
      if (!q) return true;
      const hay = `${t.name} ${t.id} ${t.keywords} ${t.subtitle}`.toLowerCase();
      return hay.includes(q);
    };

    const basicTools = TOOLS.filter((t) => t.category === 'basic' && matches(t));
    const dailyTools = TOOLS.filter((t) => t.category === 'daily' && matches(t));

    el.basicToolsGrid.innerHTML = '';
    el.dailyToolsGrid.innerHTML = '';

    const buildCard = (tool) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'tool-card' + (tool.id === state.activeToolId ? ' active' : '');
      btn.setAttribute('role', 'tab');
      btn.setAttribute('aria-selected', String(tool.id === state.activeToolId));
      btn.dataset.toolId = tool.id;
      btn.innerHTML = `
        <span class="tool-icon-badge" style="background:${tool.badgeBg};color:${tool.badgeColor};">${tool.icon}</span>
        <span class="tool-card-label">${tool.name}</span>
      `;
      btn.addEventListener('click', () => selectTool(tool.id, { scrollToWorkspace: false }));
      return btn;
    };

    basicTools.forEach((t) => el.basicToolsGrid.appendChild(buildCard(t)));
    dailyTools.forEach((t) => el.dailyToolsGrid.appendChild(buildCard(t)));

    el.categoryBasic.classList.toggle('hidden', basicTools.length === 0);
    el.categoryDaily.classList.toggle('hidden', dailyTools.length === 0);

    const totalMatches = basicTools.length + dailyTools.length;
    el.noToolMatch.classList.toggle('hidden', totalMatches > 0);
    el.noMatchKeyword.textContent = filterText.trim();

    if (q) {
      el.searchResultHint.textContent = `搵到 ${totalMatches} 個相符工具`;
      el.searchResultHint.classList.remove('hidden');
    } else {
      el.searchResultHint.classList.add('hidden');
    }

    return [...basicTools, ...dailyTools];
  }

  function renderDrawerTools() {
    el.drawerToolList.innerHTML = '';
    TOOLS.forEach((tool) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'drawer-tool-btn' + (tool.id === state.activeToolId ? ' active' : '');
      btn.innerHTML = `
        <span class="tool-icon-badge" style="background:${tool.badgeBg};color:${tool.badgeColor};">${tool.icon}</span>
        <span>${tool.name}</span>
      `;
      btn.addEventListener('click', () => {
        selectTool(tool.id, { scrollToWorkspace: true });
        closeDrawer();
      });
      el.drawerToolList.appendChild(btn);
    });
  }

  // ==================== Dynamic Form Rendering ====================
  function getToolValues(toolId) {
    if (!state.formValuesByTool[toolId]) {
      const tool = getToolById(toolId);
      const defaults = {};
      tool.fields.forEach((f) => {
        if (f.phoneRow && f.defaultCode) defaults[f.codeName] = f.defaultCode;
        if (f.type === 'select' && f.options?.length) defaults[f.name] = f.options[0].value;
        if (f.row) {
          f.row.forEach((sf) => {
            if (sf.type === 'select' && sf.options?.length) defaults[sf.name] = sf.options[0].value;
          });
        }
      });
      state.formValuesByTool[toolId] = defaults;
    }
    return state.formValuesByTool[toolId];
  }

  function createInputElement(field, values) {
    const group = document.createElement('div');
    group.className = 'field-group';

    if (field.type === 'checkbox') {
      const label = document.createElement('label');
      label.className = 'checkbox-row';
      const input = document.createElement('input');
      input.type = 'checkbox';
      input.checked = Boolean(values[field.name]);
      input.addEventListener('change', () => {
        values[field.name] = input.checked;
        updateQrPreview();
      });
      label.appendChild(input);
      const span = document.createElement('span');
      span.textContent = field.label;
      label.appendChild(span);
      group.appendChild(label);
      return group;
    }

    const label = document.createElement('label');
    label.className = 'field-label';
    label.htmlFor = `field_${field.name}`;
    label.innerHTML = `<span>${field.label}${field.required ? '<span class="field-req">*</span>' : ''}</span>`;
    group.appendChild(label);

    let input;
    if (field.type === 'textarea') {
      input = document.createElement('textarea');
      input.rows = 3;
      input.value = values[field.name] || '';
    } else if (field.type === 'select') {
      input = document.createElement('select');
      (field.options || []).forEach((opt) => {
        const o = document.createElement('option');
        o.value = opt.value;
        o.textContent = opt.label;
        input.appendChild(o);
      });
      input.value = values[field.name] || (field.options?.[0]?.value || '');
    } else {
      input = document.createElement('input');
      input.type = field.type || 'text';
      input.value = values[field.name] || '';
    }

    input.id = `field_${field.name}`;
    if (field.placeholder) input.placeholder = field.placeholder;
    if (field.required) input.required = true;

    const eventType = field.type === 'select' ? 'change' : 'input';
    input.addEventListener(eventType, () => {
      values[field.name] = input.value;
      updateQrPreview();
    });

    group.appendChild(input);

    if (field.hint) {
      const hint = document.createElement('p');
      hint.className = 'field-hint';
      hint.textContent = field.hint;
      group.appendChild(hint);
    }

    return group;
  }

  function renderToolForm() {
    const tool = getToolById(state.activeToolId);
    const values = getToolValues(tool.id);

    el.editorIconBadge.style.background = tool.badgeBg;
    el.editorIconBadge.style.color = tool.badgeColor;
    el.editorIconBadge.innerHTML = tool.icon;
    el.editorTitle.textContent = tool.name;
    el.editorSubtitle.textContent = tool.subtitle;

    if (tool.tip) {
      el.toolTipBox.innerHTML = `
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;margin-top:2px;">
          <circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/>
        </svg>
        <span>${tool.tip}</span>
      `;
      el.toolTipBox.classList.remove('hidden');
    } else {
      el.toolTipBox.classList.add('hidden');
    }

    el.toolForm.innerHTML = '';

    tool.fields.forEach((field) => {
      if (field.row) {
        const rowDiv = document.createElement('div');
        rowDiv.className = 'form-row-2';
        field.row.forEach((sf) => rowDiv.appendChild(createInputElement(sf, values)));
        el.toolForm.appendChild(rowDiv);
      } else if (field.phoneRow) {
        const wrap = document.createElement('div');
        wrap.className = 'field-group';
        const lbl = document.createElement('label');
        lbl.className = 'field-label';
        lbl.htmlFor = `field_${field.numName}`;
        lbl.innerHTML = `<span>${field.label}<span class="field-req">*</span></span>`;
        wrap.appendChild(lbl);

        const row = document.createElement('div');
        row.className = 'form-row-3';

        const codeInput = document.createElement('input');
        codeInput.type = 'text';
        codeInput.value = values[field.codeName] ?? field.defaultCode ?? '+852';
        codeInput.placeholder = '+852';
        codeInput.setAttribute('aria-label', '區號');
        codeInput.addEventListener('input', () => {
          values[field.codeName] = codeInput.value;
          updateQrPreview();
        });

        const numInput = document.createElement('input');
        numInput.type = 'tel';
        numInput.id = `field_${field.numName}`;
        numInput.value = values[field.numName] || '';
        numInput.placeholder = field.placeholder || '9123 4567';
        numInput.addEventListener('input', () => {
          values[field.numName] = numInput.value;
          updateQrPreview();
        });

        row.appendChild(codeInput);
        row.appendChild(numInput);
        wrap.appendChild(row);
        el.toolForm.appendChild(wrap);
      } else {
        el.toolForm.appendChild(createInputElement(field, values));
      }
    });
  }

  function selectTool(toolId, options = {}) {
    state.activeToolId = toolId;
    renderToolCards(el.toolSearch.value);
    renderDrawerTools();
    renderToolForm();
    updateQrPreview();

    if (options.scrollToWorkspace) {
      el.workspace.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  // ==================== Style Controls ====================
  function renderColorPresets() {
    el.colorPresets.innerHTML = '';
    COLOR_PRESETS.forEach((p) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      const isActive =
        state.style.fgColor.toUpperCase() === p.fg.toUpperCase() &&
        state.style.bgColor.toUpperCase() === p.bg.toUpperCase();
      btn.className = 'color-preset-btn' + (isActive ? ' active' : '');
      btn.innerHTML = `<span class="swatch-dot" style="background:${p.fg};"></span><span>${p.name}</span>`;
      btn.addEventListener('click', () => {
        state.style.fgColor = p.fg;
        state.style.bgColor = p.bg;
        syncStyleControlsToUI();
        updateQrPreview();
      });
      el.colorPresets.appendChild(btn);
    });
  }

  function renderLogoPresets() {
    el.logoPresetGrid.innerHTML = '';
    Object.entries(LOGO_PRESETS).forEach(([key, item]) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      const isActive = !state.style.customLogoDataUri && state.style.logoPreset === key;
      btn.className = 'logo-preset-item' + (isActive ? ' active' : '');
      const thumbHtml = key === 'none'
        ? `<span class="logo-thumb" style="background:#f2f1ec;color:#7e8a8c;">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="12" cy="12" r="9"/><line x1="5.6" y1="5.6" x2="18.4" y2="18.4"/></svg>
           </span>`
        : `<span class="logo-thumb" style="background:${item.bg};color:${item.color};">
            <svg width="16" height="16" viewBox="0 0 24 24">${item.paths}</svg>
           </span>`;
      btn.innerHTML = `${thumbHtml}<span>${item.label}</span>`;
      btn.addEventListener('click', () => {
        state.style.logoPreset = key;
        state.style.customLogoDataUri = '';
        state.style.customLogoName = '';
        if (key !== 'none' && state.style.ecc !== 'H') {
          state.style.ecc = 'H';
          showToast('已自動切換為 H 級高容錯，確保加入圖示後易於掃描');
        }
        syncStyleControlsToUI();
        updateQrPreview();
      });
      el.logoPresetGrid.appendChild(btn);
    });
  }

  function syncStyleControlsToUI() {
    el.fgColorInput.value = state.style.fgColor;
    el.fgColorText.value = state.style.fgColor.toUpperCase();
    el.bgColorInput.value = state.style.bgColor;
    el.bgColorText.value = state.style.bgColor.toUpperCase();
    renderColorPresets();

    el.dotStyleOptions.querySelectorAll('.seg-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.dot === state.style.dotStyle);
    });
    el.cornerStyleOptions.querySelectorAll('.seg-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.corner === state.style.cornerStyle);
    });
    el.frameStyleOptions.querySelectorAll('.seg-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.frame === state.style.frameStyle);
    });

    const hasFrame = state.style.frameStyle !== 'none';
    el.captionFields.classList.toggle('hidden', !hasFrame);
    el.subcaptionFieldGroup.classList.toggle('hidden', state.style.frameStyle === 'bottom-pill');
    el.frameCaptionInput.value = state.style.caption;
    el.frameSubcaptionInput.value = state.style.subcaption;

    el.eccSelect.value = state.style.ecc;
    el.exportSizeSelect.value = String(state.style.exportSize);
    el.marginRange.value = String(state.style.margin);
    el.marginValue.textContent = String(state.style.margin);

    renderLogoPresets();
    if (state.style.customLogoDataUri) {
      el.uploadLogoLabel.textContent = `已上傳：${state.style.customLogoName || '自訂圖片'}`;
      el.removeLogoBtn.classList.remove('hidden');
    } else {
      el.uploadLogoLabel.textContent = '點擊選擇圖片上傳';
      el.removeLogoBtn.classList.add('hidden');
    }
  }

  // ==================== Core QR Generation & Preview ====================
  function setExportButtonsEnabled(enabled) {
    el.downloadPngBtn.disabled = !enabled;
    el.downloadSvgBtn.disabled = !enabled;
    el.copyImgBtn.disabled = !enabled;
    el.printBtn.disabled = !enabled;
    el.saveHistoryBtn.disabled = !enabled;
  }

  async function updateQrPreview() {
    const tool = getToolById(state.activeToolId);
    const values = getToolValues(tool.id);
    const payload = tool.build(values);

    state.currentPayload = payload;
    el.payloadText.textContent = payload || '（尚未輸入內容）';
    el.metaLength.textContent = String(payload.length);

    // Check contrast
    const contrast = getContrastRatio(state.style.fgColor, state.style.bgColor);
    const lowContrast = contrast < 3.0;
    if (lowContrast) {
      el.contrastAlert.textContent = `⚠️ 前景同背景對比度偏低（${contrast.toFixed(1)}:1），部分手機鏡頭可能難以掃描，建議調深前景色或使用淺色背景。`;
      el.contrastAlert.classList.remove('hidden');
    } else {
      el.contrastAlert.classList.add('hidden');
    }

    if (!payload) {
      state.currentQr = null;
      el.qrCanvas.classList.add('hidden');
      el.previewEmpty.classList.remove('hidden');
      el.previewError.classList.add('hidden');
      el.previewStatus.textContent = '等待輸入';
      el.previewStatus.className = 'status-pill status-idle';
      el.metaVersion.textContent = '—';
      el.metaEcc.textContent = '—';
      setExportButtonsEnabled(false);
      return;
    }

    const activeLogoUri = getActiveLogoDataUri();
    const effectiveEcc = activeLogoUri ? 'H' : state.style.ecc;

    try {
      const qr = QrCode.encodeText(payload, effectiveEcc, false);
      state.currentQr = qr;

      const logoImg = await loadImage(activeLogoUri);
      const captionFallback = state.style.caption || tool.defaultCaption || '掃描開啟';

      renderToCanvas(el.qrCanvas, qr, {
        size: 640,
        margin: state.style.margin,
        fgColor: state.style.fgColor,
        bgColor: state.style.bgColor,
        dotStyle: state.style.dotStyle,
        cornerStyle: state.style.cornerStyle,
        frameStyle: state.style.frameStyle,
        caption: captionFallback,
        subcaption: state.style.subcaption,
        logoPreset: state.style.logoPreset,
        customLogoImg: Boolean(logoImg)
      }, logoImg);

      el.qrCanvas.classList.remove('hidden');
      el.previewEmpty.classList.add('hidden');
      el.previewError.classList.add('hidden');
      el.metaVersion.textContent = `V${qr.version} (${qr.size}×${qr.size})`;
      el.metaEcc.textContent = `${qr.errorCorrectionLevel.name} 級`;

      if (lowContrast) {
        el.previewStatus.textContent = '對比度偏低';
        el.previewStatus.className = 'status-pill status-warn';
      } else {
        el.previewStatus.textContent = '已就緒・可掃描';
        el.previewStatus.className = 'status-pill status-ready';
      }
      setExportButtonsEnabled(true);
    } catch (err) {
      state.currentQr = null;
      el.qrCanvas.classList.add('hidden');
      el.previewEmpty.classList.add('hidden');
      el.previewError.textContent = err.message || '無法產生 QR Code，請檢查內容長度。';
      el.previewError.classList.remove('hidden');
      el.previewStatus.textContent = '內容過長';
      el.previewStatus.className = 'status-pill status-warn';
      setExportButtonsEnabled(false);
    }
  }

  // ==================== Export Actions ====================
  function buildFilename(ext) {
    const now = new Date();
    const ymd = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`;
    return `qr-${state.activeToolId}-${ymd}.${ext}`;
  }

  async function renderExportCanvas(resolution) {
    if (!state.currentQr) return null;
    const tool = getToolById(state.activeToolId);
    const activeLogoUri = getActiveLogoDataUri();
    const logoImg = await loadImage(activeLogoUri);

    const offscreen = document.createElement('canvas');
    renderToCanvas(offscreen, state.currentQr, {
      size: resolution,
      margin: state.style.margin,
      fgColor: state.style.fgColor,
      bgColor: state.style.bgColor,
      dotStyle: state.style.dotStyle,
      cornerStyle: state.style.cornerStyle,
      frameStyle: state.style.frameStyle,
      caption: state.style.caption || tool.defaultCaption || '掃描開啟',
      subcaption: state.style.subcaption,
      logoPreset: state.style.logoPreset,
      customLogoImg: Boolean(logoImg)
    }, logoImg);
    return offscreen;
  }

  async function handleDownloadPng() {
    if (!state.currentQr) return;
    const res = Number(state.style.exportSize) || 1024;
    const canvas = await renderExportCanvas(res);
    const link = document.createElement('a');
    link.download = buildFilename('png');
    link.href = canvas.toDataURL('image/png');
    link.click();
    showToast(`已下載 ${res}px 高清 PNG`);
  }

  function handleDownloadSvg() {
    if (!state.currentQr) return;
    const tool = getToolById(state.activeToolId);
    const activeLogoUri = getActiveLogoDataUri();
    const svgStr = renderToSvgString(state.currentQr, {
      size: 800,
      margin: state.style.margin,
      fgColor: state.style.fgColor,
      bgColor: state.style.bgColor,
      dotStyle: state.style.dotStyle,
      cornerStyle: state.style.cornerStyle,
      frameStyle: state.style.frameStyle,
      caption: state.style.caption || tool.defaultCaption || '掃描開啟',
      subcaption: state.style.subcaption,
      logoPreset: state.style.logoPreset
    }, activeLogoUri);

    const blob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.download = buildFilename('svg');
    link.href = url;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast('已下載 SVG 向量圖檔');
  }

  async function handleCopyImage() {
    if (!state.currentQr) return;
    if (!navigator.clipboard || typeof ClipboardItem === 'undefined') {
      showToast('此瀏覽器環境不支援直接複製圖片，請使用下載 PNG');
      return;
    }
    try {
      const canvas = await renderExportCanvas(1024);
      const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
      showToast('已複製 QR Code 圖片到剪貼簿');
    } catch (err) {
      showToast('複製圖片失敗（本機檔案模式可能受權限限制），請改用下載 PNG');
    }
  }

  // ==================== History (localStorage) ====================
  function loadHistory() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      state.history = raw ? JSON.parse(raw) : [];
    } catch {
      state.history = [];
    }
    renderHistoryList();
  }

  function persistHistory() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state.history));
    } catch {
      // Ignore quota errors
    }
    renderHistoryList();
  }

  async function saveCurrentToHistory() {
    if (!state.currentQr || !state.currentPayload) return;
    const tool = getToolById(state.activeToolId);
    const thumbCanvas = await renderExportCanvas(160);
    const thumb = thumbCanvas ? thumbCanvas.toDataURL('image/png') : '';

    const summary = state.style.caption.trim() || state.currentPayload.replace(/\s+/g, ' ').slice(0, 42);
    const entry = {
      id: Date.now().toString(36),
      toolId: tool.id,
      toolName: tool.name,
      summary,
      values: { ...getToolValues(tool.id) },
      style: {
        ...state.style,
        // Avoid bloating localStorage with huge uploaded files
        customLogoDataUri: state.style.customLogoDataUri.length < 40000 ? state.style.customLogoDataUri : ''
      },
      thumb,
      savedAt: new Date().toLocaleString('zh-HK', {
        month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit'
      })
    };

    state.history.unshift(entry);
    if (state.history.length > MAX_HISTORY) state.history.length = MAX_HISTORY;
    persistHistory();
    showToast('已儲存至本機紀錄');
  }

  function renderHistoryList() {
    el.historyCount.textContent = String(state.history.length);
    el.historyList.innerHTML = '';

    if (state.history.length === 0) {
      el.historyList.innerHTML = `
        <div style="text-align:center;padding:34px 12px;color:#828e90;font-size:13.5px;">
          暫時未有儲存紀錄。<br/>製作完 QR Code 後可按「儲存紀錄」方便日後再改。
        </div>
      `;
      return;
    }

    state.history.forEach((item) => {
      const row = document.createElement('div');
      row.className = 'history-item';
      row.innerHTML = `
        <img class="history-thumb" src="${item.thumb}" alt="" />
        <div class="history-info">
          <div class="history-title">${item.summary}</div>
          <div class="history-meta">${item.toolName} • ${item.savedAt}</div>
        </div>
        <button class="history-del" type="button" title="刪除此紀錄" aria-label="刪除此紀錄">×</button>
      `;

      row.addEventListener('click', (e) => {
        if (e.target.closest('.history-del')) return;
        state.formValuesByTool[item.toolId] = { ...item.values };
        state.style = { ...DEFAULT_STYLE, ...item.style };
        syncStyleControlsToUI();
        selectTool(item.toolId, { scrollToWorkspace: true });
        closeDrawer();
        showToast(`已載入「${item.toolName}」紀錄`);
      });

      row.querySelector('.history-del').addEventListener('click', (e) => {
        e.stopPropagation();
        state.history = state.history.filter((h) => h.id !== item.id);
        persistHistory();
        showToast('已刪除該項紀錄');
      });

      el.historyList.appendChild(row);
    });
  }

  // ==================== Drawer & Modal ====================
  function openDrawer(tab = 'history') {
    el.drawerBackdrop.classList.remove('hidden');
    el.sideDrawer.classList.add('open');
    el.sideDrawer.setAttribute('aria-hidden', 'false');
    switchDrawerTab(tab);
  }

  function closeDrawer() {
    el.drawerBackdrop.classList.add('hidden');
    el.sideDrawer.classList.remove('open');
    el.sideDrawer.setAttribute('aria-hidden', 'true');
  }

  function switchDrawerTab(tabName) {
    document.querySelectorAll('.drawer-tab').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.drawerTab === tabName);
    });
    document.getElementById('drawerHistoryPane').classList.toggle('active', tabName === 'history');
    document.getElementById('drawerToolsPane').classList.toggle('active', tabName === 'tools');
  }

  function openHelpModal() {
    el.helpModal.classList.remove('hidden');
  }

  function closeHelpModal() {
    el.helpModal.classList.add('hidden');
  }

  // ==================== Event Binding ====================
  function bindEvents() {
    // Search
    el.toolSearch.addEventListener('input', () => {
      const val = el.toolSearch.value;
      el.clearSearchBtn.classList.toggle('hidden', !val);
      renderToolCards(val);
    });

    el.toolSearch.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        const matched = renderToolCards(el.toolSearch.value);
        if (matched.length > 0) {
          selectTool(matched[0].id, { scrollToWorkspace: true });
        }
      }
    });

    const resetSearch = () => {
      el.toolSearch.value = '';
      el.clearSearchBtn.classList.add('hidden');
      renderToolCards('');
      el.toolSearch.focus();
    };
    el.clearSearchBtn.addEventListener('click', resetSearch);
    el.resetSearchBtn.addEventListener('click', resetSearch);

    // Hero buttons
    el.startBtn.addEventListener('click', () => {
      el.workspace.scrollIntoView({ behavior: 'smooth', block: 'start' });
      const firstInput = el.toolForm.querySelector('input, textarea');
      if (firstInput) setTimeout(() => firstInput.focus(), 350);
    });

    el.sampleQuickBtn.addEventListener('click', () => {
      const tool = getToolById(state.activeToolId);
      state.formValuesByTool[tool.id] = { ...tool.sample };
      renderToolForm();
      updateQrPreview();
      el.workspace.scrollIntoView({ behavior: 'smooth', block: 'start' });
      showToast(`已填入「${tool.name}」示範資料`);
    });

    // Editor quick actions
    el.fillSampleBtn.addEventListener('click', () => {
      const tool = getToolById(state.activeToolId);
      state.formValuesByTool[tool.id] = { ...tool.sample };
      renderToolForm();
      updateQrPreview();
      showToast(`已填入「${tool.name}」範例`);
    });

    el.clearFormBtn.addEventListener('click', () => {
      state.formValuesByTool[state.activeToolId] = {};
      renderToolForm();
      updateQrPreview();
    });

    // Style tabs
    document.querySelectorAll('.style-tab').forEach((tab) => {
      tab.addEventListener('click', () => {
        const target = tab.dataset.styleTab;
        document.querySelectorAll('.style-tab').forEach((t) => t.classList.toggle('active', t === tab));
        document.querySelectorAll('.style-pane').forEach((p) => p.classList.toggle('active', p.dataset.stylePane === target));
      });
    });

    // Color inputs
    const bindColorPair = (picker, textInput, prop) => {
      picker.addEventListener('input', () => {
        state.style[prop] = picker.value;
        textInput.value = picker.value.toUpperCase();
        renderColorPresets();
        updateQrPreview();
      });
      textInput.addEventListener('input', () => {
        const raw = textInput.value.trim();
        if (/^#[0-9a-fA-F]{6}$/.test(raw)) {
          state.style[prop] = raw;
          picker.value = raw;
          renderColorPresets();
          updateQrPreview();
        }
      });
    };
    bindColorPair(el.fgColorInput, el.fgColorText, 'fgColor');
    bindColorPair(el.bgColorInput, el.bgColorText, 'bgColor');

    // Dot & Corner styles
    el.dotStyleOptions.addEventListener('click', (e) => {
      const btn = e.target.closest('.seg-btn');
      if (!btn) return;
      state.style.dotStyle = btn.dataset.dot;
      syncStyleControlsToUI();
      updateQrPreview();
    });

    el.cornerStyleOptions.addEventListener('click', (e) => {
      const btn = e.target.closest('.seg-btn');
      if (!btn) return;
      state.style.cornerStyle = btn.dataset.corner;
      syncStyleControlsToUI();
      updateQrPreview();
    });

    // Frame & Captions
    el.frameStyleOptions.addEventListener('click', (e) => {
      const btn = e.target.closest('.seg-btn');
      if (!btn) return;
      state.style.frameStyle = btn.dataset.frame;
      if (state.style.frameStyle !== 'none' && !state.style.caption) {
        const tool = getToolById(state.activeToolId);
        state.style.caption = tool.defaultCaption || '掃描開啟';
      }
      syncStyleControlsToUI();
      updateQrPreview();
    });

    el.frameCaptionInput.addEventListener('input', () => {
      state.style.caption = el.frameCaptionInput.value;
      updateQrPreview();
    });

    el.frameSubcaptionInput.addEventListener('input', () => {
      state.style.subcaption = el.frameSubcaptionInput.value;
      updateQrPreview();
    });

    el.captionQuickChips.addEventListener('click', (e) => {
      const chip = e.target.closest('.mini-chip');
      if (!chip) return;
      state.style.caption = chip.dataset.caption;
      el.frameCaptionInput.value = state.style.caption;
      updateQrPreview();
    });

    // Custom Logo Upload
    el.customLogoInput.addEventListener('change', () => {
      const file = el.customLogoInput.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        state.style.customLogoDataUri = String(reader.result || '');
        state.style.customLogoName = file.name;
        state.style.logoPreset = 'none';
        state.style.ecc = 'H';
        syncStyleControlsToUI();
        updateQrPreview();
        showToast('已套用自訂中心 Logo（容錯率已自動設為 H 級）');
      };
      reader.readAsDataURL(file);
    });

    el.removeLogoBtn.addEventListener('click', () => {
      state.style.customLogoDataUri = '';
      state.style.customLogoName = '';
      el.customLogoInput.value = '';
      syncStyleControlsToUI();
      updateQrPreview();
    });

    // Advanced settings
    el.eccSelect.addEventListener('change', () => {
      state.style.ecc = el.eccSelect.value;
      updateQrPreview();
    });

    el.exportSizeSelect.addEventListener('change', () => {
      state.style.exportSize = Number(el.exportSizeSelect.value);
    });

    el.marginRange.addEventListener('input', () => {
      state.style.margin = Number(el.marginRange.value);
      el.marginValue.textContent = String(state.style.margin);
      updateQrPreview();
    });

    el.resetStyleBtn.addEventListener('click', () => {
      state.style = { ...DEFAULT_STYLE };
      el.customLogoInput.value = '';
      syncStyleControlsToUI();
      updateQrPreview();
      showToast('已重設為預設外觀');
    });

    // Payload inspection
    el.togglePayloadBtn.addEventListener('click', () => {
      const isHidden = el.payloadDrawer.classList.toggle('hidden');
      el.togglePayloadBtn.textContent = isHidden ? '檢視編碼內容' : '隱藏編碼內容';
    });

    el.copyPayloadBtn.addEventListener('click', async () => {
      if (!state.currentPayload) return;
      try {
        await navigator.clipboard.writeText(state.currentPayload);
        showToast('已複製 QR 編碼字串');
      } catch {
        showToast('未能複製，請手動選取文字複製');
      }
    });

    // Primary & secondary preview actions
    el.downloadPngBtn.addEventListener('click', handleDownloadPng);
    el.downloadSvgBtn.addEventListener('click', handleDownloadSvg);
    el.copyImgBtn.addEventListener('click', handleCopyImage);
    el.printBtn.addEventListener('click', () => window.print());
    el.saveHistoryBtn.addEventListener('click', saveCurrentToHistory);

    // Drawer & Modal
    el.menuBtn.addEventListener('click', () => openDrawer('tools'));
    el.historyBtn.addEventListener('click', () => openDrawer('history'));
    el.closeDrawerBtn.addEventListener('click', closeDrawer);
    el.drawerBackdrop.addEventListener('click', closeDrawer);

    document.querySelectorAll('.drawer-tab').forEach((btn) => {
      btn.addEventListener('click', () => switchDrawerTab(btn.dataset.drawerTab));
    });

    el.clearHistoryBtn.addEventListener('click', () => {
      if (state.history.length === 0) return;
      state.history = [];
      persistHistory();
      showToast('已清除全部本機紀錄');
    });

    el.helpBtn.addEventListener('click', openHelpModal);
    el.closeHelpBtn.addEventListener('click', closeHelpModal);
    el.closeHelpConfirmBtn.addEventListener('click', closeHelpModal);
    el.helpModalBackdrop.addEventListener('click', closeHelpModal);

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeDrawer();
        closeHelpModal();
      }
    });
  }

  // ==================== Initialize ====================
  function init() {
    loadHistory();
    renderToolCards('');
    renderDrawerTools();
    renderToolForm();
    syncStyleControlsToUI();
    bindEvents();
    updateQrPreview();
  }

  init();
})();
