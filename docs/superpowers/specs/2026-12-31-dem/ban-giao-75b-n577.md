# Bàn giao Đợt 75b · Xác nhận cả phiếu bàn giao (N577)

Nhánh `claude/dot-71c-duyet-tong-quan`, một commit "Đợt 75b: xác nhận cả phiếu bàn giao (N577)". Chưa mở PR, chưa chạy `npm run check`. **Không migrate, không đổi bố cục.**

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
| Đường | Đo | Trần |
|---|---|---|
| Xác nhận 10 HV chuyển lớp (lẻ: 25 câu một HV) | 143 | 186 |
| Hoàn tác 10 HV | 164 | 214 |
| Xác nhận phiếu đổi GV, 2 HV và 12 HV | 14 | 24 |

Trần ở `TRAN_XAC_NHAN_NHIEU` (`tocDoDuong.ts`). Đường đọc phiếu không thêm câu nào.

## Đã kiểm
- `prDot75b.tests.ts` 16 phép (đỏ trước khi sửa): HV thiếu ở lại, bỏ chọn, chữ đang gõ và lưu lỗi, bấm đôi, hai người cùng làm, Hoàn tác, quyền, GVCN cũ, Hành trình, tốc độ.
- 36 tệp liên quan xanh, trừ một phép `PR-27 A8 2`: chỉ còn `POST /yeu-cau/:id/da-doc`, đã sửa trên `main`. Bốn đường mới đều qua phép đó; xếp loại theo mẫu `/classes/:id`, `/ban-giao-gv/:id` sẵn có nên không phải thêm dòng.
- `typecheck` sạch. Mở thật hai phiếu trên máy thử (tối, 1440), bấm xác nhận và Hoàn tác: đúng.
- Máy kiểm giao diện: 1 "phải sửa" (viền focus) là báo nhầm, viền nằm ở `index.css` chung.

## Cần PTA quyết
1. **HV còn thiếu môn do chính GVCN đang mở dạy vẫn tính vào n.** Làm theo tin sau ("đúng điều kiện máy chủ đang dùng"); mẫu v80 và tin trước thì không tính. Muốn theo v80: thêm một điều kiện vào `duNx` ở `BanGiaoPanel.tsx`.
2. **GV mới vẫn chỉ đọc phiếu đổi GV khi cả phiếu xong**, chưa đọc được phần HV đã xác nhận trước. Mở ra là đổi quyền xem, phải hỏi chủ SP.
3. **Chưa làm:** Tab ở ô nhận xét nhảy sang HV kế (có trong mẫu v80, tin sau không nhắc).

## Để bấm thử cuối
- Phiếu chuyển lớp mở từ Công việc, còn việc kế: "Xác nhận · việc tiếp ›" khi mọi HV đủ.
- Hai người mở cùng một phiếu, một người xác nhận trước.
- Bản tiếng Anh của hai phiếu.
