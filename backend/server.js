require('dotenv').config();
const express = require('express');
const cors = require('cors');

if (!process.env.OPENAI_API_KEY) {
  console.error('\n❌ OPENAI_API_KEY missing in .env\n');
  process.exit(1);
}

if (!process.env.DATABASE_URL) {
  console.warn('\n⚠️ DATABASE_URL not set — running without persistent storage\n');
}

const app = express();

app.use(cors({
  origin: [
    'http://localhost:3000',
    'http://localhost:3001',
    'http://localhost:5173',
    'http://127.0.0.1:5173',
    'http://127.0.0.1:3000',
    'http://127.0.0.1:3001',
    process.env.FRONTEND_URL,
  ].filter(Boolean),
  credentials: true,
}));

app.use(express.json({ limit: '10mb' }));

app.use((req, _res, next) => {
  console.log(
    `[${new Date().toISOString().slice(11, 19)}] ${req.method} ${req.path}`
  );
  next();
});

app.get('/health', async (_req, res) => {
  let dbStatus = 'no-db';

  if (process.env.DATABASE_URL) {
    try {
      await require('./db').query('SELECT 1');
      dbStatus = 'connected';
    } catch {
      dbStatus = 'error';
    }
  }

  res.json({
    status: 'ok',
    db: dbStatus,
    time: new Date().toISOString(),
  });
});

app.use('/api/auth', require('./routes/auth'));
app.use('/api/ai', require('./routes/ai'));
app.use('/api/stats', require('./routes/stats'));

app.use((req, res) => {
  res.status(404).json({
    error: `Not found: ${req.method} ${req.path}`,
  });
});

app.use((err, _req, res, _next) => {
  console.error(err);

  res.status(500).json({
    error: 'Server error',
  });
});

const PORT = process.env.PORT || 3001;

app.listen(PORT, () => {
  console.log(`
🚀 WorkEnglish AI Backend
http://localhost:${PORT}

Health:
http://localhost:${PORT}/health

✅ OpenAI conectado
`);
});