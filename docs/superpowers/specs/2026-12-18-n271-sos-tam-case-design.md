# N271 · Case khi SOS còn tạm thời — thiết kế ngắn (18/12)

## Vì sao
Khi SOS MT chưa chốt (còn thiếu điểm kỹ năng), GV phụ trách kỹ năng vẫn phải ghi được Case / PA sớm, nhưng không bị thêm việc. Rà code 18/12: GV đã sửa được Case + PA khi tạm (không chặn), nhưng có chỗ kẹt và chỗ lệch luật chủ SP vừa chốt.

## Luật chủ SP 18/12 (nguyên ý)
1. **Không tạo việc** khi SOS tạm (không Công việc, không chuông, không hạn).
2. Vào Case tạm **chỉ từ hồ sơ lớp và hồ sơ HV**.
3. **Chỉ GV phụ trách kỹ năng của HV sửa được** (Speaking: GV dạy Speaking của HV). GV Speaking chấm chéo KHÔNG sửa được — không phải HV của họ.
4. GV **chủ động ghi PA** → PA tồn tại luôn. Hết SOS tạm (không thành SOS) → **giữ Case + PA, PA vẫn chạy**, không gỡ; chỉ là không ghi "SOS" khi không có SOS.
5. Chỉ có **mô tả từ nhận xét MT** (không có PA GV ghi) → hết SOS thì Case đi theo, không giữ.

## Cách đã chọn
Cách A (không việc) + sửa theo 5 ý trên. Cách B (việc "Mô tả Case" không hạn) bỏ: trái ý 1.

## Hiện trạng → cần đổi
| # | Hiện trạng (code main 18/12) | Cần |
|---|---|---|
| a | Case tạm thấy ở hồ sơ HV (dòng "Chờ chốt SOS", không mở thao tác) và panel một em; không ở hồ sơ lớp theo kiểu sửa được | Hồ sơ lớp + hồ sơ HV mở được Case tạm và sửa tại chỗ; KHÔNG thêm vào Công việc / danh sách Case / trang MT |
| b | Quyền sửa = `SOS_EDIT` kỹ năng HOẶC người phụ trách HOẶC người báo | Case tạm: chỉ GV phụ trách kỹ năng của HV ở lớp em đang học (+ Head / QT theo phạm vi như mọi Case) |
| c | Speaking chấm chéo: "Xác nhận Case S" bị chặn trên Case tạm | Giữ — người chấm chéo không sửa Case tạm; không cần gỡ chặn |
| d | Đổi GV kỹ năng / HV chuyển lớp khi tạm: Case vẫn ở GV cũ, lúc chốt GV cũ thành người phụ trách | Người phụ trách Case tạm theo GV kỹ năng hiện tại của lớp em đang học |
| e | Head không đổi được người phụ trách Case tạm (400) | Cho đổi, có Hoàn tác (K5) |
| f | Hết SOS khi tạm (sửa điểm / Overall đạt): có PA → giữ Case thường (PA không hạn); chỉ mô tả do GV gõ / tệp → đóng; còn lại xoá hẳn (không Thùng rác) | Có PA GV ghi → giữ Case + PA, PA chạy; Case không mang nhãn / dấu SOS. Không có PA → bỏ Case (cả khi mô tả GV gõ), vào Thùng rác khôi phục được (K5) |
| g | Kỹ năng đã có Case mở từ MT trước: nhận xét MT mới không vào Case cũ cho tới khi chốt | Nhận xét MT mới vào Case cũ như lúc chốt (nếu mô tả còn theo nhận xét) |
| h | Web giấu "Hoàn thành Case" ở Case tạm, máy chủ vẫn cho | Máy chủ chặn đúng như web |

## Để người làm tự quyết (PTA chốt)
- Hạn kết quả của PA GV khi Case được giữ sau hết SOS: tính từ ngày hết SOS, như lúc chốt (`hanKqLucChot`) — từ đó Case là Case thường, có việc "Kết quả PA" như mọi Case.
- Head / GĐCN / QT sửa được Case tạm trong phạm vi như Case thường (không phải GV khác).

## Không làm
Không thêm việc, chuông, hạn khi tạm; không đổi luật chốt SOS (N134) và Chọn PA (#1366).

## Kiểm
Phép kiểm máy chủ cho b, d, e, f (giữ / bỏ / Thùng rác / Khôi phục), g, h; thử trên bản chép mig.sqlite. Bấm thử mức ②: GV kỹ năng, GV chấm chéo Speaking, GVCN, Head trên hồ sơ lớp + hồ sơ HV.
