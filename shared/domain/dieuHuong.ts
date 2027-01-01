/**
 * KHUNG 4 KHU VỰC (spec 2026-09-22-ux-toan-web-truoc-deploy-design §3.1, mockup 01 phương án A).
 *
 * Máy chủ trả bộ cờ `NavQuyen` (server/src/platform/nav.ts); giao diện chỉ đọc cờ + các hàm ở đây. Khu vực hay tab không
 * có quyền thì bỏ hẳn, không hiện ô khoá. Quyền thật vẫn do API chặn.
 */
import { laLoaiBoQuen } from './phanTich.ts';
import { t } from '../i18n/index.ts';

export type KhuVuc = 'tong-quan' | 'hoc-vien' | 'test' | 'phan-tich' | 'cong-viec';
export type TabTest = 'lich' | 'diem-lop' | 'ke-hoach';
export type TabCongViec = 'cho-duyet' | 'ho-tro' | 'yeu-cau' | 'van-hanh' | 'bao-cao';
export type TabTongQuan = 'tong-quan' | 'phan-tich';

export type NavQuyen = {
  overview: boolean; students: boolean; admin: boolean;
  /** Tab Phân tích của Tổng quan. */
  analysis: boolean;
  /** N218: Phân tích chỉ có tab Test + SOS (Chuyên viên Xếp lịch). */
  chiTestSos?: boolean;
  /** PR-OV2a: phần giáo viên (Phân tích › Theo giáo viên, hồ sơ GV khác) — CX, TVV không có. */
  phanTichGv: boolean;
  /** PR-OV2a: Tổng quan "Học viên của tôi" (vai TVV). */
  hvCuaToi: boolean;
  test: boolean; testGrade: boolean; testSchedule: boolean; testPlan: boolean;
  /** Chủ SP 28/10: tab Kế hoạch Test CHỈ XEM cho GV (lớp mình dạy) — không thay `testPlan` (tab Chấm Test vẫn theo `testPlan`). */
  testPlanXem?: boolean;
  work: boolean; workSupport: boolean; workOps: boolean; workReports: boolean;
  /** VH-2 (N59): bảng Vận hành + "+ Giao việc" — Head, Quản trị, CX (`canSeeBoard`). `workOps` giữ nghĩa cũ (vai quản lý, không gồm CX) cho mọi chỗ khác. */
  vanHanh?: boolean;
  /** PR-DUYET: hộp Chờ duyệt (`request.approve` — QL, Quản trị) · Yêu cầu của tôi (mọi người có việc học viên). */
  workApprove: boolean; workRequests: boolean;
  /** PR-OV2a: Công việc chỉ nhóm Chấm điểm + Nhắc (vai Admin). */
  workChamDiem: boolean;
  /** N52: CX — Công việc xem mọi việc trong phạm vi để làm thay, không có việc của mình (mặc định "Tất cả", không hộp Chờ bạn duyệt). */
  workCx?: boolean;
  /** N118: lead BPXL — Công việc có "Tất cả" (việc BPXL của mọi BPXL). */
  workLeadBpxl?: boolean;
  /** BPXL-1 (N57): trang đầu = Kế hoạch Test, Test đứng đầu thanh (Chuyên viên Xếp lịch). */
  trangDauTest?: boolean;
  /** Đợt 40c-1 (N506 ③): trang đầu = Danh sách Học Viên, đứng đầu thanh (GV đang có lớp). */
  trangDauDs?: boolean;
  /** PR-XUAT: nút Xuất Excel kết quả Test — Quản lý/Quản trị theo phạm vi, GVCN lớp mình (không phải GVBM). */
  xuatMt: boolean;
  /** BAND-QUY-DOI: xem Quản trị › Bảng quy đổi (chỉ đọc) — Quản lý không có `admin` vẫn vào được trang Quản trị, chỉ tab này. */
  bangQuyDoi: boolean;
};

export const NAV_RONG: NavQuyen = {
  overview: true, students: false, admin: false, analysis: false, phanTichGv: false, hvCuaToi: false,
  test: false, testGrade: false, testSchedule: false, testPlan: false,
  work: false, workSupport: false, workOps: false, workReports: false, workApprove: false, workRequests: false, workChamDiem: false,
  xuatMt: false, bangQuyDoi: false,
};

/** Số "việc của tôi" ở menu đọc đúng đường trang Công việc đọc: vai có ô Chi nhánh gửi máy chủ (QL, Admin, CX, Lead, TVV) thì theo chi nhánh; GV lọc chi nhánh tại máy. */
export const duongViecCua = (nav: Partial<NavQuyen>, cn: number | null): string =>
  (cn && (nav.workOps || nav.workChamDiem || nav.workCx || nav.workLeadBpxl || nav.hvCuaToi) ? `/my-work?branchId=${cn}` : '/my-work');

export type KhuVucMuc = { key: KhuVuc; to: string; label: string; labelNgan: string };

export const KHU_VUC: readonly KhuVucMuc[] = [
  { key: 'tong-quan', to: '/', label: t('Tổng quan'), labelNgan: t('Tổng quan') },
  { key: 'hoc-vien', to: '/hoc-vien', label: t('Danh sách học sinh'), labelNgan: t('Học sinh') },
  { key: 'test', to: '/test', label: t('Test'), labelNgan: t('Test') },
  /* Thứ tự chủ SP chốt 20/10 (đánh giá 10.0 I.2): Công việc trước Phân tích. OV-15e: Phân tích là mục thanh trên. */
  { key: 'cong-viec', to: '/cong-viec', label: t('Công việc'), labelNgan: t('Công việc') },
  { key: 'phan-tich', to: '/phan-tich', label: t('Phân tích'), labelNgan: t('Phân tích') },
];

const HIEN: Record<KhuVuc, (n: NavQuyen) => boolean> = {
  'tong-quan': (n) => n.overview,
  'hoc-vien': (n) => n.students,
  test: (n) => n.test,
  'phan-tich': (n) => n.analysis,
  'cong-viec': (n) => n.work,
};

/**
 * PR-DUYET: người duyệt vào thẳng Công việc › Chờ duyệt; UX-2 (3, chủ SP 16/10): CHỈ khi đang có thẻ chờ duyệt (`soChoDuyet`, số badge của menu) —
 * không có thẻ (hoặc chưa đếm xong) thì vào Hỗ trợ học viên. `/cong-viec` vẫn là Việc học viên (link cũ không gãy).
 */
/* OV-15d: Công việc là MỘT danh sách — "Chờ bạn duyệt" là nhóm đầu khi có thẻ, nên mục menu luôn mở `/cong-viec` (tham số giữ cho nơi gọi cũ). */
/* Không có Tổng quan → trang đầu của vai đứng đầu thanh: GV đang có lớp Danh sách · Công việc · Test (40c-1); BPXL Test (N57); còn lại Công việc (GD-1). */
export function khuVucHienThi(nav: NavQuyen, _soChoDuyet = 0): KhuVucMuc[] {
  const ds = KHU_VUC.filter((k) => HIEN[k.key](nav));
  const dau: KhuVuc[] = nav.trangDauDs ? ['hoc-vien', 'cong-viec'] : nav.trangDauTest ? ['test'] : ['cong-viec'];
  return nav.overview ? ds : [...dau.flatMap((d) => ds.filter((k) => k.key === d)), ...ds.filter((k) => !dau.includes(k.key))];
}

/**
 * KHUNG-LOI (A1-05): thanh trên không bị cắt. `rongMuc` = rộng đo được của từng mục, `rongCo` = chỗ của khung menu, `rongThem` = nút "Thêm ▾".
 * Vừa hết → không gom; không vừa → giữ mục đầu nhiều nhất có thể (chừa chỗ nút Thêm), phần còn lại theo thứ tự vào Thêm.
 * Chưa đo (`rongCo` ≤ 0) → vẽ đủ.
 */
export function chiaMucThanh<T>(muc: readonly T[], rongMuc: readonly number[], rongCo: number, rongThem: number): { hien: T[]; them: T[] } {
  const tong = rongMuc.reduce((a, b) => a + b, 0);
  if (rongCo <= 0 || tong <= rongCo) return { hien: [...muc], them: [] };
  let n = 0;
  for (let dung = rongThem; n < muc.length && dung + rongMuc[n] <= rongCo; n++) dung += rongMuc[n];
  return { hien: muc.slice(0, n), them: muc.slice(n) };
}

/** Thanh dưới điện thoại ≤ 5 nút (04 "Thanh dưới 375"): > 5 → 4 đầu + "Thêm"; một mục → không vẽ thanh. */
export function chiaThanhDuoi<T>(muc: readonly T[], toiDa = 5): { hien: T[]; them: T[] } {
  if (muc.length <= 1) return { hien: [], them: [] };
  return muc.length <= toiDa ? { hien: [...muc], them: [] } : { hien: muc.slice(0, toiDa - 1), them: muc.slice(toiDa - 1) };
}

const thuoc = (p: string, goc: string) => p === goc || p.startsWith(`${goc}/`);

/** Khu vực chứa đường dẫn này — để tô sáng đúng mục. Trang ngoài 4 khu (Quản trị, Hồ sơ cá nhân) → null. */
export function khuVucCuaDuong(pathname: string): KhuVuc | null {
  const p = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname;
  if (thuoc(p, '/phan-tich')) return 'phan-tich';
  if (p === '/' || thuoc(p, '/hoc-thuat')) return 'tong-quan';
  if (thuoc(p, '/hoc-vien')) return 'hoc-vien';
  if (['/test', '/nhap-diem', '/bang-diem-thuong', '/mock-test', '/luot-test'].some((g) => thuoc(p, g))) return 'test';
  if (thuoc(p, '/cong-viec')) return 'cong-viec';
  return null;
}

// ---------------------------------------------------------------- Test

/**
 * PR-DL (G4): "Điểm theo lớp" giữa Lịch Test và Kế hoạch Test, hiện theo `testGrade`.
 * AUDIT-UI B6 (chủ SP 08/11): bỏ tab "Chấm Test" — làm việc chấm chỉ ở Công việc › Chấm điểm; Test = lịch + kế hoạch. Link cũ `/test/cham` → `DUONG_CHAM_CU`.
 */
const TAB_TEST: readonly TabTest[] = ['lich', 'diem-lop', 'ke-hoach'];
export const TAB_TEST_LABEL: Record<TabTest, string> = { lich: t('Lịch Test tuần'), 'diem-lop': t('Điểm theo lớp'), 'ke-hoach': t('Kế hoạch Test') };
export const DUONG_TAB_TEST: Record<TabTest, string> = { lich: '/test/lich', 'diem-lop': '/test/diem-lop', 'ke-hoach': '/test/ke-hoach' };
/** AUDIT-UI B6: đường cũ Test › Chấm Test (bookmark, Hướng dẫn cũ) → Công việc, chỉ việc chấm (`loai=score` — nhóm Học thuật còn cả Case, SOS). */
export const DUONG_CHAM_CU = '/cong-viec?loai=score';
/**
 * B-1 (rà luồng 30/11): `/test/cham?lop=` giữ lớp, về đúng việc chấm của MỌI vai — QL / Admin xem "Tất cả" (Của tôi không có việc chấm thì rơi sang Chờ duyệt),
 * Admin (`workChamDiem`) có tab riêng "Điểm". Công việc không lọc theo tuần / học viên → `tuan`, `hv` bỏ (danh sách lọc lớp đã đủ gọn).
 */
export function duongChamCu(q: URLSearchParams, nav: NavQuyen): string {
  const ra = new URLSearchParams(nav.workChamDiem ? { nhom: 'diem' } : { loai: 'score' });
  if (nav.workOps || nav.workChamDiem || nav.workCx) ra.set('nguoi', 'tat-ca');
  const lop = Number(q.get('lop'));
  if (Number.isInteger(lop) && lop > 0) ra.set('lop', String(lop));
  return `/cong-viec?${ra}`;
}
/** PR-UX1 Q16: Cần chấm gộp vào Lịch Test — ai chấm được (`testGrade`) hay xếp được lịch (`testSchedule`) đều thấy. */
const HIEN_TEST: Record<TabTest, (n: NavQuyen) => boolean> = {
  lich: (n) => n.testSchedule || n.testGrade, 'diem-lop': (n) => n.testGrade, 'ke-hoach': (n) => n.testPlan || !!n.testPlanXem,
};

export function tabTestHienThi(nav: NavQuyen): TabTest[] {
  /* OV-15b (C16): bỏ tab "Điểm theo lớp" — nhập điểm một lớp là panel tại chỗ (⋯ hàng lớp, hồ sơ lớp); đường cũ còn đọc được (`moDiemLopCu`). */
  return nav.test ? TAB_TEST.filter((k) => k !== 'diem-lop' && HIEN_TEST[k](nav)) : [];
}
/** OV-15b: link cũ `/test/diem-lop?lop=` → panel nhập điểm của đúng lớp đó (trên Lịch Test) — cùng quyền tab cũ. */
export const moDiemLopCu = (nav: NavQuyen): boolean => nav.test && HIEN_TEST['diem-lop'](nav);
/**
 * UI-LICH-TUAN (08 mục 6): trang lưới cũ `/nhap-diem/:lop` · `/bang-diem-thuong/:lop` thành CHUYỂN HƯỚNG — Lịch tuần là lưới đầy đủ.
 * Có `periodId` (lớp FT theo tuần) → Lịch tuần đúng tuần, lọc lớp, giữ `kn`; có `kind` (lớp thường / MT0 / Checkpoint, không theo tuần)
 * → panel Nhập điểm lớp đúng lượt (`/test/diem-lop`, người có quyền); còn lại → Lịch tuần tuần này lọc lớp.
 */
export function duongNhapDiemCu(classId: string, q: URLSearchParams, coDiemLop: boolean): string {
  const lop = Number(classId);
  if (!Number.isInteger(lop) || lop <= 0) return DUONG_TAB_TEST.lich;
  const kind = q.get('kind');
  const period = Number(q.get('periodId'));
  const kn = q.get('kn');
  if (kind && !(kind === 'mt0' && period > 0) && coDiemLop) {
    const cp = /^checkpoint:([1-9]\d{0,5})$/.exec(kind);
    const luot = cp ? `cp:${cp[1]}` : ['progress', 'final', 'mt0'].includes(kind) ? `thuong:${kind}` : null;
    return `${DUONG_TAB_TEST['diem-lop']}?lop=${lop}${luot ? `&luot=${encodeURIComponent(luot)}` : ''}`;
  }
  const ra = new URLSearchParams({ classId: String(lop) });
  if (Number.isInteger(period) && period > 0) ra.set('periodId', String(period));
  if (kn) ra.set('kn', kn);
  return `${DUONG_TAB_TEST.lich}?${ra}`;
}
export function tabTestTuDuong(seg: string | undefined): TabTest | null {
  return (TAB_TEST as readonly string[]).includes(seg ?? '') ? (seg as TabTest) : null;
}
/** PR-UX1: mở Test vào Lịch Test. Tab mặc định luôn là một tab người đó thấy được. */
export function tabTestMacDinh(nav: NavQuyen): TabTest | null {
  const tabs = tabTestHienThi(nav);
  return tabs.includes('lich') ? 'lich' : tabs[0] ?? null;
}

/**
 * ĐƯỜNG DẪN LỊCH TEST (PR-UX1 Q11) — mọi lối vào "chấm điểm" dùng hàm này. Thứ tự tham số cố định để link so được
 * bằng chuỗi; tham số rỗng thì bỏ. `classId` → Lịch Test lọc đúng lớp và mở sẵn; `kn` → con trỏ vào ô trống đầu
 * của môn đó.
 */
export function duongLichTest(o: { classId?: number | null; periodId?: number | null; kn?: string | null; branchId?: number | null } = {}) {
  const q = new URLSearchParams();
  if (o.branchId) q.set('cn', String(o.branchId));
  if (o.periodId) q.set('periodId', String(o.periodId));
  if (o.classId) q.set('classId', String(o.classId));
  if (o.kn) q.set('kn', o.kn);
  return voiThamSo(DUONG_TAB_TEST.lich, q);
}

import { HOP_DON_VI_BAT } from './hopDonVi.ts';

// ---------------------------------------------------------------- Công việc

const TAB_CONG_VIEC: readonly TabCongViec[] = ['cho-duyet', 'ho-tro', 'yeu-cau', 'van-hanh', 'bao-cao'];
/** PR-DUYET (K1-29) đổi thành "Việc học viên"; PR-S3 (A-012, chủ sản phẩm 01/10) trả về "Hỗ trợ học viên". */
export const TAB_CONG_VIEC_LABEL: Record<TabCongViec, string> = {
  'cho-duyet': t('Chờ duyệt'), 'ho-tro': t('Hỗ trợ học viên'), 'yeu-cau': t('Yêu cầu của tôi'), 'van-hanh': t('Bảng giao việc'), 'bao-cao': t('Họp đơn vị'),
};
/** OV-10a: Admin (`workChamDiem`) chỉ có nhóm Chấm điểm + Nhắc — tab đầu ghi "Chấm điểm", không "Hỗ trợ học viên". */
export const nhanTabCongViec = (k: TabCongViec, nav: NavQuyen): string => (k === 'ho-tro' && nav.workChamDiem ? t('Chấm điểm') : TAB_CONG_VIEC_LABEL[k]);
/** AUDIT-UI B6: Hộp duyệt = tab "Chờ bạn duyệt" của Công việc (`nhom=duyet`, hàng lọc trong tab); đường cũ `/cong-viec/cho-duyet` chuyển về đây giữ bộ lọc. */
export const DUONG_TAB_CONG_VIEC: Record<TabCongViec, string> = {
  'cho-duyet': '/cong-viec?nhom=duyet', 'ho-tro': '/cong-viec', 'yeu-cau': '/cong-viec/yeu-cau',
  'van-hanh': '/cong-viec/van-hanh', 'bao-cao': '/cong-viec/bao-cao',
};
/** Người duyệt không có tab Yêu cầu của tôi (họ tự gửi thì tự duyệt ngay trong hộp, Q-D). */
const HIEN_CONG_VIEC: Record<TabCongViec, (n: NavQuyen) => boolean> = {
  'cho-duyet': (n) => n.workApprove, 'ho-tro': (n) => n.workSupport, 'yeu-cau': (n) => n.workRequests && !n.workApprove,
  /* N128 ④ (chủ SP 02/12): bỏ trang Bảng giao việc — đường cũ chỉ còn chuyển hướng (CongViecPage), không là màn. */
  'van-hanh': () => false, 'bao-cao': (n) => HOP_DON_VI_BAT && n.workReports,
};

export function tabCongViecHienThi(nav: NavQuyen): TabCongViec[] {
  return nav.work ? TAB_CONG_VIEC.filter((k) => HIEN_CONG_VIEC[k](nav)) : [];
}
/** Không có đoạn sau `/cong-viec` = tab 1. Đoạn lạ → null (trang tự chuyển về tab đầu). */
export function tabCongViecTuDuong(seg: string | undefined): TabCongViec | null {
  if (!seg) return 'ho-tro';
  return (TAB_CONG_VIEC as readonly string[]).includes(seg) && seg !== 'ho-tro' ? (seg as TabCongViec) : null;
}

// ---------------------------------------------------------------- Tổng quan

/** KHUNG-LOI (A1-07): tiêu đề trang = tên menu ở mọi vai ("Việc hôm nay" của PR-VAI-a bỏ — tab đã bỏ ở OV-15e). */
export const TAB_TONG_QUAN_LABEL: Record<TabTongQuan, string> = { 'tong-quan': t('Tổng quan'), 'phan-tich': t('Phân tích') };

// ---------------------------------------------------------------- Đường dẫn cũ

const voiThamSo = (path: string, q: URLSearchParams) => {
  const s = q.toString();
  return s ? `${path}?${s}` : path;
};

/**
 * PR-Pb2-a (Q4, T59, K1 §4b): Danh sách Case đã bỏ — tham số của nó đi THẲNG tới đích mới, một bước. Không có tham số cũ → null.
 *   `hang-doi=due`            → Công việc · Case học thuật quá hạn (giữ `cn`)
 *   `hang-doi=<bỏ quên>`      → Tổng quan (giữ `cn`, `ct`) — dòng Cần xử lý của nó đã gỡ (PR-VAI-a Q7)
 *   góc `danh-sach` / `hang-doi` khác / `tinh-hinh` / `ky-nang` → Vấn đề HV (giữ `cn`, `ct`)
 */
function phanTichCu(q: URLSearchParams): string | null {
  const hangDoi = q.get('hang-doi');
  if (q.get('goc') !== 'danh-sach' && !hangDoi && !q.has('tinh-hinh') && !q.has('ky-nang')) return null;
  const giu = (khoa: readonly string[], dau: [string, string][] = []) => {
    const m = new URLSearchParams(dau);
    for (const k of khoa) { const v = q.get(k); if (v) m.set(k, v); }
    return m;
  };
  if (hangDoi === 'due') return voiThamSo('/cong-viec', giu(['cn'], [['nhom', 'case-hoc-thuat'], ['loc', 'qua-han'], ['nguoi', 'tat-ca']]));
  if (laLoaiBoQuen(hangDoi)) return voiThamSo('/', giu(['cn', 'ct']));
  return voiThamSo('/phan-tich', giu(['cn', 'ct'], [['goc', 'van-de']]));
}

/** Đường cũ về Họp đơn vị: tắt thì về Công việc (không trang trắng, không chuyển tiếp lần hai). */
const DUONG_HOP = HOP_DON_VI_BAT ? '/cong-viec/bao-cao' : '/cong-viec';

/**
 * ĐƯỜNG DẪN CŨ → MỚI (O5, O7). Link đã lưu, link trong thông báo và link máy chủ sinh ra vẫn mở đúng chỗ.
 * Trả null khi đường dẫn đang dùng được. Mọi đích trả về đều không bị chuyển tiếp lần nữa (phép kiểm PR-O khẳng định).
 */
export function duongMoi(pathname: string, search: string): string | null {
  const p = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname;
  const q = new URLSearchParams(search.startsWith('?') ? search.slice(1) : search);

  /* PR-UX1 Q12: Cần chấm đã gộp vào Lịch Test. Giữ `classId`, `kn`, `branchId`; `scope` không còn nghĩa (Lịch Test
     tự mở "Lớp tôi dạy" cho người có phân công). */
  if (p === '/test/can-cham') { q.delete('scope'); return voiThamSo(DUONG_TAB_TEST.lich, q); }
  if (p === '/tong-quan') return voiThamSo('/', q);
  if (p === '/' && q.has('tab')) {
    const tab = q.get('tab');
    q.delete('tab');
    return tab === 'tinh-hinh' ? phanTichCu(q) ?? voiThamSo('/phan-tich', q) : voiThamSo('/', q);
  }
  if (p === '/hoc-thuat') return phanTichCu(q) ?? voiThamSo('/phan-tich', q);
  if (p === '/phan-tich') return phanTichCu(q);
  if (p === '/tong-hop-tuan') {
    const cn = q.get('branchId');
    const moi = new URLSearchParams({ xem: 'tuan' });
    if (cn) moi.set('cn', cn);
    return voiThamSo('/phan-tich', moi);
  }
  if (p === '/tien-trinh' || p === '/hop-tuan') return voiThamSo(DUONG_HOP, q);
  if (p === '/tien-do-cong-viec') {
    const donVi = q.get('tab') === 'don-vi';
    q.delete('tab');
    const viec = q.get('viec');
    if (viec) { q.delete('viec'); if (!q.has('open')) q.set('open', viec); }
    return voiThamSo(donVi ? DUONG_HOP : '/cong-viec/van-hanh', q);
  }
  if (p === '/hoc-vien') {
    const view = q.get('view');
    if (view === 'my_scores' || view === 'no_plan') {
      q.delete('view');
      if (view === 'my_scores') q.delete('scope');
      return voiThamSo(view === 'my_scores' ? DUONG_TAB_TEST.lich : DUONG_TAB_TEST['ke-hoach'], q);
    }
    return null;
  }
  if (p === '/mock-test') return '/hoc-vien';
  const lop = /^\/mock-test\/lop\/([^/]+)$/.exec(p);
  if (lop) return voiThamSo(`/nhap-diem/${lop[1]}`, q);
  return null;
}
