// ═══════════════════════════════════════════════════════════
// ShopWave — Admin JS
// Auth, Dashboard Stats, Product CRUD, Order Management
// ═══════════════════════════════════════════════════════════

const API = '../api/';

// ── Toast (inline for admin) ──────────────────────────────
function toast(msg, type = 'success') {
  let c = document.querySelector('.toast-container');
  if (!c) { c = document.createElement('div'); c.className = 'toast-container'; document.body.appendChild(c); }
  const t = document.createElement('div');
  t.className = `toast ${type}`;
  t.textContent = msg;
  c.appendChild(t);
  setTimeout(() => t.remove(), 3000);
}

// ── Auth ──────────────────────────────────────────────────
async function checkAuth() {
  const res  = await fetch(`${API}admin.php?action=check`);
  const data = await res.json();
  if (data.logged_in) { showDashboard(); }
}

async function login() {
  const btn  = document.getElementById('loginBtn');
  const user = document.getElementById('loginUser').value.trim();
  const pass = document.getElementById('loginPass').value;
  if (!user || !pass) { toast('Enter credentials', 'error'); return; }
  btn.textContent = 'Signing in…';
  btn.disabled    = true;
  const res  = await fetch(`${API}admin.php?action=login`, {
    method: 'POST', headers: {'Content-Type':'application/json'},
    body: JSON.stringify({ username: user, password: pass })
  });
  const data = await res.json();
  if (data.success) {
    showDashboard();
  } else {
    toast('Invalid credentials', 'error');
    btn.textContent = 'Sign In';
    btn.disabled    = false;
  }
}

async function logout() {
  await fetch(`${API}admin.php?action=logout`, { method: 'POST' });
  document.getElementById('adminApp').style.display   = 'none';
  document.getElementById('loginScreen').style.display = 'flex';
}

function showDashboard() {
  document.getElementById('loginScreen').style.display = 'none';
  document.getElementById('adminApp').style.display    = 'flex';
  loadStats();
  loadRecentOrders();
}

// ── Tabs ──────────────────────────────────────────────────
function switchTab(tab) {
  document.querySelectorAll('.admin-tab').forEach(t => t.classList.remove('active'));
  document.querySelectorAll('.admin-nav-item').forEach(b => b.classList.remove('active'));
  document.getElementById(`tab-${tab}`).classList.add('active');
  document.querySelector(`[data-tab="${tab}"]`).classList.add('active');

  if (tab === 'products') loadAdminProducts();
  if (tab === 'orders')   loadOrders();
}

// ── Dashboard ─────────────────────────────────────────────
async function loadStats() {
  const res  = await fetch(`${API}admin.php?action=stats`);
  const data = await res.json();
  if (!data.success) return;
  const s = data.stats;
  document.getElementById('statGrid').innerHTML = `
    <div class="stat-card">
      <div class="stat-label">Total Revenue</div>
      <div class="stat-value">$${parseFloat(s.total_revenue).toFixed(0)}</div>
      <div class="stat-sub">All time</div>
    </div>
    <div class="stat-card">
      <div class="stat-label">Total Orders</div>
      <div class="stat-value">${s.total_orders}</div>
      <div class="stat-sub">Lifetime orders</div>
    </div>
    <div class="stat-card">
      <div class="stat-label">Pending</div>
      <div class="stat-value" style="color:var(--accent)">${s.pending_orders}</div>
      <div class="stat-sub">Awaiting action</div>
    </div>
    <div class="stat-card">
      <div class="stat-label">Products</div>
      <div class="stat-value">${s.total_products}</div>
      <div class="stat-sub">In catalogue</div>
    </div>
    <div class="stat-card">
      <div class="stat-label">Low Stock</div>
      <div class="stat-value" style="color:var(--danger)">${s.low_stock}</div>
      <div class="stat-sub">≤ 5 units left</div>
    </div>`;
}

async function loadRecentOrders() {
  const res  = await fetch(`${API}orders.php?action=list`);
  const data = await res.json();
  if (!data.success) { document.getElementById('recentOrders').innerHTML = '<p style="color:var(--muted)">No orders yet.</p>'; return; }
  const orders = data.orders.slice(0, 5);
  document.getElementById('recentOrders').innerHTML = renderOrdersTable(orders, true);
}

// ── Products ──────────────────────────────────────────────
async function loadAdminProducts() {
  document.getElementById('productsTableWrap').innerHTML = '<div class="spinner" style="margin:40px auto"></div>';
  const res  = await fetch(`${API}admin.php?action=products`);
  const data = await res.json();
  if (!data.success) return;
  const rows = data.products.map(p => `
    <tr>
      <td>${p.id}</td>
      <td><strong>${p.name}</strong></td>
      <td>${p.category}</td>
      <td>$${parseFloat(p.price).toFixed(2)}</td>
      <td><span style="color:${+p.stock<=5?'var(--danger)':'var(--success)'}">${p.stock}</span></td>
      <td>
        <div class="tbl-actions">
          <button class="tbl-btn" onclick="editProduct(${JSON.stringify(JSON.stringify(p)).slice(1,-1)})">Edit</button>
          <button class="tbl-btn danger" onclick="deleteProduct(${p.id}, '${p.name.replace(/'/g,"\\'")}')">Delete</button>
        </div>
      </td>
    </tr>`).join('');

  document.getElementById('productsTableWrap').innerHTML = `
    <table class="admin-table">
      <thead><tr><th>#</th><th>Name</th><th>Category</th><th>Price</th><th>Stock</th><th>Actions</th></tr></thead>
      <tbody>${rows || '<tr><td colspan="6" style="text-align:center;color:var(--muted);padding:40px">No products found</td></tr>'}</tbody>
    </table>`;

  // Re-bind edit buttons cleanly
  const products = data.products;
  document.querySelectorAll('#productsTableWrap .tbl-btn:not(.danger)').forEach((btn, i) => {
    btn.onclick = () => editProduct(products[i]);
  });
}

function openProductModal(title = 'Add Product') {
  document.getElementById('productModalTitle').textContent = title;
  document.getElementById('productModal').style.display    = 'flex';
}
function closeProductModal() {
  document.getElementById('productModal').style.display = 'none';
  document.getElementById('editProductId').value = '';
  ['pName','pCategory','pDesc','pPrice','pStock','pImage'].forEach(id => document.getElementById(id).value = '');
}

function editProduct(product) {
  document.getElementById('editProductId').value = product.id;
  document.getElementById('pName').value         = product.name;
  document.getElementById('pCategory').value     = product.category;
  document.getElementById('pDesc').value         = product.description;
  document.getElementById('pPrice').value        = product.price;
  document.getElementById('pStock').value        = product.stock;
  document.getElementById('pImage').value        = product.image || '';
  openProductModal('Edit Product');
}

async function saveProduct() {
  const id    = document.getElementById('editProductId').value;
  const payload = {
    id:          id || null,
    name:        document.getElementById('pName').value.trim(),
    category:    document.getElementById('pCategory').value.trim(),
    description: document.getElementById('pDesc').value.trim(),
    price:       parseFloat(document.getElementById('pPrice').value),
    stock:       parseInt(document.getElementById('pStock').value),
    image:       document.getElementById('pImage').value.trim() || 'placeholder.jpg'
  };
  if (!payload.name || !payload.category || isNaN(payload.price) || isNaN(payload.stock)) {
    toast('Fill all required fields', 'error'); return;
  }
  const action = id ? 'update_product' : 'add_product';
  const res    = await fetch(`${API}admin.php?action=${action}`, {
    method: 'POST', headers: {'Content-Type':'application/json'},
    body: JSON.stringify(payload)
  });
  const data = await res.json();
  if (data.success) {
    toast(id ? 'Product updated!' : 'Product added!');
    closeProductModal();
    loadAdminProducts();
    loadStats();
  } else {
    toast(data.error || 'Save failed', 'error');
  }
}

async function deleteProduct(id, name) {
  if (!confirm(`Delete "${name}"? This cannot be undone.`)) return;
  const res  = await fetch(`${API}admin.php?action=delete_product`, {
    method: 'POST', headers: {'Content-Type':'application/json'},
    body: JSON.stringify({ id })
  });
  const data = await res.json();
  if (data.success) { toast('Product deleted'); loadAdminProducts(); loadStats(); }
  else              { toast('Delete failed', 'error'); }
}

// ── Orders ────────────────────────────────────────────────
async function loadOrders(status = '') {
  document.getElementById('ordersTableWrap').innerHTML = '<div class="spinner" style="margin:40px auto"></div>';
  let url = `${API}orders.php?action=list`;
  if (status) url += `&status=${status}`;
  const res  = await fetch(url);
  const data = await res.json();
  if (!data.success) return;
  document.getElementById('ordersTableWrap').innerHTML = renderOrdersTable(data.orders);
}

function renderOrdersTable(orders, compact = false) {
  if (!orders.length) return '<p style="color:var(--muted);padding:40px;text-align:center">No orders found.</p>';
  const rows = orders.map(o => `
    <tr>
      <td><strong>#${o.id}</strong></td>
      <td>${o.customer_name}</td>
      <td style="color:var(--muted);font-size:13px">${o.customer_email}</td>
      <td>$${parseFloat(o.total_amount).toFixed(2)}</td>
      <td><span class="status-badge status-${o.status}">${o.status}</span></td>
      <td style="color:var(--muted);font-size:13px">${new Date(o.created_at).toLocaleDateString()}</td>
      ${!compact ? `<td><button class="tbl-btn" onclick="viewOrder(${o.id})">View</button></td>` : '<td></td>'}
    </tr>`).join('');
  return `
    <table class="admin-table">
      <thead><tr><th>Order</th><th>Customer</th><th>Email</th><th>Total</th><th>Status</th><th>Date</th><th></th></tr></thead>
      <tbody>${rows}</tbody>
    </table>`;
}

async function viewOrder(id) {
  const res  = await fetch(`${API}orders.php?action=detail&id=${id}`);
  const data = await res.json();
  // get order info
  const oRes  = await fetch(`${API}orders.php?action=list`);
  const oData = await oRes.json();
  const order = oData.orders.find(o => +o.id === id);
  if (!order) return;

  const itemsHtml = data.items.map(i =>
    `<div class="summary-item"><span>${i.product_name} × ${i.quantity}</span><span>$${(i.unit_price*i.quantity).toFixed(2)}</span></div>`
  ).join('');

  document.getElementById('orderDetailTitle').textContent = `Order #${id}`;
  document.getElementById('orderDetailContent').innerHTML = `
    <div class="order-detail-info">
      <div class="order-detail-row"><label>Customer</label><span>${order.customer_name}</span></div>
      <div class="order-detail-row"><label>Email</label><span>${order.customer_email}</span></div>
      <div class="order-detail-row"><label>Phone</label><span>${order.customer_phone || '—'}</span></div>
      <div class="order-detail-row"><label>Date</label><span>${new Date(order.created_at).toLocaleString()}</span></div>
      <div class="order-detail-row" style="grid-column:1/-1"><label>Address</label><span>${order.shipping_address}</span></div>
    </div>
    <div class="order-summary" style="margin-bottom:20px">
      <h3>Items</h3>
      ${itemsHtml}
      <div class="summary-total"><span>Total</span><strong>$${parseFloat(order.total_amount).toFixed(2)}</strong></div>
    </div>
    <div class="form-group">
      <label>Update Status</label>
      <select class="status-select" id="statusSelect">
        ${['pending','processing','shipped','delivered','cancelled'].map(s =>
          `<option value="${s}" ${order.status===s?'selected':''}>${s.charAt(0).toUpperCase()+s.slice(1)}</option>`
        ).join('')}
      </select>
    </div>
    <button class="btn-primary full" style="margin-top:16px" onclick="updateOrderStatus(${id})">Update Status</button>`;
  document.getElementById('orderDetailModal').style.display = 'flex';
}

async function updateOrderStatus(id) {
  const status = document.getElementById('statusSelect').value;
  const res    = await fetch(`${API}orders.php?action=update_status`, {
    method: 'POST', headers: {'Content-Type':'application/json'},
    body: JSON.stringify({ order_id: id, status })
  });
  const data = await res.json();
  if (data.success) {
    toast('Status updated!');
    document.getElementById('orderDetailModal').style.display = 'none';
    loadOrders(document.getElementById('orderStatusFilter').value);
    loadStats();
  } else {
    toast('Update failed', 'error');
  }
}

// ── Init ──────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  checkAuth();

  document.getElementById('loginBtn').addEventListener('click', login);
  document.getElementById('loginPass').addEventListener('keydown', e => { if(e.key==='Enter') login(); });
  document.getElementById('logoutBtn').addEventListener('click', logout);

  document.querySelectorAll('.admin-nav-item').forEach(btn => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });

  document.getElementById('addProductBtn').addEventListener('click', () => { closeProductModal(); openProductModal('Add Product'); });
  document.getElementById('saveProductBtn').addEventListener('click', saveProduct);

  document.getElementById('orderStatusFilter').addEventListener('change', e => loadOrders(e.target.value));

  // Close modals on overlay click
  document.getElementById('productModal').addEventListener('click', e => { if(e.target===e.currentTarget) closeProductModal(); });
  document.getElementById('orderDetailModal').addEventListener('click', e => { if(e.target===e.currentTarget) e.currentTarget.style.display='none'; });
});
