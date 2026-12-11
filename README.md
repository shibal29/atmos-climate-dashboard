# Atmos — Climate Intelligence Dashboard

A responsive weather and air-quality dashboard built for NLP Module 1, Lab 1. It answers:

**How do local weather patterns and fine-particle air quality change throughout the next 24 hours?**

## Live demo
Add your Vercel deployment URL here after deployment.

## APIs used

1. **Open-Meteo Forecast API** — current conditions and hourly temperature, relative humidity, precipitation probability, and wind speed.
   - Example request: `https://api.open-meteo.com/v1/forecast?latitude=7.78&longitude=122.59&current=temperature_2m,relative_humidity_2m,wind_speed_10m&hourly=temperature_2m,relative_humidity_2m,precipitation_probability,wind_speed_10m&forecast_days=2&timezone=auto`
2. **Open-Meteo Air Quality API** — current and hourly PM2.5 and US AQI.
   - Example request: `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=7.78&longitude=122.59&current=pm2_5,us_aqi&hourly=pm2_5,us_aqi&forecast_days=2&timezone=auto`

Both APIs are public and keyless. No API key is stored in the front-end.

## Visualizations and chart rationale

| Chart | Variable | Chart type | Reason |
|---|---|---|---|
| Temperature trend | Temperature (°C) | Line | Temperature is continuous over time; a line shows its trend. |
| Relative humidity | Humidity (%) | Bar | Bars make hourly percentage levels easy to compare. |
| Precipitation probability | Probability (%) | Bar | Each bar compares the chance of rain for an hour. |
| PM2.5 concentration | PM2.5 (µg/m³) | Line | A line shows how continuous particle concentration changes over time. |

## Data transformation

The app reads the `hourly.time` array as chart labels and pairs each timestamp with the corresponding variable array (`temperature_2m`, `relative_humidity_2m`, `precipitation_probability`, and `pm2_5`). It selects the next 24 hourly records, formats timestamps as readable hour labels, converts numeric values to numbers, and preserves missing values as `null`.

The current metric cards use the APIs' `current` objects. A 24-hour PM2.5 average and maximum temperature are calculated from the selected forecast arrays.

## Interactivity and error handling

- Location selector: Ipil, Cagayan de Oro, and Davao City.
- Refresh button: requests fresh data for the selected location.
- Both API requests run concurrently using `Promise.all()`.
- Existing Chart.js instances are destroyed before replacement to avoid duplicate canvases.
- Failed HTTP requests or network errors display a clear error message.
- Tooltips show the value and unit for each data point.

## Run locally

Open `index.html` in a browser while connected to the internet. Chart.js and Google Fonts are loaded from CDNs.

## Deploy to Vercel

1. Create a **public** GitHub repository and upload `index.html`, `styles.css`, `app.js`, and `README.md`.
2. Sign in to Vercel and choose **Add New → Project**.
3. Import the GitHub repository.
4. Keep the framework preset as **Other**. No build command or output directory is required for this static site.
5. Deploy, then test the Vercel link on a phone.

## Verification checklist

- [ ] Both API request URLs open and return JSON.
- [ ] Browser Network tab shows successful API responses (HTTP 200).
- [ ] No errors appear in the browser Console.
- [ ] All four charts render and show units.
- [ ] Location selector refreshes the dashboard.
- [ ] Live Vercel URL works on a phone.
- [ ] README contains the live Vercel URL.
- [ ] Report document and 2–3 minute YouTube demo are completed.

## Data note

Forecast values are model-based estimates. PM2.5 is an air-quality indicator, not a complete health assessment. This student project is not an official monitoring or emergency-alert service.
