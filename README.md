# Độ phủ Ticketbox — Demo Scrollytelling

Trang báo tương tác kiểu VnExpress interactive, kể câu chuyện độ phủ của nền tảng
bán vé Ticketbox trên bản đồ Việt Nam.

## Chạy thử

Cần serve qua HTTP (khuyến nghị — một số trình duyệt chặn tính năng khi mở `file://`):

```bash
cd ticketbox-coverage
python3 -m http.server 8080
# mở http://localhost:8080
```

## Stack (theo pattern bài interactive VnExpress)

| Thành phần | Công nghệ | Ghi chú |
|---|---|---|
| Bản đồ | MapLibre GL JS 5.6 | WebGL vector tiles |
| Nền tiles | OpenFreeMap (`styles/dark`) | Miễn phí, không cần API key |
| Scrollytelling | Scrollama 3.2 | IntersectionObserver |
| Chart | DOM thuần + CSS transition | Không cần thư viện |
| Heatmap | ECharts 5.5 | Canvas renderer, giống ch3a bài VnExpress |
| Font | Be Vietnam Pro + Lora + IBM Plex Mono | Google Fonts |

Chỉ có **2 dependency ngoài** (MapLibre + Scrollama), không có bước build.

## Cấu trúc

```
ticketbox-coverage/
├── index.html              # Nội dung + cấu trúc semantic
├── assets/
│   ├── css/
│   │   ├── tokens.css      # Design tokens (màu, chữ, spacing, motion)
│   │   └── style.css       # Layout, hero, scrolly, chart
│   └── js/
│       ├── data.js         # Hubs, venues, categories, camera steps
│       ├── map-scene.js    # Khởi tạo MapLibre + layers + chuyển cảnh
│       └── main.js         # Scrollama, counter, bar chart
```

## Dữ liệu

Khảo sát sự kiện đang mở bán trên ticketbox.vn (8/2026) qua API công khai.
**Số liệu và tọa độ mang tính minh họa** — thay bằng dữ liệu chính thức
(export từ hệ thống nội bộ ra `data.js` hoặc GeoJSON) trước khi xuất bản.

## Đã kiểm tra

- Screenshot desktop 1440px: hero, 3 bước bản đồ, chart — đạt
- Mobile 375px: card dạng bottom-sheet, legend thu gọn — đạt
- `prefers-reduced-motion`: tắt flyTo (dùng jumpTo), tắt counter/transition
- Console: không lỗi JS
