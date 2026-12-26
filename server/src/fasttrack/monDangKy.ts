/**
 * P8 MON-DANG-KY (plan.md 1.6 N13, N22 ④ — chỉ Fast Track): ĐỔI MÔN ĐĂNG KÝ của một lộ trình, xem trước hoặc lưu.
 *
 * Dùng lại phạm vi lượt có sẵn (`setSkillScope`): bài CHƯA THI (dòng lịch chưa có điểm, `scheduled` / `absent`) của môn bỏ → `required = 0`
 * lý do "Không học"; bài đã có điểm GIỮ (không xoá điểm — Q5). Bật lại môn → đúng các dòng "Không học" đó `required = 1`. Chỉ học một task
 * Writing → `bo_task` trên dòng Writing chưa thi. Case MỞ của môn bỏ → đóng "Không còn học môn" (PA đang chạy `cancelled`); bật lại không mở lại.
 * Xem trước và lưu cùng một hàm (`xemTruoc`) — web không tự suy tóm tắt.
 */
import { db, tx } from '../db.ts';
import { badRequest, forbidden, notFound, nowIso } from '../util.ts';
import { can, grantPhiaTvv, laAdminCua, type Principal } from '../permissions.ts';
import { writeAudit } from '../platform/audit.ts';
import { closeCasesBySystem, type ChupCaseDong } from '../cases/systemClose.ts';
import { capNhatConOCho } from './conOCho.ts';
import { setSkillScope } from './skillSchedule.ts';
import { refreshOutcome } from './attempts.ts';
import { demoToday } from '../demoConfig.ts';
import { programmeByCode, tenBaiLop } from '../normal/regular.ts';
import {
  tenLoaiBai, boMonLich, chuanMonCt, chuMonCt, luuMonCt, tenMonNgan, ENTRY_SKILL_SHORT, LY_DO_KHONG_HOC, SYSTEM_CLOSE_REASON_LABEL, PERMISSIONS, boTaskCua, chuMon, kyNangKhongHoc, luuMon, monThieu, type MonVao,
} from '../../../shared/domain/index.ts';

export type TomTatMon = {
  truoc: string; sau: string; doi: boolean;
  /** Bài chưa thi của môn bỏ → khỏi đợt. */
  boKhoiDot: number;
  /** Bài của môn bỏ đã có điểm — giữ nguyên. */
  giuDaCham: number;
  /** Bài chưa thi của môn bật lại → vào lại đợt. */
  batLai: number;
  caseDong: number;
  /** "W2" khi chỉ học W2 (Writing = W2), "W1" ngược lại; null = đủ hai task hoặc không học Writing. */
  writing: string | null;
  /** Thiếu kỹ năng đánh giá hoặc một task Writing → Overall "Không đủ bộ môn". */
  khongDuBoMon: boolean;
  /** Các dòng "Khi lưu, web sẽ" (mockup k4) — web hiện nguyên, không tự ghép. */
  dong: string[];
  /** Rà #2552 ④: Case vừa đóng "Không còn học môn" — Hoàn tác Học tiếp mở lại đúng chúng. */
  chupCase?: { chup: ChupCaseDong[]; tinHieu: number[] };
};

const CHUA_THI = new Set(['scheduled', 'absent']);

/** Chuẩn hoá ở biên: lỗi của hàm thuần → 400 (câu lỗi hiện tại ô Môn học). */
export function docMon(mon: MonVao): string | null {
  try { return luuMon(mon); } catch (e: any) { throw badRequest(e.message); }
}

/**
 * Ai đổi được môn (chủ SP 26/10 đêm): QL, Quản trị, GVCN (`student.edit` theo phạm vi) và phía TVV (vai TVV / CX — N52, `student.edit_more` đúng chi nhánh); N499 ①: + Admin chi nhánh em.
 * GV bộ môn không đổi được.
 */
export function duocDoiMon(p: Principal, ctx: { studentId?: number; classId?: number }): boolean {
  return can(p, PERMISSIONS.STUDENT_EDIT, ctx)
    || p.grants.some((g) => grantPhiaTvv(g) && can({ ...p, grants: [g] }, PERMISSIONS.STUDENT_EDIT_MORE, ctx))
    || laAdminCua(p, ctx);
}

/**
 * Ai đổi được LỘ TRÌNH của em (LO-TRINH-THEO-HV + [XM 2] chủ SP 11/11 "GVCN/ TVV/ Admin/ QL"): đúng các vai đổi Môn học (N499 ①: Admin đổi được cả hai).
 */
export function duocDoiLoTrinh(p: Principal, ctx: { studentId?: number; classId?: number }): boolean {
  return duocDoiMon(p, ctx);
}

export function apMonDangKy(p: Principal, cycleId: number, monVao: MonVao, o: { xemTruoc?: boolean; ngay?: string } = {}): TomTatMon {
  const conn = db();
  const cy = conn.prepare('SELECT id, student_id, route, status, mon_dang_ky, programme_code FROM learning_cycles WHERE id = ?').get(cycleId) as any;
  if (!cy) throw notFound('Không tìm thấy lộ trình');
  if (!duocDoiMon(p, { studentId: cy.student_id })) throw forbidden('Bạn không có quyền đổi môn học của học viên này.');
  if (cy.status !== 'active') throw badRequest('Lộ trình đã kết thúc — không đổi môn học.');
  if (!cy.route) return apMonThuong(p, cy, monVao, o);   // N155: lớp thường
  const luu = docMon(monVao);
  const khongHoc: string[] = kyNangKhongHoc(luu);
  const boTask = boTaskCua(luu);
  /* Một câu: mọi dòng lịch của lượt MT (không MT0 — ledger: MT0 không áp môn) còn hiệu lực + có điểm chưa (Writing: từng task). */
  const coDiemO = (o: string) => `EXISTS (SELECT 1 FROM assessment_scores sc WHERE sc.attempt_id = k.attempt_id AND sc.skill = ${o} AND (sc.band IS NOT NULL OR sc.raw_score IS NOT NULL))`;
  const dong = conn.prepare(
    `SELECT k.attempt_id, k.skill, k.required, k.scope_reason, k.sit_status, k.bo_task, a.attempt_no,
            CASE WHEN k.skill = 'writing' THEN ${coDiemO("'writing1'")} OR ${coDiemO("'writing2'")} ELSE ${coDiemO('k.skill')} END AS co_diem,
            ${coDiemO("'writing1'")} AS co_w1, ${coDiemO("'writing2'")} AS co_w2
       FROM attempt_skills k JOIN assessment_attempts a ON a.id = k.attempt_id
      WHERE a.cycle_id = ? AND a.status != 'cancelled' AND a.kind != 'mt0' ORDER BY a.attempt_no, k.id`,
  ).all(cycleId) as any[];
  const chuaThi = (r: any) => !r.co_diem && CHUA_THI.has(r.sit_status);
  const tat = dong.filter((r) => r.required && khongHoc.includes(r.skill) && chuaThi(r));
  const giu = dong.filter((r) => khongHoc.includes(r.skill) && r.co_diem);
  const bat = dong.filter((r) => !r.required && r.scope_reason === LY_DO_KHONG_HOC && !khongHoc.includes(r.skill));
  /*
   * Task Writing: bỏ task → đánh dấu `bo_task` ở mọi lượt mà task bỏ CHƯA có điểm (kể cả lượt đã chấm task kia — không để nợ task bỏ mãi);
   * đủ hai task lại / đổi task → chỉ lượt chưa thi gì (lượt đã chấm giữ như lúc chấm).
   */
  const doiTask = dong.filter((r) => r.skill === 'writing' && (r.required || bat.includes(r)) && !khongHoc.includes('writing') && (r.bo_task ?? null) !== boTask
    && r.sit_status !== 'cancelled' && (boTask ? !r[boTask === 'writing1' ? 'co_w1' : 'co_w2'] : chuaThi(r)));
  /* Tóm tắt theo bài (lượt × môn): bỏ = tắt kỹ năng + đánh dấu task bỏ; thêm = bật lại + gỡ / đổi task bỏ; giữ = bài môn bỏ đã có điểm. */
  const boMoi = boTask ? doiTask : [], themTask = boTask ? [] : doiTask;
  const giuW = boTask ? dong.filter((r) => r.skill === 'writing' && r[boTask === 'writing1' ? 'co_w1' : 'co_w2']) : [];
  /* Case mở của môn VỪA bỏ (không đóng lại Case mở sau lần bỏ trước): ô nhập vừa thiếu + "writing" khi vừa bỏ cả Writing. */
  const thieuCu = new Set<string>(monThieu(cy.mon_dang_ky)), khongHocCu = kyNangKhongHoc(cy.mon_dang_ky);
  const boChuDe: string[] = [...monThieu(luu).filter((k) => !thieuCu.has(k)), ...(khongHoc.includes('writing') && !khongHocCu.includes('writing') ? ['writing'] : [])];
  const caseIds = boChuDe.length ? (conn.prepare(
    `SELECT sc.id FROM sos_cases sc LEFT JOIN assessment_attempts a ON a.id = sc.attempt_id
      WHERE COALESCE(sc.cycle_id, a.cycle_id) = ? AND sc.status != 'done' AND sc.topic IN (${boChuDe.map(() => '?').join(',')})`,
  ).all(cycleId, ...boChuDe) as any[]).map((r) => r.id as number) : [];
  const tom: TomTatMon = {
    truoc: chuMon(cy.mon_dang_ky), sau: chuMon(luu), doi: luu !== (cy.mon_dang_ky ?? null),
    boKhoiDot: tat.length, giuDaCham: giu.length, batLai: bat.length, caseDong: caseIds.length,
    writing: boTask ? ENTRY_SKILL_SHORT[boTask === 'writing1' ? 'writing2' : 'writing1'] : null,
    khongDuBoMon: khongHoc.length > 0 || !!boTask,   // mockup k4 (Q4): chỉ học một task Writing cũng Không đủ bộ môn
    dong: [],
  };
  if (tom.doi) {
    const cu = new Set(monThieu(cy.mon_dang_ky)), moi = new Set(monThieu(luu));
    const ten = (ds: string[]) => ds.map((k) => ENTRY_SKILL_SHORT[k as keyof typeof ENTRY_SKILL_SHORT]).join(' ');
    const bo = ten([...moi].filter((k) => !cu.has(k))), them = ten([...cu].filter((k) => !moi.has(k)));
    const mt = (rs: any[]) => [...new Set(rs.map((r) => `MT${r.attempt_no}`))].join(', ');
    const dsBo = [...tat, ...boMoi], dsThem = [...bat, ...themTask], dsGiu = [...giu, ...giuW];
    if (bo && dsBo.length) tom.dong.push(`Bỏ ${bo} khỏi ${mt(dsBo)} (chưa có điểm) · lịch sử giữ`);
    if (bo && dsGiu.length) tom.dong.push(`${mt(dsGiu)} đã chấm giữ nguyên`);
    if (caseIds.length) tom.dong.push(`Đóng ${caseIds.length} Case (${ten(boChuDe.filter((k) => k !== 'writing'))}) — Không còn học môn`);
    if (them && dsThem.length) tom.dong.push(`Thêm ${them} vào ${mt(dsThem)} (chưa thi)`);
    if (them) tom.dong.push('Case đã đóng không tự mở lại');
    if (tom.writing || tom.khongDuBoMon) tom.dong.push([tom.writing && `Writing = ${tom.writing}`, tom.khongDuBoMon && 'Overall: Không đủ bộ môn'].filter(Boolean).join(' · '));
  }
  if (o.xemTruoc || !tom.doi) return tom;

  return tx(() => {
    conn.prepare('UPDATE learning_cycles SET mon_dang_ky = ? WHERE id = ?').run(luu, cycleId);
    /* "Không mock lại" đổi lịch cuối tuần là ngoại lệ N15 — đổi môn cũng không phải dời lịch nên không qua khoá T6–CN. */
    for (const r of tat) setSkillScope(p, r.attempt_id, r.skill, false, LY_DO_KHONG_HOC, { khongMockLai: true, monDangKy: true });
    for (const r of bat) setSkillScope(p, r.attempt_id, r.skill, true, null, { khongMockLai: true, monDangKy: true });
    for (const r of doiTask) conn.prepare(`UPDATE attempt_skills SET bo_task = ? WHERE attempt_id = ? AND skill = 'writing'`).run(boTask, r.attempt_id);
    capNhatConOCho(doiTask.map((r) => r.attempt_id));
    if (caseIds.length) {
      /* SOS-TAM-PA: Case tạm (cả ô chưa nhận xét) của môn bỏ — tín hiệu của lượt chưa chốt hết căn cứ, thu hồi cùng lúc đóng (không để tín hiệu nối Case đã đóng). */
      conn.prepare(`UPDATE case_signals SET status = 'withdrawn', withdrawn_reason = ?, updated_at = ? WHERE status = 'linked'
          AND case_id IN (SELECT id FROM sos_cases WHERE tam = 1 AND id IN (${caseIds.map(() => '?').join(',')}))`).run(SYSTEM_CLOSE_REASON_LABEL.khong_con_hoc_mon, nowIso(), ...caseIds);
      const cs = closeCasesBySystem({ actorUserId: p.userId, studentId: cy.student_id, reason: 'khong_con_hoc_mon', on: o.ngay ?? demoToday(), caseIds });
      if (cs.chup.length || cs.withdrawnSignalIds.length) tom.chupCase = { chup: cs.chup, tinHieu: cs.withdrawnSignalIds };
    }
    /* R1-NO-NHO: lượt vừa đổi bài (bỏ task W1 khi W2 đã chấm…) có thể vừa đủ điểm → kết quả + tín hiệu / Case ngay, như khi lưu điểm.
       Chỉ lượt đã có điểm — lượt rỗng không đổi trạng thái / tín hiệu (lô Sửa cả lớp không làm mới hàng chục lượt tương lai). */
    const coDiem = new Set(dong.filter((r) => r.co_diem).map((r) => r.attempt_id as number));
    /* D7 (chủ SP 27/10): lượt có bài môn vừa bỏ / vừa bật lại đã chấm (`giu`) cũng làm mới — mức SOS + Phối hợp tính lại theo môn còn học. */
    const lamMoi = [...new Set([...tat, ...bat, ...doiTask, ...giu, ...giuW].map((r) => r.attempt_id as number))].filter((id) => coDiem.has(id));
    /* P8 (#595): môn bỏ không sinh tín hiệu / Case — chặn chung ở `boMonDaBo` (cases/sos.ts), mọi đường làm mới lượt đi qua đó. */
    for (const id of lamMoi) refreshOutcome(p, id);
    writeAudit({
      actorUserId: p.userId, action: 'cycle.mon_dang_ky', entityType: 'learning_cycle', entityId: cycleId, entityLabel: 'Môn học',
      before: { monDangKy: tom.truoc }, after: { monDangKy: tom.sau, boKhoiDot: tom.boKhoiDot, giuDaCham: tom.giuDaCham, batLai: tom.batLai, caseDong: tom.caseDong },
    });
    return tom;
  });
}

/** N155: bộ môn chọn được của lộ trình lớp thường = môn của chương trình (như Progress / Final Test). */
export const boMonThuong = (ct: string | null | undefined): readonly string[] => boMonLich(ct ?? null, programmeByCode(ct)?.skills);

/**
 * N155 (chủ SP 08/12): đổi môn đăng ký LỘ TRÌNH LỚP THƯỜNG — hệ quả như FT: bài CHƯA THI (Progress / Final Test, chưa điểm) của môn bỏ → `required = 0`
 * lý do "Không học" (kết quả tính trên môn còn lại, không còn ô chờ); bài đã có điểm GIỮ; bật lại môn → đúng các dòng đó về lại; Case mở của môn bỏ đóng
 * "Không còn học môn". Không có task Writing / "Không đủ bộ môn" (lớp thường tính tỷ lệ trên môn còn lại).
 */
function apMonThuong(p: Principal, cy: any, monVao: MonVao, o: { xemTruoc?: boolean; ngay?: string }): TomTatMon {
  const conn = db();
  const ct = cy.programme_code as string | null;
  const bo = boMonThuong(ct);
  let luu: string | null;
  try { luu = luuMonCt(monVao, bo); } catch (e: any) { throw badRequest(e.message); }
  const hoc = chuanMonCt(luu, bo);
  const khongHoc = bo.filter((k) => !hoc.has(k));
  let cuHoc: Set<string>;
  try { cuHoc = chuanMonCt(cy.mon_dang_ky, bo); } catch { cuHoc = new Set(bo); }
  const dong = conn.prepare(
    `SELECT k.attempt_id, k.skill, k.required, k.scope_reason, k.sit_status, a.attempt_no, a.kind, a.class_id,
            EXISTS (SELECT 1 FROM assessment_scores sc WHERE sc.attempt_id = k.attempt_id AND sc.skill = k.skill AND (sc.band IS NOT NULL OR sc.raw_score IS NOT NULL)) AS co_diem
       FROM attempt_skills k JOIN assessment_attempts a ON a.id = k.attempt_id
      WHERE a.cycle_id = ? AND a.status != 'cancelled' AND a.kind != 'mt0' ORDER BY a.attempt_no, k.id`,
  ).all(cy.id) as any[];
  const tat = dong.filter((r) => r.required && khongHoc.includes(r.skill) && !r.co_diem && CHUA_THI.has(r.sit_status));
  const giu = dong.filter((r) => khongHoc.includes(r.skill) && r.co_diem);
  const bat = dong.filter((r) => !r.required && r.scope_reason === LY_DO_KHONG_HOC && !khongHoc.includes(r.skill));
  const boMoi = khongHoc.filter((k) => cuHoc.has(k));
  const caseIds = boMoi.length ? (conn.prepare(
    `SELECT sc.id FROM sos_cases sc LEFT JOIN assessment_attempts a ON a.id = sc.attempt_id
      WHERE COALESCE(sc.cycle_id, a.cycle_id) = ? AND sc.status != 'done' AND sc.topic IN (${boMoi.map(() => '?').join(',')})`,
  ).all(cy.id, ...boMoi) as any[]).map((r) => r.id as number) : [];
  const tom: TomTatMon = {
    truoc: chuMonCt(cy.mon_dang_ky, bo, ct), sau: chuMonCt(luu, bo, ct), doi: luu !== (cy.mon_dang_ky ?? null),
    boKhoiDot: tat.length, giuDaCham: giu.length, batLai: bat.length, caseDong: caseIds.length, writing: null, khongDuBoMon: false, dong: [],
  };
  if (tom.doi) {
    const ten = (ds: string[]) => ds.map((k) => tenMonNgan(ct, k)).join(' ');
    const bai = (rs: any[]) => [...new Set(rs.map((r) => tenBaiLop(r.class_id, r.kind, r.attempt_no) ?? tenLoaiBai(r.kind, r.attempt_no) ?? `Bài ${r.attempt_no}`))].join(', ');
    const them = ten(bo.filter((k) => hoc.has(k) && !cuHoc.has(k)));
    if (boMoi.length && tat.length) tom.dong.push(`Bỏ ${ten(boMoi)} khỏi ${bai(tat)} (chưa có điểm) · lịch sử giữ`);
    if (boMoi.length && giu.length) tom.dong.push(`${bai(giu)} đã chấm giữ nguyên`);
    if (caseIds.length) tom.dong.push(`Đóng ${caseIds.length} Case (${ten(boMoi)}) — Không còn học môn`);
    if (them && bat.length) tom.dong.push(`Thêm ${them} vào ${bai(bat)} (chưa thi)`);
    if (them) tom.dong.push('Case đã đóng không tự mở lại');
  }
  if (o.xemTruoc || !tom.doi) return tom;
  return tx(() => {
    conn.prepare('UPDATE learning_cycles SET mon_dang_ky = ? WHERE id = ?').run(luu, cy.id);
    for (const r of tat) setSkillScope(p, r.attempt_id, r.skill, false, LY_DO_KHONG_HOC, { khongMockLai: true, monDangKy: true });
    for (const r of bat) if (!r.co_diem) setSkillScope(p, r.attempt_id, r.skill, true, null, { khongMockLai: true, monDangKy: true });
    /* D7 như FT: bài ĐÃ CHẤM của môn bỏ giữ điểm nhưng ra khỏi kết quả + SOS (`evaluateRegular` bỏ dòng `required = 0`); bật lại môn → trả về. */
    const datGiu = conn.prepare('UPDATE attempt_skills SET required = ?, scope_reason = ? WHERE attempt_id = ? AND skill = ?');
    for (const r of giu) if (r.required) datGiu.run(0, LY_DO_KHONG_HOC, r.attempt_id, r.skill);
    for (const r of bat) if (r.co_diem) datGiu.run(1, null, r.attempt_id, r.skill);
    if (caseIds.length) {
      conn.prepare(`UPDATE case_signals SET status = 'withdrawn', withdrawn_reason = ?, updated_at = ? WHERE status = 'linked'
          AND case_id IN (SELECT id FROM sos_cases WHERE tam = 1 AND id IN (${caseIds.map(() => '?').join(',')}))`).run(SYSTEM_CLOSE_REASON_LABEL.khong_con_hoc_mon, nowIso(), ...caseIds);
      const cs = closeCasesBySystem({ actorUserId: p.userId, studentId: cy.student_id, reason: 'khong_con_hoc_mon', on: o.ngay ?? demoToday(), caseIds });
      if (cs.chup.length || cs.withdrawnSignalIds.length) tom.chupCase = { chup: cs.chup, tinHieu: cs.withdrawnSignalIds };
    }
    /* Lượt có điểm vừa đổi phạm vi → kết quả tính lại trên môn còn lại (như FT R1-NO-NHO). */
    const coDiem = new Set(dong.filter((r) => r.co_diem).map((r) => r.attempt_id as number));
    for (const id of [...new Set([...tat, ...bat, ...giu].map((r) => r.attempt_id as number))].filter((x) => coDiem.has(x))) refreshOutcome(p, id);
    writeAudit({
      actorUserId: p.userId, action: 'cycle.mon_dang_ky', entityType: 'learning_cycle', entityId: cy.id, entityLabel: 'Môn học',
      before: { monDangKy: tom.truoc }, after: { monDangKy: tom.sau, boKhoiDot: tom.boKhoiDot, giuDaCham: tom.giuDaCham, batLai: tom.batLai, caseDong: tom.caseDong },
    });
    return tom;
  });
}
