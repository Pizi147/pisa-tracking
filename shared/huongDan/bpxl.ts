/**
 * Hướng dẫn Chuyên viên Xếp lịch (BPXL) — BPXL-1, N57 (chủ SP 20/11). Xếp / dời lịch MT ở Kế hoạch Test + lịch lớp thường; chỉ xem Lịch Test tuần, Học viên & Lớp,
 * Lịch thi thật; Xoá / Khôi phục lượt MT khi chưa có điểm (N63); không điểm, thông tin HV, Case, Ý thức; Phân tích chỉ tab Test + SOS (N218) (seed/data.ts `scheduler`, `permissions.ts`). Trang đầu = Kế hoạch Test (`nav.ts`
 * `trangDauTest`). Việc: Xếp lịch họp (N58) + việc được giao. Mẫu: `cx.ts`, `admin.ts`; mục chung của màn GV lấy qua `mucGv`.
 */
import { mucGv } from './tvv.ts';
import { GIAO_VIEC, MUC_LOC_CV, VIEC_DUOC_GIAO, XEM_CHUONG } from './chung.ts';
import type { HuongDan } from './kieu.ts';

const CV = '/cong-viec';
const HV = '/hoc-vien';
const TEST = '/test/lich';
const KH = '/test/ke-hoach';
const KHONG = [{ ten: 'Nhập, sửa điểm', cua: 'việc của GV' }, { ten: 'Chuyển lớp, xoá MT đã có điểm', cua: 'việc của Head' }] as const;

export const HD_BPXL: HuongDan = {
  viec: [],
  lam: [
    {
      id: 'nhan-lop', ten: 'Nhận lớp để xếp lịch', nhom: 'lich',
      loiChinh: { man: 'ke-hoach', chu: 'Test › Kế hoạch Test', duong: KH },
      buoc: ['Mở <b>Test › Kế hoạch Test</b>: lớp <b>Chưa ai nhận</b>, bấm <b>Nhận lớp</b>.', 'Lớp của người khác: <b>Nhận lại</b>. Không giữ nữa: <b>Bỏ nhận</b>.'],
      tuKhac: ['nhận lớp', 'bỏ nhận', 'chưa ai nhận', 'take class', 'release'],
    },
    {
      id: 'xep-lich', ten: 'Xếp, dời lịch MT', nhom: 'lich',
      loiChinh: { man: 'ke-hoach', chu: 'Test › Kế hoạch Test', duong: KH },
      buoc: ['Mở <b>Test › Kế hoạch Test</b>: <b>Xếp nhiều MT…</b> (FT) · <b>Xếp lịch Test…</b> (lớp thường).',
        'Một kỹ năng: bấm ô MT, chọn tuần ở <b>Dời</b>, rồi <b>Lưu</b>.', 'Thứ Sáu tới Chủ nhật hệ thống hỏi trước khi đổi: bấm <b>Vẫn đổi lịch</b>.'],
      tuKhac: ['dời lịch', 'xếp lịch', 'lịch mt', 'mock test', 'schedule', 'reschedule'],
    },
    {
      id: 'xoa-mt', ten: 'Xoá, khôi phục lượt MT chưa có điểm', nhom: 'lich',
      loiChinh: { man: 'ke-hoach', chu: 'Test › Kế hoạch Test › hộp MT', duong: KH },
      buoc: ['Mở hộp MT của lớp, bấm <b>Xoá</b> ở lượt hoặc từng môn chưa có điểm.', 'Nhầm: <b>Khôi phục</b>. Đã có điểm thì không xoá được.'],
      tuKhac: ['xoá mt', 'khôi phục', 'huỷ lượt', 'delete', 'restore'],
    },
    {
      id: 'xep-lich-hop', ten: 'Xếp lịch meeting với HV, PH', nhom: 'lich', tab: 'case-hoc-thuat',
      loiChinh: { man: 'cong-viec', chu: 'Công việc › Học thuật › Phối hợp SOS', duong: CV },
      khiCo: 'HV lên SOS sau lượt Mock: việc đến khi GVCN mở tuyến, cùng lúc với việc của người khác.',
      buoc: ['Mở <b>Công việc › Học thuật</b>, bấm dòng <b>Xếp lịch meeting</b>.', 'Ghi ngày giờ meeting ở <b>Kết quả / ghi chú</b>, bấm dấu tròn <b>Chưa hoàn thành</b>.', 'Meeting SOS: GĐCN/CX meeting với HV; meeting vi phạm: CX/GĐCN meeting với PH, ở <b>Ý thức & PH › Vi phạm</b>.'],
      xong: 'Phần Xếp lịch meeting Hoàn thành; GĐCN/CX ghi kết quả meeting và Trao đổi với PH (TVV) không chờ.',
      sai: 'Bấm <b>Hoàn tác</b>, hoặc bấm lại dấu tròn.',
      tuKhac: ['họp', 'meeting', 'xếp lịch họp', 'cx', 'gđcn'],
    },
    {
      /* LPB-0 (N73): việc "Nhận thông tin" — em chuyển lớp (theo lớp đích) / đổi GV có bàn giao. */
      id: 'nhan-tin', ten: 'Nhận thông tin chuyển lớp, đổi GV', nhom: 'lich', viecWeb: ['nhan_tin'],
      loiChinh: { man: 'cong-viec', chu: 'Công việc › Hồ sơ & lộ trình › Chuyển lớp', duong: CV },
      khiCo: 'Head ra quyết định chuyển lớp "Từ tuần …" (lớp bạn nhận xếp lịch) hoặc đổi GV có tích "Giao việc".',
      buoc: ['Mở dòng <b>Nhận thông tin</b>, xem bảng HV (lớp cũ → lớp mới, tuần bắt đầu, lịch Mock) hoặc cặp GV.', 'Xem xong: bấm dấu tròn <b>Chưa hoàn thành</b>.'],
      xong: 'Dấu tròn ghi <b>Hoàn thành</b>; HV chuyển sau sẽ vào việc mới.',
      sai: 'Bấm <b>Hoàn tác</b>, hoặc bấm lại dấu tròn.',
      khongDuoc: ['Không phải lớp của bạn: bấm ô Phụ trách để chuyển cho người khác.'],
      tuKhac: ['chuyển lớp', 'đổi gv', 'nhận thông tin', 'xác nhận', 'bàn giao'],
    },
    XEM_CHUONG,
    GIAO_VIEC,
    VIEC_DUOC_GIAO,
    {
      id: 'sua-lich-lop', ten: 'Sửa lịch lớp thường', nhom: 'hv',
      loiChinh: { man: 'ho-so-lop', chu: 'Hồ sơ lớp › ⋯ › Thông tin lớp' },
      buoc: ['Mở hồ sơ lớp thường, bấm <b>⋯ › Thông tin lớp</b>.', 'Đổi tuần khai giảng, tuần Progress, tuần Final; lớp Fast Track nhờ Head.'],
      tuKhac: ['lịch lớp', 'tuần final', 'tuần progress', 'khai giảng', 'class schedule'],
    },
    {
      id: 'xem-lich-test', ten: 'Xem Test tuần này', nhom: 'lich',
      loiChinh: { man: 'lich-test', chu: 'Test › Lịch Test tuần', duong: TEST },
      buoc: ['Chọn tuần ở <b>‹ W3 SEP ›</b> hoặc <b>Tuần này</b>.', 'Bấm dòng lớp xem lưới điểm (chỉ xem).'],
      tuKhac: ['lịch test', 'tuần này', 'schedule'],
    },
    {
      id: 'xem-hv', ten: 'Xem học viên, lớp, lịch thi', nhom: 'hv',
      loiChinh: { man: 'hoc-vien', chu: 'Danh sách học sinh', duong: HV },
      buoc: ['Mở <b>Danh sách học sinh</b>: ô <b>Xem</b> theo chi nhánh của bạn; tab <b>Lịch thi</b> xem lịch thi thật.', 'Bấm tên HV hoặc lớp mở hồ sơ (chỉ xem).'],
      tuKhac: ['học viên', 'lớp', 'lịch thi', 'thi thật', 'student'],
    },
  ],
  tuan: [
    { nhip: 'Hằng ngày', viec: ['xep-lich', 'xem-lich-test', 'xem-chuong'] },
    { nhip: 'Khi có', viec: ['nhan-lop', 'nhan-tin', 'giao-viec', 'viec-duoc-giao', 'xep-lich-hop', 'xoa-mt', 'sua-lich-lop', 'xem-hv'] },
  ],
  vaiKhac: [
    { ten: 'Nhập, sửa điểm', cua: 'việc của GV', tuKhac: ['điểm', 'score'] },
    { ten: 'Chuyển lớp, xoá MT đã có điểm, sửa thông tin HV', cua: 'việc của Head', tuKhac: ['huỷ', 'chuyển lớp', 'sửa thông tin'] },
    { ten: 'Case, Ý thức', cua: 'việc của GV', tuKhac: ['case', 'ý thức', 'vi phạm'] },
  ],
  man: [
    {
      id: 'tong-quan', ten: 'Trang đầu', duong: ['/'],
      dangO: { cau: 'Trang đầu mở thẳng Kế hoạch Test.', sau: { chu: 'Kế hoạch Test', duong: KH } },
      muc: [{ id: 'xl-tq', ten: 'Trang đầu', buoc: ['Đăng nhập: trang đầu mở thẳng <b>Kế hoạch Test</b>.'] }],
    },
    {
      id: 'ke-hoach', ten: 'Kế hoạch Test', duong: [KH],
      dangO: { cau: 'Trang đầu của bạn: xếp, dời lịch MT, Progress, Final các lớp.', sau: { chu: 'Lịch Test tuần', duong: TEST } },
      khongLam: [...KHONG],
      muc: [],
    },
    {
      id: 'lich-test', ten: 'Lịch Test tuần', duong: ['/test', TEST],
      dangO: { cau: 'Test của một tuần trong phạm vi của bạn (chỉ xem).', truoc: { chu: 'Kế hoạch Test', duong: KH } },
      khongLam: [KHONG[0]],
      muc: [],
    },
    {
      id: 'diem-lop', ten: 'Điểm theo lớp (link cũ)', duong: ['/test/diem-lop'],
      dangO: { cau: 'Link cũ: mở Lịch Test tuần của một lớp (chỉ xem).', truoc: { chu: 'Lịch Test tuần', duong: TEST } },
      muc: [{ id: 'xl-dl', ten: 'Xem điểm một lớp', buoc: ['Chọn lượt và môn để xem; điểm do GV nhập.'] }],
    },
    {
      id: 'nhap-diem', ten: 'Hồ sơ lượt Test', duong: ['/nhap-diem', '/bang-diem-thuong', '/mock-test', '/luot-test'],
      dangO: { cau: 'Điểm một lượt Test (chỉ xem).', truoc: { chu: 'Lịch Test tuần', duong: TEST } },
      muc: [{ id: 'xl-nd', ten: 'Xem lượt Test', buoc: ['Xem điểm, lịch từng kỹ năng; dời lịch ở Kế hoạch Test.'] }],
    },
    {
      id: 'hoc-vien', ten: 'Danh sách học sinh', duong: [HV],
      dangO: { cau: 'Học viên, lớp và lịch thi trong phạm vi của bạn (chỉ xem).', sau: { chu: 'Kế hoạch Test', duong: KH } },
      khongLam: [KHONG[1]],
      muc: [],
    },
    {
      id: 'ho-so-lop', ten: 'Hồ sơ lớp', duong: ['/hoc-vien/lop'],
      dangO: { cau: 'Một lớp: học viên, lịch, điểm (chỉ xem; lớp thường sửa được lịch).', truoc: { chu: 'Danh sách học sinh', duong: HV } },
      muc: [],
    },
    {
      id: 'ho-so-hv', ten: 'Hồ sơ học viên', duong: ['/hoc-vien/'],
      dangO: { cau: 'Một HV: học thuật, lộ trình, lịch thi (chỉ xem).', truoc: { chu: 'Danh sách học sinh', duong: HV } },
      muc: [{ id: 'xl-hv', ten: 'Xem hồ sơ HV', buoc: ['Các tab chỉ xem (không có Ý thức, Case); dời lịch MT của HV ở Kế hoạch Test.'] }],
    },
    {
      id: 'luu-tru', ten: 'Lưu trữ', duong: ['/hoc-vien/luu-tru'],
      dangO: { cau: 'Lớp đã kết thúc, học viên đã lưu trữ (chỉ xem).', truoc: { chu: 'Danh sách học sinh', duong: HV } },
      muc: [{ id: 'xl-luu-tru', ten: 'Xem Lưu trữ', buoc: ['Bấm tên HV hoặc lớp mở hồ sơ.'] }, { id: 'xl-lt-viec', ten: 'Việc đã xong hơn 30 ngày', buoc: ['Tab <b>Công việc</b>: theo nhóm việc · đợt MT · HV · lớp · tháng.', '<b>Tìm trong Lưu trữ…</b> · <b>Ngày hoàn thành</b> · bấm dòng mở việc.'] }],
    },
    {
      id: 'cong-viec', ten: 'Công việc', duong: [CV],
      dangO: { cau: 'Xếp lịch meeting và việc được giao cho bạn.', truoc: { chu: 'Kế hoạch Test', duong: KH } },
      muc: [{ id: 'xl-cv', ten: 'Danh sách việc', buoc: ['Khi HV lên SOS: mở dòng <b>Xếp lịch meeting</b>, hẹn xong thì bấm dấu tròn <b>Chưa hoàn thành</b>.', 'Lịch MT xếp ở Kế hoạch Test, không qua danh sách này.',
        'Cột trái, mục <b>Đang theo dõi</b>: việc Xếp lịch MT của chi nhánh đã giao cho người khác; chỉ xem.'] }, MUC_LOC_CV,
        { id: 'xl-cv-lead', ten: 'Lead BPXL', buoc: ['Ô <b>Của tôi · Của CVXL · Tất cả</b>: xem việc của CVXL trong đội; một người: bấm tên ở cột <b>CVXL của nhóm</b>.'] }],
    },
    {
      id: 'phan-tich', ten: 'Phân tích', duong: ['/phan-tich'],
      dangO: { cau: 'Bảng Test + SOS theo chi nhánh (chỉ xem, không có điểm).', truoc: { chu: 'Kế hoạch Test', duong: KH } },
      muc: [{ id: 'xl-pt', ten: 'Số Test + SOS', buoc: ['Ô <b>Chi nhánh</b> mặc định chi nhánh của bạn; chọn chi nhánh khác hoặc tất cả.', 'Bấm một số để xem danh sách.'] }],
    },
    {
      id: 'ho-so-ca-nhan', ten: 'Hồ sơ cá nhân', duong: ['/ho-so-ca-nhan'],
      dangO: { cau: 'Thông tin và mật khẩu của bạn.', truoc: { chu: 'Kế hoạch Test', duong: KH } },
      muc: [mucGv('ho-so-ca-nhan', 'hs-sua')],
    },
    {
      id: 'huong-dan', ten: 'Hướng dẫn', duong: ['/huong-dan'],
      dangO: { cau: 'Mọi việc của bạn trên một trang, in được.' },
      muc: [mucGv('huong-dan', 'hd-dung')],
    },
  ],
  luat: [
    { id: 'xl-luat-quyen', ten: 'BPXL làm / không làm', buoc: ['Làm: xếp / dời lịch MT, + MT, S Ex; sửa tuần khai giảng, Progress, Final lớp thường.', 'Chỉ xem: Lịch Test tuần, Danh sách học sinh, Lịch thi thật.', 'Xoá / Khôi phục lượt MT và kỹ năng: được khi chưa có điểm; đã có điểm thì không.', 'Không: điểm, thông tin HV, Case, Ý thức.', 'Phân tích: chỉ bảng Test + SOS, không có điểm.'] },
  ],
  tu: [],
};
