# Bàn giao phần 43c: khung việc vừa giao ở các luồng còn lại

Nhánh `claude/dot-43c-khung-viec-tiep-03302a`. Kế hoạch `42e-khung-viec-vua-sinh.md`, Việc 8 đến 13, thêm Việc 14 của lời giao. Khung → web, bảng thao tác: `khop-khac-43c.md`.

## Đã làm
- **Máy chủ.** `ghiVuaSinh` nhớ việc chính vừa giao trong request, `viecChinhVuaSinh` đọc lại sau giao dịch, lọc theo quyền xem của người bấm. `wrapViec` gắn `viecSinh` vào mười đường ghi. `viecSinhKhac.ts`: Case Kỳ vọng, phần Báo cáo PH, việc họp đổi người, SOS vừa ra khi nhập điểm. Đọc lỗi thì trả rỗng, lần lưu vẫn xong.
- **Bật khung ngay.** Chuyển lớp (một HV, nhiều HV), đổi GV (Thông tin lớp, góc Phân công GV), thêm HV, lộ trình mới, học tiếp, quay lại học, tạm dừng hoặc kết thúc, thi thật, cuối khoá (trang lớp, panel Công việc), duyệt một thẻ. Hoàn tác nằm ở đầu khung, gọi đúng đường cũ.
- **Chỉ có "Xem việc" ở thông báo.** Xét kỳ vọng, đợt Báo cáo PH, đổi người xếp lịch, nhập điểm ra SOS.
- **Mở tuyến SOS:** lưới "Đã giao" có thêm ô Mô tả Case của từng Kỹ năng ([XM] 2 của 42e).
- **Việc 14:** ô "Chọn TVV" ngay trong dòng HV đang chờ báo PH; lần Head giữ bậc ghi "Không nâng bậc VP" ở Tuyến, Lịch sử, khung lần xử lý, "Lần trước".
- Không migrate, không đổi quyền, không có chú thích `ponytail:` mới.

## Lỗi bấm thử bắt được, đã sửa
- Đổi GV từ khung Thông tin lớp: lưu xong web hỏi "Bỏ chữ đang gõ?" vì khung cũ chưa kịp dọn ô. Nay chờ dọn xong, đóng khung đó rồi mở khung việc. Phần khác của Thông tin lớp còn chữ chưa lưu thì ở lại, thông báo có "Xem việc". Chưa có phép kiểm máy cho chỗ này, mới bấm tay.

## Ba chỗ PTA rà, đã sửa
| # | Sửa | Kiểm |
|---|---|---|
| 1 | Lộ thật: Head lớp cũ lưu Kỳ vọng cho HV đã sang lớp FT chi nhánh khác thì nhận về Case kèm tên người giữ, dù mở Case bị 403. Nay `locXemCase` (`cases.ts`) lọc cả lô bằng `xemDuocCase`, hàm quyền trong `kiemXemCase` của `GET /cases/:id`; tối đa 4 câu, không theo số Case. Không hỏi thêm cửa riêng từng Case (người giữ, người theo dõi): ai chỉ xem được bằng cửa đó thì thiếu nút "Xem việc", không lộ gì | `43c-12f`, đỏ trước khi sửa; `12e` |
| 2 | Lưới Báo cáo PH chỉ ghi tên người. Mã đã sửa ở `6086865d3`, ảnh gửi trước là ảnh cũ | ảnh `cap-7` chụp lại |
| 3 | Khung đổi GV lấy số máy chủ trả, số đó chỉ đếm Bàn giao, bỏ sót Nhận thông tin của BPXL. Nay lấy số dòng "Việc sẽ giao" của hộp, như chuyển lớp | bấm ở Thông tin lớp và góc Phân công GV: hộp 2 dòng, khung "Đã giao 2 việc"; ảnh `cap-3` |

Mục 3: đổi thêm môn khi việc cũ của lớp còn mở thì việc mới nhập vào việc đó. Khung vẫn ghi theo số dòng hộp, để khớp điều người dùng vừa đọc.

## Check đầy đủ
- Lượt 1 (29/12, `2f1fb1204`) đỏ năm chỗ: hai chuỗi SQL đặt tên cột `em` (`kiem-chu-em`), bốn trần tốc độ (`PR-TOC`, `PR-CT2`, `PR-84`, `GB-16`) vì lần lưu đọc lại việc vừa giao.
- Sửa: đổi tên cột; cổng xem dùng luôn dòng việc vừa đọc và hỏi quyền quản lý trước (`xemDuocDongViec`), luật quyền không đổi. Đọc việc vừa giao từ 3 câu (1 việc), 8 câu (4 việc) còn 1 câu ở cả hai. Ba trần câu không phải nới, trần lưu phân công về lại 76 như main.
- Nới một trần: "Tạm dừng" kèm Tạo việc 36 → 37 lượt mạng, là lượt đọc sau khi lưu xong.
- Kết quả lượt sau: xem mô tả PR 3663.

## Đã kiểm
- Sau khi gộp main có Đợt 59: `dot43c` (16 phép), `dot42e`, `prKv`, `prDot14`, `prDot21a`, `prDot22b`, `prDot59`, `prGocPhanCong` đều đạt, `tsc` hai phía sạch. Các dòng dưới là lượt trước khi gộp.
- `dot43c.tests.ts` 15 phép. Phép `12b` đến `12e` viết cùng lúc hoặc sau mã nên chưa thấy đỏ trước; `14b` có đỏ nhưng do dựng dữ liệu.
- Chạy lẻ 19 tệp phép kiểm liên quan theo bốn nhóm: 726 phép đạt, 0 đỏ. `tsc` máy chủ và web sạch. **Chưa chạy `npm run check` đầy đủ**, chờ PTA xếp lượt.
- App dữ liệu mẫu, đã bấm: mở tuyến SOS, chuyển một HV, đổi GV ở hai chỗ, đổi người xếp lịch, đợt Báo cáo PH, điểm ra SOS, duyệt thẻ, thêm HV, chốt cuối khoá ở hai chỗ, Chọn TVV. Hoàn tác đã bấm ở chuyển lớp, đổi GV, thêm HV, cuối khoá, Chọn TVV. Không lỗi console ở các lượt này.
- Bản chép `mig.sqlite` (nâng bằng migrate của nhánh), ba chi nhánh, mỗi nơi một lượt gọi thẳng API: chuyển lớp → Hoàn tác → chuyển lại; đổi GV → Hoàn tác. Cả ba đều trả 200. Sau Hoàn tác không bảng nào mất dòng; còn lại dòng của lệnh và việc đã đóng, người theo dõi, tin, mốc hệ thống. Chuyển lại thì mở lại việc cũ, không sinh việc thứ hai.
- `/security-review` (agent đọc độc lập): không có phát hiện mức vừa hoặc cao; một ghi chú nhẹ, sau này là mục 1 của bảng trên, đã sửa. `/ponytail-review`: không có gì để cắt.

## Để bấm thử cuối
- Head: chuyển nhiều HV một lượt, có HV lỗi: HV lỗi ở lại form, gửi lại xong mới bật khung. Đổi GV nhiều lớp một lượt. Tạo lớp có HV.
- Head: đang gõ dở phần Lớp ở Thông tin lớp mà lưu Phân công: ở lại, thông báo có "Xem việc".
- Head: chốt nhiều HV ở Chốt lộ trình khi còn HV khác đang sửa: không rời panel. Xét kỳ vọng có HV Không đạt: "Xem việc" mở Case.
- TVV: cho HV quay lại học, lộ trình mới, học tiếp: khung việc và Hoàn tác.
- Tạm dừng, kết thúc học, chốt thi thật khi có giao việc (trên dữ liệu mẫu chỉ gặp ca không giao việc).
- Head hoặc CX: đổi người xếp lịch rồi "Xem việc", Hoàn tác ở thông báo.
- GVCN: mở tuyến SOS, bấm ô Mô tả Case rồi "‹ Chọn bước SOS".
- TVV Lead: Chọn TVV trong dòng, đổi TVV, Hoàn tác, ở trang lớp và Hồ sơ HV.
- Head giữ bậc: Tuyến và Lịch sử ghi "Không nâng bậc VP".

## [XM]
1. Duyệt nhiều thẻ một lượt không có "Xem việc", khác Việc 11: duyệt nhiều chỉ nhận loại thẻ không giao việc chính.
2. Khung chuyển lớp không ghi thêm dòng "Đã chuyển sang {lớp}"; tiêu đề đã có lớp cũ → lớp mới.
3. Chuyển "Ngay hôm nay" không sinh việc chính thì giữ khung "Đã chuyển" như cũ.
4. Tạo lớp chưa sinh việc nên không có khung; đường ghi đã trả sẵn `viecSinh`.
5. Thêm HV hết dòng thì đóng panel để hiện khung việc; trước đây ở lại lưới trống.
6. Lớp thường nhập điểm không ra tuyến SOS nên không có "Xem việc", chỉ Fast Track.
7. Đợt Báo cáo PH mở cho nhiều lớp: "Xem việc" chỉ gồm lớp đang đứng.
8. Head **từ chối** đề xuất không nâng thì câu "Head từ chối {bậc}" vẫn ghi tên bậc.
9. Đã sửa (PTA rà 28/12, xem bảng trên).
10. Thông báo đổi người xếp lịch dài, có hai nút thì xuống bốn dòng. Chữ cũ, chưa rút.
