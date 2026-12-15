/**
 * LỖI CẨM NANG 03/12 (#2605 · #2606 · #2607 — phần máy chủ): Tổng quan GĐCN = Head cùng chi nhánh (việc tính lúc đọc đứng tên `headCua`, "GV quá hạn" không đếm
 * việc của quản lý) · Lead BPXL "Tất cả" có tên Phụ trách · Nhận thông tin nhiều tuần vẫn có Chi tiết · giờ họp không lệch múi giờ · bộ demo: Nhận thông tin +
 * tin vắng về BPXL chi nhánh, YT-0 ghi ngày nghiệp vụ.
 */
export async function runPrLoiBpxlTqTests(t: any) {
  const { check, assert, conn, P } = t;
  const { loadPrincipal } = await import('../permissions.ts');
  const { myWork } = await import('../worklist/mywork.ts');
  const { demoToday } = await import('../demoConfig.ts');
  const d: any = await import('../../../shared/domain/index.ts');
  console.log('\nLỖI CẨM NANG 03/12 — Tổng quan GĐCN = Head, Lead BPXL Phụ trách, Nhận thông tin, giờ họp, bộ demo');
  const nguoi = (vai: string, cn: string | null) => (conn.prepare(`SELECT ur.user_id AS id FROM user_roles ur JOIN roles r ON r.id = ur.role_id LEFT JOIN branches b ON b.id = ur.branch_id
      WHERE r.key = ? AND ${cn ? 'b.code = ?' : 'ur.branch_id IS NULL'} AND ur.status = 'active' ORDER BY ur.user_id LIMIT 1`).get(...(cn ? [vai, cn] : [vai])) as any)?.id as number;
  const mb = (conn.prepare(`SELECT id FROM branches WHERE code = 'MB'`).get() as any).id as number;
  /* Bộ demo = seed + YT-0 (`npm run seed`); tệp độc lập — dựng YT-0 trên bản chép riêng như prYtSeed. */
  const { buildYtDemo } = await import('../seed/ytSeed.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  buildYtDemo(conn);
  xoaNho();
  const dbMod = await import('../db.ts');

  check('LBT-1 · Tổng quan GĐCN = Head cùng chi nhánh: cùng "GV quá hạn" (số GV · số việc); Chốt lộ trình đứng tên Head (N74), không "Chưa có người phụ trách"', () => {
    const tq = (id: number) => d.quaHanCuaGv(myWork(loadPrincipal(id), { branchId: mb, nguoi: 'tat-ca', tachCuaToi: true }).dong!);
    const head = tq(P.mbManager.userId), gd = tq(nguoi('branch_director', 'MB'));
    const tom = (ds: any[]) => `${new Set(ds.map((x) => x.ownerId)).size} GV · ${ds.length} việc`;
    assert(tom(head) === tom(gd), `Head ${tom(head)} ≠ GĐCN ${tom(gd)}`);
    assert(gd.every((x: any) => x.ownerId !== null), 'GĐCN còn nhóm "Chưa có người phụ trách"');
    const cl = myWork(loadPrincipal(nguoi('branch_director', 'MB')), { branchId: mb, nguoi: 'tat-ca', tachCuaToi: true }).dong!.filter((x: any) => x.group === 'chot_len_ft');
    assert(cl.length && cl.every((x: any) => x.ownerId === P.mbManager.userId && x.owner), `Chốt lộ trình của GĐCN: ${JSON.stringify(cl.map((x: any) => [x.ownerId, x.owner]))}`);
  });

  check('LBT-6 · Head kiêm GV lớp: bài chấm / Case quá hạn của họ VẪN ở "GV quá hạn" của GĐCN (PTA rà #2619 — học thuật luôn tính vai GV)', () => {
    const { tx, db } = dbMod;
    const gd = nguoi('branch_director', 'MB');
    const qh = () => d.quaHanCuaGv(myWork(loadPrincipal(gd), { branchId: mb, nguoi: 'tat-ca', tachCuaToi: true }).dong!);
    /* N246: GV còn có việc Vi phạm quá hạn (vận hành, không học thuật) — Head kiêm GVCN thì việc vận hành của họ không ở "GV quá hạn"; luật này chỉ nói học thuật. */
    const hocThuat = (r: any) => ['cham-diem', 'case-hoc-thuat'].includes(d.nhomCuaViec(r));
    const x = qh().find(hocThuat);
    assert(x, 'bộ demo cần việc chấm / Case quá hạn của GV');
    const truoc = qh().filter((r: any) => r.ownerId === x.ownerId && hocThuat(r)).length;
    let sau = -1;
    try {
      tx(() => {
        db().prepare(`INSERT INTO user_roles (user_id, role_id, branch_id, status, created_at) VALUES (?, (SELECT id FROM roles WHERE key = 'manager'), ?, 'active', '2099-01-01T00:00:00.000Z')`).run(x.ownerId, mb);
        xoaNho();
        sau = qh().filter((r: any) => r.ownerId === x.ownerId && hocThuat(r)).length;
        throw new Error('tra-lai');
      });
    } catch (e: any) { if (e.message !== 'tra-lai') throw e; }
    xoaNho();
    assert(sau === truoc, `GV ${x.owner} kiêm Head: ${truoc} → ${sau} việc ở "GV quá hạn"`);
  });

  check('LBT-2 · Lead BPXL "Tất cả": mọi dòng của người khác có tên Phụ trách', () => {
    const r: any = myWork(loadPrincipal(nguoi('scheduler', null)), { nguoi: 'tat-ca', tachCuaToi: true });
    assert(r.dong.length, 'Lead BPXL không có dòng');
    const thieu = r.dong.filter((x: any) => !x.mine && x.ownerId !== null && !x.owner);
    assert(!thieu.length, `${thieu.length} dòng thiếu tên: ${thieu.map((x: any) => x.key).join(', ')}`);
  });

  check('LBT-3 · Nhận thông tin · Chuyển lớp nhiều tuần vào: Chi tiết vẫn ghi tuần', () => {
    const r: any = myWork(loadPrincipal(nguoi('scheduler', null)), { nguoi: 'tat-ca', tachCuaToi: true });
    const nt = r.dong.filter((x: any) => x.group === 'nhan_tin');
    assert(nt.length, 'không có Nhận thông tin');
    const thieu = nt.filter((x: any) => !/vào W\d/.test(x.contextLabel ?? ''));
    assert(!thieu.length, `thiếu tuần: ${thieu.map((x: any) => `${x.classCode}: ${x.contextLabel}`).join(' · ')}`);
  });

  check('LBT-4 · giờ họp (chuỗi giờ Việt Nam): không nhập giờ → không "07:00"', () => {
    assert(d.ngayGioHop('2026-09-18') === '18/09/2026', d.ngayGioHop('2026-09-18'));
    assert(d.ngayGioHop('2026-09-18 14:30') === '18/09/2026 14:30', d.ngayGioHop('2026-09-18 14:30'));
  });

  check('LBT-5 · bộ demo: Nhận thông tin Monbay về BPXL Monbay (N74), tin vắng lớp × tuần ở chuông BPXL (N57), YT-0 ghi ngày nghiệp vụ', () => {
    const bpxl = nguoi('scheduler', 'MB');
    const nt = conn.prepare(`SELECT nguoi_luat AS u FROM viec_nhan_tin WHERE trang_thai = 'mo' AND branch_id = ?`).all(mb) as any[];
    assert(nt.length && nt.every((x) => x.u === bpxl), `Nhận thông tin Monbay: ${JSON.stringify(nt)} (BPXL ${bpxl})`);
    const vang = (conn.prepare(`SELECT COUNT(*) AS n FROM notifications WHERE kind = 'vang_lop' AND user_id = ?`).get(bpxl) as any).n;
    assert(vang > 0, 'chuông BPXL không có tin vắng');
    const th = conn.prepare(`SELECT tao_luc FROM tinh_hinh_hoc_tap ORDER BY id LIMIT 1`).get() as any;
    assert(th && th.tao_luc.slice(0, 10) === demoToday(), `YT-0 tình hình ghi ${th?.tao_luc} (ngày demo ${demoToday()})`);
  });
}
