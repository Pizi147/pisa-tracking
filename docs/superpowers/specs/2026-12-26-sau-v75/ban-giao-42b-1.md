# Bàn giao phần 42b-1: Hồ sơ Lớp Fast Track, Mock Test theo từng HV

Nhánh `phong/dot-42b-1-mock-test`, nền `07e42042e`. Phiếu `42b-ho-so-lop.md` Việc 1 đến 5; Việc 6 đến 10 là 42b-2, chưa làm. Khung `thiet-ke/v75` màn 8. Khung → web và bảng thao tác: `khop-khac-42b-1.md`.

## Đã làm
- **Dữ liệu (Việc 1):** `/roster` trả thêm cho mỗi MT: ô còn chờ, tuần của ô chờ, ô thiếu từ tuần trước, ô nhập bù, GV Speaking, kỹ năng dưới kỳ vọng. Hàm chung ở `shared/domain/hoSoLopMt.ts`.
- **Đầu lớp (Việc 2):** một thẻ: TVV trước, GVCN, GV; bốn số; dòng Thiếu điểm. Nhãn việc của lớp lên hàng tên. Nút "Chấm Test" mở trang Test đúng lớp, đúng tuần còn phải chấm.
- **Cách xem (Việc 3):** Tổng hợp · Tiến độ trên lớp · Mock Test · Kết quả đầu ra (· Thông tin lớp với TVV, CX, Admin). Mũi mở đứng đầu dòng. Tổng hợp thêm Đầu vào, Case đang mở; điểm từng kỹ năng chuyển sang Mock Test.
- **Mock Test (Việc 4):** một HV một dòng là MT gần nhất, mũi mở các MT cũ thẳng cột. Bấm số nào sửa đúng số đó, W1 và W2 là hai nút riêng, số W tự tính không bấm. Bỏ lưới điểm cuối trang ở lớp Fast Track; lớp thường giữ.
- **Phiếu MT (Việc 5):** bấm "MT2" mở phiếu 720 tại chỗ, có ‹ n/N ›, đổi đợt trong phiếu. Trang `/mock-test/:id` giữ nguyên hình, chung thân `PhieuMt.tsx`. Hộp con thay ruột phiếu, có "‹" về phiếu.

## Khác phiếu
| Phiếu | Làm | Lý do |
|---|---|---|
| `42b1-6` tìm chữ `skill="writing1"` | Tìm lời gọi ô `writing1`, `writing2` | năm ô chung một hàm |
| Lưu xong gọi `roster.reload()` | Để `useSaveScore` tự làm mới lớp | gọi thêm là tải hai lần |
| Ô chờ một dòng | "W1 chờ … W2 chờ …" xuống hai dòng ở 1280 | cột hẹp, không cuộn ngang |
| `MockDetailPage` giữ thân | Thân chuyển sang `PhieuMt.tsx` | 23 tệp phép kiểm chỉ đổi đường tệp |

## Đụng tệp phần khác
- `web/src/modules/students/ClassRoster.tsx` (thư mục của 40c-2): chỉ thêm kiểu trường mới của dòng `/roster`, không đổi mã chạy.
- `KhungPanel.tsx`: thêm một tuỳ chọn ẩn (`an`) để hộp con thay ruột; panel khác không đổi.
- `fasttrack/NhanXet.tsx`: ô nhận xét chưa lưu được (quá 500 ký tự, lỗi mạng) thì phiếu hỏi trước khi sang HV khác hay đóng. Trang lượt lớp thường dùng chung ô này, không đổi.
- `scripts/do-thang-cot.mjs`: thêm hai màn Mock Test.

## [XM] cho PTA
1. MT tuần này chưa có điểm nào thì chưa thành dòng, chỉ ghi "MT3 tuần này" ở Kết quả (theo khung).
2. Cột Kết quả theo kết luận máy chủ, không theo MT mới nhất còn trống như khung. Vì vậy có dòng MT3 "Chưa đủ điểm" trong khi khung ghi "SOS tạm".
3. "SOS n tạm" giữ mức; khung chỉ ghi "SOS tạm".
4. Chip "Thiếu điểm" ở bảng nay cùng luật với dòng ở đầu lớp (dữ liệu mẫu: 6 HV; chip cũ "Chưa đủ dữ liệu" đếm 10). TVV, BPXL không có chip này, như khung.
5. Khung không vẽ nút "Chấm Test"; giữ theo PTA câu ①.
6. Lớp Fast Track đã kết thúc không còn ở trang Test, nên "Chấm Test" mở bảng Mock Test và ô còn chờ bấm chấm được tại chỗ.
7. Trong phiếu tại chỗ: bỏ nút "Sửa điểm", "Nhập điểm" từng dòng (bấm ô điểm là sửa) và chữ "Chỉ xem"; nhận xét hiện luôn trên dòng. Dự kiến thi, mốc gợi ý chỉ còn ở trang riêng. Trên 4 đợt thì đổi đợt bằng ô chọn thay nút đoạn.
8. Speaking chờ mà chưa có GV chấm ghi "chờ GV Speaking", hai dòng.
9. Admin thấy "Chấm W1 ›" ở mọi ô chờ vì máy chủ tính Admin chấm được; khung ghi "chờ …".
10. Tên trang giữ "Danh sách học sinh" (N473); khung ghi "Danh sách Học Viên".
11. "Tổng hợp" bản tiếng Anh đang là "Integrated", có từ trước.

## Quyền
Không đổi quyền nào. Phiếu tại chỗ gọi cùng `GET /attempts/:id` như trang cũ; ai không sửa được thì chỉ xem.

## Câu kiểm (K19)
| Mã | Trả lời | Phép kiểm |
|---|---|---|
| C3 | Chip "Thiếu điểm", dòng đầu lớp và số HV mở ra cùng một hàm `locThieu` | `42b1-3`, `42b1-5` |
| D1 | "MT2" ở Mock Test, Tổng hợp và link `/mock-test/:id` cùng một thân; `?nhap-diem=` đi trang Test | `42b1-6`, `42b1-8` |
| E5 | Sửa W1 thì W2 giữ, W tính lại; Hoàn tác sửa điểm như cũ | `42b1-7`, `prMta` |
| F3 | Từng vai thấy và sửa như trước; BPXL không có Case, Ý thức | `42b1-3b`, `42b1-4`, `42b1-5`, `prBpxl`, `prVaiB` |
| H1 | MT gần nhất, tuần chấm, chữ ô chờ mỗi thứ một hàm chung | `42b1-1`, `42b1-2` |
| U5 | Không khối rỗng: HV không có MT cũ thì không có mũi | `42b1-5` |

## Tốc độ + compute
Dữ liệu mẫu, trước → sau, cùng máy đo `tocDo.run`. Chưa đo trên Turso.

| Đường | Head | GVCN, GV | TVV | QT |
|---|---|---|---|---|
| Bó mở trang `ho-so` (câu) | 51 → 45 | 72 → 67 | 50 → 44 | 50 → 44 |
| Bó mở trang `ho-so` (dòng đọc) | 2378 → 1683 | 2461 → 1771 | 2309 → 1614 | 2359 → 1664 |
| `/classes/3/roster` (câu) | 25 → 25 | 25 → 25 | 24 → 24 | 24 → 24 |

- Bó đổi thêm `&tuy=1`: máy chủ bỏ lưới điểm ở lớp Fast Track. Trần mới đã ghi ở `tocDoDuong.ts`.
- `/roster` nặng hơn 24 % (118 → 147 KB trước khi nén) vì mang đủ mọi MT cho bảng mới.
- Số request mở trang: GVCN 15 → 13, Head 13 → 13, GV 12 → 11, BPXL 14 → 13. Không đường API mới. Đổi cách xem, mở dòng: 0 request. Phiếu: như trang cũ, chỉ khi bấm.

## Phép kiểm
- Mới: `prDot42b1` (9 phép). Phép cũ sửa theo khung: `suaLoiNong`, `prBangVanHanh`, `prDl`, `prDot39g`, `thanhPhanChung`, `prBangEmGon`; 23 tệp chỉ đổi đường `MockDetailPage` → `PhieuMt`.
- Đã chạy: khoảng 80 tệp phép kiểm dính phần sửa, `tocDo.run` 99 / 99, `tsc` web, chín `kiem-*` không cần app: đạt.
- Đỏ có sẵn từ nền, không phải của phần này: `fixDtlOmt` DTL1 (`hocVienLop.ts`), `prNenTypoMau` K-CHU-1 (cỡ chữ của 40c-1).
- Chưa chạy: `npm run check` đầy đủ, bốn `kiem-*` cần app (`chong-cat`, `o-soan`, `t8-cong-viec`, `tran-chu`), `/code-review`.

## Để bấm thử cuối
- GVCN: mở Mock Test, mở MT cũ của một HV, sửa W2, xem số W và Overall đổi, dòng vẫn mở; Hoàn tác.
- GV Speaking: cột S đứng đầu; "Chấm ›" mở trang Test đúng tuần của ô đó.
- Head: bấm "MT2", ‹ › qua vài HV, đổi đợt; Chỉnh lịch: dời lịch, dời hạn, Xoá MT rồi Khôi phục; đóng phiếu về đúng dòng.
- Head: lớp Fast Track đã kết thúc, "Chấm Test" ra bảng Mock Test, sửa được ô còn trống.
- TVV, BPXL: mở phiếu chỉ xem; BPXL dời lịch được, không thấy Case.
- Đang gõ nhận xét trong phiếu rồi bấm ‹ ›, đổi đợt, ✕: có hỏi trước khi bỏ chữ.
- Bấm "MT1 · 5 HV ›" ở dòng Thiếu điểm: bảng lọc đúng, MT1 mở sẵn. Link cũ `?nhap-diem=mt:2`.
- Lớp thường: lưới điểm cuối trang và nút Nhập điểm như cũ.
