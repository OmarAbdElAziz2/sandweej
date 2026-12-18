/* ============================================================
   SANDWEEJ — data layer
   The UI only talks to this module.

   window.API_BASE  = ''          -> seeded demo data + localStorage
   window.API_BASE  = 'https://…' -> ${API_BASE}/api/sandweej/…

   Every remote call falls back to the seeded module if it fails, so
   the demo link never goes blank because an API is asleep.
   ============================================================ */

(function () {
  const SEED = window.SANDWEEJ_SEED;
  const PREFIX = 'sandweej.v1.';
  const API_PREFIX = '/api/sandweej';
  const API_BASE =
    typeof window.API_BASE === 'string' && window.API_BASE.trim()
      ? window.API_BASE.trim().replace(/\/$/, '')
      : null;

  /* ---------- storage ---------- */
  const read = (key, fallback) => {
    try {
      const raw = localStorage.getItem(PREFIX + key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (err) {
      return fallback;
    }
  };
  const write = (key, value) => {
    try {
      localStorage.setItem(PREFIX + key, JSON.stringify(value));
    } catch (err) {
      /* storage blocked: session stays in memory only */
    }
  };

  function seedOnce() {
    if (!read('orders')) write('orders', SEED.orders);
    if (!read('messages')) write('messages', SEED.messages);
    if (!read('productOverrides')) write('productOverrides', {});
    if (!read('reviewOverrides')) write('reviewOverrides', {});
    if (!read('users')) write('users', []);
  }

  /* ---------- remote ---------- */
  async function request(path, options = {}) {
    const session = currentSession();
    const headers = { 'Content-Type': 'application/json' };
    if (session && session.token && session.token.startsWith('jwt.')) {
      headers.Authorization = `Bearer ${session.token.slice(4)}`;
    }
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 7000);
    try {
      const res = await fetch(API_BASE + API_PREFIX + path, {
        ...options,
        headers,
        signal: controller.signal
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
      return data;
    } finally {
      clearTimeout(timer);
    }
  }

  const asProduct = (p) => ({
    ...p,
    id: p.slug || p.id || p._id,
    image: String(p.image || '').replace(/^\//, '')
  });
  const asId = (row) => ({ ...row, id: row.id || row._id });

  /* ---------- auth ---------- */
  async function hash(text) {
    if (window.crypto && window.crypto.subtle && window.isSecureContext) {
      const buf = await window.crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
      return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');
    }
    let h = 0;
    for (let i = 0; i < text.length; i += 1) h = (h * 31 + text.charCodeAt(i)) >>> 0;
    return `local-${h.toString(16)}`;
  }

  function currentSession() {
    return read('session', null);
  }

  function allUsers() {
    return SEED.users.concat(read('users', []));
  }

  function saveSession(user, token) {
    const session = { email: user.email, name: user.name, role: user.role, token };
    write('session', session);
    return session;
  }

  async function loginLocal(email, password) {
    const user = allUsers().find((u) => u.email.toLowerCase() === String(email).toLowerCase());
    if (!user) throw new Error('بيانات الدخول غير صحيحة');
    const ok = user.password ? user.password === password : user.passwordHash === (await hash(password));
    if (!ok) throw new Error('بيانات الدخول غير صحيحة');
    return saveSession(user, `local-${user.id || user._id}`);
  }

  async function login(email, password) {
    if (API_BASE) {
      try {
        const data = await request('/auth/login', {
          method: 'POST',
          body: JSON.stringify({ email, password })
        });
        const session = saveSession(data.user, `jwt.${data.token}`);
        return { token: session.token, user: data.user };
      } catch (err) {
        /* fall through to the seeded accounts */
      }
    }
    const session = await loginLocal(email, password);
    return { token: session.token, user: session };
  }

  async function register({ name, email, phone, password }) {
    if (API_BASE) {
      try {
        const data = await request('/auth/register', {
          method: 'POST',
          body: JSON.stringify({ name, email, phone, password })
        });
        saveSession(data.user, `jwt.${data.token}`);
        return data;
      } catch (err) {
        if (/مسجل|صحيحة|أحرف/.test(err.message)) throw err;
      }
    }
    if (String(password || '').length < 6) throw new Error('كلمة المرور لازم تكون ٦ أحرف على الأقل');
    if (allUsers().some((u) => u.email.toLowerCase() === String(email).toLowerCase())) {
      throw new Error('هذا البريد مسجل من قبل');
    }
    const users = read('users', []);
    users.push({
      id: `user-${Date.now()}`,
      name,
      email: String(email).toLowerCase(),
      phone: phone || '',
      passwordHash: await hash(password),
      role: 'customer'
    });
    write('users', users);
    return login(email, password);
  }

  function logout() {
    localStorage.removeItem(PREFIX + 'session');
  }

  /* ---------- catalog ---------- */
  function withOverrides(products) {
    const overrides = read('productOverrides', {});
    return products.map((p) => ({ ...p, ...(overrides[p.id] || {}) }));
  }

  async function getProducts({ category = 'all', sides = false } = {}) {
    if (API_BASE) {
      try {
        const qs = new URLSearchParams();
        if (category && category !== 'all') qs.set('category', category);
        if (sides) qs.set('sides', 'true');
        const rows = await request(`/products?${qs.toString()}`);
        if (Array.isArray(rows) && rows.length) return rows.map(asProduct);
      } catch (err) {
        /* seeded fallback below */
      }
    }
    let rows = withOverrides(SEED.products).filter((p) => p.available !== false);
    if (sides) rows = rows.filter((p) => p.showInSides);
    else if (category && category !== 'all') rows = rows.filter((p) => p.category === category);
    return rows.sort((a, b) => a.order - b.order);
  }

  async function getSite() {
    if (API_BASE) {
      try {
        const data = await request('/site');
        return {
          settings: { ...SEED.settings, ...data.settings },
          categories: (data.categories || []).map((c) => ({ ...c, id: c.slug || c.id })),
          branches: data.branches || [],
          reviews: (data.reviews || []).filter((r) => r.approved !== false)
        };
      } catch (err) {
        /* seeded fallback below */
      }
    }
    const reviewOverrides = read('reviewOverrides', {});
    return {
      settings: SEED.settings,
      categories: SEED.categories.slice().sort((a, b) => a.order - b.order),
      branches: SEED.branches,
      reviews: SEED.reviews
        .map((r) => ({ ...r, ...(reviewOverrides[r.id] || {}) }))
        .filter((r) => r.approved)
        .sort((a, b) => a.order - b.order)
    };
  }

  /* ---------- orders ---------- */
  function orderNumber() {
    const d = new Date();
    const stamp = `${String(d.getFullYear()).slice(2)}${String(d.getMonth() + 1).padStart(2, '0')}${String(
      d.getDate()
    ).padStart(2, '0')}`;
    return `SJ-${stamp}-${Math.floor(1000 + Math.random() * 9000)}`;
  }

  function buildLocalOrder({ customer, items, paymentMethod }) {
    const products = withOverrides(SEED.products);
    const lines = items
      .map((item) => {
        const product = products.find((p) => p.id === item.product);
        if (!product || product.available === false) return null;
        return {
          product: product.id,
          name: product.name,
          price: product.price,
          qty: Math.max(1, Math.min(20, Number(item.qty) || 1))
        };
      })
      .filter(Boolean);
    if (!lines.length) throw new Error('السلة فاضية');

    const subtotal = Number(lines.reduce((sum, l) => sum + l.price * l.qty, 0).toFixed(3));
    const deliveryFee = subtotal >= SEED.settings.freeDeliveryOver ? 0 : SEED.settings.deliveryFee;
    const total = Number((subtotal + deliveryFee).toFixed(3));
    const session = currentSession();
    return {
      id: `order-${Date.now()}`,
      orderNumber: orderNumber(),
      userEmail: session ? session.email : null,
      customer: {
        name: String(customer.name).slice(0, 80),
        phone: String(customer.phone).slice(0, 30),
        area: String(customer.area).slice(0, 80),
        address: String(customer.address).slice(0, 200),
        notes: customer.notes ? String(customer.notes).slice(0, 300) : ''
      },
      items: lines,
      subtotal,
      deliveryFee,
      total,
      paymentMethod: paymentMethod === 'card' ? 'card' : 'cash',
      status: 'new',
      createdAt: new Date().toISOString()
    };
  }

  async function createOrder(payload) {
    if (API_BASE) {
      try {
        const data = await request('/orders', { method: 'POST', body: JSON.stringify(payload) });
        if (data && data.order) {
          const local = buildLocalOrder(payload);
          const orders = read('orders', []);
          orders.unshift({ ...local, orderNumber: data.order.orderNumber, total: data.order.total });
          write('orders', orders);
          return { ok: true, order: { ...data.order, orderNumber: data.order.orderNumber } };
        }
      } catch (err) {
        /* seeded fallback below */
      }
    }
    const order = buildLocalOrder(payload);
    const orders = read('orders', []);
    orders.unshift(order);
    write('orders', orders);
    return { ok: true, order };
  }

  async function getMyOrders() {
    const session = currentSession();
    if (API_BASE) {
      try {
        const rows = await request('/orders/mine');
        if (Array.isArray(rows)) return rows.map(asId);
      } catch (err) {
        /* fall through */
      }
    }
    if (!session) return [];
    return read('orders', []).filter((o) => o.userEmail === session.email);
  }

  async function sendMessage({ name, phone, body, subject }) {
    if (API_BASE) {
      try {
        await request('/messages', { method: 'POST', body: JSON.stringify({ name, phone, body, subject }) });
      } catch (err) {
        /* still record it locally so the admin view shows it */
      }
    }
    const messages = read('messages', []);
    messages.unshift({
      id: `msg-${Date.now()}`,
      name,
      phone,
      subject: subject || 'رسالة من الموقع',
      body,
      read: false,
      createdAt: new Date().toISOString()
    });
    write('messages', messages);
    return { ok: true };
  }

  /* ---------- admin ---------- */
  function adminReviewsSync() {
    const overrides = read('reviewOverrides', {});
    return SEED.reviews.map((r) => ({ ...r, ...(overrides[r.id] || {}) }));
  }

  async function adminStats() {
    if (API_BASE) {
      try {
        return await request('/admin/stats');
      } catch (err) {
        /* fall through */
      }
    }
    const orders = read('orders', []);
    const messages = read('messages', []);
    return {
      orders: orders.length,
      newOrders: orders.filter((o) => o.status === 'new').length,
      revenue: Number(
        orders.filter((o) => o.status !== 'cancelled').reduce((s, o) => s + o.total, 0).toFixed(3)
      ),
      products: withOverrides(SEED.products).length,
      reviews: adminReviewsSync().length,
      unreadMessages: messages.filter((m) => !m.read).length,
      branches: SEED.branches.length
    };
  }

  async function adminOrders() {
    if (API_BASE) {
      try {
        const rows = await request('/admin/orders');
        if (Array.isArray(rows) && rows.length) return rows.map(asId);
      } catch (err) {
        /* fall through */
      }
    }
    return read('orders', []);
  }

  async function adminUpdateOrder(id, status) {
    if (API_BASE) {
      try {
        await request(`/admin/orders/${id}`, { method: 'PATCH', body: JSON.stringify({ status }) });
      } catch (err) {
        /* fall through */
      }
    }
    const orders = read('orders', []);
    const order = orders.find((o) => o.id === id || o.orderNumber === id);
    if (order) {
      order.status = status;
      write('orders', orders);
    }
    return order || { ok: true };
  }

  async function adminProducts() {
    if (API_BASE) {
      try {
        const rows = await request('/admin/products');
        if (Array.isArray(rows) && rows.length) {
          return rows.map((p) => ({ ...asProduct(p), category: (p.category && p.category.slug) || p.category }));
        }
      } catch (err) {
        /* fall through */
      }
    }
    return withOverrides(SEED.products).sort((a, b) => a.order - b.order);
  }

  async function adminUpdateProduct(id, patch) {
    if (API_BASE) {
      try {
        await request(`/admin/products/${id}`, { method: 'PATCH', body: JSON.stringify(patch) });
      } catch (err) {
        /* fall through */
      }
    }
    const overrides = read('productOverrides', {});
    overrides[id] = { ...(overrides[id] || {}), ...patch };
    write('productOverrides', overrides);
    return { ok: true };
  }

  async function adminReviews() {
    if (API_BASE) {
      try {
        const rows = await request('/admin/reviews');
        if (Array.isArray(rows) && rows.length) return rows.map(asId);
      } catch (err) {
        /* fall through */
      }
    }
    return adminReviewsSync();
  }

  async function adminUpdateReview(id, approved) {
    if (API_BASE) {
      try {
        await request(`/admin/reviews/${id}`, { method: 'PATCH', body: JSON.stringify({ approved }) });
      } catch (err) {
        /* fall through */
      }
    }
    const overrides = read('reviewOverrides', {});
    overrides[id] = { ...(overrides[id] || {}), approved };
    write('reviewOverrides', overrides);
    return { ok: true };
  }

  async function adminMessages() {
    if (API_BASE) {
      try {
        const rows = await request('/admin/messages');
        if (Array.isArray(rows) && rows.length) return rows.map(asId);
      } catch (err) {
        /* fall through */
      }
    }
    return read('messages', []);
  }

  async function adminUpdateMessage(id, isRead) {
    if (API_BASE) {
      try {
        await request(`/admin/messages/${id}`, { method: 'PATCH', body: JSON.stringify({ read: isRead }) });
      } catch (err) {
        /* fall through */
      }
    }
    const messages = read('messages', []);
    const message = messages.find((m) => m.id === id);
    if (message) message.read = isRead;
    write('messages', messages);
    return { ok: true };
  }

  function resetDemoData() {
    ['orders', 'messages', 'productOverrides', 'reviewOverrides', 'users'].forEach((k) =>
      localStorage.removeItem(PREFIX + k)
    );
    seedOnce();
  }

  seedOnce();

  window.SANDWEEJ_STORE = {
    mode: API_BASE ? 'api' : 'static',
    apiBase: API_BASE,
    settings: SEED.settings,
    getSite,
    getProducts,
    createOrder,
    getMyOrders,
    sendMessage,
    login,
    register,
    logout,
    currentSession,
    adminStats,
    adminOrders,
    adminUpdateOrder,
    adminProducts,
    adminUpdateProduct,
    adminReviews,
    adminUpdateReview,
    adminMessages,
    adminUpdateMessage,
    resetDemoData,
    formatMoney: (value) => Number(value).toFixed(3)
  };
})();
