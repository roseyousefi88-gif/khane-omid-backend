import { Router } from 'express';
import { query } from '../db/pool.js';

export const adminRouter = Router();

// Simple admin protection via a header key. Set ADMIN_KEY on Railway.
// Usage: send header  x-admin-key: <your key>
function requireAdmin(req, res, next) {
  const key = req.headers['x-admin-key'];
  if (!process.env.ADMIN_KEY || key !== process.env.ADMIN_KEY) {
    return res.status(403).json({ error: 'دسترسی غیرمجاز.' });
  }
  next();
}

// GET /api/admin/registrations
adminRouter.get('/registrations', requireAdmin, async (_req, res) => {
  const { rows } = await query(
    'SELECT * FROM registrations ORDER BY created_at DESC LIMIT 500'
  );
  res.json({ registrations: rows });
});

// GET /api/admin/messages
adminRouter.get('/messages', requireAdmin, async (_req, res) => {
  const { rows } = await query(
    'SELECT * FROM messages ORDER BY created_at DESC LIMIT 500'
  );
  res.json({ messages: rows });
});

// GET /api/admin/accounts
adminRouter.get('/accounts', requireAdmin, async (_req, res) => {
  const { rows } = await query(
    `SELECT id, phone, email, elder_name, profile_complete, created_at
     FROM accounts ORDER BY created_at DESC LIMIT 500`
  );
  res.json({ accounts: rows });
});
