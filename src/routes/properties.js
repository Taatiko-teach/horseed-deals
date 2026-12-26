const router = require('express').Router();
const db = require('../config/db');
const { protect, allowRoles } = require('../middleware/auth');

router.get('/', async (req, res, next) => {
  try {
    const { purpose, property_type, district, status } = req.query;
    const where = []; const values = [];
    for (const [key, value] of Object.entries({ purpose, property_type, district, status })) {
      if (value) { where.push(`${key} = ?`); values.push(value); }
    }
    const sql = `SELECT p.*, (SELECT image_url FROM property_images pi WHERE pi.property_id=p.id ORDER BY pi.id LIMIT 1) AS image_url FROM properties p ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY p.created_at DESC`;
    const [rows] = await db.execute(sql, values);
    res.json({ properties: rows });
  } catch (error) { next(error); }
});

router.get('/:id', async (req, res, next) => {
  try {
    const [rows] = await db.execute('SELECT * FROM properties WHERE id = ? LIMIT 1', [req.params.id]);
    if (!rows.length) return res.status(404).json({ message: 'Property not found.' });
    const [images] = await db.execute('SELECT id, image_url FROM property_images WHERE property_id = ?', [req.params.id]);
    res.json({ property: { ...rows[0], images } });
  } catch (error) { next(error); }
});

router.post('/', protect, allowRoles('admin', 'staff'), async (req, res, next) => {
  try {
    const { title, description, purpose, property_type, district, price, status } = req.body;
    if (!title || !purpose || !property_type || !district || price === undefined) return res.status(400).json({ message: 'Title, purpose, type, district and price are required.' });
    const [result] = await db.execute('INSERT INTO properties (title, description, purpose, property_type, district, price, status) VALUES (?, ?, ?, ?, ?, ?, ?)', [title, description || null, purpose, property_type, district, price, status || 'available']);
    res.status(201).json({ message: 'Property created.', property_id: result.insertId });
  } catch (error) { next(error); }
});

router.patch('/:id', protect, allowRoles('admin', 'staff'), async (req, res, next) => {
  try {
    const allowed = ['title', 'description', 'purpose', 'property_type', 'district', 'price', 'status'];
    const entries = Object.entries(req.body).filter(([key]) => allowed.includes(key));
    if (!entries.length) return res.status(400).json({ message: 'No valid fields supplied.' });
    const sql = `UPDATE properties SET ${entries.map(([key]) => `${key} = ?`).join(', ')} WHERE id = ?`;
    const [result] = await db.execute(sql, [...entries.map(([, value]) => value), req.params.id]);
    if (!result.affectedRows) return res.status(404).json({ message: 'Property not found.' });
    res.json({ message: 'Property updated.' });
  } catch (error) { next(error); }
});

router.delete('/:id', protect, allowRoles('admin'), async (req, res, next) => {
  try {
    const [result] = await db.execute('DELETE FROM properties WHERE id = ?', [req.params.id]);
    if (!result.affectedRows) return res.status(404).json({ message: 'Property not found.' });
    res.json({ message: 'Property deleted.' });
  } catch (error) { next(error); }
});
module.exports = router;


