import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { query } from '../db/pool.js';
import { verifyToken } from '../lib/auth.js';
import { normalizePhone } from '../lib/phone.js';

export const formsRouter = Router();

const formLimiter = rateLimit({ windowMs: 10 * 60 * 1000, max: 20 });

// Optionally link a submission to a logged-in account (if a token is present).
function optionalAccountId(req) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  const payload = token && verifyToken(token);
  return payload ? payload.sub : null;
}

// POST /api/registrations  (the ثبت‌نام popup / خرید flow)
formsRouter.post('/registrations', formLimiter, async (req, res) => {
  const b = req.body || {};
  const name = (b.registrantName || '').trim();
  const phone = normalizePhone(b.phone || '');
  if (!name || !phone) {
    return res.status(400).json({ error: 'نام و شماره تماس الزامی است.' });
  }
  const room = ['shared', 'private', 'undecided'].includes(b.roomType) ? b.roomType : 'undecided';
  const age = Number.isFinite(+b.elderAge) ? parseInt(b.elderAge, 10) : null;

  const { rows } = await query(
    `INSERT INTO registrations
       (account_id, registrant_name, phone, relation, elder_name, elder_age, room_type, health_notes)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING id`,
    [optionalAccountId(req), name, phone, (b.relation || '').trim(),
     (b.elderName || '').trim(), age, room, (b.healthNotes || '').trim()]
  );
  res.json({ ok: true, id: rows[0].id, message: 'درخواست ثبت‌نام دریافت شد.' });
});

// POST /api/messages  (contact form)
formsRouter.post('/messages', formLimiter, async (req, res) => {
  const b = req.body || {};
  const name = (b.name || '').trim();
  const body = (b.body || '').trim();
  if (!name || !body) {
    return res.status(400).json({ error: 'نام و متن پیام الزامی است.' });
  }
  await query(
    `INSERT INTO messages (name, phone, email, subject, body)
     VALUES ($1,$2,$3,$4,$5)`,
    [name, normalizePhone(b.phone || '') || null, (b.email || '').trim() || null,
     (b.subject || '').trim(), body]
  );
  res.json({ ok: true, message: 'پیام شما ارسال شد.' });
});
