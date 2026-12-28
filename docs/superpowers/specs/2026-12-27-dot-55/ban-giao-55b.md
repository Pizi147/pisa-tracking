# Bàn giao Đợt 55b (nhánh `phong/dot-55b-so-nghia-vu`)

## Trạng thái
Xong Việc 5. MT bị xoá ở đường nào thì dòng của nó ở sổ nghĩa vụ đi theo; khôi phục HV thì dòng về lại. Có migrate. Không đổi màn, không đổi quyền, không đổi luật đếm. Rà mã: không có lỗi quan trọng. Rà gọn mã: không cắt gì, không thêm chú thích `ponytail:`. `npm run check` đầy đủ: EXIT 0, CHECK ĐẠT, 10.527 phép trên `42f6e7b1e`.

## Nguyên nhân
Sổ trỏ MT bằng khoá chữ `bai:<số MT>:<kỹ năng>`, không có khoá ngoại, nên xoá MT không kéo dòng theo. SQLite cấp lại số vừa xoá, HV mới nhận nhầm hạn gốc của HV cũ.

**Khác kế hoạch:** trên bản chép 25/12, cả 315 dòng (32 HV) đều do **Xoá HV**, không phải Hoàn tác Lộ trình mới. Đường Hoàn tác Lộ trình mới cũng hở, nhưng chưa để lại dòng nào.

## Các đường xoá MT
| Đường | Trước | Nay |
|---|---|---|
| Xoá HV | để sót dòng (đã thấy phép kiểm đỏ) | sạch |
| Hoàn tác Lộ trình mới, Học lại | để sót dòng (đã thấy đỏ) | sạch |
| Hoàn tác Thêm HV | gọi Xoá HV nên cùng gốc; chưa thấy đỏ riêng | sạch |
| Hoàn tác đổi lộ trình | chưa dựng được ca đỏ trước khi sửa | sạch |
| Hoàn tác xếp lịch Test, chuyển lớp ngay; đóng chi nhánh | sạch sẵn | sạch |
| Hoàn tác chương trình | tự xoá bằng câu riêng | bỏ câu riêng, dùng chỗ chung |
| Xoá lớp | chỉ xoá được lớp trống, không có MT | như cũ |

## Cách sửa
- Trigger `trg_attempt_xoa_so` trên `assessment_attempts` (`schema.sql` và migrate): một chỗ cho mọi đường.
- Xoá HV chụp riêng các dòng đã dời hạn, vì hạn gốc không tính lại được. Khôi phục đổi khoá theo số MT mới rồi tính lại các dòng còn lại.
- `prThungRac.tests.ts`: so sổ nghĩa vụ bỏ cột số dòng và giờ cập nhật; TR-8 nạp sổ của HV trước khi chụp, vì bộ mẫu nạp thiếu.
- `tocDo.run.ts`: khai `nghia_vu` vào danh sách bảng trigger được ghi, sau khi rà không giá trị nhớ nào trong request ghi đọc bảng này.

## Số đo trên bản chép 25/12
Sổ 26.121 → 25.806 dòng. Dọn 315 dòng của 32 HV. Dòng của MT còn sống bị mất: **0**. Dòng để nguyên vì không chắc: **0**. Số việc không đổi.

| Tổng mọi GV | Đúng hạn | Trễ | Chưa làm | S chéo chung |
|---|---|---|---|---|
| W4 OCT tới 25/12, trước | 3.629 | 1.490 | 182 | 1.737 |
| W4 OCT tới 25/12, sau | 3.625 | 1.490 | 182 | 1.737 |
| Mọi kỳ, trước | 4.261 | 1.490 | 207 | 2.002 |
| Mọi kỳ, sau | 4.257 | 1.490 | 207 | 2.002 |

Đổi 3 / 50 GV, chỉ ở cột Đúng hạn: GV A 117 → 116, GV B 147 → 145, GV C 48 → 47.

315 dòng gồm 142 dòng chưa xong đang tính (hạn 30/12/26 tới 17/03/27, để lại thì sẽ thành "Chưa làm"), 4 dòng đã xong đang tính, 169 dòng không tính.

Xoá rồi khôi phục 5 HV nhiều dòng nhất: sổ về đúng như trước, khác 0.

| Số câu SQL | Trước | Sau |
|---|---|---|
| Xoá HV | 99 đến 102 | 100 đến 103 |
| Khôi phục HV | 154 · 244 · 271 · 360 · 619 | 169 · 270 · 294 · 439 · 663 |

## Khi deploy
- **Migrate làm gì:** thêm trigger; chép dòng thừa sang bảng `nghia_vu_luu` rồi xoá khỏi sổ. Bảng này chỉ được tạo khi có dòng phải dọn. Trên bản chép mất 18 ms. Chạy lần hai không áp gì.
- **Chỉ dọn dòng chắc thừa:** MT không còn, hoặc số MT nay của HV khác và dòng ghi lần cuối trước khi MT đó được tạo. Lệch HV mà không chắc thì để nguyên, dòng nhật ký migrate ghi số lượng.
- **Trước:** sao lưu như mọi lần. **Sau:** xem dòng "Đợt 55b" trong nhật ký migrate. Số dòng có thể khác 315 vì dữ liệu đã chạy tiếp từ 25/12.
- **Lùi dữ liệu** (dòng mới đã chiếm khoá thì giữ dòng mới):

```sql
INSERT OR IGNORE INTO nghia_vu (loai, kieu, khoa, chi_nhanh, lop, hoc_vien, nguoi, s_cheo, han_goc, han, tuan, pc_nhap_sau, xong_luc, nguoi_lam, khong_tinh, cap_nhat)
SELECT loai, kieu, khoa, chi_nhanh, lop, hoc_vien, nguoi, s_cheo, han_goc, han, tuan, pc_nhap_sau, xong_luc, nguoi_lam, khong_tinh, cap_nhat FROM nghia_vu_luu;
```

- **Lùi trigger:** `DROP TRIGGER trg_attempt_xoa_so;`. Chạy migrate của bản này lần nữa thì trigger và phần dọn áp lại.

## [XM]
1. HV xoá **trước** bản này rồi khôi phục thì mất hạn gốc ở ô từng dời hạn. Chỉ là chữ hiện, không đổi đúng hạn / trễ. Đề xuất: chấp nhận, mục Đã xoá chỉ sống 30 ngày.
2. Dòng cũ đã bị ghi đè sau khi số MT được cấp lại thì không nhận ra được hạn gốc nhầm. Bản chép không có dòng nào lệch HV. Đề xuất: để.
3. Nguồn thật là Xoá HV, khác N522 ① và kế hoạch. Đề xuất: PTA sửa chữ ở `plan.md`.

## Để bấm thử cuối
- Admin / Head: Xoá HV có MT đã xếp lịch, rồi Khôi phục ở Đã xoá: Phân tích GV của GV phụ trách về đúng số cũ.
- Head: Học lại sang lớp khác, rồi Hoàn tác: Phân tích GV không thêm bài "Chưa làm" nào.
