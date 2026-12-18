/* Content management routes: products, categories, branches, reviews, settings.
   Mounted by server/router.js under /admin (admin JWT required). */

const express = require('express');
const mongoose = require('mongoose');
const Product = require('../models/Product');
const Category = require('../models/Category');
const Branch = require('../models/Branch');
const Review = require('../models/Review');
const Setting = require('../models/Setting');

const router = express.Router();

const slugify = (text) =>
  String(text || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\u0600-\u06FF]+/g, '-')
    .replace(/^-+|-+$/g, '') || `item-${Date.now()}`;

const isObjectId = (id) => mongoose.Types.ObjectId.isValid(id);

/* ---------------- products ---------------- */
router.get('/products', async (req, res, next) => {
  try {
    res.json(await Product.find().populate('category', 'name slug').sort({ order: 1 }).lean());
  } catch (err) {
    next(err);
  }
});

router.post('/products', async (req, res, next) => {
  try {
    const body = req.body || {};
    if (!body.name || body.price === undefined) {
      return res.status(400).json({ error: 'اسم الصنف والسعر مطلوبان' });
    }
    const slug = body.id ? slugify(body.id) : slugify(body.name);
    const exists = await Product.findOne({ slug });
    if (exists) return res.status(409).json({ error: 'يوجد صنف بنفس الاسم' });
    const category = await Category.findOne({ slug: body.category });
    if (!category) return res.status(400).json({ error: 'القسم غير موجود' });
    const product = await Product.create({
      name: body.name,
      slug,
      description: body.description || '',
      price: Number(body.price),
      image: body.image || 'img/sub.jpg',
      category: category._id,
      rating: Number(body.rating) || 4.7,
      ratingCount: Number(body.ratingCount) || 0,
      badge: body.badge || '',
      calories: body.calories ? Number(body.calories) : null,
      available: body.available !== false,
      showInSides: Boolean(body.showInSides),
      order: Number(body.order) || 0
    });
    res.status(201).json(product);
  } catch (err) {
    next(err);
  }
});

router.patch('/products/:id', async (req, res, next) => {
  try {
    const patch = { ...req.body };
    delete patch._id;
    if (patch.price !== undefined) patch.price = Number(patch.price);
    if (patch.category) {
      const category = await Category.findOne({ slug: patch.category });
      if (category) patch.category = category._id;
    }
    if (patch.name && !patch.slug) patch.slug = slugify(patch.name);
    const query = isObjectId(req.params.id) ? { _id: req.params.id } : { slug: req.params.id };
    const product = await Product.findOneAndUpdate(query, patch, { new: true }).lean();
    if (!product) return res.status(404).json({ error: 'الصنف غير موجود' });
    res.json(product);
  } catch (err) {
    next(err);
  }
});

router.delete('/products/:id', async (req, res, next) => {
  try {
    const query = isObjectId(req.params.id) ? { _id: req.params.id } : { slug: req.params.id };
    const removed = await Product.findOneAndDelete(query).lean();
    if (!removed) return res.status(404).json({ error: 'الصنف غير موجود' });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

/* ---------------- categories ---------------- */
router.get('/categories', async (req, res, next) => {
  try {
    res.json(await Category.find().sort({ order: 1 }).lean());
  } catch (err) {
    next(err);
  }
});

router.post('/categories', async (req, res, next) => {
  try {
    const body = req.body || {};
    if (!body.name) return res.status(400).json({ error: 'اسم القسم مطلوب' });
    const slug = slugify(body.id || body.name);
    if (await Category.findOne({ slug })) return res.status(409).json({ error: 'يوجد قسم بنفس الاسم' });
    const category = await Category.create({
      name: body.name,
      slug,
      tagline: body.tagline || '',
      order: Number(body.order) || 0,
      active: body.active !== false
    });
    res.status(201).json(category);
  } catch (err) {
    next(err);
  }
});

router.patch('/categories/:id', async (req, res, next) => {
  try {
    const query = isObjectId(req.params.id) ? { _id: req.params.id } : { slug: req.params.id };
    const patch = { ...req.body };
    delete patch._id;
    const category = await Category.findOneAndUpdate(query, patch, { new: true }).lean();
    if (!category) return res.status(404).json({ error: 'القسم غير موجود' });
    res.json(category);
  } catch (err) {
    next(err);
  }
});

router.delete('/categories/:id', async (req, res, next) => {
  try {
    const query = isObjectId(req.params.id) ? { _id: req.params.id } : { slug: req.params.id };
    const category = await Category.findOne(query).lean();
    if (!category) return res.status(404).json({ error: 'القسم غير موجود' });
    const used = await Product.countDocuments({ category: category._id });
    if (used > 0) return res.status(409).json({ error: 'لا يمكن حذف قسم فيه أصناف' });
    await Category.deleteOne({ _id: category._id });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

/* ---------------- branches ---------------- */
router.get('/branches', async (req, res, next) => {
  try {
    res.json(await Branch.find().sort({ order: 1 }).lean());
  } catch (err) {
    next(err);
  }
});

router.post('/branches', async (req, res, next) => {
  try {
    const body = req.body || {};
    if (!body.name || !body.area || !body.address || !body.phone) {
      return res.status(400).json({ error: 'اسم الفرع والمنطقة والعنوان والجوال مطلوبة' });
    }
    const branch = await Branch.create({
      name: body.name,
      area: body.area,
      address: body.address,
      phone: body.phone,
      hours: body.hours || 'يومياً من 11:00 ص إلى 1:00 ص',
      deliveryMinutes: Number(body.deliveryMinutes) || 25,
      mapsUrl: body.mapsUrl || '',
      order: Number(body.order) || 0,
      active: body.active !== false
    });
    res.status(201).json(branch);
  } catch (err) {
    next(err);
  }
});

router.patch('/branches/:id', async (req, res, next) => {
  try {
    const patch = { ...req.body };
    delete patch._id;
    const query = isObjectId(req.params.id) ? { _id: req.params.id } : { _id: req.params.id };
    const branch = await Branch.findOneAndUpdate(query, patch, { new: true }).lean();
    if (!branch) return res.status(404).json({ error: 'الفرع غير موجود' });
    res.json(branch);
  } catch (err) {
    next(err);
  }
});

router.delete('/branches/:id', async (req, res, next) => {
  try {
    const removed = await Branch.findByIdAndDelete(req.params.id).lean();
    if (!removed) return res.status(404).json({ error: 'الفرع غير موجود' });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

/* ---------------- reviews ---------------- */
router.get('/reviews', async (req, res, next) => {
  try {
    res.json(await Review.find().sort({ createdAt: -1 }).lean());
  } catch (err) {
    next(err);
  }
});

router.post('/reviews', async (req, res, next) => {
  try {
    const body = req.body || {};
    if (!body.name || !body.text) return res.status(400).json({ error: 'الاسم والنص مطلوبان' });
    const review = await Review.create({
      name: body.name,
      area: body.area || '',
      rating: Math.min(5, Math.max(1, Number(body.rating) || 5)),
      text: body.text,
      avatar: body.avatar || '',
      approved: body.approved !== false,
      order: Number(body.order) || 0
    });
    res.status(201).json(review);
  } catch (err) {
    next(err);
  }
});

router.patch('/reviews/:id', async (req, res, next) => {
  try {
    const patch = { ...req.body };
    delete patch._id;
    const review = await Review.findByIdAndUpdate(req.params.id, patch, { new: true }).lean();
    if (!review) return res.status(404).json({ error: 'التقييم غير موجود' });
    res.json(review);
  } catch (err) {
    next(err);
  }
});

router.delete('/reviews/:id', async (req, res, next) => {
  try {
    const removed = await Review.findByIdAndDelete(req.params.id).lean();
    if (!removed) return res.status(404).json({ error: 'التقييم غير موجود' });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

/* ---------------- settings ---------------- */
router.get('/settings', async (req, res, next) => {
  try {
    const doc = await Setting.findOne({ key: 'site' }).lean();
    res.json((doc && doc.value) || {});
  } catch (err) {
    next(err);
  }
});

router.patch('/settings', async (req, res, next) => {
  try {
    const current = await Setting.findOne({ key: 'site' }).lean();
    const value = { ...((current && current.value) || {}), ...(req.body || {}) };
    const doc = await Setting.findOneAndUpdate({ key: 'site' }, { value }, { new: true, upsert: true }).lean();
    res.json(doc.value);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
