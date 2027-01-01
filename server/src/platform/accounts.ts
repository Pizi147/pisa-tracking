import crypto from 'node:crypto';
import { DS_JSON, db, tx } from '../db.ts';
import { demoToday } from '../demoConfig.ts';
import { cauHinhThu } from '../moiTruong.ts';
import { VAI_LEAD_TVV, ENTRY_SKILLS, PERMISSIONS, duocCapRieng, lyDoCamCapRieng, roleLabel, type XemChuyen, ROLE_LABEL, VAI_CN_TUY_CHON, VAI_DANG_KY, docSoDienThoai } from '../../../shared/domain/index.ts';
import { HttpError, badRequest, chuTuDo, conflict, forbidden, loi, notFound, nowIso, padCode } from '../util.ts';
import { laNgonNgu } from '../../../shared/i18n/index.ts';
import { COT_PRINCIPAL, laGvSpeaking, principalTuDong, require_, type Principal } from '../permissions.ts';
import { writeAudit } from './audit.ts';
import { boOKhongDoi } from './oVuaDoi.ts';
import { dungMa, guiMa, kiemMa, thuMa } from './maXacNhan.ts';
import { daXacNhan, voiXacNhan } from './nguCanhRequest.ts';
import { lopSeThieu, xemViecKhiXoa } from './viecKhiXoa.ts';
import type { ChonNghi } from './xoaTaiKhoan.ts';
import { apChia, traChia, xemChuyen, type DaChia } from './chiaNghi.ts';
import { CHUA_CHIA, gomTinChuyen, mocTin, thuTinChuyen } from './tinNghi.ts';
import { baoLopMatGv, goBaoLopCoLaiGv, goBaoLopMatGv } from '../classes/lienPhongBan.ts';
import { goTinVeBaoPh, veLeadBaoPh, veLeadMoi, viecBaoPhTheoLuat } from '../yThuc/baoPhTvv.ts';
import { KHONG_TVV_SQL } from '../worklist/nguoiNhan.ts';
import { VAI_THEO_DOI, donGiaoHetHieuLuc, theoDoiVaiBaoPh } from '../worklist/giaoViec.ts';
import { HOAN_TAC_PHUT_NGUOI_NGHI, chuyenViecNguoiNghi, mucViecGiao, traLaiViecNguoiNghi, veLaiNguoiCu, type KqChuyen, type MucChuyen } from '../cases/owner.ts';
import { duocSuaKyNang } from '../giaoVien/phamVi.ts';

/**
 * TÀI KHOẢN VÀ ĐĂNG NHẬP — mục 7.1 đến 7.3.
 *
 * Owner chọn "phương án đăng nhập thật" (Q7): email + mật khẩu, mật khẩu lưu dạng băm.
 * Đợt 15 (N361, N368): đăng ký và quên mật khẩu xác nhận bằng mã 6 số gửi tới email (`maXacNhan.ts`), đúng mã là vào ngay,
 * không ai phải duyệt. Quản trị vẫn đặt lại mật khẩu hộ được.
 */

/** Tài khoản Quản trị hệ thống mặc định, owner chỉ định đích danh. */
export const DEFAULT_ADMIN_EMAIL = 'dovutuanphong95.pisa@gmail.com';
/**
 * Mật khẩu ban đầu — CỐ TÌNH hiện rõ trong README và trên màn đăng nhập demo.
 *
 * Giấu nó đi trong một bản demo nội bộ chỉ tạo ra một câu hỏi phải nhắn tin mới trả lời
 * được. Đây không phải hệ thống thật, và owner đổi mật khẩu ngay sau lần đăng nhập đầu.
 */
export const DEFAULT_ADMIN_PASSWORD = 'pisa2026';

/**
 * ĐUÔI EMAIL BẮT BUỘC (mục 7.1), áp cho MỌI vai chứ không riêng giáo viên tự đăng ký.
 *
 * Một địa chỉ hợp lệ trông như `dung.pisa@gmail.com`: phần trước dấu chấm là tên, rồi `.pisa`
 * rồi `@gmail.com`. Kiểm ở cả máy chủ chứ không chỉ ở ô nhập: ô nhập là gợi ý cho người gõ,
 * máy chủ mới là chỗ luật có hiệu lực.
 */
export const EMAIL_SUFFIX = '.pisa@gmail.com';

export function normalizeEmail(raw: string): string {
  return String(raw ?? '').trim().toLowerCase();
}

export function checkEmail(raw: string): string {
  const email = normalizeEmail(raw);
  if (!email) throw badRequest('Nhập email.');
  if (!email.endsWith(EMAIL_SUFFIX)) {
    throw loi(400, 'Email của trung tâm phải có đuôi "{duoi}", ví dụ dung{duoi}.', { duoi: EMAIL_SUFFIX });
  }
  const local = email.slice(0, -EMAIL_SUFFIX.length);
  if (!local || !/^[a-z0-9._-]+$/.test(local)) {
    throw loi(400, 'Phần tên trước "{duoi}" chỉ dùng chữ thường, số, dấu chấm, gạch ngang.', { duoi: EMAIL_SUFFIX });
  }
  return email;
}

/* ------------------------------------------------------------------ mật khẩu */

/**
 * Băm scrypt, muối riêng từng người.
 *
 * Không dùng một hàm băm nhanh (sha256) dù bản demo không có dữ liệu thật: cách lưu mật khẩu
 * là thứ người ta sao chép sang bản thật mà không đọc lại, nên nó phải đúng ngay từ đây.
 */
export function hashPassword(password: string, salt?: string): { hash: string; salt: string } {
  const s = salt ?? crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, s, 64).toString('hex');
  return { hash, salt: s };
}

export function checkPassword(raw: string): string {
  const pw = String(raw ?? '');
  if (pw.length < 6) throw badRequest('Mật khẩu cần ít nhất 6 ký tự.');
  return pw;
}

export function verifyPassword(password: string, hash: string | null, salt: string | null): boolean {
  if (!hash || !salt) return false;
  const got = Buffer.from(hashPassword(password, salt).hash, 'hex');
  const want = Buffer.from(hash, 'hex');
  return got.length === want.length && crypto.timingSafeEqual(got, want);
}

/* ------------------------------------------------------------------ đăng nhập */

export type LoginResult = { userId: number; fullName: string };

/**
 * Đăng nhập. Sai email hay sai mật khẩu đều trả về CÙNG một câu.
 *
 * Nói "email này không tồn tại" là nói cho người ngoài biết địa chỉ nào có thật trong hệ
 * thống — một nửa công việc của người đang dò. Câu trả lời chung không giúp họ thu hẹp gì.
 *
 * Tài khoản CHỜ DUYỆT thì khác: người đó biết rõ mình vừa đăng ký, nên nói thẳng trạng thái
 * là giúp họ chứ không lộ gì thêm.
 */
export function login(email: string, password: string): LoginResult {
  const conn = db();
  const e = normalizeEmail(email);
  const user = conn.prepare('SELECT * FROM users WHERE email = ?').get(e) as any;
  const ok = user && verifyPassword(String(password ?? ''), user.password_hash, user.password_salt);
  if (!ok) throw badRequest('Email hoặc mật khẩu không đúng.');
  if (user.approval_state === 'pending') {
    throw forbidden('Tài khoản đang chờ Quản trị hệ thống duyệt. Bạn sẽ vào được ngay sau khi được duyệt.');
  }
  if (user.approval_state === 'declined') {
    throw forbidden(`Đăng ký không được duyệt${user.decline_reason ? `: ${user.decline_reason}` : '.'}`);
  }
  if (user.status !== 'active') throw forbidden('Tài khoản đã bị khoá.');
  return { userId: user.id, fullName: user.full_name };
}

/* ------------------------------------------------------------------ tự đăng ký */

function nextUserCode(conn: any): string {
  const row = conn.prepare('SELECT COUNT(*) AS n FROM users').get() as any;
  for (let i = row.n + 1; ; i += 1) {
    const code = padCode('NV', i, 3);
    if (!conn.prepare('SELECT 1 FROM users WHERE code = ?').get(code)) return code;
  }
}

/** SĐT tài khoản: cùng hàm với SĐT học viên và ô ở form đăng ký; trống → null. Câu lỗi không lặp lại chữ đã gõ. */
function docSdt(v: unknown): string | null {
  const d = docSoDienThoai(v);
  if (d.loi) throw badRequest(`Điện thoại: ${d.loi}.`);
  return d.sdt;
}

type FormDangKy = {
  email: string; password: string; fullName: string; phone?: string | null; branches?: string[]; skills?: string[]; role?: unknown;
};

/**
 * Kiểm form đăng ký — cả lúc xin mã lẫn lúc gửi mã. Đường chưa đăng nhập nên mọi ô có kiểu và trần.
 * `cu`: đơn cũ còn chờ / bị từ chối cùng email (trước Đợt 15) → đăng ký lại dùng chính dòng đó.
 */
export function kiemDangKy(input: FormDangKy) {
  const conn = db();
  const email = checkEmail(input.email);
  const password = checkPassword(input.password);
  const fullName = chuTuDo(input.fullName, 'Họ tên', 100) ?? '';   // PR-Dọn (Q4, quét #23)
  if (!fullName) throw badRequest('Nhập họ tên.');
  const phone = docSdt(input.phone);
  /* OV-13e: danh sách trắng — Quản trị, GĐCN, Lead, vai lạ → 400. Form cũ không gửi vai = GV. */
  const role = input.role ?? 'teacher';
  if (!(VAI_DANG_KY as readonly unknown[]).includes(role)) throw badRequest('Vai đăng ký không hợp lệ.');
  const vai = role as (typeof VAI_DANG_KY)[number];
  const codes = [...new Set((input.branches ?? []).map((c) => String(c).trim().toUpperCase()).filter(Boolean))];
  const known = new Set((conn.prepare('SELECT code FROM branches').all() as any[]).map((b) => b.code));
  for (const c of codes) if (!known.has(c)) throw badRequest(`Không có chi nhánh mã "${c}".`);
  if (!codes.length && !VAI_CN_TUY_CHON.includes(vai)) throw badRequest('Chọn ít nhất một chi nhánh bạn đang hoạt động.');

  const cu = conn.prepare('SELECT id, approval_state, status FROM users WHERE email = ?').get(email) as { id: number; approval_state: string | null; status: string } | undefined;
  if (cu ? cu.status !== 'active' : emailDaXoa(email)) throw conflict('Email này đã bị khoá. Liên hệ Quản trị.');
  if (cu && cu.approval_state !== 'pending' && cu.approval_state !== 'declined') throw conflict('Email này đã có tài khoản.', { code: 'EMAIL_DA_CO' });
  return { email, password, fullName, phone, vai, codes, skills: vai === 'teacher' ? input.skills ?? [] : [], cu };
}

/** Xoá mềm đổi email thành `da-xoa-…` (`xoaTaiKhoan.ts`), email cũ chỉ còn trong nhật ký xoá. Chỉ hỏi khi không tài khoản nào đang dùng email này. */
const emailDaXoa = (email: string) => !!db().prepare(
  `SELECT 1 FROM users u JOIN audit_logs a ON a.entity_type = 'users' AND a.entity_id = u.id AND a.action = 'user.delete'
    WHERE u.status = 'deleted' AND lower(json_extract(a.before_json, '$.email')) = ? LIMIT 1`,
).get(email);

/** Đăng ký, bước 1: form đúng thì gửi mã. Không lưu gì của form. */
export const guiMaDangKy = (input: FormDangKy) => guiMa('dang_ky', kiemDangKy(input).email);

/**
 * TỰ ĐĂNG KÝ (mục 7.1; Đợt 15, N361 + N368 ①): đúng mã gửi tới email là có tài khoản, đủ vai và chi nhánh đã khai, không qua bước duyệt.
 * Quản trị sửa vai, khoá, xoá ở trang Tài khoản.
 */
export function register(input: FormDangKy & { ma?: unknown }): LoginResult {
  const f = kiemDangKy(input);
  const dau = thuMa('dang_ky', f.email, input.ma);
  const conn = db();
  const { hash, salt } = hashPassword(f.password);
  return tx(() => {
    dungMa('dang_ky', f.email, dau);
    const luc = nowIso();
    let userId = f.cu?.id;
    if (userId) {
      conn.prepare(
        `UPDATE users SET full_name = ?, title = ?, phone = ?, password_hash = ?, password_salt = ?, approval_state = 'approved', approved_by = NULL, approved_at = ?,
                          decline_reason = NULL, requested_role = ?, requested_branches = ?, requested_note = NULL WHERE id = ?`,
      ).run(f.fullName, ROLE_LABEL[f.vai], f.phone, hash, salt, luc, f.vai, JSON.stringify(f.codes), userId);
    } else {
      userId = Number(conn.prepare(
        `INSERT INTO users (code, full_name, email, title, phone, password_hash, password_salt,
                            approval_state, approved_at, requested_role, requested_branches, status, created_at)
         VALUES (?,?,?,?,?,?,?, 'approved', ?,?,?, 'active', ?)`,
      ).run(nextUserCode(conn), f.fullName, f.email, ROLE_LABEL[f.vai], f.phone, hash, salt, luc, f.vai, JSON.stringify(f.codes), luc).lastInsertRowid);
    }
    capVaiDangKy(conn, userId, f.vai, f.codes);
    setSkills(conn, userId, f.skills);
    writeAudit({
      actorUserId: userId, action: 'user_registered', entityType: 'users', entityId: userId, entityLabel: f.fullName,
      after: { roles: [{ role: f.vai, branches: f.codes }] },
    });
    return { userId, fullName: f.fullName };
  });
}

/** Phần chung của đăng ký bằng mã và duyệt đơn cũ. TD-HEAD-CX: thành Head / CX chi nhánh → theo dõi Trao đổi với PH về vi phạm đang mở của chi nhánh. */
function capVaiDangKy(conn: any, userId: number, role: string, codes: string[]) {
  grantRole(conn, userId, role, codes);
  if (VAI_THEO_DOI.has(role)) theoDoiVaiBaoPh({ userId });
  if (role === VAI_LEAD_TVV) veLeadMoi(userId, null);
}

/** MH1: kỹ năng "phụ trách được" chỉ là 5 ô nhập L · R · W1 · W2 · S. Tên môn lớp thường (G+V, P…) là của Ô LỚP, không của người. */
const ALL_SKILLS = [...ENTRY_SKILLS] as string[];
const DOI_MA_CU: Record<string, string[]> = {
  writing: ['writing1', 'writing2'], prep_writing: ['writing1', 'writing2'], pronunciation: ['speaking'],
};

/**
 * SỔ NGHĨA VỤ (spec 1.2 c): ghi lịch sử kỹ năng khi đổi — bỏ → đóng dòng đang mở (`den` = ngày; chưa có lịch sử → dòng từ trước tới ngày); thêm → dòng mới từ ngày.
 * S chéo chưa ai nhận tính cho GV có S TẠI NGÀY HẠN (`demNghiaVu.nhomS`).
 */
export function ghiLichSuKyNang(conn: any, userId: number, cu: readonly string[], moi: readonly string[], ngay = demoToday()): void {
  for (const k of cu.filter((x) => !moi.includes(x))) {
    if (!conn.prepare('UPDATE user_skill_lich_su SET den = ? WHERE user_id = ? AND skill = ? AND den IS NULL').run(ngay, userId, k).changes) {
      conn.prepare(`INSERT INTO user_skill_lich_su (user_id, skill, tu, den) VALUES (?, ?, '2000-01-01', ?)`).run(userId, k, ngay);
    }
  }
  for (const k of moi.filter((x) => !cu.includes(x))) conn.prepare('INSERT INTO user_skill_lich_su (user_id, skill, tu) VALUES (?, ?, ?)').run(userId, k, ngay);
}

/* Form cũ còn mở trên máy GV có thể gửi mã lớp thường cũ → đổi đúng như migrate PR-MON (không bỏ im lặng):
   `writing`/`prep_writing` → W1 + W2, `pronunciation` → S. */
function chuanKyNang(skills: readonly unknown[]): string[] {
  const doi = skills.flatMap((s) => DOI_MA_CU[String(s)] ?? [String(s)]);
  return [...new Set(doi)].filter((s) => ALL_SKILLS.includes(s));
}
const docKyNang = (conn: any, userId: number) => (conn.prepare('SELECT skill FROM user_skills WHERE user_id = ?').all(userId) as any[]).map((r) => r.skill as string);
const cungBo = (a: readonly string[], b: readonly string[]) => a.length === b.length && a.every((x) => b.includes(x));

/* N370 (chủ SP 23/12): chỉ vai Giáo viên có kỹ năng giảng dạy. Kỹ năng đã lưu của người bỏ vai GV để yên, thêm lại vai thì hiện lại. */
const loiKyNangKhongGv = () => badRequest('Chỉ Giáo viên có kỹ năng giảng dạy.');
const coVaiGv = (conn: any, userId: number) => !!conn.prepare(
  "SELECT 1 FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE ur.user_id = ? AND ur.status = 'active' AND r.key = 'teacher' LIMIT 1",
).get(userId);

function setSkills(conn: any, userId: number, skills: string[]) {
  const wanted = chuanKyNang(skills);
  ghiLichSuKyNang(conn, userId, docKyNang(conn, userId), wanted);
  conn.prepare('DELETE FROM user_skills WHERE user_id = ?').run(userId);
  for (const s of wanted) {
    conn.prepare('INSERT INTO user_skills (user_id, skill) VALUES (?,?)').run(userId, s);
  }
}

/** Hàng đợi chờ duyệt. Chỉ Quản trị hệ thống mở được. */
export function pendingQueue(p: Principal) {
  require_(p, PERMISSIONS.ADMIN_CONFIG, { anyScope: true }, 'Chỉ Quản trị hệ thống xem được hàng đợi duyệt.');
  const conn = db();
  return (conn
    .prepare(
      `SELECT id, code, full_name, email, phone, requested_role, requested_branches, requested_note, created_at
         FROM users WHERE approval_state = 'pending' ORDER BY created_at`,
    )
    .all() as any[]).map((u) => ({
      id: u.id, code: u.code, fullName: u.full_name, email: u.email, phone: u.phone, requestedRole: u.requested_role as string | null,
      branches: JSON.parse(u.requested_branches ?? '[]') as string[],
      note: u.requested_note, createdAt: u.created_at,
      skills: (conn.prepare('SELECT skill FROM user_skills WHERE user_id = ?').all(u.id) as any[]).map((r) => r.skill),
    }));
}

/**
 * DUYỆT một đăng ký. Người duyệt sửa được danh sách chi nhánh trước khi bấm duyệt (mục 7.1)
 * — đó là cả lý do có bước duyệt: người đăng ký khai theo ý mình, trung tâm mới là nơi quyết.
 * OV-11b (QT-4): nhận cả đăng ký đã "Không duyệt" — nút "Duyệt lại" ở Tài khoản, đường lui khi từ chối nhầm.
 */
export function approve(p: Principal, userId: number, o: {
  role?: string; branches?: string[];
}) {
  require_(p, PERMISSIONS.ADMIN_CONFIG, { anyScope: true }, 'Chỉ Quản trị hệ thống duyệt được tài khoản.');
  const conn = db();
  const user = conn.prepare("SELECT * FROM users WHERE id = ? AND approval_state IN ('pending', 'declined') AND status = 'active'").get(userId) as any;
  if (!user) throw notFound('Không tìm thấy đăng ký nào đang chờ duyệt.');
  const [{ role, branches: codes }] = chuanVai([{ role: o.role ?? user.requested_role ?? 'teacher', branches: o.branches ?? JSON.parse(user.requested_branches ?? '[]') }]);

  return tx(() => {
    capVaiDangKy(conn, userId, role, codes);
    conn
      .prepare(
        `UPDATE users SET approval_state = 'approved', approved_by = ?, approved_at = ?,
                          requested_branches = ?, decline_reason = NULL,
                          title = CASE WHEN title IS ? THEN ? ELSE title END WHERE id = ?`,
      )
      /* OV-13e: QT đổi vai lúc duyệt → chức danh theo vai được cấp (chỉ khi chức danh vẫn là chữ đăng ký tự ghi). */
      .run(p.userId, nowIso(), JSON.stringify(codes), user.requested_role ? roleLabel(user.requested_role) : null, roleLabel(role), userId);
    writeAudit({
      actorUserId: p.userId, action: 'user_approved', entityType: 'users', entityId: userId,
      entityLabel: user.full_name, after: { note: `Vai ${role} · ${codes.join(', ')}` },
    });
    return { ok: true };
  });
}

export function decline(p: Principal, userId: number, reason: string) {
  require_(p, PERMISSIONS.ADMIN_CONFIG, { anyScope: true }, 'Chỉ Quản trị hệ thống từ chối được đăng ký.');
  const r = String(reason ?? '').trim();
  if (!r) throw badRequest('Ghi lý do không duyệt — người đăng ký cần biết vì sao.');
  const conn = db();
  const user = conn.prepare("SELECT * FROM users WHERE id = ? AND approval_state = 'pending'").get(userId) as any;
  if (!user) throw notFound('Không tìm thấy đăng ký nào đang chờ duyệt.');
  conn.prepare("UPDATE users SET approval_state = 'declined', decline_reason = ?, approved_by = ?, approved_at = ? WHERE id = ?")
    .run(r, p.userId, nowIso(), userId);
  writeAudit({
    actorUserId: p.userId, action: 'user_declined', entityType: 'users', entityId: userId,
    entityLabel: user.full_name, after: { note: r },
  });
  return { ok: true };
}

/* ------------------------------------------------------------------ tạo và cấp vai */

/** Vai không cần chi nhánh: Quản trị luôn toàn hệ thống; CX (PR-OV2a), BPXL (N57) bỏ trống chi nhánh = toàn hệ thống. */
const VAI_TOAN_HE_THONG = ['system_admin', ...VAI_CN_TUY_CHON];

/**
 * OV-11b: kiểm danh sách vai gửi lên (createAccount / setRoles / approve) — mảng đối tượng `{ role, branches: string[] }`, sai dạng → 400
 * (không 500); mã chi nhánh viết hoa. QT-1: vai khác Quản trị / CX mà chưa chọn chi nhánh → 400, không bỏ im lặng.
 */
export function chuanVai(raw: unknown): { role: string; branches: string[] }[] {
  if (!Array.isArray(raw)) throw badRequest('Danh sách vai không hợp lệ.');
  return raw.map((r: any) => {
    if (!r || typeof r !== 'object' || typeof r.role !== 'string' || !r.role.trim()) throw badRequest('Vai không hợp lệ.');
    const role = r.role.trim();
    const b = r.branches ?? [];
    if (!Array.isArray(b) || b.some((c: unknown) => typeof c !== 'string')) throw badRequest(`Chi nhánh của vai ${roleLabel(role)}: cần danh sách mã.`);
    const branches = b.map((c: string) => c.trim().toUpperCase()).filter(Boolean);
    if (!VAI_TOAN_HE_THONG.includes(role) && !branches.length) throw badRequest(`Chọn chi nhánh cho vai ${roleLabel(role)}.`);
    return { role, branches };
  });
}

function grantRole(conn: any, userId: number, roleKey: string, branchCodes: string[]) {
  /* PR-OV2a: vai đã bỏ (`branch_admin`) chỉ để đọc lịch sử — không giao mới. */
  const role = conn.prepare("SELECT id FROM roles WHERE key = ? AND status = 'active'").get(roleKey) as any;
  if (!role) throw badRequest(`Không có vai trò "${roleKey}".`);
  /*
   * Vai TOÀN HỆ THỐNG mang `branch_id` để trống, đúng quy ước của `user_roles`. Quản trị hệ
   * thống là vai duy nhất như vậy: gắn nó vào một chi nhánh thì nó không còn là toàn quyền.
   */
  /* PR-OV2a: CX không chọn chi nhánh = toàn hệ thống (mặc định của vai này); chọn chi nhánh thì theo chi nhánh như vai khác. */
  if (roleKey === 'system_admin' || (VAI_CN_TUY_CHON.includes(roleKey) && !branchCodes.length)) {
    if (!conn.prepare("SELECT 1 FROM user_roles WHERE user_id=? AND role_id=? AND branch_id IS NULL AND status='active'")
      .get(userId, role.id)) {
      conn.prepare("INSERT INTO user_roles (user_id, role_id, branch_id, status, created_at) VALUES (?,?,NULL,'active',?)")
        .run(userId, role.id, nowIso());
    }
    return;
  }
  for (const code of branchCodes) {
    const b = conn.prepare('SELECT id FROM branches WHERE code = ?').get(code) as any;
    if (!b) throw badRequest(`Không có chi nhánh mã "${code}".`);
    const had = conn
      .prepare("SELECT 1 FROM user_roles WHERE user_id=? AND role_id=? AND branch_id=? AND status='active'")
      .get(userId, role.id, b.id);
    if (!had) {
      conn.prepare("INSERT INTO user_roles (user_id, role_id, branch_id, status, created_at) VALUES (?,?,?,'active',?)")
        .run(userId, role.id, b.id, nowIso());
    }
  }
}

/**
 * TẠO TÀI KHOẢN (mục 7.1). Một người có thể mang NHIỀU VAI ở NHIỀU CHI NHÁNH:
 *
 *   Quản lý   nhiều chi nhánh, ĐƯỢC giảng dạy
 *   Admin CN  nhiều chi nhánh, KHÔNG giảng dạy
 *   GV        nhiều chi nhánh, có thể kiêm vai Quản lý
 *
 * Nên tham số là một DANH SÁCH vai kèm chi nhánh, không phải một ô chọn vai duy nhất.
 */
export function createAccount(p: Principal, input: {
  email: string; password: string; fullName: string; title?: string | null; phone?: string | null;
  roles: { role: string; branches: string[] }[];
  skills?: string[];
}) {
  require_(p, PERMISSIONS.ADMIN_CONFIG, { anyScope: true }, 'Chỉ Quản trị hệ thống tạo được tài khoản.');
  const conn = db();
  const email = checkEmail(input.email);
  const password = checkPassword(input.password);
  const fullName = chuTuDo(input.fullName, 'Họ tên', 100) ?? '';   // PR-Dọn (Q4, quét #23)
  if (!fullName) throw badRequest('Nhập họ tên.');
  const phone = docSdt(input.phone);
  if (conn.prepare('SELECT 1 FROM users WHERE email = ?').get(email)) {
    throw conflict('Email này đã có tài khoản.');   // OV-11b (QT-10a): 409 như Sửa thông tin — web hiện dưới ô Email
  }
  const roles = chuanVai(input.roles);
  if (!roles.length) throw badRequest('Cấp ít nhất một vai trò.');

  return tx(() => {
    const { hash, salt } = hashPassword(password);
    const info = conn
      .prepare(
        `INSERT INTO users (code, full_name, email, title, phone, password_hash, password_salt,
                            approval_state, status, created_at)
         VALUES (?,?,?,?,?,?,?, 'approved', 'active', ?)`,
      )
      .run(nextUserCode(conn), fullName, email, input.title ?? null, phone, hash, salt, nowIso());
    const userId = Number(info.lastInsertRowid);
    for (const r of roles) grantRole(conn, userId, r.role, r.branches);
    if (roles.some((r) => VAI_THEO_DOI.has(r.role))) theoDoiVaiBaoPh({ userId });   // TD-HEAD-CX
    if (roles.some((r) => r.role === VAI_LEAD_TVV)) veLeadMoi(userId, p.userId);
    if (input.skills?.length && !roles.some((r) => r.role === 'teacher')) throw loiKyNangKhongGv();
    setSkills(conn, userId, input.skills ?? []);
    writeAudit({
      actorUserId: p.userId, action: 'user_created', entityType: 'users', entityId: userId, entityLabel: fullName,
      after: { note: roles.map((r) => `${r.role}:${r.branches.join('/') || 'toàn hệ thống'}`).join(' · ') },
    });
    return { userId };
  });
}

/** Vai đứng lớp: hết các vai này ở một chi nhánh thì lớp ở đó mất GV. */
export const DUNG_LOP = new Set(['teacher', 'manager']);
const CAU_DOI_VAI = 'Đổi vai sẽ chuyển việc của người này: {hv} HV không còn TVV, {viec} việc, {n} Case / PA. Vẫn lưu?';
/** HV người này đang là TVV còn hiệu lực. */
const soHvTvv = (userId: number) => (db().prepare(`SELECT COUNT(*) n FROM students s WHERE s.consultant_user_id = ? AND (s.archived_at IS NULL OR s.status = 'inactive') AND NOT ${KHONG_TVV_SQL('s')}`).get(userId) as { n: number }).n;

/**
 * Cấp thêm hoặc thu hồi vai của một tài khoản đã có.
 * OV-11b: chưa duyệt → 400 (QT-4, trước đây báo "Đã lưu" mà người đó vẫn không vào được); không tự gỡ vai Quản trị của mình, không gỡ
 * Quản trị cuối cùng (QT-2 — như Xoá tài khoản, `xoaTaiKhoan.ts`); tập vai không đổi → không đóng / chèn, không ghi nhật ký (QT-3).
 */
export function setRoles(p: Principal, userId: number, roles: { role: string; branches: string[] }[], o: ChonNghi = {}) {
  require_(p, PERMISSIONS.ADMIN_CONFIG, { anyScope: true }, 'Chỉ Quản trị hệ thống đổi được vai trò.');
  const conn = db();
  const user = conn.prepare('SELECT * FROM users WHERE id = ?').get(userId) as any;
  if (!user) throw notFound('Không tìm thấy tài khoản.');
  if (user.status === 'deleted') throw badRequest('Tài khoản đã xoá — bấm Khôi phục ở Tài khoản › Đã xoá.');   // PR-XOA: xoá mềm là khoá hẳn
  if (user.approval_state === 'declined') throw badRequest('Chưa duyệt — bấm Duyệt lại.');
  if (user.approval_state !== 'approved') throw badRequest('Chưa duyệt — duyệt ở Đăng ký chờ duyệt.');
  roles = chuanVai(roles);
  const cu = conn.prepare(
    `SELECT r.key, b.code FROM user_roles ur JOIN roles r ON r.id = ur.role_id LEFT JOIN branches b ON b.id = ur.branch_id
      WHERE ur.user_id = ? AND ur.status = 'active'`,
  ).all(userId) as { key: string; code: string | null }[];
  if (cu.some((g) => g.key === 'system_admin') && !roles.some((r) => r.role === 'system_admin')) {
    if (userId === p.userId) throw badRequest('Không tự gỡ vai Quản trị hệ thống của chính mình.');
    const soQtKhac = (conn.prepare(
      `SELECT COUNT(DISTINCT u2.id) n FROM users u2 JOIN user_roles ur ON ur.user_id = u2.id JOIN roles r ON r.id = ur.role_id
        WHERE r.key = 'system_admin' AND ur.status = 'active' AND u2.status = 'active' AND u2.id != ?`,
    ).get(userId) as any).n;
    if (!soQtKhac) throw badRequest('Đây là Quản trị hệ thống cuối cùng.');
  }
  const khoa = (ds: string[]) => [...new Set(ds)].sort().join('|');
  const truoc = khoa(cu.map((g) => `${g.key}:${g.code ?? ''}`));
  const sau = khoa(roles.flatMap((r) => (r.role === 'system_admin' || !r.branches.length ? [`${r.role}:`] : r.branches.map((c) => `${r.role}:${c}`))));
  if (truoc === sau) return { ok: true };
  /*
   * KHÔNG XOÁ DÒNG CŨ, chỉ đóng lại. Điểm đã nhập và mọi bản ghi khác đều trỏ tới `user_id`;
   * xoá grant là xoá căn cứ để đọc lại "lúc đó ai được phép làm việc này".
   */
  /* N69 · E-4: gỡ HẾT vai = người nghỉ → việc về người theo luật; mất vai ở MỘT chi nhánh (không còn vai nào ở đó) → chỉ việc của em thuộc chi nhánh đó. Mất vai TOÀN HỆ THỐNG
     (vai không gắn chi nhánh) = mất mọi chi nhánh mà không còn vai nào. Cấp lại vai không tự trả (Hoàn tác trong 15 phút: `hoanTacDoiVai`). */
  const conVaiToanHeThong = roles.some((r) => r.role === 'system_admin' || !r.branches.length);
  const conMa = new Set(roles.flatMap((r) => r.branches));
  const daCoToanHeThong = cu.some((g) => !g.code);
  const mat = roles.length === 0 || conVaiToanHeThong ? []
    : [...new Set(daCoToanHeThong ? (conn.prepare('SELECT code FROM branches').all() as { code: string }[]).map((b) => b.code).filter((c) => !conMa.has(c))
      : cu.map((g) => g.code).filter((c): c is string => !!c && !conMa.has(c)))];
  /* rà #2689 (2): chi nhánh lần lưu này THÊM (trước không vai nào ở đó) — vai toàn hệ thống mới = mọi chi nhánh chưa có */
  const cuMa = new Set(cu.map((g) => g.code).filter((c): c is string => !!c));
  const them = !roles.length || daCoToanHeThong ? [] : conVaiToanHeThong ? null : [...conMa].filter((c) => !cuMa.has(c));
  const chiNhanhThem = (them === null ? (conn.prepare('SELECT id, code FROM branches').all() as { id: number; code: string }[]).filter((b) => !cuMa.has(b.code))
    : them.length ? (conn.prepare(`SELECT id FROM branches WHERE code IN (${them.map(() => '?').join(',')})`).all(...them) as { id: number }[]) : []).map((b) => b.id);
  const chiNhanhMat = mat.length ? (conn.prepare(`SELECT id, name FROM branches WHERE code IN (${mat.map(() => '?').join(',')})`).all(...mat) as { id: number; name: string }[]) : [];
  /* Đợt 76b (N581 câu 7): chi nhánh mà lần lưu này làm người đó hết vai đứng lớp (GV, Head). */
  const matGv = [...new Set(cu.filter((g) => DUNG_LOP.has(g.key) && g.code).map((g) => g.code!))].filter((c) => !roles.some((r) => DUNG_LOP.has(r.role) && r.branches.includes(c)));
  const coGv = [...new Set(roles.filter((r) => DUNG_LOP.has(r.role)).flatMap((r) => r.branches))].filter((c) => !cu.some((g) => DUNG_LOP.has(g.key) && g.code === c));
  const vaiTruoc = [...cu.reduce((m, g) => m.set(g.key, [...(m.get(g.key) ?? []), ...(g.code ? [g.code] : [])]), new Map<string, string[]>())].map(([role, branches]) => ({ role, branches }));
  const doi = (xem: XemChuyen | null = null) => {
    const moc = xem && mocTin(), da = o.chia ? apChia(p, userId, o.chia, o.baoDoi !== false, true, roles) : null;   // Đợt 77e: phần đã chọn người nhận ghi trước khi gỡ vai
    const viecPh = viecBaoPhTheoLuat(userId);   // đọc trước khi gỡ vai
    conn.prepare("UPDATE user_roles SET status = 'ended' WHERE user_id = ? AND status = 'active'").run(userId);
    for (const r of roles) grantRole(conn, userId, r.role, r.branches ?? []);
    const roi: NonNullable<Parameters<typeof donGiaoHetHieuLuc>[0]['roi']> = [];
    donGiaoHetHieuLuc({ userId, roi, veHead: !o.theoLop, nhan: o.chia?.viec }, p.userId);   // GV-1 (N58, 2): hết vai ở chi nhánh của việc được giao → việc về người theo luật (có lịch sử)
    /* Đợt 71k (N76b): việc Trao đổi với PH người này vừa thôi giữ → Lead TVV của chi nhánh, trước khi đồng bộ người theo dõi. */
    const lead = veLeadBaoPh([...viecPh, ...roi.filter((r) => r.loai === 'bao_ph').map((r) => r.id)], { id: userId, ten: user.full_name }, p.userId);
    if ([...cu.map((g) => g.key), ...roles.map((r) => r.role)].some((k) => VAI_THEO_DOI.has(k))) theoDoiVaiBaoPh({ userId });   // TD-HEAD-CX: thôi / thành Head · CX → dòng theo dõi chuyển theo; không có vai này cả trước lẫn sau → bỏ qua
    /* RA-2711 (rà #2290 (7)): TVV thôi / thêm vai TVV → người giữ Trao đổi với PH các em của họ đổi (TVV ↔ Lead TVV / Head) → đồng bộ lại theo dõi Head / CX của các em đó. */
    const hvTvv = cu.some((g) => g.key === 'consultant') || roles.some((r) => r.role === 'consultant')
      ? (conn.prepare('SELECT id FROM students WHERE consultant_user_id = ?').all(userId) as { id: number }[]).map((r) => r.id) : [];
    theoDoiVaiBaoPh({ studentIds: [...new Set([...hvTvv, ...lead.map((m) => m.sid!)])] });
    if (roles.some((r) => r.role === VAI_LEAD_TVV)) veLeadMoi(userId, p.userId);
    if (hvTvv.length && roles.some((r) => r.role === 'consultant')) goTinVeBaoPh();   // cấp lại vai TVV bằng tay
    let chuyen: KqChuyen | null = roles.length ? (chiNhanhMat.length ? chuyenViecNguoiNghi(userId, p.userId, undefined, { chiNhanhIds: chiNhanhMat.map((b) => b.id), theoLop: o.theoLop, phan: da?.phan }) : null) : chuyenViecNguoiNghi(userId, p.userId, undefined, { theoLop: o.theoLop, roi, phan: da?.phan });
    if (lead.length || roi.length) chuyen = { ...(chuyen ?? { soCase: 0, soPa: 0, soTinHieu: 0, soXuLy: 0, ds: [] }), ...(lead.length ? { soBaoPh: lead.length } : {}) };
    chuyen?.ds.push(...lead, ...mucViecGiao(roi));   // Đợt 63d: Hoàn tác đổi vai trả cả việc giao tay
    /* N140 PR-A2 (chủ SP 07/12): cấp lại vai → Case đang giữ / chờ nhận về lại người này. Rà #2689 (2): chỉ khi lần lưu THÊM vai ở chi nhánh trước đó không có,
       chỉ Case của HV ở các chi nhánh đó (lưu lại vai sẵn có không đụng dòng giữ). */
    if (chiNhanhThem.length) veLaiNguoiCu(userId, p.userId, undefined, { chiNhanhIds: chiNhanhThem });
    const doiGv = matGv.length && o.baoDoi !== false ? baoLopMatGv(p.userId, userId, (conn.prepare(`SELECT ta.id FROM teacher_assignments ta JOIN classes c ON c.id = ta.class_id JOIN branches b ON b.id = c.branch_id
        WHERE ta.user_id = ? AND ta.status = 'active' AND (ta.effective_to IS NULL OR ta.effective_to >= ?) AND b.code IN (${DS_JSON})`).all(userId, demoToday(), JSON.stringify(matGv)) as { id: number }[]).map((r) => r.id), da?.lo[0]) : [];
    goBaoLopCoLaiGv(userId, coGv, p.userId);
    const nhatKyId = writeAudit({
      actorUserId: p.userId, action: 'user_roles_set', entityType: 'users', entityId: userId,
      entityLabel: user.full_name,
      before: { roles: vaiTruoc },
      after: { note: roles.map((r) => `${r.role}:${(r.branches ?? []).join('/') || 'toàn hệ thống'}`).join(' · ') || 'gỡ hết vai', ...(chuyen ? { chuyen } : {}), ...(doiGv.length ? { doiGv } : {}), ...(da ? { chia: da } : {}) },
    });
    if (xem && moc) gomTinChuyen(xem, o.chia ?? CHUA_CHIA, moc, nhatKyId);
    return { ok: true, nhatKyId, chuyen, ...(da ? { dem: da.dem } : {}) };   // E-5: web báo số đã chuyển · E-4: `nhatKyId` cho Hoàn tác
  };
  /* Đợt 71k (L2-L04): có vai ở một chi nhánh bị gỡ mà HV mất TVV hoặc việc đổi người → hỏi trước, kèm đúng bảng "việc này sang ai" của hộp Xoá (N565); chưa đồng ý thì chưa ghi gì. */
  const vaiSau = new Set(sau.split('|')), matVai = cu.some((g) => !vaiSau.has(`${g.key}:${g.code ?? ''}`) && !vaiSau.has(`${g.key}:`));
  if (matVai && !o.chia && !daXacNhan(CAU_DOI_VAI)) {   // Đợt 77e: có `chia` = đã xem hộp chuyển, không xem trước lần nữa
    const hvTruoc = soHvTvv(userId);
    let hv = 0;
    const xem = xemViecKhiXoa(p, userId, true, () => { const kq = doi(); hv = hvTruoc - soHvTvv(userId); return kq; }, { hetVai: !roles.length });
    if (hv || xem.tong || xem.casePa.length) {
      const n = xem.casePa.reduce((a, x) => a + x.so, 0);
      throw loi(409, CAU_DOI_VAI, { hv, viec: xem.tong, n }, { canXacNhan: true, ma: CAU_DOI_VAI, nut: 'Vẫn lưu', viec: { hv, ...xem, lopMat: matGv.length > 0 && !!conn.prepare(`SELECT 1 FROM branches WHERE id IN (${DS_JSON}) AND code IN (${DS_JSON})`).get(JSON.stringify(lopSeThieu(userId).map((l) => l.cn)), JSON.stringify(matGv)) } });
    }
  }
  return tx(() => doi(matVai ? xemChuyen(p, userId, { cua: 'vai', roles }) : null));   // Đợt 79c: mỗi người nhận một tin
}

/**
 * E-4 (rà sâu): HOÀN TÁC đổi vai — chỉ CHÍNH người đổi, trong `HOAN_TAC_PHUT_NGUOI_NGHI` phút, một lần. Đọc ĐÚNG nhật ký `user_roles_set` (vai trước + việc đã chuyển — không tin web gửi):
 * cấp lại vai cũ rồi trả các việc đã chuyển mà chưa ai sửa tiếp (cùng `traLaiViecNguoiNghi` của Khôi phục tài khoản, E-7).
 */
export function hoanTacDoiVai(p: Principal, userId: number, nhatKyId: unknown): { ok: true; traLai: number; giu: number; giuHv: number; giuLop: string[]; cau: string[]; nhatKyIdMoi: number | null; chuyenMoi: ReturnType<typeof chuyenViecNguoiNghi> | null } {
  require_(p, PERMISSIONS.ADMIN_CONFIG, { anyScope: true }, 'Chỉ Quản trị hệ thống đổi được vai trò.');
  const id = Number(nhatKyId);
  if (!Number.isInteger(id) || id <= 0) throw badRequest('Không tìm thấy lần đổi vai để hoàn tác.');
  const conn = db();
  const nk = conn.prepare("SELECT actor_user_id, before_json, after_json, created_at FROM audit_logs WHERE id = ? AND action = 'user_roles_set' AND entity_id = ?").get(id, userId) as any;
  if (!nk) throw notFound('Không tìm thấy lần đổi vai để hoàn tác.');
  if (nk.actor_user_id !== p.userId) throw forbidden('Chỉ người đổi vai hoàn tác được lần đổi này.');
  if (Date.now() - Date.parse(nk.created_at) > HOAN_TAC_PHUT_NGUOI_NGHI * 60_000) throw conflict(`Đã quá ${HOAN_TAC_PHUT_NGUOI_NGHI} phút — cấp lại vai ở Sửa tài khoản, việc đã chuyển đổi lại ở từng Case.`);
  const truoc = (JSON.parse(nk.before_json ?? '{}').roles ?? []) as { role: string; branches: string[] }[];
  const sau = JSON.parse(nk.after_json ?? '{}') as { chuyen?: { luc?: string; ds?: MucChuyen[] }; doiGv?: number[]; chia?: DaChia }, ds = sau.chuyen?.ds ?? [];
  return tx(() => {
    if (conn.prepare("SELECT 1 AS x FROM audit_logs WHERE entity_type = 'users' AND action = 'user_roles_hoan_tac' AND entity_id = ? AND json_extract(after_json, '$.nhatKyId') = ? LIMIT 1").get(userId, id)) throw badRequest('Lần đổi vai này đã hoàn tác rồi.');
    /* Vai đã đổi tiếp sau lần này (hoặc một Hoàn tác khác) → cấp lại vai cũ sẽ ghi đè lần đổi mới hơn. */
    if (conn.prepare("SELECT 1 AS x FROM audit_logs WHERE entity_type = 'users' AND action = 'user_roles_set' AND entity_id = ? AND id > ? LIMIT 1").get(userId, id)) throw conflict('Vai đã đổi tiếp — sửa ở Sửa tài khoản');
    /* Cấp lại vai cũ có thể tự nó chuyển việc (vd lần đổi đó đã THÊM chi nhánh) — Quản trị đã bấm Hoàn tác nên không hỏi lại; trả `nhatKyIdMoi` + `chuyenMoi` để web nêu và cho Hoàn tác tiếp. */
    const moc = mocTin(), lai = voiXacNhan(() => setRoles(p, userId, truoc)) as { nhatKyId?: number; chuyen?: ReturnType<typeof chuyenViecNguoiNghi> };
    const r = traLaiViecNguoiNghi(userId, p.userId, ds);
    goBaoLopMatGv(sau.doiGv, p.userId);
    const c = sau.chia ? traChia(p, userId, sau.chia) : null, giuLai = { giuHv: c?.giuHv ?? 0, giuLop: c?.giuLop ?? [], cau: c?.cau ?? [] };   // Đợt 77e: HV, lớp đã đổi tiếp nên giữ, web báo
    goTinVeBaoPh();
    thuTinChuyen(p.userId, { id: userId, ten: (conn.prepare('SELECT full_name AS ten FROM users WHERE id = ?').get(userId) as { ten: string }).ten }, id, moc, sau.chuyen?.luc ?? ds[0]?.luc, sau.chia);
    writeAudit({ actorUserId: p.userId, action: 'user_roles_hoan_tac', entityType: 'users', entityId: userId, after: { nhatKyId: id, ...r, ...giuLai } });
    return { ok: true as const, ...r, ...giuLai, nhatKyIdMoi: lai.chuyen ? lai.nhatKyId ?? null : null, chuyenMoi: lai.chuyen ?? null };
  });
}

/** RA-2511: đổi / đặt lại mật khẩu → mọi phiên đăng nhập khác của tài khoản hết hiệu lực (máy bị lộ mật khẩu cũ không còn vào được); giữ phiên đang bấm. */
function huyPhienKhac(userId: number, giuPhien?: string) {
  db().prepare('DELETE FROM demo_sessions WHERE user_id = ? AND token != ?').run(userId, giuPhien ?? '');
}

/**
 * QUÊN MẬT KHẨU (Đợt 15, N361): mã gửi tới email của tài khoản đang dùng → đặt mật khẩu mới. Đơn cũ chưa duyệt / bị từ chối coi như chưa có
 * tài khoản: web mời đăng ký lại. Nói thẳng email chưa có tài khoản vì màn Đăng ký vốn đã nói; giấu chỉ làm người gõ nhầm chờ thư không tới.
 */
function nguoiQuenMk(rawEmail: string): { id: number; email: string; full_name: string } {
  const email = normalizeEmail(rawEmail);
  const u = db().prepare('SELECT id, email, full_name, approval_state, status FROM users WHERE email = ?').get(email) as any;
  if (u ? u.status !== 'active' : emailDaXoa(email)) throw forbidden('Tài khoản đã bị khoá. Liên hệ Quản trị.');
  if (!u || u.approval_state === 'pending' || u.approval_state === 'declined') throw new HttpError(404, 'Chưa có tài khoản dùng email này.', { code: 'CHUA_CO_TK' });
  return u;
}

export const guiMaQuenMk = async (email: string) => guiMa('quen_mk', nguoiQuenMk(email).email);

/** Bước giữa: mã đúng thì web mở ô mật khẩu mới. Mã chưa dùng, bước cuối thử lại từ đầu. */
export const kiemMaQuenMk = (email: string, ma: unknown) => kiemMa('quen_mk', normalizeEmail(email), ma);

/** Bước cuối: đổi mật khẩu, đăng xuất MỌI máy. Mật khẩu mới kiểm trước khi thử mã — gõ ngắn quá thì không mất lượt thử. */
export function datMatKhauMoi(rawEmail: string, ma: unknown, password: string): LoginResult {
  const u = nguoiQuenMk(rawEmail);
  const { hash, salt } = hashPassword(checkPassword(password));
  const dau = thuMa('quen_mk', u.email, ma);
  return tx(() => {
    dungMa('quen_mk', u.email, dau);
    db().prepare('UPDATE users SET password_hash = ?, password_salt = ? WHERE id = ?').run(hash, salt, u.id);
    huyPhienKhac(u.id);
    writeAudit({ actorUserId: u.id, action: 'password_reset', entityType: 'users', entityId: u.id, entityLabel: u.full_name });
    return { userId: u.id, fullName: u.full_name };
  });
}

/** Quản trị đặt lại mật khẩu hộ. */
export function resetPassword(p: Principal, userId: number, password: string, giuPhien?: string) {
  require_(p, PERMISSIONS.ADMIN_CONFIG, { anyScope: true }, 'Chỉ Quản trị hệ thống đặt lại được mật khẩu.');
  const conn = db();
  const user = conn.prepare('SELECT * FROM users WHERE id = ?').get(userId) as any;
  if (!user) throw notFound('Không tìm thấy tài khoản.');
  if (user.status === 'deleted') throw badRequest('Tài khoản đã xoá — bấm Khôi phục ở Tài khoản › Đã xoá.');   // PR-XOA: xoá mềm là khoá hẳn
  const { hash, salt } = hashPassword(checkPassword(password));
  conn.prepare('UPDATE users SET password_hash = ?, password_salt = ? WHERE id = ?').run(hash, salt, userId);
  huyPhienKhac(userId, giuPhien);
  writeAudit({
    actorUserId: p.userId, action: 'password_reset', entityType: 'users', entityId: userId, entityLabel: user.full_name,
  });
  return { ok: true };
}

/** Email khác (email phụ): không bắt đuôi `.pisa@gmail.com` — để liên lạc, không đăng nhập. Bỏ trùng và bỏ email đăng nhập. */
function emailKhac(raw: unknown[], emailDangNhap: string | null): string[] {
  const list = [...new Set(raw.map((x) => normalizeEmail(String(x ?? ''))).filter(Boolean))].filter((e) => e !== emailDangNhap);
  if (list.length > 20) throw badRequest('Tối đa 20 email khác.');
  for (const e of list) {
    if (e.length > 200 || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e)) throw badRequest(`"${e.slice(0, 60)}" không giống một địa chỉ email.`);
  }
  return list;
}

function ghiEmailKhac(conn: any, userId: number, list: string[]) {
  conn.prepare('DELETE FROM user_emails WHERE user_id = ?').run(userId);
  for (const e of list) conn.prepare('INSERT INTO user_emails (user_id, email, created_at) VALUES (?,?,?)').run(userId, e, nowIso());
}

/**
 * QUẢN TRỊ SỬA THÔNG TIN MỘT TÀI KHOẢN (chủ sản phẩm 07/10): họ tên, email đăng nhập, điện thoại, chức danh, email khác.
 * Không đổi mật khẩu / vai / kỹ năng ở đây (đã có đường riêng). Trường không gửi thì giữ nguyên.
 *
 * Đổi email đăng nhập KHÔNG đăng xuất người đó: phiên (`demo_sessions`) gắn theo `user_id`, không theo email.
 * Lần đăng nhập sau phải dùng email mới — email cũ không còn khớp tài khoản nào.
 */
export function adminUpdateAccount(p: Principal, userId: number, input: {
  fullName?: unknown; email?: unknown; phone?: unknown; title?: unknown; extraEmails?: unknown; cu?: unknown;
}) {
  require_(p, PERMISSIONS.ADMIN_CONFIG, { anyScope: true }, 'Chỉ Quản trị hệ thống sửa được thông tin tài khoản khác.');
  const conn = db();
  const u = conn.prepare('SELECT * FROM users WHERE id = ?').get(userId) as any;
  if (!u) throw notFound('Không tìm thấy tài khoản.');
  if (u.status === 'deleted') throw badRequest('Tài khoản đã xoá — bấm Khôi phục ở Tài khoản › Đã xoá.');
  const phuCu = (conn.prepare('SELECT email FROM user_emails WHERE user_id = ? ORDER BY id').all(userId) as any[]).map((r) => r.email as string);
  const cu = { fullName: u.full_name, email: u.email, phone: u.phone, title: u.title, extraEmails: phuCu };
  input = boOKhongDoi(input, cu, TEN_O_TK, { ai: () => nguoiSuaTk(userId), chuan: chuanTk });   // ý 84
  const moi = { ...cu };
  /* Kiểm HẾT trước khi ghi — một ô sai thì không đụng gì. */
  if (input.fullName !== undefined) {
    const name = chuTuDo(input.fullName, 'Họ tên', 100);
    if (!name) throw badRequest('Họ tên không được để trống.');
    moi.fullName = name;
  }
  if (input.email !== undefined) {
    if (typeof input.email !== 'string') throw badRequest('Email: giá trị không hợp lệ — cần chữ.');
    moi.email = checkEmail(input.email);
    if (moi.email !== u.email && conn.prepare('SELECT 1 FROM users WHERE email = ? AND id <> ?').get(moi.email, userId)) {
      throw conflict(`Email ${moi.email} đã có tài khoản khác dùng.`);
    }
  }
  if (input.phone !== undefined && input.phone !== u.phone) moi.phone = docSdt(input.phone);   // số cũ sai gửi lại nguyên thì không chặn ô khác
  if (input.title !== undefined) moi.title = chuTuDo(input.title, 'Chức danh', 100);
  if (input.extraEmails !== undefined) {
    if (!Array.isArray(input.extraEmails)) throw badRequest('Email khác: cần danh sách.');
    moi.extraEmails = emailKhac(input.extraEmails, moi.email);
  } else {
    moi.extraEmails = phuCu.filter((e) => e !== moi.email);   // email đăng nhập mới từng là email phụ → bỏ khỏi email phụ
  }
  const doi = (Object.keys(cu) as (keyof typeof cu)[]).filter((k) => JSON.stringify(cu[k]) !== JSON.stringify(moi[k]));
  if (doi.length) {
    tx(() => {
      conn.prepare('UPDATE users SET full_name = ?, email = ?, phone = ?, title = ? WHERE id = ?')
        .run(moi.fullName, moi.email, moi.phone, moi.title, userId);
      if (doi.includes('extraEmails')) ghiEmailKhac(conn, userId, moi.extraEmails);
      writeAudit({
        actorUserId: p.userId, action: 'user_info_set', entityType: 'users', entityId: userId, entityLabel: moi.fullName,
        before: Object.fromEntries(doi.map((k) => [k, cu[k]])),
        after: { ...Object.fromEntries(doi.map((k) => [k, moi[k]])), note: doi.join(', ') },
      });
    });
  }
  return { id: userId, ...moi };
}

/** Ý 84: hai người cùng sửa thông tin một tài khoản (Quản trị, và chính người đó ở Hồ sơ cá nhân). Người tự sửa không ghi nhật ký nên có khi không rõ ai. */
const TEN_O_TK = { fullName: 'Họ tên', email: 'Email', phone: 'Điện thoại', title: 'Chức danh', extraEmails: 'Email khác', skills: 'Kỹ năng phụ trách được' };
const nguoiSuaTk = (userId: number) => (db().prepare(`SELECT u.full_name AS ten FROM audit_logs a JOIN users u ON u.id = a.actor_user_id
  WHERE a.entity_type = 'users' AND a.action = 'user_info_set' AND a.entity_id = ? ORDER BY a.id DESC LIMIT 1`).get(userId) as any)?.ten;
const chuanTk = (k: string, v: unknown) => (k === 'phone' ? docSdt(v) : k === 'email' ? checkEmail(v as string) : v);

/* ------------------------------------------------------------------ hồ sơ cá nhân */

export function myProfile(p: Principal) {
  const conn = db();
  const u = conn.prepare('SELECT * FROM users WHERE id = ?').get(p.userId) as any;
  return {
    id: u.id, code: u.code, fullName: u.full_name, email: u.email, phone: u.phone,
    title: u.title,
    skills: (conn.prepare('SELECT skill FROM user_skills WHERE user_id = ?').all(u.id) as any[]).map((r) => r.skill),
    extraEmails: (conn.prepare('SELECT email FROM user_emails WHERE user_id = ? ORDER BY id').all(u.id) as any[])
      .map((r) => r.email),
    /** Bộ kỹ năng chọn được — 5 ô L · R · W1 · W2 · S (MH1). */
    allSkills: ALL_SKILLS,
    canSetPassword: !!u.password_hash,
    /** QUYEN-KY-NANG (B' 7): kỹ năng chỉ QL / Quản trị sửa — GV chỉ xem. */
    suaKyNang: duocSuaKyNang(p, p.userId),
  };
}

/**
 * CẬP NHẬT HỒ SƠ CỦA CHÍNH MÌNH (mục 7.2): họ tên, kỹ năng phụ trách được, điện thoại, email(s).
 *
 * KHÔNG cho tự đổi EMAIL ĐĂNG NHẬP ở đây. Đổi email đăng nhập là đổi danh tính tài khoản, và
 * nó cần người khác xác nhận — đó là việc của Quản trị hệ thống. Email phụ thì thoải mái.
 */
export function updateProfile(p: Principal, input: {
  fullName?: string; phone?: string | null; skills?: string[]; extraEmails?: string[];
  currentPassword?: string; newPassword?: string; ngonNgu?: unknown; daXemHuongDan?: unknown; cu?: unknown;
}, giuPhien?: string) {
  const conn = db();
  const u = conn.prepare('SELECT * FROM users WHERE id = ?').get(p.userId) as any;
  return tx(() => {
    if (input.cu) {
      const nay = myProfile(p);
      input = boOKhongDoi(input, { fullName: nay.fullName, phone: nay.phone, skills: nay.skills, extraEmails: nay.extraEmails }, TEN_O_TK, { ai: () => null, chuan: chuanTk });   // ý 84
    }
    if (input.ngonNgu !== undefined) {
      if (!laNgonNgu(input.ngonNgu)) throw badRequest('Ngôn ngữ không hợp lệ.');
      conn.prepare('UPDATE users SET ngon_ngu = ? WHERE id = ?').run(input.ngonNgu, p.userId);
    }
    /* HD-a → HD3-1 ("Có gì mới", 15 mục 8.2): ghi SỐ PHIÊN BẢN nội dung đã xem (cột cũ: 1 = đã mở bản V2); `true` cũ = 1. Không lùi phiên bản. */
    if (input.daXemHuongDan !== undefined) {
      const v = input.daXemHuongDan === true ? 1 : input.daXemHuongDan;
      if (typeof v !== 'number' || !Number.isInteger(v) || v < 1 || v > 999) throw badRequest('Trạng thái Hướng dẫn không hợp lệ.');
      conn.prepare('UPDATE users SET da_xem_huong_dan = MAX(COALESCE(da_xem_huong_dan, 0), ?) WHERE id = ?').run(v, p.userId);
    }
    if (input.fullName !== undefined) {
      const name = chuTuDo(input.fullName, 'Họ tên', 100);   // PR-Dọn (quét #23)
      if (!name) throw badRequest('Họ tên không được để trống.');
      conn.prepare('UPDATE users SET full_name = ? WHERE id = ?').run(name, p.userId);
    }
    if (input.phone !== undefined) {
      /* PR-24 (K1-22): số mới phải đọc được (N405 ②: cùng luật đăng ký, Quản trị); số cũ gửi lại nguyên (form luôn gửi kèm) thì cho qua. */
      if (input.phone !== u.phone) conn.prepare('UPDATE users SET phone = ? WHERE id = ?').run(docSdt(input.phone), p.userId);
    }
    if (input.skills !== undefined) {
      /* QUYEN-KY-NANG (chủ SP 10/11, B' 7): GV chỉ xem kỹ năng — gửi lại đúng bộ đang có (form cũ luôn gửi kèm) thì bỏ qua, khác → 403. */
      if (!cungBo(chuanKyNang(input.skills), docKyNang(conn, p.userId))) {
        if (!coVaiGv(conn, p.userId)) throw loiKyNangKhongGv();
        if (!duocSuaKyNang(p, p.userId)) throw forbidden('Kỹ năng do Head hoặc Quản trị hệ thống sửa.');
        setSkills(conn, p.userId, input.skills);
      }
    }
    if (input.extraEmails !== undefined) {
      if (!Array.isArray(input.extraEmails)) throw badRequest('Email khác: cần danh sách.');
      ghiEmailKhac(conn, p.userId, emailKhac(input.extraEmails, u.email));
    }
    if (input.newPassword) {
      /* Đổi mật khẩu phải nhập mật khẩu cũ — chặn người mượn máy đang mở sẵn của người khác. */
      if (!verifyPassword(String(input.currentPassword ?? ''), u.password_hash, u.password_salt)) {
        throw badRequest('Mật khẩu hiện tại không đúng.');
      }
      const { hash, salt } = hashPassword(checkPassword(input.newPassword));
      conn.prepare('UPDATE users SET password_hash = ?, password_salt = ? WHERE id = ?').run(hash, salt, p.userId);
      huyPhienKhac(p.userId, giuPhien);
    }
    return myProfile(p);
  });
}

/* ------------------------------------------------------------------ quyền cấp riêng */

/**
 * CẤP QUYỀN XEM CHO MỘT CÁ NHÂN (mục 7.3).
 *
 * Ví dụ owner đưa ra: cấp cho một Quản lý CN Monbay quyền quan sát toàn hệ thống. Sửa vai
 * "Quản lý" là sửa cho tất cả Quản lý, nên phải có đường cấp riêng cho một người.
 */
export function setUserPermissions(p: Principal, userId: number, items: {
  permission: string; branchCode?: string | null; note?: string | null;
}[], lyDo?: string | null) {
  require_(p, PERMISSIONS.ADMIN_CONFIG, { anyScope: true }, 'Chỉ Quản trị hệ thống cấp được quyền riêng.');
  const conn = db();
  const user = conn.prepare('SELECT * FROM users WHERE id = ?').get(userId) as any;
  if (!user) throw notFound('Không tìm thấy tài khoản.');
  if (user.status === 'deleted') throw badRequest('Tài khoản đã xoá — bấm Khôi phục ở Tài khoản › Đã xoá.');   // PR-XOA: xoá mềm là khoá hẳn
  if (!Array.isArray(items)) throw badRequest('Danh sách quyền không hợp lệ.');
  if (items.length > 100) throw badRequest('Tối đa 100 quyền cấp riêng cho một người.');
  /*
   * PR-QU (D): KIỂM HẾT TRƯỚC, rồi mới xoá-ghi — một dòng sai thì không đụng gì. Whitelist ở MÁY CHỦ (`duocCapRieng`): `admin.config`
   * và quyền chỉ suy ra (`class.assign_subject`) không bao giờ cấp riêng, dù web có gửi lên.
   */
  const branchOf = new Map((conn.prepare('SELECT id, code FROM branches').all() as any[]).map((b) => [String(b.code).toUpperCase(), b.id as number]));
  /* PR-SO (04/10): vai đang hoạt động của người được cấp — người chỉ có vai GV không cấp riêng được `plan.week` (`CAM_CAP_VAI`). */
  const vai = (conn.prepare(
    `SELECT DISTINCT r.key FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE ur.user_id = ? AND ur.status = 'active'`,
  ).all(userId) as any[]).map((r) => String(r.key));
  const sach = items.map((it: any) => {
    const permission = String(it?.permission ?? '');
    if (!duocCapRieng(permission)) throw badRequest(`Quyền này không cấp riêng được: "${permission}".`);
    const cam = lyDoCamCapRieng(vai, permission);
    if (cam) throw badRequest(cam);
    const code = it?.branchCode ? String(it.branchCode).toUpperCase() : null;
    if (code && !branchOf.has(code)) throw badRequest(`Không có chi nhánh mã "${it.branchCode}".`);
    const note = it?.note == null ? null : String(it.note).trim() || null;
    if (note && note.length > 200) throw badRequest('Ghi chú quyền tối đa 200 ký tự.');
    return { permission, branchCode: code, branchId: code ? branchOf.get(code)! : null, note };
  });
  const nhan = (x: { permission: string; branchCode: string | null }) => `${x.permission}@${x.branchCode ?? '*'}`;
  const truoc = (conn.prepare(
    `SELECT p.key AS permission, b.code AS branchCode FROM user_permissions up JOIN permissions p ON p.id = up.permission_id
       LEFT JOIN branches b ON b.id = up.branch_id WHERE up.user_id = ?`,
  ).all(userId) as any[]).map(nhan).sort();
  const sau = [...new Set(sach.map(nhan))].sort();
  const them = sau.filter((x) => !truoc.includes(x));
  const bot = truoc.filter((x) => !sau.includes(x));
  const lyDoSach = String(lyDo ?? '').trim().slice(0, 200) || null;
  return tx(() => {
    conn.prepare('DELETE FROM user_permissions WHERE user_id = ?').run(userId);
    for (const it of sach) {
      const perm = conn.prepare('SELECT id FROM permissions WHERE key = ?').get(it.permission) as any;
      if (!perm) throw badRequest(`Không có quyền "${it.permission}".`);
      conn
        .prepare(
          `INSERT INTO user_permissions (user_id, permission_id, branch_id, note, granted_by, created_at)
           VALUES (?,?,?,?,?,?) ON CONFLICT DO NOTHING`,
        )
        .run(userId, perm.id, it.branchId, it.note ?? lyDoSach, p.userId, nowIso());
    }
    if (them.length || bot.length) {
      writeAudit({
        actorUserId: p.userId, action: 'user_permissions_set', entityType: 'users', entityId: userId,
        entityLabel: user.full_name, before: { truoc },
        after: { sau, them, bot, lyDo: lyDoSach,
          note: sau.map((x) => x.replace('@*', ' (toàn hệ thống)')).join(' · ') || 'gỡ hết quyền riêng' },
      });
    }
    return { ok: true, them, bot };
  });
}

/** Trang Quản trị › Tài khoản. `thuTat`: thiếu khoá Gmail nên không ai đăng ký / lấy lại mật khẩu được (Đợt 15) — chỉ một cờ, không trả giá trị. */
export function trangTaiKhoan(p: Principal) {
  return { rows: listAccounts(p), pending: pendingQueue(p), thuTat: !cauHinhThu().bat };
}

/** Danh sách tài khoản kèm vai, phạm vi và quyền cấp riêng — dữ liệu cho màn quản trị. */
export function listAccounts(p: Principal) {
  require_(p, PERMISSIONS.ADMIN_CONFIG, { anyScope: true }, 'Chỉ Quản trị hệ thống xem được danh sách tài khoản.');
  const conn = db();
  const users = conn
    .prepare(`SELECT u.*, ${COT_PRINCIPAL} FROM users u WHERE u.approval_state != 'pending' ORDER BY u.full_name COLLATE NOCASE`)
    .all() as any[];
  /* SUA-NHO-QUYEN: bốn câu MỖI tài khoản (N+1) → một câu mỗi bảng cho cả danh sách, nhóm theo người bằng Map (thứ tự trong từng người
   * giữ như cũ). Đọc cả bảng: tài khoản chờ duyệt ít, rẻ hơn lọc `IN (…)` theo lô. */
  const theoNguoi = <T>(rows: any[], f: (r: any) => T) => {
    const m = new Map<number, T[]>();
    for (const r of rows) { const { user_id, ...x } = r; (m.get(user_id) ?? m.set(user_id, []).get(user_id)!).push(f(x)); }
    return m;
  };
  const roles = theoNguoi(conn.prepare(
    `SELECT ur.user_id, r.key AS role, r.name_vi AS roleName, b.code AS branchCode, b.name AS branchName
       FROM user_roles ur JOIN roles r ON r.id = ur.role_id
       LEFT JOIN branches b ON b.id = ur.branch_id
      WHERE ur.status = 'active' ORDER BY ur.user_id, r.id, b.id`,
  ).all() as any[], (x) => x);
  const skills = theoNguoi(conn.prepare('SELECT user_id, skill FROM user_skills ORDER BY user_id, skill').all() as any[], (x) => x.skill as string);
  const extraEmails = theoNguoi(conn.prepare('SELECT user_id, email FROM user_emails ORDER BY user_id, id').all() as any[], (x) => x.email as string);
  const extra = theoNguoi(conn.prepare(
    `SELECT up.user_id, p.key AS permission, p.name_vi AS name, b.code AS branchCode
       FROM user_permissions up JOIN permissions p ON p.id = up.permission_id
       LEFT JOIN branches b ON b.id = up.branch_id
      ORDER BY up.user_id, p.id, up.branch_id`,
  ).all() as any[], (x) => x);
  /* SUA-NHO-QUYEN (chủ SP 30/10): "Chưa có kỹ năng" tính cả người đang được phân công dạy (kể cả QL không vai GV). */
  const dangDay = new Set((conn.prepare(`SELECT DISTINCT user_id FROM teacher_assignments WHERE status = 'active'`).all() as any[]).map((r) => r.user_id as number));
  return users.map((u) => ({
    id: u.id, code: u.code, fullName: u.full_name, email: u.email, phone: u.phone,
    title: u.title, status: u.status, approvalState: u.approval_state,
    /** OV-11b (QT-4): lý do "Không duyệt" — chip ở dòng tài khoản. */
    declineReason: u.approval_state === 'declined' ? u.decline_reason : null,
    /** Chi nhánh người đăng ký tự khai — hộp "Duyệt lại" chọn sẵn. */
    requestedBranches: u.approval_state === 'declined' ? JSON.parse(u.requested_branches ?? '[]') as string[] : [],
    /** OV-13e: vai đề nghị — hộp "Duyệt lại" chọn sẵn. */
    requestedRole: u.approval_state === 'declined' ? u.requested_role as string | null : null,
    /** PR-XOA: tài khoản xoá mềm (`status = 'deleted'`) — màn quản trị để ở nút lọc "Đã xoá". */
    deletedAt: u.deleted_at ?? null,
    hasPassword: !!u.password_hash,
    /** OV-14c: được tính là GV Speaking chấm chéo (`laGvSpeaking`, cùng hàm với quyền) — chip "Chấm Speaking". */
    chamSpeaking: laGvSpeaking(principalTuDong(u)),
    roles: roles.get(u.id) ?? [],
    skills: skills.get(u.id) ?? [],
    extraEmails: extraEmails.get(u.id) ?? [],
    extra: extra.get(u.id) ?? [],
    dangDay: dangDay.has(u.id),
  }));
}

/** K1-51, Q9: sửa kỹ năng phụ trách được của một tài khoản — QUYEN-KY-NANG (B' 7): Quản trị, hoặc QL chi nhánh của GV (Hồ sơ GV). */
export function setUserSkills(p: Principal, userId: number, skills: string[]): { skills: string[] } {
  if (!duocSuaKyNang(p, userId)) throw forbidden('Chỉ Head chi nhánh của giáo viên hoặc Quản trị hệ thống sửa được kỹ năng.');
  const conn = db();
  const user = conn.prepare('SELECT * FROM users WHERE id = ?').get(userId) as any;
  if (!user) throw notFound('Không tìm thấy tài khoản.');
  if (user.status === 'deleted') throw badRequest('Tài khoản đã xoá — bấm Khôi phục ở Tài khoản › Đã xoá.');
  if (!coVaiGv(conn, userId)) throw loiKyNangKhongGv();
  return tx(() => {
    setSkills(conn, userId, skills);
    const moi = (conn.prepare('SELECT skill FROM user_skills WHERE user_id = ? ORDER BY skill').all(userId) as any[]).map((r) => r.skill);
    writeAudit({
      actorUserId: p.userId, action: 'user_skills_set', entityType: 'users', entityId: userId, entityLabel: user.full_name,
      after: { note: moi.join(', ') || 'bỏ hết kỹ năng' },
    });
    return { skills: moi };
  });
}

