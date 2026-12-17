# PR-51 · Case khi SOS còn tạm (N271) — khớp / khác

Nguồn: `plan.md` N271 + `docs/superpowers/specs/2026-12-18-n271-sos-tam-case-design.md` (bảng a–h) + kế hoạch `2026-12-18-n271-pr51-ke-hoach.md`.
Không mockup (không đổi bố cục — chỉ thêm Case tạm vào khối sẵn có, đổi một dòng chữ). Bấm thử mức ② GỌN: hồ sơ lớp + hồ sơ HV.
Ảnh (KHÔNG commit, K14) ở scratchpad session: `anh-pr51/` (1440 + 1280).

## Sửa

| Mục | Sửa | Kiểm |
|---|---|---|
| a | Hồ sơ lớp thấy Case tạm (`GET /cases?kemTam=1`, phần hồ sơ lớp); dòng Case tạm "Chờ chốt SOS" thay "Case mở {tuần}" | ảnh `1440-lop-gv-cho-chot-sos`, `1280-lop-head-cho-chot-sos` |
| b | Case tạm: chỉ GV kỹ năng của HV ở lớp đang học (+ Head / QT) sửa được; người báo, GV khác kỹ năng, GVCN, GV chấm chéo S không sửa | N271-b · bấm: GV 200 sửa · GVCN chỉ xem + câu "Chỉ … làm được" · chấm chéo không sửa |
| d | Người phụ trách Case tạm theo GV kỹ năng lớp đang học: đổi phân công / tạo Case tạm thì gán lại (có lịch sử, không chuông); migrate một lần `prN271` | N271-d · migrate bản chép: 3 Case |
| e | Head / QT đổi người phụ trách Case tạm (trước: 400); không chuông; đổi lại được; Hoàn tác phân công / chuyển lớp ngay trả lại chủ Case tạm | N271-e · N271-d2 · N271-d3 · ảnh `1440-hv-head-doi-phu-trach` |
| f | Hết SOS khi còn tạm: Case có PA → thành Case thường, PA chạy tiếp, tên bỏ [SOS]; không PA → Thùng rác (Khôi phục được, kèm tệp) — thay luật cũ "đóng Case tạm có tệp" | N271-f1/f2/f3/f3b · OV13a-2 (sửa theo luật mới) |
| g | Lượt mới còn tạm: nhận xét kỹ năng điền vào mô tả Case MT cũ chưa có mô tả; Case đã có mô tả giữ nguyên | N271-g |
| h | Case tạm không Hoàn thành được (máy chủ 400, `canClose` false — nút không hiện) | N271-h · ảnh `1440-hv-head-khong-hoan-thanh`, `1440-panel-case-tam-gv` |

## Thao tác TRƯỚC → SAU

| Thao tác | Trước | Sau |
|---|---|---|
| Mở HV có Case tạm ở hồ sơ lớp | Ô kỹ năng "Không Case", không thấy Case | "Có Case", dòng "Chờ chốt SOS · Chưa có PA", "Xem chi tiết" mở panel Case |
| Head đổi người phụ trách Case tạm | 400 "Case tạm chưa đổi được" | Đổi được, ghi lịch sử, không chuông |
| GV khác kỹ năng / người báo sửa Case tạm | Sửa được | Chỉ xem, câu "Chỉ … làm được việc ở Case này" |
| Hoàn thành Case tạm | Được | Không có nút; máy chủ 400 |
| Hết SOS trước chốt, Case có tệp không PA | Đóng Case (done) | Vào Thùng rác, Khôi phục được |
| Hết SOS trước chốt, Case có PA | Giữ Case tạm + PA | Thành Case thường, PA chạy tiếp |
| Giữ nguyên | Mọi thao tác Case thường, + Thêm PA, Xoá Case, Bình luận, Bằng chứng, Nhật ký, chuông Case sau chốt | Giữ |

## Hiển thị 1280 (PTA soi ảnh 18/12, K9)
| Chỗ | TRƯỚC | SAU |
|---|---|---|
| Tên Case tạm trong khối kỹ năng hồ sơ lớp | "MT4 · Speaking dưới kỳ vọng" xuống hai dòng (cột Case · PA 184 px) | Một dòng: ba cột Điểm · Case · PA · Kết quả PA = 1.4 / 1.2 / 0.8 (trước 1.4 / 1 / 1); Điểm giữ bề ngang |
| Chip cột Ngày thi bảng hồ sơ lớp | "Dự kiến 02/2027" tràn 30 px, bị cắt | Đủ chip, cách mép ô ≥ 13 px: Ngày thi 128 (trước 88), Kết quả 150 (trước 190, chip dài nhất 131 px vẫn vừa) |

## Còn để ý (không sửa trong PR này)
- Lớp chỉ có một GV Speaking thì hộp đổi người phụ trách chỉ có người đang phụ trách (luật ứng viên N154 sẵn có).
