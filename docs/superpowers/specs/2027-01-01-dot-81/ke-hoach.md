# Đợt 81 · Sửa lỗi sau lượt bấm thử chung cuối (N598), 01/01/2027

Chủ SP: "cứ tự chủ động sửa hết lỗi ở Đợt 81 đi". Nền: main sau Đợt 80. Mỗi phần một worktree, KHÔNG push, không mở PR, không `npm run check` đầy đủ. PTA rà, ghép, kiểm đầy đủ một lần, một PR.

| Phần | Nhánh | Model |
|---|---|---|
| 81a · Lưới chấm lớp thường | `claude/dot-81a-luoi-cham` | Opus bản mới nhất · high (phương án B: Sonnet · high) |
| 81b · Khung việc, Công việc, Nhắc việc, tuyến, chuông | `claude/dot-81b-cong-viec` | như trên |
| 81c · Báo cáo vận hành, trang GV, thêm HV, chuyển lớp, tên gọi | `claude/dot-81c-bao-cao` | như trên |

## 81a · Lưới chấm

Ảnh và cách làm lại: báo cáo bấm thử, ảnh ở scratchpad `bt81a`.

**Lỗi**
1. Tổng của lớp tự nhảy khi hai đề có số HV bằng nhau (`LuoiThuong.tsx` `tongPhoBien` lấy số lớn hơn). Cột đang /25, hai HV đề chung, hai HV "38" thì cả lớp thành 38. **Cách mới:** GV gõ ở "Tổng số câu" cuối bảng thì số đó là tổng của lớp và được NHỚ (theo lượt của lớp, môn), tải lại trang và người khác mở đều thấy. Chưa ai gõ thì số hay gặp nhất như cũ; bằng nhau thì giữ số có trước (bài chấm sớm hơn), không lấy số lớn hơn. HV đầu tiên của cột trống vẫn đặt tổng như nay.
2. Ô "Tổng số câu" cuối bảng: bấm vào là chọn sẵn cả số như ô điểm; gõ dở thì lưới chưa đổi, Enter hoặc rời ô mới nhận. Số sai (0, chữ, quá ba chữ số) báo tại ô, không nhận. Máy chủ cũng từ chối tổng quá 999. Có "✓ Đã lưu · Hoàn tác" tại ô (B14).
3. Ô "Vắng" ở tuần cũ khi tuần mới đã có điểm: gõ số thì mất, không báo. Rê chuột ghi "Đã có 18/20 ở W3 SEP"; gõ số thì báo ngay tại ô điểm nằm ở tuần nào, không bỏ chữ. Xoá dấu vẫn là bỏ vắng như nay.
4. Hộp Dời lịch (và mọi hộp mở từ ⋯ của lưới) ghi tên HV, lớp, tuần như hộp Nhận xét.
5. Danh sách quá 30 ngày (`PanelQuaHan30.tsx` `NhapThuong`, `tongCot={null}`): điền sẵn tổng của lớp, cùng nguồn với lưới.
6. Môn bị Huỷ điểm tay không ghi "đã huỷ (vắng)"; ghi đúng lý do.
7. Câu báo lỗi dưới ô ở cột hẹp (panel bốn môn, danh sách quá 30 ngày) không đè vạch kẻ hàng.

**Làm cùng (không đổi luật)**
8. Một dấu ✓ cho HV vừa lưu, bỏ dấu lơ lửng ở góc ô. Hộp báo lưu lỗi ở góc màn có tên HV.
9. Bấm Vắng bằng chuột, bấm Hoàn tác: con trỏ không mất, về ô điểm. Alt + ↓ rồi Esc thì con trỏ về ô điểm.
10. Lưới có ô người xem nhập được: Tab chỉ đi các ô đó, không dừng ở môn của GV khác. Lưới chỉ xem thì giữ Tab như nay.
11. Danh sách quá 30 ngày: lưu xong tự mở bài kế của mình.
12. Sửa điểm làm đổi đạt / chưa đạt: nay không có Hoàn tác. Tìm gốc; nếu lưu lại điểm cũ làm máy chủ gỡ đúng Case, việc vừa sinh thì cho Hoàn tác (K5), nếu không thì giữ "✓ Đã lưu" và báo PTA vì sao.
13. Xem lại: lớp PET, trang Test ghi GV còn 2 bài (L, S), Công việc chỉ có bài S, chấm S xong thì việc mất dù L còn trống. Có thể do L chưa tới tuần thi. Đúng luật thì ghi lại, sai thì sửa.

14. Cột Kết quả (N599): chưa chấm đủ môn thì "1/4 môn đạt", mẫu số là số môn HV phải thi (trừ môn đã huỷ), chữ mờ; chấm đủ thì màu như nay. Trang Test và panel việc như nhau, chữ rê chuột giữ nguyên.

**Tốc độ + compute:** nhớ tổng của lớp không thêm request khi mở lưới (đi kèm gói lưới); lưu một câu ghi. Migrate nếu cần chỉ thêm cột / bảng trống, thử trên bản chép `mig.sqlite`.

**Phép kiểm** `prDot81a.tests.ts`: mỗi mục một phép, đỏ trước khi sửa. Bảng K19: E5, F3, H1, I1.

## 81b · Khung việc, Công việc, Nhắc việc, tuyến, chuông

Ảnh: scratchpad `bt81b`.

1. **Nặng.** Bấm tên kỹ năng ở Tuyến SOS (hồ sơ HV, hồ sơ lớp, Nhắc việc, Tổng quan; chuột và Enter) thì khung đóng, không mở Case. Gốc: `KhungPanel.tsx` `khoPanelChung.mo` chỉ cho một khung, khung Case dựng cạnh khung việc đang ẩn (`PanelViec.tsx`) nên gọi đóng cả cụm. Đúng: mở Case tại chỗ, có nút về việc SOS như ở trang Công việc. Sửa ở gốc chung, soi mọi nơi khác dựng khung con cùng kiểu.
2. Số ở menu, nút Nhắc việc không đổi khi đổi HV giữa chừng (Hoàn tác sau khi đã sang HV khác; mạng chậm, bấm Hoàn thành rồi sang HV khác). Gốc: `StudentDetailPage.tsx` chỉ so khi còn ở đúng HV. Nên báo số từ lúc lưu / hoàn tác xong, không dựa vào hồ sơ đang mở.
3. Tin nhận lớp ghi "phải viết n phiếu bàn giao" nhưng dòng mở việc "Đổi GV". Đúng: mở việc "GVCN bàn giao" của lớp đó; dòng "Bàn giao n việc" cùng tin cũng vậy khi chỉ có một việc.
4. Công việc: số quá hạn đầu trang khác tổng các nhóm (GVCN 41 và 44; GV khác 10 và 9). Một danh sách một số: đầu trang, nhóm, menu cùng hàm đếm. Dòng của người khác vẫn hiện nhưng không đếm vào số của mình; KHÔNG thêm chữ "làm thay" (N88). Chỗ lệch ngược chưa rõ gốc: tìm.
5. Người không được xem Tuyến của việc Chuyển lớp thì màn tự vẽ tuyến giả "Giao việc › Thực hiện" (`MucViecCon.tsx` `tuyenViecDon`). Đúng: không vẽ khối Tuyến. KHÔNG nới quyền (chờ chủ SP).
6. Hồ sơ HV, thẻ "Bàn giao chuyển lớp" (`CanChuY.tsx` `onBanGiao`) đưa sang trang lớp. Đúng: mở phiếu tại chỗ (K4).
7. Hộp Nhắc việc ghi Quá hạn 8, nút ghi 7 vì hộp gộp thẻ chờ duyệt. Trong hộp, dòng "Chờ bạn duyệt" có số riêng, số ở mục chỉ đếm việc.
8. Một bước SOS một tên: dùng đúng tên bước trong Tuyến ở tiêu đề khung, dòng "Chờ {tên}", tab hồ sơ HV; bỏ đuôi thừa "· Phối hợp SOS · MT2"; số "+n" của hồ sơ và của khung cùng cách đếm (K6).
9. Tin trả việc bỏ câu "(Khôi phục / Hoàn tác trong 15 phút)".

## 81c · Báo cáo, trang GV, thêm HV, chuyển lớp, tên gọi

1. Trang GV: dải "Quá hạn · PA" có cả Xử lý vi phạm. Đúng: "Quá hạn · việc"; panel mở ra ghi cùng đơn vị. Soi lại chữ "PA, bài" ở Bảng vận hành theo đúng thứ sổ đang đếm.
2. Bảng vận hành: hai cột "Chưa xong", "Quá hạn" gồm cả việc cũ mà nằm dưới "Trong khung". Chỉ để "% quá hạn" dưới "Trong khung"; hai cột kia dưới "Tổng · gồm việc cũ". Màn và Excel cùng đổi. Không đổi cách đếm.
3. **Tìm gốc:** Bảng vận hành tính cho một GV 8 bài MT1 từ tháng 7 mà Công việc và trang GV không có; 16 bài chấm S quá hạn "chưa có người giữ". Đối chiếu N484, N81, N500 (bài quá 30 ngày ở dòng riêng trang Test). Đúng luật thì ghi lại vì sao; là lỗi thì sửa; cần đổi cách đếm thì báo PTA.
4. Dán Excel, thêm HV: Email trống không đỏ "Thiếu" khi dòng đã "Sẵn sàng" (soi luật Email có bắt buộc không trước); cột SĐT HV đủ rộng cho "0912 345 679" ở 1440.
5. Chuyển lớp: khung ghi 3 việc sẽ giao, hộp xác nhận ghi 4 (thiếu việc của Admin). Hai nơi cùng một nguồn.
6. Cột Công việc của lớp: "5 bài W" cho cả W1 và W2. Ghi đúng "W1", "W2".
7. Lớp Foundation: bảng điểm ghi G+V, P; tab Báo cáo ghi "Writing"; việc chấm ghi W, S. Một tên môn theo chương trình ở mọi nơi.
8. Nhật ký Quản trị: dòng Hoàn tác của chương trình ghi rõ hoàn tác gì; mỗi lần sửa chỉ liệt kê ô thật sự đổi.

**Chờ chủ SP:** GV bộ môn lớp đến có xem bản rút gọn của Tuyến Chuyển lớp không (nới quyền; 81b chỉ ẩn khối sai).

**Ranh giới tệp:** 81a giữ `modules/cham/*`, `ScoreEntry.tsx`; 81b giữ `KhungPanel.tsx`, `modules/congViec/*`, `StudentDetailPage.tsx`, `CanChuY.tsx`, `NhacViec.tsx`, `banGiao.ts`, `tinNghi.ts`; 81c giữ `phanTich/*`, `HoSoGiaoVienPage.tsx`, `IntakePanel.tsx`, khung Chuyển lớp, `CatalogAdmin.tsx`. Chữ Anh: mỗi phần một tệp `en/dot81x.ts`.
