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

router.get('/products', async (req, res, next) => {
  try {
    const products = await Product.find()
      .populate('category', 'name slug')
      .sort({ order: 1 })
      .lean();
    res.json(products);
  } catch (err) {
    next(err);
  }
});

router.patch('/products/:id', async (req, res, next) => {
  try {
    const patch = {};
    if (typeof req.body.available === 'boolean') patch.available = req.body.available;
    if (req.body.price !== undefined) {
      const price = Number(req.body.price);
      if (!Number.isFinite(price) || price < 0) return res.status(400).json({ error: 'سعر غير صحيح' });
      patch.price = Number(price.toFixed(3));
    }
    const query = mongoose.Types.ObjectId.isValid(req.params.id)
      ? { _id: req.params.id }
      : { slug: req.params.id };
    const product = await Product.findOneAndUpdate(query, patch, { new: true }).lean();
    if (!product) return res.status(404).json({ error: 'الصنف غير موجود' });
    res.json(product);
  } catch (err) {
    next(err);
  }
});

router.get('/reviews', async (req, res, next) => {
  try {
    const reviews = await Review.find().sort({ createdAt: -1 }).lean();
    res.json(reviews);
  } catch (err) {
    next(err);
  }
});

router.patch('/reviews/:id', async (req, res, next) => {
  try {
    const review = await Review.findByIdAndUpdate(
      req.params.id,
      { approved: Boolean(req.body.approved) },
      { new: true }
    ).lean();
    if (!review) return res.status(404).json({ error: 'التقييم غير موجود' });
    res.json(review);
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
