/**
 * Đợt 32d (N464, chủ SP 25/12): GV cũ thôi giữ ô nào của lớp thì luôn có tin ở chuông. Ô đã có việc Bàn giao giao cho chính người đó thì tin "Việc mới" là đủ.
 * Mỗi ca chạy trong một giao dịch rồi trả lại; ca tốc độ đo lượt mạng ở prDot21a (GG-10), số câu ở đây.
 */
export async function runPrDot32dTests(t: { check: any; assert: any; conn: any; P: any; TODAY: string; addDays: (d: string, n: number) => string }) {
  const { check, assert, conn, P, TODAY, addDays } = t;
  const { xoaNho, soCauSql }: any = await import('../platform/nguCanhRequest.ts');
  const intake: any = await import('../classes/intake.ts');
  const week: any = await import('../platform/week.ts');
  const accounts: any = await import('../platform/accounts.ts');
  const pc: any = await import('../classes/phanCongGv.ts');
  const { loadPrincipal, can }: any = await import('../permissions.ts');
  const { classOverview }: any = await import('../classes/classes.ts');
  const { thongBaoCua }: any = await import('../platform/thongBao.ts');
  const { PERMISSIONS, maTuan, duongThongBao }: any = await import('../../../shared/domain/index.ts');
  const { dongTinChuong, cauDong }: any = await import('../../../shared/domain/cauTin.ts');
  const { TRAN_GHI_LO }: any = await import('./tocDoDuong.ts');
  const { napTuDienEn }: any = await import('../../../shared/i18n/tuDien.ts');
  const { dichMau }: any = await import('../../../shared/i18n/index.ts');
  console.log('\nĐỢT 32d — N464: GV cũ luôn có tin khi đổi GV của lớp');

  const bang = (a: unknown, b: unknown, ten: string) => assert(JSON.stringify(a) === JSON.stringify(b), `${ten}: ${JSON.stringify(a)} ≠ ${JSON.stringify(b)}`);
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const chay = (sql: string, ...a: unknown[]) => conn.prepare(sql).run(...a);
  const thu = <T>(fn: () => T): T => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); return fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const MB = all(`SELECT id FROM branches WHERE code = 'MB'`)[0].id as number;
  const QL = P.mbManager, NOW = new Date().toISOString(), T2 = week.mondayOf(TODAY) as string, start = addDays(T2, -28);
  let so = 0;
  const nguoi = () => accounts.createAccount(P.admin, { email: `d32d.${++so}${accounts.EMAIL_SUFFIX}`, password: 'matkhau-d32d', fullName: `Thử D32D ${so}`, roles: [{ role: 'teacher', branches: ['MB'] }] }).userId as number;
  const ten = (u: number) => all('SELECT full_name n FROM users WHERE id = ?', u)[0].n as string;
  const lop = (code: string, o: Record<string, number>) => {
    const id = intake.createClass(P.admin, { code, branchId: MB, kind: 'FT', isFastTrack: true, route: 'LT1', startDate: start, startPeriodId: week.ensurePeriod(start).id }).id as number;
    for (const [k, u] of Object.entries(o)) chay(`INSERT INTO teacher_assignments (user_id, class_id, skill, is_core, effective_from, status, created_at) VALUES (?,?,?,?,'2026-01-01','active',?)`, u, id, k === 'gvcn' ? null : k, k === 'gvcn' ? 1 : 0, NOW);
    return id;
  };
  /** A: GVCN, L, S · C: R · D: W1, W2. B, E chưa dạy lớp. */
  const dung = (code = 'MB D32D-X', cu?: { A: number; C: number; D: number }, coHv = true) => {
    const A = cu?.A ?? nguoi(), C = cu?.C ?? nguoi(), D = cu?.D ?? nguoi();
    const X = lop(code, { gvcn: A, listening: A, reading: C, writing1: D, writing2: D, speaking: A });
    if (coHv) {
      const sid = Number(chay(`INSERT INTO students (student_code, full_name, normalized_name, branch_id, status, created_at) VALUES (?,?,?,?, 'active', ?)`, `PISA-D32D-${++so}`, `Thử D32D HV ${so}`, `thu d32d hv ${so}`, MB, NOW).lastInsertRowid);
      chay(`INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?,?, 'active', ?, ?)`, sid, X, start, NOW);
    }
    xoaNho();
    return { A, C, D, X };
  };
  /** Bức tranh gửi lên: ô nào có trong `o` thì đổi người, null = Chưa có. */
  const slots = (l: number, o: Record<string, number | null>) => {
    const ra = all(`SELECT user_id, skill, is_core FROM teacher_assignments WHERE class_id = ? AND status = 'active'`, l).filter((r) => !((r.is_core ? 'gvcn' : r.skill) in o)).map((r) => ({ userId: r.user_id, skill: r.skill, isCore: r.is_core === 1 }));
    for (const [k, u] of Object.entries(o)) if (u !== null) ra.push({ userId: u, skill: k === 'gvcn' ? null : k, isCore: k === 'gvcn' });
    return ra;
  };
  /** `giao`: ô "Tạo việc bàn giao" của từng ô đổi (true / false cho cả lớp). */
  const luu = (l: number, o: Record<string, number | null>, giao: boolean | Record<string, boolean> = false, hieuLuc?: unknown, ai = QL) => {
    xoaNho();
    const r = pc.luuPhanCong(ai, { ...(hieuLuc ? { hieuLuc } : {}), lop: [{ classId: l, slots: slots(l, o), banGiao: Object.fromEntries(Object.keys(o).map((k) => [k, typeof giao === 'boolean' ? giao : !!giao[k]])) }] });
    xoaNho();
    return r.lo as number;
  };
  const hoanTac = (o: { lo?: number; dao?: number }) => { xoaNho(); pc.hoanTacLuu(QL, o); xoaNho(); };
  const tin = (u: number) => all(`SELECT title, body FROM notifications WHERE user_id = ? AND kind = 'thoi_day' ORDER BY id`, u).map((r) => (r.body === null ? [r.title] : [r.title, r.body]));
  const tinViec = (u: number) => all(`SELECT 1 FROM notifications WHERE user_id = ? AND dedup_key GLOB 'doi-gv:*'`, u).length;
  const tinNhan = (u: number) => all(`SELECT title FROM notifications WHERE user_id = ? AND kind = 'phan_cong_moi'`, u).length;
  const docHet = (u: number) => chay('UPDATE notifications SET read_at = ? WHERE user_id = ? AND read_at IS NULL', NOW, u);
  const tuan = (n: number) => { const ngay = addDays(T2, 7 * n); return { ngay, ma: maTuan(ngay).ma as string, hl: { loai: 'tuan', tuanId: week.ensurePeriod(ngay).id } }; };
  const cho = (l: number) => all(`SELECT id FROM doi_phan_cong WHERE class_id = ? AND trang_thai = 'cho' ORDER BY id`, l).map((d) => d.id as number);
  const loi = (fn: () => unknown): number | null => { xoaNho(); try { fn(); return null; } catch (e: any) { return e.status ?? -1; } finally { xoaNho(); } };
  /** Bấm tin: có đường dẫn thì mở được Hồ sơ lớp ở ngày `ngay`; không thì web không cho bấm. */
  const bamDuoc = (u: number, l: number, ngay = TODAY) => {
    for (const n of all(`SELECT * FROM notifications WHERE user_id = ? AND kind = 'thoi_day'`, u)) {
      const duong = duongThongBao({ ...n, student_id: null, attempt_id: null });
      assert(duong === n.duong && (duong === null || duong === `/hoc-vien/lop/${l}`), `đường dẫn: ${duong}`);
      if (duong) { xoaNho(); assert(can(loadPrincipal(u), PERMISSIONS.ATTEMPT_VIEW, { classId: l, date: ngay }), `${n.title}: mở lớp bị 403`); }
      if (duong && ngay === TODAY) bang(loi(() => classOverview(loadPrincipal(u), l)), null, `${n.title}: mở Hồ sơ lớp`);
    }
    return all(`SELECT duong FROM notifications WHERE user_id = ? AND kind = 'thoi_day' ORDER BY id`, u).map((n) => n.duong !== null);
  };

  check('D32d-1 · bỏ ô tích: GV cũ có một tin "Bạn thôi", ghi GV mới, bấm mở được lớp; người đang thao tác, GV mới không có tin thôi; Hoàn tác thì gỡ', () => thu(() => {
    const { C, X } = dung(), B = nguoi();
    const lo = luu(X, { reading: B });
    bang([tin(C), tin(B), tinViec(C), tinNhan(B)], [[['Bạn thôi MB D32D-X · R', `GV mới: ${ten(B)}`]], [], 0, 1], 'tin');
    bang(bamDuoc(C, X), [true], 'đường dẫn');
    const n = all(`SELECT cua_ban c, loai, boi FROM notifications WHERE user_id = ? AND kind = 'thoi_day'`, C)[0];
    bang([n.c, n.loai], [0, 'khac'], 'nhóm để biết');
    hoanTac({ lo });
    bang([tin(C), tinNhan(B)], [[], 0], 'Hoàn tác');
  }));

  check('D32d-2 · Bàn giao đủ ô: chỉ tin việc; hai ô mà một ô có Bàn giao: tin thôi chỉ ghi ô còn lại; lớp không còn HV phải góp ý (việc không hiện, không có tin việc) thì vẫn có tin thôi', () => thu(() => {
    const { C, D, X } = dung(), B = nguoi(), E = nguoi();
    luu(X, { reading: B }, true);
    bang([tin(C), tinViec(C)], [[], 1], 'đủ ô');
    luu(X, { writing1: E, writing2: B }, { writing1: true });
    bang([tin(D), tinViec(D)], [[['Bạn thôi MB D32D-X · W2', `GV mới: ${ten(B)}`]], 1], 'một ô');
    const y = dung('MB D32D-Y', undefined, false);
    luu(y.X, { reading: B }, true);
    bang([tin(y.C).length, tinViec(y.C)], [1, 0], 'lớp không có HV');
  }));

  check('D32d-3 · đổi thành Chưa có: có tin, không dòng phụ; còn dạy ô khác thì mở lớp, hết ô thì tin không bấm được (lớp trả 403)', () => thu(() => {
    const { C, D, X } = dung(), B = nguoi();
    luu(X, { reading: null, writing1: null });
    bang([tin(C), tin(D)], [[['Bạn thôi MB D32D-X · R']], [['Bạn thôi MB D32D-X · W1']]], 'Chưa có');
    bang([bamDuoc(C, X), bamDuoc(D, X)], [[false], [true]], 'đường dẫn');
    bang(loi(() => classOverview(loadPrincipal(C), X)), 403, 'tiền đề: C không còn xem lớp');
    luu(X, { writing2: B });
    bang(tin(D), [['Bạn thôi MB D32D-X · W1, W2', `GV mới: ${ten(B)} (W2)`]], 'thôi thêm ô trong ngày: một tin đủ ô');
    luu(X, { reading: B });
    bang([tin(C), bamDuoc(C, X)], [[['Bạn thôi MB D32D-X · R', `GV mới: ${ten(B)}`]], [false]], 'ô trống có người nhận: sửa dòng phụ');
  }));

  check('D32d-4 · A → B → C trong ngày: B hết tin nhận, có tin thôi, A thấy GV mới là C; Hoàn tác từng bước trả đúng tin, kể cả khi B đã đọc', () => thu(() => {
    const { C: A, X } = dung(), B = nguoi(), C = nguoi();
    const l1 = luu(X, { reading: B }), l2 = luu(X, { reading: C });
    bang([tin(A), tin(B), tinNhan(B), tinNhan(C)], [[['Bạn thôi MB D32D-X · R', `GV mới: ${ten(C)}`]], [['Bạn thôi MB D32D-X · R', `GV mới: ${ten(C)}`]], 0, 1], 'sau B → C');
    bang([bamDuoc(A, X), bamDuoc(B, X)], [[true], [true]], 'đường dẫn');
    hoanTac({ lo: l2 });
    bang([tin(A), tin(B), tinNhan(B), tinNhan(C)], [[['Bạn thôi MB D32D-X · R', `GV mới: ${ten(B)}`]], [], 1, 0], 'Hoàn tác B → C');
    const l3 = luu(X, { reading: C });
    docHet(B); docHet(A);
    hoanTac({ lo: l3 });
    bang([tin(B).length, tin(A).length, tinNhan(B)], [1, 1, 1], 'đã đọc thì giữ, Hoàn tác không bị chặn');
    hoanTac({ lo: l1 });
    bang([tin(A).length, tinNhan(B)], [1, 0], 'Hoàn tác A → B');
  }));

  check('D32d-5 · A → B → A trong ngày: A không còn tin thôi, B có; đổi lại A → B thì A có lại đúng một tin', () => thu(() => {
    const { C: A, X } = dung(), B = nguoi();
    luu(X, { reading: B }); luu(X, { reading: A });
    bang([tin(A), tin(B)], [[], [['Bạn thôi MB D32D-X · R', `GV mới: ${ten(A)}`]]], 'đổi về');
    luu(X, { reading: B });
    bang([tin(A), tin(B)], [[['Bạn thôi MB D32D-X · R', `GV mới: ${ten(B)}`]], []], 'đổi lại');
  }));

  check('D32d-6 · hẹn tuần: "Sắp thôi" kèm mã tuần; đổi mốc, bị thay A → C, huỷ, Hoàn tác huỷ thì tin theo đúng lịch; đã đọc thì giữ', () => thu(() => {
    const { C: A, X } = dung(), B = nguoi(), C = nguoi(), [t2, t3] = [tuan(2), tuan(3)];
    luu(X, { reading: B }, false, t2.hl);
    bang([tin(A), bamDuoc(A, X)], [[[`Sắp thôi MB D32D-X · R từ ${t2.ma}`, `GV mới: ${ten(B)}`]], [true]], 'hẹn');
    xoaNho(); const m = pc.doiMocCho(QL, cho(X), t3.hl);
    bang(tin(A), [[`Sắp thôi MB D32D-X · R từ ${t3.ma}`, `GV mới: ${ten(B)}`]], 'đổi mốc');
    hoanTac({ dao: m.dao });
    bang(tin(A), [[`Sắp thôi MB D32D-X · R từ ${t2.ma}`, `GV mới: ${ten(B)}`]], 'Hoàn tác đổi mốc');
    const l2 = luu(X, { reading: C }, false, t2.hl);
    bang([tin(A), tin(B)], [[[`Sắp thôi MB D32D-X · R từ ${t2.ma}`, `GV mới: ${ten(C)}`]], []], 'lịch bị thay: B chưa từng dạy nên không có tin thôi');
    hoanTac({ lo: l2 });
    bang(tin(A), [[`Sắp thôi MB D32D-X · R từ ${t2.ma}`, `GV mới: ${ten(B)}`]], 'Hoàn tác lần thay');
    xoaNho(); const h = pc.huyCho(QL, cho(X));
    bang(tin(A), [], 'huỷ lịch');
    hoanTac({ dao: h.dao });
    bang(tin(A).length, 1, 'Hoàn tác huỷ');
    docHet(A); xoaNho(); pc.huyCho(QL, cho(X));
    bang(tin(A).length, 1, 'đã đọc thì giữ');
  }));

  check('D32d-7 · hẹn tuần có Bàn giao: chỉ tin việc; hẹn thành Chưa có mà hết ô: tin không đường dẫn ngay từ đầu (tới hạn sẽ không mở được lớp)', () => thu(() => {
    const { C, D, X } = dung(), B = nguoi(), t2 = tuan(2);
    luu(X, { reading: B }, true, t2.hl);
    bang([tin(C), tinViec(C)], [[], 1], 'có Bàn giao');
    luu(X, { writing1: null, writing2: null }, false, t2.hl);
    bang([tin(D).length, bamDuoc(D, X)], [1, [false]], 'Chưa có');
  }));

  check('D32d-8 · lịch tới hạn được áp: vẫn đúng một tin, bấm mở được lớp; Đổi mốc sang hôm nay: tin thành "Bạn thôi"', () => thu(() => {
    const { C: A, D, X } = dung(), B = nguoi(), t1 = tuan(1);
    luu(X, { reading: B }, false, t1.hl);
    const truoc = all(`SELECT id, title FROM notifications WHERE user_id = ? AND kind = 'thoi_day'`, A);
    xoaNho(); const kq = pc.apDoiDenHan(t1.ngay); xoaNho();
    assert(kq.daAp >= 1 && cho(X).length === 0, `chưa áp: ${JSON.stringify(kq)}`);
    bang(all(`SELECT id, title FROM notifications WHERE user_id = ? AND kind = 'thoi_day'`, A), truoc, 'không gửi lại');
    bang(bamDuoc(A, X, t1.ngay), [true], 'đường dẫn lúc đã áp');
    luu(X, { writing1: B, writing2: B }, false, tuan(2).hl);
    xoaNho(); pc.doiMocCho(QL, cho(X), { loai: 'hom-nay' });
    bang([tin(D).length, tin(D)[0][0].startsWith('Bạn thôi MB D32D-X · ')], [1, true], 'áp hôm nay');
  }));

  check('D32d-9 · GVCN tự nhường ô: không có tin cho mình, kể cả khi Head đổi ô khác sau đó; người đã nghỉ không có tin', () => thu(() => {
    const { A, C, D, X } = dung(), B = nguoi(), E = nguoi();
    luu(X, { listening: B }, false, undefined, loadPrincipal(A));
    bang(tin(A), [], 'tự nhường');
    chay(`UPDATE users SET status = 'inactive' WHERE id = ?`, C);
    luu(X, { reading: E });
    bang([tin(C), tin(A)], [[], []], 'đã nghỉ');
    chay(`UPDATE user_roles SET status = 'ended' WHERE user_id = ?`, D);
    luu(X, { writing1: E, writing2: E });
    bang(tin(D), [], 'hết vai');
  }));

  check('D32d-10 · nhiều lớp một lần lưu: mỗi lớp một tin; Hoàn tác gỡ hết; lớp khác không bị động', () => thu(() => {
    const x = dung('MB D32D-X'), y = dung('MB D32D-Y', x), z = dung('MB D32D-Z', x), B = nguoi();
    luu(z.X, { reading: B });
    xoaNho(); const r = pc.luuPhanCong(QL, { lop: [x, y].map((l) => ({ classId: l.X, slots: slots(l.X, { reading: B }), banGiao: { reading: false } })) }); xoaNho();
    bang(tin(x.C).map((n) => n[0]).sort(), ['Bạn thôi MB D32D-X · R', 'Bạn thôi MB D32D-Y · R', 'Bạn thôi MB D32D-Z · R'], 'ba lớp');
    hoanTac({ lo: r.lo });
    bang(tin(x.C).map((n) => n[0]), ['Bạn thôi MB D32D-Z · R'], 'Hoàn tác');
  }));

  check('D32d-11 · tin ngày cũ không gửi lại, không gỡ khi lớp đổi tiếp hôm sau; Hoàn tác lần lưu hôm qua thì gỡ', () => thu(() => {
    const { C, X } = dung(), B = nguoi(), E = nguoi(), qua = addDays(TODAY, -1);
    const lo = luu(X, { reading: B });
    const lui = (k: string) => k.replace(`:${TODAY}:`, `:${qua}:`);
    chay('UPDATE doi_phan_cong SET hieu_luc = ? WHERE class_id = ?', qua, X);
    const g = all(`SELECT id, du_lieu FROM ghi_dao WHERE loai = 'phan_cong.luu' AND doi_tuong_id = ?`, lo)[0];
    chay('UPDATE ghi_dao SET du_lieu = ? WHERE id = ?', g.du_lieu.replaceAll(`"hieu_luc":"${TODAY}"`, `"hieu_luc":"${qua}"`), g.id);
    for (const n of all(`SELECT id, dedup_key k FROM notifications WHERE user_id = ? AND kind = 'thoi_day'`, C)) chay('UPDATE notifications SET dedup_key = ? WHERE id = ?', lui(n.k), n.id);
    const s = luu(X, { listening: E });
    bang(tin(C).length, 1, 'hôm sau đổi ô khác');
    chay(`DELETE FROM notifications WHERE user_id = ? AND kind = 'thoi_day'`, C);
    const s2 = luu(X, { writing1: E });
    bang(tin(C), [], 'không gửi lại tin ngày cũ');
    hoanTac({ lo: s2 }); hoanTac({ lo: s });
    chay(`INSERT INTO notifications (user_id, kind, title, dedup_key, created_at) VALUES (?, 'thoi_day', 'cũ', ?, ?)`, C, `thoi_day:${X}:${qua}:reading`, NOW);
    hoanTac({ lo });
    bang(tin(C), [], 'Hoàn tác lần lưu hôm qua');
  }));

  check('D32d-12 · chuông vẽ tin thôi: câu, người đổi, dòng "GV mới"; bản tiếng Anh khớp mẫu', () => thu(() => {
    const { C, X } = dung(), B = nguoi();
    luu(X, { reading: B }); xoaNho();
    const n = thongBaoCua(C).filter((x: any) => x.kind === 'thoi_day');
    const d = dongTinChuong(n)[0], c = cauDong(d, TODAY, '09:00');
    bang([n.length, c.dau.map((x: any) => x.chu).join(''), c.loiNhan], [1, 'Bạn thôi MB D32D-X · R', `GV mới: ${ten(B)}`], 'câu');
    napTuDienEn();
    bang(['Bạn thôi MB FT 1 · L, R', 'Sắp thôi MB FT 1 · GVCN từ W2 JAN', 'GV mới: An'].map((x) => dichMau('en', x)),
      ['You no longer teach MB FT 1 · L, R', 'You stop teaching MB FT 1 · Core teacher from W2 JAN', 'New teacher: An'], 'tiếng Anh');
  }));

  check('D32d-13 · lưu 8 lớp: thêm một câu đọc và một câu gửi, không theo số lớp; Hoàn tác trong trần', () => thu(() => {
    const x = dung('MB D32D-1'), ds = [x, ...[2, 3, 4, 5, 6, 7, 8].map((i) => dung(`MB D32D-${i}`, x))], B = nguoi();
    const vao = ds.map((l) => ({ classId: l.X, slots: slots(l.X, { reading: B }), banGiao: { reading: false } }));
    xoaNho();
    let a = soCauSql();
    const { lo } = pc.luuPhanCong(QL, { lop: vao });
    const n = soCauSql() - a;
    bang(tin(x.C).length, 8, 'tám tin');
    a = soCauSql(); pc.hoanTacLuu(QL, { lo });
    const n2 = soCauSql() - a;
    bang(tin(x.C).length, 0, 'gỡ cả tám');
    console.log(`    (đo: lưu 8 lớp bỏ tích = ${n} câu · Hoàn tác = ${n2} câu)`);
    assert(n <= TRAN_GHI_LO.luuPhanCong8Lop && n2 <= TRAN_GHI_LO.hoanTacPhanCong8Lop, `${n} / ${n2}`);
  }));
}
