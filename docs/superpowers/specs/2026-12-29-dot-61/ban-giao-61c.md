# Bàn giao Đợt 61c · phần còn lại của lô 2, lô 3

Nhánh `claude/dot-61c-loi-bam-thu`, tách từ `1f72a731e`. Đủ 16 ý: 13 đến 22, 24 đến 29. Không migrate, không đổi quyền, không đổi người nhận tin. Chưa chạy `npm run check` đầy đủ.
Phép kiểm: `server/src/tests/prDot61c.tests.ts` (đăng ký cuối `run.ts`), viết đỏ trước rồi sửa. Chữ mới có bản Anh ở `shared/i18n/en/dot61.ts`.

## Lô 2

| Ý | Nguyên nhân | Sửa ở đâu | Đã kiểm |
|---|---|---|---|
| 13 | Web đếm cả PA do chính lần ghi đó mở | `cases.ts` `moSuaKetQua` trả `conPaChay`; `CapNhatTuan.tsx` `SuaKetQuaPanel` đọc từ đó | D61-13. Chưa bấm thật trên màn |
| 14 | Xếp bù, Hoàn tác, mở lại PA không báo Tuyến tải lại; "đến MTn · W…" lấy tuần từ hạn của PA | `CasePanel.tsx` `lamMoiViec`; `TUAN_MT_KE_SQL` (`shared/domain/lichMt.ts`), `mtKeVaTuan` (`cases.ts`), `caseLop.ts`, `sosAuto.ts`, `chonPa.ts`. Mốc và hạn giữ nguyên | D61-14; bấm Xếp bù: hạn 29/12 thành 05/01, chữ vẫn "đến MT3 · W4 DEC" |
| 15 | Thẻ PA không có chữ cho PA bị từ chối | `CasePanel.tsx` | D61-15, ảnh |
| 16 | Thẻ Đề xuất PA dùng nhãn của thẻ Đổi PA | `duyet/loaiYeuCau.ts` `nhanHt: 'Vẫn chạy'` | D61-16, ảnh |
| 17 | Mỗi nơi tự suy trạng thái PA; PA chờ Head duyệt bị đếm là đang chạy | `ttPa`, `tomPa` (`hoSoHocVien.ts`), dùng ở `BangHoSoLop`, `MoRongSos`, `hocVienSos.ts`; `paChay.n` không đếm PA chờ duyệt. Trần 3 PA vẫn tính cả PA chờ (N157) | D61-17, ảnh |
| 18 | Panel nhiều HV ghi cứng "Mô tả Case" và mã `progress1`; dòng ví dụ dài đè nhãn dưới | `CaseLo.tsx`, `NganCase.tsx`, `tenViecCaseTheoNhom`, `OMau.tsx` | D61-18, ảnh nhóm 8 HV: "Xác nhận Case · 8 HV", "Progress" |
| 19 | Đúng luật, không sửa: MT chưa đủ kỹ năng chưa thành mốc của Case (N134, N271, N484) | | Đọc luật và mã |
| 20 | Mọi câu hỏi mở lại Case dùng chung một nút | `cases.ts` `moLaiCaseXong` nhận chữ nút: "Mở lại và xoá", "Mở lại và hoàn tác" | D61-20. Chưa bấm thật trên màn |
| 21 | Nhật ký kể thứ không có; dải "Chỉ … làm được" không xét quyền kết thúc sớm PA của GVCN; Rút lại trong Case không có Hoàn tác | `theoDoiViec.tsx`, `CasePanel.tsx` (`rutYeuCau`) | D61-21; bấm Rút lại rồi Hoàn tác, thẻ về Chờ duyệt |

## Lô 3

| Ý | Nguyên nhân | Sửa ở đâu | Đã kiểm |
|---|---|---|---|
| 22 | Đổi GV về rồi đổi lại mở phiếu mới trống, chữ cũ nằm ở phiếu đã huỷ | `mangChuBanGiao` (`banGiaoGv.ts`), gọi từ `phanCongGv.ts`. Chữ mới hơn thắng, giữ người viết và ngày viết. Hoàn tác chỉ chặn khi có góp ý viết SAU lần lưu | D61-22a đến 22f; 27 lượt trên bản chép dữ liệu thật (đổi về rồi đổi lại, GV thứ ba, lớp khác, phiếu đã xác nhận, Hoàn tác), 0 sai |
| 24 | Ô tự lưu khi rời ô, bấm việc khác là hộp hỏi hiện trước khi lưu xong | `KhungPanel.tsx`: lưu xong thì đi tiếp, hộp hiện chậm 0,3 giây ở phiếu tự lưu; `banGiaoChung.tsx`: đang lưu vẫn tính là chưa lưu | D61-24; bấm thật: không hỏi; chặn mạng thì vẫn hỏi, chữ còn |
| 25 | Case tên trống ghi "Case" | `banGiao.ts`: "Reading không đạt" hoặc "Case Reading" | D61-25, ảnh |
| 26 | Khung việc coi lần sửa nào cũng là giao việc mới | `khoVuaSinh.ts` `xong`, `HangVuaSinh.tsx`, `ChuyenLopPanel.tsx`: chỉ đổi tuần ghi "Đã đổi ngày", sửa khác ghi "Đã lưu quyết định chuyển lớp" | D61-26, bấm thật |
| 27 | Quyết định huỷ thì phiếu trả 403, web ghi "Không có quyền" | `util.ts` `daHuy` (410); `banGiao.ts`, `banGiaoGv.ts`; `ui.tsx`. Người từng mở được thấy "đã huỷ", vẫn không đọc được nội dung; người ngoài vẫn 403 | D61-27, bấm thật |
| 28 | Mã tuần có năm dài hơn ô; cột cuối bảng HV không chừa chỗ cho nút chữ | `index.css` `.pc-o-tuan` 156 px, `BoChonThoiGian`, `HoSoGiaoVienPage`, `BangHoSoLop` | D61-28; đo ở 1440 và 1280: đủ chữ, không tràn |
| 29 | Mô tả chỉ kể môn của dòng đầu; "n bài chưa làm" thiếu bản Anh | `monBanGiaoCua` (`banGiao.ts`), `dongMacDinh.ts`, `en/dot61.ts` | D61-29, ảnh |

## Phép kiểm cũ đổi theo
`prBanGiaoGv` (phiếu đổi GV huỷ) và `dot57b` 57b-6 (quyết định huỷ): 403 thành 410, do ý 27. Vẫn chặn đọc.

## [XM]
- **Ý 19.** Có muốn dòng Case hiện thêm điểm tạm của MT mới, ghi rõ là tạm?
- **Ý 20.** Hai câu hỏi khác lúc lưu kết quả vẫn ghi "Mở lại và lưu" (đúng việc nó làm). Case chốt bằng thẻ Head duyệt thì xoá kết quả PA không hỏi và Case vẫn chốt, như trước.
- **Ý 21.** Thẻ Đề xuất PA và thẻ xin không theo dõi: máy chủ chưa có đường hoàn tác rút, nên rút xong không có nút Hoàn tác. Chưa gộp Nhật ký với Lịch sử của Case.
- **Ý 22.** Phiếu cũ đã xác nhận cũng mang chữ sang phiếu mới: điền sẵn, GV cũ xác nhận lại. Bàn giao chuyển lớp ra lệnh lại thì không đụng.
- **Ý 25.** Phiếu đã xác nhận trước đây chụp sẵn chữ "Case", vẫn hiện như cũ.
- **Ý 29.** Dòng Tuyến ở bản Anh "GVBM bàn giao môn R" chưa dịch hết.

## Để bấm thử cuối
- Ý 13: sửa kết quả cuối từ Tiếp tục theo dõi sang Chốt Case, đọc chữ nút lưu.
- Ý 20: xoá kết quả đã chốt Case, đọc hộp hỏi.
- Đổi GV, GV cũ viết góp ý, đổi về, đổi lại: phiếu mới có sẵn chữ; Hoàn tác từng bước.
- GV gõ phiếu bàn giao rồi bấm ngay việc khác, lúc mạng chậm.
- Head huỷ quyết định chuyển lớp khi GV lớp mới đang mở phiếu.
- GVCN mở Case của GV khác: không thấy dải "Chỉ … làm được" khi có nút Kết thúc PA.
