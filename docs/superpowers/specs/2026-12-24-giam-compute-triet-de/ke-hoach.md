# Đợt 28 · Giảm compute tối đa (N437)

Nối tiếp `../2026-12-23-giam-compute/` (Đợt 19, 20, 21). Chủ SP 24/12: "Tiếp tục rà soát tất cả log trong 24h qua, lên kế hoạch chi tiết GIẢM COMPUTE FUNCTION TỐI ĐA, TRIỆT ĐỂ, KHÔNG THỂ GIẢM ĐƯỢC NỮA THÌ THÔI".

**Trạng thái:** chủ SP cho chạy 24/12 22:10 (N441). 28a giao cloud ngay; 28b, 28c theo thứ tự ở mục 3, không hỏi lại.

## 1. Kết quả rà log

Log 23/12 20:43 đến 24/12 20:41 là của **bản 18/12**, chưa có Đợt 19, 20, 21.

| | Giây một ngày | Credit một ngày |
|---|---|---|
| Bản trong log (9.104 lượt gọi) | 2.946 | 8,2 |
| Main hiện nay (đã có Đợt 19–21) | ≈ 1.850 | ≈ 5,1 |
| Sau Đợt 28 | ≈ 1.100 (từ 1.000 đến 1.250) | ≈ 3,1 |
| Đáy, nếu người dùng mở và lưu nhiều như nay | ≈ 360 | ≈ 1 |

10 credit một GB-giờ, bộ nhớ hàm 1.024 MB. Chỉ dòng đầu là số đo thật. Ba dòng dưới là **ước**: lấy từng lượt trong log, tính lại theo số lượt mạng đo trên bản chép (11,5 ms một lượt, khớp với log). Ước cũ "2 đến 3 credit sau Đợt 21" thấp hơn vì bỏ sót phần quét nền.

Đáy = 9.100 lượt × khoảng 40 ms (hai lượt mạng và phần tính). Từ 1.100 s xuống nữa thì chỉ còn cách cho người dùng thấy số cũ hoặc bớt tính năng; xem mục 7.

**Những thứ đã loại trừ**
- Không có câu database nào chậm riêng. Đo từng câu trên bản chép thật: câu nặng nhất 19 ms. Thời gian mất ở số lượt đi về, không ở câu chậm.
- Máy chủ và database đã cùng một vùng (Ohio).
- Lỗi 500 ở danh sách theo dõi (70 lượt trong log) chỉ có ở bản 18/12; main trả 200 với ba tài khoản thử.

## 2. Còn tốn ở đâu (main hiện nay)

| Khoản | Giây một ngày | Bớt được | Việc |
|---|---|---|---|
| Mở trang lần đầu còn 11 đến 60 lượt mạng | ≈ 1.000 | ≈ 330 | 1, 5 |
| Lưu đi từng câu | ≈ 350 | ≈ 160 | 2, 4 |
| Quét nền trong lúc mở trang | ≈ 170 | ≈ 150 | 3 |
| Phần máy tính và gói dữ liệu của Tổng quan, "Tất cả" | ≈ 150 | ≈ 40 | 7 |
| Lời gọi nhỏ lúc mở app | ≈ 157 | ≈ 30 | 6 |
| Khởi động lạnh (124 lần) | ≈ 85 | ≈ 30 | 7 |

Từng đường, mở trang (giây một ngày; cột cuối chưa trừ phần quét nền):

| Đường | Lượt | Bản 18/12 | Main | Sau Việc 1 + 5 | Lượt mạng khi mở lần đầu |
|---|---|---|---|---|---|
| `/my-work` | 712 | 638 | 361 | 314 | 22 |
| `/hoc-vien-lop` | 236 | 266 | 120 | 113 | 12 |
| `/classes/#/ho-so` | 709 | 436 | 100 | 64 | 15 |
| `/students/#` | 251 | 148 | 52 | 19 | 20 |
| `/students/#/y-thuc` | 249 | 56 | 51 | 15 | 25 |
| `/tong-quan/v5` | 42 | 71 | 40 | 27 | 60 |
| `/cases/#` | 278 | 108 | 40 | 16 | 15 |
| `/classes/#/roster` | 183 | 46 | 37 | 11 | 26 |
| `cham` · `/attempts/#` · `diem-theo-luot/#` | | | 78 | 43 | 13 · 24 · 20 |
| `viec-theo-em` · `theo-vai` · `da-xong` · `lich-test` | | | 88 | 67 | 26 · 22 · 24 · 20 |
| `y-thuc/bao-ph` · `bai-tren-lop` · `giao-viec/bao_ph` · lớp `y-thuc` · `mgmt-tasks` | | | 70 | 34 | 11 đến 31 |

## 3. Chia phiên

| PR | Gồm | Bớt | Chạy khi nào | Chạy ở đâu |
|---|---|---|---|---|
| **28a** | Việc 1 khuôn chung · Việc 2 lưu gửi gộp | ≈ 250 s | Ngay, không trùng tệp với N434 | Cloud |
| **28b** | Việc 3 quét nền · Việc 4 hai lần lưu còn lại · Việc 5 đọc trước | ≈ 380 s | Sau khi N434 **và** 28a vào main | Cloud |
| **28c** | Việc 6 mở app · Việc 7 lạnh và phần tính | ≈ 100 s | Cùng lúc với 28b | Cloud |

N434 đang sửa `duyet/yeuCau.ts`, `duyet/loaiYeuCau.ts`, `worklist/mywork.ts`, `worklist/hoanThanh.ts`, `worklist/giaoViec.ts`, `routes/index.ts`, nên 28b phải đợi. 28b và 28c: trước khi giao PTA đo lại tệp trùng bằng `git merge-tree`.

Model: Opus 5.6; effort high cho 28a, 28b, medium cho 28c (N441). Phương án B: Sonnet 5.6, effort high, chỉ cho 28c; 28a và 28b đụng giao dịch ghi và lượt quét, giữ Opus.

Mỗi PR đứng được một mình: xong thì check trên cloud, PTA đo lại trên bản chép thật ở máy, đạt thì PTA gộp và báo chủ SP một dòng (N439, N441). Bản chép thật không lên cloud.

## 4. Luật chung cho cả đợt

- **Kết quả trả về không đổi một chữ.** Mỗi đường đụng tới: gọi bản trước và bản sau trên cùng bản dữ liệu, so JSON từng ký tự, đủ các vai (`tests/prDot20.tests.ts` có mẫu).
- **Lần lưu: database sau khi lưu giống hệt.** So cả bảng trước / sau như `do-ghi/` và `prDot21a.tests.ts`, kể cả lúc lỗi giữa chừng, 409 và hai người lưu cùng lúc.
- Không bớt câu kiểm quyền, câu so "người khác vừa sửa", dòng lịch sử, dòng hoàn tác. Chỉ đổi **cách gửi**, không đổi câu nào được hỏi.
- Không nhớ kết quả giữa hai lượt gọi. Chỉ nhớ câu hỏi và tham số.
- Công tắc tắt gấp cũ còn nguyên tác dụng: `NHO_CAU=0`, `GHI_GOP=0`, `DOC_THANG=0`, `DOC_KET_NOI=1`. Mỗi PR chạy phép so với từng công tắc bật và tắt.
- Số lượt mạng đo bằng Turso giả (`server/src/tests/hranaGia.ts`), đặt trần trong phép kiểm mới. Tin số lượt mạng, không tin mili giây trên Windows.
- Trần cũ ở `server/src/tests/tocDoDuong.ts` không được nâng; đường nào giảm thì hạ trần theo.
- Skill: `karpathy-guidelines`, `ponytail` full. Không có màn mới, không cần mockup.

**Đọc trước:** `CLAUDE.md`, `ban-giao-dot-20.md`, `ban-giao-dot-20b.md`, `ban-giao-dot-21a.md` ở thư mục `../2026-12-23-giam-compute/`; phần đầu của `server/src/platform/{nhoCau,giaoDichGop,docTurso}.ts`; `docTruoc`, `ghiGop`, `docKhiMo`, `docTruocGhi`, `motLanTinh` trong `server/src/db.ts`. Số dòng dưới đây lấy ở main `b2fd5b9da`; tìm theo tên hàm.

## 5. PR 28a

### Việc 1 · Khuôn câu đọc dùng chung giữa người cùng vai

**Hiện nay:** máy chủ nhớ danh sách câu của trang theo từng người. Người thứ ba cùng vai mở lần đầu vẫn đi từng câu.

**Tệp:** `server/src/platform/nhoCau.ts` (`moNhoCau`, `cungKhuon`, `cauTheoKhuon`). Phép kiểm: `server/src/tests/prDot28a.tests.ts`, đăng ký ở `run.ts`.

**Làm:**
1. `moNhoCau` nhận thêm `chung?: { uid: number; vai: string }`; `auth.ts` `attachPrincipal` truyền `principal.userId` và `roleKeys` đã sắp xếp.
2. Khoá chung = băm của địa chỉ đã thay số bằng `:id`, `vai`, ngày nghiệp vụ. Giữ hai trang gần nhất của **hai người khác nhau**.
3. Thứ tự tìm danh sách: của chính người đó → khuôn theo số của chính người đó → khuôn chung. Khuôn chung coi mã người (`uid`) như một số trong địa chỉ, để tham số "của tôi" đổi sang người đang mở.
4. Câu nào không giống nhau ở cả hai người thì không gửi trước.

**Vì sao an toàn:** danh sách chỉ quyết định câu nào **gửi sớm**. Trang chỉ nhận dòng của đúng câu và tham số nó tự hỏi sau khi kiểm quyền. Danh sách sai thì thừa câu, không lộ dữ liệu.

**Phép kiểm viết trước:**
- Ba người GVCN khác lớp: người thứ ba mở lần đầu, số lượt mạng giảm; JSON giống bản `NHO_CAU=0`.
- Người khác vai, khác ngày: không dùng khuôn của nhau.
- Người chỉ thấy chi nhánh A mở sau hai người chi nhánh B: JSON không có dòng nào của B.
- Trong bộ nhớ và log không có mã phiên; số khoá không vượt `TOI_DA_KHOA`.

**Đã thử ở máy trên bản chép** (lượt mạng, người thứ ba): `/my-work` 21 → 18 · `da-xong` 24 → 17 · `y-thuc` HV 19 → 9 · `bai-tren-lop` 11 → 7 · `diem-theo-luot` 11 → 6 · `viec-theo-em` 19 → 15 · `roster` 29 → 25. `ho-so`, `hoc-vien-lop` không đổi, để Việc 5.

### Việc 2 · Lưu gửi gộp

**Hiện nay:** chỉ bốn lần lưu đi `ghiGop` (điểm, phân công GV, chuyển lớp, hoàn tác lệnh). Các lần khác giữ giao dịch mở và đợi từng câu.

**Cách làm:** như `saveScore` (`fasttrack/attempts.ts:2497`): bọc hàm bằng `ghiGop`, câu đọc trước giao dịch vào `docTruocGhi`, câu đọc sau khi giữ khoá vào `docKhiMo`. Không dời câu đọc nào từ trong giao dịch ra ngoài.

| Thứ tự | Lần lưu | Hàm | Lượt mạng nay → đích |
|---|---|---|---|
| 2a | Báo cáo PH, 650 lượt, 127 s | `classes/baoCaoPh.ts` `luuBaoCaoPh` | 14 → 5 |
| 2b | Xếp lịch Test | `keHoachSvc.luuLichKemGhiChu` + `luuDot` | 20 → 6 |
| 2c | Bước tiếp | `loTrinh/buocTiep.ts` `chonBuocTiepCoHoanTac` | 12 → 4 |
| 2d | Xác nhận phương án | `cases/sosAuto.ts` `xacNhanPaQuyChe` | 11 → 3 |
| 2e | Sửa Case | `cases/cases.ts` `suaCase` | 8 → 2 |
| 2f | Ghi kết quả phương án | `cases/cases.ts` `updateResult` | 6 → 2 |
| 2g | Trạng thái HV · chuyển lớp · bàn giao môn · vi phạm nhiều HV · việc giao tay | `trangThaiHv.ts` `doiTrangThai`, `banGiaoSvc.ghiMon`, `updateMgmtTask`… | 5–10 → 2–4 |

Mỗi dòng một commit. Dòng nào lên đích phải đổi luật hoặc thứ tự ghi thì **dừng ở mức gộp được**, ghi số thật vào bàn giao.

**Riêng Báo cáo PH:** giữ nhịp tự lưu 1,5 giây ở web. Kéo dài chỉ thêm 18 giây một ngày mà tăng nguy cơ mất chữ đang gõ.

**Phép kiểm viết trước** (mỗi dòng của bảng, `prDot28a.tests.ts`):
- Database sau khi lưu giống hệt khi `GHI_GOP=0` và khi bật; phản hồi giống hệt.
- Hai người lưu cùng ô: người sau nhận 409, chữ người trước còn.
- Mất kết nối ở từng chỗ giữa giao dịch: hoặc lưu đủ, hoặc không lưu gì; web nhận lỗi, không báo "Đã lưu".
- Trần lượt mạng theo cột đích.

Lợi thêm: 215 lượt trong log phải làm lại vì mất kết nối; ít lượt mạng hơn thì ít chỗ đứt hơn.

## 6. PR 28b và 28c

### Việc 3 (28b) · Quét nền đi một lượt

**Hiện nay:** sau mỗi lần có người lưu (cách ≥ 15 s) hoặc ≥ 60 s, người mở trang kế tiếp phải gánh lượt quét: thẻ quá hạn, lệnh chuyển lớp tới ngày, lịch dời quá hạn. Mỗi ngày 796 lượt mở trang dính. Dù không có gì phải làm, `/my-work` vẫn đi thêm 25 lượt mạng (GVCN 88 → 322 ms, Head 187 → 606 ms).

**Tệp:** `platform/mocHeThong.ts` (`quetTheoMoc`), `duyet/yeuCau.ts` (`quetThat`), `classes/lenhChuyen.ts` (`quetLenhDenHan`), `worklist/mywork.ts` (`quet:doi-qua-han`), nơi gọi ở `routes/index.ts`.

**Làm:**
1. `quetGop(khoa: KhoaQuet[], homNay)`: một câu `UPDATE moc_he_thong … WHERE khoa IN (…) AND <điều kiện cũ> RETURNING khoa`, nhận lượt cho mọi mốc mà trang đó sẽ quét. Trang chỉ quét lệnh thì chỉ nhận mốc lệnh.
2. Tách phần **đọc** của mỗi lượt quét thành hàm riêng, khai cả vào một `docTruoc`, kèm câu đọc đầu của trang.
3. Không có dòng nào phải xử lý: dừng ở đó. Có thì chạy đúng đoạn ghi cũ, đọc lại trong giao dịch như cũ.
4. Lượt nào lỗi thì chỉ mốc của lượt đó về NULL. Không bỏ lượt quét nào, không đổi 15 s và 60 s, không chuyển sang hàm hẹn giờ (việc sẽ hiện trễ).

**Đích:** thêm nhiều nhất 2 lượt mạng (nay 25).

**Phép kiểm viết trước** (`prDot28b.tests.ts`):
- Không có gì tới hạn: 0 câu ghi ngoài mốc, trần 2 lượt.
- Từng ca có việc (thẻ quá hạn từng loại, lệnh chuyển lớp thứ Hai, hẹn bắt đầu, hẹn quay lại, lịch dời hết hạn, đợt vi phạm hết hạn, lớp trống) và ca trộn: database giống bản cũ.
- Hai lượt mở trang cùng lúc: chỉ một lượt quét. Một lượt quét lỗi: mốc khác không mất.
- Sang ngày: lượt mở đầu tiên của ngày quét ngay.

### Việc 4 (28b) · Hai lần lưu còn lại

`worklist/hoanThanh.ts` `hoanThanhViec` (7 → 2) và `suaKhoiChu` (7 → 3), cách làm và phép kiểm như Việc 2. Tách ra vì N434 đang sửa tệp này.

### Việc 5 (28b) · Đọc trước cho trang mở lần đầu

Đo lại sau Việc 1 trước khi làm; đường nào đã ≤ 7 lượt thì bỏ qua. Cách làm có sẵn: `docTruoc` ở đầu hàm như `students/profile.ts:559`, hàm tính nặng thì bọc `motLanTinh`.

| Thứ tự | Đường | Lượt nay → đích |
|---|---|---|
| 5a | `/my-work`, `da-xong`, `theo-vai`, `viec-theo-em` | 22–26 → 6 |
| 5b | `/students/#`, `y-thuc` HV, `bai-tren-lop`, `y-thuc/bao-ph`, `giao-viec/bao_ph` | 11–25 → 6 |
| 5c | `ho-so`, `roster`, `cham`, `diem-theo-luot/#`, lớp `y-thuc` | 13–31 → 6 |
| 5d | `/cases/#`, `/attempts/#`, `lich-test`, `mgmt-tasks` | 14–24 → 6 |
| 5e | `/tong-quan/v5`, `hoc-vien-lop`, `tvv/em`, `nguoi-chon` | 12–60 → 8 |

`da-xong` làm sớm: từ N377 "Tất cả" là mặc định nên main gọi đường này mỗi lần mở Công việc, log cũ chưa thấy hết.

**Phép kiểm:** JSON giống hệt theo từng vai; trần lượt mạng mỗi đường; số câu không tăng quá 10 %.

### Việc 6 (28c) · Bớt lời gọi nhỏ lúc mở app

**Hiện nay:** mở app gọi riêng phiên, ảnh người, số chờ duyệt, danh sách chờ duyệt, chi nhánh. Trong log có 651 chùm lời gọi nhỏ cách nhau dưới 0,3 s; gộp hết mỗi chùm thành một thì bớt khoảng 830 lượt gọi, nhưng chỉ khoảng 25 đến 30 giây.

**Làm:**
1. `GET /demo/session` trả kèm số chờ duyệt, chi nhánh và phiên bản danh sách tuần; web nạp vào bản lưu của `useApi` cho `/yeu-cau/dem?cuaToi=1` và `/ref/branches`. Tệp: `routes/index.ts` (`/demo/session`), `web/src/lib/{session.tsx,useApi.ts}`.
2. Tệp đính kèm của Case (`duongBangChungCase`, `web/src/modules/cases/CasePanel.tsx`) đi kèm trong `/cases/#`, web không gọi riêng. Chỗ khác dùng `BangChung`, `HangAnh` giữ nguyên.
3. Không gộp trang nặng vào lời gọi mở app: máy chủ chạy tuần tự nên phần nhanh sẽ phải đợi phần chậm.

**Phép kiểm:** đổi vai hoặc tài khoản thì không thấy số của người trước; duyệt xong thì số chờ duyệt đổi ngay; tệp đính kèm vừa thêm hiện ngay. Mở bằng trình duyệt một lần, đếm lời gọi trước / sau.

### Việc 7 (28c) · Khởi động lạnh và phần tính

1. `xlsx`, `nodemailer`, `web-push` nạp khi cần, không nạp lúc hàm vừa dậy (`ops/dongChiNhanh.ts`, `platform/guiThu.ts`, `platform/dayTin.ts`). Đo thời gian nạp trước / sau; không nhanh hơn 20 ms thì bỏ.
2. Lượt gọi đầu của hàm lạnh đi 12 câu thay vì 3: gom vào một lượt.
3. Tổng quan Quản trị (506 ms tính) và "Tất cả" của Quản trị (328 ms tính): đo hồ sơ CPU, sửa hai chỗ nóng nhất đã thấy là so tên lớp (`shared/domain/tenLop.ts` `tachDuoi` dựng biểu thức mới mỗi lần so) và đọc lượt test dùng chung (`worklist/danhGia.ts` `studentsInScope`).

Đã thử và bỏ: thu gọn mã gói hàm, nhớ sẵn mã đã dịch. Cả hai không nhanh hơn trong sai số đo.

## 7. Không làm

| Ý | Vì sao |
|---|---|
| "Không đổi thì không gửi lại" (Việc 4 cũ của Đợt 21) | Tính lại trên log này: sau Đợt 28 chỉ bớt thêm ≈ 78 s một ngày, mà có bốn chỗ dễ hiện số cũ (`ban-giao-dot-21c.md`). Chủ SP đã quyết chờ log mới, ngưỡng 400 s |
| Nhớ kết quả vài phút trên máy chủ | Người dùng thấy số cũ sau khi người khác lưu |
| Kéo dài nhịp tự lưu Báo cáo PH | Bớt 18 s, dễ mất chữ |
| Edge Function, bản sao database trong hàm, máy chủ chạy liên tục, hạ bộ nhớ | Lý do ở `ke-hoach-toi-da.md` mục "Không làm" |

Sau Đợt 28, phần còn lại là: câu sau cần kết quả câu trước, phần tính thật, và số lần người dùng mở và lưu. Bớt nữa thì phải đánh đổi dữ liệu mới hoặc tính năng, nên dừng ở đây.

## 8. Tốc độ + compute (K18)

Không thêm lời gọi nào. Đường đo trước / sau trong mô tả PR: 28a các lần lưu ở bảng Việc 2; 28b các đường ở bảng Việc 5 cùng `/my-work` có và không có lượt quét; 28c số lời gọi khi mở app, thời gian lạnh, `/tong-quan/v5`. PTA đo lại trên bản chép thật bằng `scripts/do-turso-gia.mjs` trước khi trình duyệt.

Bấm thử: ghi vào `ban-giao-dot-28{a,b,c}.md` mục "Để bấm thử cuối" (N399). Nhìn từ màn hình không có gì khác, chỉ mở và lưu nhanh hơn.

## 9. Lời giao

**28a** (dán vào phiên cloud, Opus 5.6, effort high):

> Làm PR 28a theo `docs/superpowers/specs/2026-12-24-giam-compute-triet-de/ke-hoach.md`: đọc mục 1–5, làm Việc 1 rồi Việc 2 (2a → 2g), mỗi việc một commit, phép kiểm viết trước. Nhánh `claude/dot-28a-luu-gop` từ `origin/main` mới nhất. Không sửa `duyet/yeuCau.ts`, `duyet/loaiYeuCau.ts`, `worklist/mywork.ts`, `worklist/hoanThanh.ts`, `worklist/giaoViec.ts`, `yThuc/*`: phiên khác đang giữ. Xong thì gộp main, `npm run check` đầy đủ (EXIT 0 và mọi kiem-*), viết `ban-giao-dot-28a.md` cùng thư mục, mở PR nháp có bảng lượt mạng trước / sau. Không gộp, không deploy. Chỗ nào không rõ thì chọn cách ít đổi nhất và ghi vào mục "Chờ PTA".

**28b** (Opus 5.6, effort high):

> Làm PR 28b theo `docs/superpowers/specs/2026-12-24-giam-compute-triet-de/ke-hoach.md`: đọc mục 1–6, làm Việc 3, 4, 5 (5a → 5e), mỗi việc một commit, phép kiểm viết trước. Nhánh `claude/dot-28b-quet-nen` từ `origin/main` mới nhất (đã có N434 và 28a). Đo lại số lượt trước khi sửa từng đường, đường nào đã ≤ 7 thì bỏ qua. `da-xong` làm sớm. Dùng lại khuôn chung của 28a, không viết khuôn mới. Không sửa tệp của 28c: `web/src/lib/session.tsx`, `useApi.ts`, `CasePanel.tsx`, `shared/domain/tenLop.ts`, `ops/dongChiNhanh.ts`, `platform/guiThu.ts`, `platform/dayTin.ts`. Kết quả từng vai phải giống hệt trước. Xong thì gộp main, check đầy đủ, viết `ban-giao-dot-28b.md`, mở PR nháp có bảng lượt mạng trước / sau. Không gộp, không deploy. Không rõ thì chọn cách ít đổi nhất và ghi "Chờ PTA".

**28c** (Opus 5.6, effort medium; phương án B Sonnet 5.6, high):

> Làm PR 28c theo cùng kế hoạch: Việc 6 và Việc 7, mỗi việc một commit, phép kiểm viết trước. Nhánh `claude/dot-28c-mo-app` từ `origin/main` mới nhất (đã có 28a). Trong `routes/index.ts` chỉ sửa `/demo/session` và `/cases/#`; `worklist/danhGia.ts` chỉ sửa `studentsInScope`. Chỗ nào đo không nhanh hơn 20 ms thì bỏ, ghi số vào bàn giao. Đổi vai, đổi tài khoản không được thấy số của người trước. Xong thì gộp main, check đầy đủ, viết `ban-giao-dot-28c.md`, mở PR nháp có số lời gọi mở app và thời gian lạnh trước / sau. Không gộp, không deploy. Không rõ thì chọn cách ít đổi nhất và ghi "Chờ PTA".
