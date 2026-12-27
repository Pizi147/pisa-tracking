# Khớp khác 42a-2: Đang theo dõi chia năm mục với khung v75 màn 5

Ảnh cặp khung | web ở `C:/Users/Admin/AppData/Local/Temp/claude/s/686234071038/scratchpad/42a2/anh/` (không commit): `cap-{gvcn,gv,tvv,head}-{1440,1280}.png`, thêm `-sang` cho nền sáng. Khung GĐCN, BPXL: `khung-gdcn-1440`, `khung-bpxl-1440`; web mở hết mục: `web-gdcn-1440-mo`, `web-bpxl-1440-mo`.
Khung và web dùng hai bộ dữ liệu mẫu khác nhau nên tên HV, số dòng không trùng.

## Khung → web
| Khung | Web | Kết quả |
|---|---|---|
| Năm mục: Bạn giao, Đang phối hợp, Chuyển lớp mở sẵn; Chỉ còn Case, Vừa xong 7 ngày gập | `DsTheoDoi`, `mucTheoDoi` | KHỚP |
| Mục rỗng không vẽ; số ở đầu trang bằng số ở cột mục, không đếm hai mục gập | `soTheoDoi` | KHỚP |
| Cột Lớp, HV, Việc, Phụ trách, Hạn | như khung | KHỚP |
| Head, GĐCN: mỗi lớp một dòng "n HV", số HV từng mức SOS, "Vi phạm n", bấm mở từng HV; lớp có hạn gần nhất mở sẵn | `DongGop`, `gopLop` | KHỚP, thêm "Việc khác n" |
| Dòng SOS: mức S, "Phối hợp SOS · MT2 · 2/4" | như khung | KHỚP |
| Dòng vi phạm: bậc cạnh tên, bước đang ở, "Vi phạm", người giữ | như khung | KHỚP |
| "Chưa có TVV" màu vàng | như khung, cả "TVV đã nghỉ" | KHỚP |
| Chỉ còn Case: mức S, "Case · MT2", ô kỹ năng, GV giữ, không hạn | như khung | KHỚP |
| Việc giao tay cho cả lớp: lớp, "Cả lớp", tên việc | như khung | KHỚP |
| Nút gập mục là mũi tên trơn | nút có viền `DaiNhom`, như mọi danh sách ở Công việc | KHÁC, giữ thành phần chung |
| Bậc RP viền vàng, WL và Đình chỉ viền đỏ, đều nét đứt | nét đứt xám = bậc nếu xử lý; nền vàng = bậc đang có | KHÁC, giữ kiểu danh sách Mọi việc |
| "Xử lý · Vi phạm" khi GVCN chưa quyết | "Ghi nhận / Xử lý · Vi phạm" | KHÁC, tên bước web đã chốt (N246) |
| "Vừa xong" ghi từng bước | một tuyến một dòng | KHÁC, giữ N493 |
| Lần xử lý đang chờ Head duyệt có dòng ở TVV | chỉ GVCN đã làm bước mới có dòng | KHÁC, như trước, [XM] 1 |
| Trao đổi với PH về kết quả Progress | "4 HV" bấm mở từng HV | khung không vẽ, GIỮ |

| Vai | Kết quả | Ảnh |
|---|---|---|
| GVCN | KHỚP bố cục; web thêm dòng Trao đổi với PH (Progress, SOS) và mục Chuyển lớp vì dữ liệu mẫu có | `cap-gvcn-1440`, `-1280`, `-sang` |
| GV bộ môn | KHỚP; thấy vi phạm của HV mình dạy | `cap-gv-1440`, `-1280`, `-sang` |
| TVV | KHỚP; web ít dòng hơn vì mẫu ít HV | `cap-tvv-1440`, `-1280`, `-sang` |
| Head | KHỚP; gộp theo lớp | `cap-head-1440`, `-1280`, `-sang` |

## Thao tác trước → sau
| Trước | Sau |
|---|---|
| Nút lọc "Đã giao" | ĐỔI thành mục "Bạn giao"; link cũ `loc=da-giao` cuộn tới mục đó |
| Chia theo hạn (Quá hạn, Tuần này…) | ĐỔI thành chia theo việc; trong mục hạn gần đứng trước, cùng hạn thì SOS cao trước |
| Gập, mở mục và nhớ qua F5 | GIỮ |
| Ô tìm, "Mọi lớp", Xoá lọc, ô chi nhánh | GIỮ; đang lọc thì mở hết mục |
| Bấm dòng mở panel tại chỗ, link chuông `theo=`, `theo-doi=` | GIỮ; mục và lớp chứa dòng đó tự mở |
| Trao đổi với PH "n HV" bấm mở từng HV | GIỮ |
| Bỏ theo dõi, Quay lại việc chính, Sửa hạn trong panel | GIỮ |
| Tuyến hết bước còn Case: "Vừa xong", sau 7 ngày mất | ĐỔI: ở "Chỉ còn Case" tới khi hết Case |
| Vi phạm: người trong ô Theo dõi không có dòng | ĐỔI: có dòng |
| PA chờ Head duyệt Kết thúc, GV bấm "Xác nhận, chạy tiếp": thẻ còn nguyên | ĐỔI: thẻ tự rút, Hoàn tác trả thẻ lại |

## Đã bấm (Head, 1440 tối)
Gập mục, F5 vẫn nhớ · gập lớp mở sẵn · `loc=da-giao` khi mục đang gập: tự mở · `theo=` tới dòng nằm trong mục gập và lớp gập: tự mở, panel đúng HV · lọc lớp: mục gập cũng mở, số đầu trang theo bộ lọc · tìm không ra: "Không có việc nào khớp bộ lọc", "Xoá lọc". Không lỗi console.
Máy kiểm `kiem.mjs --tu 1280 --bo 63,19`: 2 "phải sửa", đều là dòng bấm được bằng chuột ở `TabTheoDoi.tsx`; trong dòng có nút thật cho bàn phím, mẫu có từ trước.
