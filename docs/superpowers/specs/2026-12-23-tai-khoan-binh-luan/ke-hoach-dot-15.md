# Kế hoạch Đợt 15 · Đăng ký, quên mật khẩu bằng mã; thư nhắc việc thứ Hai

> **Cho session code:** `karpathy-guidelines`, `ponytail` (full cho máy chủ, lite cho giao diện), `superpowers:test-driven-development` cho Việc 1, 2, 3, 5. Việc giao diện gọi `thiet-ke` đầu tiên (loại B, mockup đã duyệt nên vào thẳng bước 5). Đọc N361, N368, N370 trong `plan.md` (`grep -nE "^\| N(361|368|370) " plan.md`) trước khi viết dòng code nào.

**Mục tiêu:** người của trung tâm tự đăng ký và tự lấy lại mật khẩu, không ai phải duyệt; sáng thứ Hai mỗi người nhận một thư liệt kê việc quá hạn và việc đến hạn trong tuần.

**Khung:** `thiet-ke/v59/tai-khoan-binh-luan.html`, chủ SP duyệt 23/12 ("Duyệt bản vẽ"). Đợt này dùng các mục `dk`, `qmk`, `thu`. Mục `anh`, `cx`, `cu` là của Đợt 14.

**Nền:** `origin/main`. Opus 5.6 · high. Phương án B: Sonnet 5.6 · high. Một nhánh, một lượt bấm thử, một check, một PR.

**Phiên chạy cùng lúc:** Đợt 13 và Đợt 14. Đợt 15 không đụng `ProfilePage.tsx`, `Header.tsx`, `permissions.ts`, `binhLuan.ts`, trang Học viên, trang lớp. `schema.sql`, `migrate.ts`, `routes/index.ts`: chỉ thêm khối mới, không dời dòng cũ.

## Luật làm việc

1. Không thêm luật (K1). Chủ SP đã biết và chấp nhận: ai tạo được Gmail đuôi `.pisa@gmail.com` thì tự vào được. Không thêm danh sách email, không thêm bước duyệt.
2. Khoá Gmail do chủ SP tự đặt trên Netlify. Phiên code không xin, không đọc `.env`, không gửi thư thật; máy dev và phép kiểm dùng bộ gửi giả.
3. Mã, mật khẩu, khoá Gmail không bao giờ vào log, phản hồi, nhật ký hay ảnh.
4. Migrate chỉ thêm bảng, chạy lặp được, thử trên bản chép của `D:\Github\pisa-mig\mig.sqlite` (K22).

## Việc 1 · Gửi thư (N368 ②)

Tệp mới `server/src/platform/guiThu.ts`; `server/src/moiTruong.ts`; `package.json`.

- Thư viện `nodemailer`, ghim đúng `10.6.7` (ra 13/12/2026, không phụ thuộc gói nào, Node ≥ 20). **Không** lấy 11.x: ra ngày 22/12, bốn bản trong hai giờ. Kiểu: `@types/nodemailer`. Chạy `npm audit --omit=dev`; có cảnh báo cho bản này thì báo PTA. Kiểm `npm run build` gói được vào hàm Netlify.
- `cauHinhThu(env)` trong `moiTruong.ts`, khuôn `cauHinhDay`: `{ bat, nguoiGui, khoa, gia }` từ `MAIL_USER`, `MAIL_APP_PASSWORD` (bỏ khoảng trắng trong khoá vì Google hiện theo nhóm 4 chữ). `MAIL_GIA=1` chỉ có tác dụng khi không phải bản chính.
- `guiThu({ toi, tieuDe, chu, html }): Promise<void>`: smtp.gmail.com cổng 465, tên người gửi "PISA Tracking", hạn chờ 8 giây cho mỗi bước nối. Thiếu khoá → `HttpError(503, 'Chưa gửi được thư. Báo Quản trị.')`. Gmail báo lỗi → 502 cùng câu "Chưa gửi được thư. Thử lại sau ít phút."; log chỉ ghi mã lỗi, không ghi địa chỉ người nhận hay nội dung.
- Bộ gửi giả giữ thư trong bộ nhớ cho phép kiểm (`thuDaGui()`); máy dev in "đã gửi giả" kèm mã ra log. Nhánh in mã này không được chạy khi `laBanChinh()`; có phép kiểm.
- Trang Tài khoản của Quản trị: khi `bat` sai, một dòng "Chưa gửi được thư: thiếu khoá Gmail" (chỉ Quản trị thấy, máy chủ trả một cờ, không trả giá trị).

## Việc 2 · Mã 6 số

Tệp mới `server/src/platform/maXacNhan.ts`; bảng:

```sql
CREATE TABLE IF NOT EXISTS ma_xac_nhan (
  email_bam TEXT NOT NULL, loai TEXT NOT NULL,          -- 'dang_ky' | 'quen_mk'
  ma_hash TEXT NOT NULL, ma_salt TEXT NOT NULL,
  het_han TEXT NOT NULL, gui_luc TEXT NOT NULL, sai INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (email_bam, loai)
);
```

- `taoMa(loai, email): string`: `crypto.randomInt(0, 1_000_000)` đủ 6 chữ số; băm bằng `hashPassword` sẵn có; ghi đè mã cũ cùng loại. Hạn 10 phút.
- `thuMa(loai, email, ma)`: ném lỗi có `code` để web vẽ đúng trạng thái: `MA_SAI` kèm `con` (số lần còn lại) · `MA_HET_HAN` (quá 10 phút, chưa từng gửi, hoặc đã sai đủ 5 lần). Đúng thì **xoá mã trong cùng giao dịch** với việc tạo tài khoản / đổi mật khẩu.
- Tăng `sai` phải bền dù yêu cầu trả lỗi (không nằm trong giao dịch bị huỷ) và phải tăng TRƯỚC khi so mã, để gửi 20 yêu cầu cùng lúc cũng chỉ thử được 5 lần.
- `gioiHanThu.ts` thêm: `gui_ma_email` 5 lần / 60 phút · `gui_ma_ip` 30 lần / 60 phút · `thu_ma_ip` 60 lần / 15 phút. Hai lần gửi cách nhau ≥ 60 giây theo email (`gui_luc`); máy chủ trả `choGiay` để web đếm "Gửi lại sau 0:42".
- Dòng quá hạn 24 giờ: xoá khi tạo mã mới, như `ghiLanThu` đang làm.
- Gửi thư hỏng: xoá mã vừa tạo và không tính vào giới hạn theo email, người dùng bấm lại được ngay.

Thư: tiêu đề "482913 là mã PISA Tracking của bạn"; thân có mã chữ to và "Mã dùng được trong 10 phút. Không phải bạn yêu cầu thì bỏ qua thư này." Có cả bản chữ thuần.

Phép kiểm: đúng mã, sai mã 1 → còn 4, sai 5 → hết hạn dù lần 6 đúng, quá 10 phút, dùng lại mã đã dùng, mã đăng ký không dùng được cho quên mật khẩu, mã của email A không dùng cho B, gửi lại làm mã cũ hỏng, 20 yêu cầu song song, bảng không chứa mã trần hay email trần.

## Việc 3 · Đăng ký vào ngay (N361, N368 ①, thay bước duyệt)

Máy chủ (`accounts.ts`, `routes/index.ts`):

| Đường | Việc |
|---|---|
| `POST /auth/register/ma` | nhận cả form, kiểm đủ như `register` hôm nay (đuôi email, mật khẩu, họ tên, vai trong `VAI_DANG_KY`, chi nhánh), rồi gửi mã. Không lưu form |
| `POST /auth/register` | nhận form + `ma`; kiểm lại form, `thuMa`, tạo tài khoản, đăng nhập luôn |

- Tạo tài khoản và cấp quyền trong một giao dịch: `approval_state = 'approved'`, `approved_at = now`, `approved_by = NULL`, `grantRole(conn, userId, role, codes)`, `theoDoiVaiBaoPh` cho Head / CX, `setSkills` chỉ khi vai GV, nhật ký `user_registered`. Tách phần chung của `approve` ra dùng lại, không chép.
- Vai chỉ trong `VAI_DANG_KY`: gửi `system_admin`, `branch_director`, `lead_consultant`, `head_tutor` → 400.
- Tạo phiên giống `/auth/login` (huỷ phiên cũ trên máy, cookie `httpOnly`, `secure` ở bản chính). Tách một hàm dùng chung cho ba đường.
- Email đã có tài khoản: 409 `EMAIL_DA_CO`, web vẽ "Email này đã có tài khoản. Đăng nhập hoặc Quên mật khẩu". Không gửi mã.
- Tài khoản cũ `pending` hoặc `declined`: đăng ký lại bằng mã thì vào, cập nhật ngay dòng cũ (họ tên, mật khẩu, vai, chi nhánh), không tạo dòng thứ hai. Tài khoản khoá hoặc đã xoá mềm: 409 "Email này đã bị khoá. Liên hệ Quản trị." Bản chép hiện có 0 tài khoản `pending` / `declined`.
- Bỏ chuông `dang_ky` cho Quản trị (không ai phải duyệt nữa). Chuông cũ để yên.

Web (`WelcomePage.tsx`) theo khung `dk`: ô nhập, "Nhận mã" → "Nhập mã". Đủ 6 số là gửi, dán cả mã được, gõ sai xoá lùi được. "Đổi" về form với mọi thứ đã gõ còn nguyên (kể cả mật khẩu, trong bộ nhớ trang, không ghi `localStorage`). "Gửi lại sau 0:42" rồi thành "Gửi lại mã". Trạng thái sai mã, hết hạn, email đã có đúng khung. Nút hiện / ẩn mật khẩu. Ô kỹ năng chỉ khi vai Giáo viên; đổi vai rồi đổi lại thì kỹ năng đã chọn còn. Bỏ "Ghi chú cho người duyệt". Ô mã: `inputmode="numeric"`, `autocomplete="one-time-code"`, một ô nhập thật (sáu khung chỉ là hình), lỗi đọc bằng `aria-live`.

Quản trị (`AccountsAdmin.tsx`): ẩn khối chờ duyệt khi không còn ai chờ (đang có sẵn thì giữ). Không xoá đường `approve` / `decline` cũ. Vào được sau khi đăng ký thì Quản trị sửa vai, khoá, xoá ở bảng Tài khoản như nay.

## Việc 4 · Quên mật khẩu (N361)

| Đường | Việc |
|---|---|
| `POST /auth/quen-mat-khau/ma` | gửi mã tới email có tài khoản đang dùng |
| `POST /auth/quen-mat-khau/kiem` | kiểm mã, trả `{ ok }` để sang bước mật khẩu mới; **không** xoá mã, có tính lần sai |
| `POST /auth/quen-mat-khau` | email + mã + mật khẩu mới: `thuMa`, đổi mật khẩu, huỷ MỌI phiên của tài khoản, xoá đếm đăng nhập sai, tạo phiên mới |

- Email chưa có tài khoản: "Chưa có tài khoản dùng email này." kèm "Đăng ký" (màn Đăng ký vốn đã nói email nào có tài khoản, nên giấu ở đây chỉ làm người gõ nhầm chờ thư không tới).
- Tài khoản khoá, đã xoá: không gửi mã, "Tài khoản đã bị khoá. Liên hệ Quản trị." `pending` / `declined`: mời đăng ký lại.
- Nhật ký `password_reset` với người làm là chính họ.
- Nút Quản trị đặt lại mật khẩu giữ nguyên.
- Web theo khung `qmk`: "Quên mật khẩu?" cạnh nhãn Mật khẩu, email đã gõ ở màn đăng nhập mang sang; mã; "Mật khẩu mới" + nút hiện; "Lưu và đăng nhập"; "Về đăng nhập" ở mọi bước. Mã hết hạn lúc đang gõ mật khẩu mới thì về bước mã, không mất chữ.
- `HopDangNhapLai` (hết phiên giữa chừng) cũng có "Quên mật khẩu?"; xong thì quay lại đúng trang, chữ đang gõ dở còn.

Phép kiểm: mật khẩu cũ hỏng ngay, máy khác bị đăng xuất, email đang bị khoá do đăng nhập sai nhiều lần vẫn lấy lại được và vào được, tài khoản khoá không vào được bằng đường này, gọi thẳng đường cuối không có mã 400.

## Việc 5 · Thư nhắc 7 giờ sáng thứ Hai (N361, N368 ③, khung `thu`)

Tệp mới `server/src/ops/thuNhacViec.ts`, `netlify/functions/thu-nhac.ts` (khuôn `chot-vang.ts`), `netlify.toml`; bảng:

```sql
CREATE TABLE IF NOT EXISTS thu_nhac (
  user_id INTEGER NOT NULL REFERENCES users(id), tuan TEXT NOT NULL, luc TEXT NOT NULL,
  so_viec INTEGER NOT NULL, PRIMARY KEY (user_id, tuan)
);
```

- `LICH_THU_NHAC = '*/5 0 * * 1'` (UTC) = 07:00 đến 07:55 thứ Hai giờ VN, mười hai lượt (N376). Phép kiểm so hằng với `netlify.toml` như `LICH_CHOT_VANG`.
- Hàm định kỳ của Netlify tối đa 30 giây: mỗi lượt làm cho người chưa có dòng `thu_nhac` tuần này, dừng ở giây 20, lượt sau làm tiếp. Lượt cuối còn người chưa làm thì log số còn lại.
- Người nhận: tài khoản `active`, `approved`, chưa xoá, có vai, email đúng đuôi. Không gửi tới email phụ.
- Việc: `myWork(loadPrincipal(id), { nguoi: 'toi' })`, đúng danh sách "Của tôi" mà người đó thấy trên web. Quá hạn = hạn trước hôm nay; Tuần này = hạn từ thứ Hai tới Chủ nhật; giờ VN. Việc không hạn, việc tuần sau: không đưa vào.
- Không có việc: ghi dòng `so_viec = 0`, không gửi.
- Ghi dòng TRƯỚC khi gửi (giữ chỗ, chạy lặp không gửi hai lần), gửi hỏng thì xoá dòng để lượt sau thử lại. Lỗi của một người không chặn người khác. Thiếu khoá Gmail thì dừng ngay, không giữ chỗ ai.
- Nội dung theo khung: tiêu đề "2 việc quá hạn, 3 việc đến hạn tuần này" (vế bằng 0 thì bỏ); mỗi dòng tên việc · lớp hoặc HV · hạn dd/mm/yy; quá 15 dòng mỗi nhóm thì "và 6 việc nữa"; nút "Mở Công việc" tới `<địa chỉ web>/cong-viec`. Địa chỉ lấy từ biến `URL` Netlify cấp sẵn, đọc ở `moiTruong.ts`; không có thì bỏ nút.
- Tên việc, tên HV, tên lớp phải thoát ký tự HTML; xuống dòng trong tiêu đề thư bị bỏ. Không đưa điểm, lý do, SĐT, nội dung Case vào thư.

Phép kiểm: khớp danh sách "Của tôi" của ba vai (GV, TVV, Head) trên bản chép; ranh giới Chủ nhật / thứ Hai giờ VN; chạy hai lần gửi một thư; lỗi giữa chừng rồi chạy tiếp; tên có `<script>`; người bị khoá không nhận. Đo: thời gian và số câu cho cả 85 tài khoản trên bản chép.

## Việc 6 · Kỹ năng giảng dạy chỉ cho vai GV (N370)

- `AccountsAdmin.tsx` `OKyNang` tại dòng: tài khoản không có vai GV thì ô để trống, không sửa được. Đủ vai có GV thì như nay.
- Máy chủ `accounts.ts:374, 633, 777`: người không có vai GV mà gửi kỹ năng → 400 "Chỉ Giáo viên có kỹ năng giảng dạy."; form Sửa gửi cả vai lẫn kỹ năng thì xét theo vai MỚI. Không gửi trường kỹ năng thì không đụng.
- Kỹ năng đã lưu để yên, không xoá; thêm vai GV thì hiện lại.
- Hồ sơ cá nhân đã đúng ở web, chỉ cần máy chủ (`:633`).

## Tốc độ + compute (K18)

- Đăng ký, quên mật khẩu: mỗi yêu cầu ≤ 10 câu; gửi thư nằm trong yêu cầu, chờ tối đa 8 giây, web hiện nút đang chờ và không gửi hai lần khi bấm hai lần.
- Thư nhắc: chỉ thứ Hai; ghi số câu, thời gian mỗi người; quá 200 ms mỗi người thì báo PTA.
- `/my-work`, chuông, đăng nhập: không đổi số câu.
- Đường mới có trần ở `server/src/tests/tocDoDuong.ts`.

## Thứ tự và cách kiểm

1. Việc 6 → 1 → 2 → 3 → 4 → 5. Mỗi việc một commit, phép kiểm của việc đó xanh. Trong lúc code chỉ chạy phép kiểm của tệp đang sửa; mỗi lúc một lệnh nặng (`tsc`, `vite build`, bộ phép kiểm); RAM trống dưới 1 GB thì chờ.
2. Cuối đợt, trước check: skill `nguoi-dung-bam-thu` MỘT lượt, 10–12 tình huống, ≤ 30 phút, bộ gửi giả. Bắt buộc có: GV đăng ký rồi thấy đúng lớp / chi nhánh · Head đăng ký hai chi nhánh · bấm "Đổi" sửa email rồi nhận mã mới · sai 5 lần · mã hết hạn lúc gõ mật khẩu mới · quên mật khẩu từ hộp đăng nhập lại · dán mã · mất mạng lúc "Nhận mã" · Quản trị khoá người vừa đăng ký · xem thư nhắc của GV, TVV, Head so với trang Công việc.
3. `kiem.mjs --tu 1280 --bo 63,19` trên tệp vừa sửa. Ảnh cả màn 1440, nền tối và sáng, đặt cạnh khung v59; ảnh thư mở ở khổ 600 px và 360 px (thư đọc trên điện thoại).
4. Nhắn PTA xin lượt, rồi mới `npm run check` đầy đủ sau khi gộp main. Đạt = EXIT 0 và đủ các bước kiem-*.
5. PTA chạy `/security-review` và `/code-review high` trước khi xin gộp. Chủ SP duyệt ảnh trước merge (K12).

**Bàn giao:** `docs/superpowers/specs/2026-12-23-tai-khoan-binh-luan/ban-giao-dot-15.md` (việc xong, "Cần chủ SP quyết", số đo, tên hai biến Netlify chủ SP phải đặt) và `khop-khac-dot-15.md` (bảng khung → thành phần → ảnh, bảng thao tác TRƯỚC → SAU, bảng `mã câu | trả lời | phép kiểm` K19). Không commit ảnh, không ghi tên thật HV.

## Kết quả rà của PTA (23/12 chiều, đầu `61dff1da7`)

- `/security-review`: không có lỗ hổng.
- `/code-review high`: hai lỗi, đã gửi phiên `dot-15`. ① `thu_nhac.user_id` chưa có trong `COT_TRO_TAI_KHOAN` nên phép kiểm PR-XOA T1 sẽ đỏ. ② Hướng dẫn của Quản trị, README, TRIEN_KHAI còn dạy bước duyệt đăng ký.
- **Chờ chủ SP:** email đăng nhập của 85 tài khoản đang có phải là hộp thư Gmail thật của đúng người đó. Trước Đợt 15 email chỉ là tên đăng nhập, không ai kiểm hộp thư có thật. Từ Đợt 15, ai giữ hộp thư thì đặt lại được mật khẩu: địa chỉ chưa ai tạo trên Gmail thì người ngoài tạo được rồi vào bằng tài khoản đó, và thư nhắc thứ Hai cũng tới họ. N368 mới chấp nhận người ngoài tự tạo tài khoản MỚI, chưa nói tới tài khoản đang có. Cách kiểm: gửi một thư tới cả 85 địa chỉ, địa chỉ nào Gmail trả về thì sửa ở Tài khoản › Sửa. Quản trị và Head trước.
