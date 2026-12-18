/* ============================================================
   SANDWEEJ — admin dashboard
   Orders + full content management (products, categories,
   branches, reviews, messages, site settings).
   ============================================================ */

(function () {
  const store = window.SANDWEEJ_STORE;
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const money = (v) => `${Number(v).toFixed(3)}`;
  const cur = () => (store.settings && store.settings.currency) || 'د.ك';
  const esc = (s) =>
    String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const STATUS = { new: 'جديد', preparing: 'قيد التحضير', delivering: 'في الطريق', done: 'تم التسليم', cancelled: 'ملغي' };

  const IMAGES = [
    'img/sub.jpg', 'img/wrap.jpg', 'img/club.jpg', 'img/hero.jpg', 'img/grill.jpg', 'img/baguette.jpg',
    'img/crispy.jpg', 'img/two-subs.jpg', 'img/offer.jpg', 'img/platter.jpg', 'img/platter2.jpg',
    'img/fries.jpg', 'img/loaded.jpg', 'img/salad.jpg', 'img/soup.jpg',
    'img/lemonmint.jpg', 'img/mojito.jpg', 'img/lemonade.jpg', 'img/clubfries.jpg',
    'img/man1.jpg', 'img/man2.jpg', 'img/woman1.jpg'
  ];

  const FIELDS = {
    products: [
      { name: 'name', label: 'اسم الصنف', required: true },
      { name: 'description', label: 'الوصف', type: 'textarea' },
      { name: 'price', label: `السعر (${cur()})`, type: 'number', step: '0.025', min: '0', required: true },
      { name: 'category', label: 'القسم', type: 'select', optionsFrom: 'categories', required: true },
      { name: 'image', label: 'الصورة', type: 'select', options: IMAGES, required: true },
      { name: 'badge', label: 'شارة (اختياري)' },
      { name: 'rating', label: 'التقييم (1-5)', type: 'number', step: '0.1', min: '0', max: '5' },
      { name: 'ratingCount', label: 'عدد المقيّمين', type: 'number', min: '0' },
      { name: 'calories', label: 'السعرات', type: 'number', min: '0' },
      { name: 'available', label: 'متوفر على الموقع', type: 'checkbox' },
      { name: 'showInSides', label: 'يظهر في «كمّل على كذا؟»', type: 'checkbox' }
    ],
    categories: [
      { name: 'name', label: 'اسم القسم', required: true },
      { name: 'tagline', label: 'وصف قصير' },
      { name: 'order', label: 'الترتيب', type: 'number', min: '0' },
      { name: 'active', label: 'ظاهر على الموقع', type: 'checkbox' }
    ],
    branches: [
      { name: 'name', label: 'اسم الفرع', required: true },
      { name: 'area', label: 'المنطقة', required: true },
      { name: 'address', label: 'العنوان', required: true },
      { name: 'phone', label: 'الجوال', required: true, pattern: '^[+0-9\\s-]{8,20}$', hint: 'أرقام ومسافات فقط' },
      { name: 'hours', label: 'ساعات العمل', required: true },
      { name: 'deliveryMinutes', label: 'زمن التوصيل (دقيقة)', type: 'number', min: '5' },
      { name: 'mapsUrl', label: 'رابط الخريطة' },
      { name: 'active', label: 'ظاهر على الموقع', type: 'checkbox' }
    ],
    reviews: [
      { name: 'name', label: 'اسم الزبون', required: true },
      { name: 'area', label: 'المنطقة' },
      { name: 'rating', label: 'التقييم (1-5)', type: 'number', min: '1', max: '5', required: true },
      { name: 'text', label: 'نص التقييم', type: 'textarea', required: true },
      { name: 'avatar', label: 'الصورة', type: 'select', options: ['img/man1.jpg', 'img/man2.jpg', 'img/woman1.jpg'] },
      { name: 'approved', label: 'منشور على الموقع', type: 'checkbox' }
    ]
  };

  const TITLES = { products: 'صنف', categories: 'قسم', branches: 'فرع', reviews: 'تقييم' };

  let toastTimer = null;
  function toast(text) {
    const el = $('#toast');
    el.textContent = text;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      el.hidden = true;
    }, 2400);
  }

  function fmtDate(iso) {
    try {
      return new Intl.DateTimeFormat('ar-KW', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }).format(new Date(iso));
    } catch (err) {
      return iso;
    }
  }

  const isAdmin = () => {
    const session = store.currentSession();
    return session && session.role === 'admin';
  };

  function showLoggedOut() {
    $('#loginView').hidden = false;
    $('#dashView').hidden = true;
    $('#logoutBtn').hidden = true;
  }

  async function showDashboard() {
    $('#loginView').hidden = true;
    $('#dashView').hidden = false;
    $('#logoutBtn').hidden = false;
    store.settings = await store.getSettings();
    await Promise.all([renderStats(), renderOrders(), renderTable('products'), renderTable('categories'), renderTable('branches'), renderTable('reviews'), renderMessages(), fillSettings()]);
  }

  async function renderStats() {
    const s = await store.adminStats();
    const cards = [
      { label: 'إجمالي الطلبات', value: s.orders },
      { label: 'طلبات جديدة', value: s.newOrders, accent: true },
      { label: 'إجمالي المبيعات', value: `${money(s.revenue)} ${cur()}` },
      { label: 'رسائل غير مقروءة', value: s.unreadMessages }
    ];
    $('#stats').innerHTML = cards
      .map((c) => `<div class="stat ${c.accent ? 'accent' : ''}"><b>${esc(String(c.value))}</b><span>${esc(c.label)}</span></div>`)
      .join('');
  }

  async function renderOrders() {
    const filter = $('#orderFilter').value;
    let orders = await store.adminOrders();
    if (filter !== 'all') orders = orders.filter((o) => o.status === filter);
    const table = $('#ordersTable');
    if (!orders.length) {
      table.innerHTML = '<tbody><tr><td class="empty">ما في طلبات في هذه الحالة.</td></tr></tbody>';
      return;
    }
    table.innerHTML = `
      <thead><tr><th>رقم الطلب</th><th>العميل</th><th>المنطقة</th><th>الأصناف</th><th>الإجمالي</th><th>الدفع</th><th>الحالة</th><th>الوقت</th></tr></thead>
      <tbody>${orders
        .map(
          (o) => `
        <tr>
          <td><b>${esc(o.orderNumber)}</b></td>
          <td>${esc(o.customer.name)}<br /><span class="muted ltr">${esc(o.customer.phone)}</span></td>
          <td>${esc(o.customer.area)}<br /><span class="muted">${esc(o.customer.address)}</span></td>
          <td>${o.items.map((i) => `${esc(i.name)} ×${i.qty}`).join('<br />')}</td>
          <td><b>${money(o.total)} ${cur()}</b></td>
          <td>${o.paymentMethod === 'card' ? 'بطاقة' : 'كاش'}</td>
          <td>
            <select class="status-select" data-order="${esc(o.id)}">
              ${Object.keys(STATUS).map((s) => `<option value="${s}" ${s === o.status ? 'selected' : ''}>${STATUS[s]}</option>`).join('')}
            </select>
          </td>
          <td class="muted">${esc(fmtDate(o.createdAt))}</td>
        </tr>`
        )
        .join('')}</tbody>`;
    $$('[data-order]', table).forEach((select) =>
      select.addEventListener('change', async () => {
        await store.adminUpdateOrder(select.dataset.order, select.value);
        toast('تحدّثت حالة الطلب');
        await renderStats();
      })
    );
  }

  function categoryName(id) {
    const cat = (window.__cats || []).find((c) => c.id === id || c.slug === id);
    return cat ? cat.name : id;
  }

  async function renderTable(entity) {
    const rows = await store.adminList(entity);
    if (entity === 'products') window.__cats = await store.adminList('categories');
    const table = $(`#${entity}Table`);

    if (entity === 'products') {
      table.innerHTML = `
        <thead><tr><th>الصنف</th><th>القسم</th><th>السعر</th><th>متوفر</th><th>إجراءات</th></tr></thead>
        <tbody>${rows
          .map(
            (p) => `<tr>
            <td><div class="item-name"><img class="thumb" src="${esc(p.image)}" alt="" /><span>${esc(p.name)}</span></div></td>
            <td class="muted">${esc(categoryName(p.category))}</td>
            <td><b>${money(p.price)} ${cur()}</b></td>
            <td>${p.available === false ? '<span class="pill off">متوقف</span>' : '<span class="pill on">متوفر</span>'}</td>
            <td class="row-actions">
              <button class="mini" type="button" data-edit="${esc(p.id)}">تعديل</button>
              <button class="mini danger" type="button" data-del="${esc(p.id)}">حذف</button>
            </td>
          </tr>`
          )
          .join('')}</tbody>`;
    }

    if (entity === 'categories') {
      table.innerHTML = `
        <thead><tr><th>القسم</th><th>الوصف</th><th>الترتيب</th><th>الحالة</th><th>إجراءات</th></tr></thead>
        <tbody>${rows
          .map(
            (c) => `<tr>
            <td><b>${esc(c.name)}</b></td>
            <td class="muted">${esc(c.tagline || '')}</td>
            <td class="muted">${esc(String(c.order || ''))}</td>
            <td>${c.active === false ? '<span class="pill off">مخفي</span>' : '<span class="pill on">ظاهر</span>'}</td>
            <td class="row-actions">
              <button class="mini" type="button" data-edit="${esc(c.id)}">تعديل</button>
              <button class="mini danger" type="button" data-del="${esc(c.id)}">حذف</button>
            </td>
          </tr>`
          )
          .join('')}</tbody>`;
    }

    if (entity === 'branches') {
      table.innerHTML = `
        <thead><tr><th>الفرع</th><th>العنوان</th><th>الجوال</th><th>ساعات العمل</th><th>إجراءات</th></tr></thead>
        <tbody>${rows
          .map(
            (b) => `<tr>
            <td><b>${esc(b.name)}</b><br /><span class="muted">${esc(b.area)}</span></td>
            <td class="muted">${esc(b.address)}</td>
            <td class="muted ltr">${esc(b.phone)}</td>
            <td class="muted">${esc(b.hours)}</td>
            <td class="row-actions">
              <button class="mini" type="button" data-edit="${esc(b.id)}">تعديل</button>
              <button class="mini danger" type="button" data-del="${esc(b.id)}">حذف</button>
            </td>
          </tr>`
          )
          .join('')}</tbody>`;
    }

    if (entity === 'reviews') {
      table.innerHTML = `
        <thead><tr><th>الاسم</th><th>المنطقة</th><th>التقييم</th><th>النص</th><th>الحالة</th><th>إجراءات</th></tr></thead>
        <tbody>${rows
          .map(
            (r) => `<tr>
            <td><b>${esc(r.name)}</b></td>
            <td class="muted">${esc(r.area || '')}</td>
            <td>${'★'.repeat(Number(r.rating) || 0)}</td>
            <td>${esc(r.text)}</td>
            <td>${r.approved ? '<span class="pill on">منشور</span>' : '<span class="pill off">بانتظار الموافقة</span>'}</td>
            <td class="row-actions">
              <button class="mini" type="button" data-edit="${esc(r.id)}">تعديل</button>
              <button class="mini danger" type="button" data-del="${esc(r.id)}">حذف</button>
            </td>
          </tr>`
          )
          .join('')}</tbody>`;
    }

    $$('[data-edit]', table).forEach((btn) =>
      btn.addEventListener('click', async () => {
        const rows = await store.adminList(entity);
        const row = rows.find((r) => r.id === btn.dataset.edit);
        openEditor(entity, row);
      })
    );
    $$('[data-del]', table).forEach((btn) =>
      btn.addEventListener('click', () => askDelete(entity, btn.dataset.del))
    );
  }

  async function renderMessages() {
    const messages = await store.adminList('messages');
    const table = $('#messagesTable');
    if (!messages.length) {
      table.innerHTML = '<tbody><tr><td class="empty">ما في رسائل.</td></tr></tbody>';
      return;
    }
    table.innerHTML = `
      <thead><tr><th>المرسل</th><th>الجوال</th><th>الموضوع</th><th>الرسالة</th><th>مقروءة</th><th>الوقت</th></tr></thead>
      <tbody>${messages
        .map(
          (m) => `<tr>
          <td><b>${esc(m.name)}</b></td>
          <td class="muted ltr">${esc(m.phone)}</td>
          <td>${esc(m.subject)}</td>
          <td>${esc(m.body)}</td>
          <td><label class="toggle"><input type="checkbox" data-message="${esc(m.id)}" ${m.read ? 'checked' : ''} /> مقروءة</label></td>
          <td class="muted">${esc(fmtDate(m.createdAt))}</td>
        </tr>`
        )
        .join('')}</tbody>`;
    $$('[data-message]', table).forEach((box) =>
      box.addEventListener('change', async () => {
        await store.adminUpdateMessage(box.dataset.message, box.checked);
        await renderStats();
        toast('تحدّثت الرسالة');
      })
    );
  }

  /* ---------- editor ---------- */
  let editing = { entity: null, row: null };

  function fieldMarkup(field, value) {
    const id = `f-${field.name}`;
    const req = field.required ? 'required' : '';
    if (field.type === 'textarea') {
      return `<label for="${id}">${esc(field.label)}<textarea id="${id}" name="${field.name}" rows="3" ${req}>${esc(value || '')}</textarea></label>`;
    }
    if (field.type === 'select') {
      const options = field.optionsFrom
        ? (window.__cats || []).map((c) => ({ value: c.id, label: c.name }))
        : field.options.map((o) => ({ value: o, label: o.replace('img/', '').replace('.jpg', '') }));
      return `<label for="${id}">${esc(field.label)}<select id="${id}" name="${field.name}" ${req}>
        ${options.map((o) => `<option value="${esc(o.value)}" ${o.value === value ? 'selected' : ''}>${esc(o.label)}</option>`).join('')}
      </select></label>`;
    }
    if (field.type === 'checkbox') {
      return `<label class="check" for="${id}"><input type="checkbox" id="${id}" name="${field.name}" ${value !== false ? 'checked' : ''} /> ${esc(field.label)}</label>`;
    }
    return `<label for="${id}">${esc(field.label)}<input id="${id}" name="${field.name}" type="${field.type || 'text'}"
      ${field.step ? `step="${field.step}"` : ''} ${field.min ? `min="${field.min}"` : ''} ${field.max ? `max="${field.max}"` : ''}
      ${req} value="${esc(value == null ? '' : value)}" /></label>`;
  }

  async function openEditor(entity, row) {
    editing = { entity, row: row || null };
    if (!window.__cats) window.__cats = await store.adminList('categories');
    const fields = FIELDS[entity];
    const title = row ? `تعديل ${TITLES[entity]}` : `${TITLES[entity]} جديد`;
    $('#editorTitle').textContent = title;
    $('#editorForm').innerHTML = `
      ${fields.map((f) => fieldMarkup(f, row ? row[f.name] : defaultFor(f))).join('')}
      <p class="form-msg" id="editorMsg" hidden></p>
      <div class="form-actions">
        <button class="btn btn-quiet" type="button" data-close="editorModal">إلغاء</button>
        <button class="btn" type="submit">${row ? 'حفظ التعديل' : 'إضافة'}</button>
      </div>`;
    $$('[data-close]', $('#editorForm')).forEach((b) => b.addEventListener('click', () => closeModal('editorModal')));
    $('#editorForm').onsubmit = submitEditor;
    openModal('editorModal');
  }

  function defaultFor(field) {
    if (field.type === 'checkbox') return true;
    if (field.type === 'number') return field.name === 'rating' ? 5 : '';
    return '';
  }

  async function submitEditor(event) {
    event.preventDefault();
    const form = event.target;
    const msg = $('#editorMsg');
    msg.hidden = true;
    const data = {};
    for (const field of FIELDS[editing.entity]) {
      const el = form.elements[field.name];
      if (!el) continue;
      if (field.type === 'checkbox') data[field.name] = el.checked;
      else if (field.type === 'number') {
        const n = Number(el.value);
        if (el.value === '' && !field.required) continue;
        if (!Number.isFinite(n)) return showError(msg, `${field.label}: أدخل رقماً صحيحاً`);
        if (field.min !== undefined && n < Number(field.min)) return showError(msg, `${field.label}: أصغر قيمة ${field.min}`);
        if (field.max !== undefined && n > Number(field.max)) return showError(msg, `${field.label}: أكبر قيمة ${field.max}`);
        data[field.name] = n;
      } else {
        const value = String(el.value).trim();
        if (field.required && !value) return showError(msg, `${field.label} مطلوب`);
        if (field.pattern && value && !new RegExp(field.pattern).test(value)) return showError(msg, `${field.label}: ${field.hint}`);
        data[field.name] = value;
      }
    }

    try {
      if (editing.row) {
        await store.adminUpdate(editing.entity, editing.row.id, data);
        toast('تم حفظ التعديل');
      } else {
        if (editing.entity === 'products') data.id = store.slugify(data.name);
        if (editing.entity === 'categories') data.id = store.slugify(data.name);
        await store.adminCreate(editing.entity, data);
        toast('تمت الإضافة');
      }
      closeModal('editorModal');
      await renderTable(editing.entity);
      await renderStats();
    } catch (err) {
      showError(msg, err.message || 'ما قدرنا نحفظ');
    }
  }

  function showError(el, text) {
    el.textContent = text;
    el.hidden = false;
    return false;
  }

  /* ---------- delete ---------- */
  let pendingDelete = null;
  function askDelete(entity, id) {
    pendingDelete = { entity, id };
    const names = { products: 'الصنف', categories: 'القسم', branches: 'الفرع', reviews: 'التقييم' };
    $('#confirmText').textContent = `سيُحذف ${names[entity]} نهائياً من الموقع. ما يمكن التراجع بعد الحذف.`;
    openModal('confirmModal');
  }

  async function doDelete() {
    if (!pendingDelete) return;
    const { entity, id } = pendingDelete;
    pendingDelete = null;
    await store.adminDelete(entity, id);
    closeModal('confirmModal');
    toast('تم الحذف');
    await renderTable(entity);
    await renderStats();
  }

  /* ---------- settings ---------- */
  async function fillSettings() {
    const s = await store.getSettings();
    const form = $('#settingsForm');
    const values = {
      brand: s.brand,
      brandSub: s.brandSub,
      phone: s.phone,
      whatsapp: s.whatsapp,
      email: s.email,
      instagram: s.instagram,
      openHours: s.openHours,
      deliveryFee: s.deliveryFee,
      freeDeliveryOver: s.freeDeliveryOver,
      promoTitle: s.promo && s.promo.title,
      promoSubtitle: s.promo && s.promo.subtitle,
      promoBadge: s.promo && s.promo.badge
    };
    Object.keys(values).forEach((k) => {
      if (form.elements[k]) form.elements[k].value = values[k] == null ? '' : values[k];
    });
  }

  /* ---------- modals / tabs ---------- */
  function openModal(id) {
    $(`#${id}`).hidden = false;
    document.body.style.overflow = 'hidden';
  }
  function closeModal(id) {
    $(`#${id}`).hidden = true;
    if ($$('.modal').every((m) => m.hidden)) document.body.style.overflow = '';
  }

  function switchTab(name) {
    $$('.tab').forEach((tab) => tab.setAttribute('aria-selected', String(tab.dataset.tab === name)));
    ['orders', 'products', 'categories', 'branches', 'reviews', 'messages', 'settings'].forEach((key) => {
      $(`#panel-${key}`).hidden = key !== name;
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    if (isAdmin()) showDashboard();
    else showLoggedOut();

    $('#loginForm').addEventListener('submit', async (event) => {
      event.preventDefault();
      const data = new FormData(event.target);
      const errorBox = $('#loginError');
      errorBox.hidden = true;
      try {
        const result = await store.login(data.get('email'), data.get('password'));
        if (!result.user || result.user.role !== 'admin') {
          store.logout();
          throw new Error('هذا الحساب ليس حساب إدارة');
        }
        event.target.reset();
        await showDashboard();
      } catch (err) {
        errorBox.textContent = err.message;
        errorBox.hidden = false;
      }
    });

    $('#logoutBtn').addEventListener('click', () => {
      store.logout();
      showLoggedOut();
    });

    $('#orderFilter').addEventListener('change', renderOrders);
    $$('.tab').forEach((tab) => tab.addEventListener('click', () => switchTab(tab.dataset.tab)));
    $$('[data-new]').forEach((btn) =>
      btn.addEventListener('click', () => openEditor(btn.dataset.new, null))
    );
    $$('[data-close]').forEach((btn) => btn.addEventListener('click', () => closeModal(btn.dataset.close)));
    $$('.modal').forEach((modal) =>
      modal.addEventListener('click', (event) => {
        if (event.target === modal) closeModal(modal.id);
      })
    );
    $('#confirmDelete').addEventListener('click', doDelete);

    $('#settingsForm').addEventListener('submit', async (event) => {
      event.preventDefault();
      const form = event.target;
      const msg = $('#settingsMsg');
      msg.hidden = true;
      const data = new FormData(form);
      const patch = {
        brand: String(data.get('brand')).trim(),
        brandSub: String(data.get('brandSub')).trim(),
        phone: String(data.get('phone')).trim(),
        whatsapp: String(data.get('whatsapp')).trim(),
        email: String(data.get('email')).trim(),
        instagram: String(data.get('instagram')).trim(),
        openHours: String(data.get('openHours')).trim(),
        deliveryFee: Number(data.get('deliveryFee')),
        freeDeliveryOver: Number(data.get('freeDeliveryOver'))
      };
      if (!patch.brand) return showError(msg, 'اسم العلامة مطلوب');
      if (!Number.isFinite(patch.deliveryFee) || patch.deliveryFee < 0) return showError(msg, 'سعر التوصيل غير صحيح');
      const current = await store.getSettings();
      patch.promo = {
        ...current.promo,
        title: String(data.get('promoTitle')).trim(),
        subtitle: String(data.get('promoSubtitle')).trim(),
        badge: String(data.get('promoBadge')).trim()
      };
      await store.adminUpdateSettings(patch);
      store.settings = await store.getSettings();
      msg.textContent = 'تم حفظ الإعدادات، وحدّثنا الموقع.';
      msg.hidden = false;
      msg.classList.add('ok');
      toast('تم حفظ الإعدادات');
    });
  });
})();
