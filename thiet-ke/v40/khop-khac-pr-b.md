# PR-B (N234 mục 5) · Bảng vận hành 5 nhóm — khớp / khác

Mockup: `thiet-ke/v40/v40.html?k=a1…a11, ma1…ma3` (`v40-a.js`). Web: seed demo, vai 2 (QL), khung mặc định W1–W4 SEP.
Ảnh cặp (KHÔNG commit, luật 08/12): `cap-a1-1440`, `cap-a3-1440`, `cap-a4-1440`, `cap-ma1-375`, `cap-ma2-375` (.png, tối).

## Bảng truy vết khung → thành phần → ảnh

| Khung | Thành phần web | Ảnh | Kết quả |
|---|---|---|---|
| A1 bảng 5 nhóm: Người · Vai · Chưa làm (quá hạn) × 5 nhóm · Trong khung: Chưa làm · Quá hạn · % quá hạn (trễ / tới hạn) | `BangVanHanh` cột `nhom` + `SoNhom` "6 (2)", `ptChu` | cap-a1-1440 | KHỚP |
| A1 dải 3 số trong khung (Chưa làm · Quá hạn bấm được · %) | `DaiChiSo cot={3}` | cap-a1-1440 | KHỚP |
| A1 hàng chân "Chưa có người giữ" | `hangChan` (chữ phụ một dòng) | cap-a1-1440 | KHỚP |
| A2 ▸ tách vai | dòng phụ `con` (GIỮ v32) | — | GIỮ (seed không có người nhiều vai trong khung) |
| A3 bấm ô nhóm → panel người, tab Chưa làm · Quá hạn · Trễ · Đã xong + ô Nhóm | `PanelViec` + `HangTab` + `OChon` nhóm | cap-a3-1440 | KHỚP (khác nhỏ dưới) |
| A4 bấm Quá hạn ở dải → panel cả phạm vi, nhóm theo người, "Chưa có người giữ" cuối | `PanelViec` `nguoi: null` | cap-a4-1440 | KHỚP |
| A5 xếp theo % (▼) | xếp ở tiêu đề (N123, GIỮ) | — | GIỮ |
| A6 ⓘ Cách tính đầu thẻ | `DauThe` hộp 6 dòng | — | KHỚP ([XM-A1] dưới) |
| A7 lọc vai | `OChon` vai (GIỮ) | — | GIỮ |
| A8–A11 tải · khung rỗng · rỗng · lỗi | trạng thái sẵn có, chữ "Không có việc nào của {vai} trong {khung}." | — | GIỮ |
| ma1 thẻ 375: tên · vai / 3 số / dòng nhóm có việc | thẻ 375 | cap-ma1-375 | KHỚP (khác nhỏ dưới) |
| ma2 panel 375 | `PanelViec` toàn màn | cap-ma2-375 | KHỚP (khác nhỏ dưới) |
| BỎ: cột Đúng hạn · Trễ · Ngày trễ TB · Đã xong, chữ "Hôm nay" | — | — | BỎ theo mockup |

Tỉ lệ khớp: 5/5 khung đã chụp KHỚP về bố cục, cột, chữ, màu số; ≥ 90 %.

## Thao tác TRƯỚC → SAU PR

| Thao tác | Trước | Sau |
|---|---|---|
| Xem số theo người | Đúng hạn · Trễ · Ngày trễ TB · Đang quá hạn · Đã xong | 5 nhóm "chưa làm (quá hạn)" + Chưa làm · Quá hạn · % quá hạn trong khung |
| Bấm số của người | panel người (tab theo trạng thái) | GIỮ; bấm ô nhóm → panel lọc sẵn nhóm đó; tab Chưa làm · Quá hạn · Trễ · Đã xong |
| Bấm số ở dải | panel cả phạm vi | GIỮ (Chưa làm / Quá hạn trong khung) |
| Đổi khung · vai · tìm người · chi nhánh · ▸ tách vai · xếp tiêu đề | có | GIỮ |
| Xuất Excel | cột cũ | GIỮ nút; mỗi nhóm 2 cột (Chưa làm · Quá hạn) + Trong khung: Chưa làm, Quá hạn, % quá hạn, Trễ, Tới hạn |

Không mất thao tác nào.

## Bấm thử theo vai (Playwright tự viết, seed)
QT: 16 dòng, ô nhóm mở panel, đổi khung → số đổi, 0 lỗi trang · QL: 10 dòng, như trên · GĐCN: như QL · GV: không có tab Bảng vận hành.

## Khác
- Panel 1440: tên người và "vai · khung" hai dòng; danh sách có dòng nhóm theo vai ("GV 19") — đầu panel / nhóm theo vai dùng chung `PanelViec` sẵn có, GIỮ.
- 375: dải 3 số xếp 2 + 1 (mockup 3 cột) — `DaiChiSo` dùng chung mọi tab Phân tích, 3 cột ở 375 làm chữ xuống 5 dòng như mockup tự cho thấy.
- 375 panel: hàng tab có số cuộn ngang ở 375 (mờ mép) — `HangTab` dùng chung.
- Dữ liệu seed chỉ có việc Chấm bài trong khung mặc định → 4 nhóm còn lại hiện 0 mờ; bố cục ô "6 (2)" đã kiểm ở cột Chấm bài.

## [XM]
- [XM-A1] ⓘ Cách tính giữ ở đầu thẻ (`DauThe`) theo PTA chốt 16/12 — L15 chỉ cấm ⓘ trong panel.
- [XM] Sổ việc không lưu `nhomChuyenLop` → "Trao đổi với PH · Chuyển lớp" tính ở nhóm Ý thức thay vì Hồ sơ (`ponytail:` ở `shared/domain/vanHanh.ts` `nhomVh`); sửa khi sổ lưu nhóm.
- [XM] Hai dòng "khác" dùng chung (`DaiChiSo` 3 cột ở 375, `HangTab` cuộn ở 375) — nếu chủ SP muốn sát mockup thì sửa component chung ở PR riêng.

## Tốc độ + compute
Số câu trước (main) = sau: QL `/phan-tich/van-hanh?cn=1` 4 · QT `?cn=1` 4 · QT không cn 82 (trần `tocDoDuong.ts`) · panel `nguoi=7` 8 · panel cả phạm vi 8 · panel `nguoi=0` 6. Vẫn một GET cho bảng; ô Nhóm lọc trên dữ liệu đã nạp (0 request thêm).
- Cột panel "Tình trạng" (mockup) → "Trạng thái": một khái niệm một tên (phép kiểm S3 (5) cấm "Tình trạng").
