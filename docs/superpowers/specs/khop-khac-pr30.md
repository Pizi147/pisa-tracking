# PR-30 · Đang SOS: mở rộng một em tại chỗ — khớp / khác

Mockup đã duyệt: `thiet-ke/mockup-sos-mo-rong-em-2026-12-17.html` (chốt XM cuối `thiet-ke/mockup-sos-mo-rong-em-truy-vet.md`).
Thiết kế: `docs/superpowers/specs/2026-12-17-sos-mo-rong-em-design.md`.
Ảnh để scratchpad, không commit (`mock-0…7` = khung a–g + 375 của mockup; còn lại là web trên bản chép `mig.sqlite` đã migrate).

## Truy vết khung → thành phần → ảnh

| Khung mockup | Thành phần web | Ảnh web | Kết luận |
|---|---|---|---|
| (a) hàng đóng + hàng mở, kỹ năng chọn sẵn | `BangSosGon` (`hangRieng` → `tr.mo-em`) + `MoRongSos`; chọn sẵn: việc tiếp quá hạn → SOS có Case → SOS → có Case | `gv-dung-1440`, `head-1440`, `qt-1440` | KHỚP |
| (a) tên thẻ đỏ khi người xem có việc quá hạn | `text-late` trên tên thẻ, `sr-only` "quá hạn" | `khung-d-case-chua-pa-1440` (thẻ R) | KHỚP |
| (b) một kỹ năng 2 Case, mỗi Case một khối | lưới `auto-fit 420`, "Case 1/2 · 2/2", Case đang chạy trước | `khung-b-hai-case-1440` (Case thứ hai dựng trong trình duyệt: bản chép không có em nào 2 Case cùng kỹ năng) | KHỚP |
| (c) kỹ năng không Case | "Không có Case" + Hồ sơ HV › (nút chính) + "+ Case" theo quyền | `gv-dung-1440-0case`, `head-1440-themcase` | KHỚP |
| (d) Case chưa có PA | thẻ "Chưa có PA" đỏ, dòng PA "Chưa có PA", ẩn dòng Kết quả PA | `khung-d-case-chua-pa-1440` (thẻ W1) | KHỚP |
| (e) điểm đang tải / lỗi | thanh mờ (`aria-busy`), "Chưa tải được điểm · Thử lại"; phần Case dùng được ngay | `trangthai-dang-tai-1440`, `trangthai-loi-1440` | KHỚP |
| (f) 1 lượt điểm | một số, không "→" | `gv-dung-1440` (thẻ Speaking) | KHÁC có lý do (XM-5): lượt trước thiếu → "Đầu vào →" như hồ sơ lớp |
| (g) lớp thường | thẻ theo môn (`hangCanHoTro`), x/40, "đạt từ 70 %", Overall "—" | `head-thuong-1440` | KHỚP |
| 375 thẻ em | nhãn ngắn L · R · W1 · W2 · S, chi tiết một cột, nút cao | `head-375-mo-rong.jpg`, `gv-dung-375`, `qt-375` | KHỚP |
| Dòng Tiếp quá hạn | "hạn dd/mm/yy" đỏ | `gv-dung-1440` | KHÁC có lý do (XM-1): không chữ "quá hạn" |
| Thẻ (b) Speaking "1 Case · 0 PA" | thẻ ghi "Chưa có PA" | — | KHÁC có lý do: cùng luật với khung (d) của chính mockup |
| Nhãn thẻ "Writing 1 / 2" | "Writing Task 1 / 2" (`NHAN_KN` của hồ sơ lớp) | `gv-dung-1440` | KHÁC có lý do: một khái niệm một tên với hồ sơ lớp |
| Hàng xếp theo lớp (XM-7) | giữ sort `thuTu` của PR-18 (#2998) | `head-1440` (531 → 542 → 550) | KHỚP |

12 dòng KHỚP / 13 dòng so, các dòng KHÁC đều theo XM đã chốt hoặc luật một tên (≥ 90 % KHỚP).

## XM đã chốt → cách làm

| XM | Làm |
|---|---|
| XM-1 | Chỉ tô đỏ "hạn dd/mm/yy"; `sr-only` vẫn đọc "quá hạn" |
| XM-2 | `CaseTomTat.ownerName` (cùng câu ở `tomTatCase`, không thêm request) |
| XM-3 | Dùng lại `caseKn` (đổi sang generic, hồ sơ lớp dùng như cũ) |
| XM-4 | Thẻ "Chung" cuối hàng khi có Case không gắn kỹ năng |
| XM-5 | Có lượt trước → lượt trước; không có → Đầu vào (cùng luật dòng 429 `BangHoSoLop`) |
| XM-6 | Có PA chưa kết quả → "Chưa có"; Case không PA → ẩn dòng Kết quả PA |
| XM-7 | Không đổi sort; vùng mở là hàng ngay dưới em |
| XM-8 | Lớp thường Overall "—" (ô cũ giữ nguyên) |

## Bảng thao tác TRƯỚC → SAU

| Ai | Thao tác | TRƯỚC | SAU |
|---|---|---|---|
| Mọi vai xem Đang SOS | Bấm "n Case · n PA" | Mở panel một em | Mở rộng em ngay dưới hàng (bấm lại = đóng) |
| Mọi vai | Mở panel một em | Bấm ô Case | "Xem chi tiết" trong vùng mở — panel mở sẵn ĐÚNG Case đang chọn (thêm 1 bấm, đổi lại thấy Case / PA / Tiếp ngay tại chỗ) |
| Mọi vai | Bấm tên em | Mở hồ sơ HV | Giữ nguyên (link); thêm nút ▾ cạnh tên + bấm chỗ trống của hàng / thẻ 375 = mở rộng |
| Mọi vai | Xem điểm gần đây theo kỹ năng | Phải mở hồ sơ HV | Thẻ kỹ năng: lượt trước → lượt SOS |
| Người có quyền báo Case | + Case cho một kỹ năng | Phải mở hồ sơ / panel | "+ Case" ở thẻ không Case, hộp mở với kỹ năng điền sẵn |
| Mọi vai | Mở việc ở cột Việc cần làm | Như cũ | Như cũ |

Không bỏ thao tác nào.

## Lỗi tìm thấy khi bấm thử (sửa trong PR)

- `QuickReport`: kỹ năng hộp TỰ chọn sẵn (`kyNangDau`, hoặc GV chỉ có quyền một kỹ năng) bị tính là "đã sửa" → ✕ ngay vẫn hỏi "Bỏ chữ đang gõ?", nút trái ghi "Huỷ thay đổi". Có từ trước ở hồ sơ HV ("+ Case cho {kỹ năng}"). Sửa gốc: `chonSan` (ref) — lựa chọn tự điền không tính là sửa. Bấm thử Head: nút trái "Đóng", ✕ đóng ngay.

## Đã kiểm, không sửa

- Em có Case TẠM (lượt Mock chưa chốt, "Chờ chốt SOS") hiện "0 Case" ở hàng và "Không Case" ở thẻ, còn panel một em / hộp Tạo Case thấy Case đó: đúng luật OV-13a (`CASE_THAT`: Case tạm không vào Học viên & Lớp). Hộp Tạo Case đã nhắc "Ghi vào Case đang có".
- Ô "Việc cần làm" rỗng ở thẻ 375 để lại khoảng trống dưới thẻ: có từ trước PR, ngoài phạm vi.

## Tốc độ + compute

- Mở rộng dùng hàng đã tải (`DongSos`: Case, PA, Tiếp, chủ). Điểm nạp khi mở: MỘT `GET /hoc-vien-lop/em/{hv}` (đường panel một em sẵn có, thêm `diemGan`), `dungBanLuu` — mở lại cùng em / panel "Xem chi tiết" không GET lại. Danh sách không thêm câu.
- `GET /hoc-vien-lop/em/{hv}` (đo `tocDo.run`, trần không đổi):

| Vai | Câu trước → sau (trần) | Dòng trước → sau (trần) |
|---|---|---|
| QL | 23 → 24 (33) | 45 → 58 (95) |
| GVCN / GVBM / GVCN_THUONG | 24 → 25 (34) | 48 → 61 (98) |
| QT | 20 → 22 (30) | 40 → 52 (90) |

- Mảnh trang: `MoRongSos`, `QuickReport` qua `lazyHop` (tải khi mở); `TenEm` tách khỏi `BangHoSoLop` để trang Học viên & Lớp không kéo cả bảng hồ sơ lớp.

## Câu hỏi logic (D1–D6, H1)

| Mã câu | Trả lời | Phép kiểm / ảnh |
|---|---|---|
| D1 [M] Mở từ nơi khác có ra cùng panel? | "Xem chi tiết" gọi đúng `onMo(r, caseId)` sẵn có → `setPanelEm({ id, caseMo })`, cùng panel một em như trước. PR không đổi panel / link việc | Bấm thử 4 vai "Xem chi tiết → mở panel Case" ✓; `PR-30 · panelMotEm.diemGan` (prPanelRieng) |
| D2 [B] Panel đủ phần chung? | Không đổi panel việc / panel một em | – (ngoài phạm vi: PR không sửa panel) |
| D3 [B] Lưu xong giữ mở, cập nhật tại chỗ? | + Case lưu xong → `onDoi` tải lại danh sách (hàng cập nhật số Case); vùng mở giữ theo `attemptId` | Bấm thử Head `head-1440-themcase` |
| D4 [B] 375 / nửa màn không cuộn ngang, không cắt nút? | 375: nhãn ngắn, nút cao 44, chi tiết một cột; 1280: thẻ chia đều | `head-375-mo-rong.jpg`, `gv-dung-1280`, `qt-1280` |
| D5 [B] Mở lại việc đã xong? | – PR không đổi việc / panel việc | – |
| D6 [M] Việc đã xong thấy đúng tuyến? | – PR không đổi tuyến việc; dòng "Tiếp" đọc `viecTiep` sẵn có của `tomTatCase` | – |
| H1 [M] Cùng một hàm tính? | Số Case · PA của thẻ đếm từ cùng `r.cases` với ô "n Case · n PA"; Case gắn thẻ qua `caseKn` của hồ sơ lớp; điểm lượt / Đầu vào cùng luật hồ sơ lớp; chọn lượt = `latestAttempts` của dòng SOS (phép kiểm khẳng định lượt đầu = lượt SOS) | `PR-30 · panelMotEm.diemGan` (prPanelRieng) |

## Bấm thử (Playwright tự viết, bản chép đã migrate, cổng 5230)

GV (id 21, GVCN + GVBM) · Head (id 35, FT + lớp thường) · QT (id 1): mở bằng ô Case / nút ▾ / bấm hàng; đúng một thẻ chọn sẵn; đổi thẻ không đóng; Xem chi tiết → panel; + Case → hộp Tạo Case kỹ năng điền sẵn; bấm lại → đóng; đang tải / lỗi / Thử lại; 1440 · 1280 · 375; không lỗi console; phông Be Vietnam Pro đã nạp.
