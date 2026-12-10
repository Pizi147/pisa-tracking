# N198 — MT lộ trình đã kết thúc: chỉ xem (Head + QT vẫn sửa)

Luật: `plan.md` N198 (đọc nguyên văn NV + chủ SP ở đó).

## Hiện trạng (PTA kiểm 10/12)
- Đường nhập điểm / dời lịch / "-" MT (`server/src/fasttrack/scoring.ts`, `skillSchedule.ts`, `absence.ts`, `server/src/cham/*`) KHÔNG xét `learning_cycles.status` của lộ trình chứa lượt → HV học liên tục LT1 → RF → LT2 vẫn sửa / dời MT lộ trình cũ, điền nhầm điểm.
- Tên lộ trình: `shared/domain/students.ts` `ROUTES` · `ROUTE_NAME` · `maLoTrinhNgan` (Khác có tên tự đặt).

## Làm
1. **Máy chủ chặn** (một hàm dùng chung, mọi đường ghi điểm / xoá điểm / dời / "-" / bỏ kỹ năng của MT và Test lớp thường): lượt thuộc lộ trình đã kết thúc (không còn chạy) → 403 "Lộ trình {nhãn} đã kết thúc — chỉ Head hoặc Quản trị sửa được." trừ Head (trong phạm vi) + Quản trị. Nhật ký như cũ.
2. **Web**: ô / nút của lượt đó ở chế độ chỉ xem với vai khác (theo cờ máy chủ trả, không tự đoán), Head + QT sửa như cũ.
3. Ô chưa thi của lộ trình đã kết thúc: không đếm "còn trống", không sinh việc chấm / Case / SOS vắng (kiểm đường đếm `/my-work`, bảng lớp).
4. **Nhãn** "LT1 · MT2" / "RF · MT1" / "{tên Khác} · MT1" / "RF 2 · MT1" (cùng loại lặp lại) — một hàm shared; CHỈ ở chỗ rộng: hồ sơ HV (Test / lịch sử MT), tiêu đề panel chấm / nhập điểm, lịch sử. KHÔNG thêm vào dòng Công việc, ô lưới, chip.
5. Không đổi dữ liệu.

## Tốc độ + compute
Cờ "đã kết thúc" lấy trong câu đọc lượt sẵn có (JOIN `learning_cycles`), không thêm câu theo từng ô. Trần câu `tocDoDuong.ts`.

## Kiểm
- Phép kiểm máy chủ: GV / GVCN / TVV sửa điểm, dời, "-" lượt lộ trình đã kết thúc → 403; Head + QT → đạt; lộ trình đang chạy không đổi; ô trống lộ trình cũ không đếm.
- Thử trên bản chép thật (`mig.sqlite`, xem memory kiem-tren-ban-chep-that) một HV LT1 → RF → LT2.
- Bấm thử Playwright theo vai GV, GVCN, Head, QT — 1440 + 375; ảnh trước / sau (không commit); `khop-khac-n198.md` bảng thao tác TRƯỚC → SAU.
- Skill: `karpathy-guidelines`, `/ponytail lite`, impeccable `polish` + `critique`, `/ponytail-review`, `/security-review` (đổi quyền).

## Bổ sung (chủ SP 10/12, sau khi giao) — xem `plan.md` N198 ④
6. **Lộ trình kết thúc**: MT CHƯA THI (chưa có điểm) → huỷ, coi như không tồn tại — không xếp bù, không tính vắng, không sinh việc chấm / Case / SOS vắng, không hiện ô trống ở lưới / bảng lớp / hồ sơ. MT đã có điểm giữ nguyên (chỉ xem trừ Head + QT). Làm cả cho dữ liệu đã có (lộ trình đã kết thúc từ trước) — bằng cách lọc lúc đọc hoặc đóng lúc chạy, KHÔNG xoá dữ liệu.
7. **Tạm dừng học**: MT chưa thi của lộ trình đang tạm dừng cũng rời lịch (không việc, không ô trống, không vắng).
8. **Học lại**: máy tự xếp lại các MT còn lại theo tuần học lại (mốc tuần như lộ trình đang chạy, dùng hàm xếp lịch MT sẵn có — `lichMt.ts` / `mtMacDinh.ts`), không ai xếp tay. Kiểm luật tạm dừng / học lại sẵn có trước (grep "tạm dừng" / `paused` trong plan.md + `server/src/fasttrack/`), làm theo nền, không làm lại.
- Phép kiểm thêm: kết thúc lộ trình còn MT chưa thi → không còn trong lưới / đếm; tạm dừng → MT rời lịch; học lại tuần X → MT xếp lại đúng tuần từ X.
