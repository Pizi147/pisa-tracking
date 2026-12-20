# PR-E · Một panel cho lần xử lý vi phạm (N280 ④.4, N289, N295 ④, N298 ⑤, N300, N303, N305 ④): kế hoạch

Viết 20/12/26 từ `origin/main` `8e4026cb7`. **PTA duyệt 20/12, theo đề xuất + điều kèm ở mục 8.** Khung `thiet-ke/v44/` E1 E2 E3 E5; không làm E4 / C10. Không migrate, không thêm đường API.
Thuộc đợt 2 (N299). Luật: N63 ⑤ · N105 · N125 · N159 · N184 · N238 · N251 · N269 · N283 · N293 · K4 K5 K6 K8.

## 1. Khung → thành phần → tệp (`web/src/modules/yThuc/`)
| | Thành phần | Tệp | |
|---|---|---|---|
| E1–E5 | `'xem'`, nhánh `lanDangDi`, nút Thu hồi… đều ra `XuLyDaXong`; xoá `XemXuLyPanel`. Nơi gọi chỉ có mã lần: lấy HV từ `GET /y-thuc/xu-ly/:id` | `panelYThuc`, `XacNhanXuLyPanel`, `XuLyDaXong` | SỬA |
| E1 | "Sửa" từng dòng vi phạm · Mô tả bấm thẳng ô, lưu ngay, "✓ Đã lưu · Hoàn tác" · + Tệp / + Liên kết | `XuLyDaXong` | CHUYỂN |
| E1 E3 | Thu hồi… ngay tại panel: lý do ≥ 8 ký tự, "Nhờ TVV báo lại PH", Hoàn tác 60 giây. Lần đã thu hồi: lý do + Khôi phục | `XuLyDaXong` | CHUYỂN |
| E2 | Chờ Head: khuôn chung (N293), dòng "Chờ Head duyệt · gửi dd/mm/yy", hạn, Rút đề xuất; không có "✓ Hoàn thành" | `XuLyDaXong` | CHUYỂN |
| E5 | Người chỉ xem: đọc đủ, không nút sửa, không "+ Việc con" | `XuLyDaXong` | SỬA |
| – | Khối "Đã thực hiện · Sửa · Ngày · Người" ở mọi màn; dữ liệu cũ thành dòng Nhật ký (câu 4) | `XuLyDaXong`, i18n | BỎ |
| N305 ④ | Nút "Thôi" ở form Xử lý; đóng vẫn giữ chữ đang gõ (nháp sẵn có) | `XacNhanXuLyPanel` | BỎ |
| N303 | Khối vi phạm / nhắc nhở mới, dưới khối Vi phạm, ở mọi lần chưa hoàn tất; không có gì thì không hiện | `GopViPham` | SỬA |
| N300 | Nút Khôi phục ở dòng "Đã thu hồi" (hồ sơ HV, hồ sơ lớp); hồ sơ lớp: chữ "Đã thu hồi" bấm được. Một hàm chung cho panel và hai dòng | `StudentYThucSection`, `ClassYThucCard` | MỚI |
| N295 ④ | Badge "Dự kiến RP2" viền đứt, chữ phụ, thay chữ "Đề xuất … · chờ Head" | `ThangYThuc`, `khoiYThuc`, `BangLan`, `DauHoSo`, dòng chờ ở hồ sơ HV / lớp | SỬA |
| N298 ⑤ | Kết quả họp ở Lịch sử vi phạm, ngay dòng lần có họp, chỉ đọc; chưa họp thì không có dòng | `StudentYThucSection` | MỚI |
| N298 ⑤ | Nhãn bậc ở dòng việc họp của GĐCN / CX; BPXL không | `giaoViec.ts` (câu 1) | SỬA |

## 2. Máy chủ
- `board.ts`: dòng `thu_hoi` có `coTheKhoiPhuc`, cùng luật `quyenSuaXuLyGoc`. Hai vế đầu tính một lần mỗi HV; `lamXuLyDuocGiao` có đọc DB nên chỉ hỏi khi hai vế đầu sai và HV có dòng thu hồi. Kết quả họp đọc ngay trong câu `phu` sẵn có, quyền như Tuyến (`xemYThucHv`, người giữ / theo dõi phần họp, Head / CX chi nhánh); BPXL không nhận.
- `xemXuLy`: `chuaXuLy` thêm nhắc nhở còn chờ. `kiemViPhamThem` chặn thêm nhắc nhở đã rút và mục của lộ trình cũ (N203). Giữ luật PR-F: mỗi lần còn ≥ 1 vi phạm thật.
- **Lỗi có sẵn phải chữa cho N303:** PATCH `…/vi-pham` nhận CẢ danh sách, nên hai người cùng thêm thì người sau xoá mục của người trước, và Hoàn tác cũng xoá mất. Sửa: cùng đường đó nhận thêm `them` / `bo`, tính trong tx trên danh sách hiện tại; Hoàn tác gửi ngược lại. `violationIds` vẫn nhận như cũ.
- Thêm mục: không đổi bậc, không gửi Head lại. TVV đã báo PH xong thì đi đường bổ sung N159 sẵn có. Tin cho TVV do PR-87 gửi; nhắc nhở rời việc riêng của TVV do PR-90.
- **N309 (PTA duyệt 21/12):** lần xử lý thuộc lộ trình cũ chỉ xem cả ở máy chủ: mọi lệnh ghi (sửa, thu hồi, xin thu hồi, khôi phục, hoàn tác, trả lại, tệp, liên kết) → 403 "Lần này thuộc lộ trình cũ, chỉ xem". Một điều kiện chung `laLanLoTrinhCu` (`access.ts`), cùng điều kiện `chiXem` của panel. Head duyệt / từ chối đề xuất và máy tự chốt không chặn.

## 3. Các ca phải đúng
- Đã đếm trên bản chép 18/12: 12 lần `da_duyet` chưa ghi thực hiện đều được `migrate/prN278z.ts` (đã ở main) chuyển thành xong, nên bỏ nút không làm kẹt lần nào. Yêu cầu thu hồi đang chờ Head: 0, nên không chuyển nút "Rút yêu cầu thu hồi" (N125).
- Nhật ký giữ mọi lượt Đã thu hồi, Đã khôi phục (ai, lúc nào, lý do). Hoàn tác ngay sau khi bấm thì không để dòng (PTA 21/12, K5).
- Link và chuông cũ `mo=da-thuc-hien&xl=` (hồ sơ HV, hồ sơ lớp, `PanelViec`) mở đúng lần. Loại việc `da_thuc_hien` / `yt_thuc_hien` vẫn đọc được.
- Lưu hỏng: giữ chữ, báo lỗi tại ô. Lần có đề xuất đổi bậc đang chờ: Mô tả và vi phạm khoá như nay.
- Đóng / Quay lại về đúng nơi đã mở; không panel lồng panel.

## 4. Tốc độ + compute
Đo trước / sau bằng `tocDoDuong.ts`: hồ sơ HV, hồ sơ lớp, `/y-thuc/xu-ly/:id`, `/my-work`. Mục tiêu: +0 câu cho người xem thường; HV có dòng thu hồi và người xem không phải GVCN / Head: + vài câu. `XuLyDaXong` thêm khối việc cho lần đang mở: +1 request khi mở panel, không thêm lúc tải danh sách.

## 5. Phép kiểm (`prE.tests.ts`, mỗi ý hỏng trước, đạt sau)
1. Khôi phục từ dòng → bậc, việc TVV, phần họp về như cũ; Hoàn tác đảo lại. GV bộ môn, TVV: không có cờ, gọi thẳng 403.
2. Thêm nhắc nhở vào lần chờ Head / chờ TVV / chờ họp → vào lần đó, bậc giữ, hạn việc TVV giữ; Hoàn tác chỉ gỡ đúng mục vừa thêm. GV bộ môn, TVV 403.
3. Hai người cùng thêm: còn đủ cả hai. Nhắc nhở đã rút, mục lộ trình cũ, mục của HV khác: bị chặn.
4. Kết quả họp: GVCN, GĐCN, CX, Head thấy; BPXL không; chưa họp thì không có.
5. `/my-work`: `meeting_ket_qua` có bậc, `meeting_xep_lich` không có tên bậc ở bất kì trường nào.
6. Không còn nơi nhắc `XemXuLyPanel`; link cũ ra đúng lần.

Phép kiểm cũ phải sửa theo: khoảng 12 tệp nhắc `XemXuLyPanel` / "Đã thực hiện" (`panelUx3`, `pr6cPanelAp`, `prCvM1`, `prDonB`, `prN187`, `prN283`, `prYt4`, `prOv7a`, `prTuyenBam`…), `scripts/kiem-khuon-panel.mjs`, chữ Anh. Bảng từng chỗ vào `khop-khac-pr-e.md`, kèm bảng thao tác TRƯỚC → SAU và bảng K19.

## 6. Thứ tự làm và bấm thử
Máy chủ + phép kiểm → `XuLyDaXong` nhận đủ thao tác → chuyển nơi gọi, xoá `XemXuLyPanel` → `GopViPham` → Khôi phục ở dòng → badge, kết quả họp → "Thôi", chữ. Mỗi cụm một commit.
Lúc code mở mỗi màn vừa sửa một lần trên bản chép. Mức ① ở cuối đợt: ca 1, 2, 3, 4, 10, 14 của đề bài chung.

## 7. Trùng tệp
- `StudentYThucSection`, `ClassYThucCard`, `board.ts`, `shared/domain/yThuc.ts` chung với PR-90: E chỉ thêm trường và nút, không dời hàm. `xuLy.ts`: `xemXuLy`, `kiemViPhamThem`, `suaViPhamXuLy`; PR-87 gửi tin ở chính `suaViPhamXuLy`, cần giữ lời gọi của nhau khi gộp.

## 8. Câu hỏi cho PTA: duyệt cả bốn theo đề xuất (20/12)
Điều PTA kèm: ① chỉ nhánh việc họp của vi phạm; "Xếp lịch họp" không gửi tên bậc ở trường nào, "ghi kết quả họp" giữ; chip SOS giữ nguyên. ② TVV nhận việc bổ sung như N159. ③ mọi lối thêm / bớt qua một chỗ trong `suaViPhamXuLy`, luôn còn ≥ 1 vi phạm thật. ④ như đề xuất. Lần có đề xuất đổi bậc đang chờ Head: khối không dùng được thì ẩn, không để bấm rồi mới báo lỗi.
1. **`giaoViec.ts` là tệp của 87–90.** Nay dòng việc họp gửi tên bậc cho cả BPXL (`contextLabel`, nhánh meeting cuối `giaoViec.ts`), trái N63 ⑤; phép kiểm N282-6 mới soát panel, chưa soát dòng Công việc. Đề xuất: E sửa đúng mấy dòng đó, 87–90 không đụng.
2. **"Chưa hoàn tất" khi TVV đã báo PH xong nhưng chưa họp?** Đề xuất: vẫn cho thêm; TVV nhận việc bổ sung như N159.
3. **Thêm `them` / `bo` vào đường `…/vi-pham`** (mục 2)? Đề xuất: có, vì không sửa thì mất mục khi hai người cùng thêm.
4. **Dòng Nhật ký "Đã thực hiện"**: từ N278 máy tự ghi ngày và người lưu, nên lần nào cũng có, lặp với dòng "Xử lý · WL1" (E1 đang vẽ cả hai). Đề xuất: chỉ hiện khi ngày hoặc người khác với lúc lưu / duyệt.

## 9. PTA trả lời 21/12
① Hồ sơ lớp không được tăng số câu theo số lần thu hồi: đọc sẵn theo lô (`khoiPhucDuoc`). ② Nhật ký đủ dòng (mục 3). ③ Giữ tích sẵn vi phạm chưa quyết và nhắc nhở, "Chỉ ghi nhận" để trống. ④ Giữ: panel "Vi phạm bị trả lại" thấy nhắc nhở, không tự tích. ⑤ `CanLamEm`, `TomLanXuLy` không ai gọi từ trước PR-E: để nguyên, ghi vào mô tả PR. ⑥ Giữ luật cũ.
