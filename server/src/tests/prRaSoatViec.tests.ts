/**
 * Rà soát Công việc 03/12 (PTA chốt Q2 + Q3):
 *   Q2 — bài chấm của lớp CHƯA phân công GV môn ("Chưa phân công giáo viên") là việc của MỘT Head chi nhánh (`headCua`), vào "Của tôi" của Head đó (`mine` ở "Tất cả" — web tách Của tôi theo `mine`)
 *        (trước: không người giữ, chỉ hiện ở "Tất cả"); Head đó nhập được điểm (đường QL).
 *   Q3 — "Tất cả" của CX không còn nhóm Chấm bài / Case & phương án (CX không làm được việc nào trong đó); việc của chính tài khoản giữ.
 */
export async function runPrRaSoatViecTests(t: { check: any; assert: any; conn: any; P: any }) {
  const { check, assert, conn } = t;
  console.log('\nRà soát Công việc 03/12 — Q2 chấm chưa phân công → Head chi nhánh · Q3 CX không thấy Chấm / Case');
  const { myWork } = await import('../worklist/mywork.ts');
  const { headCua } = await import('../worklist/nguoiNhan.ts');
  const { loadPrincipal, scoreEditPath } = await import('../permissions.ts');
  const { nhomCuaViec } = await import('../../../shared/domain/index.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  if (!conn) return;
  const qt = (conn.prepare(`SELECT ur.user_id u FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE r.key = 'system_admin' AND ur.status = 'active' ORDER BY ur.user_id LIMIT 1`).get() as any).u as number;
  const cx = (conn.prepare(`SELECT ur.user_id u FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE r.key = 'cx' AND ur.status = 'active' ORDER BY ur.user_id LIMIT 1`).get() as any)?.u as number | undefined;
  const ten: Record<string, string> = { 'Writing Task 1': 'writing1', 'Writing Task 2': 'writing2', Writing: 'writing', 'Grammar + Vocabulary': 'writing', Pronunciation: 'speaking', Listening: 'listening', Reading: 'reading', Speaking: 'speaking', 'Tổng hợp': 'tong_hop' };

  check('RSV-Q2 · việc chấm "Chưa phân công giáo viên": người giữ = Head chi nhánh (headCua), ở "Của tôi" của Head đó (mine), Head nhập được điểm', () => {
    xoaNho();
    const ds = ((myWork(loadPrincipal(qt), { nguoi: 'tat-ca' }) as any).items as any[]).filter((i) => i.statusLabel === 'Chưa phân công giáo viên');
    assert(ds.length > 0, 'seed phải có lớp chưa phân công GV môn có bài chờ chấm');
    for (const i of ds) {
      const cn = (conn.prepare('SELECT branch_id b FROM classes WHERE id = ?').get(i.classId) as any).b;
      const head = headCua(cn);
      assert(head !== null && i.ownerId === head, `${i.key}: người giữ ${i.ownerId} ≠ Head chi nhánh ${head}`);
      xoaNho();
      const cuaToi = ((myWork(loadPrincipal(head!), { nguoi: 'tat-ca' }) as any).items as any[]).find((x) => x.key === i.key);   // web tách "Của tôi" từ "Tất cả" theo `mine`
      assert(cuaToi?.mine === true && cuaToi.statusLabel === 'Chưa phân công giáo viên', `${i.key} phải ở "Của tôi" Head ${head}: ${JSON.stringify(cuaToi && { mine: cuaToi.mine, st: cuaToi.statusLabel })}`);
      const a = conn.prepare('SELECT id, lich_su, kind FROM assessment_attempts WHERE id = ?').get(i.attemptId) as any;
      const khong = String(i.reason).split(', ').map((x: string) => ten[x.trim()]).filter(Boolean).filter((s: string) => !scoreEditPath(loadPrincipal(head!), i.classId, s, a));
      assert(!khong.length, `${i.key}: Head không nhập được ${khong.join(',')}`);
    }
  });

  check('RSV-Q3 · "Tất cả" của CX: không còn việc Chấm bài / Case & phương án của người khác', () => {
    if (!cx) return;
    xoaNho();
    const sai = ((myWork(loadPrincipal(cx), { nguoi: 'tat-ca' }) as any).items as any[]).filter((i) => !i.mine && ['cham-diem', 'case-hoc-thuat'].includes(nhomCuaViec(i)));
    assert(!sai.length, `CX còn ${sai.length} việc: ${sai.slice(0, 3).map((i) => i.key).join(', ')}`);
  });
}
