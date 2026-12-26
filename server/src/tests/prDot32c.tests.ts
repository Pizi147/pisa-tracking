/**
 * Đợt 32c (N461, chủ SP 25/12): Admin đổi GV của lớp trong chi nhánh mình — GVCN, GV bộ môn, hẹn tuần, đổi mốc, huỷ hẹn, Hoàn tác, góc Phân công GV.
 * Quyền hẹp `phanCongGvDuoc`, KHÔNG phải `class.assign`: kỹ năng hồ sơ GV, gán BPXL, "Case chưa có người", chi nhánh khác đều vẫn đóng.
 * Gọi HTTP thật. Tệp độc lập (bản chép DB riêng) nên ghi thẳng.
 */
export async function runPrDot32cTests(t: any) {
  const { checkAsync, assert, conn, P, TODAY, addDays } = t;
  const accounts: any = await import('../platform/accounts.ts');
  const week: any = await import('../platform/week.ts');
  const { PERMISSIONS } = await import('../../../shared/domain/index.ts') as any;
  const { loadPrincipal, can, laAdminCua, phanCongGvDuoc } = await import('../permissions.ts') as any;
  const { caseChuaCoNguoi } = await import('../cases/owner.ts') as any;
  const { chayTrongRequest, soCauSql, xoaNho } = await import('../platform/nguCanhRequest.ts') as any;
  const { createApp } = await import('../app.ts');
  console.log('\nN461 ADMIN ĐỔI GV CỦA LỚP · đúng chi nhánh · chi nhánh khác, kỹ năng GV, gán BPXL 403');

  const hang = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const mot = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const lop = (code: string) => mot('SELECT id FROM classes WHERE code = ?', code).id as number;
  const cnCua = (code: string) => mot('SELECT id FROM branches WHERE code = ?', code).id as number;
  const FT = lop('MB FT 101'), FT2 = lop('MB FT 102'), CP = lop('CP FT 110');
  const XONG = mot(`SELECT id FROM classes WHERE status = 'finished' AND branch_id = ?`, cnCua('MB')).id as number;
  const MB = cnCua('MB'), CN_CP = cnCua('CP');

  let soTk = 0;
  const taiKhoan = (roles: { role: string; branches: string[] }[]) => accounts.createAccount(P.admin, { email: `d32c.${++soTk}${accounts.EMAIL_SUFFIX}`, password: `matkhau-d32c-${soTk}`,
    fullName: `D32c ${roles.map((r) => r.role).join('+')} ${soTk}`, roles }).userId as number;
  const vai = (role: string, ...cn: string[]) => taiKhoan([{ role, branches: cn }]);
  const ad = vai('office_admin', 'MB'), adCp = vai('office_admin', 'CP'), tvv = vai('consultant', 'MB'), cx = vai('cx'), gv1 = vai('teacher', 'MB'), gv2 = vai('teacher', 'MB'), gvCp = vai('teacher', 'CP');
  const head = P.mbManager.userId as number;

  const may = createApp().listen(0);
  const goc = `http://127.0.0.1:${(may.address() as any).port}/api`;
  const ck = new Map<number, string>();
  const goi = async (u: number, method: string, url: string, body?: unknown): Promise<{ status: number; json: any }> => {
    if (!ck.has(u)) {
      const s = await fetch(`${goc}/demo/session`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ userId: u }) });
      ck.set(u, (s.headers.get('set-cookie') ?? '').split(';')[0]);
    }
    const r = await fetch(`${goc}${url}`, { method, headers: { 'content-type': 'application/json', cookie: ck.get(u)! }, body: body === undefined ? undefined : JSON.stringify(body) });
    return { status: r.status, json: await r.json().catch(() => null) };
  };
  const duoc = (r: { status: number; json: any }, viec: string) => { assert(r.status === 200, `${viec}: ${r.status} ${JSON.stringify(r.json?.error ?? r.json)}`); return r.json; };
  const chan = (r: { status: number; json: any }, viec: string) => assert(r.status === 403, `${viec}: phải 403, được ${r.status} ${JSON.stringify(r.json?.error ?? null)}`);
  const slots = (l: number) => hang(`SELECT user_id, skill, is_core FROM teacher_assignments WHERE class_id = ? AND status = 'active'`, l).map((r) => ({ userId: r.user_id, skill: r.skill, isCore: r.is_core === 1 }));
  const doi = (l: number, khoa: string, u: number) => [...slots(l).filter((x) => (x.isCore ? 'gvcn' : x.skill) !== khoa),
    khoa === 'gvcn' ? { userId: u, skill: null, isCore: true } : { userId: u, skill: khoa, isCore: false }];
  const ai = (l: number, khoa: string) => slots(l).filter((x) => (x.isCore ? 'gvcn' : x.skill) === khoa).map((x) => x.userId).join();
  const luu = (u: number, l: number, khoa: string, moi: number, hieuLuc: unknown = { loai: 'hom-nay' }) => goi(u, 'POST', '/phan-cong/luu', { lop: [{ classId: l, slots: doi(l, khoa, moi) }], hieuLuc });
  const cho = (l: number) => hang(`SELECT * FROM doi_phan_cong WHERE class_id = ? AND trang_thai = 'cho'`, l);
  const tuan = (n: number) => ({ loai: 'tuan', tuanId: week.ensurePeriod(addDays(week.mondayOf(TODAY), 7 * n)).id as number });

  try {
    await checkAsync('D32c-1 · Admin đổi GVCN và GV bộ môn lớp chi nhánh mình; Hoàn tác về đúng người cũ; lịch sử ghi tên Admin', async () => {
      const dangDay = slots(FT).find((x) => !x.isCore && String(x.userId) !== ai(FT, 'gvcn'))!.userId;   // GVCN phải dạy ít nhất một kỹ năng của lớp
      for (const [khoa, moi] of [['gvcn', dangDay], ['reading', gv1]] as const) {
        const cu = ai(FT, khoa);
        const r = duoc(await luu(ad, FT, khoa, moi), `đổi ${khoa}`);
        assert(ai(FT, khoa) === String(moi), `${khoa} đã đổi: ${ai(FT, khoa)}`);
        const ls = duoc(await goi(ad, 'GET', `/lich-su?loai=phan-cong&id=${FT}`), 'lịch sử');
        assert(ls.dong[0].nguoi.startsWith('D32c office_admin'), `lịch sử ghi ${ls.dong[0]?.nguoi}`);
        duoc(await goi(ad, 'POST', '/phan-cong/hoan-tac', { lo: r.lo }), 'Hoàn tác');
        assert(ai(FT, khoa) === cu, `${khoa} về người cũ`);
      }
      const b = duoc(await goi(ad, 'GET', `/classes/${FT}/teachers`), 'bức tranh');
      assert(b.viewer.canAssign && b.viewer.canAssignSubject, 'panel mở để sửa');
      duoc(await goi(ad, 'PUT', `/classes/${FT}/teachers`, { slots: slots(FT), phienBan: b.phienBan }), 'PUT đường panel');
    });

    await checkAsync('D32c-2 · Admin hẹn tuần, đổi mốc, huỷ hẹn, Hoàn tác huỷ; đổi mốc "Hôm nay" thì áp ngay', async () => {
      duoc(await luu(ad, FT, 'listening', gv2, tuan(2)), 'hẹn');
      const id = cho(FT)[0]?.id;
      assert(id && cho(FT)[0].tao_boi === ad, 'lịch chờ do Admin tạo');
      duoc(await goi(ad, 'POST', '/phan-cong/cho/doi-moc', { ids: [id], hieuLuc: tuan(3) }), 'đổi mốc');
      const h = duoc(await goi(ad, 'POST', '/phan-cong/cho/huy', { ids: [id] }), 'huỷ hẹn');
      assert(!cho(FT).length, 'hết lịch chờ');
      duoc(await goi(ad, 'POST', '/phan-cong/hoan-tac', { dao: h.dao }), 'Hoàn tác huỷ');
      assert(cho(FT)[0]?.id === id, 'lịch chờ trở lại');
      chan(await goi(adCp, 'POST', '/phan-cong/cho/huy', { ids: [id] }), 'Admin chi nhánh khác huỷ');
      chan(await goi(adCp, 'POST', '/phan-cong/cho/doi-moc', { ids: [id], hieuLuc: tuan(4) }), 'Admin chi nhánh khác đổi mốc');
      const d = duoc(await goi(ad, 'POST', '/phan-cong/cho/doi-moc', { ids: [id], hieuLuc: { loai: 'hom-nay' } }), 'áp ngay');
      assert(ai(FT, 'listening') === String(gv2), 'đã áp');
      assert(!mot(`SELECT 1 FROM notifications WHERE kind = 'phan_cong_gvcn' AND entity_id = ?`, FT), 'không báo Head như khi GVCN đổi');
      duoc(await goi(ad, 'POST', '/phan-cong/hoan-tac', { dao: d.dao }), 'Hoàn tác áp ngay');
      duoc(await goi(ad, 'POST', '/phan-cong/cho/huy', { ids: [id] }), 'dọn');
    });

    await checkAsync('D32c-3 · chi nhánh khác: xem trước, lưu, lưu lẫn hai chi nhánh, PUT, Hoàn tác, góc Phân công GV → 403, không ghi gì', async () => {
      const truoc = JSON.stringify([slots(FT), slots(CP)]);
      const than = { lop: [{ classId: CP, slots: doi(CP, 'reading', gvCp) }], hieuLuc: { loai: 'hom-nay' } };
      chan(await goi(ad, 'POST', '/phan-cong/luu', than), 'lưu');
      chan(await goi(ad, 'POST', '/phan-cong/xem-truoc', than), 'xem trước');
      chan(await goi(ad, 'POST', '/phan-cong/luu', { ...than, lop: [{ classId: FT, slots: doi(FT, 'reading', gv1) }, ...than.lop] }), 'lưu lẫn hai chi nhánh');
      chan(await goi(ad, 'PUT', `/classes/${CP}/teachers`, { slots: slots(CP), phienBan: 'x' }), 'PUT');
      chan(await goi(ad, 'GET', `/hoc-vien-lop/phan-cong?branchId=${CN_CP}`), 'góc chi nhánh khác');
      assert(JSON.stringify([slots(FT), slots(CP)]) === truoc, 'không ghi gì');
      const r = duoc(await luu(head, FT, 'reading', gv1), 'Head đổi');
      chan(await goi(adCp, 'POST', '/phan-cong/hoan-tac', { lo: r.lo }), 'Admin chi nhánh khác Hoàn tác');
      duoc(await goi(ad, 'POST', '/phan-cong/hoan-tac', { lo: r.lo }), 'Admin chi nhánh Hoàn tác');
    });

    await checkAsync('D32c-4 · góc Phân công GV + danh sách GV: chỉ chi nhánh của Admin', async () => {
      const g = duoc(await goi(ad, 'GET', '/hoc-vien-lop/phan-cong'), 'góc');
      assert(g.sua === true && g.chiNhanh?.id === MB && g.lop.some((l: any) => l.id === FT) && !g.lop.some((l: any) => l.id === CP), `góc: ${JSON.stringify([g.sua, g.chiNhanh])}`);
      const ds = duoc(await goi(ad, 'GET', '/ref/teachers'), 'danh sách GV') as any[];
      assert(ds.some((x) => x.id === gv1) && !ds.some((x) => x.id === gvCp), 'có GV MB, không GV CP');
      assert(duoc(await goi(ad, 'GET', `/ref/teachers?branchId=${CN_CP}`), 'hỏi chi nhánh khác').length === 0, 'chi nhánh khác: rỗng');
      const nhieu = vai('office_admin', 'MB', 'CP');
      assert(duoc(await goi(nhieu, 'GET', '/hoc-vien-lop/phan-cong'), 'hai chi nhánh').canChonChiNhanh === true, 'Admin hai chi nhánh: chọn chi nhánh');
    });

    /* N499 ① (chủ SP 26/12): Admin mở lại được lớp trong chi nhánh mình nên đi đường của Head (hỏi Mở lại → lưu: prDot39e D39e-11). */
    await checkAsync('D32c-5 · lớp đã kết thúc: Admin đúng chi nhánh có nút Đổi, lưu thì hỏi Mở lại lớp (N499 ①); Admin chi nhánh khác 403 ngay', async () => {
      const gui = { lop: [{ classId: XONG, slots: [] }], hieuLuc: { loai: 'hom-nay' } };
      chan(await goi(adCp, 'POST', '/phan-cong/luu', gui), 'Admin chi nhánh khác');
      const r = await goi(ad, 'POST', '/phan-cong/luu', gui);
      assert(r.status === 409, `Admin: phải hỏi Mở lại lớp, được ${r.status}`);
      const h = duoc(await goi(ad, 'GET', `/classes/${XONG}/overview`), 'hồ sơ lớp');
      assert(h.viewer.canAssign === true && h.viewer.canAssignSubject === true, 'nút Đổi');
      assert(duoc(await goi(ad, 'GET', `/classes/${XONG}/teachers`), 'bức tranh').viewer.canAssign === true, 'panel sửa được');
    });

    await checkAsync('D32c-6 · Admin KHÔNG được mở thêm: kỹ năng hồ sơ GV, gán BPXL, "Case chưa có người", class.assign', async () => {
      const kn = () => JSON.stringify(hang('SELECT skill FROM user_skills WHERE user_id = ? ORDER BY skill', gv1));
      const truoc = kn();
      chan(await goi(ad, 'PUT', `/admin/accounts/${gv1}/skills`, { skills: ['reading'] }), 'sửa kỹ năng GV');
      assert(kn() === truoc, 'kỹ năng giữ nguyên');
      const bp = vai('scheduler', 'MB');
      chan(await goi(ad, 'POST', `/classes/${FT}/xep-lich`, { userId: bp, cu: null }), 'gán BPXL');
      const h = duoc(await goi(ad, 'GET', `/classes/${FT}/overview`), 'hồ sơ lớp').viewer;
      assert(h.canAssign === true && h.canAssignSubject === true && h.canGanXepLich === false, `cờ Admin: ${JSON.stringify([h.canAssign, h.canAssignSubject, h.canGanXepLich])}`);
      const hh = duoc(await goi(head, 'GET', `/classes/${FT}/overview`), 'hồ sơ lớp (Head)').viewer;
      assert(hh.canAssign === true && hh.canGanXepLich === true, 'Head giữ cả hai cờ');
      /* Một Case MB mất chủ: Head thấy dòng, Admin không. */
      const c = mot(`SELECT sc.id FROM sos_cases sc JOIN enrollments e ON e.student_id = sc.student_id AND e.status = 'active' JOIN students s ON s.id = sc.student_id
        WHERE sc.status != 'done' AND sc.tam = 0 AND e.class_id IN (?, ?) LIMIT 1`, FT, FT2);
      conn.prepare('UPDATE sos_cases SET owner_user_id = NULL WHERE id = ?').run(c.id);
      xoaNho();
      assert(caseChuaCoNguoi(loadPrincipal(head)).some((x: any) => x.id === c.id), 'Head thấy Case chưa có người');
      assert(caseChuaCoNguoi(loadPrincipal(ad)).length === 0, 'Admin không');
      const nhom = (j: any) => j.dong.filter((d: any) => d.group === 'no_owner').length;
      assert(nhom(duoc(await goi(head, 'GET', '/my-work'), 'việc Head')) > 0 && nhom(duoc(await goi(ad, 'GET', '/my-work'), 'việc Admin')) === 0, 'Công việc: chỉ Head có dòng');
      const p = loadPrincipal(ad);
      assert(!can(p, PERMISSIONS.CLASS_ASSIGN, { classId: FT }) && laAdminCua(p, { classId: FT }) && phanCongGvDuoc(p, { classId: FT }) && !phanCongGvDuoc(p, { classId: CP }), 'quyền hẹp');
      assert(!mot(`SELECT 1 FROM role_permissions rp JOIN roles r ON r.id = rp.role_id JOIN permissions q ON q.id = rp.permission_id WHERE r.key = 'office_admin' AND q.key = 'class.assign'`), 'role_permissions không có class.assign');
    });

    await checkAsync('D32c-7 · hai vai Admin MB + GVCN lớp CP: đúng hợp hai quyền', async () => {
      const u = taiKhoan([{ role: 'office_admin', branches: ['MB'] }, { role: 'teacher', branches: ['CP'] }]);
      const bo = ['gvcn', 'listening', 'reading'];
      duoc(await goi(P.admin.userId, 'POST', '/phan-cong/luu', { lop: [{ classId: CP, slots: [...slots(CP).filter((x) => !bo.includes(x.isCore ? 'gvcn' : x.skill)),
        { userId: u, skill: null, isCore: true }, { userId: u, skill: 'listening', isCore: false }, { userId: u, skill: 'reading', isCore: false }] }], hieuLuc: { loai: 'hom-nay' } }), 'xếp làm GVCN lớp CP');
      const dangDay = slots(FT).find((x) => !x.isCore && String(x.userId) !== ai(FT, 'gvcn'))!.userId;
      const r = duoc(await luu(u, FT, 'gvcn', dangDay), 'đổi GVCN lớp MB (vai Admin)');
      duoc(await goi(u, 'POST', '/phan-cong/hoan-tac', { lo: r.lo }), 'Hoàn tác');
      const s = duoc(await luu(u, CP, 'reading', gvCp), 'đổi GV bộ môn lớp CP (vai GVCN)');
      duoc(await goi(u, 'POST', '/phan-cong/hoan-tac', { lo: s.lo }), 'Hoàn tác');
      chan(await luu(u, CP, 'gvcn', slots(CP).find((x) => x.userId !== u)!.userId), 'đổi GVCN lớp CP');
      const ds = duoc(await goi(u, 'GET', `/ref/teachers?classId=${CP}`), 'danh sách GV cho lớp mình chủ nhiệm') as any[];
      assert(ds.some((x) => x.id === gvCp) && !ds.some((x) => x.id === gv1), 'GV chi nhánh của lớp đó');
    });

    await checkAsync('D32c-8 · vai khác như cũ: TVV, CX, GV không dạy lớp 403; GVCN chỉ đổi GV bộ môn; CX xem góc, không sửa', async () => {
      for (const [ten, u] of [['TVV', tvv], ['CX', cx], ['GV', gv2]] as const) {
        chan(await luu(u, FT, 'reading', gv1), `${ten} đổi GV`);
        if (ten !== 'CX') chan(await goi(u, 'GET', '/hoc-vien-lop/phan-cong'), `${ten} mở góc`);
        chan(await goi(u, 'GET', '/ref/teachers'), `${ten} danh sách GV`);
      }
      assert(duoc(await goi(cx, 'GET', `/hoc-vien-lop/phan-cong?branchId=${MB}`), 'CX mở góc').sua === false, 'CX chỉ xem');
      const gvcn = Number(ai(FT, 'gvcn'));
      chan(await luu(gvcn, FT, 'gvcn', gv1), 'GVCN đổi GVCN');
      const r = duoc(await luu(gvcn, FT, 'reading', gv1), 'GVCN đổi GV bộ môn');
      duoc(await goi(gvcn, 'POST', '/phan-cong/hoan-tac', { lo: r.lo }), 'Hoàn tác');
    });

    await checkAsync('D32c-9 · Admin đổi = Head đổi: cùng việc bàn giao, cùng tin (trừ người bấm)', async () => {
      const dau = async (u: number) => {
        const moc = [mot('SELECT COALESCE(MAX(id), 0) m FROM notifications').m, mot('SELECT COALESCE(MAX(id), 0) m FROM ban_giao_gv').m];
        const r = duoc(await luu(u, FT, 'reading', gv1, tuan(2)), 'hẹn đổi');
        const ra = JSON.stringify([r.viec, hang('SELECT user_id, kind, title FROM notifications WHERE id > ? AND user_id NOT IN (?, ?) ORDER BY user_id, kind, title', moc[0], ad, head),
          hang('SELECT class_id, nguoi_cu, trang_thai FROM ban_giao_gv WHERE id > ?', moc[1])]);
        duoc(await goi(u, 'POST', '/phan-cong/hoan-tac', { lo: r.lo }), 'Hoàn tác');
        return ra;
      };
      const h = await dau(head), a = await dau(ad);
      assert(h === a && JSON.parse(a)[0] > 0, `Head ${h}\nAdmin ${a}`);
    });

    await checkAsync('D32c-10 · compute: 30 lần hỏi quyền trong một request ≤ 1 câu', async () => {
      const p = loadPrincipal(ad);
      const cau = chayTrongRequest('GET', () => { const n = soCauSql(); for (let i = 0; i < 30; i++) phanCongGvDuoc(p, { classId: FT }); return soCauSql() - n; });
      assert(cau <= 1, `${cau} câu / 30 lần`);
    });
  } finally { may.close(); }
}
