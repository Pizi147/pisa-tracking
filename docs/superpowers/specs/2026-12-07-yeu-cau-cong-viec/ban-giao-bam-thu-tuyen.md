# Bàn giao T4 · bấm thử tuyến (07/12)

Nhánh `claude/bam-thu-tuyen-ef6640`. Phạm vi: ý 15 (bấm việc ở tuyến), L06, L08, L60; L40 chỉ kiểm. Không sửa ⑥ (danh sách + khung panel Công việc), không sửa `cases/*` (④).

## 1. Cách bấm thử
- Seed mới (sau `git pull` main 8dcdf8619), dev server cục bộ, Playwright tự viết (scratchpad, đã dọn): mỗi vai mở mọi nhóm việc, mỗi dòng (≤ 6 / nhóm),
  bấm mọi tên bước Tuyến có link (≤ 4 / dòng), đo panel: 403 / lỗi / panel trắng / treo "Đang tải" / cuộn ngang / nút bị cắt / "‹ Quay lại" về đúng việc gốc.
- 1440 cho cả 10 vai. QT xem "Tất cả" (Của tôi của QT seed rỗng).
- Máy chủ: `TB-5` so MỌI tuyến seed × MỌI tài khoản đang có vai với cổng đọc thật của panel (`xemGiaoViec`, `xemViecBaoPh`, `phieuBanGiao`, `phieuBanGiaoGv`).

## 2. Bảng vai × loại việc (1440)
Ô: số dòng mở · số bước Tuyến bấm. ✓ = mở đúng panel, không lỗi. ✗ = lỗi (trước sửa).

| Vai | Loại việc đã mở | Kết quả |
|---|---|---|
| QT (Tất cả) | Nhập điểm (6) · Mô tả Case (5) · Xác nhận Case · Vi phạm gộp (2) · Xử lý vi phạm · Xác nhận cấp bậc · Thực hiện xử lý (1 · 1) · SOS (1 · 2) · Bàn giao (3 · 6) · Trao đổi với PH (2 · 4) · Nhận thông tin (1 · 2) · Báo cáo PH (6) | ✓ |
| Head | Trao đổi với PH (1 · 0) · Trao đổi PH Chuyển lớp gộp (1 · 3) · Chốt lộ trình (5) · Vận hành (3) · Đang theo dõi (6) | ✓ |
| GĐCN | Kết quả meeting (4 · 16) · Đang theo dõi (6) | ✓ |
| GVCN | Nhập điểm (6) · Xác nhận Case · Mô tả Case (2) · Thêm PA · Xác nhận PA · Kết quả PA · Vi phạm gộp · Xác nhận cấp bậc · Thực hiện xử lý (1 · 1) · SOS (3 · 8) · Bàn giao (1 · 2) · Báo cáo PH (4) · Đang theo dõi (4) · Trao đổi với PH · Xếp lịch họp | ✓ |
| GVBM | Nhập điểm (6) · Mô tả Case (2) · Thêm PA · Kết quả PA (3) · SOS (1 · 2) · Bàn giao (2 · 4) · Báo cáo PH (6) · Đang theo dõi (3) · Trao đổi với PH · Nhận thông tin | ✓ |
| TVV | Trao đổi với PH (8 · 11) · Trao đổi PH Chuyển lớp (1 · 3) · Đang theo dõi · Vi phạm bị trả lại | ✓ |
| Lead TVV | Bổ sung hồ sơ · Đang theo dõi (6) | ✓ |
| BPXL | Xếp lịch họp (4 · 16) · Nhận thông tin (3 · 6) | ✗ 22 bước → 403 · sau sửa: bước người khác không còn link, 0 lỗi |
| Lead BPXL | Xếp lịch họp (4 · 16) · Nhận thông tin (3 · 6) | ✗ 22 bước → 403 · sau sửa: như BPXL, 0 lỗi |
| CX | Vi phạm gộp (2) · Xử lý vi phạm · Xác nhận cấp bậc · Thực hiện xử lý (1 · 1) · SOS (1 · 2) · Bàn giao (3 · 6) · Trao đổi với PH (2 · 4) · Nhận thông tin (1 · 2) · Báo cáo PH (6) · Đang theo dõi (6) | ✓ |

Báo nhầm của kịch bản (đã soát tay, không phải lỗi): dòng gộp "2 HV" bung danh sách (không mở panel — đúng thiết kế); nút bước trong "Chi tiết" thu gọn của panel Bàn giao lô;
bấm bước của CHÍNH việc đang mở thì panel giữ nguyên. Nút bước trong "Chi tiết" của panel Bàn giao lô: bấm tay, mở đúng "Trao đổi với PH · Chuyển lớp", Quay lại về đúng việc.

## 3. Lỗi tìm được và đã sửa
1. **Bước Tuyến là link nhưng mở ra 403 (BPXL, Lead BPXL).** Tuyến Phối hợp SOS (Xếp lịch họp): TVV trao đổi với PH · GVCN meeting với HV · Meeting CX/GĐCN · Head/GĐCN ghi kết quả họp.
   Tuyến Chuyển lớp (Nhận thông tin): GV cũ bàn giao · TVV / Head trao đổi với PH. Gốc: `xuat` (`server/src/yThuc/tuyen.ts`) gắn `viec` cho mọi bước, không xét người xem có đọc
   được việc đó (BPXL không đọc việc người khác — N57 / N63 ⑤). Sửa: `viec` chỉ khi người xem đọc được Ý thức em / Head · QT · CX chi nhánh / giữ · làm · theo dõi bước /
   Nhận thông tin (BPXL) / Xếp lịch họp (lead BPXL). Bước vẫn hiện, bung được tóm tắt, chỉ tên không thành link. Phép kiểm `TB-5` đỏ 42 → xanh, 0 bước mất link mở được.
2. **L06 Bàn giao không bấm được.** Bước "Bàn giao" (Chuyển lớp · Đổi GV) không có việc → thêm `ban_giao` (lớp nguồn + lệnh, panel mở đúng em) / `ban_giao_gv` (phiếu).
   Phép kiểm `LPB-10`, `LPB-11`, `TB-4`.
3. **Tuyến không theo em (Đổi GV) mở bước treo / null.** `viecCuaBuoc` / `moBuocChung` nhận `em` null (Bàn giao, Nhận thông tin vẫn dựng được; Xử lý vi phạm cần em → null). `TB-4`.
4. **Panel Phối hợp mở từ bước** thiếu lượt (`attemptId`) → đọc từ việc; chân "Lớp" ẩn khi việc không có lớp.
5. **L08 panel Xác nhận / sửa cấp bậc cạnh danh sách bị cắt + cuộn ngang** (ảnh 10). Gốc: nhãn chip ngắn N126 ③ ("RP4+M") làm hàng chip rộng 345 px > cột 316 px.
   Sửa: cột 348 px, điểm gãy 600 → 720 px. 375: chip gãy chữ ("WL / 1", "RP4 / +M") → cột theo chữ, không xuống dòng.
   Đo bằng Playwright (bản main → bản sửa): 1440 cuộn ngang 875 > 863 + cắt WL2 → không; 1280 cuộn ngang 779 > 767 + cắt WL2 → không; 375 gãy chữ → một dòng.
6. **L60** cả luồng: `TUYEN0-L60` (ghi vi phạm → TVV trả lại → GV sửa → GVCN đề xuất → Head duyệt → TVV ngay → trả lại lần xử lý → GVCN gửi lại → thu hồi), đúng người ở mỗi bước.

7. **Tuyến Đổi GV (em null) ở Đang theo dõi treo "Đang tải"** (PTA cho sửa 07/12). `TabTheoDoi.tsx` bỏ chặn `!em`; `HoTroHocVienTab.tsx:473` bỏ `em ?`
   (bước Tuyến trong panel). Bấm thử: Head lưu đổi GV lớp MB FT 101 (DB demo), BPXL xác nhận → Đang theo dõi mở thẳng panel Bàn giao. `TB-6`.
8. **Tuyến Đổi GV kéo MỌI việc Nhận thông tin** (cả lớp / chi nhánh khác — tìm khi bấm thử ý 7). Gốc: `NHAN_TIN_JSON` (`tuyen.ts`) dùng bí danh `v` trùng câu ngoài
   của `dungDoiGv` → câu con tự so với chính nó. Sửa: bí danh `vn_`. `LPB-10` đỏ (nhan_tin:1,2,3,4) → xanh.
9. **Khối Tuyến ở Đang theo dõi không bấm được tên bước** (nhiều bước cùng lúc / đã kết thúc / dòng lô): panel nằm ngoài `MoViecBuoc.Provider`. Sửa trong `TabTheoDoi.tsx`:
   khối + panel việc mở từ đó trong Provider; bấm bước → panel việc của bước, "‹ {tuyến}" về khối. `TB-6`.

## 4. L40 (chỉ kiểm, bản seed)
- 16 HV có lộ trình mới. Không còn vi phạm / Xử lý vi phạm / SOS ý thức của lộ trình cũ còn mở.
- Còn mở: "Trao đổi với PH · Kết quả Final" của lộ trình cũ (HV 82, 143) và "Trao đổi với PH · Chuyển lớp" (114, 143, 144, 145) — việc chuyển tiếp cuối khoá, chưa quá hạn ở ngày demo.
- Case SOS lộ trình cũ còn trạng thái "đang xử lý" (Case #1 HV 1 · #26 HV 27) nhưng KHÔNG sinh việc ở Công việc. Báo PTA (luật L40 thuộc LMS).

## 5. Đỏ → xanh
- Bản main của `tuyen.ts` + `viecCuaBuoc.ts` + `moBuocChung.ts`: ✗ LPB-10, LPB-11, TB-4 (L06), TB-5 (29 link 403). Bản nhánh: 498 ✓, 0 ✗
  (`PISA_CHI_TEP=prTuyenBam,prLpb0,prTuyen0,prDonA,prDonB`). TB-6, LPB-10 (Nhận thông tin lạ) đỏ trên bản trước → xanh. TUYEN0-L60 xanh cả hai (L60 ở máy chủ không có lỗi; giữ làm phép kiểm hồi quy).
- L08: số đo Playwright ở mục 3.5; ảnh cặp trước / sau 1440 · 1280 · 375 ở thư mục ghi chú PTA `t4-anh/`.

## 6. Chưa sửa
- Không còn. (Ý 7 — 2 dòng ⑥ — PTA cho T4 sửa 07/12; `HoTroHocVienTab.tsx` chỉ đổi đúng dòng 473.)

## 7. N152 (chủ SP 07/12, sau #2714) — nhánh `claude/tuyen-xem-chi-doc`
Lời chủ SP: thấy bước của người khác và xem được việc đó, chỉ xem, không làm được gì. Sửa mục 3.1: bước người khác KHÔNG còn chữ thường.
- Máy chủ: bước người xem không đọc được việc → `viec.xem = "loai:khoa"` (`xuat`, 0 câu thêm). Đường mới `GET /tuyen/:loai/:khoa/viec/:vloai/:vid` (`xemViecQuaTuyen`):
  CÙNG cổng `xemKhung` của `/tuyen`, việc phải là bước của chính tuyến (dựng lại, không tin web) → `xemGiaoViecChiDoc`: mọi cờ làm / sửa tắt, chữ tự do theo `coNoiDung` của bước.
  Mọi đường GHI giữ quyền cũ (`requireDoc` + quyền làm).
- Web: `moDuocBuoc` (một luật cho khối Tuyến, ô Đang ở, Đang theo dõi) · `moBuocChung` nhánh `xem` → `PanelXemViec` (khối có sẵn, không nút làm / sửa).
- Phép kiểm: `TB-5` đảo (mọi bước có việc là link; chỉ xem ⇔ không mở thẳng; khối chỉ đọc tắt mọi cờ) · `TB-3` (+ bước chỉ xem) · `TB-7` (211+ lượt gọi ghi của người chỉ xem → 403,
  `total_changes` không đổi; việc ngoài tuyến / tuyến ngoài quyền → 404) · `TB-8` (trần câu `TRAN_TUYEN.xemViec` 26: đo tối đa 23 câu — GET /tuyen 15, mở thẳng 17–20; GET /tuyen không thêm câu).
- [XM] `PanelXemViec` ghép từ khối có sẵn (như `KhungViecChung`), chưa có mockup riêng.
- Bấm thử 08/12 (BPXL id 33, Xếp lịch họp → bước "GVCN meeting với HV"): trang Công việc bấm bước chỉ xem thì ĐÓNG panel (`lamTaiCho` thiếu `xem_viec` → đi `href` rỗng)
  và đổi tab sang `van-hanh`. Sửa: `lamTaiCho` `xem_viec` = tại chỗ; `mo` giữ tab đang đứng với việc chỉ xem. Phép kiểm `TB-10`. Ảnh trước | sau 1440 · 375: thư mục ghi chú PTA `t4-anh-n152/`.
- PTA soi ảnh 08/12: (1) `KhungPanel` — "‹ view trước" thành một hàng riêng trên cùng (trái), dưới mới là việc chính › · tên · phần phụ (mọi panel có ‹; 1440 hết cột lệch,
  375 hết bẻ hai dòng); (2) `KhoiGiaoViec` — không quyền Hoàn thành → nhãn trạng thái tĩnh `.nut-ht.tinh` (như `.nut-khan.tinh`), không còn nút khoá. Ảnh `sau-*` + `khac-*` (GVCN mở bước của mình từ SOS).
- PTA soi ảnh lần 2 (08/12 đêm): (1) view trước CHÍNH là việc chính (`QuayLaiPanel.khoa` = `DuongCha.khoa` = `sos_cha:{lượt}`) → một hàng "‹ SOS · {HV}", bỏ dòng
  "SOS · {HV} ›"; (2) panel chỉ đọc dựng cùng nội dung panel thường: máy chủ gửi kèm `tuyen` (như GET /tuyen, bớt một GET; trần `xemViec` 26 → 30 câu: đo 27 · 26 · 27 · 13),
  web vẽ `TuyenViec` + `tenHv` + Mô tả việc con điền sẵn; Mô tả việc chính vẫn ẩn khi không quyền chữ (TB-9); (3) "Chưa có" chỉ đọc = chữ mờ trơn, không khung;
  (4) 375: mỗi ô khối đầu một hàng, nhãn 64 px → giá trị Phụ trách · Hạn · Theo dõi cùng cột (đo x = 99 cả ba, 1440: 839,4 hai ô trái).
- `/security-review`: 2 lỗi, đã sửa. (1) Bước "GVCN xác nhận" Meeting CX: BPXL giữ Xếp lịch họp có `coNoiDung` chỉ nhờ dòng PH → bản đầu lộ ghi chú GVCN + mô tả / kết quả
  việc chính SOS. Sửa: `xemViecQuaTuyen` tính quyền chữ riêng (xem Ý thức em hoặc `docRieng`, không nhánh `docEm`). `TB-9` đỏ bản đầu → xanh.
  (2) Tên việc con là chữ tự do → bỏ `viecCon` khi không quyền chữ (panel không hiện việc con).
- Merge origin/main (N154 + L16, 08/12): Công việc bỏ "‹ việc trước" theo lịch sử (`QuayLaiPanel` = null, theo main) → đầu panel = nút "‹ Quay lại việc chính" (L16);
  nơi khác còn ‹ view trước (Theo dõi · hồ sơ HV · lớp) vẫn hàng riêng, trùng việc chính (`gopCha`) thì chỉ một nút. Sửa kèm: panel chỉ xem không lớp bấm
  "Quay lại việc chính" bị đổi trang (`lamTaiCho` đòi `classId`) → `sos_cha:` mở tại chỗ. Ảnh: `t4-anh-n152/merge-*.png`.
- PTA soi lần 3 (08/12): (1) mọi nút ‹ (view trước + "Quay lại việc chính" L16) một kiểu viền, một hàng riêng cùng hàng ⓘ ⋯ ✕, mép trái thẳng tên việc (x 597 / 533 / 16);
  (2) Tuyến: "· HV" / "· HV / PH" là phần tên Meeting CX → giữ tên đủ, không đẩy sang cột giữa; câu "xong khi có Kết quả meeting" KHÔNG đưa lại (L14 chủ SP 07/12);
  (3) ô tìm gợi ý "Tìm HV, lớp" (ô 106 px 1440/1280, 93 px 375), đủ ý ở nhãn đọc màn hình; (4) chữ nút ‹ một dòng: tên HV không co, mã lớp co trước rồi loại việc;
  tên dài hơn cả hàng (375, > ~25 chữ) mới xuống dòng trong nút. Ảnh `t4-anh-n152/merge-*`, `ten-dai-{21,29}-{1440,375}`.
