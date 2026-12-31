import { DS_JSON, db, theoLoJson } from './db.ts';
import { C02_GVCN_XU_LY_CASE_TRAI_MON, PERMISSIONS, ROLES, ROLE_LABEL, coONhapLienHe, PHIEU_BAN_GIAO_MO_SQL, addDaysIso, XEM_TOI_KHI_XONG, xemCuDen, type Role, type WorkScope } from '../../shared/domain/index.ts';
import { ghepChu, type ChuKhoa } from '../../shared/i18n/index.ts';
import { demoToday } from './demoConfig.ts';
import { forbidden } from './util.ts';
import { coKhoa, coNho, datNho, nho, nhoTheoBang } from './platform/nguCanhRequest.ts';
import { nhoThamChieu, thamChieuNhoDuoc } from './platform/mocHeThong.ts';
import { conBaiCham, duocGiaoO, giaoCham, giuBaiQuaHan, laNguoiGiuO, tuanThiCuaO } from './worklist/scoreDebt.ts';
import { docViecCuoi, loaiHoanTac, type LoaiHoanTac } from './students/tamDung.ts';

/**
 * Quyền = Permission của role × Phạm vi chi nhánh của CHÍNH grant đó × Phân công lớp/kỹ năng.
 *
 * Không có role nào mặc định thấy toàn hệ thống: chỉ grant có branch_id = NULL mới toàn hệ thống,
 * và điều đó do dữ liệu quyết định chứ không suy từ tên role.
 */

export type Grant = {
  id: number;
  roleKey: string;
  roleName: string;
  branchId: number | null;      // null = toàn hệ thống
  branchName: string | null;
  permissions: Set<string>;
  /** VAI-0 (N75 / N76): mã vai THẬT khi khác `roleKey` — GĐCN (`branch_director`) mang `roleKey: 'manager'`, Lead TVV (`lead_consultant`) mang `'cx'`. */
  vaiThat?: string;
};

/**
 * VAI-0 (N75 / N76, chủ SP 26/11): vai "như Head" / "như CX" — mọi chỗ kiểm quyền, màn, góc nhìn theo `roleKey` tự áp. Việc tự giao tra vai bằng `r.key` ở SQL
 * (`quanLyCuaChiNhanh`, `nguoiVaiCuaChiNhanh`…) nên GĐCN / Lead TVV KHÔNG thành người giữ việc theo luật của Head / CX. Chỗ "việc của tôi theo vai" đọc `vaiThat`.
 */
export const VAI_NHU: Readonly<Record<string, string>> = { branch_director: 'manager', lead_consultant: 'cx' };
/** Grant có đúng vai THẬT `key` (không tính vai "như"). */
export const laVaiThat = (g: Pick<Grant, 'roleKey' | 'vaiThat'>, key: string): boolean => (g.vaiThat ?? g.roleKey) === key;

export type Assignment = {
  id: number;
  classId: number;
  skill: string | null;
  isCore: boolean;
  effectiveFrom: string;
  effectiveTo: string | null;
};

export type Principal = {
  userId: number;
  code: string;
  fullName: string;
  title: string | null;
  grants: Grant[];
  roleKeys: string[];
  assignments: Assignment[];
  /** PR-OV2a: vai đang chọn khi đổi góc nhìn (null/không có = làm việc bằng mọi vai). */
  gocNhin?: string | null;
  /** PR-OV2a: mọi vai tài khoản đang nắm — khác `roleKeys` khi đang ở một góc nhìn. */
  vaiGoc?: string[];
  /** PR-EN: ngôn ngữ đã chọn của tài khoản ('vi' | 'en'; null = chưa chọn). Đọc cùng câu phiên — không thêm lượt hỏi. */
  ngonNgu?: string | null;
  /** HD-a → HD3-1: số phiên bản Hướng dẫn đã xem (`users.da_xem_huong_dan`, NULL = 0 = chưa mở). Đọc cùng câu phiên. */
  daXemHuongDan?: number;
  /** OV-14c: kỹ năng khai ở hồ sơ (`user_skills`, Quản trị › Kỹ năng) — `speaking` = GV Speaking chấm chéo. Đọc cùng câu phiên. */
  kyNang?: string[];
  /** PC-GV-A: lớp vừa bị ĐỔI khỏi (A → B; bỏ người không có) — CHỈ XEM (`ATTEMPT_VIEW`, `STUDENT_VIEW`) từ hiệu lực tới `den`. Đọc cùng câu phiên. */
  xemTam?: { classId: number; tu: string; den: string; doiId: number;
    /** N550: còn việc cũ của lớp (N71) — quá `den` vẫn MỞ được trang của lớp, chỉ ở request GET (`boXemConViec`); không mở hồ sơ HV hay đường ghi nào. 'cham': mới biết còn bài chưa chấm, hỏi `conViecCu` xem bài còn là của người này không. */ conViec?: true | 'cham' }[];
  /** GV-CU-BO-TRO (chủ SP 13/11, A): em mình là Người dạy PA Bổ trợ miễn phí ĐANG CHẠY + lớp đang học của em — CHỈ XEM (`boTroTamCo`). Đọc cùng câu phiên. */
  boTro?: { studentId: number; classId: number | null }[];
  /** N48 (rà bảo mật #1804): true = tắt quyền xem tạm GV lớp cũ (`lopCuTamCo`) và GVCN lớp sắp vào (`lopDenTamCo`, N295 ㉖), GV sắp nhận lớp (`sapNhanCo`, N407 ②). Dùng `khongQuyenTam(p)` / `boLopCu(p)`. */
  khongLopCu?: boolean;
  /** N368 ④: GV xem hồ sơ HV cùng chi nhánh (`xemCaCnCo`); `xemBaoPh` (N579): TVV còn việc báo PH của HV (`baoPhCuCo`) — chỉ bật bằng `moXemCaCn(p)` ở từng đường GET của trang Hồ sơ HV (+ `POST /dich`: chỉ đọc chữ); mặc định đóng. */
  xemCaCn?: boolean;
  xemBaoPh?: boolean;
  /**
   * N71 · Q2 (chủ SP 25/11): phân công MÔN đã kết thúc (đổi GV / bỏ người) mà lớp còn bài thi TRƯỚC ngày kết thúc chưa chấm — GV cũ vẫn xem lớp + nhập
   * điểm môn đó (`giuOCu`) tới khi chấm xong; ô nào là việc của ai vẫn theo người lúc thi (`worklist/scoreDebt.ts` `nguoiGiuO`). Đọc cùng câu phiên.
   */
  phanCongCu?: Assignment[];
  /** N83 (chủ SP 30/11): lớp có dòng phân công đã KẾT THÚC của người này (GVCN / môn, người còn dạy — N69) — Báo cáo PH tồn của GV cũ (`nguoiPhanDot`). Đọc cùng câu phiên. */
  lopPcHet?: number[];
  /** N83 (PTA 01/12): phân công GVCN đã kết thúc (lớp + ngày thôi) — việc Ý thức / Hỏi tình hình quá hạn lúc còn là GVCN (`nguoiLucHan`). Cùng câu phiên; nơi dùng lọc 30 ngày (`lopCnHet30`). */
  lopCnHet?: { classId: number; den: string | null }[];
};
/** Principal chỉ còn quyền THẬT — bỏ quyền xem tạm người dạy bổ trợ (`boTroTamCo`) và GV lớp cũ (`lopCuTamCo`, N48): nơi "xem thật" mở quyền ghi (người báo Case sửa / đính kèm). */
export const khongQuyenTam = (p: Principal): Principal => ({ ...boXemConViec(p), boTro: [], khongLopCu: true });
/** N48: bỏ RIÊNG quyền xem tạm GV lớp cũ — danh sách / số đếm (HV của tôi, Lưu trữ, hồ sơ GV): lớp cũ chỉ mở hồ sơ một em, không vào danh sách. Bổ trợ giữ như cũ. */
export const boLopCu = (p: Principal): Principal => ({ ...p, khongLopCu: true });
/** N368 ④: bật quyền XEM hồ sơ HV cùng chi nhánh cho đúng một đường đọc. KHÔNG dùng ở đường ghi, danh sách, chuông, việc, xuất tệp, Lưu trữ. */
export const moXemCaCn = (p: Principal): Principal => ({ ...p, xemCaCn: true, xemBaoPh: true });
/** Chỉ cờ N368 ④, không kèm N579: danh sách hỏi "người xem mở được hồ sơ những HV nào" (`hvXemDuoc`). */
export const moXemCaCnRieng = (p: Principal): Principal => ({ ...p, xemCaCn: true });

export type Ctx = {
  branchId?: number | null;
  classId?: number | null;
  studentId?: number | null;
  skill?: string | null;
  /** Kiểm tra ở mức màn hình: nội dung bên trong vẫn được lọc lại theo phạm vi. */
  anyScope?: boolean;
  date?: string;
  /** N71 · Q2: lượt của ô đang ghi — `SCORE_EDIT` của GV cũ (`giuOCu`) chỉ mở khi họ là người giữ ô lúc thi. */
  attemptId?: number;
  /** N219 A2: người đang giữ việc (chủ Case) — `giuViec` mở sửa / chốt Case cho chính họ, không xét phân công lớp hiện tại. */
  nguoiGiu?: number | null;
};

/**
 * PR-TD2-d: principal đọc bằng MỘT câu (trước: 5 câu nối tiếp, mỗi câu một lượt mạng Turso). Các cột dưới đây gắn vào câu có
 * `users u` — `loadPrincipal` (theo id) và `resolveSession` (phiên JOIN users) dùng chung, đọc lại MỖI request (thu quyền có
 * hiệu lực ngay). Ba khối JSON giữ đúng câu cũ (lọc, JOIN, thứ tự): vai (kèm quyền theo vai), quyền cấp riêng, phân công.
 * `json(...)` vì cột con lấy qua truy vấn con mất kiểu JSON — không bọc thì quyền thành chuỗi.
 */
/**
 * N71 · P1-1 (N69): người của dòng phân công `ta` CÒN dạy ở chi nhánh của lớp — tài khoản đang hoạt động, còn vai giảng dạy (như `teacherCandidatesBranch`)
 * phủ chi nhánh. GV đã nghỉ / bị xoá / hết vai ở chi nhánh không giữ bài cũ (ô về người đang hiệu lực hoặc "chưa có người").
 */
export const GV_CON_DAY_SQL = (ta: string) => `EXISTS (SELECT 1 FROM users ux JOIN user_roles urx ON urx.user_id = ux.id AND urx.status = 'active'
  JOIN roles rx ON rx.id = urx.role_id AND rx.key IN ('teacher', 'manager')
  WHERE ux.id = ${ta}.user_id AND ux.status = 'active' AND (urx.branch_id IS NULL OR urx.branch_id = (SELECT cx.branch_id FROM classes cx WHERE cx.id = ${ta}.class_id)))`;
/**
 * N71 · Q2: dòng phân công MÔN đã kết thúc mà lớp còn ô ĐÚNG MÔN đó thi trong thời gian dòng hiệu lực ([từ, đến]) chưa có điểm — tập cha của ô `nguoiGiuO`
 * trả về người này (chiều ngược: người được giao việc có quyền nhập). Người còn dạy ở chi nhánh (`GV_CON_DAY_SQL`).
 */
const PHAN_CONG_CU_SQL = (ta: string) => `${DONG_CU_SQL(ta)} AND EXISTS (SELECT 1 FROM assessment_attempts a WHERE ${O_CU_SQL(ta)})`;
const DONG_CU_SQL = (ta: string) => `${ta}.status = 'ended' AND ${ta}.is_core = 0 AND ${ta}.skill IS NOT NULL AND ${ta}.effective_to IS NOT NULL AND ${GV_CON_DAY_SQL(ta)}`;
const TUAN_O_CU_SQL = (ta: string) => `COALESCE((SELECT MIN(kp.week_start) FROM attempt_skills k JOIN report_periods kp ON kp.id = k.planned_period_id
          WHERE k.attempt_id = a.id AND k.skill = (CASE WHEN ${ta}.skill IN ('writing1', 'writing2') THEN 'writing' ELSE ${ta}.skill END)
            AND k.required = 1 AND k.sit_status NOT IN ('cancelled', 'absent')),
        (SELECT pr.week_start FROM report_periods pr WHERE pr.id = a.planned_period_id))`;
const O_CU_SQL = (ta: string) => `a.class_id = ${ta}.class_id AND a.o_cho_tu IS NOT NULL AND a.status != 'cancelled'
    AND a.o_cho_tu <= substr(${ta}.effective_to, 1, 10)
    AND ${TUAN_O_CU_SQL(ta)} BETWEEN substr(${ta}.effective_from, 1, 10) AND substr(${ta}.effective_to, 1, 10)
    AND NOT EXISTS (SELECT 1 FROM assessment_scores sc WHERE sc.attempt_id = a.id AND sc.skill = ${ta}.skill AND (sc.band IS NOT NULL OR sc.raw_score IS NOT NULL))`;

/**
 * N71, N550 (chủ SP 29/12): người này còn việc CỦA LỚP này — Case đang mở phát sinh ở lớp (`goc_class_id`), hoặc Báo cáo PH chưa viết xong (sổ nghĩa vụ). Còn thì vẫn xem được
 * trang của lớp dù quá 30 ngày (`xemTam.conViec`), và lớp còn ở mục "Lớp từng dạy" của Danh sách HV. Bài thi trước ngày đổi chưa chấm: `phanCongCu`; bàn giao: `ban_giao_gv`. Chạy ở MỌI request (câu phiên) nên cả hai đi chỉ mục: (chủ, trạng thái) và khoảng của `khoa`.
 */
export const CON_VIEC_LOP_CU_SQL = (nguoi: string, lop: string) => `(EXISTS (SELECT 1 FROM sos_cases scv WHERE scv.owner_user_id = ${nguoi} AND scv.status IN ('open', 'in_progress') AND scv.goc_class_id = ${lop})
  OR EXISTS (SELECT 1 FROM nghia_vu nvv WHERE nvv.khoa > 'viec:bc-ph:' || ${nguoi} || ':' || ${lop} || ':' AND nvv.khoa < 'viec:bc-ph:' || ${nguoi} || ':' || ${lop} || ';' AND nvv.xong_luc IS NULL AND nvv.khong_tinh IS NULL))`;

export const COT_PRINCIPAL = `u.id AS u_id, u.code AS u_code, u.full_name AS u_full_name, u.title AS u_title, u.ngon_ngu AS u_ngon_ngu, u.da_xem_huong_dan AS u_da_xem_hd,
  (SELECT json_group_array(json_array(g.id, g.branch_id, g.role_key, g.role_name, g.branch_name, json(g.perms))) FROM (
     SELECT ur.id, ur.branch_id, r.key AS role_key, r.name_vi AS role_name, b.name AS branch_name,
            (SELECT json_group_array(p.key) FROM role_permissions rp JOIN permissions p ON p.id = rp.permission_id
              WHERE rp.role_id = r.id) AS perms
       FROM user_roles ur JOIN roles r ON r.id = ur.role_id
       LEFT JOIN branches b ON b.id = ur.branch_id
      WHERE ur.user_id = u.id AND ur.status = 'active' ORDER BY ur.id) g) AS u_grants,
  (SELECT json_group_array(json_array(up.branch_id, p.key, b.name))
     FROM user_permissions up
     JOIN permissions p ON p.id = up.permission_id
     LEFT JOIN branches b ON b.id = up.branch_id
    WHERE up.user_id = u.id) AS u_rieng,
  (SELECT json_group_array(json_array(ta.id, ta.class_id, ta.skill, ta.is_core, ta.effective_from, ta.effective_to))
     FROM teacher_assignments ta WHERE ta.user_id = u.id AND ta.status = 'active') AS u_phan_cong,
  (SELECT json_group_array(json_array(ta.id, ta.class_id, ta.skill, ta.effective_from, ta.effective_to))
     FROM teacher_assignments ta WHERE ta.user_id = u.id AND ${PHAN_CONG_CU_SQL('ta')}) AS u_phan_cong_cu,
  (SELECT json_group_array(DISTINCT ta.class_id) FROM teacher_assignments ta WHERE ta.user_id = u.id AND ta.status = 'ended'
      AND (ta.is_core = 1 OR ta.skill IS NOT NULL) AND ${GV_CON_DAY_SQL('ta')}) AS u_lop_pc_het,
  (SELECT json_group_array(json_array(ta.class_id, ta.effective_to)) FROM teacher_assignments ta WHERE ta.user_id = u.id AND ta.status = 'ended' AND ta.is_core = 1) AS u_lop_cn_het,
  (SELECT json_group_array(us.skill) FROM user_skills us WHERE us.user_id = u.id) AS u_ky_nang,
  (SELECT json_group_array(json_array(d.class_id, d.hieu_luc, d.bg_mo, d.id, d.con_viec)) FROM (SELECT x.class_id, x.hieu_luc, x.id,
       EXISTS (SELECT 1 FROM ban_giao_gv b WHERE b.class_id = x.class_id AND b.nguoi_cu = x.nguoi_cu AND b.trang_thai = 'mo') AS bg_mo, ${CON_VIEC_LOP_CU_SQL('x.nguoi_cu', 'x.class_id')} AS con_viec
     FROM doi_phan_cong x WHERE x.nguoi_cu = u.id AND x.trang_thai = 'da_ap' AND x.xem_den IS NOT NULL ORDER BY x.id) d) AS u_xem_tam,
  (SELECT json_group_array(json_array(b.sid, (SELECT e.class_id FROM enrollments e WHERE e.student_id = b.sid AND e.status IN ('active', 'paused')
                                                ORDER BY e.status = 'active' DESC, e.id DESC LIMIT 1))) FROM (
     SELECT DISTINCT sc.student_id AS sid FROM case_interventions iv JOIN sos_cases sc ON sc.id = iv.case_id
      WHERE iv.performer_user_id = u.id AND iv.kind = 'bo_tro_mien_phi' AND iv.status IN ('planned', 'started') AND sc.status != 'done'
        AND sc.student_id IS NOT NULL) b) AS u_bo_tro`;   // N68: `xem_den` có = được xem; tới ngày nào tính bằng `xemCuDen` (bàn giao mở → tới khi xong) · GV-CU-BO-TRO: chỉ mục idx_iv_nguoi_day_bo_tro

/** N83 (PTA rà #2499): lớp thôi làm GVCN trong 30 ngày (N81 — việc quá hạn hơn 30 ngày đã rời Công việc) — tập lớp không phình theo năm. */
export const lopCnHet30 = (p: Principal, homNay: string): number[] =>
  [...new Set((p.lopCnHet ?? []).filter((x) => !x.den || x.den.slice(0, 10) >= addDaysIso(homNay, -30)).map((x) => x.classId))];

export function loadPrincipal(userId: number): Principal {
  const row = db().prepare(`SELECT ${COT_PRINCIPAL} FROM users u WHERE u.id = ?`).get(userId) as any;
  if (!row) throw forbidden('Tài khoản không tồn tại');
  return principalTuDong(row);
}

/** Dòng có các cột `COT_PRINCIPAL` → Principal. */
export function principalTuDong(row: any): Principal {
  const grants: Grant[] = (JSON.parse(row.u_grants) as any[][]).map(([id, branchId, roleKey, roleName, branchName, perms]) => ({
    id, roleKey: VAI_NHU[roleKey] ?? roleKey, roleName, branchId, branchName, permissions: new Set<string>(perms), ...(VAI_NHU[roleKey] ? { vaiThat: roleKey } : {}),
  }));

  /*
   * QUYỀN CẤP RIÊNG CHO CÁ NHÂN (mục 7.3) — thêm vào dưới dạng một GRANT nữa.
   *
   * Ví dụ owner đưa ra: một Quản lý CN Monbay được cấp thêm quyền quan sát toàn hệ thống.
   * Đưa chúng vào cùng danh sách `grants` chứ không thành một đường kiểm tra thứ hai: mọi
   * chỗ hỏi quyền đã đi qua `grants`, nên thêm một đường song song là chắc chắn có chỗ quên
   * kiểm — và chỗ quên kiểm ở một hệ thống phân quyền thì không ai phát hiện ra cho tới lúc
   * ai đó nhìn thấy thứ họ không được nhìn.
   */
  for (const [branchId, permKey, branchName] of JSON.parse(row.u_rieng) as any[][]) {
    grants.push({
      id: -1,
      roleKey: 'granted',
      roleName: 'Quyền cấp riêng',
      branchId,
      branchName,
      permissions: new Set<string>([permKey]),
    });
  }

  const assignments: Assignment[] = (JSON.parse(row.u_phan_cong) as any[][]).map(
    ([id, classId, skill, isCore, effectiveFrom, effectiveTo]) => ({ id, classId, skill, isCore: isCore === 1, effectiveFrom, effectiveTo }),
  );

  const phanCongCu: Assignment[] = (row.u_phan_cong_cu ? JSON.parse(row.u_phan_cong_cu) as any[][] : [])
    .map(([id, classId, skill, effectiveFrom, effectiveTo]) => ({ id, classId, skill, isCore: false, effectiveFrom, effectiveTo }));

  return {
    userId: row.u_id,
    code: row.u_code,
    fullName: row.u_full_name,
    title: row.u_title,
    ngonNgu: row.u_ngon_ngu ?? null,
    daXemHuongDan: Number(row.u_da_xem_hd) || 0,
    kyNang: row.u_ky_nang ? JSON.parse(row.u_ky_nang) : [],
    xemTam: (row.u_xem_tam ? JSON.parse(row.u_xem_tam) as any[][] : []).map(([classId, tu, bgMo, doiId, conViec]) => ({ classId, tu, den: xemCuDen(tu, !!bgMo), doiId,
      ...(conViec ? { conViec: true as const } : phanCongCu.some((a) => a.classId === classId) ? { conViec: 'cham' as const } : {}) })),
    boTro: (row.u_bo_tro ? JSON.parse(row.u_bo_tro) as any[][] : []).map(([studentId, classId]) => ({ studentId, classId: classId ?? null })),
    phanCongCu,
    lopPcHet: row.u_lop_pc_het ? JSON.parse(row.u_lop_pc_het) : [],
    lopCnHet: (row.u_lop_cn_het ? JSON.parse(row.u_lop_cn_het) as [number, string | null][] : []).map(([classId, den]) => ({ classId, den })),
    grants,
    /* `granted` không phải một vai trò — nó chỉ là chỗ chứa quyền cấp riêng. */
    roleKeys: [...new Set(grants.map((g) => g.roleKey).filter((k) => k !== 'granted'))],
    assignments,
  };
}

/** Phân công còn hiệu lực ở ngày này. Xuất ra cho Lịch Test ("Lớp tôi dạy") — không viết lại luật. */
export const activeAt = (a: Pick<Assignment, 'effectiveFrom' | 'effectiveTo'>, date: string) =>
  a.effectiveFrom <= date && (!a.effectiveTo || a.effectiveTo >= date);

/**
 * PR-TD: bảng lớp CẢ BẢNG, nạp một câu lần đầu cần trong request (bảng nhỏ, vài trăm dòng — khác hẳn ghi danh, lớn
 * dần theo năm, nên KHÔNG nạp cả bảng đó). `branchOfClass`/`classIsFastTrack` không nhận `p` (đặc tả hàm cũ) nên
 * không đi qua đối tượng principal được — đọc thẳng bộ nhớ request qua `nho`/`coNho`. TL-NEN: nhớ theo tiến trình, khoá phiên bản DB (`nhoThamChieu`).
 */
export function bangLop(): Map<number, { branchId: number | null; isFastTrack: boolean; ct: string | null }> {
  return nhoThamChieu('bang-lop', () => {
    const map = new Map<number, { branchId: number | null; isFastTrack: boolean; ct: string | null }>();
    for (const r of lopDayDu().values()) map.set(r.id, { branchId: r.branch_id, isFastTrack: !!r.is_fast_track, ct: r.programme_code ?? null });
    return map;
  });
}

/** TL-VIEC: mọi cột bảng lớp, cùng nhớ tiến trình với `bangLop` (0 câu khi phiên bản chưa đổi) — nơi đọc lớp theo mã / trạng thái. CHỈ đọc, không sửa dòng. */
export function lopDayDu(): ReadonlyMap<number, any> {
  return nhoThamChieu('lop-day-du', () => new Map((db().prepare('SELECT * FROM classes').all() as any[]).map((r) => [r.id as number, r])));
}

/**
 * N475: mã lớp HV đang học khi KHÁC lớp của bài — cột đi kèm câu đọc lượt, không thêm câu. NULL: còn học ở lớp của bài (kể cả HV hai ghi danh), hoặc
 * không đang học lớp nào. Chỉ là chữ để nhận ra HV, không mở quyền. `+` trước `class_id`: đi chỉ mục theo HV (1–2 dòng), không quét cả lớp mỗi bài. `a` bí danh lượt. Phải là `function` (không `const`): `attempts.ts` gọi ngay lúc nạp, hai tệp nhập vòng nhau.
 */
export function LOP_NAY_SQL(a: string): string {
  return `(SELECT cn.code FROM enrollments en JOIN classes cn ON cn.id = en.class_id
  WHERE en.student_id = ${a}.student_id AND en.status = 'active'
    AND NOT EXISTS (SELECT 1 FROM enrollments eb WHERE eb.student_id = ${a}.student_id AND +eb.class_id = ${a}.class_id AND eb.status = 'active')
  ORDER BY en.class_id DESC LIMIT 1)`;
}

/**
 * N71 (chủ SP 25/11): lớp còn sinh việc — đang chạy, HOẶC vừa kết thúc (em cuối chuyển đi) trong `NGAY_LOP_XONG_CON_VIEC` ngày: ô S MT0 chấm chéo + việc Admin
 * "Xuất báo cáo PH" của lớp đó không rời ngay ngày lớp kết thúc. Việc GV / QL Báo cáo PH giữ tới khi xong (`lopBcConViec`); nhập điểm có luật riêng (`LOP_CON_VIEC_SQL`).
 * ponytail: chủ SP 25/11 chốt trần 30 ngày từ ngày kết thúc rồi rời (MT0 S chưa chấm sau 30 ngày rời hàng Chấm Speaking; Admin xuất vẫn trong cửa sổ hạn + 7 của
 * việc) — giữ danh sách lớp nhỏ. Cần lâu hơn thì đọc theo ô còn thiếu thay vì theo lớp.
 */
export const NGAY_LOP_XONG_CON_VIEC = 30;
export const lopConViec = (c: { status?: string | null; finished_at?: string | null } | null | undefined, homNay: string): boolean =>
  !!c && (c.status === 'active' || (c.status === 'finished' && !!c.finished_at && c.finished_at.slice(0, 10) >= addDaysIso(homNay, -NGAY_LOP_XONG_CON_VIEC)));

/** TL-VIEC: một dòng phân công `status = 'active'` (mọi lớp, mọi ngày hiệu lực) — bộ lọc ngày / GVCN / trạng thái lớp là của nơi dùng. */
export type DongPhanCong = { id: number; classId: number; userId: number; ten: string; skill: string | null; isCore: boolean;
  effectiveFrom: string; effectiveTo: string | null; branchId: number | null; lopStatus: string; code: string; ct: string | null };

/**
 * TL-VIEC: mọi phân công đang hoạt động, MỘT câu mỗi request. CHỈ trang đọc nhiều lớp (Công việc) gọi; hàm dùng chung đọc qua `phanCongDaNap` — trang một lớp giữ câu theo lớp của nó.
 * ponytail: cả bảng (SCAN ta — mọi chi nhánh, cả phân công đã kết thúc; cỡ bảng lớp × 5) — `nguoiGiuKetQua` nhận PA mọi chi nhánh nên không lọc được theo chi nhánh người xem. Bảng dày lịch sử thì thêm chỉ mục `status`.
 * GIAM-DOC-1011 (B' 12b): nhớ theo tiến trình (`nhoThamChieu`) — trigger phiên bản trên `teacher_assignments`, `classes`, tên / xoá `users` (prTlNen) → 0 câu khi không ai đổi phân công.
 */
export function phanCongDangHoatDong(): readonly DongPhanCong[] {
  return nhoThamChieu('pc-active', () => (db().prepare(
    `SELECT ta.id, ta.class_id, ta.user_id, u.full_name, ta.skill, ta.is_core, ta.effective_from, ta.effective_to,
            c.branch_id, c.status AS lop_status, c.code, c.programme_code
       FROM teacher_assignments ta JOIN classes c ON c.id = ta.class_id JOIN users u ON u.id = ta.user_id
      WHERE ta.status = 'active' ORDER BY ta.id`,
  ).all() as any[]).map((r): DongPhanCong => ({
    id: r.id, classId: r.class_id, userId: r.user_id, ten: r.full_name, skill: r.skill ?? null, isCore: !!r.is_core, effectiveFrom: r.effective_from, effectiveTo: r.effective_to ?? null,
    branchId: r.branch_id ?? null, lopStatus: r.lop_status, code: r.code, ct: r.programme_code ?? null,
  })));
}

/** Phân công đã nạp trong request (`phanCongDangHoatDong`); chưa nạp → null, nơi gọi đọc câu riêng như cũ. Một lần ghi trong GET xoá bộ nhớ → cũng null. */
export const phanCongDaNap = (): readonly DongPhanCong[] | null => (coKhoa('pc-active') ? phanCongDangHoatDong() : null);

function branchOfClass(classId: number): number | null {
  if (coNho() || thamChieuNhoDuoc()) return bangLop().get(classId)?.branchId ?? null;   // TOC-PUT: + request ghi (bảng lớp đã nhớ theo tiến trình)
  return nhoTheoBang(['classes'], `cn-lop:${classId}`, () => (db().prepare('SELECT branch_id FROM classes WHERE id = ?').get(classId) as any)?.branch_id ?? null);   // TD-GHI
}

/** Fast Track hay Normal — sổ SCH-01: quyền dời lịch của giáo viên chỉ mở cho lớp thường. */
function classIsFastTrack(classId: number): boolean {
  if (coNho() || thamChieuNhoDuoc()) return bangLop().get(classId)?.isFastTrack ?? false;
  const r = db().prepare('SELECT is_fast_track FROM classes WHERE id = ?').get(classId) as any;
  return !!r?.is_fast_track;
}

/**
 * Chi nhánh của HV cho luật quyền — ưu tiên CHI NHÁNH ĐANG HỌC (quyết định planning 23/09):
 * còn ghi danh `active` thì chỉ tính chi nhánh của các lớp ĐANG HỌC (+ `students.branch_id`) —
 * ghi danh cũ đã `transferred`/`paused`/`completed` không còn giữ quyền xem ở chi nhánh cũ nữa,
 * để QL chi nhánh MỚI thấy em ngay sau khi chuyển (PR-LT). Em đã nghỉ hẳn/lưu trữ (không còn
 * ghi danh `active` nào) thì giữ luật cũ — mọi chi nhánh từng học, để lịch sử vẫn tra được.
 */
export function branchesOfStudent(studentId: number): number[] {
  /* TOC-PUT: request ghi (lưu điểm lớp thường hỏi ×4 — quyền từng môn) nhớ tới câu ghi chạm bảng nguồn. */
  return nhoTheoBang(['enrollments', 'classes', 'students'], 'hv-cn:' + studentId, () => {
    /* TOC-4: MỘT câu (trước 2–3 câu): k = 0 chi nhánh lớp đang học · 1 mọi lớp từng học · 2 `students.branch_id`. Luật như cũ. */
    const tat = db().prepare(
      `SELECT 0 AS k, b AS b FROM (SELECT DISTINCT c.branch_id AS b FROM enrollments e JOIN classes c ON c.id = e.class_id WHERE e.student_id = ?1 AND e.status = 'active')
       UNION ALL SELECT 1, b FROM (SELECT DISTINCT c.branch_id AS b FROM enrollments e JOIN classes c ON c.id = e.class_id WHERE e.student_id = ?1)
       UNION ALL SELECT 2, branch_id FROM students WHERE id = ?1
       ORDER BY 1, 2`,   /* rà sâu P2 (#2324): thứ tự chi nhánh ổn định — người nhận thẻ ở `yeuCau.ts` khi em ở ≥ 2 chi nhánh */
    ).all(studentId) as { k: number; b: number | null }[];
    const k = tat.some((r) => r.k === 0) ? 0 : 1;
    const set = new Set<number>(tat.filter((r) => r.k === k && r.b != null).map((r) => r.b!));
    const studentBranch = tat.find((r) => r.k === 2)?.b;
    if (studentBranch != null) set.add(studentBranch);
    return [...set];
  });
}

/**
 * QUYEN-THEO-CN (chủ SP 02/11): vai tài khoản nắm ở các chi nhánh này — grant toàn hệ thống (`branchId` null) luôn tính; bỏ quyền cấp riêng.
 * Cho luật theo VAI (vd `coONhapLienHe`) xét đúng chi nhánh của em / lớp, không theo mọi vai của tài khoản (QL MB kiêm GVCN CP ở em CP = GV).
 */
export const vaiTaiChiNhanh = (p: Pick<Principal, 'grants'>, chiNhanh: readonly (number | null)[]): string[] =>
  [...new Set(p.grants.filter((g) => g.roleKey !== 'granted' && (g.branchId === null || chiNhanh.includes(g.branchId))).map((g) => g.roleKey))];
/** Vai ở chi nhánh của em (`branchesOfStudent`, nhớ theo request). */
export const vaiVoiEm = (p: Pick<Principal, 'grants'>, studentId: number) => vaiTaiChiNhanh(p, branchesOfStudent(studentId));
/**
 * PR-27 A1: vai cho luật xem PH (`locLienHe`) — như `vaiVoiEm` nhưng 0 câu khi kết quả không phụ thuộc chi nhánh: không vai nào nhập được liên hệ (GV, BPXL) → [];
 * có vai toàn hệ thống nhập được bất kể vai kèm (Quản trị, QL, TVV) → vai đó. Kết quả luôn bằng `coONhapLienHe(vaiVoiEm(…))`. Chỉ tài khoản nắm vai nhập được ở MỘT SỐ chi nhánh mới đọc chi nhánh em (nhớ theo request).
 * N579: TVV xem hồ sơ nhờ còn việc Trao đổi với PH (`baoPhCuCo`, chỉ đường đọc đã bật cờ) thấy PH như TVV của HV.
 */
export const vaiPhVoiEm = (p: Pick<Principal, 'grants'> & Partial<Principal>, studentId: number): string[] => {
  const nhap = p.grants.filter((g) => g.roleKey !== 'granted' && coONhapLienHe([g.roleKey]));
  const tq = nhap.find((g) => g.branchId === null && (g.roleKey === 'system_admin' || g.roleKey === 'manager' || g.roleKey === 'consultant'));   // vai nhập được BẤT KỂ vai kèm (CX / Admin kiêm GV thì không — `vaiXemHocVien`)
  const vai = !nhap.length ? [] : tq ? [tq.roleKey] : vaiVoiEm(p, studentId);
  return !coONhapLienHe(vai) && nhap.length && baoPhCuCo(p as Principal, PERMISSIONS.STUDENT_VIEW, { studentId }) ? ['consultant'] : vai;
};
/**
 * N412 a4: Ghi chú của HV (`students.note`, lộ trình TVV đã tư vấn) — chỉ TVV và Lead TVV ở chi nhánh của em thấy và sửa; người nhiều vai có một vai đó là đủ.
 * Lead TVV mang `roleKey: 'cx'` nên xét vai THẬT, không dùng `vaiVoiEm` (CX không được xem). Không vai nào hợp → false, 0 câu SQL.
 */
export const xemGhiChuHv = (p: Pick<Principal, 'grants'>, studentId: number): boolean =>
  p.grants.some((g) => (laVaiThat(g, 'consultant') || laVaiThat(g, 'lead_consultant')) && (g.branchId === null || branchesOfStudent(studentId).includes(g.branchId)));

/**
 * N48 (rà bảo mật #1804): lớp em "đang giữ" cho quyền theo PHÂN CÔNG khi ngữ cảnh chỉ có em — ghi danh đang học / tạm dừng + ghi danh CUỐI CÙNG của em
 * (lớp cuối: em Kết thúc học / lưu trữ — GV lớp cuối xem + nhập KQ thi thật như SUA-LUU-TRU, không hạn). Ghi danh đã rời mà em CÓ ghi danh mới hơn (chuyển lớp,
 * lên lớp / sang FT / học lại ở Cuối khoá) KHÔNG còn ở đây — chỉ qua ngoại lệ lớp cũ 30 ngày (`lopCuTamCo`). Trước: mọi ghi danh từng có → GV cũ xem vô hạn.
 */
type GhiDanhXem = { id: number; class_id: number; status: string };
const lopXemTu = (ds: readonly GhiDanhXem[]): number[] => {
  const cuoi = ds.reduce<GhiDanhXem | null>((m, r) => (!m || r.id > m.id ? r : m), null);
  return [...new Set(ds.filter((r) => r.status === 'active' || r.status === 'paused' || r === cuoi).map((r) => r.class_id))];
};
function classesOfStudentXem(studentId: number): number[] {
  return nho('hv-lop-xem:' + studentId, () => lopXemTu(db().prepare('SELECT id, class_id, status FROM enrollments WHERE student_id = ?').all(studentId) as GhiDanhXem[]));
}
function classesOfStudent(studentId: number): number[] {
  return nho('hv-lop:' + studentId, () =>
    (db().prepare('SELECT DISTINCT class_id FROM enrollments WHERE student_id = ?').all(studentId) as any[])
      .map((r) => r.class_id));
}

/**
 * K5-34 (PR-YT4): lớp em ĐANG HỌC — quyền xử lý Ý thức và sửa hồ sơ chỉ theo lớp này, không theo lớp em đã rời.
 * OV-11d (HV-10): ghi danh `paused` (Tạm dừng giữ lớp) vẫn tính — GVCN lớp đó vẫn Quay lại học / Thôi học / sửa hồ sơ / xử lý Ý thức —
 * nhưng CHỈ khi em không có ghi danh `active` nào (em đã sang lớp khác thì lớp giữ cũ không còn quyền).
 */
function classesOfStudentDangHoc(studentId: number): number[] {
  return nho('hv-lop-dh:' + studentId, () =>
    lopDangHocTu(db().prepare(`SELECT class_id, status FROM enrollments WHERE student_id = ? AND status IN ('active', 'paused')`).all(studentId) as any[]));
}

/** Lớp `active`; không có thì lớp `paused` (cùng luật cho `classesOfStudentDangHoc` và `napTruocPhamVi`). */
function lopDangHocTu(rows: { class_id: number; status: string }[]): number[] {
  const active = rows.filter((r) => r.status === 'active');
  return [...new Set((active.length ? active : rows.filter((r) => r.status === 'paused')).map((r) => r.class_id))];
}

/**
 * NẠP TRƯỚC PHẠM VI của một lô HV — chỉ có tác dụng TRONG một request GET (`coNho()` mở); ngoài đó `return` ngay,
 * không tốn một câu SQL nào (phép kiểm gọi thẳng `listCases`/`can` ngoài request vẫn đi từng dòng như trước PR này).
 *
 * Nạp ĐÚNG hai thứ mà `classesOfStudent`/`branchesOfStudent` tính — cùng luật, chỉ đổi nguồn dữ liệu:
 *   · lớp của HV = MỌI ghi danh, mọi trạng thái (không lọc status, y hệt `classesOfStudent`).
 *   · chi nhánh của HV = CHI NHÁNH ĐANG HỌC nếu còn ghi danh `active` (chi nhánh các lớp `active`
 *     ∪ `students.branch_id`), không có ghi danh `active` nào thì lùi về chi nhánh MỌI ghi danh
 *     ∪ `students.branch_id` — đúng luật mới của `branchesOfStudent` (planning 23/09).
 * Mỗi id trong lô ĐỀU được `datNho` (kể cả em không có ghi danh nào → mảng rỗng `[]`), để lần gọi
 * `classesOfStudent`/`branchesOfStudent` sau đó (cùng request) không hỏi DB nữa dù kết quả rỗng. Theo lô 900 id một
 * lần hỏi (giới hạn tham số của một câu `IN`); bỏ id rỗng/trùng/đã có trong bộ nhớ trước khi hỏi.
 */
export function napTruocPhamVi(studentIds: readonly (number | null | undefined)[]): void {
  if (!coNho()) return;
  const idsCanNap = [...new Set(studentIds.filter((id): id is number => id != null))]
    .filter((id) => !coKhoa('hv-lop:' + id) || !coKhoa('hv-cn:' + id) || !coKhoa('hv-lop-dh:' + id) || !coKhoa('hv-roi:' + id) || !coKhoa('hv-lop-xem:' + id));   // N48: + ngày rời lớp
  if (!idsCanNap.length) return;

  const lopCua = new Map<number, number[]>();
  const lopDangHoc = new Map<number, { class_id: number; status: string }[]>();
  const cnDangHoc = new Map<number, Set<number>>();
  const cnMoiGhiDanh = new Map<number, Set<number>>();
  /* Id nào có ÍT NHẤT MỘT ghi danh `active` — quyết định dùng `cnDangHoc` hay lùi về `cnMoiGhiDanh`,
     tách riêng khỏi hai Set trên vì cả hai đều được cộng thêm `students.branch_id` bên dưới (nếu
     dùng `.size` của `cnDangHoc` để quyết thì một em CHỈ có `students.branch_id`, không ghi danh
     active nào, sẽ bị tính nhầm là "đang học"). */
  const coActive = new Set<number>();
  /* GIAM-DOC-0611: lớp đang học = ghi danh `active` id lớn nhất (đúng câu `activeClassOf`, yThuc/access.ts) — nạp cùng câu, hết N+1 (tab Phối hợp SOS của lớp: một câu mỗi em). */
  const lopActive = new Map<number, { eid: number; cid: number }>();
  const roiLop = new Map<number, RoiLop[]>();   // N48: lớp em đã rời (chuyển lớp / lên lớp) + ngày — cùng câu, 0 câu thêm
  const ghiDanh = new Map<number, GhiDanhXem[]>();   // N48: ghi danh để tính lớp "đang giữ" (`classesOfStudentXem`) — cùng câu
  for (const id of idsCanNap) { roiLop.set(id, []); ghiDanh.set(id, []); lopCua.set(id, []); lopDangHoc.set(id, []); cnDangHoc.set(id, new Set()); cnMoiGhiDanh.set(id, new Set()); }

  theoLoJson(idsCanNap, (json) => {   // S5: một tham số JSON (trước TD4: lô 900 tham số)
    /* TD4: ghi danh + `students.branch_id` MỘT câu (trước hai câu mỗi lô) — em không ghi danh nào vẫn ra một dòng (`trang_thai` NULL). */
    for (const r of db()
      .prepare(
        `SELECT s.id AS sid, s.branch_id AS sbid, e.id AS eid, e.class_id AS cid, e.status AS trang_thai, c.branch_id AS bid, substr(e.ended_at, 1, 10) AS roi,
                  CASE WHEN e.status IN ('transferred', 'completed') THEN ${BAN_GIAO_CHUYEN_MO} END AS bg
           FROM students s LEFT JOIN enrollments e ON e.student_id = s.id LEFT JOIN classes c ON c.id = e.class_id
          WHERE s.id IN (${DS_JSON})`,
      )
      .all(json) as any[]) {
      if (r.sbid != null) { cnMoiGhiDanh.get(r.sid)!.add(r.sbid); cnDangHoc.get(r.sid)!.add(r.sbid); }
      if (r.trang_thai == null) continue;
      lopCua.get(r.sid)!.push(r.cid);
      ghiDanh.get(r.sid)!.push({ id: r.eid, class_id: r.cid, status: r.trang_thai });
      if (LA_ROI_LOP(r.trang_thai) && NGAY_HOP_LE(r.roi)) roiLop.get(r.sid)!.push({ classId: r.cid, ngay: r.roi, bgMo: !!r.bg });
      if (r.trang_thai === 'active') {
        coActive.add(r.sid);
        const cu = lopActive.get(r.sid);
        if (!cu || r.eid > cu.eid) lopActive.set(r.sid, { eid: r.eid, cid: r.cid });
      }
      if (r.trang_thai === 'active' || r.trang_thai === 'paused') lopDangHoc.get(r.sid)!.push({ class_id: r.cid, status: r.trang_thai });   // cùng luật `classesOfStudentDangHoc`
      if (r.bid != null) {
        cnMoiGhiDanh.get(r.sid)!.add(r.bid);
        if (r.trang_thai === 'active') cnDangHoc.get(r.sid)!.add(r.bid);
      }
    }
  });

  for (const id of idsCanNap) {
    datNho('hv-lop:' + id, lopCua.get(id)!);
    datNho('hv-lop-dh:' + id, lopDangHocTu(lopDangHoc.get(id)!));
    datNho('hv-cn:' + id, [...(coActive.has(id) ? cnDangHoc.get(id)! : cnMoiGhiDanh.get(id)!)]);
    datNho('lop-dang-hoc:' + id, lopActive.get(id)?.cid ?? null);
    datNho('hv-roi:' + id, roiLop.get(id)!);
    datNho('hv-lop-xem:' + id, lopXemTu(ghiDanh.get(id)!));
  }
}

/**
 * GV SPEAKING CHẤM CHÉO (PR-HSM 30/09; OV-14c chủ SP chốt 18/10): GV Speaking nhập được ô **S** Mock của MỌI lớp Fast Track ở các chi nhánh mà
 * grant vai Giáo viên (có `SCORE_EDIT`) của tài khoản phủ — grant toàn hệ thống → mọi chi nhánh. Không cần phân công từng lớp.
 * Đây chỉ là QUYỀN: `mySkills` (việc / nợ điểm) không đổi — ô S của lớp khác không thành nợ của người này. Lớp thường không áp.
 */
export function lopFtChoGvSpeaking(p: Principal, date = demoToday()): number[] {
  if (!laGvSpeaking(p, date)) return [];
  const gv = grantGvNhapDiem(p);
  const toanHt = gv.some((g) => g.branchId === null);
  const cn = new Set(gv.map((g) => g.branchId));
  return [...bangLop()].filter(([, l]) => l.isFastTrack && l.branchId != null && (toanHt || cn.has(l.branchId))).map(([id]) => id);
}
/**
 * LOP-THUONG-QUYEN (chủ SP 08/11: "MT0 Speaking vẫn là chấm chéo, vẫn phải hiện các lớp khác"): lớp THƯỜNG đang chạy cùng phạm vi chi nhánh với
 * `lopFtChoGvSpeaking` — GV Speaking chấm ô S của lượt **MT0** ở các lớp này. Chỉ MT0: Progress / Final lớp thường không mở (`laGvSpeakingLop` cần `kind`).
 */
export function lopMt0ChoGvSpeaking(p: Principal, date = demoToday()): number[] {
  if (!laGvSpeaking(p, date)) return [];
  const gv = grantGvNhapDiem(p);
  const toanHt = gv.some((g) => g.branchId === null);
  const cn = new Set(gv.map((g) => g.branchId));
  const ds = lopDayDu();
  /* N71: + lớp vừa kết thúc (Cuối khoá chuyển hết em ở tuần Final) — MT0 của lớp đó vẫn chờ chấm S. */
  return [...bangLop()].filter(([id, l]) => !l.isFastTrack && l.branchId != null && lopConViec(ds.get(id), date) && (toanHt || cn.has(l.branchId)))
    .map(([id]) => id);
}
export const grantGvNhapDiem = (p: Pick<Principal, 'grants'>) => p.grants.filter((g) => g.roleKey === 'teacher' && g.permissions.has(PERMISSIONS.SCORE_EDIT));
/**
 * OV-14c: AI LÀ GV SPEAKING — vai Giáo viên có `SCORE_EDIT`, và có kỹ năng `speaking` ở hồ sơ (`user_skills`) HOẶC đang có phân công
 * `speaking` ở một lớp FT. Một luật cho quyền (`lopFtChoGvSpeaking`) và chip "Chấm Speaking" ở Quản trị › Tài khoản.
 */
export function laGvSpeaking(p: Pick<Principal, 'grants' | 'kyNang' | 'assignments'>, date = demoToday()): boolean {
  if (!grantGvNhapDiem(p).length) return false;
  if (p.kyNang?.includes('speaking')) return true;
  return p.assignments.some((a) => a.skill === 'speaking' && activeAt(a, date) && !!bangLop().get(a.classId)?.isFastTrack);
}
/**
 * L4 / 2.5 (chủ SP 13/11): CÙNG định nghĩa `laGvSpeaking` cho câu SQL (ô chọn người chấm, kiểm `performerUserId`) — điều kiện thêm cho tài khoản `u`
 * đã có vai giáo viên: kỹ năng S ở hồ sơ HOẶC phân công `speaking` đang hiệu lực ngày `ngay` ở một lớp FT. `ngay` do máy sinh (ISO), không phải chữ người dùng.
 */
export function sqlGvSpeaking(u: string, ngay = demoToday()): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(ngay)) throw new Error(`sqlGvSpeaking: ngày không hợp lệ ${ngay}`);
  return `(EXISTS (SELECT 1 FROM user_skills us WHERE us.user_id = ${u}.id AND us.skill = 'speaking')
    OR EXISTS (SELECT 1 FROM teacher_assignments ta JOIN classes c ON c.id = ta.class_id AND c.is_fast_track = 1
      WHERE ta.user_id = ${u}.id AND ta.skill = 'speaking' AND ta.status = 'active' AND ta.effective_from <= '${ngay}' AND (ta.effective_to IS NULL OR ta.effective_to >= '${ngay}')))`;
}
/** Lớp FT: mọi lượt (chỉ có Mock). Lớp thường: chỉ khi biết lượt là MT0 (`kind`) — không biết thì đóng. */
const laGvSpeakingLop = (p: Principal, classId: number, date?: string, kind?: string | null) =>
  lopFtChoGvSpeaking(p, date).includes(classId) || (kind === 'mt0' && lopMt0ChoGvSpeaking(p, date).includes(classId));
/**
 * S-CHEO-CN (chủ SP 16/11, N7): lớp chi nhánh KHÁC (ngoài grant vai GV) mà GV Speaking chấm S khi cần — FT mọi lớp, lớp thường đang chạy (MT0).
 * Chỉ cho hàng đợi "Chi nhánh khác" (`baiChamSpeaking(…, { cnKhac })`) và quyền SỬA ô S (`laGvSpeakingSua`); KHÔNG mở xem lớp / Lịch Test / Kế hoạch Test.
 */
export function lopSChiNhanhKhac(p: Principal, date = demoToday()): number[] {
  if (!laGvSpeaking(p, date)) return [];
  const gv = grantGvNhapDiem(p);
  if (gv.some((g) => g.branchId === null)) return [];
  const cn = new Set(gv.map((g) => g.branchId));
  const ds = lopDayDu();
  return [...bangLop()].filter(([id, l]) => l.branchId != null && !cn.has(l.branchId) && (l.isFastTrack || lopConViec(ds.get(id), date))).map(([id]) => id);   // N71
}
/**
 * Quyền SỬA ô S chấm chéo (`editableSkills`, `scoreEditPath`): chi nhánh mình (`laGvSpeakingLop`) + S-CHEO-CN chi nhánh khác — CHỈ khi biết lượt là
 * Mock (lớp FT) hoặc MT0 (lớp thường đang chạy). Nơi không gửi loại lượt (S Ex `chamDuoc`, ô "GV chấm" không rõ đợt) giữ cùng chi nhánh (N10 không đổi).
 */
const laGvSpeakingSua = (p: Principal, classId: number, date?: string, kind?: string | null) => {
  if (laGvSpeakingLop(p, classId, date, kind)) return true;
  if (kind !== 'mock' && kind !== 'mtp' && kind !== 'mt0') return false;
  const l = bangLop().get(classId);
  return !!l && l.branchId != null && laGvSpeaking(p, date)
    && (kind !== 'mt0' ? l.isFastTrack : !l.isFastTrack && lopConViec(lopDayDu().get(classId), date ?? demoToday()));   // N71: lớp vừa kết thúc vẫn chấm S MT0
};

/** PR-S4F: xem lượt MT để CHẤM — `ATTEMPT_VIEW` hoặc GV Speaking chấm S chéo (lớp FT; lớp thường khi lượt MT0 — `kind`). Chỉ dùng ở đường chấm. */
export function coTheXemLuotCham(p: Principal, ctx: Ctx & { kind?: string | null }): boolean {
  return can(p, PERMISSIONS.ATTEMPT_VIEW, ctx) || !!(ctx.classId && laGvSpeakingLop(p, ctx.classId, ctx.date, ctx.kind)) || giuOCu(p, ctx.classId);   // N71 · Q2: GV cũ còn bài chưa chấm
}
/** N71 · Q2: phạm vi lượt của đường chấm + lớp GV cũ còn bài thi chưa chấm (`phanCongCu`) — Công việc, Lịch Test của họ tới khi xong. Không mở hồ sơ / danh sách khác. */
export function themLopCu(p: Principal, s: Scope): Scope {
  if (s.all || !p.phanCongCu?.length) return s;
  return { ...s, none: false, classIds: [...new Set([...s.classIds, ...p.phanCongCu.map((a) => a.classId)])] };
}
export function requireXemLuotCham(p: Principal, ctx: Ctx & { kind?: string | null }, message: string) {
  if (!coTheXemLuotCham(p, ctx)) require_(p, PERMISSIONS.ATTEMPT_VIEW, ctx, message);
}
/**
 * LOP-CU (chủ SP 11/11) — Hành trình: GV / GVCN ĐANG DẠY em (phân công hiệu lực hôm nay ở lớp em đang học — `classesOfStudentDangHoc`) mở hồ sơ lượt
 * của lớp CŨ của em — CHỈ XEM. Không mở theo grant chi nhánh (Quản lý chi nhánh khác) hay xem tạm (GV cũ). Chỉ dùng ở đường xem MỘT lượt
 * (`attemptDetail`, `regularAttemptDetail`); mọi quyền sửa (nhập điểm, huỷ, dời, nhận xét) vẫn kiểm theo lớp của lượt nên không mở thêm.
 */
export function xemLuotQuaLopDangHoc(p: Principal, studentId: number, date = demoToday()): boolean {
  if (!p.assignments.some((a) => activeAt(a, date))) return false;   // không phân công nào: khỏi đọc ghi danh
  const lop = classesOfStudentDangHoc(studentId);
  return p.assignments.some((a) => activeAt(a, date) && lop.includes(a.classId));
}
/** Phạm vi DANH SÁCH của đường chấm (Lịch Test, Test › Điểm theo lớp): `scopeFor(ATTEMPT_VIEW)` + lớp FT GV Speaking chấm S chéo. */
export function scopeXemLuotCham(p: Principal, date = demoToday()): Scope {
  const s = themLopCu(p, scopeFor(p, PERMISSIONS.ATTEMPT_VIEW));
  const lopS = s.all ? [] : lopFtChoGvSpeaking(p, date);
  /* OV-14c: GV Speaking không phân công lớp nào (`scopeFor` rỗng) vẫn có phạm vi chấm = các lớp FT này. */
  return lopS.length ? { ...s, none: false, classIds: [...new Set([...s.classIds, ...lopS])] } : s;
}

/** VAI-0 (N77): phạm vi danh sách Lịch Test tuần — BPXL xem mọi chi nhánh ("thấy HẾT LỊCH của các CN khác"); nơi khác (Điểm theo lớp…) giữ `scopeXemLuotCham`. */
export function scopeLichTest(p: Principal, date = demoToday()): Scope {
  const s = scopeXemLuotCham(p, date);
  return p.grants.some((g) => g.roleKey === 'scheduler' && g.permissions.has(PERMISSIONS.TEST_VIEW)) ? { ...s, all: true, none: false } : s;
}

/** Chi nhánh mà ngữ cảnh đang nói tới. */
function ctxBranches(ctx: Ctx): number[] {
  const set = new Set<number>();
  if (ctx.branchId) set.add(ctx.branchId);
  if (ctx.classId) { const b = branchOfClass(ctx.classId); if (b) set.add(b); }
  if (ctx.studentId) for (const b of branchesOfStudent(ctx.studentId)) set.add(b);
  return [...set];
}

/** Phân công môn `a` phủ ô nhập `skill` — lớp thường một môn `writing` phủ W1 / W2 của MT0 (PR-MT0, như `hasAssignment`). */
export const khopMon = (a: string | null, skill: string): boolean => a === skill || (a === 'writing' && (skill === 'writing1' || skill === 'writing2'));
/**
 * N71 · Q2: GV CŨ còn giữ bài đã thi chưa chấm ở lớp `classId` (môn `skill` nếu nêu) — `phanCongCu`. Chỉ mở xem lớp + nhập điểm môn đó; việc nào của ai
 * vẫn theo người lúc thi (`oCuaToi`). Hết bài chưa chấm → dòng rời `phanCongCu` ở lần đọc phiên sau.
 */
export function giuOCu(p: Principal, classId: number | null | undefined, skill?: string | null): boolean {
  if (!classId || !p.phanCongCu?.length) return false;
  return p.phanCongCu.some((a) => a.classId === classId && (skill === undefined || (!!skill && khopMon(a.skill, skill))));
}
/**
 * N71 · Q2 (P1-3): `SCORE_EDIT` của GV cũ CHỈ ở ô họ giữ lúc thi — ngữ cảnh phải nêu ô (`attemptId`); không nêu (cờ cả lớp, danh sách) → không mở.
 * GV cũ Reading không nhập được ô Reading thi sau ngày đổi (của GV mới).
 */
function giuODangGhi(p: Principal, ctx: Ctx): boolean {
  if (!ctx.classId || !ctx.skill || !giuOCu(p, ctx.classId, ctx.skill)) return false;
  const tuan = ctx.attemptId ? tuanThiCuaO(ctx.attemptId, ctx.skill) : null;
  return !!tuan && laNguoiGiuO(p, ctx.classId, ctx.skill, tuan, ctx.date ?? demoToday());
}

/** Giáo viên có được phân công đúng lớp (và đúng kỹ năng nếu ngữ cảnh nêu kỹ năng) không? */
export function hasAssignment(p: Principal, ctx: Ctx, need: 'any' | 'skill' | 'core'): boolean {
  const date = ctx.date ?? demoToday();
  const classIds = ctx.classId ? [ctx.classId] : ctx.studentId ? classesOfStudentXem(ctx.studentId) : [];
  if (!classIds.length) return false;
  const mine = p.assignments.filter((a) => activeAt(a, date) && classIds.includes(a.classId));
  if (!mine.length) return false;
  if (need === 'core') return mine.some((a) => a.isCore);
  /* PR-MT0: lớp thường phân công `writing` (một môn) — MT0 nhập W1, W2 như Mock nên GV Writing của lớp nhập cả hai ô. */
  if (need === 'skill') return ctx.skill ? mine.some((a) => a.skill === ctx.skill || (a.skill === 'writing' && (ctx.skill === 'writing1' || ctx.skill === 'writing2'))) : false;
  return true;
}

/**
 * K5-34, M-08 (PR-YT4): GVCN của lớp em ĐANG HỌC. Ngữ cảnh chỉ có `studentId` → chỉ lớp có ghi danh `active` / `paused` (GVCN lớp cũ mất quyền
 * ngay khi em chuyển lớp; em Tạm dừng vẫn có GVCN lớp giữ chỗ — OV-11d). Ngữ cảnh có `classId` → như `hasAssignment`.
 */
function coreDangHoc(p: Principal, ctx: Ctx): boolean {
  if (ctx.classId || !ctx.studentId) return hasAssignment(p, ctx, 'core');
  const lop = classesOfStudentDangHoc(ctx.studentId);
  const date = ctx.date ?? demoToday();
  return p.assignments.some((a) => a.isCore && activeAt(a, date) && lop.includes(a.classId));
}

/** Grant này có phủ ngữ cảnh không? Grant toàn hệ thống phủ mọi thứ. */
function grantCovers(g: Grant, ctx: Ctx): boolean {
  if (g.branchId === null) return true;
  const branches = ctxBranches(ctx);
  if (!branches.length) return ctx.anyScope === true;
  return branches.every((b) => b === g.branchId);
}

/** N140 (rà #2683): còn VAI (grant có `permission`) phủ chi nhánh của ngữ cảnh — không xét phân công lớp. Người giữ Case cũ không còn dạy lớp em nhưng vẫn phải còn vai ở chi nhánh. */
export function coVaiPhu(p: Principal, permission: string, ctx: Ctx): boolean {
  return p.grants.some((g) => g.permissions.has(permission) && grantCovers(g, ctx));
}

/**
 * PC-GV-A: GV CŨ CHỈ XEM lớp cũ (chủ SP 30/10) — tối thiểu 1 tuần từ hiệu lực (PR-B kéo tới khi xong bàn giao). Ngữ cảnh lớp, hoặc em
 * (mọi lớp em từng ghi danh, như `hasAssignment`), trong [hiệu lực, `den`]. Chỉ mở `ATTEMPT_VIEW` + `STUDENT_VIEW` — mọi quyền sửa không đổi.
 */
export function xemTamCo(p: Principal, ctx: Ctx): boolean {
  if (!p.xemTam?.length) return false;
  const date = ctx.date ?? demoToday();
  const lop = ctx.classId ? [ctx.classId] : ctx.studentId ? classesOfStudent(ctx.studentId) : [];
  /* N550: chỉ khi hỏi theo LỚP (trang của lớp, Case của HV ở lớp đó); hồ sơ HV giữ luật riêng. */
  const conViec = !!ctx.classId;
  return p.xemTam.some((x) => x.tu <= date && lop.includes(x.classId) && (date <= x.den || (conViec && conViecCu(p, x, date))));
}
/** N550: còn việc cũ của lớp. Bài chưa chấm đã chuyển người đang dạy (N225) hoặc giao người khác (N287) thì không còn là việc của GV cũ. */
const conViecCu = (p: Principal, x: NonNullable<Principal['xemTam']>[number], date: string): boolean => x.conViec === true || (x.conViec === 'cham' && conBaiCham(p, x.classId, date));
/** N550: request GHI không dùng phần xem kéo dài nhờ việc cũ — nhiều đường ghi chỉ hỏi "được xem lớp" (tạo việc, ghi chú…). Gọi một chỗ, lúc nhận người của request (auth.ts). */
export const boXemConViec = (p: Principal): Principal => (p.xemTam?.some((x) => x.conViec) ? { ...p, xemTam: p.xemTam.map(({ conViec: _bo, ...x }) => x) } : p);
/** N550: lớp chỉ còn mở được nhờ việc cũ (đã quá hạn xem N68) — web không mời giao việc ở đó. */
export const chiXemConViec = (p: Principal, classId: number): boolean => can(p, PERMISSIONS.ATTEMPT_VIEW, { classId }) && !can(boXemConViec(p), PERMISSIONS.ATTEMPT_VIEW, { classId });

/**
 * GV-CU-BO-TRO (chủ SP 13/11, A): QUYỀN TẠM của Người dạy PA Bổ trợ miễn phí đang chạy (GV cũ sau khi em chuyển lớp) — CHỈ `ATTEMPT_VIEW` + `STUDENT_VIEW`:
 * ngữ cảnh có em → đúng em đó (hồ sơ HV, Case chứa PA); chỉ có lớp → lớp em đang học (hồ sơ lớp mới, chỉ xem). Không theo chi nhánh (em đổi chi nhánh vẫn giữ),
 * hết khi PA khép / huỷ (Mini Test ghi xong khép PA). Ghi Kết quả / Mini Test đi luật riêng (`quyenBoTro`, `quyenGhiMiniTest` — performer); mọi quyền sửa khác không đổi.
 */
export function boTroTamCo(p: Principal, permission: string, ctx: Ctx): boolean {
  if (!p.boTro?.length || (permission !== PERMISSIONS.ATTEMPT_VIEW && permission !== PERMISSIONS.STUDENT_VIEW)) return false;
  if (!p.grants.some((g) => g.permissions.has(permission))) return false;
  if (ctx.studentId) return p.boTro.some((b) => b.studentId === ctx.studentId);
  return !!ctx.classId && p.boTro.some((b) => b.classId === ctx.classId);
}

/**
 * GV-CU-BO-TRO [XM-2] (PTA 13/11): người xem vào lớp CHỈ nhờ quyền tạm người dạy bổ trợ → tập em mở được hồ sơ (em mình dạy); em khác hiện tên chữ thường
 * (`xemHoSo: false` ở roster / bảng điểm lớp), không link dẫn tới 403. `null` = xem lớp bằng quyền thật (0 câu SQL).
 * Lỗi chủ SP 02/12 "tên HV không bấm được" (tái hiện trên bản chép thật): GV CHẤM S CHÉO (hoặc GV cũ còn bài chưa chấm — `coTheXemLuotCham`) mở bảng điểm
 * lớp không dạy, tên là link mà hồ sơ HV trả 403 → MỘT luật chung: người xem không có quyền xem lượt của lớp thì em chỉ là link khi CÙNG quyền hồ sơ HV
 * (`STUDENT_VIEW`, như `studentProfile`) cho phép — hỏi từng em, nhớ theo em; đường thường (dạy lớp) không hỏi thêm.
 */
export function emChiXemBoTro(p: Principal, classId: number): { has(studentId: number): boolean } | null {
  const coBoTro = !!p.boTro?.some((b) => b.classId === classId);
  if (can(coBoTro ? khongQuyenTam(p) : p, PERMISSIONS.ATTEMPT_VIEW, { classId })) return null;
  const boTro = new Set((p.boTro ?? []).map((b) => b.studentId));
  const nho = new Map<number, boolean>();
  return { has: (sid) => boTro.has(sid) || (nho.get(sid) ?? nho.set(sid, can(p, PERMISSIONS.STUDENT_VIEW, { studentId: sid })).get(sid)!) };
}

/** PC-GV-A: lớp GV cũ CHỈ XEM ở ngày này (còn hạn, không còn phân công nào ở lớp đó) — mỗi lớp một dòng, `den` muộn nhất. */
export function lopXemTam(p: Principal, date = demoToday()): { classId: number; den: string }[] {
  const dang = new Set(p.assignments.filter((a) => activeAt(a, date)).map((a) => a.classId));
  const m = new Map<number, string>();
  for (const x of p.xemTam ?? []) {
    if (x.tu > date || dang.has(x.classId)) continue;
    const den = conViecCu(p, x, date) ? XEM_TOI_KHI_XONG : x.den;
    if (date > den) continue;
    if (!m.has(x.classId) || m.get(x.classId)! < den) m.set(x.classId, den);
  }
  return [...m].map(([classId, den]) => ({ classId, den }));
}

/**
 * N48 (chủ SP 16/11, audit câu 3): GV KHÔNG dạy em vẫn bị chặn; NGOẠI LỆ theo dõi — GV / GVCN lớp CŨ của em (phân công còn hiệu lực ở ngày em rời lớp đó:
 * chuyển lớp, lên lớp sau Cuối khoá) xem CHỈ ĐỌC hồ sơ em tới `xemCuDen(ngày rời, phiếu bàn giao chuyển lớp chưa xác nhận)` (N68: 30 ngày hoặc tới khi bàn giao xong). Chỉ `ATTEMPT_VIEW` + `STUDENT_VIEW` có `studentId` (đúng em đó);
 * mọi quyền sửa không đổi (ghi theo lớp đang học — GV lớp cũ không có). Mẫu như `xemTamCo` / `boTroTamCo`; hỏi SAU khi quyền thật không cho (0 câu ở đường thường).
 * Ngày rời đọc cùng câu ghi danh `napTruocPhamVi` (danh sách); một em lẻ: một câu nhỏ, nhớ theo request.
 */
type RoiLop = { classId: number; ngay: string; bgMo: boolean };
/** N68: em rời lớp `e.class_id` mà phiếu bàn giao chuyển lớp từ lớp đó còn là việc (cùng hằng với thẻ Bàn giao quá hạn). */
const BAN_GIAO_CHUYEN_MO = `EXISTS (SELECT 1 FROM lenh_chuyen_lop l WHERE l.student_id = e.student_id AND l.lop_nguon_id = e.class_id AND ${PHIEU_BAN_GIAO_MO_SQL('l')})`;
const LA_ROI_LOP = (st: string | null | undefined) => st === 'transferred' || st === 'completed';
/** Rà #1804: `ended_at` trống / sai dạng (dữ liệu cũ) → bỏ dòng (không ngoại lệ), không ném RangeError. */
const NGAY_HOP_LE = (d: unknown): d is string => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d) && !Number.isNaN(Date.parse(d));
function roiLopCua(studentId: number): RoiLop[] {
  return nho('hv-roi:' + studentId, () => (db().prepare(
    `SELECT e.class_id AS classId, substr(e.ended_at, 1, 10) AS ngay, ${BAN_GIAO_CHUYEN_MO} AS bgMo
       FROM enrollments e WHERE e.student_id = ? AND e.status IN ('transferred', 'completed') AND e.ended_at IS NOT NULL`,
  ).all(studentId) as any[]).filter((r) => NGAY_HOP_LE(r.ngay)).map((r) => ({ classId: r.classId, ngay: r.ngay, bgMo: !!r.bgMo })));
}
/** Lớp cũ người xem dạy em (còn trong hạn xem) — `den` = ngày cuối được xem. null = không phải ngoại lệ lớp cũ. */
export function lopCuXem(p: Principal, studentId: number, date = demoToday()): { classId: number; den: string } | null {
  if (!p.assignments.length) return null;
  let tot: { classId: number; den: string } | null = null;
  for (const r of roiLopCua(studentId)) {
    const den = xemCuDen(r.ngay, r.bgMo);
    if (date < r.ngay || date > den || !p.assignments.some((a) => a.classId === r.classId && activeAt(a, r.ngay))) continue;
    if (!tot || den > tot.den) tot = { classId: r.classId, den };
  }
  return tot;
}
/**
 * N359 ③: HV đã rời lớp `classId` mà GV / GVCN ĐANG dạy lớp còn thấy ở cuối bảng HV — cùng thời hạn `xemCuDen` với `lopCuXem`. Vai khác → rỗng (0 câu).
 * HV đang học lại chính lớp này không còn là HV cũ. `daDay` = người xem dạy lớp đúng ngày HV rời (mở được hồ sơ HV — N48). MỘT câu theo lớp.
 */
export function hvRoiLop(p: Principal, classId: number, date = demoToday()): { ghiDanh: number; studentId: number; den: string; lopMoi: string | null; daDay: boolean }[] {
  const pc = p.assignments.filter((a) => a.classId === classId);
  if (!pc.some((a) => activeAt(a, date))) return [];
  return (db().prepare(
    `SELECT e.id, e.student_id AS sid, substr(e.ended_at, 1, 10) AS ngay, ${BAN_GIAO_CHUYEN_MO} AS bgMo,
            (SELECT c.code FROM enrollments x JOIN classes c ON c.id = x.class_id WHERE x.student_id = e.student_id AND x.status = 'active' ORDER BY x.id DESC LIMIT 1) AS lopMoi
       FROM enrollments e JOIN students s ON s.id = e.student_id
      WHERE e.class_id = ? AND e.status IN ('transferred', 'completed') AND e.ended_at IS NOT NULL AND s.archived_at IS NULL
        AND e.id = (SELECT MAX(m.id) FROM enrollments m WHERE m.class_id = e.class_id AND m.student_id = e.student_id)`,
  ).all(classId) as any[]).filter((r) => NGAY_HOP_LE(r.ngay) && r.ngay <= date)
    .map((r) => ({ ghiDanh: r.id, studentId: r.sid, den: xemCuDen(r.ngay, !!r.bgMo), lopMoi: r.lopMoi ?? null, daDay: pc.some((a) => activeAt(a, r.ngay)) }))
    .filter((r) => date <= r.den);
}
function lopCuTamCo(p: Principal, permission: string, ctx: Ctx): boolean {
  if (p.khongLopCu || !ctx.studentId || (permission !== PERMISSIONS.ATTEMPT_VIEW && permission !== PERMISSIONS.STUDENT_VIEW)) return false;
  if (!p.grants.some((g) => g.roleKey === 'teacher' && g.permissions.has(permission))) return false;
  return lopCuXem(p, ctx.studentId, ctx.date ?? demoToday()) !== null;
}
/** N48: người xem vào hồ sơ em CHỈ nhờ ngoại lệ lớp cũ (quyền thật không cho xem lớp đang học của em) → hồ sơ chỉ đọc + nhãn "Lớp cũ · chỉ xem". */
export function chiXemLopCu(p: Principal, studentId: number, classId: number | null): { den: string; lopId: number } | null {
  if (canGoc(boXemConViec(p), PERMISSIONS.ATTEMPT_VIEW, { classId, studentId })) return null;
  const x = lopCuXem(p, studentId);
  return x ? { den: x.den, lopId: x.classId } : null;
}

/**
 * N295 ㉖ (chủ SP 20/12): GVCN LỚP ĐẾN đọc hồ sơ HV từ lúc quyết định chuyển lớp được CHỐT (`lenh_chuyen_lop` 'cho'; đề xuất chưa duyệt không tính) — khuôn `lopCuTamCo`:
 * chỉ `ATTEMPT_VIEW` + `STUDENT_VIEW`, đúng HV đó. Đọc thẳng bảng quyết định nên huỷ / đổi lớp đến là hết ngay; HV đã vào lớp thì quyền thật lo.
 * Phân công GVCN bắt đầu từ ngày SAU vẫn tính (lớp chưa khai giảng), đã kết thúc thì không. Một câu mỗi request cho mọi HV sắp vào (0 câu khi không là GVCN lớp nào).
 */
export function lopDenXem(p: Principal, studentId: number): { lop: string; tuan: string } | null {
  return lopGvcnConDay(p).length ? xemTruoc(p).hv.get(studentId) ?? null : null;
}
const lopGvcnConDay = (p: Principal): number[] => {
  const homNay = demoToday();
  return p.assignments.filter((a) => a.isCore && (!a.effectiveTo || a.effectiveTo >= homNay)).map((a) => a.classId);
};
/** Hai quyền xem trước đọc CÙNG một câu mỗi request: HV sắp vào lớp mình chủ nhiệm (`lopDenXem`) + lớp mình sắp nhận (`lopSapNhan`). */
function xemTruoc(p: Principal): { hv: Map<number, { lop: string; tuan: string }>; lop: Map<number, { khoa: string; tu: string }[]> } {
  return nho('xem-truoc:' + p.userId, () => {
    const hv = new Map<number, { lop: string; tuan: string }>(), lop = new Map<number, { khoa: string; tu: string }[]>();
    for (const r of db().prepare(
      `SELECT 'hv' AS loai, l.student_id AS id, c.code AS chu, l.tuan_bat_dau AS tu, l.id AS stt FROM lenh_chuyen_lop l JOIN classes c ON c.id = l.lop_dich_id
        WHERE l.trang_thai = 'cho' AND l.lop_dich_id IN (${DS_JSON})
       UNION ALL SELECT 'lop', d.class_id, d.khoa, d.hieu_luc, d.id FROM doi_phan_cong d JOIN classes c ON c.id = d.class_id AND c.status = 'active'
        WHERE d.trang_thai = 'cho' AND d.nguoi_moi = ?
       ORDER BY tu, stt`,
    ).all(JSON.stringify(lopGvcnConDay(p)), p.userId) as { loai: 'hv' | 'lop'; id: number; chu: string; tu: string }[]) {
      if (r.loai === 'hv') hv.set(r.id, { lop: r.chu, tuan: r.tu });
      else (lop.get(r.id) ?? lop.set(r.id, []).get(r.id)!).push({ khoa: r.chu, tu: r.tu });
    }
    return { hv, lop };
  });
}
function lopDenTamCo(p: Principal, permission: string, ctx: Ctx): boolean {
  if (p.khongLopCu || !ctx.studentId || (permission !== PERMISSIONS.ATTEMPT_VIEW && permission !== PERMISSIONS.STUDENT_VIEW)) return false;
  if (!p.grants.some((g) => g.roleKey === 'teacher' && g.permissions.has(permission))) return false;
  return lopDenXem(p, ctx.studentId) !== null;
}
/** N295 ㉖: người xem vào hồ sơ CHỈ nhờ là GVCN lớp sắp vào → nhãn "Sắp vào {lớp} · chỉ xem". */
export function chiXemLopDen(p: Principal, studentId: number, classId: number | null): { lop: string; tuan: string } | null {
  return canGoc(boXemConViec(p), PERMISSIONS.ATTEMPT_VIEW, { classId, studentId }) ? null : lopDenXem(p, studentId);
}

/**
 * N407 ② (Đợt 25b): GV SẮP NHẬN LỚP — lịch đổi GV đang chờ (`doi_phan_cong` 'cho') ghi người này là người mới → xem trước lớp đó và HV đang học ở đó. Khuôn `lopDenTamCo`:
 * chỉ `ATTEMPT_VIEW` + `STUDENT_VIEW`, không vào danh sách (`khongLopCu`). Đọc thẳng lịch chờ nên huỷ / thay / Hoàn tác là hết ngay; tới hạn thì phân công thật lo. Chung một câu với `lopDenXem`.
 */
export function lopSapNhan(p: Principal): Map<number, { khoa: string; tu: string }[]> {
  return p.grants.some((g) => g.roleKey === 'teacher') ? xemTruoc(p).lop : new Map();
}
function sapNhanCo(p: Principal, permission: string, ctx: Ctx): boolean {
  if (p.khongLopCu || (!ctx.classId && !ctx.studentId) || (permission !== PERMISSIONS.ATTEMPT_VIEW && permission !== PERMISSIONS.STUDENT_VIEW)) return false;
  if (!p.grants.some((g) => g.roleKey === 'teacher' && g.permissions.has(permission))) return false;
  const lop = lopSapNhan(p);
  return lop.size > 0 && (ctx.classId ? [ctx.classId] : classesOfStudentDangHoc(ctx.studentId!)).some((id) => lop.has(id));
}

/**
 * N368 ④ (chủ SP 23/12): GV XEM hồ sơ HV lớp khác CÙNG chi nhánh — chỉ khi đường gọi đã bật cờ (`moXemCaCn`), chỉ `ATTEMPT_VIEW` + `STUDENT_VIEW`, chỉ khi hỏi theo HV
 * (ngữ cảnh chỉ có lớp thì không). Khuôn `lopCuTamCo`: mọi quyền ghi không đổi.
 */
function xemCaCnCo(p: Principal, permission: string, ctx: Ctx): boolean {
  if (!p.xemCaCn || p.khongLopCu || !ctx.studentId || (permission !== PERMISSIONS.ATTEMPT_VIEW && permission !== PERMISSIONS.STUDENT_VIEW)) return false;
  return p.grants.some((g) => g.roleKey === 'teacher' && g.permissions.has(permission) && grantCovers(g, { studentId: ctx.studentId }));
}
/**
 * N579 (chủ SP 31/12): TVV còn GIỮ việc Trao đổi với PH đang mở của HV nay ở chi nhánh khác XEM được hồ sơ HV đó (để gọi PH). Khuôn `xemCaCnCo`, cùng cờ `moXemCaCn`: chỉ các đường đọc của trang
 * Hồ sơ HV, chỉ `ATTEMPT_VIEW` + `STUDENT_VIEW`, chỉ khi hỏi theo HV; đường ghi, danh sách, xuất Excel không bật cờ. Đọc thẳng việc nên xong, bỏ, giao người khác là hết ngay. Việc không giao tay thì người
 * giữ theo luật luôn có vai ở chi nhánh của HV (`nguoiGiuBaoPh`), quyền thật lo. Việc GIAO TAY (`giao_boi`) cho TVV chưa từng đứng tên HV thì không mở hồ sơ
 * (`tvvCuLamNot` để trống `giao_boi`). Một câu mỗi request cho mọi HV (chỉ mục `idx_viec_bao_ph_giao`).
 */
const hvConBaoPh = (uid: number): ReadonlySet<number> => nho('hv-bao-ph:' + uid, () => new Set((db().prepare(
  `SELECT DISTINCT v.student_id AS id FROM viec_bao_ph v JOIN students s ON s.id = v.student_id WHERE v.phu_trach_id = ? AND v.trang_thai = 'mo' AND (v.giao_boi IS NULL OR s.consultant_user_id = v.phu_trach_id)`).all(uid) as { id: number }[]).map((r) => r.id)));
function baoPhCuCo(p: Principal, permission: string, ctx: Ctx): boolean {
  if (!p.xemBaoPh || p.khongLopCu || !ctx.studentId || (permission !== PERMISSIONS.ATTEMPT_VIEW && permission !== PERMISSIONS.STUDENT_VIEW)) return false;
  return p.grants.some((g) => laVaiThat(g, 'consultant') && g.permissions.has(permission)) && hvConBaoPh(p.userId).has(ctx.studentId);
}
/** N368 ④, N579: người xem vào hồ sơ CHỈ nhờ cùng chi nhánh, hoặc nhờ còn việc Trao đổi với PH → nhãn "Chỉ xem". */
export function chiXemCaCn(p: Principal, studentId: number, classId: number | null): boolean {
  return (xemCaCnCo(p, PERMISSIONS.STUDENT_VIEW, { studentId }) || baoPhCuCo(p, PERMISSIONS.STUDENT_VIEW, { studentId })) && !canGoc(boXemConViec(p), PERMISSIONS.ATTEMPT_VIEW, { classId, studentId })
    && !lopCuXem(p, studentId) && !lopDenXem(p, studentId);
}

/**
 * Ràng buộc thêm cho vai trò Giáo viên. Giáo viên không có quyền nào về lịch, và GVCN
 * không vì chủ nhiệm mà có quyền sửa mọi kỹ năng.
 */
/**
 * N219 A2 (khuôn 1.2, chủ SP 13/12 — N217): QUYỀN ĐI CÙNG VIỆC — người đang giữ Case (`ctx.nguoiGiu`) sửa / hoàn thành / ghi Kết quả PA của Case đó dù em đã rời lớp,
 * lớp cũ đã kết thúc hay họ không dạy kỹ năng. Vẫn phải còn VAI (grant có quyền, phủ chi nhánh — `canGoc`): nghỉ / mất vai thì không (Head làm thay, E-3).
 * Giới hạn: em chuyển sang chi nhánh khác mà người giữ không có vai ở đó → không qua (grant không phủ).
 */
function giuViec(p: Principal, permission: string, ctx: Ctx): boolean {
  if (ctx.nguoiGiu == null || ctx.nguoiGiu !== p.userId) return false;
  if (permission === PERMISSIONS.SOS_EDIT || permission === PERMISSIONS.DISCIPLINE_MANAGE) return true;   // N219 A3: + việc Ý thức / Phối hợp / Hỏi tình hình / việc chính SOS
  /* Chốt Case giữ C02 / RB-6: chỉ người ĐÃ DẠY đúng kỹ năng của Case (GVCN với Case không kỹ năng) cho em ở một lớp em từng học — kể cả phân công đã kết thúc.
     Chủ Case là GVCN dự phòng (lớp không có GV kỹ năng) vẫn không đóng Case trái môn. Một câu, nhớ theo request. */
  if (permission !== PERMISSIONS.CASE_CLOSE || !ctx.studentId) return false;
  const sid = ctx.studentId, skill = ctx.skill ?? null;
  return nho(`da-day:${p.userId}:${sid}:${skill}`, () => !!db().prepare(
    `SELECT 1 FROM teacher_assignments ta JOIN enrollments e ON e.class_id = ta.class_id AND e.student_id = ?
      WHERE ta.user_id = ? AND ta.status IN ('active', 'ended')
        AND COALESCE(substr(e.ended_at, 1, 10), '9999') > substr(e.started_at, 1, 10)   -- rà A2 (3): bỏ ghi danh huỷ (chưa học ngày nào)
        AND ta.effective_from < COALESCE(substr(e.ended_at, 1, 10), '9999') AND COALESCE(ta.effective_to, '9999') >= substr(e.started_at, 1, 10)   -- dạy TRONG lúc HV học lớp đó (C02)
        AND (CASE WHEN ? IS NULL THEN ta.is_core = 1 ELSE ta.skill IN (?, CASE WHEN ? IN ('writing1', 'writing2') THEN 'writing' END) END) LIMIT 1`,
  ).get(sid, p.userId, skill, skill, skill));
}
function teacherAllows(p: Principal, permission: string, ctx: Ctx): boolean {
  /* PTA rà #2907 (4): `giuViec` xét quyền THẬT (`khongQuyenTam`) — quyền tạm (Bổ trợ, GV lớp cũ chỉ xem, N71 ghi nốt) không mở sửa cả Case. */
  return teacherAllowsGoc(p, permission, ctx) || giuViec(khongQuyenTam(p), permission, ctx);   // luật cũ (không câu SQL) trước — câu `giuViec` chỉ khi cần
}
function teacherAllowsGoc(p: Principal, permission: string, ctx: Ctx): boolean {
  switch (permission) {
    // Nhập điểm: phải đúng kỹ năng được phân công ở đúng lớp.
    case PERMISSIONS.SCORE_EDIT:
      return hasAssignment(p, ctx, 'skill') || giuODangGhi(p, ctx);
    case PERMISSIONS.ESTIMATE_EDIT:
      return hasAssignment(p, ctx, 'skill');

    // Xem: chỉ trong lớp được phân công, bất kỳ môn nào (xem KHÔNG cần đúng môn).
    case PERMISSIONS.ATTEMPT_VIEW:
      /* PR-S4F: GV Speaking chấm S chéo KHÔNG mở ở đây (mở cho mọi lần kiểm có classId: Case, tín hiệu, roster…) — chỉ mở ở hai đường
         chấm `attemptDetail` / `classScoreSheet` (`requireXemLuotCham`) và Lịch Test (`lopFtChoGvSpeaking`). */
      return ctx.anyScope === true || hasAssignment(p, ctx, 'any') || xemTamCo(p, ctx);
    case PERMISSIONS.STUDENT_VIEW:
      return ctx.anyScope === true || hasAssignment(p, ctx, 'any') || xemTamCo(p, ctx);

    /*
     * BÁO VẤN ĐỀ MỚI (sổ §13.12: "GV trong lớp có thể báo vấn đề") — rộng, bất kỳ môn nào
     * trong lớp, khớp `ATTEMPT_VIEW`/`STUDENT_VIEW`. Đây KHÔNG phải AUTH-01 — báo được không
     * có nghĩa sửa/xử lý được, đó là `SOS_EDIT` ngay dưới.
     */
    case PERMISSIONS.SOS_REPORT:
      return ctx.anyScope === true || hasAssignment(p, ctx, 'any');

    /*
     * SỬA/XỬ LÝ MỘT CASE ĐÃ CÓ (AUTH-01) — tách khỏi cụm "xem", siết đúng phạm vi:
     *
     *   Học thuật (ctx.skill có giá trị)  → đúng kỹ năng mình dạy (`hasAssignment(..., 'skill')`)
     *   Ý thức (ctx.skill rỗng)           → chỉ GVCN (`hasAssignment(..., 'core')`)
     *
     * C02: GVCN cũng chỉ qua được nhánh Học thuật ở đúng kỹ năng mình dạy (trước đây GVCN qua cả hai nhánh). `hasAssignment`
     * với `need='skill'` đã tự trả `false` khi `ctx.skill` rỗng — nên thiếu truyền `ctx.skill`
     * ở nơi gọi là KHOÁ HẾT chứ không phải MỞ HẾT; nơi gọi phải truyền đúng.
     */
    case PERMISSIONS.SOS_EDIT:
      if (ctx.anyScope === true) return true;
      /* C02 (đã chốt 20/09/2026): GVCN KHÔNG xử lý Case học thuật trái môn — chỉ đúng kỹ năng mình dạy. */
      if (C02_GVCN_XU_LY_CASE_TRAI_MON === ('gvcn-ca-lop' as string)) {
        return hasAssignment(p, ctx, 'core') || hasAssignment(p, ctx, 'skill');
      }
      return ctx.skill ? hasAssignment(p, ctx, 'skill') : hasAssignment(p, ctx, 'core');

    /*
     * Ý THỨC (PR-J, thiet-ke/Y_THUC_VI_PHAM_VA_BIEN_PHAP.md mục 6). C02 KHÔNG áp ở đây — vi phạm không thuộc kỹ năng nào.
     *
     *   Ghi vi phạm (V01)     mọi giáo viên có phân công dạy lớp đó, kể cả trái môn
     *   Xử lý (V10, B01)      chỉ GVCN của lớp đó: sửa/hủy vi phạm của người khác, tạo · sửa · xác nhận · xoá biện pháp
     */
    case PERMISSIONS.VIOLATION_RECORD:
      return ctx.anyScope === true || hasAssignment(p, ctx, 'any');
    case PERMISSIONS.DISCIPLINE_MANAGE:
      return ctx.anyScope === true || coreDangHoc(p, ctx);

    /*
     * SỬA HỒ SƠ HỌC VIÊN: CHỈ GVCN, và chỉ học viên của chính lớp mình chủ nhiệm.
     *
     * Trước PR15 việc này thuộc Admin chi nhánh. Vai đó đã bỏ, và người thật sự nắm tình
     * hình từng em là giáo viên chủ nhiệm, nên quyền về tay họ. GVBM thì KHÔNG: dạy một kỹ
     * năng không cho ai căn cứ để sửa target, đầu vào hay kế hoạch thi của học viên.
     *
     * Đây cũng không phải cửa sau để nhập điểm hay chốt lịch MT — hai quyền đó vẫn đứng
     * riêng và vẫn theo phân công kỹ năng / vai Quản lý như cũ.
     */
    case PERMISSIONS.STUDENT_EDIT:
    case PERMISSIONS.STUDENT_EDIT_INFO:
    case PERMISSIONS.STUDENT_ADD:
      return ctx.anyScope === true || coreDangHoc(p, ctx);

    /*
     * DỜI LỊCH MỘT KỸ NĂNG (sổ SCH-01) — CHỈ lớp thường, và CHỈ GVCN (mọi môn của lớp mình
     * chủ nhiệm) hoặc GVBM (đúng môn mình dạy). Fast Track chủ động vẫn là việc của Quản lý —
     * `PLAN_WEEK` giữ nguyên, không đụng ở đây.
     */
    case PERMISSIONS.SCHEDULE_MOVE: {
      const classIds = ctx.classId ? [ctx.classId] : ctx.studentId ? classesOfStudent(ctx.studentId) : [];
      if (!classIds.length || classIds.some((id) => classIsFastTrack(id))) return false;
      return hasAssignment(p, ctx, 'core') || hasAssignment(p, ctx, 'skill');
    }

    /*
     * PR-QU (chủ sản phẩm 04/10) — HOÀN THÀNH CASE: Case học thuật (`ctx.skill` có) → GV dạy ĐÚNG kỹ năng đó ở lớp của em; GVCN cũng chỉ
     * khi chính mình dạy kỹ năng đó (C02). Case Ý thức (không kỹ năng) → GVCN lớp em đang học. Nơi gọi PHẢI truyền `skill` của Case.
     */
    case PERMISSIONS.CASE_CLOSE:
      return ctx.skill ? hasAssignment(p, ctx, 'skill') : coreDangHoc(p, ctx);

    /* PR-QU (A): GVCN phân công GV bộ môn — chỉ lớp mình chủ nhiệm, phải nêu `classId` (không có lớp thì không suy được). */
    case PERMISSIONS.CLASS_ASSIGN_SUBJECT:
      return !!ctx.classId && isCoreTeacherOf(p, ctx.classId, ctx.date ?? demoToday());

    default:
      return true;
  }
}

export function can(p: Principal, permission: string, ctx: Ctx = {}): boolean {
  return canGoc(p, permission, ctx) || lopCuTamCo(p, permission, ctx) || lopDenTamCo(p, permission, ctx)   // N48, N295 ㉖: ngoại lệ lớp cũ / lớp sắp vào chỉ hỏi khi quyền thật không cho
    || sapNhanCo(p, permission, ctx)   // N407 ②: GV sắp nhận lớp
    || xemCaCnCo(p, permission, ctx) || baoPhCuCo(p, permission, ctx);   // N368 ④, N579: chỉ đường GET đã bật cờ
}
/**
 * VAI-0 (N77, chủ SP 26/11 "cứ cho xếp hết toàn bộ"): quyền LỊCH của BPXL phủ MỌI chi nhánh — xem / xếp / dời lịch Test ở chi nhánh nào cũng được. Quyền khác của
 * BPXL (Học viên & Lớp, Công việc) vẫn theo chi nhánh gán; chi nhánh gán = màn mặc định + nhận việc tự động. Đường ghi điểm hỏi `qlDiem` (bỏ grant BPXL) — không mở.
 */
/* `attempt.view` KHÔNG vào đây (mở nó là mở Học viên & Lớp, bảng điểm, Phân tích… mọi chi nhánh) — Lịch Test tuần mở riêng ở `scopeXemLuotCham`. */
export const QUYEN_LICH_BPXL: ReadonlySet<string> = new Set([PERMISSIONS.PLAN_WEEK, PERMISSIONS.SCHEDULE_MOVE, PERMISSIONS.TEST_VIEW]);
const lichMoiCn = (g: Grant, permission: string) => g.roleKey === 'scheduler' && QUYEN_LICH_BPXL.has(permission);
/** VAI-0 (N77): chi nhánh mặc định của BPXL thuần (mọi grant xếp lịch đều là BPXL gán chi nhánh) — trang Test mở đúng chi nhánh mình khi không chọn; null = không đặt. */
export function cnMacDinhBpxl(p: Principal): number | null {
  const lich = p.grants.filter((g) => g.permissions.has(PERMISSIONS.PLAN_WEEK) || g.permissions.has(PERMISSIONS.TEST_VIEW));
  if (!lich.length || lich.some((g) => g.roleKey !== 'scheduler' || g.branchId === null)) return null;
  return lich[0].branchId;
}
function canGoc(p: Principal, permission: string, ctx: Ctx): boolean {
  /* `class.assign_subject` là quyền SUY RA: không vai nào được cấp, grant `teacher` mang nó ngầm và `teacherAllows` siết về GVCN lớp đó. */
  const suyRaGv = permission === PERMISSIONS.CLASS_ASSIGN_SUBJECT;
  if (boTroTamCo(p, permission, ctx)) return true;
  for (const g of p.grants) {
    if (!g.permissions.has(permission) && !(suyRaGv && g.roleKey === 'teacher')) continue;
    if (!grantCovers(g, ctx) && !lichMoiCn(g, permission)) continue;
    if (g.roleKey === 'teacher' && !teacherAllows(p, permission, ctx)) continue;
    return true;
  }
  return false;
}

/** RA-2511 Q3 (N52): ai đổi được chương trình / lịch MT mặc định của lớp (Thông tin lớp) — `class.edit` KHÔNG tính grant CX; N496 ⑪: + Admin chi nhánh lớp. Cờ web `viewer.canDoiChuongTrinh` cùng hàm. */
export const duocDoiChuongTrinhLop = (p: Principal, classId: number): boolean => can(boVaiCx(p), PERMISSIONS.CLASS_EDIT, { classId }) || laAdminCua(p, { classId });

/**
 * SUA-LICH-LOP (chủ SP 06/11): ai sửa được LỊCH lớp thường (tuần khai giảng, tuần Progress, tuần Final) — QL / Quản trị (`class.edit`), Admin chi nhánh
 * của lớp, và GVCN lớp đó (phân công `is_core` còn hiệu lực). Quyền HẸP, suy từ vai + phân công (như `class.assign_subject`): KHÔNG mở `class.edit`
 * (đổi lớp, chương trình, kết thúc…). Lớp FT: `class.edit` và Admin chi nhánh lớp (N496 ⑪), không GVCN / BPXL. Cờ nút `viewer.canEditSchedule` và máy chủ `setClassProgress` dùng chung hàm này.
 */
export function duocSuaLichLop(p: Principal, classId: number): boolean {
  if (can(boVaiCx(p), PERMISSIONS.CLASS_EDIT, { classId })) return true;   // N52: lịch lớp = lịch Test — CX (class.edit để sửa lớp) không đổi
  const ctx = { classId };
  if (laAdminCua(p, ctx)) return true;
  if (classIsFastTrack(classId)) return false;
  /* BPXL-1 (N57): Chuyên viên Xếp lịch sửa lịch lớp thường như Admin (lớp FT: không). */
  return p.grants.some((g) => (g.roleKey === 'scheduler' || grantCovers(g, ctx)) && (g.roleKey === 'scheduler' || (g.roleKey === 'teacher' && isCoreTeacherOf(p, classId))));   // VAI-0 (N77): BPXL mọi chi nhánh
}

/** [XM 2] chủ SP 11/11: Admin (`office_admin`) có phạm vi phủ ngữ cảnh (chi nhánh của em / lớp) — quyền HẸP suy từ vai, như `duocSuaLichLop`. */
export function laAdminCua(p: Principal, ctx: Ctx): boolean {
  return p.grants.some((g) => g.roleKey === 'office_admin' && grantCovers(g, ctx));
}

/**
 * N461 (chủ SP 25/12): ai đổi được GV của lớp — `class.assign`, hoặc Admin đúng chi nhánh. Lớp đã kết thúc: lúc lưu hỏi Mở lại lớp (`duocKetThucLop`, N499 ①).
 * Quyền HẸP: không cấp `class.assign` cho Admin vì quyền đó còn mở sửa kỹ năng hồ sơ GV, gán BPXL, việc "Case chưa có người".
 */
export const phanCongGvDuoc = (p: Principal, ctx: Ctx): boolean => can(p, PERMISSIONS.CLASS_ASSIGN, ctx) || laAdminCua(p, ctx);

/** N496 ⑪ (chủ SP 26/12): ai tạo được lớp ở chi nhánh — `class.create`, hoặc Admin phụ trách chi nhánh đó (quyền HẸP suy từ vai, N143: không cấp `class.create`). */
export const duocTaoLop = (p: Principal, branchId: number): boolean => can(p, PERMISSIONS.CLASS_CREATE, { branchId }) || laAdminCua(p, { branchId });

/** N496 ⑪: ai thêm được HV vào lớp — `student.add` (GVCN: lớp mình), hoặc Admin chi nhánh lớp. Xoá HV vẫn `cycle.edit`. */
export const duocThemHv = (p: Principal, classId: number): boolean => can(p, PERMISSIONS.STUDENT_ADD, { classId }) || laAdminCua(p, { classId });
/** N496 ⑪: ai sửa được số lớp, chương trình ở Thông tin lớp — `class.edit`, hoặc Admin chi nhánh lớp. N499 ①: cả ghi chú lớp. KHÔNG mở Cuối khoá, xoá lớp. */
export const duocSuaThongTinLop = (p: Principal, classId: number): boolean => can(p, PERMISSIONS.CLASS_EDIT, { classId }) || laAdminCua(p, { classId });
/** N499 ① (chủ SP 26/12): ai kết thúc / mở lại được lớp — `class.edit`, hoặc Admin chi nhánh lớp. Xoá lớp vẫn chỉ `class.edit` (N143). */
export const duocKetThucLop = (p: Principal, classId: number): boolean => can(p, PERMISSIONS.CLASS_EDIT, { classId }) || laAdminCua(p, { classId });

/** N286 (chủ SP 19/12): TVV (`consultant`) được gán chi nhánh của em / lớp — chỉ mở Chuyển lớp (`duocChuyenLop`); tách khỏi `laAdminCua` để không kéo quyền khác của Admin. */
export function laTvvChiNhanh(p: Principal, ctx: Ctx): boolean {
  return p.grants.some((g) => g.roleKey === 'consultant' && grantCovers(g, ctx));
}

/**
 * DUONG-LUI-2 (B1-14): câu chặn nhập điểm theo người — QL / Admin (có quyền nhập hộ ở chi nhánh mình) gặp em chi nhánh khác thì nói đúng lý do + bước tiếp,
 * không nhận câu dành cho GV.
 */
export const CHU_CHAN_NHAP_DIEM = (p: Principal): string => (can(p, PERMISSIONS.SCORE_OVERRIDE, { anyScope: true }) || qlDiem(p, { anyScope: true })   // AU-2111 B1-09: Head nhập hộ bằng `qlDiem`
  ? 'Học viên ở chi nhánh khác — Head chi nhánh của HV nhập điểm.'
  : 'Bạn chỉ nhập được điểm của kỹ năng mình được phân công.');

/**
 * PR-24 (K4-19…): tên các vai ĐANG có quyền `quyen`, cho câu chặn — đọc bảng quyền thật (Quản trị sửa được trong app), không viết cứng. `them` = vai có
 * quyền hẹp ngoài bảng (Admin chuyển lớp N143, Head sửa danh bạ tutor TU13). Không kể Quản trị hệ thống (luôn làm được) trừ khi chỉ mình vai đó.
 * Một câu SQL — chỉ gọi khi đã chặn.
 */
export function vaiDuocPhep(quyen: string, them: readonly Role[] = []): ChuKhoa {
  const co = new Set<string>([...them, ...(db().prepare(
    `SELECT r.key FROM role_permissions rp JOIN roles r ON r.id = rp.role_id JOIN permissions pm ON pm.id = rp.permission_id WHERE pm.key = ?`,
  ).all(quyen) as { key: string }[]).map((r) => r.key)]);
  let vai = ROLES.filter((k) => co.has(k) && k !== 'system_admin');
  if (!vai.length) vai = ['system_admin'];
  return ghepChu(vai.map((_, i) => `{v${i}}`).join(', '), Object.fromEntries(vai.map((k, i) => [`v${i}`, ROLE_LABEL[k]])));
}

export function require_(p: Principal, permission: string, ctx: Ctx = {}, message?: string) {
  if (!can(p, permission, ctx)) {
    throw forbidden(message ?? 'Bạn không có quyền thực hiện thao tác này.', {
      hint: explain(p, permission, ctx),
    });
  }
}

export function explain(p: Principal, permission: string, ctx: Ctx): string {
  const holders = p.grants.filter((g) => g.permissions.has(permission));
  if (!holders.length) {
    if (permission === PERMISSIONS.PLAN_WEEK) return 'Chỉ Head mới chốt được tuần MT.';
    return 'Vai trò hiện tại của bạn không có chức năng này.';
  }
  if (holders.every((g) => g.roleKey === 'teacher')) {
    if (permission === PERMISSIONS.SCORE_EDIT) return 'Bạn chỉ nhập được điểm của kỹ năng mình được phân công.';
    if (permission === PERMISSIONS.ESTIMATE_EDIT) return 'Bạn chỉ ước lượng được kỹ năng mình được phân công.';
    if (permission === PERMISSIONS.SOS_EDIT) {
      return 'Bạn chỉ sửa/xử lý được Case đúng kỹ năng mình dạy — Case Ý thức thì chỉ GVCN.';
    }
    if (permission === PERMISSIONS.SCHEDULE_MOVE) {
      return 'Bạn chỉ dời được lịch lớp thường mình phụ trách — Fast Track vẫn do Head xếp.';
    }
    if (permission === PERMISSIONS.VIOLATION_RECORD) return 'Bạn chỉ ghi được vi phạm của học viên trong lớp mình được phân công.';
    if (permission === PERMISSIONS.CASE_CLOSE) {
      return 'Bạn chỉ hoàn thành được Case đúng môn mình dạy — Case Ý thức thì chỉ GVCN của lớp.';
    }
    if (permission === PERMISSIONS.DISCIPLINE_MANAGE) {
      return 'Chỉ giáo viên chủ nhiệm của lớp (hoặc Head) mới xử lý được Ý thức; giáo viên bộ môn chỉ ghi và xem.';
    }
    return 'Bạn chỉ thao tác được trong lớp mình được phân công.';
  }
  return 'Đối tượng này nằm ngoài chi nhánh bạn được cấp quyền.';
}

// ---------------------------------------------------------------- phạm vi cho danh sách

/**
 * N218 (chủ SP 13/12): Chuyên viên Xếp lịch xem bảng Phân tích "Test + SOS" MỌI chi nhánh. Chỉ dùng cho `/phan-tich/tong-hop[/o]` và ô Lớp của bảng đó
 * (`/ref/classes?muc=test-sos`) — không phải quyền Phân tích chung. Người không phải BPXL: trả nguyên `p`.
 */
export function xemTestSos(p: Principal): Principal {
  if (!p.grants.some((g) => g.roleKey === 'scheduler' && g.permissions.has(PERMISSIONS.ATTEMPT_VIEW))) return p;
  const moiCn: Grant = { id: 0, roleKey: 'scheduler', roleName: '', branchId: null, branchName: null, permissions: new Set([PERMISSIONS.ANALYSIS_VIEW, PERMISSIONS.ATTEMPT_VIEW]) };
  return { ...p, grants: [...p.grants, moiCn] };
}
export type Scope = { all: boolean; branchIds: number[]; classIds: number[]; none: boolean };

/** Tập chi nhánh/lớp người dùng được xem với một permission. */
export function scopeFor(p: Principal, permission: string, date = demoToday()): Scope {
  const branchIds = new Set<number>();
  const classIds = new Set<number>();
  let all = false;
  let found = false;

  for (const g of p.grants) {
    if (!g.permissions.has(permission)) continue;
    found = true;
    if (g.roleKey === 'teacher') {
      /* PC-GV-A (PTA 30/10): lớp GV cũ chỉ xem (`xemTam`) KHÔNG vào phạm vi danh sách — không tính vào việc / chỉ số của GV cũ; trang
         Học viên & Lớp liệt kê riêng (`lopXemTam`, "Chỉ xem · đã bàn giao"), mở hồ sơ qua `can` (`xemTamCo`). */
      for (const a of p.assignments) if (activeAt(a, date)) classIds.add(a.classId);
      continue;
    }
    if (g.branchId === null || lichMoiCn(g, permission)) all = true;   // VAI-0 (N77): lịch BPXL mọi chi nhánh
    else branchIds.add(g.branchId);
  }
  return {
    all,
    branchIds: [...branchIds],
    classIds: [...classIds],
    none: !found || (!all && !branchIds.size && !classIds.size),
  };
}

/** Mảnh SQL lọc theo phạm vi, dùng alias lớp `c`. */
export function classScopeSql(scope: Scope, alias = 'c'): { sql: string; params: unknown[] } {
  if (scope.all) return { sql: '1=1', params: [] };
  const parts: string[] = [];
  const params: unknown[] = [];
  /*
   * S5: GIỮ danh sách `?,?,…` — đổi sang json_each làm SQLite đổi kế hoạch: `classes` theo idx_class_status thay idx_class_branch, và câu
   * "Chốt tuần MT" của Công việc (OR với `o_cho_tu`) bỏ chỉ mục cờ idx_attempt_o_cho_lop (TD7b đỏ). Danh sách ngắn (số lớp / chi nhánh của người xem).
   */
  if (scope.branchIds.length) {
    parts.push(`${alias}.branch_id IN (${scope.branchIds.map(() => '?').join(',')})`);
    params.push(...scope.branchIds);
  }
  if (scope.classIds.length) {
    parts.push(`${alias}.id IN (${scope.classIds.map(() => '?').join(',')})`);
    params.push(...scope.classIds);
  }
  return parts.length ? { sql: '(' + parts.join(' OR ') + ')', params } : { sql: '1=0', params: [] };
}

/**
 * Các kỹ năng người dùng được nhập điểm ở một lớp.
 * Gồm cả đường nhập bù (`score.override`) để văn phòng còn sửa được khi GVBM vắng — xem O05.
 */
export function editableSkills(p: Principal, classId: number, skills: readonly string[], luot?: LuotQuyen,
  /** PR-XLMT (rà #126): dựng "VIỆC nhập điểm" — bỏ vế Quản lý sửa mọi lúc (quyền sửa ô không phải việc của Quản lý). */
  chiViec = false): string[] {
  const lichSu = !!luot?.lich_su;
  const qlLichSu = lichSu && qlDiem(p, { classId });
  /* `today` từ nơi gọi (danh sách) — không hỏi ngày nghiệp vụ lại cho từng lượt. */
  const gvcnLichSu = lichSu && !qlLichSu && isCoreTeacherOf(p, classId, luot!.today);
  return skills.filter(
    (skill) => can(p, PERMISSIONS.SCORE_EDIT, { classId, skill })
      || qlLichSu || gvcnLichSu
      || can(p, PERMISSIONS.SCORE_OVERRIDE, { classId })
      /* PR-XLMT (chủ sản phẩm chốt 29/09): Quản lý sửa/xoá điểm có lý do (RB-5) ở MỌI lúc, không chỉ sau hoàn tất. */
      || (!chiViec && qlDiem(p, { classId }))
      /* PR-HSM (chủ sản phẩm 30/09): GV Speaking chấm S chéo lớp FT — quyền, không phải việc. S-CHEO-CN (16/11): cả chi nhánh khác. */
      || (!chiViec && skill === 'speaking' && laGvSpeakingSua(p, classId, luot?.today, luot?.kind)),
  );
}

/**
 * PR-MT (K5-31, Q8, T34): lượt MT cụ thể đang xét quyền — MT cũ thì GVCN của lớp và Quản lý (xếp tuần được lớp đó) nhập / sửa / xoá
 * mọi ô ở cả bốn kỹ năng (PR-MTa T22 thay "GVCN chỉ ô trống"); lý do tuỳ chọn.
 */
export type LuotQuyen = { lich_su: number; today?: string; kind?: string | null };

/**
 * KỸ NĂNG LÀ VIỆC CỦA CHÍNH NGƯỜI NÀY — chỉ đường PHÂN CÔNG, không tính đường sửa hộ.
 *
 * Khác `editableSkills` ở đúng một chỗ, và chỗ đó là cả vấn đề (mục 3.3):
 *
 *   ĐƯỢC PHÉP SỬA  Quản trị hệ thống và Quản lý có quyền sửa điểm mọi kỹ năng để gỡ sự cố.
 *   LÀ VIỆC CỦA TÔI  chỉ kỹ năng người đó được PHÂN CÔNG dạy ở chính lớp đó.
 *
 * Trộn hai thứ này lại thì mở màn Tổng quan lên, Quản trị hệ thống thấy mình đang nợ điểm
 * của cả trung tâm — kể cả những lớp chưa phân công ai. Một danh sách việc như thế không ai
 * đọc, và lớp thật sự thiếu giáo viên thì chìm nghỉm trong đó. Lớp thiếu người đã có nhãn
 * "Thiếu GV ..." riêng ở danh sách lớp; đó mới là việc cần làm, và nó là việc PHÂN CÔNG.
 */
export function mySkills(p: Principal, classId: number, skills: readonly string[]): string[] {
  return skills.filter((skill) => can(p, PERMISSIONS.SCORE_EDIT, { classId, skill }));
}

/**
 * CÁC KỸ NĂNG dời được lịch ở một lớp (sổ SCH-01) — Quản lý/Quản trị dời được mọi kỹ năng
 * (kể cả Fast Track); giáo viên chỉ dời được ở lớp thường, đúng phần mình phụ trách
 * (`SCHEDULE_MOVE` đã tự chặn Fast Track và khớp GVCN/GVBM — xem `teacherAllows`).
 */
export function moveableSkills(p: Principal, classId: number, skills: readonly string[]): string[] {
  if (can(p, PERMISSIONS.PLAN_WEEK, { classId })) return [...skills];
  return skills.filter((skill) => can(p, PERMISSIONS.SCHEDULE_MOVE, { classId, skill }));
}

/**
 * PHẠM VI MỞ RA MẶC ĐỊNH. Ai có dạy thì thấy việc của mình trước — người vừa dạy vừa quản
 * vẫn mở ở "việc của tôi", vì việc của mình mới là thứ không ai làm thay được.
 */
/** N65 (chủ SP 22/11): trang XEM chung — Head / Quản trị (kể cả kiêm GV) luôn thấy cả phạm vi theo quyền, không có "Lớp tôi dạy". CX / BPXL / Admin giữ như cũ. */
export const laHeadHoacQt = (p: Principal): boolean => p.roleKeys.some((k) => k === 'manager' || k === 'system_admin');
/** N198: Head (vai như Head — GĐCN) hoặc Quản trị có grant phủ ngữ cảnh — người duy nhất sửa MT của lộ trình đã kết thúc. */
export const laHeadQtCua = (p: Principal, ctx: Ctx): boolean =>
  p.grants.some((g) => (g.roleKey === 'manager' || g.roleKey === 'system_admin') && grantCovers(g, ctx));

export function defaultWorkScope(p: Principal): WorkScope {
  const today = demoToday();
  return p.assignments.some((a) => activeAt(a, today)) ? 'mine' : 'managed';
}

/** Người dùng đang sửa điểm bằng đường nào — dùng để ghi nhật ký cho đúng. 'lich_su' = lượt MT cũ + (Quản lý lớp, hoặc GVCN lớp — mọi ô, PR-MTa T22). */
export function scoreEditPath(p: Principal, classId: number, skill: string,
  attempt?: { lich_su: number; kind?: string | null; id?: number;
    /** N484: đường LƯU điểm / nhận xét của đúng một ô — chỉ ở đó người chấm cũ của ô "chưa chấm" (`giuBaiQuaHan`) được vào; Vắng, Huỷ điểm, Khôi phục không gửi. */ chamBu?: boolean }): 'assigned' | 'lich_su' | 'override' | null {
  if (can(p, PERMISSIONS.SCORE_EDIT, { classId, skill, attemptId: attempt?.id })) return 'assigned';   // N71 · Q2: ô của lượt (GV cũ)
  /* PR-HSM: GV Speaking chấm S chéo lớp FT cùng chi nhánh — nhật ký như nhập điểm thường (`score.edit`), tên GV chấm ghi ở ô. */
  if (skill === 'speaking' && laGvSpeakingSua(p, classId, undefined, attempt?.kind)) return 'assigned';
  /* Đợt 7 · Việc 2 (N287 ③): người được giao việc Nhập điểm (kể cả chi nhánh khác, không phân công) nhập đúng ô của việc — lớp · bài · tuần thi · người giữ theo luật. */
  if (attempt?.id && giaoCham().lop(p.userId, classId) && duocGiaoO(p, classId, skill, tuanThiCuaO(attempt.id, skill), attempt.kind, demoToday())) return 'assigned';
  if (attempt?.chamBu && attempt.id && giuBaiQuaHan(p, { classId, attemptId: attempt.id, skill, kind: attempt.kind }, demoToday())) return 'assigned';
  if (attempt?.lich_su === 1 && (qlDiem(p, { classId }) || isCoreTeacherOf(p, classId))) return 'lich_su';
  /* PR-XLMT (chủ sản phẩm chốt 29/09): Quản lý (xếp lịch được lớp đó) sửa điểm qua đường `override` ở mọi lúc — RB-5 vẫn đòi lý do. */
  if (can(p, PERMISSIONS.SCORE_OVERRIDE, { classId }) || qlDiem(p, { classId })) return 'override';
  return null;
}

export function isCoreTeacherOf(p: Principal, classId: number, date = demoToday()): boolean {
  return p.assignments.some((a) => a.classId === classId && a.isCore && activeAt(a, date));
}

/**
 * Người này CÓ DẠY lớp đó không — chủ nhiệm hay bộ môn đều tính.
 *
 * Khác hẳn "có quyền ghi nhận xử lý": Admin chi nhánh ghi hộ được việc CS gọi phụ huynh,
 * nhưng không phải người quyết phương án học thuật cho một em. Màn việc dùng đúng cái này
 * để không giao cho văn phòng một việc chuyên môn mà họ không có căn cứ để làm.
 */
export function teachesClass(p: Principal, classId: number | null, date = demoToday()): boolean {
  if (!classId) return false;
  return p.assignments.some((a) => a.classId === classId && activeAt(a, date));
}

export function permissionSummary(p: Principal) {
  return p.grants.map((g) => ({
    id: g.id,
    role: g.roleKey,
    roleName: g.roleName,
    branchId: g.branchId,
    branchName: g.branchName,
    permissions: [...g.permissions].sort(),
    ...(g.vaiThat ? { vaiThat: g.vaiThat } : {}),   // VAI-1: web biết GĐCN / Lead TVV (Công việc mặc định như CX — N75)
  }));
}

/**
 * BƯỚC TIẾP SAU THI THẬT (OV-12a, chủ SP 14/10): Quản lý (`cycle.edit`) HOẶC phía TVV của chi nhánh em (`student.edit_more` của vai TVV / CX — N52).
 * Một hàm cho `loTrinh/buocTiep.ts` (chọn / bỏ / việc / nút) và danh sách lớp của panel Học lại mở từ Bước tiếp.
 */
/**
 * AU-2111 R1: "TVV của em" (`students.consultant_user_id`) chỉ có hiệu lực khi người đó còn vai TVV đang hiệu lực ở chi nhánh của em — cột không xoá khi đổi
 * vai (giữ lịch sử). `em_branch` (chi nhánh hiện tại của em, hàng việc đã đọc kèm) → 0 câu; thiếu → chi nhánh em như `can` (nhớ theo request GET).
 */
export const laTvvCuaEm = (p: Principal, s: { consultant_user_id: number | null; student_id: number; em_branch?: number | null }): boolean =>
  s.consultant_user_id === p.userId && p.grants.some((g) => g.roleKey === 'consultant'
    && (s.em_branch !== undefined ? g.branchId === null || g.branchId === s.em_branch : grantCovers(g, { studentId: s.student_id })));

export function coQuyenBuocTiep(p: Principal, studentId: number): boolean {
  return coQuyenBuocTiepCtx(p, { studentId });
}
/** N64: cùng luật `coQuyenBuocTiep` theo ngữ cảnh có sẵn (Công việc: lớp của dòng — không đọc chi nhánh em theo từng dòng). */
export function coQuyenBuocTiepCtx(p: Principal, ctx: Ctx): boolean {
  return can(p, PERMISSIONS.CYCLE_EDIT, ctx)
    || can({ ...p, grants: p.grants.filter(grantPhiaTvv) }, PERMISSIONS.STUDENT_EDIT_MORE, ctx);
}

/**
 * N224 (chủ SP 15/12): NHÓM XỬ LÝ LƯU TRỮ — Quản trị · Head · GĐCN (`cycle.edit`) · Lead TVV · TVV · CX (`coQuyenBuocTiep`) · Admin chi nhánh của em.
 * Ai trong nhóm cũng làm đủ và như nhau với em Tạm dừng lẫn Kết thúc học: Quay lại học mọi hướng, Tạm dừng ↔ Kết thúc học, Học lại và Hoàn tác của chúng.
 * MỘT hàm cho cờ web (hồ sơ, Lưu trữ, ⋯ dòng), API một em và hàng loạt.
 */
export const nhomXuLy = (p: Principal, studentId: number): boolean => coQuyenBuocTiep(p, studentId) || laAdminCua(p, { studentId });
/** N224: đổi trạng thái học (Tạm dừng · Kết thúc học · Quay lại học về lớp cũ · Hoàn tác) — nhóm xử lý, hoặc GV có `student.edit` với em (④ giữ luật cũ OV-11d). */
export const quyenTrangThai = (p: Principal, studentId: number): boolean => nhomXuLy(p, studentId) || can(p, PERMISSIONS.STUDENT_EDIT, { studentId });
/**
 * N224 ⑦ (bấm nhầm, chủ SP): ai HOÀN TÁC được Tạm dừng · Kết thúc học · Quay lại học — nhóm xử lý Lưu trữ, hoặc CHÍNH người đã làm (`c.actor`) khi vẫn còn cổng
 * lúc làm; GV không hoàn tác việc người khác làm. MỘT hàm cho cờ web (dòng Lưu trữ, hồ sơ) và API. `lopKt`: lớp của ghi danh lần Kết thúc đóng (chỉ gọi khi cần).
 */
export function quyenHoanTac(p: Principal, studentId: number, loai: 'tam_dung' | 'ket_thuc' | 'quay_lai', c: { action: string; actor: number | null; after: any }, lopKt: () => number[]): boolean {
  if (nhomXuLy(p, studentId)) return true;
  if (c.actor !== p.userId) return false;
  if (loai === 'ket_thuc') return lopKt().some((id) => can(p, PERMISSIONS.STUDENT_EDIT, { classId: id }));
  if (c.action === 'student.rejoin' && (c.after?.lopMoi || c.after?.moi?.loTrinhId)) return false;   // lớp mới / lộ trình mới: chỉ nhóm xử lý làm (và gỡ)
  return can(p, PERMISSIONS.STUDENT_EDIT, { studentId });
}
/** N224 ⑦: cờ nút "Hoàn tác" cố định (dòng Lưu trữ, hồ sơ) từ cột `viec_tt_cuoi` (`VIEC_CUOI_SQL`) đã đọc trong câu của nơi gọi — không thêm câu. `lopCua`: ghi danh → lớp. */
export function hoanTacDuoc(p: Principal, s: { id: number; status: string; viec_tt_cuoi?: string | null }, lopCua: (ghiDanhId: number) => number | undefined): LoaiHoanTac | null {
  const c = docViecCuoi(s.viec_tt_cuoi);
  const loai = loaiHoanTac(s.status, c);
  if (!loai || !c) return null;
  const kt = c.after?.veKetThuc;   // sau Hoàn tác Học lại: người + ghi danh của LẦN KẾT THÚC (như API `coTheHoanTacKetThuc`)
  const lopKt = () => ((kt ?? c.after)?.ghiDanhDong ?? []).map((e: { id: number }) => lopCua(e.id)).filter((x: number | undefined): x is number => x != null);
  return quyenHoanTac(p, s.id, loai, kt ? { ...c, actor: kt.actor } : c, lopKt) ? loai : null;
}
/**
 * N224: Bước tiếp sau thi theo vai — QL / phía TVV (`coQuyenBuocTiep`); em ở Lưu trữ thêm Admin chi nhánh (nhóm xử lý). `luuTru` không truyền → đọc em
 * (một câu, chỉ khi người xem là Admin của em).
 */
export function coQuyenBuocTiepEm(p: Principal, studentId: number, luuTru?: boolean): boolean {
  if (coQuyenBuocTiep(p, studentId)) return true;
  if (!laAdminCua(p, { studentId })) return false;
  return luuTru ?? !!(db().prepare('SELECT archived_at FROM students WHERE id = ?').get(studentId) as any)?.archived_at;
}
/**
 * N224: người làm của nhóm xử lý — ai không có `cycle.edit` (phía TVV, Admin) nhận grant TẠM các quyền mà hàm một em đòi (Học lại, chuyển lớp khi Quay lại học,
 * Kết thúc / Lưu trữ), cùng phạm vi grant gốc, chỉ trong lần gọi này. Nhật ký vẫn ghi đúng người bấm. Ngoài nhóm → 403.
 */
export function quyenTamXuLy(p: Principal, studentId: number, loi = 'Chỉ người xử lý Lưu trữ (Head, GĐCN, Admin, Lead TVV, TVV, CX) làm được việc này.'): Principal {
  if (can(p, PERMISSIONS.CYCLE_EDIT, { studentId })) return p;
  const g = p.grants.find((x) => (grantPhiaTvv(x) && can({ ...p, grants: [x] }, PERMISSIONS.STUDENT_EDIT_MORE, { studentId }))
    || (x.roleKey === 'office_admin' && grantCovers(x, { studentId })));
  if (!g) throw forbidden(loi);
  const quyen = new Set<string>([PERMISSIONS.CYCLE_EDIT, PERMISSIONS.CLASS_EDIT, PERMISSIONS.STUDENT_EDIT, PERMISSIONS.STUDENT_EDIT_MORE]);
  return { ...p, grants: [...p.grants, { ...g, id: -1, roleKey: 'xu_ly_luu_tru', roleName: 'Xử lý Lưu trữ', permissions: quyen }] };
}

/**
 * N52 (chủ SP 18/11): CX = người quản lý TVV — mọi QUYỀN phía TVV (Bước tiếp, đổi môn / lộ trình / Tuần bắt đầu, KCK, Trao đổi với PH, Hỏi tình hình…) như vai TVV,
 * trong phạm vi grant CX. Chỉ dùng cho quyền làm; người GIỮ việc TVV vẫn chỉ vai `consultant` (`worklist/viecTvv.ts`, HV của tôi).
 */
export const VAI_PHIA_TVV: ReadonlySet<string> = new Set(['consultant', 'cx']);
export const grantPhiaTvv = (g: Pick<Grant, 'roleKey'>): boolean => VAI_PHIA_TVV.has(g.roleKey);
/**
 * N52: CX không là chủ việc và không có quyền học thuật. `boVaiCx` = principal bỏ grant CX — dùng ở (1) mọi nơi tính "việc của người xem" (Công việc, hồ sơ HV)
 * và (2) nơi `class.edit` mang nghĩa "QL học thuật của lớp" (đổi chủ Case, Góp ý tuần, Đánh giá đầu ra, Xét lại lộ trình): CX có `class.edit` chỉ để tạo / sửa lớp,
 * chuyển lớp. Vai khác của cùng tài khoản giữ nguyên.
 */
export const coVaiCx = (p: Pick<Principal, 'grants'>): boolean => p.grants.some((g) => g.roleKey === 'cx');
/**
 * N52: duyệt / áp thẳng Ý thức (thẻ đề xuất Ý thức, áp thẳng, thu hồi, sửa bậc khai…) — Head (`request.approve`) HOẶC CX (`discipline.manage` của grant CX,
 * đúng phạm vi). Chỉ dùng cho Ý thức; Kỳ vọng / Cuối khoá / thẻ khác vẫn hỏi `request.approve`.
 */
export const duyetYThuc = (p: Principal, ctx: Ctx): boolean =>
  can(p, PERMISSIONS.REQUEST_APPROVE, ctx) || can({ ...p, grants: p.grants.filter((g) => g.roleKey === 'cx') }, PERMISSIONS.DISCIPLINE_MANAGE, ctx);
/** N522 ⑪, N527: người này là Head hoặc GĐCN (vai thật, không Quản trị) của chi nhánh. Kiêm CX thì ở đó thấy việc học thuật như Head, GĐCN thường. */
export const laHeadGdcnCua = (p: Pick<Principal, 'grants'>, branchId: number | null): boolean => p.grants.some((g) => (laVaiThat(g, 'manager') || laVaiThat(g, 'branch_director')) && (g.branchId === null || g.branchId === branchId));
export const boVaiCx = (p: Principal): Principal => ({ ...p, roleKeys: p.roleKeys.filter((k) => k !== 'cx'), grants: p.grants.filter((g) => g.roleKey !== 'cx') });
/** BPXL-1 (N57): Chuyên viên Xếp lịch không là chủ / người giữ việc theo luật nào — `myWork` bỏ grant BPXL (vai khác của tài khoản giữ nguyên). */
export const boVaiBpxl = (p: Principal): Principal => ({ ...p, roleKeys: p.roleKeys.filter((k) => k !== 'scheduler'), grants: p.grants.filter((g) => g.roleKey !== 'scheduler') });
/** Người xem đọc được HV này chỉ nhờ vai BPXL (N57, N63 ⑤): không nhận chữ về Case, lý do bỏ bước. */
export const chiQuaBpxl = (p: Principal, studentId: number): boolean => p.roleKeys.includes('scheduler') && !can(boVaiBpxl(p), PERMISSIONS.ATTEMPT_VIEW, { studentId });
/**
 * BPXL-1 (N57): `plan.week` của Head / Admin / Quản trị còn mang nghĩa "sửa điểm mọi lúc" (PR-XLMT: nhập hộ, sửa sau hoàn tất, MT cũ, gỡ "-", nhận xét S).
 * BPXL có `plan.week` CHỈ để xếp lịch → mọi đường GHI ĐIỂM hỏi hàm này thay `can(PLAN_WEEK)`; đường xếp lịch giữ `can(PLAN_WEEK)`.
 */
export const qlDiem = (p: Principal, ctx: Ctx): boolean => can(boVaiBpxl(p), PERMISSIONS.PLAN_WEEK, ctx);
