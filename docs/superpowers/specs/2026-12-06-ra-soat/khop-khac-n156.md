# N156 — mô tả việc tự sinh trình bày đẹp (chủ SP 08/12 khuya)

Dùng lại hạ tầng N126: `phanTichChu` / `chuTron` (shared/domain/chuDinhDang.ts), `ChuNhe` / `OSoan` (web/src/ui/ChuDinhDang.tsx);
`notify()` đã tự `chuTron` → chuông giữ chữ thường. Định dạng chạy ở client, **0 request / câu thêm**. Chữ người gõ không đổi.

## Nơi SINH mô tả

| Tệp · hàm | Trước | Sau |
|---|---|---|
| shared/domain/lopThuong.ts · `noiDungBaoPh` (+ `dsNoiDung` mới) | dòng chữ thường nối `·` / xuống dòng | danh sách `- `, nhãn **đậm** (MT2, Kỹ năng trượt…), nhấn *nghiêng* |
| server/src/yThuc/phoiHop.ts · `noiDungNguonTvv`, `…Lo`, `noiDungLuot` (mới) | chữ thường | danh sách qua `dsNoiDung` |
| server/src/yThuc/xuLy.ts · `moTaTuDong` | "GVCN: …" thường | bậc **đậm** |
| server/src/yThuc/baoPhTvv.ts · `noiDungXuLy` | một đoạn | danh sách, tên vi phạm **đậm** |
| server/src/yThuc/tuyen.ts | nhãn thường | **đậm** nhãn dòng vi phạm, "trả lại:", "Trả lời:", "Nội dung gửi:", "Phụ huynh:", "Họp …" |
| server/src/classes/chuDaGhi.ts · `gon` | cắt chữ thô | `chuTron` trước khi cắt (không lộ `**`) |
| Không đổi | `moTaSosTuDong` (đã có định dạng), mô tả PA (`cuoiKhoa`, `kyVong`), ghi chú mốc Case, bàn giao (chữ người gõ) | |

## Nơi HIỆN mô tả (web)

| Tệp | Sau |
|---|---|
| PanelMeeting · PanelNhanTin · PanelBaoPhTvv | nhãn đậm trong mô tả |
| PanelBaoPhNhieu | ô bảng dùng `chuTron` (một dòng, không lộ dấu) |
| BangPhoiHop · PhoiHopSosSection · KhoiCasePa | hiện qua `ChuNhe` |
| XacNhanXuLyPanel | câu chèn in bậc đậm; placeholder `chuTron` |
| i18n en (b.ts, cv2.ts) | khoá mới theo chuỗi có dấu định dạng |

## Thao tác TRƯỚC → SAU
Không đổi thao tác nào (chỉ đổi cách trình bày chữ). Ô "Mô tả" vẫn sửa được như cũ (OSoan), chuông / Excel vẫn chữ thường.

## Test
`prDinhDang` N156-1 (chuỗi `<script>` không chạy, hiện chữ) · N156-2 (mô tả Báo PH có danh sách + đậm). Sửa kỳ vọng: `prS4Luat`, `prUiCvTvv`, `prTuyen0`, `prCvM2b`.

## Ảnh cặp (scratchpad, không commit) — `truoc-` | `sau-` × {1440, 375} × {toi, sang}
baoph-progress (u28) · baoph-mock (u27) · vi-pham-tvv (u27) · vi-pham-tuyen (u27, mở tuyến) · meeting-xep (u33) · meeting-kq (u34) · nhan-tin (u33) · phoi-hop-hs (u1, hồ sơ HV 75).

## Để sau (chép vào Việc để sau)
- `BangPhoiHop` ghi chú lượt (`a.note`) còn hiện chữ thô.
- `CasePanel` ghi chú mốc Case chưa qua `ChuNhe`.
- `lyDoHop` trong PanelMeeting lặp nhãn "Nội dung gửi".
- Excel `hieuQuaPa` / `yThucPhanTich` chưa `chuTron` — hiện không nhận chữ tự sinh có dấu, chỉ cần khi sau này có.
