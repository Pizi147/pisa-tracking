# N202 — Rà soát Công việc (task) + Vi phạm: lỗi, chỗ chặn cứng

Luật: `plan.md` N202 + bảng luật `plan.md` 1.6 + các dòng N gần nhất (`grep -n "^| N1[0-9][0-9] \|^| N20[0-9] " plan.md`). Rulebook: `thiet-ke/PISA-Rulebook-2026-09-19.md`.
**Chỉ rà + báo cáo, KHÔNG sửa code** (PTA giao sửa sau khi chủ SP duyệt).

## Phạm vi
- **Công việc / task**: `/my-work` (danh sách, badge, Đã xong, Đang theo dõi), panel việc mọi loại (Chấm, Nhận xét, Case → PA → Kết quả PA, SOS + việc con, Phối hợp, Trao đổi PH / Báo PH chuyển lớp, Thi thật → Bước tiếp, Lộ trình mới, giao việc tay + Task, tuyến việc nhiều bước), Bình luận + @, chuông, Hoàn tác, sửa Phụ trách / Hạn, việc đã xong sửa lại.
- **Vi phạm / Ý thức**: vắng, muộn, BTVN, vi phạm nội quy → SOS cấp, Case, Phối hợp, chuông; tab Ý thức hồ sơ HV + lớp; hàm đêm `chot-vang`.

## Tìm gì
1. **Chặn cứng**: nút / ô bị khoá mà không có lý do tại nút hoặc không có đường lui (trái memory "Không khoá cứng": luôn Hoàn tác + khôi phục, khoá chỉ khi là luật nghiệp vụ thật); 403 với vai lẽ ra được làm; việc kẹt không đóng / không xong được; việc không có người nhận; việc mồ côi khi HV chuyển lớp / tạm dừng / kết thúc / đổi lộ trình / đổi GV.
2. **Lỗi logic so luật**: việc sinh sai / thiếu / trùng; hạn sai; việc đã xong nơi khác còn báo chờ / quá hạn; số badge ≠ danh sách ≠ panel; quyền giao diện ≠ quyền máy chủ.
3. **Lỗi giao diện chặn thao tác**: lỗi console, panel trống, nút không phản hồi, 375 không bấm được.

## Cách
- Đọc mã theo luồng (máy chủ `server/src/worklist/`, `server/src/cases/`, `server/src/sos/`, đường ý thức… — tự tìm), đối chiếu luật.
- Bấm thử từng vai (GV, GVCN, TVV, Lead TVV, BPXL, CX, Head, GĐCN, QT) trên DB demo (`data/pisa-demo.sqlite`, đăng nhập POST `/api/demo/session` {userId}) bằng kịch bản Playwright tự viết; dev server riêng trong worktree, cổng riêng; tắt khi xong.
- Bản chép thật `D:\Github\pisa-mig\mig.sqlite`: CHỈ ĐỌC (chép ra scratchpad) để đếm việc mồ côi / kẹt thật.
- Không chạy `npm run check` (không sửa code).

## Đầu ra
`docs/superpowers/specs/2026-12-10-sau-deploy/ra-soat-task-vi-pham.md`: bảng mỗi lỗi một dòng — mức P0 (mất dữ liệu / kẹt việc thật) · P1 (chặn thao tác) · P2 (lệch số / luật) · P3 (nhỏ); **hiện trạng đã kiểm** (bước tái hiện, vai, ảnh nếu cần — ảnh để scratchpad không commit); luật liên quan; **đề xuất sửa một dòng** + tệp. Tách rõ "đã kiểm thấy lỗi" với "nghi, chưa kiểm". Có mục "Đếm trên bản chép thật" (số việc kẹt / mồ côi).
Commit báo cáo lên nhánh riêng, mở PR docs, nhắn PTA Plan link + 5 lỗi nặng nhất.
