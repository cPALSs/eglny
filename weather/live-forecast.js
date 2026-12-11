/* Live forecast for eglny.com/weather/ (Engineering).
 *
 * Reads the National Weather Service hourly forecast for Elk Grove Regional Park
 * in the visitor's browser and shows vendor setup through close for each festival day.
 * It never makes a weather call: the official status comes only from the team.
 * At most it flags a day as "near a threshold", so the page can say Watch.
 *
 * Thresholds below mirror the "Cancellation thresholds" list on this page and the
 * 2027 policy draft. Change them together.
 */
(function () {
  "use strict";

  const POINT = [38.4086, -121.3716];
  const TZ = "America/Los_Angeles";
  const DAYS = [
    { key: "sat", date: "2027-02-13", label: "Saturday, Feb 13" },
    { key: "sun", date: "2027-02-14", label: "Sunday, Feb 14" },
  ];
  const HOURS = [7, 19]; // vendor setup through close
  const NEAR = 0.75; // share of a threshold that counts as "near"
  const T = { rainChance: 60, gustWithRain: 20, rainIn: 0.25, wind: 25, gust: 35 };
  const ALERTS = ["flood watch", "wind advisory", "thunderstorm", "warning"];

  const KMH = 0.621371;
  const root = document.querySelector("[data-live-forecast]");
  if (!root) return;

  // Preview with dates inside the current forecast: ?forecast-preview=2026-12-13,2026-12-14
  const preview = new URLSearchParams(location.search).get("forecast-preview");
  if (preview) preview.split(",").forEach((d, i) => {
    if (DAYS[i]) { DAYS[i].date = d.trim(); DAYS[i].label += ` (preview: ${d.trim()})`; }
  });

  const fmtHour = (h) => (h % 12 || 12) + (h < 12 ? " AM" : " PM");
  const localParts = (d) => {
    const p = Object.fromEntries(new Intl.DateTimeFormat("en-US", {
      timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", hourCycle: "h23",
    }).formatToParts(d).map((x) => [x.type, x.value]));
    return { date: `${p.year}-${p.month}-${p.day}`, hour: Number(p.hour) };
  };

  function expand(layer, spread) {
    const out = new Map();
    for (const v of layer?.values ?? []) {
      const [start, dur] = v.validTime.split("/");
      const m = dur.match(/P(?:(\d+)D)?(?:T(?:(\d+)H)?)?/) || [];
      const hours = Math.max(1, (Number(m[1] || 0) * 24) + Number(m[2] || 0));
      const t0 = new Date(start).getTime();
      for (let i = 0; i < hours; i++) {
        const val = spread && typeof v.value === "number" ? v.value / hours : v.value;
        const lp = localParts(new Date(t0 + i * 3600e3));
        out.set(`${lp.date} ${lp.hour}`, val);
      }
    }
    return out;
  }

  async function get(url) {
    const r = await fetch(url, { headers: { Accept: "application/geo+json" } });
    if (!r.ok) throw new Error(`NWS ${r.status}`);
    return r.json();
  }

  function el(tag, attrs, ...kids) {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) n.setAttribute(k, v);
    for (const k of kids) n.append(k);
    return n;
  }

  // An alert counts for a day only if it covers that day's 7 AM-7 PM window.
  function overlaps(a, day) {
    const start = new Date(`${day.date}T${String(HOURS[0]).padStart(2, "0")}:00:00-08:00`).getTime();
    const end = new Date(`${day.date}T${HOURS[1]}:00:00-08:00`).getTime();
    const on = a.onset ? new Date(a.onset).getTime() : -Infinity;
    const off = a.ends ? new Date(a.ends).getTime() : Infinity;
    return on < end && off > start;
  }

  function render(grid, alerts, updated) {
    const L = grid.properties;
    const pop = expand(L.probabilityOfPrecipitation);
    const qpf = expand(L.quantitativePrecipitation, true);
    const wind = expand(L.windSpeed);
    const gust = expand(L.windGust);
    root.replaceChildren();
    let anyData = false;

    for (const day of DAYS) {
      const rows = [];
      for (let h = HOURS[0]; h < HOURS[1]; h++) {
        const k = `${day.date} ${h}`;
        if (!pop.has(k) && !wind.has(k)) continue;
        rows.push({
          h,
          pop: pop.get(k),
          rain: qpf.has(k) ? qpf.get(k) / 25.4 : null,
          wind: wind.has(k) ? Math.round(wind.get(k) * KMH) : null,
          gust: gust.has(k) ? Math.round(gust.get(k) * KMH) : null,
        });
      }
      // Each day's forecast goes in that day's card on the status column.
      // Until NWS hourly data reaches the day (~7 days out), the card keeps its countdown.
      if (!rows.length) continue;
      const box = el("div", { class: "live-forecast-day" });
      anyData = true;

      const rainTotal = rows.reduce((s, r) => s + (r.rain || 0), 0);
      const maxOf = (k) => Math.max(0, ...rows.map((r) => r[k] ?? 0));
      const near =
        rows.some((r) => (r.pop ?? 0) >= T.rainChance * NEAR && (r.gust ?? 0) >= T.gustWithRain * NEAR) ||
        rainTotal >= T.rainIn * NEAR || maxOf("wind") >= T.wind * NEAR || maxOf("gust") >= T.gust * NEAR ||
        alerts.some((x) => overlaps(x, day));
      box.append(el("p", { class: "live-forecast-flag", "data-near": near ? "yes" : "no" },
        near ? "Near a threshold. The status below is the official call."
             : "Below every threshold right now. The status below is the official call."));

      const table = el("table", { class: "live-forecast-table" });
      // Compact for the half-width day card: hour, rain chance, wind / gusts. Rain total sits below.
      table.append(el("thead", {}, el("tr", {},
        el("th", { scope: "col" }, "Hour"), el("th", { scope: "col" }, "Rain"),
        el("th", { scope: "col" }, "Wind / gust"))));
      const tb = el("tbody");
      for (const r of rows) {
        tb.append(el("tr", {},
          el("th", { scope: "row" }, fmtHour(r.h)),
          el("td", {}, r.pop == null ? "–" : `${Math.round(r.pop)}%`),
          el("td", {}, `${r.wind ?? "–"} / ${r.gust ?? "–"} mph`)));
      }
      table.append(tb);
      box.append(el("div", { class: "live-forecast-scroll" }, table));
      box.append(el("p", { class: "live-forecast-total" },
        `About ${rainTotal.toFixed(2)} in of rain, 7 AM–7 PM.`));
      const card = document.querySelector(`[data-day-forecast="${day.key}"]`);
      if (card) {
        card.dataset.hasForecast = "yes";
        card.replaceChildren(el("p", { class: "weather-day-square-label" }, "Forecast"), box);
      } else {
        root.append(box);
      }
    }

    const dayAlerts = alerts.filter((x) => DAYS.some((d) => overlaps(x, d)));
    if (anyData && dayAlerts.length) {
      const ul = el("ul", { class: "live-forecast-alerts" });
      dayAlerts.forEach((a) => ul.append(el("li", {}, a.text)));
      root.prepend(el("div", { class: "live-forecast-alertbox" },
        el("p", {}, el("strong", {}, "National Weather Service alerts covering festival hours:")), ul));
    }
    if (!anyData) return;
    const src = el("a", { class: "ls-link", href: `https://forecast.weather.gov/MapClick.php?lat=${POINT[0]}&lon=${POINT[1]}` },
      "National Weather Service");
    root.append(el("p", { class: "live-forecast-source" }, "Live from the ", src,
      updated ? `, updated ${new Date(updated).toLocaleString("en-US", { timeZone: TZ, weekday: "short", hour: "numeric", minute: "2-digit" })}.` : "."));
  }

  async function load() {
    const last = new Date(`${DAYS[DAYS.length - 1].date}T19:00:00-08:00`);
    if (!preview && Date.now() > last.getTime()) {
      root.closest("[data-live-forecast-section]")?.setAttribute("hidden", "");
      return;
    }
    try {
      const pt = await get(`https://api.weather.gov/points/${POINT[0]},${POINT[1]}`);
      const [grid, al] = await Promise.all([
        get(pt.properties.forecastGridData),
        get(`https://api.weather.gov/alerts/active?point=${POINT[0]},${POINT[1]}`),
      ]);
      const alerts = (al.features || []).map((f) => f.properties)
        .filter((p) => ALERTS.some((w) => (p.event || "").toLowerCase().includes(w)))
        .map((p) => ({ text: p.headline || p.event, onset: p.onset || p.effective, ends: p.ends || p.expires }));
      render(grid, alerts, grid.properties.updateTime);
    } catch (_) {
      root.replaceChildren(el("p", { class: "live-forecast-empty" },
        "The live forecast couldn't load right now. See the ",
        el("a", { class: "ls-link", href: `https://forecast.weather.gov/MapClick.php?lat=${POINT[0]}&lon=${POINT[1]}` },
          "National Weather Service forecast"), " for Elk Grove."));
    }
  }

  load();
})();
