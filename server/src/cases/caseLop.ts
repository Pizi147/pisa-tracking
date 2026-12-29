/**
 * CHI TIẾT CASE MỞ THEO LÔ (PR-HVL, T19, K2-04) — trạng thái v4 + việc tiếp + PA của MỌI Case một lớp bằng số câu SQL CỐ ĐỊNH,
 * không phụ thuộc số Case. Dùng cho roster lớp (cột Việc tiếp theo / Theo dõi), trang Học viên & Lớp và `GET /classes/:id/can-ho-tro`.
 *
 * Luật KHÔNG viết lại: `trangThaiCaseV4` + `viecTiepCuaCase` (`shared/domain/sosV4.ts`) — cùng đầu vào như `caseDetail` (cases.ts) — và
 * `mocChuPa`. Lô `LO_JSON` (một tham số JSON — S5), MỖI BẢNG MỘT CÂU: `sosCaseStateMany` · `sos_cases` (tên riêng, lý do hệ thống đóng) · `case_interventions` ⟕ users ·
 * `case_milestones`. TUYỆT ĐỐI không gọi `sosCaseState(id)` / `mtKeTheoPa(id)` / `caseCardOf` trong vòng lặp (N+1 trên Turso).
 */
import { DS_JSON, db, docTruoc, theoLoJson } from '../db.ts';
import {
  TUAN_MT_KE_SQL, INTERVENTION_KIND_LABEL, PERMISSIONS, SYSTEM_CLOSE_REASON_LABEL, URGENCY_LABEL, kemKy, moTaPa, tenKhac, mocChuPa, hanThemPa, paKyCua, mtTenCase, tenCaseSos, tenPaViecTiep, trangThaiCaseV4, viecTiepCuaCase,
  type InterventionKind, type PaKy, type ViecTiepCase,
} from '../../../shared/domain/index.ts';
import { demoToday } from '../demoConfig.ts';
import { can, type Principal } from '../permissions.ts';
import { listCases, type MappedCase } from './cases.ts';
import { HET_PA_SQL, choDoiPa, conNoCuoi, phaiChonPa, sosCaseStateMany } from './sosState.ts';
import { mtCuoiCuaLoTrinh } from './sosAuto.ts';
import { lan } from '../classes/dongHocVien.ts';

export type PaCase = {
  id: number; ten: string; loai: string; batBuoc: boolean; choXacNhan: boolean; choDuyet: boolean; xong: boolean; /** N331: được thay, còn nợ kết quả cuối. */ duocThay: boolean;
  nguoi: string | null; mocChu: string | null;
  /** N278 ⑥: Nội dung PA người gõ (`description`, null = trống) — Việc tiếp gắn nút Dịch. */ moTa: string | null;
};
export type CaseChiTiet = {
  id: number; studentId: number; topic: string | null; sosLevel: number | null;
  /** `[MT1] Reading không đạt [SOS 3]` với Case SOS Fast Track (`tenCaseSos`), còn lại tên Case như cũ. */
  tieuDe: string;
  /** Ba phần của tên Case SOS Fast Track (web vẽ chip `[MT1]` + phần giữa + chip SOS) — null với Case tay / lớp thường. */
  tenSos: { mt: number | null; giua: string; sos: number | null; kck?: boolean } | null;
  nguyenNhan: string | null; urgency: string | null;
  /** Mức gấp (`Gấp`) — dòng phụ dưới tên Case (web nối `nguyenNhan · moTu`). Tên giữ để không đổi hợp đồng API. */
  moTu: string;
  trangThai: ReturnType<typeof trangThaiCaseV4>;
  viecTiep: ViecTiepCase | null;
  /** Việc tiếp có hạn và hạn < hôm nay. */
  quaHan: boolean;
  pas: PaCase[];
  /** Mã lớp cũ khi lớp lúc đánh giá ≠ lớp em đang học (Case bàn giao). */
  banGiaoTu: string | null;
};

const cua = <T>(m: Map<number, T[]>, k: number) => m.get(k) ?? [];
const gom = <T extends { case_id: number }>(rows: T[]) => {
  const m = new Map<number, T[]>();
  for (const r of rows) m.set(r.case_id, [...cua(m, r.case_id), r]);
  return m;
};

/** Việc tiếp của Case kèm người làm (người của PA việc đó, việc mức Case thì người giữ Case) + quá hạn — MỘT hàm cho HV & Lớp (`tomTatCase`) và việc chính SOS (XM #2660 e1b). */
/** N278 ⑥: `paId` + `paMoTa` = PA của việc tiếp và Nội dung PA người gõ — web dịch phần đó tại chỗ (nguồn `case_interventions/description`). */
export type ViecTiepNguoi = { chu: string; han: string | null; loaiHan: string | null; quaHan: boolean; nguoi: string | null; paId: number | null; paMoTa: string | null; /** N469: kỳ của PA 4 tuần. */ ky?: PaKy };
export const viecTiepNguoi = (x: CaseChiTiet, nguoiGiuCase: string | null, homNay: string): ViecTiepNguoi | null => {
  if (!x.viecTiep) return null;
  const pa = x.viecTiep.paId != null ? x.pas.find((p) => p.id === x.viecTiep!.paId) : undefined;
  return { chu: x.viecTiep.chu, han: x.viecTiep.han, loaiHan: x.viecTiep.loaiHan, quaHan: !!x.viecTiep.han && x.viecTiep.han < homNay,
    nguoi: pa?.nguoi ?? nguoiGiuCase ?? null, paId: pa?.id ?? null, paMoTa: pa?.moTa ?? null, ...(x.viecTiep.ky ? { ky: x.viecTiep.ky } : {}) };
};

const theoLoGop = (ids: readonly number[], doc: (json: string) => any[]): any[] => { const out: any[] = []; theoLoJson(ids, (json) => { out.push(...doc(json)); }); return out; };   // S5: một tham số JSON
const docGocCase = (ids: readonly number[]) => theoLoGop(ids, (json) => db().prepare(`SELECT id, title, system_close_reason, cycle_id, created_at, han_them_pa, ${HET_PA_SQL('sos_cases')} AS het_pa FROM sos_cases WHERE id IN (${DS_JSON})`).all(json) as any[]);
const docPaCase = (ids: readonly number[]) => theoLoGop(ids, (json) => db().prepare(
      `SELECT iv.case_id, iv.id, iv.kind, iv.description, iv.status, iv.preset, iv.confirmed_at, iv.approval_state, iv.action_due, iv.followup_due,
              iv.moc_quy_che, iv.started_date, iv.cycle_started_on, iv.so_buoi, iv.ky_4_tuan_tu, iv.created_at, l.attempt_no AS moc_tu_so, CASE WHEN l.id IS NOT NULL THEN ${TUAN_MT_KE_SQL('l')} END AS moc_tu_tuan_ke, iv.performer_name, iv.superseded_by, iv.closed_reason, u.full_name AS performer_account
         FROM case_interventions iv LEFT JOIN users u ON u.id = iv.performer_user_id LEFT JOIN assessment_attempts l ON l.id = iv.moc_tu_luot
        WHERE iv.case_id IN (${DS_JSON}) AND iv.status != 'cancelled' ORDER BY iv.case_id, iv.id`).all(json) as any[]);
const docMocCase = (ids: readonly number[]) => theoLoGop(ids, (json) => db().prepare(
      `SELECT m.case_id, m.attempt_no, m.created_at, ${TUAN_MT_KE_SQL('a')} AS tuan_ke FROM case_milestones m LEFT JOIN assessment_attempts a ON a.id = m.attempt_id
        WHERE m.case_id IN (${DS_JSON}) AND m.kind IN ('opened', 'repeat') AND m.attempt_no IS NOT NULL ORDER BY m.case_id, m.created_at DESC, m.id DESC`).all(json) as any[]);
/** Đợt 20 Việc 3 (N387): bốn câu đọc không chờ nhau của `chiTietCaseMo`. */
export const docChiTietCase = (ids: readonly number[]): (() => unknown)[] => [() => sosCaseStateMany(ids), () => docGocCase(ids), () => docPaCase(ids), () => docMocCase(ids)];

export function chiTietCaseMo(cases: readonly MappedCase[]): Map<number, CaseChiTiet> {
  const out = new Map<number, CaseChiTiet>();
  const ds = cases.filter((c) => c.studentId !== null);
  if (!ds.length) return out;
  const homNay = demoToday();
  const ids = ds.map((c) => c.id);
  docTruoc(docChiTietCase(ids));
  const st = sosCaseStateMany(ids);
  const goc = new Map<number, any>(docGocCase(ids).map((r) => [r.id, r]));
  const paTheoCase = gom(docPaCase(ids));
  const mocTheoCase = gom(docMocCase(ids));

  const mtCuoi = mtCuoiCuaLoTrinh([...goc.values()].filter((g) => cua(paTheoCase, g.id).some((iv) => iv.moc_quy_che === 'until_exam')).map((g) => g.cycle_id));   // OV-13a (B): chữ mốc "đến MT{n}" khi chưa có ngày thi
  for (const c of ds) {
    const s = st.get(c.id);
    const g = goc.get(c.id);
    if (!s || !g) continue;
    const moc = cua(mocTheoCase, c.id);
    /* Cùng luật `mtKeVaTuan`: `moc_tu_luot`, rồi mốc opened/repeat mới nhất không muộn hơn PA (không có thì mốc cũ nhất), +1. */
    const mtKe = (iv: { created_at: string; moc_tu_so?: number | null; moc_tu_tuan_ke?: string | null }) => {
      if (iv.moc_tu_so != null) return { mtKe: iv.moc_tu_so + 1, tuanMtKe: iv.moc_tu_tuan_ke ?? null };
      const m = moc.find((x) => x.created_at <= iv.created_at) ?? moc[moc.length - 1];
      return { mtKe: m ? (m.attempt_no as number) + 1 : null, tuanMtKe: (m?.tuan_ke ?? null) as string | null };
    };
    const pas: PaCase[] = cua(paTheoCase, c.id).map((iv) => ({
      id: iv.id, ten: tenKhac(iv) ?? ((iv.description ?? '').trim() || (INTERVENTION_KIND_LABEL[iv.kind as InterventionKind] ?? iv.kind)), loai: iv.kind,
      batBuoc: iv.preset === 1, choXacNhan: iv.kind !== 'bo_tro' && iv.preset === 1 && !iv.confirmed_at && iv.status === 'planned' && !choDoiPa(iv),
      choDuyet: iv.approval_state === 'pending', xong: iv.status === 'completed', duocThay: conNoCuoi(iv),
      nguoi: iv.performer_account ?? iv.performer_name ?? null, moTa: moTaPa(iv).trim() || null,
      mocChu: iv.preset === 1
        ? mocChuPa({ span: iv.moc_quy_che ?? null, followupDue: iv.followup_due ?? null, ...mtKe(iv), daXacNhan: !!iv.confirmed_at, mtCuoi: mtCuoi.get(g.cycle_id) ?? null }, homNay) : null,
    }));
    const v4 = {
      status: c.status as 'open' | 'in_progress' | 'done', fromSos: s.fromSos, hasCause: s.hasCause, laMt: s.laMt, dismissed: !!s.dismissed, systemClosed: !!g.system_close_reason,
      choDuyetKhongTheoDoi: !!s.choDuyetKhongTheoDoi, coPaChoXacNhan: s.coPaChoXacNhan, choDoiPa: s.choDoiPa, hanXacNhan: s.dueOn, tam: s.tam, chonSos: s.chonSos, coPaChay: phaiChonPa(cua(paTheoCase, c.id)),
      lyDoHeThong: g.system_close_reason ? SYSTEM_CLOSE_REASON_LABEL[g.system_close_reason as keyof typeof SYSTEM_CLOSE_REASON_LABEL] ?? null : null,
    };
    const hanLapPa = hanThemPa({ detected_at: c.detectedAt, created_at: g.created_at, urgency: c.urgency, sos_level: c.sosLevel, kck: c.kck, han_them_pa: g.han_them_pa, het_pa: g.het_pa });   // OV-11c (HV-14): cùng hàm với Công việc
    const viecTiep = viecTiepCuaCase(v4, cua(paTheoCase, c.id).map((iv, i) => ({
      id: pas[i].id, ten: tenPaViecTiep(iv.kind, iv.description), batBuoc: pas[i].batBuoc, choXacNhan: pas[i].choXacNhan, xong: pas[i].xong,
      actionDue: iv.action_due ?? null, followupDue: iv.followup_due ?? null, choDuyet: pas[i].choDuyet, duocThay: pas[i].duocThay, mienPhi: iv.kind === 'bo_tro_mien_phi',
      ...kemKy(paKyCua(iv)),
    })), homNay, hanLapPa, !!g.het_pa);
    const laSosFt = c.originKind === 'mock' && c.classKind === 'ft';
    const mt = mtTenCase(moc.map((x) => x.attempt_no as number), c.attemptNo);
    /* Cùng `tenGiuaCua` (sosAuto.ts) — nhưng không hỏi DB từng Case; Case không có chủ đề thì không để chữ rỗng dính dấu cách. */
    const nhanMon = c.topicLabel ?? (c.category ? c.categoryLabel : null);
    const giua = (g.title ?? '').trim() || (nhanMon ? `${nhanMon} không đạt` : 'Không đạt');
    out.set(c.id, {
      id: c.id, studentId: c.studentId as number, topic: c.topic, sosLevel: c.sosLevel,
      tieuDe: laSosFt ? tenCaseSos({ mt: mt ?? null, giua, sos: c.sosLevel, kck: c.kck }) : c.title,
      tenSos: laSosFt ? { mt: mt ?? null, giua, sos: c.sosLevel, kck: !!c.kck } : null,
      nguyenNhan: c.primaryLabel, urgency: c.urgency,
      /* PR-S5F-b: bỏ "mở dd/mm" — thời gian trên màn ưu tiên mã tuần, và việc tiếp đã nói hạn. */
      moTu: c.urgency ? URGENCY_LABEL[c.urgency] ?? '' : '',
      trangThai: trangThaiCaseV4(v4, homNay), viecTiep,
      quaHan: !!viecTiep?.han && viecTiep.han < homNay,
      pas,
      banGiaoTu: c.homeClassId !== null && c.classId !== c.homeClassId ? c.classCode : null,
    });
  }
  return out;
}

/**
 * OV-12d: khối "Case & phương án" ở hồ sơ MT — Case sinh từ lượt (`sc.attempt_id`) + Case trượt lại ở lượt này (mốc `repeat`, `lapTu` = MT của lượt
 * gốc). Quyền xem như hồ sơ HV / Cần hỗ trợ: `ATTEMPT_VIEW` của lớp + em (GV Speaking chấm chéo xem lượt để chấm nhưng không thấy Case) và Case qua
 * `listCases` (đã lọc phạm vi); N253 (PR-40): Admin chi nhánh xem được (chỉ xem) như hồ sơ HV. `null` = không có khối. Số câu SQL cố định (`chiTietCaseMo`).
 */
/** Đợt 28b (`docTruoc`): câu đọc của `caseCuaLuot` + dòng Lịch sử của các Case đó (`dongLichSu` = `lichSuCaseCua`). `a` = dòng lượt (hàm: đọc sau). */
export function docCaseCuaLuot(p: Principal, a: () => { id: number; class_id: number | null; student_id: number }, dongLichSu: (ids: number[]) => unknown): (() => unknown)[] {
  const ds = lan(() => dongCaseCuaLuot(p, a())), ids = () => (ds() ?? []).map((c) => c.id);
  return [() => docLapCuaLuot(a().id), () => listCases(p, { studentId: a().student_id }),
    ...[0, 1, 2, 3].map((i) => () => { const x = ids(); if (x.length) docChiTietCase(x)[i](); }), () => { const x = ids(); if (x.length) dongLichSu(x); }];
}
const docLapCuaLuot = (attemptId: number) => db().prepare(`SELECT case_id FROM case_milestones WHERE attempt_id = ? AND kind = 'repeat'`).all(attemptId) as any[];
function dongCaseCuaLuot(p: Principal, a: { id: number; class_id: number | null; student_id: number }): MappedCase[] | null {
  if (!can(p, PERMISSIONS.ATTEMPT_VIEW, { classId: a.class_id, studentId: a.student_id })) return null;
  const lap = new Set(docLapCuaLuot(a.id).map((r) => r.case_id as number));
  return listCases(p, { studentId: a.student_id }).rows.filter((c) => c.attemptId === a.id || lap.has(c.id));
}
export function caseCuaLuot(p: Principal, a: { id: number; class_id: number | null; student_id: number }): (CaseChiTiet & { lapTu: number | null })[] | null {
  const ds = dongCaseCuaLuot(p, a);
  if (!ds) return null;
  const ct = chiTietCaseMo(ds);
  return ds.flatMap((c) => {
    const x = ct.get(c.id);
    return x ? [{ ...x, lapTu: c.attemptId !== a.id ? c.attemptNo : null }] : [];
  });
}
