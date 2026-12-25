# Đợt 31 · Bỏ trang con Hành trình ở Hồ sơ HV (N454)

Chủ SP 25/12: "bỏ hẳn trang con hành trình ở trong HS Lớp."

PTA đã tìm: Hồ sơ Lớp trên web không có trang con này. Nó nằm ở **Hồ sơ HV**, tab thứ ba (`?tab=hanh-trinh`). Vì vậy bỏ ở Hồ sơ HV; khối "Hành trình" trong mockup Hồ sơ Lớp bản B cũng bỏ, PTA tự làm.

Loại việc: sửa nhỏ (K10), không cần mockup. Không migrate, không đổi luật, không đổi quyền.

## Từng vai còn cần gì ở tab này

| Thứ có ở tab | Ai dùng | Sau khi bỏ |
|---|---|---|
| Bảng điểm, Case, Ý thức theo thời gian | mọi vai | Đã có: "Điểm từng kỹ năng" và cột Case ở Học thuật; tab Ý thức & Phối hợp |
| Nhập điểm thi thật | QL, TVV, CX, Admin, GVCN lớp cuối | Đã có ở ⋯ đầu hồ sơ. **Kiểm:** ai bấm được ở tab này thì bấm được ở ⋯ hoặc ở "Cần chú ý"; thiếu vai nào thì báo PTA |
| Chọn bước tiếp, Bước tiếp… | QL, Head | Đã có ở "Cần chú ý" và ⋯ |
| "Kết quả đã đổi, xem lại bước tiếp?" (`kqDaDoi`) | QL, Head | **Kiểm** `CanChuY` có báo không; không có thì thêm một dòng ở `CanChuY` theo mẫu dòng có sẵn |
| Huỷ hẹn (bước tiếp hẹn tuần) | QL, Head | **Kiểm** panel Bước tiếp có Huỷ hẹn không; không có thì đặt vào panel đó |
| **Tổng kết** của lộ trình đã đóng | mọi vai | **Chuyển:** nút thường "Tổng kết" cạnh nút Case ở hàng nút đầu hồ sơ, điều kiện như nay (`cy.route \|\| (gLt && !gLt.dangHoc)`) và chỉ khi đang xem lộ trình đã đóng hoặc HV ở Lưu trữ. Lộ trình đang học thì vào ⋯ |
| **Lớp đã học** (đọc bàn giao cũ, mở hồ sơ lớp cũ, N71) | GVCN, GV, Head | **Chuyển** nguyên khối gập `LopDaHoc` xuống cuối tab Học thuật, mọi loại lộ trình; mở ra mới gọi máy chủ như nay |

## Việc

1. **Địa chỉ cũ.** `shared/domain/hoSoHocVien.ts`: bỏ `hanh-trinh` khỏi `HO_SO_TABS`, `HO_SO_TAB_LABEL`. `parseHoSoTab('hanh-trinh')` trả `hoc-thuat`. `shared/domain/duongHoSo.ts:124` bỏ giá trị này. Link cũ đã lưu, tin chuông cũ mở ra Học thuật, `?tong-ket=` và `?buoc-tiep=` vẫn mở đúng ngăn.
2. **Trang.** `web/src/modules/students/StudentDetailPage.tsx`: bỏ khối `tab === 'hanh-trinh'`, chuyển `LopDaHoc` và `moTongKet` như bảng trên. Sửa chú thích nhắc Hành trình (86, 155, 659).
3. **Xoá mã chết.** `hoSo/BangHanhTrinh.tsx`: giữ `LopDaHoc` (chuyển sang tệp `hoSo/LopDaHoc.tsx`), xoá phần bảng. Tìm người dùng trước khi xoá: `ODiem`, `NhanXetLanDo`, `LoiLanDo`, `diemLoTrinh` trong `oDiem.tsx` **còn dùng** ở `DiemKyNang.tsx`, giữ. `shared/domain/catLoTrinh.ts` chỉ xoá khi không còn ai gọi. Xoá CSS chỉ bảng này dùng (`hs-ht…`).
4. **Chỗ chỉ đường.** `LuuTruPage.tsx:257` bỏ `tab`, giữ `tongKet`. Chữ nhắc "Hành trình" ở `classes/BangKqdrLopFt.tsx:62`, `StudentManagePanel.tsx:472` đổi thành nơi thật sự ghi. `shared/huongDan/gv.ts:606`, `ql.ts:530` bỏ mục, thêm "Lớp đã học" vào mục Học thuật. `scripts/do-khung.mjs:107,108`, `scripts/do-thang-cot.mjs:34` bỏ dòng.
5. **Máy chủ.** Giữ `GET /students/:id/hanh-trinh` (`LopDaHoc` đọc). `ghiHanhTrinh` là nhật ký, **không đụng**. `id="hanh-trinh-kn"` là khối Điểm từng kỹ năng, không đụng.

**Không làm:** không đổi cỡ, màu, thứ tự khối khác; không gộp thêm thứ gì vào Học thuật; không đổi tên hàm máy chủ.

## Phép kiểm

Sửa cho khớp, không xoá phép còn ý nghĩa: `hanhTrinh.tests.ts` (33, 231, 707–720, 816), `hoSoHocVien.tests.ts:74-77`, `prHsm.tests.ts:253`, `prTk.tests.ts:472-476`, `prVaiB.tests.ts:550-553, 614`, `prEn.tests.ts:558`. Thêm:
- `?tab=hanh-trinh` ra Học thuật; kèm `tong-ket=` thì tham số còn nguyên.
- Không còn chữ "Hành trình" trên màn: quét `web/src` và `shared/huongDan` (trừ chú thích, tên hàm).
- "Lớp đã học" có ở Học thuật cho cả Fast Track và lớp thường.

`npm run check` đầy đủ sau khi gộp main. Chạy `thiet-ke` bước 6: `kiem.mjs --tu 1280 --bo 63,19` trên tệp vừa sửa.

## Tốc độ + compute (K18)

Không thêm lời gọi, không thêm câu SQL. "Lớp đã học" gập sẵn, bấm mới gọi. Gói web nhỏ đi: ghi dung lượng trước, sau.

## Ảnh (1440, tối, dữ liệu mẫu)

Trước và sau, mỗi màn một cặp: HV Fast Track đang học; HV Fast Track xem lộ trình đã đóng (thấy nút Tổng kết); HV lớp thường; "Lớp đã học" mở ra ở cuối Học thuật. Thêm HV Fast Track ở 1280.

Để bấm thử cuối: GVCN mở "Lớp đã học", đọc bàn giao cũ · Head mở Tổng kết của lộ trình đã đóng từ hồ sơ và từ Lưu trữ · mở link cũ `?tab=hanh-trinh`.

## Giao

Opus 5.6 · medium. Phương án B: Sonnet 5.6 · high. Một phiên, một nhánh, một PR nháp, chờ chủ SP xem ảnh. Skill: `thiet-ke` (loại A), `karpathy-guidelines`, `/ponytail lite`.

## Việc kèm: "Xem thêm" theo nhóm (N457)

- Tệp: `web/src/modules/congViec/DanhSachViec.tsx`. `CumXong` với `chiCuoi` là chân của mục `xong-*` cuối cùng trong `nhom`. Mục đó đang gập (`dangGap`) và đã tải được việc (`tai.ds` có) thì không vẽ `CumXong`.
- Giữ khi: chưa tải xong, lỗi tải lần đầu, không có mục `xong-*` nào (bộ lọc không khớp mà máy chủ còn lượt sau).
- `DanhSachLuuTru`: mọi mục đều gập thì ẩn nút "Xem thêm".
- Phép kiểm: dựng danh sách với mục `xong-het` gập rồi mở, còn lượt sau: gập không có "Xem thêm", mở có; lọc Đã hoàn thành với mục tuần cuối; không có mục nào thì nút còn.
- Tốc độ + compute: không thêm lời gọi máy chủ.

## Thêm 25/12 chiều: N462 và một nút Xem thêm

- Không có `tt` trên địa chỉ = Chưa xong; Tất cả ghi `tt=tat`; link cũ `tt=chua`, `tt=da` vẫn chạy. Link mở một việc đã xong vẫn mở đúng panel.
- Nhãn: Chưa xong · Đã xong · Tất cả; đầu nhóm và dòng "+ n việc đã xong khớp" đổi theo; hướng dẫn "?" và bản tiếng Anh cũng đổi. Chữ trong panel việc giữ nguyên.
- Cuối nhóm việc xong: còn dòng đã tải chưa hiện thì chỉ có "Xem thêm n dòng"; hiện hết rồi mới có "Xem thêm" tải lượt sau.
- Phép kiểm: mặc định Chưa xong, vào trang không gọi `/my-work/da-xong`; ba giá trị `tt`; N403; việc vừa xong trong phiên vẫn ở lại và Hoàn tác được; đúng một nút Xem thêm.
- Tốc độ + compute: vào trang bớt lời gọi việc đã xong.
