# Kế hoạch Đợt 16 · Công việc: từng HV một việc

> **Cho session code:** `karpathy-guidelines`, `ponytail` (full cho máy chủ, lite cho giao diện). Việc giao diện gọi `thiet-ke` đầu tiên, loại A: chỉ gỡ và dùng lại panel sẵn có, không vẽ mới. Đọc N374, N376 ③, N377, N380 trong `plan.md` và `danh-sach.md` cùng thư mục trước khi viết dòng code nào.

**Mục tiêu:** ở Công việc, mỗi HV một dòng, mở ra panel của riêng HV đó. Chỉ còn hai kiểu dòng nhiều HV: Case (cùng lớp, cùng kỹ năng, cùng loại việc: danh sách HV ở cạnh, từng HV tự lưu) và Trao đổi với PH · Chuyển lớp (cùng lớp mới, cùng tuần vào: ghi chung, sửa riêng được).

**Nền:** main sau khi Đợt 13, 14 và 18 đã gộp (ba đợt đó sửa cùng tệp); riêng phần 16c chỉ cần Đợt 13, 14. Đợt 15 đã vào main. Ba phần, một check, một PR.

**Không cần mockup** (K10): không màn mới, không đổi bố cục; panel một HV, khung Case, panel Chuyển lớp đều đang chạy.

## Chia việc

| Phần | Làm gì | Được sửa | Cấm sửa | Nền | Mở khi |
|---|---|---|---|---|---|
| **16a** | Khoá gộp, link cũ, số đếm (Việc 1; phần Link của Việc 2; Việc 4) | `shared/domain/gopViec.ts`, `server/src/worklist/`, `server/src/yThuc/baoPhTvv.ts`, phép kiểm mới `prDot16a.tests.ts` | mọi tệp trong `web/`, `server/src/ops/`, `server/src/routes/`, tệp của 16c | main | Đợt 18 vào main |
| **16c** | Tên việc trong thư, lọc "Tất cả", chữ đăng nhập lại (Việc 6, 7, 8) | `server/src/ops/thuNhacViec.ts`, `HoTroHocVienTab.tsx`, `WelcomePage.tsx`, `web/src/lib/api.ts`, `server/src/auth.ts`, `shared/huongDan/`, `shared/i18n/en/nenPanel.ts`, phép kiểm mới `prDot16c.tests.ts` | `shared/domain/gopViec.ts`, `server/src/worklist/`, `server/src/yThuc/`, web khác | main | Đợt 13, 14 vào main (cùng lúc 18a, 18b) |
| **16b** | Gỡ bảng làm chung (Việc 3; phần Nháp của Việc 2; Việc 5), rồi gộp cả đợt, nộp | `web/src/modules/congViec/` trừ `HoTroHocVienTab.tsx`, `web/src/modules/yThuc/`, `WorkList.tsx`, `web/src/index.css`, `server/src/routes/index.ts` và hàm phía sau ba đường ghi đã gỡ | `HoTroHocVienTab.tsx` trước khi gộp 16c | nhánh 16a | 16a xong, PTA đã rà |

- Mỗi phần: Opus 5.6 · high; phương án B: Sonnet 5.6 · high. Tên phiên `dot-16a`, `dot-16b`, `dot-16c`. Phiên chỉ đọc Luật làm việc và phần việc của mình.
- Phép kiểm cũ: phần nào làm đỏ thì phần đó sửa. 16a: các tệp về khoá gộp, link, số dòng. 16c: `prCvM2b`, `prUiCongViec`, `prCongViecMoi`, `prOv14a`. 16b: các tệp soi bảng và đường ghi đã gỡ, `scripts/`, băm `tocDo.run.ts`. Tệp chung `run.ts`, `shared/i18n/en.ts` chỉ thêm dòng.
- 16a và 16c xong thì viết `ban-giao-dot-16a.md` / `-16c.md`, nhắn "PTA Plan" sha. Không bấm thử, không check đầy đủ, không push, không PR.
- 16b khép đợt: gộp nhánh 16c và main vào nhánh của mình, rồi mới làm Việc 5 (thứ tự "Việc tiếp ›" nằm ở `HoTroHocVienTab.tsx`), chờ PTA xếp lượt check, mở MỘT PR. Không bấm thử trước khi chủ SP duyệt (N392): chỗ ghi "bấm thử" ở bảng dưới thì viết phép kiểm máy nếu được, còn lại ghi vào mục "Để bấm thử cuối" của tệp bàn giao.
- 16b làm thêm (PTA 24/12, từ 16c): bảng Công việc mở ở "Tất cả", khi việc đã xong tải về thì cột Lớp giãn khoảng 9 px, cả danh sách xê dịch. Giữ bề rộng cột ổn định trước và sau khi tải.
- 16b làm ngay, không chờ 16a (N403): ở "Tất cả", Quá hạn và Khẩn cấp chỉ hiện việc chưa xong; Hôm nay, Tuần này, Đến hết tuần, một loại việc vẫn kèm việc đã xong.

## Luật làm việc

1. Không thêm luật (K1). Chỗ hai cách hiểu: ghi "Cần chủ SP quyết" trong bàn giao kèm khuyến nghị, làm tiếp mục khác.
2. Logic: viết phép kiểm đỏ trước. Gỡ bảng: trước khi xoá một thành phần, tìm mọi nơi gọi; phần nơi khác còn dùng thì chuyển chỗ, không chép.
3. Không migrate, không viết lại dữ liệu. Thử trên bản chép của `D:\Github\pisa-mig\mig.sqlite` (K22).
4. Không đổi quyền, hạn, cách sinh việc, cách đóng việc, chuông. Đợt này chỉ đổi cách xếp dòng và gỡ chỗ làm chung.
5. Bốn chỗ chủ SP giữ làm chung (cấp bậc vi phạm HV cũ, "Dùng cho n HV chưa ghi" ở Bàn giao, Xét kỳ vọng, Chờ duyệt) và Bổ sung hồ sơ thiếu: không đụng.

## Việc 1 · Khoá gộp: chỉ còn ba thứ được chung dòng

`shared/domain/gopViec.ts`. `gopDuoc` đổi từ "cấm vài nhóm" sang "chỉ cho phép":

| Được chung dòng | Khoá |
|---|---|
| Nhóm Case (`PANEL_CASE`) | như N332: `duoiCase`; Kết quả PA thêm `\|h{hạn}` |
| Nhập điểm, Chấm Speaking (`score`) | như nay (việc của lớp) |
| Trao đổi với PH, loại `chuyen_lop`, có `nhomChuyenLop` và không phải báo huỷ | như nay, thêm `\|t{ngày đầu tuần vào}` sau `\|lchuyen_lop` |

Mọi việc khác trả `null`: `bao_ph_yt` loại khác, `phoi_hop_tvv`, `phoi_hop_sos`, `yt_xu_ly`, `yt_tra_lai`, `yt_hoi_tinh_hinh`, `thi_that`, `buoc_tiep`, `missing_data`, `no_owner`.

- `nhomChuyenLop` thêm hai trường: `tuan` (ngày đầu tuần vào, ISO hoặc null) và `huy` (đúng khi `viec_bao_ph.lenh_mau = 'huy'`). Khoá dùng `tuan`, không dùng chữ `vao`: chữ này đổi theo năm.
- `viecBaoPhCuaToi` (`server/src/yThuc/baoPhTvv.ts`): thêm `v.lenh_mau` vào câu đọc sẵn có, không thêm câu.
- `dongViecGiao` (`server/src/worklist/giaoViec.ts` ~2777): việc Chuyển lớp **được giao** hiện chưa mang `nhomChuyenLop`. Thêm cùng dạng (lớp mới, tuần đã có trong `r.phan`; `huy` từ `lenh_mau`), không thì năm việc giao cho một TVV thành năm dòng, khác người theo luật.
- HV có nhiều nội dung cùng loại (`gomBaoPhTheoEm` xoá `nhomChuyenLop`): đứng riêng.
- Đuôi `|mt-thi` trong khoá thành thừa, xoá. `laViecLichMt` giữ: việc lẻ `mt-thi:` vẫn cần.
- Giữ dạng `:u{người}` rồi `|…` để biểu thức đọc người trong `moViec.ts` không đổi.

**Phép kiểm**
- Bảng: mỗi nhóm việc một hàng, hai HV cùng lớp, cùng người, cùng hạn → gộp hay không, đúng theo bảng trên. Nhóm mới thêm sau này mặc định không gộp.
- Chuyển lớp: cùng lớp mới, cùng tuần → một dòng; khác tuần → hai dòng; một báo huỷ và một báo chuyển → hai dòng; việc được giao cũng theo đúng luật này.
- Hai người giữ → hai dòng.

## Việc 2 · Link và nháp cũ vẫn dùng được

**Link.** Chuông, Nhắc việc và thư đã gửi mang `?viec=gop:…` theo khoá cũ. `moViec.ts` (220–230) đang so `khoaGopCua(d) === khoa`; nhóm giờ trả `null` thì link ra "Không tìm thấy việc".
- Đổi tên hàm hiện nay thành `khoaGopTruocDot16(it)`, giữ nguyên thân, chỉ `moViec.ts` gọi, chỉ để đọc link. Không khớp khoá mới thì so khoá này (và `khoaGopCu` của nó, cho link trước N332).
- Nhiều HV cùng khớp: mở HV đầu theo thứ tự danh sách (việc gấp nhất). Hết việc đang mở: đi đường "việc đã xong" như nay.
- Link Chuyển lớp cũ không có tuần: mở dòng đầu cùng lớp mới.

**Nháp.** `PanelViec.tsx:131` lấy chữ gõ dở dưới khoá gộp khi nhóm tan. Chỉ giữ cho Case và Chuyển lớp. Nhóm bị tách **không** chép "Kết quả chung" cũ sang từng HV: chữ viết cho cả nhóm sẽ rơi vào HV mở đầu tiên.

**Phép kiểm**
- Mỗi nhóm bị tách: link khoá cũ mở đúng một việc của nhóm đó, đúng người giữ; người ngoài phạm vi vẫn 403 như trước.
- Nháp nhóm cũ của Trao đổi với PH · Vi phạm: mở HV 1 thấy ô trống. Nháp Case nhóm còn một HV: chữ theo sang.

## Việc 3 · Gỡ bảng làm chung

| Chỗ | Gỡ | Giữ |
|---|---|---|
| Dòng danh sách (`lamTaiCho.ts`, `WorkList.tsx:122`) | `laLo`, `VIEC_LO_Y_THUC`, nhánh `laLo` ở `yt_xu_ly` | `moCaDong` cho Case, Nhập điểm, `bao_ph_yt` |
| `PanelViec.tsx` | nhánh lô của `yt_xu_ly` (305–308); `phoi_hop_tvv` không còn `con` | mọi panel một HV |
| Xử lý vi phạm (`LoYThucPanel.tsx`) | cả phần xử lý chung | `CO_LO` (cả mức 4), `guiTheoLo`, `ViecLo` mà `KhaiBacLoPanel` dùng: chuyển sang `KhaiBacLoPanel.tsx` rồi xoá tệp |
| Phối hợp SOS ở lớp (`BangPhoiHop.tsx` 121, 142–198) | `LoXacNhan` và nút mở nó | bảng theo HV, bấm HV mở panel của HV đó |
| Case (`CaseLo.tsx`, `XacNhanPaLo.tsx`) | xoá `XacNhanPaLo.tsx`; bỏ `cheDo` 'lo', `daXem.lo`, `bangChon`, `nutLo`, `caNgang`, "Chọn cả n HV", "Xác nhận cả n HV" | danh sách HV ở cạnh, tên "Chọn PA · Reading", ✓ từng HV, "HV tiếp ›" |
| Trao đổi với PH nhiều HV (`PanelBaoPhNhieu.tsx`) | nhánh trộn nhiều nguồn (`tron`, `cacNguon`) và chữ chỉ dành cho nguồn khác | Kết quả chung, tick HV, sửa riêng, ✓ từng HV, Tuyến chung của Chuyển lớp |
| Tab Vi phạm của lớp (`ClassYThucCard.tsx` 85–120, 508–583) | "Xác nhận xử lý · n" ở thanh chọn nhiều | "Xác nhận cấp bậc · n", mục ⋯ cấp bậc |

- Panel Case trong khung có danh sách: "Xong" của một HV chỉ lưu HV đó, dấu ✓ hiện ở danh sách, HV chưa xong kế tiếp mở ra như nay. Không ô nào ghi cho nhiều HV.
- Thanh chọn nhiều ở tab Vi phạm: chọn HV không ai cần xác nhận cấp bậc thì nút mờ như nay, không để thanh trống. Nếu tab đó không còn nút nào dùng được khi không có HV cũ cần cấp bậc thì ẩn luôn ô chọn.
- Rà chữ mồ côi trên dòng (`DanhSachViec.tsx` 514–753): `nguonLoChung`, `monCon`, "vi phạm n", nhánh nhiều tuần vào (645–646, giờ mỗi dòng một tuần); CSS `index.css` 541–574. Chỉ xoá thứ đợt này làm mồ côi.

**Máy chủ, gỡ đường ghi chung không còn màn nào gọi** (`server/src/routes/index.ts`): `POST /classes/:id/y-thuc/lo/xu-ly` (1662), `POST /interventions/xac-nhan-pa-lo` (2972) và hoàn tác của nó (2984), kèm hàm phía sau nếu không ai dùng. **Giữ:** `GET …/y-thuc/lo`, `lo/cap-bac` và hoàn tác, `/violations/nhieu` (dùng lúc ghi vi phạm nhiều HV), `/yeu-cau/duyet-nhieu`, `/tu-choi-nhieu`, `/y-thuc/bao-ph-lo`.

Lịch sử và Hoàn tác của lần làm chung đã ghi trước Đợt 16 vẫn xem được như nay ở từng HV. Hộp "Hoàn tác" của lần làm chung ngay trước lúc lên bản mới mất cùng trang cũ: chấp nhận, mỗi HV vẫn có "Mở lại".

## Việc 4 · Số đếm

- `DEM_TUNG_VIEC`, `khoaDemCu`, `donViDem` để nguyên. Trao đổi với PH, vi phạm, SOS, thi thật vốn đếm từng việc: số ở tab, chip, chuông **không đổi**.
- `missing_data` và `no_owner` trước đây đếm theo dòng gộp: số tăng đúng bằng số dòng thêm. Đúng luật "số tab = số dòng".
- Khung Nhắc việc (`chiaNhacViec`) đếm dòng: tăng theo. Kiểm khung không dài quá trần hiện có.
- Thứ tự dòng (`soSanhDongViec`): các HV cùng lớp, cùng hạn đứng liền nhau.

**Phép kiểm** trên bản chép 18/12, mọi người có việc: số tab = số dòng ở mọi tab; tổng dòng tăng 104 (± phần Chuyển lớp tách tuần, báo huỷ, ghi rõ từng thứ); ghi bảng số trước → sau cho 18 người thay đổi vào bàn giao.

## Việc 5 · Xong một HV thì danh sách đi tiếp

Trước đây TVV làm 8 HV trong một panel; giờ là 8 dòng. Để không chậm hơn:
- "Việc tiếp ›" ở chân panel của các nhóm bị tách phải đi sang HV kế trong cùng lớp, cùng loại rồi mới sang loại khác. Đường này có sẵn (`onTiep` theo thứ tự danh sách); chỉ kiểm, sai thì sửa ở hàm xếp thứ tự.
- Lưu xong một HV: dòng đó cập nhật tại chỗ, danh sách không nhảy về đầu, không tải lại cả trang (H3).

## Việc 6 · Thư nhắc: tên việc đúng như trên Công việc (N376 ③, sau khi Đợt 15 vào main)

`server/src/ops/thuNhacViec.ts` `dongThu`. Trang Công việc lấy tên dòng từ `it.ten` (`tenNganViec`, `shared/domain/tongQuan.ts`), thiếu thì `NHAN_LOAI_VIEC` / `tenNhomNhac` (`shared/domain/chuong.ts`). Thư gọi đúng các hàm đó; không lập bảng tên thứ hai. Dòng Case gộp vẫn ghi "· n HV".

Trần 15 dòng mỗi nhóm (`TOI_DA_DONG`) giữ nguyên; TVV sau khi tách dễ vượt trần, dòng báo số việc còn lại phải đúng số.

**Phép kiểm:** với mỗi nhóm việc, tên trong thư = tên trên dòng ở Công việc. Nhóm Quá hạn có 20 việc: thư ghi 15 dòng và báo đúng 5 việc còn lại.

## Việc 7 · Trạng thái mặc định "Tất cả" (N377)

`web/src/modules/congViec/HoTroHocVienTab.tsx`. Chỉ đổi mặc định; cách xếp dòng của "Tất cả" (`mucHien`) giữ nguyên.

- Không có `tt` trên địa chỉ = `tat`. Chọn Chưa hoàn thành ghi `tt=chua`; chọn Tất cả thì bỏ `tt`. Link cũ `tt=tat`, `tt=da` vẫn đúng. Ba nút giữ thứ tự cũ.
- Dấu "đang lọc" ở ô Trạng thái gọn (`o-cn-loc`) theo mặc định mới: Tất cả thì không tô, hai lựa chọn kia thì tô.
- **Số trên màn (chủ SP chốt 23/12):** số đi theo bộ lọc. Tất cả = chưa xong + đã xong 30 ngày, giữ cách tính đang có (`soDau`, `soO`). Đầu trang hiện ghi tạm số chưa xong rồi nhảy lên khi phần đã xong tải về; đổi thành "–" cho tới khi có đủ số, như cột nhóm.
- Nhóm chỉ còn việc đã xong: vẫn hiện ở cột khi xem Tất cả, số = số việc đã xong, như nay.
- Tải: việc chưa xong hiện trước; `/my-work/da-xong` tải sau, không chặn, không làm danh sách nhảy. Trong lúc tải không hiện "Không còn việc đang mở" rồi đổi ngay sang có dòng.
- Người chưa có phạm vi (`scopeEmpty`): câu "Bạn chưa được cấp phạm vi nào" hiện ở cả Tất cả khi không có việc đã xong nào.
- "+ n việc đã hoàn thành khớp · Xem" và "Tìm trong Lưu trữ ›" khi tìm: chỉ cần ở Chưa hoàn thành như nay; ở Tất cả vẫn phải có lối sang Lưu trữ khi tìm không khớp gì.
- "Việc tiếp ›" không bao giờ nhảy sang việc đã xong.
- Hướng dẫn (`shared/huongDan/chung.ts:40`, `ql.ts:583`): sửa nếu có chỗ nói mở trang chỉ thấy việc chưa xong.

**Tốc độ.** Trước đây mở trang không gọi `/my-work/da-xong`; giờ mỗi lần mở có thêm một lần gọi (một người đo 31–33 câu trần, "Tất cả" của quản lý 39–41 câu, khoảng 1.300 dòng), đổi nhóm lại gọi tiếp. Đo trước / sau cho TVV, GVCN, QL. Phải đạt:
- Lưu xong một việc chỉ tải lại phần vừa đổi: việc vừa xong đã có sẵn trong phiên (`vuaXong`), không gọi lại `/my-work/da-xong`.
- Quay lại nhóm vừa xem không gọi lại.
- Mở trang tới lúc thấy việc đầu tiên: không chậm hơn trước.

**Phép kiểm**
- Mở trang Công việc không tham số: Tất cả đang chọn; `tt=chua`, `tt=da`, `tt=tat` ra đúng ba kiểu; F5 và Quay lại giữ lựa chọn.
- Thứ tự việc chưa xong ở Tất cả = thứ tự ở Chưa hoàn thành, từng dòng; mọi việc đã xong đứng sau việc chưa xong trong cùng mục.
- Chuông, Nhắc việc: số trước = số sau.
- Sửa phép kiểm cũ khẳng định "mặc định không gọi máy chủ": `prCvM2b` 245, 275; xem lại `prUiCongViec` 113, `prCongViecMoi` 119.

## Việc 8 · Chữ "Bạn cần đăng nhập lại" (N380)

Chỉ đổi chữ, cách chạy giữ nguyên.

| Chỗ | Nay | Đổi thành |
|---|---|---|
| Tiêu đề hộp, `WelcomePage.tsx` `HopDangNhapLai` | Phiên đăng nhập đã hết | Bạn cần đăng nhập lại |
| Dòng dưới tiêu đề | Đăng nhập lại để làm tiếp. Chữ đang gõ vẫn giữ. | Chữ đang gõ vẫn giữ. |
| Dòng báo lưu, `web/src/lib/api.ts` `cauHetPhien` | Phiên đăng nhập đã hết — đăng nhập lại để lưu | Bạn cần đăng nhập lại để lưu |
| Câu lỗi 401, `server/src/auth.ts` | Chưa đăng nhập, hoặc phiên đăng nhập đã hết hạn. Đăng nhập lại. | Bạn cần đăng nhập lại. |

- Bản Anh (`shared/i18n/en/nenPanel.ts` và khoá của câu 401): "Please sign in again", "Please sign in again to save". Gỡ khoá không còn dùng.
- `KhuonViec.tsx` `ChuLuu` so với `cauHetPhien()`, không so chữ: chỉ sửa chú thích. Câu ở thanh bản demo (`DemoBar.tsx`) giữ nguyên.

**Phép kiểm**
- `prOv14a` "LUU-HET-PHIEN": đổi chữ, giữ điều đang canh (báo một lần, không phải lỗi mạng, chữ đang gõ còn).
- Xoá phiên trong lúc gõ dở một panel việc: hộp hiện đúng chữ, đăng nhập lại thì chữ còn; ảnh một cái nền tối.

## Tốc độ + compute (K18)

- Việc 7 thêm lượt gọi `/my-work/da-xong` lúc mở trang: số đo và mức phải đạt ghi ở Việc 7.
- Không thêm câu SQL ở `/my-work`: tuần vào và `lenh_mau` lấy trong câu đang chạy. Ghi số câu và thời gian trước / sau của `/my-work` (TVV 47 dòng, Quản trị "Tất cả"), chuông, trang lớp.
- Dữ liệu trả về nhỏ hơn hoặc bằng: việc lẻ không còn bản sao trong `con`.
- Mỗi HV một lần lưu thay cho một lần lưu cả nhóm: số request tăng theo số HV, đúng ý chủ SP. Sau mỗi lần lưu chỉ tải lại phần vừa đổi.
- Danh sách 47 dòng (TVV), "Tất cả" của Quản trị: cuộn mượt ở 1440, đo thời gian dựng trước / sau. Chậm thấy rõ thì báo PTA, không tự thêm phân trang.

## Câu hỏi logic (K19)

| Mã | Trả lời | Phép kiểm |
|---|---|---|
| C1 | Chỉ Case, việc của lớp và Chuyển lớp có khoá gộp | bảng ở Việc 1 |
| C2 | Case: danh sách HV ở cạnh, từng HV tự lưu. Chuyển lớp: ghi chung hoặc sửa riêng | bấm thử, ảnh |
| C3 | Số tab = số dòng | Việc 4 |
| C4 | Chuyển lớp giữ như nay: HV lỗi được nêu tên, HV khác vẫn lưu | phép kiểm sẵn có của `bao-ph-lo` |
| C5 | HV rời nhóm: dòng tự cập nhật, còn một HV thì thành dòng lẻ, link và nháp theo sang | Việc 2 |
| D1 | Danh sách, Nhắc việc, chuông, hồ sơ HV mở cùng một panel một HV | Việc 2, bấm thử |
| D3 | Lưu xong panel giữ mở, dòng cập nhật tại chỗ, chữ gõ dở còn | bấm thử |
| D6, E3 | Việc làm chung trước Đợt 16 đã xong: mở lại ở từng HV thấy đủ nội dung và tuyến | phép kiểm với dữ liệu ghi chung |
| E4 | Việc xong sang "Đã hoàn thành" của đúng người làm | phép kiểm sẵn có |
| F3 | Đường ghi chung đã gỡ trả 404; quyền ghi từng HV không đổi | gọi thẳng API |
| G4 | Không sinh, không đóng việc nào: tổng số việc trước = sau | bản chép |
| H1, H2 | Một hàm đếm; bấm số mở đúng danh sách | Việc 4, bấm thử |
| U7 | Chỉ gộp khi thông tin trùng nhau (chủ SP chọn) | `danh-sach.md` |

## Phép kiểm cũ phải sửa

Các tệp đang khẳng định cách gộp cũ: `prOv13c` (12 chỗ), `prGop` (10), `prOv5a` (5), `prN272` (4), `prDot11Case` (3), `prDon`, `prDonA`, `prTuyenBam`, `prRa20b`, `prRa36b`, `prRaLuong`, `prN35`, `prN222BatBien`, `prN223`, `prN252`, `prN273c`, `prN280`, `prNenPanel`, `prHoanTacXn`, `prKhungNganXep`, `prHangMuc`, `prLpb0`, `prMtQuaThi`, `prLop1Lop`, `prXepChamTest`, `prS4Luat`, `prP1CongViec`, `prNhanTrangThai`, `prUiCongViec`, `prSosTamPa`, `prYt4`, `prPR39`, `prDot8`, `prCvM1`, `suaLoiNong`, `caseLo.tests`; băm trong `tocDo.run.ts` và trần `tocDoDuong.ts`; `scripts/kiem-khuon-panel.mjs`, `scripts/man-gv.json`.

Mỗi chỗ sửa: giữ điều đang canh nếu còn đúng (không mất việc, đúng người giữ, số tab = số dòng), chỉ đổi phần "gộp thành một dòng". Không xoá phép kiểm chỉ vì đỏ; bỏ cái nào thì ghi lý do vào bàn giao. Băm chụp lại phải kèm một dòng nói đổi gì.

## Thứ tự và cách kiểm

1. 16a: Việc 1 → 2 (Link) → 4, phép kiểm đỏ rồi xanh. 16c: Việc 7 → 6 → 8. 16b: Việc 2 (Nháp) → 3 → gộp 16c và main → 5. Mỗi việc một commit. Mục 2 trở đi dưới đây là của 16b.
2. Mở đúng màn vừa sửa một lần: Công việc của TVV, GVCN, GV; tab Vi phạm và Phối hợp SOS của lớp; một dòng Case nhiều HV; một dòng Chuyển lớp.
3. Cuối đợt, trước check: skill `nguoi-dung-bam-thu` MỘT lượt, 12 tình huống, ≤ 30 phút, vai TVV, GVCN, GV, Head. Bắt buộc có:
   - TVV có 5 HV vi phạm cùng lớp: làm lần lượt từng HV bằng "Việc tiếp ›".
   - TVV báo PH chuyển lớp 4 HV cùng lớp mới, một HV vào tuần khác, một HV báo huỷ.
   - GV mở Chọn PA · Reading 3 HV: tự lưu từng HV, nửa chừng chuyển HV rồi quay lại, chữ còn.
   - GVCN xử lý vi phạm 3 HV từ tab Vi phạm của lớp.
   - Mở một link chuông gửi trước đợt này, trỏ tới dòng gộp cũ.
   - Head xem "Tất cả" và đổi người phụ trách của một HV vừa tách khỏi nhóm.
   - GV mở Công việc lần đầu trong ngày: thấy ngay việc cần làm ở trên, việc đã xong ở dưới (Việc 7).
4. `kiem.mjs --tu 1280 --bo 63,19` trên tệp vừa sửa. Ảnh cả màn 1440 và 1280 cho Công việc (TVV, GVCN), nền tối một ảnh; cặp trước / sau.
5. `npm run check` đầy đủ sau khi gộp main, chờ PTA xếp lượt. Đạt = EXIT 0 và đủ các bước kiem-*.
6. PTA chạy `/code-review high` trước khi xin gộp. Chủ SP duyệt ảnh.

**Bàn giao (16b, gom cả ba phần):** `ban-giao-dot-16.md` cùng thư mục (việc xong, "Cần chủ SP quyết", bảng số dòng trước → sau, số đo tốc độ, phép kiểm đã bỏ và lý do) + `khop-khac.md` có bảng thao tác TRƯỚC → SAU. Không commit ảnh, không ghi tên HV thật.
