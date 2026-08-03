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

  // Quần đảo Hoàng Sa & Trường Sa của Việt Nam — luôn hiển thị trên bản đồ
  const ARCHIPELAGO_LABELS = [
    { name: "QĐ. Hoàng Sa\n(Việt Nam)", lng: 112.05, lat: 16.9 },
    { name: "QĐ. Trường Sa\n(Việt Nam)", lng: 114.35, lat: 9.55 },
  ];

  // Một số đảo/đá tiêu biểu để cụm quần đảo hiện rõ ở mức zoom toàn quốc
  const ARCHIPELAGO_ISLETS = [
    // Hoàng Sa
    { lng: 112.335, lat: 16.835 }, // Phú Lâm
    { lng: 111.607, lat: 16.535 }, // Hoàng Sa
    { lng: 112.730, lat: 16.670 }, // Linh Côn
    { lng: 111.510, lat: 16.450 }, // Quang Ảnh
    { lng: 112.540, lat: 16.030 }, // Bông Bay
    { lng: 111.200, lat: 15.780 }, // Tri Tôn
    // Trường Sa
    { lng: 114.330, lat: 11.430 }, // Song Tử Tây
    { lng: 114.365, lat: 10.380 }, // Ba Bình
    { lng: 114.480, lat: 10.370 }, // Sơn Ca
    { lng: 114.330, lat: 9.880 },  // Sinh Tồn
    { lng: 112.850, lat: 8.850 },  // Đá Tây
    { lng: 111.920, lat: 8.645 },  // Trường Sa Lớn
    { lng: 112.920, lat: 7.880 },  // An Bang
  ];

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

  /**
   * Ghi đè nhãn của nền bản đồ: ưu tiên tên tiếng Việt → tên Latin.
   * Loại bỏ phần chữ Hán mà style mặc định nối kèm (vd. "NANNING\n南宁市").
   */
  function useLatinLabels(mapInstance) {
    const layers = mapInstance.getStyle().layers || [];
    layers.forEach((layer) => {
      if (layer.type !== "symbol") return;
      const textField = mapInstance.getLayoutProperty(layer.id, "text-field");
      if (!textField) return;
      // Chỉ đổi các layer nhãn địa danh (tham chiếu tới "name"),
      // giữ nguyên nhãn số nhà / mã đường
      if (!JSON.stringify(textField).includes("name")) return;
      mapInstance.setLayoutProperty(layer.id, "text-field", [
        "coalesce",
        ["get", "name:vi"],
        ["get", "name:latin"],
        ["get", "name_int"],
      ]);
    });
  }

  function addArchipelagoLayers() {
    map.addSource("archipelago-islets", {
      type: "geojson",
      data: {
        type: "FeatureCollection",
        features: ARCHIPELAGO_ISLETS.map((islet) => ({
          type: "Feature",
          geometry: { type: "Point", coordinates: [islet.lng, islet.lat] },
          properties: {},
        })),
      },
    });
    map.addSource("archipelago-labels", {
      type: "geojson",
      data: {
        type: "FeatureCollection",
        features: ARCHIPELAGO_LABELS.map((label) => ({
          type: "Feature",
          geometry: { type: "Point", coordinates: [label.lng, label.lat] },
          properties: { name: label.name },
        })),
      },
    });

    map.addLayer({
      id: "archipelago-islet-dots",
      type: "circle",
      source: "archipelago-islets",
      paint: {
        "circle-color": "#8fb8a5",
        "circle-radius": ["interpolate", ["linear"], ["zoom"], 4, 1.6, 8, 3.5],
        "circle-opacity": 0.9,
      },
    });

    map.addLayer({
      id: "archipelago-name",
      type: "symbol",
      source: "archipelago-labels",
      layout: {
        "text-field": ["get", "name"],
        "text-font": ["Noto Sans Regular"],
        "text-size": ["interpolate", ["linear"], ["zoom"], 4, 11, 8, 15],
        "text-anchor": "center",
        "text-line-height": 1.3,
        "text-allow-overlap": true,
      },
      paint: {
        "text-color": "#cdd5da",
        "text-halo-color": "#0f1418",
        "text-halo-width": 1.4,
      },
    });
  }

  function addLayers() {
    addArchipelagoLayers();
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

    let camera = {
      center: step.center,
      zoom: step.zoom,
      pitch: step.pitch,
      bearing: step.bearing,
    };

    // Màn hình hẹp: lùi zoom + dịch tâm về phía Đông để khung hình
    // luôn trọn vẹn cả QĐ. Hoàng Sa và QĐ. Trường Sa
    const isNarrow = map.getContainer().clientWidth < 720;
    const isNationalView =
      stepId === "national" || stepId === "national-end" || stepId === "travel";
    if (isNarrow && isNationalView) {
      camera = {
        ...camera,
        zoom: camera.zoom - 0.9,
        center: [109.4, camera.center[1] - 0.6],
      };
    }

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
      useLatinLabels(map);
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
