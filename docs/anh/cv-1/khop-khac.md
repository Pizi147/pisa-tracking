# CV-1 · Khung danh sách Công việc — khớp / khác mockup v30

Mockup: `thiet-ke/v30/cong-viec.html` (a1–a10 · b1–b10 · c1–c3 · g1 · g5). Kế hoạch: `docs/superpowers/plans/2026-12-01-cong-viec-v30.md` mục 3.
Luật: N93 · N94 · N101 · N102 · N105 · N109 ⑤ · N111 · N114. Thân panel giữ tới CV-2 (chỉ đổi bề rộng 60 % + vị trí).

## 1. Truy vết khung → thành phần → ảnh

| Khung mockup | Thành phần web | Làm | Ảnh |
|---|---|---|---|
| Đầu trang `.dau-trang`: "Công việc" · "n việc · m quá hạn" · ⓘ · nút tạo bên phải | `HoTroHocVienTab` header | GIỮ (thêm ⓘ giải thích nhãn Khẩn / ✓ / vòng nháp) | a1, a3 |
| Hàng `.hang-dk`: phạm vi Của tôi · Của GV · Tất cả + chip **Khẩn cấp · n** | `BoLocDoan` + chip mới | SỬA: bỏ "Lọc thêm ▾" (N93), chip Khẩn cấp thay ô "Mọi hạn › Khẩn cấp" | a3, b9 |
| Ô Chi nhánh ▾ (vai > 1 chi nhánh) | `BranchFilter` (QL) · dải CN của GV | SỬA: lên hàng phạm vi, chỉ khi > 1 CN | a10 |
| Bảng nhóm `.o-nhom .tabs`: 5 nhóm + Đang theo dõi + Chờ duyệt (nền khác nhẹ), tên trái số phải, ≤ 2 dòng, hẹp tự hai hàng, cặp xem chia đôi phần còn lại | `HangTab` → bảng nhóm mới | SỬA (N101, N114) | a1, a2, g1 |
| Tiêu đề cột dính `.cot-dau`: Lớp · HV · Chi tiết · (Phụ trách) · Hạn | mới trong `DanhSachViec` | THÊM | a1, a4 |
| Đầu mục `.ds-dau`: ˅ · tên · "n việc · m HV" · "k quá hạn" | `DaiNhom` | SỬA dáng | a1, b1 |
| Dòng `.v`: Lớp (mã, mờ) · HV đậm (+ S1/S2/S3, bậc vi phạm, vòng nháp) · Chi tiết (lượt đậm · tuần mờ · ô kỹ năng L R W S G) · Phụ trách · Hạn (+ nhãn **Khẩn**) | `DongA` | SỬA | a1, a5, b1 |
| Dòng gộp "n HV" | `DongA` (máy chủ gộp — CV-M1) | SỬA chữ; xem [XM-1] | a6 |
| Việc con thụt dưới việc chính (SOS) | `DongCon` / dòng con | GIỮ, dáng mới | b4 |
| "Speaking CN khác" gập + ô chi nhánh | `ChamSpeakingMuc` | GIỮ tới CV-4 | b2 |
| "PA đang chạy" + ⓘ cuối nhóm Case | `PaDangChayKhoi` | GIỮ, dáng đầu mục mới | b3 |
| "Vừa xong 7 ngày" gập cuối nhóm | chip "✓ n xong hôm nay" | SỬA, xem [XM-2] | b10 |
| Cột phải Lớp của tôi (GV) / HV của tôi (TVV) khi chưa mở việc | `LopCuaToi` · `HvCuaToi` | GIỮ | a1, a6 |
| Panel 60 % bám phải, danh sách phần còn lại hai tầng | lưới `HoTroHocVienTab` | SỬA (720 px → 60 %) | a2 |
| Đang theo dõi: một dòng / tuyến, bung "n bước đang làm" | `TabTheoDoi` | GIỮ (đã có), dáng bảng nhóm | c1, c2 |
| Rỗng: một câu, không khung "Chọn một việc" | ô nét đứt cột phải | BỎ khung | c3 |
| 375: dòng hai tầng, tên HV đủ | `.cvA` @container | SỬA | g1, g5 |

## 2. Thao tác TRƯỚC → SAU

| # | Trước | Sau | Mất? |
|---|---|---|---|
| 1 | Hàng tab trượt ngang (Chờ bạn duyệt đầu, Đang theo dõi cuối) | Bảng nhóm không trượt; Đang theo dõi + Chờ duyệt là hai ô cuối | Không |
| 2 | Của tôi · Của GV (· n quá hạn) · Tất cả | Giữ | Không |
| 3 | Lọc thêm ▾: Mọi hạn · Một GV · Khung FT / thường · Chi nhánh | Bỏ (N93). Khẩn cấp → chip; Chi nhánh → ô trên hàng phạm vi khi > 1 CN; link cũ `loc=` · `nguoi=<id>` · `khung=` vẫn lọc và hiện chip ✕ | **Bỏ theo N93** (chọn tay Một GV / Khung / Hạn) |
| 4 | Chip lọc từ link + "Bỏ lọc" | Giữ | Không |
| 5 | Gập / mở mục, nhớ theo người | Giữ | Không |
| 6 | "Xem thêm n dòng" | Giữ (XM-14) | Không |
| 7 | ⚡ trên dòng | Nhãn "Khẩn" ở ô hạn (N102) | Không |
| 8 | "{tên} giao" / "{tên} trả" trên dòng | Bỏ (N94) — người giao ở Nhật ký panel | **Bỏ theo N94** |
| 9 | "Có nháp" chữ · "việc chính khẩn" | Vòng vàng nét đứt (N98) · bỏ chữ | Không |
| 10 | Người giữ việc cuối ô chi tiết (mờ) | Cột Phụ trách (ẩn ở Của tôi) | Không |
| 11 | Panel 720 px | Panel 60 % (N101) | Không |
| 12 | Ô "Chọn một việc ở danh sách" (tab Đang theo dõi) | Bỏ — danh sách rộng hết | **Bỏ có chủ ý** (ghi chú mockup #10) |
| 13 | Chấm Speaking nửa-nửa | Panel 60 % như mọi việc (Speaking thành mục — CV-4 làm thân) | Không |
| 14 | "✓ n xong hôm nay" (chip lọc) | Mục gập "Vừa xong" cuối nhóm | xem [XM-2] |
| 15 | + Task · + Giao việc · Việc tiếp › · Lớp tiếp › · Lớp của tôi · HV của tôi · công tắc Việc / Lớp của tôi (< 1024) | Giữ | Không |
| 16 | Dải "✓ Đã lưu · Hoàn tác" thay dòng vừa xong | Giữ | Không |
| 17 | Đã bỏ qua (QL) · Yêu cầu của tôi (GV) | Giữ (mockup không vẽ) | Không |

## 3. [XM] — hỏi PTA Plan

- **XM-1** dòng gộp "n HV" không mở bằng một panel (Trao đổi với PH lẻ, Case lẻ…): panel danh sách HV bên trái chỉ có từ CV-2 / CV-3. CV-1 GIỮ bung "n HV ▾" cho các dòng đó (mất thao tác nếu bỏ ngay), bỏ ở PR panel tương ứng.
- **XM-2** "Vừa xong 7 ngày": `/my-work` chưa trả việc đã xong 7 ngày (chỉ `/my-work/theo-doi` có). CV-1 dùng việc vừa lưu trong phiên (như chip cũ), đặt thành mục gập "Vừa xong" cuối nhóm; đủ 7 ngày cần máy chủ.

## 4. Số đo `/my-work` (trước → sau)

(điền khi đo)
