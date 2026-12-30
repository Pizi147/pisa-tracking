# Bàn giao 65d · Lộ trình mới giao việc như Chuyển lớp (N559, câu 4, câu 11)

Nhánh `claude/dot-65d`, từ `origin/main` a2c284677. Bảy mục xong. Không migrate, không đổi cấu trúc dữ liệu.

## Ai nhận việc gì, tin gì

"Chỉ lưu" = không giao việc cho ai; tin vẫn có. "Người bấm" không tự nhận tin của mình.

| Khi | Người | TRƯỚC | SAU |
|---|---|---|---|
| Lộ trình mới **sang lớp khác, từ tuần sau** (HV đang học) | GVCN lớp mới | tin "Sắp nhận" | tin "Sắp nhận" + **việc "GVCN nhận thông tin"** ngay lúc lưu, hạn Chủ nhật trước tuần vào (N543), nằm trong việc chính Chuyển lớp |
| | GV bộ môn lớp mới | tin "Sắp nhận": từ lớp nào, tuần nào | thêm lộ trình mới, lộ trình trước, Target, kết quả gần nhất |
| | GVCN, GV bộ môn lớp cũ | việc và tin Bàn giao, không nói HV đi lộ trình nào; GV không phải bàn giao thì không biết | mỗi người đúng **một** tin: lớp cũ → lớp mới · tuần · lộ trình. Đã có tin Bàn giao thì chữ ghi vào chính tin đó |
| | BPXL, TVV | việc Nhận thông tin, việc Trao đổi với PH | không đổi |
| Lộ trình mới sang lớp khác, **ngay hôm nay** | GVCN lớp mới | tin "chuyển vào lớp" | thêm **việc**, hạn trong ngày |
| | TVV | không có gì | **một tin** lộ trình, lớp, Target, kết quả |
| | GV lớp cũ | Bàn giao | như dòng "từ tuần sau", ghi "Ngay hôm nay" |
| HV **Tạm dừng, Lưu trữ** quay lại bằng Lộ trình mới ở lớp khác (hẹn tuần hoặc ngay) | GV lớp cũ | không có gì | **một tin** HV sang lớp nào, tuần nào, lộ trình nào |
| | Người nhận việc, tin ở lớp mới | tin chỉ có tuần bắt đầu | thêm lộ trình, Target, kết quả gần nhất |
| **Kết thúc học** (tay, cả lớp, tự động) | GVCN, BPXL đang giữ việc "Nhận thông tin" của HV | việc vẫn mở | việc đóng; việc chung nhiều HV chỉ bớt HV đó; Hoàn tác trả đúng việc |
| Chuyển lớp thường · Học tiếp · Lộ trình mới giữ lớp | mọi người | | **không đổi** |

Việc GVCN lớp mới đi theo quyết định, luôn chỉ một việc còn mở:
- Đổi tuần thì hạn và mô tả đổi tại chỗ. Người dùng đã sửa hạn hoặc giao tay thì giữ.
- Đổi lớp thì sang GVCN lớp mới. Người cũ đã đọc thì việc của họ dừng, có tin.
- Huỷ, giữ lớp, đổi sang Học tiếp, Kết thúc học: việc dừng. Hoàn tác thì trở lại đúng việc cũ.
- Lớp mới đổi GVCN trong lúc chờ: việc chưa xong sang GVCN mới.
- Head dừng việc chính: việc này dừng theo; mở lại thì trở lại, trừ khi quyết định đã huỷ.
- Tới tuần: không sinh thêm, không báo lần hai.

**Quay lại học nhiều HV (câu 4).** TRƯỚC: bấm là chạy luôn, ai cũng Học tiếp về lớp cũ ngay hôm nay; HV cần chọn lớp phải làm lại từng người. SAU: một hộp, bên trái là ô chung (cách, lớp, tuần, Target, lộ trình, thi tiếp, kỹ năng), bên phải là từng HV. Bấm một HV thì đổi riêng ngay dưới dòng; HV không làm được có lý do tại dòng, HV khác vẫn lưu. Một lần lưu, một Hoàn tác. HV đang chờ Bước tiếp bấm "Bước tiếp ›" ra hộp một HV như cũ.

## Tệp đã sửa
- Mới: `server/src/classes/viecGvcnMoi.ts`, `web/src/modules/students/QuayLaiNhieu.tsx`, `shared/i18n/en/dot65d.ts`, `server/src/tests/prDot65d.tests.ts`.
- Máy chủ: `classes/` lenhChuyen, lienPhongBan, luatLoTrinh, hoanTacChuyenNgay, dungTuyen · `loTrinh/buocTiep.ts` (chỗ sinh việc, tin, xem trước) · `students/` students, trangThaiHv, dongLuuTru · `worklist/` tuyenLe, viecHen.
- Chung: `shared/domain/cauTin.ts` (câu chuông Sắp nhận), `shared/i18n/en.ts`.
- Web: `LuuTruPage.tsx`, `QuayLaiHoc.tsx` (tách phần ô thành `OQuayLai` dùng chung), `quayLaiLo.ts` (viết lại: tính lựa chọn, lưu, Hoàn tác nhiều HV).

**Chỗ dễ chạm khi ghép:** `buocTiep.ts` với 65e (65d chỉ sửa `oHen`, `moTaHen`, `xemTruocLoTrinhMoi`, thêm `gonLtm`, `thongTinLoTrinhMoi`); `hoanTacChuyenNgay.ts` với 65e nếu 65e cũng đổi danh sách dòng chụp; `dungTuyen.ts` chỉ thêm 5 dòng ở `moLaiTuyen`.

## Phép kiểm
- Mới: `prDot65d` 23 ca: 19 ca đầu đỏ trước khi viết mã; 1m, 2b, 6a, 6b viết thêm trong lúc làm. Gồm đủ ca bắt buộc: đổi lớp, đổi tuần, Huỷ, Hoàn tác, tới tuần, "Chỉ lưu", Chuyển lớp thường không đổi.
- Đạt: `prDot62i`, `prDot62j`, `prDot63a`, `prDot28a`, toàn bộ Đợt 61 đến 63, và khoảng 110 tệp khác có gọi đường chuyển lớp, Bước tiếp, Lưu trữ, chuông, bản Anh. `tsc` máy chủ và web sạch. Chưa chạy `npm run check` (theo lời giao).

- Bản chép dữ liệu thật (`mig.sqlite`): migrate hai lần không sinh thêm việc, không đổi số việc. Thử 6 HV: hẹn, đổi lớp + tuần, huỷ, làm ngay, Hoàn tác. Luôn không quá một việc GVCN; Hoàn tác "ngay" trả cả DB về như trước, trừ dòng ghi "ai đã làm xong Bước tiếp" (`viec_xong_nguoi`), dòng này do đường lưu Bước tiếp sẵn có ghi.
- Máy kiểm giao diện (`kiem.mjs --tu 1280 --bo 63,19`): 2 "phải sửa" đều là máy báo nhầm: viền bàn phím đã có ở `index.css`, dấu ⚠ có sẵn từ trước trong hộp một HV.
- Đã mở màn Lưu trữ ở giao diện tối 1440 và 1280 trên dữ liệu mẫu: 7 HV, một HV đổi riêng, lưu và giao 2 việc, Hoàn tác trả đủ 7 HV; hộp một HV hiện như cũ.
- Phép kiểm cũ sửa theo luật mới: `prDot62i` 4b (GV lớp cũ nay có một tin), `prDot13` (hộp "việc sẽ giao" thêm GVCN lớp mới), `suaRa1311` U02 (kết quả từng HV nay ở trong hộp). Sửa vì mã dời tệp: `prLuiB` 14 và 32, `prDonB`.
- Trần câu SQL: chốt cả lớp ngay hôm nay 282 → 283; Lộ trình mới sang lớp khác ngay hôm nay 282 → 322 câu (sinh việc, tin và chụp để Hoàn tác), không theo số HV.

## Câu K19
| Mã | Trả lời | Phép kiểm |
|---|---|---|
| A1, A2 | Việc sinh từ quyết định Lộ trình mới sang lớp khác; GVCN lớp mới làm, một việc mỗi HV; GVCN lớp mới đã có tin "Sắp nhận" nên không gửi thêm tin giao việc | 1a, 1k |
| A3, A5 | Xong khi GVCN đánh dấu; sinh ngay lúc quyết định; quyết định hết thì tự dừng | 1a, 1c, 1i |
| A4 | Lưu lại, đổi, tới tuần không sinh bản trùng | 1b, 1e đến 1l |
| B1, B6 | Việc con trong việc chính Chuyển lớp; làm ngay thì trong việc chính Lộ trình mới; dùng khung tuyến có sẵn | 1a, 4a |
| B4 | Dừng việc chính thì việc con dừng theo, mở lại thì trở lại | 1m |
| C4 | Một HV lỗi, HV khác vẫn lưu, lý do ở đúng dòng | 6a, U02 |
| C5 | Việc chung bớt đúng HV đã Kết thúc học | 7a |
| E5, G3 | Hoàn tác trả đủ việc, tin, hạn; so cả DB | 1d, 1i, 4a, 6a, 7a, 7b |
| F1 | Không thêm chặn nào | |
| F3 | Quyền do máy chủ quyết từng HV; hộp chỉ hiện lại lý do | 6a, 6b |
| G1, G4 | Kết thúc học đóng việc Nhận thông tin, việc đã xong giữ | 7a, 7b |
| H1 | Đọc qua hàm chuông sẵn có, không thêm nơi tính | 2b |
| I1, I2 | Không migrate; đã thử hai lần trên bản chép | xem trên |

Tốc độ + compute: không thêm lượt mạng ở `/my-work`, chuông, Tổng quan. Chuyển lớp thường chỉ thêm một câu hỏi "HV có việc GVCN đang chờ không". Hộp nhiều HV: một lượt đọc + một lượt lưu mỗi HV như cũ, nay đọc bốn HV một lúc.

## Để bấm thử cuối
1. Head: HV vừa có kết quả thi, chọn Lộ trình mới sang lớp khác từ tuần sau. Mở lần lượt bằng GVCN lớp mới (việc + tin), GV bộ môn lớp mới, GVCN và GV bộ môn lớp cũ, TVV.
2. Đổi lớp, đổi tuần, rồi Huỷ và Hoàn tác: GVCN lớp mới luôn chỉ một việc.
3. Cùng HV đó chọn "Ngay hôm nay": hạn trong ngày, TVV có tin; bấm Hoàn tác thì hết.
4. TVV: Lưu trữ › Chọn nhiều học viên › Quay lại học. Đổi riêng một HV, chọn lớp Fast Track cho HV từ lớp thường (phải hỏi Target), lưu, Hoàn tác.
5. Kết thúc học một HV mới còn việc "Nhận thông tin": việc rời danh sách GVCN, BPXL; Hoàn tác thì trở lại.
6. Chuông và hộp nhiều HV ở giao diện tiếng Anh.

## Để sau
- Hộp nhiều HV: chọn "Lộ trình mới" hoặc hẹn tuần sau thì mỗi HV vẫn một việc, một tin riêng. Chỉ "Học tiếp ngay hôm nay" gộp thành một tin "n HV", như trước.
- Hoàn tác Bước tiếp để lại dòng ghi "ai đã làm xong" (`viec_xong_nguoi`). Có từ trước, không thuộc 65d; gần phần 65e.
