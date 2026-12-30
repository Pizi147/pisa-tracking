import { db } from '../db.ts';
import { nho } from '../platform/nguCanhRequest.ts';
import { PERMISSIONS, addDaysIso } from '../../../shared/domain/index.ts';
import { nguoiGiuYThuc, trangThaiYThuc } from './trangThai.ts';
import { nguoiGiuGoc, roiLop } from '../cases/lucHan.ts';
import { demoToday } from '../demoConfig.ts';
import { boVaiBpxl, can, duyetYThuc, isCoreTeacherOf, laTvvCuaEm, napTruocPhamVi, require_, type Principal } from '../permissions.ts';
import { forbidden, notFound } from '../util.ts';
import { CN_EM, CON_LAM, HOAT_DONG_O, conHieuLuc, conLam } from '../worklist/hieuLuc.ts';
import { khoaCuaNguoi, type VaiCuaViec } from '../worklist/viecKhoa.ts';

/**
 * QUYỀN CỦA MODULE Ý THỨC — MỘT nơi (thiet-ke/Y_THUC_VI_PHAM_VA_BIEN_PHAP.md mục 6).
 *
 * Áp ở MÁY CHỦ trước; giao diện chỉ ẩn nút cho gọn mắt. Module khác (kho tệp) hỏi quyền qua đây thay vì tự dựng lại
 * ngữ cảnh — đúng bài học AUTH-01: mỗi nơi tự viết `can(...)` một kiểu là cách sinh ra lỗi quyền.
 *
 *   Xem            mọi giáo viên dạy lớp đó · Quản lý trong phạm vi · Quản trị       → `student.view` (trừ vai BPXL — N63 ⑤, như Case)
 *   Ghi vi phạm    mọi giáo viên dạy lớp đó (kể cả trái môn — C02 KHÔNG áp cho Ý thức)  → `violation.record`
 *   Sửa/hủy của mình   người đã ghi (nếu còn được ghi vi phạm của lớp đó)
 *   Xử lý          GVCN của lớp · Quản lý trong phạm vi · Quản trị                     → `discipline.manage`
 *
 * "Lớp" ở đây là lớp em ĐANG học: người đang chịu trách nhiệm về em là GVCN hiện tại, không phải GVCN của lớp em đã rời.
 */

export const VIEW_MESSAGE = 'Bản ghi này nằm ngoài phạm vi bạn được xem.';

/** Lớp em đang học (ghi danh còn hiệu lực gần nhất), hoặc null nếu em không còn học ở lớp nào. */
export function activeClassOf(studentId: number): number | null {
  /* PR-Dọn (Task 9c): nhớ trong request GET — hồ sơ HV hỏi lại nhiều lần (bảng kỹ năng, Cuối khoá, khối lớp học). */
  return nho(`lop-dang-hoc:${studentId}`, () => (db()
    .prepare(`SELECT class_id FROM enrollments WHERE student_id = ? AND status = 'active' ORDER BY id DESC LIMIT 1`)
    .get(studentId) as any)?.class_id ?? null);
}

/**
 * RKC-3b: lớp gắn với em khi em KHÔNG đang học — Tạm dừng (ghi danh `paused`) trước, rồi ghi danh mới nhất. Dùng cho việc vẫn làm được với em không
 * còn học (ghi vi phạm, đề xuất sửa): GV lớp đó có quyền như khi em còn học. `null` = em chưa từng xếp lớp.
 */
export function lopGanNhat(studentId: number): number | null {
  return activeClassOf(studentId) ?? ((db().prepare(
    `SELECT e.class_id FROM enrollments e WHERE e.student_id = ? ORDER BY ${LOP_GAN_NHAT_ORDER} LIMIT 1`,
  ).get(studentId) as any)?.class_id ?? null);
}

/** N558: `end_reason` của ghi danh lớp mới khi HV về lại lộ trình cũ. */
export const VE_LO_TRINH_CU = 'Về lộ trình cũ';
/** N219 A3 (N214): MỘT thứ tự "lớp hiện tại / gần nhất" cho mọi nơi đọc ghi danh (bí danh `e`): đang học → Tạm dừng → bắt đầu sau nhất → id lớn nhất. N558: lớp HV đã rời để về lớp cũ đứng cuối (lớp cũ bắt đầu trước nhưng học sau). */
export const LOP_GAN_NHAT_ORDER = `e.status = 'active' DESC, e.status = 'paused' DESC, COALESCE(e.end_reason, '') = '${VE_LO_TRINH_CU}', e.started_at DESC, e.id DESC`;

/** Lớp CUỐI của lộ trình: bản chụp mới nhất → lượt có lớp mới nhất → ghi danh mới nhất. */
export function lopCuoiCuaLoTrinh(cycleId: number): number | null {
  const conn = db();
  return (conn.prepare('SELECT class_id AS id FROM ban_chup_lo_trinh WHERE cycle_id = ? AND class_id IS NOT NULL ORDER BY lan DESC LIMIT 1').get(cycleId) as any)?.id
    ?? (conn.prepare(`SELECT class_id AS id FROM assessment_attempts WHERE cycle_id = ? AND class_id IS NOT NULL AND kind != 'mt0' ORDER BY id DESC LIMIT 1`).get(cycleId) as any)?.id   // PR-MT0: MT0 mang lớp thường cũ
    ?? (conn.prepare(`SELECT e.class_id AS id FROM enrollments e JOIN learning_cycles c ON c.student_id = e.student_id WHERE c.id = ? ORDER BY ${LOP_GAN_NHAT_ORDER} LIMIT 1`).get(cycleId) as any)?.id
    ?? null;
}

/** Ngữ cảnh quyền của một học viên. */
export function studentCtx(studentId: number) {
  return { classId: activeClassOf(studentId), studentId };
}

/** Người này có xử lý được Ý thức của học viên không: GVCN của lớp em đang học, Quản lý trong phạm vi, Quản trị. */
export function canManageDiscipline(p: Principal, studentId: number): boolean {
  return can(p, PERMISSIONS.DISCIPLINE_MANAGE, studentCtx(studentId));
}
/** N219 A3 (mục 2): người GIỮ việc (`nguoiGiu…` — em rời lớp / quá hạn / Head làm thay) làm được đúng việc đó, vẫn đòi vai thật phủ chi nhánh em (`giuViec`). */
export const giuQuanYThuc = (p: Principal, studentId: number, nguoiGiu: number | null | undefined): boolean =>
  nguoiGiu != null && nguoiGiu === p.userId && can(p, PERMISSIONS.DISCIPLINE_MANAGE, { ...studentCtx(studentId), nguoiGiu });
/** CV-CHUNG: như `canManageDiscipline`, nhớ trong MỘT request đọc (panel việc con SOS hỏi hai lần: quyền đổi hạn + việc chính) — request ghi tính lại. */
export const quanYThucNho = (p: Principal, studentId: number): boolean => nho(`qyt:${p.userId}:${studentId}`, () => canManageDiscipline(p, studentId));

/** Xem một LỚP: giáo viên dạy lớp đó, Quản lý trong phạm vi, Quản trị. N63 ⑤: BPXL không xem Ý thức (grant BPXL bỏ ra — như Case). */
export function requireViewClass(p: Principal, classId: number) {
  require_(boVaiBpxl(p), PERMISSIONS.STUDENT_VIEW, { classId }, 'Lớp này nằm ngoài phạm vi bạn được xem.');
}

export function requireViewStudent(p: Principal, studentId: number) {
  require_(boVaiBpxl(p), PERMISSIONS.STUDENT_VIEW, studentCtx(studentId), VIEW_MESSAGE);
}

/** N63 ⑤: người xem thấy Ý thức của em (hồ sơ HV gửi khối Ý thức chỉ khi có) — cùng cổng `requireViewStudent`. */
export const xemYThucHv = (p: Principal, studentId: number): boolean => can(boVaiBpxl(p), PERMISSIONS.STUDENT_VIEW, studentCtx(studentId));

/**
 * Chủ SP 27/11 (rà #2273 P1): MỘT luật liên hệ phụ huynh (tên · quan hệ · SĐT) của Meeting CX/GĐCN — panel Meeting (`xemMeeting` boiCanh) VÀ bước
 * GVCN xác nhận của Tuyến: người xử lý Ý thức em (GVCN, Head, QT) · Head / CX / QT chi nhánh em · TVV của em · người ĐANG GIỮ một phần Meeting còn mở (`giuPhanMo`
 * — BPXL giữ Xếp lịch họp, CX giữ Kết quả). BPXL khác / theo dõi / đã giao đi / phần đã xong · GV bộ môn chỉ xem → không.
 * Ghi chú GVCN gửi Meeting KHÔNG theo luật này: ai xem được Ý thức em thì xem (`xemYThucHv` — LOI-4, chủ SP 28/11).
 */
export const xemLienHePh = (p: Principal, em: { id: number; tvv: number | null; cn: number | null }, giuPhanMo: boolean): boolean =>
  giuPhanMo || canManageDiscipline(p, em.id) || laTvvCuaEm(p, { consultant_user_id: em.tvv, student_id: em.id, em_branch: em.cn })
  || p.grants.some((g) => ['manager', 'system_admin', 'cx'].includes(g.roleKey) && (g.branchId === null || g.branchId === em.cn));

/** 00:00 giờ VN của 7 ngày trước, dạng ISO UTC như `nowIso()` — so thẳng với cột giờ. */
const TU_7_NGAY = `strftime('%Y-%m-%dT%H:%M:%fZ', date('now', '+7 hours', '-7 days'), '-7 hours')`;
/** Việc vừa xong = chính người đó lưu xử lý / Chỉ ghi nhận trong 7 ngày (như "Vừa xong"; dòng `viec_xu_ly` không có giờ xong). Tham số: id HV, người xem, người xem. */
export const DUOC_GIAO_VP_SQL = `(EXISTS (SELECT 1 FROM viec_xu_ly x WHERE x.id = ? AND x.phu_trach_id = ? AND (x.trang_thai = 'mo' OR (x.trang_thai = 'xong' AND (
    EXISTS (SELECT 1 FROM discipline_measures d WHERE d.student_id = x.id AND d.created_by = x.phu_trach_id AND d.created_at >= ${TU_7_NGAY})
    OR EXISTS (SELECT 1 FROM violations g WHERE g.student_id = x.id AND g.ghi_nhan_boi = x.phu_trach_id AND g.ghi_nhan_luc >= ${TU_7_NGAY}))))) AND ${CON_LAM('?')})`;
/** N287: đang được giao việc Vi phạm của em ở đợt này (mở, hoặc vừa xong để xem lại / Hoàn tác) — mở được đúng việc đó dù không xem được HV. */
export const duocGiaoViPham = (p: Principal, studentId: number): boolean =>
  !!(db().prepare(`SELECT ${DUOC_GIAO_VP_SQL} AS co`).get(studentId, p.userId, p.userId) as { co: number }).co;

/**
 * Đợt 3 (N287 ③): vai của `uid` ở việc Xác nhận cấp bậc (khoá `khai_bac:{lớp}`) của lớp HV đang học — người phụ trách khai được, người theo dõi chỉ đọc panel
 * Ý thức của HV đó. Một câu khoá + (chỉ khi có khoá) một câu ghi danh.
 */
export function vaiKhaiBacEm(uid: number, studentId: number): VaiCuaViec | null {
  const vai = new Map(khoaCuaNguoi(uid, ['khai_bac'], 'khai_bac:*').map((k) => [Number(k.khoa.slice('khai_bac:'.length)), k.vai]));
  if (!vai.size) return null;
  const r = db().prepare(`SELECT class_id AS c FROM enrollments WHERE student_id = ? AND status = 'active' AND class_id IN (SELECT value FROM json_each(?)) LIMIT 1`)
    .get(studentId, JSON.stringify([...vai.keys()])) as { c: number } | undefined;
  return r ? vai.get(r.c)! : null;
}

export function requireRecordViolation(p: Principal, studentId: number) {
  require_(p, PERMISSIONS.VIOLATION_RECORD, { classId: lopGanNhat(studentId), studentId },   // RKC-3b: GV lớp ghi danh gần nhất của em Tạm dừng / đã học xong
    'Bạn chỉ ghi được vi phạm của học viên thuộc phạm vi mình phụ trách.');
}

export function requireManageDiscipline(p: Principal, studentId: number, message: string) {
  require_(p, PERMISSIONS.DISCIPLINE_MANAGE, studentCtx(studentId), message);
}

/**
 * N363 ⓑ: thêm / sửa / xoá vi phạm của lộ trình CŨ — người xử lý Ý thức của HV hôm nay (GVCN lớp đang học, Head, Quản trị) và GVCN của lớp cuối ở chính lộ trình đó, kể
 * cả khi HV đã sang lớp khác. Không mở quyền xem: GVCN lớp cũ chỉ làm được khi còn xem được hồ sơ HV (N48). MỘT điều kiện cho `ghiLoTrinhCu`, `canEditViolation`, `suaViPhamCu`.
 */
export function suaDuocViPhamLoTrinhCu(p: Principal, v: { student_id: number; cycle_id: number | null }): boolean {
  if (canManageDiscipline(p, v.student_id)) return true;
  if (v.cycle_id == null || !p.assignments.some((a) => a.isCore) || !laLanLoTrinhCu(v)) return false;
  const lop = lopCuoiCuaLoTrinh(v.cycle_id);
  return lop != null && isCoreTeacherOf(p, lop) && can(p, PERMISSIONS.DISCIPLINE_MANAGE, { classId: lop }) && xemYThucHv(p, v.student_id);
}

/** Vi phạm này sửa/hủy được không: người ghi (vi phạm của chính mình), hoặc người xử lý Ý thức của học viên (V10). */
export function canEditViolation(p: Principal, v: { student_id: number; reported_by: number; cycle_id: number | null; id?: number }): boolean {
  if (suaDuocViPhamLoTrinhCu(p, v)) return true;
  /* N363: vi phạm của lộ trình cũ — người ghi không còn quyền, chỉ GVCN và cấp cao hơn. */
  if (v.reported_by === p.userId && can(p, PERMISSIONS.VIOLATION_RECORD, studentCtx(v.student_id)) && !laLanLoTrinhCu(v)) return true;
  return v.id != null && nguoiNhanTraLai(p.userId, v.id);
}

/**
 * TL-1 (N61): quyền THEO VIỆC — người đang giữ việc "Vi phạm bị trả lại" ĐANG MỞ của đúng vi phạm này (người được giao, hoặc người nhận theo luật khi chưa
 * giao ai) sửa / xoá được nó dù không còn là người ghi hợp lệ. Người được giao: còn làm việc (N287); người nhận theo luật: còn vai ở chi nhánh em. Một câu, chỉ khi hai cửa trên đóng.
 */
function nguoiNhanTraLai(uid: number, violationId: number): boolean {
  return !!db().prepare(`SELECT 1 FROM vi_pham_tra_lai t WHERE t.violation_id = ?2 AND t.trang_thai = 'mo'
      AND ((t.phu_trach_id = ?1 AND ${CON_LAM('?1')}) OR (t.phu_trach_id IS NULL AND t.nguoi_nhan = ?1 AND ${HOAT_DONG_O('?1', CN_EM('t.student_id'))}))`).get(uid, violationId);
}

/** Khoá gửi lại (idempotency) đã gắn với bản ghi của người khác hoặc của học viên khác — không phát lại, để khỏi lộ dữ liệu ngoài phạm vi. */
export const KEY_TAKEN_MESSAGE = 'Khoá gửi lại này đã được dùng cho một bản ghi khác — tạo một lần gửi mới.';

export const EDIT_VIOLATION_MESSAGE =
  'Bạn không có quyền sửa vi phạm này — chỉ người ghi (với vi phạm của chính mình), giáo viên chủ nhiệm của lớp '
  + 'hoặc Head trong phạm vi mới sửa được.';

/** Kho tệp: quyền của vi phạm làm chủ. Xem = quyền xem học viên; thêm/gỡ = quyền sửa vi phạm đó. */
export function violationOwner(violationId: number) {
  const v = db().prepare('SELECT student_id, reported_by, cycle_id FROM violations WHERE id = ?').get(violationId) as any;
  if (!v) throw notFound('Không tìm thấy vi phạm');
  /* N287: người giữ việc "Vi phạm bị trả lại" còn mở sửa được cả bằng chứng của đúng vi phạm đó, dù không xem được HV. */
  const xem = (p: Principal, them = false) => { if (!xemYThucHv(p, v.student_id) && !nguoiNhanTraLai(p.userId, violationId) && !(them && duocGiaoViPham(p, v.student_id))) requireViewStudent(p, v.student_id); };
  return {
    requireView: (p: Principal) => xem(p, true),   // người được giao việc Vi phạm: chỉ xem bằng chứng
    requireEdit: (p: Principal) => {
      xem(p);
      if (!canEditViolation(p, { ...v, id: violationId })) throw forbidden('Bạn không có quyền đính kèm hoặc gỡ bằng chứng của vi phạm này.');
    },
  };
}

/** Kho tệp: quyền của việc Phối hợp SOS làm chủ (PR-T). Xem = quyền xem học viên (GVBM xem được); thêm/gỡ = GVCN của lớp em đang học + Quản lý (P04). */
export function coordinationOwner(actionId: number) {
  const a = db().prepare('SELECT student_id FROM sos_coordination_actions WHERE id = ?').get(actionId) as any;
  if (!a) throw notFound('Không tìm thấy việc phối hợp');
  return {
    requireView: (p: Principal) => requireViewStudent(p, a.student_id),
    requireEdit: (p: Principal) => {
      requireViewStudent(p, a.student_id);
      requireManageDiscipline(p, a.student_id, 'Bạn không có quyền đính kèm hoặc gỡ bằng chứng của việc phối hợp này — chỉ giáo viên chủ nhiệm và Head.');
    },
  };
}

/** Kho tệp: quyền của biện pháp làm chủ. Xem = quyền xem học viên; thêm/gỡ = quyền xử lý Ý thức (B10: vẫn bổ sung được khi đã thực hiện). */
export function measureOwner(measureId: number) {
  const m = db().prepare(`SELECT m.id, m.student_id, m.status, m.created_by, m.phu_trach_id, m.confirmed_by, m.cycle_id, ${LT_KHAC_SQL} FROM discipline_measures m WHERE m.id = ?`).get(measureId) as any;
  if (!m) throw notFound('Không tìm thấy lần xử lý');
  return {
    requireView: (p: Principal) => { if (!giuLanXuLy(p, m)) requireViewStudent(p, m.student_id); },
    requireEdit: (p: Principal) => {
      chanLanLoTrinhCu(m);
      if (lamXuLyDuocGiao(p, m)) return;   // BAOPH-0 (rà #2233 P1-6): người được giao đính kèm bằng chứng của lần xử lý mình lập / được giao
      requireViewStudent(p, m.student_id);
      requireManageDiscipline(p, m.student_id, 'Bạn không có quyền đính kèm hoặc gỡ bằng chứng của lần xử lý này.');
    },
  };
}

/**
 * BAOPH-0 (N72 ⑥, rà #2233 P1-6): người được giao việc Ý thức (Xử lý vi phạm / Đã thực hiện) KHÔNG quản lý Ý thức của em vẫn làm trọn việc của mình — lần xử lý do
 * chính họ lập (nháp, tệp bằng chứng, Hoàn tác, xem lại) hoặc lần được giao "Đã thực hiện". Người được giao: chỉ khi còn làm việc (N287); chỉ lập nháp: còn vai ở chi nhánh em.
 */
/**
 * N83 (PTA 01/12): lần xử lý Head đã duyệt mà "Đã thực hiện" QUÁ HẠN — GVCN lớp em học LÚC HẠN (người giữ việc ở Công việc) thực hiện. Hạn lấy ĐÚNG nguồn của
 * Công việc (`trangThaiYThuc().daDuyet[].han` — PTA rà #2499: dòng hiện thì mở + làm được). Lần đã ghi: chỉ người vừa ghi, trong ngày ghi (xem lại / Hoàn tác).
 */
export function giuThucHienLucHan(p: Principal, m: { id?: number; student_id: number; status?: string; quyet_luc?: string | null; confirmed_by?: number | null; confirmed_at?: string | null }): boolean {
  const homNay = demoToday();
  /* Lần đã ghi: chỉ lần QUA HEAD DUYỆT ("Đã thực hiện" — có `quyet_luc`), không mở lần Xác nhận xử lý thẳng hay thẻ thu hồi (prSuaNoRa S5). */
  if (m.status === 'done') return !!m.quyet_luc && m.confirmed_by === p.userId && !!m.confirmed_at && String(m.confirmed_at).slice(0, 10) >= addDaysIso(homNay, -1);   // giờ UTC lệch ngày VN tối đa một ngày
  if (m.status !== 'da_duyet' || m.id == null) return false;
  const em = trangThaiYThuc([m.student_id], homNay).get(m.student_id);   // N219 A3: + em rời lớp gốc trước hạn (`nguoiGiuYThuc`)
  return !!em && giuQuanYThuc(p, m.student_id, nguoiGiuYThuc(new Map([[m.student_id, em]]), homNay).get(`d:${m.id}`));
}
type LanQuyen = { id?: number; student_id: number; status?: string; created_by?: number | null; phu_trach_id?: number | null; quyet_luc?: string | null; confirmed_by?: number | null; confirmed_at?: string | null;
  /** Đọc sẵn theo lô (`khoiPhucDuoc`): người đang giữ việc Xử lý vi phạm của em · người giữ đợt (`nguoiGiuLanXuLy`). */ giuXl?: number | null; giuDot?: number | null; /** Đọc sẵn theo lô: lần này người xem chỉ được xem (`lanChiXemGvcnCu`). */ chiXem?: boolean };
/** Người giữ / người được giao lần xử lý: XEM và Hoàn tác thao tác của chính mình. Lệnh ghi hỏi `lamXuLyDuocGiao`. */
export function giuLanXuLy(p: Principal, m: LanQuyen): boolean {
  if (canManageDiscipline(p, m.student_id)) return false;
  /* Rà #2233 vòng 2 P1-B: không mở theo "người lập" mãi mãi (GVCN cũ rời lớp không còn đụng bằng chứng — SUA-NO-RA). Chỉ:
     · "Đã thực hiện" được giao (`phu_trach_id`): lúc chờ thực hiện, hoặc lần chính mình đã ghi thực hiện;
     · lần xử lý mình lập: còn NHÁP, hoặc mình đang là người được giao Xử lý vi phạm của em ở đợt này (`viec_xu_ly` mo / xong — xong = vừa lưu, Hoàn tác / xem lại). */
  const giaoDth = m.phu_trach_id === p.userId && (m.status === 'da_duyet' || (m.status === 'done' && m.confirmed_by === p.userId));
  const lap = m.created_by === p.userId;
  return ((giaoDth || (lap && dangGiuXuLy(p, m))) && conLam(p.userId)) || (lap && m.status === 'nhap' && conHieuLuc(p.userId, m.student_id)) || giuThucHienLucHan(p, m)   // N83
    /* PR-48 ①: lần đã đóng (xong / thu hồi…) ở lại người giữ đợt. N273 c14: lần CHỜ "Đã thực hiện" đi theo `nguoiGiuYThuc` (`giuThucHienLucHan`) — em chuyển lớp → GVCN mới, không mở thêm cho GVCN cũ. */
    || (m.id != null && m.status !== 'nhap' && m.status !== 'da_duyet' && giuQuanYThuc(p, m.student_id, m.giuDot !== undefined ? m.giuDot : nguoiGiuLanXuLy(m.id, m.student_id)));
}
/** Đang là người được giao tay việc Xử lý vi phạm của em ở đợt này. */
const dangGiuXuLy = (p: Principal, m: LanQuyen): boolean => (m.giuXl !== undefined ? m.giuXl === p.userId
  : !!db().prepare(`SELECT 1 FROM viec_xu_ly WHERE id = ? AND phu_trach_id = ? AND trang_thai IN ('mo', 'xong')`).get(m.student_id, p.userId));
/** `giuLanXuLy` + được GHI (sửa, thu hồi, khôi phục, tệp). N401 ①: GVCN lớp thường cũ của HV đã lên FT chỉ xem lần đã đóng; việc còn mở mà họ được giao tay thì vẫn làm. */
export function lamXuLyDuocGiao(p: Principal, m: LanQuyen): boolean {
  if (!giuLanXuLy(p, m)) return false;
  if (m.id == null || m.status === 'nhap' || m.status === 'da_duyet' || (m.status === 'cho_duyet' && m.created_by === p.userId && dangGiuXuLy(p, m))) return true;
  return !(m.chiXem ?? lanChiXemGvcnCu(p.userId, [m.id]).has(m.id));
}
/**
 * N401 ① (sửa N219 A3 cho đúng ca này): lần xử lý ở lớp thường (lớp vi phạm của lần), HV nay ở lớp FT (`LOP_GAN_NHAT_ORDER`), người xem là GVCN lớp thường đó và không
 * đang giữ yêu cầu trả lại giao tay của lần. Một câu cho cả lô.
 */
export function lanChiXemGvcnCu(uid: number, ids: readonly number[]): Set<number> {
  if (!ids.length) return new Set();
  return new Set((db().prepare(`SELECT m.id FROM discipline_measures m
      JOIN classes g ON g.id = COALESCE((SELECT v.class_id FROM measure_violations mv JOIN violations v ON v.id = mv.violation_id
        WHERE mv.measure_id = m.id AND v.class_id IS NOT NULL ORDER BY v.id LIMIT 1), m.class_id)
      WHERE m.id IN (SELECT value FROM json_each(?1)) AND g.is_fast_track = 0
        AND (SELECT c.is_fast_track FROM enrollments e JOIN classes c ON c.id = e.class_id WHERE e.student_id = m.student_id ORDER BY ${LOP_GAN_NHAT_ORDER} LIMIT 1) = 1
        AND EXISTS (SELECT 1 FROM teacher_assignments ta WHERE ta.class_id = g.id AND ta.user_id = ?2 AND ta.is_core = 1)
        AND NOT EXISTS (SELECT 1 FROM vi_pham_tra_lai t WHERE t.measure_id = m.id AND t.trang_thai = 'mo' AND t.phu_trach_id = ?2)`)
    .all(JSON.stringify(ids), uid) as { id: number }[]).map((r) => r.id));
}

/** Người sửa được lần xử lý, bỏ qua trạng thái (N269 ⑧: Khôi phục lần đã thu hồi; N300: cờ `coTheKhoiPhuc` từng dòng Lịch sử). */
export function quyenSuaXuLyGoc(p: Principal, m: Parameters<typeof lamXuLyDuocGiao>[1]): boolean {
  return duyetYThuc(p, { studentId: m.student_id }) || canManageDiscipline(p, m.student_id) || lamXuLyDuocGiao(p, m);   // rà vòng 2 P2 (2): người được giao đợt này
}

/**
 * N304 (PTA 21/12): lần xử lý của lộ trình cũ (không thuộc chuỗi đang học của HV) — chỉ xem với mọi vai. Một điều kiện cho panel (`xemXuLy` → `chiXem`) và mọi cửa
 * ghi: `loadXuLy` (mọi lệnh ghi của xuLy.ts), `measureOwner` (tệp / liên kết), `suaMoTaLan`, `traLai`. Trạng thái em nhớ theo request.
 */
export const LO_TRINH_CU = 'Lần này thuộc lộ trình cũ, chỉ xem';
/** Cột `lt_khac` của câu nạp lần (bí danh `m`): HV có lộ trình khác có thể là lộ trình đang học (seq sau hoặc đang chạy) — 0 thì lần không thể ở lộ trình cũ, khỏi tính chuỗi. */
export const LT_KHAC = `EXISTS (SELECT 1 FROM learning_cycles c JOIN learning_cycles o ON o.student_id = c.student_id AND o.id <> c.id
  WHERE c.id = m.cycle_id AND (o.seq > c.seq OR o.status = 'active'))`;
export const LT_KHAC_SQL = `${LT_KHAC} AS lt_khac`;
export function laLanLoTrinhCu(m: { student_id: number; cycle_id?: number | null; lt_khac?: number }): boolean {
  if (m.cycle_id == null || m.lt_khac === 0) return false;
  const chuoi = trangThaiYThuc([m.student_id], demoToday()).get(m.student_id)?.chuoi ?? [];
  return chuoi.length > 0 && !chuoi.includes(m.cycle_id);
}
export function chanLanLoTrinhCu(m: { student_id: number; cycle_id?: number | null; lt_khac?: number }): void {
  if (laLanLoTrinhCu(m)) throw forbidden(LO_TRINH_CU);
}

/** N300: các lần ĐÃ THU HỒI (`ds`) mà người xem khôi phục được — như `quyenSuaXuLyGoc` từng lần, nhưng số câu không tăng theo số lần (danh sách Lịch sử). */
export function khoiPhucDuoc(p: Principal, ds: readonly { id: number; student_id: number; created_by: number | null; giuXl: number | null; lop: number | null; han: string | null }[]): Set<number> {
  if (!ds.length) return new Set();
  napTruocPhamVi(ds.map((m) => m.student_id));
  const quan = (sid: number) => duyetYThuc(p, { studentId: sid }) || canManageDiscipline(p, sid);
  const giu = nguoiGiuCacDot(ds.filter((m) => !quan(m.student_id)).map((m) => ({ k: m.id, sid: m.student_id, lop: m.lop, han: m.han })));
  const xem = lanChiXemGvcnCu(p.userId, ds.filter((m) => !quan(m.student_id)).map((m) => m.id));
  return new Set(ds.filter((m) => quan(m.student_id) || lamXuLyDuocGiao(p, { id: m.id, student_id: m.student_id, status: 'thu_hoi', created_by: m.created_by, giuXl: m.giuXl, giuDot: giu.get(m.id) ?? null, chiXem: xem.has(m.id) })).map((m) => m.id));
}

/**
 * PR-48 ① (N219 A3 "ở lại GV cũ hết" + N268): người giữ ĐỢT mà lần xử lý này thuộc — lớp gốc = lớp vi phạm của lần, hạn = hạn đã chốt (`han_xu_ly`). Em đã rời lớp
 * gốc → cùng hàm người giữ của Công việc (`nguoiGiuGoc`: GVCN lớp gốc lúc rời / lúc hạn, mất vai → Head lớp gốc; rời > 30 ngày → không ai). Em còn ở lớp gốc →
 * không ai (GVCN hiện tại đi cửa thường). Việc xong vẫn Hoàn tác / Thu hồi / thêm tệp được (K8). Chỉ chạy khi cửa GVCN / Head đã đóng: ≤ 3 câu.
 */
export function nguoiGiuLanXuLy(measureId: number, sid: number): number | undefined {
  const r = db().prepare(`SELECT v.class_id AS lop, (SELECT MIN(w.han_xu_ly) FROM measure_violations mw JOIN violations w ON w.id = mw.violation_id WHERE mw.measure_id = ?1) AS han
      FROM measure_violations mv JOIN violations v ON v.id = mv.violation_id WHERE mv.measure_id = ?1 AND v.class_id IS NOT NULL ORDER BY v.id LIMIT 1`).get(measureId) as { lop: number; han: string | null } | undefined;
  return r ? nguoiGiuDot(sid, r.lop, r.han) : undefined;
}
/** PR-48: người giữ một đợt Ý thức đã đóng (lớp gốc, hạn) — xem `nguoiGiuLanXuLy`. Dùng chung với Phụ trách của việc Xử lý vi phạm đã xong (`docViec`). */
export function nguoiGiuDot(sid: number, lop: number | null, han: string | null): number | undefined {
  return nguoiGiuCacDot([{ k: 0, sid, lop, han }]).get(0);
}
/** `nguoiGiuDot` cho cả lô — khoá `k`. */
function nguoiGiuCacDot(ds: readonly { k: number; sid: number; lop: number | null; han: string | null }[]): Map<number, number> {
  const roi = ds.filter((d): d is typeof d & { lop: number } => d.lop != null && d.lop !== activeClassOf(d.sid));
  if (!roi.length) return new Map();
  const g = roiLop(roi.map((d) => [d.sid, d.lop]));
  return nguoiGiuGoc(roi.flatMap((d) => { const r = g.get(`${d.sid}:${d.lop}`); return r ? [{ k: d.k, sid: d.sid, han: d.han, roi: r.roi, cnGoc: r.cn }] : []; }), demoToday());
}

/** GVCN đang hiệu lực của lớp em đang học (không có → null). */
export const gvcnCuaEm = (sid: number, homNay: string): { lopId: number | null; gvcn: number | null; branchId: number | null } => nho(`gvcn-em:${sid}:${homNay}`, () => {   // Đợt 28b: panel việc hỏi hai lần cùng HV
  const lopId = activeClassOf(sid);
  if (!lopId) return { lopId: null, gvcn: null, branchId: null };
  const r = db().prepare(
    `SELECT c.branch_id, (SELECT ta.user_id FROM teacher_assignments ta WHERE ta.class_id = c.id AND ta.is_core = 1 AND ta.status = 'active'
        AND ta.effective_from <= ? AND (ta.effective_to IS NULL OR ta.effective_to >= ?) ORDER BY ta.id LIMIT 1) AS gvcn FROM classes c WHERE c.id = ?`,
  ).get(homNay, homNay, lopId) as any;
  return { lopId, gvcn: r?.gvcn ?? null, branchId: r?.branch_id ?? null };
});
