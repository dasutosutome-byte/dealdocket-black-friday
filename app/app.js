// DealDocket's engine: reads the controls (and the URL query string), filters
// and sorts window.DEALS, and renders the cards. One job — everything the
// shopper touches. Pure DOM, no network, works from a plain file open.
// Depends on format.js (window.DDFormat) and data.js (window.DEALS).

(function () {
  'use strict';

  var F = window.DDFormat;
  var deals = window.DEALS.slice();

  var els = {
    search: document.getElementById('searchInput'),
    chips: document.getElementById('categoryChips'),
    store: document.getElementById('storeSelect'),
    filter: document.getElementById('filterSelect'),
    sort: document.getElementById('sortSelect'),
    grid: document.getElementById('dealGrid'),
    count: document.getElementById('resultsCount'),
    context: document.getElementById('resultsContext'),
    empty: document.getElementById('emptyState'),
    reset: document.getElementById('resetButton'),
    stats: document.getElementById('mastheadStats'),
  };

  // ---- state -------------------------------------------------------------
  // The URL query string seeds the first view, so a filtered docket can be
  // linked (and photographed) directly: ?cat=Gaming&sort=saving,
  // ?verdict=true-low, ?q=oled, ?store=Walmart, ?filter=under50.
  var params = new URLSearchParams(window.location.search);
  var state = {
    q: params.get('q') || '',
    cat: params.get('cat') || 'All',
    store: params.get('store') || 'All',
    filter: params.get('filter') || (params.get('verdict') === 'true-low' ? 'true-low' : 'all'),
    sort: params.get('sort') || 'verdict',
  };
  var SORT_ALIASES = { pct: 'percent', priceAsc: 'price' };
  if (SORT_ALIASES[state.sort]) state.sort = SORT_ALIASES[state.sort];

  // ---- controls ----------------------------------------------------------
  var categories = ['All'];
  deals.forEach(function (d) {
    if (categories.indexOf(d.category) === -1) categories.push(d.category);
  });
  if (categories.indexOf(state.cat) === -1) state.cat = 'All';

  categories.forEach(function (cat) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'chip' + (cat === state.cat ? ' chip-active' : '');
    b.textContent = cat;
    b.setAttribute('aria-pressed', cat === state.cat ? 'true' : 'false');
    b.addEventListener('click', function () {
      state.cat = cat;
      syncChips();
      render();
    });
    els.chips.appendChild(b);
  });

  var stores = ['All'];
  deals.forEach(function (d) {
    if (stores.indexOf(d.store) === -1) stores.push(d.store);
  });
  stores.sort();
  stores.forEach(function (s) {
    var o = document.createElement('option');
    o.value = s;
    o.textContent = s === 'All' ? 'All stores' : s;
    els.store.appendChild(o);
  });
  if (stores.indexOf(state.store) === -1) state.store = 'All';
  els.store.value = state.store;

  els.search.value = state.q;
  if (['all', '40plus', 'under50', 'true-low'].indexOf(state.filter) === -1) state.filter = 'all';
  els.filter.value = state.filter;
  if (['verdict', 'percent', 'saving', 'price'].indexOf(state.sort) === -1) state.sort = 'verdict';
  els.sort.value = state.sort;

  els.search.addEventListener('input', function () {
    state.q = els.search.value;
    render();
  });
  els.store.addEventListener('change', function () {
    state.store = els.store.value;
    render();
  });
  els.filter.addEventListener('change', function () {
    state.filter = els.filter.value;
    render();
  });
  els.sort.addEventListener('change', function () {
    state.sort = els.sort.value;
    render();
  });
  els.reset.addEventListener('click', function () {
    state = { q: '', cat: 'All', store: 'All', filter: 'all', sort: 'verdict' };
    els.search.value = '';
    els.store.value = 'All';
    els.filter.value = 'all';
    els.sort.value = 'verdict';
    syncChips();
    render();
  });

  function syncChips() {
    Array.prototype.forEach.call(els.chips.children, function (chip) {
      var on = chip.textContent === state.cat;
      chip.classList.toggle('chip-active', on);
      chip.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }

  // ---- filtering and sorting ----------------------------------------------
  function matches(deal) {
    if (state.cat !== 'All' && deal.category !== state.cat) return false;
    if (state.store !== 'All' && deal.store !== state.store) return false;
    if (state.filter === '40plus' && F.percentOff(deal) < 40) return false;
    if (state.filter === 'under50' && deal.price >= 50) return false;
    if (state.filter === 'true-low' && deal.verdict !== 'True low') return false;
    if (state.q) {
      var alsoStores = (deal.alsoAt || []).map(function (a) { return a.store; }).join(' ');
      var hay = (deal.title + ' ' + deal.store + ' ' + alsoStores + ' ' + deal.category + ' ' + deal.verdict).toLowerCase();
      var terms = state.q.toLowerCase().split(/\s+/).filter(Boolean);
      for (var i = 0; i < terms.length; i++) {
        if (hay.indexOf(terms[i]) === -1) return false;
      }
    }
    return true;
  }

  function compare(a, b) {
    var d = 0;
    if (state.sort === 'percent') d = F.percentOff(b) - F.percentOff(a);
    else if (state.sort === 'saving') d = F.saving(b) - F.saving(a);
    else if (state.sort === 'price') d = a.price - b.price;
    else d = F.verdictRank(a.verdict) - F.verdictRank(b.verdict) || F.percentOff(b) - F.percentOff(a);
    if (d !== 0) return d;
    return F.saving(b) - F.saving(a);
  }

  // ---- rendering -----------------------------------------------------------
  function card(deal) {
    var pct = F.percentOff(deal);
    var el = document.createElement('article');
    el.className = 'card';

    var top = document.createElement('div');
    top.className = 'card-top';
    var cat = document.createElement('span');
    cat.className = 'card-cat';
    cat.textContent = deal.category;
    var badge = document.createElement('span');
    badge.className = 'pct-badge';
    badge.textContent = '−' + pct + '%';
    top.appendChild(cat);
    top.appendChild(badge);
    el.appendChild(top);

    var h = document.createElement('h2');
    h.className = 'card-title';
    h.textContent = deal.title;
    el.appendChild(h);

    var store = document.createElement('p');
    store.className = 'card-store';
    store.textContent = 'at ' + deal.store;
    el.appendChild(store);

    var prices = document.createElement('p');
    prices.className = 'card-prices';
    var now = document.createElement('span');
    now.className = 'price-now';
    now.textContent = F.money(deal.price);
    var was = document.createElement('s');
    was.className = 'price-was';
    was.textContent = F.money(deal.was);
    var save = document.createElement('span');
    save.className = 'price-save';
    save.textContent = 'Save ' + F.money(F.saving(deal));
    prices.appendChild(now);
    prices.appendChild(was);
    prices.appendChild(save);
    el.appendChild(prices);

    var verdict = document.createElement('p');
    verdict.className = 'verdict-line';
    var vb = document.createElement('span');
    vb.className = 'verdict-badge verdict-' + F.verdictClass(deal.verdict);
    vb.textContent = deal.verdict;
    verdict.appendChild(vb);
    el.appendChild(verdict);

    var ev = document.createElement('p');
    ev.className = 'card-evidence';
    ev.textContent = deal.evidence;
    el.appendChild(ev);

    // Same product at another store, so the shopper can compare on the card.
    if (deal.alsoAt && deal.alsoAt.length) {
      var also = document.createElement('p');
      also.className = 'card-also';
      var bits = deal.alsoAt.map(function (a) {
        return 'Also at ' + a.store + ' for ' + F.money(a.price);
      });
      also.textContent = bits.join(' · ');
      el.appendChild(also);
    }

    var meta = document.createElement('p');
    meta.className = 'card-meta';
    meta.textContent = 'Checked ' + F.checkedTime(deal.checked) + ' · 28 Nov 2026 · via ' + deal.source;
    el.appendChild(meta);

    var link = document.createElement('a');
    link.className = 'card-link';
    link.href = deal.url;
    link.target = '_blank';
    link.rel = 'noopener';
    link.textContent = 'View at ' + deal.store + ' →';
    el.appendChild(link);

    return el;
  }

  function describeState() {
    var bits = [];
    if (state.cat !== 'All') bits.push('in ' + state.cat);
    if (state.store !== 'All') bits.push('at ' + state.store);
    if (state.filter === '40plus') bits.push('with 40% off or more');
    if (state.filter === 'under50') bits.push('under $50');
    if (state.filter === 'true-low') bits.push('marked as true lows');
    if (state.q) bits.push('matching “' + state.q + '”');
    return bits.length ? ' ' + bits.join(', ') : '';
  }

  function render() {
    var shown = deals.filter(matches).sort(compare);
    els.grid.innerHTML = '';
    shown.forEach(function (d) {
      els.grid.appendChild(card(d));
    });
    els.count.textContent =
      shown.length + (shown.length === 1 ? ' deal' : ' deals') + ' on the docket';
    els.context.textContent = describeState();
    els.empty.hidden = shown.length !== 0;
  }

  // ---- masthead stats -------------------------------------------------------
  (function stats() {
    var trueLows = deals.filter(function (d) { return d.verdict === 'True low'; }).length;
    var compared = deals.filter(function (d) { return d.alsoAt && d.alsoAt.length; }).length;
    var totalSaving = deals.reduce(function (sum, d) { return sum + F.saving(d); }, 0);
    var storeCount = stores.length - 1;
    els.stats.innerHTML =
      '<span><strong>' + deals.length + '</strong> deals</span>' +
      '<span><strong>' + trueLows + '</strong> true lows</span>' +
      '<span><strong>' + compared + '</strong> compared across stores</span>' +
      '<span><strong>' + storeCount + '</strong> stores</span>' +
      '<span><strong>' + F.money(totalSaving) + '</strong> total savings vs usual prices</span>';
  })();

  render();
})();
