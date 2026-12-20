# PR-F · GVCN Lưu và xử lý (N280 ④, N289, N295 ① ②): khớp / khác

Nhánh `claude/pr-f-luu-va-xu-ly-bdb06c`, gộp vào PR chung đợt 1 với PR-C và PR-88 (N299). Mockup đã duyệt: `thiet-ke/v44/` F1–F5. Kế hoạch: `ke-hoach-pr-f.md`. Không migrate, không thêm đường API.

**Chưa làm, để lượt chung:** bấm thử theo vai, `npm run check` đầy đủ.

## 1. Truy vết khung → thành phần

| Khung | Phần | Tệp | Kết quả | Ảnh |
|---|---|---|---|---|
| F1 | Chân: Đóng · Lưu và xử lý · Lưu vi phạm (GVCN của HV, 1 HV, loại Vi phạm) | `RecordViolationPanel.tsx` | KHỚP | `1-form-ghi` |
| F1 | Ô Nhóm và Môn cùng kiểu, cao 32, bo 8; thẻ HV bo 8 | như trên, `index.css` | KHỚP (đo trên màn 32 / 8) | `1-form-ghi` |
| F2 F3 F4 | Chân form như trước | như trên | GIỮ | – |
| F5 | Lưu xong đổi sang "Xử lý · {HV}", chip "Vừa ghi" | `panelYThuc.tsx`, `thaoTacDongHocVien.tsx`, `NutTask.tsx`, `XacNhanXuLyPanel.tsx` | KHỚP | `2-form-xu-ly` |
| F5 | Chờ quyết, dưới là "Đã ghi nhận, nhắc nhở · n", tích sẵn hết, bỏ tích được | `XacNhanXuLyPanel.tsx` | KHỚP | `2b-form-xu-ly-cuon` |
| F5 | Ô Ngày, ô Người thực hiện | như trên | BỎ | `2b-form-xu-ly-cuon` |
| F5 | "Ghi chú xử lý" → "Mô tả cho TVV" | như trên, `viPhamB.ts` | KHỚP | `2b-form-xu-ly-cuon` |
| N295 ① | Nút Xử lý ở dòng "Đã ghi nhận" | `StudentYThucSection.tsx`, `ClassYThucCard.tsx` | KHỚP luật, khung không vẽ | `3-ho-so-hv`, `4-ho-so-lop` |
| – | HV chỉ còn vi phạm đã ghi nhận | `XacNhanXuLyPanel.tsx` | khung không vẽ, xem mục 2 | `5-xu-ly-da-ghi-nhan` |

## 2. Quyết định chốt khi code (PTA xem lại)

| Chỗ | Làm thế nào | Vì sao |
|---|---|---|
| Nút Xử lý | chỉ ở vi phạm đã ghi nhận; không ở nhắc nhở, không ở vi phạm ngoài lộ trình đang học | mỗi lần cần ≥ 1 vi phạm thật; máy chủ không nhận vi phạm ngoài lộ trình |
| HV chỉ còn vi phạm đã ghi nhận | form ghi "Đã ghi nhận, nhắc nhở · n" thay cho "Không còn vi phạm chờ xử lý"; Tuyến vẽ trước các bước sẽ sinh | trước khi sửa: báo trống và thiếu Tuyến |
| Tuyến vẽ trước đó | chưa có bước Meeting của bậc có Meeting; lưu xong Tuyến là của máy chủ | giới hạn đã biết |
| Chip "Vừa ghi" | chỉ khi mở từ "Lưu và xử lý" | mở từ nút Xử lý thì không phải vừa ghi |
| Hoàn tác lần ghi khi form Xử lý đang mở | vi phạm rời form; hết vi phạm thì form đóng | |
| Tệp hỏng sau "Lưu và xử lý" | vẫn sang Xử lý; thông báo có Thử lại trong 60 giây | giữ form ghi dễ ghi trùng |
| Nhắc nhở đã vào lần xử lý | chỉ hiện ở dòng của lần | một nơi |
| "Chỉ ghi nhận · n" | chỉ đếm chờ quyết | phần kia đã ghi nhận rồi |
| Khối Gộp (HV có lần đang đi) | không thêm nhắc nhở | ngoài đề bài |
| HV vừa có chờ quyết vừa có đã ghi nhận, ở hồ sơ lớp | hai nút Xử lý ở hai khối, cùng mở một form | mỗi khối giữ thao tác của mình |

## 3. Thao tác TRƯỚC → SAU

| Thao tác | Trước | Sau | Phép kiểm |
|---|---|---|---|
| GVCN ghi vi phạm rồi xử lý | lưu, tìm lại HV, mở Xử lý | một nút "Lưu và xử lý" | PRF-1, 3 |
| Vi phạm đã ghi nhận | chỉ Khôi phục | Khôi phục (trong panel) + Xử lý (tại dòng) | PRF-8 |
| Nhắc nhở vào lần xử lý | máy chủ chặn | đi kèm được; không đổi bậc, không tính 3 / 2 tuần | PRF-4, 5 |
| Ngày, người xử lý | tự chọn | ngày lưu, người lưu; máy chủ vẫn nhận ngày của trang cũ còn mở | PRF-2 |
| Bước Xử lý trên Tuyến | luôn ghi bậc kế | ghi bậc đang chọn, cả khi Head / QT áp thẳng | PRF-8 |
| Link cũ của việc đã xong (`yt-xong:`) | chỉ người làm mở được | ai xem được HV thì mở được, có dòng "Hoàn thành" đúng ngày và người | PRF-7 |
| Sửa lần xử lý chỉ còn nhắc nhở | – | chặn; xoá hết vi phạm thật thì lần tự huỷ | PRF-5 |
| Lưu vi phạm, Chèn, Tệp, ba lối bậc, Không xử lý, Chỉ ghi nhận, Khôi phục, Hoàn tác | có | giữ | – |

## 4. Bảng K19

| Mã câu | Trả lời | Kiểm |
|---|---|---|
| A1, A2, A3, A5, B1, B4–B6, C, G, I | – Không sinh loại việc, tuyến, lô hay migrate mới | – |
| A4 [M] | Gửi lại cùng khoá không tạo vi phạm hay lần thứ hai | PRF-2, 3 |
| B2, B3 [M] | Không đụng panel việc con, quyền xem tuyến | check chung |
| D1 [M] | Link việc Vi phạm đã xong mở được, qua đúng cổng quyền xem HV | PRF-7 |
| D2, D3, D5 [B] | Khung panel giữ nguyên | lượt bấm chung |
| D6 [M] | Không đụng lần đã xong (PR-E) | – |
| E1, E5 [B][M] | Hoàn tác lần ghi và lần xử lý đều trả vi phạm, nhắc nhở, bậc về chỗ cũ | PRF-4, 6; đã thử trên màn |
| E2, E3 | – Không đổi | – |
| E4 [M] | Người làm = người lưu | PRF-2 |
| F1 [Đ] | Mỗi lần cần ≥ 1 vi phạm thật: luật chủ SP chốt 20/12 | PRF-5 |
| F2 [B] | Bỏ tích hết thì báo "Tích ít nhất 1 vi phạm để lưu" ngay dưới danh sách | lượt bấm chung |
| F3 [M] | Nút theo cờ GVCN của máy chủ; chi nhánh khác gọi thẳng link bị 403; nhắc nhở của HV khác bị chặn | PRF-1, 5, 7 |
| F4 [Đ] | – Không đổi | – |
| H1 [M] | Nhắc nhở đã vào lần rời "đang chờ" ở cả hồ sơ HV và lớp | PRF-4, 6 |
| H2, H3 [B] | Số không đổi cách tính | lượt bấm chung |
| U2, U4, U5 [M] | Một khối Tuyến; bỏ khối rỗng khi chỉ còn vi phạm đã ghi nhận | PRF-8, ảnh 5 |
| U1, U3, U6, U8 [B] | Ma trận theo vai | lượt bấm chung |

## 5. Tốc độ + compute

- Kiểm nhắc nhở đã vào lần: đọc từ dữ liệu đã có, không thêm câu.
- `GET /violations/similar`: thêm 1 câu để biết GVCN của HV (nay 7 / 6 / 7 / 7 câu); trần ở `tocDoDuong.ts` giữ nguyên, 0 request thêm.
- `/students/:id/y-thuc`: 28–30 câu trên bản chép, trong trần. Form Xử lý dùng dữ liệu đã có, không gọi thêm.

## 6. Đã kiểm

- 26 tệp phép kiểm đọc các tệp web đã sửa: 1 376 đạt, 0 đỏ. 8 bước `kiem-*`: esbuild, hook, band, ten-hv, chu-em, trao-doi-ph, css, hop-neo đều đạt.
- 80 tệp phép kiểm chạm vi phạm, xử lý, mở việc theo link: 2 212 đạt, 0 đỏ (sau khi gom `daVaoLan`).
- Sửa phép kiểm cũ: `prN278y` (nhãn ô mô tả), `prRa20b` (chuỗi `tuyenPanel`).
- Trên màn, vai GVCN, bản chép: Lưu và xử lý; Hoàn tác lần ghi; HV hết vi phạm thì form đóng; Vượt bậc; nút Xử lý ở hồ sơ HV → lưu → Hoàn tác trả đúng bậc và đủ 5 dòng chờ. Vai khác chưa bấm.

## 7. Cho session gộp (PR-C)

| Tệp | F đã đổi | Khi gộp |
|---|---|---|
| `XacNhanXuLyPanel.tsx` | `tat={!coVpThat}`; `conThieu: lf.conThieu(loi)`; `tuyen={tuyenVe}`; `tuyenPanel = d.tuyen ?? tuyenXl ?? tuyenDot`; `nXl` trong `moTaMd`; `ghiNhac`, `chiGhi`, `ghiCho`; `VpDong` | hai bên cùng có biến `tuyenVe`: giữ bậc đang chọn của F. PR-C bỏ `moTaMd` thì bỏ luôn `nXl` |
| `xuLy.ts` | `nhacNhoChon`, `coViPhamThat`, ngày mặc định | giữ cả hai bên |
| `trangThai.ts` | thêm hàm `daVaoLan(em)`: nơi duy nhất trả lời "nhắc nhở này đã vào lần xử lý nào chưa", `board.ts` và `xuLy.ts` cùng dùng | PR nhắc nhở sinh việc cho TVV (N301) dùng lại hàm này |
| `viPhamB.ts` | 5 chữ mới, bỏ "Ghi chú xử lý" | giữ cả hai bên |

F không đụng `tuyen.ts`, `baoPhTvv.ts`, `KhungPanel.tsx`, `KhoiTuyen.tsx`, `XuLyDaXong.tsx`. Năm tình huống bấm thử: `ke-hoach-pr-f.md` mục 6.

## 8. Ngoài phạm vi

Trang Học viên (bảng Tiến độ trên lớp) có cảnh báo "two children with the same key" (`student.writing.task`) trong console. PR-F không đụng bảng này; chưa tìm nguyên nhân.
