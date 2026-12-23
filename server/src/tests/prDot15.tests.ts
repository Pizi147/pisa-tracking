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
      assert(l1.length === 1 && l2.length === 0, `lần 1 ${l1.length}, lần 2 ${l2.length}`);
      assert(cot(cu) === cot(conn) && cot(conn) !== '[]', `${cot(cu)} ≠ ${cot(conn)}`);
    } finally { cu.close(); }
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
    assert(e?.details?.code === 'MA_HET_HAN', `lần 5: ${JSON.stringify(e?.details)}`);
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

  await checkAsync('D15-2 · Thư hỏng: ném lỗi gửi, bỏ mã vừa tạo, không tính vào giới hạn email → bấm lại được ngay', async () => {
    donMa();
    const e = await voiEnv({ MAIL_GIA: 'loi' }, () => loiCuaA(() => ma.guiMa('dang_ky', A)));
    assert(e?.status === 502, `${e?.status}`);
    assert((conn.prepare('SELECT COUNT(*) n FROM ma_xac_nhan').get() as any).n === 0 && (conn.prepare("SELECT COUNT(*) n FROM auth_attempts WHERE kind = 'gui_ma_email'").get() as any).n === 0, 'còn dấu của lần hỏng');
    await batLog(() => voiEnv({ MAIL_GIA: '1' }, () => ma.guiMa('dang_ky', A)));
    assert(/^\d{6}$/.test(maTrongThu(A)), 'bấm lại không gửi được');
  });
}
