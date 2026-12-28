/**
 * PHÉP KIỂM ĐỢT 55b (`docs/superpowers/specs/2026-12-27-dot-55/ke-hoach.md`, Việc 5): MT bị xoá thì dòng của nó ở sổ nghĩa vụ đi theo, ở MỌI đường xoá;
 * Khôi phục thì dòng về lại. SQLite cấp lại số MT vừa xoá, nên dòng sót là hạn chấm gắn nhầm sang bài của HV khác. Mỗi ca ghi trong một giao dịch rồi cuộn lại.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { emailThu } from '../seed/emailThu.ts';

export async function runPrDot55bTests(t: any) {
  const { check, assert, conn, P, TODAY, addDays, classId } = t;
  console.log('\nĐợt 55b · Sổ nghĩa vụ không giữ dòng của MT đã xoá');
  const { xoaNho, voiXacNhan } = await import('../platform/nguCanhRequest.ts');
  const { tx, chayHenNgay } = await import('../db.ts') as any;
  const intake: any = await import('../classes/intake.ts');
  const svc: any = await import('../students/students.ts');
  const { xoaHocVien } = await import('../students/xoaHocVien.ts');
  const { khoiPhucRac } = await import('../platform/khoiPhucRac.ts');
  const kh: any = await import('../keHoach/keHoachTest.ts');
  const lich: any = await import('../keHoach/hoanTacLich.ts');
  const cycles: any = await import('../fasttrack/cycles.ts');
  const doiLt: any = await import('../fasttrack/doiLoTrinh.ts');
  const htcn: any = await import('../classes/hoanTacChuyenNgay.ts');
  const lenh: any = await import('../classes/lenhChuyen.ts');
  const llt: any = await import('../classes/luatLoTrinh.ts');
  const week: any = await import('../platform/week.ts');
  const { dongChiNhanh } = await import('../ops/dongChiNhanh.ts');
  const { migratePrDot55b } = await import('../migrate/prDot55b.ts');

  const one = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const chay = (sql: string, ...a: unknown[]) => conn.prepare(sql).run(...a);
  const bang = (a: unknown, b: unknown, ten: string) => assert(JSON.stringify(a) === JSON.stringify(b), `${ten}: ${JSON.stringify(a)} ≠ ${JSON.stringify(b)}`);
  const CUON = new Error('cuộn lại');
  const that = (fn: () => void) => () => { try { xoaNho(); tx(() => { fn(); throw CUON; }); } catch (e) { if (e !== CUON) throw e; } finally { xoaNho(); } };
  const xong = <T>(kq: T): T => { chayHenNgay(); xoaNho(); return kq; };
  const HEAD = P.mbManager, FT = classId('MB FT 101') as number;
  let so = 0;
  const hvFt = () => {
    const ten = `Thử D55b ${++so}`;
    const r = xong(intake.commitIntake(HEAD, { classId: FT, rows: [{ fullName: ten, target: 6.5, email: emailThu(), dob: '2010-01-01' }], idempotencyKey: `d55b-${so}` }));
    return { sid: one('SELECT id FROM students WHERE full_name = ?', ten).id as number, nhap: r.nhap };
  };
  /** Dòng BÀI của sổ, đủ cột trừ `id` và giờ cập nhật. */
  const COT = 'khoa, kieu, chi_nhanh, lop, hoc_vien, nguoi, s_cheo, han_goc, han, tuan, pc_nhap_sau, xong_luc, nguoi_lam, khong_tinh';
  const cua = (sid: number) => all(`SELECT ${COT} FROM nghia_vu WHERE loai = 'bai' AND hoc_vien = ? ORDER BY khoa`, sid);
  const SO_LUOT = `CAST(substr(n.khoa, 5, instr(substr(n.khoa, 5), ':') - 1) AS INTEGER)`;
  const moCoi = () => all(`SELECT n.khoa FROM nghia_vu n WHERE n.loai = 'bai' AND NOT EXISTS (SELECT 1 FROM assessment_attempts a WHERE a.id = ${SO_LUOT}) ORDER BY 1`).map((r) => r.khoa as string);
  const luotCua = (sid: number) => all('SELECT id FROM assessment_attempts WHERE student_id = ? ORDER BY id', sid).map((r) => r.id as number);
  /** Làm rồi hoàn tác: lần làm thêm MT có dòng sổ; xong thì không dòng nào mồ côi, dòng của HV như trước. */
  const vong = (ten: string, sid: number, lam: () => any, hoan: (kq: any) => void) => {
    const truoc = cua(sid), luot = new Set(luotCua(sid));
    const kq = xong(lam());
    const them = luotCua(sid).filter((x) => !luot.has(x));
    assert(them.length > 0 && them.some((x) => cua(sid).some((d) => d.khoa.startsWith(`bai:${x}:`))), `${ten}: tiền đề, lần làm phải thêm MT có dòng sổ`);
    xong(hoan(kq));
    bang(moCoi(), [], `${ten}: dòng của MT đã xoá`);
    bang(cua(sid), truoc, `${ten}: dòng của HV`);
  };

  check('55b-0 · bộ mẫu không có dòng sổ mồ côi', () => bang(moCoi(), [], 'mồ côi'));

  check('55b-1 · Hoàn tác Lộ trình mới (Học lại sang lớp khác): MT của lộ trình vừa gỡ không để lại dòng', that(() => {
    const { sid } = hvFt();
    xong(svc.setStudentStatus(HEAD, sid, 'finished', addDays(TODAY, -5), 'Nghỉ học'));
    vong('Lộ trình mới', sid, () => svc.hocLai(HEAD, sid, { lopMoiId: classId('MB FT 102'), mucTieu: 6.5 }), () => svc.hoanTacHocLai(HEAD, sid));
  }));

  check('55b-2 · Hoàn tác xếp lịch Test (MT vừa tạo) và Hoàn tác đổi lộ trình', that(() => {
    const { sid } = hvFt(), pid = (k: number) => week.ensurePeriod(week.mondayOf(addDays(TODAY, 7 * k))).id as number;
    const so1 = one('SELECT COALESCE(MAX(attempt_no), 0) + 1 n FROM assessment_attempts WHERE student_id = ?', sid).n as number;
    vong('Xếp lịch Test', sid, () => voiXacNhan(() => kh.xepHangLoat(HEAD, { classId: FT, attemptNo: so1, studentIds: [sid], tuan: Object.fromEntries(['listening', 'reading', 'writing', 'speaking'].map((k) => [k, pid(40)])), force: true, lyDo: 'Thử' })),
      (r) => lich.hoanTacXep(HEAD, r.dao));
    const cy = one(`SELECT id, route FROM learning_cycles WHERE student_id = ? AND status = 'active'`, sid);
    /* Bỏ các MT sau MT đầu (cả dòng sổ) để lần đổi lộ trình phải tạo lại MT. */
    const rt = one(`SELECT code FROM routes WHERE status = 'active' AND code NOT IN (?, 'KHAC') ORDER BY seq DESC LIMIT 1`, cy.route).code;
    for (const id of luotCua(sid).slice(1)) {
      for (const b of ['attempt_schedule_history', 'attempt_skills']) chay(`DELETE FROM ${b} WHERE attempt_id = ?`, id);
      chay(`DELETE FROM nghia_vu WHERE khoa GLOB 'bai:' || ? || ':*'`, id); chay('DELETE FROM assessment_attempts WHERE id = ?', id);
    }
    xoaNho();
    vong('Đổi lộ trình', sid, () => doiLt.doiLoTrinh(HEAD, cy.id, { route: rt }), (r) => doiLt.hoanTacDoiLoTrinh(HEAD, cy.id, r.dao));
  }));

  check('55b-3 · Hoàn tác chuyển lớp "Ngay hôm nay" (lớp thường sang Fast Track, sinh MT mới)', that(() => {
    const sid = one(`SELECT e.student_id id FROM enrollments e JOIN classes c ON c.id = e.class_id JOIN learning_cycles y ON y.student_id = e.student_id AND y.status = 'active'
      WHERE e.status = 'active' AND c.code = 'MB FOU 12' ORDER BY e.id LIMIT 1`).id as number;
    const enr = llt.lopHienTaiCua(sid), dich = llt.lopDichHopLe(FT, enr.class_id);
    const { boiCanh, huong } = llt.huongChuyenMotEm(enr, dich, TODAY, llt.tuCuoiKhoaCua(enr, TODAY, undefined));
    vong('Chuyển lớp', sid, () => voiXacNhan(() => htcn.chuyenNgayCoHoanTac(HEAD, sid, [enr.class_id, dich.id], () => lenh.raLenh(HEAD, { lopNguonId: enr.class_id, boiCanh, tuanChung: TODAY,
      dongs: [lenh.dongTuBody({ studentId: sid, huong, toClassId: dich.id, lyDo: 'Thử', mucTieu: 6.5 })] }), (x: any) => x.daChuyen.includes(sid))),
    (r) => htcn.hoanTacChuyenNgay(HEAD, sid, r.dao));
  }));

  check('55b-4 · Xoá HV, Hoàn tác Thêm HV: dòng đi cùng HV; Khôi phục: dòng về đúng như trước, cả hạn gốc', that(() => {
    const { sid } = hvFt();
    chay(`UPDATE nghia_vu SET han_goc = '2026-01-05' WHERE hoc_vien = ? AND kieu = 'reading'`, sid);   // hạn đã dời: hạn gốc khác hạn
    const truoc = cua(sid); assert(truoc.length > 0, 'tiền đề: HV có dòng sổ');
    const r = xong(xoaHocVien(HEAD, sid)); bang([moCoi(), cua(sid)], [[], []], 'xoá HV');
    xong(khoiPhucRac(HEAD, r.thungRacId)); bang([moCoi(), cua(sid)], [[], truoc], 'khôi phục');
    const b = hvFt(); assert(cua(b.sid).length > 0, 'tiền đề'); xong(intake.hoanTacNhap(HEAD, b.nhap)); bang([moCoi(), cua(b.sid)], [[], []], 'Hoàn tác Thêm HV');
  }));

  check('55b-5 · số MT đã xoá được cấp cho HV khác: HV mới có hạn gốc của mình; Khôi phục HV cũ thì dòng về với số MT mới, không đụng dòng của HV mới', that(() => {
    const { sid } = hvFt();
    chay(`UPDATE nghia_vu SET han_goc = '2026-01-05' WHERE hoc_vien = ?`, sid);
    const luot = luotCua(sid), truoc = cua(sid), r = xong(xoaHocVien(HEAD, sid));
    const b = hvFt().sid, cuaB = cua(b);
    assert(luotCua(b).some((x) => luot.includes(x)), 'tiền đề: SQLite cấp lại số MT');
    assert(cuaB.length > 0 && cuaB.every((d) => d.han_goc === d.han), `HV mới nhận hạn gốc của HV cũ: ${JSON.stringify(cuaB[0])}`);
    const ve = xong(khoiPhucRac(HEAD, r.thungRacId)).doiTuongId, bo = (ds: any[]) => ds.map((d) => ({ ...d, khoa: d.kieu, hoc_vien: 0 })).map((d) => JSON.stringify(d)).sort();
    bang([moCoi(), cua(b), bo(cua(ve))], [[], cuaB, bo(truoc)], 'sau khôi phục');
    const luotVe = new Set(luotCua(ve)); assert(cua(ve).every((d) => luotVe.has(Number(d.khoa.split(':')[1]))), 'dòng trỏ số MT mới');
  }));

  check('55b-6 · HV xoá trước bản này (mục Đã xoá không có dòng sổ): Khôi phục vẫn dựng lại dòng', that(() => {
    const { sid } = hvFt(), truoc = cua(sid), r = xong(xoaHocVien(HEAD, sid));
    const m = one('SELECT du_lieu FROM thung_rac WHERE id = ?', r.thungRacId), du = JSON.parse(m.du_lieu);
    chay('UPDATE thung_rac SET du_lieu = ? WHERE id = ?', JSON.stringify({ ...du, ban: du.ban.filter((b: any) => b.bang !== 'nghia_vu') }), r.thungRacId);
    xong(khoiPhucRac(HEAD, r.thungRacId)); bang([moCoi(), cua(sid)], [[], truoc], 'khôi phục mục cũ');
  }));

  check('55b-7 · Đóng chi nhánh: không dòng mồ côi, dòng của chi nhánh khác còn đủ', that(() => {
    const luu = fs.mkdtempSync(path.join(os.tmpdir(), 'd55b-'));
    try {
      const HD = one(`SELECT id FROM branches WHERE code = 'HD'`).id, khac = () => all('SELECT khoa FROM nghia_vu WHERE chi_nhanh IS NOT ? ORDER BY khoa', HD).length, truoc = khac();
      dongChiNhanh('HD', luu); xoaNho(); bang([moCoi(), khac()], [[], truoc], 'sau khi đóng');
    } finally { fs.rmSync(luu, { recursive: true, force: true }); }
  }));

  // ---------------------------------------------------------------- Dọn dữ liệu cũ
  const BANG_LUU = 'nghia_vu_luu';
  check('55b-8 · migrate: chỉ dọn dòng trỏ MT không còn và dòng cũ dưới số MT đã cấp cho HV khác; không chắc thì để; chép đủ để lùi; lần hai không áp gì', that(() => {
    const { sid } = hvFt(), a = luotCua(sid)[0], tatCa = () => all('SELECT * FROM nghia_vu ORDER BY khoa').map((r) => JSON.stringify({ ...r, id: 0 }));
    chay('UPDATE assessment_attempts SET created_at = ? WHERE id = ?', '2026-09-10T00:00:00.000Z', a);
    const goc = tatCa();
    const dong = (khoa: string, hv: number, capNhat: string, loai = 'bai') => Number(chay(`INSERT INTO nghia_vu (loai, kieu, khoa, hoc_vien, han_goc, han, tuan, cap_nhat) VALUES (?, 'thu', ?, ?, '2026-09-01', '2026-09-01', '2026-08-31', ?)`, loai, khoa, hv, capNhat).lastInsertRowid);
    const thua = [dong('bai:9999991:reading', 999999, '2026-09-01T00:00:00.000Z'), dong('bai:9999991:thu', sid, '2026-09-01T00:00:00.000Z'), dong(`bai:${a}:thu1`, 999999, '2026-09-01T00:00:00.000Z')];
    const giu = [dong(`bai:${a}:thu2`, 999999, '2026-09-20T00:00:00.000Z'), dong(`bai:${a}:thu3`, sid, '2026-09-01T00:00:00.000Z'), dong('viec:cause:9999991', 999999, '2026-09-01T00:00:00.000Z', 'viec')];
    const day = tatCa(), ap: string[] = [];
    migratePrDot55b(conn, ap);
    bang(thua.map((id) => !!one('SELECT 1 FROM nghia_vu WHERE id = ?', id)), [false, false, false], 'dòng thừa đã dọn');
    bang(giu.map((id) => !!one('SELECT 1 FROM nghia_vu WHERE id = ?', id)), [true, true, true], 'dòng không chắc, dòng việc: để nguyên');
    const con = new Set(tatCa()); assert(goc.every((d) => con.has(d)), 'mất dòng của MT còn sống');
    assert(ap.length === 1 && /3 dòng/.test(ap[0]) && /1 dòng .*không chắc/.test(ap[0]), ap.join(' | '));
    const hai: string[] = []; migratePrDot55b(conn, hai); bang([hai, one(`SELECT COUNT(*) n FROM ${BANG_LUU}`).n], [[], 3], 'lần hai');
    /* Lùi (như bàn giao): id của dòng đã dọn nay thuộc dòng mới vẫn về đủ; dọn lại rồi lùi lần nữa cũng vậy. */
    const cot = all(`SELECT name FROM pragma_table_info('nghia_vu') WHERE name != 'id'`).map((c) => c.name).join(', '), lui = () => chay(`INSERT OR IGNORE INTO nghia_vu (${cot}) SELECT ${cot} FROM ${BANG_LUU}`);
    chay(`INSERT INTO nghia_vu (id, loai, kieu, khoa, cap_nhat) VALUES (?, 'viec', 'thu', 'viec:moi', '')`, thua[0]); lui(); chay(`DELETE FROM nghia_vu WHERE khoa = 'viec:moi'`);
    bang(tatCa(), day, 'lùi: về đúng như trước'); migratePrDot55b(conn, []); lui(); bang(tatCa(), day, 'dọn lại rồi lùi lần hai');
  }));
}
