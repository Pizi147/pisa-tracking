# Bàn giao phần 39b-1: Case, PA (PR 1 = Việc 1, 2, 3, 9)

Nhánh `claude/dot-39b-1-case-pa`. Đặc tả: `39b-case-pa.md`; luật: `plan.md` N479, N494, N506. Không đổi quyền, không migrate, không thêm cột.
Không làm Việc 4 đến 8 và 10.

## Đã làm
| Việc | Trên web | Máy chủ |
|---|---|---|
| 1. Nhãn mẫu | Ô trống có sẵn nhãn, sau nhãn là ví dụ mờ theo kỹ năng của Case. Mô tả Case: Phần cần cải thiện, Nguyên nhân, Ví dụ. Nội dung PA: Tập trung, Lưu ý. | Chỉ có nhãn thì coi như chưa viết: không lưu, không đủ 8 ký tự. Nhãn chưa viết gì bị bỏ khi lưu. Hàm chung: `shared/domain/mauNhan.ts`. |
| 2. Tên phương án | PA "Khác" có ô Tên phương án, 3 đến 40 ký tự, có đếm. Tên hiện ở đầu thẻ, lịch sử, Công việc, bảng hồ sơ lớp, hộp xoá, bàn giao. Sửa tên ngay tại thẻ. | Tên vẫn nằm đầu cột `description` ("{tên} — {mô tả}"). Sửa mô tả không làm mất tên. |
| 3. Bài đã làm | Ghi kết quả PA có dòng "Bài, dạng bài" + "Kết quả", tối đa 20 dòng. Có gợi ý bài đã gõ. Lưu nháp, sửa, Hoàn tác đều giữ. Hiện trong Lịch sử của Case. | Lưu trong cột `case_followups.metrics` sẵn có, cạnh điểm tự chấm. Đường mới `GET /cases/:id/goi-y-bai`. |
| 9. Nhận xét MT | Điểm dưới kỳ vọng, ô còn trống: bấm vào thì hiện nhãn của Mô tả Case; rời ô chưa viết gì thì về trống, không gửi. Có ở trang Mock Test và hộp Sửa điểm. | Nhận xét thành Mô tả Case MT như cũ, không mang nhãn trống. |

## Thao tác TRƯỚC → SAU
Không bỏ thao tác nào. Mô tả, Nội dung PA, Nhận xét: vẫn gõ và lưu như cũ. "Ghi rõ" của PA "Khác" đổi tên thành "Tên phương án" và sửa riêng được. Thêm: dòng bài.

## [XM] cho PTA
1. Ghi kết quả PA: ô Nhận xét **chưa** có nhãn "Tiến bộ / Vấn đề tồn đọng" (Việc 8, PR 2). Máy chủ đã hiểu sẵn hai nhãn này.
2. Khung vẽ Nội dung PA lúc thêm PA là ô soạn có B / I / U. Web giữ ô chữ thường như cũ; sửa tại thẻ PA thì có B / I / U.
3. Nhập bù Case (một dòng PA): vẫn là ô một dòng với gợi ý mờ cũ, không chèn nhãn.
4. Nhận xét MT chỉ chèn nhãn khi có điểm và dưới kỳ vọng, kể cả ô của GV phụ trách S. Ô đạt kỳ vọng như cũ. Ô này chỉ có nhãn, không có ví dụ mờ.
5. Mô tả Case cũ không có nhãn: giữ nguyên, không tự chèn nhãn.
6. Xoá hết chữ trong ô có nhãn lúc thêm (Case, PA) thì nhãn hiện lại.
7. PA "Khác" cũ có dấu " — " trong mô tả: phần trước dấu được coi là tên, kể cả khi dài hơn 40 ký tự. Muốn đổi thì sửa tại thẻ.
8. Gợi ý bài lấy từ chữ của chính người xem, hoặc chữ có ở từ hai Case cùng kỹ năng. Mục đích: ghi chú riêng của một GV về một HV không lộ sang người khác.
9. Dòng bài chưa hiện ở Hành trình HV và Báo cáo.
10. `web/src/modules/congViec/PaDangChay.tsx` tách tên từ `tenPa` do `mywork.ts` trả. Việc 10 đổi `mywork.ts` thì sửa kèm. Thẻ yêu cầu đổi PA và nút "Giữ nguyên" còn chữ cũ (Việc 8, 10).

## Tốc độ
Dữ liệu mẫu, GV mở Case 4, main → nhánh, câu SQL · dòng đọc:
`GET /my-work` 77 · 920 → 77 · 920; `GET /cases/4` 43 · 52 → 43 · 52; `PUT /interventions/:id/nhap` 7 · 10 → 7 · 10; `POST /interventions/:id/result` 55 · 65 → 55 · 65; `POST /followups/:id/sua` 51 · 56 → 51 · 56; `POST /followups/:id/hoan-tac` 59 · 58 → 59 · 58.
Đường mới `GET /cases/:id/goi-y-bai`: 6 câu · 14 dòng, đọc nhiều nhất 300 lần ghi, chỉ gọi khi bấm vào ô Bài lần đầu; có trần ở `tocDoDuong.ts`.

## Phép kiểm
Mới: `prDot39b.tests.ts`, đỏ trước rồi xanh. Sửa mong đợi theo luật mới: `prSos` SOS (10) và `prS3f` S3F (9) (form PA dùng nhãn mẫu thay gợi ý mờ), `prPilotViec` 6b-3 và `prPa` (mô tả PA không kèm tên).

## Đã xem trên app
Dữ liệu mẫu, vai GV và Head, 1440 và 1280, tối và sáng. Đã bấm lưu thật: Mô tả Case, thêm PA "Khác", sửa tên, lưu nháp và chốt kết quả có dòng bài, sửa rồi Hoàn tác, nhận xét MT. Đã đặt cạnh khung v75 màn 4 (Mô tả Case, Kết quả từng kỳ).
Ảnh nằm ở máy cloud của phiên, không commit. Repo không có skill `thiet-ke` và `kiem.mjs`, nên phần đó **KHÔNG KIỂM ĐƯỢC**; chưa chạy impeccable, unslop.

## Check
`npm run check` đầy đủ trên `54cc8fd` (đã gộp main 53094ac): EXIT 0, `CHECK ĐẠT` (585 s), `TẤT CẢ 9763 KIỂM TRA ĐỀU ĐẠT`, 670 tệp trên 670, `TỐC ĐỘ: 97 KIỂM TRA ĐỀU ĐẠT`, mọi bước `kiem-*` và `tsc web` đạt. Bước `sqld` bỏ qua vì máy cloud không có `sqld`: các ca Hrana chưa chạy.

## Để bấm thử cuối
- GV: mở Case chưa có mô tả, bấm vào ô rồi đóng: không được lưu gì. Gõ sau hai nhãn, bỏ trống nhãn thứ ba: lưu xong chỉ còn hai nhãn.
- GV: thêm PA "Khác" với tên 2, 3, 40 ký tự; sửa tên ở thẻ; sửa mô tả rồi xem tên còn không. Head duyệt PA đó và đọc tên ở Công việc.
- GV: ghi kết quả có hai dòng bài, đóng giữa chừng, mở lại; chốt; sửa một dòng; Hoàn tác.
- GV: PA Tutor có số buổi: dòng bài đứng cùng bảng buổi có rối không (1280).
- GV: Mock Test, ô dưới kỳ vọng: bấm vào rồi rời ra; gõ nhận xét, xem Mô tả của Case MT.
- Head, TVV: mở Case có dòng bài trong Lịch sử, chỉ xem.
- Tiếng Anh: nhãn đã lưu giữ tiếng Việt, ví dụ mờ sang tiếng Anh.
