/**
 * PHÉP KIỂM ĐỢT 24d — bảy lỗi máy chủ gom trong đêm (docs/superpowers/specs/2026-12-24-loi-gom-dem/ban-giao-dot-24d.md).
 *  Lỗi 1 (nhập điểm lượt chỉ có Tổng hợp) ở `prDot21a` GG-16 vì phải chạy cả hai cách ghi.
 */
export async function runPrDot24dTests(t: { check: any; checkAsync: any; assert: any; conn: any; P: any; TODAY: string; addDays: (d: string, n: number) => string }) {
  const { check, assert, conn, P, TODAY, addDays } = t;
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  const bang = (a: unknown, b: unknown, ten: string) => assert(JSON.stringify(a) === JSON.stringify(b), `${ten}: ${JSON.stringify(a)} ≠ ${JSON.stringify(b)}`);
  const get = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const chay = (sql: string, ...a: unknown[]) => conn.prepare(sql).run(...a);
  const thu = <T>(fn: () => T): T => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); return fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const intake: any = await import('../classes/intake.ts');
  const week: any = await import('../platform/week.ts');
  const accounts: any = await import('../platform/accounts.ts');
  const util: any = await import('../util.ts');
  const MB = get(`SELECT id FROM branches WHERE code = 'MB'`).id as number;
  const NOW = new Date().toISOString();
  const T2 = week.mondayOf(TODAY) as string;
  const start = addDays(T2, -28);
  let so = 0;
  const nguoi = () => accounts.createAccount(P.admin, { email: `d24d.${++so}${accounts.EMAIL_SUFFIX}`, password: 'matkhau-d24d', fullName: `Thử D24D ${so}`, roles: [{ role: 'teacher', branches: ['MB'] }] }).userId as number;
  const lopFt = (code: string, o: Record<string, number>) => {
    const id = intake.createClass(P.admin, { code, branchId: MB, kind: 'FT', isFastTrack: true, route: 'LT1', startDate: start, startPeriodId: week.ensurePeriod(start).id }).id as number;
    for (const [k, u] of Object.entries(o)) chay(`INSERT INTO teacher_assignments (user_id, class_id, skill, is_core, effective_from, status, created_at) VALUES (?,?,?,?,'2026-01-01','active',?)`, u, id, k === 'gvcn' ? null : k, k === 'gvcn' ? 1 : 0, NOW);
    return id;
  };
  const hvMoi = (lop: number) => {
    const ten = `Thử D24D HV ${++so}`;
    const sid = Number(chay(`INSERT INTO students (student_code, full_name, normalized_name, branch_id, status, created_at) VALUES (?,?,?,?, 'active', ?)`, `PISA-D24D-${so}`, ten, util.normalizeName(ten), MB, NOW).lastInsertRowid);
    chay(`INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?,?, 'active', ?, ?)`, sid, lop, start, NOW);
    chay(`INSERT INTO learning_cycles (student_id, seq, route, programme_code, target_score, start_period_id, started_at, status, created_at) VALUES (?,1,'LT1','FT',6.5,?,?, 'active', ?)`, sid, week.ensurePeriod(start).id, start, NOW);
    return sid;
  };
  const caseMoi = (sid: number, category: string | null, owner: number | null, tam = 0) => Number(chay(
    `INSERT INTO sos_cases (student_id, category, topic, owner_user_id, status, created_at, origin_kind, tam) VALUES (?,?,?,?, 'open', ?, 'teacher_report', ?)`, sid, category, category, owner, NOW, tam).lastInsertRowid);

  /* ------------------------------------------------------------------ Lỗi 2 · tin nhận lớp */
  console.log('\nĐỢT 24d — lỗi 2: số Case trong tin nhận lớp');
  const pc: any = await import('../classes/phanCongGv.ts');
  const QL = P.mbManager;
  const slotsCua = (l: number) => all(`SELECT user_id, skill, is_core FROM teacher_assignments WHERE class_id = ? AND status = 'active'`, l).map((r) => ({ userId: r.user_id, skill: r.skill, isCore: r.is_core === 1 }));
  const doiO = (l: number, o: Record<string, number>) => slotsCua(l).map((x) => { const k = x.isCore ? 'gvcn' : x.skill as string; return { ...x, userId: o[k] ?? x.userId }; });
  /** Lớp A (GVCN, L, S) · C (R) · D (W1, W2), một HV; B chưa dạy. */
  const dung = (code = 'MB D24D-X') => {
    const [A, B, C, D] = [nguoi(), nguoi(), nguoi(), nguoi()];
    const X = lopFt(code, { gvcn: A, listening: A, reading: C, writing1: D, writing2: D, speaking: A });
    xoaNho();
    return { A, B, C, D, X, hv: hvMoi(X) };
  };
  const tin = (u: number) => all(`SELECT title FROM notifications WHERE user_id = ? AND kind = 'phan_cong_moi' ORDER BY id`, u).map((r) => r.title as string);
  /** Case người đó đứng tên, đã là việc (Case tạm chưa là việc — N271). */
  const dungTen = (u: number) => get(`SELECT COUNT(*) n FROM sos_cases WHERE owner_user_id = ? AND status != 'done' AND tam = 0`, u).n as number;
  const luu = (...lop: [number, Record<string, number>][]) => { xoaNho(); const r = pc.luuPhanCong(QL, { lop: lop.map(([classId, o]) => ({ classId, slots: doiO(classId, o) })) }); xoaNho(); return r; };
  const choNhan = (id: number) => get(`SELECT loai, nguoi_moi FROM viec_han_lan WHERE viec_id = ? AND loai IN ('cho_chuyen', 'cho_nhan')`, id);

  check('D24d-2a · đổi một môn: tin ghi số Case GV mới đứng tên, không đếm Case ở lại GV cũ; Case ở lại vẫn chờ chuyển và có chuông "Nhận Case" riêng', () => thu(() => {
    const { A, B, X, hv } = dung();
    const oLai = caseMoi(hv, 'listening', A);
    const thaNgay = caseMoi(hv, 'listening', A);
    chay(`INSERT INTO case_interventions (case_id, kind, status, performer_user_id, created_at) VALUES (?, 'teaching_adjust', 'started', ?, ?)`, thaNgay, A, NOW);
    for (let i = 0; i < 4; i++) caseMoi(hv, 'listening', null);
    luu([X, { listening: B }]);
    bang(dungTen(B), 4, 'Case B đứng tên');
    bang(tin(B), ['Bạn nhận MB D24D-X · L · 4 Case · 0 PA'], 'tin của B');
    bang([choNhan(oLai)?.nguoi_moi, choNhan(thaNgay)?.nguoi_moi], [B, B], 'Case của GV cũ vẫn trỏ B');
    const chuong = (id: number) => !!get(`SELECT 1 FROM notifications WHERE user_id = ? AND dedup_key = ?`, B, `case_nhan:${id}:${B}`);
    bang([oLai, thaNgay].map(chuong), [oLai, thaNgay].map((id) => choNhan(id).loai === 'cho_nhan'), 'chuông "Nhận Case" theo dòng chờ nhận');
    assert(chuong(thaNgay) || chuong(oLai), 'phải có ít nhất một chuông "Nhận Case"');
  }));
  check('D24d-2b · đổi hai môn cho một người: một tin, cộng Case của cả hai môn', () => thu(() => {
    const { B, D, X, hv } = dung();
    caseMoi(hv, 'writing1', D); caseMoi(hv, 'writing2', D);
    caseMoi(hv, 'writing1', null); caseMoi(hv, 'writing2', null); caseMoi(hv, 'writing2', null);
    luu([X, { writing1: B, writing2: B }]);
    bang([dungTen(B), tin(B)], [3, ['Bạn nhận MB D24D-X · W1, W2 · 3 Case · 0 PA']], 'tin của B');
  }));
  check('D24d-2c · đổi GVCN: Case không kỹ năng chưa có người về GVCN mới; người chỉ có Case ở lại GV cũ thì tin không ghi số', () => thu(() => {
    const { A, B, X, hv } = dung();
    caseMoi(hv, null, A); caseMoi(hv, null, null); caseMoi(hv, null, null);
    luu([X, { gvcn: B, speaking: B }]);
    bang([dungTen(B), tin(B)], [2, ['Bạn nhận MB D24D-X · GVCN, S · 2 Case · 0 PA']], 'GVCN mới');
    const y = dung('MB D24D-Y');
    caseMoi(y.hv, 'listening', y.A);
    luu([y.X, { listening: y.B }]);
    bang([dungTen(y.B), tin(y.B)], [0, ['Bạn nhận MB D24D-Y · L']], 'chỉ có Case ở lại');
  }));
  check('D24d-2d · Case có người khác nhận, Case tạm, Case có sẵn của GV mới: không cộng vào tin', () => thu(() => {
    const { A, B, X, hv } = dung();
    const ngoai = dung('MB D24D-Y');
    caseMoi(ngoai.hv, 'reading', B);            // B đã có từ trước, lớp khác
    caseMoi(hv, 'listening', null);
    const cGvcn = caseMoi(hv, null, null);      // về GVCN đang dạy, không phải B
    const tam = caseMoi(hv, 'listening', A, 1);
    luu([X, { listening: B }]);
    const chu = (id: number) => get('SELECT owner_user_id u FROM sos_cases WHERE id = ?', id).u;
    bang([chu(cGvcn), chu(tam)], [A, B], 'Case không kỹ năng về GVCN, Case tạm theo GV mới');
    bang([dungTen(B), tin(B)], [2, ['Bạn nhận MB D24D-X · L · 1 Case · 0 PA']], 'tin của B');
  }));
  check('D24d-2e · đổi rồi Hoàn tác: tin gỡ, Case về như trước; đổi lại vẫn đúng số. Lưu hai lớp một lần: mỗi lớp một tin đúng số', () => thu(() => {
    const { A, B, X, hv } = dung();
    const y = dung('MB D24D-Y');
    caseMoi(hv, 'listening', A); caseMoi(hv, 'listening', null); caseMoi(hv, 'listening', null);
    caseMoi(y.hv, 'listening', y.A); caseMoi(y.hv, 'listening', null);
    const anh = () => JSON.stringify(all('SELECT id, owner_user_id FROM sos_cases ORDER BY id'));
    const truoc = anh();
    const r = luu([X, { listening: B }]);
    bang([dungTen(B), tin(B)], [2, ['Bạn nhận MB D24D-X · L · 2 Case · 0 PA']], 'lần đầu');
    pc.hoanTacLuu(QL, { lo: r.lo }); xoaNho();
    bang([tin(B), anh() === truoc], [[], true], 'sau Hoàn tác');
    luu([X, { listening: B }], [y.X, { listening: B }]);
    bang([dungTen(B), tin(B)], [3, ['Bạn nhận MB D24D-X · L · 2 Case · 0 PA', 'Bạn nhận MB D24D-Y · L · 1 Case · 0 PA']], 'hai lớp');
  }));

  /* ------------------------------------------------------------------ Lỗi 3 · tin "Sắp nhận" */
  console.log('\nĐỢT 24d — lỗi 3: "Sắp nhận" không đếm quyết định đã bị thay');
  const lenh: any = await import('../classes/lenhChuyen.ts');
  const llt: any = await import('../classes/luatLoTrinh.ts');
  const ra = (nguon: number, sid: number, den: number, tuan: string) => {
    xoaNho();
    const r = lenh.raLenh(QL, { lopNguonId: nguon, boiCanh: 'giua-khoa', tuanChung: tuan, dongs: [lenh.dongTuBody({ studentId: sid, huong: 'chuyen_lop', toClassId: den, lyDo: 'D24d' })] });
    assert(r.ok.length === 1, JSON.stringify(r.failed)); xoaNho();
    return get(`SELECT id FROM lenh_chuyen_lop WHERE student_id = ? ORDER BY id DESC LIMIT 1`, sid).id as number;
  };
  const tinNhan = (u: number, lop: number) => all(`SELECT title, body, hv FROM notifications WHERE user_id = ? AND kind = 'sap_nhan' AND entity_id = ? ORDER BY id`, u, lop);
  const lopCua = (sid: number) => get(`SELECT class_id c FROM enrollments WHERE student_id = ? AND status = 'active'`, sid).c as number;
  check('D24d-3a · HV vào lớp hôm nay rồi được chuyển đi lớp khác: tin của lớp đó không còn tính HV ấy ("đã nhận" chỉ đếm HV đang ở lớp)', () => thu(() => {
    const x = dung(), y = dung('MB D24D-Y'), z = dung('MB D24D-Z');
    const [di, o, sau] = [hvMoi(x.X), hvMoi(x.X), hvMoi(x.X)];
    const tuan = llt.xemChuyenLop(QL, sau).tuanChon[1] as string;
    ra(x.X, di, y.X, TODAY); ra(y.X, di, z.X, TODAY);
    bang(lopCua(di), z.X, 'tiền đề: HV đã sang lớp thứ ba');
    ra(x.X, sau, y.X, tuan);
    const t1 = tinNhan(y.A, y.X).filter((n) => /^Sắp nhận/.test(n.title));
    bang([t1.length, t1[0].title, /đã nhận/.test(t1[0].body)], [1, 'Sắp nhận 1 HV vào lớp MB D24D-Y', false], `chưa ai ở lại: ${JSON.stringify(t1)}`);
    ra(x.X, o, y.X, TODAY);
    const t2 = tinNhan(y.A, y.X).filter((n) => /^Sắp nhận/.test(n.title));
    assert(t2.length === 1 && /đã nhận 1 hôm nay/.test(t2[0].body), `một HV ở lại: ${JSON.stringify(t2)}`);
    ra(y.X, o, z.X, tuan); ra(z.X, di, x.X, TODAY); ra(x.X, di, y.X, TODAY);
    const t3 = tinNhan(y.A, y.X).filter((n) => /^Sắp nhận/.test(n.title));
    assert(t3.length === 1 && /đã nhận 2 hôm nay/.test(t3[0].body), `HV ở lại đã có quyết định đi tuần sau, HV kia vào lại lần hai: ${JSON.stringify(t3)}`);
  }));
  check('D24d-3b · quyết định huỷ rồi khôi phục là quyết định thật đang chờ: vẫn được đếm, dù HV có lần chuyển sau đó', () => thu(() => {
    const x = dung(), y = dung('MB D24D-Y'), z = dung('MB D24D-Z');
    const hv = hvMoi(x.X), tuan = llt.xemChuyenLop(QL, hv).tuanChon[1] as string;
    const l1 = ra(x.X, hv, y.X, tuan);
    lenh.huyNhieuLenh(QL, [l1], null); xoaNho();
    bang(tinNhan(y.A, y.X), [], 'huỷ thì gỡ');
    ra(x.X, hv, z.X, TODAY); ra(z.X, hv, x.X, TODAY);
    bang(lopCua(hv), x.X, 'tiền đề: HV về lớp đầu');
    const k = lenh.khoiPhucLenh(QL, [l1]); xoaNho();
    bang(k.ok, [l1], JSON.stringify(k.failed));
    bang(tinNhan(y.A, y.X).map((n) => n.title), ['Sắp nhận 1 HV vào lớp MB D24D-Y'], 'HV sẽ vào lớp thật');
  }));

  /* ------------------------------------------------------------------ Lỗi 4 + 5 · lộ trình cũ ở hồ sơ HV */
  console.log('\nĐỢT 24d — lỗi 4, 5: quyền nhập thi thật và tên GVCN của lộ trình cũ');
  const profile: any = await import('../students/profile.ts');
  const tt: any = await import('../loTrinh/thiThat.ts');
  const tk: any = await import('../loTrinh/tongKet.ts');
  const { ghiBanChup }: any = await import('../loTrinh/banChup.ts');
  const { loadPrincipal }: any = await import('../permissions.ts');
  const vai = (u: number) => { xoaNho(); return loadPrincipal(u); };
  /** HV học xong LT1 ở lớp X (GVCN A, R = C), nay học lộ trình thứ hai ở lớp Y (GVCN khác). */
  const haiLoTrinh = () => {
    const x = dung(), y = dung('MB D24D-Y'), nay = addDays(TODAY, -3);
    const cu = get('SELECT id FROM learning_cycles WHERE student_id = ?', x.hv).id as number;
    chay(`UPDATE learning_cycles SET status = 'completed', ended_at = ? WHERE id = ?`, nay, cu); xoaNho();
    ghiBanChup(conn, [cu], { lyDo: 'lo_trinh_moi', ngay: nay, routeMoi: 'LT2' });
    chay(`UPDATE enrollments SET status = 'completed', ended_at = ? WHERE student_id = ?`, nay, x.hv);
    chay(`INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?,?, 'active', ?, ?)`, x.hv, y.X, nay, NOW);
    const moi = Number(chay(`INSERT INTO learning_cycles (student_id, seq, route, programme_code, target_score, start_period_id, started_at, status, created_at) VALUES (?,2,'LT2','FT',7,?,?, 'active', ?)`, x.hv, week.ensurePeriod(start).id, nay, NOW).lastInsertRowid);
    xoaNho();
    return { x, y, cu, moi };
  };
  const co = (u: number, sid: number, cy: number) => profile.studentProfile(vai(u), sid, cy).viewer.coTheNhapThiThat as boolean;
  check('D24d-4 · hồ sơ HV đang học: cờ nhập thi thật theo lộ trình đang xem, khớp quyền máy chủ (GV, GVCN lớp cũ chỉ có ở lộ trình cũ; GV lớp mới không có ở lộ trình cũ)', () => thu(() => {
    const { x, y, cu, moi } = haiLoTrinh();
    const may = (u: number, cy: number) => { const p = vai(u); return tt.coTheNhapThiThat(p, { id: cy, student_id: x.hv }) as boolean; };
    for (const [ten, u, o] of [['GV R lớp cũ', x.C, [true, false]], ['GVCN lớp cũ', x.A, [true, false]], ['GV R lớp mới', y.C, [false, false]]] as const) {
      bang([may(u, cu), may(u, moi)], o, `${ten}: quyền máy chủ`);
      bang([co(u, x.hv, cu), co(u, x.hv, moi)], o, `${ten}: cờ hồ sơ`);
    }
    let maLoi = 0; try { tt.datKetQuaThiThat(vai(y.C), cu, { ngayThi: addDays(TODAY, -4), l: 6, r: 6, w: 6, s: 6 }); } catch (e: any) { maLoi = e.status; }
    bang(maLoi, 403, 'GV lớp mới vẫn bị chặn');
  }));
  check('D24d-5 · danh sách lộ trình của HV: lộ trình đã đóng kèm tên GVCN lớp cuối (đúng tên ở Tổng kết), không thêm câu', () => thu(() => {
    const { x, cu, moi } = haiLoTrinh();
    const ds = tk.cacLoTrinh(QL, x.hv);
    const ten = get('SELECT full_name t FROM users WHERE id = ?', x.A).t;
    bang(ds.map((d: any) => [d.id, d.gvcn]), [[moi, null], [cu, ten]], 'GVCN');
    bang(tk.tongKetLoTrinh(QL, cu).gvcn, ten, 'Tổng kết');
  }));
}
