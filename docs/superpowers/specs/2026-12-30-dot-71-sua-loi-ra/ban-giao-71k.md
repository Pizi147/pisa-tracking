# Bàn giao Đợt 71k · Tài khoản, vai và việc của người nghỉ (nhóm 19, K9-L05)

Nhánh `claude/dot-71k-nguoi-nghi-c10c65`, nền `9701df834`. Sáu lỗi được giao đều đúng, không bác lỗi nào. Không migrate, không đường API mới, không mockup. Chưa mở PR.

## Đã sửa

| Mã | Trước | Sau | Phép kiểm |
|---|---|---|---|
| L2-L01 | TVV nghỉ, bị gỡ vai hoặc bị gỡ khỏi HV: mọi việc Trao đổi với PH sang Head | Sang Lead TVV của chi nhánh, mỗi HV một Lead, người ít việc nhất trước. Mỗi Lead một tin gộp. Chi nhánh không có Lead thì Head giữ như cũ. Hoàn tác, Khôi phục trả đủ người giữ, người theo dõi, tin | 71k-1 đến 71k-6, 3b, 5b |
| L2-L04, K10-L01 | Gỡ vai TVV lưu luôn, không báo. Gỡ chi nhánh của GV thì câu hỏi đếm cả Case ở lại là "chuyển" | Có HV mất TVV hoặc việc đổi người thì hiện bảng của hộp Xoá ngay trong hộp (loại việc, số việc, sang ai), nút thành "Vẫn lưu". Case ở lại ghi "Head làm thay". Có ở hộp Sửa tài khoản và ô sửa tại dòng | 71k-7, 7b, 7c, 10 |
| K10-L02 | Lưu lỗi giữa chừng chỉ báo lỗi, bấm lại gửi lại từ đầu | "Đã lưu vai, chưa lưu kỹ năng: lý do", bảng tải lại, Lưu lần nữa chỉ gửi phần còn lại | 71k-11 |
| K10-L03 | Đổi vai trong hộp Sửa không có Hoàn tác | Cùng câu báo và Hoàn tác với ô sửa tại dòng | 71k-10 |
| K9-L05 | TVV bỏ việc, GV rút tin: TVV vẫn khôi phục và báo PH được chuyện GV đã rút | Nút Khôi phục ẩn, máy chủ trả "GV đã rút tình hình này". GV hoàn tác rút thì khôi phục lại được | 71k-8 |
| L1-L06 | Tin nhận lớp ghi "3 Case · 0 PA" khi PA để trống người thực hiện | Đếm cả PA đó. Không có PA thì không ghi "0 PA". Hộp Lưu phân công cùng số | 71k-9 |

Việc Head đang giữ từ các lần gỡ vai trước đứng yên, đúng đề bài (71k-1).

## Cần PTA biết

- **Bốn tệp ngoài danh sách được sửa**, không tệp nào trong danh sách cấm: `XoaTaiKhoanPanel.tsx` (bảng dùng chung), `SuaTaiDong.tsx` (kế hoạch đòi cả ô tại dòng), `classes/suaCaLop.ts` (gỡ TVV cả lớp: một Lead một tin, không phải mỗi HV một tin), `classes/phanCongGv.ts` (hai dòng, số PA ở hộp Lưu). Thêm một cụm ở `platform/nhatKyQuanTri.ts` để nhật ký ghi số việc đã chuyển.
- **Phần thêm so với kế hoạch:** chi nhánh không có Lead TVV thì Head nhận một tin "n HV của X cần gán TVV". Không muốn thì bỏ một dòng ở `veLeadBaoPh`.
- **Việc giao tay** cho người vừa nghỉ, khi rời họ mà HV không có TVV thì cũng về Lead TVV.
- **Gỡ vai nay hỏi nhiều hơn trước**: mọi loại việc đổi người đều hỏi, không chỉ Case, PA. Hoàn tác không hỏi.

## Chưa làm

- **HV đổi chi nhánh** làm TVV cũ hết hiệu lực: việc vẫn có thể về Head. Ngoài ba nơi kế hoạch nêu.
- **HV đang có việc do TVV cũ khác chi nhánh làm nốt** mà bị gỡ TVV: việc đó về Head, không qua Lead.
- Hoàn tác gỡ TVV của một HV không trả lại ô "Lead ghi trước đó": ô này không được đọc khi HV có TVV, nên không ai thấy khác.
- "Vẫn lưu" áp theo tình hình lúc bấm. Giữa lúc xem bảng và lúc bấm có việc mới thì việc đó cũng chuyển.

## Bảng câu hỏi logic (K19)

| Câu | Trả lời | Phép kiểm |
|---|---|---|
| F4 Người hết vai thì việc đi đâu | Trao đổi với PH về Lead TVV (N76b). Case ở lại, Head làm thay (N140). Loại khác như cũ | 71k-1, 2, 5b, 7c |
| E1, E5 Hoàn tác có trả đủ | Vai, việc, người theo dõi, tin chưa đọc về như trước. Việc đã xong hoặc đã giao tay ở giữa thì giữ nguyên | 71k-1 đến 6, bản chép thật |
| G3 Khôi phục tài khoản | Trong 15 phút trả đủ. Sau 15 phút, HV còn trống TVV vẫn về TVV cũ kèm việc | 71k-2 |
| F1 Có chặn mới không | Có một: khôi phục việc GV đã rút (kế hoạch yêu cầu). Gỡ vai chỉ hỏi | 71k-7, 71k-8 |
| F3 Web khớp máy chủ | Gọi thẳng API khôi phục, ghi kết quả sau khi GV rút: 409, 400. Gỡ vai chưa đồng ý: 409, không ghi gì | 71k-7, 71k-8 |
| H Tin, số đếm | Một người một tin cho một lần gỡ. Gán lại đủ TVV thì tin chưa đọc được gỡ | 71k-1, 3, 3b, 4 |
| Quyền | Không đổi quyền nào | phép kiểm quyền cũ |
| Migrate | Không có | |

## Tốc độ + compute

| Đường | Trước | Sau |
|---|---|---|
| Lưu vai, chỉ thêm chi nhánh (máy thử) | ≤ 27 câu | 21 câu, trần 27 |
| Gỡ vai, người không có việc (máy thử) | ≤ 27 câu | 80 câu, trần mới `luuVaiGo` 104 |
| Bấm Lưu lần đầu, TVV đang có 62 việc (bản chép thật) | 25 câu, lưu luôn | 248 câu, 0,4 giây, trả bảng |
| Bấm "Vẫn lưu" (cùng TVV) | – | 27 câu, 0,03 giây |
| Xoá tài khoản (cùng TVV) | không đo được cùng điều kiện | 173 câu, 0,4 giây |
| Gỡ TVV 10 HV ở Sửa cả lớp | 149 câu | 159 câu, không tăng theo số HV, trần 150 → 160 |

- Hỏi trước tốn hơn vì đọc Công việc của người đó trước và sau, như hộp Xoá. Chỉ chạy khi gỡ vai, thao tác hiếm của Quản trị.
- Số PA để trống lấy ngay trong câu đọc Case, không thêm câu.
- Trần xoá tài khoản 54 → 55 (một câu đọc việc người đó đang giữ).
- `/my-work`, chuông, Tổng quan, hàm đêm: không đổi.

Chú thích `ponytail:` mới: không có.

## Kết quả chạy

- `prDot71k`: 15 ca. 14 ca viết trước khi sửa: 13 đỏ đúng lý do, 71k-7b là luật cũ phải giữ. 71k-3b thêm sau, lúc trần câu SQL báo gỡ TVV cả lớp chạy từng HV. Nay đạt đủ 15.
- Hơn 60 tệp phép kiểm liên quan: 0 đỏ. `tocDo.run` 99/99.
- Phép kiểm cũ phải sửa: 9 tệp gỡ vai nay đi qua bước hỏi; `prDot24d` bỏ "· 0 PA"; `prDot66b` đổi chữ dò mã; ba trần nêu trên.
- `tsc` máy chủ, web sạch. Chín `kiem-*` của `check` sạch. Máy kiểm giao diện: 1 "phải sửa" là báo nhầm (`first-letter:uppercase`, có từ trước), 3 "nên xem" có từ trước.
- **Bản chép dữ liệu thật** (`mig.sqlite`, chép ra ngoài rồi xoá), ba TVV đang có 62, 36, 10 việc: bản cũ đưa hết cho Head, bản mới đưa hết cho Lead TVV. Hoàn tác và Khôi phục đều trả về y như cũ, việc của người khác không đổi.
- Mở màn thật, nền tối, 1440: gỡ vai, bảng hiện, Vẫn lưu, Hoàn tác, ô tại dòng. Bắt được một lỗi chỉ thấy khi mở màn: chân hộp tại dòng che dòng cuối của bảng, đã sửa.
- **Chưa chạy:** `npm run check` (theo đề bài).

## Để bấm thử cuối

1. Admin › Tài khoản › Sửa một TVV đang có HV, gỡ vai TVV, Lưu: bảng hiện trong hộp, đổi vai tiếp thì bảng mất. Vẫn lưu rồi Hoàn tác.
2. Như trên ở ô Vai trò tại dòng.
3. Lead TVV: chuông có một tin, bấm mở Công việc, thấy đủ việc vừa về. Head không giữ các việc đó.
4. Danh sách lớp › Sửa cả lớp, bỏ TVV nhiều HV: Lead một tin. Gán lại hết thì tin chưa đọc mất.
5. GV gửi tình hình, TVV bỏ việc, GV rút: panel của TVV không còn Khôi phục.
6. Head đổi GV một lớp có Case mà PA để trống người thực hiện: số PA ở hộp Lưu bằng số trong tin GV nhận.

## Sửa sau rà mã (31/12, trên nhánh `claude/dot-71l-chuyen-lop`)

Cả bảy lỗi rà đều đúng.

| Lỗi rà | Nay | Phép kiểm |
|---|---|---|
| 1 · Hoàn tác gỡ vai làm mất việc báo PH nốt ở chi nhánh khác | Có việc rời người là lần đổi vai ghi lại, Hoàn tác trả đủ | 71k-12 |
| 2 · Cấp lại vai TVV bằng tay, tin của Lead còn | Tin chưa đọc được gỡ khi việc đã về TVV. Cấp ở chi nhánh khác thì tin giữ | 71k-13 |
| 3 · Hoàn tác lần cấp lại vai xoá luôn tin vừa gửi Lead | Tin giữ | 71k-14 |
| 4 · Khôi phục Lead sau 15 phút, việc ở lại Lead mới mà không ai báo | Cảnh báo "Việc Trao đổi với PH đã chuyển cho … giữ nguyên", tin của Lead mới giữ | 71k-15 |
| 5 · Một HV chia cho hai Lead | Theo Lead đang giữ việc còn mở của HV. Chỉ xảy ra khi hai việc khác loại, cùng loại thì trigger đã chép | 71k-16 |
| 6 · Ô vai tại dòng: bỏ thay đổi, mở lại còn bảng cũ | Mở hộp là xoá bảng cũ, phải hỏi lại | 71k-17 |
| 8 · Hoàn tác một câu ghi mỗi việc | Một câu cho cả lô | 71k-1, 2, 5b, 6 |

- **Khác đề xuất ở lỗi 2, 3, 4:** không đổi thứ tự gọi mà sửa chính `goTinVeBaoPh`: tin của Lead chỉ gỡ khi Lead không còn giữ việc của HV nào trong tin. Một luật cho mọi nơi gọi.
- Sáu ca mới đều đỏ trước khi sửa. `prDot71k` 21/21. Các tệp liên quan 0 đỏ, `tocDo.run` 99/99, tsc máy chủ và web sạch, chín `kiem-*` sạch. Máy kiểm giao diện 0 phải sửa.
- **Chưa chạy:** `npm run check`. Chưa mở màn thật cho lỗi 6, chỉ thử trên component thật ở 71k-17 (hình không đổi).
