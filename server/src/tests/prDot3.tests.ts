/**
 * Đợt 3 (22/12, PR-83 + PR-86 · N287 ③ ④, N294 ③, N295 ⑮ ⑯): giao / theo dõi việc TÍNH LÚC ĐỌC cho bất kì ai còn làm việc; người của việc đọc / làm được ĐÚNG việc đó;
 * dòng máy nhắc đủ khuôn (Theo dõi, Mô tả, việc con). Mỗi ca ghi trong một giao dịch rồi cuộn lại (`thu`).
 */
import type { YThucTestKit } from './yThuc.tests.ts';

export async function runPrDot3Tests(t: YThucTestKit) {
  const { check, assert, conn, P, classId } = t as any;
  console.log('\nĐợt 3 · việc tính lúc đọc: bất kì ai · dòng nhắc đủ khuôn');
  const thu = <T>(fn: () => T): T => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); return fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const ma = (fn: () => unknown): number => { try { fn(); return 200; } catch (e: any) { if (e?.status) return e.status; throw e; } };
  const mot = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  const accounts: any = await import('../platform/accounts.ts');
  const td: any = await import('../worklist/theoDoiViec.ts');
  const ghiDe: any = await import('../worklist/ghiDe.ts');
  const owner: any = await import('../cases/owner.ts');
  const tn: any = await import('../platform/timNguoi.ts');
  const mw: any = await import('../worklist/mywork.ts');

  const lop = classId('MB FT 101') as number;
  const MB = mot('SELECT branch_id AS b FROM classes WHERE id = ?', lop).b as number;
  let so = 0;
  /* Tài khoản thử tạo trong giao dịch của từng ca (cuộn lại cùng ca). */
  const taiKhoan = (ten: string, role: string, cn: string) => loadPrincipal(accounts.createAccount(P.admin, {
    email: `dot3.${ten}.${++so}${accounts.EMAIL_SUFFIX}`, password: `matkhau-dot3-${ten}`, fullName: `DOT3 ${ten.toUpperCase()} ${so}`, roles: [{ role, branches: [cn] }],
  }).userId as number);
  const nghi = (uid: number) => conn.prepare(`UPDATE users SET status = 'inactive' WHERE id = ?`).run(uid);

  xoaNho();
  const dong = (mw.myWork(P.coreTeacher, {}).dong as any[]).flatMap((x) => [x, ...(x.con ?? [])]);
  const kCham = dong.find((x) => /^score:\d+\|[a-z0-9_]+\|p\d+\|u\d+$/.test(x.key) && x.ownerId === P.coreTeacher.userId)?.key as string;
  const kBc = dong.find((x) => x.group === 'bao_cao_ph' && String(x.key).startsWith(`bc-ph:${P.coreTeacher.userId}:`))?.key as string | undefined;
  const caseId = mot(`SELECT sc.id FROM sos_cases sc JOIN enrollments e ON e.student_id = sc.student_id AND e.status = 'active'
      WHERE e.class_id = ? ORDER BY sc.id LIMIT 1`, lop)?.id as number;

  check('Dot3-1a · thêm theo dõi Nhập điểm / Báo cáo PH / Case cho GV chi nhánh khác không dạy lớp → được; người đã nghỉ → 400', () => thu(() => {
    assert(kCham && caseId, `seed: cần việc chấm + Case của MB FT 101 (${kCham}, ${caseId})`);
    const xa = taiKhoan('xagv', 'teacher', 'CP'), ve = taiKhoan('nghi', 'teacher', 'CP');
    nghi(ve.userId);
    for (const [loai, k, them] of [['cham', kCham, P.coreTeacher], ['case', String(caseId), P.mbManager], ...(kBc ? [['bc_ph', kBc, P.coreTeacher]] : [])] as [string, string, any][]) {
      const r = td.themTheoDoiViec(them, loai, k, { userIds: [xa.userId] });
      assert(r.theoDoi.some((x: any) => x.id === xa.userId), `${loai}: chưa thêm được GV chi nhánh khác: ${JSON.stringify(r.theoDoi)}`);
      assert(ma(() => td.themTheoDoiViec(them, loai, k, { userIds: [ve.userId] })) === 400, `${loai}: người đã nghỉ phải 400`);
    }
  }));

  check('Dot3-1b · ghi đè người làm Khai bậc cho QL chi nhánh khác → được, đứng tên ở Công việc; hết vai ở MỌI chi nhánh mới mất ghi đè', () => thu(() => {
    const ql = taiKhoan('xaql', 'manager', 'CP');
    const khoa = `khai_bac:${lop}`;
    const hop = ghiDe.doiGhiDe(P.mbManager, 'khai_bac', { khoa, userId: ql.userId, phuTrachCu: null });
    assert(hop.phuTrach?.id === ql.userId, `chưa giao được: ${JSON.stringify(hop)}`);
    xoaNho();
    assert(ghiDe.ghiDeHieuLuc().get(`khai_bac|${khoa}`)?.pt === ql.userId, 'ghi đè phải còn hiệu lực dù người làm chỉ có vai ở chi nhánh khác');
    conn.prepare(`UPDATE user_roles SET status = 'inactive' WHERE user_id = ?`).run(ql.userId);
    xoaNho();
    assert(!ghiDe.ghiDeHieuLuc().has(`khai_bac|${khoa}`), 'hết vai mọi nơi → ghi đè hết hiệu lực');
    assert(mot('SELECT phu_trach_id AS p FROM viec_khoa WHERE loai = ? AND khoa = ?', 'khai_bac', khoa).p === ql.userId, 'dòng giữ');
    assert(ma(() => ghiDe.doiGhiDe(P.mbManager, 'khai_bac', { khoa, userId: ql.userId, phuTrachCu: null })) === 400, 'giao cho người hết vai → 400');
    assert(ma(() => ghiDe.doiGhiDe(P.cpManager, 'khai_bac', { khoa, userId: P.cpManager.userId, phuTrachCu: null })) === 403, 'Head chi nhánh khác vẫn không đổi được');
  }));

  check('Dot3-1c · người làm Case = GV chi nhánh khác → được, lịch sử ghi đúng; người đã nghỉ → 400; GV 403', () => thu(() => {
    const xa = taiKhoan('xachu', 'teacher', 'CP'), ve = taiKhoan('nghichu', 'teacher', 'CP');
    nghi(ve.userId);
    const cu = mot('SELECT owner_user_id AS u FROM sos_cases WHERE id = ?', caseId).u ?? null;
    assert(ma(() => owner.doiChuCase(P.mbManager, caseId, { ownerId: ve.userId, ownerCu: cu })) === 400, 'người đã nghỉ → 400');
    assert(ma(() => owner.doiChuCase(P.coreTeacher, caseId, { ownerId: xa.userId, ownerCu: cu })) === 403, 'GVCN không đổi được');
    assert(owner.doiChuCase(P.mbManager, caseId, { ownerId: xa.userId, ownerCu: cu }).ownerUserId === xa.userId, 'chưa đổi được');
    const ls = mot(`SELECT old_value AS cu, new_value AS moi, actor_user_id AS ai FROM sos_case_history WHERE case_id = ? AND field = 'owner_user_id' ORDER BY id DESC LIMIT 1`, caseId);
    assert(ls.moi === String(xa.userId) && ls.cu === (cu === null ? null : String(cu)) && ls.ai === P.mbManager.userId, `lịch sử sai: ${JSON.stringify(ls)}`);
  }));

  check('Dot3-1d · ô chọn người: hộp đổi người gửi chi nhánh việc + người liên quan; /ref/nguoi liên quan → cùng chi nhánh → chi nhánh khác (không lọc "gần")', () => thu(() => {
    const xa = taiKhoan('xachon', 'teacher', 'CP'), gan = taiKhoan('ganchon', 'teacher', 'MB');
    const hop = ghiDe.xemHopGhiDe(P.mbManager, 'khai_bac', `khai_bac:${lop}`);
    assert(hop.branchId === MB && Array.isArray(hop.ungVien), `hộp ghi đè thiếu chi nhánh: ${JSON.stringify(hop)}`);
    const dc = owner.doiChuCua(P.mbManager, caseId);
    assert(dc.duoc && dc.branchId === MB, `doiChu thiếu chi nhánh: ${JSON.stringify(dc)}`);
    assert(!owner.doiChuCua(P.coreTeacher, caseId).duoc && owner.doiChuCua(P.coreTeacher, caseId).ungVien.length === 0, 'GVCN không thấy danh sách');
    const ds = tn.timNguoi(P.coreTeacher, { q: 'DOT3', moiVai: true, chiNhanh: MB, uuTien: [xa.userId] }) as any[];
    const i = (id: number) => ds.findIndex((r) => r.id === id);
    assert(i(xa.userId) === 0, `người liên quan phải lên đầu: ${ds.map((r) => r.name)}`);
    const xa2 = taiKhoan('xachon2', 'teacher', 'CP');
    const ds2 = tn.timNguoi(P.coreTeacher, { q: 'DOT3', moiVai: true, chiNhanh: MB }) as any[];
    const j = (id: number) => ds2.findIndex((r) => r.id === id);
    assert(j(gan.userId) >= 0 && j(xa2.userId) > j(gan.userId), `cùng chi nhánh trước, chi nhánh khác sau (có mặt): ${ds2.map((r) => r.name)}`);
  }));
}
