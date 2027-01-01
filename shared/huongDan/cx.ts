/**
 * Hướng dẫn CX — HD-V2 (c), HD-V3-C (13/11, đối chiếu `docs/superpowers/specs/2026-11-13-huong-dan-v3/doi-chieu-tvv-cx.md`). Như TVV nhưng theo chi nhánh của
 * CX (bỏ trống = toàn hệ thống): Tổng quan V5 (3 ô + HV cần chú ý, Meeting chờ kết quả), Học viên & Lớp, Kết quả thi thật ở Hồ sơ HV. N52 (chủ SP 18/11): xem mọi thứ như QL (Test,
 * Công việc, phần GV); sửa phía TVV (Bước tiếp, lộ trình, môn, Trao đổi với PH…) + Ý thức + lớp / chuyển lớp; không học thuật (điểm, Case / PA). N58 + N63 (21/11): CX có việc riêng — GĐCN/CX ghi kết quả họp
 * và việc được giao; Cuối khoá: chỉ xem.
 * Việc, màn, luật dùng lại của `tvv.ts` (`lam` là MỘT nguồn — xem `ql.ts`).
 */
import { HD_TVV, LUAT_TVV, TINH_HUONG_CX, TU_TVV, VAI_KHAC_TVV, VIEC_TVV, manHoSoVai, manPanelTvvCx } from './tvv.ts';
import { GIAO_VIEC, MUC_LOC_CV, VIEC_DUOC_GIAO, XEM_CHUONG } from './chung.ts';
import type { HuongDan, ViecHd } from './kieu.ts';
import { HOP_DON_VI_BAT } from '../domain/hopDonVi.ts';

const HV = '/hoc-vien';
const CV = '/cong-viec';
const TEST = '/test/lich';
const tvv = (id: string): ViecHd => VIEC_TVV.find((v) => v.id === id)!;
const KHONG = [{ ten: 'Nhập điểm, ghi Case, PA', cua: 'việc của GV' }, { ten: 'Phân công GV, duyệt yêu cầu', cua: 'việc của Head' }] as const;

const VIEC_CX: ViecHd[] = [
  {
    id: 'xem-so', ten: 'Xem Tổng quan mỗi sáng', nhom: 'hv',
    loiChinh: { man: 'tong-quan', chu: 'Tổng quan', duong: '/', chi: { hd: 'tq-can-xu-ly', duong: '/', chu: 'Bấm một số để xem danh sách tạo nên nó.' } },
    buoc: ['Mở <b>Tổng quan</b>: đầu trang chọn <b>Chi nhánh</b> (mặc định tất cả) và khung Fast Track / Lớp thường khi có cả hai.',
      'Ba ô đầu trang: <b>Việc của tôi</b> · <b>HV SOS 2–3</b> · <b>Chưa chốt bước tiếp</b>; bấm số mở danh sách.',
      'Dưới ô: <b>HV cần chú ý</b> (đang thiếu gì, ai phải làm), <b>Meeting chờ kết quả</b> và <b>Tình hình</b>.'],
    tuKhac: ['sáng', 'số liệu', 'chi nhánh', 'numbers', 'branch', 'đạt target', 'sos'],
  },
  {
    id: 'loc-hv', ten: 'Theo dõi HV, gọi phụ huynh', nhom: 'hv',
    loiChinh: { man: 'hoc-vien', chu: 'Danh sách học sinh › lọc', duong: HV, chi: { hd: 'hvl-goc', duong: HV, chu: 'Góc nhìn và lọc phụ ở hàng này.' } },
    buoc: ['Ô <b>Xem</b>: <b>Mọi chi nhánh</b> (mặc định) hoặc một chi nhánh; đoạn <b>Tất cả</b> · <b>Đang SOS</b> · <b>Lịch thi</b> · <b>Phân công GV</b> (chỉ xem).',
      'Tích ô ở cột <b>Lọc</b>: SOS, Ý thức, <b>Thi tháng này</b>, <b>Thi xong, chờ KQ</b>, <b>Tạm dừng</b>, <b>Sắp thi</b>, <b>Thiếu thông tin</b>, <b>Chờ bước tiếp</b>.',
      'Bấm <b>tên</b> HV mở hồ sơ; <b>⋯</b> cuối dòng: thao tác khác.'],
    tuKhac: ['cần chú ý', 'sos', 'tạm dừng', 'sắp thi', 'filter', 'phụ huynh', 'gọi'],
  },
  {
    id: 'meeting', ten: 'Theo dõi meeting CX/GĐCN', nhom: 'hv',
    loiChinh: { man: 'ho-so-hv', chu: 'Hồ sơ HV › Tình hình học tập - SOS' },
    buoc: ['GVCN giữ Meeting khi mở tuyến thì CVXL xếp lịch, GĐCN/CX meeting với HV, ghi kết quả meeting, TVV trao đổi với PH.',
      'Xem tiến độ: hồ sơ HV › tab <b>Tình hình học tập - SOS</b> › <b>Phối hợp SOS</b>; cột báo PH ghi “Chờ TVV” hoặc kết quả.', '<b>Kết quả meeting</b> ở <b>Công việc › Học thuật</b>: meeting SOS mặc định GĐCN, rồi CX; meeting vi phạm mặc định CX toàn hệ thống, rồi CX chi nhánh, rồi GĐCN; không có ai thì Head; GĐCN / Head đổi được người; ghi kết quả rồi bấm dấu tròn.', 'Meeting SOS: GĐCN/CX meeting với HV; meeting vi phạm: CX/GĐCN meeting với PH, ở <b>Ý thức & PH › Vi phạm</b>.'],
    tuKhac: ['sos 3', 'ý thức', 'gđcn', 'họp', 'rp 2.1', 'report 4', 'meeting'],
  },
  {
    id: 'thi-that', ten: 'Ghi kết quả thi thật', nhom: 'hv',
    loiChinh: { man: 'ho-so-hv', chu: 'Hồ sơ HV › Kết quả thi thật' },
    loiTat: ['hoc-vien', 'p-sau-thi'], tatThem: ['⋯ dòng HV'], cung: 'mở cùng chỗ.',
    buoc: ['Ở hồ sơ HV (lộ trình FT hoặc KET / PET), bấm <b>⋯ › Kết quả thi thật</b>.', 'Gõ <b>Ngày thi</b>, điểm L R W S, bấm <b>Lưu điểm</b> (HV không thi: <b>Không thi</b>); nhập được cả khi HV đã Lưu trữ.',
      'Có kết quả: <b>Bước tiếp</b> ngay trong cùng panel — việc của Head hoặc TVV; CX chọn thay được.'],
    tuKhac: ['ielts', 'điểm thi', 'kết quả thi', 'exam result', 'ket', 'pet'],
  },
  {
    ...tvv('sua-hv'),
    buoc: ['Ở hồ sơ HV, bấm <b>⋯ › Sửa thông tin</b> (liên hệ, Dự kiến thi, Target, ghi chú).', 'Đổi Target: ghi <b>Lý do đổi Target</b> nếu cần. Đổi được cả Lộ trình đang học, Môn học.',
      'Cả lớp: hồ sơ lớp › ⋯ <b>Thao tác khác</b> › <b>Sửa thông tin học viên</b>.'],
  },
  { ...tvv('them-hv'), buoc: ['Mở <b>Danh sách học sinh</b> › <b>+ Thêm học viên</b>: gõ từng HV, hoặc dán bảng từ Excel, chọn cột rồi bấm <b>Dán</b>.',
    'Lớp mới: nút <b>+ Lớp</b>, mọi chi nhánh. Bảng <b>Sửa thông tin học viên</b> của lớp cũng dán Excel được. Phân công giáo viên do Head làm.'] },
  { ...tvv('xuat-ds'), buoc: ['Mở <b>Danh sách học sinh</b>, đặt bộ lọc, bấm <b>Xuất Excel</b>.', 'Ngăn xuất đúng danh sách đang lọc; khối <b>Mẫu</b> có <b>Báo cáo PH</b> theo tháng.'] },
  { ...tvv('phan-tich'), buoc: ['Mở <b>Phân tích</b>; chi nhánh của bạn; tab <b>Chi nhánh</b> · <b>Thi thật</b> · <b>SOS</b> (lớp thường: <b>Test</b>) · <b>Giáo viên</b> · <b>Ý thức</b>.',
    'Kỳ: <b>Toàn bộ</b> hoặc <b>Chọn khoảng tuần</b>; Chi nhánh, Thi thật mặc định một tháng; SOS 3 tháng; tab khác 2 tuần.', 'Bấm số mở danh sách tại trang; <b>Xuất Excel</b> ở hàng lọc.'] },
];

const THU_TU = ['xem-so', 'xem-chuong', 'giao-viec', 'viec-duoc-giao', 'loc-hv', 'thi-that', 'meeting', 'tra-lai-vi-pham', 'doi-nguoi-han', 'dang-theo-doi', 'sua-hv', 'tam-dung', 'xem-case', 'lich-su', 'them-hv', 'tim-kiem', 'luu-tru', 'xuat-ds', 'phan-tich'];

const HD_CX_DAY: HuongDan = {
  viec: [],
  lam: THU_TU.map((id) => [...VIEC_CX, ...VIEC_TVV, XEM_CHUONG, GIAO_VIEC, VIEC_DUOC_GIAO].find((v) => v.id === id)!),
  tuan: [
    { nhip: 'Hằng ngày', viec: ['xem-so', 'xem-chuong', 'loc-hv'] },
    { nhip: 'Hằng tháng', viec: ['phan-tich', 'xuat-ds'] },
    { nhip: 'Khi có', viec: ['giao-viec', 'viec-duoc-giao', 'sua-hv', 'xem-case', 'meeting', 'tra-lai-vi-pham', 'doi-nguoi-han', 'dang-theo-doi', 'them-hv', 'lich-su', 'tim-kiem', 'luu-tru', 'tam-dung', 'thi-that'] },
  ],
  /* HD3-3: chỉ trường hợp CX gặp (nguồn: `docs/anh/hd3-3-tvv-cx/khop-khac.md`); N52: CX không có việc của mình. */
  tinhHuong: TINH_HUONG_CX,
  vaiKhac: [
    ...VAI_KHAC_TVV,
    { ten: 'Trao đổi với PH về vi phạm, chốt ngày thi', cua: 'việc của TVV', tuKhac: ['phụ huynh', 'gọi', 'ngày thi', 'parent', 'exam date'] },
    { ten: 'Chọn bước tiếp sau thi', cua: 'việc của Head, TVV', tuKhac: ['bước tiếp', 'lộ trình mới', 'next step'] },
  ],
  man: [
    {
      id: 'tong-quan', ten: 'Tổng quan', duong: ['/'],
      dangO: { cau: 'Ba ô số, HV cần chú ý, Meeting chờ kết quả và Tình hình của chi nhánh đang chọn (mặc định tất cả).', sau: { chu: 'Danh sách học sinh', duong: HV } },
      khongLam: [...KHONG],
      muc: [
        { id: 'cx-tq-so', ten: 'HV cần chú ý · Tình hình', buoc: ['<b>HV cần chú ý</b>: tối đa 8 HV SOS 2–3, đang thiếu bước nào, ai phải làm; <b>Xem tất cả ›</b> mở cả danh sách.', '<b>Meeting chờ kết quả</b>: số buổi của từng người giữ; bấm dòng mở các buổi đó.', '<b>Tình hình</b>: Đạt MT · SOS 1 · 2 · 3 · Thi tháng này · Đạt Target thi thật; bấm số mở danh sách.'] },
        { id: 'cx-tq-dau', ten: 'Đầu trang', buoc: ['Link <b>Lịch thi ›</b> · <b>Báo cáo ›</b> (mở tab <b>Chi nhánh</b> của Phân tích).', 'Chuông: tin việc của bạn; tab <b>Đang theo dõi</b> trong chuông cho việc bạn theo dõi.'] },
      ],
    },
    { /* SUA-2211-B (chủ SP 22/11 ý 14): TVV không còn Phân tích — màn này chỉ của CX. */ id: 'phan-tich', ten: 'Phân tích', duong: ['/phan-tich'], khongLam: [KHONG[0]], dangO: { cau: 'Thống kê theo kỳ: chi nhánh, thi thật, SOS.', truoc: { chu: 'Tổng quan', duong: '/' } }, muc: [{ id: 'cx-pt', ten: 'Tab phân tích', buoc: ['<b>Chi nhánh</b> · <b>Thi thật</b> · <b>SOS</b> · <b>Giáo viên</b> · <b>Ý thức</b> (Phân tích V2), như Head.',
      'Mọi chi nhánh; <b>Toàn bộ</b> · <b>Chọn khoảng tuần</b>; bấm số mở danh sách ngay tại trang; <b>Xuất Excel</b> ở hàng lọc.'],
      chi: { hd: 'pt-goc', duong: '/phan-tich', chu: 'Chọn tab ở hàng này.' } }] },
    {
      id: 'hoc-vien', ten: 'Danh sách học sinh', duong: [HV],
      dangO: { cau: 'Tìm HV, lớp mọi chi nhánh; thêm lớp, học viên; xuất Excel; xem nhanh một HV.', truoc: { chu: 'Tổng quan', duong: '/' } },
      khongLam: [...KHONG],
      muc: [
        { id: 'hv-tim', ten: 'Tìm HV, lớp', buoc: ['Bấm <b>/</b> hoặc <b>Ctrl K</b> (hoặc ô tìm trên thanh trên), gõ ít nhất 2 chữ.', 'Kết quả chia <b>Học viên · Lớp</b>, chỉ người bạn được xem; ↑ ↓ Enter để mở. Không thấy: <b>Tìm trong HV lưu trữ ›</b>.'],
          chi: { hd: 'tim-hv', chu: 'Gõ tên, email HV hoặc mã lớp.' } },
        { id: 'cx-hvl-menu', ten: 'Bảng và thao tác dòng', buoc: ['Bấm <b>tên</b> HV mở hồ sơ.',
          '<b>⋯</b> cuối dòng: <b>Sửa thông tin</b>, <b>Tạm dừng / Kết thúc học</b>, <b>Kết quả thi thật</b>…'] },
      ],
    },
    /* N52: CX xem Test, Công việc (xem / làm thay), Họp đơn vị như QL — không việc của mình. */
    {
      id: 'lich-test', ten: 'Lịch Test tuần', duong: ['/test', TEST, '/nhap-diem', '/bang-diem-thuong'],
      dangO: { cau: 'Test của một tuần: lớp có Test, bài chưa chấm.', sau: { chu: 'Công việc', duong: CV } },
      khongLam: [...KHONG],
      muc: [{ id: 'cx-lt', ten: 'Xem Test tuần', buoc: ['Chọn tuần ở <b>‹ W3 SEP ›</b> hoặc <b>Tuần này</b>; bấm dòng lớp mở lưới điểm để xem.', 'Nhập điểm, xếp / dời lịch Test là việc của GV, Admin.'] }],
    },
    {
      id: 'cong-viec', ten: 'Công việc', duong: [CV],
      dangO: { cau: 'Mọi việc trong phạm vi của bạn — xem, sửa khi cần; GĐCN/CX ghi kết quả meeting và việc được giao cho bạn là của bạn.', truoc: { chu: 'Tổng quan', duong: '/' } },
      muc: [{ id: 'cx-vh', ten: 'Giao việc, theo dõi', buoc: ['Tab <b>Vận hành</b> › <b>Tất cả</b>: việc giao tay của mọi người; <b>+ Task</b> › <b>Việc tuỳ chỉnh</b> ở đầu trang.', 'Bấm dòng mở việc tại chỗ: <b>Hạn</b>, <b>Phụ trách</b>, <b>Khẩn cấp</b>, việc con.', '<b>Hạng mục…</b>: thêm, đổi tên, sắp ▲▼, ẩn hạng mục của chi nhánh.'] }, { id: 'cx-cv', ten: 'Xem, sửa việc', buoc: ['<b>Của tôi · Của GV · Tất cả</b> (Lead TVV: <b>Của TVV</b>); chi nhánh mặc định <b>Tất cả chi nhánh</b>.',
        'Bấm dòng mở việc ngay tại trang; lưu là xong — lịch sử ghi tên bạn, việc vẫn của người giữ.', 'Bạn làm: <b>Kết quả meeting</b> và việc được giao ở tab <b>Vận hành</b> của Công việc.'] }, MUC_LOC_CV],
    },
    { id: 'yeu-cau', ten: 'Yêu cầu của tôi', duong: [`${CV}/yeu-cau`], dangO: { cau: 'Đề nghị bạn đã gửi và kết quả.', truoc: { chu: 'Công việc', duong: CV } },
      muc: [{ id: 'cx-yc', ten: 'Xem yêu cầu đã gửi', buoc: ['Mỗi dòng một đề nghị: trạng thái <b>Chờ</b> · <b>Đã duyệt</b> · <b>Từ chối</b>; bấm dòng xem chi tiết.'] }] },
    { id: 'bao-cao', ten: 'Họp đơn vị', duong: [`${CV}/bao-cao`], dangO: { cau: 'Báo cáo tuần / tháng của các đơn vị (chỉ xem).', truoc: { chu: 'Công việc', duong: CV } },
      muc: [{ id: 'cx-bc', ten: 'Xem báo cáo đơn vị', buoc: ['Chọn kỳ và chi nhánh ở hàng lọc; bấm số mở danh sách ngay tại trang.'] }] },
    ...manHoSoVai(true),
    ...manPanelTvvCx(true),
  ],
  luat: [
    ...LUAT_TVV.filter((m) => m.id !== 'tvv-luat-thi-that' && m.id !== 'tvv-luat-bao-ph' && m.id !== 'tvv-luat-lo-trinh'),
    { id: 'cx-luat-thi-that', ten: 'Kết quả thi thật', buoc: ['CX nhập được, cả khi HV đã Lưu trữ.', 'Bước tiếp: việc của Head hoặc TVV, hạn {han:buoc_tiep_sau_thi} từ ngày có kết quả (đổi được ở ô <b>Hạn</b>); CX chọn thay được.'] },
    { id: 'cx-luat-lo-trinh', ten: 'Lộ trình, môn học', buoc: ['TVV, GVCN, Head, CX đổi được Lộ trình đang học và Môn học.', 'Cuối khoá: CX chỉ xem, Head chốt.'] },
  ],
  tu: [
    ...TU_TVV.filter((x) => x.ten !== 'HV của tôi'),
    { ten: 'Meeting CX/GĐCN', nghia: 'SOS 3: Giám đốc chi nhánh hoặc CX meeting với HV. Vi phạm RP 2.1 + M, RP2 + M (lộ trình RF): CX hoặc Giám đốc chi nhánh meeting với phụ huynh.' },
  ],
};

export const HD_CX: HuongDan = HOP_DON_VI_BAT ? HD_CX_DAY : { ...HD_CX_DAY, man: HD_CX_DAY.man.filter((m) => m.id !== 'bao-cao') };
