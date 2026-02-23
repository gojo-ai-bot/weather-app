# 🌤️ Weather App

A clean, modern weather web app built with plain HTML, CSS, and JavaScript — no frameworks, no build tools, no API key required.

![Weather App Screenshot](screenshot.jpg)

---

## 🚀 How to Use

1. **Download or clone** this repository
2. **Open `index.html`** in any modern browser
3. Allow location access when prompted — weather loads automatically!

That's it. No server, no setup, no accounts.

---

## ✨ Features

| Feature | Details |
|---|---|
| 📍 Auto-location | Detects your location via browser geolocation |
| 🏙️ City search | Search any city worldwide |
| 🌡️ Temperature | Large display with °C / °F toggle |
| 💧 Humidity | Current relative humidity |
| 💨 Wind speed | Wind speed in km/h |
| 🌙 Dark mode | Toggle manually or follows system preference |
| 💾 Persistence | Remembers your theme & unit preference |
| 📱 Responsive | Works on mobile, tablet, and desktop |

---

## 🔄 Fallback Behaviour

- If geolocation is **denied or unavailable**, defaults to **Melbourne, Australia**
- If a city search returns **no results**, a friendly error message is shown
- Network errors display a human-readable message (no raw API errors)

---

## 🛠️ Tech Stack

- **HTML5** — semantic markup, accessible ARIA attributes
- **CSS3** — custom properties, flexbox, media queries, smooth transitions
- **JavaScript (ES2020+)** — async/await, fetch API, localStorage

---

## 🌐 APIs

All data is fetched from **[Open-Meteo](https://open-meteo.com/)** — free, no API key needed.

| API | Endpoint |
|---|---|
| Weather | `https://api.open-meteo.com/v1/forecast` |
| Geocoding | `https://geocoding-api.open-meteo.com/v1/search` |

---

## 📁 File Structure

```
weather-app/
├── index.html     # App structure & markup
├── style.css      # Theming with CSS custom properties
├── app.js         # All app logic (vanilla JS)
├── screenshot.jpg # App screenshot
└── README.md      # This file
```

---

## 🎨 Theming

The app uses CSS custom properties for both themes:

```css
--bg-primary      /* Page background */
--bg-secondary    /* Card / header background */
--text-primary    /* Main text */
--text-secondary  /* Secondary text */
--accent-color    /* Buttons, highlights */
```

Dark mode activates via:
1. System `prefers-color-scheme: dark` (automatic)
2. Manual toggle (saved to `localStorage`)

---

## 📜 License

MIT — do whatever you like with it.

---

*Built with ❤️ using Open-Meteo's free weather API.*
