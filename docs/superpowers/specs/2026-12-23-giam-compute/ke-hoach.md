# Kế hoạch Đợt 19 · Giảm compute, web nhanh hơn (N385)

> **Cho session code:** `karpathy-guidelines`, `ponytail` full. Không đổi giao diện, không đổi dữ liệu trả về, nên không mockup, không bấm thử (K13). Đọc N385, N201, K18, K21, K22 và `docs/pta/so-tay.md` D16–D18, G11 trước.

**Mục tiêu:** cùng lượng người dùng, thời gian máy chủ chạy giảm khoảng 35 % (ước tính: ngày 22/12 tốn 12 credit thì còn khoảng 8). Phần 1 nhắm khoảng 20 %, Phần 2 phần còn lại.

**Hai phần, hai PR:**

| Phần | Làm khi nào | Vì sao |
|---|---|---|
| 1 · Đường đọc database | Ngay, nhánh riêng từ `origin/main` | Không trùng tệp với Đợt 13, 14, 17 và nhánh giao diện |
| 2 · Web tải lại ít hơn, các câu nặng còn lại | Sau khi Đợt 13, 14, 17 vào main | Trùng `cases.ts`, `attempts.ts`, `baoCaoPh.ts`, `hocVienLop.ts`, `ClassOverviewPage.tsx`, `api.ts`, `useApi.ts` |

Opus 5.6 · high; phương án B Sonnet 5.6 · high.

## Số đo làm căn cứ

Log Netlify 22/12 19:48 → 23/12 19:47, web chạy bản 18/12 (`9e8321d93`): 9.767 lượt gọi · 3.640 giây · 211.735 câu SQL · 4,04 triệu dòng · 257 lần Turso mất kết nối · 112 lần khởi động lạnh.

| Đường | Lượt | Giây | TB ms | Câu / lượt |
|---|---|---|---|---|
| `/my-work` | 785 | 978 | 1.245 | 54 |
| `/classes/:id/ho-so` | 631 | 375 | 594 | 40 |
| `/hoc-vien-lop` | 184 | 243 | 1.323 | 57 (4.949 dòng) |
| `/students/:id` | 319 | 226 | 710 | 58 |
| `/cases/:id` | 450 | 189 | 420 | 39 |

- Thời gian chia theo hồi quy: số câu khoảng 1.355 s, số dòng khoảng 630 s, nền khoảng 195 s, còn lại là đuôi chậm.
- Câu chạy lần đầu trên một kết nối tốn **hai** lượt mạng (`describe` rồi `cursor`); câu đã nhớ tốn một. Phát lại 400 GET: khoảng một nửa số câu là câu mới, vì danh sách `IN (?,?,…)` dài ngắn khác nhau làm đổi chữ của câu.
- Câu nặng nhất chạy tại máy chỉ 3–24 ms: thiếu chỉ mục không phải nguyên nhân. KHÔNG thêm chỉ mục, KHÔNG chạy `ANALYZE` (đã đo, hai câu nặng nhất chậm hơn).
- Trong 3 giây sau một lần lưu có 2.623 GET, 1.017 giây.

Thử trên Turso giả (54 câu, một nửa là câu mới, trễ 4 ms mỗi lượt):

| Cách | Lượt mạng | Thời gian |
|---|---|---|
| Nay | 81 | 355 ms |
| Đọc thẳng, bỏ `describe` | 54 | 248 ms |
| Đọc thẳng, gộp 6 câu một lượt | 9 | 42 ms |

4.000 dòng × 19 cột: nay 33 ms, gói thành một ô JSON 5 ms.

## Phần 1 · Đường đọc database

### Việc 1 · Đọc thẳng Turso, mỗi câu một lượt mạng

Tệp: `server/src/platform/docTurso.ts` (mới), `server/src/db.ts`.

- `docTurso.ts`: `export type CauDoc = { sql: string; args: unknown[] }` và `moDocTurso(url: string, token: string): { doc(ds: CauDoc[], hanMs: number): Record<string, unknown>[][]; dong(): void }`. Một `Worker` (mã để trong chuỗi, `eval: true`, vì Netlify gói bằng esbuild), bên trong dùng `https.Agent({ keepAlive: true, maxSockets: 1 })` và `setNoDelay(true)`, gọi `POST /v3/pipeline` gồm các `execute` và một `close`, không giữ `baton`. Luồng chính chờ bằng `Atomics.wait`, nhận bằng `receiveMessageOnPort`. **Không dùng `fetch` trong Worker:** đã đo, chậm hơn cách hiện nay.
- `db.ts`: `prepare()` trả lớp bọc hoãn việc gọi libsql. Đi đường mới khi đủ cả bốn điều: đang nối Turso · không trong giao dịch · câu bắt đầu bằng `SELECT` hoặc `WITH` và không ghi · gọi `all` hoặc `get`. Còn lại (`run`, `RETURNING`, `PRAGMA`, `raw`, `pluck`, `safeIntegers`, `columns`, trong `tx()`) đi libsql như nay.
- Mọi bộ đếm và bộ nhớ đang gắn ở `all` / `get` (`demCau`, `demDong`, `thuong`) vẫn chạy ở đường mới. File cục bộ không đổi gì.
- Kiểu dữ liệu giống hệt libsql: số nguyên thành `number`, số thực, chữ, `null`, blob thành `Buffer`, tham số vị trí `?`, `?n` và tham số có tên, cột trùng tên lấy cột sau, khoá `ACTION` / `KEY`.
- Lỗi SQL ném `SqliteError` cùng dạng thông báo. Lỗi mạng: thử lại một lần ngay trong Worker (câu đọc, chạy lại an toàn); vẫn hỏng thì ném lỗi khớp `LOI_MAT_KET_NOI` để `thuLaiKhiMatKetNoi` xử lý như nay.
- Hết giờ: `Atomics.wait` có hạn theo `conLaiMs()`, không treo quá hạn của hàm.
- Công tắc: biến môi trường `DOC_THANG=0` trả về đường cũ. Không in token ra log hay câu lỗi.
- K21 giữ nguyên: không gỡ bộ nhớ câu lệnh, không gọi `prepare` của libsql bằng đường khác.

Phép kiểm (viết trước, phải đỏ), tệp mới `server/src/tests/prDot19.tests.ts`, máy chủ Hrana giả chạy trên tệp SQLite của phép kiểm:
- cùng 12 câu, đủ mọi kiểu ở trên, hai đường cho kết quả bằng nhau từng ô, kể cả kiểu;
- 54 câu khác nhau tốn đúng 54 lượt mạng;
- ghi ngoài giao dịch rồi đọc thấy ngay giá trị mới; đọc trong `tx()` thấy dòng chưa commit;
- máy chủ ngắt kết nối đang giữ: câu sau vẫn đúng, đúng một lần thử lại; ngắt hẳn thì ra lỗi được `laLoiMatKetNoiTurso` nhận;
- câu sai chữ ra `SqliteError`; máy chủ không trả lời thì dừng đúng hạn;
- `DOC_THANG=0` đi đường cũ.

### Việc 2 · Gửi trước nhiều câu trong một lượt cho Công việc

Tệp: `server/src/db.ts`, `server/src/worklist/mywork.ts`, đường `/my-work` ở `server/src/routes/index.ts` (706).

- `export function docTruoc(ds: CauDoc[]): void`: gửi các câu đã biết trước trong một lượt, giữ kết quả trong ngữ cảnh request theo khoá (câu, tham số). Lần gọi `all` / `get` đầu tiên trùng khoá lấy kết quả đó, dùng một lần. Có lệnh ghi trong request thì bỏ hết (cùng chỗ `xoaNho`). Không phải Turso thì không làm gì.
- Liệt kê các câu của `/my-work` có tham số biết ngay từ đầu (người, chi nhánh, tuần, ngày) và gửi trước. Không viết lại hàm đang có, chỉ thêm danh sách ở đầu.
- Mục tiêu: `/my-work` không quá 30 lượt mạng (nay khoảng 69). Đo theo ba vai: GVCN, Head, Admin. Không tới được thì ghi con số đạt được và câu nào chặn, không đảo logic để đủ số.

Phép kiểm: kết quả `/my-work` ba vai bằng nhau từng byte khi có và không có `docTruoc`; đếm lượt mạng; ghi xen giữa thì không dùng kết quả cũ; câu gửi trước mà không ai dùng thì phép kiểm báo tên câu.

### Việc 3 · Gói dòng cho câu nhiều dòng nhất

Tệp: `server/src/db.ts` (một hàm chung), `server/src/fasttrack/skillSchedule.ts` 311, `server/src/worklist/danhGia.ts` 173, `server/src/classes/xuatBaoCaoPh.ts` 108.

- Một hàm nhận câu và danh sách cột, bọc thành `json_group_array(json_array(…))`, trả về mảng object như cũ. Chỉ dùng cho câu không có blob và không có số vượt 2^53.
- Ở `skillSchedule.ts` 311 bỏ các cột không nơi nào đọc. Dò mọi nơi dùng trước khi bỏ.

Phép kiểm: từng câu cho kết quả bằng cách cũ, cùng thứ tự dòng, cả khi rỗng và khi có `null`; đo trên bản chép với lớp và HV nhiều dữ liệu nhất.

### Việc 4 · Phép kiểm bắt sai số tham số

107 lỗi máy chủ trong log ("expected 2, got 3", ở `/api/theo-doi-viec/…`) chỉ hỏng trên Turso; tệp cục bộ bỏ qua tham số thừa nên check không thấy. Trên main câu đó đã sửa.

- Ở lớp vá `db.ts`, khi chạy phép kiểm: số tham số truyền vào khác số tham số câu cần thì ném lỗi kèm câu. Bản chính không kiểm để không tốn thêm.
- Chạy cả bộ phép kiểm; chỗ nào lộ ra thì sửa. Chỗ nằm ở tệp Đợt 13, 14, 17 đang sửa thì chỉ ghi vào bàn giao.

### Tốc độ + compute (K18)

Bảng trước / sau trong mô tả PR, đo bằng bản build và bản chép thật: đường · lượt mạng · câu · dòng · ms với trễ 4 ms. Đủ năm đường ở bảng số đo. Trần ở `tocDoDuong.ts` chỉ hạ sau khi gộp main có Đợt 13, 14.

### Kiểm và nộp

1. Phép kiểm máy của bốn việc, rồi các nhóm phép kiểm có đụng `db.ts`, từng nhóm một, mỗi nhóm ≤ 5 phút.
2. Bản chép: chép `D:\Github\pisa-mig\mig.sqlite` ra scratchpad trước, bản gốc chỉ đọc. Không nối Turso thật, không đọc `.env`.
3. Rà bằng `/code-review high`, PTA chạy (K30, đường nối database).
4. Commit theo việc, viết `ban-giao-dot-19.md` trong thư mục này, nhắn "PTA Plan" sha và bảng số đo. KHÔNG tự chạy check đầy đủ, không push, không mở PR: chờ PTA xếp lượt, sau Đợt 17, 13, 14.

## Phần 2 · Web tải lại ít hơn, các câu nặng còn lại

Đã thay bằng `ke-hoach-toi-da.md` (N387, Đợt 20 và 21). Bảng dưới giữ làm số đo.

| Việc | Đang tốn (log) | Hướng |
|---|---|---|
| Lưu xong chỉ tải lại phần vừa đổi | 2.623 GET, 1.017 s trong 3 giây sau khi lưu; `/my-work` 296 lượt, 353 s | Máy chủ trả kèm "có đổi việc hay không"; không đổi thì không tải lại Công việc. Trước hết: Báo cáo PH (89 lần), nhập điểm Writing và Speaking (38), đăng nhập (38) |
| Trang lớp gọi một bó thay vì hai | `ho-so` lặp trong 3 giây: 331 lượt, 159 s | `ClassOverviewPage.tsx` 74–97, 199–200: gộp nếu phần đầu trang không chậm đi; đo lúc hiện phần đầu trước và sau |
| Gửi trước nhiều câu | `ho-so`, `/students/:id`, `/cases/:id`, `/hoc-vien-lop` | `docTruoc` như `/my-work` |
| Gói dòng | `attempts.ts` 115, 118 · `cases.ts` 3123 · `baoCaoPh.ts` 324 · câu điểm theo danh sách lượt | Hàm của Việc 3 |
| Lưu một ô điểm | PUT điểm 66–81 câu, khoảng 1 giây | Đọc trước khi vào giao dịch, gộp lượt; không bớt bước kiểm nào |

Luật giữ khi làm Phần 2: số trên menu Công việc, chuông và danh sách vẫn đúng ngay sau khi lưu; không để bản cũ khi người dùng đang nhìn (K5).

## Không làm

- Đổi gói Netlify hay chuyển sang máy chủ chạy liên tục: đắt hơn (khoảng 51 credit một ngày).
- Bản sao database trong hàm: khởi động lạnh chậm, dễ đọc dữ liệu cũ.
- Nâng libsql 0.6: còn là bản thử.
