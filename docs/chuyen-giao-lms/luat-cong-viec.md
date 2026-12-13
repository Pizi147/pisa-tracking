# Luật Task · Case · lộ trình: chuyển từ PISA Tracking sang LMS

Nguồn: yêu cầu chủ SP gửi 07/12/2026 (soạn 06/12), nguyên văn ở `docs/superpowers/specs/2026-12-07-yeu-cau-cong-viec/00-nguyen-van.md`.
Chủ SP 07/12: "tạm thời chỉ sửa lỗi và làm những gì bạn cho là cần thiết để app chạy tốt và tính năng + workflow hợp lý trước đã, còn lại thì lưu lại để làm luật, vì chúng ta sắp chuyển giao sang LMS".

**LMS** là repo `pisa-lms` (`D:\Github\pisa-lms`), nền tảng mới do anh Huy (PO) giữ chính.
Phong làm **Task** và phần **tư vấn viên (TVV)**. Các phần còn lại là của anh Huy.
Chủ phần xếp theo danh sách tệp ở `pisa-lms/CLAUDE.md` mục 1. Phong không push, không deploy, không áp migration: làm xong thì đóng gói theo `pisa-lms/CLAUDE.md` mục 3 rồi gửi PO.

Tệp chia ba phần theo người quyết:
1. **Phong làm ở LMS:** luật thuộc Task + TVV.
2. **Giáp ranh:** code nằm ở phần Task, nhưng luật nghiệp vụ là của anh Huy. Phong báo PO trước khi sửa.
3. **Gửi anh Huy quyết:** luật ở phần của PO, hoặc LMS chưa có khái niệm đó (Case, tuyến vi phạm).

Cột **LMS 07/12** là hiện trạng LMS: **Đã có** · **Một phần** · **Chưa có** · **Không có** (LMS chưa có khái niệm này).
Hiện trạng lấy từ đọc code ngày 07/12, chưa bấm thử. Đường dẫn tính từ `pisa-lms/src/`.

Cột **Tracking** cho biết PISA Tracking làm gì với luật đó:
- **Sửa ngay**: sửa trong đợt 07/12, mã gói T1–T4 ở cuối tệp.
- **LMS**: Tracking không làm nữa.
- **Có rồi**: Tracking đã có; LMS làm theo hành vi đó.

Chữ **đề xuất** là PTA đề xuất, chủ SP chưa duyệt. Không có chữ đó là lời chủ SP.
Luật cũ của Tracking mà LMS cần giữ nằm ở bảng `plan.md` mục 1.6 (N1–N148); mục H cuối tệp liệt kê các luật liên quan trực tiếp.

## Tên gọi ở LMS
Tệp này dùng tên của LMS. Tên của Tracking ghi kèm khi cần.

| Tracking | LMS | Ghi chú |
|---|---|---|
| Công việc | **Task** | route `/directives`; trong code là `viec` / `directive` |
| Việc chính / việc con | **Task cha / Subtask** | chỉ một tầng, tối đa 20 subtask |
| Tuyến việc | không có | gần nhất: task cha + subtask, hoặc **Lô** (`batch_id`) cho SOS |
| Người phụ trách | **Người thực hiện** | một người (`assigned_to`) |
| Người giao | **Người giao** (`created_by`) | Task đề xuất: **Người đề xuất** (`proposed_by`) |
| Hoàn thành | **Đã xử lý** | bắt buộc ghi "Kết quả xử lý" |
| Khẩn cấp | **Ưu tiên** | `priority` = high |
| Lưu trữ | không có | |
| Head CN | **Head cơ sở** | |
| GĐCN | không có vai này | |
| BPXL | **Vận hành tổ "Xếp lịch"** | |
| MT# | **Mock lần N** | |

Mô hình Task ở LMS (bảng `directives`):
- **Trạng thái:** Chờ duyệt · Mới · Đang xử lý · Đã xử lý · Đã huỷ · Từ chối.
- **Theo dõi và lịch sử:** người theo dõi ở `directive_followers` (tối đa 10). Lịch sử là bình luận hệ thống, hiện xen trong khối "Bình luận".
- **Task cha:** không tự đóng; khi đủ subtask chỉ hỏi "Đủ x/x — đóng task?". Huỷ cha thì huỷ luôn các con đang mở.
- **Xoá:** không có. Chỉ có Huỷ và Mở lại (người giao, Head, QT được mở lại). Danh sách mặc định "Đang mở", tối đa 200 dòng.
- **Thông báo:** chuông và Web Push. Job `viec-reminders` báo hạn hôm nay, sắp tới giờ hạn và quá hạn (+1 / +3 ngày), nhưng chỉ chạy khi bật `VIEC_REMINDERS_ENABLED`.

## 1. Phong làm ở LMS (Task + TVV)

| Mã | Luật | LMS 07/12 | Tracking |
|---|---|---|---|
| L01 | **Người giao.** Mọi tuyến, kể cả tuyến máy tự sinh, đều ghi một người giao: người khởi đầu tuyến theo nguồn phát sinh thật. Chủ SP lấy ví dụ: xử lý SOS là GVCN, Bàn giao là Head, Case do Head giao. Bảng đề xuất cho các tuyến còn lại ở L01a. | **Một phần.** Task nào cũng bắt buộc có người giao. Riêng SOS máy sinh thì người giao là Head, không phải GVCN: xem mục 2. `lib/mockSosWrite.ts:149` | LMS |
| L02 | **Quyền người giao.** Người giao được xoá việc, sửa hạn, đổi người phụ trách, đổi người theo dõi, ở việc chính và mọi việc con của tuyến, kể cả tuyến Case. Ai giao riêng một việc con thì có các quyền này với việc con đó. Quyền của Head / GĐCN / QT / Lead (N141, N142, N133) giữ nguyên. | **Một phần.** Người giao sửa được nội dung, hạn, Ưu tiên, người thực hiện, người theo dõi; Huỷ được. Không có xoá (LMS chọn Huỷ). Người giao task cha không có quyền trên subtask do người khác tạo, trừ Head / QT. `lib/viec.ts:273` · `lib/viecFollowers.functions.ts:43` | LMS |
| L03 | **Hạn việc chính.** Lúc tạo tuyến: hạn việc chính = hạn việc con muộn nhất. Sau đó sửa hạn việc con thì hạn việc chính KHÔNG đổi theo. | **Chưa có.** Hạn task cha độc lập; chỉ cảnh báo khi hạn subtask muộn hơn. `components/viec/ViecSubtasksCard.tsx:139` | LMS |
| L04 | **Người theo dõi mặc định.** Phần lớn việc: Head CN + GĐCN. Việc liên quan một HV: thêm GVBM của HV (chủ SP 07/12). Vai khác tuỳ loại việc, đề xuất ở L01a. | **Một phần.** Chỉ Bàn giao và thư Warning có người theo dõi mặc định (Head). Task giao tay để trống. LMS không có vai GĐCN: anh Huy quyết thay bằng ai (mục 3). `lib/handover.ts:242` | LMS |
| L04a | **Ai có việc trong tuyến thì theo dõi việc chính** (chủ SP 07/12: "những người có việc con hay cần làm gì đó thì cũng cần đc theo dõi công việc cha chứ?"). Người thực hiện mọi việc con, và người có bước phải làm trong tuyến (duyệt, trả lại, ghi kết quả), tự vào danh sách theo dõi việc chính, cộng thêm người theo dõi mặc định ở L01a. Hết việc con thì vẫn theo dõi tới khi việc chính xong. | **Chưa kiểm.** Task cha có `directive_followers` riêng; chưa thấy chỗ tự thêm người thực hiện subtask vào theo dõi task cha. | LMS |
| L05 | **Một kiểu thao tác dùng chung.** Xoá, sửa, hạn, người phụ trách, người theo dõi, Khẩn cấp, lịch sử: cùng vị trí, cùng cách dùng ở mọi loại việc và mọi nơi hiện việc. Form riêng chỉ cho bước cần cách làm riêng (vd Head duyệt). | **Một phần.** Mọi loại dùng chung panel `ViecDetail`. Thẻ Sửa chỉ có ở task / other / handover / report_delivery / meeting; loại đề xuất dùng "Sửa đề xuất". Lịch sử nằm lẫn trong "Bình luận". `lib/viec.ts:264` | LMS (Tracking chỉ sửa chỗ hỏng, xem T2) |
| L06 | **Việc con nào cũng mở được.** Bấm việc con thường thì mở panel và form của chính việc con đó. Chỉ bước quá đặc thù (Head duyệt) mới được dùng form riêng. | **Đã có.** Subtask là task đủ, bấm vào mở panel của chính nó. `components/viec/ViecSubtasksCard.tsx:76` | Sửa ngay (T4) |
| L06a | **Thấy bước = xem được việc** (chủ SP 07/12, N152): ai thấy bước của người khác trong tuyến thì mở được việc con đó ở dạng chỉ đọc. Không phải người thực hiện thì không làm được gì. | **Chưa kiểm.** | Sửa ngay (T4 PR mới) |
| L07 | **Đường lui.** Mọi thứ người dùng tạo ra đều xoá / sửa / rút lại / hoàn tác được, theo đúng quyền và nghiệp vụ, kể cả các bước trả lại trong tuyến. Không chặn cứng (memory "Không khoá cứng"). | **Một phần.** Có Huỷ, Mở lại, Rút đề xuất, bỏ theo dõi. Không xoá được task hay bình luận. `lib/weeklyReport.ts:171` | LMS (Tracking giữ luật cũ) |
| L08 | **Không vỡ bố cục ở nửa màn.** Không panel nào có thanh cuộn ngang hoặc nút bị cắt, khi panel mở cạnh danh sách, ở 1440 / 1280 / 375 (ảnh 10). | **Chưa rõ.** Từ 1280 px chia đôi 2fr / 3fr; hẹp hơn chỉ hiện trang chi tiết. Cần bấm thử. `routes/_staff.directives.tsx:19` | Sửa ngay (T4) |
| L10 | Danh sách trái gọn, chi tiết để ở panel. Mỗi dòng tách rõ ba trường: tên việc, trạng thái, hạn. | **Đã có.** Khung hẹp có 3 cột: Trạng thái · Nội dung · Deadline. `components/crm/DirectiveList.tsx:357` | LMS |
| L11 | Dòng con (mở từ dòng gộp, ảnh 1) có nền màu khác và thụt sang phải thêm một nấc so với dòng chính. | **Chưa có.** Danh sách phẳng, không có dòng gộp. `components/crm/DirectiveList.tsx:431` | Sửa ngay (T3) |
| L12 | Chữ hạn vàng / đỏ ở giao diện sáng phải đủ tương phản với nền (≥ 4,5:1). | **Một phần.** Chip hạn có test ≥ 4,5:1. Chip "Quá hạn" và "Ưu tiên" dùng màu riêng, chưa có trong test. Token màu chung là của PO. `lib/statusContrast.test.ts:2` · `components/crm/DirectiveList.tsx:66` | Sửa ngay (T1) |
| L13 | Khi đang xem việc con, ô mô tả việc chính phải nổi bật hơn (nền + viền riêng), không chìm vào thân panel. | **Chưa có.** Panel subtask chỉ hiện tên task cha, không hiện mô tả của cha. `lib/viecContext.ts:35` | LMS |
| L14 | Dòng tuyến trong panel chỉ hiện thông tin mới và quan trọng cho bước đó, vd quyết định "đề xuất WL3" (ảnh 3). Bỏ tên tuyến lặp và câu điều kiện ("Phối hợp SOS · MT2", "xong khi có Kết quả meeting" ở ảnh 2). | **Không có.** Panel không có dòng tuyến. Giữ ý khi LMS thêm: chỉ hiện điều mới. | Sửa ngay (T3) |
| L15 | Không có nút ⓘ trong panel. Trợ giúp dùng nút **?** trên đầu trang. Chỉ đặt **?** trong panel khi panel che nút đầu trang hoặc mở kiểu popup. SỬA luật cũ "ⓘ = giải thích" (CLAUDE.md, memory "Bỏ chú thích"). | **Một phần.** Panel không có ⓘ. Trang Task chưa có nút **?** đầu trang; trợ giúp chỉ ở menu tài khoản (nút chung là của PO). `components/shell/AccountMenu.tsx:122` | LMS (Tracking không thêm ⓘ mới) |
| L16 | Việc con đang mở có nút **Quay lại việc chính** ở đầu panel. Nút này là nút bấm, không phải dòng chữ, và luôn dẫn về đúng việc chính của việc đang mở. Chọn việc khác ở danh sách thì nút đổi theo; mở việc độc lập thì không có nút (ảnh 9). | **Một phần.** Có link chữ "Subtask của: ‹cha›" và dòng "Thuộc task", chưa phải nút. `components/viec/ViecDetail.tsx:484` | Sửa ngay (T3) |
| L18 | Chữ dưới việc con trình bày thành các trường ngắn, theo mẫu "GV ghi # vi phạm": dòng tóm tắt; bấm mở rộng thì thấy chi tiết và thao tác. | **Chưa có.** Dòng chỉ ghi "x/y subtask" hoặc "Subtask của: …". `components/crm/DirectiveList.tsx:51` | LMS |
| L19 | Bộ lọc và phần đầu trang Công việc gọn, dễ đọc, dễ lọc khi danh sách full màn và khi chỉ còn nửa màn. | **Một phần.** Lọc Hạn / Loại / Lớp / Người làm / Tổ chỉ có khi full màn; nửa màn chỉ còn chip trạng thái. `components/crm/DirectiveList.tsx:403` | LMS |
| L19a | Danh sách có thứ tự trường cố định ở mọi dòng, phân loại rõ (ảnh 8). Áp cho mọi danh sách chữ trên web. | **Một phần.** Thứ tự cột cố định (Trạng thái · Nội dung · Gắn với · Deadline · Người · Lô), nhưng chưa chia nhóm theo loại. `components/crm/DirectiveList.tsx:237` | LMS |
| L20 | **Hoàn thành tại chỗ.** Lưu làm việc hoàn thành thì panel giữ mở, người dùng đọc được kết quả. Dòng việc giữ nguyên chữ, đổi nền xanh lá nhạt, có ✓ / "Đã hoàn thành", rồi xuống cuối đúng nhóm của nó (vd cuối nhóm Chuyển lớp). Dù đang lọc "Chưa hoàn thành", dòng vừa xong vẫn hiện ở cuối nhóm tới khi người dùng đổi bộ lọc. | **Một phần.** Panel giữ mở, hiện "Kết quả xử lý" màu xanh. Dòng biến khỏi lọc "Đang mở"; chưa có nền xanh, chưa xuống cuối nhóm. `components/viec/ViecDetail.tsx:728` | Sửa ngay (T3) |
| L21 | Danh sách phủ đủ mọi loại việc trong phạm vi người xem. Giữ các bộ lọc cũ, thêm lọc trạng thái **Chưa hoàn thành** (mặc định) · **Đã hoàn thành** · **Tất cả**. | **Đã có.** Chip Đang mở (mặc định) · Đã xử lý · Tất cả, cộng chip phạm vi theo vai. `components/crm/DirectiveList.tsx:148` | LMS. Tracking giữ v34 (N142): nhóm Đã hoàn thành gập ở cuối mỗi nhóm. |
| L22 | Việc đã hoàn thành **hơn 1 tuần** vào một cụm riêng ở cuối trang. Trong cụm vẫn chia theo loại việc và xếp dễ tìm. | **Chưa có.** Chỉ có khối "Task bạn giao vừa xong" (7 ngày) ở trang Hôm nay. `lib/viec.ts:225` | LMS |
| L23 | **Lưu trữ việc cũ.** Đề xuất: việc xong **hơn 30 ngày** chuyển sang Lưu trữ › Công việc. Lý do: chủ SP đã duyệt mốc này cho Tracking 07/12 (v34, N142), đã đo nhẹ (~20 câu một lần mở), và trang Công việc không phải tải lịch sử dài. Chủ SP gợi ý 2–3 tháng; nếu muốn dài hơn thì đổi một hằng số. Mọi vai có việc đều vào được; ai cũng chỉ thấy việc trong phạm vi mình (N141). Việc mình theo dõi xem lại được ở "Đang theo dõi". | **Chưa có.** Không có Lưu trữ. Có sẵn chip "Tôi theo dõi". Lọc theo ngày xong thì không cần cột mới; nếu cần cột mới thì là migration, PO áp. `lib/viec.ts:18` | Có rồi (30 ngày, v34 PR-B/C) |
| L24 | **Lưu trữ gộp nhiều hơn trang gốc** (đề xuất cách gộp): điểm MT gộp theo đợt MT (bỏ tầng hạn / tên) · vi phạm theo HV, xếp vi phạm gần nhất trước · SOS theo HV rồi MT# · Case / PA theo HV rồi kỹ năng · Bàn giao, chuyển lớp theo lớp rồi ngày · Chốt lộ trình theo lớp · việc giao tay theo tháng. | **Chưa có.** | LMS |
| L44a | **Tin Task cho người theo dõi** (phần Task của L44): việc mình theo dõi có thay đổi thì nhận thông báo. | **Một phần.** Đã có push cho giao, sửa, xong, bình luận, thêm theo dõi, nhắc hạn. Người theo dõi chưa nhận tin khi đổi hạn hay đổi người thực hiện. `lib/pushTypes.ts:6` | LMS **Thay bởi N209 (Tracking, 13/12 #2886):** người theo dõi KHÔNG nhận tin đổi hạn / tiến độ / bình luận thường; nhận tin "biết" khi giao · xong · có kết quả · bỏ / dừng. |

### L01a. Người giao + người theo dõi theo tuyến (đề xuất, chủ SP chốt)
Chủ SP 07/12 khuya: "các công việc có liên quan đến HV thì vẫn cần thêm cả GVBM vào danh sách theo dõi nữa nhé" → mọi tuyến về một HV có thêm **GVBM của HV đó** trong người theo dõi mặc định.
LMS không có GĐCN: cột "Theo dõi mặc định" ở LMS bỏ GĐCN, trừ khi anh Huy thêm vai này. Ngoài cột này, người có việc con / bước phải làm trong tuyến luôn theo dõi việc chính (L04a).

| Tuyến | Người giao (khởi đầu) | Theo dõi mặc định | LMS 07/12 · chủ phần |
|---|---|---|---|
| Phối hợp SOS | GVCN (chủ SP) | Head CN, GĐCN, GVBM | Một phần: người giao là Head (luật C10 của LMS), không có người theo dõi · Giáp ranh |
| Case + PA | Head (chủ SP) | Head CN, GĐCN, GVCN, GVBM | Không có Case · PO |
| Bàn giao (chuyển lớp, đổi GV) | Head (chủ SP), hoặc người bấm chuyển lớp / đổi GV khi tích "Cần bàn giao" (L30, L31) | Head CN, GĐCN; chuyển lớp một HV thêm GVBM | Một phần: người giao là người bấm; Head cơ sở theo dõi (thêm TVV nếu khác người bấm) · PO |
| Vi phạm / ý thức | GV ghi vi phạm đầu tiên | Head CN, GĐCN, GVCN, GVBM | Không có tuyến vi phạm; gần nhất là thư Nhắc nhở / Report / Warning, Head theo dõi · PO |
| HV mới / lộ trình mới (L32) | Người thêm HV | Head CN, GĐCN, GVBM | Một phần: HV mới xếp lớp thì có task bàn giao (TVV giao, Head theo dõi); lộ trình mới không sinh gì · PO |
| Chốt lộ trình lớp thường | GVCN | Head CN, GĐCN | Chưa có · PO |
| Chấm bài / Nhập điểm MT | BPXL (người xếp lịch thi) | Không có. Việc lặp nhiều, đã có số ở Phân tích. Thêm người theo dõi chỉ gây ồn chuông. | Chỉ nhắc bằng thông báo, không thành task (`lib/mockReminders.ts`) · Giáp ranh |
| Việc giao tay | Người bấm Giao việc | Người giao tự chọn | **Đã có** (`lib/viec.functions.ts:331`) · Phong |

## 2. Giáp ranh: Phong làm phần Task, anh Huy chốt luật
Code nằm ở `lib/mock*` hoặc dùng chung với phần của PO. Phong báo PO trước khi sửa (`pisa-lms/CLAUDE.md` mục 1).

| Mã | Luật | LMS 07/12 | Tracking |
|---|---|---|---|
| L01 SOS | Người giao tuyến xử lý SOS là **GVCN** (chủ SP, L01). | **Khác.** LMS ghi người giao là Head theo luật C10 của LMS; anh Huy chọn một trong hai. `lib/mockSosTasks.ts:5` | LMS |
| L17 | Tiêu đề panel SOS: badge cấp SOS (đúng nhãn) rồi **MT# – Tên HV**. Dòng bên danh sách vẫn gọn. | **Chưa có.** Tiêu đề panel là nội dung task; cấp SOS chỉ nằm trong chữ ("SOS n · Mock lần N"). `components/viec/ViecDetail.tsx:512` · `lib/mockSosTasks.ts:250` | LMS |
| L46 | **SOS chỉ sinh khi chốt hết điểm.** Điểm còn chờ chấm khác với điểm đã quyết không chấm / huỷ có lý do. Còn điểm chờ chấm thì chưa sinh việc SOS. Đây là N134, đã merge #2618 #2629 03/12 nhưng CHƯA deploy. | **Một phần.** Chỉ mở SOS khi đủ 4 kỹ năng có điểm. Chưa phân biệt ô đã quyết không chấm / huỷ có lý do, nên ô đó chặn SOS mãi. `lib/mockSosLoad.ts:379` · `lib/mockSos.ts:96` | Có rồi, kiểm lại trên demo (T1) |
| L42 | **Bỏ thông tin phụ huynh.** Tạm ẩn tên PH và SĐT PH ở mọi màn. Không bước nào bắt nhập nữa. Dữ liệu đã có giữ trong CSDL, không xoá. | **Chưa có.** SĐT PH vẫn hiện ở hồ sơ HS (PO) và danh sách HS của TVV (Phong); thêm HS thì nhập tuỳ chọn. Anh Huy đồng ý thì Phong ẩn ở trang TVV. `components/crm/StudentProfilePanel.tsx:104` · `routes/_staff.consultant.students.tsx:225` | Sửa ngay (T1) |

## 3. Gửi anh Huy (PO) quyết

Những điểm cần anh Huy quyết, xếp theo mức ảnh hưởng:
1. **Case + phương án (L50–L55):** LMS chưa có Case. Có làm ở LMS không? Gần nhất hiện có là GVCN xác nhận / gỡ SOS và "Phương án bảo hành" lúc đóng task.
2. **Tuyến vi phạm → TVV (L60–L62):** LMS có thư Nhắc nhở / Report / Warning đi Đề xuất → Head duyệt / yêu cầu sửa / từ chối, nhưng chưa có bước sang TVV.
3. **Người giao SOS:** GVCN (Tracking) hay Head (LMS luật C10). Xem mục 2.
4. **Bàn giao (L30–L34):** thêm ô chọn sinh việc ở mọi thao tác đổi HV / lớp (không tích thì chỉ thông báo), subtask theo vai, hạn theo L33 (LMS đang để hôm nay + 2).
5. **GĐCN:** LMS không có vai này. Người theo dõi mặc định chỉ còn Head cơ sở, hay thêm vai?
6. Lộ trình mới làm lại từ đầu (L40) · xếp tên kiểu Việt (L41) · báo đổi ghế Mock (L43) · hạ tầng push (L44).

| Mã | Luật | LMS 07/12 | Tracking |
|---|---|---|---|
| L30 | **Chuyển HV sang lớp khác.** Chỉ sinh tuyến khi tích **Cần bàn giao**. Việc chính "Chuyển lớp": mô tả tóm tắt thông tin chuyển và ngày bắt đầu ở lớp mới. Ba việc con: GV bàn giao · BPXL cập nhật thông tin để xếp lịch · TVV báo HV về việc chuyển lớp. Bảo lưu / tạm dừng không bàn giao (N128). | **Một phần.** Chuyển lớp luôn tạo 1 task "Bàn giao học sinh" cho GVCN lớp mới. Chưa có ô "Cần bàn giao", chưa có 3 subtask. `lib/enrollment.server.ts:298` | LMS |
| L31 | **Đổi GV của lớp.** Chỉ sinh tuyến khi tích **Cần bàn giao**. Giống L30 nhưng chỉ hai việc con: GV bàn giao · BPXL cập nhật để xếp lịch. Không có việc TVV, vì không đụng tới HV. | **Chưa có.** Đổi GVCN không sinh task. `lib/admin.functions.ts:1128` | LMS |
| L32 | **Thêm HV mới / HV bắt đầu lộ trình mới.** Người thêm HV chọn có tạo tuyến hay không. Mô tả việc chính là thông tin cơ bản của HV, trình bày rõ và đẹp. Hai việc con: GVCN nhận thông tin · BPXL nhận thông tin. | **Một phần.** TVV thêm HV mới và xếp lớp thì có task bàn giao cho GVCN (đầu vào, mục tiêu, tháng thi). Chưa có ô chọn, chưa có việc cho BPXL. Form thêm HV ở trang TVV là của Phong. `lib/newStudent.functions.ts:1` | LMS |
| L33 | **Hạn của L30, L31.** Mọi việc hạn cuối tuần (= **Chủ nhật**, chủ SP 07/12), nhưng người nhận có ít nhất 3 ngày. Công thức: hạn = muộn hơn trong hai ngày (Chủ nhật tuần tạo, ngày tạo + 3). Ví dụ: tạo T5 → hạn CN · tạo T6 → hạn T2 · tạo T7 → hạn T3. | **Khác.** Hạn task bàn giao = hôm nay + 2. `lib/handover.ts:16` | LMS |
| L34 | **Mọi thao tác đổi HV / lớp đều có ô chọn sinh việc** (chủ SP 07/12: "sẽ được lựa chọn có sinh việc hay không, đều cần hết nhé. nếu không sinh việc thì sẽ sinh thông báo thôi"). Áp cho HV quay lại sau bảo lưu · HV tạm dừng / bảo lưu · mở lớp mới, và cả L30–L32. Có tích thì sinh tuyến việc; không tích thì chỉ gửi thông báo. Người nhận thông báo (đề xuất): giống người nhận việc của tuyến đó, vd GVCN + BPXL; mở lớp mới thì GV + BPXL. | Xếp lớp lại (cả sau bảo lưu) tự tạo task bàn giao. Tạm dừng, mở lớp mới không sinh task. `lib/enrollment.server.ts:298` | LMS |
| L40 | **Lộ trình mới = làm lại từ đầu.** HV thi xong và bắt đầu lộ trình mới thì mọi trạng thái được đặt lại: Case, ý thức (WL / RP), việc theo dõi của lộ trình cũ không còn ở lộ trình mới. Muốn xem lại thì vào **Lộ trình học sinh**. | **Chưa có.** Mở lộ trình mới (LT{n}) không đụng tới task, SOS hay thư. `lib/studentRoutes.functions.ts:1` | LMS. Tracking T4 đã kiểm (07/12, seed): không còn vi phạm / SOS ý thức của lộ trình cũ; còn 2 Case SOS lộ trình cũ "đang xử lý" (Case #1 HV 1, Case #26 HV 27), không sinh việc. LMS cần đóng / chuyển Case cũ khi mở lộ trình mới. |
| L41 | Danh sách HV trong hồ sơ lớp xếp theo tên kiểu Việt, từ phải sang trái: tên gọi, rồi tên đệm, rồi họ. Đây là N123 (02/12). | **Chưa có.** Xếp theo nợ, theo %, rồi theo cả chuỗi họ tên (họ trước). `lib/classHomeworkModel.ts:93` | Sửa ngay (T1), hồ sơ lớp chưa áp |
| L43 | **Đổi lịch MT của HV** → báo Head + BPXL. Chỉ thông báo, không tạo việc. | **Chưa có.** Duyệt / đổi ghế Mock chỉ báo cho học sinh. `lib/mockSeatNotices.server.ts:1` | LMS **Thay bởi N209 (13/12 #2886):** đổi lịch MT chỉ ghi nhật ký, không chuông. |
| L44 | **Thông báo đẩy (push).** Ngoài số việc trên badge, gửi thông báo cho: việc mình theo dõi có thay đổi · HV mới vào · HV chuyển lớp · các sự kiện tương tự. | **Một phần.** Có Web Push và tin "em mới vào lớp" cho GV. Phần tin Task là của Phong (L44a, mục 1). `lib/pushTypes.ts:6` | LMS **Thay bởi N209 (13/12 #2886):** push CHỈ tin nhóm "việc"; HV mới / chuyển lớp = tin "biết" (chỉ chuông). |
| L45 | Danh sách chi nhánh khi chấm Speaking chéo phải có đủ mọi chi nhánh khác. Lỗi ở Tracking: ô chọn chỉ lấy chi nhánh đang có bài chờ chấm, nên Uông Bí không có bài thì không hiện (ảnh 4). | **Không có** luồng chấm Speaking chéo chi nhánh. | Sửa ngay (T1) |
| L50 | **Đúng thứ tự.** Case thiếu mô tả hoặc thiếu nhóm nguyên nhân → chặn xác nhận PA và chặn ghi kết quả. Ghi kết quả chỉ mở khi Case đủ điều kiện và PA đã xác nhận. Case chưa xác nhận thì PA không được hiện là "đã chốt" (ảnh 5). | **Không có Case.** Gần nhất: GVCN xác nhận / gỡ SOS. `lib/mockSosDecision.ts:1` | Sửa ngay (T2) |
| L50a | **Ghi kết quả PA chỉ sau xác nhận PA + đủ kỳ** (chủ SP 07/12, N151): PA nhiều buổi sau 2 tuần, PA 1 buổi sau 1 tuần. Không có kiểu ghi kết quả lần đầu = xác nhận PA. | **Không có Case.** | Sửa ngay (T2, #2707) |
| L51 | Chọn được **nhiều** nhóm nguyên nhân. | **Không có.** | Sửa ngay (T2) |
| L52 | Phân biệt rõ đang xác nhận / cập nhật / sửa nội dung PA hay đang ghi kết quả thực hiện. Nếu chung một khu thì lúc ghi kết quả vẫn xem lại được mô tả PA ngay trong khu đó. Cách khác: xếp các phần nối tiếp nhau thành một dải. | **Không có PA.** Gần nhất: chọn "Phương án bảo hành" lúc đóng task. `components/viec/ViecDetail.tsx:1062` | LMS |
| L53 | **Một khung Case ở mọi nơi.** Công việc, hồ sơ HV, hồ sơ lớp: cùng thao tác phụ trách · hạn · theo dõi · Khẩn cấp · lịch sử, theo quyền. **Lịch sử ở CUỐI** panel (ảnh 6, 7). | **Không có Case.** Khung task đã dùng chung ở trang Task và tấm trượt trang lớp, nhưng lịch sử chưa ở cuối panel (phần Task, Phong làm được). `components/viec/ViecDetail.tsx:840` | Sửa ngay (T2): đủ thao tác + Nhật ký về cuối |
| L54 | Bỏ khối "Phương án" nằm trên nút Xác nhận Case nếu nó chỉ lặp PA ngay bên dưới (ảnh 5). | **Không có.** | Sửa ngay (T2) |
| L55 | Dòng Case do người dùng tự tạo chỉ ghi nhãn "Case tự tạo". Thứ tự trường giống nhau ở mọi dòng (ảnh 8). | **Không có.** | LMS |
| L60 | Thử đủ luồng: ghi vi phạm → ghi xử lý → trả lại → duyệt → TVV. Mọi đầu việc mở được, sau mỗi thao tác việc đến đúng người. Bước xử lý cần quản lý duyệt thì duyệt xong chuyển ngay sang TVV. | **Không có tuyến vi phạm.** Thư đi Đề xuất → Head Duyệt / Yêu cầu sửa / Từ chối; chưa có bước sang TVV. `lib/actions.functions.ts:1199` | Sửa ngay (T4: bấm thử, sửa chỗ hỏng) |
| L61 | Việc chính lẫn việc con đều cho xem HV có những vi phạm nào, nội dung ra sao. Thông tin này đặt cạnh mô tả việc chính, giống SOS. Người có quyền thấy và bấm được **Trả lại** ngay ở đó, không phải mở việc con mới thấy. | **Không có** (như L60). | LMS (Tracking: T4 chỉ bảo đảm xem được) |
| L62 | Chữ dưới việc con vi phạm theo L18 (mẫu "GV ghi # vi phạm"). | **Không có** (như L60). | LMS |

## H. Luật Tracking LMS cần giữ (tra `plan.md` 1.6)
N83 / N140 (trách nhiệm theo người giữ lúc hạn; Case cũ ở GV cũ tới hết kỳ cuối) · N100 + N142 (sửa / mở lại việc đã xong) · N123 (xếp tên kiểu Việt) · N125 (thu hồi vi phạm không cần duyệt) · N127 (Khẩn cấp mọi việc) · N128 (bảo lưu không bàn giao) · N131 (mọi PA một khung) · N134 (SOS chỉ chốt khi đủ điểm) · N135 (thứ tự Khẩn → hạn → lớp) · N136 (ô nhập khác chữ chỉ đọc) · N137 (việc đơn = hỏi → trả lời) · N138 (không giới hạn chữ) · N139 (SOS một HV một dòng) · N141 (xem việc người khác) · N147 (đổi hạn lưu ngay, không nút Huỷ sửa) · N148 (chuông vàng + đỏ).

## Gói sửa ngay ở Tracking (07/12)
| Gói | Session | Nội dung |
|---|---|---|
| T1 | ① `cham-han` | L45 Uông Bí · L41 xếp tên hồ sơ lớp · L42 ẩn PH · L12 tương phản hạn · L46 kiểm N134 trên demo |
| T2 | ④ `trach-nhiem-case` (sau PR vá) | L50 · L51 · L53 · L54 |
| T3 | ⑥ `code-v34` PR-D (sau PR-C) | L20 · L16 · L11 · L14 |
| T4 | session mới `bam-thu-tuyen` | Bấm thử mọi loại việc + việc con theo vai, sửa lỗi mở việc (ý 15) · L06 · L08 · L60 · kiểm L40 |
