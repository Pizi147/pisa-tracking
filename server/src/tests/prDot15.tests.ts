/**
 * PHÉP KIỂM ĐỢT 15 (N361, N368, N370 — chủ SP 22–23/12): đăng ký / quên mật khẩu bằng mã 6 số, thư nhắc thứ Hai, kỹ năng chỉ cho vai GV.
 * Không gửi thư thật: `MAIL_GIA=1` — bộ gửi giả giữ thư trong bộ nhớ.
 */
import type { YThucTestKit } from './yThuc.tests.ts';

export async function runPrDot15Tests(t: YThucTestKit) {
  const { check, assert, conn, P } = t as any;
  const accounts: any = await import('../platform/accounts.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  console.log('\nĐỢT 15 · Đăng ký + quên mật khẩu bằng mã · thư nhắc thứ Hai · kỹ năng chỉ cho GV');

  const thu = <T>(fn: () => T): T => {
    conn.exec('BEGIN IMMEDIATE');
    try { xoaNho(); return fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); }
  };
  const loiCua = (fn: () => unknown): any => { try { fn(); return null; } catch (e: any) { return e; } };
  const kn = (id: number) => (conn.prepare('SELECT skill FROM user_skills WHERE user_id = ? ORDER BY skill').all(id) as any[]).map((r) => r.skill as string);

  // ---------------------------------------------------------------- Việc 6 · N370
  const CAU_KN = /Chỉ Giáo viên có kỹ năng giảng dạy/;
  const tao = (ten: string, role: string, skills?: string[]) => accounts.createAccount(P.admin, {
    email: `dot15.${ten}${accounts.EMAIL_SUFFIX}`, password: 'matkhau-dot15', fullName: `Thử ${ten}`, roles: [{ role, branches: ['MB'] }], ...(skills ? { skills } : {}),
  }).userId as number;

  check('D15-6 · Tạo tài khoản: không vai GV mà gửi kỹ năng → 400, không tạo; vai GV → lưu; TVV không gửi hoặc gửi rỗng → được', () => thu(() => {
    const e = loiCua(() => tao('tvv1', 'consultant', ['listening']));
    assert(e?.status === 400 && CAU_KN.test(e.message), `${e?.status ?? 'không ném'} ${e?.message ?? ''}`);
    assert(kn(tao('gv1', 'teacher', ['listening'])).join() === 'listening', 'GV phải lưu được');
    tao('tvv2', 'consultant'); tao('tvv3', 'consultant', []);
  }));

  check('D15-6 · Sửa kỹ năng: gỡ vai GV → 400, kỹ năng cũ để yên; thêm lại vai GV rồi lưu kỹ năng (đúng thứ tự form Sửa) → được', () => thu(() => {
    const id = tao('gv2', 'teacher', ['listening', 'reading']);
    accounts.setRoles(P.admin, id, [{ role: 'consultant', branches: ['MB'] }]); xoaNho();
    const e = loiCua(() => accounts.setUserSkills(P.admin, id, ['listening']));
    assert(e?.status === 400 && CAU_KN.test(e.message), `${e?.status ?? 'không ném'} ${e?.message ?? ''}`);
    assert(kn(id).join() === 'listening,reading', `kỹ năng cũ bị đổi: ${kn(id)}`);
    accounts.setRoles(P.admin, id, [{ role: 'consultant', branches: ['MB'] }, { role: 'teacher', branches: ['MB'] }]); xoaNho();
    assert(accounts.setUserSkills(P.admin, id, ['speaking']).skills.join() === 'speaking', 'có vai GV lại thì sửa được');
  }));

  check('D15-6 · Hồ sơ cá nhân: Head không vai GV gửi kỹ năng mới → 400, không ghi; gửi lại đúng bộ đang có (form luôn gửi kèm) hoặc không gửi → lưu tên được', () => thu(() => {
    const id = P.mbManager.userId; const cu = kn(id);
    const moi = cu.includes('speaking') ? cu.filter((k) => k !== 'speaking') : [...cu, 'speaking'];
    const laGv = !!conn.prepare("SELECT 1 FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE ur.user_id = ? AND ur.status = 'active' AND r.key = 'teacher'").get(id);
    assert(!laGv, 'Head của bộ thử không được có vai GV');
    const e = loiCua(() => accounts.updateProfile(P.mbManager, { skills: moi }));
    assert(e?.status === 400 && CAU_KN.test(e.message), `${e?.status ?? 'không ném'} ${e?.message ?? ''}`);
    assert(kn(id).join() === cu.join(), 'đã ghi');
    assert(accounts.updateProfile(P.mbManager, { fullName: 'Tên thử', skills: cu }).fullName === 'Tên thử', 'gửi lại bộ cũ');
    assert(accounts.updateProfile(P.mbManager, { fullName: 'Tên thử 2' }).fullName === 'Tên thử 2', 'không gửi kỹ năng');
  }));
}
