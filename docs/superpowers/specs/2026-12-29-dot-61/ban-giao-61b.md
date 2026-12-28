# Bàn giao Đợt 61, lô 4 và 5 (ý 30 đến 45)

Nhánh `claude/dot-61b-loi-bam-thu`, mỗi ý một commit. Không migrate, không đổi luật, quyền, người nhận tin. Phép kiểm: `server/src/tests/prDot61b.tests.ts`.

| Ý | Nguyên nhân | Sửa ở đâu | Đã kiểm |
|---|---|---|---|
| 30 | Hoàn tác đổi TVV đi như một lần đổi mới nên gửi thêm tin | `students.ts` `laHoanTvv` (cùng người, 15 phút, dòng nhật ký gần nhất) | D61b-30 |
| 31 | Hoàn tác Quay lại học không đi đường thu tin của Hoàn tác Kết thúc học | `tuyenLe.ts` `dungTuyenLe`, `students.ts` | D61b-31 |
| 32 | Tin gửi trước khi HV sang lớp mới; hộp Quay lại học luôn ghi "Lớp cũ" | `tuyenLe.ts`, `students.ts` (`vaoLop`); `QuayLaiHoc.tsx` | D61b-32, ảnh |
| 33 | Liên kết chỉ lấy số nguyên nên MT4.1 thành MT4 | `DauTrangLop.tsx`: MT thêm mở trang Test | ảnh |
| 34 | Không phải lỗi hiển thị, xem [XM] 1 | không sửa | |
| 35 | Hồ sơ không trả tuần hẹn | `profile.ts` `henQuayLai`, `StudentDetailPage.tsx` | D61b-35, ảnh |
| 36 | Nút Bỏ chỉ xét quyền xếp lịch, máy chủ còn xét quyền sửa điểm | `profile.ts` `khoaBo`, `HopMtThem.tsx` | D61b-36, ảnh |
| 37 | Hai dải cùng nói Tạm dừng, hai nút Quay lại học | `StudentDetailPage.tsx`: một dải, một nút | ảnh. Số tuần: [XM] 2 |
| 38 | Bảng nháp `lo_trinh_nhap` không được Hoàn tác coi là của chính thao tác | `hoanTacChuyenNgay.ts`, `duyet/yeuCau.ts`, `ghiDao.ts`; trần câu của đường Hoàn tác 42 → 43 | D61b-38 và chốt / Hoàn tác trên bản chép: 8 cặp HV, mọi bảng về như cũ (trừ nhật ký) |
| 39 | Hoàn tác không gỡ tin lẻ của `viec_bao_ph` | `lienPhongBan.ts` `dongBoBaoPh` | D61b-39 |
| 40 | Hoàn tác KQ thi báo "bỏ chọn" cho việc chưa từng giao | `thiThat.ts`, `cotSauThi.ts`, `tamDung.ts` | D61b-40 |
| 41 | Hoàn tác Học tiếp không thu tin GVCN | `buocTiep.ts` `goTinHocTiep` | D61b-41 |
| 42 | Hai ô cấm xuống dòng, chữ Anh dài hơn | `index.css`, `CuoiKhoaLop.tsx` | ảnh 1440, 1280 |
| 43 | Đệm phải ô Tuần quá rộng; cột Target 62 px | `index.css`, `GocLichThi.tsx` (90 px) | ảnh 1440, 1280 |
| 44 | Tab chỉ hiện khi đang mở; "Bước tiếp…" rơi vào nhập điểm khi KQ đã vào lịch sử | `ClassOverviewPage.tsx`, `TabHocVienLop.tsx`; `KhungThiThat.tsx`, `StudentDetailPage.tsx` | bấm thật, ảnh |
| 45 | Bảng không biết ô tuần đang gõ sai; ô chỉ nhận ngày đọc 02/2027 thành ngày sai | `ONgay.tsx` `baoLoi`, `CuoiKhoaLop.tsx`, `oNgay.ts` | D61b-45, ảnh |

## [XM]
1. **Ý 34.** Dòng "Nghỉ n tuần, xem có cần MT thêm" theo thiết kế nằm trong mô tả VIỆC Quay lại học; Học tiếp không giao việc nên không ai thấy. Muốn hiện thì phải chọn chỗ mới (khuyên: một dòng trong hộp Quay lại học, cho người xếp được MT). Cần chủ SP quyết.
2. **Ý 37, số tuần.** Tạm dừng xong thẻ lộ trình lùi một tuần (26 thành 25): luật D17, tuần dừng không tính là tuần học. Giữ nguyên.
3. **Ý 32.** Bấm tin "Quay lại học" vẫn mở lớp cũ, vì người nhận là người của lớp cũ.
4. **Ý 45.** Ô Lịch thi của HV đã thi chỉ nhận ngày (N121): gõ 02/2027 nay báo "Gõ dạng dd/mm/yy", không nhận tháng.
5. **Ý 44.** Lớp 0 HV: Tổng hợp là màn trống, không có thanh tab, nên vẫn phải vào ⋯ › Cuối khoá…
6. **Sẵn có, chưa sửa.** Hoàn tác Quay lại học đưa Case về Thùng rác thì người phụ trách Case nhận lại tin "Case … vào Thùng rác".

## Khi gộp
Xung đột duy nhất với `claude/dot-61-loi-bam-thu` và `claude/dot-61c-loi-bam-thu` là `server/src/tests/run.ts` (mỗi nhánh thêm một dòng đăng ký): giữ cả hai.

## Để bấm thử cuối
- Head: chốt Lên FT ngay hôm nay có nháp, Hoàn tác, xem HV về lớp cũ, Case và PA như trước.
- TVV: chuông sau Hoàn tác chốt chuyển lớp, sau Hoàn tác KQ thi + Kết thúc.
- GVCN lớp cũ: tin Quay lại học khi HV vào lớp theo quyết định.
