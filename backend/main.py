"""Mandi Waze — FastAPI Backend Entrypoint (Day 02 scaffold).

Serves:
- JSON health & public config endpoints
- Clean multi-page routes for the 6 farm-themed HTML pages
- Static CSS/JS assets from /css and /js
"""

from __future__ import annotations

from pathlib import Path

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from .config import FRONTEND_DIR, settings
from .supabase_client import supabase_bridge

app = FastAPI(
    title=f"{settings.app_name} API",
    description=(
        "Net Returns with Honest Uncertainty — Historical demo API "
        "(Agmarknet 2008–Jun 2017, 12 Maharashtra soybean mandis). "
        "Not live market data."
    ),
    version="0.2.0",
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
