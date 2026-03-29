/* ============================================================
   CAFÉ ORDERING SYSTEM — app.js
   Vanilla JS | Mock Data | localStorage Cart
   Ready for PHP API integration
   ============================================================ */

/* ─── CONFIG ─────────────────────────────────────────────── */
const CONFIG = {
  apiBase: '/api',          // Replace with actual PHP API base
  currency: '₱',
  taxRate: 0.10,            // 10% Tax
  deliveryFee: 50.00,
  cafeName: 'BrewHaven Café',
};

/** Helper to get correct relative path based on folder depth */
const getPathPrefix = () => (window.location.pathname.includes('/admin/') || window.location.pathname.includes('/staff/')) ? '../' : './';

/* ─── API FUNCTIONS (PHP BACKEND) ───────────────────────── */
const API = {
  // GET all products
  getProducts: () => fetch(`${getPathPrefix()}api/products.php`)
    .then(res => res.json())
    .then(data => data.success ? data.data : []),

  // GET single product by id
  getProduct: (id) => fetch(`${getPathPrefix()}api/products.php?id=${id}`)
    .then(res => res.json())
    .then(data => data.success ? data.data : null),

  // POST create product (with file upload)
  createProduct: (data, file) => {
    const formData = new FormData();
    for (const key in data) {
      formData.append(key, data[key]);
    }
    if (file) {
      formData.append('image', file);
    }
    return fetch(`${getPathPrefix()}api/products.php`, {
      method: 'POST',
      body: formData
    }).then(async res => {
      const ct = res.headers.get('content-type') || '';
      if (ct.indexOf('application/json') !== -1) return res.json();
      const text = await res.text();
      console.error('createProduct: non-JSON response from server:', text);
      throw new Error('Server returned non-JSON response; see console for details');
    });
  },

  // PUT update product (with file upload support)
  updateProduct: (id, data, file) => {
    // If file is provided, use FormData and POST with ?_method=PUT
    if (file) {
      const formData = new FormData();
      for (const key in data) {
        formData.append(key, data[key]);
      }
      formData.append('id', id);
      formData.append('_method', 'PUT');
      formData.append('image', file);
      return fetch(`${getPathPrefix()}api/products.php`, {
        method: 'POST',
        body: formData
      }).then(async res => {
        const ct = res.headers.get('content-type') || '';
        if (ct.indexOf('application/json') !== -1) return res.json();
        const text = await res.text();
        console.error('updateProduct: non-JSON response from server:', text);
        throw new Error('Server returned non-JSON response; see console for details');
      });
    } else {
      // No file, use old method
      return fetch(`${getPathPrefix()}api/products.php`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ ...data, id })
      }).then(async res => {
        const ct = res.headers.get('content-type') || '';
        if (ct.indexOf('application/json') !== -1) return res.json();
        const text = await res.text();
        console.error('updateProduct (PUT): non-JSON response from server:', text);
        throw new Error('Server returned non-JSON response; see console for details');
      });
    }
  },

  // DELETE product
  deleteProduct: (id) => fetch(`${getPathPrefix()}api/products.php`, {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ id })
  }).then(res => res.json()),

  // GET all orders
  getOrders: () => fetch(`${getPathPrefix()}api/orders.php`)
    .then(res => res.json())
    .then(data => {
      console.log('API Orders Response:', data); // Debugging line
      if (!data.success) throw new Error(data.error || 'Failed to fetch');
      return data.data || [];
    }),

  // POST place order
  placeOrder: (data) => fetch(`${getPathPrefix()}api/orders.php`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  }).then(res => res.json()),

  // PUT update order status
  updateOrderStatus: (id, status) => fetch(`${getPathPrefix()}api/orders.php`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ order_id: id, status })
  }).then(res => res.json()),

  // POST track order
  trackOrder: (orderNumber) => fetch(`${getPathPrefix()}api/track.php`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ order_number: orderNumber })
  }).then(res => res.json()),

  // GET all staff
  getStaff: () => fetch(`${getPathPrefix()}api/staff.php`)
    .then(res => res.json())
    .then(data => data.success ? data.data : []),

  // POST create staff
  createStaff: (data) => fetch(`${getPathPrefix()}api/staff.php`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  }).then(res => res.json()),

  // PUT update staff
  updateStaff: (id, data) => fetch(`${getPathPrefix()}api/staff.php`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...data, id })
  }).then(res => res.json()),

  // DELETE staff
  deleteStaff: (id) => fetch(`${getPathPrefix()}api/staff.php`, {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ id })
  }).then(res => res.json()),

  // POST login
  login: (username, password, requiredRole) => {
    return fetch(`${getPathPrefix()}api/auth.php`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ login: true, email: username, password, required_role: requiredRole })
    })
    .then(res => res.json())
    .then(data => {
      if (data.success && data.user) {
        return { success: true, role: data.user.role, username: data.user.name, id: data.user.id, token: 'session' };
      } else {
        return { success: false, message: data.error || 'Invalid credentials' };
      }
    })
    .catch(() => ({ success: false, message: 'Network error' }));
  },
};

/* ─── CART SYSTEM ─────────────────────────────────────────── */
const Cart = {
  _key: 'cafe_cart',

  getAll() {
    return JSON.parse(localStorage.getItem(this._key) || '[]');
  },

  save(items) {
    localStorage.setItem(this._key, JSON.stringify(items));
    this._updateBadge();
  },

  add(product, qty = 1) {
    const items = this.getAll();
    const existing = items.find(i => i.id === product.id);
    if (existing) {
      existing.qty += qty;
    } else {
      items.push({ id: product.id, name: product.name, price: product.price, emoji: product.emoji, qty });
    }
    this.save(items);
    showToast(`${product.name} added to cart! 🛒`, 'success');
  },

  remove(productId) {
    const items = this.getAll().filter(i => i.id !== productId);
    this.save(items);
  },

  updateQty(productId, qty) {
    const items = this.getAll();
    const item = items.find(i => i.id === productId);
    if (item) {
      if (qty <= 0) {
        this.remove(productId);
        return;
      }
      item.qty = qty;
      this.save(items);
    }
  },

  clear() {
    localStorage.removeItem(this._key);
    this._updateBadge();
  },

  count() {
    return this.getAll().reduce((sum, i) => sum + i.qty, 0);
  },

  subtotal() {
    return this.getAll().reduce((sum, i) => sum + (parseFloat(i.price || 0) * (parseInt(i.qty) || 0)), 0);
  },

  tax() {
    return this.subtotal() * CONFIG.taxRate;
  },

  total(orderType = 'dine-in') {
    const sub = this.subtotal();
    const tax = sub * CONFIG.taxRate;
    const delivery = (orderType === 'delivery') ? CONFIG.deliveryFee : 0;
    return sub + tax + delivery;
  },

  _updateBadge() {
    const badge = document.querySelector('.cart-count');
    if (badge) {
      const count = this.count();
      badge.textContent = count;
      badge.style.display = count > 0 ? 'flex' : 'none';
    }
  }
};

/* ─── COMPONENT LOADER ────────────────────────────────────── */
async function loadComponent(selector, url) {
  const el = document.querySelector(selector);
  if (!el) return;
  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`Could not load ${url}`);
    const html = await res.text();
    el.innerHTML = html;
    // Re-run inline scripts
    el.querySelectorAll('script').forEach(s => {
      const ns = document.createElement('script');
      ns.textContent = s.textContent;
      document.body.appendChild(ns);
    });
    Cart._updateBadge();
  } catch (e) {
    // Fallback: inject minimal navbar inline
    const prefix = getPathPrefix();
    if (selector === '#navbar-placeholder') injectNavbar(el, prefix);
    if (selector === '#footer-placeholder') injectFooter(el, prefix);
  }
}

function injectNavbar(el, prefix) {
  el.innerHTML = `
  <nav class="navbar">
    <div class="navbar-inner">
      <a href="${prefix}index.html" class="navbar-brand">
        <div class="navbar-logo">☕</div>
        <span class="navbar-title">Brew<span>Haven</span></span>
      </a>
      <nav class="navbar-nav">
        <a href="${prefix}index.html" class="nav-link">Menu</a>
        <a href="${prefix}cart.html" class="nav-link">Cart</a>
        <a href="${prefix}track-order.html" class="nav-link">Track Order</a>
      </nav>
      <button class="cart-btn" onclick="window.location.href='${prefix}cart.html'">
        🛒 Cart <span class="cart-count">0</span>
      </button>
      <button class="navbar-hamburger" onclick="toggleMobileMenu()">
        <span></span><span></span><span></span>
      </button>
    </div>
    <div class="mobile-menu" id="mobileMenu">
      <a href="${prefix}index.html" class="nav-link">Menu</a>
      <a href="${prefix}cart.html" class="nav-link">Cart</a>
      <a href="${prefix}track-order.html" class="nav-link">Track Order</a>
    </div>
  </nav>`;
  Cart._updateBadge();
}

function injectFooter(el, prefix) {
  el.innerHTML = `
  <footer class="footer">
    <div class="footer-grid">
      <div class="footer-brand">
        <div class="logo-row"><div class="logo-icon">☕</div><span class="logo-name">BrewHaven Café</span></div>
        <p>Premium coffee and freshly baked goods crafted with love every day.</p>
      </div>
      <div><h4>Quick Links</h4><ul><li><a href="${prefix}index.html">Menu</a></li><li><a href="${prefix}cart.html">Cart</a></li><li><a href="${prefix}checkout.html">Checkout</a></li><li><a href="${prefix}track-order.html">Track Order</a></li></ul></div>
      <div><h4>Hours</h4><ul><li><a href="#">Mon–Fri: 7am–9pm</a></li><li><a href="#">Sat–Sun: 8am–10pm</a></li></ul></div>
      <div><h4>Contact</h4><ul><li><a href="#">📍 123 Coffee Lane</a></li><li><a href="#">📞 (555) 012-3456</a></li><li><a href="#">✉️ hello@brewhaven.com</a></li></ul></div>
    </div>
    <div class="footer-bottom"><span>© 2026 BrewHaven Café. All rights reserved.</span><span>Made with ☕ & ❤️</span></div>
  </footer>`;
}

/* ─── TOAST NOTIFICATIONS ─────────────────────────────────── */
function showToast(message, type = 'default', duration = 3000) {
  let container = document.querySelector('.toast-container');
  if (!container) {
    container = document.createElement('div');
    container.className = 'toast-container';
    document.body.appendChild(container);
  }
  const icons = { success:'✅', error:'❌', warning:'⚠️', default:'ℹ️' };
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `<span>${icons[type] || '☕'}</span><span>${message}</span>`;
  container.appendChild(toast);
  setTimeout(() => {
    toast.classList.add('removing');
    setTimeout(() => toast.remove(), 300);
  }, duration);
}

/* ─── ORDER NUMBER GENERATOR ──────────────────────────────── */
function generateOrderId() {
  const now = new Date();
  const date = now.getFullYear().toString() +
    String(now.getMonth()+1).padStart(2,'0') +
    String(now.getDate()).padStart(2,'0');
  const seq = String(Math.floor(Math.random() * 900) + 100);
  return `ORD-${date}-${seq}`;
}

/* ─── CURRENCY FORMATTER ──────────────────────────────────── */
function formatPrice(amount) {
  return `${CONFIG.currency}${Number(amount).toFixed(2)}`;
}

/* ─── MOBILE MENU TOGGLE ──────────────────────────────────── */
function toggleMobileMenu() {
  const menu = document.getElementById('mobileMenu');
  if (menu) menu.classList.toggle('open');
}

/* ─── SIDEBAR TOGGLE ──────────────────────────────────────── */
function toggleSidebar() {
  const sidebar  = document.querySelector('.sidebar');
  const overlay  = document.querySelector('.sidebar-overlay');
  if (sidebar) sidebar.classList.toggle('open');
  if (overlay) overlay.classList.toggle('open');
}

/* ─── DELETE CONFIRM MODAL ────────────────────────────────── */
function confirmDelete(message, onConfirm) {
  const overlay = document.getElementById('deleteModal');
  if (!overlay) return onConfirm(); // fallback if no modal in page
  document.getElementById('deleteModalMsg').textContent = message;
  overlay.classList.add('open');
  document.getElementById('confirmDeleteBtn').onclick = () => {
    overlay.classList.remove('open');
    onConfirm();
  };
  document.getElementById('cancelDeleteBtn').onclick = () => overlay.classList.remove('open');
}

/* ─── PRODUCT RENDERING (index.html) ─────────────────────── */
function renderProducts(products) {
  const grid = document.getElementById('productsGrid');
  if (!grid) return;
  if (products.length === 0) {
    grid.innerHTML = `<div class="empty-state" style="grid-column:1/-1">
      <span class="empty-icon">☕</span><h3>No products found</h3>
      <p>Try a different search or category.</p></div>`;
    return;
  }
  const prefix = getPathPrefix();
  grid.innerHTML = products.filter(p => p.status === 'available').map(p => {
    const imgHtml = p.image_url 
      ? `<img src="${prefix}${p.image_url}" alt="${p.name}" style="width:100%;height:100%;object-fit:cover;border-radius:12px;">`
      : (p.emoji || '☕');
    return `
    <div class="product-card">
      <div class="product-img">${imgHtml}</div>
      <div class="product-body">
        <div class="product-category">${p.category}</div>
        <div class="product-name">${p.name}</div>
        <p class="product-desc">${p.description}</p>
      </div>
      <div class="product-footer">
        <span class="product-price">${formatPrice(p.price)}</span>
        <button class="add-cart-btn" id="cartBtn-${p.id}" onclick="handleAddToCart(${p.id})">
          <span>+</span> Add
        </button>
      </div>
    </div>`}).join('');
}

function handleAddToCart(productId) {
  API.getProduct(productId).then(product => {
    Cart.add(product);
    const btn = document.getElementById(`cartBtn-${productId}`);
    if (btn) {
      btn.classList.add('added');
      btn.innerHTML = '<span>✓</span> Added';
      setTimeout(() => { btn.classList.remove('added'); btn.innerHTML = '<span>+</span> Add'; }, 1500);
    }
  });
}

/* ─── CATEGORY FILTER ─────────────────────────────────────── */
function initCategoryFilter(products) {
  const container = document.getElementById('categoryFilter');
  if (!container) return;
  const cats = ['All', ...new Set(products.map(p => p.category))];
  container.innerHTML = cats.map(c => `
    <button class="cat-btn ${c==='All'?'active':''}" onclick="filterByCategory('${c}', this, ${JSON.stringify(products).replace(/"/g,'&quot;')})">
      ${c}
    </button>`).join('');
}

let _allProducts = [];
function filterByCategory(cat, btn, products) {
  document.querySelectorAll('.cat-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  const filtered = cat === 'All' ? products : products.filter(p => p.category === cat);
  renderProducts(filtered);
}

/* ─── SEARCH ──────────────────────────────────────────────── */
function initSearch(products) {
  const input = document.getElementById('searchInput');
  if (!input) return;
  input.addEventListener('input', () => {
    const q = input.value.toLowerCase().trim();
    const filtered = q ? products.filter(p => p.name.toLowerCase().includes(q) || p.category.toLowerCase().includes(q)) : products;
    renderProducts(filtered);
  });
}

/* ─── CART PAGE ───────────────────────────────────────────── */
function renderCartPage() {
  const container = document.getElementById('cartItemsContainer');
  const emptyState = document.getElementById('cartEmpty');
  const cartContent = document.getElementById('cartContent');
  if (!container) return;

  const items = Cart.getAll();
  if (items.length === 0) {
    if (emptyState) emptyState.classList.remove('hidden');
    if (cartContent) cartContent.classList.add('hidden');
    return;
  }
  if (emptyState) emptyState.classList.add('hidden');
  if (cartContent) cartContent.classList.remove('hidden');

  container.innerHTML = items.map(item => `
    <div class="cart-item" id="cartItem-${item.id}">
      <div class="cart-item-img">${item.emoji || '☕'}</div>
      <div class="cart-item-info">
        <div class="cart-item-name">${item.name}</div>
        <div class="cart-item-price">${formatPrice(item.price)} each</div>
      </div>
      <div class="cart-item-right">
        <div class="qty-control">
          <button class="qty-btn" onclick="changeQty(${item.id}, -1)">−</button>
          <span class="qty-value" id="qty-${item.id}">${item.qty}</span>
          <button class="qty-btn" onclick="changeQty(${item.id}, 1)">+</button>
        </div>
        <div class="cart-item-total" id="itemTotal-${item.id}">${formatPrice(item.price * item.qty)}</div>
        <button class="remove-btn" onclick="removeCartItem(${item.id})" title="Remove">🗑️</button>
      </div>
    </div>`).join('');

  updateCartSummary();
}

function changeQty(productId, delta) {
  const items = Cart.getAll();
  const item = items.find(i => i.id === productId);
  if (!item) return;
  const newQty = item.qty + delta;
  if (newQty <= 0) {
    removeCartItem(productId);
    return;
  }
  Cart.updateQty(productId, newQty);
  const qtyEl = document.getElementById(`qty-${productId}`);
  const totalEl = document.getElementById(`itemTotal-${productId}`);
  if (qtyEl) qtyEl.textContent = newQty;
  if (totalEl) totalEl.textContent = formatPrice(item.price * newQty);
  updateCartSummary();
}

function removeCartItem(productId) {
  Cart.remove(productId);
  const el = document.getElementById(`cartItem-${productId}`);
  if (el) el.remove();
  updateCartSummary();
  if (Cart.count() === 0) {
    document.getElementById('cartEmpty')?.classList.remove('hidden');
    document.getElementById('cartContent')?.classList.add('hidden');
  }
}

function updateCartSummary() {
  const orderTypeEl = document.getElementById('order-type');
  const orderType = orderTypeEl ? orderTypeEl.value : 'dine-in';

  const sub   = Cart.subtotal();
  const tax   = Cart.tax();
  const delivery = (orderType === 'delivery') ? CONFIG.deliveryFee : 0;
  const total = Cart.total(orderType);

  const set = (id, val) => { const el = document.getElementById(id); if(el) el.textContent = val; };

  // Set Peso values to all summary elements in Cart and Checkout pages
  set('subtotal', formatPrice(sub));
  set('tax', formatPrice(tax));
  set('delivery', formatPrice(delivery));
  set('total', formatPrice(total));
  set('summarySubtotal', formatPrice(sub));
  set('summaryTax', formatPrice(tax));
  set('summaryDelivery', formatPrice(delivery));
  set('summaryTotal', formatPrice(total));
}


/* ─── CHECKOUT PAGE ───────────────────────────────────────── */
function renderCheckoutSummary() {
  const container = document.getElementById('checkoutItems');
  if (!container) return;
  const items = Cart.getAll();
  if (items.length === 0) { window.location.href = 'index.html'; return; }
  container.innerHTML = items.map(i => `
    <div class="order-item-row">
      <span>${i.emoji} ${i.name} × ${i.qty}</span>
      <span>${formatPrice(i.price * i.qty)}</span>
    </div>`).join('');
  updateCheckoutSummary();
}

function updateCheckoutSummary() {
  // Always use pesos
  const items = Cart.getAll();
  const subtotal = items.reduce((sum, i) => sum + (parseFloat(i.price) * i.qty), 0);
  const orderTypeEl = document.getElementById('orderType');
  const orderType = orderTypeEl ? orderTypeEl.value : 'dine-in';
  let tax = subtotal * CONFIG.taxRate;
  let delivery = (orderType === 'delivery') ? CONFIG.deliveryFee : 0;
  let total = subtotal + tax + delivery;
  // Set values in summary
  const set = (id, val) => { const el = document.getElementById(id); if(el) el.textContent = formatPrice(val); };
  set('checkoutSubtotal', subtotal);
  set('checkoutTax', tax);
  set('checkoutDelivery', delivery);
  set('checkoutTotal', total);
}

// --- Ensure checkout summary updates automatically on order type change ---
if (document.body && document.body.dataset.page === 'checkout') {
  document.addEventListener('DOMContentLoaded', function() {
    renderCheckoutSummary();
    const orderTypeEl = document.getElementById('orderType');
    if (orderTypeEl) {
      orderTypeEl.addEventListener('change', updateCheckoutSummary);
    }
  });
}
function placeOrder() {
  const auth  = JSON.parse(localStorage.getItem('cafe_auth') || '{}');
  const nameInput = document.getElementById('customerName')?.value?.trim();
  const customerName = nameInput || auth.username || 'Guest';
  const orderType = document.getElementById('order-type')?.value || 'dine-in';
  const notes = document.getElementById('orderNotes')?.value || '';
  const items = Cart.getAll();
  
  if (items.length === 0) { showToast('Your cart is empty!', 'warning'); return; }

  const orderData = {
    user_id: auth.id || null,
    customer_name: customerName,
    total_price: Cart.total(orderType),
    status: 'pending',
    order_type: orderType,
    items: items.map(i => ({ 
      product_id: i.id, 
      quantity: i.qty, 
      price: i.price 
    })),
    notes: notes
  };

  API.placeOrder(orderData).then(res => {
    if (res && res.success) {
      localStorage.setItem('lastOrderNumber', res.order_number);
      Cart.clear();
      window.location.href = 'order-success.html';
    } else {
      showToast(res.error || 'Failed to place order', 'error');
    }
  }).catch(err => {
    console.error('Order Error:', err);
    showToast('Network error while placing order', 'error');
  });
}

/* ─── ORDER SUCCESS PAGE ──────────────────────────────────── */
function renderOrderSuccess() {
  const el = document.getElementById('orderNumber');
  if (el) {
    const id = localStorage.getItem('lastOrderNumber') || 'N/A';
    el.textContent = id;
  }
}

/* ─── ADMIN: PRODUCTS TABLE ───────────────────────────────── */
function renderAdminProducts(products) {
  const tbody = document.getElementById('productsTableBody');
  if (!tbody) return;
  tbody.innerHTML = products.map(p => {
    const stock = parseInt(p.stock) || 0;
    let stockStatus = '';
    if (stock === 0) stockStatus = 'style="color:var(--danger);font-weight:bold"';
    else if (stock < 10) stockStatus = 'style="color:var(--warning);font-weight:bold"';

    return `
    <tr>
      <td><strong>${p.emoji} ${p.name}</strong></td>
      <td>${p.category}</td>
      <td>${formatPrice(p.price)}</td>
      <td><span class="badge ${p.status==='available'?'badge-success':'badge-muted'}">${p.status}</span></td>
      <td class="text-center" ${stockStatus}>
        ${stock === 0 ? 'OUT' : stock}
      </td>
      <td class="text-center">
        <div class="table-actions" style="display: flex; justify-content: center; gap: 8px; padding-left: 4px;">
          <a href="edit-product.html?id=${p.id}" class="btn btn-sm btn-outline">✏️ Edit</a>
          <button class="btn btn-sm btn-danger" onclick="deleteProduct(${p.id})">🗑️ Delete</button>
        </div>
      </td>
    </tr>`}).join('');
}

function deleteProduct(id) {
  confirmDelete('Are you sure you want to delete this product?', () => {
    API.deleteProduct(id).then(() => {
      showToast('Product deleted!', 'success');
      API.getProducts().then(renderAdminProducts);
    });
  });
}

/* ─── ADMIN: STAFF TABLE ──────────────────────────────────── */
function renderStaffTable(staff) {
  const tbody = document.getElementById('staffTableBody');
  if (!tbody) return;
  tbody.innerHTML = staff.map(s => `
    <tr>
      <td><strong>${s.name || s.username}</strong></td>
      <td>${s.role}</td>
      <td>${s.email}</td>
      <td><span class="badge ${s.status==='active'?'badge-success':'badge-muted'}">${s.status}</span></td>
      <td>${s.joined || 'N/A'}</td>
      <td>
        <div class="table-actions">
          <button class="btn btn-sm btn-outline" onclick="editStaff(${s.id})">✏️ Edit</button>
          <button class="btn btn-sm btn-danger" onclick="deleteStaff(${s.id})">🗑️ Delete</button>
        </div>
      </td>
    </tr>`).join('');
}

function deleteStaff(id) {
  confirmDelete('Are you sure you want to remove this staff member?', () => {
    API.deleteStaff(id).then(() => {
      showToast('Staff member removed!', 'success');
      API.getStaff().then(renderStaffTable);
    });
  });
}

function editStaff(id) {
  window.currentEditStaffId = id;
  API.getStaff().then(staffList => {
    const s = staffList.find(item => item.id === id);
    if (!s) return;

    document.getElementById('newUsername').value = s.username || '';
    document.getElementById('newEmail').value = s.email || '';
    document.getElementById('newRole').value = s.role || 'staff';
    if (document.getElementById('newPassword')) document.getElementById('newPassword').value = '';

    const title = document.querySelector('#addStaffModal h3');
    if (title) title.textContent = '✏️ Edit Staff Member';
    const btn = document.querySelector('#addStaffModal .btn-primary');
    if (btn) btn.textContent = 'Update Staff';

    openAddStaffModal();
  });
}

/* ─── STAFF: ORDERS ───────────────────────────────────────── */
function renderStaffOrders(orders, filterStatus = 'all') {
  const grid = document.getElementById('ordersGrid');
  if (!grid) return;
  // Sort orders by ID descending so newest appear first
  const sorted = [...orders].sort((a, b) => b.id - a.id);
  const filtered = filterStatus === 'all' ? sorted : sorted.filter(o => o.status === filterStatus);
  if (filtered.length === 0) {
    grid.innerHTML = `<div class="empty-state" style="grid-column:1/-1">
      <span class="empty-icon">📋</span><h3>No orders found</h3><p>No orders match this filter.</p></div>`;
    return;
  }
  grid.innerHTML = filtered.map(o => `
    <div class="order-card ${o.status}" id="orderCard-${o.order_id}">
      <div class="order-card-header">
        <span class="order-id">#${o.order_id}</span>
        <span class="badge status-${o.order_type || 'dine-in'}" style="text-transform: uppercase; font-size: 0.7rem;">${o.order_type || 'Dine-In'}</span>
      </div>
      <div class="order-items">
        <div style="font-size:0.9rem; color:var(--text-dark); margin-bottom:8px; font-weight:700;">👤 ${o.customer_name || o.name || 'Guest'}</div>
        ${(o.items || []).map(i => `
          <div class="order-item-row">
            <span>${i.product_name || i.name || 'Product'} × ${i.quantity || i.qty || 1}</span>
            <span>${formatPrice(i.price * (i.quantity || i.qty || 1))}</span>
          </div>`).join('')}
        ${o.notes ? `<div style="margin-top:8px; font-size:0.75rem; color:var(--warning); font-style:italic;">📝 ${o.notes}</div>` : ''}
      </div>
      <div class="order-card-footer">
        <span class="order-total">Total: ${formatPrice(o.total_price)}</span>
        <select class="status-select" onchange="updateStatus('${o.order_id}', this.value)">
          ${['pending','preparing','ready','completed'].map(s =>
            `<option value="${s}" ${o.status===s?'selected':''}>${s.charAt(0).toUpperCase()+s.slice(1)}</option>`
          ).join('')}
        </select>
      </div>
    </div>`).join('');
}

function updateStatus(orderId, newStatus) {
  API.updateOrderStatus(orderId, newStatus).then(() => {
    const card = document.getElementById(`orderCard-${orderId}`);
    if (card) {
      card.className = `order-card ${newStatus}`;
    }
    showToast(`Order ${orderId} updated to "${newStatus}"!`, 'success');
  });
}

/* ─── DASHBOARD STATS ─────────────────────────────────────── */
function renderAdminDashboard() {
  Promise.all([API.getProducts(), API.getOrders(), API.getStaff()]).then(([products, orders, staff]) => {
    const set = (id, val) => { const el=document.getElementById(id); if(el) el.textContent=val; };
    set('statProducts', products.filter(p=>p.status==='available').length);
    set('statOrders', orders.length);
    set('statStaff', staff.filter(s=>s.status==='active').length);
    set('statRevenue', formatPrice(orders.filter(o=>o.status==='completed').reduce((s,o)=>s + (parseFloat(o.total_price) || 0), 0)));
    
    // Sort and show the 5 most recent orders
    renderRecentOrders([...orders].sort((a, b) => b.id - a.id).slice(0,5));
  });
}

function renderRecentOrders(orders) {
  const tbody = document.getElementById('recentOrdersBody');
  if (!tbody) return;
  tbody.innerHTML = orders.map(o => `
    <tr>
      <td><strong>#${o.order_id}</strong></td>
      <td>${o.customer_name || o.name || 'Guest'}</td>
      <td>${formatPrice(o.total_price)}</td>
      <td><span class="badge status-${o.status}">${o.status}</span></td>
      <td>${o.created_at ? new Date(o.created_at).toLocaleDateString() : 'N/A'}</td>
    </tr>`).join('');
}

function renderStaffDashboard() {
  API.getOrders().then(orders => {
    const set = (id, val) => { const el=document.getElementById(id); if(el) el.textContent=val; };
    set('statPending',   orders.filter(o=>o.status==='pending').length);
    set('statPreparing', orders.filter(o=>o.status==='preparing').length);
    set('statReady',     orders.filter(o=>o.status==='ready').length);
    set('statCompleted', orders.filter(o=>o.status==='completed').length);
  });
}

/* ─── AUTH ────────────────────────────────────────────────── */
function handleLogin(expectedRole) {
  const username = document.getElementById('loginUsername')?.value?.trim();
  const password = document.getElementById('loginPassword')?.value;
  if (!username || !password) { showToast('Please fill in all fields', 'warning'); return; }

  const btn = document.getElementById('loginBtn');
  if (btn) { btn.disabled=true; btn.textContent='Logging in...'; }

  API.login(username, password, expectedRole).then(res => {
    if (res.success) {
      localStorage.setItem('cafe_auth', JSON.stringify({ id: res.id, role: res.role, username: res.username, token: res.token }));
      showToast('Login successful! Redirecting...', 'success');
      setTimeout(() => { window.location.href = 'dashboard.html'; }, 800);
    } else {
      showToast(res.message || res.error || 'Login failed', 'error');
      if (btn) { btn.disabled=false; btn.textContent='Login'; }
    }
  });
}

function logout() {
  localStorage.removeItem('cafe_auth');
  showToast('Logged out successfully', 'success');
  setTimeout(() => { window.location.href = 'login.html'; }, 600);
}

/* ─── PRODUCT FORM (add / edit) ───────────────────────────── */
function handleProductForm() {
  const form = document.getElementById('productForm');
  if (!form) return;
  form.addEventListener('submit', e => {
    e.preventDefault();

    const btn = form.querySelector('button[type="submit"]');
    const originalText = btn ? btn.textContent : 'Save Product';

    if (btn) {
      btn.disabled = true;
      btn.textContent = 'Saving...';
    }

    // Get image file name if selected
    const fileInput = document.getElementById('fileInput');
    const file = fileInput && fileInput.files && fileInput.files[0] ? fileInput.files[0] : null;

    const data = {
      name:        document.getElementById('pName').value,
      category:    document.getElementById('pCategory').value,
      price:       parseFloat(document.getElementById('pPrice').value),
      description: document.getElementById('pDesc').value,
      status:      document.getElementById('pStatus').value,
      emoji:       document.getElementById('pEmoji')?.value || '☕',
      stock:       parseInt(document.getElementById('pStock').value) || 0
    };

    // For edit mode
    const urlId = new URLSearchParams(window.location.search).get('id');
    const promise = urlId ? API.updateProduct(parseInt(urlId), data, file) : API.createProduct(data, file);

    promise.then(res => {
      if (res && res.success) {
        showToast(urlId ? 'Product updated!' : 'Product created!', 'success');
        setTimeout(() => { window.location.href = 'products.html'; }, 800);
      } else {
        showToast(res.error || 'Failed to save product', 'error');
      }
      if (btn) { btn.disabled = false; btn.textContent = originalText; }
    }).catch(err => {
      console.error('Form submission error:', err);
      showToast(err.message || 'Network error occurred', 'error');
      if (btn) { btn.disabled = false; btn.textContent = originalText; }
    });
  });
}

function loadProductForEdit() {
  const id = parseInt(new URLSearchParams(window.location.search).get('id'));
  if (!id) return;
  API.getProduct(id).then(product => {
    if (!product) return;
    const set = (id, val) => { const el=document.getElementById(id); if(el) el.value=val; };
    set('pName', product.name);
    set('pCategory', product.category);
    set('pPrice', product.price);
    set('pDesc', product.description);
    set('pStatus', product.status);
    set('pEmoji', product.emoji);
    set('pStock', product.stock);
  });
}

/* ─── FILE UPLOAD UI ──────────────────────────────────────── */
function initFileUpload() {
  const area = document.querySelector('.file-upload');
  const input = document.getElementById('fileInput');
  if (!area || !input) return;
  area.addEventListener('click', () => input.click());
  area.addEventListener('dragover', e => { e.preventDefault(); area.classList.add('dragover'); });
  area.addEventListener('dragleave', () => area.classList.remove('dragover'));
  area.addEventListener('drop', e => {
    e.preventDefault(); area.classList.remove('dragover');
    const file = e.dataTransfer.files[0];
    if (file) handleFileSelect(file, area);
  });
  input.addEventListener('change', () => { if(input.files[0]) handleFileSelect(input.files[0], area); });
}

function handleFileSelect(file, area) {
  if (!file.type.startsWith('image/')) { showToast('Please select an image file', 'warning'); return; }
  const reader = new FileReader();
  reader.onload = e => {
    // Preserve the input element and update only the preview
    let preview = area.querySelector('.upload-preview');
    if (!preview) {
      preview = document.createElement('div');
      preview.className = 'upload-preview';
      area.prepend(preview);
    }
    preview.innerHTML = `<img src="${e.target.result}" style="max-height:120px;border-radius:8px;margin-bottom:8px">`;
    area.querySelectorAll('p, .upload-icon').forEach(el => el.style.display = 'none');
    const statusMsg = document.createElement('p');
    statusMsg.innerHTML = `✅ ${file.name}`;
    preview.appendChild(statusMsg);
    showToast('Image selected!', 'success');
  };
  reader.readAsDataURL(file);
}

/* ─── CHATBOT AI (GROQ) ───────────────────────────────────── */
function injectChatbotUI() {
  const chatHTML = `
    <div id="chatbot-container" style="position:fixed; bottom:20px; right:20px; z-index:1000; font-family:sans-serif;">
      <div id="chatbot-toggle" onclick="toggleChat()" style="width:60px; height:60px; background:#6F4E37; border-radius:50%; display:flex; align-items:center; justify-content:center; cursor:pointer; box-shadow:0 4px 15px rgba(0,0,0,0.3); font-size:28px; transition:transform 0.3s;">☕</div>
      <div id="chatbot-box" class="hidden" style="position:absolute; bottom:80px; right:0; width:320px; height:450px; background:#fff; border-radius:15px; box-shadow:0 10px 25px rgba(0,0,0,0.2); display:flex; flex-direction:column; overflow:hidden; border:1px solid #eee;">
        <div style="background:#6F4E37; color:#fff; padding:15px; font-weight:bold; display:flex; justify-content:space-between; align-items:center;">
          <span>BrewHaven Assistant</span>
          <button onclick="toggleChat()" style="background:none; border:none; color:#fff; cursor:pointer; font-size:18px;">✕</button>
        </div>
        <div id="chat-messages" style="flex:1; padding:15px; overflow-y:auto; display:flex; flex-direction:column; gap:10px; background:#f9f9f9;">
          <div style="align-self:flex-start; background:#eee; padding:8px 12px; border-radius:15px 15px 15px 0; font-size:14px; max-width:80%;">Hello! Welcome to BrewHaven. How can I help you today? ☕</div>
        </div>
        <div style="padding:10px; border-top:1px solid #eee; display:flex; gap:8px;">
          <input type="text" id="chat-user-input" placeholder="Ask about our menu..." style="flex:1; padding:10px; border:1px solid #ddd; border-radius:20px; outline:none; font-size:14px;">
          <button onclick="sendChatMessage()" style="background:#6F4E37; color:#fff; border:none; width:40px; height:40px; border-radius:50%; cursor:pointer;">➔</button>
        </div>
      </div>
    </div>
    <style>
      #chatbot-container .hidden { display: none !important; }
      #chatbot-toggle:hover { transform: scale(1.1); }
      .chat-msg-user { align-self: flex-end; background: #6F4E37; color: #fff; padding: 8px 12px; border-radius: 15px 15px 0 15px; font-size: 14px; max-width: 80%; }
      .chat-msg-bot { align-self: flex-start; background: #eee; color: #333; padding: 8px 12px; border-radius: 15px 15px 15px 0; font-size: 14px; max-width: 80%; }
    </style>
  `;
  const div = document.createElement('div');
  div.innerHTML = chatHTML;
  document.body.appendChild(div);

  // Handle Enter key
  document.getElementById('chat-user-input')?.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') sendChatMessage();
  });
}

function toggleChat() {
  const box = document.getElementById('chatbot-box');
  if (box) box.classList.toggle('hidden');
}

async function sendChatMessage() {
  const input = document.getElementById('chat-user-input');
  const message = input.value.trim();
  if (!message) return;

  addChatMessage("user", message);
  input.value = "";

  // Typing indicator
  const loadingId = 'bot-loading-' + Date.now();
  addChatMessage("bot", "...", loadingId);

  try {
    const response = await fetch(`${getPathPrefix()}api/chatbot.php`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message })
    });
    const data = await response.json();
    
    // Remove loading and show reply
    document.getElementById(loadingId)?.remove();
    addChatMessage("bot", data.reply);
  } catch (error) {
    document.getElementById(loadingId)?.remove();
    addChatMessage("bot", "Sorry, I'm having trouble connecting to the café network.");
  }
}

function addChatMessage(sender, text, id = null) {
  const container = document.getElementById('chat-messages');
  if (!container) return;
  const msg = document.createElement('div');
  msg.className = sender === 'user' ? 'chat-msg-user' : 'chat-msg-bot';
  if (id) msg.id = id;
  msg.textContent = text;
  container.appendChild(msg);
  container.scrollTop = container.scrollHeight;
}

/* ─── ADD STAFF MODAL ─────────────────────────────────────── */
function openAddStaffModal() {
  document.getElementById('addStaffModal')?.classList.add('open');
}
function closeAddStaffModal() {
  const modal = document.getElementById('addStaffModal');
  if (modal) modal.classList.remove('open');
  window.currentEditStaffId = null;
  
  // Reset UI
  const title = document.querySelector('#addStaffModal h3');
  if (title) title.textContent = '👤 Add New Staff';
  const btn = document.querySelector('#addStaffModal .btn-primary');
  if (btn) btn.textContent = 'Add Staff Member';
  
  ['newUsername', 'newEmail', 'newPassword'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = '';
  });
}
function handleAddStaff() {
  const username = document.getElementById('newUsername')?.value?.trim();
  const role     = document.getElementById('newRole')?.value;
  const email    = document.getElementById('newEmail')?.value?.trim();
  const password = document.getElementById('newPassword')?.value;

  const isEdit = !!window.currentEditStaffId;

  if (!username || !email || (!isEdit && !password)) { 
    showToast(isEdit ? 'Username and Email are required' : 'All fields including password are required', 'warning'); 
    return; 
  }

  const staffData = { username, role, email, password };
  const promise = isEdit 
    ? API.updateStaff(window.currentEditStaffId, staffData)
    : API.createStaff({ ...staffData, status: 'active' });

  promise.then(res => {
    if (res.success) {
      showToast(isEdit ? 'Staff updated!' : 'Staff member added!', 'success');
      closeAddStaffModal();
      API.getStaff().then(renderStaffTable);
    } else {
      showToast(res.error || 'Operation failed', 'error');
    }
  });
}

/* ─── PAGE INIT ───────────────────────────────────────────── */
document.addEventListener('DOMContentLoaded', () => {
  const page = document.body.dataset.page;
  Cart._updateBadge();
  injectChatbotUI();
  
  const prefix = getPathPrefix();

  switch(page) {
    case 'menu':
      loadComponent('#navbar-placeholder', `${prefix}components/navbar.html`);
      loadComponent('#footer-placeholder', `${prefix}components/footer.html`);
      API.getProducts().then(products => {
        _allProducts = products;
        renderProducts(products);
        initCategoryFilter(products);
        initSearch(products);
      });
      break;

    case 'cart':
      loadComponent('#navbar-placeholder', `${prefix}components/navbar.html`);
      loadComponent('#footer-placeholder', `${prefix}components/footer.html`);
      renderCartPage();
      break;

    case 'track':
      loadComponent('#navbar-placeholder', `${prefix}components/navbar.html`);
      loadComponent('#footer-placeholder', `${prefix}components/footer.html`);
      break;

    case 'checkout':
      loadComponent('#navbar-placeholder', `${prefix}components/navbar.html`);
      renderCheckoutSummary();
      // Add listener for order type changes
      const otSelect = document.getElementById('order-type');
      if (otSelect) {
        otSelect.addEventListener('change', updateCartSummary);
      }
      break;

    case 'success':
      loadComponent('#navbar-placeholder', `${prefix}components/navbar.html`);
      renderOrderSuccess();
      break;

    case 'admin-dashboard':
      renderAdminDashboard();
      break;

    case 'admin-products':
      API.getProducts().then(renderAdminProducts);
      break;

    case 'admin-add-product':
    case 'admin-edit-product':
      handleProductForm();
      loadProductForEdit();
      initFileUpload();
      break;

    case 'admin-staff':
      API.getStaff().then(renderStaffTable);
      break;

    case 'staff-dashboard':
      renderStaffDashboard();
      break;

    case 'staff-orders':
      API.getOrders().then(orders => {
        window._orders = orders;
        renderStaffOrders(orders);
      });
      break;
  }
});

/* ─── UTILITY EXPORTS ─────────────────────────────────────── */
window.Cart = Cart;
window.API  = API;
window.showToast = showToast;
window.toggleMobileMenu = toggleMobileMenu;
window.toggleSidebar = toggleSidebar;
window.handleAddToCart = handleAddToCart;
window.filterByCategory = filterByCategory;
window.changeQty = changeQty;
window.removeCartItem = removeCartItem;
window.placeOrder = placeOrder;
window.deleteProduct = deleteProduct;
window.deleteStaff = deleteStaff;
window.editStaff = editStaff;
window.updateStatus = updateStatus;
window.handleLogin = handleLogin;
window.logout = logout;
window.openAddStaffModal = openAddStaffModal;
window.closeAddStaffModal = closeAddStaffModal;
window.handleAddStaff = handleAddStaff;
window.confirmDelete = confirmDelete;
window.renderStaffOrders = renderStaffOrders;
