import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { query } from '../db/pool.js';
import { signToken } from '../lib/auth.js';
import { sendOtp, SMS_DEV_MODE } from '../lib/sms.js';
import { normalizePhone, isValidIranMobile } from '../lib/phone.js';

export const authRouter = Router();

// Limit OTP requests: max 5 per 10 min per IP
const otpLimiter = rateLimit({ windowMs: 10 * 60 * 1000, max: 5 });

function genCode() {
  return String(Math.floor(100000 + Math.random() * 900000)); // 6 digits
}

// POST /api/auth/request-otp  { phone }
authRouter.post('/request-otp', otpLimiter, async (req, res) => {
  const phone = normalizePhone(req.body?.phone || '');
  if (!isValidIranMobile(phone)) {
    return res.status(400).json({ error: 'شماره موبایل معتبر نیست.' });
  }

  const code = genCode();
  const expires = new Date(Date.now() + 5 * 60 * 1000); // 5 min

  // Invalidate previous unconsumed codes for this phone
  await query('UPDATE otp_codes SET consumed = true WHERE phone = $1 AND consumed = false', [phone]);
  await query(
    'INSERT INTO otp_codes (phone, code, expires_at) VALUES ($1, $2, $3)',
    [phone, code, expires]
  );

  try {
    const { devMode } = await sendOtp(phone, code);
    // In dev mode (no SMS provider) we return the code so the flow is testable.
    return res.json({
      ok: true,
      devMode,
      ...(devMode ? { devCode: code } : {}),
      message: devMode ? 'حالت آزمایشی: کد در پاسخ بازگردانده شد.' : 'کد تأیید ارسال شد.',
    });
  } catch {
    return res.status(502).json({ error: 'ارسال پیامک با خطا مواجه شد. بعداً تلاش کنید.' });
  }
});

// POST /api/auth/verify-otp  { phone, code }
authRouter.post('/verify-otp', async (req, res) => {
  const phone = normalizePhone(req.body?.phone || '');
  const code = String(req.body?.code || '').trim();
  if (!isValidIranMobile(phone) || !/^\d{6}$/.test(code)) {
    return res.status(400).json({ error: 'شماره یا کد نامعتبر است.' });
  }

  const { rows } = await query(
    `SELECT * FROM otp_codes
     WHERE phone = $1 AND consumed = false
     ORDER BY created_at DESC LIMIT 1`,
    [phone]
  );
  const otp = rows[0];

  if (!otp) return res.status(400).json({ error: 'کدی برای این شماره یافت نشد.' });
  if (new Date(otp.expires_at) < new Date()) {
    return res.status(400).json({ error: 'کد منقضی شده است. دوباره درخواست دهید.' });
  }
  if (otp.attempts >= 5) {
    return res.status(429).json({ error: 'تلاش بیش از حد. کد جدید بگیرید.' });
  }
  if (otp.code !== code) {
    await query('UPDATE otp_codes SET attempts = attempts + 1 WHERE id = $1', [otp.id]);
    return res.status(400).json({ error: 'کد وارد شده درست نیست.' });
  }

  // Success — consume code, upsert account
  await query('UPDATE otp_codes SET consumed = true WHERE id = $1', [otp.id]);

  let { rows: accs } = await query('SELECT * FROM accounts WHERE phone = $1', [phone]);
  let account = accs[0];
  if (!account) {
    const ins = await query(
      'INSERT INTO accounts (phone) VALUES ($1) RETURNING *',
      [phone]
    );
    account = ins.rows[0];
  }

  const token = signToken(account.id);
  return res.json({ ok: true, token, account: publicAccount(account) });
});

export function publicAccount(a) {
  return {
    id: a.id,
    phone: a.phone,
    email: a.email,
    elderName: a.elder_name,
    emergency1: a.emergency_1,
    emergency2: a.emergency_2,
    melliCode: a.melli_code,
    melliVerified: a.melli_verified,
    address: a.address,
    postalCode: a.postal_code,
    addressVerified: a.address_verified,
    profileComplete: a.profile_complete,
  };
}
