/**
 * PHÉP KIỂM ĐỢT 57b (N532, N261; `docs/superpowers/specs/2026-12-28-dot-57/ke-hoach.md`): GV lớp mới đọc trước bàn giao ở dải Sắp chuyển.
 * Đi qua đường API thật (mã 200 / 403); không nới quyền ghi ở đường nào.
 */
export async function runDot57bTests(t: any) {
  const { assert, conn, P, TODAY, addDays } = t;
  const checkAsync = t.checkAsync as (ten: string, fn: () => Promise<void>) => Promise<void>;
  console.log('\nĐợt 57b · GV lớp mới đọc trước bàn giao');
  const { chayTrongRequest, xoaNho }: any = await import('../platform/nguCanhRequest.ts');
  const { mondayOf, ensurePeriod }: any = await import('../platform/week.ts');
  const { loadPrincipal }: any = await import('../permissions.ts');
  const { createApp }: any = await import('../app.ts');
  const intake: any = await import('../classes/intake.ts');
  const lenh: any = await import('../classes/lenhChuyen.ts');
  const bg: any = await import('../classes/banGiao.ts');
  const dai: any = await import('../classes/daiChuyenLop.ts');
  const dichSvc: any = await import('../dich/dich.ts');
  const accounts: any = await import('../platform/accounts.ts');
  const bang = (a: unknown, b: unknown, ten: string) => assert(JSON.stringify(a) === JSON.stringify(b), `${ten}: ${JSON.stringify(a)} ≠ ${JSON.stringify(b)}`);
  const get = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const them = (sql: string, ...a: unknown[]) => Number(conn.prepare(sql).run(...a).lastInsertRowid);
  const NOW = new Date().toISOString(), T2 = mondayOf(TODAY) as string, SAU = addDays(T2, 7) as string, QL = P.mbManager;
  const MB = get(`SELECT id FROM branches WHERE code = 'MB'`).id as number;
  let seq = 0;
  const lop = () => {
    const start = addDays(T2, -70);
    return intake.createClass(P.admin, { code: `MB D57B-${++seq}`, branchId: MB, kind: 'FT', isFastTrack: true, route: 'LT1', startDate: start, startPeriodId: ensurePeriod(start).id }).id as number;
  };
  const em = (classId: number) => {
    seq += 1; const bd = addDays(T2, -70);
    const sid = them(`INSERT INTO students (student_code, full_name, normalized_name, branch_id, status, created_at) VALUES (?,?,?,?, 'active', ?)`, `PISA-D57B-${seq}`, `Học viên D57B ${seq}`, `hoc vien d57b ${seq}`, MB, NOW);
    them(`INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?,?, 'active', ?, ?)`, sid, classId, bd, NOW);
    them(`INSERT INTO learning_cycles (student_id, seq, route, programme_code, target_score, start_period_id, started_at, status, created_at) VALUES (?,1,'LT1','FT',6.5,?,?, 'active', ?)`, sid, ensurePeriod(bd).id, bd, NOW);
    xoaNho(); return sid;
  };
  const nguoi = (role = 'teacher') => accounts.createAccount(P.admin, { email: `d57b.${++seq}${accounts.EMAIL_SUFFIX}`, password: 'matkhau-d57b', fullName: `Người D57B ${seq}`, roles: [{ role, branches: ['MB'] }] }).userId as number;
  const ten = (u: number) => get('SELECT full_name n FROM users WHERE id = ?', u).n as string;
  const gan = (l: number, u: number, skill: string | null = null) => them(
    `INSERT INTO teacher_assignments (user_id, class_id, skill, is_core, effective_from, status, created_at) VALUES (?,?,?,?,'2026-01-01','active',?)`, u, l, skill, skill === null ? 1 : 0, NOW);
  const chuyen = (tu: number, den: number, sid: number) => {
    const r = lenh.raLenh(QL, { lopNguonId: tu, boiCanh: 'giua-khoa', tuanChung: null, dongs: [{ studentId: sid, huong: 'chuyen_lop', toClassId: den, tuan: SAU }] }); xoaNho();
    assert(!r.failed?.length, `ra lệnh: ${JSON.stringify(r.failed)}`);
    return get('SELECT id FROM lenh_chuyen_lop WHERE student_id = ? ORDER BY id DESC', sid).id as number;
  };
  /** Lớp cũ `cu` (GVCN dạy W, S; GV Listening; GV Reading), lớp đến `moi` và lớp thứ ba `ba`, GV khác hết. */
  const canh = () => {
    const [cu, moi, ba] = [lop(), lop(), lop()], [cn, gl, gr, cnMoi, bmMoi, cnBa] = [nguoi(), nguoi(), nguoi(), nguoi(), nguoi(), nguoi()];
    gan(cu, cn); for (const k of ['writing1', 'writing2', 'speaking']) gan(cu, cn, k); gan(cu, gl, 'listening'); gan(cu, gr, 'reading');
    gan(moi, cnMoi); for (const k of ['reading', 'writing1', 'writing2', 'speaking']) gan(moi, cnMoi, k); gan(moi, bmMoi, 'listening');
    gan(ba, cnBa); xoaNho();
    return { cu, moi, ba, cn, gl, gr, cnMoi, bmMoi, cnBa };
  };
  const PR = { phase: 'running', finalWeekStart: null, startWeekStart: null, totalWeeks: null } as any;
  const dongDai = (u: number, l: number, lenhId: number) => { xoaNho(); return dai.daiLop(loadPrincipal(u), l, { pr: PR, ft: true, ct: 'FT' }).sapChuyen.find((x: any) => x.lenhId === lenhId); };

  const may = createApp().listen(0);
  const goc = `http://127.0.0.1:${(may.address() as any).port}/api`, ck = new Map<number, string>();
  const goi = async (u: number, method: string, url: string, body?: unknown): Promise<{ status: number; json: any }> => {
    if (!ck.has(u)) {
      const s = await fetch(`${goc}/demo/session`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ userId: u }) });
      ck.set(u, (s.headers.get('set-cookie') ?? '').split(';')[0]);
    }
    const r = await fetch(`${goc}${url}`, { method, headers: { 'content-type': 'application/json', cookie: ck.get(u)! }, body: body === undefined ? undefined : JSON.stringify(body) });
    return { status: r.status, json: await r.json().catch(() => null) };
  };
  /** Đường nút "Đọc bàn giao" ở dải của lớp đến `den`. */
  const doc = (u: number, cu: number, den: number, lenhId?: number) => goi(u, 'GET', `/lenh-chuyen/ban-giao?lop=${cu}&dich=${den}&sap=1${lenhId ? `&lenh=${lenhId}` : ''}`);
  const NHAP = 'Chữ nháp của GVCN, chưa xác nhận.';

  try {
    await checkAsync('57b-1 · viết một môn: GVCN và GV bộ môn lớp đến đọc 200, đúng môn đã viết, phần còn lại có tên người đang chờ; chữ nháp GVCN và phần tự điền không ra', async () => {
      const c = canh(), id = chuyen(c.cu, c.moi, em(c.cu));
      for (const u of [c.cnMoi, c.bmMoi]) {
        const r = await doc(u, c.cu, c.moi, id);
        assert(r.status === 200 && r.json.ds.length === 1 && r.json.ds[0].mon.length > 0 && r.json.ds[0].mon.every((m: any) => !m.noiDung && m.gvbm.length), `chưa ai viết: ${r.status} ${JSON.stringify(r.json?.ds?.[0]?.mon)}`);
      }
      bg.ghiMon(loadPrincipal(c.gl), id, 'listening', 'Nghe ổn.'); bg.luuNhapNhanXet(loadPrincipal(c.cn), id, NHAP); xoaNho();
      for (const u of [c.cnMoi, c.bmMoi]) {
        const r = await doc(u, c.cu, c.moi, id), e = r.json?.ds?.[0];
        assert(r.status === 200, `đọc: ${r.status}`);
        bang(e.mon.filter((m: any) => m.noiDung).map((m: any) => [m.ma, m.noiDung]), [['listening', 'Nghe ổn.']], 'môn đã viết');
        bang([e.mon.find((m: any) => m.ma === 'reading').gvbm, e.mon.find((m: any) => m.ma === 'speaking').gvbm, e.choGvcn], [[ten(c.gr)], [ten(c.cn)], ten(c.cn)], 'chờ ai');
        assert(!JSON.stringify(r.json).includes(NHAP) && e.nhanXetChung === null, 'lộ chữ nháp GVCN');
        bang([e.tuDien, e.diemMon, e.xacNhan], [null, null, null], 'chỉ phần đã viết');
        bang([r.json.nguoiXem.monGhi, r.json.nguoiXem.xacNhan, r.json.nguoiXem.ql, r.json.nguoiXem.xemTuNguon, e.suaDuoc, e.mon.some((m: any) => m.canGhi)], [[], false, false, false, false, false], 'chỉ xem');
        bang([dongDai(u, c.moi, id).doc, dongDai(u, c.moi, id).cho.some((x: any) => x.toi)], [true, false], 'dải có nút Đọc');
      }
      /* Dải và phiếu gọi cùng tên. */
      const x = dongDai(c.cnMoi, c.moi, id), e = (await doc(c.cnMoi, c.cu, c.moi, id)).json.ds[0];
      for (const y of x.cho) bang(y.mon ? e.mon.find((m: any) => m.ma === y.mon).gvbm : [e.choGvcn], [y.ten], `tên chờ ${y.mon}`);
      /* Câu chờ làm lại (Head đổi quyết định) chưa tính là đã ghi; HV tạm dừng thì vẫn có tên GV từng môn. */
      conn.prepare('UPDATE ban_giao_mon SET lam_lai = 1 WHERE lenh_id = ?').run(id); xoaNho();
      const ll = (await doc(c.cnMoi, c.cu, c.moi, id)).json.ds[0].mon.find((m: any) => m.ma === 'listening');
      bang([ll.noiDung, ll.lamLai, ll.gvbm], [null, false, [ten(c.gl)]], 'câu chờ làm lại');
      conn.prepare('UPDATE ban_giao_mon SET lam_lai = 0 WHERE lenh_id = ?').run(id);
      conn.prepare(`UPDATE students SET status = 'inactive' WHERE id = ?`).run(e.studentId); xoaNho();
      const nghi = (await doc(c.cnMoi, c.cu, c.moi, id)).json.ds[0];
      bang([nghi.mon.find((m: any) => m.ma === 'reading').gvbm, nghi.choGvcn], [[ten(c.gr)], ten(c.cn)], 'HV tạm dừng');
      conn.prepare(`UPDATE students SET status = 'active' WHERE id = ?`).run(e.studentId); xoaNho();
      /* GVCN xác nhận: đọc đủ như trước 57b. Mở lại: nhận xét lại là nháp, không ra. */
      bg.xacNhanBanGiao(loadPrincipal(c.cn), id, 'Học đều, PH nghe máy buổi tối.'); xoaNho();
      const du = (await doc(c.bmMoi, c.cu, c.moi, id)).json.ds[0];
      assert(du.nhanXetChung.startsWith('Học đều') && du.xacNhan && du.tuDien && du.choGvcn === undefined, 'đã xác nhận');
      bg.moLaiBanGiao(loadPrincipal(c.cn), id); xoaNho();
      const lai = (await doc(c.bmMoi, c.cu, c.moi, id)).json.ds[0];
      bang([lai.nhanXetChung, lai.xacNhan, lai.choGvcn, JSON.stringify(lai).includes('Học đều')], [null, null, ten(c.cn), false], 'mở lại');
    });

    await checkAsync('57b-2 · việc đã giao người khác, đổi GV sau quyết định: phiếu đọc trước gọi đúng tên người có việc, như dải', async () => {
      const c = canh(), id = chuyen(c.cu, c.moi, em(c.cu)), [thay, r2, cn2] = [nguoi(), nguoi(), nguoi()], MAI = addDays(TODAY, 1);
      them(`INSERT INTO viec_ban_giao_mon (lop_id, mon, phu_trach_id, trang_thai, tao_luc) VALUES (?, 'listening', ?, 'mo', ?)`, c.cu, thay, NOW);
      for (const [u, moi, sk] of [[c.gr, r2, 'reading'], [c.cn, cn2, null]] as const) {
        conn.prepare(`UPDATE teacher_assignments SET status = 'ended', effective_to = ? WHERE class_id = ? AND user_id = ? AND ${sk ? `skill = '${sk}'` : 'is_core = 1'}`).run(MAI, c.cu, u);
        them(`INSERT INTO teacher_assignments (user_id, class_id, skill, is_core, effective_from, status, created_at) VALUES (?,?,?,?,?,'active',?)`, moi, c.cu, sk, sk ? 0 : 1, MAI, NOW);
      }
      xoaNho();
      const e = (await doc(c.cnMoi, c.cu, c.moi, id)).json.ds[0], x = dongDai(c.cnMoi, c.moi, id);
      bang([e.mon.find((m: any) => m.ma === 'listening').gvbm, e.mon.find((m: any) => m.ma === 'reading').gvbm, e.choGvcn], [[ten(thay)], [ten(c.gr)], ten(c.cn)], 'phiếu');
      for (const y of x.cho) bang(y.mon ? e.mon.find((m: any) => m.ma === y.mon).gvbm : [e.choGvcn], [y.ten], `dải ${y.mon}`);
    });

    await checkAsync('57b-3 · mọi đường ghi vẫn 403 với GV lớp đến (phiếu đang viết, phiếu mở lại, phiếu đã xác nhận), dữ liệu không đổi', async () => {
      const c = canh(), sid = em(c.cu), id = chuyen(c.cu, c.moi, sid);
      bg.ghiMon(loadPrincipal(c.gl), id, 'listening', 'Nghe ổn.'); xoaNho();
      const chup = () => JSON.stringify([get('SELECT * FROM lenh_chuyen_lop WHERE id = ?', id), conn.prepare('SELECT * FROM ban_giao_mon WHERE lenh_id = ? ORDER BY id').all(id)]);
      const GHI: [string, string, unknown][] = [
        ['PUT', 'ban-giao-mon', { mon: 'listening', noiDung: 'x' }], ['PUT', 'ban-giao-mon', { mon: 'reading', noiDung: 'x' }], ['POST', 'ban-giao-mon/go-chen', { mon: 'listening', noiDung: 'Nghe ổn.' }],
        ['POST', 'ban-giao-mon/bo', { mon: 'reading', bo: true }], ['POST', 'xac-nhan', { nhanXetChung: 'Nhận xét đủ dài.' }], ['PUT', 'nhan-xet-nhap', { nhanXetChung: 'Nhận xét đủ dài.' }],
        ['PUT', 'ban-giao', { nhanXetChung: 'Nhận xét đủ dài.' }], ['POST', 'mo-lai', {}], ['POST', 'mo-lai/hoan-tac', {}], ['POST', 'huy', {}],
      ];
      const thu = async (canh2: string, la400: Record<string, number>) => {
        const truoc = chup();
        for (const u of [c.cnMoi, c.bmMoi]) {
          for (const [m, d, b] of GHI) { const r = await goi(u, m, `/lenh-chuyen/${id}/${d}`, b); assert(r.status === (la400[d] ?? 403), `${canh2} ${m} ${d}: ${r.status}`); }
          assert((await goi(u, 'PATCH', `/lenh-chuyen/${id}`, { huong: 'chuyen_lop', toClassId: c.ba, tuan: SAU })).status === 403, `${canh2} PATCH`);
        }
        assert(chup() === truoc, `${canh2}: dữ liệu đổi`);
      };
      /* 400 / 409: đường đó chặn vì trạng thái phiếu trước khi xét quyền, như trước 57b; không ghi gì. */
      await thu('đang viết', { 'ban-giao': 400, 'mo-lai/hoan-tac': 409 });
      bg.xacNhanBanGiao(loadPrincipal(c.cn), id, 'Học đều, PH nghe máy buổi tối.'); xoaNho();
      await thu('đã xác nhận', { 'mo-lai/hoan-tac': 409 });
      bg.moLaiBanGiao(loadPrincipal(c.cn), id); xoaNho();
      await thu('mở lại', { 'ban-giao': 400 });
    });

    await checkAsync('57b-4 · ngoài GV lớp đến thì như cũ: GV lớp thứ ba, BPXL 403; đường đọc một phiếu và nút Dịch vẫn chờ xác nhận', async () => {
      const c = canh(), id = chuyen(c.cu, c.moi, em(c.cu)), bpxl = nguoi('scheduler');
      bg.ghiMon(loadPrincipal(c.gl), id, 'listening', 'Nghe ổn.'); bg.luuNhapNhanXet(loadPrincipal(c.cn), id, NHAP); xoaNho();
      const mon = get('SELECT id FROM ban_giao_mon WHERE lenh_id = ?', id).id as number;
      for (const [u, ai] of [[c.cnBa, 'GV lớp thứ ba'], [bpxl, 'BPXL']] as const) {
        for (const den of [c.moi, c.ba]) assert([403, 200].includes((await doc(u, c.cu, den, id)).status) && !(await doc(u, c.cu, den, id)).json?.ds?.length, `${ai} đọc theo lớp ${den}`);
        assert((await doc(u, c.cu, c.moi, id)).status === 403 && (await doc(u, c.cu, c.moi)).status === 403, `${ai} đọc được phiếu`);
        assert((await goi(u, 'GET', `/lenh-chuyen/${id}/ban-giao`)).status === 403, `${ai} đọc một phiếu`);
      }
      assert(!dongDai(bpxl, c.moi, id).doc && !dongDai(bpxl, c.cu, id).doc, 'BPXL có nút Đọc');
      assert((await goi(c.cnMoi, 'GET', `/lenh-chuyen/${id}/ban-giao`)).status === 403 && (await goi(c.cnMoi, 'GET', `/lenh-chuyen/ban-giao?lop=${c.cu}`)).status === 403, 'đường khác cũng mở');
      /* Nút Dịch đọc thẳng cột nháp sau khi hỏi quyền đọc phiếu: không được mở theo. */
      const { moXemCaCn }: any = await import('../permissions.ts');
      for (const [b, i, cot] of [['lenh_chuyen_lop', id, 'nhan_xet_chung'], ['ban_giao_mon', mon, 'noi_dung']] as const) {
        xoaNho(); let ma = 200;
        try { dichSvc.NGUON_DICH[b].doc(moXemCaCn(loadPrincipal(c.cnMoi)), i, cot, null, null); } catch (e: any) { ma = e.status; }
        assert(ma === 403, `dịch ${b}: ${ma}`);
      }
    });

    await checkAsync('57b-5 · N261: hai HV cùng lớp nguồn đi hai lớp, GV mỗi lớp chỉ thấy HV vào lớp mình', async () => {
      const c = canh(), [s1, s2] = [em(c.cu), em(c.cu)], l1 = chuyen(c.cu, c.moi, s1), l2 = chuyen(c.cu, c.ba, s2);
      for (const l of [l1, l2]) bg.ghiMon(loadPrincipal(c.gl), l, 'listening', `Câu của lệnh ${l}.`);
      xoaNho();
      for (const [u, den, minh, kia, sKia] of [[c.cnMoi, c.moi, l1, l2, s2], [c.bmMoi, c.moi, l1, l2, s2], [c.cnBa, c.ba, l2, l1, s1]] as const) {
        const r = await doc(u, c.cu, den);
        bang([r.status, r.json.ds.map((e: any) => e.lenhId), r.json.tong], [200, [minh], 1], 'cả danh sách');
        assert(!JSON.stringify(r.json).includes(`Câu của lệnh ${kia}`) && !JSON.stringify(r.json).includes(ten2(sKia)), 'lộ HV kia');
        const denKia = den === c.moi ? c.ba : c.moi;
        for (const [d, l] of [[den, kia], [denKia, kia], [denKia, minh]] as const) assert((await doc(u, c.cu, d, l)).status === 403, `đọc phiếu HV kia: lớp ${d}, lệnh ${l}`);
      }
    });

    await checkAsync('57b-6 · huỷ quyết định, đổi lớp đích, thôi dạy lớp đến: hết đọc ngay; tới tuần chuyển thì đọc như cũ', async () => {
      const c = canh(), id = chuyen(c.cu, c.moi, em(c.cu)), id2 = chuyen(c.cu, c.moi, em(c.cu)), id3 = chuyen(c.cu, c.moi, em(c.cu));
      const ma = async (u: number, den: number, l: number) => (await doc(u, c.cu, den, l)).status;
      bang([await ma(c.cnMoi, c.moi, id), await ma(c.cnMoi, c.moi, id2), await ma(c.cnMoi, c.moi, id3)], [200, 200, 200], 'trước khi đổi');
      lenh.huyLenh(QL, id, 'Đổi ý'); xoaNho();
      bang([await ma(c.cnMoi, c.moi, id), await ma(c.bmMoi, c.moi, id), dongDai(c.cnMoi, c.moi, id)], [410, 410, undefined], 'huỷ: vẫn không đọc được, báo đã huỷ (Đợt 61 ý 27)');
      assert((await goi(QL.userId, 'PATCH', `/lenh-chuyen/${id2}`, { huong: 'chuyen_lop', toClassId: c.ba, tuan: SAU })).status === 200, 'Head đổi lớp đích');
      xoaNho();
      const moiNhat = get(`SELECT id FROM lenh_chuyen_lop WHERE student_id = (SELECT student_id FROM lenh_chuyen_lop WHERE id = ?) AND trang_thai = 'cho' ORDER BY id DESC`, id2).id as number;
      bang([await ma(c.cnMoi, c.moi, id2), await ma(c.bmMoi, c.moi, moiNhat), await ma(c.cnMoi, c.ba, moiNhat), await ma(c.cnBa, c.ba, moiNhat)], [403, 403, 403, 200], 'đổi lớp đích');
      conn.prepare(`UPDATE teacher_assignments SET status = 'ended', effective_to = ? WHERE class_id = ? AND user_id = ?`).run(TODAY, c.moi, c.bmMoi); xoaNho();
      bang([await ma(c.bmMoi, c.moi, id3), await ma(c.cnMoi, c.moi, id3)], [403, 200], 'thôi dạy lớp đến');
      conn.prepare(`UPDATE lenh_chuyen_lop SET trang_thai = 'da_chuyen' WHERE id = ?`).run(id3); xoaNho();
      const r = await goi(c.cnMoi, 'GET', `/lenh-chuyen/${id3}/ban-giao`);
      assert(r.status === 200 && r.json.ds[0].tuDien && r.json.ds[0].choGvcn === undefined, 'đã chuyển');
    });

    await checkAsync('57b-7 · người ở lớp cũ và Head mở một HV từ dải lớp đến: chỉ HV đó, đủ nội dung như cũ; số câu của phiếu không tăng theo HV', async () => {
      const c = canh(), ids = Array.from({ length: 6 }, () => chuyen(c.cu, c.moi, em(c.cu)));
      bg.luuNhapNhanXet(loadPrincipal(c.cn), ids[0], NHAP); xoaNho();
      const r = await doc(QL.userId, c.cu, c.moi, ids[0]);
      bang([r.status, r.json.ds.map((e: any) => e.lenhId), r.json.ds[0].nhanXetChung, !!r.json.ds[0].tuDien, r.json.ds[0].choGvcn], [200, [ids[0]], NHAP, true, undefined], 'Head');
      const dem = (chon?: number) => {
        const p = loadPrincipal(c.cnMoi); xoaNho(); let n = 0; const goc2 = conn.prepare.bind(conn);
        (conn as any).prepare = (s: string) => { n += 1; return goc2(s); };
        try { chayTrongRequest('GET', () => bg.phieuBanGiao(p, { lopNguonId: c.cu, dich: c.moi, sap: true, chon })); } finally { (conn as any).prepare = goc2; }
        return n;
      };
      dem(); const [mot, sau] = [dem(ids[0]), dem()];
      console.log(`      (câu của phiếu đọc trước: 1 HV ${mot} · 6 HV ${sau})`);
      assert(mot === sau && mot <= 20, `câu: ${mot} / ${sau}`);
    });

    await checkAsync('57b-8 · ô "Writing cũ" theo cùng luật: câu chờ làm lại, câu của môn đã bỏ khỏi bàn giao không ra khi đọc trước (security-review)', async () => {
      const c = canh(), id = chuyen(c.cu, c.moi, em(c.cu)), CU = 'Câu Writing chung viết cho lớp trước.';
      them(`INSERT INTO ban_giao_mon (lenh_id, mon, noi_dung, nguoi_ghi, dien_thay, ghi_luc) VALUES (?, 'writing', ?, ?, 0, ?)`, id, CU, c.cn, NOW); xoaNho();
      const doi = (sql: string, ...a: unknown[]) => { conn.prepare(sql).run(...a); xoaNho(); };
      const lo = async () => JSON.stringify((await doc(c.cnMoi, c.cu, c.moi, id)).json).includes(CU);
      assert(await lo(), 'câu cũ còn hiệu lực: đọc được');
      doi('UPDATE ban_giao_mon SET lam_lai = 1 WHERE lenh_id = ?', id);
      assert(!(await lo()), 'lộ câu chờ làm lại');
      doi('UPDATE ban_giao_mon SET lam_lai = 0 WHERE lenh_id = ?', id);
      doi(`UPDATE classes SET programme_code = 'FOU', is_fast_track = 0 WHERE id = ?`, c.cu);
      assert(await lo(), 'lớp thường: câu Writing là phần môn');
      doi(`UPDATE lenh_chuyen_lop SET mon_bo = '["writing"]' WHERE id = ?`, id);
      assert((await doc(c.cnMoi, c.cu, c.moi, id)).status === 200 && !(await lo()), 'lộ câu của môn đã bỏ');
    });
  } finally { may.close(); }

  function ten2(sid: number) { return get('SELECT full_name n FROM students WHERE id = ?', sid).n as string; }
}
