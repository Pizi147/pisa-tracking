/**
 * HIỆU QUẢ PA THEO ĐIỂM MT SAU (39c) — hàm DUY NHẤT ghép mỗi PA với điểm kỹ năng ngay trước và điểm MT đầu tiên thi sau đó ít nhất một tuần.
 * Định nghĩa: `thiet-ke/HOP_DONG_SO_LIEU.md` mục 7. Màn 9 (`kyNangPa.ts`) cộng theo chi nhánh, màn 8 (`classes/kyNangLop.ts`) cộng theo lớp.
 * KHÔNG kiểm quyền — nơi gọi lọc HV và phạm vi. Không thay `ty-le-co-cai-thien` (mức GV chấm).
 */
import {
  FT_CASE_CATEGORIES, categoryOf, issueLabel, nhanBai, khoaBai, tenKhac,
  type DiemCap, type SoCap,
} from '../../../shared/domain/index.ts';
import { DS_JSON, db, theoLoJson } from '../db.ts';
import { addDays } from '../util.ts';
import { CASE_THAT, NOT_UNCONFIRMED_PRESET } from '../cases/sosState.ts';
import { unitResolver } from '../cases/effectiveness.ts';
import { danhGiaMon } from '../classes/phanTichLop.ts';
import { kyVongCuaLuot, loadBundle, type AttemptBundle } from '../fasttrack/attempts.ts';
import { allProgrammes, tenBaiLop } from '../normal/regular.ts';
import { evaluateAttemptRow, luotKck } from '../worklist/danhGia.ts';
import { luotTrongKhoang } from './tongHop.ts';

export const KHONG_PA = 'khong-pa';
export type CapDiem = {
  /** null = Case thật không có PA nào được tính (`loai` = `KHONG_PA`, `batDau` = ngày mở Case). */
  ivId: number | null; caseId: number; hv: number; loTrinh: number; kn: string;
  loai: string; tenRieng: string | null; nhomMa: string | null; nhomNhan: string | null; batDau: string;
  /** PA mới lên kế hoạch (`planned`, chưa có ngày bắt đầu): vẫn là "có PA", không được đo (`sau` = null). PTA 26/12. */
  chuaChay: boolean;
  classId: number; branchId: number; thuong: boolean; truoc: DiemCap | null; sau: DiemCap | null; dat: boolean | null;
};

export type DiemKn = DiemCap & { dat: boolean | null; /** Lớp thường: bản "Học lại dưới" của lượt (màu điểm, N590). */ mocNguong?: string | null };
/** Điểm từng kỹ năng của một lượt. FT: band + `danhGiaMon` (thiếu Overall → `dat` null). Lớp thường: % môn + ngưỡng đạt của lớp. */
export function diemCuaMotLuot(a: any, thuong: boolean, bundle: AttemptBundle): Map<string, DiemKn> {
  const out = new Map<string, DiemKn>();
  const lich = bundle.skillRows.get(a.id) ?? [];
  const tuanCua = (...ma: string[]) => lich.find((r) => ma.includes(r.skill) && r.week_start)?.week_start ?? a.week_start;
  if (thuong) {
    const ev = evaluateAttemptRow(a, bundle, allProgrammes());
    const lan = tenBaiLop(a.class_id, a.kind, a.attempt_no) ?? (a.kind === 'checkpoint' ? nhanBai(khoaBai(a.kind, a.attempt_no)) : a.kind === 'final' ? 'Final' : 'Progress');
    for (const [mon, x] of Object.entries(ev.skills)) {
      if (x.evaluable && x.v !== null) out.set(categoryOf(mon) ?? mon, { luot: a.id, lop: a.class_id ?? null, lan, tuan: tuanCua(mon), v: x.v, kv: ev.kyVong, dat: !x.under, mocNguong: ev.mocNguong });
    }
    return out;
  }
  const scores = bundle.scores.get(a.id) ?? [];
  const dat = new Map(danhGiaMon(a, scores, null, bundle.skips.get(a.id) ?? [], lich)?.mon.map((m) => [m.skill, m.dat]));
  for (const s of scores) {
    if (s.band === null || !(FT_CASE_CATEGORIES as readonly string[]).includes(s.skill)) continue;
    out.set(s.skill, { luot: a.id, lop: a.class_id ?? null, lan: `MT${a.attempt_no}`, tuan: tuanCua(s.skill, s.skill.replace(/\d$/, '')), v: s.band, kv: kyVongCuaLuot(a), dat: dat.get(s.skill) ?? null });
  }
  return out;
}

/** `tu` / `den`: ngày bắt đầu PA (Case không PA: ngày mở Case), gồm cả hai đầu. `gv`: người phụ trách Case. */
export function capDiemPa(q: { hv: readonly number[]; tu?: string | null; den?: string | null; gv?: number | null }): CapDiem[] {
  if (!q.hv.length) return [];
  const goc: any[] = [];
  theoLoJson([...new Set(q.hv)], (json) => goc.push(...db().prepare(
    `SELECT * FROM (
       SELECT sc.id AS case_id, sc.student_id, COALESCE(sc.cycle_id, a.cycle_id) AS cycle_id, sc.category, sc.topic, cy.khong_cam_ket AS kck,
              iv.id AS iv_id, iv.kind, iv.description, iv.status = 'planned' AND iv.started_date IS NULL AS chua_chay,
              IIF(iv.id IS NULL, date(COALESCE(sc.detected_at, sc.created_at), '+7 hours'),
                  substr(COALESCE(iv.started_date, iv.planned_date, date(iv.created_at, '+7 hours')), 1, 10)) AS bat_dau,
              ci.taxonomy_code, ci.taxonomy_version
         FROM sos_cases sc
         LEFT JOIN assessment_attempts a ON a.id = sc.attempt_id
         LEFT JOIN learning_cycles cy ON cy.id = COALESCE(sc.cycle_id, a.cycle_id)
         LEFT JOIN case_interventions iv ON iv.case_id = sc.id AND iv.status != 'cancelled' AND COALESCE(iv.approval_state, '') != 'pending' AND ${NOT_UNCONFIRMED_PRESET('iv')}
         LEFT JOIN case_issues ci ON ci.id = (SELECT MIN(x.id) FROM case_issues x WHERE x.case_id = sc.id AND x.role = 'primary')
        WHERE sc.student_id IN (${DS_JSON}) AND ${CASE_THAT('sc')} AND sc.origin_kind != 'backfill' AND (? IS NULL OR sc.owner_user_id = ?))
      WHERE cycle_id IS NOT NULL AND (? IS NULL OR bat_dau >= ?) AND (? IS NULL OR bat_dau <= ?)
      ORDER BY case_id, iv_id`,
  ).all(json, q.gv ?? null, q.gv ?? null, q.tu ?? null, q.tu ?? null, q.den ?? null, q.den ?? null) as any[]));
  if (!goc.length) return [];

  const noiHoc = unitResolver([...new Set(goc.map((r) => r.student_id as number))]);
  const luot: any[] = [];
  theoLoJson([...new Set(goc.map((r) => r.cycle_id as number))], (json) => luot.push(...luotTrongKhoang(
    `a.cycle_id IN (${DS_JSON}) AND a.status != 'cancelled' AND a.kind IN ('mock', 'progress', 'final', 'checkpoint')
      AND EXISTS (SELECT 1 FROM assessment_scores s WHERE s.attempt_id = a.id)`, [json])));   // lượt chưa có ô điểm nào không so được: khỏi đọc lịch của nó
  const bundle = loadBundle(luot.map((a) => a.id), { boCase: true });
  /* Lượt của từng lộ trình × loại lớp, chấm một lần dù HV có nhiều PA. */
  const diemCua = new Map<string, { a: any; diem: Map<string, DiemKn> }[]>();
  const theoLoTrinh = new Map<number, any[]>();
  for (const a of luot) (theoLoTrinh.get(a.cycle_id) ?? theoLoTrinh.set(a.cycle_id, []).get(a.cycle_id)!).push(a);
  const diemLoTrinh = (cy: number, thuong: boolean) => {
    const k = `${cy}|${thuong}`;
    let x = diemCua.get(k);
    if (!x) diemCua.set(k, x = (theoLoTrinh.get(cy) ?? []).filter((a) => (a.kind === 'mock') !== thuong).map((a) => ({ a, diem: diemCuaMotLuot(a, thuong, bundle) })));
    return x;
  };

  const out: CapDiem[] = [];
  for (const r of goc) {
    const noi = noiHoc(r.student_id, r.bat_dau);
    if (!noi) continue;
    const kn = (r.category ?? categoryOf(r.topic) ?? r.topic) as string | null;
    if (!kn || (!noi.ratio && !(FT_CASE_CATEGORIES as readonly string[]).includes(kn))) continue;
    const co = diemLoTrinh(r.cycle_id, noi.ratio).flatMap(({ a, diem }) => (diem.has(kn) ? [{ a, d: diem.get(kn)! }] : []))
      .sort((x, y) => x.d.tuan.localeCompare(y.d.tuan) || x.a.attempt_no - y.a.attempt_no);
    const truoc = co.filter((x) => x.d.tuan <= r.bat_dau).at(-1);
    const sauThi = co.find((x) => x.d.tuan >= addDays(r.bat_dau, 7));
    if (!noi.ratio && (truoc || sauThi ? [truoc, sauThi].some((x) => x && luotKck(x.a)) : r.kck)) continue;
    const chuaChay = r.chua_chay === 1, sau = chuaChay ? undefined : sauThi;
    const gon = (x?: { d: DiemKn }): DiemCap | null => (x ? { luot: x.d.luot, lop: x.d.lop, lan: x.d.lan, tuan: x.d.tuan, v: x.d.v, kv: x.d.kv } : null);
    out.push({
      ivId: r.iv_id ?? null, caseId: r.case_id, hv: r.student_id, loTrinh: r.cycle_id, kn,
      loai: r.iv_id === null ? KHONG_PA : r.kind === 'other' ? 'other_proposal' : r.kind, tenRieng: r.iv_id === null ? null : tenKhac(r),
      nhomMa: r.taxonomy_code ?? null, nhomNhan: r.taxonomy_code ? issueLabel(r.taxonomy_code, r.taxonomy_version) : null, batDau: r.bat_dau, chuaChay,
      classId: noi.classId, branchId: noi.branchId, thuong: noi.ratio, truoc: gon(truoc), sau: gon(sau), dat: sau ? sau.d.dat : null,
    });
  }
  return out;
}

/** HV vào mẫu số khi có CẢ điểm trước và điểm sau. */
export const coMtSau = (c: Pick<CapDiem, 'truoc' | 'sau'>): boolean => !!c.truoc && !!c.sau;
export const laTang = (c: Pick<CapDiem, 'truoc' | 'sau'>): boolean => coMtSau(c) && c.sau!.v > c.truoc!.v;
/** Mỗi ô (`khoa`) một HV một cặp: PA bắt đầu muộn nhất đã có MT sau, chưa có thì PA đã chạy bắt đầu muộn nhất, rồi mới tới PA chưa chạy. */
export function moiHvMotCap(ds: readonly CapDiem[], khoa: (c: CapDiem) => string): Map<string, CapDiem[]> {
  const out = new Map<string, Map<number, CapDiem>>();
  for (const c of ds) {
    const o = out.get(khoa(c)) ?? out.set(khoa(c), new Map()).get(khoa(c))!;
    const cu = o.get(c.hv);
    const hon = !cu || Number(coMtSau(c)) - Number(coMtSau(cu)) || Number(cu.chuaChay) - Number(c.chuaChay) || c.batDau.localeCompare(cu.batDau) || (c.ivId ?? c.caseId) - (cu.ivId ?? cu.caseId);
    if (hon === true || (hon as number) > 0) o.set(c.hv, c);
  }
  return new Map([...out].map(([k, o]) => [k, [...o.values()]]));
}
/** Nhận tập đã gọn mỗi HV một cặp (`moiHvMotCap`). */
export function demCap(ds: readonly CapDiem[]): SoCap {
  const sau = ds.filter(coMtSau);
  return { hv: ds.length, sau: sau.length, tang: sau.filter(laTang).length, dat: sau.filter((c) => c.dat === true).length };
}
