/**
 * PHÉP KIỂM ĐỢT 32a (chủ SP 25/12): N458 một nút "+ Task" — menu theo quyền thật của từng vai, vai không có khung mở thẳng, Liên quan điền sẵn;
 * N460 ngày sinh mờ dưới tên HV — máy chủ trả `dob` trong câu có sẵn.
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { YThucTestKit } from './yThuc.tests.ts';

const doc = (f: string) => readFileSync(resolve(process.cwd(), f), 'utf8');

export async function runPrDot32aTests(t: YThucTestKit) {
  const { check, assert, conn, P } = t as any;
  const { mucTaskCongViec } = await import('../../../web/src/modules/congViec/mucTask.ts');
  const { ROLE_PERMISSIONS } = await import('../seed/data.ts');
  const { VAI_NHU } = await import('../permissions.ts');   // phiên gửi mã vai đã quy đổi (Lead TVV → cx, GĐCN → manager)
  const { timHocVien, listStudents } = await import('../students/students.ts');
  const { trangBaoCaoPh } = await import('../classes/baoCaoPh.ts');
  const { classRoster } = await import('../classes/classes.ts');
  const { classScoreSheet } = await import('../fasttrack/attempts.ts');
  const { regularSheet } = await import('../normal/regular.ts');
  console.log('\nĐỢT 32a · Nút + Task theo vai (N458) · Ngày sinh dưới tên HV (N460)');

  const vai = (role: string, coLop = false) => {
    const quyen = ROLE_PERMISSIONS[role];
    assert(quyen, `không có vai ${role} trong ROLE_PERMISSIONS`);
    return mucTaskCongViec([{ role: VAI_NHU[role] ?? role, permissions: quyen }], coLop, role === 'consultant');
  };
  check('N458 · Công việc: mỗi vai đúng mục trong "+ Task" (quyền thật của vai); vai không có mục = danh sách rỗng', () => {
    const mong: [string, string, boolean, string[], boolean][] = [
      ['GV có lớp', 'teacher', true, ['case', 'vi-pham', 'tinh-hinh'], false],
      ['GV chưa có lớp', 'teacher', false, [], false],
      ['Head', 'manager', false, ['case', 'vi-pham', 'tinh-hinh'], false],
      ['GĐCN', 'branch_director', false, ['case', 'vi-pham', 'tinh-hinh'], false],
      ['Quản trị', 'system_admin', false, ['case', 'vi-pham', 'tinh-hinh'], false],
      ['CX', 'cx', false, ['vi-pham', 'tinh-hinh'], true],
      ['Lead TVV', 'lead_consultant', false, ['vi-pham', 'tinh-hinh'], true],
      ['TVV', 'consultant', false, ['tinh-hinh'], true],
    ];
    for (const [ten, role, lop, muc, hoi] of mong) {
      const r = vai(role, lop);
      assert(JSON.stringify(r.muc) === JSON.stringify(muc) && r.hoi === hoi, `${ten}: mong ${muc} hoi=${hoi}, được ${r.muc} hoi=${r.hoi}`);
    }
    /* Không vai nào khác lọt mục: Admin, BPXL, Head tutor, Tutor… không có quyền ghi thì mở thẳng "Việc tuỳ chỉnh". */
    const daXet = new Set(mong.map(([, role]) => role));
    for (const role of Object.keys(ROLE_PERMISSIONS).filter((r) => !daXet.has(r))) {
      const r = vai(role), q = ROLE_PERMISSIONS[role];
      assert(r.muc.includes('case') === q.includes('sos.report') && r.muc.includes('vi-pham') === q.includes('violation.record'), `${role}: ${r.muc}`);
    }
    for (const role of ['office_admin', 'scheduler', 'head_tutor']) assert(!vai(role).muc.length, `${role} phải mở thẳng`);
  });
  check('N458 · GV chỉ tìm HV lớp mình; Head / CX tìm cả phạm vi; GV kiêm Head: mục có quyền Head tìm cả phạm vi', () => {
    assert(!vai('teacher', true).caChiNhanh.length, 'GV');
    assert(vai('manager').caChiNhanh.length === 3 && vai('cx').caChiNhanh.length === 2, 'Head / CX');
    const kiem = mucTaskCongViec([{ role: 'teacher', permissions: ROLE_PERMISSIONS.teacher }, { role: 'manager', permissions: ROLE_PERMISSIONS.manager }], true, false);
    assert(kiem.muc.length === 3 && kiem.caChiNhanh.length === 3, JSON.stringify(kiem));
  });
  check('N458 · "Việc tuỳ chỉnh": không mục nào thì nút mở thẳng; Liên quan điền sẵn ở hồ sơ lớp, hồ sơ HV, ⋯ dòng HV và chưa tính là gõ dở; ?tao=1 còn mở', () => {
    const nut = doc('web/src/modules/congViec/NutTask.tsx'), nhap = doc('web/src/modules/worklist/PanelViecNhap.tsx');
    assert(/!dsMuc\.length \? <button [^>]*onClick=\{moRieng\}/.test(nut) && /muc=\{\[\{ key: 'viec-rieng'/.test(nut), 'nút mở thẳng / mục đầu');
    assert(/lienQuan=\{emSan \? \[\{ id: emSan\.id, ten: emSan\.ten \}\] : lopId && maLop \? \[\{ id: -lopId, ten: maLop \}\]/.test(nut), 'Liên quan từ hồ sơ HV / lớp');
    assert(/viec === 'viec-rieng' && <PanelViecNhap [^\n]*lienQuan=\{\[\{ id: mo\.id, ten: mo\.ten \}\]\}/.test(doc('web/src/modules/classes/thaoTacDongHocVien.tsx')), 'Liên quan từ ⋯ dòng HV');
    assert(/lq: lienQuan,/.test(nhap) && /v\.lq\.some\(\(x\) => !lienQuan\.some\(/.test(nhap), 'điền sẵn mà không tính gõ dở');
    const cv = doc('web/src/modules/congViec/HoTroHocVienTab.tsx');
    assert(cv.includes("params.get('tao') === '1'") && cv.includes('setGiaoViec] = useState(!!taoSan)'), '?tao=1');
  });

  const lop = conn.prepare(`SELECT e.class_id AS id FROM enrollments e JOIN students s ON s.id = e.student_id JOIN classes c ON c.id = e.class_id
    WHERE e.status = 'active' AND c.status = 'active' AND c.is_fast_track = 1 AND s.dob IS NOT NULL GROUP BY e.class_id ORDER BY COUNT(*) DESC LIMIT 1`).get()?.id as number;
  const dobCua = (id: number) => (conn.prepare('SELECT dob FROM students WHERE id = ?').get(id)?.dob ?? null) as string | null;
  const dung = (ten: string, ds: { id: number; dob?: string | null }[]) => {
    assert(ds.length > 0 && ds.some((x) => x.dob), `${ten}: không HV nào có ngày sinh`);
    for (const x of ds) assert(x.dob === dobCua(x.id), `${ten}: HV ${x.id} mong ${dobCua(x.id)}, được ${x.dob}`);
  };
  check('N460 · dob đúng ở ô tìm HV, tìm chung, bảng HV của lớp, bảng Báo cáo PH', () => {
    dung('/tim/hoc-vien', timHocVien(P.admin, 'ng'));
    dung('ô tìm chung', listStudents(P.admin, { q: 'ng', gon: true }).rows as any[]);
    dung('bảng HV của lớp', classRoster(P.admin, lop) as any[]);
    dung('Báo cáo PH', (trangBaoCaoPh(P.admin, lop) as any).em);
  });
  check('N460 · dob đúng ở lưới Nhập điểm Fast Track và lớp thường', () => {
    const luoi = (x: any) => x.rows.map((r: any) => ({ id: r.studentId, dob: r.dob }));
    dung('lưới Fast Track', luoi(classScoreSheet(P.admin, lop, { theo: 'luot', attemptNo: 1 })));
    const thuong = conn.prepare(`SELECT a.class_id AS id FROM assessment_attempts a JOIN classes c ON c.id = a.class_id JOIN students s ON s.id = a.student_id
      WHERE c.status = 'active' AND c.is_fast_track = 0 AND a.kind = 'progress' AND s.dob IS NOT NULL GROUP BY a.class_id ORDER BY COUNT(*) DESC LIMIT 1`).get()?.id as number;
    dung('lưới lớp thường', luoi(regularSheet(P.admin, thuong, 'progress')));
  });
}
