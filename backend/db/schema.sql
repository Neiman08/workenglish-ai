-- ================================================================
-- WorkEnglish AI — Database Schema (from scratch)
-- PostgreSQL / Supabase compatible
-- ================================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ── USERS ────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS users (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  email           TEXT UNIQUE NOT NULL,
  password_hash   TEXT NOT NULL,

  -- Onboarding Step 1: Basic info
  name            TEXT NOT NULL,
  native_language TEXT DEFAULT 'es',
  country         TEXT,

  -- Onboarding Step 2: Goal
  main_goal       TEXT,  -- trabajo | vida_diaria | ciudadania | inmigracion | viajes | seguros | uber_lyft

  -- Onboarding Step 3: Level test result
  level           TEXT DEFAULT 'A2' CHECK (level IN ('A0','A1','A2','B1','B2','C1')),
  level_score     INTEGER DEFAULT 0,
  level_breakdown JSONB,  -- {listening, grammar, vocabulary, speaking, confidence}
  onboarding_done BOOLEAN DEFAULT FALSE,

  -- Gamification
  xp_total        INTEGER DEFAULT 0,
  xp_week         INTEGER DEFAULT 0,
  streak_days     INTEGER DEFAULT 0,
  streak_best     INTEGER DEFAULT 0,
  last_active     TIMESTAMPTZ,

  -- Subscription
  plan            TEXT DEFAULT 'free' CHECK (plan IN ('free','pro','enterprise')),

  created_at      TIMESTAMPTZ DEFAULT NOW(),
  updated_at      TIMESTAMPTZ DEFAULT NOW()
);

-- ── SESSIONS ─────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS sessions (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id     UUID REFERENCES users(id) ON DELETE CASCADE,
  token       TEXT UNIQUE NOT NULL,
  expires_at  TIMESTAMPTZ NOT NULL,
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

-- ── CONVERSATIONS ────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS conversations (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id         UUID REFERENCES users(id) ON DELETE CASCADE,

  category        TEXT NOT NULL,
  module_id       TEXT NOT NULL,
  module_label    TEXT NOT NULL,
  scenario        TEXT NOT NULL,

  score_overall       INTEGER,
  score_pronunciation  INTEGER,
  score_fluency        INTEGER,
  score_grammar         INTEGER,
  score_comprehension   INTEGER,

  xp_earned       INTEGER DEFAULT 0,
  duration_secs   INTEGER DEFAULT 0,
  exchanges       INTEGER DEFAULT 0,
  completed       BOOLEAN DEFAULT FALSE,
  difficulty      TEXT DEFAULT 'normal',

  created_at      TIMESTAMPTZ DEFAULT NOW()
);

-- ── MESSAGES ─────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS messages (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  conversation_id UUID REFERENCES conversations(id) ON DELETE CASCADE,
  user_id         UUID REFERENCES users(id) ON DELETE CASCADE,

  role            TEXT NOT NULL CHECK (role IN ('user','ai')),
  content         TEXT NOT NULL,

  has_error       BOOLEAN,
  corrected_text  TEXT,
  error_type      TEXT,
  score           INTEGER,

  created_at      TIMESTAMPTZ DEFAULT NOW()
);

-- ── USER ERRORS (AI memory) ──────────────────────────────────────
CREATE TABLE IF NOT EXISTS user_errors (
  id                UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id           UUID REFERENCES users(id) ON DELETE CASCADE,
  conversation_id   UUID REFERENCES conversations(id) ON DELETE SET NULL,

  original_text     TEXT NOT NULL,
  corrected_text    TEXT NOT NULL,
  error_type        TEXT NOT NULL,
  error_explanation TEXT,
  context_scenario  TEXT,
  context_module    TEXT,

  times_seen        INTEGER DEFAULT 1,
  times_correct     INTEGER DEFAULT 0,
  last_reviewed     TIMESTAMPTZ DEFAULT NOW(),
  next_review       TIMESTAMPTZ DEFAULT NOW() + INTERVAL '1 day',
  mastered          BOOLEAN DEFAULT FALSE,

  created_at        TIMESTAMPTZ DEFAULT NOW()
);

-- ── WORDS LEARNED ────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS user_words (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id         UUID REFERENCES users(id) ON DELETE CASCADE,

  word            TEXT NOT NULL,
  translation     TEXT,
  context_phrase  TEXT,
  module_id       TEXT,

  times_seen      INTEGER DEFAULT 1,
  mastery_level   INTEGER DEFAULT 0,

  created_at      TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, word)
);

-- ── DAILY ACTIVITY (for streaks + heatmap) ──────────────────────
CREATE TABLE IF NOT EXISTS daily_activity (
  user_id         UUID REFERENCES users(id) ON DELETE CASCADE,
  date            DATE NOT NULL,

  conversations   INTEGER DEFAULT 0,
  xp_earned       INTEGER DEFAULT 0,
  minutes_studied INTEGER DEFAULT 0,
  words_learned   INTEGER DEFAULT 0,

  PRIMARY KEY (user_id, date)
);

-- ── INDEXES ───────────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_conversations_user ON conversations(user_id);
CREATE INDEX IF NOT EXISTS idx_messages_conversation ON messages(conversation_id);
CREATE INDEX IF NOT EXISTS idx_errors_user_review ON user_errors(user_id, next_review);
CREATE INDEX IF NOT EXISTS idx_words_user ON user_words(user_id);
CREATE INDEX IF NOT EXISTS idx_activity_user_date ON daily_activity(user_id, date DESC);
CREATE INDEX IF NOT EXISTS idx_sessions_token ON sessions(token);

-- ── HELPER FUNCTION: record_daily_activity ───────────────────────
CREATE OR REPLACE FUNCTION record_daily_activity(
  p_user_id UUID, p_conversations INT DEFAULT 0, p_xp INT DEFAULT 0,
  p_minutes INT DEFAULT 0, p_words INT DEFAULT 0
) RETURNS VOID AS $$
BEGIN
  INSERT INTO daily_activity (user_id, date, conversations, xp_earned, minutes_studied, words_learned)
  VALUES (p_user_id, CURRENT_DATE, p_conversations, p_xp, p_minutes, p_words)
  ON CONFLICT (user_id, date) DO UPDATE SET
    conversations = daily_activity.conversations + p_conversations,
    xp_earned = daily_activity.xp_earned + p_xp,
    minutes_studied = daily_activity.minutes_studied + p_minutes,
    words_learned = daily_activity.words_learned + p_words;
END;
$$ LANGUAGE plpgsql;
