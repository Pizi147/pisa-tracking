# Đang SOS — mở rộng một em tại chỗ, nghiêng về Case / PA (thiết kế ngắn)

Chủ SP 17/12, brainstorm với PTA Plan. Cỡ việc: **nhỏ**, nhưng đổi kiểu mở của danh sách → **cần mockup chủ SP duyệt trước code** (CLAUDE.md, mục Giao diện).

## Vì sao
Ở tab **Học viên & Lớp › Đang SOS**, người xem (GV, TVV, QL) lướt danh sách để biết em nào đang được xử lý tới đâu. Hiện muốn biết phải mở panel một em (bấm "n Case · n PA") hoặc sang hồ sơ, tức là rời danh sách. Chủ SP muốn bấm em thì thấy ngay dưới hàng: điểm gần đây lên hay xuống, và Case / PA đang chạy tới đâu. Chỉ chữ, đủ ý mà gọn.

## Mục tiêu / không làm / thất bại nếu
- **Mục tiêu:** mở rộng dưới hàng em, theo mẫu mở rộng hàng của hồ sơ lớp (`BangHoSoLop.tsx` → `MoRongEm`): hàng 5 thẻ kỹ năng, bấm thẻ thì ra chi tiết kỹ năng đó. Phần chi tiết **nghiêng về Case / PA**. Điểm chỉ **2 lượt gần nhất**.
- **Không làm:** không đổi phần mở rộng ở hồ sơ lớp (giữ bảng "Điểm theo lượt"); không thêm thao tác ghi trong vùng mở rộng (ghi vẫn qua panel); không biểu đồ.
- **Thất bại nếu:** danh sách chậm đi hoặc nặng thêm (log Netlify 17/12: `/hoc-vien-lop` đã 0,5 s, 4 100 dòng); vùng mở rộng lặp lại cột đã có trên hàng mà không thêm gì; mở ra thấy trống, phải bấm thêm mới có nội dung.

## Cách làm đã chọn
| Cách | Được | Mất |
|---|---|---|
| 1 · Dùng nguyên `TomTatKn` của hồ sơ lớp | giống hệt màn lớp | nặng về điểm (dòng tiêu chí, chuỗi điểm); tối đa 2 PA, không hạn, không người làm; mỗi kỹ năng thêm một `/cases/:id` |
| **2 · Thẻ kỹ năng dùng chung + chi tiết Case trước (CHỌN)** | Case / PA đầy đủ từ dữ liệu danh sách đã có (`DongSos.cases`: nguyên nhân, PA + người + chờ xác nhận / xong, việc tiếp + hạn + quá hạn, kết quả PA), không tốn request | thêm một khối chi tiết riêng cho SOS (thẻ kỹ năng vẫn dùng chung) |
| (đã bỏ) Mở panel một em | có sẵn | chủ SP muốn tại chỗ, không che danh sách |

Dữ liệu điểm: **cách A** (chủ SP chọn) — tải khi mở lần đầu, không gửi sẵn trong danh sách.

## Đã quyết
1. **Mở:** như hồ sơ lớp (`TenEm` + `bamHang`): tên = link hồ sơ, nút ▾ cạnh tên = mở / đóng, bấm phần trống của hàng = mở / đóng. Ô "n Case · n PA" cũng mở rộng (trước: mở panel), để danh sách chỉ một kiểu mở. Mỗi lúc một em mở, như hồ sơ lớp.
2. **Thẻ kỹ năng (5, FT: L R W1 W2 S):** tên kỹ năng (chữ màu quá hạn khi người xem có việc quá hạn ở kỹ năng đó, như hồ sơ lớp) · "trước → mới" có ✗ theo kỳ vọng · dòng Case: "n Case · n PA" / "Chưa có PA" / "Không Case". Lớp thường: thẻ theo môn của lớp (như `MoRongThuong`).
3. **Chọn sẵn khi mở:** kỹ năng có việc tiếp quá hạn → kỹ năng SOS đầu tiên có Case → kỹ năng SOS đầu tiên. Không bao giờ mở ra trống.
4. **Chi tiết kỹ năng (chỉ chữ):**
   ```
   Listening   phụ trách Nhung                         Hồ sơ HV ›  [Xem chi tiết]
   Điểm        MT3 5.0 → MT4 ✗ 5.5 · kỳ vọng 7.5
   Case        Thiếu từ vựng · mở W2 OCT
   PA          Luyện nghe 15'/ngày · Nhung · đang chạy
               Học Tutor · Hằng · chờ xác nhận
   Tiếp        Ghi kết quả PA · Nhung · quá hạn 10/12/26
   Kết quả PA  Tiến bộ một phần · W1 DEC
   ```
   Nhiều Case cùng kỹ năng: mỗi Case một khối (Case → PA → Tiếp → Kết quả PA), Case đang chạy trước. "Xem chi tiết" mở panel một em với Case đó mở sẵn (`setPanelEm({ id, caseMo })` đang có). Kỹ năng không Case: "Không có Case" + "Hồ sơ HV ›" (+ "+ Case" theo quyền, như `NutHoSoEm`).
5. **Thời gian:** mã tuần (`W2 OCT`); ngày chỉ cho hạn cụ thể (`dd/mm/yy`).
6. **Dữ liệu:** Case / PA lấy từ `DongSos.cases` (0 request). Điểm 2 lượt: thêm vào `GET /hoc-vien-lop/em/:id` (đường panel một em đang dùng, 19 câu · 95 ms) một trường 2 lượt gần nhất theo kỹ năng — lý do: bấm "Xem chi tiết" mở panel thì `useApi` dùng lại phản hồi đã có, 0 request thêm. Không tăng câu của đường đó quá +2; trần ở `tocDoDuong.ts`.
7. **Trạng thái:** đang tải điểm → chỉ dòng Điểm chờ, Case hiện ngay · lỗi tải điểm → dòng Điểm "Chưa tải được điểm · Thử lại", phần Case vẫn dùng được · chỉ có 1 lượt → một số, không "→" · 375: thẻ chỉ số (như hồ sơ lớp), chi tiết một cột, nút cao 44 px.

## Để người làm tự quyết
Tên component, chỗ đặt (gợi ý `web/src/modules/students/MoRongSos.tsx`), cách tách thẻ kỹ năng của `MoRongEm` để dùng chung mà không đổi hình hồ sơ lớp.

## Bước tiếp
Chủ SP duyệt tệp này → mockup `thiet-ke/` (1440 + 375, tối, đủ trạng thái mục 7; Intent soát luồng / trạng thái trước, impeccable dựng + critique) → chủ SP duyệt mockup → kế hoạch PR (superpowers:writing-plans) → giao session code. Xếp Đang SOS theo lớp đã giao vào PR-18.
