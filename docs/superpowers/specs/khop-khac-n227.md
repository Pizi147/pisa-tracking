# N227 · Việc Lộ trình mới / Quay lại học ghi đủ thông tin — khớp / khác

Không đổi bố cục: chỉ đổi CHỮ mô tả việc (máy ghi) + Phụ trách việc con GVCN khi em chuyển lớp. Không cần mockup (plan.md 1.3b).
Ảnh bấm thử ở scratchpad, không commit: `truoc-*`, `sau-*` (GVCN, Head × 1440 / 375).

## Mẫu mô tả (PTA 17/12)

```
**Đỗ Gia Bảo**
- Lộ trình mới: BE (trước: FOU)
- Target: 5.5                                   ← chỉ khi lộ trình có Target / KCK
- Lớp: MB FOU 12 → MB BE 03 · bắt đầu W3 SEP    ← "{lớp cũ} →" chỉ khi Học lại sang lớp mới
- Lý do: …
- Chuyển sang MB BE 04 từ W3 SEP                ← thêm mỗi lần em chuyển lớp khi việc còn mở
```
Quay lại học: `- Lộ trình: X` · Target · `- Lớp: {lớp} · học lại từ W…`. Mã tuần dính một khối (NBSP) như SUA-375 — 375 không gãy "W3 / SEP".

## Thao tác trước → sau

| Thao tác | Trước | Sau |
|---|---|---|
| Đọc mô tả việc Lộ trình mới | Tên · lớp + "Bắt đầu từ dd/mm/yyyy" | Đủ lộ trình (trước), Target, lớp, mã tuần, lý do |
| Em chuyển lớp khi việc còn mở | Mô tả + Liên quan giữ lớp cũ | Nối một dòng "Chuyển sang …", Liên quan = lớp mới |
| Việc con "GVCN nhận thông tin" còn mở khi em chuyển lớp | Ở GVCN cũ | Sang GVCN lớp mới (không GVCN → Head, như lúc tạo việc) + chuông "Đổi người phụ trách" |
| Hoàn tác Chuyển lớp "Ngay hôm nay" | – | Mô tả, Liên quan, Phụ trách về như cũ; chuông GVCN mới thu lại |
| Mô tả đã sửa tay | – | Chỉ nối dòng, không ghi đè |

Không mất thao tác nào.

## Khác / quyết định

- Lớp đích chỉ ghi khi em **đã chuyển thật** (PTA đồng ý 17/12): lệnh còn chờ có thể bị huỷ / sửa.
- Không Target → không có dòng Target (PTA đồng ý 17/12).
- Việc con GVCN đã Xong / Dừng hẳn: giữ nguyên người.
- Migrate: việc con GVCN còn mở của em đã chuyển lớp → GVCN lớp đang học, không chuông; lớp chưa có GVCN → giữ người cũ (`ponytail:` trong `prN227.ts`).

## [XM] để PR sửa chung (PTA gom)

- TVV mở `?viec=` của việc ngoài tuyến của mình → hộp "Vai trò của bạn không có khu Công việc · Về danh sách": câu sai (TVV có khu Công việc) và là ô trống vô giá trị (trái N251). Không sửa ở PR này.
