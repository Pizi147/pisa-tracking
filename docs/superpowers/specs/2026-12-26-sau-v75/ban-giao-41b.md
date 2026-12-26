# Bàn giao phần 41b: GVCN chọn kỹ năng và bước SOS một lần

Nhánh `claude/dot-41b-chon-ky-nang-sos-0bd000`, nền `8babf7abb`. Đặc tả: `41b-chon-buoc-sos.md`; luật: `plan.md` N479, N434, N331, N508.
Migrate: thêm **một** cột `sos_cases.chon_sos` (cho phép NULL), chạy hai lần an toàn. Không thêm quyền. Chưa push, chưa mở PR, chưa chạy `npm run check` đầy đủ (theo lời giao).

## Đã làm
| Việc | Người dùng thấy gì | Trong mã |
|---|---|---|
| 1–3 | SOS chốt xong, GV bộ môn chưa có việc. Case ghi "Chờ GVCN chọn" tới khi GVCN mở tuyến | cột `chon_sos`; mọi câu ghi cột ở `cases/chonKyNang.ts` |
| 4 | GVCN mở một lần cho cả bước và kỹ năng; bỏ thì ghi lý do; Hoàn tác 60 giây trả đủ | `chonBuocSos.ts` `moTuyen`, `hoanTacMoTuyen` |
| 5 | Head nhận **một** thẻ cho mọi phần bỏ. Duyệt, Từ chối, Rút, Huỷ quyết định áp cho cả kỹ năng; Khôi phục được từng kỹ năng | `duyetBoBuoc`, `chayBuocBiBo`, `moLaiKyNang` |
| 6 | Quá hạn chọn: máy mở đủ bước và Case, hạn từ hôm máy mở | `moBuocQuaHan` |
| 7 | MT mới, sửa điểm, huỷ lượt, Tạm dừng, Quay lại học: Case không kẹt ở "chờ chọn" | `chinhKyNangCho`, `moLaiChonSauNghi` |
| 8 | Tuyến hiện kỹ năng đã bỏ kèm lý do; TVV nhận một tin khi GV chọn xong hết PA | `tuyen.ts` `kyNangBo`, `xetXongPa` |
| 9 | Khối chọn hai nhóm, nút ở chân panel, dòng "Chờ Head duyệt bỏ", nút "Tiếp · Reading ›" | `KhoiChonBuoc.tsx`, `KhoiTuyen.tsx`, `PanelViec.tsx` |
| 10 | Dữ liệu mẫu có 3 HV chờ chọn, một HV có kỹ năng đang chạy PA | `n434Seed.ts` |

**Lỗi tìm ra khi thử trên bản chép thật, đã sửa:** HV có MT1 chấm muộn, MT2 đã chốt và đã mở tuyến; lúc MT1 đủ điểm thì Case đang chạy của MT2 bị kéo về "chờ chọn" rồi kẹt. Gốc: `datCho` không xét Case đang theo lượt nào. Phép `41b-7f` đỏ trước, xanh sau.

## Khác kế hoạch
- MT mới là KCK mà kỹ năng vẫn dưới: Case tạm "chờ chọn" của MT cũ chốt thành Case nhẹ, giữ Mô tả.
- Tin TVV gọi thẳng `xetXongPa` sau Xác nhận PA, Giữ PA, thêm PA đầu tiên, Head duyệt PA, "Không cần theo dõi", Duyệt bỏ. Không gọi ở `xacNhanCase` (chỉ của Case lớp thường).
- Khôi phục một Case đang chờ từ Thùng rác mà lượt đã thôi chờ: thành Case thường.
- Hàm đêm có thêm lưới an toàn dọn Case kẹt "chờ chọn".
- "Chọn bước phối hợp" đổi tên thành "Chọn bước SOS" ở cả app, theo khung.
- Phép cũ đổi theo luật mới: `prN434` (tên bước, số đếm 5d2). Trần `xacNhanPa['mở lại Case']` 33 → 34.

## Quyền từng vai
| Vai | Chọn, mở, Hoàn tác | Khôi phục, Rút | Duyệt | Thấy gì |
|---|---|---|---|---|
| GVCN của lớp | có | có | không | đủ |
| Head, GĐCN, QT | có, bỏ thì không cần thẻ | Khôi phục có | có | đủ |
| CX, Lead TVV | có như GVCN (quyền sẵn có từ N434), bỏ thì gửi Head | như GVCN | không | đủ |
| GV bộ môn | không | không | không | ô tích tắt, chân "Chỉ xem"; sau mở thấy lý do bỏ |
| TVV, Admin | không | không | không | "GV đang chọn" và hạn; sau mở thấy lý do bỏ |
| BPXL | không | không | không | chỉ bước phối hợp; phản hồi API không có tên kỹ năng, lý do, `kyNangBo` |

GVCN lớp khác và GVCN cũ sau đổi GVCN: 403 (`41b-4f`). Cột "Chọn" đo thẳng bằng `xemChon` với từng tài khoản mẫu; không đổi quyền nào.

## Câu K19 (`docs/pta/cau-hoi-logic.md`)
| Mã | Trả lời | Phép kiểm |
|---|---|---|
| A1–A3 | Việc theo lượt MT; GVCN làm, Head duyệt phần bỏ, TVV được báo; mở tuyến là xong; hết SOS thì tự đóng | `41b-2a`, `41b-7c` |
| A4 | Gọi lặp, hai người cùng lúc: không sinh Case, PA, thẻ thứ hai | `41b-3a`, `41b-4d`, `41b-6a` |
| A5 | Việc của GV chỉ sinh sau khi GVCN mở tuyến | `41b-2a`, `41b-4a` |
| B2, B3 | Bấm kỹ năng mở Case cùng panel, có "‹ SOS"; GV bộ môn xem được cả tuyến | `41b-8a`, ảnh |
| B5 | Head từ chối, quá 3 ngày, quá hạn chọn đều có đường đi tiếp | `41b-5a`, `41b-5d`, `41b-6a` |
| C4 | Một lượt lỗi giữa chừng, lượt khác vẫn mở | `41b-6c` |
| D3 | Thiếu lý do, 409, Hoàn tác: chữ đang gõ còn | bấm thử Hoàn tác; 409 mới kiểm ở máy chủ (`41b-4d`, `41b-4e`) |
| E1, E5 | Hoàn tác 60 giây trả đủ bảng | `41b-4g`, bản chép thật 16 / 16 |
| F3 | Gọi API thẳng: 403 | `41b-4f`, `41b-8a` |
| G2–G4 | MT mới, Tạm dừng, huỷ lượt: không Case mồ côi | `41b-7a` đến `41b-7f` |
| H1 | Case chờ chọn không vào số đếm nào | `41b-2a` |
| I1, I2 | Migrate hai lần; thử trên bản chép thật | `41b-1`, mục dưới |

## Bản chép thật (chép từ `mig.sqlite` 25/12, đã xoá)
- Migrate hai lần: lần hai "Không có gì để nâng cấp", `chon_sos` rỗng ở mọi Case.
- Hàm đêm, bản nền và bản này chạy cùng dữ liệu: **mọi bảng giống hệt** (so băm từng bảng, bỏ cột giờ).

| | Case đang mở | Case tạm | PA chờ | PA chạy | Phối hợp chờ | Phối hợp tổng | Việc | Chuông |
|---|---|---|---|---|---|---|---|---|
| Trước đêm | 983 | 232 | 103 | 887 | 208 | 589 | 2053 | 16204 |
| Sau đêm, bản này | 982 | 232 | 102 | 887 | 208 | 589 | 2072 | 16316 |
| Sau đêm, bản nền | 982 | 232 | 102 | 887 | 208 | 589 | 2072 | 16316 |

  Case đang mở vì vậy có đổi: một Case và một PA chờ đóng, cùng lúc một thẻ chờ duyệt đóng. Bản nền đổi y như thế, không do phiếu này.
- 16 lượt SOS của 15 HV, nhập nốt điểm cho chốt thật rồi đi hết các đường: mở và Hoàn tác về như cũ **16 / 16**; Từ chối rồi Huỷ **16 / 16**; Rút **16 / 16** (không Case nào thiếu PA); Duyệt rồi Huỷ: chỉ khác dấu "Head đã huỷ" ở thẻ, cả 16 lượt, đúng luật cũ. So mọi bảng trừ nhật ký, tin, sổ nghĩa vụ, bảng chụp Hoàn tác. Case kẹt: 0.
- Tạm dừng rồi quay lại, 5 HV: Hoàn tác về như cũ 5 / 5. Quay lại: 3 HV mở lại việc chọn; 2 HV không, vì đã có MT sau có phối hợp SOS. Hàm đêm ba lần: số Case, PA, phối hợp đứng yên, Case kẹt 0.

## Tốc độ + compute
| Đường | Trước | Sau | Trần |
|---|---|---|---|
| Xem khối chọn | 24 câu | 26 | 26 |
| Mở tuyến | 63 | 64 | 66 |
| Mở tuyến có bỏ | 73 | 74 | 74 |
| `/my-work` của GVCN | 65 | 65 | giữ |
| Hàm đêm trên bản chép thật | 2363 ms | 2369 ms | |

Web không thêm lượt gọi nào khi mở panel. Kỹ năng đã bỏ đi cùng câu đang đọc Case. Chưa đo riêng lúc lưu điểm làm chốt SOS và chưa đo trên Turso.

## Phép kiểm đã chạy
| Gói | Kết quả |
|---|---|
| `prDot41b`, `prN434` | 72 đạt, mã 0 |
| `prDot28a`, `prDot54` | 84 đạt, mã 0 |
| `cauHinhCaseSos`, `prOv13b`, `prSosLop`, `prSosYt`, `prEn`, `prChuongV2`, `prDot28b1`, `prDot28b2`, `prDot39b`, `prDot39b3` | 200 đạt, `prEn` đỏ 1 (khoá chữ Anh trùng); sửa rồi `prEn` 25 đạt, mã 0 |
| `prN203`, `prN271`, `prSosChinh`, `prSosThe`, `prDot35Admin`, `Han`, `Pa`, `Vp` | 141 đạt, mã 0 |
| Chuỗi SOS và Ý thức (`prSosTamPa`, `prOv13a`, `prSos`, `sosV3`, `prYt4` và phần đi kèm) | 920 đạt, mã 0 |
| 90 tệp khác có đọc các tệp vừa sửa | 1709 đạt, đỏ 2 (`prHvl`, `prDot52`); sửa rồi 63 đạt, mã 0 |
| `tocDo.run` | 98 đạt, mã 0 |
| 9 bước `kiem-*`, `tsc` web, `build:server` | đạt |

Phép cũ sửa thêm: `prYt4` (cho khối chọn SOS dùng chữ "PA"), `prHvl` (trạng thái Case có thêm `chonSos`).
**Chưa chạy:** `npm run check` đầy đủ, `sqld.run`, `/security-review`, `/code-review high`, gộp `origin/main`. PTA xếp lượt.

**Thứ tự nạp tệp:** `loaiYeuCau.ts` đọc một hàm của `chonBuocSos.ts` ngay lúc nạp, nạp `chonBuocSos` trước thì hỏng. Đã đổi sang gọi muộn; nạp riêng 13 tệp máy chủ đều được.

## [XM]
1. Mở lại tay việc chọn của MT cũ đã "Thay bởi MTn": chỉ có bước, không có kỹ năng.
2. Huỷ quyết định "Từ chối" rồi Hoàn tác: tin gộp cho GV không trả lại, vì một tin chung nhiều HV.
3. Điểm MT cũ vào muộn mà kỹ năng đó chưa từng có điểm ở MT cũ: Case đang theo MT sau vẫn chuyển sang MT cũ (cách cũ của web, có từ trước), nay kèm về "chờ chọn". Có nên giữ ở MT mới không?
4. Dữ liệu mẫu: một HV chờ chọn có sẵn yêu cầu "Không cần theo dõi" ở Writing Task 1, nên dòng đó trống hạn sau khi mở.
5. `plan.md` 1.6 mới gắn "[N479 SỬA]" ở N434; OV-13a không có dòng riêng trong bảng nên ghi chung ở đó.
6. CX và Lead TVV chọn được bước và kỹ năng thay GVCN, nhưng chân panel chỉ ghi "Head, GĐCN hoặc QT làm". Có giữ quyền này không?
7. Menu "Đổi bước", nút "Sửa" của khung để 42a; bố cục thẻ duyệt để 42c (đã chốt ①).

## Để bấm thử cuối
- GVCN: mở việc "Chọn bước SOS", bỏ một bước và một kỹ năng, bấm Mở tuyến khi chưa có lý do (phải nhảy tới ô thiếu), ghi lý do, mở, Hoàn tác, mở lại.
- GVCN: bấm "Tiếp · Reading ›", rồi "‹ SOS" quay lại.
- Head: Chờ duyệt, xổ thẻ "Bỏ …", Duyệt; một thẻ khác thì Từ chối, xem GV bộ môn có việc hôm đó.
- GVCN: Khôi phục kỹ năng đã bỏ; Rút khi thẻ còn chờ.
- GV bộ môn: trước khi mở không có việc mới; sau khi mở có Case.
- TVV: nhận một tin sau khi GV xác nhận hết PA.
- Hai người mở cùng lúc: người sau thấy báo tải lại, chữ còn.
- Trang tiếng Anh: khối chọn và thẻ duyệt.

## Sau khi PTA rà (27/12, nhánh `phong/luot-4-ghep`)
Lỗi đã sửa, mỗi lỗi có phép đỏ trước:

| Lỗi | Sửa | Phép |
|---|---|---|
| Case mở từ MT trước đang chờ chọn, Head duyệt "Không cần theo dõi" (hoặc Kết thúc Case), GVCN mở tuyến, rồi Head Huỷ quyết định: Case kẹt "Chờ GVCN chọn" tới hàm đêm | Huỷ quyết định gọi `chinhKyNangCho`; hàm đó nhận cả Case còn `cho` khi tuyến đã mở | 41b-9b |
| Cũng Case đó, Head kết thúc rồi Mở lại: MT này không hỏi PA nữa | `moLaiCase` giữ `cho`; tuyến đã mở thì chạy và hỏi PA | 41b-9b |
| GV đã thêm PA đúng loại quy chế cho mọi kỹ năng lúc chờ: mở tuyến xong TVV không bao giờ có tin "GV đã chọn xong PA" | `moKyNang` xét tin; Hoàn tác mở tuyến gỡ tin | 41b-9a |
| MT cũ đủ điểm muộn, Case tạm đã có mốc của MT sau: huỷ rồi khôi phục lượt thì mất Case đang chờ | `caseSinhRieng` tính Case tạm của chính lượt | 41b-9c |
| PA còn chờ GV chọn mà khối chọn ghi "PA đang chạy" | `coPa` chỉ tính PA đang chạy, còn lại ghi "Case đang mở" | 41b-7b |

Giao diện: đầu panel theo khung ("Chọn bước SOS · tên HV", mở tuyến rồi thì "SOS · tên HV"; dòng dưới SOS n, lớp, MT · tuần). Chân panel một dòng: "Còn thiếu lý do: … +n", rê chuột thấy đủ. "Việc tiếp" không rớt dòng.

[XM] thêm:
- HV Tạm dừng lúc MT cũ (chấm muộn) đang chờ chọn mà đã có MT sau: quay lại học thì việc chọn của MT cũ không mở lại, Case tạm chưa có gì nằm ở Thùng rác. Đúng `luat-moi.md` mục 10, nhưng không ai được báo.
- Xoá Case đang chờ Head duyệt bỏ rồi khôi phục sau khi thẻ đã đóng: về Case thường, không có PA quy chế.
- BPXL đọc được lý do bỏ một BƯỚC khi gọi thẳng `/students/:id/phoi-hop-sos` (có từ N434, màn không hiện). Kỹ năng và lý do bỏ kỹ năng thì không đường nào lộ.
