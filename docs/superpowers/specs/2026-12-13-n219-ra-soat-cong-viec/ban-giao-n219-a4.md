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
- **Việc đã xong** (`phanTich/viecDaXong.ts` mục 9b — PTA 14/12: [XM] 2 sửa trong PR này): KQ + Chọn bước tiếp của LẦN THI TRƯỚC đọc từ `thi_that_lich_su`
  (xong KQ = mốc "Kết quả thi thật" đầu giữa hai lần chọn · xong Bước tiếp = ngày chọn), khoá `…:{lộ trình}@{dòng lịch sử}`; mục 4 bỏ dòng Học tiếp đã vào lịch sử (khỏi trùng).
  ponytail: người giữ = TVV của em, hạn theo luật (không đọc người / hạn đặt tay của khung lần đó).
- **`lanThiMoi` chỉ theo NGÀY THI** (không theo KQ một phần): HT-7 (#1839) — nhập một phần KQ trước ngày thi lần sau vẫn Đổi / Hoàn tác Học tiếp được.
- **Phép kiểm** `server/src/tests/prN219a4.tests.ts` (5 ô, đỏ trước → xanh): A4-1 lần sau chờ KQ · A4-2 hai lần Học tiếp giữ hai dòng lịch sử · A4-3 hạn + Hoàn tác · A4-4 migrate · A4-5 Việc đã xong đủ hai lần.

## Quyết định
- **Giữ khoá `thi_that:{cycleId}`** — mỗi lần thi đã là một đợt (`damBaoDong` dựng lại khung, KQ trước ở `thi_that_lich_su`); `soCuaKhoa` + session B (Nhắc việc) dựa vào khoá. [XM] báo PTA.
- Không đổi lược đồ (chỉ thêm loai nhật ký) → không cần migrate lược đồ; migrate dữ liệu hạn ở trên.

## [XM] / để sau
- [XM] 1 Khoá `thi_that:{cycleId}` giữ nguyên — PTA DUYỆT 14/12 (cả mất Đổi / Hoàn tác sau ngày thi lần sau). Ghi vào mô tả PR.
- [XM] 2 "Việc đã xong" mất dòng lần 1 — PTA bảo sửa trong PR này: ĐÃ SỬA (mục 9b).
- PTA 14/12: A4 merge TRƯỚC A2 (A2 rebase lên A4 vì cùng `hanChuyenLop.ts`). Không sửa thêm `hanChuyenLop.ts`. Hàng check: thứ 3 (sau A1, N218).
- Thao tác TRƯỚC → SAU: "Đổi / Hoàn tác Học tiếp" sau ngày thi lần sau — hết (panel là lần thi mới; Học tiếp lần trước đã là lịch sử). Trước ngày thi vẫn Đổi / Hoàn tác như cũ. API `DELETE /buoc-tiep` vẫn còn.

## Kiểm
- `PISA_CHI_TEP=prN219a4`: 5/5 xanh. Kèm các tệp Học tiếp / Việc đã xong (prSvLoTrinh, prOv*, prLocHienTai, soNghiaVu, prN91, prBaoPh0, prLpb1, prR1, prSuaViecXong, suaRa1228, prN83ViecCu): xanh. Gõ kiểu web sạch.
- Playwright (`scratchpad/pw/a4.mjs`, seed, TVV Phan Mai, HV Ngô Bảo Châu lộ trình 65): lần 1 nhập KQ + Học tiếp (thi tiếp 10/10) → 12/10 panel mở ô KQ trống, không "Xong 1/2" → nhập KQ lần 2 → Bước tiếp lần 2 → Học tiếp; `thi_that_lich_su` 2 dòng đúng điểm từng lần; không lỗi trang.
- Ảnh (scratchpad, không commit): `C:\Users\Admin\AppData\Local\Temp\claude\s\319668873160\scratchpad\anh\` — `truoc-2-lan2-mo-{1440,375}.png` | `sau-2-lan2-mo-{1440,375}.png` + `sau-1/3/4-*`.
- Tốc độ + compute: `viecXongCn` 7 → 8 câu (+1 câu lịch sử thi, MỘT câu mọi chi nhánh); đếm trên bản sao bản chép thật: 9 dòng lịch sử hay 0 dòng → cùng số câu (không theo số HV),
  1 chi nhánh 184–187 ms. `/my-work/vua-xong` · `/my-work/da-xong` +1 câu (trần tocDoDuong còn dư ~10). GET `/cycles/:id/buoc-tiep` 0 câu thêm (`lanThiMoi` tính trên dòng đã nạp). POST chọn Học tiếp +4–6 câu (tìm Case, `viecCaseQuaHan`, UPDATE / INSERT theo lô) — một lần mỗi lựa chọn.

## Còn lại
- `git push` nhánh bị chặn quyền (bộ phân loại auto mode) — A2 lấy được nhánh LOCAL (`claude/n219-a4-c14055`, cùng repo); push khi mở PR / chủ SP cho phép.
- Chờ PTA xếp lượt `npm run check` → chạy, đọc tới hết (EXIT 0 + mọi `kiem-*`).
- `/ponytail-review`, rebase `origin/main`, mở PR (không merge).

## Rà #2896 (PTA `/code-review high`, 14/12) — đã sửa
- ① khoá `hanLuc` = `{giờ}#{lộ trình}` (đường chọn + migrate): Hoàn tác một lộ trình không trả hạn / xoá nhật ký lộ trình khác cùng mili giây. A4-6.
- ② Hoàn tác Học tiếp giữ KQ lần sau → dòng lịch sử đánh dấu `cot_json._huyChon`; Việc đã xong 9b bỏ "Chọn bước tiếp" của dòng đó (còn KQ). A4-7.
- ③ migrate ghi khoá ngay lần chạy đầu (kể cả không đổi gì). A4-8.
- Mốc migrate giữ = ngày chọn (việc đã hiện từ đó; trễ thật vẫn báo trễ) — chú thích sửa, ghi mô tả PR.
- Phân tích Thi thật (`phanTich/ketQuaThi.ts` `SQL_THI_THAT`, PTA bảo sửa luôn): dòng `_huyChon` vẫn là một dòng KQ nhưng không bước tiếp "Học tiếp" — cùng nguồn với 9b. A4-7.

## Rà lại #2896 (chủ SP muốn sạch logic + workflow, 14/12) — đã sửa
- Hoàn tác Học tiếp GIỮ KQ lần sau → KHÔNG trả hạn Case / PA: em đã sang lần thi sau, Case / PA còn hiện, hạn kéo dài vẫn đúng (trả hạn cũ = quá hạn ngay — đúng lỗi N216).
  Nhật ký `hoc_tiep:*` lần đó ở lại làm dấu hạn đã dời (không nơi nào đọc theo `luc` nữa). A4-9.
- Hoàn tác Học tiếp ĐỔI LỚP (`hoanTacChuyenNgay.ts` bản chụp `viec_han_lan`): + `hoc_tiep:*` theo Case / PA của em — không nhật ký mồ côi. A4-10.
- `lanThiMoi` chỉ theo ngày thi LẦN SAU (thi thật / dự kiến), bỏ rơi về `ended_at`: Kết thúc học khi chưa có lịch thi lần sau không làm panel mất Học tiếp. A4-11.
- Check chung #2897 + #2896 đỏ DEPLOY-1c / 2a / 2g, SO-4b (DB mới chạy migrate vẫn ghi khoá → migrate đổi dòng): khoá `pr_n219_han_hoc_tiep` ghi sẵn ở `seed/duLieuNen.ts`
  (mẫu `KHOA_CHU_CASE_LOP_MOI`; seed + initBanChinh) + danh sách khoá được có `ops/kiemSauInit.ts` + `banChinh.tests.ts`. DB cũ vẫn ghi khoá ở lần chạy đầu.

