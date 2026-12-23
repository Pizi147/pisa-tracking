# Kế hoạch Đợt 14 · Báo cáo PH, lớp cũ, tìm HV cùng chi nhánh, cảm xúc, ảnh đại diện

> **Cho session code:** `karpathy-guidelines`, `ponytail` (full cho máy chủ, lite cho giao diện), `superpowers:test-driven-development` cho Việc 1, 2, 4. Việc giao diện gọi `thiet-ke` đầu tiên (loại B, mockup đã duyệt nên vào thẳng bước 5). Đọc N359, N360, N368, N369 trong `plan.md` (`grep -nE "^\| N(359|360|368|369) " plan.md`) trước khi viết dòng code nào.

**Mục tiêu:** việc Báo cáo PH về đúng người dạy nhiều hơn; GV vẫn thấy lớp cũ, HV cũ một tháng mà không rối; GV mở xem được HV khác cùng chi nhánh; bình luận có cảm xúc; ai cũng đặt được ảnh đại diện.

**Khung:** `thiet-ke/v59/tai-khoan-binh-luan.html`, chủ SP duyệt 23/12 ("Duyệt bản vẽ"). Đợt này dùng các mục `anh`, `cx`, `cu`. Mục `dk`, `qmk`, `thu` là của Đợt 15.

**Nền:** `origin/main`. Opus 5.6 · high. Phương án B: Sonnet 5.6 · high. Một nhánh, một lượt bấm thử, một check, một PR.

**Phiên chạy cùng lúc:**
- Đợt 13 đang sửa điểm / vi phạm lộ trình cũ, `CasePanel`, Lưu trữ, `giaoViec.ts`.
- Đợt 15 sửa `accounts.ts`, `gioiHanThu.ts`, `WelcomePage.tsx`, `AccountsAdmin.tsx`, `netlify.toml`, `package.json`.
- Đợt 14 không đụng các tệp trên. `ProfilePage.tsx` và `Header.tsx` là của Đợt 14. `schema.sql`, `migrate.ts`, `routes/index.ts`: chỉ thêm khối mới, không dời dòng cũ.

## Luật làm việc

1. Không thêm luật (K1). Chỗ có hai cách hiểu: ghi "Cần chủ SP quyết" trong bàn giao kèm khuyến nghị, làm tiếp việc khác.
2. Quyền: máy chủ chặn thật, web ẩn / hiện theo cờ máy chủ. Đợt này CÓ mở quyền XEM (Việc 4), không mở quyền SỬA nào ngoài Việc 2.
3. Migrate chỉ thêm bảng / cột, chạy lặp được, thử trên bản chép của `D:\Github\pisa-mig\mig.sqlite` (K22).
4. Tìm mọi nơi gọi trước khi đổi hàm chung.

## Việc 1 · Người phụ trách Báo cáo PH của đợt tháng (N359 ①, sửa N83)

Tệp: `server/src/classes/baoCaoPh.ts` `nguoiPhanDot`, `server/src/tests/prN83Bc.tests.ts:32–54`.

Đợt **tháng**, cho từng phần (kỹ năng):
1. Đếm số tuần mỗi người giữ trong tháng (`tuanCuaThang`, `giuTai` giữ nguyên: đổi GV đúng thứ Hai thì tuần đó của người mới).
2. Chọn người giữ nhiều tuần nhất.
3. Bằng nhau: chọn người có tuần giữ cuối cùng muộn nhất (GV mới).
4. Vẫn bằng (hai GV dạy cùng lúc cả tháng): cả hai, như nay.

Bỏ mốc "từ 3 tuần". Đợt Progress / Final / QL thêm và hai bước dự phòng (`d.han`, `homNay`) giữ nguyên. Tab Báo cáo PH, quyền viết, việc, Theo dõi, xuất đều gọi hàm này nên tự theo; không sửa riêng từng nơi. Sửa chú thích đầu hàm.

Phép kiểm (viết trước, phải đỏ ở ca có dấu *):

| Phân công trong tháng 4 tuần | Kết quả |
|---|---|
| A 3, B 1 | A |
| A 2, B 2 (B vào sau) | B |
| A 1, B 3 | B |
| tháng 5 tuần: A 2, B 2, C 1 (thứ tự A, B, C) * | B (nay ra C) |
| tháng 5 tuần: A 2, B 1, C 1, trống 1 * | A (nay ra C) |
| A và B dạy cùng lúc cả tháng | A và B |
| A cả tháng 4 tuần, B dạy cùng từ tuần 2 (3 tuần) * | A (nay ra cả hai) |
| không ai trong tháng | như nay |

Báo trong bàn giao: trên bản chép có bao nhiêu việc Báo cáo PH đang mở đổi người.

## Việc 2 · Admin đổi được người phụ trách Báo cáo PH (N359 ②, sửa N142 / N234 ④ riêng loại này)

Tệp: `server/src/worklist/ghiDe.ts`.

- `doiDuoc(p, branchId, loai?: LoaiGhiDe)`: như nay; thêm: `loai` là `bc_ph` hoặc `bc_ph_qh` thì vai `office_admin` phủ chi nhánh đó cũng được.
- Truyền `loai` ở: `ghiDe.ts:142, 143, 153, 192, 205`, `moiViec.ts:75, 204`, `theoDoiViec.ts:257`.
- **Không** truyền ở `theoDoiViec.ts:107` (sửa người theo dõi): N234 ④ vẫn không cho Admin.
- Dòng 143 (việc chưa có người đổi): Admin chỉ thấy tên bấm được ở hai loại Báo cáo PH, đúng chi nhánh.
- Người nhận việc phải viết được báo cáo như cơ chế ghi đè đang có; không sửa `quyenBc.qlViec`.
- Câu báo chặn ở 192, 205: loại Báo cáo PH ghi thêm "Admin".

Phép kiểm: Admin chi nhánh đổi được `bc_ph` và người nhận thấy việc trong "Của tôi", viết được; Admin chi nhánh khác 403; Admin đổi việc loại khác 403; Admin sửa người theo dõi 403; GV 403. Head, GĐCN, Quản trị như cũ.

## Việc 3 · Lớp cũ, HV cũ: cuối danh sách, mờ hơn (N359 ③; nối N48, N68)

Thời hạn dùng `xemCuDen` đang có: 30 ngày, hoặc tới khi bàn giao xong.

**Trang Học viên** (`StudentsPage.tsx`; `hocVienLop.ts:225–243, 390`):
- `lopChiXem` thêm `soHv` và `gvcn {id, name}` (gộp vào câu đang đọc mã lớp, không thêm câu theo từng lớp).
- Sau lớp cuối: nhãn nhóm "Lớp cũ", mỗi lớp một hàng như khung `cu`: mã lớp (mở Hồ sơ lớp) · n HV · GVCN · "đến 19/01/27". `den` = `XEM_TOI_KHI_XONG` thì không ghi ngày.
- Hàng lớp cũ không có ⋯, SOS, việc; không cộng vào số HV, số lớp, bộ lọc. Không có lớp cũ thì không có nhãn.

**Hồ sơ lớp, bảng HV** (`classes.ts` ~305, 663 đang ghép HV bổ trợ đã chuyển đi, dùng lại đường đó):
- GV, GVCN đang dạy lớp thấy nhóm "HV cũ" ở cuối bảng: HV rời lớp trong thời hạn, cùng các cột, thêm "sang FT-1026B, đến 19/01/27". Không có lớp mới thì chỉ "đến …".
- HV đang hiện vì bổ trợ (`dangBoTro`) giữ chỗ cũ, không hiện hai lần. HV quay lại lớp thì không còn là HV cũ.
- Không tính vào sĩ số, trung bình, SOS, lưới Nhập điểm, Báo cáo PH, xuất Excel, ô chọn nhiều HV.
- Vai khác không thấy nhóm này (Head đã có Lưu trữ và tìm).

Chữ mờ dùng đúng cấp màu chữ phụ trong khung, tương phản ≥ 4.5; không dùng `opacity` cả hàng.

Phép kiểm: GV rời lớp ngày D thấy lớp ở "Lớp cũ" tới D+30, hôm sau hết; bàn giao còn mở thì vẫn thấy; HV chuyển đi hiện ở cuối, số HV của lớp không đổi, xuất Excel không có HV đó.

## Việc 4 · GV tìm và mở hồ sơ HV cùng chi nhánh, chỉ xem (N368 ④)

**Quyền, làm theo kiểu mở từng cửa, mặc định đóng.** `can()` đang được gọi ở khoảng 80 chỗ có `studentId`, nhiều chỗ là lọc danh sách, chuông, việc. Nếu mở thẳng trong `can()` thì các danh sách đó phình theo.

- `permissions.ts`: thêm cờ `xemCaCn?: boolean` trên `Principal` và hàm `moXemCaCn(p): Principal` (trả bản sao có cờ).
- Trong `can()`, SAU `canGoc` và hai ngoại lệ lớp cũ / lớp sắp vào: `xemCaCnCo(p, permission, ctx)` đúng khi `p.xemCaCn`, không có `khongLopCu`, `ctx.studentId` có giá trị, `permission` là `STUDENT_VIEW` hoặc `ATTEMPT_VIEW`, và có grant `teacher` với `grantCovers(g, { studentId })`. Chỉ hỏi theo `studentId`; ngữ cảnh chỉ có `classId` không bao giờ được mở.
- `chiXemCaCn(p, studentId, lopDangHoc): boolean`: đúng khi `canGoc` không cho và chỉ vào được nhờ ngoại lệ này (khuôn `chiXemLopCu`).
- Bật cờ ở **từng đường GET** mà trang Hồ sơ HV gọi, viết thẳng tại route: `const p = moXemCaCn(principalOf(req))`. Tìm danh sách bằng cách mở Hồ sơ HV của HV lớp khác, bấm mọi mục và ghi lại đường nào 403. Gồm cả đọc Case mở từ hồ sơ. Đưa danh sách này vào bàn giao.
- Không bật ở: mọi đường POST / PUT / PATCH / DELETE, danh sách HV / Case / SOS / việc, chuông, xuất tệp, tải tệp hàng loạt, Lưu trữ.

**Thấy gì.** Bằng đúng những gì GV bộ môn đang dạy HV đó thấy hôm nay, không hơn. Liên hệ PH vẫn theo `xemLienHePh` (GV chỉ xem thì không thấy). Mọi nút sửa, "+ Case", "+ Giao việc", ⋯ đều ẩn theo cờ sẵn có của máy chủ. Đầu hồ sơ có nhãn "Chỉ xem" cạnh "FT-1026B · Target 6.5" (`profile.ts:1133–1142` thêm `viewer.chiXemCaCn`; `StudentDetailPage.tsx:262, 356`).

**Tìm.** Hai ô: ô tìm đầu trang (`Header.tsx`, `/students?q=&gioiHan=6&gon=1`) và ô tìm ở trang Học viên.
- `listStudents` thêm `caCn?: boolean`: người có vai GV, `q` ≥ 2 ký tự → một câu thứ hai lấy HV cùng chi nhánh không nằm trong phạm vi, trần 6, trả riêng `lopKhac: [{ id, fullName, lop }]`. Không trả email, SĐT, mã.
- Web chia hai nhóm "Lớp của tôi" và "Lớp khác" như khung; không có kết quả lớp khác thì giữ như nay, không nhãn thừa. Bàn phím đi hết cả hai nhóm.
- `lop=toi` (ô chọn HV để giao việc) không đổi. Danh sách mặc định, bộ lọc, số đếm không đổi.

Phép kiểm bắt buộc:
- GV chi nhánh X, HV lớp khác cùng X: mọi đường GET của Hồ sơ HV trả 200, `viewer.chiXemCaCn` đúng, không có SĐT PH.
- Cùng GV đó: 12 đường ghi tiêu biểu (điểm, vi phạm, Case, PA, nhận xét, lộ trình, chuyển lớp, trạng thái, bình luận Case, tải tệp, xoá HV, giao việc) đều 403.
- HV chi nhánh Y: 403 ở mọi đường; tìm không ra.
- Trước / sau: danh sách HV, Case, SOS, Công việc, chuông, Lưu trữ của GV đó không đổi một dòng.
- Người chỉ có vai BPXL, TVV: không đổi.

## Việc 5 · Thả cảm xúc bình luận (N360, khung `cx`)

**Dữ liệu.** `shared/domain/camXuc.ts`: `CAM_XUC = [['dong_y','👍','Đồng ý'],['thich','❤️','Thích'],['vui','😄','Vui'],['chuc_mung','🎉','Chúc mừng'],['cam_on','🙏','Cảm ơn']]`. Bảng mới:

```sql
CREATE TABLE IF NOT EXISTS viec_binh_luan_cam_xuc (
  binh_luan_id INTEGER NOT NULL REFERENCES viec_binh_luan(id),
  nguoi_id INTEGER NOT NULL REFERENCES users(id),
  loai TEXT NOT NULL, luc TEXT NOT NULL,
  PRIMARY KEY (binh_luan_id, nguoi_id, loai)
);
```

Nơi xoá cứng / đóng chi nhánh / hoàn tác `viec_binh_luan` phải kèm bảng này: `xoaKetThucLop.ts:131`, `hoanTacHuy.ts:43`, `dongChiNhanh.ts:106` (tìm thêm bằng `grep -rn viec_binh_luan server/src`).

**API.** `PUT /binh-luan/:id/cam-xuc/:loai` `{ bat: boolean }` → `CamXuc[]` của bình luận đó. Bật / tắt rõ ràng nên gửi hai lần vẫn đúng. Cổng = `congBinhLuan` của việc; người `chiDoc` 403; bình luận đã xoá 404; `loai` lạ 400. Có chuông cho người viết bình luận (N393, thay "không chuông"), không thêm vào Theo dõi, không nhật ký.

`DongBinhLuan` thêm `camXuc: { loai: string; n: number; toi: boolean; ten: string[] }[]`, đọc bằng **một** câu cho cả danh sách, thứ tự theo `CAM_XUC`, chỉ loại có người thả.

**Web** (`BinhLuanViec.tsx`): theo khung. Hàng dưới bình luận: ô cảm xúc có số, rồi nút mặt cười, rồi "Trả lời". Bấm mặt cười mở dải năm ô ngay tại đó; chọn xong dải đóng. Rê hoặc focus vào ô thấy tên (bạn đứng cuối là "bạn"), bấm lại để bỏ, về 0 thì ô mất. Hiện ngay khi bấm, lưu hỏng thì trả lại và báo lỗi. Esc / bấm ra ngoài đóng dải. Bàn phím dùng được cả dải; mỗi nút có `aria-label` "Đồng ý, 3 người" và `aria-pressed`. Không có emoji nào khác được thêm vào giao diện.

Phép kiểm: hai người thả cùng loại ra 2; một người bấm hai lần vẫn 1; tắt về 0; người không xem được việc 403; xoá lớp rồi Hoàn tác thì cảm xúc còn; số câu của `GET /binh-luan/…` tăng đúng 1 dù có 1 hay 30 bình luận.

## Việc 6 · Ảnh đại diện (N369, khung `anh`)

**Dữ liệu.** `users.anh` và `users.anh_truoc` (TEXT, khoá trong kho tệp `khoTepHienTai()`). Khoá = `anh-nguoi/<userId>/<ngẫu nhiên 16 byte hex>.webp|jpg|png`.

**API** (chỉ người đang đăng nhập, chỉ ảnh của chính mình; không nhận `userId` từ web):

| Đường | Việc |
|---|---|
| `GET /anh-nguoi` | `{ [userId]: tên tệp }` của tài khoản đang dùng có ảnh; một câu |
| `GET /anh-nguoi/:userId/:tep` | trả ảnh; `:tep` phải đúng bằng ảnh hiện tại của người đó, không thì 404 |
| `PUT /me/anh` | thân `image/webp`, `image/jpeg`, `image/png`; `anh_truoc = anh`, `anh = mới`; xoá tệp `anh_truoc` cũ |
| `DELETE /me/anh` | `anh_truoc = anh`, `anh = null` |
| `POST /me/anh/hoan-tac` | đổi chỗ `anh` và `anh_truoc` |

Kiểm ở máy chủ: trần 300 KB; nhận dạng bằng byte đầu tệp, không tin `Content-Type` gửi lên; SVG và loại khác 400. Khi trả: `Content-Type` theo loại đã nhận dạng, `X-Content-Type-Options: nosniff`, `Cache-Control: private, max-age=31536000, immutable`. Xoá tệp cũ đi qua `ghiNhanViecNenKhoTep`. Xoá tài khoản mềm: ảnh giữ, khôi phục thì còn.

**Web.** `web/src/ui/AnhNguoi.tsx`: `<AnhNguoi id ten co={24|28|40|72} />`. Có ảnh thì `<img alt="">`, không có hoặc ảnh hỏng thì vòng chữ đầu của hai từ cuối ("Lê Thu Hà" → TH). Danh sách ảnh lấy một lần cho cả app qua `useApi('/anh-nguoi')`. Bỏ ba bản tự tính chữ đầu ở `BinhLuanViec.tsx:45`, `DanhSachViec.tsx:116` (nếu đang vẽ người dùng), `Header.tsx:186`. Chữ đầu của **HV** giữ nguyên, HV không có ảnh.

Hiện ở: nút và menu Tài khoản đầu trang · Hồ sơ cá nhân · Phụ trách, Theo dõi trong panel việc (mọi loại việc, một khung K8) · danh sách gõ @ · bình luận. Không thêm nơi khác trong đợt này.

Đổi ảnh: Hồ sơ cá nhân có "Đổi ảnh" · "Bỏ ảnh"; menu Tài khoản có "Đổi ảnh". Chọn tệp xong mở hộp "Ảnh đại diện": kéo chỉnh trong khung tròn, thanh "Phóng to", "Chọn ảnh khác", "Lưu". Cắt ngay trên máy bằng canvas ra 256 × 256 WebP (trình duyệt không xuất được WebP thì JPEG), nên không cần thư viện ảnh ở máy chủ. Ảnh gốc tới 15 MB, mọi loại trình duyệt đọc được; đọc không được thì báo "Không mở được ảnh này." và giữ ảnh cũ. Lưu xong: "Đã đổi ảnh · Hoàn tác". Kéo và phóng to dùng được bằng bàn phím (phím mũi tên, thanh trượt).

Phép kiểm: tệp `.svg` hoặc HTML đổi đuôi thành `.png` 400; 301 KB 400; đổi hai lần thì chỉ còn hai tệp trong kho; Hoàn tác về ảnh trước; sửa `userId` trong đường dẫn không đổi được ảnh người khác; ảnh cũ sau khi đổi trả 404.

## Tốc độ + compute (K18)

- `GET /binh-luan/…`: +1 câu, không theo số bình luận.
- `/hoc-vien-lop`: +0 câu (gộp), hồ sơ lớp: +1 câu, chỉ với GV của lớp.
- Ô tìm: +1 câu, chỉ GV, trần 6 dòng. Đo bằng `EXPLAIN QUERY PLAN`, không quét bảng `students` cả hệ thống.
- `/anh-nguoi`: 1 request mỗi lần mở app, 1 câu. Ảnh lưu ở trình duyệt một năm.
- `/my-work`, chuông: không đổi số câu (ghi số đo trước / sau).
- Đường mới có trần ở `server/src/tests/tocDoDuong.ts`.

## Thứ tự và cách kiểm

1. Việc 1 → 2 → 3 → 5 → 6 → 4. Mỗi việc một commit, phép kiểm của việc đó xanh. Trong lúc code chỉ chạy phép kiểm của tệp đang sửa; mỗi lúc một lệnh nặng (`tsc`, `vite build`, bộ phép kiểm); RAM trống dưới 1 GB thì chờ.
2. Cuối đợt, trước check: skill `nguoi-dung-bam-thu` MỘT lượt, 12–15 tình huống, ≤ 30 phút, vai GV, GVCN, GV vừa thôi lớp, Admin, Head, TVV. Bắt buộc có: Admin đổi người viết Báo cáo PH rồi người đó viết · GV tìm HV lớp khác, mở, bấm mọi mục · GV thôi lớp mở lớp cũ · hai người cùng thả cảm xúc · đổi ảnh, Hoàn tác, bỏ ảnh · mất mạng lúc thả cảm xúc và lúc lưu ảnh.
3. `kiem.mjs --tu 1280 --bo 63,19` trên tệp vừa sửa. Ảnh cả màn 1440, nền tối và sáng, đặt cạnh khung v59; thêm 1280 cho trang Học viên và Hồ sơ lớp.
4. Nhắn PTA xin lượt, rồi mới `npm run check` đầy đủ sau khi gộp main. Đạt = EXIT 0 và đủ các bước kiem-*.
5. PTA chạy `/security-review` (Việc 4, 6) và `/code-review high` trước khi xin gộp. Chủ SP duyệt ảnh trước merge (K12).

**Bàn giao:** `docs/superpowers/specs/2026-12-23-tai-khoan-binh-luan/ban-giao-dot-14.md` (việc xong, danh sách đường GET đã bật ở Việc 4, "Cần chủ SP quyết", số đo) và `khop-khac-dot-14.md` (bảng khung → thành phần → ảnh, bảng thao tác TRƯỚC → SAU, bảng `mã câu | trả lời | phép kiểm` K19). Không commit ảnh, không ghi tên thật HV.
