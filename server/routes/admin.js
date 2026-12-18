const express = require('express');
const mongoose = require('mongoose');
const Order = require('../models/Order');
const Product = require('../models/Product');
const Review = require('../models/Review');
const Message = require('../models/Message');
const Branch = require('../models/Branch');
const Category = require('../models/Category');

const router = express.Router();

router.get('/stats', async (req, res, next) => {
  try {
    const [orders, products, reviews, messages, branches, revenue] = await Promise.all([
      Order.countDocuments(),
      Product.countDocuments(),
      Review.countDocuments(),
      Message.countDocuments({ read: false }),
      Branch.countDocuments({ active: true }),
      Order.aggregate([
        { $match: { status: { $ne: 'cancelled' } } },
        { $group: { _id: null, total: { $sum: '$total' } } }
      ])
    ]);
    const newOrders = await Order.countDocuments({ status: 'new' });
    res.json({
      orders,
      newOrders,
      products,
      reviews,
      unreadMessages: messages,
      branches,
      revenue: revenue[0] ? Number(revenue[0].total.toFixed(3)) : 0
    });
  } catch (err) {
    next(err);
  }
});

router.get('/orders', async (req, res, next) => {
  try {
    const filter = {};
    if (req.query.status && req.query.status !== 'all') filter.status = req.query.status;
    const orders = await Order.find(filter).sort({ createdAt: -1 }).limit(100).lean();
    res.json(orders);
  } catch (err) {
    next(err);
  }
});

router.patch('/orders/:id', async (req, res, next) => {
  try {
    const allowed = ['new', 'preparing', 'delivering', 'done', 'cancelled'];
    const { status } = req.body || {};
    if (!allowed.includes(status)) return res.status(400).json({ error: 'حالة غير معروفة' });
    const order = await Order.findByIdAndUpdate(req.params.id, { status }, { new: true }).lean();
    if (!order) return res.status(404).json({ error: 'الطلب غير موجود' });
    res.json(order);
  } catch (err) {
    next(err);
  }
});

router.get('/messages', async (req, res, next) => {
  try {
    const messages = await Message.find().sort({ createdAt: -1 }).limit(100).lean();
    res.json(messages);
  } catch (err) {
    next(err);
  }
});

router.patch('/messages/:id', async (req, res, next) => {
  try {
    const message = await Message.findByIdAndUpdate(
      req.params.id,
      { read: Boolean(req.body.read) },
      { new: true }
    ).lean();
    if (!message) return res.status(404).json({ error: 'الرسالة غير موجودة' });
    res.json(message);
  } catch (err) {
    next(err);
  }
});

router.get('/branches', async (req, res, next) => {
  try {
    res.json(await Branch.find().sort({ order: 1 }).lean());
  } catch (err) {
    next(err);
  }
});

router.get('/categories', async (req, res, next) => {
  try {
    res.json(await Category.find().sort({ order: 1 }).lean());
  } catch (err) {
    next(err);
  }
});

module.exports = router;
