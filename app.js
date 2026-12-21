(() => {
  const T = {
    en: {
      language: 'Language', currency: 'Currency', start: 'Campaign Start', end: 'Campaign End',
      revenue: 'Total Revenue', aov: 'Avg. Order Value', prospects: 'Prospects', leads: 'Leads',
      customers: 'Customers', leadRate: 'Lead Response Rate', prospectRate: 'Prospect Response Rate',
      months: 'Months', people: 'people', month: 'Month',
      monthNames: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
      currencies: { USD: 'US Dollar', EUR: 'Euro', GBP: 'British Pound', BGN: 'Bulgarian Lev' },
    },
    bg: {
      language: 'Език', currency: 'Валута', start: 'Начало на кампанията', end: 'Край на кампанията',
      revenue: 'Общ оборот', aov: 'Средна стойност на поръчката', prospects: 'Контакти', leads: 'Потенциални клиенти',
      customers: 'Клиенти', leadRate: 'Процент на отговорите от потенциални клиенти',
      prospectRate: 'Процент на отговорите от контакти',
      months: 'Месеци', people: 'души', month: 'Месец',
      monthNames: ['яну', 'фев', 'мар', 'апр', 'май', 'юни', 'юли', 'авг', 'сеп', 'окт', 'ное', 'дек'],
      currencies: { USD: 'Щатски долар', EUR: 'Евро', GBP: 'Британска лира', BGN: 'Български лев' },
    },
    de: {
      language: 'Sprache', currency: 'Währung', start: 'Kampagnenstart', end: 'Kampagnenende',
      revenue: 'Gesamtumsatz', aov: 'Durchschn. Bestellwert', prospects: 'Interessenten', leads: 'Leads',
      customers: 'Kunden', leadRate: 'Antwortquote der Leads', prospectRate: 'Antwortquote der Interessenten',
      months: 'Monate', people: 'Personen', month: 'Monat',
      monthNames: ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'],
      currencies: { USD: 'US-Dollar', EUR: 'Euro', GBP: 'Britisches Pfund', BGN: 'Bulgarischer Lew' },
    },
  };
  const SYMBOLS = { USD: '$', EUR: '€', GBP: '£', BGN: 'лв.' };
  const FLAGS = {
    en: '<svg viewBox="0 0 19 13"><rect width="19" height="13" fill="#f4f4f4"/>' +
      [0, 2, 4, 6, 8, 10, 12].map(i => `<rect y="${i}" width="19" height="1" fill="#d6404f"/>`).join('') +
      '<rect width="9" height="7" fill="#3c4f9b"/></svg>',
    bg: '<svg viewBox="0 0 19 13"><rect width="19" height="13" fill="#fff"/>' +
      '<rect y="4.33" width="19" height="4.34" fill="#00966e"/><rect y="8.67" width="19" height="4.33" fill="#d62612"/></svg>',
          de: '<svg viewBox="0 0 19 13"><rect width="19" height="4.34" fill="#111"/>' +
            '<rect y="4.33" width="19" height="4.34" fill="#d62612"/><rect y="8.67" width="19" height="4.33" fill="#ffce00"/></svg>',
  };

  const $ = id => document.getElementById(id);
  const state = { lang: 'bg', currency: 'USD', leadRate: 40, prospectRate: 20, hover: 3, pointer: { x: 135, y: 149 } };

  // Chart geometry (SVG units == CSS px at the reference width)
  const H = 366, X0 = 24, TOP = 16, BOTTOM = 334, BAR_TOP = 22, BAR_AREA = 304;
  const NS = 'http://www.w3.org/2000/svg';

  function el(name, attrs = {}, text) {
    const e = document.createElementNS(NS, name);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (text !== undefined) e.textContent = text;
    return e;
  }

  function fmtDate(value) {
    if (!value) return '';
    const [y, m, d] = value.split('-');
    return `${d}-${T[state.lang].monthNames[+m - 1]}-${y}`;
  }

  function monthsBetween() {
    const a = new Date($('start').value), b = new Date($('end').value);
    const days = (b - a) / 86400000;
    if (!isFinite(days) || days <= 0) return 1;
    return Math.min(24, Math.max(1, Math.round(days / 30.44)));
  }

  const ceil = v => Math.ceil(Math.round(v * 1e9) / 1e9);

  function compute() {
    const revenue = parseFloat($('revenue').value) || 0;
    const aov = parseFloat($('aov').value) || 0;
    const customers = aov > 0 ? ceil(revenue / aov) : 0;
    const leads = ceil(customers * 100 / state.leadRate);
    const prospects = ceil(leads * 100 / state.prospectRate);
    return { customers, leads, prospects };
  }

  function niceStep(max) {
    const raw = Math.max(max, 1) / 6;
    const p = Math.pow(10, Math.floor(Math.log10(raw)));
    const f = raw / p;
    return (f < 1.5 ? 1 : f < 3.5 ? 2 : f < 7.5 ? 5 : 10) * p;
  }

  function render() {
    const t = T[state.lang];
    const { customers, leads, prospects } = compute();
    const n = monthsBetween();

    // Stat cards
    $('numProspects').textContent = prospects;
    $('numLeads').textContent = leads;
    $('numCustomers').textContent = customers;
    const pct = v => (prospects ? Math.round(v * 100 / prospects) : 0);
    const pl = pct(leads), pc = pct(customers);
    $('pctProspects').textContent = prospects ? '100%' : '0%';
    $('pctLeads').textContent = pl + '%';
    $('pctCustomers').textContent = pc + '%';
    $('barProspects').style.width = (prospects ? 100 : 0) + '%';
    $('barLeads').style.width = pl + '%';
    $('barCustomers').style.width = pc + '%';

    // Chart
    const chart = $('chart');
    chart.innerHTML = '';
    const W = Math.max(chart.clientWidth, 200), PLOT_W = W - 40.5;
    const svg = el('svg', { viewBox: `0 0 ${W} ${H}` });
    const max = Math.max(prospects, 1);
    const sx = v => X0 + v * PLOT_W / max;
    const step = niceStep(max);

    for (let v = 0; v <= max; v += step) {
      const x = sx(v);
      svg.appendChild(el('line', { class: 'grid', x1: x, x2: x, y1: TOP, y2: BOTTOM }));
      svg.appendChild(el('text', { x, y: BOTTOM + 12, 'text-anchor': 'middle' }, `${Math.round(v)} ${t.people}`));
    }

    const barH = BAR_AREA / (n + (n - 1) * 0.12);
    const gap = barH * 0.12;
    for (let m = 1; m <= n; m++) {
      const y = BAR_TOP + (m - 1) * (barH + gap);
      const f = m / n;
      svg.appendChild(el('line', { class: 'axis-tick', x1: X0 - 6, x2: X0, y1: y + barH / 2, y2: y + barH / 2 }));
      svg.appendChild(el('text', { x: X0 - 8, y: y + barH / 2 + 2.6, 'text-anchor': 'end' }, m));
      [['bar-p', prospects], ['bar-l', leads], ['bar-c', customers]].forEach(([cls, total]) => {
        svg.appendChild(el('rect', { class: cls, x: X0, y, width: Math.max(0, sx(total * f) - X0), height: barH }));
      });
      const hit = el('rect', { class: 'hit', x: X0, y: y - gap / 2, width: W - X0, height: barH + gap });
      hit.addEventListener('mousemove', e => {
        const r = chart.getBoundingClientRect();
        state.hover = m;
        state.pointer = { x: e.clientX - r.left, y: e.clientY - r.top };
        placeTooltip();
      });
      hit.addEventListener('mouseleave', () => {
        state.hover = Math.min(3, n);
        state.pointer = { x: 135, y: 149 };
        placeTooltip();
      });
      svg.appendChild(hit);
    }
    svg.appendChild(el('text', { x: 9, y: (BAR_TOP + BAR_TOP + BAR_AREA) / 2 - 2, 'text-anchor': 'middle', transform: `rotate(-90 9 ${(BAR_TOP + BAR_TOP + BAR_AREA) / 2 - 2})`, style: 'font-size:7px' }, t.months));
    chart.appendChild(svg);

    const tip = document.createElement('div');
    tip.className = 'tooltip';
    tip.id = 'tooltip';
    chart.appendChild(tip);
    if (state.hover > n) state.hover = Math.min(3, n);
    placeTooltip();
  }

  function placeTooltip() {
    const tip = $('tooltip');
    if (!tip) return;
    const t = T[state.lang];
    const { customers, leads, prospects } = compute();
    const n = monthsBetween();
    const f = state.hover / n;
    const r = v => Math.round(v * f);
    tip.innerHTML = `${t.month} #${state.hover}<br>${t.prospects}: ${r(prospects)}<br>${t.leads}: ${r(leads)}<br>${t.customers}: ${r(customers)}`;
    tip.style.left = (state.pointer.x + 4) + 'px';
    tip.style.top = (state.pointer.y - 30) + 'px';
  }

  function applyLanguage() {
    const t = T[state.lang];
    document.documentElement.lang = state.lang;
    document.querySelectorAll('[data-i18n]').forEach(n => { n.textContent = t[n.dataset.i18n]; });
    $('flag').innerHTML = FLAGS[state.lang];
    const cur = $('currency');
    cur.innerHTML = '';
    for (const code in SYMBOLS) {
      const o = document.createElement('option');
      o.value = code;
      o.textContent = `${SYMBOLS[code]} ${t.currencies[code]}`;
      cur.appendChild(o);
    }
    cur.value = state.currency;
    $('startText').textContent = fmtDate($('start').value);
    $('endText').textContent = fmtDate($('end').value);
    render();
  }

  // Custom sliders
  function initSlider(id, valueId, key) {
    const s = $(id), fill = s.querySelector('.fill'), thumb = s.querySelector('.thumb');
    const update = () => {
      const v = state[key];
      fill.style.width = v + '%';
      thumb.style.left = v + '%';
      s.setAttribute('aria-valuenow', v);
      $(valueId).textContent = v.toFixed(2) + '%';
    };
    const set = v => { state[key] = Math.min(100, Math.max(1, Math.round(v))); update(); render(); };
    const fromEvent = e => {
      const r = s.getBoundingClientRect();
      set((e.clientX - r.left) / r.width * 100);
    };
    s.addEventListener('pointerdown', e => {
      s.setPointerCapture(e.pointerId);
      s.focus();
      fromEvent(e);
      const move = ev => fromEvent(ev);
      const up = () => { s.removeEventListener('pointermove', move); s.removeEventListener('pointerup', up); };
      s.addEventListener('pointermove', move);
      s.addEventListener('pointerup', up);
    });
    s.addEventListener('keydown', e => {
      const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 10, PageDown: -10 }[e.key];
      if (d) { e.preventDefault(); set(state[key] + d); }
      else if (e.key === 'Home') { e.preventDefault(); set(1); }
      else if (e.key === 'End') { e.preventDefault(); set(100); }
    });
    update();
  }

  $('language').addEventListener('change', e => { state.lang = e.target.value; applyLanguage(); });
  $('currency').addEventListener('change', e => {
    state.currency = e.target.value;
    document.querySelectorAll('[data-sym]').forEach(n => { n.textContent = SYMBOLS[state.currency]; });
  });
  ['start', 'end'].forEach(id => {
    const input = $(id);
    input.addEventListener('change', () => { $(id + 'Text').textContent = fmtDate(input.value); render(); });
    input.addEventListener('click', () => { try { input.showPicker(); } catch (_) { /* unsupported */ } });
  });
  ['revenue', 'aov'].forEach(id => $(id).addEventListener('input', render));
  window.addEventListener('resize', render);

  initSlider('leadSlider', 'leadValue', 'leadRate');
  initSlider('prospectSlider', 'prospectValue', 'prospectRate');
  applyLanguage();
})();
