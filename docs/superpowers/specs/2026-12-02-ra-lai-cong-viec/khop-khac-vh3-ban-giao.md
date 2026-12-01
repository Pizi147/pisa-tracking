# Khớp / khác · PR vh3-ban-giao — N126 ⑩ Bàn giao chuyển lớp + N128 ① ②

Session `ra-van-hanh-3` (Opus 5.5 · high), 02/12/2026. Mockup: `thiet-ke/v30` d17 (GVCN), d18 (GVBM), g3 (375), b6 (dòng danh sách). Bảng lệch: `van-hanh.md` #1 #2 #5–#8 #11 #12 #51–#62.

## 1. Truy vết khung → thành phần → ảnh

| Khung mockup | Thành phần web | Kết quả |
|---|---|---|
| b6 dòng "Bàn giao → MB BE 05" | `mywork.ts` contextLabel `→ {lớp đích}` (GVCN + GVBM), GVBM thêm ô kỹ năng `kyNang` | KHỚP |
| d17 tiêu đề + dòng phụ "GVCN · 2/5 HV đã xác nhận" | `BanGiaoPanel` `ngCanh` — bỏ tên HV + hạn lặp | KHỚP |
| d17 danh sách "HV · 5", mỗi HV một dòng, ✓ / viền vàng nháp | `DsEmBanGiao` (`.bg-ds*`) + `dauNhin` — bỏ chip "Môn 4/4", "● Chưa làm", dòng "→ lớp · tuần" (chỉ HV khác lớp đích / tuần) | KHỚP |
| d17 "Cần lưu ý" chỉ ngoại lệ | khối ẩn khi không việc dở / Case; Case cùng đầu gộp một dòng (`gopCase`) | KHỚP |
| d17 "Môn cần bàn giao" lưới 2 cột | `.bg-mon.luoi` (subgrid, cột môn max-content) — "L + R + G+V + P" một dòng | KHỚP |
| d17 ô môn chỉ đọc "R + W · Lê Minh Khoa chưa ghi · 01/12" | ô bấm là viết (N126 ⑩, N128 ②), phẳng như mockup tới khi rê / gõ; "{GV} chưa ghi · hạn" dòng mờ dưới | KHÁC có lý do: mockup vẽ R + W gộp một hàng, web mỗi môn một hàng vì mỗi môn một câu riêng (máy chủ lưu theo môn) |
| d17 Nhận xét "0 / 500" + lỗi tại ô | `Truong dem.toiDa = 500` | KHỚP |
| d17 chân "Tự lưu khi rời ô · Xác nhận · 1 HV" | giữ; bỏ "Đóng" riêng của phiếu — khung chung vẫn thêm một "Đóng" | KHÁC → ra-khung-chung (van-hanh.md mục 3) |
| d18 dòng phụ "môn R · W · 0/3 HV" | bỏ hạn lặp ở dòng phụ, bỏ "Đóng" | KHỚP |
| g3 375 HV chip xuống dòng | `.bg-ds` ≤ 639 px flex-wrap | KHỚP |
| GIỮ: "+ Thêm mô tả", khối Phụ trách / Hạn, Việc con, Nhật ký | khung chung (session ra-khung-chung) | GIỮ |
| GIỮ: khối điểm Final dưới tên ở Bàn giao môn (d18 không vẽ) | `KetQuaBanGiao` | GIỮ — [XM] #12 (điểm Final có ích khi viết) |

## 2. Thao tác trước → sau

| Thao tác | Trước | Sau |
|---|---|---|
| GVCN viết câu môn GVBM | bấm "Viết" → ô + Lưu + Đóng | bấm ô, gõ, rời ô = lưu (N128 ②); dòng mờ "{người} · viết thay · ngày" |
| Sửa câu môn sau xác nhận | "Sửa" (phiếu) → link "Sửa" từng môn | bấm ô (người có quyền); "Sửa" phiếu vẫn cho nhận xét |
| Phiếu "Cần làm lại" | "Giữ và lưu" chỉ ở Bàn giao môn | có cả ở phiếu GVCN |
| Dịch câu môn | nút Dịch cạnh câu | giữ, dưới ô |
| Chèn cho n HV · Hoàn tác | giữ | giữ |
| Xác nhận · việc tiếp › | Đóng + Xác nhận + Xác nhận · việc tiếp | Xác nhận + Xác nhận · việc tiếp (Đóng của khung) |
| HV bảo lưu / tạm dừng | có phiếu, sinh việc GVCN + GVBM | không phiếu, không việc, không bước Bàn giao ở Tuyến (N128 ①) |

Không mất thao tác nào.

## 3. Máy chủ (PTA chạy `/code-review high`)

- N128 ①: `coPhieu` + `CO_PHIEU_SQL` (shared) — bảo lưu như Dừng học hẳn: không hạn bàn giao khi ra lệnh, mọi câu đọc phiếu / việc / thẻ quá hạn / quyền xem GV cũ / dời hạn theo Final / Tuyến loại `bao_luu`. Lệnh bảo lưu cũ đã có hạn: tự rời mọi danh sách, không migrate.
- N128 ②: máy chủ ĐÃ đúng — `ghiMon` cho GVCN / Head ghi mọi môn, ghi `nguoi_ghi`, `dien_thay`, nhật ký `ban_giao.ghi_mon`; việc GVBM đếm theo câu đã có nên tự xong. Bấm thử xác nhận (mục 4).
- Dòng danh sách: `ViecBanGiao.dich` (cùng câu đọc, không thêm lượt).

**Tốc độ + compute:** không thêm câu / request. Ô môn lưu một PUT khi rời ô (như Bàn giao môn), không tải lại phiếu (làm mới khi đóng panel).

## 4. Kiểm (N126)

① Intent: luồng GVCN = chọn HV → (ngoại lệ) → môn → nhận xét → Xác nhận; bỏ bước "Viết" (một bấm ít hơn mỗi môn), không chặn khi GVBM chưa ghi. impeccable layout / polish theo d17.
② critique ≈ 29/40, không P0; đã sửa P1 (ô môn phẳng, chữ thẳng mép), P2 (dòng nhóm gọn "W4 SEP · 0/1", tên GV + hạn ra dòng mờ, mã lớp không gãy ở 375), P3 (rê chuột khác dòng chọn, viền nháp giữ khi focus), audit ✓ có chữ cho trình đọc màn. Còn lại → khung chung: dòng phụ 13 px.
③ Playwright tự viết (`bam-bangiao.mjs`, scratchpad) — ĐẠT HẾT: GVBM (việc 1 HV, không HV bảo lưu) · GVCN (4 HV không bảo lưu, không "Viết", ô bấm là viết lưu khi rời ô, nhật ký đúng người, Xác nhận → ✓) · GVBM sau (việc tự xong) · Head + Quản trị (mở panel thật, ô môn viết được).
④ Ảnh 1440 / 1280 / 375 + ảnh cặp: đường tuyệt đối trong mô tả PR.
`npm run check`: xem mô tả PR.
