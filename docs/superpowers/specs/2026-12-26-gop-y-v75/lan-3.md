# Góp ý khung v75, lượt 3 · đề bài sửa mockup (N495, 26/12 chiều)

Lời chủ SP: `plan.md` N495. Sửa đúng ý, tự kiểm, gửi luôn; không soi lại theo vai. `<S>` = `C:/Users/Admin/AppData/Local/Temp/claude/s/344720032761/scratchpad/v75`. Phần nào không nhắc ở đây thì chủ SP đã ưng: GIỮ NGUYÊN.

**Đã làm ở khung:** mọi panel việc rộng 720 px ở mọi màn (`khung.css`). Mỗi nhóm mở lại panel của mình ở 1280 và 1440, chỗ nào chật, chữ đè thì sửa trong 720 px, không đặt bề rộng riêng.

## A · Danh sách Học Viên (`c-1-*`)
1. Tên trang con (Tất cả, Đang SOS, Lịch thi…): chữ 15 px như tab của web; nổi bằng độ đậm, gạch chân, nền, không bằng cỡ chữ. Số cạnh tên nhỏ hơn, nhạt.
2. Bỏ hẳn dòng Chuyển đi / Chuyển đến khỏi Danh sách (kể cả màn "HV chuyển lớp"). Việc Bàn giao của người giữ vẫn hiện ở cột "Việc của bạn" của HV đó.
3. Lịch thi: HV đã qua ngày thi mà chưa có kết quả thì cột KQ là nút rõ "Nhập KQ" (viền màu chính, chữ đậm). Bấm mở MỘT panel 720 px có hai phần liền nhau: **Kết quả thi thật** (ngày thi, L R W S, Overall tự tính, bảng điểm đính kèm) và **Bước tiếp** (Thi lại · Lộ trình mới · Kết thúc; chọn Lộ trình mới thì hiện Target mới, lớp, tuần bắt đầu). Lưu một lần, có Hoàn tác; sinh việc thì gọi `CHUNG.viecVuaGiao`. Đọc luật và mã web (`students/hoSo/useThiThat.ts`, `students/PanelBuocTiep.tsx`) để đúng lựa chọn và người được ghi. Đủ KQ rồi thì ghi Overall + đạt / chưa đạt Target.

## B · Công việc, Duyệt (`a-*` trừ `a-2-cham.js`, `c-0-chung.*`, `c-2-*`, `c-4-*`, `c-12-*`)
1. Bỏ hạng mục **Chấm bài** ở cột trái; việc Chấm Test nằm trong **Học thuật**, số Học thuật cộng thêm. Áp cho mọi vai, mọi chỗ đọc cây hạng mục, màn 12. Chia theo hạng mục thì trong Học thuật, Chấm Test là một nhóm đứng đầu.
2. **Duyệt:** giữ kẻ bảng và chữ rõ, nhưng bố cục như bản trước (`<S>/gop1/b-moi/20-duyet-1440.png`): **Hiện tại | Đề nghị** hai ô cạnh nhau, rồi Lý do, Căn cứ, rồi **Duyệt thì | Từ chối thì** hai ô cạnh nhau, cuối là Không trả lời. Một khung kẻ liền, nhãn nhỏ nằm trên giá trị trong từng ô.

## C · Test (`c-3-*`, `a-2-cham.js`)
1. **Lưới chấm lớp thường:** bỏ thanh dưới lưới. Rời ô (hoặc Enter) là lưu, hiện "✓ Đã lưu · Hoàn tác" tại ô. Ô trống đang chọn: chỗ "/40" đổi thành nút nhỏ **Vắng**; ô có điểm đang chọn: chỗ đó là ⋯ (Huỷ điểm, Lịch sử). Nhập quá tổng số câu thì viền đỏ, chữ lỗi ngắn ngay dưới ô.
2. **Hàng lớp và HV:** nhẹ hơn bản vừa rồi. Bỏ nền xám dày và khung lõm nhiều lớp quanh bảng HV; hàng lớp nền rất nhạt, tên lớp đậm 16 px, vạch trái khi mở; bảng HV nền trắng, thụt nhẹ, chữ thường. Nhìn mắt thường vẫn thấy ngay đâu là hàng lớp để mở, đâu là HV. Xem cả sáng và tối.

## D2 · Hồ sơ Lớp (`b-3-*`)
1. **Công việc ở CỘT TRÁI (chủ SP chọn ②), bỏ màn ①.** Mở sẵn ở tab Học viên, có nút thu thành dải hẹp ghi "Công việc 47 · 4 quá hạn"; sang Phân tích lớp, Báo cáo thì tự thu, bấm mở lại được. Chữ nhỏ và thoáng: việc 14 px đậm vừa, HV 13 px, hạn 13 px; mỗi việc hai dòng gọn, không chữ xuống dòng lạ. Bỏ nút "Chấm Test 8 ›" riêng: Chấm Test là một việc trong danh sách.
2. Bộ lọc: "Hạng mục ▾", "Người phụ trách ▾"; công tắc **Chưa làm** gọn, thẳng hàng với đầu cột, không xô lệch ở 1280 và 1440, sáng và tối.
3. **Chuyển đến / Chuyển đi:** bỏ hai khối đang dài. Trên bảng Học viên chỉ còn MỘT dòng mảnh, gập sẵn: "Sắp chuyển · đến 2 · đi 3"; mở ra mỗi HV một dòng ngắn (HV · từ / sang lớp nào · tuần · còn chờ ai bàn giao · nút Bàn giao cho người giữ). Không có HV sắp chuyển thì không có dòng đó. **Tuần vào lớp đã bắt đầu thì HV rời dòng đó:** ở dòng HV có nhãn nhỏ "Mới vào" và nút chữ "Đọc bàn giao" (mở bàn giao đã ghi, chưa đủ thì ghi rõ còn chờ ai). HV sắp rời có nhãn nhỏ ở dòng mình.
4. **Tiến độ trên lớp, làm lại quanh từng HV:** ô tuần ▾; hàng thẻ kỹ năng như Báo cáo (kỹ năng, GV, số HV đã ghi / tổng), kỹ năng của mình mở sẵn, thẻ đầu "Mọi kỹ năng" là bảng HV × 5 kỹ năng để xem. Trong một kỹ năng: một dòng "Cả lớp" (học đến đâu); hàng bài của tuần (tên bài, thang /10 hoặc Band hoặc chỉ nhận xét, + Bài); rồi bảng **mỗi HV một dòng: Điểm · Nhận xét · Tuần trước (nhạt)**. Enter xuống HV kế, rời ô là lưu, "✓ Đã lưu · Hoàn tác". Ghi giống nhau cho nhiều HV là phần phụ: tích HV rồi "Ghi chung". Không bắt buộc, không báo thiếu (N9/12). Quyền ghi theo cột như nay; GV khác chỉ đọc.
5. **Phân tích lớp:** hàng kỹ năng là tầng riêng (nền, chữ đậm hơn, thanh dưới kỳ vọng), HV mở ra là tầng con thụt vào, chữ thường. Các cột thẳng hàng giữa hai tầng: Dưới kỳ vọng · Nhóm nguyên nhân · Phương án · Kết quả sau PA · So với MT trước. Không lặp một số ở hai cột (HV: "6.0 → 5.0" và −1.0 chỉ một chỗ). Màu có nghĩa: đỏ dưới kỳ vọng / giảm, xanh lá tăng, xám chờ MT. Tối đa ba màu nhấn. Xem kỹ ở giao diện tối (ảnh chủ SP chụp).
6. **SOS trong tab Tình hình học tập - SOS:** mở một HV ra thấy đợt đang xử lý, dưới là "Đợt trước · n" gập: mỗi đợt một dòng (MT, tuần, mức, kỹ năng, phương án, kết quả, về mức nào); bấm một đợt mở khung việc đợt đó, chỉ xem. HV đã hết SOS nhưng từng có đợt thì có mục riêng gập "Đã hết SOS · n".

## D1 · Hồ sơ HV, Vi phạm (`b-0`, `b-1`, `b-2`)
Mở lại mọi panel ở 720 px (form Ghi vi phạm trước rộng 800) và sửa chỗ chật. Hồ sơ HV mới vào lớp: cạnh tên lớp có "Mới vào" và "Đọc bàn giao" cùng dáng với Hồ sơ Lớp; hàm dùng chung `B.nhanMoiVao(ten, toi)` để D2 gọi. Khối SOS ở hồ sơ HV cũng có "Đợt trước · n" cùng dáng: hàm `B.dotSosTruoc(ten)`.

## Để ý khi code, không vẽ
Báo cáo tháng / tuần / đợt: đổi người phụ trách cho cả một kỹ năng hoặc từng HV, cả lớp thường và FT (đã có từ 32b, không được mất khi đổi bố cục).

## Câu hỏi gửi chủ SP cùng bản vẽ lượt 3 (gom dần)
1. PA do Head đã kết thúc: chỉ Head mở lại được? Khuyên có (nay GV, GVCN cũng mở được).
2. "Mới vào" ở dòng HV hiện bao lâu? Bản vẽ: 4 tuần.
3. Người theo dõi: việc máy sinh chưa giao có thêm dòng ở Đang theo dõi không (khuyên không); hộp chờ 5 giây trước khi giao có giữ không (khuyên giữ); nhập điểm mà máy sinh việc thì có bật khung không (khuyên không); người hiện nhờ việc chính có nhận chuông việc con không (khuyên không).
4. Khôi phục vi phạm máy đã rút: hạn xử lý tính lại từ ngày Khôi phục? Khuyên có (nay tính từ ngày ghi nên có thể báo quá hạn ngay).
5. Ở khung Nhập KQ, GVCN có được chọn luôn bước tiếp không? Nay chỉ Head, GĐCN và TVV của HV được chọn. Khuyên giữ: GVCN nhập KQ, lưu xong TVV nhận việc chọn bước tiếp.

## Ghi cho phiếu 40c (Lịch thi)
Web chưa có chỗ đính kèm bảng điểm. "Học tiếp" (N51), không phải "Thi lại". Thiếu kỹ năng vẫn lưu được KQ; chọn bước tiếp thì cần đủ bốn.
