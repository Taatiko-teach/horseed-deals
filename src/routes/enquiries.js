const router = require('express').Router();
const db = require('../config/db');
const { protect, allowRoles } = require('../middleware/auth');

router.post('/', async (req, res, next) => {
  try {
    const { property_id, customer_name, phone, message } = req.body;
    if (!customer_name || !phone) return res.status(400).json({ message: 'Customer name and phone are required.' });
    const [result] = await db.execute('INSERT INTO enquiries (property_id, customer_name, phone, message) VALUES (?, ?, ?, ?)', [property_id || null, customer_name, phone, message || null]);
    res.status(201).json({ message: 'Enquiry received. HORSEED DEALS will contact you.', enquiry_id: result.insertId });
  } catch (error) { next(error); }
});

router.get('/', protect, allowRoles('admin', 'staff'), async (_req, res, next) => {
  try {
    const [rows] = await db.execute('SELECT e.*, p.title AS property_title FROM enquiries e LEFT JOIN properties p ON p.id=e.property_id ORDER BY e.created_at DESC');
    res.json({ enquiries: rows });
  } catch (error) { next(error); }
});

router.patch('/:id/status', protect, allowRoles('admin', 'staff'), async (req, res, next) => {
  try {
    const { status } = req.body;
    if (!['new', 'contacted', 'closed'].includes(status)) return res.status(400).json({ message: 'Invalid enquiry status.' });
    const [result] = await db.execute('UPDATE enquiries SET status=? WHERE id=?', [status, req.params.id]);
    if (!result.affectedRows) return res.status(404).json({ message: 'Enquiry not found.' });
    res.json({ message: 'Enquiry status updated.' });
  } catch (error) { next(error); }
});
module.exports = router;
