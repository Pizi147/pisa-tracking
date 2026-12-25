# Đợt 28d · Làm nốt phần 28 để lại (N456, tiếp N437)

Chủ SP 25/12: "Làm nốt các phần liên quan đến 28b đi". Phần "bị từ chối thì không đọc trước" đã có PR #3472 (N453). Đợt này là các mục trong "Việc để sau" của Đợt 28.

Không màn mới, không migrate, không đổi luật, quyền, câu báo, nội dung trả về.

Nhánh cắt từ `claude/dot-28b-ghep` (PR #3472, chưa vào main) vì cùng sửa `routes/index.ts`, `mgmttasks.ts`, `yThuc/`. #3472 vào main trước thì gộp main; PR 28d đổi base sang main trước khi gộp (K24).

## Việc, mỗi dòng một commit

| # | Lần lưu / trang | Chỗ sửa | Nay | Đích |
|---|---|---|---|---|
| 1 | Ghi vi phạm nhiều HV | `POST /violations/nhieu` và hàm trong `yThuc/` | 29–66 lượt | bớt ít nhất một nửa, không tăng theo số HV |
| 2 | Sửa lại kết quả PA | `cases/cases.ts` `suaKetQua` | đo trước | ngang `updateResult` sau 28a (14–21) cho sửa chữ; đường đảo lại thì gộp được tới đâu ghi tới đó |
| 3 | Tạo việc giao tay | `worklist/mgmttasks.ts` `createMgmtTask` | đo trước | ngang `updateMgmtTask` sau 28a (15–19) |
| 4 | Sửa việc giao tay | `worklist/mgmttasks.ts` `editMgmtTask` | đo trước | như trên |
| 5 | Trang Case, đuôi thẻ Xin ý kiến | `duyet/yeuCau.ts` `theCuaDoiTuong` + `napNguCanh`, gọi ở `cases.ts` 2667, 2692, 2743, 2744 | 11 lượt | bớt phần nối tiếp: gộp hai lời gọi `intervention` và `sos_case` đi một lượt |
| 6 | `/ref/branches` | `routes/index.ts:329` `chiNhanhXem` | hai chỗ chép cùng thân | gọi chung một hàm |
| 7 | `PRAGMA`, câu kiểm phiên, câu hỏi bảng lúc hàm vừa dậy | `auth.ts` | đi lẻ | **đo trước; dưới 20 ms mỗi lần dậy thì bỏ**, ghi số vào bàn giao |

**Cách làm 1–4:** đúng khuôn 28a: bọc hàm bằng `ghiGop`, câu đọc vốn đứng trước `BEGIN` vào `docTruocGhi`, câu đọc sau khi giữ khoá vào `docKhiMo`. Không dời câu đọc nào từ trong giao dịch ra ngoài. Hàm khai báo không được nuốt `DUNG_GOM`. Đích phải đổi luật hoặc thứ tự ghi mới tới thì dừng ở mức gộp được.

`suaKetQua` gọi `updateResult` bên trong: `updateResult` đã có `ghiGop`, lồng nhau thì chạy thẳng, không bọc hai lần. `editMgmtTask` còn được gọi từ `deNghiHan.ts` (71, 86): kiểm cả hai đường.

**Không làm:** không đuổi đích 6 lượt của Việc 3 và 5a (PTA nhận số đã đo); không đụng web; không đụng `/my-work`.

## Phép kiểm (viết trước), `prDot28d.tests.ts`

Dùng khung `khungGhiGop.ts`. Mỗi việc 1–4:
- Câu trả lời và mọi bảng giống hệt giữa bật gộp và `GHI_GOP=0`, đủ ca: một HV, nhiều HV, một HV trong nhóm không hợp lệ, có tệp, có Hoàn tác ngay sau đó.
- Mất kết nối ở từng câu ghi: hoặc lưu đủ, hoặc không lưu gì; web nhận lỗi.
- Hai người cùng sửa: người sau nhận đúng câu báo như nay.
- Người không có quyền: cùng mã, cùng câu báo, không đọc nhiều hơn trước (N453).
- Trần lượt vào `TRAN_LUOT_GHI` ở `tocDoDuong.ts`.

Việc 5, 6: nội dung trùng từng ký tự với mã cũ, mọi vai. Chạy lại toàn bộ `prDot28a`, `prDot28b2` và `tocDo.run.js`.

Gỡ bản sửa ra thì phép trần phải đỏ.

## Tốc độ + compute (K18) và quyền (K19)

Mô tả PR có bảng lượt mạng trước, sau cho từng dòng 1–7 và bảng `mã câu | trả lời | phép kiểm` (`docs/pta/cau-hoi-logic.md`).

`npm run check` đầy đủ, EXIT 0, đủ các bước `kiem-*`. PTA đo lại trên bản chép dữ liệu thật ở máy (phiên cloud không có).

Bàn giao: `ban-giao-dot-28d.md` cùng thư mục, có mục "Để bấm thử cuối" và "Chờ PTA".

## Giao

Opus 5.6 · high. Phương án B: Sonnet 5.6 · high cho việc 5, 6. Một phiên, một nhánh, một PR nháp. Skill: `karpathy-guidelines`, `ponytail` full, `/ponytail-review` trước khi mở PR.
