# Đợt 96 · Mọi việc: người giao, lãnh đạo, người khởi đầu luôn sửa được; bấm vào là sửa; báo người theo dõi đã đổi gì (N637)

02/01/2027. Một phiên trên cloud (tài khoản khác), một nhánh, một PR. Không migrate. **Có đổi quyền** (mục 1, chủ SP yêu cầu). Model: Opus bản mới nhất · high (phương án B: Sonnet bản mới nhất · high). Mã luật: K4, K5, K6, K8, K18, K19, N73, N164, N167, N203, N226, N283, N629 đến N631. Thêm thao tác theo mẫu sẵn có nên không cần mẫu vẽ (K10).

## Hiện trạng (đã đọc mã main `4abb79719`, đã chạy `mgmtTaskDetail` trên bản chép với đúng việc trong ảnh)

Việc trong ảnh là việc **tự giao** (người giao cũng là người phụ trách), chủ SP đang theo dõi.

| Ai | Nay | Vì sao |
|---|---|---|
| Người giao, người phụ trách không phải Head, Quản trị, CX | Sửa được hạn, người phụ trách, theo dõi, kết quả, tệp. **Không sửa được tên, mô tả** | Máy chủ cho phép (`viewer.canSuaTen` = true, `editMgmtTask` nhận `title`, `note`), nhưng web khoá theo `viewer.canEdit`, cờ chỉ dành cho quản lý: `khoiCua` (`coTheSuaMoTa: canEdit`) và mục ⋯ "Sửa nội dung" trong `MgmtTasksPage.tsx`. Tên thì không có chỗ bấm nào |
| Quản trị mở việc tự giao của người khác | "Chỉ xem" cả khung | `coQuyenViec` (`mgmttasks.ts`) trả `false` cho mọi việc tự giao của người khác (N226 ④) |
| Lãnh đạo ở việc máy sinh | Head, GĐCN, Quản trị đã sửa được mọi loại. CX, Lead TVV trừ việc học thuật (N203) | `quanViec`, `quanKhanCn` trong `giaoViec.ts` |
| Người khởi đầu, người phụ trách việc chính ở việc máy sinh | SOS: được. Chuyển lớp, Đổi GV: chỉ khi việc chính **còn mở**. Việc sinh từ vi phạm (Trao đổi với PH, họp, lên lịch họp): GVCN của HV **không sửa được** mô tả, người phụ trách, theo dõi | `docGiuChinh` trả `mo` (không phải `moi`), và không có nhánh cho vi phạm |
| Tên việc máy sinh | Máy chủ cho đổi (`suaTen`, `coTheSuaTen`), web không có chỗ bấm | lời 09/12, nay N637 thay |
| Người theo dõi | Không biết việc đổi gì | Sửa tên, mô tả: không lịch sử, không tin. Đổi hạn, hạng mục: có lịch sử, không tin (`NHOM_SU_KIEN.han`, N206 Q5) |

## Làm

### 1. Quyền
Một luật cho **mọi loại việc**, lúc đang làm, đã xong hay đã dừng: sửa được tên, mô tả, hạn, người phụ trách, người theo dõi, Khẩn là
**người giao · lãnh đạo của chi nhánh việc · người khởi đầu việc (người đã bấm để máy sinh ra việc) và người phụ trách việc chính · người phụ trách trên việc của mình.**

1. **Việc giao tay.** `khoiCua`: `coTheSuaMoTa` lấy `canSuaTen`. Ai máy chủ cho sửa thì web cho bấm.
2. ⋯ "Sửa nội dung" (Hạng mục, Loại việc, lớp, HV, lặp) mở cho cả **người giao** của việc giao tay, đúng quyền `editMgmtTask` đã có (`nguoiGiao`). Thêm cờ `canSuaHet` ở `viewer`, cùng điều kiện với máy chủ. Người phụ trách không phải người giao thì không có mục này.
3. **Việc tự giao của người khác** (`coQuyenViec`): Quản trị được như mọi việc giao tay khác, kể cả Hoàn thành và Xoá (có Hoàn tác). Head, GĐCN, CX của chi nhánh việc được như vậy khi **đang theo dõi** việc đó (chủ SP chốt lại 02/01/2027: "được sửa được hoàn thành").
4. **Danh sách và số đếm không đổi:** việc tự giao của người khác vẫn không vào bảng Vận hành, "Tất cả", số quá hạn của ai, và Head không theo dõi thì vẫn không mở được (N226 ④). Các câu đó lọc bằng `TU_GIAO_SQL`, giữ nguyên. Rà mọi nơi gọi `coQuyenViec` xem có chỗ nào vì vậy mà liệt kê thêm.
5. **Việc máy sinh** (`giuChinh`, `GC_SQL`, `giuViecCha`):
   - Chuyển lớp, Đổi GV, HV mới, Lộ trình mới: người phụ trách việc chính **và người đã tạo việc chính** (`created_by`) sửa được mọi việc con, cả khi việc chính đã xong hoặc dừng.
   - Vi phạm: GVCN, Head của HV và người đã ghi lần xử lý sửa được Trao đổi với PH, Meeting, việc lên lịch họp sinh từ lần đó.
   - SOS: như nay (GVCN, Head của HV).
   - Tình hình học tập: người hỏi sửa được câu hỏi cả sau khi GVCN đã trả lời; lịch sử giữ câu cũ.
   - Họ phải còn làm việc. Chỉ thêm quyền **sửa việc**: không thêm quyền đọc hồ sơ, điểm hay Case ngoài phạm vi, không cho bấm Hoàn thành hộ nếu nay chưa được.
6. **Giữ nguyên:** CX, Lead TVV không sửa việc học thuật của GV (N203) · đổi người ghi kết quả họp chỉ GĐCN, Head, Quản trị (N164) · người nhận việc giao tay muốn đổi hạn thì gửi đề nghị (N119) · người chỉ theo dõi thì chỉ xem · điểm, nhận xét, Báo cáo PH theo quyền riêng của nó.

### 2. Bấm là sửa
1. **Tên việc** ở đầu khung của mọi loại việc mà người xem được đổi tên (việc giao tay: `canSuaTen`; việc máy sinh: `coTheSuaTen`, đường `suaTen` sẵn có): bấm vào chữ thì thành ô gõ ngay tại đó, cùng cỡ chữ, tên dài thì ô cao theo. Đưa chuột vào có nền nhẹ và con trỏ chữ như ô Mô tả. Không thêm nút, không biểu tượng bút. Bàn phím: Tab tới được, Enter mở.
2. Enter hoặc rời ô là lưu; Esc như ô Mô tả (`OChu`) và không đóng khung. Lưu xong hiện "✓ Đã lưu · Hoàn tác" cạnh tên. Lỗi, mất mạng, người khác vừa sửa (409): ô mở nguyên chữ, báo tại chỗ, có Thử lại. Để trống thì không lưu, báo tại ô. Trần 200 ký tự, một dòng. Dùng lại cơ chế của `OChu`, đừng viết bộ lưu thứ hai. Đặt vào `dau.tieu` của `KhungPanel`, một thành phần dùng chung cho mọi khung việc. Đuôi " · tên HV" không nằm trong ô gõ. Việc máy sinh: để trống là về tên hệ thống đặt. Khung mở nhiều HV một lúc, Nhập điểm, Báo cáo PH, Case: tên không đổi được thì để chữ thường.
3. **Mô tả:** đã là ô bấm là sửa, chỉ cần mở đúng quyền (mục 1.1). Việc giao tay **chưa có mô tả**: người sửa được thấy luôn ô trống với chữ mờ "Cần làm gì, lưu ý gì" như dòng Nhập điểm (`khuonTrong` trong `OMoTa`), bỏ mục ⋯ "Thêm mô tả". Người chỉ xem thì không thấy khối trống.
4. Việc đã xong vẫn sửa được y như vậy (K8). Tên mới hiện ngay ở dòng ngoài danh sách và ở việc chính, việc con, không tải lại cả màn.
5. Lời chủ SP 09/12 "không ô Tên việc trong panel" nay bị N637 thay: bấm thẳng vào tên, không thêm ô hay nhãn "Tên việc" riêng. Sửa phép kiểm L05 trong `thanhPhanChung.tests.ts` theo đó.

### 3. Lịch sử
1. `editMgmtTask` ghi thêm dòng `title`, `note` vào `task_history` khi chữ thật sự đổi (so sau khi cắt khoảng trắng). Lịch sử khung việc: "Sửa tên" kèm "cũ → mới"; "Sửa mô tả" kèm chữ cũ, trình bày như dòng `mo_ta` sẵn có trong `KhoiGiaoViec.tsx`.
2. **Bẫy:** `updateMgmtTask` có chỗ đọc ba dòng `task_history` mới nhất theo vị trí (Hoàn tác Mở lại, `const [, han, mo]`). Sửa tên, mô tả xen giữa không được làm hỏng chỗ đó. Grep mọi nơi đọc `task_history` không lọc `field`.

### 4. Tin báo (LÀM SAU KHI ĐỢT 92 VÀO MAIN, chung `cauTin.ts`, `mgmttasks.ts`, `giaoViec.ts`)
1. Mọi loại việc, đang làm hay đã xong, khi **có người bấm** đổi **tên, mô tả, hạn, người phụ trách, hạng mục, lớp, HV, lịch lặp** thì báo **người theo dõi, người phụ trách, người giao**, trừ chính người sửa. Người mới nhận việc đã có tin giao việc thì không nhận thêm tin này. Đổi danh sách theo dõi và Khẩn cấp giữ như nay.
2. Tin ghi rõ ai đổi gì, đổi thành gì, theo mẫu ① `thiet-ke/v82/chuong.html`:

| Đổi | Câu | Hàng dưới |
|---|---|---|
| Tên | **A** đổi tên việc {tên cũ} | Tên mới |
| Mô tả | **A** sửa mô tả {việc} | Đoạn đầu mô tả mới; xoá hết thì "Đã xoá mô tả" |
| Hạn | **A** đổi hạn {việc} | 22/01/27 → 25/01/27 |
| Người phụ trách | câu "chuyển việc cho" sẵn có | |
| Hạng mục, lớp, HV, lặp | **A** đổi hạng mục {việc} … | cũ → mới |

3. Một lần Lưu đổi nhiều thứ là **một tin**, kể đủ từng thứ. Hai lần lưu là hai tin, mỗi tin đúng giờ (N629). Ngoại lệ vì ô tự lưu khi rời: cùng người, cùng một ô, trong 30 phút, tin còn **chưa đọc** thì sửa chữ tin đó, giữ "cũ" là chữ trước lần sửa đầu. Việc đã xong nay gom 30 phút bằng `baoSuaVh`, `baoSuaXong`: đưa về cùng luật này cho các trường ở trên, không gửi hai tin cho một lần sửa.
4. Hoàn tác trong khung: gỡ tin chưa đọc của lần đó, không sinh tin mới. Chữ về đúng như cũ thì không để lại tin.
5. Tin để biết (`biet`): không đẩy điện thoại, không tính là việc. Bấm mở đúng khung việc. Người không còn xem được việc thì không nhận.
6. **Máy tự đổi** (dời hạn theo lịch, đổi người theo phân công, viết lại Mô tả tự sinh) thì không báo như nay (N206). Bản chép: việc máy sinh rất ít khi được sửa tay (Trao đổi với PH 1 trên 876 việc có người giao lại) nên chuông không dày thêm.
7. Có câu tiếng Anh cho mọi câu mới.

**Không làm:** đổi quyền đọc · mở việc tự giao cho người không theo dõi (trừ Quản trị) · thêm nút, thêm màn.

## Kiểm
- Phép kiểm đỏ trước, tệp mới `server/src/tests/prDot96.tests.ts`: ma trận người (Quản trị · Head · GĐCN · CX · người giao · người phụ trách · người chuyển việc · người chỉ theo dõi · người ngoài) × loại việc (giao người khác, tự giao, việc con, đã xong) × thao tác (tên, mô tả, hạn, đổi người, Sửa nội dung, Xoá): cờ ở `viewer` khớp với kết quả gọi thật, không nơi nào web mở mà máy chủ 403 hoặc ngược lại.
- Ma trận thứ hai cho việc máy sinh: SOS, vi phạm, Chuyển lớp, Đổi GV, HV mới, Lộ trình mới, Tình hình × (người khởi đầu · người phụ trách việc chính khi khác người khởi đầu · GVCN · Head · GĐCN · CX · TVV · GV khác · người đã nghỉ) × (việc chính còn mở, đã xong, đã dừng). Hai phép cũ nói ngược N637 thì sửa kèm ghi chú: `prN167Quyen` ("việc chính đã dừng: hết quyền"), `prCvM2` ("đã trả lời mà câu hỏi còn sửa được").
- Việc tự giao của người khác: danh sách, số đếm của Quản trị, Head không đổi. Hai phép cũ giữ nghĩa: `prN226` (L-VT3, Head không thấy) và `prN167Quyen` (N167-4).
- Lịch sử: sửa tên, mô tả ra đúng dòng; gửi lại chữ y hệt không ra dòng, không ra tin; Hoàn tác Mở lại vẫn trả đúng hạn sau khi có sửa tên xen giữa.
- Tin: đúng người nhận, không trùng, không gửi cho người sửa; một lần lưu nhiều trường một tin; gom 30 phút chỉ khi chưa đọc; Hoàn tác gỡ tin; HV và người theo `tenGon`.
- Web: gõ tên rồi bấm sang việc khác, bấm ✕, mất mạng, 409: không mất chữ.
- Tốc độ + compute (K18): mở khung không thêm câu SQL; PATCH chỉ thêm câu ghi lịch sử và tin, ghi số đo trước, sau; `/my-work` không đổi.
- Ảnh trước và sau, 1440 và 1280, nền tối: việc trong ảnh chủ SP ở vai người giao và Quản trị, đang sửa tên, tên dài hai dòng, chưa có mô tả, người chỉ theo dõi, hộp chuông. Dữ liệu mẫu, không tên thật.
- Hướng dẫn: mục "Panel việc" ở `shared/huongDan/` thêm một ý bấm tên, mô tả là sửa.
- Mô tả PR có bảng K19. PTA chạy `/security-review` và thử trên bản chép trước khi gộp.

## PTA tự quyết, báo chủ SP
- Lãnh đạo = Head, GĐCN, Quản trị; CX như nay (trừ việc học thuật của GV). Với việc tự giao của người khác: Quản trị luôn được, Head, GĐCN, CX được khi đang theo dõi.
- Quyền sửa gồm cả Xoá ở việc giao tay, có Hoàn tác, như nay.
- Chỉ người sửa tay mới sinh tin; máy tự đổi thì không.
