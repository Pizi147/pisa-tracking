/**
 * PHÉP KIỂM ĐỢT 71f (nhóm 4 của lượt rà K1–K10): việc bị giấu, số không khớp ở Công việc, hộp Chọn người, hồ sơ GV, trang lớp. Mọi ca ghi chạy trong giao dịch cuộn lại.
 */
import { readFileSync } from 'node:fs';
import { emailThu } from '../seed/emailThu.ts';

export async function runPrDot71fTests(t: any) {
  const { check, assert, conn, P, TODAY, addDays, classId } = t;
  console.log('\nĐợt 71f · Công việc: việc bị giấu, số không khớp');
  const mw: any = await import('../worklist/mywork.ts'), mg: any = await import('../worklist/mgmttasks.ts'), gv: any = await import('../worklist/giaoViec.ts'), xem: any = await import('../worklist/xemViec.ts');
  const hs: any = await import('../giaoVien/hoSo.ts'), vte: any = await import('../classes/viecTheoEm.ts'), accounts: any = await import('../platform/accounts.ts');
  const intake: any = await import('../classes/intake.ts'), viol: any = await import('../yThuc/violations.ts'), xu: any = await import('../yThuc/xuLy.ts');
  const D: any = await import('../../../shared/domain/index.ts'), th: any = await import('../yThuc/tinhHinh.ts'), bph: any = await import('../yThuc/baoPhTvv.ts');
  const { loadPrincipal, can } = await import('../permissions.ts');
  const { PERMISSIONS } = await import('../../../shared/domain/index.ts');
  const { xoaNho, chayTrongRequest } = await import('../platform/nguCanhRequest.ts') as any;
  const one = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const thu = (fn: () => void) => () => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const doc = <T = any>(fn: () => T): T => { xoaNho(); try { return chayTrongRequest('GET', fn); } finally { xoaNho(); } };
  const ghi = <T = any>(fn: () => T): T => { xoaNho(); try { return fn(); } finally { xoaNho(); } };
  const bang = (co: unknown, can_: unknown, ten: string) => assert(JSON.stringify(co) === JSON.stringify(can_), `${ten}: có ${JSON.stringify(co)}, cần ${JSON.stringify(can_)}`);
  const lay = (id: number) => { xoaNho(); return loadPrincipal(id); };
  const cuaToi = (id: number): any => doc(() => { const p = lay(id); return mw.myWork(p, can(p, PERMISSIONS.WORK_VIEW, { anyScope: true }) ? {} : { chiNhom: mw.NHOM_VIEC_TVV }); });
  const tatCa = (id: number): any => doc(() => mw.myWork(lay(id), { nguoi: 'tat-ca' }));
  const nguoiVai = (k: string): number[] => all(`SELECT DISTINCT u.id FROM users u JOIN user_roles ur ON ur.user_id = u.id JOIN roles r ON r.id = ur.role_id
      WHERE u.status = 'active' AND u.deleted_at IS NULL AND ur.status = 'active' AND r.key = ? ORDER BY u.id`, k).map((r) => r.id);
  const head = P.mbManager.userId as number;
  const cn = one("SELECT id FROM branches WHERE code = 'MB'").id as number;
  const GV = nguoiVai('teacher').filter((u) => one('SELECT COUNT(DISTINCT role_id) n FROM user_roles WHERE user_id = ? AND status = \'active\'', u).n === 1);
  const nguoiMb = (k: string) => one(`SELECT ur.user_id id FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE r.key = ? AND ur.status = 'active' AND ur.branch_id = ? ORDER BY ur.user_id`, k, cn).id as number;
  let seq = 0;
  const em = (tvv = nguoiMb('consultant')) => {
    seq += 1;
    const ten = `D71f ${seq} ${Math.random().toString(36).slice(2, 6)}`;
    intake.commitIntake(P.admin, { classId: classId('MB FT 101'), rows: [{ fullName: ten, target: 7, email: emailThu(), dob: '2010-01-01' }], idempotencyKey: `d71f-${ten}` });
    const sid = one('SELECT id FROM students WHERE full_name = ?', ten).id as number;
    conn.prepare('UPDATE students SET consultant_user_id = ? WHERE id = ?').run(tvv, sid);
    xoaNho();
    return { sid, ten };
  };
  /** Việc Trao đổi với PH của TVV sau một lần xử lý. */
  const baoPh = (e = em()) => {
    const v = ghi(() => viol.recordViolation(P.subjectTeacher, { studentId: e.sid, category: 'homework', ten: 'Thiếu bài', occurredOn: addDays(TODAY, -1) }).violation.id as number);
    const mid = ghi(() => xu.xacNhanXuLy(P.coreTeacher, e.sid, { violationIds: [v], performedOn: TODAY, performerName: null, note: 'Nhờ TVV báo PH' }).id as number);
    return { ...e, bp: one('SELECT id FROM viec_bao_ph WHERE measure_id = ?', mid).id as number };
  };
  const viecTay = (p: any, o: any) => ghi(() => mg.createMgmtTask(p, { title: `Việc D71f ${++seq}`, due: addDays(TODAY, 3), ...o }).id as number);

  /** HV lớp BE / ELE có lệnh lên FT, đã có điểm MT0 → việc Xét kỳ vọng của Head. */
  const lenFt = () => {
    const x = one(`SELECT e.student_id sid, c.id lop, c.programme_code ct, e.id eid FROM enrollments e JOIN classes c ON c.id = e.class_id JOIN students s ON s.id = e.student_id
      WHERE e.status = 'active' AND c.status = 'active' AND c.programme_code IN ('BE', 'ELE', 'FOU') AND c.branch_id = ? AND s.archived_at IS NULL AND NOT EXISTS (SELECT 1 FROM lenh_chuyen_lop l WHERE l.student_id = s.id) ORDER BY e.id LIMIT 1`, cn);
    const cy = one("SELECT id FROM learning_cycles WHERE student_id = ? AND status = 'active'", x.sid).id;
    conn.prepare(`INSERT INTO lenh_chuyen_lop (student_id, lop_nguon_id, lop_dich_id, huong, boi_canh, tuan_bat_dau, nguoi_ra_lenh, ngay_ra_lenh, tao_luc) VALUES (?,?,?, 'fast_track', 'cuoi-khoa', ?, ?, ?, ?)`)
      .run(x.sid, x.lop, classId('MB FT 101'), addDays(TODAY, 28), head, TODAY, `${TODAY}T00:00:00Z`);
    conn.prepare("DELETE FROM assessment_attempts WHERE student_id = ? AND kind = 'mt0'").run(x.sid);
    const a = Number(conn.prepare("INSERT INTO assessment_attempts (student_id, class_id, cycle_id, attempt_no, kind, status, created_at) VALUES (?,?,?, 0, 'mt0', 'completed', ?)").run(x.sid, x.lop, cy, `${TODAY}T00:00:00Z`).lastInsertRowid);
    for (const k of ['listening', 'reading', 'writing', 'speaking']) conn.prepare('INSERT INTO assessment_scores (attempt_id, skill, band, entered_at) VALUES (?,?,3,?)').run(a, k, `${TODAY}T00:00:00Z`);
    xoaNho();
  };

  check('D71f-1 · TVV kiêm Admin thấy đủ việc TVV, như khi chỉ là TVV (danh sách, số ở menu)', thu(() => {
    const tvv = nguoiMb('consultant');
    baoPh();
    const truoc = cuaToi(tvv), khoa = (w: any) => w.items.filter((i: any) => i.mine).map((i: any) => i.key).sort();
    assert(khoa(truoc).some((k: string) => k.startsWith('bao-ph:')), 'mốc: TVV có việc Trao đổi với PH');
    conn.prepare(`INSERT INTO user_roles (user_id, role_id, branch_id, status, created_at) SELECT ?, id, ?, 'active', ? FROM roles WHERE key = 'office_admin'`).run(tvv, cn, `${TODAY}T00:00:00Z`);
    const sau = cuaToi(tvv), co = new Set(khoa(sau));
    bang(khoa(truoc).filter((k: string) => !co.has(k)), [], 'việc TVV mất đi khi thêm vai Admin');
    assert(sau.summary.viecQuaHan >= truoc.summary.viecQuaHan && sau.summary.viec >= truoc.summary.viec, 'số ở menu không tụt');
  }));

  check('D71f-2 · "Tất cả": việc con mà việc chính đã xong, đã dừng, tự giao, hoặc là việc máy đã xong thì vẫn hiện; việc chính còn ở danh sách thì không thêm dòng', thu(() => {
    const [a, b] = [nguoiMb('teacher'), nguoiMb('scheduler')], x = baoPh();
    const mo = viecTay(P.mbManager, { branchId: cn, assigneeUserId: a }), tu = viecTay(lay(a), { branchId: cn, assigneeUserId: a }), xong = viecTay(P.mbManager, { branchId: cn, assigneeUserId: a }), dung = viecTay(P.mbManager, { branchId: cn, assigneeUserId: a });
    const con = (cha: any, boi = P.admin) => viecTay(boi, { ...cha, assigneeUserId: b });
    const c = { mo: con({ parentTaskId: mo }), tu: con({ parentTaskId: tu }, lay(a)), xong: con({ parentTaskId: xong }), dung: con({ parentTaskId: dung }), ph: con({ chaLoai: 'bao_ph', chaId: x.bp }) };
    conn.prepare("UPDATE tasks SET progress = 'done' WHERE id = ?").run(xong); conn.prepare("UPDATE tasks SET progress = 'stopped' WHERE id = ?").run(dung);
    const thay = (nguoi: number) => { const k = new Set(tatCa(nguoi).items.map((i: any) => i.key)); return Object.fromEntries(Object.entries(c).map(([t2, id]) => [t2, k.has(`mgmt:${id}`)])); };
    bang(thay(P.admin.userId), { mo: false, tu: true, xong: true, dung: true, ph: false }, 'Quản trị, việc Trao đổi với PH còn mở');
    conn.prepare("UPDATE viec_bao_ph SET trang_thai = 'xong' WHERE id = ?").run(x.bp);
    bang(thay(head), { mo: false, tu: true, xong: true, dung: true, ph: true }, 'Head, việc Trao đổi với PH đã xong');
    assert(!tatCa(head).items.some((i: any) => i.key === `mgmt:${tu}`), 'việc tự giao của người khác vẫn không hiện (N226)');
    /* Người xem chính là người tự giao: việc chính ở ngay danh sách nên việc con không thêm dòng. */
    const cuaHead = viecTay(P.mbManager, { branchId: cn, assigneeUserId: head }), conHead = con({ parentTaskId: cuaHead }, P.mbManager);
    const co = (u: number) => { const k = new Set(tatCa(u).items.map((i: any) => i.key)); return [k.has(`mgmt:${cuaHead}`), k.has(`mgmt:${conHead}`)]; };
    bang([co(head), co(P.admin.userId)], [[true, false], [false, true]], 'Head tự giao rồi giao việc con');
  }));

  check('D71f-3 · GV đã thôi dạy lớp vẫn thấy Mô tả Case, Xác nhận Case, Xác nhận PA, Thêm PA của Case mình giữ (N140)', () => {
    const da: string[] = [];
    for (const nhom of ['ghi_nhan_xet', 'cause', 'xac_nhan_pa', 'no_plan']) for (const u of GV) {
      const it = cuaToi(u).items.find((i: any) => i.group === nhom && i.mine && i.caseId && one('SELECT owner_user_id o FROM sos_cases WHERE id = ?', i.caseId).o === u);
      if (!it) continue;
      thu(() => {
        const lop = all('SELECT DISTINCT class_id c FROM enrollments WHERE student_id = ? UNION SELECT a.class_id FROM sos_cases sc JOIN assessment_attempts a ON a.id = sc.attempt_id WHERE sc.id = ?', it.studentId, it.caseId).map((r) => r.c);
        for (const c of lop) conn.prepare('DELETE FROM teacher_assignments WHERE user_id = ? AND class_id = ?').run(u, c);
        assert(cuaToi(u).items.some((i: any) => i.key === it.key), `${nhom}: việc của Case mình giữ biến mất sau khi thôi dạy`);
      })();
      da.push(nhom); break;
    }
    assert(da.length >= 3 && da.includes('xac_nhan_pa'), `dữ liệu mẫu phải có việc để kiểm, có ${da}`);
  });

  check('D71f-4 · Hộp Chọn người: số của từng người bằng số khi mở người đó, mọi người xem × mọi người của dữ liệu mẫu', thu(() => {
    const [a, b] = [nguoiMb('teacher'), nguoiMb('scheduler')], x = baoPh();
    const mo = viecTay(P.mbManager, { branchId: cn, assigneeUserId: a }), tu = viecTay(lay(a), { branchId: cn, assigneeUserId: a });
    for (const [cha, boi] of [[{ parentTaskId: mo }, P.admin], [{ parentTaskId: tu }, lay(a)], [{ chaLoai: 'bao_ph', chaId: x.bp }, P.admin]] as const) viecTay(boi, { ...cha, assigneeUserId: b });
    lenFt();
    const lech: string[] = []; let cap = 0, kv = 0;
    for (const u of [...new Set([...nguoiVai('system_admin').slice(0, 1), ...nguoiVai('manager'), ...nguoiVai('branch_director'), ...nguoiVai('lead_consultant')])]) {
      const p = lay(u);
      for (const n of doc(() => mw.soViecNguoiChon(p, null)) as any[]) {
        const w = doc(() => mw.viecCuaNguoi(p, n.id, null)); cap += 1;
        kv += w.items.filter((i: any) => i.group === 'ky_vong_dau_ra').length;
        if (n.viec !== w.summary.viec || n.quaHan !== w.summary.viecQuaHan) lech.push(`${p.roleKeys}:${u} xem ${n.id}: hộp ${n.viec}/${n.quaHan}, mở ${w.summary.viec}/${w.summary.viecQuaHan}`);
      }
    }
    assert(cap > 50 && kv > 0, `phải có đủ cặp và có việc Xét kỳ vọng (${cap}, ${kv})`);
    bang(lech, [], 'cặp lệch');
  }));

  check('D71f-13 · Quản trị kiêm CX mở việc của một GV: đủ việc học thuật như Quản trị (N141), số ở hộp khớp; trang "Tất cả" cũng đủ (Đợt 76c, N581 câu 13)', thu(() => {
    const qt = P.admin.userId as number, LOAI = ['score', 'cause', 'ghi_nhan_xet', 'xac_nhan_pa', 'action', 'no_plan'];
    const g = GV.map((u) => ({ u, truoc: doc(() => mw.viecCuaNguoi(lay(qt), u, null)) as any })).filter((x) => x.truoc.items.some((i: any) => LOAI.includes(i.group))).slice(0, 4);
    assert(g.length >= 2, 'dữ liệu mẫu cần GV có việc học thuật');
    const hoSo = (u: number) => doc(() => hs.viecCuaGv(lay(qt), u)), hsTruoc = g.map((x) => hoSo(x.u));
    conn.prepare("INSERT INTO user_roles (user_id, role_id, branch_id, status, created_at) SELECT ?, id, NULL, 'active', '2026-01-01' FROM roles WHERE key = 'cx'").run(qt);
    const p = lay(qt); assert(p.roleKeys.includes('cx') && p.roleKeys.includes('system_admin'), 'mốc: Quản trị kiêm CX');
    const hop = new Map((doc(() => mw.soViecNguoiChon(p, null)) as any[]).map((n) => [n.id, n.viec]));
    for (const x of g) {
      const sau = doc(() => mw.viecCuaNguoi(p, x.u, null)) as any;
      bang(sau.items.map((i: any) => i.key).sort(), x.truoc.items.map((i: any) => i.key).sort(), `GV ${x.u}: danh sách`);
      bang(hop.get(x.u), sau.summary.viec, `GV ${x.u}: số ở hộp`);
    }
    bang(g.map((x) => hoSo(x.u)), hsTruoc, 'Hồ sơ GV');
    assert(tatCa(qt).items.some((i: any) => !i.mine && ['cause', 'xac_nhan_pa'].includes(i.group)), '"Tất cả" của Quản trị kiêm CX có việc học thuật của GV');
  }));

  check('D71f-14 · Head tự mở hồ sơ mình: cùng số việc như người khác mở, kể cả bài của môn chưa phân công GV', thu(() => {
    let co = 0;
    for (const h of nguoiVai('manager')) {
      for (const lop of all("SELECT id FROM classes WHERE branch_id IN (SELECT branch_id FROM user_roles WHERE user_id = ? AND status = 'active') AND status = 'active' AND programme_code = 'FT' ORDER BY id LIMIT 2", h)) conn.prepare("DELETE FROM teacher_assignments WHERE class_id = ? AND skill = 'reading'").run(lop.id);
      xoaNho();
      const minh = doc(() => hs.viecCuaGv(lay(h), h)), khac = doc(() => hs.viecCuaGv(lay(P.admin.userId), h));
      co += doc(() => mw.viecCuaNguoi(lay(P.admin.userId), h)).items.filter((i: any) => i.group === 'score').length;
      bang(minh.map((x: any) => [x.nhom, x.n, x.quaHan]), khac.map((x: any) => [x.nhom, x.n, x.quaHan]), `Head ${h}`);
    }
    assert(co > 0, 'mốc: Head đang giữ bài của môn chưa phân công GV');
  }));

  check('D71f-15 · TVV bỏ việc báo PH rồi GV rút tin tình hình: dòng đọc của khung mang `th_rut`; GV hoàn tác rút thì hết', thu(() => {
    const e = em(), T = nguoiMb('consultant'), tin = ghi(() => th.guiTinhHinh(P.coreTeacher, { chieu: 'gv_tvv', studentIds: [e.sid], noiDung: 'HV nghỉ hai buổi' })).ids[0] as number;
    const v = one('SELECT id FROM viec_bao_ph WHERE tinh_hinh_id = ?', tin).id as number, rut = () => { xoaNho(); return !!gv.docViec('bao_ph', v).row.th_rut; };
    ghi(() => bph.boViecBaoPh(lay(T), v, { lyDo: 'other', lyDoKhac: 'PH đã biết qua GVCN' }));
    bang(rut(), false, 'chưa rút');
    ghi(() => th.rutTinhHinh(P.coreTeacher, tin)); bang([rut(), gv.docViec('bao_ph', v).row.trang_thai], [true, 'bo'], 'đã rút');
    ghi(() => th.boRutTinhHinh(P.coreTeacher, tin)); bang(rut(), false, 'hoàn tác rút');
  }));

  check('D71f-5 · Việc Xét kỳ vọng ở "Tất cả" mang người giữ là Head chi nhánh, "Của tôi" của Head không đổi', thu(() => {
    lenFt();
    const kv = tatCa(P.admin.userId).items.filter((i: any) => i.group === 'ky_vong_dau_ra');
    assert(kv.length > 0, 'mốc: có việc Xét kỳ vọng');
    assert(kv.every((i: any) => i.mine || (i.ownerId != null && i.owner)), 'dòng Xét kỳ vọng thiếu người giữ');
    for (const h of nguoiVai('manager')) for (const i of cuaToi(h).items.filter((y: any) => y.group === 'ky_vong_dau_ra')) assert(i.mine, 'việc của Head vẫn là của Head');
    assert(cuaToi(head).items.some((y: any) => y.group === 'ky_vong_dau_ra'), 'Head chi nhánh vẫn thấy việc');
  }));

  check('D71f-6 · Dòng "Duyệt hạn" không vào số ở tab, như số ở menu', () => {
    const d = (key: string, urgency = 'overdue') => ({ key, urgency, studentId: null, due: '2026-01-01' });
    const ds = [d('mgmt:1'), d('mgmt-han:2')];
    bang([D.badgeTab(ds).n, D.badgeTab(ds).quaHan], [D.demDongViec(ds).n, D.demDongViec(ds).quaHan], 'tab so với menu');
  });

  check('D71f-7 · Hồ sơ GV: số ở ô bằng số dòng khi bấm, mọi GV × mọi nhóm; hai dòng không giống hệt nhau', () => {
    const lech: string[] = [], trung: string[] = [];
    for (const u of GV) for (const v of doc(() => hs.viecHoSoGv(P.admin, u)).viec) for (const qh of [false, true]) {
      const n = qh ? v.quaHan : v.n, r = doc(() => hs.oHoSoGv(P.admin, u, { cot: 'viec', nhom: v.nhom, qh }));
      if (r.n !== n || r.rows.length !== n) lech.push(`${u} ${v.nhom} ${qh}: ô ${n}, khung ${r.rows.length}`);
      const chu = r.rows.map((x: any) => JSON.stringify([x.em?.id ?? x.title, x.lop, x.ngCanh, x.han]));
      if (new Set(chu).size !== chu.length) trung.push(`${u} ${v.nhom}`);
    }
    bang(lech, [], 'lệch'); bang(trung, [], 'dòng giống hệt nhau');
  });

  check('D71f-8 · Trang lớp: số quá hạn ở chip đầu lớp bằng số ở cột Công việc, mọi lớp × Head, GVCN, Quản trị', () => {
    const lech: string[] = []; let co = 0;
    for (const c of all("SELECT id, code, branch_id FROM classes WHERE status = 'active'")) for (const p of [P.admin, P.mbManager, P.coreTeacher]) {
      let r: any; try { r = doc(() => vte.viecTheoEmCuaLop(p, c.id)); } catch { continue; }
      if (r.soQuaHanLop === null) continue;
      const cot = D.donViDem(D.dongKhoi(r.cot ?? r.cuaToi, TODAY)).filter((x: any) => x.urgency === 'overdue').length;
      co += cot;
      if (cot !== r.soQuaHanLop) lech.push(`${c.code} ${p.roleKeys}: chip ${r.soQuaHanLop}, cột ${cot}`);
    }
    assert(co > 0, 'phải có việc quá hạn'); bang(lech, [], 'lệch');
  });

  check('D71f-9 · Hai việc PA cùng HV, cùng tên, cùng kỹ năng: mỗi dòng kèm vài chữ mô tả của PA; một việc thì không kèm', thu(() => {
    const it = GV.flatMap((u) => cuaToi(u).items.filter((i: any) => i.group === 'ghi_ket_qua_pa' && i.mine).map((i: any) => ({ u, i })))[0];
    assert(!!it, 'mốc: có việc Kết quả PA');
    assert(!it.i.phanBiet, 'một việc thì không kèm chữ');
    const cot = all('PRAGMA table_info(case_interventions)').map((r) => r.name).filter((c) => c !== 'id');
    conn.prepare(`UPDATE case_interventions SET description = 'Luyện nghe chép chính tả mỗi ngày' WHERE id = ?`).run(it.i.paId);
    conn.prepare(`INSERT INTO case_interventions (${cot}) SELECT ${cot.map((c) => (c === 'description' ? "'Đọc báo tiếng Anh cùng GV'" : /khoa|key/.test(c) ? 'NULL' : c))} FROM case_interventions WHERE id = ?`).run(it.i.paId);
    const ds = cuaToi(it.u).items.filter((i: any) => i.group === 'ghi_ket_qua_pa' && i.caseId === it.i.caseId);
    assert(ds.length === 2, `mốc: hai việc, có ${ds.length}`);
    bang(ds.map((i: any) => i.phanBiet).sort(), ['Luyện nghe chép chính tả mỗi ngày', 'Đọc báo tiếng Anh cùng GV'].sort(), 'chữ phân biệt');
  }));

  check('D71f-10 · Việc con giao từ việc của một HV: dòng, đầu khung, tin có tên HV; người giao tự chọn HV thì giữ; việc chính của lớp thì không gắn', thu(() => {
    const x = baoPh(), e2 = em(), ai = nguoiMb('teacher');
    const id = viecTay(P.admin, { chaLoai: 'bao_ph', chaId: x.bp, assigneeUserId: ai });
    const it = cuaToi(ai).items.find((i: any) => i.key === `mgmt:${id}`);
    bang(it?.hocVienLienQuan, x.ten, 'dòng ở Công việc');
    bang(doc(() => mg.mgmtTaskDetail(lay(ai), id)).lienQuan?.students?.map((s: any) => s.ten) ?? all('SELECT s.full_name ten FROM task_students ts JOIN students s ON s.id = ts.student_id WHERE ts.task_id = ?', id).map((r) => r.ten), [x.ten], 'khung việc');
    const kia = viecTay(P.admin, { chaLoai: 'bao_ph', chaId: x.bp, assigneeUserId: ai, studentIds: [e2.sid] });
    bang(all('SELECT student_id s FROM task_students WHERE task_id = ?', kia).map((r) => r.s), [e2.sid], 'HV người giao tự chọn');
    const nt = one("SELECT v.id, v.loai FROM viec_nhan_tin v WHERE v.loai = 'doi_gv' LIMIT 1");
    if (nt) { const c = viecTay(P.admin, { chaLoai: 'nhan_tin', chaId: nt.id, assigneeUserId: ai }); bang(all('SELECT student_id FROM task_students WHERE task_id = ?', c), [], 'việc Đổi GV của lớp'); }
  }));

  check('D71f-11 · Hoàn tác giao việc khi người được giao đã giao tiếp: câu báo ghi ai giao cho ai; người chưa từng giao vẫn câu cũ', thu(() => {
    const x = baoPh(), tvv = lay(nguoiMb('consultant')), b = nguoiMb('teacher'), c = nguoiMb('scheduler'), ten = (u: number) => one('SELECT full_name t FROM users WHERE id = ?', u).t;
    ghi(() => gv.doiPhuTrach(tvv, 'bao_ph', x.bp, { userId: b, phuTrachCu: null }));
    ghi(() => gv.doiPhuTrach(lay(b), 'bao_ph', x.bp, { userId: c, phuTrachCu: b }));
    const loi = (p: any) => { try { ghi(() => gv.hoanTacGiao(p, 'bao_ph', x.bp)); return ['được', '']; } catch (e: any) { return [e.status, e.message]; } };
    bang(loi(tvv), [409, `${ten(b)} đã giao tiếp cho ${ten(c)}, không hoàn tác được.`], 'TVV đã giao trước đó');
    const kia = loi(P.sTeacher);
    assert(kia[0] !== 'được' && !String(kia[1]).includes('đã giao tiếp'), `người chưa từng giao: ${kia}`);
    bang(loi(lay(b))[0], 'được', 'người giao lượt cuối vẫn hoàn tác được');
  }));

  check('D71f-12 · Chữ: câu hạn Xác nhận Case theo N480, có bản Anh; cột Công việc của lớp ghi chữ phân biệt', () => {
    const hint = String(mw.huongDanNhomViec('cause'));
    assert(hint.includes('Chủ nhật') && hint.includes('4 ngày') && !hint.includes('ngày Case ra đời'), hint);
    const en = readFileSync('shared/i18n/en/dot71f.ts', 'utf8');
    assert(en.includes('đã giao tiếp cho') && en.includes('Chủ nhật'), 'bản Anh');
    assert(/phanBiet/.test(readFileSync('web/src/modules/classes/CotViecLop.tsx', 'utf8')), 'cột lớp dùng phanBiet');
  });
  void accounts; void xem;
}
