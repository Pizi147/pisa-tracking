/**
 * PHÉP KIỂM N141 (chủ SP 06/12 + 07/12, mockup v34) — bộ chọn người ở Công việc: Head → GV chi nhánh · GĐCN → GV + Head · QT → mọi nhân sự ·
 * Lead TVV → TVV đội (chi nhánh mình) · Lead BPXL → mọi BPXL. `?nguoi=` ngoài phạm vi → 403 (cả gõ ID trực tiếp). Lead làm thay việc người trong đội.
 */
import type { YThucTestKit } from './yThuc.tests.ts';

export async function runPrV34NguoiTests(t: YThucTestKit) {
  const { checkAsync, check, assert, conn, P } = t;
  const accounts: any = await import('../platform/accounts.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  const { nguoiChonDuoc } = await import('../worklist/xemViec.ts');
  const { createApp } = await import('../app.ts');
  console.log('\nN141 · bộ chọn người ở Công việc (phạm vi theo vai, ngoài đội 403)');

  const one = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  let seq = 0;
  const tao = (roles: { role: string; branches: string[] }[]) => {
    seq += 1;
    return accounts.createAccount(P.admin, { email: `v34ng.${seq}${accounts.EMAIL_SUFFIX}`, password: 'matkhau-v34ng', fullName: `Thử N141 ${seq}`, roles }).userId as number;
  };
  const head = tao([{ role: 'manager', branches: ['MB'] }]);
  const gdcn = tao([{ role: 'branch_director', branches: ['MB'] }]);
  const leadTvv = tao([{ role: 'lead_consultant', branches: ['MB'] }]);
  const leadBpxl = tao([{ role: 'scheduler', branches: [] }]);
  const tvvMb = tao([{ role: 'consultant', branches: ['MB'] }]);
  const tvvCp = tao([{ role: 'consultant', branches: ['CP'] }]);
  const bpxl = tao([{ role: 'scheduler', branches: ['MB'] }]);
  const gvMb = tao([{ role: 'teacher', branches: ['MB'] }]);
  const gvCp = tao([{ role: 'teacher', branches: ['CP'] }]);
  const ids = (p: number) => new Set(nguoiChonDuoc(loadPrincipal(p)).map((n) => n.id));

  /* A11 (PR-20a): Head / GĐCN chọn MỌI vai nhân sự trong chi nhánh (thay N141 "Head chỉ GV · GĐCN GV + Head"); chi nhánh khác vẫn không. */
  check('N141-1 · A11 · Head MB: mọi nhân sự chi nhánh MB (GV · TVV · BPXL · GĐCN), không GV / TVV CP', () => {
    const s = ids(head);
    assert(s.has(gvMb) && s.has(tvvMb) && s.has(bpxl) && s.has(gdcn) && !s.has(gvCp) && !s.has(tvvCp), JSON.stringify([...s]));
  });
  check('N141-2 · A11 · GĐCN MB: mọi nhân sự chi nhánh MB (GV · Head · TVV · BPXL), không GV CP', () => {
    const s = ids(gdcn);
    assert(s.has(gvMb) && s.has(head) && s.has(tvvMb) && s.has(bpxl) && !s.has(gvCp) && !s.has(tvvCp), JSON.stringify([...s]));
  });
  check('N141-3 · Lead TVV MB: chỉ TVV đội (MB), không TVV CP, không GV', () => {
    const s = ids(leadTvv);
    assert(s.has(tvvMb) && !s.has(tvvCp) && !s.has(gvMb) && !s.has(head), JSON.stringify([...s]));
  });
  check('N141-4 · Lead BPXL: mọi BPXL, không GV / TVV', () => {
    const s = ids(leadBpxl);
    assert(s.has(bpxl) && !s.has(gvMb) && !s.has(tvvMb), JSON.stringify([...s]));
  });
  check('N141-5 · QT: mọi nhân sự (GV · TVV · BPXL · Quản lý) mọi chi nhánh; GV thuần không có bộ chọn', () => {
    const qt = nguoiChonDuoc(P.admin);
    const s = new Set(qt.map((n) => n.id));
    assert([gvMb, gvCp, tvvMb, tvvCp, bpxl, head].every((x) => s.has(x)), 'QT thiếu người');
    assert(qt.find((n) => n.id === tvvCp)?.loai === 'tvv' && qt.find((n) => n.id === head)?.loai === 'quan-ly', 'loại sai');
    assert(!nguoiChonDuoc(loadPrincipal(gvMb)).length, 'GV có bộ chọn');
  });

  const may = createApp().listen(0);
  const cong = (may.address() as any).port as number;
  const goi = async (url: string, cookie: string) => {
    const res = await fetch(`http://127.0.0.1:${cong}/api${url}`, { headers: { cookie } });
    let json: any = null;
    try { json = await res.json(); } catch { /* không thân */ }
    return { status: res.status, json };
  };
  const vao = async (userId: number) => {
    const res = await fetch(`http://127.0.0.1:${cong}/api/demo/session`, {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ userId }),
    });
    return (res.headers.get('set-cookie') ?? '').split(';')[0];
  };
  try {
    const cHead = await vao(head); const cLeadTvv = await vao(leadTvv); const cLeadBpxl = await vao(leadBpxl); const cGv = await vao(gvMb);
    await checkAsync('N141-6 · `?nguoi=` qua HTTP: trong phạm vi 200 · ngoài đội / ngoài phạm vi 403 (gõ ID trực tiếp)', async () => {
      const kq = async (c: string, id: number) => (await goi(`/my-work?nguoi=${id}`, c)).status;
      const sai: string[] = [];
      const mong = (ten: string, s: number, ok: (s: number) => boolean) => { if (!ok(s)) sai.push(`${ten}: ${s}`); };
      mong('Lead TVV → TVV đội', await kq(cLeadTvv, tvvMb), (s) => s === 200);
      mong('Lead TVV → TVV CP', await kq(cLeadTvv, tvvCp), (s) => s === 403);
      mong('Lead TVV → GV MB', await kq(cLeadTvv, gvMb), (s) => s === 403);
      mong('Lead BPXL → BPXL', await kq(cLeadBpxl, bpxl), (s) => s === 200);
      mong('Lead BPXL → GV MB', await kq(cLeadBpxl, gvMb), (s) => s === 403);
      mong('Head → GV MB', await kq(cHead, gvMb), (s) => s === 200);
      mong('Head → GV CP', await kq(cHead, gvCp), (s) => s === 403);
      mong('Head → TVV MB (A11)', await kq(cHead, tvvMb), (s) => s === 200);
      mong('Head → TVV CP', await kq(cHead, tvvCp), (s) => s === 403 || s === 404);
      mong('GV → GV khác', await kq(cGv, gvCp), (s) => s === 403);
      assert(!sai.length, sai.join(' | '));
    });
    await checkAsync('N141-7 · `/my-work/nguoi-chon`: Head có danh sách + số việc; GV rỗng', async () => {
      const r = await goi('/my-work/nguoi-chon', cHead);
      assert(r.status === 200 && r.json.ds.some((n: any) => n.id === gvMb && typeof n.viec === 'number' && typeof n.quaHan === 'number'), JSON.stringify(r.json).slice(0, 300));
      const g = await goi('/my-work/nguoi-chon', cGv);
      assert(g.status === 200 && !g.json.ds.length, JSON.stringify(g.json));
    });
    await checkAsync('N141-8 · Lead TVV xem TVV đội: chế độ theo dõi, việc TVV làm thay được (XM-1)', async () => {
      /* TVV seed của chi nhánh MB (đội Lead MB) có việc TVV. */
      const tvvSeed = one(`SELECT ur.user_id AS id FROM user_roles ur JOIN roles r ON r.id = ur.role_id JOIN users u ON u.id = ur.user_id
        WHERE r.key = 'consultant' AND ur.status = 'active' AND u.status = 'active' AND ur.branch_id = (SELECT id FROM branches WHERE code = 'MB')
          AND u.id IN (SELECT consultant_user_id FROM students) ORDER BY ur.user_id LIMIT 1`)?.id as number;
      assert(tvvSeed, 'seed không có TVV MB');
      const r = await goi(`/my-work?nguoi=${tvvSeed}`, cLeadTvv);
      assert(r.status === 200 && r.json.chiXem === true, `${r.status} ${r.json?.error}`);
      const dong = (r.json.dong ?? []) as any[];
      assert(dong.length > 0, 'TVV seed không có việc');
      assert(dong.every((d) => d.lamThay === true), `có việc TVV đội Lead không làm thay được: ${dong.filter((d) => !d.lamThay).map((d) => d.key).join(', ')}`);
    });
    await checkAsync('N141-9 · Lead BPXL xem BPXL: việc BPXL (Xếp lịch họp · Nhận thông tin) làm thay được (XM-1)', async () => {
      const bp = one(`SELECT ur.user_id AS id FROM user_roles ur JOIN roles r ON r.id = ur.role_id JOIN users u ON u.id = ur.user_id
        WHERE r.key = 'scheduler' AND ur.status = 'active' AND u.status = 'active' AND ur.branch_id IS NOT NULL ORDER BY ur.user_id LIMIT 1`)?.id as number;
      const r = await goi(`/my-work?nguoi=${bp}`, cLeadBpxl);
      assert(r.status === 200, `${r.status} ${r.json?.error}`);
      const dong = (r.json.dong ?? []) as any[];
      console.log(`    (BPXL ${bp}: ${dong.length} dòng — ${[...new Set(dong.map((d) => d.group))].join(', ')})`);
      assert(dong.every((d) => d.lamThay === true), `không làm thay được: ${dong.filter((d) => !d.lamThay).map((d) => `${d.group}:${d.key}`).join(', ')}`);
    });
  } finally {
    may.close();
  }
}
