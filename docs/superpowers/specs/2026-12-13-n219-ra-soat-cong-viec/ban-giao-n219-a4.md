# Bàn giao N219 A4 — thi thật theo lần thi (N216)

Session code `n219-a4` · nhánh `claude/n219-a4-c14055` · Opus 5.5 high. Cập nhật 14/12.

## Đã làm
- **Máy chủ** `server/src/loTrinh/buocTiep.ts`: `lanThiMoi(c)` — Học tiếp mà lần thi sau đã tới (qua ngày thi hoặc đã nhập một phần KQ) →
  `trangThaiBuocTiep` trả null (panel tự mở form ① nhập KQ, không sửa `PanelSauThi`), `chonBuocTiep` 400 tới khi đủ KQ lần này. Đủ KQ → nhánh sẵn có gỡ `hoc_tiep`, Bước tiếp của chính lần đó.
- **Hạn Case / PA khi Học tiếp** `server/src/cases/hanChuyenLop.ts`: `datLaiHanKhiHocTiep` (tách `hanTheoLuat` + `ghiHanMoi` dùng chung với `datLaiHanKhiChuyenLop`, hành vi chuyển lớp không đổi):
  hạn tính lại từ ngày chọn, chỉ khi dài hơn, cả kỳ đã quá hạn; người giữ giữ nguyên; nhật ký `viec_han_lan` loai `hoc_tiep:<cột>` (`han_cu` = giá trị cột trước, Thêm PA NULL = công thức).
  `hocTiep()` gọi cho Case mở của lộ trình (cùng cách `CASE_SAU_THI_SQL`), ghi `hanLuc` vào `buoc_tiep_json`; Hoàn tác (`hoanTacHanHocTiep`) trả hạn cũ.
- **Migrate một lần** `server/src/migrate/prN219HocTiep.ts` (khoá `pr_n219_han_hoc_tiep`): lộ trình đang Học tiếp chưa có `hanLuc` → hạn tính lại từ `thi_that_lich_su.chon_luc`.
  Chạy thử trên bản sao bản chép thật (scratchpad): đổi 10 hạn PA ở lộ trình 112 / 205 / 238 (từ 21–24/11, 08/12 → 15–22/12), có nhật ký; 342 / 704 không đổi vì hạn hiện có đã muộn hơn (đúng: chỉ đổi khi dài hơn).
- **Web** `web/src/modules/congViec/MucViecCon.tsx`: Thi thật / Bước tiếp không tuyến + không việc con → không dựng tuyến giả "Tạo việc ✓ · Thực hiện" (Xong 1/2).
- **Phép kiểm** `server/src/tests/prN219a4.tests.ts` (4 ô, đỏ trước → xanh): A4-1 lần sau chờ KQ · A4-2 hai lần Học tiếp giữ hai dòng lịch sử · A4-3 hạn + Hoàn tác · A4-4 migrate.

## Quyết định
- **Giữ khoá `thi_that:{cycleId}`** — mỗi lần thi đã là một đợt (`damBaoDong` dựng lại khung, KQ trước ở `thi_that_lich_su`); `soCuaKhoa` + session B (Nhắc việc) dựa vào khoá. [XM] báo PTA.
- Không đổi lược đồ (chỉ thêm loai nhật ký) → không cần migrate lược đồ; migrate dữ liệu hạn ở trên.

## [XM] / để sau
- [XM] Khoá `thi_that:{cycleId}` giữ nguyên (lý do trên) — PTA xác nhận.
- [XM] A5 / PTA: "Việc đã xong" (`phanTich/viecDaXong.ts:131–143`, `:258–274`) mất dòng lần 1 sau Học tiếp (đọc cột của lộ trình, không đọc lịch sử).
- Thao tác TRƯỚC → SAU: "Đổi / Hoàn tác Học tiếp" sau ngày thi lần sau — hết (panel là lần thi mới; Học tiếp lần trước đã là lịch sử). Trước ngày thi vẫn Đổi / Hoàn tác như cũ. API `DELETE /buoc-tiep` vẫn còn.

## Kiểm
- `PISA_CHI_TEP=prN219a4`: 4/4 xanh. Gõ kiểu web sạch.
- Playwright (`scratchpad/pw/a4.mjs`, seed, TVV Phan Mai, HV Ngô Bảo Châu lộ trình 65): lần 1 nhập KQ + Học tiếp (thi tiếp 10/10) → 12/10 panel mở ô KQ trống, không "Xong 1/2" → nhập KQ lần 2 → Bước tiếp lần 2 → Học tiếp; `thi_that_lich_su` 2 dòng đúng điểm từng lần; không lỗi trang.
- Ảnh (scratchpad, không commit): `C:\Users\Admin\AppData\Local\Temp\claude\s\319668873160\scratchpad\anh\` — `truoc-2-lan2-mo-{1440,375}.png` | `sau-2-lan2-mo-{1440,375}.png` + `sau-1/3/4-*`.
- Tốc độ + compute: GET `/cycles/:id/buoc-tiep` 0 câu thêm (`lanThiMoi` tính trên dòng đã nạp). POST chọn Học tiếp +4–6 câu (tìm Case, `viecCaseQuaHan`, UPDATE / INSERT theo lô) — một lần mỗi lựa chọn.

## Còn lại
- Chờ PTA xếp lượt `npm run check` → chạy, đọc tới hết (EXIT 0 + mọi `kiem-*`).
- `/ponytail-review`, rebase `origin/main`, mở PR (không merge).
