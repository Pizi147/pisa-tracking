# Plan chạy tiếp đợt "Tuyến gọn + Vi phạm" (PTA Plan, 20/12)

Trạng thái: **chủ SP duyệt 20/12, đợt 1 đã mở** (PR-75, PR-77, PR-81, mockup v44; id session ở `docs/pta/trang-thai.md`). Luật: `grep -n "^| N279 \|^| N28[0-9] " plan.md`. Kế hoạch gốc: `ke-hoach.md`.
Đã kiểm 20/12: main f052b17ef, không PR mở, chưa có nhánh `pta/*` trên GitHub, RAM trống 1,7 GB (chỉ đủ một check).

## 1. Lịch chạy

| Đợt | Mở cùng lúc | Điều kiện mở |
|---|---|---|
| 1 | PR-75 · PR-77 · PR-81 · mockup v44 | chủ SP duyệt plan này |
| 1b | PR-82 (N287) | chủ SP duyệt 20/12, mở ngay từ main; mở PR sau khi PR-75 merge |
| 1c | PR-84 (N291, chuyển lớp bổ sung) | chủ SP chốt 20/12 khuya, đang chạy |
| 2 | PR-76 · PR-79 | PR-75 và PR-82 đã merge (trùng `mgmttasks.ts`, `sosCha.ts`) |
| 2b | PR-78, PR-80 (cloud): bấm thử + ảnh ở máy | khi PR cloud mở |
| 3 | PR-C · PR-D | mockup v44 duyệt; C sau PR-79; D sau PR-78 |
| 4 | PR-E · PR-F | PR-D đã merge; E sau PR-76 |
| 5 | PR-83 (N287, việc tính lúc đọc) | PR-82 đã merge; kế hoạch viết lúc đó |
| 5b | PR-85 (N292, nhãn trạng thái đồng bộ + bỏ "còn n ngày" + khung unslop đã duyệt) | PR-75, 78, 82, 84 đã merge (mockup đã duyệt 20/12); SAU PR-C (N293) |

**Đổi thứ tự 20/12 (N293):** PR-C (một khuôn panel cho MỌI loại việc) chạy NGAY SAU PR-79, TRƯỚC PR-85; mockup `docs/anh/panel-chung-20-12/` chủ SP đã duyệt 20/12. Các dòng C / 85 ở bảng trên theo câu này.

PR-82 lên trước PR-76, PR-79 (chủ SP 20/12 "làm đi nhé"): hai PR kia chưa bắt đầu, còn PR-75 chỉ chung vài dòng với PR-82.

Khác thứ tự gợi ý trong bàn giao: PR-81 và mockup v44 lên đợt 1 vì gần như không trùng tệp với PR-75, PR-77; mockup phải chờ chủ SP duyệt nên vẽ sớm thì C–F không bị chậm. PR-76, PR-79 vẫn sau PR-75.

**Hàng chờ check (ban ngày một check, K20):** PR-77 → PR-75 → PR-81 → PR-82 → PR-76 → PR-79 → PR cloud sau khi gộp main → C → D → E → F; PR-83 chen vào khi tới lượt. Xong trước thì xin lượt trước. Session nhắn PTA Plan xin lượt; PTA chỉ cho session kế chạy khi session trước báo xong. Mockup không cần check.

**Merge:** từng PR, chủ SP duyệt ảnh trước (K12, K24). PR sau gộp origin/main rồi check lại.

## 2. Trùng tệp

| Cặp | Tệp | Cách xử lý |
|---|---|---|
| 75 ↔ 76 | `yThuc/baoPhTvv.ts`, `worklist/giaoViec.ts` | 76 mở sau khi 75 merge |
| 75 ↔ 79 | `PanelBaoPhTvv.tsx`, `giaoViec.ts` | 79 mở sau khi 75 merge |
| 75 ↔ 81 | `huongDan/tvv.ts` (khác dòng) | ai merge sau gộp main |
| 76 ↔ 79 | `giaoViec.ts` (76 người theo dõi, 79 `quanViecCon` ~1708) | chạy song song, merge sau gộp main |
| 76 ↔ 78 | `yThuc/xuLy.ts`, `duyet/yeuCau.ts` | ai merge sau gộp main; tin chuông CX chỉ một nơi gửi |
| 77 ↔ 78 | `migrate.ts`, `schema.sql` | đều chỉ thêm; gộp tay, chạy migrate hai lần |
| 78 ↔ 79 | tuyến vi phạm, `sosCha.ts` / `tuyen.ts` | 79 phải tính cả bước Meeting nếu 78 vào trước |
| 82 ↔ 75, 76, 79 | `giaoViec.ts`, `mgmttasks.ts`, `sosCha.ts`, `binhLuan.ts`, `KhoiGiaoViec.tsx` | 82 chạy trước 76, 79; gộp main khi 75 merge rồi mới mở PR |
| 82 ↔ 78, C–F | `tuyen.ts`, `sosCha.ts`, panel việc | ai merge sau gộp main |
| mọi PR | `tests/run.ts`, `tests/tocDoDuong.ts`, `shared/i18n/en` | giữ cả hai bên khi gộp |

## 3. Từng PR ở máy

### PR-75 · Tuyến một chỗ, chỉ gộp cùng loại, chuông TVV (N280 ① ②, XM-3, N279 ①)
- **Đề bài:** `prompt-pr75-a.md`. **Mở:** `cwd` = `.claude/worktrees/pr75-gop-cung-loai-a901c3`, `use_worktree: false`.
- **Tệp đụng:** `baoPhTvv.ts` (máy chủ + shared), `gopViec.ts`, `mywork.ts`, `giaoViec.ts`, `routes/index.ts`, `PanelBaoPhTvv.tsx`, `KhoiEmBaoPh.tsx`, `huongDan/tvv.ts`, i18n n171 / n223.
- **Đã có, chưa commit:** 11 tệp, +114 / −69. Khoá gộp theo loại; Tuyến lên đầu thẻ; bỏ ô "Đã báo PH", xong = Hoàn thành. (`ban-giao-pr75.md` ghi "chưa sửa code" là SAI, tin `git diff`.)
- **Còn làm:** ① chuông "Cần làm" khi có việc báo PH mới, chưa có dòng nào · ② phép kiểm mới, chưa có · ③ đo `/my-work` TVV + trần · ④ soát: hai bản tính loại (TS và SQL) khớp nhau trên bản chép; loại Chuyển lớp ở `giaoViec.ts` đang suy từ `phan`; `huongDan/tvv.ts` còn chữ "Chưa liên hệ được", "Vừa lưu: Sửa" · ⑤ `npm ci` (worktree không có node_modules), bấm thử, agent, check, PR.
- **Migrate:** CÓ, chỉ thay 3 trigger N223 (`trg_bao_ph_em_*`) để lan người giữ trong CÙNG LOẠI (PTA trả lời session 20/12, theo N280 ②); không bảng / cột mới, không chia lại người giữ việc cũ, thử trên bản chép, chạy hai lần không đổi. **Bấm thử:** ① ĐỦ. **Rà của PTA:** đọc diff + `/code-review high` (đổi cách gộp việc).
- **Model:** Opus 5.5 · high (B: Sonnet 5.5 · high).

### PR-77 · Hạn Báo cáo PH (N281)
- **Đề bài:** `prompt-pr77-han-bao-cao.md`. **Mở:** `cwd` = `.claude/worktrees/pr77-han-bao-cao-ad6f53`, `use_worktree: false`.
- **Tệp đụng:** `classes/{baoCaoPh,dotBaoCaoPh,theoDoiBcPh,xoaKetThucLop}.ts`, `migrate.ts`, `migrate/prBaoCaoPhDot.ts`, `schema.sql`, `shared/domain/baoCaoPh.ts`, `TabBaoCaoPh.tsx`, `HopDotBaoCaoPh.tsx`, `run.ts`, `tocDoDuong.ts`, `prN281.tests.ts`.
- **Đã có, chưa commit:** 12 tệp sửa + phép kiểm mới (5 phép: quyền, hạn áp mọi nơi, Hoàn tác, lớp đủ không quá hạn, migrate hai lần). Chưa biết phép kiểm đã chạy xanh chưa.
- **Còn làm:** ① chạy phép kiểm · ② trần `suaHanDotBaoCaoPh: 99` đang tạm, đo rồi đặt thật · ③ soát chữ tiếng Anh · ④ đổi tuần thi thì hạn đã sửa có đi theo đúng đợt không · ⑤ soát Công việc, Phân tích, chuông khi lớp đã đủ · ⑥ bấm thử, agent, check, PR.
- [XM] quyền GĐCN trong đề bài: **đã rõ**, GĐCN mang quyền như Head nên có sẵn quyền bỏ / thêm đợt. Không hỏi chủ SP.
- **Migrate:** CÓ, chỉ thêm bảng `bao_cao_ph_han`; thử trên bản chép (K22). **Bấm thử:** ① ĐỦ. **Rà của PTA:** `/code-review high` (migrate + API).
- **Model:** Opus 5.5 · high (B: Sonnet 5.5 · high).

### PR-81 · TVV được chuyển lớp (N286)
- **Đề bài:** `prompt-pr81-tvv-chuyen-lop.md` (viết 20/12). **Mở:** worktree MỚI từ main.
- **Tệp đụng:** `quyenChuyenLop.ts`, `permissions.ts`, `lenhChuyen.ts` (câu chặn), `students/hangLoat.ts`, `TabHocVienLop.tsx`, `huongDan/{tvv,cx,gv}.ts`, phép kiểm `prOv13p`, `prOv8b`, `prTraLai`, mới `prN286`.
- **Điểm dễ sót:** Huỷ / Hoàn tác đi đường riêng, không qua hàm quyền chung; chỉ sửa một chỗ thì TVV chuyển được mà Hoàn tác báo lỗi. Nghi CX đang bị đúng lỗi này, kiểm trong PR.
- **Migrate:** không. **Bấm thử:** ① ĐỦ. **Rà:** `/security-review` (session chạy, PTA đọc lại).
- **Model:** Opus 5.5 · high (B: Sonnet 5.5 · high).

### Mockup v44 · Tuyến gọn + Vi phạm (N280 ③ ④, N282, N283)
- **Đề bài:** `prompt-mockup-v44.md` + `ban-giao-mockup-v44.md`. **Mở:** `cwd` = `.claude/worktrees/mockup-v44-tuyen-vi-pham-43f40e`, `use_worktree: false`. Worktree đang rời nhánh: việc đầu tiên `git switch claude/mockup-v44-tuyen-vi-pham-43f40e` (đúng commit 6570a0fd6).
- **Tệp đụng:** chỉ `thiet-ke/v44/*`.
- **Còn làm:** dựng trang C1–C6, D1–D6, E1–E4, F1–F5; thêm bước Meeting (N282) và "+ Việc con" (N283); chụp 1440; critique ≥ 35 + audit; PR chờ duyệt. 5 câu hỏi trong `truy-vet.md` gửi chủ SP một lượt cùng ảnh.
- **Migrate, check:** không. **Bấm thử:** không (mockup).
- **Model:** Opus 5.5 · high (B: Sonnet 5.5 · high).

### PR-76 · Chuông Head, người theo dõi, lý do từ chối… (N279 ②–⑦)
- **Đề bài:** `prompt-pr76-b.md`. **Mở:** worktree MỚI từ main sau khi PR-75 merge (worktree cũ sạch, không có gì để giữ).
- **Tệp đụng:** `duyet/yeuCau.ts`, `duyet/loaiYeuCau.ts`, `baoPhTvv.ts` (chỉ phần người theo dõi), `giaoViec.ts`, `yThuc/xuLy.ts`, `DemNguocYThuc.tsx`, `HopChoDuyet.tsx`, panel việc GVCN.
- **Còn làm:** tất cả sáu ý. **Migrate:** tránh; người theo dõi tính lúc đọc nếu được, phải dọn dữ liệu thì thử trên bản chép. **Bấm thử:** ① ĐỦ. **Rà của PTA:** `/code-review high` nếu có dọn dữ liệu.
- **Model:** Opus 5.5 · high (B: Sonnet 5.5 · high).

### PR-79 · "+ Việc con" mọi chỗ, con–chính độc lập, cập nhật ngay (N283, N284)
- **Đề bài:** `prompt-pr79-viec-con-moi-cho.md`. **Mở:** worktree MỚI từ main sau khi PR-75, 82 VÀ 78 merge.
- **Tệp đụng:** `MucViecCon.tsx` + mọi chỗ gọi, `giaoViec.ts`, `sosCha.ts`, `mgmttasks.ts`, chỗ tải lại chung của panel.
- **Còn làm:** tất cả. Dặn thêm khi mở: nếu PR-78 đã vào, việc chính vi phạm chỉ tự xong khi cả Meeting và báo PH xong.
- **Migrate:** CÓ, chỉ sửa trigger SOS (PTA cho phép 20/12 khi trả lời câu hỏi kế hoạch); thử trên bản chép (K22). **Bấm thử:** ① ĐỦ, ma trận loại × vị trí × trạng thái × vai. **Rà của PTA:** `/code-review high` (tự hoàn thành việc chính).
- **Model:** Opus 5.5 · high (B: Sonnet 5.5 · high).

### PR-82 · Việc đã giao + thêm bất kì ai vào việc (N287)
- **Kế hoạch:** `plan-pr82-viec-da-giao-them-bat-ki-ai.md` (7 việc nhỏ; chủ SP duyệt 20/12, PTA rà lại với code rồi sửa kế hoạch). **Mở:** worktree MỚI từ main, ngay 20/12.
- **Migrate:** không. **Mockup:** không cần (chip theo mẫu sẵn có). **Bấm thử:** ① ĐỦ. **Rà:** `/security-review` (session chạy, PTA đọc lại) + `/code-review high`.
- **Model:** Opus 5.5 · high (B: Sonnet 5.5 · high).

### PR-83 · Phần còn lại của N287
- Case, Nhập điểm, Báo cáo PH, Khai bậc, Kỳ vọng, dữ liệu MT / thi; "@" người chưa xem được Case / SOS. Cần cổng chỉ đọc cho người ngoài lớp. Kế hoạch viết khi PR-82 xong. **Bấm thử:** ① ĐỦ + `/security-review`. Opus 5.5 · high (B: Sonnet 5.5 · high).

## 3b. Mức bấm thử (K13, rà 20/12 — hết đợt deploy gấp, bấm đủ lại như thường)

| Phần | Mức | Vì sao | Phải bấm |
|---|---|---|---|
| PR-75 | ① ĐỦ | Công việc, chuông, gộp việc | TVV, GVCN, Head: từng loại báo PH, một HV nhiều loại |
| PR-76 | ① ĐỦ | chuông, theo dõi, duyệt | Head, GĐCN, CX, GVCN: gửi → từ chối → gửi lại |
| PR-77 | ① ĐỦ | migrate; hạn đi vào Công việc, chuông | Head, GĐCN, GVCN, QT: sửa hạn, Hoàn tác, lớp đã đủ |
| PR-78 | ① ĐỦ | sinh việc mới, migrate | BPXL, GVCN, Head, TVV: vi phạm → xếp lịch → kết quả meeting → xong |
| PR-79 | ① ĐỦ | việc con ở mọi panel | ma trận loại × vị trí × trạng thái × vai |
| PR-80 | ② GỌN | chỉ đổi cách hiện hộp nổi, không đổi dữ liệu | từng hộp ở mép màn, 1440 / 1280; không agent |
| PR-81 | ① ĐỦ | quyền + sự kiện HV | TVV, CX, GVCN, Head: chuyển, Huỷ, Hoàn tác, sai chi nhánh |
| PR-82, 83 | ① ĐỦ | quyền + mọi loại việc | mọi vai; người khác chi nhánh giữ / theo dõi |
| C, D, E, F | ① ĐỦ | panel việc, vi phạm | mọi vai có panel đó |
| Mockup v44, PR tài liệu | ③ KHÔNG | không có code web | chỉ soi ảnh |

① = session tự bấm rồi agent `nguoi-dung-bam-thu` (Opus 5.5), TRƯỚC check. ② = session tự bấm, không agent. Cả hai có ảnh cả màn 1440 / 1280.

## 4. Cloud (KHÔNG giao lại ở máy)

| PR | Nhánh | Khi PR mở, làm ở máy |
|---|---|---|
| PR-78 (N282) Meeting cho vi phạm RP4+M | `pta/pr78-meeting-vi-pham` | kéo nhánh vào worktree mới, gộp main, migrate trên bản chép, bấm thử ① + agent, ảnh 1440 / 1280, check, `/code-review high` |
| PR-80 (N285) không hộp nào bị cắt | `pta/pr80-khong-hop-bi-cat` | kéo nhánh, gộp main, mở từng hộp ở mép màn (mức ② GỌN), ảnh 1440 / 1280, check |

**PR-78 đã mở 20/12: #3215** (`562829bc3`, CLEAN, mô tả PR báo check cloud EXIT 0). PTA đã đọc phần migrate (dựng lại `meeting_phan`, giữ mọi dòng + id) và panel; chưa `/code-review high`. Session máy mở 20/12 (id ở `trang-thai.md`): gộp main, thêm Bình luận, rà code, migrate bản chép làm ngay; bấm thử ① chờ PTA cho lượt (RAM trống 1 GB). Trả lời câu hỏi trong PR: ① dựng lại bảng được, PHẢI thử trên bản chép, đếm dòng trước / sau, chạy hai lần · ② để PR-D · ③ tên việc được · ④ CẦN khu Bình luận trong panel Meeting vi phạm (K8, một khung cho mọi loại việc); Trao đổi với PH đã là bước trong Tuyến, không thêm khối · ⑤ không cần · ⑥ trần tốc độ được.

Session bấm thử mỗi PR: Opus 5.5 · high (B: Sonnet 5.5 · high). Chủ SP báo khi cloud xong, hoặc PTA thấy ở `gh pr list`.

## 5. Sau khi duyệt mockup v44 (đã merge #3217; đề bài viết xong 20/12)

Đề bài cùng thư mục: `prompt-cdef-chung.md` (đọc trước) · C `prompt-pr-c-viec-con-gon.md` · D `prompt-pr-d-ho-so-hv-dang-cho.md` · E `prompt-pr-e-mot-panel-lan-xu-ly.md` · F `prompt-pr-f-luu-va-xu-ly.md`. Khung C10, E4 (khoá khi xin thu hồi) chưa làm, chờ chủ SP (N289 (d)).

| PR | Nội dung | Tệp chính | Phụ thuộc |
|---|---|---|---|
| C | Panel việc con gọn (N280 ③) | `PanelBaoPhTvv.tsx`, `PanelViec.tsx`, `PanelMeeting.tsx` | 75, 79, 78 |
| D | Vi phạm đang chờ + hồ sơ HV hai tab (④.1, ④.2) | `StudentYThucSection.tsx`, `ClassYThucCard.tsx`, `xuLy.ts` | 78 (lần xử lý xong khi cả Meeting + báo PH xong) |
| E | Một panel cho lần xử lý, bỏ Đã / Chưa thực hiện (④.4) | `panelYThuc.tsx`, `XuLyDaXong.tsx` | D, 76 |
| F | GVCN "Lưu và xử lý" (④.3) | `RecordViolationPanel`, `XacNhanXuLyPanel` | D |

C và D chạy song song được; E và F chạy song song sau D. Cả bốn: bấm thử ① ĐỦ, một màn một PR, bảng truy vết khung → ảnh (K12), migrate dự kiến không, Opus 5.5 · high (B: Sonnet 5.5 · high).

## 6. Dặn chung khi mở session
- Brief mỗi session: "đọc đề bài + `git status` + `git diff`, làm tiếp, không làm lại phần đã có; tin git hơn ghi chú bàn giao; xin lượt check ở PTA Plan; luật N279–N286 đọc ở `plan.md` thư mục chính, main chưa có".
- PR-81, PR-76, PR-79 mở từ main nên đề bài đọc ở thư mục chính bằng đường dẫn đầy đủ.
- Không WIP-commit hộ. Không archive session nhóm Pisa-LMS. Worktree sạch `pr76…`, `pr78…` chỉ dọn khi chủ SP đồng ý; `pr79-viec-con-moi-cho-2af695` đang được PR-81 dùng, KHÔNG dọn.
- **Rà H** dừng giữa chừng, chưa báo cáo: đề xuất chạy lại sau đợt 2, vì rà bây giờ sẽ bắt lại đúng các lỗi đang sửa.
