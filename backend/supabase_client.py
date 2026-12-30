"""Lightweight Supabase REST bridge using httpx.

Avoids heavy SDK version lock-in while cleanly falling back to local
historical demo mode whenever Supabase credentials are not configured.
"""

from __future__ import annotations

from typing import Any

import httpx

from .config import settings


class SupabaseBridge:
    """Thin wrapper around Supabase PostgREST endpoints."""

    def __init__(self) -> None:
        self.url = settings.supabase_url
        self.anon_key = settings.supabase_anon_key
        self.enabled = settings.supabase_configured

    def _headers(self, access_token: str | None = None) -> dict[str, str]:
        token = access_token or self.anon_key
        return {
            "apikey": self.anon_key,
            "Authorization": f"Bearer {token}",
            "Content-Type": "application/json",
            "Prefer": "return=representation",
        }

    def status(self) -> dict[str, Any]:
        if not self.enabled:
            return {
                "configured": False,
                "mode": "local_guest_fallback",
                "message": (
                    "Supabase env vars not set; running safely in local "
                    "historical demo + guest mode."
                ),
            }
        return {
            "configured": True,
            "mode": "supabase_connected",
            "url": self.url,
            "message": "Supabase URL and anon key detected.",
        }

    async def ping(self) -> dict[str, Any]:
        if not self.enabled:
            return self.status()
        try:
            async with httpx.AsyncClient(timeout=4.0) as client:
                resp = await client.get(
                    f"{self.url}/rest/v1/mandis?select=id&limit=1",
                    headers=self._headers(),
                )
            return {
                "configured": True,
                "reachable": resp.status_code < 500,
                "http_status": resp.status_code,
                "mode": "supabase_connected",
            }
        except httpx.HTTPError as exc:
            return {
                "configured": True,
                "reachable": False,
                "mode": "local_guest_fallback",
                "error": str(exc),
            }


supabase_bridge = SupabaseBridge()
