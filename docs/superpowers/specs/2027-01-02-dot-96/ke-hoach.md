# Đợt 96 · Việc giao tay: bấm vào tên, mô tả là sửa; báo người theo dõi đã đổi gì (N637)

02/01/2027. Một phiên trên cloud (tài khoản khác), một nhánh, một PR. Không migrate. **Có đổi quyền** (Quản trị sửa việc tự giao của người khác, chủ SP yêu cầu). Model: Opus bản mới nhất · high (phương án B: Sonnet bản mới nhất · high). Mã luật: K4, K5, K6, K8, K18, K19, N167, N226, N629 đến N631. Thêm thao tác theo mẫu sẵn có nên không cần mẫu vẽ (K10).

## Hiện trạng (đã đọc mã main `4abb79719`, đã chạy `mgmtTaskDetail` trên bản chép với đúng việc trong ảnh)

Việc trong ảnh là việc **tự giao** (người giao cũng là người phụ trách), chủ SP đang theo dõi.

| Ai | Nay | Vì sao |
|---|---|---|
| Người giao, người phụ trách không phải Head, Quản trị, CX | Sửa được hạn, người phụ trách, theo dõi, kết quả, tệp. **Không sửa được tên, mô tả** | Máy chủ cho phép (`viewer.canSuaTen` = true, `editMgmtTask` nhận `title`, `note`), nhưng web khoá theo `viewer.canEdit`, cờ chỉ dành cho quản lý: `khoiCua` (`coTheSuaMoTa: canEdit`) và mục ⋯ "Sửa nội dung" trong `MgmtTasksPage.tsx`. Tên thì không có chỗ bấm nào |
| Quản trị mở việc tự giao của người khác | "Chỉ xem" cả khung | `coQuyenViec` (`mgmttasks.ts`) trả `false` cho mọi việc tự giao của người khác (N226 ④) |
| Người theo dõi | Không biết việc đổi gì | Sửa tên, mô tả: không lịch sử, không tin. Đổi hạn, hạng mục: có lịch sử, không tin (`NHOM_SU_KIEN.han`, N206 Q5) |

## Làm

### 1. Quyền
1. `coQuyenViec`: việc tự giao của người khác, **Quản trị hệ thống** (`ADMIN_CONFIG` ở chi nhánh của việc) được như mọi việc giao tay khác: sửa, đổi người, hạn, Hoàn thành, Xoá (có Hoàn tác). Head, GĐCN, CX giữ như nay: có theo dõi thì xem.
2. **Danh sách và số đếm không đổi:** việc tự giao của người khác vẫn không vào bảng Vận hành, "Tất cả", số quá hạn của ai (N226 ④). Các câu đó lọc bằng `TU_GIAO_SQL`, giữ nguyên. Rà mọi nơi gọi `coQuyenViec` xem có chỗ nào vì vậy mà liệt kê thêm.
3. `khoiCua`: `coTheSuaMoTa` lấy `canSuaTen`. Ai máy chủ cho sửa thì web cho bấm, không thêm quyền nào khác ở web.
4. ⋯ "Sửa nội dung" (Hạng mục, Loại việc, lớp, HV, lặp) mở cho cả **người giao** của việc giao tay, đúng quyền `editMgmtTask` đã có (`nguoiGiao`). Thêm một cờ `canSuaHet` ở `viewer`, cùng điều kiện với máy chủ. Người phụ trách không phải người giao thì không có mục này.

### 2. Bấm là sửa
1. **Tên việc** ở đầu khung việc giao tay (`viewer.viecTay` và `canSuaTen`): bấm vào chữ thì thành ô gõ ngay tại đó, cùng cỡ chữ, tên dài thì ô cao theo. Đưa chuột vào có nền nhẹ và con trỏ chữ như ô Mô tả. Không thêm nút, không biểu tượng bút. Bàn phím: Tab tới được, Enter mở.
2. Enter hoặc rời ô là lưu; Esc như ô Mô tả (`OChu`) và không đóng khung. Lưu xong hiện "✓ Đã lưu · Hoàn tác" cạnh tên. Lỗi, mất mạng, người khác vừa sửa (409): ô mở nguyên chữ, báo tại chỗ, có Thử lại. Để trống thì không lưu, báo tại ô. Trần 200 ký tự, một dòng. Dùng lại cơ chế của `OChu`, đừng viết bộ lưu thứ hai. Đặt vào `dau.tieu` của `KhungPanel`.
3. **Mô tả:** đã là ô bấm là sửa, chỉ cần mở đúng quyền (mục 1.3). Việc giao tay **chưa có mô tả**: người sửa được thấy luôn ô trống với chữ mờ "Cần làm gì, lưu ý gì" như dòng Nhập điểm (`khuonTrong` trong `OMoTa`), bỏ mục ⋯ "Thêm mô tả". Người chỉ xem thì không thấy khối trống.
4. Việc đã xong vẫn sửa được y như vậy (K8). Tên mới hiện ngay ở dòng ngoài danh sách và ở việc chính, việc con, không tải lại cả màn.
5. Lời chủ SP 09/12 "không ô Tên việc trong panel" nay chỉ còn cho việc máy sinh; việc giao tay theo N637. Sửa phép kiểm L05 trong `thanhPhanChung.tests.ts` theo đó.

### 3. Lịch sử
1. `editMgmtTask` ghi thêm dòng `title`, `note` vào `task_history` khi chữ thật sự đổi (so sau khi cắt khoảng trắng). Lịch sử khung việc: "Sửa tên" kèm "cũ → mới"; "Sửa mô tả" kèm chữ cũ, trình bày như dòng `mo_ta` sẵn có trong `KhoiGiaoViec.tsx`.
2. **Bẫy:** `updateMgmtTask` có chỗ đọc ba dòng `task_history` mới nhất theo vị trí (Hoàn tác Mở lại, `const [, han, mo]`). Sửa tên, mô tả xen giữa không được làm hỏng chỗ đó. Grep mọi nơi đọc `task_history` không lọc `field`.

### 4. Tin báo (LÀM SAU KHI ĐỢT 92 VÀO MAIN, chung `cauTin.ts`, `mgmttasks.ts`)
1. Việc giao tay (gồm việc con giao tay), đang làm hay đã xong, khi đổi **tên, mô tả, hạn, người phụ trách, hạng mục, lớp, HV, lịch lặp** thì báo **người theo dõi, người phụ trách, người giao**, trừ chính người sửa. Người mới nhận việc đã có tin giao việc thì không nhận thêm tin này. Đổi danh sách theo dõi và Khẩn cấp giữ như nay.
2. Tin ghi rõ ai đổi gì, đổi thành gì, theo mẫu ① `thiet-ke/v82/chuong.html`:

| Đổi | Câu | Hàng dưới |
|---|---|---|
| Tên | **A** đổi tên việc {tên cũ} | Tên mới |
| Mô tả | **A** sửa mô tả {việc} | Đoạn đầu mô tả mới; xoá hết thì "Đã xoá mô tả" |
| Hạn | **A** đổi hạn {việc} | 22/01/27 → 25/01/27 |
| Người phụ trách | câu "chuyển việc cho" sẵn có | |
| Hạng mục, lớp, HV, lặp | **A** đổi hạng mục {việc} … | cũ → mới |

3. Một lần Lưu đổi nhiều thứ là **một tin**, kể đủ từng thứ. Hai lần lưu là hai tin, mỗi tin đúng giờ (N629). Ngoại lệ vì ô tự lưu khi rời: cùng người, cùng một ô, trong 30 phút, tin còn **chưa đọc** thì sửa chữ tin đó, giữ "cũ" là chữ trước lần sửa đầu. Việc đã xong nay gom 30 phút bằng `baoSuaVh`: đưa về cùng luật này cho các trường ở trên.
4. Hoàn tác trong khung: gỡ tin chưa đọc của lần đó, không sinh tin mới. Chữ về đúng như cũ thì không để lại tin.
5. Tin để biết (`biet`): không đẩy điện thoại, không tính là việc. Bấm mở đúng khung việc. Người không còn xem được việc thì không nhận.
6. Việc máy tự sinh giữ nguyên N206: không báo đổi hạn, đổi mô tả.
7. Có câu tiếng Anh cho mọi câu mới.

**Không làm:** quyền của Head, GĐCN, CX với việc tự giao của người khác · sửa tên việc máy sinh · thêm nút, thêm màn.

## Kiểm
- Phép kiểm đỏ trước, tệp mới `server/src/tests/prDot96.tests.ts`: ma trận người (Quản trị · Head · GĐCN · CX · người giao · người phụ trách · người chuyển việc · người chỉ theo dõi · người ngoài) × loại việc (giao người khác, tự giao, việc con, đã xong) × thao tác (tên, mô tả, hạn, đổi người, Sửa nội dung, Xoá): cờ ở `viewer` khớp với kết quả gọi thật, không nơi nào web mở mà máy chủ 403 hoặc ngược lại.
- Việc tự giao của người khác: danh sách, số đếm của Quản trị, Head không đổi. Hai phép cũ giữ nghĩa: `prN226` (L-VT3, Head không thấy) và `prN167Quyen` (N167-4).
- Lịch sử: sửa tên, mô tả ra đúng dòng; gửi lại chữ y hệt không ra dòng, không ra tin; Hoàn tác Mở lại vẫn trả đúng hạn sau khi có sửa tên xen giữa.
- Tin: đúng người nhận, không trùng, không gửi cho người sửa; một lần lưu nhiều trường một tin; gom 30 phút chỉ khi chưa đọc; Hoàn tác gỡ tin; HV và người theo `tenGon`.
- Web: gõ tên rồi bấm sang việc khác, bấm ✕, mất mạng, 409: không mất chữ.
- Tốc độ + compute (K18): mở khung không thêm câu SQL; PATCH chỉ thêm câu ghi lịch sử và tin, ghi số đo trước, sau; `/my-work` không đổi.
- Ảnh trước và sau, 1440 và 1280, nền tối: việc trong ảnh chủ SP ở vai người giao và Quản trị, đang sửa tên, tên dài hai dòng, chưa có mô tả, người chỉ theo dõi, hộp chuông. Dữ liệu mẫu, không tên thật.
- Hướng dẫn: mục "Panel việc" ở `shared/huongDan/` thêm một ý bấm tên, mô tả là sửa.
- Mô tả PR có bảng K19. PTA chạy `/security-review` và thử trên bản chép trước khi gộp.

## PTA tự quyết, báo chủ SP
- Quản trị có đủ quyền với việc tự giao của người khác, kể cả Xoá (có Hoàn tác), như với mọi việc giao tay khác.
- Tin báo áp cho việc giao tay. Việc máy sinh không báo, vì người theo dõi mặc định nhiều, chuông sẽ dày.
