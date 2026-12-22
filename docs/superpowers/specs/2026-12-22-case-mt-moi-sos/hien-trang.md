# MT mới còn SOS khi Case đang có PA chạy: hiện trạng (N331)

Trạng thái: ĐANG RÀ, chưa có thiết kế duyệt. Đọc code `f0afb15b1`, đếm trên bản chép `mig.sqlite` (chỉ đọc). Chưa bấm thử.

## Luật chủ SP muốn (N331)
Mỗi lần MT mới có SOS mà Case đang có PA chạy, PA từ đâu cũng vậy (PA của MT cũ, PA GV tự thêm, Case tự tạo), GV chọn một trong ba: chạy song song thêm PA quy chế · thay thế · giữ PA đang chạy.

## Web đang làm
| PA đang chạy lúc MT mới có SOS | Web làm gì | Chỗ trong code |
|---|---|---|
| PA GV thêm, khác loại quy chế | Việc "Chọn PA", chỉ có 2 lựa chọn: Theo PA quy chế (chạy cùng) · Giữ PA của tôi (Head duyệt 3 ngày) | `CaseSosControls.tsx` `XacNhanPaPanel` · `sosAuto.ts` `giuPaGv` |
| PA GV thêm, cùng loại quy chế | Máy tự gắn dấu quy chế, không hỏi | `sosAuto.ts` `paQuyCheTheoGv` |
| PA quy chế của MT cũ "đến MTn" / "1 tháng" | PA cũ sang Kết quả cuối, thêm PA mới, chỉ hỏi "Xác nhận PA" | `sosAuto.ts` `paHetMocTruotLai` |
| PA quy chế của MT cũ "đến lúc thi", cùng loại | Không làm gì, GV không biết phải xem lại | `sosAuto.ts` `createPresetPlan` (PA-TRUNG) |
| Đủ 3 PA | Chặn, bắt hoàn thành hoặc xoá một PA trước | `sosState.ts` `TOI_DA_PA_CHAY` |

Không chỗ nào có "Thay thế". "Đổi PA" (đề xuất Head, `doiPa.ts`) là đường khác.

## Số đếm (bản chép, lần trượt lại từ 11/11, theo ngày ghi mốc)
- 197 lần Case đang có PA chạy: 104 lần không có PA mới để GV chọn (81 lần là PA quy chế "đến lúc thi"), 93 lần có PA quy chế mới, trong đó 9 lần PA đang chạy chỉ là của GV.
- 8 cặp Case cùng HV + kỹ năng đang mở cùng lúc; MT mới chỉ nối vào một Case.
- 9 Case trượt lại mà không còn PA nào.

## Gộp việc ở tuyến Case (N332): chỗ đang trái
Luật: cùng loại việc + cùng kỹ năng + cùng lớp. Rà bằng đọc code, chưa bấm thử.

| Chỗ | Đang gộp theo | Trái ở |
|---|---|---|
| Dòng nhóm "n HV" ở Công việc, Nhắc việc, hồ sơ lớp, và panel nhóm mở ra | mục + lớp + người giữ (Kết quả PA thêm hạn): `gopViec.ts` `khoaGopCua` | kỹ năng; loại việc (Thêm PA lẫn Xác nhận PA, Kết quả PA lẫn Mini Test, Mô tả Case lẫn Xác nhận Case) |
| Nút "Xác nhận cả · n HV" (`CaseLo.tsx`, `XacNhanPaLo.tsx`, `sosAuto.ts` `xacNhanPaNhieu`) | mọi PA chờ trong nhóm; một nội dung chép cho tất cả | kỹ năng, loại PA; máy chủ không kiểm |
| Khối "PA đang chạy" (`PaDangChay.tsx` `gomTheoLop`) | lớp + hạn, khoá riêng | kỹ năng |
| Ô "Dùng chung cho {kỹ năng}" ở Mô tả Case (`CasePanel.tsx`, `cases.ts` `dungChung`; góp ý GV 03/12) | cùng HV, khác kỹ năng, tick sẵn | kỹ năng |
| Head duyệt / từ chối nhiều thẻ "Đề xuất PA" (`yeuCau.ts`) | cùng loại thẻ | lớp, kỹ năng |

Đếm trên bản chép: Xác nhận PA đang chờ có 24 nhóm từ 2 HV, 11 nhóm trộn kỹ năng. Kết quả PA có 136 nhóm từ 2 HV, 52 nhóm trộn kỹ năng; tách theo kỹ năng thì 249 dòng thành 316 dòng (cộng mọi GV).

Lỗi phụ: nút trong form xác nhận chung ghi "{n} HV" nhưng đếm số PA (`XacNhanPaLo.tsx:142`).
Để ý khi sửa: PA Bổ trợ chung nhiều môn mang nhiều kỹ năng trong một việc; số trên badge, chuông, Tổng quan đếm theo dòng nên sẽ đổi.

## SOS đổi mức: số đếm (bản chép, 22/12)
- 413 lần trượt lại có đủ mức cũ và mới: mức tăng 161, giảm 17, giữ nguyên 235.
- PA quy chế cũ → mới: Tutor đến lúc thi giữ nguyên 145 · Tự học → Tutor 123 · Tutor đến MT này → Tutor mốc mới 124 · Tự học → Tự học 15 · Tutor → Tự học 6.
- Đổi mức trong cùng MT từ 11/11, sau khi PA đã xác nhận: 48 lần, trong đó 11 lần PA quy chế đổi loại (10 nặng lên, 1 nhẹ đi). PA đã xác nhận không đổi, không ai được báo (`resyncUnconfirmedPresets`).
- Việc Phối hợp SOS chưa làm của MT cũ khi MT sau đã có điểm: 27 việc. MT sau vẫn SOS: 5 HV; MT sau không SOS: 10 HV, 18 việc. Việc chính cũ tự khép chỉ khi MT mới có SOS (`khepLuotCu`), việc con giữ nguyên (N86).
