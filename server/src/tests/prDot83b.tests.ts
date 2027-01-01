/** PHÉP KIỂM ĐỢT 83b (N601): Công việc, vi phạm, duyệt, chuông. Ca ghi chạy trong giao dịch cuộn lại. Tên trong ca là tên giả. */
import { readFileSync } from 'node:fs';
import { emailThu } from '../seed/emailThu.ts';

export async function runPrDot83bTests(t: any) {
  const { check, checkAsync, assert, conn, P, TODAY, addDays, classId } = t;
  console.log('\nĐợt 83b · Công việc, vi phạm, duyệt, chuông');
  const { xoaNho }: any = await import('../platform/nguCanhRequest.ts'), { loadPrincipal }: any = await import('../permissions.ts');
  const gv: any = await import('../worklist/giaoViec.ts'), mw: any = await import('../worklist/mywork.ts'), xu: any = await import('../yThuc/xuLy.ts'), viol: any = await import('../yThuc/violations.ts');
  const sosCha: any = await import('../yThuc/sosCha.ts');
  const lazy = { sua: await import('../duyet/deXuatSua.ts') as any, X2: await import('../yThuc/tuyen.ts') as any, mg: await import('../worklist/mgmttasks.ts') as any, lo: await import('../yThuc/lo.ts') as any, sos: await import('../cases/sosAuto.ts') as any, yc: await import('../duyet/yeuCau.ts') as any, chia: await import('../platform/chiaNghi.ts') as any, pc: await import('../classes/phanCongGv.ts') as any, st: await import('../students/students.ts') as any, xoa: await import('../platform/xoaTaiKhoan.ts') as any, X: await import('../../../shared/domain/index.ts') as any, td: await import('../classes/theoDoiBcPh.ts') as any, tdv: await import('../worklist/theoDoiViec.ts') as any, mo: await import('../worklist/moViec.ts') as any, nc: await import('../platform/nguCanhRequest.ts') as any };
  const intake: any = await import('../classes/intake.ts'), { boLichTuTao }: any = await import('./luotThu.ts');
  const json = (x: unknown) => JSON.stringify(x), bang = (co: unknown, can: unknown, ten = '') => assert(json(co) === json(can), `${ten}: có ${json(co)}, cần ${json(can)}`);
  const all = (q: string, ...a: any[]) => conn.prepare(q).all(...a) as any[], one = (q: string, ...a: any[]) => all(q, ...a)[0];
  const lam = <T>(fn: () => T): T => { xoaNho(); try { return fn(); } finally { xoaNho(); } };
  const thu = (fn: () => void) => () => { conn.exec('BEGIN IMMEDIATE'); try { lam(fn); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const ma = (fn: () => unknown): number => { try { lam(fn); return 200; } catch (e: any) { if (e?.status) return e.status; throw e; } };

  const gvcn = P.coreTeacher, lop = classId('MB FT 101');
  let seq = 0;
  const em = (): number => {
    const ten = `D83B HV ${++seq}`;
    lam(() => intake.commitIntake(P.admin, { classId: lop, rows: [{ fullName: ten, target: 7, email: emailThu(), dob: '2010-01-01' }], idempotencyKey: `d83b-${seq}` }));
    const sid = one('SELECT id FROM students WHERE full_name = ?', ten).id as number;
    boLichTuTao(conn, one("SELECT id FROM learning_cycles WHERE student_id = ? AND status = 'active'", sid).id); xoaNho();
    return sid;
  };
  const ghi = (sid: number, x: any = {}): number => lam(() => viol.recordViolation(x.p ?? P.subjectTeacher, { studentId: sid, category: 'homework', ten: x.ten ?? 'D83B lỗi', occurredOn: addDays(TODAY, -1) }).violation.id);
  const xuLy = (sid: number, ids: number[], v: object = {}) => lam(() => xu.xacNhanXuLy(gvcn, sid, { violationIds: ids, note: '', ...v }));
  /** TVV đã báo PH mọi việc của lần `id` → vi phạm sau đó là đợt mới. */
  const dongDot = (id: number) => { conn.prepare("UPDATE viec_bao_ph SET trang_thai = 'xong' WHERE measure_id = ?").run(id); conn.prepare("UPDATE meeting_phan SET trang_thai = 'xong' WHERE xu_ly_id = ?").run(id); xoaNho(); };
  const khoi = (loai: string, id: number, p = gvcn) => lam(() => gv.xemGiaoViec(p, loai, id));

  // ---------------------------------------------------------------- ý 1
  check('83b-1 · HV có đợt vi phạm mới: khung Xử lý vi phạm không mang Mô tả, tên, Khẩn cấp, lịch sử của đợt trước; gõ Mô tả mới lưu được; chữ cũ vẫn đọc được ở lần xử lý cũ', thu(() => {
    const sid = em(), v1 = ghi(sid), CU = 'Chữ GVCN gõ ở đợt trước';
    lam(() => gv.suaMoTa(gvcn, 'xu_ly', sid, { moTa: CU, moTaCu: null })); lam(() => gv.suaTen(gvcn, 'xu_ly', sid, { ten: 'Tên đợt trước', tenCu: null })); lam(() => gv.datKhan(gvcn, 'xu_ly', sid, { khan: true, khanCu: false }));
    const may = khoi('xu_ly', sid).tenMay, r = xuLy(sid, [v1]), ph = one('SELECT id FROM viec_bao_ph WHERE measure_id = ?', r.id).id;
    bang([khoi('xu_ly', sid).moTa?.noiDung, khoi('bao_ph', ph).viecChinh.moTa], [CU, CU], 'đợt trước vừa xong');
    dongDot(r.id);
    ghi(sid, { ten: 'D83B lỗi hai' });
    const k = khoi('xu_ly', sid), dong = lam(() => mw.myWork(loadPrincipal(gvcn.userId))).dong.flatMap((d: any) => [d, ...(d.con ?? [])]).find((d: any) => d.key === `yt_xu_ly:${sid}`);
    bang([k.mo, k.moTa, k.tenRieng, !!k.khan, k.lichSu.length], [true, null, null, false, 0], 'khung đợt mới');
    bang([!!dong, dong?.tenRieng ?? null, !!dong?.khan], [true, null, false], 'dòng ở Công việc');
    bang(khoi('bao_ph', ph).viecChinh.moTa, CU, 'lần cũ trước khi gõ');
    bang(ma(() => gv.suaMoTa(gvcn, 'xu_ly', sid, { moTa: 'Chữ đợt mới', moTaCu: null })), 200, 'gõ Mô tả đợt mới');
    bang([khoi('xu_ly', sid).moTa?.noiDung, khoi('bao_ph', ph).viecChinh.moTa, khoi('xu_ly', sid).tieuDe.startsWith(may)], ['Chữ đợt mới', CU, true], 'hai đợt, hai chữ');
    bang([ma(() => gv.suaTen(gvcn, 'xu_ly', sid, { ten: 'Tên đợt mới', tenCu: null })), ma(() => gv.datKhan(gvcn, 'xu_ly', sid, { khan: true, khanCu: false }))], [200, 200], 'tên, Khẩn cấp đợt mới');
  }));
  check('83b-1b · đợt mới chưa ai đụng, sửa Mô tả ở lần xử lý cũ: lần cũ nhận chữ mới, đợt mới vẫn trống', thu(() => {
    const sid = em(), v1 = ghi(sid);
    lam(() => gv.suaMoTa(gvcn, 'xu_ly', sid, { moTa: 'Chữ cũ', moTaCu: null }));
    const r = xuLy(sid, [v1]), ph = one('SELECT id FROM viec_bao_ph WHERE measure_id = ?', r.id).id;
    dongDot(r.id); ghi(sid, { ten: 'D83B lỗi hai' });
    bang(ma(() => xu.suaMoTaLan(gvcn, r.id, { moTa: 'Chữ cũ đã sửa', moTaCu: 'Chữ cũ' })), 200, 'sửa lần cũ');
    bang([khoi('bao_ph', ph).viecChinh.moTa, khoi('xu_ly', sid).moTa], ['Chữ cũ đã sửa', null], 'sau sửa');
  }));

  // ---------------------------------------------------------------- ý 2
  check('83b-2 · Công việc › Tất cả: việc con của Xử lý vi phạm, Đã thực hiện, SOS, việc khung hiện khi việc chính không còn ở danh sách, không thêm dòng khi còn; số ở hộp Chọn người không đổi', thu(() => {
    const mg: any = lazy.mg, cn = one("SELECT id FROM branches WHERE code = 'MB'").id, head = P.mbManager, lam1 = one(`SELECT ur.user_id id FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE r.key = 'scheduler' AND ur.status = 'active' AND ur.branch_id = ? ORDER BY 1`, cn).id;
    const con = (chaLoai: string, chaId: number) => lam(() => mg.createMgmtTask(P.admin, { title: `Việc con 83b ${++seq}`, due: addDays(TODAY, 3), chaLoai, chaId, assigneeUserId: lam1 }).id as number);
    const dem = () => lam(() => mw.soViecNguoiChon(loadPrincipal(head.userId), null)).find((n: any) => n.id === lam1)?.viec;
    const w = lam(() => mw.myWork(loadPrincipal(head.userId), { nguoi: 'tat-ca' })), sid = em(), v1 = ghi(sid), goc = dem();
    const sos = w.items.find((i: any) => i.key.startsWith('sos_cha:')).attemptId, hs = w.items.find((i: any) => i.group === 'bo_sung_ho_so').emIds[0];
    const c: Record<string, number> = { xu_ly: con('xu_ly', sid), sos: con('sos', sos), bo_sung_ho_so: con('bo_sung_ho_so', hs) };
    const thay = () => { const k = new Set(lam(() => mw.myWork(loadPrincipal(head.userId), { nguoi: 'tat-ca' })).items.map((i: any) => i.key)); return Object.fromEntries(Object.entries(c).map(([t2, id]) => [t2, k.has(`mgmt:${id}`)])); };
    bang([thay(), dem() - goc], [{ xu_ly: false, sos: false, bo_sung_ho_so: false }, 3], 'việc chính còn ở danh sách');
    xuLy(sid, [v1]);
    conn.prepare(`INSERT INTO viec_sos_cha (attempt_id, xong_luc, xong_boi) VALUES (?, '${TODAY}T00:00:00Z', 7) ON CONFLICT(attempt_id) DO UPDATE SET xong_luc = excluded.xong_luc`).run(sos);
    conn.prepare("UPDATE students SET email = 'hv@example.com', dob = '2010-01-01' WHERE id = ?").run(hs); conn.prepare('UPDATE learning_cycles SET start_period_id = COALESCE(start_period_id, (SELECT MIN(id) FROM report_periods)), target_score = COALESCE(target_score, 7) WHERE student_id = ?').run(hs); xoaNho();
    bang([thay(), dem() - goc], [{ xu_ly: true, sos: true, bo_sung_ho_so: true }, 3], 'việc chính đã xong');
    bang(lam(() => mw.myWork(loadPrincipal(head.userId), { nguoi: 'tat-ca' })).items.some((i: any) => 'chaO' in i), false, 'trường tạm không ra web');
    /* Đợt vi phạm mới, chưa ai đụng: việc con của đợt trước không nằm trong khung đợt mới nên vẫn có dòng. */
    dongDot(one('SELECT MAX(id) id FROM discipline_measures WHERE student_id = ?', sid).id); ghi(sid, { ten: 'D83B lỗi hai' });
    bang([khoi('xu_ly', sid).viecCon.length, thay().xu_ly], [0, true], 'đợt mới');
  }));

  // ---------------------------------------------------------------- ý 3
  check('83b-3 · hai người cùng đổi riêng tháng của một HV (bảng cả lớp, hồ sơ HV): người sau được báo, tháng người trước giữ; không chạm ô tháng thì vẫn lưu được', thu(() => {
    const lo: any = lazy.lo, head = P.mbManager, sid = em(), T = (n: number) => addDays(TODAY, -n).slice(0, 7), khai = () => one('SELECT bac, thang FROM y_thuc_khai_bac WHERE student_id = ?', sid);
    lam(() => xu.khaiBac(gvcn, sid, { bac: 1, thang: T(0), ghiChu: 'Khai đầu khoá' }));
    const e = lam(() => lo.loYThucLop(head, lop)).em.find((x: any) => x.studentId === sid), gui = (x: any) => lam(() => lo.loCapBac(head, lop, { em: [{ studentId: sid, bac: 1, luc: e.capBac.luc, bacDangCo: e.bac, ...x }] })).em[0];
    bang(gui({ thang: T(40), thangCu: e.capBac.thang }).ok, true, 'người thứ nhất');
    const k = gui({ thang: T(80), thangCu: e.capBac.thang }); bang([k.ok, k.ma, khai().thang], [false, 409, T(40)], 'người thứ hai, bảng cả lớp');
    bang(ma(() => xu.suaKhaiBac(head, sid, { bac: 1, thang: T(80), ghiChu: 'Sửa tháng', bacCu: 1, bacDangCo: 1, thangCu: T(0) })), 409, 'hồ sơ HV, Head'); bang(ma(() => xu.suaKhaiBac(gvcn, sid, { bac: 1, thang: T(80), ghiChu: 'Sửa tháng khai', bacCu: 1, bacDangCo: 1, thangCu: T(0) })), 409, 'hồ sơ HV, GVCN');
    bang([gui({ bac: 2 }).ok, khai()], [true, { bac: 2, thang: T(40) }], 'đổi bậc, không chạm ô tháng');
  }));

  // ---------------------------------------------------------------- ý 4
  check('83b-4 · người gửi sửa đề xuất rồi Hoàn tác: nội dung trước khi sửa về nguyên, thẻ vẫn chờ duyệt; ba form sửa đề xuất đều có Hoàn tác', thu(() => {
    const yc: any = lazy.yc, sid = em(), the = () => one("SELECT id, ly_do, du_lieu, trang_thai FROM yeu_cau_duyet WHERE hoc_vien_id = ? ORDER BY id DESC LIMIT 1", sid);
    lam(() => lazy.sua.guiDeXuatSua(gvcn, sid, { truong: 'target', moi: 7.5, lyDo: 'Lý do cũ' }));
    const cu = the();
    lam(() => yc.suaYeuCau(gvcn, cu.id, { truong: 'target', moi: 8, lyDo: 'Lý do mới' }));
    bang([the().ly_do, the().du_lieu === cu.du_lieu], ['Lý do mới', false], 'sau sửa');
    lam(() => yc.suaYeuCau(gvcn, cu.id, { truong: 'target', moi: 7.5, lyDo: 'Lý do cũ' }));
    bang(the(), cu, 'sau Hoàn tác');
    for (const f of ['duyet/DeXuatSuaPanel.tsx', 'duyet/TheYeuCau.tsx', 'students/ChuyenLopPanel.tsx'])
      assert(/(hoanTac|HoanTac)\([\s\S]{0,160}(api\.put\(`\/yeu-cau|veCu\()/.test(readFileSync(`web/src/modules/${f}`, 'utf8')), `${f}: chưa có Hoàn tác sau sửa`);
  }));

  // ---------------------------------------------------------------- ý 5
  const PA = (caseId: number) => json([all('SELECT * FROM case_interventions WHERE case_id = ? ORDER BY id', caseId), one('SELECT * FROM sos_cases WHERE id = ?', caseId), all('SELECT * FROM sos_case_history WHERE case_id = ? ORDER BY id', caseId)]);
  check('83b-5a · rút thẻ "Giữ PA của tôi" có Hoàn tác: PA, Case, thẻ y như trước khi rút; người khác bấm thì 403; đã chọn PA khác thì 409 và không đụng gì', thu(() => {
    const ca = (): { c: any; q: number; yc: number; p: any } => {
      const c = one("SELECT sc.id, iv.id AS pa, sc.owner_user_id AS gv FROM sos_cases sc JOIN case_interventions iv ON iv.case_id = sc.id WHERE sc.status = 'in_progress' AND iv.kind = 'tutor' AND iv.status = 'started' AND NOT EXISTS (SELECT 1 FROM case_interventions x WHERE x.case_id = sc.id AND x.preset = 1) ORDER BY sc.id LIMIT 1");
      const cot = all("SELECT name FROM pragma_table_info('case_interventions') WHERE name != 'id'").map((x) => x.name), thay: Record<string, string> = { kind: "'self_study'", preset: '1', status: "'planned'", started_date: 'NULL', confirmed_by: 'NULL', confirmed_at: 'NULL', moc_quy_che: "'one_month'" };
      const q = Number(conn.prepare(`INSERT INTO case_interventions (${cot.join(',')}) SELECT ${cot.map((x) => thay[x] ?? x).join(',')} FROM case_interventions WHERE id = ?`).run(c.pa).lastInsertRowid), p = loadPrincipal(c.gv);
      lam(() => lazy.sos.giuPaGv(p, q, { lyDo: 'PA đang chạy hợp với HV' }));
      return { c, q, p, yc: one("SELECT id FROM yeu_cau_duyet WHERE loai = 'giu_pa_gv' AND doi_tuong_id = ? AND trang_thai = 'cho'", q).id };
    };
    const x = ca(), the = () => one('SELECT * FROM yeu_cau_duyet WHERE id = ?', x.yc), truoc = json([PA(x.c.id), the()]);
    bang(lam(() => lazy.yc.rutYeuCau(x.p, x.yc)).coTheHoanTac, true, 'rút'); assert(json([PA(x.c.id), the()]) !== truoc, 'đã rút');
    bang(ma(() => lazy.yc.boRutYeuCau(P.mbManager, x.yc)), 403, 'người khác');
    lam(() => lazy.yc.boRutYeuCau(x.p, x.yc)); assert(json([PA(x.c.id), the()]) === truoc, 'chưa về như trước');
    lam(() => lazy.yc.rutYeuCau(x.p, x.yc)); lam(() => lazy.sos.xacNhanPaQuyChe(x.p, x.q, { chon: 'them', description: 'Tự học theo quy chế', performerSelf: true }));
    const sau = PA(x.c.id); bang([ma(() => lazy.yc.boRutYeuCau(x.p, x.yc)), PA(x.c.id) === sau], [409, true], 'đã chọn theo quy chế');
  }));
  check('83b-5b · rút đề xuất vi phạm, rồi lần xử lý của HV khác ra đời: Hoàn tác vẫn chạy, hai lần xử lý không trùng số', thu(() => {
    const sid = em(), k = em(), vp = [ghi(sid), ghi(sid)], vk = ghi(k), lan = () => json([all('SELECT * FROM discipline_measures WHERE student_id = ?', sid), all('SELECT * FROM measure_violations WHERE violation_id IN (SELECT id FROM violations WHERE student_id = ?) ORDER BY 1, 2', sid)]);
    const m = lam(() => xu.deXuat(gvcn, sid, { kind: 'report_4_meeting', violationIds: vp, note: 'Vi phạm nặng, xin vượt bậc', taoMoi: true })).id; lam(() => xu.guiDeXuat(gvcn, m, { taoMoi: true }));
    const y = one("SELECT id FROM yeu_cau_duyet WHERE loai = 'y_thuc' AND doi_tuong_id = ?", m).id, truoc = lan(); lam(() => lazy.yc.rutYeuCau(gvcn, y));
    const moi = xuLy(k, [vk]).id, cuaK = json(all('SELECT * FROM discipline_measures WHERE id = ?', moi));
    assert(moi !== m, `trùng số ${m}`); bang(ma(() => lazy.yc.boRutYeuCau(gvcn, y)), 200, 'Hoàn tác');
    bang([lan() === truoc, json(all('SELECT * FROM discipline_measures WHERE id = ?', moi)) === cuaK, one('SELECT trang_thai t FROM yeu_cau_duyet WHERE id = ?', y).t], [true, true, 'cho'], 'sau Hoàn tác');
  }));

  // ---------------------------------------------------------------- ý 6
  check('83b-6 · tin gom "Bạn nhận việc của…" chưa đọc: lớp, HV đã sang người khác thì bỏ dòng đó, số trên tiêu đề theo; trả lại thì dòng về; tin đã đọc giữ nguyên', thu(() => {
    const X: any = lazy.X, { voiXacNhan }: any = lazy.nc, nhieu = (q: string): number => one(`${q} GROUP BY u ORDER BY COUNT(*) DESC, u LIMIT 1`).u;
    const GV = nhieu(`SELECT ta.user_id u FROM teacher_assignments ta JOIN classes c ON c.id = ta.class_id AND c.status = 'active' JOIN users x ON x.id = ta.user_id AND x.status = 'active' WHERE ta.status = 'active' AND ta.user_id != ${P.admin.userId}`);
    const TVV = nhieu("SELECT s.consultant_user_id u FROM students s JOIN users x ON x.id = s.consultant_user_id AND x.status = 'active' WHERE s.archived_at IS NULL");
    /** Xoá tài khoản `cu`, mọi việc sang một người: tin gom của người đó. */
    const chuyen = (cu: number, hv: boolean) => {
      const x = lam(() => lazy.chia.xemChuyen(P.admin, cu, { cua: 'xoa' })), u = (hv ? x.tvv : x.gv)[0].id as number;
      lam(() => voiXacNhan(() => lazy.xoa.xoaTaiKhoan(P.admin, cu, { chia: X.chiaCua(x, { ...X.CHUA_CHON, tat: u }) })));
      const id = one("SELECT id FROM notifications WHERE user_id = ? AND dedup_key LIKE ? ORDER BY id DESC", u, `nguoi_nghi:${cu}:gom:%`).id, doc = () => one('SELECT * FROM notifications WHERE id = ?', id);
      return { x, u, id, doc, dong: () => X.hangTrai({ loai: 'giao', ds: [doc()], lop: [] } as any, TODAY).map((h: any) => `${h.ten} ${h.chu}`) as string[], so: (d: string) => Number(new RegExp(`(\\d+) ${d}(?: · |$)`).exec(doc().title.split(': ')[1])?.[1] ?? 0) };
    };
    {
      const a = chuyen(GV, false), co = all("SELECT DISTINCT ta.class_id l, c.code FROM teacher_assignments ta JOIN classes c ON c.id = ta.class_id WHERE ta.user_id = ? AND ta.status = 'active' ORDER BY 1", a.u).filter((l) => a.dong().some((d) => d.startsWith(`${l.code} `))), L = co[0], truoc = json([a.doc().title, a.dong()]), n = a.so('lớp');
      const slot = all("SELECT user_id u, skill k, is_core c FROM teacher_assignments WHERE class_id = ? AND status = 'active'", L.l), khac = a.x.gv.map((g: any) => g.id).find((g: number) => g !== a.u && !slot.some((s) => s.u === g));
      const gui = (doi: (u: number) => number) => lam(() => voiXacNhan(() => lazy.pc.luuPhanCong(P.admin, { lop: [{ classId: L.l, slots: slot.map((s) => ({ userId: doi(s.u), skill: s.c ? null : s.k, isCore: !!s.c })) }] })));
      const r = gui((u) => (u === a.u ? khac : u)); bang([a.dong().some((d) => d.startsWith(`${L.code} `)), a.so('lớp'), a.dong().length], [false, n - 1, JSON.parse(truoc)[1].length - 1], 'lớp sang người khác');
      lam(() => lazy.pc.hoanTacLuu(P.admin, { dao: r.dao, lo: r.lo })); bang([a.doc().title, a.dong()], JSON.parse(truoc), 'Hoàn tác đổi GV');
      conn.prepare('UPDATE notifications SET read_at = ? WHERE id = ?').run(`${TODAY}T00:00:00Z`, a.id); gui((u) => (u === a.u ? khac : u)); bang([a.doc().title, a.dong()], JSON.parse(truoc), 'tin đã đọc');
    }
    {
      lam(() => lazy.mg.createMgmtTask(P.admin, { title: 'Việc giao tay 83b', due: addDays(TODAY, 3), assigneeUserId: TVV }));
      const b = chuyen(TVV, true), sid = JSON.parse(b.doc().body).ds.map((d: any) => /^\/hoc-vien\/(\d+)$/.exec(d.duong ?? '')?.[1]).find(Boolean), truoc = json([b.doc().title, b.dong()]), n = b.so('HV'), ten = one('SELECT full_name t FROM students WHERE id = ?', sid).t;   // chi nhánh demo chỉ còn một TVV: HV rời TVV này
      const dat = (u: number | null) => lam(() => lazy.st.updateStudent(P.admin, Number(sid), { consultantUserId: u }));
      dat(null); bang([b.dong().some((d) => d.startsWith(`${ten} `)), b.so('HV')], [false, n - 1], 'HV không còn của TVV đó'); dat(b.u); bang([b.doc().title, b.dong()], JSON.parse(truoc), 'HV về lại');
    }
  }));

  // ---------------------------------------------------------------- ý 7, 8
  const bcLop = () => { const td = lam(() => lazy.td.dongTheoDoiBcPh([one('SELECT branch_id b FROM classes WHERE id = ?', lop).b], TODAY)) as any[]; return td.find((d) => d.thieu); };
  check('83b-7 · mở link Báo cáo PH của đợt đã bỏ hoặc đợt thêm đã xoá: câu nói đợt đã bỏ, có mã lớp; đợt không có thật, hoặc người ngoài lớp: câu như cũ', thu(() => {
    const cau = (p: any, khoa: string) => { try { lam(() => lazy.mo.moViecTheoKhoa(p, khoa)); return 'mở được'; } catch (e: any) { return `${e.status} ${e.message}`; } }, l = one('SELECT id, code FROM classes WHERE id = ?', lop), g = P.mbManager;
    conn.prepare("INSERT INTO bao_cao_ph_dot (class_id, ma, loai, mo, han, nguoi, luc) VALUES (?, 'thang:2026-07', 'bo', '2026-07-25', '2026-07-31', ?, ?)").run(lop, g.userId, `${TODAY}T00:00:00Z`);
    const x = Number(conn.prepare("INSERT INTO bao_cao_ph_dot (class_id, loai, ten, mo, han, nguoi, luc, xoa_luc) VALUES (?, 'them', 'Đợt thử', '2026-07-25', '2026-07-31', ?, ?, ?)").run(lop, g.userId, `${TODAY}T00:00:00Z`, `${TODAY}T01:00:00Z`).lastInsertRowid);
    const bo = `404 Đợt Báo cáo PH này của ${l.code} đã bỏ.`, khoa = (ma: string) => `bc-ph:${gvcn.userId}:${lop}:${ma}`;
    bang([cau(gvcn, khoa('thang:2026-07')), cau(g, khoa('thang:2026-07')), cau(gvcn, khoa(`them:${x}`))], [bo, bo, bo], 'đã bỏ');
    bang(cau(g, `bc-dot:${one('SELECT branch_id b FROM classes WHERE id = ?', lop).b}:2026-07-31:x`), '404 Đợt Báo cáo PH này đã bỏ.', 'dòng theo dõi');
    const ngoai = loadPrincipal(one("SELECT ur.user_id u FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE r.key = 'teacher' AND ur.status = 'active' AND NOT EXISTS (SELECT 1 FROM teacher_assignments t WHERE t.user_id = ur.user_id AND t.class_id = ?) AND ur.user_id NOT IN (SELECT x.user_id FROM user_roles x JOIN roles y ON y.id = x.role_id WHERE y.key != 'teacher') LIMIT 1", lop).u);
    assert(!cau(gvcn, khoa('thang:2026-06')).includes('đã bỏ') && !cau(ngoai, khoa('thang:2026-07')).includes('đã bỏ'), json([cau(gvcn, khoa('thang:2026-06')), cau(ngoai, khoa('thang:2026-07'))]));
  }));
  check('83b-8 · Theo dõi Báo cáo PH mở từ Đang theo dõi: Phụ trách cùng tên với dòng ở Công việc', thu(() => {
    const d = bcLop(), head = loadPrincipal(P.mbManager.userId); assert(d, 'dựng: không đợt nào thiếu');
    lam(() => lazy.tdv.themTheoDoiKhoa(P.admin, 'bc_ph_dot', d.key, { userIds: [head.userId] }));
    const o = lam(() => mw.myWork(head, { nguoi: 'tat-ca' })).items.find((i: any) => i.key === d.key), t2 = lam(() => lazy.tdv.nhomTheoDoiViec(head)).flatMap((n: any) => n.mo).find((x: any) => x.khoa === d.key);
    bang(t2?.phuTrach, o?.owner, 'Phụ trách'); assert(!!o?.owner, 'dòng Công việc không có tên');
  }));

  // ---------------------------------------------------------------- ý 9
  check('83b-9 · GV sửa vi phạm bị trả lại: ô Môn theo chương trình thật của lớp (mã lớp đặt khác mẫu, chương trình có môn tự đặt), cùng danh sách với lúc ghi vi phạm', thu(() => {
    const X: any = lazy.X, l = one("SELECT id, programme_code ct FROM classes WHERE status = 'active' AND programme_code = 'ELE' LIMIT 1"), sid = one("SELECT student_id s FROM enrollments WHERE class_id = ? AND status = 'active' LIMIT 1", l.id).s;
    conn.prepare('UPDATE classes SET code = ? WHERE id = ?').run('LOP RIENG 83B', l.id); xoaNho();
    const v = lam(() => viol.recordViolation(P.admin, { studentId: sid, category: 'homework', ten: 'D83B môn', occurredOn: addDays(TODAY, -1) })).violation.id, xem = lam(() => viol.violationsByIds([v]))[0];
    bang([xem.classCode, xem.chuongTrinh], ['LOP RIENG 83B', 'ELE'], 'vi phạm');
    X.datNguonBoMon({ ELE: ['listening', 'mon_rieng'] }); try { bang(X.monViPham(xem.chuongTrinh), ['listening', 'mon_rieng'], 'môn tự đặt'); } finally { X.datNguonBoMon(null); }
    assert(!/classCode\?\.split/.test(readFileSync('web/src/modules/congViec/PanelTraLai.tsx', 'utf8')), 'web còn cắt chương trình từ mã lớp');
  }));

  // ---------------------------------------------------------------- ý 10
  const { napVe }: any = await import('./prDot25d.tests.ts'), nv = await napVe('NhacViec', 'platform', 'NhomNhac');
  check('83b-10 · Nhắc việc: "a/b HV" của Báo cáo PH cùng màu với trang Công việc (quá hạn mà thiếu: đỏ, đủ: xanh, còn hạn: màu thường); dòng ghi tên HV không tô', () => {
    const bc = (x: object = {}) => ({ key: `bc-ph:3:1:thang:2026-09`, group: 'bao_cao_ph', urgency: 'today', due: TODAY, classId: 1, classCode: 'MB FT 1', studentId: null, studentName: null, tieuDe: 'Viết Báo cáo PH', contextLabel: 'Tháng 9', count: 7, hvBc: { du: 3, tong: 10 }, actionLabel: '', href: '', reason: '', statusLabel: '', ...x });
    const mau = (d: any, muc: string, xong = false) => (/<span title="[^"]*"([^>]*)>/.exec(nv.ve({ ds: [d], loai: 'Báo cáo PH', muc, chon: null, xong: new Set(xong ? [d.key] : []), xo: new Set(), onXo() {}, onMo() {}, onDi() {} })) ?? [])[1];
    bang([mau(bc(), 'nay'), mau(bc(), 'muon'), mau(bc(), 'nay', true), mau(bc({ count: 1, tenHv: ['Mẫu Thử'] }), 'muon')], ['', ' class="text-late"', ' class="text-ok"', ''], 'màu');
  });

  // ---------------------------------------------------------------- ý 11
  check('83b-11 · khung SOS: Tuyến, Đang theo dõi, panel Meeting ghi cùng mức SOS với đầu khung dù mức lưu ở Case khác (kỹ năng đã đạt lại, Case đã xoá)', thu(() => {
    const a = one(`SELECT x.attempt_id id, MAX(cs.sos_level) sos FROM sos_coordination_actions x JOIN assessment_attempts t ON t.id = x.attempt_id AND COALESCE(t.kind, 'mock') = 'mock' JOIN case_signals cs ON cs.attempt_id = t.id AND cs.status != 'withdrawn'
      JOIN assessment_scores sc ON sc.attempt_id = t.id AND sc.skill = cs.skill AND sc.band < COALESCE(cs.expectation, 99) WHERE x.status = 'pending' GROUP BY 1 LIMIT 1`);
    conn.prepare('UPDATE sos_cases SET sos_level = ? WHERE attempt_id = ?').run(a.sos === 3 ? 1 : 3, a.id); xoaNho();
    const cha = lam(() => sosCha.chaCuaLuot([a.id])).get(a.id), tu = lam(() => lazy.X2.dungTuyen(P.admin, { loai: 'phoi_hop', khoa: String(a.id) }));
    bang([cha.sos, tu.tieuDe.split(' · ').at(-1)], [a.sos, `SOS ${a.sos}`], 'đầu khung, Tuyến');
    const m = one("SELECT phoi_hop_id id, attempt_id a FROM meeting_phan JOIN sos_coordination_actions x ON x.id = phoi_hop_id LIMIT 1");
    if (m) { conn.prepare('UPDATE sos_cases SET sos_level = 9 WHERE attempt_id = ?').run(m.a); xoaNho(); bang(lam(() => gv.xemMeeting(P.admin, m.id)).boiCanh.sos, lam(() => sosCha.chaCuaLuot([m.a])).get(m.a)?.sos ?? null, 'panel Meeting'); }
    else console.log('   (83b-11: gói không có Meeting)');
  }));

  // ---------------------------------------------------------------- ý 12 (N602 ①)
  const DM: any = await import('../../../shared/domain/index.ts'), { timDongTheoKhoa }: any = await import('../worklist/moViec.ts');
  check('83b-12 · Mô tả Case chỉ gộp HV cùng hạn (ngày và giờ): cộng các nhóm = số đầu trang ở Công việc, hồ sơ lớp, Nhắc việc; loại việc Case khác, dòng SOS gộp như cũ; link của dòng gộp cũ vẫn mở', () => {
    const viec = (n: number, due: string, urgency: string, x: object = {}) => ({ key: `ghi_nhan_xet:${n}`, group: 'ghi_nhan_xet', urgency, due, classId: 3, classCode: 'MB FT 101', studentId: n, studentName: `HV ${n}`, ownerId: 7, mine: true, khung: 'ft', caseSos: true, tuanThi: '2026-09-07', sos: n % 3 + 1,
      kn: 'reading', mt: 'mock2', kyNang: ['R'], contextLabel: null, tieuDe: 'Mô tả Case', actionLabel: '', href: '/', reason: '', statusLabel: '', ...x });
    const mai = addDays(TODAY, 1), tre = addDays(TODAY, -1);
    const ds = [viec(1, tre, 'overdue'), viec(2, tre, 'overdue'), viec(3, mai, 'normal'), viec(4, mai, 'normal'), viec(5, TODAY, 'overdue', { gio: '08:00' }), viec(6, TODAY, 'today', { gio: '23:00' })], dong = DM.gopViecTheoLop(ds, () => 'Mô tả Case') as any[];
    bang(dong.map((d) => (d.con ?? [d]).map((c: any) => c.studentId)), [[1, 2], [5], [6], [3, 4]], 'dòng');
    const dv = (x: any[]) => DM.donViDem(x), nhom = (x: any[]) => DM.chiaMoiViec(x, TODAY).reduce((n: number, m: any) => n + (m.key === 'han-qua' ? DM.quaHanMuc(m.key, dv(m.items), TODAY) : dv(m.items).length), 0);
    const lop = DM.viecLopTuDong(dong, 3, () => 'Mô tả Case').dongToi;
    bang([nhom(dong), nhom(lop)], [DM.demDongViec(dong, TODAY).n, DM.demDongViec(lop, TODAY).n], 'Công việc, hồ sơ lớp');
    const nv = DM.chiaNhacViec(dong, TODAY, '12:00'); bang(['muon', 'nay'].map((m) => dv(nv[m]).length), ['muon', 'nay'].map((m) => DM.demNhacViec(m, nv[m])), 'Nhắc việc');
    const pa = [1, 2].map((n) => viec(n, n === 1 ? tre : mai, n === 1 ? 'overdue' : 'normal', { key: `no_plan:${n}`, group: 'no_plan' })); bang(DM.gopViecTheoLop(pa, () => 'Thêm PA').length, 1, 'Thêm PA gộp như cũ');
    const cu = dong[0].key.replace(/\|h[^|]*$/, ''); assert(cu !== dong[0].key, 'khoá không mang hạn');
    bang([timDongTheoKhoa(dong, cu)?.key, timDongTheoKhoa(dong, `${cu}|h2026-08-01`)?.key, timDongTheoKhoa(dong, dong[3].key)?.key], [dong[0].key, dong[0].key, dong[3].key], 'link gửi trước, link sau gia hạn, link đúng');
  });
}
