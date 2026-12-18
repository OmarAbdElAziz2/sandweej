const path = require('path');
const express = require('express');
const cors = require('cors');
const { attachUser, requireAdmin } = require('./middleware/auth');

function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.use(cors());
  app.use(express.json({ limit: '200kb' }));

  const publicDir = path.join(__dirname, '..', 'public');
  app.use(express.static(publicDir, { extensions: ['html'], maxAge: '1h' }));

  const { attachUser: attach } = require('./middleware/auth');
  app.use('/api', attach);
  app.use('/api', require('./routes/public'));
  app.use('/api/auth', require('./routes/auth'));
  app.use('/api/orders', require('./routes/orders'));
  app.use('/api/admin', requireAdmin, require('./routes/admin'));

  app.get('/admin', (req, res) => res.sendFile(path.join(publicDir, 'admin.html')));

  app.use('/api', (req, res) => res.status(404).json({ error: 'مسار غير موجود' }));

  app.use((err, req, res, next) => {
    console.error('[error]', err.message);
    if (res.headersSent) return next(err);
    res.status(500).json({ error: 'حدث خطأ في الخادم' });
  });

  return app;
}

module.exports = { createApp };
