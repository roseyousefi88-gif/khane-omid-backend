import jwt from 'jsonwebtoken';

const SECRET = process.env.JWT_SECRET || 'dev-insecure-secret-change-me';
const EXPIRES = '30d';

if (!process.env.JWT_SECRET) {
  console.warn('⚠  JWT_SECRET not set — using an insecure default. Set it on Railway.');
}

export function signToken(accountId) {
  return jwt.sign({ sub: accountId }, SECRET, { expiresIn: EXPIRES });
}

export function verifyToken(token) {
  try {
    return jwt.verify(token, SECRET);
  } catch {
    return null;
  }
}

// Express middleware: requires a valid Bearer token, attaches req.accountId
export function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  const payload = token && verifyToken(token);
  if (!payload) {
    return res.status(401).json({ error: 'وارد حساب خود نشده‌اید.' });
  }
  req.accountId = payload.sub;
  next();
}
