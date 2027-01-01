# Bàn giao Đợt 83a · Điểm, Test, Cuối khoá, hồ sơ lớp (N601)

Nhánh `claude/dot-83a-diem-test`, gốc `5ea0221f8`. Không PR, chưa chạy `npm run check` đầy đủ (PTA xếp lượt). Phép kiểm: `server/src/tests/prDot83a.tests.ts`, số ca = số ý.

## Từng ý
| Ý | Kết quả | Gốc | Sửa | Phép kiểm |
|---|---|---|---|---|
| 1 | Xong | Lớp thường chỉ chụp đúng một ô, có gì đổi ngoài ô là không cấp Hoàn tác | Sửa đè điểm, bỏ vắng, bỏ huỷ, dời tuần: chụp mọi dòng của HV như MT Fast Track, dùng chung một đường đảo. Nút hiện tại ô (lưới) hoặc ở thông báo (màn không có lưới) | 1a, 1b, 1c đỏ với mã cũ ("không có Hoàn tác", Final đã chuyển lớp thì lệch bản chụp lộ trình) rồi xanh: so MỌI bảng trước và sau. 1d (người khác làm tiếp) chỉ chạy trên mã mới |
| 2 | Xong | Hộp Chốt không biết PH đã nghe gì; dòng đếm ở chân không biết lượt Final đã có việc báo PH | `viecChotLop` cùng luật với lúc sinh việc (`canBaoPh`); `luotDaBao` cho dòng đếm. Sửa luôn chiều ngược: chuyển ngay sang lớp khác lớp PH đã nghe thì trước báo 0 mà sinh 1; "Chỉ chốt" trước báo 1 mà sinh 0 | 2a (10 ca, số ở hộp = số việc thật), 2b: đỏ rồi xanh |
| 3 | Xong, lỗi có thật | Ô đang hiện điểm thì web không gửi bản lúc mở, máy chủ không so | Lưới gửi kèm số thô của ô (`diemMo`), web gửi lại khi ghi vắng. Ai chỉ có quyền đổi tuần thì không thấy số này | 3, 3b: đỏ rồi xanh |
| 4 | Xong | Hỏi từng ô, đồng ý ô đầu là qua luôn ô sau | Một câu: "… vừa chấm W1 5.0, W2 7.0 lúc … — vẫn ghi vắng?". Một điểm mới thì câu cũ | 4 (gõ "-" và menu Vắng): đỏ rồi xanh |
| 5 | Xong | Cột Hạn tô đỏ theo cả lớp | Hết phần mình thì ngày hạn để màu thường. Head, Quản trị vẫn đỏ | 5: đỏ rồi xanh |
| 6 | Xong | Lớp thường trống không có nút; Fast Track có nút tên khác | Cả hai "+ Học viên", mở hộp thêm HV đang có, chỉ người có quyền thêm | 6: đỏ rồi xanh |
| 7 | **Không tái hiện** | Đầu cột nổi có từ Đợt 58 | Không sửa | Lớp demo 33 HV, thêm 7 bài để lưới rộng 1352 px trong khung 1044 px (màn 1440) và 892 px (màn 1280); cuộn 1300 px rồi kéo ngang 260 px: hàng tên cột đứng đúng dưới thanh đầu trang, lệch cột 0 px |
| 8 | Xong | Tên môn bỏ qua chương trình lớp | Khối Case đổi GV ghi Grammar + Vocabulary, Pronunciation với lớp Foundation (một HV và nhiều HV) | 8: đỏ rồi xanh |
| 9 | Xong (N602 ②) | Hàng tuần và hàng Quá hạn chấm mở lưới độc lập với nhau | Mọi bài chưa chấm của hàng tuần đang nằm ở Quá hạn chấm (cùng bài, cùng tuần thi, đủ số bài) thì không mở lưới ở tuần; bấm thì mở và nhảy lên lưới ở Quá hạn chấm, con trỏ vào ô đầu cần nhập | 9a, 9b: đỏ rồi xanh |

Ý 9, cách chạy:
- Còn bài khác, môn khác, hoặc bài chưa tới hạn thì hàng tuần vẫn mở lưới như cũ. Lúc đó một lớp có thể mở hai lưới, và HV vừa nợ bài cũ vừa có bài tuần này có mặt ở cả hai.
- Hàng tuần đã chấm đủ vẫn mở lưới ở tuần để xem và sửa điểm.
- Nhảy lên từ hàng tuần thì lưới ở Quá hạn chấm có thêm HV đã chấm của tuần đó, để vẫn sửa được điểm. Mở thẳng hàng Quá hạn chấm thì vẫn chỉ HV còn nợ.
- Lưới đang mở không tự đóng, tự bật khi số bài đổi giữa lúc nhập; lưới trên còn ô chưa lưu thì hỏi trước khi đổi lớp, như cũ.
- Lối vào khác đi cùng luật: lớp tự mở đầu trang, "Lớp tiếp", "Mở tất cả lớp", đường dẫn ghi rõ tuần. Xem tuần cũ mà mọi lớp đều nằm ở Quá hạn chấm thì nút "Mở tất cả lớp" không hiện.
- Đếm trên bản chép thật, 5 tuần, mọi người dùng: 1.674 hàng tuần cũ còn bài nay về một lưới; 818 hàng tuần trước chưa tới hạn chấm, không trùng.
- Bấm trên web demo (GV, Head): mở, bấm lại, lưu bài quá hạn cuối rồi bấm lại, thu ở trên rồi bấm lại. Không đổi máy chủ, không thêm request.

Hoàn tác ý 1 khi người khác đã làm tiếp: trả đúng ô điểm rồi tính lại; Case đã có người viết thì giữ và thông báo nêu tên; điểm môn khác giữ nguyên; chính ô đó đã bị sửa tiếp thì báo, không đè; chỉ người vừa lưu hoàn tác được. Như MT Fast Track.

Phép cũ sửa theo: `prDot40a2` (mẫu chữ trong mã), `prDot43b` (khối Case kèm chương trình).

## Số đo
| Đo | Trước | Sau |
|---|---|---|
| Sửa đè điểm lớp thường, 30 ô trên bản chép thật: số câu SQL (giữa / cao nhất) | 89 / 93 | 89 / 94 |
| Cùng phép, thời gian giữa | 8 ms | 28 ms |
| Cùng phép, bản ghi để Hoàn tác | 1 KB | 19 KB (tự xoá sau 30 ngày) |
| Mở trang Cuối khoá (`/classes/:id/transition`, Head, Quản trị) | 52 câu, 281 dòng | 53 câu, 288 dòng (đã nâng trần) |

Hoàn tác 30 ô trên bản chép thật: 30/30 mọi bảng y như trước, 26 ô có kéo theo việc khác. Nhập điểm lần đầu không chụp nên không tốn thêm. Không thêm request khi mở màn; không đụng `/my-work`, chuông, Tổng quan.

## K19
| Mã câu | Trả lời | Phép kiểm |
|---|---|---|
| A4 | Lưu lại sau Hoàn tác không sinh bản trùng: Hoàn tác trả mọi bảng về như trước | 1a, 1b, 1c |
| C3 | Số ở hộp Chốt bằng số việc sinh ra | 2a |
| E1 | Có "✓ Hoàn tác" ngay tại ô | ảnh 1-luu-sau, 1-hoan-tac-sau |
| E5 | Trả đủ điểm, người nhập, dấu vắng, huỷ, tuần, Case, PA, Mini Test, việc báo PH, tin | 1a, 1b, 1c và 30 ô bản chép thật |
| F1, F2 | Không thêm chặn; ghi vắng đè điểm mới thì hỏi, có "Giữ điểm" | 3, 4 |
| F3 | Quyền không đổi; người khác hoàn tác hộ: 403; ai chỉ có quyền đổi tuần thì không thấy số thô | 1d, 3b |
| G2, G3 | Final đã chuyển lớp: sửa điểm rồi Hoàn tác, việc ở lớp mới về như trước | 1c |
| H1 | Một luật "PH đã nghe gì" cho hộp và lúc sinh việc | 2a |

## Đã chạy
`npm run typecheck` đạt. Khoảng 2.000 phép ở các tệp liên quan: 16 phép đỏ khi chạy lẻ, chạy cùng cách trên bản gốc cũng đỏ đúng 16 phép đó (tệp dùng dữ liệu của nhau). Các bước `kiem-*` đạt, trừ `kiem-chong-cat`, `kiem-o-soan`, `kiem-t8-cong-viec`, `kiem-tran-chu`: **chưa kiểm được** vì worktree thiếu gói playwright. Máy kiểm giao diện: 18 "phải sửa", 16 "nên xem", đều ở dòng có sẵn, không ở dòng vừa sửa.

## Cần PTA quyết
Không có.

## Để bấm thử cuối
- GV: sửa điểm Progress làm đổi đạt / chưa đạt, Hoàn tác, xem Case và Công việc của GV khác.
- GV: gõ điểm vào ô đang "-", Hoàn tác, ô về "-" đúng tuần.
- Head: Cuối khoá, quyết rồi TVV báo PH, huỷ, quyết lại y cũ: hộp Chốt không còn "Trao đổi với PH". Mới kiểm bằng phép, chưa bấm trên web.
- Hai người cùng chấm Writing rồi một người ghi vắng: hộp hỏi kể đủ hai điểm. Mới kiểm bằng phép, chưa bấm trên web.
- Ghi vắng đè điểm người khác vừa chấm (ý 3): hai cửa sổ cùng mở một ô đã có điểm, một bên đổi điểm, bên kia ghi vắng thì phải hỏi. Mới kiểm bằng phép, chưa bấm trên web.
- GV, Head: trang Test, xem tuần trước, bấm lớp cũng có ở Quá hạn chấm (ý 9). Chưa bấm "Lớp tiếp" và lớp có lượt S Ex.

## Thấy thêm, chưa sửa
- Lưới lớp thường: "✓ Hoàn tác" ở cột môn cuối dài hơn ô 15 px (màn 1440) đến 28 px (màn 1280), bị cột Kết quả che mất chữ cuối. Bề rộng cột này có từ trước đợt 83.

## Ảnh (1440, nền tối)
`C:/Users/Admin/AppData/Local/Temp/claude/s/211820470344/scratchpad/anh83/`: cặp `-truoc`, `-sau` của `1-luu`, `5-u9`, `6-ft`, `6-thuong`, `8-chuyen-lop`; riêng `1-hoan-tac-sau`, `7-1440-cuon`, `7-1280-cuon`. Ý 9: `n-u7-40-1`, `n-u2-40-1`, `n-luu`.
