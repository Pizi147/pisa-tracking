# Bàn giao 39c: Phân tích SOS, Phân tích lớp

Nhánh `claude/dot-39c-phan-tich`. Đề bài: `39c-phan-tich.md`. Khung → thành phần → ảnh và thao tác trước → sau: `khop-khac-39c.md`. Định nghĩa số: `thiet-ke/HOP_DONG_SO_LIEU.md` mục 7.

## Đã làm

| Phần | Người dùng thấy gì |
|---|---|
| Phân tích › SOS | "Kỹ năng và phương án" thay "PA nào hiệu quả": từng kỹ năng, nhóm nguyên nhân nào, phương án nào, bao nhiêu HV tăng điểm và đạt kỳ vọng ở MT sau. Bấm số ra đúng HV. Mở sẵn 3 tháng gần nhất |
| Hồ sơ Lớp › Phân tích lớp | Ba ô trả lời ngay (kỹ năng yếu nhất, nguyên nhân nhiều nhất, phương án hiệu quả nhất), rồi bảng kỹ năng. Mở dòng thấy từng HV: điểm, nguyên nhân, phương án, tăng hay giảm |
| Chung | Một hàm ghép điểm trước và sau phương án (`capDiemPa`) cho cả hai màn. Nút chi nhánh có ghim nổi hơn |

Không migrate, không đổi quyền ghi. Chuyên viên Xếp lịch không còn thấy tab Phân tích lớp (N57).

Bỏ `HieuQuaPa.tsx`, `ClassIssueBoard.tsx`. Đường máy chủ cũ `/phan-tich/hieu-qua-pa`, `/classes/:id/issue-board` còn giữ: dọn sau (Việc để sau).

## Bảng câu K19

| Mã câu | Trả lời | Phép kiểm |
|---|---|---|
| C3 Số trên dòng bằng số mục mở ra | Mọi số cộng từ chính danh sách HV mở ra | KP-1, KP-7, PL-2 |
| D1 Link cũ mở đúng chỗ | `goc=hieu-qua-pa` vào khối mới; `?ky-nang=` mở sẵn dòng; link Phân tích lớp của Xếp lịch về Học viên | KP-W2, PL-W1; bấm thử |
| F1 Chặn có phải luật thật | Chỉ chặn Xếp lịch xem Case và phương án (N57) | PL-W1 |
| F3 Web khớp quyền máy chủ | Xếp lịch: máy chủ không trả phần kỹ năng, màn 9 trả 403; GV không dạy lớp 403; GVCN gọi màn 9 403 | PL-6, KP-3 |
| G4 HV đã rời, lớp đã đóng | Phương án ở lại lớp đã làm, ghi "Đã rời lớp", không vào mẫu số điểm; lớp đã kết thúc chỉ đếm Case của lộ trình học ở lớp đó | PL-3, PL-2b, CD-11 |
| H1 Một hàm tính | `capDiemPa` cho hai màn, `gopKnLop` cho mọi số của dòng lớp | CD-1 đến CD-13, PL-2 |
| H2 Bấm số mở đúng danh sách | Đúng, kể cả môn tự đặt có dấu "&" | KP-1, PL-8; bấm thử |
| H3 Xong việc thì số cập nhật | Sửa điểm, ghi kết quả phương án xong thì tab đọc lại phần của nó | bấm thử sửa điểm; ghi kết quả: để bấm thử cuối |

## Chỗ khác kế hoạch (theo khung)
1. Màn 8 có 6 cột (kế hoạch 5). Dòng mở ra chỉ gồm HV dưới kỳ vọng, có Case hoặc có phương án.
2. Mỗi dòng ghi hai nhóm nguyên nhân, hai phương án nhiều HV nhất, thêm "+n loại".
3. "Không đổi" thay "Giữ điểm"; "Chờ MT" không kèm số.
4. Cột "Đạt kỳ vọng" ở màn 9: khung ghi đúng chữ này nên thêm ngoại lệ hẹp ở phép `tenChiSo`; cỡ chữ theo khung, ngoại lệ hẹp ở `prNenTypoMau`.
5. Màn 9 lớp thường mở dòng được, ẩn hạng mục toàn 0.
6. Nút chi nhánh giữ ở đầu trang (câu 7.7).
7. Việc 6 (bảng lớp) viết mã trước phép kiểm. Bù bằng cách làm hỏng thử ba chỗ trong `kyNangLop`: hai phép đỏ đúng chỗ.

## [XM] cho PTA
1. ~~HV đã rời lớp hiện kèm điểm thi ở lớp mới~~ **PTA quyết 26/12, đã làm**: xem mục "Sau khi rà và ghép".
2. ~~Chữ ⓘ ở `NeedsEvaluation.tsx`~~ **Đã sửa 26/12**: "PA đã kết thúc, chưa ghi kết quả".
3. **Lớp không có Test (Đợt 50a):** điểm bài "Test" không dùng để đo phương án; màn 9 đếm HV có phương án nhưng ghi "Chưa có điểm sau" dù đã có điểm. Tab Phân tích lớp của lớp này do 50a-2 ẩn. **PTA chuyển sang 53c.**
4. Không có dấu nhận "MT thêm": mọi lượt MT chưa huỷ đều tính (trừ MT0).
5. Phương án thiếu cả ngày bắt đầu lẫn dự kiến thì lấy ngày tạo; Case không có phương án lấy ngày phát hiện, trống thì ngày tạo.
6. Phương án mã cũ `other` gộp vào "Khác".
7. Khung ghi "Vấn đề", web ghi "Nhóm nguyên nhân"; ở màn 9 cột này chỉ đếm HV có phương án (Hợp đồng).
8. Lớp thường: màn 8 ghi tên môn như bảng điểm (Pronunciation, Grammar + Vocabulary), màn 9 ghi tên hạng mục Case.
9. Lớp đã kết thúc: số Case không bấm được, vì đường danh sách chỉ đọc HV đang học.

## Tốc độ + compute (bộ mẫu, câu SQL / dòng đọc)

| Đường | Trước | Sau |
|---|---|---|
| `/classes/:id/phan-tich-lop`, lớp FT | 9 / 736 | 17 / 948 |
| Mở một dòng kỹ năng: `/issue-board` | 9 / 133 mỗi lần mở | 0, đã có sẵn trong tab |
| `/classes/:id/phan-tich-lop`, lớp thường | dòng đọc 90 | 14 / 111 |
| `/phan-tich/ky-nang-pa` FT (thay `/phan-tich/hieu-qua-pa`) | 9 / 150 Head, 9 / 232 Admin | 11 / 653 Head, 11 / 1091 Admin |
| Bấm một số ở khối đó | 10 / 160 | 11 đến 13 / 586 đến 833 (Head) |
| `/phan-tich/tong-hop` FT | 9 / 714 Head | 9 / 714 Head |

Khối phương án đọc nhiều dòng hơn trước vì phải đọc điểm mọi MT của HV có Case; số câu chỉ thêm 2.

Không N+1: 1 và 40 HV cùng số câu (CD-12). Trần ở `tocDoDuong.ts`. Chưa đo trên bản chép thật: máy cloud không có `mig.sqlite`.

## Phép đã chạy
- `npm run check` sau khi gộp main (`2c05aa5dc`): **CHECK ĐẠT, EXIT 0**, 10012 phép, 588 s, cả chín `kiem-*` đạt. Bước sqld trong lượt đó bị bỏ qua vì máy không có sqld; chạy riêng sau đó: 5 phép đạt.
- Lượt check đầu đỏ ở `kiem-band`, `prNenTypoMau`, `tenChiSo`; đã sửa, xem mục "Chỗ khác kế hoạch" ý 4.
- `tocDo.run`: 98 phép đạt.
- `impeccable detect` hai tệp giao diện: 0 lỗi. Phiên không có skill `thiet-ke` và `kiem.mjs` nên máy kiểm K15 **chưa chạy**; đã đi impeccable rồi unslop.
- Mở app mẫu ở 1440 và 1280, tối và sáng; Admin, GVCN, TVV; lớp FT, lớp thường, lớp chưa có điểm, lớp đã kết thúc: không cuộn ngang, 0 lỗi mạng, 0 lỗi console.
- Ảnh ở scratchpad của phiên cloud, không commit: `m8-*`, `n8-*` (màn 8), `n9-*` (màn 9), `k8-*`, `k9-*` (khung).

## Để bấm thử cuối
- **GVCN, GV môn, Head, TVV:** mở Phân tích lớp, dòng kỹ năng yếu nhất mở sẵn. Bấm điểm một HV, sửa, xem số đổi tại chỗ rồi Hoàn tác.
- **GVCN:** từ "n PA chưa có kết quả" ghi một kết quả, đóng khung, số phải giảm.
- **Head, GĐCN:** Phân tích › SOS mở 3 tháng; bấm số ở dòng kỹ năng, nhóm nguyên nhân, phương án; lọc một GV; xuất Excel.
- **Head:** từ Phân tích › Giáo viên bấm sang lớp, đúng dòng kỹ năng mở ra.
- **Xếp lịch:** không thấy tab Phân tích lớp; link cũ về Học viên.
- **Lớp đã kết thúc, lớp chưa thi, lớp thường, Pre FOU:** không màn rỗng, không số sai.

## Sau khi rà và ghép (26/12)

Nhánh `phong/dot-39c-ghep` = 39c + 39b-2 (`8cd07a53f`). Ghép không xung đột; phương án đang xin Kết thúc vẫn được đếm, phương án Kết thúc sớm hoặc bị thay cũng vậy.

**Đã sửa**
1. [XM] 1: điểm sau thi ở lớp khác chỉ trả về khi người xem mở được hồ sơ HV (`hvXemDuoc`, cùng quyền trang Hồ sơ HV), chặn ở máy chủ, cả hai màn. Không mở được thì tên là chữ thường. Số ở dòng và mẫu số không đổi (PL-9, KP-8). GV cùng chi nhánh và GV cũ trong 30 ngày vẫn mở được hồ sơ (N48, N368 ④) nên vẫn thấy điểm.
2. Bấm số HV ở màn 9: danh sách mất tên lớp, đầu khung ghi "3 mục". Nay ghi lớp (khi không lọc một lớp) và "3 học viên"; lớp mới của HV đã sang nơi ngoài quyền không hiện (KP-4, KP-8).
3. `cot=constructor` lọt qua kiểm tham số: nay 400 (KP-8).
4. HV đã rời lớp có phương án ghi "Chưa có Case": nay "–".
5. `capDiemPa` bỏ qua lượt chưa có ô điểm nào: ít dòng đọc hơn, số không đổi.

**So số độc lập** (Python từ bảng gốc, không gọi hàm app, trên bản chép thật): 11780 số, 0 khác. Bấm 1910 số, danh sách mở ra luôn đúng bằng số.

**Tốc độ trên bản chép thật (câu / dòng đọc / ms)**

| Đường | Trước | Sau |
|---|---|---|
| Khối phương án, Admin, 2 tuần | 11 / 1890 / 10 | 13 / 5590 / 50 |
| Khối phương án, Admin, 13 tuần | 11 / 2597 / 18 | 16 / 14082 / 154 |
| Khối phương án, Head, 13 tuần | 9 / 1106 / 5 | 14 / 5567 / 50 |
| `tong-hop`, Admin, 13 tuần | 15 / 14240 / 160 | 15 / 14240 / 171 |
| `phan-tich-lop`, lớp FT 20 HV | 9 / 699 / 7, thêm 7 / 91 / 1 mỗi lần mở dòng | 17 / 852 / 9, mở dòng 0 |

Tab SOS nay mở sẵn 13 tuần (trước 2 tuần), nên lần mở đầu của Admin là hai đường ở dòng 13 tuần.

**Phép đã chạy:** `pr39cPhanTich` 406 đạt; 37 tệp phép liên quan 1201 đạt; `tocDo.run` 98 đạt; `tsc` web đạt; 9 `kiem-*` đạt. `kiem-chong-cat`, `kiem-o-soan`, `kiem-t8-cong-viec`, `kiem-tran-chu`: KHÔNG KIỂM ĐƯỢC (thiếu `playwright`). `npm run check` đầy đủ CHƯA chạy sau khi ghép. `kiem.mjs` (K15): 1 "phải sửa" là báo nhầm (viền focus đặt chung ở `index.css`), 5 "nên xem".

**PTA cần biết thêm**
- Số ở dòng vẫn cho đoán tăng hay không khi dòng chỉ có một HV (giữ mẫu số theo lời PTA).
- Danh sách "Dưới kỳ vọng" dùng đường `tong-hop` có sẵn, tên vẫn là link theo luật cũ.

## PTA quyết sau khi rà (26/12)

1. **Phương án chưa bắt đầu** (`planned`, không có `started_date`): vẫn là "có phương án", không được đo (không vào mẫu số, tăng, đạt, tốt nhất), cả màn 8, màn 9, danh sách bấm ra. Cùng ô có phương án đã chạy thì lấy phương án đã chạy. Màn ghi "Chưa bắt đầu" (CD-14, KP-9, PL-10).
   - Phương án quy chế chưa xác nhận và phương án chờ duyệt vẫn ngoài phép đo như Hợp đồng (CD-7), không đếm là "có phương án".
   - Bản chép thật: 103 phương án `planned` (102 quy chế chưa xác nhận, 1 chờ duyệt), đều đã ở ngoài phép đo, 0 đang được ghi có điểm sau. Mọi số màn 9 và "hiệu quả nhất" màn 8 không đổi. Luật mới áp dụng cho phương án lên kế hoạch không qua quy chế, ví dụ tạo từ Meeting.
2. **HV lưu trữ** ở phần phương án ghi "Lưu trữ", chữ sẵn có ở bảng lớp. App không có chữ "Đã nghỉ học", và Lưu trữ gồm cả HV tạm dừng. Không thêm câu SQL. Bản chép thật: 34 trong 57 dòng "Đã rời lớp" nay ghi "Lưu trữ".
3. Phép đã chạy: `pr39cPhanTich`, `prEn`, `prDich`, `prPanelRieng`, `tenChiSo`: 475 đạt; `tsc` máy chủ và web đạt; 9 `kiem-*` đạt.
