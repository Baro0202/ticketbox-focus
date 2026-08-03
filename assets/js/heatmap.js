/**
 * heatmap.js — Chương 3: Heatmap tỉnh thành × thể loại bằng ECharts,
 * pattern "ch3a-heatmap" của bài VnExpress (canvas renderer).
 */

/* global echarts, TB_DATA */

const TBHeatmap = (function () {
  let chart = null;

  function buildOption() {
    const { columns, rows } = TB_DATA.matrix;
    const hubs = rows.map((row) => row.hub);
    const maxValue = Math.max(...rows.flatMap((row) => row.values));
    const cells = [];

    rows.forEach((row, y) => {
      row.values.forEach((value, x) => {
        cells.push({
          value: [x, y, value],
          // Ô càng sáng thì chữ càng phải tối để đủ tương phản
          label: { color: value > maxValue * 0.55 ? "#0f1418" : "#e8ecef" },
        });
      });
    });

    return {
      backgroundColor: "transparent",
      grid: { left: 130, right: 20, top: 10, bottom: 80 },
      xAxis: {
        type: "category",
        data: columns,
        position: "bottom",
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: { color: "#9aa6ad", fontSize: 12, interval: 0 },
        splitArea: { show: false },
      },
      yAxis: {
        type: "category",
        data: hubs,
        inverse: true,
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: { color: "#cdd5da", fontSize: 12.5 },
        splitArea: { show: false },
      },
      visualMap: {
        min: 0,
        max: maxValue,
        calculable: false,
        orient: "horizontal",
        left: "center",
        bottom: 8,
        itemWidth: 12,
        itemHeight: 110,
        textStyle: { color: "#9aa6ad", fontSize: 11 },
        text: ["Nhiều sự kiện", "Ít"],
        inRange: {
          color: ["#16211c", "#14532d", "#2dc275", "#a7f3c8"],
        },
      },
      series: [
        {
          type: "heatmap",
          data: cells,
          label: {
            show: true,
            color: "#e8ecef",
            fontSize: 11,
            formatter: (params) => (params.value[2] > 0 ? params.value[2] : ""),
          },
          itemStyle: {
            borderColor: "#101418",
            borderWidth: 3,
            borderRadius: 6,
          },
          emphasis: {
            itemStyle: { shadowBlur: 12, shadowColor: "rgba(45,194,117,0.5)" },
          },
        },
      ],
      tooltip: {
        backgroundColor: "#1a2026",
        borderColor: "rgba(255,255,255,0.12)",
        textStyle: { color: "#e8ecef", fontSize: 12 },
        formatter: (params) =>
          `<strong>${hubs[params.value[1]]}</strong><br>` +
          `${TB_DATA.matrix.columns[params.value[0]]}: ${params.value[2]} sự kiện`,
      },
    };
  }

  function init() {
    if (chart) return;
    const el = document.getElementById("category-heatmap");
    if (!el || typeof echarts === "undefined") return;

    chart = echarts.init(el, null, { renderer: "canvas" });
    chart.setOption(buildOption());
    window.addEventListener("resize", handleResize);
  }

  function handleResize() {
    if (chart) chart.resize();
  }

  return { init };
})();
