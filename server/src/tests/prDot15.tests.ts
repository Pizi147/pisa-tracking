/**
 * PHÉP KIỂM ĐỢT 15 (N361, N368, N370 — chủ SP 22–23/12): đăng ký / quên mật khẩu bằng mã 6 số, thư nhắc thứ Hai, kỹ năng chỉ cho vai GV.
 * Không gửi thư thật: `MAIL_GIA=1` — bộ gửi giả giữ thư trong bộ nhớ.
 */
import type { YThucTestKit } from './yThuc.tests.ts';

export async function runPrDot15Tests(t: YThucTestKit) {
  const { check, checkAsync, assert, conn, P } = t as any;
  const accounts: any = await import('../platform/accounts.ts');
  const { xoaNho, voiXacNhan } = await import('../platform/nguCanhRequest.ts');
  const moiTruong: any = await import('../moiTruong.ts');
  /** Mô-đun chưa có → phép kiểm đỏ với câu nói rõ thiếu gì, không sập cả bộ (mẫu `anToan.tests.ts`). */
  const load = async (tep: string): Promise<any> => import(tep).catch((e) =>
    new Proxy({}, { get: (_x, k) => { if (k === 'then') return undefined; throw new Error(`Chưa có mô-đun ${tep} (${String(k)}) — ${e.message}`); } }));
  const thuSvc = await load('../platform/guiThu.ts');
  const mig: any = await load('../migrate/prDot15.ts');
  const { default: SqliteDb } = await import('libsql');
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
    /* Đồng hồ giả: chỉ hạn `hanMs` mới kết thúc được lời gọi treo, máy nhanh hay chậm đều một kết quả. */
    const { mock } = await import('node:test');
    const nghi = () => new Promise((r) => setImmediate(r));
    let xongTreo = false;
    mock.timers.enable({ apis: ['setTimeout'] });
    try {
      await batLog(async () => {
        const goi = voiEnv(that, () => loiCuaA(() => thuSvc.guiThu(thuMau, { taoNoi: treo, hanMs: 60 }))).then((x: any) => { e = x; xongTreo = true; });
        await nghi(); mock.timers.tick(59); await nghi();
        assert(!xongTreo, 'chưa tới hạn đã trả lời');
        mock.timers.tick(1); await nghi();
        assert(xongTreo, 'tới hạn 60 ms mà vẫn treo');
        await goi;
      });
    } finally { mock.timers.reset(); }
    assert(e?.status === 502, `treo: ${e?.status}`);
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

  // ---------------------------------------------------------------- Việc 2 · mã 6 số
  const ma: any = await load('../platform/maXacNhan.ts');
  const gh: any = await import('../platform/gioiHanThu.ts');
  const A = 'ma.a.pisa@gmail.com'; const B = 'ma.b.pisa@gmail.com';
  const donMa = () => { conn.exec("DELETE FROM ma_xac_nhan; DELETE FROM auth_attempts WHERE kind IN ('gui_ma_email', 'gui_ma_ip', 'thu_ma_ip')"); };
  const maSai = (m: string) => String((Number(m) + 1) % 1_000_000).padStart(6, '0');
  const PHUT = 60_000;
  /** Mã nằm đầu tiêu đề thư — đúng thứ người dùng thấy. */
  const maTrongThu = (toi: string) => thuSvc.thuDaGui().filter((x: any) => x.toi === toi).at(-1)?.tieuDe.slice(0, 6) as string;

  check('D15-2 · Bảng ma_xac_nhan: migrate trên CSDL cũ khớp schema.sql, chạy lặp không làm gì', () => {
    const cot = (c: any) => JSON.stringify((c.prepare('PRAGMA table_info(ma_xac_nhan)').all() as any[]).map((x) => [x.name, x.type, x.notnull, x.dflt_value, x.pk]));
    const cu = new SqliteDb(':memory:');
    try {
      const l1: string[] = []; mig.migratePrDot15(cu, l1); const l2: string[] = []; mig.migratePrDot15(cu, l2);
      assert(l1.length === 2 && l2.length === 0, `lần 1 ${l1.length}, lần 2 ${l2.length}`);
      assert(cot(cu) === cot(conn) && cot(conn) !== '[]', `${cot(cu)} ≠ ${cot(conn)}`);
    } finally { cu.close(); }
  });

  await checkAsync('D15-2 · Bản sao lưu không chép mã 6 số (như mã đăng nhập): bảng còn, dòng không', async () => {
    donMa(); ma.taoMa('dang_ky', A);
    const { saoLuu } = await import('../ops/saoLuu.ts');
    const dich = new SqliteDb(':memory:');
    saoLuu(conn, dich);
    assert((conn.prepare('SELECT COUNT(*) n FROM ma_xac_nhan').get() as any).n > 0, 'nguồn phải có mã');
    assert((dich.prepare('SELECT COUNT(*) n FROM ma_xac_nhan').get() as any).n === 0, 'bản sao có mã');
    donMa();
  });

  check('D15-2 · Đúng mã → qua; sai 1 → MA_SAI còn 4; sai đủ 5 → MA_HET_HAN dù lần 6 đúng', () => {
    donMa();
    const m = ma.taoMa('dang_ky', A);
    assert(/^\d{6}$/.test(m), `mã: ${m}`);
    ma.thuMa('dang_ky', A, m);
    donMa();
    const n = ma.taoMa('dang_ky', A);
    let e = loiCua(() => ma.thuMa('dang_ky', A, maSai(n)));
    assert(e?.status === 400 && e.details?.code === 'MA_SAI' && e.details.con === 4 && e.message === 'Mã chưa đúng, còn 4 lần', JSON.stringify([e?.status, e?.message, e?.details]));
    for (let i = 3; i >= 1; i -= 1) { e = loiCua(() => ma.thuMa('dang_ky', A, maSai(n))); assert(e.details.code === 'MA_SAI' && e.details.con === i, `còn ${i}: ${JSON.stringify(e.details)}`); }
    e = loiCua(() => ma.thuMa('dang_ky', A, maSai(n)));
    assert(e?.details?.code === 'MA_HET_HAN' && e.message === 'Mã đã sai 5 lần', `lần 5: ${e?.message} ${JSON.stringify(e?.details)}`);
    e = loiCua(() => ma.thuMa('dang_ky', A, n));
    assert(e?.details?.code === 'MA_HET_HAN', `lần 6 đúng mã: ${JSON.stringify(e?.details)}`);
  });

  check('D15-2 · Quá 10 phút, chưa từng gửi, đã dùng → MA_HET_HAN; mã của loại khác / email khác không dùng được; gửi lại làm mã cũ hỏng', () => {
    donMa();
    const code = (fn: () => unknown) => loiCua(fn)?.details?.code ?? 'qua';
    const luc = Date.now();
    const m = ma.taoMa('dang_ky', A, luc);
    assert(code(() => ma.thuMa('dang_ky', A, m, luc + 10 * PHUT + 1)) === 'MA_HET_HAN' && code(() => ma.thuMa('dang_ky', A, m, luc + 10 * PHUT - 1)) === 'qua', 'ranh 10 phút');
    assert(code(() => ma.thuMa('dang_ky', B, m)) === 'MA_HET_HAN' && code(() => ma.thuMa('quen_mk', A, m)) === 'MA_HET_HAN', 'chưa gửi');
    const q = ma.taoMa('quen_mk', A); const b = ma.taoMa('dang_ky', B);
    if (q !== m) assert(code(() => ma.thuMa('quen_mk', A, m)) === 'MA_SAI', 'mã đăng ký dùng được cho quên mật khẩu');
    if (b !== m) assert(code(() => ma.thuMa('dang_ky', B, m)) === 'MA_SAI', 'mã của A dùng được cho B');
    const m2 = ma.taoMa('dang_ky', A, luc + PHUT);
    if (m2 !== m) assert(code(() => ma.thuMa('dang_ky', A, m)) === 'MA_SAI', 'gửi lại mà mã cũ còn dùng được');
    const dau = ma.thuMa('dang_ky', A, m2);
    ma.dungMa('dang_ky', A, dau);
    assert(code(() => ma.dungMa('dang_ky', A, dau)) === 'MA_HET_HAN' && code(() => ma.thuMa('dang_ky', A, m2)) === 'MA_HET_HAN', 'mã đã dùng dùng lại được');
  });

  check('D15-2 · kiemMa: đúng thì không tốn lần thử, không xoá mã; sai thì tốn; mã không đủ 6 số → 400, không tính lần', () => {
    donMa();
    const m = ma.taoMa('quen_mk', A);
    for (let i = 0; i < 8; i += 1) ma.kiemMa('quen_mk', A, m);
    ma.thuMa('quen_mk', A, ` ${m} `);
    for (const x of ['', '12345', '1234567', 'abcdef', null, undefined, { a: 1 }]) { const e = loiCua(() => ma.thuMa('quen_mk', A, x)); assert(e?.status === 400 && !e.details?.code, `${String(x)}: ${e?.status} ${JSON.stringify(e?.details)}`); }
    const e = loiCua(() => ma.kiemMa('quen_mk', A, maSai(m)));
    assert(e.details.code === 'MA_SAI' && e.details.con === 3, `một lần đúng của thuMa + một lần sai: ${JSON.stringify(e.details)}`);
  });

  check('D15-2 · Lần sai không bị cuộn lại theo giao dịch: gọi thuMa trong giao dịch → từ chối chạy', () => {
    donMa(); const m = ma.taoMa('dang_ky', A);
    conn.exec('BEGIN');
    try { assert(/giao dịch/.test(loiCua(() => ma.thuMa('dang_ky', A, m))?.message ?? ''), 'thuMa chạy trong giao dịch'); } finally { conn.exec('ROLLBACK'); }
  });

  check('D15-2 · Bảng không chứa mã trần hay email trần; tạo mã mới dọn dòng quá 24 giờ', () => {
    donMa();
    const luc = Date.now();
    ma.taoMa('dang_ky', B, luc - 25 * 60 * PHUT);
    const m = ma.taoMa('dang_ky', A, luc);
    const dong = conn.prepare('SELECT * FROM ma_xac_nhan').all() as any[];
    assert(dong.length === 1, `còn ${dong.length} dòng`);
    const chu = JSON.stringify(Object.entries(dong[0]).filter(([k]) => k !== '_metadata'));
    assert(!chu.includes(`"${m}"`) && !chu.includes('pisa@gmail'), chu);
    assert(dong[0].ma_hash.length === 128, 'không băm');
  });

  await checkAsync('D15-2 · guiMa: gửi thư, trả choGiay 60; gửi lại trong 60 giây → 429 CHO_GUI_LAI kèm số giây, không thư thứ hai, mã cũ còn dùng được; sau 60 giây gửi được', async () => {
    donMa();
    await voiEnv({ MAIL_GIA: '1' }, async () => {
      const luc = Date.now(); const n0 = thuSvc.thuDaGui().length;
      let e: any; let r: any;
      await batLog(async () => { r = await ma.guiMa('dang_ky', A, luc); e = await loiCuaA(() => ma.guiMa('dang_ky', A, luc + 18_000)); });
      assert(r.choGiay === 60, `choGiay ${r?.choGiay}`);
      assert(e?.status === 429 && e.details.code === 'CHO_GUI_LAI' && e.details.choGiay === 42, JSON.stringify(e?.details));
      const thu1 = thuSvc.thuDaGui().slice(n0);
      assert(thu1.length === 1 && thu1[0].toi === A && /^\d{6} là mã PISA Tracking của bạn$/.test(thu1[0].tieuDe), JSON.stringify(thu1.map((x: any) => x.tieuDe)));
      const so = thu1[0].tieuDe.slice(0, 6); const CAU = 'Mã dùng được trong 10 phút. Không phải bạn yêu cầu thì bỏ qua thư này.';
      assert(thu1[0].chu.includes(so) && thu1[0].chu.includes(CAU) && thu1[0].html.includes(so) && thu1[0].html.includes(CAU), 'thân thư');
      ma.thuMa('dang_ky', A, so);
      await batLog(() => ma.guiMa('dang_ky', A, luc + 60_000));
      assert(thuSvc.thuDaGui().length === n0 + 2, 'sau 60 giây phải gửi được');
    });
  });

  await checkAsync('D15-2 · guiMa: 5 lần / 60 phút mỗi email → lần 6 là 429; hai yêu cầu cùng lúc chỉ một thư', async () => {
    donMa();
    await voiEnv({ MAIL_GIA: '1' }, async () => {
      const luc = Date.now(); let e: any; const n0 = thuSvc.thuDaGui().length;
      await batLog(async () => {
        const kq = await Promise.allSettled([ma.guiMa('dang_ky', B, luc), ma.guiMa('dang_ky', B, luc)]);
        assert(kq.filter((k) => k.status === 'fulfilled').length === 1 && thuSvc.thuDaGui().length === n0 + 1, 'hai yêu cầu cùng lúc gửi hai thư');
        for (let i = 0; i < 5; i += 1) await ma.guiMa('dang_ky', A, luc + i * 2 * PHUT);
        e = await loiCuaA(() => ma.guiMa('dang_ky', A, luc + 11 * PHUT));
      });
      assert(e?.status === 429 && !e.details?.code && /phút/.test(e.message), `${e?.status} ${e?.message}`);
      assert(gh.GIOI_HAN.gui_ma_ip.soLan === 30 && gh.GIOI_HAN.gui_ma_ip.phut === 60 && gh.GIOI_HAN.thu_ma_ip.soLan === 60 && gh.GIOI_HAN.thu_ma_ip.phut === 15, 'ngưỡng IP');
    });
  });

  const { dichSang } = await load('../../../shared/i18n/index.ts');
  check('D15-3 · Câu lỗi email sai đuôi có bản Anh', () => {
    for (const x of ['ai.do@gmail.com', 'có dấu.pisa@gmail.com']) {
      const e = loiCua(() => accounts.checkEmail(x)) as any;
      assert(e?.status === 400 && e.khoa && dichSang('en', e.khoa, e.bien) !== e.message && !/[à-ỹđ]/i.test(dichSang('en', e.khoa, e.bien)), `${x}: ${e?.message}`);
    }
  });

  await checkAsync('D15-2 · Thư hỏng: ném lỗi gửi, bỏ mã vừa tạo, không tính vào giới hạn email → bấm lại được ngay', async () => {
    donMa();
    const e = await voiEnv({ MAIL_GIA: 'loi' }, () => loiCuaA(() => ma.guiMa('dang_ky', A)));
    assert(e?.status === 502, `${e?.status}`);
    assert((conn.prepare('SELECT COUNT(*) n FROM ma_xac_nhan').get() as any).n === 0 && (conn.prepare("SELECT COUNT(*) n FROM auth_attempts WHERE kind = 'gui_ma_email'").get() as any).n === 0, 'còn dấu của lần hỏng');
    await batLog(() => voiEnv({ MAIL_GIA: '1' }, () => ma.guiMa('dang_ky', A)));
    assert(/^\d{6}$/.test(maTrongThu(A)), 'bấm lại không gửi được');
  });

  // ---------------------------------------------------------------- Việc 3 · đăng ký vào ngay
  const { createApp } = await import('../app.ts');
  const { soCauSql } = await import('../platform/nguCanhRequest.ts');
  const { donChoDuyet } = await import('./donChoDuyet.ts');
  const may = createApp().listen(0);
  const cong = (may.address() as any).port as number;
  const goi = async (method: string, url: string, body?: unknown, cookie = '') => {
    const n0 = soCauSql();
    const r = await fetch(`http://127.0.0.1:${cong}/api${url}`, { method, headers: { 'content-type': 'application/json', cookie }, body: body === undefined ? undefined : JSON.stringify(body) });
    const j: any = await r.json().catch(() => null);
    return { s: r.status, j, tho: JSON.stringify(j), ck: r.headers.get('set-cookie'), cau: soCauSql() - n0 };
  };
  const phien = (ck: string | null) => (ck ?? '').split(';')[0];
  const one = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const vaiCua = (id: number) => (conn.prepare(`SELECT r.key || ':' || COALESCE(b.code, '*') v FROM user_roles ur JOIN roles r ON r.id = ur.role_id LEFT JOIN branches b ON b.id = ur.branch_id
    WHERE ur.user_id = ? AND ur.status = 'active' ORDER BY v`).all(id) as any[]).map((x) => x.v).join();
  const donGioiHan = () => { conn.exec('DELETE FROM auth_attempts; DELETE FROM ma_xac_nhan'); };
  let seqDk = 0;
  const don = (o: any = {}) => ({ email: `dk.${(seqDk += 1)}${accounts.EMAIL_SUFFIX}`, password: 'matkhau-dk', fullName: `Thử Đăng Ký ${seqDk}`, phone: '0900 000 000', role: 'teacher', branches: ['MB'], skills: [] as string[], ...o });
  /** Xin mã rồi gửi mã, như người dùng: mã đọc từ tiêu đề thư. */
  const dangKy = async (f: any) => {
    let r: any;
    await voiEnv({ MAIL_GIA: '1' }, () => batLog(async () => { r = await goi('POST', '/auth/register/ma', f); }));
    assert(r.s === 200 && r.j.choGiay === 60, `xin mã: ${r.s} ${r.tho}`);
    const m = maTrongThu(f.email.toLowerCase());
    return { xin: r, ma: m, vao: await goi('POST', '/auth/register', { ...f, ma: m }) };
  };

  try {
    await checkAsync('D15-3 · GV: xin mã chưa tạo gì; đúng mã → vào ngay, đúng vai + chi nhánh + kỹ năng, không ai phải duyệt, không chuông cho Quản trị', async () => {
      donGioiHan();
      const f = don({ branches: ['mb', 'BC'], skills: ['listening', 'speaking'], roles: [{ role: 'system_admin', branches: [] }], approval_state: 'approved', status: 'active' });
      const tb0 = one("SELECT COUNT(*) n FROM notifications WHERE kind = 'dang_ky'").n;
      const n0 = one('SELECT COUNT(*) n FROM users').n;
      const { xin, ma: m, vao } = await dangKy(f);
      assert(!xin.tho.includes(m), 'phản hồi có mã');
      assert(vao.s === 200 && /HttpOnly/i.test(vao.ck ?? '') && !vao.tho.includes(m), `vào: ${vao.s} ${vao.tho}`);
      assert(one('SELECT COUNT(*) n FROM users').n === n0 + 1, 'số tài khoản');
      const u = one('SELECT * FROM users WHERE email = ?', f.email);
      assert(u.approval_state === 'approved' && u.approved_at && u.approved_by === null && u.title === 'Giáo viên' && u.phone === '0900 000 000', JSON.stringify([u.approval_state, u.approved_by, u.title, u.phone]));
      assert(vaiCua(u.id) === 'teacher:BC,teacher:MB', vaiCua(u.id));
      assert(kn(u.id).join() === 'listening,speaking', kn(u.id).join());
      const toi = await goi('GET', '/demo/session', undefined, phien(vao.ck));
      assert(toi.s === 200 && toi.tho.includes(f.fullName) && toi.j.user.email === f.email, `phiên: ${toi.s} ${JSON.stringify(toi.j.user)}`);   // N376: hộp đăng nhập lại điền sẵn email
      assert(one("SELECT COUNT(*) n FROM notifications WHERE kind = 'dang_ky'").n === tb0, 'vẫn báo Quản trị duyệt');
      const nk = one("SELECT * FROM audit_logs WHERE action = 'user_registered' AND entity_id = ?", u.id);
      assert(nk && nk.actor_user_id === u.id && !JSON.stringify(nk).includes(m) && !JSON.stringify(nk).includes('matkhau-dk'), 'nhật ký');
      const lai = await goi('POST', '/auth/register', { ...f, ma: m });
      assert(lai.s === 409, `dùng lại mã: ${lai.s}`);
      assert((await goi('POST', '/auth/login', { email: f.email, password: 'matkhau-dk' })).s === 200, 'đăng nhập lại bằng mật khẩu');
    });

    await checkAsync('D15-3 · Mọi vai trong danh sách: chức danh + vai đúng; CX / Xếp lịch không chi nhánh = toàn hệ thống; kỹ năng chỉ lưu cho GV; form không gửi vai = GV', async () => {
      const ten: Record<string, string> = { teacher: 'Giáo viên', manager: 'Head', consultant: 'Tư vấn viên', cx: 'CX', office_admin: 'Admin', scheduler: 'Chuyên viên Xếp lịch' };
      for (const role of Object.keys(ten)) {
        donGioiHan();
        const f = don({ role, skills: ['reading'], branches: ['cx', 'scheduler'].includes(role) ? [] : ['MB'] });
        const { vao } = await dangKy(f);
        const u = one('SELECT id, title FROM users WHERE email = ?', f.email);
        assert(vao.s === 200 && u.title === ten[role] && vaiCua(u.id) === `${role}:${f.branches.length ? 'MB' : '*'}`, `${role}: ${vao.s} ${u?.title} ${u && vaiCua(u.id)}`);
        assert(kn(u.id).length === (role === 'teacher' ? 1 : 0), `${role}: ${kn(u.id)}`);
      }
      donGioiHan();
      const f = don(); delete (f as any).role;
      await dangKy(f);
      assert(vaiCua(one('SELECT id FROM users WHERE email = ?', f.email).id) === 'teacher:MB', 'không gửi vai');
    });

    await checkAsync('D15 · N376: Head tự đăng ký ở chi nhánh đã có Head thì chưa nhận việc; gỡ chi nhánh hoặc khoá Head cũ → sang người mới; chi nhánh trống → nhận ngay', async () => {
      const { headCua } = await import('../worklist/nguoiNhan.ts');
      const cn = (ma: string) => one('SELECT id FROM branches WHERE code = ?', ma).id as number;
      donGioiHan();
      const f = don({ role: 'manager', branches: ['MB'] });
      assert((await dangKy(f)).vao.s === 200, 'đăng ký Head');
      const moi = one('SELECT id FROM users WHERE email = ?', f.email).id as number;
      const tuyen = (ten: string, branches: string[]) => accounts.createAccount(P.admin, {
        email: `n376.${ten}${accounts.EMAIL_SUFFIX}`, password: 'matkhau-dot15', fullName: `Head ${ten}`, roles: [{ role: 'manager', branches }] }).userId as number;
      const nhan = (ma: string) => { xoaNho(); return headCua(cn(ma)); };
      const chiCon = (...ids: number[]) => conn.prepare(`UPDATE user_roles SET status = 'inactive' WHERE role_id = (SELECT id FROM roles WHERE key = 'manager') AND user_id NOT IN (SELECT value FROM json_each(?))`).run(JSON.stringify(ids));
      thu(() => {
        const cu = tuyen('cu', ['MB', 'BC']); chiCon(cu, moi);
        assert(nhan('MB') === cu, `Head cũ giữ 2 chi nhánh phải giữ việc MB (đang ${nhan('MB')}, cũ ${cu}, mới ${moi})`);
        voiXacNhan(() => accounts.setRoles(P.admin, cu, [{ role: 'manager', branches: ['BC'] }]));
        assert(nhan('MB') === moi && nhan('BC') === cu, 'gỡ MB khỏi Head cũ → Head mới nhận MB');
      });
      thu(() => {
        const cu = tuyen('khoa', ['MB', 'BC']); chiCon(cu, moi);
        conn.prepare("UPDATE users SET status = 'inactive' WHERE id = ?").run(cu);
        assert(nhan('MB') === moi, 'Head cũ bị khoá → Head mới nhận');
      });
      thu(() => {
        const heThong = tuyen('he-thong', ['BC']);
        conn.prepare("UPDATE user_roles SET branch_id = NULL WHERE user_id = ?").run(heThong); chiCon(heThong, moi);
        assert(nhan('MB') === moi && nhan('BC') === heThong, 'chi nhánh chưa có Head riêng: người tự đăng ký đứng trước Head toàn hệ thống và Quản trị');
      });
      thu(() => {
        const nhieu = tuyen('nhieu', ['MB', 'BC']); const it = tuyen('it', ['MB']); const sau = tuyen('sau', ['MB']); chiCon(nhieu, it, sau);
        assert(nhan('MB') === it, 'Head do Quản trị tạo: ít chi nhánh nhất, hoà thì gán sớm hơn');
      });
    });

    await checkAsync('D15-3 · Vai ngoài danh sách, thiếu ô, sai đuôi email → 400 ở cả hai đường, không gửi thư, không tạo', async () => {
      const n0 = one('SELECT COUNT(*) n FROM users').n; const t0 = thuSvc.thuDaGui().length;
      const xau = [...['system_admin', 'branch_director', 'lead_consultant', 'head_tutor', 'branch_admin', 'hacker', ' teacher', 7, {}].map((role) => ({ role })),
        { branches: [] }, { branches: ['XX'] }, { fullName: ' ' }, { password: '123' }, { email: 'thu@gmail.com' }, { phone: {} }];
      await voiEnv({ MAIL_GIA: '1' }, () => batLog(async () => {
        for (const o of xau) {
          donGioiHan();
          for (const d of ['/auth/register/ma', '/auth/register']) { const r = await goi('POST', d, don({ ma: '123456', ...o })); assert(r.s === 400 && !r.j.details?.code, `${d} ${JSON.stringify(o)}: ${r.s} ${r.tho}`); }
        }
      }));
      assert(one('SELECT COUNT(*) n FROM users').n === n0 && thuSvc.thuDaGui().length === t0, 'đã tạo hoặc đã gửi');
    });

    await checkAsync('D15-3 · Không có mã, mã sai, mã của email khác → không tạo; mã sai trả số lần còn lại; đổi email rồi thì mã cũ không dùng được', async () => {
      donGioiHan();
      const f = don(); const g = don();
      await voiEnv({ MAIL_GIA: '1' }, () => batLog(async () => { await goi('POST', '/auth/register/ma', f); }));
      const m = maTrongThu(f.email);
      const thieu = await goi('POST', '/auth/register', f);
      const sai = await goi('POST', '/auth/register', { ...f, ma: maSai(m) });
      const khac = await goi('POST', '/auth/register', { ...g, ma: m });
      assert(thieu.s === 400 && sai.s === 400 && sai.j.details.code === 'MA_SAI' && sai.j.details.con === 4 && khac.j.details.code === 'MA_HET_HAN', [thieu.tho, sai.tho, khac.tho].join(' | '));
      assert(!one('SELECT 1 FROM users WHERE email IN (?, ?)', f.email, g.email), 'đã tạo tài khoản');
      assert(!thieu.ck && !sai.ck && !khac.ck, 'có cookie');
    });

    await checkAsync('D15-3 · Email đã có tài khoản → 409 EMAIL_DA_CO; khoá / đã xoá → 409 "đã bị khoá"; không gửi mã', async () => {
      donGioiHan();
      const f = don(); await dangKy(f);
      const id = one('SELECT id FROM users WHERE email = ?', f.email).id; const t0 = thuSvc.thuDaGui().length;
      const r = await goi('POST', '/auth/register/ma', { ...f, email: f.email.toUpperCase() });
      assert(r.s === 409 && r.j.details.code === 'EMAIL_DA_CO' && r.j.error === 'Email này đã có tài khoản.', r.tho);
      for (const st of ['locked', 'deleted']) {
        conn.prepare('UPDATE users SET status = ? WHERE id = ?').run(st, id);
        for (const d of ['/auth/register/ma', '/auth/register']) { const k = await goi('POST', d, { ...f, ma: '123456' }); assert(k.s === 409 && k.j.error === 'Email này đã bị khoá. Liên hệ Quản trị.', `${st} ${d}: ${k.s} ${k.tho}`); }
      }
      assert(thuSvc.thuDaGui().length === t0, 'vẫn gửi mã');
    });

    await checkAsync('D15-3 · Đơn cũ đang chờ / bị từ chối: đăng ký lại bằng mã → vào bằng chính dòng cũ với thông tin mới; đơn cũ đang khoá thì không', async () => {
      for (const tt of ['pending', 'declined']) {
        donGioiHan();
        const f = don({ role: 'consultant', branches: ['CP'], fullName: 'Tên Mới' });
        const { userId } = donChoDuyet(accounts, conn, { email: f.email, password: 'matkhau-cu', fullName: 'Tên Cũ', skills: ['reading'] });
        if (tt === 'declined') accounts.decline(P.admin, userId, 'Lý do cũ');
        const { vao } = await dangKy(f);
        const u = one('SELECT * FROM users WHERE email = ?', f.email);
        assert(vao.s === 200 && u.id === userId && u.full_name === 'Tên Mới' && u.approval_state === 'approved' && u.decline_reason === null && u.title === 'Tư vấn viên', `${tt}: ${vao.tho} ${JSON.stringify(u)}`);
        assert(vaiCua(userId) === 'consultant:CP' && kn(userId).length === 0, `${vaiCua(userId)} ${kn(userId)}`);
        assert((await goi('POST', '/auth/login', { email: f.email, password: 'matkhau-cu' })).s === 400, 'mật khẩu cũ còn vào được');
      }
      donGioiHan();
      const f = don(); const { userId } = donChoDuyet(accounts, conn, { email: f.email });
      conn.prepare("UPDATE users SET status = 'locked' WHERE id = ?").run(userId);
      assert((await goi('POST', '/auth/register/ma', f)).s === 409, 'đơn cũ đang khoá');
    });

    await checkAsync('D15-3 · Hai yêu cầu cùng mã cùng lúc → một tài khoản; phiên cũ trên máy bị huỷ khi đăng ký người mới', async () => {
      donGioiHan();
      const a = don(); const x = await dangKy(a);
      const f = don();
      await voiEnv({ MAIL_GIA: '1' }, () => batLog(async () => { await goi('POST', '/auth/register/ma', f); }));
      const m = maTrongThu(f.email);
      const kq = await Promise.all([goi('POST', '/auth/register', { ...f, ma: m }, phien(x.vao.ck)), goi('POST', '/auth/register', { ...f, ma: m })]);
      assert(kq.filter((k) => k.s === 200).length === 1 && one('SELECT COUNT(*) n FROM users WHERE email = ?', f.email).n === 1, kq.map((k) => k.s).join());
      donGioiHan();
      const g = don();
      await voiEnv({ MAIL_GIA: '1' }, () => batLog(async () => { await goi('POST', '/auth/register/ma', g); }));
      const c = await dangKy(don());
      assert((await goi('POST', '/auth/register', { ...g, ma: maTrongThu(g.email) }, phien(c.vao.ck))).s === 200, 'đăng ký khi đang có phiên');
      assert((await goi('GET', '/my-work', undefined, phien(c.vao.ck))).s === 401, 'phiên cũ còn dùng được');
    });

    await checkAsync('D15-3 · Gửi mã có trần theo IP (30 / giờ, tính cả lần hỏng); thư hỏng → 502, không tạo gì; số câu SQL', async () => {
      donGioiHan();
      const f = don();
      const e = await voiEnv({ MAIL_GIA: 'loi' }, () => goi('POST', '/auth/register/ma', f));
      assert(e.s === 502 && !one('SELECT 1 FROM ma_xac_nhan LIMIT 1'), `thư hỏng: ${e.s} ${e.tho}`);
      donGioiHan();
      const { xin, vao } = await dangKy(don({ branches: ['MB', 'BC'], skills: ['listening', 'reading'] }));
      console.log(`      số câu SQL: xin mã ${xin.cau} · vào ${vao.cau}`);
      assert(xin.cau <= 12 && vao.cau <= 30, `xin mã ${xin.cau} · vào ${vao.cau}`);
      donGioiHan();
      for (let i = 0; i < 30; i += 1) assert((await goi('POST', '/auth/register/ma', { email: 'thieu' })).s === 400, `lần ${i + 1}`);
      const r = await goi('POST', '/auth/register/ma', don());
      assert(r.s === 429 && /từ mạng này/.test(r.j.error), `lần 31: ${r.s} ${r.tho}`);
    });
    /* ---------------------------------------------------------------- Việc 4: quên mật khẩu */
    const QMK = '/auth/quen-mat-khau';
    /** Tài khoản mới đang dùng được + một phiên trên máy khác. */
    const nguoi = async () => { donGioiHan(); const f = don(); const { vao } = await dangKy(f); donGioiHan(); return { ...f, id: one('SELECT id FROM users WHERE email = ?', f.email).id as number, mayKhac: phien(vao.ck) }; };
    const xinMaQmk = async (email: string) => { let r: any; await voiEnv({ MAIL_GIA: '1' }, () => batLog(async () => { r = await goi('POST', `${QMK}/ma`, { email }); })); return r; };
    const vaoBang = async (email: string, password: string) => (await goi('POST', '/auth/login', { email, password })).s;

    await checkAsync('D15-3 · Quản trị xoá tài khoản bằng nút Xoá (email bị đổi thành da-xoa-…): email cũ không tự đăng ký lại, không quên mật khẩu được; Khôi phục thì dùng lại được', async () => {
      const xoa = await load('../platform/xoaTaiKhoan.ts');
      const u = await nguoi(); const t0 = thuSvc.thuDaGui().length;
      xoa.xoaTaiKhoan(P.admin, u.id);
      assert(one('SELECT email FROM users WHERE id = ?', u.id).email !== u.email, 'xoá phải đổi email');
      const dk = await goi('POST', '/auth/register/ma', { ...u, email: u.email.toUpperCase() }), qmk = await goi('POST', '/auth/quen-mat-khau/ma', { email: u.email });
      assert(dk.s === 409 && dk.j.error === 'Email này đã bị khoá. Liên hệ Quản trị.', `đăng ký: ${dk.s} ${dk.tho}`);
      assert(qmk.s === 403 && qmk.j.error === 'Tài khoản đã bị khoá. Liên hệ Quản trị.' && thuSvc.thuDaGui().length === t0, `quên mật khẩu: ${qmk.s} ${qmk.tho}`);
      xoa.khoiPhucTaiKhoan(P.admin, u.id); donGioiHan();
      assert((await goi('POST', '/auth/login', { email: u.email, password: u.password })).s === 200 && (await goi('POST', '/auth/register/ma', u)).j.details?.code === 'EMAIL_DA_CO', 'khôi phục');
    });

    await checkAsync('D15-4 · Đúng mã → đổi mật khẩu và vào luôn; mật khẩu cũ hỏng ngay, máy khác bị đăng xuất, nhật ký ghi chính họ', async () => {
      const u = await nguoi();
      const xin = await xinMaQmk(` ${u.email.toUpperCase()} `);
      const m = maTrongThu(u.email);
      assert(xin.s === 200 && xin.j.choGiay === 60 && !xin.tho.includes(m), `xin: ${xin.s} ${xin.tho}`);
      const kiem = await goi('POST', `${QMK}/kiem`, { email: u.email, ma: m });
      assert(kiem.s === 200 && !kiem.ck && kiem.j.ok === true && Object.keys(kiem.j).length === 1, `kiểm: ${kiem.s} ${kiem.tho}`);
      assert((await goi('POST', `${QMK}/kiem`, { email: u.email, ma: m })).s === 200, 'kiểm mã xoá mất mã');
      let doi: any;
      const log = await batLog(async () => { doi = await goi('POST', QMK, { email: u.email, ma: m, password: 'mat-khau-moi' }); });
      assert(doi.s === 200 && /HttpOnly/i.test(doi.ck ?? '') && !doi.tho.includes(m) && !/mat-khau-moi/.test(doi.tho + log) && !log.includes(m), `đổi: ${doi.s} ${doi.tho}`);
      assert((await goi('GET', '/my-work', undefined, phien(doi.ck))).s === 200, 'phiên mới');
      assert((await goi('GET', '/my-work', undefined, u.mayKhac)).s === 401, 'máy khác còn đăng nhập');
      assert(await vaoBang(u.email, u.password) === 400 && await vaoBang(u.email, 'mat-khau-moi') === 200, 'mật khẩu');
      const nk = one("SELECT * FROM audit_logs WHERE action = 'password_reset' AND entity_id = ? ORDER BY id DESC", u.id);
      assert(nk?.actor_user_id === u.id && !JSON.stringify(nk).includes(m) && !JSON.stringify(nk).includes('mat-khau-moi'), 'nhật ký');
      assert((await goi('POST', QMK, { email: u.email, ma: m, password: 'lan-hai-nua' })).j.details?.code === 'MA_HET_HAN', 'mã dùng lại được');
      console.log(`      số câu SQL: xin mã ${xin.cau} · kiểm ${kiem.cau} · đổi ${doi.cau}`);
      assert(xin.cau <= 10 && kiem.cau <= 10 && doi.cau <= 20, `${xin.cau} · ${kiem.cau} · ${doi.cau}`);
    });

    await checkAsync('D15-4 · Email chưa có tài khoản, sai đuôi, đơn cũ chưa duyệt → CHUA_CO_TK; khoá / đã xoá → 403; không gửi thư, và không vào được bằng mã đã xin trước khi khoá', async () => {
      const u = await nguoi(); const t0 = () => thuSvc.thuDaGui().length;
      const n0 = t0();
      for (const email of ['chua.co.ai.pisa@gmail.com', 'ai.do@gmail.com', '', 7]) { donGioiHan(); const r = await xinMaQmk(email as string); assert(r.s === 404 && r.j.details?.code === 'CHUA_CO_TK', `${email}: ${r.s} ${r.tho}`); }
      const cho = donChoDuyet(accounts, conn, don()).userId; donGioiHan();
      assert((await xinMaQmk(one('SELECT email FROM users WHERE id = ?', cho).email)).j.details?.code === 'CHUA_CO_TK', 'đơn cũ');
      assert(t0() === n0, 'đã gửi thư');
      await xinMaQmk(u.email); const m = maTrongThu(u.email);
      for (const st of ['locked', 'deleted']) {
        conn.prepare('UPDATE users SET status = ? WHERE id = ?').run(st, u.id);
        conn.exec("DELETE FROM auth_attempts");
        const r = await xinMaQmk(u.email);
        assert(r.s === 403 && /đã bị khoá/.test(r.j.error), `${st}: ${r.s} ${r.tho}`);
        const d = await goi('POST', QMK, { email: u.email, ma: m, password: 'mat-khau-moi' });
        assert(d.s === 403 && !d.ck, `${st} đổi: ${d.s} ${d.tho}`);
      }
      conn.prepare("UPDATE users SET status = 'active' WHERE id = ?").run(u.id);
      assert(await vaoBang(u.email, u.password) === 200, 'mật khẩu cũ bị đổi');
    });

    await checkAsync('D15-4 · Email đang bị khoá đăng nhập vì gõ sai nhiều lần: vẫn lấy lại được, rồi đăng nhập được ngay', async () => {
      const u = await nguoi();
      let s = 0;
      for (let i = 0; i < 40 && s !== 429; i += 1) s = await vaoBang(u.email, 'sai-bet');
      assert(s === 429 && await vaoBang(u.email, u.password) === 429, `chưa khoá: ${s}`);
      conn.exec("DELETE FROM auth_attempts WHERE kind = 'dang_nhap_ip'");
      await xinMaQmk(u.email);
      assert((await goi('POST', QMK, { email: u.email, ma: maTrongThu(u.email), password: 'mat-khau-moi' })).s === 200, 'đổi');
      assert(await vaoBang(u.email, 'mat-khau-moi') === 200, 'vẫn bị khoá đăng nhập');
    });

    await checkAsync('D15-4 · Không mã / sai mã / mã của đăng ký → 400, không đổi gì; mật khẩu mới ngắn → 400, không mất lượt thử; sai 5 lần → mã chết; trần sai theo mạng', async () => {
      const u = await nguoi();
      assert((await goi('POST', QMK, { email: u.email, password: 'mat-khau-moi' })).s === 400, 'không mã');
      await xinMaQmk(u.email); const m = maTrongThu(u.email);
      for (const password of ['123', '', undefined, 7]) { const r = await goi('POST', QMK, { email: u.email, ma: maSai(m), password }); assert(r.s === 400 && !r.j.details?.code, `mật khẩu ${password}: ${r.s} ${r.tho}`); }
      const con: number[] = [];
      for (const d of [`${QMK}/kiem`, QMK, `${QMK}/kiem`, QMK]) con.push((await goi('POST', d, { email: u.email, ma: maSai(m), password: 'mat-khau-moi' })).j.details?.con);
      assert(con.join() === '4,3,2,1', `còn ${con}`);
      assert((await goi('POST', `${QMK}/kiem`, { email: u.email, ma: maSai(m) })).j.details?.code === 'MA_HET_HAN', 'lần 5');
      assert((await goi('POST', QMK, { email: u.email, ma: m, password: 'mat-khau-moi' })).j.details?.code === 'MA_HET_HAN', 'mã chết vẫn dùng được');
      assert(await vaoBang(u.email, u.password) === 200, 'mật khẩu bị đổi');
      let s = 0; let i = 0;
      for (; i < 60 && s !== 429; i += 1) s = (await goi('POST', i % 2 ? QMK : `${QMK}/kiem`, { email: u.email, ma: '000000', password: 'mat-khau-moi' })).s;
      assert(s === 429, `không có trần sai theo mạng (${i} lần)`);
    });

    // ---------------------------------------------------------------- Việc 5 · thư nhắc 7 giờ sáng thứ Hai (N361, N368 ③)
    const nhac = await load('../ops/thuNhacViec.ts');
    const { demoToday } = await import('../demoConfig.ts');
    const { addDays: congNgay, todayInBusinessTz } = await import('../util.ts');
    const { mondayOfDate } = await import('../../../shared/domain/week.ts');
    const { readFileSync } = await import('node:fs');
    const donNhac = () => conn.exec('DELETE FROM thu_nhac');
    const T2 = mondayOfDate(demoToday());
    /** Một lượt gửi bằng bộ gửi giả; trả kết quả + các thư của lượt đó. */
    const luot = async (o: any = {}, env: any = { MAIL_GIA: '1' }) => {
      const truoc = thuSvc.thuDaGui().length; let kq: any;
      const log = await batLog(() => voiEnv(env, async () => { kq = await nhac.guiThuNhac(o); }));
      return { kq, log, ds: thuSvc.thuDaGui().slice(truoc) as { toi: string; tieuDe: string; chu: string; html: string }[] };
    };
    const NHAN = `SELECT id, email FROM users u WHERE status = 'active' AND approval_state = 'approved' AND deleted_at IS NULL AND email LIKE '%${accounts.EMAIL_SUFFIX}'
      AND EXISTS (SELECT 1 FROM user_roles ur WHERE ur.user_id = u.id AND ur.status = 'active')`;

    check('D15-5 · Lịch: mười hai lượt 07:00 – 07:55 sáng thứ Hai giờ VN, netlify.toml khớp hằng số; hàm Netlify tự bật bản chính và chỉ gọi guiThuNhac', () => {
      const toml = readFileSync('netlify.toml', 'utf8');
      const khoi = /\[functions\."thu-nhac"\][^[]*schedule\s*=\s*"([^"]+)"/.exec(toml);
      assert(khoi?.[1] === nhac.LICH_THU_NHAC && nhac.LICH_THU_NHAC === '*/5 0 * * 1', `toml: ${khoi?.[1]}`);
      assert(new Date('2026-12-28T00:00:00Z').getUTCDay() === 1 && todayInBusinessTz(new Date('2026-12-28T00:00:00Z')) === '2026-12-28', '00:00 UTC thứ Hai = 07:00 thứ Hai giờ VN');
      const ham = readFileSync('netlify/functions/thu-nhac.ts', 'utf8');
      assert(/process\.env\.BAN_CHINH\s*=\s*'1'/.test(ham) && /guiThuNhac\(\)/.test(ham), 'hàm Netlify');
    });

    check('D15-5 · Bảng thu_nhac: DB cũ được thêm đúng như schema.sql, chạy lại không đổi gì', () => {
      const cot = (c: any) => JSON.stringify((c.prepare('PRAGMA table_info(thu_nhac)').all() as any[]).map((x) => [x.name, x.type, x.notnull, x.dflt_value, x.pk]));
      const cu = new SqliteDb(':memory:');
      try {
        const l1: string[] = []; mig.migratePrDot15(cu, l1); const l2: string[] = []; mig.migratePrDot15(cu, l2);
        assert(l1.length === 2 && l2.length === 0, `lần 1 ${l1.length}, lần 2 ${l2.length}`);
        assert(cot(cu) === cot(conn) && cot(conn) !== '[]', `${cot(cu)} ≠ ${cot(conn)}`);
      } finally { cu.close(); }
    });

    check('D15-5 · Chia việc: hạn trước hôm nay = quá hạn; hôm nay tới Chủ nhật = tuần này; thứ Hai sau và việc không hạn thì bỏ', () => {
      const v = (due: string | null) => ({ due });
      const c = nhac.chiaViec(['2026-12-27', '2026-12-28', '2027-01-03', '2027-01-04', null].map(v), '2026-12-28');
      assert(c.quaHan.map((x: any) => x.due).join() === '2026-12-27' && c.tuanNay.map((x: any) => x.due).join() === '2026-12-28,2027-01-03', JSON.stringify(c));
      const giua = nhac.chiaViec(['2026-12-29', '2026-12-30', '2027-01-03', '2027-01-04'].map(v), '2026-12-30');
      assert(giua.quaHan.length === 1 && giua.tuanNay.length === 2, 'chạy giữa tuần');
      const lon = nhac.chiaViec(['2026-12-31', '2026-12-29', '2026-12-20', '2026-12-10'].map(v), '2026-12-28');
      assert([...lon.quaHan, ...lon.tuanNay].map((x: any) => x.due).join() === '2026-12-10,2026-12-20,2026-12-29,2026-12-31', 'hạn sớm phải đứng trước (thư cắt ở 15 dòng)');
    });

    await checkAsync('D15-5 · GV, TVV, Head: số việc quá hạn trong thư = số trên trang Công việc của chính người đó', async () => {
      for (const vai of ['teacher', 'consultant', 'manager']) {
        const us = conn.prepare(`${NHAN} AND EXISTS (SELECT 1 FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE ur.user_id = u.id AND ur.status = 'active' AND r.key = ?) ORDER BY id LIMIT 4`).all(vai) as any[];
        assert(us.length > 0, `bộ thử không có ${vai}`);
        for (const u of us) {
          const ck = phien((await goi('POST', '/demo/session', { userId: u.id })).ck);
          const web = (await goi('GET', '/my-work', undefined, ck)).j;
          const thuV = nhac.viecCuaThu(u.id, demoToday());
          assert(thuV.quaHan.length === web.summary.viecQuaHan, `${vai} ${u.id}: thư ${thuV.quaHan.length}, web ${web.summary.viecQuaHan}`);
          const hanWeb = new Set((web.dong as any[]).flatMap((d) => [d, ...(d.con ?? [])]).map((d) => d.due));
          assert([...thuV.quaHan, ...thuV.tuanNay].every((x: any) => hanWeb.has(x.due)), `${vai} ${u.id}: thư có hạn web không có`);
        }
      }
    });

    await checkAsync('D15-5 · Mỗi người một thư mỗi tuần: chạy lại không gửi nữa; không việc → ghi 0, không gửi; đã khoá / chờ duyệt / không vai / email lạ → không nhận; tới tuần sau gửi lại', async () => {
      donNhac();
      const khoa = await nguoi(), choDuyet = await nguoi(), khongVai = await nguoi(), laEmail = await nguoi();
      const id = (e: string) => one('SELECT id FROM users WHERE email = ?', e).id as number;
      const idLa = id(laEmail.email);
      conn.prepare("UPDATE users SET status = 'deleted', deleted_at = '2026-01-01' WHERE id = ?").run(id(khoa.email));
      conn.prepare("UPDATE users SET approval_state = 'pending' WHERE id = ?").run(id(choDuyet.email));
      conn.prepare("UPDATE user_roles SET status = 'inactive' WHERE user_id = ?").run(id(khongVai.email));
      conn.prepare("UPDATE users SET email = 'nguoi.la@example.com' WHERE id = ?").run(idLa);
      const nhan = conn.prepare(NHAN).all() as any[];
      const a = await luot();
      assert(a.kq.conLai === 0 && a.kq.loi === 0 && a.kq.gui === a.ds.length && a.kq.gui > 0 && a.kq.gui + a.kq.khongViec === nhan.length, `${JSON.stringify(a.kq)} / ${nhan.length} người, ${a.ds.length} thư`);
      const toi = a.ds.map((x) => x.toi);
      assert(new Set(toi).size === toi.length && toi.every((e) => nhan.some((n) => n.email === e)), 'gửi trùng hoặc gửi nhầm người');
      const dong = conn.prepare('SELECT n.*, u.email FROM thu_nhac n JOIN users u ON u.id = n.user_id').all() as any[];
      assert(dong.length === nhan.length && dong.every((d) => d.tuan === T2 && (d.so_viec > 0) === toi.includes(d.email)), 'dòng thu_nhac');
      for (const [i, t2] of a.ds.entries()) assert(/^(\d+ việc quá hạn, )?\d+ việc đến hạn tuần này$|^\d+ việc quá hạn$/.test(t2.tieuDe) && !/(^|\D)0 việc/.test(t2.tieuDe), `thư ${i}: ${t2.tieuDe}`);
      const b = await luot();
      assert(b.kq.gui === 0 && b.kq.khongViec === 0 && b.ds.length === 0, `lần hai: ${JSON.stringify(b.kq)}`);
      conn.prepare('UPDATE thu_nhac SET tuan = ?').run(congNgay(T2, -7));
      assert((await luot()).ds.length === a.ds.length, 'tuần sau');
    });

    await checkAsync('D15-5 · Lỗi giữa chừng: người gửi hỏng được bỏ chỗ và gửi lại ở lượt sau, người khác vẫn nhận; log không có email; hết giờ thì dừng, còn lại lượt sau', async () => {
      donNhac();
      const du = (await luot()).ds.map((x) => x.toi).sort(); donNhac();
      assert(du.length > 1, 'cần từ hai người có việc');
      let het = await luot({ hanMs: 0 });
      assert(het.kq.conLai > 0 && het.ds.length === 0 && one('SELECT COUNT(*) n FROM thu_nhac').n === 0, `hết giờ: ${JSON.stringify(het.kq)}`);
      const hong = du[0];
      const a = await luot({ gui: (t2: any, o: any) => (t2.toi === hong ? Promise.reject(new Error(`hỏng ${hong}`)) : thuSvc.guiThu(t2, o)) });
      assert(a.kq.loi === 1 && a.kq.conLai === 1 && a.ds.map((x) => x.toi).sort().join() === du.slice(1).join(), JSON.stringify(a.kq));
      assert(!a.log.includes(hong), 'log có email người nhận');
      const b = await luot();
      assert(b.kq.gui === 1 && b.ds[0].toi === hong && b.kq.conLai === 0, JSON.stringify(b.kq));
      donNhac();
      const tat = await luot({}, {});
      assert(tat.kq.boQua === 'thu-tat' && tat.ds.length === 0 && one('SELECT COUNT(*) n FROM thu_nhac').n === 0, `thiếu khoá: ${JSON.stringify(tat.kq)}`);
      het = await luot({}, { MAIL_GIA: 'loi' });
      assert(het.kq.gui === 0 && het.kq.loi === du.length && one('SELECT COUNT(*) n FROM thu_nhac WHERE so_viec > 0').n === 0, `Gmail hỏng: ${JSON.stringify(het.kq)}`);
    });

    check('D15-5 · Nội dung thư: vế 0 bỏ; quá 15 dòng thì "và 6 việc nữa"; ký tự HTML được thoát; nút theo địa chỉ web, không có thì bỏ', () => {
      const d = (i: number, due: string, ten = 'Nhập điểm') => ({ ten, o: `<script>alert(${i})</script> & "x"`, due });
      const quaHan = Array.from({ length: 21 }, (_x, i) => d(i, '2026-12-20'));
      const x = nhac.thuNhac('a.pisa@gmail.com', { quaHan, tuanNay: [d(99, '2026-12-30', 'Việc\r\nBcc: la@x.vn')] }, 'https://pisa.example');
      assert(x.tieuDe === '21 việc quá hạn, 1 việc đến hạn tuần này' && x.toi === 'a.pisa@gmail.com', x.tieuDe);
      assert(x.html.includes('và 6 việc nữa') && x.chu.includes('và 6 việc nữa') && x.html.includes('20/12/26') && !x.html.includes('alert(15)') && x.html.includes('alert(14)'), 'cắt 15 dòng');
      assert(!x.html.includes('<script') && x.html.includes('&lt;script&gt;') && x.html.includes('&amp;') && !x.html.includes('"x"'), 'chưa thoát HTML');
      assert(!/[\r\n]Bcc/.test(x.chu) && x.html.includes('href="https://pisa.example/cong-viec"') && x.html.includes('Mở Công việc') && x.chu.includes('https://pisa.example/cong-viec'), 'nút');
      const y = nhac.thuNhac('a.pisa@gmail.com', { quaHan: [], tuanNay: [d(1, '2026-12-30')] }, '');
      assert(y.tieuDe === '1 việc đến hạn tuần này' && !y.html.includes('Quá hạn') && !y.html.includes('Mở Công việc') && !y.html.includes('href'), y.tieuDe);
      assert(nhac.thuNhac('a.pisa@gmail.com', { quaHan: [d(1, '2026-12-20')], tuanNay: [] }, '').tieuDe === '1 việc quá hạn', 'chỉ quá hạn');
      assert(moiTruong.diaChiWeb({ URL: 'https://pisa.example/' }) === 'https://pisa.example' && moiTruong.diaChiWeb({}) === '' && moiTruong.diaChiWeb({ URL: 'javascript:alert(1)' }) === '', 'địa chỉ web');
    });

    check('D15-5 · Dòng việc trong thư: tên như trang Công việc (N376 ③), không kèm nội dung PA; HV · lớp, hoặc lớp · số HV; dòng gộp nhiều HV giữ một dòng', () => {
      const goc = { studentId: null, studentName: '', classCode: 'FT-1', due: '2026-12-20', urgency: 'overdue', mine: true, actionLabel: '' };
      const x = nhac.dongThu([
        { ...goc, key: 'a', group: 'ghi_ket_qua_pa', tieuDe: 'Kết quả cuối · Học thêm từ vựng chủ đề khó', studentId: 7, studentName: 'HV Một', kyNang: ['R'] },
        { ...goc, key: 'gop:kq', group: 'ghi_ket_qua_pa', tieuDe: 'Kết quả PA · FT-1 · 2 HV', studentName: 'Lớp FT-1', actionLabel: '2 HV',
          con: [{ ...goc, key: 'b', group: 'ghi_ket_qua_pa', studentId: 8, studentName: 'HV Hai' }, { ...goc, key: 'c', group: 'ghi_ket_qua_pa', studentId: 9, studentName: 'HV Ba' }] },
        { ...goc, key: 'k2', group: 'ghi_ket_qua_pa', tieuDe: 'Kết quả cuối · Nội dung', studentId: 7, studentName: 'HV Một', kyNang: ['W'], kn: 'writing2', luot: 'mt:1' },
        { ...goc, key: 'bg', group: 'ban_giao', tieuDe: 'Bàn giao môn L, W1', studentName: '', kyNang: ['L', 'W'] },
        { ...goc, key: 'nguoi-khac', group: 'mgmt', tieuDe: 'Việc người khác', mine: false },
        { ...goc, key: 'bc-dot:1', group: 'bc_ph_dot', tieuDe: 'Theo dõi Báo cáo PH' },
      ]);
      assert(JSON.stringify(x.map((d: any) => [d.ten, d.o])) === JSON.stringify([['Kết quả PA R', 'HV Một · FT-1'], ['Kết quả PA', 'FT-1 · 2 HV'], ['Kết quả PA · MT1 W2', 'HV Một · FT-1'], ['Bàn giao · Chuyển lớp L, W1', 'FT-1']]), JSON.stringify(x));
    });

    check('D15-5 · Tốc độ: đọc việc cho mọi tài khoản dùng bộ nhớ đọc, trung bình dưới 40 câu mỗi người', () => {
      const us = conn.prepare(NHAN).all() as any[]; const n0 = soCauSql(); const t0 = performance.now();
      for (const u of us) nhac.viecCuaThu(u.id, demoToday());
      const cau = (soCauSql() - n0) / us.length;
      console.log(`      thư nhắc: ${us.length} người · ${cau.toFixed(1)} câu · ${((performance.now() - t0) / us.length).toFixed(0)} ms mỗi người`);
      assert(cau <= 40, `${cau.toFixed(1)} câu mỗi người`);
    });
  } finally { may.close(); donGioiHan(); xoaNho(); }
}
