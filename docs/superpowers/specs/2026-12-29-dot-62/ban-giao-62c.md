# Bàn giao 62c · Điểm

Nhánh `claude/dot-62c-diem`, gốc main `f26e15a94`. Đủ 4 ý. Không migrate, không mở PR, chưa chạy `npm run check` đầy đủ.
Phép kiểm: `server/src/tests/prDot62c.tests.ts` (23 phép, đăng ký ở `run.ts`). Đã chạy 222 tệp kiểm liên quan, bộ tốc độ (99 đạt), `tsc` máy chủ và web: không còn đỏ.

| Ý | Gốc | Sửa ở đâu | Phép kiểm |
|---|---|---|---|
| 1 · ㉓ MT0 nhập như MT | `HopNhapDiemHop.tsx` có nhánh `theoBand = !!ctx.mt0`: MT0 chỉ có một ô Band | Bỏ nhánh riêng ở `HopNhapDiemHop.tsx`, `ODiemLon.tsx`, `LuoiFT.tsx`. MT0 cũ chỉ có band vẫn hiện band, sửa được | D62c-1a, 1b |
| 2 · ㉓ cột Đầu vào | Mỗi màn tự chọn nguồn (bảng dưới) | `dauVaoCua` (`loTrinh/dauVao.ts`), mọi màn đọc hàm này | D62c-2a đến 2d |
| 3 · ㉔ MT thiếu kỹ năng | Mỗi màn ghi một kiểu, phần lớn "Chưa đủ điểm" | Một hàm số tạm ở `shared/domain/tongKetLoTrinh.ts`; chỉ đổi chỗ hiện | D62c-3a, 3b, 3c |
| 4 · ⑦ Hoàn tác lưu điểm MT | Hoàn tác cũ chỉ có khi lần lưu ra SOS, và không trả hết tin, việc | Mở rộng `fasttrack/hoanTacDiem.ts`, vẫn dùng sổ `ghi_dao` và `daoLai` của app. Lớp thường giữ đường cũ | D62c-4a đến 4e; 4a–4d đỏ trên mã cũ |

## Ý 2: trước khi sửa, nơi nào lấy số nào

| Nơi | Trước | Nay |
|---|---|---|
| Hồ sơ lớp | Web tự tìm MT0 trong danh sách lượt; MT0 chưa có điểm thì ô trống dù có số nhập tay | MT0 có điểm, không thì số nhập tay |
| Danh sách HV, Hồ sơ HV | MT0 chỉ khi đã nối vào lộ trình, không thì số nhập tay | như trên |
| Đang SOS mở rộng | Có MT0 có điểm thì hiện dòng MT0, không thì dòng Đầu vào | không đổi (đã đúng) |
| Sửa cả lớp, form Sửa thông tin | Ô để sửa | vẫn là số nhập tay; chưa có số nhập tay mà MT0 đã nối thì hiện số MT0 |
| Xuất Excel | Hàm riêng, cũng theo MT0 đã nối | như trên |
| Tổng kết, bản chụp lộ trình | Số nhập tay trước, MT0 sau | như trên |
| Phân tích | Không dùng số đầu vào | không đổi |

**Luật PTA chốt 29/12:** MT0 đủ Overall thì lấy MT0. Chưa đủ (kể cả vì kỹ năng đã huỷ) mà có số nhập tay thì giữ nguyên bộ số nhập tay, không trộn kỹ năng. Không có số nhập tay thì hiện phần MT0 đang có. Đối chiếu mọi lộ trình có MT0 trên bản chép: 116 lấy MT0, 26 giữ số nhập tay, 22 hiện phần MT0, sai 0.

Số lộ trình đổi số hiện, bản chép 734 HV (633 FT). Không HV lớp thường nào đổi, không ô nào mất số:

| Màn | Đổi | Trống thành có số | Số khác trước |
|---|---|---|---|
| Hồ sơ lớp | 49 | 49 | 0 |
| Danh sách HV | 37 / 458 HV đang học | 12 | 25 |
| Hồ sơ HV | 45 | 20 | 25 |
| Xuất Excel | 25 / 633 dòng | – | – |
| Tổng kết (bản chụp) | 0 bản đã chụp; 25 lộ trình đang mở sẽ chụp số khác khi đóng | – | – |

HV có số lệch nhau giữa ba màn: 54, nay 0.

## Tốc độ, số câu SQL

| Đường | Trước | Sau |
|---|---|---|
| Hồ sơ lớp, mọi lớp của bản chép | 152.002 | 152.005 |
| Danh sách HV | 13.661 | 13.582 |
| `GET /students/:id`, 734 hồ sơ, đo trong khung một lần gọi | 44.021 | 44.021, không hồ sơ nào tăng |
| Xuất | 1.650 | 1.582 |
| Lưu một ô điểm FT (trung bình trên bản chép) | 87,1 | 86,5 |
| Hoàn tác | 29,0 | khoảng 28,6 |

Trần `tocDoDuong.ts` không đổi. Lượt mạng khi lưu điểm vẫn ≤ 26. `/my-work` chỉ tải lại khi lần lưu có đổi việc.

## K19

| Mã | Trả lời | Phép kiểm / ảnh |
|---|---|---|
| A4 | Lưu, hoàn tác, lưu lại thì y như lưu một lần, không sinh bản trùng | D62c-4a, 5c |
| D3 | Hoàn tác khi hộp còn mở: hộp giữ mở, số về đúng số trên máy chủ, phần đang gõ dở còn nguyên | D62c-4e; đã bấm thử ba ca (mục "Sửa sau rà") |
| E1 | Có, ở thông báo "Đã lưu R · tên · Hoàn tác" | ảnh 6, 7 |
| E5, G3 | Trả đủ điểm, nhận xét, Case, PA, SOS, việc, tin. So mọi bảng trên bản chép, số đo ở mục "Sửa sau rà" | D62c-4a, 4d, 5a, 5c, 5d |
| F1 | Case đã có người viết hoặc thêm PA: vẫn hoàn tác điểm, giữ Case và nêu tên; việc SOS của MT trước vẫn mở lại. Ô đã bị sửa tiếp: 409 | D62c-4b, 4c, 5e |
| F3 | Chỉ người vừa lưu hoàn tác được, máy chủ trả 403 cho người khác | D62c-4c |
| G2 | MT0 vẫn không kỳ vọng, không Case | D62c-1b |
| H1 | Mọi màn chung một hàm Đầu vào, một hàm số tạm | D62c-2a đến 2d, 3c |
| B, C, I | – không đổi tuyến, gộp, migrate | |

## Sửa sau rà (29/12, PTA rà bản gộp)

Năm điều đều đúng như mô tả; bốn điều phía máy chủ có phép kiểm đỏ trên mã cũ rồi mới sửa. Mỗi điều một commit.

| Điều | Gốc | Sửa | Phép kiểm |
|---|---|---|---|
| 1 · Case mất tệp | Bản chụp thiếu tám bảng mà xoá Case đụng tới (tệp, lần theo dõi, lịch sử PA, nguồn, việc gắn Case…) và thẻ Chờ duyệt | `BANG_LUU_DIEM` thêm đủ | D62c-5a: gắn một dòng vào mỗi bảng rồi so cả DB. D62c-5b đọc `CAU_XOA_CASE`: thêm bảng mới mà quên chụp là đỏ |
| 2 · Chốt lại không khép việc MT trước | Dấu "đã đóng việc MT cũ" trong nhật ký còn sau Hoàn tác | Chụp thêm dấu đó; Hoàn tác ghi dấu gỡ (`goThayMt`), không xoá nhật ký, chỉ khi chính lần lưu này đã đóng | D62c-5c, 4a |
| 3 · Thẻ xin bỏ bước, tin không về | Bản chụp thiếu `yeu_cau_duyet` và tin của từng bước, họp, Trao đổi với PH, Case | Chụp thẻ theo bước, Case, PA; chụp tin theo đầu khoá + id (bảng tin không có chỉ mục theo `entity_id`) | D62c-5d |
| 4 · Hộp còn mở giữ số vừa gõ | Hộp so với số lúc mở, nên đoạn sửa lần trước không bao giờ chạy | Hoàn tác báo tới đúng ô; hộp nhận số máy chủ, phần gõ dở thì giữ | D62c-4e; bấm thử ở bảng Mock Test của lớp: vừa lưu, đang gõ nhận xét, đóng rồi mở lại |
| 5 · Hoàn tác khi Case đã có người làm | Chỉ trả ô điểm | Lượt hết chốt thì việc SOS của MT trước mở lại (bước, việc của TVV, họp, việc chính, tin); dòng người khác đã đụng thì để nguyên | D62c-5e |

Sửa kèm ở `yThuc/phoiHop.ts` (phần 62g): lượt về tạm rồi chốt lại thì gọi lại phần khép việc MT trước. Hàm đó tự thôi nếu đã khép, nên chỉ có tác dụng khi Hoàn tác vừa mở việc ra.

**Tự tìm thêm một lỗi cùng loại:** phép so trên bản chép thấy nhập điểm vào ô từng ghi vắng làm tin "n HV vắng" của BPXL bớt HV đó, Hoàn tác không trả lại. Đã sửa: trả đúng dòng tin, hoặc tính lại khi HV khác vừa vào tin đó (D62c-5f).

**So cả DB trên bản chép 25/12, đã gộp 62g** (mọi bảng, thêm dấu `sos_coordination.thay_mt` / `go_thay_mt`; hết 2.738 lượt MT, bốn đến năm ô mỗi lượt):

| | Số lần | Lệch |
|---|---|---|
| Lưu rồi Hoàn tác, so với trước khi lưu | 10.556 | 0 |
| Lưu lại, so với lưu một lần (trừ giờ ghi và số thứ tự Thùng rác) | 10.556 | 0 |

Trong đó 933 lần có đóng việc MT cũ, 8 lần lượt về tạm. Hai lượt không lưu được vì trùng MT trong tuần (luật có sẵn). Nhật ký vẫn chỉ thêm: Hoàn tác để lại dòng lưu, dòng hoàn tác và dấu gỡ.

Sau lượt so đủ này chỉ đổi cách nối hai câu chụp (thẻ, tệp) cho đi theo chỉ mục; đã so lại một phần: 992 lần, lệch 0.

**Số câu SQL**, cùng 453 lần lưu trên cùng dữ liệu, bản gộp trước khi sửa so với nay:

| | Trước | Sau |
|---|---|---|
| Lưu một ô điểm FT (trung bình) | 87,9 | 87,9 |
| Hoàn tác (trung bình) | 28,7 | 28,8 |
| Hoàn tác không về y như trước | 57 / 453, đều vì dấu "đã đóng việc MT cũ" | 0 / 453 |

Trần `tocDoDuong.ts` không đổi, bộ tốc độ đạt. Chụp thêm tốn khoảng 0,5 mili giây mỗi lần lưu.

**Phép kiểm:** 310 tệp có dính điểm, SOS, Hoàn tác, Kế hoạch Test. `tsc` hai bên sạch. Còn **hai phép đỏ, đỏ sẵn trên bản gộp `c7b9f29d1`** (đã chạy lại với hai tệp máy chủ ở bản đó), không do phần này:
- `prOv1c` OV1c-5: đòi Case còn mở sau khi bỏ "Không mock lại"; theo N541 (62g) Case về tạm.
- `thanhPhanChung` L17: soi chuỗi `hetCha` cũ ở `PanelViec.tsx`, 62g đã đổi chỗ đó.

## PTA cần biết
- **Phép tính dùng số đầu vào của bản chụp: có một chỗ.** Ngăn Tổng kết hiện "+0.5 / −0.5" cạnh điểm thi thật, bằng thi thật trừ đầu vào (`Chenh`, `NganTongKet.tsx`). 25 lộ trình trên, khi đóng, sẽ tính theo MT0. Kỳ vọng, SOS, pass rate, kết luận và báo cáo không đọc cột đầu vào.
- `GET /students/:id` có trả `trajectory[].gain` (band hiện tại trừ đầu vào), nay tính theo MT0. Web không đọc trường này.
- Xuất Excel: MT0 thiếu kỹ năng và không có số nhập tay thì có điểm từng kỹ năng, ô OVR để trống (tệp không có chỗ ghi "3/4").
- Đã sửa đoạn Đầu vào trong `students/profile.ts` (khoảng dòng 804, PTA đồng ý), cùng thư mục với 62a: để ý khi gộp.
- Danh sách HV › Đang SOS và Lịch thi vẫn ghi "Chưa đủ điểm": kế hoạch không nêu hai chỗ này.
- Lộ trình đã đóng giữ số đầu vào chụp lúc đóng (không migrate). Lớp thường không lấy MT0 làm đầu vào.
- Hoàn tác: nút hiện 10 giây ở thông báo, máy chủ nhận trong 15 phút. Nhập liền nhiều ô thì chỉ ô cuối còn nút. Xoá trắng điểm vẫn dùng "Khôi phục điểm" như cũ.
- Case giữ lại thì tín hiệu của lượt đó được gỡ khỏi Case.
- Sổ `ghi_dao` nhiều dòng hơn vì mọi lần lưu MT đều ghi; vẫn tự dọn sau 30 ngày.
- Phép kiểm cũ đổi theo luật mới: prOv4c BT-8 (bỏ "MT0 vẫn một ô Band"), keHoachTest, prDot9 5b, prDot20b D20B-5 và D20B-8, prOv3a, prDauVao.
- D62c-1a, 1b chưa chạy trên mã cũ để thấy đỏ.
- Writing, Speaking mới gõ một phần tiêu chí là nháp, chưa có điểm: lưu nháp không có nút Hoàn tác, như trước.
- Đã sửa: thông báo có nút Hoàn tác che nút "Đóng" của hộp nhập điểm (có từ trước, ở cả 1440 và 1280). Hộp mở lấn vào góc phải dưới thì thông báo sang góc trái dưới; hộp ở bên trái, hộp đã đóng và các màn khác giữ nguyên chỗ. Sửa ở `HopNhapDiemHop.tsx` (`data-lan-toast`) và `index.css`; phép kiểm D62c-6. Đo ở bảng Mock Test của lớp và lưới trang Test, hai cỡ: không lần nào che, Hoàn tác vẫn bấm được.
- Đã sửa: ở bảng Mock Test của lớp, ô W1, W2, S lưu đổi giữa 4 tiêu chí và chỉ Band thì hộp tự đóng (có từ trước, cả hai chiều). Gốc: thẻ tiêu chí (`TheTieuChi`) chỉ bọc ô khi có tiêu chí, nên React dựng lại ô. Nay khung luôn bọc; bảng "Điểm theo lượt" ở Hồ sơ lớp dùng chung khung đó. Hộp ở lại, "✓ Đã lưu", Hoàn tác về đúng số ở cả hai chiều. Thẻ tiêu chí cũng thôi đè lên tên hộp đang mở. Phép kiểm D62c-7; đã bấm thử W1, W2, S và một ô ở Điểm theo lượt.
- Lưới trang Test không có lỗi này: chân hộp ở đó chỉ có "Lưu · đóng" và "Lưu · bài tiếp ›", đóng là chủ ý.
- Đã sửa: chấm bù ở ô "chưa chấm" (bài quá 30 ngày) xong thì hộp tự đóng, ở bảng Mock Test của lớp và Hồ sơ HV (có từ trước). Ô đổi thành điểm, có chỗ thành chữ thường, nên hộp nay do cả khối giữ (`KhungGiuHop` ở `NutDiemMt.tsx`), không do ô. Hộp ở lại, "✓ Đã lưu", Hoàn tác về đúng "chưa chấm". Phép kiểm D62c-8; đã bấm thử ở bảng Mock Test (W1, L) và Hồ sơ HV (kiểu Bảng, kiểu Biểu đồ, khung thi thật). Không đổi ai được chấm bù.
- Panel lượt (Phân tích › SOS) không có lỗi này: hộp vẫn ở lại. Ô phía sau còn ghi "chưa chấm" sau khi lưu, vì panel báo cáo không tự tải lại; mã không đổi.
- Thấy thêm, chưa sửa (có từ trước, ở cả ô có điểm): trong khung thi thật của Hồ sơ HV, bấm Hoàn tác xong rồi bấm Esc thì đóng cả hộp điểm lẫn khung, vì con trỏ đã rời hộp. Không mất điểm.
- Hoàn tác một phần (điều 5) mà lượt còn bước đang xin Head bỏ thì theo luật 62g: thẻ tự đóng, bước chạy như thường.
- Tin `tudong:` cũ của tháng 11 không nằm trong bản chụp.
- Hai phép kiểm cũ `prOv1c` OV1c-5 và `thanhPhanChung` L17 cần sửa theo N541 trước khi chạy check đầy đủ (mục "Sửa sau rà").

## Để bấm thử cuối
- GV: nhập MT0 cả bốn kỹ năng ở Lịch Test và ở phiếu HV, xem Overall và cột Đầu vào.
- GV: nhập môn cuối cho HV ra SOS, bấm Hoàn tác, rồi xem Công việc, chuông và hồ sơ HV.
- GV lưu ra SOS, người khác viết mô tả Case, GV bấm Hoàn tác: thông báo phải nêu tên Case giữ lại.
- Hoàn tác khi hộp nhập còn mở và đang gõ môn khác.
- HV còn việc SOS của MT trước: nhập nhầm môn cuối MT mới, Hoàn tác, xem việc MT trước về lại; nhập đúng, xem nó khép lại.

## Chú thích `ponytail:`
Không thêm chú thích nào.
