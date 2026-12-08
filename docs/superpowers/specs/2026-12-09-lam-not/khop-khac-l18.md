# L14 · L18 · Khối Tuyến gọn — khớp / khác

Luật: chủ SP 07/12 — L14 (dòng tuyến chỉ hiện điều mới; bỏ tên tuyến lặp + câu điều kiện) · L18 (dòng tóm tắt; bấm mở thì thấy chi tiết dạng trường ngắn).
Mockup: `thiet-ke/v35/cong-viec.html#mk=c1` (`v35-cong-viec.js` `gonCt`, bỏ `.ten-tn`), ghi chú `thiet-ke/v35/cong-viec-ghi-chu.md` dòng 28 · `vi-pham-ghi-chu.md` dòng 45; trường mở = `.nd-than` lưới nhãn | giá trị (v27 / v30).
Code: `web/src/modules/yThuc/KhoiTuyen.tsx` (một khối mọi nơi: panel Công việc, Đang theo dõi, hồ sơ HV, thẻ duyệt, Bàn giao) · `web/src/index.css` (`.nd-than`) · `server/src/yThuc/tuyen.ts` (ngày trong danh sách vi phạm) · `shared/i18n/en/tuyen1.ts`.

Phần L14 đã có từ trước (PR #2719): cột giữa chỉ ghi quyết định / kết quả ("đề xuất RP1", "Đã duyệt"), bỏ phần tên lặp tên tuyến. PR này làm nốt.

## Bảng truy vết khung → thành phần → ảnh

| Khung | Ý | Thành phần web | Ảnh | Kết luận |
|---|---|---|---|---|
| c1 | Đầu khối chỉ "Tuyến", không lặp tên tuyến ("Phối hợp SOS · MT2 · SOS 3", "Vi phạm · RP1") | `.tn-dau` bỏ `.ten-tn`; tên vẫn đọc qua `aria-label` của khối | tn-1440 · pn-375 | KHỚP |
| c1 | Bước chưa tới lượt không ghi câu điều kiện trên dòng ("sau khi Head duyệt") | cột ngày của bước ○ để trống | tn-1440 · pn-375 | KHỚP |
| c1 | Cột giữa chỉ điều mới ("Overall 4.5" / "đề xuất RP1") | sẵn có (#2719) | tn-1440 | KHỚP |
| c1 | Bấm ˅ → trường ngắn nhãn \| giá trị | `.nd-than` lưới 96 px \| 1fr (≤ 560 px: một cột, nhãn trên giá trị); chỉ điều dòng CHƯA ghi: "Vi phạm" / "Nội dung", "Tới lượt · sau khi Head duyệt" (bước ○), "Hạn" (bước tạm dừng, dòng đang ghi lý do); không lặp Người / Ngày / Hạn của dòng (L14, PTA soi #2804); bước không còn gì mới → không có ˅ (thay CV-2 "mọi bước bung được") | tn-1440 · pn-375 | KHỚP |
| c1 | 375: dòng phụ người · chi tiết · hạn | sẵn có | pn-375 | KHỚP |
| c1 | Đầu khối phải: "3 bước đang làm" | GIỮ "Xong a/b" | tn-1440 | GIỮ — chủ SP 27/11 chốt "Xong a/b" (bỏ "· đang n"); L14 / L18 không nói tới số này |
| c1 | Trường mở mang dữ liệu riêng từng bước (Điểm · Thiếu · Nguồn; Lịch họp) | máy chủ chỉ có một chữ `noiDung` mỗi bước | — | KHÁC — cần máy chủ trả trường theo loại bước; ghi Việc để sau |
| c1 | ⓘ "Về tuyến" ở đầu khối | — | còn ⓘ (nhánh tách từ main) | BỎ ở PR L15 #2800 (`NutLuat` không vẽ trong panel) |
| (thêm) | Danh sách vi phạm trong phần mở ghi ngày "2026-09-07" | `tuyen.ts` dùng `ngay()` → "07/09/2026" | tn-1440 | Sửa (xấu thì sửa luôn) |

## Thao tác TRƯỚC → SAU

| Trước | Sau | Lý do |
|---|---|---|
| Đầu khối "Tuyến · {tên tuyến}" | "Tuyến" | L14 — tên đã ở tiêu đề panel / dòng / thẻ chứa khối |
| Bước ○ ghi "sau khi Head duyệt" ở cột ngày | Cột trống; bấm ˅ thấy "Tới lượt · sau khi Head duyệt" | L14 + L18 |
| Bấm ˅: một dòng "Đang ở bước này · Nguyễn Khánh Vy · hạn 18/09/2026" | Bước đó không còn ˅ (người, hạn đã ở dòng) | L14 + L18, PTA soi #2804 |
| Mọi bước bung được (CV-2) | Chỉ bước có điều mới (nội dung, "Tới lượt", hạn khi tạm dừng, nội dung riêng) mới có ˅ | không mở ra cái đã thấy |

Không mất thao tác: ˅, bấm tên bước mở việc, "Xem n bước đã xong", nội dung riêng (Trả lại) giữ nguyên.

## Ảnh

Ảnh chính: panel việc chính SOS trên **lượt SOS thật 152** (Ngô Bảo Châu · SOS 3 · MT2, GVCN Trần Ngọc Hà), toàn màn 1440 + 375, bước GVCN đã xong có nội dung (ghi trên DB demo cục bộ), mở mọi ˅ — `that152-{1440,375}-{truoc,sau}.png`, mockup `mk-c1-1440.png`.
Ảnh phụ cho bước ○ (lượt 152 bốn bước cùng lúc, không có ○): tuyến vi phạm thật `vi_pham/23` — `tn-{1440,375}-vp23-{truoc,sau}.png`, `pn-…` (scratchpad `l18\`, không commit).

## Tốc độ + compute

Chỉ đổi cách vẽ ở web + định dạng ngày trong chữ máy chủ đã dựng: 0 request, 0 câu SQL thêm.
