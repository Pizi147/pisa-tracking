# Bàn giao · phiên giao diện (Hồ sơ HV mới + đồng bộ toàn web)

Viết 23/12/2026, từ phiên "PTA Design UI/UX" (`local_9752be68-a7d3-4ef3-99a1-ad3e13d18661`). Nhánh `giao-dien-dong-bo`, worktree `.claude/worktrees/giao-dien-dong-bo`. Chưa đẩy, chưa có PR.

## Đang ở đâu

| Việc | Trạng thái |
|---|---|
| Hồ sơ HV mới, phần 1–7 | Xong. Chủ SP duyệt ảnh 23/12: "Đúng ý rồi" |
| Hồ sơ HV mới, phần 8 (lộ trình đã đóng, Nhận xét cuối, gỡ khối cũ, `khop-khac.md`) | Xong 23/12, kèm N391. Ảnh đã gửi, chủ SP chưa duyệt |
| Đồng bộ, bước 1 và 2 (kiểm kê, mockup `thiet-ke/v60`) | Xong, chủ SP duyệt phương án ② có chọn lọc |
| Đồng bộ, bước 4 (4.0 → 4.6) | Xong 24/12. Ảnh chưa duyệt. Bảng ở `khop-khac.md` phần B |
| Bước 5: kéo main lần nữa, check đầy đủ, một PR | Chờ PTA xếp lượt check |

Từ 23/12 tối phiên "PTA Design UI/UX 2" (`local_707aa269-3235-4293-acd2-5b0405da106c`) làm tiếp. Phiên PTA Plan mới (`local_24a4eb1d-4b5b-420f-8e8a-d47452337b41`) nhắn khi mỗi đợt gộp xong. Kéo về bằng `git merge origin/main`, không rebase.

## Đọc theo thứ tự

1. `ke-hoach.md` và `kiem-ke.md` cạnh tệp này. Mục "Chuyển PTA" và "Để làm ở Bước 4" của `kiem-ke.md` là danh sách việc nhỏ đã hứa.
2. `../2026-12-22-ho-so-hv-hanh-trinh/ke-hoach.md` ("Luật bao trùm", "Phần 8") và `thiet-ke.md` cạnh đó.
3. Mockup: `thiet-ke/v57/ho-so-hv.html`, `thiet-ke/v60/dong-bo.html`. Ảnh mockup gốc: `D:\Github\Pisa-tracking\docs\anh\ho-so-hv-22-12\anh-abc\c-1440-*.png`.
4. `plan.md`: N354, N372–N375, N379, N383 (`git show origin/main:plan.md | grep "^| N383"`).

## Chủ SP đã dặn

- Làm hết ở nhánh riêng, "không merge vào bản main chính khi chưa làm xong hết". Xong hết mới rà và bấm thử một đợt.
- Thuần UI/UX. Logic và luồng việc đưa PTA.
- Panel công việc: "giữ giao diện như hiện nay nhưng thêm đề xuất 2 và 3". Đề xuất 2 = điểm thành năm ô; 3 = nhận xét hai cột, tên kỹ năng | lời. Không làm đề xuất 1.
- "Giống Mockup càng giống càng tốt". Muốn làm khác thì hỏi trước, đừng tự vẽ lại.
- Biểu đồ có bóng mờ và có đường trên lớp. Biểu tượng dùng bộ của Công việc, không tự đặt.
- Chỉ ghi tuần thi thật của Mock Test, không ghi tuần gốc (N383). `MockDetailPage.tsx` thuộc Đợt 18.
- Thông tin chủ yếu về HV, không badge về phụ huynh. TVV vẫn có ở thông tin chung. "+ Task" là nút chính.
- Hỏi duyệt ảnh thì đính kèm ảnh ngay trong lượt đó.

## v60 đã duyệt

Bo góc 4 / 8 / 12 / tròn. Nút cao 36 / 32 / 28. Mỗi loại một kiểu rê chuột. Hộp cạnh nút và menu bo 12. Gia hạn, S Ex, Thêm / Sửa tutor, Xuất số buổi đổi thành hộp cạnh nút; Gộp tên gõ tay thành panel. Giữ hàng nút tuần và ba hộp phủ kín màn (Thêm học viên, Tạo nhiều lớp, Xếp nhiều MT). Ô nền đỏ và cặp hồng / xanh chỉ dùng ở Hồ sơ HV. Panel GV chấm Speaking đè lên panel việc: để nguyên. Màn đăng nhập, đăng ký, quên mật khẩu, tài khoản được đồng bộ hình, giữ thao tác và chữ ở v59, N376, N380.

## Phần 8, ngoài điều kế hoạch đã ghi

- Nhận xét cuối gồm khối `KetLuanKhoa` ở `StudentDetailPage.tsx` (HV 69 và 168): nền đang tối hơn thẻ khác.
- Gỡ: `DauHoSo`, `HanhTrinh`, `HanhTrinhKyNang`, `BieuDoD`, `CacLoTrinh`, cùng `KhoiMockTest` và import `NutLuat` thừa trong `StudentDetailPage.tsx`. Giữ `ChuongLop`; `toneHuong`, `chuKetQuaGon`, `DongCacLoTrinh`, `TenLoTrinh` còn nơi dùng thì giữ.
- `nutViec`, `chuViec`, `NHOM_PANEL` đang nằm ở `DauHoSo.tsx` mà `CanChuY.tsx` dùng: chuyển đi trước khi gỡ.
- Phép kiểm `prVaiB` đòi `HanhTrinh.tsx` còn `<ChuongLop ` và `scrollIntoView`: trỏ sang khối mới, ghi lý do.
- Mở lại v57 thì sửa: bỏ "Chưa liên hệ được" (N100), Fast Track không có ô Nhận xét cuối, câu "đang học sẽ bỏ", biểu tượng Cần chú ý.
- Khung ba bước cho Công việc chỉ là đề xuất: chưa ghi vào v60.

## Lệch nhỏ đã thấy, chưa sửa

- HV 432 mở biểu đồ ở 3 tháng, mockup 16 tuần mở Toàn bộ.
- HV 387: bốn dòng "Writing Task 1 · Đã rút (sửa điểm)" lặp ở cột Case của bảng Hành trình.
- HV 799: chip "Hệ thống đóng · Quá hạn > …" bị cắt chữ.
- Nút "‹ Học viên & Lớp" chữ xanh, mockup trắng. Thanh menu trên khác mockup: là vỏ app, làm ở 4.1.

## Chưa kiểm

`npm run check` đầy đủ chưa chạy lần nào trên nhánh; hỏi PTA lượt.

## Để bấm thử cuối

Không bấm thử theo vai ở từng phần (N392, PTA chuyển lời chủ SP 23/12 tối: "Chỉ khi nào tôi duyệt một cái gì đó thì hãng bấm thử thôi"). Mỗi phần vẫn mở đúng màn vừa sửa, chụp ảnh, chạy máy kiểm. Ca cần bấm tay ghi thêm vào đây, bấm một lượt sau khi chủ SP duyệt ảnh cả nhánh, PTA báo lúc nào bấm.

- Phần 1–7: chép SĐT · khung thi thật với vai GVCN / Head và ở 1280 · gia hạn · Huỷ hẹn · sửa lựa chọn Học tiếp / Kết thúc đã lưu · panel Lộ trình mới từ Công việc · 7 lộ trình ở 1280 · mục ⋯ theo vai · hộp Sửa lịch thi khi đã chốt ngày · "Điền Target" · so số với phiếu Test · hồ sơ lớp (`classes/TienDoLop.tsx`) · vai TVV / BPXL ở tab Hành trình · mở vi phạm từ bảng.
- N391, nút Đổi ngày ở dải "Sắp chuyển" (đã dựng): đổi tuần rồi Lưu thì dải ghi tuần mới, Hoàn tác về tuần cũ · quyết định chốt ở Cuối khoá đổi tuần thì hướng giữ nguyên, bị đổi thì báo PTA · GVCN không thấy nút · quyết định Tạm dừng / Kết thúc học không có nút.
- Phần 8: xem lộ trình cũ rồi về lộ trình hiện tại (nhãn "Lộ trình cũ" cạnh tên hiện rồi mất, N401 ⑨) · HV không còn lớp đang học vẫn mở được lớp cũ · viết / sửa Nhận xét cuối.
- Bước 4: Gia hạn, S Ex, Thêm / Sửa tutor (kể cả sửa từ panel tutor và "+ Thêm «…»" từ panel Gộp), Xuất số buổi: hộp mở cạnh nút, gõ dở rồi đóng thì hỏi trước · Gộp tên rồi Hoàn tác.
- Kéo main: Học tiếp (giữ lớp, đổi lớp, hẹn tuần) rồi Đổi, không gõ gì, lưu: số giữ nguyên; đổi sang Lộ trình mới / Kết thúc rồi Hoàn tác · Cuối khoá chốt nhiều HV rồi Hoàn tác cả lượt · Chỉ ghi nhận / Xử lý rồi Hoàn tác · hộp "Đưa vào lần xử lý đang có?" · panel Trả lại, Báo PH nhiều HV, lượt Phối hợp SOS đang chờ (chưa có ảnh) · bài không thuộc lộ trình nào hiện ở lộ trình đang học, có link lớp cũ.
- N412: Ghi chú ở hồ sơ lưu trữ và lộ trình cũ · Lead TVV, người nhiều vai có TVV · chữ chưa lưu mà bấm sang trang khác thì hỏi trước · Lịch sử và "Sửa cả lớp" của vai khác không còn dòng Ghi chú · Sửa thông tin bởi QT, CX, GVCN không làm mất Ghi chú đang có · GVCN nhận vi phạm bị trả lại, sửa rồi Gửi lại.
- Dòng Ghi chú (`hoSo/GhiChuHv.tsx`): đã bấm bằng CX (sửa, chặn rời trang, lưu, Hoàn tác, xoá hết), GV và Admin (chỉ đọc). Còn GVCN, Head, TVV; hồ sơ đã lưu trữ và lộ trình cũ.
- Ô Overall của bảng điểm SOS: đã mở bằng QT và GV ở 1440, 1280 (panel việc chính, việc GVCN meeting). Còn Meeting CX/GĐCN, tab Đang theo dõi, hồ sơ HV.
- Đề xuất 2, 3: dòng điểm người đã sửa chữ thì giữ chữ · nhận xét có bản Dịch · việc Báo cáo PH gộp nhiều HV.

## Phải ghi vào `khop-khac.md` khi viết

- Khác mockup, chủ SP đã nghe: biểu tượng Cần chú ý; hộp Liên hệ không có dòng Phụ huynh (`HIEN_PH`); phần gập "Lớp đã học".
- Khác bản cũ: mọi Case mặc định gập; bỏ ⓘ "Tiến độ trên lớp" (khoá dịch ở `uiHoSoHv2.ts` có thể thừa); Ý thức ở Hành trình gom theo lần xử lý; bỏ chọn giai đoạn, trục tuần, xem gọn; khối "Các lộ trình" thành hàng lộ trình + hàng Thi thật; tab đổi tên "Hành trình"; "Thôi" thành "Huỷ thay đổi"; "Người làm" thành "Người thực hiện"; SĐT bấm để chép thay vì gọi; bỏ hàng TVV trong hộp Liên hệ; bỏ tuần gốc; biểu đồ mở ở lần gần nhất có điểm.
- Giữ thêm ngoài mockup: KET / PET và lớp thường dùng ngăn cũ; năm nút môn thay vì bốn; trong khung thi thật có Lịch sử, Tuần dạy, Ghi chú, Ghi nhận theo tuần, Tạo việc, hạn gia hạn, Huỷ hẹn, Quay lại học; cỡ số khung 26 thay 24 / 28 / 36; Hoàn tác Học tiếp đổi lớp dùng bản chụp `dao`.
- Tab Ý thức giữ thêm: lọc "Mọi nhóm", "n lần", mũi tên bung Tuyến, Khôi phục, thu hồi, dòng lớp cũ mờ, Sửa / Rút tình hình, lượt SOS đã xong hiện sẵn, chip mức SOS, nút Hỏi tình hình. Tình hình đang mở và lịch sử gộp một thẻ. Bỏ tên người xử lý ở dòng đang chờ, dòng thu hồi hiện tên ở cột cuối.

## Bẫy

- Thư mục làm việc hay tự nhảy về kho chính: mọi lệnh mở đầu bằng `cd` vào worktree. Không commit, không `git add` ở thư mục chính. Không `git stash` trần.
- Không sửa `server/src` ngoài `tests/`. Chữ mới qua `t()` + `shared/i18n/en/`. Màu qua token.
- Thêm tệp ts / tsx mới: `node scripts/man-gv.mjs`, commit `scripts/man-gv.json`.
- Phép kiểm máy chủ đọc chữ và lớp trong tệp web. Đỏ vì đổi khung thì trỏ sang khối mới kèm lý do, không xoá điều đang giữ. Hay gặp: không `<button>` trong `<th>`; `<table>` chỉ ở `ui/Bang.tsx`; nút thoát là "Đóng"; không chữ Việt trần ngoài `t()`; cỡ chữ `.hs-` chỉ 15 · 18 · 21 · 52; `run.ts` (PR-H) cấm một số chữ cũ kể cả trong chú thích.
- Đổi hộp giữa màn: grep `server/src/tests`, `scripts/kiem-hop-neo.mjs`, `scripts/kiem-khuon-panel.mjs` trước.
- Tên lớp css ngắn trùng phủ định JS làm kiem-css đỏ: dùng `data-…`.
- `kiem.mjs` báo nhầm "26a / 26b", "a11y-interactive-div" ở `DongYtHv.tsx`, `CanChuY.tsx`.
- Vai `vp` bị 403 ở hồ sơ HV là đúng quyền.

## Chạy và chụp

`cong-cu/` cạnh tệp này; mỗi phiên tự tạo thư mục tạm của mình (`PISA_TAM`, đường dẫn kiểu `C:/…`):

```
cp D:/Github/pisa-mig/mig.sqlite $PISA_TAM/kk.sqlite        # bản gốc chỉ đọc
npm run build:server                                        # khoảng 47 giây
PISA_DB=$PISA_TAM/kk.sqlite node dist-server/server/src/migrate/run.js   # bắt buộc với bản chép mới và sau mỗi lần kéo main; thiếu thì trang báo lỗi 500. Kiểm PISA_DB trỏ đúng bản chép, không có biến TURSO
PISA_TAM=… node <cong-cu>/chay.mjs                          # chạy nền; API 4310, web 5310; xong thì TaskStop
cd $PISA_TAM; MSYS_NO_PATHCONV=1 PISA_TAM=… node D:/…/cong-cu/xem.mjs "ten=qt|/hoc-vien/256|1440@@0"   # đường dẫn tới script phải là D:/…, không /d/…
```

- `xem.mjs`: ảnh ra `$PISA_TAM/ten.png`; ô thứ tư `|light` là nền sáng; sau `@@` là câu js bấm tiếp, không bấm thì `0`. Mở tab: `[...document.querySelectorAll('[role=tab]')].find(x=>/Hành trình/.test(x.textContent))?.click()`.
- `mang.mjs "qt|/duong"`: đường API đã gọi và mã lỗi. `do.mjs`, `hop.mjs`, `gom.mjs`, `gomhop.mjs`: đo toàn web, chạy khi đứng ở `$PISA_TAM`. `ghep.py`: ghép ảnh cặp. `dau.py`: sửa tệp giữ nguyên LF / CRLF.
- Số đo lần đầu ("trước", cho bước 5): `.superpowers/do-truoc/` trong worktree. Git bỏ qua thư mục này; đừng xoá.
- Kiểm một phần: `npx tsc -p tsconfig.web.json --noEmit` · `node C:/Users/Admin/.claude/skills/thiet-ke/scripts/kiem.mjs --tu 1280 --bo 63,19 <tệp>` (xong xoá `.hallmark/`) · `node scripts/kiem-css.mjs` · `npm run build:server` rồi `PISA_CHI_TEP=hoSoCatLoTrinh,prEn node dist-server/server/src/tests/run.js` (tên tệp không kèm `.tests`).
- Một trình duyệt, một máy chủ thử, một lệnh nặng mỗi lúc.

HV mẫu: 256 · 692 · 140 (8 lần Ý thức) · 432 (6 Case) · 193 (nhiều MT, có tuần dời) · 104 (nhiều bài trên lớp) · 69 (Beginner) · 35 (đã kết thúc) · 823 (lớp thường) · 238 (TVV). Theo vai: gv 168, 164, 261 · gvcn 799, 801 · head 387, 397, 239 · gdcn 545, 495, 494. Id từng vai ở `cong-cu/chung.mjs`.

## Đã kéo main 24/12 (`142ba7ed9`), chờ PTA chạy check đầy đủ và đưa ảnh chủ SP duyệt

1. Gỡ 9 tệp vướng: logic và thao tác theo main, hình theo nhánh. `congViec/XacNhanPaLo.tsx` giữ xoá như main (Đợt 16b). Bảng việc đã làm: `khop-khac.md` phần C.
2. Nút "Đổi" ở khung thi thật có hai lỗi, đã sửa:
   - Học tiếp xong, bấm Đổi thì phần chọn bước tiếp biến mất (điểm đã vào lịch sử nên khung tưởng chưa có điểm). Sửa ở `KhungThiThat.tsx`, hàm `buoc`.
   - Lưu lại mà không gõ thì Target, kỹ năng, Số MT lùi về số trước Học tiếp, cả khi giữ lớp. Sửa ở chỗ gửi (`useThiThat.ts`, hàm chung `giuHocTiep` ở `shared/domain/ketQuaThi.ts`): ô không gõ gửi số đang hiện. Phép kiểm N254-11, Hoàn tác N254-12.
   - Panel Bước tiếp cũ (`PanelBuocTiep.tsx`, mở từ Công việc) lỗi cùng kiểu: Target / kỹ năng / Số MT đã sửa ở hồ sơ, rồi sửa một ô khác ở panel thì lùi về số lúc chọn Học tiếp. Sửa bằng cùng hàm, phép kiểm N254-13. `PanelSauThi.tsx` lưu qua `useThiThat` nên đã có.
   - Tin PTA 24/12 ghi "phải về số trước Học tiếp", hiểu ngược với ghi chú gốc của tệp này; PTA xác nhận làm theo ghi chú gốc (ô không gõ giữ số đang hiện; ô xoá trống theo cách cũ của ô đó).
3. Chưa sửa, thuộc máy chủ: Học tiếp đã đổi lớp, bấm Đổi rồi lưu thì tuần bắt đầu nhảy sang tuần bấm Đổi (đọc mã, chưa chạy thử).
4. Đã chạy ở máy: `tsc` web, `build:server`, chín `scripts/kiem-*.mjs` của bộ check, phép kiểm của các tệp đã đụng; `kiem-chong-cat`, `kiem-o-soan`, `kiem-tran-chu` bấm trên web thử, đạt. `kiem-t8-cong-viec` chưa kết luận được: script cần tài khoản 2 là quản lý (dữ liệu seed), bản chép thật là GV. CHƯA chạy `npm run check` đầy đủ (PTA cho chạy trên cloud).
5. Số css +9,6 % PTA nhận, ghi vào mô tả PR.
- Kéo main lần hai 24/12 (`01858e0b1`): chỉ tài liệu, không vướng tệp nào. `kiem-t8-cong-viec` trên bản chép chưa kết luận được (dừng giữa chừng); PTA: danh sách Công việc và máy chủ giống main nên không giữ PR.
- Sửa 24/12 (PTA giao, sau 13 ảnh cuối): nhãn trạng thái ở bảng Case của hồ sơ HV chỉ hiện phần trước " · ", cả câu hiện khi rê chuột (`CotCaseHv.tsx`); cột trạng thái 144 px, bản tiếng Anh 208 px. Bảng Người quá hạn ở Tổng quan: cột Người 36 % bề ngang, tên dài rớt nhãn vai thì cách dòng lớp 2 px.
