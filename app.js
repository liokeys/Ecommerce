// ═══════════════════════════════════════════════════════════
// ShopWave — Main App JS
// Cart (localStorage) + AJAX product loading + Checkout
// ═══════════════════════════════════════════════════════════

const API = 'api/';

// ── Product emoji map (no real images needed for demo) ────
const EMOJIS = {
  'Electronics': '🎧', 'Footwear': '👟', 'Sports': '🏋️',
  'Lifestyle': '☕', 'Bags': '🎒', 'default': '📦'
};
function getEmoji(cat) { return EMOJIS[cat] || EMOJIS.default; }

// ── Toast ─────────────────────────────────────────────────
const Toaster = {
  container: null,
  init() {
    this.container = document.createElement('div');
    this.container.className = 'toast-container';
    document.body.appendChild(this.container);
  },
  show(msg, type = 'success', duration = 3000) {
    const t = document.createElement('div');
    t.className = `toast ${type}`;
    t.textContent = msg;
    this.container.appendChild(t);
    setTimeout(() => t.remove(), duration);
  }
};

// ── Cart ─────────────────────────────────────────────────
const Cart = {
  items: [],
  load()   { try { this.items = JSON.parse(localStorage.getItem('sw_cart') || '[]'); } catch { this.items = []; } },
  save()   { localStorage.setItem('sw_cart', JSON.stringify(this.items)); },
  count()  { return this.items.reduce((s, i) => s + i.quantity, 0); },
  total()  { return this.items.reduce((s, i) => s + i.price * i.quantity, 0); },
  add(product) {
    const ex = this.items.find(i => i.id === product.id);
    if (ex) { ex.quantity++; }
    else     { this.items.push({ id: product.id, name: product.name, price: +product.price, category: product.category, quantity: 1 }); }
    this.save(); this.render(); updateCartCount();
    Toaster.show(`${product.name} added to cart ✓`);
  },
  remove(id) { this.items = this.items.filter(i => i.id !== id); this.save(); this.render(); updateCartCount(); },
  setQty(id, qty) {
    const item = this.items.find(i => i.id === id);
    if (!item) return;
    if (qty < 1) { this.remove(id); return; }
    item.quantity = qty; this.save(); this.render(); updateCartCount();
  },
  clear() { this.items = []; this.save(); this.render(); updateCartCount(); },
  render() {
    const el     = document.getElementById('cartItems');
    const footer = document.getElementById('cartFooter');
    if (!this.items.length) {
      el.innerHTML = `<div class="empty-cart"><svg width="48" height="48" fill="none" stroke="currentColor" stroke-width="1.5" viewBox="0 0 24 24"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 0 1-8 0"/></svg><p>Your cart is empty</p></div>`;
      footer.style.display = 'none';
      return;
    }
    footer.style.display = 'flex';
    el.innerHTML = this.items.map(i => `
      <div class="cart-item">
        <div class="cart-item-thumb">${getEmoji(i.category)}</div>
        <div class="cart-item-info">
          <div class="cart-item-name">${i.name}</div>
          <div class="cart-item-price">$${(i.price * i.quantity).toFixed(2)}</div>
          <div class="cart-item-qty">
            <button class="qty-btn" onclick="Cart.setQty(${i.id}, ${i.quantity - 1})">−</button>
            <span class="qty-val">${i.quantity}</span>
            <button class="qty-btn" onclick="Cart.setQty(${i.id}, ${i.quantity + 1})">+</button>
            <button class="cart-item-remove" onclick="Cart.remove(${i.id})">Remove</button>
          </div>
        </div>
      </div>`).join('');
    document.getElementById('cartTotal').textContent = `$${this.total().toFixed(2)}`;
  }
};

// ── Cart Sidebar ──────────────────────────────────────────
function updateCartCount() {
  document.getElementById('cartCount').textContent = Cart.count();
}
function openCart() {
  document.getElementById('cartSidebar').classList.add('open');
  document.getElementById('cartOverlay').classList.add('open');
}
function closeCart() {
  document.getElementById('cartSidebar').classList.remove('open');
  document.getElementById('cartOverlay').classList.remove('open');
}

// ── Products ──────────────────────────────────────────────
let allProducts = [];
let activeCategory = '';

async function loadCategories() {
  const res  = await fetch(`${API}products.php?action=categories`);
  const data = await res.json();
  const pills = document.getElementById('categoryPills');
  data.categories.forEach(cat => {
    const btn = document.createElement('button');
    btn.className = 'pill';
    btn.dataset.cat = cat;
    btn.textContent = cat;
    btn.addEventListener('click', () => filterCategory(cat));
    pills.appendChild(btn);
  });
}

async function loadProducts(search = '', category = '') {
  const grid = document.getElementById('productGrid');
  grid.innerHTML = `<div class="loading-state"><div class="spinner"></div><p>Loading products…</p></div>`;
  let url = `${API}products.php?action=list`;
  if (search)   url += `&search=${encodeURIComponent(search)}`;
  if (category) url += `&category=${encodeURIComponent(category)}`;
  const res  = await fetch(url);
  const data = await res.json();
  allProducts = data.products || [];
  renderProducts(allProducts);
}

function renderProducts(products) {
  const grid = document.getElementById('productGrid');
  if (!products.length) {
    grid.innerHTML = `<div class="empty-state"><svg width="48" height="48" fill="none" stroke="currentColor" stroke-width="1.5" viewBox="0 0 24 24"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/></svg><p>No products found</p></div>`;
    return;
  }
  grid.innerHTML = products.map(p => {
    const stock     = +p.stock;
    const outStock  = stock === 0;
    const lowStock  = stock > 0 && stock <= 5;
    const badgeCls  = outStock ? 'out' : lowStock ? 'low' : 'ok';
    const badgeTxt  = outStock ? 'Out of Stock' : lowStock ? `Only ${stock} left` : `In Stock`;
    return `
    <div class="product-card" onclick="showQuickView(${p.id})">
      <div class="product-thumb">
        ${getEmoji(p.category)}
        <span class="stock-badge ${badgeCls}">${badgeTxt}</span>
      </div>
      <div class="product-info">
        <div class="product-cat">${p.category}</div>
        <div class="product-name">${p.name}</div>
        <div class="product-desc">${p.description}</div>
        <div class="product-footer">
          <span class="product-price">$${(+p.price).toFixed(2)}</span>
          <button class="add-to-cart" title="Add to cart"
            ${outStock ? 'disabled' : ''}
            onclick="event.stopPropagation(); Cart.add(${JSON.stringify(JSON.stringify(p)).slice(1,-1).replace(/\\n/g,'')})" >+</button>
        </div>
      </div>
    </div>`;
  }).join('');

  // Fix the add-to-cart onclick - cleaner approach
  grid.querySelectorAll('.add-to-cart:not([disabled])').forEach((btn, idx) => {
    btn.onclick = (e) => { e.stopPropagation(); Cart.add(products[idx]); };
  });
}

function filterCategory(cat) {
  activeCategory = cat;
  document.querySelectorAll('.pill').forEach(p => {
    p.classList.toggle('active', p.dataset.cat === cat);
  });
  const search = document.getElementById('searchInput').value;
  loadProducts(search, cat);
}

// ── Quick View ────────────────────────────────────────────
function showQuickView(id) {
  const p = allProducts.find(x => +x.id === id);
  if (!p) return;
  const outStock = +p.stock === 0;
  document.getElementById('quickModal').innerHTML = `
    <button class="modal-close" style="position:absolute;top:16px;right:16px" onclick="document.getElementById('quickOverlay').style.display='none'">✕</button>
    <div class="quick-view-grid">
      <div class="quick-thumb">${getEmoji(p.category)}</div>
      <div class="quick-info">
        <div class="quick-cat">${p.category}</div>
        <div class="quick-name">${p.name}</div>
        <div class="quick-desc">${p.description}</div>
        <div class="quick-price">$${(+p.price).toFixed(2)}</div>
        <div class="quick-stock">${outStock ? '❌ Out of stock' : `✅ ${p.stock} in stock`}</div>
        <button class="btn-primary full" ${outStock ? 'disabled' : ''} onclick="Cart.add(${JSON.stringify(JSON.stringify(p)).slice(1,-1)}); document.getElementById('quickOverlay').style.display='none'; openCart();" style="margin-top:8px">Add to Cart</button>
      </div>
    </div>`;

  // Re-bind cleanly
  document.getElementById('quickModal').querySelector('.btn-primary').onclick = () => {
    Cart.add(p);
    document.getElementById('quickOverlay').style.display = 'none';
    openCart();
  };
  document.getElementById('quickOverlay').style.display = 'flex';
}

// ── Checkout ──────────────────────────────────────────────
function openCheckout() {
  if (!Cart.items.length) return;
  closeCart();
  // Populate summary
  document.getElementById('summaryItems').innerHTML =
    Cart.items.map(i => `<div class="summary-item"><span>${i.name} × ${i.quantity}</span><span>$${(i.price*i.quantity).toFixed(2)}</span></div>`).join('');
  document.getElementById('summaryTotal').innerHTML = `<span>Total</span><strong>$${Cart.total().toFixed(2)}</strong>`;
  document.getElementById('checkoutOverlay').style.display = 'flex';
}

async function placeOrder() {
  const btn = document.getElementById('placeOrderBtn');
  const name    = document.getElementById('custName').value.trim();
  const email   = document.getElementById('custEmail').value.trim();
  const phone   = document.getElementById('custPhone').value.trim();
  const address = document.getElementById('custAddress').value.trim();

  if (!name || !email || !address) { Toaster.show('Please fill all required fields', 'error'); return; }

  btn.textContent = 'Placing order…';
  btn.disabled    = true;

  try {
    const res  = await fetch(`${API}orders.php?action=place`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        customer_name: name, customer_email: email,
        customer_phone: phone, shipping_address: address,
        items: Cart.items.map(i => ({ id: i.id, quantity: i.quantity }))
      })
    });
    const data = await res.json();
    if (data.success) {
      document.getElementById('checkoutOverlay').style.display = 'none';
      document.getElementById('successMsg').textContent = `Order #${data.order_id} confirmed! Total: $${(+data.total).toFixed(2)}`;
      document.getElementById('successOverlay').style.display = 'flex';
      document.getElementById('checkoutForm').reset();
      Cart.clear();
      loadProducts(); // refresh stock
    } else {
      Toaster.show(data.error || 'Order failed', 'error');
    }
  } catch (e) {
    Toaster.show('Network error. Try again.', 'error');
  } finally {
    btn.textContent = 'Place Order';
    btn.disabled    = false;
  }
}

// ── Init ──────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  Toaster.init();
  Cart.load();
  Cart.render();
  updateCartCount();
  loadCategories();
  loadProducts();

  document.getElementById('cartToggle').addEventListener('click', openCart);
  document.getElementById('cartClose').addEventListener('click', closeCart);
  document.getElementById('cartOverlay').addEventListener('click', closeCart);
  document.getElementById('checkoutBtn').addEventListener('click', openCheckout);
  document.getElementById('checkoutClose').addEventListener('click', () => { document.getElementById('checkoutOverlay').style.display='none'; });
  document.getElementById('placeOrderBtn').addEventListener('click', placeOrder);
  document.getElementById('quickOverlay').addEventListener('click', (e) => { if (e.target === e.currentTarget) e.currentTarget.style.display='none'; });

  // Search debounce
  let searchTimer;
  document.getElementById('searchInput').addEventListener('input', (e) => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => loadProducts(e.target.value, activeCategory), 350);
  });

  // Category "All" pill
  document.querySelector('.pill[data-cat=""]').addEventListener('click', () => filterCategory(''));
});
