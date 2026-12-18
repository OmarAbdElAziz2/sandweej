/* ============================================================
   SANDWEEJ — admin dashboard behaviour
   ============================================================ */

(function () {
  const store = window.SANDWEEJ_STORE;
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const money = (v) => `${Number(v).toFixed(3)}`;
  const cur = () => store.settings.currency;
  const esc = (s) =>
    String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const STATUS = {
    new: 'جديد',
    preparing: 'قيد التحضير',
    delivering: 'في الطريق',
    done: 'تم التسليم',
    cancelled: 'ملغي'
  };

  let toastTimer = null;
  function toast(text) {
    const el = $('#toast');
    el.textContent = text;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      el.hidden = true;
    }, 2200);
  }

  function fmtDate(iso) {
    try {
      return new Intl.DateTimeFormat('ar-KW', {
        day: '2-digit',
        month: '2-digit',
        hour: '2-digit',
        minute: '2-digit'
      }).format(new Date(iso));
    } catch (err) {
      return iso;
    }
  }

  function isAdmin() {
    const session = store.currentSession();
    return session && session.role === 'admin';
  }

  function showLoggedOut() {
    $('#loginView').hidden = false;
    $('#dashView').hidden = true;
    $('#logoutBtn').hidden = true;
  }

  async function showDashboard() {
    $('#loginView').hidden = true;
    $('#dashView').hidden = false;
    $('#logoutBtn').hidden = false;
    await renderStats();
    await renderOrders();
    await renderProducts();
    await renderReviews();
    await renderMessages();
  }

  async function renderStats() {
    const stats = await store.adminStats();
    const cards = [
      { label: 'إجمالي الطلبات', value: stats.orders },
      { label: 'طلبات جديدة', value: stats.newOrders, accent: true },
      { label: 'إجمالي المبيعات', value: `${money(stats.revenue)} ${cur()}` },
      { label: 'رسائل غير مقروءة', value: stats.unreadMessages }
    ];
    $('#stats').innerHTML = cards
      .map(
        (c) => `<div class="stat ${c.accent ? 'accent' : ''}"><b>${esc(String(c.value))}</b><span>${esc(
          c.label
        )}</span></div>`
      )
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
      <thead>
        <tr>
          <th>رقم الطلب</th><th>العميل</th><th>المنطقة</th><th>الأصناف</th>
          <th>الإجمالي</th><th>الدفع</th><th>الحالة</th><th>الوقت</th>
        </tr>
      </thead>
      <tbody>
        ${orders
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
                ${Object.keys(STATUS)
                  .map((s) => `<option value="${s}" ${s === o.status ? 'selected' : ''}>${STATUS[s]}</option>`)
                  .join('')}
              </select>
            </td>
            <td class="muted">${esc(fmtDate(o.createdAt))}</td>
          </tr>`
          )
          .join('')}
      </tbody>`;
    $$('[data-order]', table).forEach((select) =>
      select.addEventListener('change', async () => {
        await store.adminUpdateOrder(select.dataset.order, select.value);
        toast('تحدّثت حالة الطلب');
        await renderStats();
      })
    );
  }

  async function renderProducts() {
    const products = await store.adminProducts();
    const table = $('#productsTable');
    table.innerHTML = `
      <thead>
        <tr><th>الصنف</th><th>القسم</th><th>السعر</th><th>التقييم</th><th>متوفر</th></tr>
      </thead>
      <tbody>
        ${products
          .map(
            (p) => `
          <tr>
            <td><div class="item-name"><img class="thumb" src="${esc(p.image)}" alt="" /><span>${esc(
              p.name
            )}</span></div></td>
            <td class="muted">${esc(p.category)}</td>
            <td><input class="price-input" type="number" step="0.025" min="0" value="${p.price}" data-price="${esc(
              p.id
            )}" /></td>
            <td class="muted">${p.rating.toFixed(1)} (${p.ratingCount})</td>
            <td><label class="toggle"><input type="checkbox" data-available="${esc(p.id)}" ${
              p.available !== false ? 'checked' : ''
            } /> متوفر</label></td>
          </tr>`
          )
          .join('')}
      </tbody>`;
    $$('[data-price]', table).forEach((input) =>
      input.addEventListener('change', async () => {
        await store.adminUpdateProduct(input.dataset.price, { price: Number(input.value) });
        toast('تحدّث السعر');
      })
    );
    $$('[data-available]', table).forEach((box) =>
      box.addEventListener('change', async () => {
        await store.adminUpdateProduct(box.dataset.available, { available: box.checked });
        toast(box.checked ? 'الصنف متوفر الآن' : 'الصنف متوقف');
      })
    );
  }

  async function renderReviews() {
    const reviews = await store.adminReviews();
    const table = $('#reviewsTable');
    table.innerHTML = `
      <thead><tr><th>الاسم</th><th>المنطقة</th><th>التقييم</th><th>النص</th><th>ظاهر</th></tr></thead>
      <tbody>
        ${reviews
          .map(
            (r) => `
          <tr>
            <td><b>${esc(r.name)}</b></td>
            <td class="muted">${esc(r.area || '')}</td>
            <td>${'★'.repeat(r.rating)}</td>
            <td>${esc(r.text)}</td>
            <td><label class="toggle"><input type="checkbox" data-review="${esc(r.id)}" ${
              r.approved ? 'checked' : ''
            } /> موافق</label></td>
          </tr>`
          )
          .join('')}
      </tbody>`;
    $$('[data-review]', table).forEach((box) =>
      box.addEventListener('change', async () => {
        await store.adminUpdateReview(box.dataset.review, box.checked);
        toast('تحدّث التقييم');
      })
    );
  }

  async function renderMessages() {
    const messages = await store.adminMessages();
    const table = $('#messagesTable');
    if (!messages.length) {
      table.innerHTML = '<tbody><tr><td class="empty">ما في رسائل.</td></tr></tbody>';
      return;
    }
    table.innerHTML = `
      <thead><tr><th>المرسل</th><th>الجوال</th><th>الموضوع</th><th>الرسالة</th><th>مقروءة</th><th>الوقت</th></tr></thead>
      <tbody>
        ${messages
          .map(
            (m) => `
          <tr>
            <td><b>${esc(m.name)}</b></td>
            <td class="muted ltr">${esc(m.phone)}</td>
            <td>${esc(m.subject)}</td>
            <td>${esc(m.body)}</td>
            <td><label class="toggle"><input type="checkbox" data-message="${esc(m.id)}" ${
              m.read ? 'checked' : ''
            } /> مقروءة</label></td>
            <td class="muted">${esc(fmtDate(m.createdAt))}</td>
          </tr>`
          )
          .join('')}
      </tbody>`;
    $$('[data-message]', table).forEach((box) =>
      box.addEventListener('change', async () => {
        await store.adminUpdateMessage(box.dataset.message, box.checked);
        await renderStats();
        toast('تحدّثت الرسالة');
      })
    );
  }

  function switchTab(name) {
    $$('.tab').forEach((tab) => tab.setAttribute('aria-selected', String(tab.dataset.tab === name)));
    ['orders', 'products', 'reviews', 'messages'].forEach((key) => {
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
          throw new Error('هذا الحساب ليس حساب مشرف');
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
  });
})();
