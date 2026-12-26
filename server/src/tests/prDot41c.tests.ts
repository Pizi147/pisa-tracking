/**
 * PHÉP KIỂM ĐỢT 41c (N226 ④, N409, N502, `docs/superpowers/specs/2026-12-26-sau-v75/41c-khoi-cong-viec.md`): khối Công việc ở Hồ sơ HV và Hồ sơ Lớp.
 * Ca có ghi dữ liệu chạy trong một giao dịch rồi cuộn lại (`thu`).
 */
import { readFileSync } from 'node:fs';

export async function runPrDot41cTests(t: any) {
  const { check, assert, conn, P, TODAY, addDays, classId } = t;
  console.log('\nĐợt 41c · khối Công việc ở hai hồ sơ');
  const { xoaNho }: any = await import('../platform/nguCanhRequest.ts');
  const perms: any = await import('../permissions.ts');
  const { mucThayViec, NHOM_VIEC_CX }: any = await import('../worklist/thayViec.ts');
  const { viecTheoEmCuaLop, viecXongCuaLop }: any = await import('../classes/viecTheoEm.ts');
  const { myWork, lamThayCua, NHOM_VIEC_TVV }: any = await import('../worklist/mywork.ts');
  const { nguoiPhamViViec }: any = await import('../worklist/xemViec.ts');
  const mt: any = await import('../worklist/mgmttasks.ts');
  const { laViecChamCheo }: any = await import('../../../shared/domain/index.ts');
  const one = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const chay = (sql: string, ...a: unknown[]) => conn.prepare(sql).run(...a);
  const thu = (fn: () => void) => () => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const ma = (fn: () => unknown) => { try { fn(); return 200; } catch (e: any) { return e?.status ?? 500; } };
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

  // ---------------------------------------------------------------- Việc 2
  const khoa = (ds: any[]) => ds.map((x) => x.key).sort();
  const bang = (a: unknown, b: unknown, ten: string) => assert(JSON.stringify(a) === JSON.stringify(b), `${ten}: ${JSON.stringify(a)?.slice(0, 500)} ≠ ${JSON.stringify(b)?.slice(0, 500)}`);
  const goi = (p: any, lop = LOP) => { xoaNho(); return viecTheoEmCuaLop(p, lop); };
  const giaoLop = (nguoiGiao: any, cho: any, ten: string) => mt.createMgmtTask(nguoiGiao, { title: ten, assigneeUserId: cho.userId, due: addDays(TODAY, 2), branchId: CN, classId: LOP }).id as number;

  check('41c-2a · việc tự giao không lộ: cột của GVCN có việc giao cho Head và việc mình, không có việc Head tự giao; Head ngược lại', thu(() => {
    giaoLop(HEAD, HEAD, 'Riêng của Head 41c'); giaoLop(GVCN, HEAD, 'GVCN nhờ Head 41c'); giaoLop(GVCN, GVCN, 'Riêng của GVCN 41c');
    const tay = (r: any) => r.cot.filter((x: any) => x.group === 'mgmt' && / 41c$/.test(x.tieuDe)).map((x: any) => x.tieuDe).sort();
    const rGv = goi(GVCN), rHead = goi(HEAD), rBm = goi(GVBM);
    bang(tay(rGv), ['GVCN nhờ Head 41c', 'Riêng của GVCN 41c'], 'cột GVCN');
    assert(!JSON.stringify(rGv).includes('Riêng của Head 41c'), 'gói trả GVCN có tên việc Head tự giao');
    bang(tay(rHead), ['GVCN nhờ Head 41c', 'Riêng của Head 41c'], 'cột Head');
    assert(!JSON.stringify(rHead).includes('Riêng của GVCN 41c'), 'gói trả Head có tên việc GVCN tự giao');
    assert(!('cot' in rBm) && !JSON.stringify(rBm).includes('41c'), 'GV bộ môn không có cột cả lớp');
    /* CX, Lead TVV: gói trả cũng không có. */
    for (const p of [CX, taoNguoi('lead2', 'lead_consultant', CN)]) assert(!/Riêng của (Head|GVCN) 41c/.test(JSON.stringify(goi(p))), `${p.fullName}: lộ việc tự giao`);
  }));

  const lopGvcn = all(`SELECT c.id, ta.user_id AS u FROM classes c JOIN teacher_assignments ta ON ta.class_id = c.id AND ta.is_core = 1 AND ta.status = 'active' AND ta.effective_from <= ? AND (ta.effective_to IS NULL OR ta.effective_to >= ?)
      WHERE c.status = 'active' ORDER BY c.id`, TODAY, TODAY) as { id: number; u: number }[];
  check('41c-2b · mọi lớp mẫu: việc của GVCN như Công việc của họ, cả lớp như góc nhìn GĐCN; các trường cũ không đổi; đúng lớp', thu(() => {
    const gdcn = new Map<number, any>();
    let soDong = 0, khac = 0;
    for (const { id, u } of lopGvcn) {
      const p = nguoi(u), l = lopCua(id), em = new Set(all(`SELECT student_id AS s FROM enrollments WHERE class_id = ? AND status = 'active'`, id).map((r) => r.s));
      if (!perms.can(p, 'case.approve', { classId: id })) khac++;
      const trong = (it: any) => ((it.studentId !== null && em.has(it.studentId) && (it.classId === null || it.classId === id)) || (it.studentId === null && it.classId === id)) && !laViecChamCheo(it);
      const r = goi(p, id);
      xoaNho(); const rieng = myWork(p, { branchId: l.branchId, classIds: [id], chiLop: id }).items.filter((it: any) => it.mine && trong(it));
      bang(khoa(r.cot.filter((x: any) => x.mine)), khoa(rieng), `lớp ${id} việc của GVCN`);
      if (!gdcn.has(l.branchId)) gdcn.set(l.branchId, taoNguoi(`gd${l.branchId}`, 'branch_director', l.branchId));
      const g = goi(gdcn.get(l.branchId), id);
      bang(khoa(r.cot.filter((x: any) => !x.tuGiao)), khoa(g.cot), `lớp ${id} cả lớp`);
      const chu = (ds: any[]) => ds.filter((x) => !x.tuGiao).map((x) => `${x.key}=${x.ownerId}`).sort();
      bang(chu(r.cot), chu(g.cot), `lớp ${id} người làm`);
      assert(r.cot.every(trong), `lớp ${id}: việc ngoài lớp`);
      /* Trường cũ: so nguyên văn với cách dựng cũ (chỉ việc của GV). */
      const cu = new Map(rieng.map(({ con: _c, emIds: _e, ...x }: any) => [x.key, x]));
      for (const x of r.cuaToi) bang(x, cu.get(x.key), `lớp ${id} ${x.key}`);
      bang(khoa(r.cuaToi), khoa(rieng.filter((x: any) => x.group !== 'chot_len_ft')), `lớp ${id} cuaToi`);
      assert(Object.values(r.theoEm).flat().every((x: any) => x.mine), `lớp ${id}: theoEm có việc người khác`);
      soDong += r.cot.length;
    }
    assert(khac > 3 && soDong > 50, `dữ liệu mẫu quá ít: ${khac} lớp, ${soDong} việc`);
  }));

  check('41c-2c · GVCN không "làm thay" việc người khác ngoài quyền thật, không đổi được người; lớp chỉ dạy một môn không có cột; lớp không dạy 403', thu(() => {
    let co = 0;
    for (const { id, u } of lopGvcn) {
      const p = nguoi(u);
      if (perms.can(p, 'case.approve', { classId: id })) continue;
      const khacNguoi = goi(p, id).cot.filter((x: any) => !x.mine), lt = lamThayCua(p, khacNguoi);
      for (const x of khacNguoi) {
        assert(x.lamThay === lt(x), `${x.key}: lamThay ${x.lamThay} ≠ quyền thật ${lt(x)}`);
        assert(!x.doiNguoi && !x.doiCham && !x.boQuaDuoc, `${x.key}: còn nút của lãnh đạo`);
        if (['bao_cao_ph', 'mgmt', 'bao_ph_yt', 'phoi_hop_tvv', 'xac_nhan_pa', 'no_plan', 'chot_len_ft'].includes(x.group)) assert(x.lamThay !== true, `${x.key}: GVCN làm thay được`);
      }
      co += khacNguoi.length;
    }
    assert(co > 20, `quá ít việc của người khác: ${co}`);
    giaoLop(HEAD, GVBM, 'Head giao GV bộ môn 41c');
    const tay = goi(GVCN).cot.find((x: any) => x.tieuDe === 'Head giao GV bộ môn 41c');
    assert(tay && tay.lamThay !== true && ma(() => mt.updateMgmtTask(GVCN, Number(tay.key.split(':')[1]), { progress: 'done' })) === 403, `GVCN ghi được việc tay của người khác`);
    const motMon = one(`SELECT ta.class_id AS c, ta.user_id AS u FROM teacher_assignments ta JOIN classes c ON c.id = ta.class_id AND c.status = 'active' WHERE ta.is_core = 0 AND ta.status = 'active' AND ta.effective_from <= ? AND (ta.effective_to IS NULL OR ta.effective_to >= ?)
        AND EXISTS (SELECT 1 FROM teacher_assignments k WHERE k.user_id = ta.user_id AND k.is_core = 1 AND k.status = 'active' AND k.class_id != ta.class_id)
        AND NOT EXISTS (SELECT 1 FROM teacher_assignments k WHERE k.user_id = ta.user_id AND k.is_core = 1 AND k.status = 'active' AND k.class_id = ta.class_id) LIMIT 1`, TODAY, TODAY);
    assert(motMon && !('cot' in goi(nguoi(motMon.u), motMon.c)), 'GVCN lớp A mở lớp B chỉ dạy một môn');
    const day = new Set(GVBM.assignments.map((a: any) => a.classId)), ngoai = one(`SELECT id FROM classes WHERE status = 'active' AND id NOT IN (SELECT value FROM json_each(?)) LIMIT 1`, JSON.stringify([...day])).id;
    assert(ma(() => goi(GVBM, ngoai)) === 403, 'lớp không dạy phải 403');
  }));

  check('41c-2d · CX không có Case, PA, bài chấm; Lead TVV chỉ TVV trong đội; TVV, BPXL không có cột, gói BPXL không có Case, bậc', thu(() => {
    const lead = taoNguoi('lead3', 'lead_consultant', CN), bpxl = taoNguoi('bpxl3', 'scheduler', CN), doi = new Set(nguoiPhamViViec(lead, 'gv'));
    let cxCo = 0, leadCo = 0;
    for (const { id } of lopGvcn.filter((l) => lopCua(l.id).branchId === CN)) {
      const cx = goi(CX, id), dayDu = goi(HEAD, id).cot;
      for (const x of cx.cot) assert(x.mine || NHOM_VIEC_CX.has(x.group), `CX thấy ${x.key}`);
      bang(khoa(cx.cot.filter((x: any) => !x.mine)), khoa(dayDu.filter((x: any) => NHOM_VIEC_CX.has(x.group) && x.ownerId !== CX.userId && !x.tuGiao)), `CX lớp ${id}`);
      cxCo += cx.cot.length;
      const l = goi(lead, id).cot;
      for (const x of l) assert(x.mine || (NHOM_VIEC_TVV.has(x.group) && doi.has(x.ownerId)), `Lead TVV thấy ${x.key} của ${x.ownerId}`);
      leadCo += l.filter((x: any) => !x.mine).length;
      for (const p of [TVV, bpxl]) {
        if (ma(() => goi(p, id)) !== 200) continue;
        const r = goi(p, id);
        assert(!('cot' in r), `${p.fullName} có cột cả lớp`);
        if (p === bpxl) assert(!/"caseId":\d|"level":\{|"bac":/.test(JSON.stringify(r)), 'gói BPXL có Case hoặc bậc');
      }
    }
    assert(cxCo > 0 && leadCo > 0, `dữ liệu mẫu: CX ${cxCo}, Lead TVV ${leadCo}`);
  }));

  check('41c-2e · GĐCN, Head kiêm CX: ở lớp của chi nhánh mình thấy cả lớp như người chỉ là GĐCN, Head (tài khoản nhiều vai lấy mức rộng nhất)', thu(() => {
    const kiem = (ten: string, vai: string) => { const p = taoNguoi(ten, vai, CN); chay(`INSERT INTO user_roles (user_id, role_id, branch_id, status, created_at) SELECT ?, id, NULL, 'active', ? FROM roles WHERE key = 'cx'`, p.userId, `${TODAY}T00:00:00Z`); xoaNho(); return nguoi(p.userId); };
    for (const vai of ['branch_director', 'manager']) {
      const thuan = taoNguoi(`thuan-${vai}`, vai, CN), haiVai = kiem(`kiem-${vai}`, vai);
      for (const { id } of lopGvcn.filter((l) => lopCua(l.id).branchId === CN)) {
        const a = goi(thuan, id), b = goi(haiVai, id);
        assert(b.cot, `lớp ${id}: ${vai} kiêm CX không có cột`);
        bang(khoa(b.cot), khoa(a.cot), `lớp ${id} ${vai} kiêm CX`);
      }
    }
  }));

  // ---------------------------------------------------------------- Việc 3
  const { studentProfile }: any = await import('../students/profile.ts');
  const hoSo = (p: any, sid: number) => { xoaNho(); return studentProfile(p, sid).dauHoSo.viec as { cuaBan: any[]; nguoiKhac: any[] }; };
  const LOAI_CASE = ['nguyen-nhan', 'de-ra-pa', 'xac-nhan-pa', 'ghi-ket-qua', 'mini-test', 'cho-duyet', 'nhap-diem'];

  check('41c-3a · Hồ sơ HV: GV bộ môn, TVV, BPXL chỉ việc mình; GVCN thấy đủ Case, trao đổi PH, xếp lịch họp, chia theo tầng; không việc tự giao; CX không Case', thu(() => {
    /* HV mẫu: Case của GV bộ môn đang có việc + một buổi họp chờ xếp + việc trao đổi PH của TVV (dựng thêm hai việc sau nếu thiếu). */
    const uv = all(`SELECT DISTINCT e.student_id AS s FROM enrollments e JOIN students s ON s.id = e.student_id AND s.status = 'active' JOIN sos_cases c ON c.student_id = e.student_id AND c.status != 'done' AND c.owner_user_id != ?
        WHERE e.class_id = ? AND e.status = 'active' ORDER BY e.student_id`, GVCN.userId, LOP).map((r) => r.s as number);
    const sid = uv.find((x) => hoSo(HEAD, x).nguoiKhac.some((v) => ['nguyen-nhan', 'de-ra-pa', 'xac-nhan-pa', 'ghi-ket-qua'].includes(v.loai) && v.nguoi.id && v.nguoi.id !== GVCN.userId))!;
    assert(sid, 'dữ liệu mẫu: HV có Case của GV bộ môn');
    chay('UPDATE students SET consultant_user_id = ? WHERE id = ?', TVV.userId, sid);
    const luot = one(`SELECT id FROM assessment_attempts WHERE student_id = ? AND kind = 'mock' ORDER BY attempt_no LIMIT 1`, sid).id;
    chay(`UPDATE sos_coordination_actions SET status = 'done' WHERE student_id = ? AND status = 'pending'`, sid);
    const ph = Number(chay(`INSERT INTO sos_coordination_actions (attempt_id, student_id, kind, status, created_at) VALUES (?, ?, 'meeting_cx', 'pending', ?)`, luot, sid, `${TODAY}T00:00:00Z`).lastInsertRowid);
    const bpxl = taoNguoi('bpxl4', 'scheduler', CN);
    chay(`INSERT INTO meeting_phan (phoi_hop_id, student_id, phan, branch_id, trang_thai, nguoi_luat, tao_luc) VALUES (?, ?, 'xep_lich', ?, 'mo', ?, ?)`, ph, sid, CN, bpxl.userId, `${TODAY}T00:00:00Z`);
    chay(`INSERT INTO viec_bao_ph (student_id, phoi_hop_id, nhan, han, trang_thai, tao_luc) VALUES (?, ?, 'Phối hợp SOS · MT1', ?, 'mo', ?)`, sid, ph, addDays(TODAY, 2), `${TODAY}T00:00:00Z`);
    const tuGiao = mt.createMgmtTask(HEAD, { title: 'Head tự giao 41c-3', assigneeUserId: HEAD.userId, due: addDays(TODAY, 2), branchId: CN, studentIds: [sid] }).id;
    const giaoTvv = mt.createMgmtTask(HEAD, { title: 'Head giao TVV 41c-3', assigneeUserId: TVV.userId, due: addDays(TODAY, 2), branchId: CN, studentIds: [sid] }).id;

    const gv = hoSo(GVCN, sid), tang = (k: RegExp) => [...gv.cuaBan, ...gv.nguoiKhac].filter((v) => k.test(v.key)).map((v) => v.tang);
    assert(gv.nguoiKhac.some((v) => v.caseId && v.nguoi.id && v.tang === 'gv'), `GVCN thiếu Case của GV bộ môn: ${JSON.stringify(gv.nguoiKhac.map((v) => [v.key, v.tang]))}`);
    bang(tang(/^bao-ph/), ['tvv'], 'tầng việc PH'); bang(tang(/^meeting_xep_lich/), ['xep-lich'], 'tầng xếp lịch họp'); bang(tang(new RegExp(`^mgmt:${giaoTvv}$`)), ['tvv'], 'việc tay giao TVV');
    assert(gv.nguoiKhac.find((v) => /^meeting_xep_lich/.test(v.key)).nguoi.id === bpxl.userId, 'buổi họp đứng tên BPXL, không đứng tên GVCN');
    assert(gv.cuaBan.every((v) => v.tang === 'ban') && gv.nguoiKhac.every((v) => v.tang !== 'ban'), 'tầng "của bạn" lệch');
    for (const p of [GVCN, GVBM, TVV, CX, bpxl, taoNguoi('gd4', 'branch_director', CN), taoNguoi('lead4', 'lead_consultant', CN)])
      assert(!JSON.stringify(studentProfile(p, sid).dauHoSo).includes('Head tự giao 41c-3') && !JSON.stringify(hoSo(p, sid)).includes(`mgmt:${tuGiao}"`), `${p.fullName}: lộ việc Head tự giao`);
    assert(hoSo(HEAD, sid).cuaBan.some((v) => v.key === `mgmt:${tuGiao}`), 'Head thấy việc của mình');

    const bm = [...new Set(gv.nguoiKhac.filter((v) => v.tang === 'gv' && v.nguoi.id).map((v) => v.nguoi.id))].map(nguoi);
    for (const p of [...bm, GVBM, TVV, bpxl]) {
      const v = hoSo(p, sid);
      assert(v.nguoiKhac.length === 0, `${p.fullName} thấy việc người khác: ${JSON.stringify(v.nguoiKhac.map((x) => x.key))}`);
      for (const x of v.cuaBan) assert(x.nguoi.id === p.userId, `${x.key} không phải của ${p.fullName}`);
    }
    assert(bm.length > 0 && bm.some((p) => hoSo(p, sid).cuaBan.some((v) => v.caseId)), 'GV bộ môn vẫn thấy Case của mình');
    assert(hoSo(TVV, sid).cuaBan.some((v) => /^bao-ph/.test(v.key)), 'TVV thấy việc trao đổi PH');
    const cx = hoSo(CX, sid), dsCx = [...cx.cuaBan, ...cx.nguoiKhac];
    assert(!dsCx.some((v) => LOAI_CASE.includes(v.loai)), `CX thấy Case: ${JSON.stringify(dsCx.map((v) => v.key))}`);
    assert(dsCx.some((v) => /^bao-ph/.test(v.key)) && dsCx.some((v) => /^meeting_xep_lich/.test(v.key)), `CX thiếu trao đổi PH hoặc họp: ${JSON.stringify(dsCx.map((v) => v.key))}`);
    const lead = hoSo(nguoi(one(`SELECT id FROM users WHERE code = '41c-lead4'`).id), sid);
    assert(lead.nguoiKhac.some((v) => /^bao-ph/.test(v.key)) && lead.nguoiKhac.every((v) => v.nguoi.id === TVV.userId || nguoiPhamViViec(nguoi(one(`SELECT id FROM users WHERE code = '41c-lead4'`).id), 'gv').includes(v.nguoi.id)), 'Lead TVV chỉ TVV trong đội');
  }));

  check('41c-3b · hai hồ sơ khớp: với mọi HV lớp mẫu, việc của HV ở cột lớp = việc ở Hồ sơ HV, cùng người làm (GVCN, Head)', thu(() => {
    /* Trừ việc cấp lớp, thẻ chờ duyệt, dòng tuyến SOS (Hồ sơ HV chỉ có các bước — N206 Q3), Xếp lịch MT của Head (Hồ sơ HV chưa từng có),
       việc gắn lớp khác của HV (Trao đổi với PH về bài ở lớp cũ: nằm ở cột lớp đó); Bổ sung hồ sơ một dòng mỗi người × lớp nên so theo HV. */
    let so = 0;
    const lech = new Set<string>();
    xoaNho(); const lopCuaViec = new Map<string, number>(myWork(HEAD, { nguoi: 'tat-ca' }).items.filter((x: any) => x.classId !== null).map((x: any) => [x.key, x.classId]));
    for (const { id, u } of lopGvcn.filter((l) => lopCua(l.id).branchId === CN)) for (const p of [nguoi(u), HEAD]) {
      const cot = goi(p, id).cot as any[];
      for (const { s } of all(`SELECT e.student_id AS s FROM enrollments e JOIN students x ON x.id = e.student_id AND x.status = 'active' WHERE e.class_id = ? AND e.status = 'active'`, id)) {
        const oLop = cot.filter((x) => x.group !== 'missing_data').filter((x) => (x.studentId === s && (!x.key.startsWith('sos_cha:') || x.chonBuoc)) || (x.emIds?.includes(s) && ['score', 'bo_sung_ho_so'].includes(x.group))).map((x) => `${x.key}=${x.ownerId}`).sort();
        const v = hoSo(p, s), oHv = [...v.cuaBan, ...v.nguoiKhac].filter((x) => !((lopCuaViec.get(x.key) ?? id) !== id) && x.loai !== 'cho-duyet' && !['ban-giao', 'ban-giao-mon', 'van-hanh'].includes(x.loai)).map((x) => `${x.key}=${x.nguoi.id}`).sort();
        for (const k of oLop) if (!oHv.includes(k)) lech.add(`thiếu ở HV ${k.replace(/\d+/g, '#')} ${p === HEAD ? 'Head' : 'GVCN'}`);
        for (const k of oHv) if (!oLop.includes(k)) lech.add(`thừa ở HV ${k.replace(/\d+/g, '#')} ${p === HEAD ? 'Head' : 'GVCN'}`);
        so += oLop.length;
      }
    }
    bang([...lech], [], 'hai hồ sơ lệch');
    assert(so > 60, `so quá ít: ${so}`);
  }));

  // ---------------------------------------------------------------- Việc 4
  check('41c-4 · việc đã xong của lớp: 27 ngày có, 29 ngày không; việc Head tự giao không ở GVCN; GV bộ môn chỉ việc mình; CX không Case; lớp ngoài phạm vi 403', thu(() => {
    const xong = (tu: any, den: any, ten: string, truoc: number) => {
      const id = giaoLop(tu, den, ten);
      chay(`UPDATE tasks SET progress = 'done', completed_at = ? WHERE id = ?`, `${addDays(TODAY, -truoc)}T05:00:00Z`, id);
      return id;
    };
    xong(HEAD, GVBM, 'xong 27 ngày 41c', 27); xong(HEAD, GVBM, 'xong 29 ngày 41c', 29);
    xong(HEAD, HEAD, 'Head tự giao đã xong 41c', 1); xong(GVCN, GVCN, 'GVCN tự giao đã xong 41c', 1);
    const ds = (p: any, id = LOP) => { xoaNho(); return viecXongCuaLop(p, id).ds as any[]; }, ten = (p: any) => JSON.stringify(ds(p));
    assert(ten(GVCN).includes('xong 27 ngày 41c') && !ten(GVCN).includes('xong 29 ngày 41c'), `bốn tuần: ${ten(GVCN).slice(0, 400)}`);
    assert(ten(GVCN).includes('GVCN tự giao đã xong 41c') && !ten(GVCN).includes('Head tự giao đã xong 41c'), 'GVCN: việc tự giao');
    assert(ten(HEAD).includes('Head tự giao đã xong 41c') && !ten(HEAD).includes('GVCN tự giao đã xong 41c'), 'Head: việc tự giao');
    assert(ten(GVBM).includes('xong 27 ngày 41c') && ds(GVBM).every((v) => v.mine !== false && !/tự giao/.test(v.tieuDe ?? '')), 'GV bộ môn chỉ việc mình');
    assert(ds(CX).every((v) => v.ownerId === CX.userId || NHOM_VIEC_CX.has(v.group)), 'CX thấy việc Case');
    assert(ds(GVCN).every((v) => v.classId === LOP || v.classId == null), 'việc lớp khác');
    const day = new Set(GVBM.assignments.map((a: any) => a.classId)), ngoai = one(`SELECT id FROM classes WHERE status = 'active' AND id NOT IN (SELECT value FROM json_each(?)) LIMIT 1`, JSON.stringify([...day])).id;
    assert(ma(() => ds(GVBM, ngoai)) === 403, 'lớp không dạy phải 403');
  }));

  // ---------------------------------------------------------------- Việc 5 · 8 (hàm thuần)
  const { chiaKhoi, demKhoi, dongKhoi, locKhoi, oLocKhoi, viecKhacCua }: any = await import('../../../shared/domain/khoiCongViec.ts');
  /** Việc giả: mỗi việc một HV, một loại không gộp được nếu không khai `group`. */
  const v = (i: number, o: any = {}) => ({ key: `mgmt:${i}`, group: 'mgmt', urgency: 'normal', due: addDays(TODAY, 5), studentId: i, studentName: `HV ${i}`, classId: 1, classCode: 'MB FT 101', ownerId: 9, owner: 'Người 9',
    mine: false, tieuDe: `Việc ${i}`, contextLabel: null, count: null, href: '', actionLabel: '', ...o });
  const nhieu = (n: number, tu: number, o: any = {}) => Array.from({ length: n }, (_, i) => v(tu + i, o));
  const chia = (ds: any[], o: any) => { const r = chiaKhoi(ds, { het: false, ...o }); return [r.nhom.map((n: any) => `${n.ten}:${n.hien.length}/${n.so}`).join(' '), r.conLai]; };

  check('41c-5 · luật bày: 5 · 3 · 2, dư nhường nhóm sau tới 8, một nhóm 8; "3 HV" đếm 3 ở mọi số; ô này tính theo ô kia; lọc người thấy cả việc đang lồng', () => {
    const cuaToi = { mine: true, ownerId: 1, owner: 'Tôi' };
    bang(chia([...nhieu(12, 1, cuaToi), ...nhieu(9, 50)], { haiNhom: true }), ['Của bạn:5/12 Người khác:3/9', 13], '12 + 9');
    bang(chia([...nhieu(2, 1, cuaToi), ...nhieu(9, 50)], { haiNhom: true }), ['Của bạn:2/2 Người khác:6/9', 3], '2 + 9');
    bang(chia(nhieu(11, 1), { haiNhom: false }), [':8/11', 3], 'một nhóm');
    bang(chia([...nhieu(12, 1, cuaToi), ...nhieu(9, 50)], { haiNhom: true, xong: nhieu(4, 90) }), ['Của bạn:5/12 Người khác:3/9 Đã xong:2/4', 15], 'có Đã xong');
    bang(chia(nhieu(11, 1), { haiNhom: false, het: true }), [':11/11', 0], 'Xem thêm');
    bang(chia([], { haiNhom: true }), ['', 0], 'rỗng');

    const xl = { group: 'yt_xu_ly', tieuDe: 'Xử lý vi phạm', ...cuaToi }, ds = [...[1, 2, 3].map((i) => v(i, { ...xl, key: `yt_xu_ly:${i}` })), ...nhieu(2, 50)];
    const dong = dongKhoi(ds, TODAY);
    assert(dong.length === 3 && dong.some((d: any) => d.con?.length === 3) && demKhoi(dong) === 5, `dòng "3 HV": ${JSON.stringify(dong.map((d: any) => [d.key, d.con?.length]))}`);
    bang(chiaKhoi(dong, { haiNhom: true, het: false }).nhom.map((n: any) => n.so), [3, 2], 'số nhóm');
    const loc = (o: any) => { const r = oLocKhoi(ds, { hangMuc: '', nguoi: null, ...o }, 1, TODAY); return [r.hangMuc.map((x: any) => `${x.khoa}:${x.so}`).join(' '), r.nguoi.map((x: any) => `${x.id}:${x.so}`).join(' ')]; };
    bang(loc({}), ['y-thuc:3 van-hanh:2', '1:3 9:2'], 'ô lọc');
    bang(loc({ nguoi: 9 }), ['van-hanh:2', '1:3 9:2'], 'chọn người 9');
    bang(loc({ nguoi: 9, hangMuc: 'y-thuc' }), ['y-thuc:0 van-hanh:2', '1:3 9:0'], 'mục đang chọn 0 việc vẫn còn');
    bang(oLocKhoi(ds, { hangMuc: '', nguoi: null }, 1, TODAY, [v(70, cuaToi)]).nguoi.map((x: any) => x.so), [4, 2], 'tắt "Chưa làm": cộng việc đã xong');
    const sos = [v(1, { key: 'sos_cha:5', group: 'phoi_hop_sos', attemptId: 5, ...cuaToi }), v(1, { key: 'meeting_xep_lich:7', group: 'meeting_xep_lich' })];
    bang([dongKhoi(sos, TODAY).length, dongKhoi(locKhoi(sos, { hangMuc: '', nguoi: 9 }), TODAY).map((x: any) => x.key)], [1, ['meeting_xep_lich:7']], 'lọc BPXL');
    /* Tổng các nhóm + phần chưa hiện luôn = số ở đầu cột, trên dữ liệu mẫu thật. */
    for (const p of [GVCN, HEAD, CX]) {
      const d = dongKhoi(goi(p).cot, TODAY), r = chiaKhoi(d, { haiNhom: p === GVCN, het: false });
      assert(r.nhom.reduce((s: number, n: any) => s + n.so, 0) === demKhoi(d) && r.nhom.reduce((s: number, n: any) => s + demKhoi(n.hien), 0) + r.conLai === demKhoi(d), `${p.fullName}: số nhóm lệch số đầu cột`);
    }
  });

  check('41c-6 · cột Công việc của lớp: có ở mọi tab, không gọi /my-work, thu / mở chỉ đổi khi bấm, lọc về mặc định khi sang lớp khác', () => {
    const doc = (f: string) => readFileSync(`web/src/modules/${f}`, 'utf8').replace(/\r\n/g, '\n'), trang = doc('classes/ClassOverviewPage.tsx'), cot = doc('classes/CotViecLop.tsx');
    assert(!/<ThanhViecLop|thanhViec/.test(trang + doc('classes/DauTrangLop.tsx')), 'dải chip cũ còn ở đầu trang');
    const o = trang.indexOf('<CotViecLop key={data.id}');
    assert(o > trang.indexOf('<HangTab panelId="ho-so-lop-vung"') && o < trang.indexOf('id="ho-so-lop-vung" role="tabpanel"'), 'cột đứng dưới hàng tab, ngoài vùng tab, `key` theo lớp');
    assert(/isCoreTeacher \|\| !laGvThuan\(session\?\.roles\)\) \? \{ viecCuaToi/.test(trang), 'GVCN tải `cot` cùng lượt gộp, không thêm lời gọi');
    assert(!/useApi[^\n]*my-work|api\.get/.test(cot), 'cột gọi thêm /my-work');
    const nho = cot.split('\n').filter((x) => /localStorage\.(set|remove)Item/.test(x));
    assert(nho.length === 1 && nho[0].includes('const bamThu = ') && !/useEffect|useThuCot/.test(cot), 'nhớ thu / mở phải chỉ ghi trong hàm bấm');
    assert(/chuaLam \|\| thu \? null : `\/classes\/\$\{classId\}\/viec-da-xong`/.test(cot), '"Đã xong" chỉ gọi khi tắt "Chưa làm"');
  });

  check('41c-6b · xong việc cuối cùng của lớp: khung đang mở ở lại (Hoàn tác, sửa tiếp được), cột chỉ ẩn khi không khung nào mở', () => {
    const an = readFileSync('web/src/modules/classes/CotViecLop.tsx', 'utf8').split(/\r?\n/).filter((x) => /return null;$/.test(x));
    assert(an.length === 1 && /&& !mo\)/.test(an[0]), `ẩn cột lúc khung còn mở: ${an.join(' / ')}`);
  });

  const { daiHocVien }: any = await import('../classes/daiChuyenLop.ts');
  const { tenViecDu }: any = await import('../../../shared/domain/index.ts');
  const web = (f: string) => readFileSync(`web/src/modules/${f}`, 'utf8').replace(/\r\n/g, '\n');
  check('41c-7 · thẻ chuyển lớp ở Hồ sơ HV: từng kỹ năng đã có / chờ, khớp số đã ghi', thu(() => {
    const l = one(`SELECT l.id, l.student_id AS sid FROM lenh_chuyen_lop l JOIN classes n ON n.id = l.lop_nguon_id JOIN classes d ON d.id = l.lop_dich_id
      WHERE l.trang_thai = 'cho' AND l.han_gvcn IS NOT NULL AND n.is_fast_track = 1 AND d.is_fast_track = 1 AND n.branch_id = ? LIMIT 1`, CN);
    assert(l, 'dữ liệu mẫu thiếu lệnh chuyển lớp FT');
    chay('DELETE FROM ban_giao_mon WHERE lenh_id = ?', l.id); xoaNho();
    const truoc = daiHocVien(HEAD, l.sid).banGiao, xong = (b: any) => b.mon.filter((x: any) => x.xong).map((x: any) => x.ngan);
    assert(truoc.mon.length === truoc.soMon && xong(truoc).length === truoc.daGhi, `trước khi ghi: ${JSON.stringify(truoc)}`);
    for (const m of ['listening', 'reading']) chay(`INSERT INTO ban_giao_mon (lenh_id, mon, noi_dung, nguoi_ghi, ghi_luc) VALUES (?, ?, 'đã học đến bài 5', ?, ?)`, l.id, m, HEAD.userId, TODAY);
    xoaNho();
    const sau = daiHocVien(HEAD, l.sid).banGiao;
    assert(xong(sau).length === sau.daGhi && xong(sau).includes('L') && xong(sau).includes('R'), `sau khi ghi L, R: ${JSON.stringify(sau)}`);
  }));

  check('41c-7b · tên việc ở Hồ sơ HV cùng tên với cột Công việc của lớp; thẻ chuyển lớp thay ba nút bàn giao ở dải', () => {
    const cot = new Map(goi(GVCN).cot.map((x: any) => [x.key, x])), lech: string[] = [];
    let so = 0;
    for (const { s } of all(`SELECT student_id AS s FROM enrollments WHERE class_id = ? AND status = 'active'`, LOP)) {
      const d = hoSo(GVCN, s);
      for (const x of [...d.cuaBan, ...d.nguoiKhac]) {
        const c: any = cot.get(x.key);
        if (!c) continue;
        so += 1;
        const a = x.goc && tenViecDu({ ...c, tieuDe: '', phu: undefined, contextLabel: null, luot: undefined, attemptNo: null, actionLabel: x.nut, ...x.goc }), b = tenViecDu(c);
        if (!a || a.viec !== b.viec || a.dau !== b.dau) lech.push(`${x.key}: ${JSON.stringify(a ?? x.chu)} khác ${JSON.stringify(b)}`);
      }
    }
    assert(so >= 15 && !lech.length, `so ${so} việc, lệch ${lech.length}: ${lech.slice(0, 8).join(' | ')}`);
    const khoi = web('students/hoSo/CanChuY.tsx'), dai = web('classes/DaiChuyenLop.tsx');
    assert(/t\('Công việc'\)/.test(khoi) && !/Mở Case|Cần chú ý'\)/.test(khoi), 'khối vẫn tên cũ hoặc còn dòng Case đang mở');
    assert(!/nutBtn\('(doc-)?ban-giao/.test(dai) && ['huy-lenh', 'doi-ngay', 'hoan-tac-chuyen'].every((k) => dai.includes(`nutBtn('${k}'`)), 'dải giữ Đổi ngày, Huỷ, Hoàn tác; nút bàn giao sang thẻ');
  });
  check('41c-8b · trang Công việc: bấm "Việc khác với HV này" giữ mục và bộ lọc đang đứng, không về bản lúc mở khung', () => {
    const dong = web('congViec/HoTroHocVienTab.tsx').split('\n').find((x) => x.includes('const viecCungHv = useMemo(')) ?? '';
    assert(/\[dsGoc, chon\?\.key, params\]\)/.test(dong), `hàm mở việc nhớ địa chỉ cũ: ${dong.slice(-120)}`);
  });
  check('41c-8 · việc khác với HV này: bỏ việc đang mở, bỏ HV khác; dòng nhiều HV không có; bước cùng tuyến SOS không lặp', () => {
    const ds = [v(1), v(1, { key: 'a' }), v(1, { key: 'b' }), v(1, { key: 'c' }), v(2)];
    bang(viecKhacCua(ds, ds[0]).map((x: any) => x.key), ['a', 'b', 'c'], '4 việc');
    const nhom = dongKhoi([1, 2, 3].map((i) => v(i, { group: 'yt_xu_ly', key: `yt_xu_ly:${i}` })), TODAY)[0];
    assert(nhom.con.length === 3 && viecKhacCua([...ds, nhom], nhom).length === 0 && viecKhacCua(ds, v(1, { studentId: null })).length === 0, 'dòng nhiều HV');
    const tuyen = [v(1, { key: 'sos_cha:5' }), v(1, { key: 'phoi_hop_viec:6' }), v(1, { key: 'meeting_xep_lich:7' }), v(1, { key: 'meeting_xep_lich:8', xuLyId: 3 }), v(1, { key: 'action:9' })];
    bang(viecKhacCua(tuyen, tuyen[0]).map((x: any) => x.key), ['meeting_xep_lich:8', 'action:9'], 'khung tuyến SOS');
    bang(viecKhacCua(tuyen, tuyen[4]).length, 4, 'khung Case');
  });
}
