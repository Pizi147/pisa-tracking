# PR-55 · N273 c6, c10, c17, c21 — khớp / khác

Nguồn: `plan.md` N273 (chủ SP 18/12) · kế hoạch `ke-hoach.md` mục PR-55. Không mockup (không đổi bố cục — bớt một ô, tách dòng theo mẫu sẵn có, K10). Bấm thử mức ① ĐỦ (Công việc, panel việc, sự kiện HV).
Ảnh (KHÔNG commit, K14) ở scratchpad session: `anh/` (trước / sau) và `agent/` (người dùng bấm thử).

## Sửa

| Mục | Sửa | Kiểm |
|---|---|---|
| c6 | Loại PA "Người thực hiện" (Điều chỉnh cách dạy, Tăng cường bài tập, Khác, mục cấu hình không "Có người dạy"): bỏ ô người ở Thêm · Sửa · Xác nhận PA; máy chủ ghi người = chủ Case lúc tạo (`chenPa`), người web gửi kèm bị bỏ qua; Sửa PA không khoá người theo người cũ. Case chưa có chủ → giữ người nơi gọi đưa (không đoán theo lớp: `sos_cases` không có cột lớp). PA cũ giữ người cũ. Bổ trợ / Bổ trợ miễn phí giữ ô "Người dạy"; Tutor vẫn không có ô (TU1) | N273c-1, N273c-2, prPa PA0 / PA1a / PA14 / PA17 |
| c6 (PTA 17/12) | Người khác (Head…) thêm PA "Người thực hiện" → chủ Case nhận tin "{người} thêm PA · {Case} · {HV}" (việc Kết quả PA vẫn theo người thực hiện); form Thêm PA có dòng "PA giao cho {chủ Case}" khi người thêm không phải chủ Case; câu gợi ý Nội dung bỏ "ai sẽ thực hiện" | prN273c "c6 · Head thêm PA", ảnh `c6-head-giao-cho-*`, `c6-chu-case-*` |
| c10 | HV lớp thường lên FT: Case khép ngay "Lên FT" kể cả khi GV cũ còn kỳ cuối — không giữ "chờ khép", không sinh Xác nhận / bàn giao; hẹn mốc tương lai thì tới mốc khép, không chờ kỳ cuối. Sang lớp thường giữ như cũ (N140). Lệnh dữ liệu N140 (`moLaiCaseN140`) chỉ mở lại Case "Sang lớp thường"; nhãn đối chiếu lấy đúng nhãn máy ghi (trước gõ tay "Sang lớp thường" ≠ "Chuyển sang lớp thường" → mở lại không xoá được ô xử lý) | N273c-3..5, prN140 T09 / Rà #2683 (5) / A3 dữ liệu |
| c17 | Công việc nhóm "Kết quả PA": chỉ gộp HV cùng hạn — khoá gộp `gop:kq-pa:…|h{hạn}`; HV khác hạn thành dòng riêng đúng hạn của nó | N273c-6, prOv5a, tocDo TD4-a (chụp lại 7 băm, lệch CHỈ chuỗi `key`) |
| c21 | Không sửa: bấm thật (GV 5, GV 57, Head 60; PA quy chế SOS 1 Tự học và SOS 3 Tutor) — cả bốn ca có "Đề xuất PA khác…" ở ⋯ đầu panel; panel nhóm đặt ⋯ dưới form (v33 c1e). Báo cáo gốc tìm ⋯ trong thẻ PA nên tưởng thiếu | ảnh `c21-*` |

## Thao tác TRƯỚC → SAU

| Thao tác | Trước | Sau |
|---|---|---|
| Thêm PA "Điều chỉnh cách dạy" | Form có ô "Người thực hiện" | Không ô người; lưu xong PA đứng tên chủ Case (GV phụ trách) |
| Head thêm PA cho Case của GV | GV không có tin; form không nói PA về ai | GV nhận tin; form có dòng "PA giao cho {GV}" |
| Sửa / Xác nhận PA loại "Người thực hiện" | Có ô người | Không ô người; người giữ chủ Case |
| HV lớp thường → FT khi GV cũ còn kỳ cuối | Case treo "chờ khép" tới khi GV cũ ghi kỳ cuối; form Chuyển lớp ghi "GV cũ làm nốt kỳ cuối rồi tự đóng" | Case khép ngay "Lên FT"; form ghi "n Case đang mở: tự đóng “Lên FT”" |
| Nhóm Kết quả PA, 2 HV cùng lớp khác hạn (15/12, 16/12) | Một dòng "2 HV" hạn 15/12 | Hai dòng, mỗi dòng đúng hạn |
| Đề xuất PA khác… (PA quy chế) | ⋯ đầu panel / ⋯ dưới form nhóm | Giữ nguyên |

Không bỏ thao tác nào.

## Ảnh (scratchpad)

`c6-truoc-them-pa-1440/1280` | `c6-sau-them-pa-1440/1280` (+ `-luu-1440`) · `c17-truoc-gv57-1440/1280` | `c17-sau-gv57-1440/1280` · `c21-head-sos3-1440`, `c21-head-sos1-1440`, `c21-gv57-sos1-1440`, `c21-sos3-menu-1440` · `c6-head-giao-cho-1440/1280` (Head, có dòng "PA giao cho") | `c6-chu-case-1440/1280` (chủ Case, không dòng).

## Người dùng bấm thử (agent Opus, skill `nguoi-dung-bam-thu`)

4 tình huống (c6, c10, c17, c21) + TH-Z × 11 vai (GV, GVCN, Head CP / MB, TVV, GV EN, GV kiêm QT), dời ngày 20/12 → 27/12, lỗi lưu. 52 ý: 24 ổn · 11 khó · 2 thừa · 6 thiếu · 9 lỗi. Ảnh scratchpad `agent/anh/`.

- **Đã tự sửa:** câu form Chuyển lớp lên FT còn luật cũ (`shared/domain/chuyenLop.ts`, prCl sửa theo).
- **Lỗi ngoài tệp được sửa (gửi PTA):** nhóm Kết quả PA — Thêm PA làm "còn n/N" tụt như đã ghi (`CasePanel.tsx:491` gọi `onChanged()` không kèm PA → `CaseLo.tsx` ✓ nhầm; tệp PR-52); hai ô cùng id `o-tien-trien` trong panel Case.
- **Đã sửa sau (PTA 17/12):** Head thêm PA → GV chủ Case có tin; form Thêm PA nói PA về ai; câu gợi ý Nội dung.
- **Cần chủ SP quyết:** Case khép "Lên FT" không để lại dấu ở hồ sơ HV / Đã hoàn thành; nhóm "PA đang chạy" và đầu panel một HV lệch hạn / người với danh sách; 
- **Nâng cấp:** giữ "✓ Đã thêm PA · Hoàn tác" trong tầm nhìn; dòng "Đã hoàn tác" sau Hoàn tác kết quả; danh sách trái cập nhật ngay; nút lưu "Thay PA" trùng tên lựa chọn; "Đề xuất PA khác…" một chỗ cố định; nhãn SOS nhóm; panel nhóm 1 HV ẩn cột HV.
- **Ngoài luồng:** HV có Case từ lớp cũ mà hồ sơ ghi "Không có Case"; `/my-work` GV 30 ~1 322 câu SQL (N+1 `json_each`, `teacher_assignments`, có từ trước); bàn giao lớp vẫn quá hạn sau khi cả lớp lên FT (đối chiếu c12).
