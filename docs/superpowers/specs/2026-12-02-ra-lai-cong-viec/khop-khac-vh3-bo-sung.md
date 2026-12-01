# Khớp / khác · PR vh3-bo-sung — N126 ⑬ Bổ sung hồ sơ + N128 L11 (KCK không đòi Target)

Session `ra-van-hanh-3` (Opus 5.5 · high), 02/12/2026. Cắt từ `main` mới nhất (sau #2551). Mockup `thiet-ke/v30` d26. Bảng lệch `van-hanh.md` #45 #46 #48 (phần KCK), L11.

## 1. Phạm vi sau rà PTA

| Yêu cầu | Nơi làm | Kết quả |
|---|---|---|
| ⑬ "ai có quyền sửa thông tin HV thì sửa ngay trong panel" — Head / QT / CX mở việc Bổ sung của TVV | `lamThayCua` nhánh `bo_sung_ho_so` của **#2551 (ra-khung-chung-2, đã merge)** — PR này KHÔNG sửa lại; web mở THẲNG panel Bổ sung (`SuaThongTinMotEm`, quyền từng ô theo GET `/students/:id`, máy chủ kiểm lại khi lưu) | KHỚP — bấm thử trên main (mục 4) |
| ⑬ / L1 / ⑯: "Tất cả" mở panel thật, không quyền thì chỉ xem | KHÔNG ẩn dòng (bỏ bộ lọc của bản trước — trái luật L1 / ⑯) | KHỚP |
| L11: HV đã tích KCK vẫn bị "Thiếu: Target" | `missingForStudent` (`schedule.ts`): `khong_cam_ket` = đủ; câu TVV (`SQL_HO_SO_TVV`) + hồ sơ HV truyền cờ — MỘT hàm cho chip "Thiếu thông tin", việc Bổ sung hồ sơ, hồ sơ HV, Học viên & Lớp | KHỚP |
| d26 gộp theo lớp + người, đầu panel "lớp · trường thiếu" | chưa làm | [XM] để sau (#40) |

## 2. Thao tác trước → sau

| Vai | Trước | Sau |
|---|---|---|
| HV KCK chưa có Target | bị đòi "Thiếu: Target" (việc TVV + chip) | không còn |
| Head / QT / CX mở việc của TVV | (#2551 đã sửa) panel thật | như #2551 |

Không mất thao tác.

## 3. Máy chủ → PTA `/code-review high`
`server/src/classes/schedule.ts` `missingForStudent` (N128 L11 thay OV-9) · `server/src/worklist/viecTvv.ts` (cột `khong_cam_ket`) · `server/src/students/profile.ts` (truyền cờ). Test `prKck` (KCK không thiếu Target). Chụp lại badge CVM1-7 (TVV 27 / 28 bớt 1 việc) + 3 băm TD4 "Tất cả" QL / QT — có ghi chú.

**Tốc độ + compute:** thêm một cột vào câu sẵn có; không thêm câu / request.

## 4. Kiểm (N126)
① Intent: người thấy việc là người làm được; KCK = đủ thì không sinh việc thừa.
② critique ≈ 33/40 (bản trước) — phần quyền / lọc đã giao lại #2551 theo PTA; còn [XM] mục 1.
③ Playwright tự viết (`bam-bosung.mjs`, scratchpad) trên nhánh này (main + #2551) — 7/7 ĐẠT: Quản trị (mở việc của TVV → panel thật, ô Ngày sinh sửa được, Lưu ghi máy chủ) · CX (mở được panel thật) · Head (không còn "Lê Minh Đức · Thiếu: Target") · L11 (mọi HV KCK chưa có Target) · TVV.
④ Ảnh: `docs/anh/vh3-bo-sung/`.
