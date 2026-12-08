# khop-khac — PR ① theo dõi mặc định tính khi đọc (N167 + N173, S3 08/12)

Không đổi bố cục: chỉ thêm nhãn vai cho người theo dõi mặc định trong ô Theo dõi có sẵn (`KhoiGiaoViec`) → không ảnh cặp.

## Thao tác TRƯỚC → SAU
| Chỗ | Trước | Sau |
|---|---|---|
| Ô Theo dõi của panel việc | chỉ dòng `viec_theo_doi` đã ghi | + người theo dõi mặc định theo luật L04 · L04a · bảng L01a (tính khi đọc, nguồn `mac_dinh`) |
| Tab Đang theo dõi | chỉ việc có dòng theo dõi | + việc người xem theo dõi mặc định; một việc một dòng (ứng viên đã có dòng thì bỏ) |
| Bỏ theo dõi (người mặc định) | không có (không có dòng) | bỏ được = dòng lịch sử "bỏ"; thêm lại được |
| Chuông giao / đổi hạn | người có dòng + người phụ trách | + người theo dõi mặc định (trừ người đã bỏ) |
| Admin chi nhánh | không theo dõi | theo dõi mặc định việc VẬN HÀNH lớp (N173) |

## Ghi chú / [XM]
- Báo quá hạn ≥ 7 ngày ở việc trả lại: Head nay là người theo dõi mặc định, máy vẫn thêm dòng `qua_han` cho Head. GIỮ, vì không trùng hiển thị (PTA 08/12: một việc một tín hiệu): tab Đang theo dõi
  loại ứng viên mặc định khi đã có dòng → một dòng; ô Theo dõi hiện Head một lần, nguồn `mac_dinh` (QHC-3); chuông quá hạn một lần (`quaHan.ts`, khoá `qua-han:…`).
  Dòng `qua_han` còn giữ việc trong tab nếu Head đã tự bỏ theo dõi mặc định — đúng ý báo quá hạn.
