# Bàn giao Đợt 55a (nhánh `phong/dot-55a-tra-loi`)

## Trạng thái
Xong Việc 1, 3, 4 (Việc 2 bỏ). Không migrate, không đụng tệp của 42d-2, 43b-1, 55b. Rà bảo mật Việc 3: không lỗ hổng mức cao, trung bình. Rà gọn mã: không cắt gì, không chú thích `ponytail:`.
Ảnh trước / sau (1440, tối, dữ liệu mẫu): `docs/anh/dot-55a/` trong worktree của nhánh, không commit.

| Việc | Làm gì | Tệp chính |
|---|---|---|
| 1 | HV từng SOS, có MT đủ điểm không SOS, rồi SOS lại: cột So với đợt trước ghi "Tái diễn SOS" | `shared/domain/soSos.ts`, `BangSosLop.tsx` |
| 3 | Người vừa Head vừa CX thấy việc học thuật ở chi nhánh mình làm Head (Công việc, Tổng quan, Hồ sơ Lớp) | `permissions.ts` (`laHeadCua`), `mywork.ts`, `viecTheoEm.ts` |
| 4 | HV đã có điểm bài sau: lưu điểm Final cũ chỉ ghi điểm, không sinh, không đóng Case, bổ trợ, việc PH | `normal/regular.ts` (`daHocTiep`) |

## Số đo trên bản chép (nền `df43e5f10` so với nhánh)
- Mọi tài khoản đang có: 261 danh sách (Của tôi, Tất cả, Hồ sơ Lớp mẫu), 17.351 dòng, lệch 0.
- Bản chép không có ai vừa Head vừa CX nên thử bằng cách thêm vai CX cho hai Head rồi cuộn lại. Head thứ nhất: việc học thuật 378, thêm CX vẫn 378 (nền còn 19). Head thứ hai: 488 còn 481 (nền còn 22); 7 việc thiếu ở chi nhánh người đó chỉ là GV, xem [XM] 1. Hồ sơ 6 lớp mỗi chi nhánh: trùng Head thường.
- Final: 206 lượt có điểm, 95 lượt HV đã có điểm bài sau. Lưu lại 95 lượt đó: nền sinh thêm ở 26 lượt, nhánh 0. 60 lượt HV chưa có bài sau: hai bản như nhau (12). Theo ngày nhập điểm thì chưa lượt nào vào muộn hơn bài sau, nên không dựng lại được con số 24 của 41a (không rõ cách đếm).

| Câu SQL (giữa / cao nhất) | Trước | Sau |
|---|---|---|
| Head: Công việc › Tất cả | 103 / 105 | 103 / 105 |
| Head: việc theo HV của lớp | 95 / 97 | 95 / 97 |
| Bảng HV của lớp | 31 / 34 | 31 / 34 |
| Head kiêm CX: Tất cả | 132 / 134 | 133 / 135 |
| Head kiêm CX: việc theo HV của lớp | 97 / 99 | 95 / 97 |
| Lưu điểm Final | 73 / 83 | 74 / 84 |

Thời gian hai bản ngang nhau, lệch trong mức dao động giữa các lần đo.

## [XM]
1. Người kiêm Head và CX ở chi nhánh mình chỉ là GV: vẫn theo luật CX cũ, không thấy việc học thuật của người khác (kế hoạch ghi "trong chi nhánh mình làm Head"). Đề xuất giữ.
2. GĐCN kiêm CX, Quản trị kiêm CX: vẫn ẩn việc học thuật ở Công việc › Tất cả. Bản chép 25/12 không có ai vừa Head vừa CX, chỉ có một GĐCN kiêm CX, nên hôm nay chưa ai thấy khác. Đề xuất cho GĐCN kiêm CX thấy như GĐCN thường, sửa một chỗ ở `laHeadCua`.
3. MT0 không tính là "đã học tiếp" (là bài đầu vào). Đề xuất giữ.
4. Progress thi bù muộn hơn Final trong cùng khoá không tính là bài sau. Đề xuất giữ.
5. "Đủ điểm" = kết quả không còn tạm, kể cả ô chờ quá 30 ngày; giống khối "Không SOS". Đề xuất giữ.
6. "Tái diễn SOS" dùng màu đỏ như "Nặng hơn". Đề xuất giữ.
7. Phân tích SOS có cách so riêng (`COT_SO_TRUOC`, `NHOM_SO_TRUOC`), chưa đổi số. Đề xuất để đợt sau nếu cần.
8. Bổ trợ sinh khi chốt hoặc sửa đường ra (`lenhChuyen.ts`) giữ như cũ; luật mới chỉ chạy khi lưu, sửa, huỷ điểm Final. Đề xuất giữ.

## Để bấm thử cuối
- Head, GVCN: Hồ sơ Lớp Fast Track › Tình hình học tập - SOS, HV có SOS → đạt → SOS: dòng ghi "Tái diễn SOS", mở mũi đầu dòng thấy đợt cũ, vạch đỏ.
- Người kiêm Head và CX: Công việc › Tất cả có Chấm Test, Case của GV chi nhánh mình; chi nhánh khác không có. Số ở Tổng quan, đầu Hồ sơ Lớp, Công việc khớp nhau.
- CX thuần, GV kiêm CX: Công việc › Tất cả như trước.
- GV: HV đã sang lớp mới và có điểm ở đó, chấm nốt Final lớp cũ: điểm lưu, không có Case, bổ trợ, việc báo PH mới. HV chưa có điểm bài sau: vẫn sinh như trước.
