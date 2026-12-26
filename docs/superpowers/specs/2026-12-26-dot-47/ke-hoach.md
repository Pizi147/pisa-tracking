# Đợt 47 · Bỏ hai việc kiểu "nhắc", tin cũ chỉ để đọc, Admin sửa nốt phần lớp

Luật: `plan.md` N499, N500. Không thuộc khung v75, làm được ngay. Opus 5.6 · high (phương án B: Sonnet 5.6 · xhigh).

| Phiếu | Việc | Nhánh | Chờ | Migrate |
|---|---|---|---|---|
| 47a | Bỏ hai việc; tin cũ chỉ để đọc | `claude/dot-47a-bo-viec-nhac` | không | không (xem 47a mục 4) |
| 47b | Admin sửa Target, môn, tuần bắt đầu, kỳ cuối khoá, ghi chú; kết thúc, mở lại lớp | `claude/dot-47b-admin-lop` | 39e (PR 3556) vào main | không |

## 47a · Bỏ hai việc kiểu "nhắc"

**Xong là:** không ai còn thấy "Nhập điểm MT cũ" và "Báo cáo PH quá hạn" ở Công việc, Đang theo dõi, khung Nhắc việc, chuông, Tổng quan, mail tuần, số đếm, bộ lọc.

1. **"Nhập điểm MT cũ"** (khoá `lich-su:{lớp}`, loại `mt_cu`): bỏ chỗ sinh ở `worklist/mywork.ts` (`docMtCu`), `students/viecHocVien.ts`, cùng tên việc, bộ lọc, lời hướng dẫn chỉ còn phục vụ nó.
   **GIỮ:** ô điểm còn trống của MT cũ ở trang Test, dòng "MT cũ" và bộ lọc "Chỉ ô còn trống · MT cũ" ở đó, quyền nhập điểm MT cũ của GVCN và Head. `mtLichSuChuaNhap` còn dùng cho lưới (`diemTheoLuot.ts`, `canCham.ts`) thì để nguyên. Nhóm `missing_data` còn việc khác (Xếp lịch MT): không bỏ cả nhóm.
2. **"Báo cáo PH quá hạn"** (khoá `bc-ph-qh:{lớp}:{đợt}`, loại `bc_ph_qh`, nhóm `bc_ph_qua_han`): bỏ chỗ sinh ở `mywork.ts` (`docBcPhQuaHan`, `viecBcPhQuaHanQl`) và những chỗ chỉ phục vụ nó.
   **GIỮ:** việc Viết Báo cáo PH của GV tới khi xong (N40, N71), dòng theo dõi đợt của Admin (`bc_ph_dot`, N234), cột Báo cáo PH ở Phân tích › Giáo viên (N231). Kiểm bằng phép kiểm: đợt quá hạn 8 ngày, GV còn thiếu thì việc của GV vẫn còn ở Công việc; 40 ngày thì rời Công việc theo N81, Phân tích vẫn đếm (chốt 26/12).
3. **Người đang được giao tay một trong hai việc** (ghi đè N154): họ mất việc trong danh sách. Đếm trên bản chép có bao nhiêu người như vậy, ghi vào PR. Quyền xem lớp có được nhờ việc đó thì hết theo; người đó vốn có quyền theo vai thì không đổi.
4. **Dữ liệu cũ để nguyên:** không xoá dòng ghi đè, lịch sử, theo dõi; nhật ký cũ vẫn đọc được tên việc. Đường dẫn cũ `?viec=lich-su:…`, `?viec=bc-ph-qh:…` trong chuông: tin còn đọc được, bấm không ra lỗi (xem mục 5).
5. **Tin cũ chỉ để đọc:** tin hiện như thường nhưng không bấm được khi
   - "Bạn thôi {lớp}" (`kind thoi_day`) mà người nhận không còn xem được lớp (quá 30 ngày);
   - tin giao bài chấm (`kind giao_viec`, khoá việc chấm) của lớp đã kết thúc;
   - tin của hai việc vừa bỏ.
   Xét lúc đọc chuông, một câu cho cả trang, không N+1. Không sửa dòng tin trong DB: lớp mở lại thì tin bấm được như cũ.
6. **Hướng dẫn trong web** (`shared/huongDan`), bản Anh: bỏ câu nói về hai việc này.

**Phép kiểm (đỏ trước):** hai việc không còn ở mọi vai (GV, GVCN, Head, Admin, QT; Của tôi, Tất cả, lọc theo lớp) · việc GV viết Báo cáo PH còn nguyên · ô trống MT cũ ở trang Test còn nguyên, nhập điểm lưu được · số ở đầu trang, chuông, Nhắc việc khớp danh sách · ba loại tin ở mục 5 có và không bấm được đúng ca, tin khác không đổi.
**Tốc độ:** ghi số câu, số dòng của `/my-work`, chuông, Tổng quan trước và sau; phải bằng hoặc ít hơn.

## 47b · Admin sửa nốt phần lớp (N499 ①)

**Xong là:** Admin, chỉ trong chi nhánh mình, sửa được Target, kỳ cuối khoá, môn học, tuần bắt đầu, ghi chú; kết thúc và mở lại lớp. Xoá lớp, xoá HV vẫn chặn (N143).

- Bảng chỗ chặn: `../2026-12-26-gop-y-v75/admin-lop-hv.md`. Cách làm và chỗ phải sửa theo: `../2026-12-26-sau-v75/ban-giao-39e.md`, mục "Chưa làm, để PR kế" và [XM].
- Cùng cách 39e: "quyền cũ HOẶC `laAdminCua`" ở hàm quyền chung, cờ nút và máy chủ hỏi cùng một hàm; không cấp thêm khoá cho vai `office_admin`.
- Mở lại lớp được thì nút "+ Học viên" ở lớp đã kết thúc cũng hiện với Admin.
- Phép kiểm: Admin chi nhánh khác, BPXL, vai kép vẫn 403 và không ghi gì; xoá lớp, xoá HV vẫn 403; kết thúc rồi Hoàn tác, mở lại đều đủ; các vai khác không đổi. PTA chạy `/security-review`.

## Để sau (từ lượt rà 47b, 26/12)
1. Admin dán "6.5 KCK" lúc thêm HV thì HV mới có dấu KCK, dù Admin không được đặt KCK (`intake.ts:345-358, 729`; có từ 39e). Chặn cùng luật `duocDoiKck`.
2. Đổi Target xong chỉ báo "Đã lưu", không có Hoàn tác, với mọi vai (trái K5); hướng dẫn của Head lại ghi "có Hoàn tác".
3. Hoàn tác phân công GV, đổi mốc hoặc huỷ lịch đổi GV ở lớp đã kết thúc: không hỏi "Mở lại lớp" (`phanCongGv.ts:653, 670, 709`), như Head.
4. Thêm phép kiểm: HV ghi danh ở hai chi nhánh; Admin kết thúc lớp có HV hẹn chuyển từ chi nhánh khác tới.
5. Chốt Cuối khoá vẫn của Head (chủ SP 26/12: không hề nói "kỳ cuối khoá", chữ đó do PTA viết). Chưa có ô sửa ghi chú lớp, ghi chú lộ trình cho vai nào; chỉ làm khi chủ SP cần.
6. Từ 47a (đã vào main, #3569; bản chép thật: 0 người đang được giao tay hai việc): gỡ hàm `ptMtCu` trong `permissions.ts` (mã chết).
7. Cẩm nang `docs/cam-nang` cuốn GV và Head còn nói "Nhập điểm MT cũ", "Báo cáo PH quá hạn": sửa chữ và ảnh `mt-cu.png` khi in lại.
