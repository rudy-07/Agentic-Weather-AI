"""Unit and integration tests for the FastAPI backend and weather_mapper."""

from unittest.mock import patch

from fastapi.testclient import TestClient

import api
from weather_mapper import build_chat_payload


def _sample_daily_result():
    return {
        "status": "ok",
        "forecast_mode": "daily",
        "records": [
            {
                "fcstday1": {
                    "date": "2026-12-06",
                    "rain": 12.5,
                    "tmin": 24.0,
                    "tmax": 31.0,
                    "cloud": 80,
                    "wind": [5.0, "NE"],
                    "wspd": 4.5,
                    "weather_warning": "Heavy rainfall likely at isolated places",
                    "rain_message": "Moderate rain",
                    "rh": 78,
                },
                "fcstday2": {
                    "date": "2026-12-07",
                    "rain": 0.0,
                    "tmin": 23.0,
                    "tmax": 32.0,
                    "cloud": 35,
                    "wind": [3.0, "E"],
                    "wspd": 3.0,
                    "weather_warning": "No warning",
                    "rain_message": "Dry",
                },
            }
        ],
    }


def _sample_hourly_result():
    return {
        "status": "ok",
        "forecast_mode": "3hr",
        "records": [
            {
                "time": "2026-12-06 09:00:00",
                "temp": 28.0,
                "rain": 2.5,
                "cloud": 75,
                "rh": 76,
                "wspd": 4.0,
                "wind": [4.0, "NE"],
            },
            {
                "time": "2026-12-06 12:00:00",
                "temp": 30.5,
                "rain": 0.0,
                "cloud": 40,
                "rh": 65,
                "wspd": 3.5,
                "wind": [3.5, "E"],
            },
        ],
    }


def _sample_imd_context():
    return {
        "status": "ok",
        "source_url": "https://internal.imd.gov.in/pages/press_release_mausam.php",
        "document_type": "Daily Forecast Bulletin",
        "sections": {
            "forecast": "Scattered to fairly widespread rainfall over Tamil Nadu.",
            "rainfall_warnings": "Heavy rainfall isolated over coastal Tamil Nadu.",
        },
    }


def test_build_chat_payload_maps_all_sections():
    payload = build_chat_payload(
        location={"name": "Chennai", "state": "Tamil Nadu", "lat": 13.08, "lon": 80.27},
        daily_result=_sample_daily_result(),
        hourly_result=_sample_hourly_result(),
        imd_context=_sample_imd_context(),
    )

    assert "Chennai" in payload["reply"]
    sw = payload["structured_weather"]
    assert sw is not None
    assert sw["current"]["location"] == "Chennai"
    assert sw["current"]["temperatureC"] == 28
    assert sw["current"]["conditionCode"] == "heavy-rain"
    assert len(sw["hourly"]) == 2
    assert len(sw["seven_day"]) == 2
    assert sw["alert"]["severity"] == "severe"
    assert sw["insight"]["observation"]
    assert len(payload["sources"]) == 2


def test_health_endpoint():
    client = TestClient(api.app)
    resp = client.get("/api/health")
    assert resp.status_code == 200
    data = resp.json()
    assert data["status"] in ("ok", "degraded")
    assert "mausamgram_configured" in data
    assert "locations_count" in data


def test_chat_endpoint_happy_path_and_followup():
    api._cache._store.clear()
    api._conversations.clear()
    client = TestClient(api.app)

    with (
        patch("api._cached_mausamgram") as mock_mg,
        patch("api._cached_imd_context", return_value=_sample_imd_context()),
    ):
        mock_mg.side_effect = lambda lat, lon, mode, place_name: (
            _sample_daily_result() if mode == "daily" else _sample_hourly_result()
        )

        resp1 = client.post("/api/chat", json={"message": "Weather in Chennai today"})
        assert resp1.status_code == 200
        data1 = resp1.json()
        assert data1["conversation_id"]
        assert data1["structured_weather"]["current"]["location"] == "Chennai"

        # Follow-up without repeating city name should reuse conversation location
        resp2 = client.post(
            "/api/chat",
            json={
                "message": "Should I carry an umbrella tomorrow?",
                "conversation_id": data1["conversation_id"],
            },
        )
        assert resp2.status_code == 200
        data2 = resp2.json()
        assert data2["conversation_id"] == data1["conversation_id"]
        assert data2["structured_weather"]["current"]["location"] == "Chennai"


def test_chat_endpoint_clarifies_when_no_location():
    api._conversations.clear()
    client = TestClient(api.app)
    resp = client.post("/api/chat", json={"message": "hello there"})
    assert resp.status_code == 200
    data = resp.json()
    assert data["structured_weather"] is None
    assert "city" in data["reply"].lower()


def test_chat_endpoint_upstream_failure_returns_502():
    api._cache._store.clear()
    api._conversations.clear()
    client = TestClient(api.app)

    with (
        patch("api._cached_mausamgram", return_value={"status": "error", "error": "Mausamgram timeout"}),
        patch("api._cached_imd_context", return_value={"status": "error", "error": "IMD down"}),
    ):
        resp = client.post("/api/chat", json={"message": "Weather in Chennai"})
        assert resp.status_code == 502
        assert "Mausamgram timeout" in resp.json()["detail"]


def test_models_endpoint():
    client = TestClient(api.app)
    resp = client.get("/api/models")
    assert resp.status_code == 200
    data = resp.json()
    option_ids = [opt["id"] for opt in data["options"]]
    assert "auto" in option_ids
    assert "gemini-3.5-flash-lite" in option_ids
    assert "openrouter-free" in option_ids
    assert "local" in option_ids
    assert "deterministic" in option_ids


def test_gemini_key_rotation_and_openrouter_fallback(monkeypatch):
    import llm_router

    llm_router._exhausted_keys.clear()
    monkeypatch.setenv("GEMINI_API_KEY", "gkey1,gkey2")
    monkeypatch.setenv("OPENROUTER_API_KEY", "okey1")

    class FakeResp:
        def __init__(self, status_code, payload):
            self.status_code = status_code
            self._payload = payload
            self.text = str(payload)

        def json(self):
            return self._payload

    # 1) First Gemini key hits 429, second Gemini key succeeds
    calls = []

    def fake_post_rotate(url, **kwargs):
        key = (kwargs.get("params") or {}).get("key")
        calls.append((url, key))
        if key == "gkey1":
            return FakeResp(429, {"error": "rate limited"})
        return FakeResp(
            200,
            {
                "candidates": [
                    {
                        "content": {
                            "parts": [
                                {
                                    "text": '{"reply":"Chennai will see light rain at 28C.","insight":{"observation":"28C","whyItMatters":"Rain","recommendation":"Carry umbrella"}}'
                                }
                            ]
                        }
                    }
                ]
            },
        )

    with patch("llm_router.requests.post", side_effect=fake_post_rotate):
        res, used = llm_router.synthesize_weather_response(
            "Weather in Chennai",
            {"name": "Chennai"},
            {"current": {"temperatureC": 28}},
            None,
            model_choice="auto",
        )
    assert res is not None
    assert "key #2" in used
    assert calls[0][1] == "gkey1"
    assert calls[1][1] == "gkey2"

    # 2) All Gemini keys fail -> falls back to OpenRouter free
    llm_router._exhausted_keys.clear()
    monkeypatch.setattr(llm_router, "get_best_openrouter_free_models", lambda: ["google/gemma-4-31b-it:free"])

    def fake_post_openrouter_fallback(url, **kwargs):
        if "generativelanguage.googleapis.com" in url:
            return FakeResp(429, {"error": "quota exceeded"})
        return FakeResp(
            200,
            {
                "choices": [
                    {
                        "message": {
                            "content": '{"reply":"OpenRouter forecast for Chennai: 28C.","insight":{"observation":"28C","whyItMatters":"Rain","recommendation":"Umbrella"}}'
                        }
                    }
                ]
            },
        )

    with patch("llm_router.requests.post", side_effect=fake_post_openrouter_fallback):
        res, used = llm_router.synthesize_weather_response(
            "Weather in Chennai",
            {"name": "Chennai"},
            {"current": {"temperatureC": 28}},
            None,
            model_choice="auto",
        )
    assert res is not None
    assert used.startswith("openrouter/")

    # 3) All providers fail -> deterministic fallback (None, "deterministic")
    llm_router._exhausted_keys.clear()
    with patch("llm_router.requests.post", return_value=FakeResp(429, {"error": "all busy"})):
        res, used = llm_router.synthesize_weather_response(
            "Weather in Chennai",
            {"name": "Chennai"},
            {"current": {"temperatureC": 28}},
            None,
            model_choice="auto",
        )
    assert res is None
    assert used == "deterministic"


def test_local_model_routing(monkeypatch):
    import llm_router

    class FakeResp:
        status_code = 200

        def json(self):
            return {
                "choices": [
                    {"message": {"content": '{"reply":"Local model briefing for Chennai.","insight":null}'}}
                ]
            }

    with patch("llm_router.requests.post", return_value=FakeResp()):
        res, used = llm_router.synthesize_weather_response(
            "Weather in Chennai",
            {"name": "Chennai"},
            {"current": {"temperatureC": 28}},
            None,
            model_choice="local",
            local_model="llama3.2",
        )
    assert res is not None
    assert used == "local/llama3.2"
