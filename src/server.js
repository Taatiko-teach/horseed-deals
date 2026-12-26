require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const db = require('./config/db');

const app = express();
app.use(helmet());
app.use(cors({ origin: process.env.CLIENT_ORIGIN ? process.env.CLIENT_ORIGIN.split(',') : true }));
app.use(express.json({ limit: '1mb' }));
app.use(rateLimit({ windowMs: 15 * 60 * 1000, limit: 300, standardHeaders: 'draft-7', legacyHeaders: false }));

app.get('/api/health', async (_req, res) => {
  try { await db.query('SELECT 1'); res.json({ status: 'ok', app: 'HORSEED DEALS API', database: 'connected' }); }
  catch (_error) { res.status(503).json({ status: 'error', database: 'disconnected' }); }
});
app.use('/api/auth', require('./routes/auth'));
app.use('/api/properties', require('./routes/properties'));
app.use('/api/enquiries', require('./routes/enquiries'));
app.use('/api/admin', require('./routes/admin'));
app.use((req, res) => res.status(404).json({ message: 'API route not found.' }));
app.use((error, _req, res, _next) => {
  console.error(error);
  if (error.code === 'ER_NO_REFERENCED_ROW_2') return res.status(400).json({ message: 'Related record does not exist.' });
  res.status(500).json({ message: 'Server error. Check the backend terminal.' });
});

const port = Number(process.env.PORT || 5000);
(async () => {
  try {
    await db.query('SELECT 1');
    app.listen(port, () => console.log(`HORSEED DEALS API running at http://localhost:${port}`));
  } catch (error) {
    console.error('Database connection failed:', error.message);
    process.exit(1);
  }
})();
