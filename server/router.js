/* ============================================================
   SANDWEEJ — API router
   Self-contained Express router. The shared service mounts this at
   /api/<slug>; it never listens and has no top-level side effects.
   Local standalone use: see server/index.js
   ============================================================ */

const express = require('express');
const mongoose = require('mongoose');
const { attachUser, requireAdmin } = require('./middleware/auth');

const router = express.Router();

/* ---------- database (lazy, reuses an existing connection) ---------- */
let connecting = null;
async function ensureDb(req, res, next) {
  if (mongoose.connection.readyState === 1) return next();
  try {
    if (!connecting) {
      const uri = process.env.MONGODB_URI;
      if (!uri) return res.status(503).json({ error: 'قاعدة البيانات غير مهيأة' });
      connecting = mongoose.connect(uri, {
        dbName: process.env.DB_NAME || 'sandweej',
        serverSelectionTimeoutMS: 15000
      });
    }
    await connecting;
    next();
  } catch (err) {
    connecting = null;
    next(err);
  }
}

/* ---------- cors ---------- */
function corsHeaders(req, res, next) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PATCH, OPTIONS');
  res.setHeader('Cache-Control', 'no-store');
  if (req.method === 'OPTIONS') return res.status(204).end();
  next();
}

router.use(corsHeaders);
router.use(ensureDb);
router.use(express.json({ limit: '200kb' }));
router.use(attachUser);

/* ---------- routes ---------- */
router.use('/', require('./routes/public'));
router.use('/auth', require('./routes/auth'));
router.use('/orders', require('./routes/orders'));
router.use('/admin', requireAdmin, require('./routes/content'));
router.use('/admin', requireAdmin, require('./routes/admin'));

router.use((req, res) => res.status(404).json({ error: 'مسار غير موجود' }));

router.use((err, req, res, next) => {
  console.error('[api]', err.message);
  if (res.headersSent) return next(err);
  res.status(500).json({ error: 'حدث خطأ في الخادم' });
});

module.exports = router;
