/**
 * Đợt 55a (N522 ②, ⑤, ⑪, chủ SP 27/12): HV hết SOS rồi SOS lại ghi "Tái diễn SOS" · người kiêm Head và CX thấy việc học thuật ở Công việc › Tất cả ·
 * chấm bù Final khi HV đã học tiếp chỉ ghi điểm. Mọi ca ghi chạy trong giao dịch cuộn lại.
 */
import { readFileSync } from 'node:fs';

export async function runPrDot55aTests(t: { check: any; assert: any; conn: any; P: any; TODAY: string; addDays: (d: string, n: number) => string; classId: (c: string) => number }) {
  const { check, assert, conn, P, TODAY, addDays } = t;
  console.log('\nĐợt 55a · N522: Tái diễn SOS, kiêm Head và CX, chấm bù Final');
  const d: any = await import('../../../shared/domain/index.ts');
  const i18n: any = await import('../../../shared/i18n/index.ts');
  const doc = (x: string) => readFileSync(x, 'utf8');
  /** Hai danh sách dài thì chỉ in phần lệch. */
  const lech = (a: unknown, b: unknown) => (Array.isArray(a) && Array.isArray(b) ? `thừa ${JSON.stringify(a.filter((x) => !b.includes(x)).slice(0, 4))} · thiếu ${JSON.stringify(b.filter((x) => !a.includes(x)).slice(0, 4))} · ` : '');
  const bang = (a: unknown, b: unknown, ten: string) => assert(JSON.stringify(a) === JSON.stringify(b), `${ten}: ${lech(a, b)}${JSON.stringify(a).slice(0, 300)} ≠ ${JSON.stringify(b).slice(0, 300)}`);

  // ------------------------------------------------------------------ Việc 1: Tái diễn SOS
  const mt = (id: number, sosLevel: number | null, them = {}) => ({ id, kind: 'mock', status: 'done', sosLevel, truot: ['listening', 'reading'], ...them });
  /** Cột "So với đợt trước" của từng đợt, cũ trước. */
  const cot = (...tl: any[]) => { const ds = d.dotSosCua(tl); return ds.map((x: any, i: number) => d.soDotSos(ds[i - 1] ?? null, x).loai); };
  check('Đ55a-1a · SOS, rồi một MT đủ điểm không SOS, rồi SOS lại → Tái diễn SOS, không so với đợt cũ; đợt kế tiếp lại so như thường', () => {
    bang(cot(mt(1, 2), mt(2, 0), mt(3, 1)), ['dau', 'tai-dien'], 'SOS2, không, SOS1');
    bang(cot(mt(1, 1), mt(2, 0), mt(3, 3, { thieu: ['speaking'], tam: true })), ['dau', 'tai-dien'], 'SOS lại khi MT mới còn thiếu điểm');
    bang(cot(mt(1, 2), mt(2, 0), mt(3, 1), mt(4, 2)), ['dau', 'tai-dien', 'nang-hon'], 'đợt sau tái diễn');
    const ds = d.dotSosCua([mt(1, 2), mt(2, 0), mt(3, 1)]);
    bang(d.soDotSos(ds[0], ds[1]), { loai: 'tai-dien', phu: null }, 'không kèm số so sánh');
  });
  check('Đ55a-1b · MT còn thiếu điểm, MT huỷ, Đầu vào, MT chưa kết luận không tính là đã hết SOS → so như trước', () => {
    for (const [ten, giua] of [['còn thiếu điểm', mt(2, 0, { thieu: ['speaking'] })], ['kết quả tạm', mt(2, 0, { tam: true })], ['đã huỷ', mt(2, 0, { status: 'cancelled' })], ['Đầu vào', mt(2, 0, { kind: 'mt0' })], ['chưa kết luận', mt(2, null)]] as const)
      bang(cot(mt(1, 2), giua, mt(3, 1)), ['dau', 'tien-bo'], ten);
    bang(cot(mt(1, 2), mt(3, 1)), ['dau', 'tien-bo'], 'liền nhau');
    bang(cot(mt(1, 0), mt(2, 1)), ['dau'], 'chưa từng SOS');
  });
  check('Đ55a-1c · nhãn dùng chung có bản tiếng Anh; máy chủ gửi cờ kết quả tạm của từng MT; bảng SOS đọc qua hàm chung', () => {
    assert(d.NHAN_SO_SOS['tai-dien'] === 'Tái diễn SOS', d.NHAN_SO_SOS['tai-dien']);
    assert(i18n.EN?.['Tái diễn SOS'] ?? /'Tái diễn SOS':/.test(doc('shared/i18n/en/dot55a.ts')), 'thiếu bản Anh');
    assert(/result\.provisional \? \{ tam: true/.test(doc('server/src/classes/classes.ts')), 'roster chưa gửi `tam`');
    assert(/\.sos-vach\.tai-dien/.test(doc('web/src/index.css')), 'vạch đợt cũ chưa có màu');
  });

  // ------------------------------------------------------------------ Việc 3: người kiêm Head và CX
  const { chayTrongRequest, soCauSql, xoaNho }: any = await import('../platform/nguCanhRequest.ts');
  const { loadPrincipal }: any = await import('../permissions.ts');
  const accounts: any = await import('../platform/accounts.ts');
  const { myWork }: any = await import('../worklist/mywork.ts');
  const { viecTheoEmCuaLop }: any = await import('../classes/viecTheoEm.ts');
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const thu = (fn: () => void) => () => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const doc1 = <T = any>(fn: () => T): T => { xoaNho(); const x = fn(); xoaNho(); return x; };
  let seq = 0;
  const nguoi = (...roles: [string, string[]][]): any => {
    seq += 1;
    const id = accounts.createAccount(P.admin, { email: `dot55a.${seq}${accounts.EMAIL_SUFFIX}`, password: 'matkhau-dot55a', fullName: `Thu D55a ${seq}`, roles: roles.map(([role, branches]) => ({ role, branches })) }).userId as number;
    return doc1(() => loadPrincipal(id));
  };
  const tatCa = (p: any): any[] => doc1(() => myWork(p, { nguoi: 'tat-ca', tachCuaToi: true }).items);
  const gon = (ds: any[]) => ds.map((i) => [i.key, i.ownerId, !!i.mine, !!i.lamThay, i.due, i.urgency].join('|')).sort();
  const MB = all("SELECT id FROM branches WHERE code = 'MB'")[0].id as number;

  for (const [vai, ten] of [['manager', 'Head'], ['branch_director', 'GĐCN']]) check(`Đ55a-3a · kiêm ${ten} MB và CX toàn hệ thống: Tất cả hiện đúng các việc học thuật ${ten} MB thường thấy, chi nhánh khác vẫn không`, thu(() => {
    const kiem = nguoi([vai, ['MB']], ['cx', []]), head = nguoi([vai, ['MB']]);
    const a = tatCa(kiem), b = tatCa(head), ht = (ds: any[]) => ds.filter((i) => d.laViecHocThuat(i));
    assert(ht(b).some((i) => i.group === 'score') && ht(b).some((i) => i.group !== 'score'), `dựng: ${ten} MB phải có bài chấm và Case`);
    bang(gon(ht(a)), gon(ht(b)), 'việc học thuật');
    assert(a.some((i) => i.cn !== null && i.cn !== MB), 'dựng: CX toàn hệ thống phải thấy việc chi nhánh khác');
    const coHead = new Set(b.map((i) => i.key)), sot = [...coHead].filter((k) => !a.some((i) => i.key === k));
    assert(!sot.length, `${ten} thường thấy mà người kiêm không thấy: ${sot.slice(0, 4).join(', ')}`);
  }));
  check('Đ55a-3b · CX không kiêm Head, GĐCN (CX thuần, GV kiêm CX): Tất cả vẫn không có việc học thuật của người khác', thu(() => {
    for (const vai of [[['cx', []]], [['cx', []], ['teacher', ['MB']]]] as [string, string[]][][])
      bang(tatCa(nguoi(...vai)).filter((i) => !i.mine && d.laViecHocThuat(i)).map((i) => i.key), [], vai.map((v) => v[0]).join('+'));
  }));
  for (const [vai, ten] of [['manager', 'Head'], ['branch_director', 'GĐCN']]) check(`Đ55a-3c · Hồ sơ Lớp của người kiêm: số quá hạn, cột Công việc, việc theo HV và số câu SQL như ${ten} thường`, thu(() => {
    const kiem = nguoi([vai, ['MB']], ['cx', []]), head = nguoi([vai, ['MB']]);
    let coSo = 0;
    for (const { id } of all("SELECT id FROM classes WHERE branch_id = ? AND status = 'active' ORDER BY id", MB)) {
      const a = doc1(() => viecTheoEmCuaLop(kiem, id)), b = doc1(() => viecTheoEmCuaLop(head, id));
      if (b.soQuaHanLop) coSo += 1;
      bang(a.soQuaHanLop, b.soQuaHanLop, `lớp ${id} số quá hạn`);
      bang(gon(a.cot ?? []), gon(b.cot ?? []), `lớp ${id} cột việc`);
      bang(Object.keys(a.theoEm), Object.keys(b.theoEm), `lớp ${id} theo HV`);
    }
    const cau = (p: any, id: number) => chayTrongRequest('GET', () => { const n = soCauSql(); viecTheoEmCuaLop(p, id); return soCauSql() - n; });
    const lop = all("SELECT id FROM classes WHERE branch_id = ? AND status = 'active' ORDER BY id", MB).map((x) => x.id as number);
    const hon = lop.map((id) => [id, cau(kiem, id), cau(head, id)]).filter(([, k, h]) => k > h);
    assert(!hon.length, `người kiêm đọc nhiều câu hơn ${ten} thường [lớp, kiêm, thường]: ${JSON.stringify(hon.slice(0, 4))}`);
    assert(coSo > 0, 'dựng: phải có lớp có việc quá hạn');
  }));

  // ------------------------------------------------------------------ Việc 4: chấm bù Final khi HV đã học tiếp
  const intake: any = await import('../classes/intake.ts');
  const regular: any = await import('../normal/regular.ts');
  const lenh: any = await import('../classes/lenhChuyen.ts');
  const week: any = await import('../platform/week.ts');
  const { getConfig, setConfig }: any = await import('../demoConfig.ts');
  const T2 = d.tuanChonDuoc(TODAY)[0] as string, NOW = new Date().toISOString();
  const pid = (w: string) => week.ensurePeriod(w).id as number;
  const them = (sql: string, ...a: unknown[]) => Number(conn.prepare(sql).run(...a).lastInsertRowid);
  const lop = (kind: string, tuan: number) => {
    seq += 1; const bat = d.mondayOfDate(addDays(TODAY, -7 * (tuan - 1)));
    return intake.createClass(P.admin, { code: `MB-D55A${seq}`, branchId: MB, kind, isFastTrack: false, route: null, startDate: bat, startPeriodId: pid(bat) }).id as number;
  };
  const luu = (a: number, diem: Record<string, number>) => { for (const [k, v] of Object.entries(diem)) { xoaNho(); regular.saveRegularScore(P.admin, a, k, { score: v, total: 25, lyDo: 'Phép kiểm' }); } xoaNho(); };
  /** HV lớp FOU có Final (thiếu môn cuối) và lệnh lên lớp BE; `chuyen`: đã sang lớp BE. */
  const dung = (chuyen: boolean) => {
    const cu = lop('FOU', 9), moi = lop('BE', 1);
    seq += 1;
    const sid = them(`INSERT INTO students (student_code, full_name, normalized_name, branch_id, status, created_at) VALUES (?,?,?,?, 'active', ?)`, `PISA-D55A-${seq}`, `Hoc vien D55A ${seq}`, `hoc vien d55a ${seq}`, MB, NOW);
    them(`INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?,?, 'active', ?, ?)`, sid, cu, TODAY, NOW);
    const cyc = them(`INSERT INTO learning_cycles (student_id, seq, route, programme_code, target_score, started_at, status, created_at) VALUES (?, 1, NULL, 'FOU', NULL, ?, 'active', ?)`, sid, TODAY, NOW);
    regular.planRegularTests(P.admin, cu, { studentIds: [sid], kinds: ['final'] });
    const a = all(`SELECT id FROM assessment_attempts WHERE student_id = ? AND kind = 'final' ORDER BY id DESC`, sid)[0].id as number;
    luu(a, { listening: 18, reading: 18, writing: 10 });
    lenh.raLenh(P.mbManager, { lopNguonId: cu, boiCanh: 'cuoi-khoa', tuanChung: null, dongs: [{ studentId: sid, huong: 'len_lop', toClassId: moi, tuan: T2 }] });
    if (chuyen) { const n = getConfig('demo_date'); setConfig('demo_date', T2); try { lenh.thiHanhLenhDenHan(T2); } finally { setConfig('demo_date', n); } }
    xoaNho();
    return { sid, cyc, cu, moi, a };
  };
  /** Một bài khác của HV thi tuần `lech` tuần sau Final; `cungKhoa`: cùng lộ trình với Final. */
  const baiSau = (x: { sid: number; cyc: number; moi: number; a: number }, o: { lech?: number; kind?: string; status?: string; cungKhoa?: boolean; diem?: boolean } = {}) => {
    const tuan = all('SELECT rp.week_start w FROM assessment_attempts a JOIN report_periods rp ON rp.id = a.planned_period_id WHERE a.id = ?', x.a)[0].w as string;
    const khac = all('SELECT id FROM learning_cycles WHERE student_id = ? AND id != ? ORDER BY id DESC', x.sid, x.cyc)[0]?.id
      ?? them(`INSERT INTO learning_cycles (student_id, seq, route, programme_code, target_score, started_at, status, created_at) VALUES (?, 2, NULL, 'BE', NULL, ?, 'closed', ?)`, x.sid, TODAY, NOW);
    const id = them(`INSERT INTO assessment_attempts (student_id, class_id, cycle_id, kind, attempt_no, planned_period_id, status, created_at) VALUES (?,?,?,?, 9, ?, ?, ?)`,
      x.sid, x.moi, o.cungKhoa ? x.cyc : khac, o.kind ?? 'progress', pid(addDays(tuan, 7 * (o.lech ?? 3))), o.status ?? 'planned', NOW);
    if (o.diem !== false) them(`INSERT INTO assessment_scores (attempt_id, skill, raw_score, raw_total, nhap_dau_ngay) VALUES (?, 'listening', 20, 25, ?)`, id, TODAY);
    xoaNho();
  };
  const heQua = (sid: number) => { xoaNho(); return JSON.stringify([
    all('SELECT id, status, owner_user_id FROM sos_cases WHERE student_id = ? ORDER BY id', sid),
    all('SELECT iv.id, iv.status, iv.nhom_bo_tro FROM case_interventions iv JOIN sos_cases c ON c.id = iv.case_id WHERE c.student_id = ? ORDER BY iv.id', sid),
    all('SELECT id, ty_le FROM mini_test WHERE student_id = ? ORDER BY id', sid), all('SELECT id, trang_thai FROM viec_bao_ph WHERE student_id = ? ORDER BY id', sid),
    all('SELECT id, status FROM sos_coordination_actions WHERE student_id = ? ORDER BY id', sid), all('SELECT m.id FROM case_milestones m JOIN sos_cases c ON c.id = m.case_id WHERE c.student_id = ? ORDER BY m.id', sid),
  ]); };
  const xong = (a: number) => all('SELECT status FROM assessment_attempts WHERE id = ?', a)[0].status === 'done' && all(`SELECT raw_score r FROM assessment_scores WHERE attempt_id = ? AND skill = 'speaking'`, a)[0]?.r === 9;

  check('Đ55a-4a · HV đã sang lớp kế và có điểm bài ở đó: lưu nốt điểm Final cũ chỉ ghi điểm, không Case, bổ trợ, việc PH; sửa tiếp cũng vậy', thu(() => {
    const x = dung(true); baiSau(x);
    const truoc = heQua(x.sid);
    luu(x.a, { speaking: 9 });
    assert(xong(x.a), 'điểm Final phải lưu, bài phải xong');
    assert(heQua(x.sid) === truoc, `lưu nốt: ${truoc} → ${heQua(x.sid)}`);
    luu(x.a, { writing: 5 });
    assert(heQua(x.sid) === truoc, 'sửa Final: hệ quả đổi');
  }));
  check('Đ55a-4b · chưa có điểm bài sau thì như trước: bài sau chưa có điểm, đã huỷ, thi sớm hơn, là MT0, hoặc bài khác loại cùng khoá', () => {
    for (const [ten, o] of [['không có bài sau', null], ['chưa có điểm', { diem: false }], ['đã huỷ', { status: 'cancelled' }], ['thi sớm hơn', { lech: -3 }], ['MT0', { kind: 'mt0' }], ['Progress thi bù cùng khoá', { cungKhoa: true }]] as const) thu(() => {
      const x = dung(true); if (o) baiSau(x, o);
      luu(x.a, { speaking: 9 });
      assert(all('SELECT id FROM mini_test WHERE student_id = ?', x.sid).length === 1, `${ten}: phải sinh bổ trợ, Mini Test như trước`);
    })();
  });
  check('Đ55a-4c · bổ trợ, Case đã sinh từ trước: có điểm bài sau rồi mới sửa Final lên đạt thì không đóng, không huỷ gì; chưa có bài sau thì tự huỷ như trước', () => {
    for (const coSau of [true, false]) thu(() => {
      const x = dung(false);
      luu(x.a, { speaking: 9 });
      assert(all('SELECT id FROM mini_test WHERE student_id = ?', x.sid).length === 1, 'dựng: phải có bổ trợ');
      if (coSau) baiSau(x);
      const truoc = heQua(x.sid);
      luu(x.a, { writing: 18, speaking: 18 });
      assert((heQua(x.sid) === truoc) === coSau, coSau ? `đã đóng thứ đang mở: ${truoc} → ${heQua(x.sid)}` : 'phải tự huỷ như trước');
    })();
  });
}
