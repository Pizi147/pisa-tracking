import { loadPrincipal } from '../permissions.ts';
import { addDays } from '../util.ts';
import { ensurePeriod, mondayOf } from '../platform/week.ts';
import { commitIntake, taoLopVaPhanCong } from '../classes/intake.ts';
import { CHI_TIET_CP_TAY, CHI_TIET_CP_TU_SINH, saveRegularScore, taoCheckpointTay } from '../normal/regular.ts';
import { reviseTarget } from '../fasttrack/cycles.ts';
import { datKetQuaThiThat } from '../loTrinh/thiThat.ts';
import { DEMO_DATE } from './journeys.ts';
import { emailThu } from './emailThu.ts';

/**
 * BỘ DEMO OV-6b2 — lớp PET dựng qua CHÍNH hàm nghiệp vụ (tạo lớp + phân công, thêm em, nhập điểm): `MB PET 01` khai giảng 5 tuần trước ngày demo
 * → Checkpoint 1 ở tuần học 6 = tuần demo (W3 SEP). KET-PET-4KN: 4 môn L · S · R · W (T_HA dạy L, S; T_KHOA dạy R, W).
 * 3 em (P13: Target 150 · Target 145 + thi thật 159 · Grade B): một Đạt (L 24/30 · S 24/30 · R 31/40 · W 30/40), một "SOS 1 · L" (L 15/30 dưới 70 %), một chưa nhập (để GVBM nhập thử).
 * Hai em đủ điểm đã có Checkpoint 2 (tuần học 12). Không Case / PA / việc. Nằm ở: Test › Điểm theo lớp (MB PET 01 · Checkpoint 1), hồ sơ lớp.
 */
export function buildPetDemo(conn: any, o: { adminId: number; mbId: number; userId: Map<string, number> }): { soHv: number } {
  /* N557: dựng bằng công tắc "Tự xếp Checkpoint" của lớp (bật tạm) rồi ghi nguồn là Head xếp tay, công tắc trả về tắt như mọi lớp. */
  const kq = dungPetDemo(conn, o);
  conn.prepare('UPDATE classes SET cp_tu_dong = 0 WHERE cp_tu_dong = 1').run();
  conn.prepare(`UPDATE journey_events SET detail = ? WHERE detail = ? AND ref_table = 'assessment_attempts'`).run(CHI_TIET_CP_TAY, CHI_TIET_CP_TU_SINH);
  conn.prepare(`UPDATE attempt_schedule_history SET reason = ? WHERE reason = ? AND action = 'created'`).run(CHI_TIET_CP_TAY, CHI_TIET_CP_TU_SINH);
  return kq;
}

function dungPetDemo(conn: any, o: { adminId: number; mbId: number; userId: Map<string, number> }): { soHv: number } {
  const admin = loadPrincipal(o.adminId);
  const gv = (ma: string) => o.userId.get(ma)!;
  const khaiGiang = addDays(mondayOf(DEMO_DATE), -35);
  const lop = taoLopVaPhanCong(admin, {
    branchId: o.mbId, chuongTrinh: 'PET', so: '01', startPeriodId: ensurePeriod(khaiGiang).id,
    slots: [{ skill: null, userId: gv('T_HA'), isCore: true }, { skill: 'listening', userId: gv('T_HA'), isCore: false },
      { skill: 'speaking', userId: gv('T_HA'), isCore: false }, { skill: 'reading', userId: gv('T_KHOA'), isCore: false },
      { skill: 'writing', userId: gv('T_KHOA'), isCore: false }],
  });
  conn.prepare('UPDATE classes SET cp_tu_dong = 1 WHERE id = ?').run(lop.id);
  const em = ['Lâm Bảo Ngọc', 'Hồ Minh Quân', 'Tạ Khánh Vy'].map((ten, i) => {
    commitIntake(admin, { classId: lop.id, rows: [{ fullName: ten, startWeek: khaiGiang, email: emailThu(), dob: '2012-03-01' }], idempotencyKey: `pet-demo-${ten}` } as any);
    const id = (conn.prepare('SELECT id FROM students WHERE full_name = ?').get(ten) as any).id as number;
    /* Head xếp Checkpoint 1 (tuần demo) cho HV đầu; HV sau vào lớp là có luôn (N557). */
    if (!i) taoCheckpointTay(lop.id, (conn.prepare(`SELECT id FROM learning_cycles WHERE student_id = ? AND status = 'active'`).get(id) as any).id, id, 1, mondayOf(DEMO_DATE), o.adminId);
    return id;
  });
  const cp1 = (sid: number) => (conn.prepare(`SELECT id FROM assessment_attempts WHERE student_id = ? AND kind = 'checkpoint' AND attempt_no = 1`).get(sid) as any).id as number;
  const diem: [number, Record<string, [number, number]>][] = [
    [em[0], { listening: [24, 30], speaking: [24, 30], reading: [31, 40], writing: [30, 40] }],
    [em[1], { listening: [15, 30], speaking: [22, 30], reading: [29, 40], writing: [29, 40] }],
  ];
  for (const [sid, mon] of diem) {
    for (const [k, [score, total]] of Object.entries(mon)) saveRegularScore(admin, cp1(sid), k, { score, total }, DEMO_DATE);
  }
  /* P13 KET-PET: Lâm Bảo Ngọc có Target 150; Hồ Minh Quân có Target 145 + kết quả thi thật B1 Preliminary (Overall 159 · Grade B · B1). */
  const cy = (sid: number) => (conn.prepare(`SELECT id FROM learning_cycles WHERE student_id = ? AND status = 'active'`).get(sid) as any).id as number;
  reviseTarget(admin, cy(em[0]), { newTarget: 150, effectiveFrom: khaiGiang, reason: 'Mục tiêu B1 Preliminary khi vào lớp' });
  reviseTarget(admin, cy(em[1]), { newTarget: 145, effectiveFrom: khaiGiang, reason: 'Mục tiêu B1 Preliminary khi vào lớp' });
  datKetQuaThiThat(admin, cy(em[1]), { ngayThi: addDays(DEMO_DATE, -2), r: 160, w: 155, l: 170, s: 150 });
  return { soHv: em.length };
}
