import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { query } from '../db/pool.js';
import { sendOtp } from '../lib/sms.js';
import { normalizePhone, isValidIranMobile } from '../lib/phone.js';

export const otpRouter = Router();

const otpLimiter = rateLimit({ windowMs: 10 * 60 * 1000, max: 5 });
const genCode = () => String(Math.floor(100000 + Math.random() * 900000));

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

  const saved = await query(
    `INSERT INTO signups (name, phone, national_id, address, postal_code)
     VALUES ($1,$2,$3,$4,$5)
     ON CONFLICT (phone) DO UPDATE SET
       name = EXCLUDED.name,
       national_id = COALESCE(EXCLUDED.national_id, signups.national_id),
       address = COALESCE(EXCLUDED.address, signups.address),
       postal_code = COALESCE(EXCLUDED.postal_code, signups.postal_code),
       updated_at = now()
     RETURNING id, name, phone, national_id, address, postal_code`,
    [name, phone, nationalId, address, postalCode]
  );

  return res.json({ ok: true, signup: saved.rows[0], message: 'شماره تأیید شد و ثبت‌نام ذخیره شد.' });
});
