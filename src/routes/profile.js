import { Router } from 'express';
import { query } from '../db/pool.js';
import { requireAuth } from '../lib/auth.js';
import { publicAccount } from './auth.js';

export const profileRouter = Router();

// GET /api/profile  — current account
profileRouter.get('/', requireAuth, async (req, res) => {
  const { rows } = await query('SELECT * FROM accounts WHERE id = $1', [req.accountId]);
  if (!rows[0]) return res.status(404).json({ error: 'حساب یافت نشد.' });
  res.json({ account: publicAccount(rows[0]) });
});

// PUT /api/profile  — update profile fields (تکمیل پروفایل)
profileRouter.put('/', requireAuth, async (req, res) => {
  const b = req.body || {};
  const elderName = (b.elderName || '').trim();
  const emergency1 = (b.emergency1 || '').trim();
  const emergency2 = (b.emergency2 || '').trim();
  const melliCode = (b.melliCode || '').trim();
  const address = (b.address || '').trim();
  const postalCode = (b.postalCode || '').trim();

  // profile is "complete" when the core fields are present.
  // NOTE: melli_verified / address_verified stay false until the Iranian
  // verification services confirm them (hook those in here later).
  const complete = !!(elderName && emergency1 && emergency2 && melliCode && address);

  const { rows } = await query(
    `UPDATE accounts SET
       elder_name = $1, emergency_1 = $2, emergency_2 = $3,
       melli_code = $4, address = $5, postal_code = $6,
       profile_complete = $7
     WHERE id = $8 RETURNING *`,
    [elderName, emergency1, emergency2, melliCode, address, postalCode, complete, req.accountId]
  );
  res.json({ ok: true, account: publicAccount(rows[0]) });
});
