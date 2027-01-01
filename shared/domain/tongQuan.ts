/**
 * LUẬT THUẦN CỦA TỔNG QUAN (PR-Pa, đặc tả 2026-09-22-ux-toan-web-truoc-deploy-design §3.2, §3.10).
 *
 * Nằm ở `shared` để harness máy chủ kiểm được (web không có bộ kiểm thử) và để máy chủ lẫn giao diện đọc CÙNG một bảng:
 * chương trình đang chọn, 4 nhóm việc của GV, thứ tự dòng Cần xử lý, luật chọn Điểm đáng chú ý.
 * Không có con số nào được tính ở đây — số luôn đến từ `metricSet` (hợp đồng số liệu luật 1).
 */
import { kyGhiKetQua, type DeadlineKind } from './display.ts';
import { mucHan, soHanGio } from './hienThiNgay.ts';
import { dich, t } from '../i18n/index.ts';
import { mondayOfDate, type PaKy } from './week.ts';
import { tenHop } from './sos.ts';
import { KHOA_CHAM_SPEAKING, gopViecTheoLop, khoaDemCu, laChaSos, laCuaDong, laViecChamCheo, laViecLichMt, longViecConSos, soSanhDongViec, soSanhHanLop, type ViecGopDuoc } from './gopViec.ts';

// ------------------------------------------------------------------ chương trình
/* PR-Pb2-a (Q31-1, T60): chỉ còn hai khung, FT trước. Nút "Cả hai" đã bỏ — khối không theo kỹ năng gộp bằng `null`. */
export const CHUONG_TRINH = ['ft', 'thuong'] as const;
export type ChuongTrinh = (typeof CHUONG_TRINH)[number];
export const CHUONG_TRINH_LABEL: Record<ChuongTrinh, string> = { ft: 'Fast Track', thuong: t('Lớp thường') };

/** Q31-1: tham số `ct` vắng / lạ / giá trị của link cũ (đã bỏ "Cả hai") → `macDinh` (Quản lý: FT). */
export function chuongTrinhTuThamSo(s: string | null | undefined, macDinh: ChuongTrinh = 'ft'): ChuongTrinh {
  return s === 'thuong' || s === 'ft' ? s : macDinh;
}
/** Khối gộp (Ý thức, lịch, hồ sơ GV): `ct` hợp lệ → lọc, vắng / lạ → `null` = không lọc khung. */
export function ctTuyChon(s: string | null | undefined): ChuongTrinh | null {
  return s === 'thuong' || s === 'ft' ? s : null;
}
/** Chuỗi gắn vào URL; `null` (khối gộp) → rỗng. */
export const thamSoCt = (ct: ChuongTrinh | null, dau: '?' | '&' = '&'): string => (ct ? `${dau}ct=${ct}` : '');

// ------------------------------------------------------------------ 4 nhóm việc của GV (§3.2)
/* CV-M1 (N93, N108 ①, N109 ⑥): một bộ nhóm cho MỌI vai (cả TVV). Đợt 39a-1 (N495 ⑫): còn BỐN — việc chấm nằm trong Học thuật (`laViecCham` khi cần riêng việc chấm). */
export const NHOM_VIEC = ['case-hoc-thuat', 'y-thuc', 'ho-so', 'van-hanh'] as const;
export type NhomViec = (typeof NHOM_VIEC)[number];
export const NHOM_VIEC_LABEL: Record<NhomViec, string> = {
  'case-hoc-thuat': t('Học thuật'), 'y-thuc': t('Ý thức & PH'), 'ho-so': t('Hồ sơ & lộ trình'), 'van-hanh': t('Vận hành'),
};
/** CV-M1: nhóm của LOẠI việc = nhóm của mục mặc định của loại (`MUC_CUA_LOAI` → `NHOM_CUA_MUC`) — một bảng. Loại lạ → Vận hành. */
export function nhomViecCua(loai: string): NhomViec { return NHOM_CUA_MUC[MUC_CUA_LOAI[loai] ?? 'khac']; }
/** Tab mở từ link `?loai=`: họp nằm ở hai tab (SOS ở Học thuật, vi phạm ở Ý thức & PH) nên mở "Mọi việc"; loại khác mở tab chứa nó. */
export const tabCuaLoai = (loai: string): NhomViec | 'tat-ca' => (loai.startsWith('meeting_') ? 'tat-ca' : nhomViecCua(loai));
/** Nhóm của MỘT việc = nhóm của mục của nó (`tabCuaViec`); mọi số đếm theo nhóm đi qua đây (một nguồn với tab). */
export const nhomCuaViec = (it: { group: string; key?: string; hangMuc?: string | null }): NhomViec => tabCuaViec({ ...it, key: it.key ?? '' }) as NhomViec;

/**
 * S11 (chủ SP 05/11, mockup `thiet-ke/v12/cong-viec.html` bảng D — thay SV-SO1 "Nhập điểm = số kỹ năng"): ĐƠN VỊ ĐẾM = MỘT DÒNG VIỆC NHÌN THẤY.
 * Nhận DÒNG hiển thị (`dong` sau `gopViecTheoLop`, chưa mở `con`): dòng gộp "Cả lớp" = 1 (không nhân kỹ năng × em); dòng gộp mà mọi việc là của MỘT em
 * được vẽ thành từng việc dưới tên em (`xepTheoEm`) nên đếm từng việc. Bài Speaking chấm chéo không là việc của ai (T03) → không đếm.
 * MỌI số việc (badge, Công việc, Tổng quan, hồ sơ GV / lớp) đi qua hàm này — cùng số mọi nơi. `canLamNgay` = quá hạn + gần hạn (N148 — badge, chuông, ô "Của tôi").
 */
export type DongDem = { key: string; studentId: number | null; urgency: string; con?: readonly DongDem[] | null; /** Đợt 25d: dòng "n HV" chỉ để nhìn. */ gopHien?: true;
  /** Dòng SOS ở màn nhìn việc của nhiều người (`locNhieuNguoi`): việc con của ai cũng đếm. */ nhieuNguoi?: true };
export const dongNhinThay = <T extends DongDem>(ds: readonly T[]): T[] =>
  ds.flatMap((d) => (d.con?.length && !laChaSos(d as { key?: unknown }) && d.con.every((c) => c.studentId !== null && c.studentId === d.con![0].studentId) ? (d.con as T[]) : [d]));   // YT-3: việc chính SOS giữ dòng
/**
 * ĐƠN VỊ ĐẾM — MỘT hàm cho badge menu, đầu trang / tab / đầu mục Công việc, chuông, hồ sơ GV (PTA 02/12 "gộp hiển thị không đổi số", giữ S11).
 * Dòng thường = 1. Dòng gộp: chia việc con theo `khoaDemCu` — nhóm của nhiều HV = 1 (như dòng gộp cũ "Cả lớp"), nhóm của MỘT HV = từng việc (như `dongNhinThay`),
 * việc trước đây đứng một dòng = 1 mỗi việc. Mỗi đơn vị đại diện bằng việc gấp nhất (quá hạn / hôm nay như dòng cũ). Không chạm hiển thị.
 */
const MOT_DONG_MOT_HV = new Set(['ghi_ket_qua_pa', 'xac_nhan_pa']);
const MUC_PA = new Set(['no_plan', 'xac_nhan_pa', 'ghi_ket_qua_pa']);
type DongDemDu = DongDem & { due?: string | null } & Partial<Parameters<typeof khoaDemCu>[0]>;
const chuDong = (x: unknown): number | null => (x as { ownerId?: number | null }).ownerId ?? null;
const laChonBuoc = (d: object): boolean => !!(d as { chonBuoc?: unknown }).chonBuoc;
export function donViDem<T extends DongDem>(ds: readonly T[]): T[] {
  const nang = (u: string) => (u === 'overdue' ? 0 : u === 'today' ? 1 : 2);
  return ds.flatMap((d) => {
    if (d.con?.length && d.gopHien) return (d.con as readonly T[]).flatMap((c) => (laChaSos(c) ? donViDem([c]) : [c]));   // Đợt 25d (N409): dòng "n HV" chỉ để nhìn — đếm từng việc như khi chưa chung dòng
    if (!d.con?.length) return [d];
    /* N583 (thay cách đếm của N139): việc chính SOS và việc con là hai việc riêng — dòng vẫn MỘT, đếm việc chính + việc con CÙNG người giữ. Việc con của người khác
       đếm ở danh sách của người đó, và ở màn nhìn nhiều người (`nhieuNguoi`). "Chọn bước SOS": việc con cùng người giữ chính là việc chọn, đếm một. */
    if (laChaSos(d)) {
      const con = d.con.filter((c) => (chuDong(c) === chuDong(d) ? !laChonBuoc(d) : !!d.nhieuNguoi));
      return con.length ? [{ ...d, con: undefined }, ...(con as T[])] : [d];
    }
    /* N269 ⑤ (chủ SP 18/12): dòng gộp của mục Phương án / Kết quả PA = MỘT — số đầu nhóm = số dòng đang hiện (như N266), không đếm theo việc (CV-M1). */
    if ((d.con as unknown as DongDemDu[]).every((c) => MUC_PA.has(c.group ?? ''))) return [[...d.con].sort((a, b) => nang(a.urgency) - nang(b.urgency) || ((a as DongDemDu).due ?? '9999').localeCompare((b as DongDemDu).due ?? '9999'))[0] as unknown as T];
    const nhom = new Map<string, T[]>();
    (d.con as unknown as DongDemDu[]).forEach((c, i) => { const k = khoaDemCu(c as never) ?? `#${i}`; nhom.set(k, [...(nhom.get(k) ?? []), c as unknown as T]); });
    /* N266 (PTA 17/12): Kết quả PA / Phương án một dòng một việc — HV có nhiều PA (nhiều kỳ / kỹ năng) vẫn MỘT dòng, đếm MỘT (không tách theo việc như nhóm một HV khác). */
    return [...nhom.values()].flatMap((g) => (g.every((c) => c.studentId !== null && c.studentId === g[0].studentId) && !MOT_DONG_MOT_HV.has((g[0] as DongDemDu).group ?? '') ? g
      : [[...g].sort((a, b) => nang(a.urgency) - nang(b.urgency) || ((a as DongDemDu).due ?? '9999').localeCompare((b as DongDemDu).due ?? '9999'))[0]]));
  });
}

/**
 * Danh sách việc của NHIỀU NGƯỜI ("Tất cả", "Của GV", khối Công việc của lớp, bảng Người quá hạn): dòng SOS đếm việc chính và mọi việc con khớp `khop`, mỗi việc một lần.
 * Việc chính không khớp thì từng việc con khớp đứng riêng một dòng (như `dongCuaToi`).
 */
export const locNhieuNguoi = <T extends DongDem>(ds: readonly T[], khop: (x: T) => boolean = () => true): T[] => ds.flatMap((d) => {
  if (!laChaSos(d) || !d.con?.length) return khop(d) ? [d] : [];
  const con = (d.con as readonly T[]).filter(khop);
  return khop(d) ? [{ ...d, con, nhieuNguoi: true }] : con.filter((c) => !laChonBuoc(d) || chuDong(c) !== chuDong(d));
});
/** Việc quản lý riêng của Head / GĐCN / Quản trị (`ownerQl`): không đếm ở bảng Người quá hạn và "Của GV". N583: bước SOS, meeting của họ thì đếm. */
const BUOC_TUYEN = new Set(['phoi_hop_sos', 'meeting_xep_lich', 'meeting_ket_qua']);
export const laViecQlRieng = (x: { ownerQl?: boolean; group?: string }): boolean => !!x.ownerQl && !BUOC_TUYEN.has(x.group ?? '');

/** Mức để XẾP CHỖ một dòng (mục "Quá hạn", lọc nhanh): dòng SOS lấy việc gấp nhất trong các việc nó đếm (N583) — việc con trễ không hiện dòng riêng (N139) nên phải tìm được qua dòng này. */
export const mucDong = (x: { key?: string; urgency: string }): string => {
  if (!laChaSos(x)) return x.urgency;
  const u = donViDem([x as unknown as DongDem]).map((y) => y.urgency);
  return ['overdue', 'today'].find((m) => u.includes(m)) ?? x.urgency;
};
/** Hạn GHI ở ô Hạn: màn nhiều người, dòng SOS nằm ở Quá hạn vì việc con trễ (việc chính chưa trễ) → hạn của việc con trễ sớm nhất. Chỗ khác: hạn của chính việc. */
export const hanHien = (x: object): { due?: string | null; gio?: string | null } => {
  const it = x as DongDemDu & { gio?: string | null }, han = { due: it.due, gio: it.gio };
  if (!it.nhieuNguoi || it.urgency === 'overdue') return han;
  const tre = (donViDem([it]) as (typeof it)[]).filter((y) => y.urgency === 'overdue' && y.due)
    .sort((a, b) => a.due!.localeCompare(b.due!) || (a.gio ?? '99').localeCompare(b.gio ?? '99'))[0];
  return tre ? { due: tre.due, gio: tre.gio } : han;
};
/** Dòng hiện ở Quá hạn: việc trễ, hoặc dòng SOS ghi hạn việc con trễ (`hanHien`) — để thứ tự dòng theo đúng ô Hạn. */
export const treHien = (x: { key?: string; urgency: string; nhieuNguoi?: true }): boolean => x.urgency === 'overdue' || (!!x.nhieuNguoi && mucDong(x) === 'overdue');

/**
 * AUDIT-1611 gói 13 (Turso — hồ sơ lớp của GV): việc CỦA TÔI ở MỘT lớp dựng từ `dong` của `/my-work` web ĐÃ NẠP (badge menu) — cùng tập
 * `viecTheoEmCuaLop(chiToi)` của máy chủ cho GV (`mine`; việc của em gắn lớp này + việc cấp lớp, bỏ "Chốt lộ trình"), khỏi gọi `viec-theo-em` (~35–39 câu).
 * `dongToi` giữ `con` (như máy chủ, AUDIT-1611 P1-01). Việc của em không gắn lớp (`classId` null) không vào — máy chủ cũng chỉ lấy khi em đang học lớp.
 */
export function viecLopTuDong<T extends ViecGopDuoc & { mine: boolean; con?: readonly T[] | null }>(dong: readonly T[], classId: number, nhan: (g: string) => string):
  { cuaToi: T[]; dongToi: T[] } {
  const hang = (it: T) => ({ overdue: 0, today: 1, normal: 2 })[it.urgency] ?? 2;
  const toi = dong.flatMap((d) => laCuaDong(d)).filter((it) => it.mine && it.classId === classId && !laViecChamCheo(it)
    && !(it.studentId === null && it.group === 'chot_len_ft'))
    .sort((a, b) => hang(a) - hang(b) || (a.due ?? '9').localeCompare(b.due ?? '9'));
  return { cuaToi: toi, dongToi: dongNhinThay(longViecConSos(gopViecTheoLop(toi, nhan) as T[])).filter((d) => !laViecChamCheo(d)) };
}
/**
 * N148 (chủ SP 06/12, Q08): việc GẦN HẠN (vàng) — chưa quá hạn, hạn trong mốc vàng ĐANG CÓ (`mucHan` 'sap': hôm nay → còn ≤ `HAN_GAN_NGAY` ngày, V22), cùng màu
 * ô hạn của dòng việc. Hạn tạm dừng ("Chờ GV sửa") không vàng (dòng hiện "tạm dừng"). Không có `homNay` → chỉ hạn hôm nay (như trước N148).
 */
export const laGanHan = (x: { urgency: string; due?: string | null; choGvSua?: boolean }, homNay = ''): boolean =>
  x.urgency !== 'overdue' && (x.urgency === 'today' || (!!homNay && !!x.due && !x.choGvSua && mucHan(x.due, homNay) === 'sap'));
/** `canLamNgay` = số chuông / badge Công việc / ô "Của tôi" = quá hạn + gần hạn (N148). `homNay` = số hạn đúng hôm nay. */
export type DemDongViec = { n: number; quaHan: number; homNay: number; ganHan: number; canLamNgay: number };
/** N234 PR-C: dòng Admin theo dõi Báo cáo PH (`bc_ph_dot`) — đếm vào số việc, KHÔNG vào quá hạn / gần hạn (Admin không làm thay GV được). */
export const laTheoDoiBc = (x: { key: string }): boolean => x.key.startsWith('bc-dot:');
/** Đợt 25 c7: dòng theo dõi đã qua hạn — đứng ở mục "Quá hạn" của Mọi việc, vẫn KHÔNG vào số quá hạn ở badge / đầu trang (N234). */
const theoDoiQuaHan = (x: { key: string; due?: string | null }, homNay: string): boolean => laTheoDoiBc(x) && !!x.due && x.due.slice(0, 10) < homNay;
/** Số quá hạn ở đầu một mục (`donViDem`): mục "Quá hạn" đếm cả dòng theo dõi đứng trong nó. */
export const quaHanMuc = (muc: string, ds: readonly { key: string; urgency: string; due?: string | null }[], homNay: string): number =>
  ds.filter((x) => x.urgency === 'overdue' || (muc === 'han-qua' && theoDoiQuaHan(x, homNay))).length;
/** Màu ô Hạn của một dòng việc: dòng chỉ theo dõi không đỏ / vàng (cùng luật đếm ở dưới). */
export const mucHanDong = (x: { key: string; due?: string | null; gio?: string | null }, homNay: string, gioNay?: string) => (laTheoDoiBc(x) ? 'xa' : mucHan(x.due ?? '', homNay, x.gio, gioNay));
/** PR-03 (K3-06): dòng "Duyệt hạn" của người giao (`mgmt-han:`) — quyết một đề nghị, không phải việc đang làm: không vào số việc / quá hạn / gần hạn (chuông riêng đã báo). */
export const laDuyetHanVh = (x: { key: string }): boolean => x.key.startsWith('mgmt-han:');
export function demDongViec(ds: readonly DongDem[], ngay = ''): DemDongViec {
  const la = donViDem(ds).filter((x) => !laViecChamCheo(x) && !laDuyetHanVh(x));
  const quaHan = la.filter((x) => x.urgency === 'overdue').length, homNay = la.filter((x) => x.urgency === 'today').length;
  const ganHan = la.filter((x) => laGanHan(x, ngay) && !laTheoDoiBc(x)).length;
  return { n: la.length, quaHan, homNay, ganHan, canLamNgay: quaHan + ganHan };
}

/** K2-14 (PR-20a): dòng `/my-work` có người giữ — để trừ việc vừa làm tại máy (badge menu, Nhắc việc) cùng `demDongViec`. */
export type DongViecToi = DongDem & { mine?: boolean; con?: readonly DongViecToi[] | null };
/** K2-14: bỏ việc vừa làm (khoá dòng hoặc việc con) khỏi dòng — dòng gộp chỉ giữ việc con còn lại; hết việc con thì bỏ dòng. */
export const boVuaLam = <T extends DongViecToi>(ds: readonly T[], an: ReadonlySet<string>): T[] => (!an.size ? ds as T[] : ds.flatMap((d) => {
  if (an.has(d.key)) return laChaSos(d) ? (d.con ?? []).filter((c) => !an.has(c.key)) as T[] : [];   // N583: xong việc chính trước, việc con còn mở vẫn là việc
  if (!d.con?.length) return [d];
  const con = d.con.filter((c) => !an.has(c.key));
  return !con.length ? [] : con.length === d.con.length ? [d] : [{ ...d, con }];
}));

/**
 * Đợt 80a câu 4: hồ sơ HV vừa tải lại, so khoá "việc của bạn" trước và sau (cùng khoá `/my-work`). `xong` = khoá trừ ngay ở bản `/my-work` đang giữ · `lai` = khoá trả lại (Hoàn tác) ·
 * `tai` = máy không tự tính được (việc mới, hoặc dòng chung của nhiều HV) nên phải tải bản mới.
 */
export function doiViecHoSo(hv: number, cu: readonly string[], nay: readonly string[], ban: readonly DongViecToi[], an: ReadonlySet<string>): { xong: string[]; lai: string[]; tai: boolean } {
  const co = new Map(ban.flatMap((d) => [...(d.con ?? []), d]).map((d) => [d.key, d.studentId]));
  const mat = cu.filter((k) => !nay.includes(k) && co.has(k)), them = nay.filter((k) => !cu.includes(k));
  return { xong: mat.filter((k) => co.get(k) === hv), lai: them.filter((k) => an.has(k)), tai: mat.some((k) => co.get(k) !== hv) || them.some((k) => !co.has(k)) };
}

/** Loại hạn của từng loại việc — để dòng việc hiện hạn qua `<Han>` (G-10). Loại không có ở đây: hạn là ngày trơn. */
export const LOAI_HAN_CUA_VIEC: Partial<Record<string, DeadlineKind>> = {
  cause: 'xac-minh-sos', ghi_nhan_xet: 'xac-minh-sos', xac_nhan_pa: 'xac-minh-sos', mini_test: 'mini-test', no_plan: 'lap-pa', ghi_ket_qua_pa: 'cap-nhat-pa', score: 'nhap-diem',
  yt_xu_ly: 'xu-ly-vi-pham', yt_thuc_hien: 'xu-ly-vi-pham',
  ban_giao: 'viec-van-hanh', mgmt: 'viec-van-hanh', chot_len_ft: 'chot-len-ft', phoi_hop_sos: 'phoi-hop',
  thi_that: 'sau-thi', buoc_tiep: 'sau-thi',   // OV-13q
};

/**
 * UI-CV-TVV (mockup `thiet-ke/v5/tvv.html`): Công việc của TVV chia theo VIỆC của TVV, không theo 4 nhóm GV — Trao đổi với PH · Sau thi (KQ thi thật → bước tiếp) ·
 * Chốt ngày thi · Bổ sung hồ sơ. `missing_data` của TVV chỉ có Chốt ngày thi (máy chủ `NHOM_VIEC_TVV`).
 */
export const NHOM_CV_TVV = ['bao-ph', 'sau-thi', 'chot-ngay-thi', 'bo-sung', 'van-hanh'] as const;
export type NhomViecTvv = (typeof NHOM_CV_TVV)[number];
export const NHOM_CV_TVV_LABEL: Record<NhomViecTvv, string> = {
  'bao-ph': t('Trao đổi với PH'), 'sau-thi': t('Sau thi'), 'chot-ngay-thi': t('Chốt ngày thi'), 'bo-sung': t('Bổ sung hồ sơ'), 'van-hanh': t('Vận hành'),
};
/* PTA rà #1956: việc giao cho TVV từ nhóm Phối hợp / Vi phạm bị trả lại / Hỏi tình hình ở tab Trao đổi với PH (không rơi Vận hành). */
const NHOM_TVV_CUA_LOAI: Record<string, NhomViecTvv> = { phoi_hop: 'bao-ph', phoi_hop_sos: 'bao-ph', yt_tra_lai: 'bao-ph', yt_hoi_tinh_hinh: 'bao-ph', bao_ph_yt: 'bao-ph', phoi_hop_tvv: 'bao-ph', meeting_xep_lich: 'bao-ph', meeting_ket_qua: 'bao-ph', thi_that: 'sau-thi', buoc_tiep: 'sau-thi', missing_data: 'chot-ngay-thi', bo_sung_ho_so: 'bo-sung' };
/** A2-05 = B3-02 (AUDIT-2111, N62): việc Vận hành được giao (không hạng mục / hạng mục ngoài 4 tab TVV) → tab "Vận hành" như GV, không rơi "Bổ sung hồ sơ". */
export const nhomViecTvvCua = (loai: string): NhomViecTvv => NHOM_TVV_CUA_LOAI[loai] ?? 'van-hanh';

/** KHAN (N84): dòng đang Khẩn cấp — dòng gộp khẩn khi có việc khẩn bên trong. Việc con của việc khẩn (`chaKhan`) KHÔNG tính. */
export const laKhan = (it: { khan?: boolean; con?: readonly { khan?: boolean }[] | null }): boolean => !!it.khan || !!it.con?.some((c) => c.khan);
/** KHAN (N84): khoá dòng Công việc → việc giao (`loai`, id) — cùng khoá `dongViecGiao` / dòng theo luật cùng loại; việc khung theo `khungViec`. Máy chủ + web dùng chung (KC-1). */
const KHOA_GIAO: readonly [RegExp, string][] = [[/^mgmt:(\d+)$/, 'van_hanh'], [/^bao-ph:(\d+)$/, 'bao_ph'], [/^nhan_tin:(\d+)$/, 'nhan_tin'],
  [/^yt_tra_lai:(\d+)$/, 'tra_lai'], [/^phoi_hop_viec:(\d+)$/, 'phoi_hop'], [/^yt_xu_ly:(\d+)$/, 'xu_ly'], [/^yt_thuc_hien:(\d+)$/, 'da_thuc_hien'],
  [/^yt_hoi_tinh_hinh:(\d+)$/, 'tinh_hinh'], [/^meeting_(?:xep_lich|ket_qua):(\d+)$/, 'meeting']];
export const giaoCuaDong = (it: { key: string; khungViec?: { loai: string; id: number | null } | null }): [string, number] | null => {
  if (it.khungViec?.id) return [it.khungViec.loai, it.khungViec.id];
  for (const [re, loai] of KHOA_GIAO) { const m = re.exec(it.key); if (m) return [loai, Number(m[1])]; }
  return null;
};
/** TB3 B2 (PTA rà 14/12): đảo `KHOA_GIAO` — (loại, id) → khoá dòng Công việc của người PHỤ TRÁCH (`mgmt:5`); Meeting (khoá theo phần) + việc khung → null. */
export const khoaDongGiao = (loai: string, id: number): string | null => {
  const re = KHOA_GIAO.find(([r, l]) => l === loai && !r.source.includes('(?:'))?.[0];
  return re ? `${re.source.slice(1, re.source.indexOf('('))}${id}` : null;
};
/**
 * KC-1b (rà bảo mật #2558): khoá CỜ Khẩn của việc theo luật = khoá dòng bỏ phần ĐỔI THEO THỜI GIAN / NGƯỜI — `|q` (dòng chấm vừa quá hạn) và `|u{người}` (đổi người chấm):
 * cờ không mất khi việc quá hạn hay đổi người giữ. Cờ còn lưu kèm HẠN lúc bật (`viec_khan_dong.han`) — việc xong rồi phát sinh lại (khoá theo lớp: `kyvong:`,
 * `chotft:`…) với hạn khác thì cờ cũ không sống lại. `support:<Case>:<lần>` (Thêm PA lần sau, đã xong) = `support:<Case>` lúc còn mở.
 */
export const khoaCoKhan = (key: string): string => key.replace(/^(support:\d+):\d+$/, '$1').replace(/\|q(?=\||$)/, '').replace(/\|u\d+(?=\||$)/, '');
export type ViecGom = { group: string; urgency: 'overdue' | 'today' | 'normal'; due: string | null; /** N326: giờ của hạn. */ gio?: string | null; key?: string; hangMuc?: string | null;
  /** KHAN (N84): việc Khẩn cấp lên đầu mục (`laKhan`). */ khan?: boolean; con?: readonly { khan?: boolean }[] | null };
export type NhomViecXem<T> = {
  key: NhomViec | NhomViecTvv; label: string; items: T[];
  /** Số việc — mọi số đếm từ `items` (PR-VAI-a: không còn dòng nhắc mềm cộng tay). */
  n: number; quaHan: number; homNay: number;
  /** Nhóm có việc quá hạn tự mở (§3.2). PR-YT4: Ý thức có hạn thật nên cũng tự mở khi quá hạn (bỏ luật W02). */
  moSan: boolean;
};
export function gomNhomViec<T extends ViecGom>(items: T[], tvv = false): NhomViecXem<T>[] {
  const w = (u: ViecGom['urgency']) => (u === 'overdue' ? 0 : u === 'today' ? 1 : 2);
  const cua = (i: ViecGom): string => (tvv ? nhomViecTvvCua(i.group) : nhomCuaViec(i));
  const nhan = (k: string) => (tvv ? NHOM_CV_TVV_LABEL[k as NhomViecTvv] : NHOM_VIEC_LABEL[k as NhomViec]);
  return (tvv ? NHOM_CV_TVV : NHOM_VIEC).map((key) => {
    const list = items.filter((i) => cua(i) === key)
      /* OV-14c: việc "Chấm Speaking · n bài" của GV Speaking đứng đầu nhóm (chủ SP 18/10). */
      .sort((a, b) => Number(b.key === KHOA_CHAM_SPEAKING) - Number(a.key === KHOA_CHAM_SPEAKING)
        || w(a.urgency) - w(b.urgency) || soHanGio(a.due, a.gio, b.due, b.gio));
    const quaHan = list.filter((i) => i.urgency === 'overdue').length;
    return {
      key, label: nhan(key), items: list,
      n: list.length,
      quaHan, homNay: list.filter((i) => i.urgency === 'today').length,
      moSan: quaHan > 0,
    };
  }).filter((g) => g.n > 0);
}

// ------------------------------------------------------------------ CV-TAB → CV-M1: tab = nhóm (`NHOM_VIEC`), mọi vai cùng một bộ
/** CV-M1 (N108 ⑦, chủ SP 01/12): Đang theo dõi + Chờ duyệt là hai ô cuối do web thêm; Speaking / Xếp lịch họp / Nhận thông tin… là MỤC, không còn tab riêng. */
export const TAB_CV = NHOM_VIEC;
export const tabCuaViec = (it: { group: string; key: string; kind?: string | null; hangMuc?: string | null; nhomChuyenLop?: unknown }): string => NHOM_CUA_MUC[mucSanCua(it)];
export const nhanTabCv = (k: string): string => NHOM_VIEC_LABEL[k as NhomViec] ?? k;
/** CV-M1: link cũ (`?nhom=cham-cheo`, chuông / hướng dẫn trước CV-M1) → nhóm mới chứa mục đó. Khoá lạ giữ nguyên (web tự về tab mặc định). */
const TAB_CU: Record<string, NhomViec> = {
  'cham-diem': 'case-hoc-thuat', 'cham-cheo': 'case-hoc-thuat', mock: 'case-hoc-thuat', pf: 'case-hoc-thuat', cp: 'case-hoc-thuat',
  'xep-lich': 'case-hoc-thuat', 'kq-meeting': 'case-hoc-thuat', 'phoi-hop': 'case-hoc-thuat', 'tinh-hinh': 'case-hoc-thuat', 'ky-vong': 'case-hoc-thuat',
  'nhan-tin': 'ho-so', 'bao-ph': 'y-thuc', 'sau-thi': 'ho-so', 'chot-ngay-thi': 'ho-so', 'bo-sung': 'ho-so',
};
export const tabTuThamSo = (k: string): string => TAB_CU[k] ?? k;

/**
 * MỤC trong nhóm (CV-M1 — N106, N108, N109 ⑥, mockup v30 mục 3 + 13 + 14): thứ tự `MUC_CV`, mục rỗng ẩn; mỗi mục thuộc MỘT nhóm (`NHOM_CUA_MUC`).
 * Loại lạ → "Khác" (không bao giờ mất việc). N427: mỗi hạng mục lớn có một "Khác" ở cuối; việc tay không hạng mục → Vận hành › Khác;
 * việc tay ở mục tự thêm → mục `nhom:<id>` (không có trong bảng này, vị trí ở `thuTuMuc`).
 */
export const MUC_CV = [
  ['cham-test', t('Chấm Test'), 'case-hoc-thuat'], ['cham-cheo', t('Speaking chung'), 'case-hoc-thuat'],
  ['nhan-case', t('Nhận Case'), 'case-hoc-thuat'], ['mo-ta', t('Mô tả Case'), 'case-hoc-thuat'], ['pa', t('Phương án'), 'case-hoc-thuat'], ['kq-pa', t('Kết quả PA'), 'case-hoc-thuat'],
  ['phoi-hop', t('Phối hợp SOS'), 'case-hoc-thuat'], ['tinh-hinh', t('Tình hình học tập'), 'case-hoc-thuat'], ['ky-vong', t('Xét kỳ vọng sau lên FT'), 'case-hoc-thuat'],
  ['khac-case', t('Khác'), 'case-hoc-thuat'],
  ['vi-pham', t('Vi phạm'), 'y-thuc'], ['bao-ph', t('Trao đổi với PH'), 'y-thuc'], ['khac-yt', t('Khác'), 'y-thuc'],
  /* RC15 (PR-35): mục "Lộ trình" = việc QL "Chốt lộ trình · lớp" + tuyến Lộ trình mới (GVCN / BPXL nhận thông tin — `HANG_MUC` PTA 09/12); tên cũ "Chốt lộ trình" đọc như việc của Head. */
  ['chuyen-lop', t('Chuyển lớp'), 'ho-so'], ['lo-trinh', t('Lộ trình'), 'ho-so'], ['thi-that', t('Thi thật'), 'ho-so'],
  /* Đợt 8 · Việc 4 (chủ SP 23/12, K6 một việc một tên): "MT sau ngày thi" mục riêng — cùng tên với dòng gộp, đầu panel, chuông giao việc. */
  ['lich-mt', t('Lịch MT'), 'ho-so'], ['mt-thi', t('MT sau ngày thi'), 'ho-so'], ['bo-sung', t('Bổ sung hồ sơ'), 'ho-so'], ['phan-cong', t('Phân công'), 'ho-so'],
  ['khac-hs', t('Khác'), 'ho-so'],
  ['bc-ph', t('Báo cáo PH'), 'van-hanh'], ['khac', t('Khác'), 'van-hanh'],
] as const;
type MaMuc = (typeof MUC_CV)[number][0];
const NHOM_CUA_MUC = Object.fromEntries(MUC_CV.map(([k, , n]) => [k, n])) as Record<MaMuc, NhomViec>;
export const nhanMucCv = (k: string): string => MUC_CV.find(([m]) => m === k)?.[1] ?? k;
/** Hạng mục lớn của một mục nhỏ (`MUC_CV`). */
export const nhomCuaMucCv = (k: string): NhomViec | undefined => NHOM_CUA_MUC[k as MaMuc];
const MUC_CUA_LOAI: Record<string, MaMuc> = {
  score: 'cham-test',
  cause: 'mo-ta', ghi_nhan_xet: 'mo-ta', xem_nx_s: 'mo-ta',
  nhan_case: 'nhan-case',   // B3-07 (rà 16/12): Nhận Case (N140 PR-A2, bước của cả Case) là mục riêng, không nằm dưới "Mô tả Case"
  no_plan: 'pa', xac_nhan_pa: 'pa',
  ghi_ket_qua_pa: 'kq-pa', mini_test: 'kq-pa',   // N106: Mini Test là một dạng kết quả PA
  yt_xu_ly: 'vi-pham', yt_thuc_hien: 'vi-pham', khai_bac: 'vi-pham', yt_tra_lai: 'vi-pham',
  phoi_hop_sos: 'phoi-hop', meeting_xep_lich: 'phoi-hop', meeting_ket_qua: 'phoi-hop',
  bao_ph_yt: 'bao-ph', phoi_hop: 'bao-ph', phoi_hop_tvv: 'bao-ph', yt_hoi_tinh_hinh: 'tinh-hinh',
  ban_giao: 'chuyen-lop', nhan_tin: 'chuyen-lop',
  chot_len_ft: 'lo-trinh', ky_vong_dau_ra: 'ky-vong', thi_that: 'thi-that', buoc_tiep: 'thi-that',
  missing_data: 'lich-mt', bo_sung_ho_so: 'bo-sung', no_owner: 'phan-cong',
  bao_cao_ph: 'bc-ph', bc_ph_dot: 'bc-ph', mgmt: 'khac',
};
/**
 * VH-1b (N62; N108 ⑥): HẠNG MỤC của việc tay = mọi mục đang có (`MUC_CV`), trừ mục chỉ máy sinh (Speaking chung, Lịch MT…) và "Khác" của Vận hành
 * (N427: lưu `hang_muc` NULL). Máy chủ kiểm khoá bằng danh sách này.
 */
export const HANG_MUC_CV: readonly (readonly [string, string])[] = MUC_CV
  .filter(([k]) => !['khac', 'cham-cheo', 'lich-mt', 'mt-thi', 'nhan-case'].includes(k)).map(([k, ten]) => [k, ten] as const);
/** Khoá hạng mục trước CV-M1 (việc tay đã lưu, web cũ gửi) → mục mới chứa nó. */
const HANG_MUC_CU: Record<string, string> = {
  mock: 'cham-test', pf: 'cham-test', cp: 'cham-test', 'khac-cham': 'khac-case',   // Đợt 39a-1
  'bao-ph-test': 'bao-ph', 'tra-lai': 'vi-pham', 'xep-lich': 'phoi-hop', 'kq-meeting': 'phoi-hop', 'nhan-tin': 'chuyen-lop', 'ban-giao': 'chuyen-lop',
  'sau-thi': 'thi-that', thieu: 'bo-sung', 'chot-ngay': 'bo-sung',
};
export const chuanHangMuc = (k: string): string => HANG_MUC_CU[k] ?? k;
export const laHangMucCv = (k: unknown): k is string => typeof k === 'string' && HANG_MUC_CV.some(([m]) => m === chuanHangMuc(k));

/** N427: hạng mục lớn của một `hang_muc` đã lưu (việc hoặc mục tự thêm); không có = Vận hành. */
export const lonCuaHangMuc = (hm: string | null | undefined): NhomViec => (hm && nhomCuaMucCv(chuanHangMuc(hm))) || 'van-hanh';
/** N427: chỗ một việc tay nằm, đủ hai phần "hạng mục lớn · mục nhỏ" — chip, đầu panel, lịch sử. */
export const tenNoi = (hm: string | null | undefined, tenNhom: string | null | undefined): string => `${nhanTabCv(lonCuaHangMuc(hm))} · ${tenNoiNho(hm, tenNhom)}`;
export const tenNoiNho = (hm: string | null | undefined, tenNhom: string | null | undefined): string => dich(tenNhom || nhanMucCv(hm ? chuanHangMuc(hm) : 'khac'));
/** N427: `hang_muc` của mục "Khác" = của mục tự thêm trong hạng mục lớn đó (Vận hành: null). */
export const khacCua = (lon: NhomViec): string | null => HANG_MUC_CV.find(([k]) => k.startsWith('khac-') && nhomCuaMucCv(k) === lon)?.[0] ?? null;
/** N427: MỤC NHỎ chọn được của một hạng mục lớn — có sẵn → tự thêm (dòng `task_groups`, đã sắp theo thứ tự) → Khác. Một danh sách cho hộp chọn và Quản trị.
 *  `hangMuc` = giá trị lưu ở việc; mục tự thêm giữ `hang_muc` của chính dòng đó (dòng cũ N226 gắn vào mục nhỏ, vd `vi-pham`). */
export type MucNho<N> = { khoa: string; ten: string; hangMuc: string | null; nhom: N | null };
export function mucNhoCua<N extends { id: number; ten: string; hangMuc: string | null }>(lon: NhomViec, nhom: readonly N[]): MucNho<N>[] {
  const khac = khacCua(lon);
  return [
    ...HANG_MUC_CV.filter(([k]) => k !== khac && nhomCuaMucCv(k) === lon).map(([k, ten]) => ({ khoa: k, ten, hangMuc: k, nhom: null })),
    ...nhom.filter((g) => lonCuaHangMuc(g.hangMuc) === lon).map((g) => ({ khoa: `nhom:${g.id}`, ten: g.ten, hangMuc: g.hangMuc, nhom: g })),
    { khoa: khac ?? 'khac', ten: t('Khác'), hangMuc: khac, nhom: null },
  ];
}

/**
 * CV-M1 (N109 ③ ⑦, N112, mockup v30 `GOP_MUC`): tên NGẮN của việc trên dòng danh sách — chỉ ở mục có nhiều loại việc; KHÔNG vai (vai chỉ ở bước Tuyến).
 * null = tên mục đã đủ (dòng chỉ còn HV + chi tiết).
 */
const TEN_NGAN: Record<string, string> = {
  yt_xu_ly: t('Xử lý'), yt_thuc_hien: t('Thực hiện xử lý'), yt_tra_lai: t('Sửa vi phạm'), khai_bac: t('Xác nhận cấp bậc vi phạm HV cũ'),   // K2-18 (rà 16/12): một tên với panel, chuông, hướng dẫn
  yt_hoi_tinh_hinh: t('Tình hình học tập'), ban_giao: t('Bàn giao'), nhan_tin: t('Nhận thông tin'),
};
/* RC08 · N246 (PTA rà #3047): việc chỉ có vi phạm chờ GVCN quyết — MỘT tên "Ghi nhận / Xử lý" ở dòng, đầu panel, bước Tuyến, nút tab lớp / hồ sơ (dấu: `actionLabel`). */
export const TEN_GHI_NHAN_XU_LY = t('Ghi nhận / Xử lý');
/* Đợt 36c: việc báo PH của HV chưa có TVV do Head giữ — Head chỉ gán TVV (dấu: `actionLabel`, `viecBaoPhCuaToi`). */
export const TEN_GAN_TVV = 'Gán TVV';
export const tenNganViec = (it: { group: string; key: string; nhomChuyenLop?: unknown; actionLabel?: string; xuLyId?: number }): string | null =>
  (it.group === 'yt_xu_ly' && it.actionLabel === 'Ghi nhận / Xử lý' ? TEN_GHI_NHAN_XU_LY : null)
  ?? ((it.group === 'bao_ph_yt' || it.group === 'phoi_hop_tvv') && it.actionLabel === TEN_GAN_TVV ? t('Gán TVV') : null)
  ?? (it.group.startsWith('meeting_') ? tenHop(it.group === 'meeting_xep_lich' ? 'xep_lich' : 'ket_qua', !!it.xuLyId) : null)
  ?? TEN_NGAN[it.group] ?? (it.group === 'bao_ph_yt' && it.nhomChuyenLop ? t('Trao đổi với PH') : null);

type ViecCoMuc = { group: string; key: string; kind?: string | null; hangMuc?: string | null; nhomChuyenLop?: unknown; xuLyId?: number; gopHien?: true; con?: readonly unknown[] | null;
  /** N427: mục tự thêm của việc tay. */ nhomViec?: { id: number; ten: string; thuTu: number } | null };
/** Mã mục của một việc (`MUC_CV`; việc tay ở mục tự thêm: `nhom:<id>`) — MỘT nguồn cho mục và gộp dòng (`khoaGopCua`). */
export function mucCuaViec(it: ViecCoMuc): MaMuc | `nhom:${number}` {
  if (it.gopHien && it.con?.length) return mucCuaViec(it.con[0] as ViecCoMuc);   // Đợt 25d: dòng "n HV" theo mục của việc trong nó
  return it.nhomViec ? `nhom:${it.nhomViec.id}` : mucSanCua(it);
}
/** Mục có sẵn trong `MUC_CV` — nhóm (`tabCuaViec`) đọc hàm này: mục tự thêm nằm ở nhóm của `hangMuc`. */
function mucSanCua(it: ViecCoMuc): MaMuc {
  if (it.gopHien && it.con?.length) return mucSanCua(it.con[0] as ViecCoMuc);
  /* VH-1b (N62): việc tay nằm trong mục của hạng mục (khoá cũ đổi sang mục mới). */
  if (it.hangMuc && laHangMucCv(it.hangMuc)) return chuanHangMuc(it.hangMuc) as MaMuc;
  if (laViecChamCheo(it)) return 'cham-cheo';
  if (laViecLichMt(it)) return 'mt-thi';
  if (it.group === 'bao_ph_yt' && it.nhomChuyenLop) return 'chuyen-lop';   // B6: Trao đổi với PH · Chuyển lớp
  if (it.xuLyId && it.group.startsWith('meeting_')) return 'vi-pham';   // N282: Meeting của lần xử lý vi phạm — không nằm dưới "Phối hợp SOS"
  return MUC_CUA_LOAI[it.group] ?? 'khac';
}
/* Đợt 39a-1: nhóm Học thuật nay gồm cả chấm, Case, SOS, tình hình, kỳ vọng — chỗ nào cần ĐÚNG việc chấm hoặc đúng "chấm + Case" (quyền, ẩn / hiện) hỏi hai hàm này,
   không so nhóm. Đọc `mucSanCua`: mục tự thêm theo hạng mục nó gắn vào. */
const MUC_CHAM: ReadonlySet<MaMuc> = new Set(['cham-test', 'cham-cheo']);
const MUC_CASE: ReadonlySet<MaMuc> = new Set(['nhan-case', 'mo-ta', 'pa', 'kq-pa', 'khac-case']);
/** Việc chấm (Chấm Test, Speaking chung). */
export const laViecCham = (it: ViecCoMuc): boolean => MUC_CHAM.has(mucSanCua(it));
/** Việc chấm hoặc Case, PA — KHÔNG gồm Phối hợp SOS, Tình hình học tập, Xét kỳ vọng. */
export const laViecHocThuat = (it: ViecCoMuc): boolean => laViecCham(it) || MUC_CASE.has(mucSanCua(it));
/** N539 ⑯: việc Case, PA, hoặc việc bất kì gắn một Case: Admin không xem của người khác. */
export const laViecCase = (it: ViecCoMuc & { caseId?: number | null }): boolean => it.caseId != null || MUC_CASE.has(mucSanCua(it));
/** Khối Ý thức ở trang lớp: Vi phạm, Trao đổi với PH + Phối hợp SOS, Tình hình học tập (hai mục này ở Công việc nằm dưới Học thuật). */
const MUC_YT_LOP: ReadonlySet<MaMuc> = new Set(['vi-pham', 'bao-ph', 'khac-yt', 'phoi-hop', 'tinh-hinh']);
export const laViecYThucLop = (it: ViecCoMuc): boolean => MUC_YT_LOP.has(mucSanCua(it));
/** Đợt 42b: trong các việc đó, việc thuộc tab "Tình hình học tập - SOS" (còn lại: tab Vi phạm). Meeting của lần xử lý vi phạm (N282, `xuLyId`) thuộc Vi phạm; Trao đổi với PH theo
 *  nguồn: Báo tình hình, SOS, Test, Meeting. MỘT hàm cho số trên tab và lọc "Việc của tôi" trong tab. */
const BAO_PH_TINH_HINH: ReadonlySet<string> = new Set(['tinh_hinh', 'sos', 'test', 'meeting']);
const NHOM_TINH_HINH: ReadonlySet<string> = new Set(['yt_hoi_tinh_hinh', 'phoi_hop_sos', 'phoi_hop', 'phoi_hop_tvv', 'meeting_xep_lich', 'meeting_ket_qua']);
export const laViecTinhHinhLop = (it: { group: string; xuLyId?: number | null; loaiBaoPh?: string }): boolean =>
  !it.xuLyId && (NHOM_TINH_HINH.has(it.group) || (it.group === 'bao_ph_yt' && BAO_PH_TINH_HINH.has(it.loaiBaoPh ?? '')));

/**
 * Dòng NHÌN THẤY của một tab (cùng luật `xepTheoEm` / `dongNhinThay`): dòng gộp mà mọi việc là của MỘT em tách thành từng việc, trừ dòng làm cả dòng
 * (`caDong`: Xác nhận PA cùng lúc, Nhập điểm theo tuần). Số trên badge / đầu mục đếm đúng các dòng này.
 */
export function dongTab<T extends { studentId: number | null; con?: readonly T[] | null }>(ds: readonly T[], caDong: (it: T) => boolean = () => false): T[] {
  /* YT-3 (N91): việc chính "SOS · {HV}" giữ dòng (việc con lồng dưới) dù mọi việc con cùng một HV — không làm phẳng như dòng gộp một em. */
  return ds.flatMap((it) => (it.con?.length && !caDong(it) && !laChaSos(it as { key?: unknown }) && it.con.every((c) => c.studentId !== null && c.studentId === it.con![0].studentId) ? [...it.con] : [it]));
}
export type MucTab<T> = { key: string; label: string; items: T[]; /** Số dòng quá hạn trong mục (đầu mục "n quá hạn"). */ quaHan: number };
/** Thứ tự mục của hai việc: theo `MUC_CV`; mục tự thêm ngay trước "Khác" của hạng mục lớn đó, giữa nhau theo `thuTu` rồi `id` (N427). */
const viTriMuc = (x: ViecCoMuc): [number, number, number] => {
  const m = mucCuaViec(x), tu = m.startsWith('nhom:') ? x.nhomViec : null;
  return [MUC_CV.findIndex(([k]) => k === (tu ? khacCua(lonCuaHangMuc(x.hangMuc)) ?? 'khac' : m)) - (tu ? 0.5 : 0), tu?.thuTu ?? 0, tu?.id ?? 0];
};
const thuTuMuc = (a: ViecCoMuc, b: ViecCoMuc): number => {
  const [x, y] = [viTriMuc(a), viTriMuc(b)];
  return x[0] - y[0] || x[1] - y[1] || x[2] - y[2];
};
/** Tên mục của một việc (mục tự thêm: tên người dùng đặt). */
export const tenMucCua = (it: ViecCoMuc): string => (it.nhomViec ? dich(it.nhomViec.ten) : nhanMucCv(mucCuaViec(it)));
const LA_KHAC = /^khac(?:-|$)/;
/**
 * Chia dòng theo mục (thứ tự `thuTuMuc`); trong mục theo `soSanhDongViec` (CV-M1, N109 ⑤: Khẩn → lớp → quá hạn → hạn).
 * N427: dòng của nhiều hạng mục lớn (Lưu trữ, tab gộp) thì "Khác" ghi kèm hạng mục lớn — không có hai đầu mục cùng tên.
 */
export function chiaMucTab<T extends ViecGom & ViecCoMuc & { classCode?: string | null; cn?: number | null }>(dong: readonly T[]): MucTab<T>[] {
  const theo = new Map<string, T[]>();
  for (const x of dong) { const m = mucCuaViec(x); (theo.get(m) ?? theo.set(m, []).get(m)!).push(x); }
  const nhieuLon = new Set([...theo.values()].map(([x]) => tabCuaViec(x))).size > 1;
  return [...theo].sort(([, [a]], [, [b]]) => thuTuMuc(a, b)).map(([key, ds]) => ({
    key, label: nhieuLon && LA_KHAC.test(key) ? `${nhanTabCv(tabCuaViec(ds[0]))} · ${tenMucCua(ds[0])}` : tenMucCua(ds[0]),
    items: ds.sort(soSanhDongViec), quaHan: ds.filter((x) => x.urgency === 'overdue').length,
  }));
}

/** N337: các khoảng hạn của "Mọi việc" + "Đang theo dõi" (thứ tự hiện). */
const KHOANG_HAN = [
  ['han-qua', t('Quá hạn')], ['han-hom-nay', t('Hôm nay')], ['han-tuan-nay', t('Tuần này')], ['han-tuan-sau', t('Tuần sau')], ['han-sau', t('Sau đó')], ['han-khong', t('Chưa có hạn')],
] as const;
/** Số tuần (thứ Hai → Chủ nhật) từ tuần chứa `moc` tới tuần chứa `ngay`; âm = trước. Nhận cả chuỗi có giờ. */
export const cachTuan = (ngay: string, moc: string): number =>
  Math.round((Date.parse(mondayOfDate(ngay.slice(0, 10))) - Date.parse(mondayOfDate(moc.slice(0, 10)))) / (7 * 86_400_000));
/** Khoảng hạn (`KHOANG_HAN`) của một dòng — mục ở "Mọi việc" và khoá chung dòng (`gopDeHien`). */
export const khoangHan = (x: { key: string; urgency: string; due?: string | null }, homNay: string): string => {
  if (mucDong(x) === 'overdue' || theoDoiQuaHan(x, homNay)) return 'han-qua';
  if (!x.due) return 'han-khong';
  if (x.due.slice(0, 10) <= homNay) return 'han-hom-nay';
  const n = cachTuan(x.due, homNay);
  return n === 0 ? 'han-tuan-nay' : n === 1 ? 'han-tuan-sau' : 'han-sau';
};
/** N337: chia dòng theo HẠN (cạnh `chiaMucTab` chia theo loại); trong khoảng theo `soSanhDongViec`. Hạn đã qua mà máy chủ không tính quá hạn → Hôm nay (không mất dòng). */
export function chiaMucHan<T extends ViecGom & { key: string; urgency: string; due?: string | null }>(dong: readonly T[], homNay: string): MucTab<T>[] {
  /* Đợt 16 (N374): cùng hạn, cùng lớp thì cùng loại việc đứng liền nhau — "Việc tiếp ›" đi hết HV của một loại mới sang loại khác. */
  const xep = (a: T, b: T) => soSanhHanLop(a, b) || ((a as { classCode?: string | null }).classCode ? thuTuMuc(a, b) : 0) || soSanhDongViec(a, b);
  return KHOANG_HAN.map(([key, label]) => {
    const items = dong.filter((x) => khoangHan(x, homNay) === key).sort(xep);
    return { key, label, items, quaHan: key === 'han-qua' ? items.length : 0 };
  }).filter((m) => m.items.length > 0);
}

/** N337: "Mọi việc" (và lọc Khẩn cấp) — theo hạn; Speaking chấm chéo không vào khoảng hạn (T18: không đếm), đứng riêng ở cuối. */
export const chiaMoiViec = <T extends ViecGom & { key: string; urgency: string; due?: string | null }>(dong: readonly T[], homNay: string): MucTab<T>[] =>
  [...chiaMucHan(dong.filter((x) => !laViecChamCheo(x)), homNay), ...chiaMucTab(dong.filter(laViecChamCheo))];
/** N337: "Mọi việc" lọc Đã hoàn thành — theo tuần hoàn thành, mới nhất trước. Việc vừa xong chưa có ngày = hôm nay. */
export function chiaTuanXong<T extends { xong?: string | null }>(dong: readonly T[], homNay: string): MucTab<T>[] {
  const ngay = (x: T) => x.xong ?? homNay;
  const ds = [...dong].sort((a, b) => ngay(b).localeCompare(ngay(a)));
  return ([['xong-tuan-nay', t('Tuần này'), (n) => n >= 0], ['xong-tuan-truoc', t('Tuần trước'), (n) => n === -1], ['xong-truoc', t('Trước đó'), (n) => n < -1]] as [string, string, (n: number) => boolean][])
    .map(([key, label, dung]) => ({ key, label, items: ds.filter((x) => dung(cachTuan(ngay(x), homNay))), quaHan: 0 })).filter((m) => m.items.length > 0);
}

/** N338: cột mục đang thu gọn chưa (`thu`), người dùng đã bấm nút trong lúc mở việc chưa (`tay`). */
export type TrangThaiCot = { thu: boolean; tay: boolean };
/** `mo` = từ không mở việc sang mở; `dong` = đóng việc; `bam` = bấm Thu gọn / Mở rộng. `nho` = lựa chọn đã nhớ (thu gọn?). */
export function cotSau(truoc: TrangThaiCot, su: 'mo' | 'dong' | 'bam', nho: boolean): TrangThaiCot {
  if (su === 'mo') return { thu: true, tay: false };
  if (su === 'dong') return { thu: nho, tay: false };
  return { thu: !truoc.thu, tay: true };
}

/**
 * BADGE TAB — AUDIT-UI B3 (chủ SP 08/11, thay CV-TAB 06/11 "đỏ / vàng / trắng"): MỘT nghĩa như badge menu V13 — số dòng CẦN LÀM NGAY (quá hạn + gần hạn, N148 `laGanHan`);
 * đỏ khi có quá hạn, vàng khi chỉ có gần hạn; 0 → không badge. Tổng dòng chỉ ở đầu trang. Nhận dòng nhìn thấy (`dongTab`); dữ liệu đã nạp, không gọi máy chủ.
 */
/** `bai`: tab "Chấm Speaking" (chủ SP lời 33, `04-thiet-ke.md` mục 15) — số bài; có bài quá hạn → badge ĐỎ như mọi badge (V22, chủ SP 14/11), không thì MỜ; không vào badge menu / chuông. */
export type BadgeTab = { so: number; n: number; quaHan: number; ganHan: number; bai?: { n: number; quaHan: number }; /** B2-11: tab Chờ bạn duyệt đếm "yêu cầu", không "việc". */ yeuCau?: true;
  /** K2-04: số đơn vị KỂ CẢ bài Speaking chấm chéo — chỉ để giữ tab khi tab chỉ có bài chấm chéo (`n` không đếm chúng). */ tong?: number };
export function badgeTab(dong: readonly { urgency: string; key?: string; studentId?: number | null; due?: string | null; con?: readonly DongDem[] | null }[], homNay = ''): BadgeTab {
  /* Rà 11/11 #2 (G5-02): S chấm chéo ghi "quá hạn" ở dòng nhưng KHÔNG đếm (T18 06/11) — tab không đỏ khi số đầu trang không có (cùng `demDongViec`).
     CV-M1 (PTA 02/12): đếm theo đơn vị `donViDem` — dòng gộp mới không đổi số. K2-04 (PR-20a): `n` BỎ chấm chéo như `demDongViec` (tab = tổng các mục = badge);
     `tong` gồm chấm chéo — tab vẫn hiện khi chỉ có bài chấm chéo. */
  const dv = donViDem(dong.map((x) => ({ studentId: null, key: '', ...x })));
  const tinh = dv.filter((x) => !(x.key && (laViecChamCheo({ key: x.key }) || laDuyetHanVh({ key: x.key }))));   // Đợt 71f: "Duyệt hạn" cũng bỏ, như `demDongViec`
  const quaHan = tinh.filter((x) => x.urgency === 'overdue').length, ganHan = tinh.filter((x) => laGanHan(x, homNay) && !(x.key && laTheoDoiBc({ key: x.key }))).length;   // N148, N234
  return { so: quaHan + ganHan, n: tinh.length, quaHan, ganHan, tong: dv.length };
}
/** N349: màu số cạnh một mục (cột mục, đầu mục) = việc gấp nhất trong mục: quá hạn → đỏ, hạn trong 3 ngày (`laGanHan`) → vàng, còn lại màu thường. */
export type MauMuc = 'do' | 'vang' | null;
export const mauMuc = (x: { quaHan: number; ganHan: number } | null | undefined): MauMuc => (x?.quaHan ? 'do' : x?.ganHan ? 'vang' : null);
// ------------------------------------------------------------------ Cần xử lý (Quản lý)
export type MaCanXuLy =
  | 'bai-qua-han-nhap-diem' | 'pa-can-cap-nhat' | 'phoi-hop-qua-han'
  | 'van-hanh-can-quyet-dinh' | 'lop-thieu-gv-mon' | 'hv-len-ft-chua-ky-vong'
  | 'lop-chua-chot-len-ft' | 'case-xac-dinh-nguyen-nhan-qua-han';
/** Nhãn trạng thái một dòng Cần xử lý (§7.3) — chữ, không chấm màu. */
export type TrangThaiCanXuLy = 'qua-han' | 'can-lam';

/**
 * MỖI DÒNG LÀ MỘT CHỈ SỐ TRONG SỔ — bấm số hay bấm nút đều mở đúng tập đó (G-10). Cần xử lý GỘP HAI KHUNG (PR-VAI-a Q5).
 * PR-DUYET (K1-01) + PR-VAI-a Q3: việc Quản lý tự quyết (Case chờ nguyên nhân quá hạn, PA chờ duyệt, vi phạm quá 5 ngày) chỉ là thẻ
 * ở hộp Chờ duyệt, không lặp ở đây. PR-VAI-a Q7: bỏ "2 lần Test liền, chưa có Case" (K1-04) và "Case thiếu PA học thuật"; Q6: "Case
 * chưa có người phụ trách" đổi thành gốc của nó — lớp thiếu GV môn (nút Sửa phân công).
 */
export const CAN_XU_LY: readonly {
  metricId: MaCanXuLy; nhan: string; nut: string;
  /** Việc chính người xem (Quản lý) phải làm — cột Người giữ việc ghi "Bạn" (Q4). Còn lại là việc giáo viên đang trễ. */
  cuaNguoiXem: boolean;
  /** Tập của chỉ số là việc ĐÃ quá hạn theo định nghĩa (bài quá hạn nhập, PA quá hạn ghi kết quả). */
  quaHan?: true;
  canQuyenDuyet?: true;
}[] = [
  { metricId: 'bai-qua-han-nhap-diem', nhan: t('bài quá hạn chưa nhập điểm'), nut: 'Xem', cuaNguoiXem: false, quaHan: true },
  { metricId: 'pa-can-cap-nhat', nhan: t('PA chưa có Kết quả'), nut: 'Xem', cuaNguoiXem: false, quaHan: true },
  /* UX-2 (2, chủ SP 16/10): Case quá hạn chốt PA trở lại Cần xử lý (UX-1 đổi tên "Case chưa chốt PA") — việc GV phụ trách Case đang trễ. */
  { metricId: 'case-xac-dinh-nguyen-nhan-qua-han', nhan: t('Case chưa chốt PA quá hạn'), nut: 'Xem', cuaNguoiXem: false, quaHan: true },
  /* OV-12h: meeting CX / GĐCN quá 5 ngày chưa xác nhận — việc GVCN trễ, cùng tập với dòng Phối hợp SOS quá hạn ở Công việc. */
  { metricId: 'phoi-hop-qua-han', nhan: t('lượt có Meeting CX/GĐCN với HV (sau Mock) quá hạn xác nhận'), nut: 'Xem', cuaNguoiXem: false, quaHan: true },
  /* PR-VAI-a Q8: bốn việc "của Bạn" — mỗi dòng một chỉ số gọi đúng hàm màn khác đang dùng. */
  { metricId: 'van-hanh-can-quyet-dinh', nhan: t('việc Vận hành cần quyết định'), nut: t('Mở việc Vận hành'), cuaNguoiXem: true },
  /* PR-LCb: MỘT dòng "lớp cần Chốt lộ trình" (thay "em chưa có quyết định chuyển lớp" + "lớp cần Chốt lên FT") — cùng hàm với việc "Chốt lộ trình · lớp". */
  { metricId: 'lop-chua-chot-len-ft', nhan: t('lớp cần Chốt lộ trình'), nut: t('Cuối khoá ›'), cuaNguoiXem: true },
  { metricId: 'lop-thieu-gv-mon', nhan: t('lớp thiếu GV môn'), nut: t('Sửa phân công'), cuaNguoiXem: true },
  { metricId: 'hv-len-ft-chua-ky-vong', nhan: t('học viên lên FT chưa chốt Kết quả đầu ra'), nut: t('Mở hồ sơ'), cuaNguoiXem: true },
];
export const CAN_XU_LY_TOI_DA = 10;
export type DongCanXuLyGoc = {
  metricId: MaCanXuLy; n: number; nhan: string; nut: string; cuaNguoiXem: boolean; trangThai: TrangThaiCanXuLy;
};
/**
 * Dòng có số > 0, sắp QUÁ HẠN lên đầu, rồi việc giáo viên đang trễ trước việc của Bạn, rồi theo thứ tự bảng (mockup 23 màn B).
 * `quaHan`: dòng không quá hạn theo định nghĩa nhưng có phần tử đã qua hạn (Vận hành) — máy chủ tính từ CÙNG tập.
 */
export function sapCanXuLy(dem: Partial<Record<MaCanXuLy, number>>, coQuyenDuyet: boolean, quaHan: Partial<Record<MaCanXuLy, boolean>> = {}): DongCanXuLyGoc[] {
  return CAN_XU_LY
    .filter((x) => (dem[x.metricId] ?? 0) > 0 && (!x.canQuyenDuyet || coQuyenDuyet))
    .map((x, i) => ({
      i, dong: {
        metricId: x.metricId, n: dem[x.metricId]!, nhan: x.nhan, nut: x.nut, cuaNguoiXem: x.cuaNguoiXem,
        trangThai: (x.quaHan || quaHan[x.metricId] ? 'qua-han' : 'can-lam') as TrangThaiCanXuLy,
      },
    }))
    .sort((a, b) => (a.dong.trangThai === 'qua-han' ? 0 : 1) - (b.dong.trangThai === 'qua-han' ? 0 : 1)
      || Number(a.dong.cuaNguoiXem) - Number(b.dong.cuaNguoiXem) || a.i - b.i)
    .slice(0, CAN_XU_LY_TOI_DA)
    .map((x) => x.dong);
}

/**
 * Q25 → OV-12a: "kỳ W3–W4 SEP" — KỲ của hạn ghi kết quả cũ nhất. Một chỗ cho dòng Cần xử lý và ô số.
 */
export function tuanCuaHanGhiKetQua(han: string, homNay: string, pa?: PaKy | null): string {
  return t('kỳ {kyGhiKetQua}', { kyGhiKetQua: kyGhiKetQua(han, homNay, pa) });
}

/** Cột Người giữ việc (Q4): "Bạn", hoặc "n giáo viên" + tên sắp theo tên, quá 3 thì "+k". */
export function nguoiGiuViecChu(ten: readonly string[]): { dau: string; phu: string } {
  const ds = [...new Set(ten)].sort((a, b) => a.localeCompare(b, 'vi'));
  if (!ds.length) return { dau: t('chưa phân công'), phu: '' };
  return { dau: t('{length} giáo viên', { length: ds.length }), phu: [...ds.slice(0, 3), ...(ds.length > 3 ? [`+${ds.length - 3}`] : [])].join(' · ') };
}

// ------------------------------------------------------------------ Điểm đáng chú ý (Quản lý)
export const NGUONG_DANG_CHU_Y = { hvToiThieu: 3, mauToiThieu: 5, dungHanDuoi: 0.8, toiDa: 3 } as const;
export type UngVienChuY = {
  loai: 'mon-duoi-ky-vong' | 'lop-chua-dat' | 'pa-cai-thien' | 'dung-han';
  metricId: string; extra?: Record<string, string>;
  /** Tử số và mẫu số lấy từ chỉ số (`n` / `denominator` hoặc `numerator` / `n`). */
  tu: number; mau: number;
  /** Tên môn (FT) hoặc tên chương trình (lớp thường: "FOU"). */
  nhanMon?: string;
  /** Lớp thường: tên bài khi MỌI em trong câu cùng một loại bài ("Giữa khoá"); không thì "ở bài gần nhất". */
  tenBai?: string | null;
};
export type DiemChuY = {
  loai: UngVienChuY['loai']; metricId: string; extra?: Record<string, string>;
  /** Nhãn chữ thay chấm màu (Q11). */
  muc: 'can-chu-y' | 'tot';
  cau: string; lienKet: string;
  /** Số dòng panel sẽ mở — phải bằng độ dài tập ID của chỉ số (kiểm ở phép kiểm máy chủ). */
  soDanhSach: number;
};
/** Ba luật (plan PR-Pa Q6) + câu lớp thường theo chương trình (PR-VAI-a Q11). Mỗi điểm có số và một link mở đúng tập tạo ra số đó. */
export function chonDiemDangChuY(ds: UngVienChuY[], ct: ChuongTrinh): DiemChuY[] {
  const N = NGUONG_DANG_CHU_Y;
  const out: DiemChuY[] = [];
  const nhieuNhat = (loai: UngVienChuY['loai']) => ds.filter((x) => x.loai === loai && x.tu >= N.hvToiThieu && x.mau > 0)
    .sort((a, b) => b.tu / b.mau - a.tu / a.mau || b.tu - a.tu)[0];
  /* MH5: "môn dưới kỳ vọng" là câu của khung Fast Track — Lớp thường không trộn môn hai khung; lớp thường nói theo chương trình. */
  const mon = ct === 'ft' ? nhieuNhat('mon-duoi-ky-vong') : undefined;
  if (mon) {
    out.push({ loai: mon.loai, metricId: mon.metricId, extra: mon.extra, muc: 'can-chu-y',
      cau: t('{nhanMon}: {tu}/{mau} học viên dưới kỳ vọng', { nhanMon: mon.nhanMon, tu: mon.tu, mau: mon.mau }),
      lienKet: t('xem {tu} học viên', { tu: mon.tu }), soDanhSach: mon.tu });
  }
  const lop = ct === 'thuong' ? nhieuNhat('lop-chua-dat') : undefined;
  if (lop) {
    out.push({ loai: lop.loai, metricId: lop.metricId, extra: lop.extra, muc: 'can-chu-y',
      cau: t('{nhanMon}: {tu}/{mau} học viên chưa đạt {x}', { nhanMon: lop.nhanMon, tu: lop.tu, mau: lop.mau, x: lop.tenBai ?? t('ở bài gần nhất') }),
      lienKet: t('xem {tu} học viên', { tu: lop.tu }), soDanhSach: lop.tu });
  }
  const pa = ds.find((x) => x.loai === 'pa-cai-thien' && x.mau >= N.mauToiThieu);
  if (pa) {
    out.push({ loai: pa.loai, metricId: pa.metricId, extra: pa.extra, muc: pa.tu / pa.mau >= 0.5 ? 'tot' : 'can-chu-y',
      cau: t('{tu}/{mau} PA học thuật đã kết thúc có cải thiện', { tu: pa.tu, mau: pa.mau }), lienKet: t('xem {mau} PA học thuật', { mau: pa.mau }), soDanhSach: pa.mau });
  }
  const dh = ds.find((x) => x.loai === 'dung-han' && x.mau >= N.mauToiThieu && x.tu / x.mau < N.dungHanDuoi);
  if (dh) {
    out.push({ loai: dh.loai, metricId: dh.metricId, extra: dh.extra, muc: 'can-chu-y',
      cau: t('{tu}/{mau} lần cập nhật PA đúng hạn (30 ngày qua)', { tu: dh.tu, mau: dh.mau }), lienKet: t('xem {mau} lần', { mau: dh.mau }), soDanhSach: dh.mau });
  }
  return out.slice(0, N.toiDa);
}

// ------------------------------------------------------------------ bảng Theo chi nhánh (mockup 02 phương án A)
/* OV-15d: + "Case chưa chốt PA" hai vùng bấm (HV / Case) — cột của Lớp cần chú ý (mockup 3). */
/* OV-15h1: + cột "Lớp cần chú ý" (mockup 3) — Chưa điểm · SOS 1 / 2 / 3 · Đã thi · chờ KQ; chỉ tính khi bảng ở chế độ chú ý (rỗng ở bảng chi nhánh). */
export const COT_BANG = ['hocVien', 'duoiKyVong', 'sos', 'caseMo', 'thieuPa', 'duDuLieu', 'caseChuaChotHv', 'caseChuaChot',
  'chuaDiem', 'sos1', 'sos2', 'sos3', 'daThiChoKq'] as const;
export type CotBang = (typeof COT_BANG)[number];
export const COT_BANG_DON_VI: Record<CotBang, 'hoc-vien' | 'case'> = {
  hocVien: 'hoc-vien', duoiKyVong: 'hoc-vien', sos: 'hoc-vien', caseMo: 'case', thieuPa: 'case', duDuLieu: 'hoc-vien',
  caseChuaChotHv: 'hoc-vien', caseChuaChot: 'case',
  chuaDiem: 'hoc-vien', sos1: 'hoc-vien', sos2: 'hoc-vien', sos3: 'hoc-vien', daThiChoKq: 'hoc-vien',
};
/**
 * OV-15h1 (C23): phân rã "Case chưa chốt PA" — mỗi Case đúng MỘT nhóm (`trangThaiCaseV4` + PA), cộng đúng tổng. Thứ tự = thứ tự trong `?`.
 * `khongTheoDoi` (thẻ "Không cần theo dõi" chờ QL) không có trong mockup — chỉ hiện khi > 0.
 */
export const NHOM_CASE_CHUA_CHOT = ['trongPa', 'choNhanXet', 'choXacNhanPa', 'choDuyetPa', 'paXong', 'khongTheoDoi'] as const;
export type NhomCaseChuaChot = (typeof NHOM_CASE_CHUA_CHOT)[number];
export const NHOM_CASE_CHUA_CHOT_LABEL: Record<NhomCaseChuaChot, string> = {
  trongPa: t('Case trống PA'), choNhanXet: t('Chờ mô tả / nguyên nhân'), choXacNhanPa: t('PA chờ xác nhận'), choDuyetPa: t('PA chờ duyệt đổi'),
  paXong: t('PA xong · chờ đóng Case'), khongTheoDoi: t('Chờ duyệt không theo dõi'),
};

/** M6 6b-2 (Q3): danh sách "Case chưa chốt PA" theo 6 nhóm máy chủ — thứ tự `NHOM_CASE_CHUA_CHOT`, nhóm rỗng không vẽ, quá hạn lên đầu nhóm (giữ thứ tự máy chủ). */
export function xepNhomCase<T extends { nhom?: string | null }>(ds: readonly T[], tre: (x: T) => boolean): { nhom: NhomCaseChuaChot; ten: string; dong: T[] }[] {
  return NHOM_CASE_CHUA_CHOT.map((nhom) => {
    const cua = ds.filter((x) => x.nhom === nhom);
    return { nhom, ten: NHOM_CASE_CHUA_CHOT_LABEL[nhom], dong: [...cua.filter(tre), ...cua.filter((x) => !tre(x))] };
  }).filter((g) => g.dong.length > 0);
}

/**
 * M6 6b-2 (Q7): "Case tiếp ›" — Case kế sau `hienTai` theo thứ tự danh sách mà người xem làm được (`lam`) và chưa xử lý (`xong`); hết đuôi thì vòng lên đầu.
 * `hienTai` đã ra khỏi danh sách → Case đầu còn chờ. Không còn Case nào khác → null.
 */
export function caseTiep(ds: readonly { id: number; lam?: boolean; xong?: unknown }[], hienTai: number): number | null {
  const i = ds.findIndex((x) => x.id === hienTai);
  const vong = [...ds.slice(i + 1), ...ds.slice(0, Math.max(i, 0))];
  return vong.find((x) => x.lam && !x.xong && x.id !== hienTai)?.id ?? null;
}
