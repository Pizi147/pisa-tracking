/**
 * PHÉP KIỂM PR-AN — an toàn trước người dùng thật (đặc tả `docs/superpowers/specs/2026-09-22-ux-toan-web-truoc-deploy-design.md`
 * §5 quyết định 4.6, 4.11, §7 dòng AN; kiểm kê §1.9 AN-1…AN-8, §1.7 RB-1). Tên mỗi phép kiểm bắt đầu bằng mã việc.
 *
 * Harness do `run.ts` sở hữu và truyền vào — file này không tự mở database. Tài khoản dùng ở đây do CHÍNH file này tạo (email
 * bắt đầu bằng "an"); mọi lần thử đăng nhập/đăng ký qua HTTP dùng một IP giả riêng (dải 203.0.113.x, dành cho tài liệu); cuối file
 * xoá sạch bảng `auth_attempts` — không ảnh hưởng file khác chạy trước hay sau.
 */
import type { Principal } from '../permissions.ts';

export type AnToanTestKit = {
  check: (name: string, fn: () => void) => void;
  checkAsync: (name: string, fn: () => Promise<void>) => Promise<void>;
  assert: (cond: unknown, msg: string) => void;
  assertThrows: (fn: () => unknown, match: RegExp, msg: string) => void;
  conn: any;
  TODAY: string;
  P: Record<string, Principal>;
};

export async function runAnToanTests(t: AnToanTestKit) {
  const { check, checkAsync, assert, assertThrows, conn, TODAY, P } = t;
  const fsMod = await import('node:fs');
  const pathMod = await import('node:path');
  const { fileURLToPath } = await import('node:url');
  const { default: SqliteDb } = await import('libsql');
  const migrateMod: any = await import('../migrate.ts');
  /** Mô-đun chưa có thì phép kiểm ĐỎ với câu nói rõ thiếu gì, không làm sập cả bộ (mẫu PR-S1). `then` trả undefined để `await load(…)` không coi Proxy là promise. */
  const load = async (p: string): Promise<any> => import(p).catch((e) =>
    new Proxy({}, { get: (_x, k) => { if (k === 'then') return undefined; throw new Error(`Chưa có mô-đun ${p} (${String(k)}) — ${e.message}`); } }));
  const REPO = pathMod.resolve(fileURLToPath(new URL('../../../../', import.meta.url)));

  /** Bắt console.error/warn trong lúc chạy fn — để kiểm log máy chủ mà không làm bẩn kết quả. */
  const batLog = async <T>(fn: () => T | Promise<T>): Promise<{ kq: T; log: string }> => {
    const goc = { e: console.error, w: console.warn };
    let log = '';
    const ghi = (...a: unknown[]) => { log += a.map((x) => (x instanceof Error ? `${x.name}: ${x.message}` : String(x))).join(' ') + '\n'; };
    console.error = ghi; console.warn = ghi;
    try { const kq = await fn(); return { kq, log }; } finally { console.error = goc.e; console.warn = goc.w; }
  };
  /** Đếm số câu SQL khớp `mau` được chuẩn bị trên kết nối chung (`db()` — cùng đối tượng với `conn`) trong lúc chạy fn. */
  const demCauHoi = async (mau: RegExp, fn: () => unknown): Promise<number> => {
    const coRieng = Object.prototype.hasOwnProperty.call(conn, 'prepare');
    const goc = conn.prepare;
    let n = 0;
    conn.prepare = function (this: unknown, sql: string, ...r: unknown[]) { if (mau.test(sql)) n += 1; return goc.call(this, sql, ...r); };
    try { await fn(); } finally { if (coRieng) conn.prepare = goc; else delete conn.prepare; }
    return n;
  };
  /** Đối tượng `res` giả cho middleware / bộ xử lý lỗi của Express. */
  const giaRes = () => {
    const o: any = { code: 200, body: undefined as unknown, headers: {} as Record<string, string> };
    o.status = (c: number) => { o.code = c; return o; };
    o.json = (b: unknown) => { o.body = b; return o; };
    o.set = (k: string, v: string) => { o.headers[k.toLowerCase()] = v; return o; };
    o.on = () => o;
    return o;
  };

  // ================================================================== 1. Bảng auth_attempts (AN-1)

  console.log('\nPR-AN · 1. Bảng đếm lần thử đăng nhập/đăng ký');

  check('AN-1 · Bảng auth_attempts có ở database dựng từ schema.sql, đủ cột và chỉ mục; migrate() trên database này không làm gì', () => {
    const cot = (conn.prepare('PRAGMA table_info(auth_attempts)').all() as any[]).map((c) => c.name).join(',');
    assert(cot === 'id,kind,key_hash,at', `Cột: "${cot}"`);
    const cm = (conn.prepare('PRAGMA index_list(auth_attempts)').all() as any[]).map((c) => c.name);
    assert(cm.includes('idx_auth_attempts_key'), `Chỉ mục: ${cm.join(',')}`);
    const r = migrateMod.migrate();
    assert(!r.applied.some((x: string) => /PR-AN/.test(x)), `Database mới mà migrate vẫn áp PR-AN: ${r.applied.join(' | ')}`);
  });

  check('AN-1 · migrateAuthAttempts trên database cũ (chưa có bảng): lần 1 tạo, lần 2 không làm gì; cấu trúc giống hệt schema.sql', () => {
    const mem = new SqliteDb(':memory:');
    try {
      const a1: string[] = []; migrateMod.migrateAuthAttempts(mem, a1);
      const a2: string[] = []; migrateMod.migrateAuthAttempts(mem, a2);
      assert(a1.length === 1 && /PR-AN/.test(a1[0]) && a2.length === 0, `Lần 1: ${a1.join('|')} · lần 2: ${a2.join('|')}`);
      const cot = (c: any) => JSON.stringify((c.prepare('PRAGMA table_info(auth_attempts)').all() as any[]).map((x) => [x.name, x.type, x.notnull, x.pk]));
      assert(cot(mem) === cot(conn), `Cột khác schema.sql: ${cot(mem)} ≠ ${cot(conn)}`);
      const cm = (c: any) => JSON.stringify((c.prepare('PRAGMA index_info(idx_auth_attempts_key)').all() as any[]).map((x) => x.name));
      assert(cm(mem) === cm(conn), `Chỉ mục khác schema.sql: ${cm(mem)} ≠ ${cm(conn)}`);
    } finally { mem.close(); }
  });

  // ================================================================== 2. Hàm giới hạn (AN-1)

  console.log('\nPR-AN · 2. Giới hạn số lần thử — hàm thuần theo database');
  const gh = await load('../platform/gioiHanThu.ts');

  check('AN-1 · Đếm theo cửa sổ: lần sai cũ hơn 15 phút không tính; đủ 5 lần trong 15 phút thì khoá, báo đúng số phút còn lại; hết cửa sổ thì mở', () => {
    const t0 = Date.now();
    const phut = 60_000;
    const e = 'an1-cua-so.pisa@gmail.com';
    for (let i = 0; i < 5; i++) gh.ghiLanThu('dang_nhap_email', e, t0 - 20 * phut);
    assert(gh.phutConKhoa('dang_nhap_email', e, t0) === null, 'Lần sai 20 phút trước vẫn bị tính');
    for (let i = 0; i < 4; i++) gh.ghiLanThu('dang_nhap_email', e, t0 - 1 * phut);
    assert(gh.phutConKhoa('dang_nhap_email', e, t0) === null, '4 lần sai đã bị khoá');
    gh.ghiLanThu('dang_nhap_email', e, t0 - 1 * phut);
    const con = gh.phutConKhoa('dang_nhap_email', e, t0);
    assert(con === 14, `Phải còn 14 phút, nhận ${con}`);
    assert(gh.phutConKhoa('dang_nhap_email', e, t0 + 15 * phut) === null, 'Hết 15 phút mà vẫn khoá');
    assert(gh.phutConKhoa('dang_nhap_ip', e, t0) === null, 'Khoá loại này lan sang loại khác');
    assertThrows(() => gh.chanNeuBiKhoa('dang_nhap_email', e, gh.cauKhoaDangNhap, t0), /quá nhiều lần.*14 phút/, 'Đang khoá mà không chặn');
  });

  check('AN-1 · Bảng chỉ giữ mã băm: không có email hay IP thô trong auth_attempts', () => {
    gh.ghiLanThu('dang_nhap_email', 'an1-bam.pisa@gmail.com');
    gh.ghiLanThu('dang_nhap_ip', '198.51.100.7');
    const rows = conn.prepare('SELECT kind, key_hash FROM auth_attempts').all() as any[];
    assert(rows.length > 0 && rows.every((r) => /^[0-9a-f]{64}$/.test(r.key_hash)), 'key_hash phải là sha256 dạng hex');
    const tho = JSON.stringify(rows);
    assert(!tho.includes('@') && !tho.includes('an1-bam') && !tho.includes('198.51.100.7'), 'Bảng có email/IP thô');
    assert(gh.bam('a') === gh.bam('a') && gh.bam('a') !== gh.bam('b'), 'bam phải ổn định và phân biệt');
  });

  check('AN-1 · Dòng cũ hơn 24 giờ bị xoá mỗi khi ghi lần thử mới — bảng không phình', () => {
    const cu = new Date(Date.now() - 25 * 3_600_000).toISOString();
    conn.prepare('INSERT INTO auth_attempts (kind, key_hash, at) VALUES (?,?,?)').run('dang_ky_ip', 'f'.repeat(64), cu);
    gh.ghiLanThu('dang_ky_ip', '198.51.100.8');
    assert(!conn.prepare('SELECT 1 FROM auth_attempts WHERE at = ?').get(cu), 'Dòng 25 giờ trước vẫn còn');
  });

  // ================================================================== 3. Đăng nhập / đăng ký qua HTTP (AN-1)

  console.log('\nPR-AN · 3. Giới hạn số lần thử trên đường HTTP thật');
  const accounts: any = await import('../platform/accounts.ts');
  const { createApp } = await import('../app.ts');
  const may = createApp().listen(0);
  const cong = (may.address() as any).port as number;
  /**
   * Gọi đường HTTP thật. Có `ip` → bật BAN_CHINH trong lúc gọi và gửi header IP của Netlify, để mỗi phép kiểm có IP riêng
   * (không khoá lẫn nhau). `tho` = thân gửi nguyên văn (kiểm JSON hỏng).
   */
  const goi = async (method: string, url: string, o: { body?: unknown; ip?: string; tho?: string; cookie?: string } = {}) => {
    const headers: Record<string, string> = { 'content-type': 'application/json' };
    if (o.ip) headers['x-nf-client-connection-ip'] = o.ip;
    if (o.cookie) headers.cookie = o.cookie;
    if (o.ip) process.env.BAN_CHINH = '1';
    try {
      const res = await fetch(`http://127.0.0.1:${cong}/api${url}`, {
        method, headers, body: o.tho ?? (o.body === undefined ? undefined : JSON.stringify(o.body)),
      });
      let json: any = null;
      try { json = await res.json(); } catch { /* không có thân JSON */ }
      return { status: res.status, json, setCookie: res.headers.get('set-cookie'), cacheControl: res.headers.get('cache-control') };
    } finally { if (o.ip) delete process.env.BAN_CHINH; }
  };
  const taoTaiKhoan = (ten: string) => {
    const email = `${ten}${accounts.EMAIL_SUFFIX}`;
    const password = 'matkhau-an1';
    accounts.createAccount(P.admin, { email, password, fullName: `Thử ${ten}`, roles: [{ role: 'teacher', branches: ['MB'] }] });
    return { email, password };
  };
  const dangNhap = (tk: { email: string; password: string }, ip: string, sai = false) =>
    goi('POST', '/auth/login', { ip, body: { email: tk.email, password: sai ? 'sai-mat-khau' : tk.password } });

  await checkAsync('AN-1 · 5 lần sai cùng email → lần 6 bị 429 KỂ CẢ mật khẩu đúng, không phát cookie; IP khác cũng bị (khoá theo email)', async () => {
    const tk = taoTaiKhoan('an1.khoa');
    for (let i = 0; i < 5; i++) {
      const r = await dangNhap(tk, '203.0.113.11', true);
      assert(r.status === 400, `Lần sai ${i + 1}: ${r.status}`);
    }
    const r6 = await dangNhap(tk, '203.0.113.11');
    assert(r6.status === 429 && /quá nhiều lần/.test(r6.json?.error ?? '') && /\d+ phút/.test(r6.json?.error ?? ''), `Lần 6: ${r6.status} ${JSON.stringify(r6.json)}`);
    assert(!r6.setCookie, 'Đang khoá mà vẫn phát cookie phiên');
    const r7 = await dangNhap(tk, '203.0.113.12');
    assert(r7.status === 429, `IP khác vẫn vào được: ${r7.status}`);
  });

  await checkAsync('AN-1 · Đăng nhập đúng xoá đếm của email: 4 sai → 1 đúng → 4 sai → vẫn vào được', async () => {
    const tk = taoTaiKhoan('an1.xoa');
    for (let i = 0; i < 4; i++) await dangNhap(tk, '203.0.113.13', true);
    assert((await dangNhap(tk, '203.0.113.13')).status === 200, 'Lần đúng phải vào được');
    for (let i = 0; i < 4; i++) await dangNhap(tk, '203.0.113.13', true);
    const r = await dangNhap(tk, '203.0.113.13');
    assert(r.status === 200 && r.setCookie, `Đếm cũ không được xoá: ${r.status}`);
  });

  await checkAsync('AN-1 · 30 lần sai từ một IP (mỗi lần một email) → IP đó bị khoá cả với tài khoản đúng; IP khác không bị', async () => {
    const tk = taoTaiKhoan('an1.ip');
    for (let i = 0; i < 30; i++) {
      await goi('POST', '/auth/login', { ip: '203.0.113.21', body: { email: `an1.do${i}${accounts.EMAIL_SUFFIX}`, password: 'x' } });
    }
    const bi = await dangNhap(tk, '203.0.113.21');
    assert(bi.status === 429, `IP đã dò 30 lần vẫn đăng nhập được: ${bi.status}`);
    const khac = await dangNhap(tk, '203.0.113.22');
    assert(khac.status === 200, `IP khác bị vạ lây: ${khac.status}`);
  });

  await checkAsync('AN-1 · Email KHÔNG tồn tại cũng bị khoá sau 5 lần, cùng câu báo như email có thật (không lộ email nào có thật)', async () => {
    const la = { email: `an1.khongco${accounts.EMAIL_SUFFIX}`, password: 'x' };
    for (let i = 0; i < 5; i++) await dangNhap(la, '203.0.113.23', true);
    const r = await dangNhap(la, '203.0.113.23');
    assert(r.status === 429, `Email lạ không bị khoá: ${r.status}`);
    const boSo = (s: string) => String(s).replace(/\d+/g, 'N');
    assert(boSo(r.json?.error) === boSo(gh.cauKhoaDangNhap(1)), `Câu khác câu của email có thật: ${r.json?.error}`);
  });

  await checkAsync('AN-1 · Đăng ký: 30 lần/giờ/IP (PR-Z2c, trước là 10; tính cả lần hỏng) → lần 31 bị 429 dù thân hợp lệ, không tạo tài khoản; IP khác vẫn đăng ký được', async () => {
    for (let i = 0; i < 30; i++) {
      const r = await goi('POST', '/auth/register', { ip: '203.0.113.31', body: { email: 'thieu' } });
      assert(r.status === 400, `Đăng ký hỏng lần ${i + 1}: ${r.status}`);
    }
    const hopLe = { email: `an1.dangky${accounts.EMAIL_SUFFIX}`, password: 'matkhau123', fullName: 'AN1 Đăng Ký', branches: ['MB'] };
    const r31 = await goi('POST', '/auth/register', { ip: '203.0.113.31', body: hopLe });
    assert(r31.status === 429 && /quá nhiều đăng ký/.test(r31.json?.error ?? ''), `Lần 31: ${r31.status} ${JSON.stringify(r31.json)}`);
    assert(!conn.prepare('SELECT 1 FROM users WHERE email = ?').get(hopLe.email), 'Bị khoá mà vẫn tạo tài khoản');
    const khac = await goi('POST', '/auth/register', { ip: '203.0.113.32', body: hopLe });
    assert(khac.status === 200 && khac.json?.pending === true, `IP khác: ${khac.status}`);
  });

  check('PR-Z2c · Câu khoá theo IP: "Có quá nhiều lần đăng nhập sai từ mạng này. Thử lại sau N phút." — N tính như câu khoá theo email', () => {
    const t0 = Date.now();
    const ip = '198.51.100.20';
    for (let i = 0; i < 30; i++) gh.ghiLanThu('dang_nhap_ip', ip, t0 - 60_000);
    assertThrows(() => gh.chanNeuBiKhoa('dang_nhap_ip', ip, gh.cauKhoaDangNhapIp, t0),
      /^Có quá nhiều lần đăng nhập sai từ mạng này\. Thử lại sau 14 phút\.$/, 'Câu khoá theo IP sai');
    assert(gh.cauKhoaDangNhap(14) === 'Đăng nhập sai quá nhiều lần. Thử lại sau 14 phút.', `Câu khoá theo email bị đổi: ${gh.cauKhoaDangNhap(14)}`);
  });

  await checkAsync('PR-Z2c · Đăng nhập qua HTTP bị khoá theo IP → 429 với câu "…từ mạng này…"; bị khoá theo email thì vẫn câu cũ', async () => {
    const tk = taoTaiKhoan('z2c.ip');
    for (let i = 0; i < 30; i++) gh.ghiLanThu('dang_nhap_ip', '203.0.113.24');
    const r = await dangNhap(tk, '203.0.113.24');
    assert(r.status === 429 && /^Có quá nhiều lần đăng nhập sai từ mạng này\. Thử lại sau \d+ phút\.$/.test(r.json?.error ?? ''), `Nhận ${r.status} ${JSON.stringify(r.json)}`);
    const la = { email: `z2c.email${accounts.EMAIL_SUFFIX}`, password: 'x' };
    for (let i = 0; i < 5; i++) await dangNhap(la, '203.0.113.25', true);
    const e = await dangNhap(la, '203.0.113.25');
    assert(e.status === 429 && /^Đăng nhập sai quá nhiều lần\. Thử lại sau \d+ phút\.$/.test(e.json?.error ?? ''), `Khoá theo email: ${e.status} ${JSON.stringify(e.json)}`);
  });

  check('PR-Z2c · ipCua: bản chính dùng x-nf-client-connection-ip, thiếu thì client-ip; không ra IP thì "khong-ro" + cảnh báo MỘT lần mỗi yêu cầu (chỉ method + đường dẫn)', () => {
    const gia = (headers: Record<string, string>, remoteAddress?: string) =>
      ({ headers, socket: { remoteAddress }, method: 'POST', path: '/api/auth/login', originalUrl: '/api/auth/login' }) as any;
    process.env.BAN_CHINH = '1';
    try {
      assert(gh.ipCua(gia({ 'x-nf-client-connection-ip': '198.51.100.30', 'client-ip': '198.51.100.31' })) === '198.51.100.30', 'x-nf phải được ưu tiên');
      assert(gh.ipCua(gia({ 'client-ip': ' 198.51.100.31 ' })) === '198.51.100.31', 'Thiếu x-nf thì phải dùng client-ip');
      assert(gh.ipCua(gia({ 'client-ip': '198.51.100.31' }, '10.0.0.1')) === '198.51.100.31', 'client-ip phải đứng trước địa chỉ socket ở bản chính');
    } finally { delete process.env.BAN_CHINH; }
    assert(gh.ipCua(gia({ 'client-ip': '198.51.100.31' }, '127.0.0.1')) === '127.0.0.1', 'Máy dev không tin header');
    const goc = console.warn;
    const canhBao: string[] = [];
    console.warn = (...a: unknown[]) => { canhBao.push(a.map(String).join(' ')); };
    try {
      const req = gia({ cookie: 'pisa_demo_session=bi-mat-123' });
      assert(gh.ipCua(req) === 'khong-ro' && gh.ipCua(req) === 'khong-ro', 'Không có IP thì phải là khong-ro');
      assert(canhBao.length === 1, `Cảnh báo ${canhBao.length} lần cho một yêu cầu`);
      assert(/POST/.test(canhBao[0]) && /\/api\/auth\/login/.test(canhBao[0]) && !/bi-mat-123|cookie/.test(canhBao[0]), `Câu cảnh báo: ${canhBao[0]}`);
      gh.ipCua(gia({}));
      assert(canhBao.length === 2, 'Yêu cầu khác phải cảnh báo lại');
    } finally { console.warn = goc; }
  });

  // ================================================================== 4. AN-6 — đăng ký phải QTHT duyệt

  console.log('\nPR-AN · 4. Đăng ký tự do nhưng phải Quản trị hệ thống duyệt (4.11)');
  const auth: any = await import('../auth.ts');

  await checkAsync('AN-6 · Đăng ký qua HTTP: tài khoản ở trạng thái chờ duyệt, KHÔNG có vai nào; trường lạ (roles, approval_state, status) bị bỏ qua; vai system_admin → 400 (OV-13e)', async () => {
    const email = `an6.moi${accounts.EMAIL_SUFFIX}`;
    const qt = await goi('POST', '/auth/register', { ip: '203.0.113.41', body: {
      email, password: 'matkhau123', fullName: 'AN6 Mới', branches: ['MB'], role: 'system_admin' } });
    assert(qt.status === 400 && !conn.prepare('SELECT 1 FROM users WHERE email = ?').get(email), `Vai system_admin: ${qt.status}`);
    const r = await goi('POST', '/auth/register', { ip: '203.0.113.41', body: {
      email, password: 'matkhau123', fullName: 'AN6 Mới', branches: ['MB'],
      role: 'manager', roles: [{ role: 'system_admin', branches: [] }], approval_state: 'approved', approvalState: 'approved', status: 'active',
    } });
    assert(r.status === 200 && r.json?.pending === true, `Đăng ký: ${r.status} ${JSON.stringify(r.json)}`);
    const u = conn.prepare('SELECT id, approval_state FROM users WHERE email = ?').get(email) as any;
    assert(u && u.approval_state === 'pending', `Trạng thái: ${u?.approval_state}`);
    const vai = (conn.prepare("SELECT COUNT(*) n FROM user_roles WHERE user_id = ? AND status = 'active'").get(u.id) as any).n;
    assert(vai === 0, `Chưa duyệt mà đã có ${vai} vai`);
  });

  await checkAsync('AN-6 · Chờ duyệt → đăng nhập 403 "chờ", không cookie; bị từ chối → 403 kèm lý do; QTHT duyệt rồi mới vào được', async () => {
    const email = `an6.cho${accounts.EMAIL_SUFFIX}`;
    const { userId } = accounts.register({ email, password: 'matkhau123', fullName: 'AN6 Chờ', branches: ['MB'] });
    const cho = await goi('POST', '/auth/login', { ip: '203.0.113.42', body: { email, password: 'matkhau123' } });
    assert(cho.status === 403 && /chờ/.test(cho.json?.error ?? '') && !cho.setCookie, `Chờ duyệt: ${cho.status} ${cho.setCookie}`);
    const email2 = `an6.tuchoi${accounts.EMAIL_SUFFIX}`;
    const r2 = accounts.register({ email: email2, password: 'matkhau123', fullName: 'AN6 Từ Chối', branches: ['MB'] });
    accounts.decline(P.admin, r2.userId, 'Không phải giáo viên của trung tâm');
    const tc = await goi('POST', '/auth/login', { ip: '203.0.113.42', body: { email: email2, password: 'matkhau123' } });
    assert(tc.status === 403 && /Không phải giáo viên/.test(tc.json?.error ?? '') && !tc.setCookie, `Bị từ chối: ${tc.status}`);
    accounts.approve(P.admin, userId, { role: 'teacher', branches: ['MB'] });
    const vao = await goi('POST', '/auth/login', { ip: '203.0.113.42', body: { email, password: 'matkhau123' } });
    assert(vao.status === 200 && vao.setCookie, `Đã duyệt mà không vào được: ${vao.status}`);
  });

  check('AN-6 · Phiên của tài khoản chờ duyệt / bị từ chối / không hoạt động không dùng được (và bị xoá); tài khoản đã duyệt thì dùng được', () => {
    const mk = (ten: string) => accounts.register({ email: `${ten}${accounts.EMAIL_SUFFIX}`, password: 'matkhau123', fullName: ten, branches: ['MB'] }).userId as number;
    const cho = mk('an6.phien.cho');
    const tuChoi = mk('an6.phien.tuchoi');
    accounts.decline(P.admin, tuChoi, 'Thử phiên');
    const khoa = mk('an6.phien.khoa');
    accounts.approve(P.admin, khoa, { role: 'teacher', branches: ['MB'] });
    conn.prepare("UPDATE users SET status = 'locked' WHERE id = ?").run(khoa);
    for (const [ten, id] of [['chờ duyệt', cho], ['bị từ chối', tuChoi], ['không hoạt động', khoa]] as const) {
      const ma = auth.createSession(id);
      assert(auth.resolveSession(ma) === null, `Phiên của tài khoản ${ten} vẫn dùng được`);
      assert(!conn.prepare('SELECT 1 FROM demo_sessions WHERE token = ?').get(ma), `Phiên của tài khoản ${ten} không bị xoá`);
    }
    const ok = auth.resolveSession(auth.createSession(P.admin.userId));
    assert(ok && ok.userId === P.admin.userId, 'Tài khoản đã duyệt phải dùng được phiên');
  });

  // ================================================================== 5. AN-3 — câu lỗi không lộ nội bộ

  console.log('\nPR-AN · 5. Lỗi 409/500 không lộ câu SQL hay thông điệp nội bộ');
  const appMod: any = await import('../app.ts');
  const reqGia = { method: 'POST', path: '/api/thu-loi' } as any;

  await checkAsync('AN-3 · 409 (vi phạm ràng buộc): câu chung, KHÔNG có details.raw hay câu SQL; chi tiết chỉ ở log máy chủ', async () => {
    const loi = Object.assign(new Error('UNIQUE constraint failed: users.email (INSERT INTO users (code, email) VALUES …)'), { code: 'SQLITE_CONSTRAINT_UNIQUE' });
    const res = giaRes();
    const { log } = await batLog(() => appMod.traLoiLoi(loi, reqGia, res, () => {}));
    assert(res.code === 409 && res.body?.error === 'Dữ liệu bị trùng hoặc vi phạm ràng buộc.', `Nhận ${res.code} ${JSON.stringify(res.body)}`);
    const tho = JSON.stringify(res.body);
    assert(!/raw|UNIQUE|INSERT|users\.email/.test(tho), `Câu trả lời còn lộ: ${tho}`);
    assert(/UNIQUE constraint failed/.test(log), 'Log máy chủ phải giữ chi tiết để người sửa đọc');
  });

  await checkAsync('AN-3 · 500: câu "Có lỗi · mã …" không lộ thông điệp gốc; cùng mã đó có trong log máy chủ kèm chi tiết', async () => {
    const res = giaRes();
    const { log } = await batLog(() => appMod.traLoiLoi(new Error('no such table: bang_bi_mat (SELECT * FROM bang_bi_mat)'), reqGia, res, () => {}));
    const ma = res.body?.details?.ma as string;
    assert(res.code === 500 && /^[0-9a-f]{8}$/.test(ma ?? ''), `Nhận ${res.code} ${JSON.stringify(res.body)}`);
    assert(res.body.error.startsWith(`Có lỗi · mã ${ma}.`) && !/Hãy/.test(res.body.error), `Câu: ${res.body.error}`);
    assert(!/bang_bi_mat|SELECT|no such table/.test(JSON.stringify(res.body)), 'Câu trả lời lộ thông điệp gốc');
    assert(log.includes(ma) && /bang_bi_mat/.test(log), `Log phải có mã ${ma} và chi tiết: ${log}`);
  });

  await checkAsync('AN-3 · Thân JSON hỏng → 400 câu tiếng Việt (không phải 500 kèm câu tiếng Anh của thư viện)', async () => {
    const r = await goi('POST', '/auth/login', { tho: '{hong' });
    assert(r.status === 400 && /không đọc được/.test(r.json?.error ?? ''), `Nhận ${r.status} ${JSON.stringify(r.json)}`);
    assert(!/Unexpected|JSON|token/i.test(r.json?.error ?? ''), `Còn câu của thư viện: ${r.json?.error}`);
  });

  const { HttpError: LoiHttp } = await import('../util.ts');
  check('AN-3 · HttpError giữ nguyên câu và details như cũ (không đổi hành vi các lỗi có chủ đích)', () => {
    const res = giaRes();
    appMod.traLoiLoi(new LoiHttp(503, 'Chưa có dữ liệu demo trong máy.', { needsSeed: true }), reqGia, res, () => {});
    assert(res.code === 503 && res.body?.error === 'Chưa có dữ liệu demo trong máy.' && res.body?.details?.needsSeed === true, `Nhận ${res.code} ${JSON.stringify(res.body)}`);
  });

  // ================================================================== 6. AN-4 — /api/health

  console.log('\nPR-AN · 6. /api/health công khai nhưng rẻ và không lộ gì');

  await checkAsync('AN-4 · /api/health trả đúng {ok, seeded} + no-store; 5 lần gọi liền chỉ hỏi database tối đa 1 lần', async () => {
    const may2 = createApp().listen(0);
    const cong2 = (may2.address() as any).port as number;
    try {
      const traLoi: any[] = [];
      const n = await demCauHoi(/sqlite_master/, async () => {
        for (let i = 0; i < 5; i++) {
          const r = await fetch(`http://127.0.0.1:${cong2}/api/health`);
          traLoi.push({ status: r.status, cc: r.headers.get('cache-control'), json: await r.json() });
        }
      });
      assert(traLoi.every((x) => x.status === 200 && JSON.stringify(x.json) === '{"ok":true,"seeded":true}'), JSON.stringify(traLoi[0]));
      assert(traLoi.every((x) => /no-store/.test(x.cc ?? '')), `Cache-Control: ${traLoi[0].cc}`);
      assert(n <= 1, `Hỏi database ${n} lần cho 5 lần gọi`);
    } finally { may2.close(); }
  });


  /* Hàm `taoSuKhoe` nhận `hoi`/`bayGio` giả nên phép dưới không cần database thật. */
  const suKhoeMod = await load('../platform/suKhoe.ts');
  check('AN-4 · Database lỗi → 503 {ok:false, seeded:false}, không kèm lỗi; chưa khởi tạo thì hỏi lại sau 30 giây, không phải mỗi lần', () => {
    const hong = suKhoeMod.taoSuKhoe(() => { throw new Error('libsql: mất kết nối tới pisatracking-xxx.turso.io'); }, () => 0);
    const r1 = giaRes();
    const gocLoi = console.error; console.error = () => {};   // nuốt dòng log [health] của phép này
    try { hong({} as any, r1); } finally { console.error = gocLoi; }
    assert(r1.code === 503 && JSON.stringify(r1.body) === '{"ok":false,"seeded":false}', `Nhận ${r1.code} ${JSON.stringify(r1.body)}`);
    let gio = 0; let soLanHoi = 0;
    const chuaCo = suKhoeMod.taoSuKhoe(() => { soLanHoi += 1; return false; }, () => gio);
    for (const g of [0, 1_000, 29_999]) { gio = g; chuaCo({} as any, giaRes()); }
    assert(soLanHoi === 1, `Trong 30 giây hỏi ${soLanHoi} lần`);
    gio = 30_000; const r2 = giaRes(); chuaCo({} as any, r2);
    assert(soLanHoi === 2 && r2.body?.seeded === false, `Sau 30 giây: hỏi ${soLanHoi} lần, ${JSON.stringify(r2.body)}`);
  });

  check('PR-Z2c · Database lỗi cũng giữ nhịp 30 giây: trong 30 giây trả lại 503 mà KHÔNG hỏi lại database; qua 30 giây mới hỏi lại', () => {
    let gio = 0; let soLanHoi = 0; let hong = true;
    const sk = suKhoeMod.taoSuKhoe(() => { soLanHoi += 1; if (hong) throw new Error('libsql: mất kết nối'); return true; }, () => gio);
    const gocLoi = console.error; console.error = () => {};
    try {
      const kq: any[] = [];
      for (const g of [0, 1_000, 29_999]) { gio = g; const r = giaRes(); sk({} as any, r); kq.push(r); }
      assert(soLanHoi === 1, `Database lỗi mà trong 30 giây hỏi ${soLanHoi} lần`);
      assert(kq.every((r) => r.code === 503 && JSON.stringify(r.body) === '{"ok":false,"seeded":false}'), `Trong 30 giây phải trả 503: ${kq.map((r) => r.code).join(',')}`);
      hong = false; gio = 30_000;
      const r2 = giaRes(); sk({} as any, r2);
      assert(soLanHoi === 2 && r2.code === 200 && JSON.stringify(r2.body) === '{"ok":true,"seeded":true}', `Sau 30 giây: hỏi ${soLanHoi} lần, ${r2.code} ${JSON.stringify(r2.body)}`);
    } finally { console.error = gocLoi; }
  });

  const dbK: any = await import('../db.ts');
  check('HOTFIX-CHAM-1011 · Luồng Turso hết hạn ("stream not found") → bỏ kết nối chết, hỏi lại một lần → 200, không 503', () => {
    const cu = dbK.db();
    let soLanHoi = 0;
    const sk = suKhoeMod.taoSuKhoe(() => {
      soLanHoi += 1;
      if (soLanHoi === 1) throw new Error('Hrana(Api("status=404 Not Found, body={\\"error\\":\\"stream not found: 933994f1:2469dbb\\"}"))');
      return true;
    }, () => 0);
    const r = giaRes();
    try {
      sk({} as any, r);
      assert(r.code !== 503 && JSON.stringify(r.body) === '{"ok":true,"seeded":true}', `Nhận ${r.code} ${JSON.stringify(r.body)}`);
      assert(soLanHoi === 2, `Hỏi ${soLanHoi} lần (phải 2: lỗi luồng rồi hỏi lại)`);
      assert(dbK.db() !== cu, 'Không bỏ kết nối chết — request kế sẽ hỏng lại cùng luồng');
    } finally {
      const moi = dbK.db();
      if (moi !== cu) { try { moi.close(); } catch { /* đã đóng */ } }
      dbK.datKetNoiChoPhepKiem(cu);
    }
  });

  // ================================================================== 7. AN-5 — hạn 10 giây

  console.log('\nPR-AN · 7. Không mở giao dịch Turso khi hàm Netlify sắp hết 10 giây');
  const hg = await load('../platform/hanGio.ts');
  const dbMod: any = await import('../db.ts');
  const authMod: any = await import('../auth.ts');
  const coKhoa = (k: string) => !!conn.prepare('SELECT 1 FROM demo_config WHERE key = ?').get(k);
  const ghiThu = (k: string) => conn.prepare('INSERT INTO demo_config (key, value, updated_at) VALUES (?,?,?)').run(k, 'x', new Date().toISOString());

  check('AN-5 · Còn < 2,5 giây: tx() từ chối mở giao dịch (503 "chưa lưu gì"), không ghi gì; còn nhiều giờ thì chạy bình thường', () => {
    assertThrows(() => hg.chayVoiHan(Date.now() + 1_000, () => dbMod.tx(() => ghiThu('an5_sap_het'))), /bận.*chưa lưu gì/, 'Sắp hết giờ mà vẫn mở giao dịch');
    assert(!coKhoa('an5_sap_het'), 'Bị từ chối mà vẫn ghi');
    hg.chayVoiHan(Date.now() + 60_000, () => dbMod.tx(() => ghiThu('an5_con_gio')));
    assert(coKhoa('an5_con_gio'), 'Còn giờ mà không ghi được');
    conn.prepare("DELETE FROM demo_config WHERE key LIKE 'an5_%'").run();
  });

  check('AN-5 · Ngoài một lời gọi có hạn (máy dev, lệnh, phép kiểm): không chặn gì; giao dịch LỒNG không bị hỏi lại', () => {
    assert(hg.conLaiMs() === null, 'Ngoài lời gọi mà có hạn');
    dbMod.tx(() => ghiThu('an5_ngoai'));
    assert(coKhoa('an5_ngoai'), 'Máy dev bị chặn');
    /* Giao dịch ngoài mở lúc còn giờ; giao dịch trong (savepoint) chạy dù đồng hồ đã qua ngưỡng — cắt giữa chừng mới là điều cần tránh. */
    hg.chayVoiHan(Date.now() + 3_000, () => dbMod.tx(() => {
      const cho = Date.now() + 600; while (Date.now() < cho) { /* đẩy đồng hồ qua ngưỡng 2,5 giây trong lúc giao dịch ngoài đang mở */ }
      dbMod.tx(() => ghiThu('an5_long'));
    }));
    assert(coKhoa('an5_long'), 'Savepoint trong giao dịch đã mở bị chặn');
    conn.prepare("DELETE FROM demo_config WHERE key LIKE 'an5_%'").run();
  });

  check('AN-5 · donGiaoDichTreo(): còn giao dịch bỏ dở trên kết nối thì cuộn lại, trả true; không có thì trả false', () => {
    conn.exec('BEGIN');
    try {
      ghiThu('an5_treo');
      assert(dbMod.donGiaoDichTreo() === true && !conn.inTransaction, 'Không dọn được giao dịch treo');
      assert(!coKhoa('an5_treo'), 'Dòng của giao dịch treo vẫn còn');
      assert(dbMod.donGiaoDichTreo() === false, 'Không có gì mà vẫn báo dọn');
    } finally { if (conn.inTransaction) conn.exec('ROLLBACK'); /* hàm hỏng thì không để giao dịch treo đầu độc các phép sau */ }
  });

  check('AN-5 · demGio: bản chính gắn hạn 10 giây cho cả lời gọi; máy dev không gắn', () => {
    let trongHan: number | null = null;
    process.env.BAN_CHINH = '1';
    try { appMod.demGio({ method: 'GET', path: '/api/x' } as any, giaRes(), () => { trongHan = hg.conLaiMs(); }); }
    finally { delete process.env.BAN_CHINH; }
    assert(trongHan !== null && trongHan > 9_000 && trongHan <= 10_000, `Bản chính: còn ${trongHan} ms`);
    let dev: number | null = 0;
    appMod.demGio({ method: 'GET', path: '/api/x' } as any, giaRes(), () => { dev = hg.conLaiMs(); });
    assert(dev === null, `Máy dev có hạn: ${dev}`);
  });

  check('GIAM-COMPUTE · demGio: bản chính ghi `[t]` mỗi lời gọi nhanh (đường · ms · câu); máy dev không ghi', () => {
    const ghi = (banChinh: boolean) => {
      let xong: (() => void) | undefined;
      const res = { ...giaRes(), locals: { dem: { n: 3, dong: 7, top: [], theoCau: new Map() } }, on: (_e: string, f: () => void) => { xong = f; } };
      const dong: string[] = [];
      const goc = console.log;
      if (banChinh) process.env.BAN_CHINH = '1';
      console.log = (...a: unknown[]) => { dong.push(a.join(' ')); };
      try { appMod.demGio({ method: 'GET', path: '/my-work' } as any, res as any, () => {}); xong?.(); }
      finally { console.log = goc; delete process.env.BAN_CHINH; }
      return dong.filter((d) => d.startsWith('[t]'));
    };
    const ban = ghi(true);
    assert(ban.length === 1 && /^\[t\] GET \/my-work \d+ ms · 3 câu, 7 dòng$/.test(ban[0]), `Bản chính: ${JSON.stringify(ban)}`);
    assert(ghi(false).length === 0, 'Máy dev vẫn ghi [t]');
  });

  // ================================================================== 8. AN-8 — N+1 đếm bằng chứng

  console.log('\nPR-AN · 8. Bảng kỹ năng đếm bằng chứng một lần cho mọi thẻ Case');
  const casesMod: any = await import('../cases/cases.ts');

  await checkAsync('AN-8 · skillSupportBoard của một HV có ≥ 2 Case: đúng MỘT câu hỏi bảng attachments; số trên từng thẻ vẫn đúng', async () => {
    const cap = conn.prepare(
      `SELECT student_id, cycle_id FROM sos_cases GROUP BY student_id, cycle_id HAVING COUNT(*) >= 2 ORDER BY student_id LIMIT 1`,
    ).get() as any;
    assert(cap, 'Bộ demo phải có một HV có ít nhất hai Case');
    let bang: any = null;
    const n = await demCauHoi(/FROM attachments/, () => { bang = casesMod.skillSupportBoard(P.admin, cap.student_id, cap.cycle_id); });
    const the = bang.rows.flatMap((r: any) => r.cases) as any[];
    assert(the.length >= 2, `Bảng chỉ có ${the.length} thẻ`);
    assert(n === 1, `Đếm bằng chứng ${n} câu cho ${the.length} thẻ`);
    const dem = (id: number) => (conn.prepare("SELECT COUNT(*) n FROM attachments WHERE owner_type = 'sos_case' AND owner_id = ?").get(id) as any).n;
    for (const c of the) assert(c.attachmentCount === dem(c.id), `Case ${c.id}: ${c.attachmentCount} ≠ ${dem(c.id)}`);
    assert(casesMod.demBangChungCase([]).size === 0, 'Danh sách rỗng phải trả bản đếm rỗng, không hỏi database');
  });

  // ================================================================== 9. RB-1 — chốt "-" định kỳ

  console.log('\nPR-AN · 9. Lượt quét đầu thứ Hai (chuyển lớp, chuông chấm chéo) — "-" có tác dụng ngay, không chốt ở đây (OV-1b)');
  const cv = await load('../ops/chotVangDinhKy.ts');
  const utilMod: any = await import('../util.ts');
  const weekMod: any = await import('../platform/week.ts');
  const skillScheduleMod: any = await import('../fasttrack/skillSchedule.ts');
  const attemptsMod: any = await import('../fasttrack/attempts.ts');

  check('RB-1 · (OV-1b) chotVangDinhKy không còn chốt "-" (có tác dụng ngay khi ghi); không truyền ngày thì dùng NGÀY THẬT giờ Việt Nam; database chưa khởi tạo thì bỏ qua', () => {
    /* Gọi THẬT (chuyển lớp tới hạn 21/09) như phép kiểm cũ — các bộ kiểm sau (PR-Pb2-b…) dựng trên trạng thái đã thi hành này. */
    const a = cv.chotVangDinhKy({ ngay: '2026-09-21', daKhoiTao: () => true });
    assert(typeof a.daChuyen === 'number' && a.boQua === null && a.ngay === '2026-09-21' && !('daChot' in a), JSON.stringify(a));
    let nhan: string | null = null;
    cv.chotVangDinhKy({ chuyen: (d: string) => { nhan = d; return 0; }, daKhoiTao: () => true });
    assert(nhan === utilMod.todayInBusinessTz(), `Ngày mặc định ${nhan}, ngày thật ${utilMod.todayInBusinessTz()}`);
    let goi = 0;
    const b = cv.chotVangDinhKy({ chuyen: () => { goi += 1; return 0; }, daKhoiTao: () => false });
    assert(goi === 0 && b.boQua === 'chua-khoi-tao', JSON.stringify(b));
  });

  check('PR-Z2c · RB-1 (OV-1b) "-" trong tuần thi đã chốt ngay lúc ghi — lượt quét thứ Hai không đổi gì thêm (cả phép chạy trong giao dịch rồi cuộn lại)', () => {
    const now = new Date().toISOString();
    conn.exec('BEGIN');
    try {
      const cid = (conn.prepare(`SELECT id FROM classes WHERE code = 'MB FT 101'`).get() as any).id as number;
      const mb = (conn.prepare(`SELECT id FROM branches WHERE code = 'MB'`).get() as any).id as number;
      const sid = Number(conn.prepare(
        `INSERT INTO students (student_code, full_name, normalized_name, branch_id, status, created_at) VALUES (?,?,?,?, 'active', ?)`,
      ).run('PISA-Z2C-1', 'Học viên Z2c', 'hoc vien z2c', mb, now).lastInsertRowid);
      conn.prepare(`INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?,?, 'active', '2026-07-27', ?)`).run(sid, cid, now);
      const cycleId = Number(conn.prepare(
        `INSERT INTO learning_cycles (student_id, seq, route, programme_code, started_at, status, created_at) VALUES (?, 1, 'LT1', NULL, '2026-07-27', 'active', ?)`,
      ).run(sid, now).lastInsertRowid);
      const periodId = weekMod.ensurePeriod('2026-09-07').id;
      const attemptId = Number(conn.prepare(
        `INSERT INTO assessment_attempts (cycle_id, student_id, attempt_no, kind, class_id, planned_period_id, status, created_at)
         VALUES (?,?,1,'mock',?,?, 'planned', ?)`,
      ).run(cycleId, sid, cid, periodId, now).lastInsertRowid);
      skillScheduleMod.ensureSkillRows(attemptId);
      attemptsMod.saveScore(P.lrTeacher, attemptId, 'listening', { noShow: true }, '2026-09-09');
      const doc = () => JSON.stringify(conn.prepare(`SELECT sit_status, absent_from_no_show AS co, absence_move_count AS lan, planned_period_id AS p FROM attempt_skills WHERE attempt_id = ? AND skill = 'listening'`).get(attemptId));
      const s = JSON.parse(doc());
      assert(s.sit_status === 'scheduled' && s.co === 0 && s.lan === 1, `Buổi Listening phải đã tự dời lần 1 lúc ghi: ${doc()}`);
      const truoc = doc();
      assert(cv.chotVangDinhKy({ ngay: TODAY }).boQua === null && doc() === truoc, `Lượt quét đổi buổi: ${truoc} → ${doc()}`);
    } finally { if (conn.inTransaction) conn.exec('ROLLBACK'); }
  });

  check('RB-1 · netlify.toml hẹn hàm chot-vang đúng lịch 00:05 và 06:05 sáng thứ Hai giờ VN; hàm tự bật chế độ bản chính và chỉ gọi chotVangDinhKy', () => {
    const toml = fsMod.readFileSync(pathMod.join(REPO, 'netlify.toml'), 'utf8');
    const khoi = /\[functions\."chot-vang"\][^[]*schedule\s*=\s*"([^"]+)"/.exec(toml);
    assert(khoi && khoi[1] === cv.LICH_CHOT_VANG && cv.LICH_CHOT_VANG === '5 17,23 * * 0', `Lịch trong toml: ${khoi?.[1]}`);
    const ham = fsMod.readFileSync(pathMod.join(REPO, 'netlify/functions/chot-vang.ts'), 'utf8');
    assert(/process\.env\.BAN_CHINH\s*=\s*'1'/.test(ham) && /chotVangDinhKy\(\)/.test(ham), 'Hàm chot-vang phải đặt BAN_CHINH=1 và gọi chotVangDinhKy()');
    assert(!/settleNoShows/.test(ham), 'Hàm Netlify không gọi luật nghiệp vụ trực tiếp — đi qua chotVangDinhKy');
  });

  check('TAI-NHANH · /assets/* cache 1 năm immutable (public/_headers, một nguồn); mảnh mất trả 404 TRƯỚC redirect /* (không cache index.html thành JS)', () => {
    const toml = fsMod.readFileSync(pathMod.join(REPO, 'netlify.toml'), 'utf8');
    /* Một nguồn header: `public/_headers` (Vite chép vào dist/web); netlify.toml không khai lại (Netlify sẽ gộp thành Cache-Control lặp). */
    const hd = fsMod.readFileSync(pathMod.join(REPO, 'public/_headers'), 'utf8');
    assert(/^\/assets\/\*\s+Cache-Control: public, max-age=31536000, immutable/m.test(hd), 'Thiếu header cache /assets/* ở public/_headers');
    assert(!/\[\[headers\]\]/.test(toml), 'netlify.toml không khai [[headers]] trùng public/_headers');
    const a = toml.search(/from = "\/assets\/\*"\s*to = "[^"]+"\s*status = 404/), b = toml.indexOf('from = "/*"');
    assert(a >= 0 && a < b, 'Redirect 404 /assets/* phải đứng trước /*');
  });

  // ================================================================== PR-Z2c-b · Mất luồng Turso ("stream not found")

  console.log('\nPR-Z2c-b · Mất luồng Turso: GET mở lại kết nối và thử lại đúng một lần; ghi thì không');
  /* `dbMod`, `appMod` đã import ở phần AN-4/AN-5 phía trên. */
  /** Đúng dạng lỗi đã gặp trên bản nháp 23/09 (log `mã 17476fd8`). */
  const LOI_LUONG = 'Hrana(Api("status=404 Not Found, body={\\"error\\":\\"stream not found: 196a113c:65993a\\"}"))';
  /**
   * Gài lỗi vào `prepare` của kết nối đang dùng: câu SQL khớp `khop` ném `loi` ở lần khớp thứ nhất, các lần sau chạy thật.
   * Sau fn: gỡ chỗ gài, đóng kết nối mới (nếu máy chủ đã mở lại) và đặt lại kết nối cũ — các phép sau dùng `conn` của harness.
   */
  const giaLoi = async <T>(khop: RegExp, loi: string, fn: (cu: any) => Promise<T>, moiLan = false): Promise<{ kq: T; log: string; moLai: boolean }> => {
    const cu = dbMod.db();
    /* moiLan: ném ở MỌI lần khớp, cả trên kết nối mới mở lại (gài vào prototype) — mô phỏng "lần hai vẫn lỗi". */
    const dich = moiLan ? Object.getPrototypeOf(cu) : cu;
    const goc = dich.prepare;
    let daNem = false;
    dich.prepare = function (this: unknown, ...a: unknown[]) {
      if ((moiLan || !daNem) && khop.test(String(a[0]))) { daNem = true; throw new Error(loi); }
      return goc.apply(this, a);
    };
    try {
      const { kq, log } = await batLog(() => fn(cu));
      return { kq, log, moLai: dbMod.db() !== cu };
    } finally {
      if (moiLan) dich.prepare = goc; else delete cu.prepare;
      const moi = dbMod.db();
      if (moi !== cu) { try { moi.close(); } catch { /* đã đóng */ } }
      dbMod.datKetNoiChoPhepKiem(cu);
    }
  };
  const tkLuong = taoTaiKhoan('anz2b.luong');
  const cookieLuong = String((await dangNhap(tkLuong, '203.0.113.61')).setCookie).split(';')[0];

  await checkAsync('Z2c-b · GET mất luồng ở bước kiểm phiên (attachPrincipal) → mở lại kết nối, thử lại một lần → 200 vẫn đăng nhập; log đúng một dòng [turso]', async () => {
    const { kq: r, log, moLai } = await giaLoi(/FROM demo_sessions/, LOI_LUONG, () => goi('GET', '/demo/session', { cookie: cookieLuong }));
    assert(r.status === 200 && r.json?.authenticated === true && r.json?.user?.fullName === 'Thử anz2b.luong',
      `Phải vẫn đăng nhập (không coi là đã đăng xuất): ${r.status} ${JSON.stringify(r.json).slice(0, 160)}`);
    assert(moLai, 'Phải bỏ kết nối cũ và mở kết nối mới');
    assert((log.match(/\[turso\]/g) ?? []).length === 1 && /GET \/api\/demo\/session/.test(log), `Log: ${log}`);
  });

  await checkAsync('Z2c-b · GET mất luồng ở câu SQL của chính trang (/ref/branches) → thử lại một lần → 200 đúng danh sách chi nhánh', async () => {
    const mau = await goi('GET', '/ref/branches', { cookie: cookieLuong });
    const { kq: r, log, moLai } = await giaLoi(/FROM branches WHERE status='active'/, LOI_LUONG, () => goi('GET', '/ref/branches', { cookie: cookieLuong }));
    assert(mau.status === 200 && r.status === 200 && JSON.stringify(r.json) === JSON.stringify(mau.json), `${r.status} ${JSON.stringify(r.json).slice(0, 160)}`);
    assert(moLai && (log.match(/\[turso\]/g) ?? []).length === 1, `moLai=${moLai} log: ${log}`);
  });

  await checkAsync('Z2c-b · GET gặp lỗi KHÁC (không phải mất luồng) → vẫn 500 "Có lỗi · mã …", không thử lại, không mở lại kết nối', async () => {
    const { kq: r, log, moLai } = await giaLoi(/FROM branches WHERE status='active'/, 'SQLITE_IOERR: hỏng đĩa giả', () => goi('GET', '/ref/branches', { cookie: cookieLuong }));
    assert(r.status === 500 && /Có lỗi · mã/.test(r.json?.error ?? ''), `${r.status} ${JSON.stringify(r.json)}`);
    assert(!moLai && !/\[turso\]/.test(log) && /hỏng đĩa giả/.test(log), `moLai=${moLai} log: ${log}`);
  });

  /*
   * Bản chính 07/10 (log `mã fa58786a`, GET /api/students/102/y-thuc): Turso đóng kết nối HTTP giữa chừng —
   * `Hrana(Http("connection closed before message completed"))` ở resolveSession. Cùng nghĩa với mất luồng: kết nối chết.
   */
  const LOI_MANG = [
    'Hrana(Http("connection closed before message completed"))',
    'fetch failed',
    'read ECONNRESET',
    'Hrana(Api("status=400, body={\\"error\\":\\"STREAM_EXPIRED: stream has expired\\"}"))',
    'stream has expired',
  ];
  await checkAsync('Mất kết nối Turso (connection closed / fetch failed / ECONNRESET) ở GET → mở lại kết nối, thử lại một lần → 200; log ghi rõ kiểu lỗi', async () => {
    const mau = await goi('GET', '/ref/branches', { cookie: cookieLuong });
    for (const loi of LOI_MANG) {
      const { kq: s, log: logS, moLai: moLaiS } = await giaLoi(/FROM demo_sessions/, loi, () => goi('GET', '/demo/session', { cookie: cookieLuong }));
      assert(s.status === 200 && s.json?.authenticated === true, `/demo/session với "${loi}": ${s.status} ${JSON.stringify(s.json).slice(0, 160)}`);
      assert(moLaiS && (logS.match(/\[turso\]/g) ?? []).length === 1 && logS.includes(loi), `"${loi}" moLai=${moLaiS} log: ${logS}`);
      const { kq: r, moLai } = await giaLoi(/FROM branches WHERE status='active'/, loi, () => goi('GET', '/ref/branches', { cookie: cookieLuong }));
      assert(r.status === 200 && JSON.stringify(r.json) === JSON.stringify(mau.json) && moLai, `/ref/branches với "${loi}": ${r.status} moLai=${moLai}`);
    }
  });

  await checkAsync('Bộ nhớ câu lệnh khoá theo trạng thái giao dịch: câu prepare NGOÀI giao dịch không được dùng lại TRONG tx() (lỗi no such savepoint trên Hrana)', async () => {
    const sql = 'SELECT 7 AS tx_khoa_thu';
    const ngoai1: any = dbMod.db().prepare(sql), ngoai2: any = dbMod.db().prepare(sql);
    assert(ngoai1.stmt === ngoai2.stmt, 'Ngoài giao dịch vẫn phải dùng lại câu đã nhớ (luật rò bộ nhớ PR-BN)');
    let trong1: any, trong2: any;
    dbMod.tx(() => { trong1 = dbMod.db().prepare(sql); dbMod.tx(() => { trong2 = dbMod.db().prepare(sql); }); });
    assert(trong1.stmt !== ngoai1.stmt, 'Trong tx() đã dùng lại câu prepare ngoài giao dịch');
    assert(trong1.stmt === trong2.stmt, 'Trong giao dịch (kể cả savepoint lồng) vẫn dùng lại câu đã nhớ');
    const lai: any = dbMod.db().prepare(sql);
    assert(lai.stmt === ngoai1.stmt && (lai.get() as any).tx_khoa_thu === 7, 'Ra khỏi giao dịch phải về câu nhớ ngoài giao dịch');
  });

  await checkAsync('Mất kết nối Turso ở POST SAU một lần ghi → KHÔNG thử lại (tránh ghi hai lần): 500 có mã, vẫn bỏ kết nối chết', async () => {
    const tk = taoTaiKhoan('anz2b.ketnoi');
    /* TURSO-LOG-1311: lỗi ở câu đọc đầu (chưa ghi) nay được thử lại — gài vào câu chèn lần thử sai, sau câu xoá dòng cũ (đã ghi). */
    const { kq: r, log, moLai } = await giaLoi(/INSERT INTO auth_attempts/, LOI_MANG[0], () => dangNhap(tk, '203.0.113.63', true));
    assert(r.status === 500 && /Có lỗi · mã/.test(r.json?.error ?? '') && !r.setCookie, `${r.status} ${JSON.stringify(r.json)}`);
    assert(moLai && /KHÔNG thử lại POST/.test(log), `moLai=${moLai} log: ${log}`);
  });

  await checkAsync('Mất kết nối ở BƯỚC KIỂM PHIÊN của PATCH (chưa vào đường API, chưa ghi gì) → mở lại + chạy lại một lần → 200, ghi đúng MỘT lần', async () => {
    const tk = taoTaiKhoan('anz2b.kiemphien');
    const cookie = String((await dangNhap(tk, '203.0.113.64')).setCookie).split(';')[0];
    /* Gài vào prototype: đếm câu ghi trên MỌI kết nối (cả kết nối mở lại); ném ở câu kiểm phiên đầu tiên. */
    const proto = Object.getPrototypeOf(dbMod.db());
    const goc = proto.prepare;
    let daNem = false;
    let ghi = 0;
    proto.prepare = function (this: unknown, ...a: unknown[]) {
      const sql = String(a[0]);
      if (!daNem && /FROM demo_sessions/.test(sql)) { daNem = true; throw new Error(LOI_MANG[0]); }
      if (/UPDATE users SET full_name/.test(sql)) ghi++;
      return goc.apply(this, a);
    };
    const cu = dbMod.db();
    let kq: any;
    let log = '';
    try {
      ({ kq, log } = await batLog(() => goi('PATCH', '/me/profile', { cookie, body: { fullName: 'Thử kiểm phiên' } })));
    } finally {
      proto.prepare = goc;
      const moi = dbMod.db();
      if (moi !== cu) { try { moi.close(); } catch { /* đã đóng */ } }
      dbMod.datKetNoiChoPhepKiem(cu);
    }
    assert(daNem && kq.status === 200 && ghi === 1, `status=${kq.status} ghi=${ghi} ${JSON.stringify(kq.json).slice(0, 160)}`);
    assert(/thử lại PATCH \/api\/me\/profile/.test(log) && !/KHÔNG thử lại/.test(log), `Log: ${log}`);
  });

  check('Mất kết nối SAU khi đường API đã ghi: PUT không thử lại (có thể đã ghi), GET vẫn thử lại; trước đường API, hoặc đường API chưa ghi lần nào (TURSO-LOG-1311, trừ tải tệp) thì PUT thử lại', () => {
    const chay = (method: string, daVaoApi: boolean, daGhi = true, tep = false) => {
      let goiLai = 0;
      let chuyenTiep: unknown = null;
      const loi = new Error(LOI_MANG[0]);
      const req: any = { method, path: '/x', is: (t: string) => (tep && t === 'multipart/form-data' ? t : false) };
      if (daVaoApi) req[authMod.DA_VAO_API] = 2;   // 2 lần ghi lúc vào API (mốc dùng phiên…)
      const cu = dbMod.db();
      appMod.thuLaiKhiMatKetNoi(() => { goiLai++; })(loi, req, { headersSent: false, locals: { dem: { ghi: daGhi ? 3 : 2 } } }, (e: unknown) => { chuyenTiep = e; });
      const moi = dbMod.db();
      if (moi !== cu) { try { moi.close(); } catch { /* đã đóng */ } dbMod.datKetNoiChoPhepKiem(cu); }
      return { goiLai, chuyenTiep: chuyenTiep === loi, moLai: moi !== cu };
    };
    const putSau = chay('PUT', true);
    const getSau = chay('GET', true);
    const putTruoc = chay('PUT', false);
    const putChuaGhi = chay('PUT', true, false);
    const tepChuaGhi = chay('POST', true, false, true);
    assert(putSau.goiLai === 0 && putSau.chuyenTiep && putSau.moLai, `PUT sau: ${JSON.stringify(putSau)}`);
    assert(getSau.goiLai === 1 && getSau.moLai, `GET sau: ${JSON.stringify(getSau)}`);
    assert(putTruoc.goiLai === 1 && putTruoc.moLai, `PUT trước: ${JSON.stringify(putTruoc)}`);
    assert(putChuaGhi.goiLai === 1 && putChuaGhi.moLai, `PUT chưa ghi: ${JSON.stringify(putChuaGhi)}`);
    assert(tepChuaGhi.goiLai === 0 && tepChuaGhi.chuyenTiep && tepChuaGhi.moLai, `POST tải tệp: ${JSON.stringify(tepChuaGhi)}`);
  });

  await checkAsync('PR-PH · lỗi ở bước kiểm phiên không qua được (lỗi khác, hoặc mất kết nối cả lần thử lại) → 500 có mã, KHÔNG phải 401 "đăng nhập lại", KHÔNG phải authenticated:false', async () => {
    for (const loi of ['Hrana(Http("error sending request for url"))', 'SQLITE_IOERR: hỏng đĩa giả', 'fetch failed: ECONNRESET']) {
      const { kq: s } = await giaLoi(/FROM demo_sessions/, loi, () => goi('GET', '/demo/session', { cookie: cookieLuong }), true);
      assert(s.status === 500 && /Có lỗi · mã/.test(s.json?.error ?? ''), `/demo/session với "${loi}": ${s.status} ${JSON.stringify(s.json)}`);
      const { kq: r } = await giaLoi(/FROM demo_sessions/, loi, () => goi('GET', '/ref/branches', { cookie: cookieLuong }), true);
      assert(r.status === 500 && !/đăng nhập/i.test(r.json?.error ?? ''), `/ref/branches với "${loi}": ${r.status} ${JSON.stringify(r.json)}`);
    }
  });

  await checkAsync('PR-PH · không có cookie / cookie sai vẫn là 401 (không đổi hành vi đúng)', async () => {
    const r = await goi('GET', '/ref/branches', { cookie: 'pisa_demo_session=khong-ton-tai' });
    assert(r.status === 401 && /đăng nhập/i.test(r.json?.error ?? ''), `${r.status} ${JSON.stringify(r.json)}`);
    const s = await goi('GET', '/demo/session', { cookie: 'pisa_demo_session=khong-ton-tai' });
    assert(s.status === 200 && s.json?.authenticated === false, `${s.status} ${JSON.stringify(s.json)}`);
  });

  await checkAsync('PR-PH · mọi phản hồi /api có Cache-Control: no-store (phiên không bị cache ở trình duyệt/CDN)', async () => {
    const r = await goi('GET', '/demo/session', { cookie: cookieLuong });
    assert(/no-store/.test(String(r.cacheControl ?? '')), `cache-control: ${r.cacheControl}`);
  });

  /*
   * CP-TURSO-ROT (do-compute #8): log 29–30/11 — Turso bỏ luồng Hrana sau ~30 s im (request cách request trước 20–30 s: 0/153 lỗi; 30–60 s: 36/172).
   * Kết nối im quá MO_LAI_KHI_IM_MS thì db() mở kết nối mới TRƯỚC câu đầu — không còn 404 "stream not found" rồi chạy lại cả request.
   * Mô phỏng: kết nối cũ ném lỗi mất luồng ở MỌI câu (luồng đã bị Turso bỏ), đồng hồ nhảy qua ngưỡng.
   */
  const imKetNoi = async <T>(imMs: number, fn: (cu: any) => T | Promise<T>): Promise<{ kq: T; log: string; moi: any; cu: any }> => {
    const cu = dbMod.db();
    const nowGoc = Date.now;
    dbMod.datImToiDaChoPhepKiem(dbMod.MO_LAI_KHI_IM_MS);
    cu.prepare = () => { throw new Error(LOI_LUONG); };   // luồng chết: mọi câu trên kết nối cũ hỏng
    Date.now = () => nowGoc() + imMs;
    try {
      const { kq, log } = await batLog(() => fn(cu));
      return { kq, log, moi: dbMod.db(), cu };
    } finally {
      Date.now = nowGoc;
      dbMod.datImToiDaChoPhepKiem(Infinity);
      delete cu.prepare;
      const moi = dbMod.db();
      if (moi !== cu) { try { moi.close(); } catch { /* đã đóng */ } }
      dbMod.datKetNoiChoPhepKiem(cu);
    }
  };

  await checkAsync('CP-TURSO-ROT · kết nối im quá ngưỡng (luồng đã chết) → db() mở kết nối mới TRƯỚC câu đầu: GET 200, không lỗi, không chạy lại request', async () => {
    const mau = await goi('GET', '/ref/branches', { cookie: cookieLuong });
    dbMod.db();   // đánh dấu "vừa dùng" ở đồng hồ thật
    const { kq: r, log, moi, cu } = await imKetNoi(dbMod.MO_LAI_KHI_IM_MS + 1_000, () => goi('GET', '/ref/branches', { cookie: cookieLuong }));
    assert(r.status === 200 && JSON.stringify(r.json) === JSON.stringify(mau.json), `${r.status} ${JSON.stringify(r.json).slice(0, 160)}`);
    assert(moi !== cu && !/\[turso\]/.test(log), `Phải mở kết nối mới trước, không qua bộ thử lại — log: ${log}`);
  });

  await checkAsync('CP-TURSO-ROT · PATCH sau lúc im → ghi đúng MỘT lần, không thử lại; câu nhớ của kết nối cũ không dùng trên kết nối mới', async () => {
    const tk = taoTaiKhoan('cprot.im');
    const cookie = String((await dangNhap(tk, '203.0.113.71')).setCookie).split(';')[0];
    const sql = 'SELECT 9 AS cp_rot';
    const cuStmt = dbMod.db().prepare(sql).stmt;
    const proto = Object.getPrototypeOf(dbMod.db());
    const goc = proto.prepare;
    let ghi = 0;
    proto.prepare = function (this: unknown, ...a: unknown[]) {
      if (/UPDATE users SET full_name/.test(String(a[0]))) ghi++;
      return goc.apply(this, a);
    };
    dbMod.db();
    try {
      const { kq: r, log, moi, cu } = await imKetNoi(dbMod.MO_LAI_KHI_IM_MS + 1_000, async () => {
        const out = await goi('PATCH', '/me/profile', { cookie, body: { fullName: 'Thử im lâu' } });
        const st: any = dbMod.db().prepare(sql);
        return { out, khacCau: st.stmt !== cuStmt, giaTri: st.get()?.cp_rot };
      });
      assert(r.out.status === 200 && ghi === 1 && moi !== cu && !/\[turso\]/.test(log), `status=${r.out.status} ghi=${ghi} log: ${log}`);
      assert(r.khacCau && r.giaTri === 9, `Kết nối mới phải prepare lại câu (không dùng câu của kết nối chết): ${JSON.stringify(r)}`);
    } finally {
      proto.prepare = goc;
    }
  });

  await checkAsync('CP-TURSO-ROT · im DƯỚI ngưỡng, hoặc đang trong giao dịch → giữ kết nối (không đổi kết nối giữa tx)', async () => {
    const cu = dbMod.db();
    const nowGoc = Date.now;
    dbMod.datImToiDaChoPhepKiem(dbMod.MO_LAI_KHI_IM_MS);
    try {
      dbMod.db();
      const t0 = nowGoc();
      Date.now = () => t0 + dbMod.MO_LAI_KHI_IM_MS - 1_000;
      assert(dbMod.db() === cu, 'Im dưới ngưỡng phải giữ kết nối');
      let trongTx: any;
      dbMod.tx(() => { Date.now = () => t0 + 10 * dbMod.MO_LAI_KHI_IM_MS; trongTx = dbMod.db(); });
      assert(trongTx === cu, 'Trong giao dịch không được đổi kết nối');
    } finally {
      Date.now = nowGoc;
      dbMod.datImToiDaChoPhepKiem(Infinity);
      const moi = dbMod.db();
      if (moi !== cu) { try { moi.close(); } catch { /* đã đóng */ } dbMod.datKetNoiChoPhepKiem(cu); }
    }
  });

  await checkAsync('TURSO-LOG-1311 · câu GHI qua all() / get() (… RETURNING) tính là đã ghi (Dem.ghi) — bộ thử lại không chạy lại request đó; câu đọc thì không tính', async () => {
    const ngu: any = await import('../platform/nguCanhRequest.ts');
    conn.exec('CREATE TABLE IF NOT EXISTS _thu_ghi_tra (v TEXT)');
    const ghi = ngu.chayTrongRequest('POST', () => {
      const d = ngu.demHienTai();
      conn.prepare('SELECT COUNT(*) n FROM _thu_ghi_tra').get();
      conn.prepare('SELECT v FROM _thu_ghi_tra').all();
      const doc = d.ghi;
      conn.prepare('INSERT INTO _thu_ghi_tra (v) VALUES (?) RETURNING v').all('a');
      conn.prepare('INSERT INTO _thu_ghi_tra (v) VALUES (?) RETURNING rowid').get('b');
      return [doc, d.ghi];
    });
    conn.exec('DROP TABLE _thu_ghi_tra');
    assert(ghi[0] === 0 && ghi[1] === 2, `Dem.ghi sau đọc / sau 2 câu RETURNING: ${JSON.stringify(ghi)}`);
  });

  const demDangNhap = () => JSON.stringify([
    (conn.prepare('SELECT COUNT(*) n FROM auth_attempts').get() as any).n,
    (conn.prepare('SELECT COUNT(*) n FROM demo_sessions').get() as any).n,
  ]);
  await checkAsync('TURSO-LOG-1311 · POST đăng nhập mất luồng ở câu ĐỌC đầu (chưa ghi gì) → mở lại kết nối, thử lại MỘT lần, vào được, ghi đúng một phiên', async () => {
    const tk = taoTaiKhoan('anz2b.post');
    const phien = () => (conn.prepare('SELECT COUNT(*) n FROM demo_sessions').get() as any).n as number;
    const truoc = phien();
    const { kq: r, log, moLai } = await giaLoi(/SELECT COUNT\(\*\) AS n, MIN\(at\) AS dau FROM auth_attempts/, LOI_LUONG, () => dangNhap(tk, '203.0.113.62'));
    assert(r.status === 200 && r.setCookie, `${r.status} ${JSON.stringify(r.json)}`);
    assert(moLai, 'POST mất luồng phải bỏ kết nối chết — giữ lại thì lời gọi sau cũng hỏng');
    assert((log.match(/\[turso\]/g) ?? []).length === 1 && /thử lại POST \/api\/auth\/login một lần/.test(log), `Log: ${log}`);
    assert(phien() === truoc + 1, `Phiên: ${truoc} → ${phien()}`);
  });

  await checkAsync('Z2c-b/c · POST mất luồng SAU một lần ghi → KHÔNG thử lại (tránh ghi hai lần): 500 có mã — nhưng VẪN bỏ kết nối chết (A2), log một dòng [turso] "KHÔNG thử lại"', async () => {
    const tk = taoTaiKhoan('anz2b.post2');
    const truoc = demDangNhap();
    /* Sai mật khẩu: `ghiLanThu` xoá dòng cũ (ghi) rồi mới chèn lần thử — lỗi ở câu chèn là sau một lần ghi. */
    const { kq: r, log, moLai } = await giaLoi(/INSERT INTO auth_attempts/, LOI_LUONG, () => dangNhap(tk, '203.0.113.66', true));
    assert(r.status === 500 && /Có lỗi · mã/.test(r.json?.error ?? '') && !r.setCookie, `${r.status} ${JSON.stringify(r.json)}`);
    assert(moLai, 'POST mất luồng phải bỏ kết nối chết — giữ lại thì lời gọi sau cũng hỏng');
    assert((log.match(/\[turso\]/g) ?? []).length === 1 && /KHÔNG thử lại POST \/api\/auth\/login/.test(log), `Log: ${log}`);
    assert(demDangNhap() === truoc, `Đã ghi: ${truoc} → ${demDangNhap()}`);
  });

  check('Z2c-b/c · Lỗi mất luồng xảy ra TRONG giao dịch (tx) được đánh dấu → bộ thử lại bỏ qua kể cả với GET, nhưng vẫn bỏ kết nối chết (A2); lỗi thường không bị nhận nhầm', () => {
    let trong: unknown = null;
    try { dbMod.tx(() => { throw new Error(LOI_LUONG); }); } catch (e) { trong = e; }
    assert(dbMod.laLoiMatKetNoiTurso(trong) && dbMod.loiTrongGiaoDich(trong), 'Lỗi ném trong tx phải được nhận là mất luồng VÀ trong giao dịch');
    const ngoai = new Error(LOI_LUONG);
    assert(dbMod.laLoiMatKetNoiTurso(ngoai) && !dbMod.loiTrongGiaoDich(ngoai), 'Lỗi ngoài tx không mang dấu giao dịch');
    assert(!dbMod.laLoiMatKetNoiTurso(new Error('SQLITE_BUSY: database is locked')) && !dbMod.laLoiMatKetNoiTurso(null), 'Lỗi khác không phải mất luồng');
    for (const loi of LOI_MANG) {
      let t: unknown = null;
      try { dbMod.tx(() => { throw new Error(loi); }); } catch (e) { t = e; }
      assert(dbMod.laLoiMatKetNoiTurso(t) && dbMod.loiTrongGiaoDich(t), `"${loi}" trong tx: phải nhận là mất kết nối VÀ trong giao dịch`);
      let goi2 = 0;
      let ct: unknown = null;
      const cu2 = dbMod.db();
      appMod.thuLaiKhiMatKetNoi(() => { goi2++; })(t, { method: 'GET', path: '/x' }, { headersSent: false }, (e: unknown) => { ct = e; });
      const moi2 = dbMod.db();
      if (moi2 !== cu2) { try { moi2.close(); } catch { /* đã đóng */ } dbMod.datKetNoiChoPhepKiem(cu2); }
      assert(goi2 === 0 && ct === t && moi2 !== cu2, `"${loi}" trong tx: không chạy lại nhưng phải bỏ kết nối chết (goiLai=${goi2})`);
    }
    let goiLai = 0;
    let chuyenTiep: unknown = null;
    const thuLai = appMod.thuLaiKhiMatKetNoi(() => { goiLai++; });
    const cu = dbMod.db();
    let moLai = false;
    try {
      thuLai(trong, { method: 'GET', path: '/x' }, { headersSent: false }, (e: unknown) => { chuyenTiep = e; });
      moLai = dbMod.db() !== cu;
    } finally {
      const moi = dbMod.db();
      if (moi !== cu) { try { moi.close(); } catch { /* đã đóng */ } }
      dbMod.datKetNoiChoPhepKiem(cu);
    }
    assert(goiLai === 0 && chuyenTiep === trong, `GET nhưng lỗi trong giao dịch: không được chạy lại (goiLai=${goiLai})`);
    assert(moLai, 'Lỗi mất luồng trong tx: không thử lại nhưng phải bỏ kết nối chết');
  });

  check('Z2c-c · Lỗi KHÁC ở POST / trong tx → không đụng kết nối (chỉ lỗi mất luồng mới bỏ kết nối)', () => {
    const cu = dbMod.db();
    let trong: unknown = null;
    try { dbMod.tx(() => { throw new Error('SQLITE_IOERR: hỏng đĩa giả'); }); } catch (e) { trong = e; }
    const thuLai = appMod.thuLaiKhiMatKetNoi(() => { throw new Error('không được gọi'); });
    let chuyenTiep: unknown = null;
    thuLai(trong, { method: 'POST', path: '/x' }, { headersSent: false }, (e: unknown) => { chuyenTiep = e; });
    const moLai = dbMod.db() !== cu;
    if (moLai) dbMod.datKetNoiChoPhepKiem(cu);
    assert(chuyenTiep === trong && !moLai, `chuyenTiep đúng=${chuyenTiep === trong} moLai=${moLai}`);
  });

  // ================================================================== PR-Z2c-d · Ghi đồng thời ("database is locked")

  console.log('\nPR-Z2c-d · Ghi đồng thời: người khác đang ghi thì CHỜ khoá, không báo "database is locked"');
  /*
   * Bản chính 24/09 (log `mã 77e7df8f`): gõ L rồi Tab sang R → hai lần lưu gần như cùng lúc, hai bản hàm Netlify, hai giao dịch
   * Turso. Giao dịch mở bằng BEGIN thường chỉ xin khoá ghi ở câu ghi đầu tiên — lúc đó bên kia đang giữ khoá nên SQLite trả
   * SQLITE_BUSY NGAY (không chờ được khi nâng từ đọc lên ghi). Tái hiện bằng một KẾT NỐI KHÁC giữ khoá ghi trên CÙNG file.
   * KIEM-CHAP-CHON-3: kết nối đó chạy trong luồng phụ (worker) cùng tiến trình, không trong tiến trình con — khoá giữa hai TIẾN TRÌNH
   * dựa vào khoá tệp + bộ nhớ chung (-shm) của hệ điều hành, trong container Linux của session cloud không đáng tin (503 cả trên main);
   * hai kết nối cùng tiến trình SQLite tự khoá nhau như hai tiến trình, mà luồng chính bị chặn (Atomics.wait) không chặn luồng phụ.
   */
  const { Worker } = await import('node:worker_threads');
  conn.exec('CREATE TABLE IF NOT EXISTS _thu_khoa (ai TEXT)');
  const demKhoa = (ai: string) => (conn.prepare('SELECT COUNT(*) n FROM _thu_khoa WHERE ai = ?').get(ai) as any).n as number;
  /** Kết nối khác (luồng phụ) mở cùng file database, giữ khoá ghi `giuMs` ms rồi chốt. Trả khi nó ĐÃ giữ khoá. */
  const giuKhoa = async (giuMs: number) => {
    const con = new Worker(`
      const { parentPort, workerData: w } = require('node:worker_threads');
      const D = require('libsql'); const d = new D(w.tep);
      d.exec('BEGIN IMMEDIATE'); d.prepare('INSERT INTO _thu_khoa (ai) VALUES (?)').run('con');
      parentPort.postMessage('giu');
      setTimeout(() => { d.exec('COMMIT'); d.close(); }, w.giuMs);
    `, { eval: true, workerData: { tep: dbMod.DB_PATH, giuMs } });
    const xong = new Promise<void>((ok) => con.once('exit', () => ok()));
    await new Promise<void>((ok, loi) => {
      con.once('message', () => ok());
      con.once('error', (e) => { console.error(`luồng giữ khoá hỏng: ${e.message}`); loi(e); });
      con.once('exit', (c) => loi(new Error(`luồng giữ khoá thoát sớm (${c})`)));
    });
    return { xong };
  };

  await checkAsync('Z2c-d · tx() khi tiến trình khác đang giữ khoá ghi: CHỜ tới khi được rồi ghi — không ném SQLITE_BUSY (đọc trước, ghi sau)', async () => {
    const { xong } = await giuKhoa(800);
    const truoc = demKhoa('cha');
    let loi: unknown = null;
    const { log } = await batLog(async () => {
      try {
        dbMod.tx(() => {
          conn.prepare('SELECT COUNT(*) n FROM _thu_khoa').get();          // đọc trước — đúng khuôn saveScore
          conn.prepare('INSERT INTO _thu_khoa (ai) VALUES (?)').run('cha');
        });
      } catch (e) { loi = e; }
    });
    await xong;
    assert(!loi, `tx phải chờ khoá rồi ghi được, đang ném: ${(loi as Error)?.message}`);
    assert(demKhoa('cha') === truoc + 1 && demKhoa('con') >= 1, 'Cả hai lần ghi phải còn');
    assert(/\[turso\] chờ khoá ghi/.test(log), `Phải có một dòng log [turso] chờ khoá ghi: ${log}`);
  });

  await checkAsync('Z2c-d · Ghi lẻ một câu (ngoài tx, ví dụ mốc dùng phiên) khi tiến trình khác đang giữ khoá: chờ rồi ghi', async () => {
    const { xong } = await giuKhoa(600);
    const truoc = demKhoa('le');
    let loi: unknown = null;
    try { conn.prepare('INSERT INTO _thu_khoa (ai) VALUES (?)').run('le'); } catch (e) { loi = e; }
    await xong;
    assert(!loi && demKhoa('le') === truoc + 1, `Ghi lẻ phải chờ khoá, đang ném: ${(loi as Error)?.message}`);
  });

  await checkAsync('Z2c-d · Bận quá lâu → 503 "Máy chủ đang bận, chưa lưu gì" (không treo, không ghi dở)', async () => {
    const { xong } = await giuKhoa(dbMod.CHO_KHOA_GHI_MS + 1500);
    const truoc = demKhoa('lau');
    const batDau = Date.now();
    let loi: any = null;
    try { dbMod.tx(() => { conn.prepare('INSERT INTO _thu_khoa (ai) VALUES (?)').run('lau'); }); } catch (e) { loi = e; }
    const ms = Date.now() - batDau;
    await xong;
    assert(loi?.status === 503 && /đang bận, chưa lưu gì/.test(loi.message), `Phải 503 câu "đang bận": ${loi?.status} ${loi?.message}`);
    assert(ms >= dbMod.CHO_KHOA_GHI_MS - 200 && ms < dbMod.CHO_KHOA_GHI_MS + 1200, `Phải bỏ cuộc đúng hạn chờ, mất ${ms} ms`);
    assert(demKhoa('lau') === truoc && !conn.inTransaction, 'Không được ghi dở, không để giao dịch treo');
  });

  await checkAsync('Z2c-d · Mốc "dùng phiên cuối" chỉ ghi lại khi đã cũ hơn 10 phút — mở trang không ghi database mỗi lần', async () => {
    const tk = taoTaiKhoan('anz2d.phien');
    const ck = String((await dangNhap(tk, '203.0.113.71')).setCookie).split(';')[0];
    const token = decodeURIComponent(ck.split('=')[1]);
    const moc = (phut: number) => new Date(Date.now() - phut * 60_000).toISOString();
    const docMoc = () => (conn.prepare('SELECT last_seen_at FROM demo_sessions WHERE token = ?').get(token) as any)?.last_seen_at as string;
    conn.prepare('UPDATE demo_sessions SET last_seen_at = ? WHERE token = ?').run(moc(3), token);
    const giu = docMoc();
    const r1 = await goi('GET', '/demo/session', { cookie: ck });
    assert(r1.status === 200 && r1.json?.authenticated === true && docMoc() === giu, `3 phút: không ghi lại (${giu} → ${docMoc()})`);
    conn.prepare('UPDATE demo_sessions SET last_seen_at = ? WHERE token = ?').run(moc(11), token);
    const r2 = await goi('GET', '/demo/session', { cookie: ck });
    assert(r2.status === 200 && Date.now() - Date.parse(docMoc()) < 60_000, `11 phút: phải ghi lại mốc mới (${docMoc()})`);
  });

  // ------------------------------------------------------------------ PR-Z2c-e (góp ý rà #91)

  const hanGioMod: any = await import('../platform/hanGio.ts');

  await checkAsync('Z2c-e · Kiểm phiên gặp 503 "đang bận" (chờ khoá quá hạn) → trả 503, KHÔNG coi là chưa đăng nhập', async () => {
    const tk = taoTaiKhoan('anz2e.ban');
    const ck = String((await dangNhap(tk, '203.0.113.72')).setCookie).split(';')[0];
    const token = decodeURIComponent(ck.split('=')[1]);
    /* Mốc cũ hơn 10 phút → kiểm phiên phải ghi lại — đúng câu có thể phải chờ khoá. */
    conn.prepare('UPDATE demo_sessions SET last_seen_at = ? WHERE token = ?').run(new Date(Date.now() - 11 * 60_000).toISOString(), token);
    const goc = conn.prepare;
    conn.prepare = function (this: unknown, sql: string, ...r: unknown[]) {
      if (/UPDATE demo_sessions SET last_seen_at/.test(String(sql))) throw new LoiHttp(503, 'Máy chủ đang bận, chưa lưu gì. Thử lại sau ít phút.');
      return goc.call(this, sql, ...r);
    };
    let r: any;
    try { r = await goi('GET', '/demo/session', { cookie: ck }); } finally { delete (conn as any).prepare; }
    assert(r.status === 503 && /đang bận/.test(r.json?.error ?? ''), `Phải 503 "đang bận", đang ra ${r.status} ${JSON.stringify(r.json).slice(0, 120)}`);
  });

  check('Z2c-e · Có khoá ghi rồi mà lời gọi chỉ còn < 1,5 s (Turso chờ khoá ngay ở BEGIN IMMEDIATE) → ROLLBACK + 503, fn không chạy', () => {
    const ngu = (ms: number) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
    const goc = conn.exec;
    conn.exec = function (this: unknown, sql: string) {
      if (/BEGIN IMMEDIATE/.test(String(sql))) ngu(1200);   // giả Turso giữ câu BEGIN IMMEDIATE 1,2 s chờ khoá
      return goc.call(this, sql);
    };
    const truoc = demKhoa('sat-han');
    let chay = false;
    let loi: any = null;
    try {
      hanGioMod.chayVoiHan(Date.now() + 2_600, () => dbMod.tx(() => {
        chay = true;
        conn.prepare('INSERT INTO _thu_khoa (ai) VALUES (?)').run('sat-han');
      }));
    } catch (e) { loi = e; } finally { delete (conn as any).exec; }
    assert(loi?.status === 503 && /đang bận, chưa lưu gì/.test(loi.message ?? ''), `Phải 503: ${loi?.status} ${loi?.message}`);
    assert(!chay && demKhoa('sat-han') === truoc && !conn.inTransaction, `fn không được chạy (chay=${chay}), không ghi, không để giao dịch treo`);
  });

  conn.exec('DROP TABLE IF EXISTS _thu_khoa');

  // ================================================================== PR-XOA-b · Tham số đặt tên ("@s") — Turso không nhận

  check('XOA-b · Truyền tham số ĐẶT TÊN ({ s: 1 } cho @s/:s/$s) → ném lỗi ngay ở máy dev (Turso qua mạng lặng lẽ bỏ qua → câu chạy như NULL)', () => {
    /* Bản nháp 24/09: libsql nối Turso bỏ qua MỌI tham số đặt tên — `WHERE id = @s` + `{ s: 3 }` ra không dòng nào, nên "Xoá học viên"
       luôn báo "Không tìm thấy". File cục bộ thì nhận, nên phép kiểm không bao giờ đỏ. Chặn ở lớp kết nối: dùng `?`/`?1`. */
    for (const [sql, goi] of [
      ['SELECT 1 AS x WHERE @s = 1', (st: any) => st.get({ s: 1 })],
      ['SELECT 1 AS x WHERE :s = 1', (st: any) => st.all({ s: 1 })],
      ['SELECT 1 AS x WHERE $s = 1', (st: any) => st.run({ s: 1 })],
    ] as const) {
      assertThrows(() => goi(conn.prepare(sql)), /tham số đặt tên/, `Phải chặn tham số đặt tên: ${sql}`);
    }
    const r = conn.prepare('SELECT ?1 AS a, ?1 AS b, ?2 AS c').get(7, 'x') as any;
    assert(r.a === 7 && r.b === 7 && r.c === 'x', `Tham số đánh số vẫn chạy: ${JSON.stringify(r)}`);
  });

  const xtkMod: any = await import('../platform/xoaTaiKhoan.ts');
  check('XOA-b · Câu đếm dấu vết tài khoản chia nhóm ≤ 20 vế UNION ALL (Turso từ chối câu gộp quá ~50 vế) và vẫn phủ đủ mọi cột', () => {
    const ve = xtkMod.CAU_DAU_VET.map((c: string) => c.split('UNION ALL').length);
    assert(ve.every((n: number) => n <= xtkMod.VE_TOI_DA_MOT_CAU), `Có câu quá ${xtkMod.VE_TOI_DA_MOT_CAU} vế: ${ve.join(', ')}`);
    assert(ve.length >= 2 && ve.reduce((a: number, b: number) => a + b, 0) >= 40, `Số vế lạ (${ve.join('+')}) — mất cột dấu vết?`);
  });

  // ---- các task sau thêm phép kiểm NGAY TRÊN dòng này ----

  may.close();
  /* Dọn: không để lại lần thử nào cho file khác (bảng chưa có thì bỏ qua — chỉ xảy ra ở bước đỏ của Task 1). */
  try { conn.prepare('DELETE FROM auth_attempts').run(); } catch { /* bảng chưa có */ }
}
