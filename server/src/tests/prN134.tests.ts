/**
 * N134 (chủ SP 03/12) — SOS chỉ chốt khi đủ điểm: vắng / dời tuần = còn chờ; lượt đã lỡ chốt (luật cũ) về tạm một lần, chốt lại không nhân đôi việc.
 */
import type { YThucTestKit } from './yThuc.tests.ts';
import { tieuChiThu } from '../seed/tieuChiThu.ts';
import { emailThu } from '../seed/emailThu.ts';

export async function runPrN134Tests(t: YThucTestKit) {
  const { check, assert, conn, P, classId } = t;
  const attempts: any = await import('../fasttrack/attempts.ts');
  const skillSchedule: any = await import('../fasttrack/skillSchedule.ts');
  const sos: any = await import('../cases/sos.ts');
  const sosCha: any = await import('../yThuc/sosCha.ts');
  const absence: any = await import('../fasttrack/absence.ts');
  const week: any = await import('../platform/week.ts');
  const dm: any = await import('../../../shared/domain/index.ts');
  const { migratePrN134, luotChotSaiN134, KHOA_N134 } = await import('../migrate/prN134.ts');
  const { veTamSos } = await import('../yThuc/sosVeTam.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  console.log('\nN134 · SOS chỉ chốt khi đủ điểm');

  /* L46 (chủ SP 07/12): dữ liệu mẫu mới dựng (`duLieuNen` coi N134 đã chạy) KHÔNG có lượt chốt SOS sai — trước: Case thật của MT3 (2/4 kỹ năng) trong seed. */
  check('L46: seed không lượt Mock chốt SOS khi chưa đủ điểm', () => {
    const sai = luotChotSaiN134(conn);
    assert(sai.length === 0, `lượt chốt sai trong seed: ${JSON.stringify(sai)}`);
  });

  const thu = <T>(fn: () => T): T => {
    conn.exec('BEGIN IMMEDIATE');
    try { return fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); }
  };
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const one = (sql: string, ...a: unknown[]) => all(sql, ...a)[0];

  const lop = classId('MB FT 101');
  const QL = P.mbManager;
  const W = week.ensurePeriod('2026-11-02').id as number;
  week.ensurePeriod('2026-11-09'); week.ensurePeriod('2026-11-16');
  const TRONG = '2026-11-04', BU = '2026-11-11';
  const intake: any = await import('../classes/intake.ts');
  const luot = ['N134 HV A', 'N134 HV B'].map((ten) => {
    const r = intake.commitIntake(P.admin, { classId: lop, rows: [{ fullName: ten, target: 7, email: emailThu(), dob: '2010-01-01' }], idempotencyKey: `n134-${ten}` });
    return one(`SELECT id FROM assessment_attempts WHERE student_id = ? AND kind = 'mock' ORDER BY attempt_no DESC LIMIT 1`, r.studentIds[0]).id as number;
  });
  const dung = (aid: number) => {
    skillSchedule.ensureSkillRows(aid);
    const a = one('SELECT * FROM assessment_attempts WHERE id = ?', aid);
    for (const sql of ['DELETE FROM assessment_scores WHERE attempt_id = ?', 'DELETE FROM skill_move_requests WHERE attempt_id = ?',
      'DELETE FROM attempt_skill_skips WHERE attempt_id = ?', 'DELETE FROM sos_coordination_actions WHERE attempt_id = ?']) conn.prepare(sql).run(aid);
    conn.prepare(`UPDATE sos_cases SET status = 'done', dedup_key = NULL WHERE student_id = ?`).run(a.student_id);
    conn.prepare('DELETE FROM case_signals WHERE student_id = ?').run(a.student_id);
    conn.prepare(`UPDATE attempt_skills SET planned_period_id = ?, sit_status = 'scheduled', required = 1, absence_move_count = 0, huy_vang = 0,
      absent_from_no_show = 0, deadline_override = NULL WHERE attempt_id = ?`).run(W, aid);
    const delta = dm.expectationDelta(a.attempt_no, attempts.routeCuaLuot(a));
    conn.prepare(`UPDATE assessment_attempts SET status = 'planned', lich_su = 0, planned_period_id = ?, deadline_override = NULL, target_at_attempt = ? WHERE id = ?`)
      .run(W, 6.5 + delta, aid);
    xoaNho();
  };
  const diem = (aid: number, s: string, band: number, today = TRONG) =>
    attempts.saveScore(QL, aid, s, s === 'listening' || s === 'reading' ? { band } : { criteria: tieuChiThu(band) }, today);
  const vang = (aid: number, s: string, today = TRONG) => attempts.saveScore(QL, aid, s, { noShow: true }, today);
  const kq = (aid: number) => { xoaNho(); return attempts.resultOf(one('SELECT * FROM assessment_attempts WHERE id = ?', aid)); };
  const caseThat = (aid: number) => all(`SELECT * FROM sos_cases WHERE attempt_id = ? AND tam = 0 AND status != 'done'`, aid);
  const caseTam = (aid: number) => all(`SELECT * FROM sos_cases WHERE attempt_id = ? AND tam = 1 AND status != 'done'`, aid);
  const viecCho = (aid: number) => all(`SELECT * FROM sos_coordination_actions WHERE attempt_id = ? AND status = 'pending'`, aid);
  /** Dữ liệu LUẬT CŨ: L 5 / R W 6.5 có điểm, S vắng → dời; lượt bị ép chốt (OV-1c cũ coi dời là xong) → Case + Phối hợp. */
  const chotCu = (aid: number) => {
    dung(aid);
    diem(aid, 'listening', 5); diem(aid, 'reading', 6.5); diem(aid, 'writing1', 6.5); diem(aid, 'writing2', 6.5);
    vang(aid, 'speaking');
    const at = one('SELECT * FROM assessment_attempts WHERE id = ?', aid);
    sos.raiseSignalsForResult(QL, at, { ...attempts.resultOf(at), chot: true });
    xoaNho();
  };

  check('N134-1 · kyNangXongThieu: chỉ huỷ / Không dự thi là cuối — vắng (absent) / dời tuần còn chờ', () => {
    const kn = (sit: string, doi = 0) => [{ skill: 'speaking', required: 1, sit_status: sit, absence_move_count: doi }];
    assert(dm.kyNangXongThieu(kn('cancelled'), []).join() === 'speaking', 'huỷ = cuối');
    assert(dm.kyNangXongThieu(kn('absent'), []).length === 0, 'vắng chờ QL = còn chờ');
    assert(dm.kyNangXongThieu(kn('scheduled', 1), []).length === 0, 'đã dời tuần = còn chờ');
    assert(dm.kyNangXongThieu(kn('scheduled'), [{ skill: 'speaking', band: null, no_show_cu: 1 }]).join() === 'speaking', 'Không dự thi = cuối');
    assert(dm.kyNangXongThieu([{ ...kn('cancelled')[0], huy_vang: 3 }], []).length === 0, 'N81: huỷ vì quá hạn chấm (huy_vang 3) vẫn chưa làm — không chốt');
  });

  /* Rà #2629 (1): HV không thi bù — đường thoát: ô dời vẫn là bài chờ điểm ở tuần mới; "-" lần 2 → huỷ (vắng 2 lần) → lượt chốt. */
  check('N134-6 · dời rồi vắng lần 2 ở tuần thi bù → huỷ phần thi → lượt chốt (Case thật + Phối hợp), không chờ mãi', () => thu(() => {
    const a = luot[0];
    dung(a);
    diem(a, 'listening', 5); diem(a, 'reading', 6.5); diem(a, 'writing1', 6.5); diem(a, 'writing2', 6.5);
    vang(a, 'speaking');
    assert(!kq(a).chot && caseThat(a).length === 0, 'dời lần 1 = còn chờ');
    vang(a, 'speaking', BU);
    assert(one(`SELECT sit_status s FROM attempt_skills WHERE attempt_id = ? AND skill = 'speaking'`, a).s === 'cancelled', 'vắng lần 2 = huỷ phần thi');
    assert(kq(a).chot && caseThat(a).length === 1 && viecCho(a).length > 0, `chốt sau huỷ: Case ${caseThat(a).length}, Phối hợp ${viecCho(a).length}`);
  }));

  check('N134-2 · lượt mới: ba kỹ năng có điểm + S dời → SOS tạm, KHÔNG Case thật / Phối hợp; S có điểm thi bù → chốt', () => thu(() => {
    const a = luot[0];
    dung(a);
    diem(a, 'listening', 5); diem(a, 'reading', 6.5); diem(a, 'writing1', 6.5); diem(a, 'writing2', 6.5);
    vang(a, 'speaking');
    assert(!kq(a).chot && kq(a).sosLevel === 1, `dời: ${JSON.stringify({ c: kq(a).chot, s: kq(a).sosLevel })}`);
    assert(caseThat(a).length === 0 && viecCho(a).length === 0, `không việc: Case ${caseThat(a).length}, Phối hợp ${viecCho(a).length}`);
    diem(a, 'speaking', 6.5, BU);   // Overall 6.0 < 6.5, chỉ L dưới → SOS 1
    assert(kq(a).chot && caseThat(a).length === 1 && viecCho(a).length > 0, `chốt: Case ${caseThat(a).length}, Phối hợp ${viecCho(a).length}`);
  }));

  check('N134-3 · migrate: lượt lỡ chốt → việc chưa ai ghi bỏ (hệ thống), việc đã ghi giữ; Case chưa đụng → tạm; chạy lại không đổi', () => thu(() => {
    const [a, b] = luot;
    chotCu(a); chotCu(b);
    const truocA = viecCho(a), truocB = viecCho(b);
    assert(caseThat(a).length === 1 && truocA.length > 0 && truocB.length > 1, `dựng: Case ${caseThat(a).length}, Phối hợp ${truocA.length}/${truocB.length}`);
    /* b: một việc đã có kết quả ghi riêng → giữ; Case của b có PA GV → giữ thật. */
    conn.prepare(`INSERT INTO viec_ket_qua (loai, ref_id, noi_dung, sua_boi, sua_luc) VALUES ('phoi_hop', ?, 'Đã gọi HV', ?, ?)`).run(truocB[0].id, QL.userId, new Date().toISOString());
    const cb = caseThat(b)[0];
    conn.prepare(`INSERT INTO case_interventions (case_id, kind, description, status, preset, created_at) VALUES (?, 'tutor', 'Kèm 1-1', 'started', 0, ?)`).run(cb.id, new Date().toISOString());
    /* Rà #2629 (4): chuông chưa đọc của lượt / việc / Case vừa về tạm → xoá; chuông đã đọc giữ. */
    const tb = (khoa: string, doc: boolean) => conn.prepare(`INSERT INTO notifications (user_id, kind, title, dedup_key, created_at, read_at) VALUES (?, 'sos', 'thử', ?, ?, ?)`)
      .run(QL.userId, khoa, new Date().toISOString(), doc ? new Date().toISOString() : null);
    tb(`sos:${a}:9`, false); tb(`gv:phoi_hop:${truocA[0].id}:giao:x:1`, false); tb(`case_open:${caseThat(a)[0].id}`, false); tb(`sos:${a}:8`, true);
    conn.prepare('DELETE FROM demo_config WHERE key = ?').run(KHOA_N134);
    const ds = luotChotSaiN134(conn);
    assert(ds.includes(a) && ds.includes(b), `lượt chốt sai: ${JSON.stringify(ds.filter((x: number) => luot.includes(x)))}`);
    const ke = veTamSos(conn, [a, b], false);
    const applied: string[] = [];
    const lam = migratePrN134(conn, applied).filter((d: any) => luot.includes(d.attemptId));
    assert(JSON.stringify(ke) === JSON.stringify(lam), `kế hoạch khớp làm: ${JSON.stringify(ke)} · ${JSON.stringify(lam)}`);
    xoaNho();
    assert(viecCho(a).length === 0 && caseThat(a).length === 0 && caseTam(a).length === 1, `a: chờ ${viecCho(a).length}, thật ${caseThat(a).length}, tạm ${caseTam(a).length}`);
    assert(caseTam(a)[0].han_xac_nhan === null, 'Case tạm không hạn');
    assert(!one(`SELECT 1 x FROM case_interventions WHERE case_id = ? AND status != 'cancelled'`, caseTam(a)[0].id), 'PA quy chế chờ đã huỷ');
    assert(all(`SELECT * FROM sos_coordination_actions WHERE attempt_id = ? AND status = 'removed' AND remove_reason_code = 'system_ve_tam'`, a).length === truocA.length, 'việc bỏ có lý do hệ thống');
    assert(viecCho(b).length === 1 && viecCho(b)[0].id === truocB[0].id && caseThat(b).length === 1, `b: giữ việc đã ghi ${viecCho(b).length}, Case ${caseThat(b).length}`);
    assert(one(`SELECT COUNT(*) n FROM sos_case_history WHERE case_id = ? AND field = 'tam' AND new_value = '1'`, caseTam(a)[0].id).n === 1, 'lịch sử Case về tạm');
    assert(applied.length === 1 && /^N134: .*xoá \d+ chuông/.test(applied[0]), `nhật ký: ${applied.join(' | ')}`);
    const conChuong = all(`SELECT dedup_key k FROM notifications WHERE dedup_key IN (?, ?, ?, ?)`, `sos:${a}:9`, `gv:phoi_hop:${truocA[0].id}:giao:x:1`, `case_open:${caseTam(a)[0].id}`, `sos:${a}:8`).map((r) => r.k);
    assert(JSON.stringify(conChuong) === JSON.stringify([`sos:${a}:8`]), `chuông còn: ${JSON.stringify(conChuong)}`);
    /* Rà #2629 (2): lượt mọi việc hệ thống bỏ → không việc chính "SOS · HV", không "Tự xong"; b (còn việc đã ghi) giữ việc chính. */
    xoaNho();
    const cha: any = sosCha.chaCuaLuot([a, b], P.admin);
    assert(cha.get(a)?.veTam === true && !!cha.get(b) && !cha.get(b).veTam, `việc chính: a ${cha.get(a)?.veTam} (N541: chỉ mở lại được, ghi SOS về tạm), b ${cha.get(b)?.veTam}`);
    assert(!sosCha.dongChaCongViec([lop], true).some((c: any) => c.attemptId === a), 'Công việc không còn dòng SOS của lượt tạm');
    assert(migratePrN134(conn, []).length === 0, 'chạy lại (đã khoá) không đổi');
  }));

  check('N134-5 · vắng chờ Quản lý = còn chờ; hết hạn duyệt → huỷ phần thi → lượt chốt NGAY (Case + Phối hợp), không chờ ai lưu điểm', () => thu(() => {
    const a = luot[0];
    dung(a);
    diem(a, 'listening', 5); diem(a, 'reading', 6.5); diem(a, 'writing1', 6.5); diem(a, 'writing2', 6.5);
    skillSchedule.setSitStatus(QL, a, 'speaking', 'absent', 'HV vắng buổi Speaking');
    assert(!kq(a).chot && caseThat(a).length === 0 && viecCho(a).length === 0, `vắng chờ QL: chot ${kq(a).chot}, Case ${caseThat(a).length}`);
    conn.prepare(`INSERT INTO skill_move_requests (attempt_id, skill, move_no, from_period_id, to_period_id, reason, requested_on, decide_by, status, created_at)
      VALUES (?, 'speaking', 1, ?, ?, 'Xin dời (N134-5)', '2026-11-04', '2026-11-08', 'pending', ?)`).run(a, W, week.ensurePeriod('2026-11-09').id, new Date().toISOString());
    assert(absence.sweepExpiredMoves('2026-11-10') >= 1, 'quét đề nghị hết hạn');
    xoaNho();
    assert(one(`SELECT sit_status s FROM attempt_skills WHERE attempt_id = ? AND skill = 'speaking'`, a).s === 'cancelled', 'S huỷ');
    assert(kq(a).chot && caseThat(a).length === 1 && viecCho(a).length > 0, `chốt sau huỷ: Case ${caseThat(a).length}, Phối hợp ${viecCho(a).length}`);
  }));

  check('N134-4 · sau migrate: S có điểm → chốt lại, Case tạm thành thật + Phối hợp hồi, không nhân đôi', () => thu(() => {
    const a = luot[0];
    chotCu(a);
    const soViec = viecCho(a).length;
    conn.prepare('DELETE FROM demo_config WHERE key = ?').run(KHOA_N134);
    migratePrN134(conn, []);
    xoaNho();
    diem(a, 'speaking', 6.5, BU);   // Overall 6.0 < 6.5, chỉ L dưới → SOS 1
    assert(kq(a).chot, 'đủ điểm → chốt');
    assert(caseThat(a).length === 1 && caseTam(a).length === 0, `Case: thật ${caseThat(a).length}, tạm ${caseTam(a).length}`);
    assert(caseThat(a)[0].han_xac_nhan, 'Case chốt lại có hạn xác nhận');
    assert(viecCho(a).length === soViec, `Phối hợp hồi đủ, không đôi: ${viecCho(a).length} / ${soViec}`);
    assert(all(`SELECT kind, COUNT(*) n FROM sos_coordination_actions WHERE attempt_id = ? GROUP BY kind HAVING n > 1`, a).length === 0, 'mỗi loại việc một dòng');
    xoaNho();
    assert(sosCha.chaCuaLuot([a], P.admin).get(a)?.trangThai === 'mo', 'chốt lại → việc chính SOS về (đang làm)');
  }));
}
