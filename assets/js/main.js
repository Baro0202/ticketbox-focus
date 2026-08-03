/**
 * main.js — Điều phối scrollytelling: Scrollama + counter + bar chart
 * + lazy init/dispose các section bản đồ phụ (pattern orchestrator.js
 * của bài VnExpress: section nào vào gần viewport mới khởi tạo,
 * section "đối thủ" bị giải phóng WebGL context).
 */

/* global scrollama, TBMap, TBCompare, TBHeatmap, TBMiniGrid, TBRealCharts, TB_DATA */

(function () {
  // Dữ liệu thật: tường poster + số liệu hero + top vé — dựng ngay khi tải trang
  TBRealCharts.hydrateMeta();
  TBRealCharts.buildPosterWall();
  TBRealCharts.buildTopExpensive();

  const STEP_IDS = ["national", "hcm", "hanoi", "travel", "national-end"];
  const LEGEND_VISIBLE_STEPS = new Set([1, 2, 3]);

  // ------------------------------ Bản đồ + steps -----------------------------

  TBMap.init("coverage-map");

  const stepElements = document.querySelectorAll(".scrolly .step");
  const legend = document.querySelector(".map-legend");

  function activateStep(index) {
    stepElements.forEach((el, i) => {
      el.classList.toggle("is-active", i === index);
    });
    if (legend) {
      legend.classList.toggle("is-visible", LEGEND_VISIBLE_STEPS.has(index));
    }
  }

  const scroller = scrollama();
  scroller
    .setup({ step: ".scrolly .step", offset: 0.62 })
    .onStepEnter(({ index }) => {
      activateStep(index);
      TBMap.goToStep(STEP_IDS[index] || "national");
    })
    .onStepExit(({ index, direction }) => {
      if (
        (index === 0 && direction === "up") ||
        (index === stepElements.length - 1 && direction === "down")
      ) {
        activateStep(-1);
      }
    });

  window.addEventListener("resize", scroller.resize);

  // ----------------------------- Counter số liệu ----------------------------

  const REDUCED_MOTION = window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  ).matches;
  const COUNTER_DURATION_MS = 1400;

  function animateCounter(el) {
    const target = Number(el.dataset.count || 0);
    const suffix = el.dataset.suffix || "";

    if (REDUCED_MOTION) {
      el.textContent = target.toLocaleString("vi-VN") + suffix;
      return;
    }

    const start = performance.now();
    function tick(now) {
      const progress = Math.min((now - start) / COUNTER_DURATION_MS, 1);
      const eased = 1 - Math.pow(1 - progress, 4); // ease-out-quart
      el.textContent =
        Math.round(target * eased).toLocaleString("vi-VN") + suffix;
      if (progress < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }

  const counterObserver = new IntersectionObserver(
    (entries, observer) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          animateCounter(entry.target);
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.6 },
  );

  document
    .querySelectorAll("[data-count]")
    .forEach((el) => counterObserver.observe(el));

  // ------------------------------ Bar chart thể loại -------------------------

  const chartRoot = document.getElementById("category-chart");

  function buildChart() {
    const rows = TB_DATA.categories.map((cat) => {
      const row = document.createElement("div");
      row.className = "bar-row";
      row.innerHTML = `
        <span class="bar-label">${cat.label}</span>
        <div class="bar-track">
          <div class="bar-fill" style="--bar-color:${cat.color}" data-share="${cat.share}"></div>
        </div>
        <span class="bar-value">${cat.share}%</span>
      `;
      return row;
    });
    chartRoot.append(...rows);
  }

  function revealChart() {
    chartRoot.querySelectorAll(".bar-fill").forEach((fill) => {
      fill.style.width = fill.dataset.share + "%";
    });
  }

  if (chartRoot) {
    buildChart();
    const chartObserver = new IntersectionObserver(
      (entries, observer) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          revealChart();
          observer.disconnect();
        }
      },
      { threshold: 0.4 },
    );
    chartObserver.observe(chartRoot);
  }

  // ------------------- Lazy init / dispose các section bản đồ ----------------

  function observeSection(id, onEnter) {
    const target = document.getElementById(id);
    if (!target) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) onEnter();
      },
      { rootMargin: "400px 0px 400px 0px" },
    );
    observer.observe(target);
  }

  // Chương 2 (2 map so sánh) và Chương 4 (9 mini-map) giải phóng lẫn nhau
  observeSection("compare-section", () => {
    TBMiniGrid.dispose();
    TBCompare.init();
  });

  observeSection("minimap-section", () => {
    TBCompare.dispose();
    TBMiniGrid.init();
  });

  observeSection("heatmap-section", () => {
    TBHeatmap.init();
  });

  observeSection("galaxy-section", () => {
    TBRealCharts.initGalaxy();
  });

  observeSection("pulse-section", () => {
    TBRealCharts.initWeekly();
  });

  // Bộ lọc thể loại dùng chung cho 2 map so sánh
  const filterButtons = document.querySelectorAll(".compare-filter .btn-pill");
  filterButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      filterButtons.forEach((other) =>
        other.classList.toggle("is-active", other === btn),
      );
      TBCompare.setKind(btn.dataset.kind);
    });
  });
})();
