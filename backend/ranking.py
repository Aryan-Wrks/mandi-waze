"""Net-return ranking & forecast engine for Mandi Waze (Day 05).

Computes take-home net return per quintal after editable transport, handling,
commission, and other fees — keeping historical uncertainty metadata visible.
"""

from __future__ import annotations

import math
from typing import Any

from .data_store import data_store

VALID_SORTS = {"net", "headline", "distance"}
VALID_MODELS = {"latest", "ridge_plus", "xgboost"}


def _softmax_chances(scores: list[float], temperature: float = 42.0) -> list[int]:
    if not scores:
        return []
    max_score = max(scores)
    exps = [math.exp((s - max_score) / temperature) for s in scores]
    total = sum(exps) or 1.0
    raw = [max(1, round((e / total) * 100)) for e in exps]
    return raw


def compute_ranking(
    home_mandi_id: str = "parbhani",
    obs_date: str = "2016-11-28",
    quantity_q: float = 100.0,
    transport_per_q_km: float = 0.25,
    handling_per_q: float = 10.0,
    commission_pct: float = 1.0,
    other_per_q: float = 0.0,
    sort_by: str = "net",
    model: str = "ridge_plus",
) -> dict[str, Any]:
    home_id = home_mandi_id.lower()
    if not data_store.get_mandi(home_id):
        raise ValueError(f"Unknown home mandi: {home_mandi_id}")

    sort_key = sort_by if sort_by in VALID_SORTS else "net"
    model_key = model if model in VALID_MODELS else "ridge_plus"
    qty = max(0.0, float(quantity_q))
    t_rate = max(0.0, float(transport_per_q_km))
    handling = max(0.0, float(handling_per_q))
    comm_pct = max(0.0, float(commission_pct))
    other = max(0.0, float(other_per_q))

    rows = data_store.get_prices(obs_date=obs_date)
    if not rows:
        return {
            "is_live_data": False,
            "data_source": data_store.metadata["data_source"],
            "obs_date": obs_date,
            "home_mandi_id": home_id,
            "count": 0,
            "available_dates": data_store.dates,
            "results": [],
            "message": f"No historical demo quotes available for {obs_date}.",
        }

    items: list[dict[str, Any]] = []
    for r in rows:
        mid = r["mandi_id"]
        mandi = data_store.get_mandi(mid) or {}
        headline = float(r["price_rs_per_q"])
        dist_km = data_store.distance_km(home_id, mid)

        transport_cost = round(dist_km * t_rate, 2)
        handling_cost = round(handling, 2)
        other_cost = round(other, 2)
        comm_cost = round(headline * (comm_pct / 100.0), 2)
        total_cost = round(transport_cost + handling_cost + other_cost + comm_cost, 2)
        net_q = round(headline - total_cost, 2)

        age_days = int(r.get("quote_age_days", 0))
        base_half = float(r.get("range_half_width", 75.0))
        # Modest uncertainty tightening note for ML models; older quotes widen
        model_spread_adj = -3.0 if model_key == "xgboost" else (-1.5 if model_key == "ridge_plus" else 0.0)
        range_half = max(55.0, round(base_half + model_spread_adj, 1))

        # Keep forecast point estimate conservative (matching slide 5: modest lift)
        next_day_pct = r.get("next_day_pct_est")
        forecast_shift = 0.0
        if model_key in {"ridge_plus", "xgboost"} and next_day_pct is not None:
            weight = 0.12 if model_key == "ridge_plus" else 0.18
            forecast_shift = headline * (float(next_day_pct) / 100.0) * weight

        score = net_q + forecast_shift
        items.append(
            {
                "mandi_id": mid,
                "mandi_name": mandi.get("name", mid),
                "name_mr": mandi.get("name_mr", mid),
                "name_hi": mandi.get("name_hi", mid),
                "cluster": mandi.get("cluster", ""),
                "is_home": mid == home_id,
                "is_prototype_core": bool(mandi.get("is_prototype_core", False)),
                "obs_date": r["obs_date"],
                "quote_age_days": age_days,
                "distance_km": dist_km,
                "headline_price_rs_per_q": headline,
                "transport_cost_rs_per_q": transport_cost,
                "handling_cost_rs_per_q": handling_cost,
                "other_cost_rs_per_q": other_cost,
                "commission_cost_rs_per_q": comm_cost,
                "total_cost_rs_per_q": total_cost,
                "net_return_rs_per_q": net_q,
                "total_load_net_rs": round(net_q * qty, 2),
                "total_load_cost_rs": round(total_cost * qty, 2),
                "range_half_width": range_half,
                "range_low_rs_per_q": round(net_q - range_half, 1),
                "range_high_rs_per_q": round(net_q + range_half, 1),
                "next_day_pct_est": next_day_pct,
                "arrivals_tonnes": r.get("arrivals_tonnes"),
                "_score": score,
            }
        )

    # Chance-best approximation from net return + uncertainty spread
    chances = _softmax_chances([it["_score"] for it in items])
    for it, ch in zip(items, chances):
        it["chance_best_pct"] = ch

    # Compute ranks under Net Return vs Headline Price to highlight flips
    by_net = sorted(items, key=lambda x: (-x["net_return_rs_per_q"], x["distance_km"]))
    by_headline = sorted(items, key=lambda x: (-x["headline_price_rs_per_q"], x["distance_km"]))
    net_rank_map = {it["mandi_id"]: idx + 1 for idx, it in enumerate(by_net)}
    hl_rank_map = {it["mandi_id"]: idx + 1 for idx, it in enumerate(by_headline)}

    home_item = next((it for it in items if it["is_home"]), by_net[-1])
    home_net = home_item["net_return_rs_per_q"]

    for it in items:
        it["rank_by_net"] = net_rank_map[it["mandi_id"]]
        it["rank_by_headline"] = hl_rank_map[it["mandi_id"]]
        # Positive rank_delta means mandi moved UP when ranked by net return
        it["rank_delta"] = it["rank_by_headline"] - it["rank_by_net"]
        it["gain_vs_home_rs_per_q"] = round(it["net_return_rs_per_q"] - home_net, 2)
        it["gain_vs_home_load_rs"] = round(it["gain_vs_home_rs_per_q"] * qty, 2)
        it.pop("_score", None)

    if sort_key == "headline":
        ordered = sorted(items, key=lambda x: (-x["headline_price_rs_per_q"], x["distance_km"]))
    elif sort_key == "distance":
        ordered = sorted(items, key=lambda x: (x["distance_km"], -x["net_return_rs_per_q"]))
    else:
        ordered = sorted(items, key=lambda x: (-x["net_return_rs_per_q"], x["distance_km"]))

    best_net = by_net[0]
    best_headline = by_headline[0]
    ranking_flipped = best_net["mandi_id"] != best_headline["mandi_id"]

    return {
        "is_live_data": False,
        "data_source": data_store.metadata["data_source"],
        "obs_date": obs_date,
        "home_mandi_id": home_id,
        "home_mandi_name": home_item["mandi_name"],
        "sort_by": sort_key,
        "model": model_key,
        "assumptions": {
            "quantity_q": qty,
            "transport_per_q_km": t_rate,
            "handling_per_q": handling,
            "commission_pct": comm_pct,
            "other_per_q": other,
        },
        "best_by_net": best_net,
        "best_by_headline": best_headline,
        "home_mandi": home_item,
        "ranking_flipped": ranking_flipped,
        "count": len(ordered),
        "results": ordered,
    }
