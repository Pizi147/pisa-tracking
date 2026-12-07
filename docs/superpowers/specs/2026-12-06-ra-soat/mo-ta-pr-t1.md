## T1 — `cham-han` (L45 · L41 · L42 · L12 · L46, chủ SP 07/12)

Nguồn: `plan.md` khối "YÊU CẦU 07/12", N149 / N150, `docs/chuyen-giao-lms/luat-cong-viec.md` L12 L41 L42 L45 L46.
Skill: karpathy-guidelines · /ponytail lite · impeccable polish + audit (tóm tắt dán sau khi chụp ảnh).

### Đã làm
| Mã | Việc | Ở đâu |
|---|---|---|
| L45 | Ô Chi nhánh "Speaking CN khác" liệt kê MỌI chi nhánh khác có lớp chấm chéo (cả nơi chưa có bài, vd Uông Bí) kèm số việc `Uông Bí (0)`; chọn nơi không bài → "Không có bài S chờ chấm" | máy chủ `baiChamSpeaking` trả `dsCn` (cùng câu tên chi nhánh cũ, nay theo lớp ứng viên thay vì theo dòng có bài) · `ChamSpeakingMuc.tsx` |
| L41 | Xếp HV tên kiểu Việt (N123 `soTenViet`) ở mọi bảng HV của hồ sơ lớp còn sót: Báo cáo PH, Cuối khoá, Tổng kết, Cần hỗ trợ, phiếu bàn giao HV + bàn giao GV (danh sách HV / roster đã đúng từ trước) | `baoCaoPh.ts` · `transition.ts` · `tongKet.ts` · `canHoTro.ts` · `banGiao.ts` · `banGiaoGv.ts` |
| L42 | Tạm ẩn tên + SĐT PH ở mọi màn, bỏ ô nhập PH. Một cờ `HIEN_PH = false` (`shared/domain/lienHe.ts`) — bật lại = `true`. Dữ liệu giữ nguyên, không migrate. Máy chủ vốn không bắt nhập PH (lienHe "không bắt buộc") | hồ sơ HV (dòng Liên hệ), bảng hồ sơ lớp + bảng điểm lớp thường (cột Phụ huynh TVV/CX), danh sách HV & Lớp (cột / thẻ 375 của CX), panel một em, Case (khối PH của TVV/CX), panel Trao đổi với PH + Meeting (dòng Phụ huynh), form TVV ở Phối hợp, Sửa thông tin HV + Sửa thông tin cả lớp (ô / cột PH) |
| L12 | Chữ hạn giao diện sáng đậm hơn — sửa TOKEN: `--late-rgb` 166 58 45 → 155 44 31, `--soon-rgb` 126 95 54 → 133 84 0. Dòng việc `.cvA-hn.qua/.sap` đi theo token hạn (trước `--danger`). Tương phản: đỏ 6,6–7,6:1 · vàng 5,6–6,4:1 trên trắng / dòng chọn `#eef1fa` / nền nhạt (trước 5,6 · 5,2). Tối không đổi | `web/src/index.css` |
| L46 | Kiểm N134 trên bản chép demo: 1 lượt vi phạm (#16, MT3 HV Hà, 2/4 kỹ năng có Case THẬT). Lỗi ở SEED (`students.ts` ghi Case thật cho lượt chưa chốt), logic máy chủ đúng. Seed nay ghi Case tạm (`tam: true`) + phép kiểm "seed không lượt chốt SOS sai" (`prN134`) | `seed/students.ts` · `seed/build.ts` · `seed/journeys.ts` · `tests/prN134.tests.ts` |

### Thao tác trước → sau
| Thao tác | Trước | Sau | Lý do |
|---|---|---|---|
| Chọn chi nhánh ở Speaking CN khác | chỉ CN đang có bài | mọi CN khác + số việc | L45 |
| Xem tên / SĐT PH (hồ sơ HV, panel, bảng TVV/CX) | có | ẩn | L42 (tạm, cờ `HIEN_PH`) |
| Nhập tên / quan hệ / SĐT PH (Sửa thông tin HV, Sửa cả lớp) | có ô (không bắt buộc) | không ô | L42 |
| Gọi PH (nút Gọi ở Case, panel một em; số bấm được ở thẻ CX) | có | ẩn | L42 |
| Mọi thao tác khác | — | giữ nguyên | |

### Tốc độ + compute
- L45: **0 request thêm**, 0 câu thêm (câu tên chi nhánh đã có, nay chạy cả khi chưa có bài — chỉ khi mở "Speaking CN khác").
- L42: form TVV ở Phối hợp **bớt 1 GET** `/y-thuc/bao-ph/:id` mỗi lần mở (chỉ để đọc SĐT PH). Route giữ: panel Trao đổi với PH + "Xem đủ" (`BangLan`) vẫn gọi.
- L41: sắp trong bộ nhớ thay `ORDER BY` — cùng số câu.

### Ghi chú
- `ponytail:` không có.
- Dữ liệu PH vẫn trong JSON trả về (chỉ ẩn ở web) — ẩn tạm, bật lại không cần sửa máy chủ.
