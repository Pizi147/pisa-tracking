/** PHÉP KIỂM ĐỢT 60a (29/12): lỗi máy chủ gom lại. Mỗi ca cuộn lại (`thu`). */
import type { YThucTestKit } from './yThuc.tests.ts';

export async function runPrDot60aTests(t: YThucTestKit) {
  const { check, assert, conn, P, classId } = t as any;
  console.log('\nĐợt 60a · lỗi máy chủ gom lại');
  const { xoaNho }: any = await import('../platform/nguCanhRequest.ts');
  const { loadPrincipal }: any = await import('../permissions.ts');
  const { setConfig, getConfig }: any = await import('../demoConfig.ts');
  const { KHOA_MOC_BC_PH_VIEC_GV }: any = await import('../migrate/prBcPhViecGv.ts');
  const bc: any = await import('../classes/baoCaoPh.ts');
  const xb: any = await import('../classes/xuatBaoCaoPh.ts');
  const st: any = await import('../students/students.ts');

  const mot = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const thu = (ngay: string, fn: () => void) => () => {
    const ngayCu = getConfig('demo_date'), mocCu = getConfig(KHOA_MOC_BC_PH_VIEC_GV);
    conn.exec('BEGIN IMMEDIATE');
    try { setConfig('demo_date', ngay); setConfig(KHOA_MOC_BC_PH_VIEC_GV, '2026-10-01'); xoaNho(); fn(); }
    finally { conn.exec('ROLLBACK'); setConfig('demo_date', ngayCu ?? ''); if (mocCu) setConfig(KHOA_MOC_BC_PH_VIEC_GV, mocCu); xoaNho(); }
  };

  // ---------------------------------------------------------------- ý 1 · HV hai lớp trong báo cáo tháng
  check('D60a-1 · Kết thúc học ở lớp A rồi Học lại sang lớp B: báo cáo tháng 12 chỉ ở lớp B, tháng 11 vẫn ở lớp A', thu('2026-12-12', () => {
    const A = classId('MB FT 101') as number, B = classId('MB FT 105') as number, QL = P.mbManager.userId as number;
    const hv = mot(`SELECT e.student_id AS id FROM enrollments e JOIN students s ON s.id = e.student_id WHERE e.class_id = ? AND e.status = 'active' AND s.status = 'active'
      AND (SELECT count(*) FROM enrollments x WHERE x.student_id = e.student_id) = 1 ORDER BY e.student_id`, A).id as number;
    conn.prepare("UPDATE enrollments SET started_at = '2026-09-07' WHERE student_id = ?").run(hv);
    st.setStudentStatus(P.admin, hv, 'finished', '2026-12-12');
    setConfig('demo_date', '2026-12-14'); xoaNho();
    st.hocLai(P.admin, hv, { lopMoiId: B, mucTieu: 6, taoViec: false });
    setConfig('demo_date', '2026-12-25'); xoaNho();
    const gd = mot('SELECT status, ended_at FROM enrollments WHERE student_id = ? AND class_id = ?', hv, A);
    assert(gd.status === 'completed' && gd.ended_at === null, `ghi danh lớp cũ: ${JSON.stringify(gd)}`);
    const co = (lop: number, dot: string) => { xoaNho(); return bc.trangBaoCaoPh(loadPrincipal(QL), lop, dot).em.some((e: any) => e.id === hv); };
    assert(co(B, 'thang:2026-12'), 'lớp mới có HV ở tháng 12');
    assert(!co(A, 'thang:2026-12'), 'lớp cũ không còn HV ở tháng 12');
    assert(co(A, 'thang:2026-11') && !co(B, 'thang:2026-11'), 'tháng 11 ở lớp cũ');
  }));
}
