/**
 * Illustrative Weather Scenarios for Frontend Batch 3
 * ---------------------------------------------------------------------------
 * IMPORTANT: All weather metrics, hourly profiles, seven-day outlooks, alerts,
 * and insights below are static illustrative fixtures for UI development.
 * They are NOT live atmospheric observations or real-time forecasts.
 *
 * @typedef {'sunny'|'partly-cloudy'|'cloudy'|'rain'|'heavy-rain'|'storm'|'wind'} WeatherConditionCode
 *
 * @typedef {Object} CurrentWeather
 * @property {string} location
 * @property {string} country
 * @property {number} temperatureC
 * @property {string} condition
 * @property {WeatherConditionCode} conditionCode
 * @property {number} feelsLikeC
 * @property {number} humidityPercent
 * @property {number} windKph
 * @property {string} windDirection
 * @property {number} precipitationChancePercent
 *
 * @typedef {Object} HourlyPoint
 * @property {string} time
 * @property {WeatherConditionCode} conditionCode
 * @property {string} condition
 * @property {number} tempC
 * @property {number} [rainChancePercent]
 *
 * @typedef {Object} DailyPoint
 * @property {string} day
 * @property {WeatherConditionCode} conditionCode
 * @property {string} condition
 * @property {number} minC
 * @property {number} maxC
 *
 * @typedef {Object} WeatherAlertData
 * @property {'warning'|'severe'} severity
 * @property {string} title
 * @property {string} description
 * @property {string} location
 * @property {string} validPeriod
 *
 * @typedef {Object} WeatherInsightData
 * @property {string} observation
 * @property {string} whyItMatters
 * @property {string} recommendation
 *
 * @typedef {Object} WeatherSourceItem
 * @property {string} name
 * @property {string} [updatedLabel]
 * @property {string|null} [url]
 *
 * @typedef {Object} WeatherResponsePayload
 * @property {string} cityKey
 * @property {boolean} isSample
 * @property {string} sampleNotice
 * @property {CurrentWeather} current
 * @property {HourlyPoint[]} hourly
 * @property {DailyPoint[]} sevenDay
 * @property {WeatherAlertData|null} alert
 * @property {WeatherInsightData} insight
 * @property {WeatherSourceItem[]} sources
 */

const SAMPLE_NOTICE =
  'Illustrative weather scenario — not live observations';

const COMMON_REFERENCE_SOURCES = [
  {
    name: 'Agentic Weather AI — Illustrative Weather Dataset',
    updatedLabel: 'Static sample scenario · No live feed',
    url: null,
  },
  {
    name: 'WMO World Weather Information Service',
    updatedLabel: 'Reference portal · Not queried live',
    url: 'https://worldweather.wmo.int/',
  },
];

/** @type {Record<string, WeatherResponsePayload>} */
export const MOCK_WEATHER_BY_CITY = {
  chennai: {
    cityKey: 'chennai',
    isSample: true,
    sampleNotice: SAMPLE_NOTICE,
    current: {
      location: 'Chennai',
      country: 'India',
      temperatureC: 32,
      condition: 'Partly Cloudy & Humid',
      conditionCode: 'partly-cloudy',
      feelsLikeC: 37,
      humidityPercent: 74,
      windKph: 19,
      windDirection: 'ESE',
      precipitationChancePercent: 25,
    },
    hourly: [
      { time: '13:00', conditionCode: 'sunny', condition: 'Warm Sun', tempC: 33, rainChancePercent: 10 },
      { time: '14:00', conditionCode: 'partly-cloudy', condition: 'Partly Cloudy', tempC: 33, rainChancePercent: 15 },
      { time: '15:00', conditionCode: 'partly-cloudy', condition: 'Partly Cloudy', tempC: 32, rainChancePercent: 20 },
      { time: '16:00', conditionCode: 'partly-cloudy', condition: 'Sea Breeze', tempC: 31, rainChancePercent: 25 },
      { time: '17:00', conditionCode: 'cloudy', condition: 'Increasing Cloud', tempC: 30, rainChancePercent: 30 },
      { time: '18:00', conditionCode: 'rain', condition: 'Light Shower', tempC: 29, rainChancePercent: 45 },
      { time: '19:00', conditionCode: 'partly-cloudy', condition: 'Humid Breeze', tempC: 28, rainChancePercent: 25 },
      { time: '20:00', conditionCode: 'partly-cloudy', condition: 'Partly Cloudy', tempC: 28, rainChancePercent: 15 },
      { time: '21:00', conditionCode: 'cloudy', condition: 'Coastal Cloud', tempC: 27, rainChancePercent: 15 },
      { time: '22:00', conditionCode: 'cloudy', condition: 'Warm & Humid', tempC: 27, rainChancePercent: 10 },
      { time: '23:00', conditionCode: 'partly-cloudy', condition: 'Mild', tempC: 26, rainChancePercent: 10 },
      { time: '00:00', conditionCode: 'partly-cloudy', condition: 'Mild', tempC: 26, rainChancePercent: 10 },
    ],
    sevenDay: [
      { day: 'Day 1', conditionCode: 'partly-cloudy', condition: 'Partly Cloudy', minC: 26, maxC: 33 },
      { day: 'Day 2', conditionCode: 'sunny', condition: 'Warm & Bright', minC: 26, maxC: 34 },
      { day: 'Day 3', conditionCode: 'partly-cloudy', condition: 'Coastal Breeze', minC: 25, maxC: 33 },
      { day: 'Day 4', conditionCode: 'rain', condition: 'Evening Showers', minC: 25, maxC: 31 },
      { day: 'Day 5', conditionCode: 'cloudy', condition: 'Cloudy Intervals', minC: 25, maxC: 31 },
      { day: 'Day 6', conditionCode: 'partly-cloudy', condition: 'Partly Cloudy', minC: 26, maxC: 32 },
      { day: 'Day 7', conditionCode: 'sunny', condition: 'Mostly Sunny', minC: 26, maxC: 33 },
    ],
    alert: {
      severity: 'warning',
      title: 'Coastal Heat & Humidity Advisory',
      description:
        'High afternoon humidity combines with warm temperatures to raise apparent heat-index values above comfortable outdoor thresholds.',
      location: 'Chennai Metropolitan & Coastal Belt',
      validPeriod: 'Window: 12:00–16:30 local',
    },
    insight: {
      observation:
        'Apparent temperature sits 5°C above air temperature due to 74% coastal humidity ahead of the late-afternoon sea breeze.',
      whyItMatters:
        'High moisture slows evaporative cooling, increasing heat strain during midday transit even under partial cloud cover.',
      recommendation:
        'Schedule outdoor errands before 10:30 or after 17:00 when the onshore breeze and brief shower risk soften surface heat.',
    },
    sources: COMMON_REFERENCE_SOURCES,
  },

  mumbai: {
    cityKey: 'mumbai',
    isSample: true,
    sampleNotice: SAMPLE_NOTICE,
    current: {
      location: 'Mumbai',
      country: 'India',
      temperatureC: 28,
      condition: 'Heavy Rain & Gusty Breeze',
      conditionCode: 'heavy-rain',
      feelsLikeC: 32,
      humidityPercent: 89,
      windKph: 29,
      windDirection: 'WSW',
      precipitationChancePercent: 85,
    },
    hourly: [
      { time: '13:00', conditionCode: 'heavy-rain', condition: 'Heavy Rain', tempC: 28, rainChancePercent: 85 },
      { time: '14:00', conditionCode: 'heavy-rain', condition: 'Squally Rain', tempC: 27, rainChancePercent: 90 },
      { time: '15:00', conditionCode: 'storm', condition: 'Thundershower', tempC: 27, rainChancePercent: 85 },
      { time: '16:00', conditionCode: 'rain', condition: 'Steady Rain', tempC: 27, rainChancePercent: 75 },
      { time: '17:00', conditionCode: 'rain', condition: 'Moderate Rain', tempC: 26, rainChancePercent: 70 },
      { time: '18:00', conditionCode: 'rain', condition: 'Passing Showers', tempC: 26, rainChancePercent: 60 },
      { time: '19:00', conditionCode: 'cloudy', condition: 'Overcast', tempC: 26, rainChancePercent: 45 },
      { time: '20:00', conditionCode: 'rain', condition: 'Light Rain', tempC: 26, rainChancePercent: 50 },
      { time: '21:00', conditionCode: 'rain', condition: 'Showers', tempC: 25, rainChancePercent: 55 },
      { time: '22:00', conditionCode: 'cloudy', condition: 'Damp & Breezy', tempC: 25, rainChancePercent: 40 },
      { time: '23:00', conditionCode: 'cloudy', condition: 'Overcast', tempC: 25, rainChancePercent: 35 },
      { time: '00:00', conditionCode: 'rain', condition: 'Coastal Shower', tempC: 25, rainChancePercent: 45 },
    ],
    sevenDay: [
      { day: 'Day 1', conditionCode: 'heavy-rain', condition: 'Heavy Rain', minC: 25, maxC: 28 },
      { day: 'Day 2', conditionCode: 'rain', condition: 'Frequent Showers', minC: 25, maxC: 29 },
      { day: 'Day 3', conditionCode: 'storm', condition: 'Thunderstorms', minC: 24, maxC: 28 },
      { day: 'Day 4', conditionCode: 'rain', condition: 'Intermittent Rain', minC: 25, maxC: 29 },
      { day: 'Day 5', conditionCode: 'cloudy', condition: 'Humid & Overcast', minC: 25, maxC: 30 },
      { day: 'Day 6', conditionCode: 'rain', condition: 'Afternoon Showers', minC: 26, maxC: 30 },
      { day: 'Day 7', conditionCode: 'partly-cloudy', condition: 'Partly Cloudy', minC: 26, maxC: 31 },
    ],
    alert: {
      severity: 'severe',
      title: 'Severe Urban Downpour & Waterlogging Alert',
      description:
        'Persistent moisture convergence off the Arabian Sea brings bursts of intense rainfall and reduced visibility during peak commute hours.',
      location: 'Mumbai City, Western & Harbour Suburbs',
      validPeriod: 'Window: Next 6 hours',
    },
    insight: {
      observation:
        'Relative humidity is elevated at 89% alongside persistent west-southwest onshore gusts near 29 km/h.',
      whyItMatters:
        'Continuous moisture inflow sustains repeated heavy rain bands rather than isolated passing showers, increasing localized drainage delays.',
      recommendation:
        'Allow extra travel buffer for low-lying corridors, keep waterproof outerwear accessible, and favor covered transit during afternoon bursts.',
    },
    sources: COMMON_REFERENCE_SOURCES,
  },

  london: {
    cityKey: 'london',
    isSample: true,
    sampleNotice: SAMPLE_NOTICE,
    current: {
      location: 'London',
      country: 'United Kingdom',
      temperatureC: 13,
      condition: 'Overcast with Light Breeze',
      conditionCode: 'cloudy',
      feelsLikeC: 11,
      humidityPercent: 78,
      windKph: 16,
      windDirection: 'W',
      precipitationChancePercent: 30,
    },
    hourly: [
      { time: '13:00', conditionCode: 'cloudy', condition: 'Overcast', tempC: 13, rainChancePercent: 25 },
      { time: '14:00', conditionCode: 'cloudy', condition: 'Mostly Cloudy', tempC: 14, rainChancePercent: 20 },
      { time: '15:00', conditionCode: 'partly-cloudy', condition: 'Bright Intervals', tempC: 14, rainChancePercent: 15 },
      { time: '16:00', conditionCode: 'cloudy', condition: 'Cloudy', tempC: 13, rainChancePercent: 25 },
      { time: '17:00', conditionCode: 'rain', condition: 'Light Drizzle', tempC: 12, rainChancePercent: 45 },
      { time: '18:00', conditionCode: 'rain', condition: 'Spotty Rain', tempC: 11, rainChancePercent: 50 },
      { time: '19:00', conditionCode: 'cloudy', condition: 'Cloudy', tempC: 11, rainChancePercent: 30 },
      { time: '20:00', conditionCode: 'cloudy', condition: 'Cool & Damp', tempC: 10, rainChancePercent: 20 },
      { time: '21:00', conditionCode: 'partly-cloudy', condition: 'Partly Cloudy', tempC: 10, rainChancePercent: 15 },
      { time: '22:00', conditionCode: 'partly-cloudy', condition: 'Cool', tempC: 9, rainChancePercent: 10 },
      { time: '23:00', conditionCode: 'cloudy', condition: 'Patchy Cloud', tempC: 9, rainChancePercent: 15 },
      { time: '00:00', conditionCode: 'cloudy', condition: 'Cool', tempC: 8, rainChancePercent: 15 },
    ],
    sevenDay: [
      { day: 'Day 1', conditionCode: 'cloudy', condition: 'Overcast & Cool', minC: 8, maxC: 14 },
      { day: 'Day 2', conditionCode: 'rain', condition: 'Passing Drizzle', minC: 9, maxC: 13 },
      { day: 'Day 3', conditionCode: 'partly-cloudy', condition: 'Crisp & Bright', minC: 7, maxC: 15 },
      { day: 'Day 4', conditionCode: 'sunny', condition: 'Clear Intervals', minC: 8, maxC: 16 },
      { day: 'Day 5', conditionCode: 'cloudy', condition: 'Mild Cloud', minC: 9, maxC: 15 },
      { day: 'Day 6', conditionCode: 'rain', condition: 'Afternoon Rain', minC: 8, maxC: 12 },
      { day: 'Day 7', conditionCode: 'partly-cloudy', condition: 'Settled', minC: 7, maxC: 14 },
    ],
    alert: null,
    insight: {
      observation:
        'A narrow Atlantic cloud band introduces brief early-evening drizzle before giving way to a drier, brighter mid-week ridge.',
      whyItMatters:
        'Daytime temperatures stay mild around 13–16°C, yet westerly breezes make shaded streets feel 2–3°C cooler after sunset.',
      recommendation:
        'Dress in light breathable layers with a water-resistant outer shell for the 17:00–19:00 window, then expect cleaner walking conditions mid-week.',
    },
    sources: COMMON_REFERENCE_SOURCES,
  },

  tokyo: {
    cityKey: 'tokyo',
    isSample: true,
    sampleNotice: SAMPLE_NOTICE,
    current: {
      location: 'Tokyo',
      country: 'Japan',
      temperatureC: 18,
      condition: 'Light Rain Showers',
      conditionCode: 'rain',
      feelsLikeC: 17,
      humidityPercent: 81,
      windKph: 14,
      windDirection: 'NE',
      precipitationChancePercent: 70,
    },
    hourly: [
      { time: '13:00', conditionCode: 'rain', condition: 'Light Rain', tempC: 18, rainChancePercent: 70 },
      { time: '14:00', conditionCode: 'rain', condition: 'Scattered Rain', tempC: 18, rainChancePercent: 65 },
      { time: '15:00', conditionCode: 'cloudy', condition: 'Damp Overcast', tempC: 17, rainChancePercent: 45 },
      { time: '16:00', conditionCode: 'rain', condition: 'Evening Shower', tempC: 17, rainChancePercent: 60 },
      { time: '17:00', conditionCode: 'rain', condition: 'Light Rain', tempC: 16, rainChancePercent: 55 },
      { time: '18:00', conditionCode: 'cloudy', condition: 'Cloudy', tempC: 16, rainChancePercent: 35 },
      { time: '19:00', conditionCode: 'cloudy', condition: 'Cloudy', tempC: 15, rainChancePercent: 25 },
      { time: '20:00', conditionCode: 'partly-cloudy', condition: 'Clearing', tempC: 15, rainChancePercent: 15 },
      { time: '21:00', conditionCode: 'partly-cloudy', condition: 'Cool Breeze', tempC: 14, rainChancePercent: 10 },
      { time: '22:00', conditionCode: 'partly-cloudy', condition: 'Clearer Sky', tempC: 14, rainChancePercent: 10 },
      { time: '23:00', conditionCode: 'partly-cloudy', condition: 'Cool', tempC: 13, rainChancePercent: 5 },
      { time: '00:00', conditionCode: 'partly-cloudy', condition: 'Cool', tempC: 13, rainChancePercent: 5 },
    ],
    sevenDay: [
      { day: 'Day 1', conditionCode: 'rain', condition: 'Light Showers', minC: 13, maxC: 18 },
      { day: 'Day 2', conditionCode: 'partly-cloudy', condition: 'Clearing Skies', minC: 12, maxC: 20 },
      { day: 'Day 3', conditionCode: 'sunny', condition: 'Crisp & Sunny', minC: 11, maxC: 21 },
      { day: 'Day 4', conditionCode: 'sunny', condition: 'Clear & Mild', minC: 12, maxC: 22 },
      { day: 'Day 5', conditionCode: 'partly-cloudy', condition: 'Partly Cloudy', minC: 13, maxC: 20 },
      { day: 'Day 6', conditionCode: 'rain', condition: 'Late Rain', minC: 14, maxC: 18 },
      { day: 'Day 7', conditionCode: 'partly-cloudy', condition: 'Breezy & Mild', minC: 12, maxC: 19 },
    ],
    alert: null,
    insight: {
      observation:
        'Intermittent coastal showers persist through late afternoon (55–70% chance) before a crisp clearing trend arrives overnight.',
      whyItMatters:
        'Rainfall intensity stays light rather than stormy, so brief wet sidewalks are more likely than prolonged downpours.',
      recommendation:
        'Carry a compact folding umbrella or packable rain jacket for daytime transit; tomorrow opens dry and noticeably brighter.',
    },
    sources: COMMON_REFERENCE_SOURCES,
  },

  'san-francisco': {
    cityKey: 'san-francisco',
    isSample: true,
    sampleNotice: SAMPLE_NOTICE,
    current: {
      location: 'San Francisco',
      country: 'United States',
      temperatureC: 15,
      condition: 'Coastal Marine Layer',
      conditionCode: 'partly-cloudy',
      feelsLikeC: 14,
      humidityPercent: 76,
      windKph: 18,
      windDirection: 'WNW',
      precipitationChancePercent: 10,
    },
    hourly: [
      { time: '07:00', conditionCode: 'cloudy', condition: 'Morning Mist', tempC: 12, rainChancePercent: 15 },
      { time: '08:00', conditionCode: 'cloudy', condition: 'Cool Marine Layer', tempC: 13, rainChancePercent: 10 },
      { time: '09:00', conditionCode: 'partly-cloudy', condition: 'Mist Lifting', tempC: 14, rainChancePercent: 10 },
      { time: '10:00', conditionCode: 'partly-cloudy', condition: 'Brightening', tempC: 15, rainChancePercent: 5 },
      { time: '11:00', conditionCode: 'sunny', condition: 'Clear & Crisp', tempC: 17, rainChancePercent: 5 },
      { time: '12:00', conditionCode: 'sunny', condition: 'Sunny Breeze', tempC: 18, rainChancePercent: 5 },
      { time: '13:00', conditionCode: 'sunny', condition: 'Pleasant Sun', tempC: 19, rainChancePercent: 5 },
      { time: '14:00', conditionCode: 'wind', condition: 'Afternoon Breeze', tempC: 19, rainChancePercent: 5 },
      { time: '15:00', conditionCode: 'wind', condition: 'Breezy', tempC: 18, rainChancePercent: 5 },
      { time: '16:00', conditionCode: 'partly-cloudy', condition: 'Coastal Breeze', tempC: 16, rainChancePercent: 10 },
      { time: '17:00', conditionCode: 'cloudy', condition: 'Returning Fog', tempC: 14, rainChancePercent: 10 },
      { time: '18:00', conditionCode: 'cloudy', condition: 'Cool Evening', tempC: 13, rainChancePercent: 10 },
    ],
    sevenDay: [
      { day: 'Day 1', conditionCode: 'partly-cloudy', condition: 'Morning Mist', minC: 11, maxC: 19 },
      { day: 'Day 2', conditionCode: 'sunny', condition: 'Sunny & Mild', minC: 12, maxC: 20 },
      { day: 'Day 3', conditionCode: 'partly-cloudy', condition: 'Bay Breeze', minC: 11, maxC: 18 },
      { day: 'Day 4', conditionCode: 'cloudy', condition: 'Coastal Fog', minC: 10, maxC: 17 },
      { day: 'Day 5', conditionCode: 'partly-cloudy', condition: 'Partly Cloudy', minC: 11, maxC: 18 },
      { day: 'Day 6', conditionCode: 'sunny', condition: 'Bright & Calm', minC: 12, maxC: 21 },
      { day: 'Day 7', conditionCode: 'partly-cloudy', condition: 'Mild Breeze', minC: 11, maxC: 19 },
    ],
    alert: null,
    insight: {
      observation:
        'Early coastal mist clears steadily between 09:30 and 11:00 as sunshine warms bayside corridors to 17–18°C.',
      whyItMatters:
        'Pre-09:00 runs feel damp and chilly along the waterfront, while afternoon WNW gusts pick up noticeably after 13:30.',
      recommendation:
        'Target a 10:00–11:30 window for the best balance of clear air, mild warmth, and lighter wind before noon.',
    },
    sources: COMMON_REFERENCE_SOURCES,
  },
};

const CITY_MATCHERS = [
  { key: 'chennai', patterns: [/\bchennai\b/i, /\bmadras\b/i] },
  { key: 'mumbai', patterns: [/\bmumbai\b/i, /\bbombay\b/i] },
  { key: 'london', patterns: [/\blondon\b/i] },
  { key: 'tokyo', patterns: [/\btokyo\b/i] },
  { key: 'san-francisco', patterns: [/\bsan francisco\b/i, /\bsf\b/i] },
];

function buildIntroForQuery(query, payload) {
  const q = query.toLowerCase();
  const { location } = payload.current;

  if (/umbrella|rain jacket|pack|rain|wet/.test(q)) {
    return `Here is an illustrative sample outlook for ${location}, highlighting precipitation chances, hourly progression, and practical packing guidance.`;
  }

  if (/seven[- ]day|week|overview|summary/.test(q)) {
    return `Here is an illustrative seven-day sample overview for ${location}, pairing current profile conditions with the broader weekly range.`;
  }

  if (/humidity|unusual|alert|advisory/.test(q)) {
    return `Here is an illustrative atmospheric profile for ${location}, focusing on moisture levels, comfort indicators, and any sample advisories.`;
  }

  if (/run|morning|before noon|best time/.test(q)) {
    return `Here is an illustrative timing breakdown for ${location}, showing hourly temperatures, wind, and sky conditions across the day.`;
  }

  return `Here is an illustrative weather briefing for ${location} based on static sample data while backend services are disconnected.`;
}

/**
 * Resolve a user query into a structured assistant response.
 *
 * @param {string} query
 * @returns {{ intro: string, weather: WeatherResponsePayload | null }}
 */
export function resolveMockWeatherResponse(query) {
  const matched = CITY_MATCHERS.find(({ patterns }) =>
    patterns.some((pattern) => pattern.test(query))
  );

  if (!matched) {
    return {
      intro:
        'This frontend preview currently includes illustrative weather scenarios for Chennai, Mumbai, London, Tokyo, and San Francisco. Ask about any of those cities to inspect the full weather briefing layout.',
      weather: null,
    };
  }

  const payload = MOCK_WEATHER_BY_CITY[matched.key];
  return {
    intro: buildIntroForQuery(query, payload),
    weather: payload,
  };
}
