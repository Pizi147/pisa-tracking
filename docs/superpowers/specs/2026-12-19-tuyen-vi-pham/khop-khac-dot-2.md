# Đợt 2 · khớp / khác gộp (PR-E, 87, 90, 89, 85; N299)

Một nhánh `claude/dot2-e-panel-lan-xu-ly-780eb7`, nền `origin/main` = `8e4026cb7`. Chi tiết từng PR: `khop-khac-pr-e.md`, `khop-khac-pr85.md`, `ke-hoach-pr87.md`, `ke-hoach-pr90.md`, `ke-hoach-pr89.md`. Migrate: chỉ PR-90 (N301).

## 1. Thao tác TRƯỚC → SAU

| PR | Chỗ | TRƯỚC | SAU |
|---|---|---|---|
| E | Mở một lần xử lý (hồ sơ HV, lớp, Công việc, Tuyến, chuông) | Hai panel tuỳ chỗ bấm | Một panel `XuLyDaXong` |
| E | Sửa Mô tả, vi phạm của lần | Nút Sửa / "Sửa vi phạm" | Bấm thẳng, lưu ngay, Hoàn tác; "Bỏ" từng dòng, "Thêm vi phạm" đầu khối |
| E | Thêm mục vào lần chưa hoàn tất (N303) | Chỉ lần chờ Head / đã duyệt | Mọi lần chưa hoàn tất, cả nhắc nhở |
| E | Khôi phục lần đã thu hồi | Chỉ trong panel | Thêm ở dòng "Đã thu hồi" hồ sơ HV, lớp; Hoàn tác; nhật ký đủ lượt |
| E | Bậc chờ Head | Chữ "Đề xuất … · chờ Head" | Badge "Dự kiến RP2" |
| E | Kết quả họp | Không ở Lịch sử | "Đã họp dd/mm/yy: …" ở dòng của lần |
| E | Lần của lộ trình cũ (N304, N309) | Sửa được | Chỉ xem mọi vai, máy chủ chặn mọi lệnh ghi (403); Head duyệt không chặn |
| E | Ngày / Người thực hiện, Rút yêu cầu thu hồi, "Thôi" ở form Xử lý | Có | BỎ (N289, N125, N305 ④) |
| 87 | Việc báo PH quá 30 ngày | Máy đóng | Giữ mở, báo được (③) |
| 87 | Thu hồi / huỷ họp đã có lịch | Đóng im lặng | BPXL + GĐCN mỗi người một tin; Hoàn tác gỡ tin chưa đọc (⑤ ⑥ ⑩) |
| 87 | Nội dung thêm vào việc báo PH đang mở | Không tin | Một tin cho người giữ; dấu "mới" mặc định không tích (⑧ ⑨, N303) |
| 87 | Trả lại | Cả việc | Từng nội dung, "Chờ GV sửa" + Rút, Hoàn tác; gửi lại chưa sửa hỏi "Chưa sửa gì, vẫn gửi?" (② ⑫ ⑬) |
| 87 | Việc chính tự xong | Tin lặp | Một tin; hộp "Để mở" có Hoàn tác (N298 ③ ④) |
| 87 | Chuyển nhiều HV | Mỗi HV một tin | Mỗi TVV một tin "n HV"; GVCN lớp cũ, BPXL một tin bàn giao (N305 ① ②) |
| 90 | Nhắc nhở | Không sinh việc | Đủ 3 ngày → việc "Trao đổi với PH" cho TVV, nhắc nhở mới tự vào; xong → Lịch sử (N301) |
| 90 | Vi phạm mới | TVV không biết | TVV một tin, trừ người ghi (N302) |
| 90 | "Chờ GVCN quyết" | Nhiều tên | "Chờ xử lý" một tên mọi vai |
| 90 | HV sang lộ trình mới | Vi phạm cũ còn ở hồ sơ | Chỉ thấy khi mở lộ trình cũ; lớp đã kết thúc giữ lịch sử (N304) |
| 89 | Hạn Báo cáo PH một dòng nhiều lớp | Chỉ xem ở panel theo dõi | Head / GĐCN / Admin / QT bấm ngày sửa cả dòng, Hoàn tác, tin hạn sớm mỗi GV một (N298 ⑧) |
| 85 | Danh sách Công việc, Đang theo dõi | Nhiều kiểu dòng | Một kiểu dòng Lớp · HV · Việc · (Phụ trách) · Hạn (N307) |
| 85 | Hạn | ⚠, vòng tròn, "còn / quá n ngày" | Chỉ ngày tô màu (N308) |
| 85 | Nút trạng thái | Mỗi panel một kiểu | `TrangThaiViec` "Chưa hoàn thành / Hoàn thành" (N292) |
| 85 | Trả lại | "Chờ GV sửa" | "Chờ GVCN sửa" khi người sửa là GVCN, còn lại "Chờ GV sửa" (N295 ⑭) |
| 85 | Bảng Ý thức của lớp | "đã / chưa báo PH" | GIỮ (N310) |
| mọi | Thao tác cũ | — | GIỮ đủ (bảng chi tiết ở từng tệp) |

## 2. Gộp và sửa sau gộp
- Gộp 87 + 90 (`9d551a964`), 89 (`d5e322d8a`), 85 (`25ea09fb6`). Chỗ trùng: `board.ts`, `xuLy.ts`, `StudentDetailPage.tsx`, `StudentYThucSection.tsx`, `tocDo.run.ts` (mục 5b `khop-khac-pr-e.md`); `traLai.ts` import (giữ `nhanChoSua` của 85 + chặn 403 của E).
- Phép kiểm đỏ sau gộp, đã sửa: N159-3 (409 của 87), N159-7 + TQH-7 (trần câu cố định của E + 90), RA20b-5 (tên khối "Chờ xử lý"), N301 Đang theo dõi (nhãn "Chưa hoàn thành" của 85).
- `prN279` "N279 ⑤" đỏ khi chạy 0h–7h: phép kiểm so ngày UTC của `xu_ly_luc` với ngày VN (giao diện đã đổi giờ VN) → sửa riêng phép kiểm (`todayInBusinessTz`), chạy lại 06:02 đạt.
- Check đầy đủ lần 1 (21/12, 05:06) đỏ 7, đã sửa 6: D-04 (nút một mục ra hằng `nutMotMuc`, mẫu `{oDem}…{nutDong}` giữ), K-CHU-1 (⋯ hồ sơ lớp 15 → 16px), MK-4 (Kỳ vọng "Đạt" ở Kết luận khoá không tô xanh lá — không mockup nào duyệt màu này), N274 (cặp Xem của 85 chen giữa Trạng thái và "Lưu trữ ›", mockup v45), CVM2-7 (mở lại 30 → 34: `rutTinVp` N279 ④), M13-6 (260 → 264: N305 ② + N301 / N304 → trần 266). Còn N279 ⑤ (lỗi giờ).

## 3. Phép kiểm playwright (seed, cổng riêng)
| Phép kiểm | Kết quả |
|---|---|
| `kiem-tran-chu` | Không chỗ nào tràn chữ |
| `kiem-chong-cat` | 25 đạt, 0 hỏng |
| `kiem-o-soan` | Đạt |
| `kiem-t8-cong-viec` | Kịch bản cũ từ CV-2 (01/12, nút "Cập nhật tiến độ" đã thay bằng nút trạng thái); không nằm trong `npm run check`. Bản chép sửa nút ở scratchpad: 0 GET `/my-work` khi làm chuỗi việc, 1 GET khi đóng panel (đạt). Việc vừa xong còn hiện dòng "✓ Xong" nên hai câu "không hiện lại" của kịch bản cũ không còn đúng. Thử lại 21/12 trên seed, chỉ sửa nút: main `8e4026cb7` hỏng y hệt câu "việc vừa xong không hiện lại" (2 ≠ 0) → hỏng từ trước, không do đợt → Việc để sau |

## 4. Người dùng bấm thử (N299, một lượt ~30 phút, bản chép đã nâng cấp)
Ca 1, 2, 6, 8, 14, 17, 19 (một phần ca 5, 13, 18) × GVCN, GV bộ môn, TVV, Head (kiêm QT), QT: 20 ổn, 2 khó, 1 lỗi giao diện, 0 lỗi nghiệp vụ.
- **Đã sửa:** panel chỉ xem (lần của lộ trình cũ) có "⋯" chỉ một mục "Lịch sử" → `KhungPanel` vẽ mục duy nhất thành chữ bấm thẳng (K4, mọi panel). Rà thiết kế: cột "Người ghi" của bảng Vi phạm và Vi phạm mới lệch ~86 px → giữ cột nút ở cả hai (K9). Tự bấm lại hai ca: không còn ⋯, bấm "Lịch sử" mở khối; cột thẳng (x = 1201 cả ba dòng).
- **Cần chủ SP quyết (thử lại trên main 21/12: (a)–(c) có từ trước, (d) không phải lỗi):** (a) hai toast "Hoàn tác" chồng nhau sau hai thao tác liền trên một lần, dễ bấm nhầm; (b) "Vi phạm đang chờ" ở hồ sơ HV: dòng "Chờ báo PH · n" mở Tuyến, phải bấm thêm "GVCN xử lý" mới ra panel; (c) dòng "Nhắc nhở · 1" bấm không phản hồi; (d) chip "Ý thức · n" ở hồ sơ lớp mở việc SOS (nhóm "Ý thức & Phối hợp"). Gốc: (a) `shared/domain/hoanTac.ts:19` `themToast(…, toiDa = 3)`; (b) `DongYt31.tsx:25`, `StudentYThucSection.tsx:209-214`; (c) `StudentYThucSection.tsx:218` (chữ, không phải nút); (d) kịch bản agent bấm `getByText(/^Ý thức/)` trúng chip, tab thật là `role=tab` → không lỗi web.
- **Nâng cấp:** đầu nhóm Công việc ghi "n quá hạn" bằng chữ; Tổng kết lộ trình thêm dòng "Vi phạm · n lần ›" (đường vào lần cũ hiện 3 lần bấm).
- **Ngoài luồng:** bản chép chưa migrate thì Công việc lỗi `no such column: mp.student_id` → đề bài bấm thử cần bước "nâng cấp bản chép".
- **Session tự bấm (21/12, bản chép nâng cấp, ảnh 1440 ở scratchpad `bt2/anh/`):** ca 3, 4, 9, 10, 11, 12, 16 đạt. Ca 11: BPXL hẹn họp → Huỷ họp (TVV + GVCN nhận tin, Hoàn tác gỡ tin); QT thu hồi lần đã hẹn họp → BPXL + người ghi kết quả họp mỗi người một tin, Hoàn tác gỡ hết. Ca 12: Head sửa hạn đợt Báo cáo tháng 14 lớp → "✓ Đã lưu · Hoàn tác", Hoàn tác về hạn cũ; GV, GVCN, TVV không thấy dòng, gọi thẳng API → 403. Ca 16: CX, BPXL mở việc đã xong → đúng khung, dòng "Hoàn thành · ngày · người" (K8). Bảng Ý thức lớp 1440 / 1280: "Chờ báo PH · n" + cột "Trao đổi với PH" ✓ ngày (N310).
- **Việc để sau, có từ trước (main y hệt):** (e) BPXL "Huỷ họp" thì người ghi kết quả họp (GĐCN / CX) không nhận tin, chỉ TVV + GVCN — gốc `server/src/worklist/giaoViec.ts` `huyHop` (`rieng: themHop(v)`); đề xuất dùng `nguoiLienQuanHop(v)` như `baoDoiKetQuaHop`. (f) [hỏi PTA] BPXL Hoàn thành "Xếp lịch họp" → tin "Có kết quả" tới người theo dõi + GVCN, không tới người giữ phần Kết quả họp (cần lịch họp) — gốc `xongPhanMeeting` `rieng: [gvcn]`.

## 5. Rà thiết kế (impeccable critique + audit, unslop)
- Critique 29/40 (nhất quán 2, tối giản 2). Detector: 0 phát hiện mới (7 cảnh báo `text-[16px]` có từ trước trên main).
- Audit mã web của đợt: không màu viết cứng, không `div` bấm, nút trạng thái `aria-pressed`, ô tích có `aria-label`.
- Để chủ SP quyết: Mô tả tự sinh lặp nguyên danh sách vi phạm (đẩy "Vi phạm mới" xuống sát mép); "Đã thu hồi" ba kiểu (hồ sơ lớp gạch ngang, hồ sơ HV chữ thường, dòng 215 không Khôi phục); đầu panel lần cũ không ghi lớp cũ; nhãn "Chưa vào lần xử lý nào" 6 từ; số tab Công việc khác số "n việc đang làm".

## 6. Tốc độ + compute (`tocDo.run`, seed, main `8e4026cb7` → nhánh)
- `/my-work` không đổi: GVCN 50, GV bộ môn 42, TVV 20, QL 47, QT 40, CX 8 câu.
- Ghi tăng câu CỐ ĐỊNH (không theo số HV): chuyển cả lớp thường sang FT 103 → 108, chuyển lớp FT 312 → 317, ra lệnh 10 HV 91 → 96, Final ra mới 63 → 68, bật Khẩn cấp 29 → 30, tạo việc con 32 → 33, tạo gộp 45 → 48. Hồ sơ HV, lớp: mục 5 `khop-khac-pr-e.md`. Hàm đêm: +1 câu ứng viên nhắc nhở (PR-90).
- 97 / 97 trần đạt ở cả main và nhánh.
