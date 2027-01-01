import { donViDem, laViecQlRieng, laViecTinhHinhLop, locNhieuNguoi, mucCuaViec, nhanMucCv, nhanTabCv, tabCuaViec, type DongDem } from './tongQuan.ts';
import { laCuaDong, laViecChamCheo } from './gopViec.ts';
import { mucHan, type MucHan } from './hienThiNgay.ts';
import { t } from '../i18n/index.ts';
import { tenHop } from './sos.ts';

/**
 * NHẸ HƠN PR-3 (Tổng quan "Hôm nay có gì bất thường?", mockup v23 `tong-quan.html`): mọi số Giáo viên / Lớp cần chú ý / Cần xử lý lọc từ `dong` của
 * `/my-work` ĐÃ NẠP (Head / Quản trị / Admin: đúng URL Công việc "Tất cả" — `nguoi=tat-ca`; CX: badge) — KHÔNG câu SQL nào thêm, và đếm bằng CÙNG luật
 * Công việc: đơn vị đếm (`donViDem`), bỏ chấm chéo (như `demDongViec`), quá hạn = `urgency` máy chủ.
 */
export type DongTq = DongDem & {
  group: string; mine: boolean; ownerId: number | null; owner: string | null; classId: number | null; classCode: string | null;
  due: string | null; kind?: string | null; hangMuc?: string | null; nhomViec?: { id: number; ten: string; thuTu: number } | null; soBai?: number; cn?: number | null; con?: readonly DongTq[] | null; ownerQl?: boolean;
  /** PR-15 K1-02: mã vai người phụ trách (máy chủ `kemVai`). */ ownerVai?: readonly string[] | null;
};

/** Việc thật trong dòng (dòng gộp lớp × loại → từng việc con). Dòng SOS: cả việc chính (N583); "Chọn bước SOS" thì việc con chính là việc chọn. */
export const laViec = <T extends DongTq>(ds: readonly T[]): T[] =>
  ds.flatMap((d) => (d.con?.length && (d as { chonBuoc?: unknown }).chonBuoc ? [...d.con] : laCuaDong<DongTq>(d)) as T[]);

/** "Người quá hạn" (PR-15 K1-02, chủ SP 17/12): việc quá hạn của MỌI người phụ trách (GV, TVV, CX, Admin… — nhãn vai `nhanVaiNguoi`), đơn vị = dòng Công việc
 *  (`demDongViec(...).quaHan`). Việc quản lý của Head / GĐCN / Quản trị (`ownerQl`) không đếm. K1-03: KHÔNG lọc theo người xem (`mine`) — mọi Head / GĐCN cùng chi
 *  nhánh thấy cùng số (trước: việc của chính Head đang xem bị bỏ, hai Head lệch nhau).
 *  N583: việc chính, việc con SOS mỗi việc tính cho người giữ nó — bước SOS và meeting của Head / GĐCN cũng đếm (câu 18: GĐCN chưa meeting thì GĐCN trễ, không phải GVCN). */
export const quaHanCuaGv = <T extends DongTq>(ds: readonly T[]): T[] =>
  donViDem(locNhieuNguoi(ds)).filter((x) => x.urgency === 'overdue' && !laViecQlRieng(x) && !laViecChamCheo(x));   // CV-M1: cùng đơn vị `demDongViec`

/** PR-15 K1-02: nhãn vai ngắn của người phụ trách (tối đa hai, GV trước) — "GV" · "TVV" · "CX · Admin"… Không có vai → null. */
const VAI_NGAN: [string, string][] = [['teacher', 'GV'], ['consultant', 'TVV'], ['lead_consultant', 'Lead TVV'], ['cx', 'CX'], ['office_admin', 'Admin'],
  ['scheduler', 'CVXL'], ['manager', 'Head'], ['branch_director', 'GĐCN'], ['system_admin', 'QT']];
export const nhanVaiNguoi = (vai: readonly string[] | null | undefined): string | null =>
  VAI_NGAN.filter(([k]) => vai?.includes(k)).slice(0, 2).map(([, n]) => n).join(' · ') || null;

/** 40a-1: tên ở "Người quá hạn" dẫn đi đâu — có vai GV: hồ sơ GV; vai khác: việc của người đó khi người xem mở được (`moViec`); không thì null (chỉ là chữ). */
export const duongNguoiQuaHan = (id: number, vai: readonly string[] | null | undefined, moViec: boolean): string | null =>
  (vai?.includes('teacher') ? `/giao-vien/${id}` : moViec ? `/cong-viec?nguoi=${id}` : null);

/** Loại ở Tổng quan = mục của Công việc (`mucCuaViec`), riêng việc chấm (Chấm Test, Speaking chung) gộp "chấm" (mockup "3 chấm · 2 Case");
 *  N427: việc ở Khác hoặc mục tự thêm đếm chung một ô mang tên hạng mục lớn ("2 Vận hành"). */
export const loaiTq = (it: Parameters<typeof mucCuaViec>[0]): string => {
  const m = mucCuaViec(it), g = (it as { group: string }).group;
  /* Đợt 79b: họp SOS đứng tên riêng như dòng việc ở Công việc ("Kết quả meeting với HV"), không gom vào "Phối hợp SOS". */
  if (m === 'phoi-hop' && (g === 'meeting_xep_lich' || g === 'meeting_ket_qua')) return g;
  return m === 'cham-test' || m === 'cham-cheo' ? 'cham' : /^(?:khac|nhom:)/.test(m) ? tabCuaViec(it) : m;
};
export const nhanLoaiTq = (k: string): string =>
  (k === 'meeting_xep_lich' ? tenHop('xep_lich', false) : k === 'meeting_ket_qua' ? tenHop('ket_qua', false) : k === 'cham' ? t('chấm') : k === 'bao-ph-test' ? t('Trao đổi với PH') : nhanMucCv(k) !== k ? nhanMucCv(k) : nhanTabCv(k));

export type NhomGv<T> = { ownerId: number | null; owner: string | null; viec: T[]; loai: [string, number][] };
/** Gom theo người phụ trách: nhiều việc trước (kể cả nhóm chưa ai giữ, N585 ý 9), bằng nhau thì người có việc hạn sớm hơn; loại nhiều trước; việc trong nhóm hạn sớm nhất trước. */
export function nhomTheoGv<T extends DongTq>(ds: readonly T[]): NhomGv<T>[] {
  const m = new Map<number | null, T[]>();
  for (const x of ds) (m.get(x.ownerId) ?? m.set(x.ownerId, []).get(x.ownerId)!).push(x);
  const han = (x: DongTq) => x.due ?? '9999';
  return [...m].map(([ownerId, viec]) => {
    viec.sort((a, b) => han(a).localeCompare(han(b)));
    const l = new Map<string, number>();
    for (const x of viec) l.set(loaiTq(x), (l.get(loaiTq(x)) ?? 0) + 1);
    return { ownerId, owner: viec[0].owner, viec, loai: [...l].sort((a, b) => b[1] - a[1]) };
  }).sort((a, b) => b.viec.length - a.viec.length || han(a.viec[0]).localeCompare(han(b.viec[0])) || (a.owner ?? '').localeCompare(b.owner ?? '', 'vi'));
}

/**
 * Đợt 77e (mẫu v80/tong-quan, trang CX) — HV cần chú ý: HV còn thiếu bước nào, ai phải làm. Đọc từ dữ liệu có sẵn, không luật mới:
 * "Phương án" = chưa có Case, hoặc Case mở chưa có PA · bước kế của Case · việc Trao đổi với PH, họp với HV còn mở (trừ việc của vi phạm, chuyển lớp).
 */
type CaseThieu = { done: boolean; pa: readonly unknown[]; ownerName: string | null; viecTiep: { loaiHan: string | null; nguoi: string | null; paId: number | null } | null };
type ViecThieu = { group: string; xuLyId?: number | null; loaiBaoPh?: string; ai: string | null; vai: string | null };
export type BuocThieu = { chu: string; ai: string | null; vai: string | null };
const PHUONG_AN = t('Phương án');
const THU_TU_THIEU = [PHUONG_AN, t('Mô tả Case'), t('Xác nhận PA'), t('Thêm PA'), t('Kết quả PA'), t('Trao đổi với PH'), t('Meeting với HV')];
const buocCuaCase = (c: CaseThieu): string | null => (c.done ? null : !c.pa.length ? THU_TU_THIEU[0]
  : c.viecTiep?.loaiHan === 'xac-minh-sos' ? THU_TU_THIEU[c.viecTiep.paId ? 2 : 1] : c.viecTiep?.loaiHan === 'lap-pa' ? THU_TU_THIEU[3] : c.viecTiep?.loaiHan === 'cap-nhat-pa' ? THU_TU_THIEU[4] : null);
/** `cases` null = không đọc được Case của HV (chưa rõ thì không nói thiếu). Mỗi bước một lần, người của việc gặp trước. Case, PA tính vai GV như bảng Người quá hạn. */
export function thieuCuaHv(cases: readonly CaseThieu[] | null, viec: readonly ViecThieu[]): BuocThieu[] {
  const ds: BuocThieu[] = cases && !cases.length ? [{ chu: PHUONG_AN, ai: null, vai: null }] : [];
  for (const c of cases ?? []) {
    const chu = buocCuaCase(c), ai = c.viecTiep?.nguoi ?? c.ownerName;
    if (chu) ds.push({ chu, ai, vai: ai && 'GV' });
  }
  for (const v of viec) {
    const chu = !laViecTinhHinhLop(v) ? null : v.group === 'bao_ph_yt' || v.group === 'phoi_hop_tvv' ? THU_TU_THIEU[5] : v.group.startsWith('meeting_') ? THU_TU_THIEU[6] : null;
    if (chu) ds.push({ chu, ai: v.ai, vai: v.vai });
  }
  return THU_TU_THIEU.flatMap((chu) => ds.find((x) => x.chu === chu) ?? []);
}
type XepHv = { sos: { muc: number }; tuan: string | null; thieu: readonly { chu: string }[] };
export const chuaCoPhuongAn = (h: Pick<XepHv, 'thieu'>): boolean => h.thieu.some((x) => x.chu === PHUONG_AN);
/** Mức cao trước; trong mức: chưa có phương án, còn thiếu bước khác, không thiếu gì; cùng nhóm thì SOS lâu hơn trước. */
export const xepHvChuY = (a: XepHv, b: XepHv): number => {
  const nhom = (h: XepHv) => (chuaCoPhuongAn(h) ? 0 : h.thieu.length ? 1 : 2);
  return b.sos.muc - a.sos.muc || nhom(a) - nhom(b) || (a.tuan ?? '9').localeCompare(b.tuan ?? '9');
};

/** Cột ma trận "Lớp cần chú ý" (phương án C) — mỗi cột một (nhóm) loại việc của Công việc. */
export type CotLop = 'case' | 'diem' | 'meeting';
export const cotLopCua = (it: { group: string; key: string }): CotLop | null =>
  it.group === 'no_plan' ? 'case' : it.group === 'score' ? (laViecChamCheo(it) ? null : 'diem')
    : it.group === 'phoi_hop_sos' || it.group === 'meeting_xep_lich' || it.group === 'meeting_ket_qua' ? 'meeting' : null;
/** Lọc của trang Công việc mở từ một ô ma trận: đúng loại việc của ô; việc nằm hơn một tab thì mở "Mọi việc". */
export const locCongViecCua = (cot: CotLop, viec: readonly DongTq[]): string => {
  if (cot !== 'meeting') return cot === 'diem' ? 'loai=score' : 'loai=no_plan';
  const tab = new Set(viec.map(tabCuaViec));
  return `nhom=${tab.size === 1 ? [...tab][0] : 'tat-ca'}`;
};
export type OLop<T> = { viec: T[]; /** Số hiện ở ô: Điểm = Σ bài, cột khác = số việc. */ so: number; muc: MucHan; hanSom: string | null };
export type HangLop<T> = { classId: number; classCode: string; o: Partial<Record<CotLop, OLop<T>>> };
/** Mức của một nhóm việc: có việc quá hạn (máy chủ) → 'qua'; không thì hạn sớm nhất theo `mucHan`. */
const mucNhom = (ds: readonly DongTq[], homNay: string): MucHan => {
  if (ds.some((x) => x.urgency === 'overdue')) return 'qua';
  const som = ds.map((x) => x.due).filter((x): x is string => !!x).sort()[0];
  return som ? mucHan(som, homNay) : 'xa';
};
/**
 * Lớp × loại: CHỈ lớp có ô quá hạn / sắp đến (≤ 2 ngày); lớp gấp nhất lên đầu (nhiều ô quá hạn → nhiều ô sắp đến → hạn sớm nhất).
 * Số ô = việc mở ra ở panel của ô (`viec`; Điểm: Σ `soBai` của các việc đó).
 */
export function maTranLop<T extends DongTq>(ds: readonly T[], cot: readonly CotLop[], homNay: string): HangLop<T>[] {
  const theoLop = new Map<number, { code: string; o: Map<CotLop, T[]> }>();
  for (const x of laViec(ds)) {
    const c = cotLopCua(x);
    if (!c || !cot.includes(c) || x.classId == null) continue;
    const l = theoLop.get(x.classId) ?? theoLop.set(x.classId, { code: x.classCode ?? `#${x.classId}`, o: new Map() }).get(x.classId)!;
    (l.o.get(c) ?? l.o.set(c, []).get(c)!).push(x);
  }
  const hang = [...theoLop].map(([classId, l]) => {
    const o: HangLop<T>['o'] = {};
    for (const [c, viec] of l.o) {
      o[c] = { viec, so: c === 'diem' ? viec.reduce((s, x) => s + (x.soBai ?? 0), 0) : viec.length, muc: mucNhom(viec, homNay),
        hanSom: viec.map((x) => x.due).filter((x): x is string => !!x).sort()[0] ?? null };
    }
    return { classId, classCode: l.code, o };
  }).filter((h) => Object.values(h.o).some((x) => x!.muc !== 'xa'));
  const dem = (h: HangLop<T>, m: MucHan) => Object.values(h.o).filter((x) => x!.muc === m).length;
  const som = (h: HangLop<T>) => Object.values(h.o).map((x) => x!.hanSom ?? '9999').sort()[0];
  return hang.sort((a, b) => dem(b, 'qua') - dem(a, 'qua') || dem(b, 'sap') - dem(a, 'sap') || som(a).localeCompare(som(b)) || a.classCode.localeCompare(b.classCode));
}
