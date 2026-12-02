/**
 * LỖI CẨM NANG 03/12 (#2606 lệch 12): ô "Đổi người phụ trách" / "Thêm người theo dõi" — người chỉ có vai toàn hệ thống (Lead BPXL) không gắn mã chi nhánh
 * của việc ("· MB"), mà `toanHt`; người có vai đúng chi nhánh giữ mã chi nhánh.
 */
export async function runPrLoiBpxlHvTests(t: any) {
  const { check, assert, conn, P } = t;
  const { timNguoi } = await import('../platform/timNguoi.ts');
  const { buildYtDemo } = await import('../seed/ytSeed.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  console.log('\nLỖI CẨM NANG 03/12 — ô chọn người: vai toàn hệ thống không ghi "· MB"');
  const kq = buildYtDemo(conn);
  xoaNho();
  const mb = (conn.prepare(`SELECT id FROM branches WHERE code = 'MB'`).get() as any).id as number;
  check('LBH-1 · Lead BPXL (toàn hệ thống) → toanHt, không mã chi nhánh; BPXL Monbay → MB', () => {
    const ds = timNguoi(P.mbManager, { q: '', nhom: 'giao_vien', moiVai: true, chiNhanh: mb, quyen: 'nhan_tin' }) as any[];
    const lead = ds.find((r) => r.id === kq.leadBpxl);
    const bpxl = ds.find((r) => r.role === 'Chuyên viên Xếp lịch' && r.id !== kq.leadBpxl);
    assert(lead && lead.toanHt === true && lead.branches.length === 0, `Lead BPXL: ${JSON.stringify(lead)}`);
    assert(bpxl && bpxl.branches[0] === 'MB' && !bpxl.toanHt, `BPXL MB: ${JSON.stringify(bpxl)}`);
  });
}
