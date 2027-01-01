/**
 * Ô TÍCH của Danh sách Học Viên (Đợt 40c-1, N493; khung v75 màn 1, `nhomLoc`): cột lọc bên trái, mỗi trang con một bộ. Cùng nhóm là "hoặc", khác nhóm là "và".
 * Trên URL: `tich=a,b` (`-` = bỏ hết). Link cũ (chip, Tổng quan, chuông) đọc ra đúng ô qua `docTich`, không gãy.
 */
import { t } from '../i18n/index.ts';
import { docGoc, type GocHocVien } from './hocVienLop.ts';
import { chuNhanSos } from './chipSos.ts';

export type OTich<H> = { k: string; nhan: string; /** Chữ khi rê chuột. */ goiY?: string; co: (h: H) => boolean };
export type NhomTich<H> = { k: string; nhan: string; muc: readonly OTich<H>[] };

const khopNhom = <H>(h: H, n: NhomTich<H>, tich: ReadonlySet<string>): boolean => {
  const dang = n.muc.filter((m) => tich.has(m.k));
  return !dang.length || dang.some((m) => m.co(h));
};
/** Nhóm không tích ô nào thì bỏ qua. */
export const khopTich = <H>(h: H, nhom: readonly NhomTich<H>[], tich: ReadonlySet<string>): boolean => nhom.every((n) => khopNhom(h, n, tich));

/** Số cạnh mỗi ô: đếm trên HV khớp mọi nhóm KHÁC, để biết bấm vào còn bao nhiêu. `khoa`: HV còn ở hai lớp đếm một lần. */
export function demTich<H>(ds: readonly H[], nhom: readonly NhomTich<H>[], tich: ReadonlySet<string>, khoa: (h: H) => unknown = (h) => h): Map<string, number> {
  const ra = new Map<string, number>();
  for (const n of nhom) {
    const con = ds.filter((h) => nhom.every((x) => x === n || khopNhom(h, x, tich)));
    for (const m of n.muc) ra.set(m.k, new Set(con.filter(m.co).map(khoa)).size);
  }
  return ra;
}

export const TICH_SOS = ['sos3', 'sos2', 'sos1'] as const;
const CHIP_VAI_CU = ['tam-dung', 'sap-thi', 'thieu_tt', 'cho-buoc-tiep', 'can-chu-y'];
const MUC_CU: Record<string, readonly string[]> = { 3: ['sos3'], 2: ['sos2'], 1: ['sos1'], 23: ['sos3', 'sos2'], pa: ['pa-qua'] };
/** URL → các ô đang tích của trang con. Đang SOS không có tham số nào thì tích sẵn cả ba mức (N494). */
export function docTich(goc: GocHocVien, get: (k: string) => string | null): Set<string> {
  const x = get('tich');
  if (x !== null) return new Set(x.split(',').filter((k) => k && k !== '-'));
  if (goc === 'sos') return new Set(MUC_CU[get('muc') ?? ''] ?? TICH_SOS);
  if (goc === 'lich-thi') return new Set([get('locThi')].filter((k): k is string => !!k));
  if (goc === 'phan-cong') return new Set();
  const cu = docGoc(get('view'), get('loc')), hai = [get('loc'), get('view')];
  return new Set([
    ...(get('qh') === '1' || (cu.goc === 'can-lam' && (cu.loc === null || cu.loc === 'qua-han')) ? ['qua-han'] : []),
    ...(get('thi') === '1' ? ['thi-thang-nay'] : []),
    ...(hai.includes('da-thi') ? ['cho-kq'] : []),
    ...CHIP_VAI_CU.filter((k) => hai.includes(k)).slice(0, 1),
  ]);
}
/** Tham số lọc cũ: bấm một ô thì ghi `tich` và bỏ hết các tham số này (không lọc hai lần). */
export const THAM_SO_LOC_CU = ['qh', 'thi', 'loc', 'muc', 'locThi'] as const;

const sos3 = <H>(sos: (h: H) => number | null | undefined): OTich<H>[] => [3, 2, 1].map((m) => ({ k: `sos${m}`, nhan: chuNhanSos(m), co: (h) => sos(h) === m }));
type HoiViec<H> = { coViec: (h: H) => boolean; quaHan: (h: H) => boolean };
/** Vai không có Công việc (CX) → không nhóm này. */
const nhomViec = <H>(v: HoiViec<H> | null): NhomTich<H>[] => (v ? [{ k: 'viec', nhan: t('Việc của bạn'), muc: [{ k: 'co-viec', nhan: t('Có việc'), co: v.coViec }, { k: 'qua-han', nhan: t('Quá hạn'), co: v.quaHan }] }] : []);

export function nhomTatCa<H>(o: {
  sos: (h: H) => number | null | undefined; /** null: BPXL không xem Ý thức. */ yThuc: ((h: H) => boolean) | null; viec: HoiViec<H> | null;
  thiThangNay: (h: H) => boolean; choKq: (h: H) => boolean; chuaLich: (h: H) => boolean;
  /** TVV / CX: chip của vai (`chipHocVien`, cùng số Tổng quan) thành nhóm "Hồ sơ". */ hoSo?: readonly OTich<H>[];
}): NhomTich<H>[] {
  return [
    { k: 'chu-y', nhan: t('Cần chú ý'), muc: [...sos3(o.sos), ...(o.yThuc ? [{ k: 'y-thuc', nhan: t('Ý thức'), co: o.yThuc }] : [])] },
    ...nhomViec(o.viec),
    { k: 'thi', nhan: t('Thi thật'), muc: [{ k: 'thi-thang-nay', nhan: t('Thi tháng này'), co: o.thiThangNay }, { k: 'cho-kq', nhan: t('Thi xong, chờ KQ'), co: o.choKq }, { k: 'chua-lich', nhan: t('Chưa có lịch'), co: o.chuaLich }] },
    ...(o.hoSo?.length ? [{ k: 'ho-so', nhan: t('Hồ sơ'), muc: o.hoSo }] : []),
  ];
}
export const nhomDangSos = <H>(o: { sos: (h: H) => number | null | undefined; chuaPa: (h: H) => boolean; paQua: (h: H) => boolean; viec: HoiViec<H> | null }): NhomTich<H>[] => [
  { k: 'muc', nhan: t('Mức SOS'), muc: sos3(o.sos) },
  { k: 'pa', nhan: t('Phương án'), muc: [{ k: 'pa-chua', nhan: t('Chưa có PA'), co: o.chuaPa }, { k: 'pa-qua', nhan: t('PA quá hạn'), co: o.paQua }] },
  ...nhomViec(o.viec),
];
export const nhomLichThi = <H>(tt: (h: H) => string): NhomTich<H>[] => [{ k: 'tt', nhan: t('Trạng thái'), muc: [
  { k: 'da-chot', nhan: t('Đã chốt') }, { k: 'chua-chot', nhan: t('Chưa chốt ngày') }, { k: 'chua-lich', nhan: t('Chưa có lịch') }, { k: 'cho-kq', nhan: t('Thi xong, chờ KQ') }, { k: 'co-kq', nhan: t('Có KQ') },
].map((m) => ({ ...m, co: (h: H) => tt(h) === m.k })) }];
