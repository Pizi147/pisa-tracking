# Bàn giao S3 `tuyen-viec` — tuyến mới + quy tắc chung người giao / theo dõi / hạn

Session code S3 (Opus 5.5 · high), nhánh `claude/tuyen-viec-6381a9`, worktree `.claude/worktrees/thang-cot-0dcbe5`. Điều phối: PTA Plan.
Nguồn: `00-ke-hoach.md` mục S3 · `docs/chuyen-giao-lms/luat-cong-viec.md` L01 L01a "L01 SOS" L02 L03 L04 L04a L07 L30–L34 · `plan.md` N153 ② N156.

## 1. Hiện trạng đã kiểm (đọc code main `9ca743526`, 09/12)

| Luật | Tracking đang có | Thiếu |
|---|---|---|
| L30 chuyển lớp | Lệnh (`lenh_chuyen_lop`) sinh 3 việc: **Bàn giao** GVCN + GVBM (phiếu, `han_gvcn`) · **Trao đổi với PH · Chuyển lớp** của TVV (`viec_bao_ph.lenh_chuyen_id`) · **Nhận thông tin · Chuyển lớp** của BPXL (`viec_nhan_tin`, MỘT việc mỗi lớp đích, nhiều HV). Tuyến `chuyen_lop` (khoá = lệnh) dựng khi đọc ở `yThuc/tuyen.ts` (`dungChuyenLop`). Ô "Tạo Bàn giao" (#2730) chỉ tắt Bàn giao (`han_gvcn` NULL); TVV + BPXL vẫn sinh. | Việc chính "Chuyển lớp · HV" (mô tả + ngày bắt đầu); ô tắt → KHÔNG sinh cả tuyến, chỉ thông báo. |
| L31 đổi GV | Hộp lưu phân công có tích "Tạo việc bàn giao" theo cặp → **Bàn giao đổi GV** (`ban_giao_gv`) + **Nhận thông tin · Đổi GV** (BPXL). Tuyến `doi_gv` (khoá = việc Nhận thông tin). | Việc chính "Đổi GV · lớp". |
| L32 HV mới / lộ trình mới | Không có việc nào. Thêm HV: `classes/intake.ts` (`commitIntake`). Lộ trình mới: `PanelSauThi` → `loTrinh/buocTiep.ts` · chuyển lớp hướng lộ trình mới. | Toàn bộ (ô chọn + việc chính + 2 việc con GVCN · BPXL). |
| L33 hạn | `hanChuNhat` (`shared/domain/baoPhTvv.ts`) = T2–T5 → CN cùng tuần, T6 / T7 / CN → +3 ngày = **đúng công thức L33** (đã thử tay 7 thứ). TVV + BPXL dùng sẵn. Bàn giao chuyển lớp: `hanBanGiao` = 7 ngày (hạn QT chỉnh được, `hanTai('ban_giao_chuyen_lop')`). | Bàn giao chưa theo L33 → [XM-1]. |
| L34 ô chọn | Bảo lưu / tạm dừng không sinh gì (N128). Quay lại học (`trangThaiHv.quayLaiHoc`) đi qua xếp lớp. Mở lớp mới (`createClass`) không sinh gì. | Ô chọn + tuyến / thông báo. |
| L01 người giao | Việc giao tay (`tasks.created_by`). SOS: việc chính "SOS · HV" phụ trách = GVCN (`yThuc/sosCha.ts`) = đúng "L01 SOS". Tuyến chuyển lớp / đổi GV: `phuTrachChinh` = GVCN lớp (chỉ đứng tên). | Ghi người giao cho tuyến mới. |
| L02 quyền người giao | Việc giao tay: người tạo sửa nội dung / hạn / người / theo dõi, xoá (Thùng rác) khi chưa cập nhật (`mgmttasks.ts` `quyenXoaViec`, `editMgmtTask`). Việc con tay của việc chính SOS (`tasks.cha_loai='sos'`). Case: chỉ Head đổi người (N154). | Áp cho tuyến mới; tuyến cũ (SOS, Case) đã có quyền riêng — xem mục 3. |
| L03 hạn việc chính | SOS: hạn riêng 5 ngày, không dời theo con. | Tuyến mới: hạn = max hạn con lúc tạo. |
| L04 / L04a theo dõi | `viec_theo_doi` + Head / GĐCN mặc định tính khi đọc cho việc khung đã giao (`headGdcnO`). | Tuyến mới: Head CN + GĐCN + GVBM (việc về HV) + người có việc con. |
| L07 đường lui | Việc giao tay: Xoá → Thùng rác (Khôi phục 30 ngày), Dừng hẳn, Hoàn tác giao. Lệnh chuyển lớp: Huỷ + Khôi phục. | Tuyến mới đi cùng đường đó. |

## 2. Thiết kế (PTA chốt 09/12: đồng ý D1 D2 XM-1 XM-2, sửa D3)

**PTA chốt 09/12:**
- D1 đồng ý. Người giao = người bấm thao tác (người khởi đầu tuyến). Migrate CHỈ thêm cột `tuyen_loai` / `tuyen_khoa`, thử trên mig.sqlite, ghi đếm dòng trước / sau.
  Tự xong khi việc con cuối xong; huỷ → dừng, khôi phục → mở lại. Việc chính đã xong không còn báo chờ / quá hạn ở bất kỳ đâu (badge, Công việc, chuông — một hàm).
- D2 đồng ý: chữ "Cần bàn giao"; tắt → chỉ chuông GVCN nguồn · TVV · BPXL. Chuyển lớp / đổi GV GIỮ mặc định BẬT (N153 ②).
- D3 SỬA: L34 mặc định TẮT (tắt → chỉ chuông); L32 (HV mới / lộ trình mới) mặc định BẬT. PTA gom hỏi chủ SP; đổi = một hằng số.
- XM-1 đồng ý: Bàn giao chuyển lớp lẻ = L33 (`hanChuNhat`); bỏ mốc 7 ngày QT chỉnh (cấu hình cũ để lại, ghi PR). Cuối khoá giữ mốc Final.
- XM-2 đồng ý làm trong PR này: tính khi đọc, KHÔNG thêm câu theo dòng (gộp Head / GĐCN theo chi nhánh, GVBM theo lớp đã nạp); đo /my-work, badge, Công việc trước | sau, trần ở tocDoDuong.ts.


**D1 — Việc chính = một việc giao tay (`tasks`) do máy tạo**, không bảng / panel mới:
`tasks` đã có đủ khung chung của L02 + L07 (người giao = `created_by`; sửa hạn, đổi phụ trách, theo dõi `viec_theo_doi` loai `van_hanh`,
Khẩn, mô tả `note` hiển thị định dạng N156, lịch sử, Xoá → Thùng rác + Hoàn tác, Dừng hẳn, việc con `parent_task_id`), đã hiện ở Công việc + panel.
Thêm 2 cột `tasks.tuyen_loai`, `tasks.tuyen_khoa` (migrate nhỏ, NULL cho việc cũ) nối việc chính với tuyến:
- L30: `('chuyen_lop', lệnh)` — việc con = 3 việc sẵn có (bước của tuyến `chuyen_lop`), panel việc chính hiện khối Tuyến sẵn có (KhoiTuyen).
- L31: `('doi_gv', việc Nhận thông tin)` — 2 việc con sẵn có.
- L32 / L34: `('hv_moi', HV)` … — việc con = 2 việc giao tay con (GVCN · BPXL) — cùng khung, không gì mới.
- Người giao + phụ trách việc chính = người bấm (L01). Hạn việc chính = max hạn con lúc tạo, lưu một lần (L03).
- Theo dõi lúc tạo: Head CN + GĐCN chi nhánh + GVBM của HV (việc về HV) + người giữ từng việc con (L04, L04a) — chèn MỘT câu `viec_theo_doi`.
- Tự xong: việc con cuối cùng xong → việc chính xong (lịch sử "Tự xong theo việc con"), như SOS. Lệnh huỷ → việc chính Dừng hẳn (hệ thống); khôi phục → mở lại.

**D2 — Ô "Cần bàn giao"** = ô "Tạo Bàn giao" sẵn có (#2730, đổi chữ; không thêm ô thứ hai). Tích: như nay + việc chính. Không tích: không Bàn giao,
không TVV, không BPXL, không việc chính → chỉ thông báo (chuông) cho người lẽ ra nhận việc (GVCN lớp nguồn · TVV · BPXL lớp đích).

**D3 — L34** (bảo lưu / tạm dừng · quay lại · mở lớp mới): ô "Tạo việc" trong hộp sẵn có, mặc định TẮT (đổi HV hằng ngày, việc không ảnh hưởng đầu ra → không thêm việc
khi không chọn); tắt → thông báo người nhận đề xuất ở L34. Tích → việc chính + việc con giao tay như L32.

## 3. Xung đột / câu hỏi
- **[XM-1]** L33 nói hạn mọi việc L30 / L31 = công thức Chủ nhật; Bàn giao chuyển lớp đang 7 ngày và QT chỉnh được (`QTV2-HAN`). Đề xuất: chuyển lớp lẻ → L33; Cuối khoá giữ mốc Final (`mocLoTrinh`).
- **[XM-2]** "Quy tắc chung cho mọi tuyến, cả SOS / Case": SOS đã đúng L01 (GVCN). Case: N154 (08/12) "chỉ Head sửa người phụ trách" ≈ L02 (Head = người giao). Theo dõi mặc định SOS / Case
  (Head CN + GĐCN + GVBM) chưa có — đề xuất làm ở PR này bằng cùng hàm `theoDoiMacDinh` (tính khi đọc, 0 dòng mới), nếu PTA đồng ý.

## 4. Điểm nối cho S5 `thong-bao`
- Không tích "Cần bàn giao" (L30): `baoKhongBanGiao` trong `classes/lienPhongBan.ts` (gọi cuối `dongBoLienPhongLenh`) — `notify` kind `giao_viec`, khoá `cl-khong-bg:{lệnh}`; S5 đổi chữ / kênh ở đây.
- Không tích "Tạo việc" (L32 / L34): `tuyenLe` trong `worklist/tuyenLe.ts` — `notify` kind `giao_viec` cho GVCN + BPXL lớp, khoá `tuyen-le:{loai}:{khoa}:{người}:{ngày}`.
- Tạo việc chính: `taoViecChinh` (`worklist/tuyenChinh.ts`) — audit `mgmt_task.create`; việc con giao tay báo qua `baoTheoDoi(..., suKien 'giao')`.
- Tự xong / mở lại / Dừng hẳn việc chính: `ghiTienDo` (`tuyenChinh.ts`, một câu sửa + một câu lịch sử cho lô); chuông đổi tiến độ (nếu S5 cần) gắn ở đây.

### [XM] ghi khi làm L31–L34 (08/12)
- [XM] Hạng mục (`HANG_MUC` trong `tuyenChinh.ts`) của loại lẻ hv_moi / lo_trinh_moi / quay_lai / tam_dung / lop_moi: tạm xếp theo nhóm Học viên / Lớp — PTA xem có cần mục riêng.
- [XM] HV mới: MỘT việc chính mỗi LÔ thêm HV (khoá = nhật ký lô, mô tả liệt kê từng em), không một việc mỗi HV.
- Lộ trình mới qua "Bước tiếp" (hocLai) dùng mặc định BẬT khi web chưa gửi ô.
- Migrate OV-13l thành bước rỗng: ép hạn ≥ 7 ngày trái L33 (XM-1), giữ thì mỗi lần migrate dời hạn lệnh mới.
- XM-2 (theo dõi mặc định SOS / Case): PTA đồng ý tách PR sau (08/12, PTA ghi Việc để sau) — Case chưa nằm trong "Đang theo dõi"; SOS khung thiếu GVBM. Migrate OV-13l rỗng: PTA đồng ý (L33 thắng), ghi trong mô tả PR.
- ponytail (ghi vào mô tả PR): Hoàn tác chung `daoLai` không gọi hook tuyến lẻ (chỉ các Hoàn tác riêng của thêm HV / học lại / tạm dừng / quay lại) · `quetViecChinh` chỉ bắt việc đang mở · `tuyenLe` vài câu mỗi lớp khi tạo nhiều lớp (lô ≤ trần dòng tạo lớp, hiếm).

## 5. Ý 17.4 — thao tác khác nên có tuyến / việc lẻ (gửi PTA gom hỏi chủ SP, KHÔNG tự làm)
(điền dần)

## 6. Tiến độ
- 09/12: đọc hiện trạng, soạn thiết kế, nhắn PTA D1–D3 + XM-1 XM-2.
- 09/12: D2 phần máy chủ xong (commit WIP): lệnh "Từ tuần" không hạn bàn giao = `tat` → không việc TVV / Nhận thông tin (đang mở thì đóng `system_khong_ban_giao`, bật lại mở lại), chỉ chuông. Kiểm `S3-L30` (prChuyenLopSuaSai) đạt. Chờ PTA chốt D1 D3 XM.
- 08/12: D1 + L31 + L32/L34 máy chủ xong (commit 9a9464eaa, 43ebe0b4a, 33b1f2cc3); kiểm prTuyenLe + LPB-10 (L31) đạt, trần TRAN_TUYEN_LE (tích +18 câu). PTA: XM-2 tách PR sau; check lượt 4 (sau S2 → S1 → S9).
- 08/12: rà `/code-review high` (commit 0e5b69cd9): xoá việc con → đồng bộ việc chính (xoá hết = giữ mở, khôi phục = mở lại); Hoàn tác tạm dừng / quay lại chỉ dừng việc của lần đó (lọc `created_at` ≥ lúc ghi); trùng việc đang mở → chuông; `taoViec` lạ → 400. Thêm TLE-7 · TLE-8; nhóm liên quan 592 phép đạt. Đang `/security-review`, soạn PR.
- 08/12: chủ SP đồng ý mặc định ô sinh việc — chuyển lớp / đổi GV BẬT, L32 BẬT, L34 TẮT (khớp code: `lenhChuyen.ts` banGiao mặc định bật, `phanCongGv.ts` banGiao mặc định bật, `TAO_VIEC_MAC_DINH`). Giao diện tuyến: S4 `cong-viec-ui` theo `thiet-ke/v35/cong-viec.html` e1–e5; S3 chỉ còn PR máy chủ L30–L34 sau lượt check 4.
