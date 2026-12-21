"""Multi-provider LLM router with Gemini key rotation, OpenRouter free fallback, and local model support."""

from __future__ import annotations

import json
import logging
import os
import re
import time
from pathlib import Path
from threading import Lock
from typing import Any, Dict, List, Optional, Tuple

import requests

logger = logging.getLogger("agentic_weather_llm")

DEFAULT_GEMINI_MODEL = os.getenv("GEMINI_MODEL", "gemini-3.5-flash-lite")
DEFAULT_LOCAL_URL = os.getenv("LOCAL_LLM_URL", "http://127.0.0.1:11434/v1/chat/completions")
DEFAULT_LOCAL_MODEL = os.getenv("LOCAL_LLM_MODEL", "llama3.2")

_PREFERRED_OPENROUTER_FREE = [
    "google/gemma-4-31b-it:free",
    "nvidia/nemotron-3-ultra-550b-a55b:free",
    "google/gemma-4-26b-a4b-it:free",
    "nvidia/nemotron-3.5-super-vl:free",
    "nvidia/nemotron-3.5-lightning:free",
    "nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free",
    "baidu/ernie-5.5-flash-preview:free",
]

_KEY_COOLDOWN_SECONDS = 300
_OPENROUTER_CACHE_TTL = 1800

_state_lock = Lock()
_exhausted_keys: Dict[str, float] = {}
_openrouter_models_cache: Tuple[float, List[str]] = (0.0, [])


def _split_keys(env_name: str) -> List[str]:
    raw = os.getenv(env_name, "")
    return [k.strip() for k in raw.split(",") if k.strip()]


def _is_key_cooled_down(key_id: str) -> bool:
    with _state_lock:
        ts = _exhausted_keys.get(key_id)
        if ts is None:
            return False
        if time.time() - ts > _KEY_COOLDOWN_SECONDS:
            del _exhausted_keys[key_id]
            return False
        return True


def _mark_key_exhausted(key_id: str) -> None:
    with _state_lock:
        _exhausted_keys[key_id] = time.time()


def get_best_openrouter_free_models() -> List[str]:
    """Fetch and rank available :free models from OpenRouter, cached for 30 min."""
    global _openrouter_models_cache
    now = time.time()
    with _state_lock:
        cached_ts, cached_list = _openrouter_models_cache
        if cached_list and (now - cached_ts < _OPENROUTER_CACHE_TTL):
            return cached_list

    discovered: List[str] = []
    try:
        resp = requests.get("https://openrouter.ai/api/v1/models", timeout=8)
        if resp.status_code == 200:
            data = resp.json().get("data", [])
            free_ids = {
                m["id"]
                for m in data
                if isinstance(m, dict) and str(m.get("id", "")).endswith(":free")
            }
            for pref in _PREFERRED_OPENROUTER_FREE:
                if pref in free_ids:
                    discovered.append(pref)
            for fid in sorted(free_ids):
                if fid not in discovered:
                    discovered.append(fid)
    except requests.RequestException as exc:
        logger.debug("Failed to fetch OpenRouter free models: %s", exc)

    if not discovered:
        discovered = list(_PREFERRED_OPENROUTER_FREE)

    with _state_lock:
        _openrouter_models_cache = (now, discovered)
    return discovered


def check_local_model_status() -> Dict[str, Any]:
    """Check if a local OpenAI-compatible server or GGUF model is available."""
    model_path = os.getenv("MODEL_PATH", "").strip()
    gguf_ready = bool(model_path and Path(model_path).is_file())

    local_url = os.getenv("LOCAL_LLM_URL", DEFAULT_LOCAL_URL).strip()
    models_url = re.sub(r"/chat/completions/?$", "/models", local_url)
    server_models: List[str] = []
    server_ready = False
    try:
        resp = requests.get(models_url, timeout=1.5)
        if resp.status_code == 200:
            server_ready = True
            items = resp.json().get("data", [])
            server_models = [m.get("id") for m in items if isinstance(m, dict) and m.get("id")]
    except requests.RequestException:
        pass

    return {
        "available": server_ready or gguf_ready,
        "server_ready": server_ready,
        "gguf_ready": gguf_ready,
        "server_models": server_models,
        "default_model": server_models[0] if server_models else DEFAULT_LOCAL_MODEL,
    }


def _build_prompt(
    user_query: str,
    location: Dict[str, Any],
    structured_weather: Optional[Dict[str, Any]],
    imd_context: Optional[Dict[str, Any]],
) -> str:
    context_blob = {
        "location": location.get("name"),
        "state": location.get("state"),
        "structured_weather": structured_weather,
        "imd_bulletin_sections": (imd_context or {}).get("sections"),
    }
    return (
        "You are Agentic Weather AI, an Indian meteorological assistant backed by live IMD Mausamgram NWP "
        "and IMD Press Release data.\n"
        "Answer the user's question directly, accurately, and concisely using ONLY the provided live data. "
        "Do not invent temperatures, rain amounts, or warnings not present in the data.\n\n"
        f"User Question: {user_query}\n\n"
        f"Live Weather Context (JSON):\n{json.dumps(context_blob, ensure_ascii=False)}\n\n"
        "Respond with a valid JSON object ONLY (no markdown fences) with keys:\n"
        '- "reply": string (2-4 concise sentences directly answering the user)\n'
        '- "insight": {"observation": string, "whyItMatters": string, "recommendation": string}\n'
    )


def _parse_llm_json(text: str) -> Optional[Dict[str, Any]]:
    cleaned = text.strip()
    if cleaned.startswith("```"):
        cleaned = re.sub(r"^```(?:json)?\s*", "", cleaned)
        cleaned = re.sub(r"\s*```$", "", cleaned)
    try:
        parsed = json.loads(cleaned)
        if isinstance(parsed, dict) and isinstance(parsed.get("reply"), str) and parsed["reply"].strip():
            return parsed
    except json.JSONDecodeError:
        match = re.search(r"\{.*\}", cleaned, re.DOTALL)
        if match:
            try:
                parsed = json.loads(match.group(0))
                if isinstance(parsed, dict) and isinstance(parsed.get("reply"), str) and parsed["reply"].strip():
                    return parsed
            except json.JSONDecodeError:
                pass
    if cleaned:
        return {"reply": cleaned, "insight": None}
    return None


def _call_gemini(prompt: str, model: str = DEFAULT_GEMINI_MODEL) -> Optional[Tuple[Dict[str, Any], str]]:
    keys = _split_keys("GEMINI_API_KEY")
    if not keys:
        return None

    url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"
    payload = {
        "contents": [{"parts": [{"text": prompt}]}],
        "generationConfig": {"temperature": 0.2, "maxOutputTokens": 500},
    }

    for idx, key in enumerate(keys, start=1):
        key_tag = f"gemini:{idx}"
        if _is_key_cooled_down(key_tag):
            continue
        try:
            resp = requests.post(url, params={"key": key}, json=payload, timeout=15)
            if resp.status_code == 200:
                data = resp.json()
                candidates = data.get("candidates") or []
                if candidates:
                    parts = candidates[0].get("content", {}).get("parts") or []
                    text = "".join(p.get("text", "") for p in parts if isinstance(p, dict))
                    parsed = _parse_llm_json(text)
                    if parsed:
                        return parsed, f"{model} (key #{idx})"
            elif resp.status_code in (401, 403, 429, 503):
                logger.warning("Gemini key #%d returned %s; rotating.", idx, resp.status_code)
                _mark_key_exhausted(key_tag)
            else:
                logger.warning("Gemini key #%d error %s: %s", idx, resp.status_code, resp.text[:160])
        except requests.RequestException as exc:
            logger.warning("Gemini key #%d request error: %s", idx, exc)

    return None


def _call_openrouter(prompt: str, preferred_model: Optional[str] = None) -> Optional[Tuple[Dict[str, Any], str]]:
    keys = _split_keys("OPENROUTER_API_KEY")
    if not keys:
        return None

    models = get_best_openrouter_free_models()
    if preferred_model and preferred_model not in models:
        models = [preferred_model] + models

    url = "https://openrouter.ai/api/v1/chat/completions"
    for idx, key in enumerate(keys, start=1):
        key_tag = f"openrouter:{idx}"
        if _is_key_cooled_down(key_tag):
            continue
        for model_id in models[:4]:
            try:
                resp = requests.post(
                    url,
                    headers={
                        "Authorization": f"Bearer {key}",
                        "Content-Type": "application/json",
                        "HTTP-Referer": "https://mausamgram.imd.gov.in",
                        "X-Title": "Agentic Weather AI",
                    },
                    json={
                        "model": model_id,
                        "messages": [{"role": "user", "content": prompt}],
                        "temperature": 0.2,
                        "max_tokens": 500,
                    },
                    timeout=20,
                )
                if resp.status_code == 200:
                    data = resp.json()
                    choices = data.get("choices") or []
                    if choices:
                        text = choices[0].get("message", {}).get("content", "")
                        parsed = _parse_llm_json(text)
                        if parsed:
                            return parsed, f"openrouter/{model_id}"
                elif resp.status_code in (401, 402, 403):
                    logger.warning("OpenRouter key #%d rejected (%s); rotating key.", idx, resp.status_code)
                    _mark_key_exhausted(key_tag)
                    break
                elif resp.status_code == 429:
                    logger.warning("OpenRouter %s rate-limited (429) on key #%d; trying next model.", model_id, idx)
                    continue
                else:
                    logger.warning("OpenRouter %s returned %s", model_id, resp.status_code)
            except requests.RequestException as exc:
                logger.warning("OpenRouter request error on key #%d: %s", idx, exc)
                break

    return None


def _call_local(prompt: str, local_model: Optional[str] = None) -> Optional[Tuple[Dict[str, Any], str]]:
    local_url = os.getenv("LOCAL_LLM_URL", DEFAULT_LOCAL_URL).strip()
    chosen_model = (local_model or os.getenv("LOCAL_LLM_MODEL") or DEFAULT_LOCAL_MODEL).strip()

    # 1. Try local OpenAI-compatible server (Ollama / LM Studio / llama-server)
    try:
        resp = requests.post(
            local_url,
            json={
                "model": chosen_model,
                "messages": [{"role": "user", "content": prompt}],
                "temperature": 0.2,
                "max_tokens": 500,
            },
            timeout=30,
        )
        if resp.status_code == 200:
            choices = resp.json().get("choices") or []
            if choices:
                text = choices[0].get("message", {}).get("content", "")
                parsed = _parse_llm_json(text)
                if parsed:
                    return parsed, f"local/{chosen_model}"
    except requests.RequestException:
        pass

    # 2. Fallback to local GGUF via llama-cpp-python if configured
    model_path = os.getenv("MODEL_PATH", "").strip()
    if model_path and Path(model_path).is_file():
        try:
            from llama_cpp import Llama  # type: ignore

            llm = Llama(model_path=model_path, n_ctx=2048, verbose=False)
            out = llm(prompt, max_tokens=400, temperature=0.2)
            text = out["choices"][0]["text"]
            parsed = _parse_llm_json(text)
            if parsed:
                return parsed, f"local/{Path(model_path).name}"
        except Exception as exc:
            logger.warning("Local GGUF inference failed: %s", exc)

    return None


def synthesize_weather_response(
    user_query: str,
    location: Dict[str, Any],
    structured_weather: Optional[Dict[str, Any]],
    imd_context: Optional[Dict[str, Any]],
    model_choice: str = "auto",
    local_model: Optional[str] = None,
) -> Tuple[Optional[Dict[str, Any]], str]:
    """
    Generate an AI-synthesized {reply, insight} using the selected provider/fallback chain.
    Returns (result_dict_or_None, model_used_label).
    """
    choice = (model_choice or "auto").strip().lower()
    if choice == "deterministic":
        return None, "deterministic"

    prompt = _build_prompt(user_query, location, structured_weather, imd_context)

    if choice == "local":
        res = _call_local(prompt, local_model=local_model)
        return (res[0], res[1]) if res else (None, "deterministic (local unavailable)")

    if choice == "openrouter-free":
        res = _call_openrouter(prompt)
        return (res[0], res[1]) if res else (None, "deterministic (openrouter unavailable)")

    if choice == "gemini-3.5-flash-lite":
        res = _call_gemini(prompt, model=DEFAULT_GEMINI_MODEL)
        return (res[0], res[1]) if res else (None, "deterministic (gemini unavailable)")

    # Default 'auto': Gemini 3.5 Flash Lite (all keys) -> OpenRouter best free -> Deterministic
    res = _call_gemini(prompt, model=DEFAULT_GEMINI_MODEL)
    if res:
        return res[0], res[1]

    res = _call_openrouter(prompt)
    if res:
        return res[0], res[1]

    return None, "deterministic"
