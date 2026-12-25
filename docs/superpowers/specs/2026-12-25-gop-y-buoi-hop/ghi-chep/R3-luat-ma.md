# R3: phản biện thiết kế N467 (luật · mã · thứ tự)

Kiểm 25/12 trên main `edb78cc61`, chỉ đọc. Số đếm: bản chép `mig.sqlite`. Số trong ngoặc sau mã luật là dòng trong `plan.md`. Không chạy phép kiểm, không mở web. Kết luận từ đọc mã ghi rõ tệp:dòng; chỗ chưa xem ghi "chưa kiểm".

## A. Luật bị trái mà thiết kế chưa nêu

### A1. Phải hỏi chủ SP hoặc phải sửa thiết kế

| Luật | Ý ngắn | Chỗ trái | Lời 25/12 đủ chưa |
|---|---|---|---|
| N325 (454) | Hạn Kết quả PA là thứ Năm; việc chính SOS 7 ngày (việc mới) | ② ghi "hạn thứ Ba sau mốc", ③ ghi "hạn 5 ngày". Mã: `server/src/migrate/prDot10Han.ts:20` | Lời không nhắc. Thiết kế dùng số cũ: sửa, không hỏi |
| N57 (215) | BPXL không đọc bàn giao, hồ sơ, Case, điểm | ⑨ thêm BPXL vào Bàn giao, Đổi GV (xem B6) | Lời chỉ nói "việc về lịch". Bỏ khỏi Bàn giao, giữ ở Xếp lịch MT; muốn rộng hơn thì hỏi |
| N279 ③ (408) | BPXL chỉ theo dõi HV mới, chuyển lớp | ⑨ mở rộng hơn thế | Như trên |
| N295 ⑪ (424), N209 (610) | Người theo dõi vẫn nhận tin "Có kết quả" | ⑨ "người mới thêm không nhận tin SOS xong" | Không đủ. Hỏi, hoặc bỏ ý này |
| N451 (576), N246 (607) | Ghi nhận quá 15 ngày không tự kèm lần sau; đủ 3 vi phạm / 2 tuần thì hết "Chỉ ghi nhận" | ⑤ hứa "để đó, đi kèm lần sau" | Không đủ. Lỗi nhẹ nay tính như vi phạm nên HV chạm mốc 3 / 2 tuần sớm hơn: phải nói với chủ SP |
| N5 (163), N125 (283), N126 ④, N278 | Không nâng phải có lý do và Head duyệt | ⑤ có hỏi nhưng không ghi mã | Đang hỏi, thêm mã |
| N17 (175), N107 (265), N163 (321), N178 (326) | Không đạt kỳ vọng thì sinh Case + PA Tutor | ⑦ chỉ nói SOS mức 3, chưa nói ca này | Không đủ. Thêm vào câu hỏi "còn học kèm 1–1 không" |
| N331 (460) | MT mới có SOS: GVBM chọn song song / thay / giữ PA | ③ GVCN chọn kỹ năng, chưa nói ai chọn trước | Đủ cho "GVCN chọn kỹ năng". PTA phải viết thứ tự hai lần chọn |
| N65 (223) | Head muốn xem lớp mình dạy thì vào Công việc | ① bỏ chấm ở Công việc: Head kiêm GV mất chỗ xem riêng bài mình (B1) | Đủ về hướng; phải cho Head kiêm GV lọc "Lớp tôi dạy" ở Test |

### A2. Lời 25/12 đủ thay, nhưng phải ghi mã luật bị sửa

| Luật | Chỗ trái |
|---|---|
| N131 ①② (288), N339 (468), N54 (212) | Kỳ ghi 2 tuần thành 4 tuần (thiết kế chỉ nêu N151). Phải nói luật vắng xếp bù +1 tuần giữ hay bỏ |
| N90 (248) | Kỳ quá hạn 30 ngày thì sang kỳ kế. Kỳ 28 ngày vẫn chạy (`shared/domain/congViec.ts:43-50`) nhưng gần như chạm mốc: ghi rõ giữ 30 ngày |
| N8 (166), N134 (292), N434 (559) | Chốt điểm là có việc Case ngay. ③ hoãn việc của GVBM tới lúc GVCN mở tuyến |
| N87 (245) | Case không thành khối Tuyến |
| N91 (249), N284 ④ (413), N112 (270), N295 ㉑ | Việc chính tự xong khi hết việc con, "còn n việc con". Case là việc con mà không đếm: phải viết thành ngoại lệ (B4) |
| N323 (452), N179 ② (327), N139 (293) | Case gập sẵn trong panel SOS; không ai thấy hai dòng cùng HV × lượt SOS. ③ để GVBM có dòng Case và (⑨) dòng SOS theo dõi: nói rõ hai tab khác nhau |
| N337 (466), N135, N427 ①, N44 | Mockup v54 và các nhóm ở Công việc. ① gộp thành một dòng: cần mockup (K10) |
| N39 (197) | Bỏ giá trị "đợt MT". ① lại có tab MT1 … MTn ở Hồ sơ Lớp |
| N187 ② (341) | Mô tả ghi "(Không nâng bậc)" kèm bậc. ⑤ kiểu mới không mang bậc |
| N384, N386 (513, 515), N458 (581) | Trần 8 đếm cả nhắc nhở; tên mục "Vi phạm / Nhắc nhở" trong + Task |
| N301 | 53 nhắc nhở cũ: cái chưa sinh việc vẫn được hàm đêm sinh việc, hay thôi? ⑤ chưa nói |
| N140, N261, N465 | HV chuyển lớp: GV cũ giữ kỳ cuối, nay tối đa ~2 tuần, sau ② thành ~4 tuần (`server/src/cases/hanChuyenLop.ts:300-330`) |
| N10 (168), N130 (287), N239 (383) | + MT chỉ Head / Admin / QT; hai MT không cùng tuần; số cao không đứng trước số thấp. ⑥ chưa nói 4.1 có theo không |
| N43, N56 | Trường tutor trong form Kết quả PA: ⑦ đủ thay, chưa ghi mã |

### A3. Luật phải GIỮ khi dời màn, thiết kế nên chép vào kế hoạch
N383 tuần thi từng kỹ năng, N314 "Đã huỷ", N264 và N120 nút Dịch: ở Phiếu MT. N42, N104, N145, N81: khi dời Speaking. N287 ③ giao Nhập điểm cho bất kì ai (416), N225 đổi người chấm. N373 ⑤ (502): việc Trao đổi với PH chỉ TVV thấy ở Cần chú ý, **đã trả lời sẵn câu hỏi thứ hai của ⑧**, không cần hỏi lại. N116 ①, N115, N379: hồ sơ không thiên về công việc.

Đã soát, không trái: N321, N35 (đã bị N138 thay), N412.

## B. Sáu khẳng định

### B1. "Lưới Lịch Test và panel Nhập điểm là một": ĐÚNG với L R W, SAI với Speaking; câu "không mất tính năng nào" SAI
- L R W dùng chung `LuoiNhung`: `web/src/modules/congViec/PanelNhapDiemTuan.tsx:121`, `web/src/modules/test/lichTest/HangLop.tsx:198`, `KhoiNo.tsx:129`.
- Speaking là màn khác: `PanelChamSpeaking.tsx` dùng `LuoiFT`, API `/my-work/cham-speaking`, ô "GV chấm", mục Chi nhánh khác.
- **Mất nếu chỉ dời lưới, thiết kế chưa liệt kê:** giao Nhập điểm cho bất kì ai, "còn n / m bài", "Việc tiếp ›" (`PanelNhapDiemTuan.tsx` ~25–57).
- **Người được giao ở chi nhánh khác không thấy lớp ở Lịch Test.** Quyền ghi điểm có (`server/src/permissions.ts:1177`), phạm vi danh sách không cộng phần được giao (`permissions.ts:541-552`, dùng ở `server/src/cham/canCham.ts:908`). Bỏ chấm ở Công việc là họ mất đường vào.
- "GV L R W chỉ thấy bài của mình" chưa có ở lưới Test: `HangLop.tsx:198-201` không truyền lọc cột / HV. Đây là phần phải làm mới.
- Head / QT kiêm GV không có "Lớp tôi dạy" (`canCham.ts` ~501, ~907).
- Đúng: `chamTuanNay` có ở máy chủ, web không vẽ (`canCham.ts:618, 967-976`). GV cũ còn nợ bài vẫn vào được (`permissions.ts:523`).
- `shared/domain/dieuHuong.ts` ~129–150 đang chuyển `/test/cham` về Công việc: phải đảo chiều, không thì chuông cũ quay vòng.
- Chưa kiểm: chặn rời trang khi còn ô chưa lưu ở Test có đủ như panel không (Test có đếm ô, `web/src/modules/test/LichTestTab.tsx:117-125, 214`).

### B2. "Bỏ công tắc nhắc nhở, máy chủ vẫn nhận bản cũ": ĐÚNG, nhưng chưa thành "một loại"
- `server/src/routes/index.ts:1772, 1781, 1821`; `server/src/yThuc/violations.ts:285, 355, 442, 538`: không gửi `chiNhac` thì ghi vi phạm thường.
- Tab web cũ chưa tải lại vẫn tạo nhắc nhở, hàm đêm sinh việc cho TVV sau 3 ngày (`server/src/yThuc/nhacNho.ts:20, 101`). Muốn chỉ một loại thì máy chủ phải coi cờ này như không có.
- Không gỡ được cột `chi_nhac`: `tuyenQuaHan.ts:44`, `trangThai.ts:161`, `thongKe.ts:111-192`, `xuLy.ts:94, 101` (đều ở `server/src/yThuc/`). 776 vi phạm, trong đó 53 nhắc nhở, chưa cái nào bị rút.
- "Không nâng ở RP 2.1 bị sinh lại Meeting": ĐÚNG theo mã. Việc họp mở theo tên bậc, không xét có nâng hay không (`server/src/yThuc/baoPhTvv.ts:233`, `shared/domain/yThuc.ts:174`).
- Kiểu "Không nâng" riêng không cần migrate (cột `kind` là chữ tự do), nhưng phải sửa `xuLy.ts:1220, 1250-1257` và mọi chỗ đổi `kind` thành nhãn / bậc.

### B3. "Đổi 2 thành 4 tuần đụng nhiều chỗ": ĐÚNG; thiết kế thiếu một chỗ quan trọng
- Nguồn chung: `shared/domain/week.ts:47 soNgayKyKqPa`, đọc theo ngày bắt đầu PA. Vì vậy **chỉ PA mới = thêm một bản hạn; PA đang chạy đổi luôn = phải lưu mốc đổi.**
- **Sổ nghĩa vụ có tính riêng, thiết kế chưa nêu.** `server/src/worklist/metrics.ts` ~603–660 đánh mã nghĩa vụ theo số thứ tự kỳ, `server/src/phanTich/soNghiaVu.ts:505-513` ghi vào sổ (1.725 dòng, 392 chưa xong). Đổi kỳ PA đang chạy mà không có mốc thì tỉ lệ đúng hạn đã qua bị tính lại.
- Không có hàm đêm tự ghi kỳ.
- Viết cứng 14 ngày: `week.ts:34`, `shared/domain/display.ts:389-404`, `server/src/phanTich/hieuQuaPa.ts:353`, `server/src/worklist/metrics.ts:585-587`.
- Chỉ đổi số thì PA một tháng bị đòi 2 lần ghi (kỳ 1 ở ngày ~31, mốc PA ở ngày ~34 trở đi): phải sửa `laLanGhiCuoi` (`shared/domain/sosV4.ts:65-76`). Thiết kế đúng khi nói luật gộp là bắt buộc.
- Khoá đủ kỳ: `server/src/cases/cases.ts:4529-4537`, `paDongBo.ts:116-118`, web `CapNhatTuan.tsx:450`, `CasePanel.tsx:1226, 1249`.
- Chữ "2 tuần" còn ở `shared/domain/loaiYeuCau.ts:303`, `quyChe.ts:19-21`, `shared/huongDan/gv.ts:153, 405, 650, 752`.

### B4. "Case trong tuyến SOS mà không đếm": làm được, nhưng tuyến sẽ đóng trước Case
- Việc SOS tự xong khi hết bước phối hợp, Trao đổi với PH, họp và việc tay (trigger, `server/src/yThuc/sosCha.ts:85-150`). Case và PA không nằm trong phép đếm. Trung bình 6,1 ngày (103 lượt), PA thì cả tháng.
- Lúc đó dòng SOS rời Công việc của GVCN; dòng Case của GVBM vẫn còn, "Quay lại việc chính" dẫn tới việc đã xong. Dữ liệu: 269 PA đang chạy thuộc SOS đã xong.
- **Phủ thấp:** 1.198 Case đang mở, chỉ 277 có việc SOS còn mở, 279 thuộc SOS đã xong, 547 ở lượt không có tuyến SOS, 95 không gắn lượt. Khoảng một phần tư nhìn thấy "Case trong tuyến". Nên nói trước với chủ SP.
- **Ca thiết kế bỏ sót:** GVCN bỏ hết bước, chỉ giữ kỹ năng → không việc con nào → SOS tự xong ngay lúc mở tuyến.
- **"Xem cả tuyến qua dòng SOS" (⑨) hỏng sau 7 ngày:** danh sách Đang theo dõi chỉ giữ tuyến còn bước hoạt động, không xét Case (`server/src/yThuc/tuyen.ts:1478-1503`). GVBM, TVV mất dòng khi PA còn chạy.
- Đề xuất: việc SOS vẫn Xong như nay, không kéo dài; tuyến còn hiện ở Đang theo dõi chừng nào còn Case mở; dòng Case ghi "SOS đã xong · Listening đang chạy PA".
- Hoàn tác Mở tuyến và thẻ duyệt bỏ bước (`server/src/yThuc/chonBuocSos.ts:153` và `hoanTacMoTuyen`) phải gồm cả phần kỹ năng.

### B5. Gỡ Tutor + Head tutor + quyền tutor.*: KHÔNG hỏng tài khoản nào; có ba chỗ dễ vấp
- 0 tài khoản vai `head_tutor`, 0 quyền riêng `tutor.*`, 0 nhận xét. `tutor.view` gắn cho 6 vai, `tutor.manage` cho 2 vai: các vai này chỉ mất mục Tutor.
- **`/tutors/chon` không được gỡ cùng đợt:** ô Người dạy trong form Kết quả PA đang gọi (`web/src/modules/cases/CapNhatTuan.tsx:231`, `web/src/ui/PeoplePicker.tsx:85-111`). Gỡ sau khi form ② bỏ dòng buổi.
- **Quyền phải xoá cả trong dữ liệu:** trang Vai trò đọc quyền từ DB (`server/src/platform/sysconfig.ts:472`), quyền không còn mô tả rơi vào nhóm "Chưa xếp nhóm" (`web/src/modules/platform/QuyenTheoVai.tsx:62`). Mẫu xoá có sẵn ở `server/src/migrate.ts:1232-1237`. Vậy PR này CÓ migrate.
- Thùng rác đang có loại tutor (`server/src/platform/khoiPhucRac.ts:16, 35`): giữ đọc được, hoặc ẩn dòng.
- 33 tutor đều nối tài khoản thật; giữ bảng `tutors` và 713 dòng buổi. Giữ nhãn nhật ký `nhatKy.ts:130-132`.
- Menu: `server/src/platform/nav.ts:36, 40, 76`, `web/src/App.tsx:75, 101, 235, 469-470`, `web/src/lib/session.tsx:201`; đường `/tutor` cũ vẫn về trang đầu.

### B6. Thêm người theo dõi có lộ nội dung không: SOS KHÔNG, Bàn giao CÓ rủi ro
- Ghi chú riêng TVV (`students.note`): panel SOS không đọc, ba chỗ ra dữ liệu đều chặn (`profile.ts:972`, `lichSuSua.ts:86`, `students.ts:1237`).
- SOS: Case và điểm chỉ kèm khi có quyền xem lượt (`tuyen.ts:1214`, `sosCha.ts:191`). GVBM, TVV đều có `attempt.view` (`server/src/seed/data.ts:91, 106`). ⑨ không thêm BPXL vào SOS.
- Ngoại lệ nhỏ: mô tả GVCN gõ tay không bị ẩn điểm, người theo dõi nào cũng đọc được.
- **BPXL ở Bàn giao / Đổi GV:** cổng đọc cố ý loại BPXL (`server/src/worklist/giaoViec.ts:702-712`), và "là người theo dõi" chỉ tính người thêm tay (`giaoViec.ts:678`). Thêm mặc định thì hoặc bấm vào bị chặn, hoặc phải nới cổng và lộ phiếu bàn giao (điểm, Case, nhận xét). Bỏ BPXL khỏi dòng này.
- Thêm GVBM + TVV vào SOS phải sửa bốn chỗ, thiết kế nêu ba: `theoDoiMacDinh.ts` (`sos.gvbm`), `giaoViec.ts` ~3034, `tuyen.ts:1478-1503` (chỉ quét lớp chủ nhiệm), **và hai lời gọi trong `sosCha.ts`** (`docChaCuaLuot`, `chaCuaLuot`) chưa truyền lớp và TVV.
- N256 ② (GV lớp cũ không thấy SOS mới): lấy lớp đang học thì đúng. Chưa kiểm GVBM có thấy Case kỹ năng khác không.

## C. Chia PR

### C1. Làm được ngay
| PR | Việc | Tệp chính | Migrate | Quyền | Rủi ro lớn nhất |
|---|---|---|---|---|---|
| P1 | N468 ①: bỏ dòng điểm lặp | `DiemKyNang.tsx` | không | không | mất luôn dòng nhận xét |
| P2 | ⑦ gỡ trang Tutor, vai Head tutor, quyền tutor.* | `people.ts`, `nhomQuyen.ts`, `nav.ts`, `App.tsx`, `accounts.ts`, `modules/tutor/*` | có | **có** | gỡ nhầm `/tutors/chon` làm hỏng form Kết quả PA |
| P3 | ② phần máy, CHỈ PA mới: kỳ 4 tuần, bỏ 14 viết cứng, gộp mốc cuối, MT kế chốt thì mở ghi | `week.ts`, `display.ts`, `sosV4.ts`, `metrics.ts`, `cases.ts`, `paDongBo.ts` | có (một bản hạn) | không | sổ nghĩa vụ và số đúng hạn cũ đổi |
| P4 | ⑨ theo dõi: SOS thêm GVBM + TVV; nhóm khác thêm TVV; Xếp lịch MT thêm BPXL. Bỏ BPXL ở Bàn giao; tin giữ theo N295 ⑪ | `theoDoiMacDinh.ts`, `giaoViec.ts`, `tuyen.ts`, `sosCha.ts` | không | **có** (ai đọc gì) | panel ghi có, tab không hiện; thêm ~360 tin / tháng |
| P5 | ① phần Test: dòng "Còn: tuần trước · tuần này · quá hạn", mở đúng tuần theo GV | `LichTestTab.tsx`, `canCham.ts` | không | không | số ở Test lệch số ở Công việc |

P4: nếu giữ ý "không nhận tin" thì phải chờ chủ SP; tách ra, phần còn lại vẫn làm được.

### C2. Chờ mockup
| PR | Việc | Chờ | Tệp chính | Migrate / quyền | Rủi ro lớn nhất |
|---|---|---|---|---|---|
| P6 | ① Test đủ chỗ làm: chỉ bài của mình, Speaking phẳng, giao người chấm | mockup; sau P5 | `LichTestTab`, `HangLop`, `KhoiNo`, `permissions.ts` | không / **có** | người được giao chi nhánh khác mất đường vào |
| P7 | ① Công việc còn một dòng, đảo chuyển hướng | mockup; sau P6 | `mywork.ts`, `dieuHuong.ts`, panel Công việc | không / không | chuông cũ dẫn sai chỗ |
| P8 | Phiếu MT + tab đợt (N468 ②) | mockup + 2 câu ①; sau P1 | Hồ sơ MT, Hồ sơ HV, Hồ sơ Lớp | không / không | mất Chỉnh lịch, Khôi phục, Dịch |
| P9 | ② form một ô có mẫu, bỏ buổi tutor, rồi gỡ `/tutors/chon` | duyệt chữ mẫu + mockup; sau P2, P3 | `CapNhatTuan.tsx`, `cases.ts`, `PeoplePicker.tsx` | không / không | sửa kết quả cũ làm mất dòng buổi đã ghi |
| P10 | PA đang chạy sang kỳ 4 tuần | câu của ②; sau P3 | `week.ts`, `metrics.ts`, `soNghiaVu.ts` | **có, dữ liệu thật** | số Phân tích đã qua bị đổi |
| P11 | ③ GVCN chọn kỹ năng | 2 câu ③ + mockup; sau P4 | `chonBuocSos.ts`, `mywork.ts`, thẻ duyệt | có / **có** | GVBM không có việc nếu GVCN quên |
| P12 | ③ Case trong tuyến | mockup; sau P11 | `tuyen.ts`, `sosCha.ts`, panel Case / SOS | không / có | SOS đóng, tuyến biến mất khi PA còn chạy |
| P13 | ④ ô SOS, PA ở đầu hồ sơ | mockup; sau P1, trước P8 | `profile.ts`, đầu Hồ sơ HV | không / không | đếm cả PA đã xong |
| P14 | ⑧ khối việc ở hai hồ sơ | mockup | khối việc Hồ sơ HV, Lớp | không / **có** | lộ việc tự giao (N226 ④) |

### C3. Chờ câu trả lời, xếp sau
- P15 ⑤ một loại vi phạm: 2 câu, cộng câu mốc 3 / 2 tuần. `xuLy.ts`, `violations.ts`, `nhacNho.ts`, `RecordViolationPanel.tsx`. Không migrate, có đụng quyền duyệt. Rủi ro: "Không nâng" vẫn mở họp hoặc bị tính là nâng bậc.
- P16 ⑦ loại PA Tutor: 1 câu. Đụng quy chế SOS mức 3 và Không đạt kỳ vọng.
- P17 ⑥ MT 4.1: 1 câu, để cuối hàng.

### C4. Không chạy song song (cùng tệp)
- `giaoViec.ts`, `tuyen.ts`, `sosCha.ts`: P4, P11, P12.
- `mywork.ts`: P7, P11, và P3 nếu sửa chữ kỳ.
- `cases.ts`, `CapNhatTuan.tsx`: P3, P9, P10.
- `people.ts`, `nav.ts`, `dieuHuong.ts`: P2, P7. `LichTestTab.tsx`, `canCham.ts`: P5, P6.
- Đầu Hồ sơ HV: P1, P13, P8, P14.
- Ba nhánh chạy cùng lúc được ngay: **P1 + P2 · P3 · P4**; P5 chạy cùng khi máy đủ RAM (K20: ban ngày một check).
- Rà: P2, P4, P6, P11, P14 cần `/security-review`; P3, P10, P11, P12, P15 cần `/code-review high` (K30).
