/**
 * Việc `moc:` (PR-SOS K3-14, Q8): PA theo quy chế đang chạy mà CHƯA CÓ MỐC — "Xếp lịch MTn" / "Nhập dự kiến thi" của Head. Tách khỏi `mywork.ts` (LPB-1) để
 * khung việc "Xếp lịch MT" (panel, quyền, quét ngày) đọc CÙNG câu, cùng luật với Công việc.
 */
import { CASE_SAU_THI_SQL, HV_DANG_HOC_SQL } from '../students/tamDung.ts';
import { BO_MT_THEM_SQL, LUOT_HUY_HET_SQL, LUOT_MT_DA_CO_SQL, thieuMt } from '../../../shared/domain/index.ts';
import { lichMtCua } from '../classes/schedule.ts';
import { addDays } from '../util.ts';
import { mondayOf } from '../platform/week.ts';

/** N239: tuần hoàn thành MT muộn nhất của lộ trình (`lc` = bí danh learning_cycles). */
export const TUAN_MT_CUOI_SQL = (lc: string) => `(SELECT MAX(pr.week_start) FROM assessment_attempts x JOIN attempt_skills k ON k.attempt_id = x.id AND k.required = 1 AND k.sit_status != 'cancelled'
                 JOIN report_periods pr ON pr.id = k.planned_period_id
                WHERE x.cycle_id = ${lc}.id AND x.kind = 'mock' AND x.status != 'cancelled')`;

export const SQL_MOC = `SELECT iv.id, iv.case_id, iv.moc_quy_che, COALESCE(sc.student_id, a.student_id) AS sid, s.full_name,
              COALESCE(cc.id, ac.id) AS class_id, COALESCE(cc.code, ac.code) AS class_code,
              COALESCE(cc.branch_id, ac.branch_id) AS branch_id, a.attempt_no, a.cycle_id, iv.bo_qua_moc, iv.bo_qua_luc, ub.full_name AS bo_qua_ten,
              cc.lich_mt AS lop_lich_mt, cc.route AS lop_route, lc.route,   -- XEP-MT-NHAC: thieuMt (lịch lớp đang học, như danhSachLop)
              (SELECT COUNT(*) FROM assessment_attempts x WHERE x.cycle_id = lc.id AND ${LUOT_MT_DA_CO_SQL('x')}) AS so_mt_co,
              /* N239: Số lượng MT + ngày thi cụ thể + tuần hoàn thành MT muộn nhất — MT kế không còn tuần trước ngày thi thì việc ghi lý do. */
              lc.so_mt, COALESCE(lc.thi_that_ngay, lc.exam_date) AS ngay_thi,
              lc.thi_that_ngay, lc.exam_date, lc.exam_month, lc.exam_period_id, lc.noi_thi,   -- Đợt 71a: lichDangCo của việc Nhập dự kiến thi
              ${TUAN_MT_CUOI_SQL('lc')} AS tuan_mt_cuoi,
              ${CASE_SAU_THI_SQL('sc', 's.id')} AS sau_thi   -- N46: không thành việc; vẫn điền mốc (dienMocQuyChe đọc cùng câu)
         FROM case_interventions iv JOIN sos_cases sc ON sc.id = iv.case_id
         LEFT JOIN assessment_attempts a ON a.id = sc.attempt_id
         LEFT JOIN students s ON s.id = COALESCE(sc.student_id, a.student_id)
         LEFT JOIN enrollments cur ON cur.student_id = s.id AND cur.status = 'active'
         LEFT JOIN classes cc ON cc.id = cur.class_id
         /* Đợt 39a-3: việc ghi lớp HV đang học; lớp của MT cũ chỉ dùng khi HV không còn lớp nào. */
         LEFT JOIN classes ac ON ac.id = a.class_id AND cc.id IS NULL
         LEFT JOIN users ub ON ub.id = iv.bo_qua_boi
         LEFT JOIN learning_cycles lc ON lc.id = a.cycle_id   -- cùng lộ trình với điều kiện MT sau (nx.cycle_id = a.cycle_id)
        WHERE iv.preset = 1 AND iv.status = 'started' AND iv.followup_due IS NULL AND iv.moc_quy_che IN ('until_next_mt', 'until_exam')
          AND sc.status != 'done' AND ${HV_DANG_HOC_SQL('s')}
          /* MT-HUY-XONG (chủ SP 05/11): MT sau đã huỷ hết (vắng / ngoài phạm vi) = đợt kết thúc — không nhắc Head xếp lại; Head vẫn tự xếp được.
             XEP-MT-NHAC (chủ SP 07/11): MT sau Head chủ động xoá cũng vậy — xoá rồi thì thôi (LUOT_HUY_HET_SQL gồm cả MT đã xoá). */
          AND NOT EXISTS (SELECT 1 FROM assessment_attempts nx WHERE nx.cycle_id = a.cycle_id AND nx.attempt_no > a.attempt_no AND ${BO_MT_THEM_SQL('nx')}
                            AND nx.status != 'cancelled' AND ${LUOT_HUY_HET_SQL('nx')})
`;

/**
 * N239 (thiết kế 3.3, PTA chốt 4): máy không tạo MT từ tuần ngày thi trở đi — việc nói rõ, Head xếp tay sớm hơn hoặc giảm Số lượng MT (tính lúc đọc).
 * null = MT{n} còn tuần, hoặc chưa có ngày thi cụ thể. Chung cho `moc:` và `thieu-mt:`.
 */
export function lyDoHetTuan(n: number, r: { ngay_thi?: string | null; tuan_mt_cuoi?: string | null }): string | null {
  const ngayThi = String(r.ngay_thi ?? '');
  return ngayThi.length === 10 && !!r.tuan_mt_cuoi && addDays(String(r.tuan_mt_cuoi).slice(0, 10), 7) >= mondayOf(ngayThi) ? chuHetTuan(n, ngayThi) : null;
}
export const chuHetTuan = (n: number, ngayThi: string): string => `MT${n} không còn tuần trước ngày thi ${ngayThi.slice(8, 10)}/${ngayThi.slice(5, 7)} — xếp tay sớm hơn hoặc giảm Số lượng MT`;

/** Chữ của việc `moc:` + `dau` = mốc đang thiếu (`mt{n}` | `thi`) — bỏ qua ghi mốc này; mốc khác thì việc hiện lại. */
export function viecMoc(r: { moc_quy_che: string; attempt_no: number | null; full_name: string | null; ngay_thi?: string | null; tuan_mt_cuoi?: string | null }) {
  const thi = r.moc_quy_che === 'until_exam';
  const n = (r.attempt_no ?? 0) + 1;
  const ten = r.full_name ?? 'Học viên';
  return {
    thi, dau: thi ? 'thi' : `mt${n}`,
    reason: (!thi && lyDoHetTuan(n, r)) || `PA theo quy chế ${thi ? 'đến lúc thi' : `đến MT${n}`} đang chạy nhưng chưa có ${thi ? 'ngày thi' : 'lịch'}`,
    tieuDe: thi ? `Nhập dự kiến thi · ${ten}` : `Xếp lịch MT${n} · ${ten}`,
    phu: thi ? 'Nhập dự kiến thi' : `Xếp lịch MT${n}`,
  };
}

/** Dòng `SQL_MOC` còn là việc "Xếp lịch MT" (không "Nhập dự kiến thi"): chưa có KQ thi thật, lộ trình còn thiếu MT, Head chưa bỏ qua mốc này — cùng luật dòng Công việc. */
export const conXepLichMt = (r: any): boolean => {
  const v = viecMoc(r);
  return !r.sau_thi && !v.thi && thieuMt(r.so_mt_co, lichMtCua({ lich_mt: r.lop_lich_mt, route: r.lop_route }, r.route).length, r.so_mt) && r.bo_qua_moc !== v.dau;
};
