/* ============================================================
   SANDWEEJ — site behaviour
   ============================================================ */

(function () {
  const store = window.SANDWEEJ_STORE;
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  const state = {
    settings: store.settings,
    categories: [],
    reviews: [],
    branches: [],
    cart: loadCart(),
    activeCategory: 'sandwiches',
    session: store.currentSession()
  };

  let authMode = 'login';

  const money = (v) => `${Number(v).toFixed(3)}`;
  const cur = () => state.settings.currency;
  const esc = (s) =>
    String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /* ---------------- cart ---------------- */
  function loadCart() {
    try {
      return JSON.parse(localStorage.getItem('sandweej.cart') || '[]');
    } catch (err) {
      return [];
    }
  }
  function saveCart() {
    localStorage.setItem('sandweej.cart', JSON.stringify(state.cart));
    renderCart();
  }
  function cartCount() {
    return state.cart.reduce((sum, line) => sum + line.qty, 0);
  }

  function addToCart(id) {
    const line = state.cart.find((l) => l.product === id);
    if (line) line.qty += 1;
    else state.cart.push({ product: id, qty: 1 });
    saveCart();
    const product = state.products ? state.products.find((p) => p.id === id) : null;
    toast(product ? `أضفنا ${product.name} للسلة` : 'أضفنا الصنف للسلة');
  }

  /* ---------------- rendering ---------------- */
  function renderMarquee() {
    const track = $('#marquee');
    const items = state.settings.marquee;
    const chunk = items
      .map((t, i) => `<span class="${i % 2 === 0 ? 'mark' : ''}">${esc(t)}<i>✦</i></span>`)
      .join('');
    track.innerHTML = chunk + chunk;
  }

  function renderChips() {
    const chips = $('#chips');
    const items = [{ id: 'all', name: 'الكل' }].concat(state.categories);
    chips.innerHTML = items
      .map(
        (c) =>
          `<button class="chip" role="tab" type="button" data-cat="${esc(c.id)}" aria-selected="${
            c.id === state.activeCategory ? 'true' : 'false'
          }">${esc(c.name)}</button>`
      )
      .join('');
    $$('.chip', chips).forEach((btn) => {
      btn.addEventListener('click', () => {
        state.activeCategory = btn.dataset.cat;
        renderChips();
        renderProducts();
      });
    });
  }

  async function renderProducts() {
    const grid = $('#productGrid');
    const rows = await store.getProducts({ category: state.activeCategory });
    state.products = await store.getProducts({ category: 'all' });
    $('#gridEmpty').hidden = rows.length > 0;
    grid.innerHTML = rows
      .map(
        (p) => `
      <article class="card">
        <div class="card-img">
          <img src="${esc(p.image)}" alt="${esc(p.name)}" loading="lazy" />
          ${p.badge ? `<span class="card-badge">${esc(p.badge)}</span>` : ''}
        </div>
        <div class="card-body">
          <h3 class="card-name">${esc(p.name)}</h3>
          <p class="card-desc">${esc(p.description)}</p>
          <div class="card-rating">
            <span class="stars">${'★'.repeat(Math.round(p.rating))}</span>
            <b>${p.rating.toFixed(1)}</b>
            <span>(${p.ratingCount})</span>
          </div>
        </div>
        <div class="card-foot">
          <div class="price">
            <span class="dot"></span>${money(p.price)}<span class="cur">${cur()}</span>
            ${p.oldPrice ? `<span class="old">${money(p.oldPrice)}</span>` : ''}
          </div>
          <button class="add" type="button" data-add="${esc(p.id)}" aria-label="أضف ${esc(p.name)}">+</button>
        </div>
      </article>`
      )
      .join('');
    $$('[data-add]', grid).forEach((btn) =>
      btn.addEventListener('click', () => addToCart(btn.dataset.add))
    );
  }

  async function renderSides() {
    const row = $('#sidesRow');
    const rows = await store.getProducts({ sides: true });
    row.innerHTML = rows
      .map(
        (p) => `
      <button class="round" type="button" data-add="${esc(p.id)}" aria-label="أضف ${esc(p.name)}">
        <span class="round-img"><img src="${esc(p.image)}" alt="${esc(p.name)}" /></span>
        <span class="round-name">${esc(p.name)}</span>
        <span class="round-price">${money(p.price)}<span class="cur">${cur()}</span></span>
      </button>`
      )
      .join('');
    $$('[data-add]', row).forEach((btn) => btn.addEventListener('click', () => addToCart(btn.dataset.add)));
  }

  function renderReviews() {
    const row = $('#reviewsRow');
    row.innerHTML = state.reviews
      .map(
        (r) => `
      <article class="rev">
        <div class="rev-top">
          ${r.avatar ? `<span class="rev-avatar"><img src="${esc(r.avatar)}" alt="${esc(r.name)}" /></span>` : ''}
          <div>
            <div class="rev-name">${esc(r.name)}</div>
            <div class="rev-area">${esc(r.area || '')}</div>
          </div>
        </div>
        <div class="rev-stars">${'★'.repeat(r.rating)}</div>
        <p class="rev-text">${esc(r.text)}</p>
      </article>`
      )
      .join('');
  }

  function renderFooter() {
    $('#footBranches').innerHTML = state.branches
      .map(
        (b) =>
          `<li><b>${esc(b.name)}</b><span>${esc(b.address)}</span><span> · <span class="ltr">${esc(
            b.phone
          )}</span></span></li>`
      )
      .join('');
    $('#footHours').innerHTML = state.branches
      .map((b) => `<li><b>${esc(b.area)}</b><bdi>${esc(b.hours)}</bdi></li>`)
      .join('');
    const phone = $('#footPhone');
    phone.textContent = state.settings.phone;
    phone.href = `tel:${state.settings.phone.replace(/\s/g, '')}`;
    const ig = $('#footInstagram');
    ig.textContent = state.settings.instagram;
    ig.href = state.settings.instagramUrl || '#';
    const wa = $('#footWhatsapp');
    wa.textContent = state.settings.whatsapp;
    wa.classList.add('ltr');
    wa.href = `https://wa.me/${state.settings.whatsapp.replace(/[^0-9]/g, '')}`;
    const mail = $('#footEmail');
    mail.href = `mailto:${state.settings.email}`;
    $('#areaSelect').innerHTML = state.branches
      .map((b) => `<option value="${esc(b.area)}">${esc(b.area)}</option>`)
      .join('');
  }

  function renderPromo() {
    const promo = state.settings.promo;
    $('#promoBadge').textContent = promo.badge;
    $('#promoLabel').textContent = promo.label;
    $('#promoTitle').textContent = promo.title;
    $('#promoSub').textContent = promo.subtitle;
    $('#promoNote').textContent = promo.note;
    $('#offerCta').textContent = promo.cta;
    $('#offerCta').addEventListener('click', () => {
      addToCart(promo.productSlug);
      openCart();
    });
  }

  /* ---------------- cart ui ---------------- */
  function renderCart() {
    $('#cartCount').textContent = cartCount();
    const box = $('#cartItems');
    const rows = state.products || [];
    if (!state.cart.length) {
      box.innerHTML = '<p class="cart-empty">سلتك فاضية. اختار سندويتش وابدأ.</p>';
    } else {
      box.innerHTML = state.cart
        .map((line) => {
          const p = rows.find((x) => x.id === line.product);
          if (!p) return '';
          return `
        <div class="cart-item">
          <img src="${esc(p.image)}" alt="${esc(p.name)}" />
          <div>
            <h4>${esc(p.name)}</h4>
            <p>${money(p.price)} ${cur()}</p>
          </div>
          <div class="qty">
            <button type="button" data-dec="${esc(p.id)}" aria-label="تقليل">−</button>
            <span>${line.qty}</span>
            <button type="button" data-inc="${esc(p.id)}" aria-label="زيادة">+</button>
          </div>
        </div>`;
        })
        .join('');
      $$('[data-inc]', box).forEach((b) =>
        b.addEventListener('click', () => {
          const line = state.cart.find((l) => l.product === b.dataset.inc);
          if (line) line.qty += 1;
          saveCart();
        })
      );
      $$('[data-dec]', box).forEach((b) =>
        b.addEventListener('click', () => {
          const idx = state.cart.findIndex((l) => l.product === b.dataset.dec);
          if (idx < 0) return;
          state.cart[idx].qty -= 1;
          if (state.cart[idx].qty <= 0) state.cart.splice(idx, 1);
          saveCart();
        })
      );
    }

    const subtotal = state.cart.reduce((sum, line) => {
      const p = rows.find((x) => x.id === line.product);
      return sum + (p ? p.price * line.qty : 0);
    }, 0);
    const delivery = subtotal === 0 || subtotal >= state.settings.freeDeliveryOver ? 0 : state.settings.deliveryFee;
    const total = subtotal + delivery;
    $('#cartSubtotal').textContent = `${money(subtotal)} ${cur()}`;
    $('#cartDelivery').textContent = delivery === 0 ? 'مجاني' : `${money(delivery)} ${cur()}`;
    $('#cartTotal').textContent = `${money(total)} ${cur()}`;
    $('#checkoutTotal').textContent = `${money(total)} ${cur()}`;
    $('#checkoutBtn').disabled = state.cart.length === 0;
    $('#checkoutBtn').style.opacity = state.cart.length === 0 ? '0.5' : '1';
  }

  function openCart() {
    $('#cartDrawer').classList.add('open');
    $('#cartDrawer').setAttribute('aria-hidden', 'false');
    $('#scrim').hidden = false;
    document.body.style.overflow = 'hidden';
  }
  function closeCart() {
    $('#cartDrawer').classList.remove('open');
    $('#cartDrawer').setAttribute('aria-hidden', 'true');
    $('#scrim').hidden = true;
    document.body.style.overflow = '';
  }

  /* ---------------- modals ---------------- */
  function openModal(id) {
    $(`#${id}`).hidden = false;
    document.body.style.overflow = 'hidden';
  }
  function closeModal(id) {
    $(`#${id}`).hidden = true;
    if ($$('.modal').every((m) => m.hidden)) document.body.style.overflow = '';
  }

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

  /* ---------------- auth ---------------- */
  function renderAuth() {
    const session = state.session;
    const signedIn = Boolean(session);
    $('#authSignedIn').hidden = !signedIn;
    $('#authForm').hidden = signedIn;
    $('#authTitle').textContent = signedIn ? 'حسابي' : 'تسجيل الدخول';
    if (signedIn) {
      $('#authName').textContent = session.name;
    } else {
      $('#myOrders').innerHTML = '';
    }
  }

  async function loadMyOrders() {
    const box = $('#myOrders');
    const orders = await store.getMyOrders();
    if (!orders.length) {
      box.innerHTML = '<p class="cart-empty" style="padding:10px 0">ما عندك طلبات بعد.</p>';
      return;
    }
    box.innerHTML = orders
      .map(
        (o) => `<div class="my-order"><span><b>${esc(o.orderNumber)}</b> · ${statusLabel(o.status)}</span><span>${money(
          o.total
        )} ${cur()}</span></div>`
      )
      .join('');
  }

  function statusLabel(status) {
    return (
      {
        new: 'جديد',
        preparing: 'قيد التحضير',
        delivering: 'في الطريق',
        done: 'تم التسليم',
        cancelled: 'ملغي'
      }[status] || status
    );
  }

  /* ---------------- checkout ---------------- */
  async function submitCheckout(event) {
    event.preventDefault();
    const form = event.target;
    const errorBox = $('#checkoutError');
    errorBox.hidden = true;
    const data = new FormData(form);
    const btn = form.querySelector('button[type="submit"]');
    btn.disabled = true;
    try {
      const result = await store.createOrder({
        customer: {
          name: data.get('name'),
          phone: data.get('phone'),
          area: data.get('area'),
          address: data.get('address'),
          notes: data.get('notes')
        },
        items: state.cart,
        paymentMethod: data.get('paymentMethod')
      });
      state.cart = [];
      saveCart();
      form.reset();
      closeModal('checkoutModal');
      closeCart();
      $('#doneNumber').textContent = result.order.orderNumber;
      openModal('doneModal');
    } catch (err) {
      errorBox.textContent = err.message || 'ما قدرنا نرسل الطلب، جرب مرة ثانية';
      errorBox.hidden = false;
    } finally {
      btn.disabled = false;
    }
  }

  /* ---------------- boot ---------------- */
  async function boot() {
    const site = await store.getSite();
    state.settings = site.settings;
    state.categories = site.categories;
    state.reviews = site.reviews;
    state.branches = site.branches;

    renderMarquee();
    renderChips();
    await renderProducts();
    await renderSides();
    renderReviews();
    renderFooter();
    renderPromo();
    renderCart();
    renderAuth();

    const all = state.products || [];
    $('#factProducts').textContent = all.length;
    const avg = all.reduce((s, p) => s + p.rating, 0) / (all.length || 1);
    $('#factRating').textContent = avg.toFixed(1);
    $('#factBranches').textContent = state.branches.length;

    // events
    $('#cartBtn').addEventListener('click', openCart);
    $('#cartClose').addEventListener('click', closeCart);
    $('#scrim').addEventListener('click', closeCart);
    $('#userBtn').addEventListener('click', () => {
      renderAuth();
      openModal('authModal');
    });
    $('#checkoutBtn').addEventListener('click', () => {
      if (!state.cart.length) return;
      openModal('checkoutModal');
    });
    $('#checkoutForm').addEventListener('submit', submitCheckout);
    $('#footerOrder').addEventListener('click', () => {
      $('#menu').scrollIntoView({ behavior: 'smooth' });
    });
    $('#messageBtn').addEventListener('click', () => openModal('messageModal'));
    $('#messageForm').addEventListener('submit', async (event) => {
      event.preventDefault();
      const data = new FormData(event.target);
      const errorBox = $('#messageError');
      try {
        await store.sendMessage({
          name: data.get('name'),
          phone: data.get('phone'),
          body: data.get('body')
        });
        event.target.reset();
        closeModal('messageModal');
        toast('وصلت رسالتك، بنرد عليك قريب');
      } catch (err) {
        errorBox.textContent = err.message || 'ما قدرنا نرسل الرسالة';
        errorBox.hidden = false;
      }
    });

    $('#authForm').addEventListener('submit', async (event) => {
      event.preventDefault();
      const data = new FormData(event.target);
      const errorBox = $('#authError');
      errorBox.hidden = true;
      const submit = $('#authSubmit');
      submit.disabled = true;
      try {
        const result =
          authMode === 'register'
            ? await store.register({
                name: data.get('name') || 'عميل جديد',
                email: data.get('email'),
                phone: data.get('phone'),
                password: data.get('password')
              })
            : await store.login(data.get('email'), data.get('password'));
        state.session = store.currentSession();
        renderAuth();
        toast(`أهلاً ${(result.user && result.user.name) || 'بعودتك'}`);
      } catch (err) {
        errorBox.textContent = err.message;
        errorBox.hidden = false;
      } finally {
        submit.disabled = false;
      }
    });
    $('#logoutBtn').addEventListener('click', () => {
      store.logout();
      state.session = null;
      renderAuth();
      toast('سجلنا خروجك');
    });
    $('#myOrdersBtn').addEventListener('click', loadMyOrders);

    $('#authSwitch').addEventListener('click', () => {
      authMode = authMode === 'login' ? 'register' : 'login';
      const registering = authMode === 'register';
      $('#authSubmit').textContent = registering ? 'إنشاء حساب' : 'دخول';
      $('#authSwitchText').textContent = registering ? 'عندك حساب؟' : 'ما عندك حساب؟';
      $('#authSwitch').textContent = registering ? 'دخول' : 'سجّل الآن';
      $$('.reg-only').forEach((field) => {
        field.hidden = !registering;
        const input = field.querySelector('input');
        if (input) input.required = registering && input.name === 'name';
      });
    });

    $$('[data-close]').forEach((btn) =>
      btn.addEventListener('click', () => closeModal(btn.dataset.close))
    );
    $$('.modal').forEach((modal) =>
      modal.addEventListener('click', (event) => {
        if (event.target === modal) closeModal(modal.id);
      })
    );
    document.addEventListener('keydown', (event) => {
      if (event.key !== 'Escape') return;
      closeCart();
      $$('.modal').forEach((m) => {
        if (!m.hidden) closeModal(m.id);
      });
    });

    // header shadow on scroll
    const topbar = $('#top');
    window.addEventListener('scroll', () => {
      topbar.style.boxShadow = window.scrollY > 12 ? '0 8px 24px rgba(42,16,22,.12)' : 'none';
    });
  }

  document.addEventListener('DOMContentLoaded', boot);
})();
