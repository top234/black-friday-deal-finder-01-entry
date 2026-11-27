// FridayFinds page logic: render the deals, then let the reader
// search, filter and sort them. Everything is plain DOM work on the
// imported data — no network calls, no storage.

import { DEALS } from './deals.js';

const grid = document.getElementById('grid');
const empty = document.getElementById('empty');
const count = document.getElementById('count');
const stats = document.getElementById('stats');
const qInput = document.getElementById('q');
const catSelect = document.getElementById('cat');
const storeSelect = document.getElementById('store');
const minSelect = document.getElementById('min');
const sortSelect = document.getElementById('sort');

const VERDICTS = {
  real: { label: 'REAL DEAL', cls: 'badge-real' },
  solid: { label: 'SOLID PRICE', cls: 'badge-solid' },
  check: { label: 'CHECK FIRST', cls: 'badge-check' },
};

// The discount is always worked out from the two prices, never stored.
function discountOf(deal) {
  return Math.round((1 - deal.price / deal.usual) * 100);
}

function savingOf(deal) {
  return deal.usual - deal.price;
}

function money(n) {
  return '$' + n.toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });
}

function fillSelect(select, values, allLabel) {
  select.innerHTML = '';
  const all = document.createElement('option');
  all.value = 'all';
  all.textContent = allLabel;
  select.appendChild(all);
  for (const value of values) {
    const opt = document.createElement('option');
    opt.value = value;
    opt.textContent = value;
    select.appendChild(opt);
  }
}

function renderStats() {
  const stores = new Set(DEALS.map((d) => d.store));
  const latest = DEALS.map((d) => d.checked).sort().at(-1);
  const avg = Math.round(DEALS.reduce((sum, d) => sum + discountOf(d), 0) / DEALS.length);
  const items = [
    [String(DEALS.length), 'deals checked'],
    [String(stores.size), 'stores'],
    [latest.replace(', 2026', ''), 'last checked (2026)'],
    [avg + '%', 'average discount'],
  ];
  stats.innerHTML = '';
  for (const [big, small] of items) {
    const box = document.createElement('div');
    box.className = 'stat';
    const strong = document.createElement('strong');
    strong.textContent = big;
    const span = document.createElement('span');
    span.textContent = small;
    box.append(strong, span);
    stats.appendChild(box);
  }
}

function cardFor(deal) {
  const card = document.createElement('article');
  card.className = 'card';

  const top = document.createElement('div');
  top.className = 'card-top';
  const store = document.createElement('span');
  store.className = 'store';
  store.textContent = deal.store;
  const off = document.createElement('span');
  off.className = 'off';
  off.textContent = '-' + discountOf(deal) + '%';
  top.append(store, off);

  const name = document.createElement('h2');
  name.textContent = deal.name;

  const verdict = VERDICTS[deal.verdict] || VERDICTS.solid;
  const badgeRow = document.createElement('div');
  const badge = document.createElement('span');
  badge.className = 'badge ' + verdict.cls;
  badge.textContent = verdict.label;
  const cat = document.createElement('span');
  cat.className = 'category';
  cat.textContent = ' · ' + deal.category;
  badgeRow.append(badge, cat);

  const prices = document.createElement('div');
  prices.className = 'prices';
  const price = document.createElement('span');
  price.className = 'price';
  price.textContent = money(deal.price);
  const usual = document.createElement('span');
  usual.className = 'usual';
  usual.textContent = money(deal.usual);
  const saving = document.createElement('span');
  saving.className = 'saving';
  saving.textContent = 'Save ' + money(Math.round(savingOf(deal) * 100) / 100);
  prices.append(price, usual, saving);

  const note = document.createElement('p');
  note.className = 'note';
  note.textContent = deal.note;

  const meta = document.createElement('p');
  meta.className = 'meta';
  meta.textContent = 'Checked ' + deal.checked + ' · Source: ' + deal.source;

  const view = document.createElement('a');
  view.className = 'view';
  view.href = deal.url;
  view.target = '_blank';
  view.rel = 'noopener';
  view.textContent = 'View at ' + deal.store;

  card.append(top, name, badgeRow, prices, note, meta, view);
  return card;
}

function currentFilters() {
  return {
    q: qInput.value.trim().toLowerCase(),
    cat: catSelect.value,
    store: storeSelect.value,
    min: Number(minSelect.value) || 0,
    sort: sortSelect.value,
  };
}

function applyFilters() {
  const f = currentFilters();
  let list = DEALS.filter((deal) => {
    if (f.cat !== 'all' && deal.category !== f.cat) return false;
    if (f.store !== 'all' && deal.store !== f.store) return false;
    if (discountOf(deal) < f.min) return false;
    if (f.q) {
      const hay = (deal.name + ' ' + deal.store + ' ' + deal.category).toLowerCase();
      if (!hay.includes(f.q)) return false;
    }
    return true;
  });

  // Equal discounts fall back to the bigger cash saving, so two deals
  // at the same percentage never appear in an arbitrary order.
  if (f.sort === 'discount') list.sort((a, b) => discountOf(b) - discountOf(a) || savingOf(b) - savingOf(a));
  else if (f.sort === 'saving') list.sort((a, b) => savingOf(b) - savingOf(a) || discountOf(b) - discountOf(a));
  else if (f.sort === 'price') list.sort((a, b) => a.price - b.price);
  else if (f.sort === 'name') list.sort((a, b) => a.name.localeCompare(b.name));

  grid.innerHTML = '';
  for (const deal of list) grid.appendChild(cardFor(deal));
  empty.hidden = list.length !== 0;
  count.textContent = list.length + (list.length === 1 ? ' deal' : ' deals');
  writeHash(f);
}

// The filter state lives in the URL hash, so a filtered view can be
// shared or bookmarked and opened exactly as it was left.
function writeHash(f) {
  const params = new URLSearchParams();
  if (f.q) params.set('q', f.q);
  if (f.cat !== 'all') params.set('cat', f.cat);
  if (f.store !== 'all') params.set('store', f.store);
  if (f.min) params.set('min', String(f.min));
  if (f.sort !== 'discount') params.set('sort', f.sort);
  const hash = params.toString();
  history.replaceState(null, '', hash ? '#' + hash : location.pathname + location.search);
}

function readHash() {
  const params = new URLSearchParams(location.hash.replace(/^#/, ''));
  if (params.get('q')) qInput.value = params.get('q');
  if (params.get('cat')) catSelect.value = params.get('cat');
  if (params.get('store')) storeSelect.value = params.get('store');
  if (params.get('min')) minSelect.value = params.get('min');
  if (params.get('sort')) sortSelect.value = params.get('sort');
}

fillSelect(catSelect, [...new Set(DEALS.map((d) => d.category))].sort(), 'All categories');
fillSelect(storeSelect, [...new Set(DEALS.map((d) => d.store))].sort(), 'All stores');
renderStats();
readHash();
applyFilters();

for (const el of [qInput, catSelect, storeSelect, minSelect, sortSelect]) {
  el.addEventListener('input', applyFilters);
  el.addEventListener('change', applyFilters);
}
