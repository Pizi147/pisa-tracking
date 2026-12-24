# Bàn giao: GVCN chọn bước phối hợp SOS (N434)

Nhánh `claude/chon-buoc-sos`. Làm đủ Việc 1 đến Việc 6. Phép kiểm `N434-…` ở `server/src/tests/prN434.tests.ts`. Không đổi cấu trúc DB, không migrate, không chạm dữ liệu thật. Số liệu check ở mô tả PR.

## Trước và sau

| Lúc | Trước | Sau |
|---|---|---|
| HV vừa lên SOS | TVV, BPXL, CX, GĐCN có việc và tin ngay | chỉ GVCN có một việc "Chọn bước SOS", hạn hết ngày hôm sau |
| GVCN bấm "Mở tuyến" | không có | bước còn tích chạy ngay, hạn từ lúc bấm; bước bị bỏ đứng chờ Head / GĐCN |
| Head / GĐCN / Quản trị tự chọn | không có | bỏ là bỏ luôn, vẫn phải ghi lý do |
| Head Duyệt | không có | bước thành "Đã bỏ" kèm lý do GVCN gõ; GVCN Khôi phục được |
| Head Từ chối, hoặc GVCN Rút lại | không có | bước chạy, hạn từ lúc đó |
| Head im quá 3 ngày | không có | máy làm theo GVCN |
| GVCN quá hạn chọn | không có | đêm đó máy mở đủ bước, báo GVCN một tin |
| Tuyến đang mở từ trước | | không đổi |

## Tệp chính

- Máy chủ: `yThuc/chonBuocSos.ts` (mới) · `phoiHop.ts` · `sosCha.ts` · `tuyen.ts` · `duyet/loaiYeuCau.ts`, `yeuCau.ts` · `worklist/giaoViec.ts`.
- Web: `yThuc/KhoiChonBuoc.tsx`, `DaiChoBo.tsx` (mới) · `KhoiTuyen.tsx` · `congViec/PanelViec.tsx` · `duyet/DsDuyet.tsx`.
- Đường mới: `GET /phoi-hop-sos/:id/chon-buoc` · `POST …/mo-tuyen` · `POST …/mo-tuyen/hoan-tac`. `:id` là dòng "Chọn bước phối hợp".

## Chờ PTA

PTA đã nhận cách làm ở mục 1–8 và 10–14 (24/12). Mục 9 giữ như cũ, lý do ghi ở mục đó.

1. **HV chuyển lớp sau khi mở tuyến.** Lúc chưa chọn, việc chọn theo GVCN lớp mới. Mở tuyến rồi thì việc chính và các bước theo luật sẵn có (N219 A3), nên trước hạn có thể về GVCN lớp cũ. Kế hoạch ghi cả hai cách.
2. **Ai được mở tuyến.** Người đang giữ việc, GVCN lúc hạn, Quản lý. GVCN cũ còn mở được nếu việc quá hạn vẫn do họ giữ; đặc tả mục 5 ghi "theo GVCN mới".
3. **Lý do phải có ít nhất 3 chữ cái.** Nên "123" hay "....." bị chặn ở ô này, nhưng vẫn qua ở hộp bỏ việc của Đợt 27.
4. **Hạn việc chính lúc chưa chọn** bằng hạn việc chọn và không ai đổi được: dời được thì máy không bao giờ tự mở. Mở tuyến rồi tính lại từ lúc mở, lúc đó sửa hạn như cũ. Riêng "Học tiếp" vẫn kéo hạn chọn dài ra.
5. **Bỏ hết bước mà còn chờ duyệt:** hạn việc chính vẫn tính từ lúc mở tuyến.
6. **SOS mất rồi trở lại khi chưa chọn:** hạn chọn tính lại từ hôm trở lại.
7. **SOS mất, lượt bị huỷ, HV Lưu trữ hoặc MT mới thay lúc thẻ đang chờ:** thẻ tự đóng, bước giữ "đã bỏ" lý do hệ thống. Khi HV đang học thì GVCN bấm Khôi phục ở bước đó để chạy; máy không tự chạy lại. Riêng SOS mất rồi trở lại vì sửa điểm: bước tự chạy theo luật sẵn có và lý do GVCN đã gõ mất.
8. **Lượt chỉ có việc GVCN tự thêm** mà chưa có việc chọn: coi là tuyến cũ, không hỏi chọn bước (đúng chữ Q2).
9. **Bản tiếng Anh:** "Mở tuyến" là "Open route" theo khoá có sẵn, còn chữ "Tuyến" ở chỗ khác là "Flow". Giữ nguyên vì màn Ý thức lớp (`NhomYThucLop.tsx`) cũng dùng khoá này.
10. **Head giao tay.** Giao việc chính lúc chưa chọn: GVCN vẫn giữ việc chọn. Giao chính việc chọn: người được giao giữ tới khi mở tuyến.
11. **Hoàn tác "Mở tuyến" bị chặn** khi việc vừa sinh đã có người ghi, bình luận, thêm tệp, đổi giờ hạn hoặc thêm việc con.
12. **Head mở tuyến thay GVCN:** GVCN không có tin riêng.
13. **Điểm sửa trong lúc GVCN đang mở panel** làm bộ bước khác đi: bấm Mở tuyến thì báo "Các bước vừa đổi theo điểm" và tải lại, không chạy bước GVCN chưa thấy.
14. **Lượt của lộ trình đã có kết quả thi thật** mà chưa chọn bước: máy không tự mở (việc đó đã ẩn khỏi Công việc).

## Lượt chưa chọn bước mà bị đóng

MT mới thay, hoặc HV Lưu trữ rồi học lại: việc chính của lượt hiện "Hoàn thành". GVCN / Head bấm vào đó để mở lại, danh sách bước hiện lại, hạn chọn tính từ hôm nay. Hoàn tác trả đúng như trước. HV chưa học lại, lượt đã huỷ hoặc lộ trình đã đóng thì chưa mở lại được. Điểm sửa hết SOS thì không mở tay được; điểm về SOS thì máy tự hỏi lại.

## Sửa ở mã chung

Đường bỏ bước cũ của Head cũng đi qua ba chỗ này:

1. Hoàn tác "Huỷ quyết định" từng lỗi trùng khoá việc chính. Nay trả việc chính về trước, rồi mới trả các bước.
2. Hoàn tác từng làm mất dòng lịch sử việc chính tự xong. Nay giữ.
3. Huỷ một lần Từ chối từng làm việc chính khép nhầm. Nay bước về "đang chờ" trước.

Thêm: Mở lại một việc phối hợp trong lúc việc TVV đi kèm còn chờ nay báo 409 thay vì 400.

## Số đếm và báo cáo

- Mỗi lượt SOS là một việc của GVCN ở cả ba lúc (chưa chọn, chờ duyệt, đã duyệt).
- "Xong n/m" và "+n bước" không đếm việc chọn và bước chờ duyệt bỏ.
- Báo cáo quá hạn: lượt chưa chọn mà quá hạn vẫn tính.
- Meeting bị bỏ lúc chưa ai họp hiện một bước ✕ ở Tuyến, cả dòng cũ cùng kiểu.

## Để bấm thử cuối

| Vai | Bấm |
|---|---|
| GVCN | Công việc → "Chọn bước SOS" (dòng "n HV" mở ra từng HV) → bỏ một bước, gõ lý do, Mở tuyến → Hoàn tác → mở lại → Rút lại. Mở cùng việc từ chuông và từ hồ sơ HV. Tắt mạng lúc bấm Mở tuyến: chữ còn nguyên |
| Head | Chờ duyệt → thấy lý do ngay ở dòng → Duyệt, Từ chối, rồi Huỷ quyết định. Tự mở một tuyến có bỏ bước: không ra thẻ |
| GĐCN | Như Head; thêm: có việc ghi kết quả họp chỉ sau khi mở tuyến; không thấy thẻ của chi nhánh khác |
| TVV | Chưa mở tuyến: không có việc, không có tin. Mở rồi: có "Trao đổi với PH". Mở panel lúc chưa chọn: ô tích tắt |
| BPXL | Chỉ có việc sau khi mở tuyến; bước bị bỏ không hiện ở Công việc |
| CX | Có việc xếp lịch họp sau khi mở tuyến; bước Meeting đang chờ duyệt bỏ thì chưa có |

Trên bản chép dữ liệu thật: tuyến đang mở không đổi một dòng (`N434-1d` kiểm bằng dữ liệu mẫu).
