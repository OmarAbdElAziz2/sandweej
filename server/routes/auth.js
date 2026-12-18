const express = require('express');
const User = require('../models/User');
const { sign } = require('../middleware/auth');

const router = express.Router();

router.post('/register', async (req, res, next) => {
  try {
    const { name, email, phone, password } = req.body || {};
    if (!name || !email || !password) {
      return res.status(400).json({ error: 'الاسم والبريد وكلمة المرور مطلوبة' });
    }
    if (String(password).length < 6) {
      return res.status(400).json({ error: 'كلمة المرور لازم تكون ٦ أحرف على الأقل' });
    }
    const exists = await User.findOne({ email: String(email).toLowerCase() });
    if (exists) return res.status(409).json({ error: 'هذا البريد مسجل من قبل' });

    const user = new User({ name, email, phone, role: 'customer' });
    await user.setPassword(password);
    await user.save();
    res.status(201).json({ token: sign(user), user: user.toSafeJSON() });
  } catch (err) {
    next(err);
  }
});

router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body || {};
    if (!email || !password) return res.status(400).json({ error: 'البريد وكلمة المرور مطلوبة' });
    const user = await User.findOne({ email: String(email).toLowerCase() });
    if (!user) return res.status(401).json({ error: 'بيانات الدخول غير صحيحة' });
    const ok = await user.checkPassword(password);
    if (!ok) return res.status(401).json({ error: 'بيانات الدخول غير صحيحة' });
    res.json({ token: sign(user), user: user.toSafeJSON() });
  } catch (err) {
    next(err);
  }
});

router.get('/me', async (req, res) => {
  if (!req.user) return res.status(401).json({ error: 'مطلوب تسجيل الدخول' });
  res.json({ user: req.user.toSafeJSON() });
});

module.exports = router;
