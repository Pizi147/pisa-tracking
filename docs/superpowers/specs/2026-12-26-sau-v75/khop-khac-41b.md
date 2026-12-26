# Khớp khác 41b: khối Chọn bước SOS với khung v75 màn 5

Ảnh ở `C:/Users/Admin/AppData/Local/Temp/claude/s/944503987526/scratchpad/anh/` (không commit). Khung: `khung-chon-1440-toi.png`, `khung-tiep-1440-toi.png`.

## Khung → web
| Khung | Web | Kết quả | Ảnh web |
|---|---|---|---|
| "Chọn n/m" ở đầu khối, chung bước và kỹ năng | `KhoiChonBuoc` | KHỚP | `web-chon-1440-toi.png` |
| Hai nhóm "Phối hợp", "Kỹ năng cần PA" | như khung | KHỚP | như trên |
| Ô tích đứng riêng, không đè đường tuyến | `.chon-b` | KHỚP | như trên |
| Kỹ năng: tên · GV · điểm, số thiếu | như khung | KHỚP | như trên |
| Bỏ tích: ô "Lý do bỏ" ngay dưới, con trỏ vào ô | như khung | KHỚP | `web-thieu-1440-toi.png` |
| Nút ở chân, chữ "Còn thiếu lý do: …" thành đỏ khi bấm | `NutMoTuyen` | KHỚP; một dòng, thiếu nhiều thì "+n", rê chuột thấy đủ | như trên |
| Sau mở: hai nhóm, tên GV, hạn, "Tiếp · Reading ›" | `NhomKyNang`, `tiepCase` | KHỚP | `web-gvcn-tuyen-1440-toi.png` |
| Đầu panel "Chọn bước SOS · tên HV", dòng dưới SOS n, lớp, MT · tuần | `PanelViec`; mở tuyến rồi thì "SOS · tên HV" | KHỚP (sau khi PTA rà) | không lưu trong kho |
| Kỹ năng đang chạy PA: không ô tích | thêm chữ "PA đang chạy" / "Case đang mở" | KHỚP | `web-thieu-1440-toi.png` |
| Cột chi tiết: "Mô tả Case" | "Chờ mô tả Case", cùng bộ chữ với khối Case | KHÁC, giữ chữ web | `web-gvcn-tuyen-1440-toi.png` |
| Tên panel "Chọn bước SOS · HV" | giữ "SOS 2 · MT1 – HV" như mọi việc SOS | KHÁC, việc của 41c | `web-chon-1440-toi.png` |
| Dải "Đã giao 4 việc" và chuyển sang việc đầu | ở lại việc chính, toast có Hoàn tác | KHÁC, việc của 42e | `web-sau-mo-1440-toi.png` |
| "Đổi bước", "Sửa" | chưa có | để 42a (đã chốt) | |
| Bố cục thẻ duyệt `bokn`, `bobuoc` | nội dung đủ bước, kỹ năng, lý do; bố cục cũ | để 42c | `web-head-duyet-1440-toi.png` |

## Thao tác trước → sau
| Trước | Sau |
|---|---|
| Tích, bỏ tích, lý do, Mở tuyến, Hoàn tác | GIỮ, thêm kỹ năng |
| Nút mờ khi thiếu lý do | Bấm được, đưa tới ô thiếu |
| Dải "Chờ Head duyệt bỏ" lặp ở từng bước | Một dòng đầu panel có Rút lại; từng dòng ghi lý do |
| Khôi phục, Đề nghị bỏ, Thêm bước, + Việc con, Hoàn thành, Việc tiếp › | GIỮ |
| Khối "Case & phương án" | GIỮ |

## Vai đã xem (1440 tối, 1280 sáng)
GVCN `web-gvcn-*`, `web-du-ly-do-*` · Head `web-head-duyet-*` · GV bộ môn `web-gvbm-*` (chờ chọn: `web-gvbm-chochon-*`) · BPXL `web-bpxl-*` · TVV `web-tvv-1440-toi.png` (chỉ 1440).
Máy kiểm `kiem.mjs --tu 1280 --bo 63,19`: 7 "phải sửa", không cái nào do phiếu này. Bốn cái ở `KhoiGiaoViec.tsx` có từ trước, hai cái báo thiếu viền focus (viền nằm ở `index.css`), một cái là thẻ bọc cũ.
