"""FastAPI backend for Agentic Weather AI (Mausamgram + IMD Press Releases)."""

from __future__ import annotations

import logging
import os
import re
import time
import uuid
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
from pathlib import Path
from threading import Lock
from typing import Any, Dict, List, Optional, Tuple

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

from llm_router import (
    DEFAULT_GEMINI_MODEL,
    _split_keys,
    check_local_model_status,
    get_best_openrouter_free_models,
    synthesize_weather_response,
)
from run_agent import _fetch_imd_context
from tools import _load_locations, fetch_mausamgram_forecast, resolve_location
from weather_mapper import build_chat_payload

load_dotenv()

logging.basicConfig(
    level=os.getenv("LOG_LEVEL", "INFO").upper(),
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)
logger = logging.getLogger("agentic_weather_api")

CACHE_TTL_SECONDS = int(os.getenv("CACHE_TTL_SECONDS", "600"))
IMD_CACHE_TTL_SECONDS = int(os.getenv("IMD_CACHE_TTL_SECONDS", "1800"))
CONVERSATION_TTL_SECONDS = int(os.getenv("CONVERSATION_TTL_SECONDS", "7200"))

_COORD_PATTERN = re.compile(r"(-?\d{1,2}(?:\.\d+)?)\s*,\s*(-?\d{1,3}(?:\.\d+)?)")
_PREP_PLACE_PATTERN = re.compile(
    r"\b(?:in|for|at|around|near|of)\s+([A-Za-z][A-Za-z\s.-]{1,40}?)(?=[?,!.\n]|$|\s+(?:today|tomorrow|tonight|this|next|for|weather|forecast|rain|humidity|wind|temperature|outlook|summary|alert|warning))",
    re.IGNORECASE,
)
_NATIONAL_IMD_KEYWORDS = (
    "imd",
    "bulletin",
    "press release",
    "national",
    "cyclone",
    "depression",
    "monsoon",
    "heat wave",
    "heatwave",
    "all india",
    "india",
)


class _TTLCache:
    def __init__(self) -> None:
        self._store: Dict[str, Tuple[float, Any]] = {}
        self._lock = Lock()

    def get(self, key: str, ttl: int) -> Optional[Any]:
        now = time.time()
        with self._lock:
            item = self._store.get(key)
            if not item:
                return None
            ts, value = item
            if now - ts > ttl:
                del self._store[key]
                return None
            return value

    def set(self, key: str, value: Any) -> None:
        with self._lock:
            self._store[key] = (time.time(), value)


_cache = _TTLCache()
_conversations: Dict[str, Dict[str, Any]] = {}
_conv_lock = Lock()


class ChatRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=2000)
    conversation_id: Optional[str] = None
    model: Optional[str] = "auto"
    local_model: Optional[str] = None


class SourceItem(BaseModel):
    name: str
    updated_label: Optional[str] = None
    url: Optional[str] = None


class ChatResponse(BaseModel):
    conversation_id: str
    reply: str
    model_used: Optional[str] = None
    structured_weather: Optional[Dict[str, Any]] = None
    sources: List[SourceItem] = Field(default_factory=list)


def _get_allowed_origins() -> List[str]:
    raw = os.getenv(
        "ALLOWED_ORIGINS",
        "http://localhost:5173,http://127.0.0.1:5173,http://localhost:8000,http://127.0.0.1:8000",
    )
    return [origin.strip() for origin in raw.split(",") if origin.strip()]


app = FastAPI(
    title="Agentic Weather AI API",
    version="1.0.0",
    description="Live IMD Mausamgram & Press Release weather intelligence API.",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=_get_allowed_origins(),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def _prune_conversations() -> None:
    now = time.time()
    with _conv_lock:
        expired = [
            cid
            for cid, data in _conversations.items()
            if now - data.get("updated_at", 0) > CONVERSATION_TTL_SECONDS
        ]
        for cid in expired:
            del _conversations[cid]


def _get_conversation(cid: Optional[str]) -> Tuple[str, Dict[str, Any]]:
    _prune_conversations()
    with _conv_lock:
        if cid and cid in _conversations:
            _conversations[cid]["updated_at"] = time.time()
            return cid, _conversations[cid]
        new_id = cid or f"conv-{uuid.uuid4().hex[:12]}"
        _conversations[new_id] = {
            "updated_at": time.time(),
            "last_location": None,
            "history": [],
        }
        return new_id, _conversations[new_id]


def _extract_location_from_query(query: str) -> Optional[Dict[str, Any]]:
    # 1. Explicit lat, lon coordinates
    coord_match = _COORD_PATTERN.search(query)
    if coord_match:
        try:
            return resolve_location(lat=coord_match.group(1), lon=coord_match.group(2))
        except ValueError:
            pass

    # 2. Match known cities from master.csv / locations.json (longest match first)
    lowered = f" {re.sub(r'[^a-z0-9]+', ' ', query.lower())} "
    known = sorted(
        _load_locations(),
        key=lambda item: len(str(item.get("name", ""))),
        reverse=True,
    )
    for item in known:
        name = str(item.get("name") or "").strip()
        if len(name) < 3:
            continue
        norm_name = re.sub(r"[^a-z0-9]+", " ", name.lower()).strip()
        if norm_name and f" {norm_name} " in lowered:
            return {
                "name": name,
                "state": item.get("state", ""),
                "lat": float(item["lat"]),
                "lon": float(item["lon"]),
                "source": item.get("source", "master.csv"),
            }

    # 3. Preposition phrase fallback (e.g. "weather in Puducherry") -> Nominatim
    for match in _PREP_PLACE_PATTERN.finditer(query):
        candidate = match.group(1).strip(" .,?!")
        if not candidate or candidate.lower() in ("india", "the", "today", "tomorrow"):
            continue
        try:
            return resolve_location(place=candidate)
        except ValueError:
            continue

    return None


def _infer_hourly_mode(query: str) -> str:
    q = query.lower()
    if any(k in q for k in ("1hr", "1-hr", "1 hour", "hour by hour", "hourly")):
        return "1hr"
    return "3hr"


def _cached_mausamgram(lat: float, lon: float, mode: str, place_name: str) -> Dict[str, Any]:
    cache_key = f"mg:{mode}:{lat:.3f}:{lon:.3f}"
    cached = _cache.get(cache_key, CACHE_TTL_SECONDS)
    if cached is not None:
        return cached
    res = fetch_mausamgram_forecast(lat, lon, mode, place_name=place_name)
    if res.get("status") == "ok":
        _cache.set(cache_key, res)
    return res


def _cached_imd_context() -> Dict[str, Any]:
    cached = _cache.get("imd:latest", IMD_CACHE_TTL_SECONDS)
    if cached is not None:
        return cached
    res = _fetch_imd_context()
    if res.get("status") == "ok":
        _cache.set("imd:latest", res)
    return res


@app.get("/api/health")
def health_check() -> Dict[str, Any]:
    mg_user = bool(os.getenv("MAUSAMGRAM_USER", "").strip())
    mg_key = bool(os.getenv("MAUSAMGRAM_KEY", "").strip())
    gemini_keys = _split_keys("GEMINI_API_KEY")
    openrouter_keys = _split_keys("OPENROUTER_API_KEY")
    local_status = check_local_model_status()
    llm_ready = bool(gemini_keys or openrouter_keys or local_status["available"])
    locations_count = len(_load_locations())
    return {
        "status": "ok" if (mg_user and mg_key) else "degraded",
        "mausamgram_configured": mg_user and mg_key,
        "llm_configured": llm_ready,
        "gemini_keys_count": len(gemini_keys),
        "openrouter_keys_count": len(openrouter_keys),
        "local_available": local_status["available"],
        "locations_count": locations_count,
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }


@app.get("/api/models")
def list_models() -> Dict[str, Any]:
    gemini_keys = _split_keys("GEMINI_API_KEY")
    openrouter_keys = _split_keys("OPENROUTER_API_KEY")
    openrouter_free = get_best_openrouter_free_models() if openrouter_keys else []
    local_status = check_local_model_status()

    options = [
        {
            "id": "auto",
            "label": "Auto (Gemini 3.5 Flash Lite → OpenRouter Free)",
            "available": bool(gemini_keys or openrouter_keys),
        },
        {
            "id": "gemini-3.5-flash-lite",
            "label": f"Gemini 3.5 Flash Lite ({len(gemini_keys)} keys)",
            "available": bool(gemini_keys),
        },
        {
            "id": "openrouter-free",
            "label": f"OpenRouter Free ({openrouter_free[0] if openrouter_free else 'unavailable'})",
            "available": bool(openrouter_keys),
        },
        {
            "id": "local",
            "label": f"Local Model ({local_status['default_model']})",
            "available": local_status["available"],
        },
        {
            "id": "deterministic",
            "label": "Deterministic (No AI)",
            "available": True,
        },
    ]
    return {
        "default": "auto",
        "gemini_model": DEFAULT_GEMINI_MODEL,
        "openrouter_top_free": openrouter_free[:5],
        "local": local_status,
        "options": options,
    }


@app.post("/api/chat", response_model=ChatResponse)
def chat_endpoint(payload: ChatRequest) -> ChatResponse:
    query = payload.message.strip()
    if not query:
        raise HTTPException(status_code=400, detail="Message cannot be empty.")

    conv_id, conv = _get_conversation(payload.conversation_id)
    location = _extract_location_from_query(query) or conv.get("last_location")

    is_national_query = any(k in query.lower() for k in _NATIONAL_IMD_KEYWORDS)

    if location is None and not is_national_query:
        return ChatResponse(
            conversation_id=conv_id,
            reply=(
                "Please specify an Indian city or coordinates (e.g., 'Weather in Chennai', "
                "'7-day outlook for Mumbai', or '13.08, 80.27') so I can fetch a live IMD Mausamgram forecast."
            ),
            structured_weather=None,
            sources=[],
        )

    if location is not None:
        conv["last_location"] = location

    hourly_mode = _infer_hourly_mode(query)
    daily_res: Optional[Dict[str, Any]] = None
    hourly_res: Optional[Dict[str, Any]] = None
    imd_res: Optional[Dict[str, Any]] = None

    with ThreadPoolExecutor(max_workers=3) as pool:
        fut_imd = pool.submit(_cached_imd_context)
        fut_daily = (
            pool.submit(
                _cached_mausamgram,
                location["lat"],
                location["lon"],
                "daily",
                location.get("name", ""),
            )
            if location
            else None
        )
        fut_hourly = (
            pool.submit(
                _cached_mausamgram,
                location["lat"],
                location["lon"],
                hourly_mode,
                location.get("name", ""),
            )
            if location
            else None
        )

        imd_res = fut_imd.result()
        if fut_daily:
            daily_res = fut_daily.result()
        if fut_hourly:
            hourly_res = fut_hourly.result()

    mg_ok = (daily_res and daily_res.get("status") == "ok") or (
        hourly_res and hourly_res.get("status") == "ok"
    )
    imd_ok = imd_res and imd_res.get("status") == "ok"

    if not mg_ok and not imd_ok:
        err_detail = (
            (daily_res or {}).get("error")
            or (hourly_res or {}).get("error")
            or (imd_res or {}).get("error")
            or "Upstream IMD and Mausamgram services are currently unavailable."
        )
        logger.warning("Upstream weather fetch failed: %s", err_detail)
        raise HTTPException(status_code=502, detail=str(err_detail))

    effective_location = location or {"name": "India", "state": "", "lat": 20.59, "lon": 78.96}
    mapped = build_chat_payload(
        location=effective_location,
        daily_result=daily_res,
        hourly_result=hourly_res,
        imd_context=imd_res,
    )

    ai_result, model_used = synthesize_weather_response(
        user_query=query,
        location=effective_location,
        structured_weather=mapped["structured_weather"],
        imd_context=imd_res,
        model_choice=payload.model or "auto",
        local_model=payload.local_model,
    )
    if ai_result:
        if ai_result.get("reply"):
            mapped["reply"] = ai_result["reply"]
        ai_insight = ai_result.get("insight")
        if (
            isinstance(ai_insight, dict)
            and mapped["structured_weather"] is not None
            and all(isinstance(ai_insight.get(k), str) and ai_insight.get(k).strip() for k in ("observation", "whyItMatters", "recommendation"))
        ):
            mapped["structured_weather"]["insight"] = {
                "observation": ai_insight["observation"].strip(),
                "whyItMatters": ai_insight["whyItMatters"].strip(),
                "recommendation": ai_insight["recommendation"].strip(),
            }

    conv["history"].append({"role": "user", "content": query})
    conv["history"].append({"role": "assistant", "content": mapped["reply"]})

    return ChatResponse(
        conversation_id=conv_id,
        reply=mapped["reply"],
        model_used=model_used,
        structured_weather=mapped["structured_weather"],
        sources=[SourceItem(**s) for s in mapped["sources"]],
    )


# Serve built frontend SPA in production if frontend/dist exists
_FRONTEND_DIST = Path(__file__).resolve().parent / "frontend" / "dist"
if _FRONTEND_DIST.is_dir():
    _assets_dir = _FRONTEND_DIST / "assets"
    if _assets_dir.is_dir():
        app.mount("/assets", StaticFiles(directory=str(_assets_dir)), name="assets")

    @app.get("/{full_path:path}", include_in_schema=False)
    def serve_spa(full_path: str) -> FileResponse:
        if full_path.startswith("api/"):
            raise HTTPException(status_code=404, detail="API endpoint not found.")
        candidate = _FRONTEND_DIST / full_path
        if full_path and candidate.is_file():
            return FileResponse(str(candidate))
        return FileResponse(str(_FRONTEND_DIST / "index.html"))
