# Bàn giao Đợt 71b · nhóm 6 (đóng khung mất chữ) và nhóm 10 (panel Case)

Nhánh `claude/dot-71b`, gốc `a7663b2a9`. Nhóm 6: `3a7645119`. Nhóm 10: commit ngay sau. Chưa mở PR, chưa `npm run check` đầy đủ, chưa mở web, chưa chụp ảnh.

## Đã sửa
Ca kiểm ở `server/src/tests/prDot71b.tests.ts`: chạy component thật bằng React thật trên DOM giả (`domGia.ts`), không mở database.

| Lỗi | Sửa | Ca |
|---|---|---|
| K7-L01 form trong panel Case | Khung nằm trong khung khác báo "đang sửa" lên khung ngoài (`KhungPanel`, context `KhungNghe`); ✕, đổi việc, rời trang chỉ một nơi hỏi | 6a–6e, 6g1 |
| K7-L03 Đề xuất sửa thông tin | So với lúc mở; form Không theo dõi cũng báo | 6f |
| K7-L18 Chốt Case điền sẵn | Chưa sửa thì không "Huỷ thay đổi", ✕ đóng ngay | 6g |
| K8-L07 Ghi chú lớp | Rời ô là lưu, "✓ Đã lưu · Hoàn tác"; lưu lỗi thì giữ chữ | 6h |
| K8-L09, L15 Xếp lịch Test | Bỏ tích, đổi cấp / lớp / đợt đều hỏi; tự chọn lớp còn học, có HV; 0 bài thì nút mờ | 6i |
| K4-L09 Tạo nhiều lớp | Lưới còn dở thì ✕ hỏi, cả khi đang ở "Một lớp" | 6k |
| K4-L10, L20 Thêm học viên | Dán lần hai nối xuống dưới; dòng nào cũng có ✕, có Hoàn tác | 6l |
| K7-L06 tự lưu | Gõ thêm lúc lần trước chưa về thì gửi tiếp; "✓ Đã lưu" (ở ô và chân panel) chỉ hiện khi đúng chữ trên màn | 10a |
| K7-L02, L04 Đề xuất lại, Sửa tên Case | Báo "đang sửa" | 10b |
| K7-L05, L15 Nguyên nhân "Khác" | Đủ chữ thì chọn nhóm là lưu; thiếu chữ thì một câu, nút Xong mờ, ✕ hỏi | 10c |
| K7-L10 Xếp bù tuần sau | Báo đúng lỗi; "Thử lại" xếp bù lại, không bấm nhầm Lưu kết quả | 10d |
| K7-L11 hai PA cùng loại | Kèm vài chữ nội dung ở Phương án, Kết quả, lúc thu | 10e |
| K7-L13 bước Phương án đã ✓ | Thu một dòng "2 PA đang chạy · …", nút "Xem PA" | 10f |
| K7-L12 dòng nhiều HV | Mở và quay lại HV nào cũng cuộn tới form kết quả | 10g |
| K7-L17 hai nhãn "Nội dung" | Nhãn trên đổi thành "PA" | 10h |
| K7-L22 tên Case lúc xoá | Đầu panel, câu hỏi, dải đã xoá đọc chung `tenCaseHien` | 10i |
| K7-L25 một HV hai PA | Tên HV ở đầu panel, không cột danh sách | 10k |

**Bước Phương án không thu khi:** đang thêm PA, đang mở form xác nhận / kết thúc, vừa xoá PA, hoặc có PA chờ xác nhận, chưa chạy, chờ Head (duyệt, xoá, kết thúc, đổi, xin ý kiến), Head vừa từ chối đổi. Vào thẳng một PA thì bung sẵn.

**Chữ phân biệt hai PA:** trên bản chép dữ liệu thật có 35 Case có PA cùng loại cùng chạy; 7 Case giống nhau tới 40 chữ đầu, 4 Case giống hết. Vì vậy mở đầu giống nhau thì lấy từ chỗ khác nhau ("… phần hai"), giống hết thì lấy ngày bắt đầu. Giống cả ngày thì hai dòng vẫn như nhau.

## Không làm theo đề xuất
- **K7-L17, bỏ khung phần chỉ đọc:** giữ khung. Bảng hai cột này theo khung v75 (chú thích trong mã), bỏ thì phải hỏi chủ SP.
- **K7-L15, bỏ câu vàng để dùng câu đỏ:** làm ngược lại. Câu đỏ chỉ hiện khi rời ô nên chính nó đẩy nút xuống; giữ câu vàng có sẵn từ đầu.

Không lỗi nào bị bác: cả 21 lỗi đều thấy trong mã.

## Nơi lồng khung
| Nơi | Trong khung nào | Trước | Nay |
|---|---|---|---|
| `CasePanel` Xác nhận Case, Thêm PA, Chốt Case, form trong thẻ PA (`KhungTrongThe`, 4 chỗ) | Panel Case | ✕ của panel đóng luôn (trừ form tự báo, có thể hỏi hai lần) | ✕ của panel hỏi một lần |
| `CaseLo` (`KhungTrongCot`) | Khung nhiều HV, `tuHoi` | Hỏi tại thân đang giữ chữ | Như cũ, hỏi một lần |
| `CotCaseHv`, `CaseLuotKn` (`KhungTrongCot`) | Cột hồ sơ HV, lượt Test; không có khung ngoài | Form trong Case không báo lên Case | Báo lên Case; rời trang bị hỏi |
| `BangQuyDoiAdmin`, `SuaCaLopPanel` (`tuHoi`) | Không lồng | Tự hỏi | Như cũ |

Mọi `KhungPanel` khác khai `daSua` không nằm trong khung nào nên chạy như cũ. Nơi đổi cách khai `daSua`: `ThaoTacCase` (Chốt Case), `DeXuatSuaPanel`, `ClassCreatePanel`, `NganXepHangLoat`. Nơi mới gọi `useBaoDangSua`: `CaseSosControls` (Không theo dõi), `CasePanel` (Nguyên nhân, Đề xuất lại), `NganCase` (Sửa tên).

## Câu K19
| Mã | Trả lời | Phép kiểm |
|---|---|---|
| B2, U2, U4 | Không đổi "Quay lại việc chính" và khối Tuyến | phép kiểm cũ |
| C2 [B] | Dòng gộp mở đúng form của HV, từng HV tự lưu | 10g; bấm thử 3 |
| C3 [M] | Không đổi số đếm; một HV thì đầu panel ghi tên | 10k |
| E1 [B] | Ghi chú lớp và Bỏ dòng có Hoàn tác | 6h, 6l; bấm thử 5, 6 |
| F2 [B] | Nút Xong mờ có câu lý do ngay trên | 10c |
| F3 [M] | Không đổi quyền, không đổi API | – |
| U1 [B] | Việc Kết quả PA: form nằm trong tầm nhìn | 10f, 10g; bấm thử 2, 3 |
| U21 [B] | "Đã lưu" chỉ khi đúng chữ trên màn | 10a |

A, D, G, H, I: không sinh việc, không đổi tin, sự kiện, số liệu, migrate. **Tốc độ + compute:** không thêm request; tự lưu gửi thêm một lần khi có chữ gõ thêm.

## Để bấm thử cuối
1. **GV, panel Case:** + Thêm PA, gõ một chữ, bấm ✕. Hỏi đúng một lần; "Ở lại" thì chữ còn. Mở lại, không gõ, bấm ✕: đóng ngay. Lặp lại với Chốt Case, Sửa tên, Đề xuất lại.
2. **GV, việc Kết quả PA của một HV:** bước Phương án còn một dòng, form nằm trong màn; "Xem PA" bung, "Thu gọn" thu. Xem ở 1440 và 1280, cả Case đủ 3 PA (dòng có thêm câu "Đủ 3 PA").
3. **GV, dòng Kết quả PA nhiều HV:** mở là thấy ô Tiến triển; bấm HV khác rồi quay lại vẫn thấy. Dòng chỉ một HV: tên HV ở đầu panel, không cột trái.
4. **Head, Case có PA chờ duyệt:** bước Phương án vẫn bày đủ, thấy nút duyệt.
5. **Admin, Kế hoạch Test:** + Ghi chú lớp, gõ rồi bấm ra ngoài: "✓ Đã lưu · Hoàn tác". Xếp lịch Test: bỏ tích một HV rồi ✕ thì hỏi.
6. **Admin, + Thêm học viên:** dán hai lần thì đủ cả hai; bỏ một dòng rồi Hoàn tác. **+ Lớp:** gõ ở Nhiều lớp, sang Một lớp, ✕ thì hỏi.
7. **`KhungPanel` là khung của mọi panel:** mở thêm một panel việc thường, một panel hồ sơ HV, một panel quản trị; chưa gõ thì ✕ đóng ngay.

## Thấy thêm, chưa sửa
- `CotCaseHv`, `CaseLuotKn`: gập Case khi form còn chữ thì mất chữ, không hỏi.
- Xếp nhiều MT (`NganXepLichMt`): đổi khung, hoặc đổi "theo tuần ↔ theo học viên", bỏ phần đã chỉnh.
- Nguyên nhân Case: bấm hai nhóm thật nhanh thì lần sau có thể bị báo "Case vừa đổi" do chính lần trước.
- Tạo xong ở "Một lớp" mà lưới "Nhiều lớp" còn dở thì chuyển trang sẽ hỏi. Cố ý.

## Kết quả chạy
- `tsc` web và máy chủ: EXIT 0.
- Phép kiểm mới: 22 ca đạt. Trên mã trước khi sửa: nhóm 6 đỏ 8 ca (6b, 6d, 6e là ca canh giữ, đạt sẵn; 6g1 thêm sau, chưa đo trên mã gốc), nhóm 10 đỏ cả 10.
- Phép kiểm cũ có nhắc tới tệp vừa sửa: nhóm 6 chạy 5 lượt (800, 616, 878, 1037, 1228 ca), nhóm 10 chạy 4 lượt (731, 545, 1375, 735 ca), tất cả đạt.
- `kiem.mjs --tu 1280 --bo 63,19`: nhóm 6 còn 13 "phải sửa" (mã gốc 14), nhóm 10 còn 27 (mã gốc 27). Đều có từ trước, không thêm chỗ mới; phần lớn là viền focus, đã có luật chung ở `index.css`.
