# Kế hoạch code Đợt 5 · Báo cáo PH khổ dọc (N318)

> **Cho session code:** làm theo từng việc bằng skill `executing-plans`. Ô `- [ ]` để đánh dấu.

**Mục tiêu:** tệp PDF Báo cáo PH (lớp thường và FT) in dọc A4, đầu trang xanh có logo hồng, lề hẹp, khối nhận xét không bị cắt trơ cuối trang. Nội dung, 5 mức, tên tệp, xuất cả lớp (.zip) giữ nguyên.

**Cách làm:** chỉ sửa phần vẽ của `shared/domain/pdfBaoCaoPh.ts` (thuần, chạy cả Node lẫn trình duyệt). Tách thuật toán xếp trang thành một hàm thuần có phép kiểm. Logo nạp lười cùng phông.

**Công nghệ:** TypeScript, `pdf-lib` + `@pdf-lib/fontkit` (đã có). Không thêm gói.

**Model:** Opus 5.5 · high. **Phương án B:** Sonnet 5.5 · high. Skill: `karpathy-guidelines`, `ponytail` lite, `impeccable` (polish, critique trên ảnh PDF), `unslop` (polish, chỉ đề xuất).

**Nguồn:** luật N318, N319 (`grep -nE "^\| N31[89] " plan.md` ở `D:\Github\Pisa-tracking`). **Mockup đã duyệt (N319):** `D:\Github\Pisa-tracking\thiet-ke\v47\bao-cao-ph-doc.html` (mở bằng máy chủ tĩnh, có nút chọn 3 mẫu: Lớp thường · FT · FT nhận xét dài) + logo `D:\Github\Pisa-tracking\thiet-ke\v47\logo-pisa-hong.png` (34 KB, nền trong). Hai tệp này chưa commit: đọc bằng đường tuyệt đối, chép logo vào worktree.

## Ràng buộc chung
- Một đợt, một nhánh, một PR. Nền `origin/main` mới nhất. Worktree riêng trong `.claude/worktrees/`. Không trùng tệp với N313 / Đợt 3 / Đợt 4.
- HÌNH ẢNH theo mockup sát (K11). NỘI DUNG từng hàng theo bản đang chạy (`BaoCaoPdf` máy chủ dựng): không thêm, bớt, đổi chữ, trừ hai chỗ đã chốt: "II THÁI ĐỘ HỌC TẬP" → "II. THÁI ĐỘ HỌC TẬP" (`NHOM_CHUNG` :45) và nhãn lớp "Lớp / Class". Hàng nào bản hiện tại có mà mockup không vẽ: giữ, đặt đúng chỗ như bản hiện tại, cùng kiểu mockup.
- Không đụng dữ liệu chi nhánh: địa chỉ, SĐT lấy `bc.diaChi`, `bc.soDienThoai` như cũ (chủ SP tự gõ ở Quản trị › Chi nhánh).
- Giữ: tên tệp (`tenTepPdf`), "Chỉ tiếng Anh" (N232), ẩn điểm (`diem=0`), nghiêng giả bằng ma trận chữ (Quicksand không có bản nghiêng), chữ "Học sinh / Student name" (`prS3Chu.tests.ts:241` miễn chữ này).
- Số dòng lấy ở `a73f8c9fa`.

## Bản đồ tệp
| Tệp | Việc |
|---|---|
| `shared/domain/pdfBaoCaoPh.ts` | 1, 2 |
| `web/src/assets/logo-pisa-hong.png` (chép từ `thiet-ke/v47/`) | 2 |
| `web/src/modules/classes/xuatPdfBaoCaoPh.ts` (nạp logo `?url` cùng phông) | 2 |
| Nơi khác gọi `dungPdfBaoCao` (grep: việc Admin xuất PDF…) | 2 |
| `server/src/tests/prBaoCaoPhPdf.tests.ts` (:103 đang đòi lớp thường NGANG → sửa) | 1, 2 |

---

### Việc 1 · Hàm xếp trang thuần

Thuật toán đã chạy trong mockup (`xep()`), chép sang TypeScript, đo bằng pt thay px.

- [ ] Phép kiểm trước (đỏ), trong `prBaoCaoPhPdf.tests.ts`, gọi thẳng hàm xếp:
  - khối vừa chỗ còn lại → in liền trang đó;
  - khối không vừa, chỗ trống còn < 30 % trang → cả khối sang trang sau, trang trước để trống;
  - khối không vừa, chỗ trống ≥ 30 % trang → cắt giữa các hàng tiêu chí: phần đầu có hàng đầu khối + ≥ 2 hàng tiêu chí, phần sau ≥ 2 hàng, phần sau mở đầu bằng hàng tên khối "(tiếp)" + hàng mức;
  - khối dài hơn một trang → luôn cắt theo luật trên;
  - không trang nào kết thúc bằng hàng tên khối hoặc hàng mức.
- [ ] `export function xepTrang(khoi: KhoiXep[], o: { cao: number; cach: number; dauTrang1: number }): PhanTrang[][]` với `type KhoiXep = { cao: number[]; dau: number; lap: number[] }` (`cao`: chiều cao từng hàng; `dau`: số hàng đầu khối phải đi liền; `lap`: chiều cao hai hàng lặp khi sang trang) và `type PhanTrang = { khoi: number; tu: number; den: number; lap: boolean }`. Ngưỡng 30 % viết thành hằng `CHO_TRONG_CAT = 0.3`. Hàng đơn cao hơn cả trang (nhận xét rất dài) vẫn chia dòng như hàm hiện tại.
- [ ] Phép kiểm xanh. **Commit.**

### Việc 2 · Vẽ khổ dọc theo mockup

Số đo lấy từ CSS của mockup (đổi mm → pt: × 2,8346).

- [ ] Phép kiểm trước (đỏ): lớp thường VÀ FT đều mọi trang 595 × 842 (dọc); trang 1 có một ảnh (logo); chữ "II. THÁI ĐỘ"; mẫu FT nhận xét dài như mockup ra 3 trang và có "(tiếp)"; mẫu lớp thường như mockup ra 2 trang.
- [ ] Một `Kieu` dọc chung, bỏ `THUONG` ngang. Trang A4 dọc, lề 9 mm, chữ 7,4 pt, dòng × 1,3. Bảng: cột tiêu chí 40 %, 5 cột mức 12 %; viền 0,25 mm `#B7B7B7`; đệm ô 0,9 × 1,4 mm; khoảng giữa các khối 3,5 mm.
- [ ] Đầu trang (chỉ trang 1): khối xanh `#293A91` cao tối thiểu 24 mm, đệm 3,2 × 4 mm, ba cột tỉ lệ 1,15 : 1,25 : 0,6, cách 4 mm. Trái: tên công ty đậm 8 pt, "Địa chỉ: …", "Số điện thoại: …". Giữa (canh giữa): hai dòng tiêu đề đậm 8,4 pt, rồi "Học sinh / Student name: …" và "Lớp / Class: …" đậm. Phải: logo cao 9,5 mm, canh phải, `embedPng`.
- [ ] Hàng tên khối nền hồng `#F25A98`, chữ trắng đậm (tên khối VN / EN nghiêng + "Giáo viên (Teacher): …" hoặc "Giáo viên chủ nhiệm (Core teacher): …"). Hàng mức nền xanh `#293A91`, chữ trắng đậm. Ô tích 3,3 mm, viền 0,35 mm `#808080`, bo 0,6 mm; có tích = nền `#808080` + dấu ✓ trắng.
- [ ] Khối và thứ tự hàng như mockup: khối "Nhận xét" (tên + GVCN · Nhận xét chung · I. nhóm + hàng mức · tiêu chí · II. nhóm · tiêu chí), mỗi kỹ năng một khối (tên + GV · Điểm · Đề xuất cải thiện · hàng "Cấp độ đạt được" · tiêu chí). Đo chiều cao từng hàng bằng bề rộng chữ thật của phông (như hàm hiện tại), đưa vào `xepTrang`.
- [ ] `dungPdfBaoCao(lib, fontkit, phong, bc, logo: Uint8Array)`: thêm tham số logo. `xuatPdfBaoCaoPh.ts` nạp `logo-pisa-hong.png?url` trong cùng `Promise.all` với phông. Phép kiểm Node đọc logo từ `web/src/assets/`. Grep mọi nơi gọi `dungPdfBaoCao` và truyền logo.
- [ ] Phép kiểm xanh. **Commit.**

### Việc 3 · Soát ảnh
- [ ] Xuất PDF trên web (tab Báo cáo PH của một lớp thường và một lớp FT, tài khoản thử trên bản chép): render từng trang ra ảnh. Ảnh cặp mockup | PDF cho 3 mẫu (lớp thường, FT, FT nhận xét dài: dựng dữ liệu nhận xét dài trên bản chép). So sát: màu, lề, cỡ chữ, chỗ ngắt.
- [ ] `impeccable` polish + critique trên ảnh; `unslop` soát `references/signs.md` (chế độ polish). Đề xuất đổi phông / màu / bố cục: chỉ ghi vào báo cáo, không làm.

---

## Tốc độ + compute
- Không thêm request máy chủ, không thêm câu SQL. Logo 34 KB nạp lười cùng phông, chỉ khi bấm xuất. Không vào gói trang đầu.
- Xuất cả lớp: dựng tuần tự như cũ; nhúng logo một lần mỗi tệp.

## Câu hỏi logic (K19)
Đợt chỉ đổi hiển thị bản in, không đụng Công việc / tuyến / quyền: không cần bảng K19. Ghi một dòng "không áp dụng" trong mô tả PR.

## Bấm thử cuối đợt (K13)
Đợt chỉ đổi hiển thị: tự bấm, không agent. Xuất một HV và cả lớp (.zip) cho một lớp thường và một lớp FT; mở từng tệp xem đủ trang, không khối nào cắt trơ, tên tệp như cũ; bật "Chỉ tiếng Anh" và tắt điểm, xuất lại.

## Xong khi
- `npm run check` EXIT 0 và mọi bước `kiem-*` sau khi gộp `origin/main` (K20). Trước khi chạy: xem RAM trống; dưới 2 GB hoặc đã có 2 check đang chạy thì chờ, báo PTA.
- PR: bảng truy vết khung mockup → thành phần → ảnh (có dòng BỎ / GIỮ), ảnh cặp mockup | PDF ba mẫu ở scratchpad (K14, gửi PTA đường dẫn), chú thích `ponytail:`, tóm tắt `critique` + `audit`. `khop-khac.md` có bảng thao tác TRƯỚC → SAU (xuất một HV, cả lớp, Chỉ tiếng Anh, ẩn điểm: đều giữ).
- Không merge: chờ chủ SP duyệt ảnh.
