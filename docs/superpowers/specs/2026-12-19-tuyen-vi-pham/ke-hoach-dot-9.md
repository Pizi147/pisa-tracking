# Kế hoạch Đợt 9 · Đầu trang Công việc, thứ tự việc con SOS, ba sửa nhỏ

> **Cho session code:** làm theo skill `executing-plans`, đánh dấu ô `- [ ]`. Đợt 8 đã merge (`f0afb15b1`); nền là `origin/main` mới nhất.

**Mục tiêu:** đưa vào web những điều chủ SP chốt 22/12 (trả lời 9 câu). Một nhánh, một check, một PR.

**Model:** Opus 5.5 · high. Phương án B: Sonnet 5.5 · high. Skill: `karpathy-guidelines`, `ponytail` (lite), `impeccable` polish / critique / audit, `unslop` polish.

**Nguồn:**
- `plan.md`: N322 (đầu trang), N323 (việc con SOS), N6 (việc TVV), N130 + N239 (dời tuần khi nhập điểm), N328 (ô chi nhánh), N329 (báo HV cũ vào lớp), dòng "9 câu gửi 22/12 chiều".
- Mockup: `thiet-ke/v49/dau-trang-cong-viec.html` (ĐÃ DUYỆT), `thiet-ke/v50/dot-9.html?k=9` và `?k=10` (việc con SOS), `?k=6` (nhập điểm phần đã huỷ). `thiet-ke/v52/chi-nhanh-cong-viec.html` (ô chi nhánh; v52 mới hơn v49 ở chỗ này). Tất cả ĐÃ DUYỆT 22/12.
- Ảnh: `docs/anh/dau-trang-cong-viec-22-12/`, `docs/anh/dot-9-22-12/`.

## Ràng buộc
- Hình ảnh theo mockup sát, giữ mọi thao tác cũ (K11). `khop-khac-dot-9.md` có bảng thao tác TRƯỚC → SAU.
- Không thêm luật, không thêm điều kiện chặn (K1, K3). Điểm GV đã gõ luôn lưu được.
- PA cũ mang câu mẫu: để yên (N321).

## Việc 1 · Đầu trang Công việc (N322)
- [ ] Ba hàng ở mọi bề rộng cột (472 / 536 / 728 / 1398 px):
  1. tiêu đề, "n việc · m quá hạn", Đang theo dõi, Chờ duyệt, + Task, + Giao việc;
  2. năm nhóm việc luôn một hàng; cột hẹp hơn 760 dùng tên ngắn "Case · Ý thức · Hồ sơ";
  3. ô tìm (tối đa 280), Lọc, Lưu trữ › sát phải.
- [ ] Số ở đầu trang luôn ghi "n việc · m quá hạn", kể cả lúc đang lọc. Bỏ chữ "Khớp" và "đang làm".
- [ ] Đang theo dõi, Chờ duyệt có nền và viền mờ trong suốt; đang chọn thì nền accent như cũ.
- [ ] Trong Đang theo dõi, hàng 3 luôn có "Tất cả | Đã giao n", hiện cả khi n = 0. Bỏ nút tròn "Đã giao" cũ.
- [ ] **Ô chi nhánh (N328, chủ SP DUYỆT 22/12 khuya):** lên cạnh tên trang, mockup `thiet-ke/v52/chi-nhanh-cong-viec.html`. Cột dưới 640 px: ô chi nhánh + số việc thành hàng riêng, chỉ với người có hơn một chi nhánh. Sửa mẫu `OChiNhanh` (`web/src/ui/Filters.tsx:260`) một lần cho mọi trang; bỏ `elCn` khỏi hộp Lọc và khỏi số đếm "Lọc · n"; GV thay dải nút chi nhánh bằng cùng ô, giữ `cn=`.
- [ ] Giữ N181 (gạch chân), N274 (Trạng thái + Lưu trữ luôn có), N278 Q6 (ô tìm không co thành kính lúp). **Commit.**

Tệp: `HoTroHocVienTab.tsx` (~853, ~1105, ~1150–1175), `BangNhom.tsx`, `TabTheoDoi.tsx` (~73–103), `index.css` (~2476–2540).

## Việc 2 · Thứ tự trong việc con SOS (N323)
Lời chủ SP, bản cuối: "để nhận xét GV dưới mô tả việc chính đi nhé, xong mới đén case". Case vẫn gập sẵn.
- [ ] Phép kiểm trước (`scripts/kiem-khuon-panel.mjs`, đọc `data-o`): việc Trao đổi với PH của SOS có thứ tự `moTaChinh → nhanXet → casePa → moTa → ketQua`; Case `aria-expanded="false"`.
- [ ] **Một HV:** thêm ô `nhanXet` vào `THU_TU_KHUON` (`KhuonThan.tsx`), đứng giữa `moTaChinh` và `casePa`. `PanelBaoPhTvv.tsx` đưa `v.bangDiem` vào ô này **chỉ khi nguồn là SOS** (`nhanXetSosLuot`, `phoiHop.ts:486`). Khối là mục "Nhận xét GV" (đầu mục như Mô tả), mỗi kỹ năng một dòng, giữ nút Dịch, đủ chữ. Không nhận xét thì không có khối.
- [ ] Kết quả Progress / Final (cũng dùng `bangDiem`) giữ nguyên dưới Mô tả.
- [ ] **Nhiều HV** (`KhoiEmBaoPh.tsx`): tách ô Mô tả của từng HV thành ba khối: Mô tả (điểm, thiếu, kỳ vọng) → Nhận xét GV → Case & phương án gập → Kết quả. Dữ liệu lấy từ các dòng "Case", "Nhận xét GV" đã có trong `em.moTa.dong` (`phoiHop.ts:1264`), không gọi thêm. Thanh gập ghi số kỹ năng và tóm tắt trạng thái cùng chữ với `KhoiCasePa`; bấm mở ra các dòng đang có.
- [ ] Lô lớp thường, vi phạm, chuyển lớp: không đổi. **Commit.**

## Việc 3 · Dòng "Lớp ở tuần cuối" khi chuyển lớp
- [ ] `ChuyenLopPanel.tsx` (~392 một HV, ~447 nhiều HV): lớp chọn đang ở tuần cuối (10/10 hoặc tuần cuối của khoá) thì phần "tuần học n" dưới ô Lớp đổi thành "Lớp ở tuần cuối", màu vàng nhắc. Không chặn, không hỏi lại.
- [ ] Phép kiểm: lớp tuần cuối có dòng, lớp giữa khoá không có, vẫn chuyển được. **Commit.**

## Việc 4 · Phân tích tính việc sau thi cho TVV (N6)
- [ ] `server/src/phanTich/vaiNghiaVu.ts`: `thi_that: ['TVV']`, `buoc_tiep: ['TVV']`. Head làm thay khi HV không có TVV vẫn ra vai Head nhờ đường lùi có sẵn; thêm phép kiểm cho ca này.
- [ ] Kiểm "người" ghi trên dòng sổ của hai việc này là TVV của HV, không phải GVCN. Nếu sổ đang ghi GVCN thì sửa ở chỗ sinh dòng. Đo trên bản chép: số việc theo vai trước và sau, ghi vào mô tả PR.
- [ ] Sửa phép kiểm cũ `prBangVanHanh.tests.ts:194` theo N6 và thẻ "?" của GVCN `shared/huongDan/gv.ts:348` cho khớp: việc của TVV, GVCN ghi được khi có kết quả trước. **Commit.**

## Việc 5 · Nhập điểm cho phần thi đã huỷ: ô "Thi tuần" (chủ SP duyệt hình 22/12)
Lỗi GV báo 18/12: Writing huỷ vì vắng 2 lần, HV thi W2 DEC, nhập điểm xong lượt vẫn ở W1 DEC nên hạn chấm sai.
- [ ] `HopNhapDiemHop.tsx` (~270–290): ô đang huỷ thì hiện "Thi tuần" giữa khung xám và hàng điểm, dùng `ONgay kieu="tuan"` có sẵn. Chọn sẵn tuần gần nhất đã qua mà HV chưa có MT khác. Chỉ chọn được tuần này trở về trước.
- [ ] `saveScore` (`attempts.ts` ~2489–2510) nhận thêm `tuanThi` tuỳ chọn, chỉ có tác dụng khi ô đang huỷ: bỏ huỷ rồi đặt tuần trong cùng giao dịch, `khongChanThuTu` như N239, `tuDong.tuan` báo tuần mới. Kiểm giá trị gửi lên: đúng tuần có thật, không ở tương lai.
- [ ] Tuần đó đã có MT khác (N130): điểm vẫn lưu, giữ tuần cũ, thông báo nói rõ "giữ ở {tuần cũ}, {tuần chọn} đã có MT khác". Không chặn.
- [ ] Không gửi `tuanThi` (Excel, API cũ) thì như hiện nay. Hoàn tác trả cả tuần lẫn trạng thái huỷ.
- [ ] Phép kiểm `Dot9-5`: mặc định, chọn tuần khác, tuần trùng MT, tuần tương lai bị từ chối, Hoàn tác, hạn chấm tính theo tuần mới. **Commit.**

## Việc 6 · Bảng Nhập điểm thường: thấy đủ cột S (PTA soi ảnh Đợt 8, 22/12; K9)
- Panel Nhập điểm lớp có cột W tính sẵn (L R W1 W2 W S): ở 1440 cột S nằm dưới vệt mờ mép phải, phải cuộn mới thấy rõ. Nhập MT cũ (không có cột W) thì đủ.
- Sửa: thu cột ô và cột tên trong lưới panel vừa đủ để cả S nằm ngoài vệt mờ ở 1440 và 1280; ô vẫn đọc được "✓7.0 / 31 câu". Kỳ vọng · Overall · Kết quả vẫn cuộn ngang. Không đổi bề rộng panel.
- Kiểm: ảnh panel MB FT 531 ở 1440 và 1280, cả Nhập điểm tuần dùng chung lưới.

## Việc 7 · HV cũ vào lớp thì GV của lớp cũng được báo (N329, chủ SP duyệt 22/12 khuya)
Hiện nay: HV mới hẳn thì GVCN, BPXL, GV bộ môn, Head đều có tin (`baoGvLop`, N277). HV cũ quay lại, sang lộ trình mới, chuyển lớp thì GV bộ môn và Head không có; Lộ trình mới + Giữ lớp + không tích "Tạo việc" thì không ai có tin.
- [ ] **Quay lại, Lộ trình mới** (`server/src/worklist/tuyenLe.ts`): gọi `baoGvLop` cho `hv_moi`, `quay_lai`, `lo_trinh_moi` (nay chỉ `hv_moi`, dòng 69). Thêm tham số `loai` để có tiêu đề đúng: "HV mới", "Quay lại học", "Lộ trình mới" + " · {tên} · {lớp}". Khoá chống trùng theo loại; HV mới giữ khoá cũ `hv-moi:…`.
- [ ] **Giữ lớp:** `NHOM_KHONG_VIEC.lo_trinh_moi` đổi `bo` → `biet`, sửa chú thích dòng 34–37. GVCN và BPXL có chuông khi không tạo việc, đúng như chữ trong `PanelLoTrinhMoi.tsx:196`.
- [ ] **Chuyển lớp** (`server/src/classes/luatLoTrinh.ts:200–235`): nay chỉ GV có `is_core = 1` của lớp đến nhận "chuyển vào lớp". Kiểm `is_core` đang nghĩa là gì; GV còn lại đang dạy lớp đến và Head chi nhánh lớp đến nhận cùng tin, nhóm `biet` (không đẩy điện thoại). Người đang nhận nhóm `viec` giữ nguyên. Khoá vẫn `transfer:{ghi danh}` để gom một lượt nhiều HV (`tinLuotChuyen.ts`) và để Hoàn tác gỡ được (`students.ts:613`). `coViec` (`tinLuotChuyen.ts:73`) đang coi mọi `transfer:` là việc nên sẽ đẩy điện thoại cả nhóm `biet`: phải tách.
- [ ] Một người giữ hai vai: một tin. Người bấm không nhận tin của chính mình. Hoàn tác thì gỡ tin.
- [ ] **Thêm HV vào lớp có lộ trình "Khác"** (`server/src/classes/intake.ts:272` đang lọc bỏ): chọn được "Khác" ở lưới Thêm HV, kèm ô tên lộ trình như `PanelLoTrinhMoi`; thiếu tên thì báo ở ô, không chặn các dòng khác. Dán từ Excel chữ "Khác" cũng nhận.
- [ ] Chọn "Khác" thì ẩn ô Số lượng MT ở mọi chỗ có ô này (`PanelLoTrinhMoi.tsx`, Học tiếp, Sửa thông tin): số gõ vào đó hiện bị bỏ qua (`soMtCan` trả 0). Giá trị đã lưu giữ nguyên trong dữ liệu.
- [ ] Phép kiểm `Dot9-7`: mỗi đường (quay lại, lộ trình mới giữ lớp có / không tích Tạo việc, chuyển lớp một HV, chuyển lớp nhiều HV) × (GVCN, GV bộ môn, Head, BPXL): đúng một tin, đúng nhóm; Hoàn tác hết tin; thêm HV lộ trình "Khác". **Commit.**

## Tốc độ + compute (K18)
- Việc 1, 2, 3: không thêm request; dữ liệu đã có trong lần tải sẵn.
- Việc 7: danh sách GV + Head lấy bằng câu sẵn có của `baoGvLop`, một lần chèn cho cả lô; không vòng lặp câu SQL theo người.
- Việc 4: không thêm câu SQL. Việc 5: chỉ thêm một lần ghi tuần khi ô đang huỷ.
- Ghi số đo `/my-work` trước và sau (phải bằng nhau).

## Câu hỏi logic (K19)
| Câu | Mong đợi | Kiểm |
|---|---|---|
| TVV mở việc Trao đổi với PH của SOS | Nhận xét GV ngay dưới Mô tả việc chính, rồi Case gập, rồi Mô tả việc con | kiem-khuon-panel |
| MT không có nhận xét nào | không có khối Nhận xét GV, không ô rỗng | Dot9-2 |
| Việc Kết quả Final của lớp thường | thứ tự như cũ | Dot9-2 |
| Người chưa từng giao việc mở Đang theo dõi | thấy "Tất cả · Đã giao 0" | Dot9-1 |
| Head chuyển HV vào lớp tuần cuối | có dòng nhắc, vẫn chuyển được | Dot9-3 |
| Phân tích đếm "Chọn bước tiếp" | tính cho TVV; HV không có TVV thì Head | Dot9-4 |
| GV nhập điểm phần đã huỷ, không đụng "Thi tuần" | lượt về tuần gần nhất đã qua, hạn chấm theo tuần đó | Dot9-5 |
| HV cũ sang lộ trình mới, giữ lớp, không tạo việc | GVCN, BPXL, GV bộ môn, Head mỗi người một tin | Dot9-7 |
| Chuyển 5 HV một lượt | mỗi GV lớp đến một tin gộp; GV bộ môn không bị đẩy điện thoại | Dot9-7 |
| Người chỉ có một chi nhánh mở Công việc | không thấy ô chi nhánh | Dot9-1 |

## Bấm thử cuối đợt (K13)
Một lượt, tối đa 30 phút, trước check, trên bản chép. Vai: TVV, Head, GV.
1. TVV mở việc con SOS một HV, mở Case, thu lại, ghi Kết quả.
2. TVV mở việc con SOS nhiều HV, xem từng HV.
3. GVCN mở "GVCN meeting với HV" của cùng SOS: khối Case như cũ.
4. Head ở Công việc: đổi 5 nhóm, lọc, tìm, Đang theo dõi, Đã giao, Chờ duyệt, Lưu trữ, ở 1280 và 1440, có và không mở việc.
5. GV ở Công việc cột hẹp: năm nhóm một hàng, không cụt chữ.
6. Head chuyển HV vào lớp tuần cuối.
7. GV nhập điểm phần đã huỷ: để mặc định, đổi tuần, Hoàn tác.
8. Phân tích: số "Cập nhật kết quả thi thật" theo vai.
9. Head hai chi nhánh và GV hai chi nhánh đổi ô chi nhánh ở Công việc, cột rộng và hẹp.
10. Admin cho HV cũ sang lộ trình mới (giữ lớp), rồi mở Nhắc việc của GV bộ môn và Head.

## Xong khi
- [ ] critique, audit, unslop polish, `/ponytail-review`; `/code-review high` cho Việc 4, 5, 7.
- [ ] Gộp origin/main, `npm run check` đầy đủ: EXIT 0 và qua mọi bước kiem-*.
- [ ] Mở PR, gửi ảnh cặp mockup | web ở 1440 và 1280 cho PTA. Không commit ảnh, không merge, không deploy.

## Không làm
- Không thêm Nhận xét GV vào "GVCN meeting với HV" (chủ SP chỉ nói Phối hợp SOS của TVV).
- Không sửa dữ liệu PA cũ, không sửa lượt MT đã nhảy sai tuần (Head / Admin tự chọn lại tuần trên web).
