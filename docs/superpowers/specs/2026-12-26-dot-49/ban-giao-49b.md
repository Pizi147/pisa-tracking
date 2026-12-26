# Bàn giao 49b: mỗi yêu cầu chờ duyệt một tin, và phần để lại sau khi rà 49a

Nhánh `claude/dot-49b-chuong-duyet`. Luật: `plan.md` N508, N503, N504. Đề bài: `ke-hoach.md` mục 5. Không migrate, không đổi quyền, không đổi bố cục.

## Mục 5: tin cho mọi yêu cầu chờ duyệt (N508)
- Tin gửi ở một chỗ, `taoYeuCau` (`duyet/yeuCau.ts`), tới đúng những người `nguoiTraLoi` trả về, trừ người gửi. Ba chỗ gọi riêng (`sosAuto.ts`, `xuLy.ts` hai chỗ) đã bỏ. Loại thẻ thêm sau tự có tin.
- Chữ: "Việc mới · Duyệt {loại} · {HV hoặc tên việc}". Bấm mở đúng thẻ ở Chờ duyệt. Khoá `duyet-yt:{số thẻ}`: một thẻ một tin; rút rồi gửi lại là thẻ mới nên có tin mới.
- Không gửi: thẻ chỉ nhắc; thu hồi (áp ngay, thẻ chỉ là lịch sử); đề nghị đổi hạn của việc giao tay (người giao đã có tin "Đề nghị hạn mới").
- Chọn bước SOS: Hoàn tác gỡ luôn tin của thẻ vừa sinh.
- Hướng dẫn Head và bản Anh sửa theo. `prN119` sửa một khẳng định "không chuông" theo N508.

## Sáu ý sau khi rà 49a
| Ý | Đã làm |
|---|---|
| a | 49a đã cộng 3 ngày khi GV gửi lại. Ở đây chỉ thêm phép kiểm (PTA nhắn 26/12): yêu cầu bị RÚT sau hạn gốc thì giữ hạn cũ, không cộng ngày |
| b | Nút Rút ở dải "Chờ GV sửa" trong chi tiết vi phạm (hồ sơ HV, tab Ý thức của lớp). GVCN chỉ thấy ở yêu cầu mình gửi; TVV, CX, Head thấy theo đúng quyền rút máy chủ đã cho từ trước. Rút xong có Hoàn tác (gửi lại đúng lý do) |
| c | GVCN trả lại vi phạm đã báo PH: người giữ việc Trao đổi với PH nhận một tin để biết, mở đúng việc. Hoàn tác hoặc Rút thì gỡ |
| d | Tin kết quả chỉ mở việc Trao đổi với PH khi người trả đang giữ việc đó (kể cả giao tay); còn lại mở chính yêu cầu. GVCN cũ, Head, CX không còn bị mở nhầm |
| e | Nhắc nhở cũ, hoặc vi phạm máy đã rút, đổi lại thành vi phạm: GVCN nhận tin "Vi phạm mới". GVCN tự đổi thì không; TVV không thêm tin |
| f | Tin tới chính người đang bấm không đẩy ra máy của họ; trong chuông vẫn có. Việc máy tự làm vẫn đẩy |

Trên main chưa có loại thẻ `ket_thuc_pa`. Phép kiểm tự chạy mọi loại trong `LOAI_YEU_CAU`, nên khi loại này vào thì có ca ngay; chỉ cần thêm chữ Anh viết thường vào `shared/i18n/en/dot49b.ts`.

## [XM] cho PTA
1. **GV còn giữ vi phạm, hạn gốc đã qua, GVCN xử lý luôn:** Phân tích vẫn tính GVCN trễ (hạn chốt là hạn cũ, ngày xử lý là hôm nay). Chưa sửa, vì PTA nhắn bỏ ý a. Sửa được ở một câu trong `ghiPhanHoi` (`trangThai.ts`).
2. **CX và GĐCN duyệt được vài loại thẻ nhưng không có tin**, vì `nguoiTraLoi` không trả về họ. Head toàn hệ thống chỉ nhận khi chi nhánh không có Head. Làm đúng đề bài "không tự viết luật người nhận thứ hai".
3. Người kiêm GĐCN và Head: `headGdcnO` khử trùng trước khi lọc vai Head, nên có thể không nhận tin.
4. Loại "xin ý kiến": tin ghi "Duyệt xin ý kiến", còn nút thật là Trả lời.
5. Xin dời lịch ở `skill_move_requests` không còn chỗ tạo (N38); đăng ký tài khoản nay tự duyệt. Để nguyên.
6. Panel Vi phạm của GVCN (danh sách Chờ xử lý) chỉ ghi "đã trả lại · chờ {tên} sửa", không có dải nên không có Rút ở đó. Muốn Rút, mở chi tiết vi phạm.
7. Ý c chỉ báo khi GVCN trả lại. Head hoặc CX trả lại vi phạm đã báo PH: TVV vẫn chưa có tin.
8. Không gửi được trả lời cho phiên PTA Plan (lỗi 401); nội dung đó là mục 1 ở trên.

## Tốc độ + compute (câu SQL, bộ mẫu)
| Thao tác | Trước | Sau |
|---|---|---|
| Tạo một thẻ chờ duyệt | 3 | 8 |
| Chọn bước SOS, mở và bỏ bước | 67 | 73 |
| GVCN trả lại khi PH đã được báo | 58 | 61 |
| GVCN trả lại khi PH chưa được báo | 50 | 50 |
| GV giữ nguyên | 65 | 65 |
| Rút | 44 | 45 |
| Đổi nhắc nhở cũ thành vi phạm (hiếm) | 38 | 46 |

Đọc chuông `/notifications` không đổi câu. Không thêm lượt hỏi máy chủ. Trần nâng: `TRAN_CHON_BUOC.moCoBo` 71 → 74, `TRAN_DE_NGHI_BO.cau` 20 → 21 (đề nghị bỏ bước, 16 → 21 câu).

## Để bấm thử cuối
- GV hoặc GVCN gửi từng loại yêu cầu (PA khác quy chế, dời lịch Test lần 2, chuyển lớp, xin xoá, đổi hạn…): Head chi nhánh thấy một tin, bấm mở đúng thẻ. Một Head duyệt thì tin của Head kia mất.
- GVCN trả lại vi phạm, quá 60 giây, mở chi tiết vi phạm: có Rút, bấm rồi Hoàn tác được. Yêu cầu do TVV gửi: GVCN không thấy Rút.
- TVV đã báo PH, GVCN trả lại: TVV thấy tin "Trao đổi với PH mở lại", bấm mở đúng việc.
- Head trả lại vi phạm, GV giữ nguyên: tin của Head mở yêu cầu trả lại, không mở việc của TVV.
- Hoàn tác trên máy có bật đẩy tin: máy của chính mình không kêu.

Lúc code đã mở đúng dải "Chờ GV sửa" trên bản demo (1440 và 1280): GVCN thấy Rút, rút, Hoàn tác được; người ghi vi phạm không thấy Rút; TVV thấy. Máy kiểm `kiem.mjs`: KHÔNG KIỂM ĐƯỢC, tệp không có trong máy phiên cloud.

## Check
`npm run check` trên commit `c68bf5c` (đã gộp main tới #3580): EXIT 0, `CHECK ĐẠT` (459 s), `TẤT CẢ 9859 KIỂM TRA ĐỀU ĐẠT`, 674 tệp trên 674, tốc độ 97 trên 97, mọi bước `kiem-*` và `tsc web` đạt. Bước `sqld` tự bỏ qua vì máy phiên cloud không có sqld.
Lượt đầu đỏ 1 ca do nhánh này: N170-7, trần câu của Đề nghị bỏ bước (21 so với 20). Đã nâng trần kèm lý do, chạy lại thì đạt. Sau lượt đạt chỉ sửa tệp bàn giao.
