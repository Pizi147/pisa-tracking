# N184 — bước 1: tra bản chép (PR A)

Bản chép: `D:\Github\pisa-mig\mig.sqlite` (tệp 10/12 00:58, dữ liệu tới 09/12 13:49Z), CHÉP ra scratchpad, chỉ đọc.

## 1. Ca chủ SP thấy — Nguyễn Vũ Gia Như (id 79, CP FT 131)
| Lần | Bậc | Trạng thái | Tạo | Vi phạm |
|---|---|---|---|---|
| 204 | Report 5 | `da_duyet` (Head đã duyệt, chờ "Đã thực hiện", hạn 13/12) | 08/12, Quản trị áp thẳng | 30/11 · 30/11 · 07/12 (homework) |
| (lần 2) | — | — | **10/12, sau bản chép** | 10/11 + 08/12 Lack of Attendance (id 191 · 622 — ở bản chép còn ở cụm chờ) |

→ Lần thứ hai tạo khi lần 204 vẫn chờ "Đã thực hiện"; Head duyệt ngày 10/12 → hạn 15/12. Hai việc "Thực hiện xử lý".

## 2. Vì sao tạo được
Mọi đường tạo lần mới chỉ kiểm **từng vi phạm** chọn chưa nằm trong lần khác (`xuLy.ts` `viPhamChon`), KHÔNG kiểm HV đã có lần đang đi:
- Xác nhận xử lý (`xacNhanXuLy` → `luuXuLy`) — hồ sơ HV / lớp / Công việc (việc Xử lý vi phạm).
- Đề xuất (`deXuat` → `guiDeXuat`, cả Head áp thẳng).
- Lô lớp (`lo.ts` `loXuLy` → `luuXuLy`).
Web: nút "Xử lý vi phạm · n" hiện theo số vi phạm còn ở cụm chờ, không biết lần đang đi.

## 3. Định nghĩa "lần đang đi" (đề xuất, chờ PTA)
**Lần chờ Head duyệt (`cho_duyet`) hoặc đã duyệt chưa "Đã thực hiện" (`da_duyet`)** — phần GVCN của tuyến chưa xong.
Không tính lần `done` còn Trao đổi với PH mở: bản chép có 172 việc TVV mở (nhiều từ 10/11), tính thì 36 HV bị khoá nâng bậc nhiều tuần
(vd HV 574: Report 2 25/10 → WL 1 10/11 là nâng bậc đúng luật). Vi phạm mới ở lần đã `done` → lần mới (bậc kế) như cũ.

## 4. Số lần trùng (theo mục 3)
| HV | Lần đang đi | Lần tạo sau khi nó đang đi |
|---|---|---|
| 79 Nguyễn Vũ Gia Như | 204 Report 5 `da_duyet` (08/12) | lần 10/12 (không có ở bản chép) |
| 145 Nghiêm Uy Vũ | 133 WL 1 `da_duyet` (26/11) | 206 Report 1 `done` (08/12, vi phạm 468) |

Hai `cho_duyet` / `da_duyet` cùng HV cùng lúc: 0 ở bản chép (ca 79 sinh sau). Lần đang đi hiện có: 7 (133, 197, 198, 204, 207, 210, 213).

## 5. Đề xuất dữ liệu cũ (PTA quyết)
Không migrate: 2 ca, GVCN tự xử lý trên web sau PR A — ca 79: Gộp 191 + 622 vào lần 204 rồi Thu hồi lần 10/12 (hoặc ngược lại); ca 145: lần 133 WL 1 chờ thực hiện — GVCN ghi "Đã thực hiện" / Thu hồi theo thực tế.
Migrate gộp phải chọn lần giữ, bậc, việc TVV đã báo — dễ sai hơn hai thao tác tay.
