/**
 * PHÉP KIỂM ĐỢT 13 (chủ SP 23/12, N362–N367). Ca ghi chạy trong giao dịch cuộn lại.
 * Việc 1 (N363): nội dung của lộ trình đã kết thúc — ai sửa được gì, và sửa thì không đụng gì tới lộ trình đang học.
 */
import fs from 'node:fs';
import path from 'node:path';
import { emailThu } from '../seed/emailThu.ts';

export async function runPrDot13Tests(t: any) {
  const { check, assert, conn, P, TODAY, addDays, classId } = t;
  const att: any = await import('../fasttrack/attempts.ts');
  const abs: any = await import('../fasttrack/absence.ts');
  const ltd: any = await import('../fasttrack/loTrinhDong.ts');
  const viol: any = await import('../yThuc/violations.ts');
  const xu: any = await import('../yThuc/xuLy.ts');
  const rac: any = await import('../platform/khoiPhucRac.ts');
  const cyc: any = await import('../fasttrack/cycles.ts');
  const intake: any = await import('../classes/intake.ts');
  const kh: any = await import('../keHoach/keHoachTest.ts');
  const tt: any = await import('../loTrinh/thiThat.ts');
  const cases: any = await import('../cases/cases.ts');
  const bai: any = await import('../students/baiTrenLop.ts');
  const dm: any = await import('../../../shared/domain/index.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  const { boLichTuTao } = await import('./luotThu.ts');
  console.log('\nĐợt 13');
  const one = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const thu = (fn: () => void) => () => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  /** 'ok' hoặc mã lỗi. */
  const ma = (fn: () => unknown): any => { xoaNho(); try { fn(); return 'ok'; } catch (e: any) { return e.status ?? `lỗi mã: ${e.message}`; } finally { xoaNho(); } };
  const bang = (all("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'") as { name: string }[]).map((r) => r.name);
  /** Số dòng của mọi bảng — bảng nào đổi thì ghi "tên: trước → sau". */
  const demBang = () => new Map(bang.map((b) => [b, one(`SELECT COUNT(*) n FROM "${b}"`).n as number]));
  const doi = (truoc: Map<string, number>) => [...demBang()].filter(([b, n]) => n !== truoc.get(b)).map(([b, n]) => `${b}: ${n - truoc.get(b)!}`).sort().join(' · ');

  const L = classId('MB FT 101');
  /* MT đã có điểm đủ 4 kỹ năng của lớp L; lộ trình của nó đóng, HV đã sang lộ trình mới. */
  const lichSu = () => {
    const a = one(`SELECT a.id, a.cycle_id, a.student_id FROM assessment_attempts a JOIN learning_cycles cy ON cy.id = a.cycle_id
      WHERE a.class_id = ? AND a.kind = 'mock' AND a.status != 'cancelled' AND a.lich_su = 0 AND cy.route IS NOT NULL AND cy.status = 'active' AND a.o_cho_tu IS NULL
        AND (SELECT COUNT(*) FROM assessment_scores s WHERE s.attempt_id = a.id AND s.band >= 5.5) >= 4 ORDER BY a.id LIMIT 1`, L);
    assert(a, 'seed thiếu MT đủ điểm ở MB FT 101');
    conn.prepare("UPDATE learning_cycles SET status = 'completed', ended_at = ? WHERE id = ?").run(addDays(TODAY, -1), a.cycle_id);
    conn.prepare(`INSERT INTO learning_cycles (student_id, seq, route, programme_code, status, started_at, created_at, target_score)
      SELECT student_id, seq + 50, 'LT2', 'FT', 'active', ?, ?, target_score FROM learning_cycles WHERE id = ?`).run(TODAY, TODAY, a.cycle_id);
    xoaNho();
    return a as { id: number; cycle_id: number; student_id: number };
  };
  const diem = (id: number) => all('SELECT skill, raw_score, c1, c2, c3, c4, band FROM assessment_scores WHERE attempt_id = ? ORDER BY skill', id);
  const tuan = (sid: number) => JSON.stringify(all('SELECT k.id, k.planned_period_id, k.sit_status FROM attempt_skills k JOIN assessment_attempts a ON a.id = k.attempt_id WHERE a.student_id = ? ORDER BY k.id', sid));

  /** GV chỉ có vai GV, không phân công ở lớp L. */
  const gvKhac = () => all(`SELECT DISTINCT ta.user_id u FROM teacher_assignments ta JOIN users u ON u.id = ta.user_id AND u.status = 'active'
    WHERE ta.status = 'active' AND ta.user_id NOT IN (SELECT user_id FROM teacher_assignments WHERE class_id = ?) ORDER BY 1`, L).map((r) => loadPrincipal(r.u)).find((p) => p.grants.every((g: any) => g.roleKey === 'teacher'))!;

  // ------------------------------------------------------------------ Việc 1 · điểm
  check('N363 · điểm MT của lộ trình cũ: GV, GVCN lớp đó, Head, QT sửa được (ô mở đúng môn); GV lớp khác, GV đã thôi dạy, TVV thì không', thu(() => {
    const a = lichSu();
    const cua = (p: any) => ma(() => ltd.chanLuotLtDong(p, a.id, true));
    for (const [ten, p] of [['GV L/R', P.lrTeacher], ['GVCN', P.coreTeacher], ['Head', P.mbManager], ['QT', P.admin]] as const) assert(cua(p) === 'ok', `${ten}: ${cua(p)}`);
    const o = (p: any) => att.attemptDetail(p, a.id).cells.find((c: any) => c.skill === 'listening').canEdit;
    assert(o(P.lrTeacher) && o(P.mbManager), 'ô Listening phải mở cho GV L/R và Head');
    const la = gvKhac();
    assert(la && cua(la) === 403, `GV lớp khác: ${la && cua(la)}`);
    assert(ma(() => att.saveScore(la, a.id, 'listening', { rawScore: 20 })) === 403, 'GV lớp khác gọi thẳng hàm lưu');
    conn.prepare("UPDATE teacher_assignments SET status = 'ended', effective_to = ? WHERE class_id = ? AND user_id = ?").run(addDays(TODAY, -1), L, P.lrTeacher.userId);
    assert(cua(loadPrincipal(P.lrTeacher.userId)) === 403, 'GV đã thôi dạy lớp đó');
  }));
  check('N363 · dời tuần, bỏ kỹ năng của lộ trình cũ vẫn chỉ Head + QT; câu chặn đường điểm nói đủ ai sửa được', thu(() => {
    const a = lichSu();
    for (const p of [P.lrTeacher, P.coreTeacher]) assert(ma(() => ltd.chanLuotLtDong(p, a.id)) === 403, 'GV / GVCN không dời được');
    for (const p of [P.mbManager, P.admin]) assert(ma(() => ltd.chanLuotLtDong(p, a.id)) === 'ok', 'Head / QT dời được');
    let cau = ''; try { ltd.chanLuotLtDong(gvKhac(), a.id, true); } catch (e: any) { cau = e.message; }
    assert(/đã kết thúc: GV lớp đó, GVCN, Head hoặc Quản trị sửa được\.$/.test(cau), cau);
  }));
  check('N363 · sửa điểm MT cũ từ đạt xuống trượt nặng: chỉ điểm + lịch sử đổi — không Case, SOS, tín hiệu, việc, chuông; tuần MT của HV không đổi', thu(() => {
    const a = lichSu(), truoc = demBang(), t0 = tuan(a.student_id), dm = conn.prepare('SELECT status FROM sos_cases WHERE student_id = ? ORDER BY id'), c0 = JSON.stringify(dm.all(a.student_id));
    att.saveScore(P.lrTeacher, a.id, 'listening', { rawScore: 3 });
    assert(diem(a.id).find((s) => s.skill === 'listening').raw_score === 3, 'điểm chưa đổi');
    const la = doi(truoc);
    assert(!/case|sos|signal|notif|task|viec|duyet|tin_|attempt_skills|assessment_attempts/i.test(la), `bảng đổi: ${la}`);
    assert(tuan(a.student_id) === t0 && JSON.stringify(dm.all(a.student_id)) === c0, 'tuần MT hoặc Case đổi');
    assert(/audit_logs: 1( |$)/.test(la), `nhật ký: ${la}`);
  }));
  check('N363 · xoá điểm, huỷ + khôi phục điểm MT cũ: cũng không sinh Case / việc / chuông', thu(() => {
    const a = lichSu(), truoc = demBang();
    att.saveScore(P.lrTeacher, a.id, 'listening', { rawScore: null });
    att.saveScore(P.lrTeacher, a.id, 'listening', { rawScore: 2 });
    abs.huyDiemKn(P.lrTeacher, a.id, 'reading', true, 'Nhập nhầm'); xoaNho();
    abs.huyDiemKn(P.lrTeacher, a.id, 'reading', false); xoaNho();
    const la = doi(truoc);
    assert(!/case|sos|signal|notif|task|viec|duyet|tin_/i.test(la), `bảng đổi: ${la}`);
    assert(diem(a.id).find((s) => s.skill === 'listening').raw_score === 2 && diem(a.id).find((s) => s.skill === 'reading').band != null, JSON.stringify(diem(a.id)));
  }));
  check('N363 · gõ "-" rồi gỡ "-" ở MT của lộ trình cũ: GV, GVCN lớp đó được phép; không việc, không chuông, không Case; lộ trình đang học không đổi', thu(() => {
    const a = lichSu();
    /* Lộ trình đang học có một MT riêng — thiếu nó thì phép so "không đổi" bên dưới rỗng. */
    const hoc = one("SELECT id FROM learning_cycles WHERE student_id = ? AND status = 'active'", a.student_id).id;
    const chep = (b: string, w: string, id: number, doiCot: Record<string, unknown>) => {
      const { id: _bo, ...r } = { ...one(`SELECT * FROM ${b} WHERE ${w} = ? LIMIT 1`, id), ...doiCot } as Record<string, unknown>;
      return Number(conn.prepare(`INSERT INTO ${b} (${Object.keys(r).join(',')}) VALUES (${Object.keys(r).map(() => '?').join(',')})`).run(...Object.values(r)).lastInsertRowid);
    };
    const mt = chep('assessment_attempts', 'id', a.id, { cycle_id: hoc, status: 'scheduled' });
    chep('attempt_skills', 'attempt_id', a.id, { attempt_id: mt, sit_status: 'scheduled' });
    const dangHoc = () => JSON.stringify([one('SELECT * FROM learning_cycles WHERE id = ?', hoc), all('SELECT * FROM assessment_attempts WHERE cycle_id = ? ORDER BY id', hoc),
      all('SELECT k.* FROM attempt_skills k JOIN assessment_attempts x ON x.id = k.attempt_id WHERE x.cycle_id = ? ORDER BY k.id', hoc)]);
    const dau = () => one("SELECT no_show_period_id n FROM assessment_scores WHERE attempt_id = ? AND skill = 'listening'", a.id)?.n ?? null;
    xoaNho();
    const truoc = demBang(), h0 = dangHoc();
    for (const [ten, p] of [['GV L/R', P.lrTeacher], ['GVCN', P.coreTeacher]] as const) {
      const go = ma(() => att.saveScore(p, a.id, 'listening', { noShow: true })); assert(go === 'ok' && dau() != null, `${ten} gõ "-": ${go}`);
      const bo = ma(() => att.saveScore(p, a.id, 'listening', { noShow: false })); assert(bo === 'ok' && dau() == null, `${ten} gỡ "-": ${bo}`);
    }
    const la = doi(truoc);
    assert(!/case|sos|signal|notif|task|viec|duyet|tin_/i.test(la), `bảng đổi: ${la}`);
    assert(dangHoc() === h0, 'lộ trình đang học đổi');
    assert(ma(() => att.saveScore(gvKhac(), a.id, 'listening', { noShow: true })) === 403, 'GV lớp khác');
  }));
  /* MT trượt Listening (có Case thật), lộ trình đóng khi Speaking còn chờ điểm; `nhapDau` = ngày ô Listening có điểm lần đầu. */
  const choDiem = (nhapDau: string) => {
    const a = lichSu();
    conn.prepare('DELETE FROM learning_cycles WHERE student_id = ? AND seq > 50').run(a.student_id);
    conn.prepare("UPDATE learning_cycles SET status = 'active', ended_at = NULL WHERE id = ?").run(a.cycle_id); xoaNho();
    const s = one("SELECT c1, c2, c3, c4 FROM assessment_scores WHERE attempt_id = ? AND skill = 'speaking'", a.id);
    att.saveScore(P.lrTeacher, a.id, 'listening', { rawScore: 3 }); xoaNho();
    const c = one("SELECT id FROM sos_cases WHERE attempt_id = ? AND topic = 'listening' AND status != 'done'", a.id)?.id as number;
    assert(c, 'dựng: MT trượt không có Case Listening');
    conn.prepare("DELETE FROM assessment_scores WHERE attempt_id = ? AND skill = 'speaking'").run(a.id);
    conn.prepare("UPDATE attempt_skills SET sit_status = 'scheduled' WHERE attempt_id = ? AND skill = 'speaking'").run(a.id);
    conn.prepare("UPDATE assessment_scores SET nhap_dau_ngay = ? WHERE attempt_id = ? AND skill = 'listening'").run(nhapDau, a.id);
    conn.prepare("UPDATE assessment_attempts SET status = 'planned', o_cho_tu = ? WHERE id = ?").run(addDays(TODAY, -3), a.id);
    conn.prepare("UPDATE learning_cycles SET status = 'completed', ended_at = ? WHERE id = ?").run(addDays(TODAY, -1), a.cycle_id); xoaNho();
    const lt = one(`SELECT cy.route, cy.status cycle_status, cy.ended_at cycle_ended_at, a.status, a.o_cho_tu FROM assessment_attempts a JOIN learning_cycles cy ON cy.id = a.cycle_id WHERE a.id = ?`, a.id);
    assert(ltd.choDiemLtDong(lt), `dựng: lượt phải còn chờ điểm ${JSON.stringify(lt)}`);
    return { ...a, s, ca: () => { xoaNho(); return JSON.stringify(one('SELECT status, closed_at FROM sos_cases WHERE id = ?', c)); } };
  };
  check('N363 · MT lộ trình cũ còn thiếu Speaking: sửa / xoá / huỷ ô Listening có điểm từ trước không đóng Case, kể cả khi Speaking nhập lần đầu sau đó', thu(() => {
    const m = choDiem(addDays(TODAY, -5)), c0 = m.ca();
    const buoc = (ten: string, fn: () => unknown) => { xoaNho(); fn();  assert(m.ca() === c0, `${ten}: Case đổi ${c0} → ${m.ca()}`); };
    buoc('sửa lên đạt', () => att.saveScore(P.lrTeacher, m.id, 'listening', { rawScore: 36 }));
    buoc('xoá', () => att.saveScore(P.lrTeacher, m.id, 'listening', { rawScore: null }));
    buoc('gõ lại', () => att.saveScore(P.lrTeacher, m.id, 'listening', { rawScore: 36 }));
    buoc('huỷ điểm', () => abs.huyDiemKn(P.lrTeacher, m.id, 'listening', true, 'Nhầm'));
    buoc('khôi phục', () => abs.huyDiemKn(P.lrTeacher, m.id, 'listening', false));
    buoc('Speaking nhập lần đầu', () => att.saveScore(P.mbManager, m.id, 'speaking', { criteria: [6, 6, 6, 6], gvCham: { performerName: 'Cô Thử' } }));
    assert(diem(m.id).find((x) => x.skill === 'speaking')?.band != null, 'Speaking chưa có điểm (ca rỗng)');
  }));
  check('N199 giữ nguyên · ô nhập lần đầu SAU khi lộ trình kết thúc: sửa lên đạt khi MT còn chờ điểm thì Case vẫn đóng theo', thu(() => {
    const m = choDiem(TODAY), c0 = m.ca();
    att.saveScore(P.lrTeacher, m.id, 'listening', { rawScore: 36 });
    assert(m.ca() !== c0, 'Case không đóng theo luật N199');
  }));
  check('N363 · cùng điểm trượt đó ở lộ trình ĐANG học vẫn sinh Case / tín hiệu như cũ (phép kiểm trên không rỗng)', thu(() => {
    const a = lichSu();
    conn.prepare('DELETE FROM learning_cycles WHERE student_id = ? AND seq > 50').run(a.student_id);
    conn.prepare("UPDATE learning_cycles SET status = 'active', ended_at = NULL WHERE id = ?").run(a.cycle_id); xoaNho();
    const truoc = demBang();
    att.saveScore(P.lrTeacher, a.id, 'listening', { rawScore: 3 });
    assert(/case|signal|notif/i.test(doi(truoc)), `không sinh gì: ${doi(truoc)}`);
  }));
  check('N363 · lưới Kế hoạch Test của lớp đang học không có MT của lộ trình cũ', thu(() => {
    const coTrong = (id: number) => { xoaNho(); return new RegExp(`"(id|attemptId|luotId)":${id}\\b`).test(JSON.stringify(kh.luoiFT(P.mbManager, L))); };
    const b = one("SELECT id FROM assessment_attempts WHERE class_id = ? AND kind = 'mock' AND status != 'cancelled' AND lich_su = 0 AND student_id IN (SELECT student_id FROM enrollments WHERE class_id = ? AND status = 'active') ORDER BY id LIMIT 1", L, L);
    assert(coTrong(b.id), 'lưới không thấy MT đang học (phép kiểm rỗng)');
    assert(!coTrong(lichSu().id), 'MT cũ hiện ở lưới');
  }));

  check('N363 · thi thật của lộ trình cũ: GV, GVCN lớp đó, TVV, Head, QT nhập được; GV lớp khác 403; lộ trình đang học thì GV bộ môn vẫn 403', thu(() => {
    const a = lichSu(), nhap = (p: any, c: number) => ma(() => tt.datKetQuaThiThat(p, c, { ngayThi: addDays(TODAY, -1), l: 6, r: 6, w: 6, s: 6 }));
    for (const [ten, p] of [['GV bộ môn', P.subjectTeacher], ['GVCN', P.coreTeacher], ['Head', P.mbManager], ['QT', P.admin]] as const) assert(nhap(p, a.cycle_id) === 'ok', `${ten}: ${nhap(p, a.cycle_id)}`);
    /* PTA 23/12: chỉ mở thêm cho GV, không bớt ai — TVV của chi nhánh vẫn sửa được như trước. */
    const tvv = all(`SELECT DISTINCT r.user_id u FROM user_roles r JOIN users u ON u.id = r.user_id AND u.status = 'active' ORDER BY 1`).map((r) => loadPrincipal(r.u))
      .find((p) => p.grants.length && p.grants.every((g: any) => g.roleKey === 'consultant') && nhap(p, a.cycle_id) === 'ok');
    assert(tvv, 'TVV chi nhánh không sửa được thi thật của lộ trình cũ');
    assert(nhap(gvKhac(), a.cycle_id) === 403, 'GV lớp khác');
    conn.prepare("UPDATE learning_cycles SET status = 'active', ended_at = NULL WHERE id = ?").run(a.cycle_id);
    assert(nhap(P.subjectTeacher, a.cycle_id) === 403, 'lộ trình đang học: GV bộ môn');
  }));
  check('N363 · Case, bài trên lớp của lộ trình cũ: GV đúng môn, Head, QT sửa được; GV lớp khác 403', thu(() => {
    const a = lichSu();
    const c = Number(conn.prepare("INSERT INTO sos_cases (attempt_id, student_id, cycle_id, topic, status, origin_kind, title, created_at) VALUES (?, ?, ?, 'listening', 'in_progress', 'teacher_report', 'D13', ?)").run(a.id, a.student_id, a.cycle_id, TODAY).lastInsertRowid);
    for (const [p, dung] of [[P.lrTeacher, 'ok'], [P.mbManager, 'ok'], [P.admin, 'ok'], [gvKhac(), 403]] as const) {
      const r = ma(() => cases.suaCase(p, c, { title: `D13 ${p.userId}` })); assert(r === dung, `Case · vai ${p.userId}: ${r}`);
      const b = ma(() => bai.themBaiTrenLop(p, a.student_id, { classId: L, skill: 'listening', tuan: one('SELECT week_start w FROM report_periods WHERE week_start <= ? ORDER BY week_start DESC LIMIT 1', TODAY).w, nhanXet: 'Bài D13 của HV' }));
      assert(b === dung, `bài trên lớp · vai ${p.userId}: ${b}`);
    }
  }));

  // ------------------------------------------------------------------ Việc 1 · vi phạm
  let seq = 0;
  const emMoi = () => {
    const ten = `D13 ${++seq} ${Math.random().toString(36).slice(2, 6)}`;
    intake.commitIntake(P.admin, { classId: L, rows: [{ fullName: ten, target: 7, email: emailThu(), dob: '2010-01-01' }], idempotencyKey: `d13-${ten}` });
    const sid = one('SELECT id FROM students WHERE full_name = ?', ten).id as number;
    const cu = one("SELECT id FROM learning_cycles WHERE student_id = ? AND status = 'active'", sid).id as number;
    boLichTuTao(conn, cu); xoaNho();
    return { sid, cu };
  };
  const ghi = (p: any, sid: number, o: any = {}) => { const id = viol.recordViolation(p, { studentId: sid, category: 'homework', ten: 'Không làm bài D13', occurredOn: TODAY, ...o }).violation.id as number; xoaNho(); return id; };
  /** HV ở lộ trình mới, có đủ vi phạm để việc, mức, hạn khác rỗng; lộ trình cũ có một vi phạm do GV bộ môn ghi. */
  const emLtCu = () => {
    const e = emMoi(), vpCu = ghi(P.subjectTeacher, e.sid, { ten: 'Cũ D13' });
    cyc.createCycle(P.mbManager, { studentId: e.sid, route: 'RF', targetScore: 7, startedAt: TODAY }); xoaNho();
    for (let i = 0; i < 2; i++) ghi(P.subjectTeacher, e.sid, { ten: `Đang học ${i} D13` });
    return { ...e, vpCu };
  };
  const nay = (sid: number) => {
    xoaNho(); const y = xu.yThucHocVien(P.coreTeacher, sid, {}); xoaNho();
    return JSON.stringify({ bac: y.bac, nhom: y.nhom, han: y.han, soMoi: y.soMoi, soBatBuoc: y.soBatBuoc, han2: all('SELECT id, han_xu_ly, phan_hoi_ngay FROM violations WHERE student_id = ? AND cycle_id = (SELECT id FROM learning_cycles WHERE student_id = ? ORDER BY seq DESC LIMIT 1) ORDER BY id', sid, sid),
      viec: all('SELECT id, trang_thai, han FROM viec_bao_ph WHERE student_id = ?', sid), xl: all('SELECT * FROM viec_xu_ly WHERE id = ?', sid) });
  };
  check('N363 · thêm vi phạm / nhắc nhở vào lộ trình cũ: GVCN, Head, QT được; GV bộ môn 403; lộ trình của HV khác 400', thu(() => {
    const e = emLtCu(), khac = emMoi();
    for (const p of [P.coreTeacher, P.mbManager, P.admin]) for (const chiNhac of [false, true]) {
      const id = ghi(p, e.sid, { cycleId: e.cu, chiNhac }), v = one('SELECT cycle_id, class_id FROM violations WHERE id = ?', id);
      assert(v.cycle_id === e.cu && v.class_id === L, `ghi sai lộ trình / lớp: ${JSON.stringify(v)}`);
    }
    assert(ma(() => ghi(P.subjectTeacher, e.sid, { cycleId: e.cu })) === 403, 'GV bộ môn ghi được');
    assert(ma(() => ghi(P.coreTeacher, e.sid, { cycleId: khac.cu })) === 400 && ma(() => ghi(P.admin, e.sid, { cycleId: 99999999 })) === 400, 'lộ trình lạ');
    const nayId = one('SELECT id FROM learning_cycles WHERE student_id = ? ORDER BY seq DESC LIMIT 1', e.sid).id;
    assert(one('SELECT cycle_id c FROM violations WHERE id = ?', ghi(P.subjectTeacher, e.sid, { cycleId: nayId })).c === nayId, 'lộ trình đang học phải ghi như thường');
    const nhieu = (p: any, ids: number[]) => viol.recordViolations(p, { studentIds: ids, lines: [{ category: 'homework', ten: 'Nhiều D13', occurredOn: TODAY }], idempotencyKey: `d13-nhieu-${p.userId}-${ids}`, cycleId: e.cu });
    assert(one('SELECT cycle_id c FROM violations WHERE id = ?', nhieu(P.coreTeacher, [e.sid]).ok[0].ids[0]).c === e.cu, 'đường ghi nhiều');
    assert(ma(() => nhieu(P.subjectTeacher, [e.sid])) === 403 && ma(() => nhieu(P.coreTeacher, [e.sid, khac.sid])) === 400, 'đường ghi nhiều: quyền');
  }));
  check('N363 · sửa / xoá vi phạm lộ trình cũ: GVCN, Head, QT được; GV bộ môn và người ghi 403; vi phạm lộ trình đang học người ghi vẫn sửa được', thu(() => {
    const e = emLtCu(), sua = (p: any, id: number) => ma(() => viol.editViolation(p, id, { ten: `Sửa ${Math.random()} D13` }));
    assert(sua(P.subjectTeacher, e.vpCu) === 403 && ma(() => viol.deleteViolation(P.subjectTeacher, e.vpCu)) === 403, 'người ghi còn sửa / xoá được');
    assert(viol.violationDetail(P.subjectTeacher, e.vpCu).canEdit === false && viol.violationDetail(P.coreTeacher, e.vpCu).canEdit === true, 'cờ canEdit');
    for (const p of [P.coreTeacher, P.mbManager, P.admin]) assert(sua(p, e.vpCu) === 'ok', `vai ${p.userId}: ${sua(p, e.vpCu)}`);
    assert(sua(P.subjectTeacher, ghi(P.subjectTeacher, e.sid)) === 'ok', 'lộ trình đang học: người ghi phải sửa được');
    assert(ma(() => viol.deleteViolation(P.coreTeacher, e.vpCu)) === 'ok', 'GVCN xoá');
  }));
  check('N363 · thêm / sửa / xoá / Hoàn tác xoá vi phạm lộ trình cũ: việc, chuông, mức, hạn của lộ trình đang học không đổi; mỗi lần đúng một dòng nhật ký', thu(() => {
    const e = emLtCu(), n0 = nay(e.sid);
    const buoc = (ten: string, fn: () => any) => {
      const truoc = demBang(), kq = fn(); xoaNho();
      const la = doi(truoc);
      assert(!/notif|task|viec|duyet|case|measure/i.test(la), `${ten}: bảng đổi ${la}`);
      assert(/(^| )audit_logs: 1( |$)/.test(la), `${ten}: nhật ký ${la}`);
      assert(nay(e.sid) === n0, `${ten}: lộ trình đang học đổi\n${n0}\n${nay(e.sid)}`);
      return kq;
    };
    const id = buoc('thêm', () => ghi(P.coreTeacher, e.sid, { cycleId: e.cu }));
    buoc('thêm nhắc nhở', () => ghi(P.mbManager, e.sid, { cycleId: e.cu, chiNhac: true }));
    buoc('sửa', () => viol.editViolation(P.coreTeacher, id, { ten: 'Sửa D13' }));
    const x = buoc('xoá', () => viol.deleteViolation(P.coreTeacher, id));
    const t1 = demBang(); rac.khoiPhucRac(P.coreTeacher, x.thungRacId); xoaNho();
    assert(!/notif|task|viec|duyet|case/i.test(doi(t1)) && nay(e.sid) === n0 && one('SELECT cycle_id c FROM violations WHERE id = ?', id)?.c === e.cu, `Hoàn tác xoá: ${doi(t1)}`);
  }));
  check('N363 · màn Ý thức mở ở lộ trình cũ: cờ thêm / sửa vi phạm chỉ cho GVCN, Head, QT; mọi cờ xử lý vẫn tắt', thu(() => {
    const e = emLtCu(), xem = (p: any) => { xoaNho(); return xu.yThucHocVien(p, e.sid, { phamVi: 'tat-ca', loTrinh: e.cu }); };
    for (const p of [P.coreTeacher, P.mbManager, P.admin]) { const y = xem(p); assert(y.suaViPhamCu === true && y.chiXem === true && !y.canManage && !y.canRecord, `vai ${p.userId}`); }
    assert(xem(P.subjectTeacher).suaViPhamCu === false, 'GV bộ môn');
  }));
  check('N363 ⓑ · HV đã sang lớp khác: GVCN lớp cũ thêm / sửa / xoá / khôi phục được vi phạm lộ trình cũ, KHÔNG sửa được của lộ trình đang học; GV bộ môn lớp cũ, GVCN lớp khác 403; hết hạn xem hồ sơ thì thôi', thu(() => {
    const e = emLtCu();
    const moi = one(`SELECT c.id, ta.user_id gv FROM classes c JOIN teacher_assignments ta ON ta.class_id = c.id AND ta.is_core = 1 AND ta.status = 'active' JOIN users u ON u.id = ta.user_id AND u.status = 'active'
      WHERE c.id != ? AND c.status = 'active' AND c.branch_id = (SELECT branch_id FROM classes WHERE id = ?) AND ta.user_id != ? ORDER BY c.id LIMIT 1`, L, L, P.coreTeacher.userId);
    const la = one(`SELECT ta.user_id gv FROM teacher_assignments ta JOIN users u ON u.id = ta.user_id AND u.status = 'active' WHERE ta.is_core = 1 AND ta.status = 'active' AND ta.class_id NOT IN (?, ?)
      AND ta.user_id NOT IN (SELECT user_id FROM teacher_assignments WHERE class_id IN (?, ?)) ORDER BY 1 LIMIT 1`, L, moi.id, L, moi.id);
    assert(moi && la, 'seed thiếu lớp khác có GVCN');
    conn.prepare("UPDATE enrollments SET status = 'transferred', ended_at = ? WHERE student_id = ? AND class_id = ?").run(TODAY, e.sid, L);
    conn.prepare("INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?, ?, 'active', ?, ?)").run(e.sid, moi.id, TODAY, TODAY); xoaNho();
    const cu = P.coreTeacher, gvMoi = loadPrincipal(moi.gv), gvLa = loadPrincipal(la.gv);
    const sua = (p: any, id: number) => ma(() => viol.editViolation(p, id, { ten: `Sửa ${Math.random()} D13` }));
    const co = (p: any) => { xoaNho(); return xu.yThucHocVien(p, e.sid, { phamVi: 'tat-ca', loTrinh: e.cu }).suaViPhamCu; };
    const n0 = JSON.stringify(all('SELECT id, trang_thai FROM viec_bao_ph WHERE student_id = ?', e.sid));
    for (const [ten, p] of [['GVCN lớp cũ', cu], ['GVCN lớp đang học', gvMoi], ['Head', P.mbManager], ['QT', P.admin]] as const) {
      assert(co(p) === true && sua(p, e.vpCu) === 'ok', `${ten}: ${co(p)} · ${sua(p, e.vpCu)}`);
      assert(one('SELECT class_id c FROM violations WHERE id = ?', ghi(p, e.sid, { cycleId: e.cu })).c === L, `${ten}: ghi sai lớp`);
    }
    const nayId = one('SELECT v.id FROM violations v WHERE v.student_id = ? AND v.cycle_id != ? ORDER BY v.id LIMIT 1', e.sid, e.cu).id;
    assert(sua(cu, nayId) === 403 && ma(() => viol.deleteViolation(cu, nayId)) === 403, 'GVCN lớp cũ sửa được lộ trình đang học');
    assert(ma(() => ghi(cu, e.sid)) === 403, 'GVCN lớp cũ ghi được vào lộ trình đang học');
    for (const [ten, p] of [['GV bộ môn lớp cũ', P.subjectTeacher], ['GVCN lớp khác', gvLa]] as const) assert(sua(p, e.vpCu) === 403 && ma(() => ghi(p, e.sid, { cycleId: e.cu })) === 403, ten);
    assert(co(P.subjectTeacher) === false, 'cờ GV bộ môn lớp cũ');
    const x = viol.deleteViolation(cu, e.vpCu); xoaNho();
    assert(ma(() => rac.khoiPhucRac(cu, x.thungRacId)) === 'ok', 'khôi phục');
    assert(JSON.stringify(all('SELECT id, trang_thai FROM viec_bao_ph WHERE student_id = ?', e.sid)) === n0, 'sinh việc');
    conn.prepare("UPDATE enrollments SET ended_at = ? WHERE student_id = ? AND class_id = ?").run(addDays(TODAY, -60), e.sid, L); xoaNho();
    assert(sua(cu, e.vpCu) === 403, 'không còn xem được hồ sơ thì không sửa');
  }));
  /** HV có Case ở lộ trình đã kết thúc (lớp L), nay học lớp khác từ 5 ngày trước. */
  const caseLtCu = () => {
    const a = lichSu(), gv = (dk: string, ...x: unknown[]) => one(`SELECT ta.user_id u, ta.class_id lop FROM teacher_assignments ta JOIN users us ON us.id = ta.user_id AND us.status = 'active' JOIN classes c ON c.id = ta.class_id AND c.status = 'active'
      WHERE ta.status = 'active' AND ta.is_core = 1 AND c.id != ? AND ta.user_id NOT IN (SELECT user_id FROM teacher_assignments WHERE class_id = ?) ${dk} ORDER BY c.id LIMIT 1`, L, L, ...x);
    const moi = gv('AND c.branch_id = (SELECT branch_id FROM classes WHERE id = ?)', L), la = gv('AND c.id != ? AND ta.user_id NOT IN (SELECT user_id FROM teacher_assignments WHERE class_id = ?)', moi.lop, moi.lop);
    const nay = one("SELECT id FROM learning_cycles WHERE student_id = ? AND status = 'active'", a.student_id).id as number, roi = addDays(TODAY, -5);
    conn.prepare("UPDATE enrollments SET status = 'transferred', ended_at = ? WHERE student_id = ? AND class_id = ?").run(roi, a.student_id, L);
    conn.prepare("INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?, ?, 'active', ?, ?)").run(a.student_id, moi.lop, roi, roi);
    const mo = (topic: string, cycle = a.cycle_id) => { const id = Number(conn.prepare("INSERT INTO sos_cases (attempt_id, student_id, cycle_id, topic, category, status, origin_kind, title, detected_at, created_at, updated_at) VALUES (?, ?, ?, ?, ?, 'in_progress', 'teacher_report', ?, ?, ?, ?)")
      .run(cycle === a.cycle_id ? a.id : null, a.student_id, cycle, topic, topic === 'tong_hop' ? null : topic, `D13 ${topic} ${cycle}`, roi, roi, roi).lastInsertRowid); xoaNho(); return id; };
    return { ...a, nay, mo, gvMoi: loadPrincipal(moi.u), gvLa: loadPrincipal(la.u) };
  };
  const suaTen = (p: any, id: number) => ma(() => cases.suaCase(p, id, { title: `D13 ${Math.random()}` }));
  const coCase = (p: any, id: number) => { xoaNho(); const v = cases.caseDetail(p, id).viewer; xoaNho(); return v; };
  check('N363 ⓒ · Case lộ trình cũ, HV đã sang lớp khác: GV đúng môn lớp cũ sửa Mô tả, nhóm nguyên nhân, PA; GVCN lớp cũ sửa Case môn mình dạy và Case Tổng hợp; cờ và đường ghi khớp nhau', thu(() => {
    const e = caseLtCu(), nghe = e.mo('listening'), th = e.mo('tong_hop'), gv = P.lrTeacher, cn = P.coreTeacher;
    const nhom = [dm.issuesForTopic('listening').find((i: any) => !dm.laKhac(i.code)).code];
    const n0 = one('SELECT COUNT(*) n FROM notifications').n;
    assert(ma(() => cases.suaCase(gv, nghe, { observation: 'Chưa bắt được số và tên riêng', nhom })) === 'ok', 'Mô tả + nhóm nguyên nhân');
    assert(one("SELECT COUNT(*) n FROM case_issues WHERE case_id = ? AND role = 'primary'", nghe).n === 1, 'nhóm chưa lưu');
    const t0 = one('SELECT owner_user_id o, status s, cycle_id c FROM sos_cases WHERE id = ?', nghe);
    assert(ma(() => cases.recordIntervention(gv, nghe, { kind: 'self_study', description: 'Nghe chép 15 phút mỗi ngày', performerSelf: true, status: 'started' })) === 'ok', 'thêm PA');
    const pa = one('SELECT id FROM case_interventions WHERE case_id = ? ORDER BY id DESC LIMIT 1', nghe).id;
    assert(ma(() => cases.suaPa(gv, pa, { description: 'Nghe chép 20 phút mỗi ngày' })) === 'ok', 'sửa PA');
    assert(JSON.stringify(one('SELECT owner_user_id o, status s, cycle_id c FROM sos_cases WHERE id = ?', nghe)) === JSON.stringify(t0), 'đổi người phụ trách / trạng thái');
    assert(one('SELECT COUNT(*) n FROM notifications').n === n0, 'sinh chuông');
    assert(suaTen(cn, th) === 'ok' && coCase(cn, th).canEdit === true, 'GVCN · Case Tổng hợp');
    const mon = (all('SELECT skill FROM teacher_assignments WHERE class_id = ? AND user_id = ? AND skill IS NOT NULL AND status = ?', L, cn.userId, 'active') as { skill: string }[]).map((r) => r.skill);
    const dc = (k: string) => mon.includes(k), ks = ['listening', 'reading', 'writing1', 'speaking'];
    assert(ks.some(dc) && ks.some((k) => !dc(k)), `seed: GVCN dạy ${mon}`);
    for (const k of ks) { const id = k === 'listening' ? nghe : e.mo(k), r = suaTen(cn, id); assert(r === (dc(k) ? 'ok' : 403) && coCase(cn, id).canEdit === dc(k), `GVCN · ${k}: ${r}`); }
    const v = coCase(gv, nghe);
    assert(v.canEdit === true && v.canClose === false && !v.xoa, `chỉ mở sửa: ${JSON.stringify([v.canEdit, v.canClose, v.xoa])}`);
    assert(ma(() => cases.xoaCase(gv, nghe)) === 403, 'xoá Case');
    /* Case cũ ĐÃ XONG: sửa chữ được; thêm PA phải mở lại Case (không phải quyền của GV lớp cũ) → nút tắt có lý do, máy chủ 403 ngay, không hỏi "Mở lại và lưu". */
    conn.prepare("UPDATE sos_cases SET status = 'done', outcome_at = ? WHERE id = ?").run(addDays(TODAY, -5), nghe); xoaNho();
    const xong = cases.caseDetail(gv, nghe); xoaNho();
    assert(xong.viewer.canEdit === true && xong.viewer.coTheMoLai === false && xong.themPaChan === 'Case đã chốt — nhờ Head mở lại.', `Case xong: ${JSON.stringify([xong.viewer.canEdit, xong.viewer.coTheMoLai, xong.themPaChan])}`);
    assert(ma(() => cases.recordIntervention(gv, nghe, { kind: 'self_study', description: 'Nghe chép thêm 10 phút', performerSelf: true, status: 'started' })) === 403, 'thêm PA vào Case đã xong');
    assert(suaTen(gv, nghe) === 'ok' && one('SELECT status s FROM sos_cases WHERE id = ?', nghe).s === 'done', 'sửa Case đã xong, Case vẫn xong');
    xoaNho(); assert(cases.caseDetail(P.mbManager, nghe).themPaChan === null, 'Head vẫn thêm được'); xoaNho();
    xoaNho(); const bang = cases.skillSupportBoard(gv, e.student_id, e.cycle_id); xoaNho();
    const the = JSON.stringify(bang).match(new RegExp(`"id":${nghe},[^]*?"canEdit":(true|false)`));
    assert(the?.[1] === 'true', `cờ thẻ Case trên hồ sơ: ${the?.[1]}`);
  }));
  check('N363 ⓒ · Case lộ trình cũ: GV lớp cũ sai môn, GV đã thôi dạy, GVCN lớp khác, GV lớp cũ hết hạn xem 403; Case lộ trình đang học và Case đang giữ ở người khác vẫn 403', thu(() => {
    const e = caseLtCu(), nghe = e.mo('listening'), nayId = e.mo('listening', e.nay), gv = P.lrTeacher;
    const saiMon = [P.subjectTeacher, P.coreTeacher].find((p: any) => !p.assignments.some((x: any) => x.classId === L && x.skill === 'listening'));
    assert(saiMon && suaTen(saiMon, nghe) === 403 && coCase(saiMon, nghe).canEdit === false, 'GV lớp cũ sai môn');
    assert(suaTen(e.gvLa, nghe) === 403, 'GVCN lớp khác');
    assert(suaTen(gv, nayId) === 403 && ma(() => cases.recordIntervention(gv, nayId, { kind: 'self_study', description: 'x', performerSelf: true, status: 'started' })) === 403, 'lộ trình đang học');
    assert(suaTen(gv, nghe) === 'ok', 'mốc: GV đúng môn');
    conn.prepare('UPDATE sos_cases SET owner_user_id = ? WHERE id = ?').run(P.subjectTeacher.userId, nghe);   // giữ = người giữ là chủ Case
    const giu = Number(conn.prepare("INSERT INTO viec_han_lan (loai, viec_id, han_cu, han_moi, nguoi_cu, luc) VALUES ('cho_chuyen', ?, ?, ?, ?, ?)").run(nghe, TODAY, addDays(TODAY, 3), P.subjectTeacher.userId, TODAY).lastInsertRowid);
    assert(suaTen(gv, nghe) === 403, `Case đang giữ ở người khác: ${suaTen(gv, nghe)}`);
    conn.prepare('DELETE FROM viec_han_lan WHERE id = ?').run(giu); xoaNho();
    conn.prepare("UPDATE teacher_assignments SET status = 'ended', effective_to = ? WHERE class_id = ? AND user_id = ?").run(addDays(TODAY, -1), L, gv.userId); xoaNho();
    const thoi = loadPrincipal(gv.userId);
    assert(suaTen(thoi, nghe) === 403, 'GV đã thôi dạy lớp cũ');
    conn.prepare("UPDATE teacher_assignments SET status = 'active', effective_to = NULL WHERE class_id = ? AND user_id = ?").run(L, gv.userId);
    conn.prepare("UPDATE enrollments SET ended_at = ? WHERE student_id = ? AND class_id = ?").run(addDays(TODAY, -60), e.student_id, L); xoaNho();
    assert(suaTen(loadPrincipal(gv.userId), nghe) === 403, 'hết hạn xem hồ sơ');
  }));
  // ------------------------------------------------------------------ Việc 2 · chưa có Mô tả thì chưa làm PA (N364)
  const sosAuto: any = await import('../cases/sosAuto.ts');
  const doiPaMod: any = await import('../cases/doiPa.ts');
  const CAU_MO_TA = 'Viết Mô tả Case trước rồi mới chọn PA.';
  /** Mã + câu lỗi. */
  const loiCau = (fn: () => unknown): string => { xoaNho(); try { fn(); return 'ok'; } catch (e: any) { return `${e.status ?? 'lỗi mã'} ${e.message}`; } finally { xoaNho(); } };
  const biChan = (ten: string, fn: () => unknown) => { const e = loiCau(fn); assert(e === `400 ${CAU_MO_TA}`, `${ten}: ${e}`); };
  const PA_MOI = { kind: 'self_study', description: 'Nghe chép 15 phút mỗi ngày', performerSelf: true, status: 'started' };
  const KQ = { outcome: 'partial', note: 'HV làm đủ bài tự học tuần này', observedOn: TODAY, decision: 'keep', soBuoi: 1 };
  /** PA quy chế đang chờ chọn của một Case MT; `moTa` = Case có / chưa có Mô tả. */
  const paCho = (moTa = false) => {
    const r = one(`SELECT iv.id, iv.kind, iv.case_id, sc.topic, sc.student_id sid, sc.attempt_id aid, sc.owner_user_id own FROM case_interventions iv JOIN sos_cases sc ON sc.id = iv.case_id
        JOIN assessment_attempts a ON a.id = sc.attempt_id AND a.kind = 'mock'
      WHERE iv.preset = 1 AND iv.kind != 'bo_tro' AND iv.confirmed_at IS NULL AND iv.status = 'planned' AND iv.superseded_by IS NULL AND sc.status != 'done' AND sc.tam = 0 AND sc.owner_user_id IS NOT NULL
        AND ${moTa ? '' : 'NOT '}EXISTS (SELECT 1 FROM case_issues ci WHERE ci.case_id = sc.id AND ci.role = 'primary') ORDER BY iv.id LIMIT 1`);
    assert(r, 'seed thiếu PA quy chế chờ chọn của Case MT');
    return { ...r, gv: loadPrincipal(r.own) } as { id: number; kind: string; case_id: number; topic: string; sid: number; aid: number; own: number; gv: any };
  };
  const nhomCua = (kn: string) => [dm.issuesForTopic(kn).find((i: any) => !dm.laKhac(i.code)).code];

  check('N364 · Case chưa có Mô tả: chọn, thêm, giữ, đề xuất PA đều bị chặn 400 đúng một câu, kể cả gọi thẳng; không ghi gì', thu(() => {
    const q = paCho(), truoc = demBang();
    biChan('Chọn PA', () => sosAuto.xacNhanPaQuyChe(q.gv, q.id, { description: 'Nghe chép 15 phút mỗi ngày' }));
    biChan('+ Thêm PA', () => cases.recordIntervention(q.gv, q.case_id, PA_MOI));
    biChan('+ Thêm PA (Head)', () => cases.recordIntervention(P.mbManager, q.case_id, PA_MOI));
    biChan('Giữ PA', () => sosAuto.giuPaGv(q.gv, q.id, {}));
    biChan('Đề xuất PA khác', () => doiPaMod.deXuatDoiPa(q.gv, q.id, { kind: 'teaching_adjust', lyDo: 'HV cần đổi cách học hẳn', description: 'Đổi cách chữa bài nghe' }));
    assert(doi(truoc) === '', `có ghi: ${doi(truoc)}`);
  }));
  check('N364 · viết Mô tả xong là làm được PA ngay; mô tả theo nhận xét MT cũng tính là có', thu(() => {
    const q = paCho();
    const d = cases.suaCase(q.gv, q.case_id, { observation: 'Chưa bắt được từ khoá khi nghe nhanh', nhom: nhomCua(q.topic) }); xoaNho();
    assert(d.sos.hasCause === true, 'lưu Mô tả trả về Case đã mở khối PA');
    assert(loiCau(() => cases.recordIntervention(q.gv, q.case_id, PA_MOI)) === 'ok', 'thêm PA');
  }));
  check('N364 · Case MT có mô tả từ nhận xét của bài (không ai viết ở Case): thêm PA được', thu(() => {
    const c = one(`SELECT sc.id, sc.owner_user_id own FROM sos_cases sc JOIN case_issues ci ON ci.case_id = sc.id AND ci.role = 'primary' AND ci.created_by IS NULL
      WHERE sc.mo_ta_attempt_id IS NOT NULL AND sc.status != 'done' AND sc.tam = 0 AND sc.owner_user_id IS NOT NULL ORDER BY sc.id LIMIT 1`);
    assert(c, 'seed thiếu Case có mô tả theo nhận xét MT');
    assert(!loiCau(() => cases.recordIntervention(loadPrincipal(c.own), c.id, PA_MOI)).includes(CAU_MO_TA), 'không được chặn vì mô tả');
  }));
  check('N364 · PA đã chọn trước ở Case không có Mô tả: ghi kết quả, sửa nội dung như nay; thêm PA nữa thì bị chặn', thu(() => {
    const q = paCho();
    conn.prepare("UPDATE case_interventions SET status = 'started', confirmed_at = ?, confirmed_by = ?, started_date = ?, cycle_started_on = ?, action_due = ? WHERE id = ?")
      .run(TODAY, q.own, addDays(TODAY, -7), addDays(TODAY, -7), TODAY, q.id);
    xoaNho();
    const iv = cases.caseDetail(q.gv, q.case_id).interventions.find((x: any) => x.id === q.id);
    assert(iv.ghiDuoc !== false, 'màn Case cho ghi');
    assert(loiCau(() => cases.updateResult(q.gv, q.id, KQ)) === 'ok', loiCau(() => cases.updateResult(q.gv, q.id, KQ)));
    biChan('+ Thêm PA', () => cases.recordIntervention(q.gv, q.case_id, PA_MOI));
  }));
  check('N364 · thẻ Giữ PA tự duyệt khi quá hạn (N334, vai hệ thống) không đòi Mô tả: Case không đứng im', thu(() => {
    const q = paCho();
    conn.prepare(`INSERT INTO case_interventions (case_id, kind, description, status, performer_user_id, started_date, action_due, created_at) VALUES (?, 'tutor', 'Tutor đang chạy', 'started', ?, ?, ?, ?)`)
      .run(q.case_id, q.own, addDays(TODAY, -7), addDays(TODAY, 7), TODAY);
    xoaNho();
    const kq = loiCau(() => sosAuto.apDungGiuPaGv(q.id, null, {}));
    assert(!kq.includes(CAU_MO_TA), kq);
  }));
  check('N364 · hai HV cùng nhóm, một HV thiếu Mô tả: HV kia lưu được; HV thiếu bị chặn, viết Mô tả xong thì chọn PA được', thu(() => {
    /* Hai HV cùng lớp, kỹ năng, MT, loại PA, người phụ trách; cả hai còn PA cũ đang chạy; một HV chưa có Mô tả. */
    const a = paCho(), em = one('SELECT * FROM assessment_attempts WHERE id = ?', a.aid);
    const chep = (bang: string, goc: any, doiCot: Record<string, unknown>) => {
      const { id: _bo, ...r } = { ...goc, ...doiCot }; const cot = Object.keys(r);
      return Number(conn.prepare(`INSERT INTO ${bang} (${cot.join(',')}) VALUES (${cot.map(() => '?').join(',')})`).run(...Object.values(r)).lastInsertRowid);
    };
    const em2 = one("SELECT id, (SELECT y.id FROM learning_cycles y WHERE y.student_id = s.id ORDER BY y.seq DESC LIMIT 1) cyc FROM students s WHERE s.status = 'active' AND s.archived_at IS NULL AND s.id != ? AND NOT EXISTS (SELECT 1 FROM assessment_attempts x WHERE x.student_id = s.id AND x.attempt_no = ?) ORDER BY id LIMIT 1", a.sid, em.attempt_no);
    const hv2 = em2?.id;
    assert(hv2 && em2.cyc, 'seed thiếu HV thứ hai');
    const aid2 = chep('assessment_attempts', em, { student_id: hv2, cycle_id: em2.cyc });
    const c2 = chep('sos_cases', one('SELECT * FROM sos_cases WHERE id = ?', a.case_id), { student_id: hv2, cycle_id: em2.cyc, attempt_id: aid2, dedup_key: `n364-${hv2}` });
    const q2 = chep('case_interventions', one('SELECT * FROM case_interventions WHERE id = ?', a.id), { case_id: c2, moc_tu_luot: null });
    for (const c of [a.case_id, c2]) conn.prepare(`INSERT INTO case_interventions (case_id, kind, description, status, performer_user_id, started_date, action_due, created_at) VALUES (?, 'tutor', 'Tutor đang chạy', 'started', ?, ?, ?, ?)`)
      .run(c, a.own, addDays(TODAY, -7), addDays(TODAY, 7), TODAY);
    conn.prepare("INSERT INTO case_issues (case_id, role, taxonomy_code, observation, created_by, created_at) VALUES (?, 'primary', ?, 'Chưa bắt được từ khoá', ?, ?)").run(a.case_id, nhomCua(a.topic)[0], a.own, TODAY);
    xoaNho();
    const chon = (id: number) => loiCau(() => sosAuto.xacNhanPaQuyChe(a.gv, id, { description: 'Nghe chép 15 phút mỗi ngày', chon: 'them' } as any));
    assert(chon(a.id) === 'ok', 'HV đủ Mô tả lưu được');
    biChan('HV thiếu Mô tả', () => sosAuto.xacNhanPaQuyChe(a.gv, q2, { description: 'Nghe chép 15 phút mỗi ngày', chon: 'them' } as any));
    cases.suaCase(a.gv, c2, { observation: 'Chưa nghe kịp số liệu', nhom: nhomCua(a.topic) }); xoaNho();
    const sau = chon(q2);
    assert(sau === 'ok', `viết xong thì chọn được: ${sau}`);
  }));
  check('N364 · Case do chuyển lên FT chưa có Mô tả: máy đã chạy bổ trợ (không chặn); người thêm PA thì phải có Mô tả', thu(() => {
    const c = Number(conn.prepare(`INSERT INTO sos_cases (student_id, category, topic, title, status, origin_kind, owner_user_id, detected_at, created_at, updated_at)
      SELECT student_id, category, topic, title, 'in_progress', 'chuyen_cap', owner_user_id, detected_at, created_at, updated_at FROM sos_cases WHERE id = ?`).run(paCho().case_id).lastInsertRowid);
    xoaNho();
    biChan('+ Thêm PA', () => cases.recordIntervention(P.mbManager, c, PA_MOI));
    const kn = one('SELECT topic FROM sos_cases WHERE id = ?', c).topic;
    cases.suaCase(P.mbManager, c, { nhom: nhomCua(kn), summary: 'Hổng phần nghe số và tên riêng' });
    assert(loiCau(() => cases.recordIntervention(P.mbManager, c, PA_MOI)) === 'ok', 'có mô tả thì thêm được');
  }));

  // ------------------------------------------------------------------ Việc 6 · các mục nhỏ (N362)
  const yc: any = await import('../duyet/yeuCau.ts');
  const dnbMod: any = await import('../yThuc/deNghiBo.ts');
  const gvMod: any = await import('../worklist/giaoViec.ts');
  const tcMod: any = await import('../worklist/tuyenChinh.ts');
  const lich: any = await import('../fasttrack/skillSchedule.ts');
  check('N362 mục 4 · thẻ Chờ duyệt còn hạn vào Sắp tới của Nhắc việc: từ mai tới ngày thứ 7, không kể hôm nay, quá hạn, không hạn, thẻ chỉ để biết', thu(() => {
    const the = (loai: string, han: string | null) => ({ loai, phanLoai: dm.LOAI_YC_META[loai].phanLoai, hanDuyet: han });
    const quyet = 'de_xuat_pa', biet = dm.LOAI_YEU_CAU.find((l: string) => dm.LOAI_YC_META[l].kieuNut === 'nhac');
    const r = dm.demHop([the(quyet, addDays(TODAY, -1)), the(quyet, TODAY), the(quyet, addDays(TODAY, 1)), the(quyet, addDays(TODAY, 6)), the(quyet, addDays(TODAY, 7)), the(quyet, null), the(biet, addDays(TODAY, 1))], TODAY);
    assert(r.toi === 2 && r.homNay === 1 && r.quaHan === 1, JSON.stringify(r));
    const q = paCho(true);
    conn.prepare("UPDATE case_interventions SET approval_state = 'pending' WHERE id = ?").run(q.id);   // thẻ sống
    conn.prepare(`INSERT INTO yeu_cau_duyet (loai, phan_loai, doi_tuong_loai, doi_tuong_id, hoc_vien_id, nguoi_xin, trang_thai, tao_luc, han_duyet) VALUES ('de_xuat_pa', 'hoc-thuat', 'intervention', ?, ?, ?, 'cho', ?, ?)`)
      .run(q.id, q.sid, q.own, `${TODAY}T03:00:00.000Z`, addDays(TODAY, 2));
    xoaNho(); const sau = yc.demYeuCau(P.admin).toi; conn.prepare('DELETE FROM yeu_cau_duyet WHERE doi_tuong_id = ? AND loai = ?').run(q.id, 'de_xuat_pa'); xoaNho();
    assert(sau === (yc.demYeuCau(P.admin).toi ?? -1) + 1, `số ở /yeu-cau/dem: ${sau}`);
  }));
  check('N362 mục 10 · GV gửi "Giữ PA khác quy chế": mỗi Head của HV đúng một chuông "Việc mới", người gửi không có; Rút thì chuông tự ẩn', thu(() => {
    const q = paCho(true);
    conn.prepare(`INSERT INTO case_interventions (case_id, kind, description, status, performer_user_id, started_date, action_due, created_at) VALUES (?, ?, 'PA của GV đang chạy', 'started', ?, ?, ?, ?)`)
      .run(q.case_id, q.kind === 'tutor' ? 'teaching_adjust' : 'tutor', q.own, addDays(TODAY, -7), addDays(TODAY, 7), TODAY);
    xoaNho(); sosAuto.giuPaGv(q.gv, q.id, {}); xoaNho();
    const the = one("SELECT id FROM yeu_cau_duyet WHERE loai = 'giu_pa_gv' AND doi_tuong_id = ? AND trang_thai = 'cho'", q.id);
    assert(the, 'phải có thẻ chờ Head');
    const tin = all("SELECT user_id u, title, kind FROM notifications WHERE entity_type = 'yeu_cau_duyet' AND entity_id = ?", the.id);
    const head = P.mbManager.userId;
    assert(tin.filter((x) => x.u === head).length === 1 && !tin.some((x) => x.u === q.own) && new Set(tin.map((x) => x.u)).size === tin.length, JSON.stringify(tin));
    assert(tin.every((x) => x.kind === 'giao_viec' && x.title.startsWith('Việc mới · Duyệt PA khác quy chế · ')), tin[0].title);
    assert(tin.length > 0 && one("SELECT dedup_key k FROM notifications WHERE entity_type = 'yeu_cau_duyet' AND entity_id = ? LIMIT 1", the.id).k === `duyet-yt:${the.id}`, 'khoá chung với các thẻ khác: thẻ hết chờ thì chuông chưa đọc tự ẩn (N279 ②)');
  }));
  check('N362 mục 9 · Head từ chối "Giữ PA khác quy chế": PA quy chế chạy và mang dấu Head từ chối tới khi nội dung được viết lại', thu(() => {
    const q = paCho(true);
    conn.prepare(`INSERT INTO case_interventions (case_id, kind, description, status, performer_user_id, started_date, action_due, created_at) VALUES (?, ?, 'PA của GV đang chạy', 'started', ?, ?, ?, ?)`)
      .run(q.case_id, q.kind === 'tutor' ? 'teaching_adjust' : 'tutor', q.own, addDays(TODAY, -7), addDays(TODAY, 7), TODAY);
    xoaNho(); sosAuto.giuPaGv(q.gv, q.id, {}); xoaNho();
    const the = one("SELECT id FROM yeu_cau_duyet WHERE loai = 'giu_pa_gv' AND doi_tuong_id = ? AND trang_thai = 'cho'", q.id).id;
    yc.tuChoiYeuCau(P.mbManager, the, 'HV cần đúng PA quy chế'); xoaNho();
    const pa = () => { xoaNho(); return cases.caseDetail(P.mbManager, q.case_id).interventions.find((x: any) => x.id === q.id); };
    const x = pa();
    assert(x.status === 'started' && x.doiPa?.trangThai === 'tu_choi' && x.doiPa.giuPaGv === true && x.doiPa.lyDoTuChoi === 'HV cần đúng PA quy chế', JSON.stringify([x.status, x.doiPa]));
    cases.suaPa(P.mbManager, q.id, { soBuoi: undefined, description: 'Nghe chép số và tên riêng 15 phút mỗi ngày' });
    assert(pa().doiPa === null, 'viết lại nội dung xong thì dấu phải hết');
  }));
  check('N362 mục 11 · Từ chối chung "Đề xuất PA": khác kỹ năng hoặc khác lớp thì máy chủ trả 400, không đụng thẻ nào; Writing 1 và 2 là một kỹ năng; Duyệt chung như cũ', thu(() => {
    const t0 = (kyNang: string | null, lopId: number | null) => ({ loai: 'de_xuat_pa', lopId, duLieu: { kyNang } });
    assert(dm.tuChoiChungDuoc([t0('writing1', 1), t0('writing2', 1), t0('writing', 1)]) && !dm.tuChoiChungDuoc([t0('reading', 1), t0('listening', 1)]) && !dm.tuChoiChungDuoc([t0('reading', 1), t0('reading', 2)]), 'luật dùng chung');
    assert(dm.tuChoiChungDuoc([{ loai: 'doi_han', lopId: 1 }, { loai: 'doi_han', lopId: 2 }]), 'loại khác không đổi');
    const ds = all(`SELECT iv.id, sc.category kn, sc.student_id sid, sc.owner_user_id own FROM case_interventions iv JOIN sos_cases sc ON sc.id = iv.case_id WHERE sc.status != 'done' AND iv.approval_state IS NULL ORDER BY iv.id`);
    const m = ds[0], cung = ds.find((x) => x.id !== m.id && x.kn === m.kn), khac = ds.find((x) => x.kn !== m.kn && !/^writing/.test(x.kn));
    assert(cung && khac, 'seed thiếu PA cùng / khác kỹ năng');
    const the = (x: any, lop: number) => Number(conn.prepare(`INSERT INTO yeu_cau_duyet (loai, phan_loai, doi_tuong_loai, doi_tuong_id, hoc_vien_id, lop_id, nguoi_xin, trang_thai, tao_luc) VALUES ('de_xuat_pa', 'hoc-thuat', 'intervention', ?, ?, ?, ?, 'cho', ?)`)
      .run(x.id, x.sid, lop, x.own, `${TODAY}T03:00:00.000Z`).lastInsertRowid);
    for (const x of [m, cung, khac]) conn.prepare("UPDATE case_interventions SET approval_state = 'pending', needs_approval = 1, status = 'planned' WHERE id = ?").run(x.id);
    const a = the(m, L), b = the(cung, L), c = the(khac, L);
    const tc = (ids: number[]) => ma(() => yc.tuChoiNhieu(P.admin, ids, 'Chưa đủ căn cứ duyệt'));
    assert(tc([a, c]) === 400, `khác kỹ năng: ${tc([a, c])}`);
    conn.prepare('UPDATE yeu_cau_duyet SET lop_id = ? WHERE id = ?').run(classId('MB FT 102'), b);
    assert(tc([a, b]) === 400, 'khác lớp');
    assert([a, b, c].every((i) => one('SELECT trang_thai t FROM yeu_cau_duyet WHERE id = ?', i).t === 'cho'), 'thẻ bị đụng');
    conn.prepare('UPDATE yeu_cau_duyet SET lop_id = ? WHERE id = ?').run(L, b);
    xoaNho(); const r = yc.tuChoiNhieu(P.admin, [a, b], 'Chưa đủ căn cứ duyệt');
    assert(r.ok.length === 2, JSON.stringify(r));
  }));
  check('N362 mục 7 · Đề nghị bỏ đang chờ: khối việc báo để ô Hạn ghi "chờ duyệt Đề nghị bỏ"; Rút thì hết', thu(() => {
    const x = all(`SELECT x.id, ta.user_id u FROM sos_coordination_actions x JOIN enrollments e ON e.student_id = x.student_id AND e.status = 'active'
      JOIN teacher_assignments ta ON ta.class_id = e.class_id AND ta.is_core = 1 AND ta.status = 'active' WHERE x.status = 'pending' AND x.preset = 1 ORDER BY x.id`)
      .find((r) => ma(() => dnbMod.deNghiBo(loadPrincipal(r.u), r.id, { reasonCode: Object.keys(dm.COORDINATION_REMOVE_REASON_LABEL)[0], reasonText: 'PH đã gặp Head rồi' })) === 'ok');
    assert(x, 'seed thiếu bước đề nghị bỏ được');
    const xem = () => { xoaNho(); return gvMod.xemGiaoViec(P.admin, 'phoi_hop', x!.id); };
    assert(xem().choBo === true && xem().hanChon, JSON.stringify([xem().choBo, xem().hanChon]));
    yc.rutYeuCau(loadPrincipal(x!.u), one("SELECT id FROM yeu_cau_duyet WHERE loai = 'bo_phoi_hop' AND doi_tuong_id = ? AND trang_thai = 'cho'", x!.id).id);
    assert(!xem().choBo, 'rút rồi vẫn báo chờ');
  }));
  check('N362 mục 15 · xoá hết điểm của kỹ năng thì về "chưa thi" (Writing: cả hai Task); người đã bấm xác nhận đã thi thì giữ; gõ lại thì đã thi', thu(() => {
    const a = lichSu();
    conn.prepare('DELETE FROM learning_cycles WHERE student_id = ? AND seq > 50').run(a.student_id);
    conn.prepare("UPDATE learning_cycles SET status = 'active', ended_at = NULL WHERE id = ?").run(a.cycle_id); xoaNho();
    const tt0 = (k: string) => one('SELECT sit_status s FROM attempt_skills WHERE attempt_id = ? AND skill = ?', a.id, k).s;
    const luu = (k: string, v: any) => { xoaNho(); att.saveScore(P.mbManager, a.id, k, v); xoaNho(); };
    const trong = { rawScore: null, criteria: [null, null, null, null] };
    assert(tt0('listening') === 'sat' && tt0('writing') === 'sat', 'seed phải đã thi');
    luu('listening', trong); assert(tt0('listening') === 'scheduled', `xoá điểm: ${tt0('listening')}`);
    luu('listening', { rawScore: 30 }); assert(tt0('listening') === 'sat', 'gõ lại');
    luu('writing1', trong); assert(tt0('writing') === 'sat', 'còn Task 2');
    luu('writing2', trong); assert(tt0('writing') === 'scheduled', 'xoá cả hai Task');
    luu('listening', trong);
    lich.setSitStatus(P.mbManager, a.id, 'listening', 'sat', null);
    luu('listening', { rawScore: 30 }); luu('listening', trong);
    assert(tt0('listening') === 'sat', 'người đã xác nhận đã thi');
  }));
  check('N362 · Đang theo dõi: việc chính của một HV trả tên HV và mã lớp riêng, việc nhiều HV thì không', thu(() => {
    const em = all("SELECT student_id id, s.full_name ten FROM enrollments e JOIN students s ON s.id = e.student_id WHERE e.class_id = ? AND e.status = 'active' ORDER BY 1 LIMIT 3", L);
    const cn = one('SELECT branch_id b, code FROM classes WHERE id = ?', L);
    const tao = (khoa: number, hv: any[]) => tcMod.taoViecChinh('lo_trinh_moi', [{ khoa, boi: P.admin.userId, tieuDe: `Lộ trình mới · ${hv.length === 1 ? hv[0].ten : `${cn.code} · ${hv.length} HV`}`, moTa: 'x', cn: cn.b, lop: L, hv: hv.map((h) => h.id), han: addDays(TODAY, 7) }]).get(khoa);
    const mot = tao(990001, [em[0]]), hai = tao(990002, [em[1], em[2]]);
    const dong = (p: any, id: number) => { xoaNho(); return gvMod.viecTheoDoi(p).nhom.flatMap((g: any) => g.mo).find((d: any) => d.loai === 'van_hanh' && d.refId === id); };
    const dung = (p: any, ai: string) => { const d = dong(p, mot); assert(d && d.studentName === em[0].ten && d.classCode === cn.code, `${ai}: ${d && [d.studentName === em[0].ten, d.classCode]}`); const h = dong(p, hai); assert(h && h.studentName === null, `${ai}: việc 2 HV`); };
    dung(P.mbManager, 'theo dõi mặc định');
    for (const i of [mot, hai]) conn.prepare("INSERT OR IGNORE INTO viec_theo_doi (loai, ref_id, user_id, nguon, them_boi, luc) VALUES ('van_hanh', ?, ?, 'tay', ?, ?)").run(i, P.mbManager.userId, P.admin.userId, TODAY);
    dung(P.mbManager, 'thêm tay');
  }));

  // ------------------------------------------------------------------ Nhóm 2 · hộp báo giao việc (N367)
  const llt: any = await import('../classes/luatLoTrinh.ts');
  const lenhMod: any = await import('../classes/lenhChuyen.ts');
  const bgMod: any = await import('../classes/banGiao.ts');
  const bph: any = await import('../yThuc/baoPhTvv.ts');
  const ten = (id: number | null) => (id == null ? null : one('SELECT full_name n FROM users WHERE id = ?', id).n as string);
  type V = { viec: string; nguoi: string; han: string };
  /** Việc chuyển lớp ĐANG MỞ của HV: khoá → tên, người giữ chính, hạn — đọc từ chính bảng việc, không qua hàm xem trước. */
  const viecThat = (sid: number, lop: number): Map<string, V> => {
    xoaNho();
    const cn = one('SELECT branch_id b FROM classes WHERE id = ?', lop).b as number;
    const ra = new Map<string, V>();
    /* Đợt 25b Q1 (N407): hạn của chính HV (quyết định của HV), không phải hạn sớm nhất của dòng việc cả lớp. */
    const hanBg = one("SELECT han_gvcn cn, han_gvbm mon FROM lenh_chuyen_lop WHERE student_id = ? AND trang_thai != 'huy' ORDER BY id DESC LIMIT 1", sid);
    for (const v of bgMod.viecBanGiao(null, cn, lop)) if (v.loai === 'gvcn' && v.emIds.includes(sid)) ra.set('bg', { viec: 'Bàn giao', nguoi: ten(v.userId)!, han: hanBg.cn });
      else if (v.loai === 'gvbm' && v.emIds.includes(sid)) ra.set(`bgm${v.userId}`, { viec: 'Bàn giao', nguoi: `GV ${ten(v.userId)}`, han: hanBg.mon });
    for (const v of all("SELECT * FROM viec_bao_ph WHERE student_id = ? AND trang_thai = 'mo' AND lenh_chuyen_id IS NOT NULL", sid)) ra.set(`ph${v.id}`, { viec: 'Trao đổi với PH', nguoi: ten(v.phu_trach_id ?? bph.nguoiGiuBaoPh(sid, v.nguoi_luat)[0])!, han: v.han_chon ?? v.han });
    for (const v of all(`SELECT v.*, d.lop_dich_id dich FROM viec_nhan_tin_dong d JOIN viec_nhan_tin v ON v.id = d.viec_id JOIN lenh_chuyen_lop l ON l.id = d.lenh_id
      WHERE l.student_id = ? AND v.trang_thai = 'mo' AND COALESCE(d.mau, '') NOT IN ('x', 'huy', 'ngay', 'tat')`, sid)) ra.set(`nt${v.id}:${v.dich}`, { viec: 'Nhận thông tin · Chuyển lớp', nguoi: ten(v.phu_trach_id ?? v.nguoi_luat)!, han: v.han_chon ?? v.han });
    /* Đợt 70 (N569): việc của Admin là việc con giao tay của tuyến Chuyển lớp. */
    for (const v of all(`SELECT t.id, t.due_date han, t.assignee_user_id u FROM tasks t JOIN tasks c ON c.id = t.parent_task_id AND c.tuyen_loai = 'chuyen_lop' JOIN task_students s ON s.task_id = t.id
      WHERE s.student_id = ? AND t.title LIKE 'Admin nhận thông tin%' AND t.progress NOT IN ('done', 'stopped')`, sid)) ra.set(`ad${v.id}`, { viec: 'Nhận thông tin · Chuyển lớp', nguoi: ten(v.u)!, han: v.han });
    xoaNho();
    return ra;
  };
  const xep = (ds: V[]) => JSON.stringify(ds.map((v) => [v.viec, v.nguoi, v.han]).sort());
  const phang = (ds: { viec: string; nguoi: string[]; han: string }[]): V[] => ds.flatMap((v) => v.nguoi.map((nguoi) => ({ viec: v.viec, nguoi, han: v.han })));
  const moiSo = (truoc: Map<string, V>, sau: Map<string, V>) => [...sau].filter(([k]) => !truoc.has(k)).map(([, v]) => v);
  const chuyen = (p: any, sid: number, den: number, tuan: string, banGiao: boolean) => {
    xoaNho();
    const enr = llt.lopHienTaiCua(sid), dich = llt.lopDichHopLe(den, enr.class_id);
    const { boiCanh, huong } = llt.huongChuyenMotEm(enr, dich, TODAY, llt.tuCuoiKhoaCua(enr, TODAY, undefined));
    const r = lenhMod.raLenh(p, { lopNguonId: enr.class_id, boiCanh, tuanChung: tuan, dongs: [lenhMod.dongTuBody({ studentId: sid, huong, toClassId: den, lyDo: 'Thử', mucTieu: 6.5, banGiao })] });
    assert(r.ok.includes(sid), JSON.stringify(r.failed)); xoaNho();
  };
  /** Lưu thật rồi so: danh sách xem trước = đúng việc vừa sinh (tên, người, hạn). */
  const soChuyen = (ai: string, sid: number, tu: number, den: number, i: number | string, mong: string[]) => {
    xoaNho();
    const xa = typeof i === 'string' ? i : null;
    const x = llt.xemChuyenLop(P.mbManager, sid, den, null, xa), tuan = xa ?? [x.today, ...x.tuanChon][i as number];
    const xem = x.seGiao.viecGiao[tuan] as { viec: string; nguoi: string[]; han: string }[];
    const truoc = viecThat(sid, tu);
    chuyen(P.mbManager, sid, den, tuan, true);
    const that = moiSo(truoc, viecThat(sid, tu));
    assert(xep(phang(xem)) === xep(that), `${ai}: xem ${xep(phang(xem))} ≠ thật ${xep(that)}`);
    assert(JSON.stringify([...new Set(xem.map((v) => v.viec))]) === JSON.stringify(mong), `${ai}: ${JSON.stringify(xem)}`);
  };
  const emLop = (lop: number, n = 1) => all(`SELECT e.student_id id FROM enrollments e JOIN students s ON s.id = e.student_id WHERE e.class_id = ? AND e.status = 'active' AND s.archived_at IS NULL
    AND NOT EXISTS (SELECT 1 FROM lenh_chuyen_lop l WHERE l.student_id = e.student_id AND l.trang_thai = 'cho') ORDER BY e.student_id LIMIT ?`, lop, n).map((r) => r.id as number);
  const BA = ['Bàn giao', 'Trao đổi với PH', 'Nhận thông tin · Chuyển lớp'];

  for (const [tu, den] of [['MB FT 101', 'MB FT 102'], ['MB BE 03', 'MB BE 04'], ['MB BE 03', 'MB FT 101'], ['MB FT 102', 'MB BE 04']] as const) {
    check(`N367 · Chuyển lớp ${tu} → ${den}: việc trong hộp = việc thật sinh ra (tên, người, hạn), từ tuần sau và Ngay hôm nay`, () => {
      const lt = classId(tu), ld = classId(den);
      for (const [i, mong] of [[1, BA], [3, BA], [0, ['Bàn giao']]] as const) thu(() => {
        const [sid] = emLop(lt);
        conn.prepare("UPDATE enrollments SET started_at = ? WHERE student_id = ? AND status = 'active'").run(addDays(TODAY, -60), sid);
        soChuyen(`ô tuần ${i}`, sid, lt, ld, i, [...mong]);
      })();
    });
  }
  check('N367 · Chuyển lớp, quyết định đã có: đổi tuần / lớp / bật lại Tạo bàn giao / HV không TVV / PH đã báo → hộp vẫn đúng việc thật; việc đang mở không kể lại', () => {
    const ld = classId('MB FT 102'), ld2 = classId('MB FT RF 12');
    const [sid, sid2] = emLop(L, 2);
    const x0 = llt.xemChuyenLop(P.mbManager, sid, ld), T = x0.tuanChon as string[];
    const lenhId = () => one("SELECT id FROM lenh_chuyen_lop WHERE student_id = ? AND trang_thai = 'cho'", sid).id as number;
    thu(() => { chuyen(P.mbManager, sid, ld, T[0], true); soChuyen('đổi tuần', sid, L, ld, 2, []); })();
    thu(() => { chuyen(P.mbManager, sid, ld, T[0], true); soChuyen('đổi lớp', sid, L, ld2, 2, ['Nhận thông tin · Chuyển lớp']); })();
    thu(() => { chuyen(P.mbManager, sid, ld, T[0], false); soChuyen('bật lại', sid, L, ld, 1, BA); })();
    thu(() => { chuyen(P.mbManager, sid, ld, T[0], true); chuyen(P.mbManager, sid, ld, T[0], false); soChuyen('tắt rồi bật', sid, L, ld, 2, BA); })();
    thu(() => { chuyen(P.mbManager, sid2, ld, T[0], true); soChuyen('vào việc đang mở', sid, L, ld, 3, BA); })();
    thu(() => {
      chuyen(P.mbManager, sid2, ld, T[0], true);
      const l2 = one("SELECT id FROM lenh_chuyen_lop WHERE student_id = ? AND trang_thai = 'cho'", sid2).id as number;
      conn.prepare('UPDATE lenh_chuyen_lop SET tuan_bat_dau = ?1, han_gvcn = ?2, han_gvbm = ?2 WHERE id = ?3').run(addDays(T[0], -21), addDays(TODAY, -15), l2);
      conn.prepare("UPDATE viec_nhan_tin SET han = ? WHERE trang_thai = 'mo' AND id IN (SELECT viec_id FROM viec_nhan_tin_dong WHERE lenh_id = ?)").run(addDays(T[0], -22), l2);
      soChuyen('vào việc đang mở đã quá hạn', sid, L, ld, 3, BA);
    })();
    /* Phiếu của HV khác còn dang dở theo hai cách: hạn của GVCN và của GV bộ môn tách nhau (GVCN: phiếu chưa xác nhận; GV bộ môn: phiếu chưa ghi môn mình). */
    const phieuCu = (sua: (id: number, han: string) => void) => () => {
      chuyen(P.mbManager, sid2, ld, T[0], true);
      const id = one("SELECT id FROM lenh_chuyen_lop WHERE student_id = ? AND trang_thai = 'cho'", sid2).id as number, han = addDays(TODAY, -15);
      conn.prepare('UPDATE lenh_chuyen_lop SET han_gvcn = ?1, han_gvbm = ?1 WHERE id = ?2').run(han, id);
      sua(id, han);
      soChuyen('phiếu cũ dang dở', sid, L, ld, 3, BA);
      /* Dòng việc cả lớp: vẫn theo hạn sớm nhất còn chờ. */
      return bgMod.viecBanGiao(null, null, L).filter((v: any) => v.emIds.includes(sid)).map((v: any) => [v.loai === 'gvcn' ? 'gvcn' : 'mon', v.han === han]);
    };
    const thuPhieu = (sua: (id: number, han: string) => void, cn: boolean, mon: boolean) => thu(() => {
      const r = phieuCu(sua)(); assert(r.length >= 2 && r.every(([k, cu]: [string, boolean]) => cu === (k === 'gvcn' ? cn : mon)), JSON.stringify(r));
    })();
    thuPhieu((id) => conn.prepare("UPDATE lenh_chuyen_lop SET xac_nhan_luc = ?, xac_nhan_boi = ? WHERE id = ?").run('2099-01-01', P.mbManager.userId, id), false, true);
    thuPhieu((id) => { for (const m of ['listening', 'reading', 'writing1', 'writing2', 'speaking']) conn.prepare("INSERT INTO ban_giao_mon (lenh_id, mon, noi_dung, nguoi_ghi, ghi_luc) VALUES (?, ?, 'x', ?, ?)").run(id, m, P.mbManager.userId, TODAY); }, true, false);
    /* Hạn Quản lý đặt tay cho việc môn chỉ cho HV đã chuyển lúc đặt; HV chuyển sau giữ hạn của mình (Đợt 25b Q1). */
    thu(() => {
      chuyen(P.mbManager, sid2, ld, T[0], true);
      const v = bgMod.viecBanGiao(null, null, L).find((x: any) => x.loai === 'gvbm' && x.emIds.includes(sid2));
      for (const x of v.mon.split(',')) conn.prepare("INSERT INTO viec_ban_giao_mon (lop_id, mon, trang_thai, han_chon, tao_luc) VALUES (?, ?, 'mo', ?, ?)").run(L, x, addDays(TODAY, 40), TODAY);
      conn.prepare("INSERT INTO viec_han_lan (loai, viec_id, han_moi, boi, luc) SELECT 'ban_giao_mon', m.id, m.han_chon, ?, l.tao_luc FROM viec_ban_giao_mon m, lenh_chuyen_lop l WHERE m.lop_id = ? AND l.student_id = ? AND l.trang_thai = 'cho'").run(P.mbManager.userId, L, sid2);
      soChuyen('hạn đặt tay', sid, L, ld, 1, BA);
    })();
    thu(() => { conn.prepare('UPDATE students SET consultant_user_id = NULL WHERE id = ?').run(sid); soChuyen('không TVV', sid, L, ld, 1, BA); })();
    thu(() => {
      chuyen(P.mbManager, sid, ld, T[0], true);
      conn.prepare("UPDATE viec_bao_ph SET trang_thai = 'xong' WHERE lenh_chuyen_id = ?").run(lenhId());
      soChuyen('PH đã báo, đổi tuần', sid, L, ld, 2, ['Trao đổi với PH']);
      chuyen(P.mbManager, sid, ld, T[1], true); soChuyen('về đúng tuần đã báo', sid, L, ld, 1, []);
    })();
    thu(() => {
      conn.prepare("UPDATE enrollments SET started_at = ? WHERE student_id = ? AND status = 'active'").run(T[0], sid);
      soChuyen('rời lớp trong tuần vào lớp', sid, L, ld, 1, []);
    })();
  });
  check('PR 3317 · Chuyển lớp tuần xa hơn 6 tuần: gửi kèm tuần thì hộp = việc thật (lần đầu, sửa quyết định đang chờ); không gửi thì thiếu khoá, không phải danh sách rỗng; web khoá nút khi thiếu', () => {
    const ld = classId('MB FT 102'), [sid] = emLop(L);
    const T = llt.xemChuyenLop(P.mbManager, sid, ld).tuanChon as string[], xa = addDays(T[T.length - 1], 21);
    thu(() => soChuyen('tuần xa', sid, L, ld, xa, BA))();
    thu(() => { chuyen(P.mbManager, sid, ld, T[0], true); soChuyen('đang chờ, dời ra tuần xa', sid, L, ld, xa, []); })();
    thu(() => { chuyen(P.mbManager, sid, ld, xa, true); soChuyen('đang chờ ở tuần xa, kéo về', sid, L, ld, 1, []); })();
    thu(() => {
      const [em] = emLop(classId('MB BE 03')), x = llt.xemChuyenLop(P.mbManager, em, L, null, xa);
      assert(x.seGiao.viecGiao[xa].length && (!x.mt0?.theoTuan || x.mt0.theoTuan[xa]), JSON.stringify([x.seGiao.viecGiao[xa], x.mt0]));
    })();
    assert(!(xa in llt.xemChuyenLop(P.mbManager, sid, ld).seGiao.viecGiao), 'không gửi tuần mà vẫn có khoá');
    const goc = dm.tuanXemTruoc(TODAY) as string[];
    assert(dm.tuanXemTruoc(TODAY, xa).join() === [...goc, xa].join() && dm.tuanXemTruoc(TODAY, goc[1]).join() === goc.join(), 'tuanXemTruoc');
    for (const sai of ['x', addDays(xa, 1), addDays(T[0], -21), '', null]) assert(dm.tuanXemTruoc(TODAY, sai).join() === goc.join(), `tuần sai ${sai}`);
    /* Nút chính chỉ mở khi xem trước đã về VÀ có đúng tuần đang chọn: lỗi tải cũng khoá (một HV, nhiều HV). */
    const web = fs.readFileSync(path.join(process.cwd(), 'web/src/modules/students/ChuyenLopPanel.tsx'), 'utf8');
    assert(web.includes('const choXem = !dx && !!toClassId && (!xemLop || thieuTuan(xemLop.seGiao, tuan, xemLop.today));') && web.includes('const choXem = canGui.some((r) => chuaXem(r.e.studentId));')
      && web.includes("return !x || !('seGiao' in x) || thieuTuan("), 'nút Chuyển lớp không khoá khi xem trước lỗi / thiếu tuần');
  });
  check('N390 · hộp giao việc: mỗi người nhận một dòng, vai tách khỏi tên', () => {
    const n = (vai: string, nguoi: string[]) => dm.nguoiNhan({ vai, nguoi }).map((x: any) => `${x.vai}/${x.ten}`).join(' ');
    assert(n('GVCN', ['Lan', 'GV Huệ']) === 'GVCN/Lan GV/Huệ', n('GVCN', ['Lan', 'GV Huệ']));
    assert(n('Lead TVV', ['Lan', 'Huệ']) === 'Lead TVV/Lan Lead TVV/Huệ', 'vai lặp lại ở từng người');
    assert(n('', ['Lan', 'GVCN Huệ', 'Head Mai', 'Head chi nhánh']) === '/Lan GVCN/Huệ Head/Mai /Head chi nhánh', n('', ['Lan', 'GVCN Huệ', 'Head Mai', 'Head chi nhánh']));
  });
  check('N367 · "Chỉ chuyển lớp": không sinh việc nào, không chuông giao việc', thu(() => {
    const [sid] = emLop(L), ld = classId('MB FT 102'), T = llt.xemChuyenLop(P.mbManager, sid, ld).tuanChon as string[];
    const truoc = viecThat(sid, L), chuong = one('SELECT MAX(id) n FROM notifications').n ?? 0;
    chuyen(P.mbManager, sid, ld, T[0], false);
    assert(!moiSo(truoc, viecThat(sid, L)).length, xep(moiSo(truoc, viecThat(sid, L))));
    /* Còn lại chỉ là tin báo "không cần bàn giao" (chủ SP 07/12), không tin giao việc. */
    const tin = all("SELECT title, body FROM notifications WHERE id > ? AND kind = 'giao_viec'", chuong); assert(tin.every((x) => x.body.endsWith('không cần bàn giao')), JSON.stringify(tin));
  }));
  /* "Ai có tên trong hộp thì có chuông, mỗi người một tin" (PTA 23/12, điểm 7). */
  const mv: any = await import('../worklist/moViec.ts');
  const tinMoi = (tu: number) => all(`SELECT id, user_id u, title, body, duong, dedup_key k FROM notifications WHERE id > ? AND (kind IN ('giao_viec', 'cl_luot') OR dedup_key GLOB 'cl-*') ORDER BY id`, tu);
  const maxTin = () => (one('SELECT COALESCE(MAX(id), 0) n FROM notifications').n as number);
  const gvMonCua = (lop: number, sid: number) => { xoaNho(); return bgMod.viecBanGiao(null, null, lop).filter((v: any) => v.loai === 'gvbm' && v.emIds.includes(sid)); };
  for (const [ten1, o] of [['Từ tuần', 1], ['Ngay hôm nay', 0]] as const) check(`N367 · Chuyển lớp ${ten1}: mọi người có tên ở dòng Bàn giao nhận đúng một tin; GV bộ môn mở tin ra đúng việc môn của mình; quyết định bị huỷ / Hoàn tác thì tin gỡ`, thu(() => {
    const [sid] = emLop(L), ld = classId('MB FT 102');
    conn.prepare("UPDATE enrollments SET started_at = ? WHERE student_id = ? AND status = 'active'").run(addDays(TODAY, -60), sid); xoaNho();
    const x = llt.xemChuyenLop(P.mbManager, sid, ld), tuan = [x.today, ...x.tuanChon][o], m = maxTin();
    const nguoi = (x.seGiao.viecGiao[tuan] as any[]).filter((v) => v.viec === 'Bàn giao').flatMap((v) => v.nguoi.map((n: string) => n.replace(/^GV /, '')));
    chuyen(P.mbManager, sid, ld, tuan, true);
    const bg = tinMoi(m).filter((t) => t.k.startsWith('cl-bg:'));
    assert(nguoi.length >= 2 && JSON.stringify(bg.map((t) => ten(t.u)).sort()) === JSON.stringify([...nguoi].sort()), `hộp ${nguoi} · tin ${bg.map((t) => ten(t.u))}`);
    assert(bg.every((t) => t.body.endsWith(o ? dm.tuanLich(tuan, TODAY) : dm.ngayNgan(tuan))), JSON.stringify(bg.map((t) => t.body)));
    const mon = gvMonCua(L, sid);
    assert(mon.length === nguoi.length - 1, `${mon.length} việc môn`);
    for (const v of mon) {
      const p = loadPrincipal(v.userId), khoa = decodeURIComponent(/viec=([^&]+)/.exec(bg.find((t) => t.u === v.userId).duong)![1]);
      xoaNho(); const d = mv.moViecTheoKhoa(p, khoa);
      assert(d.key.startsWith(`ban_giao_mon:${L}`), `GV bộ môn mở ra ${d.key}`);
    }
    if (o) { lenhMod.huyLenh(P.mbManager, one("SELECT id FROM lenh_chuyen_lop WHERE student_id = ? AND trang_thai = 'cho'", sid).id, 'Thử'); xoaNho(); assert(!tinMoi(m).some((t) => t.k.startsWith('cl-bg:')), 'huỷ mà còn tin Bàn giao'); }
  }));
  check('N367 · Chuyển lớp đổi "Từ tuần" → "Ngay hôm nay": tin Bàn giao cũ thay bằng một tin mới', thu(() => {
    const [sid] = emLop(L), ld = classId('MB FT 102');
    conn.prepare("UPDATE enrollments SET started_at = ? WHERE student_id = ? AND status = 'active'").run(addDays(TODAY, -60), sid); xoaNho();
    const m = maxTin(), x = llt.xemChuyenLop(P.mbManager, sid, ld);
    chuyen(P.mbManager, sid, ld, x.tuanChon[0], true); const a = tinMoi(m).filter((t) => t.k.startsWith('cl-bg:'));
    chuyen(P.mbManager, sid, ld, x.today, true); const b = tinMoi(m).filter((t) => t.k.startsWith('cl-bg:'));
    assert(a.length >= 2 && a.length === b.length && new Set(b.map((t) => t.u)).size === b.length && b.every((t) => t.body.endsWith(dm.ngayNgan(TODAY))), JSON.stringify([a.map((t) => t.body), b.map((t) => t.body)]));
  }));
  check('N367 · Chuyển lớp nhiều HV một lượt (panel: mỗi HV một lần gọi): GVCN, GV bộ môn, BPXL mỗi người MỘT tin gộp', thu(() => {
    const sids = emLop(L, 3), ld = classId('MB FT 102'), m = maxTin();
    for (const sid of sids) {
      conn.prepare("UPDATE enrollments SET started_at = ? WHERE student_id = ? AND status = 'active'").run(addDays(TODAY, -60), sid); xoaNho();
      const enr = llt.lopHienTaiCua(sid), dich = llt.lopDichHopLe(ld, enr.class_id), { boiCanh, huong } = llt.huongChuyenMotEm(enr, dich, TODAY, llt.tuCuoiKhoaCua(enr, TODAY, undefined));
      const r = lenhMod.raLenh(P.mbManager, { lopNguonId: L, boiCanh, luot: 'thu-luot-1', tuanChung: llt.xemChuyenLop(P.mbManager, sid, ld).tuanChon[0], dongs: [lenhMod.dongTuBody({ studentId: sid, huong, toClassId: ld, lyDo: 'Thử', mucTieu: 6.5, banGiao: true })] });
      assert(r.ok.length === 1, JSON.stringify(r.failed)); xoaNho();
    }
    const tin = tinMoi(m), mon = new Set<number>(gvMonCua(L, sids[0]).map((v: any) => v.userId));
    const theo = new Map<number, number>(); for (const t of tin) theo.set(t.u, (theo.get(t.u) ?? 0) + 1);
    assert(mon.size >= 1 && [...mon].every((u) => theo.get(u) === 1), `GV bộ môn: ${JSON.stringify(tin.map((t) => [ten(t.u), t.title]))}`);
    assert([...theo.values()].every((n) => n === 1), JSON.stringify(tin.map((t) => [ten(t.u), t.title])));
  }));
  check('N367 · gộp nhiều HV: cùng việc, vai, hạn một dòng, tên không lặp', () => {
    const v = (viec: string, nguoi: string[], han = '2026-01-04') => ({ viec, vai: 'TVV', nguoi, han });
    const g = dm.gopViecSeGiao([v('A', ['x']), v('A', ['y']), v('A', ['x']), v('A', ['x'], '2026-01-11'), v('B', ['x'])]);
    assert(g.length === 3 && g[0].nguoi.join() === 'x,y', JSON.stringify(g));
  });
  check('N367 · hộp: cùng một việc thì hạn sớm đứng trên, thứ tự các việc giữ nguyên', () => {
    const v = (viec: string, han: string) => ({ viec, vai: 'TVV', nguoi: ['x'], han }), vao = [v('B', '2027-01-24'), v('A', '2027-01-03'), v('B', '2027-01-17'), v('A', '2026-12-27')];
    assert(dm.xepViecSeGiao(vao).map((x: any) => `${x.viec} ${x.han}`).join() === 'B 2027-01-17,B 2027-01-24,A 2026-12-27,A 2027-01-03' && vao[0].han === '2027-01-24', JSON.stringify(dm.xepViecSeGiao(vao)));
  });

  // ------------------------------------------------------------------ Việc 8 · Kết thúc học, Lộ trình mới, Đổi GV, Thu hồi
  const thaiHv: any = await import('../students/trangThaiHv.ts');
  const bt: any = await import('../loTrinh/buocTiep.ts');
  const pcg: any = await import('../classes/phanCongGv.ts');
  const { ensurePeriod } = await import('../platform/week.ts');
  const pcgBg: any = await import('../classes/banGiaoGv.ts');
  const dao: any = await import('../classes/hoanTacChuyenNgay.ts');
  const tr: any = await import('../classes/transition.ts');
  const tvv = one("SELECT ur.user_id id FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE r.key = 'consultant' AND ur.status = 'active' AND ur.branch_id = (SELECT branch_id FROM classes WHERE id = ?) ORDER BY ur.user_id", L).id as number;
  const maxViec = () => (one('SELECT COALESCE(MAX(id), 0) n FROM tasks').n as number);
  const TEN_CON: Record<string, string> = { 'GVCN nhận thông tin': 'Nhận thông tin', 'BPXL nhận thông tin': 'Nhận thông tin', 'Admin nhận thông tin': 'Nhận thông tin' };
  /** Việc con của tuyến vừa sinh sau mốc `tu`, đọc thẳng bảng việc. */
  const conMoi = (tu: number, them = ''): V[] => all(`SELECT t.title, t.due_date han, u.full_name nguoi FROM tasks t JOIN users u ON u.id = t.assignee_user_id WHERE t.id > ? AND t.source_type = 'tuyen' AND t.parent_task_id IS NOT NULL AND NOT (t.title LIKE 'Admin nhận thông tin%' AND EXISTS (SELECT 1 FROM tasks c WHERE c.id = t.parent_task_id AND c.tuyen_loai = 'chuyen_lop')) ${them}`, tu)   /* việc Admin của Chuyển lớp: `viecThat` */
    .map((r) => ({ viec: TEN_CON[r.title.split(' · ')[0]] ?? r.title.split(' · ')[0], nguoi: r.nguoi, han: r.han }));
  const giongNhau = (ai: string, xem: any[], that: V[], soDong: number) => {
    assert(xem.length === soDong, `${ai}: mong ${soDong} dòng, có ${JSON.stringify(xem)}`);
    assert(xep(phang(xem)) === xep(that), `${ai}: xem ${xep(phang(xem))} ≠ thật ${xep(that)}`);
  };

  check('N367 · Kết thúc học giữa chừng: hộp = việc thật (có TVV, không TVV, BPXL tự bấm); "Chỉ kết thúc học" không sinh việc', () => {
    const [sid] = emLop(L);
    const lam = (p: any, tao: boolean) => { const m = maxViec(); xoaNho(); thaiHv.doiTrangThai(p, sid, { status: 'finished', date: TODAY, taoViec: tao, huyLenh: true }); xoaNho(); return conMoi(m); };
    const xem = (p: any) => { xoaNho(); return thaiHv.xemTruocTrangThai(p, sid, true).viec as any[]; };
    const coTvv = () => conn.prepare('UPDATE students SET consultant_user_id = ? WHERE id = ?').run(tvv, sid);
    thu(() => { coTvv(); const x = xem(P.mbManager); giongNhau('có TVV', x, lam(P.mbManager, true), 2); assert(x[0].vai === 'TVV', x[0].vai); })();
    thu(() => { conn.prepare('UPDATE students SET consultant_user_id = NULL WHERE id = ?').run(sid); const x = xem(P.mbManager); giongNhau('không TVV', x, lam(P.mbManager, true), x.length); assert(x.every((v) => v.vai !== 'TVV'), JSON.stringify(x)); })();
    thu(() => { xem(P.mbManager); assert(!lam(P.mbManager, false).length, 'bỏ tích vẫn sinh việc'); })();
    xoaNho(); assert(thaiHv.xemTruocTrangThai(P.mbManager, sid, false).viec === undefined, 'Tạm dừng không kể việc');
  });
  check('N367 · Lộ trình mới Giữ lớp: hộp = việc thật, cả hẹn tuần sau (N543: giao ngay lúc lưu); "Chỉ lưu" không giao việc nào', () => {
    const cy = one(`SELECT c.id, c.student_id sid FROM learning_cycles c JOIN enrollments e ON e.student_id = c.student_id AND e.status = 'active' JOIN classes l ON l.id = e.class_id AND l.is_fast_track = 1 AND l.status != 'finished'
      JOIN students s ON s.id = c.student_id AND s.archived_at IS NULL AND s.status = 'active' WHERE c.status = 'active' AND c.route IS NOT NULL AND c.buoc_tiep IS NULL AND l.branch_id = ?
        AND NOT EXISTS (SELECT 1 FROM lenh_chuyen_lop x WHERE x.student_id = s.id AND x.trang_thai = 'cho') ORDER BY c.id LIMIT 1`, one('SELECT branch_id b FROM classes WHERE id = ?', L).b);
    const mo = () => { conn.prepare(`UPDATE learning_cycles SET thi_that_l = 6, thi_that_r = 6, thi_that_w = 6, thi_that_s = 6, outcome_score = 6, thi_that_ngay = ?, exam_date = ? WHERE id = ?`).run(addDays(TODAY, -1), addDays(TODAY, -1), cy.id); xoaNho(); };
    const lam = (o: any) => { const m = maxViec(); xoaNho(); bt.chonBuocTiep(P.mbManager, cy.id, { chon: 'lo_trinh_moi', ...o }); xoaNho(); return conMoi(m); };
    const hen = dm.mondayOf ? addDays(dm.mondayOf(TODAY), 7) : addDays(TODAY, 7 - ((new Date(`${TODAY}T00:00:00Z`).getUTCDay() + 6) % 7));
    thu(() => { mo(); const x = bt.xemTruocLoTrinhMoi(P.mbManager, cy.id, { batDau: 'ngay' }).viec; assert(x.length >= 1, 'hộp rỗng'); giongNhau('ngay', x, lam({ batDau: 'ngay', taoViec: true }), x.length); })();
    thu(() => { mo(); const x = bt.xemTruocLoTrinhMoi(P.mbManager, cy.id, { batDau: hen }).viec; assert(x.length >= 1, 'hộp rỗng'); giongNhau('hẹn', x, lam({ batDau: hen, taoViec: true }), x.length); })();
    thu(() => { mo(); assert(!lam({ batDau: 'ngay', taoViec: false }).length, 'Chỉ lưu vẫn sinh việc'); })();
  });
  check('N367 · Đổi GV: tên BPXL ở hộp = người nhận việc Nhận thông tin thật, kể cả lưu hai lớp một lần', thu(() => {
    const ls = all(`SELECT DISTINCT c.id FROM classes c JOIN teacher_assignments a ON a.class_id = c.id AND a.status = 'active' AND a.skill = 'reading' WHERE c.branch_id = ? AND c.status != 'finished' AND c.is_fast_track = 1 ORDER BY c.id LIMIT 2`, one('SELECT branch_id b FROM classes WHERE id = ?', L).b).map((r) => r.id as number);
    const lop = ls.map((id) => {
      const ds = all("SELECT user_id, skill, is_core FROM teacher_assignments WHERE class_id = ? AND status = 'active'", id), cu = ds.find((r) => r.skill === 'reading')!.user_id;
      const moi = one(`SELECT a.user_id u FROM teacher_assignments a JOIN classes c ON c.id = a.class_id JOIN users u ON u.id = a.user_id AND u.status = 'active' AND u.deleted_at IS NULL WHERE c.branch_id = (SELECT branch_id FROM classes WHERE id = ?) AND a.user_id != ? AND a.status = 'active' ORDER BY a.user_id LIMIT 1`, id, cu).u;
      return { classId: id, slots: ds.map((r) => ({ userId: r.skill === 'reading' && !r.is_core ? moi : r.user_id, skill: r.skill, isCore: r.is_core === 1 })) };
    });
    const xem = pcg.xemTruocLuu(P.mbManager, { lop }).lop as { classId: number; bpxl: string | null }[]; xoaNho();
    const m = one('SELECT COALESCE(MAX(id), 0) n FROM viec_nhan_tin').n, mb = one('SELECT COALESCE(MAX(id), 0) n FROM ban_giao_gv').n;
    pcg.luuPhanCong(P.mbManager, { lop }); xoaNho();
    const that = all("SELECT v.class_id, u.full_name n FROM viec_nhan_tin v JOIN users u ON u.id = COALESCE(v.phu_trach_id, v.nguoi_luat) WHERE v.id > ? AND v.loai = 'doi_gv'", m);
    /* N382: dòng Bàn giao trong hộp = đúng những người vừa nhận việc bàn giao. */
    const hop = dm.viecLuuPc(xem.flatMap((l: any) => l.cap.map((c: any) => ({ ...c, bpxl: l.bpxl, head: l.head, giao: true }))), TODAY, TODAY, (id: number) => one('SELECT full_name n FROM users WHERE id = ?', id).n);
    const viet = all('SELECT DISTINCT u.full_name n, b.han FROM ban_giao_gv b JOIN users u ON u.id = b.nguoi_lam WHERE b.id > ?', mb);
    assert(viet.length > 0 && viet.every((v) => v.han === hop[0].han) && [...hop[0].nguoi].sort().join() === viet.map((v) => v.n).sort().join(), JSON.stringify({ hop, viet }));
    assert(that.length === ls.length && that.every((v) => xem.find((x) => x.classId === v.class_id)?.bpxl === v.n), JSON.stringify({ xem: xem.map((x) => [x.classId, x.bpxl]), that }));
  }));
  check('N382 · Hộp Lưu phân công: việc gộp theo người, bỏ tích hết thì không việc; GV cũ nghỉ thì GVCN / Head viết; việc cũ còn mở không thành việc mới; Case, PA gộp theo người', () => {
    const ten = (id: number | null) => `N${id}`, goc = { khoa: 'reading', nhan: 'R', nguoiCu: 1, nguoiMoi: 2, soCase: 3, soPa: 1, suaNham: false, nguoiViet: { loai: 'gv-cu', id: 1 }, cotMo: null, bpxl: 'X', head: 'H', giao: true };
    const v = (ds: any[], hl = TODAY) => dm.viecLuuPc(ds, hl, TODAY, ten), sau = addDays(dm.mondayOfDate(TODAY), 14);
    const hai = v([goc, { ...goc, khoa: 'writing_1' }, { ...goc, bpxl: 'Y', nguoiViet: { loai: 'gvcn', id: 5 } }, { ...goc, nguoiViet: { loai: 'ql', id: null } }, { ...goc, nguoiViet: { loai: 'gv-cu', id: 9 }, cotMo: { nguoiCuViec: 7, veLai: true } }]);
    assert(JSON.stringify(hai.map((x: any) => x.nguoi)) === '[["N1","GVCN N5","Head H"],["X","Y"]]', JSON.stringify(hai));
    const cu = { ...goc, cotMo: { nguoiCuViec: 7, veLai: false } };
    assert(v([{ ...goc, giao: false }]).length === 0 && v([{ ...cu, giao: false }]).length === 0 && v([{ ...cu, bpxl: null }]).length === 0, 'bỏ tích vẫn kể việc');
    assert(v([cu]).map((x: any) => `${x.viec} ${x.nguoi}`).join() === 'Nhận thông tin · Đổi GV X', `việc cũ còn mở: chỉ BPXL nhận việc · ${JSON.stringify(v([cu]))}`);
    /* N430 (chủ SP 24/12): BPXL theo ngày lưu, không theo tuần GV mới dạy; Bàn giao giữ N333. */
    assert(JSON.stringify(v([goc], sau).map((x: any) => x.han)) === JSON.stringify([addDays(sau, -1), dm.hanChuNhat(TODAY)]) && hai[0].han === dm.hanViecBanGiaoGv(TODAY, TODAY) && hai[1].han === dm.hanChuNhat(TODAY), 'hạn khác hàm máy chủ');
    const c = JSON.stringify(dm.casePaLuuPc([goc, goc], [{ nguoi: 2, soCase: 1, soPa: 0 }, { nguoi: 3, soCase: 0, soPa: 2 }]));   // 43b thay N140: mọi Case về người nhận đúng ngày đổi = số ở tin nhận lớp
    assert(c === '[{"ai":2,"soCase":7,"soPa":2},{"ai":3,"soCase":0,"soPa":2}]', c);
  });
  check('N367 · Đổi GV: người bàn giao và BPXL mỗi người một tin mỗi lần lưu (hai lớp vẫn một tin); người bấm không nhận; Hoàn tác / huỷ lịch gỡ tin, Hoàn tác huỷ thì tin về', () => {
    const ls = all(`SELECT DISTINCT c.id FROM classes c JOIN teacher_assignments a ON a.class_id = c.id AND a.status = 'active' AND a.skill = 'reading' WHERE c.branch_id = ? AND c.status != 'finished' AND c.is_fast_track = 1
      AND EXISTS (SELECT 1 FROM enrollments e WHERE e.class_id = c.id AND e.status = 'active') ORDER BY c.id LIMIT 2`, one('SELECT branch_id b FROM classes WHERE id = ?', L).b).map((r) => r.id as number);
    const lop = ls.map((id) => {
      const ds = all("SELECT user_id, skill, is_core FROM teacher_assignments WHERE class_id = ? AND status = 'active'", id), cu = ds.find((r) => r.skill === 'reading')!.user_id;
      const moi = one(`SELECT a.user_id u FROM teacher_assignments a JOIN classes c ON c.id = a.class_id JOIN users u ON u.id = a.user_id AND u.status = 'active' AND u.deleted_at IS NULL WHERE c.branch_id = (SELECT branch_id FROM classes WHERE id = ?) AND a.user_id != ? AND a.status = 'active' ORDER BY a.user_id LIMIT 1`, id, cu).u;
      return { classId: id, slots: ds.map((r) => ({ userId: r.skill === 'reading' && !r.is_core ? moi : r.user_id, skill: r.skill, isCore: r.is_core === 1 })) };
    });
    const tinDoi = (tu: number) => all("SELECT user_id u, title, body, duong FROM notifications WHERE id > ? AND dedup_key GLOB 'doi-gv:*' ORDER BY user_id", tu);
    const mong = (b0: number, v0: number) => [...new Set([...all('SELECT b.id FROM ban_giao_gv b WHERE b.id > ?', b0).map((r) => { xoaNho(); return (pcgBg.viecBanGiaoGv(null, null, [r.id])[0]?.userId ?? null) as number | null; }),
      ...all("SELECT COALESCE(phu_trach_id, nguoi_luat) u FROM viec_nhan_tin WHERE id > ? AND loai = 'doi_gv'", v0).map((r) => r.u as number)])].filter((u) => u && u !== P.mbManager.userId).sort((a, b) => a! - b!);
    for (const [ai, hieuLuc] of [['hôm nay', undefined], ['từ tuần sau', { loai: 'tuan', tuanId: ensurePeriod(dm.tuanChonDuoc(TODAY)[0]).id }]] as const) thu(() => {
      const m = maxTin(), b0 = one('SELECT COALESCE(MAX(id), 0) n FROM ban_giao_gv').n, v0 = one('SELECT COALESCE(MAX(id), 0) n FROM viec_nhan_tin').n;
      const r = pcg.luuPhanCong(P.mbManager, { lop, ...(hieuLuc ? { hieuLuc } : {}) }); xoaNho();
      const tin = tinDoi(m), can = mong(b0, v0);
      assert(can.length >= 2 && JSON.stringify(tin.map((t) => t.u)) === JSON.stringify(can), `${ai}: tin ${JSON.stringify(tin.map((t) => [ten(t.u), t.title]))} ≠ ${can.map((u) => ten(u))}`);
      assert(tin.some((t) => t.title === 'Việc mới · Đổi GV · 2 việc' && t.duong === '/cong-viec' && t.body.includes('; ')), `${ai}: ${JSON.stringify(tin)}`);
      const mot = tin.find((t) => /viec=/.test(t.duong)); if (mot) mv.moViecTheoKhoa(loadPrincipal(mot.u), decodeURIComponent(/viec=([^&]+)/.exec(mot.duong)![1]));
      xoaNho();
      if (hieuLuc) {
        const cho = all("SELECT id FROM doi_phan_cong WHERE lo = ? AND trang_thai = 'cho'", r.lo).map((d) => d.id as number);
        const { dao: idDao } = pcg.huyCho(P.mbManager, cho); xoaNho(); assert(!tinDoi(m).length, `${ai}: huỷ lịch mà còn tin`);
        pcg.hoanTacLuu(P.mbManager, { dao: idDao }); xoaNho(); assert(JSON.stringify(tinDoi(m)) === JSON.stringify(tin), `${ai}: Hoàn tác huỷ mà tin không về`);
      }
      pcg.hoanTacLuu(P.mbManager, { lo: r.lo }); xoaNho(); assert(!tinDoi(m).length, `${ai}: Hoàn tác lưu mà còn tin ${JSON.stringify(tinDoi(m))}`);
    })();
  });
  check('N367 · Thu hồi xử lý khi PH đã được báo: dòng "Báo lại PH" = việc thật (TVV, không TVV, đang có người giữ); bỏ tích không sinh việc', () => {
    const [sid] = emLop(L);
    const dung = () => {
      const vp = viol.recordViolation(P.mbManager, { studentId: sid, category: 'homework', ten: 'Không làm bài Đ13', occurredOn: addDays(TODAY, -1) }).violation.id; xoaNho();
      xu.khaiBac(P.mbManager, sid, { bac: 3, ghiChu: 'Theo hồ sơ cũ của HV' }); xoaNho();
      const mid = xu.xacNhanXuLy(P.mbManager, sid, { violationIds: [vp], performedOn: TODAY, performerName: null, note: 'Nhắc nhở và hẹn họp phụ huynh' }).id as number; xoaNho();
      conn.prepare("UPDATE viec_bao_ph SET trang_thai = 'xong' WHERE measure_id = ?").run(mid);
      assert(one("SELECT COUNT(*) n FROM viec_bao_ph WHERE measure_id = ? AND trang_thai = 'xong'", mid).n === 1, 'tiền đề: PH đã báo'); xoaNho();
      return mid;
    };
    const so = (ai: string, mid: number) => {
      const x = xu.xemXuLy(P.mbManager, mid); assert(x.daBaoPh && x.viecBaoLai, `${ai}: ${JSON.stringify(x.viecBaoLai)}`); xoaNho();
      xu.thuHoiXuLy(P.mbManager, mid, { lyDo: 'Ghi nhầm lần xử lý của HV', baoLai: true }); xoaNho();
      const v = one("SELECT * FROM viec_bao_ph WHERE bao_lai_cua = ? AND trang_thai = 'mo'", mid);
      const that = [ten(v.phu_trach_id ?? bph.nguoiGiuBaoPh(sid, v.nguoi_luat)[0]), v.han].join(); xoaNho();
      assert([x.viecBaoLai.nguoi.join(), x.viecBaoLai.han].join() === that, `${ai}: hộp ${JSON.stringify(x.viecBaoLai)} ≠ thật ${that}`);
    };
    thu(() => { conn.prepare('UPDATE students SET consultant_user_id = ? WHERE id = ?').run(tvv, sid); so('có TVV', dung()); })();
    thu(() => { const m = dung(); conn.prepare('UPDATE students SET consultant_user_id = NULL WHERE id = ?').run(sid); so('không TVV', m); })();
    thu(() => {
      const m = dung(), v = Number(conn.prepare("INSERT INTO viec_bao_ph (student_id, nhan, han, trang_thai, tao_luc) VALUES (?, 'Khác', ?, 'mo', ?)").run(sid, TODAY, `${TODAY}T00:00:00.000Z`).lastInsertRowid);
      conn.prepare('UPDATE viec_bao_ph SET phu_trach_id = ? WHERE id = ?').run(P.mbManager.userId, v); so('đang có người giữ', m);
    })();
    thu(() => { const m = dung(); xu.thuHoiXuLy(P.mbManager, m, { lyDo: 'Ghi nhầm lần xử lý của HV', baoLai: false }); assert(!one("SELECT COUNT(*) n FROM viec_bao_ph WHERE bao_lai_cua = ?", m).n, 'bỏ tích vẫn sinh việc'); })();
  });

  // ------------------------------------------------------------------ Việc 9 · Thêm HV, Quay lại học, Bước tiếp, Cuối khoá
  check('N367 · Thêm HV: hộp = việc thật cho cả lượt; "Chỉ thêm HV" không sinh việc; lớp ngoài quyền không kể người nhận', () => {
    const rows = (k: string) => [1, 2].map((i) => ({ fullName: `Đ13 mới ${k}${i}`, target: 7, email: emailThu(), dob: '2010-01-01' }));
    for (const lop of [L, classId('MB BE 03')]) thu(() => {
      const r = rows('a'), xem = intake.xemTruocNhap(P.mbManager, { rows: r, classId: lop }).viec; assert(xem.length >= 1, 'hộp rỗng'); xoaNho();
      const m = maxViec(); const kq = intake.commitIntake(P.mbManager, { classId: lop, rows: r, idempotencyKey: `d13-moi-${lop}` }); xoaNho();
      assert(kq.added === 2, JSON.stringify(kq).slice(0, 300)); giongNhau(`lớp ${lop}`, xem, conMoi(m), xem.length);
    })();
    thu(() => { const m = maxViec(); intake.commitIntake(P.mbManager, { classId: L, rows: rows('b'), taoViec: false, idempotencyKey: 'd13-moi-chi' }); assert(maxViec() === m, 'Chỉ thêm HV vẫn sinh việc'); })();
    thu(() => { const x = intake.xemTruocNhap(P.mbManager, { rows: rows('c'), classId: one("SELECT id FROM classes WHERE branch_id != (SELECT branch_id FROM classes WHERE id = ?) AND status = 'active' LIMIT 1", L).id }); assert(!x.viec.length, JSON.stringify(x.viec)); })();
  });
  check('N367 · Quay lại học, Lộ trình mới: hộp = việc thật ở lớp cũ, lớp khác, có quyết định chuyển lớp tới tuần; "Chỉ lưu" và Học tiếp không sinh việc', () => {
    const [sid] = emLop(L), khac = classId('MB FT 102');
    const nghi = (st: string) => { thaiHv.doiTrangThai(P.mbManager, sid, { status: st, date: TODAY, huyLenh: true }); xoaNho(); };
    const lam = (o: any) => { const m = maxViec(); xoaNho(); thaiHv.quayLaiHoc(P.mbManager, sid, { date: TODAY, ...o }); xoaNho(); return conMoi(m); };
    for (const st of ['inactive', 'finished']) for (const lop of [undefined, khac]) {
      thu(() => {
        nghi(st); const x = thaiHv.thongTinQuayLai(P.mbManager, sid), v = x.viecMoi[lop ?? x.lopCu.id]; assert(v?.length >= 1, `${st} ${lop}: hộp rỗng`);
        giongNhau(`${st} ${lop}`, v, lam({ cach: 'lo_trinh_moi', lopMoiId: lop }), v.length);
      })();
      thu(() => { nghi(st); assert(!lam({ cach: 'lo_trinh_moi', lopMoiId: lop, taoViec: false }).length, `${st} ${lop}: Chỉ lưu vẫn sinh việc`); })();
      thu(() => { nghi(st); const truoc = viecThat(sid, L); assert(!lam({ cach: 'hoc_tiep', lopMoiId: lop }).length && !moiSo(truoc, viecThat(sid, L)).length, `${st} ${lop}: Học tiếp sinh việc mà không có hộp`); })();
    }
  });
  check('N367 · Bước tiếp sang lớp khác: hộp = việc thật (Lộ trình mới ngay, hẹn tuần, HV Tạm dừng; Học tiếp ngay); "Chỉ lưu" không sinh việc', () => {
    const khac = classId('MB FT 102');
    const cy = one(`SELECT c.id, c.student_id sid, e.class_id lop FROM learning_cycles c JOIN enrollments e ON e.student_id = c.student_id AND e.status = 'active' JOIN students s ON s.id = c.student_id AND s.archived_at IS NULL AND s.status = 'active'
      WHERE c.status = 'active' AND c.route IS NOT NULL AND c.buoc_tiep IS NULL AND e.class_id = ? AND NOT EXISTS (SELECT 1 FROM lenh_chuyen_lop x WHERE x.student_id = s.id AND x.trang_thai = 'cho') ORDER BY c.id LIMIT 1`, L);
    const mo = () => {
      conn.prepare('UPDATE learning_cycles SET thi_that_l = 6, thi_that_r = 6, thi_that_w = 6, thi_that_s = 6, outcome_score = 6, thi_that_ngay = ?, exam_date = ? WHERE id = ?').run(addDays(TODAY, -1), addDays(TODAY, -1), cy.id);
      conn.prepare("UPDATE enrollments SET started_at = ? WHERE student_id = ? AND status = 'active'").run(addDays(TODAY, -60), cy.sid); xoaNho();
    };
    const lam = (o: any) => { const m = maxViec(), truoc = viecThat(cy.sid, L); bt.chonBuocTiep(P.mbManager, cy.id, { lopMoiId: khac, ...o }); xoaNho(); return [...conMoi(m), ...moiSo(truoc, viecThat(cy.sid, L))]; };
    const xem = (o: any = {}) => { xoaNho(); const v = bt.xemTruocLoTrinhMoi(P.mbManager, cy.id, { lopMoiId: khac, ...o }).viec; xoaNho(); return v; };
    const hen = dm.tuanChonDuoc(TODAY)[0], m0 = maxViec();
    /* N559 (30/12): Lộ trình mới sang lớp khác thêm việc GVCN lớp mới. */
    const GN = 'Nhận thông tin', NGAY = ['Bàn giao', GN], HEN = [...BA, GN];
    /* Bàn giao có hai vai một dòng ("GVCN X, GV bộ môn"): so người chính. */
    const so = (ai: string, x: any[], that: V[], mong: string[]) => {
      assert(JSON.stringify([...new Set(x.map((v) => v.viec))]) === JSON.stringify([...new Set(mong)]), `${ai}: ${JSON.stringify(x)}`);
      assert(xep(phang(x)) === xep(that), `${ai}: xem ${JSON.stringify(x)} ≠ thật ${xep(that)}`);
    };
    thu(() => { mo(); so('mới · ngay', xem(), lam({ chon: 'lo_trinh_moi' }), NGAY); })();
    thu(() => { mo(); so('mới · hẹn', xem({ batDau: hen }), lam({ chon: 'lo_trinh_moi', batDau: hen }), HEN); })();
    thu(() => { mo(); assert(!lam({ chon: 'lo_trinh_moi', batDau: hen, taoViec: false }).length, 'mới · hẹn · Chỉ lưu vẫn sinh việc'); })();
    thu(() => { mo(); assert(!lam({ chon: 'lo_trinh_moi', taoViec: false }).length, 'mới · ngay · Chỉ lưu vẫn sinh việc'); })();
    for (const chon of ['tam_dung', 'ket_thuc']) for (const batDau of [undefined, hen]) thu(() => {
      mo(); bt.chonBuocTiep(P.mbManager, cy.id, { chon }); so(`đổi từ ${chon} · ${batDau ?? 'ngay'}`, xem({ batDau }), lam({ chon: 'lo_trinh_moi', batDau }), batDau ? HEN : NGAY);
    })();
    thu(() => {   // HV đã Kết thúc học (không qua Bước tiếp): đi đường Học lại
      mo(); thaiHv.doiTrangThai(P.mbManager, cy.sid, { status: 'finished', date: TODAY }); const x = xem(); assert(x.length >= 1, 'hộp rỗng'); so('đã nghỉ', x, lam({ chon: 'lo_trinh_moi' }), x.map((v: any) => v.viec));
    })();
    const ht = () => { const v = bt.viecHocTiepLopKhac(P.mbManager, cy.sid, khac); xoaNho(); return v; };
    thu(() => { mo(); so('học tiếp · ngay', ht(), lam({ chon: 'hoc_tiep' }), ['Bàn giao']); })();
    thu(() => { mo(); assert(!lam({ chon: 'hoc_tiep', taoViec: false }).length, 'học tiếp · Chỉ lưu vẫn sinh việc'); })();
    /* N543: hẹn tuần ra quyết định chuyển lớp, giao việc ngay lúc lưu. */
    thu(() => { mo(); const x = bt.viecSeGiaoBuocTiep(P.mbManager, cy.id, 'hoc_tiep', { tuan: hen, lop: khac }); xoaNho(); assert(x.length >= 2, JSON.stringify(x)); so('học tiếp · hẹn', x, lam({ chon: 'hoc_tiep', batDau: hen }), x.map((v: any) => v.viec)); })();
    for (const st of ['inactive', 'finished']) thu(() => { mo(); thaiHv.doiTrangThai(P.mbManager, cy.sid, { status: st, date: TODAY }); xoaNho(); so(`học tiếp · ${st}`, ht(), lam({ chon: 'hoc_tiep' }), ['Bàn giao']); })();
    /* Sửa tại chỗ lựa chọn ĐÃ LƯU (ô Lớp / Bắt đầu): hộp lúc đó = việc thật sau khi sửa; "Chỉ lưu" thì không. */
    const khac2 = one("SELECT id FROM classes WHERE branch_id = (SELECT branch_id FROM classes WHERE id = ?1) AND is_fast_track = 1 AND status = 'active' AND id NOT IN (?1, ?2) ORDER BY id LIMIT 1", L, khac).id as number;
    const hen2 = dm.tuanChonDuoc(TODAY)[1];
    const giu = { lopMoiId: undefined, taoViec: false };
    /* Sửa = huỷ lịch cũ (gỡ việc của nó) rồi giao lại → so với MỌI việc còn mở sau khi lưu; "Chỉ lưu" thì không còn việc nào. */
    const conMo = (): V[] => conMoi(m0, `AND t.progress NOT IN ('done', 'stopped')`);   // việc GVCN đổi tại chỗ, không sinh lại
    const suaLai = (o: any) => { bt.chonBuocTiep(P.mbManager, cy.id, { lopMoiId: khac, sua: true, ...o }); xoaNho(); return [...conMo(), ...viecThat(cy.sid, L).values()]; };
    for (const [ai, dau, sua, mong] of [
      ['giữ lớp · hẹn → lớp khác', { ...giu, batDau: hen }, { batDau: hen }, HEN], ['giữ lớp · ngay → lớp khác', giu, {}, NGAY],
      ['lớp khác · hẹn → lớp thứ ba', { batDau: hen }, { lopMoiId: khac2, batDau: hen }, HEN], ['lớp khác · hẹn → tuần sau nữa', { batDau: hen }, { batDau: hen2 }, HEN],
      ['lớp khác · hẹn → ngay', { batDau: hen }, {}, NGAY],
    ] as [string, any, any, string[]][]) for (const giao of [true, false]) thu(() => {
      mo(); bt.chonBuocTiep(P.mbManager, cy.id, { chon: 'lo_trinh_moi', lopMoiId: khac, ...dau }); xoaNho();
      assert(bt.trangThaiBuocTiep(P.mbManager, cy.id)!.chiTiet!.suaDuoc, `${ai}: không sửa tại chỗ được`);
      const x = xem(sua), that = suaLai({ chon: 'lo_trinh_moi', ...sua, ...(giao ? {} : { taoViec: false }) });
      if (giao) so(`sửa · ${ai}`, x, that, mong); else assert(!that.length, `sửa · ${ai} · Chỉ lưu: ${JSON.stringify(that)}`);
    })();
    for (const [ai, dau] of [['ngay', { lopMoiId: undefined }], ['hẹn lớp khác', { batDau: hen }]] as [string, any][]) for (const giao of [true, false]) thu(() => {
      mo(); bt.chonBuocTiep(P.mbManager, cy.id, { chon: 'hoc_tiep', lopMoiId: khac, ...dau }); xoaNho();
      const x = ht(), that = suaLai({ chon: 'hoc_tiep', ...(giao ? {} : { taoViec: false }) });
      if (giao) so(`sửa học tiếp · ${ai}`, x, that, ['Bàn giao']); else assert(!that.length, `sửa học tiếp · ${ai} · Chỉ lưu: ${JSON.stringify(that)}`);
    })();
  });
  check('N367 · Cuối khoá, Chốt cả lớp: hộp = việc thật (nhiều lớp đến, nhiều tuần, HV không TVV, Ngay hôm nay, việc đang mở); "Chỉ chốt" không sinh việc', () => {
    const lop = classId('MB BE 03');
    const kh0 = tr.transitionPlan(P.mbManager, lop), T = dm.tuanChonDuoc(TODAY) as string[];
    const be = kh0.candidates.filter((c: any) => c.programmeCode === 'BE'), ft = kh0.candidates.filter((c: any) => c.ft);
    const sids = kh0.students.filter((s: any) => !s.lenh).map((s: any) => s.id) as number[];
    assert(sids.length >= 3 && be.length >= 1 && ft.length >= 1, `dữ liệu mẫu: ${sids.length} HV, ${be.length} lớp BE, ${ft.length} lớp FT`);
    type D = { sid: number; huong: string; lop: any; tuan: string };
    const chuanBi = () => { conn.prepare(`UPDATE enrollments SET started_at = ? WHERE class_id = ? AND status = 'active'`).run(addDays(TODAY, -60), lop); xoaNho(); };
    const chot = (ds: D[], banGiao?: boolean) => {
      xoaNho();
      const r = dao.chotCaLop(P.mbManager, lop, { dongs: ds.map((d) => ({ studentId: d.sid, huong: d.huong, toClassId: d.lop?.id ?? null, tuan: d.tuan, lyDo: 'Thử', mucTieu: d.huong === 'fast_track' ? 6.5 : null, ...(d.huong === 'bao_luu' ? { ngayXemLai: T[3] } : {}), ...(banGiao === false ? { banGiao } : {}) })) });
      assert(r.ok.length === ds.length, JSON.stringify(r.failed)); xoaNho();
    };
    /* Theo việc, không theo HV: mỗi (việc, người, hạn) một lần. */
    const bo = (v: V[]) => JSON.stringify([...new Set(v.map((x) => [x.viec, x.nguoi, x.han].join('|')))].sort());
    const thu1 = (ai: string, ds: D[], mong: string[], truocDo?: () => void) => thu(() => {
      chuanBi(); truocDo?.(); xoaNho();
      const kh = tr.transitionPlan(P.mbManager, lop), lopMoi = new Map(kh.candidates.map((c: any) => [c.id, c]));
      const xem = dm.viecChotLop(kh.nguonGiao, ds.map((d) => ({ sid: d.sid, huong: d.huong, tuan: d.tuan, lop: d.lop ? lopMoi.get(d.lop.id) : null })), TODAY) as any[];
      const truoc = new Map(ds.map((d) => [d.sid, viecThat(d.sid, lop)]));
      chot(ds);
      /* Bàn giao: mỗi người một việc cho cả lượt, hạn sớm nhất trong các HV của lượt (không tính HV chuyển trước đó — Đợt 25b Q1). */
      const moiThat = ds.flatMap((d) => moiSo(truoc.get(d.sid)!, viecThat(d.sid, lop)));
      const that = moiThat.map((v) => (v.viec !== 'Bàn giao' ? v : { ...v, han: moiThat.filter((x) => x.viec === v.viec && x.nguoi === v.nguoi).map((x) => x.han).sort()[0] }));
      const phangXem = phang(xem);
      assert(bo(phangXem) === bo(that), `${ai}: xem ${bo(phangXem)} ≠ thật ${bo(that)}`);
      assert(JSON.stringify([...new Set(xem.map((v) => v.viec))]) === JSON.stringify(mong), `${ai}: ${JSON.stringify(xem)}`);
    })();
    const [a, b, c] = sids;
    const D1 = (sid: number, huong: string, l: any, tuan: string): D => ({ sid, huong, lop: l, tuan });
    thu1('một lớp đến', sids.map((s) => D1(s, 'hoc_lai', be[0], T[0])), BA);
    thu1('hai lớp đến, hai tuần', [D1(a, 'hoc_lai', be[0], T[1]), D1(b, 'fast_track', ft[0], T[0]), D1(c, 'fast_track', ft[0], T[2])], BA);
    thu1('HV không TVV', [D1(a, 'hoc_lai', be[0], T[0]), D1(b, 'hoc_lai', be[0], T[0])], BA, () => conn.prepare('UPDATE students SET consultant_user_id = NULL WHERE id IN (?, ?)').run(a, b));
    thu1('hai Lead TVV, hai BPXL: chia lần lượt', [D1(a, 'hoc_lai', be[0], T[0]), D1(b, 'fast_track', ft[0], T[1]), D1(c, 'fast_track', ft[0], T[2])], BA, () => {
      const cn = one('SELECT branch_id b FROM classes WHERE id = ?', lop).b, them = all(`SELECT u.id FROM users u WHERE u.status = 'active' AND u.deleted_at IS NULL AND NOT EXISTS (SELECT 1 FROM user_roles r WHERE r.user_id = u.id AND r.branch_id = ?) LIMIT 4`, cn).map((r) => r.id);
      assert(them.length === 4, 'thiếu người');
      them.forEach((u, i) => conn.prepare(`INSERT INTO user_roles (user_id, role_id, branch_id, status, created_at) SELECT ?, id, ?, 'active', '2099-01-01T00:00:00Z' FROM roles WHERE key = ?`).run(u, cn, i < 2 ? 'lead_consultant' : 'scheduler'));
      conn.prepare('UPDATE students SET consultant_user_id = NULL WHERE id IN (?, ?, ?)').run(a, b, c);
      conn.prepare('DELETE FROM lop_xep_lich WHERE class_id IN (?, ?)').run(be[0].id, ft[0].id);
      conn.prepare("UPDATE viec_nhan_tin SET trang_thai = 'xong' WHERE trang_thai = 'mo'").run();
    });
    thu1('Ngay hôm nay', [D1(a, 'hoc_lai', be[0], TODAY)], ['Bàn giao']);
    thu1('không chuyển lớp', [D1(a, 'bao_luu', null, T[0])], []);
    thu1('đã có việc đang mở của lớp đến', [D1(b, 'hoc_lai', be[0], T[2])], BA, () => chot([D1(a, 'hoc_lai', be[0], T[1])]));
    /* GVCN đã xác nhận phiếu cũ nhưng GV bộ môn chưa ghi: HV mới vẫn theo hạn của mình ở cả hai (Đợt 25b Q1). */
    thu1('phiếu cũ còn thiếu môn', [D1(b, 'hoc_lai', be[0], T[2])], BA, () => { chot([D1(a, 'hoc_lai', be[0], T[1])]);
      conn.prepare("UPDATE lenh_chuyen_lop SET xac_nhan_luc = ?1, xac_nhan_boi = ?2, han_gvcn = ?4, han_gvbm = ?4 WHERE student_id = ?3 AND trang_thai = 'cho'").run('2099-01-01', P.mbManager.userId, a, addDays(TODAY, -15)); });
    thu1('vào lớp đúng tuần chuyển', [D1(a, 'hoc_lai', be[0], T[0])], [], () => conn.prepare("UPDATE enrollments SET started_at = ? WHERE student_id = ? AND status = 'active'").run(T[0], a));
    thu(() => {
      chuanBi(); const truoc = new Map([a, b].map((s) => [s, viecThat(s, lop)])), m = maxViec();
      chot([D1(a, 'hoc_lai', be[0], T[0]), D1(b, 'fast_track', ft[0], TODAY)], false);
      assert(maxViec() === m && [a, b].every((s) => !moiSo(truoc.get(s)!, viecThat(s, lop)).length), 'Chỉ chốt vẫn sinh việc');
    })();
    thu(() => { const g = loadPrincipal(one("SELECT user_id u FROM teacher_assignments WHERE class_id = ? AND is_core = 1 AND status = 'active'", lop).u); assert(tr.transitionPlan(g, lop).nguonGiao === null, 'GVCN không chốt được mà nhận nguồn giao việc'); })();
  });
}
