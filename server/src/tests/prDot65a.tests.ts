/** PHÉP KIỂM ĐỢT 65a (`docs/superpowers/specs/2026-12-30-dot-65/ke-hoach.md`, N560): Case, tin, Công việc. Mỗi ca cuộn lại (`thu`), trừ ca đi qua API (tự dọn). */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { YThucTestKit } from './yThuc.tests.ts';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');

export async function runPrDot65aTests(t: YThucTestKit) {
  const { tatAdminMau } = await import('./tatAdminMau.ts');
  const { check, checkAsync, assert, conn, P, TODAY, addDays, classId } = t as any;
  console.log('\nĐợt 65a · Case, tin, Công việc');
  const accounts: any = await import('../platform/accounts.ts');
  const { loadPrincipal }: any = await import('../permissions.ts');
  const { xoaNho }: any = await import('../platform/nguCanhRequest.ts');
  const { createApp }: any = await import('../app.ts');
  const { createSession, SESSION_COOKIE }: any = await import('../auth.ts');
  const mg: any = await import('../worklist/mgmttasks.ts'), gv: any = await import('../worklist/giaoViec.ts'), tl: any = await import('../worklist/tuyenLe.ts'), lpb: any = await import('../classes/lienPhongBan.ts');
  const cases: any = await import('../cases/cases.ts'), yeuCau: any = await import('../duyet/yeuCau.ts'), q30: any = await import('../cham/baiQuaHan30.ts'), dn: any = await import('../worklist/doiNguoiCham.ts'), pc: any = await import('../classes/phanCongGv.ts'), d: any = await import('../../../shared/domain/index.ts');
  const { voiXacNhan } = await import('../platform/nguCanhRequest.ts');

  const web = (f: string) => fs.readFileSync(path.join(REPO, 'web/src', f), 'utf8');
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const one = (sql: string, ...a: unknown[]) => all(sql, ...a)[0];
  const them = (sql: string, ...a: unknown[]) => Number(conn.prepare(sql).run(...a).lastInsertRowid);
  const bang = (a: unknown, b: unknown, ten: string) => assert(JSON.stringify(a) === JSON.stringify(b), `${ten}: ${JSON.stringify(a)} ≠ ${JSON.stringify(b)}`);
  const lam = (fn: () => any) => { xoaNho(); return fn(); };
  const thu = (fn: () => void) => () => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const MB = one(`SELECT id FROM branches WHERE code = 'MB'`).id as number, HEAD = P.mbManager, NOW = new Date().toISOString(), FT = classId('MB FT 101') as number;
  let so = 0;
  const nguoi = (...vai: [string, string[]][]) => accounts.createAccount(P.admin, { email: `d65a.${++so}${accounts.EMAIL_SUFFIX}`, password: 'matkhau-d65a', fullName: `Người D65A ${so}`, roles: vai.map(([role, branches]) => ({ role, branches })) }).userId as number;
  const goiHttp = async (viec: (goi: (u: number, duong: string, o?: any) => Promise<{ status: number; body: any }>) => Promise<void>) => {
    const sv = createApp().listen(0); await new Promise((r) => sv.once('listening', r));
    try {
      await viec(async (u, duong, o = {}) => {
        const r = await fetch(`http://127.0.0.1:${sv.address().port}/api${duong}`, { method: o.m ?? 'GET', headers: { cookie: `${SESSION_COOKIE}=${createSession(u)}`, 'content-type': 'application/json' }, ...(o.than ? { body: JSON.stringify(o.than) } : {}) });
        return { status: r.status, body: await r.json().catch(() => null) };
      });
    } finally { await new Promise((r) => sv.close(r)); }
  };
  const maxTin = () => one('SELECT COALESCE(MAX(id), 0) n FROM notifications').n as number;
  const nhanTu = (n0: number) => all('SELECT user_id u FROM notifications WHERE id > ? ORDER BY user_id', n0).map((r) => r.u as number);

  // ---------------------------------------------------------------- câu 3 · xong "Nhận thông tin" chỉ báo người giao
  check('65a-3a · N560 ③: GVCN, BPXL xong "Nhận thông tin" của Lộ trình mới: chỉ người giao và người tự bấm Theo dõi (việc con, việc chính) có tin; việc con cuối làm việc chính tự xong cũng vậy; người giao tự làm thì không tin', thu(() => {
    const hv = one(`SELECT s.id, s.full_name ten FROM students s JOIN enrollments e ON e.student_id = s.id AND e.status = 'active' WHERE e.class_id = ? ORDER BY s.id`, FT), theo = nguoi(['teacher', ['MB']]), theoChinh = nguoi(['teacher', ['MB']]);
    tatAdminMau(conn);   // Đợt 70: Admin thử ở prDot70; `thu` trả lại vai
    const chay = (khoa: number, xongBang: (u: number) => any) => {
      lam(() => tl.tuyenLe(HEAD, 'lo_trinh_moi', { khoa, lop: FT, hv: [hv], dong: [], tao: true }));
      const cha = one(`SELECT id FROM tasks WHERE tuyen_loai = 'lo_trinh_moi' AND tuyen_khoa = ?`, khoa).id, con = all('SELECT id, assignee_user_id u FROM tasks WHERE parent_task_id = ? ORDER BY id', cha);
      bang(con.length, 2, 'mẫu: việc con GVCN, BPXL');
      for (const [id, u] of [[con[0].id, theo], [cha, theoChinh]]) conn.prepare(`INSERT INTO viec_theo_doi (loai, ref_id, user_id, nguon, them_boi, luc) VALUES ('van_hanh', ?, ?, 'tay', ?, ?)`).run(id, u, u, NOW);
      return con.map((c: any) => { const n0 = maxTin(); lam(() => mg.updateMgmtTask(xongBang(c.u), c.id, { progress: 'done' })); return nhanTu(n0); });
    };
    const xep = (...a: number[]) => a.sort((x, y) => x - y);
    bang(chay(970_001, (u) => loadPrincipal(u)), [xep(HEAD.userId, theo, theoChinh), xep(HEAD.userId, theoChinh)], 'GVCN, rồi BPXL (việc chính tự xong)');
    bang(chay(970_002, () => HEAD), [xep(theo, theoChinh), [theoChinh]], 'người giao tự làm');
  }));
  check('65a-3b · N560 ③: BPXL xong "Nhận thông tin" của lớp (Chuyển lớp, Đổi GV): chỉ người giao có tin; người giao tự làm, máy giao thì không tin', thu(() => {
    const bp = nguoi(['scheduler', ['MB']]), theo = nguoi(['teacher', ['MB']]);
    const viec = (loai: string, giao: number | null, doi: number | null = null) => them(`INSERT INTO viec_nhan_tin (loai, class_id, branch_id, trang_thai, han, nguoi_luat, tao_boi, giao_boi, tao_luc) VALUES (?, ?, ?, 'mo', ?, ?, ?, ?, ?)`, loai, FT, MB, addDays(TODAY, 3), bp, giao, doi, NOW);
    const xong = (id: number, p: any) => { const n0 = maxTin(); lam(() => lpb.xacNhanNhanTin(p, id)); return nhanTu(n0); };
    const LEAD = loadPrincipal(nguoi(['scheduler', []]));
    for (const loai of ['nhan_lop', 'doi_gv']) {
      assert(lam(() => gv.macDinhNhanTin(gv.docViec('nhan_tin', viec(loai, HEAD.userId)))).length > 1, `${loai}: mẫu cần người theo dõi mặc định`);
      bang(xong(viec(loai, HEAD.userId), loadPrincipal(bp)), [HEAD.userId], `${loai}: BPXL làm`);
      bang(xong(viec(loai, HEAD.userId), HEAD), [], `${loai}: người giao tự làm`);
      bang(xong(viec(loai, HEAD.userId, LEAD.userId), loadPrincipal(bp)), [LEAD.userId], `${loai}: Lead giao lại`);
      bang(xong(viec(loai, null), loadPrincipal(bp)), [], `${loai}: máy giao`);
      const v = viec(loai, HEAD.userId); conn.prepare(`INSERT INTO viec_theo_doi (loai, ref_id, user_id, nguon, them_boi, luc) VALUES ('nhan_tin', ?, ?, 'tay', ?, ?)`).run(v, theo, theo, NOW);
      bang(xong(v, loadPrincipal(bp)), [HEAD.userId, theo].sort((x, y) => x - y), `${loai}: người tự bấm Theo dõi`);
    }
  }));

  // ---------------------------------------------------------------- câu 5 · "Của BPXL" có việc giao tay của đội
  await checkAsync('65a-5 · N560 ⑤, N141, N554: "Của BPXL" của Lead BPXL có mọi việc của đội, máy giao hay giao tay, cả việc ở vai khác của người kiêm vai; tập việc, tổng = khi chọn từng người; việc tự giao, việc người ngoài đội, việc của Lead không vào; Lead làm thay được', async () => {
    const lead = nguoi(['scheduler', []]), b1 = nguoi(['scheduler', ['MB']]), b2 = nguoi(['scheduler', ['CP']]), gvk = nguoi(['teacher', ['MB']]);
    const viec = (p: any, ten: string, u: number, due = addDays(TODAY, -2)) => lam(() => mg.createMgmtTask(p, { title: `D65A ${ten}`, assigneeUserId: u, branchId: MB, due })).id as number;
    const ids = [viec(HEAD, 'việc 1', b1), viec(HEAD, 'việc 2', b2, addDays(TODAY, 3)), viec(HEAD, 'GV', gvk), viec(HEAD, 'Lead', lead), viec(loadPrincipal(b1), 'tự giao', b1)];
    /* Việc theo luật: Trao đổi với PH giao cho BPXL · GV kiêm BPXL (việc GV của người đó). */
    const ph = one(`SELECT v.id, v.phu_trach_id pt FROM viec_bao_ph v JOIN enrollments e ON e.student_id = v.student_id AND e.status = 'active' JOIN classes c ON c.id = e.class_id WHERE v.trang_thai = 'mo' AND v.phoi_hop_id IS NULL AND c.branch_id = ? ORDER BY v.id`, MB), kiem = P.lrTeacher.userId;
    conn.prepare('UPDATE viec_bao_ph SET phu_trach_id = ?, han = ?, han_chon = NULL WHERE id = ?').run(b1, addDays(TODAY, 2), ph.id);
    const vaiKiem = them(`INSERT INTO user_roles (user_id, role_id, branch_id, status, created_at) SELECT ?, id, ?, 'active', ? FROM roles WHERE key = 'scheduler'`, kiem, MB, NOW); xoaNho();
    try {
      await goiHttp(async (goi) => {
        const r = (await goi(lead, '/my-work?nguoi=tat-ca')).body, tay = r.dong.filter((d: any) => ids.includes(Number(/^mgmt:(\d+)$/.exec(d.key)?.[1])));
        bang(tay.map((d: any) => [Number(d.key.slice(5)), d.ownerId, !!d.mine, !!d.lamThay]).sort((a: any, b: any) => a[0] - b[0]), [[ids[0], b1, false, true], [ids[1], b2, false, true], [ids[3], lead, true, false]], 'việc giao tay');
        const { demDongViec }: any = await import('../../../shared/domain/index.ts');
        const chon = (await goi(lead, '/my-work/nguoi-chon')).body.ds;
        const khoa = (ds: any[]) => ds.filter((d) => d.key !== 'score:cham-speaking|cc' /* không hạn, không đếm */).map((d) => d.key).sort();
        const tung = await Promise.all(chon.map((n: any) => goi(lead, `/my-work?nguoi=${n.id}`))) as any[];
        const doi = r.dong.filter((d: any) => !d.mine && d.ownerId != null && chon.some((n: any) => n.id === d.ownerId));
        assert(doi.some((d: any) => d.ownerId === b1 && d.group === 'bao_ph_yt') && doi.some((d: any) => d.ownerId === kiem && d.group === 'score'), `mẫu: ${[...new Set(doi.map((d: any) => `${d.ownerId}:${d.group}`))]}`);
        bang(khoa(doi), khoa(tung.flatMap((x, i) => x.body.dong.filter((d: any) => d.ownerId === chon[i].id))), 'cùng tập việc');
        const cua = demDongViec(r.dong.filter((d: any) => !d.mine && d.ownerId != null), TODAY);
        bang([cua.n, cua.quaHan], [chon.reduce((s: number, n: any) => s + n.viec, 0), chon.reduce((s: number, n: any) => s + n.quaHan, 0)], 'tổng "Của BPXL" = tổng từng người');
      });
    } finally { conn.prepare('UPDATE viec_bao_ph SET phu_trach_id = ? WHERE id = ?').run(ph.pt, ph.id); conn.prepare('DELETE FROM user_roles WHERE id = ?').run(vaiKiem); xoaNho();
      for (const id of ids) conn.prepare('DELETE FROM viec_theo_doi WHERE loai = ? AND ref_id = ?').run('van_hanh', id), conn.prepare('DELETE FROM task_history WHERE task_id = ?').run(id), conn.prepare('UPDATE tasks SET progress = ? WHERE id = ?').run('stopped', id); }
  });

  // ---------------------------------------------------------------- câu 6 · ô GV thành "Chưa có"
  check('65a-6 · N560 ⑥: đổi GV môn thành "Chưa có": bản xem trước ghi đúng số Case GV cũ còn giữ (0 thì 0), lưu xong Case vẫn ở GV đó; A → B thì không ghi', thu(() => {
    const cu = nguoi(['teacher', ['MB']]), moi = nguoi(['teacher', ['MB']]), kho = one(`SELECT student_id id FROM enrollments WHERE class_id = ? AND status = 'active' ORDER BY student_id`, FT).id;
    conn.prepare(`UPDATE teacher_assignments SET status = 'ended', effective_to = ? WHERE class_id = ? AND skill = 'reading' AND status = 'active'`).run(TODAY, FT);
    them(`INSERT INTO teacher_assignments (class_id, user_id, skill, is_core, effective_from, status, created_at) VALUES (?, ?, 'reading', 0, '2026-01-05', 'active', ?)`, FT, cu, NOW);
    conn.prepare('UPDATE users SET status = ? WHERE id = ?').run('active', cu);
    const o = all(`SELECT user_id, skill, is_core FROM teacher_assignments WHERE class_id = ? AND status = 'active'`, FT).map((r) => ({ userId: r.user_id, skill: r.is_core ? null : r.skill, isCore: !!r.is_core }));
    const bo = o.filter((x) => x.userId !== cu), sang = o.map((x) => (x.userId === cu ? { ...x, userId: moi } : x));
    const xem = (slots: any[]) => lam(() => pc.xemTruocLuu(HEAD, { lop: [{ classId: FT, slots }] })).lop, vanO = (slots: any[]) => d.caseVanOPc(xem(slots));
    bang(vanO(bo), [], 'chưa giữ Case nào');
    const caseIds = [1, 2].map((i) => lam(() => cases.reportIssue(loadPrincipal(cu), { studentId: kho, topic: 'reading', primaryCode: d.issuesForTopic('reading')[0].code, title: `D65A R${i}`, summary: 'HV làm chậm ở Passage 3.', parallel: true, idempotencyKey: `d65a-r${i}` })).id as number);
    bang(caseIds.map((id) => one('SELECT owner_user_id u FROM sos_cases WHERE id = ?', id).u), [cu, cu], 'mẫu: Case của GV cũ');
    bang([vanO(bo), xem(bo)[0].cap.length], [[{ ai: cu, n: 2 }], 0], 'thành Chưa có'); bang(vanO(sang), [], 'đổi sang GV khác');
    lam(() => pc.luuPhanCong(HEAD, { lop: [{ classId: FT, slots: bo }], hieuLuc: { loai: 'hom-nay' } }));
    bang(caseIds.map((id) => one('SELECT owner_user_id u FROM sos_cases WHERE id = ?', id).u), [cu, cu], 'lưu xong vẫn ở GV cũ');
    for (const f of ['modules/classes/TeacherAssignPanel.tsx', 'modules/students/GocPhanCongGv.tsx']) assert(/hopCaseVanO\(ds, /.test(web(f)) && /san=\{hop\.san\}/.test(web(f)), `${f}: mở hộp`);
  }));

  // ---------------------------------------------------------------- câu 7 · một tên "Xin ý kiến"
  check('65a-7 · N560 ⑦: nút, lịch sử, thẻ, tin, câu lỗi, Hướng dẫn, bản Anh cùng một tên "Xin ý kiến" / "Ask Head"; khoá dữ liệu giữ', thu(() => {
    bang([d.PLAN_DECISION_NGAN.ask_manager, d.PLAN_DECISION_LABEL.ask_manager, d.NEXT_STEP_LABEL.ask_manager, d.LOAI_YC_META.xin_y_kien.nhan], Array(4).fill('Xin ý kiến'), 'nhãn');
    const hv = one(`SELECT s.id, s.full_name ten FROM students s JOIN enrollments e ON e.student_id = s.id AND e.status = 'active' WHERE e.class_id = ? ORDER BY s.id`, FT);
    const c = lam(() => cases.reportIssue(P.lrTeacher, { studentId: hv.id, topic: 'listening', primaryCode: d.issuesForTopic('listening')[0].code, title: 'D65A xin', summary: 'HV bỏ sót số ở Section 2.', parallel: true, idempotencyKey: 'd65a-xin' })).id;
    lam(() => cases.recordIntervention(P.lrTeacher, c, { kind: 'self_study', description: 'Tự học nghe chép 15 phút', status: 'started', startedDate: addDays(TODAY, -1) }));
    const pa = one('SELECT MAX(id) id FROM case_interventions WHERE case_id = ?', c).id, ghi = (o: object) => lam(() => cases.updateResult(P.lrTeacher, pa, { outcome: 'worse', note: 'HV nghe sót nhiều hơn', decision: 'ask_manager', ...o }, { boQuaKy: true }));
    let loi = ''; try { ghi({}); } catch (e: any) { loi = e.message; } assert(/^Xin ý kiến thì ghi rõ/.test(loi), `câu lỗi: ${loi}`);
    ghi({ decisionNote: 'Nhờ Head xem có nên đổi PA không' });
    const y = one(`SELECT id, loai FROM yeu_cau_duyet WHERE doi_tuong_loai = 'intervention' AND doi_tuong_id = ?`, pa); bang([y.loai, one('SELECT next_step n FROM case_followups WHERE intervention_id = ?', pa).n], ['xin_y_kien', 'ask_manager'], 'khoá dữ liệu');
    bang([...new Set(all('SELECT title FROM notifications WHERE dedup_key = ?', `duyet-yt:${y.id}`).map((r) => r.title))], [`Việc mới · Xin ý kiến · ${hv.ten}`], 'tin của Head');
    /* Mọi chuỗi còn vẽ ra: không còn tên cũ (chú thích trong mã và từ khoá tìm Hướng dẫn thì được). */
    const tep = (dir: string): string[] => fs.readdirSync(path.join(REPO, dir), { withFileTypes: true }).flatMap((x) => (x.isDirectory() ? (x.name === 'tests' ? [] : tep(`${dir}/${x.name}`)) : /\.tsx?$/.test(x.name) ? [`${dir}/${x.name}`] : []));
    const con = ['shared/domain', 'shared/huongDan', 'server/src', 'web/src'].flatMap(tep).flatMap((f) => fs.readFileSync(path.join(REPO, f), 'utf8').split('\n').filter((l) => /['"`>][^'"`]*(xin hỗ trợ|xin Head hỗ trợ)/i.test(l) && !/^\s*(\/?\*|\/\/)/.test(l) && !/tuKhac/.test(l) && !/\/\*.*xin hỗ trợ.*(\*\/)?$/i.test(l)).map((l) => `${f}: ${l.trim().slice(0, 80)}`));
    bang(con, [], 'còn tên cũ');
  }));

  // ---------------------------------------------------------------- câu 9 · chân khung theo form đang gõ
  check('65a-9 · N560 ⑨: hai form cùng mở trong một Case: nút lưu ở chân khung theo form vừa bấm, vừa gõ; bấm nút lưu tại chỗ của form kia không dời nút giữa cú bấm; form PA mới cũng đưa nút xuống chân; nhãn nói rõ lưu gì', () => {
    const k = web('ui/KhungPanel.tsx'), cn = web('modules/cases/CapNhatTuan.tsx'), tt = web('modules/cases/ThaoTacCase.tsx');
    assert(/h\.at\(-1\) === id \? h : \[\.\.\.h\.filter\(\(x\) => x !== id\), id\]/.test(k), 'form gọi sau cùng đứng cuối hàng, kể cả khi đã có trong hàng');
    assert(/const SK = \['click', 'keyup', 'input'\] as const;/.test(k) && /closest\?\.\('footer, \[data-nut-form\]'\)\) return;/.test(k), 'nghe bấm và gõ, trừ hàng nút');
    assert(/useKheChan\(useContext\(KhungTrongThe\), thanForm\)/.test(cn) && /ref=\{thanForm\}/.test(cn) && /nhieuForm && nhanLuu === t\('Lưu'\) \? t\('Lưu kết quả'\)/.test(cn), 'form Kết quả');
    assert(/useKheChan\(useContext\(KhungTrongThe\), than\)/.test(tt) && /ref=\{than\}/.test(tt) && /createPortal\([\s\S]{0,120}\{nut\}<\/span>, kheNut\)/.test(tt), 'form PA mới');
    assert(/hang-luu-dinh \$\{nhieuForm \? '!static'/.test(cn) && /hang-luu-dinh \$\{kheNgoai\?\.nhieu \? '!static'/.test(k), 'hai form: hàng nút tại chỗ không dính đáy, không chồng lên chân khung');
    for (const [f, n] of [['modules/cases/CapNhatTuan.tsx', 1], ['modules/cases/ThaoTacCase.tsx', 1]] as const) bang((web(f).match(/data-nut-form/g) ?? []).length, n, `${f}: hàng nút tại chỗ có dấu`);
  });

  // ---------------------------------------------------------------- câu 8 · Head từ chối xin Chốt Case: form có sẵn nội dung đã gửi
  check('65a-8 · N560 ⑧: Head từ chối xin Chốt Case: Case trả lý do, người từ chối, kết quả, kết luận, điểm đã gửi (cả điểm của lần ghi kết quả cuối); đang chờ, duyệt rồi thì không; sau lúc gửi có kết quả PA, điểm mới, người khác chốt rồi mở lại thì chỉ còn lý do; người không chốt được Case không thấy', thu(() => {
    const GV = P.lrTeacher, KL = 'HV nghe số đúng nhiều hơn', DIEM = [{ skill: 'listening', component: null, score: 6.5, total: null }], NGAY = addDays(TODAY, -1);
    const hv = one(`SELECT s.id FROM students s JOIN enrollments e ON e.student_id = s.id AND e.status = 'active' JOIN learning_cycles c ON c.student_id = s.id AND c.status = 'active' WHERE e.class_id = ? ORDER BY s.id DESC`, FT).id;
    const pa = (id: number) => { lam(() => cases.recordIntervention(GV, id, { kind: 'self_study', description: 'Tự học nghe chép 15 phút', status: 'started', startedDate: NGAY })); return one('SELECT MAX(id) id FROM case_interventions WHERE case_id = ?', id).id as number; };
    let lan = 0;
    const caseMoi = () => { const id = lam(() => cases.reportIssue(GV, { studentId: hv, topic: 'listening', primaryCode: d.issuesForTopic('listening')[0].code, title: `D65A ${++lan}`, summary: 'HV bỏ sót số ở Section 2.', parallel: true, idempotencyKey: `d65a-${lan}` })).id as number; return { id, pa: [pa(id), pa(id)] }; };
    const gui = (id: number, x: object = {}) => lam(() => voiXacNhan(() => cases.closeCaseOutcome(GV, id, { outcome: 'improved', note: KL, closedOn: NGAY, metrics: DIEM, ...x })));
    const the = (id: number) => one(`SELECT id FROM yeu_cau_duyet WHERE loai = 'ket_thuc_case' AND doi_tuong_loai = 'sos_case' AND doi_tuong_id = ? ORDER BY id DESC`, id).id;
    /* Đồng hồ thật: mọi thứ trước lúc này lùi về hôm qua, việc sau đó mới là "sau lúc gửi". */
    const tuChoi = (id: number) => { lam(() => yeuCau.tuChoiYeuCau(HEAD, the(id), 'Chạy thêm một kỳ nữa')); conn.prepare('UPDATE yeu_cau_duyet SET tao_luc = ? WHERE id = ?').run(`${NGAY}T03:00:00.000Z`, the(id));
      conn.prepare('UPDATE case_followups SET created_at = ? WHERE case_id = ?').run(`${NGAY}T03:00:00.000Z`, id); conn.prepare('UPDATE case_milestones SET created_at = ? WHERE case_id = ?').run(`${NGAY}T02:00:00.000Z`, id);
      conn.prepare(`UPDATE assessment_scores SET entered_at = ? WHERE entered_at > ? AND attempt_id IN (SELECT id FROM assessment_attempts WHERE student_id = ?)`).run(`${NGAY}T02:00:00.000Z`, `${NGAY}T02:00:00.000Z`, hv); };
    const doc = (id: number, p: any = GV) => lam(() => cases.caseDetail(p, id)).tuChoiKetThuc;
    const gon = (x: any) => x && [x.lyDo, x.nguoi, x.dien && [x.dien.outcome, x.dien.note, x.dien.diem?.map((m: any) => m.score) ?? null]];
    const DU = ['Chạy thêm một kỳ nữa', HEAD.fullName, ['improved', KL, [6.5]]], CHI = [DU[0], DU[1], null];

    const a = caseMoi(); bang(doc(a.id), null, 'chưa gửi lần nào');
    gui(a.id); bang(doc(a.id), null, 'đang chờ Head'); tuChoi(a.id); bang(gon(doc(a.id)), DU, 'từ chối');
    bang(doc(a.id, P.cxStaff ?? loadPrincipal(nguoi(['cx', ['MB']]))), null, 'người không chốt được Case');
    gui(a.id); bang(doc(a.id), null, 'gửi lại: đang chờ'); lam(() => yeuCau.duyetYeuCau(HEAD, the(a.id))); bang(doc(a.id), null, 'Head duyệt');
    const b = caseMoi(); gui(b.id, { metrics: undefined }); tuChoi(b.id); bang(gon(doc(b.id)), [DU[0], DU[1], ['improved', KL, null]], 'không ghi điểm');
    lam(() => cases.updateResult(GV, b.pa[0], { outcome: 'partial', note: 'Tuần này HV làm thêm hai bài', decision: 'keep' }, { boQuaKy: true })); bang(gon(doc(b.id)), CHI, 'có kết quả PA mới');
    const c = caseMoi(); gui(c.id); tuChoi(c.id); lam(() => voiXacNhan(() => cases.closeCaseOutcome(HEAD, c.id, { outcome: 'worse', note: 'Head chốt thẳng Case này' }))); bang(doc(c.id), null, 'Case đã chốt');
    lam(() => cases.moLaiCase(HEAD, c.id)); bang(gon(doc(c.id)), CHI, 'người khác chốt rồi mở lại');
    const e = caseMoi(); gui(e.id); tuChoi(e.id); const luot = one('SELECT id FROM assessment_attempts WHERE student_id = ? ORDER BY id DESC', hv).id;
    conn.prepare(`DELETE FROM assessment_scores WHERE attempt_id = ? AND skill IN ('listening', 'reading')`).run(luot);
    them(`INSERT INTO assessment_scores (attempt_id, skill, band, entered_at) VALUES (?, 'reading', 6, ?)`, luot, NOW); bang(gon(doc(e.id)), DU, 'điểm mới của kỹ năng khác: vẫn điền');
    them(`INSERT INTO assessment_scores (attempt_id, skill, band, entered_at) VALUES (?, 'listening', 6, ?)`, luot, NOW); bang(gon(doc(e.id)), CHI, 'có điểm mới');

    /* Gửi từ lần ghi kết quả cuối của một PA: điểm nằm ở lần ghi đó. */
    const g = caseMoi(); conn.prepare(`UPDATE case_interventions SET preset = 1, confirmed_at = ?, followup_due = ?, action_due = ?, moc_quy_che = 'one_month' WHERE id = ?`).run(NOW, NGAY, addDays(TODAY, 1), g.pa[0]);
    lam(() => cases.updateResult(GV, g.pa[0], { outcome: 'partial', note: KL, metrics: DIEM, cuoi: { ket: 'ket_thuc' } }, { boQuaKy: true })); tuChoi(g.id);
    bang(gon(doc(g.id)), [DU[0], DU[1], ['improved', KL, [6.5]]], 'gửi từ lần ghi kết quả cuối');
    /* Web: form và khối Kết luận đọc đúng trường này. */
    const cp = web('modules/cases/CasePanel.tsx'), tt = web('modules/cases/ThaoTacCase.tsx');
    assert(/dien=\{data\.tuChoiKetThuc\?\.dien\}/.test(cp) && (cp.match(/\{tuChoiKt\}/g) ?? []).length === 2 && /giu\?\.current\?\.note \?\? dien\?\.note/.test(tt), 'web nối form chốt với thẻ bị từ chối');
  }));

  // ---------------------------------------------------------------- câu 17 · đổi người chấm ngay ở "Bài quá 30 ngày"
  check('65a-17 · N560 ⑰, N225: dòng "Bài quá 30 ngày" có lựa chọn GV lúc thi / GV đang dạy cho Head, Quản trị; GVCN, Admin, GV cũ chỉ thấy tên; đổi rồi Hoàn tác thì tên theo đúng', thu(() => {
    const cu = nguoi(['teacher', ['MB']]), moi = nguoi(['teacher', ['MB']]), doi = addDays(TODAY, -40);
    const pc = (u: number, tt: string, tu: string, den: string | null) => them(`INSERT INTO teacher_assignments (class_id, user_id, skill, is_core, effective_from, effective_to, status, created_at) VALUES (?, ?, 'reading', 0, ?, ?, ?, ?)`, FT, u, tu, den, tt, NOW);
    conn.prepare(`UPDATE teacher_assignments SET status = 'ended', effective_to = '2025-12-31' WHERE class_id = ? AND skill = 'reading' AND status = 'active'`).run(FT);
    pc(moi, 'active', doi, null); pc(cu, 'ended', '2026-01-05', addDays(doi, -1));
    for (const x of all(`SELECT a.id, substr(kp.week_start, 1, 10) tuan FROM assessment_attempts a JOIN attempt_skills k ON k.attempt_id = a.id AND k.skill = 'reading' JOIN report_periods kp ON kp.id = k.planned_period_id
      WHERE a.class_id = ? AND a.kind = 'mock' AND a.status != 'cancelled' AND k.required = 1 AND k.sit_status NOT IN ('cancelled', 'absent') AND kp.week_start BETWEEN '2026-01-05' AND ?`, FT, addDays(TODAY, -42))) {
      conn.prepare('UPDATE assessment_attempts SET o_cho_tu = ?, deadline_override = NULL WHERE id = ?').run(x.tuan, x.id); conn.prepare('UPDATE attempt_skills SET deadline_override = NULL WHERE attempt_id = ?').run(x.id);
      conn.prepare(`DELETE FROM assessment_scores WHERE attempt_id = ? AND skill = 'reading'`).run(x.id);
    }
    const ds = (p: any) => lam(() => q30.dsBaiQuaHan30(p, { classId: FT }, true)).rows.filter((r: any) => r.skill === 'reading') as any[];
    const a = ds(HEAD).find((r) => r.gvId === cu); assert(a, 'mẫu: bài reading của GV cũ');
    const ten = (id: number) => one('SELECT full_name n FROM users WHERE id = ?', id).n, cua = (p: any) => ds(p).find((r) => r.attemptId === a.attemptId);
    const DOI = (theo: boolean) => ({ kn: 'reading', ten: 'R', tuan: a.tuan, lucThi: { id: cu, ten: ten(cu) }, dangDay: { id: moi, ten: ten(moi) }, theoDangDay: theo });
    const bo = (x: any) => x && { ...x, ten: 'R' };
    for (const [vai, p] of [['Head', HEAD], ['Quản trị', P.admin]] as const) bang(bo(cua(p)?.doi), DOI(false), vai);
    const gvcn = one(`SELECT user_id u FROM teacher_assignments WHERE class_id = ? AND is_core = 1 AND status = 'active'`, FT).u;
    for (const [vai, u] of [['GVCN', gvcn], ['Admin', nguoi(['office_admin', ['MB']])], ['GV cũ', cu]] as const) { const r = cua(loadPrincipal(u)); bang([r?.gvId, r?.doi ?? null], [cu, null], `${vai}: chỉ tên`); }
    const o = cua(HEAD).doi, gui = (theo: boolean, giu: number, x: object = {}) => lam(() => dn.doiNguoiCham(HEAD, { classId: FT, kn: o.kn, tuan: o.tuan, theoDangDay: theo, nguoiGiu: giu, ...x }));
    gui(true, cu); bang([cua(HEAD).gvId, cua(HEAD).gv, bo(cua(HEAD).doi)], [moi, ten(moi), DOI(true)], 'chuyển bằng đúng nhóm của dòng');
    gui(false, moi, { hoanTac: true }); bang([cua(HEAD).gvId, bo(cua(HEAD).doi)], [cu, DOI(false)], 'Hoàn tác');
    const pn = web('modules/cham/PanelQuaHan30.tsx');
    assert(/<ODoiCham[\s\S]{0,200}invalidate\(DUONG_QUA_30\)/.test(pn), 'web: đổi và Hoàn tác đều đọc lại danh sách');
  }));
}
