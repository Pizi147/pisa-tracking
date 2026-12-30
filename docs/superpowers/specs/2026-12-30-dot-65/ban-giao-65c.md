# Bàn giao 65c: Checkpoint do Head xếp, công tắc theo lớp (N557)

Nhánh `claude/dot-65c-74f2a1` (kế hoạch ghi `claude/dot-65c`), nền `a2c284677`. Phép kiểm: `server/src/tests/prDot65c.tests.ts` (15 ca, đã thấy đỏ trước khi viết mã).

| Mục | Trước | Sau | Sửa ở đâu | Phép kiểm |
|---|---|---|---|---|
| 1 | Tự xếp tắt chung cho mọi lớp bằng một hằng trong mã | Mỗi lớp KET / PET có công tắc "Tự xếp Checkpoint" ở hàng lớp của Kế hoạch Test, mặc định tắt. Có nhật ký, Hoàn tác. Chỉ người sửa được lịch Test bấm được | cột `classes.cp_tu_dong`; `keHoachTest.ts` (`datCpTuDong`); PUT `/ke-hoach-test/cp-tu-dong`; `LopKeHoach.tsx` | 65c-1 |
| 2 | Không có | Bật: xếp trước đúng một lượt, cách lượt gần nhất của lớp `moc_lap` tuần, tuần đã qua thì lấy tuần này. Chưa có lượt nào thì chờ Head | `normal/regular.ts` (`luotCheckpointLop`, `sinhCheckpointKeTiep`, `quetCheckpoint`) | 65c-2 |
| 3 | Bật thì Head bị chặn xếp tay | Tắt: không sinh gì, lượt đã xếp giữ. Head xếp tay được cả khi bật | bỏ hai câu chặn ở `keHoachTest.ts` | 65c-3, 65c-4 |
| 4 | Tuần đề xuất theo lưới cố định từ khai giảng | Cùng một hàm với mục 2. Số đếm 1, 2, 3 theo thứ tự thật | `shared/domain/keHoachTest.ts` (`checkpointKe`) | 65c-2, 65c-4 |
| 5 | "Xếp cả lớp theo đề xuất" báo lỗi "chưa có tuần khai giảng" | Chạy được. Lớp đã có lượt sắp tới thì chỉ xếp HV còn thiếu, không dời HV đã có | `xepCaLopDeXuat` qua `xepHangLoat`; POST `/ke-hoach-test/cp-ca-lop` | 65c-5 |
| 6 | HV vào sau không có lượt lớp đang chờ | Có luôn, cả khi tắt. Lượt trước tuần HV bắt đầu thì không | `regular.ts` (`vaoLop`, `theoLopMoiKhiChuyen`); `luatLoTrinh.ts` | 65c-6 |
| 7 | `prTatCp` huỷ lượt tự sinh mỗi lần lên bản | Bỏ hằng `CONG_TAC_CP`, tệp và lời gọi `prTatCp` cùng lúc | `migrate.ts`, `migrate/prDot65c.ts` (chỉ thêm cột) | 65c-7 |
| 8 | "Test sắp tới" ở Lớp của tôi không có Checkpoint. Lịch Test ghi "Tuần này không có Test" khi lớp chưa từng xếp | Có Checkpoint. Lịch Test có dòng "Chưa xếp Checkpoint", Head bấm mã lớp là tới đúng lớp ở Kế hoạch Test | `tongQuan.ts` (`keTiepFt`), `canCham.ts` (`chuaXepCp`), `LichTestTab.tsx` | 65c-8 |
| 9 | "Checkpoint mỗi 6 tuần" (như đang tự chạy) | "Checkpoint cách 6 tuần". Nhập điểm lớp chưa có lượt: Head thấy "Xếp Checkpoint ở Kế hoạch Test.", người khác thấy "Head chưa xếp Checkpoint." | `LuoiThuong`, `ClassCreatePanel`, `CatalogAdmin`, `nhatKyQuanTri`; bản Anh `en/dot65c.ts` | `prDot50a` |
| 10 | Bốn tệp khoá luật cũ | Sửa theo luật mới, giữ ca còn đúng | `prTatCp`, `prOv6b2`, `prKetPet`, `prDot50a` | |

`prDeploy` DEPLOY-2g đổi số bước 94 → 95 vì migrate thêm một bước thêm cột. `seed/petSeed.ts`: bộ demo bật công tắc tạm để dựng lịch sử, cuối trả về tắt.

## Đã quyết (trả lời trong phiên 65c, 30/12: "Theo lớp mới")
**HV chuyển sang lớp liên tục khác:** Checkpoint chưa thi theo tuần của lớp mới. Lớp mới không có lượt sắp tới thì lượt chưa thi bị huỷ, như Progress / Final (N315). Kế hoạch không nói tới ca này, PTA ghi thêm vào `plan.md`. Hoàn tác chuyển lớp trả đúng lượt cũ (có phép kiểm).

## Cách hiểu đã chọn ở chỗ kế hoạch để ngỏ
- HV vào sau khi công tắc tắt: nhận mọi lượt sắp tới Head đã xếp. Khi bật: nhận lượt gần nhất, các lượt sau hệ thống xếp tiếp.
- Head bỏ lượt kế thì hệ thống không xếp lại số đó. Lượt ẩn từ 06/11 thì mở lại đúng lượt cũ, tuần mới.
- Hoàn tác của lần tắt là bật lại, nên có thể xếp ngay lượt đã tới hạn.

## Số đo trên bản chép
`mig.sqlite` chép ra scratchpad, migrate hai lần, công tắc tắt ở cả 123 lớp (8 lớp liên tục):

| | Trước | Lần 1 | Lần 2 |
|---|---|---|---|
| Checkpoint đã huỷ | 25 | 25 | 25 |
| Checkpoint đã xong | 12 | 12 | 12 |
| Checkpoint đang chờ | 5 | 5 | 5 |

- So từng lượt (trạng thái, lý do huỷ, tuần, lớp): 42 lượt giống hệt trước và sau.
- Lần 1 có 6 Final, 2 Progress bị huỷ: do bước N540 có sẵn trên main, không phải của 65c.
- Lần 2 không đổi gì trong các số đã đo (lượt theo loại và trạng thái, kỹ năng của lượt, lịch sử dời).

## Tốc độ + compute
- `/my-work`, chuông, Tổng quan không thêm lượt mạng.
- Lịch Test thêm tối đa một câu SQL, chỉ khi có lớp liên tục.
- `tocDo.run.js`: 99 đạt, trần `tocDoDuong.ts` giữ nguyên.
- `ponytail:` mở lại lượt ẩn 06/11 tốn 3 câu mỗi lượt, chỉ có 15 lượt loại này.

## Câu K19
| Mã | Trả lời | Phép kiểm |
|---|---|---|
| A1, A5 | Lượt sinh từ lớp: sau khi lượt gần nhất của HV xong, chỉ khi công tắc bật | 65c-2 |
| A4 [M] | Quét lại không thêm lượt trùng | 65c-2, 65c-3 |
| C4 [M] | Xếp cả lớp đi qua `xepHangLoat` sẵn có | 65c-5 |
| E1 [B] | Bật và Xếp cả lớp đều có "Hoàn tác (9)" ngay sau khi bấm | đã bấm thật |
| E5 [M] | Hoàn tác bật: gỡ đúng lượt vừa xếp và tắt lại. Hoàn tác xếp cả lớp: gỡ đúng lượt vừa xếp | 65c-1, 65c-5 |
| F1 | Hai câu chặn xếp tay không phải luật nên bỏ | 65c-4 |
| F3 [M] | GV gọi thẳng API: 403. Lớp không có Checkpoint: 400 | 65c-1, 65c-5 |
| G2, G3 [M] | Chuyển lớp theo lượt lớp mới, Hoàn tác trả về như trước | 65c-6 |
| H1 [M] | Đề xuất trên màn và lượt hệ thống xếp dùng chung `checkpointKe` | 65c-2, 65c-4 |
| I1, I2 [M] | Migrate hai lần, số ở trên | 65c-7, bản chép |
| I3 | Không đè lịch Head đã xếp. Deploy không cần làm gì thêm | 65c-7 |

B, D không áp dụng: không đổi việc, tuyến hay panel việc.

## Đã kiểm
- `tsc` máy chủ và web sạch.
- Các tệp phép kiểm liên quan (hơn 60 tệp, chạy từng loạt) đạt. `npm run check` đầy đủ chưa chạy, đúng kế hoạch.
- `prDeploy` DEPLOY-3b đỏ khi worktree không có `node_modules`; nối tạm thư mục gói thì cả tệp đạt.
- Soi giao diện tối: Kế hoạch Test ở 1440 và 1280, Lịch Test ở 1280. Không tràn ngang. Lịch Test ở 1440 chưa mở.
- `kiem.mjs`: các mục còn báo là mẫu có sẵn (viền bàn phím ở CSS chung, hàng lớp bấm cả hàng, ký tự ↔).

## Để bấm thử cuối
- Head: bật công tắc ở lớp KET thật, nhập đủ điểm lượt gần nhất, xem lượt kế hiện đúng tuần.
- Head: tắt công tắc, thêm một HV vào lớp đang có Checkpoint sắp tới, xem HV có luôn lượt đó.
- GV: "Test sắp tới" ở Lớp của tôi, dòng "Chưa xếp Checkpoint" ở Lịch Test chỉ là chữ, không bấm được.
- Bản tiếng Anh của hàng lớp và Lịch Test.

## Để sau
- HV từng thi một số Checkpoint ở lớp khác thì "Xếp cả lớp" bỏ qua HV đó ở số này. Head xếp riêng ở cột kế.
- `hasNextMilestone` (`classes.ts:770`): không nơi nào đọc nên không sửa.
- Kế hoạch Test báo cảnh báo React ở bảng (khoảng trắng trong `colgroup`, `LuoiKeHoach.tsx:152`), có từ trước, không thấy trên màn.
