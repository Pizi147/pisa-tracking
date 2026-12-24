# SOS qua từng đợt, ghép vào bảng cũ (N426)

Mục tiêu: bảng Phân tích › SOS của Fast Track có thêm nhóm cột "So với MT trước" (Tiến bộ · Giữ nguyên · Kém đi), bấm số mở danh sách HV; ô xếp theo tuần / đợt Test / lớp / chi nhánh nằm ngay đầu bảng và nổi hơn.

Trạng thái: **chủ SP duyệt hết ảnh 24/12 chiều** (bảng ghép, tên ba cột, ô "Xem theo"). Panel Kém đi chưa vẽ riêng: làm cùng dáng panel Tiến bộ.

- Đọc trước: `grep -nE "^\| (N426|N218|N77|N57|N299) " plan.md`; khung `thiet-ke/v68/sos-ghep-bang-cu.html` (4 màn: đợt Test, tuần, panel Tiến bộ, panel Giữ nguyên; sáng và tối).
- Phiên: cloud, Opus 5.6 · effort high. Phương án B: Sonnet 5.6 · high. Nhánh `claude/sos-so-truoc` từ main.
- Skill: `thiet-ke` loại B từ bước 5 (mockup đã có), `impeccable`, `unslop`, `karpathy-guidelines`, `ponytail lite`. Không gọi agent bấm thử (K13).

## Luật

- Chỉ Fast Track. Lớp thường giữ nguyên từng cột.
- "MT trước" của một lượt = lượt đã chấm liền trước theo `attempt_no` trong CÙNG lộ trình (`cycle_id`), kể cả ngoài khoảng tuần đang lọc và kể cả khi HV học lớp hoặc chi nhánh khác lúc đó.
- Mức: Đạt 0 · SOS 1 · SOS 2 · SOS 3. Mức nhỏ đi = Tiến bộ; bằng = Giữ nguyên (gồm cả Đạt → Đạt); lớn lên = Kém đi.
- Một trong hai lượt thiếu điểm thì không so. Không nhảy qua lượt thiếu điểm để so với lượt xa hơn. Vì vậy ba cột cộng lại ít hơn Lượt MT; câu này ghi ở "Cách tính", không ghi trên bảng.
- Ghi vào tuần / đợt / lớp / chi nhánh của MT SAU. Hàng MT1 hiện "—", không hiện 0.
- Số đếm LƯỢT, không đếm HV.

## Tốc độ + compute (K18)

Thêm MỘT câu cho `/phan-tich/tong-hop?ct=ft`: lấy mọi lượt MT trước đó của các lộ trình có mặt, truyền danh sách bằng `json_each`. `phanLoaiCacLuot` vẫn gọi MỘT lần cho cả hai phần (trong khoảng + trước khoảng), không gọi hai lần. Trần ở `server/src/tests/tocDoDuong.ts` (24 câu ở dòng 1298, dòng đọc 819 / 1012 ở 2245) nâng đúng phần tăng thật, ghi lý do N426; ghi số trước / sau vào mô tả PR. `ct=thuong` không tăng câu nào. Thêm trần cho `/o` với cột mới.

## Dễ vấp nhất

1. Lượt trước ngoài khoảng chỉ dùng để SO: không được lọt vào Lượt MT, Kết quả, HV có Case, hay bất kỳ cột cũ nào (Việc 1).
2. Người đã lưu "Cột hiện" cũ trong trình duyệt phải vẫn thấy nhóm mới (Việc 2).
3. Người xem bằng quyền mở rộng của Xếp lịch (N218): mở danh sách không được thấy điểm, chỉ mức SOS (Việc 3).
4. Bảng 17 cột số ở 1440 và 1280 không cuộn ngang (Việc 2).

## Việc 1 · Tính ba cột

Tệp: `shared/domain/phanTich.ts:156–305`, `server/src/phanTich/tongHop.ts:158–330`.

- `NhomCot` thêm `'so-truoc'`; nhãn ở `nhomCotLabel` và `nhomCotNhanNgan`: "So với MT trước".
- Ba cột `COT_SO_TRUOC`, khoá `st-tien` · `st-giu` · `st-kem`, `donVi: 'dot-test'`, nhãn "Tiến bộ" · "Giữ nguyên" · "Kém đi", `goiY` ghi cách tính (luật ở trên, tối đa ba câu). `cotTongHopFor('ft')` = `[COT_LUOT, ...COT_KET_QUA, ...COT_SO_TRUOC, ...cotKyNangFor, ...COT_XU_LY]`.
- Hàm thuần `soVoiLuotTruoc(luot: { id; cycleId; attemptNo; loai }[]): Map<id, { truoc: id; kq: 'st-tien' | 'st-giu' | 'st-kem' }>` ở `phanTich.ts`. Máy chủ và phép kiểm cùng dùng.
- `tinh()`: khi `ct === 'ft'`, lấy thêm lượt trước khoảng; phân loại một lần; trong vòng `for a of attempts` thêm lượt vào tập của khoá tương ứng cho cha, con, tổng.

Phép kiểm (tệp mới `server/src/tests/soTruoc.tests.ts`, đăng ký ở `run.ts`):

- `ST-1`: hàm thuần, bảy trường hợp: SOS 3 → SOS 1, SOS 1 → Đạt (Tiến bộ); SOS 2 → SOS 2, Đạt → Đạt (Giữ nguyên); SOS 1 → SOS 2, Đạt → SOS 1 (Kém đi); MT2 thiếu điểm thì MT3 không so.
- `ST-2`: lượt trước nằm ngoài khoảng tuần, ở lớp khác → vẫn so; mọi cột cũ của bảng bằng đúng số trước khi thêm nhóm.
- `ST-3`: HV hai lộ trình → MT1 của lộ trình mới không so với MT cuối của lộ trình cũ.
- `ST-4`: tổng ba cột ở dòng Tổng = tổng các hàng, ở cả bốn cách xếp; lượt đã huỷ không tính.
- `ST-5`: `ct=thuong` không có khoá `st-…`, số câu không đổi.

## Việc 2 · Bảng

Tệp: `web/src/modules/phanTich/TongHopTestSos.tsx`, `web/src/index.css`.

- Nhóm mới ngay sau Kết quả. Số màu theo khung: Tiến bộ xanh, Kém đi đỏ, Giữ nguyên chữ thường; 0 xám. Hàng không có lượt nào so được hiện "—".
- Bề rộng (`rongCot`) theo khung: 1440 mọi cột số 62 px; 1280 kỹ năng 54–60, ba cột mới 78, "Chưa chốt PA" 76.
- `docCotHien`: đọc khoá cũ `pisa.phan-tich.tong-hop.cot-hien`; lưu khoá mới (thêm hậu tố `.2`). Chưa có khoá mới mà có khoá cũ → lấy lựa chọn cũ CỘNG nhóm mới. Người tắt nhóm mới sau đó thì tôn trọng.
- "Cột hiện" và Excel (`bangXuatTongHop`) có nhóm mới; Excel ghi số, không ghi "—" cho ô rỗng thì theo cách ô rỗng cũ đang làm.
- Ô "Chưa chốt PA": số chính đứng giữa cột, phần đuôi treo bên phải (`position:absolute; left:calc(100% + 1px)`, dòng ~245) để không đẩy lệch số.
- Dải "Cách tính": thêm một dòng cho nhóm mới.

Phép kiểm: `ST-6` (Excel có ba cột đúng chỗ, đúng số); ảnh 1440 + 1280, sáng + tối, đủ bốn cách xếp; đo máy: không ô nào tràn chữ, không cuộn ngang.

## Việc 3 · Bấm số mở danh sách

Tệp: `shared/domain/bangLuot.ts`, `server/src/phanTich/tongHop.ts:~365–412`, `web/src/ui/BangLuotPanel.tsx`.

- `/phan-tich/tong-hop/o` với `cot = st-…` trả `kieu: 'so-truoc'`. Mỗi dòng thêm `soTruoc: { mt, tuan, muc, ovr }` của lượt trước; phần còn lại dùng `dongLuotDiemCua` cho CẢ lượt trước và sau trong một lần gọi.
- Cột: Học viên (lớp ở dòng dưới) · MT (`MT2 → MT3`, tuần ở dòng dưới) · Mức SOS trước → sau · OVR trước → sau và +/− · Kỳ vọng · Thiếu.
- Chia nhóm ngay trong danh sách, có số: Tiến bộ = Hết SOS · Nhẹ hơn; Giữ nguyên = Vẫn SOS, tăng điểm · Vẫn SOS, chưa tăng · Vẫn đạt; Kém đi = Nặng hơn · Mới SOS. "Tăng điểm" = OVR sau lớn hơn OVR trước. Nhóm rỗng thì ẩn.
- Bấm một dòng mở như các danh sách MT khác; không panel lồng panel.
- Nhánh `ngoai` (N218, N77): không trả điểm, chỉ mức SOS của hai lượt.

Phép kiểm: `ST-7` (số dòng = số ở ô, cả bốn cách xếp, cả dòng con và Tổng); `ST-8` (nhóm "tăng điểm" đúng theo OVR; tổng các nhóm = số dòng); `ST-9` (người Xếp lịch ngoài chi nhánh: không có `ovr`, `kyVong` trong gói trả về).

## Việc 4 · Ô xếp ngay đầu bảng

Tệp: `web/src/modules/phanTich/TongHopTestSos.tsx:61, 406, 430, 445`, `web/src/modules/phanTich/dungChung.tsx:135`.

- Bỏ ô thả xuống "Theo tuần ▾" ở hàng lọc. Tiêu đề thẻ bảng thành "Xem theo" + ô đoạn `Tuần | Đợt Test | Lớp | Chi nhánh`, cùng dáng ô đoạn "Fast Track | Lớp thường"; bên cạnh là số dòng ("13 tuần"). Đang xem một chi nhánh thì ẩn "Chi nhánh".
- Lớp thường cũng dùng ô này (cùng trang, cùng chức năng).
- Địa chỉ trang và lựa chọn đang nhớ giữ nguyên tham số cũ. Bàn phím đi được, có viền focus.

Phép kiểm: `ST-10` (tham số cũ `theo=dot` vẫn mở đúng); ảnh như Việc 2.

## Xong là gì

- Mọi phép `ST-…` đạt. Phép kiểm cũ đụng số cột hoặc ô xếp: giữ mã, sửa ca, ghi lý do N426 (`phanTich, prHk2, prLt2a, prMon, prOv11h, prOv12d, prPb2a, prPtPanel, prSos, prUx1`).
- `kiem.mjs --tu 1280 --bo 63,19` trên tệp vừa sửa, kết quả dán vào mô tả PR. `npm run check` đầy đủ sau khi gộp main, EXIT 0 và mọi kiem-*.
- Mô tả PR: bảng truy vết khung → thành phần → ảnh (có dòng GIỮ / BỎ), số đo tốc độ, bảng K19 cho phần quyền xem, mục "Để bấm thử cuối", chú thích `ponytail:`.
- `ban-giao-sos-so-truoc.md` và `khop-khac.md` cùng thư mục. PR nháp, không tự gộp, ảnh không commit.
