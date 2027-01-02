# Đợt 93 · Dịch được Mô tả, Kết quả và Bình luận của mọi việc (N632)

02/01/2027. Một phiên code, một PR. Giao khi Đợt 91 đã vào main (chung tệp `KhoiEmBaoPh.tsx`, `PanelBaoPhNhieu.tsx`, `KhoiTuyen.tsx`, `XuLyDaXong.tsx`). Không migrate, không đổi quyền xem. Nút theo mẫu sẵn có, không cần mẫu mới (K10). Model: Opus bản mới nhất · high (phương án B: Sonnet bản mới nhất · high). Luật: B17 đến B22, D16, D17, N19, N120, N187, N228.

## Hiện trạng (đã đọc mã và bản chép)
Nút Dịch đã có (`web/src/ui/ChuDich.tsx`, `POST /dich` → `server/src/dich/dich.ts`), chạy hai chiều: chữ khác ngôn ngữ giao diện thì hiện nút. Giao diện tiếng Anh thấy nút ở chữ Việt, giao diện tiếng Việt thấy nút ở chữ Anh. Đã có ở Mô tả của phần lớn loại việc, Case, PA, vi phạm, nhận xét, bình luận, bàn giao.

Thiếu đúng chỗ chủ SP cần: bản chép có 717 trên 733 Kết quả và 261 trên 262 Mô tả việc giao tay viết bằng tiếng Việt, GV nước ngoài không có nút để đọc.

| Chỗ | Nay | Tệp |
|---|---|---|
| **Kết quả / ghi chú** của mọi loại việc, kể cả meeting, việc giao tay, ô Kết quả mở ngay ở bước Tuyến | không có nút | `OKetQua` trong `KhoiGiaoViec.tsx` |
| **Mô tả việc giao tay**, việc con giao tay | không có nút (`dich` bỏ khi `chuTep` là `task`) | `OMoTa` trong `KhoiGiaoViec.tsx` |
| **Mô tả việc chính** ở việc con giao tay, ở thanh gập, ở panel vi phạm | không có nút | `OMoTaChinh`, `MoTaChinhGap`, `KhoiViecChinh.tsx` |
| Trao đổi với PH nhiều HV: Mô tả, Kết quả từng HV | không có nút | `PanelBaoPhNhieu.tsx`, `KhoiEmBaoPh.tsx` |
| Lần xử lý vi phạm đã xong: Mô tả, Kết quả trao đổi với PH | không có nút | `XuLyDaXong.tsx`, `TangViPham.tsx` |
| Bước của Tuyến: Nội dung; bảng Phối hợp: ghi chú, kết quả | không có nút | `KhoiTuyen.tsx`, `BangPhoiHop.tsx` |
| Kết quả PA, Lịch sử Case: chỗ nào còn `ChuNhe` trần cho chữ người gõ | một phần | `CasePanel.tsx` |

**Bình luận** (chủ SP nhắc thêm: "cả comment/ bình luận ở dưới task nữa nhé"): nút Dịch đã có ở từng bình luận và trả lời, mọi panel việc và Case (`BinhLuanViec.tsx`, nguồn `viec_binh_luan`). Bản chép: 127 bình luận tiếng Việt, 22 tiếng Anh, máy nhận đúng ngôn ngữ cả. Còn một lỗi: nguồn này trả `studentId: null` nên **tên HV trong bình luận không được che** trước khi gửi dịch, trái N120.

## Làm
1. **Máy chủ:** thêm nguồn vào `NGUON_DICH`: Kết quả của việc (đọc qua `xemGiaoViec`, cùng cổng `requireDoc`), Mô tả và Kết quả việc giao tay (cùng cổng đọc của việc đó), Mô tả việc chính của việc giao tay. Máy chủ tự đọc chữ, trình duyệt không gửi chữ lên. Chữ máy chủ đọc phải đúng chữ đang hiện (so `gocBam`), gồm Kết quả cũ của Trao đổi với PH (`viec_bao_ph_lan.ghi_chu`). Người chỉ xem qua Tuyến: thấy chữ nào thì dịch được chữ đó, không thấy thì 403.
2. **Web:** `OKetQua`, `OMoTa`, `OMoTaChinh` truyền `dich` cho `OChu`, một chỗ sửa cho mọi panel. Các chỗ còn lại trong bảng thay `ChuNhe` bằng `ChuDich` hoặc thêm `anGoc`. Rà tiếp mọi nơi hiện Mô tả, Kết quả người gõ (grep `<ChuNhe`), thiếu thì thêm vào bảng ở bàn giao.
3. **Giữ:** bấm chữ vẫn là sửa, sửa luôn trên chữ gốc; bản dịch chỉ để đọc, không lưu đè. "Xem bản gốc" như nay. Đang gõ thì không hiện nút. Chữ sửa xong thì bản dịch cũ bỏ.
4. Câu hệ thống tự viết trong Mô tả đi theo từ điển Anh như nay, không tốn lượt. Đoạn nửa câu hệ thống nửa chữ người gõ dùng `doan` (N187).
5. Giới hạn dịch giữ nguyên: 300 lượt một ngày cả trung tâm, 50 lượt một người (ngày nhiều nhất trong bản chép: 12 lượt). Tên HV, PH, email, số điện thoại che trước khi gửi.
6. **Che tên HV đủ ở mọi nguồn:** bình luận, việc giao tay, việc của cả lớp có thể nhắc nhiều HV. Nguồn trả về mọi HV của việc (HV của việc, HV của lớp khi việc gắn lớp), `tenCanCheLo` che hết. Việc không gắn HV hay lớp nào thì che theo HV các lớp người hỏi đang xem được, giữ trong một câu SQL. Bản nhớ cũ có tên chưa che của bình luận: xoá khỏi `ban_dich` lúc tăng `PHIEN_BAN`, không cần migrate dữ liệu khác.
7. **Bình luận:** giữ nút như nay; mở thử bằng tài khoản giao diện tiếng Anh ở việc giao tay, việc hệ thống sinh, Case, và phần Bình luận ở hồ sơ HV, chỗ nào thiếu nút thì thêm.

**Không làm:** tự dịch sẵn không cần bấm · dịch lý do trong Yêu cầu chờ duyệt (372 trên 379 tiếng Việt, người duyệt là người Việt).

## Kiểm
- Phép kiểm đỏ trước: mỗi nguồn mới dịch được hai chiều; người không đọc được việc thì 403; người chỉ xem qua Tuyến; chữ vừa đổi thì không gắn bản dịch cũ; tên HV đã che ở Mô tả, Kết quả, bình luận, kể cả bình luận nhắc HV thứ hai của lớp. Dùng `DICH_GIA=1`, không gọi OpenAI thật.
- Tốc độ + compute: không thêm request khi mở panel, chỉ gọi khi bấm Dịch; trần `POST /dich` ở `tocDoDuong.ts`.
- Ảnh trước và sau, giao diện Anh và Việt: việc giao tay, Trao đổi với PH một HV và nhiều HV, meeting, Xử lý vi phạm, Phối hợp SOS; panel đang mở và đã xong.
- Đụng quyền đọc: mô tả PR có bảng K19, PTA chạy `/security-review` (K30). `npm run check` đầy đủ một lượt.
- Hướng dẫn: câu nói nút Dịch có ở đâu thì sửa theo.
