# Bàn giao N394: hạn đúng giờ VN khi trang để mở

Nhánh `claude/gio-han-n394-5f6019`. Đồng hồ chung: `web/src/lib/dongHo.ts`. Phép kiểm: `server/src/tests/prGioHan.tests.ts` (GH-1 … GH-14, đều đỏ trên mã cũ trừ GH-5 là phép giữ nguyên ngày demo).

## Cách chạy
- Phiên trả thêm `bayGio` (giờ máy chủ) và `ngayDemo`. Web tính giờ theo `bayGio`, không theo đồng hồ máy.
- Một hẹn giờ cho cả trang, tới mốc gần nhất: nửa đêm hoặc giờ hạn kế tiếp có trong dữ liệu đang hiện. Mỗi 60 giây nó chỉ xem lại đồng hồ (phòng máy ngủ dậy), không gọi máy chủ, không vẽ lại.
- Qua nửa đêm: hỏi lại phiên một lần, rồi làm mới dữ liệu đang hiện. Qua giờ hạn: chỉ đường có hạn đó tải lại một lần. Tab ẩn thì đợi hiện.
- Mất mạng lúc sang ngày: giữ phiên, thử lại cách nhau ít nhất 5 phút; hạn có giờ của hôm qua vẫn đỏ.
- Đang đặt ngày demo: không tự đổi gì.

## Phần 3: chỗ | dùng giờ chưa | sửa gì
| Chỗ | Trước | Sửa |
|---|---|---|
| Công việc, Giao việc, tab Vận hành, tuyến, Trao đổi với PH, thi thật, hồ sơ GV | Đã dùng giờ | Giữ nguyên |
| Panel Trả lại, dải "Chờ GV sửa" | Bỏ giờ | `daQuaHan` ở `traLai.ts`, web nhận `gio` |
| Họp tuần: danh sách việc, lọc Quá hạn, việc nối của báo cáo | Bỏ giờ | `dueState` và `overdue` theo giờ |
| Chỉ số Phối hợp SOS quá hạn | Bỏ giờ | `daQuaHan` ở `phoiHop.ts` |
| Hồ sơ HV: Chọn bước tiếp, Cập nhật kết quả thi thật | Bỏ giờ | `viecHocVien.ts`, `profile.ts`, `PanelBuocTiep` |
| Thư nhắc việc: chia nhóm và xếp | Bỏ giờ | `chiaViec` theo giờ; thư không in giờ |
| Ô hạn ở hồ sơ HV, panel một HV, nội dung Trao đổi với PH, khung chỉ xem, việc con không mở được | Bỏ giờ | `ChipHan` nhận `gioMau` |
| Tab Ý thức của lớp và của HV (ô hạn, thứ tự) | Bỏ giờ | `HanO`, `badgeCho`, `soHanGio` |
| Đầu hồ sơ lớp, Tổng quan: chỉ trả số quá hạn | Đếm đúng nhưng trang không biết lúc nào số cũ | Gói kèm `moc` (hạn + giờ) |
| "Chờ GVCN sửa" (`SUA_LA_GVCN_SQL`) | Ngày UTC, sai từ 00:00 đến 07:00 | Ngày VN |
| `/hoc-vien-lop` nhớ 60 giây | Có thể trả bản hôm trước | Khoá nhớ thêm ngày |
| Việc chấm, Case, PA, Báo cáo PH, vi phạm chờ xử lý | Không đặt được giờ | Không sửa |

## [XM] thấy nhưng không tự sửa
1. Sổ nghĩa vụ và Phân tích (`demNghiaVu.ts`, `vanHanh.ts`, `dongQuaHan30.ts`, `tongQuanV5.ts` `dungHan`): tính đúng hạn / trễ theo ngày. Việc hạn 14:00 làm lúc 16:00 cùng ngày vẫn là đúng hạn.
2. Khoá và quyền theo hạn vẫn theo ngày: `lucHanYThuc` (`giaoViec.ts`), `nguoiGiuCha` (`sosCha.ts`).
3. Mở lại việc có hạn hôm nay nhưng đã quá giờ (`sosCha.ts`, `banGiaoGv.ts`): hạn không dời, việc mở lại là quá hạn ngay.
4. Quyền xem 7 ngày ở `yThuc/access.ts` dùng ngày UTC, lệch tới 7 giờ.
5. Dải "Chờ GV sửa", ô hạn tab Ý thức của lớp, hồ sơ HV (việc cần làm, panel một HV, Chọn bước tiếp), danh sách nội dung Trao đổi với PH và khung chỉ xem đỏ theo giờ nhưng không hiện con số giờ (lời giao không cho thêm chữ).

## Để bấm thử cuối
1. Để mở Công việc và một panel, gõ dở bình luận, qua 00:00: ngày hôm qua đỏ ở danh sách và panel, số ở đầu nhóm khớp, chữ còn nguyên.
2. Đặt hạn có giờ sau vài phút, để yên: qua giờ thì màu, số và thứ tự tự đổi, nút Nhắc việc hiện với người theo dõi.
3. Gập máy qua đêm rồi mở lại: đổi ngày trong vài giây, panel vẫn mở.
4. Hộp có ô ngày mở trước nửa đêm giữ ngày cũ; hộp mở sau nửa đêm lấy ngày mới.
