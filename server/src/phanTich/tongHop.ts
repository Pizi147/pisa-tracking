import { tenChiNhanhNho } from '../platform/mocHeThong.ts';
import { DS_JSON, db, theoLoJson } from '../db.ts';
import { BO_MT_THEM_SQL,
  KN_LUOT_BANG, KN_LUOT_CUA, huyVangKn, type KnLuot, NHAN_KN_LUOT, khoaBai, nhanBai, soSanhDiem, tenMonNgan, type DongBaiThuong, type DongLuotDiem, type ODiemLuot,
  LEGACY_REGULAR_SKILL_MAP, nhanDonVi, nguongMiniTest, NHAN_NHOM_CON, PERMISSIONS, daiCuoiKhoa, khoaDot,
  nhanDot, soSanhLop, thuTuDot, tuDauKhoang, type ChiSo, type ChuongTrinh, type CotTongHop, type DongTongHop, type TheoDong, type TongHopKetQua,
  luotLop,
} from '../../../shared/domain/index.ts';
import { cotExcel, cotTongHopFor, MUC_SOS, soVoiLuotTruoc } from '../../../shared/domain/phanTich.ts';
import { ngay, tuanLich } from '../../../shared/domain/hienThiNgay.ts';
import { chuNhanSos } from '../../../shared/domain/chipSos.ts';
import { badRequest, forbidden } from '../util.ts';
import { classScopeSql, scopeFor, type Principal } from '../permissions.ts';
import { demoToday } from '../demoConfig.ts';
import { phamViPhanTich } from './phamVi.ts';
import { mondayOf } from '../platform/week.ts';
import { entryBandsOf, loadBundle, resultOf, type AttemptBundle } from '../fasttrack/attempts.ts';
import { expectationFor, failingEntrySkills } from '../fasttrack/scoring.ts';
import { allProgrammes, tenBaiLop, type ProgrammeInfo } from '../normal/regular.ts';
import { evaluateAttemptRow, luotKck } from '../worklist/danhGia.ts';
import { rowsFor, type MetricRow } from '../worklist/metrics.ts';
import { mockTrongKhoang } from './ketQuaThi.ts';
import { CASE_THAT, XU_LY_COT_SQL, xuLyCuaDong } from '../cases/sosState.ts';

/**
 * TỔNG HỢP TEST + SOS (P10, §3.3) — góc nhìn mặc định của Phân tích. Đi đúng đường `nguon` như bảng chi nhánh của
 * Pa (`bangChiNhanh.ts`): một hàm `tinh()` giữ TẬP ID theo từng ô, `tongHop()` chỉ đọc `.size`, `oTongHop()` tính lại
 * bằng CHÍNH `tinh()` nên số và danh sách không thể lệch nhau (G-10).
 *
 * KHÔNG THÊM CHỈ SỐ MỚI VÀO SỔ (ranh giới PR-Pb): bảng này là một BẢNG, không phải một `metricSet`.
 */

// ------------------------------------------------------------------ Q17: hai hàm thuần, cùng luật với weekly.ts

export type PhanLoaiLuot = 'dat' | 'sos1' | 'sos2' | 'sos3' | 'chuaDu';

/** Chưa CHỐT → `chuaDu` (cột "Thiếu điểm", kể cả lượt đã tạm có mức SOS — PR-HK2 bỏ cột Tạm thời); đã chốt (OV-1c: đủ điểm hoặc kỹ năng
 *  thiếu đã dời / huỷ / Không dự thi) → đạt/sos1/2/3. `chot` thiếu (lớp thường) = `complete`. */
export function phanLoaiLuot(ev: { sosLevel: number | null; complete: boolean; chot?: boolean }): PhanLoaiLuot {
  if (!(ev.chot ?? ev.complete)) return 'chuaDu';
  if (ev.sosLevel === null) return 'chuaDu';
  if (ev.sosLevel === 0) return 'dat';
  if (ev.sosLevel === 1) return 'sos1';
  if (ev.sosLevel === 2) return 'sos2';
  return 'sos3';
}

/**
 * PR-Pb2-a (P4, K1-19, Q12): một bài lớp thường rơi ĐÚNG MỘT cột — chưa đủ điểm → `chuaDu`; Giữa khoá đếm MÔN trượt (đọc`ev.skills`, cùng
 * luật chấm đã sinh Case); Cuối khoá theo dải % tổng (`daiCuoiKhoa` — một nơi ra 50/60/70).
 */
const DAI_COT: Record<string, string> = { duoi_50: 'ck-duoi50', '50_59': 'ck-50', '60_69': 'ck-60', dat: 'ck-dat' };
export function phanLoaiBaiThuong(kind: string, ev: { complete: boolean; skills: Record<string, { under: boolean }>; tyLeTong?: number | null; nguong?: number; mocNguong?: string | null }): string {
  if (!ev.complete) return 'chuaDu';
  if (ev.nguong === 0) return 'chi-diem';   // Đợt 50a: không xét đạt — không vào cột đạt / chưa đạt nào
  if (kind === 'final') return ev.tyLeTong == null ? 'chuaDu' : DAI_COT[daiCuoiKhoa(ev.tyLeTong, ev.nguong, ev.mocNguong)];
  const truot = Object.values(ev.skills).filter((s) => s.under).length;
  const nhom = kind === 'checkpoint' ? 'cp' : 'gk';   // OV-11h (PT-1): Checkpoint PET / KET nhóm riêng, không dưới Progress Test
  return truot === 0 ? `${nhom}-dat` : truot === 1 ? `${nhom}-1` : `${nhom}-2`;
}

// ------------------------------------------------------------------ lõi tập ID

type Tap = Map<string, Set<number>>;
function them(tap: Tap, khoa: string, id: number | null | undefined) {
  if (id === null || id === undefined) return;
  let s = tap.get(khoa);
  if (!s) { s = new Set(); tap.set(khoa, s); }
  s.add(id);
}
function coDuLieu(tap: Tap): boolean {
  /* PT-LOP-THUONG: dòng chỉ có bài Checkpoint (lớp PET / KET) vẫn giữ cho Excel; màn lớp thường ẩn dòng Bài = 0. */
  return (tap.get('luot')?.size ?? 0) > 0 || (tap.get('case')?.size ?? 0) > 0 || ['cp-dat', 'cp-1', 'cp-2'].some((k) => (tap.get(k)?.size ?? 0) > 0);
}
function cmpKey(a: readonly unknown[], b: readonly unknown[]): number {
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    const x = a[i], y = b[i];
    if (x === y) continue;
    return (x as any) < (y as any) ? -1 : 1;
  }
  return 0;
}

/** Cột của một lượt mà `phanLoaiCacLuot` (chấm lại bằng `evaluateAttemptRow`) và bảng cần — MỘT câu cho Tổng hợp và "Đang SOS" (OV-12f). */
export function luotTrongKhoang(where: string, args: readonly unknown[]): any[] {
  return db()
    .prepare(
      `SELECT a.id, a.status, a.kind, a.attempt_no, a.luot_lop, a.class_id, a.cycle_id, a.planned_period_id, a.target_at_attempt, a.kck_at_attempt, a.student_id, a.created_at, a.bo_mon,
              COALESCE(a.route_at_attempt, cy.route) AS route, cy.khong_cam_ket AS cy_kck, cy.khong_cam_ket AS kck, cy.programme_code AS cy_programme_code,
              c.programme_code, c.code AS class_code, c.branch_id, c.is_fast_track,
              b.name AS branch_name,
              rp.id AS period_id, rp.week_start, rp.week_end
         FROM assessment_attempts a
         JOIN report_periods rp ON rp.id = a.planned_period_id
         LEFT JOIN classes c ON c.id = a.class_id
         LEFT JOIN branches b ON b.id = c.branch_id
         LEFT JOIN learning_cycles cy ON cy.id = a.cycle_id
        WHERE ${where} AND ${BO_MT_THEM_SQL('a')}`,
    )
    .all(...args) as any[];
}

/** `kyNangCo`: kỹ năng / môn có điểm (gồm mọi kỹ năng dưới kỳ vọng). */
export type LuotPhanLoai = { loai: string; sosLevel: number | null; kyNangDuoi: string[]; kyNangCo: string[] };

/**
 * PHÂN LOẠI LƯỢT — MỘT hàm cho bảng Tổng hợp (`tinh`) và góc "Đang SOS" của Học viên & Lớp (OV-12f): số em Đang SOS tuần X = số lượt có SOS ở
 * Tổng hợp cùng tuần theo cấu tạo. Lượt chưa có điểm nào, hoặc của em KCK (Q29-1, ngoài mẫu số), không có trong kết quả. Fast Track theo
 * `phanLoaiLuot`, lớp thường theo `phanLoaiBaiThuong`.
 */
export function phanLoaiCacLuot(attempts: readonly any[]): Map<number, LuotPhanLoai> {
  const conn = db();
  const out = new Map<number, LuotPhanLoai>();
  if (!attempts.length) return out;
  const bundle: AttemptBundle = loadBundle(attempts.map((a) => a.id));
  const programmes: Map<string, ProgrammeInfo> = allProgrammes();
  const scored = new Set<number>();
  for (let i = 0; i < attempts.length; i += 400) {
    const chunk = attempts.slice(i, i + 400).map((a) => a.id);
    for (const r of conn
      .prepare(
        `SELECT DISTINCT attempt_id FROM assessment_scores
          WHERE attempt_id IN (${chunk.map(() => '?').join(',')}) AND (band IS NOT NULL OR raw_score IS NOT NULL)`,
      )
      .all(...chunk) as any[]) scored.add(r.attempt_id);
  }
  for (const a of attempts) {
    if (!scored.has(a.id) || luotKck(a)) continue;
    const ev = evaluateAttemptRow(a, bundle, programmes);
    const thuong = !a.is_fast_track;
    /*
     * Q8 — KỸ NĂNG DƯỚI KỲ VỌNG dùng CÙNG LUẬT VỚI NƠI SINH CASE, không phải bốn kỹ năng có band:
     * Fast Track cần `failingEntrySkills` (cổng Writing hai tầng, W1/W2 tách riêng); lớp thường thì
     * `evaluateAttemptRow` đã tự gọi `evaluateRegular` với đúng `scores` này rồi — đọc lại `ev.skills`
     * (outcome fail ↔ `.under`) cho ra CÙNG kết quả mà không phải chấm lần hai.
     */
    const prog = a.programme_code ? programmes.get(a.programme_code) : null;
    const kyNangDuoi: string[] = prog?.scoringMode === 'ratio'
      ? Object.entries(ev.skills).filter(([, v]) => (v as { under: boolean }).under).map(([k]) => LEGACY_REGULAR_SKILL_MAP[k] ?? k)
      : failingEntrySkills(
          expectationFor(a.target_at_attempt, a.attempt_no, a.route, a.created_at),
          entryBandsOf(bundle.scores.get(a.id) ?? []),
          bundle.skips.get(a.id) ?? [],
        );
    const kyNangCo = prog?.scoringMode === 'ratio'
      ? Object.entries(ev.skills).filter(([, v]) => v.evaluable).map(([k]) => LEGACY_REGULAR_SKILL_MAP[k] ?? k)
      : (bundle.scores.get(a.id) ?? []).filter((x) => x.band !== null).map((x) => x.skill as string);
    out.set(a.id, { loai: thuong ? phanLoaiBaiThuong(a.kind, ev) : phanLoaiLuot(ev), sosLevel: ev.sosLevel ?? null, kyNangDuoi, kyNangCo: [...new Set([...kyNangCo, ...kyNangDuoi])] });
  }
  return out;
}

/**
 * N426: MT đã chấm nằm NGOÀI bảng (khoảng tuần, lớp, chi nhánh khác) của các lộ trình có lượt trong bảng — CHỈ để so mức SOS, không vào cột nào. MỘT câu,
 * chỉ hỏi lộ trình thiếu MT liền trước trong bảng (theo chỉ mục `cycle_id, attempt_no`); giữ đúng lượt gần nhất trước mỗi lượt để không nạp thừa điểm.
 */
function luotTruocNgoai(attempts: readonly any[]): any[] {
  const mock = attempts.filter((a) => a.kind === 'mock');
  const co = new Set(mock.map((a) => `${a.cycle_id}:${a.attempt_no}`));
  const thieu = [...new Set(mock.filter((a) => a.attempt_no > 1 && !co.has(`${a.cycle_id}:${a.attempt_no - 1}`)).map((a) => a.cycle_id as number))];
  if (!thieu.length) return [];
  const trong = new Set(mock.map((a) => a.id));
  const theoLoTrinh = new Map<number, any[]>();
  for (const a of luotTrongKhoang(`a.cycle_id IN (${DS_JSON}) AND a.kind = 'mock' AND a.status != 'cancelled'
          AND EXISTS (SELECT 1 FROM assessment_scores sc WHERE sc.attempt_id = a.id AND (sc.band IS NOT NULL OR sc.raw_score IS NOT NULL))`, [JSON.stringify(thieu)])) {
    if (!trong.has(a.id)) theoLoTrinh.set(a.cycle_id, [...(theoLoTrinh.get(a.cycle_id) ?? []), a]);
  }
  const giu = new Map<number, any>();
  for (const a of mock) {
    const truoc = (theoLoTrinh.get(a.cycle_id) ?? []).filter((x) => x.attempt_no < a.attempt_no).sort((x, y) => y.attempt_no - x.attempt_no)[0];
    if (truoc) giu.set(truoc.id, { ...truoc, is_fast_track: 1 });   // luôn xếp Đạt / SOS 1–3, dù lúc đó HV không ở lớp FT
  }
  return [...giu.values()];
}

type CoDot = { giua: boolean; cuoi: boolean; checkpoint: boolean };
/** PT-PANEL: ô đếm HV (`kn:*`, `hvCoCase`) → lượt làm em vào ô, mới nhất (tuần, rồi id) — panel bảng hiện điểm CHÍNH lượt đó. */
type LuotEm = Map<string, Map<number, { id: number; tuan: string }>>;
type DongRaw = { khoa: string; nhan: string; phu?: string; tuanNay?: boolean; tap: Tap; luotEm: LuotEm; sortKey: readonly unknown[]; con: Map<string, DongRaw>; coDot: CoDot; cn: Set<number>; coMt2: boolean };
function ganLuotEm(m: LuotEm, khoa: string, em: number, a: { id: number; week_start: string }) {
  const x = m.get(khoa) ?? m.set(khoa, new Map()).get(khoa)!;
  const cu = x.get(em);
  if (!cu || a.week_start > cu.tuan || (a.week_start === cu.tuan && a.id > cu.id)) x.set(em, { id: a.id, tuan: a.week_start });
}
const coDotMoi = (): CoDot => ({ giua: false, cuoi: false, checkpoint: false });

/** OV-15e (C29): `tu`/`den` (ngày, bộ chọn thời gian chung) thắng `soTuan` — tuần thi có Thứ Hai trong [Thứ Hai của `tu`, Thứ Hai của `den`]. */
export type FilterTongHop = { branchId?: number | null; ct: ChuongTrinh; soTuan: number; classId?: number | null; theo: TheoDong; tu?: string | null; den?: string | null };

function tinh(p: Principal, f: FilterTongHop) {
  /* K7-10: chi nhánh / lớp ngoài phạm vi → 403 như mọi đường Phân tích (trước đây trả rỗng, /o còn lộ tên chi nhánh). */
  const { scope, cs } = phamViPhanTich(p, f.branchId ?? null, f.classId ?? null);
  const conn = db();
  const today = demoToday();
  const soTuan = Math.min(Math.max(f.soTuan, 1), 52);
  const tu = f.tu && f.den ? mondayOf(f.tu) : tuDauKhoang(today, soTuan);
  const den = f.tu && f.den ? mondayOf(f.den) : mondayOf(today);

  const where = [cs.sql, `a.status != 'cancelled'`, 'rp.week_start >= ?', 'rp.week_start <= ?'];
  const args: unknown[] = [...cs.params, tu, den];
  if (f.branchId) { where.push('c.branch_id = ?'); args.push(f.branchId); }
  if (f.classId) { where.push('c.id = ?'); args.push(f.classId); }
  where.push('c.is_fast_track = ?'); args.push(f.ct === 'ft' ? 1 : 0);

  const attempts = luotTrongKhoang(where.join(' AND '), args);
  const laThuong = f.ct === 'thuong';
  const luotNgoai = laThuong ? [] : luotTruocNgoai(attempts);
  const phanLoai = phanLoaiCacLuot([...attempts, ...luotNgoai]);
  /* Lượt KCK không có mức SOS nhưng vẫn là "MT liền trước": giữ chỗ (null) để lượt sau không so nhảy qua nó. */
  const soTruoc = laThuong ? new Map<number, { truoc: number; kq: string }>() : soVoiLuotTruoc([...attempts, ...luotNgoai]
    .filter((a) => a.kind === 'mock' && (phanLoai.has(a.id) || luotKck(a)))
    .map((a) => ({ id: a.id, cycleId: a.cycle_id, attemptNo: a.attempt_no, loai: phanLoai.get(a.id)?.loai ?? null })));

  /** Xem nhiều hơn một chi nhánh thì dòng lớp cần thêm tên chi nhánh mới phân biệt được (không chọn một chi nhánh cụ thể). */
  const manyBranches = !f.branchId;

  const hangMap = new Map<string, DongRaw>();
  const dongCua = new Map<number, { cha: string; con: string }>();

  const chaCua = (a: any): { khoa: string; nhan: string; phu?: string; tuanNay?: boolean; sortKey: readonly unknown[] } => {
    if (f.theo === 'tuan') {
      const trongTuanNay = a.week_start <= today && a.week_end >= today;
      return {
        khoa: `tuan:${a.period_id}`, nhan: tuanLich(a.week_start, today),
        phu: `${ngay(a.week_start, today)}–${ngay(a.week_end, today)}${trongTuanNay ? ' · tuần này' : ''}`,
        tuanNay: trongTuanNay,
        sortKey: [a.week_start],
      };
    }
    if (f.theo === 'lop') {
      return {
        khoa: `lop:${a.class_id}`, nhan: a.class_code ?? `#${a.class_id}`,
        phu: manyBranches ? (a.branch_name ?? undefined) : undefined,
        sortKey: [a.branch_id ?? 0, a.class_code ?? ''],
      };
    }
    if (f.theo === 'dot') {
      const kd = khoaDot(a.kind, luotLop(a));   // N564: đợt = lượt của lớp
      return { khoa: `dot:${kd}`, nhan: nhanDot(a.kind, luotLop(a)), sortKey: [thuTuDot(kd)] };
    }
    return { khoa: `cn:${a.branch_id}`, nhan: a.branch_name ?? `#${a.branch_id}`, sortKey: [a.branch_id ?? 0] };
  };
  const conCua = (a: any): { khoa: string; nhan: string; sortKey: readonly unknown[] } => {
    if (f.theo === 'lop') {
      const kd = khoaDot(a.kind, luotLop(a));
      return { khoa: `dot:${kd}`, nhan: (a.kind !== 'checkpoint' && tenBaiLop(a.class_id, a.kind, a.attempt_no)) || nhanDot(a.kind, luotLop(a)), sortKey: [thuTuDot(kd)] };
    }
    if (f.theo === 'dot') return { khoa: `lop:${a.class_id}`, nhan: a.class_code ?? `#${a.class_id}`, sortKey: [a.branch_id ?? 0, a.class_code ?? ''] };
    return { khoa: `lop:${a.class_id}`, nhan: a.class_code ?? `#${a.class_id}`, sortKey: [a.class_code ?? ''] };
  };

  const dongOf = (a: any): { cha: DongRaw; con: DongRaw } => {
    const par = chaCua(a);
    let cha = hangMap.get(par.khoa);
    if (!cha) { cha = { khoa: par.khoa, nhan: par.nhan, phu: par.phu, tuanNay: par.tuanNay, tap: new Map(), luotEm: new Map(), sortKey: par.sortKey, con: new Map(), coDot: coDotMoi(), cn: new Set(), coMt2: false }; hangMap.set(par.khoa, cha); }
    const chi = conCua(a);
    const khoaChi = `${par.khoa}|${chi.khoa}`;
    let con = cha.con.get(khoaChi);
    if (!con) { con = { khoa: khoaChi, nhan: chi.nhan, tap: new Map(), luotEm: new Map(), sortKey: chi.sortKey, con: new Map(), coDot: coDotMoi(), cn: new Set(), coMt2: false }; cha.con.set(khoaChi, con); }
    cha.cn.add(a.branch_id); con.cn.add(a.branch_id);
    dongCua.set(a.id, { cha: par.khoa, con: khoaChi });
    return { cha, con };
  };

  const tongTap: Tap = new Map();
  const tongLuotEm: LuotEm = new Map();
  const tongCoDot = coDotMoi();
  let tongCoMt2 = false;
  const cuoiDaDem: number[] = [];   // bài Final Test đã vào bảng → Mini Test gắn đúng dòng của nó
  for (const a of attempts) {
    const { cha, con } = dongOf(a);
    if (laThuong) for (const x of [cha.coDot, con.coDot, tongCoDot]) { if (a.kind === 'final') x.cuoi = true; else if (a.kind === 'checkpoint') x.checkpoint = true; else x.giua = true; }
    const pl = phanLoai.get(a.id);
    if (!pl) continue;   // chưa chấm · Q29-1: em KCK ngoài mẫu số
    if (laThuong && a.kind === 'final') cuoiDaDem.push(a.id);
    /* PT-LOP-THUONG (XM-2): bài Checkpoint chỉ vào nhóm Checkpoint của Excel — không vào Bài kiểm tra, Thiếu điểm, số HV. */
    if (laThuong && a.kind === 'checkpoint') { if (pl.loai.startsWith('cp-')) for (const tap of [cha.tap, con.tap, tongTap]) them(tap, pl.loai, a.id); continue; }
    for (const tap of [cha.tap, con.tap, tongTap]) { them(tap, 'luot', a.id); them(tap, pl.loai, a.id); }
    const st = soTruoc.get(a.id);
    if (st) for (const tap of [cha.tap, con.tap, tongTap]) them(tap, st.kq, a.id);
    if (a.attempt_no > 1) cha.coMt2 = con.coMt2 = tongCoMt2 = true;
    them(tongTap, 'hvLuot', a.student_id);   // V8-PT-2: "16 HV" ở thẻ Lượt MT — cùng tập lượt, +0 câu
    for (const kn of pl.kyNangCo) them(tongTap, `co:${kn}`, a.student_id);   // 39c: mẫu của "Dưới kỳ vọng" ở Kỹ năng và phương án
    for (const kn of pl.kyNangDuoi) {
      for (const tap of [cha.tap, con.tap, tongTap]) them(tap, `kn:${kn}`, a.student_id);
      for (const m of [cha.luotEm, con.luotEm, tongLuotEm]) ganLuotEm(m, `kn:${kn}`, a.student_id, a);
    }
  }

  /*
   * CASE VÀO DÒNG CỦA LƯỢT SINH RA NÓ — một câu (lô 400), như `weekly.ts`, nhưng khoá bằng `a.id` thay
   * `planned_period_id` vì Tổng hợp còn xếp theo lớp/đợt/chi nhánh, không chỉ theo tuần.
   */
  const theoIdLuot = new Map(attempts.map((a) => [a.id as number, a]));
  for (let i = 0; i < attempts.length; i += 400) {
    const chunk = attempts.slice(i, i + 400).map((a) => a.id);
    if (!chunk.length) continue;
    for (const r of conn.prepare(
      `SELECT a.id AS attempt_id, sc.student_id, ${XU_LY_COT_SQL}
         FROM sos_cases sc JOIN assessment_attempts a ON a.id = sc.attempt_id
        WHERE a.id IN (${chunk.map(() => '?').join(',')}) AND COALESCE(sc.sos_level, 1) > 0 AND ${CASE_THAT('sc')}`,
    ).all(...chunk) as any[]) {
      const dong = dongCua.get(r.attempt_id);
      if (!dong) continue;
      const cha = hangMap.get(dong.cha)!, con = cha.con.get(dong.con)!;
      /* OV-12d: nhóm Xử lý theo MỘT luật với Tổng quan (`xuLyCuaDong`) — tình trạng HÔM NAY (Q18); xong / huỷ chỉ nằm trong tổng HV - Case. */
      const x = xuLyCuaDong(r, today);
      const a = theoIdLuot.get(r.attempt_id);
      if (r.student_id && a) for (const m of [cha.luotEm, con.luotEm, tongLuotEm]) ganLuotEm(m, 'hvCoCase', r.student_id, a);
      for (const tap of [cha.tap, con.tap, tongTap]) {
        them(tap, 'case', r.id);
        if (r.student_id) them(tap, 'hvCoCase', r.student_id);
        if (x.cot !== 'xongHuy') them(tap, x.cot, r.id);
        if (x.quaHan) them(tap, 'choDuyetQuaHan', r.id);
      }
    }
  }

  /* PR-Pb2-a: Mini Test (đếm HỌC VIÊN) vào dòng của bài Cuối khoá sinh ra nó — MỘT câu theo lô 400, ngưỡng `nguongMiniTest(lúc ghi)` (QTV2-BAND). */
  for (let i = 0; i < cuoiDaDem.length; i += 400) {
    const chunk = cuoiDaDem.slice(i, i + 400);
    for (const r of conn.prepare(
      `SELECT tu_attempt_id, student_id, ty_le, ghi_luc FROM mini_test WHERE tu_attempt_id IN (${chunk.map(() => '?').join(',')}) AND ty_le IS NOT NULL`,
    ).all(...chunk) as any[]) {
      const dong = dongCua.get(r.tu_attempt_id)!;
      const cha = hangMap.get(dong.cha)!, con = cha.con.get(dong.con)!;
      for (const tap of [cha.tap, con.tap, tongTap]) them(tap, r.ty_le >= nguongMiniTest(r.ghi_luc) ? 'mini-dat' : 'mini-truot', r.student_id);
    }
  }

  // Chỉ giữ dòng (và dòng con) có dữ liệu thật (luật "không in dòng toàn số 0", như WeeklyBoard).
  const hang = [...hangMap.values()].filter((r) => coDuLieu(r.tap));
  hang.sort((a, b) => (f.theo === 'tuan' ? -cmpKey(a.sortKey, b.sortKey) : cmpKey(a.sortKey, b.sortKey)));
  for (const h of hang) {
    const conList = [...h.con.values()].filter((r) => coDuLieu(r.tap));
    conList.sort((a, b) => cmpKey(a.sortKey, b.sortKey));
    (h as any).conSorted = conList;
  }

  const scopeEmpty = !scope.all && scope.branchIds.length === 0 && scope.classIds.length === 0;
  return { theo: f.theo, ct: f.ct, hang, tongTap, tongLuotEm, tongCoDot: laThuong ? tongCoDot : undefined, tongCoMt2, scopeEmpty, phanLoai, soTruoc };
}

const soCuaTap = (tap: Tap, cols: readonly string[]): Record<string, number> =>
  Object.fromEntries(cols.map((k) => [k, tap.get(k)?.size ?? 0]));

/**
 * OV-11h (PT-10): lớp ĐÃ KẾT THÚC có lượt (không huỷ) trong khoảng `soTuan` tuần — ô Lớp của Phân tích, nhóm "Đã kết thúc" (bảng "Theo lớp" đã có hàng
 * của chúng). Cùng phạm vi `ATTEMPT_VIEW` và cùng cột như `/ref/classes`; `ket_thuc: true` để web xếp nhóm.
 */
export function lopKetThucCoLuot(p: Principal, soTuan: number, branchId: number | null, khoang?: { tu: string; den: string }): any[] {
  const scope = scopeFor(p, PERMISSIONS.ATTEMPT_VIEW);
  if (scope.none) return [];
  const today = demoToday();
  const rows = db().prepare(
    `SELECT c.id, c.code, c.kind, c.route, c.branch_id, c.start_date, c.programme_code, pg.name AS programme_name, pg.scoring_mode
       FROM classes c LEFT JOIN programmes pg ON pg.code = c.programme_code
      WHERE c.status IN ('finished', 'ended') AND EXISTS (SELECT 1 FROM assessment_attempts a JOIN report_periods rp ON rp.id = a.planned_period_id
             WHERE a.class_id = c.id AND a.status != 'cancelled' AND rp.week_start >= ? AND rp.week_start <= ?)`,
  ).all(khoang ? mondayOf(khoang.tu) : tuDauKhoang(today, Math.min(Math.max(soTuan, 1), 52)), khoang ? mondayOf(khoang.den) : mondayOf(today)) as any[];
  return rows
    .filter((c) => (scope.all || scope.branchIds.includes(c.branch_id) || scope.classIds.includes(c.id)) && (!branchId || c.branch_id === branchId))
    .sort((a, b) => soSanhLop({ code: a.code, branchId: a.branch_id }, { code: b.code, branchId: b.branch_id }))
    .map((c) => ({ ...c, ket_thuc: true }));
}

/** Tính bảng một lần, dùng cho cả số (`tongHop`) lẫn tập bài (Chi nhánh V2 · Cuối khoá theo em). */
export const tinhTongHop = (p: Principal, f: FilterTongHop) => tinh(p, f);
export function tongHop(p: Principal, f: FilterTongHop, r = tinh(p, f), goc: Principal = p): TongHopKetQua {
  /* N218 · G-10: dòng có chi nhánh NGOÀI phạm vi Phân tích thật của người gọi → ô Case hiện số (mọi chi nhánh), không mở được: danh sách chỉ lọc theo
     phạm vi đó nên sẽ lệch số (người kiêm vai: dòng tuần / đợt / Tổng gộp nhiều chi nhánh). */
  const that = goc === p ? null : scopeFor(goc, PERMISSIONS.ANALYSIS_VIEW);
  const ngoai = (cn: Iterable<number>) => !!that && !that.all && [...cn].some((id) => !that.branchIds.includes(id));
  /* OV-12d: `choDuyetQuaHan` đi kèm (⚠ n của cột Chờ duyệt), không phải cột riêng. */
  const cols = cotTongHopFor(r.ct).map((c) => c.khoa);
  const oCols = [...cotExcel(r.ct).map((c) => c.khoa), 'choDuyetQuaHan', ...(r.ct === 'thuong' ? ['chi-diem'] : [])];   // `chi-diem`: chỉ để trừ mẫu số (`mauDuDiem`), không phải cột   // PT-LOP-THUONG: tính cả cột Excel cũ (Checkpoint, Mini Test, Xử lý)   // cột ghép "HV - Case" mang hai số: hvCoCase và case
  const gon = (d: DongRaw): DongTongHop => ({
    khoa: d.khoa, nhan: d.nhan, phu: d.phu, ...(d.tuanNay !== undefined ? { tuanNay: d.tuanNay } : {}), o: soCuaTap(d.tap, oCols), ...(r.ct === 'thuong' ? { coDot: d.coDot } : d.coMt2 ? {} : { chiMt1: true }), ...(ngoai(d.cn) ? { khongCase: true } : {}),
    con: (d as any).conSorted?.length ? (d as any).conSorted.map(gon) : undefined,
  });
  return { theo: r.theo, ct: r.ct, cot: cols, hang: r.hang.map(gon), tong: soCuaTap(r.tongTap, oCols), soHv: r.tongTap.get('hvLuot')?.size ?? 0, tongCoDot: r.tongCoDot, scopeEmpty: r.scopeEmpty,
    kyNang: Object.fromEntries([...r.tongTap].filter(([k]) => k.startsWith('co:')).map(([k, co]) => [k.slice(3), { duoi: r.tongTap.get(`kn:${k.slice(3)}`)?.size ?? 0, co: co.size }])),
    ...(r.ct === 'ft' && !r.tongCoMt2 ? { tongChiMt1: true } : {}), ...(ngoai(r.hang.flatMap((h) => [...h.cn])) ? { tongKhongCase: true } : {}) };
}

/** Chữ ngắn của cột kỹ năng đang xét (cột tô nền ở panel bảng) — khoá `kn:<kỹ năng>`. */

/** Tên chi nhánh cho đầu panel bảng (web ghép "· Fast Track · dữ liệu đến dd/mm"). */
export const tenChiNhanh = (branchId: number | null | undefined): string | null =>
  branchId ? tenChiNhanhNho(branchId) : null;

/** N218 + N57: dòng (em, hoặc lượt của em) mà HV thuộc phạm vi `attempt.view` của người xem — còn link hồ sơ. null = mở được mọi dòng. MỘT câu;
 *  cùng luật `branchesOfStudent`: chi nhánh hồ sơ, hoặc lớp đang học (không còn lớp đang học thì mọi lớp từng học). */
function dongMoHoSo(p: Principal, donVi: ChiSo['donVi'], ids: number[]): Set<number> | null {
  const xem = scopeFor(p, PERMISSIONS.ATTEMPT_VIEW);
  if (xem.all) return null;
  const laHv = donVi === 'hoc-vien';
  const cs = classScopeSql(xem, 'c');
  return new Set((db().prepare(`SELECT x.id FROM ${laHv ? 'students x JOIN students s ON s.id = x.id' : 'assessment_attempts x JOIN students s ON s.id = x.student_id'}
      WHERE x.id IN (${DS_JSON}) AND (s.branch_id IN (${DS_JSON}) OR EXISTS (SELECT 1 FROM enrollments e JOIN classes c ON c.id = e.class_id
        WHERE e.student_id = s.id AND ${cs.sql} AND (e.status = 'active' OR NOT EXISTS (SELECT 1 FROM enrollments d WHERE d.student_id = s.id AND d.status = 'active'))))`)
    .all(JSON.stringify(ids), JSON.stringify(xem.branchIds), ...cs.params) as { id: number }[]).map((r) => r.id));
}

/** Danh sách của MỘT ô — tính lại bằng chính `tinh`, nên danh sách luôn đúng bằng con số (G-10). */
export function oTongHop(p: Principal, f: FilterTongHop & { khoa: string; cot: string }, goc: Principal = p):
  { n: number; tieuDe: string; rows: MetricRow[]; bangLuot?: boolean; kieu?: 'luot' | 'bai-thuong' | 'so-truoc'; knNhan?: string | null; nguong?: number | null; cachTinh?: string | null; chiNhanh?: string | null } {
  /* PT-LOP-THUONG: tra cả cột Excel cũ (Checkpoint, Mini Test, Xử lý lớp thường) — đường / link cũ vẫn mở panel cũ, không lỗi. */
  /* Phân tích V2 · Chi nhánh lớp thường: ô "Đạt Test" = HỢP hai ô đạt của bảng (Progress "Đạt hết" + Final "Từ 70%") — cùng tập, không tính lại. */
  const hop = f.ct === 'thuong' && f.cot === 'dat-test' ? ['gk-dat', 'ck-dat'] : null;
  const cotDef = (cotExcel(f.ct) as CotTongHop[]).find((c) => c.khoa === (hop ? 'gk-dat' : f.cot));
  if (!cotDef) throw badRequest(`Cột "${f.cot}" không có trong bảng.`);
  /* N218: `goc` ≠ `p` = xem bằng quyền mở thêm của Chuyên viên Xếp lịch. Ngoài phạm vi Phân tích thật (`goc`): ô không điểm (N77), còn
     danh sách Case / HV có Case (nội dung Case — N57) chỉ gồm chi nhánh trong phạm vi đó. */
  const that = goc === p ? null : scopeFor(goc, PERMISSIONS.ANALYSIS_VIEW);
  const ngoai = !!that && !that.all && !(f.branchId && that.branchIds.includes(f.branchId));
  const laCase = cotDef.donVi === 'case' || cotDef.khoa === 'hvCoCase';
  if (laCase && ngoai && (f.branchId || !that!.branchIds.length)) throw forbidden('Vai Xếp lịch xem được số Case, không mở danh sách Case.');
  const r = tinh(laCase && ngoai ? goc : p, f);
  let tap: Tap | null = null; let luotEm: LuotEm | null = null; let nhanDong = '';
  if (f.khoa === 'tong') { tap = r.tongTap; luotEm = r.tongLuotEm; nhanDong = 'Tổng'; }
  else {
    for (const h of r.hang) {
      if (h.khoa === f.khoa) { tap = h.tap; luotEm = h.luotEm; nhanDong = h.nhan; break; }
      const con = ((h as any).conSorted as DongRaw[] | undefined)?.find((c) => c.khoa === f.khoa);
      if (con) { tap = con.tap; luotEm = con.luotEm; nhanDong = `${h.nhan} · ${con.nhan}`; break; }
    }
  }
  if (!tap) throw badRequest('Không tìm thấy dòng này trong bảng — có thể bộ lọc vừa đổi.');
  const ids = [...new Set((hop ?? [f.cot]).flatMap((k) => [...(tap!.get(k) ?? [])]))].sort((a, b) => a - b);
  const tieuDe = hop ? `${ids.length} ${nhanDonVi(cotDef.donVi, f.ct)} — Đạt Test · ${nhanDong}`
    : `${ids.length} ${nhanDonVi(cotDef.donVi, f.ct)} — ${cotDef.nhomCon ? `${NHAN_NHOM_CON[cotDef.nhomCon]} · ` : ''}${cotDef.nhan(f.ct)} · ${nhanDong}`;
  const mucCua = (id: number) => MUC_SOS[r.phanLoai.get(id)?.loai ?? ''] ?? 0;
  if (ngoai && !laCase) {
    /* N218 + N77 ("ẩn điểm, chỉ lịch"): chỉ tên, lớp, lượt, mức SOS — không điểm, không band. Ngoài chi nhánh gán thì không link hồ sơ. */
    const em = luotEm?.get(f.cot);
    const chuMuc = (id: number) => (mucCua(id) ? chuNhanSos(mucCua(id)) : 'Đạt');
    const rows = rowsFor(cotDef.donVi, ids, undefined, undefined, false, false).map((row) => {
      const muc = r.phanLoai.get(cotDef.donVi === 'dot-test' ? row.id : em?.get(row.id)?.id ?? 0)?.loai;
      if (cotDef.nhom === 'so-truoc') return { ...row, sub: [row.sub, `${chuMuc(r.soTruoc.get(row.id)!.truoc)} → ${chuMuc(row.id)}`].filter(Boolean).join(' · ') };   // N426: chỉ mức của hai lượt
      return muc?.startsWith('sos') ? { ...row, sub: [row.sub, chuNhanSos(Number(muc.slice(3)))].filter(Boolean).join(' · ') } : row;
    });
    const mo = dongMoHoSo(goc, cotDef.donVi, ids);
    return { n: ids.length, tieuDe, rows: mo ? rows.map((row) => (mo.has(row.id) ? row : { ...row, href: '' })) : rows };
  }
  const rows = rowsFor(cotDef.donVi, ids);
  if (cotDef.donVi === 'case') return { n: ids.length, tieuDe, rows };
  /* PT-LOP-THUONG (PR-2, mockup v13 A3): ô lớp thường (đều là ô bài) → bảng bài có điểm theo môn của chương trình. */
  if (f.ct === 'thuong' && cotDef.donVi === 'dot-test') return panelBaiThuong(ids, tieuDe, cotDef.goiY ?? null, f.branchId);
  if (f.ct === 'thuong') return { n: ids.length, tieuDe, rows };   // Mini Test (đếm HV, chỉ còn ở Excel): panel cũ
  /* N426: ô "So với MT trước" — điểm của lượt sau và lượt trước lấy trong MỘT lần gọi. */
  if (cotDef.nhom === 'so-truoc') {
    const ld = dongLuotDiemCua(p, ids.flatMap((id) => [id, r.soTruoc.get(id)!.truoc]));
    return {
      n: ids.length, tieuDe, bangLuot: true, kieu: 'so-truoc', chiNhanh: tenChiNhanh(f.branchId),
      rows: rows.map((row) => {
        const tr = ld.get(r.soTruoc.get(row.id)!.truoc)!;
        return { ...row, luotDiem: ld.get(row.id), soTruoc: { attemptId: tr.attemptId, mt: tr.mt, tuan: tr.tuan, muc: mucCua(tr.attemptId), mucSau: mucCua(row.id), ovr: tr.ovr?.v ?? null } } as MetricRow;
      }),
    };
  }
  /* PT-PANEL (PR-1): mọi ô FT không phải Case → panel BẢNG có điểm. Ô lượt: chính lượt; ô đếm HV: lượt làm em vào ô (`luotEm`). */
  const em = luotEm?.get(f.cot);
  const luotCua = (id: number) => (cotDef.donVi === 'dot-test' ? id : em?.get(id)?.id ?? null);
  return {
    n: ids.length, tieuDe, rows: ganLuotDiem(p, rows, luotCua),
    bangLuot: true, kieu: 'luot', knNhan: f.cot.startsWith('kn:') ? (KN_LUOT_CUA[f.cot.slice(3)] ? NHAN_KN_LUOT[KN_LUOT_CUA[f.cot.slice(3)]] : null) : null,
    cachTinh: cotDef.goiY ?? null, chiNhanh: tenChiNhanh(f.branchId),
  };
}

/** Panel BẢNG bài lớp thường (điểm từng môn + % tổng) của một tập bài — ô Test lớp thường và Cuối khoá của Chi nhánh V2. */
export function panelBaiThuong(ids: readonly number[], tieuDe: string, cachTinh: string | null, branchId: number | null | undefined) {
  const rows = rowsFor('dot-test', [...ids]);
  const bai = dongBaiThuongCua(ids);
  const bang = rows.map((r) => (bai.has(r.id) ? ({ ...r, baiThuong: bai.get(r.id) } as MetricRow) : r));
  return { n: ids.length, tieuDe, rows: bang, ...(bang.every((r: any) => r.baiThuong) ? { bangLuot: true as const, kieu: 'bai-thuong' as const } : {}),
    nguong: nguongCua(bai), cachTinh, chiNhanh: tenChiNhanh(branchId) };
}

/**
 * Phân tích V2 · Chi nhánh lớp thường — CUỐI KHOÁ THEO EM (PTA rà #1408, Rulebook §20.6): dải Đạt · 60–69 · 50–59 · < 50 là % TỔNG CỦA EM (Σ điểm / Σ câu các
 * môn, chỉ bài ĐỦ môn — đúng các ô `ck-*` của bảng). Một em nhiều bài Final trong kỳ (thi lại) → bài mới nhất. Trả bài đại diện của mỗi em theo dải (số = số em).
 */
export const COT_CUOI_KHOA = ['ck-dat', 'ck-60', 'ck-50', 'ck-duoi50'] as const;
export function cuoiKhoaTheoEm(taps: readonly Tap[]): (tap: Tap) => number[][] {
  const ids = [...new Set(taps.flatMap((tp) => COT_CUOI_KHOA.flatMap((k) => [...(tp.get(k) ?? [])])))];
  const em = new Map<number, number>();
  theoLoJson(ids, (json) => { for (const r of db().prepare(`SELECT id, student_id FROM assessment_attempts WHERE id IN (${DS_JSON})`).all(json) as any[]) em.set(r.id, r.student_id); });
  return (tap) => {
    const moi = new Map<number, { id: number; dai: number }>();
    COT_CUOI_KHOA.forEach((k, dai) => { for (const id of tap.get(k) ?? []) { const s = em.get(id)!; if (!moi.has(s) || moi.get(s)!.id < id) moi.set(s, { id, dai }); } });   // ponytail: "mới nhất" = id lượt lớn nhất (id tăng theo lúc tạo)
    return COT_CUOI_KHOA.map((_, dai) => [...moi.values()].filter((x) => x.dai === dai).map((x) => x.id).sort((a, b) => a - b));
  };
}

/**
 * PT-PANEL (PR-1, mockup v13 A1): dòng bảng của MỌI lượt FT — L R W1 W2 S + OVR + kỳ vọng của CHÍNH lượt. Một hàm cho Test + SOS, Báo cáo HV, Phân tích GV.
 * Chỉ chạy khi MỞ panel: một câu lượt theo id + điểm / lịch các lượt đó (`mockTrongKhoang` với `luot` sẵn, không nạp Case; `loadBundle` nhớ trong request)
 * + tên em của lượt không có band (hiếm: chỉ số câu). Mọi id đều có dòng — số trên ô = số dòng.
 */
export function dongLuotDiemCua(p: Principal, attemptIds: readonly number[]): Map<number, DongLuotDiem> {
  const out = new Map<number, DongLuotDiem>();
  const uniq = [...new Set(attemptIds)];
  if (!uniq.length) return out;
  const luot = luotTrongKhoang(`a.id IN (${uniq.map(() => '?').join(',')})`, uniq);
  const mock = new Map(mockTrongKhoang(p, { tu: '', den: '' }, { luot, boCase: true }).map((d) => [d.attemptId, d]));
  const bundle = loadBundle(luot.map((a) => a.id), { boCase: true });
  const thieu = [...new Set(luot.filter((a) => !mock.has(a.id)).map((a) => a.student_id as number))];
  const ten = new Map<number, string>(thieu.length
    ? (db().prepare(`SELECT id, full_name FROM students WHERE id IN (${thieu.map(() => '?').join(',')})`).all(...thieu) as any[]).map((s) => [s.id, s.full_name])
    : []);
  for (const a of luot) {
    const d = mock.get(a.id);
    const scores = bundle.scores.get(a.id) ?? [];
    const kq = resultOf(a, scores, bundle.skips.get(a.id) ?? [], bundle.skillRows.get(a.id) ?? []);
    const bands = entryBandsOf(scores);
    const kv = kq.expectation;
    /* Kỹ năng: kết luận của bộ máy chấm (`verdicts`); W1 · W2 (verdict gộp W) so thẳng band với kỳ vọng của lượt — cùng luật cột "Dưới kỳ vọng · W1 / W2". */
    const o = (k: string): ODiemLuot => {
      const v = kq.verdicts.find((x) => x.skill === k);
      const band = v ? v.band : bands[k as keyof typeof bands] ?? null;
      if (band === null || band === undefined) return null;
      const sc = scores.find((x) => x.skill === k);
      const tc = sc && [sc.c1, sc.c2, sc.c3, sc.c4].some((x) => x !== null && x !== undefined) ? [sc.c1, sc.c2, sc.c3, sc.c4] : null;
      const raw: [number, number] | null = sc && sc.raw_score !== null && sc.raw_score !== undefined && sc.raw_total ? [sc.raw_score, sc.raw_total] : null;
      const ket = v ? (v.passed === false ? 'duoi' : v.passed === null ? null : kv !== null && band > kv ? 'vuot' : 'bang') : soSanhDiem(band, kv);
      return { v: band, kq: ket, ...(tc ? { tc } : {}), ...(raw ? { raw } : {}) };
    };
    const ovr = d?.ovr ?? kq.overall ?? null;
    const kn = { l: o(KN_LUOT_BANG.l), r: o(KN_LUOT_BANG.r), w1: o(KN_LUOT_BANG.w1), w2: o(KN_LUOT_BANG.w2), s: o(KN_LUOT_BANG.s) };
    /* N314: kỹ năng bị huỷ mà ô trống — `writing` của dòng lịch phủ cả W1 · W2. 0 câu (dòng lịch đã nạp). */
    const { huyKn: hk } = huyVangKn(bundle.skillRows.get(a.id), scores);
    const huyKn = Object.fromEntries((Object.keys(kn) as KnLuot[]).flatMap((k) => {
      const ma = hk[KN_LUOT_BANG[k]] ?? (k === 'w1' || k === 'w2' ? hk.writing : undefined);
      return kn[k] === null && ma !== undefined ? [[k, ma]] : [];
    })) as Partial<Record<KnLuot, number>>;
    out.set(a.id, {
      attemptId: a.id, studentId: a.student_id, ten: d?.ten ?? ten.get(a.student_id) ?? '', classId: a.class_id ?? null, lop: a.class_code ?? '',
      mt: a.attempt_no, tuan: a.week_start,
      kn, ovr: ovr === null ? null : { v: ovr, kq: soSanhDiem(ovr, kv) }, kyVong: kv, ...(Object.keys(huyKn).length ? { huyKn } : {}),
    });
  }
  return out;
}

/** Gắn `luotDiem` (lượt `luotCua(row.id)`) vào dòng; `them` thêm trường riêng của nơi gọi (vd `knCua`). */
export function ganLuotDiem(p: Principal, rows: MetricRow[], luotCua: (id: number) => number | null, them?: (row: MetricRow) => Partial<DongLuotDiem>): MetricRow[] {
  const ld = dongLuotDiemCua(p, rows.map((r) => luotCua(r.id)).filter((x): x is number => x !== null));
  return rows.map((r) => {
    const id = luotCua(r.id);
    const d = id === null ? undefined : ld.get(id);
    return d ? ({ ...r, luotDiem: { ...d, ...them?.(r) } } as MetricRow) : r;
  });
}

/** Ngưỡng đạt chung của các bài (đầu panel "đạt từ 70 % mỗi môn"); nhiều ngưỡng → null (web không ghi). */
export const nguongCua = (bai: Map<number, DongBaiThuong & { nguong?: number }>): number | null => {
  const ds = new Set([...bai.values()].map((b) => b.nguong ?? null));
  const [x] = ds;
  return ds.size === 1 && x != null ? Math.round(x * 100) : null;
};

/**
 * PT-LOP-THUONG (PR-2, mockup v13 A3): dòng bảng của MỌI bài lớp thường — môn theo chương trình "câu đúng / tổng" + đạt theo ngưỡng của lớp (CÙNG
 * `evaluateAttemptRow` sinh ra số ở ô), % tổng của Final Test. Chỉ chạy khi mở panel: một câu lượt theo id + điểm (`loadBundle`) + tên em.
 */
export function dongBaiThuongCua(attemptIds: readonly number[]): Map<number, DongBaiThuong & { nguong?: number }> {
  const out = new Map<number, DongBaiThuong & { nguong?: number }>();
  const uniq = [...new Set(attemptIds)];
  if (!uniq.length) return out;
  const luot = luotTrongKhoang(`a.id IN (${uniq.map(() => '?').join(',')})`, uniq);
  const bundle = loadBundle(luot.map((a) => a.id), { boCase: true });
  const programmes = allProgrammes();
  const em = [...new Set(luot.map((a) => a.student_id as number))];
  const ten = new Map<number, string>((db().prepare(`SELECT id, full_name FROM students WHERE id IN (${em.map(() => '?').join(',')})`).all(...em) as any[]).map((s) => [s.id, s.full_name]));
  for (const a of luot) {
    const ev = evaluateAttemptRow(a, bundle, programmes);
    const scores = bundle.scores.get(a.id) ?? [];
    const ma = a.programme_code ?? a.cy_programme_code ?? null;
    const khoa = Object.keys(ev.skills).length ? Object.keys(ev.skills) : [...new Set(scores.map((x) => x.skill as string))];
    const mon: DongBaiThuong['mon'] = {};
    for (const k of khoa) {
      const sc = scores.find((x) => (LEGACY_REGULAR_SKILL_MAP[x.skill] ?? x.skill) === k);
      const sk = ev.skills[k];
      mon[tenMonNgan(ma, k)] = sc && sc.raw_score !== null && sc.raw_score !== undefined && sc.raw_total
        ? { dung: sc.raw_score, tong: sc.raw_total, dat: !sk || sk.bo || !sk.evaluable ? null : !sk.under } : null;
    }
    const tl = a.kind === 'final' && ev.tyLeTong != null ? ev.tyLeTong : null;
    out.set(a.id, {
      attemptId: a.id, studentId: a.student_id, ten: ten.get(a.student_id) ?? '', classId: a.class_id ?? null, lop: a.class_code ?? '',
      chuongTrinh: (ma && programmes.get(ma)?.name) || ma || '', bai: a.kind, nhanBai: tenBaiLop(a.class_id, a.kind, a.attempt_no) ?? nhanBai(khoaBai(a.kind, a.attempt_no)), tuan: a.week_start,
      mon, tong: tl === null ? null : Math.round(tl * 1000) / 10, datTong: tl === null || ev.nguong === undefined ? null : tl >= ev.nguong, nguong: ev.nguong,
    });
  }
  return out;
}
