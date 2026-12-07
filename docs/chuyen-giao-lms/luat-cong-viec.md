# Luật Công việc · Case · lộ trình: chuyển từ PISA Tracking sang LMS

Nguồn: yêu cầu chủ SP gửi 07/12/2026 (soạn 06/12), nguyên văn ở `docs/superpowers/specs/2026-12-07-yeu-cau-cong-viec/00-nguyen-van.md`.
Chủ SP 07/12: "tạm thời chỉ sửa lỗi và làm những gì bạn cho là cần thiết để app chạy tốt và tính năng + workflow hợp lý trước đã, còn lại thì lưu lại để làm luật, vì chúng ta sắp chuyển giao sang LMS".

Cột **Tracking** cho biết luật đó làm ở đâu:
- **Sửa ngay**: PISA Tracking sửa trong đợt 07/12, mã gói T1–T4 ở cuối tệp.
- **LMS**: Tracking không làm nữa. LMS làm theo luật này.
- **Có rồi**: Tracking đã có. LMS giữ nguyên hành vi.

Chữ **đề xuất** là PTA đề xuất, chủ SP chưa duyệt. Không có chữ đó là lời chủ SP.
Luật cũ của Tracking mà LMS cần giữ: bảng `plan.md` mục 1.6 (N1–N148). Mục H cuối tệp liệt kê những luật liên quan trực tiếp.

## A. Quy tắc chung cho mọi tuyến việc

| Mã | Luật | Tracking |
|---|---|---|
| L01 | **Người giao.** Mọi tuyến, kể cả tuyến máy tự sinh, đều ghi một người giao: người khởi đầu tuyến theo nguồn phát sinh thật. Chủ SP lấy ví dụ: xử lý SOS là GVCN, Bàn giao là Head, Case do Head giao. Bảng đề xuất cho các tuyến còn lại ở L01a. | LMS |
| L02 | **Quyền người giao.** Người giao được xoá việc, sửa hạn, đổi người phụ trách, đổi người theo dõi, ở việc chính và mọi việc con của tuyến, kể cả tuyến Case. Ai giao riêng một việc con thì có các quyền này với việc con đó. Quyền của Head / GĐCN / QT / Lead (N141, N142, N133) giữ nguyên. | LMS |
| L03 | **Hạn việc chính.** Lúc tạo tuyến: hạn việc chính = hạn việc con muộn nhất. Sau đó sửa hạn việc con thì hạn việc chính KHÔNG đổi theo. | LMS |
| L04 | **Người theo dõi mặc định.** Phần lớn việc: Head CN + GĐCN. Vai khác tuỳ loại việc, đề xuất ở L01a. | LMS |
| L05 | **Một kiểu thao tác dùng chung.** Xoá, sửa, hạn, người phụ trách, người theo dõi, Khẩn cấp, lịch sử: cùng vị trí, cùng cách dùng ở mọi loại việc và mọi nơi hiện việc. Form riêng chỉ cho bước cần cách làm riêng (vd Head duyệt). | LMS (Tracking chỉ sửa chỗ hỏng, xem T2) |
| L06 | **Việc con nào cũng mở được.** Bấm việc con thường thì mở panel và form của chính việc con đó. Chỉ bước quá đặc thù (Head duyệt) mới được dùng form riêng. | Sửa ngay (T4) |
| L07 | **Đường lui.** Mọi thứ người dùng tạo ra đều xoá / sửa / rút lại / hoàn tác được, theo đúng quyền và nghiệp vụ, kể cả các bước trả lại trong tuyến. Không chặn cứng (memory "Không khoá cứng"). | LMS (Tracking giữ luật cũ) |
| L08 | **Không vỡ bố cục ở nửa màn.** Không panel nào có thanh cuộn ngang hoặc nút bị cắt, khi panel mở cạnh danh sách, ở 1440 / 1280 / 375 (ảnh 10). | Sửa ngay (T4) |

### L01a. Người giao + người theo dõi theo tuyến (đề xuất, chủ SP chốt)
| Tuyến | Người giao (khởi đầu) | Theo dõi mặc định |
|---|---|---|
| Phối hợp SOS | GVCN (chủ SP) | Head CN, GĐCN |
| Case + PA | Head (chủ SP) | Head CN, GĐCN, GVCN |
| Bàn giao (chuyển lớp, đổi GV) | Head (chủ SP), hoặc người bấm chuyển lớp / đổi GV khi tích "Cần bàn giao" (L30, L31) | Head CN, GĐCN |
| Vi phạm / ý thức | GV ghi vi phạm đầu tiên | Head CN, GĐCN, GVCN |
| HV mới / lộ trình mới (L32) | Người thêm HV | Head CN, GĐCN |
| Chốt lộ trình lớp thường | GVCN | Head CN, GĐCN |
| Chấm bài / Nhập điểm MT | BPXL (người xếp lịch thi) | Không có. Việc lặp nhiều, đã có số ở Phân tích. Thêm người theo dõi chỉ gây ồn chuông. |
| Việc giao tay | Người bấm Giao việc | Người giao tự chọn |

## B. Danh sách và panel Công việc

| Mã | Luật | Tracking |
|---|---|---|
| L10 | Danh sách trái gọn, chi tiết để ở panel. Mỗi dòng tách rõ ba trường: tên việc, trạng thái, hạn. | LMS |
| L11 | Dòng con (mở từ dòng gộp, ảnh 1) có nền màu khác và thụt sang phải thêm một nấc so với dòng chính. | Sửa ngay (T3) |
| L12 | Chữ hạn vàng / đỏ ở giao diện sáng phải đủ tương phản với nền (≥ 4,5:1). | Sửa ngay (T1) |
| L13 | Khi đang xem việc con, ô mô tả việc chính phải nổi bật hơn (nền + viền riêng), không chìm vào thân panel. | LMS |
| L14 | Dòng tuyến trong panel chỉ hiện thông tin mới và quan trọng cho bước đó, vd quyết định "đề xuất WL3" (ảnh 3). Bỏ tên tuyến lặp và câu điều kiện ("Phối hợp SOS · MT2", "xong khi có Kết quả meeting" ở ảnh 2). | Sửa ngay (T3) |
| L15 | Không có nút ⓘ trong panel. Trợ giúp dùng nút **?** trên đầu trang. Chỉ đặt **?** trong panel khi panel che nút đầu trang hoặc mở kiểu popup. SỬA luật cũ "ⓘ = giải thích" (CLAUDE.md, memory "Bỏ chú thích"). | LMS (Tracking không thêm ⓘ mới) |
| L16 | Việc con đang mở có nút **Quay lại việc chính** ở đầu panel. Nút này là nút bấm, không phải dòng chữ, và luôn dẫn về đúng việc chính của việc đang mở. Chọn việc khác ở danh sách thì nút đổi theo; mở việc độc lập thì không có nút (ảnh 9). | Sửa ngay (T3) |
| L17 | Tiêu đề panel SOS: badge cấp SOS (đúng nhãn) rồi **MT# – Tên HV**. Dòng bên danh sách vẫn gọn. | LMS |
| L18 | Chữ dưới việc con trình bày thành các trường ngắn, theo mẫu "GV ghi # vi phạm": dòng tóm tắt; bấm mở rộng thì thấy chi tiết và thao tác. | LMS |
| L19 | Bộ lọc và phần đầu trang Công việc gọn, dễ đọc, dễ lọc khi danh sách full màn và khi chỉ còn nửa màn. | LMS |
| L19a | Danh sách có thứ tự trường cố định ở mọi dòng, phân loại rõ (ảnh 8). Áp cho mọi danh sách chữ trên web. | LMS |

## C. Hoàn thành, tìm lại, lưu trữ

| Mã | Luật | Tracking |
|---|---|---|
| L20 | **Hoàn thành tại chỗ.** Lưu làm việc hoàn thành thì panel giữ mở, người dùng đọc được kết quả. Dòng việc giữ nguyên chữ, đổi nền xanh lá nhạt, có ✓ / "Đã hoàn thành", rồi xuống cuối đúng nhóm của nó (vd cuối nhóm Chuyển lớp). Dù đang lọc "Chưa hoàn thành", dòng vừa xong vẫn hiện ở cuối nhóm tới khi người dùng đổi bộ lọc. | Sửa ngay (T3) |
| L21 | Danh sách phủ đủ mọi loại việc trong phạm vi người xem. Giữ các bộ lọc cũ, thêm lọc trạng thái **Chưa hoàn thành** (mặc định) · **Đã hoàn thành** · **Tất cả**. | LMS. Tracking giữ v34 (N142): nhóm Đã hoàn thành gập ở cuối mỗi nhóm. |
| L22 | Việc đã hoàn thành **hơn 1 tuần** vào một cụm riêng ở cuối trang. Trong cụm vẫn chia theo loại việc và xếp dễ tìm. | LMS |
| L23 | **Lưu trữ việc cũ.** Đề xuất: việc xong **hơn 30 ngày** chuyển sang Lưu trữ › Công việc. Lý do: chủ SP đã duyệt mốc này cho Tracking 07/12 (v34, N142), đã đo nhẹ (~20 câu một lần mở), và trang Công việc không phải tải lịch sử dài. Chủ SP gợi ý 2–3 tháng; nếu muốn dài hơn thì đổi một hằng số. Mọi vai có việc đều vào được; ai cũng chỉ thấy việc trong phạm vi mình (N141). Việc mình theo dõi xem lại được ở "Đang theo dõi". | Có rồi (30 ngày, v34 PR-B/C) |
| L24 | **Lưu trữ gộp nhiều hơn trang gốc** (đề xuất cách gộp): điểm MT gộp theo đợt MT (bỏ tầng hạn / tên) · vi phạm theo HV, xếp vi phạm gần nhất trước · SOS theo HV rồi MT# · Case / PA theo HV rồi kỹ năng · Bàn giao, chuyển lớp theo lớp rồi ngày · Chốt lộ trình theo lớp · việc giao tay theo tháng. | LMS |

## D. Khi nào sinh tuyến việc

| Mã | Luật | Tracking |
|---|---|---|
| L30 | **Chuyển HV sang lớp khác.** Chỉ sinh tuyến khi tích **Cần bàn giao**. Việc chính "Chuyển lớp": mô tả tóm tắt thông tin chuyển và ngày bắt đầu ở lớp mới. Ba việc con: GV bàn giao · BPXL cập nhật thông tin để xếp lịch · TVV báo HV về việc chuyển lớp. Bảo lưu / tạm dừng không bàn giao (N128). | LMS |
| L31 | **Đổi GV của lớp.** Chỉ sinh tuyến khi tích **Cần bàn giao**. Giống L30 nhưng chỉ hai việc con: GV bàn giao · BPXL cập nhật để xếp lịch. Không có việc TVV, vì không đụng tới HV. | LMS |
| L32 | **Thêm HV mới / HV bắt đầu lộ trình mới.** Người thêm HV chọn có tạo tuyến hay không. Mô tả việc chính là thông tin cơ bản của HV, trình bày rõ và đẹp. Hai việc con: GVCN nhận thông tin · BPXL nhận thông tin. | LMS |
| L33 | **Hạn của L30, L31.** Mọi việc hạn cuối tuần, nhưng người nhận có ít nhất 3 ngày. Công thức đề xuất: hạn = muộn hơn trong hai ngày (Chủ nhật tuần tạo, ngày tạo + 3). Ví dụ: tạo T5 → hạn CN · tạo T6 → hạn T2 · tạo T7 → hạn T3. "Cuối tuần" = Chủ nhật là PTA hiểu; chủ SP muốn T7 thì đổi một chỗ. | LMS |
| L34 | **Thao tác khác có nên sinh việc?** Chủ SP bảo hỏi lại. Đề xuất (chờ chủ SP trả lời): ① HV quay lại sau bảo lưu: tuyến như L32, có ô chọn · ② HV tạm dừng / bảo lưu: chỉ thông báo GVCN + BPXL để bỏ lịch, không việc · ③ mở lớp mới: tuỳ chọn tuyến "GV nhận lớp + BPXL xếp lịch MT". | Hỏi chủ SP |

## E. HV, lộ trình, MT, SOS, thông báo

| Mã | Luật | Tracking |
|---|---|---|
| L40 | **Lộ trình mới = làm lại từ đầu.** HV thi xong và bắt đầu lộ trình mới thì mọi trạng thái được đặt lại: Case, ý thức (WL / RP), việc theo dõi của lộ trình cũ không còn ở lộ trình mới. Muốn xem lại thì vào **Lộ trình học sinh**. | LMS. Tracking chỉ kiểm việc cũ còn sinh / quá hạn ở lộ trình mới (T4); lỗi thì báo PTA. |
| L41 | Danh sách HV trong hồ sơ lớp xếp theo tên kiểu Việt, từ phải sang trái: tên gọi, rồi tên đệm, rồi họ. Đây là N123 (02/12). | Sửa ngay (T1), hồ sơ lớp chưa áp |
| L42 | **Bỏ thông tin phụ huynh.** Tạm ẩn tên PH và SĐT PH ở mọi màn. Không bước nào bắt nhập nữa. Dữ liệu đã có giữ trong CSDL, không xoá. | Sửa ngay (T1) |
| L43 | **Đổi lịch MT của HV** → báo Head + BPXL. Chỉ thông báo, không tạo việc. | LMS |
| L44 | **Thông báo đẩy (push).** Ngoài số việc trên badge, gửi thông báo cho: việc mình theo dõi có thay đổi · HV mới vào · HV chuyển lớp · các sự kiện tương tự. | LMS |
| L45 | Danh sách chi nhánh khi chấm Speaking chéo phải có đủ mọi chi nhánh khác. Lỗi ở Tracking: ô chọn chỉ lấy chi nhánh đang có bài chờ chấm, nên Uông Bí không có bài thì không hiện (ảnh 4). | Sửa ngay (T1) |
| L46 | **SOS chỉ sinh khi chốt hết điểm.** Điểm còn chờ chấm khác với điểm đã quyết không chấm / huỷ có lý do. Còn điểm chờ chấm thì chưa sinh việc SOS. Đây là N134, đã merge #2618 #2629 03/12 nhưng CHƯA deploy. | Có rồi, kiểm lại trên demo (T1) |

## F. Case và phương án

| Mã | Luật | Tracking |
|---|---|---|
| L50 | **Đúng thứ tự.** Case thiếu mô tả hoặc thiếu nhóm nguyên nhân → chặn xác nhận PA và chặn ghi kết quả. Ghi kết quả chỉ mở khi Case đủ điều kiện và PA đã xác nhận. Case chưa xác nhận thì PA không được hiện là "đã chốt" (ảnh 5). | Sửa ngay (T2) |
| L51 | Chọn được **nhiều** nhóm nguyên nhân. | Sửa ngay (T2) |
| L52 | Phân biệt rõ đang xác nhận / cập nhật / sửa nội dung PA hay đang ghi kết quả thực hiện. Nếu chung một khu thì lúc ghi kết quả vẫn xem lại được mô tả PA ngay trong khu đó. Cách khác: xếp các phần nối tiếp nhau thành một dải. | LMS |
| L53 | **Một khung Case ở mọi nơi.** Công việc, hồ sơ HV, hồ sơ lớp: cùng thao tác phụ trách · hạn · theo dõi · Khẩn cấp · lịch sử, theo quyền. **Lịch sử ở CUỐI** panel (ảnh 6, 7). | Sửa ngay (T2): đủ thao tác + Nhật ký về cuối |
| L54 | Bỏ khối "Phương án" nằm trên nút Xác nhận Case nếu nó chỉ lặp PA ngay bên dưới (ảnh 5). | Sửa ngay (T2) |
| L55 | Dòng Case do người dùng tự tạo chỉ ghi nhãn "Case tự tạo". Thứ tự trường giống nhau ở mọi dòng (ảnh 8). | LMS |

## G. Tuyến vi phạm / ý thức

| Mã | Luật | Tracking |
|---|---|---|
| L60 | Thử đủ luồng: ghi vi phạm → ghi xử lý → trả lại → duyệt → TVV. Mọi đầu việc mở được, sau mỗi thao tác việc đến đúng người. Bước xử lý cần quản lý duyệt thì duyệt xong chuyển ngay sang TVV. | Sửa ngay (T4: bấm thử, sửa chỗ hỏng) |
| L61 | Việc chính lẫn việc con đều cho xem HV có những vi phạm nào, nội dung ra sao. Thông tin này đặt cạnh mô tả việc chính, giống SOS. Người có quyền thấy và bấm được **Trả lại** ngay ở đó, không phải mở việc con mới thấy. | LMS (Tracking: T4 chỉ bảo đảm xem được) |
| L62 | Chữ dưới việc con vi phạm theo L18 (mẫu "GV ghi # vi phạm"). | LMS |

## H. Luật Tracking LMS cần giữ (tra `plan.md` 1.6)
N83 / N140 (trách nhiệm theo người giữ lúc hạn; Case cũ ở GV cũ tới hết kỳ cuối) · N100 + N142 (sửa / mở lại việc đã xong) · N123 (xếp tên kiểu Việt) · N125 (thu hồi vi phạm không cần duyệt) · N127 (Khẩn cấp mọi việc) · N128 (bảo lưu không bàn giao) · N131 (mọi PA một khung) · N134 (SOS chỉ chốt khi đủ điểm) · N135 (thứ tự Khẩn → hạn → lớp) · N136 (ô nhập khác chữ chỉ đọc) · N137 (việc đơn = hỏi → trả lời) · N138 (không giới hạn chữ) · N139 (SOS một HV một dòng) · N141 (xem việc người khác) · N147 (đổi hạn lưu ngay, không nút Huỷ sửa) · N148 (chuông vàng + đỏ).

## Gói sửa ngay ở Tracking (07/12)
| Gói | Session | Nội dung |
|---|---|---|
| T1 | ① `cham-han` | L45 Uông Bí · L41 xếp tên hồ sơ lớp · L42 ẩn PH · L12 tương phản hạn · L46 kiểm N134 trên demo |
| T2 | ④ `trach-nhiem-case` (sau PR vá) | L50 · L51 · L53 · L54 |
| T3 | ⑥ `code-v34` PR-D (sau PR-C) | L20 · L16 · L11 · L14 |
| T4 | session mới `bam-thu-tuyen` | Bấm thử mọi loại việc + việc con theo vai, sửa lỗi mở việc (ý 15) · L06 · L08 · L60 · kiểm L40 |
