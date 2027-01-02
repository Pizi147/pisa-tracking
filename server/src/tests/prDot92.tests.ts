/** PHÉP KIỂM ĐỢT 92 · Chuông: mỗi lần một tin (N629, N630, N631; `docs/superpowers/specs/2027-01-02-dot-92/ke-hoach.md`). Mỗi ca cuộn lại (`thu`). */
import type { YThucTestKit } from './yThuc.tests.ts';

export async function runPrDot92Tests(t: YThucTestKit) {
  const { check, checkAsync, assert, conn, P, TODAY, addDays, classId } = t as any;
  console.log('\nĐợt 92 · Chuông: mỗi lần một tin');
  const intake: any = await import('../classes/intake.ts');
  const att: any = await import('../fasttrack/attempts.ts');
  const absence: any = await import('../fasttrack/absence.ts');
  const tv: any = await import('../keHoach/tinVang.ts');
  const kh: any = await import('../keHoach/keHoachTest.ts');
  const veTam: any = await import('../yThuc/sosVeTam.ts');
  const week: any = await import('../platform/week.ts');
  const accounts: any = await import('../platform/accounts.ts');
  const lenh: any = await import('../classes/lenhChuyen.ts');
  const htl: any = await import('../classes/hoanTacLenh.ts');
  const htcn: any = await import('../classes/hoanTacChuyenNgay.ts');
  const cases: any = await import('../cases/sos.ts');
  const util: any = await import('../util.ts');
  const { xoaNho }: any = await import('../platform/nguCanhRequest.ts');
  const { tx }: any = await import('../db.ts');
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const one = (sql: string, ...a: unknown[]) => all(sql, ...a)[0];
  const chay = (sql: string, ...a: unknown[]) => conn.prepare(sql).run(...a);
  const J = JSON.stringify;
  const bang = (a: unknown, b: unknown, ten: string) => assert(J(a) === J(b), `${ten}: ${J(a)} ≠ ${J(b)}`);
  const TRA_LAI = new Error('trả lại');
  const thu = (fn: () => void) => () => { xoaNho(); try { tx(() => { fn(); throw TRA_LAI; }); } catch (e) { if (e !== TRA_LAI) throw e; } finally { xoaNho(); } };
  const lam = <T>(fn: () => T): T => { xoaNho(); const r = fn(); xoaNho(); return r; };
  const HEAD = P.mbManager, FT = classId('MB FT 101'), T2 = week.mondayOf(TODAY) as string, NOW = new Date().toISOString();
  const MB = one(`SELECT id FROM branches WHERE code = 'MB'`).id as number;
  let so = 0;
  const nguoi = (role = 'teacher', cn = 'MB') => accounts.createAccount(P.admin, { email: `d92.${++so}${accounts.EMAIL_SUFFIX}`, password: 'matkhau-d92', fullName: `Thử Chín Hai ${so}`, roles: [{ role, branches: [cn] }] }).userId as number;
  /** Mọi cột của các tin có đầu khoá `dau` của `u`. */
  const tin = (u: number, dau: string) => all('SELECT * FROM notifications WHERE user_id = ? AND dedup_key GLOB ? ORDER BY id', u, `${dau}*`);
  const doc = (u: number) => chay('UPDATE notifications SET read_at = ? WHERE user_id = ? AND read_at IS NULL', NOW, u);
  const hvCua = (r: any) => JSON.parse(r.hv ?? '[]') as number[];

  // ---------------------------------------------------------------- MT: vắng, Case SOS
  const hvFt = () => {
    so += 1;
    const sid = intake.commitIntake(P.admin, { classId: FT, rows: [{ fullName: `Thử Chín Hai HV ${so}`, target: 6.5, dob: '2010-01-01', email: `dot92.${so}@thu.vn` }], idempotencyKey: `dot92-${so}` }).studentIds[0] as number;
    const cy = one(`SELECT id FROM learning_cycles WHERE student_id = ? AND status = 'active'`, sid).id as number;
    for (const a of all('SELECT id FROM assessment_attempts WHERE cycle_id = ?', cy)) {
      for (const b of ['attempt_skills', 'attempt_schedule_history', 'assessment_scores']) chay(`DELETE FROM ${b} WHERE attempt_id = ?`, a.id);
      chay('DELETE FROM assessment_attempts WHERE id = ?', a.id);
    }
    const mt = lam(() => att.createAttempt(HEAD, { studentId: sid, cycleId: cy, attemptNo: 1, periodId: week.ensurePeriod(T2).id })).id as number;
    return { sid, mt };
  };
  /** BPXL đã nhận lớp FT: người duy nhất nhận tin vắng. */
  const bpxl = () => { const u = nguoi('scheduler'); chay('INSERT OR REPLACE INTO lop_xep_lich (class_id, user_id, gan_luc) VALUES (?, ?, ?)', FT, u, '2026-01-01'); xoaNho(); return u; };
  const vang = (mt: number, kn: string) => lam(() => absence.baoVang(HEAD, mt, kn, null, TODAY));
  const boVang = (mt: number, kn: string) => lam(() => absence.goVangDaChot(HEAD, mt, kn, absence.dauDaChot(mt, kn), TODAY));

  check('92-1a · hai HV vắng ở hai lần ghi: hai tin; tin trước đã đọc thì giữ nguyên, không bật lại', thu(() => {
    const u = bpxl(), a = hvFt(), b = hvFt();
    vang(a.mt, 'listening'); doc(u);
    const truoc = J(tin(u, 'vang_lop:'));
    vang(b.mt, 'listening');
    const ds = tin(u, 'vang_lop:');
    bang(ds.map((r) => [hvCua(r), !!r.read_at, JSON.parse(r.body).soEm]), [[[a.sid], true, 1], [[b.sid], false, 1]], 'hai tin');
    bang(J([ds[0]]), truoc, 'tin trước');
  }));
  check('92-1b · gõ "-" từng kỹ năng của cùng một HV: một tin đủ kỹ năng; đã đọc rồi mới vắng thêm thì là tin mới, chỉ kể kỹ năng mới', thu(() => {
    const u = bpxl(), a = hvFt(), kn = () => tin(u, 'vang_lop:').map((r) => JSON.parse(r.body).em.map((e: any) => e.kn));
    vang(a.mt, 'listening'); vang(a.mt, 'reading');
    bang(kn(), [[['listening', 'reading']]], 'hai kỹ năng');
    doc(u); vang(a.mt, 'speaking');
    bang(kn(), [[['listening', 'reading']], [['speaking']]], 'sau khi đọc');
  }));
  check('92-1c · Bỏ vắng HV sau: chỉ tin của HV đó mất, tin HV trước y nguyên; bỏ một kỹ năng thì tin bớt kỹ năng đó; dựng lại không thêm, không đổi', thu(() => {
    const u = bpxl(), a = hvFt(), b = hvFt();
    vang(a.mt, 'listening'); vang(a.mt, 'reading'); doc(u);
    const truoc = J(tin(u, 'vang_lop:'));
    vang(b.mt, 'listening'); boVang(b.mt, 'listening');
    bang(J(tin(u, 'vang_lop:')), truoc, 'bỏ vắng HV sau');
    lam(() => tv.capNhatTinVang(FT, T2, TODAY));
    bang(J(tin(u, 'vang_lop:')), truoc, 'dựng lại');
    boVang(a.mt, 'reading');
    bang(tin(u, 'vang_lop:').map((r) => [JSON.parse(r.body).em[0].kn, !!r.read_at]), [[['listening'], true]], 'bớt một kỹ năng');
  }));
  check('92-1c2 · tin đã đọc kể hai kỹ năng: bỏ vắng một kỹ năng rồi ghi vắng lại thì là tin mới, tin cũ vẫn đã đọc và giữ kỹ năng kia', thu(() => {
    const u = bpxl(), a = hvFt();
    vang(a.mt, 'listening'); vang(a.mt, 'reading'); doc(u);
    boVang(a.mt, 'listening'); vang(a.mt, 'listening');
    bang(tin(u, 'vang_lop:').map((r) => [JSON.parse(r.body).em[0].kn, !!r.read_at]), [[['reading'], true], [['listening'], false]], 'vắng lại');
  }));
  check('92-1d · tin vắng cũ nhiều HV (trước Đợt 92): bỏ vắng một HV thì bớt đúng HV đó, HV vắng thêm là tin riêng', thu(() => {
    const u = bpxl(), [a, b, c] = [hvFt(), hvFt(), hvFt()];
    vang(a.mt, 'listening'); vang(b.mt, 'listening');
    const [x, y] = tin(u, 'vang_lop:'), than = { ...JSON.parse(x.body), soEm: 2, em: [...JSON.parse(x.body).em, ...JSON.parse(y.body).em].map(({ luot: _, ...e }: any) => e) };
    chay('DELETE FROM notifications WHERE id = ?', y.id);
    chay('UPDATE notifications SET dedup_key = ?, hv = ?, body = ? WHERE id = ?', `vang_lop:${FT}:${T2}`, J([a.sid, b.sid]), J(than), x.id);
    vang(c.mt, 'listening');
    bang(tin(u, 'vang_lop:').map(hvCua), [[a.sid, b.sid], [c.sid]], 'vắng thêm');
    boVang(b.mt, 'listening');
    bang(tin(u, 'vang_lop:').map(hvCua), [[a.sid], [c.sid]], 'bớt b');
  }));

  const nhapHet = (mt: number) => { for (const k of ['listening', 'reading', 'writing1', 'writing2', 'speaking']) lam(() => att.saveScore(HEAD, mt, k, k === 'listening' || k === 'reading' ? { rawScore: 10 } : { criteria: [3, 3, 3, 3], ...(k === 'speaking' ? { gvCham: { performerName: 'GV ngoài' } } : {}) }, TODAY)); };
  const khoaCase = () => all(`SELECT user_id AS u, hv, read_at AS d FROM notifications WHERE dedup_key GLOB 'case-mt:*' ORDER BY id`);
  check('92-2a · hai HV chốt cùng MT: mỗi lần chốt một tin cho GV, tin trước đã đọc thì giữ nguyên; chốt lại y nguyên thì không thêm', thu(() => {
    chay(`DELETE FROM notifications WHERE dedup_key GLOB 'case-mt:*'`);
    const a = hvFt(), b = hvFt();
    nhapHet(a.mt);
    const gv = [...new Set(khoaCase().map((r) => r.u as number))];
    assert(gv.length > 0, 'tiền đề: GV có tin Case');
    const truoc = new Map(gv.map((u) => { doc(u); return [u, J(tin(u, 'case-mt:'))]; }));
    nhapHet(b.mt);
    for (const u of gv) {
      const ds = tin(u, 'case-mt:');
      bang(ds.map((r) => [hvCua(r), !!r.read_at]), [[[a.sid], true], [[b.sid], false]], `GV ${u}`);
      bang(J([ds[0]]), truoc.get(u), `tin trước của GV ${u}`);
    }
    const n = J(khoaCase()); nhapHet(b.mt); bang(J(khoaCase()), n, 'chốt lại');
  }));
  check('92-2b · Hoàn tác lần chốt sau: chỉ tin của lần đó mất, tin HV trước y nguyên', thu(() => {
    chay(`DELETE FROM notifications WHERE dedup_key GLOB 'case-mt:*'`);
    const a = hvFt(), b = hvFt();
    nhapHet(a.mt); nhapHet(b.mt);
    const truoc = J(all(`SELECT * FROM notifications WHERE dedup_key GLOB 'case-mt:*' AND hv = ? ORDER BY id`, J([a.sid])));
    chay(`UPDATE sos_cases SET status = 'done' WHERE attempt_id = ?`, b.mt);
    lam(() => cases.goChuCase([b.mt]));
    bang(J(all(`SELECT * FROM notifications WHERE dedup_key GLOB 'case-mt:*' ORDER BY id`)), truoc, 'còn đúng tin của HV trước');
  }));
  check('92-2c · tin Case cũ nhiều HV (trước Đợt 92): gỡ một HV thì tin còn HV kia', thu(() => {
    chay(`DELETE FROM notifications WHERE dedup_key GLOB 'case-mt:*'`);
    const a = hvFt(), b = hvFt();
    nhapHet(a.mt); nhapHet(b.mt);
    const u = khoaCase()[0].u as number, [x, y] = tin(u, 'case-mt:');
    chay('DELETE FROM notifications WHERE id = ?', y.id);
    chay('UPDATE notifications SET dedup_key = ?, hv = ? WHERE id = ?', `case-mt:${FT}:1`, J([a.sid, b.sid]), x.id);
    chay(`UPDATE sos_cases SET status = 'done' WHERE attempt_id = ?`, b.mt);
    lam(() => cases.goChuCase([b.mt]));
    bang(tin(u, 'case-mt:').map(hvCua), [[a.sid]], 'còn HV kia');
  }));

  check('92-2d · GV đã đọc tin Case, SOS về tạm rồi chốt lại: có tin mới chưa đọc, tin cũ y nguyên; lưu lại y nguyên thì không thêm; rút lần chốt lại chỉ mất tin của lần đó', thu(() => {
    chay(`DELETE FROM notifications WHERE dedup_key GLOB 'case-mt:*'`);
    const a = hvFt(), diem = (k: string) => lam(() => att.saveScore(HEAD, a.mt, k, ['listening', 'reading'].includes(k) ? { rawScore: 10 } : { criteria: [3, 3, 3, 3] }, TODAY));
    const huyS = () => lam(() => absence.huyDiemKn(P.admin, a.mt, 'speaking', true, 'HV không thi'));
    for (const k of ['listening', 'reading', 'writing1', 'writing2']) diem(k);
    huyS();
    const gv = [...new Set(khoaCase().map((r) => r.u as number))]; assert(gv.length > 0, 'tiền đề: GV có tin Case');
    for (const u of gv) doc(u);
    const cu = J(gv.map((u) => tin(u, 'case-mt:')));
    lam(() => kh.luuDot(P.admin, { attemptId: a.mt, kyNang: [{ skill: 'speaking', periodId: week.ensurePeriod(addDays(T2, 7)).id }], force: true }));
lam(() => veTam.veTamSos(conn, [a.mt], true));   // lúc thật: chạy ở cuối lần lưu (`henVeTam`), phép kiểm cuộn lại nên gọi thẳng
    assert(all('SELECT tam FROM sos_cases WHERE attempt_id = ?', a.mt).every((c) => c.tam === 1), 'tiền đề: về tạm');
    bang(J(gv.map((u) => tin(u, 'case-mt:'))), cu, 'về tạm');
    huyS();
    bang(gv.map((u) => tin(u, 'case-mt:').map((r) => !!r.read_at)), gv.map(() => [true, false]), 'chốt lại');
    bang(J(gv.map((u) => tin(u, 'case-mt:').slice(0, 1))), cu, 'chốt lại: tin cũ');
    for (const u of gv) doc(u);
    diem('listening'); bang(gv.map((u) => tin(u, 'case-mt:').length), gv.map(() => 2), 'lưu lại y nguyên');
    chay('UPDATE sos_cases SET tam = 1 WHERE attempt_id = ?', a.mt); lam(() => cases.goChuCase([a.mt]));
    bang(J(gv.map((u) => tin(u, 'case-mt:'))), cu, 'rút lần chốt lại');
  }));

  // ---------------------------------------------------------------- chuyển lớp
  const start = addDays(T2, -28);
  const lopFt = (code: string, o: Record<string, number>) => {
    const id = intake.createClass(P.admin, { code, branchId: MB, kind: 'FT', isFastTrack: true, route: 'LT1', startDate: start, startPeriodId: week.ensurePeriod(start).id }).id as number;
    for (const [k, u] of Object.entries(o)) chay(`INSERT INTO teacher_assignments (user_id, class_id, skill, is_core, effective_from, status, created_at) VALUES (?,?,?,?,'2026-01-01','active',?)`, u, id, k === 'gvcn' ? null : k, k === 'gvcn' ? 1 : 0, NOW);
    return id;
  };
  const hvMoi = (lop: number) => {
    const ten = `Thử Chín Hai HV ${++so}`;
    const sid = Number(chay(`INSERT INTO students (student_code, full_name, normalized_name, branch_id, status, created_at) VALUES (?,?,?,?, 'active', ?)`, `PISA-D92-${so}`, ten, util.normalizeName(ten), MB, NOW).lastInsertRowid);
    chay(`INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?,?, 'active', ?, ?)`, sid, lop, start, NOW);
    chay(`INSERT INTO learning_cycles (student_id, seq, route, programme_code, target_score, start_period_id, started_at, status, created_at) VALUES (?,1,'LT1','FT',6.5,?,?, 'active', ?)`, sid, week.ensurePeriod(start).id, start, NOW);
    return sid;
  };
  const dung = (code: string) => { const [A, C] = [nguoi(), nguoi()], X = lopFt(code, { gvcn: A, listening: A, reading: C, writing1: C, writing2: C, speaking: A }); xoaNho(); return { A, C, X }; };
  const TUAN = addDays(T2, 7);
  const ra = (sids: number[], tu: number, den: number, o: { luot?: string; tuan?: string } = {}) => lam(() => {
    const chayRa = () => lenh.raLenh(HEAD, { lopNguonId: tu, boiCanh: 'giua-khoa', tuanChung: null, ...(o.luot ? { luot: o.luot } : {}), dongs: sids.map((studentId) => ({ studentId, huong: 'chuyen_lop', toClassId: den, tuan: o.tuan ?? TUAN, lyDo: 'D92' })) });
    const r = sids.length === 1 ? htl.raLenhCoHoanTac(HEAD, sids[0], tu, chayRa) : chayRa();
    bang(r.failed, [], 'chuyển lớp');
    return r as { dao?: number };
  });
  const lenhCua = (sid: number) => one(`SELECT id FROM lenh_chuyen_lop WHERE student_id = ? AND trang_thai = 'cho'`, sid)?.id as number;
  const huy = (sid: number) => { const id = lenhCua(sid); lam(() => lenh.huyLenh(HEAD, id)); return id; };
  const ten = (sid: number) => one('SELECT full_name AS t FROM students WHERE id = ?', sid).t as string;
  const sap = (u: number, lop: number) => tin(u, `sap_nhan:${lop}:`);

  check('92-3a · chuyển hai HV ở hai lượt: lớp đến hai tin "Sắp nhận 1 HV", tin trước đã đọc giữ nguyên; một lượt ba HV (một lời gọi, hoặc từng HV cùng mã lượt): một tin', thu(() => {
    const x = dung('MB D92-X'), y = dung('MB D92-Y'), hv = Array.from({ length: 8 }, () => hvMoi(x.X));
    ra([hv[0]], x.X, y.X); doc(y.A);
    const truoc = J(sap(y.A, y.X));
    ra([hv[1]], x.X, y.X);
    bang(sap(y.A, y.X).map((r) => [hvCua(r), /^Sắp nhận 1 HV/.test(r.title), !!r.read_at]), [[[hv[0]], true, true], [[hv[1]], true, false]], 'hai lượt');
    bang(J([sap(y.A, y.X)[0]]), truoc, 'tin trước');
    ra(hv.slice(2, 5), x.X, y.X);
    bang(sap(y.A, y.X).map((r) => hvCua(r).length), [1, 1, 3], 'một lời gọi');
    for (const s of hv.slice(5)) ra([s], x.X, y.X, { luot: 'luot-d92-1' });
    const cuoi = sap(y.A, y.X)[3];
    bang([sap(y.A, y.X).length, hvCua(cuoi).sort(), cuoi.title], [4, hv.slice(5).sort(), 'Sắp nhận 3 HV vào lớp MB D92-Y'], 'cùng mã lượt');
  }));
  check('92-3b · huỷ HV của lượt sau: chỉ tin đó đổi, tin lượt trước y nguyên; Khôi phục thì HV về đúng tin của mình, không thêm tin', thu(() => {
    const x = dung('MB D92-X'), y = dung('MB D92-Y'), hv = Array.from({ length: 5 }, () => hvMoi(x.X));
    ra(hv.slice(0, 2), x.X, y.X); ra(hv.slice(2, 4), x.X, y.X); ra([hv[4]], x.X, y.X);
    const ba = () => sap(y.A, y.X).map((r) => hvCua(r).sort()), dau = J(sap(y.A, y.X).map((r) => [r.id, r.title, r.hv, r.read_at]));
    const id = huy(hv[2]);
    bang(ba(), [hv.slice(0, 2), [hv[3]], [hv[4]]], 'huỷ một HV');
    lam(() => lenh.khoiPhucLenh(HEAD, [id]));
    bang(J(sap(y.A, y.X).map((r) => [r.id, r.title, J(hvCua(r).sort()), r.read_at])), J(JSON.parse(dau).map((r: any) => [r[0], r[1], J(JSON.parse(r[2]).sort()), r[3]])), 'Khôi phục');
    const id4 = huy(hv[4]);
    bang(ba(), [hv.slice(0, 2), hv.slice(2, 4)], 'huỷ HV duy nhất: gỡ tin');
    lam(() => lenh.khoiPhucLenh(HEAD, [id4]));
    bang(ba(), [hv.slice(0, 2), hv.slice(2, 4), [hv[4]]], 'Khôi phục: tin riêng, không vào tin khác');
  }));
  check('92-3c · Hoàn tác lượt sau: tin lượt trước y nguyên; đổi tuần một HV trong ngày thì sửa đúng tin của HV đó, không thêm tin', thu(() => {
    const x = dung('MB D92-X'), y = dung('MB D92-Y'), [a, b] = [hvMoi(x.X), hvMoi(x.X)];
    ra([a], x.X, y.X); doc(y.A);
    const truoc = J(sap(y.A, y.X)), dao = ra([b], x.X, y.X).dao!;
    lam(() => htcn.hoanTacChuyenNgay(HEAD, b, dao));
    bang(J(sap(y.A, y.X)), truoc, 'Hoàn tác lượt sau');
    ra([b], x.X, y.X);
    const cua = (s: number) => sap(y.A, y.X).find((r) => hvCua(r).includes(s)), a0 = J(cua(a)), b0 = cua(b).body;
    ra([b], x.X, y.X, { tuan: addDays(T2, 14) });
    bang([sap(y.A, y.X).length, J(cua(a)) === a0, cua(b).body !== b0], [2, true, true], 'đổi tuần');
  }));
  check('92-3c2 · một lượt hai HV vào hai tuần khác nhau: một tin "Sắp nhận", kể đủ hai tuần', thu(() => {
    const x = dung('MB D92-X'), y = dung('MB D92-Y'), [a, b] = [hvMoi(x.X), hvMoi(x.X)];
    ra([a], x.X, y.X, { luot: 'luot-d92-3' }); ra([b], x.X, y.X, { luot: 'luot-d92-3', tuan: addDays(T2, 14) });
    const ds = sap(y.A, y.X); bang([ds.length, hvCua(ds[0]).length, (ds[0].body.match(/W\d [A-Z]{3}/g) ?? []).length], [1, 2, 2], ds[0].body);
  }));
  check('92-3d · Bàn giao, Nhận thông tin: mỗi lượt một tin dù tin trước chưa đọc; cùng mã lượt thì một tin', thu(() => {
    const x = dung('MB D92-X'), y = dung('MB D92-Y'), hv = Array.from({ length: 4 }, () => hvMoi(x.X));
    const bg = () => all(`SELECT title, body FROM notifications WHERE user_id = ? AND (dedup_key GLOB 'cl-bg:*' OR (dedup_key GLOB 'cl-luot:*' AND body LIKE '%"cl-bg:%')) ORDER BY id`, x.A).map((r) => r.title as string);
    ra([hv[0]], x.X, y.X); ra([hv[1]], x.X, y.X);
    bang([bg().length, bg()[0].includes(ten(hv[0])), bg()[1].includes(ten(hv[1]))], [2, true, true], 'hai lượt');
    for (const s of hv.slice(2)) ra([s], x.X, y.X, { luot: 'luot-d92-2' });
    bang([bg().length, / · 2 HV$/.test(bg()[2])], [3, true], 'cùng mã lượt');
  }));
  // ---------------------------------------------------------------- tin của Admin (`nt-ad`, PTA 02/01)
  const lpb: any = await import('../classes/lienPhongBan.ts');
  const pc: any = await import('../classes/phanCongGv.ts');
  const perm: any = await import('../permissions.ts');
  /** Ba Admin chi nhánh; `tu` = lúc bắt đầu, chỉ đọc tin từ đó. */
  const baAdmin = (cn?: string) => { const ds = [1, 2, 3].map(() => nguoi('office_admin', cn)); xoaNho(); return ds; };
  const viecAd = (sid: number) => one(`SELECT t.id, t.assignee_user_id AS u FROM tasks t JOIN task_students s ON s.task_id = t.id WHERE s.student_id = ? AND t.title LIKE 'Admin nhận thông tin%' ORDER BY t.id DESC LIMIT 1`, sid) as { id: number; u: number };
  /** Tin chuyển lớp của Admin `u`: tin để biết, và tin giao việc nếu đang giữ việc. */
  const tinAd = (u: number) => all(`SELECT id, title, body, hv, read_at, created_at, duong FROM notifications WHERE user_id = ? AND (dedup_key GLOB 'nt-ad:*' OR dedup_key GLOB 'gv:van_hanh:*:giao:*') ORDER BY id`, u);
  const khac = (ad: number[], giu: number) => ad.filter((u) => u !== giu);
  const coTen = (r: any, ...sids: number[]) => sids.every((s) => r.title.includes(ten(s)));
  check('92-4a · Admin: hai HV chuyển ở hai lượt là hai tin, tin trước (đã đọc hay chưa) y nguyên, người giữ việc cũng vậy; cùng mã lượt hoặc một lời gọi thì một tin', thu(() => {
    const ad = baAdmin(), x = dung('MB D92-X'), y = dung('MB D92-Y'), hv = Array.from({ length: 7 }, () => hvMoi(x.X));
    ra([hv[0]], x.X, y.X);
    const giu = viecAd(hv[0]).u, [k1, k2] = khac(ad, giu); doc(k1);
    const t0 = J([giu, k1, k2].map(tinAd));
    bang([giu, k1, k2].map((u) => tinAd(u).length), [1, 1, 1], 'lượt đầu');
    ra([hv[1]], x.X, y.X);
    bang([giu, k1, k2].map((u) => tinAd(u).length), [2, 2, 2], 'lượt hai');
    bang(J([giu, k1, k2].map((u) => tinAd(u).slice(0, 1))), t0, 'tin lượt đầu');
    for (const u of [giu, k1, k2]) { const m = tinAd(u)[1]; assert(coTen(m, hv[1]) && !m.read_at && J(hvCua(m)) === J([hv[1]]), J(m)); }
    bang(viecAd(hv[1]).id, viecAd(hv[0]).id, 'vẫn một việc');
    assert(tinAd(giu)[1].duong === tinAd(giu)[0].duong, 'tin sau của người giữ mở việc của mình');
    ra(hv.slice(2, 4), x.X, y.X);
    for (const s of hv.slice(4)) ra([s], x.X, y.X, { luot: 'luot-d92-ad' });
    for (const u of [giu, k1, k2]) bang(tinAd(u).slice(1).map((m) => hvCua(m).sort()), [[hv[1]], hv.slice(2, 4), hv.slice(4)], 'mỗi lượt một tin');
  }));
  check('92-4b · Admin: lượt đầu gửi từng HV cùng mã lượt thì người giữ việc cũng chỉ một tin, kể đủ HV', thu(() => {
    const ad = baAdmin(), x = dung('MB D92-X'), y = dung('MB D92-Y'), hv = Array.from({ length: 3 }, () => hvMoi(x.X));
    for (const s of hv) ra([s], x.X, y.X, { luot: 'luot-d92-ad2' });
    bang([...new Set([...ad, viecAd(hv[0]).u])].map((u) => [tinAd(u).length, / · 3 HV/.test(tinAd(u)[0].title)]), [...new Set([...ad, viecAd(hv[0]).u])].map(() => [1, true]), 'một tin, 3 HV');
  }));
  check('92-4c · Admin: huỷ, Khôi phục, đổi tuần, Hoàn tác HV lượt sau chỉ đụng tin của HV đó; dựng lại không thêm, không đổi', thu(() => {
    const ad = baAdmin(), x = dung('MB D92-X'), y = dung('MB D92-Y'), [a, b, c] = [hvMoi(x.X), hvMoi(x.X), hvMoi(x.X)];
    ra([a], x.X, y.X); const giu = viecAd(a).u, [k1, k2] = khac(ad, giu), moi = [giu, k1, k2]; doc(k1); doc(giu);
    const truoc = J(moi.map(tinAd)), dao = ra([b], x.X, y.X).dao!;
    lam(() => htcn.hoanTacChuyenNgay(HEAD, b, dao));
    bang(J(moi.map(tinAd)), truoc, 'Hoàn tác lượt sau');
    ra([b], x.X, y.X); const id = huy(b);
    bang(J(moi.map(tinAd)), truoc, 'huỷ khi chưa đọc: gỡ đúng tin');
    lam(() => lenh.khoiPhucLenh(HEAD, [id]));
    bang(moi.map((u) => tinAd(u).length), [2, 2, 2], 'Khôi phục'); bang(J(moi.map((u) => tinAd(u).slice(0, 1))), truoc, 'Khôi phục: tin lượt đầu');
    ra([c], x.X, y.X);
    const t3 = J(moi.map(tinAd)); lam(() => lpb.dongBoKhungChuyenLop([lenhCua(a), lenhCua(b), lenhCua(c)], HEAD.userId));
    bang(J(moi.map(tinAd)), t3, 'dựng lại');
    ra([b], x.X, y.X, { tuan: addDays(T2, 14) });
    for (const u of moi) { const nay = tinAd(u), cu = JSON.parse(t3)[moi.indexOf(u)]; bang([nay.length, J(nay[0]) === J(cu[0]), nay[1].id === cu[1].id, nay[1].body !== cu[1].body, J(nay[2]) === J(cu[2])], [3, true, true, true, true], 'đổi tuần'); }
    for (const u of moi) doc(u); const sl = moi.map((u) => tinAd(u).length);
    ra([b], x.X, y.X, { tuan: TUAN });
    bang(moi.map((u) => tinAd(u).slice(sl[moi.indexOf(u)]).map((m) => [/^Cập nhật · /.test(m.title), coTen(m, b), hvCua(m)])), moi.map(() => [[true, true, [b]]]), 'đã đọc rồi đổi tuần: một tin Cập nhật của đúng HV');
  }));
  check('92-4c2 · Admin chi nhánh lớp đến, chỉ có tin: huỷ HV của lần sau thì vẫn theo dõi việc chính, tin HV lần đầu vẫn mở việc chính', thu(() => {
    const khacCn = one(`SELECT id, code FROM branches WHERE code != 'MB' ORDER BY id LIMIT 1`), ba = baAdmin(khacCn.code), x = dung('MB D92-X'), y = dung('MB D92-Y'), [a, b] = [hvMoi(x.X), hvMoi(x.X)];
    chay('UPDATE classes SET branch_id = ? WHERE id = ?', khacCn.id, y.X); xoaNho();
    ra([a], x.X, y.X); const ad = khac(ba, viecAd(a).u).slice(0, 2); ra([b], x.X, y.X); for (const u of ad) doc(u);
    const theo = () => ad.map((u) => all(`SELECT 1 FROM viec_theo_doi WHERE user_id = ? AND loai = 'van_hanh'`, u).length), duong = () => ad.map((u) => tinAd(u)[0].duong), truoc = [theo(), duong()];
    bang([theo(), duong()[0].startsWith('/cong-viec')], [[1, 1], true], 'dựng'); huy(b);
    bang([theo(), duong()], truoc, 'huỷ HV lần sau');
    bang(ad.map((u) => tinAd(u).map((m) => m.title.split(' · ')[0])), ad.map(() => ['Chuyển lớp', 'Chuyển lớp', 'Đã huỷ']), 'tin');
  }));
  check('92-4d · Admin tự chuyển HV thì không có tin; người khác chuyển HV sau thì tin chỉ kể HV sau', thu(() => {
    const ad = baAdmin(), x = dung('MB D92-X'), y = dung('MB D92-Y'), [a, b] = [hvMoi(x.X), hvMoi(x.X)], P1 = perm.loadPrincipal(ad[0]);
    lam(() => lenh.raLenh(P1, { lopNguonId: x.X, boiCanh: 'giua-khoa', tuanChung: null, dongs: [{ studentId: a, huong: 'chuyen_lop', toClassId: y.X, tuan: TUAN, lyDo: 'D92' }] }));
    bang(tinAd(ad[0]).length, 0, 'người bấm'); ra([b], x.X, y.X);
    bang(tinAd(ad[0]).map((m) => hvCua(m)), [[b]], 'HV sau');
  }));
  check('92-4e · Admin: đổi GV hai môn ở hai lần lưu là hai tin, mỗi tin đúng môn của lần đó; Hoàn tác lần sau chỉ gỡ tin của lần đó', thu(() => {
    const ad = baAdmin(), x = dung('MB D92-X'), [g1, g2] = [nguoi(), nguoi()];
    const luu = (moi: Record<string, number>) => lam(() => pc.luuPhanCong(HEAD, { hieuLuc: { loai: 'tuan', tuanId: week.ensurePeriod(TUAN).id }, lop: [{ classId: x.X, banGiao: Object.fromEntries(Object.keys(moi).map((m) => [m, true])),
      slots: [{ userId: x.A, skill: null, isCore: true }, ...['listening', 'reading', 'writing1', 'writing2', 'speaking'].map((m) => ({ userId: moi[m] ?? (['listening', 'speaking'].includes(m) ? x.A : x.C), skill: m, isCore: false }))] }] }));
    luu({ reading: g1 });
    const giu = one(`SELECT assignee_user_id AS u FROM tasks WHERE title LIKE 'Admin nhận thông tin%' AND class_id = ? ORDER BY id DESC LIMIT 1`, x.X).u as number, [k1, k2] = khac(ad, giu), moi = [giu, k1, k2]; doc(k1);
    const truoc = J(moi.map(tinAd)); bang(moi.map((u) => tinAd(u).length), [1, 1, 1], 'lần đầu');
    const r = luu({ listening: g2 });
    bang(moi.map((u) => tinAd(u).length), [2, 2, 2], 'lần hai'); bang(J(moi.map((u) => tinAd(u).slice(0, 1))), truoc, 'tin lần đầu');
    for (const u of moi) { const m = tinAd(u)[1].body as string; assert(m.includes('Listening') && !m.includes('Reading'), m); }
    lam(() => pc.hoanTacLuu(HEAD, { lo: r.lo })); bang(J(moi.map(tinAd)), truoc, 'Hoàn tác lần sau');
  }));
  /** Lớp có lịch đổi GV; `cu` = đổi tin của `u` thành như gửi trước Đợt 92 (khoá dừng ở chi nhánh, không HV). */
  const dungDoi = () => {
    const ad = baAdmin(), x = dung('MB D92-X'), [g1, g2] = [nguoi(), nguoi()];
    const luu = (moi: Record<string, number>, tuan: string | null = TUAN) => lam(() => pc.luuPhanCong(HEAD, { hieuLuc: tuan ? { loai: 'tuan', tuanId: week.ensurePeriod(tuan).id } : { loai: 'hom-nay' }, lop: [{ classId: x.X, banGiao: Object.fromEntries(Object.keys(moi).map((m) => [m, true])),
      slots: [{ userId: x.A, skill: null, isCore: true }, ...['listening', 'reading', 'writing1', 'writing2', 'speaking'].map((m) => ({ userId: moi[m] ?? (['listening', 'speaking'].includes(m) ? x.A : x.C), skill: m, isCore: false }))] }] }));
    luu({ reading: g1 });
    const giu = one(`SELECT assignee_user_id AS u FROM tasks WHERE title LIKE 'Admin nhận thông tin%' AND class_id = ? ORDER BY id DESC LIMIT 1`, x.X).u as number, u = khac(ad, giu)[0];
    const cu = () => { for (const r of tin(u, 'nt-ad:')) chay('UPDATE notifications SET dedup_key = ? WHERE id = ?', r.dedup_key.split(':').slice(0, 3).join(':'), r.id); xoaNho(); };
    return { x, g1, g2, u, luu, cu };
  };
  const nhan = (u: number) => tinAd(u).map((m) => [/^(Cập nhật|Đã huỷ) · /.exec(m.title)?.[1] ?? '', !!m.read_at]);
  check('92-4f · Admin: tin Đổi GV gửi trước Đợt 92 đã đọc, đổi tuần hai lần thì hai tin Cập nhật, không có "Đã huỷ"; huỷ thật mới báo huỷ', thu(() => {
    const { u, g1, x, luu, cu } = dungDoi(); cu(); doc(u);
    luu({ reading: g1 }, addDays(T2, 14)); bang(nhan(u), [['', true], ['Cập nhật', false]], 'đổi tuần lần một'); doc(u);
    luu({ reading: g1 }, addDays(T2, 21)); bang(nhan(u), [['', true], ['Cập nhật', true], ['Cập nhật', false]], 'đổi tuần lần hai'); doc(u);
    const ids = all(`SELECT id FROM doi_phan_cong WHERE class_id = ? AND trang_thai = 'cho'`, x.X).map((r) => r.id as number);
    lam(() => pc.huyCho(HEAD, ids)); bang(nhan(u).slice(3), [['Đã huỷ', false]], 'huỷ thật');
  }));
  check('92-4g · Admin: tin Đổi GV gửi trước Đợt 92 không chặn, không nuốt môn đổi ở lần sau: môn mới là tin riêng, tin cũ y nguyên', () => { for (const daDoc of [true, false]) thu(() => {
    const { u, g1, g2, luu, cu } = dungDoi(); cu(); if (daDoc) doc(u);
    const truoc = J(tinAd(u)); luu({ reading: g1, listening: g2 });
    const ds = tinAd(u); bang([ds.length, J(ds.slice(0, 1))], [2, truoc], `đã đọc: ${daDoc}`);
    assert(ds[1].body.includes('Listening') && !ds[1].body.includes('Reading') && !/^Cập nhật/.test(ds[1].title), J(ds[1]));
  })(); });
  check('92-4h · Admin: sửa lịch đổi GV còn chờ (GV khác, tuần khác) khi tin chưa đọc thì sửa đúng tin đó, như đổi tuần của HV', thu(() => {
    const { u, g2, luu } = dungDoi(), [truoc] = tinAd(u);
    luu({ reading: g2 }, addDays(T2, 14));
    const ds = tinAd(u); bang([ds.length, ds[0].id, !!ds[0].read_at, ds[0].body !== truoc.body], [1, truoc.id, false, true], 'sửa lịch chờ');
  }));
  check('92-4i · Admin: môn vừa đổi xong (có hiệu lực hôm nay) mà đổi tiếp ở lần lưu khác là lần đổi mới: tin riêng, tin trước y nguyên', thu(() => {
    const { u, g1, g2, luu } = dungDoi();
    luu({ reading: g1 }, null); const truoc = J(tinAd(u));
    luu({ reading: g2 }, addDays(T2, 14));
    const ds = tinAd(u); bang([ds.length, J(ds.slice(0, -1))], [JSON.parse(truoc).length + 1, truoc], 'lần đổi mới');
  }));

  // ---------------------------------------------------------------- N638: xem được đủ tin cũ
  const tb: any = await import('../platform/thongBao.ts');
  const dm: any = await import('../../../shared/domain/index.ts');
  /** Tin tạo lúc `gio` giờ VN của ngày cách hôm nay `lui` ngày. */
  const gieo = (u: number, lui: number, gio = '09:00:00.000', o: { doc?: boolean; duong?: string; khoa?: string; dd?: boolean } = {}) => Number(chay(`INSERT INTO notifications (user_id, kind, title, dedup_key, duong, created_at, read_at, danh_dau) VALUES (?, 'thu_92', 'Thử', ?, ?, ?, ?, ?)`,
    u, o.khoa ?? `n638:${++so}`, o.duong ?? null, new Date(`${addDays(TODAY, -lui)}T${gio}+07:00`).toISOString(), o.doc ? NOW : null, o.dd ? 1 : 0).lastInsertRowid);
  const trang = (u: number, truoc?: any, tab = 'tat-ca', nav: any = null) => lam(() => tb.trangTin(loadP(u), tab, truoc ? dm.mocTin(truoc) : undefined, nav));
  const loadP = (await import('../permissions.ts') as any).loadPrincipal;
  const id = (r: any) => r.ds.map((x: any) => x.id) as number[];
  /** Bấm Xem thêm tới hết: id từng lần. */
  const toiHet = (u: number, tab = 'tat-ca', nav: any = null) => { const ra: number[][] = []; let r = trang(u, undefined, tab, nav); ra.push(id(r)); while (r.con) { r = trang(u, r.ds.at(-1), tab, nav); ra.push(id(r)); assert(ra.length < 200, 'không dừng'); } return ra; };

  check('92-5a · mở chuông: 8 tin mới nhất theo giờ, tin chưa đọc cũ không nhảy lên; ít hơn 8 tin thì hết luôn; không có tin thì rỗng', thu(() => {
    const u = nguoi(); chay('DELETE FROM notifications WHERE user_id = ?', u);
    bang([trang(u).ds, trang(u).con, trang(u).chuaDoc], [[], false, []], 'không tin');
    const cu = gieo(u, 5), moi = [4, 3, 2, 1, 0].map((l) => gieo(u, l, '09:00:00.000', { doc: true }));
    bang([id(trang(u)), trang(u).con, trang(u).chuaDoc], [[...moi].reverse().concat(cu), false, [cu]], 'sáu tin');
    for (let i = 0; i < 4; i++) moi.push(gieo(u, 0, `10:00:0${i}.000`, { doc: true }));
    bang([id(trang(u)), trang(u).con, trang(u).chuaDoc], [[...moi].reverse().slice(0, 8), true, [cu]], 'mười tin');
  }));
  check('92-5b · Xem thêm lần đầu: đủ tin 7 ngày gần nhất; mỗi lần sau thêm 7 ngày tính từ tin cũ kế tiếp; qua khoảng trống dài vẫn ra tin; hết tin thì hết nút', thu(() => {
    const u = nguoi(); chay('DELETE FROM notifications WHERE user_id = ?', u);
    const dau = Array.from({ length: 8 }, (_, i) => gieo(u, 0, `10:00:0${i}.000`)).reverse();
    const tuan = [1, 3, 6].map((l) => gieo(u, l, '00:00:00.000')), ke = [gieo(u, 7, '23:59:59.000'), gieo(u, 13, '00:00:00.000')], xa = [gieo(u, 14, '23:59:59.000')], rat = [gieo(u, 80), gieo(u, 86)], cuoi = [gieo(u, 87)];
    bang(toiHet(u), [dau, tuan, ke, xa, rat, cuoi], 'từng lần bấm');
  }));
  check('92-5c · 8 tin đầu trải quá 7 ngày: lần bấm đầu lấy 7 ngày tính từ tin kế tiếp', thu(() => {
    const u = nguoi(); chay('DELETE FROM notifications WHERE user_id = ?', u);
    const ds = [0, 2, 4, 6, 8, 10, 12, 14, 16, 18, 22, 23].map((l) => gieo(u, l));
    bang(toiHet(u), [ds.slice(0, 8), ds.slice(8, 11), ds.slice(11)], 'từng lần bấm');
  }));
  check('92-5d · một tuần quá nhiều tin, nhiều tin cùng giờ: chia trang, không cắt lặng, không lặp, không sót; tin mới đến giữa hai lần bấm không làm lệch', thu(() => {
    const u = nguoi(); chay('DELETE FROM notifications WHERE user_id = ?', u);
    for (let i = 0; i < 450; i++) gieo(u, i % 3, '09:00:00.000');
    const dau = trang(u), t1 = trang(u, dau.ds.at(-1)); gieo(u, 0, '12:00:00.000');
    const t2 = trang(u, t1.ds.at(-1)), t3 = trang(u, t2.ds.at(-1)), ra = [dau, t1, t2, t3].flatMap(id);
    bang([t1.ds.length, t2.ds.length, t3.ds.length, t3.con, ra.length, new Set(ra).size], [200, 200, 42, false, 450, 450], 'chia trang');
    bang(tb.thongBaoCua(u).length, 451, 'cả danh sách');
  }));
  check('92-5e · ba tab như nhau; chưa đọc của tab và số Đang theo dõi đếm đủ cả tin chưa tải', thu(() => {
    const u = nguoi(), TD = '/cong-viec?theo-doi=van_hanh:1'; chay('DELETE FROM notifications WHERE user_id = ?', u);
    const td = Array.from({ length: 30 }, (_, i) => gieo(u, 20 + i, '09:00:00.000', { duong: TD, dd: i % 2 === 0 })), thuong = Array.from({ length: 12 }, (_, i) => gieo(u, 0, `10:00:${10 + i}.000`, { doc: i > 5 }));
    const r = trang(u); bang([r.ds.length, r.chuaDoc.length, [...r.theoDoi].sort((a: number, b: number) => a - b)], [8, 36, td], 'Tất cả');
    const rt = trang(u, undefined, 'theo-doi'); bang([id(rt), rt.chuaDoc.length, rt.con], [td.slice(0, 8), 30, true], 'Đang theo dõi');
    bang(toiHet(u, 'theo-doi').flat(), td, 'Đang theo dõi tới hết'); bang(toiHet(u, 'danh-dau').flat(), td.filter((_, i) => i % 2 === 0), 'Đã đánh dấu tới hết');
    bang(toiHet(u).flat(), [...[...thuong].reverse(), ...td], 'Tất cả tới hết');
  }));
  check('92-5f · Góc nhìn khác vai gốc: chỉ tin vai đó mở được, đủ 8 tin và đếm theo đúng các tin đó; mốc trang hỏng thì báo lỗi', thu(() => {
    const u = nguoi(); chay('DELETE FROM notifications WHERE user_id = ?', u);
    const mo = Array.from({ length: 20 }, (_, i) => { gieo(u, i, '10:00:00.000', { duong: '/quan-tri' }); return gieo(u, i, '09:00:00.000', { duong: '/cong-viec' }); });
    const nav = { work: true }, r = trang(u, undefined, 'tat-ca', nav);
    bang([id(r), r.con, r.chuaDoc.length], [mo.slice(0, 8), true, 20], 'mở'); bang(toiHet(u, 'tat-ca', nav).flat(), mo, 'tới hết');
    for (const sai of ['x', '2027-01-01', '2027-01-01T00:00:00.000Z_', '_1']) { let ma = 0; try { tb.trangTin(loadP(u), 'tat-ca', sai); } catch (e: any) { ma = e?.status ?? 0; } bang(ma, 400, sai); }
  }));
  check('92-5g · ghép bản mới tải với tin đã xem thêm: liền mạch thì giữ tin đã tải, có khoảng trống thì về bản mới, không giấu tin', () => {
    const t1 = (i: number) => ({ id: i, created_at: new Date(Date.UTC(2027, 0, 1, 0, 0, i)).toISOString() }), ds = (...xs: number[]) => xs.map(t1);
    const ghep = (moi: any, da: any) => { const r = dm.ghepTrangTin(moi, da); return [r.ds.map((x: any) => x.id), r.con]; };
    bang(ghep({ ds: ds(9, 8), con: true }, undefined), [[9, 8], true], 'chưa xem thêm');
    bang(ghep({ ds: ds(11, 10, 9), con: true }, { ds: ds(9, 8, 7, 6), con: false }), [[11, 10, 9, 8, 7, 6], false], 'liền mạch');
    bang(ghep({ ds: ds(20, 19, 18), con: true }, { ds: ds(9, 8, 7), con: false }), [[20, 19, 18], true], 'khoảng trống');
    bang(ghep({ ds: ds(3), con: false }, { ds: ds(9, 8, 3), con: false }), [[3], false], 'bản mới là tất cả');
  });
  await checkAsync('92-5h · trang mở từ trước Đợt 92: `/notifications` vẫn trả mảng (≤ 200 tin mới nhất) ở cả ba tab; `/notifications/trang` trả { ds, con, chuaDoc, theoDoi }; vô hiệu "/notifications" làm mới cả đường mới', async () => {
    const { createApp }: any = await import('../app.ts'), { createSession }: any = await import('../auth.ts'), api: any = await import('../../../web/src/lib/api.ts');
    const may = createApp().listen(0), cookie = `pisa_demo_session=${createSession(HEAD.userId)}`;
    const goi = async (url: string) => { const r = await fetch(`http://127.0.0.1:${may.address().port}/api${url}`, { headers: { cookie } }); return { ma: r.status, json: await r.json() as any }; };
    try {
      for (const tab of ['', 'tat-ca', 'theo-doi', 'danh-dau']) {
        const q = tab && `?tab=${tab}`, cu = await goi(`/notifications${q}`), moi = await goi(`/notifications/trang${q}`);
        assert(cu.ma === 200 && Array.isArray(cu.json) && cu.json.length <= 200, `đường cũ ${q}: ${cu.ma}`);
        bang([moi.ma, Object.keys(moi.json), moi.json.ds.map((x: any) => x.id)], [200, ['ds', 'con', 'chuaDoc', 'theoDoi'], cu.json.slice(0, 8).map((x: any) => x.id)], `đường mới ${q}`);
      }
      bang((await goi('/notifications/trang?truoc=hong')).ma, 400, 'mốc hỏng');
    } finally { may.close(); xoaNho(); }
    for (const d of ['/notifications/trang', '/notifications/trang?tab=danh-dau', '/notifications/trang?tab=theo-doi']) assert(api.khopTienTo(d, '/notifications'), d);
    assert(api.khopTienTo('/notifications/trang?tab=danh-dau', '/notifications/trang?tab=danh-dau') && !api.khopTienTo('/notifications/trang', '/notifications/trang?tab=danh-dau'), 'đánh dấu chỉ làm mới tab Đã đánh dấu');
  });
}
