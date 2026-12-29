# Mandi Waze — Net Returns with Honest Uncertainty

> **Highest price does not always mean highest profit:** a net-return decision tool for choosing where to sell.

Built for **SCTR's PICT TechFiesta'27 International Hackathon**  
- **Problem Statement:** `AG-05` — Farm-to-Market Price Intelligence & Market Linkage  
- **Domain:** Agriculture  
- **Team ID / Name:** `DMAG476_Mellow`

---

## Important Honesty Disclaimer

> **Historical Demo Data Only:** Mandi Waze uses a historical **Agmarknet soybean extract (2008 to June 2017)** covering **12 Maharashtra mandis**. It does **not** serve live mandi prices, and historical backtest gains (e.g. `+₹54/quintal` average vs nearest-mandi baseline, Jan 2015–Jun 2017, `n = 3,061` farmer-days) do **not** guarantee future farmer profits.

---

## Core Features (Presentation Scope)

1. **Net-Return Ranking:** Ranks mandis by `headline price − transport − handling − commission`, with editable cost assumptions (defaults: `₹0.25/q/km`, `₹10/q` handling, `1%` commission).
2. **80% Forecast Range & Chance-Best:** Shows next-day price change, honest 80% uncertainty range (calibrated to `83%` historical coverage on 2015–17), and probability a mandi is best.
3. **Quote-Age Tracking:** Displays exact quote date and age badge (`today`, `1–4 d old`, `5+ d old`). Older quotes show wider uncertainty ranges.
4. **Shockwave Radar (3%+ Moves):** Flags unusual price moves of `3%` or more in any mandi and surfaces nearby mandis within 150 km.
5. **Multilingual "Why this mandi":** Plain-language explanations in **English · मराठी · हिंदी**.
6. **Interactive Pilot Map:** 12 Maharashtra soybean mandis with 150 km links, stale-quote amber rings, and optimal dashed amber route.
7. **Supabase Auth + Guest Demo Mode:** Sign up, sign in, and sign out with saved scenarios — plus one-click Guest mode for judges.

---

## Tech Stack

- **Frontend:** HTML5, CSS3, Vanilla JavaScript (mobile-first, zero build step)
- **Backend:** Python 3, FastAPI, Uvicorn, Pydantic
- **Data & ML:** pandas, NumPy, scikit-learn (Ridge / Ridge+ / ExtraTrees), XGBoost
- **Auth & Database:** Supabase (Auth + PostgreSQL with Row-Level Security)

---

## Project Structure

```text
Mandi Waze/
├── backend/          # FastAPI app, ranking engine, forecast & alert APIs, Supabase bridge
├── frontend/         # Responsive HTML/CSS/JS web dashboard
│   ├── css/          # Design tokens, layout, mobile & Devanagari typography styles
│   └── js/           # Map, calculator, uncertainty bars, alerts, i18n, Supabase auth
├── data/             # Historical demo dataset (12 Maharashtra soybean mandis) & loader
├── supabase/         # PostgreSQL schema & RLS policies
├── tests/            # Automated API & calculation tests
├── docs/             # 10-day plan and deployment guide
├── .env.example      # Environment variable template
├── requirements.txt  # Python dependencies
└── README.md
```

---

## 10-Day Build Progress

See [`docs/DAY_WISE_PLAN.md`](docs/DAY_WISE_PLAN.md) for the complete day-by-day schedule and commit checklist.

- [x] **Day 01:** Workspace audit, repo setup, architecture, docs, and env template
- [ ] **Day 02:** FastAPI backend scaffold, Supabase schema, and base UI shell
- [ ] **Day 03:** 12 Maharashtra soybean mandis historical demo dataset & API endpoints
- [ ] **Day 04:** Farmer location/cost calculator & interactive pilot map
- [ ] **Day 05:** Net-return ranking engine & side-by-side comparison
- [ ] **Day 06:** Quote-age badges, 80% forecast ranges, chance-best & "why" panel
- [ ] **Day 07:** 3% shockwave radar & English / मराठी / हिंदी multilingual UI
- [ ] **Day 08:** Supabase sign-up/sign-in/sign-out & guest demo mode
- [ ] **Day 09:** Mobile polish, loading/empty/error states & benchmark drawer
- [ ] **Day 10:** End-to-end testing, bug fixes & deployment guide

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
