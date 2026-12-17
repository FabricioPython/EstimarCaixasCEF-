(() => {
  'use strict';

  const STORAGE_KEY = 'estimador_caixas_state_v1';
  const DESC_STORAGE_KEY = 'estimador_caixas_descriptions_v1';
  const IS_LOCAL_SERVER =
    ['localhost', '127.0.0.1'].includes(window.location.hostname) ||
    /^(192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(window.location.hostname);

  const CATEGORY_COLORS = {
    'Armários': '#93c5fd',
    'Gaveteiros': '#67e8f9',
    'Estantes': '#fcd34d',
    'Caixas': '#6ee7b7',
    'Extras': '#c4b5fd',
  };

  const FILL_COLORS = {
    100: '#2563eb',
    75: '#0284c7',
    50: '#d97706',
    25: '#64748b',
  };

  const FILL_LABELS = {
    100: 'Cheio',
    75: 'Quase cheio',
    50: 'Meio cheio',
    25: 'Pouco cheio',
  };

  const state = {
    catalog: [],
    agencies: [],
    selectedAgency: null,
    agencyMatches: [],
    agencyHighlightIdx: -1,
    entries: [],
    projectTitle: '',
    activeTab: 'estimate',
    filterCategory: 'Todos',
    sheetOpen: false,
    sheetStep: 'pick', // 'pick' | 'config'
    selectedCatalogId: null,
    draftPercentage: 100,
    draftBoxCount: 2,
    draftUnits: 1,
    draftNote: '',
    lastDisplayedTotal: 0,
    lastDisplayedFardos: 0,
    editingNoteEntryId: null,
  };

  // DOM References
  const $ = (id) => document.getElementById(id);

  const dom = {
    segmentedTabs: document.querySelector('.segmented-tabs'),
    tabBtnEstimate: $('tabBtnEstimate'),
    tabBtnCatalog: $('tabBtnCatalog'),
    tabEstimateCount: $('tabEstimateCount'),
    tabCatalogCount: $('tabCatalogCount'),
    viewEstimate: $('viewEstimate'),
    viewCatalog: $('viewCatalog'),

    agencySearchWrap: $('agencySearchWrap'),
    agencyCgcInput: $('agencyCgcInput'),
    btnClearAgency: $('btnClearAgency'),
    agencyDropdown: $('agencyDropdown'),
    agencyResultCard: $('agencyResultCard'),
    agencyResultCgc: $('agencyResultCgc'),
    agencyResultName: $('agencyResultName'),
    agencyResultAddress: $('agencyResultAddress'),
    btnRemoveAgency: $('btnRemoveAgency'),

    btnCopySummary: $('btnCopySummary'),
    btnPrintSummary: $('btnPrintSummary'),
    btnClearAll: $('btnClearAll'),

    heroTotalBoxes: $('heroTotalBoxes'),
    heroTotalUnit: $('heroTotalUnit'),
    heroTotalFardos: $('heroTotalFardos'),
    heroFardosUnit: $('heroFardosUnit'),
    heroExactNote: $('heroExactNote'),
    statUnitsCount: $('statUnitsCount'),
    statTypesCount: $('statTypesCount'),
    heroBreakdown: $('heroBreakdown'),
    breakdownBar: $('breakdownBar'),
    breakdownLegend: $('breakdownLegend'),

    btnAddObjectMain: $('btnAddObjectMain'),
    btnAddObjectEmpty: $('btnAddObjectEmpty'),
    btnAddObjectDock: $('btnAddObjectDock'),
    dockTotalBoxes: $('dockTotalBoxes'),
    dockTotalUnit: $('dockTotalUnit'),
    dockTotalFardos: $('dockTotalFardos'),

    emptyState: $('emptyState'),
    emptyPreviewStrip: $('emptyPreviewStrip'),
    entriesList: $('entriesList'),
    listSubtitle: $('listSubtitle'),

    catalogFullGrid: $('catalogFullGrid'),

    // Sheet
    addSheetOverlay: $('addSheetOverlay'),
    sheetBackBtn: $('sheetBackBtn'),
    sheetCloseBtn: $('sheetCloseBtn'),
    sheetTitle: $('sheetTitle'),
    sheetSubtitle: $('sheetSubtitle'),
    sheetStepPick: $('sheetStepPick'),
    sheetStepConfig: $('sheetStepConfig'),
    categoryFilterPills: $('categoryFilterPills'),
    pickerGrid: $('pickerGrid'),

    configZoomTrigger: $('configZoomTrigger'),
    configObjImg: $('configObjImg'),
    configObjCat: $('configObjCat'),
    configObjName: $('configObjName'),
    configObjDesc: $('configObjDesc'),
    configPercentBlock: $('configPercentBlock'),
    configPercentGrid: $('configPercentGrid'),
    configDivideBlock: $('configDivideBlock'),
    qtyBlockLabel: $('qtyBlockLabel'),
    qtyBlockHint: $('qtyBlockHint'),
    qtyQuickChips: $('qtyQuickChips'),
    boxQtyMinus: $('boxQtyMinus'),
    boxQtyInput: $('boxQtyInput'),
    boxQtyPlus: $('boxQtyPlus'),
    divideFormulaPreview: $('divideFormulaPreview'),
    configUnitsRow: $('configUnitsRow'),
    unitQtyMinus: $('unitQtyMinus'),
    unitQtyDisplay: $('unitQtyDisplay'),
    unitQtyPlus: $('unitQtyPlus'),
    configCatalogDescInput: $('configCatalogDescInput'),
    configItemNoteInput: $('configItemNoteInput'),
    btnAddAndContinue: $('btnAddAndContinue'),
    btnConfirmAdd: $('btnConfirmAdd'),
    btnConfirmAddText: $('btnConfirmAddText'),

    // Lightbox & Dialogs
    lightboxOverlay: $('lightboxOverlay'),
    lightboxClose: $('lightboxClose'),
    lightboxImg: $('lightboxImg'),
    lightboxTitle: $('lightboxTitle'),
    lightboxDesc: $('lightboxDesc'),

    confirmClearOverlay: $('confirmClearOverlay'),
    btnCancelClear: $('btnCancelClear'),
    btnConfirmClear: $('btnConfirmClear'),

    toastContainer: $('toastContainer'),
  };

  // Utilities
  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatNumber(n) {
    if (Number.isInteger(n)) return String(n);
    return n.toFixed(1).replace('.', ',');
  }

  function boxLabel(n) {
    return n === 1 ? 'caixa' : 'caixas';
  }

  function fardoLabel(n) {
    return n === 1 ? 'fardo' : 'fardos';
  }

  function imageUrl(filename) {
    if (!filename) return '';
    if (filename.startsWith('/')) return filename;
    return `/images/${encodeURIComponent(filename)}`;
  }

  function normalizeText(str) {
    return String(str ?? '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .trim();
  }

  function stripLeadingZeros(str) {
    return str.replace(/^0+(?=\d)/, '');
  }

  const LOWER_WORDS = new Set(['de', 'da', 'do', 'dos', 'das', 'e', 'a', 'o', 'em', 'no', 'na']);
  function titleCasePt(str) {
    if (!str) return '';
    return String(str)
      .trim()
      .split(/\s+/)
      .map((word, idx) => {
        const lower = word.toLowerCase();
        if (lower === 's/n') return 's/n';
        if (idx > 0 && LOWER_WORDS.has(lower)) return lower;
        return lower.charAt(0).toUpperCase() + lower.slice(1);
      })
      .join(' ');
  }

  function formatAgencyAddress(agency) {
    if (!agency) return '';
    let street = String(agency.Logradouro || '').trim();
    street = street
      .replace(/\s+num\s+s\/n\b/i, ', s/n')
      .replace(/\s+num\s+/i, ', nº ');
    street = street
      .split(',')
      .map((part, i) => {
        const trimmed = part.trim();
        if (i === 0) return titleCasePt(trimmed);
        if (/^nº\s+/i.test(trimmed)) return `nº ${trimmed.slice(3).trim().toUpperCase()}`;
        if (/^s\/n$/i.test(trimmed)) return 's/n';
        return titleCasePt(trimmed);
      })
      .join(', ');

    const city = titleCasePt(agency.Municipio || '');
    const uf = (agency.UF || '').toUpperCase();
    const cityUf = city && uf ? `${city} - ${uf}` : city || uf;

    return cityUf ? `${street} — ${cityUf}` : street;
  }

  function searchAgencies(query) {
    const raw = String(query || '').trim();
    if (!raw) return [];

    const norm = normalizeText(raw);
    const digitsOnly = raw.replace(/\D/g, '');
    const isNumericQuery = /^\d+$/.test(raw.replace(/\s+/g, ''));
    const normalizedCgcQuery = digitsOnly ? stripLeadingZeros(digitsOnly) : '';

    const scored = [];
    for (const agency of state.agencies) {
      const cgc = String(agency.CGC || '').trim();
      const cgcNorm = stripLeadingZeros(cgc);
      const nameNorm = normalizeText(agency.Nome);
      const cityNorm = normalizeText(agency.Municipio);
      const streetNorm = normalizeText(agency.Logradouro);

      let score = 0;
      let isExactCgc = false;

      if (normalizedCgcQuery && cgcNorm === normalizedCgcQuery) {
        score = 1000;
        isExactCgc = true;
      } else if (normalizedCgcQuery && cgcNorm.startsWith(normalizedCgcQuery)) {
        score = 800 - Math.abs(cgcNorm.length - normalizedCgcQuery.length);
      } else if (digitsOnly && cgc.includes(digitsOnly)) {
        score = 600;
      } else if (!isNumericQuery && nameNorm.startsWith(norm)) {
        score = 500;
      } else if (!isNumericQuery && nameNorm.includes(norm)) {
        score = 400;
      } else if (!isNumericQuery && (cityNorm.includes(norm) || streetNorm.includes(norm))) {
        score = 250;
      }

      if (score > 0) {
        scored.push({ agency, score, isExactCgc });
      }
    }

    scored.sort((a, b) => b.score - a.score || Number(a.agency.CGC) - Number(b.agency.CGC));
    return scored.slice(0, 10);
  }

  function renderSelectedAgency() {
    const ag = state.selectedAgency;
    if (!ag) {
      dom.agencyResultCard.hidden = true;
      return;
    }

    dom.agencyResultCard.hidden = false;
    dom.agencyResultCgc.textContent = `CGC ${ag.CGC}`;
    dom.agencyResultName.textContent = ag.Nome;
    dom.agencyResultAddress.textContent = formatAgencyAddress(ag);
  }

  function closeAgencyDropdown() {
    dom.agencyDropdown.hidden = true;
    state.agencyHighlightIdx = -1;
  }

  function renderAgencyDropdown(query) {
    const raw = String(query || '').trim();
    if (!raw) {
      state.agencyMatches = [];
      closeAgencyDropdown();
      return;
    }

    const results = searchAgencies(raw);
    state.agencyMatches = results;
    state.agencyHighlightIdx = results.length > 0 ? 0 : -1;

    if (results.length === 0) {
      dom.agencyDropdown.innerHTML = `<div class="agency-dropdown-empty">Nenhuma agência encontrada para "<strong>${escapeHtml(raw)}</strong>".</div>`;
      dom.agencyDropdown.hidden = false;
      return;
    }

    dom.agencyDropdown.innerHTML = results
      .map(({ agency, isExactCgc }, idx) => {
        const addr = formatAgencyAddress(agency);
        const hi = idx === state.agencyHighlightIdx ? 'highlighted' : '';
        const exactTag = isExactCgc ? '<span class="agency-opt-exact">CGC exato</span>' : '';
        return `
          <button type="button" class="agency-opt ${hi}" role="option" data-agency-idx="${idx}">
            <div class="agency-opt-top">
              <span class="agency-opt-cgc">CGC ${escapeHtml(agency.CGC)}</span>
              <span class="agency-opt-name">${escapeHtml(agency.Nome)}</span>
              ${exactTag}
            </div>
            <span class="agency-opt-addr">${escapeHtml(addr)}</span>
          </button>
        `;
      })
      .join('');

    dom.agencyDropdown.hidden = false;
  }

  function selectAgency(agency, { updateInput = true, closeMenu = true, notify = false } = {}) {
    state.selectedAgency = agency || null;
    if (agency && updateInput) {
      dom.agencyCgcInput.value = `${agency.CGC} — ${agency.Nome}`;
      state.projectTitle = dom.agencyCgcInput.value;
    }
    dom.btnClearAgency.hidden = !dom.agencyCgcInput.value.trim();
    renderSelectedAgency();
    if (closeMenu) closeAgencyDropdown();
    persistEstimate();
    if (notify && agency) {
      showToast(`Agência ${agency.Nome} (CGC ${agency.CGC}) selecionada`);
    }
  }

  function clearAgencySelection(focusInput = true) {
    state.selectedAgency = null;
    state.projectTitle = '';
    dom.agencyCgcInput.value = '';
    dom.btnClearAgency.hidden = true;
    renderSelectedAgency();
    closeAgencyDropdown();
    persistEstimate();
    if (focusInput) dom.agencyCgcInput.focus();
  }

  function uid() {
    return `e_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
  }

  function getCatalogItem(id) {
    return state.catalog.find((item) => item.id === id) || null;
  }

  function calculateEntryBoxes(entry) {
    const item = getCatalogItem(entry.catalogId);
    if (!item) return 0;

    if (item.mode === 'divide') {
      const boxCount = Math.max(0, Number(entry.boxCount) || 0);
      return boxCount / (item.divisor || 2);
    }

    if (item.mode === 'unit') {
      const units = Math.max(1, Number(entry.units) || 1);
      return units * (Number(item.boxesPerUnit) || 20);
    }

    const match = item.percentages.find((p) => p.level === entry.percentage) || item.percentages[0];
    const perUnit = match ? match.boxes : 0;
    const units = Math.max(1, Number(entry.units) || 1);
    return perUnit * units;
  }

  function computeTotals() {
    let exactTotal = 0;
    let totalUnits = 0;
    const typeIds = new Set();
    const byCategory = {};

    for (const entry of state.entries) {
      const item = getCatalogItem(entry.catalogId);
      if (!item) continue;
      const boxes = calculateEntryBoxes(entry);
      exactTotal += boxes;
      typeIds.add(item.id);
      totalUnits += item.mode === 'divide' ? (Number(entry.boxCount) || 0) : (Number(entry.units) || 1);
      byCategory[item.category] = (byCategory[item.category] || 0) + boxes;
    }

    // Avoid floating point precision artifacts
    exactTotal = Math.round(exactTotal * 100) / 100;
    const recommendedTotal = Math.ceil(exactTotal);
    const totalFardos = recommendedTotal > 0 ? Math.ceil(recommendedTotal / 20) : 0;

    return {
      exactTotal,
      recommendedTotal,
      totalFardos,
      totalUnits,
      typesCount: typeIds.size,
      byCategory,
    };
  }

  // Toast Notification
  function showToast(message) {
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = message;
    dom.toastContainer.appendChild(el);

    setTimeout(() => {
      el.classList.add('out');
      setTimeout(() => el.remove(), 240);
    }, 2300);
  }

  // Smooth Number Counter Animation
  function animateCounter(el, from, to) {
    if (from === to) {
      el.textContent = String(to);
      return;
    }
    const duration = 260;
    const start = performance.now();
    el.classList.add('pop');
    setTimeout(() => el.classList.remove('pop'), 240);

    function frame(now) {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = Math.round(from + (to - from) * eased);
      el.textContent = String(current);
      if (progress < 1) {
        requestAnimationFrame(frame);
      } else {
        el.textContent = String(to);
      }
    }
    requestAnimationFrame(frame);
  }

  // Persistence (LocalStorage + Node.js API)
  let saveEstimateTimer = null;
  function persistEstimate() {
    const payload = {
      title: state.projectTitle,
      agency: state.selectedAgency,
      entries: state.entries,
    };

    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors
    }

    if (!IS_LOCAL_SERVER) return;

    clearTimeout(saveEstimateTimer);
    saveEstimateTimer = setTimeout(() => {
      fetch('/api/estimate', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      }).catch(() => {});
    }, 280);
  }

  const descTimers = new Map();
  function saveCatalogDescription(id, description, statusEl) {
    const item = getCatalogItem(id);
    if (!item) return;
    item.description = description;

    try {
      const savedMap = JSON.parse(localStorage.getItem(DESC_STORAGE_KEY) || '{}');
      savedMap[id] = description;
      localStorage.setItem(DESC_STORAGE_KEY, JSON.stringify(savedMap));
    } catch {
      // Ignore storage errors
    }

    if (statusEl) {
      statusEl.textContent = 'Salvando...';
      statusEl.classList.remove('saved');
    }

    clearTimeout(descTimers.get(id));
    descTimers.set(
      id,
      setTimeout(async () => {
        if (!IS_LOCAL_SERVER) {
          if (statusEl) {
            statusEl.textContent = description.trim() ? 'Salvo' : 'A definir depois';
            statusEl.classList.toggle('saved', Boolean(description.trim()));
          }
          renderEntries();
          if (state.sheetOpen && state.sheetStep === 'pick') {
            renderPickerGrid();
          }
          return;
        }

        try {
          await fetch(`/api/catalog/${encodeURIComponent(id)}/description`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ description }),
          });
          if (statusEl) {
            statusEl.textContent = description.trim() ? 'Salvo' : 'A definir depois';
            statusEl.classList.toggle('saved', Boolean(description.trim()));
          }
          renderEntries();
          if (state.sheetOpen && state.sheetStep === 'pick') {
            renderPickerGrid();
          }
        } catch {
          if (statusEl) {
            statusEl.textContent = description.trim() ? 'Salvo localmente' : 'A definir depois';
            statusEl.classList.toggle('saved', Boolean(description.trim()));
          }
        }
      }, 360)
    );
  }

  // Rendering: Hero Summary & Dock
  function renderSummary() {
    const { exactTotal, recommendedTotal, totalFardos, totalUnits, typesCount, byCategory } = computeTotals();

    animateCounter(dom.heroTotalBoxes, state.lastDisplayedTotal, recommendedTotal);
    state.lastDisplayedTotal = recommendedTotal;

    animateCounter(dom.heroTotalFardos, state.lastDisplayedFardos, totalFardos);
    state.lastDisplayedFardos = totalFardos;

    dom.heroTotalUnit.textContent = boxLabel(recommendedTotal);
    dom.heroFardosUnit.textContent = fardoLabel(totalFardos);
    dom.dockTotalBoxes.textContent = String(recommendedTotal);
    dom.dockTotalUnit.textContent = recommendedTotal === 1 ? 'caixa' : 'caixas';
    dom.dockTotalFardos.textContent = `· ${totalFardos} ${fardoLabel(totalFardos)}`;

    if (exactTotal !== recommendedTotal) {
      dom.heroExactNote.hidden = false;
      dom.heroExactNote.textContent = `Cálculo exato: ${formatNumber(exactTotal)} caixas (arredondado para cima)`;
    } else {
      dom.heroExactNote.hidden = true;
    }

    dom.statUnitsCount.textContent = String(totalUnits);
    dom.statTypesCount.textContent = String(typesCount);
    dom.tabEstimateCount.textContent = String(state.entries.length);
    dom.tabCatalogCount.textContent = String(state.catalog.length);

    // Breakdown bar
    const categories = Object.entries(byCategory).filter(([, v]) => v > 0);
    if (categories.length > 0 && exactTotal > 0) {
      dom.heroBreakdown.hidden = false;
      dom.breakdownBar.innerHTML = categories
        .map(([cat, val]) => {
          const pct = (val / exactTotal) * 100;
          const color = CATEGORY_COLORS[cat] || '#ffffff';
          return `<div class="breakdown-seg" style="width:${pct.toFixed(2)}%;background:${color}"></div>`;
        })
        .join('');

      dom.breakdownLegend.innerHTML = categories
        .map(([cat, val]) => {
          const color = CATEGORY_COLORS[cat] || '#ffffff';
          return `<span class="legend-item"><span class="legend-dot" style="background:${color}"></span>${escapeHtml(cat)}: <strong>${formatNumber(val)}</strong></span>`;
        })
        .join('');
    } else {
      dom.heroBreakdown.hidden = true;
    }
  }

  // Rendering: Empty Preview Strip
  function renderEmptyPreviewStrip() {
    dom.emptyPreviewStrip.innerHTML = state.catalog
      .slice(0, 5)
      .map(
        (item) => `
        <div class="empty-thumb">
          <img src="${imageUrl(item.image)}" alt="${escapeHtml(item.name)}" loading="lazy">
        </div>`
      )
      .join('');
  }

  // Rendering: Entries List
  function renderEntries() {
    const hasEntries = state.entries.length > 0;
    dom.emptyState.hidden = hasEntries;
    dom.entriesList.hidden = !hasEntries;

    if (!hasEntries) {
      dom.listSubtitle.textContent = 'Adicione os itens do ambiente para calcular';
      dom.entriesList.innerHTML = '';
      return;
    }

    dom.listSubtitle.textContent = `${state.entries.length} ${state.entries.length === 1 ? 'item adicionado' : 'itens adicionados'} — toque no porcentual para ajustar`;

    dom.entriesList.innerHTML = state.entries
      .map((entry) => {
        const item = getCatalogItem(entry.catalogId);
        if (!item) return '';

        const totalBoxes = calculateEntryBoxes(entry);
        const isDivide = item.mode === 'divide';
        const isUnit = item.mode === 'unit';
        const fillPct = isDivide || isUnit ? 100 : entry.percentage;
        const fillColor = isDivide ? '#059669' : isUnit ? '#6366f1' : (FILL_COLORS[entry.percentage] || '#2563eb');
        const descText = item.description
          ? escapeHtml(item.description)
          : '<span style="opacity:.68;font-style:italic">Sem descrição cadastrada</span>';

        let controlsHtml = '';
        if (isDivide) {
          const count = Number(entry.boxCount) || 1;
          controlsHtml = `
            <div class="inline-box-control">
              <div class="inline-formula">
                <strong>${count}</strong> ${count === 1 ? 'Caixa Box' : 'Caixas Box'} ÷ 2 = <strong>${formatNumber(totalBoxes)} ${boxLabel(totalBoxes)}</strong>
              </div>
              <div class="unit-mini-control">
                <button type="button" class="mini-step-btn" data-action="box-minus" data-id="${entry.id}" aria-label="Menos 1 caixa box">−</button>
                <span class="mini-step-val">${count}</span>
                <button type="button" class="mini-step-btn" data-action="box-plus" data-id="${entry.id}" aria-label="Mais 1 caixa box">+</button>
              </div>
            </div>
          `;
        } else if (isUnit) {
          const units = Math.max(1, Number(entry.units) || 1);
          const perUnit = Number(item.boxesPerUnit) || 20;
          controlsHtml = `
            <div class="inline-box-control">
              <div class="inline-formula">
                <strong>${units}</strong> ${units === 1 ? 'unid.' : 'unids.'} × ${perUnit} = <strong>${formatNumber(totalBoxes)} ${boxLabel(totalBoxes)}</strong>
              </div>
              <div class="unit-mini-control">
                <button type="button" class="mini-step-btn" data-action="unit-minus" data-id="${entry.id}" aria-label="Diminuir unidades">−</button>
                <span class="mini-step-val">${units}</span>
                <button type="button" class="mini-step-btn" data-action="unit-plus" data-id="${entry.id}" aria-label="Aumentar unidades">+</button>
              </div>
            </div>
          `;
        } else {
          const colsClass = item.percentages.length === 2 ? 'cols-2' : '';
          controlsHtml = `
            <div class="inline-pct-group ${colsClass}" role="group" aria-label="Porcentual de ocupação">
              ${item.percentages
                .map((p) => {
                  const active = p.level === entry.percentage ? 'active' : '';
                  return `
                    <button
                      type="button"
                      class="pct-chip ${active}"
                      data-action="set-pct"
                      data-id="${entry.id}"
                      data-level="${p.level}"
                      aria-pressed="${p.level === entry.percentage}"
                    >
                      <span class="pct-val">${p.level}%</span>
                      <span class="pct-cx">${p.boxes} cx</span>
                    </button>
                  `;
                })
                .join('')}
            </div>
          `;
        }

        const isEditingNote = state.editingNoteEntryId === entry.id;
        const noteBlock = isEditingNote
          ? `<div style="margin-top:8px;display:flex;gap:6px;">
               <input type="text" class="field-input" style="padding:7px 10px;font-size:0.8rem;" data-note-input="${entry.id}" value="${escapeHtml(entry.note || '')}" placeholder="Ex.: Sala 102, Setor RH..." maxlength="120">
               <button type="button" class="btn-primary" style="padding:7px 12px;font-size:0.78rem;border-radius:10px;" data-action="save-note" data-id="${entry.id}">OK</button>
             </div>`
          : entry.note
            ? `<div class="entry-note-badge">
                 <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>
                 <span>${escapeHtml(entry.note)}</span>
               </div>`
            : '';

        const footerLeft = isDivide
          ? `<span class="unit-mini-control">Regra: Qtd ÷ 2</span>`
          : isUnit
            ? `<span class="unit-mini-control">Unitário: ${Number(item.boxesPerUnit) || 20} caixas</span>`
            : `<div class="unit-mini-control">
               <span>Qtd:</span>
               <button type="button" class="mini-step-btn" data-action="unit-minus" data-id="${entry.id}" aria-label="Diminuir quantidade">−</button>
               <span class="mini-step-val">${entry.units || 1}x</span>
               <button type="button" class="mini-step-btn" data-action="unit-plus" data-id="${entry.id}" aria-label="Aumentar quantidade">+</button>
             </div>`;

        return `
          <article class="entry-card" data-entry-id="${entry.id}">
            <div class="entry-top">
              <button type="button" class="entry-thumb" data-action="zoom-catalog" data-catalog-id="${item.id}" title="Ver foto ampliada">
                <img src="${imageUrl(item.image)}" alt="${escapeHtml(item.name)}" loading="lazy">
              </button>
              <div class="entry-info">
                <div class="entry-title-row">
                  <h3 class="entry-name">${escapeHtml(item.name)}</h3>
                  <div class="entry-box-pill" data-pill-id="${entry.id}">
                    ${formatNumber(totalBoxes)} <span>${boxLabel(totalBoxes)}</span>
                  </div>
                </div>
                <p class="entry-desc">${descText}</p>
                ${noteBlock}
              </div>
            </div>

            <div class="entry-fill-track">
              <div class="entry-fill-bar" style="width:${fillPct}%;background:${fillColor}"></div>
            </div>

            <div class="entry-controls">
              ${controlsHtml}
              <div class="entry-footer">
                ${footerLeft}
                <div class="entry-action-btns">
                  <button type="button" class="ghost-btn" data-action="edit-note" data-id="${entry.id}" title="Adicionar ou editar local/observação">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>
                    <span>Local</span>
                  </button>
                  <button type="button" class="ghost-btn" data-action="duplicate" data-id="${entry.id}" title="Duplicar item">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect width="14" height="14" x="8" y="8" rx="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/></svg>
                  </button>
                  <button type="button" class="ghost-btn danger" data-action="remove" data-id="${entry.id}" title="Remover item">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg>
                  </button>
                </div>
              </div>
            </div>
          </article>
        `;
      })
      .join('');

    if (state.editingNoteEntryId) {
      const input = dom.entriesList.querySelector(`[data-note-input="${state.editingNoteEntryId}"]`);
      if (input) {
        input.focus();
        input.setSelectionRange(input.value.length, input.value.length);
      }
    }
  }

  // Rendering: Catalog Full View (with persistent Description editors)
  function renderCatalogTab() {
    dom.catalogFullGrid.innerHTML = state.catalog
      .map((item) => {
        const ratesHtml =
          item.mode === 'divide'
            ? `<span class="rate-pill">Regra: <strong>Qtd ÷ 2</strong></span>`
            : item.mode === 'unit'
              ? `<span class="rate-pill">Valor unitário: <strong>${Number(item.boxesPerUnit) || 20} caixas</strong></span>`
              : item.percentages
                  .map((p) => `<span class="rate-pill">${p.level}%: <strong>${p.boxes} cx</strong></span>`)
                  .join('');

        const hasDesc = Boolean(item.description && item.description.trim());

        return `
          <article class="catalog-card">
            <div class="catalog-img-stage" data-action="zoom-catalog" data-catalog-id="${item.id}" title="Toque para ampliar">
              <span class="catalog-cat-tag">${escapeHtml(item.category)}</span>
              <button type="button" class="catalog-quick-add" data-action="quick-add-catalog" data-catalog-id="${item.id}">+ Adicionar</button>
              <img src="${imageUrl(item.image)}" alt="${escapeHtml(item.name)}" loading="lazy">
            </div>
            <div class="catalog-card-body">
              <h3 class="catalog-card-name">${escapeHtml(item.name)}</h3>
              <div class="catalog-rates">${ratesHtml}</div>
              <div class="desc-editor-wrap">
                <div class="desc-editor-head">
                  <label for="desc_${item.id}">Descrição do objeto</label>
                  <span class="save-status ${hasDesc ? 'saved' : ''}" id="saveStatus_${item.id}">
                    ${hasDesc ? 'Salvo' : 'A definir depois'}
                  </span>
                </div>
                <textarea
                  id="desc_${item.id}"
                  class="field-textarea"
                  rows="2"
                  maxlength="600"
                  data-catalog-desc="${item.id}"
                  placeholder="Digite aqui a descrição deste objeto (dimensões, detalhes, observações)..."
                >${escapeHtml(item.description || '')}</textarea>
              </div>
            </div>
          </article>
        `;
      })
      .join('');
  }

  // Bottom Sheet: Category Filters & Picker Grid
  function renderCategoryFilters() {
    const cats = ['Todos', ...new Set(state.catalog.map((i) => i.category))];
    dom.categoryFilterPills.innerHTML = cats
      .map(
        (cat) => `
        <button type="button" class="cat-pill ${state.filterCategory === cat ? 'active' : ''}" data-cat="${escapeHtml(cat)}">
          ${escapeHtml(cat)}
        </button>`
      )
      .join('');
  }

  function renderPickerGrid() {
    const filtered =
      state.filterCategory === 'Todos'
        ? state.catalog
        : state.catalog.filter((i) => i.category === state.filterCategory);

    dom.pickerGrid.innerHTML = filtered
      .map((item) => {
        const capText =
          item.mode === 'divide'
            ? 'Quantidade ÷ 2'
            : item.mode === 'unit'
              ? `${Number(item.boxesPerUnit) || 20} caixas / unid.`
              : `Até ${item.percentages[0].boxes} caixas`;

        const descPreview = item.description
          ? escapeHtml(item.description)
          : 'Descrição a definir';

        return `
          <button type="button" class="picker-card" data-pick-id="${item.id}">
            <div class="picker-img-box">
              <img src="${imageUrl(item.image)}" alt="${escapeHtml(item.name)}" loading="lazy">
            </div>
            <span class="picker-card-name">${escapeHtml(item.name)}</span>
            <span class="picker-card-cap">${capText}</span>
            <span class="picker-card-desc">${descPreview}</span>
          </button>
        `;
      })
      .join('');
  }

  // Bottom Sheet: Step 2 Configurator
  function updateConfirmButtonLabel() {
    const item = getCatalogItem(state.selectedCatalogId);
    if (!item) return;

    let boxes = 0;
    if (item.mode === 'divide') {
      boxes = (Math.max(1, state.draftBoxCount) || 1) / (item.divisor || 2);
      dom.divideFormulaPreview.innerHTML = `
        <span>${state.draftBoxCount} ${state.draftBoxCount === 1 ? 'Caixa Box' : 'Caixas Box'}</span>
        <span class="formula-op">÷ 2 =</span>
        <strong>${formatNumber(boxes)} ${boxLabel(boxes)}</strong>
      `;
    } else if (item.mode === 'unit') {
      const qty = Math.max(1, state.draftBoxCount) || 1;
      const perUnit = Number(item.boxesPerUnit) || 20;
      boxes = qty * perUnit;
      dom.divideFormulaPreview.innerHTML = `
        <span>${qty} ${qty === 1 ? 'unidade' : 'unidades'}</span>
        <span class="formula-op">× ${perUnit} =</span>
        <strong>${formatNumber(boxes)} ${boxLabel(boxes)}</strong>
      `;
    } else {
      const match = item.percentages.find((p) => p.level === state.draftPercentage) || item.percentages[0];
      boxes = (match ? match.boxes : 0) * Math.max(1, state.draftUnits);
    }

    dom.btnConfirmAddText.textContent = `Adicionar (+${formatNumber(boxes)} ${boxLabel(boxes)})`;
  }

  function renderConfigStep() {
    const item = getCatalogItem(state.selectedCatalogId);
    if (!item) return;

    const isDivide = item.mode === 'divide';
    const isUnit = item.mode === 'unit';
    const isQtyMode = isDivide || isUnit;

    dom.sheetTitle.textContent = item.name;
    dom.sheetSubtitle.textContent = isDivide
      ? 'Passo 2 de 2 — Informe quantas caixas box existem'
      : isUnit
        ? `Passo 2 de 2 — Informe a quantidade (${Number(item.boxesPerUnit) || 20} caixas cada)`
        : 'Passo 2 de 2 — Clique no porcentual de ocupação';

    dom.configObjImg.src = imageUrl(item.image);
    dom.configObjImg.alt = item.name;
    dom.configObjCat.textContent = item.category;
    dom.configObjName.textContent = item.name;
    dom.configObjDesc.textContent = item.description || 'Descrição padrão ainda não preenchida.';
    dom.configCatalogDescInput.value = item.description || '';
    dom.configItemNoteInput.value = state.draftNote || '';

    dom.configPercentBlock.hidden = isQtyMode;
    dom.configUnitsRow.hidden = isQtyMode;
    dom.configDivideBlock.hidden = !isQtyMode;

    if (isQtyMode) {
      dom.boxQtyInput.value = String(state.draftBoxCount);
      if (isDivide) {
        dom.qtyBlockLabel.textContent = 'Quantidade de Caixas Box';
        dom.qtyBlockHint.textContent = 'Regra: sempre divide por 2';
        dom.qtyQuickChips.innerHTML = [2, 4, 6, 10]
          .map((n) => `<button type="button" class="q-chip" data-add-box="${n}">+${n}</button>`)
          .join('');
      } else {
        const perUnit = Number(item.boxesPerUnit) || 20;
        dom.qtyBlockLabel.textContent = 'Quantidade de unidades';
        dom.qtyBlockHint.textContent = `Valor unitário: ${perUnit} caixas`;
        dom.qtyQuickChips.innerHTML = [1, 2, 3, 5]
          .map((n) => `<button type="button" class="q-chip" data-add-box="${n}">+${n}</button>`)
          .join('');
      }
    } else {
      dom.unitQtyDisplay.textContent = String(state.draftUnits);
      dom.configPercentGrid.innerHTML = item.percentages
        .map((p) => {
          const bars = p.level === 100 ? 4 : p.level === 75 ? 3 : p.level === 50 ? 2 : 1;
          const gaugeSpans = [1, 2, 3, 4]
            .map((i) => `<span class="${i <= bars ? 'on' : ''}"></span>`)
            .join('');
          const selected = p.level === state.draftPercentage ? 'selected' : '';

          return `
            <button type="button" class="percent-option ${selected}" data-pick-pct="${p.level}" data-level="${p.level}">
              <div class="percent-opt-left">
                <div class="fill-gauge" aria-hidden="true">${gaugeSpans}</div>
                <div>
                  <span class="percent-big">${p.level}%</span>
                  <span class="percent-sub">${FILL_LABELS[p.level] || ''}</span>
                </div>
              </div>
              <span class="percent-boxes-badge">${p.boxes} cx</span>
            </button>
          `;
        })
        .join('');
    }

    updateConfirmButtonLabel();
  }

  // Sheet Open / Close / Navigation
  function openSheet(preselectCatalogId = null) {
    state.sheetOpen = true;
    dom.addSheetOverlay.classList.add('open');
    dom.addSheetOverlay.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';

    if (preselectCatalogId) {
      selectObjectForConfig(preselectCatalogId);
    } else {
      showSheetPickStep();
    }
  }

  function closeSheet() {
    state.sheetOpen = false;
    dom.addSheetOverlay.classList.remove('open');
    dom.addSheetOverlay.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }

  function showSheetPickStep() {
    state.sheetStep = 'pick';
    dom.sheetBackBtn.hidden = true;
    dom.sheetTitle.textContent = 'Adicionar Objeto';
    dom.sheetSubtitle.textContent = 'Passo 1 de 2 — Escolha o tipo de móvel ou caixa';
    dom.sheetStepPick.hidden = false;
    dom.sheetStepConfig.hidden = true;
    renderCategoryFilters();
    renderPickerGrid();
  }

  function selectObjectForConfig(catalogId) {
    const item = getCatalogItem(catalogId);
    if (!item) return;

    state.selectedCatalogId = catalogId;
    state.sheetStep = 'config';
    state.draftPercentage = item.percentages[0]?.level ?? 100;
    state.draftBoxCount = item.mode === 'unit' ? 1 : 2;
    state.draftUnits = 1;
    state.draftNote = '';

    dom.sheetBackBtn.hidden = false;
    dom.sheetStepPick.hidden = true;
    dom.sheetStepConfig.hidden = false;
    renderConfigStep();
  }

  function commitDraftEntry(keepAdding = false) {
    const item = getCatalogItem(state.selectedCatalogId);
    if (!item) return;

    const note = dom.configItemNoteInput.value.trim();

    const newEntry = {
      id: uid(),
      catalogId: item.id,
      note,
    };

    if (item.mode === 'divide') {
      newEntry.boxCount = Math.max(1, parseInt(dom.boxQtyInput.value, 10) || 1);
    } else if (item.mode === 'unit') {
      newEntry.units = Math.max(1, parseInt(dom.boxQtyInput.value, 10) || 1);
    } else {
      newEntry.percentage = state.draftPercentage;
      newEntry.units = Math.max(1, state.draftUnits);
    }

    const addedBoxes = calculateEntryBoxes(newEntry);
    state.entries.unshift(newEntry);
    persistEstimate();
    renderSummary();
    renderEntries();

    showToast(`${item.name} adicionado (+${formatNumber(addedBoxes)} ${boxLabel(addedBoxes)})`);

    if (keepAdding) {
      showSheetPickStep();
    } else {
      closeSheet();
      if (state.activeTab !== 'estimate') {
        switchTab('estimate');
      }
    }
  }

  // Tabs
  function switchTab(tab) {
    state.activeTab = tab;
    const isEstimate = tab === 'estimate';

    dom.segmentedTabs.dataset.active = tab;
    dom.tabBtnEstimate.classList.toggle('active', isEstimate);
    dom.tabBtnCatalog.classList.toggle('active', !isEstimate);
    dom.tabBtnEstimate.setAttribute('aria-selected', String(isEstimate));
    dom.tabBtnCatalog.setAttribute('aria-selected', String(!isEstimate));

    dom.viewEstimate.hidden = !isEstimate;
    dom.viewCatalog.hidden = isEstimate;

    if (!isEstimate) {
      renderCatalogTab();
    }
  }

  // Lightbox
  function openLightbox(catalogId) {
    const item = getCatalogItem(catalogId);
    if (!item) return;
    dom.lightboxImg.src = imageUrl(item.image);
    dom.lightboxImg.alt = item.name;
    dom.lightboxTitle.textContent = item.name;
    dom.lightboxDesc.textContent = item.description || 'Nenhuma descrição cadastrada para este objeto ainda.';
    dom.lightboxOverlay.classList.add('open');
    dom.lightboxOverlay.setAttribute('aria-hidden', 'false');
  }

  function closeLightbox() {
    dom.lightboxOverlay.classList.remove('open');
    dom.lightboxOverlay.setAttribute('aria-hidden', 'true');
  }

  // Copy Formatted Summary (WhatsApp friendly)
  async function copySummary() {
    if (state.entries.length === 0) {
      showToast('Adicione pelo menos um objeto primeiro.');
      return;
    }

    const { exactTotal, recommendedTotal, totalFardos, totalUnits } = computeTotals();
    const lines = [];
    lines.push('📦 *ESTIMATIVA DE CAIXAS*');
    if (state.selectedAgency) {
      lines.push(`🏦 Agência: *${state.selectedAgency.Nome}*`);
      lines.push(`🔢 CGC: ${state.selectedAgency.CGC}`);
      lines.push(`📍 Endereço: ${formatAgencyAddress(state.selectedAgency)}`);
    } else if (state.projectTitle.trim()) {
      lines.push(`📍 Local: ${state.projectTitle.trim()}`);
    }
    lines.push('');

    for (const entry of state.entries) {
      const item = getCatalogItem(entry.catalogId);
      if (!item) continue;
      const boxes = calculateEntryBoxes(entry);
      const noteSuffix = entry.note ? ` [${entry.note}]` : '';

      if (item.mode === 'divide') {
        lines.push(`• ${item.name} (${entry.boxCount} box ÷ 2)${noteSuffix} → *${formatNumber(boxes)} ${boxLabel(boxes)}*`);
      } else if (item.mode === 'unit') {
        const qty = Math.max(1, entry.units || 1);
        const perUnit = Number(item.boxesPerUnit) || 20;
        lines.push(`• ${qty}x ${item.name} (${perUnit} cx/unid.)${noteSuffix} → *${formatNumber(boxes)} ${boxLabel(boxes)}*`);
      } else {
        const qtyPrefix = (entry.units || 1) > 1 ? `${entry.units}x ` : '';
        lines.push(`• ${qtyPrefix}${item.name} (${entry.percentage}%)${noteSuffix} → *${formatNumber(boxes)} ${boxLabel(boxes)}*`);
      }
    }

    lines.push('');
    lines.push(`📊 Total de itens: ${totalUnits}`);
    if (exactTotal !== recommendedTotal) {
      lines.push(`🧮 Cálculo exato: ${formatNumber(exactTotal)} caixas`);
    }
    lines.push(`✅ *LEVAR: ${recommendedTotal} ${boxLabel(recommendedTotal).toUpperCase()} (${totalFardos} ${fardoLabel(totalFardos)} de 20)*`);

    const text = lines.join('\n');

    try {
      await navigator.clipboard.writeText(text);
      showToast('Resumo copiado! Pronto para colar no WhatsApp.');
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
      showToast('Resumo copiado!');
    }
  }

  // Bind All Event Listeners
  function bindEvents() {
    // Tabs
    dom.tabBtnEstimate.addEventListener('click', () => switchTab('estimate'));
    dom.tabBtnCatalog.addEventListener('click', () => switchTab('catalog'));

    // Agency CGC / Name search
    dom.agencyCgcInput.addEventListener('input', (e) => {
      const val = e.target.value;
      state.projectTitle = val;
      dom.btnClearAgency.hidden = !val.trim();

      if (!val.trim()) {
        state.selectedAgency = null;
        renderSelectedAgency();
        closeAgencyDropdown();
        persistEstimate();
        return;
      }

      renderAgencyDropdown(val);

      // Instant live display when user types an exact CGC match (e.g. 231 or 0231)
      const exactMatch = state.agencyMatches.find((m) => m.isExactCgc);
      if (exactMatch) {
        selectAgency(exactMatch.agency, { updateInput: false, closeMenu: false });
      } else {
        state.selectedAgency = null;
        renderSelectedAgency();
        persistEstimate();
      }
    });

    dom.agencyCgcInput.addEventListener('focus', () => {
      const val = dom.agencyCgcInput.value.trim();
      if (val && !state.selectedAgency) {
        renderAgencyDropdown(val);
      } else if (val && state.selectedAgency) {
        // Select text so user can quickly type a new CGC
        dom.agencyCgcInput.select();
      }
    });

    dom.agencyCgcInput.addEventListener('keydown', (e) => {
      if (dom.agencyDropdown.hidden || state.agencyMatches.length === 0) {
        if (e.key === 'Enter' && state.selectedAgency) {
          e.preventDefault();
          selectAgency(state.selectedAgency, { updateInput: true, closeMenu: true });
        }
        return;
      }

      if (e.key === 'ArrowDown') {
        e.preventDefault();
        state.agencyHighlightIdx = (state.agencyHighlightIdx + 1) % state.agencyMatches.length;
        dom.agencyDropdown.querySelectorAll('.agency-opt').forEach((el, idx) => {
          el.classList.toggle('highlighted', idx === state.agencyHighlightIdx);
        });
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        state.agencyHighlightIdx =
          (state.agencyHighlightIdx - 1 + state.agencyMatches.length) % state.agencyMatches.length;
        dom.agencyDropdown.querySelectorAll('.agency-opt').forEach((el, idx) => {
          el.classList.toggle('highlighted', idx === state.agencyHighlightIdx);
        });
      } else if (e.key === 'Enter') {
        e.preventDefault();
        const chosen = state.agencyMatches[Math.max(0, state.agencyHighlightIdx)];
        if (chosen) {
          selectAgency(chosen.agency, { updateInput: true, closeMenu: true, notify: true });
        }
      } else if (e.key === 'Escape') {
        closeAgencyDropdown();
      }
    });

    dom.agencyDropdown.addEventListener('mousedown', (e) => {
      // Prevent blur before click registers
      e.preventDefault();
    });

    dom.agencyDropdown.addEventListener('click', (e) => {
      const opt = e.target.closest('[data-agency-idx]');
      if (!opt) return;
      const idx = Number(opt.dataset.agencyIdx);
      const chosen = state.agencyMatches[idx];
      if (chosen) {
        selectAgency(chosen.agency, { updateInput: true, closeMenu: true, notify: true });
      }
    });

    dom.btnClearAgency.addEventListener('click', () => clearAgencySelection(true));
    dom.btnRemoveAgency.addEventListener('click', () => clearAgencySelection(true));

    document.addEventListener('click', (e) => {
      if (!dom.agencySearchWrap.contains(e.target)) {
        closeAgencyDropdown();
      }
    });

    // Header actions
    dom.btnCopySummary.addEventListener('click', copySummary);
    dom.btnPrintSummary.addEventListener('click', () => window.print());
    dom.btnClearAll.addEventListener('click', () => {
      if (state.entries.length === 0) {
        showToast('A estimativa já está vazia.');
        return;
      }
      dom.confirmClearOverlay.classList.add('open');
      dom.confirmClearOverlay.setAttribute('aria-hidden', 'false');
    });

    dom.btnCancelClear.addEventListener('click', () => {
      dom.confirmClearOverlay.classList.remove('open');
      dom.confirmClearOverlay.setAttribute('aria-hidden', 'true');
    });

    dom.btnConfirmClear.addEventListener('click', () => {
      state.entries = [];
      state.editingNoteEntryId = null;
      persistEstimate();
      renderSummary();
      renderEntries();
      dom.confirmClearOverlay.classList.remove('open');
      dom.confirmClearOverlay.setAttribute('aria-hidden', 'true');
      showToast('Estimativa limpa.');
    });

    // Add Object triggers
    dom.btnAddObjectMain.addEventListener('click', () => openSheet());
    dom.btnAddObjectEmpty.addEventListener('click', () => openSheet());
    dom.btnAddObjectDock.addEventListener('click', () => openSheet());

    // Sheet navigation & close
    dom.sheetCloseBtn.addEventListener('click', closeSheet);
    dom.sheetBackBtn.addEventListener('click', showSheetPickStep);
    dom.addSheetOverlay.addEventListener('click', (e) => {
      if (e.target === dom.addSheetOverlay) closeSheet();
    });

    // Category filters in sheet
    dom.categoryFilterPills.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-cat]');
      if (!btn) return;
      state.filterCategory = btn.dataset.cat;
      renderCategoryFilters();
      renderPickerGrid();
    });

    // Picker card selection -> Step 2
    dom.pickerGrid.addEventListener('click', (e) => {
      const card = e.target.closest('[data-pick-id]');
      if (!card) return;
      selectObjectForConfig(card.dataset.pickId);
    });

    // Percentage option selection in Step 2
    dom.configPercentGrid.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-pick-pct]');
      if (!btn) return;
      state.draftPercentage = Number(btn.dataset.pickPct);
      dom.configPercentGrid.querySelectorAll('.percent-option').forEach((el) => {
        el.classList.toggle('selected', Number(el.dataset.pickPct) === state.draftPercentage);
      });
      updateConfirmButtonLabel();
    });

    // Box count controls (Caixas Box)
    dom.boxQtyMinus.addEventListener('click', () => {
      state.draftBoxCount = Math.max(1, state.draftBoxCount - 1);
      dom.boxQtyInput.value = String(state.draftBoxCount);
      updateConfirmButtonLabel();
    });

    dom.boxQtyPlus.addEventListener('click', () => {
      state.draftBoxCount = Math.min(9999, state.draftBoxCount + 1);
      dom.boxQtyInput.value = String(state.draftBoxCount);
      updateConfirmButtonLabel();
    });

    dom.boxQtyInput.addEventListener('input', (e) => {
      const val = parseInt(e.target.value, 10);
      state.draftBoxCount = Number.isFinite(val) && val >= 1 ? Math.min(9999, val) : 1;
      updateConfirmButtonLabel();
    });

    dom.configDivideBlock.addEventListener('click', (e) => {
      const chip = e.target.closest('[data-add-box]');
      if (!chip) return;
      const delta = Number(chip.dataset.addBox);
      state.draftBoxCount = Math.min(9999, state.draftBoxCount + delta);
      dom.boxQtyInput.value = String(state.draftBoxCount);
      updateConfirmButtonLabel();
    });

    // Units multiplier in Step 2
    dom.unitQtyMinus.addEventListener('click', () => {
      state.draftUnits = Math.max(1, state.draftUnits - 1);
      dom.unitQtyDisplay.textContent = String(state.draftUnits);
      updateConfirmButtonLabel();
    });

    dom.unitQtyPlus.addEventListener('click', () => {
      state.draftUnits = Math.min(99, state.draftUnits + 1);
      dom.unitQtyDisplay.textContent = String(state.draftUnits);
      updateConfirmButtonLabel();
    });

    // Catalog description edit directly from Step 2
    dom.configCatalogDescInput.addEventListener('input', (e) => {
      const val = e.target.value;
      dom.configObjDesc.textContent = val.trim() || 'Descrição padrão ainda não preenchida.';
      saveCatalogDescription(state.selectedCatalogId, val, null);
    });

    // Zoom image from Step 2
    dom.configZoomTrigger.addEventListener('click', () => {
      if (state.selectedCatalogId) openLightbox(state.selectedCatalogId);
    });

    // Confirm add buttons
    dom.btnConfirmAdd.addEventListener('click', () => commitDraftEntry(false));
    dom.btnAddAndContinue.addEventListener('click', () => commitDraftEntry(true));

    // Entries list delegated interactions
    dom.entriesList.addEventListener('click', (e) => {
      const trigger = e.target.closest('[data-action]');
      if (!trigger) return;

      const action = trigger.dataset.action;
      const entryId = trigger.dataset.id;

      if (action === 'zoom-catalog') {
        openLightbox(trigger.dataset.catalogId);
        return;
      }

      const idx = state.entries.findIndex((item) => item.id === entryId);
      if (idx === -1) return;
      const entry = state.entries[idx];

      if (action === 'set-pct') {
        entry.percentage = Number(trigger.dataset.level);
        persistEstimate();
        renderSummary();
        renderEntries();
        const pill = dom.entriesList.querySelector(`[data-pill-id="${entryId}"]`);
        if (pill) {
          pill.classList.add('bump');
          setTimeout(() => pill.classList.remove('bump'), 220);
        }
      } else if (action === 'unit-plus') {
        entry.units = Math.min(99, (entry.units || 1) + 1);
        persistEstimate();
        renderSummary();
        renderEntries();
      } else if (action === 'unit-minus') {
        entry.units = Math.max(1, (entry.units || 1) - 1);
        persistEstimate();
        renderSummary();
        renderEntries();
      } else if (action === 'box-plus') {
        entry.boxCount = Math.min(9999, (entry.boxCount || 1) + 1);
        persistEstimate();
        renderSummary();
        renderEntries();
      } else if (action === 'box-minus') {
        entry.boxCount = Math.max(1, (entry.boxCount || 1) - 1);
        persistEstimate();
        renderSummary();
        renderEntries();
      } else if (action === 'duplicate') {
        const clone = { ...entry, id: uid() };
        state.entries.splice(idx, 0, clone);
        persistEstimate();
        renderSummary();
        renderEntries();
        showToast('Item duplicado!');
      } else if (action === 'edit-note') {
        state.editingNoteEntryId = state.editingNoteEntryId === entryId ? null : entryId;
        renderEntries();
      } else if (action === 'save-note') {
        const input = dom.entriesList.querySelector(`[data-note-input="${entryId}"]`);
        if (input) entry.note = input.value.trim();
        state.editingNoteEntryId = null;
        persistEstimate();
        renderEntries();
      } else if (action === 'remove') {
        const card = dom.entriesList.querySelector(`[data-entry-id="${entryId}"]`);
        if (card) {
          card.classList.add('removing');
          setTimeout(() => {
            state.entries = state.entries.filter((it) => it.id !== entryId);
            persistEstimate();
            renderSummary();
            renderEntries();
          }, 210);
        } else {
          state.entries.splice(idx, 1);
          persistEstimate();
          renderSummary();
          renderEntries();
        }
      }
    });

    // Save note on Enter key
    dom.entriesList.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && e.target.matches('[data-note-input]')) {
        const entryId = e.target.dataset.noteInput;
        const entry = state.entries.find((it) => it.id === entryId);
        if (entry) {
          entry.note = e.target.value.trim();
          state.editingNoteEntryId = null;
          persistEstimate();
          renderEntries();
        }
      }
    });

    // Catalog Tab interactions
    dom.catalogFullGrid.addEventListener('click', (e) => {
      const addBtn = e.target.closest('[data-action="quick-add-catalog"]');
      if (addBtn) {
        e.stopPropagation();
        openSheet(addBtn.dataset.catalogId);
        return;
      }
      const zoomEl = e.target.closest('[data-action="zoom-catalog"]');
      if (zoomEl) {
        openLightbox(zoomEl.dataset.catalogId);
      }
    });

    dom.catalogFullGrid.addEventListener('input', (e) => {
      const ta = e.target.closest('[data-catalog-desc]');
      if (!ta) return;
      const id = ta.dataset.catalogDesc;
      const statusEl = $(`saveStatus_${id}`);
      saveCatalogDescription(id, ta.value, statusEl);
    });

    // Lightbox & Escape key
    dom.lightboxClose.addEventListener('click', closeLightbox);
    dom.lightboxOverlay.addEventListener('click', (e) => {
      if (e.target === dom.lightboxOverlay) closeLightbox();
    });

    dom.confirmClearOverlay.addEventListener('click', (e) => {
      if (e.target === dom.confirmClearOverlay) {
        dom.confirmClearOverlay.classList.remove('open');
        dom.confirmClearOverlay.setAttribute('aria-hidden', 'true');
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (dom.lightboxOverlay.classList.contains('open')) closeLightbox();
        else if (dom.confirmClearOverlay.classList.contains('open')) {
          dom.confirmClearOverlay.classList.remove('open');
          dom.confirmClearOverlay.setAttribute('aria-hidden', 'true');
        } else if (state.sheetOpen) closeSheet();
      }
    });
  }

  // Bootstrap App
  async function init() {
    bindEvents();

    try {
      const requests = [
        fetch('/data/catalog.json', { cache: 'no-cache' }),
        fetch('/data/agencias.json'),
      ];
      if (IS_LOCAL_SERVER) {
        requests.push(fetch('/api/estimate').catch(() => null));
      }

      const [catRes, agRes, estRes] = await Promise.all(requests);

      if (catRes && catRes.ok) {
        const catData = await catRes.json();
        state.catalog = Array.isArray(catData) ? catData : Array.isArray(catData.items) ? catData.items : [];
        try {
          const localDescs = JSON.parse(localStorage.getItem(DESC_STORAGE_KEY) || '{}');
          for (const item of state.catalog) {
            if (Object.prototype.hasOwnProperty.call(localDescs, item.id) && typeof localDescs[item.id] === 'string') {
              if (!IS_LOCAL_SERVER || (!item.description && localDescs[item.id].trim())) {
                item.description = localDescs[item.id];
              }
            }
          }
        } catch {
          // Ignore malformed local cache
        }
      }

      if (agRes && agRes.ok) {
        const agData = await agRes.json();
        state.agencies = Array.isArray(agData) ? agData : Array.isArray(agData.items) ? agData.items : [];
      }

      let loadedFromServer = false;
      if (estRes && estRes.ok) {
        const estData = await estRes.json();
        if (
          estData &&
          Array.isArray(estData.entries) &&
          (estData.entries.length > 0 || estData.title || estData.agency)
        ) {
          state.entries = estData.entries;
          state.projectTitle = estData.title || '';
          state.selectedAgency = estData.agency || null;
          loadedFromServer = true;
        }
      }

      if (!loadedFromServer) {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (saved) {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed.entries)) state.entries = parsed.entries;
          if (typeof parsed.title === 'string') state.projectTitle = parsed.title;
          if (parsed.agency && typeof parsed.agency === 'object') state.selectedAgency = parsed.agency;
        }
      }
    } catch (err) {
      console.error('Erro ao inicializar:', err);
      showToast('Não foi possível carregar os dados iniciais.');
    }

    dom.agencyCgcInput.value = state.selectedAgency
      ? `${state.selectedAgency.CGC} — ${state.selectedAgency.Nome}`
      : state.projectTitle;
    dom.btnClearAgency.hidden = !dom.agencyCgcInput.value.trim();
    renderSelectedAgency();
    renderEmptyPreviewStrip();
    renderSummary();
    renderEntries();
  }

  init();
})();
