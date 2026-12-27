# Bàn giao phần 42a-1: Case nằm trong tuyến SOS

Nhánh `phong/dot-42a-1-tuyen-case`, nền `1460beca9`. Đặc tả: `42a-case-trong-tuyen.md` Việc 1 đến 6; luật: `plan.md` N479, N434, N331, N470.
Không migrate, không thêm cột, không nới quyền nào. Chưa push, chưa mở PR, chưa chạy `npm run check` đầy đủ (theo lời giao: PTA ghép và chạy).

## Đã làm
| Việc | Người dùng thấy gì | Trong mã | Commit |
|---|---|---|---|
| 1 | Hết bước mà còn Case: panel ghi "Chỉ còn Case", tuyến chưa đóng. Case cuối đóng thì tuyến tự "Hoàn thành" | `CASE_MO`, `conCase`, `dong` ở `sosCha.ts` | `24668d7df` |
| 2 | Không còn nút Hoàn thành ở việc chính SOS. Mở lại và Hoàn tác "Mở lại" còn | `bamTrangThaiCha` | `ab4ae4593` |
| 3 | Mỗi Case một dòng "Kỹ năng cần PA" trong Tuyến, bấm tên mở Case. "SOS trước" là dòng gập | `DongCase`, `SosTruoc` | `9f7eb9d5d` |
| 4 | Mở Case từ đâu cũng có thanh Phối hợp và Tuyến | `NganCase.tsx` | `ff4ef815c` |
| 5 | ⋯ › "Đổi bước": bỏ và lấy lại nhiều bước một lần, Hoàn tác 60 giây | `yThuc/doiBuocSos.ts` (mới), `KhoiChonBuoc.tsx` | `6e7f3bb95` |
| 6 | MT mới vẫn SOS, quy chế cùng loại PA đang chạy: một nút "Xác nhận, chạy tiếp tới MTn", ô nhận xét không bắt buộc | `giuPaGv`, `CaseSosControls.tsx` | `6997ecbf6` |
| Sửa sau khi bấm thử | xem mục dưới | `api.ts`, `CasePanel.tsx`, `tuyen.ts` | `6ce5f6c4d` |
| Sửa sau khi đo trên bản chép thật | xem mục dưới | `sosCha.ts`, `kiem-khuon-panel.mjs` | `28961e1f3` |

**Lỗi tìm ra khi bấm thử và khi đo, đã sửa:**
- Xác nhận PA xong mà dòng Case trong Tuyến vẫn ghi "Chờ chọn PA": nay lưu Case thì tuyến đang mở tải lại (`42a1-6d`).
- Bỏ họp ở "Đổi bước" mà hai dòng họp ghi "GVCN đưa Meeting về Cần xử lý": nay ghi đúng lý do vừa gõ (`42a1-5f`). Lỗi có từ trước, "Đề nghị bỏ" cũng bị.
- BPXL đọc được lý do bỏ của bước khác ("Đã bỏ · …"): nay chỉ thấy "Đã bỏ" (`42a1-5f`). Lỗi có từ trước.
- Mọi PA đã xong mà Case chưa kết thúc: dòng ghi "Xong ✓" trong khi tuyến "Chỉ còn Case". Nay ghi "Chờ kết quả cuối" (`42a1-3f`). Trên bản chép thật có 2 Case như vậy.
- Bước `kiem-khuon-panel` hỏng vì khung panel kéo cả trang Báo cáo PH vào gói: đã gỡ đường nhập đó. Phép này còn giữ luật cũ (khối "Case & phương án" ở việc chính), đã đổi theo khung mới.

## Khác kế hoạch
- `doiBuoc`, `hoanTacDoiBuoc` ở tệp mới `doiBuocSos.ts`, không ở `chonBuocSos.ts`. Lấy lại trước, bỏ sau, để việc chính không tự khép giữa chừng. Chụp hoàn tác bằng `chupKhac` thay `chayCoChup`.
- `ghiTuXong` vẫn được gọi khi còn Case, kèm cờ `ngam` (web không mở hộp "Để mở"). Bỏ hẳn thì Hoàn tác bước cuối không đưa việc chính về mở. Phiếu ghi "không được gọi"; người dùng thấy đúng như phiếu.
- Nhận xét kỳ này đi qua tham số riêng của `ghiLichSuChon`, không qua `duoi` (chỗ đó thay mất chữ "MT · SOS").
- Khi đang có bước xin bỏ sau mở tuyến, dải "Chờ Head duyệt bỏ" chỉ có "Sửa", không "Rút lại": mỗi bước một thẻ, rút từng bước ở trong "Sửa".
- Phép cũ đổi: `prN283` (N295 ㉑) đóng thêm Case lúc dựng; `kiem-khuon-panel.mjs` theo khung mới; `bam-thu-chuong-viec.mjs` thôi gọi Hoàn thành.

## Quyền từng vai
| Vai | Mở lại việc chính | Hoàn thành việc chính | Đổi bước | Thấy Case, kỹ năng, lý do bỏ |
|---|---|---|---|---|
| GVCN của lớp | có | 409, không ai bấm được | có; phần bỏ gửi Head | có |
| Head, QT | có | 409 | có; bỏ thẳng | có |
| GĐCN | có (quyền sẵn có) | 409 | có (quyền sẵn có) | có |
| GV bộ môn, TVV | không | 403 | 403, không có nút | có, chỉ xem |
| GVCN lớp khác | không | 403 | 403 | như quyền sẵn có |
| BPXL, Lead BPXL | không | 403 | 403 | không (`42a1-1d`, `42a1-5f`); BPXL còn dò mọi lượt gọi API lúc mở panel, Lịch sử, Nhật ký |

Chặn thêm đúng hai chỗ phiếu ghi (Hoàn thành, Đổi bước) và một chỗ theo lời giao (BPXL không nhận lý do bỏ). GVCN không bỏ được "Trao đổi với PH" đang do TVV giữ (như trước).

## Câu K19 (`docs/pta/cau-hoi-logic.md`)
| Mã | Trả lời | Phép kiểm |
|---|---|---|
| A3 | Xong khi hết bước và hết Case; máy tự đóng, không ai bấm | `42a1-1a`, `42a1-2`, bấm thử trọn tuyến |
| A4 | Gửi Đổi bước hai lần, hoặc tuyến vừa đổi: 400 / 409, không ghi gì | `42a1-5b` |
| B2 | Bấm Case trong Tuyến mở cùng panel, có "‹" về việc chính | `42a1-3c`, ảnh `web-case-tu-tuyen-1440` |
| B3 | Người giữ một bước xem được việc chính và cả tuyến; BPXL không thấy Case | `42a1-1d`, `42a1-5c` |
| B4 | Bước và Case đóng độc lập; số "Phối hợp x/n" chỉ đếm bước | `42a1-3a`, `42a1-1c` |
| D3 | Nhận xét, lý do đang gõ còn sau Hoàn tác, sau "Đổi phương án" rồi "Không đổi nữa" | bấm thử |
| D4 | 1440 và 1280 không cuộn ngang | đo `scrollWidth` ở 1280 |
| D5, D6 | Tuyến đã xong vẫn đủ bước, đủ Case, mở được Case | ảnh `web-trontuyen-5-dong-1440` |
| E1, E5 | Hoàn tác 60 giây trả đúng từng cột | `42a1-5a`, `42a1-5c`, `42a1-5d`, `42a1-6a` |
| E3 | Mở lại tuyến tự xong còn dùng được | `42a1-2` |
| F3 | Gọi API thẳng bị chặn đúng vai | `42a1-2`, `42a1-5c`, gọi thẳng bằng 5 vai |
| G1, G4 | MT mới: Case đi tiếp, tuyến cũ ghi "Tiếp ở MTn" và đóng được | `42a1-1b` |
| H1 | Tuyến chỉ còn Case không ở Công việc của GVCN | `42a1-1c`, bản chép thật |
| I2 | Không migrate; đã đếm trên bản chép thật | mục dưới |
| U1, U2 | Một khối Tuyến; "SOS trước" gập sẵn | ảnh |

## Bản chép thật (chép từ `mig.sqlite` 25/12, đã xoá)
- Migrate hai lần: lần hai "Không có gì để nâng cấp".
- 180 tuyến SOS: **132 còn bước, 38 chỉ còn Case, 10 hết cả hai**. Khớp số trong phiếu. Đếm theo dòng Case như bản nền thì ra 132, 41, 7, vì Case đã sang MT sau vẫn giữ tuyến cũ mở.
- 556 Case mở đứng ở 180 lượt đó, 554 có dòng trong Tuyến. Hai Case còn lại là Case tạm (MT chưa chốt điểm), đúng luật không hiện.
- 27 Case ghi "Tiếp ở MTn". 4 Case của một HV ghi "Tiếp ở MT3" ở tuyến MT4: MT4 nhập điểm trước MT3 nên Case đứng ở MT3 thật.
- Công việc và Đang theo dõi, 82 tài khoản, 16 kiểu vai: **số dòng trước và sau giống hệt ở mọi vai**.

## Tốc độ + compute
| Đường | Trước | Sau | Trần |
|---|---|---|---|
| `GET /tuyen/phoi_hop` (bản chép thật, 327 lượt) | trung vị 23 câu, cao nhất 27; 9,0 ms | 23 và 27; 7,5 đến 8,9 ms | 20 và 23 của phép giữ nguyên |
| `/my-work`, Đang theo dõi | | số câu cao nhất như cũ ở mọi vai | giữ |
| Đổi 1 mục | đường mới | 98 câu | 102 |
| Đổi 4 mục | đường mới | 214 câu | 218 |
| Hoàn tác Đổi bước | đường mới | 29 câu | 33 |

Đổi bước tốn khoảng 65 câu cố định để chụp bản hoàn tác, mỗi kỹ năng lấy lại khoảng 40 câu (`moLaiKyNang` sẵn có). Mở khung "Đổi bước" không gọi thêm. "SOS trước" chỉ gọi khi bấm mở. Lưu một Case lúc tuyến SOS đang mở thì gọi lại `GET /tuyen/phoi_hop` **một** lần, trước đây không gọi (nên chữ bị cũ). Chưa đo trên Turso.

## Phép đã chạy
Đạt hết: `prDot42a1` (390 với phần khung chung), hai nhóm cuối 1187 và 652 phép (gồm `prDot41b`, `41c`, `54`, `39d`, `prN91`, `prN434`, `prN283`, `prN331`, `prDot21a`, `prBpxl`…), `prDot28a`, `28b1`, `28b2`, `28d`, `prEn`, `prDich`, `tocDo.run` 98, chín bước `kiem-*`, `tsc` web.
Mọi phép trên chạy trên mã cuối cùng của máy chủ. Chưa chạy: cả bộ `npm run check`.
Máy kiểm `kiem.mjs --tu 1280 --bo 63,19`: 24 "phải sửa", không cái nào do phần này: dấu ⚠ dùng cả app, viền focus nằm ở `index.css`, hai chỗ ở `KhoiGiaoViec.tsx` có từ trước.

## [XM]
1. Trong Case, Tuyến đã ghi "Xác nhận PA" khi chỉ cần xác nhận. **Dòng ở danh sách Công việc và tiêu đề panel nhiều HV vẫn ghi "Chọn PA"**: chữ do máy chủ sinh, dính cách gộp nhóm.
2. (Xong ở lượt sửa hình: "Việc này" chỉ còn cho trình đọc màn hình.)
3. Khung cho bỏ kỹ năng chưa có PA ngay ở "Đổi bước". Làm theo PTA chốt câu ④: không, dùng "Không cần theo dõi" ở Case.
4. "Nhận xét kỳ này" dùng ô soạn của Kết quả PA (39b); ô đó không có nút tệp, khung có.
5. Khối Case ở việc của TVV: khung vẽ bảng mở sẵn có nội dung PA; phiếu bảo giữ khối cũ.
6. Bước bị bỏ vì thi thật gần: BPXL cũng chỉ thấy "Đã bỏ", không thấy "Thi thật trong 21 ngày".
7. Người chỉ xem Case không có khung "SOS mới"; PA chờ vẫn là một thẻ ở danh sách, ghi "Xác nhận PA".

## Còn hỏng, chưa sửa (ngoài phần giao diện được giao)
- `suaLoiNong` N1 (11) đỏ: thiếu nhãn nhật ký cho `sos_coordination.doi_buoc_hoan_tac` (Hoàn tác Đổi bước, thêm ở phần này). Thêm nhãn ở `shared/domain/nhatKy.ts` cạnh dòng 107 và bản Anh của nhãn đó. Chưa thêm thì Nhật ký ghi "Thao tác hệ thống" và lượt kiểm đầy đủ sẽ đỏ.
- Có từ trước: làm Case mở từ việc chính SOS thì dòng "Phối hợp SOS" bên trái hiện "✓ Xong" sai tới khi tải lại trang. Chỗ: `PanelViec.tsx` khoảng dòng 147, `onChanged` gọi `onDaLam()` cả khi đang mở Case khác.

## Để bấm thử cuối
1. GVCN: tuyến SOS › ⋯ › Đổi bước, bỏ một bước và lấy lại một bước, Gửi Head duyệt, Head **từ chối** một bước ở trang Duyệt rồi xem lại tuyến.
2. Hai người mở cùng một tuyến, một người đổi trước: người sau lưu phải gặp "Tuyến vừa đổi", chữ lý do còn.
3. GV bộ môn: MT mới vẫn SOS, quy chế **khác** loại: vẫn ba ô và thẻ Head.
4. Panel nhiều HV ở Công việc: khung "SOS mới" trong từng HV, có "Đổi phương án" và ⋯ (đã bấm với 2 HV trên bản mẫu).
5. Mở Case từ Hồ sơ HV, từ chuông, từ trang Test: có thanh Phối hợp và Tuyến.
<<<<<<< HEAD
6. Bản tiếng Anh: chữ trạng thái dài ("Awaiting PA confirmation") xuống hai dòng ở thẻ kỹ năng và Tuyến.
=======
6. Giao diện sáng và bản tiếng Anh của khung Đổi bước, khung SOS mới (mới chụp bản tối, tiếng Việt).

## Sau khi PTA rà
Rà độc lập trên nhánh `phong/dot-42a-1-ra` (từ `502d8c986`), chỉ sửa máy chủ. Không migrate, không thêm cột, không nới quyền.

| Lỗi | Nay | Commit | Phép |
|---|---|---|---|
| Mở lại tuyến, lấy lại một bước, rồi Hoàn tác "Mở lại": bước vừa lấy lại bị khép, tuyến đóng mà Head không biết | 409, tuyến giữ nguyên | `ef027e55f` | `42a1-7a` |
| BPXL, Lead BPXL còn nhận lý do bỏ bước ở Đang theo dõi, ở thẻ chờ duyệt lúc mở tuyến, ở danh sách phối hợp của HV (chỗ cuối có từ nền) | chỉ thấy "Đã bỏ" / "Chờ Head duyệt bỏ" | `c260e9879` | `42a1-7b`, `42a1-7c` |
| Gửi Hoàn tác Đổi bước hai lần: lần hai đảo luôn lần đổi trước đó | 409 | `b369ec6d6` | `42a1-7d` |
| BPXL gọi thẳng thì lấy được tệp ở Mô tả, Kết quả việc chính, dù chữ hai ô đã ẩn (có từ nền) | 403 | `15fee43fa` | `42a1-7b` |

**PTA sửa nốt khi ghép**: tuyến đã hết bước mà bấm "Mở lại" thì có nút trạng thái để đóng lại (đúng ngày, đúng người cũ), ai sửa được việc chính cũng bấm được; còn bước chờ thì 409. Làm Case mở từ Tuyến không còn ghi việc chính là "✓ Xong". Nhãn Nhật ký "Hoàn tác đổi bước SOS".

**Bản chép thật** (đã xoá): Đổi bước rồi Hoàn tác 114 / 114 tuyến, không bảng nào lệch; Mở lại rồi Hoàn tác 97 / 97 (riêng giờ xong của tuyến khép tay lệch vài mili giây); PA cùng loại 5 / 5. Số tuyến xem được và sửa được của 37 tài khoản, 17 kiểu vai: giống hệt nền. BPXL nhận 0 Case.
**Số câu** (182 tuyến, GVCN): mở tuyến 24 giữa, 31 cao, như nền; mở Case 45 giữa (nền 44), cao 60 như nền.
**Phép**: 567, 501, 647, 493, 729 và 472 phép theo nhóm, `tocDo.run` 99, đạt hết. Chưa chạy `npm run check` đầy đủ, chưa đo trên Turso.

[XM] thêm:
1. (Đã làm khi ghép: xem trên.)
2. PA đang chờ Head duyệt Kết thúc mà GV bấm "Xác nhận, chạy tiếp": thẻ còn nguyên, Head duyệt sau thì PA vẫn dừng (có từ nền). Đề xuất rút thẻ khi xác nhận.
3. `GET /students/:id/phoi-hop-sos` vẫn gửi BPXL tên kỹ năng dưới kỳ vọng và Overall (có từ nền). Chưa đổi vì là quyền xem sẵn có.
4. Hai tuyến "Thay bởi MTn" còn Case mở ở lượt cũ: tuyến cũ tính đã đóng, Case không vào tuyến MT mới.
5. Nhận xét kỳ này dài quá 500 ký tự vẫn thành lý do của thẻ Head khi khác loại.
>>>>>>> phong/dot-42a-1-ra
