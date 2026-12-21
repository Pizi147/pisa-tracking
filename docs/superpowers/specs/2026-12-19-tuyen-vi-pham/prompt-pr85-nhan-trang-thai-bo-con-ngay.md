# PR-85 · Một cặp nhãn trạng thái ở mọi panel việc, bỏ "còn n ngày" (N292)

**Model:** Opus 5.5 · high (B: Sonnet 5.5 · high). **Bấm thử:** ① ĐỦ (mọi panel việc, mọi vai). **Migrate:** không.
**Code khi:** PR-75, PR-78, PR-82, PR-84 đã merge (trùng tệp) và PTA nhắn "PR-85 bắt đầu". Trước đó chỉ đọc code + viết `ke-hoach-pr85.md` (≤ 80 dòng). **Mockup:** `D:/Github/Pisa-tracking/docs/anh/unslop-20-12/de-xuat.html` (+ `.png`), chủ SP duyệt CẢ 6 khung 20/12; đây là duyệt theo K15.
**Luật:** N292, N113, N247 ②, N251, N148, N307, N308 (hạn = ngày tô màu, không ⚠, không vòng tròn, không "quá hạn n ngày"). K4, K6, K8, K11, K15, K17.

## Làm
1. **Nhãn trạng thái.** Xong = "Hoàn thành" ✓ xanh nổi; chưa xong = "Chưa hoàn thành", vòng rỗng, màu trung tính. Một thành phần dùng chung (lấy từ `KhoiGiaoViec.tsx`), các panel khác gọi lại, không vẽ riêng. Chỗ lệch đã thấy trên main 20/12, soát lại sau khi gộp:
   `KhoiEmBaoPh.tsx` (170, 176) · `PanelMeeting.tsx` (153, 260) · `PanelBaoPhTvv.tsx` (298) · `KhoiViecChinh.tsx` (36) · `XacNhanXuLyPanel.tsx` (468) · chip ngoài panel: `BangLan.tsx` (206–208), `DanhSachHvLop.tsx` (269).
   Giữ: lần liên hệ "Chưa liên hệ được · lần n" (kết quả một lần gọi, không phải trạng thái việc), câu toast, nhật ký, dấu nháp (N98).
2. **Bỏ "còn n ngày"** ở mọi nơi, thay bằng ngày + màu sẵn có: `PanelTheoDoiBc.tsx` (91, kèm "quá n ngày") · `DemNguocYThuc.tsx` (15) · `BangVanHanh.tsx` (346–347) · `shared/domain/display.ts` (436) · `lichThiOv15f.ts` (63) · `quyCheVanHanh.ts` (120). Thẻ duyệt vẫn nói rõ ngày hết hạn và chuyện gì xảy ra khi hết hạn. Thêm phép kiểm quét mã: không còn chuỗi "còn {n} ngày" / "Còn {n} ngày".
3. **Các khung unslop chủ SP duyệt** (1–6): chủ SP đã duyệt cả sáu, làm đủ. Khung 1 `TabHocVienLop` (⋯ vẫn luôn thấy, ngày đã chốt vẫn ghi đủ ngày) · 3 `PanelTheoDoiBc` · 4 `ChuyenLopPanel` (một HV và nhiều HV) · 5 Mô tả bỏ câu lặp tiêu đề · 6 `KetLuanKhoa` (giữ nút Đạt / Không đạt, Cuối khoá). "Thiếu 6 / 6 phần" ở khung 2 là số minh hoạ: dùng số có sẵn, không thêm câu SQL theo từng dòng. Khung 2 áp cho mọi vai có bảng Công việc, thứ tự cột Lớp → Việc → Chi tiết → Hạn.

## Xong khi
`khop-khac.md` có bảng mọi loại việc × trạng thái → nhãn TRƯỚC / SAU · ảnh cả màn 1440 / 1280 từng panel · agent `nguoi-dung-bam-thu` · `npm run check` EXIT 0 · chữ Anh + hướng dẫn cập nhật.
**Tốc độ + compute:** chỉ đổi hiển thị, 0 request, 0 câu SQL thêm.

## Thêm 20/12 (N295 ⑭, chủ SP chốt)
- "Chờ GV sửa" → "Chờ GVCN sửa" ở mọi nơi khi người phải sửa là GVCN; vi phạm lẻ trả về GV đã ghi thì giữ "Chờ GV sửa".
- Lỗi PR-76 báo (vai TVV, báo PH đang chờ GVCN sửa): "Bước đang làm" và "Việc cần làm" ở hồ sơ HV / hồ sơ lớp phải nói cùng một điều với Đang theo dõi ("Chờ GVCN sửa"), không hiện hạn như việc TVV phải làm.
- Nút "Cập nhật kết quả thi thật" ở hồ sơ HV bị cắt chữ mép phải: sửa (K9).
- Không chạy cùng lúc với PR-87 (cùng `traLai.ts`, `tuyen.ts`, `board.ts`).

## Thêm 20/12 (N298 ⑦, chủ SP chốt)
- Đang theo dõi: một HV một lần xử lý vi phạm chỉ MỘT dòng (nay tới ba: Xử lý, họp, báo PH). Dòng ghi bước đang làm + người đang giữ; bấm mở panel lần xử lý. Hai lần xử lý khác nhau vẫn hai dòng; số đếm ở tab và badge theo đúng số dòng. Gộp từ dữ liệu đã tải, không thêm câu SQL theo dòng.

## Thêm 20/12 đêm (N305 ⑤ và đợt 1 để lại)
- Thẻ duyệt "Yêu cầu này đã xử lý hoặc tự đóng" → ghi đúng kết quả: "Đã duyệt" / "Đã từ chối" / "Tự đóng", kèm người và ngày nếu có sẵn.
- "Trao đổi với PH · Meeting CX/GĐCN": một tên ở Công việc, panel và Đã hoàn thành (nay hai nơi sau chỉ ghi "Trao đổi với PH").
- "Sắp nhận 1 HV" ở hồ sơ lớp: ghi tên HV, bấm mở hồ sơ (người có quyền xem).

## Thêm 21/12: hạn chỉ bằng màu (N308, chủ SP chốt)
- Bỏ ⚠ trước ngày quá hạn và vòng tròn trước ngày sắp hạn ở MỌI màn. Chỗ gốc: `DauQuaHan` (`ui/Nhan.tsx:19`, 18 tệp gọi) và `.cvA-hn.sap::before`, `.dau-han` (`index.css` ~2399–2404). Cách gọn nhất: `DauQuaHan` chỉ còn chữ ẩn "quá hạn" cho trình đọc màn hình, gỡ CSS ô 14 px; thêm chữ ẩn "sắp tới hạn" cho ngày vàng nếu chỗ đó chưa có. Ngày mọi dòng vẫn thẳng mép phải.
- Vẽ riêng: `ClassYThucCard.tsx:323` "○ Chờ GVCN quyết · hạn …" bỏ "○", ngày tô màu theo mức hạn. Soát thêm các dòng ghi hạn ở `TraLai`, `BangLuotPanel`, `TabBaoCaoPh`, `ThanhViecLop`, email / chuông / bản xuất (máy chủ).
- GIỮ ⚠ ở lỗi, "chưa lưu", chặn, xác nhận, "Gấp"; giữ vòng rỗng "Chưa hoàn thành" và dấu bước khối Tuyến; giữ nhãn "Khẩn".
- Phép kiểm `thanhPhanChung.tests.ts` ("B27 (16/12) + V22…") đang BẮT có ⚠: đảo lại thành cấm ⚠ / vòng tròn cạnh hạn, bỏ ngoại lệ `DauQuaHan`. Hướng dẫn và chữ Anh còn câu "quá hạn … có ⚠" (`shared/i18n/en/*`, bài hướng dẫn tương ứng): sửa thành "ngày đỏ".

## Thêm 21/12: danh sách việc một kiểu dòng (N307, mockup đã duyệt)
Mockup: `D:/Github/Pisa-tracking/thiet-ke/v45/danh-sach-viec-{1-truoc-sau,2-sang-hep,3-rong}.html`, ảnh ở `docs/anh/cong-viec-21-12/`. Chép ba tệp HTML vào nhánh và commit cùng PR. Tệp chính: `DanhSachViec.tsx` (`DongA`, `OChiTiet`, `HanA`, `DaiNhom`), `TabTheoDoi.tsx` (`DongTheoDoiViec`, `DongGop`), `HoTroHocVienTab.tsx` (hàng lọc), `.cvA-*` / `.cv-nhom*` ở `index.css`, chữ dòng theo dõi `server/src/classes/theoDoiBcPh.ts`.
1. Một khuôn cho mọi loại dòng (viết báo cáo, theo dõi báo cáo, chấm bài, PA, vi phạm, SOS, việc giao, đang theo dõi, đã hoàn thành). Không để dòng nào còn bố cục riêng.
2. Đang mở panel (khung hẹp), hai hàng: cột trái mã lớp (nhiều lớp ghi "5 lớp", không có lớp thì trống); hàng trên đối tượng đậm + nhãn S / RP, hạn sát phải; hàng dưới tên việc · lượt · tuần cùng một độ đậm + ô kỹ năng.
3. Chưa mở việc nào (rộng), một hàng thẳng cột Lớp · HV · Việc · Phụ trách · Hạn. Tên cột "Chi tiết" đổi thành "Việc". Đây là khuôn mới nhất, thay thứ tự cột ở mục 3 khung 2 phía trên.
4. Chữ: bỏ "Viết Báo cáo PH" (trùng tên nhóm), còn "Báo cáo tuần · W4 DEC"; dòng theo dõi "Thiếu báo cáo" + "Theo dõi Báo cáo tuần · W3 DEC"; nhiều lớp "Thiếu 4 lớp" + mã lớp mờ, quá ba thì "+n".
5. Việc con nằm dưới việc chính, thụt vào, không vạch ngăn. Việc xong: ✓ trước tên, ngày xanh, không ✓ thứ hai.
6. Đang theo dõi · Chờ duyệt · Lưu trữ cùng hàng với ô tìm và Lọc, cùng kiểu nút; bỏ hàng lẻ. Các tab nhóm thẳng mép trái khi xuống hàng.
7. Bỏ vạch xanh ở đầu nhóm; vạch chỉ còn ở dòng đang mở.
8. Giữ mọi thao tác: bấm dòng mở panel, "n HV ▾" mở danh sách, gập nhóm, Xem thêm, Khẩn, chọn nhiều, phím tắt, N298 ⑦ (một dòng mỗi lần xử lý ở Đang theo dõi).
Ảnh cần có: 1440 và 1280, tối và sáng, mọi loại dòng, cặp mockup | web. 0 câu SQL, 0 request thêm.

**Q3 đã chốt (N310, chủ SP 21/12 "Giữ chữ báo PH"):** bảng Ý thức giữ "đã báo PH" / "chưa báo PH"; chỉ đổi ô trạng thái trong panel việc.
