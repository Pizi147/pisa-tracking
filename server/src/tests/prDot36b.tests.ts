/**
 * Đợt 36b (N487 ③, viec-sot A3 · A7): phân công GV ở ô trống thì chọn là lưu; Hoàn tác "Học tiếp có đổi lớp" còn sau khi mở lại trang.
 * Phần B3 (dời riêng một MT) ở `prDoiLuotSau.tests.ts`.
 */
import { readFileSync } from 'node:fs';
import type { YThucTestKit } from './yThuc.tests.ts';

export async function runPrDot36bTests(t: YThucTestKit) {
  const { check, checkAsync, assert, conn, TODAY, P, addDays } = t as any;
  const { xoaNho, soCauSql }: any = await import('../platform/nguCanhRequest.ts');
  const intake: any = await import('../classes/intake.ts');
  const week: any = await import('../platform/week.ts');
  const accounts: any = await import('../platform/accounts.ts');
  const pc: any = await import('../classes/phanCongGv.ts');
  const { HOAN_TAC_PHUT }: any = await import('../platform/ghiDao.ts');
  const { createApp } = await import('../app.ts');
  const dm: any = await import('../../../shared/domain/index.ts');
  console.log('\nĐỢT 36b — chọn là lưu, Hoàn tác đổi lớp');

  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const one = (sql: string, ...a: unknown[]) => all(sql, ...a)[0];
  const MB = one(`SELECT id FROM branches WHERE code = 'MB'`).id as number;
  const QL = P.mbManager, NOW = new Date().toISOString(), T2 = week.mondayOf(TODAY) as string;
  let so = 0;
  const nguoi = (role = 'teacher') => accounts.createAccount(P.admin, { email: `d36b.${++so}${accounts.EMAIL_SUFFIX}`, password: 'matkhau-d36b', fullName: `Thử D36B ${so}`, roles: [{ role, branches: ['MB'] }] }).userId as number;
  const lop = (o: Record<string, number> = {}) => {
    const start = addDays(T2, -70);
    const id = intake.createClass(P.admin, { code: `MB D36B-${++so}`, branchId: MB, kind: 'FT', isFastTrack: true, route: 'LT1', startDate: start, startPeriodId: week.ensurePeriod(start).id }).id as number;
    for (const [k, u] of Object.entries(o)) conn.prepare(`INSERT INTO teacher_assignments (user_id, class_id, skill, is_core, effective_from, status, created_at) VALUES (?,?,?,?,'2026-01-01','active',?)`).run(u, id, k === 'gvcn' ? null : k, k === 'gvcn' ? 1 : 0, NOW);
    return id;
  };

  /* ---------------------------------------------------------------- Việc 3 · luật chọn là lưu */
  check('D36B-1 · luuNgayDuoc: ô trống, chọn một người, không gì khác → lưu ngay; mọi trường hợp khác → đường cũ', () => {
    const dung = { oTrong: true, coLichCho: false, nhieuNguoi: false, chon: 5, loi: null, dongCoNhap: false };
    assert(dm.luuNgayDuoc(dung) === true, 'ô trống phải lưu ngay');
    for (const [ten, x] of Object.entries({
      'ô đang có người': { oTrong: false }, 'có người chờ thay từ tuần sau': { coLichCho: true }, 'ô nhiều người': { nhieuNguoi: true },
      'bỏ chọn': { chon: null }, 'có câu lỗi luật': { loi: 'Phải dạy ít nhất một kỹ năng' }, 'dòng đang có nháp': { dongCoNhap: true },
    })) assert(dm.luuNgayDuoc({ ...dung, ...x }) === false, ten);
  });
  check('D36B-2 · oTrongPc: ô gộp FOU chỉ trống khi mọi môn trong ô đều trống', () => {
    const o = dm.oPhanCong('FOU', ['listening', 'reading', 'writing', 'speaking'], { tach: false });
    const gop = o.find((x: any) => x.gop), p = o.find((x: any) => x.khoa === 'speaking');
    assert(dm.oTrongPc(gop, { gvcn: 1, speaking: 2 }) && !dm.oTrongPc(p, { speaking: 2 }), 'trống / có người');
    for (const k of gop.gop) assert(!dm.oTrongPc(gop, { [k]: 3 }), `${k} đã có người thì ô gộp không trống`);
  });

  /* ---------------------------------------------------------------- Việc 3 · máy chủ (đường sẵn có) */
  check('D36B-3 · chọn liền hai ô trống bằng phiên bản vừa trả → không 409; Hoàn tác theo lo: ô trống lại, tin và dòng đổi sinh kèm cũng hết', () => {
    conn.exec('BEGIN IMMEDIATE');
    try {
      const A = nguoi(), B = nguoi(), C = nguoi(), X = lop({ gvcn: A, listening: A });
      const doc = () => all(`SELECT user_id, skill, is_core FROM teacher_assignments WHERE class_id = ? AND status = 'active' ORDER BY id`, X).map((r) => ({ userId: r.user_id, skill: r.skill, isCore: r.is_core === 1 }));
      const o = (k: string) => doc().find((s) => s.skill === k)?.userId ?? null;
      const luu = (skill: string, u: number, phienBan: string) => { xoaNho(); const r = pc.luuPhanCong(QL, { hieuLuc: { loai: 'hom-nay' }, lop: [{ classId: X, slots: [...doc(), { userId: u, skill, isCore: false }], phienBan }] }); xoaNho(); return r; };
      const tin = (u: number) => one('SELECT COUNT(*) n FROM notifications WHERE user_id = ?', u).n as number;
      const viec = () => ['ban_giao_gv', 'viec_nhan_tin'].map((b) => one(`SELECT COUNT(*) n FROM ${b}`).n).join();
      const truoc = viec();
      xoaNho();
      const pb0 = pc.trangPhanCongGv(QL, MB).lop.find((l: any) => l.id === X).phienBan as string;
      const r1 = luu('reading', B, pb0), r2 = luu('writing1', C, r1.lop[0].phienBan);
      assert(o('reading') === B && o('writing1') === C && r1.viec === 0 && r2.viec === 0 && viec() === truoc, `đã lưu hai ô, không việc bàn giao: ${JSON.stringify([r1, r2, viec(), truoc])}`);
      assert(tin(B) === 1 && tin(C) === 1, `mỗi người mới một tin nhận lớp: ${tin(B)} ${tin(C)}`);
      let ma = 0; try { luu('speaking', C, pb0); } catch (e: any) { ma = e.status; }
      assert(ma === 409, `phiên bản cũ phải 409: ${ma}`);
      conn.exec('SAVEPOINT mot');
      pc.hoanTacLuu(QL, { lo: r1.lo }); xoaNho();
      assert(o('reading') === null && o('writing1') === C && tin(B) === 0 && tin(C) === 1, 'Hoàn tác lần một: chỉ ô đó trống lại, tin của người đó hết');
      conn.exec('ROLLBACK TO mot'); xoaNho();
      for (const r of [r2, r1]) { pc.hoanTacLuu(QL, { lo: r.lo }); xoaNho(); }
      assert(o('reading') === null && o('writing1') === null && tin(B) === 0 && tin(C) === 0 && !one('SELECT 1 x FROM doi_phan_cong WHERE class_id = ?', X) && viec() === truoc,
        'Hoàn tác cả hai: không còn dòng đổi, tin, việc');
    } finally { conn.exec('ROLLBACK'); xoaNho(); }
  });

  const TVV = nguoi('consultant');
  const em = (classId: number) => {
    const sid = Number(conn.prepare(`INSERT INTO students (student_code, full_name, normalized_name, branch_id, status, created_at) VALUES (?,?,?,?, 'active', ?)`)
      .run(`PISA-D36B-${++so}`, `Học viên D36B ${so}`, `hoc vien d36b ${so}`, MB, NOW).lastInsertRowid);
    const bd = addDays(T2, -70);
    conn.prepare(`INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?,?, 'active', ?, ?)`).run(sid, classId, bd, NOW);
    const cy = Number(conn.prepare(`INSERT INTO learning_cycles (student_id, seq, route, programme_code, target_score, start_period_id, started_at, status, created_at) VALUES (?,1,'LT1','FT',6.5,?,?, 'active', ?)`)
      .run(sid, week.ensurePeriod(bd).id, bd, NOW).lastInsertRowid);
    return { sid, cy };
  };
  /* Phân công của một lớp, đọc thẳng DB (không qua bộ nhớ request). */
  const pcLop = (X: number) => {
    const doc = () => all(`SELECT user_id, skill, is_core FROM teacher_assignments WHERE class_id = ? AND status = 'active' ORDER BY id`, X).map((r) => ({ userId: r.user_id as number, skill: r.skill as string | null, isCore: r.is_core === 1 }));
    const luu = (slots: { userId: number; skill: string | null; isCore: boolean }[]) => { xoaNho(); const r = pc.luuPhanCong(QL, { hieuLuc: { loai: 'hom-nay' }, lop: [{ classId: X, slots }] }); xoaNho(); return r as { lo: number }; };
    return { doc, o: (k: string) => doc().find((s) => (s.isCore ? 'gvcn' : s.skill) === k)?.userId ?? null, luu,
      dat: (k: string, u: number) => luu([...doc(), { userId: u, skill: k === 'gvcn' ? null : k, isCore: k === 'gvcn' }]) };
  };
  const hoanTac = (lo: number) => { xoaNho(); try { conn.exec('SAVEPOINT ht'); pc.hoanTacLuu(QL, { lo }); conn.exec('RELEASE ht'); return null; } catch (e: any) { conn.exec('ROLLBACK TO ht'); conn.exec('RELEASE ht'); return e; } finally { xoaNho(); } };
  const anh = () => ['teacher_assignments', 'doi_phan_cong', 'sos_cases', 'sos_case_history', 'case_interventions', 'viec_han_lan', 'notifications', 'viec_nhan_tin', 'ban_giao_gv', 'nghia_vu']
    .map((b) => `${b}: ${JSON.stringify(all(`SELECT * FROM ${b} ORDER BY rowid`).map(({ sua_luc: _bo, ...r }) => r))}`);
  const khac = (a: string[], b: string[]) => a.filter((x, i) => x !== b[i]).map((x) => x.split(':')[0]).join(', ');
  const thu = (f: () => void) => () => { conn.exec('BEGIN IMMEDIATE'); try { f(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };

  check('D36B-7 · điền liền hai ô trống rồi Hoàn tác theo thứ tự nào cũng được cả hai, trả đủ như trước', thu(() => {
    const A = nguoi(), B = nguoi(), C = nguoi(), X = lop({ gvcn: A, listening: A }), l = pcLop(X), truoc = anh();
    for (const xuoi of [true, false]) {
      const lo = [l.dat('reading', B).lo, l.dat('writing1', C).lo];
      for (const x of xuoi ? lo : [...lo].reverse()) { const e = hoanTac(x); assert(!e, `${xuoi ? 'xuôi' : 'ngược'}: ${e?.message}`); }
      assert(!khac(truoc, anh()), `${xuoi ? 'xuôi' : 'ngược'} còn lệch: ${khac(truoc, anh())}`);
    }
    const r1 = l.dat('reading', B), khacNguoi = l.luu(l.doc().map((s) => (s.skill === 'reading' ? { ...s, userId: C } : s)));
    assert(khacNguoi.lo && hoanTac(r1.lo)?.status === 409 && l.o('reading') === C, 'CÙNG ô đã đổi tiếp thì vẫn chặn');
  }));
  check('D36B-8 · hai lần lưu cùng đổi chủ một Case: Hoàn tác ô trước → 409 "Hoàn tác ô lưu sau trước", không đổi gì; làm đúng câu đó thì được cả hai', thu(() => {
    const A = nguoi(), B = nguoi(), C = nguoi(), D = nguoi(), X = lop({ gvcn: A, listening: A }), l = pcLop(X), { sid, cy } = em(X);
    const cid = Number(conn.prepare(`INSERT INTO sos_cases (student_id, cycle_id, category, topic, owner_user_id, status, tam, created_at, origin_kind, dedup_key) VALUES (?,?, 'writing1', 'writing1', ?, 'in_progress', 1, ?, 'teacher_report', ?)`)
      .run(sid, cy, D, NOW, `d36b:${sid}`).lastInsertRowid);
    const chu = () => one('SELECT owner_user_id u FROM sos_cases WHERE id = ?', cid).u as number;
    const truoc = anh(), r1 = l.dat('reading', B), sau1 = chu(), r2 = l.dat('writing1', C);
    assert(sau1 === A && chu() === C, `Case về GVCN rồi sang GV môn: ${sau1} ${chu()}`);
    const giua = anh(), e = hoanTac(r1.lo);
    assert(e?.status === 409 && e.message === 'Không hoàn tác được: lớp này có ô lưu sau. Hoàn tác ô lưu sau trước.', `câu lỗi: ${e?.status} ${e?.message}`);
    assert(!khac(giua, anh()), `409 mà đã đổi: ${khac(giua, anh())}`);
    /* Case bị người khác sửa sau đó: Hoàn tác ô sau cũng không gỡ được → không khuyên câu ấy. */
    conn.exec('SAVEPOINT sua'); conn.prepare('UPDATE sos_cases SET owner_user_id = ? WHERE id = ?').run(D, cid);
    assert(/^Không hoàn tác được: .*đã có thay đổi sau thao tác này/.test(hoanTac(r1.lo)?.message ?? ''), 'người khác vừa sửa Case thì giữ câu chung');
    conn.exec('ROLLBACK TO sua'); conn.exec('RELEASE sua'); xoaNho();
    for (const x of [r2.lo, r1.lo]) { const y = hoanTac(x); assert(!y, y?.message); }
    assert(!khac(truoc, anh()), `còn lệch: ${khac(truoc, anh())}`);
  }));
  check('D36B-9 · Hoàn tác thì sổ nghĩa vụ thôi ghi GV vừa gỡ', thu(() => {
    const X = one(`SELECT id FROM classes WHERE code = 'MB FT 101'`).id as number, l = pcLop(X), Z = nguoi();
    const so_ = () => all('SELECT khoa, nguoi FROM nghia_vu ORDER BY khoa').map((r) => `${r.khoa}=${r.nguoi}`), cua = (u: number) => one('SELECT COUNT(*) n FROM nghia_vu WHERE nguoi = ?', u).n as number;
    const k = ['reading', 'writing1', 'speaking', 'listening'].find((x) => l.o(x) !== null && l.o(x) !== l.o('gvcn'))!;
    l.luu(l.doc().filter((s) => s.skill !== k));
    const truoc = so_(), r = l.dat(k, Z), co = cua(Z);
    assert(co > 0, `lưu phải ghi sổ cho GV mới (ô ${k})`);
    const e = hoanTac(r.lo);
    assert(!e && cua(Z) === 0 && so_().join() === truoc.join(), `${e?.message ?? ''} còn ${cua(Z)} / ${co} dòng ghi GV đã gỡ`);
  }));
  check('D36B-10 · Hoàn tác làm GVCN không còn dạy môn nào → 409 kèm lý do, không đổi gì; Hoàn tác GVCN trước thì được', thu(() => {
    const A = nguoi(), C = nguoi(), X = lop(), l = pcLop(X), truoc = anh();
    const r1 = l.dat('reading', A), r2 = l.dat('gvcn', A), giua = anh(), e = hoanTac(r1.lo);
    assert(e?.status === 409 && /GVCN: Phải dạy ít nhất một kỹ năng.*Hoàn tác ô lưu sau trước\.$/.test(e.message), `${e?.status} ${e?.message}`);
    assert(!khac(giua, anh()) && l.o('reading') === A && l.o('gvcn') === A, `409 mà đã đổi: ${khac(giua, anh())}`);
    for (const x of [r2.lo, r1.lo]) { const y = hoanTac(x); assert(!y, y?.message); }
    assert(!khac(truoc, anh()), `còn lệch: ${khac(truoc, anh())}`);
    /* Lớp sai luật TỪ TRƯỚC (GVCN chưa dạy môn nào): Hoàn tác về đúng như cũ vẫn được. */
    const Y = lop({ gvcn: A }), y = pcLop(Y), r = y.dat('reading', A);
    assert(!hoanTac(r.lo) && y.o('reading') === null && y.o('gvcn') === A, 'về đúng như trước khi lưu');
    const s1 = y.dat('reading', A), s2 = y.dat('writing1', A);
    assert(s2.lo && !hoanTac(s1.lo) && y.o('writing1') === A && C > 0, 'GVCN còn dạy môn khác thì được');
  }));

  const doc36 = (f: string) => readFileSync(`web/src/modules/${f}`, 'utf8');
  check('D36B-11 · panel lớp: lưu ngay xong bỏ GET danh sách GV đang bay TRƯỚC khi nhận bản mới (bản cũ về sau không đè ô vừa lưu)', () => {
    const s = doc36('classes/TeacherAssignPanel.tsx'), i = s.indexOf('const luuO = async');
    assert(i > 0 && /const kq = await luuThang\([\s\S]{0,300}?quenBanXem\(`\/classes\/\$\{lop\.id\}\/teachers`\);\s*setData\(/.test(s.slice(i, i + 1500)), 'thiếu quenBanXem ngay trước setData');
  });
  check('D36B-12 · hồ sơ HV và panel Sau thi: mở lại vẫn có nút Hoàn tác khi `daoDoiLop` còn, gọi đúng đường đảo, lỗi thì hiện lý do và tải lại', () => {
    const h = doc36('students/hoSo/useThiThat.ts'), hoan = h.slice(h.indexOf('const hoanTac = async'), h.indexOf('const daMoLoTrinh'));
    assert(/\(ht = daChot\?\.ht\)[\s\S]*await \(ht \? ht\(\) : b\.daoDoiLop \? api\.post\(`\/cycles\/\$\{cycleId\}\/buoc-tiep\/hoan-tac-doi-lop`, \{ dao: b\.daoDoiLop \}\) : api\.del\(/.test(hoan), 'useThiThat gọi đường đảo');
    assert(/catch[\s\S]*setLoi\([\s\S]*if \(b\.daoDoiLop\) bt\.reload\(\)/.test(hoan), 'useThiThat lỗi thì tải lại');
    assert(/if \(KN\.every\(\(k\) => !diem\[k\]\.trim\(\) \|\| layLai\.includes\(k\)\)\) napLai\.current = cyNay\.current \?\? true;[^\n]*cy\.reload\(\)/.test(hoan), 'điểm trả về thì nạp lại ô chưa gõ (đầu khung không còn "Còn thiếu 4 kỹ năng")');
    const ps = doc36('congViec/PanelSauThi.tsx');
    assert(/b\.chon && b\.coTheChon && \(b\.hen \|\| b\.hoanTacDuoc \|\| b\.daoDoiLop\)/.test(ps), 'PanelSauThi hiện nút');
    assert(/\(daChonTruoc && !doiChon\) \|\| !b\.coTheChon\) \? \{\s*trai: tt === 'loi' \? <ChuLuu tt="loi" loi=\{loi\} \/>/.test(ps), 'PanelSauThi hiện lý do');
    assert(/!b\.hen && b\.coTheChon && \(b\.daoDoiLop \|\| \(b\.hoanTacDuoc && [^\n]*\)\) && <button[^\n]*x\.hoanTac\(\)[^\n]*\{t\('Hoàn tác'\)\}/.test(doc36('students/hoSo/KhungThiThat.tsx')), 'KhungThiThat hiện nút');
  });

  /* ---------------------------------------------------------------- Việc 4 */
  const post = (body: unknown): RequestInit => ({ method: 'POST', body: JSON.stringify(body) });
  const json = async (r: Response): Promise<any> => { const x = await r.json().catch(() => null); if (!r.ok) throw new Error(`${r.status} ${JSON.stringify(x)}`); return x; };
  const may = createApp().listen(0);
  try {
    const cong = (may.address() as any).port as number, phien = new Map<number, string>();
    const goi = async (userId: number, url: string, init: RequestInit = {}) => {
      if (!phien.has(userId)) {
        const s = await fetch(`http://127.0.0.1:${cong}/api/demo/session`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ userId }) });
        phien.set(userId, (s.headers.get('set-cookie') ?? '').split(';')[0]);
      }
      return fetch(`http://127.0.0.1:${cong}/api${url}`, { ...init, headers: { 'content-type': 'application/json', cookie: phien.get(userId)! } });
    };
    const HEAD = QL.userId as number;
    const ghiDanh = (sid: number) => one(`SELECT class_id FROM enrollments WHERE student_id = ? AND status = 'active'`, sid)?.class_id ?? null;
    /** Lớp + GVCN + HV có kết quả thi thật, lớp đích; `doi` = đã chọn Học tiếp sang lớp đích. */
    const dung = async (doi: boolean) => {
      const G = nguoi(), X = lop({ gvcn: G, listening: G }), H = nguoi(), Y = lop({ gvcn: H, listening: H }), e = em(X);
      await json(await goi(G, `/cycles/${e.cy}/outcome`, { method: 'PUT', body: JSON.stringify({ ngayThi: addDays(TODAY, -5), l: 7, r: 6.5, w: 6, s: 6.5 }) }));
      const r = await json(await goi(TVV, `/cycles/${e.cy}/buoc-tiep`, post({ chon: 'hoc_tiep', ...(doi ? { lopMoiId: Y } : {}) })));
      return { ...e, G, X, Y, r };
    };
    const doc = async (cy: number, ai = TVV) => { xoaNho(); return json(await goi(ai, `/cycles/${cy}/buoc-tiep`)); };

    await checkAsync('D36B-4 · Học tiếp + đổi lớp → đọc lại (như mở lại trang) có daoDoiLop; Hoàn tác bằng mã đó → HV về lớp cũ, bước tiếp mở lại, hết mã', async () => {
      const x = await dung(true);
      assert(ghiDanh(x.sid) === x.Y && x.r.dao, `đã sang lớp mới: ${JSON.stringify(x.r)}`);
      const bt = await doc(x.cy);
      assert(bt.daoDoiLop === String(x.r.dao) && bt.hoanTacDuoc === false, `daoDoiLop: ${bt.daoDoiLop} ≠ ${x.r.dao}`);
      const sau = await json(await goi(TVV, `/cycles/${x.cy}/buoc-tiep/hoan-tac-doi-lop`, post({ dao: bt.daoDoiLop })));
      assert(ghiDanh(x.sid) === x.X && sau.chon === null && sau.daoDoiLop === null, `về lớp cũ: ${JSON.stringify(sau)}`);
      assert((await doc(x.cy)).daoDoiLop === null, 'đã Hoàn tác → null');
    });
    await checkAsync(`D36B-5 · quá ${HOAN_TAC_PHUT} phút · HV đã đổi tiếp · người không sửa được bước tiếp → daoDoiLop null`, async () => {
      const x = await dung(true);
      assert((await doc(x.cy, x.G)).daoDoiLop === null, 'GVCN lớp cũ (không chọn được bước tiếp) không thấy mã');
      const luc = one('SELECT luc FROM ghi_dao WHERE id = ?', x.r.dao).luc as string;
      const dat = (phut: number) => conn.prepare('UPDATE ghi_dao SET luc = ? WHERE id = ?').run(new Date(Date.now() - phut * 60_000).toISOString(), x.r.dao);
      dat(HOAN_TAC_PHUT + 1);
      assert((await doc(x.cy)).daoDoiLop === null, 'quá hạn');
      conn.prepare('UPDATE ghi_dao SET luc = ? WHERE id = ?').run(luc, x.r.dao);
      assert((await doc(x.cy)).daoDoiLop === String(x.r.dao), 'còn hạn thì vẫn có');
      const Z = nguoi(), L = lop({ gvcn: Z, listening: Z });
      const { raLenh }: any = await import('../classes/lenhChuyen.ts');
      xoaNho();
      const r = raLenh(P.mbManager, { lopNguonId: x.Y, boiCanh: 'giua-khoa', tuanChung: null, dongs: [{ studentId: x.sid, huong: 'chuyen_lop', toClassId: L, tuan: TODAY, lyDo: 'Đổi tiếp' }] });
      assert(!r.failed.length && ghiDanh(x.sid) === L, `sang lớp thứ ba: ${JSON.stringify(r)}`);
      assert((await doc(x.cy)).daoDoiLop === null, 'HV đã đổi lớp tiếp');
    });
    await checkAsync('D36B-6 · Học tiếp không đổi lớp → như nay (hoanTacDuoc, daoDoiLop null, 0 câu thêm)', async () => {
      const x = await dung(false), y = await dung(true);
      const { trangThaiBuocTiep }: any = await import('../loTrinh/buocTiep.ts');
      const { loadPrincipal }: any = await import('../permissions.ts');
      const p = loadPrincipal(TVV);
      const dem = (cy: number, tim = true) => { xoaNho(); const s0 = soCauSql(), bt = trangThaiBuocTiep(p, cy, tim); return { cau: soCauSql() - s0, bt }; };
      const a = dem(x.cy), b = dem(y.cy), a0 = dem(x.cy, false), b0 = dem(y.cy, false);
      assert(a.bt.hoanTacDuoc && a.bt.daoDoiLop === null && !a.bt.lanSauGiu.length, JSON.stringify(a.bt));
      conn.prepare('UPDATE ghi_dao SET luc = ? WHERE id = ?').run('2020-01-01T00:00:00.000Z', y.r.dao);
      const c = dem(y.cy);
      console.log(`      (đo: không đổi lớp ${a0.cau} → ${a.cau} câu · đổi lớp còn hạn ${b0.cau} → ${b.cau} · quá hạn ${b0.cau} → ${c.cau})`);
      assert(a.cau === a0.cau && c.cau === b0.cau + 1 && c.bt.daoDoiLop === null, `không đổi lớp +${a.cau - a0.cau} · quá hạn +${c.cau - b0.cau}`);
    });
  } finally { may.close(); }
}
