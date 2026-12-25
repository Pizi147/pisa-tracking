import { tenChiNhanhNho } from '../platform/mocHeThong.ts';
import { DS_JSON, db, theoLoJson } from '../db.ts';
import { lan } from '../classes/dongHocVien.ts';
import {
  COT_BANG, COT_BANG_DON_VI, METRIC_UNIT_LABEL, PERMISSIONS, soSanhLop, tachBaiId, type ChuongTrinh, type CotBang,
} from '../../../shared/domain/index.ts';
import { forbidden, badRequest, loi } from '../util.ts';
import { bangLop, classScopeSql, scopeFor, type Principal } from '../permissions.ts';
import { latestAttempts, studentsInScope, ungVienLuotMoi } from './danhGia.ts';
import { sauThiTheoEm } from '../loTrinh/thiThat.ts';
import { demoToday } from '../demoConfig.ts';
import { coNho, datNho } from '../platform/nguCanhRequest.ts';
import { docBundle, loadBundle } from '../fasttrack/attempts.ts';
import { KEM_NO_DIEM } from './scoreDebt.ts';
import { locTheoChuongTrinh, lopCuaTap } from './chuongTrinh.ts';
import { docNoDiemBai, metricSet, nhomCaseChuaChot, rowsFor, type MetricRow } from './metrics.ts';
import { diemTuEval } from './diemDong.ts';
import { xuLyCaseMany } from '../cases/sosState.ts';
import { HV_DANG_HOC_SQL } from '../students/tamDung.ts';

/**
 * BẢNG "THEO CHI NHÁNH" (§3.2, mockup 02 phương án A; kiểm kê P5) — Học viên · Dưới kỳ vọng · SOS · Case mở · Thiếu PA học
 * thuật · Đủ dữ liệu đánh giá.
 *
 * KHÔNG ĐẾM LẠI. Năm tập gốc lấy từ `metricSet` (cùng hàm, cùng quyền, cùng chương trình với ô số); bảng chỉ CHIA chúng về
 * lớp: học viên theo lớp ĐANG học, Case theo LỚP CỦA LƯỢT TEST sinh ra Case (`lopCuaTap('case')` — CÙNG hàm bộ lọc khung dùng; PR-UXF-a:
 * Case từ lượt FT của em nay học lớp thường vẫn ở hàng lớp FT của lượt, nên Σ hàng = ô khung FT). Hàng tổng
 * là TẬP GỐC, không phải tổng các hàng — một em ở hai lớp có mặt ở cả hai hàng nhưng một lần ở tổng (HĐSL luật 4).
 * Học viên ở hàng tổng = DÂN SỐ của các chỉ số (`studentsInScope`, cùng bộ lọc chương trình), nên mọi cột học viên của
 * hàng tổng đều là tập con của nó; em mà lớp đang học không còn active nằm ở hàng "Lớp đã kết thúc" (UX-1).
 * Case mà lớp của lượt không nằm trong danh sách lớp của bảng (đã đóng) cũng ở hàng "Lớp đã kết thúc" — Σ hàng Case = hàng tổng.
 * Mỗi ô mở được danh sách qua `oBangChiNhanh`, tính lại bằng CHÍNH hàm này — số và danh sách không thể lệch.
 */
export type OBang = { n: number; mau?: number };
export type HangBang = {
  khoa: string; id: number; loai: 'chi-nhanh' | 'lop'; nhan: string; laFt: boolean | null;
  o: Record<CotBang, OBang>; lop?: HangBang[];
  /** OV-15h1: GVCN đang hiệu lực của lớp — chỉ hàng lớp ở chế độ "Lớp cần chú ý". */
  gvcn?: string | null;
  /** TQ-SOS-CN: id em SOS 2–3 của hàng chi nhánh (chế độ chú ý) — panel ô SOS 2–3 đọc đúng các em này khi bấm. */
  sos23?: number[];
};
type Tap = Record<CotBang, Set<number>> & { duDuLieuMau: Set<number> };
const tapRong = (): Tap => ({
  hocVien: new Set(), duoiKyVong: new Set(), sos: new Set(), caseMo: new Set(), thieuPa: new Set(), duDuLieu: new Set(), duDuLieuMau: new Set(),
  caseChuaChotHv: new Set(), caseChuaChot: new Set(),
  chuaDiem: new Set(), sos1: new Set(), sos2: new Set(), sos3: new Set(), daThiChoKq: new Set(),
});
const gop = (a: Tap, b: Tap) => { for (const k of Object.keys(a) as (keyof Tap)[]) for (const x of b[k]) a[k].add(x); };
const soCua = (t: Tap): Record<CotBang, OBang> => {
  const o = {} as Record<CotBang, OBang>;
  for (const c of COT_BANG) o[c] = { n: t[c].size };
  o.duDuLieu.mau = t.duDuLieuMau.size;
  return o;
};
const NHAN_COT: Record<CotBang, string> = {
  hocVien: 'Học viên', duoiKyVong: 'Dưới kỳ vọng', sos: 'SOS hiện tại', caseMo: 'Case đang mở', thieuPa: 'Case chưa có PA', duDuLieu: 'Tỷ lệ đủ dữ liệu',
  caseChuaChotHv: 'HV có Case chưa có PA', caseChuaChot: 'Case chưa có PA',
  chuaDiem: 'chưa điểm', sos1: 'SOS 1', sos2: 'SOS 2', sos3: 'SOS 3', daThiChoKq: 'Thi thật xong · chờ KQ',
};

/**
 * TL-TQ: các `metricSet` của bảng cùng nạp một lần — lớp của mọi em trong phạm vi, lịch + điểm của lượt mới nhất và lượt nợ điểm (cột chú ý) chung một lô.
 * Không đổi hàm tính: chỉ làm đầy bộ nhớ request, các hàm tập đọc lại 0 câu. Ngoài request GET (không có bộ nhớ) bỏ qua.
 */
function napTruocBang(p: Principal, base: { branchId: number | null; program: ChuongTrinh }, chuY: boolean | undefined) {
  if (!coNho()) return;
  const hv = studentsInScope(p, base.branchId);
  lopCuaTap('hoc-vien', hv);
  const kem = ungVienLuotMoi(hv, demoToday());
  if (chuY) { datNho(KEM_NO_DIEM, kem); metricSet(p, 'bai-qua-han-nhap-diem', base); }
  loadBundle(kem, { boCase: true });
}

/** Một chi nhánh: đã chọn, hoặc phạm vi chỉ có một chi nhánh (P5 "1 CN thì ưu tiên bảng lớp"). */
export function chiNhanhCuaBang(p: Principal, branchId?: number | null): number | null {
  const scope = scopeFor(p, PERMISSIONS.ANALYSIS_VIEW);
  return branchId ?? (!scope.all && scope.branchIds.length === 1 ? scope.branchIds[0] : null);
}
/** Các lớp đang chạy của bảng, đúng thứ tự hàng. */
function lopCuaBang(p: Principal, branchId: number | null, f: { ct: ChuongTrinh; chuY?: boolean }): any[] {
  const scope = scopeFor(p, PERMISSIONS.ANALYSIS_VIEW);
  const where = [`c.status = 'active'`];
  const args: unknown[] = [];
  if (!scope.all) {
    where.push(scope.branchIds.length ? `c.branch_id IN (${scope.branchIds.map(() => '?').join(',')})` : '1=0');
    args.push(...scope.branchIds);
  }
  if (branchId) { where.push('c.branch_id = ?'); args.push(branchId); }
  where.push('c.is_fast_track = ?'); args.push(f.ct === 'ft' ? 1 : 0);
  /* OV-15h1: GVCN đang hiệu lực (cùng câu, như cột GVCN của Học viên & Lớp) — chỉ khi chú ý. */
  const today = demoToday();
  const lop = db().prepare(
    `SELECT c.id, c.code, c.branch_id, c.is_fast_track, b.name AS branch_name${f.chuY ? `,
            (SELECT u.full_name FROM teacher_assignments ta JOIN users u ON u.id = ta.user_id
              WHERE ta.class_id = c.id AND ta.is_core = 1 AND ta.status = 'active' AND ta.effective_from <= ? AND (ta.effective_to IS NULL OR ta.effective_to >= ?)
              ORDER BY ta.id LIMIT 1) AS gvcn` : ''} FROM classes c
       JOIN branches b ON b.id = c.branch_id WHERE ${where.join(' AND ')}`,
  ).all(...(f.chuY ? [today, today] : []), ...args) as any[];
  return lop.sort((a, b) => soSanhLop({ code: a.code, branchId: a.branch_id }, { code: b.code, branchId: b.branch_id }));   // PR-UXF-a U1
}
/** HV đang học (chưa lưu trữ) của các lớp. */
const hvCuaLop = (lop: any[]): any[] => (lop.length ? db().prepare(
  `SELECT e.class_id, e.student_id FROM enrollments e JOIN students s ON s.id = e.student_id
        WHERE e.status = 'active' AND s.archived_at IS NULL AND e.class_id IN (${DS_JSON})`,
).all(JSON.stringify(lop.map((c) => c.id))) as any[] : []);

/** Đợt 28b (`docTruoc`): câu đọc của `tinh` không chờ nhau. Lịch + điểm chỉ khai MỘT lô, đúng lô của `napTruocBang`; phần cần lô đó gọi `napTruocBang` trước. */
export function docBangChiNhanh(p: Principal, f: { branchId?: number | null; ct: ChuongTrinh; chuY?: boolean; chiSos?: boolean }): (() => unknown)[] {
  if (scopeFor(p, PERMISSIONS.ANALYSIS_VIEW).none) return [];
  const today = demoToday(), base = { branchId: chiNhanhCuaBang(p, f.branchId), program: f.ct }, chuY = f.chuY && !f.chiSos;
  const hv = lan(() => studentsInScope(p, base.branchId)), kem = lan(() => ungVienLuotMoi(hv(), today)), lop = lan(() => lopCuaBang(p, base.branchId, f));
  const no = chuY ? docNoDiemBai(p, base.branchId, today) : null;
  const loDiem = () => { const k = kem(); return [...(no?.luot() ?? []), ...k]; };
  const sos = () => { loadBundle(loDiem(), { boCase: true }); return new Set(metricSet(p, 'hv-sos-hien-tai', base).ids); };
  return [
    lop, () => hvCuaLop(lop()), () => lopCuaTap('hoc-vien', hv()), kem, ...(no?.doc ?? []), ...docBundle(loDiem, true),
    () => napTruocBang(p, base, chuY), () => lopCuaSos(p, base.branchId, sos(), today), () => lopDangHoc(sos()),
    ...(chuY ? [() => { napTruocBang(p, base, chuY); emLopCuaBai(metricSet(p, 'bai-qua-han-nhap-diem', base).ids); }] : []),
    ...(f.chiSos ? [] : [() => metricSet(p, 'case-mo', base), () => tapCaseQl(metricSet(p, 'case-mo', base).ids, metricSet(p, 'case-cho-xac-dinh-nguyen-nhan', base))]),
    ...(chuY && f.ct === 'ft' ? [() => sauThiTheoEm(locTheoChuongTrinh('hoc-vien', hv(), f.ct), today)] : []),
  ];
}

/** Tập gốc theo hàng (bảng chi nhánh / lớp) — xuất cho phép kiểm L-2. */
/** Quyền xem bảng (403) — nơi gọi kiểm trước khi gửi trước câu đọc. */
export function requireBang(p: Principal): void {
  if (scopeFor(p, PERMISSIONS.ANALYSIS_VIEW).none) throw forbidden('Bảng này dành cho Head.');
}
export function tinh(p: Principal, f: { branchId?: number | null; ct: ChuongTrinh; chuY?: boolean; chiSos?: boolean }) {
  requireBang(p);
  const branchId = chiNhanhCuaBang(p, f.branchId);
  const base = { branchId, program: f.ct };
  napTruocBang(p, base, f.chuY && !f.chiSos);
  /* NHẸ HƠN PR-3 (`chiSos`, Tổng quan v23): chỉ cần SOS 1 / 2 / 3 theo lớp — bỏ các tập trang không hiện (dưới kỳ vọng, Case, độ phủ, nợ điểm, đã thi chờ KQ): ô của chúng = 0. */
  const rong = { ids: [] as number[], numeratorIds: [] as number[], byKind: {} as Record<string, number[]> };
  const duoi = f.chiSos ? rong : metricSet(p, 'hv-duoi-ky-vong-mon', base);
  const sos = metricSet(p, 'hv-sos-hien-tai', base);
  const caseMo = f.chiSos ? rong : metricSet(p, 'case-mo', base);
  const thieu = f.chiSos ? rong : metricSet(p, 'case-thieu-pa', base);
  const phu = f.chiSos ? rong : metricSet(p, 'do-phu-danh-gia', base);
  /* OV-15d: Case chưa chốt PA — CÙNG tập ô số Tổng quan (`case-cho-xac-dinh-nguyen-nhan`); HV = em của các Case đó (một câu). */
  const chot = f.chiSos ? rong : metricSet(p, 'case-cho-xac-dinh-nguyen-nhan', base);

  const today = demoToday();
  const lop = lopCuaBang(p, branchId, f);

  const tapLop = new Map<number, Tap>();
  for (const c of lop) tapLop.set(c.id, tapRong());
  for (const r of hvCuaLop(lop)) tapLop.get(r.class_id)!.hocVien.add(r.student_id);
  const hvSet = (xs?: number[]) => new Set(xs ?? []);
  const sDuoi = hvSet(duoi.ids), sSos = hvSet(sos.ids), sDu = hvSet(phu.numeratorIds), sMau = hvSet(phu.ids);
  for (const t of tapLop.values()) {
    for (const sid of t.hocVien) {
      if (sDuoi.has(sid)) t.duoiKyVong.add(sid);
      if (sDu.has(sid)) t.duDuLieu.add(sid);
      if (sMau.has(sid)) t.duDuLieuMau.add(sid);
    }
  }
  const { emCase, caseMoIds, chotIds } = tapCaseQl(caseMo.ids, chot);
  const lopCuaCase = lopCuaTap('case', [...new Set([...caseMo.ids, ...thieu.ids, ...chot.ids])]);
  for (const id of caseMoIds) { const l = lopCuaCase.get(id)?.classId; if (l && tapLop.has(l)) tapLop.get(l)!.caseMo.add(id); }
  for (const id of thieu.ids) { const l = lopCuaCase.get(id)?.classId; if (l && tapLop.has(l)) tapLop.get(l)!.thieuPa.add(id); }
  for (const id of chotIds) {
    const l = lopCuaCase.get(id)?.classId;
    if (!l || !tapLop.has(l)) continue;
    tapLop.get(l)!.caseChuaChot.add(id);
    if (emCase.get(id)) tapLop.get(l)!.caseChuaChotHv.add(emCase.get(id)!);
  }

  /* L-2 (PTA 02/12): SOS chia theo `lopCuaSos` (FT đi theo HV · lớp thường theo lớp phát sinh, HV đã rời lớp không vào hàng lớp nào) — cùng hồ sơ lớp; phần không vào
     hàng nào dồn hàng dư (Σ hàng = tổng). */
  const lopSos = lopCuaSos(p, base.branchId, sSos, today);
  for (const sid of sSos) tapLop.get(lopSos.get(sid)!)?.sos.add(sid);
  const tongTap = tapRong();
  const danSo = new Set(locTheoChuongTrinh('hoc-vien', studentsInScope(p, branchId), f.ct));
  danSo.forEach((x) => tongTap.hocVien.add(x));
  sDuoi.forEach((x) => tongTap.duoiKyVong.add(x)); sSos.forEach((x) => tongTap.sos.add(x));
  caseMoIds.forEach((x) => tongTap.caseMo.add(x)); thieu.ids.forEach((x) => tongTap.thieuPa.add(x));
  sDu.forEach((x) => tongTap.duDuLieu.add(x)); sMau.forEach((x) => tongTap.duDuLieuMau.add(x));
  chotIds.forEach((x) => { tongTap.caseChuaChot.add(x); if (emCase.get(x)) tongTap.caseChuaChotHv.add(emCase.get(x)!); });
  if (f.chuY) chiaCotChuY(p, base, f.ct === 'ft', tapLop, tongTap, sSos, lopSos, today, f.chiSos);

  /* UX-1: phần của tập gốc không rơi vào hàng lớp nào (Case / em của lớp đã kết thúc) gom vào MỘT hàng — Σ hàng = hàng tổng. */
  const conLai = tapRong();
  for (const k of Object.keys(conLai) as (keyof Tap)[]) {
    const coHang = new Set<number>();
    for (const t of tapLop.values()) for (const x of t[k]) coHang.add(x);
    for (const x of tongTap[k]) if (!coHang.has(x)) conLai[k].add(x);
  }
  const hangConLai = Object.values(conLai).some((x) => x.size > 0)
    ? { khoa: 'ket-thuc', id: 0, loai: 'lop' as const, nhan: conLai.sos.size ? 'Lớp đã kết thúc · HV đã chuyển lớp' : 'Lớp đã kết thúc', laFt: null, tap: conLai } : null;
  /* UX-1: lớp không có em và không có số nào — không hiện hàng toàn 0. */
  const lopHien = lop.filter((c) => Object.values(tapLop.get(c.id)!).some((x) => x.size > 0));

  const hangLop = (c: any) => ({ khoa: `lop:${c.id}`, id: c.id, loai: 'lop' as const, nhan: c.code, laFt: !!c.is_fast_track, tap: tapLop.get(c.id)!,
    ...(f.chuY ? { gvcn: (c.gvcn ?? null) as string | null } : {}) });
  let cheDo: 'chi-nhanh' | 'lop';
  let hang: { khoa: string; id: number; loai: 'chi-nhanh' | 'lop'; nhan: string; laFt: boolean | null; tap: Tap; lop?: ReturnType<typeof hangLop>[] }[];
  if (branchId) {
    cheDo = 'lop';
    hang = lopHien.map(hangLop);
  } else {
    cheDo = 'chi-nhanh';
    const theoCn = new Map<number, { nhan: string; lop: ReturnType<typeof hangLop>[] }>();
    for (const c of lopHien) {
      if (!theoCn.has(c.branch_id)) theoCn.set(c.branch_id, { nhan: c.branch_name, lop: [] });
      theoCn.get(c.branch_id)!.lop.push(hangLop(c));
    }
    hang = [...theoCn.entries()].map(([id, x]) => {
      const t = tapRong();
      for (const l of x.lop) gop(t, l.tap);
      return { khoa: `cn:${id}`, id, loai: 'chi-nhanh' as const, nhan: x.nhan, laFt: null, tap: t, lop: x.lop };
    });
  }
  const tenChiNhanh = branchId ? (lop[0]?.branch_name ?? tenChiNhanhNho(branchId)) : null;
  /* OV-15h1 (C23): phân rã Case chưa chốt PA của hàng tổng — cùng tập `chot` (nhóm của chỉ số, đã lọc khung). */
  const giu = new Set(chotIds);
  const phanRa = f.chuY ? Object.fromEntries(Object.entries(chot.byKind ?? {}).map(([k, v]) => [k, v.filter((x) => giu.has(x)).length])) : null;
  return { cheDo, hang, hangConLai, tongTap, tenChiNhanh, branchId, phanRa };
}

/*
 * AUDIT-1611 P1-06 (+ B2-14): "Case chưa có PA" = ngoặc "Chưa có PA" của panel (Chờ mô tả + Chờ chọn PA — bỏ nhóm `paXong` "Chờ kết quả cuối", cùng
 * `buocCuaDong`), chỉ em ĐANG HỌC (em Tạm dừng: Case giữ nguyên nhưng không đếm — như SOS, HV & Lớp, Công việc). "Case đang mở" cùng lọc em đang học.
 * MỘT hàm cho Tổng quan (bảng chi nhánh / lớp) và Báo cáo Phân tích. Một câu: em của Case + trạng thái em.
 */
export function tapCaseQl(caseMo: readonly number[], chot: { ids: number[]; byKind?: Record<string, number[]> }) {
  const emCase = new Map<number, number>();
  const khongHoc = new Set<number>();
  theoLoJson([...new Set([...caseMo, ...chot.ids])], (json) => {
    for (const r of db().prepare(`SELECT sc.id, sc.student_id, (${HV_DANG_HOC_SQL('s')}) AS hoc FROM sos_cases sc JOIN students s ON s.id = sc.student_id WHERE sc.id IN (${DS_JSON})`)
      .all(json) as any[]) { emCase.set(r.id, r.student_id); if (!r.hoc) khongHoc.add(r.id); }
  });
  const paXong = new Set(chot.byKind?.paXong ?? []);
  return { emCase, caseMoIds: caseMo.filter((id) => !khongHoc.has(id)), chotIds: chot.ids.filter((id) => !khongHoc.has(id) && !paXong.has(id)) };
}

/** `branchId` là chi nhánh ĐÃ GIẢI (đã chọn, hoặc QL một chi nhánh được server tự khoanh) — web dùng nó cho bảng Theo giáo viên. */
export function bangChiNhanh(p: Principal, f: { branchId?: number | null; ct: ChuongTrinh; chuY?: boolean; /** NHẸ HƠN PR-3: chỉ SOS (Tổng quan v23). */ chiSos?: boolean }): {
  cheDo: 'chi-nhanh' | 'lop'; hang: HangBang[]; conLai: HangBang | null; tong: Record<CotBang, OBang>; tenChiNhanh: string | null; branchId: number | null;
  /** OV-15h1: chỉ ở chế độ chú ý — số Case mỗi nhóm `NHOM_CASE_CHUA_CHOT`, cộng = `tong.caseChuaChot`. */
  phanRa?: Record<string, number> | null;
} {
  const r = tinh(p, f);
  const gon = (h: any): HangBang => ({
    khoa: h.khoa, id: h.id, loai: h.loai, nhan: h.nhan, laFt: h.laFt, o: soCua(h.tap), lop: h.lop?.map(gon), ...('gvcn' in h ? { gvcn: h.gvcn } : {}),
    ...(f.chuY ? { sos23: [...new Set([...h.tap.sos2, ...h.tap.sos3])].sort((a: number, b: number) => a - b) } : {}),
  });
  return { cheDo: r.cheDo, hang: r.hang.map(gon), conLai: r.hangConLai && gon(r.hangConLai), tong: soCua(r.tongTap), tenChiNhanh: r.tenChiNhanh, branchId: r.branchId,
    ...(f.chuY ? { phanRa: r.phanRa } : {}) };
}

/** Danh sách của MỘT ô — tính lại bằng chính `tinh`, nên danh sách luôn đúng bằng con số (G-10). */
export function oBangChiNhanh(p: Principal, f: { branchId?: number | null; ct: ChuongTrinh; cot: string; khoa: string;
  /** OV-15h1: ô của bảng "Lớp cần chú ý" (`chuY=1`) — cùng chế độ bảng đã vẽ, số = số dòng ở cả hai bảng. */ chuY?: boolean }):
  { n: number; unit: string; tieuDe: string; rows: MetricRow[] } {
  if (!(COT_BANG as readonly string[]).includes(f.cot)) throw loi(400, 'Cột "{cot}" không có trong bảng.', { cot: f.cot });
  const cot = f.cot as CotBang;
  const r = tinh(p, f);
  let tap: Tap | null = null; let noi = '';
  if (f.khoa === 'tong') { tap = r.tongTap; noi = r.tenChiNhanh ? `cả ${r.tenChiNhanh}` : 'tất cả chi nhánh'; }
  if (f.khoa === 'ket-thuc' && r.hangConLai) { tap = r.hangConLai.tap; noi = r.hangConLai.nhan; }
  for (const h of r.hang) {
    if (h.khoa === f.khoa) { tap = h.tap; noi = h.nhan; }
    for (const l of h.lop ?? []) if (l.khoa === f.khoa) { tap = l.tap; noi = l.nhan; }
  }
  if (!tap) throw badRequest('Không tìm thấy hàng này trong bảng — có thể bộ lọc vừa đổi.');
  const ids = [...tap[cot]].sort((a, b) => a - b);
  const unit = COT_BANG_DON_VI[cot];
  /* M6 6b-2 (Q3, Q4): "Case chưa chốt PA" — dòng mang việc tiếp (`kemViec`, `lam` = người xem làm được; máy chủ vẫn kiểm khi lưu) + nhóm phân rã
     (`nhomCaseChuaChot`, cùng hàm của `phanRa`). Cột khác giữ chỉ đọc (G8). */
  const caseViec = cot === 'caseChuaChot';
  const rows = rowsFor(unit, ids, undefined, p, caseViec);
  const nhom = caseViec ? nhomCaseChuaChot(ids, xuLyCaseMany(ids, demoToday())) : null;
  return { n: ids.length, unit, tieuDe: `${ids.length} ${METRIC_UNIT_LABEL[unit]} — ${NHAN_COT[cot]} · ${noi}`,
    rows: nhom ? rows.map((x) => ({ ...x, nhom: nhom.get(x.id) ?? null })) : rows };
}

/**
 * TQ-SOS-CN (backlog GD-14, mockup ⑧ T3 "SOS 2–3 bấm được"): panel em SOS 2–3 của MỘT ô bảng "Theo chi nhánh" — chỉ đọc khi bấm.
 * Tập em đi kèm bảng (`HangBang.sos23`, đã có trong bộ nhớ khi tính số — 0 câu thêm lúc mở trang); panel KHÔNG tính lại cả chi nhánh (đo: 3 358 dòng
 * dữ liệu ×3) mà chỉ: (1) giữ em trong phạm vi người xem (+ đúng chi nhánh khi có) — một câu theo đúng các em; (2) đánh giá lượt mới nhất CỦA các em đó,
 * giữ SOS ≥ 2 (danh sách luôn đúng tại lúc bấm). QL chi nhánh khác → 403; Quản trị / CX mọi chi nhánh. Thứ tự cố định: SOS 3 → SOS 2 → id em.
 */
export function sos23ChiNhanh(p: Principal, f: { branchId: number | null; ids: readonly number[];
  /** PR-15 K1-01 / K1-21: ô SOS 2–3 của CẢ phạm vi — CHÍNH tập `hv-sos-hien-tai` mà `bangChiNhanh` chia ra SOS 1 / 2 / 3 của Tình hình (gồm em lớp đã kết thúc /
   *  đã chuyển lớp); bỏ `ids`. Khác null = chương trình của công tắc. */ tong?: ChuongTrinh | null }): { n: number; unit: 'hoc-vien'; tieuDe: string; rows: MetricRow[] } {
  const pt = scopeFor(p, PERMISSIONS.ANALYSIS_VIEW);
  if (pt.none || (f.branchId && !pt.all && !pt.branchIds.includes(f.branchId))) throw forbidden('Bạn không xem được chi nhánh này.');
  const xin = f.tong ? [] : [...new Set(f.ids)].filter((x) => Number.isInteger(x) && x > 0).slice(0, 2000);
  const giu = new Set<number>(f.tong ? metricSet(p, 'hv-sos-hien-tai', { branchId: f.branchId, program: f.tong }).ids : []);
  if (xin.length) {
    const cs = classScopeSql(scopeFor(p, PERMISSIONS.ATTEMPT_VIEW));
    const thuCn = f.branchId ? ' AND c.branch_id = ?' : '';
    theoLoJson(xin, (json) => {
      for (const r of db().prepare(
        `SELECT DISTINCT e.student_id FROM enrollments e JOIN classes c ON c.id = e.class_id
          WHERE e.status = 'active' AND e.student_id IN (${DS_JSON}) AND ${cs.sql}${thuCn}`,
      ).all(json, ...cs.params, ...(f.branchId ? [f.branchId] : [])) as any[]) giu.add(r.student_id);
    });
  }
  const ev = latestAttempts([...giu].sort((a, b) => a - b), 'valid', demoToday());
  const muc = (sid: number) => Math.min(3, ev.get(sid)?.sosLevel ?? 0);
  const ids = [...giu].filter((sid) => muc(sid) >= 2).sort((a, b) => muc(b) - muc(a) || a - b);
  const ten = f.branchId ? tenChiNhanhNho(f.branchId) ?? '' : '';
  const rows = rowsFor('hoc-vien', ids, 'hv-sos-hien-tai', p, false, new Map(ids.map((sid) => [sid, diemTuEval(ev.get(sid)!)])))
    .map((r) => ({ ...r, sos: { muc: muc(r.id), tam: !!ev.get(r.id)?.provisional } }));   // PTA rà #1710: dòng ghi rõ mức (0 câu thêm)
  return { n: ids.length, unit: 'hoc-vien', tieuDe: `${ids.length} HV — SOS 2–3${ten ? ` · ${ten}` : ''}`, rows };
}

/**
 * L-2 (PTA 02/12, N83 + N48): MỘT hàm "lớp của SOS hiện tại" — lượt SOS = lượt mới nhất hợp lệ (`latestAttempts`, cùng lời gọi của `hvSosHienTai` → trúng bộ nhớ request):
 *   · lượt ở chính lớp đang học (HV ở nguyên) → lớp đó;
 *   · FT chuyển giữa khoá (lớp của lượt FT, lớp đang học FT) → SOS ĐI THEO HV (như Mock đi theo) → lớp đang học — cùng hồ sơ lớp (roster `standingFor` theo HV);
 *   · lớp thường chuyển lớp trong cùng lộ trình (lên lộ trình mới thì hết Đang SOS — N424) → lượt thuộc lớp phát sinh, mà hàng lớp cũ không đếm HV đã rời (N48, khớp hồ sơ lớp cũ) và lớp mới chưa có lượt
 *     → `null`: không vào hàng lớp nào, dồn hàng dư "HV đã chuyển lớp" (Σ hàng = tổng);
 *   · lượt không gắn lớp → lớp đang học.
 * Hai câu cho cả tập (lớp của lượt · ghi danh đang học); FT / thường từ `bangLop` (nhớ tiến trình).
 */
export function lopCuaSos(p: Principal, branchId: number | null, sos: ReadonlySet<number>, today: string): Map<number, number | null> {
  const ev = latestAttempts(studentsInScope(p, branchId), 'valid', today);
  const luot = [...sos].map((sid) => ev.get(sid)?.attemptId).filter((x): x is number => x != null);
  const lopLuot = new Map<number, number | null>();
  theoLoJson(luot, (json) => {
    for (const a of db().prepare(`SELECT id, class_id FROM assessment_attempts WHERE id IN (${DS_JSON})`).all(json) as any[]) lopLuot.set(a.id, a.class_id ?? null);
  });
  const dangHoc = lopDangHoc(sos);
  const lop = bangLop();
  const out = new Map<number, number | null>();
  for (const sid of sos) {
    const a = ev.get(sid)?.attemptId;
    const lp = a != null ? lopLuot.get(a) ?? null : null, dh = dangHoc.get(sid) ?? null;
    out.set(sid, lp == null || lp === dh ? dh : dh != null && lop.get(lp)?.isFastTrack && lop.get(dh)?.isFastTrack ? dh : null);
  }
  return out;
}
/** Lớp đang học của các em. */
function lopDangHoc(sos: ReadonlySet<number>): Map<number, number> {
  const dangHoc = new Map<number, number>();
  theoLoJson([...sos], (json) => {
    for (const r of db().prepare(`SELECT student_id, MAX(class_id) AS class_id FROM enrollments WHERE status = 'active' AND student_id IN (${DS_JSON}) GROUP BY student_id`).all(json) as any[]) dangHoc.set(r.student_id, r.class_id);
  });
  return dangHoc;
}
/** Em + lớp của lượt có các bài này. */
function emLopCuaBai(bai: number[]): { student_id: number; class_id: number }[] {
  const out: any[] = [];
  theoLoJson([...new Set(bai.map((b) => tachBaiId(b).attemptId))], (json) => {
    out.push(...db().prepare(`SELECT student_id, class_id FROM assessment_attempts WHERE id IN (${DS_JSON})`).all(json) as any[]);
  });
  return out;
}

/**
 * OV-15h1 — cột "Lớp cần chú ý" (mockup 3), mỗi cột là tập của một hàm sẵn có, chia về lớp như cột cũ:
 *  · Chưa điểm: HV có bài trong `bai-qua-han-nhap-diem` (= "bài trễ chấm") — theo LỚP CỦA LƯỢT (nơi nợ điểm, như Trễ chấm theo GV);
 *  · SOS 1 / 2 / 3: mức của lượt mới nhất hợp lệ — cùng `latestAttempts` của `hv-sos-hien-tai` (nhớ trong request), Σ = cột SOS;
 *  · Đã thi · chờ KQ (FT): `sauThiTheoEm` (cùng nhãn bảng lớp Học viên & Lớp, OV-14b) trên dân số của bảng.
 */
function chiaCotChuY(p: Principal, base: { branchId: number | null; program: ChuongTrinh }, ft: boolean, tapLop: Map<number, Tap>, tong: Tap, sSos: Set<number>,
  lopSos: ReadonlyMap<number, number | null>, today: string, chiSos?: boolean) {
  const theoHv = (cot: CotBang, hv: Iterable<number>) => {
    const s = new Set(hv);
    for (const x of s) tong[cot].add(x);
    for (const t of tapLop.values()) for (const sid of t.hocVien) if (s.has(sid)) t[cot].add(sid);
  };
  const ev = latestAttempts(studentsInScope(p, base.branchId), 'valid', today);   // cùng lời gọi của `hvSosHienTai` → trúng bộ nhớ request
  for (const [cot, muc] of [['sos1', 1], ['sos2', 2], ['sos3', 3]] as const) {
    for (const sid of sSos) {
      if (Math.min(3, ev.get(sid)?.sosLevel ?? 0) !== muc) continue;
      tong[cot].add(sid);
      tapLop.get(lopSos.get(sid)!)?.[cot].add(sid);   // L-2: cùng lớp phát sinh với cột SOS
    }
  }
  if (chiSos) return;
  if (ft) {
    theoHv('daThiChoKq', [...sauThiTheoEm([...tong.hocVien], today)].filter(([, x]) => x.giaiDoan === 'da_thi_cho_kq').map(([sid]) => sid));
  }
  for (const a of emLopCuaBai(metricSet(p, 'bai-qua-han-nhap-diem', base).ids)) {
    tong.chuaDiem.add(a.student_id);
    tapLop.get(a.class_id)?.chuaDiem.add(a.student_id);
  }
}
