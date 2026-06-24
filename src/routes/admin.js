import { Router } from 'express';
import { query } from '../db/pool.js';

export const adminRouter = Router();

// Protected by a header key. Set ADMIN_KEY on Railway.
// Usage: GET /api/admin/signups  with header  x-admin-key: <your key>
adminRouter.get('/signups', async (req, res) => {
  if (!process.env.ADMIN_KEY || req.headers['x-admin-key'] !== process.env.ADMIN_KEY) {
    return res.status(403).json({ error: 'دسترسی غیرمجاز.' });
  }
  const { rows } = await query('SELECT * FROM signups ORDER BY created_at DESC LIMIT 1000');
  res.json({ count: rows.length, signups: rows });
});
