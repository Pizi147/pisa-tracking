# Bàn giao Đợt 71b · nhóm 6 (đóng khung mất chữ) và nhóm 10 (panel Case)

Nhánh `claude/dot-71b`, gốc `a7663b2a9`. Nhóm 6: `3a7645119`. Nhóm 10: `5a42d3409`. Lượt ba (lỗi rà mã, ba chỗ mất chữ cùng loại, soi màn thật): commit ngay sau. Chưa mở PR, chưa `npm run check` đầy đủ.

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

### Lượt ba
| Chỗ | Sửa | Ca |
|---|---|---|
| Case đủ ba PA (soi màn thật) | Một hàng tiêu đề, một hàng chữ | 10s |
| Gập Case (hồ sơ HV, lượt Test) khi form còn chữ | Gập chỉ ẩn, mở lại chữ còn; rời trang thì hỏi ở đúng Case đó | 10l |
| Đổi kỹ năng ở hồ sơ HV; gập hoặc đổi dòng kỹ năng, bấm lại "Thêm PA" ở trang lượt Test | Còn chữ thì hỏi (`boChuRoi`) | màn thật |
| Xếp nhiều MT: đổi khung, đổi cách xếp | Đã chỉnh thì hỏi | 10m |
| P2-1 Nguyên nhân: bấm nhanh hai nhóm, gõ mới Ghi rõ rồi bấm nhóm khác | Gửi lần lượt, lần sau dùng mốc của lần trước | 10n, 10o |
| P2-2 bước Phương án tự thu giữa lúc làm | Đã bung thì giữ bung tới khi người dùng tự thu hoặc mở lại khung | 10p |
| P2-3 PA bị Head từ chối | Đếm riêng "1 bị từ chối", không tính là đã xong, không làm bước ✓ khi chỉ có PA đó | 10q |
| P3-1, P3-2 Xếp lịch Test | Nút mờ thì ghi còn thiếu gì; chỉ chỉnh ô chọn thì hỏi "Bỏ thay đổi?" (`chan.chiChon`, cả Xếp nhiều MT) | 6i |
| P3-3 Thêm học viên | Đang lưu thì khoá ✕ bỏ dòng | – |
| P3-4 Ghi chú lớp | Lưu lỗi có "Thử lại"; bỏ dòng "Enter lưu · Esc huỷ" | 6n |
| Bấm lại tên Case khi đang sửa tên | Đã đổi thì ô không đóng (đóng bằng nút Đóng, Xong) | 10r |
| Đề xuất sửa: đổi loại thông tin | Mỗi loại giữ giá trị riêng, quay lại còn chữ | 6m |

**PA bị từ chối, khi nào tự bung:** hệ thống không nối PA mới với PA bị từ chối, nên lấy theo thời điểm. Sau lúc Head từ chối mà chưa có PA nào được lập trong Case thì mở Case là thấy sẵn thẻ; đã có thì thu, dòng thu vẫn ghi "1 bị từ chối". Case đã đóng thì không tự bung.

**Soi màn thật thấy và đã sửa (DOM giả không thấy được):**
- Khung nhiều HV: cuộn tới form thì cột tên HV trôi mất, không biết đang ghi cho ai. Cột vốn định dính lại nhưng khung bọc làm mất tác dụng. Nay cột đứng yên, dài thì cuộn riêng; tiêu đề "Kết quả" còn thấy trên form.
- Case đủ ba PA: dòng thu dài ba hàng, nút "Thu gọn" rớt xuống hàng dưới. Nay một hàng tiêu đề, một hàng chữ, 1280 và 1440 như nhau. Lúc thu thì ẩn nút "+ Thêm PA" đang tắt; bung ra có nút và lý do.
- Ghi chú lớp: ô gõ rộng hơn, chữ không bị cắt, "Đã lưu" không đè lên ô.
- Dòng báo thiếu ở chân panel lệch mép nút 4 px.

**Bước Phương án không thu khi:** đang thêm PA, đang mở form xác nhận / kết thúc, vừa xoá PA, hoặc có PA chờ xác nhận, chưa chạy, chờ Head (duyệt, xoá, kết thúc, đổi, xin ý kiến), Head vừa từ chối đổi. Vào thẳng một PA thì bung sẵn. Đã bung thì không tự thu.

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
- Thêm học viên: dán lần hai không kèm tiêu đề thì đọc theo mẫu cột chung, không theo cột của lần dán trước (cột thứ hai rơi vào Ngày sinh, báo lỗi đỏ ở dòng đó).
- Case đang gập mà còn chữ: dòng Case chưa có dấu "chưa lưu"; rời trang thì có hỏi.
- Tạo xong ở "Một lớp" mà lưới "Nhiều lớp" còn dở thì chuyển trang sẽ hỏi. Cố ý.

## Kết quả chạy
- `tsc` web và máy chủ: EXIT 0.
- Phép kiểm mới: 32 ca đạt. Trên mã trước khi sửa: nhóm 6 đỏ 8 ca (6b, 6d, 6e là ca canh giữ, đạt sẵn; 6g1 chưa đo), nhóm 10 đỏ cả 10; lượt ba đỏ 11 ca trên `5a42d3409` (6i, 6m, 6n, 10l–10s), không ca nào xanh sẵn.
- Phép kiểm cũ nhắc tới tệp vừa sửa: lượt ba chạy 6 lượt (855, 951, 768, 835, 605, 1212), tất cả đạt.
- `kiem.mjs --tu 1280 --bo 63,19`: các tệp của lượt ba còn 25 "phải sửa" (mã trước lượt ba 25), không thêm chỗ mới.
- Màn thật trên bản chép dữ liệu (đã migrate), tối, 1440, thêm 1280 cho Case ba PA và khung nhiều HV: ảnh trước / sau ở scratchpad, không commit.
