/**
 * minimap-grid.js — Chương 4: Lưới 9 mini-map, mỗi tỉnh thành một bản đồ —
 * pattern "ch3b-grid" (14 mini-maps) của bài VnExpress.
 *
 * Mỗi mini-map là một WebGL context nên bắt buộc lazy init khi cuộn tới
 * và dispose khi rời xa (trình duyệt giới hạn ~16 context đồng thời).
 */

/* global maplibregl, TB_DATA */

const TBMiniGrid = (function () {
  let maps = [];

  function hubPointGeoJSON(hub) {
    return {
      type: "FeatureCollection",
      features: [
        {
          type: "Feature",
          geometry: { type: "Point", coordinates: [hub.lng, hub.lat] },
          properties: { events: hub.events, r: hub.r || Math.sqrt(hub.events) },
        },
      ],
    };
  }

  function buildMiniMap(container, hub) {
    const map = new maplibregl.Map({
      container,
      style: "https://tiles.openfreemap.org/styles/dark",
      center: [hub.lng, hub.lat],
      zoom: hub.tier === 1 ? 10.2 : 9.2,
      interactive: false,
      attributionControl: false,
    });

    map.on("load", () => {
      map.addSource("hub", { type: "geojson", data: hubPointGeoJSON(hub) });
      map.addLayer({
        id: "glow",
        type: "circle",
        source: "hub",
        paint: {
          "circle-color": "#2dc275",
          "circle-blur": 1,
          "circle-opacity": 0.6,
          "circle-radius": [
            "interpolate", ["linear"], ["get", "r"],
            1.4, 16,
            44, 58,
          ],
        },
      });
      map.addLayer({
        id: "core",
        type: "circle",
        source: "hub",
        paint: {
          "circle-color": "#2dc275",
          "circle-stroke-color": "#0f1418",
          "circle-stroke-width": 1.5,
          "circle-radius": ["interpolate", ["linear"], ["get", "r"], 1.4, 4, 44, 11],
        },
      });
    });

    return map;
  }

  function init() {
    if (maps.length) return;
    document.querySelectorAll(".mini-map[data-hub]").forEach((el) => {
      const hub = TB_DATA.hubs[Number(el.dataset.hub)];
      if (hub) maps.push(buildMiniMap(el, hub));
    });
  }

  function dispose() {
    maps.forEach((map) => map.remove());
    maps = [];
  }

  return { init, dispose };
})();
