# Bàn giao S2 `vi-pham` (nhánh `claude/vi-pham-896467`)

Phạm vi: N158 · L60 · dữ liệu L61 (PR 1 máy chủ) — giao diện L61 / L62 / nút Xử lý cả cụm chờ mockup (PR 2).

## 1. Hiện trạng đã kiểm (main `9ca743526`)

| Bước | Tệp · hàm | Việc / tin sinh ra |
|---|---|---|
| Ghi vi phạm (một em / lô ≤ `LO_GHI_VI_PHAM` em) | `server/src/yThuc/violations.ts` `recordViolation` · `recordViolations` (một request cả lô) | `xuLy.ts` `baoKhiGhiViPham` mỗi em một lần: yêu cầu xử lý → tin `discipline` + việc `yt_xu_ly`; vừa đủ 3 vi phạm / 2 tuần → tin "Cần xử lý"; còn lại người ghi ≠ GVCN → tin Để biết `discipline_de_biet` "Vi phạm mới" (GVCN; lớp không GVCN → QL chi nhánh). GVCN tự ghi: không tin, máy tự ghi `ghi_nhan_luc` (= "Đã xem") |
| Trạng thái | `shared/domain/yThuc.ts` `trangThaiViPham` (một cửa `server/src/yThuc/trangThai.ts` `trangThaiYThuc`) | `moi` (chưa xem) · `da_ghi_nhan` "Đã xem" (`ghi_nhan_luc`) · bắt buộc `can_xu_ly` / `qua_han` (luật 3 / 2 tuần hoặc yêu cầu) · `cho_duyet` · `da_xu_ly` |
| "Đã xem" | `xuLy.ts` `ghiNhan` · `luuGhiNhan` · `boGhiNhan`; lô `lo.ts` `loGhiNhan`; đường `POST /students/:id/y-thuc/ghi-nhan` · `/bo-ghi-nhan` · `/classes/:id/y-thuc/lo/ghi-nhan` | Web: nút "Đã xem · n" ở `ClassYThucCard.tsx` · `StudentYThucSection.tsx` + lô. Việc `yt_xem` đã bỏ từ LG-11 |
| Xác nhận xử lý (đã là CẢ CỤM có bỏ tích) | `xuLy.ts` `xacNhanXuLy` → `luuXuLy` (nhận `violationIds` = các vi phạm tích; `viPhamChon` kiểm) · tick mặc định `macDinhTick` (shared) trả trong `yThucHocVien` | Việc `yt_xu_ly` chỉ khi bắt buộc (`mywork.ts` ~2125) |
| Đề xuất (cách khác mặc định) → Head duyệt | `xuLy.ts` `deXuat` · `guiDeXuat` → thẻ `y_thuc` · duyệt `duyet/` → `baoSauDuyetDeXuat` | Sau duyệt: TVV có Trao đổi với PH NGAY + GVCN "Đã thực hiện" (`yt_thuc_hien`) cùng lúc |
| Trả lại | `server/src/yThuc/traLai.ts` (`traLai`, `guiLaiTraLai`, `giuNguyen`…) | Việc `yt_tra_lai` cho người ghi (một vi phạm) / GVCN (cả lần) |
| TVV | `baoPhTvv.ts` (`sinhViecBaoPh`, `ghiKetQuaBaoPh`) | Việc `bao_ph_yt` |
| Tuyến | `tuyen.ts` (`vi_pham` khoá = lần xử lý · `em{id}` = đợt chờ) | Khung bước, theo dõi suy ra |
| Khung panel mọi việc | `worklist/giaoViec.ts` `xemGiaoViec` → `dungKhoi` (`GET /giao-viec/:loai/:id`) | Chỉ SOS có `viecChinh` (mô tả việc chính); việc Ý thức không có danh sách vi phạm |

**L60 đã có từ T4:** phép kiểm `TUYEN0-L60` (`server/src/tests/prTuyen0.tests.ts`) — ghi → TVV trả lại → GV sửa → GVCN đề xuất → Head duyệt → TVV ngay → trả lại lần → gửi lại → thu hồi, đúng người mỗi bước. Xanh trên main.

## 2. Thiết kế PR 1 (máy chủ)
1. **Bỏ "Đã xem"** — gỡ 3 đường + `ghiNhan` / `luuGhiNhan` / `boGhiNhan` / `loGhiNhan`; GVCN tự ghi không ghi `ghi_nhan_luc` nữa. Cột + dữ liệu cũ GIỮ (Lịch sử vẫn đọc "Đã xem · ai" của dòng cũ); trạng thái KHÔNG đọc `ghi_nhan_luc` nữa.
   Web: chỉ GỠ các nút "Đã xem" (không vẽ mới) để main không còn nút gọi đường đã gỡ.
2. **Tự vào lịch sử 2 tuần (tính lúc đọc):** vi phạm chưa vào lần xử lý nào, không bắt buộc, không "Không xử lý" → `moi` khi hôm nay < ngày ghi + 14; từ ngày ghi + 14 → `da_ghi_nhan` nhãn "Vào lịch sử". Bắt buộc (luật 3 / được yêu cầu) không tự vào lịch sử (vẫn là việc).
   Mốc = NGÀY GHI (`reported_on`), không ngày xảy ra: vi phạm ghi lùi ngày không biến mất ngay khi GVCN vừa nhận tin.
   Khôi phục (L07): vi phạm đã vào lịch sử vẫn chọn được vào lần xử lý (panel liệt kê ở nhóm gập, không tích sẵn — `macDinhTick.cuHon`) — không thêm cột.
3. **Xử lý cả cụm:** cụm = mọi vi phạm `moi` / bắt buộc của HV → tích sẵn; đường ghi giữ `violationIds` = các vi phạm TÍCH (an toàn hơn gửi danh sách bỏ tích: vi phạm ghi SAU lúc mở panel không bị xử lý ngầm).
   Tin "Vi phạm mới" của GVCN mở THẲNG panel Xử lý (cùng đường việc `yt_xu_ly`).
4. **Thông báo lô:** một request cả lô (đã có); đọc HV một lần cho cả lô, không mỗi em một câu.
5. **L61 dữ liệu:** `GET /giao-viec/:loai/:id` (khung mọi panel, đã tải) trả `viPham` cho việc Ý thức (xu_ly · da_thuc_hien · bao_ph của lần xử lý · tra_lai): danh sách vi phạm + nội dung + người ghi + trả lại đang mở + cờ `coTheTraLai`. Một câu thêm, không request mỗi dòng.

## 3. Tiến độ
- [x] Hiện trạng
- [x] Trạng thái + bỏ Đã xem (`vaoLichSuTu` shared; 3 đường gỡ → 404; web gỡ nút Đã xem / lô ghi-nhận)
- [x] Cụm / tin / lô (tin "Vi phạm mới" → `&mo=xu-ly`, Nhắc nhở giữ tab Ý thức; lô đọc HV một lần)
- [x] L61 dữ liệu: `KhoiGiaoViec.viPham` (`giaoViec.ts` `viPhamCuaViec`; `baoPhTvv.ts` `viPhamXuLy(mid, ids)`; `traLai.ts` `traLaiNhieuViPham`); chỉ đọc: không quyền nội dung → null, có → không Trả lại
- [x] Phép kiểm: prYt4 N158 (cụm bỏ tích, Lịch sử chọn được, tin mở panel), TUYEN0-L60 + L61, `TRAN_L61` — chạy riêng 603 + 391 đạt; tốc độ 93 đạt
- [ ] Xin lượt check → `/code-review high` → PR 1

Tốc độ: seed `GET /giao-viec/xu_ly` 12 → 16 câu (QL/QT, trần 23); bao_ph seed 20/19/19 không đổi; việc vi phạm 3 vi phạm: Trao đổi với PH (TVV) 18 · Đã thực hiện (Head) 19 câu.

## 4. Để PR 2 (giao diện, chờ mockup-v35)
- Khối vi phạm L61 + Trả lại tại chỗ (dữ liệu `viPham` đã có) · L62 "GV ghi # vi phạm" · nút Xử lý cả cụm có bỏ tích.
- Dọn nhóm "Đã xem trong 2 tuần" ở web (`daXemCuaSo`, `daXemCho`, `lsVua`) → theo nhãn "Vào lịch sử".
