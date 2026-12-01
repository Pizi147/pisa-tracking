# N116 · Thân Case — một chỗ Hoàn thành Case (mockup v31, chủ SP duyệt)

Nguồn: `thiet-ke/v31/v31.js` (PN.case vòng 4 critique) · `thiet-ke/v31/dong-bo-ghi-chu.md` dòng vòng 4.

## 1. Truy vết khung → thành phần

| Khung mockup | Thành phần web | Làm | KHỚP |
|---|---|---|---|
| Ô tick "Lưu xong thì hoàn thành Case" ở Kết quả cuối | `GhiKetQuaPanel` (CapNhatTuan) — ô cũ "Hoàn thành Case" đổi chữ | SỬA chữ | ✓ |
| (cùng ô ở form Kết thúc PA sớm) | `KetThucSom` (CasePanel) | SỬA chữ | ✓ |
| Kết luận: không nút thứ hai, chữ mờ "Hoàn thành khi lưu Kết quả cuối" | `ketLuan` — `oHtMo` (form có ô tick đang mở) thay nút / `LyDoChan` bằng chữ `text-dim` | SỬA | ✓ |
| Kết luận khi không có form ô tick mở | nút Hoàn thành Case + lý do chặn như cũ | GIỮ | ✓ |
| "Không cần theo dõi…" | giữ nguyên | GIỮ | ✓ |

## 2. Thao tác TRƯỚC → SAU

| # | Trước | Sau | Mất? |
|---|---|---|---|
| 1 | Form Kết quả cuối có ô "Hoàn thành Case" VÀ Kết luận có nút "Hoàn thành Case" cùng lúc | Chỉ ô "Lưu xong thì hoàn thành Case"; Kết luận ghi "Hoàn thành khi lưu Kết quả cuối" | Không — cùng việc, một chỗ |
| 2 | Gập / đóng form (không còn ô tick) | Kết luận hiện lại nút Hoàn thành Case (+ lý do chặn) như cũ | Không |
| 3 | Thẻ hướng dẫn nhắc ô "Hoàn thành Case" | Nhắc "Lưu xong thì hoàn thành Case" (gv.ts, ql.ts + EN) | Không |

## 3. Tốc độ + compute

Không đổi đường gọi (chỉ trạng thái giao diện trong thân Case).

## 4. Đã bấm thử (DB dev, user 8, Case 60 — PA Bổ trợ miễn phí là PA cuối)

- Mở việc Mini Test → form Kết quả cuối có ô "Lưu xong thì hoàn thành Case"; Kết luận: "Hoàn thành khi lưu Kết quả cuối".
- Gập PA → Kết luận: nút "Hoàn thành Case" + "chờ PA Bổ trợ miễn phí · đến Mini Test …" như cũ.
