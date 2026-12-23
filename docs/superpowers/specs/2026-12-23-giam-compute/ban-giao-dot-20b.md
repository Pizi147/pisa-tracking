# Bàn giao Đợt 20 · Việc 2 (N387): lưu xong chỉ tải lại phần vừa đổi

Nhánh `claude/dot-20b-luu-xong-tai-it-212477`, nền main `9cd71f16e` (có Đợt 20a và 16c). Vào main bằng PR riêng, không chờ Việc 3; PTA mở PR và chạy check đầy đủ. Sau khi gộp: `build:server` và `tsc` web sạch, phép kiểm chưa chạy lại ở máy. Không đổi giao diện, không đổi máy chủ, không migrate.

## Đã làm

| Chỗ | Trước | Sau | Tệp |
|---|---|---|---|
| Sửa thông tin HV, chỉ đổi Ghi chú | tải lại cả trang đang đứng | chỉ hồ sơ của đúng HV đó | `web/src/lib/lamMoiSauLuu.ts` (mới), `StudentManagePanel.tsx`, `thaoTacDongHocVien.tsx` |
| Sửa SĐT, ngày sinh, email, thông tin phụ huynh | như trên | hồ sơ HV, danh sách HV, bảng lớp đang mở, việc | như trên |
| Hoàn tác Sửa thông tin | bảng lớp không tải lại, còn số cũ | cùng một đường với lúc lưu, bảng lớp có số mới | như trên |
| Kết quả PA: Giữ nguyên / Điều chỉnh kỳ thường | gọi lại hộp duyệt và số chờ duyệt | không gọi | `CapNhatTuan.tsx` |
| Sửa đè điểm không kéo theo việc (máy chủ trả `dao`) | màn sau gọi lại `/my-work` | không gọi | `ScoreEntry.tsx`, `LuoiThuong.tsx` |

Giữ tải rộng như cũ khi: đổi họ tên hoặc TVV; cùng lần lưu có lộ trình, Target, môn, điểm đầu vào; không rõ ô nào đổi; PA kết thúc, lần cuối, sửa kết quả cũ, đề xuất, đổi GV cũ, Bổ trợ miễn phí, hoặc Case còn thẻ chờ duyệt; Hoàn tác kết quả PA; điểm nhập lần đầu. Màn không mở thì bị quên bản đã nhớ, lần mở sau gọi máy chủ.

## Số lời gọi GET sau khi lưu

Bản chép dữ liệu thật ở scratchpad, vai Admin, đếm trong trình duyệt trên bản web đã build.

| Thao tác | Trước | Sau | Còn gọi |
|---|---|---|---|
| Sửa Ghi chú ở trang lớp | 4 | 0 | (hồ sơ HV không mở) |
| Sửa SĐT ở trang lớp | 4 | 2 | bảng lớp, việc của lớp |
| Hoàn tác SĐT ở trang lớp | 1, bảng lớp còn số cũ | 2 | bảng lớp, việc của lớp |
| Sửa email ở trang HV | 3 | 1 | hồ sơ HV |
| Sửa họ tên ở trang lớp | 4 | 4 | giữ nguyên, có chủ ý |
| Kết quả PA Giữ nguyên ở trang Case | 4 | 2 | Case, hồ sơ HV |
| Sửa đè điểm ở lưới lớp | 7 | 7 | xem "Chưa sửa" |
| Sau đó sang trang Test | 6 | 5 | bớt `/my-work` |
| Bỏ đợt Báo cáo PH, rồi Hoàn tác | 4 + 4 | 4 + 4 | không có đường nào lặp nên không sửa |

So với bản tải lại cả trang: chữ trên màn sau khi sửa SĐT, Ghi chú, email, họ tên, kết quả PA và đợt Báo cáo PH trùng nhau, trừ thông báo "Đã lưu · Hoàn tác" và một số "14". Số "14" này hiện thêm một chỗ sau khi lưu, giống hệt ở bản trước và bản sau. Số trên menu Công việc (14) và chuông (9) không đổi trước lưu, sau lưu và sau tải lại, ở cả hai bản. Sửa đè điểm chưa so chữ trên màn, chỉ so ở máy chủ (D20B-8).

Lợi thật: nhỏ. Tải lại sau hai loại lưu đầu ước tính 78 giây / ngày (Sửa thông tin, 28 lần) và 57 giây / ngày (kết quả PA, 35 lần) thời gian máy chủ; Đợt này bớt một phần trong đó, chưa đo phần bớt bằng giây. Riêng dấu `dao` ở điểm chỉ có 91 lần trong khoảng 16 ngày (khoảng 4.654 lần sửa điểm), nên gần như không đáng kể.

## Phép kiểm

- Mới: `prDot20b.tests.ts` (D20B-1…8), đã thấy đỏ trước khi sửa. D20B-6…8 lưu thật ở máy chủ rồi so mọi đường không gọi lại: y nguyên.
- Bản `b87d9ce0d`, trước khi gộp main: `build:server` và `tsc` web sạch; 60 tệp phép kiểm liên quan chạy theo ba nhóm: 711 + 374 + 803 đạt, không ca nào đỏ.
- CHƯA chạy `npm run check` đầy đủ: PTA chạy trên cloud.

## Chưa sửa

- **7 lời gọi lẻ sau khi lưu điểm** ở trang lớp: có thể gộp còn 3, nhưng chỉ nhanh khoảng 10 % (226 → 203 ms) và phải đổi cách gộp của hồ sơ lớp. Khuyến nghị không làm.
- `yThuc/CaseSosControls.tsx:56` và hộp chuông: thuộc phiên `dot-18c`, `dot-23b`.
- `HoTroHocVienTab.tsx`, `useDaXong.ts`, `vuaXong.ts`: thuộc phiên `dot-16c`, không đụng.
- Thêm / Chọn PA (`CasePanel.tsx`): đổi trạng thái Case và sinh việc, giữ tải lại.
- Lưu từng ô trong hồ sơ (`luuChiO`): giữ nguyên.
- Hai bó của `ho-so` ở `ClassOverviewPage.tsx`: giữ, không gộp.

## Để bấm thử cuối

1. GVCN, trang lớp: ⋯ › Sửa thông tin, đổi SĐT phụ huynh, Lưu. Mở lại đúng HV đó: số mới. Hoàn tác: số cũ về.
2. GVCN, trang lớp: sửa Ghi chú, Lưu, rồi mở hồ sơ HV: ghi chú mới.
3. Admin: điền email cho HV đang có việc "Bổ sung hồ sơ": dòng việc mất, số trên menu giảm (số trên menu có thể trễ tới một phút, như trước).
4. GVCN: cập nhật kết quả PA Giữ nguyên, rồi Hoàn tác: Case, hồ sơ HV và Công việc đều khớp.
5. Head: Case có câu hỏi chờ trả lời, GVCN Điều chỉnh PA: số chờ duyệt của Head đúng sau khi mở lại trang.
6. GV: sửa đè một điểm, sang Công việc: danh sách đúng.
