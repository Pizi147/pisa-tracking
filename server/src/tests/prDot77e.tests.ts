/** PHÉP KIỂM Đợt 77e — Tổng quan: Người quá hạn xếp theo số việc (N585 ý 9); người nghỉ: một hộp chuyển HV, lớp, việc, chia được từng HV (N585 ý 10, N581 câu 5). */
import fs from 'node:fs';
import path from 'node:path';

export async function runPrDot77eTests(t: any) {
  const { check, assert, conn, P } = t;
  const REPO = process.cwd();
  const D: any = await import('../../../shared/domain/index.ts');
  console.log('\nĐợt 77e — Người quá hạn theo số việc; hộp người nghỉ chia từng HV');
  const bang = (co: unknown, can: unknown, ten = '') => assert(JSON.stringify(co) === JSON.stringify(can), `${ten}: có ${JSON.stringify(co)}, cần ${JSON.stringify(can)}`);

  // ---------------------------------------------------------------- Mục 24 · Người quá hạn
  const v = (ownerId: number | null, due: string | null, key: string) => ({ key, group: 'score', ownerId, owner: ownerId ? `GV ${ownerId}` : null, due, classCode: 'X' });
  check('77e-1 · Người quá hạn: nhiều việc trước, "Chưa có người phụ trách" cũng theo số việc; bằng nhau thì người có việc trễ lâu hơn trước', () => {
    const ds = [v(1, '2026-12-20', 'a'), v(2, '2026-12-10', 'b'), v(null, '2026-12-01', 'c'), v(null, '2026-12-02', 'd'), v(3, '2026-12-05', 'e'), v(3, '2026-12-06', 'f'), v(3, '2026-12-07', 'g')];
    bang(D.nhomTheoGv(ds).map((g: any) => g.ownerId), [3, null, 2, 1], 'thứ tự');
  });
  check('77e-2 · bấm vào một người: việc trễ lâu nhất đứng đầu, việc không hạn cuối', () => {
    bang(D.nhomTheoGv([v(1, '2026-12-20', 'a'), v(1, null, 'b'), v(1, '2026-12-01', 'c')])[0].viec.map((x: any) => x.key), ['c', 'a', 'b'], 'việc');
  });
  check('77e-3 · màn: đầu bảng ghi số người và số việc, không cột, không dòng việc lâu nhất', () => {
    const s = fs.readFileSync(path.join(REPO, 'web/src/modules/worklist/TongQuanVai.tsx'), 'utf8'), k = s.slice(s.indexOf('function KhoiGiaoVien'), s.indexOf('Lớp cần chú ý — ma trận'));
    assert(!/lâu nhất/i.test(k) && /\{n\} người · \{m\} việc/.test(k), 'đầu bảng');
  });

  // ---------------------------------------------------------------- Mục 25 · Người nghỉ: chia HV, lớp, việc
  const { demoToday } = await import('../demoConfig.ts'), week: any = await import('../platform/week.ts');
  const { loadPrincipal }: any = await import('../permissions.ts'), { xoaNho, voiXacNhan, soCauSql, trongBoNho }: any = await import('../platform/nguCanhRequest.ts');
  const accounts: any = await import('../platform/accounts.ts'), xoa: any = await import('../platform/xoaTaiKhoan.ts'), chia: any = await import('../platform/chiaNghi.ts');
  const intake: any = await import('../classes/intake.ts'), hv: any = await import('../students/students.ts');
  const th: any = await import('../yThuc/tinhHinh.ts'), bp: any = await import('../yThuc/baoPhTvv.ts'), mgmt: any = await import('../worklist/mgmttasks.ts');
  const gvSvc: any = await import('../classes/phanCongGv.ts'), vkx: any = await import('../platform/viecKhiXoa.ts'), mw: any = await import('../worklist/mywork.ts');  const all = (q: string, ...a: any[]) => conn.prepare(q).all(...a) as any[], one = (q: string, ...a: any[]) => all(q, ...a)[0];
  const chay = (q: string, ...a: any[]) => Number(conn.prepare(q).run(...a).lastInsertRowid);
  const lam = <T>(fn: () => T): T => { xoaNho(); try { return fn(); } finally { xoaNho(); } };
  const ma = (fn: () => unknown): [number, string] => { try { lam(fn); return [200, '']; } catch (e: any) { return [e?.status ?? 500, String(e?.message)]; } };
  const NOW = new Date(Date.now() - 60_000).toISOString(); let so = 0;
  const thu = (fn: () => void) => () => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  type Vai = [string, ...string[]];
  const vai = (...ds: Vai[]) => ds.map(([role, ...branches]) => ({ role, branches }));
  const ten = (u: number) => String(one('SELECT full_name n FROM users WHERE id = ?', u).n).replace(' (đã xoá)', '');
  /** Chi nhánh riêng: Head, một Lead TVV, ba TVV; TVV `cu` có 5 HV cùng một lớp, mỗi HV một việc Trao đổi với PH, HV đầu thêm một việc giao tay. */
  const dung = (n = 5) => {
    const cnMa = `E77${++so}`, cn = chay(`INSERT INTO branches (code, name, status, created_at) VALUES (?, ?, 'active', ?)`, cnMa, `Chi nhánh ${cnMa}`, NOW); xoaNho();
    const nguoi = (...ds: Vai[]) => lam(() => accounts.createAccount(P.admin, { email: `e77.${++so}${accounts.EMAIL_SUFFIX}`, password: 'matkhau-e77', fullName: `Người E77 ${so}`, roles: vai(...ds) })).userId as number;
    const [head, lead, cu, a, b, c, gvcn] = (['manager', 'lead_consultant', 'consultant', 'consultant', 'consultant', 'consultant', 'teacher'] as const).map((r) => nguoi([r, cnMa]));
    const start = week.mondayOf(demoToday());
    const lop = (gv: Record<string, number>) => {
      const id = lam(() => intake.createClass(P.admin, { code: `${cnMa} FT ${++so}`, branchId: cn, kind: 'FT', isFastTrack: true, route: 'LT1', startDate: start, startPeriodId: ky(start) })).id as number;
      for (const [k, u] of Object.entries(gv)) chay(`INSERT INTO teacher_assignments (user_id, class_id, skill, is_core, effective_from, status, created_at) VALUES (?,?,?,?,'2026-01-01','active',?)`, u, id, k === 'gvcn' ? null : k, k === 'gvcn' ? 1 : 0, NOW);
      xoaNho(); return id;
    };
    const em = (l: number, tvv: number | null) => {
      const t = `Học viên E77 ${++so}`, sid = chay(`INSERT INTO students (student_code, full_name, normalized_name, branch_id, status, consultant_user_id, created_at) VALUES (?,?,?,?, 'active', ?, ?)`, `PISA-E77-${so}`, t, t.toLowerCase(), cn, tvv, NOW);
      chay(`INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?,?, 'active', ?, ?)`, sid, l, start, NOW);
      chay(`INSERT INTO learning_cycles (student_id, seq, route, programme_code, target_score, start_period_id, started_at, status, created_at) VALUES (?,1,'LT1','FT',6.5,?,?, 'active', ?)`, sid, ky(start), start, NOW);
      xoaNho(); return sid;
    };
    const l = lop({ gvcn }), sids = Array.from({ length: n }, () => em(l, cu));
    const ph = sids.map((s) => { const tin = lam(() => th.guiTinhHinh(loadPrincipal(gvcn), { chieu: 'gv_tvv', studentIds: [s], noiDung: `HV nghỉ ${++so} buổi` })).ids[0]; return one('SELECT id FROM viec_bao_ph WHERE tinh_hinh_id = ?', tin).id as number; });
    const tay = chay(`INSERT INTO tinh_hinh_hoc_tap (student_id, chieu, noi_dung, nguoi_gui, tao_luc, trang_thai, phu_trach_id, giao_boi, giao_luc) VALUES (?, 'tvv_gvcn', 'Hỏi E77', ?, ?, 'mo', ?, ?, ?)`, sids[0], head, NOW, cu, head, NOW);
    chay('DELETE FROM notifications WHERE user_id IN (SELECT user_id FROM user_roles WHERE branch_id = ?)', cn); xoaNho();
    const tvv = () => sids.map((s) => one('SELECT consultant_user_id t FROM students WHERE id = ?', s).t as number | null);
    const giuPh = () => ph.map((v) => { const r = one('SELECT student_id s, nguoi_luat l, phu_trach_id p FROM viec_bao_ph WHERE id = ?', v); return (r.p ?? lam(() => bp.nguoiGiuBaoPh(r.s, r.l))[0] ?? null) as number | null; });
    const giuTay = () => { const r = one('SELECT phu_trach_id p, giao_boi g, giao_luc l FROM tinh_hinh_hoc_tap WHERE id = ?', tay); return [r.p, r.g, r.l]; };
    const tin = (u: number) => all('SELECT title FROM notifications WHERE user_id = ? AND read_at IS NULL ORDER BY id', u).map((r) => r.title as string);
    return { cn, cnMa, nguoi, head, lead, cu, a, b, c, gvcn, lop, em, l, sids, ph, tay, tvv, giuPh, giuTay, tin };
  };
  const ky = (d: string) => week.ensurePeriod(d).id as number;
  const cach = [
    ['xoá tài khoản', (u: number, c: any) => lam(() => voiXacNhan(() => xoa.xoaTaiKhoan(P.admin, u, { chia: c }))), (u: number) => lam(() => xoa.khoiPhucTaiKhoan(P.admin, u))],
    ['gỡ hết vai', (u: number, c: any) => lam(() => voiXacNhan(() => accounts.setRoles(P.admin, u, [], { chia: c }))), (u: number, kq: any) => lam(() => accounts.hoanTacDoiVai(P.admin, u, kq.nhatKyId))],
  ] as const;
  const trong = { hv: [], phan: [], viec: null };
  /** Bản xem với lựa chọn `c`, tính bằng đúng hai hàm web dùng. */
  const xemTinh = (p: any, u: number, cua: string, c: any = trong, roles: unknown[] = []) => { const x = lam(() => chia.xemChuyen(p, u, { cua, roles })) as any, g = { ...trong, ...c }; return { ...x, viec: D.tinhViec(x, g), seGiao: D.tinhSeGiao(x, g, cua === 'xoa' || cua === 'vai') }; };
  for (const [tenCach, bo, tra] of cach) {
    check(`77e-4 · ${tenCach}: một lớp chia HV cho ba TVV, một HV để trống; việc đang mở theo người nhận của HV đó; mỗi người một tin; trả lại đúng từng HV, từng việc`, thu(() => {
      const n = dung(), { cu, a, b, c, lead, sids } = n, truoc = [n.tvv(), n.giuPh(), n.giuTay()];
      const kq = bo(cu, { ...trong, hv: [[sids[0], a], [sids[1], a], [sids[2], b], [sids[3], c]] });
      bang(n.tvv().slice(0, 4), [a, a, b, c], 'TVV'); bang(n.giuPh(), [a, a, b, c, lead], 'việc Trao đổi với PH'); bang(n.giuTay()[0], a, 'việc giao tay của HV đầu');
      bang([n.tin(a), n.tin(b), n.tin(c)], [['HV mới về bạn · 2 HV'], [`HV mới về bạn · ${one('SELECT full_name n FROM students WHERE id = ?', sids[2]).n}`], [`HV mới về bạn · ${one('SELECT full_name n FROM students WHERE id = ?', sids[3]).n}`]], 'tin');
      tra(cu, kq); bang([n.tvv(), n.giuPh(), n.giuTay()], truoc, 'trả lại'); bang([n.tin(a), n.tin(b), n.tin(c)], [[], [], []], 'tin chưa đọc gỡ');
    }));
    check(`77e-5 · ${tenCach}: có người đổi TVV tiếp thì trả lại giữ HV đó, các HV khác vẫn về`, thu(() => {
      const n = dung(), { cu, a, b, c, sids } = n, kq = bo(cu, { ...trong, hv: sids.map((s) => [s, a]) });
      lam(() => hv.updateStudent(P.admin, sids[1], { consultantUserId: c })); lam(() => hv.updateStudent(P.admin, sids[2], { consultantUserId: b }));
      const r: any = tra(cu, kq); bang(n.tvv(), [cu, c, b, cu, cu], 'TVV'); bang(n.giuPh(), [cu, c, b, cu, cu], 'việc');
      if (tenCach === 'xoá tài khoản') assert(r.canhBao.includes('2 học viên đã có TVV khác — giữ nguyên.'), r.canhBao.join(' | '));
    }));
    check(`77e-6 · ${tenCach}: người nhận không phải TVV, khác chi nhánh, đã nghỉ, chính người đó thì không lưu gì`, thu(() => {
      const n = dung(), kia = dung(1), nghi = n.nguoi(['consultant', n.cnMa]), { cu, gvcn, sids } = n; lam(() => voiXacNhan(() => xoa.xoaTaiKhoan(P.admin, nghi)));
      const truoc = [n.tvv(), n.giuPh(), n.giuTay()];
      for (const [t, u] of [['GV', gvcn], ['chi nhánh khác', kia.a], ['đã nghỉ', nghi], ['chính người đó', cu], ['không có', 999999]] as const) bang(ma(() => bo(cu, { ...trong, hv: [[sids[0], n.a], [sids[1], u]] }))[0], 400, t);
      bang(ma(() => bo(cu, { ...trong, hv: [[kia.sids[0], n.a]] }))[0], 409, 'HV của người khác');
      bang(ma(() => bo(cu, { ...trong, viec: kia.a }))[0], 400, 'việc giao riêng cho người chi nhánh khác');
      bang([n.tvv(), n.giuPh(), n.giuTay(), one('SELECT status s FROM users WHERE id = ?', cu).s], [...truoc, 'active'], 'chưa ghi gì');
    }));
    check(`77e-7 · ${tenCach}: việc không theo HV, lớp nào sang đúng người chọn; để trống thì về Head`, thu(() => {
      const n = dung(1), v = () => lam(() => mgmt.createMgmtTask(loadPrincipal(n.head), { title: 'Việc E77', branchId: n.cn, assigneeUserId: n.cu, due: demoToday() })).id as number, v1 = v();
      const giu = () => one('SELECT assignee_user_id u FROM tasks WHERE id = ?', v1).u;
      let kq = bo(n.cu, { ...trong, viec: n.b }); bang(giu(), n.b, 'chọn'); tra(n.cu, kq); bang(giu(), n.cu, 'trả lại');
      if (tenCach === 'gỡ hết vai') return;
      kq = bo(n.cu, trong); bang(giu(), n.head, 'để trống');
    }));
  }
  check('77e-8 · Khôi phục sau 15 phút: HV đã chia ở lại người nhận và báo tên; HV để trống về lại', thu(() => {
    const n = dung(), { cu, a, sids } = n; cach[0][1](cu, { ...trong, hv: [[sids[0], a], [sids[1], a]] });
    chay(`UPDATE audit_logs SET created_at = ? WHERE action = 'user.delete' AND entity_id = ?`, new Date(Date.now() - 16 * 60_000).toISOString(), cu);
    const r = lam(() => xoa.khoiPhucTaiKhoan(P.admin, cu)) as any; bang(n.tvv(), [a, a, cu, cu, cu], 'TVV'); assert(r.canhBao.some((x: string) => x.includes('2') && x.includes(ten(a))), r.canhBao.join(' | '));
  }));
  check('77e-9 · đổi TVV: HV không chọn thì giữ như cũ, việc theo HV; người đổi hoàn tác một lần trả đúng; người khác, lần hai không được', thu(() => {
    const n = dung(), { cu, a, b, head, sids } = n, H = loadPrincipal(head), truoc = [n.tvv(), n.giuPh(), n.giuTay()];
    const kq = lam(() => chia.doiTvv(H, cu, { hv: [[sids[0], a], [sids[1], b], [sids[2], cu]] })) as any;
    bang([kq.soHv, n.tvv(), n.giuPh(), n.giuTay()[0]], [2, [a, b, cu, cu, cu], [a, b, cu, cu, cu], a], 'sau đổi');
    bang(ma(() => chia.hoanTacThay(loadPrincipal(n.lead), cu, kq.nhatKyId))[0], 403, 'người khác');
    bang((lam(() => chia.hoanTacThay(H, cu, kq.nhatKyId)) as any).giu, 0, 'giữ'); bang([n.tvv(), n.giuPh(), n.giuTay()], truoc, 'hoàn tác');
    bang(ma(() => chia.hoanTacThay(H, cu, kq.nhatKyId))[0], 400, 'lần hai');
    bang(ma(() => chia.doiTvv(loadPrincipal(n.gvcn), cu, { hv: [[dung(1).sids[0], a]] }))[0] >= 403, true, 'HV ngoài quyền'); bang(ma(() => chia.doiTvv(H, cu, { hv: [] }))[0], 400, 'chưa chọn ai');
  }));
  check('77e-10 · GV nghỉ: mỗi phần của lớp một người; PA, tín hiệu theo GV mới của kỹ năng, lần xử lý theo GVCN mới; BPXL có việc Đổi GV ghi tên người mới; Khôi phục trả đủ', thu(() => {
    const n = dung(1), { cnMa, head } = n, [bpxl, x, y, z] = (['scheduler', 'teacher', 'teacher', 'teacher'] as const).map((r) => n.nguoi([r, cnMa])), l = n.lop({ gvcn: x, reading: x, listening: x, writing1: x }), sid = n.em(l, null), hom = demoToday();
    const cid = chay(`INSERT INTO sos_cases (student_id, category, topic, owner_user_id, status, created_at, origin_kind) VALUES (?, 'reading', 'reading', ?, 'in_progress', ?, 'teacher_report')`, sid, n.gvcn, NOW);
    const pa = chay(`INSERT INTO case_interventions (case_id, kind, description, status, performer_user_id, started_date, created_at) VALUES (?, 'self_study', 'Tự học', 'started', ?, ?, ?)`, cid, x, hom, NOW);
    const tin = chay(`INSERT INTO case_signals (student_id, category, detected_on, raised_on, verify_due, status, created_at, owner_user_id) VALUES (?, 'listening', ?, ?, ?, 'pending', ?, ?)`, sid, hom, hom, hom, NOW, x);
    const xl = chay(`INSERT INTO discipline_measures (student_id, kind, status, owner_user_id, created_by, created_at) VALUES (?, 'report_1', 'nhap', ?, ?, ?)`, sid, x, P.admin.userId, NOW); xoaNho();
    const giu = () => [one('SELECT performer_user_id u FROM case_interventions WHERE id = ?', pa).u, one('SELECT owner_user_id u FROM case_signals WHERE id = ?', tin).u, one('SELECT owner_user_id u FROM discipline_measures WHERE id = ?', xl).u];
    const gv = () => all(`SELECT COALESCE(skill, 'gvcn') k, user_id u FROM teacher_assignments WHERE class_id = ? AND status = 'active' ORDER BY 1`, l).map((r) => [r.k, r.u]);
    const nt = () => all(`SELECT trang_thai t FROM viec_nhan_tin WHERE loai = 'doi_gv' AND class_id = ?`, l).map((r) => r.t), g0 = gv();
    const phan = [[l, 'gvcn', z], [l, 'writing1', z], [l, 'reading', y]];
    bang(ma(() => cach[0][1](x, { ...trong, phan: [[l, 'reading', n.a]] }))[0], 400, 'TVV không dạy được'); bang(ma(() => cach[0][1](x, { ...trong, phan: [[l, 'speaking', y]] }))[0], 409, 'phần người đó không giữ');
    cach[0][1](x, { ...trong, phan });
    bang(gv(), [['gvcn', z], ['reading', y], ['writing1', z]], 'lớp'); bang(giu(), [y, z, z], 'việc: kỹ năng có người mới thì người đó, không thì GVCN mới');
    bang(nt(), ['mo'], 'việc BPXL'); bang(n.tin(bpxl), [`Việc mới · Nhận thông tin · Đổi GV · ${one('SELECT code c FROM classes WHERE id = ?', l).c}`], 'BPXL một tin, cả phần để trống'); assert(!all(`SELECT 1 FROM ban_giao_gv WHERE class_id = ?`, l).length, 'không phiếu bàn giao');
    assert(n.tin(y).some((s) => s.startsWith('Bạn nhận')) && !n.tin(head).some((s) => /PA|lần xử lý/.test(s)), 'tin GV mới, Head không nhận việc');
    const r = lam(() => xoa.khoiPhucTaiKhoan(P.admin, x)) as any; bang(gv(), g0, `lớp trả lại (${r.canhBao.join(' | ')})`); bang(giu(), [x, x, x], 'việc trả lại'); bang(nt().filter((t) => t === 'mo'), [], 'việc BPXL đóng'); bang(n.tin(y).filter((s) => s.startsWith('Bạn nhận')), [], 'tin nhận lớp gỡ');
  }));
  check('77e-11 · GV nghỉ, có người đổi GV tiếp: Khôi phục giữ lớp đó, báo tên lớp, vẫn trả phần còn lại', thu(() => {
    const n = dung(1), [x, y, z] = [0, 1, 2].map(() => n.nguoi(['teacher', n.cnMa])), l1 = n.lop({ gvcn: x, reading: x }), l2 = n.lop({ reading: x });
    cach[0][1](x, { ...trong, phan: [[l1, 'gvcn', y], [l1, 'reading', y]] });
    lam(() => gvSvc.luuPhanCong(P.admin, { lop: [{ classId: l1, slots: [{ userId: z, skill: null, isCore: true }, { userId: y, skill: 'reading', isCore: false }, { userId: z, skill: 'listening', isCore: false }] }] }));
    const r = lam(() => xoa.khoiPhucTaiKhoan(P.admin, x)) as any, dang = (l: number) => all(`SELECT user_id u FROM teacher_assignments WHERE class_id = ? AND status = 'active' ORDER BY is_core DESC, skill`, l).map((q) => q.u);
    bang([dang(l1), dang(l2)], [[z, z, x], [x]], 'lớp'); assert(r.canhBao.some((s: string) => s.includes(one('SELECT code c FROM classes WHERE id = ?', l1).c)), r.canhBao.join(' | '));
  }));
  check('77e-12 · xem trước: đúng người nhận như khi lưu, không để lại gì; HV theo lớp, người nhận được đúng chi nhánh', thu(() => {
    const n = dung(), { cu, a, b, sids } = n, c = { ...trong, hv: [[sids[0], a], [sids[1], b]] };
    const chup = () => JSON.stringify([n.tvv(), n.giuPh(), one('SELECT MAX(id) m FROM audit_logs').m, one('SELECT MAX(id) m FROM notifications').m]), truoc = chup();
    const x = xemTinh(P.admin, cu, 'xoa', c); bang(chup(), truoc, 'không ghi');
    bang(x.lopHv.map((l: any) => l.em.length), [5], 'HV theo lớp'); bang(x.tvv.map((u: any) => u.id).sort(), [a, b, n.c].sort(), 'TVV chọn được');
    const dem = Object.fromEntries(x.viec.loai.flatMap((l: any) => l.den).reduce((m: Map<string, number>, d: any) => m.set(d.ai, (m.get(d.ai) ?? 0) + d.so), new Map()));
    bang([dem[ten(a)] >= 1, dem[ten(b)] >= 1], [true, true], JSON.stringify(dem));
    bang((xemTinh(loadPrincipal(n.head), cu, 'tvv', c)).viec.loai.flatMap((l: any) => l.den).some((d: any) => d.ai === ten(cu)), false, 'đổi TVV: chỉ kể việc rời người cũ');
    const bs = x.viec.loai.find((l: any) => l.nhan === 'Bổ sung hồ sơ thiếu'); assert(bs && bs.den.every((d: any) => d.ai !== 'Chờ người mới'), `Bổ sung hồ sơ theo TVV mới: ${JSON.stringify(bs)}`);
    bang(ma(() => chia.xemChuyen(loadPrincipal(n.head), cu, { cua: 'xoa' }))[0], 403, 'Head không xoá tài khoản');
  }));
  check('77e-15 · thay GV ở Phân công GV: nhiều phần một lần, GV cũ viết bàn giao, xem trước kể đúng việc sẽ giao; Hoàn tác một lần; người không phân công được lớp thì không mở được', thu(() => {
    const n = dung(1), [bpxl, x, y] = (['scheduler', 'teacher', 'teacher'] as const).map((r) => n.nguoi([r, n.cnMa])), H = loadPrincipal(n.head), l1 = n.lop({ reading: x, listening: x }), l2 = n.lop({ reading: x }); [l1, l2].forEach((l) => n.em(l, null));
    const phan = [[l1, 'reading', y], [l2, 'reading', y]], dang = () => all(`SELECT class_id l, skill k, user_id u FROM teacher_assignments WHERE status = 'active' AND class_id IN (?, ?) ORDER BY 1, 2`, l1, l2).map((r) => [r.k, r.u]), g0 = dang();
    const xem = xemTinh(H, x, 'gv', { phan });
    bang(xem.lopGv.map((l: any) => [l.o.length, l.dangDay]), [[2, []], [1, []]], 'phần'); bang(xem.seGiao.map((v: any) => [v.viec, v.vai, v.nguoi]).sort(), [['Bàn giao', 'GV', [ten(x)]], ['Nhận thông tin · Đổi GV', 'BPXL', [ten(bpxl)]]], 'việc sẽ giao'); bang(dang(), g0, 'xem không ghi');
    const kq = lam(() => chia.thayGv(H, x, { phan })) as any; bang(dang(), [['listening', x], ['reading', y], ['reading', y]], 'sau'); bang(all('SELECT nguoi_lam u FROM ban_giao_gv WHERE class_id IN (?, ?)', l1, l2).map((r) => r.u), [x, x], 'bàn giao');
    lam(() => chia.hoanTacThay(H, x, kq.nhatKyId)); bang(dang(), g0, 'hoàn tác');
    lam(() => chia.thayGv(H, x, { phan, baoDoi: false })); bang([all('SELECT 1 FROM ban_giao_gv WHERE class_id IN (?, ?)', l1, l2).length, all(`SELECT 1 FROM viec_nhan_tin WHERE trang_thai = 'mo' AND class_id IN (?, ?)`, l1, l2).length], [0, 0], 'không giao việc');
    bang([ma(() => chia.xemChuyen(loadPrincipal(n.gvcn), x, { cua: 'gv' }))[0], ma(() => chia.thayGv(loadPrincipal(y), x, { phan: [[l1, 'listening', y]] }))[0]], [403, 403], 'quyền');
  }));
  check('77e-19 · xem trước: Kết quả PA có hạn dời sang kỳ sau theo Case vẫn ghi tên GV mới, không "Chờ người mới"', thu(() => {
    const n = dung(1), [x, y] = (['teacher', 'teacher'] as const).map((r) => n.nguoi([r, n.cnMa])), l = n.lop({ reading: x }), sid = n.em(l, null), H = loadPrincipal(n.head), truoc = (d: number) => new Date(Date.parse(demoToday()) - d * 864e5).toISOString().slice(0, 10);
    const cid = chay(`INSERT INTO sos_cases (student_id, category, topic, owner_user_id, status, created_at, origin_kind) VALUES (?, 'reading', 'reading', ?, 'in_progress', ?, 'teacher_report')`, sid, x, NOW);
    chay(`INSERT INTO case_interventions (case_id, kind, description, status, started_date, cycle_no, cycle_started_on, action_due, preset, moc_quy_che, followup_due, confirmed_by, confirmed_at, created_at) VALUES (?, 'self_study', 'Tự học', 'started', ?, 1, ?, ?, 1, 'one_month', ?, ?, ?, ?)`, cid, truoc(12), truoc(12), truoc(2), truoc(-24), x, NOW, NOW); xoaNho();
    const den = (phan: unknown[]) => (xemTinh(H, x, 'gv', { phan })).viec.loai.filter((v: any) => /PA/.test(v.nhan)).map((v: any) => v.den);
    bang(den([[l, 'reading', y]]), [[{ ai: ten(y), so: 1 }]], 'GV mới');
  }));
  check('77e-16 · gỡ vai: chưa qua hộp thì hỏi 409; đã gửi lựa chọn (kể cả để trống hết) thì lưu luôn, không xem trước lần nữa', thu(() => {
    const n = dung(1);
    bang(ma(() => accounts.setRoles(P.admin, n.cu, []))[0], 409, 'chưa qua hộp'); bang(ma(() => accounts.setRoles(P.admin, n.cu, [], { chia: trong })), [200, ''], 'để trống');
  }));
  const hvl: any = await import('../classes/hocVienLop.ts');
  check('77e-17 · Danh sách học sinh lọc một TVV: máy chủ báo số HV người xem đổi được TVV; GV môn, lọc "Chưa có TVV", không lọc thì 0', thu(() => {
    const n = dung(3), mon = n.nguoi(['teacher', n.cnMa]); chay(`INSERT INTO teacher_assignments (user_id, class_id, skill, is_core, effective_from, status, created_at) VALUES (?,?,'reading',0,'2026-01-01','active',?)`, mon, n.l, NOW); xoaNho();
    const so = (u: number, tvv: string | null) => lam(() => trongBoNho(() => hvl.danhSachHocVienLop(loadPrincipal(u), { tvv }))).phamVi.tvv.doi;
    bang([so(n.lead, String(n.cu)), so(n.head, String(n.cu)), so(mon, String(n.cu)), so(n.head, '-'), so(n.head, null)], [3, 3, 0, 0, 0], 'số HV');
  }));
  check('77e-18 · lựa chọn trên hộp: người chung chỉ vào HV, phần lớp họ nhận được; chọn riêng thắng, để trống riêng thì trống; chọn lại TVV cũ khi chỉ đổi TVV thì không gửi', () => {
    const x: any = { id: 9, lopHv: [{ id: 1, code: 'L1', em: [{ id: 11, cn: 1 }, { id: 12, cn: 1 }] }, { id: 2, code: 'L2', em: [{ id: 21, cn: 2 }, { id: 22, cn: 2 }] }, { id: null, code: null, em: [{ id: 31, cn: null }] }],
      tvv: [{ id: 5, cn: [1] }, { id: 6, cn: [1, 2] }], lopGv: [{ id: 7, cn: 1, dangDay: [], o: [{ khoa: 'gvcn', kn: [] }, { khoa: 'reading', kn: ['reading'] }, { khoa: 'speaking', kn: ['speaking'] }] }],
      gv: [{ id: 5, cn: 1, kn: ['reading'] }, { id: 8, cn: 1, kn: [] }], nguoi: [{ id: 5 }], viec: { ds: [{ nhan: 'R', so: 2, tre: 1, cho: ['v:1'], san: 'A' }, { nhan: 'S', so: 1, tre: 0, cho: [], san: 'A' }, { nhan: 'S', so: 1, tre: 0, cho: ['h:11', 'h:12', 'h:21'], san: 'B' }], casePa: [], theoHv: [] } };
    x.nguoi = [{ id: 5, ten: 'Năm', cn: [1] }]; x.tvv[1].ten = 'Sáu'; x.gv[0].ten = 'Năm'; x.tvv[0].ten = 'Năm';
    const c = { ...D.CHUA_CHON, tat: 5 };
    bang(D.chiaCua(x, D.CHUA_CHON), { hv: [], phan: [], viec: null }, 'chưa chọn'); assert(!D.coChia(D.chiaCua(x, D.CHUA_CHON)), 'chưa chọn thì không có gì');
    bang(D.chiaCua(x, c), { hv: [[11, 5], [12, 5], [31, 5]], phan: [[7, 'gvcn', 5], [7, 'reading', 5]], viec: 5 }, 'người chung');
    const r = { tat: 5, lop: { 1: null, 2: 6 }, phan: { '7|speaking': 8, '7|gvcn': null }, em: { 12: 6, 21: 9 }, viec: null };
    bang(D.chiaCua(x, r), { hv: [[12, 6], [22, 6], [31, 5]], phan: [[7, 'reading', 5], [7, 'speaking', 8]], viec: null }, 'riêng');
    bang(D.conThieu(x, D.chiaCua(x, r)), { hv: 2, lopHv: 2, phan: 1, lopGv: 1 }, 'còn thiếu'); const g8 = (dangDay: number[] | null, o: string[]) => D.chiaCua({ ...x, lopHv: [], gv: [{ id: 8, cn: 1, kn: ['speaking'] }], lopGv: [{ ...x.lopGv[0], dangDay, o: x.lopGv[0].o.filter((y: any) => o.includes(y.khoa)) }] }, { ...D.CHUA_CHON, tat: 8 }).phan.map((y: any) => y[1]);
    bang([g8([], ['gvcn', 'reading']), g8([], ['gvcn', 'speaking']), g8([8], ['gvcn', 'reading']), g8(null, ['gvcn'])], [[], ['gvcn', 'speaking'], ['gvcn'], ['gvcn']], 'người chung chỉ làm GVCN lớp có dạy');
    bang([...D.viecTheoTen(D.tinhViec(x, D.chiaCua(x, D.CHUA_CHON)))], [['A', 3], ['B', 1]], 'việc, để trống');
    bang([...D.viecTheoTen(D.tinhViec(x, D.chiaCua(x, c)))], [['Năm', 3], ['A', 1]], 'việc, người chung: hai trong ba HV của việc sang Năm'); bang([...D.viecTheoTen(D.tinhViec({ ...x, nguoi: [{ id: 5, ten: 'Năm', cn: [2] }] }, D.chiaCua(x, c)))], [['A', 3], ['Năm', 1]], 'việc riêng: người nhận không có vai ở chi nhánh đó thì về như để trống'); bang(D.demNguoi([null, 5, 6, 6]), [[6, 2], [5, 1], [null, 1]], 'đếm');
  });
  check('77e-13 · số câu không theo số HV: đổi TVV, xoá, gỡ vai, trả lại 5 HV hay 25 HV cùng số câu (lệch ≤ 3)', () => {
    const dem = (n0: number) => { const ra: number[] = []; thu(() => {
      const n = dung(n0), H = loadPrincipal(n.head), cap = n.sids.map((s, i) => [s, [n.a, n.b, n.c][i % 3]]), do_ = (f: () => any) => { xoaNho(); const t0 = soCauSql(); const r = trongBoNho(() => voiXacNhan(f)); ra.push(soCauSql() - t0); xoaNho(); return r; };
      const k1 = do_(() => chia.doiTvv(H, n.cu, { hv: cap })); do_(() => chia.hoanTacThay(H, n.cu, k1.nhatKyId));
      const k2 = do_(() => accounts.setRoles(P.admin, n.cu, [], { chia: { ...trong, hv: cap } })); do_(() => accounts.hoanTacDoiVai(P.admin, n.cu, k2.nhatKyId));
      do_(() => xoa.xoaTaiKhoan(P.admin, n.cu, { chia: { ...trong, hv: cap } })); do_(() => xoa.khoiPhucTaiKhoan(P.admin, n.cu));
    })(); return ra; };
    const it = dem(5), nhieu = dem(25); console.log(`      câu (đổi TVV · hoàn tác · gỡ vai · hoàn tác · xoá · khôi phục): 5 HV ${it.join(' · ')}; 25 HV ${nhieu.join(' · ')}`);
    assert(it.every((x, i) => Math.abs(nhieu[i] - x) <= 3), `${it} → ${nhieu}`);
  });
  check('77e-14 · danh sách gửi lên sai kiểu, trùng HV thì từ chối', () => {
    for (const x of [{ chia: 1 }, { chia: { hv: [[1]] } }, { chia: { hv: [[1, 2], [1, 3]] } }, { chia: { hv: [['1', 2]] } }, { chia: { phan: [[1, 'gvcn']] } }, { chia: { viec: 'a' } }]) bang(ma(() => xoa.docChonNghi(x))[0], 400, JSON.stringify(x));
    bang(xoa.docChonNghi({ chia: { hv: [[1, 2]], viec: null } }).chia, { hv: [[1, 2]], phan: [], viec: null }, 'đọc');
  });

  // ---------------------------------------------------------------- Rà mã: Hoàn tác, Khôi phục chỉ trả cho người còn nhận được
  const tenHv = (s: number) => one('SELECT full_name n FROM students WHERE id = ?', s).n as string, sangLop = (s: number, l: number) => { chay('UPDATE enrollments SET class_id = ? WHERE student_id = ?', l, s); xoaNho(); };
  const { dichMau }: any = await import('../../../shared/i18n/index.ts');
  const boVai = [['đã xoá tài khoản', (u: number, _cn: string) => lam(() => voiXacNhan(() => xoa.xoaTaiKhoan(P.admin, u)))], ['đã gỡ vai TVV', (u: number, cn: string) => lam(() => voiXacNhan(() => accounts.setRoles(P.admin, u, vai(['teacher', cn]))))]] as const;
  for (const [t, bo] of boVai) check(`77e-25 · Hoàn tác đổi TVV khi TVV cũ ${t}: HV và việc giao tay ở lại TVV mới, báo tên HV`, thu(() => {
    const n = dung(), { cu, a, b, sids } = n, H = loadPrincipal(n.head), kq = lam(() => chia.doiTvv(H, cu, { hv: [[sids[0], a], [sids[1], b]] })) as any;
    bo(cu, n.cnMa); const r = lam(() => chia.hoanTacThay(H, cu, kq.nhatKyId)) as any;
    bang([n.tvv().slice(0, 2), n.giuPh().slice(0, 2), n.giuTay()[0]], [[a, b], [a, b], a], 'ở lại'); bang([r.giu, r.hetVai], [0, { hv: [tenHv(sids[0]), tenHv(sids[1])], lop: [] }], 'báo');
    bang(r.cau, [`${ten(cu)} không còn là TVV ở chi nhánh của ${tenHv(sids[0])}, ${tenHv(sids[1])}, giữ nguyên.`], 'câu'); assert(/^\S.* is no longer a consultant at the branch of .*, kept as is\.$/.test(dichMau('en', r.cau[0])), dichMau('en', r.cau[0]));
  }));
  check('77e-26 · Hoàn tác, Khôi phục: HV đã sang lớp chi nhánh khác thì không về TVV chi nhánh cũ, báo tên; HV còn lại vẫn về', thu(() => {
    const n = dung(), kia = dung(1), { cu, a, sids } = n, H = loadPrincipal(n.head), kq = lam(() => chia.doiTvv(H, cu, { hv: [[sids[0], a], [sids[1], a]] })) as any;
    sangLop(sids[0], kia.l); const r = lam(() => chia.hoanTacThay(H, cu, kq.nhatKyId)) as any;
    bang([n.tvv().slice(0, 2), r.giu, r.hetVai.hv], [[a, cu], 0, [tenHv(sids[0])]], 'hoàn tác');
    cach[0][1](cu, { ...trong, hv: [[sids[1], a]] }); sangLop(sids[1], kia.l); sangLop(sids[2], kia.l);   // sids[1] đã chia, sids[2] để trống
    const k = lam(() => xoa.khoiPhucTaiKhoan(P.admin, cu)) as any; bang(n.tvv().slice(1), [a, null, cu, cu], 'khôi phục');
    assert(k.canhBao.some((x: string) => [1, 2].every((i) => x.includes(tenHv(sids[i])))) && !k.canhBao.some((x: string) => x.includes('đã có TVV khác')), k.canhBao.join(' | '));
  }));
  check('77e-27 · người nhận cũng nghỉ rồi mới Khôi phục người đầu: HV, phần lớp đang trống về người đầu, không báo "đã có TVV khác", "đã đổi GV tiếp"', thu(() => {
    const n = dung(), { cu, a, sids } = n; cach[0][1](cu, { ...trong, hv: sids.map((s) => [s, a]) }); cach[0][1](a, trong); bang(n.tvv(), sids.map(() => null), 'trống');
    const k = lam(() => xoa.khoiPhucTaiKhoan(P.admin, cu)) as any; bang(n.tvv(), sids.map(() => cu), 'TVV'); assert(!k.canhBao.some((x: string) => /TVV khác/.test(x)), k.canhBao.join(' | '));
    const [x, y] = [0, 1].map(() => n.nguoi(['teacher', n.cnMa])), l = n.lop({ gvcn: x, reading: x }), dang = () => all(`SELECT user_id u FROM teacher_assignments WHERE class_id = ? AND status = 'active' ORDER BY is_core DESC`, l).map((q) => q.u);
    cach[0][1](x, { ...trong, phan: [[l, 'gvcn', y], [l, 'reading', y]] }); cach[0][1](y, trong); bang(dang(), [], 'lớp trống');
    const g = lam(() => xoa.khoiPhucTaiKhoan(P.admin, x)) as any; bang(dang(), [x, x], 'lớp'); assert(!g.canhBao.some((s: string) => /đổi GV tiếp|đã có người khác/.test(s)), g.canhBao.join(' | '));
  }));
  check('77e-28 · Hoàn tác thay GV khi GV cũ đã xoá tài khoản: lớp ở lại GV mới, báo tên lớp', thu(() => {
    const n = dung(1), [x, y] = [0, 1].map(() => n.nguoi(['teacher', n.cnMa])), H = loadPrincipal(n.head), l = n.lop({ reading: x }), kq = lam(() => chia.thayGv(H, x, { phan: [[l, 'reading', y]] })) as any;
    cach[0][1](x, trong); const r = lam(() => chia.hoanTacThay(H, x, kq.nhatKyId)) as any;
    bang([all(`SELECT user_id u FROM teacher_assignments WHERE class_id = ? AND status = 'active'`, l).map((q) => q.u), r.lop, r.hetVai], [[y], [], { hv: [], lop: [one('SELECT code c FROM classes WHERE id = ?', l).c] }], 'lớp');
  }));

  const gvLop = (l: number) => all(`SELECT COALESCE(skill, 'gvcn') k, user_id u FROM teacher_assignments WHERE class_id = ? AND status = 'active' ORDER BY 1`, l).map((q) => [q.k, q.u]);
  for (const [tenCach, bo, tra] of cach) {
    check(`77e-29 · ${tenCach}: GV giữ GVCN và Reading, chỉ chọn người cho Reading, để trống GVCN thì vẫn lưu được; trả lại đủ cả GVCN`, thu(() => {
      const n = dung(1), [x, y, z] = [0, 1, 2].map(() => n.nguoi(['teacher', n.cnMa])), l = n.lop({ gvcn: x, reading: x }), kq = bo(x, { ...trong, phan: [[l, 'reading', y]] });
      if (tenCach === 'xoá tài khoản') bang(gvLop(l), [['reading', y]], 'sau'); tra(x, kq); bang(gvLop(l), [['gvcn', x], ['reading', x]], 'trả lại');
      bang(ma(() => bo(x, { ...trong, phan: [[l, 'gvcn', z]] }))[0], 400, 'ô vừa chọn vẫn theo luật: GVCN mới phải dạy một kỹ năng');
      if (tenCach !== 'xoá tài khoản') return;
      bo(x, { ...trong, phan: [[l, 'reading', y]] }); lam(() => gvSvc.luuPhanCong(P.admin, { lop: [{ classId: l, slots: [{ userId: z, skill: 'reading', isCore: false }] }] }));
      tra(x); bang(gvLop(l), [['gvcn', x], ['reading', z]], 'Reading đã đổi tiếp thì giữ, GVCN vẫn về');
    }));
    check(`77e-30 · ${tenCach}: lớp có GV khác đã hết vai thì vẫn lưu được phần vừa chọn`, thu(() => {
      const n = dung(1), [x, y, w] = [0, 1, 2].map(() => n.nguoi(['teacher', n.cnMa])), l = n.lop({ reading: x, listening: w }); chay(`UPDATE user_roles SET status = 'ended' WHERE user_id = ?`, w); xoaNho();
      bo(x, { ...trong, phan: [[l, 'reading', y]] }); bang(gvLop(l), [['listening', w], ['reading', y]], 'lớp');
    }));
  }
  check('77e-31 · GV nghỉ hoặc bị thay ở 10 lớp: một lần lưu, BPXL một tin', thu(() => {
    const n = dung(1), [bpxl, x, y, z] = (['scheduler', 'teacher', 'teacher', 'teacher'] as const).map((r) => n.nguoi([r, n.cnMa])), ds = Array.from({ length: 10 }, () => n.lop({ reading: x })), doi = () => n.tin(bpxl).filter((s) => /Đổi GV/.test(s)).length;
    lam(() => chia.thayGv(loadPrincipal(n.head), x, { phan: ds.map((l) => [l, 'reading', y]) })); bang(doi(), 1, `thay GV: ${n.tin(bpxl).join(' | ')}`); chay('DELETE FROM notifications WHERE user_id = ?', bpxl);
    cach[0][1](y, { ...trong, phan: ds.map((l) => [l, 'reading', z]) }); bang(doi(), 1, `xoá: ${n.tin(bpxl).join(' | ')}`); bang(ds.flatMap((l) => gvLop(l)), ds.map(() => ['reading', z]), 'lớp');
  }));

  const ngu: any = await import('../platform/nguCanhRequest.ts'), mocHt: any = await import('../platform/mocHeThong.ts');
  /** Chạy như một lời gọi từ web: kho của request, mốc hệ thống đọc cùng phiên. */
  const nhuWeb = <T>(fn: () => T): T => ngu.chayTrongRequest('POST', () => { ngu.datMoc(mocHt.docMoc(one(`SELECT ${mocHt.COT_MOC}`).u_moc)); return fn(); });
  check('77e-32 · `voiXacNhan` trong một lời gọi: câu ghi bên trong thì phần sau của lời gọi cũng biết, đồng ý chỉ có hiệu lực bên trong', thu(() => {
    const n = dung(1), [co, bang1, ngoai, trongFn] = nhuWeb(() => { const d = () => ngu.daXacNhan('X'), t1 = voiXacNhan(() => { conn.prepare('UPDATE students SET consultant_user_id = ? WHERE id = ?').run(n.a, n.sids[0]); return d(); }); return [ngu.coGhiTrongRequest(), ngu.chuaGhiBang(['students']), d(), t1]; });
    bang([co, bang1, ngoai, trongFn], [true, false, false, true], 'dấu đã ghi');
    let sau = true; nhuWeb(() => { try { voiXacNhan(() => { throw new Error('x'); }); } catch { sau = ngu.daXacNhan('X'); } }); bang(sau, false, 'lỗi bên trong cũng trả lại');
  }));

  const docWeb = (f: string) => fs.readFileSync(path.join(REPO, 'web/src/modules/platform', f), 'utf8');
  check('77e-33 · hộp đang mở mà người khác đổi TVV một HV, hoặc người nhận vừa nghỉ: đọc lại được với lựa chọn đang có, dòng không còn thì bỏ; lưu thì 409, hộp tự đọc lại và giữ lựa chọn', thu(() => {
    const n = dung(), { cu, a, b, sids } = n, H = loadPrincipal(n.head), c = { ...trong, hv: [[sids[0], a], [sids[1], a], [sids[2], b]] };
    lam(() => hv.updateStudent(P.admin, sids[0], { consultantUserId: n.c })); lam(() => voiXacNhan(() => xoa.xoaTaiKhoan(P.admin, b)));
    for (const [cua, p] of [['tvv', H], ['xoa', P.admin]] as const) { const x = xemTinh(p, cu, cua, c); bang(x.lopHv.flatMap((l: any) => l.em.map((e: any) => e.id)).sort(), sids.slice(1).sort(), `${cua}: HV`); assert(!x.tvv.some((t: any) => t.id === b), 'người nhận đã nghỉ'); }
    const [l1, m1] = ma(() => chia.doiTvv(H, cu, { hv: [[sids[0], a], [sids[1], a]] })); bang(l1, 409, 'lưu'); assert(/Đã đọc lại danh sách, lựa chọn vẫn giữ/.test(m1), m1);
    const [x, y] = [0, 1].map(() => n.nguoi(['teacher', n.cnMa])), l = n.lop({ reading: x }), xemG = xemTinh(H, x, 'gv', { phan: [[l, 'reading', y], [l, 'speaking', y]] }); bang(xemG.lopGv.flatMap((q: any) => q.o.map((o: any) => o.khoa)), ['reading'], 'phần không còn');
    assert(/status === 409 \|\| e\?\.status === 400\) doc\(\)/.test(docWeb('HopChuyenNguoi.tsx')), 'hộp đọc lại sau 409');
  }));
  for (const [tenCach, bo] of cach) check(`77e-34 · ${tenCach}: HV, phần lớp vừa giao cho người này sau khi mở hộp thì 409, chưa lưu gì; không đổi gì thì lưu`, thu(() => {
    const n = dung(2), [x] = [n.nguoi(['consultant', n.cnMa], ['teacher', n.cnMa])], l = n.lop({ reading: x }), s1 = n.em(l, x), xem = { hv: [s1], phan: [`${l}|reading`] };
    const s2 = n.em(l, x), [k, m] = ma(() => bo(x, { ...trong, xem })); bang([k, one('SELECT consultant_user_id t FROM students WHERE id = ?', s2).t], [409, x], 'HV mới'); assert(/vừa nhận thêm/.test(m), m);
    lam(() => hv.updateStudent(P.admin, s2, { consultantUserId: n.a })); const l2 = n.lop({ listening: x }); bang(ma(() => bo(x, { ...trong, xem }))[0], 409, 'lớp mới');
    bang(ma(() => bo(x, { ...trong, xem: { hv: [s1], phan: [...xem.phan, `${l2}|listening`] } })), [200, ''], 'đủ');
  }));
  check('77e-35 · hoàn tác gỡ vai: báo số HV, mã lớp đã đổi tiếp nên giữ; Case về đúng người cũ thì không đếm là "giữ"', thu(() => {
    const n = dung(1), [x, y, z] = [0, 1, 2].map(() => n.nguoi(['consultant', n.cnMa], ['teacher', n.cnMa])), l = n.lop({ reading: x }), s1 = n.em(l, x), s2 = n.em(l, x);
    const cid = chay(`INSERT INTO sos_cases (student_id, category, topic, owner_user_id, status, created_at, origin_kind) VALUES (?, 'reading', 'reading', ?, 'in_progress', ?, 'teacher_report')`, s1, x, NOW); xoaNho();
    let kq = cach[1][1](x, { ...trong, hv: [[s1, y], [s2, y]] }) as any, r = cach[1][2](x, kq) as any; bang([r.giu, r.giuHv, r.giuLop, one('SELECT owner_user_id u FROM sos_cases WHERE id = ?', cid).u], [0, 0, [], x], 'về đủ');
    kq = cach[1][1](x, { ...trong, hv: [[s1, y], [s2, y]], phan: [[l, 'reading', y]] }) as any; lam(() => hv.updateStudent(P.admin, s2, { consultantUserId: z }));
    lam(() => gvSvc.luuPhanCong(P.admin, { lop: [{ classId: l, slots: [{ userId: z, skill: 'reading', isCore: false }] }] }));
    r = cach[1][2](x, kq); bang([r.giuHv, r.giuLop, r.cau], [1, [one('SELECT code c FROM classes WHERE id = ?', l).c], []], 'giữ');
    const s = docWeb('SuaTaiDong.tsx'); assert(/giuHv/.test(s) && /giuLop/.test(s) && /chuGiuLai\(r/.test(s), 'web báo phần giữ lại');
  }));

  // ---------------------------------------------------------------- Chi nhánh hai Head, không Head; HV ở hai lớp; 112 HV
  const viecTay = (n: any, boi = n.head) => lam(() => mgmt.createMgmtTask(loadPrincipal(boi), { title: `Việc E77 ${++so}`, branchId: n.cn, assigneeUserId: n.cu, due: demoToday() })).id as number, giuViec = (id: number) => one('SELECT assignee_user_id u FROM tasks WHERE id = ?', id).u as number | null;
  check('77e-36 · chi nhánh hai Head: phần để trống về đúng một Head, Head kia không nhận tin việc; Khôi phục trả đủ', thu(() => {
    const n = dung(2), h2 = n.nguoi(['manager', n.cnMa]), v1 = viecTay(n), truoc = [n.tvv(), n.giuPh(), n.giuTay()]; chay('DELETE FROM notifications WHERE user_id IN (?, ?)', n.head, h2);
    cach[0][1](n.cu, { ...trong, hv: [[n.sids[0], n.a]] }); const nhan = giuViec(v1)!; assert([n.head, h2].includes(nhan), `về ${nhan}`);
    const kia = nhan === n.head ? h2 : n.head; assert(n.tin(nhan).length > 0 && !n.tin(kia).some((s) => /Bạn nhận việc/.test(s)), `tin: ${n.tin(nhan)} / ${n.tin(kia)}`);
    cach[0][2](n.cu); bang([n.tvv(), n.giuPh(), n.giuTay(), giuViec(v1)], [...truoc, n.cu], 'khôi phục');
  }));
  check('77e-37 · chi nhánh không có Head: xem, lưu được ở cả hai cửa; việc để trống thành chưa có người hoặc về Quản trị, không mất; trả lại đủ', thu(() => {
    for (const [tenCach, bo, tra] of cach) {
      const n = dung(2), v1 = viecTay(n), v2 = viecTay(n); lam(() => voiXacNhan(() => accounts.setRoles(P.admin, n.head, vai(['teacher', dung(1).cnMa]), { chia: trong }))); const truoc = [n.tvv(), n.giuPh(), n.giuTay()];
      const x = xemTinh(P.admin, n.cu, 'xoa', { ...trong, hv: [[n.sids[0], n.a]] }); bang([x.lopHv.flatMap((l: any) => l.em).length, x.viec.tong > 0], [2, true], `${tenCach}: xem`);
      const kq = bo(n.cu, { ...trong, hv: [[n.sids[0], n.a]] }); bang([n.tvv(), n.giuPh()[0], [v1, v2].map(giuViec).includes(n.cu)], [[n.a, tenCach === 'xoá tài khoản' ? null : n.cu], n.a, false], `${tenCach}: lưu`);
      tra(n.cu, kq as any); bang([n.tvv(), n.giuPh(), n.giuTay(), [v1, v2].map(giuViec)], [...truoc, [n.cu, n.cu]], `${tenCach}: trả lại`);
    }
  }));
  check('77e-38 · HV đang học hai lớp: hộp kể HV một lần, đổi TVV một lần; GV hai lớp đó chuyển đủ cả hai, Case của HV theo GV mới', thu(() => {
    const n = dung(2), [x, y] = [0, 1].map(() => n.nguoi(['teacher', n.cnMa])), l1 = n.lop({ reading: x }), l2 = n.lop({ reading: x }), s = n.sids[0]; for (const l of [l1, l2]) chay(`INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?,?, 'active', ?, ?)`, s, l, demoToday(), NOW); xoaNho();
    const xem = lam(() => chia.xemChuyen(P.admin, n.cu, { cua: 'xoa' })) as any; bang(xem.lopHv.flatMap((l: any) => l.em.map((e: any) => e.id)).sort(), [...n.sids].sort(), 'một lần');
    const cid = chay(`INSERT INTO sos_cases (student_id, category, topic, owner_user_id, status, created_at, origin_kind) VALUES (?, 'reading', 'reading', ?, 'in_progress', ?, 'teacher_report')`, s, x, NOW); xoaNho();
    const H = loadPrincipal(n.head), kq = lam(() => chia.thayGv(H, x, { phan: [[l1, 'reading', y], [l2, 'reading', y]] })) as any; bang([gvLop(l1), gvLop(l2)], [[['reading', y]], [['reading', y]]], 'hai lớp');
    lam(() => chia.hoanTacThay(H, x, kq.nhatKyId)); bang([gvLop(l1), gvLop(l2), one('SELECT owner_user_id u FROM sos_cases WHERE id = ?', cid).u], [[['reading', x]], [['reading', x]], x], 'hoàn tác');
    const k2 = lam(() => chia.doiTvv(H, n.cu, { hv: [[s, n.a]] })) as any; bang([k2.soHv, n.tvv()], [1, [n.a, n.cu]], 'đổi TVV'); lam(() => chia.hoanTacThay(H, n.cu, k2.nhatKyId)); bang(n.tvv(), [n.cu, n.cu], 'về');
  }));
  check('77e-39 · 112 HV một TVV: xem, lưu, trả lại không quá 60 câu nhiều hơn khi 5 HV', () => {
    const do112 = (n0: number) => { const ra: [string, number, number][] = []; thu(() => {
      const n = dung(n0), cap = n.sids.map((s, i) => [s, [n.a, n.b, n.c][i % 3]]), do_ = (t: string, f: () => any) => { xoaNho(); const t0 = soCauSql(), b = performance.now(); const r = trongBoNho(() => voiXacNhan(f)); ra.push([t, soCauSql() - t0, Math.round(performance.now() - b)]); xoaNho(); return r; };
      do_('xem trống', () => chia.xemChuyen(P.admin, n.cu, { cua: 'xoa' })); 
      do_('xoá', () => xoa.xoaTaiKhoan(P.admin, n.cu, { chia: { ...trong, hv: cap } })); do_('khôi phục', () => xoa.khoiPhucTaiKhoan(P.admin, n.cu));
    })(); return ra; };
    const it = do112(5), nhieu = do112(112); console.log(`      câu, ms khi 112 HV (5 HV): ${nhieu.map(([t, c, m], i) => `${t} ${c} câu ${m} ms (${it[i][1]})`).join(' · ')}`);
    for (const [i, [t, c]] of nhieu.entries()) assert(c - it[i][1] <= 60, `${t}: ${it[i][1]} → ${c}`);
  });

  // ---------------------------------------------------------------- Rà 11: đọc một lần, chỉ đọc, web tự cộng
  const doiGhi = () => one('SELECT total_changes() n').n as number;
  /** Loại việc → số việc của một người. */
  const soViec = (u: number) => { const m = new Map<string, number>(); for (const v of lam(() => vkx.viecCuaNguoi(u))) { const k = mw.nhanNhomViec(v.group); m.set(k, (m.get(k) ?? 0) + 1); } return m; };
  /** Người có đủ HV, lớp, Case, PA; ba TVV, hai GV nhận. */
  const dungDu = () => {
    const n = dung(3), x = n.nguoi(['consultant', n.cnMa], ['teacher', n.cnMa]), [y, z] = [0, 1].map(() => n.nguoi(['teacher', n.cnMa])), bpxl = n.nguoi(['scheduler', n.cnMa]), admin = n.nguoi(['office_admin', n.cnMa]);
    const l1 = n.lop({ gvcn: x, reading: x, listening: x }), l2 = n.lop({ reading: x }), hvs = [n.em(l1, x), n.em(l1, x), n.em(l2, x)];
    for (const s of hvs) lam(() => th.guiTinhHinh(loadPrincipal(n.head), { chieu: 'gv_tvv', studentIds: [s], noiDung: `HV nghỉ ${++so} buổi` }));
    for (const [i, s] of hvs.entries()) for (const k of ['reading', 'listening']) if (i < 2 || k === 'reading') chay(`INSERT INTO sos_cases (student_id, category, topic, owner_user_id, status, created_at, origin_kind) VALUES (?, ?, ?, ?, 'in_progress', ?, 'teacher_report')`, s, k, k, x, NOW);
    xoaNho();
    return { ...n, x, y, z, bpxl, admin, l1, l2, hvs };
  };
  const CUA = ['xoa', 'vai', 'tvv', 'gv'] as const;
  for (const cua of CUA) check(`77e-40 · cửa ${cua}: mở hộp không ghi gì; bảng việc, việc sẽ giao trên hộp đúng như sau khi lưu; số báo xong là số máy chủ ghi`, thu(() => {
    const n = dungDu(), { x, y, z, hvs, l1, l2 } = n, P1 = cua === 'xoa' || cua === 'vai' ? P.admin : loadPrincipal(n.head);
    const c = { hv: cua === 'gv' ? [] : [[hvs[0], n.a], [hvs[1], n.b]], phan: cua === 'tvv' ? [] : [[l1, 'gvcn', y], [l1, 'reading', y], [l1, 'listening', z], ...(cua === 'gv' ? [] : [[l2, 'reading', z]])], viec: null } as any;
    const g0 = doiGhi(), xem = xemTinh(P1, x, cua, c); bang(doiGhi() - g0, 0, 'mở hộp có ghi');
    const nguoi = [n.a, n.b, n.lead, n.head, y, z], truoc = nguoi.map(soViec), moc = one('SELECT (SELECT COALESCE(MAX(id), 0) FROM viec_nhan_tin) nt, (SELECT COALESCE(MAX(id), 0) FROM tasks) t, (SELECT COALESCE(MAX(id), 0) FROM ban_giao_gv) bg');
    const kq = (cua === 'xoa' ? cach[0][1](x, c) : cua === 'vai' ? cach[1][1](x, c) : cua === 'tvv' ? lam(() => chia.doiTvv(P1, x, { hv: c.hv })) : lam(() => chia.thayGv(P1, x, { phan: c.phan }))) as any;
    const them = nguoi.map((u, i) => { const m = soViec(u); return new Map([...m].map(([k, v]) => [k, v - (truoc[i].get(k) ?? 0)])); }); let so = 0;
    for (const d of xem.viec.loai) for (const q of d.den) { const i = nguoi.findIndex((u) => ten(u) === q.ai); if (i < 0) continue; so += q.so; bang(them[i].get(d.nhan) ?? 0, q.so, `${d.nhan} sang ${['TVV a', 'TVV b', 'Lead', 'Head', 'GV y', 'GV z'][i]}`); }
    assert(so >= 2, `dựng: quá ít việc ${JSON.stringify(xem.viec.loai)}`);
    const that = [...all(`SELECT u.full_name t FROM viec_nhan_tin v JOIN users u ON u.id = COALESCE(v.phu_trach_id, v.nguoi_luat) WHERE v.id > ?`, moc.nt).map((r) => ['BPXL', r.t]), ...all(`SELECT u.full_name t FROM tasks k JOIN users u ON u.id = k.assignee_user_id WHERE k.id > ? AND k.title LIKE 'Admin nhận thông tin%'`, moc.t).map((r) => ['Admin', r.t]), ...all('SELECT u.full_name t FROM ban_giao_gv b JOIN users u ON u.id = b.nguoi_lam WHERE b.id > ?', moc.bg).map((r) => ['GV', r.t])].map((q) => q.join(' '));
    bang(xem.seGiao.flatMap((v: any) => v.nguoi.map((t: string) => `${v.vai} ${t}`)).sort(), [...new Set(that)].sort(), 'việc sẽ giao');
    bang([kq.dem.hv, kq.dem.phan, kq.dem.hvTrong, kq.dem.phanTrong], [c.hv.length, c.phan.length, cua === 'xoa' || cua === 'vai' ? 1 : 0, 0], 'số báo xong');
  }));
  check('77e-41 · phần để trống: chắc một người thì ghi tên (một Lead TVV, hoặc Head khi không có Lead); hai Lead TVV thì ghi "Head hoặc Lead TVV nhận"; người chọn đổi thì bảng đổi, tổng giữ nguyên', thu(() => {
    const n = dung(3), den = (c: any = trong) => xemTinh(P.admin, n.cu, 'xoa', c).viec.loai.find((d: any) => d.nhan === 'Trao đổi với PH'), tong = den().so;
    bang(den().den, [{ ai: ten(n.lead), so: tong }], 'một Lead');
    const chon = den({ hv: n.sids.map((s) => [s, n.a]) }); bang([chon.so, chon.den], [tong, [{ ai: ten(n.a), so: tong }]], 'đã chọn');
    n.nguoi(['lead_consultant', n.cnMa]); xoaNho(); bang(den().den, [{ ai: 'Head hoặc Lead TVV nhận', so: tong }], 'hai Lead');
    chay(`UPDATE user_roles SET status = 'revoked' WHERE branch_id = ? AND role_id = (SELECT id FROM roles WHERE key = 'lead_consultant')`, n.cn); xoaNho(); bang(den().den, [{ ai: ten(n.head), so: tong }], 'không Lead: Head');
  }));
  for (const [tenCach, bo, tra] of cach) for (const [ten1, ct, an] of [['Pre FOU, dòng tong_hop tự thêm', 'PREFOU', 'tong_hop'], ['PET, môn gộp cũ', 'PET', 'reading_writing']] as const) check(`77e-43 · ${tenCach}, ${ten1}: dòng không có ô trên hộp không chặn lưu, không tính là "chưa có GV"; để trống hay chọn người đều lưu được, trả lại đủ`, thu(() => {
    const n = dung(1), [x, y] = [0, 1].map(() => n.nguoi(['teacher', n.cnMa])), pet = ct === 'PET', l = n.lop({ gvcn: x, [an]: x, ...(pet ? { speaking: x } : {}) }); chay('UPDATE classes SET programme_code = ?, kind = ?, is_fast_track = 0 WHERE id = ?', ct, ct, l); xoaNho();
    const g0 = gvLop(l), hien = pet ? ['speaking', 'gvcn'] : ['gvcn'], xem = () => xemTinh(P.admin, x, tenCach === 'xoá tài khoản' ? 'xoa' : 'vai'), x0 = xem(); bang(x0.lopGv.map((q: any) => q.o.map((o: any) => o.khoa)), [hien], 'ô trên hộp');
    let kq = bo(x, { ...trong, xem: D.dangXem(x0) }) as any; bang([kq.dem.phan, kq.dem.phanTrong], [0, hien.length], 'để trống'); tra(x, kq); bang(gvLop(l), g0, 'để trống rồi trả lại');
    kq = bo(x, { ...trong, phan: hien.map((k) => [l, k, y]), xem: D.dangXem(xem()) }) as any; bang([kq.dem.phan, kq.dem.phanTrong], [hien.length, 0], 'chọn hết');
    const sau = Object.fromEntries(gvLop(l)); bang(hien.map((k) => sau[k]), hien.map(() => y), 'GV mới'); if (!pet) bang(sau[an], y, 'Pre FOU: GVCN mới dạy luôn'); else if (tenCach === 'xoá tài khoản') bang(sau[an], undefined, 'môn gộp cũ của người nghỉ đã hết');
    tra(x, kq); bang(gvLop(l), g0, 'chọn hết rồi trả lại');
  }));
  check('77e-44 · số việc theo HV: chỉ HV người mở hộp sửa được, không lộ HV chi nhánh khác', thu(() => {
    const n = dung(1), m = dung(1), x = n.nguoi(['consultant', n.cnMa], ['consultant', m.cnMa]), s1 = n.em(n.l, x), s2 = m.em(m.l, x);
    for (const [q, s] of [[n, s1], [m, s2]] as const) lam(() => th.guiTinhHinh(loadPrincipal(q.gvcn), { chieu: 'gv_tvv', studentIds: [s], noiDung: `HV nghỉ ${++so} buổi` }));
    const id = (p: any, cua: string) => xemTinh(p, x, cua).viec.theoHv.map((r: any) => r[0]).sort(); bang(id(P.admin, 'xoa'), [s1, s2].sort(), 'dựng: đủ hai HV'); bang(id(loadPrincipal(n.head), 'tvv'), [s1], 'Head một chi nhánh');
  }));
  check('77e-42 · hộp chuyển đọc máy chủ một lần: không hẹn giờ đọc lại, không gửi lựa chọn khi đọc; câu báo xong theo số máy chủ', () => {
    const s = docWeb('HopChuyenNguoi.tsx'); bang([(s.match(/\/xem`/g) ?? []).length, /setTimeout/.test(s), /roles \} : \{\}\) \}\)/.test(s)], [1, false, true], 'đọc'); assert(/cauLuu\(kq\.dem\)/.test(s) && /cauLuu\(kq\?\.dem\)/.test(docWeb('XoaTaiKhoanPanel.tsx')) && /cauLuu\(kq\?\.dem\)/.test(docWeb('SuaTaiDong.tsx')), 'câu báo');
  });

  // ---------------------------------------------------------------- Mẫu v80/tong-quan: ô "Việc của tôi", trang CX
  check('77e-21 · CX, "Đang thiếu": chưa có PA đứng đầu; PA chờ xác nhận, kết quả PA, Trao đổi với PH, Meeting với HV theo sau, mỗi loại một lần kèm người làm; Case xong thì không thiếu', () => {
    const c = (o: any) => ({ done: false, pa: [{}], ownerName: 'Giữ', viecTiep: null, ...o }), vt = (loaiHan: string | null, nguoi: string, paId: number | null = null) => ({ loaiHan, nguoi, paId });
    const gon = (x: any[]) => x.map((y) => [y.chu, y.ai, y.vai]);
    bang(gon(D.thieuCuaHv([], [])), [['Phương án', null, null]], 'chưa có Case');
    bang(gon(D.thieuCuaHv(null, [])), [], 'không rõ Case');
    bang(gon(D.thieuCuaHv([c({ done: true, pa: [] })], [])), [], 'Case xong');
    bang(gon(D.thieuCuaHv([c({ viecTiep: vt('cap-nhat-pa', 'A', 1) }), c({ viecTiep: vt('cap-nhat-pa', 'B', 2) }), c({ viecTiep: vt('xac-minh-sos', 'C', 3) }), c({ pa: [] })],
      [{ group: 'meeting_ket_qua', ai: 'E', vai: 'GĐCN' }, { group: 'bao_ph_yt', loaiBaoPh: 'sos', ai: 'D', vai: 'TVV' }, { group: 'meeting_xep_lich', xuLyId: 9, ai: 'X', vai: 'Head' }, { group: 'bao_ph_yt', loaiBaoPh: 'vi_pham', ai: 'Y', vai: 'TVV' }])),
      [['Phương án', 'Giữ', 'GV'], ['Xác nhận PA', 'C', 'GV'], ['Kết quả PA', 'A', 'GV'], ['Trao đổi với PH', 'D', 'TVV'], ['Meeting với HV', 'E', 'GĐCN']], 'đủ loại');
    bang(gon(D.thieuCuaHv([c({ viecTiep: vt('xac-minh-sos', 'C') }), c({ viecTiep: vt('lap-pa', 'C') }), c({ viecTiep: vt(null, 'C') })], [])), [['Mô tả Case', 'C', 'GV'], ['Thêm PA', 'C', 'GV']], 'mô tả, thêm PA');
  });
  check('77e-22 · CX, HV cần chú ý: SOS 3 trước; trong mức thì chưa có phương án, còn thiếu, không thiếu; cùng nhóm thì SOS lâu hơn trước', () => {
    const h = (id: number, muc: number, thieu: string[], tuan: string) => ({ id, sos: { muc }, thieu: thieu.map((chu) => ({ chu })), tuan });
    bang([h(1, 2, ['Phương án'], '2026-11-02'), h(2, 3, [], '2026-11-02'), h(3, 3, ['Kết quả PA'], '2026-11-02'), h(4, 3, ['Phương án'], '2026-12-07'), h(5, 3, ['Phương án'], '2026-11-09')].sort(D.xepHvChuY).map((x: any) => x.id), [5, 4, 3, 2, 1], 'thứ tự');
  });
  const { hvCanChuY }: any = await import('../worklist/hvCanChuY.ts'), { hopChoKetQua }: any = await import('../worklist/hvCuaToi.ts'), sosHv: any = await import('../classes/hocVienSos.ts'), v5: any = await import('../worklist/tongQuanV5.ts');
  const cxId = one(`SELECT ur.user_id AS u FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE r.key = 'cx' AND ur.branch_id IS NULL AND ur.status = 'active' LIMIT 1`).u;
  check('77e-23 · CX, HV cần chú ý: số HV = SOS 2 + SOS 3 của Tình hình; "SOS 3 chưa có phương án" không tính HV còn Case tạm (chưa chấm đủ) hay Case ẩn sau thi thật; tối đa 8 dòng; người giữ meeting ra đúng tên; GV thì 403', thu(() => {
    const cx = loadPrincipal(cxId), dang = new Map(trongBoNho(() => sosHv.dangSos(cx, { phamVi: 'tat-ca' })).rows.map((r: any) => [r.studentId, r])); xoaNho();
    const chua = (d: any) => (d.cases.length ? d.cases.some((c: any) => !c.done && !c.pa.length) : !one(`SELECT id FROM sos_cases WHERE student_id = ? AND status != 'done'`, d.studentId));
    for (const ct of ['ft', 'thuong']) for (const b of [null, one(`SELECT branch_id AS b FROM classes WHERE code = 'MB FT 101'`).b]) {
      const [, s2, s3] = trongBoNho(() => v5.tongQuanV5(cx, { branchId: b, ct, gon: true })).sos; xoaNho();
      const r = trongBoNho(() => hvCanChuY(cx, { branchId: b, ct })); xoaNho();
      bang([r.n, r.rows.length], [s2 + s3, Math.min(8, s2 + s3)], `${ct} ${b}`);
      for (const x of r.rows) { const d: any = dang.get(x.id); if (d) bang([x.thieu.some((y: any) => y.chu === 'Phương án'), x.tuan, x.lop], [chua(d), d.tuan, d.classCode], 'dòng'); }
      if (!b && ct === 'ft') { assert(s3 > 0, 'bộ mẫu có SOS 3'); bang(r.chuaPa, [...dang.values()].filter((d: any) => d.ft && d.sosLevel === 3 && chua(d)).length, 'chưa có PA'); }
    }
    /* Case của một HV thành Case tạm: Đang SOS không trả Case đó, bảng CX không được ghi "Phương án". */
    const coCase: any = [...dang.values()].find((d: any) => d.ft && d.sosLevel >= 2 && d.cases.some((c: any) => !c.done)); assert(coCase, 'có HV còn Case mở');
    const chuaTruoc = hvCanChuY(cx, { branchId: null, ct: 'ft' }).chuaPa; conn.prepare('UPDATE sos_cases SET tam = 1 WHERE student_id = ?').run(coCase.studentId); xoaNho();
    assert(hvCanChuY(cx, { branchId: null, ct: 'ft' }).chuaPa <= chuaTruoc, 'Case tạm không phải chưa có phương án'); conn.prepare('UPDATE sos_cases SET tam = 0 WHERE student_id = ?').run(coCase.studentId); xoaNho();
    const dau = hvCanChuY(cx, { branchId: null, ct: 'ft' }).rows[0]; xoaNho();
    const cn = one('SELECT branch_id AS b FROM classes WHERE code = ?', dau.lop).b, ph = chay(`INSERT INTO meeting_phan (phoi_hop_id, student_id, branch_id, phan, trang_thai, tao_luc) SELECT id, ?, ?, 'ket_qua', 'mo', ? FROM sos_coordination_actions ORDER BY id LIMIT 1`, dau.id, cn, NOW); xoaNho();
    assert(ph != null, 'có meeting'); const giu = hopChoKetQua(cx, {}).find((x: any) => x.studentId === dau.id); xoaNho();
    const sau = hvCanChuY(cx, { branchId: null, ct: 'ft' }).rows.find((x: any) => x.id === dau.id), hop = sau.thieu.find((x: any) => x.chu === 'Meeting với HV');
    bang([hop.ai, hop.vai, giu.cn], [ten(giu.ownerId), D.nhanVaiNguoi(giu.ownerVai), one('SELECT branch_id AS b FROM classes WHERE id = ?', giu.classId).b], 'người giữ, chi nhánh');
    bang([ma(() => hvCanChuY(P.subjectTeacher, { branchId: null, ct: 'ft' }))[0]], [403], 'GV');
  }));
  check('77e-24 · màn: Head và CX có ô "Việc của tôi" đứng đầu, số từ menu Công việc; bỏ link trùng ở đầu trang, Admin giữ; hộp mọi người quá hạn, mọi meeting mở từ số ở đầu bảng', () => {
    const doc = (f: string) => fs.readFileSync(path.join(REPO, f), 'utf8'), s = doc('web/src/modules/worklist/TongQuanVai.tsx'), than = (a: string, b: string) => s.slice(s.indexOf(a), s.indexOf(b));
    const head = than('export function TongQuanHead', 'export function TongQuanAdmin'), cx = s.slice(s.indexOf('export function TongQuanCx')), admin = than('export function TongQuanAdmin', 'function PanelDiemAdmin');
    for (const [ten1, x] of [['Head', head], ['CX', cx]]) assert(/<HangO n=\{3\}>\s*<OViecToi \/>/.test(x), `${ten1}: ô đầu`);
    assert(!/OViecToi/.test(admin) && !/OCan ten=\{t\('Người quá hạn'\)\}/.test(head) && !/OCan ten=\{t\('Meeting chờ kết quả'\)\}/.test(cx), 'ô cũ');
    assert(/function OViecToi\(\)[\s\S]{0,200}useSoViecCuaToi\(\)/.test(s) && !/my-work[`']/.test(cx) && !/useDuongViecCuaToi/.test(s), 'nguồn số');
    assert(/vai === 'admin' && <OViecCuaToi lienKet \/>/.test(doc('web/src/modules/worklist/OverviewPage.tsx')), 'link đầu trang');
    assert(/onMo\('qh'\)/.test(s) && /onMo\('hop'\)/.test(s), 'hộp mọi người');
  });
}
