# Bàn giao Đợt 81a · Lưới chấm lớp thường (N597, N598, N599)

Nhánh `claude/dot-81a-luoi-cham`. **Có migrate:** một bảng trống `tong_cau_lop`. Loại A, giữ mẫu B. Ảnh: `docs/anh/dot-81a/` (không commit).

## Từng mục

| # | Gốc | Cách sửa | Phép kiểm |
|---|---|---|---|
| 1 | Web tự đoán tổng của lớp mỗi lần vẽ, hai đề bằng số HV thì lấy số lớn | Số GV gõ ở "Tổng số câu" lưu vào `tong_cau_lop` theo lớp, bài, môn; đi kèm gói lưới. Chưa ai gõ: số hay gặp nhất, bằng nhau thì giữ số có bài chấm sớm hơn (`tongHayGap`). Quyền: máy chủ hỏi chính lưới, ai nhập được điểm môn đó ở bài đó thì ghi được | 81a-1, 1a, 1b, 1c, 1d |
| 2 | Ô tổng nhận ngay từng phím | Bấm là chọn sẵn; Enter hoặc rời ô mới nhận; Esc bỏ; sai thì "Từ 1 đến 999" tại ô; "✓ Đã lưu · Hoàn tác". Máy chủ từ chối tổng quá 999 (bài cũ đã lưu quá 999 vẫn sửa được điểm). Xoá trống = bỏ số đã nhớ | 81a-2, 2b |
| 3 | Ô "Vắng" tuần cũ bỏ chữ khi tuần mới có điểm | Giữ chữ, báo "Đã có 18/20 ở W4 SEP" tại ô, Enter đứng lại; rê chuột ghi cùng câu | 81a-3 |
| 4 | Hộp mở từ ⋯ không nhận tên HV | Dời lịch, Vắng, Lịch sử ghi tên HV · lớp · tuần | 81a-4 |
| 5 | `PanelQuaHan30` truyền `tongCot={null}` | Điền sẵn tổng của lớp, cùng hàm với lưới (`GET /regular/attempts/:id?tong=1`) | 81a-5b, 11 |
| 6 | Web coi mọi môn từng vắng là huỷ vì vắng | Máy chủ trả `huyVang`; huỷ tay thì chỉ ghi "đã huỷ" | 81a-6, 6b |
| 7 | Câu dưới cặp ô rơi trúng vạch hàng | Panel nhấc cặp ô 7 px, hàng vẫn 62; danh sách quá 30 ngày cách ô 4 px. Đo thật: chữ cách đáy hàng 4,5 đến 6,5 px | 81a-7 |
| 8 | Hai dấu ✓ (cạnh ô và góc ô) | Bỏ dấu góc ô; hộp báo lỗi lưu có tên HV | 81a-8 |
| 9 | Ô bị gỡ khi lưu nên con trỏ rơi | Vắng, Hoàn tác, Alt + ↓ rồi Esc đều về ô điểm của đúng HV, môn | 81a-9 |
| 10 | Mọi ô đều trong đường Tab | Lưới có ô mình nhập được thì Tab chỉ đi các ô đó; lưới chỉ xem giữ như cũ | 81a-10 |
| 11 | Lưu xong phải bấm bài kế | Tự mở bài kế của mình; bài kế là MT thì con trỏ tới nút của bài đó | 81a-11 |
| 12 | **Giữ nguyên**, xem dưới | | 81a-12 |
| 13 | **Đúng luật, không sửa**, xem dưới | | 81a-13 |
| 14 | N599 (thêm vào kế hoạch lúc đang làm) | Chưa chấm đủ: "1/4 môn đạt", mẫu số trừ môn đã huỷ, chữ mờ; đủ môn thì màu như cũ; Final, Pre FOU vẫn % | 81a-14, 78e-10 |

Sửa thêm khi soi ảnh: ở danh sách quá 30 ngày, nút "Vắng → huỷ" (có từ 78e) tràn khỏi panel, nay hai dòng, nằm trong cột.

**Mục 12, vì sao không cho Hoàn tác.** Máy chủ chỉ cấp quyền hoàn tác khi lần lưu không kéo theo gì ngoài ô điểm. Đã thử trên bản demo: sửa điểm làm đổi đạt / chưa đạt rồi lưu lại điểm cũ, cả hai chiều, dữ liệu không về như trước: còn Case, PA, tín hiệu, mốc, chuông, việc Trao đổi với PH, sổ nghĩa vụ. Nút Hoàn tác lúc này sẽ nói sai. Muốn có thì làm như MT (chụp trước khi lưu, `chupTruocLuu` / `hoanTacDiemMt`, N539 ⑦): một đợt riêng.

**Mục 13, vì sao đúng.** `vaoChamTest` (39a-2): L, R, W thi tuần này chờ hết tuần mới vào Công việc, Speaking có ngay. MB PET 01 thi W3 SEP, ngày demo 14/09/26 nên chỉ thấy S; dời sang 21/09/26 thì bài L hiện.

## K19

| Mã | Trả lời | Phép kiểm |
|---|---|---|
| E5 | Hoàn tác của "Tổng số câu" trả về đúng số trước, hoặc về "chưa ai gõ". Nó chỉ đổi số điền sẵn, không đổi điểm đã lưu. Chỗ không trả đủ (mục 12) thì không cho Hoàn tác | 81a-1b, 81a-2, 81a-12 |
| F3 | Gọi API thẳng: GV môn khác, người ngoài lớp bị 403; bài, môn, số sai bị từ chối | 81a-1c, 81a-2b |
| H1 | Lưới, màn một kỹ năng, danh sách quá 30 ngày cùng dùng `tongHayGap` và `tong_cau_lop` | 81a-1a, 81a-5b |
| I1 | Migrate 81a trên bản chép `mig.sqlite`: thêm đúng một bảng rỗng, không bảng nào khác đổi; lần hai không đổi gì; khoá ngoại 0 lỗi; cùng hình với `schema.sql` | 81a-1d + chạy thật |

## Tốc độ + compute
Mở lưới: 23 câu, không thêm câu hay request (tổng đi kèm câu đọc lớp). Lưu tổng: 24 câu, trong đó 1 câu ghi bảng và 1 dòng nhật ký. Mở bài ở danh sách quá 30 ngày: thêm 3 câu; trang lượt không đọc phần này. Trần `TRAN_TONG_CAU` ở `tocDoDuong.ts`.

## Đã kiểm
- `prDot81a` 21 phép. Với web cũ, 11 phép lưới đỏ (mục 1 đến 4, 6 đến 11, 14). 81a-12, 81a-13 xanh sẵn vì giữ hành vi cũ. Các phép máy chủ không có lượt đỏ riêng vì hàm và bảng chưa tồn tại.
- Mọi tệp kiểm liên quan 1244 đạt; chuỗi nhóm 1 919 đạt; `typecheck`; mười `kiem-*`. **Chưa chạy `npm run check` đầy đủ.**
- Sửa phép kiểm cũ: `dot26Vang` D26-2b (điều kiện dời sang hàm `thiTuanKhac`), `prDot78e` 78e-10 (N599).
- `kiem.mjs`: 3 "phải sửa", đều là chỗ cũ hoặc báo nhầm (viền bàn phím nằm ở `index.css`; ☑ ở `MenuDong`).

## Để bấm thử cuối
1. Hai GV cùng mở một lớp, một người gõ "Tổng số câu": người kia tải lại thì thấy số mới.
2. Gõ cả cột bằng Enter khi cột có hai đề khác tổng.
3. Vắng, Hoàn tác, Alt + ↓, Esc trong panel bốn môn ở 1280.
4. Danh sách quá 30 ngày: nhập liền nhiều bài, có bài MT xen giữa.
5. Giao diện tiếng Anh ở các câu mới: chưa nhìn trên màn.

## Nơi còn đếm kiểu cũ khi chưa chấm đủ môn (mục 14, để nguyên theo lời PTA)
Đếm trên số môn đã chấm ("1/3 môn đạt"):
- Trang một lượt, và chữ rê chuột ở cột Kết quả của lưới: `ketQuaThuong` (`chamDiem.ts`).
- Việc và phiếu Trao đổi với PH, Phối hợp SOS (`phoiHop.ts`); hồ sơ HV, bảng các lượt, chỉ khi lượt đã xong mà thiếu môn: `nhanKetQuaThuong` (`lopThuong.ts`).
- Hồ sơ lớp, bảng HV, cột Kết quả: `ketQuaGanNhat` (`hocVienLop.ts`, `BangHoSoLop.tsx`).
- `attemptProgressView` (`display.ts`) có câu "1/3 môn đạt · tạm thời" nhưng hiện không màn nào gọi kiểu lớp thường.

Đã đếm trên đủ số môn: câu tóm tắt hồ sơ HV (`hoSoHocVien.ts`, `standing.ts`), phần Thực trạng của mô tả Trao đổi với PH (`phoiHop.ts` `datMon`). Hành trình ghi "tạm thời" khi chưa đủ môn, không ghi số môn đạt.

## Nên biết
- Mục 14 theo đúng kế hoạch "chữ rê chuột giữ nguyên": viên ghi "1/4 môn đạt" nhưng rê chuột vẫn mở đầu "1/3 môn đạt · còn P chưa chấm". Nên đổi cho khớp, một dòng, chờ PTA.
- Mục 10: GVCN muốn mở ⋯ ở môn của GV khác thì dùng chuột.
- Bản có lớp dữ liệu cũ phải chạy migrate trước khi mở lưới, vì lưới đọc bảng mới.
