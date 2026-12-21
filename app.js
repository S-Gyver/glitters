'use strict';
/* ==========================================================================
   Whatever Glitters — Full Shopee-Style E-Commerce Engine + Seller Center
   ========================================================================== */

const STORAGE_KEY = 'wg-store-v1';
const WG_SUPABASE_URL = 'https://pvamvqzpyeimrypwiepn.supabase.co';
const WG_SUPABASE_KEY = 'sb_publishable_dTe9IXfud8n_um0KrMHgjA_Ni-rnkKd';
const WG_STORE_KEY = 'wg_shop_products_v1';
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const baht = (n) => '฿' + Number(n || 0).toLocaleString('th-TH');
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* --------------------------------------------------------------------------
   1) STATE & PERSISTENCE
   -------------------------------------------------------------------------- */
function loadState() {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
    if (raw && Array.isArray(raw.products)) return raw;
  } catch (_) {}
  return {
    products: JSON.parse(JSON.stringify(DEFAULT_PRODUCTS)),
    vouchers: JSON.parse(JSON.stringify(DEFAULT_VOUCHERS)),
    collectedVouchers: ['WELCOME50'],
    cart: [],
    wishlist: ['wg-01'],
    orders: [],
    searchHistory: ['เดรสซาติน', 'เบลเซอร์ทวีด'],
    address: { name: '', phone: '', detail: '' },
    selectedVoucherCode: '',
  };
}

let state = loadState();
let cloudPushTimer = null;
const saveState = (syncProducts = false) => {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (_) {}
  if (syncProducts) {
    clearTimeout(cloudPushTimer);
    cloudPushTimer = setTimeout(() => {
      pushProductsToSupabase().catch(() => {});
    }, 500);
  }
};

function normalizeCloudProduct(p, idx = 0) {
  const images = Array.isArray(p.images) ? p.images.filter(Boolean) : (p.imageUrl ? [p.imageUrl] : []);
  const colors = Array.isArray(p.colors) && p.colors.length
    ? p.colors
    : [{ name: 'มาตรฐาน', hex: '#1c1b20' }];
  const sizes = Array.isArray(p.sizes) && p.sizes.length ? p.sizes : ['Freesize'];
  const price = Math.max(1, Math.round(Number(p.price) || 0));
  const orig = Math.round(Number(p.originalPrice) || 0);
  return {
    id: String(p.id || p.sku || `sp-${Date.now()}-${idx}`),
    sku: String(p.sku || p.id || ''),
    itemid: String(p.itemid || ''),
    name: String(p.name || 'สินค้าไม่มีชื่อ'),
    category: p.category || 'dress',
    shape: p.shape || p.category || 'dress',
    price,
    originalPrice: orig > price ? orig : Math.round(price * 1.25),
    costPrice: Math.round(Number(p.costPrice) || price),
    stock: Math.max(0, parseInt(p.stock ?? 10, 10) || 0),
    sold: Math.max(0, parseInt(p.sold ?? 0, 10) || 0),
    rating: Number(p.rating || 4.9),
    isMall: p.isMall !== false,
    isFlashSale: Boolean(p.isFlashSale),
    flashSoldPct: Number(p.flashSoldPct || 65),
    createdAt: Number(p.createdAt || Date.now()),
    colors,
    sizes,
    models: Array.isArray(p.models) ? p.models : [],
    imageUrl: p.imageUrl || images[0] || '',
    images,
    videoUrl: p.videoUrl || '',
    sourceUrl: p.sourceUrl || '',
    description: String(p.description || ''),
    reviews: Array.isArray(p.reviews) ? p.reviews : [],
  };
}

async function pullProductsFromSupabase(showMsg = false) {
  try {
    const res = await fetch(
      `${WG_SUPABASE_URL}/rest/v1/system_settings?select=value&key=eq.${encodeURIComponent(WG_STORE_KEY)}`,
      { headers: { apikey: WG_SUPABASE_KEY, Authorization: `Bearer ${WG_SUPABASE_KEY}` } }
    );
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const rows = await res.json();
    const cloudList = rows?.[0]?.value;
    if (Array.isArray(cloudList) && cloudList.length > 0) {
      state.products = cloudList.map((p, idx) => normalizeCloudProduct(p, idx));
      saveState(false);
      renderFlashSale();
      renderCategories();
      renderProducts();
      if ($('#adminModal')?.classList.contains('open')) renderAdmin();
      if (showMsg) showToast(`☁️ ซิงก์สินค้าจากคลัง Supabase แล้ว (${state.products.length} รายการ)`);
      return state.products.length;
    }
    if (showMsg) showToast('ยังไม่มีสินค้าที่ดูดเข้าคลัง Supabase (ใช้ S-Gyver Assistant ดูดจาก Shopee ได้เลย)');
    return 0;
  } catch (err) {
    if (showMsg) showToast(`ซิงก์ไม่สำเร็จ: ${err.message}`);
    return -1;
  }
}

async function pushProductsToSupabase() {
  const res = await fetch(`${WG_SUPABASE_URL}/rest/v1/system_settings`, {
    method: 'POST',
    headers: {
      apikey: WG_SUPABASE_KEY,
      Authorization: `Bearer ${WG_SUPABASE_KEY}`,
      'Content-Type': 'application/json',
      Prefer: 'resolution=merge-duplicates',
    },
    body: JSON.stringify({
      key: WG_STORE_KEY,
      value: state.products,
      updated_at: new Date().toISOString(),
    }),
  });
  return res.ok;
}

// UI Filter State
const ui = {
  category: 'all',
  sort: 'popular',
  priceRange: 'all',
  query: '',
  flashOnly: false,
  slide: 0,
  orderTab: 'all',
  adminTab: 'products',
  checkoutDraftItems: null, // null = use checked cart items; array = Buy Now direct
  payMethod: 'promptpay',
  shipMethod: 'standard',
  slipDataUrl: '',
};

/* --------------------------------------------------------------------------
   2) TOAST & MODALS
   -------------------------------------------------------------------------- */
let toastTimer = null;
function showToast(msg) {
  const el = $('#toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2500);
}

function openModal(id) {
  const m = document.getElementById(id);
  if (!m) return;
  m.classList.add('open');
  m.setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';
}

function closeModal(id) {
  const m = document.getElementById(id);
  if (!m) return;
  m.classList.remove('open');
  m.setAttribute('aria-hidden', 'true');
  if (!$$('.modal.open').length) document.body.style.overflow = '';
}

$$('.modal').forEach((m) => {
  m.addEventListener('click', (e) => {
    if (e.target === m || e.target.closest('[data-close]')) closeModal(m.id);
  });
});

window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    const opened = $$('.modal.open');
    if (opened.length) closeModal(opened[opened.length - 1].id);
  }
});

/* --------------------------------------------------------------------------
   3) HEADER BADGES & HERO CAROUSEL & FLASH COUNTDOWN
   -------------------------------------------------------------------------- */
function updateHeaderBadges() {
  const cartQty = state.cart.reduce((sum, it) => sum + it.qty, 0);
  const cb = $('#cartBadge');
  cb.textContent = cartQty;
  cb.classList.toggle('empty', cartQty === 0);

  const wb = $('#wishBadge');
  wb.textContent = state.wishlist.length;
  wb.classList.toggle('empty', state.wishlist.length === 0);

  const ob = $('#orderCountBadge');
  const activeOrders = state.orders.filter((o) => o.status !== 'completed' && o.status !== 'cancelled').length;
  ob.textContent = activeOrders ? `(${activeOrders})` : '';
}

function initCarousel() {
  const slides = $$('#carouselTrack .slide');
  const dotsWrap = $('#carouselDots');
  dotsWrap.innerHTML = slides.map((_, i) =>
    `<button class="carousel-dot ${i === 0 ? 'active' : ''}" data-slide="${i}" type="button" aria-label="สไลด์ ${i + 1}"></button>`
  ).join('');

  const go = (idx) => {
    ui.slide = (idx + slides.length) % slides.length;
    $('#carouselTrack').style.transform = `translateX(-${ui.slide * 100}%)`;
    $$('.carousel-dot', dotsWrap).forEach((d, i) => d.classList.toggle('active', i === ui.slide));
  };

  $('#prevSlide').addEventListener('click', () => go(ui.slide - 1));
  $('#nextSlide').addEventListener('click', () => go(ui.slide + 1));
  dotsWrap.addEventListener('click', (e) => {
    const d = e.target.closest('[data-slide]');
    if (d) go(Number(d.dataset.slide));
  });
  setInterval(() => go(ui.slide + 1), 5500);
}

function initFlashCountdown() {
  let remain = 2 * 3600 + 45 * 60 + 18;
  const tick = () => {
    const h = String(Math.floor(remain / 3600)).padStart(2, '0');
    const m = String(Math.floor((remain % 3600) / 60)).padStart(2, '0');
    const s = String(remain % 60).padStart(2, '0');
    $('#cdH').textContent = h;
    $('#cdM').textContent = m;
    $('#cdS').textContent = s;
    remain = remain > 0 ? remain - 1 : 3 * 3600;
  };
  tick();
  setInterval(tick, 1000);
}

/* --------------------------------------------------------------------------
   4) RENDER VOUCHERS, FLASH SALE, CATEGORIES, PRODUCT GRID
   -------------------------------------------------------------------------- */
function renderVouchers() {
  const wrap = $('#voucherRow');
  wrap.innerHTML = state.vouchers.map((v) => {
    const collected = state.collectedVouchers.includes(v.code);
    return `
      <div class="voucher-ticket">
        <div class="voucher-left">
          <strong>${esc(v.badge)}</strong>
          <small>${v.type === 'shipping' ? 'FREE SHIP' : 'DISCOUNT'}</small>
        </div>
        <div class="voucher-body">
          <div>
            <h4>${esc(v.title)}</h4>
            <p>${esc(v.desc)}</p>
          </div>
          <div class="voucher-foot">
            <span class="voucher-code">${esc(v.code)}</span>
            <button type="button" class="btn btn-sm ${collected ? 'btn-outline' : 'btn-gold'}" data-collect="${esc(v.code)}">
              ${collected ? 'เก็บแล้ว ✓' : 'เก็บโค้ด'}
            </button>
          </div>
        </div>
      </div>`;
  }).join('');
}

$('#voucherRow').addEventListener('click', (e) => {
  const btn = e.target.closest('[data-collect]');
  if (!btn) return;
  const code = btn.dataset.collect;
  if (!state.collectedVouchers.includes(code)) {
    state.collectedVouchers.push(code);
    saveState();
    renderVouchers();
    showToast(`เก็บโค้ด ${code} เรียบร้อย ✨ ใช้ได้ที่หน้าตะกร้า`);
  } else {
    state.selectedVoucherCode = code;
    saveState();
    showToast(`เลือกใช้โค้ด ${code} ในตะกร้าแล้ว`);
  }
});

function discountPercent(p) {
  if (!p.originalPrice || p.originalPrice <= p.price) return 0;
  return Math.round(((p.originalPrice - p.price) / p.originalPrice) * 100);
}

function renderFlashSale() {
  const items = state.products.filter((p) => p.isFlashSale).slice(0, 5);
  $('#flashRow').innerHTML = items.map((p) => {
    const disc = discountPercent(p);
    return `
      <article class="flash-card" data-open-product="${p.id}">
        <div class="flash-img">
          ${getProductVisualHTML(p, p.colors[0]?.hex, 0)}
          ${disc ? `<span class="discount-tag">-${disc}%</span>` : ''}
        </div>
        <div class="flash-info">
          <div>
            <span class="flash-price">${baht(p.price)}</span>
            ${p.originalPrice > p.price ? `<span class="flash-old">${baht(p.originalPrice)}</span>` : ''}
          </div>
          <div class="sold-bar">
            <div class="sold-fill" style="width:${p.flashSoldPct || 70}%"></div>
            <span>🔥 ขายแล้ว ${p.sold} ชิ้น</span>
          </div>
        </div>
      </article>`;
  }).join('');
}

function renderCategories() {
  $('#categoryRow').innerHTML = CATEGORIES.map((c) => `
    <button type="button" class="cat-btn ${ui.category === c.id && !ui.flashOnly ? 'active' : ''}" data-cat="${c.id}">
      <span class="cat-ico">${c.icon}</span>
      <span>${esc(c.name)}</span>
    </button>`).join('');
}

$('#categoryRow').addEventListener('click', (e) => {
  const btn = e.target.closest('[data-cat]');
  if (!btn) return;
  ui.category = btn.dataset.cat;
  ui.flashOnly = false;
  renderCategories();
  renderProducts();
});

function getFilteredProducts() {
  let list = [...state.products];
  if (ui.flashOnly) list = list.filter((p) => p.isFlashSale || discountPercent(p) >= 25);
  if (ui.category !== 'all') list = list.filter((p) => p.category === ui.category);
  if (ui.query.trim()) {
    const q = ui.query.trim().toLowerCase();
    list = list.filter((p) =>
      p.name.toLowerCase().includes(q) ||
      p.description.toLowerCase().includes(q) ||
      (CATEGORIES.find((c) => c.id === p.category)?.name || '').toLowerCase().includes(q)
    );
  }
  if (ui.priceRange !== 'all') {
    const [min, max] = ui.priceRange.split('-').map(Number);
    list = list.filter((p) => p.price >= min && p.price <= max);
  }
  if (ui.sort === 'latest') list.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  else if (ui.sort === 'sales') list.sort((a, b) => b.sold - a.sold);
  else if (ui.sort === 'price-asc') list.sort((a, b) => a.price - b.price);
  else if (ui.sort === 'price-desc') list.sort((a, b) => b.price - a.price);
  else list.sort((a, b) => (b.rating * 100 + b.sold * 0.2) - (a.rating * 100 + a.sold * 0.2));
  return list;
}

function renderProducts() {
  const list = getFilteredProducts();
  const catObj = CATEGORIES.find((c) => c.id === ui.category);
  $('#catalogHeading').textContent = ui.flashOnly
    ? '⚡ สินค้าลดราคาพิเศษ (Flash Deals)'
    : ui.query
      ? `🔍 ผลการค้นหา "${ui.query}"`
      : `🛍️ ${catObj && catObj.id !== 'all' ? catObj.name : 'สินค้าแนะนำประจำวัน'}`;
  $('#resultCount').textContent = `พบ ${list.length} รายการ`;

  const grid = $('#productGrid');
  if (!list.length) {
    grid.innerHTML = `<div class="empty-state">ไม่พบสินค้าที่ตรงกับเงื่อนไข ลองล้างตัวกรองหรือค้นหาคำอื่นดูนะครับ ✨</div>`;
    return;
  }

  grid.innerHTML = list.map((p) => {
    const disc = discountPercent(p);
    const wished = state.wishlist.includes(p.id);
    return `
      <article class="product-card" data-open-product="${p.id}">
        <div class="p-thumb">
          ${getProductVisualHTML(p, p.colors[0]?.hex, 0)}
          <div class="p-badges">
            ${p.isMall ? '<span class="mall-badge">✦ Mall</span>' : ''}
          </div>
          ${disc ? `<span class="discount-tag p-disc">-${disc}%</span>` : ''}
          <button type="button" class="p-wish ${wished ? 'active' : ''}" data-wish="${p.id}" aria-label="ถูกใจ">
            ${wished ? '♥' : '♡'}
          </button>
        </div>
        <div class="p-body">
          <h3 class="p-name">${esc(p.name)}</h3>
          <div class="p-swatches">
            ${p.colors.slice(0, 4).map((c) => `<span class="p-dot" style="background:${c.hex}" title="${esc(c.name)}"></span>`).join('')}
            ${p.stock <= 5 ? `<small style="color:var(--danger);font-size:11px;margin-left:auto">เหลือ ${p.stock} ชิ้น</small>` : ''}
          </div>
          <div class="p-price-row">
            <span class="p-price">${baht(p.price)}</span>
            ${p.originalPrice > p.price ? `<span class="p-old">${baht(p.originalPrice)}</span>` : ''}
          </div>
          <div class="p-meta">
            <span><span class="stars">★</span> ${Number(p.rating).toFixed(1)}</span>
            <span>ขายแล้ว ${p.sold} ชิ้น</span>
          </div>
        </div>
      </article>`;
  }).join('');
}

/* --------------------------------------------------------------------------
   5) PRODUCT DETAIL MODAL
   -------------------------------------------------------------------------- */
function openProductDetail(productId) {
  const p = state.products.find((x) => x.id === productId);
  if (!p) return;

  const sel = {
    colorIdx: 0,
    size: p.sizes[0] || 'Free Size',
    qty: 1,
    thumbIdx: 0,
    tab: 'desc',
    reviewRating: 5,
  };

  const render = () => {
    const color = p.colors[sel.colorIdx] || { name: 'มาตรฐาน', hex: '#1c1b20' };
    const disc = discountPercent(p);
    const wished = state.wishlist.includes(p.id);

    $('#productModalBody').innerHTML = `
      <div class="pd-grid">
        <div>
          <div class="pd-gallery-main">
            ${getProductVisualHTML(p, color.hex, sel.thumbIdx)}
          </div>
          <div class="pd-thumbs">
            ${[0, 1, 2].map((idx) => `
              <button type="button" class="pd-thumb ${sel.thumbIdx === idx ? 'active' : ''}" data-thumb="${idx}">
                ${getProductVisualHTML(p, color.hex, idx)}
              </button>`).join('')}
          </div>
        </div>

        <div>
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
            <span class="mall-badge">✦ Official Mall</span>
            ${p.isFlashSale ? '<span class="discount-tag">⚡ Flash Sale</span>' : ''}
            <button type="button" class="btn btn-outline btn-sm" id="pdWishBtn" style="margin-left:auto">
              ${wished ? '♥ บันทึกแล้ว' : '♡ เพิ่มรายการถูกใจ'}
            </button>
          </div>

          <h3 class="pd-title">${esc(p.name)}</h3>
          <div class="pd-stats">
            <span><b class="stars">★★★★★</b> ${Number(p.rating).toFixed(1)}</span>
            <span>|</span>
            <span>${(p.reviews || []).length} รีวิว</span>
            <span>|</span>
            <span>ขายแล้ว ${p.sold} ชิ้น</span>
          </div>

          <div class="pd-price-box">
            <span class="now">${baht(p.price)}</span>
            ${p.originalPrice > p.price ? `<span class="old">${baht(p.originalPrice)}</span>` : ''}
            ${disc ? `<span class="discount-tag">ลด ${disc}%</span>` : ''}
          </div>

          <div class="opt-group">
            <div class="opt-label">สี: <span style="color:var(--gold-dark)">${esc(color.name)}</span></div>
            <div class="opt-list">
              ${p.colors.map((c, i) => `
                <button type="button" class="color-chip ${sel.colorIdx === i ? 'active' : ''}" data-cidx="${i}">
                  <span class="color-swatch" style="background:${c.hex}"></span>${esc(c.name)}
                </button>`).join('')}
            </div>
          </div>

          <div class="opt-group">
            <div class="opt-label">
              <span>ไซส์: <b style="color:var(--gold-dark)">${esc(sel.size)}</b></span>
              <button type="button" class="btn btn-outline btn-sm" id="btnToggleSizeGuide">📏 ตารางไซส์</button>
            </div>
            <div class="opt-list">
              ${p.sizes.map((sz) => `
                <button type="button" class="size-chip ${sel.size === sz ? 'active' : ''}" data-sz="${esc(sz)}">${esc(sz)}</button>
              `).join('')}
            </div>
            <div class="size-guide-box" id="sizeGuideBox">
              <b>ตารางเทียบไซส์มาตรฐาน (นิ้ว)</b>
              <table>
                <tr><th>ไซส์</th><th>อก</th><th>เอว</th><th>สะโพก</th></tr>
                <tr><td>S</td><td>31–33</td><td>24–26</td><td>34–36</td></tr>
                <tr><td>M</td><td>33–35</td><td>26–28</td><td>36–38</td></tr>
                <tr><td>L</td><td>35–37</td><td>28–30</td><td>38–40</td></tr>
                <tr><td>XL</td><td>37–39</td><td>30–32</td><td>40–42</td></tr>
              </table>
            </div>
          </div>

          <div class="opt-group">
            <div class="opt-label">จำนวน (มีสินค้า ${p.stock} ชิ้น)</div>
            <div class="qty-row">
              <div class="qty-box">
                <button type="button" id="pdQtyMinus">−</button>
                <span>${sel.qty}</span>
                <button type="button" id="pdQtyPlus">+</button>
              </div>
              <small style="color:var(--text-muted)">ส่งฟรีเมื่อครบ ${baht(STORE_CONFIG.FREE_SHIP_MIN)}</small>
            </div>
          </div>

          <div class="pd-actions">
            <button type="button" class="btn btn-dark btn-lg" id="pdAddCart" ${p.stock < 1 ? 'disabled' : ''}>🛒 เพิ่มลงตะกร้า</button>
            <button type="button" class="btn btn-gold btn-lg" id="pdBuyNow" ${p.stock < 1 ? 'disabled' : ''}>ซื้อสินค้าเลย</button>
          </div>
        </div>
      </div>

      <div class="pd-tabs">
        <div class="tab-btns">
          <button type="button" class="tab-btn ${sel.tab === 'desc' ? 'active' : ''}" data-pdtab="desc">รายละเอียดสินค้า</button>
          <button type="button" class="tab-btn ${sel.tab === 'reviews' ? 'active' : ''}" data-pdtab="reviews">รีวิวจากลูกค้า (${(p.reviews || []).length})</button>
        </div>

        ${sel.tab === 'desc' ? `
          <div style="font-size:14px;color:var(--text);line-height:1.8">
            <p>${esc(p.description)}</p>
            <ul style="margin-top:10px;padding-left:18px;color:var(--text-muted)">
              <li>แบรนด์แท้ 100% ส่งตรงจากสตูดิโอ Whatever Glitters</li>
              <li>จัดส่งทุกวันจันทร์–เสาร์ ตัดรอบ 14:00 น.</li>
              <li>ใส่ไม่พอดี เปลี่ยนไซส์ฟรีภายใน 7 วันหลังได้รับสินค้า</li>
            </ul>
          </div>
        ` : `
          <form class="review-form" id="reviewForm">
            <b>เขียนรีวิวสินค้านี้</b>
            <div style="display:flex;gap:8px;flex-wrap:wrap">
              <input id="rvName" placeholder="ชื่อของคุณ (เช่น คุณมายด์)" required style="flex:1;padding:7px 10px;border:1px solid var(--border);border-radius:8px">
              <select id="rvStars" style="padding:7px 10px;border:1px solid var(--border);border-radius:8px">
                <option value="5">★★★★★ (5 ดาว)</option>
                <option value="4">★★★★☆ (4 ดาว)</option>
                <option value="3">★★★☆☆ (3 ดาว)</option>
              </select>
            </div>
            <textarea id="rvText" rows="2" placeholder="เล่าความประทับใจ เนื้อผ้า ทรงชุด..." required style="padding:8px 10px;border:1px solid var(--border);border-radius:8px"></textarea>
            <button type="submit" class="btn btn-gold btn-sm" style="justify-self:start">ส่งรีวิว</button>
          </form>
          <div>
            ${(p.reviews && p.reviews.length) ? p.reviews.map((r) => `
              <div class="review-item">
                <div style="display:flex;justify-content:space-between">
                  <b>${esc(r.user)}</b>
                  <small style="color:var(--text-muted)">${esc(r.date)}</small>
                </div>
                <div class="stars">${'★'.repeat(r.rating)}${'☆'.repeat(5 - r.rating)} <small style="color:var(--text-muted)">ตัวเลือก: ${esc(r.variant || '-')}</small></div>
                <p style="margin-top:4px">${esc(r.text)}</p>
              </div>`).join('') : '<p style="color:var(--text-muted);font-size:13px">ยังไม่มีรีวิว เป็นคนแรกที่รีวิวสินค้านี้ได้เลยครับ ✨</p>'}
          </div>
        `}
      </div>
    `;

    // Bind inside modal
    const body = $('#productModalBody');
    $$('[data-thumb]', body).forEach((b) => b.addEventListener('click', () => { sel.thumbIdx = Number(b.dataset.thumb); render(); }));
    $$('[data-cidx]', body).forEach((b) => b.addEventListener('click', () => { sel.colorIdx = Number(b.dataset.cidx); render(); }));
    $$('[data-sz]', body).forEach((b) => b.addEventListener('click', () => { sel.size = b.dataset.sz; render(); }));
    $$('[data-pdtab]', body).forEach((b) => b.addEventListener('click', () => { sel.tab = b.dataset.pdtab; render(); }));

    $('#btnToggleSizeGuide', body).addEventListener('click', () => $('#sizeGuideBox', body).classList.toggle('open'));
    $('#pdQtyMinus', body).addEventListener('click', () => { if (sel.qty > 1) { sel.qty--; render(); } });
    $('#pdQtyPlus', body).addEventListener('click', () => { if (sel.qty < p.stock) { sel.qty++; render(); } });
    $('#pdWishBtn', body).addEventListener('click', () => { toggleWishlist(p.id); render(); });

    $('#pdAddCart', body).addEventListener('click', () => {
      addToCart(p, color, sel.size, sel.qty);
      showToast(`เพิ่ม "${p.name}" ลงตะกร้าแล้ว 🛒`);
    });
    $('#pdBuyNow', body).addEventListener('click', () => {
      ui.checkoutDraftItems = [{
        key: `${p.id}|${color.name}|${sel.size}`,
        productId: p.id,
        name: p.name,
        price: p.price,
        colorName: color.name,
        colorHex: color.hex,
        size: sel.size,
        qty: sel.qty,
        checked: true,
      }];
      closeModal('productModal');
      openCheckoutModal();
    });

    const rf = $('#reviewForm', body);
    if (rf) {
      rf.addEventListener('submit', (e) => {
        e.preventDefault();
        const user = $('#rvName', rf).value.trim();
        const rating = Number($('#rvStars', rf).value);
        const text = $('#rvText', rf).value.trim();
        p.reviews = p.reviews || [];
        p.reviews.unshift({ user, rating, text, date: 'เมื่อสักครู่', variant: `${color.name} / ${sel.size}` });
        const avg = p.reviews.reduce((a, r) => a + r.rating, 0) / p.reviews.length;
        p.rating = Number(avg.toFixed(1));
        saveState();
        renderProducts();
        render();
        showToast('ขอบคุณสำหรับรีวิวครับ ✨');
      });
    }
  };

  render();
  openModal('productModal');
}

/* --------------------------------------------------------------------------
   6) WISHLIST & CART LOGIC
   -------------------------------------------------------------------------- */
function toggleWishlist(productId) {
  const idx = state.wishlist.indexOf(productId);
  if (idx >= 0) {
    state.wishlist.splice(idx, 1);
    showToast('นำออกจากรายการถูกใจแล้ว');
  } else {
    state.wishlist.push(productId);
    showToast('บันทึกไว้ในรายการถูกใจแล้ว ♡');
  }
  saveState();
  updateHeaderBadges();
  renderProducts();
}

function renderWishlist() {
  const body = $('#wishlistBody');
  const items = state.wishlist.map((id) => state.products.find((p) => p.id === id)).filter(Boolean);
  if (!items.length) {
    body.innerHTML = `<div class="empty-state">ยังไม่มีสินค้าที่ถูกใจ กดปุ่ม ♡ บนสินค้าที่ชอบได้เลย ✨</div>`;
    return;
  }
  body.innerHTML = items.map((p) => `
    <div class="cart-item" style="grid-template-columns:68px 1fr auto">
      <div class="cart-thumb">${getProductVisualHTML(p, p.colors[0]?.hex, 0)}</div>
      <div class="cart-info">
        <h4>${esc(p.name)}</h4>
        <div class="cart-price">${baht(p.price)}</div>
      </div>
      <div style="display:flex;flex-direction:column;gap:6px">
        <button type="button" class="btn btn-gold btn-sm" data-wish-view="${p.id}">ดูสินค้า</button>
        <button type="button" class="btn btn-outline btn-sm" data-wish-rm="${p.id}">ลบ</button>
      </div>
    </div>`).join('');
}

$('#wishlistBody').addEventListener('click', (e) => {
  const v = e.target.closest('[data-wish-view]');
  if (v) { closeModal('wishlistModal'); openProductDetail(v.dataset.wishView); return; }
  const r = e.target.closest('[data-wish-rm]');
  if (r) { toggleWishlist(r.dataset.wishRm); renderWishlist(); }
});

function addToCart(p, color, size, qty = 1) {
  const key = `${p.id}|${color.name}|${size}`;
  const found = state.cart.find((x) => x.key === key);
  if (found) {
    found.qty = Math.min(p.stock, found.qty + qty);
    found.checked = true;
  } else {
    state.cart.push({
      key,
      productId: p.id,
      name: p.name,
      price: p.price,
      colorName: color.name,
      colorHex: color.hex,
      size,
      qty,
      checked: true,
    });
  }
  saveState();
  updateHeaderBadges();
}

function calcOrderPricing(items, voucherCode, shipMethod = 'standard', payMethod = 'promptpay') {
  const subtotal = items.reduce((s, it) => s + it.price * it.qty, 0);
  let shipping = items.length ? (shipMethod === 'express' ? STORE_CONFIG.EXPRESS_SHIP : STORE_CONFIG.STANDARD_SHIP) : 0;
  if (subtotal >= STORE_CONFIG.FREE_SHIP_MIN && shipMethod === 'standard') shipping = 0;

  let discount = 0;
  let shipDiscount = 0;
  let voucherMsg = '';
  const v = state.vouchers.find((x) => x.code === voucherCode);
  if (v && items.length) {
    if (subtotal >= v.minSpend) {
      if (v.type === 'fixed') discount = v.value;
      else if (v.type === 'percent') discount = Math.min(Math.round(subtotal * (v.value / 100)), v.maxDiscount || 9999);
      else if (v.type === 'shipping') shipDiscount = Math.min(shipping, v.value);
      voucherMsg = `ใช้โค้ด ${v.code} สำเร็จ`;
    } else {
      voucherMsg = `ช้อปเพิ่มอีก ${baht(v.minSpend - subtotal)} เพื่อใช้โค้ด ${v.code}`;
    }
  }
  const codFee = payMethod === 'cod' && items.length ? STORE_CONFIG.COD_FEE : 0;
  const total = Math.max(0, subtotal - discount + Math.max(0, shipping - shipDiscount) + codFee);
  return { subtotal, shipping, discount, shipDiscount, codFee, total, voucherMsg };
}

function renderCart() {
  const body = $('#cartBody');
  const foot = $('#cartFoot');
  if (!state.cart.length) {
    body.innerHTML = `<div class="empty-state">ตะกร้ายังว่างอยู่ครับ 🛍️<br><br><button class="btn btn-gold" type="button" data-close>ไปเลือกช้อปเสื้อผ้า</button></div>`;
    foot.innerHTML = '';
    return;
  }

  const allChecked = state.cart.every((it) => it.checked);
  body.innerHTML = `
    <label style="display:flex;align-items:center;gap:8px;padding-bottom:10px;border-bottom:1px solid var(--border);font-size:13px;font-weight:600;cursor:pointer">
      <input type="checkbox" id="cartSelectAll" ${allChecked ? 'checked' : ''}> เลือกทั้งหมด (${state.cart.length} รายการ)
    </label>
    ${state.cart.map((it) => {
      const prod = state.products.find((p) => p.id === it.productId) || { id: it.productId, name: it.name, shape: 'top', colors: [{ hex: it.colorHex }] };
      return `
        <div class="cart-item" data-ckey="${esc(it.key)}">
          <input type="checkbox" class="cart-chk" ${it.checked ? 'checked' : ''}>
          <div class="cart-thumb">${getProductVisualHTML(prod, it.colorHex, 0)}</div>
          <div class="cart-info">
            <h4>${esc(it.name)}</h4>
            <small>สี: ${esc(it.colorName)} · ไซส์: ${esc(it.size)}</small>
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px">
              <span class="cart-price">${baht(it.price * it.qty)}</span>
              <div class="qty-box">
                <button type="button" data-cq="-1">−</button>
                <span>${it.qty}</span>
                <button type="button" data-cq="1">+</button>
              </div>
            </div>
          </div>
          <button type="button" class="icon-btn" data-cdel aria-label="ลบ" style="width:28px;height:28px;font-size:12px">✕</button>
        </div>`;
    }).join('')}
  `;

  const checkedItems = state.cart.filter((it) => it.checked);
  const pricing = calcOrderPricing(checkedItems, state.selectedVoucherCode);
  const collected = state.vouchers.filter((v) => state.collectedVouchers.includes(v.code));

  foot.innerHTML = `
    <div class="voucher-apply-row">
      <select id="cartVoucherSelect">
        <option value="">🎟️ เลือกโค้ดส่วนลดที่เก็บไว้ (${collected.length})</option>
        ${collected.map((v) => `<option value="${esc(v.code)}" ${state.selectedVoucherCode === v.code ? 'selected' : ''}>${esc(v.code)} — ${esc(v.title)}</option>`).join('')}
      </select>
    </div>
    ${pricing.voucherMsg ? `<div style="font-size:12px;color:var(--gold-dark);margin-bottom:8px">✨ ${esc(pricing.voucherMsg)}</div>` : ''}
    <div class="cart-sum-row"><span>ยอดสินค้า (${checkedItems.reduce((a, b) => a + b.qty, 0)} ชิ้น)</span><span>${baht(pricing.subtotal)}</span></div>
    ${pricing.discount ? `<div class="cart-sum-row" style="color:var(--success)"><span>ส่วนลดโค้ด</span><span>−${baht(pricing.discount)}</span></div>` : ''}
    <div class="cart-sum-row"><span>ค่าจัดส่ง Standard</span><span>${pricing.shipping - pricing.shipDiscount === 0 ? '<b style="color:var(--success)">ฟรี!</b>' : baht(pricing.shipping - pricing.shipDiscount)}</span></div>
    <div class="cart-sum-row total"><span>ยอดชำระสุทธิ</span><b>${baht(pricing.total)}</b></div>
    <button type="button" class="btn btn-gold btn-lg btn-block" id="btnGoCheckout" style="margin-top:10px" ${!checkedItems.length ? 'disabled' : ''}>
      สั่งซื้อสินค้า (${checkedItems.length})
    </button>
  `;

  $('#cartSelectAll', body).addEventListener('change', (e) => {
    state.cart.forEach((it) => { it.checked = e.target.checked; });
    saveState();
    renderCart();
  });
  $('#cartVoucherSelect', foot).addEventListener('change', (e) => {
    state.selectedVoucherCode = e.target.value;
    saveState();
    renderCart();
  });
  $('#btnGoCheckout', foot).addEventListener('click', () => {
    ui.checkoutDraftItems = null;
    closeModal('cartModal');
    openCheckoutModal();
  });
}

$('#cartBody').addEventListener('click', (e) => {
  const row = e.target.closest('[data-ckey]');
  if (!row) return;
  const idx = state.cart.findIndex((x) => x.key === row.dataset.ckey);
  if (idx < 0) return;

  if (e.target.classList.contains('cart-chk')) {
    state.cart[idx].checked = e.target.checked;
  } else if (e.target.dataset.cq) {
    state.cart[idx].qty += Number(e.target.dataset.cq);
    if (state.cart[idx].qty <= 0) state.cart.splice(idx, 1);
  } else if (e.target.closest('[data-cdel]')) {
    state.cart.splice(idx, 1);
  } else {
    return;
  }
  saveState();
  updateHeaderBadges();
  renderCart();
});

/* --------------------------------------------------------------------------
   7) PROMPTPAY EMVCo QR GENERATOR + CHECKOUT MODAL
   -------------------------------------------------------------------------- */
function crc16(str) {
  let crc = 0xffff;
  for (let i = 0; i < str.length; i++) {
    crc ^= str.charCodeAt(i) << 8;
    for (let j = 0; j < 8; j++) crc = (crc & 0x8000) ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}
function tlv(id, val) { return id + String(val.length).padStart(2, '0') + val; }
function buildPromptPayPayload(id, amount) {
  const digits = id.replace(/\D/g, '');
  const target = digits.length >= 13 ? tlv('02', digits) : tlv('01', '0066' + digits.replace(/^0/, ''));
  const merchant = tlv('00', 'A000000677010111') + target;
  let body = tlv('00', '01') + tlv('01', '12') + tlv('29', merchant) + tlv('58', 'TH') + tlv('53', '764');
  if (amount > 0) body += tlv('54', amount.toFixed(2));
  body += '6304';
  return body + crc16(body);
}

function openCheckoutModal() {
  ui.slipDataUrl = '';
  const items = ui.checkoutDraftItems || state.cart.filter((it) => it.checked);
  if (!items.length) { showToast('กรุณาเลือกสินค้าก่อนชำระเงิน'); return; }

  const render = () => {
    const p = calcOrderPricing(items, state.selectedVoucherCode, ui.shipMethod, ui.payMethod);
    $('#checkoutBody').innerHTML = `
      <form id="checkoutForm">
        <h3 style="font-size:15px;margin-bottom:10px">📍 ที่อยู่สำหรับจัดส่ง</h3>
        <div class="form-grid" style="margin-bottom:16px">
          <label class="field">ชื่อ-นามสกุลผู้รับ
            <input id="addrName" required value="${esc(state.address.name)}" placeholder="เช่น กัญญาภัค ศรีสุข">
          </label>
          <label class="field">เบอร์โทรศัพท์
            <input id="addrPhone" required value="${esc(state.address.phone)}" placeholder="08X-XXX-XXXX">
          </label>
          <label class="field full">ที่อยู่จัดส่ง (บ้านเลขที่ / แขวง / เขต / จังหวัด / รหัสไปรษณีย์)
            <textarea id="addrDetail" rows="2" required placeholder="123/45 ถ.สุขุมวิท แขวงคลองตัน เขตคลองเตย กรุงเทพฯ 10110">${esc(state.address.detail)}</textarea>
          </label>
        </div>

        <h3 style="font-size:15px;margin-bottom:8px">🚚 รูปแบบการจัดส่ง</h3>
        <div class="form-grid" style="margin-bottom:16px">
          <label class="pay-tab ${ui.shipMethod === 'standard' ? 'active' : ''}" style="cursor:pointer">
            <input type="radio" name="ship" value="standard" ${ui.shipMethod === 'standard' ? 'checked' : ''} hidden>
            Standard (2–3 วัน) — ${p.subtotal >= STORE_CONFIG.FREE_SHIP_MIN ? 'ฟรี!' : baht(STORE_CONFIG.STANDARD_SHIP)}
          </label>
          <label class="pay-tab ${ui.shipMethod === 'express' ? 'active' : ''}" style="cursor:pointer">
            <input type="radio" name="ship" value="express" ${ui.shipMethod === 'express' ? 'checked' : ''} hidden>
            Express ด่วน (1 วัน) — ${baht(STORE_CONFIG.EXPRESS_SHIP)}
          </label>
        </div>

        <h3 style="font-size:15px;margin-bottom:6px">💳 ช่องทางการชำระเงิน</h3>
        <div class="pay-tabs">
          <button type="button" class="pay-tab ${ui.payMethod === 'promptpay' ? 'active' : ''}" data-pm="promptpay">📱 PromptPay QR</button>
          <button type="button" class="pay-tab ${ui.payMethod === 'bank' ? 'active' : ''}" data-pm="bank">🏦 โอนธนาคาร + สลิป</button>
          <button type="button" class="pay-tab ${ui.payMethod === 'cod' ? 'active' : ''}" data-pm="cod">💵 เก็บเงินปลายทาง (+฿20)</button>
        </div>

        ${ui.payMethod === 'promptpay' ? `
          <div class="qr-panel">
            <b>สแกน QR PromptPay — ${esc(STORE_CONFIG.NAME)}</b>
            <div class="qr-box" id="ppQrBox"></div>
            <div style="font-size:20px;font-weight:700;color:var(--gold-dark)">${baht(p.total)}</div>
            <small style="color:var(--text-muted)">พร้อมเพย์: ${esc(STORE_CONFIG.PROMPTPAY_ID)} (ไม่มีค่าธรรมเนียม)</small>
            <div style="margin-top:10px">
              <label class="btn btn-outline btn-sm">📎 แนบสลิปโอนเงิน (ไม่บังคับสำหรับเดโม)
                <input type="file" id="slipInput" accept="image/*" hidden>
              </label>
              ${ui.slipDataUrl ? `<img class="slip-preview" src="${ui.slipDataUrl}" alt="สลิป">` : ''}
            </div>
          </div>
        ` : ui.payMethod === 'bank' ? `
          <div class="qr-panel">
            <b>${esc(STORE_CONFIG.BANK_NAME)}</b>
            <div style="font-size:20px;font-weight:700;color:var(--obsidian);margin:4px 0">${esc(STORE_CONFIG.BANK_ACC)}</div>
            <div style="font-size:13px;color:var(--text-muted)">ชื่อบัญชี: ${esc(STORE_CONFIG.BANK_HOLDER)}</div>
            <div style="margin-top:10px;display:flex;gap:8px;justify-content:center;flex-wrap:wrap">
              <button type="button" class="btn btn-outline-gold btn-sm" id="btnCopyAcc">📋 คัดลอกเลขบัญชี</button>
              <label class="btn btn-dark btn-sm">📎 อัปโหลดสลิปโอนเงิน
                <input type="file" id="slipInput" accept="image/*" hidden>
              </label>
            </div>
            ${ui.slipDataUrl ? `<img class="slip-preview" src="${ui.slipDataUrl}" alt="สลิป">` : ''}
          </div>
        ` : `
          <div class="qr-panel">
            <b>💵 เก็บเงินปลายทาง (Cash on Delivery)</b>
            <p style="font-size:13px;color:var(--text-muted);margin-top:4px">ชำระเงินสดหรือสแกนกับพนักงานขนส่งตอนรับพัสดุ (มีค่าธรรมเนียม COD ${baht(STORE_CONFIG.COD_FEE)})</p>
          </div>
        `}

        <div style="margin-top:16px;padding:14px;background:var(--surface-soft);border-radius:10px;border:1px solid var(--border)">
          <div class="cart-sum-row"><span>สินค้า (${items.reduce((a, b) => a + b.qty, 0)} ชิ้น)</span><span>${baht(p.subtotal)}</span></div>
          ${p.discount ? `<div class="cart-sum-row" style="color:var(--success)"><span>ส่วนลดโค้ด (${esc(state.selectedVoucherCode)})</span><span>−${baht(p.discount)}</span></div>` : ''}
          <div class="cart-sum-row"><span>ค่าจัดส่ง</span><span>${p.shipping - p.shipDiscount === 0 ? 'ฟรี' : baht(p.shipping - p.shipDiscount)}</span></div>
          ${p.codFee ? `<div class="cart-sum-row"><span>ค่าธรรมเนียม COD</span><span>${baht(p.codFee)}</span></div>` : ''}
          <div class="cart-sum-row total"><span>ยอดชำระทั้งหมด</span><b>${baht(p.total)}</b></div>
        </div>

        <button type="submit" class="btn btn-gold btn-lg btn-block" style="margin-top:14px">
          ✅ ยืนยันคำสั่งซื้อ (${baht(p.total)})
        </button>
      </form>
    `;

    const body = $('#checkoutBody');
    if (ui.payMethod === 'promptpay' && typeof QRCode !== 'undefined') {
      const box = $('#ppQrBox', body);
      box.innerHTML = '';
      new QRCode(box, {
        text: buildPromptPayPayload(STORE_CONFIG.PROMPTPAY_ID, p.total),
        width: 170,
        height: 170,
        colorDark: '#111114',
        colorLight: '#ffffff',
      });
    }

    $$('[data-pm]', body).forEach((b) => b.addEventListener('click', () => {
      syncAddressFields(body);
      ui.payMethod = b.dataset.pm;
      render();
    }));
    $$('input[name="ship"]', body).forEach((r) => r.addEventListener('change', () => {
      syncAddressFields(body);
      ui.shipMethod = r.value;
      render();
    }));

    const copyBtn = $('#btnCopyAcc', body);
    if (copyBtn) copyBtn.addEventListener('click', () => {
      navigator.clipboard?.writeText(STORE_CONFIG.BANK_ACC.replace(/-/g, ''));
      showToast('คัดลอกเลขบัญชีแล้ว 📋');
    });

    const slipInp = $('#slipInput', body);
    if (slipInp) slipInp.addEventListener('change', (e) => {
      const f = e.target.files?.[0];
      if (!f) return;
      const reader = new FileReader();
      reader.onload = () => { ui.slipDataUrl = reader.result; render(); };
      reader.readAsDataURL(f);
    });

    $('#checkoutForm', body).addEventListener('submit', (e) => {
      e.preventDefault();
      syncAddressFields(body);
      completeOrder(items, p);
    });
  };

  render();
  openModal('checkoutModal');
}

function syncAddressFields(root) {
  const n = $('#addrName', root);
  const ph = $('#addrPhone', root);
  const dt = $('#addrDetail', root);
  if (n) state.address.name = n.value.trim();
  if (ph) state.address.phone = ph.value.trim();
  if (dt) state.address.detail = dt.value.trim();
}

function completeOrder(items, pricing) {
  const orderId = 'WG-' + new Date().toISOString().slice(2, 10).replace(/-/g, '') + '-' + Math.floor(1000 + Math.random() * 9000);
  const order = {
    id: orderId,
    createdAt: new Date().toLocaleString('th-TH'),
    items: JSON.parse(JSON.stringify(items)),
    address: { ...state.address },
    payMethod: ui.payMethod,
    shipMethod: ui.shipMethod,
    voucherCode: state.selectedVoucherCode,
    pricing,
    slip: ui.slipDataUrl || '',
    status: ui.payMethod === 'cod' ? 'preparing' : 'preparing',
    trackingNo: '',
  };

  // Deduct stock & increment sold
  items.forEach((it) => {
    const prod = state.products.find((p) => p.id === it.productId);
    if (prod) {
      prod.stock = Math.max(0, prod.stock - it.qty);
      prod.sold += it.qty;
    }
  });

  // Remove from cart if came from cart
  if (!ui.checkoutDraftItems) {
    state.cart = state.cart.filter((it) => !it.checked);
  }
  state.orders.unshift(order);
  saveState();
  updateHeaderBadges();
  renderFlashSale();
  renderProducts();

  $('#checkoutBody').innerHTML = `
    <div style="text-align:center;padding:24px 10px">
      <div style="font-size:56px;margin-bottom:8px">✨</div>
      <h3 style="font-size:22px;color:var(--obsidian)">สั่งซื้อสำเร็จแล้ว!</h3>
      <p style="color:var(--text-muted);margin:6px 0 16px">หมายเลขคำสั่งซื้อ: <b style="color:var(--gold-dark)">${esc(orderId)}</b></p>
      <div style="background:var(--surface-soft);border:1px solid var(--border);border-radius:10px;padding:14px;text-align:left;font-size:13px;margin-bottom:18px">
        <div><b>ผู้รับ:</b> ${esc(order.address.name)} (${esc(order.address.phone)})</div>
        <div><b>ที่อยู่:</b> ${esc(order.address.detail)}</div>
        <div><b>ยอดสุทธิ:</b> <b style="color:var(--gold-dark)">${baht(pricing.total)}</b></div>
      </div>
      <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap">
        <button type="button" class="btn btn-gold" id="btnGoTrackOrder">📦 ติดตามสถานะออเดอร์</button>
        <button type="button" class="btn btn-outline" data-close>ช้อปต่อ</button>
      </div>
    </div>
  `;
  $('#btnGoTrackOrder').addEventListener('click', () => {
    closeModal('checkoutModal');
    renderOrders();
    openModal('ordersModal');
  });
}

/* --------------------------------------------------------------------------
   8) MY ORDERS & TRACKING MODAL
   -------------------------------------------------------------------------- */
const STATUS_META = {
  pending: { label: 'รอชำระเงิน', cls: 'st-pending' },
  preparing: { label: 'กำลังเตรียมจัดส่ง', cls: 'st-preparing' },
  shipping: { label: 'กำลังจัดส่ง', cls: 'st-shipping' },
  completed: { label: 'สำเร็จแล้ว', cls: 'st-completed' },
  cancelled: { label: 'ยกเลิกแล้ว', cls: 'st-cancelled' },
};

function renderOrders() {
  const tabs = [
    ['all', 'ทั้งหมด'],
    ['pending', 'ที่ต้องชำระ'],
    ['preparing', 'ที่ต้องจัดส่ง'],
    ['shipping', 'ที่ต้องได้รับ'],
    ['completed', 'สำเร็จแล้ว'],
  ];
  const list = ui.orderTab === 'all' ? state.orders : state.orders.filter((o) => o.status === ui.orderTab);

  $('#ordersBody').innerHTML = `
    <div class="tab-btns" style="flex-wrap:wrap">
      ${tabs.map(([id, lbl]) => `
        <button type="button" class="tab-btn ${ui.orderTab === id ? 'active' : ''}" data-otab="${id}">${lbl}</button>
      `).join('')}
    </div>
    ${!list.length ? `<div class="empty-state">ยังไม่มีคำสั่งซื้อในหมวดนี้ครับ 📦</div>` : list.map((o) => {
      const st = STATUS_META[o.status] || STATUS_META.preparing;
      return `
        <div class="order-card">
          <div class="order-head">
            <div>
              <b>✦ Whatever Glitters</b> · <span style="color:var(--gold-dark);font-weight:600">${esc(o.id)}</span>
              <small style="color:var(--text-muted);margin-left:8px">${esc(o.createdAt)}</small>
            </div>
            <span class="status-pill ${st.cls}">${st.label}</span>
          </div>
          ${o.items.map((it) => `
            <div style="display:flex;justify-content:space-between;font-size:13px;padding:4px 0">
              <span>${esc(it.name)} <small style="color:var(--text-muted)">(${esc(it.colorName)} / ${esc(it.size)}) × ${it.qty}</small></span>
              <b>${baht(it.price * it.qty)}</b>
            </div>`).join('')}
          <div style="margin-top:10px;padding-top:10px;border-top:1px dashed var(--border);display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;font-size:13px">
            <div>
              ${o.trackingNo ? `🚚 เลขพัสดุ: <b style="color:var(--gold-dark)">${esc(o.trackingNo)}</b>` : '<span style="color:var(--text-muted)">รอทางร้านอัปเดตเลขพัสดุ (ทดลองอัปเดตได้ที่หลังบ้าน Seller Center)</span>'}
            </div>
            <div style="display:flex;align-items:center;gap:10px">
              <span>ยอดรวม: <b style="font-size:16px;color:var(--gold-dark)">${baht(o.pricing.total)}</b></span>
              ${o.status === 'shipping' ? `<button type="button" class="btn btn-gold btn-sm" data-confirm-recv="${esc(o.id)}">ฉันได้รับสินค้าแล้ว</button>` : ''}
            </div>
          </div>
        </div>`;
    }).join('')}
  `;
}

$('#ordersBody').addEventListener('click', (e) => {
  const t = e.target.closest('[data-otab]');
  if (t) { ui.orderTab = t.dataset.otab; renderOrders(); return; }
  const c = e.target.closest('[data-confirm-recv]');
  if (c) {
    const o = state.orders.find((x) => x.id === c.dataset.confirmRecv);
    if (o) { o.status = 'completed'; saveState(); updateHeaderBadges(); renderOrders(); showToast('ยืนยันรับสินค้าเรียบร้อย ขอบคุณที่อุดหนุนครับ ✨'); }
  }
});

/* --------------------------------------------------------------------------
   9) ADMIN / SELLER CENTER (หลังบ้านร้านค้า)
   -------------------------------------------------------------------------- */
function renderAdmin() {
  const totalSales = state.orders.filter((o) => o.status !== 'cancelled').reduce((s, o) => s + (o.pricing?.total || 0), 0);
  const pendingShip = state.orders.filter((o) => o.status === 'preparing').length;

  let tabContent = '';
  if (ui.adminTab === 'products') {
    tabContent = `
      <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;background:rgba(16,185,129,0.08);border:1px solid rgba(16,185,129,0.3);border-radius:12px;padding:12px 14px;margin-bottom:14px">
        <div style="font-size:12px">
          <b>☁️ เชื่อมต่อคลังสินค้า Supabase (${WG_STORE_KEY})</b>
          <div style="opacity:0.8;margin-top:2px">สินค้าที่ดูดจาก Shopee ด้วย S-Gyver Assistant v2 จะเข้ามารวมที่นี่อัตโนมัติ</div>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <button type="button" class="btn btn-gold btn-sm" id="btnAdminPullCloud">🔄 ดึงสินค้าล่าสุดจาก Supabase</button>
          <button type="button" class="btn btn-outline btn-sm" id="btnAdminPushCloud">⬆️ อัปเดตคลังขึ้น Supabase</button>
        </div>
      </div>
      <form id="adminAddProductForm" style="background:var(--surface-soft);border:1px solid var(--border);border-radius:12px;padding:14px;margin-bottom:16px">
        <h3 style="font-size:15px;margin-bottom:10px">➕ เพิ่มสินค้าใหม่เข้าร้าน Whatever Glitters</h3>
        <div class="form-grid">
          <label class="field">ชื่อสินค้า<input id="apName" required placeholder="เช่น เดรสกำมะหยี่แขนยาวสีดำ"></label>
          <label class="field">หมวดหมู่
            <select id="apCat">
              ${CATEGORIES.filter((c) => c.id !== 'all').map((c) => `<option value="${c.id}">${c.icon} ${c.name}</option>`).join('')}
            </select>
          </label>
          <label class="field">ราคาขาย (บาท)<input id="apPrice" type="number" min="1" required value="790"></label>
          <label class="field">ราคาเต็มก่อนลด (บาท)<input id="apOrig" type="number" min="0" value="1190"></label>
          <label class="field">สต็อกเริ่มต้น (ชิ้น)<input id="apStock" type="number" min="1" value="20"></label>
          <label class="field">ทรงภาพตัวอย่าง (ถ้าไม่อัปรูป)
            <select id="apShape">
              <option value="dress">เดรส</option>
              <option value="top">เสื้อ</option>
              <option value="blazer">เบลเซอร์ / เสื้อคลุม</option>
              <option value="pants">กางเกง</option>
              <option value="skirt">กระโปรง</option>
              <option value="set">เซ็ต 2 ชิ้น</option>
              <option value="bag">กระเป๋า / แอคเซสซอรี่</option>
            </select>
          </label>
          <label class="field">ลิงก์รูปสินค้า (URL ไม่บังคับ)<input id="apImgUrl" placeholder="https://... หรืออัปโหลดไฟล์ด้านขวา"></label>
          <label class="field">หรืออัปโหลดรูปจริงจากเครื่อง<input id="apImgFile" type="file" accept="image/*"></label>
          <label class="field full">รายละเอียดสินค้า<input id="apDesc" placeholder="เนื้อผ้า ทรงชุด การตัดเย็บ..." value="ตัดเย็บพรีเมียมโดย Whatever Glitters สวมใส่สบาย ทรงสวย"></label>
        </div>
        <button type="submit" class="btn btn-gold" style="margin-top:12px">✨ เพิ่มสินค้าลงหน้าร้านทันที</button>
      </form>

      <div style="overflow-x:auto">
        <table class="admin-table">
          <thead><tr><th>สินค้า</th><th>ราคา</th><th>สต็อก</th><th>ขายแล้ว</th><th>จัดการ</th></tr></thead>
          <tbody>
            ${state.products.map((p) => `
              <tr>
                <td><b>${esc(p.name)}</b></td>
                <td>${baht(p.price)}</td>
                <td><input type="number" min="0" value="${p.stock}" data-edit-stock="${p.id}" style="width:72px;padding:4px 6px;border:1px solid var(--border);border-radius:6px"></td>
                <td>${p.sold}</td>
                <td><button type="button" class="btn btn-danger btn-sm" data-del-prod="${p.id}">ลบ</button></td>
              </tr>`).join('')}
          </tbody>
        </table>
      </div>
    `;
  } else if (ui.adminTab === 'orders') {
    tabContent = !state.orders.length
      ? `<div class="empty-state">ยังไม่มีออเดอร์จากลูกค้า ลองกดสั่งซื้อที่หน้าร้านแล้วกลับมาจัดการตรงนี้ได้เลยครับ ✨</div>`
      : state.orders.map((o) => `
          <div class="order-card">
            <div class="order-head">
              <div><b>${esc(o.id)}</b> · ${esc(o.address.name)} (${esc(o.address.phone)}) · <b>${baht(o.pricing.total)}</b></div>
              <small>${esc(o.createdAt)}</small>
            </div>
            <div style="font-size:12px;color:var(--text-muted);margin-bottom:8px">ที่อยู่: ${esc(o.address.detail)}</div>
            ${o.slip ? `<img src="${o.slip}" alt="สลิปลูกค้า" style="max-height:110px;border-radius:8px;border:1px solid var(--border);margin-bottom:8px">` : ''}
            <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
              <select data-ostatus="${esc(o.id)}" style="padding:7px 10px;border:1px solid var(--border);border-radius:8px;font-size:13px">
                ${Object.entries(STATUS_META).map(([k, v]) => `<option value="${k}" ${o.status === k ? 'selected' : ''}>${v.label}</option>`).join('')}
              </select>
              <input data-otrack="${esc(o.id)}" value="${esc(o.trackingNo)}" placeholder="กรอกเลขพัสดุ เช่น TH0123456789" style="flex:1;min-width:180px;padding:7px 10px;border:1px solid var(--border);border-radius:8px;font-size:13px">
              <button type="button" class="btn btn-gold btn-sm" data-osave="${esc(o.id)}">บันทึกอัปเดต</button>
            </div>
          </div>`).join('');
  } else {
    tabContent = `
      <form id="adminAddVoucherForm" style="background:var(--surface-soft);border:1px solid var(--border);border-radius:12px;padding:14px;margin-bottom:16px">
        <h3 style="font-size:15px;margin-bottom:10px">🎟️ สร้างโค้ดส่วนลดใหม่</h3>
        <div class="form-grid">
          <label class="field">รหัสโค้ด<input id="avCode" required placeholder="เช่น SALE300" style="text-transform:uppercase"></label>
          <label class="field">ชื่อโปรโมชัน<input id="avTitle" required placeholder="เช่น ลดพิเศษ ฿300"></label>
          <label class="field">ส่วนลด (บาท)<input id="avVal" type="number" min="1" required value="100"></label>
          <label class="field">ยอดซื้อขั้นต่ำ (บาท)<input id="avMin" type="number" min="0" required value="500"></label>
        </div>
        <button type="submit" class="btn btn-gold" style="margin-top:10px">+ สร้างโค้ดขึ้นหน้าร้าน</button>
      </form>
      <table class="admin-table">
        <thead><tr><th>โค้ด</th><th>รายละเอียด</th><th>ขั้นต่ำ</th><th>จัดการ</th></tr></thead>
        <tbody>
          ${state.vouchers.map((v) => `
            <tr>
              <td><b>${esc(v.code)}</b></td>
              <td>${esc(v.title)}</td>
              <td>${baht(v.minSpend)}</td>
              <td><button type="button" class="btn btn-danger btn-sm" data-del-voucher="${esc(v.code)}">ลบ</button></td>
            </tr>`).join('')}
        </tbody>
      </table>
    `;
  }

  $('#adminBody').innerHTML = `
    <div class="kpi-grid">
      <div class="kpi-card"><small>ยอดขายรวม</small><b>${baht(totalSales)}</b></div>
      <div class="kpi-card"><small>จำนวนออเดอร์</small><b>${state.orders.length}</b></div>
      <div class="kpi-card"><small>รอเตรียมจัดส่ง</small><b>${pendingShip}</b></div>
      <div class="kpi-card"><small>สินค้าในร้าน</small><b>${state.products.length}</b></div>
    </div>
    <div class="tab-btns">
      <button type="button" class="tab-btn ${ui.adminTab === 'products' ? 'active' : ''}" data-atab="products">👗 จัดการสินค้า</button>
      <button type="button" class="tab-btn ${ui.adminTab === 'orders' ? 'active' : ''}" data-atab="orders">📦 จัดการออเดอร์ (${state.orders.length})</button>
      <button type="button" class="tab-btn ${ui.adminTab === 'vouchers' ? 'active' : ''}" data-atab="vouchers">🎟️ โค้ดส่วนลด</button>
    </div>
    ${tabContent}
  `;

  // Bind Cloud Sync buttons in Seller Center
  $('#btnAdminPullCloud')?.addEventListener('click', () => pullProductsFromSupabase(true));
  $('#btnAdminPushCloud')?.addEventListener('click', async () => {
    const ok = await pushProductsToSupabase().catch(() => false);
    showToast(ok ? `☁️ บันทึกสินค้า ${state.products.length} รายการขึ้น Supabase แล้ว` : 'บันทึกขึ้น Supabase ไม่สำเร็จ');
  });

  // Bind Admin Forms
  const apForm = $('#adminAddProductForm');
  if (apForm) {
    let uploadedImg = '';
    $('#apImgFile', apForm).addEventListener('change', (e) => {
      const f = e.target.files?.[0];
      if (!f) return;
      const r = new FileReader();
      r.onload = () => { uploadedImg = r.result; };
      r.readAsDataURL(f);
    });
    apForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const newProd = {
        id: 'wg-' + Date.now().toString(36),
        name: $('#apName').value.trim(),
        category: $('#apCat').value,
        shape: $('#apShape').value,
        price: Number($('#apPrice').value),
        originalPrice: Number($('#apOrig').value) || Number($('#apPrice').value),
        stock: Number($('#apStock').value) || 10,
        sold: 0,
        rating: 5.0,
        isMall: true,
        isFlashSale: false,
        createdAt: Date.now(),
        imageUrl: uploadedImg || $('#apImgUrl').value.trim() || '',
        colors: [
          { name: 'ดำ Midnight', hex: '#1c1b20' },
          { name: 'ทองแชมเปญ', hex: '#d8ba7c' },
        ],
        sizes: ['S', 'M', 'L', 'XL'],
        description: $('#apDesc').value.trim(),
        reviews: [],
      };
      state.products.unshift(newProd);
      saveState();
      renderProducts();
      renderFlashSale();
      renderAdmin();
      showToast(`เพิ่มสินค้า "${newProd.name}" ขึ้นหน้าร้านแล้ว ✨`);
    });
  }

  const avForm = $('#adminAddVoucherForm');
  if (avForm) {
    avForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const code = $('#avCode').value.trim().toUpperCase();
      const val = Number($('#avVal').value);
      const min = Number($('#avMin').value);
      state.vouchers.unshift({
        code,
        title: $('#avTitle').value.trim(),
        desc: `ขั้นต่ำ ${baht(min)} เฉพาะ Whatever Glitters`,
        type: 'fixed',
        value: val,
        minSpend: min,
        badge: baht(val),
      });
      saveState();
      renderVouchers();
      renderAdmin();
      showToast(`สร้างโค้ด ${code} เรียบร้อย 🎟️`);
    });
  }
}

$('#adminBody').addEventListener('click', (e) => {
  const t = e.target.closest('[data-atab]');
  if (t) { ui.adminTab = t.dataset.atab; renderAdmin(); return; }

  const dp = e.target.closest('[data-del-prod]');
  if (dp) {
    state.products = state.products.filter((p) => p.id !== dp.dataset.delProd);
    saveState();
    renderProducts();
    renderFlashSale();
    renderAdmin();
    showToast('ลบสินค้าแล้ว');
    return;
  }

  const dv = e.target.closest('[data-del-voucher]');
  if (dv) {
    state.vouchers = state.vouchers.filter((v) => v.code !== dv.dataset.delVoucher);
    saveState();
    renderVouchers();
    renderAdmin();
    showToast('ลบโค้ดส่วนลดแล้ว');
    return;
  }

  const os = e.target.closest('[data-osave]');
  if (os) {
    const id = os.dataset.osave;
    const o = state.orders.find((x) => x.id === id);
    if (!o) return;
    o.status = $(`[data-ostatus="${id}"]`).value;
    o.trackingNo = $(`[data-otrack="${id}"]`).value.trim();
    saveState();
    updateHeaderBadges();
    renderAdmin();
    showToast(`อัปเดตออเดอร์ ${id} เรียบร้อย 📦`);
  }
});

$('#adminBody').addEventListener('change', (e) => {
  const inp = e.target.closest('[data-edit-stock]');
  if (!inp) return;
  const p = state.products.find((x) => x.id === inp.dataset.editStock);
  if (p) {
    p.stock = Math.max(0, Number(inp.value) || 0);
    saveState();
    renderProducts();
    showToast(`อัปเดตสต็อก ${p.name} เป็น ${p.stock} ชิ้น`);
  }
});

/* --------------------------------------------------------------------------
   10) SEARCH, FILTERS, CHAT WIDGET & GLOBAL EVENTS
   -------------------------------------------------------------------------- */
function renderSearchDropdown() {
  const dd = $('#searchDropdown');
  const q = $('#searchInput').value.trim().toLowerCase();
  const matched = q ? state.products.filter((p) => p.name.toLowerCase().includes(q)).slice(0, 5) : [];

  dd.innerHTML = `
    ${matched.length ? `<div class="search-dd-title">สินค้าที่ตรงกัน</div>` + matched.map((p) => `
      <button type="button" class="search-dd-item" data-dd-prod="${p.id}">
        <span>${esc(p.name)}</span><b style="color:var(--gold-dark)">${baht(p.price)}</b>
      </button>`).join('') : ''}
    ${state.searchHistory.length ? `<div class="search-dd-title">ค้นหาล่าสุด</div>` + state.searchHistory.slice(0, 4).map((h) => `
      <button type="button" class="search-dd-item" data-dd-kw="${esc(h)}">
        <span>🕒 ${esc(h)}</span><small style="color:var(--text-muted)">ค้นหา</small>
      </button>`).join('') : ''}
  `;
  dd.classList.toggle('open', Boolean(matched.length || state.searchHistory.length));
}

function runSearch(kw) {
  ui.query = kw.trim();
  ui.flashOnly = false;
  $('#searchInput').value = ui.query;
  $('#searchDropdown').classList.remove('open');
  if (ui.query && !state.searchHistory.includes(ui.query)) {
    state.searchHistory.unshift(ui.query);
    state.searchHistory = state.searchHistory.slice(0, 6);
    saveState();
  }
  renderProducts();
  $('#catalogSection').scrollIntoView({ behavior: 'smooth' });
}

$('#searchInput').addEventListener('focus', renderSearchDropdown);
$('#searchInput').addEventListener('input', renderSearchDropdown);
document.addEventListener('click', (e) => {
  if (!e.target.closest('.search-wrap')) $('#searchDropdown').classList.remove('open');
});
$('#searchDropdown').addEventListener('click', (e) => {
  const p = e.target.closest('[data-dd-prod]');
  if (p) { $('#searchDropdown').classList.remove('open'); openProductDetail(p.dataset.ddProd); return; }
  const k = e.target.closest('[data-dd-kw]');
  if (k) runSearch(k.dataset.ddKw);
});
$('#searchForm').addEventListener('submit', (e) => { e.preventDefault(); runSearch($('#searchInput').value); });
$('#hotKeywords').addEventListener('click', (e) => {
  const b = e.target.closest('[data-kw]');
  if (b) runSearch(b.dataset.kw);
});

// Sort & Filter controls
$('#sortTabs').addEventListener('click', (e) => {
  const tab = e.target.closest('[data-sort]');
  if (!tab) return;
  ui.sort = tab.dataset.sort;
  $$('.sort-tab').forEach((t) => t.classList.toggle('active', t === tab));
  renderProducts();
});
$('#priceFilter').addEventListener('change', (e) => { ui.priceRange = e.target.value; renderProducts(); });
$('#btnResetFilters').addEventListener('click', () => {
  ui.category = 'all'; ui.sort = 'popular'; ui.priceRange = 'all'; ui.query = ''; ui.flashOnly = false;
  $('#searchInput').value = ''; $('#priceFilter').value = 'all';
  $$('.sort-tab').forEach((t) => t.classList.toggle('active', t.dataset.sort === 'popular'));
  renderCategories();
  renderProducts();
});

// Product grid & Flash Sale clicks
document.addEventListener('click', (e) => {
  const wishBtn = e.target.closest('[data-wish]');
  if (wishBtn) { e.stopPropagation(); toggleWishlist(wishBtn.dataset.wish); return; }

  const card = e.target.closest('[data-open-product]');
  if (card) { openProductDetail(card.dataset.openProduct); return; }

  const sc = e.target.closest('[data-scroll]');
  if (sc) { $(sc.dataset.scroll)?.scrollIntoView({ behavior: 'smooth' }); return; }

  const cj = e.target.closest('[data-cat-jump]');
  if (cj) {
    ui.category = cj.dataset.catJump; ui.flashOnly = false;
    renderCategories(); renderProducts();
    $('#catalogSection').scrollIntoView({ behavior: 'smooth' });
  }
});

// Top buttons
$('#brandHome').addEventListener('click', () => {
  $('#btnResetFilters').click();
  window.scrollTo({ top: 0, behavior: 'smooth' });
});
$('#btnShowFlashAll').addEventListener('click', () => {
  ui.flashOnly = true; ui.category = 'all';
  renderCategories(); renderProducts();
  $('#catalogSection').scrollIntoView({ behavior: 'smooth' });
});
$('#promoBestSeller').addEventListener('click', () => {
  ui.sort = 'sales'; ui.flashOnly = false;
  $$('.sort-tab').forEach((t) => t.classList.toggle('active', t.dataset.sort === 'sales'));
  renderProducts();
  $('#catalogSection').scrollIntoView({ behavior: 'smooth' });
});

$('#btnOpenCart').addEventListener('click', () => { renderCart(); openModal('cartModal'); });
$('#btnOpenWishlist').addEventListener('click', () => { renderWishlist(); openModal('wishlistModal'); });
$('#btnOpenOrders').addEventListener('click', () => { renderOrders(); openModal('ordersModal'); });
$('#quickOrders').addEventListener('click', () => { renderOrders(); openModal('ordersModal'); });
$('#btnOpenAdmin').addEventListener('click', () => { renderAdmin(); openModal('adminModal'); });
$('#quickAdmin').addEventListener('click', () => { renderAdmin(); openModal('adminModal'); });

// Chat Widget
function toggleChat(forceOpen) {
  const box = $('#chatBox');
  box.classList.toggle('open', forceOpen !== undefined ? forceOpen : !box.classList.contains('open'));
}
$('#chatFab').addEventListener('click', () => toggleChat());
$('#btnTopChat').addEventListener('click', () => toggleChat(true));
$('#chatClose').addEventListener('click', () => toggleChat(false));

function sendChat(text) {
  const msg = text.trim();
  if (!msg) return;
  const wrap = $('#chatMessages');
  wrap.insertAdjacentHTML('beforeend', `<div class="msg msg-me">${esc(msg)}</div>`);
  wrap.scrollTop = wrap.scrollHeight;

  let reply = 'ขอบคุณที่ทักมานะคะ ✨ แอดมิน Whatever Glitters รับเรื่องแล้ว หรือติดต่อด่วนได้ที่ LINE: @whateverglitters ค่ะ';
  if (/ไซส์|อก|เอว|ใส่ได้/.test(msg)) reply = 'สามารถกดดู "📏 ตารางไซส์" ในหน้าสินค้าได้เลยค่ะ หรือแจ้งสัดส่วน อก-เอว-สะโพก ให้แอดมินช่วยแนะนำได้นะคะ ✨';
  else if (/ส่งฟรี|โค้ด|ลด/.test(msg)) reply = 'ช้อปครบ ฿990 ส่งฟรีอัตโนมัติ หรือกดเก็บโค้ด FREESHIP / GLITTER15 ที่หน้าแรกได้เลยค่ะ 🎟️';
  else if (/กี่วัน|จัดส่ง|ถึง/.test(msg)) reply = 'ทางร้านจัดส่งทุกวันจันทร์–เสาร์ ตัดรอบ 14:00 น. แบบ Standard 2–3 วันถึง / Express 1 วันถึงค่ะ 📦';
  else if (/เปลี่ยน|คืน/.test(msg)) reply = 'ใส่ไม่พอดีสามารถเปลี่ยนไซส์ฟรีภายใน 7 วันหลังได้รับสินค้าค่ะ (สินค้ายังไม่ซักและป้ายครบ) 🔄';

  setTimeout(() => {
    wrap.insertAdjacentHTML('beforeend', `<div class="msg msg-bot">${reply}</div>`);
    wrap.scrollTop = wrap.scrollHeight;
  }, 450);
}

$('#chatForm').addEventListener('submit', (e) => {
  e.preventDefault();
  sendChat($('#chatInput').value);
  $('#chatInput').value = '';
});
$('#chatQuick').addEventListener('click', (e) => {
  const b = e.target.closest('[data-q]');
  if (b) sendChat(b.dataset.q);
});

/* --------------------------------------------------------------------------
   11) INIT
   -------------------------------------------------------------------------- */
initCarousel();
initFlashCountdown();
renderVouchers();
renderFlashSale();
renderCategories();
renderProducts();
updateHeaderBadges();
pullProductsFromSupabase(false);
