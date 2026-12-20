# PR-E · Một panel cho lần xử lý vi phạm (N280 ④.4, N289, N295 ④, N298 ⑤, N300, N303, N305 ④): khớp / khác

Khung `thiet-ke/v44/` E1 E2 E3 E5. Kế hoạch: `ke-hoach-pr-e.md` (PTA duyệt 20/12). Theo N299: lúc code mở từng màn vừa sửa một lần trên bản chép; agent bấm một lượt cuối đợt 2. Không migrate, không đường API mới.

## 1. Khung → thành phần

| Khung | Phần | Tệp | Kết quả |
|---|---|---|---|
| E1 | Lần đã xong: khối đầu, Mô tả, Vi phạm, Đã xử lý (bậc, tệp, Thu hồi…), Tuyến, + Việc con, Bình luận, Nhật ký | `XuLyDaXong` | KHỚP |
| E2 | Chờ Head: khối đầu "Chờ Head duyệt", "Đề xuất" có hạn trả lời + Rút đề xuất | `XuLyDaXong` | KHỚP |
| E3 | Đã thu hồi: ai, ngày, lý do, nút Khôi phục | `XuLyDaXong`, `khoiPhucLan` | KHỚP |
| E5 | Người chỉ xem: đọc đủ, không nút sửa, không "+ Việc con" | `XuLyDaXong` | KHỚP |
| E1 | Khối "Đã thực hiện · Sửa · Ngày · Người" | – | BỎ (N289); ngày hoặc người khác lúc lưu thì có một dòng ở Nhật ký |
| – | E4 / C10 | – | Ngoài phạm vi PR-E |

## 2. Thao tác TRƯỚC → SAU

| Thao tác | Trước | Sau |
|---|---|---|
| Mở một lần xử lý (hồ sơ HV, hồ sơ lớp, Công việc, Tuyến, chuông, link cũ `mo=da-thuc-hien&xl=`) | Hai panel khác nhau, tuỳ chỗ bấm | Một panel `XuLyDaXong` |
| Sửa Mô tả | Nút Sửa, rồi Lưu | Bấm thẳng ô, lưu ngay, "✓ Đã lưu · Hoàn tác" |
| Sửa vi phạm của lần | Nút "Sửa vi phạm" mở danh sách tích | "Bỏ" ở từng dòng, "Thêm vi phạm" ở đầu khối; đều có Hoàn tác. Còn 1 vi phạm thật thì ẩn "Bỏ" |
| Thêm mục mới vào lần chưa hoàn tất (N303) | Chỉ lần chờ Head / đã duyệt, chỉ vi phạm chưa quyết | Mọi lần chưa hoàn tất; thêm được cả vi phạm đã ghi nhận và nhắc nhở. Tích sẵn vi phạm chưa quyết và nhắc nhở |
| Lần có đề xuất đổi bậc đang chờ Head | Bấm rồi mới báo lỗi | Ẩn Thêm / Bỏ ở lần cũ |
| Thu hồi… | Có ở panel cũ | Giữ: lý do ≥ 8 ký tự, "Nhờ TVV báo lại PH", Hoàn tác |
| Rút đề xuất | Có | Giữ, có hộp hỏi |
| Khôi phục | Chỉ trong panel | Panel và ngay dòng "Đã thu hồi" ở hồ sơ HV, hồ sơ lớp; có Hoàn tác |
| Nhật ký của lần | Một dòng "Thu hồi", mất khi khôi phục | Mọi lượt "Đã thu hồi", "Đã khôi phục" có người, ngày, lý do. Hoàn tác ngay sau khi bấm thì không để dòng |
| Câu hỏi khi đã có lần sau | "vẫn huỷ quyết định thu hồi? · Vẫn huỷ" | "vẫn khôi phục? · Vẫn khôi phục" (khớp tên nút) |
| Bậc đang chờ Head | Chữ "Đề xuất … · chờ Head" | Badge viền đứt "Dự kiến RP2" |
| Kết quả họp | Không có ở Lịch sử vi phạm | "Đã họp dd/mm/yy: …" ngay dòng của lần |
| Việc "Xếp lịch họp" ở Công việc | Gửi tên bậc cho cả BPXL | Không có tên bậc; "Ghi kết quả họp" giữ nhãn bậc |
| Sửa Ngày / Người thực hiện | Có | BỎ (N289: máy ghi) |
| Rút yêu cầu thu hồi | Có | BỎ (N125: thu hồi áp ngay, bản chép còn 0 yêu cầu chờ) |
| "Thôi" ở form Xử lý | Có | BỎ (N305 ④); Đóng vẫn giữ nháp |

## 3. Phép kiểm cũ đổi theo

| Tệp | Đổi |
|---|---|
| `panelUx3`, `prN273b`, `prN278y`, `prRa20b`, `prRa2511Sua`, `prRa49`, `prRa50`, `prS3Chu`, `suaLoiNong` | Đọc `XuLyDaXong` / `khoiPhucLan` thay `XemXuLyPanel` |
| `pr6cPanelAp`, `thanhPhanChung` | Danh sách panel bớt `XemXuLyPanel`; chữ "Đã thực hiện", "Thôi" đã bỏ |

Ngoài ghi chú ở `panelUx3` và phép kiểm PRE-9, không còn nơi nào nhắc `XemXuLyPanel`.

## 4. Bảng K19

PRE-1 … PRE-8 hỏng trên máy chủ cũ, đạt sau khi sửa; PRE-10, PRE-11 hỏng trước lượt sửa 21/12, đạt sau. PRE-9 soát tệp web.

| Ý | Trả lời | Phép kiểm |
|---|---|---|
| Ai khôi phục được từ dòng Lịch sử | GVCN, Head, QT. GV bộ môn, TVV không có nút, gọi thẳng 403. Đường khôi phục và Hoàn tác là đường có sẵn (phép kiểm `prN273b`, `prN282`) | PRE-6 |
| Hai người cùng thêm | Còn đủ cả hai; luôn còn ít nhất 1 vi phạm thật | PRE-1 |
| Nhắc nhở đã rút, mục của HV khác, của lộ trình cũ | Bị chặn, không nằm trong danh sách thêm | PRE-2 |
| Hoàn tác "thêm vào lần" | Mục về đúng trạng thái trước, chỉ gỡ mục vừa thêm | PRE-3 |
| TVV đã báo PH nhưng chưa họp | Thêm được; TVV nhận một việc bổ sung, Hoàn tác thì việc đó đóng | PRE-4 |
| Lần chờ Head | Thêm được, bậc giữ, Head duyệt thì mục mới đi theo; lần cũ đang có đề xuất đổi bậc vẫn khoá | PRE-5 |
| BPXL có biết bậc không | Không, ở mọi trường của việc Xếp lịch họp; không đọc được kết quả họp ở Lịch sử | PRE-7 |
| Đường `…/vi-pham` | Nhận `them` / `bo` / `hoanTac`; `violationIds` vẫn như cũ | PRE-8 |
| Nhật ký sau thu hồi, khôi phục, thu hồi lại, Head huỷ quyết định | Đủ mọi lượt; Hoàn tác ngay không để dòng | PRE-10 |
| Hồ sơ lớp có tăng câu SQL theo số lần thu hồi không | Không, ở cả năm vai | PRE-11 |
| Web còn hai panel không | Không; khối thêm ẩn khi khoá đổi bậc | PRE-9 |
| Lần xử lý của lộ trình cũ (xong / chờ Head / đã duyệt / đã thu hồi), mở từ Lịch sử lộ trình cũ | Chỉ đọc với GVCN, Head, QT, TVV: không Sửa, Thu hồi, Khôi phục, Trả lại, tệp; không khối việc / việc con của đợt đang học. Lộ trình đang học như thường | `nhacNho` "N304 · panel lần xử lý của lộ trình cũ" |
| Gọi thẳng API ghi lên lần của lộ trình cũ (PTA duyệt 21/12) | 403 "Lần này thuộc lộ trình cũ, chỉ xem" cho sửa, sửa cả lần, thêm vi phạm, mô tả, Hoàn tác sửa, tệp, liên kết, trả lại, xin thu hồi, thu hồi, Hoàn tác thu hồi, Khôi phục, Hoàn tác khôi phục, Hoàn tác lần, xoá, sửa / rút đề xuất. Một điều kiện (`laLanLoTrinhCu`, `access.ts`) cho panel và mọi cửa ghi (`loadXuLy`, `measureOwner`, `suaMoTaLan`, `traLai`). Head duyệt / từ chối / huỷ quyết định và máy tự chốt không chặn. Lộ trình đang học như thường | `nhacNho` "N304 · mọi lệnh ghi gọi thẳng…" |

## 5. Tốc độ (số câu SQL, bản chép dữ liệu, 21/12)

Hồ sơ lớp, thứ tự QT / Head / GVCN / GV bộ môn / TVV:

| Lớp | Lần đã thu hồi | Bản đầu của PR-E | Sau khi gộp |
|---|---|---|---|
| 95 | 4 | 29 / 29 / 37 / 37 / 38 | 30 / 30 / 30 / 30 / 31 |
| 12 | 3 | 25 / 25 / 37 / 37 / 34 | 26 / 26 / 32 / 32 / 29 |
| 33 | 1 | 17 / 17 / 19 / 20 / 19 | 18 / 18 / 18 / 18 / 18 |
| 113 | 1 | 25 / 26 / 27 / 29 / 28 | 25 / 25 / 25 / 26 / 26 (bằng trước PR-E) |

- So với không tính cờ Khôi phục: nhiều nhất +1 câu, không tăng theo số lần thu hồi hay số HV (PRE-11).
- `tocDo.run`: không nâng trần nào. Hồ sơ lớp FT 31–34, lớp thường 14, hồ sơ HV 28–30 câu, đều trong trần.
- Nhật ký đọc trong câu sẵn có của `xemXuLy`: +0 câu.
- TD4-a chụp lại 4 băm Công việc: đổi có chủ ý, chỉ ở việc họp của vi phạm (Xếp lịch họp bỏ tên bậc). Đảo đúng dòng đó thì cả 11 băm cũ trùng.
- Sau gộp PR-87 / 90 / 89: TD4-a lệch 3 băm (QL tat-ca, QT tat-ca, QT tat-ca cn) so với mốc của 90. Đảo lại đúng dòng việc họp trong bản build → cả 11 băm trùng mốc 90 → chụp lại. Không trần nào đổi (97/97).

## 5b. Gộp PR-87 + PR-90 (9d551a964) và PR-89 (d5e322d8a), 21/12

| Chỗ trùng | Cách giữ |
|---|---|
| `board.ts` `dongThoiGian` | Nhận cả `giuLoTrinhCu` (90) và `kqHop` (E) |
| `xuLy.ts` import | Giữ cả `quyenSuaXuLyGoc` (E) và `DE_XUAT_CUA_DONG_SQL`, `duongTinViec` (90) |
| `StudentDetailPage.tsx` | `deXuat` có `nhan` (E) + `duongYThucHv(id, loTrinh)` (90) |
| `StudentYThucSection.tsx` cột Đã xử lý ở Lịch sử | Chữ trạng thái của 90 + nút Khôi phục, kết quả họp của E |
| `tocDo.run.ts` TD4-a | Chụp lại như mục 5 |

Sửa thêm sau gộp: "Chờ quyết" → "Chờ xử lý" ở `XacNhanXuLyPanel`; panel lần xử lý của lộ trình cũ chỉ đọc (`xemXuLy` trả `chiXem`); dòng chờ Head ở Lịch sử lộ trình cũ có badge bậc dự kiến thay tên bậc; khoá EN cho câu lỗi mới của 89.
Migrate N301 chạy hai lần trên bản chép mig.sqlite: lần một thêm cột, lần hai "Không có gì để nâng cấp", cấu trúc và số dòng không đổi.

Chặn ghi lần của lộ trình cũ ở máy chủ: +0 câu (điều kiện "HV có lộ trình khác" nằm trong chính câu nạp lần; chỉ khi có mới tính chuỗi).
Sau gộp, `prN159` N159-3 / N159-7 đỏ, đã đỏ sẵn trên nhánh 87 + 90 (9d551a964), bản E trước gộp đạt: N159-3 theo đổi có chủ ý của 87 ("Chưa sửa gì, vẫn gửi?" 409 thay 400) → sửa phép kiểm; N159-7 thêm câu cố định của 90 (đồng bộ nhắc nhở → việc TVV, gỡ tin vi phạm cho TVV) → nâng `TRAN_SUA_LAN` hoanTac 55 → 61, ghiBaoPh 30 → 32, duyetDoiBac 82 → 86, lý do tại dòng.
Cùng đợt rà: `prTuyenQuaHan` TQH-7 (trần Thu hồi) đỏ sẵn ở cả E (+1 câu `themDuoc`, N300) lẫn 90 (+3 / +4 câu đồng bộ nhắc nhở → TVV) → `TRAN_THU_HOI` 53 / 46 → 58 / 52 (đo 56 / 50); `prRa20b` RA20b-5 tìm khối tên cũ "Chờ quyết" (90 đổi thành "Chờ xử lý") → sửa phép kiểm. 83 tệp kiểm có gọi lần xử lý đều đạt (trừ N279 ⑤ lỗi giờ 0h–7h, biết trước); `tocDo.run` 97 / 97.

Để dành cho lượt bấm thử cuối đợt: câu [B] của K19; ca "Để mở" của 87; phần 89 (bấm dòng, vai CX / BPXL, `kiem-t8-cong-viec`, `kiem-o-soan`); mở lần xử lý ở Lịch sử lộ trình cũ bằng từng vai.
`prN279` ca "N279 ⑤" đỏ khi chạy 0h–7h: lỗi giờ có từ trước, không sửa.

## 6. Ghi cho mô tả PR

- `CanLamEm` (`BangLan.tsx`), `TomLanXuLy` (`khoiYThuc.tsx`): không ai gọi từ trước PR-E, để nguyên.
