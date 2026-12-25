# Đợt 34 · Sửa sau khi rà (PR 3515)

Rà ngày 25/12 trên `cba274194`: bốn người rà, một người kiểm lại từng ý, mọi ý dưới đây đã được xác nhận trên mã. Sửa **ngay trên nhánh `claude/dot-34-nut-hoi`** (PR 3515 đang mở), không mở PR mới.
Model: Opus 5.6 · medium, phương án B Sonnet 5.6 · high. Không migrate dữ liệu, không đổi bố cục.
Skill: `karpathy-guidelines`, `ponytail` full. Mỗi lỗi máy chủ: viết phép kiểm đỏ trước, sửa, rồi xanh.

## A · Phải xong mới gộp

**A1 · Hoàn tác không trả lời mời nhận Case** (`server/src/cases/owner.ts:687`)
- Thấy: GV B đang được mời nhận Case. Quản trị gỡ vai (hoặc xoá tài khoản) B, có ai đó mở web, rồi Quản trị bấm Hoàn tác / Khôi phục trong 15 phút. Lời mời và chuông đã sang GVCN và ở luôn đó. Trái N69 ② và K5.
- Do: dòng 687 gọi `boNguoiNhan` mà không ghi vào `kq.ds`, nên `traLaiViecNguoiNghi` (~726) không có gì để trả.
- Sửa: trước khi rút, ghi dòng cũ (`loai`, `nguoi_moi`, `han_moi`) vào `kq.ds` với loại `'n'`. Lúc trả: Case vẫn của GV cũ và chưa ai nhận / Tiếp tục / Dừng hẳn thì đặt lại đúng dòng cũ, gỡ chuông của người được mời thay (`goChuongNhanCu`), báo lại người cũ. `xoaTaiKhoan.ts:378` đang chỉ lọc `'g'`, phải lọc cả `'n'`.
- Hộp hỏi ở `accounts.ts:471-473` không đếm Case loại này: đếm thêm để Quản trị được báo trước.
- Phép: thêm vào `d34-6` hai ca. ① có một lượt `quet()` giữa nghi và ve. ② người nhận ghi sẵn không phải người theo luật của lớp (Head chọn tay). Xong thì bỏ [XM-3] ở `ban-giao-dot-34.md`.

**A2 · Nút "?" của GV: xoá Case tạo nhầm** (`shared/huongDan/gv.ts:171`)
- Đang ghi "nút Đề nghị Head xoá Case … Head duyệt thì Case mới xoá". Case GV tự tạo, chưa có PA quy chế thì nút là **Xoá Case** và xoá ngay (`cases.ts:1481-1495`, `CasePanel.tsx:931`).
- Ghi: "Tạo nhầm: Xoá Case ở cuối Case, có Hoàn tác. Case do máy tạo hoặc có PA theo quy chế thì nút là Đề nghị Head xoá Case, Head duyệt mới xoá." Cả bản Anh.

**A3 · Nút "?" của TVV, CX: số để gọi PH** (`tvv.ts:48, 153, 484`, `cx.ts:33, 101`)
- Đang ghi "Gọi PH: số ở hồ sơ HV, nút Liên hệ". Hộp đó chỉ có số của HV (`shared/domain/lienHe.ts:9`, `HIEN_PH = false`).
- Bỏ câu chỉ chỗ lấy số; bước một chỉ còn "Gọi PH, ghi Kết quả / ghi chú". Cả bản Anh.

## B · Sửa cùng lượt (lỗi nhỏ của PR, hoặc đúng phạm vi ý 2)

| Mã | Chỗ | Thấy | Sửa |
|---|---|---|---|
| B1 | `owner.ts:247` | HV Tạm dừng rồi Quay lại ở lớp mà người đúng luật chính là chủ Case (GVCN, không đứng ô môn): Case vẫn mời GV lớp cũ | `ve = rows.filter((r) => r.cho && (moi(r) === r.owner_user_id \|\| (r.con_day && r.chu_con_vai)) && !ds.some((x) => x.id === r.id))` |
| B2 | `owner.ts:265` | Quay lại học: Case Writing mời GV Reading của lớp mới dù lớp có GV Writing | người hẹn trước chỉ được giữ khi dạy đúng kỹ năng của Case, hoặc lớp không có GV kỹ năng đó; người Head chọn tay thì giữ |
| B3 | `server/src/students/students.ts:397` | GV được mời hết vai lúc HV Tạm dừng; HV quay lại thì Case vẫn mời người đó | sau `khoiPhucCaseRac`, gỡ người nhận không còn vai ở chi nhánh của HV |
| B4 | `server/src/platform/doiMonCt.ts:175` | gộp môn làm mất lời mời dù GV đó vẫn dạy lớp ở môn mới | thêm vào phép lọc `!x.them.some((t) => t.userId === r.user_id)` |
| B5 | `server/src/migrate.ts:642-710` | nâng cấp bản sao lưu cũ (trước 02/12) dừng giữa chừng: `no such column: h.nguoi_moi` | đưa `migratePrChoChuyen` lên trước dòng 642 |
| B6 | `web/src/modules/congViec/HoTroHocVienTab.tsx:1031` | đang lọc nhanh hoặc lọc lớp: số "Khớp" mất dù màn không còn dòng nào | `trongTab.some((x) => laViecChamCheo(x) && khopLocNhanh(x, loc, homNay))` |
| B7 | `web/src/ui/HopNeo.tsx:38` | đổi người viết Báo cáo PH: bấm "Người khác…" hoặc gõ chữ thì hộp vẫn nhảy lên / xuống | có `ngayDuoi` thì giữ phía đã chọn lúc mở, thiếu chỗ thì cuộn trong hộp |
| B8 | `web/src/modules/platform/CatalogAdmin.tsx:141` | bốn cột số không bằng nhau (K9), tên KET xuống hai dòng, bản Anh lòi chữ ở 1440 và 1400 | cột `[15.5, 12.5, 10.5, 10.5, 30, 10.5, 10.5]`; rút chữ Anh ("continuous" → "ongoing", "week" → "wk"); đo lại 1280, 1400, 1440 cả hai tiếng |

Hạn Kết quả họp (`shared/domain/sos.ts:213`): lên bản sau 28/12 thì việc giao thứ Hai, thứ Ba dài thêm 1–2 ngày. PTA chấp nhận vì chỉ nới hạn, **không sửa**.

## C · Chữ hướng dẫn còn sai (VI và EN)

PR này sinh ra để nút "?" đúng với màn, nên sửa hết trong một lượt. Mỗi dòng: mở đúng tệp web nêu cạnh để đối chiếu trước khi viết.

| Mã | Chỗ | Sửa thành |
|---|---|---|
| C1 | `ql.ts:286` | trả lại cách **Thi lại**: Kế hoạch Test › Xếp nhiều MT… › ở dòng HV chọn lượt đã đủ điểm › Thi lại, điểm cũ giữ ở Lịch sử (`NganXepLichMt.tsx:398, 446-484`). Gỡ `'Thi lại'` khỏi `CU_D34` (`prHd.tests.ts:549`) |
| C2 | `gv.ts:126` | thêm lại "Case đã có mô tả: Giữ mô tả đang có" (`CasePanel.tsx:854`). Gỡ chữ này khỏi `CU_D34` |
| C3 | `gv.ts:248, 662` | việc GVCN meeting do máy sinh: "⋯ rồi **Đề nghị bỏ…**, Head duyệt" (`BangPhoiHop.tsx:416-423`) |
| C4 | `tvv.ts:87, 492` | "Bỏ việc… (việc theo quy chế: Đề nghị bỏ…, Head duyệt)" |
| C5 | `gv.ts:261, 393, 396, 689, 698` | bỏ Chèn câu đã ghi, Hoàn tác chèn, Chèn cho n HV, Bạn đã ghi tháng này (gỡ khỏi web từ N204) |
| C6 | `gv.ts:651-654` | bỏ mục "Ghi nhiều HV một lưới" (màn đã gỡ, N266, N374) |
| C7 | `tvv.ts:73` | Xếp lịch họp, Kết quả họp nằm ở mục **Phối hợp SOS** |
| C8 | `ql.ts:458, 460, 462` | Tổng quan theo màn: ba ô Người quá hạn · Chờ duyệt (mở panel tại trang) · HV SOS cần chú ý; Lớp cần chú ý có Case chưa PA · Điểm thiếu · Meeting · SOS 2–3 (`TongQuanVai.tsx:232, 299-309, 418-436`) |
| C9 | `cx.ts:24, 25, 84, 87` | Tổng quan CX: HV SOS 2–3 · Meeting chờ kết quả · Chưa chốt bước tiếp, HV cần chú ý, Tình hình (`TongQuanVai.tsx:556-590`) |
| C10 | `admin.ts:48` | theo `admin.ts:226-228`: ô Điểm chưa đủ, Lớp cần chú ý, Tình hình; giữ câu Lịch tuần |
| C11 | `ql.ts:520, 522`, `tvv.ts:294, 310`, `gv.ts:603` | khối đầu hồ sơ HV tên **Cần chú ý**; `ql.ts:520` chỉ sang dải Chờ bạn duyệt. Hồ sơ lớp thì **Việc cần làm** vẫn đúng |
| C12 | `tvv.ts:294, 571`, `gv.ts:735`, `ql.ts:747` | bước tiếp sau thi: **Lộ trình mới · Học tiếp · Kết thúc**; `tvv.ts:293-294`: Kết quả thi thật nằm trong ⋯, Không thi là ô tích cạnh Ngày thi |
| C13 | `tvv.ts:498` | bỏ "Chọn Ngày", form chỉ có Nội dung |
| C14 | `ql.ts:319, 397` | phân công người phụ trách Case: Hồ sơ & lộ trình › Phân công |
| C15 | `ql.ts:17, 447, 517` | Head xoá được HV trong phạm vi của mình và lớp trống; còn lại là của Quản trị |
| C16 | `gv.ts:414, 592, 165, 518, 572, 574, 671, 575`, `ql.ts:106, 487, 506, 523, 644, 694`, `tvv.ts:502`, `admin.ts:159` | tên nút đúng màn: Vắng → … · Việc cần làm · + Case · bỏ "Ghi nháp" · Tất cả · Lưu vi phạm · Thi thật · bỏ "Báo cáo PH ›" |
| C17 | `gv.ts:422, 305, 584`, `admin.ts:262` | "Lớp cũ còn mở: GVCN bấm **Quay lại học** ở đầu hồ sơ; lớp đã kết thúc: nhờ TVV hoặc Head"; `admin.ts:262` bỏ "chỉ xem" |
| C18 | `tvv.ts:559, 496, 572, 597, 308, 244`, `gv.ts:397, 504, 695, 490`, `cx.ts:78`, `ql.ts:134, 748` | bỏ chỗ các thẻ nói ngược nhau, lấy theo mã: Kết quả họp giao GĐCN → CX → Head; báo PH không chờ họp; TVV, Admin, Head đều xuất được Báo cáo PH; không có Lead TVV thì Head |
| C19 | `gd14.ts:20`, `hdV2b.ts:11`, `hd3Ql.ts:101`, `hdV3b.ts:145`, `pr73.ts:12` và mọi câu khác | "Overview" → "Home" (đúng tên trên thanh), cả 23 câu |
| C20 | `hd3Gv.ts:24`, `hdV3a.ts:147`, `hd5.ts:30` | "Core teacher meets student", "core teacher" |
| C21 | `shared/i18n/en/pr28.ts` | thêm khoá "Lead TVV trao đổi với PH", "GĐCN" |

## Xong nghĩa là

1. Phép mới của A1, B1–B5 đỏ trên mã cũ, xanh trên mã mới; 13 phép `d34` vẫn đạt.
2. `grep` không còn tên nút cũ nêu ở phần C; `HD-NHAN`, `HD-D34` xanh.
3. Gộp `origin/main` vào nhánh, `npm run check` EXIT 0 và mọi bước `kiem-*` sau phần máy chủ đều đạt (K20).
4. Đẩy lên đúng nhánh `claude/dot-34-nut-hoi`; mô tả PR thêm mục "Sửa sau khi rà" ba dòng; `ban-giao-dot-34.md` cập nhật. Commit và mô tả PR không có dòng ghi công. Không tự gộp.
