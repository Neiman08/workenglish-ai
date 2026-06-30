const router = require('express').Router();
const db = require('../db');
const { requireAuth } = require('../middleware/auth');

// ── GET /api/stats/dashboard ───────────────────────────────────
router.get('/dashboard', requireAuth, async (req, res) => {
  try {
    const [stats, calendar, weekly, errorsForReview, words] = await Promise.all([
      db.getDashboardStats(req.userId),
      db.getActivityCalendar(req.userId, 90),
      db.getWeeklyStats(req.userId),
      db.getErrorsDueForReview(req.userId),
      db.getUserWords(req.userId, 20),
    ]);
    res.json({ stats, calendar, weekly, errorsForReview, recentWords: words });
  } catch (err) {
    console.error('[stats/dashboard]', err.message);
    res.status(500).json({ error: err.message });
  }
});

// ── POST /api/stats/complete-conversation ──────────────────────
router.post('/complete-conversation', requireAuth, async (req, res) => {
  const { conversationId, scores, xp, durationSecs, exchanges, words, moduleId } = req.body;
  try {
    if (conversationId) {
      await db.completeConversation(conversationId, {
        overall: scores?.overall || 80, pronunciation: scores?.pronunciation || 80,
        fluency: scores?.fluency || 80, grammar: scores?.grammar || 80,
        comprehension: scores?.comprehension || 80, xp: xp || 50,
        durationSecs: durationSecs || 0, exchanges: exchanges || 0,
      });
    }
    const updated = await db.addXP(req.userId, xp || 50);
    await db.updateStreak(req.userId);
    await db.recordActivity(req.userId, {
      conversations: 1, xp: xp || 50,
      minutes: Math.ceil((durationSecs || 0) / 60),
      words: words?.length || 0,
      score: scores?.overall || 0,
    });
    if (words?.length) await db.addWords(req.userId, words, moduleId);
    if (scores) await db.updateSkills(req.userId, scores, moduleId).catch(() => {});
    res.json({ success: true, xpTotal: updated?.xp_total, streak: updated?.streak_days });
  } catch (err) {
    console.error('[stats/complete-conversation]', err.message);
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
