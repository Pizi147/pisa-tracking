# N251 — Panel việc một khung, đóng / xong vẫn nguyên (rà 16/12 + kế hoạch)

Luật (plan.md N251, chủ SP 16/12): mọi loại việc = cùng khung panel (khối Phụ trách · Hạn · Theo dõi + phần đặc thù + Tuyến + Việc con + Bình luận + Nhật ký).
Xong / đóng / bị dừng = cùng panel, cùng nội dung + một dòng trạng thái; vẫn sửa, Hoàn tác về chưa xong, trong quyền từng vai; người theo dõi / trong tuyến mở được mọi bước.
CẤM màn rỗng ("Việc đã đóng", "Không còn …", "Đã lưu") thay cho nội dung.

## Khung chung hiện nay (đã kiểm, đường dẫn dưới `web/src/modules/`)
- `congViec/PanelViec.tsx:210-333` định tuyến; khung chung do `BocThan` / `KhungViecChung` (`congViec/KhungViecChung.tsx:31-83`) bọc ngoài: `KhoiGiaoViec`, `MucViecCon` (Tuyến + Việc con), `BinhLuanViec`, `LichSuGap`.
- Chỉ bọc khi dòng có `khungViec` hoặc khoá khớp `khungBuoc` (`PanelViec.tsx:154-177`). Máy chủ đặt `khungViec` ở `server/src/worklist/mywork.ts:1483/1498/1528/2051`, `loTrinh/buocTiep.ts:867`, `loTrinh/thiThat.ts:314`.
- Dòng ĐÃ XONG (`server/src/phanTich/viecDaXong.ts:154/179/288/309/311`) KHÔNG có `khungViec` → mất khung.
- `ui/KhungPanel.tsx:313`: có `quayLai` (màn con "‹ Quay lại") → bỏ khung.
- `MucViecCon.tsx:123` `khongTuyen`: Thi thật / Bước tiếp cố ý ẩn Tuyến.

## Vi phạm (xếp theo số lần người dùng gặp)
1. Cấp trang: link / chuông tới việc không còn trong danh sách → chỉ chữ "Việc này đã xong hoặc không còn." (`congViec/HoTroHocVienTab.tsx:838, 845-852`); biến thể chỉ còn Bình luận (`:847, :851`).
2. Phối hợp SOS theo lớp (`PanelViec.tsx` `PanelPhoiHop` :609-676): xong / mở từ Đã hoàn thành chỉ "Xong việc này ở {lop}" (`yThuc/BangPhoiHop.tsx:101-107`); dòng lớp thiếu khối giao việc, Tuyến, Việc con, Bình luận, Nhật ký; việc lẻ thiếu Bình luận, Nhật ký.
3. Dòng Đã hoàn thành mất khung: Thi thật / Bước tiếp (không khối, không Tuyến cả khi mở); Bàn giao GVCN / GVBM xong (`PanelViec.tsx:156-158`) chỉ còn Tuyến.
4. Chấm Speaking hết bài → chỉ "Không có bài Speaking chờ chấm" (`congViec/PanelChamSpeaking.tsx:82`).
5. Viết Báo cáo PH → chỉ "Không còn phần nào của bạn ở đợt này." (`classes/TabBaoCaoPh.tsx:711-716`).
6. SOS việc chính `hetCha` → "Không còn việc chính · SOS đã đổi", mất hết trừ Tuyến (`PanelViec.tsx:462-482`).
7. Xong mà không sửa / Hoàn tác được: `yThuc/XuLyDaXong.tsx:40, 80` (`mo={false}`); `congViec/PanelTraLai.tsx:224, 238`; `classes/BanGiaoGvPanel.tsx` không Mở lại.
8. `yThuc/KhaiBacPanel.tsx:78-86` lưu xong thay thân bằng hộp "Đã lưu".
9. Không có khung chung: `PanelXetKyVong` (khối giả :90-93), `PanelTheoDoiBc`, `yThuc/LoYThucPanel`, `KhaiBacPanel`, `KhaiBacLoPanel`, `PanelSauThi` → `PanelChotNgayThi`, `SuaThongTinMotEm`, `PanelPhanCongMon`, `PanelChonPhuTrach` (chữ trống :593-596), `XemXuLyPanel`; panel chấm (`PanelNhapDiem`, `PanelNhapDiemTuan`, `PanelChamSpeaking`) chỉ khối riêng.
10. Thiếu một phần: không Bình luận — `DaThucHienPanel`, `PanelHoiTinhHinh` (cả Nhật ký), `PanelPhoiHop` việc lẻ; không Tuyến / Việc con — `CasePanel` / `NganCase`, `PanelBaoPhNhieu`, `PanelBaoPhTvv` biến thể meeting (:410-414, :485), `PanelMeeting` nhánh dự phòng (:115-134).
11. Chữ trống ở ca biên: `BanGiaoPanel.tsx:296`, `BanGiaoGvPanel.tsx:151`, `DaThucHienPanel.tsx:156`, `worklist/MgmtTasksPage.tsx:244`.
Đã sửa trong PR đang mở: `XacNhanXuLyPanel` (PR-33), `PanelNhanTin` (PR-28). Ô "Vai trò của bạn không có khu Công việc" khi mở việc ngoài quyền (thấy ở ảnh N227 vai TVV) → gộp mục 1.

## Kế hoạch PR (sau khi PR-28, PR-33 merge — cùng tệp)
- **PR-38a · Khung chung tại gốc** (rà sâu `/code-review high`; Opus 5.5 high): ① mở việc theo id cả khi đã xong (máy chủ trả chi tiết việc + `khungViec`, có quyền theo vai) → bỏ mục 1; ② dòng `viecDaXong` mang `khungViec` như dòng đang mở → mục 3; ③ `KhungPanel` có `quayLai` vẫn giữ khung khi màn con là CHÍNH việc đó; ④ bỏ `khongTuyen` (Thi thật / Bước tiếp hiện Tuyến); ⑤ không quyền xem → không ô chữ; người theo dõi / trong tuyến mở được. Trần câu đường chi tiết + đo trước / sau.
- **PR-38b · Từng panel** (sau 38a; Opus 5.5 medium): mục 2, 4–11 — dùng `BocThan` cho mọi panel, bỏ mọi nhánh màn rỗng (thay bằng nội dung + một dòng trạng thái), thêm Mở lại / Hoàn tác theo quyền, đủ Bình luận / Nhật ký / Tuyến / Việc con.
  - **Chủ SP 16/12 (xem ảnh PR-38a):** "Chọn bước tiếp mà lại không có lựa chọn gì thêm à?" → `PanelBuocTiep` đã chọn chỉ hiện "Đã chọn: … · Đổi · Hoàn tác", ba lựa chọn giấu sau "Đổi". Chủ SP DUYỆT 16/12 ("Duyệt cả hai"): luôn hiện ba lựa chọn Kết thúc · Học tiếp · Lộ trình mới, cái đã chọn sáng lên (như panel Thi thật); bấm cái khác = đổi ngay + "✓ Đã đổi · Hoàn tác"; bỏ chữ "Đổi" (K4, K8). Cùng PR-38b: một dòng trạng thái, ngày dd/mm/yy.
  - **Chủ SP 16/12 (xem ảnh PR-38b #3071):** "chọn bước tiếp thì phải có thêm các lựa chọn như là target mới, lớp mới, môn học,... chứ" → panel đã chọn chỉ sáng nút + Hoàn tác, KHÔNG hiện chi tiết đã chọn (form chỉ hiện lúc bấm trước khi lưu). Chủ SP DUYỆT 16/12 ("Sửa như đề xuất"), làm trong PR-38b trước merge: dưới lựa chọn sáng hiện đủ ô đã lưu, sửa tại chỗ (lưu ngay ô, "✓ Đã lưu · Hoàn tác") — Lộ trình mới: Lộ trình · Target · Môn học · Lớp · Tuần bắt đầu · Số MT; Học tiếp: Target · Lớp · Kỹ năng học; Kết thúc / Tạm dừng: Từ ngày · Lý do · Có thể quay lại học. Máy chủ trả chi tiết từ `buoc_tiep_json` + lộ trình mới (chỉ đọc thêm, không migrate) (K4, K8).
- **Chia 16/12 (PTA duyệt đề xuất session PR-38b):** PR-38b = chỉ web, không migrate (Bước tiếp, một dòng trạng thái + dd/mm/yy, bỏ màn rỗng mục 2/4/5/6/8/11, Mở lại / Hoàn tác mục 7 bằng đường có sẵn, mục 10 cho panel đã có loại giao, dọn i18n; panel mục 9 hết màn rỗng). **PR-38c** = máy chủ + migrate (Opus high, `/code-review high`): khối Phụ trách · Hạn · Theo dõi cho ~13 panel mục 9 (mỗi loại khung là một bảng `viec_*`, `server/src/worklist/khungViec.ts:14-21`) + Tuyến / Việc con cho Case. [XM] chờ chủ SP: loại nào thật cần Phụ trách / Hạn, loại nào chỉ cần Bình luận + Nhật ký (K3).
- **PR-38b MERGE 16/12 (#3071, 68a497746)** — chủ SP duyệt ảnh. [XM] sang PR-38c (`khop-khac.md` cuối): Bàn giao GV + `ban_giao_mon` cần máy chủ (Mở lại / mở theo khoá) · dòng lớp Phối hợp SOS thiếu khối giao việc; N220 `MgmtTasksPage` chỉ Bình luận · Case / NganCase, Meeting nhánh dự phòng, Báo PH TVV meeting chưa có Tuyến · khối Phụ trách / Hạn cho panel mục 9 · Bước tiếp: lộ trình "Khác" chưa đổi tên tại chỗ, "Thi tiếp" đã điền chưa xoá tại chỗ (chi tiết đã chạy / có dữ liệu chỉ xem là CỐ Ý: Target qua duyệt Head, lớp qua Chuyển lớp). PR-38c chờ chủ SP chốt loại nào cần Phụ trách / Hạn.
- **Chủ SP chốt PR-38c 16/12 ("Chỉ xem, không đổi DB"):** ~13 panel mục 9 hiện khối Phụ trách · Hạn · Theo dõi CHỈ XEM từ dữ liệu sẵn có (người làm theo vai + hạn đang tính) + Bình luận + Nhật ký; panel vốn giao lại được thì giữ. KHÔNG thêm bảng `viec_*`, KHÔNG migrate (K3: việc hệ thống tự giao theo vai, đổi người / dời hạn không đổi đầu ra). Kèm các [XM] web / máy chủ không migrate của dòng PR-38b MERGE.
- Cổng nghiệm thu chung: ma trận loại việc × trạng thái (đang làm / xong / đóng / bị dừng) × vai (người làm, người theo dõi, Head, QT) — ảnh cả màn 1440 + 375; phép kiểm "không còn chuỗi màn rỗng" (grep các chuỗi trên trong `web/src` = 0, trừ danh sách rỗng ở trang danh sách).
