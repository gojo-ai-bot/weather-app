/* ============================================================
   Weather App — app.js
   Vanilla JS, no dependencies. Uses Open-Meteo APIs (free).
   ============================================================ */

'use strict';

// ── API Endpoints ──────────────────────────────────────────
const GEO_API    = 'https://geocoding-api.open-meteo.com/v1/search';
const WEATHER_API = 'https://api.open-meteo.com/v1/forecast';

// ── Weather code → { label, emoji } ───────────────────────
// Ref: https://open-meteo.com/en/docs#weathervariables
const WEATHER_CODES = {
  0:  { label: 'Clear sky',       emoji: '☀️'  },
  1:  { label: 'Mainly clear',    emoji: '🌤️' },
  2:  { label: 'Partly cloudy',   emoji: '⛅'  },
  3:  { label: 'Overcast',        emoji: '☁️'  },
  45: { label: 'Foggy',           emoji: '🌫️' },
  48: { label: 'Icy fog',         emoji: '🌫️' },
  51: { label: 'Light drizzle',   emoji: '🌦️' },
  53: { label: 'Drizzle',         emoji: '🌧️' },
  55: { label: 'Heavy drizzle',   emoji: '🌧️' },
  61: { label: 'Light rain',      emoji: '🌧️' },
  63: { label: 'Rain',            emoji: '🌧️' },
  65: { label: 'Heavy rain',      emoji: '🌧️' },
  71: { label: 'Light snow',      emoji: '❄️'  },
  73: { label: 'Snow',            emoji: '❄️'  },
  75: { label: 'Heavy snow',      emoji: '❄️'  },
  77: { label: 'Snow grains',     emoji: '❄️'  },
  80: { label: 'Light showers',   emoji: '🌦️' },
  81: { label: 'Showers',         emoji: '🌦️' },
  82: { label: 'Heavy showers',   emoji: '🌦️' },
  95: { label: 'Thunderstorm',    emoji: '⛈️' },
  96: { label: 'Thunderstorm + hail', emoji: '⛈️' },
  99: { label: 'Severe thunderstorm', emoji: '⛈️' },
};

// Default fallback when code is not in the map
const UNKNOWN_CONDITION = { label: 'Unknown', emoji: '🌡️' };

// ── Default location (Melbourne, AU) used if geolocation denied ──
const DEFAULT_LAT  = -37.8136;
const DEFAULT_LON  = 144.9631;
const DEFAULT_NAME = 'Melbourne, Australia';

// ── App State ──────────────────────────────────────────────
const state = {
  temperatureCelsius: null,   // always stored in °C
  unit: 'C',                  // 'C' or 'F'
  isDark: false,              // current theme
  locationName: '',
  humidity: null,
  windSpeed: null,
  weatherCode: null,
};

// ── DOM References ─────────────────────────────────────────
const els = {
  themeToggle:      document.getElementById('themeToggle'),
  themeIcon:        document.getElementById('themeIcon'),
  searchInput:      document.getElementById('searchInput'),
  searchBtn:        document.getElementById('searchBtn'),
  errorMsg:         document.getElementById('errorMsg'),
  loadingSpinner:   document.getElementById('loadingSpinner'),
  weatherCard:      document.getElementById('weatherCard'),
  locationName:     document.getElementById('locationName'),
  weatherEmoji:     document.getElementById('weatherEmoji'),
  weatherCondition: document.getElementById('weatherCondition'),
  temperature:      document.getElementById('temperature'),
  humidity:         document.getElementById('humidity'),
  windSpeed:        document.getElementById('windSpeed'),
  lastUpdated:      document.getElementById('lastUpdated'),
  unitC:            document.getElementById('unitC'),
  unitF:            document.getElementById('unitF'),
};

// ============================================================
// Theme helpers
// ============================================================

/** Apply theme to <html> element and update button icon. */
function applyTheme(isDark) {
  state.isDark = isDark;

  // Using classes on <html> so CSS variables cascade correctly
  if (isDark) {
    document.documentElement.classList.add('dark-mode');
    // Prevent the media-query from overriding when user explicitly chose light
    document.documentElement.classList.remove('light-forced');
  } else {
    document.documentElement.classList.remove('dark-mode');
    // Mark explicitly as light so @media prefers-color-scheme: dark is suppressed
    document.documentElement.classList.add('light-forced');
  }

  els.themeIcon.textContent = isDark ? '☀️' : '🌙';
  localStorage.setItem('theme', isDark ? 'dark' : 'light');
}

/** Load saved theme; fall back to system preference. */
function initTheme() {
  const saved = localStorage.getItem('theme');
  if (saved === 'dark')  { applyTheme(true);  return; }
  if (saved === 'light') { applyTheme(false); return; }
  // No saved preference — follow system
  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  // Don't call applyTheme here so we don't set localStorage yet
  state.isDark = prefersDark;
  els.themeIcon.textContent = prefersDark ? '☀️' : '🌙';
}

els.themeToggle.addEventListener('click', () => {
  applyTheme(!state.isDark);
});

// ============================================================
// Unit helpers
// ============================================================

function celsiusToFahrenheit(c) { return (c * 9/5) + 32; }

function formatTemp(celsius) {
  if (celsius === null) return '—';
  const val = state.unit === 'C' ? celsius : celsiusToFahrenheit(celsius);
  return `${Math.round(val)}°${state.unit}`;
}

/** Switch between °C and °F, re-render temperature. */
function setUnit(unit) {
  state.unit = unit;
  localStorage.setItem('unit', unit);

  els.unitC.classList.toggle('active', unit === 'C');
  els.unitF.classList.toggle('active', unit === 'F');
  els.unitC.setAttribute('aria-pressed', unit === 'C' ? 'true' : 'false');
  els.unitF.setAttribute('aria-pressed', unit === 'F' ? 'true' : 'false');

  if (state.temperatureCelsius !== null) {
    els.temperature.textContent = formatTemp(state.temperatureCelsius);
  }
}

/** Load saved unit preference (default: °C). */
function initUnit() {
  const saved = localStorage.getItem('unit');
  setUnit(saved === 'F' ? 'F' : 'C');
}

els.unitC.addEventListener('click', () => setUnit('C'));
els.unitF.addEventListener('click', () => setUnit('F'));

// ============================================================
// UI state helpers
// ============================================================

function showLoading() {
  els.loadingSpinner.removeAttribute('hidden');
  els.weatherCard.setAttribute('hidden', '');
  els.errorMsg.setAttribute('hidden', '');
  els.errorMsg.textContent = '';
}

function showError(msg) {
  els.loadingSpinner.setAttribute('hidden', '');
  els.weatherCard.setAttribute('hidden', '');
  els.errorMsg.removeAttribute('hidden');
  els.errorMsg.textContent = `⚠️ ${msg}`;
}

function showWeather() {
  els.loadingSpinner.setAttribute('hidden', '');
  els.errorMsg.setAttribute('hidden', '');
  els.weatherCard.removeAttribute('hidden');
}

// ============================================================
// Weather rendering
// ============================================================

/** Render weather data into the card. */
function renderWeather(data) {
  const { temperature_2m, relative_humidity_2m, weather_code, wind_speed_10m } = data.current;

  state.temperatureCelsius = temperature_2m;
  state.humidity           = relative_humidity_2m;
  state.windSpeed          = wind_speed_10m;
  state.weatherCode        = weather_code;

  const condition = WEATHER_CODES[weather_code] ?? UNKNOWN_CONDITION;

  els.locationName.textContent     = state.locationName;
  els.weatherEmoji.textContent     = condition.emoji;
  els.weatherCondition.textContent = condition.label;
  els.temperature.textContent      = formatTemp(temperature_2m);
  els.humidity.textContent         = `${relative_humidity_2m}%`;
  els.windSpeed.textContent        = `${Math.round(wind_speed_10m)} km/h`;
  els.lastUpdated.textContent      = `Updated ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;

  showWeather();
}

// ============================================================
// Fetch helpers
// ============================================================

/**
 * Fetch current weather from Open-Meteo for given coordinates.
 * @param {number} lat
 * @param {number} lon
 */
async function fetchWeather(lat, lon) {
  const params = new URLSearchParams({
    latitude:  lat,
    longitude: lon,
    current: 'temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m',
    wind_speed_unit: 'kmh',
    timezone: 'auto',
  });

  const res = await fetch(`${WEATHER_API}?${params}`);
  if (!res.ok) throw new Error(`Weather API error: ${res.status}`);
  return res.json();
}

/**
 * Geocode a city name using Open-Meteo Geocoding API.
 * Returns { name, latitude, longitude, country } or null if not found.
 * @param {string} city
 */
async function geocodeCity(city) {
  const params = new URLSearchParams({ name: city, count: 1, language: 'en', format: 'json' });
  const res = await fetch(`${GEO_API}?${params}`);
  if (!res.ok) throw new Error(`Geocoding API error: ${res.status}`);
  const data = await res.json();
  if (!data.results || data.results.length === 0) return null;
  const r = data.results[0];
  return {
    name:      [r.name, r.admin1, r.country].filter(Boolean).join(', '),
    latitude:  r.latitude,
    longitude: r.longitude,
  };
}

// ============================================================
// Load weather for a given coordinate + display name
// ============================================================

async function loadWeatherForCoords(lat, lon, name) {
  showLoading();
  state.locationName = name;
  try {
    const data = await fetchWeather(lat, lon);
    renderWeather(data);
  } catch (err) {
    console.error(err);
    showError('Could not load weather data. Please try again.');
  }
}

// ============================================================
// Geolocation
// ============================================================

function requestGeolocation() {
  if (!navigator.geolocation) {
    // Browser doesn't support geolocation — use Melbourne
    loadWeatherForCoords(DEFAULT_LAT, DEFAULT_LON, DEFAULT_NAME);
    return;
  }

  navigator.geolocation.getCurrentPosition(
    // Success
    async (pos) => {
      const { latitude, longitude } = pos.coords;
      // Reverse geocode with Open-Meteo (it doesn't support reverse, so just show coords
      // and attempt a name lookup by searching for the closest result)
      // For simplicity, use the coordinates; we'll do a display name via the search API.
      const name = await reverseGeocode(latitude, longitude);
      loadWeatherForCoords(latitude, longitude, name);
    },
    // Denied / error
    () => {
      loadWeatherForCoords(DEFAULT_LAT, DEFAULT_LON, DEFAULT_NAME);
    },
    { timeout: 10000, maximumAge: 60000 }
  );
}

/**
 * Best-effort reverse geocode using the Open-Meteo geocoding API.
 * Open-Meteo doesn't natively support reverse geocoding, so we use
 * the browser's Intl API to format coords as a fallback.
 */
async function reverseGeocode(lat, lon) {
  // Try to get a name via a lat/lon-based name through the geocoding API
  // by fetching the timezone which returns place info
  try {
    const params = new URLSearchParams({
      latitude: lat,
      longitude: lon,
      current: 'temperature_2m',
      timezone: 'auto',
    });
    const res = await fetch(`${WEATHER_API}?${params}`);
    if (res.ok) {
      const data = await res.json();
      // Open-Meteo returns timezone like "Australia/Melbourne"
      // Extract city-ish name from the timezone string
      if (data.timezone) {
        const parts = data.timezone.split('/');
        const city = parts[parts.length - 1].replace(/_/g, ' ');
        return city;
      }
    }
  } catch (_) { /* fall through */ }

  // Last resort: format as decimal coordinates
  const ns = lat >= 0 ? 'N' : 'S';
  const ew = lon >= 0 ? 'E' : 'W';
  return `${Math.abs(lat).toFixed(2)}°${ns}, ${Math.abs(lon).toFixed(2)}°${ew}`;
}

// ============================================================
// City search
// ============================================================

async function handleSearch() {
  const query = els.searchInput.value.trim();
  if (!query) return;

  showLoading();
  try {
    const location = await geocodeCity(query);
    if (!location) {
      showError(`City "${query}" not found. Please try a different name.`);
      return;
    }
    state.locationName = location.name;
    const data = await fetchWeather(location.latitude, location.longitude);
    renderWeather(data);
  } catch (err) {
    console.error(err);
    showError('Search failed. Please check your connection and try again.');
  }
}

// Wire up search button and Enter key
els.searchBtn.addEventListener('click', handleSearch);
els.searchInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') handleSearch();
});

// ============================================================
// Initialise
// ============================================================

function init() {
  initTheme();
  initUnit();
  requestGeolocation();
}

// Kick off when the DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
