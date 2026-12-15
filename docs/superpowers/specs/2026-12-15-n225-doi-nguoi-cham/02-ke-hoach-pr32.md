# PR-32 — Đổi người chấm bài đã thi (N225) · kế hoạch code

**Goal:** trên việc chấm, đổi người chấm nhóm bài đã thi chưa chấm (lớp × môn × tuần thi) giữa GV lúc thi ↔ GV đang dạy, có Hoàn tác.
**Architecture:** bảng `doi_nguoi_cham` (có dòng = nhóm theo GV đang dạy). `nguoiGiuO` đọc bảng CHỈ ở nhánh "lúc thi ≠ đang dạy" → Công việc, Nợ điểm,
Lịch Test, quyền nhập, sổ nghĩa vụ đi theo vì cùng hàm. Một POST đổi / Hoàn tác. Web: ô bấm ▾ ở khối Phụ trách panel chấm.
**Spec:** `01-thiet-ke.md` (cùng thư mục). Luật: plan.md N225, N244 ②.

## Quyết định của người làm (thiết kế để mở)
- Bảng `doi_nguoi_cham (class_id, mon, tuan, tao_boi, tao_luc)`, khoá (class_id, mon, tuan). `mon` = lớp thường gộp ô W1 / W2 thành `writing` (W1 · W2 cùng tuần một người chấm); lớp FT giữ `writing1` / `writing2` riêng (FT phân công riêng từng phần).
- Đường: `POST /api/doi-nguoi-cham` `{ classId, kn, tuan, theoDangDay, nguoiGiu, hoanTac? }` → `{ mon }` (lựa chọn mới). `nguoiGiu` ≠ người đang giữ → 409.
- Ai bấm: người đang giữ, hoặc grant `manager` / `system_admin` phủ chi nhánh lớp. CX chỉ thấy tên (N52 — PTA trả lời [XM] 17/12, sửa `01-thiet-ke.md` #3026).
- Không bỏ lớp khỏi `phanCongCu` của GV cũ (chỉ xem lớp tới khi bài chấm xong — như trước PR).
- Hoàn tác: cùng POST chiều ngược, nhật ký `doi_nguoi_cham.hoan_tac`, xoá chuông chưa đọc của lần đổi (cùng `dedup_key`) thay vì gửi chuông mới.
- Ô đã có điểm: không chuyển (POST chặn khi nhóm hết bài chưa chấm). Sổ nghĩa vụ ô đã xong: người lúc thi như cũ, trừ ô nhóm đã chuyển mà GV đang dạy nhập → GV đang dạy.

## Tasks
1. **Migrate + bảng** — `server/src/migrate/prDoiNguoiCham.ts`, `schema.sql`, `migrate.ts` (bước cuối), `platform/xoaTaiKhoan.ts` (`tao_boi` dấu vết).
   Kiểm: chạy lặp không đổi; thử trên bản chép `mig.sqlite` (scratchpad).
2. **`luaChonCham` + `nguoiGiuO` (TDD)** — `worklist/scoreDebt.ts`: `luaChonCham(classIds, today) → (classId, skill, tuan) => { lucThi, dangDay, theoDangDay } | null`;
   `nguoiGiuO` dùng chung. `laNguoiGiuO` nhớ thêm bảng `doi_nguoi_cham`. Test `tests/prN225.tests.ts` viết TRƯỚC: đổi → nợ điểm / Công việc / Lịch Test / sổ / quyền nhập theo GV mới; Hoàn tác về GV cũ; chưa thi / cùng người / chấm chéo → null.
3. **API + quyền + chuông + nhật ký** — `worklist/doiNguoiCham.ts` + route. Test: 403 người thứ ba (API thật), 409 lệch người giữ, nhóm hết bài → 409, GV cũ hết quyền nhập, đổi GV lần hai → theo GV mới nhất, người nhận mất vai → về GV lúc thi / người hiệu lực, chuông ≤ 2.
4. **Dòng việc mang lựa chọn** — `gomBaiNhapDiem(…, kemDoiCham)`: `WorkItem.doiCham = { duoc, mon[] }` chỉ khi người xem bấm được (0 câu thêm khi không có ô ở nhánh khác người).
5. **Web** — `PanelNhapDiemTuan.tsx` `KhoiDauCham`: tên → ô bấm ▾ (`o-bam`), `HopNho` hai lựa chọn có nhãn, chia theo môn; chọn = lưu, toast Hoàn tác; `BaoDaGiao` giữ panel, đọc lại `/my-work` + lưới.
6. **Đo + kiểm** — trần câu ở `tocDoDuong.ts` (POST + `/my-work` có nhóm đã chuyển), số câu trước → sau; `/security-review`; Playwright GV cũ, GV mới, Head, QT, CX 1440 + 375; `khop-khac-pr32.md`.

## Review Focus
- Đổi GV lần hai sau khi đã chuyển → bài theo GV mới nhất, không kẹt người giữa.
- GV cũ còn lưới mở sau khi chuyển → ô thành chỉ xem / PUT bị 403, không mất chữ.
- Hai người cùng bấm (Head + GV) → người sau nhận 409 + tải lại.
- Việc nhiều môn khác người giữ / nhiều lớp → hộp chia theo môn (+ lớp).
- Lớp thường W1 / W2 → một dòng Writing, đổi cả hai ô.
