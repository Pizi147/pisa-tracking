/**
 * PHÉP KIỂM ĐỢT 15 (N361, N368, N370 — chủ SP 22–23/12): đăng ký / quên mật khẩu bằng mã 6 số, thư nhắc thứ Hai, kỹ năng chỉ cho vai GV.
 * Không gửi thư thật: `MAIL_GIA=1` — bộ gửi giả giữ thư trong bộ nhớ.
 */
import type { YThucTestKit } from './yThuc.tests.ts';

export async function runPrDot15Tests(t: YThucTestKit) {
  const { check, checkAsync, assert, conn, P } = t as any;
  const accounts: any = await import('../platform/accounts.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  const moiTruong: any = await import('../moiTruong.ts');
  /** Mô-đun chưa có → phép kiểm đỏ với câu nói rõ thiếu gì, không sập cả bộ (mẫu `anToan.tests.ts`). */
  const load = async (tep: string): Promise<any> => import(tep).catch((e) =>
    new Proxy({}, { get: (_x, k) => { if (k === 'then') return undefined; throw new Error(`Chưa có mô-đun ${tep} (${String(k)}) — ${e.message}`); } }));
  const thuSvc = await load('../platform/guiThu.ts');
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

  // ---------------------------------------------------------------- Việc 1 · N368 ② gửi thư
  const BIEN = ['MAIL_USER', 'MAIL_APP_PASSWORD', 'MAIL_GIA', 'BAN_CHINH', 'TURSO_DATABASE_URL'] as const;
  /** Chạy với đúng các biến môi trường này (biến khác trong `BIEN` bị bỏ), xong trả lại như cũ. */
  const voiEnv = async <T>(o: Partial<Record<(typeof BIEN)[number], string>>, fn: () => T | Promise<T>): Promise<T> => {
    const cu = BIEN.map((k) => [k, process.env[k]] as const);
    const dat = (k: string, v?: string) => { if (v === undefined) delete process.env[k]; else process.env[k] = v; };
    for (const k of BIEN) dat(k, o[k]);
    try { return await fn(); } finally { for (const [k, v] of cu) dat(k, v); }
  };
  const loiCuaA = async (fn: () => unknown): Promise<any> => { try { await fn(); return null; } catch (e: any) { return e; } };
  /** Bắt mọi dòng log trong lúc chạy. */
  const batLog = async (fn: () => unknown): Promise<string> => {
    const goc = { l: console.log, i: console.info, w: console.warn, e: console.error }; let log = '';
    const ghi = (...a: any[]) => { log += a.map((x) => (x instanceof Error ? `${x.name}: ${x.message} ${x.stack}` : typeof x === 'string' ? x : JSON.stringify(x))).join(' ') + '\n'; };
    console.log = ghi; console.info = ghi; console.warn = ghi; console.error = ghi;
    try { await fn(); } finally { console.log = goc.l; console.info = goc.i; console.warn = goc.w; console.error = goc.e; }
    return log;
  };
  const KHOA_THU = 'abcd efgh ijkl mnop';
  const thuMau = { toi: 'nguoi.nhan.pisa@gmail.com', tieuDe: '482913 là mã PISA Tracking của bạn', chu: 'Mã 482913', html: '<p>482913</p>' };

  check('D15-1 · cauHinhThu: khoá bỏ khoảng trắng; thiếu một trong hai → tắt; MAIL_GIA chỉ ăn ở máy dev, bản chính bỏ qua', () => {
    const c = (env: any) => moiTruong.cauHinhThu(env);
    const du = c({ MAIL_USER: ' thu.pisa@gmail.com ', MAIL_APP_PASSWORD: KHOA_THU });
    assert(du.bat && du.nguoiGui === 'thu.pisa@gmail.com' && du.khoa === 'abcdefghijklmnop' && du.gia === '', 'đủ khoá');
    assert(!c({}).bat && !c({ MAIL_USER: 'a@gmail.com' }).bat && !c({ MAIL_APP_PASSWORD: 'x' }).bat, 'thiếu khoá phải tắt');
    assert(c({ MAIL_GIA: '1' }).bat && c({ MAIL_GIA: '1' }).gia === '1', 'máy dev bật giả');
    for (const banChinh of [{ BAN_CHINH: '1' }, { TURSO_DATABASE_URL: 'libsql://x' }]) {
      const b = c({ MAIL_GIA: '1', ...banChinh });
      assert(!b.bat && b.gia === '', `bản chính dùng được thư giả: ${Object.keys(banChinh)}`);
    }
  });

  await checkAsync('D15-1 · Thiếu khoá → 503 "Chưa gửi được thư. Báo Quản trị."; bộ giả giữ thư, in mã ra log ở máy dev; bản chính không giữ, không in', async () => {
    let e = await voiEnv({}, () => loiCuaA(() => thuSvc.guiThu(thuMau)));
    assert(e?.status === 503 && e.message === 'Chưa gửi được thư. Báo Quản trị.', `${e?.status} ${e?.message}`);
    const truoc = await voiEnv({ MAIL_GIA: '1' }, () => thuSvc.thuDaGui().length);
    const log = await batLog(() => voiEnv({ MAIL_GIA: '1' }, () => thuSvc.guiThu(thuMau)));
    assert(thuSvc.thuDaGui().length === truoc + 1 && thuSvc.thuDaGui().at(-1).toi === thuMau.toi, 'bộ giả không giữ thư');
    assert(/đã gửi giả/.test(log) && log.includes('482913') && !log.includes(thuMau.toi), `log dev: ${log}`);
    const logChinh = await batLog(async () => { e = await voiEnv({ MAIL_GIA: '1', BAN_CHINH: '1' }, () => loiCuaA(() => thuSvc.guiThu(thuMau))); });
    assert(e?.status === 503 && !logChinh.includes('482913') && thuSvc.thuDaGui().length === truoc + 1, `bản chính: ${e?.status} ${logChinh}`);
  });

  await checkAsync('D15-1 · Gmail báo lỗi hoặc treo → 502 "Thử lại sau ít phút"; log chỉ có mã lỗi: không địa chỉ, không mã 6 số, không khoá; cấu hình nối đúng 465', async () => {
    const that = { MAIL_USER: 'thu.pisa@gmail.com', MAIL_APP_PASSWORD: KHOA_THU, BAN_CHINH: '1' };
    let nhan: any = null; let e: any;
    const hong = (o: any) => { nhan = o; return { sendMail: async (m: any) => { nhan.thu = m; throw Object.assign(new Error(`535 ${thuMau.toi} abcdefghijklmnop ${thuMau.tieuDe}`), { code: 'EAUTH', responseCode: 535 }); }, close() {} }; };
    const log = await batLog(async () => { e = await voiEnv(that, () => loiCuaA(() => thuSvc.guiThu(thuMau, { taoNoi: hong }))); });
    assert(e?.status === 502 && e.message === 'Chưa gửi được thư. Thử lại sau ít phút.', `${e?.status} ${e?.message}`);
    assert(/535/.test(log) && /EAUTH/.test(log) && ![thuMau.toi, '482913', 'abcdefghijklmnop'].some((x) => log.includes(x)), `log: ${log}`);
    assert(nhan.host === 'smtp.gmail.com' && nhan.port === 465 && nhan.secure === true && nhan.auth.pass === 'abcdefghijklmnop' && nhan.connectionTimeout === 8000, 'cấu hình nối');
    assert(nhan.thu.from.name === 'PISA Tracking' && nhan.thu.from.address === that.MAIL_USER && nhan.thu.to === thuMau.toi && nhan.thu.text === thuMau.chu, 'thư');
    const treo = () => ({ sendMail: () => new Promise(() => {}), close() {} });
    const bd = Date.now();
    await batLog(async () => { e = await voiEnv(that, () => loiCuaA(() => thuSvc.guiThu(thuMau, { taoNoi: treo, hanMs: 60 }))); });
    assert(e?.status === 502 && Date.now() - bd < 2000, `treo: ${e?.status} sau ${Date.now() - bd} ms`);
    let gui = 0;
    await voiEnv(that, () => thuSvc.guiThu(thuMau, { taoNoi: () => ({ sendMail: async () => { gui += 1; }, close() {} }) }));
    assert(gui === 1, 'gửi được thì không ném');
  });

  check('D15-1 · Quản trị thấy cờ `thuTat` ở trang Tài khoản, không thấy giá trị nào', () => {
    const cu = process.env.MAIL_GIA; delete process.env.MAIL_GIA;
    try { assert(accounts.trangTaiKhoan(P.admin).thuTat === true, 'thiếu khoá phải báo'); process.env.MAIL_GIA = '1'; assert(accounts.trangTaiKhoan(P.admin).thuTat === false, 'đủ thì thôi'); }
    finally { if (cu === undefined) delete process.env.MAIL_GIA; else process.env.MAIL_GIA = cu; }
    assert(loiCua(() => accounts.trangTaiKhoan(P.mbManager))?.status === 403, 'Head không mở được');
  });
}
