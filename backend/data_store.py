"""In-memory loader and presentation benchmark data for Mandi Waze (Day 03)."""

from __future__ import annotations

import json
import math
from typing import Any

from .config import DATA_DIR

MANDIS_PATH = DATA_DIR / "mandis.json"
PRICES_PATH = DATA_DIR / "historical_prices_demo.json"

# Exact walk-forward model benchmarks from presentation slide 3
# Window: Jan 2015 - Jun 2017 (n = 2,996 rows), Naive MAE = 1.475%
MODEL_BENCHMARKS: dict[str, Any] = {
    "evaluation_window": "Jan 2015 – Jun 2017",
    "sample_size": 2996,
    "baseline_model": "No change (naive)",
    "naive_mae_pct": 1.475,
    "honest_note": (
        "Walk-forward evaluation on past outcomes only. Original Ridge is no better "
        "than no-change; best model (XGBoost) cuts error by a modest 3.7%."
    ),
    "models": [
        {"id": "naive", "name": "No change (naive)", "mae_pct": 1.475, "error_cut_pct": 0.0, "available_in_ui": True},
        {"id": "ridge_orig", "name": "Ridge (orig.)", "mae_pct": 1.471, "error_cut_pct": 0.3, "available_in_ui": False},
        {"id": "ridge_plus", "name": "Ridge+", "mae_pct": 1.440, "error_cut_pct": 2.4, "available_in_ui": True},
        {"id": "extratrees", "name": "ExtraTrees", "mae_pct": 1.432, "error_cut_pct": 3.0, "available_in_ui": False},
        {"id": "lightgbm", "name": "LightGBM", "mae_pct": 1.428, "error_cut_pct": 3.2, "available_in_ui": False},
        {"id": "xgboost", "name": "XGBoost", "mae_pct": 1.421, "error_cut_pct": 3.7, "available_in_ui": True},
    ],
}

# Exact backtest & feasibility metrics from presentation slides 4 & 5
BACKTEST_SUMMARY: dict[str, Any] = {
    "is_guarantee": False,
    "data_window": "2008 – June 2017",
    "observations_approx": 19900,
    "mandis_count": 12,
    "same_day_quote_pct": 48,
    "interval_coverage_pct": 83,
    "interval_target_pct": 80,
    "interval_scored_rows": 6068,
    "interval_fit_window": "2008–2014",
    "interval_score_window": "2015–2017",
    "avg_gain_vs_nearest_rs_per_q": 54,
    "avg_gain_ci_95": [50, 58],
    "backtest_farmer_days": 3061,
    "transport_sensitivity": {
        "low_rate_rs_per_q_km": 0.15,
        "default_rate_rs_per_q_km": 0.25,
        "high_rate_rs_per_q_km": 0.35,
        "gain_range_rs_per_q": [46, 62],
    },
    "forecast_eligible_subset": {
        "sample_size": 1785,
        "latest_price_gain_rs_per_q": 56.1,
        "ridge_plus_gain_rs_per_q": 57.5,
        "xgboost_gain_rs_per_q": 57.7,
        "hindsight_optimal_gain_rs_per_q": 72.1,
        "note": "ML forecasts add only ₹1.4–₹1.7/q over latest-price ranking.",
    },
    "disclaimer": (
        "Historical backtest result on past Agmarknet soybean data (2008–June 2017). "
        "Not a live price feed and not a guarantee of individual farmer profit."
    ),
}


def haversine_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    r = 6371.0
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dp = math.radians(lat2 - lat1)
    dl = math.radians(lon2 - lon1)
    a = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 2 * r * math.asin(math.sqrt(a))


class DataStore:
    def __init__(self) -> None:
        self.mandis: list[dict[str, Any]] = json.loads(MANDIS_PATH.read_text(encoding="utf-8"))
        self.mandi_by_id: dict[str, dict[str, Any]] = {m["id"]: m for m in self.mandis}

        raw_prices = json.loads(PRICES_PATH.read_text(encoding="utf-8"))
        self.metadata: dict[str, Any] = raw_prices["metadata"]
        self.dates: list[str] = raw_prices["dates"]
        self.records: list[dict[str, Any]] = raw_prices["records"]

    def list_mandis(self) -> list[dict[str, Any]]:
        return self.mandis

    def get_mandi(self, mandi_id: str) -> dict[str, Any] | None:
        return self.mandi_by_id.get(mandi_id.lower())

    def distance_km(self, from_id: str, to_id: str) -> int:
        f_id, t_id = from_id.lower(), to_id.lower()
        if f_id == t_id:
            return 0
        # Preserve exact presentation distances from Parbhani (slide 3)
        if f_id == "parbhani" and t_id in self.mandi_by_id:
            return int(self.mandi_by_id[t_id]["dist_from_parbhani_km"])
        if t_id == "parbhani" and f_id in self.mandi_by_id:
            return int(self.mandi_by_id[f_id]["dist_from_parbhani_km"])

        m1, m2 = self.mandi_by_id.get(f_id), self.mandi_by_id.get(t_id)
        if not m1 or not m2:
            return 0
        # Approximate road factor ~1.22x straight-line distance
        return int(round(haversine_km(m1["lat"], m1["lon"], m2["lat"], m2["lon"]) * 1.22))

    def nearby_links(self, max_km: int = 150) -> list[dict[str, Any]]:
        links: list[dict[str, Any]] = []
        ids = list(self.mandi_by_id.keys())
        for i in range(len(ids)):
            for j in range(i + 1, len(ids)):
                d = self.distance_km(ids[i], ids[j])
                if 0 < d <= max_km:
                    links.append({"from_id": ids[i], "to_id": ids[j], "distance_km": d})
        return links

    def get_prices(
        self, obs_date: str | None = None, mandi_id: str | None = None
    ) -> list[dict[str, Any]]:
        rows = self.records
        if obs_date:
            rows = [r for r in rows if r["obs_date"] == obs_date]
        if mandi_id:
            mid = mandi_id.lower()
            rows = [r for r in rows if r["mandi_id"] == mid]

        enriched: list[dict[str, Any]] = []
        for r in rows:
            m = self.mandi_by_id.get(r["mandi_id"], {})
            enriched.append(
                {
                    **r,
                    "mandi_name": m.get("name", r["mandi_id"]),
                    "cluster": m.get("cluster"),
                    "is_prototype_core": m.get("is_prototype_core", False),
                }
            )
        return enriched


data_store = DataStore()
