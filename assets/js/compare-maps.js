/**
 * compare-maps.js — Chương 2: Hai bản đồ MapLibre đặt cạnh nhau
 * (TP.HCM vs Hà Nội), bộ lọc thể loại dùng chung điều khiển cả hai —
 * pattern "ch2-night-compare" của bài VnExpress.
 *
 * Lazy init + dispose để tiết kiệm WebGL context.
 */

/* global maplibregl, TB_DATA */

const TBCompare = (function () {
  const KIND_COLORS = {
    stage: "#e8734a",
    music: "#f5b942",
    workshop: "#4ecdc4",
    sport: "#9b8cff",
    attraction: "#6db3f2",
  };

  let maps = [];
  let currentKind = "all";

  function venueGeoJSON(cityId) {
    return {
      type: "FeatureCollection",
      features: TB_DATA.venues
        .filter((venue) => venue.city === cityId)
        .map((venue) => ({
          type: "Feature",
          geometry: { type: "Point", coordinates: [venue.lng, venue.lat] },
          properties: {
            name: venue.name,
            kind: venue.kind,
            color: KIND_COLORS[venue.kind] || "#fff",
          },
        })),
    };
  }

  function kindFilter(kind) {
    return kind === "all"
      ? ["!=", ["get", "kind"], "__none__"]
      : ["==", ["get", "kind"], kind];
  }

  function buildMap(containerId, side) {
    // Khung hẹp: lùi zoom để mọi địa điểm nằm trọn trong khung
    const isNarrow = window.innerWidth <= 720;
    const map = new maplibregl.Map({
      container: containerId,
      style: "https://tiles.openfreemap.org/styles/dark",
      center: side.center,
      zoom: isNarrow ? side.zoom - 1.5 : side.zoom,
      interactive: false,
      attributionControl: false,
    });

    map.on("load", () => {
      map.addSource("venues", { type: "geojson", data: venueGeoJSON(side.city) });
      map.addLayer({
        id: "dots",
        type: "circle",
        source: "venues",
        filter: kindFilter(currentKind),
        paint: {
          "circle-color": ["get", "color"],
          "circle-stroke-color": "#0f1418",
          "circle-stroke-width": 1.5,
          "circle-radius": 7,
        },
      });
      map.addLayer({
        id: "labels",
        type: "symbol",
        source: "venues",
        filter: kindFilter(currentKind),
        layout: {
          "text-field": ["get", "name"],
          "text-font": ["Noto Sans Regular"],
          "text-size": isNarrow ? 9.5 : 11,
          "text-offset": [0, 1.1],
          "text-anchor": "top",
          "text-optional": true,
          "text-max-width": 8,
          "text-padding": 4,
        },
        paint: {
          "text-color": "#cdd5da",
          "text-halo-color": "#0f1418",
          "text-halo-width": 1.3,
        },
      });
    });

    return map;
  }

  function setKind(kind) {
    currentKind = kind;
    maps.forEach((map) => {
      if (!map.getLayer("dots")) return;
      map.setFilter("dots", kindFilter(kind));
      map.setFilter("labels", kindFilter(kind));
    });
  }

  function init() {
    if (maps.length) return;
    maps = [
      buildMap("compare-map-left", TB_DATA.compare.left),
      buildMap("compare-map-right", TB_DATA.compare.right),
    ];
  }

  function dispose() {
    maps.forEach((map) => map.remove());
    maps = [];
  }

  return { init, dispose, setKind };
})();
