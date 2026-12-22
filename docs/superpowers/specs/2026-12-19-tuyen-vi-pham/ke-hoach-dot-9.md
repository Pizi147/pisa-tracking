# Kế hoạch Đợt 9 · Đầu trang Công việc, thứ tự việc con SOS, ba sửa nhỏ

> **Cho session code:** làm theo skill `executing-plans`, đánh dấu ô `- [ ]`. **Chỉ bắt đầu khi Đợt 8 đã merge** (cùng tệp `HoTroHocVienTab.tsx`, `BangNhom.tsx`, `TabTheoDoi.tsx`). Nền là `origin/main` sau Đợt 8.

**Mục tiêu:** đưa vào web những điều chủ SP chốt 22/12 (trả lời 9 câu). Một nhánh, một check, một PR.

**Model:** Opus 5.5 · high. Phương án B: Sonnet 5.5 · high. Skill: `karpathy-guidelines`, `ponytail` (lite), `impeccable` polish / critique / audit, `unslop` polish.

**Nguồn:**
- `plan.md`: N322 (đầu trang), N323 (việc con SOS), N6 (việc TVV), N130 + N239 (dời tuần khi nhập điểm), dòng "9 câu gửi 22/12 chiều".
- Mockup: `thiet-ke/v49/dau-trang-cong-viec.html` (ĐÃ DUYỆT), `thiet-ke/v50/dot-9.html?k=9` và `?k=10` (việc con SOS), `?k=6` (nhập điểm phần đã huỷ, **CHỜ DUYỆT**).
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
- [ ] Giữ N181 (gạch chân), N274 (Trạng thái + Lưu trữ luôn có), N278 Q6 (ô tìm không co thành kính lúp). **Commit.**

Tệp: `HoTroHocVienTab.tsx` (~853, ~1105, ~1150–1175), `BangNhom.tsx`, `TabTheoDoi.tsx` (~73–103), `index.css` (~2476–2540).

## Việc 2 · Thứ tự trong việc con SOS (N323)
Lời chủ SP: "Phần case vẫn mặc định là collapse, nhận xét bài mock ở ngay dưới đó xong mới đến mô tả việc con".
- [ ] Phép kiểm trước (`scripts/kiem-khuon-panel.mjs`, đọc `data-o`): việc Trao đổi với PH của SOS có thứ tự `moTaChinh → casePa → nhanXet → moTa → ketQua`; Case `aria-expanded="false"`.
- [ ] **Một HV:** thêm ô `nhanXet` vào `THU_TU_KHUON` (`KhuonThan.tsx`), đứng giữa `casePa` và `moTa`. `PanelBaoPhTvv.tsx` đưa `v.bangDiem` vào ô này **chỉ khi nguồn là SOS** (`nhanXetSosLuot`, `phoiHop.ts:486`). Khối là mục "Nhận xét GV" (đầu mục như Mô tả), mỗi kỹ năng một dòng, giữ nút Dịch, đủ chữ. Không nhận xét thì không có khối.
- [ ] Kết quả Progress / Final (cũng dùng `bangDiem`) giữ nguyên dưới Mô tả.
- [ ] **Nhiều HV** (`KhoiEmBaoPh.tsx`): tách ô Mô tả của từng HV thành ba khối: Mô tả (điểm, thiếu, kỳ vọng) → Case & phương án gập → Nhận xét GV → Kết quả. Dữ liệu lấy từ các dòng "Case", "Nhận xét GV" đã có trong `em.moTa.dong` (`phoiHop.ts:1264`), không gọi thêm. Thanh gập ghi số kỹ năng và tóm tắt trạng thái cùng chữ với `KhoiCasePa`; bấm mở ra các dòng đang có.
- [ ] Lô lớp thường, vi phạm, chuyển lớp: không đổi. **Commit.**

## Việc 3 · Dòng "Lớp ở tuần cuối" khi chuyển lớp
- [ ] `ChuyenLopPanel.tsx` (~392 một HV, ~447 nhiều HV): lớp chọn đang ở tuần cuối (10/10 hoặc tuần cuối của khoá) thì phần "tuần học n" dưới ô Lớp đổi thành "Lớp ở tuần cuối", màu vàng nhắc. Không chặn, không hỏi lại.
- [ ] Phép kiểm: lớp tuần cuối có dòng, lớp giữa khoá không có, vẫn chuyển được. **Commit.**

## Việc 4 · Phân tích tính việc sau thi cho TVV (N6)
- [ ] `server/src/phanTich/vaiNghiaVu.ts`: `thi_that: ['TVV']`, `buoc_tiep: ['TVV']`. Head làm thay khi HV không có TVV vẫn ra vai Head nhờ đường lùi có sẵn; thêm phép kiểm cho ca này.
- [ ] Kiểm "người" ghi trên dòng sổ của hai việc này là TVV của HV, không phải GVCN. Nếu sổ đang ghi GVCN thì sửa ở chỗ sinh dòng. Đo trên bản chép: số việc theo vai trước và sau, ghi vào mô tả PR.
- [ ] Sửa phép kiểm cũ `prBangVanHanh.tests.ts:194` theo N6 và thẻ "?" của GVCN `shared/huongDan/gv.ts:348` cho khớp: việc của TVV, GVCN ghi được khi có kết quả trước. **Commit.**

## Việc 5 · Nhập điểm cho phần thi đã huỷ: ô "Thi tuần" — CHỜ CHỦ SP DUYỆT HÌNH, chưa duyệt thì bỏ khỏi đợt
Lỗi GV báo 18/12: Writing huỷ vì vắng 2 lần, HV thi W2 DEC, nhập điểm xong lượt vẫn ở W1 DEC nên hạn chấm sai.
- [ ] `HopNhapDiemHop.tsx` (~270–290): ô đang huỷ thì hiện "Thi tuần" giữa khung xám và hàng điểm, dùng `ONgay kieu="tuan"` có sẵn. Chọn sẵn tuần gần nhất đã qua mà HV chưa có MT khác. Chỉ chọn được tuần này trở về trước.
- [ ] `saveScore` (`attempts.ts` ~2489–2510) nhận thêm `tuanThi` tuỳ chọn, chỉ có tác dụng khi ô đang huỷ: bỏ huỷ rồi đặt tuần trong cùng giao dịch, `khongChanThuTu` như N239, `tuDong.tuan` báo tuần mới. Kiểm giá trị gửi lên: đúng tuần có thật, không ở tương lai.
- [ ] Tuần đó đã có MT khác (N130): điểm vẫn lưu, giữ tuần cũ, thông báo nói rõ "giữ ở {tuần cũ}, {tuần chọn} đã có MT khác". Không chặn.
- [ ] Không gửi `tuanThi` (Excel, API cũ) thì như hiện nay. Hoàn tác trả cả tuần lẫn trạng thái huỷ.
- [ ] Phép kiểm `Dot9-5`: mặc định, chọn tuần khác, tuần trùng MT, tuần tương lai bị từ chối, Hoàn tác, hạn chấm tính theo tuần mới. **Commit.**

## Tốc độ + compute (K18)
- Việc 1, 2, 3: không thêm request; dữ liệu đã có trong lần tải sẵn.
- Việc 4: không thêm câu SQL. Việc 5: chỉ thêm một lần ghi tuần khi ô đang huỷ.
- Ghi số đo `/my-work` trước và sau (phải bằng nhau).

## Câu hỏi logic (K19)
| Câu | Mong đợi | Kiểm |
|---|---|---|
| TVV mở việc Trao đổi với PH của SOS | Case gập, Nhận xét GV ngay dưới, rồi Mô tả việc con | kiem-khuon-panel |
| MT không có nhận xét nào | không có khối Nhận xét GV, không ô rỗng | Dot9-2 |
| Việc Kết quả Final của lớp thường | thứ tự như cũ | Dot9-2 |
| Người chưa từng giao việc mở Đang theo dõi | thấy "Tất cả · Đã giao 0" | Dot9-1 |
| Head chuyển HV vào lớp tuần cuối | có dòng nhắc, vẫn chuyển được | Dot9-3 |
| Phân tích đếm "Chọn bước tiếp" | tính cho TVV; HV không có TVV thì Head | Dot9-4 |
| GV nhập điểm phần đã huỷ, không đụng "Thi tuần" | lượt về tuần gần nhất đã qua, hạn chấm theo tuần đó | Dot9-5 |

## Bấm thử cuối đợt (K13)
Một lượt, tối đa 30 phút, trước check, trên bản chép. Vai: TVV, Head, GV.
1. TVV mở việc con SOS một HV, mở Case, thu lại, ghi Kết quả.
2. TVV mở việc con SOS nhiều HV, xem từng HV.
3. GVCN mở "GVCN meeting với HV" của cùng SOS: khối Case như cũ.
4. Head ở Công việc: đổi 5 nhóm, lọc, tìm, Đang theo dõi, Đã giao, Chờ duyệt, Lưu trữ, ở 1280 và 1440, có và không mở việc.
5. GV ở Công việc cột hẹp: năm nhóm một hàng, không cụt chữ.
6. Head chuyển HV vào lớp tuần cuối.
7. GV nhập điểm phần đã huỷ (nếu Việc 5 được duyệt): để mặc định, đổi tuần, Hoàn tác.
8. Phân tích: số "Cập nhật kết quả thi thật" theo vai.

## Xong khi
- [ ] critique, audit, unslop polish, `/ponytail-review`; `/code-review high` cho Việc 4 và Việc 5.
- [ ] Gộp origin/main, `npm run check` đầy đủ: EXIT 0 và qua mọi bước kiem-*.
- [ ] Mở PR, gửi ảnh cặp mockup | web ở 1440 và 1280 cho PTA. Không commit ảnh, không merge, không deploy.

## Không làm
- Không thêm Nhận xét GV vào "GVCN meeting với HV" (chủ SP chỉ nói Phối hợp SOS của TVV).
- Không sửa dữ liệu PA cũ, không sửa lượt MT đã nhảy sai tuần (Head / Admin tự chọn lại tuần trên web).
