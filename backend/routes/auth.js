const router = require('express').Router();
const bcrypt = require('bcryptjs');
const db = require('../db');
const { signToken, requireAuth } = require('../middleware/auth');

function sanitizeUser(user) {
  const { password_hash, ...safe } = user;
  return safe;
}

// ── POST /api/auth/register ───────────────────────────────────
// Onboarding Step 1: basic info (name, native language, country) + account creation
router.post('/register', async (req, res) => {
  const { email, password, name, nativeLanguage, country } = req.body;
  if (!email || !password || !name) return res.status(400).json({ error: 'email, password and name required' });
  if (password.length < 6) return res.status(400).json({ error: 'Password must be at least 6 characters' });

  try {
    const existing = await db.findUserByEmail(email.toLowerCase());
    if (existing) return res.status(409).json({ error: 'Email already registered' });

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await db.createUser({ email: email.toLowerCase(), name, passwordHash, nativeLanguage, country });
    const token = signToken(user.id);
    res.status(201).json({ token, user: sanitizeUser(user) });
  } catch (err) {
    console.error('[auth/register]', err.message);
    res.status(500).json({ error: 'Registration failed' });
  }
});

// ── POST /api/auth/login ──────────────────────────────────────
router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ error: 'email and password required' });
  try {
    const user = await db.findUserByEmail(email.toLowerCase());
    if (!user) return res.status(401).json({ error: 'Invalid email or password' });
    const valid = await bcrypt.compare(password, user.password_hash);
    if (!valid) return res.status(401).json({ error: 'Invalid email or password' });
    const token = signToken(user.id);
    res.json({ token, user: sanitizeUser(user) });
  } catch (err) {
    console.error('[auth/login]', err.message);
    res.status(500).json({ error: 'Login failed' });
  }
});

// ── POST /api/auth/onboarding/goal ────────────────────────────
// Onboarding Step 2: main goal
router.post('/onboarding/goal', requireAuth, async (req, res) => {
  const { mainGoal } = req.body;
  const valid = ['trabajo', 'vida_diaria', 'ciudadania', 'inmigracion', 'viajes', 'seguros', 'uber_lyft'];
  if (!valid.includes(mainGoal)) return res.status(400).json({ error: 'invalid mainGoal' });
  try {
    await db.updateOnboardingGoal(req.userId, mainGoal);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── POST /api/auth/onboarding/complete ────────────────────────
// Onboarding Step 3: level test result, finalizes onboarding
router.post('/onboarding/complete', requireAuth, async (req, res) => {
  const { level, levelScore, levelBreakdown } = req.body;
  try {
    const user = await db.completeOnboarding(req.userId, { level, levelScore, levelBreakdown });
    res.json({ user: sanitizeUser(user) });
  } catch (err) {
    console.error('[auth/onboarding/complete]', err.message);
    res.status(500).json({ error: err.message });
  }
});

// ── GET /api/auth/me ──────────────────────────────────────────
router.get('/me', requireAuth, async (req, res) => {
  try {
    const stats = await db.getDashboardStats(req.userId);
    res.json({ user: sanitizeUser(req.user), stats });
  } catch {
    res.json({ user: sanitizeUser(req.user), stats: null });
  }
});

// ── PATCH /api/auth/profile ───────────────────────────────────
router.patch('/profile', requireAuth, async (req, res) => {
  const { name, country, mainGoal } = req.body;
  try {
    await db.query(
      `UPDATE users SET name=COALESCE($1,name), country=COALESCE($2,country),
         main_goal=COALESCE($3,main_goal), updated_at=NOW() WHERE id=$4`,
      [name, country, mainGoal, req.userId]
    );
    const user = await db.findUserById(req.userId);
    res.json({ user: sanitizeUser(user) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
