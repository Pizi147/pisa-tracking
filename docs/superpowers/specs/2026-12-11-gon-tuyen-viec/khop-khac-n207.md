# N207 + N208 — khớp / khác (12/12)

> **N219 A2 (14/12): ① "chủ tạm" (tự đổi chủ khi ghi phân công) và migrate `prN207` ĐÃ BỎ — trái N217 (không tự đổi chủ). Các dòng về ① / prN207 / N207-1, 2, 5 dưới đây chỉ là lịch sử. Còn giữ: ① b (Case tái phát), ② và N208.**

Không đổi bố cục: một khung chữ trong panel Case thôi hiện sai. Báo cáo rà luật: `ra-soat-n208.md`.

## Thao tác TRƯỚC → SAU

| Ai · ở đâu | Trước | Sau |
|---|---|---|
| GV cũ (Vũ Hương Liên) · panel Case 605 / 606, kỳ Kết quả PA quá hạn từ trước khi em chuyển | Có việc ở Công việc, panel lại hiện "Chỉ Lưu Nhã Uyên (phụ trách) hoặc Head…" | Panel có nút Ghi kết quả, không còn khung "Chỉ … làm được" — đúng như Công việc + máy chủ |
| Chủ Case (Lưu Nhã Uyên) · cùng panel | Ghi được | Giữ nguyên |
| QL ghi phân công GV kỹ năng cho lớp đã có Case ở GVCN | Case vẫn ở GVCN không dạy kỹ năng | Case sang GV kỹ năng (có lịch sử), việc mở đi theo |
| Case tái phát | Thừa kế chủ cũ nếu còn dạy lớp ở bất kỳ môn nào | Chỉ thừa kế khi chủ cũ dạy đúng kỹ năng |
| Case W1 / W2, lớp chỉ phân công ô Writing chung | Về GVCN | Về GV Writing |

Không mất thao tác nào.

## Dữ liệu: migrate `prN207` (PTA đồng ý 12/12)

Chạy một lần (khoá `demo_config` `pr_n207_chu_tam_case_at`). Mỗi Case một dòng lịch sử đổi chủ (người làm: hệ thống) và một dòng nhật ký nguồn "migrate prN207".
Việc đã xong của chủ cũ giữ tên chủ cũ (`chotTruocDoiNguoi`). Không đụng PA (người thực hiện giữ nguyên). 6 Case đang giữ theo N140 (366, 453, 699, 1103, 1513, 1517) không đụng.

| Case | Lớp | Hạng mục | Chủ trước | Chủ sau |
|---|---|---|---|---|
| 31 | CP FT 138 | Writing Task 2 | Việt Linh Nguyễn | Nguyễn Ngọc Ánh |
| 34 | CP FT 138 | Writing Task 2 | Việt Linh Nguyễn | Nguyễn Ngọc Ánh |
| 36 | CP FT 138 | Writing Task 2 | Việt Linh Nguyễn | Nguyễn Ngọc Ánh |
| 102 | CP FT 139 | Reading | Hoàng Thị Thu Hà | Nguyễn Ngọc Ánh |
| 1795 | CP FT 131 | Reading | Đỗ Vũ Tuấn Phong | Lưu Nhã Uyên |

Việc mở đi theo (thử trên bản chép `mig.sqlite`): "Xác nhận PA" của Case 34 và 36 (Việt Linh → Ánh), của Case 1795 (Phong → Uyên). Kết quả PA vẫn ở người thực hiện PA.
Chạy lần 2, và cả khi mất khoá: 0 dòng lịch sử mới.

### Lệnh đếm trước / sau (sqlite3 trên bản chép)

Trước migrate: 5 dòng; sau: 0 dòng.

```sql
SELECT sc.id, sc.category, sc.owner_user_id AS chu, c.code AS lop
  FROM sos_cases sc
  LEFT JOIN assessment_attempts a ON a.id = sc.attempt_id
  JOIN students s ON s.id = COALESCE(sc.student_id, a.student_id) AND s.status = 'active'
  JOIN enrollments cur ON cur.student_id = s.id AND cur.status = 'active'
  JOIN classes c ON c.id = cur.class_id
 WHERE sc.status != 'done' AND sc.tam = 0 AND cur.class_id = COALESCE(a.class_id, cur.class_id)
   AND sc.category IN ('listening','reading','speaking','writing1','writing2','writing','tong_hop','listening_speaking','reading_writing')
   AND EXISTS (SELECT 1 FROM teacher_assignments t WHERE t.class_id = cur.class_id AND t.status = 'active' AND t.is_core = 1 AND t.user_id = sc.owner_user_id)
   AND NOT EXISTS (SELECT 1 FROM teacher_assignments t WHERE t.class_id = cur.class_id AND t.status = 'active' AND t.user_id = sc.owner_user_id
          AND (t.skill = sc.category OR (sc.category IN ('writing1','writing2') AND t.skill = 'writing')))
   AND NOT EXISTS (SELECT 1 FROM viec_han_lan h WHERE h.loai IN ('cho_chuyen','cho_khep','cho_nhan') AND h.viec_id = sc.id)
   AND EXISTS (SELECT 1 FROM teacher_assignments t WHERE t.class_id = cur.class_id AND t.status = 'active'
          AND (t.skill = sc.category OR (sc.category IN ('writing1','writing2') AND t.skill = 'writing')))
 ORDER BY sc.id;
```

Sau migrate: 5 dòng nhật ký.

```sql
SELECT COUNT(*) FROM audit_logs WHERE action = 'case.owner_assign' AND json_extract(after_json, '$._nguon') = 'migrate prN207';
```

## [XM] để sau (PTA 12/12 — PTA chép vào Việc để sau)

- **[XM] Q1 · Case chưa có chủ của em ĐÃ chuyển lớp:** `ganChuCaseThieu` chọn chủ theo lớp của LƯỢT, còn Case mới (`lopChuCase`, N83) theo lớp ĐANG học. Bản chép 12/12: 0 Case bị. Đề xuất: theo lớp đang học, chốt cùng N140.
- **Chưa rà (đợt sau):** tuyến Vi phạm, Báo PH, Bàn giao, việc TVV / BPXL — `ra-soat-n208.md` mục 4.

## Thêm trong PR (PTA 12/12)

- **Q2 · Đã hoàn thành:** kỳ Kết quả PA do GVBM khác chủ Case giữ tính cho GVBM LÚC HẠN kỳ (`nguoiLucHan` theo `cycle_due`), không phải GVBM hôm nay. Chỉ đổi danh sách đã xong / số Phân tích, không đổi quyền.

## Sửa sau check đầu (13/12)

- **Chủ tạm không chen vào đổi GV:** Case lần lưu này đang chuyển theo đổi GV (PC-GV-A, giữ N140 — lô ghi giữ sau vòng lớp) → chủ tạm bỏ qua (`boQua`). Trước: lưu nhiều lớp đổi chủ thẳng, khác lưu lẻ (PC-LO).
- **Head đã chọn tay giữ nguyên:** Case có nhật ký `case.owner_change` (`doiChuCase`) không phải chủ tạm. Bản chép: 5 Case migrate không Case nào bị chọn tay → danh sách không đổi.
- DB dựng mới ghi sẵn khoá `pr_n207_chu_tam_case_at` (`duLieuNen`, `kiemSauInit`) như các migrate một lần khác.
- `prPhanCongGv` A3: Case thứ hai đổi sang kỹ năng A còn dạy (S) — Case R của GVCN không dạy R ở lớp có GV R nay là chủ tạm (N207).

## Đã kiểm

- `prN207` 7 phép kiểm (N207-1..5, N208, N208 Q2 — Q2 đỏ khi bỏ sửa `viecDaXong`). N207-1, 3, 4 đỏ trên main; N207-5 = migrate (đúng Case, việc mở theo chủ mới, PA không đụng, nhật ký nguồn, chạy lần 2 không đổi gì).
- Bấm thử panel Case trên bản chép: Liên (1440 tối, 375 sáng), Uyên (1440). Ảnh không commit.
