# Bàn giao Đợt 76c · quá hạn, hạn, số liệu (mục 8 đến 13)

Nhánh `claude/dot-76c-qua-han-a6aad9`, nền `03537e5c2`, mỗi mục một commit, thêm năm commit sửa theo rà của PTA. Không migrate, chưa push, chưa mở PR.
## Đã làm
- **Mục 8 (N583).** Việc chính SOS trễ theo hạn của chính nó. Việc con là việc riêng, tính cho người giữ nó. Dòng SOS vẫn một dòng (N139). "Chọn bước SOS" vẫn đếm một. Dòng SOS đứng ở "Quá hạn" khi việc con của mình trễ. Nhắc việc ghi từng việc. Bảng Người quá hạn nay có bước SOS, xếp lịch và kết quả meeting của mọi người giữ, kể cả GĐCN và BPXL. Hết việc con của mình thì việc chính vẫn rời danh sách (N206 Q3).
- **Mục 9.** Hạn Nhận Case là Chủ nhật, tối thiểu 4 ngày, mọi mức SOS. Lời mời đang mở giữ hạn đã ghi. `hanNhanCase` không đổi.
- **Mục 10.** Quản trị kiêm CX thấy đủ việc học thuật ở "Tất cả". Admin kiêm CX như cũ.
- **Mục 11.** Dòng HV ở Xét kỳ vọng ghi "W đang có Case". Kỹ năng đã có Case Kỳ vọng thì không ghi.
- **Mục 12.** Bài chỉ ghi điểm không vào mẫu số phần trăm trượt. Excel chỉ xuất số đếm, không có cột phần trăm nên không đổi.
- **Mục 13.** `goiYLo` không cắt theo ngày thi. Phần TẠO MT đã chặn từ Đợt 71a, phần XẾP MT chưa có tuần thì chưa. Nay chặn từ tuần có ngày thi trở đi, báo "vướng ngày thi", hàng MT ghi "Vướng ngày thi". Ngày thi cụ thể (thật hoặc dự kiến) mới chặn, tháng thi thì không. MT xếp tay giữ nguyên.
- **Rà PTA 1.** "Tất cả", "Của GV", lọc Quá hạn, chip của lớp đếm cùng tập với Tổng quan (`locNhieuNguoi`). Ở "Của GV", việc chính còn xa mà việc con trễ thì việc con đứng riêng một dòng. Bước SOS, meeting của Head, GĐCN nay có ở "Của GV", cả ở Đã xong.
- **Rà PTA 2.** MT có sẵn chưa có tuần mà vướng ngày thi: Head có việc "Xếp lịch MTn", lý do "không còn tuần trước ngày thi". Tính lúc đọc bằng đúng phép tính của Áp lịch, không sửa `cycles.ts`, `doiLoTrinh.ts`.
- **Rà PTA 3, 4, 5.** Lớp cần chú ý tính cả việc chính. "Đến hết tuần" giữ dòng có việc con trễ. Hướng dẫn Nhận Case ghi hạn mới, có tiếng Anh.
## Tệp đã sửa
- Mục 8: `worklist/mywork.ts`, `shared/domain/{tongQuan,congViec,chuong,tongQuanVai}.ts`. Ba tệp `tongQuan`, `congViec`, `chuong` nằm ngoài danh sách được giao, buộc phải sửa vì `donViDem` ở đó.
- Mục 9: `cases/hanChuyenLop.ts`. Mục 10: `worklist/mywork.ts`. Mục 11: `normal/kyVong.ts`, `PanelXetKyVong.tsx`, `shared/i18n/en.ts`, `en/dot76c.ts`.
- Mục 12: `phanTich/tongHop.ts`, `shared/domain/phanTich.ts`, `TongHopTestSos.tsx`.
- Mục 13: `classes/schedule.ts`; ngoài danh sách: `keHoach/keHoachTest.ts`, `web/.../students/HangLichMt.tsx` (để bảng lịch không hứa xếp MT mà Áp lịch bỏ qua).
- Rà PTA: `tongQuan`, `tongQuanVai`, `congViec`, `khoiCongViec`, `HoTroHocVienTab.tsx`, `phanTich/viecDaXong.ts`; `worklist/{thieuMt,mocQuyChe,mywork}.ts`; `huongDan/gv.ts`, `en/{dot71m,dot76c}.ts`.
- Phép kiểm: `prDot76c` (mới), `prDot71a`, `prN140` thêm ca; `prN91`, `prDot10`, `prN434`, `prCvM1` đổi mốc theo N583, `prDot71f` theo câu 13.
## Câu logic (K19)
| Mã câu | Trả lời | Phép kiểm |
|---|---|---|
| N583 | Mỗi việc trễ tính một lần cho người giữ, không mượn nhau | D76c-8a, 8b, 8c |
| N578 | Menu = Công việc = Nhắc việc ở mọi tài khoản mẫu | D76c-8d, 8f |
| N583, việc chính xong trước | Việc con còn lại vẫn đếm | D76c-8e |
| N581 câu 12 | Thứ Hai, Thứ Năm, Chủ nhật ra đúng hạn; việc đang mở không đổi | D76c-9 (3 ca) |
| N581 câu 13 | Bằng danh sách của Quản trị thường; CX, Admin kiêm CX không đổi | D76c-10 |
| N581 câu 19 | Chỉ ghi khi Case khác đang mở; Case đó xong thì hết chữ | D76c-11 |
| N581 câu 22 | Mẫu số = số bài đã xếp cột, khớp báo cáo Chi nhánh | D76c-12a, 12b |
| N581 câu 23 | Không xếp, báo vướng; tháng thi, MT xếp tay không bị chặn | D76c-13 |
| N583, nhìn nhiều người | Bằng Tổng quan, mỗi việc một lần | D76c-14a, 14b, 14c, 15, 16 |
| N239 | Head có đúng một việc; xếp tay, giảm Số lượng MT, bỏ ngày thi thì hết | D76c-18 |
| Hoàn tác | Không thêm thao tác ghi dữ liệu mới; Áp lịch dùng Hoàn tác sẵn có | 71a-11, prN140 |
## So quá hạn trên bản chép (82 tài khoản)
| | 25/12 trước → sau | 31/12 trước → sau |
|---|---|---|
| Tài khoản không đổi | 63 | 58 |
| Tổng quá hạn ở menu | 380 → 393 | 1229 → 1272 |
| Tổng ở bảng Người quá hạn | 315 → 389 | 1071 → 1219 |
| "Tất cả" của Quản trị (rà PTA) | 382 → 393 | 1225 → 1268 |
| "Của GV" của Quản trị (rà PTA) | 328 → 389 | 1112 → 1219 |
| Cộng chip 90 lớp (rà PTA) | 343 → 354 | 1146 → 1189 |

Cả 13 tài khoản xem được mọi người: "Của GV" = Tổng quan trừ việc của chính mình; "Tất cả" hơn Tổng quan 4 và 49, là việc quản lý riêng (K1-02). Lần rà không đổi số ở menu và Tổng quan.
Lần đầu, mọi chỗ lệch đã giải thích: GVCN thêm bước SOS của chính họ; GĐCN thêm kết quả meeting; BPXL thêm xếp lịch meeting; một GV bớt một việc chính chưa tới hạn. Không việc nào đếm hai lần. Bảng từng tài khoản ở ngoài kho (đường dẫn trong báo cáo).
Có từ trước, không do đợt này: một BPXL có hộp Chọn người 10 so với 12 ở menu; tab Công việc của bốn tài khoản nhiều hơn menu 1.
## Tốc độ
Đo trên bản chép, ngày 31/12, bản cũ và bản mới cùng dữ liệu. Số câu không đổi ở cả 10 đường; thời gian chênh trong mức nhiễu giữa hai lượt đo.

| Đường | Câu trước → sau |
|---|---|
| `/my-work` Quản trị, Head, GĐCN, GV, TVV, CX | 133, 84, 78, 68, 40, 10, giữ nguyên |
| Tổng quan kèm việc: Quản trị, Head, GĐCN; Tổng hợp lớp thường | 124, 127, 114; 15, giữ nguyên |

Sau rà PTA đo lại 82 tài khoản, cả "Tất cả" và 90 lớp: số câu giữ nguyên. Chỉ khi có HV còn MT chưa có tuần kèm ngày thi mới thêm vài câu, không tăng theo số HV.
## Kiểm
- Phép kiểm mới đỏ trước khi sửa, đúng lý do. Sau khi sửa: khoảng 160 tệp phép kiểm liên quan xanh, `npm run typecheck` đạt.
- Chạy lẻ `keHoachTest` hoặc `prToc` ở nhóm khác 1 thì ba ca `PR-T` (`sosV3`) đỏ. Bản nền cũng đỏ y vậy; chạy ở nhóm 1 thì xanh.
- Máy kiểm giao diện: ba chỗ báo đều có từ trước (biểu tượng ⚠, viền focus nằm ở CSS chung). Chưa chạy `npm run check` đầy đủ (PTA xếp lượt).
- `ponytail:` không thêm chú thích nào.
## Để bấm thử cuối
- GVCN có việc chính SOS chưa tới hạn, việc con trễ: dòng ở "Quá hạn", số menu và Nhắc việc bằng nhau.
- Head mở bảng Người quá hạn: bấm GĐCN có meeting trễ, danh sách mở ra đúng việc đó.
- Xét kỳ vọng: HV đang có Case MT, dòng chữ và số Case trên nút khớp nhau.
- Áp lịch MT cho HV có ngày thi và một MT chưa có tuần nằm sau ngày thi.

- Head ở "Của GV", bấm dòng việc con SOS trễ: mở đúng việc, làm xong thì số giảm một.
- Điền tuần bắt đầu lần đầu cho HV có MT vướng ngày thi: Head thấy việc Xếp lịch MT.
## PTA đã quyết / còn hỏi
- Đã quyết: việc quản lý riêng không vào Người quá hạn (giữ); số ở menu GVCN tăng đã báo chủ SP; mốc Áp lịch MT giữ.
- Còn hỏi: ở "Tất cả", dòng SOS nằm trong mục Quá hạn vì việc con trễ nhưng ô Hạn ghi hạn việc chính (chưa tới, không đỏ). Đề xuất: ghi hạn việc con trễ sớm nhất, màu đỏ. Chưa làm vì đổi cái thấy trên màn, và `DanhSachViec.tsx` đang cấm sửa.
