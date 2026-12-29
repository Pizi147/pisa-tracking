# Bàn giao Đợt 61, lô 8 và 9 (ý 60 đến 75)

Nhánh `claude/dot-61e-loi-bam-thu`, mỗi ý một commit (riêng 60 với 61, 68 với 69 chung). Không migrate, không đổi luật, quyền, người nhận tin. Phép kiểm: `server/src/tests/prDot61e.tests.ts`.

| Ý | Nguyên nhân | Sửa ở đâu | Đã kiểm |
|---|---|---|---|
| 60 | Thu tin "đã xong" chỉ chạy cho việc chính, nhánh Hoàn tác nhanh không thu | `mgmttasks.ts`: thu ở cả hai nhánh; Hoàn tác "Mở lại" báo lại đúng người, đúng chữ | D61e-60, bấm thật |
| 61 | Hoàn tác giao việc đi cùng đường Xoá nên báo "đã xoá việc" | `mgmttasks.ts` `xoaViec(…, hoanTac)`, `DELETE /mgmt-tasks/:id?hoanTac=1`; `PanelViecNhap.tsx`, `MucViecCon.tsx` | D61e-61, bấm thật |
| 62 | Khung lỗi trong panel dùng câu của cả trang HV; việc chấm đã hết chỉ trả câu chung | `ui.tsx`; `cases.ts` `caseDaXoa`; `moViec.ts` `hetViecCham`, nút Mở lớp ở `HoTroHocVienTab.tsx` | D61e-62 (cả người ngoài lớp), ảnh |
| 63 | Chuông dịch từng đoạn, thiếu mẫu "Bạn nhận {lop}" | `en/phanCongGv.ts` | D61e-63, ảnh |
| 64 | Đầu panel đếm HV cần ghi, lớp đã kết thúc thì bằng 0 | `BanGiaoPanel.tsx`: không còn ai cần ghi thì đếm HV đã có bàn giao | ảnh ("9 HV") |
| 65 | Dòng chờ và Rút lại nằm cuối panel, còn nút bấm ở ⋯ đầu panel | `NganCase.tsx`, `CasePanel.tsx`: dòng chờ ngay dưới đầu panel, vừa gửi thì cuộn tới | bấm thật (gửi, Rút lại), ảnh |
| 66 | Tên loại viết thường khi đứng đầu dòng; câu và mã lớp dài hơn hộp | `cauTin.ts` `cho_duyet`: viết hoa, "… chờ duyệt", có hạn thì bỏ mã lớp | D61e-66, ảnh |
| 67 | Duyệt, từ chối nhiều không trả thẻ nào huỷ được | `duyet/yeuCau.ts` `lamNhieu` (`huyDuoc`), `HopChoDuyet.tsx` `huyNhieu` | D61e-67, bấm thật 3 thẻ mỗi kiểu. Trả lời xin ý kiến: [XM] 1 |
| 68, 69 | Gói Hoàn tác thiếu số lớp và đi như lần đổi mới nên hỏi lại | `ThongTinLopPanel.tsx`, `api.ts` (`patch` nhận `hoi`) | D61e-68, bấm thật cả hai kiểu |
| 70 | Tên việc, câu "nếu …" ghi cứng Progress, Final | `baoPhTvv.ts` `nhanKetQuaBai`, `tuyen.ts`, `phoiHop.ts` | D61e-70 |
| 71 | Dán Excel không đọc mã tuần | `intake.ts` dùng `docTuanLich` như ô gõ tay | D61e-71 |
| 72 | Số giây ghi trong ngoặc như số lượng | `HopDoiMt.tsx`, `Drawer.tsx`, `TheYeuCau.tsx`: "· 5s" | ảnh |
| 73 | Cột điểm 64 px trong khi "✓ 30/40" cần 82; lớp đổi sang FOU còn môn tự đặt thì chia cột đều | `BangDiemLopThuong.tsx`: cột theo chữ thật; bảng rộng hơn 1040 px thì cuộn ngang | đo 1440, 1280 hết tràn, ảnh |
| 74 | Phần "Dừng hẳn" do ý 31 đã sửa; còn sót chuông HV mới của GV, Head | `intake.ts` `hoanTacNhap` | D61e-74 |
| 75 | Nhãn "Sau" ghi cứng | `ThanhTruocSau.tsx` | bấm thật bản Anh |

Phép kiểm cũ sửa theo: `prSuaViecXong`, `prN273d` (tin "xong" nay được thu), `prDot23b`, `prDot49b` (chữ chuông ý 66).

## [XM]
1. **Ý 67.** Trả lời xin ý kiến: máy chủ chưa có đường huỷ câu trả lời (chỉ có Sửa trả lời). Thêm thì phải quyết GV đã đọc câu trả lời thì sao.
2. **Ý 62.** Nhiều Case cũ mất không qua Thùng rác nên chỉ ghi được "Case này không còn". Việc chấm chưa chắc lý do thì ghi chung "đã chấm, đã huỷ, đổi lịch hoặc đổi người chấm". Tin Báo cáo PH của đợt đã bỏ (3 tin) vẫn ghi "Không tìm thấy việc.".
3. **Ý 64.** Số ở đầu panel là HV có bàn giao, nên ít hơn số dòng khi có HV "Không cần bàn giao".
4. **Ý 67.** Hoàn tác cả lô đi từng thẻ; thẻ nào không huỷ được thì ghi "Đã hoàn tác 2/3".
5. **Ý 68.** Đổi chương trình bỏ môn thì phân công GV môn đó có về khi Hoàn tác không: chưa kiểm.
6. **Ý 70.** Tên lưu lúc sinh việc: việc cũ giữ chữ cũ. Câu "Có nguy cơ, nếu …" chưa có bản Anh từ trước.
7. **Ý 60, 74.** Người bấm Mở lại rồi Hoàn tác không nhận lại tin của chính mình. Hoàn tác thêm HV mà có HV không gỡ được thì tin giữ như cũ.
8. **Ý 72.** Nút "Hoàn tác (9)" trên thông báo cũng đếm giây trong ngoặc, dùng ở mọi thông báo: chưa đổi.
9. **Ý 73.** Lớp vừa đổi sang FOU còn môn cũ: bảng 1160 px, ở 1440 khi mở cột Công việc thì nút ⋯ của dòng phải cuộn ngang mới thấy.

## Để bấm thử cuối
- Quản trị hoặc Head: dán Excel HV có tuần "W1 JAN" (ý 71); thêm HV rồi Hoàn tác, xem chuông GV và Head (ý 74).
- TVV: việc và chuông Trao đổi với PH của lớp chương trình tự đặt, HV trượt bài (ý 70).
- Mới xem ở phép kiểm máy, chưa bấm trên app: ý 70, 71, 74.
