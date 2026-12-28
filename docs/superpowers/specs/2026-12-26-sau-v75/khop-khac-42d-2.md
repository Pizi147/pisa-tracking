# Khớp, khác: 42d-2, Báo cáo tháng / tuần

Khung duyệt: `thiet-ke/v75` màn 8, phần Báo cáo (`y/b-3-bao-cao.js`, `.css`). Ảnh cặp khung | web ở scratchpad của phiên, không commit: `cap-gvcn-1440-toi`, `cap-gvbm-1440-toi`, `cap-head-1440-toi`, `cap-viethho-1440-toi`, `cap-gvcn-1280-toi`, `cap-head-1280-toi`.

## 1. Theo vai

| Vai | Web | Ảnh | Kết quả |
|---|---|---|---|
| GVCN | mở sẵn phần Chung, "Bạn còn n phần", tham khảo đủ | `cap-gvcn-1440-toi` | KHỚP |
| GV bộ môn | mở sẵn phần của mình; phần khác chỉ đọc | `cap-gvbm-1440-toi` | KHỚP |
| Head | Đặt nhanh, Xuất, ⋯, Không báo cáo; đổi người viết ở thẻ phần và đầu bài | `cap-head-1440-toi` | KHỚP; THÊM ô tích nhiều HV |
| Admin, TVV | Admin như Head; TVV đọc và Xuất | `web-admin`, `web-tvv` | KHỚP |
| Người viết hộ | viết ở khung Công việc, cùng ruột form, không có bậc, vi phạm, xử lý | `cap-viethho-1440-toi` | KHÁC chỗ mở: không xem được hồ sơ lớp (luật cũ) |
| Lớp thường | đợt Progress / Final, điểm dạng 18/20 | `web-thuong` | KHỚP |

## 2. Khung → thành phần

| Khung | Thành phần web | Kết quả |
|---|---|---|
| Đợt, hạn, "Bạn còn n phần" | `TabBaoCaoPh` `.bbc-dau` | KHỚP; hạn quá thì chữ đỏ |
| Thẻ từng phần, n/m, người viết | `ThePhanBc` | KHỚP; "Writing 1" theo tên phần của app (khung "Writing Task 1") |
| Tìm HV, danh sách HV | `RuotVietBc` `.bbc-ds` | KHỚP; GIỮ ngày sinh (N460), "X viết" và dấu Nháp / ✓ |
| Ý thức, Vi phạm, Xử lý, điểm từng lượt | `HangThamKhao` | KHỚP; bấm vi phạm mở Ý thức của HV |
| Case ở phần kỹ năng | `HangThamKhao` | KHỚP; Case chưa mô tả ghi "Chưa mô tả" kèm tên PA |
| Cả n tiêu chí, Như tháng trước, 5 mức | `FormEm`, `HangThang` | KHÁC: chấm vàng chỉ khi ô trống; mức đặt sẵn đã có viền đứt |
| Nhóm tiêu chí | `FormEm` | BỎ tiêu đề nhóm trên màn theo khung; tên nhóm vẫn đọc được bằng trình đọc màn hình |
| Nhận xét, trạng thái lưu, Hoàn tác | `RuotVietBc` `.bbc-luu` | KHỚP |
| Lịch sử ô | `LichSuO` | GIỮ, dưới ô chữ |
| Không báo cáo | `NutKhongBc` | KHÁC: chỉ người quyết đợt thấy; khung vẽ cả ở GV |
| Lưu, sang HV kế | `VietTaiTab` | KHỚP; hết HV của phần thì "Lưu, sang {phần}", hết cả thì "Lưu" |
| Hộp Xuất | `HopXuat` | KHỚP |
| Rời khi còn chữ chưa lưu | `useChanRoiNhap` | THÊM: đẩy lưu, chờ xong; lưu hỏng mới hỏi |
| Bảng tổng HV × phần | – | BỎ theo khung (câu ③); Theo dõi báo cáo vẫn có |

## 3. Thao tác TRƯỚC → SAU

| Trước | Sau | |
|---|---|---|
| Bấm ô HV × phần, mở khung viết | Chọn phần, chọn HV, viết tại chỗ | ĐỔI |
| "Lưu · HV tiếp ›" | "Lưu, sang HV kế" ở tab; khung Công việc giữ chữ cũ | ĐỔI |
| Hoàn tác từng lần lưu | Hoàn tác về bản lúc mở HV, bấm lần nữa thì về lại | THÊM |
| Xuất Excel lớp, Xuất PDF lớp, cột Xuất từng HV | Một nút Xuất, hộp chọn cả lớp / HV này, Excel / PDF | GỘP |
| Ghi điểm, Chỉ tiếng Anh khi xuất | Trong hộp Xuất | CHUYỂN |
| Đổi người viết cả cột ở đầu cột | Ở thẻ phần; bấm tên không đổi phần | CHUYỂN |
| Đổi người viết một HV | Ở đầu bài của HV | GIỮ |
| Đặt nhanh, Cả n tiêu chí, sửa điểm, Về điểm gốc, Ghi điểm vào báo cáo, Dịch | Như cũ | GIỮ |
| Mức đặt sẵn theo đợt trước | Như cũ, thêm nút "Như {đợt trước}" | GIỮ |
| Tích nhiều HV để Không báo cáo, chọn kỹ năng, Khôi phục, Hoàn tác | Như cũ, ô tích ở danh sách HV | GIỮ |
| Không báo cáo một HV | Thêm ở chân bài: chỉ phần này hoặc cả HV | THÊM |
| Sửa hạn, + Đợt, Sửa, Xoá, Không báo cáo đợt này, Khôi phục | Như cũ, trong ⋯ | GIỮ |
| Form chỉ đọc cho người không viết được | Như cũ; bài chưa viết không vẽ mức đặt sẵn | GIỮ |
| Màn nhỏ: thẻ HV và khung viết | Như cũ | GIỮ |

## 4. Máy đo
- `do-thang-cot.mjs` (HEP=1, tối): 0 cột lệch, 0 ô đè. Còn tên GV dài rút "…" trong thẻ phần như khung: 1920 không có, 1440 hai chỗ, 1280 bốn chỗ; rê chuột thấy đủ.
- `kiem.mjs --tu 1280 --bo 63,19`: 2 "phải sửa" đều báo nhầm. Viền focus nằm ở `index.css`; `TabBaoCaoPh.tsx:679` là hộp Đặt nhanh có sẵn, chỉ chặn sự kiện.
