/**
 * Đợt 39a-3 (N493, `docs/superpowers/specs/2026-12-26-gop-y-v75/ten-viec.md`): một hàm dựng tên việc (`tenViecDu`) cho mọi màn.
 * Mỗi ca chạm DB trong giao dịch cuộn lại. Tên trong ca là tên giả.
 */
import type { YThucTestKit } from './yThuc.tests.ts';
import { chuCua, napDanhSach } from './prDot25d.tests.ts';

export async function runPrDot39a3Tests(t: YThucTestKit) {
  const { check, assert, conn, TODAY, P, addDays } = t as any;
  const { xoaNho }: any = await import('../platform/nguCanhRequest.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  const { myWork }: any = await import('../worklist/mywork.ts');
  const moViec: any = await import('../worklist/moViec.ts');
  const d: any = await import('../../../shared/domain/index.ts');
  console.log('\nĐỢT 39a-3 — tên việc');

  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const one = (sql: string, ...a: unknown[]) => all(sql, ...a)[0];
  const thu = (fn: () => void) => () => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const vai = (key: string, cn: string | null = null) => { const r = one(`SELECT ur.user_id id FROM user_roles ur JOIN roles r ON r.id = ur.role_id LEFT JOIN branches b ON b.id = ur.branch_id JOIN users u ON u.id = ur.user_id AND u.status = 'active'
      WHERE r.key = ? AND (? IS NULL OR b.code = ?) ORDER BY ur.id LIMIT 1`, key, cn, cn); assert(r, `dữ liệu mẫu thiếu vai ${key}`); return loadPrincipal(r.id) as any; };
  const dong = (p: any, nguoi = 'toi') => { xoaNho(); return myWork(p, { nguoi }).dong as any[]; };
  const la = (x: any): any[] => (x.con?.length ? [x, ...x.con.flatMap(la)] : [x]);
  const chu = (x: any) => [x.viec, x.dau ?? '-', x.nhat ?? '-'].join(' | ');
  const ten = (it: any, dauMuc?: string) => chu(d.tenViecDu({ studentName: 'Lê An', classCode: 'MB FT 101', ...it }, { dauMuc }));
  const la3 = (mong: string, co: string, nhan: string) => assert(co === mong, `${nhan}: "${co}" ≠ "${mong}"`);

  const cl = (nguon: string, huong: string | null = null, mau: string | null = null) => d.nhomChuyenLopCua({ lopId: 9, ma: 'MB FT 104', tuan: '2026-09-21', huong, nguon, mau }, TODAY);
  const ph = (loaiBaoPh: string, contextLabel: string | null, o: any = {}) => ({ key: 'bao-ph:1', group: 'bao_ph_yt', tieuDe: `Trao đổi với PH · ${contextLabel} · Lê An`, contextLabel, loaiBaoPh, actionLabel: 'Ghi báo PH', ...o });
  const tuyenLe = (su: string, dau: string) => ({ key: 'mgmt:1', group: 'mgmt', tieuDe: `${dau} · Lê An`, contextLabel: `Việc con của: ${su} · Lê An`, hocVienLienQuan: 'Lê An', hangMuc: 'chuyen-lop' });

  check('D39a3-1 · bảng tên: mỗi dòng của ten-viec.md mục 2 ra đúng ba phần', () => {
    const BANG: [string, any, string][] = [
      ['PH chuyển lớp', ph('chuyen_lop', 'Chuyển lớp', { nhomChuyenLop: cl('MB FT 103') }), 'Trao đổi với PH | Chuyển lớp | từ MB FT 103'],
      ['PH học lại', ph('chuyen_lop', 'Chuyển lớp', { nhomChuyenLop: cl('MB FT 103', 'hoc_lai') }), 'Trao đổi với PH | Chuyển lớp | học lại từ MB FT 103'],
      ['PH huỷ chuyển lớp', ph('chuyen_lop', 'Báo lại · Huỷ chuyển lớp', { nhomChuyenLop: cl('MB FT 103', null, 'huy') }), 'Trao đổi với PH | Huỷ chuyển lớp | báo lại · từ MB FT 103'],
      ['PH vi phạm', ph('vi_pham', 'Vi phạm · WL 3'), 'Trao đổi với PH | Vi phạm | WL3'],
      ['PH vi phạm bổ sung', ph('vi_pham', 'Vi phạm · RP 1.1 bổ sung'), 'Trao đổi với PH | Vi phạm | RP 1.1 bổ sung'],
      ['PH SOS', ph('sos', 'Phối hợp SOS · MT2'), 'Trao đổi với PH | SOS | MT2'],
      ['PH Final', ph('test', 'Kết quả Final'), 'Trao đổi với PH | Kết quả Final | -'],
      ['PH Final kèm chuyển lớp', ph('test', 'Kết quả Final · Chuyển lớp'), 'Trao đổi với PH | Kết quả Final | kèm chuyển lớp'],
      ['PH sau họp', { ...ph('meeting', null), group: 'phoi_hop_tvv', tieuDe: 'Trao đổi với PH · Meeting CX/GĐCN · Lê An' }, 'Trao đổi với PH | Kết quả họp | -'],
      ['PH tình hình', ph('tinh_hinh', 'Tình hình học tập'), 'Trao đổi với PH | Tình hình học | -'],
      ['PH nhắc nhở', ph('nhac_nho', 'Nhắc nhở'), 'Trao đổi với PH | Nhắc nhở | -'],
      ['PH nhiều nội dung', ph('vi_pham', '2 nội dung', { phu: 'Trao đổi với PH · 2 nội dung · Vi phạm', noiDung: { so: 2, nguon: ['Vi phạm'], moi: true, ids: [1, 2] } }), 'Trao đổi với PH | Vi phạm | 2 nội dung · mới'],
      ['PH kết thúc học', tuyenLe('Kết thúc học', 'Trao đổi với PH'), 'Trao đổi với PH | Kết thúc học | -'],
      ['PH kết luận FT', { key: 'mgmt:1', group: 'mgmt', tieuDe: 'Trao đổi với PH · kết luận FT · Lê An', contextLabel: 'Công việc quản lý', hangMuc: 'bao-ph' }, 'Trao đổi với PH | Kết luận FT | -'],
      ['Gán TVV', ph('chuyen_lop', 'Chuyển lớp', { actionLabel: 'Gán TVV', nhomChuyenLop: cl('MB FOU 25', 'len_lop') }), 'Gán TVV | Chuyển lớp | từ MB FOU 25'],
      ['Gán TVV Final', ph('test', 'Kết quả Final', { actionLabel: 'Gán TVV' }), 'Gán TVV | Kết quả Final | -'],
      ['Nhận TT chuyển lớp', { key: 'nhan_tin:1', group: 'nhan_tin', tieuDe: 'x', phu: 'Chuyển lớp', lopCu: ['MB FT 103'] }, 'Nhận thông tin | Chuyển lớp | từ MB FT 103'],
      ['Nhận TT hai lớp cũ', { key: 'nhan_tin:1', group: 'nhan_tin', tieuDe: 'x', phu: 'Chuyển lớp', lopCu: ['MB FT 103', 'MB FT 102'] }, 'Nhận thông tin | Chuyển lớp | từ 2 lớp'],
      ['Nhận TT đổi GV', { key: 'nhan_tin:1', group: 'nhan_tin', tieuDe: 'x', phu: 'Đổi GV', contextLabel: 'Đổi GV · Writing, Speaking' }, 'Nhận thông tin | Đổi GV | -'],
      ...(['HV mới', 'Lộ trình mới', 'Quay lại học', 'Tạm dừng', 'Lớp mới'] as const).map((x): [string, any, string] => [`Nhận TT ${x}`, tuyenLe(x, x === 'Lớp mới' ? 'BPXL nhận thông tin' : 'GVCN nhận thông tin'), `Nhận thông tin | ${x} | -`]),
      ['Xếp lịch họp vi phạm', { key: 'meeting_xep_lich:1', group: 'meeting_xep_lich', tieuDe: 'x', xuLyId: 3, phu: null, contextLabel: null }, 'Xếp lịch họp với PH | Vi phạm | -'],
      ['Xếp lịch họp SOS', { key: 'meeting_xep_lich:1', group: 'meeting_xep_lich', tieuDe: 'x', phu: 'MT2' }, 'Xếp lịch họp với HV | SOS | MT2'],
      ['Kết quả họp vi phạm', { key: 'meeting_ket_qua:1', group: 'meeting_ket_qua', tieuDe: 'x', xuLyId: 3, contextLabel: 'WL 3', bac: 'WL 3' }, 'Kết quả họp với PH | Vi phạm | -'],
      ['Kết quả họp SOS', { key: 'meeting_ket_qua:1', group: 'meeting_ket_qua', tieuDe: 'x', phu: 'MT2' }, 'Kết quả họp với HV | SOS | MT2'],
      ['Bàn giao chuyển lớp', { key: 'ban_giao:1', group: 'ban_giao', tieuDe: 'Bàn giao 2 HV · MB FOU 23', contextLabel: '→ MB BE 09' }, 'Bàn giao | Chuyển lớp | → MB BE 09'],
      ['Bàn giao ba lớp mới', { key: 'ban_giao:1', group: 'ban_giao', tieuDe: 'Bàn giao 3 HV · MB FOU 23', contextLabel: '→ MB BE 09 · MB BE 10 · MB FT 12' }, 'Bàn giao | Chuyển lớp | → 3 lớp'],
      ['Bàn giao nhiều lớp', { key: 'ban_giao:1', group: 'ban_giao', tieuDe: 'Bàn giao 2 HV · MB FOU 23', contextLabel: '2 HV' }, 'Bàn giao | Chuyển lớp | -'],
      ['Bàn giao đổi GV', { key: 'ban_giao_gv:1', group: 'ban_giao', tieuDe: 'Bàn giao MB FT 101 · W, S', contextLabel: 'cho Trần Bình · 1/9 HV' }, 'Bàn giao | Đổi GV | → Trần Bình'],
      ['Chấm MT', { key: 'score:1', group: 'score', tieuDe: 'Nhập điểm Listening', kind: 'mock', luot: 'mt:1', contextLabel: 'W1 JUL' }, 'Chấm Test | MT1 | W1 JUL'],
      ['Chấm Progress', { key: 'score:1', group: 'score', tieuDe: 'Nhập điểm Reading', kind: 'progress', luot: 'thuong:progress', contextLabel: 'Progress Test W3 AUG' }, 'Chấm Test | Progress | W3 AUG'],
      ['Mô tả Case MT', { key: 'ghi_nhan_xet:1', group: 'ghi_nhan_xet', tieuDe: 'x', contextLabel: 'MT2', tuanThi: '2026-08-17' }, 'Mô tả Case | MT2 | W3 AUG'],
      ['Mô tả Case Progress', { key: 'ghi_nhan_xet:1', group: 'ghi_nhan_xet', tieuDe: 'x', contextLabel: 'Progress Test', tuanThi: '2026-09-07' }, 'Mô tả Case | Progress | W2 SEP'],
      ['Mô tả Case tự tạo', { key: 'ghi_nhan_xet:1', group: 'ghi_nhan_xet', tieuDe: 'x', contextLabel: 'Case', ten: 'Case tự tạo' }, 'Mô tả Case | Case tự tạo | -'],
      ['Thêm PA', { key: 'support:1', group: 'no_plan', tieuDe: 'Thêm PA học thuật · Reading', contextLabel: 'Progress Test', tuanThi: '2026-08-17' }, 'Thêm PA | Progress | W3 AUG'],
      ['Chọn PA', { key: 'xnpa:1', group: 'xac_nhan_pa', tieuDe: 'Chọn PA · Reading · Lê An', contextLabel: 'MT3' }, 'Chọn PA | MT3 | -'],
      ['Kết quả PA', { key: 'action:1', group: 'ghi_ket_qua_pa', tieuDe: 'x', contextLabel: 'MT2', tuanThi: '2026-08-31' }, 'Kết quả PA | MT2 | W1 SEP'],
      ['Kết quả PA bổ trợ', { key: 'minitest:1', group: 'mini_test', tieuDe: 'x', contextLabel: 'Bổ trợ miễn phí', loaiPa: 'bo_tro_mien_phi' }, 'Kết quả PA | Bổ trợ miễn phí | -'],
      ['Phối hợp SOS', { key: 'sos_cha:1', group: 'phoi_hop_sos', tieuDe: 'SOS · Lê An', attemptNo: 2, conTong: 2, conXong: 0, contextLabel: 'MT2 · W1 SEP' }, 'Phối hợp SOS | MT2 | 0/2'],
      ['Chọn bước SOS', { key: 'sos_cha:1', group: 'phoi_hop_sos', tieuDe: 'Chọn bước SOS · Lê An', attemptNo: 2, conTong: 2, chonBuoc: true }, 'Chọn bước SOS | MT2 | -'],
      ['Việc con SOS', { key: 'phoi_hop_viec:1', group: 'phoi_hop_sos', tieuDe: 'Trao đổi ngắn với HV · Lê An', attemptNo: 2 }, 'Trao đổi ngắn với HV | SOS | MT2'],
      ['Xử lý', { key: 'yt_xu_ly:1', group: 'yt_xu_ly', tieuDe: 'x', phu: 'GV ghi 3 vi phạm', actionLabel: 'Xác nhận xử lý' }, 'Xử lý | 3 vi phạm | -'],
      ['Ghi nhận', { key: 'yt_xu_ly:1', group: 'yt_xu_ly', tieuDe: 'x', phu: 'GV ghi 1 vi phạm', actionLabel: 'Ghi nhận / Xử lý' }, 'Ghi nhận / Xử lý | 1 vi phạm | -'],
      ['Xác nhận cấp bậc', { key: 'khai_bac:1', group: 'khai_bac', tieuDe: 'x' }, 'Xác nhận cấp bậc | HV cũ | -'],
      ['Xếp lịch', { key: 'thieu-mt:1', group: 'missing_data', tieuDe: 'Xếp lịch MT1 · Lê An' }, 'Xếp lịch | MT1 | -'],
      ['Trùng tuần', { key: 'mt-trung:1:x', group: 'missing_data', tieuDe: 'Xếp lại MT trùng tuần · Lê An', phu: 'MT1 · MT2 · W3 SEP' }, 'Xếp lại | MT trùng tuần | MT1, 2'],
      ['Vắng', { key: 'xep-lai-vang:1:r', group: 'missing_data', tieuDe: 'Xếp lại lịch Reading · Lê An', contextLabel: 'MT2' }, 'Xếp lại | MT vắng | MT2'],
      ['Dự kiến thi', { key: 'moc:1', group: 'missing_data', tieuDe: 'Nhập dự kiến thi · Lê An' }, 'Nhập dự kiến thi | - | -'],
      ['MT sau ngày thi', { key: 'mt-thi:1', group: 'missing_data', tieuDe: 'MT2, 3 sau ngày thi · Lê An', statusLabel: 'Thi 02/10/26' }, 'MT sau ngày thi | MT2, 3 | Thi 02/10/26'],
      ['Nhập KQ', { key: 'thi_that:1', group: 'thi_that', tieuDe: 'x', contextLabel: 'Đã thi 05/09/26' }, 'Nhập KQ | Thi thật | 05/09/26'],
      ['Chọn bước tiếp', { key: 'buoc_tiep:1', group: 'buoc_tiep', tieuDe: 'x', contextLabel: 'OVR 7.0 · Đạt Target' }, 'Chọn bước tiếp | Thi thật | Overall 7.0'],
      ['Chốt lộ trình', { key: 'chotft:1', group: 'chot_len_ft', tieuDe: 'x', contextLabel: '' }, 'Chốt lộ trình | - | -'],
      ['Chốt lộ trình có đề xuất', { key: 'chotft:1', group: 'chot_len_ft', tieuDe: 'x', contextLabel: '1 HV chờ duyệt đề xuất' }, 'Chốt lộ trình | - | 1 chờ duyệt'],
      ['Xét kỳ vọng', { key: 'kyvong:1', group: 'ky_vong_dau_ra', tieuDe: 'x', contextLabel: 'lên MB FT 105 · Chờ MT0 2 HV' }, 'Xét kỳ vọng | Sau lên FT | MB FT 105'],
      ['Phân công GV', { key: 'owner:1', group: 'no_owner', tieuDe: 'Phân công GV Reading', contextLabel: 'MT2' }, 'Phân công | GV Reading | Case MT2'],
      ['Phân công GVCN', { key: 'owner:1', group: 'no_owner', tieuDe: 'Phân công GVCN', contextLabel: 'Case' }, 'Phân công | GVCN | -'],
      ['Báo cáo PH', { key: 'bc-ph:1', group: 'bao_cao_ph', tieuDe: 'Viết Báo cáo PH', contextLabel: 'Báo cáo Progress · W2 SEP' }, 'Báo cáo PH | Progress | W2 SEP'],
      ['Báo cáo PH tháng', { key: 'bc-ph:1', group: 'bao_cao_ph', tieuDe: 'Viết Báo cáo PH', contextLabel: 'Báo cáo tháng · Tháng 12' }, 'Báo cáo PH | Tháng 12 | -'],
      ['Đợt báo cáo', { key: 'bc-dot:1', group: 'bc_ph_dot', tieuDe: 'Báo cáo Progress · W2 SEP' }, 'Báo cáo Progress | - | W2 SEP'],
      ['Đợt báo cáo tháng, tên đã lưu', { key: 'bc-dot:1', group: 'bc_ph_dot', tieuDe: 'Theo dõi Báo cáo tháng · Tháng 12' }, 'Báo cáo tháng 12 | - | -'],
      /* mục 3: giữ tên */
      ['Nhận Case', { key: 'nhan_case:1', group: 'nhan_case', tieuDe: 'Nhận Case · Writing · Lê An · từ Trần Bình' }, 'Nhận Case | - | từ Trần Bình'],
      ['Tình hình học', { key: 'yt_hoi_tinh_hinh:1', group: 'yt_hoi_tinh_hinh', tieuDe: 'x' }, 'Tình hình học tập | - | -'],
      ['Tình hình học, ai hỏi', { key: 'yt_hoi_tinh_hinh:1', group: 'yt_hoi_tinh_hinh', tieuDe: 'x', nguoiHoi: 'Lê Thu' }, 'Tình hình học tập | - | Lê Thu hỏi'],
      ['Sửa vi phạm', { key: 'yt_tra_lai:1', group: 'yt_tra_lai', tieuDe: 'x', phu: 'RP 1.1' }, 'Sửa vi phạm | - | RP 1.1'],
      ['Bổ sung hồ sơ', { key: 'bo-sung-ho-so:1:1', group: 'bo_sung_ho_so', tieuDe: 'x', reason: 'Email 1 · Target 1' }, 'Bổ sung hồ sơ | - | Email · Target'],
      ['việc giao tay', { key: 'mgmt:1', group: 'mgmt', tieuDe: 'In đề Final · Lê An', contextLabel: 'Công việc quản lý', hocVienLienQuan: 'Lê An', nhomViec: { id: 1, ten: 'Giáo trình', thuTu: 1 } }, 'In đề Final | - | Giáo trình'],
    ];
    const sai = BANG.map(([n, it, mong]) => [n, ten(it), mong]).filter(([, co, mong]) => co !== mong);
    assert(!sai.length, sai.map(([n, co, mong]) => `${n}: "${co}" ≠ "${mong}"`).join('\n'));
    la3('Gọi hỏi thăm | - | -', ten({ ...BANG[3][1], tenRieng: 'Gọi hỏi thăm' }), 'tên người đặt lại (N167)');
  });

  check('D39a3-2 · theo mục: phần đầu mục đã nói thì bỏ, phần kia giữ; ô không bao giờ trống', () => {
    la3(' | Vi phạm | WL3', ten(ph('vi_pham', 'Vi phạm · WL 3'), 'Trao đổi với PH'), 'mục Trao đổi với PH');
    la3('Trao đổi với PH | - | từ MB FT 103', ten(ph('chuyen_lop', 'Chuyển lớp', { nhomChuyenLop: cl('MB FT 103') }), 'Chuyển lớp'), 'mục Chuyển lớp');
    la3(' | GV Reading | Case MT2', ten({ key: 'owner:1', group: 'no_owner', tieuDe: 'Phân công GV Reading', contextLabel: 'MT2' }, 'Phân công'), 'mục Phân công');
    la3(' | Email | -', ten({ key: 'b:1', group: 'bo_sung_ho_so', tieuDe: 'x', reason: 'Email 1' }, 'Bổ sung hồ sơ'), 'mục Bổ sung hồ sơ');
    la3('Chốt lộ trình | - | -', ten({ key: 'c:1', group: 'chot_len_ft', tieuDe: 'x' }, 'Chốt lộ trình'), 'không còn chữ nào thì giữ tên');
  });

  check('D39a3-3 · dòng "n HV": chỉ phần mọi HV giống nhau; số đếm của từng HV không lên dòng nhóm', () => {
    const nhom = (...ds: any[]) => chu(d.tenViecNhom(ds.map((x) => d.tenViecDu(x))));
    const pc = (n: string) => ph('chuyen_lop', 'Chuyển lớp', { nhomChuyenLop: cl(n) });
    la3('Trao đổi với PH | Chuyển lớp | -', nhom(pc('MB FT 103'), pc('MB FT 102')), 'khác lớp cũ');
    la3('Trao đổi với PH | Chuyển lớp | từ MB FT 103', nhom(pc('MB FT 103'), pc('MB FT 103')), 'cùng lớp cũ');
    const xl = (n: number) => ({ key: 'yt_xu_ly:1', group: 'yt_xu_ly', tieuDe: 'x', phu: `GV ghi ${n} vi phạm` });
    la3('Xử lý | Vi phạm | -', nhom(xl(3), xl(3)), 'cùng số vi phạm');
    la3('Xử lý | Vi phạm | -', nhom(xl(3), xl(2)), 'khác số vi phạm');
    const xm = (n: number) => ({ key: 'thieu-mt:1', group: 'missing_data', tieuDe: `Xếp lịch MT${n} · A` });
    la3('Xếp lịch | MT3 | -', nhom(xm(3), xm(3)), 'cùng lượt');
    la3('Xếp lịch | MT | -', nhom(xm(1), xm(3)), 'khác lượt');
    /* Xếp lịch và Nhập dự kiến thi cùng lớp, cùng khoảng hạn: hai nhóm. */
    const v = (key: string, tieuDe: string) => ({ key, group: 'missing_data', tieuDe, urgency: 'normal', due: null, studentId: Number(key.at(-1)), studentName: `HV ${key}`, classId: 1, classCode: 'MB FT 101', ownerId: 2, contextLabel: null, count: null, href: '', actionLabel: '' });
    const ra = d.gopDeHien([v('moc:1', 'Xếp lịch MT1 · A'), v('moc:2', 'Xếp lịch MT2 · B'), v('moc:3', 'Nhập dự kiến thi · C'), v('moc:4', 'Nhập dự kiến thi · D')], () => 'x', TODAY);
    assert(ra.length === 2 && ra.every((x: any) => x.con?.length === 2), JSON.stringify(ra.map((x: any) => x.con?.length)));
    la3('Xếp lịch | MT | -', chu(d.tenViecDu(ra[0])), 'dòng gộp của gopDeHien');
  });

  check('D39a3-4 · cùng một việc, mọi vai đọc cùng ba phần; không dòng nào trống tên hay còn "vào W…"', () => {
    const nguoi = { bpxl: vai('scheduler'), cx: vai('cx'), head: P.mbManager, tvv: vai('consultant', 'MB'), gv: P.coreTeacher };
    const theo = new Map<string, Map<string, string>>();
    for (const [v, p] of Object.entries(nguoi)) for (const x of [...dong(p), ...dong(p, 'tat-ca')].flatMap(la)) {
      const a = d.tenViecDu(x), b = d.tenViecDu(x, { dauMuc: d.tenMucCua(x) });
      assert(a.viec && (b.viec || b.dau), `${v} ${x.key}: ô Việc trống ${JSON.stringify([a, b])}`);
      assert(!/(vào|từ) W\d|undefined|null/.test(chu(a)), `${v} ${x.key}: ${chu(a)}`);
      if (!x.con) (theo.get(x.key) ?? theo.set(x.key, new Map()).get(x.key)!).set(chu(a), v);
    }
    const lech = [...theo].filter(([, m]) => m.size > 1);
    assert(!lech.length, JSON.stringify(lech.slice(0, 5).map(([k, m]) => [k, ...m])));
    const nt = [...theo].filter(([k]) => k.startsWith('nhan_tin:'));
    assert(nt.length > 0 && nt.every(([, m]) => [...m.keys()][0].startsWith('Nhận thông tin | Chuyển lớp | từ ')), JSON.stringify(nt.map(([k, m]) => [k, ...m])));
  });

  check('D39a3-5 · hai HV cùng lớp mới, khác tuần vào → một dòng; khoá cũ có |t{ngày} vẫn mở', thu(() => {
    const g = dong(P.mbManager, 'tat-ca').find((x) => x.key.includes('|lchuyen_lop') && x.con?.length > 1);
    assert(g && !/\|t/.test(g.key), `khoá dòng gộp: ${g?.key}`);
    const v = one('SELECT lenh_chuyen_id l FROM viec_bao_ph WHERE id = ?', g.con[0].viecId);
    conn.prepare('UPDATE lenh_chuyen_lop SET tuan_bat_dau = ? WHERE id = ?').run(addDays(g.con[0].nhomChuyenLop.tuan, 7), v.l);
    const ds = dong(P.mbManager, 'tat-ca'), s = ds.find((x) => x.key === g.key);
    assert(s?.con?.length === g.con.length && new Set(s.con.map((x: any) => x.nhomChuyenLop.tuan)).size === 2, `sau khi đổi tuần: ${s?.con?.length}`);
    assert(moViec.timDongTheoKhoa(ds, `${g.key}|t2026-12-21`)?.key === g.key, 'khoá cũ không mở');
    assert(moViec.timDongTheoKhoa(ds, `${g.key}|t`)?.key === g.key, 'khoá cũ không tuần không mở');
  }));

  /* ------------------------------------------------------------------ Việc 10 · cột Việc */
  const ve = await napDanhSach();
  /** Mỗi dòng trên màn: chữ · chữ đậm ở ô Việc. `muc` null = chia theo hạn (dòng ghi đủ). */
  const veDong = (ds: any[], muc: [string, string] | null = null, xo = false) => {
    const [key, label] = muc ?? [d.chiaMoiViec(ds, TODAY)[0].key, 'Mục'];
    const items = muc && !xo ? ds : d.gopDeHien(ds, () => 'x', TODAY);
    const html = ve({ muc: [{ key, label, items }], dem: new Map([[key, { n: ds.length, quaHan: 0, ganHan: 0 }]]), soHien: 50, onOpen() {}, chon: null, xong: new Set(), moTrang: () => false, moCaDong: () => false, theoDoi: () => false, nhomXo: { mo: () => xo, dat() {} } }) as string;
    return html.split(/(?=<div data-hd="cv-dong")/).slice(1).map((x) => { const y = x.split('</li>')[0].split('<ul')[0];
      return { chu: chuCua(y), dam: [...y.matchAll(/<b class="cv-luot">([^<]*)<\/b>/g)].map((m) => m[1]).join('|') }; });
  };
  const w = (key: string, o: any): any => ({ key, urgency: 'normal', due: TODAY, studentId: 1, studentName: 'Lê An', classId: 9, classCode: 'MB FT 101', ownerId: 2, owner: 'Trần Bình', mine: true, khung: 'ft', contextLabel: null, count: null, href: '/', actionLabel: 'Mở', ...o });
  const phCl = (key: string, cu: string, o: any = {}) => w(key, { ...ph('chuyen_lop', 'Chuyển lớp', { nhomChuyenLop: cl(cu) }), key, phu: 'Chuyển lớp', ...o });
  const caseP = w('ghi_nhan_xet:1', { group: 'ghi_nhan_xet', tieuDe: 'Mô tả Case · Reading · Lê An', contextLabel: 'Progress Test', tuanThi: '2026-09-07', kyNang: ['R'], phu: 'Reading' });
  const diemP = w('score:1', { group: 'score', tieuDe: 'Nhập điểm Reading', kind: 'progress', luot: 'thuong:progress', contextLabel: 'Progress Test W2 SEP', kyNang: ['R'], kn: 'reading' });

  check('D39a3-6 · ô Việc: việc · đầu việc chính đậm · một mẩu nhạt; không "vào W…", không lặp bậc / mức SOS / kỹ năng đã có ô; theo mục chỉ bỏ phần đầu mục đã nói', () => {
    const mot = (it: any, muc: [string, string] | null = null) => veDong([it], muc)[0];
    const a = mot(phCl('bao-ph:1', 'MB FT 103'));
    assert(a.dam === 'Chuyển lớp' && /Trao đổi với PH Chuyển lớp từ MB FT 103/.test(a.chu) && !/vào W/.test(a.chu), JSON.stringify(a));
    const m1 = mot(phCl('bao-ph:1', 'MB FT 103'), ['trao-doi', 'Trao đổi với PH']), m2 = mot(phCl('bao-ph:1', 'MB FT 103'), ['chuyen-lop', 'Chuyển lớp']);
    assert(m1.dam === 'Chuyển lớp' && !/Trao đổi với PH/.test(m1.chu), `mục Trao đổi với PH: ${JSON.stringify(m1)}`);
    assert(/Trao đổi với PH từ MB FT 103/.test(m2.chu) && !/Chuyển lớp/.test(m2.chu), `mục Chuyển lớp: ${JSON.stringify(m2)}`);
    const c = mot(caseP), s = mot(diemP);
    assert(/Mô tả Case Progress W2 SEP R /.test(c.chu) && /Chấm Test Progress W2 SEP R /.test(s.chu), JSON.stringify([c, s]));
    const v = mot(w('bao-ph:2', { ...ph('vi_pham', 'Vi phạm · WL 3'), key: 'bao-ph:2', phu: 'Vi phạm · WL 3', bac: 'WL3' }));
    assert(v.dam === 'Vi phạm' && (v.chu.match(/WL/g) ?? []).length === 1, `bậc ghi một lần: ${v.chu}`);
    const s2 = mot(w('phoi_hop_viec:1', { group: 'phoi_hop_sos', tieuDe: 'Trao đổi ngắn với HV · Lê An', attemptNo: 2, sos: 2 }));
    assert(/Trao đổi ngắn với HV SOS MT2/.test(s2.chu) && s2.dam === 'SOS', s2.chu);
    const h = mot(w('meeting_ket_qua:1', { group: 'meeting_ket_qua', tieuDe: 'Kết quả họp với PH · Lê An', xuLyId: 3, contextLabel: 'Meeting CX/GĐCN' }));
    assert(!/Meeting CX/.test(h.chu) && /Kết quả họp với PH Vi phạm/.test(h.chu), h.chu);
    const tay = mot(w('mgmt:1', { group: 'mgmt', tieuDe: 'In đề Final', studentId: null, studentName: null, classId: null, classCode: null, contextLabel: 'Công việc quản lý', nhomViec: { id: 1, ten: 'Giáo trình', thuTu: 1 } }));
    assert((tay.chu.match(/In đề Final/g) ?? []).length === 1, `việc không lớp không lặp tên: ${tay.chu}`);
  });

  check('D39a3-6b · dòng "2 HV" xổ ra: dòng từng HV chỉ ghi phần khác dòng nhóm', () => {
    const xm = (id: number, n: number) => w(`thieu-mt:${id}`, { group: 'missing_data', tieuDe: `Xếp lịch MT${n} · HV ${id}`, studentId: id, studentName: `HV ${id}` });
    const [g, a, b] = veDong([xm(1, 1), xm(2, 3)], null, true);
    assert(/2 HV Xếp lịch MT /.test(`${g.chu} `) && g.dam === 'MT', JSON.stringify(g));
    assert(a.dam === 'MT1' && b.dam === 'MT3' && !/Xếp lịch/.test(a.chu + b.chu), JSON.stringify([a, b]));
  });

  check('D39a3-6c · Bàn giao: một HV thì ô HV ghi tên; đã xong ghi môn, bỏ số đếm cũ (B3-08, B3-10, G4-18)', () => {
    const bg = (o: any) => w('ban_giao_mon:9:reading', { group: 'ban_giao', studentId: null, studentName: 'Lớp MB FT 101', count: 1, ...o });
    const cho = veDong([bg({ tieuDe: 'Bàn giao môn R · Lê An → MB FT 104', contextLabel: '→ MB FT 104', tenHv: ['Lê An'], kyNang: ['R'] })])[0].chu;
    assert(/^MB FT 101 Lê An Bàn giao Chuyển lớp → MB FT 104 R /.test(cho), cho);
    const xong = (it: any) => { const h = ve({ muc: [{ key: 'xong-0', label: 'Tuần này', items: [it] }], dem: new Map([['xong-0', { n: 1, quaHan: 0, ganHan: 0 }]]), soHien: 50, onOpen() {}, chon: null, xong: new Set([it.key]), moTrang: () => false, moCaDong: () => false, theoDoi: () => false }) as string; return chuCua(h.split('<div data-hd="cv-dong"')[1].split('</li>')[0]); };
    const r = xong(bg({ key: 'ban-giao-xong:gvbm:1:reading', tieuDe: 'Bàn giao môn R', contextLabel: '→ MB FT 104', count: null, xong: TODAY }));
    assert(/Bàn giao Chuyển lớp → MB FT 104 R/.test(r), r);
    const c = xong(w('chotft:9', { group: 'chot_len_ft', tieuDe: 'Chốt lộ trình', studentId: null, contextLabel: '1 HV chờ duyệt', xong: TODAY }));
    assert(/Chốt lộ trình/.test(c) && !/chờ duyệt/.test(c), c);
  });

  /* ------------------------------------------------------------------ Việc 11 · đầu panel, chuông, thư, Đang theo dõi */
  const giao: any = await import('../worklist/giaoViec.ts');
  const tuyen: any = await import('../yThuc/tuyen.ts');
  const thuNhac: any = await import('../ops/thuNhacViec.ts');
  const traLai: any = await import('../yThuc/traLai.ts');
  const dxSvc: any = await import('../phanTich/viecDaXong.ts');
  const fs = await import('node:fs');
  const theoDoi = (p: any) => { xoaNho(); const v = tuyen.voiTuyen(p, giao.viecTheoDoi(p)); xoaNho(); /* như web: việc có trong `viec` của một dòng tuyến thì không thành dòng riêng */
    const gom = new Set(v.tuyen.flatMap((x: any) => x.viec)); return { ...v, le: (v.nhom.flatMap((g: any) => [...g.mo, ...g.vuaXong]) as any[]).filter((x) => !gom.has(`${x.loai}:${x.refId}`)) }; };
  const lead = () => { const bp = vai('scheduler', 'MB'); conn.prepare('UPDATE user_roles SET branch_id = NULL WHERE user_id = ?').run(bp.userId); xoaNho(); return loadPrincipal(bp.userId) as any; };

  check('D39a3-7 · BPXL, Lead BPXL kín bậc và số vi phạm ở danh sách, Đang theo dõi, mở việc, panel, tuyến, chuông, thư; GVCN vẫn thấy WL3 (N298 ⑤)', thu(() => {
    const h = one(`SELECT mp.id, mp.xu_ly_id x, mp.nguoi_luat u FROM meeting_phan mp WHERE mp.phan = 'xep_lich' AND mp.xu_ly_id IS NOT NULL AND mp.trang_thai = 'mo'`);
    assert(h, 'dữ liệu mẫu thiếu Xếp lịch họp vi phạm');
    conn.prepare("UPDATE discipline_measures SET kind = 'wl_3' WHERE id = ?").run(h.x); xoaNho();
    const BAC = /\b(WL|RP)\s?\d|\d+ vi phạm|vi phạm \d/i, khoa = `meeting_xep_lich:${h.id}`;
    const doc = (p: any, nhan: string) => {
      const ds = dong(p).concat(p.grants.some((g: any) => g.branchId === null) ? dong(p, 'tat-ca') : []), it = ds.flatMap(la).find((x) => x.key === khoa);
      assert(it, `${nhan} không thấy ${khoa}`);
      giao.themTheoDoiDong('meeting', h.id, [p.userId], 'tay', P.admin.userId, one('SELECT branch_id b FROM meeting_phan WHERE id = ?', h.id).b); xoaNho();
      const nguon: Record<string, unknown> = { 'my-work': ds, 'theo-doi': theoDoi(p), mo: moViec.moViecTheoKhoa(p, khoa), panel: giao.xemGiaoViec(p, 'meeting', h.id), tuyen: tuyen.dungTuyen(p, { loai: 'vi_pham', khoa: String(h.x) }),
        chuong: all('SELECT title, body FROM notifications WHERE user_id = ?', p.userId), thu: thuNhac.dongThu(ds) };
      for (const [k, v] of Object.entries(nguon)) { xoaNho(); const m = BAC.exec(JSON.stringify(v)); assert(!m, `${nhan} · ${k} lộ "${m?.[0]}"`); }
      la3('Xếp lịch họp với PH | Vi phạm | -', chu(d.tenViecDu(it)), nhan);
    };
    doc(loadPrincipal(h.u), 'BPXL'); doc(lead(), 'Lead BPXL');
    const gvcn = theoDoi(P.coreTeacher).tuyen.find((x: any) => x.loai === 'vi_pham' && x.khoa === String(h.x));
    la3('- | Vi phạm | -', chu({ ...d.tenTheoDoi({ loai: 'tuyen', tieuDe: gvcn.tieuDe, tuyen: gvcn }), viec: '-' }), 'GVCN'); la3('WL3', d.bacNgan(gvcn.bac?.ten), 'GVCN: bậc ở nhãn cạnh tên HV (Đợt 42a)');
  }));

  check('D39a3-8 · việc Nhận thông tin: danh sách, Nhắc việc, thư, hộp giao việc, tiêu đề panel, Đang theo dõi cùng "Nhận thông tin · Chuyển lớp"', thu(() => {
    const bp = loadPrincipal(one("SELECT nguoi_luat u FROM viec_nhan_tin WHERE trang_thai = 'mo' AND loai = 'chuyen_lop' AND nguoi_luat IS NOT NULL ORDER BY id").u) as any;
    const it = dong(bp).flatMap(la).find((x) => x.group === 'nhan_tin' && x.phu === 'Chuyển lớp'), MONG = 'Nhận thông tin · Chuyển lớp';
    assert(it, 'BPXL không có việc Nhận thông tin');
    la3(MONG, d.chuTenViec(d.tenViecDu(it)), 'danh sách');
    la3(MONG, d.tenNhomNhac(it), 'Nhắc việc');
    assert(thuNhac.dongThu([{ ...it, mine: true }])[0].ten.startsWith(MONG), `thư: ${thuNhac.dongThu([{ ...it, mine: true }])[0].ten}`);
    la3(MONG, d.TEN_VIEC_NHAN_TIN.chuyen_lop, 'hộp giao việc'); la3('Nhận thông tin · Đổi GV', d.TEN_VIEC_NHAN_TIN.doi_gv, 'hộp giao việc');
    assert(giao.xemGiaoViec(P.admin, 'nhan_tin', it.viecId).tieuDe.startsWith(`${MONG} · `), 'tiêu đề panel');
    giao.themTheoDoiDong('nhan_tin', it.viecId, [P.coreTeacher.userId], 'tay', P.admin.userId, one('SELECT branch_id b FROM viec_nhan_tin WHERE id = ?', it.viecId).b);
    const td = theoDoi(P.coreTeacher).le.find((x: any) => x.loai === 'nhan_tin' && x.refId === it.viecId);
    assert(td, 'GVCN không theo dõi việc Nhận thông tin');
    la3(chu(d.tenViecDu(it)), chu(d.tenTheoDoi(td)), 'Đang theo dõi');
    assert(td.tenHv?.length === it.tenHv.length, `số HV: ${JSON.stringify(td.tenHv)}`);
    /* Nhắc việc tách nhóm theo đầu việc chính. */
    const n = (group: string, o: any) => d.tenNhomNhac({ key: `${group}:1`, group, tieuDe: 'x', ...o });
    assert(n('meeting_xep_lich', { xuLyId: 3 }) === 'Xếp lịch họp với PH · Vi phạm' && n('meeting_xep_lich', {}) === 'Xếp lịch họp với HV · SOS', n('meeting_xep_lich', {}));
    assert(n('meeting_ket_qua', {}) === 'Kết quả họp với HV · SOS' && n('nhan_tin', { phu: 'Đổi GV' }) === 'Nhận thông tin · Đổi GV', n('meeting_ket_qua', {}));
    assert(d.tenNhomNhac({ key: 'ban_giao_gv:1', group: 'ban_giao', tieuDe: 'x' }) === 'Bàn giao · Đổi GV' && n('ban_giao', {}) === 'Bàn giao · Chuyển lớp', n('ban_giao', {}));
    /* Tin một lượt chuyển: chữ cũ trong thân tin vẫn đọc được, đầu tin theo tên mới. */
    const dp = (f: string) => fs.readFileSync(f, 'utf8');
    for (const f of ['PanelBaoPhTvv', 'PanelBaoPhNhieu', 'PanelNhanTin']) assert(!/ngCanh[^\n]*vào \{tuan\}/i.test(dp(`web/src/modules/congViec/${f}.tsx`)), `${f}: đầu panel còn "vào tuần"`);
    assert(/t\('Sửa vi phạm'\)/.test(dp('web/src/modules/congViec/PanelTraLai.tsx')), 'panel Sửa vi phạm');
  }));

  check('D39a3-9 · Đang theo dõi: một lần chuyển lớp một dòng; người không thấy tuyến vẫn còn dòng việc chính', thu(() => {
    const khung = all("SELECT id, tuyen_khoa k, (SELECT l.lop_nguon_id || ':' || l.ngay_ra_lenh FROM lenh_chuyen_lop l WHERE l.id = tuyen_khoa) lo FROM tasks WHERE tuyen_loai = 'chuyen_lop' AND progress NOT IN ('done', 'stopped')");
    assert(khung.length > 2, 'dữ liệu mẫu thiếu việc chính Chuyển lớp');
    let gop = 0, giu = 0;
    for (const p of [P.mbManager, P.admin, P.coreTeacher, vai('cx')]) {
      const goc = (xoaNho(), giao.viecTheoDoi(p).nhom.flatMap((g: any) => [...g.mo, ...g.vuaXong])).filter((x: any) => x.loai === 'van_hanh').map((x: any) => x.refId), v = theoDoi(p);
      for (const t of khung.filter((x) => goc.includes(x.id))) {
        const coTuyen = v.tuyen.some((x: any) => x.lo === t.lo), con = v.le.some((x: any) => x.loai === 'van_hanh' && x.refId === t.id);
        assert(con === !coTuyen, `${p.userId} · khung ${t.id}: tuyến ${coTuyen}, dòng việc chính ${con}`);
        if (con) giu++; else gop++;
      }
    }
    assert(gop > 0, 'chưa thử ca gộp');
    /* Người thêm tay ngoài phạm vi: không thấy tuyến, còn dòng việc chính với chữ của tuyến. */
    const la0 = P.subjectTeacher; giao.themTheoDoiDong('van_hanh', khung[0].id, [la0.userId], 'tay', P.admin.userId, one('SELECT branch_id b FROM tasks WHERE id = ?', khung[0].id).b);
    const v = theoDoi(la0), r = v.le.find((x: any) => x.loai === 'van_hanh' && x.refId === khung[0].id);
    assert(v.tuyen.some((x: any) => x.lo === khung[0].lo) ? !r : r && d.tenTheoDoi(r).dau === 'Chuyển lớp' && /^→ /.test(d.tenTheoDoi(r).nhat ?? ''), `thêm tay: ${JSON.stringify(r)}`);
    if (r) giu++;
    assert(giu > 0, 'chưa thử ca giữ');
  }));

  check('D39a3-10 · Đang theo dõi: chữ từng loại dòng, đúng chữ của danh sách', () => {
    const T = (loai: string, tieuDe: string, o: any = {}) => chu(d.tenTheoDoi({ loai: 'tuyen', tieuDe, studentName: 'Lê An', classCode: 'MB FT 101', tuyen: { loai, ...o } })), L = (loai: string, tieuDe: string, o: any = {}) => chu(d.tenTheoDoi({ loai, tieuDe, studentName: 'Lê An', classCode: 'MB FT 101', ...o }));
    for (const [co, mong] of [
      [T('vi_pham', 'Vi phạm · WL 3'), ' | Vi phạm | WL3'], [T('vi_pham', 'Vi phạm'), ' | Vi phạm | -'], [T('vi_pham', 'Vi phạm · WL 3', { bac: { ten: 'WL 3' }, nhan: 'Đang ở Trao đổi với PH · Lê Bình' }), 'Trao đổi với PH | Vi phạm | -'],
      [T('vi_pham', 'Vi phạm · chờ xử lý', { bac: { ten: 'RP 1.1' }, nhan: 'Đang ở Xử lý vi phạm · Lê Bình' }), 'Xử lý | Vi phạm | -'], [T('vi_pham', 'Vi phạm · WL 3', { bac: { ten: 'WL 3' }, nhan: 'Xong 01/09/26' }), ' | Vi phạm | -'],
      [T('phoi_hop', 'Phối hợp SOS · MT2 · SOS 3', { chiConCase: true, nhan: 'Chỉ còn Case' }), ' | Case | MT2'], [T('phoi_hop', 'Phối hợp SOS · MT2 · SOS 3', { choSos: 'chon' }), 'Chọn bước SOS | MT2 | -'], [T('phoi_hop', 'Phối hợp SOS · MT2 · SOS 3'), ' | Phối hợp SOS | MT2'],
      [T('phoi_hop', 'Trao đổi với PH · Kết quả Progress'), 'Trao đổi với PH | Kết quả Progress | -'], [T('chuyen_lop', 'Chuyển lớp · MB FOU 22 → MB BE 09'), ' | Chuyển lớp | → MB BE 09'],
      [T('chuyen_lop', 'Chuyển lớp · MB FOU 22 → MB BE 09 · 4 HV', { khoaLo: ['1', '2'] }), ' | Chuyển lớp | → MB BE 09'], [T('chuyen_lop', 'Chuyển lớp · MB FOU 22 → MB FT 101'), ' | Chuyển lớp | từ MB FOU 22'],
      [T('doi_gv', 'Đổi GV · MB FT 101'), ' | Đổi GV | -'], [T('tinh_hinh', 'Tình hình học tập'), 'Tình hình học tập | - | -'],
      [L('bao_ph', 'Trao đổi với PH · Vi phạm · RP 1.1 · Lê An'), 'Trao đổi với PH | Vi phạm | RP 1.1'], [L('bao_ph', 'Trao đổi với PH bổ sung · Lê An'), 'Trao đổi với PH | Vi phạm | bổ sung'],
      [L('bao_ph', 'Trao đổi với PH · Meeting CX/GĐCN · Lê An'), 'Trao đổi với PH | Kết quả họp | -'], [L('bao_ph', 'Trao đổi với PH · Kết quả Final · Chuyển lớp · Lê An'), 'Trao đổi với PH | Kết quả Final | kèm chuyển lớp'],
      [L('meeting', 'Xếp lịch họp với PH · Lê An'), 'Xếp lịch họp với PH | Vi phạm | -'], [L('meeting', 'Kết quả họp với HV · Lê An'), 'Kết quả họp với HV | SOS | -'], [L('tra_lai', 'Vi phạm bị trả lại · Lê An'), 'Sửa vi phạm | - | -'],
      [L('nhan_tin', 'Nhận thông tin · Đổi GV · MB FT 101', { studentName: null }), 'Nhận thông tin | Đổi GV | -'], [L('bao_ph', 'Gọi mẹ bạn An · Lê An'), 'Gọi mẹ bạn An | - | -'], [L('van_hanh', 'In đề Final', { studentName: null }), 'In đề Final | - | -'],
    ]) la3(mong, co, mong);
  });

  check('D39a3-11 · Admin: Của GV gộp dòng như Tất cả; Chọn người chỉ gồm GV đang có việc chấm trong danh sách Admin; dòng gộp xếp L R W S G', thu(() => {
    const ad = vai('office_admin', 'MB'), ds0 = dong(ad, 'tat-ca'), cham = ds0.filter((x) => x.group === 'score');
    const khoa = (ds: any[]) => ds.filter((x) => x.group === 'score').map((x) => x.key).sort().join();
    const gv = ds0.filter((x) => d.khopNguoiViec(x, 'gv'));
    assert(khoa(d.gopDiemAdmin(gv)) === khoa(d.gopDiemAdmin(ds0)) && d.gopDiemAdmin(gv).length < gv.length, 'Của GV khác Tất cả');
    const ds = d.nguoiCoViecCham(ds0, ad.userId) as any[];
    const mong = new Set(cham.filter((x) => x.ownerId && x.ownerId !== ad.userId).map((x) => x.ownerId));
    assert(ds.length > 2 && ds.length === mong.size && ds.every((n) => mong.has(n.id) && n.ten && n.viec > 0), JSON.stringify(ds));
    for (const n of ds) assert(n.viec === d.demDongViec(cham.filter((x) => x.ownerId === n.id)).n, `${n.ten}: ${n.viec}`);
    const g = (kyNang: string[], ownerId: number, owner: string) => ({ key: owner, group: 'score', classId: 1, kind: 'mock', tuanThi: 'W1', studentId: null, urgency: 'normal', kyNang, ownerId, owner });
    assert(d.gopDiemAdmin([g(['S'], 1, 'A'), g(['W2', 'R'], 2, 'B'), g(['G', 'L', 'W1'], 3, 'C')])[0].kyNang.join() === 'L,R,W1,W2,S,G', 'thứ tự kỹ năng');
    const tab = fs.readFileSync('web/src/modules/congViec/HoTroHocVienTab.tsx', 'utf8');
    assert(/chiChamDiem && nguoi !== 'toi' \? gopDiemAdmin\(ds\)/.test(tab), 'màn: Của GV chưa gộp');
    /* Admin đọc "Tất cả" rồi lọc tại máy; Đã xong của một GV chỉ có việc chấm (đường máy chủ còn trả cả vi phạm, Case). */
    assert(/!chiChamDiem && typeof nguoi === 'number' \? String\(nguoi\) : 'tat-ca'/.test(tab) && !/qsDx\.set\('loai', 'score'\)/.test(tab), 'màn: Chọn người của Admin');
  }));

  /* ------------------------------------------------------------------ Sau khi PTA rà · ghép Đợt 50a-2 (môn tự đặt, bài "Test") */
  check('D39a3-12 · lớp không có Test: bài tên "Test" (không "Checkpoint"), Checkpoint kèm số đang lưu (Đợt 66b), môn tự đặt ghi tên môn thành MỘT chip, đứng sau L R W S G', () => {
    const bai = (kn: string, no = 101) => w(`score:${kn}`, { group: 'score', tieuDe: `Nhập điểm ${kn.slice(2)}`, classCode: 'MB TOAN 01', kind: 'checkpoint', attemptNo: no, contextLabel: 'Test W2 SEP', studentId: null, emIds: [1, 2], kns: [kn] });
    la3('Chấm Test | Test | W2 SEP', chu(d.tenViecDu(bai('m:Toán'))), 'chấm'); la3('Chấm Test | Checkpoint 2 | W2 SEP', chu(d.tenViecDu({ ...bai('m:Toán', 2), contextLabel: 'Checkpoint 2 W2 SEP' })), 'PET');
    la3('Chấm Test · Test', thuNhac.dongThu([{ ...bai('m:Toán'), urgency: 'overdue', mine: true }])[0]?.ten.split(' (')[0] ?? '', 'thư');
    la3('Mô tả Case | Test | W2 SEP', chu(d.tenViecDu({ ...caseP, contextLabel: 'Test' })), 'Case');
    const chip = (it: any) => [...(ve({ muc: [{ key: 'x', label: 'Mục', items: [it] }], dem: new Map([['x', { n: 1, quaHan: 0, ganHan: 0 }]]), soHien: 50, onOpen() {}, chon: null, xong: new Set(), moTrang: () => false, moCaDong: () => false, theoDoi: () => false }) as string).matchAll(/class="cv-kn"[^>]*>([^<]*)</g)].map((m) => m[1]);
    assert(chip(bai('m:Văn/Sử & Địa')).join('|') === 'Văn/Sử &amp; Địa', JSON.stringify(chip(bai('m:Văn/Sử & Địa'))));
    assert(!chip({ ...bai('tong_hop'), kind: 'final' }).length, 'Tổng hợp không có ô (CV-M1)');
    const g = (kyNang: string[], owner: string) => ({ key: owner, group: 'score', classId: 1, kind: 'checkpoint', tuanThi: 'W1', studentId: null, urgency: 'normal', kyNang, ownerId: 1, owner });
    assert(d.gopDiemAdmin([g(['Toán', 'Lý'], 'A'), g(['S', 'Sử'], 'B'), g(['R', 'L'], 'C')])[0].kyNang.join() === 'L,R,S,Toán,Lý,Sử', 'dòng gộp Admin');
  });

  check('D39a3-13 · quyền gọi thẳng API: BPXL không mở được vi phạm bị trả lại; Admin xem Đã xong của GV không có Case, PA (N539 ⑯); Head không thấy việc đã xong ở chi nhánh khác', thu(() => {
    const ma = (f: () => unknown) => { try { f(); return 200; } catch (e: any) { return e.status ?? String(e); } };
    let tl: any = null; for (const v of all('SELECT v.id FROM violations v JOIN students s ON s.id = v.student_id JOIN branches b ON b.id = s.branch_id AND b.code = ? WHERE v.reported_by != ? ORDER BY v.id DESC', 'MB', P.mbManager.userId)) { try { tl = traLai.traLai(P.mbManager, { violationId: v.id, lyDo: 'Ghi thiếu ngày, xem lại' }); break; } catch { /* vi phạm này không trả được, thử cái sau */ } }
    const bp = vai('scheduler', 'MB'), xemTl = (p: any) => { xoaNho(); return ma(() => traLai.xemTraLai(p, tl.id)); };
    const ma3 = [xemTl(P.mbManager), xemTl(bp), xemTl(lead())]; assert(tl && ma3.join() === '200,403,403', `trả lại (Head, BPXL, Lead BPXL): ${ma3}`);
    const ad = vai('office_admin', 'MB'), cua = (p: any, id: number) => { xoaNho(); return dxSvc.daXongCuaNguoi(p, id, {}).ds as any[]; };
    const gv = P.coreTeacher.userId, cuaAd = cua(ad, gv), cuaHead = cua(P.mbManager, gv);
    assert(cuaAd.some((x) => x.group !== 'score') && cuaAd.every((x) => !d.laViecCase(x)) && cuaHead.some((x) => d.laViecCase(x)), `Admin: ${[...new Set(cuaAd.map((x) => x.group))]}`);
    /* GV dạy hai chi nhánh: Head mỗi nơi chỉ thấy việc nơi mình. */
    const hai = one(`SELECT ur.user_id u, MIN(ur.branch_id) a, MAX(ur.branch_id) b FROM user_roles ur JOIN roles r ON r.id = ur.role_id AND r.key = 'teacher' WHERE ur.branch_id IS NOT NULL GROUP BY ur.user_id HAVING COUNT(DISTINCT ur.branch_id) > 1 ORDER BY ur.user_id DESC LIMIT 1`);
    assert(hai, 'thiếu GV hai chi nhánh');
    const cnLop = (x: any) => one('SELECT branch_id b FROM classes WHERE id = ?', x.classId)?.b, tat = dxSvc.daXongCua(loadPrincipal(hai.u), {}).ds.filter((x: any) => x.classId);
    let khac = 0;
    for (const cn of [hai.a, hai.b]) { const h = vai('manager', one('SELECT code c FROM branches WHERE id = ?', cn).c), ds = cua(h, hai.u).filter((x) => x.classId);
      assert(ds.every((x) => cnLop(x) === cn) && ds.length === tat.filter((x: any) => cnLop(x) === cn).length, `Head chi nhánh ${cn} thấy ${ds.map(cnLop)}`); khac += tat.length - ds.length; }
    assert(khac > 0, 'chưa thử ca khác chi nhánh');
  }));

  check('D39a3-14 · Nhắc việc và Đang theo dõi gọi việc đúng tên danh sách', thu(() => {
    const ten = (it: any) => d.tenNhomNhac({ key: 'x:1', studentName: 'Lê An', ...it });
    for (const [it, mong] of [
      [{ group: 'missing_data', key: 'thieu-mt:1', tieuDe: 'Xếp lịch MT1 · Lê An' }, 'Xếp lịch'], [{ group: 'mini_test', tieuDe: 'Kết quả PA · Lê An' }, 'Kết quả PA'], [{ group: 'no_plan', tieuDe: 'Thêm PA học thuật · Reading' }, 'Thêm PA'],
      [diemP, 'Chấm Test'], [{ group: 'thi_that', tieuDe: 'Cập nhật kết quả thi thật' }, 'Nhập KQ'], [{ group: 'bao_cao_ph', tieuDe: 'Viết Báo cáo PH', contextLabel: 'Báo cáo Final · W3 SEP' }, 'Báo cáo PH'],
      [{ ...ph('chuyen_lop', 'Chuyển lớp'), actionLabel: 'Gán TVV' }, 'Gán TVV'], [{ ...ph('chuyen_lop', 'Chuyển lớp'), actionLabel: '2 HV', con: [1, 2].map(() => ({ ...ph('chuyen_lop', 'Chuyển lớp'), actionLabel: 'Gán TVV' })) }, 'Gán TVV'], [ph('vi_pham', 'Vi phạm · WL 3'), 'Trao đổi với PH về vi phạm'], [{ group: 'mgmt', tieuDe: 'In đề Final' }, 'Việc được giao'],
      [{ group: 'phoi_hop_sos', key: 'phoi_hop_viec:1', tieuDe: 'Trao đổi ngắn với HV · Lê An' }, 'Phối hợp SOS'], [{ group: 'phoi_hop_sos', key: 'sos_cha:1', tieuDe: 'Chọn bước SOS · Lê An', chonBuoc: true }, 'Chọn bước SOS'],
    ] as [any, string][]) la3(mong, ten(it), it.group);
    /* Trao đổi với PH · Chuyển lớp: Đang theo dõi ghi lớp cũ như danh sách. */
    const cl = dong(P.mbManager, 'tat-ca').flatMap(la).find((x) => x.group === 'bao_ph_yt' && x.loaiBaoPh === 'chuyen_lop' && x.viecId && x.nhomChuyenLop?.chiTiet && x.actionLabel !== 'Gán TVV');
    const la0 = vai('office_admin', 'MB'); giao.themTheoDoiDong('bao_ph', cl.viecId, [la0.userId], 'tay', P.admin.userId, one('SELECT branch_id b FROM classes WHERE id = ?', cl.classId).b);
    xoaNho(); const td = giao.viecTheoDoi(la0).nhom.flatMap((g: any) => [...g.mo, ...g.vuaXong]).find((x: any) => x.loai === 'bao_ph' && x.refId === cl.viecId);
    assert(td, 'không theo dõi được'); la3(chu(d.tenViecDu(cl)), chu(d.tenTheoDoi(td)), 'Đang theo dõi');
  }));

  check('D39a3-15 · khung v75: Trao đổi với PH · SOS mang mức SOS (của mình và khi giao người khác); Tình hình học tập ghi ai hỏi; việc cả lớp ghi "Cả lớp"', thu(() => {
    const cua = (p: any) => dong(p, 'tat-ca').flatMap(la);
    const x = cua(P.mbManager).find((v) => v.loaiBaoPh === 'sos' && v.viecId && v.sos); assert(x, 'dòng SOS không có mức');
    const muc = one("SELECT MAX(c.sos_level) m FROM viec_bao_ph v JOIN sos_coordination_actions p ON p.id = v.phoi_hop_id JOIN case_signals c ON c.attempt_id = p.attempt_id AND c.status != 'withdrawn' WHERE v.id = ?", x.viecId).m; la3(muc, x.sos, 'mức');
    const la0 = vai('office_admin', 'MB'); conn.prepare('UPDATE viec_bao_ph SET phu_trach_id = ? WHERE id = ?').run(la0.userId, x.viecId); xoaNho();
    la3(muc, giao.viecGiaoChoToi(la0, { today: x.due }).find((v: any) => v.key === x.key)?.sos, 'giao người khác');
    const hv = one("SELECT e.student_id s, e.class_id c FROM enrollments e JOIN teacher_assignments t ON t.class_id = e.class_id AND t.is_core = 1 AND t.status = 'active' AND t.user_id = ? WHERE e.status = 'active' ORDER BY e.id", P.coreTeacher.userId);
    conn.prepare("INSERT INTO tinh_hinh_hoc_tap (student_id, class_id, chieu, noi_dung, nguoi_gui, trang_thai, han, tao_luc) VALUES (?, ?, 'tvv_gvcn', 'Hỏi', ?, 'mo', ?, ?)").run(hv.s, hv.c, P.mbManager.userId, x.due, `${x.due}T00:00:00.000Z`); xoaNho();
    const th = cua(P.mbManager).find((v) => v.group === 'yt_hoi_tinh_hinh'); assert(th?.nguoiHoi, 'không biết ai hỏi');
    conn.prepare('UPDATE tinh_hinh_hoc_tap SET phu_trach_id = ? WHERE id = ?').run(la0.userId, th.viecId); xoaNho();
    la3(th.nguoiHoi, giao.viecGiaoChoToi(la0, { today: x.due }).find((v: any) => v.key === th.key)?.nguoiHoi, 'người hỏi khi giao');
    const o = (it: any) => /class="cvA-ten"[^>]*>(?:<[^>]+>)*([^<]+)/.exec(ve({ muc: [{ key: 'x', label: 'Mục', items: [it] }], dem: new Map([['x', { n: 1, quaHan: 0, ganHan: 0 }]]), soHien: 50, onOpen() {}, chon: null, xong: new Set(), moTrang: () => false, moCaDong: () => false, theoDoi: () => false }) as string)?.[1] ?? '';
    for (const group of ['chot_len_ft', 'bao_cao_ph']) la3('Cả lớp', o(w(`${group}:1`, { group, tieuDe: 'Chốt lộ trình', classCode: 'MB FOU 21', studentId: null, count: 6 })), group);
  }));
}
