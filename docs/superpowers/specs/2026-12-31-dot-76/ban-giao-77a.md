# Bàn giao Đợt 77a · trang Công việc (mục 14, 15, 16; N585 ý 1, 2, 4)

Nhánh `claude/dot-77a-cong-viec`, nền `063f80394`, mỗi mục một commit, thêm một commit chỉnh hàng lọc và cột HV sau khi so ảnh. Không migrate, chưa push, chưa mở PR.
## Thao tác trước → sau
| Chỗ | Trước | Sau |
|---|---|---|
| Dòng nhiều HV khác mức SOS | Không ghi mức, hoặc chỉ một mức | "3 HV › S3 1 S1 2", mức nặng đứng trước. Cùng mức thì một nhãn như cũ. Dòng không cao thêm |
| Dòng Phối hợp SOS | Không có nhãn mức | Có nhãn S1 / S2 / S3 |
| Ô Hạn dòng SOS ở "Tất cả", nằm ở Quá hạn vì việc con trễ | Hạn việc chính, chưa tới, không đỏ | Hạn việc con trễ sớm nhất, đỏ |
| Lead TVV, Lead BPXL chọn người | Nút "Chọn TVV" / "Chọn BPXL" | Cột phải "TVV của nhóm" / "CVXL của nhóm". Bấm một người là xem người đó; bấm lại hoặc ✕ cạnh tên thì về phạm vi trước |
| Lead, màn dưới 1024 | Nút chọn người | Công tắc "Việc · TVV của nhóm" |
| Lead, màn 1024 đến 1359 | Ba nút Trạng thái | Ô xổ "Chưa xong"; "Của tôi · Của TVV · Tất cả" vẫn lộ khi đủ chỗ (từ 1280) |
| Bảng việc cạnh cột nhóm | | Cột Phụ trách và Hạn hẹp hơn cho cột Việc; nhãn Khẩn xuống dưới ngày |
| Chữ "BPXL" ở trang Công việc | "Của BPXL", "Chọn BPXL" | "Của CVXL", "CVXL của nhóm" |
| Lớp của tôi | Nền trang, kỹ năng là chữ | Nền như bảng việc, mỗi kỹ năng một ô |
| Head, GĐCN, Quản trị | Hộp Chọn người | Giữ nguyên |

## Sửa sau rà của PTA (đã gộp `claude/dot-76-gop` tới `baca01df1`, mỗi ý một commit)
1. Dòng SOS ở "Quá hạn" xếp theo đúng hạn đang ghi ở ô Hạn, một nguồn `hanHien` cho ô Hạn, thứ tự dòng và dòng gộp. "Của tôi" không đổi.
2. `/my-work/nguoi-chon` chỉ gọi khi cột nhóm đang hiện. Chờ duyệt, Đang theo dõi, đang mở một việc, màn dưới 1024 đang xem Việc: không gọi, không gọi lại. Cột hiện lại mới làm mới, và chỉ khi có thay đổi.
3. Việc Trao đổi với PH sau Meeting CX / GĐCN mang nhãn mức (`yThuc/baoPhTvv.ts`). Cùng câu đọc, mở điều kiện của cột mức; việc kết quả Test vẫn không có mức.
4. Nhãn dưới tên trong hộp Chọn người: "BPXL" thành "CVXL" (N581 câu 2 "thay bên BPXL thành chọn CVXL"; N77 gọi người là CVXL; tên nhóm trong hộp đã là CVXL).
## Tệp đã sửa
- Máy chủ: `worklist/mywork.ts` (gắn `sos` từ câu đang có). Dùng chung: `shared/domain/{gopViec,tongQuan}.ts`, `shared/huongDan/bpxl.ts`, `shared/i18n/en*`.
- Web: `congViec/{CotNhom (mới),ChonNguoiXem,DanhSachViec,HoTroHocVienTab,LopCuaToi,TabTheoDoi}.tsx`, `worklist/WorkList.tsx`, `lib/format.ts`, `index.css`.
- Ngoài danh sách được giao, buộc phải sửa: `index.css`, `shared/domain/*`, `lib/format.ts`, `shared/huongDan/bpxl.ts`, `scripts/man-gv.json`.
- Phép kiểm: `prDot77a` (mới, 12 ca); `prN274` đổi theo cột mới; `tocDoDuong` chỉ đổi chú thích; `prCvM1`, `prGop`, `prOv13c`, `suaLoiNong`, `tocDo.run` theo mục Kiểm.
## Khác mẫu, có lý do
- Số 0 ghi "–" (N589) thay "—"; số người là viên tròn (N590) thay chữ "6 người".
- Cột nhóm xếp theo quá hạn, rồi số việc, rồi tên. Mẫu có thêm bậc "hạn cũ hơn" nhưng máy chủ không trả hạn đó.
- Nhãn "RP 1.1" cạnh số HV trong mẫu không làm: chủ SP chỉ duyệt nhãn S1 S2 S3.
- Đầu panel của dòng gộp khác mức SOS (`CaseLo.tsx`) không còn ghi một mức chung cho cả nhóm.
## Câu logic (K19)
| Mã câu | Trả lời | Phép kiểm |
|---|---|---|
| N585 ý 1 | Mức lấy theo từng HV trong dòng; HV không có SOS không tính | D77a-14a đến 14d, 19 |
| N583, ô Hạn | Chỉ khi nhìn nhiều người; "Của tôi" giữ hạn việc chính | D77a-17, thứ tự dòng D77a-18 |
| N585 ý 2 | Số ở cột = số khi mở người đó = bảng Người quá hạn, trừ người kiêm vai quản lý (N141, N561) | D77a-15a đến 15d |
| N585 ý 4 | GVCN chữ thường, mỗi kỹ năng một ô, lớp từng dạy ô mờ | D77a-16 |
| Quyền | Không đổi: cột nhóm dùng đúng đường của hộp Chọn người | prV34Nguoi, prN274 |
## Tốc độ
Đo trên bản chép, ngày 31/12, bản nền và bản mới cùng dữ liệu, 82 tài khoản.

| Đường | Câu trước → sau | Thời gian trung bình |
|---|---|---|
| `/my-work` (82 tài khoản) | trung bình 52,1, lớn nhất 150 → giữ nguyên từng tài khoản | 141 → 140 ms |
| `/my-work?nguoi=tat-ca` (13 tài khoản) | trung bình 104,1, lớn nhất 125 → giữ nguyên | 990 → 981 ms |
| Lead mở trang Công việc | thêm một lần gọi `/my-work/nguoi-chon`, khoảng 98 đến 126 câu tuỳ người, chỉ khi cột đang hiện; trước chỉ gọi khi mở hộp | |

Số quá hạn ở menu, Tổng quan, "Tất cả", "Của GV", lọc Quá hạn: không tài khoản nào đổi.
## Kiểm
- Ca mới đỏ trước khi sửa, đúng lý do; riêng 15c là ca giữ số nên xanh ngay.
- Sau rà: `typecheck` đạt, `tocDo.run` đạt, `kiem-css`, `chu-em`, `hook`, `ten-hv`, `hop-neo`, `khuon-panel` đạt. Khoảng 180 tệp phép kiểm chạy chia lượt, chỗ đỏ so từng ca với nền `baca01df1`: không ca nào đỏ riêng ở nhánh này. Các ca đỏ còn lại có y hệt ở nền khi chạy cùng cách (chạy lẻ ngoài nhóm 1). Chưa chạy `npm run check` đầy đủ (PTA xếp lượt).
- Bốn ca đỏ do mục 14 mà lần giao đầu tôi bỏ sót, nay đổi theo N585: `prCvM1` CVM1-3, `prGop` GOP-1c, `prOv13c` OV13c-1 (dòng gộp khác mức mang số HV từng mức, không còn mức cao nhất); `suaLoiNong` A8 (hàm chuyển sang `shared`).
- `tocDo.run` TD4-a chụp lại 9 góc, đã so JSON từng trường: phần 77a chỉ là nhãn mức; phần còn lại có sẵn từ 76b (N581 câu 6: 4 việc Trao đổi với PH từ Head sang Lead TVV), 77b cũng từng ghi ca này đỏ.
- Máy kiểm giao diện: ba chỗ "phải sửa" ở `DanhSachViec.tsx` là dòng bấm được có từ trước.
- Ảnh cặp mẫu | web, 1440 và 1280 nền tối, năm vai: thư mục ghi chú chung, `77a/`.
## Để bấm thử cuối
- Lead TVV: bấm một người, bấm lại; bấm một người rồi ✕; đang ở "Tất cả" mà bấm người rồi ✕ thì về "Tất cả".
- Lead BPXL: đổi chi nhánh thì cột nhóm đổi theo; mở một việc rồi đóng, cột nhóm hiện lại.
- Lead làm xong một việc trễ của người trong nhóm: số ở cột giảm.
- Head ở "Tất cả": dòng SOS ở Quá hạn, ô Hạn đỏ, đúng bằng hạn của việc con trễ sớm nhất.
- GV cuộn trang dài: cột Lớp của tôi vẫn dính.
## Còn lại, chờ PTA
- Việc Trao đổi với PH sau Meeting đã GIAO TAY cho người khác chưa có nhãn mức: dòng đó dựng ở `worklist/giaoViec.ts` (câu đọc khoảng dòng 2895 chỉ lấy mức cho Trao đổi gia đình), tệp ngoài phạm vi. Sửa một điều kiện như `baoPhTvv.ts`.
