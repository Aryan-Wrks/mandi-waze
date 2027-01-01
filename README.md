# Mandi Waze — Net Returns with Honest Uncertainty

> **Highest mandi price does not always mean highest profit:** a multi-page net-return decision tool for farmers, FPOs, and crop markets.

Built for **SCTR's PICT TechFiesta'27 International Hackathon**  
- **Problem Statement:** `AG-05` — Farm-to-Market Price Intelligence & Market Linkage  
- **Domain:** Agriculture  
- **Team ID / Name:** `DMAG476_Mellow`  
- **Repository:** [github.com/Aryan-Wrks/mandi-waze](https://github.com/Aryan-Wrks/mandi-waze)

---

## Important Honesty Disclaimer

> **Historical Demo Data Only:** Mandi Waze uses a historical **Agmarknet soybean extract (2008 to June 2017)** covering **12 Maharashtra mandis**. It does **not** serve live mandi prices, and historical backtest gains (e.g. `+₹54/quintal` average vs nearest-mandi baseline, Jan 2015–Jun 2017, `n = 3,061` farmer-days) do **not** guarantee future farmer profits.

---

## What Makes Mandi Waze Unique

| Problem Farmers Face | Typical Price Apps | Mandi Waze |
| :--- | :--- | :--- |
| Travel & handling costs are hidden | Shows highest headline price | Ranks by editable **Net Return / quintal** |
| Stale quotes look exact | Shows a single number | **Quote-age badges** + wider **80% forecast ranges** |
| Sudden price moves spread fast | Static daily tables | **Shockwave Radar** flags `≥3%` moves across 150 km links |
| Dashboards are hard to act on | English charts & jargon | Plain-language **"Why this mandi"** in **मराठी · हिंदी · English** |

---

## Website Pages (6 Dedicated Pages)

| Page | File | Purpose |
| :--- | :--- | :--- |
| **Home** | `frontend/index.html` | Farm-to-market hero, Mandi A vs Mandi B proof, 4 Uniqueness Pillars & backtest strip |
| **Calculator & Map** | `frontend/calculator.html` | Location, quantity, vehicle presets, editable costs, interactive 12-mandi pilot map, ranking, 80% range bars, quote age & *"Why this mandi"* |
| **Shockwave Alerts** | `frontend/alerts.html` | `≥3%` price-move alerts and linked mandis within 150 km |
| **Why Unique & Proof** | `frontend/insights.html` | Comparison table vs price-only apps, model MAE error-cut chart (Ridge → XGBoost), `83%` interval coverage & references |
| **Future Scope Lab** | `frontend/roadmap.html` | Working prototypes (*Sell Now or Wait*, *Voice Assistant*, *Vehicle Presets*) + clearly marked proposed extensions |
| **Account & Guest** | `frontend/account.html` | Supabase Sign Up / Sign In / Sign Out, saved scenarios & one-click **Guest Demo Mode** |

---

## Core Features + Working Prototype Enhancements

### Core Presentation Features
1. **Net-Return Ranking:** `headline price − transport − handling − commission` (editable defaults: `₹0.25/q/km`, `₹10/q` handling, `1%` commission).
2. **80% Forecast Range & Chance-Best:** Next-day price change, honest 80% range (`83%` historical coverage on 2015–17), and probability a mandi is best.
3. **Quote-Age Tracking:** Exact quote date & age badge (`today`, `1–4 d old`, `5+ d old`); older quotes get wider ranges.
4. **Shockwave Radar (`≥3%` Moves):** Highlights unusual price swings and nearby mandis within 150 km.
5. **Multilingual Explanations:** Plain-language *"Why this mandi"* in **English · मराठी · हिंदी**.
6. **Interactive 12-Mandi Pilot Map:** 150 km links, stale-quote amber rings, and dashed optimal route.
7. **Supabase Auth + Guest Demo:** Sign up, sign in, sign out, save scenarios — plus instant Guest access for judges.

### Working Future Scope Prototypes *(Experimental · Historical Demo Only)*
- **Smart "Sell Now or Wait":** Suggests `SELL NOW` / `REVIEW` / `SELL OR HOLD` using quote age, recent price move, and 80% downside range (not financial advice).
- **Farmer Vehicle Cost Presets:** One-click editable presets (`Big Truck`, `Pickup`, `Tractor`) plus loading/unloading and custom fees.
- **Voice Assistant (EN · मराठी · हिंदी):** Browser Web Speech API reads recommendations aloud with graceful text fallback.

### Honestly Still Proposed *(Not Implemented Live)*
- Real-time live **Agmarknet API feed**
- Expanding to **vegetables, additional crops, and more states**
- **FPO and APMC** field pilots (after fresh-data revalidation)

---

## Visual Theme (Farm & Crop-Market Palette)

| Role | Color | Hex |
| :--- | :--- | :--- |
| Paddy Leaf Green (Primary) | Forest agricultural green | `#1B5E32` |
| Fresh Sprout Green (Positive / Today) | Market leaf green | `#4E8F3E` |
| Sunlit Cream (Canvas) | Outdoor-readable warm base | `#FAF6EE` |
| Warm Sand (Subtle Surfaces) | Soil/grain neutral | `#F1E9D8` |
| Harvest Turmeric Gold (Routes / Stale) | Soybean & harvest accent | `#F0B429` |
| Ripe Tomato Terracotta (Alerts) | `≥3%` shock & urgent cue | `#C84B31` |

---

## Tech Stack

- **Frontend:** HTML5, CSS3, Vanilla JavaScript (6 pages, mobile-first, zero build step)
- **Backend:** Python 3, FastAPI, Uvicorn, Pydantic
- **Data & ML:** pandas, NumPy, scikit-learn (Ridge / Ridge+ / ExtraTrees), XGBoost
- **Auth & Database:** Supabase (Auth + PostgreSQL with Row-Level Security; safe guest fallback)

---

## Project Structure

```text
Mandi Waze/
├── backend/          # FastAPI app, ranking engine, forecast & alert APIs, Supabase bridge
├── frontend/         # 6-page responsive HTML/CSS/JS farm-themed dashboard
│   ├── css/          # Farm palette design tokens, layout, mobile & Devanagari styles
│   └── js/           # Shared layout, map, calculator, uncertainty, alerts, i18n, voice, auth
├── data/             # Historical demo dataset (12 Maharashtra soybean mandis) & loader
├── supabase/         # PostgreSQL schema & RLS policies
├── tests/            # Automated API & calculation tests
├── docs/             # 10-day plan and deployment guide
├── .env.example      # Environment variable template
├── requirements.txt  # Python dependencies
└── README.md
```

---

## Quick Start (Run Locally)

```powershell
# Optional: copy env template (works in guest fallback mode even with blank keys)
copy .env.example .env

# Start FastAPI server (serves both API and all 6 HTML pages)
python -m uvicorn backend.main:app --reload --host 127.0.0.1 --port 8000
```

Open:
- **Website:** `http://127.0.0.1:8000`
- **API Docs (Swagger):** `http://127.0.0.1:8000/docs`
- **Health Check:** `http://127.0.0.1:8000/api/health`

*(When you create a Supabase project, run `supabase/schema.sql` in the SQL Editor and add `SUPABASE_URL` + `SUPABASE_ANON_KEY` to `.env`.)*

---

## 10-Day Build Progress

See [`docs/DAY_WISE_PLAN.md`](docs/DAY_WISE_PLAN.md) for the complete day-by-day schedule and commit checklist.

- [x] **Day 01:** Workspace audit, repo setup, architecture, docs & env template
- [x] **Day 02:** FastAPI backend scaffold, Supabase schema & 6-page farm UI shell
- [x] **Day 03:** 12 Maharashtra soybean mandis historical demo dataset & API endpoints
- [x] **Day 04:** Farmer profit calculator, vehicle presets & interactive 12-mandi pilot map
- [ ] **Day 05:** Net-return ranking engine & Mandi A vs B comparison
- [ ] **Day 06:** Quote-age badges, 80% range bars, chance-best & *Sell Now or Wait* prototype
- [ ] **Day 07:** 3% shockwave radar, EN / मराठी / हिंदी UI & voice assistant demo
- [ ] **Day 08:** Supabase sign-up/sign-in/sign-out, guest mode & saved scenarios
- [ ] **Day 09:** Mobile polish, loading/empty/error states & uniqueness benchmark page
- [ ] **Day 10:** Automated tests, E2E QA, bug fixes & deployment guide

---

## References (from Presentation)

- Agmarknet daily mandi prices & arrivals — [agmarknet.gov.in](https://agmarknet.gov.in)
- Historical Agmarknet soybean extract (2008–2017) — [github.com/iancovert/Agmarknet](https://github.com/iancovert/Agmarknet)
- Bhardwaj et al. (2023), *Geospatial dependence in prices* — [arXiv:2304.09761](https://arxiv.org/abs/2304.09761)
- Yadav et al., NeurIPS 2019 AI for Social Good
- MIT J-WAFS (2021), *Predict-then-optimize market selection*
- ACM (2023), IIT Delhi, *AI-based Market Intelligence Systems for Farmer Collectives*
- Gneiting & Raftery (2007), *Strictly Proper Scoring Rules*
- Chen & Guestrin (2016), *XGBoost: A Scalable Tree Boosting System*
