/**
 * real-charts.js — Các visualization chạy trên dữ liệu THẬT (TB_REAL):
 * - Tường poster sự kiện (hero marquee)
 * - "Dải ngân hà giá vé": 2.800+ sự kiện trên trục giá logarit (ECharts)
 * - Nhịp sự kiện theo tuần (stacked bar)
 * - Top vé đắt nhất (editorial cards)
 */

/* global echarts, TB_REAL */

const TBRealCharts = (function () {
  const VND = (value) =>
    value >= 1e6
      ? (value / 1e6).toLocaleString("vi-VN", { maximumFractionDigits: 1 }) + " triệu"
      : Math.round(value / 1e3).toLocaleString("vi-VN") + "k";

  // ------------------------------ Tường poster ------------------------------

  function buildPosterWall() {
    const wall = document.getElementById("poster-wall");
    if (!wall || !TB_REAL.posters.length) return;

    const ROWS = 3;
    const perRow = Math.ceil(TB_REAL.posters.length / ROWS);
    for (let i = 0; i < ROWS; i++) {
      const row = document.createElement("div");
      row.className = "marquee-row" + (i % 2 ? " reverse" : "");
      row.style.setProperty("--marquee-duration", `${70 + i * 18}s`);
      const slice = TB_REAL.posters.slice(i * perRow, (i + 1) * perRow);
      // Nhân đôi dải ảnh để loop liền mạch
      const track = document.createElement("div");
      track.className = "marquee-track";
      [...slice, ...slice].forEach((src) => {
        const img = document.createElement("img");
        img.src = src;
        img.alt = "";
        img.width = 214;
        img.height = 117;
        img.decoding = "async";
        track.appendChild(img);
      });
      row.appendChild(track);
      wall.appendChild(row);
    }
  }

  // --------------------------- Dải ngân hà giá vé ---------------------------

  let galaxyChart = null;

  function initGalaxy() {
    if (galaxyChart) return;
    const el = document.getElementById("price-galaxy");
    if (!el || typeof echarts === "undefined") return;

    const catCount = TB_REAL.galaxyCats.length;

    // Tách điểm theo thể loại thành từng series để có legend bật/tắt
    const seriesData = Array.from({ length: catCount }, () => []);
    TB_REAL.galaxy.forEach(([logPrice, catIdx, price, name], i) => {
      // Jitter dọc ổn định (không dùng Math.random để reload không nhấp nháy)
      const jitter = (((i * 2654435761) % 1000) / 1000 - 0.5) * 0.72;
      seriesData[catIdx].push([logPrice, catIdx + jitter, price, name]);
    });

    galaxyChart = echarts.init(el, null, { renderer: "canvas" });
    galaxyChart.setOption({
      backgroundColor: "transparent",
      legend: {
        data: TB_REAL.galaxyCats,
        textStyle: { color: "#9aa6ad", fontSize: 11.5 },
        itemWidth: 12,
        itemHeight: 8,
        top: 0,
        type: "scroll",
      },
      grid: { left: 16, right: 24, top: 44, bottom: 46 },
      xAxis: {
        type: "value",
        min: 3.9,
        max: 7.65,
        interval: 1,
        axisLabel: {
          color: "#9aa6ad",
          formatter: (v) => VND(Math.pow(10, v)),
        },
        splitLine: { lineStyle: { color: "rgba(255,255,255,0.06)" } },
        name: "Giá vé khởi điểm (thang logarit)",
        nameLocation: "middle",
        nameGap: 30,
        nameTextStyle: { color: "#6b7680", fontSize: 11 },
      },
      yAxis: {
        type: "value",
        min: -0.7,
        max: catCount - 0.3,
        show: false,
      },
      tooltip: {
        backgroundColor: "#1a2026",
        borderColor: "rgba(255,255,255,0.12)",
        textStyle: { color: "#e8ecef", fontSize: 12 },
        formatter: (params) =>
          `<strong>${params.value[3]}</strong><br>` +
          `${TB_REAL.galaxyCats[params.seriesIndex]} · ${VND(params.value[2])}₫`,
      },
      series: TB_REAL.galaxyCats.map((cat, idx) => ({
        name: cat,
        type: "scatter",
        data: seriesData[idx],
        symbolSize: 4.5,
        itemStyle: { color: TB_REAL.galaxyColors[idx], opacity: 0.55 },
        emphasis: { itemStyle: { opacity: 1 } },
        progressive: 800,
      })),
    });
    window.addEventListener("resize", () => galaxyChart && galaxyChart.resize());
  }

  // -------------------------- Nhịp sự kiện theo tuần -------------------------

  let weeklyChart = null;

  function initWeekly() {
    if (weeklyChart) return;
    const el = document.getElementById("weekly-pulse");
    if (!el || typeof echarts === "undefined") return;

    const { labels, series } = TB_REAL.weekly;
    const catKeys = Object.keys(series);

    weeklyChart = echarts.init(el, null, { renderer: "canvas" });
    weeklyChart.setOption({
      backgroundColor: "transparent",
      legend: {
        data: TB_REAL.galaxyCats,
        textStyle: { color: "#9aa6ad", fontSize: 11.5 },
        itemWidth: 12,
        itemHeight: 8,
        top: 0,
        type: "scroll",
      },
      grid: { left: 44, right: 16, top: 44, bottom: 40 },
      xAxis: {
        type: "category",
        data: labels,
        axisLine: { lineStyle: { color: "rgba(255,255,255,0.15)" } },
        axisLabel: { color: "#9aa6ad", fontSize: 11 },
        name: "Tháng khởi diễn (09/2024 – 10/2026)",
        nameLocation: "middle",
        nameGap: 28,
        nameTextStyle: { color: "#6b7680", fontSize: 11 },
      },
      yAxis: {
        type: "value",
        axisLabel: { color: "#9aa6ad", fontSize: 11 },
        splitLine: { lineStyle: { color: "rgba(255,255,255,0.06)" } },
      },
      tooltip: {
        trigger: "axis",
        backgroundColor: "#1a2026",
        borderColor: "rgba(255,255,255,0.12)",
        textStyle: { color: "#e8ecef", fontSize: 12 },
      },
      series: catKeys.map((key, idx) => ({
        name: TB_REAL.galaxyCats[idx],
        type: "bar",
        stack: "total",
        data: series[key],
        itemStyle: {
          color: TB_REAL.galaxyColors[idx],
          borderRadius: idx === catKeys.length - 1 ? [3, 3, 0, 0] : 0,
        },
        barMaxWidth: 34,
      })),
    });
    window.addEventListener("resize", () => weeklyChart && weeklyChart.resize());
  }

  // ----------------------------- Top vé đắt nhất -----------------------------

  function buildTopExpensive() {
    const root = document.getElementById("top-expensive");
    if (!root) return;

    TB_REAL.topExpensive.forEach((event, idx) => {
      const card = document.createElement("article");
      card.className = "top-card";
      card.innerHTML = `
        <span class="top-rank">${String(idx + 1).padStart(2, "0")}</span>
        <img src="${event.poster}" alt="" loading="lazy" width="214" height="117" />
        <div class="top-info">
          <h3>${event.name}</h3>
          <p>${event.province} · ${event.day.split("-").reverse().join("/")}</p>
        </div>
        <span class="top-price">${VND(event.price)}₫</span>
      `;
      root.appendChild(card);
    });
  }

  // --------------------------- Số liệu meta lên hero -------------------------

  function hydrateMeta() {
    document.querySelectorAll("[data-real]").forEach((el) => {
      const key = el.dataset.real;
      if (key === "total") el.dataset.count = TB_REAL.meta.total;
      if (key === "provinces") el.dataset.count = TB_REAL.meta.provinces;
      if (key === "free") el.dataset.count = TB_REAL.priceStats.free;
      if (key === "median") {
        el.dataset.count = Math.round(TB_REAL.priceStats.median / 1000);
      }
    });
  }

  return { buildPosterWall, initGalaxy, initWeekly, buildTopExpensive, hydrateMeta };
})();
