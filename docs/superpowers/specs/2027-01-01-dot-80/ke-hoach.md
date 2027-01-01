# Đợt 80 · Mười ba câu sau bấm thử (N596), 01/01/2027

**XONG, vào main 01/01/2027 cùng 78e (#3741, `7c669baf0`), 12.133 phép, không migrate, chưa deploy.** PTA rà và quyết:
- Panel mở từ số quá hạn ở Bảng vận hành cũng ghi "PA, bài".
- Giữ: cột SĐT HV lớp Fast Track nằm ở "Cột trống"; đề xuất Target phải bấm Gửi hoặc Enter; số chờ duyệt ở nút Nhắc việc là toàn bộ thẻ đang chờ.
- Phép cũ OV10b-6 đổi theo câu 15: SĐT HV ghi được khi thêm HV, liên hệ phụ huynh vẫn không.
- Biết trước: tin đẩy ra điện thoại khi chỉ nhận một lớp có thể thiếu phần phiếu bàn giao (chuông trong app đủ).

Nền: main sau Đợt 79. Hai phần chạy cùng lúc, mỗi phần một worktree, KHÔNG push, không mở PR, không `npm run check` đầy đủ. PTA rà, ghép, kiểm đầy đủ một lần, một PR.

| Phần | Câu | Model | Nhánh |
|---|---|---|---|
| 80a · Công việc, chuông, tuyến, vi phạm | 1, 4, 7, 8, 14, 16, 17 | Opus bản mới nhất · high (phương án B: Sonnet · high, trừ câu 17) | `claude/dot-80a-cong-viec` |
| 80b · Hồ sơ, báo cáo, phân tích, dán Excel | 5, 9, 10, 11, 12, 15 | Opus bản mới nhất · high (phương án B: Sonnet · high, trừ câu 15) | `claude/dot-80b-ho-so` |

Không làm: câu 2 (N583), 3 (N312), 6 (lời chủ SP 09/12, Hoàn tác đã lo từ Đợt 79), 13 (N384, N386 ③). Câu 18 giữ nguyên. Lưới chấm (78e) làm riêng, hai phiên này không đụng `web/src/modules/cham/`, `web/src/modules/fasttrack/ScoreEntry.tsx`.

## 80a

| Câu | Nay | Cần | Chỗ sửa |
|---|---|---|---|
| 1 | Nút Nhắc việc đếm quá hạn + hôm nay + thẻ duyệt; menu đếm quá hạn + còn tối đa 2 ngày | Số trên nút = đúng số ở menu, cùng một hàm đếm (N148). Chờ duyệt có số riêng cạnh đó, không cộng chung. Số từng mục trong khung giữ nguyên | `shared/domain/chuong.ts` (`chiaNhacViec`), `web/src/modules/platform/NhacViec.tsx` |
| 4 | Hoàn thành, Hoàn tác ở hồ sơ HV: số ở menu, nút Nhắc việc đứng yên khoảng một phút | Đổi ngay, như khi làm ở trang Công việc. Chỉ tải lại phần vừa đổi | `web/src/lib/viecCuaToi.ts`, `web/src/modules/students/DauHoSo.tsx` |
| 7 | "Xem thêm" mỗi lần 10 dòng | Lần đầu 10, từ lần hai 50 | `web/src/modules/congViec/DanhSachViec.tsx` |
| 8 | GVCN mới mở SOS đỏ vì bước của người khác trễ, không thấy phải làm gì | Trong khung việc, chỗ thanh "Bạn cần làm": không có việc của mình thì ghi "Chờ {tên}", bấm mở bước đó nếu có quyền. KHÔNG thêm chữ hay dòng ở danh sách (N585 ý 1, 2) | thanh "Bạn cần làm" trong khung việc SOS |
| 14 | Một kết quả ba tên: "Chỉ nhắc nhở", "Không nâng bậc VP", "RP 1.1" | Mọi nhãn kết quả ghi "Không nâng bậc VP" (`TEN_KHONG_NANG`). Câu Mô tả gửi TVV giữ "Chỉ nhắc nhở, không report" (N524 ②). Cờ cũ `violations.chi_nhac` là chuyện khác, không đổi dữ liệu. Bậc hiện tại của HV vẫn hiện ở chỗ nói về bậc | `shared/domain/tenViecDu.ts`, màn Ý thức, Tuyến, Lịch sử |
| 16 | Tin "Bạn nhận lớp …" không nói phiếu bàn giao | Thêm "phải viết n phiếu bàn giao, hạn dd/mm/yy" khi có; không có thì thôi. Cả tin gom của người nghỉ | `server/src/cases/owner.ts` (`phan_cong_moi`), `server/src/platform/tinNghi.ts` |
| 17 | GVCN lớp mới mở việc chính Chuyển lớp: Tuyến trả 404 vì không xem được lớp cũ | GVCN ĐANG phụ trách lớp đến của chính lần chuyển đó xem bản rút gọn `tienTrinh` (tên bước, người, hạn, trạng thái); không nội dung, không link, không theo dõi, bình luận, tệp. Hết là GVCN thì hết xem. Chỉ đường đọc `xemTuyen` | `server/src/yThuc/tuyen.ts` (~1225) |

Câu M (K19): C3, D1, F3, H1. Phép kiểm câu 17: GVCN lớp đến được, GVCN lớp khác, GV bộ môn, GVCN cũ của lớp đến, GVCN chi nhánh khác thì 404; gói trả về không có chữ nhận xét, SĐT, link.

## 80b

| Câu | Nay | Cần | Chỗ sửa |
|---|---|---|---|
| 5 | Có nhận xét, chưa chọn mức: tính đủ mà ghi "Thiếu mức" | Bỏ chữ "Thiếu mức" ở dòng HV. Khối "Đã viết, còn trống" trong chỗ viết giữ (Đợt 65b câu 13). Cách tính đủ giữ nguyên | `shared/domain/baoCaoPh.ts` (`thieuBc`) và nơi dùng |
| 9 | Đổi "Đạt từ" làm số HV SOS đổi, không báo; không chỗ nào của lớp ghi mức | Thông tin lớp thường có dòng "Đạt từ 70 %" (chỉ đọc). Ở chỗ đổi mức, trước khi lưu hiện "sẽ thêm n HV SOS" hoặc "sẽ bớt n HV SOS", tính ở máy chủ theo đúng phạm vi áp (lớp mở sau thì 0) | Thông tin lớp, `web/src/modules/platform/CatalogAdmin.tsx`, `KyVongNguongAdmin.tsx` và đường API của chúng |
| 10 | Cùng một GV: 28, 32, 57 | Không đổi cách đếm. Tổng quan và tab Việc ghi "28 việc"; dải "Đúng hạn trong kỳ" và Bảng vận hành ghi đơn vị "PA, bài" ngay ở nhãn cột, không thêm câu chú thích | `HoSoGiaoVienPage.tsx`, `BangVanHanh.tsx` |
| 11 | GVCN bấm Target mở panel đề xuất | Hộp nhỏ ngay dưới số: số mới + lý do + Gửi, cùng hộp người có quyền đang dùng; đường gửi, người duyệt, luật lý do của đề xuất giữ nguyên (N586). Đang chờ: cạnh số ghi "chờ duyệt 6.0", bấm vào thu hồi được như đường cũ | `web/src/modules/students/hoSo/SuaTarget.tsx`, `server/src/duyet/deXuatSua.ts` |
| 12 | Phân tích SOS có S1, S2, S3, không có Đạt | Thêm ô và cột "Đạt", cùng mẫu số với S1 S2 S3; bấm ra danh sách như các ô kia; Excel cùng cột. Bản V2 từng bỏ cột này, lời mới của chủ SP thắng | `web/src/modules/phanTich/TongHopTestSos.tsx`, `server/src/phanTich/tongHop.ts` |
| 15 | Dán "+ Học viên" không có cột SĐT HV | Thêm cột SĐT HV vào bảng dán và lưới nhập, chỉ cho người đang được nhập liên hệ ở Sửa cả lớp; máy chủ kiểm quyền và định dạng như Sửa cả lớp; không ghi SĐT vào nhật ký hay tin chuông ngoài cách đang có | `shared/domain/danBang.ts` (`cotDanThem`), `server/src/classes/intake.ts`, `IntakePanel.tsx` |

Câu M (K19): A4, C3, F3, H1. Phép kiểm câu 15: người không có quyền gửi thẳng SĐT qua API thì bị bỏ hoặc từ chối đúng cách Sửa cả lớp đang làm.

## Chung cho hai phần

- Đọc `CLAUDE.md`, N596 ở `plan.md`, mục của mình ở trên. Gọi `karpathy-guidelines`; câu có giao diện thì gọi `thiet-ke` (loại A, sửa nhỏ, theo mẫu sẵn có, không vẽ lại màn).
- Phép kiểm đỏ trước, sửa sau. Chỉ chạy phép kiểm liên quan, `npm run typecheck`, các `kiem-*`. Bộ liên quan chạy song song theo cụm.
- Chữ mới vào `shared/i18n/en/dot80a.ts` hoặc `dot80b.ts`; phép kiểm vào `prDot80a.tests.ts` hoặc `prDot80b.tests.ts`.
- Tốc độ: số câu SQL, số request của `/my-work`, hồ sơ HV, Phân tích không tăng; nếu buộc phải tăng thì ghi số đo.
- Ảnh 1440 nền tối, dữ liệu demo, ở scratchpad hoặc `docs/anh/dot-80x/` (không commit). Không migrate. Thấy khuyến nghị trái luật ở 1.6 thì dừng câu đó và báo PTA.
- Xong: viết `ban-giao-80a.md` / `ban-giao-80b.md` cùng thư mục (bảng câu, gốc, cách sửa, phép kiểm; bảng K19; tốc độ; "Để bấm thử cuối"), commit, báo PTA tên nhánh và đường dẫn ảnh.
