# Overhaul việc tay — phần B: dán ảnh + định dạng chữ (bản thiết kế ngắn)

**Trạng thái:** chủ SP chọn "hàng ảnh dưới ô" (15/12 tối); chủ SP DUYỆT 17/12 khuya (plan.md N244). Phần A: `01-thiet-ke.md` (luật N226).

## Ý định

GV, quản lý hay chụp màn hình / ảnh bài làm để giải thích việc. Hiện ảnh chỉ đính được như tệp: chọn tệp, tải lên, và chỉ **tải về** máy mới xem được.
Chủ SP muốn **dán thẳng (Ctrl+V)** ảnh vào ô chữ và xem ngay trên trang. Kèm vài định dạng còn thiếu.

## Mục tiêu · Không làm · Phản mục tiêu

- **Mục tiêu:** dán ảnh vào mọi ô chữ có định dạng (`OSoan`, `web/src/ui/ChuDinhDang.tsx`) → ảnh thành **hàng ảnh nhỏ ngay dưới ô**; bấm ảnh xem to tại chỗ;
  ✕ gỡ ảnh. Thêm danh sách đánh số, link tự bấm được, dán từ Zalo / Word giữ xuống dòng + gạch đầu dòng.
- **Không làm:** ảnh xen giữa dòng chữ (cách 2, chủ SP không chọn: phải làm lại ô soạn, dễ mất chữ / ảnh khi sửa, kém trên điện thoại) ·
  sửa ảnh (cắt, vẽ) · đổi luật tệp không phải ảnh.
- **Phản mục tiêu:** mất chữ đang gõ khi ảnh tải lỗi · ảnh 5 MB từ điện thoại bị từ chối · panel chậm vì tải ảnh gốc làm ảnh nhỏ · ai cũng xoá được ảnh người khác.

## Cách đã cân nhắc

| Cách | Được | Mất |
|---|---|---|
| **1. Hàng ảnh dưới ô (chủ SP chọn)** | Dùng lại tệp đính kèm sẵn có (`attachments`, `BangChung`, `TepCho`); một lần làm có ở mọi ô | Không xen ảnh giữa chữ |
| 2. Ảnh trong ô chữ | Viết "bước 1 [ảnh] bước 2 [ảnh]" | Làm lại ô soạn; lưu ảnh trong chữ; rủi ro mất dữ liệu |

## Thiết kế

- **Nơi có:** mọi `OSoan` gắn với một bản ghi có tệp: Mô tả việc (mọi panel việc, cả việc con), Kết quả, bình luận (N194 / N220), Báo PH TVV, Meeting, Trả lại vi phạm,
  Ghi vi phạm, Xác nhận xử lý, Mô tả Case / Phương án. Ô nào chưa có bản ghi để gắn tệp thì người làm thêm loại chủ (`OWNER_TYPES`, `server/src/platform/attachments.ts`),
  quyền theo quyền xem / sửa bản ghi đó (như `task` đang làm).
- **Dán:** Ctrl+V (hoặc giữ – Dán trên điện thoại) ảnh → thêm một ô ảnh nhỏ vào hàng dưới ô chữ, có vòng "đang tải" → xong thì thành ảnh nhỏ; lỗi thì ô ảnh đỏ "Tải lỗi · Thử lại".
  Chữ đang gõ không bị đụng. Dán chữ kèm ảnh (từ Word) → chữ vào ô, ảnh vào hàng. Kéo thả ảnh vào ô chữ cũng được. 📎 trên thanh định dạng vẫn chọn tệp như cũ.
- **Nháp (chưa có bản ghi):** ảnh giữ ở hàng chờ (`TepCho`), tải lên sau khi lưu bản ghi, như tệp của form hiện nay. Lỗi tải không làm mất bản ghi.
- **Nén trước khi tải** (PTA chốt): ảnh lớn thu về cạnh dài ≤ 1600 px, JPEG / WebP chất lượng ~0,85 ở trình duyệt → ảnh chụp điện thoại vẫn dưới trần 4 MB hiện có. GIF / ảnh đã nhỏ giữ nguyên.
- **Xem:** hàng ảnh nhỏ (cao ~72 px, 375: ~56 px) dưới ô; khi chỉ xem (không sửa) cũng hiện hàng ảnh dưới phần chữ. Bấm ảnh → xem to phủ trang (không panel lồng panel),
  ← → chuyển ảnh, Esc / ✕ đóng, có "Tải về". Tệp không phải ảnh vẫn là dòng tệp như nay.
- **Thứ tự:** theo lúc dán; ảnh nhỏ có số 1, 2, 3… để chữ nhắc "xem ảnh 2".
- **Gỡ ảnh:** ✕ trên ảnh nhỏ cho người đã dán + người sửa được bản ghi (theo quyền tệp hiện có); có Hoàn tác. Bình luận: chỉ người viết bình luận.
- **Định dạng thêm:** danh sách đánh số · link (http…, www…) tự thành link bấm được khi hiện · dán từ Zalo / Word giữ xuống dòng và gạch đầu dòng, bỏ màu / phông lạ.

## Tốc độ + compute

- Ảnh nhỏ dùng chính tệp đã nén (≤ 1600 px), tải lười (`loading="lazy"`); danh sách việc không tải ảnh, chỉ panel đang mở.
- Danh sách tệp của bản ghi đi cùng lượt đọc chi tiết panel (không gọi thêm một lần mỗi ô chữ). Mỗi ảnh một request tải lên như tệp hiện nay.

## Để người làm tự quyết

Thư viện / cách nén ảnh (canvas sẵn có, không thêm gói nếu được) · cách lưu blob (theo kho tệp hiện có) · bố cục hộp xem to · cách gắn tệp cho bình luận.

## Chia việc

Một mockup nhỏ (ô chữ + hàng ảnh + đang tải / lỗi / xem to, 1440 + 375, tối) rồi một PR (web + chủ tệp mới nếu cần). Chạy sau hoặc song song phần A (đụng `OSoan`, `BangChung`, không đụng panel nháp).
