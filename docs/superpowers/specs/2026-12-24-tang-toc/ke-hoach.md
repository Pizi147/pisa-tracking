# Đợt 29 · Check nhanh hơn (N439 A ①, N441)

Chủ SP cho làm 24/12 22:10. Số đo và lý do: `de-xuat.md` cùng thư mục. Một phiên cloud, Opus 5.6, effort medium (phương án B: Sonnet 5.6, high). Không đổi web, không đổi máy chủ, không bớt phép kiểm nào.

**Đích:** một máy cloud chạy nửa check dưới 6 phút; hai nửa cộng lại đủ mọi tệp, mọi phép; bước đỏ nào cũng làm cả lượt đỏ.

## Luật chung

- Số phép kiểm trước và sau phải bằng nhau. In bảng so ở mô tả PR (tổng, và từng tệp bị tách).
- Phép kiểm mới viết trước khi sửa script.
- Chỉ sửa: `package.json` (dòng `test`, `check`), `scripts/check.mjs` (mới), `server/src/tests/chayNhom.ts`, `server/src/tests/dbGoc.ts`, `server/src/tests/dbGoc.tests.ts`, `server/src/tests/run.ts` **chỉ** phần chia nhóm (bảng `THOI_GIAN_MS`, `CHUOI_MS`, chỗ gọi `chiaThamLam`) và dòng đăng ký của ba tệp ở Việc 4, `server/src/tests/thoi-gian.json` (mới), ba tệp ở Việc 4, `CODE_MAP.md` dòng `chayNhom`.
- Phiên 28a và N434 cùng thêm dòng đăng ký ở **cuối** `run.ts`: không động vào đó. Xung đột thì giữ cả hai bên.

## Việc 1 · Bảng giờ do lượt check ghi

1. Thêm `server/src/tests/thoi-gian.json`: `{ "chuoi": ms, "tep": { "<tên>": ms } }`, xếp theo tên, mỗi tệp một dòng, làm tròn 100 ms.
2. `run.ts` đọc tệp này từ thư mục nguồn (không phải `dist-server`), thay `THOI_GIAN_MS` và `CHUOI_MS`. Tệp chưa có giờ tính 1.000 ms như nay.
3. `PISA_GHI_GIO=1 npm run check` ghi lại tệp: gộp vào số cũ, bỏ tên không còn đăng ký. Lượt check thường **không** ghi, để cây làm việc luôn sạch.
4. `chuoi` = giờ nhóm 1 trừ giờ các tệp độc lập của nhóm 1.

Phép kiểm: gộp giữ tên cũ, bỏ tên đã xoá; tệp thiếu hoặc hỏng thì mọi tệp tính 1.000 ms và in cảnh báo, không dừng check.

## Việc 2 · Chia một lượt cho hai máy

1. `chayNhom` nhận `PISA_CHI_NHOM=1,2,3` (đi cùng `PISA_SO_NHOM=6`): chỉ chạy các nhóm đó. Số ngoài 1…N, trùng, hoặc rỗng thì dừng với mã khác 0.
2. `tocDo.run.js` chạy ở nửa có nhóm cuối. Không đặt `PISA_CHI_NHOM` thì chạy đủ như nay.
3. Cuối log in một dòng cố định: `NỬA 1,2,3/6 · <x> tệp trên <tổng> · <y> phép · commit <sha ngắn>`. Hai nửa cùng commit, cộng x bằng tổng thì mới là một lượt đủ. Tổng đếm từ danh sách đăng ký `bocTep`, gồm cả tệp chuỗi. Tệp chuỗi tính cho nhóm 1.

Phép kiểm: với N = 6, hợp các nhóm bằng đúng danh sách đăng ký, không tệp nào ở hai nhóm; hai lần chia cùng tệp giờ cho cùng kết quả.

## Việc 3 · Chạy cùng lúc bước không chờ nhau

`scripts/check.mjs` thay chuỗi `&&` trong `npm run check`:

1. `build:server` trước, một mình. Đỏ thì dừng.
2. Rồi hai nhánh cùng lúc: ① `chayNhom` xong tới `sqld.run.js`; ② `tsc -p tsconfig.web.json --noEmit` và chín `kiem-*`. Bước `kiem-*` nào đọc `dist-server` hay ghi tệp chung thì xếp nối tiếp, ghi rõ trong mã.
3. RAM trống dưới 3 GB (`os.freemem()`) thì nhánh ② chạy sau nhánh ①, vì máy chủ SP ít RAM.
4. Một bước đỏ thì các bước khác vẫn chạy nốt để thấy hết lỗi; cuối cùng thoát mã khác 0. Bước bị giết (tín hiệu) tính là đỏ.
5. Cuối log: một bảng `bước · giây · đạt / ĐỎ`, rồi `CHECK ĐẠT` hoặc `CHECK ĐỎ: <tên bước>`.
6. Có `PISA_CHI_NHOM`: nửa có nhóm cuối chạy thêm nhánh ② và sqld; nửa kia chỉ chạy nhóm. Đo xong thấy lệch nhiều thì chuyển bớt, ghi số.

Kiểm bằng tay, dán log vào PR: làm hỏng tạm một `kiem-*`, một lỗi `tsc`, một phép kiểm máy chủ; mỗi lần cả lượt phải đỏ, mã thoát khác 0. Trả lại như cũ sau khi thử.

Trong kho có vài tệp nhắc lệnh check (`banChinh.tests.ts`, `prS6fA.tests.ts`, `sqld.run.ts`): xem có tệp nào đọc chuỗi `scripts.check` không, có thì sửa theo.

## Việc 4 · Ba tệp lâu nhất

`banChinh` (88 giây), `tongQuan`, `prYt4`. Đọc xem có tách đôi được mà mỗi nửa tự dựng dữ liệu. Tách được thì tách, giữ nguyên tên và số phép. Phải viết lại phép kiểm mới tách được thì **bỏ qua**, ghi lý do. `prYt4` đang nằm trong `GIU_CHUOI`: chỉ xem, không đưa ra khỏi chuỗi nếu đỏ khi chạy lẻ.

## Xong khi

- `npm run check` đủ: EXIT 0, số phép bằng trước.
- Hai lượt nửa trên cùng commit: `PISA_SO_NHOM=6 PISA_CHI_NHOM=1,2,3` và `4,5,6`, số tệp cộng lại bằng tổng.
- Bảng giờ trước / sau của cùng một máy cloud: một lượt đủ, và từng nửa.
- `ban-giao-dot-29.md` cùng thư mục: cách chạy nửa check, số đo, chỗ bỏ qua, mục "Chờ PTA".

**Tốc độ + compute (K18):** không đổi đường nào của web, 0 câu SQL thêm.

## Lời giao

> Làm Đợt 29 theo `docs/superpowers/specs/2026-12-24-tang-toc/ke-hoach.md`, Việc 1 đến 4, mỗi việc một commit, phép kiểm viết trước. Nhánh `claude/dot-29-check-nhanh` từ `origin/main` mới nhất. Chỉ sửa các tệp kế hoạch cho phép. Không bớt phép kiểm nào. Xong thì gộp main, chạy đủ mục "Xong khi", mở PR nháp. Không gộp, không deploy. Chỗ không rõ thì chọn cách ít đổi nhất và ghi "Chờ PTA".
