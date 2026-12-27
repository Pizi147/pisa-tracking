# Đợt 55 · Các ý chủ SP trả lời 27/12 (N522)

> Luật: N522 ở `plan.md`. Skill: `karpathy-guidelines`, `ponytail`, `superpowers:test-driven-development`; Việc 1 đụng chữ trên màn thì thêm `thiet-ke`. Tìm theo tên hàm, số dòng có thể lệch.

| | 55a | 55b |
|---|---|---|
| Nhánh | `phong/dot-55a-tra-loi` | `phong/dot-55b-so-nghia-vu` |
| Việc | 1 đến 4 | 5 |
| Migrate | không | **có**, dọn dòng thừa |
| Quyền | **có** (Việc 2, 3) → `/security-review` | không |
| Model · effort | Opus 5.6 · high (B: Sonnet 5.6 · xhigh) | Opus 5.6 · high (B: Sonnet 5.6 · xhigh) |
| Không chạy cùng | phiếu đụng `mywork.ts`, `dongHocVien.ts`, `BangSosLop.tsx` | 42d-1 (chung `migrate.ts`): mở sau khi 42d-1 vào main |

## 55a

### Việc 1 · "Tái diễn SOS"
- `shared/domain/soSos.ts`, `web/src/modules/yThuc/BangSosLop.tsx`. HV từng SOS, sau đó có ít nhất một MT **đủ điểm và không SOS**, rồi SOS lại: cột So với đợt trước ghi **"Tái diễn SOS"**, không so với đợt cũ, không ra Tiến bộ / Không tiến bộ / Nặng hơn. MT huỷ, Đầu vào, MT còn thiếu điểm không tính là "đã hết SOS".
- Nhãn dùng chung ở `NHAN_SO_SOS`, có bản tiếng Anh. Chỗ nào khác tự so hai đợt SOS thì cùng một hàm (grep `soDotSos`, `NHAN_SO_SOS`; Phân tích SOS có cột riêng thì chỉ báo [XM], không tự đổi số).
- Phép đỏ trước: SOS2, không SOS, SOS1 → Tái diễn SOS · SOS2, thiếu điểm, SOS1 → so như nay · SOS2, SOS1 → Tiến bộ như nay.

### Việc 2 · BPXL xem được điểm
- Sửa N57, N77 phần "không điểm". BPXL **chỉ xem**: điểm MT / Test, Overall, kỳ vọng, điểm từng kỹ năng, kết quả thi thật, ở mọi màn BPXL đang mở được và ở Phân tích SOS. Phạm vi HV, lớp giữ như nay.
- **Giữ:** BPXL không sửa điểm (N57); không đụng cờ `diem` nào đang quyết định quyền SỬA (`laBpxlXepLich`): tách xem và sửa.
- **Chưa mở, chờ chủ SP trả lời:** Case, PA, Ý thức (N57, N63 ⑤). Đường API đang lỡ trả Case cho BPXL (Lịch thi, 40c-2) thì chặn riêng phần Case; phần điểm để nguyên.
- Bảng trong mô tả PR: màn · trước · sau. Phép kiểm: BPXL đọc được điểm; `PATCH` / `POST` điểm vẫn 403; Case, PA, Ý thức vẫn không có.

### Việc 3 · Người kiêm Head và CX
- `server/src/worklist/mywork.ts` (`nhinNhuQl`, `boVaiCx`, `viecQuetCua` và `myWork` phải cùng nhánh), `web/src/modules/congViec`. Người có vai Head (hoặc GĐCN kiêm Head) và CX: Công việc › Tất cả hiện việc học thuật của GV trong chi nhánh mình làm Head, như Head thường. CX không kiêm Head: giữ như nay (luật CX 03/12).
- Số ở tab, chuông, Tổng quan, cột việc ở Hồ sơ Lớp phải khớp nhau. So trên bản chép: mọi tài khoản không kiêm hai vai thì không lệch một dòng.

### Việc 4 · Chấm bù Final khi HV đã học tiếp
- HV **đã có điểm bài sau** (bài cùng loại hoặc MT / Test của lớp kế, ngày thi muộn hơn) thì lưu điểm Final cũ chỉ ghi điểm: không sinh Case, bổ trợ, việc Trao đổi với PH. Chưa có điểm bài sau: như nay.
- Case, việc đã sinh từ trước giữ nguyên. Sửa điểm Final đã có cũng theo luật này, không đóng thứ đang mở.
- Phép đỏ trước cho cả hai ca; đếm lại trên bản chép (24 lượt chấm muộn đã ghi ở 41a).

## 55b

### Việc 5 · Sổ nghĩa vụ còn dòng của MT đã xoá
- **Gốc:** Hoàn tác Lộ trình mới xoá MT mà không xoá dòng của chúng ở sổ (`server/src/phanTich/soNghiaVu.ts`). SQLite dùng lại số thứ tự nên dòng thừa có thể gắn sang bài của HV khác. Tìm MỌI đường xoá MT, sửa ở chỗ chung.
- **Dọn:** migrate `server/src/migrate/prDot55b.ts` xoá đúng các dòng trỏ tới MT không còn. Trước khi xoá chép các dòng đó sang bảng lưu để lùi được. Chạy hai lần: lần hai không áp gì.
- Thử trên bản chép `mig.sqlite` (chép ra scratchpad, bản gốc chỉ đọc): bản 25/12 có 315 dòng, 32 HV. Bảng trước / sau của Phân tích đúng hạn, trễ theo GV; không dòng nào của MT còn sống bị mất.
- Lên bản chính cùng lần deploy kế, khi chủ SP bảo.
