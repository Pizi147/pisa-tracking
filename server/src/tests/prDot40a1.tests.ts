/**
 * Đợt 40a-1: trang Test, khối Thiếu điểm. Tệp chạy trên DB riêng, mỗi ca trong giao dịch cuộn lại; phần web soi hàm thuần và nguồn.
 */
import type { YThucTestKit } from './yThuc.tests.ts';

export async function runPrDot40a1Tests(t: YThucTestKit) {
  const { check, checkAsync, assert, conn, TODAY, P, addDays } = t as any;
  const { xoaNho }: any = await import('../platform/nguCanhRequest.ts');
  const { loadPrincipal, bangLop, laGvSpeaking } = await import('../permissions.ts');
  const week: any = await import('../platform/week.ts');
  const { createApp } = await import('../app.ts');
  const { createSession, SESSION_COOKIE } = await import('../auth.ts');
  const { noDiemKemTuan } = await import('../worklist/scoreDebt.ts');
  const cham: any = await import('../cham/canCham.ts');
  const td: any = await import('../cham/thieuDiem.ts');
  const att: any = await import('../fasttrack/attempts.ts');
  const d: any = await import('../../../shared/domain/index.ts');
  console.log('\nĐỢT 40a-1 — trang Test, Thiếu điểm');

  // ---------------------------------------------------------------- Việc 1: hàm gập
  const hv = (n: number, tu = 1) => Array.from({ length: n }, (_, i) => ({ id: tu + i, ten: `HV ${tu + i}` }));
  const dong = (x: any) => ({ classId: 1, lop: 'A', cn: 1, khung: 'ft', tuan: '2026-12-14', periodId: 10, bai: 'mock', dot: 'MT2', kn: 'listening', ct: 'FT',
    gvId: 1, gv: 'GV 1', chung: false, han: '2026-12-23', tong: 12, hv: [], ...x });
  const MAU = [
    dong({ kn: 'listening', hv: hv(3) }),
    dong({ kn: 'reading', gvId: 2, gv: 'GV 2', hv: hv(12) }),
    dong({ kn: 'speaking', gvId: null, gv: null, chung: true, hv: hv(2) }),
    dong({ classId: 2, lop: 'B', tuan: '2026-12-21', periodId: 11, kn: 'speaking', tong: 5, han: '2026-12-30', hv: hv(5, 50) }),
    dong({ classId: 2, lop: 'B', tuan: '2026-12-21', periodId: 11, gvId: 2, gv: 'GV 2', tong: 5, han: '2026-12-30', hv: hv(5, 50) }),
  ];
  check('D40a1-1 · gomThieuDiem: tổng và góc Theo lớp chỉ tính tuần trước, Speaking tuần này riêng cột, Speaking chung đếm một lần', () => {
    const g = d.gomThieuDiem(MAU, '2026-12-21');
    assert(g.hv === 12 && g.bai === 17, `tổng ${g.hv} HV, ${g.bai} bài`);
    assert(g.lop.length === 1 && g.lop[0].lop === 'A' && g.lop[0].so === 17, JSON.stringify(g.lop));
    const so = (x: any) => [x?.so, x?.chua, x?.nua, x?.nay].join();
    assert(so(g.gv.find((x: any) => x.gvId === 1)) === '3,0,3,5', `GV 1: ${so(g.gv.find((x: any) => x.gvId === 1))}`);
    assert(so(g.gv.find((x: any) => x.gvId === 2)) === '12,12,0,0', `GV 2: ${so(g.gv.find((x: any) => x.gvId === 2))}`);
    assert(g.gv.map((x: any) => x.ten).join('|') === 'GV 2|GV 1|Speaking chưa ai nhận' && g.gv[2].so === 2, g.gv.map((x: any) => x.ten).join('|'));
  });
  check('D40a1-1b · thứ tự: hạn gần trước rồi nhiều bài; "Chưa có GV" cuối cùng; một lượt một dòng dù GV giữ hai kỹ năng', () => {
    const g = d.gomThieuDiem([
      dong({ classId: 3, lop: 'C', han: '2026-12-20', gvId: null, gv: null, hv: hv(1) }), dong({ classId: 4, lop: 'D', hv: hv(1) }),
      dong({ classId: 5, lop: 'E', hv: hv(2) }), dong({ classId: 5, lop: 'E', kn: 'reading', hv: hv(3, 2) }), dong({ classId: 5, lop: 'E', kn: 'speaking', gvId: null, gv: null, chung: true, hv: hv(1) }),
    ], '2026-12-21');
    assert(g.lop.map((x: any) => x.lop).join() === 'C,E,D', g.lop.map((x: any) => x.lop).join());
    assert(g.gv.map((x: any) => x.ten).join('|') === 'GV 1|Speaking chưa ai nhận|Chưa có GV', g.gv.map((x: any) => x.ten).join('|'));
    const e = g.gv[0].luot.find((x: any) => x.lop === 'E');
    assert(g.gv[0].luot.length === 2 && e.kn.join() === 'listening,reading' && e.so === 5 && e.hv.length === 4, JSON.stringify(e));
    assert(g.lop[1].thieu[0].kn.join() === 'listening,reading' && g.lop[1].thieu[1].chung, JSON.stringify(g.lop[1].thieu));
  });

  // ---------------------------------------------------------------- Việc 2: đường Thiếu điểm và quyền
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const one = (sql: string, ...a: unknown[]) => all(sql, ...a)[0];
  const cn = (code: string) => one('SELECT id FROM branches WHERE code = ?', code).id as number;
  const MB = cn('MB'), CP = cn('CP'), NAY = week.mondayOf(TODAY) as string;
  const lopId = (code: string) => one('SELECT id FROM classes WHERE code = ?', code).id as number;
  const thu = (fn: () => void) => () => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const ma = (fn: () => unknown): number => { try { xoaNho(); fn(); return 200; } catch (e: any) { return e?.status ?? -1; } };
  const vai = (k: string) => loadPrincipal(one(`SELECT ur.user_id AS id FROM user_roles ur JOIN roles r ON r.id = ur.role_id JOIN users u ON u.id = ur.user_id AND u.status = 'active'
    WHERE r.key = ? AND ur.status = 'active' ORDER BY ur.id LIMIT 1`, k).id);
  const soO = (ds: any[], loc: (d: any) => boolean = () => true) => ds.filter(loc).reduce((n, d) => n + d.hv.length, 0);
  const token = new Map<number, string>(), may = createApp().listen(0);
  const goi = async (uid: number, url: string, method = 'GET', than?: object) => {
    if (!token.has(uid)) token.set(uid, createSession(uid));
    const r = await fetch(`http://127.0.0.1:${(may.address() as any).port}/api${url}`, { method, headers: { cookie: `${SESSION_COOKIE}=${token.get(uid)}`, 'content-type': 'application/json' },
      ...(than ? { body: JSON.stringify(than) } : {}) });
    return { ma: r.status, d: await r.json().catch(() => null) as any };
  };
  try {
    check('D40a1-2 · Head MB: số bài tuần trước = số ô noDiemKemTuan cùng lớp; tổng HV không nhỏ hơn số thiếu; có tên lớp, GV, tuần', thu(() => {
      const r = td.thieuDiem(P.mbManager, {}, TODAY), ql = td.lopXemThieuDiem(P.mbManager).ql;
      assert(ql.length && ql.every((id: number) => bangLop().get(id)!.branchId === MB) && !r.chiChuNhiem, 'phạm vi Head MB');
      const o = noDiemKemTuan(P.mbManager, TODAY, ql).filter((c) => c.tuanThi && c.tuanThi < NAY);
      assert(o.length > 0 && soO(r.ds, (d) => d.tuan < NAY) === o.length, `khối ${soO(r.ds, (d) => d.tuan < NAY)}, ô nợ ${o.length}`);
      for (const d of r.ds) assert(d.tong >= d.hv.length && d.periodId > 0 && d.lop && (d.gvId == null || d.gv) && d.dot && !d.dot.includes('|'), JSON.stringify(d));
      assert(r.ds.every((d: any) => d.tuan < NAY || d.kn === 'speaking'), 'L R W tuần này không trả');
    }));
    const LOP = lopId('MB FT 101');
    await checkAsync('D40a1-2b · quyền: GVCN gọi lớp khác 403, lớp mình 200 kèm kỹ năng người khác dạy; GV bộ môn, BPXL, CX, TVV 403 và coThieuDiem false', async () => {
      const cnhiem = P.coreTeacher, khac = lopId('MB FT 102');
      const a = await goi(cnhiem.userId, `/cham/thieu-diem?classId=${LOP}`), b = await goi(cnhiem.userId, `/cham/thieu-diem?classId=${khac}`), c = await goi(cnhiem.userId, '/cham/thieu-diem');
      assert(a.ma === 200 && a.d.chiChuNhiem && b.ma === 403, `lớp mình ${a.ma}, lớp khác ${b.ma}`);
      assert(a.d.ds.some((d: any) => d.gvId && d.gvId !== cnhiem.userId), 'không thấy kỹ năng người khác dạy');
      const cuaMinh = new Set(td.lopXemThieuDiem(cnhiem).chuNhiem);
      assert(c.ma === 200 && c.d.ds.length && c.d.ds.every((d: any) => cuaMinh.has(d.classId)), 'GVCN thấy lớp không chủ nhiệm');
      const period = week.ensurePeriod(TODAY).id;
      assert(cham.lichTest(cnhiem, period, null, TODAY).coThieuDiem && cham.lichTest(P.mbManager, period, null, TODAY).coThieuDiem, 'GVCN, Head phải có khối');
      for (const [ten, p] of [['GV bộ môn', P.subjectTeacher], ['BPXL', vai('scheduler')], ['CX', vai('cx')], ['TVV', vai('consultant')]] as const) {
        xoaNho();
        const chuNhiem = td.lopXemThieuDiem(p).chuNhiem;
        assert((await goi(p.userId, `/cham/thieu-diem?classId=${LOP}`)).ma === 403, `${ten}: gọi thẳng lớp không bị chặn`);
        if (ten !== 'GV bộ môn') assert(!chuNhiem.length && !cham.lichTest(p, period, null, TODAY).coThieuDiem && !(await goi(p.userId, '/cham/thieu-diem')).d.ds.length, `${ten}: còn thấy khối`);
      }
      const gvbm = loadPrincipal(one(`SELECT u.id FROM users u WHERE u.status = 'active' AND EXISTS (SELECT 1 FROM teacher_assignments a WHERE a.user_id = u.id AND a.status = 'active')
        AND NOT EXISTS (SELECT 1 FROM teacher_assignments a WHERE a.user_id = u.id AND a.is_core = 1) ORDER BY u.id LIMIT 1`).id);
      xoaNho();
      assert(!cham.lichTest(gvbm, period, null, TODAY).coThieuDiem && !(await goi(gvbm.userId, '/cham/thieu-diem')).d.ds.length, 'GV không chủ nhiệm lớp nào còn thấy khối');
      const cp = await goi(P.mbManager.userId, `/cham/thieu-diem?branchId=${CP}`);
      assert(cp.ma === 200 && !cp.d.ds.length && ma(() => td.thieuDiem(P.mbManager, { classId: lopId('CP FT 110') }, TODAY)) === 403, 'Head MB thấy lớp CP');
    });

    check('D40a1-3 · hai GV Speaking cùng chi nhánh, một ô S chung → một dòng, một bài', thu(() => {
      const s = (r: any) => r.ds.filter((d: any) => d.classId === LOP && d.kn === 'speaking' && d.tuan < NAY), truoc = s(td.thieuDiem(P.mbManager, {}, TODAY));
      assert(truoc.length && new Set(truoc.map((x: any) => x.tuan)).size === truoc.length, `bộ thử cần S chưa chấm ở MB FT 101, mỗi tuần một dòng: ${JSON.stringify(truoc)}`);
      conn.prepare("INSERT OR IGNORE INTO user_skills (user_id, skill) VALUES (?, 'speaking')").run(P.lrTeacher.userId); xoaNho();
      const gvS = all(`SELECT DISTINCT ur.user_id AS id FROM user_roles ur JOIN roles r ON r.id = ur.role_id AND r.key = 'teacher' WHERE ur.branch_id = ? AND ur.status = 'active'`, MB).filter((x) => laGvSpeaking(loadPrincipal(x.id), TODAY));
      assert(gvS.length >= 2, 'cần hai GV Speaking ở MB');
      const ds = s(td.thieuDiem(P.mbManager, {}, TODAY));
      assert(ds.every((x: any) => x.chung && x.gvId === null) && JSON.stringify(ds) === JSON.stringify(truoc), JSON.stringify(ds));
      const g = d.gomThieuDiem(ds, NAY).gv;
      assert(g.length === 1 && g[0].chung && g[0].so === soO(truoc), JSON.stringify(g));
    }));

    await checkAsync('D40a1-4 · Quản trị đổi chi nhánh MB → BC: lớp của Thiếu điểm và của Lịch Test cùng đổi, không còn lớp MB', async () => {
      const BC = cn('BC');
      for (const [b, kia] of [[MB, BC], [BC, MB]]) {
        const a = (await goi(P.admin.userId, `/cham/thieu-diem?branchId=${b}`)).d.ds, l = (await goi(P.admin.userId, `/cham/lich-test?branchId=${b}`)).d;
        assert(a.length && a.every((x: any) => x.cn === b) && [...l.lop, ...l.no].every((x: any) => bangLop().get(x.classId)!.branchId === b && bangLop().get(x.classId)!.branchId !== kia), `chi nhánh ${b}`);
      }
    });

    check('D40a1-4b · lọc TVV: cả số thiếu lẫn tổng HV chỉ còn HV của TVV đó; HV đã sang lớp khác mang mã lớp đang học', thu(() => {
      const r = td.thieuDiem(P.mbManager, {}, TODAY), h = r.ds.find((x: any) => x.tuan < NAY && x.hv.length)!.hv[0];
      const tvv = one('SELECT consultant_user_id AS id FROM students WHERE id = ?', h.id).id ?? vai('consultant').userId;
      conn.prepare('UPDATE students SET consultant_user_id = NULL WHERE consultant_user_id = ?').run(tvv);
      conn.prepare('UPDATE students SET consultant_user_id = ? WHERE id = ?').run(tvv, h.id); xoaNho();
      const l = td.thieuDiem(P.mbManager, { tvv }, TODAY).ds;
      assert(l.length && l.every((x: any) => x.tong === 1 && x.hv.length === 1 && x.hv[0].id === h.id), JSON.stringify(l.slice(0, 2)));
      const moi = lopId('MB FT 105');
      conn.prepare("UPDATE enrollments SET status = 'ended', ended_at = ? WHERE student_id = ? AND status = 'active'").run(TODAY, h.id);
      conn.prepare("INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?,?, 'active', ?, ?)").run(h.id, moi, TODAY, TODAY); xoaNho();
      const n = td.thieuDiem(P.mbManager, { tvv }, TODAY).ds.filter((x: any) => x.classId !== moi);
      assert(n.length && n.every((x: any) => x.hv[0].lopNay === 'MB FT 105'), JSON.stringify(n.slice(0, 1)));
    }));
    // ---------------------------------------------------------------- Việc 4: một trang cho mọi đường vào
    check('D40a1-5 · `den` = MB FT 101: cùng danh sách lớp như không có `den`, không lọc còn một lớp; `den` ngoài lớp tôi dạy → Mọi lớp', thu(() => {
      const period = week.ensurePeriod(TODAY).id, ma2 = (r: any) => r.lop.map((x: any) => `${x.key}:${x.conBai}`).join();
      const a = cham.lichTest(P.mbManager, period, null, TODAY), b = cham.lichTest(P.mbManager, period, null, TODAY, { den: LOP });
      assert(a.lop.length > 1 && ma2(a) === ma2(b) && a.no.length === b.no.length && b.lopDangLoc === null && Array.isArray(b.lopCuCua) && a.lopCuCua.length === 0, `${ma2(a)} | ${ma2(b)}`);
      const gv = P.lrTeacher, ngoai = [...bangLop()].find(([id, l]) => l.branchId === MB && l.isFastTrack && !gv.assignments.some((x: any) => x.classId === id))![0];
      assert(cham.lichTest(gv, period, null, TODAY, { den: ngoai }).phamVi === 'tat-ca', 'den ngoài lớp tôi dạy phải ra Mọi lớp');
      assert(cham.lichTest(gv, period, null, TODAY, { den: gv.assignments[0].classId, phamVi: 'cua-toi' }).phamVi === 'cua-toi', 'den trong lớp tôi dạy giữ phạm vi');
    }));
    check('D40a1-5b · HV thi S ở lớp cũ rồi sang lớp mới: vào lớp mới → `lopCuCua` có lớp cũ, lưới lớp cũ ghi `lopNay`', thu(() => {
      const o = noDiemKemTuan(P.mbManager, TODAY, [LOP]).find((c) => c.skill === 'speaking' && c.tuanThi && c.tuanThi <= TODAY)!, moi = lopId('MB FT 105');
      const hv1 = one('SELECT student_id AS id FROM assessment_attempts WHERE id = ?', o.attemptId).id, period = week.ensurePeriod(o.tuanThi!).id;
      conn.prepare("UPDATE enrollments SET status = 'ended', ended_at = ? WHERE student_id = ? AND status = 'active'").run(TODAY, hv1);
      conn.prepare("INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?,?, 'active', ?, ?)").run(hv1, moi, TODAY, TODAY); xoaNho();
      assert(cham.lichTest(P.mbManager, period, null, TODAY, { den: moi }).lopCuCua.includes(LOP), 'thiếu lớp cũ');
      assert(!cham.lichTest(P.mbManager, period, null, TODAY, { den: LOP }).lopCuCua.includes(LOP), 'lớp đang vào không phải lớp cũ');
      const luoi = cham.chamSheet(P.mbManager, LOP, { periodId: period }, TODAY).ft, h = luoi.rows.find((r: any) => r.studentId === hv1);
      assert(h?.lopNay === 'MB FT 105' && luoi.rows.some((r: any) => r.studentId !== hv1 && !r.lopNay), JSON.stringify(h?.lopNay));
      assert(att.hangLuoiFt(P.mbManager, h.attemptId, LOP, TODAY).lopNay === 'MB FT 105', 'hàng trả sau khi lưu mất "nay ở"');
      assert(luoi.gvCot.listening?.ten && !('speaking' in luoi.gvCot), JSON.stringify(luoi.gvCot));
    }));
    check('D40a1-5c · tuanDenLop: tuần cũ nhất còn ô của người xem; không còn → tuần này', thu(() => {
      const gv = P.lrTeacher, cuaGv = noDiemKemTuan(gv, TODAY, [LOP]).filter((c) => c.userId === gv.userId && c.tuanThi);
      assert(cham.tuanDenLop(gv, LOP, TODAY) === (cuaGv.map((c) => c.tuanThi!.slice(0, 10)).sort()[0] ?? NAY), `GV: ${cham.tuanDenLop(gv, LOP, TODAY)}`);
      const luot = all(`SELECT a.id FROM assessment_attempts a JOIN students s ON s.id = a.student_id AND s.archived_at IS NULL WHERE a.class_id = ? AND a.kind = 'mock' AND a.status != 'cancelled' AND a.o_cho_tu <= ? ORDER BY a.id LIMIT 2`, LOP, TODAY);
      const cac = noDiemKemTuan(P.mbManager, TODAY, [LOP]).filter((c) => c.tuanThi).map((c) => c.tuanThi!.slice(0, 10)).sort();
      assert(luot.length === 2 && cac.length && cham.tuanDenLop(P.mbManager, LOP, TODAY) === cac[0], `Head: ${cham.tuanDenLop(P.mbManager, LOP, TODAY)} / ${cac[0]}`);
      /* Chỉ để lại hai lượt còn nợ: tuần 31/08 và 07/09. */
      conn.prepare("UPDATE assessment_attempts SET status = 'cancelled' WHERE class_id = ? AND id NOT IN (?, ?)").run(LOP, luot[0].id, luot[1].id);
      luot.forEach((l, i) => {
        const w = ['2026-08-31', '2026-09-07'][i], id = week.ensurePeriod(w).id;
        conn.prepare('UPDATE attempt_skills SET planned_period_id = ? WHERE attempt_id = ? AND required = 1').run(id, l.id);
        conn.prepare('UPDATE assessment_attempts SET planned_period_id = ?, o_cho_tu = ? WHERE id = ?').run(id, w, l.id);
      }); xoaNho();
      assert(cham.tuanDenLop(P.mbManager, LOP, TODAY) === '2026-08-31', cham.tuanDenLop(P.mbManager, LOP, TODAY));
      assert(cham.tuanDenLop(P.mbManager, lopId('CP FT 110'), TODAY) === NAY, 'lớp ngoài phạm vi không lộ tuần');
    }));

    // ---------------------------------------------------------------- Việc 5: tuần mở sẵn
    await checkAsync('D40a1-6 · GV chỉ dạy L R: còn bài tuần trước → mở tuần trước; hết → tuần này; có `periodId` thì theo `periodId`', async () => {
      const TRUOC = addDays(NAY, -7), pid = week.ensurePeriod(TRUOC).id;
      const gv = all(`SELECT DISTINCT user_id AS id FROM teacher_assignments WHERE status = 'active' AND skill IN ('listening', 'reading')`).map((x) => loadPrincipal(x.id))
        .find((x: any) => cham.ngayMoTest(x, null, TODAY) < NAY && noDiemKemTuan(x, TODAY, x.assignments.map((y: any) => y.classId)).some((c) => c.userId === x.userId && c.tuanThi?.slice(0, 10) === TRUOC))!;
      assert(gv, 'bộ thử cần GV chỉ dạy L R W còn bài tuần trước');
      const tuan = async (q = '') => (await goi(gv.userId, `/cham/lich-test${q}`)).d.tuan.weekStart;
      const con = (await goi(gv.userId, `/cham/lich-test?periodId=${pid}`)).d.tongQuan.conPhaiCham as number;
      /* Đưa về đúng một ô: các ô khác của GV này ở tuần trước có điểm, ghi thẳng DB kiểm rồi trả lại. */
      const o = noDiemKemTuan(gv, TODAY, gv.assignments.map((x: any) => x.classId)).filter((c) => c.userId === gv.userId && c.tuanThi?.slice(0, 10) === TRUOC);
      assert(con === o.length && con > 0, `bộ thử: ${con} bài, ${o.length} ô`);
      assert(await tuan() === TRUOC, `còn bài: ${await tuan()}`);
      const dat = conn.prepare(`INSERT INTO assessment_scores (attempt_id, skill, band, entered_by, entered_at) VALUES (?,?,6,?,?) ON CONFLICT(attempt_id, skill) DO UPDATE SET band = 6`);
      const cu = o.map((c) => ({ c, d: one('SELECT band FROM assessment_scores WHERE attempt_id = ? AND skill = ?', c.attemptId, c.skill) }));
      const co = new Map(o.map((c) => [c.attemptId, one('SELECT o_cho_tu AS x FROM assessment_attempts WHERE id = ?', c.attemptId).x]));
      try {
        for (const c of o.slice(1)) dat.run(c.attemptId, c.skill, gv.userId, TODAY); xoaNho();
        assert(await tuan() === TRUOC, 'còn 1 ô: vẫn tuần trước');
        dat.run(o[0].attemptId, o[0].skill, gv.userId, TODAY); xoaNho();
        assert(await tuan() === NAY && await tuan(`?periodId=${pid}`) === TRUOC, `hết bài: ${await tuan()}`);
      } finally {
        for (const { c, d: x } of cu) if (x) conn.prepare('UPDATE assessment_scores SET band = ? WHERE attempt_id = ? AND skill = ?').run(x.band, c.attemptId, c.skill); else conn.prepare('DELETE FROM assessment_scores WHERE attempt_id = ? AND skill = ?').run(c.attemptId, c.skill);
        for (const [id, x] of co) conn.prepare('UPDATE assessment_attempts SET o_cho_tu = ? WHERE id = ?').run(x, id);
        xoaNho();
      }
    });
  } finally { may.close(); }
}
