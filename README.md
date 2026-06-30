# WorkEnglish AI

Plataforma premium de IA para enseñar inglés práctico a inmigrantes y trabajadores en EE.UU.
Construida desde cero siguiendo la Especificación Maestra v1.0 y el mockup aprobado.

## Estado actual de esta fase

✅ Estructura base completa (frontend + backend + DB + auth)
✅ UI base con diseño del mockup (dark mode, gradientes, bottom nav)
✅ Onboarding completo de 3 pasos:
   - Paso 1: Nombre (registro) + idioma nativo + país
   - Paso 2: Meta principal (7 opciones)
   - Paso 3: Prueba de nivel (12 preguntas: listening, grammar, vocabulary, speaking, confidence)
✅ Resultado de nivel (A0-C1) con ruta recomendada y primer módulo sugerido
✅ Dashboard principal con XP, racha, heatmap, categorías

🚧 Pendiente (próxima fase): módulos de conversación reales, chat, corrección, resultados, ciudadanía, etc.

## Stack

```
Frontend  React 18 + Vite          → :3000
Backend   Express + JWT             → :3001
Database  PostgreSQL / Supabase
AI        Anthropic Claude
```

## Setup

### 1. Base de datos (Supabase)
1. Crea un proyecto en https://supabase.com
2. Copia la connection string (Settings → Database)
3. Ejecuta `backend/db/schema.sql` en el SQL Editor

### 2. Backend
```bash
cd backend
npm install
cp .env.example .env
# Edita .env con tu ANTHROPIC_API_KEY y DATABASE_URL
npm start
# ✅ http://localhost:3001/health
```

### 3. Frontend
```bash
cd frontend
npm install
npm run dev
# ✅ http://localhost:3000
```

### 4. Flujo a probar
1. Registrarse (nombre, email, contraseña)
2. Onboarding paso 1: idioma nativo + país
3. Onboarding paso 2: elegir meta principal
4. Onboarding paso 3: responder 12 preguntas de nivel
5. Ver resultado: nivel A0-C1 + ruta recomendada
6. Llegar al Dashboard con navegación inferior funcional

## Estructura

```
backend/
├── server.js
├── routes/
│   ├── auth.js     ← register, login, onboarding/goal, onboarding/complete, me
│   ├── ai.js       ← level-test, chat, correction, start-conversation
│   └── stats.js    ← dashboard, complete-conversation
├── middleware/auth.js
└── db/
    ├── schema.sql
    └── index.js

frontend/src/
├── App.jsx                    ← controla todo el flujo: auth → onboarding → app
├── styles/tokens.js            ← design tokens (colores, goals, countries)
├── lib/api.js                  ← cliente API
├── components/
│   ├── UI.jsx                  ← Card, Btn, Pill, Ring, Bar, Heatmap, MiniChart
│   └── BottomNav.jsx
└── screens/
    ├── AuthScreen.jsx
    ├── OnboardingStep1.jsx     ← idioma + país
    ├── OnboardingStep2.jsx     ← meta principal
    ├── OnboardingStep3.jsx     ← prueba de nivel (12 preguntas)
    ├── OnboardingResult.jsx    ← nivel + ruta + módulo sugerido
    ├── DashboardScreen.jsx
    └── PlaceholderScreens.jsx  ← tabs pendientes de construir
```
