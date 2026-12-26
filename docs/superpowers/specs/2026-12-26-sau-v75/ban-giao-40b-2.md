# Bàn giao 40b, PR 2 (Việc 6 đến 8): Vi phạm bốn tầng

Nhánh `phong/dot-40b-2-khung`, xếp trên `phong/dot-40b-1-khoi-phuc` (9c86d57dd). Đề bài: `40b-vi-pham.md` mục 3. Bảng khung và thao tác trước → sau: `khop-khac.md`. Chưa chạy `npm run check` đầy đủ, chưa push, chưa mở PR.

## Đã làm

| Việc | Người dùng thấy gì |
|---|---|
| 6 · Vỏ bốn tầng, nút tại dòng | Hai hồ sơ dùng chung một bộ (`TangViPham.tsx`). Tầng nào, nút nào do hai hàm chung quyết: `tangCuaDong`, `nutLichSu` |
| 7 · Hồ sơ Lớp | Cần xử lý → Đang chờ → Bậc của HV (gập) → Lịch sử cả lớp. Khai cấp bậc ra thanh. GV lọc "Tôi ghi". Tìm HV không cần gõ dấu |
| 8 · Hồ sơ HV | Bậc → Cần xử lý → Đang chờ → Lịch sử. Có Chỉ ghi nhận tại chỗ. Head thấy "Gán TVV" khi HV chưa có TVV |

Kèm theo: đề xuất giữ bậc đang chờ Head ghi "Không nâng bậc VP" (trước ghi "Dự kiến RP 1.1" dù HV đã ở RP 1.1); nhãn kỹ năng vi phạm tách W1, W2 (N263); câu "3 vi phạm trong 2 tuần, phải xử lý" bỏ gạch ngang ở mọi nơi; hướng dẫn GV, TVV đổi theo tên tầng mới. Xong [XM] 3 của PR 1 (nhãn "Đề xuất nâng bậc" ở Hồ sơ HV).

Máy chủ thêm: `nguoiGhiId`, `traLai` ở dòng vi phạm; `ganTvv` ở bước Trao đổi với PH. Không migrate, không đường API mới, không đổi quyền ghi.

## Chỗ khác kế hoạch
1. `tangCuaDong` trả thêm `null`: vi phạm đã vào một lần xử lý, chỉ hiện ở dòng của lần.
2. Nút ở tầng 1 hiện cho GVCN **hoặc người đang giữ việc đó** (lớp chưa có GVCN thì Head giữ). Head khác bấm dòng để mở khung.
3. Lỗi tự gây và đã sửa: cờ `ganTvv` làm vỡ tuyến Chuyển lớp cả lô (tuyến này không có HV). Phép `RA20b-3` bắt được.

## [XM] cho PTA
1. **Head có nút Xử lý ở dòng "Đã ghi nhận"**: khung không vẽ, web đang có nên giữ.
2. **Bỏ câu "Thêm 1 vi phạm… → phải xử lý"** ở dòng lớp theo khung. Khung Xử lý vẫn nói luật.
3. **Số cạnh tab "Vi phạm" của lớp** là số HV ở hai tầng đầu; khung chỉ tính tầng 1. Tab ngoài "Ý thức" vẫn đếm việc nên hai số có thể khác nhau, như trước.
4. **Gán TVV ngay trong dòng của lớp** (khung có ô "Chọn TVV", đang đè chữ): chưa làm, phải bấm tên bước.
5. Hộp "Vi phạm đang chờ" khi thêm vi phạm vào một lần (`HopLanDangDo`) vẫn tên cũ.
6. Nút trên thanh tên "Khai cấp bậc", mở ra khung tên "Xác nhận / sửa cấp bậc".
7. Khôi phục vi phạm **đã xoá** vẫn chỉ báo "Đã khôi phục", không có Hoàn tác (có từ trước; K5 đòi có).
8. Lớp quá 150 dòng thì Lịch sử lớp bị cắt như cũ; cuối tầng có "Xem đủ theo từng HV".

## Bảng câu K19

| Mã câu | Trả lời | Phép kiểm |
|---|---|---|
| D1 Mở từ link, chuông có đúng chỗ không | `hv` cuộn tới dòng đầu tiên của HV, không có ở hai tầng đầu thì mở tầng Bậc; `vp` mở hộp vi phạm | bấm thử; 40b-5 |
| E5, G3 Hoàn tác | Chỉ ghi nhận, Khôi phục lần, vi phạm máy rút: có Hoàn tác, các tầng về như cũ | bấm thử; 40b-4a |
| F3 Nút có khớp quyền không | Khôi phục theo cờ máy chủ; Xử lý theo `canManage`; TVV không có nút nào | 40b-6, 40b-7b; bấm thử GV, GVCN, TVV, Head, GĐCN, CX, Lead TVV, Admin |
| H1 Một hàm tính, một chỗ hiện | Mỗi vi phạm đúng một tầng, không rơi mất | 40b-6, 40b-7; bản chép thật |
| I2 Bản chép thật | Xem dưới | chạy tay 26/12 |
| N487 ⑥ | Head thấy "Gán TVV" khi chi nhánh có TVV; GVCN và HV có TVV không đổi | 40b-8 |

## Bản chép thật (đã xoá sau khi thử)
82 lớp (Admin và GVCN), 580 HV, so với bản PR 1: 744 phản hồi, bỏ ba trường mới ra thì **0 khác**. Chia tầng: Cần xử lý 15, Đang chờ 67, Lịch sử 485, theo dòng của lần 436, **0 vi phạm bị rơi**. 9 vi phạm hiện cùng một lần đã thu hồi: đúng, vì thu hồi thì vi phạm trở về riêng.

## Tốc độ + compute (số câu SQL, bản chép thật)

| Đường | PR 1 | PR 2 |
|---|---|---|
| `/classes/:id/y-thuc` (cao nhất) | 23 | 23 |
| `/students/:id/y-thuc` (cao nhất) | 20 | 20 |

Bộ mẫu: có vi phạm bị trả lại thì thêm một câu cho cả lớp. Bốn tầng không thêm request; Tuyến và lịch sử từng HV vẫn tải khi mở.

## Phép đã chạy
- `typecheck` sạch. Chạy theo tệp: 13 tệp nhóm Ý thức 1138 đạt; 12 tệp giao diện, dịch 620 đạt; 6 tệp còn lại 529 đạt; sau lần sửa cuối chạy lại 12 tệp bị ảnh hưởng: 1144 đạt.
- Phép cũ đổi theo bố cục mới, mỗi chỗ ghi lý do: `prYt4`, `nhacNho`, `panelUx3`, `prE`, `prF`, `prDot24b`, `prUxfB`, `thanhPhanChung`. Không bỏ phép về quyền, mất dữ liệu, hoàn tác.
- `kiem.mjs` trên 6 tệp: 2 "phải sửa", đều báo nhầm. Viền focus nằm ở luật chung `:focus-visible` của `index.css`; `DongYtHv.tsx:61` là mã cũ, dòng có vai trò nút khi bung được.
- Đo ở 9 màn (1440 tối, sáng; 1280): 0 tràn ngang, 0 phần tử vượt mép phải của tầng, 0 lỗi console.

## Ảnh (scratchpad, không commit)
`C:/Users/Admin/AppData/Local/Temp/claude/s/686234071038/scratchpad/40b2/`: `w-gvcn-1440-toi` · `w-gvcn-1440-sang` · `w-gvcn-1280-toi` · `w-gv-1440-toi` · `w-tvv-1440-toi` · `w-head-1440-sang` · `w-hv-huy` · `w-hv-an` · `w-hv-gan-tvv`. Khung: `kf-gvcn-1440-toi` · `kf-gv-1440-toi` · `kf-tvv-1440-toi` · `kf-head-1440-sang` · `kf-hv-huy`.

## Để bấm thử cuối
- **GVCN:** HV đủ 3 vi phạm chỉ có nút Xử lý, khung mở ra đã tích đủ. Chỉ ghi nhận rồi Hoàn tác, ở cả hai hồ sơ. Xử lý một vi phạm cũ từ Lịch sử.
- **GV:** "Tôi ghi" chỉ còn vi phạm mình ghi. Khôi phục vi phạm máy rút của mình; không có Xử lý.
- **TVV:** không nút nào ở hồ sơ lớp; việc của mình đứng đầu Đang chờ, bấm tên bước mở đúng việc.
- **Head:** Duyệt, Từ chối tại dòng; Gán TVV ở Hồ sơ HV rồi xem nút đổi.
- **Mọi vai:** lộ trình cũ chỉ xem; tìm HV rồi mở lịch sử ở tầng Bậc; Chọn nhiều với HV chưa có bậc.
