import { db, tx } from '../db.ts';
import { nhoTheoBang } from '../platform/nguCanhRequest.ts';
import { LOAI_CHO_SQL, PA_KHONG_THEO_CHU, baoNhanCase, boNguoiNhan, caseDangGiu, chuTheoLopLo, dungLaiKhoa, giuVaTha, goChuongNhanCu, henChuyenCase } from './hanChuyenLop.ts';

export { banGiaoCaseCho, giuVaTha, henChuyenCase, veLaiNguoiCu } from './hanChuyenLop.ts';
import { demoToday } from '../demoConfig.ts';
import { O_TRONG, ngayTheoGioVN, CO_KY_NANG_HANG_MUC_SQL, kyNangHangMuc, MON_GOP, PERMISSIONS, caseThuocO, caseTopicLabel, categoryOf, laCapBanGiao, tenMonNgan, type DoiO, type SlotPhanCong } from '../../../shared/domain/index.ts';
import { can, napTruocPhamVi, type Principal } from '../permissions.ts';
import { CASE_SAU_THI_SQL, HV_DANG_HOC_SQL } from '../students/tamDung.ts';
import { notify, writeAudit, writeAuditLo } from '../platform/audit.ts';
import { conflict, loi, nowIso } from '../util.ts';
import { activeClassOf, gvcnCuaEm } from '../yThuc/access.ts';
import { kiemXemCase } from './cases.ts';
import { chotTruocDoiNguoi } from '../phanTich/viecDaXong.ts';
import { CN_EM, conLam } from '../worklist/hieuLuc.ts';
import { headNhanViec, theoDoiVaiBaoPh, traLaiViecGiao, type ViecRoi } from '../worklist/giaoViec.ts';
import { traLeadBaoPh } from '../yThuc/baoPhTvv.ts';

/**
 * R1-L1 (rà 24/11, PTA rà #2024): chủ Case CÒN LÀM = tài khoản đang hoạt động, chưa xoá, còn ÍT NHẤT một vai đang hiệu lực (bất kỳ chi nhánh). Không xét chi nhánh
 * của Case: GV vai một chi nhánh dạy lớp chi nhánh khác, hoặc em chuyển chi nhánh, vẫn giữ Case (đổi chủ theo lớp do `doiChuTheoLopMoi` lo như cũ).
 * Không còn làm = "chưa có người": Case vào việc chọn người sẵn có (Công việc `no_owner`, `ganChuCaseThieu`). Không luật mới — không tự đổi chủ lúc xoá / gỡ vai.
 */
export const CHU_CON_LAM = (uid: string) => `EXISTS (SELECT 1 FROM users u_c JOIN user_roles ur_c ON ur_c.user_id = u_c.id WHERE u_c.id = ${uid}
  AND u_c.status = 'active' AND u_c.deleted_at IS NULL AND ur_c.status = 'active')`;
/* N140 PR-A2 (sửa L1 / N69 phần Case): Case đang GIỮ / CHỜ NHẬN (`cho_nhan`, chủ vẫn GV cũ đã nghỉ) không là "chưa có người" — người nhận chọn Tiếp tục / Dừng hẳn, không tự gán GV lớp. */
export const KHONG_CHU_SQL = `((sc.owner_user_id IS NULL OR NOT ${CHU_CON_LAM('sc.owner_user_id')})
  AND NOT EXISTS (SELECT 1 FROM viec_han_lan h_g WHERE h_g.loai IN ('cho_chuyen', 'cho_khep', 'cho_nhan') AND h_g.viec_id = sc.id))`;
/** Ô phân công dạy kỹ năng của hạng mục: đúng ô, hoặc ô Writing chung cho W1 / W2 khi lớp không tách (N208 — cùng `nguoiGiuKetQua`). */
export const oCuaHangMuc = (category: string | null | undefined): string[] => {
  const s = kyNangHangMuc(category);
  return s === 'writing1' || s === 'writing2' ? [s, 'writing'] : s ? [s] : [];
};
/** `oCuaHangMuc` bằng SQL: cột ô `skill` dạy được hạng mục ở cột `cat`. */
export const O_CUA_HANG_MUC_SQL = (skill: string, cat: string) => `(${skill} = ${cat} OR (${cat} IN ('writing1', 'writing2') AND ${skill} = 'writing'))`;
/** L1: tên chủ Case `uid` cho hồ sơ — người không còn làm thêm " (đã nghỉ)" (tài khoản đã xoá sẵn có " (đã xoá)" trong tên). */
export const TEN_CHU_SQL = (uid: string) =>
  `(SELECT u_n.full_name || CASE WHEN u_n.deleted_at IS NOT NULL OR (u_n.status = 'active' AND EXISTS (SELECT 1 FROM user_roles ur_c WHERE ur_c.user_id = u_n.id AND ur_c.status = 'active'))
    THEN '' ELSE ' (đã nghỉ)' END FROM users u_n WHERE u_n.id = ${uid})`;   // như `CHU_CON_LAM`, không đọc `users` lần hai

/**
 * GỢI Ý NGƯỜI PHỤ TRÁCH CHÍNH cho một Case mới (mục 2.3).
 *
 * Quy tắc do owner chốt, và cố ý rất hẹp:
 *   · giáo viên ĐANG DẠY ĐÚNG KỸ NĂNG đó ở lớp của em; chưa phân công ai thì giáo viên chủ nhiệm
 *   (Ý thức không còn Case nên không còn người phụ trách Case Ý thức — 21/09/2026.)
 *
 * KHÔNG suy ra từ "mọi giáo viên dạy lớp đó". Một lớp có năm giáo viên, gán cả năm người
 * làm người phụ trách nghĩa là năm người cùng nợ một việc — và cuối cùng không ai làm.
 *
 * Không tìm được ai thì trả về NULL, và màn hình nói thẳng "chưa có người phụ trách" kèm
 * đường phân công. Thà nói thật là chưa ai nhận, còn hơn gán bừa một cái tên rồi người đó
 * không biết mình đang giữ việc gì.
 */
export function suggestCaseOwner(input: {
  classId: number | null; category: string | null;
  /** N219 A2: có HV → người giữ phần đó ở lớp của lượt (`phanCongCuaLuot`). */
  studentId?: number | null;
}): number | null {
  const ds = input.studentId ? phanCongCuaLuot(input.classId, input.studentId) : input.classId ? phanCongLop(input.classId) : [];
  return chonChuCase(ds, input.category)?.user_id ?? null;
}

/**
 * N219 A2 (khuôn 1.1, chủ SP 13/12 — N217; thay N83 "lớp đang học"): Case / PA sinh từ LƯỢT thuộc người giữ phần đó ở LỚP CỦA LƯỢT lúc em học lớp đó, kể cả khi
 * Case sinh sau ngày em chuyển — em còn học: phân công đang chạy; em đã rời: phân công hiệu lực NGÀY CUỐI em ở lớp (dòng đã kết thúc sau ngày đó vẫn tính — lớp cũ
 * kết thúc vẫn là GV cũ). Lớp của lượt không còn ai (nghỉ, mất vai — E-3) → lớp đang học. Sự kiện sau không đổi người. Nhớ theo request (lưu điểm một lượt tạo
 * nhiều Case cùng em — TD-GHI).
 */
export function phanCongCuaLuot(classIdLuot: number | null, studentId: number): PhanCong[] {
  return nhoTheoBang(['enrollments', 'teacher_assignments', 'users', 'user_roles', 'classes'], `pc-luot:${classIdLuot}:${studentId}`, () => {
    if (classIdLuot) {
      const g = db().prepare('SELECT status, ended_at FROM enrollments WHERE student_id = ? AND class_id = ? ORDER BY id DESC LIMIT 1').get(studentId, classIdLuot) as any;
      const daRoi = !!g && g.status !== 'active' && g.status !== 'paused';
      const roi = daRoi && g.ended_at ? String(g.ended_at).slice(0, 10) : null;
      /* rà A2 (5): đã rời mà không ngày rời (bản thật: 110 dòng completed, bảng không có updated_at) → không lấy phân công HÔM NAY của lớp cũ; xuống lớp đang học. */
      const ds = roi ? phanCongLucRoi(classIdLuot, roi) : daRoi ? [] : phanCongLop(classIdLuot);
      if (ds.length) return ds;
    }
    const cur = db().prepare(`SELECT class_id FROM enrollments WHERE student_id = ? AND status = 'active' ORDER BY id DESC LIMIT 1`).get(studentId) as any;
    return cur && cur.class_id !== classIdLuot ? phanCongLop(cur.class_id) : [];
  });
}

type PhanCong = { user_id: number; skill: string | null; is_core: number; ten: string | null };
/** Phân công đang chạy của lớp, theo thứ tự id (một câu đọc — CASE-NHIEU đọc một lần cho mọi kỹ năng). */
const phanCongLop = (classId: number) => nhoTheoBang(['teacher_assignments', 'users', 'user_roles', 'classes'], `pc-lop:${classId}`, () => db().prepare(   // TD-GHI: tạo Case hỏi ×9
  `SELECT ta.user_id, ta.skill, ta.is_core, u.full_name AS ten FROM teacher_assignments ta LEFT JOIN users u ON u.id = ta.user_id JOIN classes c ON c.id = ta.class_id
    WHERE ta.class_id = ? AND ta.status = 'active'
      AND EXISTS (SELECT 1 FROM user_roles ur WHERE ur.user_id = ta.user_id AND ur.status = 'active' AND (ur.branch_id IS NULL OR ur.branch_id = c.branch_id))   /* E-3 (N69): chỉ người có vai CÒN HIỆU LỰC ở chi nhánh của lớp (hoặc vai toàn hệ thống) mới được chọn làm chủ Case — phân công chưa đóng không đủ */
    ORDER BY ta.id`,
).all(classId) as PhanCong[]);

/** Phân công hiệu lực NGÀY CUỐI em ở lớp (`roi` = ngày rời, ghi danh `ended_at` — ngày đầu ở lớp mới), cùng lọc vai của `phanCongLop`. */
const phanCongLucRoi = (classId: number, roi: string) => db().prepare(
  `SELECT ta.user_id, ta.skill, ta.is_core, u.full_name AS ten FROM teacher_assignments ta LEFT JOIN users u ON u.id = ta.user_id JOIN classes c ON c.id = ta.class_id
    WHERE ta.class_id = ? AND ta.effective_from <= date(?, '-1 day') AND (ta.effective_to >= date(?, '-1 day') OR (ta.effective_to IS NULL AND ta.status = 'active'))
      AND EXISTS (SELECT 1 FROM user_roles ur WHERE ur.user_id = ta.user_id AND ur.status = 'active' AND (ur.branch_id IS NULL OR ur.branch_id = c.branch_id))
    ORDER BY ta.id`,
).all(classId, roi, roi) as PhanCong[];

/** Luật mục 2.3 (một chỗ): GV dạy đúng kỹ năng của hạng mục; chưa phân công ai thì GVCN — vẫn là một người cụ thể, không phải cả lớp. */
function chonChuCase(ds: PhanCong[], category: string | null): PhanCong | null {
  /* N208: W1 / W2 — lớp không tách ô thì GV ô Writing chung (cùng `nguoiGiuKetQua`); trước: rơi về GVCN. */
  for (const s of oCuaHangMuc(category)) { const r = ds.find((x) => x.skill === s); if (r) return r; }
  return ds.find((r) => r.is_core === 1) ?? null;
}

/** CASE-NHIEU: người phụ trách gợi ý cho từng kỹ năng (`case-topics` — đầu thẻ "phụ trách: …"), cùng luật `suggestCaseOwner`. */
export function chuCaseTheoKyNang(classId: number | null, topics: readonly string[]) {
  const ds = classId ? phanCongLop(classId) : [];
  return Object.fromEntries(topics.map((k) => {
    const r = chonChuCase(ds, categoryOf(k));
    return [k, r ? { id: r.user_id, ten: r.ten } : null];
  })) as Record<string, { id: number; ten: string | null } | null>;
}

/** `con_day` (`CHU_THEO_LOP_SQL`) cho `nguoiNhanGoiY`: chủ còn dạy môn của Case ở lớp này (Case không kỹ năng: là GVCN) → chuyển lớp thì Case ở nguyên;
 *  không thì người nhận theo lớp (`chonChuCase`). Đọc phân công MỘT lần cho mọi Case (lịch chạy đêm ngoài request không có bộ nhớ đệm). */
export const nguoiNhanTheoLop = (classId: number) => {
  const ds = phanCongLop(classId);
  return (category: string | null, chu: number | null): { id: number; ten: string | null } | null => {
    const o = oCuaHangMuc(category);
    const r = ds.find((x) => x.user_id === chu && (o.length ? o.includes(x.skill ?? '') : x.is_core === 1)) ?? chonChuCase(ds, category);
    return r ? { id: r.user_id, ten: r.ten } : null;
  };
};

/** Case / PA mỗi người vừa thật sự đứng tên trong một lần đổi phân công. */
export type NhanViec = Map<number, { soCase: number; soPa: number }>;
/** Đợt 71k (L1-L06): số PA đang chạy để trống người thực hiện của Case `sc`, đọc là của chủ Case nên sang người mới cùng Case. */
const PA_TRONG_SQL = `(SELECT COUNT(*) FROM case_interventions p_t WHERE p_t.case_id = sc.id AND p_t.status IN ('planned', 'started') AND p_t.performer_user_id IS NULL AND COALESCE(p_t.performer_name, '') = '') AS __pa`;
const congNhan = (m: NhanViec, u: number, soCase: number, soPa: number) => { const x = m.get(u); m.set(u, { soCase: (x?.soCase ?? 0) + soCase, soPa: (x?.soPa ?? 0) + soPa }); };

/**
 * CV-LOI (02 mục 4.7 A13, X-63): Case còn mở mà CHƯA có người phụ trách → gán theo đúng luật lúc tạo Case (`suggestCaseOwner`: GV môn → GVCN).
 * Gọi trong giao dịch ghi phân công (`ghiPhanCong`) và ở migrate ghi bù dữ liệu cũ. Mỗi lần gán một dòng `sos_case_history` (null → người;
 * `actorId` null = hệ thống). Lớp vẫn chưa có ai (không GV môn, không GVCN) thì Case để trống — Công việc của QL hiện "Phân công GV {môn}".
 * Trả số Case đã gán.
 */
export function ganChuCaseThieu(o: {
  classId?: number; studentIds?: readonly number[]; actorId: number | null; luc: string;
  /** SUA-NO-RA (CV-LOI-b): người gán không phải một tài khoản (migrate) → nhật ký mỗi Case một dòng ghi nguồn này. */
  nguon?: string;
  /** Lưu nhiều lớp: Case chưa chủ của `classId` đã đọc sẵn cho cả lô (`docViecLo`) — khỏi đọc lại từng lớp. */
  caseThieu?: readonly { id: number; category: string | null; __cid: number; __pa: number }[];
  /** N83 (PTA rà #2475): ngày chuyển (mốc bước quá hạn + hạn tính lại) — không truyền = hôm nay. */
  ngay?: string;
  /** Đợt 24d: cộng vào đây Case mỗi người vừa đứng tên (không tính Case tạm) — tin nhận lớp (`baoNhanLop`). */
  nhan?: NhanViec;
  /** 43b: Case → người nhận chọn tay lúc chuyển lớp — Case sang thẳng người đó, không qua GV lớp mới. */
  nguoiNhan?: Record<number, number> | null;
}): number {
  const conn = db();
  /* Em đang học (không Tạm dừng / Lưu trữ), Case không tạm (Case tạm chưa là việc — OV-13a). `studentIds`: chỉ các em vừa xếp / chuyển lớp.
     DON-LUONG K8: với `studentIds` cùng câu đọc thêm Case CÓ chủ (đổi chủ theo lớp mới — `doiChuTheoLopMoi`), không thêm lượt. */
  const theoEm = o.studentIds?.length ? `AND s.id IN (${o.studentIds.map(() => '?').join(',')})` : '';
  const tatCa = o.caseThieu?.map((r) => ({ ...r, class_id: r.__cid, khong_chu: 1 })) ?? conn.prepare(
    `SELECT sc.id, sc.category, sc.topic, sc.goc_programme_code, sc.owner_user_id, COALESCE(a.class_id, cur.class_id) AS class_id, cur.class_id AS lop_hien_tai, a.class_id AS lop_luot, s.id AS sid, s.full_name,
            ${PA_TRONG_SQL}, ${KHONG_CHU_SQL} AS khong_chu${theoEm ? `, ${CHU_THEO_LOP_SQL}` : ''}
       FROM sos_cases sc
       LEFT JOIN assessment_attempts a ON a.id = sc.attempt_id
       JOIN students s ON s.id = COALESCE(sc.student_id, a.student_id) AND ${HV_DANG_HOC_SQL('s')}
       LEFT JOIN enrollments cur ON cur.student_id = s.id AND cur.status = 'active'
      WHERE sc.status != 'done' AND ${theoEm ? '1 = 1' : KHONG_CHU_SQL} AND sc.tam = 0 AND (? IS NULL OR COALESCE(a.class_id, cur.class_id) = ?) ${theoEm}`,
  ).all(o.classId ?? null, o.classId ?? null, ...(o.studentIds ?? [])) as any[];
  if (theoEm) doiChuTheoLopMoi(tatCa.filter((r) => !r.khong_chu && r.lop_hien_tai !== null), o);
  chuCaseTamTheoLop(o);   // N271 d
  const rows = tatCa.filter((r) => r.khong_chu);
  let n = 0;
  /* PHEP-DO-LO: phân công đọc MỘT lần mỗi lớp (trước: một câu mỗi Case — lô 500 em nhiều lớp N+1). Cùng luật `suggestCaseOwner`. */
  const pc = new Map<number, PhanCong[]>();
  for (const r of rows) {
    /* N219 A3 (mục 6, khuôn A2): em đã rời lớp của lượt → người giữ phần đó ở lớp đó lúc em rời (`phanCongCuaLuot`, cùng `suggestCaseOwner`); còn học → phân công lớp. */
    const roiLop = r.sid && r.lop_luot && r.lop_luot !== r.lop_hien_tai;
    if (!roiLop && r.class_id && !pc.has(r.class_id)) pc.set(r.class_id, phanCongLop(r.class_id));
    const ds = roiLop ? phanCongCuaLuot(r.lop_luot, r.sid) : r.class_id ? pc.get(r.class_id)! : null;
    const chu = ds ? chonChuCase(ds, r.category ?? null)?.user_id ?? null : null;
    if (chu === null) continue;
    /* Chỉ ghi lịch sử khi thật sự gán (người khác vừa gán cùng lúc → 0 dòng đổi, không lịch sử giả). */
    /* L1: chủ cũ đã nghỉ → gán đè đúng người cũ đó (người khác vừa đổi → 0 dòng); lịch sử ghi người cũ. */
    const cu = (r.owner_user_id ?? null) as number | null;
    if (cu === chu) continue;
    if (conn.prepare('UPDATE sos_cases SET owner_user_id = ?, updated_at = ? WHERE id = ? AND owner_user_id IS ?').run(chu, o.luc, r.id, cu).changes !== 1) continue;
    conn.prepare(`INSERT INTO sos_case_history (case_id, field, old_value, new_value, actor_user_id, created_at) VALUES (?, 'owner_user_id', ?, ?, ?, ?)`)
      .run(r.id, cu === null ? null : String(cu), String(chu), o.actorId, o.luc);
    if (o.nguon) writeAudit({ actorUserId: o.actorId, action: 'case.owner_assign', entityType: 'case', entityId: r.id, after: { ownerUserId: chu, _nguon: o.nguon } });
    if (o.nhan) congNhan(o.nhan, chu, 1, r.__pa);
    n += 1;
  }
  return n;
}

/**
 * Đợt 25b b10: Case chưa có người → mỗi người sẽ đứng tên mấy Case, PA nếu lưu phân công `sau` (KHÔNG ghi), cùng luật `ganChuCaseThieu`. Một câu đọc cho cả lô.
 * HV đã rời lớp của lượt: Case về người giữ lúc rời, không theo lần lưu này → không đếm.
 */
export function caseThieuSeVe(sau: ReadonlyMap<number, readonly SlotPhanCong[]>): Map<number, NhanViec> {
  const kq = new Map<number, NhanViec>(), ids = [...sau.keys()];
  if (!ids.length) return kq;
  const rows = db().prepare(`SELECT DISTINCT sc.id, sc.category, cur.class_id AS lop, ${PA_TRONG_SQL} FROM sos_cases sc ${NOI_CASE_MO}
    AND cur.class_id IN (${inHang(ids)}) AND (a.class_id IS NULL OR a.class_id = cur.class_id) AND ${KHONG_CHU_SQL}`).all(...ids) as { id: number; category: string | null; lop: number; __pa: number }[];
  if (!rows.length) return kq;
  const conVai = new Set((db().prepare(`SELECT DISTINCT c.id || '|' || ur.user_id AS k FROM classes c JOIN user_roles ur ON ur.status = 'active' AND (ur.branch_id IS NULL OR ur.branch_id = c.branch_id)
    WHERE c.id IN (${inHang(ids)}) AND ur.user_id IN (SELECT value FROM json_each(?))`).all(...ids, JSON.stringify([...sau.values()].flat().map((s) => s.userId))) as { k: string }[]).map((r) => r.k));   // E-3: như `phanCongLop`
  for (const r of rows) {
    const ds = sau.get(r.lop)!.filter((s) => conVai.has(`${r.lop}|${s.userId}`)).map((s) => ({ user_id: s.userId, skill: s.skill, is_core: s.isCore ? 1 : 0, ten: null }));
    const chu = chonChuCase(ds, r.category)?.user_id;
    if (chu === undefined) continue;
    congNhan(kq.get(r.lop) ?? kq.set(r.lop, new Map()).get(r.lop)!, chu, 1, r.__pa);
  }
  return kq;
}

/** N271 d: Case tạm đang mở của em đang học — lớp `?1` (null = mọi lớp) hoặc các em trong `theoEm`. */
const caseTamSql = (theoEm: string) => `SELECT sc.id, sc.category, sc.owner_user_id, cur.class_id AS lop
   FROM sos_cases sc LEFT JOIN assessment_attempts a ON a.id = sc.attempt_id
   JOIN students s ON s.id = COALESCE(sc.student_id, a.student_id) AND ${HV_DANG_HOC_SQL('s')}
   JOIN enrollments cur ON cur.student_id = s.id AND cur.status = 'active'
  WHERE sc.tam = 1 AND sc.status != 'done' AND (?1 IS NULL OR cur.class_id = ?1) ${theoEm}`;
/** Id Case tạm mở của em đang học lớp — `apDoiLop` chụp trước (Hoàn tác phân công trả lại người phụ trách cũ). */
export function caseTamCuaLop(classId: number): number[] {
  return (db().prepare(caseTamSql('')).all(classId) as any[]).map((r) => r.id as number);
}
/**
 * N271 d (chủ SP 18/12): người phụ trách Case TẠM = GV kỹ năng của LỚP EM ĐANG HỌC (`chonChuCase`: GV ô → GVCN), theo phân công hiện tại — đổi GV, em chuyển lớp,
 * migrate. Chủ cũ còn dạy đúng ô ở lớp đó (hoặc Head đã chọn người đang dạy ô đó) → giữ; lớp không ai → giữ. Lịch sử `sos_case_history`; không chuông (chưa là việc).
 */
export function chuCaseTamTheoLop(o: { classId?: number; studentIds?: readonly number[]; actorId: number | null; luc: string }): number {
  const conn = db();
  const theoEm = o.studentIds?.length ? `AND s.id IN (${o.studentIds.map(() => '?').join(',')})` : '';
  const rows = conn.prepare(caseTamSql(theoEm)).all(o.classId ?? null, ...(o.studentIds ?? [])) as any[];
  let n = 0;
  for (const r of rows) {
    const ds = phanCongLop(r.lop);
    const o_ = oCuaHangMuc(r.category);
    const conDay = ds.some((x) => x.user_id === r.owner_user_id && (o_.length ? !!x.skill && o_.includes(x.skill) : x.is_core === 1));
    const chu = conDay ? null : chonChuCase(ds, r.category ?? null)?.user_id ?? null;
    if (chu === null || chu === r.owner_user_id) continue;
    if (conn.prepare('UPDATE sos_cases SET owner_user_id = ?, updated_at = ? WHERE id = ? AND owner_user_id IS ?').run(chu, o.luc, r.id, r.owner_user_id).changes !== 1) continue;
    conn.prepare(`INSERT INTO sos_case_history (case_id, field, old_value, new_value, actor_user_id, created_at) VALUES (?, 'owner_user_id', ?, ?, ?, ?)`)
      .run(r.id, r.owner_user_id == null ? null : String(r.owner_user_id), String(chu), o.actorId, o.luc);
    n += 1;
  }
  return n;
}

/**
 * DON-LUONG K8 (ra-luong L50, Rulebook P03): em chuyển / xếp lớp → Case đang mở (không tạm) có chủ mà chủ KHÔNG dạy kỹ năng của Case ở lớp
 * đang học (Case không kỹ năng: không là GVCN lớp đó) → chủ mới theo luật tạo Case (`chonChuCase`: GV môn → GVCN lớp mới); lớp mới không ai →
 * giữ ở chủ cũ, không người nhận, tới khi lớp có người (32f, N465). Lịch sử + báo người nhận như "Đổi người…". PA Bổ trợ Giữa khoá không tự khép (giữ). Case đọc chung câu của `ganChuCaseThieu`;
 * một câu phân công mỗi lớp đích chỉ khi có Case có chủ (thường một). Không trả số (rà #2683: Case chỉ giữ không đổi chủ — không nơi gọi nào dùng số).
 */
function doiChuTheoLopMoi(rows: { id: number; topic: string | null; goc_programme_code: string | null; owner_user_id: number; full_name: string | null;
  con_day: number; moi_mon: number | null; moi_cn: number | null; cho: string | null; treo: number; chu_con_vai: number; chon_con: number | null }[], o: { actorId: number | null; luc: string; ngay?: string; nguoiNhan?: Record<number, number> | null }): void {
  const homNay = o.ngay ?? demoToday();   // ngày chuyển (PTA rà #2475), không có → hôm nay
  /* 43b (thay N140): Case sang chủ theo lớp mới đúng ngày chuyển (`thang`); lớp chưa ai nhận → ở GV cũ tới khi lớp có người. Case treo từ trước 43b mà HV vẫn ở lớp đó
     (`treo`: Tạm dừng rồi quay lại) chạy nốt luật cũ (N325). */
  const thang = (r: (typeof rows)[number]) => (r.treo ? {} : { thang: 1 as const });
  const moi = (r: (typeof rows)[number]) => r.moi_mon ?? r.moi_cn;
  /* HV hai ghi danh: một lớp có người là đủ, không tính "lớp chưa có GV" của lớp kia. */
  const coNguoi = new Set(rows.filter((r) => r.con_day || moi(r) != null).map((r) => r.id));
  const ds = rows.filter((r) => !r.con_day && moi(r) != null && moi(r) !== r.owner_user_id);
  const chua = [...new Map(rows.filter((r) => !coNguoi.has(r.id)).map((r) => [r.id, r])).values()];
  /* Đợt 34: đổi lớp lúc Case đang chờ bàn giao → người hẹn trước không dạy lớp đang học thì bỏ, chọn theo lớp đang học; chủ lại dạy lớp đang học
     (hoặc là GVCN mà lớp không có GV môn của Case) → người nhận = chủ = bỏ dòng giữ. */
  const ve = rows.filter((r) => r.cho && (moi(r) === r.owner_user_id || (r.con_day && r.chu_con_vai)) && !ds.some((x) => x.id === r.id));
  giuVaTha([...ds.map((r) => ({ caseId: r.id, nguoiCu: r.owner_user_id, moc: homNay, nguoiMoi: o.nguoiNhan?.[r.id] ?? r.chon_con, ...thang(r) })),
    ...ve.map((r) => ({ caseId: r.id, nguoiCu: r.owner_user_id, moc: homNay, nguoiMoi: r.owner_user_id, ...thang(r) })),
    ...chua.map((r) => ({ caseId: r.id, nguoiCu: r.owner_user_id, moc: homNay, nguoiMoi: o.nguoiNhan?.[r.id] ?? null, ...thang(r) }))], o.actorId, o.luc);
  goChuongNhanCu([...chua, ...[...ds, ...ve].filter((r) => r.cho === 'cho_nhan')].map((r) => r.id));
}

/**
 * K8 trong cùng câu đọc Case (không thêm lượt — thi hành lệnh chuyển lớp gọi theo từng em): chủ còn dạy kỹ năng Case ở lớp đang học (`con_day`;
 * Case không kỹ năng → chủ là GVCN), GV môn đầu tiên (`moi_mon`, W1 / W2 nhận ô Writing chung), GVCN (`moi_cn`), người còn vai ở chi nhánh lớp — cùng luật `chonChuCase` + `phanCongLop`.
 */
const CON_VAI_LOP_SQL = `EXISTS (SELECT 1 FROM user_roles ur WHERE ur.user_id = t.user_id AND ur.status = 'active' AND (ur.branch_id IS NULL OR ur.branch_id = (SELECT c_v.branch_id FROM classes c_v WHERE c_v.id = t.class_id)))`;
const MOI_MON_SQL = `(SELECT t.user_id FROM teacher_assignments t WHERE t.class_id = cur.class_id AND t.status = 'active' AND ${O_CUA_HANG_MUC_SQL('t.skill', 'sc.category')} AND ${CON_VAI_LOP_SQL} ORDER BY t.skill = 'writing', t.id LIMIT 1)`;
/* `chon_con` (Đợt 34): người hẹn trước còn dạy lớp đang học thì giữ, trừ khi lớp có GV đúng môn khác mà người đó do máy chọn theo lớp trước.
   ponytail: bảng không ghi ai chọn — "máy chọn" = từng dạy môn của Case hoặc làm GVCN ở lớp khác của HV; cần phân biệt chắc chắn thì thêm cột. */
const CHU_THEO_LOP_SQL = `EXISTS (SELECT 1 FROM teacher_assignments t WHERE t.class_id = cur.class_id AND t.status = 'active' AND t.user_id = sc.owner_user_id
      AND (CASE WHEN ${CO_KY_NANG_HANG_MUC_SQL('sc.category')} THEN ${O_CUA_HANG_MUC_SQL('t.skill', 'sc.category')} ELSE t.is_core = 1 END)) AS con_day,
    ${MOI_MON_SQL} AS moi_mon,
    (SELECT t.user_id FROM teacher_assignments t WHERE t.class_id = cur.class_id AND t.status = 'active' AND t.is_core = 1 AND ${CON_VAI_LOP_SQL} ORDER BY t.id LIMIT 1) AS moi_cn,
    (SELECT h.loai FROM viec_han_lan h WHERE h.loai IN ('cho_chuyen', 'cho_nhan') AND h.viec_id = sc.id) AS cho,
    EXISTS (SELECT 1 FROM viec_han_lan h WHERE h.loai IN ('cho_chuyen', 'cho_nhan') AND h.viec_id = sc.id AND h.mac_dinh = 0 AND h.ngay >= substr(cur.started_at, 1, 10)) AS treo,
    EXISTS (SELECT 1 FROM teacher_assignments t WHERE t.class_id = cur.class_id AND t.status = 'active' AND t.user_id = sc.owner_user_id AND ${CON_VAI_LOP_SQL}) AS chu_con_vai,
    (SELECT h.nguoi_moi FROM viec_han_lan h JOIN teacher_assignments t ON t.user_id = h.nguoi_moi AND t.class_id = cur.class_id AND t.status = 'active' AND ${CON_VAI_LOP_SQL}
      WHERE h.loai = 'cho_chuyen' AND h.viec_id = sc.id AND (${O_CUA_HANG_MUC_SQL('t.skill', 'sc.category')} OR ${MOI_MON_SQL} IS NULL
        OR NOT EXISTS (SELECT 1 FROM enrollments e_c JOIN teacher_assignments t_c ON t_c.class_id = e_c.class_id AND t_c.user_id = h.nguoi_moi
          WHERE e_c.student_id = s.id AND e_c.class_id != cur.class_id AND (t_c.is_core = 1 OR ${O_CUA_HANG_MUC_SQL('t_c.skill', 'sc.category')}))) LIMIT 1) AS chon_con`;

/** K1-05: lớp có môn của Case mà chưa ai dạy môn đó → gốc là phân công. Bí danh `sc`, `a`, `cur` — dùng chung với `napCaseMo` (Công việc). */
export const COT_THIEU_GV_MON = `EXISTS (SELECT 1 FROM class_skills cs WHERE cs.class_id = COALESCE(a.class_id, cur.class_id) AND cs.skill = sc.category)
              AND NOT EXISTS (SELECT 1 FROM teacher_assignments ta WHERE ta.class_id = COALESCE(a.class_id, cur.class_id)
                                AND ta.status = 'active' AND ta.skill = sc.category)`;
export const COT_THIEU_GVCN = `NOT EXISTS (SELECT 1 FROM teacher_assignments ta WHERE ta.class_id = COALESCE(a.class_id, cur.class_id) AND ta.status = 'active' AND ta.is_core = 1)`;

/**
 * CV-LOI: CASE CHƯA CÓ NGƯỜI PHỤ TRÁCH mà người xem phải xử lý — MỘT nguồn cho dòng việc Công việc (`no_owner`) và số Tổng quan
 * (`case-chua-co-nguoi-phu-trach`): cùng tập, cùng quyền (lớp: `class.assign`; em không có lớp: `case.approve`), cùng lọc (em đang học, Case không tạm).
 * `thieu`: `gv-mon` (lớp có môn mà chưa ai dạy — panel Phân công môn đó) · `gvcn` (lớp chưa có GVCN) · `chon` (dự phòng: lớp đủ người mà Case vẫn
 * trống — dữ liệu cũ, hoặc em không có lớp — mở hồ sơ em). `coSan`: dòng đã đọc cùng câu Case mở của Công việc (TL-VIEC, `napCaseMo`).
 */
export function caseChuaCoNguoi(p: Principal, branchId?: number | null, coSan?: readonly any[]) {
  const rows = coSan ?? db().prepare(
    `SELECT sc.id, sc.summary, sc.origin_kind, sc.sos_level, sc.urgency, sc.topic, sc.category,
            sc.detected_at, sc.created_at, sc.attempt_id,
            COALESCE(sc.student_id, a.student_id) AS eff_student_id,
            COALESCE(a.class_id, cur.class_id) AS eff_class_id,
            COALESCE(ac.branch_id, cc.branch_id, s.branch_id) AS eff_branch_id,
            COALESCE(ac.code, cc.code) AS class_code,
            s.full_name, a.attempt_no, a.kind AS attempt_kind,
            ${COT_THIEU_GV_MON} AS thieu_gv_mon,
            ${COT_THIEU_GVCN} AS thieu_gvcn
       FROM sos_cases sc
       LEFT JOIN assessment_attempts a ON a.id = sc.attempt_id
       JOIN students s ON s.id = COALESCE(sc.student_id, a.student_id) AND ${HV_DANG_HOC_SQL('s')}
       LEFT JOIN enrollments cur ON cur.student_id = s.id AND cur.status = 'active'
       LEFT JOIN classes ac ON ac.id = a.class_id
       LEFT JOIN classes cc ON cc.id = cur.class_id
      WHERE sc.status != 'done' AND ${KHONG_CHU_SQL} AND sc.tam = 0 AND NOT ${CASE_SAU_THI_SQL('sc', 's.id')}`,   /* N46: như `napCaseMo` của Công việc */
  ).all() as any[];
  napTruocPhamVi(rows.map((r) => r.eff_student_id));
  return rows.filter((c) => (!branchId || c.eff_branch_id === branchId) && (c.eff_class_id
    ? can(p, PERMISSIONS.CLASS_ASSIGN, { classId: c.eff_class_id })
    : can(p, PERMISSIONS.CASE_APPROVE, { studentId: c.eff_student_id })))
    .map((c) => ({
      ...c,
      thieu: (c.eff_class_id && c.thieu_gv_mon ? 'gv-mon' : c.eff_class_id && c.thieu_gvcn ? 'gvcn' : 'chon') as 'gv-mon' | 'gvcn' | 'chon',
      mon: c.eff_class_id && c.thieu_gv_mon ? kyNangHangMuc(c.category) : null,
    }));
}

/* ================= R1-NO-CU (đặc tả 27/10 mục 4.5, D17) — ĐỔI NGƯỜI PHỤ TRÁCH CASE ================= */

type CaseDoiChu = { id: number; status: string; tam: number; owner_user_id: number | null; category: string | null; topic: string | null;
  goc_programme_code: string | null; student_id: number; full_name: string | null; class_id: number | null;
  /** N154: lớp phát sinh Case + ngày tạo — ứng viên "trước" (GV lớp cũ còn dạy lúc / sau khi Case mở). */ goc_class_id: number | null; created_at: string | null };
/** Case + lớp HIỆN TẠI của em (`activeClassOf`: ghi danh đang học mới nhất — em chuyển lớp thì quyền theo lớp mới). */
function caseDoiChu(caseId: number): CaseDoiChu | undefined {
  const c = db().prepare(
    `SELECT sc.id, sc.status, sc.tam, sc.owner_user_id, sc.category, sc.topic, sc.goc_programme_code, sc.goc_class_id, sc.created_at, s.id AS student_id, s.full_name
       FROM sos_cases sc LEFT JOIN assessment_attempts a ON a.id = sc.attempt_id
       JOIN students s ON s.id = COALESCE(sc.student_id, a.student_id)
      WHERE sc.id = ?`,
  ).get(caseId) as Omit<CaseDoiChu, 'class_id'> | undefined;
  return c && { ...c, class_id: activeClassOf(c.student_id) };
}

/**
 * N154 (chủ SP 08/12, sửa D17): ứng viên = GV phụ trách HV đó TRƯỚC và SAU — GV dạy đúng kỹ năng của Case + GVCN ở LỚP PHÁT SINH Case (`goc_class_id`, kể cả
 * phân công đã kết thúc nhưng còn hiệu lực lúc / sau khi Case mở — N140: GV cũ giữ Case tới hết kỳ) và ở LỚP ĐANG HỌC (phân công đang chạy). Mỗi người một lần;
 * chỉ người còn vai ở chi nhánh lớp (E-3). Môn gộp hai chiều: Case L+S / R+W ← GV môn tách; Case môn tách ← GV môn gộp chứa nó (W1 / W2 → cả GV "W" và "R+W").
 */
function ungVienCua(c: CaseDoiChu) {
  const skill = kyNangHangMuc(c.category ?? categoryOf(c.topic));
  const tach = skill === 'writing1' || skill === 'writing2' ? [skill, 'writing'] : skill ? [skill] : [];
  const gopChua = Object.keys(MON_GOP).filter((g) => MON_GOP[g].some((k) => tach.includes(k)));
  const kyNang = new Set([...tach, ...(skill ? MON_GOP[skill] ?? [] : []), ...gopChua]);
  const ds = new Map<number, { id: number; ten: string | null }>();
  const goc = c.goc_class_id && c.goc_class_id !== c.class_id ? phanCongLopTu(c.goc_class_id, ngayTheoGioVN(c.created_at) ?? '') : [];
  for (const r of [...goc, ...(c.class_id ? phanCongLop(c.class_id) : [])]) if (r.is_core === 1 || kyNang.has(r.skill ?? '')) ds.set(r.user_id, { id: r.user_id, ten: r.ten });
  return [...ds.values()];
}
/** N154: phân công của lớp gốc còn hiệu lực từ ngày `tu` (đang chạy, hoặc kết thúc từ ngày đó trở đi) — người còn hoạt động + còn vai ở chi nhánh lớp. Một câu. */
const phanCongLopTu = (classId: number, tu: string) => db().prepare(
  `SELECT ta.user_id, ta.skill, ta.is_core, u.full_name AS ten FROM teacher_assignments ta JOIN users u ON u.id = ta.user_id AND u.status = 'active' AND u.deleted_at IS NULL
     JOIN classes c ON c.id = ta.class_id
    WHERE ta.class_id = ? AND (ta.status = 'active' OR ta.effective_to IS NULL OR ta.effective_to >= ?)
      AND EXISTS (SELECT 1 FROM user_roles ur WHERE ur.user_id = ta.user_id AND ur.status = 'active' AND (ur.branch_id IS NULL OR ur.branch_id = c.branch_id))
    ORDER BY ta.id`,
).all(classId, tu) as PhanCong[];

/** N154 (chủ SP 08/12, sửa D17): CHỈ Head (GĐCN mang vai Head — VAI-0) / Quản trị của chi nhánh HV — bỏ GVCN, bỏ quyền cấp lẻ `class.assign` / `class.edit`. */
const VAI_DOI_CHU: ReadonlySet<string> = new Set(['manager', 'system_admin']);
function duocDoi(p: Principal, c: Pick<CaseDoiChu, 'student_id'>) {
  const chiHead: Principal = { ...p, roleKeys: p.roleKeys.filter((k) => VAI_DOI_CHU.has(k)), grants: p.grants.filter((g) => VAI_DOI_CHU.has(g.roleKey)), assignments: [] };
  return can(chiHead, PERMISSIONS.CASE_APPROVE, { studentId: c.student_id });
}

export function ungVienChuCase(caseId: number) {
  const c = caseDoiChu(caseId);
  return c ? ungVienCua(c) : [];
}
export function duocDoiChuCase(p: Principal, caseId: number): boolean {
  const c = caseDoiChu(caseId);
  return !!c && duocDoi(p, c);
}
/**
 * Chi tiết Case (`doiChu`): nút "Đổi người…" hiện khi có quyền (N287 ③, PR-83: chọn được BẤT KÌ AI còn làm việc qua `/ref/nguoi`).
 * `ungVien` = GV phụ trách HV (lên đầu ô chọn), `branchId` = chi nhánh của HV (xếp thứ tự) — chỉ trả cho người đổi được.
 */
export function doiChuCua(p: Principal, caseId: number) {
  const c = caseDoiChu(caseId);
  /* N154: quyền (không câu) trước — người không phải Head không tốn câu đọc phân công. */
  const duoc = !!c && duocDoi(p, c);   // N271 e: Case tạm đổi được
  if (!duoc) return { duoc, ungVien: [], branchId: null };
  const cn = (db().prepare(`SELECT ${CN_EM('?')} AS cn`).get(c.student_id, c.student_id) as { cn: number | null } | undefined)?.cn ?? null;
  return { duoc, ungVien: ungVienCua(c), branchId: cn };
}

/**
 * Đổi người phụ trách (cả khi Case đã có người). `ownerCu` = người phụ trách lúc mở hộp — người khác vừa đổi thì 409, không ghi đè.
 * Một dòng `sos_case_history` (người đổi) + nhật ký `case.owner_change` + thông báo giao Case cho người mới; người thực hiện PA giữ nguyên.
 */
export function doiChuCase(p: Principal, caseId: number, body: { ownerId?: unknown; ownerCu?: unknown }) {
  return tx(() => {
    /* D7: đổi người cũng phải xem được Case (cùng cổng `GET /cases/:id`). D11: dùng lại dòng Case `kiemXemCase` đã đọc (lớp hiện tại của em trước). */
    const { c: lc } = kiemXemCase(p, caseId);
    const c: CaseDoiChu = { ...lc, student_id: lc.eff_student_id, class_id: lc.current_class_id ?? null,
      full_name: (db().prepare('SELECT full_name FROM students WHERE id = ?').get(lc.eff_student_id) as any)?.full_name ?? null };
    if (!duocDoi(p, c)) throw loi(403, 'Chỉ Head đổi được người phụ trách Case.');
    /* PR-24 (K11-03): quyền trước đầu vào — người ngoài nhận 403, không phải 400. */
    const ownerId = Number(body?.ownerId);
    if (!Number.isInteger(ownerId) || ownerId <= 0) throw loi(400, 'Chọn người phụ trách.');
    if (body.ownerCu === undefined || (body.ownerCu !== null && !Number.isInteger(body.ownerCu))) throw loi(400, 'Thiếu người phụ trách hiện tại — tải lại.');
    const ownerCu = body.ownerCu as number | null;
    /* RKC-2b (PTA 07/11 "không chặn ở bất kỳ đâu"): Case đã đóng đổi người phụ trách thẳng được — lịch sử `sos_case_history` + nhật ký; web Hoàn tác = đổi lại người cũ. */
    if (c.owner_user_id !== ownerCu) throw loi(409, 'Người phụ trách vừa đổi — tải lại.');
    if (ownerId === ownerCu) throw loi(400, 'Người này đang phụ trách Case.');
    /* N287 ③ (PR-83): bất kì ai còn làm việc — người ngoài lớp / chi nhánh làm được ĐÚNG Case này (cổng Case nhận người phụ trách). */
    if (!conLam(ownerId)) throw loi(400, 'Người này không còn làm việc — chọn người khác.');
    const moi = db().prepare('SELECT full_name AS ten FROM users WHERE id = ?').get(ownerId) as { ten: string | null };
    const conn = db();
    chotTruocDoiNguoi({ caseIds: [caseId] });   // XM-2 N142: việc đã xong của Case giữ người lúc xong
    if (conn.prepare('UPDATE sos_cases SET owner_user_id = ?, updated_at = ? WHERE id = ? AND owner_user_id IS ?').run(ownerId, nowIso(), caseId, ownerCu).changes !== 1) {
      throw loi(409, 'Người phụ trách vừa đổi — tải lại.');
    }
    conn.prepare(`INSERT INTO sos_case_history (case_id, field, old_value, new_value, actor_user_id, created_at) VALUES (?, 'owner_user_id', ?, ?, ?, ?)`)
      .run(caseId, ownerCu === null ? null : String(ownerCu), String(ownerId), p.userId, nowIso());
    writeAudit({ actorUserId: p.userId, action: 'case.owner_change', entityType: 'sos_case', entityId: caseId,
      entityLabel: `${c.full_name ?? ''} · ${moi.ten ?? ''}`, before: { ownerUserId: ownerCu }, after: { ownerUserId: ownerId } });
    if (ownerId !== p.userId && !c.tam) {   // N271: Case tạm chưa là việc — không chuông
      notify({ nhom: 'viec', userId: ownerId, kind: 'case_giao', title: `Phụ trách Case ${c.topic ? caseTopicLabel(c.topic, c.goc_programme_code) : ''} · ${c.full_name ?? ''}`,
        entityType: 'sos_case', entityId: caseId, dedupKey: `case_giao:${caseId}` });
    }
    return { ownerUserId: ownerId };
  });
}

/* ================= PC-GV-A (đặc tả 30/10 mục 2b) — ĐỔI GV: VIỆC ĐANG MỞ CỦA GV CŨ CHUYỂN SANG GV MỚI ================= */

/** Case mở (không tạm) của em đang học. */
const NOI_CASE_MO = `LEFT JOIN assessment_attempts a ON a.id = sc.attempt_id
  JOIN students s ON s.id = COALESCE(sc.student_id, a.student_id) AND ${HV_DANG_HOC_SQL('s')}
  LEFT JOIN enrollments cur ON cur.student_id = s.id AND cur.status = 'active'
  WHERE sc.status != 'done' AND sc.tam = 0`;
/**
 * 43b-2: lớp của Case khi đổi GV. Case đã có chủ theo lớp HV ĐANG HỌC (như `LOP_CUA_CASE`), không thì HV đã chuyển lớp mà Case sinh từ Test ở lớp cũ bị bỏ sót.
 * Case chưa có người (`ganChuCaseThieu`) và Case đang treo (N325) giữ lớp của lượt trước.
 */
const LOP_DOI_GV = `CASE WHEN a.class_id != cur.class_id AND (${KHONG_CHU_SQL} OR EXISTS (SELECT 1 FROM viec_han_lan h_t WHERE h_t.loai IN ('cho_chuyen', 'cho_khep', 'cho_nhan') AND h_t.viec_id = sc.id))
  THEN a.class_id ELSE COALESCE(cur.class_id, a.class_id) END`;
const NOI_CASE_LOP = `${NOI_CASE_MO} AND ${LOP_DOI_GV} = ?`;
const CASE_MO_CUA_LOP = `FROM sos_cases sc ${NOI_CASE_LOP}`;

/** Id Case mở CHƯA có người phụ trách của lớp — tập `ganChuCaseThieu` có thể gán (chụp trước để Hoàn tác). */
export function caseThieuChuLop(classId: number): number[] {
  return [...new Set((db().prepare(`SELECT sc.id ${CASE_MO_CUA_LOP} AND ${KHONG_CHU_SQL}`).all(classId) as any[]).map((r) => r.id as number))];
}

/**
 * LƯU NHIỀU LỚP: đọc MỘT lần cho cả lô thứ `chonViecChuyen` / `caseThieuChuLop` / ảnh chụp Hoàn tác đọc từng lớp — Case mở (không tạm) của các lớp
 * mà chưa có chủ hoặc chủ là một trong `nguoiCu`, và PA `planned | started` của các GV đó. Dòng đủ cột (`rowid AS __r, *`) để chụp `ghi_dao` không đọc lại;
 * `__cid` = lớp, `__cat` = hạng mục Case của PA (bỏ khi chụp — `bo`). Cùng điều kiện lớp / em đang học với các câu từng lớp.
 */
export type ViecLop = { cases: any[]; pas: any[];
  /** PR-08 (B3-01): Case đang giữ / chờ nhận mà NGƯỜI NHẬN (`__nhan`) là một trong `nguoiCu` — đổi tiếp ô đó thì người nhận theo người mới. */ giuNhan?: any[];
  /** 43b: Case sang thẳng đang chờ lớp HV ĐANG HỌC có người (`choGvSql`). */ cho?: any[] };
/** 43b: Case đang chờ lớp có GV (dòng cờ sang thẳng, chưa ai nhận) — theo lớp HV đang học, không theo lớp của lượt. */
const choGvSql = (lop: string) => `SELECT sc.rowid AS __r, sc.*, cur.class_id AS __cid, h.mac_dinh AS __co, ${PA_TRONG_SQL} FROM viec_han_lan h JOIN sos_cases sc ON sc.id = h.viec_id ${NOI_CASE_MO}
  AND h.loai = 'cho_chuyen' AND h.mac_dinh > 0 AND h.nguoi_moi IS NULL AND cur.class_id IN (${lop}) ORDER BY sc.id`;
export function docViecLo(classIds: readonly number[], nguoiCu: readonly number[]): Map<number, ViecLop> {
  const conn = db();
  const kq = new Map<number, ViecLop>(classIds.map((id) => [id, { cases: [], pas: [] }]));
  const lop = inHang(classIds), ph = inHang(nguoiCu);
  const cid = LOP_DOI_GV;
  const da = new Set<string>();
  for (const r of conn.prepare(
    `SELECT sc.rowid AS __r, sc.*, ${cid} AS __cid, ${KHONG_CHU_SQL} AS __khong_chu, ${PA_TRONG_SQL} FROM sos_cases sc ${NOI_CASE_MO} AND ${cid} IN (${lop})
        AND (${KHONG_CHU_SQL}${nguoiCu.length ? ` OR sc.owner_user_id IN (${ph})` : ''}) ORDER BY sc.id`,
  ).all(...classIds, ...nguoiCu) as any[]) {
    if (!da.has(`${r.id}|${r.__cid}`)) { da.add(`${r.id}|${r.__cid}`); kq.get(r.__cid)?.cases.push(r); }
  }
  for (const r of conn.prepare(choGvSql(lop)).all(...classIds) as any[]) { const v = kq.get(r.__cid); if (v) (v.cho ??= []).push(r); }
  da.clear();
  if (nguoiCu.length) {
    for (const r of conn.prepare(
      `SELECT iv.rowid AS __r, iv.*, sc.category AS __cat, ${cid} AS __cid FROM case_interventions iv JOIN sos_cases sc ON sc.id = iv.case_id
         ${NOI_CASE_MO} AND ${cid} IN (${lop}) AND iv.status IN ('planned', 'started') AND iv.performer_user_id IN (${ph}) ORDER BY iv.id`,
    ).all(...classIds, ...nguoiCu) as any[]) {
      if (!da.has(`${r.id}|${r.__cid}`)) { da.add(`${r.id}|${r.__cid}`); kq.get(r.__cid)?.pas.push(r); }
    }
    da.clear();
    for (const r of conn.prepare(
      `SELECT sc.rowid AS __r, sc.*, ${cid} AS __cid, h.nguoi_moi AS __nhan, ${PA_TRONG_SQL} FROM sos_cases sc JOIN viec_han_lan h ON h.viec_id = sc.id AND h.loai IN ${LOAI_CHO_SQL}
         AND h.nguoi_moi IN (${ph}) ${NOI_CASE_MO} AND ${cid} IN (${lop}) ORDER BY sc.id`,
    ).all(...nguoiCu, ...classIds) as any[]) {
      if (!da.has(`${r.id}|${r.__cid}`)) { da.add(`${r.id}|${r.__cid}`); const v = kq.get(r.__cid); if (v) (v.giuNhan ??= []).push(r); }
    }
  }
  return kq;
}
/** Dòng đọc ở `docViecLo` → dạng `rowid AS __r, *` của bảng (bỏ cột phụ `__…`). */
export const boCotPhu = (r: Record<string, unknown>) => Object.fromEntries(Object.entries(r).filter(([k]) => k !== '__cid' && k !== '__cat' && k !== '__khong_chu' && k !== '__nhan' && k !== '__co' && k !== '__pa'));

/**
 * Case / PA SẼ chuyển khi đổi người (KHÔNG ghi) — dùng chung cho xem trước hộp Lưu và lúc áp. Chỉ cặp có người giao + người nhận khác nhau; ô vừa để trống (43b): Case của
 * người cũ chờ người kế ở ô đó (`giu` không người nhận), PA riêng ở nguyên.
 * Case mở `owner = GV cũ` thuộc ô (`caseThuocO`; ô môn ưu tiên trước ô GVCN); PA `planned | started` GV cũ thực hiện, Case thuộc lớp + ô.
 * PTA 30/10: PA của GV cũ trên Case KHÔNG kỹ năng mà GV cũ không còn dạy lớp (không môn, không GVCN) → GVCN sau đổi (khoá `GVCN_LOP`).
 * `conDay(u)` = kỹ năng u CÒN dạy ở lớp sau đổi. Hai câu đọc cho cả lớp.
 */
export const GVCN_LOP = '_gvcn';
/** Id Case / PA sẽ chuyển + người cũ đã đọc (`c{id}` / `p{id}`) — lúc áp dùng lại, không đọc lại từng dòng. */
export type ViecChuyen = { caseIds: number[]; paIds: number[]; cu: Map<string, { u: number; caseId?: number }>;
  /** 43b (thay N140): Case của GV cũ ở ô đổi — lúc áp đi `giuVaTha` với cờ `thang`: tới mốc là sang người nhận của ô; ô để trống thì chờ người kế. */
  giu?: { caseId: number; u: number; moc: string; nguoiMoi: number | null; thang: 1 | 2; /** PA sẽ đi theo Case sang người nhận (`giaoCaseLo`). */ soPa?: number }[] };
/** Case / PA người nhận của ô sẽ đứng tên nhờ các Case ở `giu` (Case về lại chính chủ — sửa nhầm — không tính): hộp Lưu, tin nhận lớp, nhật ký cùng một số. */
export const soSang = (giu: ViecChuyen['giu'] = []) => { const ds = giu.filter((x) => x.nguoiMoi !== null && x.nguoiMoi !== x.u); return { soCase: ds.length, soPa: ds.reduce((n, x) => n + (x.soPa ?? 0), 0) }; };
/** Ô mà người cũ thôi dạy: có người nhận, hoặc để trống. */
export const roiO = (d: DoiO) => d.nguoiCu !== null && d.nguoiCu !== d.nguoiMoi;
export function chonViecChuyen(classId: number, ct: string | null, doi: readonly DoiO[], conDay: (userId: number) => ReadonlySet<string>,
  gvcnSau: number | null = null,
  /** Lưu nhiều lớp: Case / PA của lớp đã đọc sẵn (`docViecLo`) — không đọc lại. */
  san?: ViecLop,
  /** Mốc đổi (hiệu lực). */
  moc = demoToday()): Map<string, ViecChuyen> {
  const roi = doi.filter(roiO), cap = roi.filter(laCapBanGiao), vao = doi.filter((d) => d.nguoiMoi !== null && d.nguoiMoi !== d.nguoiCu);
  const m = new Map<string, ViecChuyen>([...roi, ...vao].map((d) => [d.khoa, { caseIds: [], paIds: [], cu: new Map() }]));
  if (!m.size) return m;
  const cuRoi = [...new Set(roi.map((d) => d.nguoiCu!))], cu = [...new Set(cap.map((d) => d.nguoiCu!))];
  const ph = cu.map(() => '?').join(',');
  const theoO = (u: number, category: string | null, ds: readonly DoiO[] = cap) => {
    const skill = kyNangHangMuc(category);
    const hop = (d: DoiO) => d.nguoiCu === u && caseThuocO(ct, d.khoa, conDay(u), skill);
    return ds.find((d) => d.khoa !== 'gvcn' && hop(d)) ?? ds.find((d) => d.khoa === 'gvcn' && hop(d));
  };
  const conn = db();
  const da = new Set<number>(), paTrong = new Map<number, number>();   // Case → số PA để trống người thực hiện
  /* 43b: ô vừa có người → Case đang chờ lớp có GV sang người đó ngay trong lần lưu này (lượt quét chỉ còn lo vai trả lại, lớp mới tạo) — Hoàn tác lưu trả cả Case. */
  for (const r of vao.length ? (san ? san.cho ?? [] : conn.prepare(choGvSql('?')).all(classId) as any[]) : []) {
    const skill = kyNangHangMuc(r.category);
    const d = !da.has(r.id) && (vao.find((x) => x.khoa !== 'gvcn' && caseThuocO(ct, x.khoa, new Set(), skill)) ?? (r.__co === 1 ? vao.find((x) => x.khoa === 'gvcn') : undefined));
    if (!d || r.owner_user_id == null) continue;
    da.add(r.id); paTrong.set(r.id, r.__pa);
    (m.get(d.khoa)!.giu ??= []).push({ caseId: r.id, u: r.owner_user_id, moc, nguoiMoi: d.nguoiMoi, thang: 1 });
  }
  const dongCase = !roi.length ? [] : san ? san.cases.filter((r) => cuRoi.includes(r.owner_user_id)).map((r) => ({ id: r.id, u: r.owner_user_id, category: r.category, __pa: r.__pa }))
    : conn.prepare(`SELECT sc.id, sc.owner_user_id AS u, sc.category, ${PA_TRONG_SQL} ${CASE_MO_CUA_LOP} AND sc.owner_user_id IN (${inHang(cuRoi)}) ORDER BY sc.id`).all(classId, ...cuRoi) as any[];
  const giuCase = new Set<number>(da);
  const ve = dongCase.flatMap((r) => { const d = !da.has(r.id) && theoO(r.u, r.category, roi); if (!d) return []; da.add(r.id); return [{ r, d }]; });
  /* 43b (thay N140 PR-A2): MỌI Case của GV cũ ở ô đổi đi `giuVaTha` — tới mốc là sang người nhận của ô. Ô môn để trống: chỉ chờ GV đúng môn (cờ 2). */
  for (const { r, d } of ve) {
    const v = m.get(d.khoa)!;
    (v.giu ??= []).push({ caseId: r.id, u: r.u, moc, nguoiMoi: d.nguoiMoi, thang: d.nguoiMoi === null && d.khoa !== 'gvcn' ? 2 : 1 });
    giuCase.add(r.id); paTrong.set(r.id, r.__pa);
  }
  /* PR-08 (rà 16/12 B3-01): Case của người KHÁC đang giữ / chờ nhận mà người nhận là GV cũ của ô → theo người nhận mới (người nhận = chủ thì `banGiaoCaseCho` bỏ dòng giữ). Chỉ cặp có người nhận — B → Chưa có giữ người nhận B. */
  const dongNhan = !cap.length ? [] : san ? (san.giuNhan ?? []).filter((r) => cu.includes(r.__nhan)).map((r) => ({ id: r.id, chu: r.owner_user_id, u: r.__nhan, category: r.category, __pa: r.__pa }))
    : conn.prepare(`SELECT sc.id, sc.owner_user_id AS chu, h.nguoi_moi AS u, sc.category, ${PA_TRONG_SQL} FROM sos_cases sc JOIN viec_han_lan h ON h.viec_id = sc.id AND h.loai IN ${LOAI_CHO_SQL}
        AND h.nguoi_moi IN (${ph}) ${NOI_CASE_LOP} ORDER BY sc.id`).all(...cu, classId) as any[];
  for (const r of dongNhan) {
    const d = !da.has(r.id) && r.chu != null && theoO(r.u, r.category);
    if (!d) continue;
    da.add(r.id);
    const v = m.get(d.khoa)!;
    (v.giu ??= []).push({ caseId: r.id, u: r.chu, moc, nguoiMoi: d.nguoiMoi, thang: 1 });
    giuCase.add(r.id); paTrong.set(r.id, r.__pa);
  }
  da.clear();
  const roiLop = (u: number) => gvcnSau !== null && gvcnSau !== u && conDay(u).size === 0;
  const dongPa = !cap.length ? [] : san ? san.pas.filter((r) => cu.includes(r.performer_user_id)).map((r) => ({ id: r.id, case_id: r.case_id, u: r.performer_user_id, kind: r.kind, category: r.__cat }))
    : conn.prepare(
      `SELECT iv.id, iv.case_id, iv.performer_user_id AS u, iv.kind, sc.category FROM case_interventions iv JOIN sos_cases sc ON sc.id = iv.case_id
         ${NOI_CASE_LOP} AND iv.status IN ('planned', 'started') AND iv.performer_user_id IN (${ph}) ORDER BY iv.id`,
    ).all(classId, ...cu) as any[];
  for (const r of dongPa) {
    if (da.has(r.id) || giuCase.has(r.case_id)) continue;   // N140: PA của Case giữ đi theo Case lúc thả
    da.add(r.id);
    const d = theoO(r.u, r.category);
    const khoa = d ? d.khoa : !kyNangHangMuc(r.category) && roiLop(r.u) ? GVCN_LOP : null;
    if (!khoa) continue;
    if (!m.has(khoa)) m.set(khoa, { caseIds: [], paIds: [], cu: new Map() });
    m.get(khoa)!.paIds.push(r.id);
    m.get(khoa)!.cu.set(`p${r.id}`, { u: r.u, caseId: r.case_id });
  }
  /* 43b: PA đi theo Case — đếm từ câu PA vừa đọc; Case mà chủ không phải GV cũ của ô (chờ lớp có GV, treo từ trước) đọc thêm một câu. */
  const giu = [...m.values()].flatMap((v) => v.giu ?? []).filter((x) => x.nguoiMoi !== null && x.nguoiMoi !== x.u);
  const ngoai = giu.filter((x) => !cu.includes(x.u)).map((x) => x.caseId);
  const paTheo = [...new Map([...dongPa, ...(ngoai.length ? conn.prepare(`SELECT id, case_id, performer_user_id AS u, kind FROM case_interventions
    WHERE case_id IN (${inHang(ngoai)}) AND status IN ('planned', 'started')`).all(...ngoai) as any[] : [])].map((r) => [r.id, r])).values()].filter((r) => !PA_KHONG_THEO_CHU.has(r.kind));
  for (const x of giu) x.soPa = paTheo.filter((r) => r.case_id === x.caseId && r.u === x.u).length + (paTrong.get(x.caseId) ?? 0);
  return m;
}

/**
 * ÁP chuyển việc (TRONG tx của lần đổi): Case → người phụ trách mới + `sos_case_history` (owner_user_id); PA → người thực hiện mới
 * (`performer_name` xoá) + lịch sử `pa_performer`. Điểm / bài GV cũ đã chấm không đụng.
 * Đọc / ghi theo lô (một câu mỗi loại, không mỗi Case). Trả số đã chuyển theo ô (gồm Case giữ, cho nhật ký). Tin cho GV mới: `baoNhanLop`.
 */
export function chuyenViecKhiDoi(o: {
  classId: number; ct: string | null; doi: readonly (DoiO & { id?: number })[]; conDay: (userId: number) => ReadonlySet<string>;
  actorId: number | null; luc: string; code: string; gvcnSau?: number | null;
  /** Đã chọn sẵn (để chụp `ghi_dao` trước khi ghi) — không truyền thì tự chọn. */
  chon?: Map<string, ViecChuyen>;
  /** Lưu nhiều lớp: tên người của cả lô (đọc một lần, đọc thêm id còn thiếu) thay cho một câu mỗi lớp. */
  ten?: (ids: readonly number[]) => ReadonlyMap<number, string>;
  /** Đợt 24d: cộng vào đây Case / PA mỗi người vừa đứng tên, gồm Case sang thẳng (43b) — tin nhận lớp. */
  nhan?: NhanViec;
  /** Lưu nhiều lớp — Case của lớp này GOM vào đây, nơi gọi đổi chủ MỘT lần cho cả lô (`giuVaTha`) sau vòng lớp. */
  gomGiu?: GomGiu;
}): Map<string, { soCase: number; soPa: number }> {
  const conn = db();
  const chon = o.chon ?? chonViecChuyen(o.classId, o.ct, o.doi, o.conDay, o.gvcnSau ?? null);
  const kq = new Map<string, { soCase: number; soPa: number }>();
  const nhan = (khoa: string) => (khoa === 'gvcn' || khoa === GVCN_LOP ? 'GVCN' : tenMonNgan(o.ct, khoa));
  const cap = o.doi.filter(laCapBanGiao);
  const nhanMoi = o.doi.filter((d) => d.nguoiMoi !== null && d.nguoiMoi !== d.nguoiCu);
  if (!nhanMoi.length && ![...chon.values()].some((v) => v.giu)) return kq;
  const coPa = [...chon.values()].some((v) => v.paIds.length);
  const nguoi = coPa ? [...new Set([...cap.flatMap((d) => [d.nguoiCu!, d.nguoiMoi!]), ...(o.gvcnSau ? [o.gvcnSau] : [])])] : [];
  const ten = o.ten ? o.ten(nguoi) : new Map(nguoi.length ? (conn.prepare(`SELECT id, full_name FROM users WHERE id IN (${inHang(nguoi)})`).all(...nguoi) as any[])
    .map((u) => [u.id as number, u.full_name as string]) : []);
  /* Lịch sử Case + PA của cả lớp: MỘT câu chèn (cuối hàm). */
  const ls: unknown[][] = [];
  const ghiLs = (rows: unknown[][]) => { ls.push(...rows); };
  chotTruocDoiNguoi({ caseIds: [...chon.values()].flatMap((v) => v.caseIds) });   // XM-2 N142
  /* HV hai ghi danh, hai lớp cùng lô: Case đã sang người mới ở lớp trước thì thôi, như lưu lẻ lần lượt. */
  const daGom = new Set(o.gomGiu?.ds.filter((x) => x.nguoiMoi != null).map((x) => x.caseId));
  for (const [khoa, v] of chon) {
    const ds = cap.filter((d) => d.khoa === khoa);
    const giuO = (v.giu ?? []).filter((g) => !daGom.has(g.caseId));
    const giu = giuO.map((g) => ({ caseId: g.caseId, nguoiCu: g.u, moc: g.moc, nguoiMoi: g.nguoiMoi, thang: g.thang }));
    if (o.gomGiu) o.gomGiu.ds.push(...giu); else if (giu.length) giuVaTha(giu, o.actorId, o.luc, { khongTin: true });
    const moi = khoa === GVCN_LOP ? o.gvcnSau! : o.doi.find((d) => d.khoa === khoa)?.nguoiMoi;
    if (moi == null || !(ds.length || giu.length || khoa === GVCN_LOP)) continue;   // ô vừa để trống: Case chờ người kế, không ai nhận
    const cu = khoa === GVCN_LOP ? [...new Set(cap.map((d) => d.nguoiCu!))] : ds.map((d) => d.nguoiCu!);
    /* Người cũ đọc ở `chonViecChuyen` cùng tx (không ai ghi chen) → một UPDATE mỗi loại; số dòng đổi phải khớp, không thì 409 (cuộn cả lần lưu). */
    const caseCu = v.caseIds.filter((id) => cu.includes(v.cu.get(`c${id}`)?.u ?? -1));
    if (caseCu.length) {
      if (conn.prepare(`UPDATE sos_cases SET owner_user_id = ?, updated_at = ? WHERE id IN (${inHang(caseCu)}) AND owner_user_id IN (${inHang(cu)})`)
        .run(moi, o.luc, ...caseCu, ...cu).changes !== caseCu.length) throw conflict('Case vừa đổi người phụ trách — tải lại rồi lưu.');
      ghiLs(caseCu.map((id) => [id, 'owner_user_id', String(v.cu.get(`c${id}`)!.u), String(moi), o.actorId, o.luc]));
    }
    const paCu = v.paIds.filter((id) => cu.includes(v.cu.get(`p${id}`)?.u ?? -1));
    if (paCu.length) {
      if (conn.prepare(`UPDATE case_interventions SET performer_user_id = ?, performer_name = NULL, updated_at = ? WHERE id IN (${inHang(paCu)}) AND performer_user_id IN (${inHang(cu)})`)
        .run(moi, o.luc, ...paCu, ...cu).changes !== paCu.length) throw conflict('PA vừa đổi người thực hiện — tải lại rồi lưu.');
      ghiLs(paCu.map((id) => {
        const x = v.cu.get(`p${id}`)!;
        const tenCu = ten.get(x.u) ?? O_TRONG;
        return [x.caseId, 'pa_performer', tenCu, `${tenCu} → ${ten.get(moi) ?? ''} (phân công ${o.code} · ${nhan(khoa)})`, o.actorId, o.luc];
      }));
    }
    const s = soSang(giuO), so = { soCase: caseCu.length + s.soCase, soPa: paCu.length + s.soPa };
    if (o.nhan) congNhan(o.nhan, moi, so.soCase, so.soPa);
    kq.set(khoa, so);
  }
  for (let i = 0; i < ls.length; i += 100) {   // ≤ 600 tham số một câu
    const lo = ls.slice(i, i + 100);
    conn.prepare(`INSERT INTO sos_case_history (case_id, field, old_value, new_value, actor_user_id, created_at) VALUES ${lo.map(() => '(?,?,?,?,?,?)').join(',')}`).run(...lo.flat());
  }
  return kq;
}
export const tenCacO = (ct: string | null, khoa: readonly string[]) => [...new Set(khoa.map((k) => (k === 'gvcn' ? 'GVCN' : tenMonNgan(ct, k))))].join(', ');
export const tieuDeNhanLop = (code: string, ct: string | null, khoa: readonly string[]) => `Bạn nhận ${code} · ${tenCacO(ct, khoa)}`;
/**
 * Mỗi GV mới MỘT tin cho lớp (`phan_cong_moi`, cả ô trước trống — PTA 30/10): các ô nhận + số Case / PA người đó vừa đứng tên. Gọi SAU `ghiPhanCong`:
 * Case chưa có người chỉ về GV mới khi phân công đã ghi (`ganChuCaseThieu`). Case của GV cũ sang thẳng (43b) tính ở đây, không tin thứ hai.
 */
export function baoNhanLop(o: { classId: number; ct: string | null; code: string; doi: readonly (DoiO & { id?: number })[]; actorId: number | null; luc: string; nhan: NhanViec;
  /** N570 ②: lịch tới hạn. Ai đã có tin "Sắp nhận" lúc lưu lịch thì chỉ có thêm tin khi nhận kèm Case, PA. */ toiHan?: string }): void {
  const nhanMoi = o.doi.filter((d) => d.nguoiMoi !== null && d.nguoiMoi !== d.nguoiCu);
  for (const moi of new Set(nhanMoi.map((d) => d.nguoiMoi!))) {
    if (moi === o.actorId) continue;
    const ds = nhanMoi.filter((d) => d.nguoiMoi === moi);
    const { soCase, soPa } = o.nhan.get(moi) ?? { soCase: 0, soPa: 0 };
    if (o.toiHan && !soCase && !soPa && db().prepare('SELECT 1 FROM notifications WHERE user_id = ? AND dedup_key >= ? AND dedup_key < ? LIMIT 1').get(moi, `sap_day:${o.classId}:${o.toiHan}:`, `sap_day:${o.classId}:${o.toiHan};`)) continue;
    notify({ nhom: 'viec', userId: moi, kind: 'phan_cong_moi', title: `${tieuDeNhanLop(o.code, o.ct, ds.map((d) => d.khoa))}${soCase ? ` · ${soCase} Case` : ''}${soPa ? ` · ${soPa} PA` : ''}`,
      entityType: 'class', entityId: o.classId, dedupKey: `phan_cong_moi:${ds[0].id ?? `${o.classId}:${o.luc}`}`, duong: `/hoc-vien/lop/${o.classId}` });
  }
}
/** `g` (N140 PR-A2): Case GIỮ ở người nghỉ (không chuyển) — Khôi phục / Hoàn tác bỏ dòng giữ (`moi` = 0); 43b: Case lúc đó đang mời người nhận thì `cho` = lời mời cũ, trả lại đúng. `n` (Đợt 34): Case đang chờ người nghỉ NHẬN — `cho` = dòng chờ cũ để trả lại đúng.
 * `v` (Đợt 63d): việc giao tay vừa rời người nghỉ: `moi` = Head nhận (Đợt 76b), 0 = chưa có người; `giao` = dòng của `donGiaoHetHieuLuc`.
 * `l` (Đợt 71k): việc Trao đổi với PH về Lead TVV `moi`, `luat` = Lead ghi trước đó (`veLeadBaoPh`). */
export type GomGiu = { ds: Parameters<typeof giuVaTha>[0][number][] };
type DongCho = { /** người được mời (`g`) */ moi?: number; hid: number; loai: 'cho_chuyen' | 'cho_nhan'; han: string; boi: number | null; luc: string; /** Đợt 38: GV cũ, mốc giữ và lớp HV đang học lúc nghỉ. */ cu: number; ngay: string; lop: number | null };
/** Lớp HV đang học (ghi danh active / paused mới nhất) — cùng lớp `banGiaoCaseCho` chọn người nhận. */
const LOP_HV_SQL = "(SELECT e.class_id FROM enrollments e WHERE e.student_id = COALESCE(sc.student_id, a.student_id) AND e.status IN ('active', 'paused') ORDER BY e.id DESC LIMIT 1)";
export type MucChuyen = { k: 'c' | 'p' | 't' | 'x' | 'g' | 'n' | 'v' | 'l'; id: number; moi: number; luc: string; caseId: number | null; cho?: DongCho; giao?: ViecRoi; sid?: number; luat?: number | null };
export const mucViecGiao = (ds: readonly ViecRoi[], luc = nowIso()): MucChuyen[] => ds.map((giao) => ({ k: 'v', id: giao.id, moi: giao.moi ?? 0, luc, caseId: null, giao }));
export type KqChuyen = { soCase: number; soPa: number; soTinHieu: number; soXuLy: number; /** N140 PR-A2: Case của người nghỉ chuyển sang chờ người nhận chọn (`cho_nhan`) + Case đang chờ người nghỉ nhận (Đợt 34). */ soCaseGiu?: number; /** Đợt 71k: việc Trao đổi với PH về Lead TVV. */ soBaoPh?: number; ds: MucChuyen[] };
/**
 * N69 (chủ SP 24/11): người NGHỈ (xoá tài khoản · gỡ hết vai) còn đứng tên → TRONG tx của lần xoá / gỡ vai, việc còn mở người đó đứng tên tự chuyển về người theo luật:
 *  · Case chưa đóng (chủ) và PA `planned | started` (người thực hiện) → GV đúng kỹ năng của Case ở lớp em ĐANG HỌC → GVCN lớp đó (`chonChuCase`, luật tạo Case).
 *  · Tín hiệu chờ xác minh (`case_signals` pending) → cùng luật theo hạng mục gợi ý · lần xử lý `preparing` (cũ) / `nhap` (đề xuất đang soạn, v4) → GVCN lớp em đang học.
 * Không ai hợp lệ (em không đang học, lớp chưa ai) → để nguyên = "chưa có người" (`KHONG_CHU_SQL` — Head nhận việc chọn người, như R1). Lịch sử: Case / PA
 * `sos_case_history` (owner_user_id · pa_performer), tín hiệu / lần xử lý nhật ký thao tác. Mỗi người nhận MỘT thông báo.
 * E-4 (25/11): `chiNhanhIds` = chỉ việc của em thuộc các chi nhánh người đó vừa mất vai. E-7 (25/11): Khôi phục tài khoản / Hoàn tác đổi vai ≤ 15 phút trả lại việc chưa ai sửa tiếp (`traLaiViecNguoiNghi`).
 * Đợt 76b (N581 câu 5): PA, tín hiệu, lần xử lý về Head chi nhánh của HV; luật ở trên chỉ dùng khi người dùng chọn `theoLop`, khi chi nhánh không có Head, hoặc khi máy làm (`actorId` null, đóng chi nhánh). `roi`: việc giao tay Head vừa nhận
 * (`donGiaoHetHieuLuc`), gộp vào cùng một tin.
 * Đợt 77e (N585 ý 10): `phan` = [lớp, 'gvcn' hoặc kỹ năng, người nhận] người dùng vừa chọn; việc của HV lớp đó theo người nhận kỹ năng, không có thì GVCN mới, rồi mới về Head. Mỗi loại việc một câu ghi, một câu lịch sử cho cả lô.
 */
export function chuyenViecNguoiNghi(userId: number, actorId: number, luc = nowIso(), o: { chiNhanhIds?: readonly number[]; theoLop?: boolean; roi?: readonly ViecRoi[]; phan?: readonly (readonly [number, string, number])[] } = {}): KqChuyen {
  const conn = db();
  /* E-4 (N69): mất vai ở MỘT chi nhánh (còn vai nơi khác) → chỉ việc của em thuộc chi nhánh vừa mất; không truyền = mọi chi nhánh (gỡ hết vai / xoá tài khoản). */
  const cn = o.chiNhanhIds ? new Set(o.chiNhanhIds) : null;
  const chiNhanhCuaEm = new Map<number, number | null>();   // nạp MỘT câu sau khi đọc `rows` (không N+1)
  const pc = new Map<number, PhanCong[]>();
  const lopCuaEm = new Map<number, number>();   // cùng câu với `chiNhanhCuaEm`
  /** Người vừa được chọn nhận ở lớp HV đang học; `gvcn` true: chỉ GVCN. */
  const nhanMoi = (sid: number | null, category: string | null, gvcn = false): number | null => {
    const lop = lopCuaEm.get(sid ?? 0), ds = (o.phan ?? []).filter(([l]) => l === lop).map(([, k, u]): PhanCong => ({ user_id: u, skill: k === 'gvcn' ? null : k, is_core: k === 'gvcn' ? 1 : 0, ten: null }));
    return (gvcn ? ds.find((r) => r.is_core === 1) : chonChuCase(ds, category))?.user_id ?? null;
  };
  const theoLuat = (sid: number | null, category: string | null): number | null => {
    const lop = lopCuaEm.get(sid ?? 0);
    if (!lop) return null;
    if (!pc.has(lop)) pc.set(lop, phanCongLop(lop).filter((r) => r.user_id !== userId));
    return chonChuCase(pc.get(lop)!, category)?.user_id ?? null;
  };
  const head = o.theoLop || actorId == null ? null : headNhanViec(userId);
  const tenNho = new Map<number, string>();
  const ten = (id: number) => tenNho.get(id) ?? (tenNho.set(id, (conn.prepare('SELECT full_name FROM users WHERE id = ?').get(id) as any)?.full_name ?? O_TRONG), tenNho.get(id)!);
  let tenCuNho: string | null = null;
  const tenCu = () => (tenCuNho ??= ten(userId));
  const nhan = new Map<number, { c: number; p: number; t: number; x: number; v: number }>();
  const cong = (u: number, k: 'c' | 'p' | 't' | 'x' | 'v') => { const v = nhan.get(u) ?? { c: 0, p: 0, t: 0, x: 0, v: 0 }; v[k] += 1; nhan.set(u, v); };
  const kq: KqChuyen = { soCase: 0, soPa: 0, soTinHieu: 0, soXuLy: 0, ds: [] };
  /* MỘT câu đọc cả bốn loại (tài khoản không đứng tên gì: +1 câu cho lần xoá / gỡ vai). */
  const rows = conn.prepare(
    `SELECT 'c' AS k, sc.id AS id, sc.id AS case_id, sc.category AS category, COALESCE(sc.student_id, a.student_id) AS sid, NULL AS kind FROM sos_cases sc LEFT JOIN assessment_attempts a ON a.id = sc.attempt_id
      WHERE sc.owner_user_id = ?1 AND sc.status != 'done'
     UNION ALL SELECT 'p', iv.id, iv.case_id, sc.category, COALESCE(sc.student_id, a.student_id), iv.kind FROM case_interventions iv JOIN sos_cases sc ON sc.id = iv.case_id
       LEFT JOIN assessment_attempts a ON a.id = sc.attempt_id WHERE iv.performer_user_id = ?1 AND iv.status IN ('planned', 'started')
     UNION ALL SELECT 't', id, NULL, category, student_id, NULL FROM case_signals WHERE owner_user_id = ?1 AND status = 'pending'
     UNION ALL SELECT 'x', id, NULL, NULL, student_id, NULL FROM discipline_measures WHERE owner_user_id = ?1 AND status IN ('preparing', 'nhap')
     UNION ALL SELECT 'n', sc.id, sc.id, NULL, COALESCE(sc.student_id, a.student_id), json_object('hid', h.id, 'loai', h.loai, 'han', h.han_moi, 'boi', h.boi, 'luc', h.luc, 'cu', h.nguoi_cu, 'ngay', h.ngay, 'lop', ${LOP_HV_SQL}) FROM viec_han_lan h JOIN sos_cases sc ON sc.id = h.viec_id LEFT JOIN assessment_attempts a ON a.id = sc.attempt_id
      WHERE h.loai IN ('cho_chuyen', 'cho_nhan') AND h.nguoi_moi = ?1 AND sc.status != 'done'
     ORDER BY 1, 2`,
  ).all(userId) as { k: 'c' | 'p' | 't' | 'x' | 'n'; id: number; case_id: number | null; category: string | null; sid: number | null; kind: string | null }[];
  if (cn ? rows.length : rows.some((r) => r.k !== 'c' && r.k !== 'n')) {
    for (const x of conn.prepare(`SELECT s.id, COALESCE(c.branch_id, s.branch_id) AS b, e.class_id AS lop FROM students s LEFT JOIN enrollments e ON e.student_id = s.id AND e.status = 'active'
      LEFT JOIN classes c ON c.id = e.class_id WHERE s.id IN (SELECT value FROM json_each(?)) ORDER BY e.id`).all(JSON.stringify([...new Set(rows.map((r) => r.sid).filter((x): x is number => x !== null))])) as { id: number; b: number | null; lop: number | null }[]) { chiNhanhCuaEm.set(x.id, x.b); if (x.lop) lopCuaEm.set(x.id, x.lop); }
  }
  const trongCn = (r: { sid: number | null }) => !cn || cn.has(chiNhanhCuaEm.get(r.sid ?? 0) as number);   // E-4: em thuộc chi nhánh vừa mất vai
  /* N140 PR-A2 (sửa N69 phần Case) + N219 A2 (đảo rà #2683 (1)): Case KHÔNG tự đổi chủ — người nghỉ / mất vai ở chi nhánh em vẫn GIỮ tới hết kỳ cuối, Head chi nhánh
     làm thay (`giuMatVai`); xong kỳ cuối (hoặc không còn gì) → `cho_nhan`, người nhận chọn Tiếp tục / Dừng hẳn. PA của Case ở lại (đi theo lúc nhận).
     Khôi phục ≤ 15 phút bỏ dòng (`g`); cấp lại vai → `veLaiNguoiCu`. */
  const giuCase = rows.filter((r) => r.k === 'c' && trongCn(r));
  const daGiu = giuCase.length ? caseDangGiu().theoCase : new Map<number, number>();   // không Case: 0 câu (xoá tài khoản trống)
  const loiMoi = new Map((giuCase.length ? conn.prepare(`SELECT h.viec_id AS id, json_object('hid', h.id, 'loai', h.loai, 'han', h.han_moi, 'boi', h.boi, 'luc', h.luc, 'cu', h.nguoi_cu, 'ngay', h.ngay, 'moi', h.nguoi_moi, 'lop', ${LOP_HV_SQL}) AS cho
      FROM viec_han_lan h JOIN sos_cases sc ON sc.id = h.viec_id LEFT JOIN assessment_attempts a ON a.id = sc.attempt_id WHERE h.loai = 'cho_nhan' AND h.viec_id IN (SELECT value FROM json_each(?))`)
    .all(JSON.stringify(giuCase.map((r) => r.id))) as { id: number; cho: string }[] : []).map((r) => [r.id, JSON.parse(r.cho) as DongCho]));
  giuVaTha(giuCase.map((r) => ({ caseId: r.id, nguoiCu: userId, moc: demoToday() })), actorId, luc);
  const choNhan = rows.filter((r) => r.k === 'n' && trongCn(r));
  kq.soCaseGiu = giuCase.length + choNhan.length;
  for (const r of giuCase) if (loiMoi.has(r.id) || !daGiu.has(r.id)) kq.ds.push({ k: 'g', id: r.id, moi: 0, luc, caseId: r.id, ...(loiMoi.has(r.id) ? { cho: loiMoi.get(r.id) } : {}) });
  for (const r of choNhan) kq.ds.push({ k: 'n', id: r.id, moi: 0, luc, caseId: r.id, cho: JSON.parse(r.kind!) });
  boNguoiNhan(choNhan.map((r) => r.id));   // Đợt 34: Case đang chờ người này nhận → về giữ ở GV cũ, lượt quét mời người theo lớp
  const caseGiu = new Set(giuCase.map((r) => r.id)), veHead = (sid: number | null) => head?.(chiNhanhCuaEm.get(sid ?? 0) ?? null) ?? null;
  for (const r of o.roi ?? []) if (r.moi) cong(r.moi, 'v');
  const giao = { p: [] as { r: typeof rows[number]; moi: number }[], t: [] as { r: typeof rows[number]; moi: number }[], x: [] as { r: typeof rows[number]; moi: number }[] };
  for (const r of rows) {
    /* rà #2689 (1): chỉ PA mà `giaoChuCase` mang theo lúc nhận mới ở lại; Bổ trợ / Tự học (Người dạy giữ, không đi theo chủ) vẫn về người theo luật như trước */
    if (!trongCn(r) || r.k === 'c' || r.k === 'n' || (r.k === 'p' && caseGiu.has(r.case_id as number) && !PA_KHONG_THEO_CHU.has(r.kind as string))) continue;
    if (r.k === 'x') {
      const g = nhanMoi(r.sid, null, true) ?? veHead(r.sid) ?? (r.sid ? gvcnCuaEm(r.sid, demoToday()).gvcn : null);
      if (g !== null && g !== userId) giao.x.push({ r, moi: g });
      continue;
    }
    const moi = nhanMoi(r.sid, r.category) ?? veHead(r.sid) ?? theoLuat(r.sid, r.category);
    if (moi !== null) giao[r.k as 'p' | 't'].push({ r, moi });
  }
  for (const k of ['p', 't', 'x'] as const) {
    if (!giao[k].length) continue;
    doiChuViec(k, giao[k].map(({ r, moi }) => [r.id, userId, moi]), luc);
    for (const { r, moi } of giao[k]) { cong(moi, k); kq.ds.push({ k, id: r.id, moi, luc, caseId: k === 'p' ? r.case_id : null }); }
    if (k === 'p') ghiLichSuCase(giao.p.map(({ r, moi }) => [r.case_id!, 'pa_performer', tenCu(), `${tenCu()} → ${ten(moi)} (người cũ nghỉ)`]), actorId, luc);
    else writeAuditLo(giao[k].map(({ r, moi }) => ({ actorUserId: actorId, ...NK_CHU[k], entityId: r.id, before: { ownerUserId: userId }, after: { ownerUserId: moi, _nguon: 'người cũ nghỉ' } })));
  }
  Object.assign(kq, { soPa: giao.p.length, soTinHieu: giao.t.length, soXuLy: giao.x.length });
  for (const [u, v] of nhan) {
    if (u === actorId) continue;
    const ds = [v.c && `${v.c} Case`, v.p && `${v.p} PA`, v.t && `${v.t} Case chờ xác nhận nguyên nhân`, v.x && `${v.x} lần xử lý`, v.v && `${v.v} việc được giao`].filter(Boolean).join(' · ');
    notify({ nhom: 'viec', userId: u, kind: 'case_giao', title: `Bạn nhận việc của ${tenCu().replace(/ \(đã xoá\)$/, '')}: ${ds}`, duong: '/cong-viec', dedupKey: `nguoi_nghi:${userId}:${luc}`, tay: true });
  }
  return kq;
}

const BANG_CHU = { c: ['sos_cases', 'owner_user_id', '1'], p: ['case_interventions', 'performer_user_id', "v.status IN ('planned', 'started')"], t: ['case_signals', 'owner_user_id', "v.status = 'pending'"],
  x: ['discipline_measures', 'owner_user_id', "v.status IN ('preparing', 'nhap')"] } as const;
const NK_CHU = { t: { action: 'signal.owner_assign', entityType: 'case_signal' }, x: { action: 'measure.owner_assign', entityType: 'discipline_measure' } } as const;
/** Đợt 77e: đổi người giữ của cả lô [id, người đang giữ, người mới] một câu; `moc` = `updated_at` phải còn đúng (trả lại). Trả id đã đổi. */
function doiChuViec(k: keyof typeof BANG_CHU, ds: readonly (readonly [number, number, number, string?])[], luc: string): Set<number> {
  const [bang, cot, dk] = BANG_CHU[k];
  return new Set((db().prepare(`UPDATE ${bang} AS v SET ${cot} = j.value ->> 2, updated_at = ?2${k === 'p' ? ', performer_name = CASE WHEN j.value ->> 3 IS NULL THEN NULL ELSE performer_name END' : ''} FROM json_each(?1) j
      WHERE v.id = j.value ->> 0 AND v.${cot} = j.value ->> 1 AND (j.value ->> 3 IS NULL OR v.updated_at = j.value ->> 3) AND ${dk} RETURNING id`).all(JSON.stringify(ds), luc) as { id: number }[]).map((r) => r.id));
}
const ghiLichSuCase = (ds: readonly (readonly [number, string, string, string])[], boi: number, luc: string) => db().prepare(`INSERT INTO sos_case_history (case_id, field, old_value, new_value, actor_user_id, created_at)
    SELECT value ->> 0, value ->> 1, value ->> 2, value ->> 3, ?2, ?3 FROM json_each(?1)`).run(JSON.stringify(ds), boi, luc);

/**
 * E-7 (N69, chủ SP 25/11): Khôi phục tài khoản / Hoàn tác đổi vai TRONG `HOAN_TAC_PHUT_NGUOI_NGHI` phút trả lại các việc đã chuyển mà CHƯA AI sửa tiếp:
 * Case / PA — `updated_at` còn đúng mốc chuyển và người giữ còn là người nhận; tín hiệu / lần xử lý — cũng `updated_at` còn đúng mốc chuyển (lúc chuyển ghi `updated_at` = mốc, mọi sửa sau đó đổi nó). Việc đã bị sửa tiếp giữ nguyên người mới. Lịch sử PA ghi TÊN (như lúc chuyển);
 * mỗi người bị lấy lại việc nhận MỘT thông báo. Case đang chờ người đó nhận (`n`): trả đúng dòng chờ cũ khi mới chỉ có máy mời người thay (người thao tác ghi `boi`,
 * chuyển tiếp thì dòng mới), gỡ chuông người được mời thay; dòng chờ bị lượt quét bỏ vì GV cũ là người nhận theo lớp thì ghi lại (Đợt 38). HV đã sang lớp khác,
 * hoặc lớp vừa được xếp người nhận mới sau lúc nghỉ → không trả. Trả { traLai, giu }.
 */
export const HOAN_TAC_PHUT_NGUOI_NGHI = 15;
export function traLaiViecNguoiNghi(userId: number, actorId: number, ds: readonly MucChuyen[], luc = nowIso()): { traLai: number; giu: number } {
  const conn = db();
  const ten = (id: number) => (conn.prepare('SELECT full_name FROM users WHERE id = ?').get(id) as any)?.full_name ?? O_TRONG;
  const tenCache = new Map<number, string>();
  const tenCua = (id: number) => tenCache.get(id) ?? (tenCache.set(id, ten(id)), tenCache.get(id)!);
  let traLai = 0;
  const lay = new Map<number, number>();   // người đang giữ → số việc lấy lại
  const moiLai: number[] = [], veLead = traLeadBaoPh(ds.filter((m) => m.k === 'l')), veHv = new Set(veLead.map((m) => m.sid!));   // trước việc giao tay (`v`)
  traLai += veLead.length;
  const viec = ds.filter((m) => m.k === 'v');
  for (const r of viec.length ? traLaiViecGiao(viec.map((m) => m.giao!), viec[0].luc, actorId) : []) { traLai += 1; if (r.moi) lay.set(r.moi, (lay.get(r.moi) ?? 0) + 1); }
  for (const k of ['c', 'p', 't', 'x'] as const) {
    const muc = ds.filter((m) => m.k === k);
    if (!muc.length) continue;
    const xong = doiChuViec(k, muc.map((m) => [m.id, m.moi, userId, m.luc]), luc), ve = muc.filter((m) => xong.has(m.id));
    traLai += ve.length;
    for (const m of ve) lay.set(m.moi, (lay.get(m.moi) ?? 0) + 1);
    if (k === 't' || k === 'x') { if (ve.length) writeAuditLo(ve.map((m) => ({ actorUserId: actorId, ...NK_CHU[k], entityId: m.id, before: { ownerUserId: m.moi }, after: { ownerUserId: userId, _nguon: 'khôi phục / hoàn tác' } }))); }
    else ghiLichSuCase(ve.filter((m) => m.caseId).map((m) => [m.caseId!, k === 'c' ? 'owner_user_id' : 'pa_performer', k === 'c' ? String(m.moi) : tenCua(m.moi), k === 'c' ? String(userId) : `${tenCua(m.moi)} → ${tenCua(userId)} (khôi phục / hoàn tác)`]), actorId, luc);
  }
  for (const m of ds) {
    if (m.k === 'g' && m.cho) {   // 43b: lời mời cũ về y như trước lúc nghỉ, khi mới chỉ có máy viết lại (người thao tác thì `boi` khác) và HV còn ở lớp đó
      const x = m.cho;
      const doi = conn.prepare(`UPDATE viec_han_lan SET loai = 'cho_nhan', nguoi_moi = ?1, han_moi = ?2, boi = ?3, luc = ?4, ngay = ?5 WHERE loai IN ('cho_chuyen', 'cho_nhan') AND viec_id = ?6 AND nguoi_cu = ?7
          AND (luc = ?8 OR boi IS NULL) AND EXISTS (SELECT 1 FROM sos_cases sc LEFT JOIN assessment_attempts a ON a.id = sc.attempt_id
            WHERE sc.id = viec_id AND sc.status != 'done' AND sc.owner_user_id = nguoi_cu AND ${LOP_HV_SQL} IS ?9)`).run(x.moi, x.han, x.boi, x.luc, x.ngay, m.id, userId, m.luc, x.lop).changes;
      if (!doi) continue;
      traLai += 1; moiLai.push(m.id); baoNhanCase(m.id, x.moi!);
      continue;
    }
    if (m.k === 'g') {   // N140 PR-A2: bỏ dòng giữ / chờ nhận do lần nghỉ này ghi — Case về như cũ ở người được khôi phục
      const h = conn.prepare(`DELETE FROM viec_han_lan WHERE loai IN ${LOAI_CHO_SQL} AND viec_id = ? AND nguoi_cu = ? AND luc = ? RETURNING loai, han_cu`).get(m.id, userId, m.luc) as any;
      if (h && h.loai !== 'cho_khep') dungLaiKhoa(m.id, h.han_cu);
      if (h?.loai === 'cho_nhan') conn.prepare(`DELETE FROM notifications WHERE entity_type = 'sos_case' AND entity_id = ? AND dedup_key LIKE ?`).run(m.id, `case_nhan:${m.id}:%`);   // rà #2689 (5)
      /* Hoàn tác đổi vai: cấp lại vai đã trả Case trước (`veLaiNguoiCu`), không phải việc bị giữ lại. */
      if (h || conn.prepare(`SELECT 1 FROM sos_cases sc WHERE sc.id = ? AND sc.owner_user_id = ? AND NOT EXISTS (SELECT 1 FROM viec_han_lan w WHERE w.loai IN ${LOAI_CHO_SQL} AND w.viec_id = sc.id)`).get(m.id, userId)) traLai += 1;
      continue;
    }
    if (m.k === 'n') {
      const x = m.cho!;
      const c = conn.prepare(`SELECT sc.category, sc.owner_user_id AS chu, ${LOP_HV_SQL} AS lop, (SELECT h.id FROM viec_han_lan h WHERE h.loai IN ${LOAI_CHO_SQL} AND h.viec_id = sc.id) AS hid
        FROM sos_cases sc LEFT JOIN assessment_attempts a ON a.id = sc.attempt_id WHERE sc.id = ? AND sc.status != 'done'`).get(m.id) as any;
      if (!c || c.chu !== x.cu || c.lop !== x.lop) continue;
      const nhanLop = chuTheoLopLo([c.lop])(c.lop, c.category);
      if (nhanLop !== null && nhanLop !== userId && conn.prepare(`SELECT 1 FROM teacher_assignments WHERE class_id = ? AND user_id = ? AND status = 'active' AND created_at > ?`).get(c.lop, nhanLop, m.luc)) continue;
      if (c.hid == null) {
        henChuyenCase([{ caseId: m.id, nguoiCu: x.cu, moc: x.ngay, nguoiMoi: userId }], x.boi, x.luc);
        x.hid = (conn.prepare(`SELECT id FROM viec_han_lan WHERE loai = 'cho_chuyen' AND viec_id = ?`).get(m.id) as any).id;
      }
      if (!conn.prepare(`UPDATE viec_han_lan SET loai = ?1, nguoi_moi = ?2, han_moi = ?3, boi = ?4, luc = ?5 WHERE id = ?6 AND viec_id = ?7 AND loai IN ('cho_chuyen', 'cho_nhan') AND (luc = ?5 OR boi IS NULL)
          AND EXISTS (SELECT 1 FROM sos_cases sc WHERE sc.id = viec_id AND sc.status != 'done' AND sc.owner_user_id = nguoi_cu)`).run(x.loai, userId, x.han, x.boi, x.luc, x.hid, m.id).changes) continue;
      traLai += 1;
      moiLai.push(m.id);
      if (x.loai === 'cho_nhan') baoNhanCase(m.id, userId);
    }
  }
  goChuongNhanCu(moiLai);
  theoDoiVaiBaoPh({ studentIds: [...veHv] });
  for (const [u, n] of lay) {
    if (u === actorId) continue;
    notify({ nhom: 'viec', userId: u, kind: 'case_giao', title: `${tenCua(userId).replace(/ \(đã xoá\)$/, '')} được trả lại ${n} việc đã chuyển cho bạn (Khôi phục / Hoàn tác trong 15 phút)`, duong: '/cong-viec', dedupKey: `tra_lai_nguoi_nghi:${userId}:${u}:${luc}` });
  }
  return { traLai, giu: ds.length - traLai };
}

const inHang = (ds: readonly unknown[]) => ds.map(() => '?').join(',');
