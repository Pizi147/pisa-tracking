/**
 * BÁO CÁO (OV-15e, C24–C26, mockup 3 mục 3) — tab đầu của Phân tích. MỘT hàm `tinh()` giữ TẬP ID của từng số; `baoCao()` chỉ đọc `.size`,
 * `oBaoCao()` dựng dòng bằng CHÍNH tập đó (số = số dòng khi bấm). Số "tại lúc xem" (HV cần chú ý, Case / PA) đi qua chỉ số trong sổ (`metricSet`) —
 * cùng nguồn với Tổng quan; Kết quả Mock đếm bằng `mockTrongKhoang` của tab Kết quả thi.
 */
import { db, theoLo } from '../db.ts';
import { xepLuot, COT_KQ_MT, LUOT_KQ_MT, NHAN_COT_KQ_MT, NHAN_LUOT_KQ_MT, addDaysIso, baiId, cotKqMt, khoangTruoc, luotKqMt, tachBaiId, tenMonNgan, tuanLich, type BaoCaoKq, type ChuongTrinh, type CotKqMt, type DongKqMt, type KetQuaMtKq, type DongMock, type DongSosBc, type GvQuaHanBc, type LuotKqMt, type DiemHv } from '../../../shared/domain/index.ts';
import { badRequest } from '../util.ts';
import { t } from '../../../shared/i18n/index.ts';
import type { Principal } from '../permissions.ts';
import { demoToday } from '../demoConfig.ts';
import { coKhoa, nho } from '../platform/nguCanhRequest.ts';
import { mondayOf } from '../platform/week.ts';
import { metricSet, overdueScoreBai, rowsFor, type MetricRow } from '../worklist/metrics.ts';
import { tapCaseQl } from '../worklist/bangChiNhanh.ts';
import { phamViPhanTich } from './phamVi.ts';
import { ganLuotDiem, luotTrongKhoang, tenChiNhanh } from './tongHop.ts';
import { bangPa, dongPa } from './hieuQuaPa.ts';
import { docThiThatKq, ketQuaThiThatKq, luotMockKhoang, mockTrongKhoang } from './ketQuaThi.ts';
import { diemCuaLuot, kckCuaLuot, loadBundle } from '../fasttrack/attempts.ts';
import { luotTheoLoTrinh, luotTruocCoOverall } from '../fasttrack/overallLuot.ts';
import { ganTangGiam, kieuBang, tienBoTheoKyNang } from './giaoVien.ts';
import { diemTuEval, diemTuMock } from '../worklist/diemDong.ts';
import { evaluateAttemptRow } from '../worklist/danhGia.ts';
import { allProgrammes, tenBaiLop } from '../normal/regular.ts';
import { fmtBand } from '../../../shared/domain/display.ts';

/** `classId` (UI-TONG-QUAN): chỉ panel Đạt MT / Thi tháng này của MỘT lớp (Tổng quan › Lớp cần chú ý) — tập em theo lớp của lượt / lớp đang học. */
export type LocBaoCao = { branchId?: number | null; ct: ChuongTrinh; tu: string; den: string; classId?: number | null };

const LOAI_LUOT: Record<ChuongTrinh, string> = { ft: `a.kind = 'mock'`, thuong: `a.kind IN ('progress', 'final', 'checkpoint')` };

/** Lượt của khung trong khoảng (theo tuần thi của lượt), trong phạm vi Phân tích. */
function luotKhoang(p: Principal, f: LocBaoCao, tu: string, den: string) {
  const { cs } = phamViPhanTich(p, f.branchId ?? null, null);
  const where = [cs.sql, `a.status != 'cancelled'`, LOAI_LUOT[f.ct], 'c.is_fast_track = ?', 'rp.week_start >= ?', 'rp.week_start <= ?'];
  const args: unknown[] = [...cs.params, f.ct === 'ft' ? 1 : 0, mondayOf(tu), mondayOf(den)];
  if (f.branchId) { where.push('c.branch_id = ?'); args.push(f.branchId); }
  return luotTrongKhoang(where.join(' AND '), args);
}

type SosLop = { lop: string; muc: Map<number, number>; chot: Set<number> };
/**
 * HV có SOS TRONG KỲ theo lớp: lớp → em → mức cao nhất của em trong khoảng ở lớp đó. SL2 (a7 dòng 8, 9.2-28): đếm từ CHÍNH dòng tab Kết quả thi
 * (`mockTrongKhoang`, gồm SOS tạm) — hai nơi một luật; `chot` = em có ít nhất một lượt SOS đã chốt (còn lại là "tạm").
 */
function sosTheoLop(dong: DongMock[]): Map<number, SosLop> {
  const out = new Map<number, SosLop>();
  for (const a of dong) {
    if (!a.sos) continue;
    const l = out.get(a.classId) ?? out.set(a.classId, { lop: a.lop || `#${a.classId}`, muc: new Map(), chot: new Set() }).get(a.classId)!;
    l.muc.set(a.studentId, Math.max(l.muc.get(a.studentId) ?? 0, Math.min(3, a.sos)));
    if (!a.sosTam) l.chot.add(a.studentId);
  }
  return out;
}

function tinh(p: Principal, f: LocBaoCao) {
  const homNay = demoToday();
  const conn = db();
  const luot = luotKhoang(p, f, f.tu, f.den);
  const ids = luot.map((a) => a.id as number);
  const cua = new Map(luot.map((a) => [a.id as number, a]));

  /* Bài đã chấm = ô có điểm của lượt trong khoảng; bài quá hạn = CHÍNH tập "Trễ chấm" của Tổng quan (`overdueScoreBai`) giới hạn ở lượt trong khoảng. */
  const daCham = new Set<number>();
  theoLo(ids, (lo, ph) => {
    for (const r of conn.prepare(`SELECT attempt_id, skill FROM assessment_scores WHERE attempt_id IN (${ph}) AND (band IS NOT NULL OR raw_score IS NOT NULL)`).all(...lo) as any[]) {
      try { daCham.add(baiId(r.attempt_id, r.skill)); } catch { /* kỹ năng ngoài bộ ô điểm (dữ liệu cũ) — không phải một bài */ }
    }
  });
  const hvDaThi = new Set([...daCham].map((b) => cua.get(tachBaiId(b).attemptId)!.student_id as number));
  const coDiem = new Set([...daCham].map((b) => tachBaiId(b).attemptId));
  const luotLop = new Set(luot.filter((a) => coDiem.has(a.id)).map((a) => `${a.class_id}|${a.week_start}`));
  const tre = overdueScoreBai(p, f.branchId ?? null, homNay, undefined, false, true);
  const quaHan = tre.ids.filter((b) => cua.has(tachBaiId(b).attemptId));
  const theoGv = new Map<number, number[]>();
  for (const b of quaHan) {
    const ct = tre.chiTiet.get(b);
    for (const gv of ct?.nguoi.length ? ct.nguoi : [ct?.chamCheo ? -1 : 0]) theoGv.set(gv, [...(theoGv.get(gv) ?? []), b]);
  }
  /* N81 (3): ô huỷ vì quá hạn chấm > 30 ngày (`huy_vang = 3`) vẫn là bài GV chưa làm — đếm theo DÒNG sổ nghĩa vụ (Writing FT: W1 / W2 như "Trễ chấm"), người chịu theo sổ. */
  const huy30: number[] = [];
  theoLo(ids, (lo, ph) => {
    for (const r of conn.prepare(`SELECT k.attempt_id, n.kieu, n.nguoi FROM attempt_skills k JOIN nghia_vu n ON n.khoa >= 'bai:' || k.attempt_id || ':' AND n.khoa < 'bai:' || k.attempt_id || ';'
        AND (n.kieu = k.skill OR (k.skill = 'writing' AND n.kieu IN ('writing1', 'writing2'))) AND n.loai = 'bai' AND n.xong_luc IS NULL AND n.khong_tinh IS NULL
       WHERE k.attempt_id IN (${ph}) AND k.huy_vang = 3 AND k.sit_status = 'cancelled'`).all(...lo) as any[]) {
      let b: number;
      try { b = baiId(r.attempt_id, r.kieu); } catch { continue; }   // kỹ năng ngoài bộ ô điểm (dữ liệu cũ)
      huy30.push(b);
      theoGv.set(r.nguoi ?? 0, [...(theoGv.get(r.nguoi ?? 0) ?? []), b]);
    }
  });
  quaHan.push(...huy30);

  /* Cùng hàm chấm của tab Kết quả thi, trên chính các lượt đã nạp (lượt có điểm) — không đọc lại, không nạp Case. SOS theo lớp (FT): kỳ này + kỳ trước. */
  const mk = f.ct === 'ft' ? mockTrongKhoang(p, { branchId: f.branchId, tu: f.tu, den: f.den }, { luot: luot.filter((a) => coDiem.has(a.id)), boCase: true }) : null;
  const sos = mk ? sosTheoLop(mk) : null;
  const truoc = mk ? (() => { const k = khoangTruoc(f); return sosTheoLop(mockTrongKhoang(p, { branchId: f.branchId, tu: k.tu, den: k.den }, { boCase: true })); })() : null;

  return { homNay, luot, cua, daCham, coDiem, hvDaThi, luotLop, quaHan, theoGv, mk, sos, truoc };
}

const THU_TU_KN = ['listening', 'reading', 'writing1', 'writing2', 'speaking'];

/** K9: nhìn lùi tối đa ngần này tuần tìm lượt thi trước kỳ mà CHỐT (nhập xong) trong kỳ. */
const LUI_TUAN_CHOT = 12;

/**
 * TL-TQ: Đạt MT và Kết quả MT cùng khoảng trong một request (Tổng quan) đọc lượt MỘT lần — khoảng lùi của Đạt MT phủ khoảng của Kết quả MT, mỗi bên lọc JS đúng điều kiện cũ.
 * Kết quả MT gọi riêng (`/phan-tich/bao-cao/ket-qua-mt`) không đọc khoảng lùi: chỉ dùng chung khi Đạt MT đã nạp (`coKhoa`).
 */
const khoaLuotMt = (p: Principal, f: LocBaoCao) => `luot-mt:${p.userId}:${f.branchId ?? '-'}:${mondayOf(f.tu)}:${mondayOf(f.den)}`;
const luotMtLui = (p: Principal, f: LocBaoCao): any[] => nho(khoaLuotMt(p, f), () =>
  luotMockKhoang(p, { branchId: f.branchId, tu: addDaysIso(mondayOf(f.tu), -7 * LUI_TUAN_CHOT), den: f.den }, true));

/**
 * ĐẠT MT (V5 `05` #1, K9, T11, T20) — đơn vị HỌC VIÊN. Mỗi em lấy lượt MT MỚI NHẤT CHỐT TRONG KỲ; ngày chốt = ngày nhập lần đầu MUỘN NHẤT trong các kỹ năng
 * có điểm của lượt (Overall chỉ có khi đủ), nên MT thi W3 AUG nhập xong W1 SEP thuộc kỳ W1 SEP. Đạt ⇔ Overall ≥ kỳ vọng của chính lượt (`ketQuaMock`).
 * Em không có lượt chốt trong kỳ mà có lượt thi trong kỳ chưa đủ Overall (hoặc KCK — không kỳ vọng) → "Chưa đủ dữ liệu", NGOÀI mẫu.
 * Tập theo em nên tổng nhiều chi nhánh / lớp = Σ tử / Σ mẫu (T20). Lượt huỷ không vào (`luotMockKhoang`).
 * shortcut: nhìn lùi `LUI_TUAN_CHOT` tuần; điểm không có `nhap_dau_ngay` (dữ liệu cũ) lấy Chủ nhật tuần thi.
 */
export function tapDatMt(p: Principal, f: LocBaoCao): { dat: Set<number>; mau: Set<number>; chuaDu: Set<number>; luot: Map<number, DongMock>; luotChuaDu: Map<number, DongMock> } {
  const tuDau = mondayOf(f.tu), cuoi = addDaysIso(mondayOf(f.den), 6);
  const dong = mockTrongKhoang(p, { branchId: f.branchId, tu: addDaysIso(tuDau, -7 * LUI_TUAN_CHOT), den: f.den }, { luot: luotMtLui(p, f).filter((a) => a.kind === 'mock'), boCase: true });
  /* Ngày chốt từ điểm đã nạp (`diemCuaLuot`), không thêm câu. */
  const chot = new Map<number, string>();
  for (const [id, ds] of diemCuaLuot(dong.map((d) => d.attemptId))) {
    const ngay = ds.filter((s) => s.band !== null).map((s) => s.nhap_dau_ngay ?? null);
    const moiNhatNgay = ngay.includes(null) ? null : (ngay as string[]).sort().at(-1);
    if (moiNhatNgay) chot.set(id, moiNhatNgay.slice(0, 10));
  }
  const moiNhat = new Map<number, { d: DongMock; ngay: string }>();
  const chuaDu = new Set<number>();
  /* PT-PANEL: lượt "chưa đủ" mới nhất trong kỳ của em — dòng panel "Chưa đủ dữ liệu". */
  const luotChuaDu = new Map<number, DongMock>();
  for (const d of dong) {
    if (d.ketQua === 'chua-du') {
      if (d.tuan >= tuDau && d.tuan <= f.den) {
        chuaDu.add(d.studentId);
        const cu = luotChuaDu.get(d.studentId);
        if (!cu || d.tuan > cu.tuan || (d.tuan === cu.tuan && d.attemptId > cu.attemptId)) luotChuaDu.set(d.studentId, d);
      }
      continue;
    }
    const ngay = chot.get(d.attemptId) ?? addDaysIso(d.tuan, 6);
    if (ngay < tuDau || ngay > cuoi) continue;
    const cu = moiNhat.get(d.studentId);
    if (!cu || ngay > cu.ngay || (ngay === cu.ngay && d.mt > cu.d.mt)) moiNhat.set(d.studentId, { d, ngay });
  }
  const dat = new Set([...moiNhat].filter(([, x]) => x.d.ketQua === 'dat').map(([s]) => s));
  for (const s of moiNhat.keys()) chuaDu.delete(s);
  return { dat, mau: new Set(moiNhat.keys()), chuaDu, luot: new Map([...moiNhat].map(([s, x]) => [s, x.d])), luotChuaDu };
}

/**
 * THI THÁNG NÀY (P4, 22/10 — thay "Thi tuần này"): HV có NGÀY THI THẬT đã chốt (`exam_date`; tháng dự kiến không tính) trong tháng của hôm nay, lớp em ĐANG HỌC
 * (ghi danh còn hiệu lực) trong phạm vi Phân tích + chi nhánh + khung đang xem. Số TẠI LÚC XEM (không theo kỳ). Lộ trình bỏ dở, HV lưu trữ không tính.
 */
export function tapThiThangNay(p: Principal, f: { branchId?: number | null; ct: ChuongTrinh; classId?: number | null }): Map<number, string> {
  return new Map([...tapThiThangNayLop(p, f)].filter(([, x]) => !f.classId || x.lop === f.classId).map(([s, x]) => [s, x.ngay]));
}

/** Như `tapThiThangNay` kèm LỚP em đang học (lớp nhỏ nhất nếu nhiều) — Tổng quan chia theo lớp / chi nhánh (UI-TONG-QUAN), cùng một câu. */
export function tapThiThangNayLop(p: Principal, f: { branchId?: number | null; ct: ChuongTrinh }, khoang?: { tu: string; den: string } | null): Map<number, { ngay: string; lop: number }> {
  const { cs } = phamViPhanTich(p, f.branchId ?? null, null);
  return thiThangNayTheoPhamVi(cs, f, khoang);
}

/**
 * D-05: "Thi tháng này" của TVV = CHÍNH luật của danh sách `/hoc-vien?phamVi=cua-toi&thi=1` (`trangThaiLichThi`): lộ trình ĐANG CHẠY (`status = 'active'`), ngày = `thi_that_ngay` ?? `exam_date`
 * trong tháng, HV chưa lưu trữ, cả hai khung; khoanh theo HV của TVV. Khác định nghĩa của QL (`tapThiThangNayLop`: lộ trình chưa bỏ dở, ngày dự kiến) — cùng lõi `thiThangNayTheoPhamVi`, chỉ đổi cờ `theoDanhSach`.
 */
export function tapThiThangNayTvv(tvvId: number): Map<number, { ngay: string; lop: number }> {
  return thiThangNayTheoPhamVi({ sql: 's.consultant_user_id = ?', params: [tvvId] }, { ct: null }, null, true);
}

/** Lõi dùng chung: `cs` = điều kiện phạm vi trên alias `c` (lớp) / `s` (học viên); `ct` null = cả hai khung. */
function thiThangNayTheoPhamVi(cs: { sql: string; params: unknown[] }, f: { branchId?: number | null; ct: ChuongTrinh | null }, khoang?: { tu: string; den: string } | null, theoDanhSach = false): Map<number, { ngay: string; lop: number }> {
  const thang = demoToday().slice(0, 7);
  /* UI-PHAN-TICH "Thi đợt này": cùng câu, ngày thi trong khoảng đang xem (Báo cáo HV) thay cho tháng hiện tại. */
  const [tu, den] = khoang ? [khoang.tu, khoang.den] : [`${thang}-01`, `${thang}-31`];
  /* `theoDanhSach` (TVV): CHÍNH luật của danh sách `/hoc-vien?phamVi=cua-toi&thi=1` (`trangThaiLichThi`): lộ trình ĐANG CHẠY, ngày = thi thật ?? ngày thi dự kiến đã chốt — ô và danh sách đếm một cách. */
  const ngayThi = theoDanhSach ? 'COALESCE(cy.thi_that_ngay, cy.exam_date)' : 'cy.exam_date';
  const where = [cs.sql, ...(f.ct ? ['c.is_fast_track = ?'] : []), `${ngayThi} BETWEEN ? AND ?`, theoDanhSach ? `cy.status = 'active'` : `cy.status != 'abandoned'`, 's.archived_at IS NULL'];
  const args: unknown[] = [...cs.params, ...(f.ct ? [f.ct === 'ft' ? 1 : 0] : []), tu, den];
  if (f.branchId) { where.push('c.branch_id = ?'); args.push(f.branchId); }
  const out = new Map<number, { ngay: string; lop: number }>();
  for (const r of db().prepare(
    `SELECT cy.student_id, MIN(${ngayThi}) AS ngay, MIN(c.id) AS lop FROM learning_cycles cy JOIN students s ON s.id = cy.student_id
       JOIN enrollments e ON e.student_id = cy.student_id AND e.status = 'active'   -- lớp HV đang học (ghi danh còn hiệu lực)
       JOIN classes c ON c.id = e.class_id
      WHERE ${where.join(' AND ')} GROUP BY cy.student_id`).all(...args) as any[]) out.set(r.student_id, { ngay: r.ngay, lop: r.lop });
  return out;
}

/** PANEL-MC: `diem` — dòng điểm của CHÍNH lượt / lần thi làm em vào ô (MT: `diemTuMock`; thi thật: bốn band so Target), 0 câu. */
type EmKqMt = { cot: CotKqMt; ovr: number | null; target: number | null; truoc: number | null; lop: string; /** Rà 25/11 PR 2: id lớp của dòng — Tổng quan chia chi nhánh theo id, không theo mã. */ lopId: number | null; nhan: string; diem: DiemHv; /** PT-PANEL: lượt MT của ô (hàng Thi: không). */ attemptId?: number };

/**
 * KẾT QUẢ MT (SV-SO3, `10` mục 5) — hàng → em → kết quả. MT: lượt MT0 (lớp thường hoặc FT) / MT lớp FT có tuần thi trong kỳ, đã có ít nhất một band
 * (CHÍNH `mockTrongKhoang` của tab Kết quả thi), mỗi em lấy lượt mới nhất của hàng (MT3+ gộp MT3 trở đi); Target = Target lúc thi của lượt.
 * Thi thật: CHÍNH dòng `ketQuaThiThatKq` (đủ 4 kỹ năng, ngày thi trong kỳ; "Không thi" không vào); Đạt Target = `outcome` lúc nhập. Em KCK không vào.
 * Lượt trước: lượt có Overall số MT nhỏ hơn gần nhất trong cùng lộ trình (Thi thật: MT cuối có Overall).
 * Số câu cố định theo lô: lượt trong kỳ (1) + chấm + Thi thật (không hỏi quyền từng em) + Target lộ trình (1) + `luotTheoLoTrinh` (1 + `loadBundle` nhớ theo lượt).
 */
const locThiThat = (f: LocBaoCao) => ({ branchId: f.branchId, tu: mondayOf(f.tu), den: addDaysIso(mondayOf(f.den), 6) });
/** Đợt 28b (`docTruoc`): câu đọc của `tapDatMt` + `tapKqMt` không chờ nhau — hai hàm chung tập lượt (`luotMtLui`) nên khai cùng nhau. */
export const docDatVaKqMt = (p: Principal, f: LocBaoCao): (() => unknown)[] =>
  [...docThiThatKq(p, locThiThat(f), { boQuyen: true }), () => { luotMtLui(p, f); tapKqMt(p, f); }];
export function tapKqMt(p: Principal, f: LocBaoCao): Map<LuotKqMt, Map<number, EmKqMt>> {
  const { cs } = phamViPhanTich(p, f.branchId ?? null, null);
  const where = [cs.sql, `a.status != 'cancelled'`, `(a.kind = 'mt0' OR (a.kind = 'mock' AND c.is_fast_track = 1))`, 'rp.week_start >= ?', 'rp.week_start <= ?'];
  const args: unknown[] = [...cs.params, mondayOf(f.tu), mondayOf(f.den)];
  if (f.branchId) { where.push('c.branch_id = ?'); args.push(f.branchId); }
  const luot = coKhoa(khoaLuotMt(p, f)) ? luotMtLui(p, f).filter((a) => a.week_start >= mondayOf(f.tu) && a.week_start <= mondayOf(f.den)) : luotTrongKhoang(where.join(' AND '), args);
  const thi = new Map<number, ReturnType<typeof ketQuaThiThatKq>['rows'][number]>();
  for (const r of ketQuaThiThatKq(p, locThiThat(f), { boQuyen: true }).rows) {
    if (!r.khongThi && (!thi.has(r.studentId) || (r.ngayThi ?? '') > (thi.get(r.studentId)!.ngayThi ?? ''))) thi.set(r.studentId, r);
  }
  const conn = db();
  const loTrinh = new Map<number, { target: number | null; kck: boolean }>();
  theoLo([...thi.values()].map((r) => r.cycleId), (lo, ph) => {
    for (const c of conn.prepare(`SELECT id, COALESCE(thi_that_target, target_score) AS target_score, khong_cam_ket FROM learning_cycles WHERE id IN (${ph})`).all(...lo) as any[]) {
      loTrinh.set(c.id, { target: c.target_score ?? null, kck: !!c.khong_cam_ket });
    }
  });
  for (const [s, r] of thi) if (loTrinh.get(r.cycleId)?.kck) thi.delete(s);

  const cua = new Map(luot.map((a) => [a.id as number, a]));
  const chon = new Map<LuotKqMt, Map<number, DongMock>>(LUOT_KQ_MT.map((l) => [l, new Map()]));
  for (const d of mockTrongKhoang(p, f, { luot, boCase: true })) {
    if (kckCuaLuot(cua.get(d.attemptId))) continue;
    const m = chon.get(luotKqMt(d.mt))!;
    const cu = m.get(d.studentId);
    /* TL-TQ: hoà (cùng MT, cùng tuần ở hai lộ trình) chọn lượt mới hơn — hai nguồn `luot` ở trên không cùng thứ tự dòng. */
    if (!cu || d.mt > cu.mt || (d.mt === cu.mt && (d.tuan > cu.tuan || (d.tuan === cu.tuan && d.attemptId > cu.attemptId)))) m.set(d.studentId, d);
  }
  /* "So lượt trước" — CÙNG hàm Xu hướng của hàng HV (`luotTruocCoOverall`). */
  const cycleCua = (d: DongMock) => cua.get(d.attemptId)!.cycle_id as number | null;
  const theoCy = luotTheoLoTrinh([...[...chon.values()].flatMap((m) => [...m.values()].map(cycleCua)), ...[...thi.values()].map((r) => r.cycleId)]
    .filter((x): x is number => x !== null));
  const truoc = (c: number | null, mt: number): number | null => (c === null ? null : luotTruocCoOverall(theoCy.get(c), mt)?.ovr ?? null);

  const out = new Map<LuotKqMt, Map<number, EmKqMt>>();
  for (const [l, m] of chon) {
    out.set(l, new Map([...m].map(([s, d]) => {
      const tg = cua.get(d.attemptId)!.target_at_attempt;
      const target = tg === null || tg === undefined ? null : Number(tg);
      return [s, { cot: cotKqMt(d.ovr, target), ovr: d.ovr, target, truoc: d.ovr === null ? null : truoc(cycleCua(d), d.mt), lop: d.lop, lopId: d.classId ?? null, nhan: `MT${d.mt} · ${tuanLich(d.tuan)}`, diem: diemTuMock(d), attemptId: d.attemptId }];
    })));
  }
  out.set('thi', new Map([...thi].map(([s, r]) => {
    const target = loTrinh.get(r.cycleId)?.target ?? null;
    const ngay = r.ngayThi ? `${r.ngayThi.slice(8, 10)}/${r.ngayThi.slice(5, 7)}` : '';
    /* Đạt Target = kết luận lúc nhập (`outcome`, như tab Kết quả thi) — không so lại Target hiện tại; chưa đạt thì khoảng thiếu theo Target lộ trình. */
    const theoTarget = cotKqMt(r.ovr, target);
    const cot: CotKqMt = r.dat === true ? 'dat' : r.dat === false ? (theoTarget === 'dat' ? 'thieu-0.5' : theoTarget) : 'chua-du';
    /* Thi thật so Target (đặc tả 5b ý 2) — Target của lần thi như cột `cot`. */
    const diem: DiemHv = {
      luot: t('Thi thật'), tuan: r.ngayThi, tam: false, overall: r.ovr, soVoi: target === null ? null : { nhan: 'Target', v: target },
      kn: ([['L', r.l], ['R', r.r], ['W', r.w], ['S', r.s]] as const).map(([k, v]) => ({ k, v, dat: v === null || target === null ? null : v >= target })),
    };
    return [s, { cot, ovr: r.ovr, target, truoc: r.ovr === null ? null : truoc(r.cycleId, Infinity), lop: r.lop ?? '', lopId: r.classId ?? null, nhan: t('thi {ngay}', { ngay }), diem }];
  })));
  return out;
}

/** `GET /phan-tich/bao-cao/ket-qua-mt` — bảng Kết quả MT (đường riêng: Báo cáo giữ trần câu SQL của nó; web tải song song). Chỉ Fast Track. */
export function ketQuaMt(p: Principal, f: LocBaoCao): KetQuaMtKq {
  phamViPhanTich(p, f.branchId ?? null, null);   // không quyền → 403 trước 400
  if (f.ct !== 'ft') throw badRequest('Kết quả MT chỉ có ở Fast Track.');
  const k = tapKqMt(p, f);
  return { tu: f.tu, den: f.den, rows: LUOT_KQ_MT.map((l) => dongKqMt(l, k.get(l)!)) };
}

const dongKqMt = (l: LuotKqMt, m: Map<number, EmKqMt>): DongKqMt => {
  const em = [...m.values()];
  const coTruoc = em.filter((e) => e.ovr !== null && e.truoc !== null);
  return {
    luot: l, hv: em.length, mau: em.filter((e) => e.cot !== 'chua-du').length,
    dem: Object.fromEntries(COT_KQ_MT.map((c) => [c, em.filter((e) => e.cot === c).length])) as DongKqMt['dem'],
    soTruoc: { tang: coTruoc.filter((e) => e.ovr! > e.truoc!).length, bang: coTruoc.filter((e) => e.ovr === e.truoc).length, giam: coTruoc.filter((e) => e.ovr! < e.truoc!).length },
  };
};

const dongSos = (classId: number, lop: string, nay: SosLop | undefined, truoc: Map<number, number> | undefined): DongSosBc => {
  const m = [...(nay?.muc.values() ?? [])];
  return { classId, lop, sos1: m.filter((x) => x === 1).length, sos2: m.filter((x) => x === 2).length, sos3: m.filter((x) => x === 3).length, nay: m.length,
    tam: [...(nay?.muc.keys() ?? [])].filter((s) => !nay!.chot.has(s)).length, truoc: truoc?.size ?? 0 };
};
const gop = (ds: Map<number, SosLop>): SosLop => {
  const all: SosLop = { lop: '', muc: new Map(), chot: new Set() };
  for (const l of ds.values()) {
    for (const [s, m] of l.muc) all.muc.set(s, Math.max(all.muc.get(s) ?? 0, m));
    for (const s of l.chot) all.chot.add(s);
  }
  return all;
};

/* D-03: route `GET /phan-tich/bao-cao` + `kemBaoCao` đã gỡ (không client nào gọi). ponytail: hàm giữ làm HÀM ĐỐI CHIẾU của ~7 tệp phép kiểm (số Báo cáo = số panel); gỡ khi viết lại các phép kiểm đó. */
export function baoCao(p: Principal, f: LocBaoCao): BaoCaoKq {
  const r = tinh(p, f);
  const ft = f.ct === 'ft';
  const conn = db();
  const ten = new Map<number, string>();
  theoLo([...r.theoGv.keys()].filter((x) => x > 0), (lo, ph) => {
    for (const u of conn.prepare(`SELECT id, full_name FROM users WHERE id IN (${ph})`).all(...lo) as any[]) ten.set(u.id, u.full_name);
  });
  const gvQuaHan: GvQuaHanBc[] = [...r.theoGv].map(([gv, bai]) => ({
    khoa: gv, gvId: gv > 0 ? gv : null, ten: gv > 0 ? ten.get(gv) ?? `#${gv}` : gv < 0 ? 'Speaking chấm chéo' : 'Chưa phân công', bai: bai.length,
    kyNang: [...new Set(bai.map((b) => { const x = tachBaiId(b); return tenMonNgan(r.cua.get(x.attemptId)?.programme_code ?? null, x.skill); }))],
    lop: [...new Set(bai.map((b) => r.cua.get(tachBaiId(b).attemptId)?.class_code as string))].sort((a, b) => a.localeCompare(b, 'vi', { numeric: true })),
  })).sort((a, b) => b.bai - a.bai || a.ten.localeCompare(b.ten, 'vi'));

  let sos: BaoCaoKq['sos'] = null;
  if (ft && r.sos && r.truoc) {
    const lop = new Set([...r.sos.keys(), ...r.truoc.keys()]);
    const hang = [...lop].map((id) => dongSos(id, r.sos!.get(id)?.lop ?? r.truoc!.get(id)!.lop, r.sos!.get(id), r.truoc!.get(id)?.muc))
      .sort((a, b) => b.nay - a.nay || a.lop.localeCompare(b.lop, 'vi', { numeric: true }));
    sos = { hang, tong: dongSos(0, '', gop(r.sos), gop(r.truoc).muc) };
  }
  const mk = r.mk;

  /* Tại lúc xem — chỉ số trong sổ, cùng phạm vi Tổng quan (chi nhánh + khung). */
  const loc = { branchId: f.branchId ?? null, program: f.ct };
  const chuaDiem = metricSet(p, 'bai-qua-han-nhap-diem', loc).ids;
  /* AUDIT-1611 P1-06: cùng tập Case với Tổng quan (`tapCaseQl`: em đang học, bỏ "Chờ kết quả cuối"). */
  const tapCase = tapCaseQl(metricSet(p, 'case-mo', loc).ids, metricSet(p, 'case-cho-xac-dinh-nguyen-nhan', loc));
  const caseChua = tapCase.chotIds;
  const hvBai = new Set<number>();
  theoLo([...new Set(chuaDiem.map((b) => tachBaiId(b).attemptId))], (lo, ph) => {
    for (const x of conn.prepare(`SELECT student_id FROM assessment_attempts WHERE id IN (${ph})`).all(...lo) as any[]) hvBai.add(x.student_id);
  });
  const hvCase = new Set(caseChua.map((id) => tapCase.emCase.get(id)).filter((x): x is number => !!x));

  return {
    tu: f.tu, den: f.den, ct: f.ct, homNay: r.homNay,
    test: { hvDaThi: r.hvDaThi.size, luotLop: r.luotLop.size, baiDaCham: r.daCham.size, baiTong: r.daCham.size + r.quaHan.length, quaHan: r.quaHan.length, gvQuaHan },
    sos,
    mock: mk ? { dat: mk.filter((x) => x.ketQua === 'dat').length, chuaDat: mk.filter((x) => x.ketQua === 'chua-dat').length, chuaDu: mk.filter((x) => x.ketQua === 'chua-du').length } : null,
    datMt: ft ? (() => { const d = tapDatMt(p, f); return { dat: d.dat.size, mau: d.mau.size, chuaDu: d.chuaDu.size }; })() : null,
    chuY: {
      /* SL2 (9.1-4, X-23): "SOS hiện tại" — CÙNG chỉ số Tổng quan · Đang SOS, số hôm nay (không theo kỳ). */
      sosHienTai: metricSet(p, 'hv-sos-hien-tai', loc).n,
      thiThangNay: tapThiThangNay(p, f).size,
      chuaDiemHv: hvBai.size, chuaDiemBai: chuaDiem.length, caseChuaChotHv: hvCase.size, caseChuaChot: caseChua.length,
    },
    casePa: {
      caseMo: tapCase.caseMoIds.length,
      ...(({ n, numeratorIds }) => ({ paKetQua: n, paCaiThien: numeratorIds?.length ?? 0 }))(metricSet(p, 'pa-co-ket-qua', { ...loc, from: f.tu, to: f.den })),
      quaHanChotPa: metricSet(p, 'case-xac-dinh-nguyen-nhan-qua-han', { ...loc, kemQuaHan30: true }).n,   // N81 (3): Phân tích vẫn đếm
      quaHanKetQuaPa: metricSet(p, 'pa-can-cap-nhat', { ...loc, kemQuaHan30: true }).n,
    },
    tienBo: ft && f.branchId ? [...tienBoTheoKyNang(p, f.branchId, f)].map(([skill, x]) => ({ skill, tang: x.dung.length, giam: x.giam.length, tong: x.tong.length }))
      .sort((a, b) => THU_TU_KN.indexOf(a.skill) - THU_TU_KN.indexOf(b.skill)) : null,
  };
}

/**
 * PANEL-MC (5b ý 4): lớp thường "HV đã thi" — lượt có điểm MỚI NHẤT trong kỳ của từng em (từ bài đã chấm của `tinh`), chấm bằng CÙNG `evaluateAttemptRow`.
 * Lịch kỹ năng + điểm theo lô (≤ 3 câu khi mở panel).
 */
function diemLuotThuong(daCham: Set<number>, cua: Map<number, any>): Map<number, DiemHv> {
  const moi = new Map<number, any>();
  for (const b of daCham) {
    const a = cua.get(tachBaiId(b).attemptId);
    const cu = a && moi.get(a.student_id);
    if (a && (!cu || a.week_start > cu.week_start || (a.week_start === cu.week_start && xepLuot([cu, a].sort((x, y) => x.attempt_no - y.attempt_no))[1] === a))) moi.set(a.student_id, a);
  }
  const bundle = loadBundle([...moi.values()].map((a) => a.id as number), { boCase: true });
  const ct = allProgrammes();
  return new Map([...moi].map(([s, a]) => { const d = diemTuEval({ attemptId: a.id, studentId: s, kind: a.kind, weekStart: a.week_start, attemptNo: a.attempt_no, ...evaluateAttemptRow(a, bundle, ct) }), ten = tenBaiLop(a.class_id, a.kind, a.attempt_no); return [s, ten ? { ...d, luot: ten } : d]; }));
}

/**
 * Danh sách của MỘT số trong kỳ — `o`: `hv-da-thi` · `bai-da-cham` · `bai-qua-han` · `gv:<id>` (0 = chưa phân công) · `sos:<lớp | tong>:<1|2|3>`.
 * Tính lại bằng chính `tinh()` nên số = số dòng.
 */
/** PT-PANEL: đầu panel bảng — kiểu + chi nhánh (+ cột kỹ năng tô nền). */
const dauBang = (f: LocBaoCao, rows: MetricRow[], cachTinh: string | null, knNhan?: string) =>
  ({ ...kieuBang(rows, cachTinh), ...(knNhan ? { knNhan } : {}), chiNhanh: tenChiNhanh(f.branchId) });

export function oBaoCao(p: Principal, f: LocBaoCao & { o: string }): { n: number; tieuDe: string; rows: MetricRow[]; chiNhanh?: string | null; unit?: 'hoc-vien' } {
  /* O-TQ-BAM (chủ SP 07/11): `dat-target-thi` = ô "Đạt Target thi thật" (Tổng quan QT, CX) — CHÍNH hàng Thi của `tapKqMt` như số %:
     mẫu = em có Overall + Target (bỏ "chưa đủ"), tab Đạt = tử; chưa đạt lên trước. */
  const ttt = f.o === 'dat-target-thi';
  const kq = ttt ? [f.o, 'thi', null] as const : /^kq-mt:(mt0|mt1|mt2|mt3\+|thi):(dat|thieu-0\.5|thieu-1\.0|thieu-1\.5|chua-du)$/.exec(f.o);
  if (kq) {
    /* Panel chỉ đọc Kết quả MT (C22): em của ô — lớp · lượt · Overall · Target · so lượt trước. */
    phamViPhanTich(p, f.branchId ?? null, null);   // không quyền → 403 trước 400
    if (f.ct !== 'ft') throw badRequest('Kết quả MT chỉ có ở Fast Track.');
    const l = kq[1] as LuotKqMt, cot = kq[2] as CotKqMt | null;
    const em = tapKqMt(p, f).get(l)!;
    const ids = [...em].filter(([, e]) => (cot ? e.cot === cot : e.cot !== 'chua-du')).map(([s]) => s)
      .sort((a, b) => (ttt ? Number(em.get(a)!.cot === 'dat') - Number(em.get(b)!.cot === 'dat') : 0) || a - b);
    const so = (x: number) => fmtBand(x);
    const rows = rowsFor('hoc-vien', ids, undefined, p, false, new Map(ids.map((s) => [s, em.get(s)!.diem]))).map((row) => {
      const e = em.get(row.id)!;
      const lech = e.ovr !== null && e.truoc !== null ? e.ovr - e.truoc : null;
      /* O-TQ-BAM (PTA rà #1170): panel Đạt Target chỉ lớp · ngày thi — Overall / Target đã ở dòng điểm, "so lượt trước" vô nghĩa với thi thật. */
      if (ttt) return { ...row, sub: [e.lop, e.nhan].filter(Boolean).join(' · '), ketQua: e.cot === 'dat' ? 'dat' as const : 'chua' as const };   // PANEL-CHUNG: tab Chưa đạt · Đạt
      return { ...row, sub: [e.lop, e.nhan, e.ovr === null ? t('chưa đủ điểm') : `Overall ${so(e.ovr)}`, e.target === null ? null : `Target ${so(e.target)}`,
        lech === null ? null : t('so lượt trước {d}', { d: lech > 0 ? `+${so(lech)}` : lech < 0 ? `−${so(-lech)}` : '=' })].filter(Boolean).join(' · ') };
    });
    if (ttt) {
      const dat = rows.filter((r) => r.ketQua === 'dat').length;
      return { n: ids.length, tieuDe: t('Đạt Target thi thật · {pt} % = {dat}/{mau} HV', { pt: ids.length ? Math.round((100 * dat) / ids.length) : 0, dat, mau: ids.length }), rows };
    }
    /* PT-PANEL (PR-1): hàng MT → bảng lượt (lượt của ô). Hàng Thi giữ panel cũ tới PR-4 (THI-THAT). */
    const bang = l === 'thi' ? rows : ganLuotDiem(p, rows, (s) => em.get(s)?.attemptId ?? null);
    return { n: ids.length, tieuDe: `${NHAN_LUOT_KQ_MT[l]} · ${NHAN_COT_KQ_MT[cot!]} = ${ids.length} HV`, rows: bang,
      ...(l === 'thi' ? {} : dauBang(f, bang, 'Lượt MT mới nhất của HV trong kỳ (cùng hàng). Cột Kỳ vọng = kỳ vọng của lượt; Đạt Target = Overall đạt Target lúc thi.')) };
  }
  const r = tinh(p, f);
  const ra = (donVi: 'hoc-vien' | 'bai', ids: Iterable<number>, tieuDe: string, diem?: Map<number, DiemHv>) => {
    const ds = [...new Set(ids)].sort((a, b) => a - b);
    return { n: ds.length, tieuDe: `${ds.length} ${donVi === 'bai' ? 'bài' : 'HV'} — ${tieuDe}`, rows: rowsFor(donVi, ds, undefined, p, false, diem) };
  };
  /* PANEL-MC (5b ý 4): dòng điểm = lượt MT TRONG KỲ làm em vào ô (MT lớn nhất thoả `chon`, từ CHÍNH dòng `r.mk` đã tính số — 0 câu), không lượt hiện tại. */
  const diemTrongKy = (chon: (d: DongMock) => boolean) => {
    const m = new Map<number, DongMock>();
    for (const d of r.mk ?? []) if (chon(d) && (!m.has(d.studentId) || d.mt > m.get(d.studentId)!.mt)) m.set(d.studentId, d);
    return new Map([...m].map(([s, d]) => [s, diemTuMock(d)]));
  };
  if (f.o === 'dat-mt' || f.o === 'dat-mt-chua-du') {
    /* Panel chỉ đọc Đạt MT (05 mục 4): mẫu — chưa đạt trước, dòng phụ lớp · lượt · tuần thi · Overall · kỳ vọng · kết quả; "Chưa đủ dữ liệu" là tập riêng. */
    if (f.ct !== 'ft') throw badRequest('Đạt MT chỉ có ở Fast Track.');
    const d0 = tapDatMt(p, f);
    const cuaLop = (s: number) => !f.classId || d0.luot.get(s)?.classId === f.classId;
    const d = f.classId ? { ...d0, mau: new Set([...d0.mau].filter(cuaLop)), dat: new Set([...d0.dat].filter(cuaLop)) } : d0;
    if (f.o === 'dat-mt-chua-du') {
      const x = ra('hoc-vien', d.chuaDu, t('chưa đủ dữ liệu (ngoài mẫu Đạt MT)'));
      const bang = ganLuotDiem(p, x.rows, (s) => d.luotChuaDu.get(s)?.attemptId ?? null);
      return { ...x, rows: bang, ...dauBang(f, bang, 'HV có lượt MT trong kỳ nhưng chưa đủ điểm để có Overall — ngoài mẫu Đạt MT. Bảng hiện lượt mới nhất.') };
    }
    const ids = [...d.mau].sort((a, b) => Number(d.dat.has(a)) - Number(d.dat.has(b)) || a - b);
    /* PANEL-MC (5b ý 4): dòng điểm = CHÍNH lượt MT trong kỳ đã dùng tính % (`d.luot`, 0 câu) — thay `diemCase` Overall cũ; `sub` còn lớp · lượt · tuần. */
    const rows = rowsFor('hoc-vien', ids, undefined, p, false, new Map(ids.map((s) => [s, diemTuMock(d.luot.get(s)!)]))).map((row) => {
      const x = d.luot.get(row.id)!;
      return { ...row, sub: [x.lop, `MT${x.mt} · ${tuanLich(x.tuan)}`].join(' · '), ketQua: d.dat.has(row.id) ? 'dat' as const : 'chua' as const };   // PANEL-CHUNG: tab Chưa đạt · Đạt (mockup p2)
    });
    const bang = ganLuotDiem(p, rows, (s) => d.luot.get(s)?.attemptId ?? null);
    return { n: ids.length, tieuDe: t('Đạt MT · {pt} % = {dat}/{mau} HV', { pt: d.mau.size ? Math.round((100 * d.dat.size) / d.mau.size) : 0, dat: d.dat.size, mau: d.mau.size }), rows: bang,
      ...dauBang(f, bang, 'Mỗi HV lấy lượt MT mới nhất chốt điểm trong kỳ. Đạt khi Overall đạt kỳ vọng của lượt đó.') };
  }
  if (f.o === 'thi-thang-nay' || f.o === 'thi-dot-nay') {
    /* `thi-dot-nay` (Báo cáo HV): ngày thi trong khoảng đang xem — cùng hàm. */
    const tap = f.o === 'thi-dot-nay'
      ? new Map([...tapThiThangNayLop(p, f, f)].filter(([, x]) => !f.classId || x.lop === f.classId).map(([s, x]) => [s, x.ngay]))
      : tapThiThangNay(p, f);
    const ids = [...tap.keys()].sort((a, b) => tap.get(a)!.localeCompare(tap.get(b)!) || a - b);
    /* PR-15 K1-10: `ngayThi` = cột Ngày thi của bảng HV (web cắt `sub` lấy lớp nên ngày trong `sub` bị mất); `unit` → đầu panel ghi "HV", không "mục". */
    const rows = rowsFor('hoc-vien', ids, undefined, p).map((row) => ({ ...row, ngayThi: tap.get(row.id)!,
      sub: [row.sub, t('thi {ngay}', { ngay: `${tap.get(row.id)!.slice(8, 10)}/${tap.get(row.id)!.slice(5, 7)}` })].filter(Boolean).join(' · ') }));
    return { n: ids.length, unit: 'hoc-vien' as const, tieuDe: f.o === 'thi-dot-nay' ? t('{n} HV — thi trong kỳ', { n: ids.length }) : t('{n} HV — thi tháng này', { n: ids.length }), rows };
  }
  if (f.o === 'pa-co-ket-qua') {
    /* Panel chỉ đọc "PA cải thiện": mẫu = CHÍNH tập `pa-co-ket-qua` của kỳ (cùng số ô), chưa cải thiện lên đầu. */
    const r = metricSet(p, 'pa-co-ket-qua', { branchId: f.branchId ?? null, program: f.ct, from: f.tu, to: f.den });
    const cai = new Set(r.numeratorIds ?? []);
    const ids = [...r.ids].sort((a, b) => Number(cai.has(a)) - Number(cai.has(b)) || a - b);
    /* PT-VP-PA (P-PA): bảng PA đủ cột — kết quả, loại PA, người phụ trách; chưa cải thiện lên đầu. */
    return { n: ids.length, tieuDe: t('PA cải thiện · {a}/{b} PA', { a: cai.size, b: ids.length }), ...bangPa(dongPa(ids)), chiNhanh: tenChiNhanh(f.branchId) };
  }
  const tb = /^tien-bo:([\w-]+)(?::(tang|giu|giam))?$/.exec(f.o);
  if (tb) {
    /* Panel chỉ đọc Tiến bộ theo kỹ năng: mục của kỹ năng (bài), chưa tăng trước — cùng tập với số. Đuôi `:tang|giu|giam` = ô Tăng / Giữ nguyên /
       Giảm của bảng: chỉ các lượt của ô đó (số = dòng panel), lọc trên chính tập đã tính — 0 câu thêm. */
    /* Chi nhánh V2: `tien-bo:tat-ca` = mọi kỹ năng (ô Tiến bộ); `lop` = một lớp (hàng Theo lớp); không chi nhánh = mọi chi nhánh FT trong phạm vi (Tất cả). */
    if (f.ct !== 'ft' || (!f.branchId && tb[1] !== 'tat-ca')) throw badRequest('Tiến bộ theo kỹ năng cần Fast Track và một chi nhánh.');
    const { scope } = phamViPhanTich(p, f.branchId ?? null, f.classId ?? null);
    const cns = f.branchId ? [f.branchId] : (db().prepare(`SELECT DISTINCT branch_id AS id FROM classes WHERE is_fast_track = 1 AND status = 'active'${scope.all ? '' : ` AND branch_id IN (${scope.branchIds.map(() => '?').join(',') || 'NULL'})`}`)
      .all(...(scope.all ? [] : scope.branchIds)) as any[]).map((r) => r.id as number);
    const gom = { dung: [] as number[], giam: [] as number[], tong: [] as number[], doi: new Map(), lop: new Map<number, number>() };
    for (const cn of cns) for (const [skill, v] of tienBoTheoKyNang(p, cn, f)) {
      if (tb[1] !== 'tat-ca' && skill !== tb[1]) continue;
      const lay = (id: number) => !f.classId || v.lop.get(id) === f.classId;
      gom.dung.push(...v.dung.filter(lay)); gom.giam.push(...v.giam.filter(lay)); gom.tong.push(...v.tong.filter(lay));
      for (const [k, d] of v.doi) gom.doi.set(k, d);
    }
    const x = gom;
    const dung = new Set(x?.dung ?? []), giam = new Set(x?.giam ?? []);
    const hang = (id: number) => (dung.has(id) ? 0 : giam.has(id) ? 2 : 1);
    const chiHang = tb[2] ? ['tang', 'giu', 'giam'].indexOf(tb[2]) : -1;
    const ids = [...(x?.tong ?? [])].filter((id) => chiHang < 0 || hang(id) === chiHang).sort((a, b) => hang(b) - hang(a) || a - b);   // giảm trước
    const rows = rowsFor('bai', ids, undefined, p).map((row) => ({ ...row, sub: [row.sub, [t('Tăng'), t('Giữ nguyên'), t('Giảm')][hang(row.id)]].filter(Boolean).join(' · '),
      xuHuong: { huong: (['tang', 'giu', 'giam'] as const)[hang(row.id)], ...x?.doi.get(row.id) } }));
    const bang = ganTangGiam(p, rows, x?.doi ?? new Map());
    return { n: ids.length, tieuDe: tb[1] === 'tat-ca' ? `${t('Tiến bộ')} · ${dung.size}/${ids.length}` : t('Tiến bộ {kn} · {dung}/{tong}', { kn: tenMonNgan(null, tb[1]), dung: dung.size, tong: ids.length }), rows: bang,
      ...dauBang(f, bang, 'Điểm kỹ năng ở lượt MT so lượt MT liền trước có điểm kỹ năng đó của chính HV. Ô "Sau" ✓ / ✗ so kỳ vọng của lượt đó.', tb[1] === 'tat-ca' ? undefined : tenMonNgan(null, tb[1])) };
  }
  if (f.o === 'hv-da-thi') return ra('hoc-vien', r.hvDaThi, 'đã làm bài', r.mk ? diemTrongKy(() => true) : diemLuotThuong(r.daCham, r.cua));
  if (f.o === 'bai-da-cham') return ra('bai', r.daCham, 'đã chấm');
  if (f.o === 'bai-qua-han') return ra('bai', r.quaHan, 'quá hạn chấm');
  const gv = /^gv:(-?\d+)$/.exec(f.o);
  if (gv) return ra('bai', r.theoGv.get(Number(gv[1])) ?? [], 'quá hạn chấm');
  const s = /^sos:(\d+|tong):([123])$/.exec(f.o);
  if (s && r.sos) {
    const muc = Number(s[2]);
    const tap = s[1] === 'tong' ? gop(r.sos).muc : r.sos.get(Number(s[1]))?.muc ?? new Map<number, number>();
    return ra('hoc-vien', [...tap].filter(([, m]) => m === muc).map(([id]) => id), `SOS ${muc}`,
      diemTrongKy((d) => d.sos === muc && (s[1] === 'tong' || d.classId === Number(s[1]))));
  }
  throw badRequest('Số này không có trong Báo cáo — có thể bộ lọc vừa đổi.');
}
