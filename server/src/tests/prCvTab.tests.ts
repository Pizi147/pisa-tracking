/**
 * PHÉP KIỂM CV-TAB (chủ SP 06/11, mockup `thiet-ke/v17-nhap/`): Công việc chia tab hạng mục — mỗi dòng việc vào đúng MỘT tab và MỘT mục,
 * badge = trạng thái gấp nhất (đỏ quá hạn · vàng gần hạn · trắng tổng), tổng dòng các tab = số dòng đầu trang, tab mặc định = tab đầu có quá hạn.
 * Chỉ hàm thuần đọc dữ liệu `/my-work` đã trả — không thêm câu đọc.
 */
export async function runPrCvTabTests(t: { check: any; assert: any; P: any; TODAY: string }) {
  const { check, assert, P, TODAY } = t;
  const mywork: any = await import('../worklist/mywork.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  const d: any = await import('../../../shared/domain/index.ts');
  const { db } = await import('../db.ts');
  const { bangLop, loadPrincipal } = await import('../permissions.ts');
  console.log('\nCV-TAB · Công việc chia tab hạng mục');

  /* AUDIT-UI B3 + B4 (chủ SP 08/11): badge = dòng cần làm ngay (quá hạn + hôm nay), 0 → không badge; không còn mục "Quá hạn" riêng — quá hạn lên đầu mục loại việc. */
  check('CVT-1 · hàm thuần: badge = quá hạn + hôm nay; mục theo loại, quá hạn đầu mục, mục rỗng ẩn; tab mặc định = tab đầu có quá hạn', () => {
    const v = (key: string, group: string, urgency: string, due: string | null, kind?: string) => ({ key, group, urgency, due, kind, studentId: 1 });
    const homNay = '2026-11-06';
    const ds = [v('a', 'cause', 'overdue', '2026-11-01'), v('b', 'no_plan', 'normal', '2026-11-08'), v('c', 'ghi_ket_qua_pa', 'today', homNay),
      v('d', 'no_plan', 'overdue', '2026-11-03')];
    const b = d.badgeTab(ds);
    assert(b.so === 3 && b.n === 4 && b.quaHan === 2 && b.ganHan === 1, JSON.stringify(b));
    /* N148: có ngày nghiệp vụ → việc 'b' hạn 08/11 (còn 2 ngày) cũng vàng. */
    assert(d.badgeTab(ds, homNay).so === 4 && d.badgeTab(ds, homNay).ganHan === 2, JSON.stringify(d.badgeTab(ds, homNay)));
    assert(d.badgeTab([ds[2]]).so === 1 && d.badgeTab([ds[2]]).quaHan === 0, 'chỉ hôm nay → badge vàng 1');
    assert(d.badgeTab([ds[1]]).so === 0, 'không việc gấp → không badge');
    const muc = d.chiaMucTab(ds);
    assert(muc.map((m: any) => m.key).join('|') === 'mo-ta|pa|kq-pa' && muc[1].label === 'Phương án', muc.map((m: any) => m.key).join('|'));
    assert(muc[1].items.map((x: any) => x.key).join('') === 'db' && muc[1].quaHan === 1 && muc[0].quaHan === 1, 'quá hạn lên đầu mục (cùng lớp), đếm quá hạn mỗi mục');
    const sc = d.chiaMucTab([v('s1', 'score', 'normal', '2026-11-20', 'mock'), v('s2', 'score', 'normal', '2026-11-20', 'final'), v('s3', 'score', 'normal', '2026-11-20', 'checkpoint')]);
    assert(sc.map((m: any) => m.label).join('|') === 'Chấm Test' && sc[0].items.length === 3, 'Đợt 39a-1: mọi loại bài chung mục Chấm Test');
    assert(d.tabCuaViec({ group: 'score', key: d.KHOA_CHAM_SPEAKING }) === 'case-hoc-thuat' && d.mucCuaViec({ group: 'score', key: d.KHOA_CHAM_SPEAKING }) === 'cham-cheo' && d.tabCuaViec({ group: 'ban_giao', key: 'k' }) === 'ho-so', 'CV-M1: Speaking chung là mục của Học thuật; Bàn giao ở Hồ sơ & lộ trình');
  });

  check('CVT-2 · /my-work thật (GV, QL Tất cả, TVV): mỗi dòng một tab có trong thứ tự cố định + một mục ≠ "Khác"; tổng dòng tab (trừ chấm chéo) = demDongViec', () => {
    /* CV-M1: mọi vai (cả TVV) cùng năm nhóm. */
    const vai: [string, any, any][] = [['GVCN', P.coreTeacher, {}], ['QL', P.mbManager, { nguoi: 'tat-ca' }]];
    if (P.tvv) vai.push(['TVV', P.tvv, {}]);
    for (const [ten, p, q] of vai) {
      xoaNho();
      const w = mywork.myWork(p, q);
      const thuTu: readonly string[] = d.TAB_CV;
      let tong = 0;
      for (const k of thuTu) {
        const dong = d.dongTab((w.dong as any[]).filter((x) => d.tabCuaViec(x) === k));
        for (const x of dong) assert(d.mucCuaViec(x) !== 'khac', `${ten}: ${x.group} ${x.key} rơi vào "Khác"`);
        const muc = d.chiaMucTab(dong);
        assert(muc.reduce((n: number, m: any) => n + m.items.length, 0) === dong.length, `${ten} ${k}: mục mất dòng`);
        tong += d.demDongViec(dong).n;   // CV-M1 (PTA 02/12): cùng đơn vị đếm badge; chấm chéo không đếm (T18)
      }
      for (const x of w.dong as any[]) assert(thuTu.includes(d.tabCuaViec(x)), `${ten}: ${x.group} không có tab`);
      assert(tong === d.demDongViec(w.dong).n, `${ten}: tổng tab ${tong} ≠ demDongViec ${d.demDongViec(w.dong).n}`);
    }
  });

  /* CV-TAB b (chủ SP 06/11): GV dạy liên chi nhánh — mỗi dòng mang chi nhánh của lớp; QL một chi nhánh chỉ thấy việc ở chi nhánh mình + tên chi nhánh bị ẩn. */
  check('CVT-3 · GV hai chi nhánh: dòng có `cn` = chi nhánh lớp, `chiNhanh` liệt kê đủ; QL Cẩm Phả xem GV CP + HD: chỉ việc CP, `cnAn` = chi nhánh GV còn dạy', () => {
    const gvHai = (db().prepare(`SELECT ta.user_id AS id, GROUP_CONCAT(DISTINCT cl.branch_id) AS cn FROM teacher_assignments ta JOIN classes cl ON cl.id = ta.class_id
      WHERE ta.status = 'active' GROUP BY ta.user_id HAVING COUNT(DISTINCT cl.branch_id) > 1`).all() as any[]);
    assert(gvHai.length > 0, 'seed không có GV hai chi nhánh');
    let coHai = 0;
    for (const g of gvHai) {
      xoaNho();
      const w = mywork.myWork(loadPrincipal(g.id), {});
      for (const x of w.items as any[]) if (x.classId) assert(x.cn === bangLop().get(x.classId)?.branchId, `GV ${g.id}: ${x.key} cn ${x.cn}`);
      const cns = new Set((w.items as any[]).map((x) => x.cn).filter((x) => x != null));
      assert(cns.size > 1 ? w.chiNhanh?.length === cns.size : w.chiNhanh === undefined, `GV ${g.id}: chiNhanh ${JSON.stringify(w.chiNhanh)}`);
      if (cns.size > 1) coHai++;
    }
    const cp = P.cpManager.grants.find((x: any) => x.roleKey === 'manager')?.branchId;
    const gvCp = gvHai.find((g) => String(g.cn).split(',').map(Number).includes(cp));
    if (!gvCp) return;
    /* Chi nhánh GV dạy (phân công đang hiệu lực) ngoài Cẩm Phả = dòng "… dạy cả {CN}" — kể cả khi QL lọc chi nhánh (myWork đã bỏ việc CN khác). */
    const khac = new Set(loadPrincipal(gvCp.id).assignments.filter((a: any) => a.effectiveFrom <= TODAY && (!a.effectiveTo || a.effectiveTo >= TODAY))
      .map((a: any) => bangLop().get(a.classId)?.branchId).filter((x: any) => x != null && x !== cp));
    xoaNho();
    const xem = mywork.viecCuaNguoi(P.cpManager, gvCp.id, cp);
    for (const x of xem.items as any[]) assert(x.cn == null || x.cn === cp, `QL CP thấy việc chi nhánh ${x.cn}: ${x.key}`);
    assert(khac.size ? xem.cnAn.length === khac.size : xem.cnAn.length === 0, `cnAn ${JSON.stringify(xem.cnAn)} ≠ ${khac.size} chi nhánh khác`);
    console.log(`    GV hai chi nhánh có việc ở > 1 CN: ${coHai} · GV ${gvCp.id} việc CN khác ẩn: ${khac.size}`);
  });

  /* RA-LOI-0711f (chủ SP 06/11 "QL chỉ thấy việc chi nhánh mình" — mới hơn OV-11c PT-7): việc Giao việc (`tasks`, không gắn lớp) mang chi nhánh của việc. */
  check('CVT-4 · việc được giao (Giao việc) của GV: QL Cẩm Phả xem GV chỉ thấy việc CP; việc chi nhánh khác ẩn; N287: GV tự xem thấy mọi việc được giao cho mình, dòng mang `cn` của việc', () => {
    const conn = db();
    const cp = P.cpManager.grants.find((x: any) => x.roleKey === 'manager')?.branchId as number;
    const gv = conn.prepare(`SELECT ta.user_id AS id FROM teacher_assignments ta JOIN classes cl ON cl.id = ta.class_id WHERE ta.status = 'active' AND cl.branch_id = ?
      GROUP BY ta.user_id HAVING COUNT(DISTINCT cl.branch_id) > 1 OR 1 ORDER BY COUNT(DISTINCT cl.branch_id) DESC LIMIT 1`).get(cp) as any;
    const khac = (conn.prepare('SELECT id FROM branches WHERE id != ? ORDER BY id LIMIT 1').get(cp) as any).id as number;
    assert(gv && khac, 'seed thiếu GV Cẩm Phả / chi nhánh khác');
    conn.exec('BEGIN IMMEDIATE');
    try {
      const them = (cn: number) => Number(conn.prepare(`INSERT INTO tasks (code, title, kind, branch_id, assignee_user_id, progress, created_at) VALUES (?, ?, 'branch_ops', ?, ?, 'not_started', ?)`)
        .run(`CVT4-${cn}`, `Việc thử CN ${cn}`, cn, gv.id, TODAY).lastInsertRowid);
      const tCp = them(cp), tKhac = them(khac);
      xoaNho();
      const xem = (mywork.viecCuaNguoi(P.cpManager, gv.id, null).items as any[]).map((x) => x.key);
      assert(xem.includes(`mgmt:${tCp}`), `QL CP phải thấy việc CP: ${xem.filter((k) => k.startsWith('mgmt'))}`);
      assert(!xem.includes(`mgmt:${tKhac}`), `QL CP không được thấy việc chi nhánh ${khac}: ${xem.filter((k) => k.startsWith('mgmt'))}`);
      xoaNho();
      const tu = (mywork.myWork(loadPrincipal(gv.id), {}).items as any[]).filter((x) => x.group === 'mgmt');
      assert(tu.find((x) => x.key === `mgmt:${tCp}`)?.cn === cp && tu.find((x) => x.key === `mgmt:${tKhac}`)?.cn === khac,
        `GV tự xem: ${JSON.stringify(tu.map((x) => [x.key, x.cn]))}`);
    } finally { conn.exec('ROLLBACK'); xoaNho(); }
  });

  /* NHẸ HƠN PR-2a (v23 ④ ⑨): Head "Của GV" chỉ quá hạn + sắp đến; tab Admin; panel lớp Admin mỗi người một dòng, S Mock = "GV Speaking". */
  check('NH2a-1 · hàm thuần: viecGapCuaGv theo mốc tô vàng; tabAdminCua; gộp Điểm Admin', () => {
    const h = '2026-11-22';
    assert(d.viecGapCuaGv({ due: '2026-11-21' }, h) && d.viecGapCuaGv({ due: h }, h) && d.viecGapCuaGv({ due: '2026-11-24' }, h)
      && !d.viecGapCuaGv({ due: '2026-11-25' }, h) && !d.viecGapCuaGv({ due: null }, h), 'quá hạn / hôm nay / còn 2 ngày vào; còn 3 ngày / không hạn ra');
    assert(d.tabAdminCua({ group: 'score', key: 'k' }) === 'diem' && d.tabAdminCua({ group: 'bao_cao_ph', key: 'k' }) === 'bao-cao-ph'
      && d.tabAdminCua({ group: 'missing_data', key: 'k' }) === 'lich-thi' && d.tabAdminCua({ group: 'bo_sung_ho_so', key: 'k' }) === 'ho-so'
      && d.tabAdminCua({ group: 'mgmt', key: 'k' }) === 'van-hanh', 'tab Admin theo loại');
    for (const x of [{ group: 'score' }, { group: 'bao_cao_ph' }, { group: 'missing_data' }, { group: 'mgmt' }]) assert(d.TAB_ADMIN.includes(d.tabAdminCua({ ...x, key: 'k' })), `${x.group} không có tab Admin`);
    /* PTA rà #2001: Admin gộp dòng Điểm một lớp · đợt; việc khác / lớp khác giữ. */
    const s = (key: string, classId: number, tuanThi: string, kns: string[], emIds: number[], soBai: number, due: string, urgency = 'normal') =>
      ({ key, group: 'score', classId, kind: 'mock', tuanThi, kns, emIds, studentId: null, soBai, due, urgency });
    const gop = d.gopDiemAdmin([s('a', 1, 'W1', ['listening'], [1, 2], 2, '2026-11-25'), { key: 'x', group: 'mgmt', classId: null, studentId: null, urgency: 'normal' },
      s('b', 1, 'W1', ['speaking'], [2, 3], 2, '2026-11-20', 'overdue'), s('c', 2, 'W1', ['reading'], [9], 1, '2026-11-26')]);
    assert(gop.length === 3 && gop[0].key === 'b' && gop[0].gopLop && gop[0].soBai === 4 && gop[0].emIds.length === 3 && gop[0].kns.join() === 'listening,speaking'
      && gop[0].due === '2026-11-20' && gop[1].key === 'x' && gop[2].key === 'c' && !gop[2].gopLop, JSON.stringify(gop));
    /* CV-4 (XM-9): bỏ panel bảng Admin → dòng gộp mang tên người giữ từng phần + đủ kỹ năng (đầu panel lưới). */
    const g2 = d.gopDiemAdmin([{ ...s('a', 1, 'W1', ['listening'], [1], 1, '2026-11-25'), owner: 'Vũ Thu Lan', kyNang: ['L'] },
      { ...s('b', 1, 'W1', ['writing1'], [1], 1, '2026-11-25'), owner: 'Hà Quốc Bảo', kyNang: ['W1'] }]);
    assert(g2.length === 1 && (g2[0] as any).nguoiGop.join() === 'Vũ Thu Lan,Hà Quốc Bảo' && g2[0].kyNang!.join() === 'L,W1', JSON.stringify(g2));
  });

  check('NH2a-2 · /my-work thật: Head "Của GV" = dòng của GV có hạn ≤ hôm nay + 2 (số nút = số dòng quá hạn, cùng demDongViec)', () => {
    xoaNho();
    const w = mywork.myWork(P.mbManager, { nguoi: 'tat-ca' });
    const gv = (w.dong as any[]).filter((x) => d.khopNguoiViec(x, 'gv') && d.viecGapCuaGv(x, TODAY));
    for (const x of gv) assert(d.mucHan(x.due.slice(0, 10), TODAY) !== 'xa', `${x.key} còn xa vẫn vào Của GV`);
    const conXa = (w.dong as any[]).filter((x) => d.khopNguoiViec(x, 'gv') && !d.viecGapCuaGv(x, TODAY));
    assert(gv.every((x) => !conXa.includes(x)), 'hai tập rời');
    assert(d.demDongViec(gv).quaHan === d.demDongViec((w.dong as any[]).filter((x) => d.khopNguoiViec(x, 'gv'))).quaHan, 'lọc sắp đến không làm mất việc quá hạn');
  });

  /* N366 (mockup v58 `lt`, thay L24): Lưu trữ › Công việc = hạng mục → mã lớp → trong lớp theo loại việc. Không lớp đứng cuối. */
  check('N366 · gopLuuTru: trong hạng mục xếp theo mã lớp; chấm = MT mới trước rồi ngày xong mới trước, Case = HV rồi kỹ năng, Ý thức = HV rồi MT mới trước, Hồ sơ = HV, Vận hành = ngày xong', () => {
    const v = (key: string, group: string, xong: string, o: any = {}) => ({ key, group, xong, urgency: 'normal', due: null, studentId: 1, studentName: 'An', classId: 1, classCode: 'CP FT 2', tieuDe: '', contextLabel: null, ...o });
    const L10 = { classCode: 'CP FT 10' };
    const ds = [v('s1', 'score', '2026-08-20', { kind: 'mock', attemptNo: 3, ...L10 }), v('s2', 'score', '2026-08-10', { kind: 'final' }), v('s3', 'score', '2026-08-05', { kind: 'mock', attemptNo: 3 }),
      v('s4', 'score', '2026-08-25', { kind: 'mock', attemptNo: 1 }), v('s5', 'score', '2026-08-06', { kind: 'mock', attemptNo: 3 }), v('s6', 'score', '2026-08-30', { kind: 'mock', attemptNo: 4, classCode: null }),
      v('c0', 'cause', '2026-08-21', { studentName: 'Bình', kyNang: ['L'] }), v('c1', 'cause', '2026-08-19', { kyNang: ['W'] }), v('c2', 'no_plan', '2026-08-01', { studentName: 'Bình' }), v('c3', 'cause', '2026-08-02', { kyNang: ['L'] }),
      v('p0', 'phoi_hop_sos', '2026-08-19', { studentName: 'Bình', contextLabel: 'MT9' }), v('p1', 'phoi_hop_sos', '2026-08-18', { contextLabel: 'MT2' }), v('p2', 'phoi_hop_sos', '2026-08-17', { contextLabel: 'MT10' }),
      v('h1', 'thi_that', '2026-08-15', { ...L10 }), v('h2', 'thi_that', '2026-08-14', { studentName: 'Bình' }), v('h3', 'thi_that', '2026-08-01'), v('m1', 'mgmt', '2026-07-30'), v('m2', 'mgmt', '2026-08-02', { classCode: '' }), v('m3', 'mgmt', '2026-08-01')];
    const m = d.gopLuuTru(ds);
    const tom = (k: string) => m.find((x: any) => x.key === k).lop.map((n: any) => `${n.khoa}:${n.items.map((x: any) => x.key).join('')}`).join(' ');
    const mong = { 'cham-test': 'CP FT 2:s5s3s4s2 CP FT 10:s1 :s6', 'mo-ta': 'CP FT 2:c3c1c0', pa: 'CP FT 2:c2', 'phoi-hop': 'CP FT 2:p2p1p0', 'thi-that': 'CP FT 2:h3h2 CP FT 10:h1', khac: 'CP FT 2:m3m1 :m2' };   // N427: bỏ mục "Việc được giao", việc giao tay không hạng mục ở Vận hành › Khác
    for (const [k, x] of Object.entries(mong)) assert(tom(k) === x, `${k}: ${tom(k)} ≠ ${x}`);
    assert(m.reduce((n: number, x: any) => n + x.lop.reduce((k: number, g: any) => k + g.items.length, 0), 0) === ds.length, 'không mất dòng');
    /* "Xem thêm": dòng tải sau vào đúng lớp, thứ tự dòng cũ không đổi. */
    const it = (x: any) => x.lop.flatMap((g: any) => g.items);
    const truoc = it(d.gopLuuTru(ds.slice(0, 4)).find((x: any) => x.key === 'cham-test')), sau = it(m.find((x: any) => x.key === 'cham-test'));
    assert(sau.filter((x: any) => truoc.includes(x)).map((x: any) => x.key).join() === truoc.map((x: any) => x.key).join(), 'thứ tự dòng cũ');
  });
}
