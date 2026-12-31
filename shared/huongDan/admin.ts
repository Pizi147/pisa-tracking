/**
 * Hướng dẫn ADMIN — HD-V2 (b), HD-V3-B (13/11), HD3-5 (15/11: thẻ Xuất báo cáo PH / Nhập hộ, sửa theo GD-14 · GD-19 · lời 49). Admin chi nhánh lo lịch và điểm Test: Tổng quan (không chữ "Mock Test"), Test đủ hai tab,
 * Công việc chỉ nhóm Chấm điểm (N108 bỏ việc Xuất báo cáo PH — xuất ở tab Báo cáo PH của lớp). Không dời hạn chấm, Case / Ý thức chỉ xem; ĐƯỢC đổi lộ trình (chủ SP 11/11), xoá / khôi phục MT; trong chi nhánh mình: tạo lớp, thêm HV,
 * sửa số lớp / chương trình / lịch lớp (cả Fast Track), sửa thông tin cả lớp (N496 ⑪), Target / môn / tuần bắt đầu, kết thúc / mở lại lớp (N499 ①)
 * (seed/data.ts `office_admin`, `monDangKy.ts`, `permissions.ts`). `lam` là MỘT nguồn (xem `ql.ts`); mục chung của màn GV lấy qua `mucGv`.
 */
import { HD_GV } from './gv.ts';
import { luatGv } from './ql.ts';
import { GIAO_VIEC, VIEC_DUOC_GIAO, XEM_CHUONG } from './chung.ts';
import type { HuongDan, MucHd } from './kieu.ts';

const CV = '/cong-viec';
const HV = '/hoc-vien';
const TEST = '/test/lich';
const KH = '/test/ke-hoach';
const KHONG_QL = { ten: 'Dời hạn chấm', cua: 'việc của Head' } as const;   // N143: Admin chuyển lớp được

const mucGv = (man: string, id: string): MucHd => HD_GV.man.find((m) => m.id === man)!.muc.find((m) => m.id === id)!;

export const HD_ADMIN: HuongDan = {
  viec: [],
  lam: [
    /* ---------------------------------------------------------------- Điểm */
    {
      /* HD3-5: dòng Nhập hộ là việc của GV (mine = false) → "?" ở dòng mở thẻ GV + dải "làm thay"; thẻ này cho Tôi muốn…, tìm, panel ở Lịch Test. */
      id: 'nhap-ho', ten: 'Nhập bù điểm', nhom: 'diem', tab: 'case-hoc-thuat',
      tep: ['web/src/modules/congViec/HoTroHocVienTab.tsx', 'web/src/modules/congViec/DanhSachViec.tsx', 'web/src/modules/fasttrack/HopNhapDiem.tsx', 'web/src/modules/fasttrack/HopNhapDiemHop.tsx', 'web/src/modules/congViec/PanelViec.tsx'],
      loiChinh: { man: 'cong-viec', chu: 'Công việc › Điểm', duong: CV, chi: { hd: 'cv-pham-vi', duong: CV, chu: 'Tìm lớp, HV hoặc lọc lớp ở hàng này.' } },
      loiTat: ['tong-quan', 'lich-test', 'diem-lop', 'nhap-diem', 'p-nhap-diem'], tatThem: ['⋯ hàng lớp › Nhập điểm'], cung: 'mở cùng lưới nhập.',
      khiCo: 'Bài trong chi nhánh chưa có điểm, từ thứ Hai tuần Test.',
      buoc: ['Mở <b>Công việc</b>, mục <b>Điểm</b>: tìm lớp hoặc chọn ở <b>Mọi lớp</b>.', 'Bấm dòng, gõ điểm; HV vắng: gõ <b>-</b>.', 'Bấm <b>Lưu · bài tiếp ›</b>.'],
      xong: 'Mọi ô có điểm hoặc "-"; dòng rời ở cả hai bên.',
      han: 'Theo hạn GV: {han:cham_test}; Admin không dời hạn.',
      sai: 'Bấm lại ô, ghi <b>Lý do sửa</b> nếu cần; nhật ký ghi người sửa.',
      khongDuoc: ['Ô Speaking: chọn <b>GV chấm</b> trước khi lưu.'],
      sau: 'Lượt chốt → Case, PA về GV, GVCN như thường.',
      tuKhac: ['nhập bù', 'chấm thay', 'sửa điểm', 'điểm', 'enter score', 'grade'],
    },
    {
      id: 'xem-gv-tre', ten: 'Xem GV nào còn nợ điểm', nhom: 'diem',
      loiChinh: { man: 'tong-quan', chu: 'Tổng quan › Điểm chưa đủ', duong: '/' },
      buoc: ['Ở <b>Tổng quan</b>, bấm số ở ô <b>Điểm chưa đủ</b>: bảng lớp, bài Test, còn thiếu, người phụ trách, hạn.', 'Bấm dòng để nhập điểm; việc tự hết khi đủ điểm. <b>Lớp cần chú ý</b>: lớp còn thiếu điểm.'],
      tuKhac: ['quá hạn', 'nợ điểm', 'chấm trễ', 'overdue', 'late'],
    },
    /* ---------------------------------------------------------------- Lịch Test */
    {
      id: 'xem-so-mt', ten: 'Xem số của chi nhánh', nhom: 'lich',
      loiChinh: { man: 'tong-quan', chu: 'Tổng quan', duong: '/', chi: { hd: 'tq-can-xu-ly', duong: '/', chu: 'Các số của chi nhánh — bấm để mở.' } },
      buoc: ['Bấm số ở ô <b>Điểm chưa đủ</b> hoặc ở bảng <b>Lớp cần chú ý</b>: mở đúng việc.', '<b>Lịch tuần ›</b> cạnh tiêu đề; <b>Tình hình</b> bên dưới: Đạt MT · SOS 1 · 2 · 3 · Thi tháng này · Đạt Target thi thật; bấm số mở danh sách.'],
      tuKhac: ['số liệu', 'mock test', 'tổng quan', 'thống kê', 'numbers'],
    },
    {
      id: 'xep-lich', ten: 'Xếp, dời lịch MT', nhom: 'lich',
      loiChinh: { man: 'ke-hoach', chu: 'Test › Kế hoạch Test', duong: KH, chi: { hd: 'kht-loc', duong: KH, chu: 'Lọc lớp và xếp nhiều MT ở hàng này.' } },
      loiTat: ['p-xep-lich-mt'],
      buoc: ['Mở <b>Test › Kế hoạch Test</b>: <b>Xếp nhiều MT…</b> (FT) · <b>Xếp lịch Test…</b> (lớp thường); chip <b>Chưa đủ MT</b> chỉ lớp có HV cần xếp tiếp.',
        'Một kỹ năng: bấm ô MT — mỗi môn <b>Dời</b> (chọn tuần = tính lại từ đầu) · <b>Vắng</b>, rồi <b>Lưu</b>.', '<b>⋯</b> môn: <b>Huỷ điểm</b>, <b>Lịch sử</b>; <b>Dời hạn chấm</b> mờ, ghi "Chỉ Head". FT xoá cả lượt: <b>⋯</b> đầu hộp, có Hoàn tác.', 'Thứ Sáu tới Chủ nhật hệ thống hỏi trước khi đổi: bấm <b>Vẫn đổi lịch</b>.'],
      tuKhac: ['dời lịch', 'xếp lịch', 'lịch mt', 'schedule', 'reschedule'],
    },
    {
      id: 'xem-lich-test', ten: 'Xem Test tuần này, bài quá hạn chấm', nhom: 'lich',
      loiChinh: { man: 'lich-test', chu: 'Test › Lịch Test tuần', duong: TEST },
      buoc: ['Chọn tuần ở <b>‹ W3 SEP ›</b> hoặc <b>Tuần này</b>.', '<b>Quá hạn chấm</b> ở trên, <b>Test tuần này</b> ở dưới (hạn dd/mm trên từng lớp); bấm dòng lớp mở lưới điểm.'],
      tuKhac: ['lịch test', 'quá hạn', 'schedule'],
    },
    {
      id: 'xuat-test', ten: 'Xuất Excel điểm Test, lịch Test', nhom: 'lich',
      loiChinh: { man: 'ke-hoach', chu: 'Test › Kế hoạch Test › Xuất Excel…', duong: KH, chi: { hd: 'test-xuat', duong: KH, chu: 'Bấm <b>Xuất Excel…</b> ở hàng tiêu đề.' } },
      loiTat: ['lich-test', 'p-xuat'], cung: 'cùng nút Xuất Excel… ở hai trang Test.',
      buoc: ['Bấm <b>Xuất Excel…</b> ở hàng tiêu đề Lịch Test tuần hoặc Kế hoạch Test; panel có hai tab <b>Điểm Test</b> · <b>Lịch Test</b>.',
        'Tab <b>Điểm Test</b>: chọn lớp, thời gian, <b>Mọi lượt</b> / <b>Chỉ lượt đủ điểm</b>, cột <b>Gọn</b> / <b>Đầy đủ</b>.',
        'Tab <b>Lịch Test</b> (Fast Track): lịch MT các lớp theo bộ lọc; bấm <b>Xuất Excel</b> ở chân panel.'],
      tuKhac: ['excel', 'xuất', 'export', 'download', 'điểm test', 'lịch mt'],
    },
    /* ---------------------------------------------------------------- Học viên và lớp */
    {
      /* N108 (chủ SP 01/12): bỏ VIỆC Xuất báo cáo PH — Admin vẫn xuất ở tab Báo cáo PH của lớp (thẻ cách làm, không dòng việc). */
      id: 'xuat-bc-ph', ten: 'Xuất báo cáo PH', nhom: 'hv',
      tep: ['web/src/modules/classes/TabBaoCaoPh.tsx'],
      loiChinh: { man: 'ho-so-lop', chu: 'Hồ sơ lớp › Báo cáo' },
      khiCo: 'Mọi lớp của chi nhánh viết đủ báo cáo PH của đợt: đêm đó bạn nhận một tin.',
      buoc: ['Tab <b>Báo cáo</b> (FT: <b>Báo cáo tháng/tuần</b>): chọn <b>Đợt báo cáo</b>; bấm <b>Xuất</b>, chọn cả lớp hoặc HV đang mở, Excel hoặc PDF.', '<b>+ Đợt báo cáo</b> · <b>Không báo cáo đợt này</b>.', 'Đổi hạn đợt: bấm ngày hạn cạnh tên đợt.'],
      sai: 'Xuất lại được; đợt không cần: <b>Không báo cáo đợt này</b>.',
      sau: 'Gửi tệp cho phụ huynh ngoài web.',
      tuKhac: ['báo cáo ph', 'phụ huynh', 'pdf', 'parent report', 'export'],
    },
    {
      /* N234 PR-C (chủ SP 16/12, mockup v40-b): dòng theo dõi Báo cáo PH ở Công việc — gom cả đợt, không tick, không quá hạn. */
      id: 'theo-doi-bc-ph', ten: 'Theo dõi Báo cáo PH', nhom: 'hv', tab: 'bao-cao-ph', viecWeb: ['bc_ph_dot'],
      tep: ['web/src/modules/congViec/HoTroHocVienTab.tsx', 'web/src/modules/congViec/PanelTheoDoiBc.tsx'],
      loiChinh: { man: 'cong-viec', chu: 'Công việc › Báo cáo PH', duong: CV },
      khiCo: 'Đợt báo cáo PH của chi nhánh đã mở.',
      buoc: ['Bấm dòng đợt: lớp thiếu đứng trước, kèm phần thiếu của ai.', 'Bấm ngày hạn: đổi cho mọi lớp Fast Track trong dòng; một lớp cần hạn khác thì sửa ở tab Báo cáo của lớp.', 'Bấm lớp xem từng phần × HV; bấm một ô để viết hộ; cần xuất: <b>Mở tab Báo cáo ›</b>.'],
      xong: 'Mọi lớp đủ: dòng tự xong, rời danh sách việc đang làm.',
      han: 'Hạn chung của đợt, không tính quá hạn.',
      tuKhac: ['báo cáo ph', 'theo dõi', 'đợt', 'parent report', 'tracking'],
    },
    {
      /* N496 ⑪ (chủ SP 26/12): Admin tạo lớp, thêm HV trong chi nhánh mình. */
      id: 'them-hv', ten: 'Thêm lớp, thêm học viên', nhom: 'hv',
      loiChinh: { man: 'hoc-vien', chu: 'Danh sách học sinh › + Thêm học viên · + Lớp', duong: HV, chi: { hd: 'hvl-goc', duong: HV, chu: 'Tab và lọc của trang ở hàng này.' } },
      loiTat: ['ho-so-lop', 'p-them-hv'],
      buoc: ['Mở <b>Danh sách học sinh</b>: hai nút <b>+ Thêm học viên</b> và <b>+ Lớp</b> ở đầu trang.', '<b>⋯ › + Học viên</b>: thêm HV vào lớp (dán Excel được).', 'Chỉ lớp trong chi nhánh của bạn; lớp đã kết thúc: mở lại lớp trước.'],
      tuKhac: ['lớp mới', 'tạo lớp', 'dán excel', 'import', 'new student', 'new class'],
    },
    {
      id: 'sua-lich-lop', ten: 'Sửa thông tin, lịch lớp', nhom: 'hv',
      loiChinh: { man: 'ho-so-lop', chu: 'Hồ sơ lớp › ⋯ › Thông tin lớp' },
      buoc: ['Mở hồ sơ lớp, bấm <b>⋯ › Thông tin lớp</b>.', 'Đổi <b>Số lớp</b>, <b>Chương trình</b>.', 'Đổi tuần khai giảng; lớp thường thêm tuần Progress, tuần Final.'],
      tuKhac: ['lịch lớp', 'số lớp', 'đổi tên lớp', 'chương trình', 'tuần final', 'tuần progress', 'khai giảng', 'class schedule'],
    },
    {
      /* N569 (chủ SP 30/12): một Admin chi nhánh có việc "Admin nhận thông tin", Admin khác có tin. */
      id: 'ad-nhan-tin', ten: 'Nhận thông tin lớp, HV', nhom: 'hv',
      loiChinh: { man: 'cong-viec', chu: 'Công việc', duong: CV },
      khiCo: 'Lưu có tích "Giao việc" thì một Admin của chi nhánh có việc này; Admin khác có tin.',
      buoc: ['Mở dòng <b>Nhận thông tin</b>, đọc lớp, HV, GV, tuần bắt đầu ở Mô tả.', 'Nhờ người khác: bấm ô <b>Phụ trách</b>, chọn tên.', 'Xem xong: bấm dấu tròn <b>Chưa hoàn thành</b>.'],
      sai: 'Bấm <b>Hoàn tác</b>, hoặc bấm lại dấu tròn.',
      tuKhac: ['nhận thông tin', 'chuyển lớp', 'đổi gv', 'hv mới', 'lớp mới'],
    },
    {
      /* N461 (chủ SP 25/12): Admin đổi GVCN và GV bộ môn của lớp trong chi nhánh, như Head. */
      id: 'doi-gv-lop', ten: 'Đổi GV của lớp', nhom: 'hv',
      tep: ['web/src/modules/classes/DauTrangLop.tsx', 'web/src/modules/classes/HopLuuPhanCong.tsx'],
      loiChinh: { man: 'ho-so-lop', chu: 'Hồ sơ lớp › hàng tên GV đầu trang' },
      loiTat: ['hoc-vien'], tatThem: ['Danh sách học sinh › Phân công GV'],
      khiCo: 'Lớp trong chi nhánh cần đổi GVCN hoặc GV bộ môn.',
      buoc: ['Bấm hàng tên GV, bấm <b>Đổi</b> cạnh tên, chọn GV mới.', 'Lưu, chọn <b>Hôm nay</b> hoặc <b>Từ tuần</b>.'],
      sai: 'Bấm <b>Hoàn tác</b> ngay sau khi lưu; lịch hẹn: <b>Huỷ lịch đổi</b>.',
      khongDuoc: ['Lớp đã kết thúc: mở lại lớp trước.'],
      sau: 'GV mới, GV cũ nhận tin và bàn giao.',
      tuKhac: ['đổi gv', 'đổi gvcn', 'phân công gv', 'giáo viên', 'assign teacher'],
    },
    {
      /* N499 ① (chủ SP 26/12): Admin kết thúc / mở lại lớp trong chi nhánh mình; xoá lớp vẫn của Head. */
      id: 'ket-thuc-lop', ten: 'Kết thúc, mở lại lớp', nhom: 'hv',
      loiChinh: { man: 'ho-so-lop', chu: 'Hồ sơ lớp › ⋯ › Kết thúc lớp / Mở lại lớp' },
      loiTat: ['luu-tru'],
      buoc: ['Mở hồ sơ lớp, bấm <b>⋯ › Kết thúc lớp</b>; lớp còn HV thì web hỏi trước.', 'Lớp đã kết thúc: <b>⋯ › Mở lại lớp</b>, hoặc bấm <b>Mở lại</b> ở Lưu trữ.'],
      tuKhac: ['đóng lớp', 'kết thúc lớp', 'mở lại lớp', 'close class', 'reopen'],
    },
    {
      id: 'sua-hv', ten: 'Sửa thông tin học viên, đổi lộ trình', nhom: 'hv',
      loiChinh: { man: 'ho-so-hv', chu: 'Hồ sơ HV › ⋯ › Sửa thông tin' },
      loiTat: ['ho-so-lop', 'p-sua-thong-tin', 'p-sua-ca-lop'], cung: 'sửa cả lớp một lần.',
      buoc: ['Ở hồ sơ HV, bấm <b>⋯ › Sửa thông tin</b>: họ tên, ngày sinh, liên hệ.', '<b>Lộ trình đang học</b> là của HV, không theo lớp: Admin đổi được (LT1 · LT2 · LT3 · RF).', 'Target (ghi <b>Lý do đổi Target</b> nếu cần), <b>Môn học</b>, <b>Tuần bắt đầu LT</b> sửa ở cùng khung; KCK: nhờ Head / TVV.'],
      tuKhac: ['target', 'môn học', 'tuần bắt đầu', 'họ tên', 'ngày sinh', 'liên hệ', 'lộ trình', 'edit student'],
    },
    {
      id: 'lich-thi', ten: 'Xem lịch thi, xuất Excel', nhom: 'hv',
      loiChinh: { man: 'hoc-vien', chu: 'Danh sách học sinh › Lịch thi', duong: HV, chi: { hd: 'hvl-goc', duong: HV, chu: 'Bấm tab <b>Lịch thi</b> ở hàng này.' } },
      loiTat: ['p-xuat-ds'],
      buoc: ['Mở <b>Danh sách học sinh</b>, tab <b>Lịch thi</b>.', '<b>Xuất Excel</b>: mẫu <b>Danh sách</b> hoặc <b>Báo cáo PH</b> (chọn tháng), theo bộ lọc đang xem; bấm nút xuất ở chân panel.'],
      tuKhac: ['excel', 'xuất', 'export', 'ngày thi'],
    },
    {
      id: 'tim-kiem', ten: 'Tìm HV, lớp, GV', nhom: 'hv',
      loiChinh: { chu: 'Ô tìm trên thanh trên', chi: { hd: 'tim-hv', chu: 'Gõ tên, email HV hoặc mã lớp.' } },
      buoc: ['Bấm <b>/</b> hoặc <b>Ctrl K</b> (hoặc ô tìm trên thanh trên), gõ ít nhất 2 chữ.', 'Kết quả chia <b>Học viên · Lớp · GV</b>; ↑ ↓ Enter để mở. Gõ "ft101" ra lớp MB FT 101.'],
      tuKhac: ['tìm', 'search', 'find', 'ft101'],
    },
    /* ---------------------------------------------------------------- Khác */
    XEM_CHUONG,
    GIAO_VIEC,
    VIEC_DUOC_GIAO,
    {
      id: 'phan-tich', ten: 'Xem thống kê theo kỳ, xuất Excel', nhom: 'khac',
      loiChinh: { man: 'phan-tich', chu: 'Phân tích', duong: '/phan-tich', chi: { hd: 'pt-goc', duong: '/phan-tich', chu: 'Chọn tab ở hàng này.' } },
      buoc: ['Mở <b>Phân tích</b>, chọn tab <b>Chi nhánh</b> · <b>Thi thật</b> · <b>SOS</b> · <b>Giáo viên</b>.',
        'Đổi khoảng bằng <b>Từ tuần</b> → <b>Đến tuần</b>, <b>Toàn bộ</b> hoặc <b>Chọn khoảng tuần</b>; bấm một số là mở danh sách ngay tại trang.', '<b>Xuất Excel</b> ở mọi tab; <b>In</b> ra A4 ngang ở tab Chi nhánh.'],
      tuKhac: ['thống kê', 'báo cáo', 'excel', 'analytics', 'report'],
    },
  ],
  tuan: [
    { nhip: 'Hằng ngày', viec: ['xem-so-mt', 'xem-gv-tre', 'xem-chuong'] },
    { nhip: 'Sau tuần Test', viec: ['nhap-ho', 'xem-lich-test'] },
    { nhip: 'Hằng tháng', viec: ['xuat-bc-ph', 'phan-tich'] },
    { nhip: 'Khi có', viec: ['giao-viec', 'viec-duoc-giao', 'xep-lich', 'xuat-test', 'sua-hv', 'sua-lich-lop', 'doi-gv-lop', 'lich-thi', 'tim-kiem'] },
  ],
  /* HD3-5: tab "Trường hợp" của Admin — nguồn từng câu ở `docs/anh/hd3-5-admin/khop-khac.md`. */
  tinhHuong: [
    {
      id: 'bc-ph-chua-du', ten: 'Báo cáo PH lớp chưa đủ / đợt quá hạn', the: 'xuat-bc-ph',
      may: ['Mọi lớp của chi nhánh viết đủ báo cáo PH của đợt: đêm đó bạn nhận một tin.', 'Đợt quá hạn còn lớp thiếu: mỗi đêm bạn nhận một tin.'],
      ban: 'Bấm dòng báo cáo của lớp xem phần thiếu; đợt không cần: <b>Không báo cáo đợt này</b>.',
      ai: ['GV có phần thiếu vẫn có việc Viết Báo cáo PH; bạn viết hộ thì phần đó xong luôn.'],
      tuKhac: ['báo cáo ph', 'thiếu', 'quá hạn', 'parent report'],
    },
    {
      id: 'nhap-ho-gv', ten: 'Nhập điểm hộ GV', the: 'nhap-ho',
      may: ['Bài GV chưa nhập hiện cho bạn ngay, không chờ quá hạn; lưu xong dòng rời ở cả hai bên.'],
      ban: 'Bấm dòng ở Công việc, Tổng quan hoặc Lịch Test tuần rồi gõ điểm.',
      ai: ['Lượt chốt: GV, GVCN nhận việc Case, PA như thường.'],
      tuKhac: ['nhập hộ', 'chấm thay', 'nhập bù'],
    },
    {
      id: 'khong-thay-nut', ten: 'Không thấy nút / không có quyền',
      may: ['Công việc của bạn có Điểm và Báo cáo PH.', 'Mục không làm được hiện mờ kèm lý do, như Dời hạn chấm: Chỉ Head.'],
      ban: 'Nhờ Head: dời hạn chấm, xoá lớp, xoá HV.',
      tuKhac: ['quyền', 'không thấy', 'chỉ Head', 'permission'],
    },
    {
      id: 'luu-loi', ten: 'Không lưu được, mất mạng',
      may: ['Ô điểm lưu hỏng viền đỏ, giá trị vẫn trong ô.'],
      ban: 'Bấm <b>Lưu lại</b> ở ô đó; xuất lỗi thì bấm lại nút xuất.',
      tuKhac: ['lỗi', 'mất mạng', 'không lưu', 'offline'],
    },
    {
      id: 'nhap-sai', ten: 'Nhập sai, muốn sửa',
      may: ['Điểm sửa được mọi lúc, có lịch sử; điểm đã huỷ được cất lại.'],
      ban: 'Bấm lại ô; điểm đã huỷ: <k>⋯</k> rồi <b>Khôi phục</b>; vắng nhầm: <b>Hoàn tác</b> hoặc xoá "-".',
      tuKhac: ['sửa', 'khôi phục', 'hoàn tác', 'undo'],
    },
    {
      id: 'doi-lich-vang', ten: 'Lịch Test đổi / HV vắng',
      may: ['Mock: "-" lần 1 dời sang tuần sau, lần 2 huỷ; lớp thường dời, không tự huỷ.', 'Gõ điểm trước tuần Test: hệ thống tự dời kỹ năng về tuần này.'],
      ban: 'Kế hoạch Test, hộp một đợt: <b>Dời</b> hoặc <b>Vắng</b>; cuối tuần: <b>Vẫn đổi lịch</b>.',
      ai: ['Mock lần 1: GVCN, GV kỹ năng đó nhận tin.'],
      tuKhac: ['dời lịch', 'vắng', 'lịch test', 'reschedule'],
    },
    {
      id: 'em-chuyen-lop', ten: 'HV chuyển lớp',
      may: ['Việc theo phân công ở lớp HV đang học; lượt có điểm đứng yên.', 'Progress, Final chưa có điểm theo lịch lớp mới; lớp mới đã qua mốc thì huỷ.'],
      /* N143: Admin chuyển lớp HV ở lớp thuộc chi nhánh mình (lớp đến chi nhánh nào cũng được); quyết định Head đã chốt thì không sửa. */
      ban: 'Hồ sơ HV › <b>⋯</b> › <b>Chuyển lớp…</b> (HV ở lớp thuộc chi nhánh bạn; lớp đến chi nhánh nào cũng được); quyết định lộ trình Head đã chốt thì nhờ Head sửa.',
      ai: ['GV bộ môn, GVCN lớp cũ làm Bàn giao.', 'Một Admin chi nhánh có việc Nhận thông tin, Admin khác có tin.'],
      tuKhac: ['chuyển lớp', 'đổi lớp', 'ph muốn chuyển lớp', 'transfer'],
    },
    {
      /* N317 ⑥ */
      id: 'sua-lo-trinh-cu', ten: 'Lộ trình cũ ghi nhầm',
      may: ['Lộ trình đã kết thúc chỉ sửa tên (LT1 · LT2 · LT3 · RF); lịch, kỳ vọng, SOS giữ nguyên.'],
      ban: 'Hồ sơ HV: bấm lộ trình cũ ở hàng lộ trình đầu trang, bấm tên ở dòng <b>Lộ trình</b>, chọn lại; bấm nhầm: <b>Hoàn tác</b>.',
      tuKhac: ['ghi nhầm lộ trình', 'sửa lộ trình cũ', 'lộ trình đã kết thúc', 'lt1', 'lt2'],
    },
    {
      id: 'em-tam-dung', ten: 'HV tạm dừng / kết thúc học',
      may: ['HV tạm dừng hoặc kết thúc học thì không sinh việc nhập điểm.'],
      ban: 'Hồ sơ HV: <b>⋯ › Tạm dừng / Kết thúc học</b>; HV quay lại: <b>Quay lại học</b>.',
      tuKhac: ['tạm dừng', 'nghỉ học', 'pause'],
    },
  ],
  vaiKhac: [
    { ten: 'Duyệt yêu cầu, đề xuất PA', cua: 'việc của Head', tuKhac: ['duyệt', 'approve'] },
    { ten: 'Dời hạn chấm', cua: 'việc của Head', tuKhac: ['dời hạn', 'reschedule'] },
    { ten: 'Xác nhận Case, PA', cua: 'việc của GV', tuKhac: ['case', 'phương án', 'sos'] },
  ],
  man: [
    {
      id: 'tong-quan', ten: 'Tổng quan', duong: ['/'],
      dangO: { cau: 'Số của chi nhánh, điểm chưa đủ và lớp cần chú ý.', sau: { chu: 'Công việc', duong: CV } },
      khongLam: [{ ten: 'Xếp, dời lịch Test', den: { chu: 'Kế hoạch Test', duong: KH } }, KHONG_QL],
      muc: [{ id: 'ad-tq-gv', viec: 'nhap-ho', ten: 'Nhập bù điểm', buoc: ['Bấm số ở ô <b>Điểm chưa đủ</b>, hoặc số ở bảng <b>Lớp cần chú ý</b>.', 'Bấm dòng, gõ điểm HV còn trống.'] }],
    },
    {
      id: 'phan-tich', ten: 'Phân tích', duong: ['/phan-tich'],
      dangO: { cau: 'Thống kê theo kỳ: chi nhánh, SOS, thi thật, giáo viên.', truoc: { chu: 'Tổng quan', duong: '/' } },
      khongLam: [KHONG_QL],
      muc: [{ id: 'ad-pt', viec: 'phan-tich', ten: 'Bốn tab phân tích', buoc: ['<b>Từ tuần</b> → <b>Đến tuần</b> cho mọi tab, thêm <b>Toàn bộ</b> · <b>Chọn khoảng tuần</b>.', 'Bấm số mở danh sách ngay tại trang; <b>Xuất Excel</b> ở cuối hàng lọc.'] }],
    },
    {
      id: 'hoc-vien', ten: 'Danh sách học sinh', duong: [HV],
      dangO: { cau: 'Tìm HV, lớp trong chi nhánh; xem nhanh một HV.', sau: { chu: 'Lịch Test tuần', duong: TEST } },
      muc: [mucGv('hoc-vien', 'hv-tim'), { id: 'ad-hvl-goc', ten: 'Xem và lọc', buoc: ['Ô <b>Xem</b>: phạm vi chi nhánh của bạn; tab <b>Tất cả</b> · <b>Lịch thi</b> · <b>Phân công GV</b>.', 'Bấm dòng HV mở panel một HV.'], chi: { hd: 'hvl-goc', duong: HV, chu: 'Tab và lọc của trang ở hàng này.' } },
        { id: 'ad-hvl-them', viec: 'them-hv', ten: 'Thêm lớp, thêm học viên', buoc: ['<b>+ Lớp</b>: chọn <b>Chi nhánh</b>, <b>Chương trình</b>, gõ <b>Số lớp</b>.', '<b>+ Thêm học viên</b>: gõ từng HV, hoặc dán bảng từ Excel, chọn cột rồi bấm <b>Dán</b>.'] },
        { id: 'ad-hvl-phan-cong', viec: 'doi-gv-lop', ten: 'Phân công GV', buoc: ['Tab <b>Phân công GV</b>: mọi lớp đang chạy của chi nhánh; bấm ô, chọn GV.', 'Ô trống: chọn là lưu. Đổi người: <b>Lưu</b> cuối dòng, chọn <b>Hôm nay</b> hoặc <b>Từ tuần</b>.', 'Ô <b>Chờ đổi</b>: <b>Đổi ngày</b> hoặc <b>Huỷ lịch đổi</b>.'] }],
    },
    {
      id: 'ho-so-lop', ten: 'Hồ sơ lớp', duong: ['/hoc-vien/lop'],
      dangO: { cau: 'Một lớp: HV, điểm Mock Test của lớp, Báo cáo PH.', truoc: { chu: 'Danh sách học sinh', duong: HV } },
      muc: [
        { id: 'ad-lop-xem', ten: 'Xem lớp', buoc: ['Tab <b>Học viên</b>: bảng HV của lớp.', 'Cuối trang: <b>Điểm Test của lớp</b> (lớp thường); lớp Fast Track xem tab <b>Mock Test</b>.'] },
        { id: 'ad-lop-sua-lich', viec: 'sua-lich-lop', ten: 'Sửa thông tin, lịch lớp', buoc: ['<b>⋯ › Thông tin lớp</b>: số lớp, chương trình, tuần khai giảng; lớp thường thêm Progress, Final.'] },
        { id: 'ad-lop-them-hv', viec: 'them-hv', ten: 'Thêm học viên', buoc: ['<b>⋯ › + Học viên</b>: thêm HV vào lớp (dán Excel được).'] },
        { id: 'ad-lop-sua', viec: 'sua-hv', ten: 'Sửa thông tin cả lớp', buoc: ['<b>⋯ › Sửa thông tin học viên</b>: bảng cả lớp, sửa nhiều HV một lần.'] },
        { id: 'ad-lop-ket-thuc', viec: 'ket-thuc-lop', ten: 'Kết thúc, mở lại lớp', buoc: ['<b>⋯ › Kết thúc lớp</b>; lớp đã kết thúc: <b>⋯ › Mở lại lớp</b>.'] },
        { id: 'ad-lop-doi-gv', viec: 'doi-gv-lop', ten: 'Đổi GV của lớp', buoc: ['Bấm hàng tên GV đầu trang, bấm <b>Đổi</b> cạnh tên.', 'Chọn GV mới, lưu, chọn <b>Hôm nay</b> hoặc <b>Từ tuần</b>.'] },
        { id: 'ad-lop-bc-ph', viec: 'xuat-bc-ph', ten: 'Báo cáo PH của lớp', buoc: ['Tab <b>Báo cáo</b> (FT: <b>Báo cáo tháng/tuần</b>): chọn <b>Đợt báo cáo</b>; bấm <b>Xuất</b>, chọn cả lớp hoặc HV đang mở, Excel hoặc PDF.', '<b>+ Đợt báo cáo</b> · <b>Không báo cáo đợt này</b>.'] },
      ],
    },
    {
      id: 'ho-so-hv', ten: 'Hồ sơ học viên', duong: ['/hoc-vien/'],
      dangO: { cau: 'Một HV: điểm, Case, ý thức, lộ trình; sửa thông tin và lộ trình.', truoc: { chu: 'Danh sách học sinh', duong: HV } },
      khongLam: [{ ten: 'Xác nhận Case, PA', cua: 'việc của GV' }],
      muc: [{ id: 'ad-hv', viec: 'sua-hv', ten: 'Sửa thông tin, đổi lộ trình', buoc: ['<b>⋯ › Sửa thông tin</b> (có <b>Lộ trình đang học</b>) · <b>⋯ › Lịch sử</b>.', 'Bốn tab <b>Học thuật</b> · <b>Ý thức - Vi phạm</b> · <b>Tình hình học tập - SOS</b> · <b>Hành trình</b>: chỉ xem.'] }],
    },
    {
      id: 'luu-tru', ten: 'Lưu trữ', duong: ['/hoc-vien/luu-tru'],
      dangO: { cau: 'Lớp đã kết thúc và HV đã lưu trữ (từ ô tìm “Tìm trong HV lưu trữ ›”).', truoc: { chu: 'Danh sách học sinh', duong: HV } },
      muc: [{ id: 'ad-luu-tru', ten: 'Xem Lưu trữ', buoc: ['Bốn tab: <b>Lớp đã kết thúc</b> · <b>Học viên đã lưu trữ</b> · <b>Công việc</b> · <b>Đã xoá</b>; chia theo chi nhánh, học viên theo lớp cuối.', 'HV về học: bấm <b>Quay lại học</b> ở dòng HV.'] }, { id: 'ad-lt-viec', ten: 'Việc đã xong hơn 30 ngày', buoc: ['Tab <b>Công việc</b>: theo nhóm việc · đợt MT · HV · lớp · tháng.', '<b>Tìm trong Lưu trữ…</b> · <b>Ngày hoàn thành</b> · bấm dòng mở việc.'] }],
    },
    {
      id: 'ho-so-gv', ten: 'Hồ sơ giáo viên', duong: ['/giao-vien'],
      dangO: { cau: 'Một GV: lớp dạy, số theo khoảng tuần (chỉ xem).', truoc: { chu: 'Phân tích', duong: '/phan-tich' } },
      khongLam: [{ ten: 'Sửa kỹ năng của GV', cua: 'việc của Head' }],
      muc: [{ id: 'ad-hsgv', ten: 'Xem hồ sơ giáo viên', buoc: ['<b>Từ tuần</b> → <b>Đến tuần</b>: dải Việc · Chấm Test (% đúng hạn · Quá hạn) theo khoảng đó; tab <b>Học thuật</b> · <b>Việc & Case</b>.', 'Bấm số mở danh sách ngay tại trang.'] }],
    },
    {
      /* Khối "Test tuần này" chỉ có khi tuần có Test — chi nhánh nhỏ thường trống, nên Lịch Test tuần không "Chỉ cho tôi". */
      id: 'lich-test', ten: 'Lịch Test tuần', duong: ['/test', TEST],
      dangO: { cau: 'Test của một tuần cả chi nhánh: quá hạn chấm, lớp có Test.', truoc: { chu: 'Kế hoạch Test', duong: KH }, sau: { chu: 'Công việc', duong: CV } },
      khongLam: [KHONG_QL],
      muc: [
        { id: 'lt-nhap-ho', viec: 'nhap-ho', ten: 'Nhập bù điểm', buoc: ['Bấm dòng lớp: lưới điểm mở ngay dưới.', 'Gõ điểm; sửa ô ngoài phân công: ghi <b>Lý do sửa</b>.'] },
        { id: 'lt-xuat', viec: 'xuat-test', ten: 'Xuất Excel kết quả Test', buoc: ['<b>Xuất Excel…</b> ở hàng tiêu đề: tab <b>Điểm Test</b> theo phạm vi của bạn; cột <b>Email</b> ngay sau Tên.'] },
      ],
    },
    {
      id: 'ke-hoach', ten: 'Kế hoạch Test', duong: [KH],
      dangO: { cau: 'Xếp, dời lịch MT, Progress, Final các lớp.', sau: { chu: 'Lịch Test tuần', duong: TEST } },
      khongLam: [KHONG_QL],
      muc: [
        { id: 'ad-kh-xoa', ten: 'Xoá lịch, ghi chú', buoc: ['Lớp thường: <b>Xoá lịch</b> ở đầu hộp → đợt về <b>Chưa xếp</b> (đã có điểm / đã làm bài: nút mờ). FT: <b>Xoá MTn</b>.', 'Ô <b>Ghi chú lịch Test</b> trong hộp; <b>+ Ghi chú lớp</b> dưới bảng.'] },
        { id: 'ad-kh-tim', ten: 'Tìm lớp, học viên', buoc: ['Gõ vào <b>Tìm lớp, học viên hoặc email</b>: chọn HV → lớp mở, hàng HV được đánh dấu.'] },
        { id: 'ad-kh-xuat', viec: 'xuat-test', ten: 'Xuất Excel kế hoạch, điểm Test', buoc: ['<b>Xuất Excel…</b> cạnh <b>Xếp nhiều MT…</b>: tab <b>Lịch Test</b> mở sẵn.'] },
      ],
    },
    {
      id: 'diem-lop', ten: 'Điểm theo lớp (link cũ)', duong: ['/test/diem-lop'],
      dangO: { cau: 'Link cũ: mở Lịch Test tuần cùng panel Nhập điểm của một lớp.', truoc: { chu: 'Lịch Test tuần', duong: TEST } },
      muc: [{ id: 'dl-nhap-ho', viec: 'nhap-ho', ten: 'Nhập bù điểm', buoc: ['Chọn lượt (MT1, MT2…) và môn (<b>Tất cả · L · R · W1 · W2 · S</b>).', '<b>Chỉ ô còn trống</b> để nhập nốt.'] }],
    },
    {
      id: 'nhap-diem', ten: 'Hồ sơ lượt Test', duong: ['/nhap-diem', '/bang-diem-thuong', '/mock-test', '/luot-test'],
      dangO: { cau: 'Điểm một lượt Test của một HV.', truoc: { chu: 'Lịch Test tuần', duong: TEST } },
      muc: [{ id: 'nd-nhap-ho', viec: 'nhap-ho', ten: 'Nhập bù điểm', buoc: ['Gõ điểm; Enter sang ô còn nhập kế.', 'HV vắng: gõ <b>-</b>.'] }],
    },
    {
      id: 'cong-viec', ten: 'Công việc', duong: [CV],
      dangO: { cau: 'Điểm GV trong chi nhánh còn thiếu (cả Speaking) và Báo cáo PH.', truoc: { chu: 'Tổng quan', duong: '/' } },
      khongLam: [KHONG_QL, { ten: 'Xác nhận Case, PA', cua: 'việc của GV' }],
      muc: [
        { id: 'ad-cv', ten: 'Lọc bài chấm', buoc: ['Ô tìm (HV, mã HV, lớp, tên việc) · <b>Mọi lớp</b> · <b>Trạng thái</b>; việc xong hơn 30 ngày ở <b>Lưu trữ ›</b>.'] },
      ],
    },
    {
      id: 'ho-so-ca-nhan', ten: 'Hồ sơ cá nhân', duong: ['/ho-so-ca-nhan'],
      dangO: { cau: 'Thông tin và mật khẩu của bạn.' },
      muc: [mucGv('ho-so-ca-nhan', 'hs-sua')],
    },
    {
      id: 'huong-dan', ten: 'Hướng dẫn', duong: ['/huong-dan'],
      dangO: { cau: 'Mọi việc của bạn trên một trang, in được.' },
      muc: [mucGv('huong-dan', 'hd-dung')],
    },
    /* ---------------------------------------------------------------- panel đang mở */
    {
      id: 'p-nhap-diem', ten: 'Nhập điểm đang mở', duong: [], panel: 'nhap-diem', the: 'nhap-ho',
      dangO: { cau: 'Gõ điểm từng HV cho một lượt Test.' },
      khongLam: [KHONG_QL],
      muc: [{ id: 'pn-go', viec: 'nhap-ho', ten: 'Nhập bù điểm', buoc: ['Gõ điểm HV còn trống; Enter sang ô kế (lớp thường: ô môn hai tầng, kết quả dưới tên).', 'HV vắng: gõ <b>-</b>.', 'Xong: <b>Lớp tiếp</b> / <b>Việc tiếp</b>.'] }],
    },
    {
      id: 'p-xep-lich-mt', ten: 'Xếp lịch Test đang mở', duong: [], panel: 'xep-lich-mt', the: 'xep-lich',
      dangO: { cau: 'Xếp lịch MT cho một hay nhiều lớp.' },
      khongLam: [KHONG_QL],
      muc: [{ id: 'pxl-xep', viec: 'xep-lich', ten: 'Xếp, dời lịch MT', buoc: ['Chọn lớp, tuần từng MT; mỗi tuần một lượt MT — tuần đã có MT thì hệ thống chặn, lý do ở ô.', 'Lưu: đợt về lịch mới; Thứ Sáu tới Chủ nhật hệ thống hỏi trước, bấm <b>Vẫn đổi lịch</b> để đổi.'] }],
    },
    {
      id: 'p-sua-thong-tin', ten: 'Sửa thông tin đang mở', duong: [], panel: 'sua-thong-tin', the: 'sua-hv',
      dangO: { cau: 'Sửa thông tin và lộ trình của một HV.' },
      muc: [{ id: 'pst-sua', viec: 'sua-hv', ten: 'Sửa thông tin học viên, đổi lộ trình', buoc: ['Sửa họ tên, ngày sinh, liên hệ; <b>Lộ trình đang học</b> đổi được (LT1 · LT2 · LT3 · RF).', 'Đổi Target: ghi <b>Lý do đổi Target</b> nếu cần, rồi <b>Lưu</b>.'] }],
    },
    {
      id: 'p-sua-ca-lop', ten: 'Sửa thông tin cả lớp đang mở', duong: [], panel: 'sua-ca-lop', the: 'sua-hv',
      dangO: { cau: 'Bảng cả lớp: sửa thông tin nhiều HV một lần.' },
      muc: [{ id: 'psl-sua', viec: 'sua-hv', ten: 'Sửa thông tin cả lớp', buoc: ['Sửa trực tiếp ô trong bảng; đổi Target nhiều HV: một <b>Lý do đổi Target</b> chung.', '<b>Lưu</b> một lần cho cả lớp.'] }],
    },
    {
      id: 'p-them-hv', ten: 'Thêm học viên đang mở', duong: [], panel: 'them-hv', the: 'them-hv',
      dangO: { cau: 'Thêm một hoặc nhiều học viên vào lớp.' },
      muc: [{ id: 'pth-them', viec: 'them-hv', ten: 'Thêm học viên', buoc: ['Chọn <b>Thêm vào lớp</b>, gõ từng HV hoặc dán bảng từ Excel / Google Sheets.', 'Hệ thống gợi ý cột. Chưa đúng thì chọn lại, rồi bấm <b>Dán</b>.', 'Kiểm lại dòng đỏ, bấm nút <b>Thêm học viên</b>.'] }],
    },
    {
      id: 'p-xuat-ds', ten: 'Xuất Excel học viên đang mở', duong: [], panel: 'xuat-ds', the: 'lich-thi',
      dangO: { cau: 'Xuất danh sách hoặc báo cáo PH của học viên theo bộ lọc.' },
      khongLam: [{ ten: 'Xuất điểm Test', den: { chu: 'Test › Kế hoạch Test › Xuất Excel…', duong: KH } }],
      muc: [{ id: 'pxd-xuat', viec: 'lich-thi', ten: 'Xem lịch thi, xuất Excel', buoc: ['Chọn <b>Mẫu</b>: <b>Danh sách</b> hoặc <b>Báo cáo PH</b> (chọn <b>Tháng</b>); <b>Phạm vi</b> theo bộ lọc hay cả chi nhánh.', 'Bấm nút xuất ở chân panel: tệp tải về máy, nhật ký ghi lại.'] }],
    },
    {
      id: 'p-xuat', ten: 'Xuất Excel đang mở', duong: [], panel: 'xuat-excel', the: 'xuat-test',
      dangO: { cau: 'Xuất điểm Test hoặc lịch Test các lớp trong chi nhánh của bạn.' },
      khongLam: [{ ten: 'Xếp, dời lịch Test', den: { chu: 'Kế hoạch Test', duong: KH } }],
      muc: [{ id: 'px-xuat', viec: 'xuat-test', ten: 'Xuất Excel điểm Test, lịch Test', buoc: ['Tab <b>Điểm Test</b> hoặc <b>Lịch Test</b>; chọn khung lớp, chi nhánh, lớp, thời gian.', 'Bấm <b>Xuất Excel</b> ở chân panel: tệp tải về máy, nhật ký ghi lại.'] }],
    },
  ],
  luat: [
    ...luatGv('han-cham', 'dau-gach'),
    { id: 'ad-luat-quyen', ten: 'Admin làm / không làm', buoc: ['Làm: xếp / dời lịch Test, xoá / khôi phục MT và từng kỹ năng của MT, nhập bù / sửa điểm, viết hộ báo cáo PH, sửa thông tin HV, đổi lộ trình (cả lộ trình đã kết thúc ghi nhầm), xuất Excel và báo cáo PH.', 'Trong chi nhánh bạn: tạo lớp, thêm HV, sửa số lớp, chương trình, lịch lớp, thông tin cả lớp, Target, môn học, tuần bắt đầu, đổi GV, chuyển lớp HV, kết thúc / mở lại lớp.', 'Huỷ / khôi phục lượt: khi công tắc <b>Mở sửa lịch Test</b> bật.', 'Chỉ Head: dời hạn chấm, quyết định lộ trình tiếp theo, xoá lớp, xoá HV.', 'Case, Ý thức, Phối hợp: chỉ xem.'] },
  ],
  tu: HD_GV.tu.filter((x) => ['MT (Mock Test)', 'Lớp thường (không phải FT)', 'Kỳ vọng', 'SOS 1 · 2 · 3', 'GVCN · GVBM', 'Chấm Speaking', 'KCK', 'Mã tuần', 'Head'].includes(x.ten)),
};
