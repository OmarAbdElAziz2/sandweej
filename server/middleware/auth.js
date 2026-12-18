const jwt = require('jsonwebtoken');
const User = require('../models/User');

const SECRET = () => process.env.JWT_SECRET || 'sandweej-dev-secret';

function sign(user) {
  return jwt.sign({ sub: String(user._id), role: user.role }, SECRET(), { expiresIn: '30d' });
}

function readToken(req) {
  const header = req.headers.authorization || '';
  if (header.startsWith('Bearer ')) return header.slice(7).trim();
  return null;
}

async function attachUser(req, res, next) {
  const token = readToken(req);
  if (!token) return next();
  try {
    const payload = jwt.verify(token, SECRET());
    const user = await User.findById(payload.sub);
    if (user) req.user = user;
  } catch (err) {
    /* invalid token: continue as guest */
  }
  next();
}

function requireAuth(req, res, next) {
  if (!req.user) return res.status(401).json({ error: 'مطلوب تسجيل الدخول' });
  next();
}

function requireAdmin(req, res, next) {
  if (!req.user) return res.status(401).json({ error: 'مطلوب تسجيل الدخول' });
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'هذه الصفحة للمشرفين فقط' });
  next();
}

module.exports = { sign, attachUser, requireAuth, requireAdmin };
