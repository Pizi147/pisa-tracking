# Bàn giao Đợt 78e · Lưới chấm lớp thường phương án B (N597)

Nhánh `claude/dot-78e-luoi-cham`, gốc `a3e6a7fd0`. Không đổi máy chủ, không thêm câu SQL hay request. Đối chiếu mẫu: `khop-khac-78e.md` (có 3 câu [XM]).

**Cách sửa**
- `web/src/modules/fasttrack/ScoreEntry.tsx`: `ODiemThuong` bản máy tính có ô tổng mờ ngoài đường Tab, phím "/", xoá trống về `tongCot`, lỗi tổng đứng ở ô tổng, Tab kiểm như Enter; `DauDaLuu` tách riêng. Bản điện thoại (`lon`) và ô chỉ đọc giữ nguyên.
- `web/src/modules/cham/LuoiThuong.tsx`: hết chữ dưới ô (gộp vào `ghiChu`), `OHuyGo` nhận chữ trơn, `KetQua luoi` là một viên. Cột Kết quả 260 → 150. Bỏ phép tính hạn chung của panel vì hạn nay chỉ ở rê chuột.
- `web/src/index.css`: chỉ các lớp của lưới chấm; bỏ `.che-tong` và hai khối luật cũ của cặp ô trong panel.
- `web/src/ui/MenuDong.tsx`: thêm `tabIndex`. `LuotThuongPage.tsx`: bỏ `anCase` (nhãn Case không còn). Chữ tiếng Anh: `shared/i18n/en/dot78e.ts`.

**Phép kiểm**
- Mới: `prDot78e` 12 phép (10 đỏ trước khi sửa). 78e-7, 78e-11 xanh từ đầu: canh chấm trùng và bản điện thoại không đổi.
- Sửa vì cách mới: `dot26Vang` D26-2d, D26-2f; `prDot40a2` D40a2-2c, D40a2-2d.
- Đã chạy: mọi tệp có soi các tệp vừa sửa, chuỗi nhóm 1 (919 phép), `typecheck`, mười `kiem-*` của `check.mjs`. **Chưa chạy `npm run check` đầy đủ** (PTA xếp lượt).
- `kiem.mjs`: "45 phải sửa" đều là chỗ cũ của `index.css` và ☑ ở `MenuDong`, không mục nào thuộc lớp mới.
- Không thêm chú thích `ponytail:` nào.

**Để bấm thử cuối**
1. GV, Lịch Test, lớp thường: gõ cả cột bằng Enter, rồi cả hàng bằng Tab; gõ "30/38"; xoá trống ô tổng.
2. Gõ "-" rồi bấm Hoàn tác trong lúc ô khác đang gõ dở.
3. Bài quá 30 ngày của lớp thường (`PanelQuaHan30`): dữ liệu demo chỉ có bài Fast Track nên **chưa nhìn được trên màn**; dùng chung `ODiemThuong`.
4. HV vắng mà lần này là huỷ, lớp bốn môn, trong panel việc: nút hai dòng mới xem bằng chữ thay tạm, chưa qua dữ liệu thật.
5. Lưới gọn hai tầng trong panel việc không có tuần: mới xem bằng cách bật tạm. Ở đó Tab vẫn qua nút "Nhận xét" như trước.

**Nên biết:** "tổng của lớp" là số hay gặp nhất trong cột (luật cũ). Lớp 3 HV mà hai HV làm đề 19 câu thì 19 thành tổng của lớp, và ô 20 câu mới là ô vàng; gõ số vào "Tổng số câu" cuối bảng thì theo số đó.
