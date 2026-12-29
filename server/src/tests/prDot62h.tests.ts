/**
 * PHÉP KIỂM ĐỢT 62h (N542, chủ SP 29/12): Lịch sử ghi đúng ai làm. Gọi qua HTTP như web.
 *  1 · hẹn tới tuần do hệ thống thi hành → "Hệ thống · theo hẹn của [người hẹn]" (Bước tiếp, chuyển lớp, Quay lại học, đổi phân công), id người thật giữ nguyên, tin cũng vậy;
 *      "Ngay bây giờ" vẫn tên người bấm · 2 · mọi lần sửa ô của lịch hẹn hiện cũ → mới, cả dòng ghi trước đợt này · 3 · không còn "Bước tiếp: trống → true", một lượt một khối ·
 *  4 · bấm nhanh: ô lưu ngay gửi lần lượt, lần sau mang đủ lựa chọn mới nhất, lỗi không mất lựa chọn.
 */
export async function runPrDot62hTests(t: any) {
  const { checkAsync, check, assert, conn, P, TODAY, addDays } = t;
  console.log('\nĐợt 62h · Lịch sử ghi đúng ai làm');
  const intake: any = await import('../classes/intake.ts');
  const week: any = await import('../platform/week.ts');
  const accounts: any = await import('../platform/accounts.ts');
  const { getConfig, setConfig } = await import('../demoConfig.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  const lenhKck: any = await import('../classes/lenhChuyen.ts');
  const { createApp } = await import('../app.ts');
  const { xoaNho, soCauSql, chayTrongRequest } = await import('../platform/nguCanhRequest.ts') as any;
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const one = (sql: string, ...a: unknown[]) => all(sql, ...a)[0];
  const MB = one(`SELECT id FROM branches WHERE code = 'MB'`).id as number;
  const NOW = new Date().toISOString();
  const T2 = week.mondayOf(TODAY) as string, TUAN_SAU = addDays(T2, 7) as string;
  let seq = 0;
  const nguoi = (role: string) => {
    seq += 1;
    return accounts.createAccount(P.admin, { email: `d62h.${seq}${accounts.EMAIL_SUFFIX}`, password: 'matkhau-dot62h', fullName: `Thử D62h ${seq}`, roles: [{ role, branches: ['MB'] }] }).userId as number;
  };
  const ten = (id: number) => one('SELECT full_name t FROM users WHERE id = ?', id).t as string;
  const TVV = nguoi('consultant'), HEAD = nguoi('manager');
  const lop = (route = 'LT1') => {
    seq += 1;
    const start = addDays(T2, -70);
    const l = intake.createClass(P.admin, { code: `MB H62-${seq}`, branchId: MB, kind: 'FT', isFastTrack: true, route, startDate: start, startPeriodId: week.ensurePeriod(start).id }).id as number;
    const g = nguoi('teacher');
    conn.prepare(`INSERT INTO teacher_assignments (user_id, class_id, skill, is_core, effective_from, status, created_at) VALUES (?,?,NULL,1,'2026-01-01','active',?)`).run(g, l, NOW);
    return { id: l, gvcn: g, ma: one('SELECT code FROM classes WHERE id = ?', l).code as string };
  };
  const em = (classId: number) => {
    seq += 1;
    const bd = addDays(T2, -70);
    const sid = Number(conn.prepare(`INSERT INTO students (student_code, full_name, normalized_name, branch_id, status, consultant_user_id, created_at) VALUES (?,?,?,?, 'active', ?, ?)`)
      .run(`PISA-H62-${seq}`, `Học viên H62 ${seq}`, `hoc vien h62 ${seq}`, MB, TVV, NOW).lastInsertRowid);
    conn.prepare(`INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?,?, 'active', ?, ?)`).run(sid, classId, bd, NOW);
    const cy = Number(conn.prepare(`INSERT INTO learning_cycles (student_id, seq, route, programme_code, target_score, start_period_id, started_at, status, created_at) VALUES (?,1,'LT1','FT',6.5,?,?, 'active', ?)`)
      .run(sid, week.ensurePeriod(bd).id, bd, NOW).lastInsertRowid);
    return { sid, cy };
  };
  type Goi = (ai: number, url: string, body?: unknown, method?: string) => Promise<any>;
  async function vaoNgay(ngay: string, fn: (goi: Goi) => Promise<void>) {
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
    try { setConfig('demo_date', ngay); xoaNho(); sangNgay(); await fn(goi); } finally { may.close(); setConfig('demo_date', cu); xoaNho(); sangNgay(); }
  }
  const coKetQua = async (goi: Goi, l = lop()) => {
    const e = em(l.id);
    await goi(l.gvcn, `/cycles/${e.cy}/outcome`, { ngayThi: addDays(TODAY, -5), l: 7, r: 6.5, w: 6, s: 6.5 }, 'PUT');
    return { ...e, lop: l };
  };
  const maxNk = () => (one('SELECT MAX(id) n FROM audit_logs').n ?? 0) as number;
  /** Đường đọc thật nào cũng thi hành hẹn tới tuần trước (`quetLenhDenHan`). */
  const quet = (goi: Goi, cy: number) => goi(HEAD, `/cycles/${cy}/buoc-tiep`);
  const lichSu = (goi: Goi, sid: number) => goi(HEAD, `/lich-su?loai=hv&id=${sid}`).then((r) => r.dong as any[]);
  const chu = (d: any) => `${d.nguoi} | ${d.nguon ?? ''} | ${d.truong.map((x: any) => `${x.ten}: ${x.cu ?? 'trống'} → ${x.moi ?? 'trống'}`).join('; ')}`;
  const theo = (id: number) => `Hệ thống · theo hẹn của ${ten(id)}`;
  const MON = { r: ['reading', 'writing1', 'writing2', 'speaking'], cuoi: ['listening', 'reading', 'writing1', 'writing2'] };

  /* Chuỗi thật ngày 28/12 (tên giả): TVV hẹn Học tiếp sang lớp khác, bỏ L; Head đổi về giữ lớp, rồi đổi Môn học ba lần; tới tuần hệ thống thi hành. */
  let c: any, dich: any;
  await checkAsync('D62h-1 · sửa lịch hẹn: mỗi lần sửa ô một dòng, đúng người, cũ → mới (Lớp, Môn học, Target, Thi tiếp); Bước tiếp không đổi thì không lặp', async () => {
    await vaoNgay(TODAY, async (goi) => {
      c = await coKetQua(goi); dich = lop();
      const chon = (ai: number, o: any) => goi(ai, `/cycles/${c.cy}/buoc-tiep`, { chon: 'hoc_tiep', batDau: TUAN_SAU, ...o });
      await chon(TVV, { lopMoiId: dich.id, monDangKy: MON.r });
      await chon(HEAD, { monDangKy: MON.r, sua: true });
      await chon(HEAD, { monDangKy: ['writing1', 'writing2', 'speaking'], sua: true });
      await chon(HEAD, { monDangKy: MON.cuoi, sua: true, mucTieu: '7.0', thiTiep: addDays(TODAY, 60).slice(0, 7) });
      const ds = (await lichSu(goi, c.sid)).filter((d) => d.truong.some((x: any) => ['Bước tiếp', 'Lớp', 'Môn học'].includes(x.ten))).map(chu);
      const thang = addDays(TODAY, 60).slice(0, 7).split('-').reverse().join('/');
      assert(ds.length === 4, `${ds.length} dòng:\n${ds.join('\n')}`);
      assert(ds[0] === `${ten(HEAD)} |  | Môn học: W1 · W2 · S → L · R · W1 · W2; Target: Giữ như cũ → 7.0; Thi tiếp: trống → ${thang}`, ds[0]);
      assert(ds[1] === `${ten(HEAD)} |  | Môn học: R · W1 · W2 · S → W1 · W2 · S`, ds[1]);
      assert(ds[2] === `${ten(HEAD)} |  | Lớp: ${dich.ma} → Giữ như cũ`, ds[2]);
      assert(ds[3].startsWith(`${ten(TVV)} |  | Bước tiếp: trống → Học tiếp; Hẹn bắt đầu: trống → `) && ds[3].endsWith(`; Lớp: trống → ${dich.ma}; Môn học: trống → R · W1 · W2 · S`), ds[3]);
      /* Panel Bước tiếp mở Lịch sử theo lộ trình: cùng các ô. */
      const tt = (await goi(HEAD, `/lich-su?loai=thi-that&id=${c.cy}`)).dong.map(chu);
      assert(tt.some((x: string) => x.includes(`Lớp: ${dich.ma} → Giữ như cũ`)) && tt.some((x: string) => x.includes('Môn học: R · W1 · W2 · S → W1 · W2 · S')), tt.join('\n'));
      const loc = (await goi(HEAD, `/lich-su?loai=hv&id=${c.sid}&loc=trang-thai`)).dong.flatMap((d: any) => d.truong.map((x: any) => x.ten));
      assert(!loc.includes('Môn học') && !loc.includes('Lớp'), `lọc Trạng thái: ${loc}`);
    });
  });

  await checkAsync('D62h-2 · tới tuần: một khối "Hệ thống · theo hẹn của [người lưu hẹn]", không "true", không tên người như thể vừa bấm; id người thật giữ nguyên; môn áp đúng lần lưu cuối', async () => {
    const truoc = maxNk();
    await vaoNgay(TUAN_SAU, async (goi) => {
      await quet(goi, c.cy);
      const ds = (await lichSu(goi, c.sid)).filter((d) => d.id > truoc);
      assert(!one('SELECT buoc_tiep_hen h FROM learning_cycles WHERE id = ?', c.cy).h, 'hẹn đã thi hành');
      const nk = all(`SELECT action, actor_user_id a FROM audit_logs WHERE id > ? AND entity_type = 'learning_cycle' AND entity_id = ?`, truoc, c.cy);
      assert(nk.length >= 2 && nk.every((x) => x.a === HEAD), `người thật giữ nguyên: ${JSON.stringify(nk)}`);
      assert(ds.length === 1, `${ds.length} khối:\n${ds.map(chu).join('\n')}`);
      assert(ds[0].nguoi === theo(HEAD) && ds[0].nguon === 'Học tiếp', chu(ds[0]));
      assert(ds[0].truong.some((x: any) => x.ten === 'Môn học' && x.moi === 'L · R · W1 · W2'), chu(ds[0]));
      const tat = (await lichSu(goi, c.sid)).flatMap((d) => d.truong).filter((x: any) => x.cu === 'true' || x.moi === 'true');
      assert(!tat.length, `còn "true": ${JSON.stringify(tat)}`);
    });
  });

  await checkAsync('D62h-3 · Lộ trình mới hẹn (giữ lớp): Học lại nhiều nhật ký vẫn một khối, không "true"; "Ngay bây giờ" do người bấm vẫn ghi tên người', async () => {
    let a: any, b: any;
    await vaoNgay(TODAY, async (goi) => {
      a = await coKetQua(goi); b = await coKetQua(goi);
      await goi(HEAD, `/cycles/${a.cy}/buoc-tiep`, { chon: 'lo_trinh_moi', batDau: TUAN_SAU });
      const m = maxNk();
      await goi(HEAD, `/cycles/${b.cy}/buoc-tiep`, { chon: 'lo_trinh_moi', batDau: 'ngay' });
      const ngay = (await lichSu(goi, b.sid)).filter((d) => d.id > m);
      assert(ngay.length && ngay.every((d) => d.nguoi === ten(HEAD)), ngay.map(chu).join('\n'));
      assert(!ngay.some((d) => d.truong.some((x: any) => x.moi === 'true' || x.cu === 'true')), ngay.map(chu).join('\n'));
    });
    const m = maxNk();
    await vaoNgay(TUAN_SAU, async (goi) => {
      await quet(goi, a.cy);
      const ds = (await lichSu(goi, a.sid)).filter((d) => d.id > m);
      assert(ds.length === 1 && ds[0].nguoi === theo(HEAD) && ds[0].nguon === 'Lộ trình mới', ds.map(chu).join('\n'));
      assert(!ds[0].truong.some((x: any) => x.moi === 'true'), chu(ds[0]));
      assert(!ds[0].truong.some((x: any) => x.ten === 'Lưu trữ' || x.ten === 'Trạng thái'), `HV vẫn đang học, không lưu trữ: ${chu(ds[0])}`);
    });
  });

  await checkAsync('D62h-4 · chuyển lớp hẹn tuần của hai người ra lệnh cùng lớp: mỗi HV ghi đúng người hẹn của mình; chuyển ngay thì tên người; tin gửi lúc thi hành không ghi "[tên] đã"', async () => {
    const L = lop(), D = lop(), H2 = nguoi('manager');
    const x1 = em(L.id), x2 = em(L.id), x3 = em(L.id);
    const m0 = maxNk();
    await vaoNgay(TODAY, async (goi) => {
      const lenh = (ai: number, sid: number, tuan: string) => goi(ai, `/students/${sid}/transfer`, { huong: 'chuyen_lop', toClassId: D.id, tuan, lyDo: 'Thử 62h' });
      await lenh(HEAD, x1.sid, TUAN_SAU); await lenh(H2, x2.sid, TUAN_SAU); await lenh(H2, x3.sid, TODAY);
      const ngay = (await lichSu(goi, x3.sid)).filter((d) => d.id > m0);
      assert(ngay.length && ngay.every((d) => d.nguoi === ten(H2)), ngay.map(chu).join('\n'));
    });
    const m = maxNk(), tin0 = one('SELECT COALESCE(MAX(id), 0) n FROM notifications').n;
    await vaoNgay(TUAN_SAU, async (goi) => {
      await quet(goi, x1.cy);
      const a = (await lichSu(goi, x1.sid)).filter((d) => d.id > m), b = (await lichSu(goi, x2.sid)).filter((d) => d.id > m);
      assert(a.length === 1 && a[0].nguoi === theo(HEAD) && a[0].nguon === 'Chuyển lớp', a.map(chu).join('\n'));
      assert(b.length === 1 && b[0].nguoi === theo(H2), b.map(chu).join('\n'));
      const tin = all('SELECT title FROM notifications WHERE id > ?', tin0).map((r) => r.title as string).filter((s) => s.startsWith(`${ten(HEAD)} đã`) || s.startsWith(`${ten(H2)} đã`));
      assert(!tin.length, tin.join('\n'));
    });
  });

  await checkAsync('D62h-4b · hai người ra lệnh cùng lớp, cùng tuần, Target KCK: dòng Target của mỗi HV cũng ghi đúng người hẹn của mình (giữa khoá, cuối khoá)', async () => {
    const H2 = nguoi('manager');
    for (const boiCanh of ['giua-khoa', 'cuoi-khoa']) {
      const L = lop(), D = lop(), x1 = em(L.id), x2 = em(L.id);
      if (boiCanh === 'cuoi-khoa') conn.prepare('UPDATE classes SET is_fast_track = 0, route = NULL WHERE id = ?').run(L.id);
      await vaoNgay(TODAY, async () => {
        for (const [ai, x] of [[HEAD, x1], [H2, x2]] as const) {
          const r = lenhKck.raLenh(loadPrincipal(ai), { lopNguonId: L.id, boiCanh, tuanChung: null, dongs: [{ studentId: x.sid, huong: boiCanh === 'cuoi-khoa' ? 'fast_track' : 'chuyen_lop', toClassId: D.id, tuan: TUAN_SAU, lyDo: 'Thử 62h', mucTieu: '7 KCK' }] });
          assert(!r.failed.length, JSON.stringify(r.failed));
        }
      });
      const m = maxNk();
      await vaoNgay(TUAN_SAU, async (goi) => { await quet(goi, x1.cy); });
      for (const [ai, x] of [[HEAD, x1], [H2, x2]] as const) {
        const kck = one('SELECT khong_cam_ket k FROM learning_cycles WHERE student_id = ? ORDER BY id DESC LIMIT 1', x.sid).k;
        assert(kck === 1, `${boiCanh}: chưa đặt KCK`);
        const ds = all(`SELECT a.action, json_extract(a.after_json, '$._theoHen[1]') AS ai FROM audit_logs a WHERE a.id > ? AND a.action LIKE '%target%' AND a.entity_id IN (SELECT id FROM learning_cycles WHERE student_id = ?)`, m, x.sid);
        assert((boiCanh === 'cuoi-khoa' || ds.length) && ds.every((d) => d.ai === ai), `${boiCanh} · ${ten(ai)}: ${JSON.stringify(ds)}`);
      }
    }
  });

  await checkAsync('D62h-5 · hẹn Quay lại học tới tuần: Lịch sử ghi hệ thống theo hẹn', async () => {
    const x = em(lop().id);
    await vaoNgay(TODAY, async (goi) => {
      await goi(HEAD, `/students/${x.sid}/status`, { status: 'inactive', date: TODAY, reason: 'Thử 62h' });
      await goi(HEAD, `/students/${x.sid}/quay-lai`, { cach: 'hoc_tiep', tuan: TUAN_SAU });
    });
    const m = maxNk();
    await vaoNgay(TUAN_SAU, async (goi) => {
      await quet(goi, x.cy);
      const ds = (await lichSu(goi, x.sid)).filter((d) => d.id > m);
      assert(ds.length === 1 && ds[0].nguoi === theo(HEAD) && ds[0].nguon === 'Quay lại học', ds.map(chu).join('\n'));
    });
  });

  await checkAsync('D62h-6 · lịch đổi phân công tới hạn: Lịch sử lớp ghi hệ thống theo hẹn của người đặt lịch', async () => {
    const L = lop(), moi = nguoi('teacher');
    const pc: any = await import('../classes/phanCongGv.ts');
    const { loadPrincipal } = await import('../permissions.ts');
    xoaNho();
    pc.luuPhanCong(loadPrincipal(HEAD), { hieuLuc: { loai: 'tuan', tuanId: week.ensurePeriod(TUAN_SAU).id }, lop: [{ classId: L.id, slots: [{ userId: L.gvcn, skill: null, isCore: true }, { userId: L.gvcn, skill: 'listening', isCore: false }, { userId: moi, skill: 'reading', isCore: false }], banGiao: {} }] });
    const m = maxNk();
    await vaoNgay(TUAN_SAU, async (goi) => {
      pc.apDoiDenHan(TUAN_SAU); xoaNho();
      const ds = (await goi(HEAD, `/lich-su?loai=phan-cong&id=${L.id}`)).dong.filter((d: any) => d.id > m);
      assert(ds.length === 1 && ds[0].nguoi === theo(HEAD) && ds[0].nguon === 'Đổi phân công', ds.map(chu).join('\n'));
    });
  });

  await checkAsync('D62h-7 · số câu SQL của Lịch sử không tăng theo số lần sửa lịch hẹn', async () => {
    const ls: any = await import('../platform/lichSu.ts');
    const { loadPrincipal } = await import('../permissions.ts');
    const p = loadPrincipal(HEAD);
    const dem = (sid: number): number => { let so = 0; chayTrongRequest('GET', () => { const n = soCauSql(); ls.lichSu(p, { loai: 'hv', id: sid }); so = soCauSql() - n; }); return so; };
    await vaoNgay(TODAY, async (goi) => {
      const x = await coKetQua(goi);
      const chon = (o: any) => goi(HEAD, `/cycles/${x.cy}/buoc-tiep`, { chon: 'hoc_tiep', batDau: TUAN_SAU, ...o });
      await chon({ monDangKy: MON.r });
      const mot = dem(x.sid);
      for (const mon of [MON.cuoi, ['listening'], ['reading'], ['listening', 'reading'], ['speaking'], null]) await chon({ monDangKy: mon, sua: true });
      const bay = dem(x.sid);
      console.log(`      câu SQL Lịch sử HV: một lần hẹn ${mot} · thêm sáu lần sửa ${bay} · chuỗi đã thi hành ${dem(c.sid)}`);
      assert(bay === mot, `${mot} → ${bay}`);
    });
  });

  /* Ý 4: đúng hàm web dùng (`taoGopSua`), máy chủ giả trả lời khi phép kiểm cho phép. */
  const giaGui = async () => {
    const { taoGopSua }: any = await import('../../../web/src/lib/luuChac.ts');
    const gui: { phu: any; xong: (r: any) => void; hong: (e: any) => void }[] = [], bao: any[] = [];
    const h = taoGopSua((phu: any) => new Promise((xong, hong) => gui.push({ phu, xong, hong })), (x: any) => bao.push(x));
    return { h, gui, bao, nhip: () => new Promise((r) => setTimeout(r, 0)), loi: (status: number, chu = 'lỗi') => Object.assign(new Error(chu), { status }) };
  };
  const bang = (co: unknown, can: unknown, chu = '') => assert(JSON.stringify(co) === JSON.stringify(can), `${chu}: có ${JSON.stringify(co)}, cần ${JSON.stringify(can)}`);
  await checkAsync('D62h-8 · bấm nhanh Môn học trong lúc đang lưu: gửi lần lượt, lần cuối mang đủ mọi ô mới nhất; mất mạng giữa chừng bỏ qua khi đã bấm tiếp, lỗi cuối giữ lựa chọn và Thử lại được', async () => {
    const { h, gui, bao, nhip } = await giaGui();
    const cho = h.sua('mon', { monDangKy: ['reading', 'speaking'] });
    void h.sua('mon', { monDangKy: ['reading'] }); void h.sua('target', { mucTieu: '7.0' }); void h.sua('mon', { monDangKy: ['listening', 'reading'] });
    assert(gui.length === 1 && h.dangGui(), `một lúc một lần gửi: ${gui.length}`);
    bang(h.phu(), { mucTieu: '7.0', monDangKy: ['listening', 'reading'] }, 'ô hiện đúng lần bấm cuối');
    gui[0].hong(new Error('mất mạng')); await nhip();
    bang([gui.length, gui[1]?.phu], [2, { mucTieu: '7.0', monDangKy: ['listening', 'reading'] }]);
    assert(!bao.some((x) => x.tt !== 'dang'), 'chưa báo xong / lỗi khi còn lần chờ');
    gui[1].xong('ban-moi'); await cho;
    bang([bao.at(-1), h.phu(), h.dangGui()], [{ tt: 'da', ds: ['ban-moi'], o: 'mon' }, {}, false]);
    const loi = h.sua('mon', { monDangKy: ['speaking'] }).catch((e: any) => e.message); gui[2].hong(new Error('mất mạng'));
    assert(await loi === 'mất mạng' && bao.at(-1).tt === 'loi' && h.phu().monDangKy[0] === 'speaking', 'lỗi: giữ lựa chọn');
    const lai = h.thuLai(); gui[3].xong('x'); await lai;
    assert(gui.length === 4 && gui[3].phu.monDangKy[0] === 'speaking' && bao.at(-1).tt === 'da', 'Thử lại gửi đúng lựa chọn');
  });
  await checkAsync('D62h-9 · máy chủ từ chối một ô (4xx): lỗi ở đúng ô đó, ô khác vẫn lưu, lần sau không gửi kèm; Thử lại ô đó được; hết phiên (401) thì giữ như mất mạng', async () => {
    const { h, gui, bao, nhip, loi } = await giaGui();
    const dau = h.sua('mon', { monDangKy: ['reading'] }); const tg = h.sua('target', { mucTieu: '9.9' }).catch((e: any) => e.message); void h.sua('soMt', { soMt: 4 });
    gui[0].xong('r1'); await nhip();
    bang(gui[1].phu, { mucTieu: '9.9', soMt: 4 }, 'ô đã lưu không gửi lại');
    gui[1].hong(loi(400, 'Target sai')); await nhip();
    bang(gui[2].phu, { mucTieu: '9.9' }, 'nhiều ô bị từ chối: gửi từng ô để biết ô nào');
    gui[2].hong(loi(400, 'Target sai')); await nhip();
    bang(gui[3].phu, { soMt: 4 }); gui[3].xong('r2'); await dau;
    bang(await tg, 'Target sai', 'nơi gọi biết ô của mình bị từ chối');
    bang([h.hong().map(([o, x]: any) => [o, x.loi.message]), bao.at(-1)], [[['target', 'Target sai']], { tt: 'da', ds: ['r1', 'r2'], o: 'soMt' }]);
    bang(h.phu(), { mucTieu: '9.9' }, 'ô vẫn hiện chữ người gõ');
    const sau = h.sua('mon', { monDangKy: ['speaking'] }); bang(gui[4].phu, { monDangKy: ['speaking'] }, 'lần sau không kèm ô bị từ chối'); gui[4].xong('r3'); await sau;
    const lai = h.thuLai('target'); bang(gui[5].phu, { mucTieu: '9.9' }); gui[5].xong('r4'); await lai;
    bang([h.hong(), h.phu()], [[], {}]);
    const het = h.sua('mon', { monDangKy: ['listening'] }).catch(() => 'loi'); gui[6].hong(loi(401)); await het;
    bang([h.hong(), h.phu(), bao.at(-1).tt], [[], { monDangKy: ['listening'] }, 'loi']);
  });
  await checkAsync('D62h-10 · mỗi lần lưu được đều báo để làm mới các màn, kể cả khi lần sau đó lỗi; "Đã lưu" nhận đủ mọi lần lưu của loạt bấm để Hoàn tác hết; bấm về đúng cái đang gửi thì không gửi lại', async () => {
    const { h, gui, bao, nhip } = await giaGui();
    void h.sua('mon', { monDangKy: ['reading'] }).catch(() => {}); const hai = h.sua('mon', { monDangKy: ['speaking'] }).catch(() => {});
    gui[0].xong('r1'); await nhip();
    bang(bao.filter((x) => x.tt === 'luu').map((x) => x.r), ['r1'], 'làm mới ngay sau lần đầu');
    gui[1].hong(new Error('mất mạng')); await hai;
    bang([bao.at(-1).tt, bao.some((x) => x.tt === 'da')], ['loi', false]);
    const lai = h.thuLai(); gui[2].xong('r2'); await lai;
    bang(bao.at(-1), { tt: 'da', ds: ['r1', 'r2'], o: 'mon' }, 'lần đã lưu trước lỗi cũng thuộc loạt này');
    const x = h.sua('mon', { monDangKy: ['reading'] }); void h.sua('mon', { monDangKy: ['listening'] }); void h.sua('mon', { monDangKy: ['reading'] });
    gui[3].xong('r3'); await x;
    bang([gui.length, bao.at(-1).ds], [4, ['r3']], 'không gửi lại bản đã lưu');
  });
  await checkAsync('D62h-11 · Hoàn tác cả loạt = Hoàn tác từng lần một: ba lần lưu ô liền nhau, ba lần lùi thì lựa chọn về đúng trước loạt', async () => {
    await vaoNgay(TODAY, async (goi) => {
      const x = await coKetQua(goi);
      const url = `/cycles/${x.cy}/buoc-tiep`, doc = async () => { const r = await goi(HEAD, url); return [r.chon, r.hen, r.chiTiet.vao]; };
      const l0 = { chon: 'lo_trinh_moi', route: 'LT2', batDau: TUAN_SAU, monDangKy: ['reading', 'speaking'], mucTieu: '7' };
      await goi(HEAD, url, l0); await goi(HEAD, url, { ...l0, mucTieu: '6.5', sua: true });
      const truoc = await doc();
      for (const them of [{ monDangKy: ['reading'] }, { monDangKy: ['listening'], mucTieu: '7.5' }, { monDangKy: ['listening'], mucTieu: '7.5', soMt: 4 }]) await goi(HEAD, url, { ...l0, mucTieu: '6.5', ...them, sua: true });
      for (let i = 0; i < 3; i++) await goi(HEAD, `${url}?sua=1`, undefined, 'DELETE');
      bang(await doc(), truoc, 'về trước loạt');
    });
  });
  void check;
}
