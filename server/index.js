require('dotenv').config();
const path = require('path');
const express = require('express');
const mongoose = require('mongoose');
const router = require('./router');

const PORT = process.env.PORT || 4000;
const MOUNT = process.env.MOUNT_PATH || '/api/sandweej';

const app = express();
app.use(MOUNT, router);

// serve the static site too, so local runs match the deployed build
app.use(express.static(path.join(__dirname, '..', 'public'), { extensions: ['html'] }));

let server = null;

async function start() {
  if (!process.env.MONGODB_URI) {
    console.warn('[server] MONGODB_URI is not set, API calls will return 503');
  }
  if (process.env.AUTO_SEED !== 'false') {
    const Product = require('./models/Product');
    if (mongoose.connection.readyState !== 1 && process.env.MONGODB_URI) {
      await mongoose.connect(process.env.MONGODB_URI, { dbName: process.env.DB_NAME || 'sandweej' });
    }
    if (mongoose.connection.readyState === 1) {
      const count = await Product.estimatedDocumentCount();
      if (count === 0) {
        console.log('[seed] empty database, running seed');
        await require('./seed').run({ quiet: true });
      }
    }
  }
  server = app.listen(PORT, () => console.log(`[server] SANDWEEJ on http://localhost:${PORT}${MOUNT}`));
  return server;
}

module.exports = { app, router, start };

if (require.main === module) {
  start().catch((err) => {
    console.error('[fatal]', err.message);
    process.exit(1);
  });
}
