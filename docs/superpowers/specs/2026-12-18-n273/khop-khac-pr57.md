# PR-57 · N273 c2, c4, c9, c19 — khớp / khác

Nguồn: `plan.md` N273 (chủ SP 18/12) mục c2, c4, c9, c19 · kế hoạch `ke-hoach.md` mục PR-57, Q9. Không mockup (không đổi bố cục: tuyến bỏ bước ○, ô Phụ trách việc chính dùng hộp đổi người sẵn có, K10). Bấm thử mức ② GỌN (GV, GVCN, TVV, Head; ảnh 1440).
Ảnh (KHÔNG commit, K14) ở scratchpad session: `pr57-1-tuyen-cung-luc-gvcn.jpg`, `pr57-2-head-doi-phu-trach.jpg`, `pr57-3-tu-xong-nhat-ky.jpg`, `pr57-4-tvv-chi-xem.jpg`.

## Sửa

| Mục | Sửa | Phép kiểm |
|---|---|---|
| c4 | Meeting CX / GĐCN: dòng Meeting tạo (GVCN xác nhận / máy sinh) → sinh CÙNG LÚC "Xếp lịch họp" (BPXL) và "Kết quả meeting" (CX / GĐCN); Đưa lại giữ phần Meeting (`moPhanMeeting`) | prN273e "c4: Meeting … cùng lúc", prGiaoViec GV1-6 |
| c4 | Việc TVV "Trao đổi với PH" sinh khi dòng phối hợp tạo, không chờ GVCN xác nhận / kết quả họp (`dongBoViecTvv`) | prN273e "c4: tuyến SOS không còn bước ○", prTuyen0 TUYEN0-6 |
| c4 (thay N206 Q7) | Kết quả Progress sinh ngay, gỡ cổng chờ Báo cáo PH của HV (`bcProgressDuLo`, `sinhViecTvvChoBc`, lượt đêm `doiChieuSo`, bỏ đợt Progress) | prN219A5 (viết lại), catBaoPh0 |
| c4 | Tuyến SOS: bỏ mọi bước ○ "chờ GVCN xác nhận / sau kết quả họp / chờ xếp lịch họp / sau Báo cáo PH" — các việc con hiện "Cùng lúc · n bước" | prN273e, prTuyen0 |
| c4 (Q9) | Migrate `prN273Tuyen`: sinh bù việc con còn thiếu của lượt đang mở (một lần, chạy lại không đổi; DB mới có khoá) | bản chép mig.sqlite: "+19 việc TVV, +22 Kết quả meeting, 5 việc chính tự xong", lần 2 không đổi |
| c2 | MỘT bộ đếm: view `v_sos_cha_dem` (CON_MO / CON_TONG) dùng cho tuyến, việc chính, Công việc | prN273e "c2: MỘT bộ đếm" |
| c2 | Hết việc con → việc chính tự xong CÓ dòng dữ liệu (`viec_sos_cha.xong_luc`, `ly_do` 'tu_xong') + lịch sử "Tự xong theo việc con"; một việc con mở lại → việc chính mở lại ("tu_mo_lai_con"); Hoàn thành tay không bị đè | prN273e "c2: …" (2 ca), prN91 |
| c9 | Lượt SOS mới mở → việc chính các lượt Mock trước còn mở tự khép "Thay bởi MTn" (lịch sử 'thay'); việc con lượt cũ giữ nguyên; Mở lại được | prN273e "c9: …" |
| c19 | Head / Quản trị chi nhánh đổi người phụ trách việc chính tại ô Phụ trách (cột `viec_sos_cha.phu_trach_id`; chọn đúng người theo luật = về mặc định); Hoàn tác + lịch sử 'phu_trach' + một tin cho người nhận; GV / TVV chỉ xem; so-và-đổi chống ghi đè | prN273e "c19: …", bấm thử Head |
| c19 | Xoá tài khoản gỡ `viec_sos_cha.phu_trach_id` | xoaDuLieu |

## Thao tác TRƯỚC → SAU

| Thao tác | Trước | Sau |
|---|---|---|
| GVCN xác nhận Meeting CX | Chỉ sinh "Xếp lịch họp"; "Kết quả meeting" ○ chờ xếp lịch | Sinh cả hai cùng lúc |
| Dòng phối hợp có bước TVV mới tạo | TVV ○ "chờ GVCN xác nhận" / "sau kết quả họp" | Việc TVV mở ngay |
| Kết quả Progress (lớp có Báo cáo PH) | TVV ○ "sau Báo cáo PH của HV" | Việc TVV mở ngay |
| Làm xong việc con cuối | Việc chính "xong" chỉ khi đọc (không dòng dữ liệu, không lịch sử) | Tự xong, Nhật ký "Tự xong theo việc con", Mở lại được |
| Mở lại một việc con khi việc chính đã tự xong | Việc chính đọc lại thành đang làm | Việc chính mở lại, có dòng lịch sử |
| HV lên SOS lượt mới | Việc chính lượt cũ còn mở song song | Lượt cũ khép "Thay bởi MT…", Mở lại được |
| Head bấm ô Phụ trách việc chính SOS | Không đổi được (tính theo luật) | Hộp đổi người ngay dưới ô · "Đã giao cho … · Hoàn tác" · "Về mặc định" |
| GV / TVV xem ô Phụ trách việc chính | Chữ tên | Giữ (chỉ xem) |
| Giữ nguyên | Hoàn thành / Mở lại việc chính tay (PR-56), đổi người việc con, Đưa lại, Bỏ dòng phối hợp, Xếp lịch họp, Báo PH, vi phạm, Tình hình học tập | Giữ |

## Ghi chú

- Badge đổi có chủ ý (việc TVV / Kết quả meeting nay có sẵn): Head 2 16→18 · TVV 27 12→16 · TVV 28 11→17 (prCvM1).
- `/my-work` bản chép: thêm ≤ 1 câu (người phụ trách việc chính đọc cùng lô), dòng gần như không đổi — bảng ở mô tả PR.

## Chưa làm / [XM]

Xem mô tả PR-57.
