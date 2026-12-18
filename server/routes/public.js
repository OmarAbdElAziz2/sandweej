const express = require('express');
const Category = require('../models/Category');
const Product = require('../models/Product');
const Branch = require('../models/Branch');
const Review = require('../models/Review');
const Message = require('../models/Message');

const router = express.Router();

const SETTINGS = {
  brand: 'SANDWEEJ',
  brandAr: 'سندويج',
  tagline: 'سندويتش و نص',
  currency: 'د.ك',
  deliveryFee: 0.5,
  minOrder: 2.0,
  phone: '+965 2200 4477',
  whatsapp: '+965 9001 2233',
  email: 'hello@sandweej.com',
  instagram: '@sandweej.kw',
  openHours: 'يومياً ١١:٠٠ ص - ١:٠٠ ص',
  promo: {
    badge: '5.900',
    title: '٣ سندويتش',
    subtitle: '+ بطاطا + مشروب',
    label: 'عرض الصفقة',
    cta: 'اطلب العرض',
    image: '/img/two-subs.jpg',
    note: 'العرض متوفر يومياً حتى منتصف الليل'
  }
};

router.get('/health', (req, res) => {
  res.json({ ok: true, service: 'sandweej-api', time: new Date().toISOString() });
});

router.get('/categories', async (req, res, next) => {
  try {
    const categories = await Category.find({ active: true }).sort({ order: 1, name: 1 }).lean();
    res.json(categories);
  } catch (err) {
    next(err);
  }
});

router.get('/products', async (req, res, next) => {
  try {
    const filter = { available: true };
    if (req.query.category && req.query.category !== 'all') {
      const cat = await Category.findOne({ slug: String(req.query.category) }).lean();
      if (!cat) return res.json([]);
      filter.category = cat._id;
    }
    if (req.query.featured === 'true') filter.featured = true;
    if (req.query.sides === 'true') filter.showInSides = true;
    const products = await Product.find(filter)
      .populate('category', 'name slug')
      .sort({ order: 1, createdAt: 1 })
      .lean();
    res.json(products);
  } catch (err) {
    next(err);
  }
});

router.get('/branches', async (req, res, next) => {
  try {
    const branches = await Branch.find({ active: true }).sort({ order: 1 }).lean();
    res.json(branches);
  } catch (err) {
    next(err);
  }
});

router.get('/reviews', async (req, res, next) => {
  try {
    const reviews = await Review.find({ approved: true }).sort({ order: 1 }).lean();
    res.json(reviews);
  } catch (err) {
    next(err);
  }
});

router.get('/site', async (req, res, next) => {
  try {
    const [categories, branches, reviews] = await Promise.all([
      Category.find({ active: true }).sort({ order: 1 }).lean(),
      Branch.find({ active: true }).sort({ order: 1 }).lean(),
      Review.find({ approved: true }).sort({ order: 1 }).lean()
    ]);
    const stats = await Product.aggregate([
      { $match: { available: true } },
      { $group: { _id: null, count: { $sum: 1 }, rating: { $avg: '$rating' } } }
    ]);
    res.json({
      settings: SETTINGS,
      categories,
      branches,
      reviews,
      stats: {
        products: stats[0] ? stats[0].count : 0,
        avgRating: stats[0] ? Number(stats[0].rating.toFixed(2)) : 0
      }
    });
  } catch (err) {
    next(err);
  }
});

router.post('/messages', async (req, res, next) => {
  try {
    const { name, phone, subject, body } = req.body || {};
    if (!name || !phone || !body) {
      return res.status(400).json({ error: 'الاسم والجوال والرسالة مطلوبة' });
    }
    const message = await Message.create({
      name: String(name).slice(0, 80),
      phone: String(phone).slice(0, 30),
      subject: subject ? String(subject).slice(0, 120) : 'رسالة من الموقع',
      body: String(body).slice(0, 1200)
    });
    res.status(201).json({ ok: true, id: message._id });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
module.exports.SETTINGS = SETTINGS;
