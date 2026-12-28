# Bàn giao Đợt 57b (nhánh `claude/dot-57b-doc-truoc-ban-giao`)

## Trạng thái
Xong Việc 1 đến 5 (N532). Không migrate, không đổi quyền ghi. Rà bảo mật: một lỗi mức vừa, đã sửa (dưới). `npm run check` đầy đủ: EXIT 0, `CHECK ĐẠT`: 10.633 phép kiểm, 9 bước kiem-*, `tsc` web đều đạt. Trong lượt đó sqld tự bỏ qua vì máy thiếu chương trình; chạy bù riêng: 5 trên 5 đạt.
Ảnh ở scratchpad của phiên, không commit: GVCN lớp mới 1440 tối và 1280 tối, GV bộ môn lớp mới 1440 sáng; mỗi bộ gồm dải Sắp chuyển và panel khi chưa ai viết, viết một phần, đã đủ.

## Đã làm
- Một luật đọc cho phía lớp đến: `docPhiaDich` (`banGiao.ts`), dải Sắp chuyển và phiếu cùng gọi. `du`: đã xác nhận hoặc đã chuyển, như cũ. `truoc`: còn chờ chuyển, chưa xác nhận, chỉ GV đang có phân công ở lớp đến.
- Đọc trước chỉ mở qua đường của dải (`/lenh-chuyen/ban-giao?lop=&dich=&sap=1&lenh=`). Máy chủ chỉ gửi câu môn đã ghi; Nhận xét nháp của GVCN và phần tự điền không ra khỏi máy chủ.
- Phần chưa viết ghi "Chờ {tên}", lấy từ chính việc Bàn giao (kể cả việc đã giao người khác).
- Panel chỉ xem: Nhận xét hiện bằng chữ, không ô nhập, không nút ghi.
- Mở từ lớp đến theo một HV thì chỉ ra HV đó, kể cả khi Head mở (N261).

## Rà bảo mật
- Mức vừa, đã sửa: ô "Writing cũ" còn gửi câu đang chờ làm lại và câu của môn đã bỏ khỏi bàn giao khi đọc trước. Phép kiểm 57b-8 đỏ trước, xanh sau.
- Không thấy vượt quyền, đọc nhầm HV, chèn SQL hay đường ghi nào nới.

## Số đo
- Phiếu đọc trước: 17 câu SQL, 1 HV và 6 HV như nhau.
- Dải Sắp chuyển và `/classes/:id`: không thêm câu nào (42b2-3 giữ nguyên số).

## [XM]
1. Đọc trước chỉ cho GV có phân công ở lớp đến. Head, TVV của lớp đến không dạy lớp vẫn chờ xác nhận như cũ (Head cùng chi nhánh vốn đọc được từ phía lớp cũ).
2. Đọc trước chưa có nút Dịch: nút này dựa vào đường đọc một phiếu và đọc thẳng cột nháp, nên đường đó giữ 403. Muốn có phải sửa `server/src/dich/dich.ts`, ngoài danh sách tệp.
3. Đọc trước không có phần tự điền (Case, Kết quả, Ý thức, Tuyến), vì luật nói "phần đã viết".
4. HV đã chuyển mà GVCN chưa xác nhận: GV lớp mới vẫn thấy chữ nháp như trước 57b. Chưa đổi, cần quyết có che không.
5. `choGvcn` khai kiểu tại chỗ ở `banGiao.ts` và `BanGiaoPanel.tsx`, vì `shared/domain` không nằm trong danh sách tệp.
6. Sửa một dòng ngoài danh sách: `prDot42b2.tests.ts` (42b2-2) mong đợi luật cũ, GV lớp đến chưa đọc được. Thêm đăng ký ở `run.ts`, `en.ts`.
7. Phiên không có skill `thiet-ke` nên không chạy được `kiem.mjs`: bước máy kiểm giao diện KHÔNG KIỂM ĐƯỢC. Đã đi đường thay ở K15: impeccable, unslop.
8. Cột Bàn giao ở dải bị cắt chữ khi nhiều người còn nợ, có sẵn từ 42b, chưa sửa. Panel ghi đủ tên.
9. HV tạm dừng: dải ghi "Tạm dừng", panel ghi tên GV đang dạy từng môn.

## Để bấm thử cuối
- GVCN và GV bộ môn lớp mới: mở dải Sắp chuyển, bấm Đọc bàn giao ở ba lúc: chưa ai viết, viết một phần, đã xác nhận.
- GVCN lớp cũ xác nhận rồi mở lại phiếu: bên lớp mới, Nhận xét về "Chờ {tên}".
- Đang mở panel thì quyết định bị huỷ hoặc đổi lớp đích: tải lại thấy lời báo, không còn chữ cũ.
- Hai HV cùng lớp cũ đi hai lớp: GV mỗi lớp chỉ thấy HV của mình.
- Head mở từ lớp đến: chỉ một HV, đủ nội dung. BPXL: không có nút Đọc.
- Bản tiếng Anh của panel và câu hướng dẫn.
