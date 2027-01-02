"""Mandi Waze — FastAPI Backend Entrypoint (Day 02 scaffold).

Serves:
- JSON health & public config endpoints
- Clean multi-page routes for the 6 farm-themed HTML pages
- Static CSS/JS assets from /css and /js
"""

from __future__ import annotations

from pathlib import Path

from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from .config import FRONTEND_DIR, settings
from .data_store import BACKTEST_SUMMARY, MODEL_BENCHMARKS, data_store
from .ranking import compute_ranking
from .supabase_client import supabase_bridge

app = FastAPI(
    title=f"{settings.app_name} API",
    description=(
        "Net Returns with Honest Uncertainty — Historical demo API "
        "(Agmarknet 2008–Jun 2017, 12 Maharashtra soybean mandis). "
        "Not live market data."
    ),
    version="0.5.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=list(settings.cors_origins) or ["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def _page_file(filename: str) -> FileResponse:
    path: Path = FRONTEND_DIR / filename
    if not path.exists():
        raise HTTPException(status_code=404, detail=f"Page not found: {filename}")
    return FileResponse(path)


# --- Core API endpoints (Day 02) ---


@app.get("/api/health", tags=["System"])
async def health_check() -> dict:
    return {
        "status": "ok",
        "app": settings.app_name,
        "version": app.version,
        "data_mode": settings.data_mode,
        "is_live_data": False,
        "default_date": settings.default_date,
        "default_home_mandi": settings.default_home_mandi,
        "supabase": supabase_bridge.status(),
    }


@app.get("/api/config", tags=["System"])
async def public_config() -> dict:
    """Safe client-side config. Never exposes service_role secrets."""
    return {
        "app_name": settings.app_name,
        "data_mode": settings.data_mode,
        "is_live_data": False,
        "historical_window": "2008 to June 2017",
        "default_date": settings.default_date,
        "default_home_mandi": settings.default_home_mandi,
        "default_costs": {
            "transport_per_q_km": 0.25,
            "handling_per_q": 10.0,
            "commission_pct": 1.0,
            "other_per_q": 0.0,
            "quantity_q": 100.0,
        },
        "supabase_configured": settings.supabase_configured,
        "supabase_url": settings.supabase_url if settings.supabase_configured else None,
        "supabase_anon_key": (
            settings.supabase_anon_key if settings.supabase_configured else None
        ),
        "supported_languages": ["en", "mr", "hi"],
        "pages": [
            {"id": "home", "path": "/", "label": "Home"},
            {"id": "calculator", "path": "/calculator", "label": "Calculator"},
            {"id": "alerts", "path": "/alerts", "label": "Alerts"},
            {"id": "insights", "path": "/insights", "label": "Why Unique"},
            {"id": "roadmap", "path": "/roadmap", "label": "Future Scope"},
            {"id": "account", "path": "/account", "label": "Account"},
        ],
    }


@app.get("/api/supabase/ping", tags=["System"])
async def supabase_ping() -> dict:
    return await supabase_bridge.ping()


# --- Historical Dataset & Benchmark APIs (Day 03) ---


@app.get("/api/mandis", tags=["Historical Data"])
async def list_mandis(max_link_km: int = Query(default=150, ge=25, le=500)) -> dict:
    """Return the 12 Maharashtra soybean mandis and nearby <= max_link_km pairs."""
    return {
        "is_live_data": False,
        "data_source": data_store.metadata["data_source"],
        "crop": data_store.metadata["crop"],
        "state": data_store.metadata["state"],
        "count": len(data_store.mandis),
        "default_home_mandi": settings.default_home_mandi.lower(),
        "mandis": data_store.list_mandis(),
        "nearby_links": data_store.nearby_links(max_km=max_link_km),
    }


@app.get("/api/prices", tags=["Historical Data"])
async def get_prices(
    obs_date: str | None = Query(
        default=None, alias="date", description="YYYY-MM-DD historical demo date"
    ),
    mandi_id: str | None = Query(
        default=None, description="Optional mandi id filter, e.g. latur"
    ),
) -> dict:
    """Return historical demo soybean prices (never live market quotes)."""
    target_date = obs_date or (None if mandi_id else settings.default_date)
    if target_date and target_date not in data_store.dates:
        return {
            "is_live_data": False,
            "metadata": data_store.metadata,
            "available_dates": data_store.dates,
            "requested_date": target_date,
            "count": 0,
            "records": [],
            "message": f"No historical demo quotes found for {target_date}.",
        }
    rows = data_store.get_prices(obs_date=target_date, mandi_id=mandi_id)
    return {
        "is_live_data": False,
        "metadata": data_store.metadata,
        "available_dates": data_store.dates,
        "requested_date": target_date,
        "mandi_id": mandi_id,
        "count": len(rows),
        "records": rows,
    }


@app.get("/api/models", tags=["Benchmarks"])
async def get_models() -> dict:
    """Return walk-forward next-day forecast benchmarks from the presentation."""
    return {
        "is_live_data": False,
        **MODEL_BENCHMARKS,
    }


@app.get("/api/backtest", tags=["Benchmarks"])
async def get_backtest() -> dict:
    """Return historical net-return backtest metrics and honest caveats."""
    return {
        "is_live_data": False,
        **BACKTEST_SUMMARY,
    }


# --- Net-Return Ranking & Forecast APIs (Day 05) ---


@app.get("/api/rank", tags=["Ranking & Forecast"])
@app.get("/api/forecast", tags=["Ranking & Forecast"])
async def rank_mandis(
    home_mandi: str = Query(default="parbhani", description="Origin mandi id"),
    obs_date: str = Query(default="2016-11-28", alias="date", description="YYYY-MM-DD"),
    quantity_q: float = Query(default=100.0, ge=0, le=5000),
    transport_per_q_km: float = Query(default=0.25, ge=0, le=5.0),
    handling_per_q: float = Query(default=10.0, ge=0, le=500.0),
    commission_pct: float = Query(default=1.0, ge=0, le=15.0),
    other_per_q: float = Query(default=0.0, ge=0, le=500.0),
    sort_by: str = Query(default="net", pattern="^(net|headline|distance)$"),
    model: str = Query(default="ridge_plus", pattern="^(latest|ridge_plus|xgboost)$"),
) -> dict:
    """Rank 12 Maharashtra mandis by net return after editable deductions."""
    try:
        return compute_ranking(
            home_mandi_id=home_mandi,
            obs_date=obs_date,
            quantity_q=quantity_q,
            transport_per_q_km=transport_per_q_km,
            handling_per_q=handling_per_q,
            commission_pct=commission_pct,
            other_per_q=other_per_q,
            sort_by=sort_by,
            model=model,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


# --- Multi-page HTML routes ---

PAGE_ROUTES = {
    "/": "index.html",
    "/index.html": "index.html",
    "/calculator": "calculator.html",
    "/calculator.html": "calculator.html",
    "/alerts": "alerts.html",
    "/alerts.html": "alerts.html",
    "/insights": "insights.html",
    "/insights.html": "insights.html",
    "/roadmap": "roadmap.html",
    "/roadmap.html": "roadmap.html",
    "/account": "account.html",
    "/account.html": "account.html",
}

for route_path, html_name in PAGE_ROUTES.items():
    app.add_api_route(
        route_path,
        lambda f=html_name: _page_file(f),
        methods=["GET"],
        include_in_schema=False,
    )

# Mount frontend static assets
if (FRONTEND_DIR / "css").exists():
    app.mount("/css", StaticFiles(directory=FRONTEND_DIR / "css"), name="css")
if (FRONTEND_DIR / "js").exists():
    app.mount("/js", StaticFiles(directory=FRONTEND_DIR / "js"), name="js")
