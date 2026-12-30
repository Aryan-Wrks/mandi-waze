# Mandi Waze — 10-Day Build & GitHub Commit Plan

| Day | Focus | Target Deliverable | Commit Message |
| :--- | :--- | :--- | :--- |
| **Day 01** | Audit & Repo Setup | Git init, folder structure, `.gitignore`, `.env.example`, `requirements.txt`, `README.md`, roadmap | `chore(init): initialize Mandi Waze structure, env template, and README` |
| **Day 02** | Backend, Supabase & Multi-Page Shell | FastAPI scaffold (`/api/health`), `supabase/schema.sql` with RLS, Supabase client with guest fallback, farm-theme CSS & 6-page HTML shell (Home, Calculator, Alerts, Why Unique, Future Lab, Account) | `feat(backend): scaffold FastAPI app, Supabase schema, and multi-page farm UI shell` |
| **Day 03** | Historical Dataset | 12 Maharashtra soybean mandis (28 Nov 2016 prototype panel + multi-day history), `/api/mandis`, `/api/prices`, `/api/models`, Home & Uniqueness pages populated | `feat(data): add 12-mandi historical soybean demo dataset and API endpoints` |
| **Day 04** | Profit Calculator & Map | Location, date, quantity, vehicle presets (Tractor/Pickup/Truck), loading/unloading/commission/other fees, interactive 12-mandi SVG pilot map | `feat(ui): build farmer profit calculator, vehicle presets, and 12-mandi pilot map` |
| **Day 05** | Net-Return Ranking | `/api/forecast` & `/api/rank`, net vs headline ranking flip, Mandi A vs B comparison, waterfall cost breakdown | `feat(ranking): implement net-return ranking engine and Mandi A vs B comparison` |
| **Day 06** | Honest Uncertainty & Sell/Wait Lab | Quote-age badges, wider 80% range bars, chance-best %, model selector, plain "why" panel, experimental **Smart Sell Now / Wait / Review** signal | `feat(uncertainty): add 80% range bars, quote age, why panel, and sell-or-wait prototype` |
| **Day 07** | Alerts, i18n & Voice Assistant | `/api/alerts` 3%+ shockwave radar, full English / मराठी / हिंदी translation, browser **Voice Assistant** (ask + read aloud with text fallback) | `feat(i18n-voice): add 3% shockwave radar, EN/MR/HI UI, and voice assistant demo` |
| **Day 08** | Auth & Guest Mode | Supabase sign-up/sign-in/sign-out, Guest demo mode, save/reload farm cost scenarios | `feat(auth): integrate Supabase auth, guest demo mode, and saved scenarios` |
| **Day 09** | Mobile & Polish | Responsive cards, sticky summary pill, loading/empty/error states, Uniqueness & Proof benchmark charts + Roadmap honesty notes | `feat(ux): polish mobile layout, loading/empty/error states, and benchmark view` |
| **Day 10** | QA & Deployment | `pytest` API tests, desktop/mobile E2E checks, bug fixes, `docs/DEPLOY.md` | `chore(release): add API tests, polish demo flow, and deployment guide` |
