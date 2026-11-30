# CV-1 · Khung danh sách Công việc — khớp / khác mockup v30

Mockup: `thiet-ke/v30/cong-viec.html` (a1–a10 · b1–b10 · c1–c3 · g1 · g5). Kế hoạch: `docs/superpowers/plans/2026-12-01-cong-viec-v30.md` mục 3.
Luật: N93 · N94 · N101 · N102 · N105 · N109 ⑤ · N111 · N114. Thân panel giữ tới CV-2 (CV-1 chỉ đổi bề rộng 60 % + vị trí).
Ảnh cặp (không commit — repo công khai): scratchpad session, `cv1/{a1,a2,a4,b9}-1440.png` · `a4-1280.png` · `g1-375.png`.

## 1. Truy vết khung → thành phần → ảnh

| Khung mockup | Thành phần web | Làm | Ảnh | KHỚP |
|---|---|---|---|---|
| Đầu trang `.dau-trang`: "Công việc" · "n việc · m quá hạn" · ⓘ · nút tạo bên phải | `HoTroHocVienTab` header | SỬA: thêm ⓘ (dấu Khẩn / ✓ / nháp), "+ Task" / "+ Giao việc" bên phải; lọc Khẩn → tiền tố "Khẩn cấp ·" | a1, a4, b9, g1 | ✓ |
| Bảng nhóm `.o-nhom`: 5 nhóm + Đang theo dõi + Chờ duyệt (nền khác nhẹ), tên trái số phải, ≤ 2 dòng, hẹp tự hai hàng, cặp xem chia đôi phần còn lại | `BangNhom.tsx` (mới, thay `HangTab`) | SỬA (N101, N114) | a1, a2, a4, g1 | ✓ |
| Hàng `.hang-dk`: phạm vi + chip **Khẩn cấp · n** (+ Chi nhánh khi > 1 CN) | `BoLocDoan` + `.cv-chip-khan` | SỬA: bỏ "Lọc thêm ▾" (N93) | a4, b9 | ✓ |
| Tiêu đề cột dính `.cot-dau`: Lớp · HV · Chi tiết · (Phụ trách) · Hạn | `.cv-cot-dau` trong `DanhSachViec` | THÊM | a1, a4 | ✓ |
| Đầu mục `.ds-dau`: ˄/˅ đầu dải · tên 16/700 · "**n** việc" · "k quá hạn" | `DaiNhom` | SỬA dáng (dùng chung: Đang theo dõi, PA đang chạy, Đã bỏ qua, Yêu cầu của tôi) | a1, b9 | ✓ |
| Dòng `.v`: Lớp (mã, mờ) · HV đậm + S1/S2/S3 · bậc · vòng nháp · Chi tiết (tên ngắn · lượt đậm · tuần mờ · ô L R W S G) · Phụ trách · Hạn (+ nhãn **Khẩn**) | `DongA` / `DongCon` / `OChiTiet` / `NhanDong` | SỬA | a1, a4, b9 | ✓ |
| Mục một thẻ (không tách mục con theo loại việc) | `tachNhom` | SỬA (N106 — mục theo chặng) | b3, g1 | ✓ |
| "Vừa xong" gập cuối nhóm | `VuaXong` | SỬA, xem [XM-2] | b10 | ~ |
| "PA đang chạy" + ⓘ cuối nhóm Case | `PaDangChayKhoi` | GIỮ, dáng đầu mục mới | g1 | ✓ |
| Lớp của tôi: bảng Lớp · Dạy · Test · Việc cần làm (chip "Nhập điểm **11**") | `LopCuaToi` | SỬA (thay "một số" NH9 — v30 duyệt sau) | a1 | ✓ |
| Panel 60 % bám mép phải, danh sách phần còn lại hai tầng | lưới `HoTroHocVienTab` + `KhungPanel` `--pn-w` | SỬA (720 px → 60 %) | a2 | ✓ (thân panel CV-2) |
| Đang theo dõi: danh sách rộng hết, không khung "Chọn một việc" | `TabTheoDoi` + cột phải | BỎ khung chờ | c1, c3 | ✓ |
| 375: dòng hai tầng (Lớp · HV ｜ hạn / chi tiết ｜ Phụ trách), tên HV đủ | `.cvA` @container < 720 | SỬA | g1 | ✓ |
| Speaking CN khác (mục phụ có ô chi nhánh) | `ChamSpeakingMuc` | GIỮ tới CV-4 | b2 | — |

Ước KHỚP (soi ảnh cặp, cùng bố cục / màu / cỡ chữ; khác do dữ liệu demo không tính): a4 1440 ~95 % · a4 1280 ~95 % · b9 ~95 % · a1 ~92 % · g1 375 ~92 % · a2 ~92 % (thân panel cũ — CV-2).

## 2. Thao tác TRƯỚC → SAU

| # | Trước | Sau | Mất? |
|---|---|---|---|
| 1 | Hàng tab trượt ngang (Chờ bạn duyệt đầu, Đang theo dõi cuối) | Bảng nhóm không trượt; Đang theo dõi + Chờ duyệt hai ô cuối; ← → Home End | Không |
| 2 | Của tôi · Của GV (· n quá hạn) · Tất cả | Giữ | Không |
| 3 | Lọc thêm ▾: Mọi hạn · Một GV · Khung FT / thường · Chi nhánh | Bỏ (N93). Khẩn cấp → chip; Chi nhánh → hàng phạm vi khi > 1 CN; link cũ `loc=` · `nguoi=<id>` · `khung=` · `lop=` vẫn lọc + chip ✕ | **Bỏ theo N93** (chọn tay Một GV / Khung / Hạn) |
| 4 | Chip lọc từ link + "Bỏ lọc" | Giữ | Không |
| 5 | Gập / mở mục, nhớ theo người | Giữ | Không |
| 6 | "Xem thêm n dòng" | Giữ (XM-14) | Không |
| 7 | ⚡ trên dòng | Nhãn "Khẩn" ở ô hạn (N102), ngày giữ màu hạn | Không |
| 8 | "{tên} giao" / "{tên} trả" trên dòng | Bỏ (N94) — người giao ở Nhật ký panel | **Bỏ theo N94** |
| 9 | "Có nháp" chữ · "việc chính khẩn" | Vòng vàng nét đứt (N98) · bỏ chữ | Không |
| 10 | Người giữ việc cuối ô chi tiết (mờ) | Cột Phụ trách (Của GV / Tất cả; Của tôi ẩn) | Không |
| 11 | Panel 720 px · Chấm Speaking nửa-nửa | Panel 60 % mọi việc (N101) | Không |
| 12 | Ô "Chọn một việc ở danh sách" (tab Đang theo dõi) | Bỏ — danh sách rộng hết | **Bỏ có chủ ý** (ghi chú mockup #10) |
| 13 | Mục tách nhóm con (Xác nhận Case · Thêm PA…) | Một mục một thẻ; loại việc = tên ngắn trên dòng | Không |
| 14 | "✓ n xong hôm nay" (chip lọc) | Mục gập "Vừa xong" cuối nhóm | xem [XM-2] |
| 15 | "Chờ bạn duyệt" ẩn ở Của GV | Ô "Chờ duyệt" luôn có với vai duyệt (mockup a4) | Thêm |
| 16 | Lớp của tôi: một số "Việc" | Chip từng loại "Nhập điểm 11 · Case 4" (bấm = việc gấp nhất loại đó) | Không |
| 17 | + Task · + Giao việc · Việc tiếp › · Lớp tiếp › · HV của tôi · công tắc Việc / Lớp của tôi (< 1024) · dải "✓ Đã lưu · Hoàn tác" · Đã bỏ qua · Yêu cầu của tôi | Giữ | Không |

## 3. [XM] — hỏi PTA Plan

- **XM-1** dòng gộp "n HV" không mở cả dòng (Case lẻ, Trao đổi với PH lẻ…): panel danh sách HV bên trái chỉ có từ CV-2 / CV-3. CV-1 GIỮ bung "n HV ˅" cho các dòng đó (bỏ ngay = mất đường tới từng HV); bỏ ở PR panel tương ứng.
- **XM-2** "Vừa xong 7 ngày": `/my-work` chưa trả việc đã xong 7 ngày (chỉ `/my-work/theo-doi` có). CV-1 dùng việc vừa lưu trong phiên, tên mục "Vừa xong"; đủ 7 ngày cần máy chủ.
- **XM-3** ô "Đang theo dõi" không số: đếm cần gọi `/my-work/theo-doi` mỗi lần mở trang (+1 request). Giữ không số; cần số thì máy chủ trả kèm `/my-work`.

## 4. Tốc độ + compute (`/my-work`)

Không đổi máy chủ. Số request khi mở Công việc (demo, dev): GV 7 = `my-work` ×2 trước → ×2 sau (StrictMode dev); Head 2 "Tất cả" = `my-work` + `my-work?nguoi=tat-ca` + `yeu-cau/dem` ×2 trước → như cũ sau
(ô Chi nhánh chỉ dựng khi vai > 1 CN — không thêm `/ref/branches`). Số câu `/my-work` không đổi (cùng đường).
