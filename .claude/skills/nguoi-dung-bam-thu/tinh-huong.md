# Bộ tình huống người dùng (chủ SP 16/12)

Đây là danh sách tình huống để dựng, KHÔNG phải luật. Đúng hay sai thì đối chiếu `plan.md` bảng 1.6 sau khi bấm. Ở mỗi luồng, agent tự tìm ra "ai nhận ở bước sau" trên web rồi nhận xét điều đó có hợp lý không.

Mỗi luồng đi đủ 6 mốc (tạo → nhận tin → làm → sau khi làm → đổi ý → thời gian trôi), rồi tới các nhánh rẽ. Thấy luồng mới hay gặp thì PTA thêm vào đây bằng PR tài liệu.

## TH-A · Việc tay, việc khung, Họp GĐCN
- Luồng: Head giao việc cho GV (có hạn, có mô tả) → GV nhận → GV làm xong → Head biết đã xong.
- Nhánh: GV xin đề nghị hạn mới → Head duyệt / từ chối · Head sửa hạn tay khi đang có đề nghị · giao nhầm người rồi đổi · Head dừng việc rồi mở lại · việc tự giao cho chính mình · việc có việc con · GĐCN giao cho nhiều người.

## TH-B · Vi phạm, ý thức
- Luồng: GV ghi vi phạm cho HV → GVCN nhận → GVCN đề xuất xử lý → Head duyệt → GVCN thực hiện → TVV nhận việc trao đổi PH → TVV báo xong → Head xem lại cả chuỗi.
- Nhánh: Head từ chối · GVCN quá hạn chưa xem / chưa thực hiện · HV chuyển lớp giữa chừng · GV xoá vi phạm sau khi Head đã duyệt · nhiều vi phạm của một HV cùng lúc · đề nghị bỏ việc · lớp chưa có GVCN.

## TH-C · Case, PA, Kết quả
- Luồng: người được giao mô tả Case → bước Xác nhận → thêm PA → làm PA → ghi Kết quả PA.
- Nhánh: Head / GĐCN sửa Case · xin đổi PA · Mini Test của PA Bổ trợ · dán ảnh vào Case / PA / bình luận · lớp không có GV đúng kỹ năng · Case của HV đã Học tiếp · HV ≥ 2 PA cùng kỹ năng trong nhóm Kết quả PA (mỗi kỹ năng một nút, mỗi HV một dòng, không ô tick / Ghi nhanh lô, ghi từng PA rồi Sửa, gõ dở rồi đổi HV / đóng phải hỏi "Bỏ chữ?", ✓ dòng HV + "còn n / N HV" đúng; PR-45 · N266).

## TH-D · SOS, Meeting, Phối hợp, Hỏi tình hình
- Luồng: HV vào SOS → việc chính SOS → các việc con theo tuyến (Phối hợp, Meeting, trao đổi PH) → kết thúc SOS.
- Nhánh: TVV hỏi tình hình → GVCN trả lời · ghi Kết quả meeting · người theo dõi / người chỉ xem mở tuyến · bước tuyến quá hạn · HV ra khỏi SOS khi việc con còn mở.

## TH-E · Test, điểm, Speaking, Báo PH Progress
- Luồng: BPXL xếp lịch Test → GV nhập điểm, chấm Speaking → TVV nhận việc báo PH → TVV báo xong.
- Nhánh: HV vắng (ô "-") · đổi mốc / dời lịch · nhập điểm tuần · lượt chưa có điểm · Viết BC PH, Theo dõi BC đợt · nhập sai rồi sửa.

## TH-F · Thi thật, Bước tiếp, Học tiếp
- Luồng: nhập ngày thi dự kiến → nhập kết quả thi thật → chốt Bước tiếp (Học tiếp / Lộ trình mới / kết thúc).
- Nhánh: thi lần 2 · Học tiếp rồi đổi ý / Hoàn tác · Bước tiếp quá hạn lâu · kết quả nhập trễ.

## TH-G · HV đổi khi việc đang mở
- Luồng: HV đang có việc mở ở nhiều người → một sự kiện xảy ra → xem từng việc đi đâu, người cũ và người mới thấy gì, chuông báo ai.
- Sự kiện: chuyển lớp · lên lớp · tạm dừng rồi quay lại · Học tiếp · Lộ trình mới · lớp kết thúc · lưu trữ HV.

## TH-H · Đổi người
- Luồng: Head đổi GV / GVCN của lớp → việc còn mở đi đâu → GV mới nhận gì → GV cũ còn thấy gì.
- Nhánh: đổi rồi đổi lại trong ngày · bàn giao GVCN / GVBM · người nghỉ / mất vai thì việc về Head · GV chưa có lớp mà bị giao việc.

## TH-I · Duyệt và đề nghị
- Luồng: người làm gửi đề nghị (hạn mới, bỏ việc, sửa khai bậc, chuyển lớp…) → người duyệt nhận ở Chờ duyệt → duyệt / từ chối / trả lời → người gửi biết kết quả.
- Nhánh: rút đề nghị · sửa đề nghị khi chưa duyệt · Hoàn tác quyết định · Head nhiều chi nhánh · số Chờ duyệt ở chuông / Tổng quan / trang.

## TH-J · Trao đổi
- Luồng: người A bình luận trong việc, nhắc tên "@" người B → B nhận tin → B mở đúng chỗ, trả lời.
- Nhánh: sửa / xoá bình luận · bình luận chỉ có ảnh · người chỉ được bình luận (không xem việc) · nhắc tên người ngoài việc.

## TH-K · Số đếm và chuông
- Luồng: một việc mới, xong, quá hạn → số ở chuông, Nhắc việc, badge tab, Tổng quan của từng vai đổi đúng lúc và khớp nhau.
- Nhánh: tab 0 việc · đọc tin rồi tin còn đếm không · tin cũ · bấm tin của việc đã xong.

## TH-L · Lớp và HV (Admin, QL, QT)
- Luồng: thêm HV vào lớp → HV có lộ trình, việc đầu tiên tới đúng người.
- Nhánh: dán Excel thêm HV · trùng HV chi nhánh khác · lớp đã kết thúc · Tạm dừng nhóm rồi Hoàn tác · khôi phục từ Lưu trữ / Thùng rác.

## TH-Z · Tình huống khó chung (đi kèm mọi nhóm)
- Hai người cùng mở một việc; một người lưu trước.
- Người khác làm trước mình (Head làm thay, người giữ cũ đã xong).
- Việc nhiều HV cùng lúc (nhóm): làm một HV, làm cả nhóm, Hoàn tác một HV.
- Người chỉ xem: thấy đủ để hiểu chưa, có nút bấm được mà không nên có không.
- Ngoài quyền: mở đường link việc của chi nhánh khác.
- Màn trống: vai chưa có việc, tab 0, lớp chưa có HV.
- Lỗi lưu (`save_failure`): chữ đang gõ còn không, báo lỗi có rõ không.
- Việc đã xong / đã đóng / bị dừng: mở lại vẫn đủ nội dung, vẫn sửa và Hoàn tác được.
