import express from 'express';
import cors from 'cors';
import 'dotenv/config';

import { authRouter } from './routes/auth.js';
import { profileRouter } from './routes/profile.js';
import { formsRouter } from './routes/forms.js';
import { adminRouter } from './routes/admin.js';

const app = express();
app.use(express.json());

// CORS: allow your site's origin(s). Set CORS_ORIGINS as a comma-separated list
// on Railway, e.g. "https://khaneomidiran.ir,https://www.khaneomidiran.ir".
// If unset, allow all (fine for early testing).
const origins = (process.env.CORS_ORIGINS || '').split(',').map(s => s.trim()).filter(Boolean);
app.use(cors(origins.length ? { origin: origins } : {}));

// Health check (Railway uses this to confirm the service is up)
app.get('/', (_req, res) => res.json({ ok: true, service: 'khane-omid-api' }));
app.get('/health', (_req, res) => res.json({ ok: true }));

// Routes
app.use('/api/auth', authRouter);
app.use('/api/profile', profileRouter);
app.use('/api', formsRouter);        // /api/registrations, /api/messages
app.use('/api/admin', adminRouter);

// 404
app.use((_req, res) => res.status(404).json({ error: 'یافت نشد.' }));

// Error handler
app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: 'خطای داخلی سرور.' });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`✓ خانه امید API on :${PORT}`));
