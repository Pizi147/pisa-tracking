/**
 * PHÉP KIỂM SỬA LỆCH QUYỀN L1–L6 (ma trận quyền, `docs/superpowers/specs/2026-12-06-ra-soat/ma-tran-quyen.md` mục 4):
 * cờ nút máy chủ trả = đúng cổng quyền lúc ghi, theo vai × lớp.
 */
import fs from 'node:fs';
import path from 'node:path';
import { emailThu } from '../seed/emailThu.ts';

export async function runPrQuyenL1L6Tests(t: any) {
  const { check, assert, conn, P, classId } = t;
  console.log('\nLỆCH QUYỀN L1–L6 · cờ nút máy chủ theo vai × lớp');
  const thu = (fn: () => void) => { conn.exec('BEGIN IMMEDIATE'); try { fn(); } finally { conn.exec('ROLLBACK'); } };
  const accounts: any = await import('../platform/accounts.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  const intake: any = await import('../classes/intake.ts');
  const { boLichTuTao } = await import('./luotThu.ts');
  const svc: any = await import('../fasttrack/attempts.ts');
  const ss: any = await import('../fasttrack/skillSchedule.ts');
  const week: any = await import('../platform/week.ts');
  const kh: any = await import('../keHoach/keHoachTest.ts');
  const reg: any = await import('../normal/regular.ts');
  const classes: any = await import('../classes/classes.ts');
  const yc: any = await import('../duyet/yeuCau.ts');
  const { voiXacNhan } = await import('../platform/nguCanhRequest.ts');
  const one = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const doc = (rel: string) => fs.readFileSync(path.join(import.meta.dirname, '../../../..', rel), 'utf8');
  let seq = 0;
  const taiKhoan = (role: string) => loadPrincipal(accounts.createAccount(P.admin, {
    email: `quyen.${role}.${++seq}${accounts.EMAIL_SUFFIX}`, password: `matkhau-quyen-${role}`, fullName: `QUYEN ${role} ${seq}`, roles: [{ role, branches: ['MB'] }],
  }).userId as number);
  const bpxl = taiKhoan('scheduler'); const admin = taiKhoan('office_admin');
  const lop = classId('MB FT 101');
  const mbId = one('SELECT branch_id FROM classes WHERE id = ?', lop).branch_id as number;
  const lopThuong = one(`SELECT c.id FROM classes c JOIN programmes pg ON pg.code = c.programme_code
      WHERE c.branch_id = ? AND c.status = 'active' AND pg.scoring_mode = 'ratio' ORDER BY c.id LIMIT 1`, mbId)?.id as number;
  const co = (o: any) => [o.diem, o.huy, o.han].join();

  check('L1 · hồ sơ lượt: cờ Khôi phục / Đưa lại theo đúng luật ghi — BPXL chưa điểm có nút, môn có điểm cất thì không; Quản trị chi nhánh có "Đưa lại"', () => thu(() => {
    const ten = 'QUYEN HV 1';
    intake.commitIntake(P.admin, { classId: lop, rows: [{ fullName: ten, target: 7, email: emailThu(), dob: '2010-01-01' }], idempotencyKey: 'quyen-l1' });
    const sid = one('SELECT id FROM students WHERE full_name = ?', ten).id as number;
    const cy = one("SELECT id FROM learning_cycles WHERE student_id = ? AND status = 'active'", sid).id as number;
    boLichTuTao(conn, cy);
    const m = svc.createAttempt(P.admin, { studentId: sid, cycleId: cy, attemptNo: 1, periodId: week.ensurePeriod('2026-09-14').id }).id as number;
    const v = (p: any) => svc.attemptDetail(p, m).viewer;
    ss.setSkillScope(P.admin, m, 'reading', false, 'Thử');
    assert(v(bpxl).canReopen && v(bpxl).canDuaLai && v(bpxl).kyNangKhoiPhuc.join() === 'reading', `BPXL chưa điểm: ${JSON.stringify(v(bpxl))}`);
    svc.saveScore(P.admin, m, 'listening', { rawScore: 30, rawTotal: 40 });
    voiXacNhan(() => svc.saveScore(P.admin, m, 'listening', { rawScore: null, criteria: [null, null, null, null], lyDo: 'Thử huỷ điểm' }));
    ss.setSkillScope(P.admin, m, 'listening', false, 'Thử');
    assert(!v(bpxl).canReopen && !v(bpxl).canDuaLai && v(bpxl).kyNangKhoiPhuc.join() === 'reading', `BPXL có điểm cất: ${JSON.stringify(v(bpxl))}`);
    assert(v(P.mbManager).canReopen && v(P.mbManager).canDuaLai && v(P.mbManager).kyNangKhoiPhuc.length === 2, 'Head không bị chặn theo điểm');
    assert(v(admin).canDuaLai && v(admin).kyNangKhoiPhuc.length === 2, 'Admin: Đưa lại được, khôi phục từng môn như Head (Đợt 35d)');
  }));

  check('L2 · L5 · lưới lịch Test + trang lớp: cờ theo lớp — Head đủ; Admin và BPXL xếp lịch được, không Dời hạn / chọn nhiều; Admin Xoá kỹ năng được (Đợt 35d), BPXL thì không', () => thu(() => {
    assert(lopThuong, 'thiếu lớp thường MB');
    assert(co(kh.luoiFT(P.mbManager, lop)) === 'true,true,true' && co(kh.luoiFT(admin, lop)) === 'true,true,false' && co(kh.luoiFT(bpxl, lop)) === 'false,false,false', 'lưới FT');
    assert(co(kh.luoiThuong(bpxl, lopThuong)) === 'false,false,false', 'lưới lớp thường');
    for (const [vai, p, han] of [['Head', P.mbManager, true], ['Quản trị chi nhánh', admin, false], ['BPXL', bpxl, false]] as const) {
      const s = reg.regularSheet(p, lopThuong);
      assert(s.canPlan === true && s.han === han, `${vai}: canPlan ${s.canPlan}, han ${s.han}`);
    }
    assert(classes.classOverview(P.mbManager, lop).viewer.canSuaLoTrinh === true && !classes.classOverview(admin, lop).viewer.canSuaLoTrinh, 'chọn nhiều = cycle.edit');
  }));

  check('L3 · L6 · góc Phân công GV theo vai CX, Admin (N461), kể cả vai kép; đường /ref/people đã bỏ', () => {
    assert(/coGocPc = laVaiQuanLy\(session\?\.roles\) \|\| !!session\?\.roles\?\.some\(\(r\) => r === 'cx' \|\| r === 'office_admin'\)/.test(doc('web/src/modules/students/StudentsPage.tsx')), 'StudentsPage: coGocPc');
    assert(!doc('server/src/routes/index.ts').includes("'/ref/people'"), 'còn route /ref/people');
  });

  check('L4 · "Sửa câu trả lời" theo cờ máy chủ (quyền duyệt thẻ): Head chi nhánh có; thẻ đang chờ không có', () => thu(() => {
    const iv = one(`SELECT iv.id, sc.student_id FROM case_interventions iv JOIN sos_cases sc ON sc.id = iv.case_id JOIN students s ON s.id = sc.student_id
        WHERE iv.status IN ('planned', 'started') AND sc.status != 'done' AND s.branch_id = ?
          AND NOT EXISTS (SELECT 1 FROM yeu_cau_duyet y WHERE y.loai = 'xin_y_kien' AND y.doi_tuong_id = iv.id AND y.trang_thai = 'cho') ORDER BY iv.id LIMIT 1`, mbId);
    assert(iv, 'thiếu PA đang chạy ở MB');
    const id = yc.taoYeuCau(conn, { loai: 'xin_y_kien', doiTuongLoai: 'intervention', doiTuongId: iv.id, hocVienId: iv.student_id, nguoiXin: P.coreTeacher.userId, lyDo: 'Nên đổi PA?' });
    const the = (xem?: string) => yc.hopChoDuyet(P.mbManager, xem ? { xem } : {}).the;
    assert(![...the(), ...the('de-biet')].find((x: any) => x.id === id)?.suaTraLoiDuoc, 'thẻ chờ không có cờ');
    yc.traLoiYeuCau(P.mbManager, id, 'Giữ PA thêm 2 tuần');
    assert(the('da-xu-ly').find((x: any) => x.id === id)?.suaTraLoiDuoc === true, 'Head chi nhánh: có cờ');
  }));
}
