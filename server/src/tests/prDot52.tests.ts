/**
 * PHÉP KIỂM ĐỢT 52 (`docs/superpowers/specs/2026-12-26-dot-52/ke-hoach.md`): bảy lỗi nhỏ gom lại. Mỗi ca ghi trong một giao dịch rồi cuộn lại (`thu`).
 */
import { emailThu } from '../seed/emailThu.ts';

export async function runPrDot52Tests(t: any) {
  const { check, assert, conn, P, TODAY, addDays, classId } = t;
  console.log('\nĐợt 52 · bảy lỗi nhỏ gom lại');
  const { loadPrincipal } = await import('../permissions.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  const { tx } = await import('../db.ts');
  const accounts: any = await import('../platform/accounts.ts');
  const intake: any = await import('../classes/intake.ts');
  const students: any = await import('../students/students.ts');
  const thv: any = await import('../students/trangThaiHv.ts');
  const bt: any = await import('../loTrinh/buocTiep.ts');
  const cycles: any = await import('../fasttrack/cycles.ts');

  const one = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const thu = (fn: () => void) => () => {
    conn.exec('BEGIN IMMEDIATE');
    try { xoaNho(); fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); }
  };
  const CUON = new Error('cuộn lại');
  /** Chạy trong savepoint rồi cuộn lại; trả lỗi (null = chạy được). */
  const cuon = (fn: () => unknown): any => { xoaNho(); try { tx(() => { fn(); throw CUON; }); } catch (e: any) { xoaNho(); return e === CUON ? null : e; } return null; };
  let so = 0;
  const nguoi = (role: string, cn = 'MB') => loadPrincipal(accounts.createAccount(P.admin, { email: `d52.${++so}${accounts.EMAIL_SUFFIX}`, password: 'matkhau-dot52', fullName: `Thử D52 ${so}`, roles: [{ role, branches: [cn] }] }).userId);

  // ---------------------------------------------------------------- Việc 1
  const CHAN = 'Head hoặc TVV đặt KCK';
  const ft = classId('MB FT 101');
  /** Vai × đặt được KCK (N52: CX như TVV). */
  const vaiKck = () => [['QT', P.admin, true], ['Head', P.mbManager, true], ['GĐCN', nguoi('branch_director'), true], ['TVV', nguoi('consultant'), true], ['CX', nguoi('cx'), true],
    ['Admin', nguoi('office_admin'), false], ['GVCN', P.coreTeacher, false]] as const;

  for (const [duong, vao] of [
    ['+ Học viên', (target: string) => [{ fullName: 'D52 Có KCK', email: emailThu(), target }, { fullName: 'D52 Không KCK', email: emailThu(), target: '6.5' }]],
    ['Dán Excel', (target: string) => intake.parsePaste(`Họ và tên\tEmail\tTarget\nD52 Có KCK\t${emailThu()}\t${target}\nD52 Không KCK\t${emailThu()}\t6.5`, { classId: ft }).rows],
  ] as const) {
    check(`D52-1 · ${duong}: Admin, GVCN gõ KCK thì ô Target báo, không thêm dòng đó, dòng khác vẫn thêm; Head, GĐCN, TVV, CX, Quản trị thêm được`, thu(() => {
      for (const [vai, p, duoc] of vaiKck()) for (const chu of ['6.5 KCK', '-']) {
        const e = cuon(() => {
          const rows = vao(chu);
          const xem = intake.previewIntake(p, { classId: ft, rows }).rows.map((r: any) => r.issues.filter((i: any) => i.field === 'target' && i.muc === 'loi').map((i: any) => i.message).join());
          assert(xem.join('|') === (duoc ? '|' : `${CHAN}|`), `${vai} "${chu}" xem trước: ${xem.join('|')}`);
          const r = intake.commitIntake(p, { classId: ft, rows });
          const kck = r.studentIds.map((id: number) => one('SELECT khong_cam_ket k FROM learning_cycles WHERE student_id = ?', id).k).join();
          assert(kck === (duoc ? '1,0' : '0') && r.hangDaThem.join() === (duoc ? '1,2' : '2'), `${vai} "${chu}" lưu: KCK ${kck}, dòng ${r.hangDaThem}`);
        });
        if (e) throw e;
      }
    }));
  }

  check('D52-1 · Lộ trình mới, Học tiếp (Bước tiếp), Quay lại học: Admin không thêm được KCK cho HV chưa có; HV sẵn KCK lưu nguyên thì được; Head, TVV thêm được', thu(() => {
    const hv = one(`SELECT s.id sid, cy.id cy FROM students s JOIN enrollments e ON e.student_id = s.id AND e.status = 'active' AND e.class_id = ? JOIN learning_cycles cy ON cy.student_id = s.id AND cy.status = 'active'
      WHERE s.status = 'active' AND s.archived_at IS NULL AND cy.khong_cam_ket = 0 ORDER BY s.id LIMIT 1`, ft);
    const vai = vaiKck().filter(([v]) => v !== 'GVCN');
    const kckCuoi = () => one('SELECT khong_cam_ket k FROM learning_cycles WHERE student_id = ? ORDER BY seq DESC LIMIT 1', hv.sid).k;
    for (const coKq of [true, false]) for (const san of [0, 1]) for (const [v, p, duoc] of vai) for (const chon of ['lo_trinh_moi', 'hoc_tiep']) {
      if (!coKq && chon === 'hoc_tiep') continue;   // Quay lại học: Target chỉ dùng khi mở lộ trình mới
      const e = cuon(() => {
        conn.prepare('UPDATE learning_cycles SET khong_cam_ket = ? WHERE id = ?').run(san, hv.cy);
        if (coKq) conn.prepare(`UPDATE learning_cycles SET thi_that_l = 7, thi_that_r = 7, thi_that_w = 6.5, thi_that_s = 6.5, thi_that_ngay = ? WHERE id = ?`).run(addDays(TODAY, -3), hv.cy);
        students.setStudentStatus(P.admin, hv.sid, 'finished', TODAY, 'D52');   // Admin chỉ làm Bước tiếp khi HV ở Lưu trữ
        xoaNho();
        if (coKq) bt.chonBuocTiep(p, hv.cy, { chon, mucTieu: '7 KCK' });
        else thv.quayLaiHoc(p, hv.sid, { cach: chon, mucTieu: '7 KCK' });
        assert(kckCuoi() === 1, `${v} ${chon}: lưu xong mà không có KCK`);
      });
      const mong = duoc || san === 1;
      assert(mong ? !e : e?.status === 403 && e.message === CHAN, `${v} · ${coKq ? 'Bước tiếp' : 'Quay lại học'} › ${chon} · sẵn KCK ${san}: ${e ? `${e.status} ${e.message}` : 'lưu được'}`);
    }
  }));

  check('D52-1 · sửa lựa chọn hoặc hẹn mà Head đã đặt KCK: Admin lưu lại nguyên ô được', thu(() => {
    const ad = nguoi('office_admin');
    const hv = one(`SELECT s.id sid, cy.id cy FROM students s JOIN enrollments e ON e.student_id = s.id AND e.status = 'active' AND e.class_id = ? JOIN learning_cycles cy ON cy.student_id = s.id AND cy.status = 'active'
      WHERE s.status = 'active' AND s.archived_at IS NULL AND cy.khong_cam_ket = 0 ORDER BY s.id LIMIT 1`, ft);
    const d = new Date(`${TODAY}T00:00:00Z`).getUTCDay(), tuan = addDays(TODAY, ((8 - d) % 7) || 7);
    students.setStudentStatus(P.admin, hv.sid, 'finished', TODAY, 'D52');
    xoaNho(); thv.quayLaiHoc(P.mbManager, hv.sid, { cach: 'lo_trinh_moi', tuan, mucTieu: '7 KCK' });
    xoaNho(); thv.quayLaiHoc(ad, hv.sid, { cach: 'lo_trinh_moi', tuan: addDays(tuan, 7), mucTieu: '7 KCK' });
    assert(one('SELECT hen_quay_lai_tuan w FROM students WHERE id = ?', hv.sid).w === addDays(tuan, 7), 'hẹn chưa đổi tuần');
    assert(cuon(() => cycles.createCycle(P.mbManager, { studentId: hv.sid, targetScore: '7 KCK' })) === null, 'Head mở lộ trình có KCK');
  }));
}
