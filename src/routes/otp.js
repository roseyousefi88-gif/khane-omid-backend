import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { randomBytes } from 'node:crypto';
import { query } from '../db/pool.js';
import { sendOtp } from '../lib/sms.js';
import { normalizePhone, isValidIranMobile } from '../lib/phone.js';

export const otpRouter = Router();

const otpLimiter = rateLimit({ windowMs: 10 * 60 * 1000, max: 5 });
const genCode = () => String(Math.floor(100000 + Math.random() * 900000));
const randomToken = () => randomBytes(24).toString('hex');

// STEP 1 — POST /api/request-otp   { phone }
// Generates a code, sends it (or dev-returns it).
otpRouter.post('/request-otp', otpLimiter, async (req, res) => {
  const phone = normalizePhone(req.body?.phone || '');
  if (!isValidIranMobile(phone)) {
    return res.status(400).json({ error: 'شماره موبایل معتبر نیست.' });
  }

  const code = genCode();
  const expires = new Date(Date.now() + 5 * 60 * 1000);

  await query('UPDATE otp_codes SET consumed = true WHERE phone = $1 AND consumed = false', [phone]);
  await query('INSERT INTO otp_codes (phone, code, expires_at) VALUES ($1,$2,$3)', [phone, code, expires]);

  try {
    const { devMode } = await sendOtp(phone, code);
    return res.json({
      ok: true,
      devMode,
      ...(devMode ? { devCode: code } : {}),
      message: devMode ? 'حالت آزمایشی: کد در پاسخ بازگردانده شد.' : 'کد تأیید پیامک شد.',
    });
  } catch {
    return res.status(502).json({ error: 'ارسال پیامک ناموفق بود. کمی بعد دوباره تلاش کنید.' });
  }
});

// STEP 2 — POST /api/verify-otp
//   { phone, code, name, nationalId?, address?, postalCode? }
// Verifies the code, then saves/updates the signup.
otpRouter.post('/verify-otp', async (req, res) => {
  const b = req.body || {};
  const phone = normalizePhone(b.phone || '');
  const code = String(b.code || '').trim();
  const name = (b.name || '').trim();

  if (!isValidIranMobile(phone) || !/^\d{6}$/.test(code)) {
    return res.status(400).json({ error: 'شماره یا کد نامعتبر است.' });
  }
  if (!name) {
    return res.status(400).json({ error: 'نام الزامی است.' });
  }

  const { rows } = await query(
    `SELECT * FROM otp_codes WHERE phone = $1 AND consumed = false
     ORDER BY created_at DESC LIMIT 1`, [phone]
  );
  const otp = rows[0];
  if (!otp) return res.status(400).json({ error: 'کدی برای این شماره یافت نشد.' });
  if (new Date(otp.expires_at) < new Date()) return res.status(400).json({ error: 'کد منقضی شده است.' });
  if (otp.attempts >= 5) return res.status(429).json({ error: 'تلاش بیش از حد. کد جدید بگیرید.' });
  if (otp.code !== code) {
    await query('UPDATE otp_codes SET attempts = attempts + 1 WHERE id = $1', [otp.id]);
    return res.status(400).json({ error: 'کد وارد شده درست نیست.' });
  }

  await query('UPDATE otp_codes SET consumed = true WHERE id = $1', [otp.id]);

  // Save / update the signup (national_id, address, postal stored as-is, unverified)
  const nationalId = (b.nationalId || '').trim() || null;
  const address = (b.address || '').trim() || null;
  const postalCode = (b.postalCode || '').trim() || null;
  const token = randomToken();

  const saved = await query(
    `INSERT INTO signups (name, phone, national_id, address, postal_code, session_token)
     VALUES ($1,$2,$3,$4,$5,$6)
     ON CONFLICT (phone) DO UPDATE SET
       name = EXCLUDED.name,
       national_id = COALESCE(EXCLUDED.national_id, signups.national_id),
       address = COALESCE(EXCLUDED.address, signups.address),
       postal_code = COALESCE(EXCLUDED.postal_code, signups.postal_code),
       session_token = EXCLUDED.session_token,
       updated_at = now()
     RETURNING id, name, phone, national_id, address, postal_code`,
    [name, phone, nationalId, address, postalCode, token]
  );

  return res.json({ ok: true, token, signup: saved.rows[0], message: 'شماره تأیید شد و ثبت‌نام ذخیره شد.' });
});

// POST /api/save-profile
//   { phone, token, nationalId?, address?, postalCode?,
//     emergencyContact?, relation?, guestName?, guestAge?, roomType?, healthNotes? }
// Updates profile/registration fields for an already-verified phone, gated by the session token.
// None of these fields are verified against any government service — stored as entered.
otpRouter.post('/save-profile', async (req, res) => {
  const b = req.body || {};
  const phone = normalizePhone(b.phone || '');
  const token = String(b.token || '');
  if (!isValidIranMobile(phone) || !token) {
    return res.status(400).json({ error: 'درخواست نامعتبر است.' });
  }
  const { rows } = await query('SELECT session_token FROM signups WHERE phone = $1', [phone]);
  if (!rows[0] || rows[0].session_token !== token) {
    return res.status(403).json({ error: 'نشست معتبر نیست. دوباره وارد شوید.' });
  }

  const room = ['shared', 'private', 'undecided'].includes(b.roomType) ? b.roomType : null;
  const guestAge = Number.isFinite(+b.guestAge) && b.guestAge !== '' ? parseInt(b.guestAge, 10) : null;

  const saved = await query(
    `UPDATE signups SET
       national_id = COALESCE($2, national_id),
       address = COALESCE($3, address),
       postal_code = COALESCE($4, postal_code),
       emergency_contact = COALESCE($5, emergency_contact),
       relation = COALESCE($6, relation),
       guest_name = COALESCE($7, guest_name),
       guest_age = COALESCE($8, guest_age),
       room_type = COALESCE($9, room_type),
       health_notes = COALESCE($10, health_notes),
       updated_at = now()
     WHERE phone = $1
     RETURNING id, name, phone, national_id, address, postal_code,
               emergency_contact, relation, guest_name, guest_age, room_type, health_notes`,
    [
      phone,
      (b.nationalId || '').trim() || null,
      (b.address || '').trim() || null,
      (b.postalCode || '').trim() || null,
      (b.emergencyContact || '').trim() || null,
      (b.relation || '').trim() || null,
      (b.guestName || '').trim() || null,
      guestAge,
      room,
      (b.healthNotes || '').trim() || null,
    ]
  );
  return res.json({ ok: true, signup: saved.rows[0] });
});
