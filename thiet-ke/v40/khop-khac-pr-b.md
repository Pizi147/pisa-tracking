# PR-B (N234 mục 5) · Bảng vận hành 5 nhóm — khớp / khác

Mockup: `thiet-ke/v40/v40.html?k=a1…a11, ma1…ma3` (`v40-a.js`). Web: seed demo, vai 2 (QL), khung mặc định W1–W4 SEP.
Ảnh cặp (KHÔNG commit, luật 08/12): `cap-a1-1440`, `cap-a4-1440`, `cap2-a3-1440`, `cap2-ma1-375`, `cap2-ma2-375`, `cap2-ma3-375-{mockup,web}` (.png, tối; cap2 = chụp lại 16/12 sau sửa 375).

## Bảng truy vết khung → thành phần → ảnh

| Khung | Thành phần web | Ảnh | Kết quả |
|---|---|---|---|
| A1 bảng 5 nhóm: Người · Vai · Chưa làm (quá hạn) × 5 nhóm · Trong khung: Chưa làm · Quá hạn · % quá hạn (trễ / tới hạn) | `BangVanHanh` cột `nhom` + `SoNhom` "6 (2)", `ptChu` | cap-a1-1440 | KHỚP |
| A1 dải 3 số trong khung (Chưa làm · Quá hạn bấm được · %) | `DaiChiSo cot={3}` | cap-a1-1440 | KHỚP |
| A1 hàng chân "Chưa có người giữ" | `hangChan` (chữ phụ một dòng) | cap-a1-1440 | KHỚP |
| A2 ▸ tách vai | dòng phụ `con` (GIỮ v32) | — | GIỮ (seed không có người nhiều vai trong khung) |
| A3 bấm ô nhóm → panel người, tab Chưa làm · Quá hạn · Trễ · Đã xong + ô Nhóm | `PanelViec` + `HangTab` + `OChon` nhóm | cap2-a3-1440 | KHỚP (khác nhỏ dưới) |
| A4 bấm Quá hạn ở dải → panel cả phạm vi, nhóm theo người, "Chưa có người giữ" cuối | `PanelViec` `nguoi: null` | cap-a4-1440 | KHỚP |
| A5 xếp theo % (▼) | xếp ở tiêu đề (N123, GIỮ) | — | GIỮ |
| A6 ⓘ Cách tính đầu thẻ | `DauThe` hộp 6 dòng | — | KHỚP (XM-A1: PTA chấp nhận) |
| A7 lọc vai | `OChon` vai (GIỮ) | — | GIỮ |
| A8–A11 tải · khung rỗng · rỗng · lỗi | trạng thái sẵn có; khung + vai rỗng (A9 / ma3): `RongDau goi` khối giữa thẻ, gợi ý "Chọn khoảng tuần dài hơn hoặc vai khác." + Xem Toàn bộ · Mọi vai; số 0 mờ; % "0 việc tới hạn" | cap2-ma3-375 | KHỚP |
| ma1 thẻ 375: tên · vai / 3 số / dòng nhóm có việc | thẻ 375 | cap2-ma1-375 | KHỚP (`DaiChiSo ba375`: 3 cột ở 375) |
| ma2 panel 375 | `PanelViec` toàn màn | cap2-ma2-375 | KHỚP (`HangTab gon375`: 4 tab một hàng, không cuộn) |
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
- Prop mới, mặc định KHÔNG đổi (chỉ Bảng vận hành bật): `DaiChiSo ba375` (375: 3 cột, đệm 8/10, số 20 px — v40.css `.o-kpi`), `HangTab gon375` (dưới 640: đệm tab 3 px, badge 4 px, không cuộn, không vừa thì xuống dòng), `RongDau goi` (khối rỗng giữa thẻ — v40.css `.rong-the`).
- Soi ✕ panel: 1440 tâm ✕ = tâm tên (0 px). 375 lệch 3 px — có sẵn ở `KhungPanel` mọi panel ([XM] dưới).
- Panel 1440: tên người và "vai · khung" hai dòng; danh sách có dòng nhóm theo vai ("GV 19") — đầu panel / nhóm theo vai dùng chung `PanelViec` sẵn có, GIỮ.
- Dữ liệu seed chỉ có việc Chấm bài trong khung mặc định → 4 nhóm còn lại hiện 0 mờ; bố cục ô "6 (2)" đã kiểm ở cột Chấm bài.

## [XM]
- XM-A1 (đã chốt): ⓘ Cách tính giữ ở đầu thẻ (`DauThe`) — PTA 16/12: mockup đã duyệt mới hơn L15, khung thắng.
- [XM] Sổ việc không lưu `nhomChuyenLop` → "Trao đổi với PH · Chuyển lớp" tính ở nhóm Ý thức thay vì Hồ sơ (`ponytail:` ở `shared/domain/vanHanh.ts` `nhomVh`); sửa khi sổ lưu nhóm.
- [XM] 375: ✕ panel (44 × 44, `self-start`) thấp hơn tâm tên 3 px ở MỌI panel (`KhungPanel` h2 `max-sm:py-2` cao 38) — sửa = h2 375 cao 44, đổi đầu mọi panel → PR riêng nhỏ, chụp lại các panel 375.

## Tốc độ + compute
Số câu trước (main) = sau: QL `/phan-tich/van-hanh?cn=1` 4 · QT `?cn=1` 4 · QT không cn 82 (trần `tocDoDuong.ts`) · panel `nguoi=7` 8 · panel cả phạm vi 8 · panel `nguoi=0` 6. Vẫn một GET cho bảng; ô Nhóm lọc trên dữ liệu đã nạp (0 request thêm).
- Cột panel "Tình trạng" (mockup) → "Trạng thái": một khái niệm một tên (phép kiểm S3 (5) cấm "Tình trạng").
