# Bàn giao 65b · câu 10, 12, 13, 15 (N560)

Nhánh `claude/dot-65b-6ed327`, gốc `a2c284677`. Không mở PR, chưa chạy `npm run check`.

## TRƯỚC → SAU
| Câu | Trước | Sau |
|---|---|---|
| 10 | Dừng việc chính Chuyển lớp: HV vẫn chuyển, muốn huỷ phải sang chỗ khác | Hộp Dừng việc có ô "Huỷ luôn việc chuyển n HV", không tích sẵn. Tích thì huỷ bằng đúng đường Huỷ quyết định. HV đã chuyển thì không có ô này. Hoàn tác, Mở lại trả cả hai |
| 12 | Hộp xoá tài khoản ghi "Còn n Case / việc", thiếu loại, không nói việc sang ai | Bảng "Việc đang giữ · n": loại việc, số việc, sau khi xoá sang ai. Số bằng đúng số ở Công việc của người đó |
| 12 | Việc không còn người, Head không biết | Head chi nhánh nhận một tin "n việc chưa có người", bấm mở Công việc lọc sẵn "Chưa có người". Khôi phục tài khoản thì gỡ tin chưa đọc |
| 13 | Viết nhận xét là "Xong", không thấy ô còn trống | Khối "Đã viết, còn trống · n HV", một dòng một HV, ở chỗ viết của GV và bảng lớp của Head. Cách tính "đủ" và trạng thái việc giữ nguyên |
| 15 | Head thêm đợt, GV không có tin | Mỗi GV phải viết nhận một tin (đợt, lớp, hạn), dù mấy lớp. Một lớp: mở đúng phần mình. Nhiều lớp: mở Công việc lọc Báo cáo PH. Người thêm đợt không nhận |
| 15 | | Xoá đợt, Hoàn tác thì gỡ tin chưa đọc; xoá một trong nhiều lớp thì tin còn lớp kia. Sửa tên, hạn thì tin chưa đọc sửa theo. Khôi phục đợt thì gửi lại cho người chưa đọc |

## Tệp đã sửa
- Máy chủ: `classes/dungTuyen.ts`, `worklist/mgmttasks.ts` (10) · `platform/viecKhiXoa.ts` (mới), `platform/xoaTaiKhoan.ts` (12) · `classes/baoCaoPh.ts` (13) · `classes/dotBaoCaoPh.ts` (15) · `routes/index.ts` một dòng.
- Dùng chung: `shared/domain/` `baoCaoPh`, `chuong`, `congViec`, `nhatKy`, `tinChuong` · `shared/i18n/en/dot65b.ts`.
- Web: `MgmtTasksPage`, `XoaTaiKhoanPanel`, `DanhSachViec`, `HoTroHocVienTab`, `VietBc`, `TabBaoCaoPh`, `PanelTheoDoiBc`, `index.css`.
- Không đụng `loTrinh/`, `tuyenLe.ts`, `keHoach/`, `cases/owner.ts`. Không migrate.

## Phép kiểm
Phép kiểm mới: `prDot65b` (65b-10a, b, c · 12a, b · 13 · 15a, b). Chạy theo cụm, một tiến trình mỗi lúc:
- `prDot65b,prBaoCaoPh,prEn,xoaDuLieu` trên bản cuối: 724 đạt. `tsc` máy chủ và web sạch.
- Các tệp liên quan (225 tệp) cùng 46 tệp đọc mã web: không ca nào đỏ. Hai lượt dài bị cắt ở khoảng 5 phút nên không có dòng tổng kết và chưa chạy các bất biến cuối lượt; phần chưa tới đã chạy tiếp ở lượt sau. Các lượt chạy hết: 1501, 806, 727, 675, 558, 410 đạt. Sau các lượt này chỉ đổi chữ "mở" thành "viết từ" ở tin đợt chưa mở.
- `tocDo.run`: 99 đạt, trần `tocDoDuong.ts` giữ nguyên.
- 9 bước `kiem-*` của check đều đạt.

Phép kiểm cũ phải sửa theo luật mới: `xoaDuLieu` T8 (đọc bảng việc thay câu cảnh báo) và T11 (trần câu SQL, xem mục Tốc độ); `prGiaoViec` N69.

Phép kiểm thấy đỏ trước khi sửa: câu 12, 15. **Câu 10, 13 không có lượt đỏ:** phép kiểm viết cùng lúc với code.

Máy kiểm giao diện (`kiem.mjs --tu 1280 --bo 63,19`): 4 chỗ "phải sửa", cả bốn báo nhầm. 3 × 26a: viền bàn phím nằm ở `index.css` chung, máy chỉ đọc từng tệp. 1 × 67: `first-letter:uppercase` chỉ viết hoa chữ đầu, không viết hoa cả dòng.

Đã mở và chụp ở giao diện tối, 1440 và 1280, dữ liệu giả: hộp Dừng việc, hộp xoá tài khoản, danh sách Chưa có người, chỗ viết của GV (Công việc và tab Báo cáo), bảng lớp của Head. Lúc soi sửa thêm hai chỗ: số đầu trang và cột trái khi lọc "Chưa có người" đếm cả việc khác (165 thay vì 2); tên HV ở khối còn trống lệch dòng với chữ bên phải.

## Tốc độ + compute
- Không thêm lượt mạng ở `/my-work`, chuông, Tổng quan.
- Hộp xoá tài khoản: xem 8 → tối đa 34 câu SQL, xoá 25 → tối đa 54. Để ra đúng "sang ai", máy chủ xoá thử trong giao dịch rồi cuộn lại, nên giữ khoá ghi trong lúc tính. Đo trên bản chép dữ liệu thật, 74–75 người: 0 người lệch số việc, chậm nhất khoảng 830 ms. Chỉ Quản trị mở, hiếm khi dùng.

## Câu K19
| Câu | Trả lời | Phép kiểm |
|---|---|---|
| A2, F4 | Người bị xoá: việc sang người thay, Head làm thay, hoặc Chưa có người; Head nhận một tin | 65b-12a, b |
| A4 | Khôi phục đợt không gửi lại cho người đã đọc; mỗi người một tin | 65b-15a, b |
| C3, H1, H2 | Số ở hộp xoá = số ở Công việc; số trên tin = số dòng danh sách mở ra | 65b-12a, b, bản chép thật |
| C4 | Một HV không huỷ được khi Hoàn tác thì cả lượt không lưu, không nửa vời | 65b-10 |
| E1, E5, G3 | Hoàn tác, Mở lại trả cả việc chính lẫn việc chuyển; Khôi phục, xoá đợt gỡ tin chưa đọc | 65b-10, 12, 15 |
| F1 | Không thêm chặn nào | |
| D1 | Tin một lớp mở đúng việc của người nhận | 65b-15a |

## Để bấm thử cuối
1. Head: Dừng việc Chuyển lớp, tích "Huỷ luôn việc chuyển", Lưu, rồi Hoàn tác. HV và việc con về như cũ.
2. Quản trị: xoá tài khoản GV đang giữ việc giao tay. Head bấm tin, số trên tin = số dòng. Khôi phục, tin mất.
3. GV: viết nhận xét, bỏ trống vài tiêu chí, xem khối còn trống, bấm tên HV về đúng bài.
4. Head: thêm đợt cho hai lớp có chung GV. GV có một tin. Xoá một lớp, tin còn lớp kia.

Phiên này chưa bấm Lưu, Xoá, Hoàn tác trên màn; các bước đó mới được kiểm ở máy chủ.

## PTA quyết
1. Gỡ hết vai của một người (không xoá tài khoản) chưa báo Head. Kế hoạch chỉ nói xoá tài khoản nên để nguyên. Khuyên làm cùng cách ở đợt sau.
2. Đợt chưa tới ngày mở: tin gửi ngay lúc Head thêm, có ghi "viết từ dd/mm/yy", bấm mở tab Báo cáo của lớp vì chưa có việc. Khuyên giữ.

## Để sau
- Khối "còn trống" không kể phần chưa viết gì, vì bảng đã ghi "Chưa viết".
- Chưa có phép kiểm riêng cho người xem không mở được một phần báo cáo; máy chủ chỉ trả ô trống của phần người đó mở được.
