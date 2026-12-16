# PR-38b · N251 từng panel — khớp / khác

Không đổi bố cục (K10 không cần mockup mới): chỉ bỏ màn rỗng, thêm khối còn thiếu, đổi ngày. Chủ SP duyệt 16/12 phần Bước tiếp ("Duyệt cả hai").

## Thao tác TRƯỚC → SAU

| Panel | TRƯỚC | SAU | Giữ |
|---|---|---|---|
| Bước tiếp (`PanelBuocTiep`) | Đã chọn: hộp "Đã chọn: … · Đổi · Hoàn tác", ba lựa chọn giấu sau "Đổi" | Ba lựa chọn Kết thúc · Học tiếp · Lộ trình mới luôn hiện, cái đã chọn sáng; dòng "dd/mm/yy · người chọn"; chân "✓ … giờ · Hoàn tác" | Huỷ hẹn, Hoàn tác, Quay lại học, Lịch sử, Gia hạn, dòng lần thi sau |
| Bước tiếp đã chọn — chi tiết (chủ SP 16/12, ảnh #3071) | Dưới lựa chọn chỉ có dòng ngày · người; muốn đổi Target / lớp / ngày phải chọn lại cả lựa chọn | Dưới lựa chọn sáng hiện đủ ô đã lưu, sửa tại chỗ, lưu ngay + "✓ Đã lưu · Hoàn tác" dưới ô: Lộ trình mới (Lộ trình · Môn học · Target · Số lượng MT · Bắt đầu · Lớp), Học tiếp (Target · Lớp · Thi tiếp · Kỹ năng học — cùng ô `KhoiHocTiep`), Kết thúc / Tạm dừng (Từ ngày · Lý do · Có thể quay lại học — cùng ô `KhoiDung`). Sửa = gửi lại lựa chọn + ô mới (`sua: true`, máy chủ gỡ cũ + áp mới một giao dịch); Hoàn tác = về đúng lựa chọn trước. Không sửa được → cùng các ô dạng chỉ đọc | Đổi lựa chọn, Huỷ hẹn, Hoàn tác, Quay lại học, Sửa KQ, Lịch sử |
| Phối hợp SOS theo lớp (`BangPhoiHop`) | Hết HV cần làm → chỉ "Xong việc này ở {lớp}" | Cùng bảng, mọi dòng của việc (Sửa / Hoàn tác ở dòng) + một dòng "✓ Xong việc này ở {lớp}" | Xác nhận n em, Xác nhận / Sửa từng em |
| Phối hợp việc lẻ, Đã thực hiện, Hỏi tình hình | Không Bình luận / Nhật ký | Có `BinhLuanViec` + Nhật ký (`BlNhatKy`) | mọi nút cũ |
| Chấm Speaking hết bài | Màn "Không có bài Speaking chờ chấm" | Mở lớp đầu, dòng "✓ Đã chấm hết" | bảng chấm, Sửa điểm |
| Viết Báo cáo PH, không còn phần của mình | Màn "Không còn phần nào của bạn ở đợt này." | Cùng form, chỉ đọc + lý do chỉ đọc | — |
| SOS việc chính hết lượt (`hetCha`) | "Không còn việc chính · SOS đã đổi", chỉ còn Tuyến | Một dòng "Đã dừng · SOS đã đổi" + nội dung còn lại | Tuyến |
| Khai bậc (`KhaiBacPanel`) lưu xong | Thân thay bằng hộp "Đã lưu" | Ở lại cùng form + dòng "✓ …", sửa tiếp được; chân Việc tiếp / Đóng | Hoàn tác |
| Trả lại (`PanelTraLai`) xong | Không Hoàn tác; chân lặp trạng thái | Nút Hoàn tác (đường `hoanTacTraLai` có sẵn) khi máy chủ cho; chân không lặp | — |
| Xử lý đã xong (`XuLyDaXong`) | `mo={false}` thừa | bỏ | — |
| Báo PH nhiều HV, Báo PH TVV biến thể meeting | Không Việc con | Có `MucViecCon` | Tuyến việc chính (khung) |
| Mọi panel nổi (`KhungPanel`) | Nút "?" nổi bên trái panel (`nutHd`, PR-34 mới tắt ở Vi phạm) | Bỏ ở mọi panel; trợ giúp = nút "?" đầu trang (K6) | ? 375 trong panel có Quy chế (`hoi375`) giữ |
| Theo dõi BC xong | ngày `dd/mm/yyyy` | `dd/mm/yy` | — |
| Ngày trong panel (Bàn giao GVCN / GVBM, Báo PH TVV, Meeting, Sau thi, Trả lại, Việc chính SOS, lịch sử giao việc, Đã bỏ qua) | `shortDate` / `ngay` = `dd/mm/yyyy` | `useNgayHan()` → `dd/mm/yy` trong panel / Công việc, trang khác giữ nguyên | ô `ONgay` không đổi |

## BỎ / GIỮ

- BỎ: nút "Đổi" và màn `KhoiDaLuu` ở Bước tiếp; màn "Đã lưu" Khai bậc; bốn màn chữ (mục 2/4/5/6); ba khoá i18n không còn dùng.
- GIỮ: "Không còn HV nào cần làm" ở `BangPhoiHop` chỉ khi việc không có dòng nào (danh sách rỗng thật, không phải việc xong). "Lớp không còn HV nào đang học." (Bàn giao GV) và "Không có HV nào cần bàn giao." cùng loại danh sách rỗng.

## [XM] / sang PR-38c

- Bước tiếp: bấm lựa chọn khác mở phần nhập ngay dưới + Lưu (Kết thúc / Tạm dừng, Lộ trình mới cần dữ liệu); chưa "đổi ngay không Lưu".
- Bàn giao GV (`ban-giao-gv`) không có đường Mở lại / Hoàn tác ở máy chủ.
- `ban_giao_mon` mở theo khoá cần máy chủ.
- Dòng lớp Phối hợp SOS thiếu khối giao việc; N220 `MgmtTasksPage` chỉ Bình luận.
- Case / NganCase, Meeting nhánh dự phòng, Báo PH TVV meeting chưa có Tuyến (cần dữ liệu tuyến từ máy chủ).
- Bước tiếp chi tiết chỉ đọc (sửa ở hồ sơ): Lộ trình mới đã bắt đầu từ tuần trước, đã có dữ liệu (Test xong, PA…), hoặc lựa chọn cũ không Hoàn tác được — Target cần duyệt Head (target-revision), lớp = Chuyển lớp. Gửi sửa lúc đó → 409, không đổi gì.
- Lộ trình "Khác" (tên tự đặt) chưa đổi tên tại chỗ; chip "Khác" chỉ giữ khi đang là Khác.
- Học tiếp: "Thi tiếp" đã điền không xoá được tại chỗ (chỉ đổi ngày).
- Có sẵn từ PR-38a, đã sửa ở đây: `/my-work/mo` trả `reason: null` → lưu trong panel mở bằng link làm sập trang (`bacNgan(null)`); nay trả chuỗi rỗng.
- Khối Phụ trách / Hạn cho panel mục 9 (`PanelXetKyVong` khối giả…).

# PR-38c · N251 panel còn lại — khớp / khác

Chủ SP chốt 16/12: CHỈ XEM, không migrate, không thêm bảng `viec_*`. Không đổi bố cục (K10 không cần mockup mới): khối Phụ trách · Hạn chỉ xem cùng kiểu `KhoiPtHan` sẵn có, Bình luận / Nhật ký / Tuyến cùng khối sẵn có.

## Thao tác TRƯỚC → SAU

| Panel | TRƯỚC | SAU | Giữ |
|---|---|---|---|
| Xét kỳ vọng (`PanelXetKyVong`) | Khối "Phụ trách · Hạn" giả (`.kgv` dựng tay), không Bình luận | Khối chỉ xem chung (`KhungChiXem`: Phụ trách · Hạn từ dòng Công việc) + Bình luận (`ky_vong:{lớp}`, chuông mở `?viec=kyvong:`) | đánh Kỳ vọng từng HV, Khẩn |
| Khai bậc (`KhaiBacPanel`) | Không khối Phụ trách · Hạn, không Bình luận; hạn là chip ở dòng phụ tiêu đề | Khối chỉ xem + Bình luận (`khai_bac:{lớp}`); bỏ chip hạn ở tiêu đề (không lặp) | lưu bậc, Hoàn tác, Việc tiếp |
| Nhập dự kiến thi (`moc:` thi) | Không khối, không Bình luận | Khối chỉ xem + Bình luận (`ngay_thi:{mốc}`) | ô ngày thi |
| Case chưa có người (`no_owner`) | Không khối | Khối chỉ xem + Theo dõi / Nhật ký của Case + Bình luận Case | Nhận Case, Giao |
| Xử lý vi phạm nhiều HV (lô) | Không khối; hạn là chip ở dòng phụ tiêu đề | Khối chỉ xem (Bình luận ở từng HV như cũ); bỏ chip hạn ở tiêu đề | mọi thao tác lô |
| Theo dõi BC đợt (`bc_ph_dot`) | Không khối; hạn là chip ở dòng phụ tiêu đề | Khối chỉ xem (không Bình luận — khoá chữ, [XM]); tiêu đề chỉ giữ "✓ xong dd/mm" khi đã xong | — |
| Dòng lớp Phối hợp SOS / Meeting CX (`PanelPhoiHop`) | Không khối giao việc; hạn là chip ở dòng phụ | Khối Phụ trách · Hạn chỉ xem; bỏ chip hạn ở dòng phụ (không lặp) | Xác nhận n em, Sửa / Hoàn tác từng em, "Đã làm · hồ sơ lớp ›" |
| Bàn giao GV đã xác nhận (`BanGiaoGvPanel`) | Không Mở lại; xác nhận xong chỉ toast | Nút "Mở lại" ở chân (người viết / Head) + "Đã mở lại · Hoàn tác"; xác nhận xong "Đã xác nhận · Hoàn tác" (= Mở lại). Góp ý giữ nguyên. Hạn MỘT nguồn (`han_chon ?? han`, như khối Hạn / Công việc): đã qua → hôm nay + 3; trong khung không lặp chip hạn ở dòng phụ | Xác nhận, Điền thay, góp ý từng ô |
| Bàn giao môn mở bằng link / F5 (`ban_giao_mon:`) | `/my-work/mo` 404 → toast "Không mở được" | Mở đúng panel Bàn giao môn (cổng bàn giao lớp nguồn) | — |
| Case (`NganCase`) từ Test | Không Tuyến | Tuyến Phối hợp của lượt (một GET khi mở; mở từ việc chính SOS / cột hồ sơ thì không lặp) | mọi khối Case |
| Meeting nhánh dự phòng (người xem không có phần) | Không Tuyến | Tuyến của lượt (cùng GET panel) | các phần Meeting, Trao đổi với PH |
| Báo PH TVV biến thể Meeting | Không Tuyến | Tuyến của lượt (cùng GET panel) | Việc con (PR-38b) |
| Việc vận hành không mở được (N220, `MgmtTasksPage`) | Chỉ câu lỗi + Bình luận; tiêu đề "Công việc" | Tiêu đề = tên bước + khối Phụ trách · Hạn chỉ xem (từ bước Tuyến vừa bấm, 0 request) + câu lỗi + Bình luận | Bình luận |

## BỎ / GIỮ

- BỎ: khối `.kgv` dựng tay ở Xét kỳ vọng; chip hạn ở dòng phụ tiêu đề khi panel đã có khối Hạn (dòng lớp Phối hợp SOS, Khai bậc lô, Xử lý vi phạm lô, Theo dõi BC đợt, Bàn giao GV trong khung).
- GIỮ (không gắn khung, có lý do): `XemXuLyPanel` là bản ghi, không phải việc · màn lớp `PanelTheoDoiBc` · Nhập điểm / Nhập điểm tuần đã có Nhật ký · `SuaThongTinMotEm` chỉ tới qua Bổ sung hồ sơ · TabBaoCaoPh đã đủ Phụ trách · Hạn · Theo dõi · Nhật ký.

## [XM] / để sau

- Bình luận cho việc khoá ghép cần cột khoá chữ (migrate): 5 loại (Nhập điểm, Nhập điểm tuần, Chấm Speaking, Viết BC PH, Theo dõi BC đợt) + dòng lớp Phối hợp SOS chỉ có Phụ trách · Hạn chỉ xem + Lịch sử; `viec_binh_luan.ref_id` là số. Chỉ làm khi chủ SP yêu cầu (PTA duyệt 16/12).
- Ô Theo dõi cho việc chỉ xem (trừ Case chưa có người): cần bảng theo dõi theo khoá mới → không vẽ ô rỗng.
- Mở lại Bàn giao GV đọc lại danh sách HV theo lớp hiện tại (HV đã rời lớp sau lần xác nhận thì không còn trong phiếu; demo 16 → 13 HV) — chủ SP chọn: giữ như vậy, hay giữ danh sách đã chụp / báo trong toast.
- `dauTuViec` (dòng phụ tiêu đề) vẫn có chip hạn ở các panel đã có khối giao (Meeting việc con, Xử lý một HV…) → lặp hạn; sửa chung một chỗ ở `dauPanelViec.tsx` cần rà mọi panel dùng nó → PR riêng.
- (Người dùng bấm thử 16/12, ngoài phạm vi PR — gửi PTA) Hoàn tác xoá bình luận hỏng mọi loại việc: `POST /binh-luan/:loai/:id` khai báo trước `/binh-luan/:id/khoi-phuc` nên khớp nhầm (có từ trước); web không báo khi Hoàn tác lỗi.
- (Người dùng bấm thử) Khai bậc / Xử lý vi phạm nhiều HV đã xong không mở lại được bằng link (không có trong Đã hoàn thành); Xử lý VP nhiều HV (khoá nhóm ở web) chưa mở được bằng link.
- (Người dùng bấm thử) Dải "Bạn đang theo dõi · chỉ xem" mà vẫn đổi được Phụ trách (người phụ trách việc chính), đổi Phụ trách không có toast Hoàn tác; ô GVBM Bàn giao môn "✓ Đã lưu" không có Hoàn tác; số "n việc đang làm" đổi khi mở panel bằng link.
- Ô Hạn không có hạn hiện "—" (có từ trước ở `KhoiPtHan`, mọi panel).
