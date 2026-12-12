# Khớp / khác — N204 PR A (②③⑤)

Đề bài: `de-bai-n204.md` (PR A). ① tách sang PR A2 (nhánh mới từ nhánh này, PTA đồng ý 11/12) — không nằm trong PR này.
Không đổi bố cục, không mockup mới. Ảnh trước / sau: scratchpad của session (không commit), tên ở cuối tệp.

## Thao tác TRƯỚC → SAU

| Chỗ | TRƯỚC | SAU | Lý do |
|---|---|---|---|
| ② Case / Phương án / Kết quả PA — ô "Theo dõi" | GVCN lớp (và người có vai theo luật N167) tự là người theo dõi mặc định: "Bình, Vy +2" | Không ai mặc định; ô hiện "Thêm người". Người tự thêm, người được tag (N197), dòng `viec_theo_doi` thêm tay giữ nguyên | Chủ SP 11/12 "Bỏ người theo dõi mặc định ở Case - PA" |
| ② Tab Đang theo dõi (Head / GV / GVCN) | Có Case mà mình là người theo dõi mặc định | Chỉ còn Case mình tự theo dõi / được tag | Như trên; chuông "theo dõi" đi cùng danh sách này nên không còn gửi cho người mặc định cũ |
| ③ Báo cáo PH (mọi phần: Chung, từng kỹ năng) | Dưới ô chữ: khối "Bạn đã ghi đợt này / tháng này" (nhận xét Test, KQ PA, vi phạm…) + nút Chèn + Hoàn tác chèn | Ô trống, không khối, không Chèn. Lịch sử của ô (nút "Lịch sử") giữ nguyên | Chủ SP 11/12: "Khớp với lời tôi là ý a nhé, bỏ đi nhé" (qua PTA) |
| ③ Bàn giao GVCN (nhận xét chung) / GVBM (từng môn) | Dòng gợi ý dưới ô bàn giao trống + Chèn + dải "Đã chèn n em" + Chèn cho tất cả | Ô bàn giao như cũ, không gợi ý / Chèn | Như trên |
| ③ Bàn giao đổi GV (`BanGiaoGvPanel`) | Khối "Bạn đã ghi" + Chèn | Bỏ | Như trên |
| ③ Phiếu làm lại sau Head đổi lộ trình (`lam_lai`) | Giữ chữ cũ trong ô để sửa | **Giữ nguyên** (chuông "phiếu cũ đã điền sẵn" vẫn đúng) | Chủ SP chọn ý a — chỉ bỏ "Bạn đã ghi" + Chèn |
| ③ Ô chữ Báo cáo PH / Nhận xét bàn giao | Cao 132 px (nhờ CSS `.viet-ghi`) | Vẫn 132 px (đặt thẳng `!min-h-[132px]` vì `.field` có min-height 44 px) | Không đổi hình ảnh khi gỡ khung |
| ⑤ Trao đổi với PH (việc con cuối của tuyến Vi phạm cần duyệt) → Hoàn thành có kết quả | Việc chính "Thực hiện xử lý" vẫn Đang làm, Kết quả trống; GVCN phải tự bấm Hoàn thành + gõ lại kết quả | Việc chính nhận Kết quả = chữ TVV ghi, tự Hoàn thành (ngày thực hiện = ngày xong), lịch sử dòng "Tự xong" có chữ kết quả | Chủ SP 11/12 (lời ⑤) |
| ⑤ Mở lại Trao đổi với PH | Không đụng việc chính | Việc chính đã TỰ xong → mở lại về Đang làm, Kết quả về như trước khi tự điền | Đề bài ⑤ "việc con mở lại → việc chính mở lại" |
| ⑤ GVCN tự bấm Hoàn thành việc chính sau khi tự xong | — | Mở lại Trao đổi PH KHÔNG đụng việc chính (người đã tự chốt) | Không đè thao tác tay |

Không mất thao tác nào ngoài Chèn (đúng lời chủ SP).

## Quyết định riêng trong PR (ghi để PTA / chủ SP biết)

- ⑤ Kết quả việc chính **đã có chữ** (GVCN ghi trước) → không đè, vẫn tự Hoàn thành.
- ⑤ Có **đề xuất đổi bậc đang chờ** hoặc bậc đã đổi sau đề xuất → không tự xong (việc chính còn phụ thuộc quyết định khác).
- ⑤ **Meeting CX/GĐCN** (`meeting_cx`) loại khỏi tự xong: Trao đổi PH ở đây là hẹn PH đi họp, chưa phải kết quả xử lý; chiều ngược đã có (Đã thực hiện → Trao đổi PH xong, BPH-1). Tính cả thì BPH-2 hỏng.
- ⑤ Phân biệt tự xong với bấm tay bằng dấu `tu_xong.luc` = `confirmed_at`.

## Danh sách tuyến có bước cuối Trao đổi / Báo PH (đề bài ⑤ "kiểm mọi tuyến")

| Tuyến | Luật hiện có | PR này |
|---|---|---|
| Vi phạm **cần duyệt** (Head duyệt → Thực hiện xử lý + Trao đổi PH) | Không tự xong | **Áp ⑤** (`xuLy.ts` `tuXongTheoBaoPh` / `moLaiTheoBaoPh`, gọi từ `baoPhTvv.ts`) |
| Vi phạm **không cần duyệt** (nhắc nhở) | Không có việc chính "Thực hiện xử lý" | Không đổi |
| Meeting CX/GĐCN | Chiều ngược đã có (BPH-1) | Loại, xem trên |
| SOS (Phối hợp SOS) | Đã có tự xong riêng (`sosCha`) | Không đổi |
| Case → PA → Kết quả PA | Bước cuối là Kết quả PA, không phải Báo PH | [XM] chưa xét — Case không có việc Báo PH cuối tuyến; nếu chủ SP muốn KQ PA tự đóng Case thì là luật mới |

## [XM] — để PTA quyết

- [XM-1] ③ còn endpoint / mã máy chủ không ai gọi từ web: `GET /classes/:classId/chu-da-ghi` (`server/src/routes/index.ts`, `server/src/classes/chuDaGhi.ts`, `shared/domain/chuDaGhi.ts`), `POST /lenh-chuyen/:id/ban-giao-mon/go-chen`, `POST /ban-giao-gv/:id/gop-y/go-chen`. Test còn dùng: prBanGiaoGv, prLg13, prN83Bc, tocDo.run, tocDoDuong. Không tự xoá (rủi ro, ngoài phạm vi). Đề xuất: PR dọn riêng.
- [XM-2] ③ tiêu đề dải bàn giao vẫn có số "{a}/{b} HV đã có" (chỉ bỏ phần đếm của dải Chèn).
- [XM-3] ⑤ Case (xem bảng tuyến).
- [XM-4] `prVaiB` hỏng 5 phép (tuần học FT / người làm Case) — chạy trên `origin/main` cũng hỏng đúng 5 phép đó → lỗi sẵn có, không do PR này.

## Tốc độ + compute

| Đường | Trước | Sau |
|---|---|---|
| `/my-work` (TDV-2, GVCN) | 61 câu | 61 câu |
| Tab Đang theo dõi (Head / GĐCN / GV có lớp) | có câu ứng viên Case mặc định | bớt 1 câu |
| Panel Case / PA (ô Theo dõi) | đọc tên người mặc định | bớt câu đọc tên mặc định |
| Báo cáo PH / Bàn giao / Đổi GV (mở panel) | + 1 request `/chu-da-ghi` | 0 request đó |
| Trao đổi PH → Hoàn thành / Mở lại | — | +7 câu / +9 câu, **chỉ** khi Trao đổi PH thuộc tuyến vi phạm cần duyệt (trần trong test N204-5: ≤ 8 / ≤ 10) |

## Kiểm

- Test máy chủ: ② `prTheoDoiViec` TDV-2 (không có `mac_dinh` cho Case / PA / KQ PA) · ⑤ `prYtBaoPh` N204-5 (tự xong + Kết quả + mở lại + không đè Kết quả có sẵn + người tự bấm lại thì mở lại không đụng + đo câu); Meeting CX giữ luật cũ nhờ BPH-1 / BPH-2 vẫn đạt. ③ chỉ đổi web (bấm thử + tsc).
- Bấm thử theo vai (Playwright tự viết, DB demo): GV 9, GVCN 7, TVV 27, Head 2 — Đang theo dõi, Case / KQ PA theo dõi, Thực hiện xử lý, Trao đổi PH, Báo cáo PH, Bàn giao; luồng ⑤ TVV ghi xong → GVCN thấy việc chính tự xong → mở lại.

## Ảnh (scratchpad, không commit)

`truoc-*` / `sau-*` cặp 1440 + 375: `gv-dang-theo-doi`, `head-dang-theo-doi`, `gvcn-case-theo-doi`, `gvcn-kq-pa-theo-doi`, `gvcn-thuc-hien-xu-ly`, `tvv-trao-doi-ph`, `gvcn-bao-cao-ph`, `gvcn-ban-giao`.
③: `truoc-3-bao-cao-ph-reading-1440` (có "Bạn đã ghi đợt này" + Chèn) / `sau-3-bao-cao-ph-reading-1440`.
⑤: `sau-5-tvv-xong-1440`, `sau-5-gvcn-viec-chinh-tu-xong-1440 / -375`, `sau-5-gvcn-danh-sach-1440`, `sau-5-gvcn-viec-chinh-mo-lai-1440`.
Ảnh bản `origin/main` chụp với phông Inter (worktree tạm thiếu Be Vietnam Pro) — chỉ để so tính năng.
