/**
 * PHÉP KIỂM ĐỢT 41c (N226 ④, N409, N502, `docs/superpowers/specs/2026-12-26-sau-v75/41c-khoi-cong-viec.md`): khối Công việc ở Hồ sơ HV và Hồ sơ Lớp.
 * Ca có ghi dữ liệu chạy trong một giao dịch rồi cuộn lại (`thu`).
 */
export async function runPrDot41cTests(t: any) {
  const { check, assert, conn, P, TODAY, addDays, classId } = t;
  console.log('\nĐợt 41c · khối Công việc ở hai hồ sơ');
  const { xoaNho }: any = await import('../platform/nguCanhRequest.ts');
  const perms: any = await import('../permissions.ts');
  const { mucThayViec }: any = await import('../worklist/thayViec.ts');
  const one = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const chay = (sql: string, ...a: unknown[]) => conn.prepare(sql).run(...a);
  const thu = (fn: () => void) => () => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const nguoi = (id: number) => perms.loadPrincipal(id);
  const LOP = classId('MB FT 101') as number, CN = one('SELECT branch_id AS b FROM classes WHERE id = ?', LOP).b as number;
  const lopCua = (id: number) => ({ id, branchId: one('SELECT branch_id AS b FROM classes WHERE id = ?', id).b as number });
  const vaiCn = (vai: string, cn: number | null = CN) => {
    const u = one(`SELECT ur.user_id AS u FROM user_roles ur JOIN roles r ON r.id = ur.role_id JOIN users u ON u.id = ur.user_id AND u.status = 'active'
      WHERE r.key = ? AND ur.status = 'active' AND ur.branch_id IS ? ORDER BY ur.user_id LIMIT 1`, vai, cn)?.u;
    return u ? nguoi(u) : null;
  };
  const GVCN = P.coreTeacher, GVBM = P.subjectTeacher, HEAD = P.mbManager;
  /** Thêm một vai cho một tài khoản không vai nào khác — người thử cho vai mà dữ liệu mẫu không có ở chi nhánh này. */
  const taoNguoi = (ten: string, vai: string, cn: number | null) => {
    const id = Number(chay(`INSERT INTO users (code, email, full_name, status, password_hash, password_salt, created_at) SELECT ?, ?, ?, 'active', password_hash, password_salt, created_at FROM users WHERE id = ?`,
      `41c-${ten}`, `41c-${ten}@thu.vn`, `Người thử ${ten}`, HEAD.userId).lastInsertRowid);
    chay(`INSERT INTO user_roles (user_id, role_id, branch_id, status, created_at) SELECT ?, id, ?, 'active', ? FROM roles WHERE key = ?`, id, cn, `${TODAY}T00:00:00Z`, vai);
    xoaNho();
    return nguoi(id);
  };
  const TVV = vaiCn('consultant'), CX = vaiCn('cx') ?? vaiCn('cx', null);

  // ---------------------------------------------------------------- Việc 1
  check('41c-1a · thấy việc của ai: GVCN đúng lớp và lãnh đạo thấy hết; CX, Lead TVV theo nhóm; còn lại chỉ việc mình', thu(() => {
    const lop = lopCua(LOP), lopKhac = lopCua(one(`SELECT c.id FROM classes c WHERE c.branch_id = ? AND c.status = 'active'
        AND NOT EXISTS (SELECT 1 FROM teacher_assignments ta WHERE ta.class_id = c.id AND ta.user_id = ? AND ta.is_core = 1) ORDER BY c.id LIMIT 1`, CN, GVCN.userId).id);
    const muc = (p: any, l: any = lop) => mucThayViec(p, l);
    assert(muc(GVCN) === 'het' && muc(GVCN, lopKhac) === 'toi', `GVCN: ${muc(GVCN)} / ${muc(GVCN, lopKhac)}`);
    const cu = { ...GVCN, assignments: GVCN.assignments.map((a: any) => ({ ...a, effectiveTo: addDays(TODAY, -1) })) };
    assert(muc(cu) === 'toi', 'GVCN hết hiệu lực hôm qua');
    for (const [ten, p] of [['GV bộ môn', GVBM], ['TVV', TVV], ['BPXL', taoNguoi('bpxl', 'scheduler', CN)]] as const) assert(muc(p) === 'toi', `${ten}: ${muc(p)}`);
    for (const [ten, p] of [['Head', HEAD], ['GĐCN', taoNguoi('gdcn', 'branch_director', CN)], ['Quản trị', P.admin]] as const) assert(muc(p) === 'het', `${ten}: ${muc(p)}`);
    assert(muc(CX) === 'cx', `CX: ${muc(CX)}`);
    assert(muc(taoNguoi('leadtvv', 'lead_consultant', CN)) === 'doi', 'Lead TVV');
    assert(muc(taoNguoi('admin', 'office_admin', CN)) === 'toi', 'Admin giữ như cũ');
    const rieng = { ...GVBM, grants: [...GVBM.grants, { id: -1, roleKey: 'granted', roleName: '', branchId: CN, branchName: null, permissions: new Set(['score.override']) }] };
    assert(muc(rieng) === 'toi', 'GV được cấp riêng score.override');
    /* Head chi nhánh khác: lớp này không thuộc họ. */
    assert(muc(P.cpManager) === 'toi', `Head chi nhánh khác: ${muc(P.cpManager)}`);
  }));
}
