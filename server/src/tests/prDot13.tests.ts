/**
 * PHÉP KIỂM ĐỢT 13 (chủ SP 23/12, N362–N367). Ca ghi chạy trong giao dịch cuộn lại.
 * Việc 1 (N363): nội dung của lộ trình đã kết thúc — ai sửa được gì, và sửa thì không đụng gì tới lộ trình đang học.
 */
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

  check('N363 · thi thật của lộ trình cũ: GV, GVCN lớp đó, Head, QT nhập được; GV lớp khác 403; lộ trình đang học thì GV bộ môn vẫn 403', thu(() => {
    const a = lichSu(), nhap = (p: any, c: number) => ma(() => tt.datKetQuaThiThat(p, c, { ngayThi: addDays(TODAY, -1), l: 6, r: 6, w: 6, s: 6 }));
    for (const [ten, p] of [['GV bộ môn', P.subjectTeacher], ['GVCN', P.coreTeacher], ['Head', P.mbManager], ['QT', P.admin]] as const) assert(nhap(p, a.cycle_id) === 'ok', `${ten}: ${nhap(p, a.cycle_id)}`);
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
}
