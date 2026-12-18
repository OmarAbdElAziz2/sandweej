require('dotenv').config();
const mongoose = require('mongoose');
const { connect } = require('./db');
const SEED = require('../public/js/seed-data');
const User = require('./models/User');
const Category = require('./models/Category');
const Product = require('./models/Product');
const Branch = require('./models/Branch');
const Review = require('./models/Review');
const Order = require('./models/Order');
const Message = require('./models/Message');

/**
 * Loads the canonical dataset (public/js/seed-data.js) into MongoDB.
 * Same data the static demo ships with, so both modes look identical.
 */
async function run({ quiet = false } = {}) {
  const log = (...args) => {
    if (!quiet) console.log(...args);
  };

  await Promise.all([
    User.deleteMany({}),
    Category.deleteMany({}),
    Product.deleteMany({}),
    Branch.deleteMany({}),
    Review.deleteMany({}),
    Order.deleteMany({}),
    Message.deleteMany({})
  ]);

  const users = [];
  for (const seedUser of SEED.users) {
    const user = new User({
      name: seedUser.name,
      email: seedUser.email,
      phone: seedUser.phone,
      role: seedUser.role
    });
    await user.setPassword(seedUser.password);
    await user.save();
    users.push(user);
  }

  const categories = await Category.insertMany(
    SEED.categories.map((c) => ({
      name: c.name,
      slug: c.id,
      tagline: c.tagline,
      order: c.order,
      active: true
    }))
  );
  const categoryBySlug = new Map(categories.map((c) => [c.slug, c._id]));

  const products = await Product.insertMany(
    SEED.products.map((p) => ({
      name: p.name,
      slug: p.id,
      description: p.description,
      price: p.price,
      oldPrice: p.oldPrice || null,
      image: p.image,
      category: categoryBySlug.get(p.category),
      rating: p.rating,
      ratingCount: p.ratingCount,
      badge: p.badge || '',
      calories: p.calories || null,
      available: p.available !== false,
      featured: Boolean(p.featured),
      showInSides: Boolean(p.showInSides),
      order: p.order
    }))
  );
  const productBySlug = new Map(products.map((p) => [p.slug, p]));

  await Branch.insertMany(
    SEED.branches.map((b, index) => ({
      name: b.name,
      area: b.area,
      address: b.address,
      phone: b.phone,
      hours: b.hours,
      deliveryMinutes: b.deliveryMinutes,
      mapsUrl: b.mapsUrl,
      order: index + 1,
      active: true
    }))
  );

  await Review.insertMany(
    SEED.reviews.map((r) => ({
      name: r.name,
      area: r.area,
      avatar: r.avatar,
      rating: r.rating,
      text: r.text,
      approved: r.approved !== false,
      order: r.order
    }))
  );

  const customerByEmail = new Map(users.map((u) => [u.email, u]));
  const orders = SEED.orders.map((o) => ({
    orderNumber: o.orderNumber,
    user: o.userEmail && customerByEmail.get(o.userEmail) ? customerByEmail.get(o.userEmail)._id : null,
    customer: o.customer,
    items: o.items.map((i) => ({
      product: productBySlug.get(i.product) ? productBySlug.get(i.product)._id : null,
      name: i.name,
      price: i.price,
      qty: i.qty
    })),
    subtotal: o.subtotal,
    deliveryFee: o.deliveryFee,
    total: o.total,
    paymentMethod: o.paymentMethod,
    status: o.status,
    createdAt: new Date(o.createdAt)
  }));
  if (orders.length) await Order.insertMany(orders);

  if (SEED.messages.length) {
    await Message.insertMany(
      SEED.messages.map((m) => ({
        name: m.name,
        phone: m.phone,
        subject: m.subject,
        body: m.body,
        read: Boolean(m.read),
        createdAt: new Date(m.createdAt)
      }))
    );
  }

  const summary = {
    users: users.length,
    categories: categories.length,
    products: products.length,
    branches: SEED.branches.length,
    reviews: SEED.reviews.length,
    orders: orders.length,
    messages: SEED.messages.length
  };
  log('[seed] loaded', summary);
  return summary;
}

module.exports = { run };

if (require.main === module) {
  (async () => {
    await connect();
    await run();
    await mongoose.disconnect();
    console.log('[seed] done');
  })().catch((err) => {
    console.error('[seed] failed', err);
    process.exit(1);
  });
}
