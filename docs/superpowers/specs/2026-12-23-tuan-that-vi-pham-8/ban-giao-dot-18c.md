# Bàn giao 18c · Hộp hỏi khi lần xử lý còn dở, web còn lại, khép Đợt 18

Nhánh `claude/dot-18c-hop-hoi-vi-pham-bbd52f`, đã gộp 18a `ee5004bee`, 18b `39bfbd866`. Kế hoạch: `ke-hoach.md`, Việc 6, 7. Bàn giao 18a, 18b nằm cạnh tệp này. Không migrate, không cột mới.

## Đã làm

| Việc | Kết quả |
|---|---|
| 6 | HV có lần còn dở (`lanDo`): bấm "Xử lý vi phạm" thì hỏi "Đưa vào lần đang có" / "Tạo lần mới" (`HopLanDangDo.tsx`). "Tạo lần mới" gửi `taoMoi: true` ở cả ba đường |
| 7 | Ghi xong mà mục đã tự vào lần: tin nói vào lần nào, có nút "Mở lần". Tối đa 8 ô tích ở Xử lý, Gộp vi phạm, Sửa cả lần, Trả lại |
| Thêm | Case ở tab Đã xong in tuần của đúng kỹ năng (`viecDaXong.ts`). Phiếu điểm lớp thường bỏ tuần gốc (`LuotThuongPage.tsx`) |

## Quyết định lúc làm

- Hộp dựa vào `lanDo`. Người khác vừa gửi lần khác (409 `lanDangDi`): tải lại rồi hiện hộp, chữ và tệp đang nhập còn nguyên.
- "Mở lần" chỉ có khi ghi cho một HV. Ghi nhiều HV thì tin thêm "{n} HV vào lần đang có".
- "Lưu và xử lý" mà mục đã tự vào lần: mở thẳng lần đó, không vào form.
- Mở lần từ hộp rồi Đóng: về lại hộp. Hết mục chờ mà lần còn dở: mở thẳng lần đó như trước.
- Nút "Không xử lý" hiện ở danh sách khi HV có `lanDo`, vì form đứng sau hộp hỏi.
- Lần cũ quá 8 mục: chỉ chặn THÊM, bỏ bớt và tích lại mục của chính lần đó vẫn được.
- "Tạo lần mới" mà bỏ tích mục nào thì mục đó về "Đã ghi nhận", theo luật bỏ ra sẵn có của máy chủ; form có ghi "→ Đã ghi nhận".

## Phép kiểm cũ đã sửa (không xoá ca nào)

- `prF` PRF-8: khớp `tichSan` (N384).
- `prKhung` K5: thêm `HopLanDangDo.tsx` vào danh sách hộp được cuộn (N386).
- `scripts/man-gv.json`: sinh lại, thêm 2 tệp mới.

## Kết quả đo

**Phép kiểm.** `prDot18c` 8 ca đều đỏ trước khi viết mã, nay xanh. Các tệp liên quan chia ba nhóm, chạy trên bản đã gộp main (có Đợt 16c, 20a): 1.334 + 323 + 304 ca đạt, 0 ca hỏng. Phép kiểm trần tốc độ (`tocDo.run`) đạt. Kiểu web và máy chủ 0 lỗi. Chưa chạy `npm run check` đầy đủ.

**Máy kiểm giao diện** (`kiem.mjs --tu 1280 --bo 63,19`, 9 tệp web): 7 "phải sửa", 9 "nên xem". Đều báo nhầm hoặc có từ trước: 26a × 4 (viền focus đặt chung ở `index.css:232`), 30a dấu "⚠" ở `XacNhanXuLyPanel.tsx` (có từ trước), `LuotThuongPage.tsx:385` (có từ trước), `HopLanDangDo.tsx:48` (khung chỉ nhận focus bằng code).

**Bản chép dữ liệu thật** (đã migrate trên bản chép):

- 47 HV có lần còn dở: mã tuần đúng 47 / 47. Ghi thêm một vi phạm: 46 tự vào và mở được đúng lần, 1 chờ vì lần đó chờ Head.
- Bỏ ra rồi "Đưa vào lần đang có", rồi Hoàn tác: 47 / 47.
- "Tạo lần mới": 39 được, 8 dừng ở luật cũ "WL cần tệp thư".
- Tab Đã xong 30 ngày, 5 người nhiều Case nhất: 752 việc trước và sau, chỉ 11 dòng đổi, đúng ô tuần.

**Tốc độ + compute.** Hộp hỏi dùng dữ liệu panel đã tải, không thêm request. Tab Đã xong: thêm một câu con theo khoá trong câu đang chạy, tổng 5 người 7,2 s so với 6,9 s (cùng cỡ dao động giữa các lần đo). Trần `tocDoDuong.ts` giữ nguyên.

## Câu hỏi logic

| Mã | Trả lời | Phép kiểm |
|---|---|---|
| A1 | Lần mới gồm đúng mục đã tích trong hộp; mục tự vào do máy chủ (18b) | 18c-1, 18b-1 |
| A2 | GVCN chọn trong hộp; TVV, Head như cũ | 18b-1, 18b-15 |
| A4 | Hàng nút khoá khi đang lưu; "Tạo lần mới" khoá 5 giây để không bấm liền tay | 18c-3, 18b-4 |
| D1 | "Mở lần" và dòng lần trong hộp mở đúng lần | bản chép 46 / 46, ảnh `mo-lan-tu-hop` |
| D5 | Lỗi hiện ngay trong hộp, không đóng hộp, không báo xong | ảnh `hop5-mat-mang` |
| E1 | "Đã thêm n mục" có Hoàn tác | ảnh `sau-dua-vao`, bản chép 47 / 47 |
| E5 | Hoàn tác bỏ mục khỏi lần cũ quá 8 vẫn trả đủ | 18b-12 |
| F1 | Chỉ chặn quá 8 mục; đủ chỗ thì không hỏi thêm gì | 18c-1, 18b-10 |
| F3 | Không đổi quyền: máy chủ vẫn chặn người ngoài phạm vi | 18b-4 |
| G3 | Hoàn tác lần mới: mục về hàng chờ, lần cũ không đổi | 18b-17 |
| U5 | Hộp chỉ hiện khi có lần còn dở; HV khác không thêm bước | 18c-3 |
| U12 | Đóng hộp về danh sách, "Chỉ ghi nhận" / "Không xử lý" vẫn bấm được | ảnh `ds-truoc-khi-hoi` |
| U17 | Chữ và tệp đang nhập còn nguyên khi gặp 409 | chưa có phép kiểm riêng, ở mục "Để bấm thử cuối" |
| U22 | Tab Đã xong và lúc còn làm in cùng một tuần | 18c-7 |

## Cần chủ SP quyết

1. Báo cáo PH: chọn điểm vào báo cáo tháng theo tuần của lượt hay tuần thi của kỹ năng (từ 18a). Khuyến nghị: một đợt sau lọc theo tuần thi của kỹ năng.

## Việc nhỏ còn lại, chưa làm

- Mô tả máy tự ghi của việc đếm mọi mục đang chờ ("9 vi phạm"), không phải số đã tích (8). Có từ trước, nằm ở máy chủ.
- Khoá dịch không còn dùng: "Lịch gốc" (`shared/i18n/en/hslFt.ts:19`) và một câu 18b đã ghi.

## Để bấm thử cuối

Của 18c:

- GVCN: HV có lần chờ Head và có mục chờ. Bấm "Xử lý vi phạm", thử đủ ba đường: đưa vào rồi Hoàn tác, tạo lần mới, đóng.
- GVCN: lần đủ 8 mục, hộp chỉ còn "Tạo lần mới". Hàng chờ hơn 8 mục, chỉ tích được 8.
- GVCN: hai lần cùng chờ Head; Head duyệt lần mới, từ chối lần cũ; mục ghi lúc chờ Head sau đó ở hàng chờ.
- GV bộ môn, GVCN: "Lưu vi phạm" và "Lưu và xử lý" cho HV có lần đã chốt chờ TVV; bấm "Mở lần".
- GVCN: đang nhập form thì người khác gửi lần khác; bấm lưu, chữ còn nguyên.
- GVCN: Case và phiếu điểm của HV thi bù một kỹ năng, tab Chưa hoàn thành và Đã hoàn thành cùng tuần.
- Trả lại: chọn vi phạm trong panel Trả lại, không quá 8.

Của 18a, 18b: xem mục cùng tên trong `ban-giao-dot-18a.md`, `ban-giao-dot-18b.md`.
