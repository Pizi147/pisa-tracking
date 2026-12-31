# Bàn giao Đợt 75b · Xác nhận cả phiếu bàn giao (N577)

Nhánh `claude/dot-71c-duyet-tong-quan`, ba commit: "Đợt 75b: xác nhận cả phiếu bàn giao (N577)", "Đợt 75b: sửa sau rà mã" và "Đợt 75b: ba chỗ ở chân phiếu". Chưa mở PR, chưa chạy `npm run check`. **Không migrate, không đổi bố cục.**

## Trên màn đổi gì
| | Trước | Sau |
|---|---|---|
| Phiếu chuyển lớp, từ 2 HV đủ nhận xét | "Xác nhận · 1 HV", bấm từng HV | **"Xác nhận {n} HV"**; HV đủ có ô chọn (tick sẵn), HV thiếu để lại |
| Phiếu đổi GV, từ 2 HV đủ góp ý | nút mờ tới khi mọi HV đủ | **"Xác nhận {n} HV"**, HV thiếu để lại, phiếu còn mở; đủ HV cuối thì phiếu xong |
| Ghi riêng một HV | nút chân phiếu | "Chỉ xác nhận HV này" ngay dưới ô nhận xét, hoặc bỏ chọn các HV khác |
| Sau khi bấm | "Đã xác nhận bàn giao [HV 1]" | "Đã xác nhận 4 HV · còn 2 HV thiếu nhận xét", một Hoàn tác cho cả lần bấm |
| 0 hoặc 1 HV đủ | | nút như cũ |

Giữ: "Dùng cho {n} HV chưa ghi", "Mở lại", "Lưu", "Xác nhận · việc tiếp ›" (hiện khi nhóm là toàn bộ phần còn lại), Bỏ bàn giao, Bỏ môn.

## Máy chủ
- `POST /classes/:id/ban-giao/xac-nhan {ids}` và `/hoan-tac {ids, luc}` (`:id` = lớp cũ) · `POST /ban-giao-gv/:id/xac-nhan-hv {ids}` và `/hoan-tac {ids, luc}`. `luc` = dấu của lần bấm.
- Web chỉ gửi mã HV, không gửi chữ: máy chủ xác nhận theo nhận xét ĐÃ LƯU. Điều kiện như xác nhận từng HV (từ 15 ký tự; GVCN hai lớp là một người thì không bắt buộc).
- Quyền kiểm trước khi đọc danh sách, rồi kiểm từng HV (GVCN cũ chỉ các quyết định ra lúc mình giữ lớp). Ngoài quyền 403, HV không thuộc lớp / phiếu 404; hai trường hợp này không ghi gì cả.
- HV người khác vừa xác nhận: bỏ qua, giữ nhận xét của họ. Hoàn tác chỉ trả HV của đúng lần bấm; HV có người sửa sau đó thì giữ, câu báo nói rõ mấy HV.
- Phiếu đổi GV: HV đã xác nhận nằm trong cột `ban_giao_gv.tu_dien` sẵn có (thêm `xn` = lúc, người) kể cả khi phiếu còn mở. Vì vậy sửa hai chỗ đọc cột đó: Hành trình (`suKien.ts`) chỉ coi là bản chụp khi phiếu đã xong; "Hoàn tác Mở lại" không đè phần vừa xác nhận thêm.

## Tốc độ + compute (số câu SQL)
| Đường | Trước rà, 10 HV | 10 HV | 20 HV | Trần |
|---|---|---|---|---|
| Xác nhận chuyển lớp (một HV: 27) | 143 | 28 | 28 | 38 |
| Hoàn tác chuyển lớp | 164 | 19 | 19 | 29 |
| Xác nhận phiếu đổi GV (2 HV và 12 HV) | 14 | 16 | 16 | 26 |

Lượt mạng qua Turso giả: xác nhận 34 (10 HV), 29 (20 HV); hoàn tác 17 và 16. Đường đọc phiếu: chỉ GVCN cũ thêm câu kiểm quyền theo ngày ra quyết định.

## Sửa sau rà mã
| Mục | Nay | Phép kiểm |
|---|---|---|
| P1-1 nhận xét chung lưu lỗi | dừng, giữ chữ, không xác nhận, không sang việc kế; ô lỗi của HV khác cũng giữ lại phiếu | 75b-14 |
| P1-2 câu SQL theo số HV | đọc, ghi một lần cho cả nhóm, đi giao dịch gộp; xác nhận và Mở lại một HV dùng chung hàm | 75b-11, 75b-20, 75b-22 |
| P2-3 thêm môn sau khi xác nhận | `xn` giữ các môn lúc đó; thiếu môn thì HV về chưa xác nhận | 75b-15 |
| P2-4 Hoàn tác khi không chốt thêm HV | chỉ mở phiếu, giữ mọi xác nhận; gửi `ids` rỗng + `luc` tới đường hoàn tác sẵn có | 75b-14, 75b-16 |
| P2-5 GVCN cũ còn dạy một môn | phiếu trả `xacNhanDuoc` từng HV, HV khác không có ô chọn | 75b-17, 75b-21 |
| P2-6 sang việc kế | máy chủ trả `xong`; web chỉ sang khi phiếu thật sự xong | 75b-14 |
| HV phần GVCN cũ (N83) | `cuaGvcnCu`: GVCN mới có ô chọn, không tick sẵn | 75b-17, 75b-21 |
| Chuông của Head | một dòng "… đã xác nhận bàn giao 3 HV"; vẫn mỗi HV một tin để Mở lại thu hồi đúng HV | 75b-18 |
| HV vừa rời lớp (phiếu đổi GV) | bỏ qua; chưa từng ở lớp thì 404 | 75b-19 |

Chân phiếu chuyển lớp (75b-23 đến 75b-25): GVCN mới xác nhận hết HV của mình là xong việc, phần GVCN cũ chưa tick không giữ lại; chưa tick HV nào thì chân phiếu là nút của HV đang mở; HV không được xác nhận thì không có nút.
Nút nhóm ở phiếu đổi GV không đóng phiếu khi lần bấm đó không chốt thêm HV nào.
Câu chuông gộp nằm ở `shared/domain/cauTin.ts` (thêm một dòng): không thêm thì dòng gộp chỉ ghi tên một HV.

## Đã kiểm
- `prDot75b.tests.ts` 27 phép (đỏ trước khi sửa): HV thiếu ở lại, bỏ chọn, chữ đang gõ và lưu lỗi, bấm đôi, hai người cùng làm, Hoàn tác, quyền, GVCN cũ, Hành trình, tốc độ.
- 36 tệp liên quan xanh, trừ một phép `PR-27 A8 2`: chỉ còn `POST /yeu-cau/:id/da-doc`, đã sửa trên `main`. Bốn đường mới đều qua phép đó; xếp loại theo mẫu `/classes/:id`, `/ban-giao-gv/:id` sẵn có nên không phải thêm dòng.
- `typecheck` sạch. Mở thật hai phiếu trên máy thử (tối, 1440), bấm xác nhận và Hoàn tác: đúng. Ảnh và lượt mở này làm trước khi sửa sau rà mã; phần web của lần sửa chỉ kiểm bằng phép kiểm máy.
- Bản chép dữ liệu thật (cuộn lại hết): đọc phiếu của 72 lớp, xác nhận rồi hoàn tác 17 HV đều đúng. 5 lớp chưa thử được vì bản chép chưa có cột `bai_test`.
- Máy kiểm giao diện: 1 "phải sửa" (viền focus) là báo nhầm, viền nằm ở `index.css` chung.

## PTA đã quyết
- HV còn thiếu môn do chính GVCN dạy vẫn tính vào n. Tab sang HV kế: để sau.
- GV mới đọc sớm phiếu đổi GV: PTA hỏi chủ SP, chưa làm.

## Để bấm thử cuối
- Phiếu chuyển lớp mở từ Công việc, còn việc kế: "Xác nhận · việc tiếp ›" khi mọi HV đủ.
- Hai người mở cùng một phiếu, một người xác nhận trước.
- Bản tiếng Anh của hai phiếu.
- Mở phiếu bằng GVCN mới khi lớp còn HV của GVCN cũ: ô chọn không tick sẵn.
