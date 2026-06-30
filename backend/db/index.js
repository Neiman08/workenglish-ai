// ================================================================
// WorkEnglish AI — Database Layer
// If DATABASE_URL is set → PostgreSQL via pg
// If not → in-memory store for dev/testing (resets on restart)
// ================================================================

const HAS_DB = Boolean(process.env.DATABASE_URL);

if (!HAS_DB) {
  console.warn('[DB] No DATABASE_URL — running with in-memory store (dev mode)');
  module.exports = createMemoryDb();
} else {
  const { Pool } = require('pg');

  const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false,
    max: 20,
  });

  pool.on('error', (err) => console.error('[DB] Pool error:', err.message));

  pool.connect()
    .then(c => { c.release(); console.log('[DB] PostgreSQL connected ✅'); })
    .catch(err => console.error('[DB] Connection failed:', err.message));

  module.exports = createPgDb(pool);
}

// ── In-memory store (no persistence between restarts) ──────────
function createMemoryDb() {
  const users = new Map();  // id → user object
  const byEmail = new Map(); // email → id
  // Per-user counters tracked in memory
  const userStats = new Map(); // userId → { conversations, totalScore, totalSecs, wordsLearned }
  let nextId = 1;

  function getStats(userId) {
    if (!userStats.has(String(userId))) {
      userStats.set(String(userId), {
        conversations: 0, totalScore: 0, totalSecs: 0, wordsLearned: 0, errors: 0,
        // Running weighted average of skill scores (0-100 per skill)
        skills: { listening: null, speaking: null, pronunciation: null, grammar: null, vocabulary: null, confidence: null },
        skillSamples: { listening: 0, speaking: 0, pronunciation: 0, grammar: 0, vocabulary: 0, confidence: 0 },
        // Daily activity for goals
        todayConversations: 0, todayXP: 0, todayMinutes: 0,
        lastActivityDate: null,
        // Completed modules
        completedModules: [],
      });
    }
    // Reset daily counters if new day
    const s = userStats.get(String(userId));
    const today = new Date().toDateString();
    if (s.lastActivityDate !== today) {
      s.todayConversations = 0; s.todayXP = 0; s.todayMinutes = 0;
    }
    return s;
  }

  function makeUser({ email, name, passwordHash, nativeLanguage, country }) {
    return {
      id: String(nextId++),
      email,
      name,
      password_hash: passwordHash,
      native_language: nativeLanguage || 'es',
      country: country || null,
      level: null,
      level_score: null,
      level_breakdown: null,
      onboarding_done: false,
      main_goal: null,
      xp_total: 0,
      xp_week: 0,
      streak_days: 0,
      streak_best: 0,
      plan: 'free',
      last_active: new Date(),
      created_at: new Date(),
      updated_at: new Date(),
    };
  }

  return {
    // Handle the PATCH /profile query used by auth routes in memory mode
    query: async (text, params) => {
      if (text && text.includes('UPDATE users') && params) {
        const [name, country, mainGoal,, userId] = params;
        const u = users.get(String(userId));
        if (u) {
          if (name != null) u.name = name;
          if (country != null) u.country = country;
          if (mainGoal != null) u.main_goal = mainGoal;
          u.updated_at = new Date();
        }
      }
      return { rows: [] };
    },

    async findUserByEmail(email) {
      const id = byEmail.get(email);
      return id ? users.get(id) : null;
    },

    async findUserById(id) {
      return users.get(String(id)) || null;
    },

    async createUser(data) {
      const user = makeUser(data);
      users.set(user.id, user);
      byEmail.set(user.email, user.id);
      return user;
    },

    async updateOnboardingGoal(userId, mainGoal) {
      const u = users.get(String(userId));
      if (u) { u.main_goal = mainGoal; u.updated_at = new Date(); }
    },

    async completeOnboarding(userId, { level, levelScore, levelBreakdown }) {
      const u = users.get(String(userId));
      if (u) {
        u.level = level;
        u.level_score = levelScore;
        u.level_breakdown = levelBreakdown || {};
        u.onboarding_done = true;
        u.updated_at = new Date();
      }
      return u;
    },

    async addXP(userId, xp) {
      const u = users.get(String(userId));
      if (u) { u.xp_total += xp; u.xp_week += xp; }
      return u || { xp_total: 0, xp_week: 0, streak_days: 0 };
    },

    async updateStreak(userId) {
      const u = users.get(String(userId));
      if (!u) return 0;
      u.streak_days = Math.max(1, (u.streak_days || 0) + 1);
      u.streak_best = Math.max(u.streak_best || 0, u.streak_days);
      return u.streak_days;
    },

    async getDashboardStats(userId) {
      const u = users.get(String(userId));
      if (!u) return null;
      const s = getStats(userId);
      return {
        name: u.name,
        level: u.level,
        xp_total: u.xp_total || 0,
        xp_week: u.xp_week || 0,
        streak_days: u.streak_days || 0,
        streak_best: u.streak_best || 0,
        main_goal: u.main_goal,
        plan: u.plan || 'free',
        conversations_total: s.conversations,
        avg_score: s.conversations > 0 ? Math.round(s.totalScore / s.conversations) : null,
        total_secs: s.totalSecs,
        words_learned: s.wordsLearned,
        errors_pending: s.errors,
        skills: s.skills,
        today_conversations: s.todayConversations,
        today_xp: s.todayXP,
        today_minutes: s.todayMinutes,
        completed_modules: s.completedModules,
      };
    },

    async updateSkills(userId, scores, moduleId) {
      if (!userId || !scores) return;
      const s = getStats(userId);
      const skillKeys = ['listening', 'speaking', 'pronunciation', 'grammar', 'vocabulary', 'confidence'];
      const scoreMap = {
        listening: scores.listening,
        speaking: scores.speaking || scores.fluency,
        pronunciation: scores.pronunciation,
        grammar: scores.grammar,
        vocabulary: scores.vocabulary,
        confidence: scores.confidence,
      };
      skillKeys.forEach(k => {
        const val = scoreMap[k];
        if (val == null) return;
        const n = s.skillSamples[k];
        // Weighted moving average (more recent = more weight)
        s.skills[k] = n === 0 ? val : Math.round(s.skills[k] * 0.7 + val * 0.3);
        s.skillSamples[k] = n + 1;
      });
      if (moduleId && !s.completedModules.includes(moduleId)) {
        s.completedModules.push(moduleId);
      }
    },

    // Track conversations in memory
    async createConversation({ userId, category, moduleId, moduleLabel, scenario, difficulty }) {
      return { id: `dev_${Date.now()}`, user_id: userId, category, module_id: moduleId, module_label: moduleLabel, scenario, difficulty };
    },
    async completeConversation(convId, { overall, durationSecs, xp } = {}) {
      // Find the userId from the conversation ID (stored in id format dev_${timestamp}_${userId})
      // We can't track by convId easily in this simple store; update handled by recordActivity
      return null;
    },
    async getUserConversations() { return []; },
    async saveMessage() { return null; },
    async logError(data) {
      if (data?.userId) { const s = getStats(data.userId); s.errors++; }
      return null;
    },
    async getErrorsDueForReview() { return []; },
    async getUserErrors() { return []; },
    async addWords(userId, words) {
      if (userId && words?.length) { const s = getStats(userId); s.wordsLearned += words.length; }
      return null;
    },
    async getUserWords() { return []; },
    async recordActivity(userId, { conversations = 0, xp = 0, minutes = 0, score = 0 } = {}) {
      if (!userId) return null;
      const s = getStats(userId);
      const today = new Date().toDateString();
      s.conversations += conversations;
      s.totalSecs += minutes * 60;
      if (score > 0) s.totalScore = (s.totalScore || 0) + score;
      s.todayConversations = (s.todayConversations || 0) + conversations;
      s.todayXP = (s.todayXP || 0) + xp;
      s.todayMinutes = (s.todayMinutes || 0) + minutes;
      s.lastActivityDate = today;
      return null;
    },
    async getActivityCalendar() { return []; },
    async getWeeklyStats() { return []; },
    async createSession() { return null; },
  };
}

// ── PostgreSQL-backed store ────────────────────────────────────
function createPgDb(pool) {
  return {
    query: (text, params) => pool.query(text, params),

    async findUserByEmail(email) {
      const { rows } = await pool.query('SELECT * FROM users WHERE email=$1', [email]);
      return rows[0] || null;
    },

    async findUserById(id) {
      const { rows } = await pool.query('SELECT * FROM users WHERE id=$1', [id]);
      return rows[0] || null;
    },

    async createUser({ email, name, passwordHash, nativeLanguage, country }) {
      const { rows } = await pool.query(
        `INSERT INTO users (email, name, password_hash, native_language, country, last_active)
         VALUES ($1,$2,$3,$4,$5,NOW()) RETURNING *`,
        [email, name, passwordHash, nativeLanguage || 'es', country || null]
      );
      return rows[0];
    },

    async updateOnboardingGoal(userId, mainGoal) {
      await pool.query('UPDATE users SET main_goal=$1, updated_at=NOW() WHERE id=$2', [mainGoal, userId]);
    },

    async completeOnboarding(userId, { level, levelScore, levelBreakdown }) {
      const { rows } = await pool.query(
        `UPDATE users SET level=$1, level_score=$2, level_breakdown=$3,
           onboarding_done=true, updated_at=NOW() WHERE id=$4 RETURNING *`,
        [level, levelScore, JSON.stringify(levelBreakdown || {}), userId]
      );
      return rows[0];
    },

    async addXP(userId, xp) {
      const { rows } = await pool.query(
        `UPDATE users SET xp_total=xp_total+$1, xp_week=xp_week+$1, last_active=NOW(), updated_at=NOW()
         WHERE id=$2 RETURNING xp_total, xp_week, streak_days`,
        [xp, userId]
      );
      return rows[0];
    },

    async updateStreak(userId) {
      const { rows } = await pool.query('SELECT last_active, streak_days FROM users WHERE id=$1', [userId]);
      if (!rows[0]) return;
      const u = rows[0];
      const lastDate = u.last_active ? new Date(u.last_active).toDateString() : null;
      const today = new Date().toDateString();
      const yesterday = new Date(Date.now() - 86400000).toDateString();
      if (lastDate === today) return u.streak_days;
      const newStreak = lastDate === yesterday ? u.streak_days + 1 : 1;
      await pool.query(
        'UPDATE users SET streak_days=$1, streak_best=GREATEST(streak_best,$1), last_active=NOW() WHERE id=$2',
        [newStreak, userId]
      );
      return newStreak;
    },

    async createConversation({ userId, category, moduleId, moduleLabel, scenario, difficulty }) {
      const { rows } = await pool.query(
        `INSERT INTO conversations (user_id, category, module_id, module_label, scenario, difficulty)
         VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
        [userId, category, moduleId, moduleLabel, scenario, difficulty || 'normal']
      );
      return rows[0];
    },

    async completeConversation(convId, { overall, pronunciation, fluency, grammar, comprehension, xp, durationSecs, exchanges }) {
      const { rows } = await pool.query(
        `UPDATE conversations SET score_overall=$1, score_pronunciation=$2, score_fluency=$3,
           score_grammar=$4, score_comprehension=$5, xp_earned=$6,
           duration_secs=$7, exchanges=$8, completed=true WHERE id=$9 RETURNING *`,
        [overall, pronunciation, fluency, grammar, comprehension, xp, durationSecs, exchanges, convId]
      );
      return rows[0];
    },

    async getUserConversations(userId, limit = 20) {
      const { rows } = await pool.query(
        'SELECT * FROM conversations WHERE user_id=$1 ORDER BY created_at DESC LIMIT $2',
        [userId, limit]
      );
      return rows;
    },

    async saveMessage({ conversationId, userId, role, content, hasError, correctedText, errorType, score }) {
      const { rows } = await pool.query(
        `INSERT INTO messages (conversation_id, user_id, role, content, has_error, corrected_text, error_type, score)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING id`,
        [conversationId, userId, role, content, hasError ?? null, correctedText ?? null, errorType ?? null, score ?? null]
      );
      return rows[0];
    },

    async logError({ userId, conversationId, originalText, correctedText, errorType, errorExplanation, scenario, moduleId }) {
      const { rows: existing } = await pool.query(
        'SELECT id, times_seen FROM user_errors WHERE user_id=$1 AND error_type=$2 AND original_text=$3',
        [userId, errorType, originalText]
      );
      if (existing.length) {
        await pool.query(
          `UPDATE user_errors SET times_seen=times_seen+1, last_reviewed=NOW(),
             next_review = NOW() + (INTERVAL '1 day' * LEAST(times_seen+1, 30)) WHERE id=$1`,
          [existing[0].id]
        );
        return existing[0].id;
      }
      const { rows } = await pool.query(
        `INSERT INTO user_errors (user_id, conversation_id, original_text, corrected_text, error_type, error_explanation, context_scenario, context_module)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING id`,
        [userId, conversationId || null, originalText, correctedText, errorType, errorExplanation, scenario, moduleId]
      );
      return rows[0].id;
    },

    async getErrorsDueForReview(userId) {
      const { rows } = await pool.query(
        `SELECT * FROM user_errors WHERE user_id=$1 AND mastered=false AND next_review<=NOW()
         ORDER BY times_seen DESC LIMIT 5`,
        [userId]
      );
      return rows;
    },

    async getUserErrors(userId, limit = 10) {
      const { rows } = await pool.query(
        'SELECT * FROM user_errors WHERE user_id=$1 AND mastered=false ORDER BY next_review ASC LIMIT $2',
        [userId, limit]
      );
      return rows;
    },

    async addWords(userId, words, moduleId) {
      for (const { word, translation, contextPhrase } of words) {
        await pool.query(
          `INSERT INTO user_words (user_id, word, translation, context_phrase, module_id)
           VALUES ($1,$2,$3,$4,$5)
           ON CONFLICT (user_id, word) DO UPDATE SET times_seen = user_words.times_seen + 1`,
          [userId, word.toLowerCase(), translation, contextPhrase, moduleId]
        );
      }
    },

    async getUserWords(userId, limit = 50) {
      const { rows } = await pool.query(
        'SELECT * FROM user_words WHERE user_id=$1 ORDER BY created_at DESC LIMIT $2',
        [userId, limit]
      );
      return rows;
    },

    async recordActivity(userId, { conversations = 0, xp = 0, minutes = 0, words = 0 }) {
      await pool.query('SELECT record_daily_activity($1,$2,$3,$4,$5)', [userId, conversations, xp, minutes, words]);
    },

    async getActivityCalendar(userId, days = 90) {
      const { rows } = await pool.query(
        `SELECT date, conversations, xp_earned, minutes_studied, words_learned
         FROM daily_activity WHERE user_id=$1 AND date >= CURRENT_DATE - INTERVAL '${days} days'
         ORDER BY date ASC`,
        [userId]
      );
      return rows;
    },

    async getDashboardStats(userId) {
      const { rows } = await pool.query(`
        SELECT u.name, u.level, u.xp_total, u.xp_week, u.streak_days, u.streak_best,
               u.main_goal, u.plan,
               COUNT(DISTINCT c.id) FILTER (WHERE c.completed) AS conversations_total,
               AVG(c.score_overall) FILTER (WHERE c.completed) AS avg_score,
               SUM(c.duration_secs) FILTER (WHERE c.completed) AS total_secs,
               COUNT(DISTINCT uw.id) AS words_learned,
               COUNT(DISTINCT ue.id) FILTER (WHERE NOT ue.mastered) AS errors_pending
        FROM users u
        LEFT JOIN conversations c ON c.user_id = u.id
        LEFT JOIN user_words uw ON uw.user_id = u.id
        LEFT JOIN user_errors ue ON ue.user_id = u.id
        WHERE u.id=$1 GROUP BY u.id`, [userId]);
      return rows[0] || null;
    },

    async getWeeklyStats(userId) {
      const { rows } = await pool.query(`
        SELECT date_trunc('day', created_at) AS day,
               COUNT(*) FILTER (WHERE completed) AS conversations,
               COALESCE(SUM(xp_earned) FILTER (WHERE completed),0) AS xp
        FROM conversations WHERE user_id=$1 AND created_at > NOW() - INTERVAL '7 days'
        GROUP BY day ORDER BY day`, [userId]);
      return rows;
    },

    async createSession(userId, token, expiresAt) {
      await pool.query('INSERT INTO sessions (user_id, token, expires_at) VALUES ($1,$2,$3)', [userId, token, expiresAt]);
    },
  };
}
