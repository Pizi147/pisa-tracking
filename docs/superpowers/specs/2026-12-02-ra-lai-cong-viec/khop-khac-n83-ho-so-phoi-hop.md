# N83 · Hồ sơ HV — việc con Phối hợp quá hạn theo người giữ lúc hạn (việc 2 sau đêm 03/12)

Luật: N83 (việc tồn đọng thuộc GV giữ lúc phát sinh / lúc hạn) + N91 (việc con Phối hợp SOS).

| Ca | Trước | Sau |
|---|---|---|
| Đổi GVCN sau hạn — GVCN CŨ mở hồ sơ HV | Không thấy việc con quá hạn của mình (chỉ GVCN đang giữ lớp đọc Phối hợp) | "Của bạn" có việc con quá hạn, bấm mở panel việc con như Công việc |
| Đổi GVCN sau hạn — GVCN MỚI mở hồ sơ HV | Việc quá hạn của GVCN cũ nằm ở "Của bạn" (sai người) + "SOS · HV" một mình | Việc đó ở "Người khác" đứng tên GVCN cũ; không "SOS · HV" một mình (khớp Công việc N91-10) |
| HV CHUYỂN LỚP sau hạn — GVCN lớp cũ | Công việc lẫn hồ sơ HV đều KHÔNG có việc (câu đọc theo lớp em đang học) | Công việc + hồ sơ HV có việc quá hạn (em chuyển đi trong 30 ngày, N81), làm được (quyền `lucHanCuaToi` sẵn có) |
| HV chuyển lớp sau hạn — GVCN lớp mới | Công việc: không có (đúng); hồ sơ: ở "Của bạn" (sai) | Hồ sơ: "Người khác" đứng tên GVCN cũ |

Một hàm: `nguoiGiuPhoiHop` (server/src/yThuc/phoiHop.ts) — Công việc (`mywork.ts`) và hồ sơ HV (`viecHocVien.ts`) cùng gọi; bỏ phép tính `nguoiLucHan` viết riêng trong `mywork.ts`.
`dongPhoiHopTheoViec(…, { cuTu })` thêm em đã chuyển khỏi lớp (enrollment `transferred`, `ended_at ≥ cuTu`, không còn học lớp nào trong danh sách) — đánh `em.cu`:
việc của em này chỉ thuộc GVCN lúc hạn, không ai ở lớp cũ nhận phần chưa quá hạn.

Không đổi giao diện (dòng việc / panel sẵn có). Không mất thao tác.

Phép kiểm: `prN91` N91-11 (đổi GVCN — hồ sơ HV hai phía), N91-12 (HV chuyển lớp — Công việc + hồ sơ HV hai phía, GVCN cũ mở / Hoàn thành được).

Tốc độ + compute: `/my-work` "Của tôi" GVCN — cùng MỘT câu Phối hợp (thêm vế enrollment `transferred` trong câu, không câu mới). Hồ sơ HV: GVCN lớp KHÁC (đang / thôi trong
30 ngày) mở hồ sơ một HV +1 câu (lọc theo HV — trước 0 câu); người giữ lớp em đang học không đổi; vai khác 0 câu. `nguoiLucHan` một câu chỉ khi có việc quá hạn (như cũ).

Logic máy chủ (người giữ việc, quyền) → PTA `/code-review high`.
