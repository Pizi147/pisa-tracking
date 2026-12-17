# Bộ tình huống Task + Case (N270, chủ SP 18/12)

Dùng lại khi rà Công việc và Case theo trải nghiệm người dùng. Đây là danh sách tình huống để DỰNG, không phải luật: đúng / sai đối chiếu `plan.md` bảng 1.6 SAU khi bấm (K1). Bổ sung cho bộ chung `.claude/skills/nguoi-dung-bam-thu/tinh-huong.md` (TH-A … TH-Z).

Mỗi luồng đi đủ 6 mốc của agent `nguoi-dung-bam-thu`: tạo → nhận tin → làm → sau khi làm → đổi ý → thời gian trôi. Rồi đi các nhánh rẽ và các ca khó chung (TH-Z).
Ở mỗi mốc ghi thêm **khối lượng**: số lần bấm, số lần đổi trang, số việc vai đó phải làm cho MỘT HV, MỘT tuần.

Vai: GV bộ môn (GVBM), GVCN, TVV, Head, GĐCN, BPXL, CX, Admin, QT. Mỗi nhóm có người chỉ xem (theo dõi, vai không có quyền) và người ngoài chi nhánh (mở link).
Trạng thái phải thử ở mọi loại việc: chưa tới hạn · tới hạn · quá hạn · đang làm dở (có nháp) · xong · đã đóng / bỏ · bị dừng · mở lại · Hoàn tác.

## TC-1 · Việc tay (giao tay)
- Luồng: Head giao việc cho GV (hạng mục, hạn, mô tả, ảnh) → GV nhận chuông → GV ghi Kết quả, Hoàn thành → Head thấy "A đã xong" → Head Mở lại → GV làm lại.
- Nhánh: giao nhiều người · tự giao cho mình · thêm người theo dõi · "+ Việc con" (có / không người nhận, có / không hạn) · đề nghị hạn mới → duyệt / từ chối / rút · Dừng rồi Mở lại · sửa hạn, đổi người khi việc đang mở · xoá việc rồi Hoàn tác · bình luận "@" · nhóm tự đặt ở "Việc được giao" · Đang theo dõi, Chờ duyệt.
- Vai: Head, GĐCN, GV, GVCN, TVV, BPXL, QT (làm thay), người theo dõi.

## TC-2 · Tuyến, việc chính – việc con
- Luồng: việc chính có tuyến nhiều bước (SOS, Ý thức, Bàn giao, Lộ trình mới) → mỗi bước tới đúng người → người làm bước của mình → tuyến đổi ✓ → người sau nhận.
- Nhánh: Hoàn thành tay việc chính khi còn việc con (việc con của mình khép "theo việc chính", việc người khác giữ) rồi Hoàn tác · "+ Việc con" dưới SOS / Ý thức · mở việc con → "Quay lại việc chính" · người chỉ xem mở tuyến (TVV, GVBM) · bước quá hạn · tuyến của việc đã xong vẫn đúng lần đó.
- Vai: GVCN, TVV, Head, CX, BPXL, GVBM (chỉ xem), GVCN cũ.

## TC-3 · Case: vòng đời
- Luồng: hệ thống mở Case (MT trượt / SOS) → Nhận Case → Mô tả Case (nguyên nhân, mô tả, ảnh) → Xác nhận Case → … → Hoàn thành Case / Không cần theo dõi.
- Nhánh: Case nhóm nhiều HV (một HV làm riêng, cả nhóm, bỏ một HV khỏi nhóm) · Head / GĐCN sửa Case · Case S (Speaking) · Đề nghị Head xoá Case → Head duyệt / từ chối → khôi phục · Hoàn thành Case khi còn PA chưa có kết quả cuối · Case của HV đã chuyển lớp / Học tiếp / tạm dừng · lớp không có GV đúng kỹ năng.
- Vai: GVBM (người được giao), GVCN, Head, GĐCN, TVV (chỉ xem), QT.

## TC-4 · Phương án (PA)
- Luồng: Case đã mô tả → "+ Thêm PA" (loại, người dạy, số buổi, hạn) → Xác nhận PA (khi cần) → PA chạy → kỳ kết quả tới.
- Nhánh: sửa PA · xoá PA rồi Hoàn tác / khôi phục · Điều chỉnh PA (đổi nội dung, đổi người, đổi số buổi) · PA thay · Xếp tự học · Học Tutor · PA Bổ trợ + Mini Test · PA theo quy chế (SOS) · Xác nhận PA cùng lúc nhiều HV · "PA đang chạy" ở Công việc · HV ≥ 2 PA cùng kỹ năng.
- Vai: GVBM, GVCN, Head, người dạy Tutor, TVV (chỉ xem).

## TC-5 · Kết quả PA
- Luồng: tới kỳ → việc "Kết quả PA" → ghi Tiến triển, Nhận xét, số buổi, Quyết định (Giữ nguyên / Điều chỉnh / Kết thúc PA) → Lưu → kỳ sau mở.
- Nhánh: nhóm nhiều HV (mỗi HV một dòng, ghi từng PA, "còn n / N HV", "HV tiếp ›") · Lưu nháp · gõ dở rồi đổi HV / đóng (hỏi "Bỏ chữ?") · hai phiên cùng lưu một kỳ ("Kỳ này đã có người lưu" → "Tải lại" → "Sửa kết quả" + "Chữ bạn gõ dở · Dùng") · Sửa kết quả kỳ trước · Xoá kết quả rồi Hoàn tác · HV vắng buổi (Xếp bù, Kết thúc PA) · quá hạn lâu · Kết thúc PA ở lần cuối · lỗi lưu (`save_failure`).
- Vai: GVBM, người dạy, Head (làm thay), GVCN, TVV (chỉ xem).

## TC-6 · Sự kiện HV / đổi người làm đổi việc Task + Case
- Luồng: HV đang có việc Task + Case mở ở nhiều người → một sự kiện → xem từng việc đi đâu, ai còn thấy, chuông báo ai.
- Sự kiện: chuyển lớp (ngay / cuối khoá) · Bàn giao GVCN / GVBM · đổi GV / GVCN lớp · tạm dừng rồi quay lại · Học tiếp · Lộ trình mới · lớp kết thúc · lưu trữ HV · HV vào lớp B rồi rời B.
- Vai: Head, GVCN cũ / mới, GVBM cũ / mới, TVV, BPXL.

## TC-7 · Số đếm, chuông, khối lượng
- Luồng: một tuần điển hình của từng vai (dời ngày demo qua thứ 2 → chủ nhật): mở Công việc mỗi ngày, làm hết việc tới hạn.
- Ghi: số ở menu / đầu trang / tab / đầu nhóm / chuông / Tổng quan có khớp nhau và khớp số dòng không · việc xong có còn đếm ở đâu không · tin đã đọc · bấm tin của việc đã xong · tổng số thao tác và số việc mỗi vai trong tuần · việc nào lặp, việc nào máy làm được thay người.
- Vai: mọi vai.

## Ca khó chung (đi kèm mọi nhóm)
Như TH-Z: hai người cùng mở một việc · người khác làm trước · nhóm nhiều HV · người chỉ xem · ngoài quyền · màn trống · lỗi lưu · việc xong / đóng / dừng vẫn đủ nội dung, sửa và Hoàn tác được.
