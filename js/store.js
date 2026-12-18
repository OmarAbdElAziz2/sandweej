/* ============================================================
   SANDWEEJ — data layer
   The UI only talks to this module.

   window.API_BASE  = ''          -> seeded demo data + localStorage
   window.API_BASE  = 'https://…' -> ${API_BASE}/api/sandweej/…

   Every remote call falls back to the local store if it fails, so the
   demo link never goes blank because an API is asleep.
   ============================================================ */

(function () {
  const SEED = window.SANDWEEJ_SEED;
  const PREFIX = 'sandweej.v2.';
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
      /* storage blocked: keep the session in memory only */
    }
  };

  const clone = (value) => JSON.parse(JSON.stringify(value));

  const COLLECTIONS = {
    products: () => clone(SEED.products),
    categories: () => clone(SEED.categories),
    branches: () => clone(SEED.branches),
    reviews: () => clone(SEED.reviews),
    messages: () => clone(SEED.messages),
    orders: () => clone(SEED.orders)
  };

  function collection(name) {
    const stored = read(name, null);
    if (stored) return stored;
    const seeded = COLLECTIONS[name]();
    write(name, seeded);
    return seeded;
  }

  function save(name, rows) {
    write(name, rows);
    return rows;
  }

  function seedOnce() {
    Object.keys(COLLECTIONS).forEach((name) => collection(name));
    if (!read('settings', null)) write('settings', clone(SEED.settings));
    if (!read('users', null)) write('users', []);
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
      const res = await fetch(API_BASE + API_PREFIX + path, { ...options, headers, signal: controller.signal });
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
    if (!user) throw new Error('البريد أو كلمة المرور غير صحيحة');
    const ok = user.password ? user.password === password : user.passwordHash === (await hash(password));
    if (!ok) throw new Error('البريد أو كلمة المرور غير صحيحة');
    return saveSession(user, `local-${user.id || user._id}`);
  }

  async function login(email, password) {
    if (API_BASE) {
      try {
        const data = await request('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) });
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
    if (String(password || '').length < 6) throw new Error('كلمة المرور لازم تكون 6 أحرف على الأقل');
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
  async function getSettings() {
    return read('settings', clone(SEED.settings));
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
    let rows = collection('products').filter((p) => p.available !== false);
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
    return {
      settings: read('settings', clone(SEED.settings)),
      categories: collection('categories').filter((c) => c.active !== false).sort((a, b) => a.order - b.order),
      branches: collection('branches').filter((b) => b.active !== false),
      reviews: collection('reviews')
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
    const settings = read('settings', clone(SEED.settings));
    const products = collection('products');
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
    const deliveryFee = subtotal >= settings.freeDeliveryOver ? 0 : settings.deliveryFee;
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
          const orders = collection('orders');
          orders.unshift({ ...local, orderNumber: data.order.orderNumber, total: data.order.total });
          save('orders', orders);
          return { ok: true, order: { ...data.order } };
        }
      } catch (err) {
        /* seeded fallback below */
      }
    }
    const order = buildLocalOrder(payload);
    const orders = collection('orders');
    orders.unshift(order);
    save('orders', orders);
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
    return collection('orders').filter((o) => o.userEmail === session.email);
  }

  async function sendMessage({ name, phone, body, subject }) {
    if (API_BASE) {
      try {
        await request('/messages', { method: 'POST', body: JSON.stringify({ name, phone, body, subject }) });
      } catch (err) {
        /* still record it locally so the admin view shows it */
      }
    }
    const messages = collection('messages');
    messages.unshift({
      id: `msg-${Date.now()}`,
      name,
      phone,
      subject: subject || 'رسالة من الموقع',
      body,
      read: false,
      createdAt: new Date().toISOString()
    });
    save('messages', messages);
    return { ok: true };
  }

  /* ---------- admin: generic CRUD ---------- */
  const slugify = (text) =>
    String(text || '')
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9\u0600-\u06FF]+/g, '-')
      .replace(/^-+|-+$/g, '') || `item-${Date.now()}`;

  async function adminList(name) {
    if (API_BASE) {
      try {
        const rows = await request(`/admin/${name}`);
        if (Array.isArray(rows) && rows.length) {
          return rows.map((row) => {
            const mapped = name === 'products' ? { ...asProduct(row), category: (row.category && row.category.slug) || row.category } : asId(row);
            return mapped;
          });
        }
      } catch (err) {
        /* fall through */
      }
    }
    const rows = collection(name);
    return name === 'products' ? rows.slice().sort((a, b) => a.order - b.order) : rows;
  }

  async function adminCreate(name, data) {
    if (API_BASE) {
      try {
        return await request(`/admin/${name}`, { method: 'POST', body: JSON.stringify(data) });
      } catch (err) {
        /* fall through */
      }
    }
    const rows = collection(name);
    const row = { ...data, id: data.id || `${name.slice(0, 4)}-${Date.now()}` };
    if (name === 'products' && !row.order) row.order = rows.length + 1;
    if (name === 'categories' && !row.order) row.order = rows.length + 1;
    rows.push(row);
    save(name, rows);
    return row;
  }

  async function adminUpdate(name, id, patch) {
    if (API_BASE) {
      try {
        return await request(`/admin/${name}/${id}`, { method: 'PATCH', body: JSON.stringify(patch) });
      } catch (err) {
        /* fall through */
      }
    }
    const rows = collection(name);
    const row = rows.find((r) => r.id === id || r.slug === id || r._id === id);
    if (!row) throw new Error('العنصر غير موجود');
    Object.assign(row, patch);
    save(name, rows);
    return row;
  }

  async function adminDelete(name, id) {
    if (API_BASE) {
      try {
        return await request(`/admin/${name}/${id}`, { method: 'DELETE' });
      } catch (err) {
        /* fall through */
      }
    }
    const rows = collection(name).filter((r) => !(r.id === id || r.slug === id || r._id === id));
    save(name, rows);
    return { ok: true };
  }

  async function adminUpdateSettings(patch) {
    if (API_BASE) {
      try {
        return await request('/admin/settings', { method: 'PATCH', body: JSON.stringify(patch) });
      } catch (err) {
        /* fall through */
      }
    }
    const settings = { ...read('settings', clone(SEED.settings)), ...patch };
    write('settings', settings);
    return settings;
  }

  /* ---------- admin: views ---------- */
  async function adminStats() {
    if (API_BASE) {
      try {
        return await request('/admin/stats');
      } catch (err) {
        /* fall through */
      }
    }
    const orders = collection('orders');
    const messages = collection('messages');
    return {
      orders: orders.length,
      newOrders: orders.filter((o) => o.status === 'new').length,
      revenue: Number(orders.filter((o) => o.status !== 'cancelled').reduce((s, o) => s + o.total, 0).toFixed(3)),
      products: collection('products').length,
      reviews: collection('reviews').length,
      unreadMessages: messages.filter((m) => !m.read).length,
      branches: collection('branches').length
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
    return collection('orders');
  }

  async function adminUpdateOrder(id, status) {
    if (API_BASE) {
      try {
        await request(`/admin/orders/${id}`, { method: 'PATCH', body: JSON.stringify({ status }) });
      } catch (err) {
        /* fall through */
      }
    }
    const orders = collection('orders');
    const order = orders.find((o) => o.id === id || o._id === id || o.orderNumber === id);
    if (order) {
      order.status = status;
      save('orders', orders);
    }
    return order || { ok: true };
  }

  async function adminUpdateMessage(id, isRead) {
    if (API_BASE) {
      try {
        await request(`/admin/messages/${id}`, { method: 'PATCH', body: JSON.stringify({ read: isRead }) });
      } catch (err) {
        /* fall through */
      }
    }
    const messages = collection('messages');
    const message = messages.find((m) => m.id === id || m._id === id);
    if (message) message.read = isRead;
    save('messages', messages);
    return { ok: true };
  }

  function resetDemoData() {
    ['products', 'categories', 'branches', 'reviews', 'messages', 'orders', 'settings', 'users'].forEach((k) =>
      localStorage.removeItem(PREFIX + k)
    );
    seedOnce();
  }

  seedOnce();

  window.SANDWEEJ_STORE = {
    mode: API_BASE ? 'api' : 'static',
    apiBase: API_BASE,
    slugify,
    getSettings,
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
    adminList,
    adminCreate,
    adminUpdate,
    adminDelete,
    adminUpdateSettings,
    adminUpdateMessage,
    resetDemoData,
    formatMoney: (value) => Number(value).toFixed(3)
  };
})();
