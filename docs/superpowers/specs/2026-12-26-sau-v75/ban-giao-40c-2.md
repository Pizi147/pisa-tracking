# Bàn giao phần 40c-2: Lịch thi theo tháng, khung Nhập KQ, GVCN chọn bước tiếp, Giao việc

Nhánh `phong/dot-40c-2-lich-thi`, nền `07e42042e`. Phiếu `40c-danh-sach-hv.md` Việc 7 đến 11. Khung `thiet-ke/v75` màn 1. Khung → web và bảng thao tác: `khop-khac-40c-2.md`.

## Đã làm
- **Lịch thi (Việc 7):** mỗi tháng thi một bảng, "Chưa có lịch" ở cuối. Bấm ô Nơi thi, Lịch thi, Ghi chú là sửa tại ô, có Hoàn tác. Dòng mở: MT gần nhất, Case đang mở, lịch sử thi.
- **GVCN chọn bước tiếp (Việc 8):** xem mục Quyền.
- **Giao việc (Việc 9):** một ô tích ở cả ba hướng. Không tích thì chỉ lưu. Tích thì thấy việc và người nhận, bấm Lưu phải xác nhận 5 giây. Hoàn tác thì việc vừa giao dừng, tin chưa đọc được gỡ.
- **Form khi chưa có KQ (Việc 10):** chọn được bước tiếp ngay lúc nhập điểm.
- **Khung Nhập KQ (Việc 11):** KQ và Bước tiếp trong một khung, một nút Lưu, một lần Hoàn tác cho cả hai. Bước tiếp lỗi sau khi điểm đã lưu thì báo "Đã lưu KQ, chưa lưu bước tiếp: …", chữ đang gõ còn nguyên, bấm lại chỉ gửi bước tiếp.
- **Hướng dẫn** GV, quản lý, TVV viết lại theo các đổi trên, có bản Anh.

Việc 8, 9, 10 phần máy chủ chung một commit vì cùng sửa `buocTiep.ts`.

## Quyền (N499 ②)
| Vai | Trước | Sau |
|---|---|---|
| GVCN của lớp HV đang học | xem, 403 khi chọn | chọn, đổi, Hoàn tác được |
| GVCN lớp khác, GVCN cũ, GV bộ môn, BPXL, Admin | 403 | 403 |
| GVCN với HV ở Lưu trữ | 403 | 403, trừ khi chính GVCN đó vừa chọn trong 15 phút (để Hoàn tác, chọn lại) |
| GVCN: Gia hạn, Lộ trình mới từ Lưu trữ | 403 | 403 |
| GVCN đọc danh sách lớp chuyển tới của HV mình | 403 | đọc được, vì cần cho ô Lớp |
| TVV của HV, Head, GĐCN, CX, Lead TVV, Quản trị | chọn được | như cũ |

## [XM] cho PTA
1. Quyền GVCN hẹp hơn chữ phiếu: chỉ HV chưa lưu trữ và lộ trình thuộc lớp HV đang học (bảng trên). Chọn lại trong 15 phút không tự gia hạn.
2. Sửa một ô của Lộ trình mới đã lưu có việc: dừng việc cũ rồi giao lại, như trước đợt.
3. Lớp khác mà lời gọi không có `taoViec` vẫn giao như trước. Lộ trình mới Giữ lớp thiếu `taoViec` thì nay không giao.
4. Học tiếp có giao việc: GVCN nhận việc nên không nhận thêm tin "Học tiếp" (N257).
5. HV ở Lưu trữ lúc chọn: không có ô Giao việc.
6. Hoàn tác Tạm dừng nay gỡ tin chưa đọc, như Kết thúc học (N405).
7. Việc "Học tiếp" không thêm dòng "Chuyển sang lớp…" khi HV đổi lớp sau đó.
8. Đổi hướng rồi Hoàn tác về lựa chọn cũ có Giao việc: giao việc mới, không mở lại việc cũ.
9. Lịch thi, BPXL: ẩn MT, điểm KQ, Case theo khung. API vẫn trả các trường này nên đây chưa phải chặn quyền.
10. Lịch thi: bỏ mũi so với MT trước và khối Kỳ thi ở dòng mở. Giữ nút Tất cả / Fast Track / Lớp thường. Khoảng tháng mặc định vẫn hai tháng, khung vẽ bảy tháng.
11. Khung Nhập KQ: chưa có "Bảng điểm + Tệp" vì chưa có chỗ lưu tệp này.
12. Danh sách việc chỉ hiện khi tích ô (phiếu); khung vẽ mờ sẵn khi chưa tích.
13. Giữ ô Ghi chú, Lịch sử, Tuần dạy dù khung không vẽ.
14. "Không thi" trong khung là ô tích rồi Lưu; ở dòng Lịch thi vẫn một lần bấm.
15. Lưu xong khung ở lại với "✓ Đã lưu · Hoàn tác", trước đây tự đóng.
16. Panel Bước tiếp (mở lại lựa chọn cũ) chưa có ô Giao việc ở Học tiếp, Kết thúc. Hộp Tạm dừng / Kết thúc học ở Hồ sơ HV vẫn ghi "Tạo việc · …".
17. **Lỗi có từ nền, chưa sửa:** Kết thúc học rồi Hoàn tác, hạn của một PA đang chạy lùi từ 29/12 sang 21/01. Bản nền chạy cùng HV cũng ra đúng như vậy.
18. `mien-do.json` thêm một dòng cho Lịch thi: chữ trong ô thẳng đầu cột đúng khung, viền ô bấm nhô ra 9 px và máy đo lấy mép viền.

## Câu kiểm (K19)
| Mã | Trả lời | Phép kiểm |
|---|---|---|
| A4 | Hẹn tuần sau: tới tuần giao một lần, chạy lại không giao thêm | `40c2-9b` |
| C3, C4 | Không đụng dòng gộp; việc giao theo từng HV | không đổi |
| D1 | Lịch thi, Công việc, Hồ sơ HV cùng một `useThiThat` | `40c2-11a`, `prN251a` |
| D3 | Lỗi bước tiếp: điểm đã lưu, chữ còn | bấm máy, `thi-loi.png` |
| E1, E5 | Một lần Hoàn tác gỡ bước tiếp rồi trả điểm | `40c2-9c`, `40c2-11b`, bấm máy ba hướng |
| F2, F3 | API gọi bằng từng vai, web ẩn theo `coTheChon` | `40c2-8a`, `8c`, `8d`, `40c2-10` |
| G2 | Lần thi sau không lấy lựa chọn cũ | phép cũ `prPr06SauThi`, `prSvLoTrinh` |
| G3, G4 | Hoàn tác: mọi việc vừa giao dừng, không việc nào còn mở | `40c2-9c`, `9d`, `11b` |
| H1 | Năm ô trạng thái cộng lại bằng mọi HV | `40c2-7a` |
| I1 | Không có migrate | không áp dụng |
| U1, D4 | 1440, 1280, sáng, tối: không tràn, nút Lưu luôn thấy | ảnh `w11-*`, `lich-*` |

## Tốc độ + compute
Đo cùng một bộ mẫu trên bản nền và bản này, chưa đo trên Turso. Số là câu / dòng.

| Đường | Trước | Sau |
|---|---|---|
| `/hoc-vien-lop/lich-thi` GVCN · Head · TVV | 21/708 · 21/934 · 22/527 | như cũ |
| `/my-work` mọi vai | GVCN 51/648 · Head 37/199 · TVV 16/107 | như cũ |
| `/cycles/:id/buoc-tiep` GVCN · Head | 6/9 · 5/6 | như cũ |
| `/buoc-tiep/viec` (mới, chỉ gọi khi tích ô) | – | Học tiếp 10 câu, Kết thúc 11 câu |
| `/hoc-lai/lop-dich` GVCN | 2/1 (403) | 12/102 |
| POST bước tiếp, không giao việc: Học tiếp · Lộ trình mới · Kết thúc · Tạm dừng | 32 · 150 · 68 · 61 | như cũ |
| POST bước tiếp, có giao việc | – | 56 · 162 · 91 · 85 |

Chọn Lộ trình mới hoặc Học tiếp thì khung tải thêm danh sách lớp, một lần mỗi lần mở.

## Phép kiểm
- Mới: `prDot40c2`. Phép cũ sửa theo khung mới, không bỏ phép quyền, dữ liệu hay hoàn tác: `prN224`, `prPr06SauThi`, `prDot36b`, `prN251a`, `thanhPhanChung`, `prN108`, `prUiHvLop`, `prNoiThi`, `prRa2511Sua`, `prHvLopViec`.
- Đạt: các tệp trên cùng `prDot3`, `prLpb1`, `prMyWork`, `prTuyenLe`, `prLuiB`, `prDot13`, `prSvLoTrinh`, `prOv12a`, `prOv15f`, `prSuaLuuTruC`, `prOv11d`, `prMonDangKy`, `prDot17`, `prDot28a`, `pr6cPanelAp`, `prN35`, `prRaLuong`, `prHk2`, `prChonLop`, `prSuaLoi01`, `suaLoiNong`, `prViecNho`, `prEn`, `prHd`, `prDot40c1`; `tocDo.run` 99 phép; chín `kiem-*`; `tsc` web.
- **Còn đỏ hai phép, đều do dòng của nền:** `fixDtlOmt` DTL1 (`hocVienLop.ts`, main đã thêm AS) và `prNenTypoMau` K-CHU-1 (năm lớp chữ của 40c-1, PTA khai ngoại lệ). Sau khi ghép cần chạy lại hai phép này.
- Bản chép CSDL chính (K22): sáu HV, sáu lớp, tài khoản GVCN; ba hướng, có và không Giao việc: 36 lần lưu rồi Hoàn tác đều 200. Dữ liệu về như cũ, trừ nhật ký, tin báo, việc đã dừng và [XM] 17.
- Chưa chạy `npm run check` đầy đủ.

## Để bấm thử cuối
- GVCN: Lịch thi → Nhập KQ, điền điểm, chọn từng hướng, tích Giao việc, Lưu, Hoàn tác. Xem TVV và BPXL có nhận đúng việc rồi việc có dừng không.
- GVCN chỉ nhập điểm: việc Chọn bước tiếp sang TVV.
- GVCN chọn Kết thúc, trong 15 phút Hoàn tác được; hôm sau thì không.
- GV bộ môn, BPXL mở Lịch thi: không có nút Nhập KQ.
- TVV: mở việc Thi thật ở Công việc, tích Không thi, chọn hướng, Lưu.
- Lịch thi: gõ sai ngày, xoá trắng, đổi sang tháng khác (HV sang bảng tháng mới), Hoàn tác từng lần.
- HV KET / PET: nhập điểm Cambridge, không có phần Bước tiếp.
- Hồ sơ HV: chọn bước tiếp ở khung Tổng kết, có ô Giao việc.
