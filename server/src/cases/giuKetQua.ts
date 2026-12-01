import { DS_JSON, db, theoLoJson } from '../db.ts';
import { phanCongDangHieuLuc } from '../worklist/scoreDebt.ts';
import { activeAt, phanCongDaNap } from '../permissions.ts';
import { nhomChung } from './boTro.ts';
import { hanKqPaHieuLuc } from '../../../shared/domain/index.ts';

/** Một PA đủ để tìm người giữ việc Kết quả. `classId` = lớp HIỆN TẠI của em trước, lớp của lượt sau (`LOP_CUA_CASE`). */
export type DongGiuKetQua = {
  id: number; topic: string | null; nhomBoTro: string | null; classId: number | null; ownerUserId: number | null;
  /** Người dạy của nhóm `mt:` đã đọc sẵn trong câu của nơi gọi (`NGUOI_DAY_NHOM`) — có thì không hỏi lại. */
  nguoiDay?: number | null;
  /**
   * N83 (chủ SP 02/12): kỳ ĐÃ QUÁ HẠN thuộc người giữ LÚC HẠN — cần hạn kỳ (`hanKqPaHieuLuc` của các cột PA) + em. Không truyền thì như cũ (người giữ hôm nay).
   */
  pa?: { action_due?: string | null; started_date?: string | null; cycle_started_on?: string | null; kind?: string | null };
  studentId?: number | null;
};

/** Câu con: Người dạy của nhóm `cot` (cùng luật `nguoiDayNhom`) — cho câu đã đọc nhóm `mt:` (Mini Test), khỏi thêm câu. */
export const NGUOI_DAY_NHOM = (cot: string) => `(SELECT iv.performer_user_id FROM case_interventions iv WHERE iv.nhom_bo_tro = ${cot} AND iv.kind = 'bo_tro_mien_phi'
  AND iv.status IN ('planned', 'started') AND iv.performer_user_id IS NOT NULL ORDER BY iv.id LIMIT 1)`;

/**
 * GV-CU-BO-TRO (chủ SP 13/11, A): PA Bổ trợ miễn phí sau Final — Người dạy (GV cũ) giữ việc; GVCN lớp mới theo dõi, làm thay. Người dạy của mỗi nhóm `mt:`
 * = tài khoản trên PA ĐANG CHẠY đầu tiên (id nhỏ) của nhóm — MỘT người cho cả nhóm (FOU hai môn hai GV cũ: ghi một lần cho cả nhóm), PA đã khép / huỷ thì hết (về GVCN). Một câu mỗi lô nhóm (`idx_ci_nhom_bo_tro`); không có nhóm `mt:` thì không câu nào.
 */
export function nguoiDayNhom(nhom: readonly (string | null | undefined)[]): Map<string, number> {
  const ds = [...new Set(nhom.filter((x): x is string => !!x?.startsWith('mt:')))];
  const out = new Map<string, number>();
  theoLoJson(ds, (json) => {
    for (const r of db().prepare(`SELECT nhom_bo_tro, performer_user_id FROM case_interventions WHERE nhom_bo_tro IN (${DS_JSON}) AND kind = 'bo_tro_mien_phi'
        AND status IN ('planned', 'started') AND performer_user_id IS NOT NULL ORDER BY id`).all(json) as any[]) if (!out.has(r.nhom_bo_tro)) out.set(r.nhom_bo_tro, r.performer_user_id);
  });
  return out;
}

/**
 * PR-PA (§8): NGƯỜI GIỮ việc "Kết quả" của mỗi PA — một luật cho Công việc, chỉ số `pa-can-cap-nhat` và quyền ghi.
 * PA Bổ trợ miễn phí (`mt:{lượt}`) có Người dạy là tài khoản → Người dạy (GV-CU-BO-TRO, thay PR-CT2).
 * Case `tong_hop` / PA Bổ trợ nhóm chung (`gk:{lượt}`, miễn phí `mt:{lượt}` không Người dạy — như `quyenBoTro`, M-03) → GVCN lớp hiện tại; còn lại → GVBM đúng môn ở lớp hiện tại (phân công
 * đang hiệu lực, `writing1/2` → `writing` khi lớp không phân công riêng W1/W2); không có → chủ Case. Theo lô: tối đa hai câu mỗi lô lớp.
 */
export function nguoiGiuKetQua(rows: readonly DongGiuKetQua[], ngay: string,
  /** N85: id PA mà người giữ là người LÚC HẠN (khác lớp / phân công hôm nay) — "Của tôi" của GV hôm nay không hiện dòng đó. */ lucHan?: Set<number>): Map<number, number | null> {
  const chung = (r: DongGiuKetQua) => r.topic === 'tong_hop' || (!!r.nhomBoTro && nhomChung(r.nhomBoTro));
  const lop = (ds: readonly DongGiuKetQua[]) => [...new Set(ds.map((r) => r.classId).filter((x): x is number => x != null))];
  const gvbm = phanCongDangHieuLuc(lop(rows.filter((r) => !chung(r))), ngay);
  const gvcn = new Map<number, number>();
  const day = nguoiDayNhom(rows.filter((r) => r.nguoiDay === undefined).map((r) => r.nhomBoTro));
  const da = phanCongDaNap(), lopChung = new Set(lop(rows.filter(chung)));
  if (da) {
    for (const r of da) if (r.isCore && activeAt(r, ngay) && lopChung.has(r.classId) && !gvcn.has(r.classId)) gvcn.set(r.classId, r.userId);
  } else theoLoJson([...lopChung], (json) => {
    for (const r of db()
      .prepare(`SELECT class_id, user_id FROM teacher_assignments WHERE class_id IN (${DS_JSON}) AND is_core = 1 AND status = 'active'
                   AND effective_from <= ? AND (effective_to IS NULL OR effective_to >= ?) ORDER BY id`)
      .all(json, ngay, ngay) as any[]) if (!gvcn.has(r.class_id)) gvcn.set(r.class_id, r.user_id);
  });
  const mon = (r: DongGiuKetQua) => gvbm.get(`${r.classId}|${r.topic}`)?.userId
    ?? (r.topic === 'writing1' || r.topic === 'writing2' ? gvbm.get(`${r.classId}|writing`)?.userId : undefined);
  const nguoiDayCua = (r: DongGiuKetQua) => (r.nguoiDay !== undefined ? r.nguoiDay ?? undefined : r.nhomBoTro ? day.get(r.nhomBoTro) : undefined);
  const luc = giuLucHan(rows.filter((r) => nguoiDayCua(r) === undefined), ngay, chung);
  for (const id of luc.keys()) lucHan?.add(id);
  return new Map(rows.map((r) => [r.id, (nguoiDayCua(r) ?? luc.get(r.id)
    ?? (r.classId == null ? undefined : chung(r) ? gvcn.get(r.classId) : mon(r))) ?? r.ownerUserId ?? null]));
}

/**
 * N83 (chủ SP 30/11 + 02/12 "hạn đã quá từ lâu, nhưng giờ lại tính cho GV mới"): kỳ Kết quả PA có hạn TRƯỚC hôm nay thuộc người giữ LÚC HẠN — GVBM đúng môn
 * (GVCN với Case / nhóm chung) của lớp em học NGÀY HẠN, phân công hiệu lực ngày đó (cả dòng đã kết thúc). Em chuyển lớp / lớp đổi GV SAU hạn → GV cũ vẫn giữ,
 * GV mới không nhận, không quá hạn. Người lúc hạn đã nghỉ (không còn vai) hoặc lớp lúc hạn không ai → không ghi đè (người giữ hôm nay như cũ — N69).
 * Một câu mỗi lô em (chỉ khi có kỳ quá hạn): ghi danh × phân công của mọi lớp em từng học.
 */
function giuLucHan(rows: readonly DongGiuKetQua[], ngay: string, chung: (r: DongGiuKetQua) => boolean): Map<number, number> {
  const out = new Map<number, number>();
  const qua = rows.flatMap((r) => {
    const han = r.pa && r.studentId != null ? hanKqPaHieuLuc(r.pa, ngay) : null;
    return han && han < ngay ? [{ r, han }] : [];
  });
  if (!qua.length) return out;
  const theoEm = new Map<number, any[]>();
  theoLoJson([...new Set(qua.map((x) => x.r.studentId!))], (json) => {
    for (const d of db().prepare(`SELECT e.student_id, e.class_id, substr(e.started_at, 1, 10) AS tu, substr(e.ended_at, 1, 10) AS den,
          ta.user_id, ta.skill, ta.is_core, ta.effective_from, ta.effective_to,
          EXISTS (SELECT 1 FROM users u JOIN user_roles ur ON ur.user_id = u.id WHERE u.id = ta.user_id AND u.status = 'active' AND u.deleted_at IS NULL
                    AND ur.status = 'active') AS con_lam
        FROM enrollments e JOIN teacher_assignments ta ON ta.class_id = e.class_id AND ta.status IN ('active', 'ended')
       WHERE e.student_id IN (${DS_JSON}) ORDER BY ta.id`).all(json) as any[]) (theoEm.get(d.student_id) ?? theoEm.set(d.student_id, []).get(d.student_id)!).push(d);
  });
  for (const { r, han } of qua) {
    const ds = (theoEm.get(r.studentId!) ?? []).filter((d) => d.tu <= han && (!d.den || d.den > han) && d.effective_from <= han && (!d.effective_to || d.effective_to >= han));
    const w = r.topic === 'writing1' || r.topic === 'writing2';
    const ai = chung(r) ? ds.find((d) => d.is_core) : ds.find((d) => !d.is_core && d.skill === r.topic) ?? (w ? ds.find((d) => !d.is_core && d.skill === 'writing') : undefined);
    if (ai?.con_lam) out.set(r.id, ai.user_id);
  }
  return out;
}
