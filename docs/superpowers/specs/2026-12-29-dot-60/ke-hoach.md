# Đợt 60 · Lỗi nhỏ gom lại (29/12)

Hai phiên chạy song song, mỗi phiên một nhánh, một PR. Không migrate, không đổi luật, không đổi quyền, không đổi bố cục.

**Luật chung.** Mỗi ý: tái hiện trên mã hiện tại trước (phép kiểm đỏ, hoặc đo trên app mẫu). Đã hết thì gạch, ghi "đã hết ở …", không sửa. Sửa xong mà cần đổi luật hoặc đổi ai được xem, ai nhận tin: dừng ý đó, ghi [XM]. Sửa ở gốc chung, không vá từng nơi gọi. Mỗi ý một commit.

## 60a · Máy chủ (`claude/dot-60a-loi-may-chu`)

1. **HV có hai lớp trong báo cáo tháng.** Ghi danh lớp cũ đã xong mà không ghi ngày hết thì HV hiện ở báo cáo tháng của cả hai lớp (bản chép: HV #300, #467). Phải chỉ hiện ở lớp HV học trong đợt đó, theo `emTrongDot`, `quangThucHoc` của Đợt 56 (`classes/baoCaoPh.ts`, `students/tamDung.ts`). Kèm: đếm trên bản chép có bao nhiêu ghi danh như vậy, đường nào tạo ra (nếu mã hiện tại còn tạo thì sửa cả chỗ đó, không sửa dữ liệu cũ).
2. **Tuyến ghi "Lần xử lý đã đóng" sai.** Trả lại một vi phạm từng nằm trong đề xuất Head đã từ chối: việc Sửa vi phạm vẫn mở mà Tuyến ghi đã đóng (`yThuc/tuyen.ts`, bước `tl` khi lần xử lý không còn).
3. **HV chưa có TVV** (N487 ⑥: phải gán TVV, Head không báo PH): hộp GVCN chọn bước SOS còn ghi tên Head ở bước TVV báo PH (`yThuc/chonBuocSos.ts`, `nguoiBuoc`). Phải ghi "Chưa có TVV". Soát luôn hồ sơ HV (`DongYtHv.tsx`) còn hiện "Ghi kết quả" cho Head không.
4. **"Xếp lịch MTn" ghi lớp của MT cũ** khi HV đổi lớp cùng chi nhánh: phải là lớp đang học.
5. **Đang theo dõi lệch với panel** (Đợt 33c): Xử lý vi phạm và "Đã thực hiện": panel ghi Head, GV bộ môn, GVCN theo dõi mà tab không có · người giữ một bước SOS vẫn còn tên ở panel · GV bộ môn lớp đến ở Chuyển lớp có ở panel, không ở tab · bỏ theo dõi cả tuyến mà panel vẫn ghi tên. Chỉ làm cho hai nơi nói cùng một danh sách. Ai được nhận tin thì giữ như nay.
6. **PA đang chờ Head duyệt Kết thúc** mà GV bấm "Xác nhận, chạy tiếp": thẻ còn nguyên, Head duyệt sau vẫn dừng PA. Phải tự rút thẻ khi GV xác nhận chạy tiếp, có dòng lịch sử, Hoàn tác được. (Có thể đã làm ở 42a-2: kiểm trước.)

Thử ý 1, 6 trên bản chép `D:\Github\pisa-mig\mig.sqlite` (chép ra scratchpad, bản gốc chỉ đọc).

**Không đụng:** `fasttrack/attempts.ts`, `keHoach/keHoachTest.ts`, `students/profile.ts` (Đợt 44) · đường mới `su-kien`, `StudentDetailPage.tsx` (43a-2) · tệp của 60b.

## 60b · Web (`claude/dot-60b-loi-web`)

1. **Mất chữ lý do bỏ bước SOS.** Đang gõ lý do ở Chọn bước hoặc Đổi bước mà bấm sang việc khác thì chữ mất, không hỏi (`KhoiChonBuoc.tsx`, `useNhapTich` gọi `useBaoDangSua` ở ngoài `KhungPanel`). Phải hỏi như các ô khác, và không hỏi khi chữ đã lưu.
2. **Dấu ✓ sai ở danh sách Công việc:** mở lại Case thì dòng bên trái còn ✓ tới khi tải lại · làm Case mở từ việc chính SOS thì dòng "Phối hợp SOS" bên trái hiện "✓ Xong" (`PanelViec.tsx`, `onChanged` gọi `onDaLam()` cả khi đang mở Case khác).
3. **Cột Bàn giao ở dải Sắp chuyển cắt chữ** khi nhiều người còn nợ (`DaiChuyenLop.tsx`): đủ tên, không tràn ở 1280.
4. **Link mở tab Tình hình học tập - SOS của lớp có `hv=`** chưa cuộn tới đúng HV.
5. **Lưới Tiến độ:** cột tên xê khoảng 10 px khi bắt đầu kéo ngang (cột ô tích rộng 54 px, mốc dính 44 px).
6. **Bản tiếng Anh:** đầu cột và nhãn "GVCN" ở hồ sơ giáo viên còn chữ Việt; soát các màn bằng app mở tiếng Anh, sửa chỗ còn sót.
7. **Dọn mã không ai gọi:** chế độ `tra-loi` của `HopTinhHinh`, `BuocTinhHinh`, `TheTinhHinh`; phần thừa trong `PhoiHopSosSection.tsx`; đường `POST /attempts/:id/phoi-hop-sos` (chỉ gỡ khi chắc web không gọi và không phép kiểm nào của luật còn cần).

Có giao diện: gọi skill `thiet-ke` trước. Ảnh trước, sau mỗi màn một cặp, 1440 tối và 1280.

**Không đụng:** `DiemKyNang.tsx`, `LuoiKeHoach.tsx` (Đợt 44) · `StudentDetailPage.tsx`, tab Hành trình (43a-2) · tệp máy chủ của 60a trừ ý 7.

## Để sau, chờ chủ SP
- Người theo dõi mặc định có nhận tin "Có kết quả" không (nay không). Đổi là đổi luật.
