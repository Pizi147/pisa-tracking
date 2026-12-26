# Bàn giao phần 41c: khối Công việc ở Hồ sơ HV và Hồ sơ Lớp

Nhánh `phong/dot-41c-khoi-cong-viec`, nền `aeec91a68`. Chưa gộp main, chưa push, chưa PR, chưa chạy `npm run check` đầy đủ. Không migrate. Đổi quyền: chỉ quyền XEM danh sách. Luật: N226 ④, N409, N471, N495 ④ ⑤ ⑭, N496 ② ⑧, N502, N508.

## Đã làm
| Việc | Commit | Kết quả |
|---|---|---|
| 1 | `7d0c55410` | `worklist/thayViec.ts`: một hàm "người này thấy việc của ai" (`mucThayViec`), góc nhìn cả lớp cho GVCN (`nhinCaLop`) |
| 2 | `52d4ef9b1` | `viecTheoEmCuaLop` trả thêm `cot`; cờ làm thay, đổi người tính lại bằng tài khoản thật |
| 3 | `6a701db9f` | Hồ sơ HV: GVCN và lãnh đạo thấy đủ, GV bộ môn chỉ việc mình; mỗi dòng có `tang` |
| 4 | `078985d88` | `GET /classes/:id/viec-da-xong`, bốn tuần |
| 5 | `d34158e5d` | `shared/domain/khoiCongViec.ts`: chia nhóm, lọc, đếm, cắt "Xem thêm" |
| 6 | `b03d363ed` | Cột Công việc bên trái Hồ sơ Lớp, có ở mọi tab, thu gọn được; bỏ dải chip |
| 7 | `614a0affb` | Khối Công việc ở Hồ sơ HV, thẻ chuyển lớp đứng đầu; số cạnh tab Vi phạm ở Hồ sơ HV chỉ đếm Cần xử lý |
| 8 | `d0b57ee78` | "Việc khác với HV này" cuối mọi khung việc, có Quay lại; hướng dẫn trong app và bản Anh |
| Tốc độ | `965eb0494` | CX mở lớp: 27 lượt mạng còn 13; nâng trần theo số đo |
| Sửa sau | `440c82f01`, `3641e4cfe` | hai chỗ `kiem-css` báo; nút cuối dòng của BPXL bị cắt; Bổ sung hồ sơ thiếu tên HV |

Phép đỏ trước khi sửa: 41c-3b, 41c-7, 41c-7b. Các việc 1, 2, 4, 5, 6 viết mã và phép cùng lúc, không chụp được lần đỏ. Việc 2 thử lại bằng cách bỏ mã: bỏ bước tính lại quyền thì 41c-2b, 41c-2c đỏ.

## Ai thấy việc của ai
| Vai | Hồ sơ Lớp | Hồ sơ HV | Trước |
|---|---|---|---|
| GVCN của lớp | cả lớp, Của bạn rồi Người khác | mọi việc của HV, chia sáu tầng | lớp chỉ việc mình; HV thiếu việc của người khác |
| GV bộ môn | việc mình | việc mình | HV thấy cả người khác (N473) |
| TVV, BPXL | việc mình | việc mình | gần như vậy |
| Head, GĐCN, Quản trị | cả lớp, một loạt theo hạn | mọi việc | lớp chỉ việc mình |
| CX | việc mình + SOS, vi phạm, tình hình, PH | như bên trái, không Case, PA, bài chấm | lớp trống; HV thấy cả Case |
| Lead TVV | việc mình + TVV trong nhóm | như bên trái | lớp trống |
| Admin | không cột | như cũ | như cũ |

Người nhiều vai lấy mức rộng nhất. Việc tự giao của người khác không có trong gói trả về, nên cũng không vào số đếm, số quá hạn, ô lọc. Không ai được làm thêm việc gì.

## Thử trên bản chép dữ liệu thật (27/12, 87 lớp có GVCN; đã xoá bản chép)
| Hỏi | Kết quả |
|---|---|
| Cột của GVCN so với Head cùng chi nhánh | 1.358 = 1.358, thiếu 0, thừa 0, khác người làm 0 (đặc tả 26/12: 1.042) |
| Việc của chính GVCN so với trang Công việc | 382 / 386. Bốn việc thiếu đều của HV đã chuyển khỏi lớp; đầu trang lớp trước đây cũng không kể |
| Việc tự giao của người khác, việc của lớp khác lọt vào | 0 · 0 |
| GVCN thuần mở việc trong cột | 351 lần mở, 0 lần bị từ chối (đặc tả: 280). 9 dòng loại không có khối Phụ trách nên không thử |
| Hồ sơ HV, 197 HV | GVCN: 83 của bạn, 260 người khác. TVV, BPXL: 0 người khác. GV bộ môn: 88 dòng người khác, đều ở tài khoản kiêm Head, GĐCN hoặc Quản trị; GV thuần 0. CX: không Case, PA, bài chấm. Việc tự giao lộ: 0 |

Bản chép không có tài khoản GĐCN thuần, nên vai này chỉ có phép trên dữ liệu mẫu.

## Tốc độ + compute
Bản chép thật, mỗi ô giữa / cao nhất. Lượt gọi mở trang không tăng.

| Đường | Câu trước | Câu sau | Dòng trả về trước | Sau | ms trước | Sau |
|---|---|---|---|---|---|---|
| Hồ sơ Lớp, GVCN | 43 / 78 | 72 / 77 | 638 / 3.715 | 2.725 / 3.489 | 39 / 149 | 105 / 138 |
| Hồ sơ Lớp, GV bộ môn | 43 / 75 | 43 / 75 | 848 / 3.631 | 848 / 3.631 | 49 / 145 | 48 / 140 |
| Hồ sơ Lớp, CX | 10 / 13 | 33 / 35 | 229 / 478 | 861 / 1.044 | 15 / 23 | 47 / 58 |
| Hồ sơ HV, GVCN | 61 / 71 | 61 / 72 | 147 / 378 | 192 / 407 | 14 / 29 | 15 / 29 |
| Hồ sơ HV, GV bộ môn | 58 / 64 | 58 / 64 | 133 / 375 | 129 / 375 | 15 / 26 | 16 / 26 |
| Hồ sơ HV, CX | 52 / 65 | 56 / 69 | 139 / 365 | 173 / 394 | 16 / 27 | 16 / 29 |
| "Đã xong" (chỉ khi tắt Chưa làm) | | 33 / 34 | | 6.941 / 12.321 | | |

- Lượt mạng một lần mở lớp (dữ liệu mẫu): GVCN 15 → 19, CX 7 → 13, Head giữ 18.
- Trần mới ở `tocDoDuong.ts` = đo + 10, dòng × 1,3; cao nhất 79 câu. Trần lượt mạng ở `prDot28b1` 5a-4.
- Mở, thu cột và đổi tab không gọi lại.
- **Chưa đo được dòng đọc Turso** (`scripts/do-doc/`): cần tệp sqld bản Linux, máy này là Windows và không cài thêm gói.

## Bảng câu (K19)
| Mã | Trả lời | Phép kiểm |
|---|---|---|
| A2, A4 | Không sinh việc mới, chỉ đọc hai nguồn sẵn có | 41c-2b, 41c-3b |
| C1, C3 | Gộp cùng khoá với trang Công việc; "3 HV" đếm 3 ở mọi số | 41c-5 |
| D1 | Cột lớp, khối HV, "Việc khác" đều mở cùng một khung việc | 41c-6, ảnh `vk-*` |
| D3 | Đổi việc đi qua `boChuRoi` như mọi nút đổi việc | chưa bấm với chữ gõ dở, xem dưới |
| D4 | 1280, 1440, 1920 không tràn ngang trang | ảnh `cuoi-*` |
| E4 | Việc xong ở lớp lấy cùng nguồn "Việc đã xong" | 41c-4 |
| F3 | Lọc ở máy chủ; soi thẳng gói trả về từng vai | 41c-2a, 2c, 2d, 3a, 4 |
| G4 | Việc của HV đã rời lớp không vào cột, như trước | 41c-2b, bản chép |
| H1, H3 | Số đầu cột = tổng các nhóm; lưu xong chỉ tải lại phần việc | 41c-5, 41c-6 |
| U5 | Không việc thì không có cột, không có khối | 41c-6 |

## Kết quả phép
| Phép | Kết quả |
|---|---|
| `prDot41c` | đạt, mã cuối (391 cùng `prUiHoSoLop`) |
| 159 tệp phép có đọc mã vừa sửa, ba lô | 1436, 1469, 1591 đạt; 9 đỏ. Sửa xong 6. Còn 3 đỏ có sẵn ở nền |
| 17 tệp liên quan, chạy lại sau khi sửa | 726 đạt, 1 đỏ (41c-6 đọc tên biến cũ), đã sửa và chạy lại đạt |
| `tocDo.run` | 98 đạt |
| `tsc` máy chủ và web | sạch |
| `kiem-*` không cần app | chín đạt. `kiem-chong-cat`, `kiem-o-soan`, `kiem-tran-chu` cần gói playwright, chưa chạy |
| `kiem.mjs` | 4 "phải sửa", đều báo nhầm: kiểu viền focus nằm ở `index.css` |

**Ba phép đỏ có sẵn ở nền `aeec91a68`**, chạy bản nền ra đúng các số này: `prDot28a` GB-6 (82 lượt, trần 79), GB-18 (22, trần 19), `prDot28b1` HT-1 (29 và 23, trần 26 và 20). Đường ghi, phần này không đụng.

Phép cũ đổi theo luật mới: `prHvLopViec`, `prSoLieu2511`, `prDot39a1`, `thanhPhanChung`, `hanhTrinh` N454, `prPR39` K7, `prS3Chu` (thêm "Đã xong" của khung), `prDot28b1` 5a-4.

## Khác kế hoạch
- Đặc tả ghi GVCN chỉ còn làm thay Nhập điểm. Tính bằng quyền thật còn thêm Thi thật, Bổ sung hồ sơ, Nhận xét Speaking và vài Kết quả PA: máy chủ vốn cho lưu, nên giữ.
- Thẻ chuyển lớp chỉ có một hành động, theo thứ tự Bàn giao, Bàn giao môn, Đọc bàn giao. Ô chờ ghi "chờ", chưa ghi tên người như khung.
- Hồ sơ HV có thêm dòng Nhận Case (N140).
- Ở trang Công việc, "Việc khác với HV này" chỉ kể việc đã nạp (câu ② của đặc tả).
- `mywork.ts` thêm ba dòng gộp lượt mạng, chỉ chạy khi hỏi một lớp với vài nhóm việc của mọi người.

## [XM]
1. Việc của HV đã chuyển khỏi lớp (chấm bài, SOS ở lớp cũ) chỉ thấy ở trang Công việc. Có đưa vào cột lớp cũ không?
2. Dòng nhóm ở cột lớp có thể ghi "Chọn bước SOS MT", thiếu số MT. Chữ lấy từ `tenViecNhom`, tệp của 50b-2.
3. Việc tay gắn HV nhưng không gắn lớp không vào cột lớp; vẫn có ở Hồ sơ HV.
4. "Đã xong" của lớp không có việc do Lead BPXL toàn hệ thống làm (`ponytail:` ở `viecXongCuaLop`).
5. Chấm Test của W: cột lớp ghi "W" (N332), Hồ sơ HV ghi W1, W2.
6. 1280 mở cột, và BPXL ở 1440 mở cột: bảng HV cuộn ngang trong khung, đầu bảng không dính.
7. Hồ sơ HV không kể việc chính SOS và Xếp lịch MT của Head; hai việc này ở cột lớp và trang Công việc.

## Để bấm thử cuối
- GVCN: gõ dở ở một khung việc rồi bấm một dòng "Việc khác với HV này". Chữ phải được hỏi hoặc giữ.
- GVCN mở việc của GV bộ môn, TVV, Head từ cột lớp và từ Hồ sơ HV: xem được, không có nút lưu rồi báo lỗi quyền.
- HV đang chuyển lớp: GVCN, GV bộ môn, Head, GV lớp mới bấm thẻ, ra đúng phiếu của mình; xong thì "✓ Đã bàn giao".
- Đổi ngày, Huỷ quyết định, Hoàn tác chuyển lớp ở dải trên cùng vẫn chạy.
- Xong một việc trong cột: số đầu cột, số quá hạn, Hồ sơ HV cùng đổi, Hoàn tác trả lại.
- Tắt "Chưa làm" rồi mở một việc đã xong: đủ nội dung, sửa được.
- CX, Lead TVV mở lớp và HV: không thấy Case, PA, bài chấm.
- Không thi, Chọn bước tiếp, Nhận xét cuối ở khối HV vẫn chạy.

## Sau khi PTA rà (27/12)
Đầu nhánh lúc rà: `8bee7fee5`. Ba lỗi, mỗi lỗi có phép đỏ trước rồi mới sửa.

| Lỗi | Sửa | Commit | Phép |
|---|---|---|---|
| GĐCN hoặc Head kiêm CX mở lớp của chi nhánh mình: không có cột việc cả lớp (bản chép thật: một tài khoản, 57 lớp) | đi cùng đường góc nhìn lớp như GVCN; quyền làm vẫn tính bằng tài khoản thật | `5f611d107` | 41c-2e |
| Xong việc cuối cùng của lớp: cột ẩn, kéo khung đang mở biến mất theo | cột chỉ ẩn khi không khung nào mở | `74154e659` | 41c-6b |
| Trang Công việc, đang ở mục Học thuật bấm "Việc khác với HV này": bị đưa về "Mọi việc" | hàm mở việc đọc địa chỉ hiện tại | `bbc87ba88` | 41c-8b |

**Quét bản chép dữ liệu thật**, nền `aeec91a68` so với bản đã sửa: 82 tài khoản, 90 lớp (3.631 cặp), 368 HV (10.704 cặp, có HV Tạm dừng, dừng học, không lớp, vừa chuyển lớp). Việc tự giao của người khác lọt ra: 0 (đối chiếu người tạo và người nhận trong DB). Việc lớp khác: 0. Đổi mã từ chối: 0. Việc "của bạn" bị mất: 0; thêm 1 dòng Nhận Case. Cờ làm thay, đổi người trên việc của chính mình: không đổi. Đọc nhiều phần chung một request, 192 cặp người và lớp: khớp đọc riêng.

- Số câu của người kiêm Head, GĐCN và CX: giữa 94, cao nhất 99 (nền 70 và 73). Trần chung 100, còn sát.
- HT-1 của `prDot28b1` chạy lại ở nền: đỏ đúng 29 và 23 lượt.
- Đã bấm: gõ dở rồi bấm "Việc khác" thì hỏi một lần, Ở lại còn chữ, Bỏ chữ thì sang việc và có Quay lại. Xong rồi Hoàn tác: số đầu cột, "Đã xong", Hồ sơ HV cùng đổi.

**[XM] thêm**
- 8. Người kiêm Head và CX: cột lớp có việc học thuật của người khác, trang Công việc › Tất cả vẫn ẩn (luật CX 03/12). Có cho trang Công việc theo vai rộng nhất không?
- 9. Bổ sung hồ sơ: CX thấy ở Hồ sơ HV, không thấy ở cột lớp.
