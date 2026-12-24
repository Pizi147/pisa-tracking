/**
 * N271 (chủ SP 18/12) — Case khi SOS còn tạm: b quyền sửa · d người phụ trách theo lớp đang học (+ migrate prN271) · e Head đổi người · f hết SOS khi tạm
 * (có PA giữ, không PA vào Thùng rác) · g nhận xét MT mới vào Case cũ chưa mô tả · h không Hoàn thành Case tạm. Mỗi ca trong giao dịch rồi cuộn lại (`thu`).
 */
import type { YThucTestKit } from './yThuc.tests.ts';
import { tieuChiThu } from '../seed/tieuChiThu.ts';
import { emailThu } from '../seed/emailThu.ts';

export async function runPrN271Tests(t: YThucTestKit) {
  const { check, assert, conn, P, classId } = t;
  const attempts: any = await import('../fasttrack/attempts.ts');
  const skillSchedule: any = await import('../fasttrack/skillSchedule.ts');
  const cases: any = await import('../cases/cases.ts');
  const owner: any = await import('../cases/owner.ts');
  const intake: any = await import('../classes/intake.ts');
  const week: any = await import('../platform/week.ts');
  const dm: any = await import('../../../shared/domain/index.ts');
  const { migratePrN271, KHOA_PR_N271 } = await import('../migrate/prN271.ts');
  const { khoiPhucRac } = await import('../platform/khoiPhucRac.ts');
  const classes: any = await import('../classes/classes.ts');
  const phanCong: any = await import('../classes/phanCongGv.ts');
  const htcn: any = await import('../classes/hoanTacChuyenNgay.ts');
  const lenh: any = await import('../classes/lenhChuyen.ts');
  const llt: any = await import('../classes/luatLoTrinh.ts');
  const { demoToday } = await import('../demoConfig.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  console.log('\nN271 · Case khi SOS còn tạm');

  const thu = <T>(fn: () => T): T => {
    conn.exec('BEGIN IMMEDIATE');
    try { xoaNho(); return fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); }
  };
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const one = (sql: string, ...a: unknown[]) => all(sql, ...a)[0];
  const loiCua = (fn: () => unknown): any => { try { fn(); return null; } catch (e) { return e; } };
  const luc = () => new Date().toISOString();

  const lop = classId('MB FT 101');
  const QL = P.mbManager;
  const pc = all(`SELECT user_id, skill, is_core FROM teacher_assignments WHERE class_id = ? AND status = 'active'`, lop);
  const gvL = pc.find((r) => r.skill === 'listening')?.user_id as number;
  const gvcn = pc.find((r) => r.is_core === 1)?.user_id as number;
  const gvKhacL = pc.find((r) => r.user_id !== gvL && !r.is_core)?.user_id as number;
  const pCua = (uid: number) => Object.values(P).find((x: any) => x?.userId === uid) as any;
  week.ensurePeriod('2026-11-16');
  const W = week.ensurePeriod('2026-11-02').id as number, W1 = week.ensurePeriod('2026-11-09').id as number;
  const TRONG = '2026-11-04', BU = '2026-11-11';

  const sid = (intake.commitIntake(P.admin, { classId: lop, rows: [{ fullName: 'N271 HV', target: 7, email: emailThu(), dob: '2010-01-01' }],
    idempotencyKey: 'n271-hv' }).studentIds[0]) as number;
  const ds = all(`SELECT id FROM assessment_attempts WHERE student_id = ? AND kind = 'mock' ORDER BY attempt_no`, sid).map((r) => r.id as number);
  const luot = ds[ds.length - 1], truoc = ds[ds.length - 2];

  /** Lượt sạch (cùng cách prOv13a): tuần W (W1 khi `luotSau` — giữ Case / điểm lượt trước), kỳ vọng 6.5. */
  const dung = (aid: number, luotSau = false) => {
    skillSchedule.ensureSkillRows(aid);
    const a = one('SELECT * FROM assessment_attempts WHERE id = ?', aid);
    for (const sql of ['DELETE FROM assessment_scores WHERE attempt_id = ?', 'DELETE FROM skill_move_requests WHERE attempt_id = ?',
      'DELETE FROM attempt_skill_skips WHERE attempt_id = ?', 'DELETE FROM sos_coordination_actions WHERE attempt_id = ?']) conn.prepare(sql).run(aid);
    if (!luotSau) {
      conn.prepare(`UPDATE sos_cases SET status = 'done', dedup_key = NULL WHERE student_id = ?`).run(a.student_id);
      conn.prepare('DELETE FROM assessment_scores WHERE attempt_id IN (SELECT id FROM assessment_attempts WHERE student_id = ? AND id != ?)').run(a.student_id, aid);
      conn.prepare('DELETE FROM case_signals WHERE student_id = ?').run(a.student_id);
    }
    conn.prepare('UPDATE learning_cycles SET exam_date = NULL, exam_period_id = NULL, exam_month = NULL WHERE id = ?').run(a.cycle_id);
    const tuan = luotSau ? W1 : W;
    conn.prepare(`UPDATE attempt_skills SET planned_period_id = ?, sit_status = 'scheduled', required = 1, absence_move_count = 0, huy_vang = 0,
      absent_from_no_show = 0, deadline_override = NULL WHERE attempt_id = ?`).run(tuan, aid);
    conn.prepare(`UPDATE assessment_attempts SET status = 'planned', lich_su = 0, planned_period_id = ?, deadline_override = NULL, target_at_attempt = ? WHERE id = ?`)
      .run(tuan, 6.5 + dm.expectationDelta(a.attempt_no, attempts.routeCuaLuot(a)), aid);
    conn.prepare(`UPDATE attempt_skills SET planned_period_id = NULL WHERE planned_period_id = ? AND attempt_id != ?`).run(tuan, aid);
    xoaNho();
  };
  const NX = (s: string) => `Nhận xét ${s}: làm chậm, sai dạng bài quen thuộc.`;
  const diem = (aid: number, s: string, band: number, o: { nx?: string | null; today?: string } = {}) => {
    const nx = o.nx === undefined ? NX(s) : o.nx;
    attempts.saveScore(QL, aid, s, { ...(s === 'listening' || s === 'reading' ? { band } : { criteria: tieuChiThu(band) }), ...(nx ? { nhanXet: nx } : {}) }, o.today ?? TRONG);
    xoaNho();
  };
  const caseKn = (kn: string) => one(`SELECT * FROM sos_cases WHERE student_id = ? AND topic = ? AND status != 'done' ORDER BY id DESC`, sid, kn) ?? null;
  const tamL = () => { dung(luot); diem(luot, 'listening', 5); const c = caseKn('listening'); assert(c?.tam === 1, `phải có Case tạm L: ${JSON.stringify(c)}`); return c; };
  const themPa = (caseId: number) => conn.prepare(`INSERT INTO case_interventions (case_id, kind, description, status, preset, created_at) VALUES (?, 'tutor', 'Kèm 1-1', 'started', 0, ?)`)
    .run(caseId, luc());
  const racCua = (caseId: number) => one(`SELECT * FROM thung_rac WHERE loai = 'case' AND doi_tuong_id = ? ORDER BY id DESC`, caseId);

  check('N271-0 · tiền đề: lớp có GV L, GVCN, GV khác; HV mới có hai lượt', () => {
    assert(!!gvL && !!gvcn && !!gvKhacL && ds.length >= 2, `gvL ${gvL} · gvcn ${gvcn} · khác ${gvKhacL} · lượt ${ds.length}`);
  });

  check('N271-b · Case tạm: GV L + người phụ trách + QL sửa được; người báo / GV khác kỹ năng 403', () => thu(() => {
    const c = tamL();
    conn.prepare('UPDATE sos_cases SET reported_by = ? WHERE id = ?').run(gvKhacL, c.id);
    xoaNho();
    const khac = pCua(gvKhacL);
    assert(loiCua(() => cases.suaCase(khac, c.id, { title: 'Thử sửa' }))?.status === 403, 'người báo không dạy L → 403');
    if (gvcn !== gvL) assert(loiCua(() => cases.suaCase(pCua(gvcn), c.id, { title: 'Thử sửa' }))?.status === 403, 'GVCN không dạy L → 403');
    for (const who of [pCua(gvL), QL]) assert(!loiCua(() => cases.suaCase(who, c.id, { title: `Sửa bởi ${who.userId}` })), `sửa được: ${who.userId}`);
  }));

  check('N271-h · Case tạm: Hoàn thành → 400, canClose false', () => thu(() => {
    const c = tamL();
    const e = loiCua(() => cases.closeCaseOutcome(QL, c.id, { outcome: 'much_better', note: '' }));
    assert(e?.status === 400 && /Chờ chốt SOS/.test(e.message), `phải 400: ${e?.status} ${e?.message}`);
    assert(cases.caseDetail(QL, c.id).viewer.canClose === false, 'canClose phải false');
  }));

  check('N271-e · Head đổi người phụ trách Case tạm (không chuông); đổi lại = Hoàn tác', () => thu(() => {
    const c = tamL();
    /* Lớp mẫu: GV L cũng là GVCN — thêm một GV L thứ hai cho có người để đổi. */
    conn.prepare(`INSERT INTO teacher_assignments (user_id, class_id, skill, is_core, effective_from, status, created_at) VALUES (?, ?, 'listening', 0, '2026-01-01', 'active', ?)`)
      .run(gvKhacL, lop, luc());
    xoaNho();
    const r = owner.doiChuCua(QL, c.id);
    const u = r.ungVien.find((x: any) => x.id !== c.owner_user_id);
    assert(r.duoc && !!u, `phải đổi được: ${JSON.stringify(r)} · ứng viên ${JSON.stringify(owner.ungVienChuCase(c.id))} · quyền ${owner.duocDoiChuCase(QL, c.id)} · chủ ${c.owner_user_id}`);
    owner.doiChuCase(QL, c.id, { ownerId: u.id, ownerCu: c.owner_user_id });
    assert(caseKn('listening').owner_user_id === u.id, 'đã đổi');
    assert(!one('SELECT 1 x FROM notifications WHERE dedup_key = ?', `case_giao:${c.id}`), 'Case tạm không chuông');
    owner.doiChuCase(QL, c.id, { ownerId: c.owner_user_id, ownerCu: u.id });
    assert(caseKn('listening').owner_user_id === c.owner_user_id, 'Hoàn tác về người cũ');
  }));

  check('N271-d · người phụ trách Case tạm theo GV L lớp đang học: đổi phân công gán lại (lịch sử); migrate một lần', () => thu(() => {
    const c = tamL();
    assert(c.owner_user_id === gvL, `Case tạm mới → GV L: ${c.owner_user_id}`);
    conn.prepare('UPDATE sos_cases SET owner_user_id = ? WHERE id = ?').run(gvKhacL, c.id);
    owner.ganChuCaseThieu({ classId: lop, actorId: QL.userId, luc: luc() });
    assert(caseKn('listening').owner_user_id === gvL, 'đổi phân công → về GV L');
    assert(!!one(`SELECT 1 x FROM sos_case_history WHERE case_id = ? AND field = 'owner_user_id' AND old_value = ? AND new_value = ?`, c.id, String(gvKhacL), String(gvL)), 'có lịch sử');
    conn.prepare('UPDATE sos_cases SET owner_user_id = ? WHERE id = ?').run(gvKhacL, c.id);
    conn.prepare('DELETE FROM demo_config WHERE key = ?').run(KHOA_PR_N271);
    const ap: string[] = [];
    migratePrN271(conn, ap);
    assert(caseKn('listening').owner_user_id === gvL && ap.some((x) => x.startsWith('N271')), `migrate gán lại: ${ap}`);
    conn.prepare('UPDATE sos_cases SET owner_user_id = ? WHERE id = ?').run(gvKhacL, c.id);
    const ap2: string[] = [];
    migratePrN271(conn, ap2);
    assert(!ap2.length && caseKn('listening').owner_user_id === gvKhacL, 'chạy lại (đã có khoá) không đổi');
  }));

  check('N271-d2 · đổi GV L của lớp → Case tạm sang GV mới; Hoàn tác phân công trả lại người cũ (E5)', () => thu(() => {
    const c = tamL();
    const slots = all(`SELECT user_id, skill, is_core FROM teacher_assignments WHERE class_id = ? AND status = 'active'`, lop)
      .filter((r) => r.skill !== 'listening').map((r) => ({ userId: r.user_id, skill: r.skill, isCore: r.is_core === 1 }))
      .concat([{ userId: gvKhacL, skill: 'listening', isCore: false }]);
    const v = classes.setClassTeachers(QL, lop, { slots, phienBan: classes.classTeachers(QL, lop).phienBan });
    xoaNho();
    assert(caseKn('listening').owner_user_id === gvKhacL, `đổi GV L → Case tạm sang GV mới: ${caseKn('listening').owner_user_id}`);
    phanCong.hoanTacLuu(QL, { lo: v.lo });
    xoaNho();
    assert(caseKn('listening').owner_user_id === c.owner_user_id, `Hoàn tác → người cũ: ${caseKn('listening').owner_user_id}`);
  }));

  check('N271-d3 · chuyển lớp ngay → Case tạm sang GV L lớp mới; Hoàn tác chuyển lớp trả lại người phụ trách cũ (K5)', () => thu(() => {
    const c = tamL();
    const den = classId('MB FT 102');
    const gvLDen = one(`SELECT user_id FROM teacher_assignments WHERE class_id = ? AND skill = 'listening' AND status = 'active'`, den)?.user_id;
    assert(!!gvLDen && gvLDen !== c.owner_user_id, `tiền đề: lớp đích có GV L khác: ${gvLDen}`);
    const homNay = demoToday();
    const enr = llt.lopHienTaiCua(sid);
    const dich = llt.lopDichHopLe(den, enr.class_id);
    const { boiCanh, huong } = llt.huongChuyenMotEm(enr, dich, homNay, llt.tuCuoiKhoaCua(enr, homNay, undefined));
    const ra = () => lenh.raLenh(QL, { lopNguonId: enr.class_id, boiCanh, tuanChung: homNay,
      dongs: [lenh.dongTuBody({ studentId: sid, huong, toClassId: dich.id, lyDo: 'N271 chuyển ngay', mucTieu: 6.5 })] });
    const r = htcn.chuyenNgayCoHoanTac(QL, sid, [enr.class_id, dich.id], ra, (x: any) => x.daChuyen.includes(sid));
    xoaNho();
    const sau = one('SELECT tam, owner_user_id FROM sos_cases WHERE id = ?', c.id);
    assert(sau?.tam === 1 && sau.owner_user_id === gvLDen, `chuyển → GV L lớp mới: ${JSON.stringify(sau)}`);
    htcn.hoanTacChuyenNgay(QL, sid, r.dao);
    xoaNho();
    assert(one('SELECT owner_user_id o FROM sos_cases WHERE id = ?', c.id)?.o === c.owner_user_id, 'Hoàn tác chuyển lớp → người phụ trách cũ');
  }));

  check('N271-f1 · hết SOS khi tạm, Case có PA → giữ Case thường + PA chạy, tên không còn [SOS]', () => thu(() => {
    const c = tamL();
    themPa(c.id);
    diem(luot, 'listening', 7);
    const sau = one('SELECT * FROM sos_cases WHERE id = ?', c.id);
    assert(sau && sau.tam === 0 && sau.status !== 'done' && sau.sos_level === null, `giữ Case thường: ${JSON.stringify(sau && { tam: sau.tam, st: sau.status, sos: sau.sos_level })}`);
    assert(one('SELECT status FROM case_interventions WHERE case_id = ?', c.id).status === 'started', 'PA chạy tiếp');
    assert(!/\[SOS/.test(cases.caseTitleOf(sau)), `tên: ${cases.caseTitleOf(sau)}`);
    assert(!racCua(c.id), 'không vào Thùng rác');
  }));

  const soCaseL = () => one(`SELECT COUNT(*) n FROM sos_cases WHERE student_id = ? AND topic = 'listening' AND status != 'done'`, sid).n;
  const daRut = (id: number, ten: string) => {
    const c = one('SELECT status, tam, dedup_key FROM sos_cases WHERE id = ?', id);
    assert(c?.status === 'done' && !racCua(id), `${ten}: Case ở lịch sử, không vào Thùng rác: ${JSON.stringify(c)}`);
    const v = cases.caseDetail(QL, id).trangThaiV4;
    assert(v.k === 'rut-sua-diem' && v.chu === 'Đã rút (sửa điểm)', `${ten}: ${JSON.stringify(v)}`);
  };
  check('N271-f2 → D25a-7a (N406 ④) · điểm lên đạt khi tạm: có Mô tả → lịch sử "Đã rút (sửa điểm)"; xuống lại → mở lại ĐÚNG Case, không Case thứ hai', () => thu(() => {
    const c = tamL();
    conn.prepare(`UPDATE case_issues SET created_by = ?, observation = 'GV ghi riêng' WHERE case_id = ?`).run(QL.userId, c.id);   // mô tả GV sửa riêng
    const tong = () => one('SELECT COUNT(*) n FROM sos_cases WHERE student_id = ?', sid).n as number;
    const truocN = tong();
    for (let lan = 1; lan <= 2; lan += 1) {
      diem(luot, 'listening', 7);
      daRut(c.id, `lần ${lan}`);
      assert(soCaseL() === 0, `lần ${lan}: hết Case mở`);
      diem(luot, 'listening', 5);
      const lai = caseKn('listening');
      assert(lai?.id === c.id && lai.tam === 1 && !lai.closed_at && !lai.outcome_note, `lần ${lan}: mở lại Case cũ: ${JSON.stringify(lai && { id: lai.id, tam: lai.tam })}`);
      assert(soCaseL() === 1 && tong() === truocN, `lần ${lan}: số Case không đổi: ${soCaseL()} · ${tong()}/${truocN}`);
      assert(one(`SELECT observation o FROM case_issues WHERE case_id = ? AND role = 'primary'`, c.id).o === 'GV ghi riêng', 'mô tả GV còn nguyên');
    }
  }));
  check('D25a-7b · Case tạm chưa có Mô tả → vẫn tự mất (Thùng rác), Khôi phục được', () => thu(() => {
    dung(luot);
    diem(luot, 'listening', 5, { nx: null });
    const c = caseKn('listening');
    assert(c?.tam === 1 && !one('SELECT 1 x FROM case_issues WHERE case_id = ?', c.id), 'tiền đề: Case tạm trống');
    diem(luot, 'listening', 7, { nx: null });
    assert(!one('SELECT 1 x FROM sos_cases WHERE id = ?', c.id), 'Case rời danh sách');
    const rac = racCua(c.id);
    assert(!!rac && !!one(`SELECT 1 x FROM audit_logs WHERE action = 'case.bo_tam' AND entity_id = ?`, c.id), 'Thùng rác + nhật ký case.bo_tam');
    xoaNho();
    khoiPhucRac(QL, rac.id);
    assert(!!one('SELECT 1 x FROM sos_cases WHERE id = ?', c.id), 'Khôi phục trả lại Case');
  }));
  check('D25a-7c · đã rút rồi lượt chốt dưới kỳ vọng → Case cũ mở lại thành Case thật, có hạn + PA quy chế', () => thu(() => {
    const c = tamL();
    diem(luot, 'listening', 7);
    daRut(c.id, 'rút');
    for (const s of ['reading', 'writing1', 'writing2', 'speaking']) diem(luot, s, 5.5);
    diem(luot, 'listening', 5);
    const lai = caseKn('listening');
    assert(lai?.id === c.id && lai.tam === 0 && !!lai.han_xac_nhan && soCaseL() === 1, `Case thật: ${JSON.stringify(lai && { id: lai.id, tam: lai.tam, han: lai.han_xac_nhan })}`);
    assert(one(`SELECT COUNT(*) n FROM case_interventions WHERE case_id = ? AND preset = 1 AND status = 'planned'`, c.id).n === 1, 'một PA quy chế chờ');
  }));
  check('D25a-7d · Head bấm Mở lại Case đã rút → Case thường, hoàn thành được; điểm xuống lại không sinh Case thứ hai', () => thu(() => {
    const c = tamL();
    diem(luot, 'listening', 7);
    cases.moLaiCase(QL, c.id);
    xoaNho();
    const m = one('SELECT status, tam, sos_level FROM sos_cases WHERE id = ?', c.id);
    assert(m.status !== 'done' && m.tam === 0 && m.sos_level === null && cases.caseDetail(QL, c.id).viewer.canClose, `Case thường: ${JSON.stringify(m)}`);
    diem(luot, 'listening', 5);
    assert(soCaseL() === 1 && caseKn('listening').id === c.id, `một Case: ${soCaseL()}`);
  }));

  check('N271-f3 · Overall đạt khi tạm, có PA → giữ Case thường', () => thu(() => {
    dung(luot);
    diem(luot, 'listening', 6);
    const c = caseKn('listening');
    assert(c?.tam === 1, 'Case tạm L');
    themPa(c.id);
    for (const s of ['reading', 'writing1', 'writing2', 'speaking']) diem(luot, s, 7);   // (6 + 7 + 7 + 7) / 4 ≥ 6.5
    const sau = one('SELECT * FROM sos_cases WHERE id = ?', c.id);
    assert(sau && sau.tam === 0 && sau.status !== 'done' && sau.sos_level === null, `có PA → giữ: ${JSON.stringify(sau && { tam: sau.tam, st: sau.status })}`);
  }));
  check('N271-f3b · D25a-7e · nhập dần từng kỹ năng, Overall đạt (không sửa điểm nào) → Case tạm theo nhận xét vào Thùng rác như N271 ⑤, không ghi "Đã rút (sửa điểm)"', () => thu(() => {
    dung(luot);
    diem(luot, 'listening', 6);
    const c = caseKn('listening');
    assert(c?.tam === 1 && !!one('SELECT 1 x FROM case_issues WHERE case_id = ?', c.id), 'tiền đề: Case tạm có Mô tả từ nhận xét');
    for (const s of ['reading', 'writing1', 'writing2', 'speaking']) diem(luot, s, 7);
    assert(!one('SELECT 1 x FROM sos_cases WHERE id = ?', c.id) && !!racCua(c.id), 'không sửa điểm → Thùng rác');
  }));

  check('N271-g · lượt mới còn tạm: nhận xét vào Case MT cũ chưa có mô tả; Case đã có mô tả giữ nguyên', () => thu(() => {
    dung(truoc);
    diem(truoc, 'listening', 5, { nx: null }); diem(truoc, 'speaking', 5.5, { nx: null });
    for (const s of ['reading', 'writing1', 'writing2']) diem(truoc, s, 7, { nx: null });
    const cL = caseKn('listening'), cS = caseKn('speaking');
    assert(cL?.tam === 0 && cS?.tam === 0, `lượt trước chốt → Case thật L, S: ${cL?.tam} ${cS?.tam}`);
    assert(!one('SELECT 1 x FROM case_issues WHERE case_id = ?', cL.id), 'Case L cũ chưa mô tả');
    conn.prepare(`INSERT INTO case_issues (case_id, role, taxonomy_code, taxonomy_version, skill, observation, created_by, created_at) VALUES (?, 'primary', ?, 1, 'speaking', 'GV ghi riêng', ?, ?)`)
      .run(cS.id, dm.issuesForTopic('speaking')[0].code, QL.userId, luc());
    dung(luot, true);
    diem(luot, 'listening', 5, { today: BU }); diem(luot, 'speaking', 5, { today: BU });
    assert(!attempts.resultOf(one('SELECT * FROM assessment_attempts WHERE id = ?', luot)).chot, 'lượt mới chưa chốt');
    const moTaL = one(`SELECT observation FROM case_issues WHERE case_id = ? AND role = 'primary'`, cL.id)?.observation;
    assert(moTaL === NX('listening'), `Case L cũ nhận nhận xét lượt mới: ${moTaL}`);
    assert(one('SELECT mo_ta_attempt_id m FROM sos_cases WHERE id = ?', cL.id).m === luot, 'mô tả theo ô lượt mới');
    assert(one(`SELECT observation FROM case_issues WHERE case_id = ? AND role = 'primary'`, cS.id).observation === 'GV ghi riêng', 'Case S đã có mô tả giữ');
  }));
}
