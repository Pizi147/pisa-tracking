/**
 * PHÉP KIỂM ĐỢT 65d (N559, chủ SP 30/12): Lộ trình mới sang lớp khác giao việc như Chuyển lớp.
 *  1 · GVCN lớp mới có việc, đi theo quyết định · 2 · việc, tin đủ thông tin · 3 · GV lớp cũ có tin · 4 · làm ngay · 5 · Chỉ lưu · 6 · Quay lại học nhiều HV · 7 · Kết thúc học đóng Nhận thông tin.
 */
export async function runPrDot65dTests(t: any) {
  const batAdmin = (await import('./tatAdminMau.ts')).tatAdminMau(t.conn);   // Đợt 70: Admin thử ở prDot70
  try { await than(t); } finally { batAdmin(); }
}
async function than(t: any) {
  const { checkAsync, check, assert, conn, P } = t;
  console.log('\nĐợt 65d · Tin và ngày khi HV đổi trạng thái');
  const d: any = await import('../../../shared/domain/index.ts');
  const intake: any = await import('../classes/intake.ts'), week: any = await import('../platform/week.ts'), accounts: any = await import('../platform/accounts.ts');
  const bt: any = await import('../loTrinh/buocTiep.ts'), hv: any = await import('../students/trangThaiHv.ts'), hl: any = await import('../students/hangLoat.ts');
  const st: any = await import('../students/students.ts');
  const ktl: any = await import('../classes/xoaKetThucLop.ts'), lenhSvc: any = await import('../classes/lenhChuyen.ts'), tb: any = await import('../platform/thongBao.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  const { getConfig, setConfig } = await import('../demoConfig.ts');
  const { createApp } = await import('../app.ts');
  const { xoaNho, voiXacNhan } = await import('../platform/nguCanhRequest.ts') as any;
  const i18n: any = await import('../../../shared/i18n/index.ts');
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const one = (sql: string, ...a: unknown[]) => all(sql, ...a)[0];
  const cong = (n: string, k: number) => new Date(Date.parse(`${n}T00:00:00Z`) + k * 864e5).toISOString().slice(0, 10);
  const bang = (co: unknown, can: unknown, ten = '') => assert(JSON.stringify(co) === JSON.stringify(can), `${ten}: có ${JSON.stringify(co)}, cần ${JSON.stringify(can)}`);
  const MB = one(`SELECT id FROM branches WHERE code = 'MB'`).id as number, NOW = new Date().toISOString();
  const T2 = '2027-03-01', T6 = cong(T2, 4), KE = cong(T2, 7), HAI = cong(T2, 14), BA = cong(T2, 21), BON = cong(T2, 28);
  let seq = 0;
  const nguoi = (role: string) => {
    seq += 1;
    return accounts.createAccount(P.admin, { email: `d65d.${seq}${accounts.EMAIL_SUFFIX}`, password: 'matkhau-dot65d', fullName: `Thử D65d ${seq}`, roles: [{ role, branches: ['MB'] }] }).userId as number;
  };
  const TVV = nguoi('consultant'), HEAD = nguoi('manager'), GDCN = nguoi('branch_director');
  const cho = (u: number, l: number, chinh: number, mon: string | null) => conn.prepare(`INSERT INTO teacher_assignments (user_id, class_id, skill, is_core, effective_from, status, created_at) VALUES (?,?,?,?,'2026-01-01','active',?)`).run(u, l, mon, chinh, NOW);
  const lop = () => {
    seq += 1;
    const start = cong(T2, -70), l = intake.createClass(P.admin, { code: `MB D65-${seq}`, branchId: MB, kind: 'FT', isFastTrack: true, route: 'LT1', startDate: start, startPeriodId: week.ensurePeriod(start).id }).id as number;
    const gvcn = nguoi('teacher'), gvbm = nguoi('teacher'), bpxl = nguoi('scheduler');
    cho(gvcn, l, 1, null); cho(gvbm, l, 0, 'reading');
    conn.prepare('INSERT INTO lop_xep_lich (class_id, user_id, gan_luc) VALUES (?,?,?)').run(l, bpxl, NOW);
    return { id: l, gvcn, gvbm, bpxl, ma: one('SELECT code FROM classes WHERE id = ?', l).code as string };
  };
  type Lop = ReturnType<typeof lop>;
  const em = (classId: number) => {
    seq += 1;
    const bd = cong(T2, -70), ten = `Học viên D65 ${seq}`;
    const sid = Number(conn.prepare(`INSERT INTO students (student_code, full_name, normalized_name, branch_id, status, consultant_user_id, created_at) VALUES (?,?,?,?, 'active', ?, ?)`).run(`PISA-D65-${seq}`, ten, ten.toLowerCase(), MB, TVV, NOW).lastInsertRowid);
    conn.prepare(`INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?,?, 'active', ?, ?)`).run(sid, classId, bd, NOW);
    const cy = Number(conn.prepare(`INSERT INTO learning_cycles (student_id, seq, route, programme_code, target_score, start_period_id, started_at, status, created_at) VALUES (?,1,'LT1','FT',6.5,?,?, 'active', ?)`).run(sid, week.ensurePeriod(bd).id, bd, NOW).lastInsertRowid);
    return { sid, cy, ten };
  };
  type Em = ReturnType<typeof em>;
  const emThi = (l: number) => { const x = em(l); conn.prepare(`UPDATE learning_cycles SET thi_that_l = 6, thi_that_r = 6, thi_that_w = 6, thi_that_s = 6, thi_that_ngay = ?, outcome_score = 6 WHERE id = ?`).run(cong(T2, -3), x.cy); return x; };
  const emNghi = async (l: number) => { const x = em(l); await vaoNgay(cong(T2, -14), async () => { hv.doiTrangThai(Q(), x.sid, { status: 'inactive', date: cong(T2, -14), reason: 'Thử' }); }); conn.prepare('DELETE FROM notifications WHERE entity_id = ? OR instr(hv, ?)').run(x.sid, String(x.sid)); return x; };
  type Goi = (ai: number, url: string, body?: unknown, method?: string) => Promise<any>;
  async function vaoNgay<R>(ngay: string, fn: (goi: Goi) => Promise<R>): Promise<R> {
    const cu = getConfig('demo_date');
    const may = createApp().listen(0), goc = `http://127.0.0.1:${(may.address() as any).port}/api`, phien = new Map<number, string>();
    const goi: Goi = async (ai, url, body, method = body === undefined ? 'GET' : 'POST') => {
      if (!phien.has(ai)) {
        const s = await fetch(`${goc}/demo/session`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ userId: ai }) });
        phien.set(ai, (s.headers.get('set-cookie') ?? '').split(';')[0]);
      }
      const r = await fetch(goc + url, { method, headers: { 'content-type': 'application/json', cookie: phien.get(ai)! }, body: body === undefined ? undefined : JSON.stringify(body) });
      const x = await r.json().catch(() => null);
      if (!r.ok) throw new Error(`${method} ${url} → ${r.status} ${JSON.stringify(x)}`);
      return x;
    };
    const sangNgay = () => conn.prepare(`UPDATE moc_he_thong SET luc = NULL WHERE khoa LIKE 'quet:%'`).run();
    try { setConfig('demo_date', ngay); xoaNho(); sangNgay(); return await fn(goi); } finally { may.close(); setConfig('demo_date', cu); xoaNho(); sangNgay(); }
  }
  const Q = () => loadPrincipal(HEAD);
  const chon = (cy: number, body: any, p = Q()) => { const r = bt.chonBuocTiepCoHoanTac(p, cy, body); xoaNho(); return r; };
  const bo = (cy: number, motBuoc = false) => { const r = bt.boChonBuocTiep(Q(), cy, motBuoc); xoaNho(); return r; };
  const quay = (sid: number, body: any) => { const r = hv.quayLaiHoc(Q(), sid, body); xoaNho(); return r; };
  const suaHen = (sid: number, lam: string, luc?: string) => { const r = hv.suaHenQuayLai(Q(), sid, lam, luc); xoaNho(); return r; };
  const doiTt = (sid: number, ngay: string, status = 'finished', them = {}) => { const r = hv.doiTrangThai(Q(), sid, { status, date: ngay, reason: 'Thử', huyLenh: true, ...them }); xoaNho(); return r; };
  const toi = (n: string) => vaoNgay(n, async () => { lenhSvc.quetLenhDenHan(n); xoaNho(); hv.chayHenQuayLai(n, 500); xoaNho(); });
  const docHet = (u: number) => conn.prepare('UPDATE notifications SET read_at = ? WHERE user_id = ? AND read_at IS NULL').run(new Date().toISOString(), u);
  /** Tin về HV (theo tên hoặc HV gắn tin) trong bảng. */
  const tin = (sid: number, u?: number) => all(`SELECT n.* FROM notifications n JOIN students s ON s.id = ? WHERE (instr(n.title, s.full_name) OR instr(COALESCE(n.body, ''), s.full_name) OR (n.entity_type = 'student' AND n.entity_id = s.id)
      OR EXISTS (SELECT 1 FROM json_each(COALESCE(n.hv, '[]')) h WHERE h.value = s.id)) ${u ? 'AND n.user_id = ?' : ''} ORDER BY n.id`, ...(u ? [sid, u] : [sid]));
  const chu = (sid: number, u: number) => tin(sid, u).map((r: any) => r.title);
  /** Chuông thật của một người: câu trên từng dòng, và số chưa đọc. */
  const chuong = async (goi: Goi, u: number, gop = false) => {
    const ds = (await goi(u, '/notifications')) as any, tins = (Array.isArray(ds) ? ds : ds.items ?? ds.ds) as any[];
    return { tins, cau: d.dongTinChuong(tins).map((x: any) => { const c = d.cauDong(x, T6, '08:00'); return [c.dau.map((k: any) => k.chu).join(''), ...c.duoi.map((k: any) => k.chu)].join(' | '); }) as string[], so: tb.tinChuaDoc(u).n as number };
  };
  const LTM = { chon: 'lo_trinh_moi', route: 'LT2', batDau: BA, mucTieu: '7', thiTiep: '2027-09', monDangKy: ['listening', 'reading'], taoViec: true };
  const HT = { chon: 'hoc_tiep', batDau: BA, mucTieu: '7', thiTiep: '2027-09', taoViec: true };
  const W = (n: string, h = T6) => d.tuanLich(n, h) as string;

  /** Việc "GVCN nhận thông tin" của HV. */
  const gv = (sid: number) => all(`SELECT t.id, t.assignee_user_id AS u, t.due_date AS han, t.progress AS tt, t.note, t.class_id AS lop, v.tuyen_loai AS cha, v.progress AS cha_tt FROM tasks t JOIN tasks v ON v.id = t.parent_task_id
      JOIN task_students s ON s.task_id = t.id WHERE s.student_id = ? AND t.title LIKE 'GVCN nhận thông tin%' ORDER BY t.id`, sid);
  const mo = (sid: number) => gv(sid).filter((v: any) => !['done', 'stopped'].includes(v.tt));
  const gon = (sid: number) => mo(sid).map((v: any) => [v.u, v.han, v.lop]);
  const sap = (u: number) => all(`SELECT title, body, hv FROM notifications WHERE user_id = ? AND title LIKE 'Sắp nhận%'`, u);
  const xong = (id: number) => conn.prepare(`UPDATE tasks SET progress = 'done', completed_at = ? WHERE id = ?`).run(T6, id);
  const lopNay = (sid: number) => one(`SELECT class_id c FROM enrollments WHERE student_id = ? AND status = 'active'`, sid)?.c;
  const sang = (x: Em, B: Lop, them = {}, p = Q()) => chon(x.cy, { ...LTM, lopMoiId: B.id, ...them }, p);
  const CN = (n: string) => cong(n, -1);
  const DU = (A: Lop, B: Lop, tuan: string) => ['LT2', 'LT1', 'Target: 7', '6', A.ma, B.ma, W(tuan)];
  const chuThuong = (s: string) => s.replace(/\u00a0/g, ' ');
  const du = (chu: string, can: string[], ten: string) => { for (const c of can) assert(chuThuong(chu).includes(c), `${ten}: thiếu "${c}" trong ${JSON.stringify(chu)}`); };

  // ------------------------------------------------------------------ 1, 2 · GVCN lớp mới có việc, đi theo quyết định
  await checkAsync('D65d-1a · Lộ trình mới từ tuần sau sang lớp khác: GVCN lớp mới có một việc ngay lúc lưu, cùng tuyến Chuyển lớp, hạn Chủ nhật trước tuần vào; việc và tin Sắp nhận đủ thông tin', async () => {
    const A = lop(), B = lop(), x = emThi(A.id);
    await vaoNgay(T6, async () => {
      const xem = bt.xemTruocLoTrinhMoi(Q(), x.cy, { ...LTM, lopMoiId: B.id }).viec; xoaNho();
      sang(x, B);
      bang(gon(x.sid), [[B.gvcn, CN(BA), B.id]]);
      bang(mo(x.sid).map((v: any) => [v.cha, v.cha_tt]), [['chuyen_lop', 'not_started']], 'cùng tuyến');
      bang(xem.filter((v: any) => v.vai === 'GVCN' && v.viec === 'Nhận thông tin').map((v: any) => [v.nguoi, v.han]), [[[one('SELECT full_name n FROM users WHERE id = ?', B.gvcn).n], CN(BA)]], 'hộp báo trước');
      du(mo(x.sid)[0].note, [x.ten, ...DU(A, B, BA), '26/02'], 'mô tả việc');
      for (const u of [B.gvcn, B.gvbm]) { bang(sap(u).length, 1, `người ${u} có Sắp nhận`); du(sap(u)[0].body, [x.ten, 'LT2', 'LT1', 'Target 7', '6', A.ma, W(BA)], `tin người ${u}`); }
      bang(tin(x.sid, B.gvcn).length, 1, `GVCN một tin: ${JSON.stringify(chu(x.sid, B.gvcn))}`);
    });
  });
  await checkAsync('D65d-1b · Chuyển lớp thường, Học tiếp sang lớp khác: không có việc này, chữ tin Sắp nhận như cũ', async () => {
    const A = lop(), B = lop(), C = lop(), x = em(A.id), y = emThi(A.id);
    await vaoNgay(T6, async (goi) => {
      await goi(HEAD, `/students/${x.sid}/transfer`, { huong: 'chuyen_lop', toClassId: B.id, tuan: BA, lyDo: 'Thử' });
      chon(y.cy, { ...HT, lopMoiId: C.id });
      bang([gv(x.sid), gv(y.sid)], [[], []]);
      for (const L of [B, C]) bang(sap(L.gvcn).map((r) => [r.title, r.body]), [[`Sắp nhận 1 HV vào lớp ${L.ma}`, `Từ ${A.ma} · vào lớp từ ${W(BA)}`]]);
      bang(tin(x.sid, A.gvbm).map((r: any) => r.title.split(' · ')[0]), ['Việc mới'], 'GV lớp cũ như cũ');
    });
    await toi(BA);
    bang([gv(x.sid), gv(y.sid), lopNay(x.sid), lopNay(y.sid)], [[], [], B.id, C.id]);
  });
  await checkAsync('D65d-1c · đổi lớp, đổi tuần, Hoàn tác từng lần: vẫn đúng một việc đó, sang đúng GVCN, đúng hạn', async () => {
    const A = lop(), B = lop(), C = lop(), x = emThi(A.id);
    await vaoNgay(T6, async () => {
      sang(x, B); const id = mo(x.sid)[0].id;
      sang(x, C, { sua: true });
      bang([gon(x.sid), mo(x.sid)[0].id, gv(x.sid).length], [[[C.gvcn, CN(BA), C.id]], id, 1], 'đổi lớp'); du(mo(x.sid)[0].note, DU(A, C, BA), 'mô tả');
      assert(!mo(x.sid)[0].note.includes(B.ma), 'mô tả còn lớp B');
      bang([tin(x.sid, B.gvcn).length, tin(x.sid, C.gvcn).length], [0, 1], 'tin');
      sang(x, C, { sua: true, batDau: BON }); bang([gon(x.sid), gv(x.sid).length], [[[C.gvcn, CN(BON), C.id]], 1], 'đổi tuần'); du(mo(x.sid)[0].note, [W(BON)], 'mô tả');
      bo(x.cy, true); bang([gon(x.sid), gv(x.sid).length], [[[C.gvcn, CN(BA), C.id]], 1], 'Hoàn tác đổi tuần');
      bo(x.cy, true); bang([gon(x.sid), gv(x.sid).length], [[[B.gvcn, CN(BA), B.id]], 1], 'Hoàn tác đổi lớp');
      bang([tin(x.sid, B.gvcn).length, tin(x.sid, C.gvcn).length], [1, 0], 'tin sau Hoàn tác');
    });
    await toi(BA);
    bang([gon(x.sid), gv(x.sid).length, lopNay(x.sid)], [[[B.gvcn, CN(BA), B.id]], 1, B.id], 'tới tuần');
  });
  await checkAsync('D65d-1d · Huỷ thì việc dừng, Hoàn tác thì đúng việc đó mở lại; huỷ và khôi phục ở quyết định chuyển lớp cũng vậy', async () => {
    const A = lop(), B = lop(), x = emThi(A.id);
    await vaoNgay(T6, async () => {
      sang(x, B); const id = mo(x.sid)[0].id;
      for (let i = 0; i < 2; i++) {
        bo(x.cy); bang([mo(x.sid).length, gv(x.sid).map((v: any) => v.tt)], [0, ['stopped']], `huỷ ${i}`);
        sang(x, B); bang(mo(x.sid).map((v: any) => v.id), [id], `Hoàn tác ${i}`); bang(gv(x.sid).length, 1);
      }
      const lenh = one(`SELECT id FROM lenh_chuyen_lop WHERE student_id = ? AND trang_thai = 'cho'`, x.sid).id;
      lenhSvc.huyLenh(Q(), lenh); xoaNho(); bang(mo(x.sid).length, 0, 'huỷ quyết định');
      lenhSvc.khoiPhucLenh(Q(), [lenh]); xoaNho(); bang([mo(x.sid).map((v: any) => v.id), gv(x.sid).length], [[id], 1], 'khôi phục quyết định');
      bang(tin(x.sid, B.gvcn).length, 1, `GVCN một tin: ${JSON.stringify(chu(x.sid, B.gvcn))}`);
    });
  });
  await checkAsync('D65d-1e · tới tuần: việc y nguyên, không sinh lại, không báo lần hai; việc đã xong thì vẫn xong', async () => {
    for (const daXong of [false, true]) {
      const A = lop(), B = lop(), x = emThi(A.id);
      await vaoNgay(T6, async () => { sang(x, B); }); if (daXong) xong(mo(x.sid)[0].id);
      const v0 = gv(x.sid), t0 = tin(x.sid).map((r: any) => r.id);
      await toi(BA); await toi(cong(BA, 1));
      bang([gv(x.sid).map(({ cha_tt: _, ...v }: any) => v), lopNay(x.sid)], [v0.map(({ cha_tt: _, ...v }: any) => v), B.id], `xong ${daXong}`);
      bang(tin(x.sid).filter((r: any) => !t0.includes(r.id) && [B.gvcn, B.gvbm].includes(r.user_id)).map((r: any) => r.title), [], 'không tin mới');
    }
  });
  await checkAsync('D65d-1f · GVCN lớp B đã xong rồi HV đổi sang lớp C: GVCN lớp C có việc mới; đổi về B thì việc của C dừng, việc của B vẫn xong', async () => {
    const A = lop(), B = lop(), C = lop(), x = emThi(A.id);
    await vaoNgay(T6, async () => {
      sang(x, B); xong(mo(x.sid)[0].id);
      sang(x, C); bang([gon(x.sid), gv(x.sid).length], [[[C.gvcn, CN(BA), C.id]], 2]);
      sang(x, B); bang([mo(x.sid).length, gv(x.sid).map((v: any) => [v.lop, v.tt])], [0, [[B.id, 'done'], [C.id, 'stopped']]]);
    });
  });
  await checkAsync('D65d-1g · lớp mới chưa có GVCN: Head nhận việc và đúng một tin; người bấm là GVCN lớp mới thì không có việc cho mình', async () => {
    const A = lop(), B = lop(), C = lop(), x = emThi(A.id), y = emThi(A.id);
    conn.prepare('DELETE FROM teacher_assignments WHERE class_id = ? AND is_core = 1').run(B.id);
    conn.prepare('UPDATE teacher_assignments SET user_id = ? WHERE class_id = ? AND is_core = 1').run(HEAD, C.id);
    const nn: any = await import('../worklist/nguoiNhan.ts');
    await vaoNgay(T6, async () => {
      const head = nn.headCua(MB); xoaNho();
      sang(x, B, {}, P.admin); bang(gon(x.sid), [[head, CN(BA), B.id]]);
      bang(tin(x.sid, head).length, 1, `Head một tin: ${JSON.stringify(chu(x.sid, head))}`);
      sang(y, C); bang(gv(y.sid).length, 0, 'người bấm');
    });
  });
  await checkAsync('D65d-1h · đang chờ mà lớp mới đổi GVCN: việc chưa xong sang GVCN mới, GVCN mới có tin; người dùng đã giao tay thì giữ', async () => {
    const pc: any = await import('../classes/phanCongGv.ts');
    for (const tay of [false, true]) {
      const A = lop(), B = lop(), x = emThi(A.id), moi = nguoi('teacher'), khac = nguoi('teacher');
      await vaoNgay(T6, async (goi) => {
        sang(x, B); const id = mo(x.sid)[0].id;
        if (tay) await goi(HEAD, `/mgmt-tasks/${id}`, { assigneeUserId: khac }, 'PATCH');
        pc.luuPhanCong(Q(), { hieuLuc: { loai: 'hom-nay' }, lop: [{ classId: B.id, slots: [{ userId: moi, skill: null, isCore: true }, { userId: moi, skill: 'listening', isCore: false }, { userId: B.gvbm, skill: 'reading', isCore: false }] }] }); xoaNho();
        bang([mo(x.sid).map((v: any) => v.u), gv(x.sid).length], [[tay ? khac : moi], 1], `giao tay ${tay}`);
        if (!tay) assert(tin(x.sid, moi).some((r: any) => r.title.startsWith('Việc mới')), `GVCN mới có tin: ${JSON.stringify(chu(x.sid, moi))}`);
      });
    }
  });
  await checkAsync('D65d-1i · đang chờ mà đổi sang Học tiếp, giữ lớp, Kết thúc học: việc dừng; Hoàn tác Kết thúc học thì mở lại đúng việc', async () => {
    for (const [ten, lam] of [['Học tiếp lớp đó', (x: Em, B: Lop) => chon(x.cy, { ...HT, lopMoiId: B.id })], ['giữ lớp', (x: Em) => chon(x.cy, { ...LTM, taoViec: false })]] as const) {
      const A = lop(), B = lop(), x = emThi(A.id);
      await vaoNgay(T6, async () => { sang(x, B); lam(x, B); bang(mo(x.sid).length, 0, ten); });
    }
    const A = lop(), B = lop(), x = emThi(A.id);
    await vaoNgay(T6, async () => {
      sang(x, B); const v0 = gv(x.sid);
      doiTt(x.sid, T6); bang(mo(x.sid).length, 0, 'Kết thúc học');
      st.hoanTacKetThuc(Q(), x.sid); xoaNho(); bang(gv(x.sid), v0, 'Hoàn tác');
    });
    await toi(BA); bang([gon(x.sid), lopNay(x.sid)], [[[B.gvcn, CN(BA), B.id]], B.id]);
  });
  await checkAsync('D65d-1k · hai HV cùng lớp cũ cùng ngày: mỗi HV một việc, huỷ một HV không đụng việc của HV kia', async () => {
    const A = lop(), B = lop(), x = emThi(A.id), y = emThi(A.id);
    await vaoNgay(T6, async () => {
      sang(x, B); sang(y, B); bang([gon(x.sid), gon(y.sid)], [[[B.gvcn, CN(BA), B.id]], [[B.gvcn, CN(BA), B.id]]]);
      bang(sap(B.gvcn).length, 2, 'mỗi lần một tin (N629)'); du(sap(B.gvcn).map((r: any) => r.body).join(), [x.ten, y.ten], 'tin ghi tên');
      bo(x.cy); bang([mo(x.sid).length, gon(y.sid)], [0, [[B.gvcn, CN(BA), B.id]]]);
    });
  });
  await checkAsync('D65d-1l · HV đã vào lớp B, việc còn mở mà chuyển tiếp sang C: việc sang GVCN lớp C', async () => {
    const A = lop(), B = lop(), C = lop(), x = emThi(A.id);
    await vaoNgay(T6, async () => { sang(x, B); });
    await toi(BA);
    await vaoNgay(BA, async (goi) => { await goi(HEAD, `/students/${x.sid}/transfer`, { huong: 'chuyen_lop', toClassId: C.id, tuan: BA, lyDo: 'Thử' }); });
    bang([mo(x.sid).map((v: any) => [v.u, v.lop]), gv(x.sid).length], [[[C.gvcn, C.id]], 1]);
  });

  await checkAsync('D65d-1m · Head dừng việc chính Chuyển lớp: việc GVCN lớp mới dừng theo; mở lại thì việc trở lại; quyết định đã huỷ trong lúc dừng thì không trở lại', async () => {
    const mgmt: any = await import('../worklist/mgmttasks.ts');
    for (const huy of [false, true]) {
      const A = lop(), B = lop(), x = emThi(A.id);
      await vaoNgay(T6, async () => {
        sang(x, B); const [v] = mo(x.sid), cha = one('SELECT parent_task_id AS id FROM tasks WHERE id = ?', v.id).id;
        const doi = (b: any) => { voiXacNhan(() => mgmt.updateMgmtTask(Q(), cha, b)); xoaNho(); };
        doi({ progress: 'stopped', reason: 'Đổi ý' }); bang(mo(x.sid).length, 0, 'dừng');
        if (huy) bo(x.cy);
        doi({ progress: 'not_started' }); bang(mo(x.sid).map((k: any) => k.id), huy ? [] : [v.id], `mở lại, huỷ ${huy}`);
      });
    }
  });

  // ------------------------------------------------------------------ 3 · GV lớp cũ
  await checkAsync('D65d-3a · GVCN, GV bộ môn lớp cũ mỗi người đúng một tin ghi lộ trình, lớp, tuần; đổi lớp thì tin theo; huỷ thì gỡ', async () => {
    const A = lop(), B = lop(), C = lop(), x = emThi(A.id), them = nguoi('teacher');
    cho(them, B.id, 0, 'listening'); cho(them, A.id, 0, 'listening');   // cùng GV ở hai lớp: không phải bàn giao môn này
    await vaoNgay(T6, async () => {
      sang(x, B);
      for (const u of [A.gvcn, A.gvbm]) { bang(tin(x.sid, u).length, 1, `người ${u}: ${JSON.stringify(chu(x.sid, u))}`); du(tin(x.sid, u)[0].body, ['LT2', B.ma, W(BA)], `người ${u}`); }
      sang(x, C, { sua: true });
      for (const u of [A.gvcn, A.gvbm]) { bang(tin(x.sid, u).length, 1); du(tin(x.sid, u)[0].body, ['LT2', C.ma, W(BA)], 'đổi lớp'); }
      const conGv = nguoi('teacher');
      assert(conGv > 0, '');
      bo(x.cy); for (const u of [A.gvcn, A.gvbm]) bang(tin(x.sid, u).filter((r: any) => String(r.body).includes('LT2')).length, 0, `huỷ: ${JSON.stringify(chu(x.sid, u))}`);
    });
  });
  await checkAsync('D65d-3b · Chỉ lưu, hoặc GV lớp cũ không phải bàn giao: vẫn có tin để biết', async () => {
    const A = lop(), B = lop(), x = emThi(A.id);
    await vaoNgay(T6, async () => {
      sang(x, B, { taoViec: false });
      for (const u of [A.gvcn, A.gvbm]) { bang(tin(x.sid, u).length, 1, `người ${u}: ${JSON.stringify(chu(x.sid, u))}`); du(tin(x.sid, u)[0].body, ['LT2', B.ma, W(BA)], `người ${u}`); }
    });
  });
  await checkAsync('D65d-3c · HV đang Tạm dừng, Lưu trữ sang lớp khác, hẹn tuần và ngay: GV lớp cũ có một tin ghi lộ trình, lớp, tuần; tới tuần không báo lại; đổi lộ trình thì tin theo', async () => {
    for (const hen of [true, false]) {
      const A = lop(), B = lop(), x = await emNghi(A.id), vao = { cach: 'lo_trinh_moi', mucTieu: '7', route: 'LT2', lopMoiId: B.id, ...(hen ? { tuan: BA } : {}) };
      await vaoNgay(T6, async () => {
        quay(x.sid, vao);
        for (const u of [A.gvcn, A.gvbm]) { bang(tin(x.sid, u).length, 1, `hẹn ${hen}, người ${u}: ${JSON.stringify(chu(x.sid, u))}`); du(`${tin(x.sid, u)[0].title} ${tin(x.sid, u)[0].body}`, ['LT2', B.ma, W(hen ? BA : T6)], `hẹn ${hen}, người ${u}`); }
        if (hen) { quay(x.sid, { ...vao, route: 'LT3' }); for (const u of [A.gvcn, A.gvbm]) { bang(tin(x.sid, u).length, 1); du(`${tin(x.sid, u)[0].title} ${tin(x.sid, u)[0].body}`, ['LT3', B.ma], 'đổi lộ trình'); } }
      });
      if (!hen) continue;
      const t0 = tin(x.sid).map((r: any) => r.id); await toi(BA);
      bang([tin(x.sid).filter((r: any) => !t0.includes(r.id)).length, lopNay(x.sid)], [0, B.id], 'tới tuần');
    }
  });

  // ------------------------------------------------------------------ 4 · làm ngay
  await checkAsync('D65d-4a · Lộ trình mới ngay hôm nay sang lớp khác: GVCN lớp mới một việc hạn trong ngày, TVV một tin; GV lớp mới, lớp cũ một tin; Hoàn tác thì sạch', async () => {
    const A = lop(), B = lop(), x = emThi(A.id);
    const KHONG = ['audit_logs', 'report_periods', 'ghi_dao', 'moc_he_thong', 'user_sessions', 'sessions', 'users', 'nghia_vu', 'ban_chup_lo_trinh', 'ban_chup_luot'];
    const kho = () => all(`SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'`).map((r) => r.name as string).filter((b) => !KHONG.includes(b)).flatMap((b) => all(`SELECT * FROM "${b}" ORDER BY rowid`).map((r) => `${b} ${JSON.stringify(r)}`));
    await vaoNgay(T6, async () => {
      const truoc = kho(), xem = bt.xemTruocLoTrinhMoi(Q(), x.cy, { ...LTM, lopMoiId: B.id, batDau: 'ngay' }).viec; xoaNho();
      const r = sang(x, B, { batDau: 'ngay' });
      bang([gon(x.sid), lopNay(x.sid)], [[[B.gvcn, T6, B.id]], B.id]);
      bang(xem.filter((v: any) => v.vai === 'GVCN' && v.viec === 'Nhận thông tin').map((v: any) => v.han), [T6], 'hộp báo trước');
      bang(mo(x.sid).map((v: any) => v.cha), ['lo_trinh_moi']);
      du(mo(x.sid)[0].note, [x.ten, ...DU(A, B, T6), '26/02'], 'mô tả');
      for (const u of [TVV, B.gvcn, B.gvbm, A.gvcn, A.gvbm]) bang(tin(x.sid, u).length, 1, `người ${u}: ${JSON.stringify(chu(x.sid, u))}`);
      for (const u of [TVV, A.gvcn, A.gvbm]) du(`${tin(x.sid, u)[0].title} ${tin(x.sid, u)[0].body}`, ['LT2', B.ma], `người ${u}`);
      for (const u of [B.gvcn, B.gvbm]) du(tin(x.sid, u)[0].body, ['LT2', 'LT1', 'Target 7', '6', A.ma], `người ${u}`);
      bt.hoanTacHocTiepDoiLop(Q(), x.cy, Number(r.daoDoiLop)); xoaNho();
      const sau = kho(); bang([truoc.filter((d2) => !sau.includes(d2)).slice(0, 3), sau.filter((d2) => !truoc.includes(d2)).slice(0, 3)], [[], []], 'Hoàn tác');
    });
  });
  await checkAsync('D65d-4b · đang hẹn mà cho bắt đầu ngay: vẫn một việc, hạn trong ngày; Chỉ lưu thì không việc nhưng TVV vẫn có tin', async () => {
    const A = lop(), B = lop(), x = emThi(A.id), y = emThi(A.id);
    await vaoNgay(T6, async () => {
      sang(x, B); const id = mo(x.sid)[0].id; sang(x, B, { batDau: 'ngay' });
      bang([gon(x.sid), mo(x.sid)[0].id, gv(x.sid).length], [[[B.gvcn, T6, B.id]], id, 1]);
      sang(y, B, { batDau: 'ngay', taoViec: false });
      bang([gv(y.sid).length, tin(y.sid, TVV).length], [0, 1], `chỉ lưu: ${JSON.stringify(chu(y.sid, TVV))}`);
    });
  });

  // ------------------------------------------------------------------ 5 · Chỉ lưu
  await checkAsync('D65d-5 · Chỉ lưu: không việc nào; bật Giao việc thì có, tắt lại thì dừng; giữ lớp không giao việc như cũ', async () => {
    const A = lop(), B = lop(), x = emThi(A.id), y = emThi(A.id);
    await vaoNgay(T6, async () => {
      sang(x, B, { taoViec: false }); bang([gv(x.sid).length, sap(B.gvcn).length], [0, 1]);
      sang(x, B); bang(gon(x.sid), [[B.gvcn, CN(BA), B.id]]);
      sang(x, B, { taoViec: false }); bang([mo(x.sid).length, gv(x.sid).length], [0, 1]);
      chon(y.cy, { ...LTM, taoViec: undefined }); bang(gv(y.sid).length, 0, 'giữ lớp');
    });
    await toi(BA); bang([mo(x.sid).length, lopNay(x.sid)], [0, B.id]);
  });

  // ------------------------------------------------------------------ 7 · Kết thúc học đóng Nhận thông tin
  const nhanTt = (sid: number) => all(`SELECT t.id, t.progress AS tt FROM tasks t JOIN task_students s ON s.task_id = t.id WHERE s.student_id = ? AND t.title LIKE '%nhận thông tin%' ORDER BY t.id`, sid).map((r) => [r.id, r.tt]);
  const bpxlNt = (sid: number) => all(`SELECT v.id, v.trang_thai AS tt, COALESCE(d.mau, '') = 'x' AS roi FROM viec_nhan_tin v JOIN viec_nhan_tin_dong d ON d.viec_id = v.id JOIN lenh_chuyen_lop l ON l.id = d.lenh_id WHERE l.student_id = ? ORDER BY v.id`, sid);
  await checkAsync('D65d-2b · chuông Sắp nhận một HV: tên HV một lần, lộ trình ở hàng dưới; bản Anh không còn chữ Việt', async () => {
    const A = lop(), B = lop(), x = emThi(A.id);
    await vaoNgay(T6, async (goi) => {
      sang(x, B); const cau = (await chuong(goi, B.gvbm)).cau.filter((k) => k.includes('LT2'));
      bang(cau.length, 1, 'một dòng'); assert(cau[0].includes('LT2 (trước: LT1), Target 7, KQ 6.0') && !cau[0].includes(`${x.ten}: `), cau[0]);
    });
    const en = ['LT2 (trước: LT1)', 'Target 7', 'KQ 6.0', 'Từ MB A'].map((x) => i18n.dichMau('en', x)).join(' | ');
    assert(en === 'LT2 (was LT1) | Target 7 | Result 6.0 | From MB A', en);
  });

  // ------------------------------------------------------------------ 6 · Quay lại học nhiều HV
  const ql: any = await import('../../../web/src/modules/students/quayLaiLo.ts');
  const mang = (goi: Goi, gui: string[] = []) => ({ get: (u: string) => goi(HEAD, u), post: (u: string, b: unknown) => { gui.push(u); return goi(HEAD, u, b); } });
  const hs = (sid: number) => one('SELECT status, hen_quay_lai_tuan AS tuan FROM students WHERE id = ?', sid);
  await checkAsync('D65d-6a · nhiều HV: lựa chọn chung áp cho từng HV, một HV đổi riêng; HV không làm được có lý do; một lượt lưu, một Hoàn tác', async () => {
    const A = lop(), B = lop(), C = lop(), xs = [await emNghi(A.id), await emNghi(B.id), await emNghi(A.id)], kt = em(A.id);
    await vaoNgay(cong(T2, -7), async () => { doiTt(kt.sid, cong(T2, -7)); conn.prepare(`UPDATE learning_cycles SET status = 'completed' WHERE id = ?`).run(kt.cy); });
    await vaoNgay(T6, async (goi) => {
      const g = mang(goi), ids = [...xs, kt].map((x) => x.sid), tt = await ql.docNhieu(ids, g);
      const nhom = ql.gopThongTin(ids.map((id: number) => tt[id]));
      assert(nhom.hocTiep.duoc && nhom.loTrinhMoi.duoc && nhom.lop.some((l: any) => l.id === C.id), 'hộp nhóm');
      const v = { ...ql.luaChonDau(nhom), tuan: KE }, rieng = { [xs[2].sid]: { ...v, tuan: null, lopId: C.id } };
      const cua = (id: number) => ql.tinhQuayLai(tt[id], rieng[id] ?? v, T6);
      assert(!!cua(kt.sid).loi, `HV không còn lộ trình dở phải có lý do: ${JSON.stringify(cua(kt.sid).loi)}`);
      bang(xs.map((x) => [cua(x.sid).loi, cua(x.sid).tenLop]), [[null, A.ma], [null, B.ma], [null, C.ma]], 'từng HV');
      const kq = await ql.luuNhieu(xs.map((x) => ({ id: x.sid, ten: x.ten, body: cua(x.sid).body })), g);
      bang(kq.map((k: any) => [k.xong, k.hen]), [[true, true], [true, true], [true, false]], JSON.stringify(kq)); xoaNho();
      bang(xs.map((x) => [hs(x.sid).status, hs(x.sid).tuan]), [['inactive', KE], ['inactive', KE], ['active', null]], 'đã lưu'); bang([lopNay(xs[2].sid), hs(kt.sid).status], [C.id, 'finished']);
      bang(await ql.hoanTacNhieu(kq, g), { ok: 3, loi: '' }, 'Hoàn tác'); xoaNho();
      bang(xs.map((x) => [hs(x.sid).status, hs(x.sid).tuan]), xs.map(() => ['inactive', null]), 'sau Hoàn tác');
    });
  });
  await checkAsync('D65d-6b · Target, lớp cũ, lộ trình, lịch chờ của từng HV: chỉ HV cần Target mới hỏi; chọn đúng lớp cũ thì không gửi lớp mới; sang lớp khác theo cả nhóm', async () => {
    const l = (id: number, ft: boolean, targetSan?: unknown) => ({ id, code: `L${id}`, ft, route: null, tenChuongTrinh: null, branchCode: 'MB', targetSan });
    const nen = { cycleId: null, chonLop: false, goiYId: null, tamDung: true, hocTiep: { duoc: true, lyDo: null }, loTrinhMoi: { duoc: true, lyDo: null }, duoc: true, lyDo: null, doiLop: true, lenhCho: null, hen: null };
    const thuong = { ...nen, nguonFt: false, lopCu: { id: 1, code: 'L1', daKetThuc: false }, lop: [l(2, true, null)], loTrinhCuoi: { route: null, mon: null, routeGoiY: 'LT1' } };
    const ft = { ...nen, nguonFt: true, lopCu: { id: 2, code: 'L2', daKetThuc: false }, lop: [l(3, true)], loTrinhCuoi: { route: 'LT1', mon: ['reading'], routeGoiY: 'LT2' } };
    const nhom = ql.gopThongTin([thuong, ft]), v = { ...ql.luaChonDau(nhom), cach: 'lo_trinh_moi', lopId: 2 };
    assert(ql.tinhQuayLai(nhom, v, T6).hoiTarget, 'ô chung hỏi Target');
    assert(!!ql.tinhQuayLai(thuong, v, T6).loi && !ql.tinhQuayLai(ft, v, T6).loi, 'chỉ HV từ lớp thường thiếu Target');
    const v2 = { ...v, mucTieu: '6.5' };
    bang([ql.tinhQuayLai(thuong, v2, T6).body, ql.tinhQuayLai(ft, v2, T6).body], [{ cach: 'lo_trinh_moi', tuan: T6, lopMoiId: 2, mucTieu: 6.5, route: 'LT1' }, { cach: 'lo_trinh_moi', tuan: T6, route: 'LT2' }], 'gửi');
    bang([ql.tinhQuayLai({ ...ft, cycleId: 9 }, v2, T6).loi, ql.tinhQuayLai({ ...ft, lop: [], doiLop: false, lopCu: { id: 7, code: 'L7', daKetThuc: false } }, v2, T6).loi].map((x) => !!x), [true, true], 'chờ Bước tiếp, không đổi được lớp');
    bang(ql.tinhQuayLai({ ...ft, chonLop: true, goiYId: 3 }, ql.luaChonDau(nhom), T6).tenLop, 'L3', 'lớp cũ đã kết thúc: lớp gợi ý');
  });

  await checkAsync('D65d-7a · HV mới: việc chung hai HV, một HV Kết thúc học thì việc còn, chỉ bớt HV đó; HV cuối cũng kết thúc thì việc đóng; Hoàn tác trả đúng', async () => {
    const L = lop();
    await vaoNgay(T6, async () => {
      intake.commitIntake(Q(), { classId: L.id, taoViec: true, rows: [{ fullName: `Em mới D65 a${seq}`, target: 6.5 }, { fullName: `Em mới D65 b${seq}`, target: 6.5 }] }); xoaNho();
      const [a, b] = all(`SELECT student_id s FROM enrollments WHERE class_id = ? ORDER BY id`, L.id).map((r) => r.s as number), v0 = nhanTt(a);
      bang([v0.length, v0.map((v) => v[1])], [2, ['not_started', 'not_started']], 'tiền đề');
      doiTt(a, T6); bang([nhanTt(a), nhanTt(b)], [[], v0], 'một HV nghỉ');
      doiTt(b, T6); bang([...new Set(nhanTt(b).map((v) => v[1]))], ['stopped'], 'cả hai nghỉ');
      st.hoanTacKetThuc(Q(), b); xoaNho(); bang([nhanTt(a), nhanTt(b)], [[], v0], 'Hoàn tác HV sau');
      st.hoanTacKetThuc(Q(), a); xoaNho(); bang([nhanTt(a), nhanTt(b)], [v0, v0], 'Hoàn tác HV trước');
    });
  });
  await checkAsync('D65d-7b · HV vừa sang lớp mới (GVCN: việc Lộ trình mới, BPXL: Nhận thông tin Chuyển lớp): Kết thúc học tay, cả lô, theo quyết định tới tuần đều đóng; việc đã xong thì giữ; Hoàn tác trả đúng', async () => {
    for (const [duong, lam] of [
      ['tay', async (x: Em) => { doiTt(x.sid, BA); }],
      ['nhiều HV', async (x: Em) => { voiXacNhan(() => hl.chay(Q(), { viec: 'ket-thuc', studentIds: [x.sid], date: BA })); xoaNho(); }],
      ['quyết định tới tuần', async (x: Em, B: Lop, goi: Goi) => { await goi(HEAD, `/classes/${B.id}/transition`, { tuanChung: null, dongs: [{ studentId: x.sid, huong: 'dung_hoc', tuan: BA, lyDo: 'Thử' }] }); }],
    ] as [string, (x: Em, B: Lop, goi: Goi) => Promise<void>][]) {
      const A = lop(), B = lop(), x = emThi(A.id), y = emThi(A.id);
      await vaoNgay(T6, async () => { sang(x, B); sang(y, B); });
      await toi(BA);
      await vaoNgay(BA, async (goi) => {
        const [v0, b0, y0] = [gv(x.sid), bpxlNt(x.sid), gv(y.sid)];
        bang([v0.map((v: any) => v.tt), b0.map((v) => [v.tt, v.roi])], [['not_started'], [['mo', 0]]], `${duong}: tiền đề`);
        await lam(x, B, goi);
        bang(one('SELECT status s FROM students WHERE id = ?', x.sid).s, 'finished', duong);
        bang([mo(x.sid).length, bpxlNt(x.sid).map((v) => [v.tt, v.roi]), gv(y.sid)], [0, [['mo', 1]], y0], `${duong}: bớt đúng HV này`);
        st.hoanTacKetThuc(Q(), x.sid); xoaNho();
        bang([gv(x.sid), bpxlNt(x.sid)], [v0, b0], `${duong}: Hoàn tác`);
      });
    }
  });

  // ------------------------------------------------------------------ Gộp Đợt 65: chỗ 65b, 65d, 65e gặp nhau
  await checkAsync('D65-g1 · Về lộ trình cũ (N558) dừng luôn việc của GVCN lớp mới (N559), hẹn đã chạy hay làm ngay, lộ trình mới trắng hay đã có Case; Hoàn tác lần về thì đúng việc đó mở lại', async () => {
    const ve: any = await import('../loTrinh/veLoTrinhCu.ts');
    for (const ngay of [false, true]) for (const coCase of [false, true]) {
      const A = lop(), B = lop(), x = emThi(A.id), ten = `ngay ${ngay}, có Case ${coCase}`;
      await vaoNgay(T6, async () => { sang(x, B, ngay ? { batDau: 'ngay' } : {}); });
      if (!ngay) await toi(BA);
      const v = mo(x.sid); bang(v.length, 1, `${ten}: trước khi về`);
      await vaoNgay(cong(BA, 2), async () => {
        const moi = one(`SELECT id FROM learning_cycles WHERE student_id = ? AND status = 'active'`, x.sid).id;
        if (coCase) conn.prepare(`INSERT INTO sos_cases (student_id, cycle_id, category, topic, title, status, created_at, updated_at, dedup_key) VALUES (?,?,'speaking','speaking','Case mới','in_progress',?,?,?)`).run(x.sid, moi, NOW, NOW, `g1:${x.sid}`);
        const r = ve.veLoTrinhCu(Q(), x.cy, {}); xoaNho();
        bang([mo(x.sid), lopNay(x.sid), one('SELECT status FROM learning_cycles WHERE id = ?', x.cy).status], [[], A.id, 'active'], `${ten}: đã về`);
        ve.hoanTacVeLoTrinhCu(Q(), x.cy, r.dao); xoaNho();
        bang([mo(x.sid).map((k: any) => [k.id, k.u]), lopNay(x.sid)], [[[v[0].id, v[0].u]], B.id], `${ten}: Hoàn tác lần về`);
      });
    }
  });
  await checkAsync('D65-g2 · Dừng việc chính kèm "Huỷ luôn việc chuyển" (N560 ⑩): việc GVCN lớp mới dừng; Hoàn tác, Mở lại trả quyết định và đúng một việc đó', async () => {
    const mgmt: any = await import('../worklist/mgmttasks.ts');
    for (const nhanh of [true, false]) {
      const A = lop(), B = lop(), x = emThi(A.id);
      await vaoNgay(T6, async () => {
        sang(x, B); const [v] = mo(x.sid), cha = one('SELECT parent_task_id AS id FROM tasks WHERE id = ?', v.id).id;
        const doi = (b: any) => { voiXacNhan(() => mgmt.updateMgmtTask(Q(), cha, b)); xoaNho(); }, tt = () => one('SELECT trang_thai AS t FROM lenh_chuyen_lop WHERE student_id = ? ORDER BY id DESC LIMIT 1', x.sid).t;
        doi({ progress: 'stopped', reason: 'Đổi ý', huyChuyen: true }); bang([mo(x.sid).length, tt()], [0, 'huy'], 'dừng');
        doi({ progress: 'not_started', nhanh }); bang([mo(x.sid).map((k: any) => [k.id, k.u]), tt()], [[[v.id, B.gvcn]], 'cho'], `trả lại, Hoàn tác ${nhanh}`);
      });
    }
  });

  /* Có COMMIT thật (khoá ngoại hoãn tới COMMIT): `prDot65e` chạy trong BEGIN … ROLLBACK nên không thấy. */
  await checkAsync('D65-g3 · Về lộ trình cũ khi lộ trình mới "gần như trắng": đã nhập kết quả thi thật thì giữ lộ trình đó; đã xếp tay một MT vẫn về được; GV đã ghi bài trên lớp thì còn ghi danh lớp mới; Hoàn tác trả đủ', async () => {
    const ve: any = await import('../loTrinh/veLoTrinhCu.ts'), at: any = await import('../fasttrack/attempts.ts');
    const { lopGanNhat }: any = await import('../yThuc/access.ts');
    for (const giuLop of [false, true]) for (const kieu of ['thi', 'mt', 'bai'] as const) {
      const A = lop(), B = giuLop ? A : lop(), x = emThi(A.id), ten = `${kieu}, giữ lớp ${giuLop}`;
      if (giuLop && kieu === 'bai') continue;
      await vaoNgay(T6, async () => { if (giuLop) chon(x.cy, { ...LTM, batDau: 'ngay' }); else sang(x, B, { batDau: 'ngay' }); });
      await vaoNgay(KE, async () => {
        const moi = one(`SELECT id FROM learning_cycles WHERE student_id = ? AND status = 'active'`, x.sid).id;
        if (kieu === 'thi') conn.prepare(`UPDATE learning_cycles SET thi_that_l = 7.5, thi_that_ngay = ? WHERE id = ?`).run(T6, moi);
        if (kieu === 'mt') { at.createAttempt(Q(), { studentId: x.sid, periodId: week.ensurePeriod(cong(T2, 7 * 30)).id }); xoaNho(); }
        if (kieu === 'bai') conn.prepare(`INSERT INTO bai_tren_lop (student_id, class_id, skill, ten_bai, diem, tuan, ghi_luc) VALUES (?,?,'reading','Bài 1',8,?,?)`).run(x.sid, B.id, T2, NOW);
        const r = ve.veLoTrinhCu(Q(), x.cy, {}); xoaNho();
        bang([lopNay(x.sid), all(`SELECT id FROM learning_cycles WHERE student_id = ? AND status = 'active'`, x.sid).map((k) => k.id)], [A.id, [x.cy]], `${ten}: về`);
        if (kieu === 'thi') bang(one('SELECT thi_that_l AS l, status FROM learning_cycles WHERE id = ?', moi), { l: 7.5, status: 'completed' }, `${ten}: điểm thi thật còn`);
        if (kieu === 'bai') bang(one('SELECT status FROM enrollments WHERE student_id = ? AND class_id = ?', x.sid, B.id)?.status, 'transferred', `${ten}: còn ghi danh lớp mới`);
        bang(all('PRAGMA foreign_key_check'), [], `${ten}: khoá ngoại`);
        if (kieu === 'thi') { ve.hoanTacVeLoTrinhCu(Q(), x.cy, r.dao); xoaNho(); bang([lopNay(x.sid), one(`SELECT id FROM learning_cycles WHERE student_id = ? AND status = 'active'`, x.sid).id], [B.id, moi], `${ten}: Hoàn tác`); }
        else { doiTt(x.sid, KE); bang(lopGanNhat(x.sid), A.id, `${ten}: Kết thúc học rồi, lớp gần nhất là lớp đã về`); }
      });
    }
  });
  await checkAsync('D65-g4 · Nhiều HV cùng Lộ trình mới sang một lớp: mỗi lần một tin Sắp nhận của đúng HV đó (N629); số câu mỗi lần lưu không tăng theo số HV', async () => {
    const { soCauSql, chayTrongRequest }: any = await import('../platform/nguCanhRequest.ts');
    const A = lop(), B = lop(), xs = [1, 2, 3, 4, 5, 6, 7].map(() => emThi(A.id)), cau: number[] = [];
    await vaoNgay(T6, async () => { for (const x of xs) { const c0 = soCauSql(); chayTrongRequest('POST', () => bt.chonBuocTiepCoHoanTac(Q(), x.cy, { ...LTM, lopMoiId: B.id })); cau.push(soCauSql() - c0); xoaNho(); } });
    const ds = sap(B.gvbm).map((r: any) => r.body as string);
    assert(ds.length === 7 && xs.every((x) => ds.filter((b) => b.includes(`${x.ten}: LT2`)).length === 1), ds.join('\n'));
    assert(cau[6] - cau[4] <= 1, `số câu: ${cau}`);
  });
}
