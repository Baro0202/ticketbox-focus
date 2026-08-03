/**
 * map-scene.js — Khởi tạo MapLibre GL và các layer độ phủ.
 *
 * Pattern học từ bài interactive của VnExpress:
 * - Nền vector tiles miễn phí của OpenFreeMap (không cần API key)
 * - Dữ liệu GeoJSON tĩnh, đổi trạng thái theo bước cuộn (Scrollama)
 * - Camera flyTo theo từng bước, tôn trọng prefers-reduced-motion
 */

/* global maplibregl, TB_DATA */

const TBMap = (function () {
  const KIND_COLORS = {
    stage: "#e8734a",
    music: "#f5b942",
    workshop: "#4ecdc4",
    sport: "#9b8cff",
    attraction: "#6db3f2",
  };

  const REDUCED_MOTION = window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  ).matches;

  let map = null;
  let isReady = false;
  let pendingStepId = null;

  function toHubGeoJSON(hubs) {
    return {
      type: "FeatureCollection",
      features: hubs.map((hub) => ({
        type: "Feature",
        geometry: { type: "Point", coordinates: [hub.lng, hub.lat] },
        properties: {
          name: hub.name,
          events: hub.events,
          tier: hub.tier,
          // Thang sqrt để bubble không bị TP.HCM (1.938 sự kiện) nuốt hết
          r: hub.r || Math.sqrt(hub.events),
        },
      })),
    };
  }

  function toVenueGeoJSON(venues) {
    return {
      type: "FeatureCollection",
      features: venues.map((venue) => ({
        type: "Feature",
        geometry: { type: "Point", coordinates: [venue.lng, venue.lat] },
        properties: {
          name: venue.name,
          city: venue.city,
          kind: venue.kind,
          sample: venue.sample,
          color: KIND_COLORS[venue.kind] || "#ffffff",
        },
      })),
    };
  }

  /** Polygon vuông nhỏ quanh mỗi hub để đùn thành cột 3D (fill-extrusion) */
  function toBarGeoJSON(hubs) {
    const HALF = 0.09; // ~10km ở vĩ độ VN — nhìn rõ ở zoom 5-6
    return {
      type: "FeatureCollection",
      features: hubs.map((hub) => ({
        type: "Feature",
        geometry: {
          type: "Polygon",
          coordinates: [[
            [hub.lng - HALF, hub.lat - HALF],
            [hub.lng + HALF, hub.lat - HALF],
            [hub.lng + HALF, hub.lat + HALF],
            [hub.lng - HALF, hub.lat + HALF],
            [hub.lng - HALF, hub.lat - HALF],
          ]],
        },
        properties: { name: hub.name, height: hub.height || hub.events * 9000 },
      })),
    };
  }

  function addLayers() {
    map.addSource("hubs", { type: "geojson", data: toHubGeoJSON(TB_DATA.hubs) });
    map.addSource("hub-bars", {
      type: "geojson",
      data: toBarGeoJSON(TB_DATA.hubs),
    });
    map.addSource("venues", {
      type: "geojson",
      data: toVenueGeoJSON(TB_DATA.venues),
    });

    // Cột 3D theo số sự kiện — chỉ hiện ở bước cuối (camera nghiêng)
    map.addLayer({
      id: "hub-bar-3d",
      type: "fill-extrusion",
      source: "hub-bars",
      paint: {
        "fill-extrusion-color": "#2dc275",
        "fill-extrusion-height": ["get", "height"],
        "fill-extrusion-base": 0,
        "fill-extrusion-opacity": 0,
      },
    });

    // Quầng sáng quanh cụm đô thị — kích thước theo số sự kiện
    map.addLayer({
      id: "hub-glow",
      type: "circle",
      source: "hubs",
      paint: {
        "circle-color": "#2dc275",
        "circle-blur": 1,
        "circle-opacity": 0.55,
        "circle-radius": [
          "interpolate", ["linear"], ["get", "r"],
          1.4, 10,
          44, 52,
        ],
      },
    });

    map.addLayer({
      id: "hub-core",
      type: "circle",
      source: "hubs",
      paint: {
        "circle-color": "#2dc275",
        "circle-stroke-color": "#0f1418",
        "circle-stroke-width": 1.5,
        "circle-radius": [
          "interpolate", ["linear"], ["get", "r"],
          1.4, 3.5,
          44, 13,
        ],
      },
    });

    map.addLayer({
      id: "hub-label",
      type: "symbol",
      source: "hubs",
      layout: {
        "text-field": ["get", "name"],
        "text-font": ["Noto Sans Bold"],
        "text-size": ["case", ["==", ["get", "tier"], 1], 14, 12],
        "text-offset": [0, 1.6],
        "text-anchor": "top",
      },
      paint: {
        "text-color": "#e8ecef",
        "text-halo-color": "#0f1418",
        "text-halo-width": 1.4,
      },
    });

    // Địa điểm chi tiết — chỉ hiện khi zoom vào từng thành phố
    map.addLayer({
      id: "venue-dot",
      type: "circle",
      source: "venues",
      filter: ["==", ["get", "city"], "__none__"],
      paint: {
        "circle-color": ["get", "color"],
        "circle-stroke-color": "#0f1418",
        "circle-stroke-width": 1.5,
        "circle-radius": 7,
      },
    });

    map.addLayer({
      id: "venue-label",
      type: "symbol",
      source: "venues",
      filter: ["==", ["get", "city"], "__none__"],
      layout: {
        "text-field": ["get", "name"],
        "text-font": ["Noto Sans Regular"],
        "text-size": 12,
        "text-offset": [0, 1.1],
        "text-anchor": "top",
        "text-optional": true,
      },
      paint: {
        "text-color": "#cdd5da",
        "text-halo-color": "#0f1418",
        "text-halo-width": 1.3,
      },
    });

    // Popup khi bấm vào địa điểm
    map.on("click", "venue-dot", (event) => {
      const props = event.features[0].properties;
      new maplibregl.Popup({ closeButton: false, offset: 14 })
        .setLngLat(event.features[0].geometry.coordinates)
        .setHTML(
          `<strong>${props.name}</strong><br><span>${props.sample}</span>`,
        )
        .addTo(map);
    });

    map.on("mouseenter", "venue-dot", () => {
      map.getCanvas().style.cursor = "pointer";
    });
    map.on("mouseleave", "venue-dot", () => {
      map.getCanvas().style.cursor = "";
    });
  }

  function setLayerVisibility(showHubs, cityFilter, showHubLabels = showHubs) {
    const hubOpacity = showHubs ? 1 : 0;
    map.setPaintProperty("hub-glow", "circle-opacity", showHubs ? 0.55 : 0);
    map.setPaintProperty("hub-core", "circle-opacity", hubOpacity);
    map.setPaintProperty("hub-label", "text-opacity", showHubLabels ? 1 : 0);

    const venueFilter = cityFilter
      ? ["==", ["get", "city"], cityFilter]
      : ["==", ["get", "city"], "__none__"];
    map.setFilter("venue-dot", venueFilter);
    map.setFilter("venue-label", venueFilter);
  }

  /** Chuyển cảnh theo id bước ("national" | "hcm" | "hanoi" | "travel" | "national-end") */
  function goToStep(stepId) {
    if (!isReady) {
      pendingStepId = stepId;
      return;
    }

    const step = TB_DATA.steps.find((item) => item.id === stepId);
    if (!step) return;

    const camera = {
      center: step.center,
      zoom: step.zoom,
      pitch: step.pitch,
      bearing: step.bearing,
    };

    if (REDUCED_MOTION) {
      map.jumpTo(camera);
    } else {
      map.flyTo({ ...camera, duration: 2200, essential: true });
    }

    switch (stepId) {
      case "hcm":
        setLayerVisibility(false, "hcm");
        setBarsVisible(false);
        break;
      case "hanoi":
        setLayerVisibility(false, "hanoi");
        setBarsVisible(false);
        break;
      case "travel":
        // Giữ quầng sáng hub nhưng ẩn nhãn để không đè lên nhãn địa điểm du lịch
        setLayerVisibility(true, "travel", false);
        setBarsVisible(false);
        break;
      case "national-end":
        setLayerVisibility(true, null);
        setBarsVisible(true);
        break;
      default:
        setLayerVisibility(true, null);
        setBarsVisible(false);
    }
  }

  function setBarsVisible(visible) {
    map.setPaintProperty(
      "hub-bar-3d",
      "fill-extrusion-opacity",
      visible ? 0.82 : 0,
    );
  }

  function init(containerId) {
    map = new maplibregl.Map({
      container: containerId,
      style: "https://tiles.openfreemap.org/styles/dark",
      center: TB_DATA.steps[0].center,
      zoom: TB_DATA.steps[0].zoom,
      attributionControl: { compact: true },
      // Trang scrollytelling: cuộn trang ưu tiên hơn zoom bản đồ
      scrollZoom: false,
      dragRotate: false,
      touchPitch: false,
    });

    map.on("load", () => {
      addLayers();
      isReady = true;
      if (pendingStepId) {
        goToStep(pendingStepId);
        pendingStepId = null;
      }
    });

    map.on("error", (event) => {
      console.error("[map-scene] MapLibre error:", event.error);
    });

    return map;
  }

  return { init, goToStep };
})();
