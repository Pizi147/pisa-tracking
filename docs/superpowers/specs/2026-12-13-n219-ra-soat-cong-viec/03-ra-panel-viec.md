# Rà panel Công việc: đồng bộ theo loại việc (chỉ đọc, 14/12)

Nhánh `pta/check-2897-2896` (main + #2897 + #2896). Chỉ grep / đọc tệp. Không chạy DB, dev server, check.
Bảng sự kiện HV: xem `docs/superpowers/specs/2026-12-13-n219-ra-soat-cong-viec/01-bang-ra-soat.md`, bản này không làm lại.

Ký hiệu: ✓ khớp luật (đã thấy trong code) · ✗ lệch · ? cần bấm thử / suy đoán · – không áp dụng.
Luật dùng: N100 (plan.md:256), N105 (:261), N113 (:269), N142 (:298), N150 (:306), N152 (:308), N212 (:355), CLAUDE.md "xử lý tại chỗ".

## Đường chung (áp cho mọi loại)

- Chọn panel: `web/src/modules/congViec/PanelViec.tsx:192-305` (`PanelMotViec`, `default` → null).
- Mở tại chỗ hay đổi trang: `web/src/modules/congViec/lamTaiCho.ts:29-58`. Sai thì `HoTroHocVienTab.tsx:492` gọi `navigate(it.href)`.
- `?viec=` (chuông, F5): `HoTroHocVienTab.tsx:400-404`. `chon` chỉ nhận việc có `lamTaiCho`; việc khác thành null → tra `/my-work/da-xong?khoa=` (:461-462) → "Việc này đã xong hoặc không còn." (:770).
- Chuông "⌄" ≤ 3 việc gấp: `web/src/modules/platform/HopChuong.tsx:282` → `duongTab(g.tab, x.key)` = `?viec=<khoá>`. Nguồn `shared/domain/chuong.ts:55-74`, KHÔNG lọc `lamTaiCho`.
- Tin thông báo: `shared/domain/duongHoSo.ts:273-308` (`n.duong` thắng).
- Nhắc việc (PR-TB3 B1): CHƯA có trên nhánh. grep web không thấy. Mockup `thiet-ke/2026-12-12-nhac-viec/nhac-viec-ghi-chu.md`: bấm dòng → panel Công việc.
- Gộp: `shared/domain/gopViec.ts:60-100`. `KHONG_GOP` gồm mgmt, meeting_*; sos_cha và việc con có `chaId` / `chaSos` không gộp.
- Hoàn thành bật/tắt: `LOAI_HOAN_THANH` `server/src/worklist/giaoViec.ts:1441` (bao_ph, phoi_hop, tinh_hinh, meeting, nhan_tin, da_thuc_hien) + van_hanh + sos_cha. Khớp danh sách N105 ✓.
- Dòng xong xuống cuối: `HoTroHocVienTab.tsx:415` (`xongCuoi`) ✓. Đã hoàn thành 30 ngày: :440-469 ✓.
- Xoá chỉ Bàn giao: `coTheXoa` `giaoViec.ts:1599`. Việc tay Xoá / Dừng ở ⋯: `MgmtTasksPage.tsx:206-229` ✓.
- Chỉ đọc N152: `PanelXemViec.tsx` + `server/src/routes/index.ts:3024-3027` ✓.

## Bảng A: loại × 8 ý

Cột: 1 Nguồn · 2 Gộp · 3 Mở (DS / chuông ⌄ / Nhắc việc) · 4 Tuyến · 5 Con / Quay lại / chỉ đọc · 6 Hoàn thành / xong · 7 Chặn · 8 Thừa / trùng.

| Loại (group) | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 |
|---|---|---|---|---|---|---|---|---|
| Nhập điểm `score` | ✓ mywork.ts:818 | ✓ lưới theo tuần (lamTaiCho.ts:74) | ✓ tại chỗ (PanelViec:220) | – | – | ✓ lưu ô là xong | – | – |
| Case `cause`/`ghi_nhan_xet`/`xem_nx_s`/`no_plan`/`xac_nhan_pa`/`ghi_ket_qua_pa`/`mini_test` | ✓ mywork.ts:1550,1620,1667,1354,1779 | ✓ khung lô `NHOM_CASE_LO` (lamTaiCho.ts:78) | ✓ tại chỗ (PanelViec:199-217) | – (Case một tuyến) | – | ✓ theo thao tác Case | ✓ | – |
| **Nhận Case `nhan_case`** | ✓ mywork.ts:2200-2216 | **✗** có trong `PANEL_CASE` (gopViec.ts:72), thiếu trong `NHOM_CASE_LO` | **✗** đổi trang hồ sơ HV (`lamTaiCho` default false; PanelMotViec không có case) · chuông ⌄ báo "đã xong" | – | – | ✓ Tiếp tục / Dừng hẳn (BanGiaoCase.tsx:23, CasePanel.tsx:568) | – | ✓ việc khác của Case chờ nhận bị bỏ (mywork.ts:2196) |
| Chốt lên FT `chot_len_ft` | ✓ mywork.ts:1423 | – | ✓ tại chỗ (PanelViec:298) | – | – | ? | – | – |
| Kỳ vọng `ky_vong_dau_ra` | ✓ mywork.ts:2170 | – | ✓ khi có `lopNguon` · ✗ đổi trang khi không có (lamTaiCho.ts:34) | – | – | ? | – | – |
| Bàn giao (GVCN / môn / GV) `ban_giao` | ✓ mywork.ts:1443 | – | ✓ tại chỗ (PanelViec:230) | ✓ `KhungViecChung.tsx:52-83` | ✓ Quay lại (`khungChinh` giaoViec.ts:487-505; BanGiaoGvPanel.tsx:195-201) | ✓ Xoá chỉ ở đây (giaoViec.ts:1599) | – | – |
| Viết Báo cáo PH `bao_cao_ph` | ✓ mywork.ts:1822 | – | ✓ khi khoá `bc-ph:` (lamTaiCho.ts:39) | – | – | ✓ | – | – |
| **BC PH quá hạn `bc_ph_qua_han`** (Head) | ✓ mywork.ts:1834-1845 | – | ✓ DS: "Báo cáo PH ›" đổi trang (đúng luật "›") · **✗** chuông ⌄ báo "đã xong" | – | – | – | – | – |
| Xác nhận xử lý vi phạm `yt_xu_ly` | ✓ mywork.ts:2130 | ✓ lô theo lớp (`laLo`) | ✓ tại chỗ (PanelViec:237) | ✓ XacNhanXuLyPanel.tsx:591-593 | ? không có "Quay lại" (không có việc chính) | ✓ | – | – |
| Đã thực hiện `yt_thuc_hien` | ✓ mywork.ts:2144 | – | ✓ | ✓ DaThucHienPanel.tsx:150-202 | ? như trên | ✓ trong LOAI_HOAN_THANH | – | – |
| Vi phạm bị trả lại `yt_tra_lai` | ✓ giaoViec.ts:2297 | – | ✓ | ✓ PanelTraLai.tsx:313-314 | ? như trên | ✓ ba lựa chọn | – | – |
| Tình hình `yt_hoi_tinh_hinh` | ✓ giaoViec.ts:2321 | – | ✓ | ✓ `g.tuyen` máy chủ (routes/index.ts:2951-2953; TinhHinh.tsx:284-350) | ? như trên | ✓ | – | – |
| Xác nhận cấp bậc `khai_bac` | ✓ mywork.ts:2069 | ✓ lô | ✓ | ? | – | ? | – | – |
| Việc chính SOS `sos_cha:` | ✓ mywork.ts:1748 | ✓ không gộp | ✓ tại chỗ | ✓ | ✓ con: meeting / bao_ph / phoi_hop có `viecChinh` (giaoViec.ts:1561,1580) → Quay lại | ✓ N105 | – | – |
| Phối hợp SOS / TVV `phoi_hop_sos`/`phoi_hop_tvv`/`phoi_hop_viec:` | ✓ mywork.ts:1748, baoPhTvv.ts:915 | ✓ | ✓ (lamTaiCho.ts:42) | ✓ khi thuộc SOS · ? việc đứng một mình (tuyến giả MucViecCon.tsx:40-48) | ✓ khi có `viecChinh` | ✓ phoi_hop thiếu nội dung bị chặn kèm lý do (KhoiGiaoViec.tsx:267) | ✓ luật | – |
| Meeting `meeting_xep_lich`/`meeting_ket_qua` | ✓ giaoViec.ts:2330 | ✓ không gộp | ✓ (PanelMeeting.tsx:95-107) | ✓ TuyenViec + MucViecCon `coTuyen` | ✓ | ✓ | – | – |
| Trao đổi với PH `bao_ph_yt` | ✓ baoPhTvv.ts:901 | ✓ `gopNguon` lô | ✓ (PanelBaoPhTvv.tsx:325-388) | ✓ khi thuộc vi phạm / chuyển lớp / SOS · ? khi đứng một mình | ✓ con SOS | ✓ Kết quả trống bị chặn kèm lý do (KhoiGiaoViec.tsx:258, N129) | ✓ luật | – |
| Nhận thông tin `nhan_tin` | ✓ giaoViec.ts:2270 | – | ✓ (PanelNhanTin.tsx:102-107) | ✓ + Tuyến từng em | ✓ `khungChinh` | ✓ | – | – |
| Việc tay `mgmt` | ✓ giaoViec.ts:2178 | ✓ không gộp | ✓ | ✓ TuyenViecChinh (MgmtTasksPage.tsx:296) | ✓ việc con có `parent_task_id`: Quay lại (:246) | ✓ Xoá / Dừng ở ⋯ | – | – |
| **Việc con tay gắn việc chính KHÁC loại** (`cha_loai`: vi phạm, Phối hợp, Trao đổi PH, Nhận thông tin, Bàn giao, SOS) | ✓ tạo ở MucViecCon.tsx:138 → mgmttasks.ts:1038-1057 | ✓ không gộp | ✓ panel việc tay | **✗** khối Tuyến là tuyến riêng của việc con | **✗** không "‹ Quay lại việc chính" (`cha` chỉ đọc `parent_task_id`, mgmttasks.ts:750-759) | ✓ | – | – |
| Thi thật / Bước tiếp `thi_that`/`buoc_tiep` | ✓ (mywork.ts:2529-2530) | ✓ panel "Thi thật" | ✓ | ✓ ngoại lệ N216 (MucViecCon.tsx:106-108) | – | ? | – | – |
| Bổ sung hồ sơ `bo_sung_ho_so` | ✓ viecTvv.ts:240 | – | ✓ khi có `emIds` | – | – | ? | – | – |
| Thiếu dữ liệu `missing_data` | ✓ mywork.ts:1855… | – | ✓ `moc:`/`mt-thi:` tại chỗ · đổi trang: `lich-su`, `mt-trung`, `xep-lai-vang` (lamTaiCho.ts:51; ghi chú: "cần cả trang") · ✗ chuông ⌄ báo "đã xong" | – | – | ? | – | ? `xep-lai-vang` vs N38 (mywork.ts:1906-1925) |
| Chọn người phụ trách `no_owner` | ✓ mywork.ts:2015 | – | ✓ khi có lớp · đổi trang khi em không lớp (có lý do: không ai để chọn) | – | – | ? | – | – |
| Bước người khác `xem_viec` (N152) | ✓ moBuocChung.ts:18-22 | – | ✓ chỉ đọc | ✓ | ✓ chỉ đọc | – | – | – |

## LỆCH (nặng → nhẹ)

1. **Chuông "⌄" mở việc không làm tại chỗ → báo sai "Việc này đã xong hoặc không còn."** (đã thấy trong code)
   - Loại: `nhan_case`, `bc_ph_qua_han`, `missing_data` phụ (`lich-su`/`mt-trung`/`xep-lai-vang`), `ky_vong_dau_ra` không `lopNguon`, `no_owner` không lớp. Ý 3.
   - Lệch: `HopChuong.tsx:282` luôn dẫn `?viec=`. `chon` lọc `lamTaiCho` (HoTroHocVienTab.tsx:403) nên ra null. Trang gọi thêm 1 request `/my-work/da-xong?khoa=` (:461-462), rồi báo việc đã xong (:770). Việc vẫn còn mở.
   - Trái: "việc đã xong không được nơi nào còn báo chờ" (đảo chiều: việc chờ báo đã xong); "bị chặn thì nói lý do + bước tiếp" (CLAUDE.md).
   - Cách thấy: Head có Báo cáo PH quá hạn (urgency `overdue` nên đứng đầu "⌄") → chuông → "⌄" ở thanh tab → bấm dòng. Hoặc GV mới có Nhận Case → chuông → "⌄" → bấm.
   - Hướng sửa: trong `chon` / `mo`, việc tìm thấy mà `!lamTaiCho` thì `navigate(it.href)` (một chỗ, mọi lối `?viec=` đều đúng). Hoặc chuông dùng `x.href` khi `!lamTaiCho(x)`.

2. **Việc con tay gắn việc chính khác loại (`cha_loai`) thiếu "‹ Quay lại việc chính" và khối Tuyến của việc chính** (đã thấy trong code)
   - Ý 4 + 5.
   - Lệch: "+ Thêm việc con" ở panel vi phạm / Phối hợp / Trao đổi PH / Nhận thông tin / Bàn giao / SOS tạo task có `cha_loai`, `cha_id` (MucViecCon.tsx:138, mgmttasks.ts:1132-1139). Không có `parent_task_id`, không có `tuyen_loai`.
   - Hệ quả: chi tiết `cha` chỉ đọc `parent_task_id` (mgmttasks.ts:750-759) → `BaoCha` null (MgmtTasksPage.tsx:246). `TuyenViecChinh` vẽ tuyến riêng của việc con (:296).
   - Trái: N212 (chủ SP 12/12) nêu rõ "việc con giao tay" có Quay lại + khối Tuyến của việc chính, không tuyến riêng "Tạo việc · Thực hiện".
   - Cách thấy: GVCN mở việc chính "SOS · {HV}" (hoặc Trao đổi với PH) → "+ Thêm việc con" giao cho mình → mở việc con từ danh sách hoặc từ bước Tuyến → không có nút Quay lại; Tuyến chỉ có "Giao việc · người làm".
   - Hướng sửa: ở chi tiết mgmt, khi `cha_loai` có giá trị thì trả `cha` = {loai, id, tên, tuyến của việc chính} (cùng câu tuyến máy chủ đang dùng cho panel cha). Web: BaoCha mở panel việc chính qua `moBuocChung`, `TuyenViecChinh` nhận tuyến đó.

3. **Nhận Case đổi trang, không mở panel Case tại chỗ** (đã thấy trong code)
   - Ý 2 + 3.
   - Lệch: `lamTaiCho` không có `nhan_case` (default false). PanelMotViec không có case. Dòng dẫn tới hồ sơ HV `?case=` (mywork.ts:2214). Trong khi khối Tiếp tục / Dừng hẳn nằm sẵn trong CasePanel (`KhoiBanGiao`, CasePanel.tsx:568), mà `NganCase` dùng chính CasePanel.
   - Gộp lệch: `PANEL_CASE` (gopViec.ts:72) gộp `nhan_case` chung dòng Case khác, nhưng `NHOM_CASE_LO` (lamTaiCho.ts:78) không có nó → `moCaDong` false cho dòng gộp đó (lamTaiCho.ts:72-74).
   - Trái: "xử lý tại chỗ; chỉ chuyển trang khi cần không gian lớn" (CLAUDE.md); N109 ⑤ một dòng Case mở một khung.
   - Cách thấy: GV vừa nhận lớp có Case của GV cũ → Công việc → bấm "Nhận Case" → sang hồ sơ HV.
   - Hướng sửa: thêm `nhan_case` vào `lamTaiCho` (`caseId !== null`), vào `NHOM_CASE_LO`, và một case `NganCase` trong PanelMotViec (như `no_plan`).

4. **Tin giao việc / Khẩn cho NGƯỜI PHỤ TRÁCH dẫn tới tab "Đang theo dõi"** (đã thấy đường; hành vi cuối cần bấm thử)
   - Ý 3.
   - Lệch: `tinRieng` (giaoViec.ts:792-797) và tin Khẩn (giaoViec.ts:1346-1349) với loại khác `van_hanh` đặt `duong: /cong-viec?theo-doi=loai:id`. Người giữ trong `baoTheoDoi` cũng vậy (giaoViec.ts:766).
   - Hệ quả: trang sang tab Đang theo dõi (HoTroHocVienTab.tsx:153-154). Dòng không có ở đó vì là việc của chính mình → `moTheoDoiThieu` mở panel (:765-768). Kết quả: panel mở được, nhưng danh sách bên trái là tab sai; đóng panel thì đứng ở Đang theo dõi.
   - Trái: "việc của tôi ở trang đầu vai"; "Quay lại về đúng nguồn".
   - Cách thấy: Head giao Trao đổi với PH cho TVV → TVV bấm tin "Giao việc cho bạn…".
   - Hướng sửa: người nhận / người giữ → `?viec=<khoá việc>` (như `van_hanh` đang làm). Người theo dõi giữ `theo-doi=`.

5. **Tin "Việc quá hạn ≥ 7 ngày" dẫn `/cong-viec?tab=theo-doi` mà trang không đọc `tab`** (đã thấy trong code)
   - Ý 3.
   - Lệch: `server/src/worklist/quaHan.ts:164`. Trang chỉ đọc `nhom`, `theo-doi`, `loai` (HoTroHocVienTab.tsx:153-156), route `/cong-viec/:tab?` (App.tsx:476) dùng đoạn đường, không dùng query. Nên mở tab mặc định, trong khi thân tin nói "đã vào Đang theo dõi của bạn".
   - Cách thấy: Head / người giao nhận tin quá hạn ≥ 7 ngày → bấm → không ở tab Đang theo dõi.
   - Hướng sửa: `duong: '/cong-viec?nhom=theo-doi'` (kiểm `tabTuThamSo` nhận `theo-doi`), hoặc `theo-doi=loai:id` để mở đúng dòng.

6. **Tuyến vi phạm / tình hình không có "Quay lại việc chính"** (câu hỏi luật, không tự sửa)
   - Ý 5.
   - Hiện trạng: XacNhanXuLy, DaThucHien, TraLai, Tình hình, Trao đổi PH (vi phạm) đều vẽ khối Tuyến máy chủ ✓. Nhưng tuyến này không có việc chính (task), nên không có Quay lại.
   - N212 lại liệt kê "tuyến vi phạm". Cần chủ SP / PTA chốt: Quay lại về bước đầu tuyến (Xác nhận xử lý)? Hay coi khối Tuyến là đủ?

7. **`xep-lai-vang` có thể trái N38 ③** (câu hỏi luật, nhẹ)
   - Ý 8.
   - mywork.ts:1906-1925 sinh việc "Xếp lại lịch … dời do vắng không còn tuần trống" cho Head.
   - N38 ③ (plan.md:194) và bộ nhớ 20/11 nói: không việc / nhắc "xếp lại" sau vắng. Trường hợp này là dời mà 12 tuần kế đều bận, nên kỹ năng không có tuần (đầu ra: em thiếu lịch).
   - Cần chủ SP xác nhận là ngoại lệ hợp lệ.

8. **Nhắc việc (TB3 B1) chưa có trên nhánh: rủi ro chép lệch 1 và 3**
   - Nếu Nhắc việc mở panel bằng `?viec=`, nó dính đúng lệch 1 (việc không làm tại chỗ báo "đã xong").
   - Dặn builder TB3: dùng `lamTaiCho` để chọn panel / `href`, đừng tự gọi `?viec=`.

## ? Cần bấm thử (chưa kiểm được bằng đọc code)

- Dòng gộp Case có `nhan_case` + Case khác: bấm dòng ra gì (bung "n HV" hay mở từng việc)? Mở việc `nhan_case` con có đổi trang không?
- Trao đổi với PH đứng một mình (không vi phạm / tình hình / chuyển lớp / SOS) và `phoi_hop_viec:` (Trao đổi PH về kết quả Test): có hiện tuyến giả `tuyenViecDon` (MucViecCon.tsx:40-48) không? Nếu việc đó thật ra thuộc tuyến SOS mà vẫn hiện tuyến giả thì là lệch N212.
- Tin "giao việc cho bạn" (lệch 4): `moTheoDoiThieu` có thật sự chạy khi TabTheoDoi tải xong mà không có dòng không? Hoàn thành từ đó có cập nhật dòng ở tab việc của tôi không?
- `khai_bac`, `chot_len_ft`, `bo_sung_ho_so`, `no_owner`: xong thì dòng xuống cuối hay biến mất (`xongCuoi`)? Có đúng N100 / N113 không?
- Việc con tay có `cha_loai`: mở từ bước Tuyến trong panel cha (Công việc, `QuayLaiPanel` = null ở HoTroHocVienTab.tsx:1110). Có cách nào về panel cha không, ngoài ✕ rồi mở lại?

## Tách bạch

- Đã thấy trong code: lệch 1, 2, 3, 5; phần đường của lệch 4. Các ô ✓ trong Bảng A đều có tệp:dòng.
- Suy đoán / cần bấm: hành vi cuối của lệch 4, các ô "?" trong Bảng A, mục "? cần bấm thử".
- Câu hỏi luật (không tự sửa): lệch 6, 7.
