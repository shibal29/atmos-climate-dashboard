const LOCATIONS = {
  ipil: { name: "Ipil, Zamboanga Sibugay", latitude: 7.78, longitude: 122.59 },
  cdo: { name: "Cagayan de Oro", latitude: 8.4542, longitude: 124.6319 },
  davao: { name: "Davao City", latitude: 7.1907, longitude: 125.4553 }
};

const state = { charts: {}, loading: false };
const $ = (id) => document.getElementById(id);
const palette = { teal: "#20b7a5", blue: "#6998c8", amber: "#e7b35d", purple: "#9b82d5" };

function makeForecastUrl(place) {
  const params = new URLSearchParams({
    latitude: place.latitude, longitude: place.longitude,
    hourly: "temperature_2m,relative_humidity_2m,precipitation_probability,wind_speed_10m",
    current: "temperature_2m,relative_humidity_2m,wind_speed_10m",
    forecast_days: "2", timezone: "auto"
  });
  return `https://api.open-meteo.com/v1/forecast?${params.toString()}`;
}
function makeAirUrl(place) {
  const params = new URLSearchParams({
    latitude: place.latitude, longitude: place.longitude,
    hourly: "pm2_5,us_aqi", current: "pm2_5,us_aqi",
    forecast_days: "2", timezone: "auto"
  });
  return `https://air-quality-api.open-meteo.com/v1/air-quality?${params.toString()}`;
}
async function fetchJson(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`API request failed (${response.status}). Please refresh and try again.`);
  return response.json();
}
function hourlyWindow(payload, key) {
  const times = payload.hourly.time;
  const values = payload.hourly[key];
  const now = new Date();
  let start = times.findIndex(t => new Date(t) >= new Date(now.getTime() - 60 * 60 * 1000));
  if (start < 0) start = 0;
  return { labels: times.slice(start, start + 24).map(t => new Date(t).toLocaleTimeString([], {hour:"numeric"})),
           values: values.slice(start, start + 24).map(v => v == null ? null : Number(v)) };
}
function chartOptions(unit, beginAtZero=false) {
  return {
    responsive: true, maintainAspectRatio: false,
    interaction: { mode: "index", intersect: false },
    plugins: {
      legend: { display: false },
      tooltip: { backgroundColor: "#172b40", padding: 10, titleFont: {family:"DM Sans",size:10}, bodyFont:{family:"DM Sans",size:10}, displayColors:false,
        callbacks: { label: c => `${c.parsed.y == null ? "No data" : c.parsed.y.toFixed(1) + " " + unit}` } }
    },
    scales: {
      x: { grid: { display:false }, title:{display:true,text:"Time",color:"#9aa5b1",font:{family:"DM Sans",size:9,weight:"600"}}, ticks: { color:"#9aa5b1", maxTicksLimit:8, font:{family:"DM Sans",size:9} }, border:{display:false} },
      y: { beginAtZero, grid:{color:"#eef1f4"}, title:{display:true,text:`Value (${unit})`,color:"#9aa5b1",font:{family:"DM Sans",size:9,weight:"600"}}, ticks:{color:"#9aa5b1",font:{family:"DM Sans",size:9}, callback:v=>`${v} ${unit}`}, border:{display:false} }
    }
  };
}
function renderChart(id, type, labels, values, color, unit, extra={}) {
  if (state.charts[id]) state.charts[id].destroy();
  const ctx = $(id).getContext("2d");
  const gradient = ctx.createLinearGradient(0,0,0,220);
  gradient.addColorStop(0, color + "30"); gradient.addColorStop(1, color + "00");
  const isLine = type === "line";
  state.charts[id] = new Chart(ctx, {
    type,
    data: { labels, datasets: [{
      label: extra.label || unit, data: values,
      borderColor: color, backgroundColor: isLine ? gradient : color + "b8",
      borderWidth: isLine ? 2.5 : 0, fill: isLine,
      tension: .36, pointRadius: isLine ? 0 : 2, pointHoverRadius:5,
      borderRadius: type === "bar" ? 4 : 0, maxBarThickness: 16,
      spanGaps: true
    }] },
    options: chartOptions(unit, extra.beginAtZero ?? false)
  });
}
function currentValue(payload, key, fallbackArray) {
  const current = payload.current?.[key];
  if (current !== undefined && current !== null) return Number(current);
  return fallbackArray.find(v => v !== null && v !== undefined);
}
function setText(id, value) { $(id).textContent = value; }
function airCategory(value) {
  if (value <= 5) return ["Low", "Air quality levels are currently low. Continue normal outdoor activities."];
  if (value <= 15) return ["Moderate", "PM2.5 is moderate. People unusually sensitive to air pollution may wish to monitor conditions."];
  if (value <= 50) return ["Elevated", "PM2.5 is elevated. Consider reducing prolonged, strenuous outdoor activity if you are sensitive."];
  return ["High", "PM2.5 is high. Check local advisories and consider limiting prolonged outdoor exertion."];
}
function showError(message) { const banner=$("errorBanner"); banner.textContent=message; banner.hidden=false; }
function clearError() { $("errorBanner").hidden=true; }

async function loadDashboard() {
  if (state.loading) return;
  state.loading = true; $("refreshBtn").disabled = true; clearError();
  const place = LOCATIONS[$("locationSelect").value];
  setText("locationName", place.name);
  setText("weatherSummary", "Updating conditions…");
  try {
    // Both independent public APIs are requested together; the dashboard updates only when both succeed.
    const [weather, air] = await Promise.all([
      fetchJson(makeForecastUrl(place)),
      fetchJson(makeAirUrl(place))
    ]);

    const temp = hourlyWindow(weather, "temperature_2m");
    const humidity = hourlyWindow(weather, "relative_humidity_2m");
    const rain = hourlyWindow(weather, "precipitation_probability");
    const pm = hourlyWindow(air, "pm2_5");

    const currentTemp = currentValue(weather, "temperature_2m", temp.values);
    const currentHumidity = currentValue(weather, "relative_humidity_2m", humidity.values);
    const currentWind = currentValue(weather, "wind_speed_10m", weather.hourly.wind_speed_10m);
    const currentPm = currentValue(air, "pm2_5", pm.values);

    setText("currentTemp", Number(currentTemp).toFixed(1));
    setText("currentHumidity", Math.round(currentHumidity));
    setText("currentWind", Number(currentWind).toFixed(1));
    setText("currentPm", Number(currentPm).toFixed(1));
    setText("weatherSummary", "Current local conditions");
    $("humidityBar").style.width = `${Math.max(0,Math.min(100,currentHumidity))}%`;

    const [status, insight] = airCategory(currentPm);
    setText("airStatus", status);
    setText("insightTitle", status === "Low" ? "Air quality is looking clear" : `Air quality: ${status.toLowerCase()}`);
    setText("insightText", insight);

    renderChart("temperatureChart", "line", temp.labels, temp.values, palette.teal, "°C");
    renderChart("humidityChart", "bar", humidity.labels, humidity.values, palette.blue, "%", {beginAtZero:true});
    renderChart("rainChart", "bar", rain.labels, rain.values, palette.amber, "%", {beginAtZero:true});
    renderChart("pmChart", "line", pm.labels, pm.values, palette.purple, "µg/m³", {beginAtZero:true});

    const validPm = pm.values.filter(v => Number.isFinite(v));
    const validTemp = temp.values.filter(v => Number.isFinite(v));
    const avgPm = validPm.reduce((a,b)=>a+b,0) / Math.max(validPm.length,1);
    setText("pmAverage", `${avgPm.toFixed(1)} µg/m³`);
    setText("maxTemp", `${Math.max(...validTemp).toFixed(1)} °C`);
    setText("localDate", new Date().toLocaleString([], {weekday:"long", month:"long", day:"numeric", hour:"numeric", minute:"2-digit"}));
    setText("updatedAt", new Date().toLocaleTimeString([], {hour:"numeric",minute:"2-digit"}));
  } catch (error) {
    console.error(error);
    showError(`${error.message} Check your internet connection. The API may also be temporarily unavailable.`);
    setText("weatherSummary", "Data temporarily unavailable");
  } finally {
    state.loading = false; $("refreshBtn").disabled = false;
  }
}

$("locationSelect").addEventListener("change", loadDashboard);
$("refreshBtn").addEventListener("click", loadDashboard);
loadDashboard();
