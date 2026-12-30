/**
 * BÀI QUÁ 30 NGÀY (Đợt 41a, N480, N484): ô "chưa chấm" (dấu 3) đã rời mọi danh sách việc, tìm lại ở Lưu trữ › Công việc và cuối khối Thiếu điểm của Test. Gồm cả
 * ô vừa quá mốc mà hàm đêm chưa kịp đánh dấu, để không ô nào mất hẳn giữa hai nơi.
 */
import { DS_JSON, db, theoLoJson } from '../db.ts';
import { demoToday } from '../demoConfig.ts';
import { activeAt, bangLop, laGvSpeaking, lopDayDu, scoreEditPath, type Principal } from '../permissions.ts';
import { LUOT_TINH_NO_SQL, addDaysIso, baiQuaHan30, laChamCheo, soSanhLop, soTenViet, tenMon, type DongQuaHan30 } from '../../../shared/domain/index.ts';
import { LT_DONG_SQL, MOC_N199_SQL, khoaLtDong } from '../fasttrack/loTrinhDong.ts';
import { cheDoCua, tenBaiLop } from '../normal/regular.ts';
import { LOP_CON_VIEC_SQL, LUOT_HIEN_TAI_SQL, QUAY_LAI_SQL, oConNoKhiDung } from '../students/tamDung.ts';
import { quanLyDoiCham } from '../worklist/doiNguoiCham.ts';
import { giaoCham, monNhomCham, nguoiVaLuaChon } from '../worklist/scoreDebt.ts';
import { dotLabelOf, emCuaTvv } from './canCham.ts';
import { lopXemThieuDiem } from './thieuDiem.ts';

const THU_TU_KN = ['listening', 'reading', 'writing', 'writing1', 'writing2', 'speaking'];

type Dong = { aid: number; lop: number; sid: number; ten: string; kind: string; so: number | null; skill: string; dau: number; tuan: string; hanKn: string | null; hanLuot: string | null; luu: string | null; ql: string | null;
  status: string; o_cho_tu: string | null; cycle_status: string | null; route: string | null; cycle_ended_at: string | null; moc_n199: string | null };

/**
 * Head, GĐCN, Admin, Quản trị: mọi bài trong phạm vi · GVCN: mọi kỹ năng lớp mình · GV: ô mình giữ lúc thi (kể cả GV cũ, người được giao việc) · GV Speaking: bài S
 * chấm chéo của chi nhánh mình. Vai khác: rỗng. `n`, `nFt` (khung Fast Track) đếm đúng số dòng.
 */
export function dsBaiQuaHan30(p: Principal, o: { branchId?: number | null; classId?: number | null; tvv?: number | null; /** Mở từ khối Thiếu điểm: chỉ lớp của khối (GVCN: lớp chủ nhiệm). */ khoi?: boolean } = {}, coDong = true, today: string = demoToday()): { n: number; nFt: number; rows?: DongQuaHan30[] } {
  const { ql, chuNhiem } = lopXemThieuDiem(p), xemHet = new Set([...ql, ...chuNhiem]), giao = giaoCham();
  const cnS = new Set(laGvSpeaking(p, today) ? p.grants.filter((g) => g.roleKey === 'teacher').map((g) => g.branchId) : []);
  const lops = [...bangLop()].filter(([id, l]) => (!o.branchId || l.branchId === o.branchId) && (!o.classId || id === o.classId)
    && (xemHet.has(id) || !o.khoi && (cnS.has(l.branchId) || !!p.lopPcHet?.includes(id) || !!p.phanCongCu?.some((a) => a.classId === id) || giao.lop(p.userId, id)
      || p.assignments.some((a) => a.classId === id && activeAt(a, today))))).map(([id]) => id);

  const ds: Dong[] = [], moc = addDaysIso(today, -31);
  theoLoJson(lops, (json) => {
    ds.push(...db().prepare(`SELECT a.id AS aid, a.class_id AS lop, a.student_id AS sid, s.full_name AS ten, a.kind, a.attempt_no AS so, kn.value AS skill, k.huy_vang AS dau, pr.week_start AS tuan,
        k.deadline_override AS hanKn, a.deadline_override AS hanLuot, s.archived_at AS luu, ${QUAY_LAI_SQL('s.id')} AS ql,
        a.status, a.o_cho_tu, cy.status AS cycle_status, cy.route, cy.ended_at AS cycle_ended_at, ${MOC_N199_SQL} AS moc_n199
      FROM assessment_attempts a JOIN attempt_skills k ON k.attempt_id = a.id AND k.required = 1 JOIN classes c ON c.id = a.class_id JOIN students s ON s.id = a.student_id LEFT JOIN learning_cycles cy ON cy.id = a.cycle_id
        JOIN report_periods pr ON pr.id = COALESCE(k.planned_period_id, a.planned_period_id)
        JOIN json_each(CASE WHEN k.skill = 'writing' AND a.kind IN ('mock', 'mt0', 'mtp') THEN '["writing1","writing2"]' ELSE json_array(k.skill) END) kn
      WHERE a.class_id IN (${DS_JSON}) AND a.status != 'cancelled' AND ${LUOT_TINH_NO_SQL('a')} AND pr.week_start < ?
        AND ((k.huy_vang = 3 AND k.sit_status = 'cancelled')
          OR (k.sit_status IN ('scheduled', 'sat') AND a.o_cho_tu < ? AND ${LOP_CON_VIEC_SQL('a', 'c')} AND ${LUOT_HIEN_TAI_SQL('a', 's')} AND NOT ${LT_DONG_SQL('a')}))
        AND kn.value IS NOT k.bo_task
        AND NOT EXISTS (SELECT 1 FROM assessment_scores x WHERE x.attempt_id = a.id AND x.skill = kn.value AND (x.band IS NOT NULL OR x.raw_score IS NOT NULL OR x.no_show_period_id = k.planned_period_id))`)
      .all(json, moc, moc) as Dong[]);
  });
  const em = o.tvv ? emCuaTvv(o.tvv) : null;
  const con = ds.filter((d) => (!em || em.has(d.sid)) && (d.dau === 3 || (baiQuaHan30({ tuan: d.tuan, han: d.hanKn ?? d.hanLuot }, today) && oConNoKhiDung(d.luu, d.tuan, d.ql))));

  const giu = nguoiVaLuaChon([...new Set(con.map((d) => d.lop))], today);
  const rows = con.flatMap((d): DongQuaHan30[] => {
    const b = bangLop().get(d.lop)!, chung = laChamCheo(d.kind, d.skill), { giu: luat, lc } = chung ? { giu: null, lc: null } : giu(d.lop, d.skill, d.tuan);
    const nguoi = chung ? null : giao.o(d.lop, d.kind, d.tuan, luat?.userId ?? null) ?? (luat && { id: luat.userId, ten: luat.ten });
    const cham = chung ? cnS.has(b.branchId) : nguoi?.id === p.userId;
    if (!cham && !xemHet.has(d.lop)) return [];
    const thuong = d.kind !== 'mt0' && cheDoCua(b.ct) === 'ratio';
    const khoa = khoaLtDong(p, { ...d, class_id: d.lop, student_id: d.sid }, true);   // N198, N363: máy chủ chặn lưu thì dòng chỉ xem
    const suaLai = !khoa && scoreEditPath(p, d.lop, d.skill, { lich_su: 0, kind: d.kind }) !== null;
    /* N560 ⑰: cùng người đổi được như `doiNguoiCham` với bài quá 30 ngày; bài đang giao riêng cho người khác thì đổi ở việc giao đó. */
    const doi = lc && nguoi?.id === luat?.userId && quanLyDoiCham(p, b.branchId) ? { kn: monNhomCham(d.lop, d.skill), ten: tenMon(b.ct, monNhomCham(d.lop, d.skill)), tuan: d.tuan.slice(0, 10),
      lucThi: { id: lc.lucThi.userId, ten: lc.lucThi.ten }, dangDay: { id: lc.dangDay.userId, ten: lc.dangDay.ten }, theoDangDay: lc.theoDangDay } : null;
    return [{ attemptId: d.aid, skill: d.skill, studentId: d.sid, ten: d.ten, classId: d.lop, lop: lopDayDu().get(d.lop)!.code, luot: tenBaiLop(d.lop, d.kind, d.so) ?? dotLabelOf(d.kind, d.so),
      tuan: d.tuan.slice(0, 10), ct: d.kind === 'mt0' ? null : b.ct, thuong, khung: thuong || d.kind === 'mt0' ? 'thuong' : 'ft', gvId: nguoi?.id ?? null, gv: nguoi?.ten ?? null, chung,
      sua: (cham && !khoa) || suaLai, suaLai, ...(doi && { doi }) }];
  });
  const cn = (id: number) => bangLop().get(id)!.branchId;
  return { n: rows.length, nFt: rows.filter((r) => r.khung === 'ft').length, ...(coDong ? { rows: rows.sort((a, b) => soSanhLop({ code: a.lop, branchId: cn(a.classId) }, { code: b.lop, branchId: cn(b.classId) })
    || a.tuan.localeCompare(b.tuan) || soTenViet(a.ten, b.ten) || a.attemptId - b.attemptId || THU_TU_KN.indexOf(a.skill) - THU_TU_KN.indexOf(b.skill)) } : {}) };
}
