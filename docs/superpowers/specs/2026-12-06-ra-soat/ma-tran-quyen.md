# Ma trận quyền (việc G) — rà ngày 07/12/2026

Đọc mã tại `77c694885` (đã có #2677, #2680, #2683). Chỉ đọc: **không** chạy server, check hay Playwright.

**Kết quả: P0 0 · P1 1 · P2 5.** Chưa thấy đường ghi hay đọc nào thiếu kiểm phạm vi gây lộ / sửa dữ liệu quan trọng.

## 1. Vai trong mã

| Tên gọi | Mã vai | Phạm vi | Ghi chú |
|---|---|---|---|
| QT | `system_admin` | toàn hệ thống | |
| Head (= QL) | `manager` | chi nhánh của grant (trống = tất cả) | |
| GĐCN | `branch_director` | như Head | đúng quyền Head, không nhận việc tự động (N75) |
| Admin | `office_admin` | chi nhánh | |
| GV | `teacher` | lớp được phân công | `teacherAllows` siết theo môn / chủ nhiệm |
| GVCN | `teacher` + phân công `is_core` | lớp chủ nhiệm | không phải vai riêng |
| GV S chéo | `teacher` + kỹ năng S ở hồ sơ | lớp FT cần chấm S | không phải vai riêng |
| TVV | `consultant` | chi nhánh | |
| CX | `cx` | chi nhánh (trống = tất cả) | |
| Lead TVV | `lead_consultant` | như CX | đúng quyền CX (N76) |
| BPXL | `scheduler` | lịch: mọi chi nhánh (N77); còn lại: chi nhánh gán | |
| Lead BPXL | `scheduler` không gắn chi nhánh | toàn hệ thống | làm hộ việc BPXL |
| Head tutor | `head_tutor` | toàn hệ thống | chỉ trang Tutor (vai đề bài chưa liệt kê) |

Nguồn: `server/src/seed/data.ts:52` · `server/src/permissions.ts:31`. Bản chính có thể được QT cấp thêm / bớt quyền ở Quản trị › Quyền theo vai; bảng dưới là mặc định.

## 2. Vai × hành động (máy chủ cho gì)

✓ trong phạm vi của vai · ○ chỉ xem · — không. Cột Head gồm GĐCN; CX gồm Lead TVV; BPXL gồm Lead BPXL. "Lớp" = chỉ lớp được phân công. Cột GV S chéo là quyền ở **lớp chấm chéo** (lớp mình dạy thì theo cột GV).

| Hành động | QT | Head | Admin | GVCN | GV | GV S chéo | TVV | CX | BPXL |
|---|---|---|---|---|---|---|---|---|---|
| Xem HV, hồ sơ, điểm | ✓ | ✓ | ✓ | lớp | lớp | lượt chấm | ✓ | ✓ | ✓ |
| Nhập / sửa điểm | ✓ | ✓ | ✓ | môn mình | môn mình | ô S được giao | — | — | — |
| Xếp / dời lịch MT (FT) | ✓ | ✓ | ✓ | ¹ | — | — | — | — | ✓ |
| Lịch lớp thường | ✓ | ✓ | ✓ | ✓ | dời môn mình | — | — | — | ✓ |
| Huỷ / khôi phục lượt | ✓ | ✓ | ¹ | ¹ | — | — | — | — | ² |
| Đổi hạn nhập điểm | ✓ | ✓ | — | — | — | — | — | — | — |
| Xem Case | ✓ | ✓ | ○ | lớp | lớp | — | ○ | ○ | — |
| Báo Case / SOS | ✓ | ✓ | — | lớp | lớp | — | — | — | — |
| Xử lý / đóng Case | ✓ | ✓ | — | môn mình + Ý thức | môn mình | — | — | — | — |
| Duyệt phương án, duyệt yêu cầu | ✓ | ✓ | — | — | — | — | — | — ³ | — |
| Ghi vi phạm | ✓ | ✓ | — | lớp | lớp | — | — | ✓ | — |
| Xử lý Ý thức | ✓ | ✓ | — | lớp CN | — | — | — | ✓ | — |
| Sửa thông tin HV | ✓ | ✓ | ✓ | lớp CN | — | — | ✓ | ✓ | — |
| Target, trạng thái, thi thật | ✓ | ✓ | ⁴ | lớp CN | — | — | ✓ | ✓ | — |
| Bước tiếp | ✓ | ✓ | — | — | — | — | ✓ | ✓ | — |
| Thêm HV | ✓ | ✓ | — | lớp CN | — | — | ✓ | ✓ | — |
| Tạo lớp | ✓ | ✓ | — | — | — | — | ✓ | ✓ | — |
| Sửa lớp, chuyển lớp | ✓ | ✓ | ⁴ | — | — | — | — | ✓ | — |
| Chốt lộ trình Cuối khoá / Xét lại | ✓ | ✓ | — | — | — | — | — | — | — |
| Phân công GV | ✓ | ✓ | — | GV môn lớp CN | — | — | — | — | — |
| Khu Công việc | ✓ | ✓ | chấm + nhắc | của mình | của mình | của mình | của mình | ✓ | việc lịch |
| Bảng Vận hành | ✓ | ✓ | việc được giao | việc được giao | việc được giao | việc được giao | việc được giao | ✓ | việc được giao |
| Phân tích | ✓ | ✓ | ✓ | — | — | — | — | ✓ | — |
| Trang Tutor | ✓ | ○ | — | — | — | — | — | ○ | — |
| Quản trị hệ thống | ✓ | — | — | — | — | — | — | — | — |

1. Chỉ khi QT bật "Mở sửa lịch Test" (`platform/moSuaLichTest.ts:46`). Riêng GVCN luôn dời được MT tuần đã qua.
2. Chỉ Xoá / Khôi phục lượt và kỹ năng **chưa có điểm** (N63 ②); không "Huỷ".
3. CX duyệt được phần Ý thức (`permissions.ts` `duyetYThuc`).
4. Admin có thao tác hàng loạt trong chi nhánh theo N143 (#2680) — đã rà ở PR đó, không rà lại.

Đang làm ở session khác, chưa tính là lệch: N141 (Lead làm thay trong đội) và XM-10 (Lưu trữ › Công việc).

## 3. Đường API

489 đường trong `server/src/routes/index.ts`. Lớp chặn: đăng nhập → cổng khu (`index.ts:166-212`: Test cần `test.view`, Phân tích cần `analysis.view`, Công việc cần `work.view`, có ngoại lệ cho TVV và việc Vận hành được giao) → kiểm quyền + phạm vi trong hàm nghiệp vụ.

Số đường theo nhóm (đọc/ghi): admin 13/20 · attachments 2/4 · attempts 2/16 · auth 2/2 · bai-tren-lop 0/2 · ban-giao-gv 1/4 · bao-cao-ph 1/1 · cases 2/13 · cham 2/1 · chuyen-lop 1/0 · classes 33/26 · cycles 6/13 · demo 3/3 · dich 0/1 · diem 0/1 · discipline-measures 0/6 · followups 1/4 · giao-viec 1/17 · giao-vien 6/0 · hang-loat-hoc-vien 0/2 · highlights 1/0 · hoc-vien-lop 8/3 · intake 0/4 · interventions 1/15 · ke-hoach-test 5/8 · ky-vong 0/1 · lenh-chuyen 2/9 · lich-su 1/0 · lo-trinh 1/0 · me 1/1 · meeting 2/3 · metrics 1/0 · mgmt-tasks 3/7 · mini-test 0/2 · my-work 4/1 · notifications 1/4 · phan-cong 0/5 · phan-tich 17/0 · phoi-hop-sos 1/9 · ref 11/1 · regular 2/2 · s-expert 0/4 · session 0/1 · signals 1/0 · students 20/22 · tasks 1/1 · theo-doi-viec 1/2 · thung-rac 2/1 · tim 2/0 · tinh-hinh 0/6 · tong-quan 15/0 · tutors 6/10 · tuyen 1/2 · viec-khan 0/1 · violations 2/6 · xuat-mt 1/1 · y-thuc 4/15 · yeu-cau 2/10.

Đã kiểm tay các chỗ dễ hở, đều ổn: tệp đính kèm, ghi chú lịch thi, cấu hình Quản trị, hoàn tác tình hình / quay lại học, theo dõi tuyến, chuông, Phân tích, hồ sơ GV, mọi đường ghi theo lô, `/ref/teachers`, `/ref/users`, signals, `/demo/*` (404 ở bản chính).

## 4. Danh sách lệch

### P1

**L1 · Máy chủ cho, web ẩn: BPXL với kỹ năng / lượt MT chưa có điểm (trái N63 ②).**
- `web/src/modules/fasttrack/MockDetailPage.tsx:273` "Đưa lại cả 4 kỹ năng" và `:759-760` (`huy: canSkipSkill` → mất "Xoá" / "Khôi phục" kỹ năng, `shared/domain/thaoTacMt.ts:83,144`); `web/src/modules/test/keHoach/HopKyNang.tsx:89` cùng kiểu.
- `MockDetailPage.tsx:290` (theo `canCancel`) báo "Chỉ Head khôi phục được lượt đã huỷ" — sai với BPXL; hàng MT ở hồ sơ HV thì đúng (`coTheKhoiPhuc`).
- Máy chủ cho: `fasttrack/skillSchedule.ts` `setSkillScope`, `fasttrack/attempts.ts` `duaLaiCaLuot` / `reopenAttempt`.
- Đề xuất: máy chủ trả thêm cờ "được xoá / khôi phục" (đã tính cả BPXL chưa điểm) và ba chỗ trên dùng cờ đó.

### P2

**L2 · Máy chủ cho, web ẩn: công tắc "Mở sửa lịch Test" đang BẬT.**
- `server/src/normal/regular.ts:1346` (`canPlan`) và `:1480` (`canCancel`) chỉ hỏi quyền gốc → GVCN không thấy nút tạo lịch ở lớp thường (`LuoiThuong.tsx:355`), Admin / GVCN thấy "Chỉ Head khôi phục…" (`LuotThuongPage.tsx:146`); `web/src/modules/test/keHoach/NganXepLichMt.tsx:61` cũng hỏi `plan.week`.
- Đề xuất: hai cờ ở `regular.ts` dùng `choSuaLichTest` / `choHuyKhoiPhucLichTest` như màn FT (`attempts.ts:1330-1333`).

**L3 · Máy chủ cho, web ẩn: tài khoản vừa GV vừa CX mất góc Phân công GV.**
- `web/src/modules/students/StudentsPage.tsx:129` (`vaiXemHocVien` trả rỗng khi kiêm GV), máy chủ cho ở `classes/phanCongGv.ts:543`.
- Đề xuất: điều kiện dùng `session.roles.includes('cx')` thay cho `vai === 'cx'`.

**L4 · Web hiện, máy chủ chặn: sửa câu trả lời yêu cầu khi thẻ đã ra ngoài phạm vi (em đổi chi nhánh).**
- `web/src/modules/duyet/TheYeuCau.tsx:112` (theo vai) · `server/src/duyet/yeuCau.ts:361-369,708` (theo phạm vi).
- Đề xuất: thẻ trả cờ `suaTraLoiDuoc` từ máy chủ.

**L5 · Web hiện, máy chủ chặn (người kiêm nhiều vai / chi nhánh): `can()` của web không xét phạm vi.**
- `web/src/lib/session.tsx:183` gộp quyền mọi grant; dùng cho nút ở `LuoiThuong.tsx:465`, `LuotThuongPage.tsx:313`, `HopKyNang.tsx:89`, `NganXepLichMt.tsx:61`, `TabHocVienLop.tsx:71`.
- Đề xuất: không làm riêng; khi sửa L1, L2 thì chuyển các nút đó sang cờ theo lớp của máy chủ.

**L6 · Đường thừa trả danh sách người toàn hệ thống.**
- `GET /ref/people` (`routes/index.ts:542` → `worklist/meeting.ts:778`): ai có `meeting.view` ở bất kỳ đâu thấy tên, chức danh, vai, mã chi nhánh của mọi tài khoản; web không còn gọi.
- Đề xuất: xoá đường và `searchPeople` nếu không còn nơi dùng khác.

## 5. Chưa phủ

- Không bấm thử; mọi kết luận là từ đọc mã.
- Phía web chỉ rà các chỗ web **tự** tính quyền / vai và các cờ liên quan lịch Test; nút theo cờ máy chủ khác (Case, Ý thức, Công việc) coi là khớp, chưa đối từng nút.
- Quyền QT đã chỉnh tay trên bản chính chưa đối chiếu.
