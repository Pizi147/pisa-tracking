# Bàn giao N221 — Tuần bắt đầu lộ trình + lịch MT (14/12)

Luật: `plan.md` dòng `| N221 |`. Nhánh `claude/n221-mt-tuan-a95442`.

## Đã làm
- ⓐ `updateCycle` gọi `apLichMacDinh(…, { theoMoc: true, khongVeQua: true })` — mọi vai: không dời MT về tuần đã qua; lượt đang ở tuần đã qua đứng yên. Câu xem trước `cauMtSeDoi` cùng luật.
- ⓑ `kiemTuanSauLoTrinhTruoc` (cycles.ts): Tuần bắt đầu < tuần lộ trình trước kết thúc → 400 `TUAN_TRUOC_LO_TRINH_TRUOC`; Quản trị bỏ qua, nhật ký `cycle.update` có `_nguon` + `_somHonLoTrinhTruoc`. Chỉ khi tuần ĐỔI. Dùng cả ở xem trước Sửa cả lớp (không thêm câu: lộ trình trước nạp sẵn).
- Web: lỗi hiện tại ô Tuần bắt đầu (`oCuaLoi`).
- Kiểm: `prN221` (6 ca). Trần câu `doiTuanBatDau` 35→36.
- `scripts/n221-liet-ke.mjs` (chỉ đọc): liệt kê lộ trình bị lùi + lượt auto chưa điểm ở tuần trước Tuần bắt đầu.

## Số câu
PATCH /cycles đổi tuần: QL 23→24, TVV 25→26. Sửa cả lớp 1 HV đổi tuần: QL 38→39, TVV 41→42.

## Thử bản chép thật (11/12)
MB FT 572: GVCN gõ sớm → 400; Quản trị gõ 14/09 → MT giữ nguyên, nhật ký đúng; gõ lại đúng → lịch y cũ.

## Trước deploy
Gõ lại tuần đúng cho HV bị lùi (9 HV MB FT 572 + danh sách `n221-liet-ke` in ra trên DB mới nhất) TRƯỚC khi deploy.
Đã dựng trên bản chép (hôm nay 14/12): mã cũ lùi 1 HV lớp này về 14/09 → MT1 19/10, MT2 30/11, MT3 28/12; mã mới gõ lại 23/11 →
MT1 19/10, MT2 30/11 (đứng yên, tuần đã qua), chỉ MT3 về 08/03/2027. Tức sau deploy gõ lại KHÔNG kéo MT ở tuần đã qua về.
Đã cân nhắc, KHÔNG làm (PTA 14/12: sau PR MT không còn lùi về tuần đã qua, ca này chỉ còn ở dữ liệu cũ → sửa một lần trước deploy): khi đổi Tuần bắt đầu, lượt tự xếp chưa điểm ở tuần SỚM HƠN Tuần bắt đầu mới thì kéo về tuần gợi ý (không bao giờ về tuần đã qua) —
nằm trước lộ trình nên chắc chắn xếp sai; lượt ở tuần đã qua nhưng từ Tuần bắt đầu trở đi vẫn đứng yên (có thể đã thi, chờ điểm). Ca 572: MT1 về được, MT2 vẫn phải sửa tay.
