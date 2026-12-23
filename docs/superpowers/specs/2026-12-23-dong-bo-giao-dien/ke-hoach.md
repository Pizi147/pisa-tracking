# Kế hoạch · Đồng bộ giao diện toàn web + nhánh giao diện riêng

> **Người làm:** phiên "PTA Design UI/UX" (`local_9752be68-a7d3-4ef3-99a1-ad3e13d18661`). Opus 5.6 · high; phương án B: Sonnet 5.6 · high.
> **Skill:** `thiet-ke` gọi đầu tiên (loại B), đi đúng tuyến của nó; `karpathy-guidelines` + `ponytail` lite khi sửa code; `nguoi-dung-bam-thu` một lượt ở cuối. Skill bị cấm ở K15 thì không gọi.

**Mục tiêu:** mọi màn, panel, nút, trạng thái rê chuột, hộp nổi cùng một kiểu, tính cả những màn sắp có. Chủ SP 23/12 (N354, N372).

**Cách làm:** đo bằng máy → một bảng mẫu chủ SP duyệt → sửa ở thành phần chung trước, sửa từng nhóm màn sau. Tất cả nằm trên một nhánh riêng, chỉ một PR ở cuối.

## Luật bao trùm

1. **Chỉ giao diện.** Thấy lỗi hay ý về luật việc, quyền, đường API, dữ liệu, sinh việc, chuông: ghi vào mục "Chuyển PTA" của `kiem-ke.md`, không tự sửa.
2. **Không gộp vào main khi chưa xong hết** (lời chủ SP; ở việc này thay K12 "một màn một PR").
3. Không bỏ thao tác nào (K11). Có phép so bằng máy ở bước 5.
4. Luật đã chốt ở `DESIGN.md` (V6, NH1–NH10, V1–V23) và `plan.md` 1.6 không hỏi lại. Chỉ đề xuất chỗ chưa có luật (bảng ở bước 2).
5. Máy tính là chính: 1440, xem lại 1280; tối và sáng. Không làm 375.
6. Không commit ảnh; không ghi tên thật HV vào tệp; không deploy, không DB thật, không `.env`.
7. **Panel công việc giữ nguyên giao diện hiện nay** (chủ SP 23/12 chiều, trả lời v60, N375; thay câu cũ "chỉ đổi hình ảnh"): không đổi màu, bo góc, nút, khoảng cách, bố cục. Chỉ thêm đề xuất 2 (điểm thành năm ô) và đề xuất 3 (nhận xét hai cột). Không làm đề xuất 1. Các màn khác theo v60 phương án ②.

## Nhánh

| Việc | Cách |
|---|---|
| Tên | `giao-dien-dong-bo`, worktree `.claude/worktrees/giao-dien-dong-bo`, tách từ `origin/main`. Dùng chung cho Hồ sơ HV mới và đồng bộ toàn web |
| Kéo main vào | `git fetch origin main` rồi `git merge origin/main`, sau MỖI đợt code vào main (13, 14, 15). Không rebase nhánh này. PR chỉ có tài liệu thì không cần kéo |
| Khi trùng | Logic, quyền, chữ theo main; hình ảnh theo nhánh. Gộp xong chạy `tsc -p tsconfig.web.json --noEmit` và mở lại màn vừa trùng |
| Đẩy lên GitHub | Được, để giữ bản dự phòng. Chưa mở PR |
| PR | Một PR ở cuối, chủ SP duyệt ảnh rồi mới gộp |
| Main trong lúc đó | PTA không giao thêm đợt đổi giao diện nào vào main từ lúc bước 4 bắt đầu tới khi nhánh gộp; chỉ sửa lỗi gấp |

## Thay đổi giao diện sắp vào main

| Đợt | Màn, hộp sẽ khác | Khung đã duyệt | Tình trạng 23/12 | Cần trước bước |
|---|---|---|---|---|
| 13 · Nhóm 1 | panel Case, ghi vi phạm, Thêm HV, Lưu trữ › Công việc theo lớp | `v58` mục cuối | đang code | 4 |
| 13 · Nhóm 2 | hộp báo giao việc ở 11 thao tác: đổi GV, chuyển lớp, kết thúc học, thêm HV, bước tiếp, cuối khoá… | `v58` | đã duyệt 23/12, code sau Nhóm 1 | 4 |
| 14 | tab Lớp cũ, tìm HV cùng chi nhánh, nhãn "Chỉ xem", cảm xúc ở bình luận, ảnh đại diện (thanh trên, hồ sơ cá nhân, bình luận, dòng việc) | `v59` id `cu`, `cx`, `anh` | chưa giao, chờ máy rảnh | 4 |
| 15 | đăng ký, quên mật khẩu, thư nhắc; bỏ thẻ Chờ duyệt tài khoản ở Quản trị | `v59` id `dk`, `qmk`, `thu` | đang code | 4 |
| Hồ sơ HV mới | cả trang `StudentDetailPage`, khung thi thật | bản C, sẽ vào `v57` | đang rà lượt cuối; làm ngay trên nhánh này | 4 |

Bước 1, 2, 3 không phải chờ đợt nào: màn chưa có trong main thì lấy khung mockup đã duyệt làm căn cứ.

## Hiện trạng (đếm từ mã, `dem.py`, main `a72f8ca50`)

| Nhóm màn | Tệp | Nút | Nút tự viết | Panel | Hộp giữa màn | Hộp nổi cạnh nút | Bảng tự viết |
|---|---|---|---|---|---|---|---|
| Thành phần chung + khung app | 75 | 179 | 71 | 5 | 4 | 4 | 3 |
| Công việc (`congViec`, `worklist`, `duyet`) | 63 | 241 | 68 | 45 | 0 | 8 | 1 |
| HV & Lớp (`students`, `classes`) | 83 | 373 | 80 | 46 | 4 | 9 | 15 |
| Ý thức, Case (`yThuc`, `cases`) | 45 | 250 | 38 | 28 | 0 | 5 | 0 |
| Test (`test`, `fasttrack`, `cham`) | 46 | 137 | 44 | 12 | 2 | 1 | 7 |
| Còn lại (`platform`, `phanTich`, `giaoVien`, `tutor`, `huongDan`) | 46 | 211 | 72 | 14 | 6 | 2 | 12 |
| **Tổng** | **358** | **1.391** | **373** | **150** | **16** | **29** | **38** |

- "Nút tự viết" = không mang lớp nút / chữ bấm chung. Không phải cái nào cũng sai: ô trong lưới điểm, dòng danh sách là hợp lệ. 360 cái không khai kiểu viền bàn phím riêng; có thể vẫn được viền chung, phải đo trên màn mới biết.
- Bo góc: 14 cỡ trong `index.css`, ghi theo 17 cách (8, 6, 10, 4 nhiều nhất; lẻ: 3, 5, 6,4, 7, 9, 11, 15).
- Cỡ chữ: gần sạch, đúng thang NH2; còn 40 px ×3, 48 px ×1 phải xem lý do. Màu viết thẳng trong tsx: 0.

## Bước 1 · Kiểm kê (làm ngay, chỉ đọc)

- [ ] Viết `do.mjs` ở scratchpad (Playwright, mẫu ở `scripts/kiem-tran-chu.mjs`): mở từng đường dẫn dưới đây theo vai, ở 1440 tối; ghi mọi nút, chữ bấm, ô, tab đang thấy: tên, cao, bo góc, cỡ chữ, nền; nền và viền khi rê; có viền khi dùng bàn phím không. Chạy trong khoảng một phút một vai; chia vai chạy riêng nếu lâu hơn.
- [ ] Lưu kết quả lần đầu làm mốc "trước" (gồm danh sách thao tác từng màn, dùng lại ở bước 5).
- [ ] Mở tay từng loại panel, hộp, menu một lần; chụp vào scratchpad.
- [ ] Viết `kiem-ke.md` cạnh kế hoạch này: `màn / hộp | lệch gì | số đo | luật nào nói | sửa ở đâu (thành phần chung hay màn đó) | nhóm`. Gộp cùng một lỗi thành một dòng, liệt kê nơi có. Mục cuối "Chuyển PTA".

Đường dẫn: `/`, `/hoc-vien`, `/hoc-vien/lop/:id` (đủ tab), `/hoc-vien/luu-tru`, `/cong-viec/:tab`, `/test/:tab`, `/mock-test/:id`, `/luot-test/:id`, `/phan-tich`, `/giao-vien/:id`, `/tutor`, `/quan-tri` (đủ mục), `/ho-so-ca-nhan`, `/huong-dan`, đăng nhập. Hồ sơ HV: theo bản C, không kiểm trang cũ.
Vai: GV, GVCN, TVV, Head, GĐCN, CX, BPXL, Admin, QT; mỗi vai chỉ mở màn vai đó dùng.

**Xong khi:** mọi đường dẫn có số đo; mọi khung ở bảng "sắp vào main" có dòng trong `kiem-ke.md`.

## Bước 2 · Bảng mẫu, chủ SP duyệt

- [ ] Vẽ `thiet-ke/v60/dong-bo.html`. Phần đầu: thành phần chung, mỗi cái đủ thường / rê / bàn phím / bấm / tắt. Phần sau: bốn màn trước | sau: Công việc, hồ sơ lớp, Test, Quản trị.
- [ ] Hai phương án (K16): ① đúng hệ hiện có, chỉ dọn lệch; ② áp thêm điểm hình ảnh của bản C ra các màn. Nói rõ khuyên cái nào.
- [ ] Panel công việc: vẽ riêng một cặp trước | sau CHỈ đổi hình ảnh, cạnh đó là các đề xuất gọn hơn, đánh số để chủ SP chọn từng ý.
- [ ] Chạy máy kiểm và `unslop` trên mockup, gửi chủ SP ảnh. **Dừng, chờ duyệt.**

Chỗ chưa có luật, bảng mẫu phải trả lời:

| Câu | Căn cứ hiện có |
|---|---|
| Bo góc còn mấy bậc | 14 cỡ |
| Nút có mấy cỡ cao, dùng cỡ nào ở đâu | `.btn`, `.btn-sm`, `.nut-nho`, `.nut-xoa`, `.nut-them`, `.nut-ve`… mỗi lớp một chiều cao |
| Rê chuột: nút, chữ bấm, dòng danh sách, ô bảng, thẻ đổi gì | 266 chỗ tự viết |
| Hộp giữa màn nào phải đổi sang hộp cạnh nút hay panel | `DESIGN.md` G5 đã chốt: hộp giữa màn chỉ để xác nhận hậu quả lớn; 16 chỗ đang dùng, chưa rà |
| Nút trong hộp hỏi: thứ tự, nút nào là chính, chữ | hộp báo giao việc v58 là mẫu mới nhất |
| Chữ hiện khi rê (`title`) | 706 chỗ; giữ chỗ nào chữ bị cắt hoặc nút chỉ có hình |
| Điểm nào trong mười điểm hình ảnh của N354 áp ra ngoài Hồ sơ HV | N362 mục 1: hồng Mock Test / xanh trên lớp mới được đồng ý ở Hồ sơ HV, nơi khác phải hỏi ở bảng mẫu |

## Bước 3 · Hồ sơ HV mới

Làm trên cùng nhánh, bắt đầu được ngay, không chờ duyệt bảng mẫu.
Kế hoạch: `../2026-12-22-ho-so-hv-hanh-trinh/ke-hoach.md`, tám phần. **Không cần phần máy chủ** (PTA tra code 23/12, N373): mọi dữ liệu đã có ở các đường API hiện tại. Phần 8 (lộ trình cũ) chờ Đợt 13 vào main.

## Bước 4 · Đồng bộ toàn web

**Chỉ bắt đầu khi:** chủ SP duyệt `v60`, và Đợt 13, 14, 15 đã vào main và đã kéo về nhánh.

- [ ] 4.0 Sửa `DESIGN.md` trên nhánh: thêm mục "Luật đồng bộ (v60)", ghi rõ dòng nào thay dòng nào (dòng "hồng chỉ để nhận diện" của V2 nếu ② được duyệt). Một commit.
- [ ] 4.1 Thành phần chung + khung app: token bo góc, lớp nút, hover, focus trong `index.css`; `KhungPanel`, `Modal`, `HopNeo`, `NoiTren`, `MenuDong`, `Bang`, `Toast`, `HopXacNhanChung`. Đo lại cả web ngay sau bước này, vì phần lớn lệch hết ở đây. Panel công việc dùng chung các thành phần này: chụp mỗi loại panel trước và sau, phải giống nhau (trừ đề xuất 2, 3).
- [ ] 4.2 Công việc
- [ ] 4.3 HV & Lớp (trừ Hồ sơ HV)
- [ ] 4.4 Ý thức, Case
- [ ] 4.5 Test
- [ ] 4.6 Còn lại, gồm màn đăng nhập / đăng ký / quên mật khẩu

Mỗi mục 4.x: chỉ sửa dòng có trong `kiem-ke.md` của nhóm đó → `tsc` → `kiem.mjs --tu 1280 --bo 63,19 <tệp vừa sửa>` → mở màn đã sửa một lần → một commit. Lưới điểm (`.o-sua`, N136) giữ cách riêng. Phép kiểm cũ đỏ vì đổi tên lớp thì sửa phép kiểm và ghi lý do; không xoá.
Thêm biến thể thì thêm vào lớp chung. Không viết thành phần mới khi thành phần có sẵn làm được.

## Bước 5 · Rà và gộp (một lượt, cho cả nhánh)

- [ ] Chạy lại `do.mjs` và `dem.py`: bảng trước | sau. Đạt khi bo góc, cao nút, hover chỉ còn giá trị ở bảng mẫu; ngoại lệ có lý do trong `kiem-ke.md`.
- [ ] So danh sách thao tác từng màn theo vai trước | sau: chỉ được khác ở chỗ chủ SP đã duyệt. Ghi vào `khop-khac.md` (kèm bảng khung → thành phần → ảnh).
- [ ] Một lượt `nguoi-dung-bam-thu` cho cả nhánh, đủ vai, 10–15 tình huống; sửa lỗi thật rồi bấm lại đúng ca đó.
- [ ] Kéo main lần cuối, nhắn PTA xin lượt check đầy đủ. PTA chạy `/code-review high`.
- [ ] Gửi chủ SP ảnh cặp từng màn. Duyệt xong mới gộp.

## Tốc độ + compute (K18)

Không thêm request, không thêm câu SQL. Đo `vite build` trước và sau: gói đầu và CSS không tăng quá 3 %. Gỡ lớp CSS không còn ai dùng sau khi `grep` cả `web/src`, `scripts`, `server/src/tests`.

## Máy

RAM trống khoảng 1–2 GB, hai đợt code đang chạy. Bước 1, 2: một trình duyệt, một máy chủ dev; tắt khi xong. Bước 3, 4: mỗi lúc một lệnh nặng. Không chạy check đầy đủ khi PTA chưa xếp lượt.

## PTA giữ

Mọi dòng ở mục "Chuyển PTA"; đưa Đợt 13, 14, 15 vào main; xếp lượt check; rà code; gộp PR sau khi chủ SP duyệt.
