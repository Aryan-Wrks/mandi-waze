# Mandi Waze — 10-Day Build & GitHub Commit Plan

| Day | Focus | Target Deliverable | Commit Message |
| :--- | :--- | :--- | :--- |
| **Day 01** | Audit & Repo Setup | Git init, folder structure, `.gitignore`, `.env.example`, `requirements.txt`, `README.md`, roadmap | `chore(init): initialize Mandi Waze structure, env template, and README` |
| **Day 02** | Backend & Supabase | FastAPI scaffold (`/api/health`), `supabase/schema.sql` with RLS, Supabase client with guest fallback, base UI shell | `feat(backend): scaffold FastAPI app, Supabase schema, and base UI shell` |
| **Day 03** | Historical Dataset | 12 Maharashtra soybean mandis (28 Nov 2016 prototype panel + multi-day history), `/api/mandis`, `/api/prices`, `/api/models` | `feat(data): add 12-mandi historical soybean demo dataset and API endpoints` |
| **Day 04** | Calculator & Map | Location, date, quantity, editable cost inputs, vehicle presets, interactive 12-mandi SVG pilot map | `feat(ui): build location/cost calculator and interactive 12-mandi pilot map` |
| **Day 05** | Net-Return Ranking | `/api/forecast` & `/api/rank`, net vs headline ranking flip, Mandi A vs B comparison, waterfall breakdown | `feat(ranking): implement net-return ranking engine and Mandi A vs B comparison` |
| **Day 06** | Honest Uncertainty | Quote-age badges, wider 80% forecast range bars, chance-best %, model selector, plain-language "why" panel | `feat(uncertainty): add quote-age badges, 80% range bars, chance-best, and why panel` |
| **Day 07** | Alerts & i18n | `/api/alerts` 3%+ shockwave radar + English / मराठी / हिंदी complete translation & Devanagari polish | `feat(i18n-alerts): add 3% shockwave radar and EN/MR/HI multilingual explanations` |
| **Day 08** | Auth & Guest Mode | Supabase sign-up/sign-in/sign-out, Guest demo mode, save/reload farm cost scenarios | `feat(auth): integrate Supabase auth, guest demo mode, and saved scenarios` |
| **Day 09** | Mobile & Polish | Responsive cards, sticky summary pill, loading/empty/error states, benchmark/proof drawer | `feat(ux): polish mobile layout, loading/empty/error states, and benchmark view` |
| **Day 10** | QA & Deployment | `pytest` API tests, desktop/mobile E2E checks, bug fixes, `docs/DEPLOY.md` | `chore(release): add API tests, polish demo flow, and deployment guide` |
