/**
 * THIẾU ĐIỂM (Đợt 40a, N484, N494): lớp nào, GV nào còn thiếu bài gì. Không có luật đếm riêng: ô thiếu lấy nguyên từ `noDiemKemTuan` (đã xử lý đổi GV, giao
 * việc, HV dừng học, lớp cũ), ở đây chỉ thêm tên HV, tổng HV, tuần. Web gập thành hai góc (`gomThieuDiem`).
 */
import { DS_JSON, db, theoLoJson } from '../db.ts';
import { demoToday } from '../demoConfig.ts';
import { LOP_NAY_SQL, bangLop, boVaiCx, isCoreTeacherOf, lopDayDu, qlDiem, type Principal } from '../permissions.ts';
import { LUOT_LOP_SQL, LUOT_TINH_NO_SQL, khoaBai, soSanhLop, soTenViet, type DongThieu } from '../../../shared/domain/index.ts';
import { assessedSkillOf } from '../fasttrack/scoring.ts';
import { cheDoCua, tenBaiLop } from '../normal/regular.ts';
import { weekInfo } from '../platform/week.ts';
import { LUOT_HIEN_TAI_SQL, QUAY_LAI_SQL, oConNoKhiDung } from '../students/tamDung.ts';
import { forbidden } from '../util.ts';
import { noDiemKemTuan } from '../worklist/scoreDebt.ts';
import { dotLabelOf, emCuaTvv } from './canCham.ts';

const THU_TU_KN = ['listening', 'reading', 'writing', 'writing1', 'writing2', 'speaking'];

/** Ai xem Thiếu điểm của lớp: Head, GĐCN, Admin, Quản trị trong phạm vi (`ql`; vai BPXL, CX không tính) · GVCN lớp mình chủ nhiệm (`chuNhiem`). Đọc bộ nhớ, 0 câu. */
export function lopXemThieuDiem(p: Principal, branchId?: number | null): { ql: number[]; chuNhiem: number[] } {
  const q = boVaiCx(p), ql: number[] = [], chuNhiem: number[] = [];
  for (const [id, l] of bangLop()) {   // gồm lớp đã kết thúc: bài chưa chấm vẫn còn đó
    if (branchId && l.branchId !== branchId) continue;
    if (qlDiem(q, { classId: id })) ql.push(id); else if (isCoreTeacherOf(p, id)) chuNhiem.push(id);
  }
  return { ql, chuNhiem };
}

export function thieuDiem(p: Principal, o: { branchId?: number | null; classId?: number | null; tvv?: number | null } = {}, today: string = demoToday()): {
  /** Chỉ xem vì là GVCN: web ghi "Lớp chủ nhiệm". */ chiChuNhiem: boolean; tuanNay: string; ds: DongThieu[];
} {
  const { ql, chuNhiem } = lopXemThieuDiem(p, o.classId ? null : o.branchId);   // hỏi một lớp: chi nhánh đang lọc (hay chi nhánh mặc định của BPXL) không chặn
  const tuanNay = weekInfo(today).weekStart, xem = [...ql, ...chuNhiem];
  if (o.classId && !xem.includes(o.classId)) throw forbidden('Bạn không xem được bài còn thiếu của lớp này.');
  const ids = o.classId ? [o.classId] : xem;
  const kq = { chiChuNhiem: !ql.length && chuNhiem.length > 0, tuanNay, ds: [] as DongThieu[] };
  /* L R W tuần này còn trong hạn chấm, khối không hiện: bỏ từ máy chủ. */
  const cacO = ids.length ? noDiemKemTuan(p, today, ids).filter((c) => c.tuanThi && (c.tuanThi < tuanNay || (c.tuanThi === tuanNay && c.skill === 'speaking'))) : [];
  if (!cacO.length) return kq;

  const conn = db(), em = o.tvv ? emCuaTvv(o.tvv) : null, ds = <T,>(sql: string, id: readonly number[]) => {
    const ra: T[] = [];
    theoLoJson([...new Set(id)], (json) => { ra.push(...conn.prepare(sql).all(json) as T[]); });
    return ra;
  };
  type Luot = { id: number; sid: number; ten: string; kind: string; so: number | null; nay: string | null };
  const luot = new Map(ds<Luot>(`SELECT a.id, a.student_id AS sid, s.full_name AS ten, a.kind, ${LUOT_LOP_SQL('a')} AS so, ${LOP_NAY_SQL('a')} AS nay
      FROM assessment_attempts a JOIN students s ON s.id = a.student_id WHERE a.id IN (${DS_JSON})`, cacO.map((c) => c.attemptId)).map((r) => [r.id, r]));

  /* Nhóm = lớp × tuần × bài: `phaiThi` = HV phải thi từng kỹ năng (ô nhập). HV đã có điểm hay đã "-" vẫn tính, HV dừng học thì không. */
  type Nhom = { periodId: number; phaiThi: Map<string, Set<number>>; dot: Map<string, number> };
  const nhom = new Map<string, Nhom>(), khoa = (lop: number, tuan: string, kind: string, so: number | null) => `${lop}|${tuan.slice(0, 10)}|${khoaBai(kind, so)}`;
  for (const c of cacO) { const l = luot.get(c.attemptId)!; nhom.set(khoa(c.classId, c.tuanThi!, l.kind, l.so), { periodId: 0, phaiThi: new Map(), dot: new Map() }); }
  const them = (n: Nhom, kn: string, sid: number) => (n.phaiThi.get(kn) ?? n.phaiThi.set(kn, new Set()).get(kn)!).add(sid);
  type Thi = { lop: number; sid: number; kind: string; so: number | null; kn: string; bo: string | null; pid: number; tuan: string; luu: string | null; ql: string | null };
  const tuans = JSON.stringify([...new Set(cacO.map((c) => c.tuanThi!.slice(0, 10)))]);
  theoLoJson([...new Set(cacO.map((c) => c.classId))], (json) => {
    for (const r of conn.prepare(`SELECT a.class_id AS lop, a.student_id AS sid, a.kind, ${LUOT_LOP_SQL('a')} AS so, k.skill AS kn, k.bo_task AS bo, rp.id AS pid, rp.week_start AS tuan,
        s.archived_at AS luu, ${QUAY_LAI_SQL('s.id')} AS ql
      FROM assessment_attempts a JOIN attempt_skills k ON k.attempt_id = a.id AND k.required = 1 AND k.sit_status IN ('scheduled', 'sat')
        JOIN report_periods rp ON rp.id = COALESCE(k.planned_period_id, a.planned_period_id) AND rp.week_start IN (${DS_JSON})
        JOIN students s ON s.id = a.student_id AND ${LUOT_HIEN_TAI_SQL('a', 's')}
      WHERE a.class_id IN (${DS_JSON}) AND a.status != 'cancelled' AND ${LUOT_TINH_NO_SQL('a')}`).all(tuans, json) as Thi[]) {
      const n = nhom.get(khoa(r.lop, r.tuan, r.kind, r.so));
      if (!n || (em && !em.has(r.sid)) || !oConNoKhiDung(r.luu, r.tuan, r.ql)) continue;
      n.periodId = r.pid;
      for (const kn of r.kn === 'writing' ? ['writing', 'writing1', 'writing2'].filter((x) => x !== r.bo) : [r.kn]) them(n, kn, r.sid);
    }
  });

  const dong = new Map<string, DongThieu>(), ten = new Map(ds<{ id: number; ten: string }>(`SELECT id, full_name AS ten FROM users WHERE id IN (${DS_JSON})`,
    cacO.flatMap((c) => c.userId ?? [])).map((u) => [u.id, u.ten]));
  for (const c of cacO) {
    const l = luot.get(c.attemptId)!, tuan = c.tuanThi!.slice(0, 10), k = khoa(c.classId, tuan, l.kind, l.so), n = nhom.get(k)!, b = bangLop().get(c.classId)!;
    if (em && !em.has(l.sid)) continue;
    them(n, c.skill, l.sid);
    const nhan = tenBaiLop(c.classId, l.kind, l.so) ?? dotLabelOf(l.kind, l.so), kd = `${k}|${c.skill}|${c.userId ?? (c.chamCheo ? 'chung' : '')}`;
    n.dot.set(nhan, (n.dot.get(nhan) ?? 0) + 1);
    let d = dong.get(kd);
    if (!d) {
      const thuong = l.kind === 'mt0' || cheDoCua(b.ct) === 'ratio';
      dong.set(kd, d = { classId: c.classId, lop: lopDayDu().get(c.classId)!.code, cn: b.branchId, khung: thuong ? 'thuong' : 'ft', tuan, periodId: 0, bai: khoaBai(l.kind, l.so), dot: k, kn: c.skill,
        ct: l.kind === 'mt0' ? null : b.ct, gvId: c.userId, gv: c.userId != null ? ten.get(c.userId) ?? null : null, chung: !!c.chamCheo, han: null, tong: 0, hv: [] });
    }
    if (c.han && (!d.han || c.han < d.han)) d.han = c.han;
    d.hv.push({ id: l.sid, ten: l.ten, ...(l.nay ? { lopNay: l.nay } : {}), ...(o.classId ? { dot: nhan } : {}) });
  }
  /* `dot` tạm giữ khoá nhóm: tên các đợt còn thiếu của nhóm, đợt nhiều ô trước. */
  for (const d of dong.values()) {
    const n = nhom.get(d.dot)!;
    Object.assign(d, { periodId: n.periodId, tong: n.phaiThi.get(d.kn)!.size, dot: [...n.dot].sort((a, b) => b[1] - a[1]).map(([x]) => x).join(', ') });
    d.hv.sort((a, b) => soTenViet(a.ten, b.ten));
  }
  kq.ds = [...dong.values()].sort((a, b) => soSanhLop({ code: a.lop, branchId: a.cn }, { code: b.lop, branchId: b.cn }) || a.tuan.localeCompare(b.tuan) || THU_TU_KN.indexOf(a.kn) - THU_TU_KN.indexOf(b.kn));
  return kq;
}
