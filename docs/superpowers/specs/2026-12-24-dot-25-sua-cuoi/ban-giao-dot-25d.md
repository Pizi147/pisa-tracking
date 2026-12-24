# Bàn giao Đợt 25d: Công việc, hiện chung dòng, làm riêng từng HV

Nhánh `claude/dot-25d-chung-dong`, tách từ main `e31d5cd` (có Đợt 25c). Luật: N409, N374. Không migrate, không request mới, không câu SQL mới, không chạm máy chủ sinh việc, quyền, hạn, chuông, `/my-work`. Không chạm tệp của 25a, 25b, 26 và đợt giao diện. Phép kiểm mới: `server/src/tests/prDot25d.tests.ts` (18 phép).

| Việc | Kết quả | Commit | Phép kiểm |
|---|---|---|---|
| 1 · Hàm gộp `gopDeHien` | Xong | `ca6fcc6` | D25d-1a đến 1g |
| 2 · Gắn vào Công việc, "Việc tiếp ›" | Xong | `e518d56`, `109c6eb` | D25d-2a đến 2e |
| 3 · Dòng "n HV" trên màn | Xong | `839307e`, `109c6eb` | D25d-3a đến 3f |

## Nay trên màn

- Các HV cùng lớp, cùng loại việc, cùng lý do, cùng người phụ trách, cùng khoảng hạn, cùng Khẩn nằm ở một dòng "n HV". Một HV có hai việc như vậy thì ghi "1 HV · 2 việc".
- Bấm dòng thì xổ tên từng HV ngay tại chỗ, không tải gì thêm. Bấm một HV thì mở panel của riêng HV đó. Không có ô hay nút nào làm cho nhiều HV một lần.
- Dòng nhóm chỉ ghi phần mọi HV giống nhau. Phần riêng (MT1, MT2, "2 vi phạm", nhãn mức độ) nằm ở dòng từng HV.
- Xong một HV: dòng đó xuống cuối nhóm, nền xanh, số còn lại giảm một, nhóm đứng yên. Hoàn tác thì về chỗ cũ.
- Đang tìm thì nhóm xổ sẵn. Vào bằng link chuông hay Nhắc việc thì nhóm chứa việc đó tự xổ.
- Case, Nhập điểm, Chuyển lớp, việc giao tay, việc chính SOS, việc đã xong, Đang theo dõi, Lưu trữ, hồ sơ lớp, hồ sơ HV: như cũ.

## Số dòng trên dữ liệu seed

Đếm việc chưa xong của mọi người, mỗi người một danh sách. Số việc trước = sau.

| Cách đếm | Trước | Sau |
|---|---|---|
| Phép kiểm (ngày demo 14/09/26) | 204 | 187, có 9 nhóm |
| Lấy ngày hôm nay thật | 206 | 188 |

Theo người, cách đếm thứ hai (người khác không đổi): GVCN 7: 40 → 38 · TVV 23: 3 → 2 · TVV 27: 14 → 9 · TVV 28: 15 → 9 · BPXL 33: 6 → 5 · người 34: 5 → 2.

Trên màn, mục Tuần này: Quản trị "Tất cả" 113 → 100 dòng, Head "Tất cả" 100 → 88. Số ở đầu mọi mục và số ở cột trái không đổi.

## Khác kế hoạch, cần PTA biết

1. **Lý do MT.** Kế hoạch ghi: chữ phụ bắt đầu bằng "MT" thì coi là một lý do. Đã dùng hàm sẵn có `mucCuaViec` thay vì đọc chữ, nên không phụ thuộc cách viết chữ phụ.
2. **Thứ tự gộp.** Kế hoạch ghi gộp ở cuối `mucTheoTab`. Đã gộp ngay trước bước đưa việc vừa xong xuống cuối, nếu không thì xong HV đầu là nhóm nhảy chỗ.
3. **"Việc tiếp ›" vào nhóm đang gập.** Prompt gọi HV trong nhóm gập là "còn ẩn". Làm đúng chữ đó thì bấm mãi vẫn không tới MB FOU 14 và MB FOU 15, vì dòng đang hiện luôn được ưu tiên rồi vòng lên đầu. Nay dòng "n HV" đang trên màn thì HV bên trong được tới đúng lượt, và nhóm tự xổ. Nhóm nằm sau "Xem thêm" vẫn là "còn ẩn" như c6.
4. **HV trong nhóm vẽ bằng dòng việc thường** (`DongA`), nên giữ đủ nhãn, "Chờ GV sửa", đổi người. `DongCon` để nguyên cho dòng gộp cũ.

## Giới hạn đã biết

- HV mới vào nhóm mà hạn sớm hơn và đang đứng trước nhóm thì cả nhóm dời lên chỗ HV đó.
- Có sẵn từ trước, không sửa: vừa xong một việc thì cuối danh sách có thể hiện "Không có việc nào khớp bộ lọc" dù danh sách còn việc (`DanhSachViec.tsx`, phần "Đã hoàn thành"). Bản main cũng vậy.

## Script đọc dòng Công việc

Không script nào trong ba script kế hoạch nêu phải sửa:

- `scripts/bam-thu-cong-viec.mjs`: đã chạy cả trên main và trên nhánh, bảng kết quả giống nhau ở cả 7 vai. Khi dòng đầu chỉ xổ, script tự bấm dòng thứ hai. Head và Quản trị ra "không có việc của mình" ở cả hai bản: script chỉ lấy việc của chính người đó.
- `scripts/do-khung.mjs`: mở panel bằng `?viec=`.
- `scripts/kiem-khuon-panel.mjs`: không đọc dòng Công việc. Có trong `npm run check`.

## Tốc độ

Quản trị, "Tất cả" (315 việc), 11 lượt xen kẽ trước và sau, số giữa:

| | Trước | Sau |
|---|---|---|
| Thời gian chạy mã khi mở trang | 166 ms | 158 ms |
| Tổng thời gian máy bận khi mở trang | 369 ms | 349 ms |
| Đổi nhóm việc 6 lần | 316 ms | 318 ms |
| Request | 9 | 9 |

Chênh lệch nằm trong dao động giữa các lượt: ngang nhau.

## Máy kiểm giao diện

`kiem.mjs --tu 1280 --bo 63,19` trên 6 tệp web vừa sửa, đủ ba bộ: trước và sau giống hệt, "41 phải sửa · 21 nên xem". Phần lớn nằm ở `index.css`, có sẵn từ trước, đợt này không sửa. `DanhSachViec.tsx` vẫn hai chỗ như 25c: dòng việc bấm được cả bằng chuột trên phần tử thường, còn bàn phím đi qua nút tên dòng.

## Để bấm thử cuối

- TVV: mở nhóm "4 HV", làm lần lượt bằng "Việc tiếp ›" qua hết nhóm này sang nhóm sau.
- Xong HV đầu nhóm rồi Hoàn tác: nhóm đứng yên, HV về đúng chỗ.
- Xong hết HV của một nhóm: dòng nhóm mất, các HV nằm ở cuối mục.
- GVCN và Head: nhóm "Ghi nhận / Xử lý" (hai HV, nhãn khác nhau).
- Mở việc của một HV trong nhóm từ chuông và từ Nhắc việc.

## PTA thử trên bản chép

- Số việc của mỗi người ở Công việc và ở Nhắc việc: trước = sau.
- Số dòng của mỗi người so với phép đo trong kế hoạch.
- Người có nhiều việc nhất: mở "Tất cả", xem có chậm hơn không.
- Nhóm có hạn khác nhau trong cùng tuần: dòng nhóm ghi hạn sớm nhất, từng HV ghi hạn riêng.
