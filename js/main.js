import { WA_NUMBER, IMG_BASE, CATEGORIES, BG_MAP } from './config.js';
import { parseCSV, badgeClass, fmtPrice, stockInfo } from './utils.js';

// ─── STATE ───────────────────────────────────────────────────
let allProducts    = [];
let filteredProds  = [];
let activeCategory = 'all';
let searchQuery    = '';
let sortMode       = 'default';

// ─── LOAD ────────────────────────────────────────────────────
async function loadAll() {
  const results = await Promise.all(
    CATEGORIES.map(cat =>
      fetch(cat.file)
        .then(r => r.text())
        .then(text => parseCSV(text).map(p => ({ ...p, category: cat.key })))
        .catch(() => [])
    )
  );
  allProducts = results.flat();
  document.getElementById('stat-total').textContent = allProducts.length;
  applyFilters();
  hideSkeleton();
}

// ─── FILTER + SORT ───────────────────────────────────────────
function applyFilters() {
  let pool = activeCategory === 'all'
    ? [...allProducts]
    : allProducts.filter(p => p.category === activeCategory);

  if (searchQuery) {
    const q = searchQuery.toLowerCase();
    pool = pool.filter(p =>
      p.name.toLowerCase().includes(q) ||
      p.description.toLowerCase().includes(q) ||
      p.id.toLowerCase().includes(q) ||
      p.badge.toLowerCase().includes(q)
    );
  }

  switch (sortMode) {
    case 'price-asc':  pool.sort((a,b) => +a.price - +b.price); break;
    case 'price-desc': pool.sort((a,b) => +b.price - +a.price); break;
    case 'stock-desc': pool.sort((a,b) => +b.stock - +a.stock); break;
    case 'name-asc':   pool.sort((a,b) => a.name.localeCompare(b.name, 'ru')); break;
  }

  filteredProds = pool;
  renderGrid();
  updateSectionTitle();
  document.getElementById('results-label').textContent = `${pool.length} товаров`;
}

// ─── RENDER ──────────────────────────────────────────────────
function renderCard(p, idx) {
  const bgCls  = BG_MAP[p.color] || 'bg-blue';
  const bCls   = badgeClass(p.badge);
  const imgSrc = p.image ? `${IMG_BASE}${p.image}` : '';
  const specs  = (p.specs || '').split('|').map(s => s.trim()).filter(Boolean);
  const stock  = stockInfo(p.stock);
  const price  = fmtPrice(p.price);

  const imgContent = imgSrc
    ? `<img src="${imgSrc}" alt="${p.name}" loading="lazy" onerror="this.parentElement.classList.add('${bgCls}');this.remove();this.parentElement.innerHTML+='<div class=\\'card-img-fallback\\'><span>🏊</span></div>'">`
    : `<div class="card-img-fallback ${bgCls}"><span style="font-size:64px">🏊</span></div>`;

  const specsHtml = specs.map(s =>
    `<span class="spec-chip">${s}</span>`
  ).join('');

  return `
<article class="product-card fade-in" style="animation-delay:${Math.min(idx,12) * 45}ms">
  <div class="card-img-zone">
    ${imgContent}
    <span class="card-badge ${bCls}">${p.badge}</span>
    <span class="card-stock-pill ${stock.cls}">${stock.label}</span>
  </div>
  <div class="card-body">
    <p class="card-sku">${p.id}</p>
    <h3 class="card-title">${p.name}</h3>
    <p class="card-desc">${p.description}</p>
    <div class="card-specs">${specsHtml}</div>
  </div>
  <div class="card-footer">
    <div class="price-block">
      <div class="price-amount">${price}</div>
      <div class="price-unit">сом / шт</div>
    </div>
    <button
      class="order-btn"
      data-name="${p.name.replace(/"/g,'&quot;')}"
      data-sku="${p.id}"
      data-price="${price}">
      <span class="wa-icon">💬</span> Заказать
    </button>
  </div>
</article>`;
}

function renderGrid() {
  const grid  = document.getElementById('product-grid');
  const empty = document.getElementById('empty-state');

  if (filteredProds.length === 0) {
    grid.innerHTML = '';
    grid.style.display = 'none';
    empty.style.display = 'block';
    return;
  }
  empty.style.display = 'none';
  grid.style.display = 'grid';
  grid.innerHTML = filteredProds.map((p, i) => renderCard(p, i)).join('');
}

function updateSectionTitle() {
  const heading = document.getElementById('section-heading');
  const sub     = document.getElementById('section-sub');
  if (activeCategory === 'all') {
    heading.textContent = searchQuery ? `Поиск: «${searchQuery}»` : 'Весь каталог';
    sub.textContent     = `Найдено ${filteredProds.length} товаров`;
  } else {
    const cat = CATEGORIES.find(c => c.key === activeCategory);
    heading.textContent = cat.label;
    sub.textContent     = cat.sub;
  }
}

function hideSkeleton() {
  document.getElementById('skeleton-grid').style.display = 'none';
  // renderGrid() will set product-grid display:grid after applyFilters
}

// ─── WHATSAPP ────────────────────────────────────────────────
function handleOrderClick(btn) {
  const { name, sku, price } = btn.dataset;
  const msg = `Здравствуйте! Хочу заказать: ${name} (арт. ${sku}) — ${price} сом. Подскажите наличие и условия доставки.`;
  window.open(`https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(msg)}`, '_blank');
}

// delegate clicks on grid
document.getElementById('product-grid').addEventListener('click', e => {
  const btn = e.target.closest('.order-btn');
  if (btn) handleOrderClick(btn);
});

// ─── RESET ───────────────────────────────────────────────────
window.resetFilters = function() {
  searchQuery    = '';
  activeCategory = 'all';
  sortMode       = 'default';
  document.getElementById('search-input').value = '';
  document.getElementById('sort-select').value  = 'default';
  document.querySelectorAll('.tab-btn').forEach(b =>
    b.classList.toggle('active', b.dataset.cat === 'all')
  );
  applyFilters();
};

// ─── LISTENERS ───────────────────────────────────────────────
let searchTimer;
document.getElementById('search-input').addEventListener('input', e => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => {
    searchQuery = e.target.value.trim();
    applyFilters();
  }, 180);
});

document.getElementById('sort-select').addEventListener('change', e => {
  sortMode = e.target.value;
  applyFilters();
});

document.querySelectorAll('.tab-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    activeCategory = btn.dataset.cat;
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    applyFilters();
    // smooth scroll to catalog
    document.getElementById('catalog-anchor').scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
});

// ─── SCROLL REVEAL ───────────────────────────────────────────
const observer = new IntersectionObserver(entries => {
  entries.forEach(e => { if (e.isIntersecting) e.target.classList.add('visible'); });
}, { threshold: 0.1 });
document.querySelectorAll('.reveal').forEach(el => observer.observe(el));

// ─── INIT ────────────────────────────────────────────────────
loadAll();