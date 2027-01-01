/**
 * PHÉP KIỂM ĐỢT 25c (docs/superpowers/specs/2026-12-24-dot-25-sua-cuoi/ke-hoach.md, "Phần 25c"): c1–c3 tin khi việc bị rút lại · c4 giờ hạn · c5 tin giao bài chấm, Báo cáo PH.
 * Tên trong ca là tên giả.
 */
import fs from 'node:fs';

export async function runPrDot25cTests(t: { check: any; checkAsync: any; assert: any; conn: any; P: any; TODAY: string; addDays: (d: string, n: number) => string }) {
  const { check, assert, conn, P, TODAY, addDays } = t;
  console.log('\nĐỢT 25c — Công việc, chuông, tài khoản');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  const intake: any = await import('../classes/intake.ts');
  const week: any = await import('../platform/week.ts');
  const tb: any = await import('../platform/thongBao.ts');
  const ghiDe: any = await import('../worklist/ghiDe.ts');
  const mg: any = await import('../worklist/mgmttasks.ts');
  const mw: any = await import('../worklist/mywork.ts');
  const { headCua } = await import('../worklist/nguoiNhan.ts');
  const { gopTin, cauDong, duongThongBao }: any = await import('../../../shared/domain/index.ts');
  const get = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const chay = (sql: string, ...a: unknown[]) => conn.prepare(sql).run(...a);
  const thu = (fn: () => void) => () => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const p = (u: number) => { xoaNho(); return loadPrincipal(u); };
  const NOW = new Date().toISOString();
  const MB = get(`SELECT id FROM branches WHERE code = 'MB'`).id as number;
  const [A, B, C] = all(`SELECT DISTINCT ur.user_id FROM user_roles ur JOIN roles r ON r.id = ur.role_id JOIN users u ON u.id = ur.user_id
     WHERE r.key = 'teacher' AND ur.status = 'active' AND ur.branch_id = ? AND u.status = 'active' AND u.deleted_at IS NULL ORDER BY ur.user_id LIMIT 3`, MB).map((r) => r.user_id as number);
  const HEAD = headCua(MB)!;
  const doc = (u: number, khoa: string) => chay('UPDATE notifications SET read_at = ? WHERE user_id = ? AND dedup_key GLOB ?', NOW, u, khoa);
  const tinCua = (khoa: string) => all('SELECT user_id AS u, title, read_at AS r FROM notifications WHERE dedup_key GLOB ? ORDER BY id', khoa).map((n) => `${n.u}: ${n.title}${n.r ? ' [đã đọc]' : ''}`);
  const nhu = (a: unknown, b: unknown, cho: string) => assert(JSON.stringify(a) === JSON.stringify(b), `${cho}:\n      được ${JSON.stringify(a)}\n      mong ${JSON.stringify(b)}`);
  /** Dòng chuông như trên màn: "**đậm** thường | việc | mẩu · mẩu(màu)". */
  const chuDong = (ds: any[], nay = TODAY, gio = '09:35') => {
    const d = gopTin(ds, true); assert(d.length === 1, `phải ra một dòng, được ${d.length}`);
    const c = cauDong(d[0], nay, gio);
    return [c.dau.map((x: any) => (x.dam ? `**${x.chu}**` : x.chu)).join(''), c.viec ?? '', c.duoi.map((x: any) => x.chu + (x.mau ? `(${x.mau})` : '')).join(' · ')].join(' | ').replace(/( \| )+$/, '');
  };
  let so = 0;
  const tin = (o: Record<string, unknown>): any => ({
    id: ++so, kind: 'giao_viec', title: '', body: null, dedup_key: `k:${so}`, duong: null, entity_type: null, entity_id: null, created_at: '2026-12-24T02:00:00.000Z', read_at: null, danh_dau: 0,
    student_id: null, ten_hv: null, lop: null, han: null, loai: 'khac', cua_ban: 0, gop: null, boi: null, ten_boi: null, hv: null, ...o,
  });
  const tinMan = (u: number, khoa: string) => { xoaNho(); return (tb.thongBaoCua(u) as any[]).filter((n) => String(n.dedup_key).startsWith(khoa)); };

  /* ------------------------------------------------------------------ c1 việc tính lúc đọc */
  const lop = (code: string) => {
    const DAU = week.mondayOf(addDays(TODAY, -70));
    const id = intake.createClass(P.admin, { code, branchId: MB, kind: 'FT', isFastTrack: true, route: 'LT1', startDate: DAU, startPeriodId: week.ensurePeriod(DAU).id }).id as number;
    chay(`INSERT INTO teacher_assignments (user_id, class_id, skill, is_core, effective_from, status, created_at) VALUES (?,?,NULL,1,?,'active',?)`, A, id, DAU, NOW);
    return id;
  };
  const doiKhoa = (loai: string, khoa: string, tu: number | null, sang: number | null, hoanTac = false) => ghiDe.doiGhiDe(p(HEAD), loai, { khoa, userId: sang, phuTrachCu: tu, ...(hoanTac ? { hoanTac } : {}) });
  const khoaTin = (khoa: string) => `ghi-de:${get('SELECT id FROM viec_khoa WHERE khoa = ?', khoa).id}:*`;

  check('D25c-1a · c1: B đọc tin giao rồi bị Hoàn tác → "Đã hoàn tác giao việc · {việc}"; người trước đã đọc → "Việc về lại bạn"; Về mặc định bằng tay giữ câu cũ', thu(() => {
    const khoa = `khai_bac:${lop('MB D25C-K')}`, ten = 'Xác nhận cấp bậc vi phạm · MB D25C-K';
    doiKhoa('khai_bac', khoa, null, B); const k = khoaTin(khoa); doc(B, k);
    const cu = tinCua(k);
    doiKhoa('khai_bac', khoa, B, null, true);
    nhu(tinCua(k), [...cu, `${B}: Đã hoàn tác giao việc · ${ten}`], 'B đã đọc');
    doiKhoa('khai_bac', khoa, null, B); doc(B, k); doiKhoa('khai_bac', khoa, B, C); doc(B, k); doc(C, k);
    const hai = tinCua(k); doiKhoa('khai_bac', khoa, C, B, true);
    nhu(tinCua(k).slice(hai.length).sort(), [`${B}: Việc về lại bạn · ${ten}`, `${C}: Đã hoàn tác giao việc · ${ten}`].sort(), 'cả hai đã đọc');
    const ba = tinCua(k); doiKhoa('khai_bac', khoa, B, null);
    assert(tinCua(k).slice(ba.length).every((x) => x.startsWith(`${B}: Việc chuyển sang`)) && tinCua(k).length === ba.length + 1, `Về mặc định bằng tay: ${JSON.stringify(tinCua(k).slice(ba.length))}`);
  }));
  check('D25c-1b · c1: câu trên chuông nêu việc, không ghép "đổi người phụ trách"', () => {
    nhu(chuDong([tin({ loai: 'doi_nguoi', gop: 'doi_nguoi', ten_boi: 'Lan Phương', title: 'Đã hoàn tác giao việc · Nhập điểm Reading · MT3 · MB FT01' })], '2026-12-24'),
      '**Đã hoàn tác giao việc** | Nhập điểm Reading · MT3 · MB FT01 | Lan Phương', 'một tin');
  });

  /* ------------------------------------------------------------------ c2 việc giao tay */
  const viecTay = (o: Record<string, unknown> = {}) => mg.createMgmtTask(p(HEAD), { title: 'Dọn kho sách', branchId: MB, assigneeUserId: A, due: addDays(TODAY, 5), ...o }).id as number;
  const doiVh = (id: number, o: Record<string, unknown>) => mg.editMgmtTask(p(HEAD), id, o);
  check('D25c-2 · c2: việc giao tay, người nhận đã đọc rồi bị Hoàn tác → tin cũ còn, thêm một tin; chưa đọc → gỡ, không báo', thu(() => {
    const id = viecTay(), k = `gv:van_hanh:${id}:*`;
    const goc = tinCua(k); assert(goc.length === 1 && goc[0].startsWith(`${A}: Việc mới`), `dựng: ${JSON.stringify(goc)}`);
    doiVh(id, { assigneeUserId: B }); assert(tinCua(k).length === 3, `dựng đổi: ${JSON.stringify(tinCua(k))}`);
    doiVh(id, { hoanTacGiao: true }); nhu(tinCua(k), goc, 'chưa ai đọc');
    doiVh(id, { assigneeUserId: B }); doc(B, k); const cu = tinCua(k).filter((x) => x.startsWith(`${B}:`));
    doiVh(id, { hoanTacGiao: true });
    nhu(tinCua(k), [...goc, ...cu, `${B}: Đã hoàn tác giao việc · Dọn kho sách`], 'B đã đọc, A chưa');
    doiVh(id, { assigneeUserId: C }); doc(A, k); doiVh(id, { hoanTacGiao: true });
    assert(tinCua(k).at(-1) === `${A}: Việc về lại bạn · Dọn kho sách` && !tinCua(k).some((x) => x.startsWith(`${C}:`)), `A đã đọc, C chưa: ${JSON.stringify(tinCua(k))}`);
    assert(get('SELECT assignee_user_id AS x FROM tasks WHERE id = ?', id).x === A, 'việc về A');
    const [m] = tinMan(B, `gv:van_hanh:${id}:`);
    assert(m.loai === 'doi_nguoi' && chuDong([m]).startsWith('**Đã hoàn tác giao việc** | Dọn kho sách'), `trên chuông: ${m.loai} ${chuDong([m])}`);
  }));

  /* ------------------------------------------------------------------ c3 xoá việc */
  check('D25c-3 · c3: tin xoá việc "(người) đã xoá việc · (tên việc)", không có trang; hai việc gộp thành số; không gộp với "đã dừng"', thu(() => {
    const id = viecTay(); xoaNho(); mg.xoaViec(p(HEAD), id);
    const [m] = tinMan(A, `xoa-vh:${id}`), ten = p(HEAD).fullName;
    assert(m && duongThongBao(m) === null, 'không có trang');
    assert(chuDong([m]).startsWith(`**${ten}** đã xoá việc | Dọn kho sách`), chuDong([m]));
    const id2 = viecTay({ title: 'In đề' }); mg.xoaViec(p(HEAD), id2);
    const hai = [m, ...tinMan(A, `xoa-vh:${id2}`)];
    assert(chuDong(hai) === '**2 việc** đã xoá', chuDong(hai));
    assert(gopTin([m, tin({ loai: 'dung', gop: 'dung', title: 'Dừng hẳn · X', created_at: m.created_at })], true).length === 2, 'gộp chung với đã dừng');
  }));

  /* ------------------------------------------------------------------ c4 giờ hạn */
  check('D25c-4 · c4: việc giao có giờ → chuông ghi giờ (hạn hôm nay, ngày khác, việc lặp, tin cũ có cột hạn); không giờ thì như cũ', thu(() => {
    const id = viecTay({ due: TODAY, gio: '23:30' });
    assert(/hạn 23:30 hôm nay/.test(chuDong(tinMan(A, `gv:van_hanh:${id}:`))), chuDong(tinMan(A, `gv:van_hanh:${id}:`)));
    const nay = '2026-12-24', g = (o: any) => chuDong([tin({ loai: 'giao', cua_ban: 1, ten_boi: 'Lan', title: 'Việc mới · In đề', ...o })], nay);
    nhu(g({ body: 'Được giao cho Lan · hạn 24/12 09:00' }), '**Lan** giao bạn | In đề | hạn 09:00 hôm nay(qua)', 'qua giờ');
    nhu(g({ body: 'Được giao cho Lan · hạn 26/12 14:00' }), '**Lan** giao bạn | In đề | hạn 14:00 26/12/26', 'ngày khác');
    nhu(g({ body: 'Hạn 24/12 14:00', han: '2026-12-24' }), '**Lan** giao bạn | In đề | hạn 14:00 hôm nay(hom-nay)', 'cột hạn chỉ có ngày');
    nhu(g({ body: 'Hạn 24/12' }), '**Lan** giao bạn | In đề | hạn hôm nay(hom-nay)', 'không giờ');
    nhu(g({ title: 'Việc mới · In đề · hạn 26/12 14:00' }), '**Lan** giao bạn | In đề | hạn 14:00 26/12/26', 'trong tiêu đề');
  }));

  /* ------------------------------------------------------------------ c5 giao bài chấm, Báo cáo PH */
  const dong = (() => { xoaNho(); return (mw.myWork(P.mbManager, { nguoi: 'tat-ca' }).items as any[]).flatMap((x) => [x, ...(x.con ?? [])]); })();
  const maLop = (id: number) => get('SELECT code FROM classes WHERE id = ?', id).code as string;
  check('D25c-5a · c5: tin giao bài chấm một câu, đủ kỹ năng · MT · tuần · lớp · hạn, không lặp "Việc được giao cho bạn"', thu(() => {
    const it = dong.find((x) => /^score:\d+\|mock\|p\d+\|u[1-9]\d*$/.test(x.key) && x.due); assert(it, 'seed: cần một dòng Nhập điểm Mock');
    const nhan = [A, B, C].find((u) => u !== it.ownerId)!;
    doiKhoa('cham', it.key, null, nhan);
    const [m] = tinMan(nhan, 'ghi-de:');
    const mt = [...new Set(all('SELECT DISTINCT a.attempt_no AS n FROM assessment_attempts a WHERE a.id = ?', it.attemptId).map((r) => `MT${r.n}`))];
    assert(m.title.startsWith('Việc mới · Chấm Test · ') && m.title.includes(` · ${it.phu} · `) && mt.every((x) => m.title.includes(x)) && m.title.includes(it.contextLabel) && m.title.endsWith(maLop(it.classId)), m.title);
    assert(m.han === it.due, `hạn ${m.han}, việc ${it.due}`);
    const c = chuDong([{ ...m, ten_boi: 'Lan' }]);
    assert(!/Việc được giao|Việc mới/.test(c) && c.includes('giao bạn') && /hạn/.test(c), c);
  }));
  check('D25c-5b · c5: tin giao Báo cáo PH có đợt, phần, lớp, hạn', thu(() => {
    const it = dong.find((x) => x.group === 'bao_cao_ph' && /^bc-ph:[1-9]\d*:/.test(x.key)); assert(it, 'seed: cần một dòng Báo cáo PH');
    const nhan = [A, B, C].find((u) => u !== it.ownerId)!;
    doiKhoa('bc_ph', it.key, null, nhan);
    const [m] = tinMan(nhan, 'bc-ph-nguoi:');
    assert(m.title.startsWith('Việc mới · Báo cáo PH ') && m.title.includes(` · ${it.contextLabel.split(' · ').pop()} · `) && m.title.endsWith(maLop(it.classId)) && m.han === it.due, `${m.title} | ${m.han} ≠ ${it.due}`);
  }));
  check('D25c-5c · c5: tin cũ trong sổ "Việc được giao cho bạn: X" chỉ hiện X', () => {
    nhu(chuDong([tin({ loai: 'giao', cua_ban: 1, ten_boi: 'Lan', title: 'Việc được giao cho bạn: Nhập điểm · MB FT01' })], '2026-12-24'), '**Lan** giao bạn | Nhập điểm · MB FT01', 'tin cũ');
  });

  /* ------------------------------------------------------------------ c7 dòng đợt Báo cáo PH đã qua hạn · c8 Nhắc việc đếm như Công việc */
  const d: any = await import('../../../shared/domain/index.ts');
  check('D25c-7 · c7: dòng theo dõi Báo cáo PH của Admin đã qua hạn nằm ở mục Quá hạn, có số ở đầu mục; số đầu trang cộng nó (Đợt 79b)', () => {
    const b = (key: string, due: string) => ({ key, group: 'bc_ph_dot', urgency: due < '2026-12-24' ? 'overdue' : 'normal', due, studentId: null, mine: true });
    const ds = [b('bc-dot:1', '2026-12-15'), b('bc-dot:2', '2026-12-24'), b('bc-dot:3', '2026-12-26'), { key: 'v', group: 'mgmt', urgency: 'overdue', due: '2026-12-20', studentId: null, mine: true }];
    nhu(d.chiaMucHan(ds, '2026-12-24').map((m: any) => [m.key, m.items.map((x: any) => x.key).join(' ')]), [['han-qua', 'bc-dot:1 v'], ['han-hom-nay', 'bc-dot:2'], ['han-tuan-nay', 'bc-dot:3']], 'mục');
    nhu([d.quaHanMuc('han-qua', d.donViDem(ds.slice(0, 1).concat(ds[3])), '2026-12-24'), d.quaHanMuc('van-hanh', d.donViDem(ds), '2026-12-24')], [2, 2], 'số đầu mục');
    nhu(d.demDongViec(ds, '2026-12-24').quaHan, 2, 'đầu trang');
  });
  check('D25c-8a · c8: số ở Nhắc việc = số Công việc: dòng gộp nhiều HV đếm từng HV, PA của một HV một dòng, đếm 1; "Duyệt hạn" không đếm', () => {
    const v = (key: string, o: Record<string, unknown>) => ({ key, group: 'cause', urgency: 'overdue', due: '2026-12-20', mine: true, studentId: 1, ...o });
    const bao = (n: number) => v(`b${n}`, { group: 'bao_ph_yt', loaiBaoPh: 'chuyen_lop', studentId: n });
    const pa = (n: number) => v(`p${n}`, { group: 'ghi_ket_qua_pa', studentId: 7 });
    const ds = [v('gop:bao', { studentId: null, group: 'bao_ph_yt', loaiBaoPh: 'chuyen_lop', con: [bao(1), bao(2), bao(3)] }), v('gop:pa', { studentId: null, group: 'ghi_ket_qua_pa', con: [pa(1), pa(2)] }),
      v('mgmt-han:1', { group: 'mgmt', studentId: null }), v('le', {}), v('nay', { urgency: 'today', due: '2026-12-24' })];
    const k = d.chiaNhacViec(ds, '2026-12-24', '09:00'), c = d.demDongViec(ds, '2026-12-24');
    nhu([d.demNhacViec('muon', k.muon), d.demNhacViec('nay', k.nay), k.n], [c.quaHan, c.homNay, c.quaHan + c.homNay], 'số');
    nhu([c.quaHan, k.muon.map((x: any) => x.key).sort()], [5, ['gop:bao', 'gop:pa', 'le', 'mgmt-han:1']], 'dòng');
  });
  check('D25c-8b · c8: dữ liệu demo, mọi người: số Nhắc việc = quá hạn + hôm nay của Công việc', () => {
    const lech: string[] = [];
    for (const { id } of all(`SELECT id FROM users WHERE status = 'active' AND deleted_at IS NULL`)) {
      const ds = mw.myWork(p(id)).dong as any[], c = d.demDongViec(d.dongCuaToi(ds), TODAY), k = d.chiaNhacViec(ds, TODAY, '00:00');
      if (k.n !== c.quaHan + c.homNay || d.demNhacViec('muon', k.muon) !== c.quaHan) lech.push(`${id}: Nhắc ${k.n}, Công việc ${c.quaHan} + ${c.homNay}`);
    }
    nhu(lech, [], 'lệch');
  });

  /* ------------------------------------------------------------------ c11 Hoàn tác Kết thúc học kèm "Tạo việc" */
  const thv: any = await import('../students/trangThaiHv.ts');
  const students: any = await import('../students/students.ts');
  const { emailThu } = await import('../seed/emailThu.ts');
  const TVV = get(`SELECT ur.user_id u FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE r.key = 'consultant' AND ur.status = 'active' AND ur.branch_id = ? ORDER BY ur.user_id LIMIT 1`, MB).u as number;
  const ketThucCoViec = (ten: string) => {
    const L = lop('MB D25C-H');
    const sid = intake.commitIntake(P.mbManager, { classId: L, rows: [{ fullName: ten, email: emailThu(), dob: '2010-01-01', target: 6.5 }], taoViec: false }).studentIds[0] as number;
    chay('UPDATE students SET consultant_user_id = ? WHERE id = ?', TVV, sid);
    xoaNho(); thv.doiTrangThai(P.mbManager, sid, { status: 'finished', date: TODAY, reason: 'Nghỉ', huyLenh: true, taoViec: true });
    const cha = get(`SELECT id FROM tasks WHERE tuyen_loai = 'dung_hoc' AND tuyen_khoa = ?`, sid).id as number;
    const con = all('SELECT id, title, assignee_user_id AS u FROM tasks WHERE parent_task_id = ? ORDER BY id', cha);
    assert(con.length === 2 && con[0].u === TVV, JSON.stringify(con));
    const tinViec = () => [cha, ...con.map((c) => c.id)].flatMap((id) => tinCua(`gv:van_hanh:${id}:*`));
    const lui = () => { xoaNho(); students.hoanTacKetThuc(P.mbManager, sid); };
    return { cha, con, tinViec, lui };
  };
  check('D25c-11a · c11: Hoàn tác Kết thúc học, chưa ai đọc "Việc mới" → thu hết tin, không ai nhận "Dừng hẳn"; việc vẫn Dừng hẳn', thu(() => {
    const k = ketThucCoViec('Người Thử K');
    assert(k.tinViec().length === 2, 'trước: hai tin Việc mới, được ' + JSON.stringify(k.tinViec()));
    k.lui();
    nhu(k.tinViec(), [], 'tin còn lại');
    assert([k.cha, ...k.con.map((c) => c.id)].every((id) => get('SELECT progress g FROM tasks WHERE id = ?', id).g === 'stopped'), 'việc phải Dừng hẳn');
  }));
  check('D25c-11b · c11: TVV đã đọc "Việc mới" → nhận đúng một tin "Dừng hẳn" của việc mình giữ; người chưa đọc không nhận gì; việc giao lại thì tính người đang giữ', thu(() => {
    const k = ketThucCoViec('Người Thử L'), [a, b] = k.con;
    doc(TVV, `gv:van_hanh:${a.id}:giao:*`);
    k.lui();
    nhu(k.tinViec(), [`${TVV}: Việc mới · ${a.title.replace(' · ', ' · Kết thúc học · ')} [đã đọc]`, `${TVV}: Dừng hẳn · ${a.title}`], 'tin');
    const m = tinMan(TVV, `gv:van_hanh:${a.id}:dung:`)[0];
    assert(m.body === 'Hoàn tác Kết thúc học' && !!duongThongBao(m), `${m.body} | ${duongThongBao(m)}`);
    assert(!tinCua(`gv:van_hanh:${b.id}:*`).length, 'BPXL chưa đọc');
  }));

  /* ------------------------------------------------------------------ c12 SĐT tài khoản một luật */
  const accounts: any = await import('../platform/accounts.ts');
  const ma = (fn: () => void): number => { try { fn(); return 200; } catch (e: any) { return e.status ?? 500; } };
  check('D25c-12 · c12: SĐT tài khoản một luật 8–15 chữ số ở đăng ký, Quản trị tạo, Quản trị sửa, tự sửa hồ sơ; số cũ gửi lại nguyên thì cho qua', thu(() => {
    let n = 0;
    const duong: Record<string, (s: string) => void> = {
      'đăng ký': (s) => accounts.kiemDangKy({ email: `d25c.dk${++n}${accounts.EMAIL_SUFFIX}`, password: 'matkhau-d25c', fullName: 'Người Thử', phone: s, branches: ['MB'] }),
      'Quản trị tạo': (s) => accounts.createAccount(P.admin, { email: `d25c.${++n}${accounts.EMAIL_SUFFIX}`, password: 'matkhau-d25c', fullName: 'Người Thử', phone: s, roles: [{ role: 'teacher', branches: ['MB'] }] }),
      'Quản trị sửa': (s) => accounts.adminUpdateAccount(P.admin, C, { phone: s }),
      'tự sửa': (s) => accounts.updateProfile(p(B), { phone: s }),
    };
    const so: [string, number][] = [['1234567', 400], ['12345678', 200], ['+84 912 345 678', 200], ['123456789012345', 200], ['1234567890123456', 400], ['0912 abc 345', 400], ['', 200]];
    nhu(Object.entries(duong).map(([ten, f]) => [ten, ...so.map(([s]) => ma(() => f(s)))]), Object.keys(duong).map((ten) => [ten, ...so.map(([, m]) => m)]), 'mã trả về');
    chay('UPDATE users SET phone = ? WHERE id = ?', 'số cũ', B);
    nhu(ma(() => accounts.updateProfile(p(B), { phone: 'số cũ', fullName: 'Người Thử' })), 200, 'số cũ gửi lại');
  }));
  check('D25c-12b · c12: lỗi ngay ở ô SĐT tài khoản cùng luật máy chủ; số đang lưu gửi lại nguyên thì không báo', () => {
    nhu(['', '12345678', '+84 912 345 678', '1234567', '0912 abc 345'].map((s) => !!d.loiSdtTaiKhoan(s)), [false, false, false, true, true], 'báo lỗi');
    nhu([!!d.loiSdtTaiKhoan('số cũ', 'số cũ'), !!d.loiSdtTaiKhoan('số khác', 'số cũ')], [false, true], 'số cũ');
  });

  /* ------------------------------------------------------------------ c6 "Việc tiếp ›" · c10 dòng Công việc */
  check('D25c-6 · c6: đang ở dòng cuối đang hiện → dòng kế phía sau dù còn ẩn sau "Xem thêm"; hết nhóm mới vòng lên', () => {
    const ds = ['a', 'b', 'c', 'x', 'd'].map((key) => ({ key, nhom: key === 'x' ? 'khac' : 'cham', mine: true }));
    const ke = (tai: string, hien: string, xong = '') => d.viecTiepTheo(ds, tai, (x: any) => !xong.includes(x.key), (x: any) => hien.includes(x.key))?.key ?? null;
    nhu([ke('b', 'ab'), ke('a', 'ac'), ke('d', 'ab'), ke('d', 'b', 'a'), ke('b', 'ab', 'acd')], ['c', 'c', 'a', 'b', null], 'việc tiếp');
  });
  check('D25c-10 · c10: "vào W3 SEP, W4 SEP" nhận đủ các tuần, không cắt mã tuần đầu', () => {
    const nguon = fs.readFileSync('web/src/modules/congViec/DanhSachViec.tsx', 'utf8');
    const m = /const vao = \/(.+)\/\.exec\(x\);/.exec(nguon);
    assert(m, 'không thấy biểu thức "vào {tuần}"');
    nhu(['vào W4 SEP', 'vào W3 SEP, W4 SEP', 'vào W5 DEC, W1 JAN 2027', 'vào lớp'].map((x) => new RegExp(m![1]).exec(x)?.[1] ?? null), ['W4 SEP', 'W3 SEP, W4 SEP', 'W5 DEC, W1 JAN 2027', null], 'các tuần');
  });
}
