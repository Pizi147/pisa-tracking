import { db } from '../db.ts';
import { interventionKindsFor, NHAN_LOAI_PA_GOC,
  CASE_CATEGORY_SHORT, nguongMiniTest, hanGhiBu, paKyCua, categoryOf, type CaseCategory, type DongPa, type DongPaKy,
  INTERVENTION_KIND_LABEL, NGUONG_IT_DU_LIEU, NHAN_HO_KY_NANG, hoKyNang, issueBranchOf, issueLabel, loiKhoangTuan, mondayOfDate, nenDung,
  tuDauKhoang, tuanTrungVi, moTaPa, tenKhac,
  type ChuongTrinh, type DongHieuQuaPa, type HieuQuaPaKetQua, type HoKyNang, type InterventionKind,
} from '../../../shared/domain/index.ts';
import { addDays, badRequest, HttpError } from '../util.ts';
import type { Principal } from '../permissions.ts';
import { demoToday } from '../demoConfig.ts';
import { planOutcomes, planOutcomesUnattributed } from '../cases/effectiveness.ts';
import { parseObligation, rowsFor, PA_CHUA_CO_KET_QUA, type MetricRow } from '../worklist/metrics.ts';
import { phamViHoSoGv } from '../giaoVien/phamVi.ts';
import { phamViPhanTich } from './phamVi.ts';

/**
 * HIỆU QUẢ PA (PR-UX4, Q9–Q13; PR-Pb2-a T61, K1-23, P9, P9b) — hai phần:
 *   - PA DO GIÁO VIÊN THÊM (`preset = 0`): với từng VẤN ĐỀ (mã lỗi chính của Case), loại PA nào giúp em cải thiện; giữ "Nên dùng".
 *   - PA THEO QUY CHẾ (`preset = 1`, gồm Bổ trợ): FT theo SOS 1·2·3 → loại PA; lớp thường Bổ trợ Giữa khoá / sau Cuối khoá. Không xếp hạng.
 * Khuôn như `tongHop.ts`: `tinh()` giữ tập PA, bảng đọc độ dài, `oHieuQuaPa()` mở danh sách bằng chính `tinh()` — số và danh sách không lệch (G-10).
 */

/** CHỮ KÝ CHỐT (Hợp đồng a↔b): Pb2-b gọi `paCoKetQua` cho cột "PA hiệu quả". Không đổi tên/trường. */
export type LocPa = {
  branchIds: number[] | null; ct: ChuongTrinh; classId?: number | null;
  /** Thứ Hai tuần đầu / tuần cuối (gồm cả tuần `den`); `den = null` = tới hôm nay. */
  tu: string; den: string | null;
  /** Chỉ PA của Case do người này phụ trách (`sos_cases.owner_user_id`). */
  gv?: number | null;
};
type Plan = ReturnType<typeof planOutcomes>[number];
export type PaHieuQua = Plan & { quyChe: boolean; chuCase: number | null; sos: number | null; boTroSau: boolean };

/** Mọi PA đã kết thúc trong khoảng (theo ngày kết thúc PA — luật `planOutcomes`, Q16), gán theo nơi em học lúc làm PA (F03). */
function paTrongKhoang(l: LocPa): Plan[] {
  const all = planOutcomes({
    branchIds: l.branchIds, ratio: l.ct === 'thuong', classId: l.classId ?? null,
    fromDate: l.tu, toDate: l.den ? addDays(l.den, 6) : null,
  });
  return l.gv ? all.filter((r) => r.chuCase === l.gv) : all;
}

/** PA chưa ghi kết quả còn bổ sung được (PA đã bị thay thì không) — bảng này và Kỹ năng và phương án (39c). */
const chuaGhiCua = (rows: readonly Plan[]) => rows.filter((r) => r.group === 'undetermined' && !r.supersededBy).map((r) => r.id);
export const demChuaGhi = (l: LocPa): number => chuaGhiCua(paTrongKhoang(l)).length;

/** PA CÓ KẾT QUẢ (tiến bộ / không) trong phạm vi — MỘT hàm cho Hiệu quả PA lọc `gv` và cột "PA hiệu quả" của bảng giáo viên. */
export function paCoKetQua(l: LocPa): PaHieuQua[] {
  return paTrongKhoang(l).filter((r) => r.group !== 'undetermined').map((r) => ({ ...r, boTroSau: !!r.nhomBoTro?.startsWith('mt:') }));
}

export type FilterHieuQuaPa = {
  branchId?: number | null; ct: ChuongTrinh; classId?: number | null; soTuan: number;
  /** Tham số URL thô (Hợp đồng): `gv` = id người dùng; `tu`/`den` thắng `tg`. */
  gv?: string | number | null; tu?: string | null; den?: string | null;
};

function chunks<T>(list: T[]): T[][] {
  return Array.from({ length: Math.ceil(list.length / 400) }, (_, i) => list.slice(i * 400, i * 400 + 400));
}
const ngayGiua = (tu: string, den: string) =>
  Math.round((Date.parse(`${den.slice(0, 10)}T00:00:00Z`) - Date.parse(`${tu.slice(0, 10)}T00:00:00Z`)) / 86400000);

/**
 * "Chạy cùng PA khác" (P9b): PA có khoảng [bắt đầu, kết thúc] chồng lên một PA khác của CÙNG Case.
 * ponytail: chỉ xét PA có kết quả trong phạm vi đang xem (PA ngoài khoảng / chưa ghi kết quả không đếm) — đủ để đọc "k PA chạy cùng PA khác".
 */
function dongThoiCua(pa: Plan[]): Set<number> {
  const theoCase = new Map<number, Plan[]>();
  for (const x of pa) (theoCase.get(x.caseId) ?? theoCase.set(x.caseId, []).get(x.caseId)!).push(x);
  const out = new Set<number>();
  for (const ds of theoCase.values()) {
    for (const a of ds) for (const b of ds) {
      if (a.id >= b.id) continue;
      const [a0, a1, b0, b1] = [a.startedOn ?? a.day, a.day, b.startedOn ?? b.day, b.day].map((s) => s.slice(0, 10));
      if (a0 <= b1 && b0 <= a1) { out.add(a.id); out.add(b.id); }
    }
  }
  return out;
}

/** Đọc + kiểm bộ lọc (400 khi `gv`/`tu`/`den` sai). `gv` ngoài phạm vi người xem → rỗng, không lộ số (phủ định). */
export function docLoc(p: Principal, f: FilterHieuQuaPa) {
  const pv = phamViPhanTich(p, f.branchId ?? null, f.classId ?? null);
  const today = demoToday();
  let tu: string; let den: string | null = null; let theoKhoang = false;
  if (f.tu || f.den) {
    if (!f.tu) throw badRequest('Thiếu tuần đầu của khoảng.');
    den = f.den || null;
    const loi = loiKhoangTuan(f.tu, den ?? mondayOfDate(today));
    if (loi) throw badRequest(loi);
    tu = f.tu; theoKhoang = true;
  } else tu = tuDauKhoang(today, Math.min(Math.max(f.soTuan, 1), 52));

  let gv: { id: number; ten: string } | null = null; let rong = false;
  if (f.gv !== undefined && f.gv !== null && f.gv !== '') {
    const id = Number(f.gv);
    if (!Number.isInteger(id) || id <= 0) throw badRequest('Giáo viên không hợp lệ.');
    try {
      phamViHoSoGv(p, id);
      gv = { id, ten: (db().prepare(`SELECT full_name FROM users WHERE id = ?`).get(id) as any).full_name as string };
    } catch (e) {
      if (!(e instanceof HttpError)) throw e;
      rong = true;   // GV không tồn tại / ngoài chi nhánh người xem được → bảng rỗng
    }
  }
  const l: LocPa = {
    branchIds: f.branchId ? [f.branchId] : (pv.scope.all ? null : pv.scope.branchIds),
    ct: f.ct, classId: f.classId ?? null, tu, den, gv: gv?.id ?? null,
  };
  return { l, rong, scopeEmpty: pv.scopeEmpty, loc: { gv, tu, den, theoKhoang } };
}

const NHAN_QUY_CHE: Record<string, string> = {
  'qc:sos1': 'SOS 1', 'qc:sos2': 'SOS 2', 'qc:sos3': 'SOS 3',
  'qc:gk': 'Bổ trợ Progress Test', 'qc:mt': 'Bổ trợ sau Final Test', 'qc:khac': 'PA theo quy chế khác',
};
const THU_TU_QUY_CHE = Object.keys(NHAN_QUY_CHE);
/** PR-S6F-a Q8: hàng con (loại PA) của khối quy chế theo thứ tự cố định — không xếp theo số PA. */
/* CAU-HINH-CASE-SOS: thứ tự Quản trị xếp (loại hệ thống / mã cũ theo sau) — tính lúc gọi, không lúc nạp module. */
const thuTuLoai = () => [...interventionKindsFor().selfServe, ...interventionKindsFor().proposals, ...Object.keys(NHAN_LOAI_PA_GOC)];
/** PR-S6F-a Q20: PA GV thêm của Case chưa có lỗi chính — một hàng riêng để Σ hàng = tóm tắt = `paCoKetQua` (cột "PA hiệu quả" bảng GV). */
const KHOA_CHUA_PHAN_LOAI = 'chua-phan-loai';
/* ponytail: FT xếp theo mức SOS HIỆN TẠI của Case (Q22) — Case trượt lại thì PA cũ hiện ở hàng mức mới; ghi mức vào PA lúc sinh nếu cần mức lúc chạy. */
function khoaQuyChe(r: Plan, ct: ChuongTrinh): string {
  if (ct === 'ft') return r.sos && r.sos > 0 ? `qc:sos${Math.min(r.sos, 3)}` : 'qc:khac';
  if (r.nhomBoTro?.startsWith('gk:')) return 'qc:gk';
  if (r.nhomBoTro?.startsWith('mt:')) return 'qc:mt';
  return 'qc:khac';
}
const nhanKind = (kind: string) => INTERVENTION_KIND_LABEL[kind as InterventionKind] ?? kind;

function tinh(p: Principal, f: FilterHieuQuaPa) {
  const d = docLoc(p, f);
  const tap = new Map<string, Plan[]>();
  const nhan = new Map<string, string>();
  const conCua = new Map<string, Set<string>>();
  const maCua = new Map<string, { ma: string; ho: HoKyNang }>();
  const caseChuaPhanLoai = new Set<number>();
  const them = (khoa: string, ten: string, r: Plan, cha?: string) => {
    (tap.get(khoa) ?? tap.set(khoa, []).get(khoa)!).push(r);
    nhan.set(khoa, ten);
    if (cha) (conCua.get(cha) ?? conCua.set(cha, new Set()).get(cha)!).add(khoa);
  };
  if (d.rong) return { ...d, tap, nhan, conCua, maCua, caseChuaPhanLoai, chuaGhiIds: [] as number[], chuaRoNguonIds: [] as number[], dongThoi: new Set<number>() };

  const tatCa = paTrongKhoang(d.l);
  const rows = tatCa.filter((r) => r.group !== 'undetermined');
  /* Đúng luật của `plansNeedingEvaluation` (PA đã bị thay không tính) nhưng dùng lại CÙNG kết quả `planOutcomes` — không truy vấn lần hai. */
  const chuaGhiIds = chuaGhiCua(tatCa);
  const gvThem = rows.filter((r) => !r.quyChe);

  // Lỗi chính của các Case (PA GV thêm) — MỘT câu theo lô 400, lấy dòng có id nhỏ nhất.
  const loiChinh = new Map<number, string>();
  for (const chunk of chunks([...new Set(gvThem.map((r) => r.caseId))])) {
    for (const r of db().prepare(
      `SELECT case_id, taxonomy_code FROM case_issues
        WHERE role = 'primary' AND case_id IN (${chunk.map(() => '?').join(',')}) ORDER BY id DESC`,
    ).all(...chunk) as any[]) loiChinh.set(r.case_id, r.taxonomy_code);   // id giảm dần → dòng cuối ghi đè = id nhỏ nhất
  }
  for (const r of gvThem) {
    const ma0 = loiChinh.get(r.caseId);
    const ho = hoKyNang(ma0 ? issueBranchOf(ma0) : null) ?? hoKyNang(r.category);
    if (!ho && (r.category === 'tong_hop' || issueBranchOf(ma0) === 'tong_hop')) continue;   // Pre FOU không thuộc họ kỹ năng
    const ma = ma0 && issueBranchOf(ma0) ? ma0 : ho && ma0 ? `student.${ho}.other` : null;
    if (!ma || !ho) { caseChuaPhanLoai.add(r.caseId); them(KHOA_CHUA_PHAN_LOAI, 'Case chưa chọn nhóm nguyên nhân', r); continue; }
    const cha = `vd:${ma}`;
    them(cha, `${NHAN_HO_KY_NANG[ho]} · ${issueLabel(ma)}`, r);
    them(`${cha}|${r.kind}`, nhanKind(r.kind), r, cha);
    maCua.set(cha, { ma, ho });
  }
  for (const r of rows.filter((x) => x.quyChe)) {
    const cha = khoaQuyChe(r, d.l.ct);
    them(cha, NHAN_QUY_CHE[cha], r);
    if (d.l.ct === 'ft') them(`${cha}|${r.kind}`, nhanKind(r.kind), r, cha);   // lớp thường: một loại PA mỗi hàng, không tách con
  }

  /* P9: PA có kết quả mà không biết em học ở đâu lúc đó — không vào bảng nào, chỉ ở chân bảng. */
  const chuaRoNguonIds = planOutcomesUnattributed({
    branchIds: d.l.branchIds, ratio: d.l.ct === 'thuong', classId: d.l.classId ?? null, fromDate: d.l.tu, toDate: d.l.den ? addDays(d.l.den, 6) : null,
  }).filter((r) => r.group !== 'undetermined' && (!d.l.gv || r.chuCase === d.l.gv)).map((r) => r.id);

  return { ...d, tap, nhan, conCua, maCua, caseChuaPhanLoai, chuaGhiIds, chuaRoNguonIds, dongThoi: dongThoiCua(rows) };
}

type Tinh = ReturnType<typeof tinh>;

/** "Thời gian thường mất" (P9b): MỘT công thức cho cột bảng và thẻ chỉ số (V8-PT-2) — PA có cải thiện; dưới ngưỡng ít dữ liệu không hiện. */
export function tvTuanCua(pa: Pick<Plan, 'group' | 'startedOn' | 'outcomeOn'>[]): number | null {
  if (pa.length < NGUONG_IT_DU_LIEU) return null;
  return tuanTrungVi(pa.filter((x) => x.group === 'success' && x.startedOn && x.outcomeOn).map((x) => Math.max(0, ngayGiua(x.startedOn!, x.outcomeOn!))));
}
/** Mọi PA của hai bảng (mỗi PA đúng một khoá gốc) — CHÍNH tập cộng thành số thẻ chỉ số "PA có kết quả". */
const paCaHaiBang = (r: Tinh) => [...r.tap].filter(([k]) => !k.includes('|')).flatMap(([, pa]) => pa);

function dongOf(r: Tinh, khoa: string): DongHieuQuaPa {
  const pa = r.tap.get(khoa)!;
  const soPa = pa.length;
  return {
    khoa, nhan: r.nhan.get(khoa)!, soPa, caiThien: pa.filter((x) => x.group === 'success').length, hocVien: new Set(pa.map((x) => x.studentId)).size,
    itDuLieu: soPa < NGUONG_IT_DU_LIEU, tvTuan: tvTuanCua(pa), dongThoi: pa.filter((x) => r.dongThoi.has(x.id)).length, nenDung: false,
  };
}
const xepSo = (a: DongHieuQuaPa, b: DongHieuQuaPa) => b.soPa - a.soPa || a.nhan.localeCompare(b.nhan);

export function hieuQuaPa(p: Principal, f: FilterHieuQuaPa): HieuQuaPaKetQua {
  const r = tinh(p, f);
  const lon: DongHieuQuaPa[] = [];
  const quyChe: DongHieuQuaPa[] = [];
  for (const khoa of r.tap.keys()) {
    if (khoa.includes('|') || khoa === KHOA_CHUA_PHAN_LOAI) continue;
    const con = [...(r.conCua.get(khoa) ?? [])].map((k) => dongOf(r, k));
    if (khoa.startsWith('vd:')) {
      con.sort(xepSo);
      for (const c of con) c.nenDung = nenDung(c, con.filter((x) => x !== c));
      lon.push({ ...dongOf(r, khoa), con });
    } else {
      const thu = thuTuLoai();
      con.sort((a, b) => thu.indexOf(a.khoa.split('|')[1]) - thu.indexOf(b.khoa.split('|')[1]));
      quyChe.push({ ...dongOf(r, khoa), ...(con.length ? { con } : {}) });
    }
  }
  lon.sort(xepSo);
  quyChe.sort((a, b) => THU_TU_QUY_CHE.indexOf(a.khoa) - THU_TU_QUY_CHE.indexOf(b.khoa));
  const cong = (ds: DongHieuQuaPa[], k: 'soPa' | 'caiThien') => ds.reduce((s, x) => s + x[k], 0);
  const chinh = lon.filter((d) => d.soPa > 2);
  const it = lon.filter((d) => d.soPa <= 2);
  /* Q20: hàng "Case chưa chọn nhóm nguyên nhân" luôn đứng cuối bảng chính (không vào nhóm "vấn đề khác"), vào tóm tắt — không có "Nên dùng". */
  const chuaPhanLoai = r.tap.has(KHOA_CHUA_PHAN_LOAI) ? [dongOf(r, KHOA_CHUA_PHAN_LOAI)] : [];
  const tatCa = [...lon, ...chuaPhanLoai];
  return {
    gvThem: {
      tomTat: { paCoKetQua: cong(tatCa, 'soPa'), caiThien: cong(tatCa, 'caiThien'), vanDeDuDuLieu: lon.filter((d) => d.soPa >= NGUONG_IT_DU_LIEU).length },
      hang: [...chinh, ...chuaPhanLoai],
      gom: it.length ? { soVanDe: it.length, hang: it } : null,
    },
    quyChe: { tomTat: { paCoKetQua: cong(quyChe, 'soPa'), caiThien: cong(quyChe, 'caiThien') }, hang: quyChe },
    thoiGianThuongMat: tvTuanCua(paCaHaiBang(r)),   // V8-PT-2: +0 câu — từ cùng dòng đã nạp
    chuaGhiKetQua: r.chuaGhiIds.length,
    caseChuaPhanLoai: r.caseChuaPhanLoai.size,
    chuaRoNguon: r.chuaRoNguonIds.length,
    loc: r.loc,
    scopeEmpty: r.scopeEmpty,
  };
}

/** Danh sách của MỘT ô — tính lại bằng chính `tinh`. `dong` = khoá hàng; `cot` = `pa` | `cai-thien` | `hv`; hoặc `dong` đặc biệt. */
export function oHieuQuaPa(p: Principal, f: FilterHieuQuaPa & { dong: string; cot: string }):
  { n: number; tieuDe: string; rows: MetricRow[]; bangLuot?: true; kieu?: 'pa' } {
  const r = tinh(p, f);
  const sx = (xs: Iterable<number>) => [...xs].sort((a, b) => a - b);
  if (f.dong === 'chua-ghi-ket-qua') {
    const ids = sx(r.chuaGhiIds);
    return { n: ids.length, tieuDe: `${ids.length} PA chưa có kết quả`, rows: rowsFor('phuong-an', ids, PA_CHUA_CO_KET_QUA, p, true) };   // PANEL-MC (B6): kèm việc Ghi kết quả
  }
  if (f.dong === 'case-chua-phan-loai') {
    const ids = sx(r.caseChuaPhanLoai);
    return { n: ids.length, tieuDe: `${ids.length} Case chưa chọn nhóm nguyên nhân`, rows: rowsFor('case', ids) };
  }
  if (f.dong === 'chua-ro-nguon') {
    const ids = sx(r.chuaRoNguonIds);
    return { n: ids.length, tieuDe: `${ids.length} PA chưa rõ nơi học lúc làm PA`, ...bangPa(dongPa(ids)) };
  }
  /* V8-PT-2: `dong=tong` = thẻ chỉ số PA có kết quả · Có cải thiện. */
  const t = f.dong === 'tong' ? paCaHaiBang(r) : r.tap.get(f.dong);
  if (!t) throw badRequest('Không tìm thấy dòng này trong bảng — có thể bộ lọc vừa đổi.');
  if (f.cot !== 'pa' && f.cot !== 'cai-thien' && f.cot !== 'hv') throw badRequest(`Cột "${f.cot}" không hợp lệ.`);
  const [cha] = f.dong.split('|');
  const nhan = f.dong === 'tong' ? 'Hiệu quả PA' : cha === f.dong ? r.nhan.get(f.dong)! : `${r.nhan.get(cha)} · ${r.nhan.get(f.dong)}`;
  if (f.cot === 'hv') {
    /* PT-VP-PA (P-PA gộp theo em): một dòng một em — PA có kết quả GẦN NHẤT của em trong ô (cùng tập với số). */
    const moi = new Map<number, (typeof t)[number]>();
    for (const x of t) { const cu = moi.get(x.studentId); if (!cu || x.day > cu.day || (x.day === cu.day && x.id > cu.id)) moi.set(x.studentId, x); }
    const ids = sx(moi.keys());
    const pa = new Map(dongPa(ids.map((s) => moi.get(s)!.id)).map((r: any) => [r.pa.studentId as number, r]));
    return { n: ids.length, tieuDe: `${nhan} · ${ids.length} học viên`, ...bangPa(ids.map((s) => ({ ...pa.get(s)!, id: s }))) };
  }
  const ids = sx(t.filter((x) => f.cot === 'pa' || x.group === 'success').map((x) => x.id));
  return { n: ids.length, tieuDe: `${nhan} · ${ids.length} PA${f.cot === 'cai-thien' ? ' có cải thiện' : ''}`, ...bangPa(dongPa(ids)) };
}

/** PT-VP-PA: đầu panel bảng PA khi có dòng. */
export const bangPa = (rows: MetricRow[]) => ({ rows, ...(rows.length ? { bangLuot: true as const, kieu: 'pa' as const } : {}) });

/** Lớp hiện tại của em (ghi danh còn hiệu lực mới nhất), không có thì lớp của lượt sinh Case — cùng cách `rowsFor('phuong-an')`. */
const PA_SQL = `SELECT iv.id, iv.case_id, iv.kind, iv.description, iv.nhom_bo_tro, COALESCE(iv.started_date, iv.planned_date) AS bat_dau, iv.action_due,
        sc.student_id, s.full_name, sc.category, sc.topic, COALESCE(ou.full_name, pu.full_name, NULLIF(iv.performer_name, '')) AS nguoi,
        (SELECT fu.outcome FROM case_followups fu WHERE fu.intervention_id = iv.id AND fu.outcome IS NOT NULL ORDER BY fu.observed_on DESC, fu.id DESC LIMIT 1) AS kq,
        mt.ty_le AS mini, mt.ghi_luc AS mini_luc, lc.id AS lop_id, lc.code AS lop
   FROM case_interventions iv JOIN sos_cases sc ON sc.id = iv.case_id
   LEFT JOIN students s ON s.id = sc.student_id
   LEFT JOIN users pu ON pu.id = iv.performer_user_id
   LEFT JOIN users ou ON ou.id = sc.owner_user_id
   LEFT JOIN mini_test mt ON mt.nhom_bo_tro = iv.nhom_bo_tro AND mt.student_id = sc.student_id
   LEFT JOIN assessment_attempts a ON a.id = sc.attempt_id
   LEFT JOIN enrollments cur ON cur.id = (SELECT e.id FROM enrollments e WHERE e.student_id = sc.student_id AND e.status = 'active' ORDER BY e.id DESC LIMIT 1)
   LEFT JOIN classes lc ON lc.id = COALESCE(cur.class_id, a.class_id)
  WHERE iv.id IN `;

function napPa(ivIds: readonly number[]): Map<number, DongPa> {
  const out = new Map<number, DongPa>();
  const ds = [...new Set(ivIds)];
  for (let i = 0; i < ds.length; i += 400) {
    const lo = ds.slice(i, i + 400);
    for (const r of db().prepare(`${PA_SQL}(${lo.map(() => '?').join(',')})`).all(...lo) as any[]) {
      /* Kết quả cuối — cùng luật `planOutcomes`: PA bổ trợ sau Cuối khoá (`mt:`) chưa có kết quả tuần thì Mini Test quyết. */
      const kq = r.kq ?? (typeof r.nhom_bo_tro === 'string' && r.nhom_bo_tro.startsWith('mt:') && r.mini != null ? (r.mini >= nguongMiniTest(r.mini_luc) ? 'improved' : 'unchanged') : null);
      const cat = (r.category ?? categoryOf(r.topic)) as CaseCategory | null;
      out.set(r.id, {
        id: r.id, studentId: r.student_id, ten: r.full_name ?? '', classId: r.lop_id ?? null, lop: r.lop ?? '', caseId: r.case_id,
        kyNang: cat ? CASE_CATEGORY_SHORT[cat] ?? cat : null, loaiPa: tenKhac(r) ?? INTERVENTION_KIND_LABEL[r.kind as InterventionKind] ?? (r.description || r.kind),
        batDau: r.bat_dau ? String(r.bat_dau).slice(0, 10) : null, ketQua: kq, nguoiPhuTrach: r.nguoi ?? null, moTa: moTaPa(r) || null,
      });
    }
  }
  return out;
}

/**
 * PT-VP-PA (mockup v13 P-PA): dòng PA — Học viên · Lớp · Case (kỹ năng) · PA · Bắt đầu · Kết quả · Người phụ trách. Một câu theo lô, chỉ khi mở panel.
 * Thứ tự giữ như `ids` nơi gọi.
 */
export function dongPa(ids: readonly number[]): MetricRow[] {
  const pa = napPa(ids);
  return ids.filter((id) => pa.has(id)).map((id) => {
    const x = pa.get(id)!;
    return { id, title: x.ten, sub: '', href: `/hoc-vien/${x.studentId}`, pa: x } as MetricRow;
  });
}

/**
 * PT-VP-PA: dòng NGHĨA VỤ ghi kết quả PA (Phân tích GV "Việc đúng hạn", "Kết quả PA đúng hạn") — dòng PA + đợt · hạn (hạn đợt, kỳ ghi bù theo lưới hạn của PA) · ngày ghi đầu ·
 * đúng hạn / trễ n ngày. `dung` = tập đúng hạn của CHÍNH chỉ số (`dung-han-cap-nhat`).
 */
export function dongNghiaVu(ids: readonly number[], dung: ReadonlySet<number>, homNay: string): MetricRow[] {
  const ob = new Map(ids.map((id) => [id, parseObligation(id)]));
  const ivIds = [...new Set([...ob.values()].map((o) => o.interventionId))];
  const pa = napPa(ivIds);
  const ghi = new Map<string, { due: string | null; ghi: string | null }>();
  for (let i = 0; i < ivIds.length; i += 400) {
    const lo = ivIds.slice(i, i + 400);
    for (const r of db().prepare(
      `SELECT intervention_id AS iv, cycle_no AS cycle, MIN(cycle_due) AS due, MIN(observed_on) AS ghi FROM case_followups
        WHERE intervention_id IN (${lo.map(() => '?').join(',')}) AND cycle_no IS NOT NULL GROUP BY intervention_id, cycle_no`,
    ).all(...lo) as any[]) ghi.set(`${r.iv}|${r.cycle}`, { due: r.due ?? null, ghi: r.ghi ? String(r.ghi).slice(0, 10) : null });
  }
  const dongKy = new Map<number, DongPaKy>();
  for (let i = 0; i < ivIds.length; i += 400) {
    const lo = ivIds.slice(i, i + 400);
    for (const r of db().prepare(`SELECT id, action_due, started_date, cycle_started_on, so_buoi, followup_due, preset, closed_reason, ky_4_tuan_tu FROM case_interventions WHERE id IN (${lo.map(() => '?').join(',')})`).all(...lo) as any[]) dongKy.set(r.id, r);
  }
  const ngayCach = (a: string, b: string) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86_400_000);
  return ids.filter((id) => pa.has(ob.get(id)!.interventionId)).map((id) => {
    const o = ob.get(id)!;
    const g = ghi.get(`${o.interventionId}|${o.cycle}`);
    const iv = dongKy.get(o.interventionId) ?? { ky_4_tuan_tu: null };
    const goc = g?.due ?? iv.action_due ?? null;
    const han = goc ? hanGhiBu(goc, g?.ghi ?? homNay, paKyCua(iv))[o.k] ?? goc.slice(0, 10) : null;   // N469: kỳ thứ k theo lưới hạn của chính PA, cùng `obligations`
    const ok = dung.has(id);
    const x: DongPa = { ...pa.get(o.interventionId)!, id, dot: o.cycle, han, ngayGhi: g?.ghi ?? null, dungHan: ok,
      treNgay: ok || !han ? null : Math.max(0, ngayCach(han, g?.ghi ?? homNay)) };
    return { id, title: x.ten, sub: '', href: `/hoc-vien/${x.studentId}`, pa: x } as MetricRow;
  });
}
