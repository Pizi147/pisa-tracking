/**
 * Đợt 36a (Việc 2): HV FT còn thiếu MT so với Số lượng MT, dù không có PA nào chờ MT kế → việc `thieu-mt:{lộ trình}` "Xếp lịch MTn" của Head (`mywork.ts`).
 * Cùng cách đếm với "Chưa đủ MT" ở Kế hoạch Test (`danhSachLop`): lớp FT đang chạy, HV đang học, chưa thi thật, `thieuMt`. Tính lúc đọc: xếp đủ / giảm số là tự hết.
 */
import { docNho } from '../db.ts';
import { demoToday } from '../demoConfig.ts';
import { lichMtCua } from '../classes/schedule.ts';
import { DA_THI_THAT_SQL, HV_DANG_HOC_SQL } from '../students/tamDung.ts';
import { CO_DIEM_SQL, LUOT_MT_DA_CO_SQL, soMtCan, thieuMt } from '../../../shared/domain/index.ts';
import { TUAN_MT_CUOI_SQL, lyDoHetTuan } from './mocQuyChe.ts';

export type DongThieuMt = {
  id: number; sid: number; full_name: string | null; route: string; so_mt: number | null; ngay_thi: string | null;
  class_id: number; class_code: string; branch_id: number | null; /** Lịch MT áp cho lộ trình: bản chụp của lớp, khác lộ trình lớp thì cấu hình `routes`. */ lich_mt: string | null;
  so_mt_co: number; /** Số MT lớn nhất còn hiệu lực (như `soMtKeTiep`). */ mt_cuoi: number | null; tuan_mt_cuoi: string | null;
};

/** Đi từ lớp FT đang chạy → ghi danh → HV → lộ trình → lượt, đều theo chỉ mục; `routes` nối sẵn để `lichMtCua` không đọc thêm câu. HV ghi danh hai lớp FT: lớp mới nhất. */
const sql = (phamVi: string) => `SELECT /* thieu-mt */ lc.id, s.id AS sid, s.full_name, lc.route, lc.so_mt, COALESCE(lc.thi_that_ngay, lc.exam_date) AS ngay_thi,
              c.id AS class_id, c.code AS class_code, c.branch_id,
              COALESCE(CASE WHEN c.route = lc.route THEN c.lich_mt END, rt.lich_mt) AS lich_mt,
              (SELECT COUNT(*) FROM assessment_attempts x WHERE x.cycle_id = lc.id AND ${LUOT_MT_DA_CO_SQL('x')}) AS so_mt_co,
              (SELECT MAX(x.attempt_no) FROM assessment_attempts x WHERE x.cycle_id = lc.id AND x.kind = 'mock' AND (x.status != 'cancelled' OR ${CO_DIEM_SQL('x')})) AS mt_cuoi,
              CASE WHEN COALESCE(lc.thi_that_ngay, lc.exam_date) IS NOT NULL THEN ${TUAN_MT_CUOI_SQL('lc')} END AS tuan_mt_cuoi
         FROM classes c CROSS JOIN enrollments e ON e.class_id = c.id AND e.status = 'active'
        CROSS JOIN students s ON s.id = e.student_id AND ${HV_DANG_HOC_SQL('s')}
        CROSS JOIN learning_cycles lc ON lc.student_id = s.id AND lc.status = 'active' AND lc.route IS NOT NULL
         LEFT JOIN routes rt ON rt.code = lc.route
        WHERE c.is_fast_track = 1 AND c.status = 'active' AND ${phamVi} AND NOT ${DA_THI_THAT_SQL('lc')}
          AND NOT EXISTS (SELECT 1 FROM enrollments e2 JOIN classes c2 ON c2.id = e2.class_id AND c2.is_fast_track = 1 AND c2.status = 'active'
                           WHERE e2.student_id = s.id AND e2.status = 'active' AND e2.id > e.id)`;

const soMacDinh = (r: DongThieuMt): number => lichMtCua({ lich_mt: r.lich_mt, route: r.route }, r.route).length;

/** Lộ trình còn thiếu MT của lớp trong phạm vi `pv` (`classScopeSql`, bí danh `c`) — một câu / request. Ngày thi đã qua: không còn gì để xếp. */
export function docThieuMt(pv: { sql: string; params: unknown[] }): DongThieuMt[] {
  const nay = demoToday();
  return (docNho(sql(pv.sql), ...pv.params) as DongThieuMt[]).filter((r) => thieuMt(r.so_mt_co, soMacDinh(r), r.so_mt) && !(r.ngay_thi && r.ngay_thi.slice(0, 10) < nay));
}

export function viecThieuMt(r: DongThieuMt): { tieuDe: string; phu: string; reason: string; mtKe: number } {
  const mtKe = (r.mt_cuoi ?? 0) + 1;
  const can = soMtCan(r.so_mt, soMacDinh(r));
  return {
    /* "· Tên" như `mt-trung:` / `mt-thi:`: dòng Công việc bỏ phần tên và mẩu trùng `phu` ("cho Tên" thì lặp cả hai, K6). */
    mtKe, phu: `Xếp lịch MT${mtKe}`, tieuDe: `Xếp lịch MT${mtKe} · ${r.full_name ?? 'Học viên'}`,
    reason: lyDoHetTuan(mtKe, r) ?? `Còn thiếu ${can - r.so_mt_co} trong ${can} MT`,
  };
}
