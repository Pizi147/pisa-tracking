# N225 — Đổi người chấm bài đã thi (bản thiết kế ngắn)

**Trạng thái:** chủ SP chọn cách 1 (15/12 tối); chủ SP DUYỆT 17/12 khuya (plan.md N244). Lời gốc: `plan.md` ("ĐỔI NGƯỜI CHẤM BÀI ĐÃ THI").

## Ý định

Đổi GV giữa tuần ("Ngay hôm nay") thì bài đã thi trong tuần đó vẫn là việc của GV cũ (N71 Q2: người lúc thi = thứ Hai tuần thi).
Máy không biết ngày thi thật trong tuần, nên có lúc giao nhầm (ca lớp BC FT 58, 11/12). Quản lý quên đổi GV sớm thì cũng rơi vào ca này.
Chủ SP muốn đổi người chấm ngay trên việc chấm, không phải chờ hay sửa phân công.

## Mục tiêu · Không làm · Phản mục tiêu

- **Mục tiêu:** trên việc chấm, đổi người chấm các bài **đã thi chưa chấm** giữa **GV lúc thi** và **GV đang dạy môn đó** của lớp, có Hoàn tác.
- **Không làm:** chuyển cho GV bất kỳ (cách 2, bỏ: phải mở quyền xem lớp + nhập điểm cho người ngoài lớp) · lùi ngày Đổi GV (cách 3, bỏ: không cứu được khi phát hiện muộn) ·
  đổi hạn chấm · đụng chấm chéo Speaking / Writing.
- **Phản mục tiêu:** bài tồn đứng tên hai người, hoặc không ai · người ngoài lớp được mở quyền · mỗi lượt tải thêm nhiều câu.

## Ràng buộc đã kiểm

- Đổi GV chỉ cho "Ngay hôm nay" hoặc một tuần sau (`server/src/classes/phanCongGv.ts` `ngayHieuLuc`).
- Người giữ một ô đều đi qua một chỗ tính: `nguoiGiuO` / `oCuaToi` / `laNguoiGiuO` (`server/src/worklist/scoreDebt.ts`). Công việc, Nợ điểm, Lịch Test, sổ nghĩa vụ,
  quyền nhập của GV cũ (`permissions.ts` `giuODangGhi`) đều gọi qua đây.
- GV đang dạy môn đã nhập được mọi ô của lớp × môn (`permissions.ts` `hasAssignment`) → cách 1 **không mở quyền mới**. GV lúc thi nhập được ô mình giữ qua `giuODangGhi`.

## Thiết kế

**Luật (N225):** ô đã thi (tuần thi ≤ hôm nay) chưa có điểm, thuộc một lớp × môn mà GV lúc thi ≠ GV đang dạy, thì chọn được người chấm là một trong hai người đó.
Mặc định vẫn theo N71 Q2 (GV lúc thi).

- **Đơn vị chuyển:** mọi bài chưa chấm của **lớp × môn × tuần thi** một lần. Không chuyển từng em (PTA chốt: đúng cách GV nhìn việc, ít bấm).
- **Lưu:** một bảng nhỏ, khoá (lớp, môn, tuần thi), nghĩa là "nhóm bài này theo GV đang dạy". Không có dòng = luật N71 Q2 như cũ. Trả về GV lúc thi = xoá dòng.
  `nguoiGiuO` có dòng thì trả người đang dạy hôm nay. Chỉ đọc bảng ở nhánh "GV lúc thi ≠ GV đang dạy", nên đa số ô không tốn câu thêm.
- **Đổi GV thêm lần nữa:** nhóm bài đã chuyển đi theo GV mới nhất ("bài tồn theo người đang dạy"), không kẹt ở người giữa (PTA chốt).
- **Người nhận nghỉ / mất vai ở chi nhánh:** như N69 P1-1, bài về người đang hiệu lực; không có ai thì "Chưa có người".
- **Ai bấm được** (máy chủ ép): người đang giữ nhóm bài đó, hoặc quản lý chi nhánh của lớp (Head, GĐCN, QT). CX và người khác chỉ thấy tên (N52: CX không sửa học thuật — PTA sửa 17/12 theo [XM] PR-32).
- **Giao diện:** khối Phụ trách · Hạn đầu panel việc chấm (`KhoiDauCham` → `KhoiPtHan`, `web/src/modules/congViec/PanelNhapDiemTuan.tsx`).
  Có lựa chọn thì tên người phụ trách thành **ô bấm ▾**, như ô Phụ trách của việc giao tay (`KhoiGiaoViec.tsx`, TUYEN-1).
  Bấm mở hộp nhỏ, hai lựa chọn có nhãn: "{GV lúc thi} · GV lúc thi" và "{GV đang dạy} · GV đang dạy môn {môn}". Chọn là lưu, toast có Hoàn tác.
  Việc chấm gồm nhiều môn mà người giữ mỗi môn khác nhau: hộp chia theo môn. Không có lựa chọn (chưa thi, cùng một người, chấm chéo, lớp chưa có GV môn) thì tên là chữ trơn.
  Thêm ô theo mẫu sẵn có, nên không cần mockup (`plan.md` 1.3b).
- **Sau khi đổi:** việc rời Công việc người cũ, vào Công việc người mới. Nợ điểm, Lịch Test, badge, Tổng quan, sổ nghĩa vụ đi theo (cùng hàm).
  Hạn chấm giữ nguyên. Số trễ tính cho người đang giữ (chủ SP đã xem khi chọn cách 1). GV cũ hết quyền nhập các ô đã chuyển (`giuODangGhi` theo người giữ).
- **Chuông:** báo người nhận "{người bấm} chuyển {n} bài {kỳ} · {môn} lớp {lớp} cho bạn chấm". Người bấm không phải người đang giữ (quản lý bấm) thì báo cả người bị chuyển đi.
  Tối đa hai chuông.
- **Nhật ký:** ghi người bấm, nhóm bài, từ ai sang ai; Hoàn tác cũng ghi.

## Tốc độ + compute

- Đọc: thêm tối đa một câu mỗi lượt, chỉ khi có ô ở nhánh "GV lúc thi ≠ GV đang dạy". Nhớ theo request, quên khi ghi bảng này.
- Ghi: một POST (đổi) + một POST (Hoàn tác), trả lại việc chấm vừa đổi, không tải lại cả Công việc. Thêm trần câu + dòng ở `server/src/tests/tocDoDuong.ts`.
  Đo `/my-work` trước / sau.

## Để người làm tự quyết

Tên bảng + migrate · đường API · cách khoá W1 / W2 của lớp thường (phân công `writing` phủ `writing1` / `writing2`) · có bỏ lớp khỏi `phanCongCu` của GV cũ khi hết ô còn giữ không.

## Chia việc

Một PR (máy chủ + ô bấm). Phép kiểm theo `docs/pta/cau-hoi-logic.md`, nhóm Công việc / quyền / chuông / migrate. Ít nhất các ca:
đổi qua lại hai chiều · Hoàn tác · ô đã có điểm không đổi · chấm chéo không có ô bấm · người thứ ba bị chặn (403) · GV cũ hết quyền nhập sau khi đổi ·
đổi GV lần hai · người nhận mất vai. Bấm thử theo vai: GV cũ, GV mới, Head, QT, CX. Chạy `/security-review` vì đụng quyền.
Deploy cần migrate.
