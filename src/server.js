import express from 'express';
import cors from 'cors';
import 'dotenv/config';

import { otpRouter } from './routes/otp.js';
import { adminRouter } from './routes/admin.js';

const app = express();
app.use(express.json());

// CORS: set CORS_ORIGINS (comma-separated) to your site address(es).
// If unset, allow all — fine for early testing.
const origins = (process.env.CORS_ORIGINS || '').split(',').map(s => s.trim()).filter(Boolean);
app.use(cors(origins.length ? { origin: origins } : {}));

app.get('/', (_req, res) => res.json({ ok: true, service: 'khane-omid-otp' }));
app.get('/health', (_req, res) => res.json({ ok: true }));

app.use('/api', otpRouter);          // /api/request-otp, /api/verify-otp
app.use('/api/admin', adminRouter);  // /api/admin/signups

app.use((_req, res) => res.status(404).json({ error: 'یافت نشد.' }));
app.use((err, _req, res, _next) => { console.error(err); res.status(500).json({ error: 'خطای داخلی سرور.' }); });

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`✓ خانه امید OTP API on :${PORT}`));
