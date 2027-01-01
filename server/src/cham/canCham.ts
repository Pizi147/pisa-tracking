/**
 * KHU VỰC TEST — ba câu hỏi ĐỌC của việc chấm điểm (spec §3.5):
 *
 *   lichTest     "tuần này có những lượt Test nào, còn phải chấm gì" — MỘT lời gọi đủ cho màn Lịch Test (PR-UX1, PR-LT3 ba khối):
 *                dải số, khối 1 "Test quá hạn chấm" (`noQuaHan`), khối 2 "Test chấm tuần này" + khối 3 "Lịch Test" (`hangLopTuan`).
 *   chamSheet    "mở bảng chấm của một lớp" — MỘT CỬA, tự chọn đúng bảng theo loại lớp.
 *
 * Module này KHÔNG có luật nghiệp vụ mới: nó gọi `listAttempts`, `classScoreSheet`, `regularSheet` và các hàm thuần ở
 * `shared/domain/chamDiem.ts`. Có nó để giao diện chỉ hỏi một nơi, và để chỗ mở bảng chấm không còn phải tự đoán lớp
 * này là FT hay lớp thường.
 */
import { notFound } from '../util.ts';
import { DS_JSON, db, docTruoc, motLanTinh, theoLoJson } from '../db.ts';
import { demoToday } from '../demoConfig.ts';
import {
  LOP_NAY_SQL, activeAt, bangLop, can, classScopeSql, coTheXemLuotCham, coVaiCx, defaultWorkScope, editableSkills, laGvSpeaking, laHeadHoacQt, isCoreTeacherOf, lopDayDu, lopFtChoGvSpeaking, lopMt0ChoGvSpeaking, mySkills, scopeLichTest, scopeXemLuotCham, type Principal,
} from '../permissions.ts';
import { O_TRONG, laMtFt, LUOT_LOP_SQL, ASSESSED_SKILLS, SO_BAI_GOC, SO_TEST_GOC, tachBaiId, CHAM_CHEO, O_FT_XONG_SQL, khoaBai, nhanBai, dauTruCuaO, LUOT_TINH_NO_SQL, PERMISSIONS, boMonLich, khoiCham, khungCua, laChamCheo, lopTuMo, tenMonNgan, type Khung, nhanLopLichTest, soSanhLop, soSanhLopCham, trangThaiChamLabel, type LoaiNhanLop, type PhamViLichTest, soTenViet } from '../../../shared/domain/index.ts';
import { classScoreSheet, conBaiCanCham, cuaLuoiFt, docClassScoreSheet, docListAttempts, listAttempts, type AttemptFilters, type MonDoiLich } from '../fasttrack/attempts.ts';
import { pendingMovesFor } from '../fasttrack/absence.ts';
import { choSuaLichTest } from '../platform/moSuaLichTest.ts';
import { HV_DANG_HOC_SQL, LUOT_HIEN_TAI_SQL, QUAY_LAI_SQL, oConNoKhiDung } from '../students/tamDung.ts';
import { assessedSkillOf } from '../fasttrack/scoring.ts';
import { tuanTheoId } from '../fasttrack/skillSchedule.ts';
import { finalLenFt } from '../fasttrack/mt0.ts';
import { allProgrammes, cheDoCua, cuaLuoiThuong, docRegularSheet, dongLopLuoi, isRatioClass, programmeOfClass, regularSheet, tenBaiLop, type CheDo } from '../normal/regular.ts';
import { ensurePeriod, quaHanNhapDiem, skillScoreDeadline, weekInfo } from '../platform/week.ts';
import { addDays } from '../util.ts';
import { overdueScoreBai, rowsFor } from '../worklist/metrics.ts';
import { giaoCham, nguoiGiuO, noDiemKemTuan, oCuaToi } from '../worklist/scoreDebt.ts';
import { demChamTest, laChungCua, lopChamChung, lopNhapDiemDuoc, type DemChamTest } from './demChamTest.ts';
import { t } from '../../../shared/i18n/index.ts';
import { sExTuan, type DongSEx } from './sExpert.ts';
import { khoaCuaNguoi } from '../worklist/viecKhoa.ts';
import { lopXemThieuDiem } from './thieuDiem.ts';

/**
 * LOC-TVV (chủ SP 28/11): bộ lọc TVV của Lịch Test — chỉ em có `consultant_user_id` = TVV đó. Head / Quản trị / CX (+ Lead TVV) chọn TVV bất kỳ;
 * vai TVV mặc định chính mình, `all` = bỏ lọc, id khác bị thay bằng chính mình; vai khác không lọc. `raw`: tham số `tvv` trên đường dẫn.
 */
export const chonTvvKhac = (p: Principal): boolean => laHeadHoacQt(p) || coVaiCx(p);
const laVaiTvv = (p: Principal): boolean => p.roleKeys.includes('consultant');
/**
 * LOC-TVV-P2 (PTA rà #2320): TVV đang hoạt động ở chi nhánh trong phạm vi người xem (vai toàn hệ thống: mọi chi nhánh; `branchId` thu về một chi nhánh) —
 * cùng điều kiện `TVV_SQL` của `dsTvv`. Một câu. Ô chọn TVV của Lịch Test và việc nhận tham số `tvv` (Lịch Test, lưới, Xuất) dùng chung — id ngoài danh sách
 * bị bỏ qua (không lọc theo người lạ, không ghi tên họ vào tệp xuất).
 */
export function dsTvvTrongPhamVi(p: Principal, o: { id?: number; branchId?: number | null } = {}): { id: number; ten: string }[] {
  const cns = p.grants.some((g) => g.branchId == null) ? null : [...new Set(p.grants.map((g) => g.branchId))];
  const dk: [string, unknown][] = [];
  if (o.id != null) dk.push(['u.id = ?', o.id]);
  if (cns) dk.push(['ur.branch_id IN (SELECT value FROM json_each(?))', JSON.stringify(cns)]);
  if (o.branchId != null) dk.push(['ur.branch_id = ?', o.branchId]);
  const ds = db().prepare(`SELECT DISTINCT u.id, u.full_name AS ten FROM users u JOIN user_roles ur ON ur.user_id = u.id AND ur.status = 'active'
      JOIN roles r ON r.id = ur.role_id AND r.key = 'consultant'
     WHERE u.status = 'active' AND u.approval_state = 'approved'${dk.map(([x]) => ` AND ${x}`).join('')}`).all(...dk.map(([, v]) => v)) as { id: number; ten: string }[];
  return ds.sort((a, b) => soTenViet(a.ten, b.ten));
}
export const tenTvvTrongPhamVi = (p: Principal, id: number): string | null => dsTvvTrongPhamVi(p, { id })[0]?.ten ?? null;
export function tvvLoc(p: Principal, raw: string | null | undefined): number | null {
  if (raw === 'all') return null;
  const id = raw ? Number(raw) : NaN;
  if (Number.isInteger(id) && id > 0) return chonTvvKhac(p) ? (tenTvvTrongPhamVi(p, id) != null ? id : null) : laVaiTvv(p) ? p.userId : null;
  /* Đợt 71e (K8-L06, N484): Admin chi nhánh kiêm TVV vào là thấy cả chi nhánh; HV của mình thì chọn ở ô TVV. */
  return laVaiTvv(p) && !chonTvvKhac(p) && !p.roleKeys.includes('office_admin') ? p.userId : null;
}
/** Em của một TVV — MỘT câu; nơi gọi lọc danh sách đã nạp (khối Quá hạn, S Ex, nhắc MT cũ, lưới lớp, ô quá hạn). */
export const emCuaTvv = (tvv: number): Set<number> =>
  new Set((db().prepare('SELECT id FROM students WHERE consultant_user_id = ?').all(tvv) as any[]).map((r) => r.id as number));

export function chamSheet(
  p: Principal, classId: number,
  /** `attemptNo` (PR-DL): bảng FT theo một số lượt MT, không lọc tuần — thắng `periodId`. */
  opts: { periodId?: number | null; kind?: string | null; attemptNo?: number; tvv?: number | null } = {},
  today: string = demoToday(),
) {
  const kq = bangCham(p, classId, opts, today, xemQuaViec(p, classId, opts));
  /* LOC-TVV: lưới mở tại chỗ của Lịch Test lọc theo TVV — bỏ hàng em ngoài tập ở máy chủ (web không nhận em của TVV khác). */
  if (opts.tvv) {
    const em = emCuaTvv(opts.tvv);
    const bang = (kq.ft ?? kq.thuong) as { rows: { studentId: number }[] } | null;
    if (bang) bang.rows = bang.rows.filter((r) => em.has(r.studentId));
  }
  return kq;
}

/* Đợt 3 (N287 ③): người theo dõi đúng việc Nhập điểm (lớp · bài · tuần thi — khoá `score:{lớp}|{bài}|p{tuần}|u{người giữ}`) đọc được lưới tuần đó dù không xem
   được lớp; ô sửa vẫn theo quyền của họ (không có → chỉ xem), tên HV không mở hồ sơ (`emChiXemBoTro`). Một câu, chỉ khi quyền lớp đã hỏng. */
const xemQuaViec = (p: Principal, classId: number, opts: ChonBang): boolean => !coTheXemLuotCham(p, { classId, kind: opts.kind })
  && opts.periodId != null && !opts.attemptNo && /^[a-z0-9_]+$/.test(opts.kind ?? 'mock')
  && khoaCuaNguoi(p.userId, ['cham'], `score:${classId}|${opts.kind ?? 'mock'}|p${opts.periodId}|u*`).length > 0;
/** Cổng `docTruocSauCong` của `GET /classes/:id/cham`: đúng cửa quyền của lưới mà `bangCham` sẽ mở (404 / 403). */
export function cuaCham(p: Principal, classId: number, opts: ChonBang): void {
  const quaViec = xemQuaViec(p, classId, opts);
  if (dongLopLuoi(classId) && opts.kind !== 'mt0' && isRatioClass(classId)) cuaLuoiThuong(p, classId, quaViec);
  else cuaLuoiFt(p, classId, opts.kind, quaViec);
}

function bangCham(
  p: Principal, classId: number, opts: { periodId?: number | null; kind?: string | null; attemptNo?: number }, today: string, quaViec = false,
) {
  const cls = dongLopLuoi(classId);
  if (!cls) throw notFound('Không tìm thấy lớp');
  const chung = {
    classId, classCode: cls.code as string, branchName: cls.branch_name as string,
    canPlanWeek: can(p, PERMISSIONS.PLAN_WEEK, { classId }),
    today,
  };
  /* PR-MT0: MT0 ở lớp thường chấm band — lưới FT chỉ các MT0 của lớp (tuỳ chọn tuần). */
  if (opts.kind === 'mt0') {
    return { ...chung, mode: 'ielts_band' as const, ft: classScoreSheet(p, classId, chonFt(opts), today, quaViec), thuong: null };
  }
  if (isRatioClass(classId)) {
    return { ...chung, mode: 'ratio' as const, thuong: regularSheet(p, classId, opts.kind ?? undefined, today, opts.attemptNo, undefined, quaViec), ft: null };
  }
  return { ...chung, mode: 'ielts_band' as const, ft: classScoreSheet(p, classId, chonFt(opts), today, quaViec), thuong: null };
}
type ChonBang = { periodId?: number | null; kind?: string | null; attemptNo?: number };
const chonFt = (o: ChonBang) => (o.kind === 'mt0' ? { theo: 'mt0' as const, periodId: o.periodId ?? null }
  : o.attemptNo ? { theo: 'luot' as const, attemptNo: o.attemptNo } : o.periodId ?? null);
/** Đợt 28b (`docTruoc`): câu đọc của `chamSheet` không chờ nhau — nơi gọi khai kèm chính `chamSheet` (hoặc hàm bọc nó). */
export const docChamSheet = (p: Principal, classId: number, o: ChonBang, today: string = demoToday()): (() => unknown)[] =>
  (o.kind !== 'mt0' && isRatioClass(classId) ? docRegularSheet(p, classId, o.kind ?? undefined, today, o.attemptNo) : docClassScoreSheet(p, classId, chonFt(o), today));

// ---------------------------------------------------------------- Khối 1 · Test quá hạn chấm

/**
 * MÔN CÒN NỢ ĐÃ BỊ DỜI LỊCH THẬT — dấu "-" của lớp thường hoặc dời do vắng (`MonDoiLich` ở attempts.ts); lịch tách
 * tuần theo kế hoạch KHÔNG tính (Q15 — chủ sản phẩm chốt chữ "lùi lịch"). `tuTuan` là tuần môn đó rời đi. Giao diện ghi
 * `{Kỹ năng} · lùi lịch của {tên}` khi một em, `{Kỹ năng} · lùi lịch · {n} HV` khi nhiều em; tooltip "Lùi lịch từ
 * {tuTuan} sang {sangTuan}". Mã tuần giữ nguyên dạng dữ liệu; ngày thứ Hai (`…Start`) để giao diện gọi `tuanLich`
 * — không bao giờ hiện mã có năm lên màn hình (G-6).
 */
export type LuiLich = {
  kyNang: string;
  hv: string[];
  tuTuan: string | null;
  sangTuan: string | null;
  tuTuanStart: string | null;
  sangTuanStart: string | null;
  /** PR-MT (YC-13.1 (3)): dời do vắng lần mấy — `null` khi lùi lịch không phải vì vắng. */
  lanVang: number | null;
};

/**
 * MỘT DÒNG KHỐI 1 "TEST QUÁ HẠN CHẤM" (PR-LT3 T17; tên kiểu giữ `DongNo` — D8) = lớp + đợt + TUẦN THI của các ô quá hạn (PR-UX1 Q2).
 * Tách theo tuần để bấm Chấm mở đúng lưới tuần đó; `attemptIds` để lưới chỉ hiện các em còn nợ.
 */
export type DongNo = {
  key: string; classId: number; classCode: string; mode: CheDo;
  /** Mã chương trình của lớp (MH2: tên môn theo chương trình — FOU G+V/P, Pre FOU Tổng hợp). */
  chuongTrinh: string | null;
  kind: string; attemptNo: number | null; dotLabel: string;
  periodId: number | null; weekStart: string | null;
  kyNang: string[]; kyNangLabel: string;
  conBai: number; soHv: number; attemptIds: number[];
  /** Cột Tiến độ (khung v75): mọi ô phải thi của lớp ở đợt, tuần này · ô đã có điểm (của mọi GV, như hàng lớp trong tuần). */
  tong: number; daCham: number;
  /** Hạn sớm nhất trong các ô còn nợ của dòng (ISO — giao diện tự định dạng). */
  han: string | null; quaHan: boolean;
  luiLich: LuiLich | null;
  /** Còn ít nhất một ô là môn người xem được PHÂN CÔNG (`mySkills`) → "Chờ bạn chấm". Speaking Mock (T18) không là của ai. */
  cuaToi: boolean;
  /** Người xem sửa được ít nhất một ô (kể cả đường sửa hộ) → nút "Chấm"; không thì "Xem". */
  duocCham: boolean;
  /** Người xem có dạy lớp này → "Chờ GV khác"; không dạy → "Chờ chấm". */
  coDayLop: boolean;
  /** OV-11e (TE-7): người có phân công — tách ô của người xem với ô GV khác (cùng hình `phan` của khối 2); Quản lý / Quản trị: `null`. */
  phan: PhanCuaBan | null;
  hrefDayDu: string;
  /** PR-VAI-a (UX-B5, Q23): tên GV đang nợ các ô của dòng (từ `pendingOwners`, sắp theo tên, không trùng); rồi `GV chấm chéo` (T18); môn chưa phân công → "chưa phân công". */
  gvNo: string[];
  /** GD-11a (⑦ A1, A3): "còn chờ: GV (môn)" — tên GV → môn nhập còn nợ (cùng nguồn `pendingOwners`); người có phân công không thấy phần của chính mình. */
  gvMon: Record<string, string[]>;
};

/** GD-11a (R7.6): "Nhập điểm lớp ›" của lưới theo tuần — Lịch Test đúng tuần + lớp (cùng đích `duongNhapDiemCu`). */
const lichTestHref = (classId: number, periodId: number | null) => `/test/lich?classId=${classId}${periodId ? `&periodId=${periodId}` : ''}`;

/** GD-11a: (tên, môn nhập) → `{ tên: [môn…] }`, môn theo thứ tự L R W1 W2 S, "GV chấm chéo" cuối. */
function gomGvMon(ds: readonly { ten: string; kn: string }[]): Record<string, string[]> {
  const m = new Map<string, Set<string>>();
  for (const x of ds) (m.get(x.ten) ?? m.set(x.ten, new Set()).get(x.ten)!).add(x.kn);
  const ten = [...m.keys()].sort((a, b) => (a === CHAM_CHEO ? 1 : b === CHAM_CHEO ? -1 : a.localeCompare(b, 'vi')));
  return Object.fromEntries(ten.map((x) => [x, [...m.get(x)!].sort(theoThuTu)]));
}

/** Tên đợt trên dòng: FT gọi MT{n}; lớp thường gọi "Giữa khoá"/"Cuối khoá" — không bao giờ gọi đợt lớp thường là MT. */
export const dotLabelOf = (kind: string, attemptNo: number | null) =>
  (laMtFt({ kind }) ? `MT${attemptNo ?? ''}` : nhanBai(khoaBai(kind, attemptNo)));   // OV-6b2: "Checkpoint 2"

/** Thứ tự môn cố định L · R · W · S (W1, W2 của FT nằm chỗ W) — dòng nào cũng đọc cùng một thứ tự. */
const THU_TU_KY_NANG = ['listening', 'reading', 'writing', 'writing1', 'writing2', 'speaking', 'tong_hop'];
const theoThuTu = (a: string, b: string) =>
  ((THU_TU_KY_NANG.indexOf(a) + 1 || 99) - (THU_TU_KY_NANG.indexOf(b) + 1 || 99));

/** OV-11e (CA3-12): kỹ năng của một phía (ô nhập) — W1 + W2 cùng phía gộp thành "W"; chỉ một task thì ghi đúng task đó. */
const gopW = (ds: Iterable<string>): string[] => {
  const s = new Set(ds);
  if (s.has('writing1') && s.has('writing2')) { s.delete('writing1'); s.delete('writing2'); s.add('writing'); }
  return [...s].sort(theoThuTu);
};

const kyNangLabelOf = (mode: CheDo, kyNang: string[], ct: string | null) =>
  (mode === 'ratio' && kyNang.length >= 4 ? `${kyNang.length} môn` : kyNang.map((k) => tenMonNgan(ct, k)).join(', '));

/**
 * Một dòng nhắc "MT lịch sử chưa nhập" của một lớp (K2-32). OV-11e (TE-8): mở Điểm theo lớp đúng lượt + "Chỉ ô còn trống · MT cũ" — số em = số hàng ở
 * nơi nó mở; nhiều lượt thì `luot` liệt kê "MT1 · 3 em · MT2 · 2 em", mỗi lượt một đường; `href` = lượt đầu.
 */
export type NhacLichSu = {
  classId: number; classCode: string; soEm: number; emIds: number[]; tenHv: string[]; href: string;
  /** `emIds` của lượt: RC11 — panel "MT cũ" (`bangTheoLuot.emMtCu`) lọc đúng em này. */
  luot: { so: number; soEm: number; emIds: number[]; href: string }[];
  /** N475 (`kemLopNay`): mã các lớp HV đang học khi khác lớp này. */
  lopNay?: string[];
};

/**
 * K2-32 — LƯỢT MT LỊCH SỬ CÒN THIẾU ĐIỂM, gom theo lớp: một dòng nhắc MỜ ở Lịch Test (không số đỏ, không vào dải số hay Nợ, không hạn;
 * Đợt 47, N500: không còn là việc ở Công việc). Chỉ lớp người xem là GVCN hoặc Quản lý (xếp tuần được lớp đó). Một câu cho mọi lớp.
 */
export function mtLichSuChuaNhap(p: Principal, o: { classIds?: number[] | null; branchId?: number | null; chiEm?: ReadonlySet<number> | null;
  /** TD-VIEC-2: nơi gọi chỉ dùng lớp `loc` trả true (QL "Của tôi" — lớp chưa có GVCN khác) → chỉ đọc lượt các lớp đó. */ loc?: (classId: number) => boolean;
  /** RC11: nơi gọi đã kiểm quyền xem lớp (`bangTheoLuot`) → không lọc theo vai GVCN / xếp tuần (GVBM, người chỉ xem vẫn ra đúng em). */ daKiemLop?: boolean; kemLopNay?: boolean } = {}): NhacLichSu[] {
  if (o.classIds && !o.classIds.length) return [];
  /*
   * GIAM-DOC-0611f (Turso 30/10–06/11: câu này 5,3 K dòng / lần × 2,55 K lần): không truyền lớp → trước đọc MỌI lượt MT lịch sử còn trống cả hệ thống (bản chính 641)
   * rồi mới lọc `duoc` dưới. Tập cha của `duoc` = lớp người xem là GVCN ∪ lớp thuộc chi nhánh của grant có `plan.week` (`can` → `grantCovers`; vai Giáo viên có quyền
   * này cũng phủ cả chi nhánh — `teacherAllows` mặc định true); grant toàn hệ thống → không lọc. `duoc` vẫn lọc như cũ → kết quả không đổi.
   */
  if (!o.classIds) {
    const pw = p.grants.filter((g) => g.permissions.has(PERMISSIONS.PLAN_WEEK));
    if (!pw.some((g) => g.branchId === null)) {
      const cn = new Set(pw.map((g) => g.branchId));
      o = { ...o, classIds: [...bangLop()].filter(([id, l]) => cn.has(l.branchId) || isCoreTeacherOf(p, id)).map(([id]) => id) };
      if (!o.classIds!.length) return [];
    }
  }
  if (o.loc) {
    o = { ...o, classIds: (o.classIds ?? [...bangLop().keys()]).filter(o.loc) };
    if (!o.classIds!.length) return [];
  }
  /* T23 (PR-MTa): ô "-" (không dự thi) của MT cũ không còn là ô chưa nhập — chỉ nhắc lượt còn ô trống thật. */
  const where = ['a.lich_su = 1', `a.status = 'planned'`, `c.status = 'active'`, `EXISTS (SELECT 1 FROM attempt_skills k
    WHERE k.attempt_id = a.id AND k.required = 1 AND k.sit_status != 'cancelled'
      AND (SELECT COUNT(*) FROM assessment_scores sc WHERE sc.attempt_id = a.id
            AND (CASE WHEN sc.skill IN ('writing1', 'writing2') THEN 'writing' ELSE sc.skill END) = k.skill
            AND (sc.band IS NOT NULL OR sc.raw_score IS NOT NULL OR sc.no_show_period_id IS NOT NULL))
        < (CASE WHEN k.skill = 'writing' THEN (CASE WHEN k.bo_task IS NULL THEN 2 ELSE 1 END) ELSE 1 END))`];   // P8: chỉ học một task Writing
  const params: unknown[] = [];
  if (o.classIds) { where.push(`a.class_id IN (${DS_JSON})`); params.push(JSON.stringify(o.classIds)); }
  if (o.branchId) { where.push('c.branch_id = ?'); params.push(o.branchId); }
  const rows = db().prepare(
    `SELECT a.class_id, a.student_id, s.full_name, a.attempt_no, c.code${o.kemLopNay ? `, ${LOP_NAY_SQL('a')} AS lop_nay` : ''} FROM assessment_attempts a
       JOIN students s ON s.id = a.student_id AND ${LUOT_HIEN_TAI_SQL('a', 's', true)}   -- lỗi chủ SP 28/10: chỉ lượt hiện tại; cùng tập hàng Điểm theo lớp (HV Tạm dừng giữ như cũ)
       JOIN classes c ON c.id = a.class_id LEFT JOIN report_periods rp ON rp.id = a.planned_period_id
      WHERE ${where.join(' AND ')} ORDER BY c.code, rp.week_start`,
  ).all(...params) as any[];
  const duoc = new Map<number, boolean>();
  const theoLop = new Map<number, { classCode: string; em: Map<number, string>; luot: Map<number, Set<number>>; nay: Set<string> }>();
  for (const r of rows) {
    if (o.chiEm && !o.chiEm.has(r.student_id)) continue;   // LOC-TVV
    if (!duoc.has(r.class_id)) duoc.set(r.class_id, !!o.daKiemLop || isCoreTeacherOf(p, r.class_id) || can(p, PERMISSIONS.PLAN_WEEK, { classId: r.class_id }));
    if (!duoc.get(r.class_id)) continue;
    const l = theoLop.get(r.class_id) ?? { classCode: r.code as string, em: new Map<number, string>(), luot: new Map<number, Set<number>>(), nay: new Set<string>() };
    l.em.set(r.student_id, r.full_name);
    if (r.lop_nay) l.nay.add(r.lop_nay);
    (l.luot.get(r.attempt_no) ?? l.luot.set(r.attempt_no, new Set()).get(r.attempt_no)!).add(r.student_id);
    theoLop.set(r.class_id, l);
  }
  return [...theoLop].map(([classId, l]) => {
    const luot = [...l.luot].sort((a, b) => a[0] - b[0])
      .map(([so, em]) => ({ so, soEm: em.size, emIds: [...em], href: `/test/diem-lop?lop=${classId}&luot=mt:${so}&trong=cu&ma=${encodeURIComponent(l.classCode)}` }));   // AUDIT-1611 A1-05: `ma` = tiêu đề trang có mã lớp, 0 câu đọc thêm
    return { classId, classCode: l.classCode, soEm: l.em.size, emIds: [...l.em.keys()], tenHv: [...l.em.values()], href: luot[0].href, luot, ...(l.nay.size ? { lopNay: [...l.nay] } : {}) };
  }).sort((a, b) => soSanhLop({ code: a.classCode }, { code: b.classCode }));   // PR-UXF-a U1
}

/**
 * Dựng dòng phụ "lùi lịch" cho từng dòng Nợ tuần trước từ các ô có bằng chứng dời. Một dòng chỉ có MỘT dòng phụ: môn lùi
 * gặp đầu tiên; `hv` là mọi em của dòng có CHÍNH môn đó bị dời (Q15).
 *
 * Tuần cũ: dấu "-" mang sẵn id tuần cũ; dời do vắng thì đọc dòng `skill_week_moved_absence` MỚI NHẤT của lịch sử đợt
 * (`old_value` là mã tuần). Hai câu đọc gộp cho cả danh sách, không hỏi theo từng dòng.
 */
function dungLuiLich(
  doi: Array<{
    key: string; skill: string; hv: string; attemptId: number; moved: MonDoiLich;
    sangTuan: string | null; sangTuanStart: string | null;
  }>,
): Map<string, LuiLich> {
  const out = new Map<string, LuiLich>();
  if (!doi.length) return out;
  const conn = db();
  const tuan = new Map<number, { code: string; weekStart: string }>();
  const theoMa = new Map<string, string>();
  const vang = new Map<string, string>();   // `${attemptId}:${kỹ năng đánh giá}` → mã tuần cũ

  for (const [id, r] of tuanTheoId(doi.map((x) => x.moved.fromPeriodId).filter((x): x is number => !!x))) tuan.set(id, { code: r.code, weekStart: r.week_start });   // TOC-DO-2511
  theoLoJson([...new Set(doi.filter((x) => x.moved.by === 'absence').map((x) => x.attemptId))], (json) => {
    for (const r of conn.prepare(
      `SELECT attempt_id, field, old_value FROM attempt_schedule_history
        WHERE action = 'skill_week_moved_absence' AND attempt_id IN (${DS_JSON}) ORDER BY id`,
    ).all(json) as any[]) vang.set(`${r.attempt_id}:${r.field}`, r.old_value);
  });
  theoLoJson([...new Set(vang.values())].filter(Boolean), (json) => {
    for (const r of conn.prepare(`SELECT code, week_start FROM report_periods WHERE code IN (${DS_JSON})`).all(json) as any[]) {
      theoMa.set(r.code, r.week_start);
    }
  });

  for (const x of doi) {
    const cu = out.get(x.key);
    if (cu) {
      if (cu.kyNang === x.skill && !cu.hv.includes(x.hv)) cu.hv.push(x.hv);
      continue;
    }
    let tuTuan: string | null = null;
    let tuTuanStart: string | null = null;
    if (x.moved.fromPeriodId) {
      const t = tuan.get(x.moved.fromPeriodId);
      tuTuan = t?.code ?? null; tuTuanStart = t?.weekStart ?? null;
    } else {
      /* W1/W2 của FT dời theo lịch của môn Writing. */
      const maCu = vang.get(`${x.attemptId}:${assessedSkillOf(x.skill)}`) ?? null;
      tuTuan = maCu; tuTuanStart = maCu ? theoMa.get(maCu) ?? null : null;
    }
    out.set(x.key, {
      kyNang: x.skill, hv: [x.hv], tuTuan, sangTuan: x.sangTuan, tuTuanStart, sangTuanStart: x.sangTuanStart, lanVang: x.moved.lanVang,
    });
  }
  return out;
}

/** Ô chưa chấm thi trước tuần trước mà CHƯA quá hạn (hạn riêng dời xa — T15): khối 2 dựng lại hàng lớp tuần đó cho đúng các ô này. `oNhap` = ô nhập (W1/W2 riêng). */
export type OHanRieng = { periodId: number; attemptId: number; oNhap: string };

/**
 * KHỐI 1 "TEST QUÁ HẠN CHẤM" (PR-LT3 T15–T17) — ô còn nợ mà `khoiCham` xếp `'qua-han'`, tính theo HÔM NAY (không theo tuần đang xem:
 * lùi / tiến tuần khối 1 y nguyên), trong các lớp đang lọc. Ô thi tuần trước bỏ qua (khối 2 dựng bằng `hangLopTuan`); ô cũ hơn chưa
 * quá hạn trả ra `hanRieng`.
 *
 * Dùng nguyên `listAttempts` (phạm vi `managed`: cả môn của người khác — GV thấy dòng môn khác với nút "Xem") với ĐÚNG
 * luật lọc của `need: 'my_scores'` (`conBaiCanCham`): cùng một tập bài với badge "n bài chờ chấm" ở danh sách lớp và với
 * Việc cần làm, nên ba nơi không lệch số. Hàm này chỉ GOM DÒNG theo lớp + đợt + tuần.
 */
type LocNo = { branchId?: number | null; classIds: ReadonlySet<number> | null; lopCham?: ReadonlySet<number> };
/** Mọi lớp phải đọc: lớp đang lọc + lớp có bài Chấm Test của người xem (`lopCham`, có thể ngoài "Lớp tôi dạy": GV cũ còn bài). `null` = không lọc lớp. */
const lopDoc = (f: LocNo): ReadonlySet<number> | null => (f.classIds && f.lopCham?.size ? new Set([...f.classIds, ...f.lopCham]) : f.classIds);
const locNoQuaHan = (f: LocNo, tuanTruoc: string): AttemptFilters => ({
  branchId: f.branchId ?? undefined, classId: lopDoc(f)?.size === 1 ? [...lopDoc(f)!][0] : undefined,
  scope: 'managed', chiDangHoc: true, phamViCham: true, phamViLich: true, chiConO: true,
  /* TD7c: khối 1 + ô hạn riêng chỉ lấy ô thi trước tuần trước (`khoiCham`: tuần trước / tuần này → khối 2, đã có `hangLopTuan`) — lượt khác không nạp. */
  chiTruocTuan: tuanTruoc, lopDuTuan: [...f.lopCham ?? []],
});
/**
 * Số ô phải thi của từng nhóm (lớp × đợt × tuần) ở khối Quá hạn chấm, khoá như `DongNo.key`; Writing chấm band = hai ô W1, W2. Một câu, đã gộp nhóm. Chọn đợt bằng cờ
 * `o_cho_tu` (đợt còn ô chờ từ trước tuần trước: `khoiCham`), không chờ kết quả của `listAttempts` → đi cùng lượt mạng với các câu khác (`docTruoc`).
 */
function demPhaiThi(p: Principal, f: LocNo & { chiEm?: ReadonlySet<number> | null }, today: string): Map<string, number> {
  const out = new Map<string, number>(), lop = lopDoc(f), moc = addDays(weekInfo(today).weekStart, -7), dot = (a: string) => `${a}.class_id, ${a}.kind, COALESCE(${LUOT_LOP_SQL(a)}, 0)`;
  /* Cùng phạm vi với `listAttempts(phamViLich)`: chỉ để khỏi đếm lớp ngoài; hàng nào hiện vẫn do `noQuaHan` quyết. */
  const scope = scopeLichTest(p), cs = classScopeSql(scope), mt0 = scope.all ? [] : lopMt0ChoGvSpeaking(p, today);
  const loc: string[] = [], thamSo: unknown[] = [];
  if (lop) { loc.push(`x.class_id IN (${DS_JSON})`); thamSo.push(JSON.stringify([...lop])); }
  if (!scope.all || f.branchId) {
    loc.push(`x.class_id IN (SELECT c.id FROM classes c WHERE (${cs.sql} OR c.id IN (${DS_JSON}))${f.branchId ? ' AND c.branch_id = ?' : ''})`);
    thamSo.push(...cs.params, JSON.stringify(mt0), ...(f.branchId ? [f.branchId] : []));
  }
  type D = { key: string; tuan: string; ql: string | null; n: number };
  /* Đợt 48 lượt 2: gộp theo lượt × tuần trước rồi mới tra ngày quay lại — một lần mỗi lượt, không mỗi ô kỹ năng. */
  for (const r of db().prepare(`SELECT d.key, d.tuan, CASE WHEN EXISTS (SELECT 1 FROM journey_events q WHERE q.student_id = d.sid AND q.event_type = 'resume') THEN ${QUAY_LAI_SQL('d.sid')} END AS ql, SUM(d.n) AS n
      FROM (SELECT a.class_id || ':' || a.kind || ':' || COALESCE(${LUOT_LOP_SQL('a')}, 0) || ':' || rp.id AS key, rp.week_start AS tuan, a.student_id AS sid,
        SUM(CASE WHEN k.skill = 'writing' AND COALESCE(k.bo_task, '') = '' AND a.kind IN ('mock', 'mt0', 'mtp') THEN 2 ELSE 1 END) AS n
      FROM assessment_attempts a JOIN attempt_skills k ON k.attempt_id = a.id AND k.required = 1 AND k.sit_status IN ('scheduled', 'sat')
        JOIN report_periods rp ON rp.id = COALESCE(k.planned_period_id, a.planned_period_id) AND rp.week_start < ?
        JOIN students s ON s.id = a.student_id AND ${LUOT_HIEN_TAI_SQL('a', 's')}
      WHERE (${dot('a')}) IN (SELECT ${dot('x')} FROM assessment_attempts x WHERE x.o_cho_tu < ? AND x.status != 'cancelled'${loc.map((c) => ` AND ${c}`).join('')})
        AND a.status != 'cancelled' AND ${LUOT_TINH_NO_SQL('a')}${f.chiEm ? ` AND a.student_id IN (${DS_JSON})` : ''}
      GROUP BY a.id, rp.id) d GROUP BY 1, 2, 3`).all(moc, moc, ...thamSo, ...(f.chiEm ? [JSON.stringify([...f.chiEm])] : [])) as D[]) {
    if (oConNoKhiDung(null, r.tuan, r.ql)) out.set(r.key, (out.get(r.key) ?? 0) + r.n);
  }
  return out;
}

export function noQuaHan(
  p: Principal,
  f: LocNo & { lopCuaToi: ReadonlySet<number>; coPhanCong?: boolean; chiEm?: ReadonlySet<number> | null },
  today: string = demoToday(),
  phaiThiCua: () => ReadonlyMap<string, number> = () => demPhaiThi(p, f, today),
): { dong: DongNo[]; hanRieng: OHanRieng[]; /** Dòng đã đọc, cho `demChamTest`. */ luot: readonly any[] } {
  if (lopDoc(f)?.size === 0) return { dong: [], hanRieng: [], luot: [] };
  const tuanHomNay = weekInfo(today).weekStart;
  const tuanTruoc = addDays(tuanHomNay, -7);
  /* PR-UXF-a T65: em Tạm dừng không sinh nợ điểm (Lịch Test + khối Nợ). */
  /* Rà #218 I2: cùng phạm vi khối 2/3 (`scopeXemLuotCham`) — GV Speaking chấm chéo thấy S Mock quá hạn của lớp FT cùng chi nhánh. */
  const { rows: moiEm } = listAttempts(p, locNoQuaHan(f, tuanTruoc));
  const rows = f.chiEm ? moiEm.filter((a: any) => f.chiEm!.has(a.studentId)) : moiEm;   // LOC-TVV
  /* Một câu mỗi LỚP (như `isRatioClass` trước đây), không mỗi dòng: cách chấm + mã chương trình. */
  const lopInfo = new Map<number, { mode: CheDo; ct: string | null }>();
  const lopOf = (classId: number) => {
    if (!lopInfo.has(classId)) {
      const pg = programmeOfClass(classId);
      lopInfo.set(classId, { mode: cheDoCua(pg?.code), ct: pg?.code ?? null });
    }
    return lopInfo.get(classId)!;
  };

  type ChiTiet = {
    skill: string; deadline: string | null; periodId: number | null; weekCode: string | null; weekStart: string | null;
    /** PR-UXF-a Q10: cờ quá hạn của CHÍNH ô (`viewSkill.overdue`) — không tự tính lại từ hạn. */
    overdue: boolean;
    moved: MonDoiLich | null;
  };
  type Gom = DongNo & {
    _hs: Set<number>; _aid: Set<number>; _gv: Set<string>; _chuaPc: boolean; _gvMon: { ten: string; kn: string; toi: boolean }[];
    /* OV-11e (TE-7): phần của người xem / của GV khác (cùng luật `hangLopTuan`). */
    _toiKn: Set<string>; _toiCon: number; _toiQuaHan: boolean; _khacKn: Set<string>; _khacCon: number; _khacTre: number | null;
  };
  /* Môn NHẬP của người xem ở lớp (W1, W2 phân công riêng) — hỏi một lần mỗi lớp + môn; S Mock chấm chéo không là của ai (T18). */
  const cuaToiNho = new Map<string, boolean>();
  /* N71 · Q2: ô đã thi là việc của người lúc thi (`oCuaToi`) — cùng Công việc, badge lớp, Lịch Test tuần. */
  const cuaToi = (classId: number, kind: string, nhap: string, tuan: string | null) => {
    if (laChamCheo(kind, nhap)) return false;
    const k = `${classId}:${nhap}`;
    if (!cuaToiNho.has(k)) cuaToiNho.set(k, mySkills(p, classId, [nhap]).length > 0);
    return oCuaToi(p, classId, nhap, tuan, today, cuaToiNho.get(k)!);
  };
  type Doi = {
    key: string; skill: string; hv: string; attemptId: number; moved: MonDoiLich;
    sangTuan: string | null; sangTuanStart: string | null;
  };
  const gom = new Map<string, Gom>(), conHet = new Map<string, number>();   // `conHet`: mọi ô chưa điểm của nhóm, kể cả ô được dời hạn chưa quá hạn
  const doi: Doi[] = [];
  const hanRieng: OHanRieng[] = [];
  for (const a of rows as any[]) {
    if (!a.classId || a.status === 'cancelled' || !conBaiCanCham(a)) continue;
    if (f.classIds && !f.classIds.has(a.classId)) continue;
    const so = a.luotLop ?? a.attemptNo ?? null;   // N564: khối theo lớp gom theo lượt của lớp
    for (const x of (a.pendingDetail ?? []) as ChiTiet[]) {
      if (!x.weekStart) continue;
      const key = `${a.classId}:${a.kind}:${so ?? 0}:${x.periodId ?? 0}`;
      conHet.set(key, (conHet.get(key) ?? 0) + 1);
      if (khoiCham({ tuanThi: x.weekStart, tuanHomNay, quaHan: x.overdue }) !== 'qua-han') {
        if (x.weekStart < tuanTruoc && x.periodId) {
          hanRieng.push({ periodId: x.periodId, attemptId: a.id, oNhap: x.skill });
        }
        continue;
      }
      /* Rà 11/11 #2 (G1-01): S chấm chéo quá hạn VÀO khối "Quá hạn chấm" — cùng tập với dải số (`oQuaHanCham`); T18 06/11 cho hiện ở Chấm Test. */
      let cu = gom.get(key);
      if (!cu) {
        const mt0 = a.kind === 'mt0';   // PR-MT0: MT0 ở lớp thường chấm band, tên môn IELTS
        cu = {
          key, classId: a.classId, classCode: a.classCode ?? O_TRONG, mode: mt0 ? 'ielts_band' : lopOf(a.classId).mode, chuongTrinh: mt0 ? null : lopOf(a.classId).ct,
          kind: a.kind, attemptNo: so, dotLabel: tenBaiLop(a.classId, a.kind, so) ?? dotLabelOf(a.kind, so),
          periodId: x.periodId, weekStart: x.weekStart,
          kyNang: [], kyNangLabel: '', conBai: 0, soHv: 0, attemptIds: [], tong: 0, daCham: 0, han: null, quaHan: false, luiLich: null,
          cuaToi: false, duocCham: false, coDayLop: f.lopCuaToi.has(a.classId), phan: null, hrefDayDu: '', gvNo: [], gvMon: {},
          _hs: new Set(), _aid: new Set(), _gv: new Set(), _chuaPc: false, _gvMon: [],
          _toiKn: new Set(), _toiCon: 0, _toiQuaHan: false, _khacKn: new Set(), _khacCon: 0, _khacTre: null,
        };
        gom.set(key, cu);
      }
      if (!cu.kyNang.includes(x.skill)) cu.kyNang.push(x.skill);
      cu.conBai += 1;
      cu._hs.add(a.studentId);
      cu._aid.add(a.id);
      const gv = (a.pendingOwners ?? {})[x.skill] ?? null;   // cùng nguồn tên với lượt (listAttempts) — không câu SQL mới
      if (gv) cu._gv.add(gv); else cu._chuaPc = true;
      const toi = cuaToi(a.classId, a.kind, x.skill, x.weekStart);
      cu._gvMon.push({ ten: gv ?? 'chưa phân công', kn: x.skill, toi });
      if (x.deadline && (!cu.han || x.deadline < cu.han)) cu.han = x.deadline;
      if (x.overdue) cu.quaHan = true;
      if (toi) {
        cu._toiKn.add(x.skill); cu._toiCon += 1;
        if (x.overdue) cu._toiQuaHan = true;
      } else {
        cu._khacKn.add(x.skill); cu._khacCon += 1;
        if (x.overdue && x.deadline) {
          cu._khacTre = Math.max(cu._khacTre ?? 0, Math.round((Date.parse(today.slice(0, 10)) - Date.parse(x.deadline.slice(0, 10))) / 86_400_000));
        }
      }
      /* Lùi lịch CHỈ khi có bằng chứng dời thật (`moved` — dấu "-" hoặc dời do vắng), không suy từ thứ tự tuần. */
      if (x.moved) {
        doi.push({
          key, skill: x.skill, hv: a.studentName, attemptId: a.id, moved: x.moved,
          sangTuan: x.weekCode, sangTuanStart: x.weekStart,
        });
      }
    }
  }
  const luiLichOf = dungLuiLich(doi);
  const phaiThi = phaiThiCua();

  const dong: DongNo[] = [...gom.values()].map((d) => {
    const { _hs, _aid, _gv, _chuaPc, _gvMon, _toiKn, _toiCon, _toiQuaHan, _khacKn, _khacCon, _khacTre, ...rest } = d;
    const kyNang = [...d.kyNang].sort(theoThuTu);
    /* OV-11e (TE-7, CA3-4): người có phân công — "Quá hạn" đỏ + số chỉ phần của mình; Quản lý / Quản trị (xếp lịch được lớp) — mọi ô, như cũ. */
    const phanRieng = !!f.coPhanCong && !can(p, PERMISSIONS.PLAN_WEEK, { classId: d.classId });
    return {
      ...rest,
      quaHan: phanRieng ? _toiQuaHan : rest.quaHan,
      phan: phanRieng ? {
        toi: _toiKn.size ? { kyNang: gopW(_toiKn), con: _toiCon } : null,
        khac: _khacCon ? { kyNang: gopW(_khacKn), con: _khacCon, quaHanNgay: _khacTre } : null,
      } : null,
      kyNang,
      kyNangLabel: kyNangLabelOf(d.mode, kyNang, d.chuongTrinh),
      soHv: _hs.size,
      ...((con, tong) => ({ tong, daCham: tong - con }))(conHet.get(d.key)!, Math.max(phaiThi.get(d.key) ?? 0, conHet.get(d.key)!)),
      gvNo: [...[..._gv].filter((x) => x !== CHAM_CHEO).sort((x, y) => x.localeCompare(y, 'vi')), ...(_gv.has(CHAM_CHEO) ? [CHAM_CHEO] : []), ...(_chuaPc ? ['chưa phân công'] : [])],
      gvMon: gomGvMon(_gvMon.filter((x) => !phanRieng || !x.toi)),
      attemptIds: [..._aid],
      luiLich: luiLichOf.get(d.key) ?? null,
      cuaToi: _toiKn.size > 0,   // N71 · Q2: theo từng ô (`cuaToi` trên) — không theo phân công hôm nay
      /* Chỉ còn ô Speaking Mock (không của ai) → "Chờ chấm", không "Chờ GV khác" (mockup LT3, T18). */
      coDayLop: rest.coDayLop && kyNang.some((k) => !laChamCheo(d.kind, k)),
      duocCham: _toiKn.size > 0 || editableSkills(p, d.classId, kyNang).length > 0,   // N71 · Q2: GV cũ chấm được ô mình giữ
      /* GD-11a (⑦ A4, R7.6): lưới theo tuần → thẳng Lịch Test đúng tuần + lớp (không qua đường cũ `/nhap-diem` chuyển hướng). */
      hrefDayDu: d.kind === 'mt0' ? (d.periodId ? lichTestHref(d.classId, d.periodId) : `/nhap-diem/${d.classId}?kind=mt0`)
        : d.mode === 'ielts_band'
        ? lichTestHref(d.classId, d.periodId)
        : `/nhap-diem/${d.classId}?kind=${encodeURIComponent(khoaBai(d.kind, d.attemptNo))}`,
    };
  });
  /* XEP-CHAM-TEST (chủ SP 16/11, thay PR-UXF-a U1 phần trong lớp): lớp thường có bài lên đầu → mã lớp số nhỏ trước (`xepLopCham`);
     trong lớp: tuần gần nhất lên đầu, hoà → quá hạn trước. */
  dong.sort((x, y) => xepLopCham(x, y) || (y.weekStart ?? '').localeCompare(x.weekStart ?? '') || (Number(y.quaHan) - Number(x.quaHan)));
  return { dong, hanRieng, luot: moiEm };
}

/**
 * UX-2 (1) "QUÁ HẠN CHẤM" của dải số Lịch Test — CÙNG tập với Tổng quan "Bài quá hạn" (`overdueScoreBai`, chỉ số `bai-qua-han-nhap-diem`):
 * mọi ô có cờ quá hạn (cả ô thi tuần trước đang nằm ở khối 2), cả hai khung, cùng phạm vi quyền. "Lớp tôi dạy" / lớp đang lọc chỉ khoanh lớp;
 * người có phân công xem "Lớp tôi dạy" đếm ô của mình, ô GV khác vào `khac` (OV-11e TE-7). Khác khối 1 (`noQuaHan`): khối chia theo tuần thi.
 */
/** "Lớp tôi dạy" của Lịch Test / Quá hạn chấm: phân công đang hiệu lực + N71 · Q2 lớp GV cũ còn bài thi chưa chấm (`phanCongCu` — đã đọc cùng phiên, 0 câu). */
const lopToiDay = (p: Principal, today: string): Set<number> =>
  new Set([...p.assignments.filter((a) => activeAt(a, today)).map((a) => a.classId), ...(p.phanCongCu ?? []).map((a) => a.classId)]);

export function oQuaHanCham(
  p: Principal, o: { branchId?: number | null; phamVi?: PhamViLichTest | null; classId?: number | null; khung?: Khung | null; tvv?: number | null }, today: string = demoToday(),
): { ids: number[]; khac: number[]; lop: number } {
  const coPhanCong = defaultWorkScope(p) === 'mine' && !laHeadHoacQt(p);
  const cuaToi = coPhanCong && (o.phamVi ?? macDinhTest(p, o.classId, today).phamVi) === 'cua-toi';
  const lopCuaToi = lopToiDay(p, today);
  /*
   * TD-CHAM (Turso, log 24 h: 121 lần · ~1,8 K dòng): chỉ nạp nợ điểm của lớp vòng lặp dưới còn giữ — lớp đang lọc / "Lớp tôi dạy" / lớp FT khi xem khung FT
   * (ô FT chỉ ở lớp FT — `khungDong`; khung "Lớp thường" còn MT0 của lớp FT nên không thu hẹp). Tập trả về không đổi: vòng lặp vẫn lọc như cũ.
   */
  let chiLop: number[] | undefined = o.classId ? [o.classId] : cuaToi ? [...lopCuaToi] : undefined;
  if (o.khung === 'ft') {
    const bl = bangLop();
    chiLop = (chiLop ?? [...bl.keys()]).filter((id) => cheDoCua(bl.get(id)?.ct) === 'ielts_band');
  }
  if (chiLop && !chiLop.length) return { ids: [], khac: [], lop: 0 };
  const r = overdueScoreBai(p, o.branchId ?? null, today, chiLop);
  /* OV-14b: khung đang xem (công tắc FT / Lớp thường) — cùng luật `khungDong` của các khối (MT0 thuộc Lớp thường); FT + thường = cả hai. */
  const khungLuot = new Map<number, Khung>();
  /* LOC-TVV: em của lượt — cùng câu đọc lượt với khung (không thêm câu khi không lọc TVV). */
  const emLuot = new Map<number, number>();
  const emTvv = o.tvv ? emCuaTvv(o.tvv) : null;
  if (o.khung || emTvv) {
    theoLoJson([...new Set(r.ids.map((id) => tachBaiId(id).attemptId))], (json) => {
      for (const a of db().prepare(`SELECT id, kind, class_id, student_id FROM assessment_attempts WHERE id IN (${DS_JSON})`).all(json) as any[]) {
        if (o.khung) khungLuot.set(a.id, khungDong({ mode: cheDoCua(programmeOfClass(a.class_id)?.code), kind: a.kind }));
        emLuot.set(a.id, a.student_id);
      }
    });
  }
  const ids: number[] = [], khac: number[] = [];
  const lop = new Set<number>();
  for (const id of r.ids) {
    const classId = r.lopCua.get(id)!;
    if ((o.classId && classId !== o.classId) || (cuaToi && !lopCuaToi.has(classId))) continue;
    if (o.khung && khungLuot.get(tachBaiId(id).attemptId) !== o.khung) continue;
    if (emTvv && !emTvv.has(emLuot.get(tachBaiId(id).attemptId)!)) continue;
    if (cuaToi && !r.chiTiet.get(id)?.nguoi.includes(p.userId)) { khac.push(id); continue; }
    ids.push(id);
    lop.add(classId);
  }
  return { ids, khac, lop: lop.size };
}
/**
 * Ô "Quá hạn chấm" của Lịch Test: số (`n`, `lop`, `khac`) và — khi bấm (`coDong`) — danh sách đúng các ô `oQuaHanCham` đếm (G-10), dòng như panel
 * chỉ số "Bài quá hạn". Đường riêng (không gộp vào `lichTest`): tập bài quá hạn đọc cả chi nhánh, không làm nặng trang Lịch Test chính (TD2-a / TD3-a).
 */
export function dsQuaHanCham(p: Principal, o: Parameters<typeof oQuaHanCham>[1], today: string = demoToday(), coDong = true) {
  const { ids, khac, lop } = oQuaHanCham(p, o, today);
  return { n: ids.length, lop, khac: khac.length, tieuDe: t('Quá hạn chấm'), ...(coDong ? { rows: rowsFor('bai', ids, 'bai-qua-han-nhap-diem', p, true) } : {}) };
}

// ---------------------------------------------------------------- Lịch Test

/**
 * N471 (chủ SP 25/12): mở Test đúng chỗ theo vai. Tài khoản chỉ có vai GV: GV Speaking (`laGvSpeaking`) → tuần này, mọi lớp được chấm;
 * chỉ dạy L R W → tuần trước, lớp mình dạy. Vai khác, tài khoản kiêm vai, GVCN không dạy môn, đường dẫn có `classId` → tuần này, phạm vi như trước.
 */
function macDinhTest(p: Principal, classId: number | null | undefined, today: string): { luiTuan: boolean; phamVi: PhamViLichTest } {
  const gv = !classId && p.roleKeys.every((k) => k === 'teacher');
  const gvS = gv && laGvSpeaking(p, today);
  const day = p.assignments.filter((a) => a.skill && activeAt(a, today)).map((a) => a.skill);
  return { luiTuan: gv && !gvS && day.length > 0 && !day.includes('speaking'), phamVi: gvS ? 'tat-ca' : 'cua-toi' };
}
/** Tuần mở ra khi đường dẫn không ghi tuần (một ngày trong tuần đó). */
export const ngayMoTest = (p: Principal, classId: number | null | undefined, today: string = demoToday()): string =>
  (macDinhTest(p, classId, today).luiTuan ? addDays(today, -7) : today);

/** 40a-1 (N475): vào bằng một lớp mà không ghi tuần → tuần cũ nhất còn ô của người xem ở lớp đó (không chấm môn nào ở lớp: mọi ô), không còn thì tuần này. */
export function tuanDenLop(p: Principal, classId: number, today: string = demoToday()): string {
  const nay = weekInfo(today).weekStart;
  if (!coTheXemLuotCham(p, { classId }) && !lopMt0ChoGvSpeaking(p, today).includes(classId)) return nay;
  const chamS = laGvSpeaking(p, today) && [...lopFtChoGvSpeaking(p, today), ...lopMt0ChoGvSpeaking(p, today)].includes(classId);
  const cham = !laHeadHoacQt(p) && defaultWorkScope(p) === 'mine' && (chamS || p.phanCongCu?.some((a) => a.classId === classId)
    || p.assignments.some((a) => a.classId === classId && a.skill && activeAt(a, today)));
  return noDiemKemTuan(p, today, [classId]).filter((c) => c.tuanThi && (!cham || c.userId === p.userId || (chamS && c.chamCheo)))
    .map((c) => c.tuanThi!.slice(0, 10)).sort()[0] ?? nay;
}
/** N475: lớp khác còn giữ bài chưa chấm của HV đang học ở `classId` (đã rời lớp đó) — chỉ lớp người xem mở được. Một câu. */
const lopCuCuaLop = (p: Principal, classId: number, today: string): number[] => (db().prepare(
  `SELECT DISTINCT a.class_id AS id FROM enrollments e
     JOIN assessment_attempts a ON a.student_id = e.student_id AND a.class_id != e.class_id AND a.status != 'cancelled' AND a.o_cho_tu <= ? AND ${LUOT_TINH_NO_SQL('a')}
     JOIN students s ON s.id = a.student_id AND ${LUOT_HIEN_TAI_SQL('a', 's')}
    WHERE e.class_id = ? AND e.status = 'active' AND NOT EXISTS (SELECT 1 FROM enrollments eb WHERE eb.student_id = a.student_id AND +eb.class_id = a.class_id AND eb.status = 'active')`,
).all(today, classId) as { id: number }[]).map((r) => r.id).filter((id) => coTheXemLuotCham(p, { classId: id }));

export type DongLichTest = {
  key: string; dotLabel: string; kyNang: string[]; kyNangLabel: string;
  soHv: number; conBai: number;
  /** Một trong: "Đã chấm xong" · "Chưa đến lịch" · "Còn n bài" · "Quá hạn · còn n bài" (`trangThaiChamLabel`). */
  trangThai: string;
  href: string;
};
/**
 * MỘT HÀNG LỚN của Lịch Test (PR-UX1 Q9): lớp FT một hàng (lưới tuần FT gồm mọi MT trong tuần); lớp thường một hàng
 * mỗi bài (`classId:kind`) vì lưới lớp thường là một bài. `dong` giữ các dòng kỹ năng như cũ.
 */
export type LopLichTest = {
  key: string; classId: number; classCode: string; mode: CheDo; branchName: string;
  /** MH2/MH4: mã chương trình lớp + bộ môn của lớp (FT: 4 kỹ năng đánh giá; FOU L R W S hiện L R G+V P; Pre FOU `tong_hop`). */
  chuongTrinh: string | null; boMon: string[];
  kind: string | null; dotLabel: string;
  /** UI-LICH-TUAN: số em làm bài trong tuần (lượt còn ngồi thi) + tách theo lượt (`MT3` · `MT2`…), lượt đông em trước. */
  soHv: number; luot: { dot: string; soHv: number; /** lượt của từng HV, đúng thứ tự lưới */ ids: number[] }[];
  /** Môn đánh giá có thi tuần này, thứ tự L · R · W · S. */
  kyNangTuan: string[];
  tong: number; daCham: number; conBai: number; conBaiCuaToi: number;
  /** OV-11e (TE-7): số ô của người xem (không tính S Mock chấm chéo — T18) — dải số của GV đếm theo phần mình. */
  tongCuaToi: number;
  /** OV-1b (3.5): người có phân công — CHỈ ô của chính họ quá hạn; Quản lý / Quản trị (không phân công) — mọi ô. */
  han: string | null; quaHan: boolean;
  /**
   * OV-1b (3.5) "Phần của bạn": tách ô của người xem với ô của GV khác (kỹ năng đánh giá L R W S, số bài còn, số ngày quá hạn của phần người khác).
   * `null` với người không có phân công (Quản lý, Quản trị) — họ thấy toàn bộ qua `nhan` như cũ.
   */
  phan: PhanCuaBan | null;
  nhan: { loai: LoaiNhanLop; chu: string };
  /** Tự mở khi vào trang (Q8): người có phân công — còn bài của mình; Quản lý — còn bài. */
  moSan: boolean;
  hrefDayDu: string;
  dong: DongLichTest[];
  /** PR-MT (YC-13.1, K4 §4e): số bài vắng tuần này đang chờ Quản lý duyệt dời (lần 2+) — dòng tím nhạt trong hàng lớp. */
  choDuyetDoi: number;
  /** GD-11a (⑦ A3): "Còn chờ: GV (môn)" — ô còn chờ theo người phụ trách (phân công đang hiệu lực; S Mock = "GV chấm chéo"); bỏ phần của người xem. */
  gvMon: Record<string, string[]>;
  /** PR-LT3: tuần thi của hàng — khối 2 có hàng của tuần trước và của tuần cũ có hạn riêng (lưới mở đúng tuần đó). */
  periodId: number; weekStart: string;
};
export type PhanCuaBan = {
  toi: { kyNang: string[]; con: number } | null;
  khac: { kyNang: string[]; con: number; quaHanNgay: number | null; chamCheo?: true } | null;
};
/**
 * Dải số (UI-LICH-TUAN): đã chấm x/y + còn phải chấm của tuần đang xem (khối 3) · quá hạn chấm (khối 1).
 * OV-11e (TE-7): người có phân công — mọi số là PHẦN CỦA NGƯỜI XEM; `khac` = bài GV khác còn (khối 2 + 3) / quá hạn (khối 1), ghi nhạt.
 */
export type TongQuanLich = { daCham: number; tong: number; conPhaiCham: number; no: { bai: number; lop: number }; khac: { con: number; no: number } };
export type LichTest = {
  scopeEmpty: boolean;
  tuan: { id: number; weekStart: string; weekEnd: string } | null;
  /** Tuần đang xem = tuần của hôm nay — chỉ khi đó có khối 2. */
  laTuanNay: boolean;
  phamVi: PhamViLichTest;
  /** Hai lựa chọn "Lớp tôi dạy / Tất cả" cho ra hai tập khác nhau → mới hiện nút (Q4). */
  coPhamViRong: boolean;
  coPhanCong: boolean;
  lopDangLoc: { id: number; code: string } | null;
  tongQuan: TongQuanLich;
  /** MH4, K4-05: cùng dải số tách theo khung (công tắc Fast Track · Lớp thường); cộng hai khung = `tongQuan`. */
  tongQuanKhung: Record<Khung, TongQuanLich>;
  /** KHỐI 1 "Test quá hạn chấm" — theo hôm nay, không theo tuần đang xem (tên trường giữ `no` — D8). */
  no: DongNo[];
  /** KHỐI 2 "Test chấm tuần này" — tuần trước + ô hạn riêng; `null` khi không xem tuần hiện tại. */
  chamTuanNay: LopLichTest[] | null;
  /** KHỐI 3 "Lịch Test" — tuần đang xem. */
  lop: LopLichTest[];
  /** PR-MT (K2-32): dòng nhắc MỜ cuối trang — MT lịch sử chưa nhập theo lớp. */
  nhacLichSu: NhacLichSu[];
  /** SV-S-EXPERT: lượt S Expert của tuần đang xem (`loai: 's-ex'`, khác S MT) — KHÔNG vào dải số / nợ / còn bài. */
  sEx: DongSEx[];
  /** LOC-TVV (chủ SP 28/11): TVV đang lọc (`dang`, null = mọi em) · `ds` ô chọn TVV (Head / Quản trị / CX); cả khối `null` = vai không có bộ lọc này. */
  tvv: { dang: number | null; ds: { id: number; ten: string }[] | null } | null;
  /** 39a-2: bài Chấm Test của người xem, cùng hàm và cùng số với Công việc. Không theo tuần đang xem, không theo bộ lọc TVV. */
  chamTest: DemChamTest;
  /** 40a-1: người xem có lớp ở khối Thiếu điểm (`lopXemThieuDiem`) — web chỉ gọi `/cham/thieu-diem` khi true. */
  coThieuDiem: boolean;
  /** 40a-1 (N475), chỉ khi có `den`: lớp khác còn giữ bài của HV đang học ở lớp đó — web mở sẵn hàng các lớp này khi tuần đang xem không có hàng lớp `den`. */
  lopCuCua: number[];
  /** N557: lớp liên tục có HV, chưa từng xếp Checkpoint nào; `xepDuoc` = người xem xếp được ở Kế hoạch Test. */
  chuaXepCp: { classId: number; code: string; xepDuoc: boolean }[];
};

type OiemLuu = {
  skill: string; band: number | null; raw_score: number | null;
  no_show_period_id: number | null; no_show_settled_at: string | null; no_show_late: number | null; no_show_cu?: number | null;
  /** Ô xong = có band (`O_FT_XONG_SQL` — cùng luật `skillCells`; LUAT-NX-MT: thiếu nhận xét chỉ nhắc, không làm ô chưa xong). */
  band_xong?: number;
};

/**
 * MỘT Ô NHẬP FT ĐÃ XONG CHƯA — có điểm, hoặc dấu "-" CÒN HIỆU LỰC ở chính tuần này. OV-1b: CÙNG MỘT HÀM với `skillCells`
 * (`dauTruCuaO`, nơi badge "n bài chờ chấm" và khối Nợ đọc) — hàng lớp và ô đếm không còn hai bản chép của một luật.
 */
function oFtXong(diem: OiemLuu[], nhap: string, v: { periodId: number; weekEnd: string | null; sitStatus: string; today: string }) {
  const row = diem.find((x) => x.skill === nhap);
  if (!row) return false;
  if (row.band !== null) return !!row.band_xong;   // `O_FT_XONG_SQL`: có band là xong (LUAT-NX-MT)
  if (row.raw_score !== null) return true;
  return dauTruCuaO({
    marked: !!row.no_show_period_id, hasScore: false, sameWeek: row.no_show_period_id === v.periodId, weekEnd: v.weekEnd, today: v.today,
    settled: !!row.no_show_settled_at, cu: !!row.no_show_cu, sitStatus: v.sitStatus,
  }).state !== 'none';
}

/** Ô nhập của một dòng lịch: Writing FT là hai ô W1, W2; còn lại một ô cùng tên môn. */
/* P8 (N13): task Writing em không học (`bo_task`) không phải bài chờ chấm. */
const oNhapCua = (r: { skill: string; programme_code: string | null; kind?: string; bo_task?: string | null }): string[] =>
  ((r.kind === 'mt0' || cheDoCua(r.programme_code) === 'ielts_band') && r.skill === 'writing' ? ['writing1', 'writing2'].filter((k) => k !== r.bo_task) : [r.skill]);

const THU_TU_MON =
  `CASE ask.skill WHEN 'listening' THEN 1 WHEN 'reading' THEN 2 WHEN 'writing' THEN 3 WHEN 'speaking' THEN 4 WHEN 'tong_hop' THEN 5 ELSE 6 END`;

/**
 * HÀNG LỚP CỦA MỘT TUẦN THI (PR-UX1; PR-LT3 tách ra để dựng cả khối 2 và khối 3) — mỗi lớp FT một hàng (lưới tuần FT gồm mọi MT
 * trong tuần), lớp thường một hàng mỗi bài. Mọi số tính TRONG BỘ NHỚ từ một câu SQL + một câu điểm gom lô — không hỏi theo từng lớp.
 *
 * Lọc theo TUẦN CỦA CHÍNH MÔN (`attempt_skills.planned_period_id`), không theo tuần của cả đợt: đợt tách tuần thì lọc
 * theo tuần của đợt làm biến mất đúng những bài đang phải chấm trong tuần đang xem — cùng lý do đã ghi ở
 * `classScoreSheet`. Lớp thường ghi "-" thì môn dời hẳn sang tuần sau nên tự rời tuần cũ.
 *
 * Chỉ tính lượt còn ngồi thi (`scheduled`/`sat`) — cả vào số em lẫn số bài. Một ô còn phải chấm = chưa có điểm và
 * chưa báo "-" ở CHÍNH tuần này (ô "-" tính là đã xử lý). Writing của FT có hai ô (W1, W2): xong khi cả hai có band.
 */
function hangLopTuan(
  p: Principal,
  ctx: {
    cs: { sql: string; params: unknown[] }; branchId?: number | null; today: string; coPhanCong: boolean;
    lopCuaToi: ReadonlySet<number>; giuLop: (classId: number) => boolean;
    /** TD-CHAM: đúng tập lớp `giuLop` giữ (null = mọi lớp trong phạm vi) — lọc ngay trong câu, không nạp lớp ngoài "Lớp tôi dạy" / lớp đang lọc. */
    chiLop: ReadonlySet<number> | null;
    /** LOC-TVV: chỉ em của TVV này — lọc trong câu. */
    tvv?: number | null;
  },
  tuan: { id: number; week_start: string; week_end: string },
  /** Khối 2 hạn riêng: chỉ các ô `${attemptId}:${ô nhập}` này. */
  loc?: ReadonlySet<string>,
): LopLichTest[] {
  const { cs, branchId, today, coPhanCong, lopCuaToi, giuLop, chiLop, tvv } = ctx;
  const conn = db();
  const periodId = tuan.id;
  /* Tuần đang xem còn ở phía trước thì chưa ai nợ bài nào. */
  const chuaToiHan = String(tuan.week_start) > weekInfo(today).weekStart;
  const params: unknown[] = [...cs.params, periodId];
  /* PR-MT (M3, K4-01): MT lịch sử không vào tổng / còn bài / quá hạn / tự mở / dải số — nhắc riêng một dòng mờ (`mtLichSuChuaNhap`). */
  let where = `${cs.sql} AND a.status != 'cancelled' AND ${LUOT_TINH_NO_SQL('a')} AND ask.required = 1 AND ask.planned_period_id = ?`;
  if (branchId) { where += ' AND c.branch_id = ?'; params.push(branchId); }
  if (chiLop) { where += ` AND a.class_id IN (${DS_JSON})`; params.push(JSON.stringify([...chiLop])); }
  if (tvv) { where += ' AND s.consultant_user_id = ?'; params.push(tvv); }
  const rows = conn
    .prepare(
      `SELECT a.id, a.kind, ${LUOT_LOP_SQL('a')} AS attempt_no, a.class_id, a.student_id, a.deadline_override AS han_dot,
              c.code AS class_code, b.name AS branch_name, c.programme_code,
              ask.skill, ask.sit_status, ask.deadline_override AS han_mon, ask.bo_task, s.full_name AS hv_ten, s.archived_at AS hv_archived, ${QUAY_LAI_SQL('s.id')} AS hv_quay_lai
         FROM assessment_attempts a
         JOIN attempt_skills ask ON ask.attempt_id = a.id
         JOIN students s ON s.id = a.student_id AND ${LUOT_HIEN_TAI_SQL('a', 's')}   -- PR-S6F-a Q2 + lỗi chủ SP 28/10: cùng tập khối Nợ / badge
         JOIN classes c ON c.id = a.class_id
         JOIN branches b ON b.id = c.branch_id
        WHERE ${where}
        ORDER BY c.code, CASE WHEN a.kind = 'checkpoint' AND a.attempt_no > ${SO_BAI_GOC} THEN 'g' ELSE a.kind END DESC, ${LUOT_LOP_SQL('a')}, ${THU_TU_MON}`,
    )
    .all(...params)
    /* `loc` (khối 2 hạn riêng): chỉ các ô (lượt, kỹ năng đánh giá) được đưa vào — lọc ngay sau câu SQL, mọi đếm phía dưới đi theo. */
    .filter((r: any) => !loc || oNhapCua(r).some((k) => loc.has(`${r.id}:${k}`))) as any[];

  /* Điểm + dấu "-" của mọi lượt trong tuần: MỘT câu gom lô (thay các câu con lồng theo từng dòng). */
  const diemCua = new Map<number, OiemLuu[]>();
  theoLoJson([...new Set(rows.map((r) => r.id as number))], (json) => {
    for (const x of conn.prepare(
      `SELECT sc.attempt_id, sc.skill, sc.band, sc.raw_score, sc.no_show_period_id, sc.no_show_settled_at, sc.no_show_late, sc.no_show_cu,
              CASE WHEN ${O_FT_XONG_SQL('sc', 'a')} THEN 1 ELSE 0 END AS band_xong
         FROM assessment_scores sc JOIN assessment_attempts a ON a.id = sc.attempt_id WHERE sc.attempt_id IN (${DS_JSON})`,
    ).all(json) as any[]) {
      (diemCua.get(x.attempt_id) ?? diemCua.set(x.attempt_id, []).get(x.attempt_id)!).push(x);
    }
  });

  const modes = allProgrammes();
  /* Môn NHẬP của tôi ở lớp này — hỏi một lần mỗi lớp + môn (W1, W2 của FT phân công riêng). */
  const cuaToiNho = new Map<string, boolean>();
  const monCuaToi = (classId: number, monNhap: string) => {
    const k = `${classId}:${monNhap}`;
    if (!cuaToiNho.has(k)) cuaToiNho.set(k, mySkills(p, classId, [monNhap]).length > 0);
    return cuaToiNho.get(k)!;
  };
  type DongTam = Omit<DongLichTest, 'trangThai'> & { quaHan: boolean };
  type LopTam = Omit<LopLichTest, 'dong' | 'nhan' | 'moSan' | 'daCham' | 'dotLabel' | 'kyNangTuan' | 'han' | 'choDuyetDoi' | 'periodId' | 'weekStart' | 'phan' | 'tongCuaToi' | 'soHv' | 'luot' | 'gvMon'> & {
    dong: Map<string, DongTam>; _dot: string[]; _hv: Set<number>; _luot: Map<string, Set<number>>; _luotAid: Map<string, Map<number, string>>; _kn: Set<string>; _hanNo: string | null; _conKhongCheo: number;
    /* OV-1b: phần của người xem / của GV khác. */
    _toiKn: Set<string>; _toiQuaHan: boolean; _quaHanMoi: boolean; _khacKn: Set<string>; _khacCon: number; _khacTre: number | null; _tongToi: number;
    /** GD-11a: ô còn chờ chưa phải của người xem (ô nhập, kèm loại bài để biết S chấm chéo). */
    _conKhac: { kn: string; kind: string }[];
  };
  const byLop = new Map<string, LopTam>();
  /* PR-MT: bài vắng tuần này có đề nghị dời chờ Quản lý — MỘT lần tra sổ đề nghị cho cả trang (không hỏi từng dòng). */
  const deNghi = pendingMovesFor([...new Set(rows.map((r) => r.id as number))]);
  const choDuyetCua = new Map<number, number>();
  for (const r of rows) {
    if (r.sit_status === 'absent' && giuLop(r.class_id) && deNghi.get(`${r.id}:${r.skill}`)?.from_period_id === periodId) {
      choDuyetCua.set(r.class_id, (choDuyetCua.get(r.class_id) ?? 0) + 1);
    }
  }
  for (const r of rows) {
    /* Chỉ đếm lượt còn ngồi thi (chưa vắng, chưa huỷ phần thi): em vắng không làm dòng thành "Đã chấm xong". */
    if (r.sit_status !== 'scheduled' && r.sit_status !== 'sat') continue;
    /* Lưu trữ (chủ SP 26/11): em Lưu trữ không còn ô nào là việc; ô thi trước tuần quay lại học không mở lại (cùng `scoreDebt.ts`). */
    if (!oConNoKhiDung(r.hv_archived, String(tuan.week_start), r.hv_quay_lai)) continue;
    if (!giuLop(r.class_id)) continue;
    /* PR-MT0 (mockup ⑤): MT0 ở lớp thường = một hàng riêng `{lớp}:mt0`, lưới band, tên môn IELTS, mở Nhập điểm `kind=mt0`. */
    const mt0 = r.kind === 'mt0';
    const mode: CheDo = mt0 ? 'ielts_band' : cheDoCua(r.programme_code);
    const bai = khoaBai(r.kind, r.attempt_no);   // OV-6b2: mỗi Checkpoint một hàng (`checkpoint:2`)
    const khoa = mt0 || mode === 'ratio' ? `${r.class_id}:${bai}` : String(r.class_id);
    let lop = byLop.get(khoa);
    if (!lop) {
      lop = {
        key: khoa, classId: r.class_id, classCode: r.class_code, branchName: r.branch_name, mode,
        chuongTrinh: mt0 ? null : r.programme_code ?? null,
        boMon: mt0 ? [...ASSESSED_SKILLS] : [...boMonLich(r.programme_code, modes.get(r.programme_code)?.skills)],
        kind: mt0 || mode === 'ratio' ? bai : null,
        tong: 0, conBai: 0, conBaiCuaToi: 0, quaHan: false,
        hrefDayDu: mt0 ? lichTestHref(r.class_id, periodId)
          : mode === 'ratio'
          ? `/nhap-diem/${r.class_id}?kind=${encodeURIComponent(bai)}`
          : lichTestHref(r.class_id, periodId),
        dong: new Map(), _dot: [], _hv: new Set(), _luot: new Map(), _luotAid: new Map(), _kn: new Set(), _hanNo: null, _conKhongCheo: 0,
        _toiKn: new Set(), _toiQuaHan: false, _quaHanMoi: false, _khacKn: new Set(), _khacCon: 0, _khacTre: null, _tongToi: 0, _conKhac: [],
      };
      byLop.set(khoa, lop);
    }
    /* P13: bộ môn theo dòng lịch của lượt — lượt đã ghi môn gộp cũ thêm L+S / R+W vào hàng lớp. */
    if (mode === 'ratio' && !mt0 && !lop.boMon.includes(r.skill)) lop.boMon.push(r.skill);
    const dot = tenBaiLop(r.class_id, r.kind, r.attempt_no) ?? dotLabelOf(r.kind, r.attempt_no ?? null);
    if (!lop._dot.includes(dot)) lop._dot.push(dot);
    lop._hv.add(r.student_id);
    (lop._luot.get(dot) ?? lop._luot.set(dot, new Set()).get(dot)!).add(r.student_id);
    (lop._luotAid.get(dot) ?? lop._luotAid.set(dot, new Map()).get(dot)!).set(r.id, r.hv_ten);   /* link "MT3" ở hàng lớp mở phiếu HV đầu, "n/N" sang HV kế */
    lop._kn.add(r.skill);
    const key = `${r.kind}:${r.attempt_no ?? 0}:${r.skill}`;
    let d = lop.dong.get(key);
    if (!d) {
      const qs = new URLSearchParams();
      if (!laMtFt(r)) qs.set('kind', bai);
      /* Lớp FT mở lưới đúng tuần đang xem. Lớp thường kèm `kn` = môn của dòng: con trỏ đặt sẵn vào ô trống đầu tiên
         của môn đó. */
      if (mode === 'ielts_band') qs.set('periodId', String(periodId));
      else qs.set('kn', r.skill);
      const q = qs.toString();
      d = {
        key, dotLabel: dot, kyNang: [r.skill],
        kyNangLabel: tenMonNgan(mt0 ? null : r.programme_code, r.skill), soHv: 0, conBai: 0, quaHan: false,
        href: `/nhap-diem/${r.class_id}${q ? `?${q}` : ''}`,
      };
      lop.dong.set(key, d);
    }
    /*
     * MỘT BÀI = MỘT Ô NHẬP (rà #92): Writing FT là HAI bài W1, W2 — cùng cách đếm với khối Nợ (`pendingDetail`) và badge
     * "n bài chờ chấm" (`pendingSkillsOf`), nên hàng lớp + Nợ cộng lại đúng bằng badge (G-10). `soHv` vẫn đếm theo em.
     * Mỗi ô xong khi có điểm hoặc đã báo "-" ở chính tuần này.
     */
    const diem = diemCua.get(r.id) ?? [];
    const cacO = oNhapCua(r).filter((k) => !loc || loc.has(`${r.id}:${k}`))
      .map((nhap) => ({
        nhap,
        xong: mode === 'ielts_band'
          ? oFtXong(diem, nhap, { periodId, weekEnd: tuan.week_end, sitStatus: r.sit_status, today })
          : diem.some((x) => x.skill === nhap && (x.band !== null || x.raw_score !== null || x.no_show_period_id === periodId)),
      }));
    const con = cacO.filter((o) => !o.xong);
    /* T18: Speaking Mock không là "bài của tôi" của ai (không "Chờ bạn chấm", không tự mở vì nó). */
    /* N71 · Q2: bài tuần này đã thi là việc của người được phân công lúc thi (`oCuaToi`). */
    const cuaToi = (nhap: string) => !laChamCheo(r.kind, nhap) && oCuaToi(p, r.class_id, nhap, String(tuan.week_start), today, monCuaToi(r.class_id, nhap));
    /* OV-11e (CA3-12): ô NHẬP (W1 / W2 tách người) — gộp lại "W" khi cả hai cùng một phía (`gopW`). */
    for (const o of cacO) if (cuaToi(o.nhap)) { lop._toiKn.add(o.nhap); lop._tongToi += 1; }
    d.soHv += 1;
    lop.tong += cacO.length;
    if (con.length) {
      d.conBai += con.length;
      lop.conBai += con.length;
      const toi = con.filter((o) => cuaToi(o.nhap)).length;
      lop.conBaiCuaToi += toi;
      lop._conKhongCheo += con.filter((o) => !laChamCheo(r.kind, o.nhap)).length;
      /* Hạn theo đúng thứ tự của `viewSkill`: hạn riêng của môn → hạn riêng của đợt → hạn mặc định theo tuần môn. */
      const han = r.han_mon ?? r.han_dot ?? skillScoreDeadline(mode === 'ratio' ? 'ratio' : 'band', tuan.week_start, mt0, finalLenFt(r, tuan.week_start));
      if (!lop._hanNo || han < lop._hanNo) lop._hanNo = han;
      const tre = !chuaToiHan && quaHanNhapDiem(han, tuan.week_start, today);   // PR-UXF-a Q10
      if (tre) { d.quaHan = true; lop._quaHanMoi = true; }
      if (tre && toi) lop._toiQuaHan = true;
      if (con.length > toi) {
        for (const o of con) if (!cuaToi(o.nhap)) { lop._khacKn.add(o.nhap); lop._conKhac.push({ kn: o.nhap, kind: r.kind }); }
        lop._khacCon += con.length - toi;
        if (tre) lop._khacTre = Math.max(lop._khacTre ?? 0, Math.round((Date.parse(today.slice(0, 10)) - Date.parse(han.slice(0, 10))) / 86_400_000));
      }
    }
  }

  /* GD-11a: người phụ trách ô còn chờ — phân công đang hiệu lực (nhớ theo lớp trong request: khối Quá hạn thường đã nạp cùng lớp). CHỈ hàng không có
     `phan` (Quản lý / Quản trị — cột "Còn chờ"); GV không có cột này → 0 câu thêm. Đo: QL +2 câu, ~+20 dòng mỗi lần mở. */
  const xemCaLop = (classId: number) => !coPhanCong || can(p, PERMISSIONS.PLAN_WEEK, { classId });
  const lopCon = [...new Set([...byLop.values()].filter((l) => l._conKhac.length && xemCaLop(l.classId)).map((l) => l.classId))];
  const giu = lopCon.length ? nguoiGiuO(lopCon, demoToday()) : null;   // N71 · Q2: người lúc thi (tuần đang xem)
  /* XEP-CHAM-TEST (thay PR-UXF-a U1): lớp thường có bài lên đầu → mã lớp số nhỏ trước (`xepLopCham`, không theo chữ). */
  return [...byLop.values()].sort(xepLopCham).map(({
    dong, _dot, _hv, _luot, _luotAid, _kn, _hanNo, _conKhongCheo, _toiKn, _toiQuaHan, _quaHanMoi, _khacKn, _khacCon, _khacTre, _tongToi, _conKhac, ...l
  }) => {
    /* OV-1b (3.5): nhãn "Quá hạn" của hàng = ô CỦA NGƯỜI XEM quá hạn (GV); Quản lý / Quản trị (xếp lịch được lớp) — mọi ô, như cũ. */
    const phanRieng = coPhanCong && !can(p, PERMISSIONS.PLAN_WEEK, { classId: l.classId });
    return {
      ...l,
      quaHan: phanRieng ? _toiQuaHan : _quaHanMoi,
      tongCuaToi: _tongToi,
      phan: phanRieng ? {
        toi: _toiKn.size ? { kyNang: gopW(_toiKn), con: l.conBaiCuaToi } : null,
        /* K5-11 (T18): còn lại chỉ S Mock chấm chéo chưa ai nhập + người xem là GV Speaking lớp → chữ "GV chấm chéo", không "Chờ GV khác". */
        khac: _khacCon ? {
          kyNang: gopW(_khacKn), con: _khacCon, quaHanNgay: _khacTre,
          ...(_conKhac.every((o) => laChamCheo(o.kind, o.kn)) && monCuaToi(l.classId, 'speaking') ? { chamCheo: true } : {}),
        } : null,
      } : null,
      dotLabel: _dot.join(', '),
      soHv: _hv.size,
      /* UI-LICH-TUAN: "MT3 20 · MT2 1" — số em theo lượt của TỪNG em (không giả định cả lớp cùng MT), lượt đông em trước. */
      luot: [..._luot].map(([dot, hv]) => ({ dot, soHv: hv.size, ids: [..._luotAid.get(dot)!].sort((a, b) => (a[1] < b[1] ? -1 : a[1] > b[1] ? 1 : a[0] - b[0])).map(([id]) => id) })).sort((a, b) => b.soHv - a.soHv),
      kyNangTuan: [...new Set([..._kn].map((k) => assessedSkillOf(k)))].sort(theoThuTu),
      daCham: l.tong - l.conBai,
      han: _hanNo ?? skillScoreDeadline(l.mode === 'ratio' ? 'ratio' : 'band', tuan.week_start, l.kind === 'mt0', finalLenFt({ kind: l.kind, class_id: l.classId }, tuan.week_start)),
      /* Chỉ còn ô Speaking Mock (không của ai) → "Chờ chấm" cả với người dạy lớp (T18). */
      nhan: nhanLopLichTest({ conBai: l.conBai, conBaiCuaToi: l.conBaiCuaToi, chuaToiHan, coDayLop: lopCuaToi.has(l.classId) && _conKhongCheo > 0 }),
      /* Tuần chưa tới thì chưa có gì để chấm — không tự mở. */
      moSan: !chuaToiHan && lopTuMo({ conBai: l.conBai, conBaiCuaToi: l.conBaiCuaToi, coPhanCong }),
      choDuyetDoi: l.mode === 'ielts_band' ? choDuyetCua.get(l.classId) ?? 0 : 0,
      gvMon: phanRieng ? {} : gomGvMon(_conKhac.map((o) => ({ kn: o.kn, ten: laChamCheo(o.kind, o.kn) ? CHAM_CHEO : giu?.(l.classId, o.kn, String(tuan.week_start))?.ten ?? 'chưa phân công' }))),
      periodId, weekStart: String(tuan.week_start),
      dong: [...dong.values()].map(({ quaHan, ...d }) => ({
        ...d,
        trangThai: trangThaiChamLabel({ conBai: d.conBai, tong: d.soHv, quaHan, chuaToiHan }),
      })),
    };
  });
}

/** PR-MT0: khung của một hàng Lịch Test — MT0 chấm band nhưng ở lớp thường, nên thuộc khung "Lớp thường". */
const khungDong = (x: { mode: CheDo; kind: string | null }): Khung => (x.kind === 'mt0' ? 'thuong' : khungCua(x.mode));
/** XEP-CHAM-TEST (chủ SP 16/11): thứ tự lớp chấm Test chung (`soSanhLopCham`) — lớp thường (`khungDong`) còn bài lên đầu, rồi mã lớp số nhỏ trước. */
type HangCham = { classCode: string; mode: CheDo; kind: string | null; conBai?: number };
const lopChamCua = (x: HangCham) => ({ code: x.classCode, thuong: khungDong(x) === 'thuong', coBai: (x.conBai ?? 1) > 0 });
function xepLopCham(a: HangCham, b: HangCham): number { return soSanhLopCham(lopChamCua(a), lopChamCua(b)); }

/**
 * "TUẦN NÀY CÓ NHỮNG LƯỢT TEST NÀO, CÒN PHẢI CHẤM GÌ" — MỘT lời gọi đủ cho màn Lịch Test (PR-UX1, PR-LT3 T15–T17). Ba khối, một bài
 * đúng một khối (khi xem tuần hiện tại):
 *   khối 1 `no`           Test quá hạn chấm — `noQuaHan`, theo hôm nay (lùi / tiến tuần không đổi)
 *   khối 2 `chamTuanNay`  Test chấm tuần này — hàng lớp tuần trước + hàng của ô hạn riêng tuần cũ; chỉ khi xem tuần hiện tại
 *   khối 3 `lop`          Lịch Test — hàng lớp tuần đang xem
 * Lớp thường, FT, MT0 cùng luật (chia khối đọc cờ `overdue` của chính ô).
 */
export function lichTest(
  p: Principal, periodId: number, branchId?: number | null, today: string = demoToday(),
  o: { phamVi?: PhamViLichTest | null; classId?: number | null; tvv?: number | null;
    /** 40a-1: vào bằng một lớp — trang vẫn đủ lớp (khác `classId` = lọc còn một lớp), web mở sẵn lớp đó. */ den?: number | null } = {},
): LichTest {
  /* PR-HSM: GV Speaking thấy thêm lớp FT cùng chi nhánh ở "Tất cả" (chấm S chéo) — chỉ màn này, không mở rộng phạm vi chung. */
  const scope = scopeLichTest(p, today);   // VAI-0 (N77): BPXL thấy lịch mọi chi nhánh
  const coPhanCong = defaultWorkScope(p) === 'mine' && !laHeadHoacQt(p);
  /* Không có phân công thì "Lớp tôi dạy" là tập rỗng — luôn xem Tất cả. */
  const denNgoai = !!o.den && !lopToiDay(p, today).has(o.den);   // lớp trên đường dẫn phải có trong trang
  const phamVi: PhamViLichTest = coPhanCong && !denNgoai ? o.phamVi ?? macDinhTest(p, o.classId, today).phamVi : 'tat-ca';
  const khong: TongQuanLich = { daCham: 0, tong: 0, conPhaiCham: 0, no: { bai: 0, lop: 0 }, khac: { con: 0, no: 0 } };
  const rong: LichTest = {
    scopeEmpty: scope.none, tuan: null, laTuanNay: false, phamVi, coPhamViRong: false, coPhanCong, lopDangLoc: null,
    tongQuan: khong, tongQuanKhung: { ft: khong, thuong: khong }, no: [], chamTuanNay: null, lop: [], nhacLichSu: [], sEx: [], tvv: null, chamTest: { tong: 0, theoLop: [], chung: { bai: 0, lop: 0 } }, coThieuDiem: false, lopCuCua: [], chuaXepCp: [],
  };
  if (scope.none) return rong;
  const conn = db();
  const t = tuanTheoId([periodId]).get(periodId);   // TOC-DO-2511: tuần nhớ theo tiến trình
  const tuan = t ? { id: periodId, week_start: t.week_start, week_end: t.week_end } : null;
  if (!tuan) return rong;
  const tuanNay = weekInfo(today).weekStart;
  const laTuanNay = String(tuan.week_start) === tuanNay;

  const lopCuaToi = lopToiDay(p, today);
  const coPhamViRong = coPhanCong && (scope.all || scope.branchIds.length > 0 || scope.classIds.some((id) => !lopCuaToi.has(id)));
  /* Chip "Đang lọc: lớp …" chỉ nói tên lớp NGƯỜI XEM ĐƯỢC THẤY — lớp ngoài phạm vi thì null, không lộ mã lớp. */
  const lopDangLoc = o.classId && (can(p, PERMISSIONS.ATTEMPT_VIEW, { classId: o.classId }) || lopFtChoGvSpeaking(p, today).includes(o.classId) || lopMt0ChoGvSpeaking(p, today).includes(o.classId))
    ? (conn.prepare('SELECT id, code FROM classes WHERE id = ?').get(o.classId) as any) ?? null
    : null;
  const giuLop = (classId: number) =>
    (phamVi !== 'cua-toi' || lopCuaToi.has(classId)) && (!o.classId || classId === o.classId);
  /* LOP-THUONG-QUYEN (chủ SP 08/11): GV Speaking thấy thêm lượt MT0 của lớp thường cùng chi nhánh (chấm S chéo) — chỉ `mt0`, không Progress / Final. */
  const lopMt0 = scope.all ? [] : lopMt0ChoGvSpeaking(p, today).filter((id) => !scope.classIds.includes(id));
  const cs0 = classScopeSql(scope);
  const cs = lopMt0.length
    ? { sql: `(${cs0.sql} OR (c.id IN (${lopMt0.map(() => '?').join(',')}) AND a.kind = 'mt0'))`, params: [...cs0.params, ...lopMt0] } : cs0;
  /* Khối 1 (và ô hạn riêng của khối 2): cùng bộ lọc lớp với danh sách (phạm vi + lớp đang lọc) — đúng tập `giuLop` giữ. */
  const lopNo: Set<number> | null = phamVi === 'cua-toi'
    ? new Set([...lopCuaToi].filter((id) => !o.classId || id === o.classId))
    : o.classId ? new Set([o.classId]) : null;
  const tvv = o.tvv ?? null;
  const emTvv = tvv ? emCuaTvv(tvv) : null;
  const ctx = { cs, branchId, today, coPhanCong, lopCuaToi, giuLop, chiLop: lopNo, tvv };

  const tuanCua = (sql: string, v: unknown) => conn.prepare(`SELECT id, week_start, week_end FROM report_periods WHERE ${sql}`).get(v) as any;
  const tinhLop = motLanTinh(() => hangLopTuan(p, ctx, tuan)), giuCham = (id: number) => !o.classId || id === o.classId;
  const lopChung = new Set([...lopChamChung(p, today)].filter(giuCham));
  const locNo = { branchId, classIds: lopNo, lopCuaToi, coPhanCong, chiEm: emTvv, lopCham: new Set([...lopNhapDiemDuoc(p).filter(giuCham), ...lopChung]) };
  let noDaTinh: ReturnType<typeof noQuaHan> | undefined;   // `tinhRieng` dùng lại, không tính nợ hai lần
  const tinhPhaiThi = motLanTinh(() => demPhaiThi(p, locNo, today));
  const tinhNo = () => noDaTinh ??= noQuaHan(p, locNo, today, tinhPhaiThi);
  const tinhTruoc = motLanTinh(() => { const truoc = tuanCua('week_start = ?', addDays(tuanNay, -7)); return truoc ? hangLopTuan(p, ctx, truoc) : []; });
  /* ponytail: mỗi tuần có ô hạn riêng thêm ~3 câu SQL — hiếm (chỉ khi Quản lý dời hạn); gộp `IN` nếu đo thấy nhiều. */
  const tinhRieng = motLanTinh(() => {
    const theoTuan = new Map<number, Set<string>>();
    for (const h of tinhNo().hanRieng) (theoTuan.get(h.periodId) ?? theoTuan.set(h.periodId, new Set()).get(h.periodId)!).add(`${h.attemptId}:${h.oNhap}`);
    return [...theoTuan].flatMap(([id, cacO]) => { const t = tuanCua('id = ?', id); return t ? hangLopTuan(p, ctx, t, cacO) : []; });
  });
  const tinhNhac = motLanTinh(() => mtLichSuChuaNhap(p, { classIds: lopNo ? [...lopNo] : null, branchId, chiEm: emTvv }));
  const tinhSEx = motLanTinh(() => sExTuan(p, String(tuan.week_start), { branchId, giuLop }, today));
  const tinhLopCu = motLanTinh(() => (o.den ? lopCuCuaLop(p, o.den, today) : []));
  const lopCp = [...lopDayDu().values()].filter((c) => c.moc_lap > 0 && c.status === 'active' && (!branchId || c.branch_id === branchId) && giuLop(c.id) && (lopCuaToi.has(c.id) || can(p, PERMISSIONS.ATTEMPT_VIEW, { classId: c.id })));
  const tinhChuaXepCp = motLanTinh(() => (lopCp.length ? (conn.prepare(
    `SELECT value AS id FROM json_each(?1) WHERE EXISTS (SELECT 1 FROM enrollments e JOIN students s ON s.id = e.student_id AND ${HV_DANG_HOC_SQL('s')}
        WHERE e.class_id = value AND e.status = 'active' AND (?2 IS NULL OR s.id IN (SELECT value FROM json_each(?2))))
      AND NOT EXISTS (SELECT 1 FROM assessment_attempts a WHERE a.class_id = value AND a.kind = 'checkpoint' AND a.attempt_no <= ${SO_TEST_GOC} AND a.status != 'cancelled')`,
  ).all(JSON.stringify(lopCp.map((c) => c.id)), emTvv ? JSON.stringify([...emTvv]) : null) as any[]).map((r) => r.id as number) : []));
  const tinhTvv = motLanTinh(() => (chonTvvKhac(p) ? dsTvvTrongPhamVi(p, { branchId }) : null));
  /* Đợt 28b (N437): các khối không chờ nhau — đi chung lượt mạng. */
  docTruoc([tinhLop, tinhPhaiThi, tinhNo, ...(laTuanNay ? [tinhTruoc, tinhRieng] : []), tinhNhac, tinhSEx, tinhTvv, tinhLopCu, tinhChuaXepCp, () => pendingMovesFor([]),
    ...(lopDoc(locNo)?.size === 0 ? [] : [() => giaoCham(), ...docListAttempts(p, locNoQuaHan(locNo, addDays(tuanNay, -7))).slice(0, -1)])]);   // bỏ câu phân công: `tinhLop` / `tinhNo` tự đọc đúng lớp thiếu

  const lop = tinhLop();
  const no = tinhNo();

  let chamTuanNay: LopLichTest[] | null = null;
  if (laTuanNay) {
    chamTuanNay = [...tinhTruoc(), ...tinhRieng()];
    /* Q4 (chủ sản phẩm 06/10): lớp còn bài trước (theo lớp, tuần mới trước); lớp đã chấm xong xếp cuối — web luôn thu gọn. */
    chamTuanNay.sort((x, y) => Number(x.conBai === 0) - Number(y.conBai === 0) || xepLopCham(x, y) || y.weekStart.localeCompare(x.weekStart));
  }

  /* UI-LICH-TUAN (C13, dieu-chinh-cuoi khu a): Lịch tuần một tuần — dải số chỉ cộng hàng của TUẦN ĐANG XEM (khối 3) + quá hạn (khối 1),
     cùng tập với danh sách trên màn.
     shortcut: `chamTuanNay` (tuần trước) vẫn tính (~3–6 câu SQL mỗi lần) dù web không vẽ — phép kiểm badge = trang (OV11e, LT3) đọc nó; gỡ khi chủ SP chốt badge HV & Lớp theo tuần. */
  /* OV-11e (TE-7): hàng / dòng có `phan` (người có phân công) cộng PHẦN CỦA NGƯỜI XEM; phần GV khác cộng riêng (`khac`, ghi nhạt). */
  const tq = (ds: LopLichTest[], n: DongNo[]): TongQuanLich => {
    let tong = 0, con = 0, khacCon = 0, bai = 0, khacNo = 0;
    for (const x of ds) {
      tong += x.phan ? x.tongCuaToi : x.tong;
      con += x.phan ? x.conBaiCuaToi : x.conBai;
      khacCon += x.phan?.khac?.con ?? 0;
    }
    const lopNo = new Set<number>();
    for (const x of n) {
      const toi = x.phan ? x.phan.toi?.con ?? 0 : x.conBai;
      bai += toi;
      if (toi) lopNo.add(x.classId);
      khacNo += x.phan?.khac?.con ?? 0;
    }
    return { tong, conPhaiCham: con, daCham: tong - con, no: { bai, lop: lopNo.size }, khac: { con: khacCon, no: khacNo } };
  };
  return {
    scopeEmpty: false,
    tuan: { id: tuan.id, weekStart: tuan.week_start, weekEnd: tuan.week_end },
    laTuanNay, phamVi, coPhamViRong, coPhanCong,
    lopDangLoc: lopDangLoc ? { id: lopDangLoc.id as number, code: lopDangLoc.code as string } : null,
    tongQuan: tq(lop, no.dong),
    tongQuanKhung: Object.fromEntries((['ft', 'thuong'] as const).map((k) => [k,
      tq(lop.filter((x) => khungDong(x) === k), no.dong.filter((x) => khungDong(x) === k))])) as Record<Khung, TongQuanLich>,
    no: no.dong,
    chamTuanNay,
    lop,
    nhacLichSu: tinhNhac(),
    sEx: tinhSEx().filter((d) => !emTvv || emTvv.has(d.studentId)),
    /* LOC-TVV: ô chọn TVV chỉ cho Head / Quản trị / CX (một câu `dsTvvTrongPhamVi` — LOC-TVV-P2: chỉ TVV trong phạm vi); vai TVV: web dựng ô chọn "TVV" chính mình · Tất cả HV (không cần danh sách). */
    tvv: chonTvvKhac(p) ? { dang: tvv, ds: tinhTvv() }
      : laVaiTvv(p) ? { dang: tvv, ds: null } : null,
    chamTest: demChamTest(no.luot, { homNay: today, laChung: laChungCua(lopChung, today) }),
    coThieuDiem: ((l) => l.ql.length + l.chuNhiem.length > 0)(lopXemThieuDiem(p)),
    lopCuCua: tinhLopCu(),
    chuaXepCp: tinhChuaXepCp().map((id) => ({ classId: id, code: lopDayDu().get(id)!.code as string, xepDuoc: choSuaLichTest(p, { classId: id }) })).sort((a, b) => soSanhLop({ code: a.code }, { code: b.code })),
  };
}

/** 40a-1 (N478 câu 4): `/cham/lich-test` lúc mở trang, đường dẫn không ghi tuần. Mở lùi (chỉ dạy L R W) mà tuần trước không còn bài của người xem → tuần này. */
export function lichTestMoSan(p: Principal, branchId: number | null | undefined, today: string, o: Parameters<typeof lichTest>[4] = {}): LichTest {
  const mo = (ngay: string) => lichTest(p, ensurePeriod(ngay).id, branchId, today, o);
  if (o.den) return mo(tuanDenLop(p, o.den, today));
  const ngay = ngayMoTest(p, o.classId, today), kq = mo(ngay);
  return ngay !== today && kq.tuan && kq.tongQuan.conPhaiCham === 0 ? mo(today) : kq;
}
