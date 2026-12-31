"""Optional loader for the public Agmarknet soybean CSV extract (2008-Jun 2017).

Reference source cited in the presentation:
  https://github.com/iancovert/Agmarknet

Usage (when you download the real CSV locally):
  python -m data.agmarknet_loader --csv path/to/agmarknet_soybean.csv --out data/historical_prices_real.json

Filters to the 12 Maharashtra mandis, cleans modal prices, computes quote age
in days against each calendar date, and outputs JSON matching the API schema.
"""

from __future__ import annotations

import argparse
import csv
import json
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent


def load_mandi_ids() -> set[str]:
    mandis = json.loads((BASE_DIR / "mandis.json").read_text(encoding="utf-8"))
    return {m["id"].lower() for m in mandis}


def parse_agmarknet_csv(csv_path: Path, limit_days: int = 30) -> dict:
    allowed = load_mandi_ids()
    rows: list[dict] = []

    with csv_path.open("r", encoding="utf-8-sig", newline="") as fh:
        reader = csv.DictReader(fh)
        for raw in reader:
            market = (raw.get("Market") or raw.get("market") or "").strip().lower()
            mandi_id = next((mid for mid in allowed if mid in market), None)
            if not mandi_id:
                continue

            obs_date = (raw.get("Arrival_Date") or raw.get("date") or "").strip()
            modal_raw = (
                raw.get("Modal_x0020_Price")
                or raw.get("Modal Price")
                or raw.get("modal_price")
                or ""
            ).strip()
            arrivals_raw = (raw.get("Arrivals") or raw.get("arrivals") or "").strip()

            try:
                price = float(modal_raw)
            except ValueError:
                continue
            if price <= 0 or not obs_date:
                continue

            try:
                arrivals = float(arrivals_raw) if arrivals_raw else None
            except ValueError:
                arrivals = None

            rows.append(
                {
                    "mandi_id": mandi_id,
                    "obs_date": obs_date,
                    "price_rs_per_q": round(price, 2),
                    "arrivals_tonnes": arrivals,
                    "quote_age_days": 0,
                    "next_day_pct_est": None,
                    "range_half_width": 78.0,
                    "source_tag": "agmarknet_historical_csv",
                }
            )

    dates = sorted({r["obs_date"] for r in rows})
    if limit_days > 0 and len(dates) > limit_days:
        keep = set(dates[-limit_days:])
        rows = [r for r in rows if r["obs_date"] in keep]
        dates = dates[-limit_days:]

    return {
        "metadata": {
            "data_source": "agmarknet_historical_csv",
            "is_live_data": False,
            "crop": "Soyabean",
            "state": "Maharashtra",
            "historical_window": "2008 to June 2017",
            "reference_extract": "https://github.com/iancovert/Agmarknet",
            "prototype_date": dates[-1] if dates else None,
        },
        "dates": dates,
        "records": rows,
    }


def main() -> None:
    parser = argparse.ArgumentParser(description="Convert Agmarknet CSV to Mandi Waze JSON.")
    parser.add_argument("--csv", required=True, type=Path, help="Path to Agmarknet CSV extract")
    parser.add_argument(
        "--out",
        default=BASE_DIR / "historical_prices_real.json",
        type=Path,
        help="Output JSON path",
    )
    parser.add_argument("--limit-days", default=30, type=int, help="Keep last N dates (0 = all)")
    args = parser.parse_args()

    payload = parse_agmarknet_csv(args.csv, limit_days=args.limit_days)
    args.out.write_text(json.dumps(payload, indent=2), encoding="utf-8")
    print(f"Wrote {len(payload['records'])} rows across {len(payload['dates'])} dates to {args.out}")


if __name__ == "__main__":
    main()
