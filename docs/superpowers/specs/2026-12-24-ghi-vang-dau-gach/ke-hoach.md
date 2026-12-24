# Đợt 26 · Ghi vắng bằng dấu "-"

Mục tiêu: nhìn ô điểm là biết phải làm gì (trống = chưa có điểm), biết trước bài dời đi đâu khi ghi vắng, và không ai mất lần vắng vì xoá nhầm dấu "-".

Trạng thái: chủ SP ĐÃ DUYỆT mockup (24/12, "còn lại oke nhé duyệt nhé"). Giao phiên ngay từ main.

- Đọc trước: `../2026-12-24-ghi-vang-dau-gach-design.md` (10 mục, bảng "Cách làm") · mockup `thiet-ke/v65/ghi-vang.html` (nền tối: thêm `#toi`) · `grep -nE "^\| (N410|N342|N314|N204|N161|N134|N130|N57|N38) " plan.md`.
- Phiên: cloud, Opus 5.6 · effort high. Phương án B: Sonnet 5.6 · high. Nhánh `claude/dot-26-ghi-vang` từ main.
- Skill: `karpathy-guidelines`, `ponytail` (lite ở giao diện), `thiet-ke` loại A (mockup đã duyệt, không vẽ lại). Không gọi agent bấm thử.

## Ràng buộc chung

- KHÔNG đổi luật dời và huỷ (N38, N342), quyền ghi và gỡ vắng, chuông. KHÔNG migrate, không sửa dữ liệu đang có. `absence.ts` giữ nguyên; `reportRegularNoShow` (`server/src/normal/regular.ts`) chỉ thêm cờ `hoanTac` ở Việc 4.
- Máy chủ tính "lần này sẽ ra sao", web chỉ vẽ. Không tự suy số lần vắng ở web: ô có thể đã vắng một lần mà không còn dấu.
- Chữ trên màn đúng như mockup: "vắng W2 SEP", "→ W3 SEP", "Vắng → W4 SEP", "Vắng → huỷ bài", "Bỏ vắng, về W2 SEP". Mã tuần qua `tuanLich`. Chữ mới có bản EN ở `shared/i18n/en/dot26.ts`, đăng ký một dòng ở `en.ts`.
- Mỗi việc: viết phép kiểm, thấy đỏ, sửa, thấy xanh, commit. Phép kiểm máy chủ ở tệp mới `server/src/tests/dot26Vang.tests.ts` (mẫu: `prBpxl2.tests.ts:47–61`), đăng ký một dòng ở `run.ts`.
- Phép kiểm cũ trái luật mới thì giữ mã, sửa ca kèm lý do: `prMtVang.tests.ts`, `mtTrangThai.tests.ts:105`, `chamDiem.tests.ts:250`, `prHslLt.tests.ts:65`.
- Số dòng dưới đây đo trên main `188bb3fde`; lệch vài dòng thì tìm theo tên hàm.
- Nhánh `giao-dien-dong-bo` chưa vào main và cũng sửa vài dòng ở `LuoiThuong.tsx`, `LuoiFT.tsx`, `HopKyNang.tsx`, `HopNhapDiem.tsx` (gộp thử sạch). Không sửa màu, cỡ chữ, khoảng cách ngoài phạm vi. PTA báo khi nhánh đó vào main thì kéo main, rồi mới chụp ảnh.

**Tốc độ + compute (K18).** Ô điểm: 0 câu SQL thêm, chỉ thêm trường nhỏ vào ô nhập được. Lưới Kế hoạch Test lớp thường: 0 câu. Danh sách lớp Kế hoạch Test: thêm đúng MỘT câu gộp cho mọi lớp thường; nâng trần ở `server/src/tests/tocDoDuong.ts` (1202–1206 số câu, 2174–2178 số dòng) đúng 1 câu, kèm lý do. Ghi số đo trước và sau vào mô tả PR.

## Dễ vấp nhất (mỗi dòng có phép kiểm ở việc ghi trong ngoặc)

1. Xoá trống ô ở TUẦN MỚI: không được gỡ vắng, bài đứng yên ở tuần mới (Việc 2).
2. Bấm nút nổi khi chữ trong ô đã gõ dở, hoặc bấm trượt ra ngoài: không ghi vắng hai lần, không mất chữ (Việc 2).
3. HV vắng W2 dời W3, đang xem W4: ô phải là "ô của tuần khác", không hiện như ô trống phải nhập (Việc 2).
4. Bỏ vắng khi tuần mới ĐÃ có điểm (`giuLich`): bài đứng yên, điểm còn, không có Hoàn tác (ghi lại "-" sẽ cất điểm) (Việc 4).
5. Bỏ vắng một bài mà tuần cũ đã qua từ 2 tuần, rồi bấm Hoàn tác: bài phải về lại đúng tuần mới, KHÔNG thành "Đã huỷ" (Việc 4).
6. Bấm trong hộp nhỏ ghi vắng ở Kế hoạch Test làm đóng luôn hộp kỹ năng bên dưới (Việc 5).

## Việc 1 · Một hàm nói trước kết quả

Tệp: `shared/domain/vang.ts`, `server/src/normal/regular.ts` (`skillSchedule` ~1444), `server/src/fasttrack/attempts.ts` (~640), `server/src/keHoach/keHoachTest.ts` (`oKyNangCua` 326–356), kiểu ở web.

```ts
export type VangRa = { kq: 'doi' | 'huy' | 'khong-du-thi'; tuanMoi: string | null };   // tuanMoi: thứ Hai, YYYY-MM-DD
export function vangSeRa(o: { thuong: boolean; lan: number; tuanThi: string | null; homNay: string; ketThuc: boolean }): VangRa | null;
export function chuNutVang(v: VangRa | null, homNay: string): string;   // null → "Vắng"
export function oVang(o: { noShow: boolean; khongDuThi: boolean; movedFromStart: string | null; weekStart: string | null; tuanXem: string }):
  { hienDau: boolean; duoi: { chieu: 'den' | 'tu'; tuan: string } | null };
```

- `vangSeRa` gọi `chuyenVang` / `luatVangThuong` sẵn có, không chép luật. `ketThuc` → `khong-du-thi` (như `regular.ts:953`, `attempts.ts:2677`, `absence.ts:917`). `tuanThi` null → null.
- `chuNutVang`: dời → "Vắng → W4 SEP"; huỷ và không dự thi → "Vắng → huỷ bài".
- `oVang`: không vắng → `{false, null}`; không dự thi → `{true, null}`; `tuanXem` là tuần của dấu → `{true, den weekStart}`; còn lại → `{false, tu movedFromStart}`.
- Máy chủ gắn `vangRa` vào ô, chỉ khi người xem nhập được và ô chưa có điểm. Lớp thường: `ketThuc` và `v.weekStart` có sẵn. Mock: `lan = view.absenceMoveCount`, `ketThuc = cls.status === 'finished'` lấy từ dòng lớp đã nạp, không hỏi từng ô. Kế hoạch Test: `row.absence_move_count` đã có trong `loadSkillRows`.
- Xoá `vangSeRa` cục bộ ở `web/src/modules/fasttrack/HopThaoTacMt.tsx:26`, dùng trường này.

Phép kiểm: `vangSeRa` đúng bằng kết quả ghi thật ở sáu ca: lớp thường lần 1, lần 2 (vẫn dời), tuần thi qua 2 tuần; Mock lần 1, lần 2 (huỷ); lớp đã kết thúc. `oVang` đủ bốn ca, thêm ca vắng nối W2 → W3 → W4 xem ở W3 và W4. Người chỉ xem không có trường `vangRa`.

## Việc 2 · Ô điểm lớp thường (mục 1, 2, 3, 5, 7)

Tệp: `web/src/modules/fasttrack/ScoreEntry.tsx` (`ODiemThuong` 443–735), `web/src/modules/cham/LuoiThuong.tsx` (428, ~575), `web/src/modules/cham/MotKyNang.tsx` (310, ~372). Tệp mới cho nút nổi: `web/src/modules/fasttrack/NutVangNoi.tsx`.

- `ODiemThuong` vẽ theo `oVang(...)`, cộng dấu vừa gõ khi lưới chưa tải lại (`dauTam`). Tuần xem trống thì lấy thứ Hai của `sheet.today`.
- Tuần mới: ô trống, tổng số câu có sẵn, dưới ô "vắng W2 SEP" (`chuDoiVang`, `shared/domain/lichMt.ts:276`). Gõ điểm là lưu, gõ "-" là vắng tiếp, xoá trống không gọi máy chủ.
- Tuần cũ: ô "-", dưới ô "→ W3 SEP" (nay chưa có dòng này), xoá "-" ở đây vẫn là bỏ vắng.
- Mọi chỗ đọc dấu trong ô (`diemDaLuu`, `goLaiDau`, `titleDiem`, nhánh chỉ đọc) cùng theo `hienDau`.
- Bài chưa tới tuần: gõ "-" vẫn vô hại như nay, không hiện nút Vắng.
- `NutVangNoi`: hiện khi ô trống đang có con trỏ và chưa gõ; đặt nổi dưới ô, thay chỗ dòng "vắng …", không đẩy hàng; `tabIndex={-1}`; giữ con trỏ khi nhấn chuột (`onMouseDown` chặn mặc định) để không kích lưu ô. Kiểu theo mockup: cao 28, đệm ngang 9, viền, bo 8, bóng, chữ 14 đậm 600 màu nhấn; sẽ huỷ thì màu `--late`. Bấm = đúng đường ghi "-" sẵn có, câu báo sẵn có kèm Hoàn tác.
- "Ô của tuần khác" (~575) tính cả HV vắng W2 dời W3 khi đang xem W4.
- `LuoiThuong.tsx:428` và `MotKyNang.tsx:310`: ô vắng ở tuần mới là CHƯA có điểm; chỉ "không dự thi" mới coi là xong. Dòng "Đã dời sang …" ở `MotKyNang` bỏ khi đang ở tuần mới. `MotKyNang.tsx:187` (Fast Track) để nguyên, chỉ thêm phép kiểm.

Phép kiểm: ba ca ở "Dễ vấp nhất" 1–3 (máy chủ: xoá trống ở tuần mới không có lời gọi gỡ dấu, tuần môn và dòng điểm không đổi); số "Còn trống" ở Lịch Test, số ô "Chỉ ô còn trống", số bài chờ chấm của cùng lớp cùng tuần bằng nhau khi có một HV vắng.

## Việc 3 · Mock Test (mục 2, 4)

Tệp: `web/src/modules/fasttrack/HopNhapDiemHop.tsx` (`nhanVang` 147, `menuDau` 482–493).

- Mock nhập điểm trong hộp neo tại ô, nên nút "Vắng → …" nằm thấy ngay trong hộp khi ô chưa có điểm, cùng kiểu `NutVangNoi`. Bỏ mục "Vắng" trùng trong ⋯.
- "Bỏ vắng" trong ⋯ của hộp (đang có, cờ `daChot.goDuoc`) đổi chữ thành "Bỏ vắng, về W2 SEP" và có cả ở tuần thi bù. Lệnh và câu báo giữ nguyên.

Phép kiểm: HV vắng lần 1 thấy "Vắng → W4 SEP"; vắng lần 2 thấy "Vắng → huỷ bài" và ghi xong bài thật sự huỷ.

## Việc 4 · ⋯ và cột Kết quả lớp thường (mục 4, 6, 8)

Tệp: `web/src/modules/cham/LuoiThuong.tsx` (`useMenuOThuong` ~480–520, `KetQua` ~699, bề rộng cột 395–401), `web/src/modules/fasttrack/LuotThuongPage.tsx`.

- ⋯ thêm "Bỏ vắng, về W2 SEP" khi ô ở tuần mới, có dấu và `s.goDau`. Câu báo "Đã bỏ vắng …" sẵn có (`LuoiThuong.tsx:258`) thêm Hoàn tác. Máy chủ trả `giuLich` (tuần mới đã có điểm) thì không có Hoàn tác.
- Hoàn tác đi đúng đường ghi "-" kèm cờ `hoanTac: true`. Không gửi "-" trần: tuần cũ đã qua từ 2 tuần thì luật vắng sẽ huỷ bài. Máy chủ chỉ nhận cờ khi lần gỡ gần nhất của ô (nhật ký `regular.no_show_cleared`) do chính người đó và còn trong `duocHoanTacVang`; nhận thì bỏ qua nhánh "không dự thi" và dời về đúng tuần trước khi gỡ (`before.week` của dòng nhật ký đó). Ngoài cửa sổ thì coi như không có cờ. Không dời hộ khi tuần đó đã có điểm hay lịch đã đổi: báo như câu lỗi sẵn có.
- Mục "Vắng" đổi thành `chuNutVang(...)`, mở hộp nhỏ neo tại ô có ô Lý do (Việc 5), không mở tấm nửa màn.
- `KetQua` nhận tuần đang xem: không ghi "L dời sang W3 SEP" khi đang đứng ở chính W3 SEP, thay bằng dòng môn còn thiếu như HV khác. Sửa cả ba nơi gọi (`LuoiThuong.tsx:561`, `:677`, `LuotThuongPage.tsx:233`).
- Bảng nửa màn (chỗ 678 px): cột sửa được 106 (ô 98 × 42), cột chỉ đọc 78, Kết quả 140 (bốn môn cùng sửa thì 120), cột tên co giãn; ⋯ xuống tầng dưới của ô như dạng `gon`. Cột Kết quả không đè cột bên. Đo bằng máy ở 1440 và 1280, cả lớp bốn môn cùng sửa.

Phép kiểm: bỏ vắng rồi Hoàn tác trả đủ dấu, tuần môn, nguồn lịch (`plan_source_truoc_vang`), và số lần vắng không tăng (đếm từ nhật ký, `regular.ts` ~1078: gỡ rồi ghi lại vẫn là cùng lần); ca tuần cũ đã qua 2 tuần (thi W2, dời W3, hôm nay W4); cờ `hoanTac` của người khác hoặc quá giờ không có tác dụng; ca `giuLich` giữ điểm.

## Việc 5 · Hộp kỹ năng của Admin (mục 9)

Tệp: `web/src/modules/test/keHoach/HopKyNang.tsx` (`DongKyNangHop` 503+, nơi gọi 492), `web/src/modules/fasttrack/HopThaoTacMt.tsx`, dùng `web/src/ui/HopNeo.tsx`.

- Dưới chip tuần của kỹ năng: "vắng W2 SEP" khi có `doiTu`.
- `HopThaoTacMt` nhận thêm `neo?: HTMLElement | null`: có `neo` và thao tác là `bao-vang` thì vẽ trong `HopNeo` ngay dưới nút. Dòng đầu nói kết quả của đúng lần này: "Dời L sang W4 SEP", "Vắng lần 2: huỷ bài L", hoặc "Đã qua 2 tuần: huỷ bài L". Dưới là ô Lý do (gợi ý "Ví dụ: HV ốm, phụ huynh đã báo"), Đóng, Ghi vắng. Các thao tác khác của hộp giữ nguyên.
- Bấm trong hộp nhỏ không đóng hộp kỹ năng; Esc đóng hộp nhỏ trước. Quyền `coSua` như nay.

Phép kiểm: máy chủ trả `vangRa` cho Admin đúng ba câu trên. Phần bấm ghi vào "Để bấm thử cuối".

## Việc 6 · Ô số "Vắng" cho lớp thường (mục 10)

Tệp: `server/src/keHoach/tinVang.ts`, `server/src/keHoach/keHoachTest.ts` (`danhSachLop` ~217–230, `luoiThuong` ~1100–1128), `web/src/modules/test/keHoach/kieu.ts`, `LopKeHoach.tsx:69` và `LuoiKeHoach.tsx:113` cùng thư mục, `web/src/modules/test/KeHoachTestTab.tsx`, `server/src/tests/tocDoDuong.ts`.

- Lớp thường KHÔNG ghi `no_show_settled_at` khi dời, nên `VANG_TUAN_SQL` và `laVangTuan` không đếm được. Thêm cặp cùng luật ở `tinVang.ts`:

```ts
/** Lớp thường: dấu "-" của tuần này, môn đang giữ ở tuần SAU tuần của dấu (K5-05: dấu muộn hơn tuần môn là dấu cũ, bỏ qua). Hai tham số ? = cùng thứ Hai. */
export const VANG_TUAN_THUONG_SQL: (sc: string, tuanMon: string) => string;   // tuanMon = biểu thức week_start của tuần môn
export const laVangTuanThuong: (o: { cu: boolean; tuanDau: string | null; tuanMon: string | null }, tuan: string) => boolean;
```

- `danhSachLop`: một câu gộp cho `thuongIds`, đếm HV khác nhau theo lớp, HV đang ở lớp và đang học, lượt `progress` / `final` / `checkpoint` chưa huỷ, `LUOT_HIEN_TAI_SQL`. Đổ vào `vangTuanNay` sẵn có.
- `luoiThuong`: cờ `vangTuan` từng HV từ `bundle.scores` và `tuanDau` đã nạp.
- Web: `HangThuong.vangTuan`; bỏ điều kiện `loai === 'ft'` ở `LopKeHoach.tsx:69`; ở `KeHoachTestTab.tsx` lọc "vang" nhận cả hai loại lớp, bấm số thì giữ loại lớp đang xem, tổng và danh sách cùng một tập.
- Không gọi `capNhatTinVang` cho lớp thường (không thêm chuông).

Phép kiểm: số ở hàng lớp bằng số cờ trong lưới ở bốn ca: vắng một môn, vắng hai môn (đếm 1 HV), không dự thi (0), dấu cũ của lịch trước (0); HV tạm dừng không đếm; lớp Fast Track giữ số cũ.

## Bảng thao tác trước và sau (K11)

| Thao tác | Trước | Sau |
|---|---|---|
| Gõ "-" ở ô trống | Vắng | Vắng |
| Xoá trống ô ở tuần mới | Bỏ vắng, bài về tuần cũ | Không làm gì |
| Xoá "-" khi xem tuần cũ | Bỏ vắng | Bỏ vắng |
| Bỏ vắng ở tuần mới | Xoá "-" trong ô | ⋯ "Bỏ vắng, về …", có Hoàn tác |
| Vắng kèm lý do | ⋯ "Vắng", tấm nửa màn | ⋯ "Vắng → …", hộp nhỏ tại ô |
| Vắng ở Mock | ⋯ "Vắng" | Nút trong hộp nhập điểm |
| Vắng ở Kế hoạch Test | Tấm nửa màn | Hộp nhỏ dưới nút |

## Câu hỏi logic (dán bảng `mã | trả lời | phép kiểm` vào mô tả PR)

C3 (số bằng danh sách mở ra), E5 (Hoàn tác trả đủ), F3 (quyền: gọi thẳng máy chủ), H1 (mọi nơi cùng một số), U5 (không khối rỗng). Nhóm U trả lời theo hai vai GV và Admin.

## Xong là gì

1. Sáu việc đã commit, tệp `ban-giao-dot-26.md` ở thư mục này, có mục "Để bấm thử cuối" (thao tác tay cần bấm, theo vai GV và Admin) và mục "Cần thử trên bản chép" (K22: phiên cloud không có bản chép, PTA thử ở máy: 34 ô đang hiện sẵn "-" phải thành ô trống kèm "vắng …", bỏ vắng và Hoàn tác trên ba ô thật).
2. `git fetch`, gộp main, `npm i --no-save --ignore-scripts @sqld/linux-x64`, `npm run check` đầy đủ: EXIT 0, đủ mọi `kiem-*`, không có "SQLD: BỎ QUA".
3. `kiem.mjs --tu 1280 --bo 63,19` trên tệp giao diện vừa sửa.
4. Ảnh cả màn 1440, sáng và tối, dữ liệu giả: sáu bước của một ô lớp thường, hộp Mock, hộp nhỏ của Admin, danh sách lớp thường có ô số Vắng, bảng nửa màn ở 1440 và 1280; mỗi ảnh đặt cạnh khung mockup. Ảnh không commit.
5. Mở PR, báo PTA số PR và số phép đạt. Không tự gộp: chủ SP duyệt ảnh trước.
