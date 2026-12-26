const router = require('express').Router();
const db = require('../config/db');
const { protect, allowRoles } = require('../middleware/auth');
router.use(protect, allowRoles('admin'));

router.get('/dashboard', async (_req, res, next) => {
  try {
    const [[users]] = await db.execute('SELECT COUNT(*) AS total FROM users');
    const [[properties]] = await db.execute('SELECT COUNT(*) AS total FROM properties');
    const [[available]] = await db.execute("SELECT COUNT(*) AS total FROM properties WHERE status='available'");
    const [[enquiries]] = await db.execute("SELECT COUNT(*) AS total, SUM(status='new') AS new_total FROM enquiries");
    res.json({ users: users.total, properties: properties.total, available_properties: available.total, enquiries: enquiries.total, new_enquiries: enquiries.new_total || 0 });
  } catch (error) { next(error); }
});

router.get('/users', async (_req, res, next) => {
  try {
    const [rows] = await db.execute('SELECT id, full_name, email, phone, role, is_active, created_at FROM users ORDER BY created_at DESC');
    res.json({ users: rows });
  } catch (error) { next(error); }
});

router.patch('/users/:id/role', async (req, res, next) => {
  try {
    const { role } = req.body;
    if (!['customer', 'staff', 'admin'].includes(role)) return res.status(400).json({ message: 'Invalid role.' });
    if (Number(req.params.id) === req.user.id) return res.status(400).json({ message: 'You cannot change your own role.' });
    const [result] = await db.execute('UPDATE users SET role=? WHERE id=?', [role, req.params.id]);
    if (!result.affectedRows) return res.status(404).json({ message: 'User not found.' });
    res.json({ message: 'User role updated.' });
  } catch (error) { next(error); }
});

router.patch('/users/:id/active', async (req, res, next) => {
  try {
    const { is_active } = req.body;
    if (typeof is_active !== 'boolean') return res.status(400).json({ message: 'is_active must be true or false.' });
    if (Number(req.params.id) === req.user.id) return res.status(400).json({ message: 'You cannot deactivate your own account.' });
    const [result] = await db.execute('UPDATE users SET is_active=? WHERE id=?', [is_active, req.params.id]);
    if (!result.affectedRows) return res.status(404).json({ message: 'User not found.' });
    res.json({ message: 'User account updated.' });
  } catch (error) { next(error); }
});
module.exports = router;
