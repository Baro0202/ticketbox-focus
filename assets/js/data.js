/**
 * data.js — Dữ liệu độ phủ Ticketbox.
 *
 * Nguồn: khảo sát sự kiện đang mở bán trên ticketbox.vn (tháng 8/2026)
 * qua API công khai. Số liệu mang tính minh họa cho demo scrollytelling —
 * thay bằng số liệu chính thức trước khi xuất bản.
 *
 * Dùng biến global (không dùng ES module) để trang chạy được cả khi
 * mở trực tiếp file:// lẫn khi serve qua HTTP.
 */

/* eslint-disable no-unused-vars */
const TB_DATA = {
  // Các cụm đô thị / điểm đến — hiển thị ở bước "toàn quốc"
  hubs: [
    { name: "TP. Hồ Chí Minh", lng: 106.6952, lat: 10.7769, events: 50, tier: 1 },
    { name: "Hà Nội",          lng: 105.8542, lat: 21.0285, events: 50, tier: 1 },
    { name: "Đà Lạt",          lng: 108.4583, lat: 11.9404, events: 12, tier: 2 },
    { name: "Nha Trang",       lng: 109.1967, lat: 12.2388, events: 10, tier: 2 },
    { name: "Phú Quốc",        lng: 103.8567, lat: 10.2270, events: 8,  tier: 2 },
    { name: "Hội An",          lng: 108.3350, lat: 15.7627, events: 6,  tier: 2 },
    { name: "Ninh Bình",       lng: 105.9745, lat: 20.2506, events: 4,  tier: 3 },
    { name: "Hồ Tràm",         lng: 107.4568, lat: 10.4623, events: 4,  tier: 3 },
    { name: "Cửa Hội (Nghệ An)", lng: 105.7519, lat: 18.7608, events: 3, tier: 3 },
  ],

  // Địa điểm tiêu biểu — hiển thị khi zoom vào từng thành phố
  venues: [
    // ---- TP. Hồ Chí Minh ----
    { city: "hcm", name: "Nhà hát kịch IDECAF",        kind: "stage",      lng: 106.7020, lat: 10.7797, sample: "Tấm Cám Đại Chiến, 12 Bà Mụ" },
    { city: "hcm", name: "Sân khấu 5B",                kind: "stage",      lng: 106.6919, lat: 10.7756, sample: "Bến Lửa Lòng" },
    { city: "hcm", name: "Sân khấu Hồng Vân",          kind: "stage",      lng: 106.6832, lat: 10.7986, sample: "Người Vợ Ma, Kỳ Án 292" },
    { city: "hcm", name: "Sân khấu Thế Giới Trẻ",      kind: "stage",      lng: 106.6902, lat: 10.7679, sample: "Gánh Hát Về Khuya" },
    { city: "hcm", name: "Múa rối nước Rồng Vàng",     kind: "attraction", lng: 106.6929, lat: 10.7715, sample: "Water Puppet Show" },
    { city: "hcm", name: "Cụm workshop Q.1 – Q.3",     kind: "workshop",   lng: 106.6870, lat: 10.7830, sample: "Perfume, Matcha, Terrarium…" },
    { city: "hcm", name: "Nhà thi đấu CIS (Saigon Heat)", kind: "sport",   lng: 106.7040, lat: 10.7290, sample: "VBA 2026" },
    { city: "hcm", name: "Chào Show – The Sound of Vietnam", kind: "music", lng: 106.7052, lat: 10.7838, sample: "Thực cảnh âm nhạc" },

    // ---- Hà Nội ----
    { city: "hanoi", name: "Văn Miếu – Quốc Tử Giám",  kind: "attraction", lng: 105.8355, lat: 21.0293, sample: "Tour đêm Văn Miếu" },
    { city: "hanoi", name: "Nhà hát Lớn Hà Nội",       kind: "stage",      lng: 105.8583, lat: 21.0245, sample: "Eifman Ballet World Tour" },
    { city: "hanoi", name: "Khu vực phố cổ – GOm Show", kind: "music",     lng: 105.8480, lat: 21.0340, sample: "GOm Show Hà Nội" },
    { city: "hanoi", name: "Cụm liveshow nội thành",   kind: "music",      lng: 105.8180, lat: 21.0227, sample: "Phùng Khánh Linh, HBA Show" },
    { city: "hanoi", name: "Ocean City – Wave Park",   kind: "attraction", lng: 105.9569, lat: 20.9955, sample: "VinWonders, Aquafield" },
    { city: "hanoi", name: "APLUS Hanoi",              kind: "music",      lng: 105.8410, lat: 21.0155, sample: "Giuseppe Ottaviani" },

    // ---- Điểm đến du lịch ----
    { city: "travel", name: "Đài thiên văn Nha Trang", kind: "attraction", lng: 109.2110, lat: 12.2170, sample: "Ngắm bầu trời đêm" },
    { city: "travel", name: "VinWonders Nha Trang",    kind: "attraction", lng: 109.2440, lat: 12.2200, sample: "Công viên chủ đề" },
    { city: "travel", name: "VinWonders Phú Quốc",     kind: "attraction", lng: 103.8567, lat: 10.3325, sample: "Safari, công viên nước" },
    { city: "travel", name: "VinWonders Nam Hội An",   kind: "attraction", lng: 108.3350, lat: 15.7627, sample: "Văn hóa & giải trí" },
    { city: "travel", name: "Cố đô Hoa Lư (Ninh Bình)", kind: "stage",     lng: 105.9074, lat: 20.2845, sample: "Thực cảnh Anh Hùng Cờ Lau" },
    { city: "travel", name: "The Grand Hồ Tràm",       kind: "music",      lng: 107.4568, lat: 10.4623, sample: "Dạ Khúc, Hà Nhi liveshow" },
    { city: "travel", name: "Mây Lang Thang (Đà Lạt)", kind: "music",      lng: 108.4583, lat: 11.9404, sample: "Quốc Thiên Live" },
    { city: "travel", name: "VinWonders Cửa Hội",      kind: "attraction", lng: 105.7519, lat: 18.7608, sample: "Công viên giải trí" },
  ],

  // Cơ cấu thể loại — từ mẫu ~120 sự kiện khảo sát tháng 8/2026
  categories: [
    { label: "Sân khấu & Nghệ thuật",  share: 34, color: "#2dc275" },
    { label: "Workshop & Trải nghiệm", share: 27, color: "#4ecdc4" },
    { label: "Nhạc sống",              share: 22, color: "#f5b942" },
    { label: "Tham quan & Giải trí",   share: 12, color: "#e8734a" },
    { label: "Thể thao",               share: 5,  color: "#9b8cff" },
  ],

  // Camera cho từng bước scrollytelling
  steps: [
    { id: "national", center: [107.2, 16.2], zoom: 5.05, pitch: 0,  bearing: 0 },
    { id: "hcm",      center: [106.694, 10.777], zoom: 12.15, pitch: 48, bearing: -14 },
    { id: "hanoi",    center: [105.862, 21.021], zoom: 11.35, pitch: 48, bearing: 12 },
    { id: "travel",   center: [107.6, 13.6], zoom: 5.55, pitch: 30, bearing: 0 },
    { id: "national-end", center: [107.6, 14.2], zoom: 5.35, pitch: 55, bearing: -14 },
  ],

  // Ma trận heatmap: số sự kiện theo tỉnh thành × thể loại (mẫu khảo sát 8/2026)
  matrix: {
    columns: ["Sân khấu", "Workshop", "Nhạc sống", "Tham quan", "Thể thao"],
    rows: [
      { hub: "TP. Hồ Chí Minh", values: [18, 16, 8, 4, 4] },
      { hub: "Hà Nội",          values: [6, 3, 9, 5, 1] },
      { hub: "Đà Lạt",          values: [1, 0, 8, 3, 0] },
      { hub: "Nha Trang",       values: [0, 0, 3, 6, 1] },
      { hub: "Phú Quốc",        values: [0, 0, 1, 7, 0] },
      { hub: "Hội An",          values: [1, 0, 0, 5, 0] },
      { hub: "Ninh Bình",       values: [2, 0, 0, 2, 0] },
      { hub: "Hồ Tràm",         values: [0, 0, 3, 1, 0] },
      { hub: "Cửa Hội",         values: [0, 0, 0, 3, 0] },
    ],
  },

  // Cấu hình 2 bản đồ so sánh (Chương 2)
  compare: {
    left:  { city: "hcm",   title: "TP. Hồ Chí Minh", center: [106.694, 10.777], zoom: 11.6 },
    right: { city: "hanoi", title: "Hà Nội",           center: [105.868, 21.016], zoom: 11.1 },
  },
};
