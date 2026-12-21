"""Map Mausamgram NWP forecasts and IMD bulletins to the frontend weather schema."""

from __future__ import annotations

import math
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional, Tuple


def _to_float(value: Any, default: Optional[float] = None) -> Optional[float]:
    if value is None or value == "":
        return default
    try:
        num = float(value)
        return None if math.isnan(num) else num
    except (TypeError, ValueError):
        return default


def _to_int(value: Any, default: Optional[int] = None) -> Optional[int]:
    num = _to_float(value)
    return int(round(num)) if num is not None else default


def _extract_wind_direction(wind_val: Any) -> str:
    if isinstance(wind_val, (list, tuple)) and len(wind_val) > 1:
        return str(wind_val[1] or "VRB").strip()
    if isinstance(wind_val, str) and wind_val.strip():
        return wind_val.strip()
    return "VRB"


def _ms_to_kph(wspd_ms: Optional[float]) -> int:
    if wspd_ms is None:
        return 0
    return max(0, int(round(wspd_ms * 3.6)))


def _estimate_feels_like_c(temp_c: float, rh: Optional[float], wind_kph: int) -> int:
    """Estimate apparent temperature using Steadman/Australian BOM formula."""
    humidity = rh if rh is not None else 60.0
    wind_ms = wind_kph / 3.6
    e = (humidity / 100.0) * 6.105 * math.exp((17.27 * temp_c) / (237.7 + temp_c))
    apparent = temp_c + 0.33 * e - 0.70 * wind_ms - 4.00
    return int(round(apparent))


def _classify_condition(
    rain_mm: float = 0.0,
    cloud_pct: Optional[float] = None,
    wind_kph: int = 0,
    warning_text: str = "",
    rain_message: str = "",
) -> Tuple[str, str]:
    """Return (condition_label, condition_code) matching WeatherIcon.jsx codes."""
    warn_lower = f"{warning_text} {rain_message}".lower()
    if any(k in warn_lower for k in ("thunder", "storm", "squall", "cyclone", "lightning")):
        return "Thunderstorm", "storm"
    if rain_mm >= 20.0 or "heavy" in warn_lower:
        return "Heavy rain", "heavy-rain"
    if rain_mm >= 0.5 or "rain" in warn_lower or "drizzle" in warn_lower or "shower" in warn_lower:
        return "Light rain" if rain_mm < 5.0 else "Rain", "rain"
    if wind_kph >= 35:
        return "Windy", "wind"
    if cloud_pct is not None:
        if cloud_pct >= 75:
            return "Cloudy", "cloudy"
        if cloud_pct >= 30:
            return "Partly cloudy", "partly-cloudy"
    return "Clear & sunny", "sunny"


def _rain_to_chance_percent(rain_mm: float, cloud_pct: Optional[float] = None) -> int:
    if rain_mm >= 15:
        return 90
    if rain_mm >= 5:
        return 75
    if rain_mm >= 1:
        return 55
    if rain_mm > 0:
        return 35
    if cloud_pct is not None and cloud_pct >= 70:
        return 20
    return 10


def _format_day_label(date_str: str, index: int) -> str:
    if index == 0:
        return "Today"
    if not date_str:
        return f"Day {index + 1}"
    for fmt in ("%Y-%m-%d", "%d-%m-%Y", "%Y/%m/%d", "%Y%m%d"):
        try:
            dt = datetime.strptime(str(date_str).strip()[:10], fmt)
            return dt.strftime("%a %d")
        except ValueError:
            continue
    return str(date_str).strip()[:10]


def _format_hour_label(rec: Dict[str, Any], index: int) -> str:
    raw_ts = (
        rec.get("time")
        or rec.get("datetime")
        or rec.get("valid_time")
        or rec.get("date")
        or ""
    )
    text = str(raw_ts).strip()
    if not text:
        return f"+{index}h"
    for fmt in (
        "%Y-%m-%d %H:%M:%S",
        "%Y-%m-%d %H:%M",
        "%Y-%m-%dT%H:%M:%S",
        "%Y-%m-%dT%H:%M:%SZ",
        "%d-%m-%Y %H:%M",
        "%H:%M",
    ):
        try:
            dt = datetime.strptime(text[:19], fmt)
            return dt.strftime("%H:%M")
        except ValueError:
            continue
    if len(text) >= 16 and ":" in text:
        return text[11:16]
    return text[:8]


def _extract_daily_days(daily_result: Optional[Dict[str, Any]]) -> List[Dict[str, Any]]:
    if not daily_result or daily_result.get("status") != "ok":
        return []
    records = daily_result.get("records") or []
    if not records:
        return []

    root = records[0] if isinstance(records[0], dict) else {}
    days: List[Dict[str, Any]] = []
    for key in ("fcstday1", "fcstday2", "fcstday3", "fcstday4", "fcstday5", "fcstday6", "fcstday7"):
        day_obj = root.get(key)
        if isinstance(day_obj, dict):
            days.append(day_obj)

    if not days and all(isinstance(r, dict) for r in records):
        days = records
    return days


def _build_hourly_strip(hourly_result: Optional[Dict[str, Any]]) -> Optional[List[Dict[str, Any]]]:
    if not hourly_result or hourly_result.get("status") != "ok":
        return None
    records = [r for r in (hourly_result.get("records") or []) if isinstance(r, dict)]
    if not records:
        return None

    strip: List[Dict[str, Any]] = []
    for idx, rec in enumerate(records[:12]):
        temp = _to_float(rec.get("temp") or rec.get("temperature") or rec.get("t2m"))
        if temp is None:
            continue
        rain = _to_float(rec.get("rain") or rec.get("rainfall") or rec.get("precip"), 0.0) or 0.0
        cloud = _to_float(rec.get("cloud") or rec.get("cloud_cover"))
        wspd_ms = _to_float(rec.get("wspd") or rec.get("wind_speed") or rec.get("ws"))
        wind_kph = _ms_to_kph(wspd_ms)
        cond_label, cond_code = _classify_condition(rain, cloud, wind_kph)
        strip.append(
            {
                "time": _format_hour_label(rec, idx),
                "conditionCode": cond_code,
                "condition": cond_label,
                "tempC": int(round(temp)),
                "rainChancePercent": _rain_to_chance_percent(rain, cloud),
            }
        )
    return strip or None


def _build_seven_day(daily_days: List[Dict[str, Any]]) -> Optional[List[Dict[str, Any]]]:
    if not daily_days:
        return None

    items: List[Dict[str, Any]] = []
    for idx, day_obj in enumerate(daily_days[:7]):
        tmin = _to_float(day_obj.get("tmin") or day_obj.get("min_temp"))
        tmax = _to_float(day_obj.get("tmax") or day_obj.get("max_temp"))
        if tmin is None and tmax is None:
            continue
        tmin_i = int(round(tmin if tmin is not None else tmax))
        tmax_i = int(round(tmax if tmax is not None else tmin))
        if tmin_i > tmax_i:
            tmin_i, tmax_i = tmax_i, tmin_i

        rain = _to_float(day_obj.get("rain") or day_obj.get("rainfall"), 0.0) or 0.0
        cloud = _to_float(day_obj.get("cloud"))
        wspd_ms = _to_float(day_obj.get("wspd"))
        warning = str(day_obj.get("weather_warning") or "")
        rain_msg = str(day_obj.get("rain_message") or "")
        cond_label, cond_code = _classify_condition(
            rain, cloud, _ms_to_kph(wspd_ms), warning, rain_msg
        )
        items.append(
            {
                "day": _format_day_label(str(day_obj.get("date") or ""), idx),
                "conditionCode": cond_code,
                "condition": cond_label,
                "minC": tmin_i,
                "maxC": tmax_i,
            }
        )
    return items or None


def _build_current(
    location: Dict[str, Any],
    daily_days: List[Dict[str, Any]],
    hourly_result: Optional[Dict[str, Any]],
) -> Optional[Dict[str, Any]]:
    hourly_records = [
        r for r in ((hourly_result or {}).get("records") or []) if isinstance(r, dict)
    ]
    first_hr = hourly_records[0] if hourly_records else {}
    today = daily_days[0] if daily_days else {}

    if not first_hr and not today:
        return None

    temp = _to_float(first_hr.get("temp") or first_hr.get("temperature") or first_hr.get("t2m"))
    if temp is None:
        tmin = _to_float(today.get("tmin"))
        tmax = _to_float(today.get("tmax"))
        if tmin is not None and tmax is not None:
            temp = (tmin + tmax) / 2.0
        else:
            temp = tmax if tmax is not None else tmin
    if temp is None:
        return None

    rain = _to_float(
        first_hr.get("rain") or first_hr.get("rainfall") or today.get("rain"),
        0.0,
    ) or 0.0
    cloud = _to_float(first_hr.get("cloud") or today.get("cloud"))
    rh = _to_float(
        first_hr.get("rh") or first_hr.get("humidity") or today.get("rh") or today.get("humidity")
    )
    wspd_ms = _to_float(
        first_hr.get("wspd") or first_hr.get("wind_speed") or today.get("wspd")
    )
    wind_kph = _ms_to_kph(wspd_ms)
    wind_dir = _extract_wind_direction(first_hr.get("wind") or today.get("wind"))
    warning = str(today.get("weather_warning") or "")
    rain_msg = str(today.get("rain_message") or "")

    cond_label, cond_code = _classify_condition(rain, cloud, wind_kph, warning, rain_msg)
    city_name = str(location.get("name") or "Selected Location")
    state = str(location.get("state") or "").strip()

    return {
        "location": city_name,
        "country": f"{state}, India" if state else "India",
        "temperatureC": int(round(temp)),
        "condition": cond_label,
        "conditionCode": cond_code,
        "feelsLikeC": _estimate_feels_like_c(temp, rh, wind_kph),
        "humidityPercent": _to_int(rh, 60),
        "windKph": wind_kph,
        "windDirection": wind_dir,
        "precipitationChancePercent": _rain_to_chance_percent(rain, cloud),
    }


def _build_alert(
    location: Dict[str, Any],
    daily_days: List[Dict[str, Any]],
    imd_context: Optional[Dict[str, Any]],
) -> Optional[Dict[str, Any]]:
    city_name = str(location.get("name") or "India")
    state = str(location.get("state") or "").strip()

    # 1. Check Mausamgram local weather_warning first
    for idx, day_obj in enumerate(daily_days[:5]):
        warn = str(day_obj.get("weather_warning") or "").strip()
        if warn and warn.lower() not in ("no warning", "nil", "none", "na", "-"):
            is_severe = any(
                k in warn.lower()
                for k in ("heavy", "very heavy", "extremely", "cyclone", "red", "orange", "severe")
            )
            return {
                "severity": "severe" if is_severe else "warning",
                "title": f"IMD Local Weather Warning — {city_name}",
                "description": warn,
                "location": f"{city_name}, {state}" if state else city_name,
                "validPeriod": f"Forecast day {idx + 1} ({day_obj.get('date', 'Upcoming')})",
            }

    # 2. Check national IMD press release sections if relevant
    if imd_context and imd_context.get("status") == "ok":
        sections = imd_context.get("sections") or {}
        warning_text = str(
            sections.get("rainfall_warnings")
            or sections.get("warning")
            or sections.get("impact_expected")
            or ""
        ).strip()
        if warning_text:
            clipped = " ".join(warning_text.split())[:320]
            if len(warning_text) > 320:
                clipped = clipped.rsplit(" ", 1)[0] + "..."
            is_severe = any(
                k in clipped.lower()
                for k in ("very heavy", "extremely heavy", "cyclone", "depression", "heat wave", "severe")
            )
            return {
                "severity": "severe" if is_severe else "warning",
                "title": "IMD National Weather Bulletin Advisory",
                "description": clipped,
                "location": state or "India (National IMD Bulletin)",
                "validPeriod": "Latest IMD Press Release",
            }

    return None


def _build_insight(
    location: Dict[str, Any],
    current: Optional[Dict[str, Any]],
    seven_day: Optional[List[Dict[str, Any]]],
    alert: Optional[Dict[str, Any]],
) -> Optional[Dict[str, str]]:
    if not current and not seven_day:
        return None

    city = str(location.get("name") or "this location")
    if current:
        obs = (
            f"{city} is currently around {current['temperatureC']}°C ({current['condition'].lower()}) "
            f"with {current['humidityPercent']}% humidity and {current['windKph']} km/h {current['windDirection']} winds."
        )
    else:
        obs = f"Multi-day outlook retrieved from IMD Mausamgram NWP grid for {city}."

    if alert:
        why = alert["description"]
    elif seven_day:
        highs = [d["maxC"] for d in seven_day]
        lows = [d["minC"] for d in seven_day]
        rain_days = [d["day"] for d in seven_day if d["conditionCode"] in ("rain", "heavy-rain", "storm")]
        if rain_days:
            why = (
                f"Temperatures range between {min(lows)}°C and {max(highs)}°C over the forecast window, "
                f"with rainfall expected on {', '.join(rain_days[:3])}."
            )
        else:
            why = (
                f"Dry conditions dominate the {len(seven_day)}-day outlook with temperatures between "
                f"{min(lows)}°C and {max(highs)}°C."
            )
    else:
        why = "Based on the latest available IMD Mausamgram NWP grid run."

    if current and current["conditionCode"] in ("rain", "heavy-rain", "storm"):
        rec = "Carry rain protection and allow extra travel time; monitor local IMD updates."
    elif current and current["temperatureC"] >= 37:
        rec = "Stay hydrated, avoid prolonged midday sun exposure, and plan outdoor activity for early morning or evening."
    elif alert:
        rec = "Review the IMD advisory above before scheduling outdoor or travel plans."
    else:
        rec = "Conditions look favorable for routine outdoor plans."

    return {
        "observation": obs,
        "whyItMatters": why,
        "recommendation": rec,
    }


def _build_sources(
    daily_result: Optional[Dict[str, Any]],
    hourly_result: Optional[Dict[str, Any]],
    imd_context: Optional[Dict[str, Any]],
) -> List[Dict[str, Any]]:
    now_label = datetime.now(timezone.utc).strftime("%d %b %Y %H:%M UTC")
    sources: List[Dict[str, Any]] = []

    if (daily_result and daily_result.get("status") == "ok") or (
        hourly_result and hourly_result.get("status") == "ok"
    ):
        sources.append(
            {
                "name": "IMD Mausamgram NWP Forecast",
                "updated_label": f"Fetched {now_label}",
                "url": "https://mausamgram.imd.gov.in/",
            }
        )

    if imd_context and imd_context.get("status") == "ok":
        sources.append(
            {
                "name": imd_context.get("document_type") or "IMD Press Release Bulletin",
                "updated_label": f"Fetched {now_label}",
                "url": imd_context.get("source_url")
                or "https://internal.imd.gov.in/pages/press_release_mausam.php",
            }
        )

    return sources


def build_chat_payload(
    location: Dict[str, Any],
    daily_result: Optional[Dict[str, Any]],
    hourly_result: Optional[Dict[str, Any]],
    imd_context: Optional[Dict[str, Any]],
    custom_reply: Optional[str] = None,
) -> Dict[str, Any]:
    """Build {reply, structured_weather, sources} for POST /api/chat."""
    daily_days = _extract_daily_days(daily_result)
    current = _build_current(location, daily_days, hourly_result)
    hourly = _build_hourly_strip(hourly_result)
    seven_day = _build_seven_day(daily_days)
    alert = _build_alert(location, daily_days, imd_context)
    insight = _build_insight(location, current, seven_day, alert)
    sources = _build_sources(daily_result, hourly_result, imd_context)

    structured_weather: Optional[Dict[str, Any]] = None
    if any([current, hourly, seven_day, alert, insight]):
        structured_weather = {
            "current": current,
            "hourly": hourly,
            "seven_day": seven_day,
            "alert": alert,
            "insight": insight,
        }

    if custom_reply and custom_reply.strip():
        reply = custom_reply.strip()
    elif current:
        city = current["location"]
        reply = (
            f"Live IMD Mausamgram forecast for {city}: {current['temperatureC']}°C, "
            f"{current['condition'].lower()}, humidity {current['humidityPercent']}%, "
            f"wind {current['windKph']} km/h {current['windDirection']}."
        )
        if seven_day:
            reply += f" {len(seven_day)}-day range: {min(d['minC'] for d in seven_day)}°C to {max(d['maxC'] for d in seven_day)}°C."
        if alert:
            reply += f" Active advisory: {alert['title']}."
    elif imd_context and imd_context.get("status") == "ok":
        sections = imd_context.get("sections") or {}
        summary = sections.get("forecast") or sections.get("weather_forecast") or sections.get("warning") or ""
        reply = " ".join(str(summary).split())[:500] or "Retrieved latest IMD national weather bulletin."
    else:
        reply = f"Unable to retrieve live forecast data for {location.get('name', 'the requested location')}."

    return {
        "reply": reply,
        "structured_weather": structured_weather,
        "sources": sources,
    }
