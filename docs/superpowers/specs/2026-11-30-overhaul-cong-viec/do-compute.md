# Đo tốc độ + compute — đường cơ sở trước overhaul Công việc (30/11/2026)

Phiên `vai-moi` (Sonnet 5.5 · high, skill `karpathy-guidelines`). **Chỉ đo + đề xuất, không sửa mã sản phẩm.** Số thô: [`do-compute-so-lieu.json`](do-compute-so-lieu.json).

## 0. Tóm tắt (đọc phần này là đủ)

| Điều | Số |
|---|---|
| Bản chính, hàm `api`, 24 h (29/11 19:53 → 30/11 19:44) | **8 880 lần gọi · 2 017 s hàm · 0,56 GB-giờ ≈ 5,6 credit/ngày** (giả định 1 GB, 10 credit/GB-giờ như số 11/11) |
| Trong đó đợt bất thường 30/11 14:20–14:29 | 587 lần · **383 s** (19 %): `GET /students/:id` ×362 + `PATCH /students/:id` ×84 trong 10 phút — **không phải luồng bình thường của web** (xem 5.1). Ngày "thường" ≈ **1 633 s ≈ 4,5 credit** |
| So 21/11 (1 407 s / 4 601 lần, mã 12/11) | khối lượng gấp ~2 (4 601 → 8 880 lần/ngày), **giây mỗi lần gọi giảm** 306 → 227 ms. Tổng tăng vì dùng nhiều hơn, không vì mã chậm đi |
| Mỗi câu SQL tới Turso | **≈ 10 ms** (hồi quy 6 389 GET: `ms ≈ 37 + 10,3 × câu`). Compute ≈ số câu × 10 ms — giảm câu = giảm compute |
| Hai hàm hẹn giờ | **không đáng kể**: `doi-chieu-so` ≈ 500 câu · ~6 s / đêm, `chot-vang` ≤ 75 câu · < 1,5 s / lần (mục 3) |
| 5 việc lớn nhất (ngày thường) | `/my-work` 27 % · `/hoc-vien-lop` 8,9 % · `/classes/:id/ho-so` 7,4 % · `PUT bao-cao-ph` 6,9 % · `GET /classes/:id/cham` 4,2 % |
| Đề xuất top 10 (mục 6) | tổng giảm ước **−550…−700 s/ngày ≈ −35…−40 %** trên cùng khối lượng |

**Đề xuất mục tiêu cho PTA (cùng khối lượng dùng):** GB-s trên 1 000 lần gọi **227 → ≤ 140** (ngày thường 197 → ≤ 125); luồng Head "mở app → Công việc Tất cả → mở lô → lưu một ô → quay về" **17 request / ~760 câu → ≤ 8 request / ≤ 300 câu**.

Phát hiện bất ngờ nhất (đều đo thật, mục 2): (a) lưu **một** ô điểm kéo **142 câu** (PUT 51 + tải lại lưới 12 ×2 + tải lại `/my-work` 67), rồi đổi tab lại tải `/my-work` Tất cả 63 câu nữa; (b) mở app của Head gọi `/tong-quan/v5` **hai lần** (306 + 89 câu trên bản chép) vì chi nhánh mặc định đến sau; (c) bấm chuông tải lại `/my-work` nếu bản đã > 60 s; (d) 333 lần/ngày "stream not found" Turso → cả request chạy lại.

## 1. Cách đo, giả định, giới hạn

1. **Log bản chính** (`D:\Github\netlify-api-24h.txt`, chủ SP gửi): mỗi lần gọi có dòng `[t] METHOD đường ms · N câu, M dòng` + `Duration / Memory / Init Duration`. Gộp theo mã lần gọi (8 880/8 880 khớp). Compute ước = tổng `Duration` × 1 GB (giống cách tính 11/11: 11,53 GB-giờ = 115,3 credit). **Bộ nhớ thật dùng** TB 261 MB (p95 431, max 585) — nếu Netlify tính theo bộ nhớ dùng thật thì chỉ 0,137 GB-giờ; **chưa xác minh** cách Netlify tính → giữ giả định 1 GB (an toàn).
2. **Bản chép dữ liệu thật:** `D:\Github\pisa-mig\mig.sqlite` (26/11 00:49, 85 người dùng · 918 HV · 106 lớp) → chép ra scratchpad, **migrate bằng mã main `bf0db88fc`** (`npm run migrate`, không biến Turso) → đo trên bản chép. Bản chép không có `tasks` (0 dòng) — việc Công việc sinh từ các bảng `viec_*` / nghĩa vụ (232 `viec_bao_ph`, 15 310 nghĩa vụ bài, 2 639 nghĩa vụ việc).
3. **Mỗi đường:** `scripts/do-ban-chep.mjs` (HTTP thật, phiên từng người, ghi câu + dòng + ms). **`ms` cục bộ chỉ là CPU máy chủ** (SQLite trong tiến trình, không có vòng mạng) — thời gian bản chính = CPU + ~10 ms × câu. Số **câu và dòng** là số mang sang bản chính được; `ms` bản chính lấy từ log 24 h.
4. **Luồng người dùng:** chạy web thật (Vite `docompute.localhost:5130` → API `:4130` trên bản chép), bấm bằng trình duyệt trong app, đếm từng request ở nhật ký máy chủ + `read_network_requests`. Phiên đăng nhập tạo bằng một wrapper ở scratchpad (không đụng mã sản phẩm). Cửa sổ trình duyệt nhỏ (800×600) — số request không phụ thuộc cỡ màn.
5. **Không đo được:** thời gian chờ thật của người dùng (mạng VN ↔ us-east-2 + dựng giao diện), số liệu bảng Usage của Netlify, bộ nhớ cấu hình hàm. Ghi rõ ở từng chỗ.
6. **Bản chép không có liên kết TVV ở user 69** nên chọn TVV = user 66 (117 HV). Head = user 1 góc nhìn `manager` (đa vai; số câu `/tong-quan/v5` của tài khoản này cao hơn log bản chính — xem 2.1).

## 2. Theo đường API (bản chép + so với log bản chính)

### 2.1 Đường đo trên bản chép (số câu · dòng · CPU)

| Đường (vai) | câu | dòng | CPU ms | KB | Log bản chính 24 h: lần/ngày · TB câu · TB ms |
|---|---:|---:|---:|---:|---|
| `/my-work` Của tôi (Head, CN 3) | 57 | 1 852 | 52 | 9 | **589 · 45,7 · 757** |
| `/my-work` Của tôi (Head toàn hệ thống) | 51 | 1 286 | 32 | 9 | (gộp ở trên) |
| `/my-work?nguoi=tat-ca` (Head) | 66 | 5 012 | 125 | 393 | (gộp) |
| `/my-work?nguoi=tat-ca` (Admin) | 65 | 12 237 | 292 | 1 306 | (gộp) |
| `/my-work` (GV 8) | 38 | 697 | 48 | 20 | (gộp) |
| `/my-work` (TVV 66) | 10 | 282 | 20 | 52 | (gộp) |
| `/my-work/theo-doi` (Head / GV / TVV) | 13 / 9 / 9 | 1 050 / 114 / 101 | 48 / 15 / 8 | 59 / 4 / 3 | 20 · 2–8 · 24–195 |
| `/tong-quan/v5?gon=1&kemViec=1` (Head) | 82–83 | 8 099 | 138–153 | 396 | **23 · 53,5 · 1 282** (tới 118 câu · 3,7 s) |
| `/tong-quan/v5` lần đầu mở (cuaToi=0, chưa có CN) | **306** | 11 442 | 387 | – | (không thấy ≥ 118 câu trong log — riêng tài khoản đa vai) |
| `/tong-quan/tvv/em` (TVV) | 17 | 1 650 | 33 | 12 | 34 · 14,3 · 203 |
| `/hoc-vien-lop` (Head / Admin / TVV) | 46 / 42 / 44 | 7 880 / 5 699 / 4 206 | 131 / 91 / 82 | 109–168 | **167 · 56,4 · 923** |
| `/students/:id` (HV 204 / 431 / 432) | 37 / 62 / 61 | 56 / 234 / 153 | 26 / 28 / 21 | 12–36 | **534 · 59,8 · 774** |
| `/students/:id/y-thuc` | 14–18 | 8–48 | 5–11 | 2 | 236 · 16,2 · 102 |
| `/students/:id/bai-tren-lop` | 7 | 10–11 | 14 | 0 | 148 · 9,1 · 63 |
| `/classes/:id/ho-so?phan=overview,roster&tuy=1` | 48 | 365–1 346 | 18–47 | 19–57 | **417 · 32,4 · 292** (2 request/lần mở: 48 + 37–72 câu) |
| `/classes/:id/ho-so?phan=diemTheoLuot,viecCuaToi,xetLai,cases&tuy=1` | 37–72 | 392–3 000 | 17–73 | 18–55 | (gộp) |
| `/classes/:id/cham` (Head / GV) | 12 / 11 | 327 / 191 | 26 / 19 | 143 / 77 | **637 · 13,9 · 109** |
| `/classes/:id/roster` (Head / GV) | 24 / 22 | 953 / 281 | 39 / 25 | 54 / 17 | 177 · 14,3 · 185 |
| `/classes/:id/diem-theo-luot/mt:1` | 17–18 | 203–405 | 16–28 | 16–71 | 150 · 18,8 · 140 |
| `/cham/lich-test` · `/qua-han` (Head) | 19 · 7 | 826 · 871 | 40 · 43 | 39 · 0 | 80 · 17,7 · 356 / 75 · 8,1 · 273 |
| `/notifications` (Head / TVV) | 7 / 2 | 76 / 1 | 24 / 12 | 23 / 0 | 38 · – · 89 |
| `/yeu-cau/dem` (Head) | 5 | 254 | 20 | 0 | 45 · 9,9 · 125 |
| `PUT /attempts/:id/scores/listening` (1 ô) | **51** | 187 | 31 | – | **PUT điểm 244 lần · 66,4 câu · 370 ms** |
| `PUT /classes/:id/bao-cao-ph` | – | – | – | – | **1 140 · 10,4 · 98** |

Ghi chú: `/cases/1452` 403 với góc nhìn `manager` (ngoài chi nhánh) — không tính. TVV user 69 không có HV trong bản chép nên không dùng.

### 2.2 Top đường theo TỔNG compute (log bản chính, 24 h)

Cột `%` là phần của 2 017 s; `%*` = phần của ngày thường (bỏ đợt 14:20–14:29).

| # | Đường | lần | tổng s | % | %* | TB ms | p95 | TB câu | TB dòng | >1 s | khởi động lạnh |
|---:|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 1 | GET /my-work | 589 | 445,7 | 22,1 | **27,0** | 757 | 1 846 | 45,7 | 2 106 | 148 (231 s) | 23 |
| 2 | GET /students/:id | 534 | 413,4 | 20,5 | 3,9 | 774 | 1 316 | 59,8 | 114 | – | 46 |
| 3 | GET /hoc-vien-lop | 167 | 154,2 | 7,6 | 8,9 | 923 | 1 720 | 56,4 | 5 347 | – | 3 |
| 4 | GET /classes/:id/ho-so | 417 | 121,7 | 6,0 | 7,4 | 292 | 757 | 32,4 | 715 | – | 7 |
| 5 | PUT /classes/:id/bao-cao-ph | 1 140 | 112,2 | 5,6 | 6,9 | 98 | 186 | 10,4 | 26 | 0 | 0 |
| 6 | GET /classes/:id/cham | 637 | 69,5 | 3,4 | 4,2 | 109 | 256 | 13,9 | 93 | 0 | 49 |
| 7 | GET /ke-hoach-test/ft/:id | 288 | 60,7 | 3,0 | 3,7 | 211 | 371 | 13,7 | 338 | 0 | 88 |
| 8 | GET /my-work/cham-speaking | 40 | 35,7 | 1,8 | 2,2 | 893 | 1 779 | 11,2 | 1 770 | – | 0 |
| 9 | GET /classes/:id/roster | 177 | 32,8 | 1,6 | 2,0 | 185 | 534 | 14,3 | 381 | – | 6 |
| 10 | GET /tong-quan/v5 | 23 | 29,5 | 1,5 | 1,8 | 1 282 | 2 563 | 53,5 | 6 658 | – | 0 |
| 11 | GET /cham/lich-test | 80 | 28,5 | 1,4 | 1,7 | 356 | 808 | 17,7 | 1 429 | – | 1 |
| 12 | POST /ke-hoach-test/dot | 54 | 26,4 | 1,3 | 1,6 | 490 | 781 | 104,0 | 308 | – | 0 |
| 13–15 | PUT /attempts/:id/scores/{reading, writing1, writing2} | 60 / 66 / 54 | 23,8 / 21,2 / 19,9 | ~3,2 | ~3,9 | 320–400 | 620–970 | 59–72 | ~200 | – | 0 |
| – | **mọi PUT điểm** (gồm listening, speaking) | 244 | 90,3 | 4,5 | 5,5 | 370 | – | 66,4 | – | – | – |
| – | **mọi lần ghi (POST/PUT/PATCH)** | 2 081 | 316,6 | 15,7 | – | – | – | – | – | – | – |

Cả ngày: 431 lần > 1 s chiếm 592 s (29 %). 298 lần khởi động lạnh (3,4 % lần gọi): **Init 0,60 s TB = 180 s** (log không cộng vào `Duration`; chưa biết Netlify có tính — mục 4); lần gọi đầu của hàm lạnh TB 538 ms so với 216 ms hàm ấm.

### 2.3 Hình dạng ngày (giờ trong log)

Nhịp bình thường 100–800 lần/giờ; 30/11 14:00–15:00 là giờ cao điểm 1 252 lần · 495 s (do đợt 14:20), 16:00–17:00 1 448 lần · 243 s, 09:00–11:00 ~600–790 lần/giờ.

## 3. Hàm hẹn giờ (bản chép, gọi ĐÚNG hàm mà `netlify/functions/*.ts` gọi, đếm câu bằng bó `prepare`)

Hai lần chạy: lần 1 (đêm đầu — có việc để ghi) và lần 2 (trạng thái ổn định hằng đêm).

**`doi-chieu-so`** — 5 lượt/đêm, mỗi lượt một chi nhánh (`cnCuaLuot`), lượt 0 thêm việc lặp:

| Lượt (UTC − 19) | CN | câu · dòng · CPU ms (lần 1 → **ổn định**) | bài / lệch / việc đổi (lần 1) |
|---:|---:|---|---|
| 0 (02:20 VN) | 1 | 941 · 24 831 · 1 015 → **126 · 21 613 · 379** | 890 / 250 / 34 |
| 1 | 2 | 111 · 9 768 · 184 → **96 · 9 762 · 172** | 339 / 15 / 21 |
| 2 | 3 | 116 · 19 615 · 353 → **98 · 19 619 · 304** | 580 / 18 / 27 |
| 3 | 4 | 130 · 16 157 · 327 → **97 · 16 148 · 248** | 552 / 33 / 32 |
| 4 (06:20 VN) | 5 | 80 · 2 625 · 54 → **80 · 2 625 · 39** | 17 / 0 / 0 |
| **Cả đêm (ổn định)** | | **497 câu · 69 767 dòng · 1,14 s CPU** | 2 378 bài; lần 2 không sinh thêm lệch |

→ Bản chính ≈ 497 × 10 ms + 1,14 s CPU + 5 × 0,6 s khởi động lạnh ≈ **9 s/đêm ≈ 0,0025 GB-giờ ≈ 0,025 credit/ngày**. Lượt đầu đêm đầu tiên (941 câu) chỉ xảy ra khi có việc mới lớn.

**`chot-vang`** (sáng thứ Hai 00:05 và 06:05 VN): lần 1 **75 câu · 1 029 dòng · 36 ms** (chuyển 1 em), lần 2 **17 câu · 970 dòng · 11 ms** → < 1,5 s bản chính, 2 lần/tuần → bỏ qua.

**Xác minh:**
- Đủ chi nhánh: 5 chi nhánh (id 1–5), hợp 5 lượt = cả 5 (`hopLe: true`); chi nhánh thứ 6+ rơi vào lượt cuối (`cnCuaLuot`). ✔
- Việc lặp (`taoViecLap`): chỉ lượt 0 (`coLap`), 0 tạo / 0 lỗi trên bản chép (chưa có việc lặp tới kỳ) — chạy lần 2 không tạo trùng. ✔ (chưa thử bằng việc lặp thật tới kỳ)
- Nghĩa vụ GV cũ (N83): sổ nghĩa vụ đọc `teacher_assignments` với `status IN ('active','ended')` và ghi "người giữ ô theo ngày" (`server/src/phanTich/soNghiaVu.ts:88`) → **đêm vẫn tính nghĩa vụ phần GV cũ đã giữ**; việc `viec` theo chi nhánh. **Chưa chạy ca thực "đổi GV giữa tháng"** (N83 còn đang làm ở session `gv-cu-n79`; số trên là mã main `bf0db88fc`). Khi N83 merge → đo lại `doiChieuSo` một lần.
- Log 24 h không có dòng của hai hàm hẹn giờ (chỉ hàm `api`) — nên số "bản chính" của chúng là ước từ bản chép, cần số thật ở mục 4.

## 4. Số bản chính chưa có (chủ SP điền)

Tôi không truy cập được Netlify. Từ log chỉ có hàm `api`. Để trống cho chủ SP gửi (Netlify › Usage / Logs › Functions, tách theo hàm):

| Hàm | Lần gọi / ngày (hoặc kỳ) | Tổng thời lượng (s) | Bộ nhớ cấu hình (MB) | GB-giờ | Credit | Ghi chú |
|---|---|---|---|---|---|---|
| `api` | 8 880 (log 24 h) | 2 016,8 (log) | _(trống)_ | 0,56 nếu 1 GB | 5,6 nếu 10/GB-giờ | số log, **chưa so với bảng Usage** |
| `doi-chieu-so` | _(trống)_ — dự kiến 5/đêm | _(trống)_ — dự kiến ~9 s/đêm | _(trống)_ | | | ước từ bản chép |
| `chot-vang` | _(trống)_ — dự kiến 2/tuần | _(trống)_ | _(trống)_ | | | |
| Init (khởi động lạnh) có tính tiền? | 298/24 h · 180 s | | | | | _(trống — hỏi Netlify)_ |
| Cấu hình bộ nhớ hàm có hạ được không (hiện dùng thật TB 261 MB, p95 431)? | | | | | | _(trống — nếu hạ được 1024 → 512 MB, compute −50 % không cần sửa mã; **chưa xác minh**)_ |
| Số 24 h chung kỳ (Usage 21/10–20/11 hay kỳ mới) | | | | | | _(trống)_ |

### 4.1 Số Usage Netlify chủ SP gửi 01/12 (bản chính = mã #2200, chưa có PR compute nào)

| Mục (credit / ngày) | 25/11 | 26/11 | 27/11 | các ngày gần đây |
|---|---:|---:|---:|---|
| Functions compute | 5,3 | 6,2 | 5,5 | 5,3–5,6 |
| Web requests | 1,6 | 3,7 | 2,7 | |
| Bandwidth | 0,67 | 2 | 1 | |
| Production deploys | 15 (ngày có deploy) | 0 | 0 | 0 |

**So với ước mục 0 / 6** (log 24 h là ngày 29–30/11, KHÁC ngày với bảng Usage → chỉ so được độ lớn):
- 5,5 credit ≈ 0,55 GB-giờ ≈ **1 980 s/ngày** ở 1 GB. Log: ngày thường 1 633 s (4,5 credit), cả ngày có đợt 14:20 là 2 017 s (5,6 credit).
- Nếu Init được tính: 1 633 + 180 = 1 813 s (5,0 credit) — gần hơn 5,3–5,6 nhưng vẫn thiếu ~10 %; 2 017 + 180 = 2 197 s (6,1 credit) ≈ ngày cao 26/11 (6,2).
- **Kết luận: chưa đủ để nói Init có tính tiền.** Bảng Usage khớp "1 GB × Duration (+ có thể Init)" về độ lớn (sai < 15 %), tức giả định 1 GB × 10 credit/GB-giờ đứng được.
  Cách chốt rẻ nhất: chủ SP gửi **Functions compute của đúng 29/11 và 30/11** (ngày của log): ≈ 5,6 → Init không tính; ≈ 6,1 → Init có tính.
- **Chủ SP gửi 02/12:** 28/11 = 5,6 · 29/11 = 5,3 credit (30/11 chưa có). 29/11 ≤ ước Duration (5,6) → **Init KHÔNG tính tiền** (gần như chắc); compute ≈ 1 GB × Duration. Giảm khởi động lạnh (#2410) chỉ lợi phần Duration lần đầu lạnh + thời gian chờ, không lợi Init.
- Web requests + Bandwidth (2,3–5,7 credit/ngày) **ngang Functions compute** — tệp `/assets/*` đã có `Cache-Control: public, max-age=31536000, immutable` trên bản chính
  (kiểm `curl -I` 01/12, `public/_headers`), trang `/` `max-age=0, must-revalidate` + ETag (đúng). Phần còn lại là request API (mỗi `/api/*` là một web request) → giảm số request ở web (#1, #7, #10) giảm luôn mục này.

### 4.2 Khởi động lạnh (#9 — PR KHOI-LANH, đo 01/12)

- **Gói hàm `api`** (esbuild như Netlify, libsql ngoài): **5 390 KB**, trong đó mã của ta ~3,5 MB (`classes` 580, `worklist` 507, `cases` 445, `yThuc` 360…), `iconv-lite` 530, `mime-db` 208, `express` 79.
  **`xlsx`, `pdf-lib`, `@pdf-lib/fontkit` KHÔNG có trong gói** — máy chủ xuất Excel bằng `fflate` (`shared/xlsxDep.ts`), PDF dựng ở web; web đã `import()` lười cả ba. Giả định đề xuất #9 ("nạp lười xlsx / pdf-lib") sai → không có gì để nạp lười.
- **Nạp gói (máy dev, Node 24):** `require` 150 ms TB (5 lần; 88 ms là biên dịch gói), lời gọi đầu 10 ms. Thử: để ngoài `iconv-lite` + `mime-db` → 4 648 KB, **không nhanh hơn** (trong nhiễu); `minify` → 3 629 KB, ~130 ms (−20 ms) nhưng Netlify không cho bật minify ở `[functions]`. Init 0,60 s trên Netlify chủ yếu là khởi động môi trường chạy, không phải gói → **bỏ hướng giảm gói**.
- **Nguyên nhân thật:** mỗi request song song chiếm một bản hàm. Log 30/11: **163/298 lần lạnh đến theo cụm cùng giây**; `ke-hoach-test/ft/:id` lạnh theo cụm 20, 18, 17, 13, 10… (Xếp lịch MT / Xếp theo HV gọi `Promise.all` cho mọi lớp đã chọn); `classes/:id/cham` cụm 11, 7, 6… (Lịch Test mở nhiều lớp). `NAP_SAN` chỉ nạp mảnh JS (tệp tĩnh), không gọi API — không liên quan.
- **Sửa:** `web/src/lib/api.ts` — tối đa **4 GET** đang chạy cùng lúc (xếp hàng FIFO; còn lượt thì gọi ngay; ghi không xếp hàng). Ước trên log 30/11: tránh **≥ 75 lần lạnh/ngày** (25 %; chỉ đếm cụm cùng giây) ≈ **−44 s Init + ~−24 s Duration** (lần đầu lạnh 538 ms vs ấm 216 ms). Thời gian chờ 20 lớp: trước ~20 × lạnh song song ≈ 1,1 s; sau 5 vòng × ~0,2 s ≈ 1 s (ngang).

## 5. Luồng người dùng (đo thật trong web trên bản chép)

Ước thời gian bản chính = `37 + 10,3 × câu` ms cho GET (hồi quy log), `/my-work` dùng 16 ms/câu (TB log). **Thời gian người dùng chờ tới khi thấy nội dung chưa đo** (cần số đo ở máy chủ thật + mạng VN; thêm vòng mạng VN↔us-east-2 và khởi động lạnh 0,6 s mỗi ~30 lần).

### 5.1 Head (user 1, góc nhìn `manager`)

| # | Bước | Request (đã gọi) | câu | ước máy chủ |
|---:|---|---|---:|---|
| 1 | Mở app (`/` Tổng quan) | `demo/session` ×**2** (10 + 3 câu) · `tong-quan/v5?ct=ft&gon=1&kemViec=1&cuaToi=0` (**306**) · `yeu-cau/dem` (4) · `ref/branches` (2) · `tong-quan/v5?ct=ft&gon=1&kemViec=1` (**89**, gọi lần hai khi chi nhánh mặc định về) = 7 | **414** | lần 1 ~3,2 s; lần 2 ~1 s |
| 2 | Bấm "Công việc" (Của tôi) | `yeu-cau/dem` (4, gọi lại dù lần trước < 5 phút) · `my-work` (51) = 2 | 55 | ~0,6–0,8 s |
| 3 | Bấm "Tất cả" | `my-work?nguoi=tat-ca` (63 · 4 902 dòng) = 1 | 63 | ~0,9–1,3 s |
| 4 | Lọc chip / nhóm (Chấm điểm) | **0** (lọc tại máy) | 0 | 0 |
| 5 | Mở một lô (panel Nhập điểm) | `classes/18/cham` (12) = 1; `ref/bang-quy-doi` (2) ở lần gõ đầu, sau đó nhớ | 12–14 | ~0,15 s |
| 6 | Chuyển HV trong panel | **0** (cùng lưới đã nạp). *Panel Bàn giao (ảnh chủ SP) có danh sách em riêng — chưa đo.* | 0 | 0 |
| 7 | Lưu một ô + "Lưu · đóng" | `PUT attempts/:id/scores/listening` (**51**) · `GET classes/18/cham` (12) · `GET my-work` Của tôi — badge (**67** · 2 644 dòng) · `GET classes/18/cham` (12, **lặp**) = 4 | **142** | PUT ~0,4 s (người dùng chờ), phần còn lại ~1,5 s nền |
| 8 | Đổi tab ("Đang theo dõi") | `my-work?nguoi=tat-ca` (**63**, tải lại hoãn T8) · `my-work/theo-doi` (13) = 2 | 76 | ~1,2 s |
| 9 | Chuông (bản `/my-work` > 60 s) *(đo trên TVV)* | `my-work` (27) + `notifications` (2) = 2 | 29 | ~0,5 s |
| | **Tổng (1–8)** | **17 request** | **762 câu** | ~8 s máy chủ (nhiều phần chạy nền) |

Lưu ý: số 306/89 của bước 1 là trên bản chép với tài khoản đa vai (QT + QL + CX); log bản chính cho `/tong-quan/v5` thấy 21–118 câu → số 306 có thể là trần của tài khoản đa vai, nhưng **việc gọi HAI lần là cấu trúc, không phụ thuộc tài khoản** (lần đầu chưa biết chi nhánh mặc định). Tooltip / thẻ HV khi rê chuột: **chưa đo**. Mở hồ sơ HV = `students/:id` (62 câu) + `y-thuc` (18) + `bai-tren-lop` (7).

**Đợt bất thường 14:20–14:29:** 362 `GET /students/:id` + 84 `PATCH /students/:id` + 15 `GET /students` trong 10 phút (log). Web chỉ có `PATCH /students/:id` ở `StudentManagePanel.tsx:383,417` (một HV một lần) — 84 lần liên tiếp và 362 `GET` hồ sơ (337 trong ≤ 2 phút) trông như **thao tác hàng loạt bằng script / công cụ** hoặc một vòng lặp tải hồ sơ từng em. **Hỏi chủ SP: đó là gì?** Nếu là chức năng web → đề xuất 7 thành ưu tiên số 1 (−250 s/ngày xảy ra).

### 5.2 GV (user 8 — 11 lớp)

| Bước | Request | câu |
|---|---|---:|
| Mở app (`/` → tự về Công việc) | `demo/session` ×2 (3 + 3) · `my-work` ×**2** (37 + 37, cách nhau ~117 ms) = 4 | **80** |
| Mở một lô | `classes/:id/cham` (11) | 11 |
| Lưu một ô → | như Head: PUT điểm ~51 + tải lại lưới + `/my-work` (37) | ~110 |

Ở bản chính, lần `my-work` thứ hai cách 117 ms có thể bị gộp (cùng URL đang bay — `dangBay`, mỗi lần > 0,7 s) — đo cục bộ thấy hai request vì lần đầu xong trong 25 ms. Log bản chính: 318/589 lần `/my-work` đến trong ≤ 60 s sau một lần `/my-work` trước (205 s) và 26 trong ≤ 2 s (15 s) — tức phần lớn lặp là **tải lại sau thao tác**, không phải mở trang.

### 5.3 TVV (user 66 — 117 HV)

| Bước | Request | câu |
|---|---|---:|
| Mở app | `demo/session` ×2 (2 + 2) · `my-work` (27) · `PATCH /me/profile` (6) · `tong-quan/tvv/em` (17) · `my-work` (10) = 6 | 64 |
| Mở hồ sơ một em | `students/:id` (61–62) + `y-thuc` (18) + `bai-tren-lop` (7) = 3 | ~88 |
| Danh sách HV | `hoc-vien-lop` (44 · 4 206 dòng) | 44 |

`PATCH /me/profile` mỗi lần mở app: 6 câu ghi (không rõ cần — nghi ghi `chuong_dong_bo_luc` / cờ ngôn ngữ); đáng xem lại (ít nhất không ghi khi không đổi).

### 5.4 Quản trị

`/my-work?nguoi=tat-ca` **65 câu · 12 237 dòng · 1,3 MB** · `/tong-quan/v5` **85 câu · 26 657 dòng · 1,3 MB** (đo trên bản chép) — nặng nhất theo dòng/KB. Bản chính chưa có số theo vai (log không ghi người dùng).

### 5.5 Phần nào đã dùng chung / đã lọc tại máy, phần nào còn gọi lặp

**Đã tốt** (đo hoặc đọc mã `App.tsx`, `useApi.ts`):
- Chip lọc / tab nhóm / "Của GV" ↔ "Tất cả": lọc tại máy, **0 request** (đo).
- Badge, chuông, ô Tổng quan dùng chung một bản `/my-work` + `/yeu-cau/dem` (`chiNghe`, `dangBay` gộp GET cùng URL đang bay; bản dùng lại 5 phút). Đổi trang chỉ tải lại khi bản > 5 phút.
- Bảng tĩnh `/ref/branches|periods|bang-quy-doi` nhớ suốt phiên (`TINH`); `/classes/:id/ho-so` đã bó phần + `tuy=1`; Lịch Test chỉ tải lưới lớp khi cuộn tới (C1).
- Panel đang mở → lưu xong không tải lại danh sách, tải MỘT lần khi đóng (T8).

**Còn gọi lặp / thừa** (đo):
1. Sau mỗi lần lưu ô điểm: tải lại `/my-work` **hai** lần (badge Của tôi + trang Tất cả) + lưới `cham` **hai** lần.
2. Mở app Head: `/tong-quan/v5` hai lần; `/demo/session` hai lần ở mọi vai; `/yeu-cau/dem` gọi lại ngay khi vào Công việc.
3. Mở hồ sơ lớp: hai request `ho-so` (bó 1 + bó 2).
4. `PATCH /me/profile` mỗi lần mở app (TVV).
5. Bấm chuông khi bản > 60 s: tải lại cả `/my-work`.
6. Turso rớt kết nối (`stream not found`): 333 lần/ngày (mục 6, #8).

## 6. Top 10 đề xuất, xếp theo TỔNG compute (không làm — chỉ đề xuất)

Mức giảm tính trên ngày thường (1 633 s); khi cộng các dòng, tránh tính hai lần (#1a–#1c cùng gốc `/my-work`). Mỗi dòng ghi **cơ sở số** và **rủi ro / phụ thuộc**.

| # | Đề xuất | Cơ sở số | Giảm ước | Ghi chú |
|---:|---|---|---:|---|
| 1 | **`/my-work` — bớt tải lại, một nguồn cho badge + trang.** (a) Sau khi lưu ô: **cập nhật dòng vừa lưu tại chỗ** (hoặc lấy `summary` từ phản hồi của PUT), không tải lại hai danh sách; (b) Head: danh sách "Của tôi" suy từ "Tất cả" đã nạp (máy chủ đã trả `tachCuaToi`) → một request thay hai khi mở Công việc; (c) bấm chuông không tải lại nếu ≤ 5 phút (thay 60 s) | 589 lần · 445,7 s · 27 %; 271/2 081 lần ghi kéo `/my-work` trong ≤ 3 s; 318 lần đến ≤ 60 s sau lần trước (205 s); luồng Head đo 4 lần `/my-work` trong 8 bước | **−150…−220 s** (−10…−13 %) | Đổi hành vi hiển thị: số chip có thể trễ (đã chấp nhận T8). Cần chủ SP duyệt. Chạm nhiều nơi (`invalidate('/my-work')` ~70 chỗ) |
| 1c | **`/my-work` — bớt câu phía máy chủ** (45,7 câu TB, 148 lần > 1 s = 231 s; truy vấn nặng nhất ~0,8–1,2 s: `WITH ids(id) … json_each`, `SELECT s.*, u.full_name …`) — gộp câu cùng bảng, cache trong tiến trình theo (người, mốc ghi) 5–10 s | `[cham]` 140 cảnh báo/ngày | −60…−100 s | Đo trước/sau bằng `tocDoDuong.ts`; cần so JSON trả về trước/sau (`PISA_IN_JSON`) |
| 2 | **`/hoc-vien-lop`** (923 ms · 56 câu · 5 347 dòng · 168 KB): dữ liệu gần tĩnh theo chi nhánh → cache máy chủ 60 s theo (phạm vi người xem) + ETag; web dùng bản vừa xem, chỉ tải lại sau ghi liên quan HV/lớp | 167 lần · 154 s · 8,9 % | **−60 s** | Cache phải theo phạm vi quyền (an toàn); tăng nhớ trong tiến trình |
| 3 | **`PUT /attempts/:id/scores/*` cheaper** — mỗi lần lưu tính lại ~66 câu (đo 51): chỉ tính lại bài vừa đổi (không quét/ghi sổ cả lớp); phản hồi trả luôn trạng thái ô để web khỏi tải lại lưới | 244 lần · 90 s · 370 ms TB (người dùng chờ) | **−50 s** & chờ 370 → ~170 ms | Đụng logic điểm → rà sâu `/code-review high`; cần giữ nguyên kết quả (so trên bản chép) |
| 4 | **`PUT /classes/:id/bao-cao-ph`** autosave từng ô: **gộp theo hàng** (debounce theo em, một PUT mỗi lần rời hàng) và bớt câu mỗi PUT (10,4 → ~5) | 1 140 lần · 112 s · 6,9 % | **−55 s** | **Phối hợp `bcph-loi` (đang sửa Báo cáo PH)** — đưa số này cho họ, đừng làm song song |
| 5 | **Hồ sơ lớp `/classes/:id/ho-so`** (2 request mỗi lần mở): gộp 1 request, **chỉ nạp phần của tab đang mở** (cases lớp / diemTheoLuot / xetLai khi mở tab đó) | 417 lần · 121,7 s · 32 câu TB; 204 lần đến ≤ 2 s sau lần trước | **−40 s** | Giữ không đổi hiển thị; khung chờ ngắn khi chuyển tab |
| 6 | **`/students/:id`** (59,8 câu; hồ sơ HV mở chung 3 request): nạp **đầu trang** (~15 câu) trước, các tab (Case, Ý thức, Phối hợp, Lịch sử…) khi mở; **dùng lại bản vừa xem 60 s** cho cùng em (86 lần lặp ≤ 120 s) | ngày thường 172 lần · 64 s; cả ngày 534 lần · 413 s | −35 s ngày thường (**−250 s** nếu đợt 14:20 là luồng web) | Mục 5.1: hỏi chủ SP đợt 14:20 là gì trước khi xếp ưu tiên |
| 7 | **Sau khi lưu ô: không tải lại lưới 2 lần** — dùng phản hồi PUT cập nhật ô; `cham` + `roster` chỉ tải khi mở | `cham` 637 lần · 69,5 s (49 lạnh) + `roster` 177 · 32,8 s; đo: 2 GET `cham` liên tiếp sau 1 lần lưu | −25 s | Rủi ro thấp (danh sách đã có trong bộ nhớ) |
| 8 | **Kết nối Turso rớt (`stream not found`) — mở kết nối mới trước khi chạy khi im > N giây, hoặc thử lại từng câu thay vì cả request** | 333 lần/ngày (3,7 %); các request này TB 369 ms (123 s tổng), thừa ~47 s so với trung vị; nhiều nhất `ke-hoach-test/ft/:id` 38, `my-work` 37, `cham` 24 | −45 s | Đụng `server/src/db.ts` (PR-BN ghim cache `prepare` — KHÔNG gỡ); thử trên bản chép + mô phỏng đóng stream |
| 9 | **Khởi động lạnh** (298 lần · Init 0,60 s = 180 s, lần đầu 538 ms): giảm gói hàm — nạp lười `xlsx`, `pdf-lib`, `fontkit` chỉ ở đường dùng; không dùng ping "giữ ấm" (tốn credit) | 3,4 % lần gọi; `ke-hoach-test/ft/:id` 88 lần đầu lạnh (nghi do tải trước khi mạng yên — `NAP_SAN`) | −75 s **nếu Init tính tiền** (mục 4, chưa xác minh) | Cần đo kích thước `netlify/functions/api` + thời gian import trước khi hứa. **01/12 đã đo (mục 4.2):** gói không có xlsx / pdf-lib; làm thay bằng trần 4 GET song song ở web (≥ −75 lần lạnh/ngày) |
| 10 | **Mở app gọn:** gọi MỘT lần `/tong-quan/v5` (đợi chi nhánh mặc định hoặc tải trước đúng URL), `/demo/session` MỘT lần (hiện 2), `/yeu-cau/dem` không gọi lại ≤ 5 phút, bỏ `PATCH /me/profile` khi không đổi | `v5` 23 lần · 29,5 s (1,3 s TB, tới 3,7 s); `demo/session` 210 lần · 14 s; mở app Head 7 request / 414 câu | −20 s, **nhưng lợi lớn nhất là thời gian chờ nhìn thấy nội dung của Head ~4 s → ~1,2 s** | Đổi vị trí tải trước trong `App.tsx` (lệch URL → thêm 1 GET như cũ — đã ghi ở comment TQ-QT-NHE) |
| – | *(ngoài top)* `/my-work/cham-speaking` 35,7 s (893 ms · truy vấn 1,1 s); `cham/lich-test` 28,5 s; `ke-hoach-test/dot` 104 câu/lần; `ref/nguoi` 280 lần · 5,9 s | | −20 s cộng lại | |

**Tổng ước:** −(150–220) −(60–100) −60 −50 −55 −40 −35 −25 −45 −75 −20 ≈ **−615…−725 s** (có chồng lấn nhẹ giữa #1/#7/#3 → ghi **−550…−700 s**, tức **−35…−40 %** của 1 633 s) ≈ **−1,6…−2,0 credit/ngày**. #9 chỉ giảm nếu Init tính tiền; #1–#4, #7 đáng làm trước (lợi cả compute lẫn thời gian chờ).

**Thứ tự gợi ý cho PTA:** (1) #1 + #7 + #3 — luồng "lưu một ô" (142 → ≲ 55 câu, 4 → 1–2 request); (2) #10 — mở app Head; (3) #2, #5, #6 — nạp theo nhu cầu; (4) #4 giao `bcph-loi`; (5) #8, #9 — cần đo thêm; (6) mục 4 — xin chủ SP số Usage + hỏi hạ bộ nhớ hàm.

## 7. Đã kiểm / chưa kiểm

- ✔ Log 24 h phân tích hết (8 880/8 880 khớp mã); số bản chép chạy trên mã `bf0db88fc` + migrate đầy đủ; luồng Head/GV/TVV bấm thật trong web; hàm hẹn giờ chạy bằng đúng hàm của `netlify/functions`.
- ✘ Thời gian người dùng chờ thật; số Usage Netlify; bộ nhớ cấu hình; tính tiền Init; luồng panel Bàn giao / Báo PH / Meeting (không đo từng panel — danh sách panel riêng nên đo thêm khi overhaul làm lại từng panel); luồng "Quản trị" chỉ đo đường API không bấm web.
- Giả định cần xác minh: 1 GB × 10 credit/GB-giờ; `ms ≈ 37 + 10,3 × câu` (hồi quy trên 6 389 GET, riêng từng đường lệch ±30 %); ngày log 29/11–30/11 là ngày đông hơn thường (8 880 lần vs 4 601 ngày 21/11).
- Tệp tạm (bản chép `.sqlite`, wrapper, nhật ký) chỉ ở scratchpad; cổng 4130 / 5130 đã tắt; `.claude/launch.json` đã khôi phục.
