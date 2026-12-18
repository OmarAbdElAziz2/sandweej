const express = require('express');
const mongoose = require('mongoose');
const Product = require('../models/Product');
const Order = require('../models/Order');
const { SETTINGS } = require('./public');

const router = express.Router();

function orderNumber() {
  const d = new Date();
  const stamp = `${String(d.getFullYear()).slice(2)}${String(d.getMonth() + 1).padStart(2, '0')}${String(
    d.getDate()
  ).padStart(2, '0')}`;
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `SJ-${stamp}-${rand}`;
}

router.post('/', async (req, res, next) => {
  try {
    const { customer, items, paymentMethod } = req.body || {};
    if (!customer || !customer.name || !customer.phone || !customer.address || !customer.area) {
      return res.status(400).json({ error: 'بيانات التوصيل ناقصة' });
    }
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: 'السلة فاضية' });
    }

    const ids = items.map((i) => String(i.product || '')).filter(Boolean);
    const objectIds = ids.filter((id) => mongoose.Types.ObjectId.isValid(id));
    const products = await Product.find({
      $or: [{ _id: { $in: objectIds } }, { slug: { $in: ids } }]
    }).lean();
    const byId = new Map();
    products.forEach((p) => {
      byId.set(String(p._id), p);
      byId.set(p.slug, p);
    });

    const lines = [];
    for (const raw of items) {
      const product = byId.get(String(raw.product));
      if (!product || !product.available) continue;
      const qty = Math.max(1, Math.min(20, Number(raw.qty) || 1));
      lines.push({ product: product._id, name: product.name, price: product.price, qty });
    }
    if (lines.length === 0) return res.status(400).json({ error: 'الأصناف غير متوفرة' });

    const subtotal = Number(lines.reduce((sum, l) => sum + l.price * l.qty, 0).toFixed(3));
    const deliveryFee = subtotal >= 10 ? 0 : SETTINGS.deliveryFee;
    const total = Number((subtotal + deliveryFee).toFixed(3));

    const order = await Order.create({
      orderNumber: orderNumber(),
      user: req.user ? req.user._id : null,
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
      status: 'new'
    });

    res.status(201).json({ ok: true, order: { orderNumber: order.orderNumber, total, id: order._id } });
  } catch (err) {
    next(err);
  }
});

router.get('/mine', async (req, res, next) => {
  try {
    if (!req.user) return res.status(401).json({ error: 'مطلوب تسجيل الدخول' });
    const orders = await Order.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(20).lean();
    res.json(orders);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
