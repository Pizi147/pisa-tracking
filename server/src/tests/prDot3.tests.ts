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
  const cham: any = await import('../cham/canCham.ts');
  const cases: any = await import('../cases/cases.ts');
  const bc: any = await import('../classes/baoCaoPh.ts');
  const kv: any = await import('../normal/kyVong.ts');
  const lo: any = await import('../yThuc/lo.ts');
  const xl: any = await import('../yThuc/xuLy.ts');
  const hs: any = await import('../students/profile.ts');
  const bl: any = await import('../worklist/binhLuan.ts');
  const tuyen: any = await import('../yThuc/tuyen.ts');
  const bt: any = await import('../loTrinh/buocTiep.ts');
  const { headCua } = await import('../worklist/nguoiNhan.ts');
  const migDot3: any = await import('../migrate/prDot3ViecKhoa.ts');
  const vk: any = await import('../worklist/viecKhoa.ts');
  const vhMod: any = await import('../worklist/mgmttasks.ts');
  const moSua: any = await import('../platform/moSuaLichTest.ts');
  const at: any = await import('../fasttrack/attempts.ts');
  const lt: any = await import('../classes/lichThi.ts');
  const mv: any = await import('../worklist/moViec.ts');
  const weekMod: any = await import('../platform/week.ts');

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

  /* ---------------------------------------------------------------- Sửa N287 (chủ SP 22/12): việc dữ liệu MT giao người ngoài chi nhánh */
  check('Dot3-MT · việc dữ liệu MT giao người chi nhánh khác: phụ trách xếp lịch / chốt dự kiến thi được; theo dõi chỉ xem; không liên quan 403; hồ sơ HV 403; HV khác 403', () => thu(() => {
    const em = mot(`SELECT a.id AS aid, a.student_id AS sid, a.cycle_id AS cy FROM assessment_attempts a JOIN enrollments e ON e.student_id = a.student_id AND e.status = 'active'
        WHERE e.class_id = ? AND a.cycle_id IS NOT NULL ORDER BY a.id LIMIT 1`, lop);
    assert(em, 'seed: cần một lượt MT có lộ trình ở MB FT 101');
    const khac = mot(`SELECT a.id AS aid, a.student_id AS sid FROM assessment_attempts a WHERE a.student_id != ? ORDER BY a.id LIMIT 1`, em.sid);
    const pt = taiKhoan('mtpt', 'teacher', 'CP'), xem = taiKhoan('mtxem', 'teacher', 'CP'), la = taiKhoan('mtla', 'teacher', 'CP');
    const ctx = { studentId: em.sid };
    const { choSuaLichTest } = moSua;
    assert(!choSuaLichTest(pt, ctx) && ma(() => at.attemptDetail(pt, em.aid)) === 403, 'trước khi giao: không sửa, không xem');
    const luc = new Date().toISOString();
    /* Dòng cũ chưa có hv_id: HV đọc từ khoá. */
    const id = conn.prepare(`INSERT INTO viec_khoa (loai, khoa, tao_luc, phu_trach_id) VALUES ('mt_trung', ?, ?, ?)`).run(`mt-trung:${em.sid}:1`, luc, pt.userId).lastInsertRowid;
    conn.prepare(`INSERT INTO viec_theo_doi (loai, ref_id, user_id, luc) VALUES ('k:mt_trung', ?, ?, ?)`).run(id, xem.userId, luc);
    xoaNho();
    assert(choSuaLichTest(pt, ctx), 'phụ trách: sửa được lịch Test của HV đó');
    assert(ma(() => at.attemptDetail(pt, em.aid)) === 200, 'phụ trách: mở được lượt');
    assert(at.attemptDetail(pt, em.aid).viewer?.canPlanWeek === true, 'phụ trách: lượt có cờ canPlanWeek (thấy nút dời / xếp lịch)');
    assert(at.attemptDetail(xem, em.aid).viewer?.canPlanWeek === false, 'theo dõi: không cờ canPlanWeek');
    assert(!choSuaLichTest(xem, ctx) && ma(() => at.attemptDetail(xem, em.aid)) === 200, 'theo dõi: xem được, không sửa');
    assert(!choSuaLichTest(la, ctx) && ma(() => at.attemptDetail(la, em.aid)) === 403, 'không liên quan: 403');
    if (khac) assert(!choSuaLichTest(pt, { studentId: khac.sid }) && ma(() => at.attemptDetail(pt, khac.aid)) === 403, 'HV khác: 403');
    assert(ma(() => hs.studentProfile(pt, em.sid)) === 403, 'hồ sơ HV: 403');
    /* Nhập dự kiến thi: chỉ người phụ trách dòng du_kien_thi (khoá `moc:` nối Case) chốt được — chưa giao → 403. */
    assert(ma(() => lt.luuLichThi(pt, em.cy, { ghiChu: 'thu' })) === 403, 'chưa giao Nhập dự kiến thi: 403');
    conn.prepare(`INSERT INTO viec_khoa (loai, khoa, tao_luc, phu_trach_id, hv_id) VALUES ('du_kien_thi', 'moc:999999', ?, ?, ?)`).run(luc, pt.userId, em.sid);
    xoaNho();
    assert(ma(() => lt.luuLichThi(pt, em.cy, { ghiChu: 'thu' })) === 200, 'phụ trách Nhập dự kiến thi: chốt được');
    assert(ma(() => lt.luuLichThi(xem, em.cy, { ghiChu: 'thu2' })) === 403, 'theo dõi: không chốt');
  }));

  /* ---------------------------------------------------------------- Việc 2 · cổng đọc cho người của việc */
  const emLop = (cid: number) => mot(`SELECT student_id AS s FROM enrollments WHERE class_id = ? AND status = 'active' ORDER BY student_id LIMIT 1`, cid)?.s as number;

  check('Dot3-2a · theo dõi Nhập điểm: đúng lớp · bài · tuần 200 (chỉ xem); tuần khác 403; hồ sơ HV 403; bị gỡ 403; người không liên quan 403', () => thu(() => {
    const [, cid, kind, per] = /^score:(\d+)\|([a-z0-9_]+)\|p(\d+)\|u\d+$/.exec(kCham)!.map((x, i) => (i === 2 ? x : Number(x))) as any[];
    const xa = taiKhoan('xadoc', 'teacher', 'CP'), la = taiKhoan('lacham', 'teacher', 'CP');
    const doc = (q: any, periodId: number) => ma(() => cham.chamSheet(q, cid, { periodId, kind }));
    assert(doc(xa, per) === 403, 'trước khi theo dõi: 403');
    td.themTheoDoiViec(P.coreTeacher, 'cham', kCham, { userIds: [xa.userId] });
    xoaNho();
    const bang = cham.chamSheet(xa, cid, { periodId: per, kind });
    assert(bang && (bang.ft || bang.thuong), 'người theo dõi phải đọc được lưới tuần của việc');
    const khac = mot('SELECT id FROM report_periods WHERE id != ? ORDER BY id LIMIT 1', per).id as number;
    assert(doc(xa, khac) === 403, 'tuần khác của lớp: 403');
    assert(ma(() => hs.studentProfile(xa, emLop(cid))) === 403, 'hồ sơ HV: 403');
    assert(doc(la, per) === 403, 'người không liên quan: 403');
    td.boTheoDoiViec(P.coreTeacher, 'cham', kCham, xa.userId);
    xoaNho();
    assert(doc(xa, per) === 403, 'bị gỡ khỏi theo dõi: 403 lại');
  }));

  check('Dot3-2e · rà bảo mật: tự nhận "người giữ" bằng khoá mang id mình (Nhập điểm, Báo cáo PH) rồi tự thêm theo dõi → 403, không đọc được lưới / bảng', () => thu(() => {
    const [, cid, kind, per] = /^score:(\d+)\|([a-z0-9_]+)\|p(\d+)\|u\d+$/.exec(kCham)!.map((x, i) => (i === 2 ? x : Number(x))) as any[];
    const ke = taiKhoan('kegia', 'teacher', 'CP');
    const gia = `score:${cid}|${kind}|p${per}|u${ke.userId}`;
    assert(ma(() => td.themTheoDoiViec(ke, 'cham', gia, { userIds: [ke.userId] })) === 403, 'tự thêm theo dõi khoá Nhập điểm giả: 403');
    xoaNho();
    assert(ma(() => cham.chamSheet(ke, cid, { periodId: per, kind })) === 403, 'không đọc được lưới');
    assert(ma(() => cham.chamSheet(ke, cid, { periodId: per, kind: '*' })) === 403, 'kind GLOB: 403');
    if (kBc) {
      const t = kBc.split(':'), lop = Number(t[2]), dot = t.slice(3).join(':');
      assert(ma(() => td.themTheoDoiViec(ke, 'bc_ph', `bc-ph:${ke.userId}:${lop}:${dot}`, { userIds: [ke.userId] })) === 403, 'tự thêm theo dõi khoá Báo cáo PH giả: 403');
      xoaNho();
      assert(ma(() => bc.trangBaoCaoPh(ke, lop, dot)) === 403, 'không đọc được bảng Báo cáo PH');
    }
  }));

  check('Dot3-2b · Case: người theo dõi đọc đúng Case (không sửa), người làm ở chi nhánh khác đọc + sửa được (Việc 3); Case khác / hồ sơ HV / bị gỡ / không liên quan 403', () => thu(() => {
    const xa = taiKhoan('xacase', 'teacher', 'CP'), chu = taiKhoan('chucase', 'teacher', 'CP'), la = taiKhoan('lacase', 'teacher', 'CP');
    const khac = mot('SELECT id FROM sos_cases WHERE id != ? ORDER BY id LIMIT 1', caseId).id as number;
    assert(ma(() => cases.caseDetail(xa, caseId)) === 403, 'trước khi theo dõi: 403');
    td.themTheoDoiViec(P.mbManager, 'case', String(caseId), { userIds: [xa.userId] });
    xoaNho();
    assert(ma(() => cases.caseDetail(xa, caseId)) === 200, 'người theo dõi đọc được Case');
    assert(ma(() => cases.caseDetail(xa, khac)) === 403, 'Case khác: 403');
    assert(ma(() => hs.studentProfile(xa, mot('SELECT student_id AS s FROM sos_cases WHERE id = ?', caseId).s)) === 403, 'hồ sơ HV: 403');
    assert(ma(() => cases.caseDetail(la, caseId)) === 403, 'người không liên quan: 403');
    td.boTheoDoiViec(P.mbManager, 'case', String(caseId), xa.userId);
    xoaNho();
    assert(ma(() => cases.caseDetail(xa, caseId)) === 403, 'bị gỡ: 403 lại');
    const cu = mot('SELECT owner_user_id AS u FROM sos_cases WHERE id = ?', caseId).u ?? null;
    owner.doiChuCase(P.mbManager, caseId, { ownerId: chu.userId, ownerCu: cu });
    xoaNho();
    assert(ma(() => cases.caseDetail(chu, caseId)) === 200, 'người làm Case ở chi nhánh khác đọc được Case');
    /* Việc 3: người làm Case được giao làm được Case (sửa mô tả); người theo dõi không. */
    assert(ma(() => cases.suaCase(chu, caseId, { title: 'Ghi thử Đợt 3' })) === 200, 'người làm Case sửa được Case');
    assert(mot('SELECT title AS o FROM sos_cases WHERE id = ?', caseId).o === 'Ghi thử Đợt 3', 'đã lưu');
    td.themTheoDoiViec(P.mbManager, 'case', String(caseId), { userIds: [xa.userId] });
    xoaNho();
    assert(ma(() => cases.suaCase(xa, caseId, { title: 'x' })) === 403, 'người theo dõi sửa Case: 403');
  }));

  check('Dot3-2c · theo dõi Báo cáo PH: đúng đợt + phần của người viết 200, không viết; phần / đợt khác 403; không liên quan 403', () => thu(() => {
    if (!kBc) { console.log('    (Dot3-2c bỏ qua: seed không có việc Báo cáo PH của GVCN này)'); return; }
    const t = kBc.split(':'), cid = Number(t[2]), dot = t.slice(3).join(':');
    const xa = taiKhoan('xabc', 'teacher', 'CP'), la = taiKhoan('labc', 'teacher', 'CP');
    assert(ma(() => bc.trangBaoCaoPh(xa, cid, dot)) === 403, 'trước khi theo dõi: 403');
    td.themTheoDoiViec(P.coreTeacher, 'bc_ph', kBc, { userIds: [xa.userId] });
    xoaNho();
    const trang = bc.trangBaoCaoPh(xa, cid, dot);
    assert(trang.dsDot.every((d: any) => d.ma === dot), `chỉ đợt của việc: ${trang.dsDot.map((d: any) => d.ma)}`);
    const cuaGv = trang.phan.filter((x: any) => x.gv.some((g: any) => g.id === P.coreTeacher.userId)).map((x: any) => x.khoa) as string[];
    assert(cuaGv.length > 0, 'phải có phần của người viết');
    const ph = bc.phanBaoCaoPh(xa, cid, dot, cuaGv[0]);
    assert(ph.viet === false, 'người theo dõi chỉ xem');
    const khacPh = trang.phan.find((x: any) => !cuaGv.includes(x.khoa))?.khoa;
    if (khacPh) assert(ma(() => bc.phanBaoCaoPh(xa, cid, dot, khacPh)) === 403, 'phần của người khác: 403');
    assert(ma(() => bc.trangBaoCaoPh(la, cid, dot)) === 403, 'người không liên quan: 403');
    td.boTheoDoiViec(P.coreTeacher, 'bc_ph', kBc, xa.userId);
    xoaNho();
    assert(ma(() => bc.trangBaoCaoPh(xa, cid, dot)) === 403, 'bị gỡ: 403 lại');
  }));

  check('Dot3-2d · người được giao Kỳ vọng / Xác nhận cấp bậc ở chi nhánh khác đọc đúng panel; lớp khác / hồ sơ HV / không liên quan 403', () => thu(() => {
    const fou = classId('MB FOU 12') as number, khacFou = mot(`SELECT id FROM classes WHERE id NOT IN (?, ?) AND programme_code = (SELECT programme_code FROM classes WHERE id = ?) ORDER BY id LIMIT 1`, fou, lop, fou)?.id as number | undefined;
    const ql = taiKhoan('xakv', 'manager', 'CP'), la = taiKhoan('lakv', 'manager', 'CP');
    assert(ma(() => kv.panelKyVong(ql, fou)) === 403, 'Kỳ vọng trước khi giao: 403');
    ghiDe.doiGhiDe(P.mbManager, 'ky_vong', { khoa: `kyvong:${fou}`, userId: ql.userId, phuTrachCu: null });
    xoaNho();
    assert(ma(() => kv.panelKyVong(ql, fou)) === 200, 'người được giao Kỳ vọng đọc được panel');
    if (khacFou) assert(ma(() => kv.panelKyVong(ql, khacFou)) === 403, 'Kỳ vọng lớp khác: 403');
    assert(ma(() => kv.panelKyVong(la, fou)) === 403, 'Kỳ vọng: người không liên quan 403');
    /* Bấm thử Đợt 3: mở việc từ Công việc / tin (`/my-work/mo`) — người được giao + người theo dõi ở chi nhánh khác mở được; người không liên quan 403. */
    /* Dựng một dòng Kỳ vọng (như Dọn-a 6b): HV lớp BE có lệnh lên Fast Track đang chờ + MT0 chưa đạt. */
    const be = classId('MB BE 04') as number;
    const emK = mot(`SELECT e.student_id AS sid, (SELECT id FROM learning_cycles WHERE student_id = e.student_id ORDER BY id DESC LIMIT 1) AS cy FROM enrollments e
        WHERE e.class_id = ? AND e.status = 'active' ORDER BY e.student_id LIMIT 1`, be);
    const homNay = t.TODAY as string, luc0 = new Date().toISOString();
    conn.prepare(`INSERT INTO lenh_chuyen_lop (student_id, lop_nguon_id, lop_dich_id, huong, boi_canh, tuan_bat_dau, nguoi_ra_lenh, ngay_ra_lenh, trang_thai, tao_luc)
      VALUES (?, ?, ?, 'fast_track', 'cuoi-khoa', ?, ?, ?, 'cho', ?)`).run(emK.sid, be, lop, weekMod.mondayOf(t.addDays(homNay, 7)), P.mbManager.userId, homNay, luc0);
    const aK = Number(conn.prepare(`INSERT INTO assessment_attempts (cycle_id, student_id, attempt_no, kind, class_id, status, created_at) VALUES (?, ?, 0, 'mt0', ?, 'planned', ?)`)
      .run(emK.cy, emK.sid, be, luc0).lastInsertRowid);
    for (const k of ['listening', 'reading', 'writing1', 'writing2', 'speaking']) conn.prepare('INSERT INTO assessment_scores (attempt_id, skill, band) VALUES (?,?,?)').run(aK, k, 3.5);
    const qlKv = taiKhoan('qlkv', 'manager', 'CP'), tdKv = taiKhoan('tdkv', 'teacher', 'CP');
    ghiDe.doiGhiDe(P.mbManager, 'ky_vong', { khoa: `kyvong:${be}`, userId: qlKv.userId, phuTrachCu: null });
    td.themTheoDoiKhoa(P.mbManager, 'ky_vong', `kyvong:${be}`, { userIds: [tdKv.userId] });
    xoaNho();
    const moKv = (u: any) => ma(() => mv.moViecTheoKhoa(u, `kyvong:${be}`));
    assert(moKv(P.mbManager) === 200, 'tiền đề: Head mở được dòng Kỳ vọng');
    assert(moKv(qlKv) === 200, 'người được giao Kỳ vọng (chi nhánh khác) mở được việc (/my-work/mo)');
    assert(moKv(tdKv) === 200 && ma(() => kv.panelKyVong(tdKv, be)) === 200, 'người theo dõi Kỳ vọng mở được việc + panel');
    assert(!mv.moViecTheoKhoa(tdKv, `kyvong:${be}`).doiNguoi, 'người theo dõi không có nút đổi người của Head');
    assert((mv.moViecTheoKhoa(P.mbManager, `kyvong:${be}`) as any).khanDuoc === true && !(mv.moViecTheoKhoa(tdKv, `kyvong:${be}`) as any).khanDuoc,
      'mở bằng link (/my-work/mo): Head có Khẩn như ở Tất cả; người theo dõi không');   // bấm thử Đợt 3
    assert(ma(() => bl.nguoiNhac(tdKv, 'ky_vong', be)) === 200, 'người theo dõi bình luận được (cổng Bình luận)');
    const ttd = td.nhomTheoDoiViec(tdKv).flatMap((g: any) => g.mo).find((d: any) => d.khoa === `kyvong:${be}`);
    assert(ttd && ttd.trangThai === 'mo', `Đang theo dõi: dòng Kỳ vọng còn mở (gom lượt) ${JSON.stringify(ttd)}`);
    assert(moKv(la) === 403, 'mở Kỳ vọng: người không liên quan 403');
    /* Bấm thử Đợt 3 (ảnh t2): HV đã sang FT → dòng Kỳ vọng khoá theo lớp FT (`lopKyVong`), panel đọc lớp nguồn — người của dòng FT vẫn mở được panel. */
    const ftKv = taiKhoan('ftkv', 'teacher', 'CP');
    conn.prepare(`INSERT INTO viec_khoa (loai, khoa, tao_luc, phu_trach_id) VALUES ('ky_vong', ?, ?, ?)`).run(`kyvong:${lop}`, luc0, ftKv.userId);
    xoaNho();
    assert(ma(() => kv.panelKyVong(ftKv, be)) === 200, 'người của dòng Kỳ vọng theo lớp FT mở được panel lớp nguồn');
    assert(kv.panelKyVong(ftKv, be).sua === false && kv.panelKyVong(P.admin, be).sua === true, 'người theo dõi chỉ xem (sua false); Quản trị sửa được');
    const nguonKhac = mot(`SELECT id FROM classes WHERE programme_code IN ('FOU', 'BE', 'ELE') AND id NOT IN (SELECT lop_nguon_id FROM lenh_chuyen_lop
        WHERE lop_dich_id = ?1 OR student_id IN (SELECT student_id FROM enrollments WHERE class_id = ?1)) ORDER BY id LIMIT 1`, lop).id as number;
    assert(ma(() => kv.panelKyVong(ftKv, nguonKhac)) === 403, 'nhưng không mở được Kỳ vọng lớp nguồn không liên quan (403)');

    const sv = emLop(lop), svKhac = mot(`SELECT student_id AS s FROM enrollments WHERE class_id != ?1 AND status = 'active'
      AND student_id NOT IN (SELECT student_id FROM enrollments WHERE class_id = ?1 AND status = 'active') ORDER BY student_id LIMIT 1`, lop).s as number;
    assert(ma(() => lo.loYThucLop(ql, lop)) === 403 && ma(() => xl.yThucHocVien(ql, sv)) === 403, 'Khai bậc trước khi giao: 403');
    ghiDe.doiGhiDe(P.mbManager, 'khai_bac', { khoa: `khai_bac:${lop}`, userId: ql.userId, phuTrachCu: null });
    xoaNho();
    assert(ma(() => lo.loYThucLop(ql, lop)) === 200, 'người được giao Khai bậc đọc được bảng lớp');
    assert(ma(() => xl.yThucHocVien(ql, sv)) === 200, 'người được giao Khai bậc đọc được panel HV của lớp');
    assert(ma(() => xl.yThucHocVien(ql, svKhac)) === 403, 'HV lớp khác: 403');
    assert(ma(() => hs.studentProfile(ql, sv)) === 403, 'hồ sơ HV: 403');
    assert(ma(() => lo.loYThucLop(la, lop)) === 403, 'Khai bậc: người không liên quan 403');
    const moKb = (u: any) => ma(() => mv.moViecTheoKhoa(u, `khai_bac:${lop}`));
    if (moKb(P.mbManager) === 200) assert(moKb(ql) === 200, 'người được giao Khai bậc mở được việc (/my-work/mo)');
    assert(moKb(la) === 403, 'mở Khai bậc: người không liên quan 403');
  }));

  /* ---------------------------------------------------------------- Việc 3 · người được giao làm được đúng việc */
  check('Dot3-3a · người được giao Xác nhận cấp bậc (chi nhánh khác) khai được HV của lớp đó (một em + lô); lớp khác 403; người theo dõi chỉ xem, khai 403', () => thu(() => {
    const ql = taiKhoan('xakhai', 'manager', 'CP'), xem = taiKhoan('xemkhai', 'teacher', 'CP');
    const ids = (conn.prepare(`SELECT student_id AS s FROM enrollments WHERE class_id = ? AND status = 'active' ORDER BY student_id`).all(lop) as any[]).map((r) => r.s as number);
    const moKhai = ids.filter((sid) => xl.yThucHocVien(P.mbManager, sid).coTheKhai);
    assert(moKhai.length >= 2, `seed: cần ≥ 2 HV MB FT 101 chưa khai bậc (${moKhai.length})`);
    const svKhac = mot(`SELECT student_id AS s FROM enrollments WHERE class_id != ?1 AND status = 'active'
      AND student_id NOT IN (SELECT student_id FROM enrollments WHERE class_id = ?1 AND status = 'active') ORDER BY student_id LIMIT 1`, lop).s as number;
    assert(ma(() => xl.khaiBac(ql, moKhai[0], { bac: 1 })) === 403, 'trước khi giao: 403');
    ghiDe.doiGhiDe(P.mbManager, 'khai_bac', { khoa: `khai_bac:${lop}`, userId: ql.userId, phuTrachCu: null });
    xoaNho();
    assert(xl.yThucHocVien(ql, moKhai[0]).coTheKhai === true, 'panel HV: người được giao thấy nút khai');
    const co = (sid: number) => Math.max(1, xl.yThucHocVien(P.mbManager, sid).bac);   // N580: thấp hơn bậc đang có thì phải qua Head
    assert(xl.khaiBac(ql, moKhai[0], { bac: co(moKhai[0]) }).bac === co(moKhai[0]), 'khai một em');
    assert(mot(`SELECT khai_boi AS u FROM y_thuc_khai_bac WHERE student_id = ? ORDER BY id DESC LIMIT 1`, moKhai[0]).u === ql.userId, 'người khai ghi đúng');
    const kq = lo.loCapBac(ql, lop, { em: [{ studentId: moKhai[1], bac: co(moKhai[1]) }] }).em[0];
    assert(kq.ok, `khai lô: ${JSON.stringify(kq)}`);
    assert(ma(() => xl.khaiBac(ql, svKhac, { bac: 1 })) === 403, 'HV lớp khác: 403');
    /* Người theo dõi (dòng `viec_theo_doi` cùng khoá — khối Theo dõi của dòng nhắc mở ở Việc 8). */
    td.themTheoDoiKhoa(P.mbManager, 'khai_bac', `khai_bac:${lop}`, { userIds: [xem.userId] });
    xoaNho();
    const pv = xl.yThucHocVien(xem, moKhai[0]);
    assert(pv.coTheKhai === false && pv.canSuaKhai === false, 'người theo dõi chỉ xem');
    assert(lo.loYThucLop(xem, lop).em.every((e: any) => !e.capBac.duoc), 'bảng cấp bậc: người theo dõi không có ô khai');
    assert(ma(() => lo.loCapBac(xem, lop, { em: [{ studentId: moKhai[1], bac: 1 }] })) === 403, 'người theo dõi khai lô: 403');
  }));

  check('Dot3-3b · người được giao viết Báo cáo PH (chi nhánh khác) viết được đúng phần của việc; phần khác 403; người theo dõi không viết được (403)', () => thu(() => {
    if (!kBc) { console.log('    (Dot3-3b bỏ qua: seed không có việc Báo cáo PH của GVCN này)'); return; }
    const t = kBc.split(':'), cid = Number(t[2]), dot = t.slice(3).join(':');
    const xa = taiKhoan('vietbc', 'teacher', 'CP'), xem = taiKhoan('xembc', 'teacher', 'CP');
    const gd = [P.admin, P.mbManager, P.cpManager].find((u) => ma(() => ghiDe.doiGhiDe(u, 'bc_ph', { khoa: kBc, userId: xa.userId, phuTrachCu: null })) === 200);
    assert(gd, 'phải có người đổi được người viết');
    xoaNho();
    const trang = bc.trangBaoCaoPh(xa, cid, dot);
    const cuaGv = trang.phan.filter((x: any) => x.luat.some((g: any) => g.id === P.coreTeacher.userId)).map((x: any) => x.khoa) as string[];
    assert(cuaGv.length > 0, 'phải có phần của người viết gốc');
    const ph = bc.phanBaoCaoPh(xa, cid, dot, cuaGv[0]);
    assert(ph.viet === true, 'người được giao viết được');
    assert(ph.em.length > 0, 'phải có HV trong đợt');
    const sid = ph.em[0].id;
    assert(ma(() => bc.luuBaoCaoPh(xa, cid, { dot, phan: cuaGv[0], studentId: sid, muc: {}, chu: 'Ghi thử' })) === 200, 'lưu phần của việc');
    assert(mot(`SELECT sua_boi AS u FROM bao_cao_ph WHERE dot = ? AND student_id = ? AND phan = ?`, dot, sid, cuaGv[0]).u === xa.userId, 'người sửa ghi đúng');
    const khacPh = trang.phan.find((x: any) => !cuaGv.includes(x.khoa))?.khoa;
    if (khacPh) assert(ma(() => bc.luuBaoCaoPh(xa, cid, { dot, phan: khacPh, studentId: sid, muc: {}, chu: 'x' })) === 403, 'phần khác: 403');
    td.themTheoDoiViec(gd, 'bc_ph', `bc-ph:${xa.userId}:${cid}:${dot}`, { userIds: [xem.userId] });
    xoaNho();
    assert(bc.phanBaoCaoPh(xem, cid, dot, cuaGv[0]).viet === false, 'người theo dõi chỉ xem');
    assert(ma(() => bc.luuBaoCaoPh(xem, cid, { dot, phan: cuaGv[0], studentId: sid, muc: {}, chu: 'x' })) === 403, 'người theo dõi lưu: 403');
  }));

  /* ---------------------------------------------------------------- Việc 4 · "@" người chưa xem được Case / SOS */
  check('Dot3-4 · "@" GV chi nhánh khác ở Case / SOS → vào theo dõi (nguồn tag), nhận tin, đọc được đúng việc; xoá bình luận không gỡ; ô "@" có mọi người còn làm việc', () => thu(() => {
    const luot = mot('SELECT attempt_id AS a FROM sos_coordination_actions ORDER BY id LIMIT 1')?.a as number | undefined;
    for (const [loai, id, nguoi] of [['case', caseId, P.mbManager], ...(luot ? [['sos', luot, P.admin]] : [])] as [string, number, any][]) {
      const xa = taiKhoan(`nhac${loai}`, 'teacher', 'CP');
      const doc = () => ma(() => loai === 'case' ? cases.caseDetail(xa, id) : tuyen.kiemXemTuyen(xa, { loai: 'phoi_hop', khoa: String(id) }));
      assert(doc() !== 200, `${loai}: trước khi nhắc không đọc được`);
      assert(bl.nguoiNhac(nguoi, loai, id).some((n: any) => n.id === xa.userId), `${loai}: ô "@" có người chi nhánh khác`);
      const r = bl.vietBinhLuan(nguoi, loai, id, { noiDung: 'Nhờ xem giúp', nhac: [xa.userId] });
      xoaNho();
      assert(r.daThem.some((n: any) => n.id === xa.userId), `${loai}: báo đã thêm theo dõi ${JSON.stringify(r.daThem)}`);
      assert(mot('SELECT nguon FROM viec_theo_doi WHERE loai = ? AND ref_id = ? AND user_id = ?', loai, id, xa.userId)?.nguon === 'tag', `${loai}: theo dõi nguồn tag`);
      assert(mot('SELECT COUNT(*) AS n FROM notifications WHERE user_id = ? AND dedup_key = ?', xa.userId, `bl:nhac:${r.id}:${xa.userId}`).n === 1, `${loai}: nhận tin`);
      if (loai === 'case') assert(mot('SELECT duong FROM notifications WHERE user_id = ? AND dedup_key = ?', xa.userId, `bl:nhac:${r.id}:${xa.userId}`).duong === `/cong-viec?theo-doi=case:${id}&bl=${r.id}`,
        'case: tin "@" mở panel Case ở Đang theo dõi (không trỏ hồ sơ HV)');
      assert(doc() === 200, `${loai}: được nhắc thì đọc được việc`);
      assert(ma(() => hs.studentProfile(xa, mot('SELECT student_id AS s FROM sos_cases WHERE id = ?', caseId).s)) === 403, `${loai}: không mở hồ sơ HV`);
      bl.xoaBinhLuan(nguoi, r.id, true);
      xoaNho();
      assert(doc() === 200, `${loai}: xoá bình luận không gỡ theo dõi`);
    }
  }));

  /* ---------------------------------------------------------------- Việc 5 · Thi thật: "Chờ TVV chọn" (N295 ⑮) */
  check('Dot3-5 · người không chọn được Bước tiếp → coTheChon false + nguoiChon = TVV của HV (không TVV → Head chi nhánh); người chọn được → nguoiChon null', () => thu(() => {
    const ds = (conn.prepare(`SELECT c.id, s.consultant_user_id AS tvv FROM learning_cycles c JOIN students s ON s.id = c.student_id WHERE c.route IS NOT NULL ORDER BY c.id`).all() as any[]);
    const co = ds.map((r) => ({ ...r, t: bt.trangThaiBuocTiep(P.admin, r.id) })).filter((r) => r.t);
    assert(co.length > 0, 'seed: cần lộ trình có mục Bước tiếp');
    const gv = taiKhoan('btgv', 'teacher', 'CP');
    const r = co[0];
    assert(r.t.coTheChon === true && r.t.nguoiChon === null, 'QT chọn được → không có tên người chọn');
    const x = bt.trangThaiBuocTiep(gv, r.id);
    assert(x.coTheChon === false, 'GV chi nhánh khác không chọn được');
    if (r.tvv) assert(x.nguoiChon === mot('SELECT full_name AS n FROM users WHERE id = ?', r.tvv).n, `tên TVV: ${x.nguoiChon}`);
    conn.prepare('UPDATE students SET consultant_user_id = NULL WHERE id = (SELECT student_id FROM learning_cycles WHERE id = ?)').run(r.id);
    xoaNho();
    const y = bt.trangThaiBuocTiep(gv, r.id);
    const head = headCua(mot('SELECT s.branch_id AS b FROM students s JOIN learning_cycles c ON c.student_id = s.id WHERE c.id = ?', r.id).b);
    assert(head && y.nguoiChon === mot('SELECT full_name AS n FROM users WHERE id = ?', head).n, `không TVV → Head: ${y.nguoiChon}`);
  }));

  /* ---------------------------------------------------------------- Việc 7 · viec_khoa nhớ việc là gì (N294 ③) */
  check('Dot3-7 · viec_khoa ghi nhan / lop_id / hv_id lúc gắn (ghi đè, theo dõi); dòng cũ cột trống điền ở lần ghi kế, không đè; migrate chạy lại không đổi', () => thu(() => {
    const { migratePrDot3ViecKhoa } = migDot3;
    const lan: string[] = []; migratePrDot3ViecKhoa(conn, lan);
    assert(lan.length === 0, `DB dựng từ schema.sql đã đủ cột — migrate không làm gì: ${JSON.stringify(lan)}`);
    const khoa = `khai_bac:${lop}`;
    ghiDe.doiGhiDe(P.mbManager, 'khai_bac', { khoa, userId: P.mbManager.userId, phuTrachCu: null });
    const r = mot('SELECT nhan, lop_id, hv_id FROM viec_khoa WHERE loai = ? AND khoa = ?', 'khai_bac', khoa);
    assert(r.nhan && r.lop_id === lop && r.hv_id === null, `ghi đè: ${JSON.stringify(r)}`);
    /* dòng cũ (trước migrate): cột trống → lần thêm theo dõi kế điền; đã có thì không đè */
    const kb = `bc-ph:${P.coreTeacher.userId}:${lop}:W1`;
    conn.prepare("INSERT INTO viec_khoa (loai, khoa, tao_luc) VALUES ('bc_ph', ?, '2026-12-01T00:00:00Z')").run(kb);
    td.themTheoDoiViec(P.admin, 'bc_ph', kb, { userIds: [P.mbManager.userId] });
    const b = mot('SELECT nhan, lop_id FROM viec_khoa WHERE loai = ? AND khoa = ?', 'bc_ph', kb);
    assert(String(b.nhan).startsWith('Báo cáo PH') && b.lop_id === lop, `dòng cũ chưa điền: ${JSON.stringify(b)}`);
    conn.prepare("UPDATE viec_khoa SET nhan = 'Tên cũ' WHERE loai = 'bc_ph' AND khoa = ?").run(kb);
    td.themTheoDoiViec(P.admin, 'bc_ph', kb, { userIds: [P.coreTeacher.userId] });
    assert(mot('SELECT nhan FROM viec_khoa WHERE loai = ? AND khoa = ?', 'bc_ph', kb).nhan === 'Tên cũ', 'không đè tên đã nhớ');
  }));

  check('Dot3-8 · khuôn dòng nhắc theo khoá: đọc không tạo dòng; Mô tả lưu + lịch sử + Hoàn tác (409 khi cũ); theo dõi → người đó đọc được + thấy ở Đang theo dõi; người ngoài 403', () => thu(() => {
    const ten = encodeURIComponent('Tháng 12');
    const ds: [string, string][] = [['khai_bac', `khai_bac:${lop}`], ['ky_vong', `kyvong:${lop}`], ['bc_ph_dot', `bc-dot:${MB}:2026-12-31:${ten}`], ['no_owner', `owner:${caseId}`]];
    const xa = taiKhoan('td8', 'teacher', 'CP'), ngoai = taiKhoan('ngoai8', 'teacher', 'CP');
    for (const [loai, khoa] of ds) {
      const soKhoa = mot('SELECT COUNT(*) AS n FROM viec_khoa').n;
      const k0 = td.docKhoiKhoa(P.mbManager, loai, khoa);
      assert(k0.moTa === null && Array.isArray(k0.viecCon) && !k0.viecCon.length && k0.coTheSuaMoTa && k0.coTheSuaTheoDoi, `${loai}: khuôn trống sai: ${JSON.stringify(k0)}`);
      if (loai !== 'no_owner') assert(!k0.theoDoi.length, `${loai}: chưa ai theo dõi`);
      assert(mot('SELECT COUNT(*) AS n FROM viec_khoa').n === soKhoa, `${loai}: GET đã ghi viec_khoa`);
      assert(ma(() => td.docKhoiKhoa(ngoai, loai, khoa)) === 403, `${loai}: người ngoài đọc được`);
      assert(ma(() => td.suaMoTaKhoa(ngoai, loai, khoa, { moTa: 'x', moTaCu: null })) === 403, `${loai}: người ngoài sửa được Mô tả`);
      const k1 = td.suaMoTaKhoa(P.mbManager, loai, khoa, { moTa: 'Ghi chú A', moTaCu: null });
      assert(k1.moTa?.noiDung === 'Ghi chú A' && k1.lichSu.some((l: any) => l.truong === 'mo_ta' && l.moi === 'Ghi chú A'), `${loai}: Mô tả / lịch sử: ${JSON.stringify(k1)}`);
      if (loai !== 'no_owner') assert(mot('SELECT COUNT(*) AS n FROM viec_khoa').n === soKhoa + 1, `${loai}: sửa Mô tả lần đầu phải tạo dòng viec_khoa`);
      assert(ma(() => td.suaMoTaKhoa(P.mbManager, loai, khoa, { moTa: 'B', moTaCu: null })) === 409, `${loai}: Mô tả cũ lệch phải 409`);
      assert(td.suaMoTaKhoa(P.mbManager, loai, khoa, { moTa: '', moTaCu: 'Ghi chú A' }).moTa === null, `${loai}: Hoàn tác chưa trả chữ cũ`);
      const k2 = td.themTheoDoiKhoa(P.mbManager, loai, khoa, { userIds: [xa.userId] });
      assert(k2.theoDoi.some((x: any) => x.id === xa.userId), `${loai}: chưa thêm theo dõi`);
      xoaNho();
      const kx = td.docKhoiKhoa(xa, loai, khoa);
      assert(!kx.coTheSuaMoTa && !kx.coTheSuaTheoDoi, `${loai}: người theo dõi chỉ đọc`);
      if (loai !== 'no_owner') {
        const nhom = td.nhomTheoDoiViec(xa) as any[];
        assert(nhom.some((g) => [...g.mo, ...g.vuaXong].some((d: any) => d.khoa === khoa && d.tieuDe)), `${loai}: không thấy ở Đang theo dõi: ${JSON.stringify(nhom)}`);
      }
      /* Theo dõi thêm ở khuôn này = người của việc ở cổng đọc (Việc 3): Khai bậc mở panel Ý thức HV của lớp. */
      if (loai === 'khai_bac') assert(ma(() => xl.yThucHocVien(xa, emLop(lop))) === 200, 'khai_bac: người theo dõi không mở được panel Ý thức HV');
      if (loai === 'ky_vong') assert(vk.laNguoiCuaKhoa(xa.userId, 'ky_vong', khoa) === 'theo_doi', 'ky_vong: cổng đọc không nhận người theo dõi');
      assert(td.boTheoDoiKhoa(xa, loai, khoa, xa.userId).theoDoi.every((x: any) => x.id !== xa.userId), `${loai}: tự bỏ theo dõi`);
    }
    assert(ma(() => td.docKhoiKhoa(P.mbManager, 'khai_bac', 'kyvong:1')) === 400 && ma(() => td.docKhoiKhoa(P.mbManager, 'bc_ph_dot', `bc-dot:${MB}:x`)) === 400, 'khoá sai dạng phải 400');
  }));

  check('Dot3-a · panel dòng nhắc Khai bậc / Kỳ vọng: ô Phụ trách đổi tại chỗ — Head coThe, người theo dõi không; đổi xong khối có người mới; người ngoài 403', () => thu(() => {
    const xa = taiKhoan('pta', 'manager', 'CP'), tdA = taiKhoan('tda', 'teacher', 'CP'), ngoai = taiKhoan('ngoaia', 'teacher', 'CP');
    for (const [loai, khoa] of [['khai_bac', `khai_bac:${lop}`], ['ky_vong', `kyvong:${lop}`]] as const) {
      const k0 = td.docKhoiKhoa(P.mbManager, loai, khoa);
      assert(k0.ghiDe && k0.ghiDe.coThe === true && k0.ghiDe.pt === null, `${loai}: Head phải đổi được, chưa ghi đè: ${JSON.stringify(k0.ghiDe)}`);
      td.themTheoDoiKhoa(P.mbManager, loai, khoa, { userIds: [tdA.userId] }); xoaNho();
      assert(td.docKhoiKhoa(tdA, loai, khoa).ghiDe?.coThe === false, `${loai}: người theo dõi không đổi được người`);
      assert(ma(() => ghiDe.doiGhiDe(tdA, loai, { khoa, userId: tdA.userId, phuTrachCu: null })) === 403, `${loai}: người theo dõi tự giao 403`);
      assert(ma(() => ghiDe.doiGhiDe(ngoai, loai, { khoa, userId: ngoai.userId, phuTrachCu: null })) === 403, `${loai}: người ngoài đổi người 403`);
      ghiDe.doiGhiDe(P.mbManager, loai, { khoa, userId: xa.userId, phuTrachCu: null }); xoaNho();
      const k1 = td.docKhoiKhoa(P.mbManager, loai, khoa);
      assert(k1.ghiDe?.pt?.id === xa.userId && k1.ghiDe.pt.ten, `${loai}: khối chưa có người mới: ${JSON.stringify(k1.ghiDe)}`);
      assert(ma(() => ghiDe.doiGhiDe(P.mbManager, loai, { khoa, userId: null, phuTrachCu: ngoai.userId })) === 409, `${loai}: Hoàn tác với người cũ lệch phải 409`);
    }
    assert(td.docKhoiKhoa(P.mbManager, 'bc_ph_dot', `bc-dot:${MB}:2026-12-31:${encodeURIComponent('Tháng 12')}`).ghiDe === undefined, 'Theo dõi BC đợt: không có ghi đè');
  }));

  check('Dot3-f · panel Viết Báo cáo PH: Head đổi người viết tại chỗ, về mặc định; GV viết / người ngoài 403', () => thu(() => {
    if (!kBc) return;
    const xa = taiKhoan('ptf', 'teacher', 'CP'), ngoai = taiKhoan('ngoaif', 'teacher', 'CP');
    assert(ma(() => ghiDe.doiGhiDe(P.coreTeacher, 'bc_ph', { khoa: kBc, userId: xa.userId, phuTrachCu: null })) === 403, 'GV viết tự giao cho người khác: 403');
    assert(ma(() => ghiDe.doiGhiDe(ngoai, 'bc_ph', { khoa: kBc, userId: ngoai.userId, phuTrachCu: null })) === 403, 'người ngoài: 403');
    const cid = Number(kBc.split(':')[2]), dong = () => mot('SELECT COUNT(*) AS n FROM bao_cao_ph_nguoi WHERE class_id = ? AND user_id = ?', cid, xa.userId).n as number;
    const r = ghiDe.doiGhiDe(P.mbManager, 'bc_ph', { khoa: kBc, userId: xa.userId, phuTrachCu: null }); xoaNho();
    assert(dong() > 0 && r.phuTrach.id === xa.userId, 'người viết đã lưu');
    ghiDe.doiGhiDe(P.mbManager, 'bc_ph', { khoa: r.khoa, userId: null, phuTrachCu: xa.userId }); xoaNho();
    assert(dong() === 0, 'về mặc định');
  }));

  check('Dot3-9 · việc con của dòng nhắc: gắn khoá (cha_loai khoa); người nhận theo dõi việc chính (trừ người phụ trách dòng); khuôn có việc con; ‹ việc chính; dòng Công việc; xong hết không tự xong; xoá thì thôi theo dõi; người ngoài 403', () => thu(() => {
    const vh: any = vhMod;
    const khoa = `khai_bac:${lop}`;
    const xa = taiKhoan('con9', 'teacher', 'CP'), ngoai = taiKhoan('ngoai9', 'teacher', 'CP');
    const tao = (p: any, o: object = {}) => vh.createMgmtTask(p, { title: 'Gọi PH nhắc khai', chaLoai: 'khoa', chaKhoa: { loai: 'khai_bac', khoa }, assigneeUserId: xa.userId, due: '2026-12-30', ...o });
    assert(ma(() => tao(ngoai)) === 403, 'người ngoài thêm việc con: 403');
    assert(ma(() => tao(P.mbManager, { chaKhoa: { loai: 'khai_bac', khoa: 'kyvong:1' } })) === 400, 'khoá sai dạng: 400');
    const t1 = tao(P.mbManager);
    const kid = mot(`SELECT id FROM viec_khoa WHERE loai = 'khai_bac' AND khoa = ?`, khoa)?.id as number;
    const r = mot('SELECT cha_loai, cha_id FROM tasks WHERE id = ?', t1.id);
    assert(kid && r.cha_loai === 'khoa' && r.cha_id === kid, `việc con phải gắn khoá: ${JSON.stringify(r)}`);
    xoaNho();
    assert(td.laTheoDoi(xa.userId, 'khai_bac', khoa), 'người nhận việc con tự vào theo dõi việc chính (N287 ④)');
    const k = td.docKhoiKhoa(P.mbManager, 'khai_bac', khoa);
    assert(k.quanViecCon === true && k.viecCon.some((c: any) => c.id === t1.id && c.ten === 'Gọi PH nhắc khai' && c.nguoi), `khuôn thiếu việc con: ${JSON.stringify(k.viecCon)}`);
    assert(td.docKhoiKhoa(xa, 'khai_bac', khoa).quanViecCon === false, 'người theo dõi không thêm việc con');
    const ct = vh.mgmtTaskDetail(xa, t1.id);
    assert(ct.chaViec?.loai === 'k:khai_bac' && ct.chaViec.khoa === khoa && ct.chaViec.moDuoc && /Xác nhận cấp bậc/.test(ct.chaViec.ten), `‹ việc chính sai: ${JSON.stringify(ct.chaViec)}`);
    assert(ma(() => vh.mgmtTaskDetail(ngoai, t1.id)) === 403, 'người ngoài đọc việc con: 403');
    const w = mw.myWork(xa, {}) as any;
    const dongCon = [...(w.items ?? []), ...(w.dong ?? [])].find((x: any) => x.key === `mgmt:${t1.id}`);
    assert(dongCon && /Xác nhận cấp bậc/.test(dongCon.contextLabel ?? ''), `dòng việc con thiếu tên việc chính: ${JSON.stringify(dongCon)}`);
    const t2 = tao(P.mbManager, { title: 'Việc con 2' });
    const tt0 = td.docKhoiKhoa(P.mbManager, 'khai_bac', khoa, { tt: true }).trangThai;
    assert(tt0 && typeof tt0.mo === 'boolean', `thiếu trạng thái: ${JSON.stringify(tt0)}`);
    for (const id of [t1.id, t2.id]) vh.updateMgmtTask(xa, id, { progress: 'done' });
    xoaNho();
    assert(td.docKhoiKhoa(P.mbManager, 'khai_bac', khoa, { tt: true }).trangThai.mo === tt0.mo, 'việc con xong hết: việc chính không tự đổi trạng thái');
    assert(mot('SELECT COUNT(*) AS n FROM viec_khoa WHERE id = ?', kid).n === 1, 'dòng việc chính còn');
    const pt = taiKhoan('pt9', 'teacher', 'MB').userId;
    ghiDe.doiGhiDe(P.mbManager, 'khai_bac', { khoa, userId: pt, phuTrachCu: mot('SELECT phu_trach_id AS p FROM viec_khoa WHERE id = ?', kid).p ?? null }); xoaNho();
    const t4 = tao(P.mbManager, { title: 'Việc con 4', assigneeUserId: pt }); xoaNho();
    assert(!td.laTheoDoi(pt, 'khai_bac', khoa), 'người phụ trách dòng nhận việc con: không vào Theo dõi dòng của mình');
    vh.xoaViec(P.mbManager, t4.id); xoaNho();
    const t3 = tao(P.mbManager, { title: 'Việc con 3' });
    vh.xoaViec(P.mbManager, t3.id); xoaNho();
    assert(td.laTheoDoi(xa.userId, 'khai_bac', khoa), 'còn việc con khác: vẫn theo dõi');
    vh.xoaViec(P.mbManager, t2.id); vh.xoaViec(P.mbManager, t1.id); xoaNho();   // như N287-35: lần theo dõi gắn giờ tạo việc con đầu
    assert(!td.laTheoDoi(xa.userId, 'khai_bac', khoa), 'xoá hết việc con: thôi theo dõi việc chính');
  }));
}
