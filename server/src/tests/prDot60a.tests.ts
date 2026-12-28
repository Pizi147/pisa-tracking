/** PHÉP KIỂM ĐỢT 60a (29/12): lỗi máy chủ gom lại. Mỗi ca cuộn lại (`thu`). */
import type { YThucTestKit } from './yThuc.tests.ts';

export async function runPrDot60aTests(t: YThucTestKit) {
  const { check, assert, conn, TODAY, addDays, P, classId } = t as any;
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

  // ---------------------------------------------------------------- ý 2 · Tuyến của vi phạm bị trả lại sau khi Head từ chối đề xuất
  const viol: any = await import('../yThuc/violations.ts');
  const xu: any = await import('../yThuc/xuLy.ts');
  const tl: any = await import('../yThuc/traLai.ts');
  const yc: any = await import('../duyet/yeuCau.ts');
  const tu: any = await import('../yThuc/tuyen.ts');
  const { myWork }: any = await import('../worklist/mywork.ts');
  const roi = (fn: () => void) => () => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const [GVCN, GVBM, HEAD] = [P.coreTeacher, P.w1Teacher, P.mbManager];
  const LOP = classId('MB FT 101') as number;
  /** HV đang học FT 101, chưa có vi phạm. */
  const hvSach = (): number => mot(`SELECT e.student_id AS id FROM enrollments e JOIN students s ON s.id = e.student_id WHERE e.class_id = ? AND e.status = 'active' AND s.status = 'active'
    AND NOT EXISTS (SELECT 1 FROM violations v WHERE v.student_id = s.id) ORDER BY e.student_id`, LOP).id;
  check('D60a-2 · Head từ chối đề xuất rồi trả lại một vi phạm trong đó: Tuyến ghi bước đang mở của GV ghi; gửi lại xong thì hết; lần xử lý mới không kéo hai Tuyến cùng mở', roi(() => {
    const sid = hvSach();
    const vp = viol.recordViolation(GVBM, { studentId: sid, category: 'conduct', ten: 'Nói chuyện riêng', occurredOn: addDays(TODAY, -1) }).violation.id as number;
    const deXuat = () => { xoaNho(); const m = xu.deXuat(GVCN, sid, { kind: 'meeting_cx', violationIds: [vp], note: 'HV vi phạm nhiều lần, cần Head quyết' }); xu.guiDeXuat(GVCN, m.id); xoaNho(); return m.id as number; };
    const tuChoi = (m: number) => { yc.tuChoiYeuCau(HEAD, mot(`SELECT id FROM yeu_cau_duyet WHERE loai = 'y_thuc' AND doi_tuong_id = ? AND trang_thai = 'cho'`, m).id, 'Chưa đủ căn cứ để xử lý'); xoaNho(); };
    const buoc = (m: number, id: number) => { xoaNho(); const x = tu.dungTuyen(HEAD, { loai: 'vi_pham', khoa: String(m) }); return { b: x.buoc.find((y: any) => y.khoa === `tl${id}`), x }; };
    const viec = () => { xoaNho(); return (myWork(loadPrincipal(GVBM.userId), {}).items as any[]).some((i) => i.group === 'yt_tra_lai' && i.studentId === sid); };
    const m1 = deXuat(); tuChoi(m1);
    const r = tl.traLai(HEAD, { violationId: vp, lyDo: 'Ghi rõ HV nói chuyện lúc nào' });
    assert(viec(), 'GV ghi có việc Sửa vi phạm');
    const a = buoc(m1, r.id);
    assert(a.b?.trangThai === 'dang' && a.b.nguoi === GVBM.fullName && !a.x.ketThuc && a.x.dangO?.viec?.id === r.id, JSON.stringify([a.b, a.x.ketThuc]));
    tl.giuNguyenTraLai(GVBM, r.id, { traLoi: 'Em nói chuyện đầu giờ học' });
    assert(!viec() && buoc(m1, r.id).b.trangThai === 'xong' && buoc(m1, r.id).x.ketThuc, 'xong');
    const m2 = deXuat(), r2 = tl.traLai(HEAD, { violationId: vp, lyDo: 'Ghi rõ HV nói chuyện với ai' });
    assert(buoc(m2, r2.id).b.trangThai === 'dang' && buoc(m1, r2.id).b?.trangThai !== 'dang' && buoc(m1, r2.id).x.ketThuc, `lần mới: ${JSON.stringify([buoc(m2, r2.id).b, buoc(m1, r2.id).b])}`);
  }));

  // ---------------------------------------------------------------- ý 3 · HV chưa có TVV ở hộp chọn bước SOS
  const cb: any = await import('../yThuc/chonBuocSos.ts');
  const ph: any = await import('../yThuc/phoiHop.ts');
  const { resultOf, routeCuaLuot }: any = await import('../fasttrack/attempts.ts');
  const dm: any = await import('../../../shared/domain/index.ts');
  const { conVaiO }: any = await import('../worklist/nguoiNhan.ts');
  check('D60a-3 · hộp chọn bước SOS, bước TVV báo PH: có TVV thì tên TVV; chưa có thì "Chưa có TVV"; TVV nghỉ thì "TVV đã nghỉ"; chi nhánh có Lead TVV thì "Lead TVV"; không bao giờ ghi Head', roi(() => {
    /* Lượt mẫu như prN434: Mock của lớp FT có GVCN, bảng bước có Trao đổi với PH. */
    const a = (conn.prepare(`SELECT a.*, s.consultant_user_id AS tvv, c.branch_id AS cn, ta.user_id AS gvcn FROM assessment_attempts a JOIN students s ON s.id = a.student_id AND s.status = 'active' AND s.consultant_user_id IS NOT NULL
      JOIN enrollments e ON e.student_id = s.id AND e.status = 'active' JOIN classes c ON c.id = e.class_id JOIN teacher_assignments ta ON ta.class_id = c.id AND ta.is_core = 1 AND ta.status = 'active'
      WHERE COALESCE(a.kind, 'mock') = 'mock' AND a.status != 'cancelled' ORDER BY a.id`).all() as any[])
      .find((x) => { const r = resultOf(x); return r.sosLevel && !r.kckDuoi && conVaiO(x.tvv, 'consultant', x.cn) && dm.sosCoordinationFor(x.attempt_no, r.sosLevel, routeCuaLuot(x), undefined).includes('talk_family'); });
    assert(a, 'seed: cần lượt SOS có Trao đổi với PH, HV có TVV');
    const viec = `SELECT id FROM sos_coordination_actions WHERE attempt_id = ${a.id}`;
    for (const b of ['meeting_phan', 'viec_bao_ph']) conn.prepare(`DELETE FROM ${b} WHERE phoi_hop_id IN (${viec})`).run();
    conn.prepare('DELETE FROM sos_coordination_actions WHERE attempt_id = ?').run(a.id);
    ph.TU_CHON.bat = false; xoaNho();
    try { ph.syncSosCoordination(a, resultOf(a).sosLevel); } finally { ph.TU_CHON.bat = true; xoaNho(); }
    const chon = mot("SELECT id FROM sos_coordination_actions WHERE attempt_id = ? AND kind = 'chon_buoc_sos'", a.id).id as number;
    const o = () => { xoaNho(); return cb.xemChon(loadPrincipal(a.gvcn), chon).buoc.find((x: any) => x.kind === 'talk_family').nguoi.map((n: any) => n.ten).join(); };
    const lead = (tt: string) => conn.prepare(`UPDATE user_roles SET status = ? WHERE branch_id = ? AND role_id = (SELECT id FROM roles WHERE key = 'lead_consultant')`).run(tt, a.cn);
    const coLead = !!mot(`SELECT 1 x FROM user_roles WHERE status = 'active' AND branch_id = ? AND role_id = (SELECT id FROM roles WHERE key = 'lead_consultant')`, a.cn);
    assert(o() === mot('SELECT full_name t FROM users WHERE id = ?', a.tvv).t, `có TVV: ${o()}`);
    conn.prepare('UPDATE students SET consultant_user_id = NULL WHERE id = ?').run(a.student_id);
    if (coLead) { assert(o() === 'Lead TVV', `Lead TVV: ${o()}`); lead('ended'); }
    assert(o() === 'Chưa có TVV', `chưa có TVV: ${o()}`);
    conn.prepare('UPDATE students SET consultant_user_id = ? WHERE id = ?').run(a.tvv, a.student_id);
    conn.prepare("UPDATE users SET status = 'deleted' WHERE id = ?").run(a.tvv);
    assert(o() === 'TVV đã nghỉ', `TVV nghỉ: ${o()}`);
  }));
}
