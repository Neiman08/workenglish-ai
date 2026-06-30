import { useState, useEffect } from 'react';
import { T } from './styles/tokens.js';
import { auth as authApi, stats as statsApi, token as tokenStore } from './lib/api.js';

import AuthScreen from './screens/AuthScreen.jsx';
import OnboardingStep1 from './screens/OnboardingStep1.jsx';
import OnboardingStep2 from './screens/OnboardingStep2.jsx';
import OnboardingStep3 from './screens/OnboardingStep3.jsx';
import OnboardingResult from './screens/OnboardingResult.jsx';
import DashboardScreen from './screens/DashboardScreen.jsx';
import ConversationScreen from './screens/ConversationScreen.jsx';
import CitizenshipScreen from './screens/CitizenshipScreen.jsx';
import SkillsScreen from './screens/SkillsScreen.jsx';
import FreePracticeScreen from './screens/FreePracticeScreen.jsx';
import CertificateScreen from './screens/CertificateScreen.jsx';
import BottomNav from './components/BottomNav.jsx';
import { PlaceholderScreen, CategoryScreen, ModuleScreen, ProfileScreen } from './screens/PlaceholderScreens.jsx';
import PracticeModeSelectorScreen from './screens/PracticeModeSelectorScreen.jsx';

const CATEGORIES = [
  { id: 'vida_diaria', label: 'Vida diaria', emoji: '🏡', g: 'linear-gradient(135deg,#0c4a6e,#0ea5e9)' },
  { id: 'trabajo',     label: 'Trabajo',      emoji: '💼', g: 'linear-gradient(135deg,#3b0764,#7c3aed)' },
  { id: 'viajes',      label: 'Viajes',        emoji: '✈️', g: 'linear-gradient(135deg,#78350f,#f59e0b)' },
  { id: 'relaciones',  label: 'Relaciones',    emoji: '❤️', g: 'linear-gradient(135deg,#831843,#ec4899)' },
  { id: 'ciudadania',  label: 'Ciudadanía',    emoji: '🗽', g: 'linear-gradient(135deg,#881337,#f43f5e)' },
  { id: 'inmigracion', label: 'Inmigración',   emoji: '🛂', g: 'linear-gradient(135deg,#4c1d95,#8b5cf6)' },
];

export default function App() {
  const [phase, setPhase] = useState('loading');
  const [user, setUser] = useState(null);
  const [dashData, setDashData] = useState(null);
  const [levelResult, setLevelResult] = useState(null);
  const [onboardingGoal, setOnboardingGoal] = useState(null);

  const [screen, setScreen] = useState('dashboard');
  const [screenParams, setScreenParams] = useState({});

  useEffect(() => {
    const t = tokenStore.get();
    if (!t) { setPhase('auth'); return; }
    authApi.me().then(d => {
      setUser(d.user);
      if (!d.user.onboarding_done) { setPhase('onboarding1'); return; }
      setPhase('app');
      loadDash();
    }).catch(() => { tokenStore.clear(); setPhase('auth'); });
  }, []);

  async function loadDash() {
    try { const d = await statsApi.dashboard(); setDashData(d); } catch { /* no db yet */ }
  }

  function navigate(to, params = {}) {
    setScreen(to);
    setScreenParams(params);
    window.scrollTo(0, 0);
    // Refresh dashboard stats when returning to main screens after a session
    if (to === 'dashboard' || to === 'progress') loadDash();
  }

  function handleAuth(u, isNewUser) {
    setUser(u);
    setPhase(isNewUser ? 'onboarding1' : 'app');
    if (!isNewUser) loadDash();
  }

  async function handleStep1Next({ nativeLanguage, country }) {
    await authApi.updateProfile({ country }).catch(() => {});
    setUser(u => ({ ...u, native_language: nativeLanguage, country }));
    setPhase('onboarding2');
  }

  async function handleStep2Next(goalId) {
    setOnboardingGoal(goalId);
    await authApi.setOnboardingGoal(goalId).catch(() => {});
    setPhase('onboarding3');
  }

  async function handleStep3Complete(result) {
    setLevelResult(result);
    await authApi.completeOnboarding({
      level: result.level, levelScore: result.overallScore, levelBreakdown: result.breakdown,
    }).catch(() => {});
    setUser(u => ({ ...u, level: result.level, main_goal: onboardingGoal, onboarding_done: true }));
    setPhase('onboardingResult');
  }

  function handleOnboardingFinish() {
    setPhase('app');
    loadDash();
  }

  function handleLogout() {
    tokenStore.clear();
    setUser(null);
    setPhase('auth');
  }

  const appStyle = {
    maxWidth: 430,
    margin: '0 auto',
    minHeight: '100vh',
    position: 'relative',
  };

  if (phase === 'loading') return (
    <div style={{ ...appStyle, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ fontSize: 60 }}>🗽</div>
    </div>
  );

  if (phase === 'auth') return <div style={appStyle}><AuthScreen onAuth={handleAuth} /></div>;
  if (phase === 'onboarding1') return <div style={appStyle}><OnboardingStep1 user={user} onNext={handleStep1Next} /></div>;
  if (phase === 'onboarding2') return <div style={appStyle}><OnboardingStep2 onNext={handleStep2Next} onBack={() => setPhase('onboarding1')} /></div>;
  if (phase === 'onboarding3') return <div style={appStyle}><OnboardingStep3 onComplete={handleStep3Complete} onBack={() => setPhase('onboarding2')} /></div>;
  if (phase === 'onboardingResult') return <div style={appStyle}><OnboardingResult result={levelResult} onContinue={handleOnboardingFinish} /></div>;

  // phase === 'app'
  const mainTabs = ['dashboard', 'learn', 'conversations', 'progress', 'profile'];
  const activeTab = mainTabs.includes(screen) ? screen : 'dashboard';

  // Full-screen routes (no BottomNav)
  if (screen === 'practice-mode') {
    return (
      <div style={appStyle}>
        <PracticeModeSelectorScreen
          module={screenParams.module}
          scenario={screenParams.scenario}
          cat={screenParams.cat}
          navigate={navigate}
        />
      </div>
    );
  }

  if (screen === 'conversation') {
    return (
      <div style={appStyle}>
        <ConversationScreen
          module={screenParams.module}
          scenario={screenParams.scenario}
          cat={screenParams.cat}
          mode={screenParams.mode || 'reallife'}
          navigate={navigate}
        />
      </div>
    );
  }

  if (screen === 'certificate') {
    return (
      <div style={appStyle}>
        <CertificateScreen
          module={screenParams.module}
          user={user}
          score={screenParams.score}
          navigate={navigate}
        />
      </div>
    );
  }

  const renderScreen = () => {
    switch (screen) {
      case 'dashboard':
        return <DashboardScreen user={user} dashData={dashData} navigate={navigate} />;

      case 'learn':
        return (
          <main className="app-shell page safe-bottom">
            <header style={{ marginBottom: 22 }}>
              <h1 className="h2">📖 Aprender</h1>
              <p className="muted small" style={{ marginTop: 4, marginBottom: 0 }}>Elige qué habilidad practicar hoy</p>
            </header>

            {/* Featured — Trabajo */}
            <button onClick={() => navigate('category', { cat: CATEGORIES.find(c => c.id === 'trabajo') })}
              className="card-hover"
              style={{ width: '100%', background: 'linear-gradient(135deg,#3b0764,#7c3aed)', borderRadius: 22,
                padding: '20px', marginBottom: 14, border: 'none', color: 'white', textAlign: 'left',
                boxShadow: '0 10px 32px rgba(124,77,255,0.3)', display: 'flex', alignItems: 'center', gap: 16 }}>
              <div style={{ fontSize: 52 }}>💼</div>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 9, fontWeight: 800, color: 'rgba(255,255,255,.6)', letterSpacing: 1, marginBottom: 3 }}>MÁS POPULAR</div>
                <div style={{ fontWeight: 900, fontSize: 20 }}>Trabajo</div>
                <div style={{ fontSize: 12, opacity: 0.75, marginTop: 3 }}>Uber, restaurante, seguros, hotel y más</div>
              </div>
              <div style={{ fontSize: 22, opacity: 0.6 }}>›</div>
            </button>

            <div className="grid-2">
              {CATEGORIES.filter(c => c.id !== 'trabajo').map(cat => (
                <button key={cat.id} onClick={() => navigate(cat.id === 'ciudadania' ? 'citizenship' : 'category', { cat })}
                  className="card-hover"
                  style={{ background: cat.g, borderRadius: 20, padding: '16px 14px', border: 'none',
                    minHeight: 92, textAlign: 'left', color: 'white', display: 'flex', flexDirection: 'column',
                    justifyContent: 'space-between', boxShadow: '0 6px 18px rgba(0,0,0,.3)' }}>
                  <div style={{ fontSize: 28 }}>{cat.emoji}</div>
                  <strong style={{ fontSize: 13, fontWeight: 800 }}>{cat.label}</strong>
                </button>
              ))}
            </div>
          </main>
        );

      case 'conversations':
        return (
          <main className="app-shell page safe-bottom">
            <header style={{ marginBottom: 22 }}>
              <h1 className="h2">💬 Practicar</h1>
              <p className="muted small" style={{ marginTop: 4, marginBottom: 0 }}>Elige cómo quieres practicar hoy</p>
            </header>

            {/* Modo libre hero */}
            <button onClick={() => navigate('free-practice')}
              className="premium-card card-hover"
              style={{ width: '100%', padding: '20px', marginBottom: 18, border: '1px solid rgba(124,77,255,.35)',
                background: 'linear-gradient(135deg,rgba(124,77,255,.22),rgba(59,130,246,.12))',
                textAlign: 'left', color: 'white', display: 'flex', alignItems: 'center', gap: 16 }}>
              <div style={{ width: 58, height: 58, borderRadius: 18, flexShrink: 0,
                background: 'rgba(124,77,255,.3)', border: '1px solid rgba(124,77,255,.5)',
                display: 'grid', placeItems: 'center', fontSize: 32 }}>🎭</div>
              <div style={{ flex: 1 }}>
                <strong style={{ fontSize: 17, fontWeight: 900 }}>Modo libre</strong>
                <div className="muted small" style={{ marginTop: 3, lineHeight: 1.4 }}>Describe cualquier situación — la IA crea tu conversación</div>
              </div>
              <div style={{ fontSize: 22, color: '#a78bfa' }}>›</div>
            </button>

            <div style={{ fontSize: 10, fontWeight: 800, color: 'var(--muted)', letterSpacing: 0.8, marginBottom: 12 }}>CATEGORÍAS</div>
            <div className="grid-2">
              {CATEGORIES.map(cat => (
                <button key={cat.id} onClick={() => navigate(cat.id === 'ciudadania' ? 'citizenship' : 'category', { cat })}
                  className="card-hover"
                  style={{ background: cat.g, borderRadius: 20, padding: '16px 14px', border: 'none',
                    minHeight: 86, textAlign: 'left', color: 'white', display: 'flex', flexDirection: 'column',
                    justifyContent: 'space-between', boxShadow: '0 6px 18px rgba(0,0,0,.28)' }}>
                  <div style={{ fontSize: 26 }}>{cat.emoji}</div>
                  <strong style={{ fontSize: 13, fontWeight: 800 }}>{cat.label}</strong>
                </button>
              ))}
            </div>
          </main>
        );

      case 'progress': {
        const pStats = dashData?.stats;
        const pXP = pStats?.xp_total || 0;
        const pConvs = pStats?.conversations_total || 0;
        const pStreak = pStats?.streak_days || 0;
        const pAvg = pStats?.avg_score;
        return (
          <main className="app-shell page safe-bottom">
            <header style={{ marginBottom: 22 }}>
              <h1 className="h2">📊 Mi progreso</h1>
              <p className="muted small" style={{ marginTop: 4, marginBottom: 0 }}>Tu evolución en inglés</p>
            </header>

            <div className="grid-2" style={{ marginBottom: 14 }}>
              {[
                { label: 'puntos ganados',      val: pXP,                                                emoji: '⭐', c: '#facc15' },
                { label: 'sesiones completadas', val: pConvs,                                             emoji: '💬', c: '#60a5fa' },
                { label: 'días consecutivos',   val: `${pStreak} día${pStreak !== 1 ? 's' : ''}`,        emoji: '🔥', c: '#fb923c' },
                { label: 'score general',        val: pAvg ? `${pAvg}%` : '—',                           emoji: '📈', c: '#72e06a' },
              ].map(s => (
                <div key={s.label} className="premium-card" style={{ padding: '18px 14px', textAlign: 'center' }}>
                  <div style={{ fontSize: 28, marginBottom: 6 }}>{s.emoji}</div>
                  <div style={{ fontSize: 24, fontWeight: 900, color: s.c, lineHeight: 1 }}>{s.val}</div>
                  <div className="small muted" style={{ marginTop: 4, lineHeight: 1.3 }}>{s.label}</div>
                </div>
              ))}
            </div>

            {[
              { label: 'Mapa de habilidades', sub: 'Listening · Gramática · Pronunciación', emoji: '📊', color: '#7c4dff', screen: 'skills' },
              { label: 'Modo libre',           sub: 'Practica cualquier situación real',     emoji: '🎭', color: '#60a5fa', screen: 'free-practice' },
            ].map(item => (
              <button key={item.label} onClick={() => navigate(item.screen)}
                className="premium-card card-hover"
                style={{ width: '100%', padding: '16px', color: 'white', textAlign: 'left',
                  display: 'flex', alignItems: 'center', gap: 14, marginBottom: 12 }}>
                <div style={{ width: 50, height: 50, borderRadius: 16,
                  background: item.color + '22', border: `1px solid ${item.color}33`,
                  display: 'grid', placeItems: 'center', fontSize: 26, flexShrink: 0 }}>
                  {item.emoji}
                </div>
                <div style={{ flex: 1 }}>
                  <strong style={{ fontSize: 15, fontWeight: 800 }}>{item.label}</strong>
                  <div className="muted small" style={{ marginTop: 2 }}>{item.sub}</div>
                </div>
                <div style={{ fontSize: 18, color: 'var(--muted)' }}>›</div>
              </button>
            ))}
          </main>
        );
      }

      case 'profile':
        return <ProfileScreen user={user} dashData={dashData} onLogout={handleLogout} />;

      case 'skills':
        return <SkillsScreen dashData={dashData} navigate={navigate} />;

      case 'free-practice':
        return <FreePracticeScreen user={user} navigate={navigate} />;

      case 'category':
        if (screenParams.cat?.id === 'ciudadania') {
          return <CitizenshipScreen navigate={navigate} />;
        }
        return <CategoryScreen cat={screenParams.cat} navigate={navigate} />;

      case 'module':
        return <ModuleScreen module={screenParams.module} cat={screenParams.cat} navigate={navigate} />;

      default:
        return <DashboardScreen user={user} dashData={dashData} navigate={navigate} />;
    }
  };

  return (
    <div style={appStyle}>
      <div style={{ minHeight: '100vh', overflowY: 'auto' }}>{renderScreen()}</div>
      <BottomNav active={activeTab} onNavigate={navigate} />
    </div>
  );
}
