/**
 * PHÉP KIỂM ĐỢT 63a (30/12): tin và ngày khi HV đổi trạng thái, sửa sau lượt bấm thử Đợt 61, 62. Mỗi ý một nhóm, số theo `ke-hoach.md`.
 */
import { readFileSync } from 'node:fs';

export async function runPrDot63aTests(t: any) {
  const { checkAsync, check, assert, conn, P } = t;
  console.log('\nĐợt 63a · Tin và ngày khi HV đổi trạng thái');
  const d: any = await import('../../../shared/domain/index.ts');
  const intake: any = await import('../classes/intake.ts'), week: any = await import('../platform/week.ts'), accounts: any = await import('../platform/accounts.ts');
  const bt: any = await import('../loTrinh/buocTiep.ts'), hv: any = await import('../students/trangThaiHv.ts'), hl: any = await import('../students/hangLoat.ts');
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
    return accounts.createAccount(P.admin, { email: `d63a.${seq}${accounts.EMAIL_SUFFIX}`, password: 'matkhau-dot63a', fullName: `Thử D63a ${seq}`, roles: [{ role, branches: ['MB'] }] }).userId as number;
  };
  const TVV = nguoi('consultant'), HEAD = nguoi('manager'), GDCN = nguoi('branch_director');
  const cho = (u: number, l: number, chinh: number, mon: string | null) => conn.prepare(`INSERT INTO teacher_assignments (user_id, class_id, skill, is_core, effective_from, status, created_at) VALUES (?,?,?,?,'2026-01-01','active',?)`).run(u, l, mon, chinh, NOW);
  const lop = () => {
    seq += 1;
    const start = cong(T2, -70), l = intake.createClass(P.admin, { code: `MB A63-${seq}`, branchId: MB, kind: 'FT', isFastTrack: true, route: 'LT1', startDate: start, startPeriodId: week.ensurePeriod(start).id }).id as number;
    const gvcn = nguoi('teacher'), gvbm = nguoi('teacher'), bpxl = nguoi('scheduler');
    cho(gvcn, l, 1, null); cho(gvbm, l, 0, 'reading');
    conn.prepare('INSERT INTO lop_xep_lich (class_id, user_id, gan_luc) VALUES (?,?,?)').run(l, bpxl, NOW);
    return { id: l, gvcn, gvbm, bpxl, ma: one('SELECT code FROM classes WHERE id = ?', l).code as string };
  };
  type Lop = ReturnType<typeof lop>;
  const em = (classId: number) => {
    seq += 1;
    const bd = cong(T2, -70), ten = `Học viên A63 ${seq}`;
    const sid = Number(conn.prepare(`INSERT INTO students (student_code, full_name, normalized_name, branch_id, status, consultant_user_id, created_at) VALUES (?,?,?,?, 'active', ?, ?)`).run(`PISA-A63-${seq}`, ten, ten.toLowerCase(), MB, TVV, NOW).lastInsertRowid);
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
    return { tins, cau: d.gopTin(tins, gop).map((x: any) => { const c = d.cauDong(x, T6, '08:00'); return [c.dau.map((k: any) => k.chu).join(''), ...c.duoi.map((k: any) => k.chu)].join(' | '); }) as string[], so: tb.tinChuaDoc(u).n as number };
  };
  const LTM = { chon: 'lo_trinh_moi', route: 'LT2', batDau: BA, mucTieu: '7', thiTiep: '2027-09', monDangKy: ['listening', 'reading'], taoViec: true };
  const HT = { chon: 'hoc_tiep', batDau: BA, mucTieu: '7', thiTiep: '2027-09', taoViec: true };
  const W = (n: string, h = T6) => d.tuanLich(n, h) as string;

  // ------------------------------------------------------------------ 1 · chuông của tin Kết thúc học
  await checkAsync('D63a-1a · Kết thúc học một HV: chuông, số chưa đọc hiện đúng tin đó ở mọi vai; tin khác của HV vẫn ẩn', async () => {
    const L = lop(), x = em(L.id);
    conn.prepare(`INSERT INTO notifications (user_id, kind, title, entity_type, entity_id, dedup_key, created_at) VALUES (?, 'sos', ?, 'student', ?, ?, ?)`).run(L.gvcn, `Xong · SOS · ${x.ten}`, x.sid, `thu63:${x.sid}`, NOW);
    await vaoNgay(T6, async (goi) => {
      const truoc = new Map<number, number>();
      for (const u of [L.gvcn, L.gvbm, L.bpxl, TVV, GDCN]) truoc.set(u, (await chuong(goi, u)).so);
      doiTt(x.sid, T6);
      for (const u of [L.gvcn, L.gvbm, L.bpxl, TVV, GDCN]) {
        const c = await chuong(goi, u), cua = c.tins.filter((r) => r.title.includes(x.ten)).map((r) => r.title);
        bang(cua, [`Kết thúc học · ${x.ten} · ${L.ma}`], `chuông người ${u}`);
        assert(c.cau.includes(`${x.ten} nghỉ học | ${L.ma}`), `câu: ${JSON.stringify(c.cau)}`);
        bang(c.so, truoc.get(u)! + (u === L.gvcn ? 0 : 1), `số người ${u}`);   // GVCN: tin SOS ẩn đi, tin Kết thúc học hiện
      }
    });
  });
  await checkAsync('D63a-1b · hẹn Lộ trình mới rồi Kết thúc học: ai đã biết hẹn mà không có tin Kết thúc học vẫn thấy "Đã huỷ hẹn"; tin huỷ hẹn của lần trước thì ẩn', async () => {
    const L = lop(), x = emThi(L.id), KHAC = nguoi('consultant');
    await vaoNgay(T6, async (goi) => {
      conn.prepare('UPDATE students SET consultant_user_id = ? WHERE id = ?').run(KHAC, x.sid);
      conn.prepare(`INSERT INTO notifications (user_id, kind, title, entity_type, entity_id, dedup_key, created_at) VALUES (?, 'giao_viec', ?, 'student', ?, ?, ?)`).run(KHAC, `Đã huỷ hẹn · Học tiếp · ${x.ten}`, x.sid, `hen-huy:hoc_tiep:${x.cy}:${NOW}`, NOW);
      chon(x.cy, LTM, loadPrincipal(KHAC));
      conn.prepare('UPDATE students SET consultant_user_id = ? WHERE id = ?').run(TVV, x.sid);   // người đặt hẹn không còn phụ trách
      doiTt(x.sid, T6);
      const c = (await chuong(goi, KHAC)).tins.filter((r) => r.title.includes(x.ten)).map((r) => r.title);
      bang(c, [`Đã huỷ hẹn · Lộ trình mới · ${x.ten}`], 'người đặt hẹn');
      bang((await chuong(goi, L.gvcn)).tins.filter((r) => r.title.includes(x.ten)).map((r) => r.title), [`Kết thúc học · ${x.ten} · ${L.ma}`], 'GVCN');
    });
  });
  await checkAsync('D63a-1c · hẹn Kết thúc học, tới tuần: ai chưa đọc tin hẹn vẫn còn thấy tin đó', async () => {
    const L = lop(), x = em(L.id);
    await vaoNgay(T6, async (goi) => { await goi(HEAD, `/classes/${L.id}/transition`, { tuanChung: null, dongs: [{ studentId: x.sid, huong: 'dung_hoc', tuan: BA, lyDo: 'Thử' }] }); });
    await toi(BA);
    bang(one('SELECT status s FROM students WHERE id = ?', x.sid).s, 'finished');
    await vaoNgay(BA, async (goi) => { for (const u of [L.gvcn, TVV]) bang((await chuong(goi, u)).tins.filter((r) => r.title.includes(x.ten)).map((r) => r.title), [`Kết thúc học từ ${W(BA)} · ${x.ten} · ${L.ma}`], `người ${u}`); });
  });
  await checkAsync('D63a-1d · Kết thúc lớp có HV đang SOS: mỗi người đúng một tin trên chuông, không có "Xong · SOS"', async () => {
    const L = lop(), x = em(L.id), y = em(L.id), z = em(L.id);
    for (const e of [x, y, z]) conn.prepare(`INSERT INTO notifications (user_id, kind, title, entity_type, entity_id, dedup_key, created_at) VALUES (?, 'giao_viec', ?, 'student', ?, ?, ?)`).run(HEAD, `Xong · SOS · ${e.ten}`, e.sid, `gv:sos:${e.sid}:xong:63`, NOW);
    for (const e of [x, y]) {
      const a = Number(conn.prepare(`INSERT INTO assessment_attempts (cycle_id, student_id, class_id, kind, attempt_no, status, created_at) VALUES (?,?,?, 'mock', 1, 'planned', ?)`).run(e.cy, e.sid, L.id, NOW).lastInsertRowid);
      for (const kind of ['gvcn_meeting', 'talk_family']) conn.prepare(`INSERT INTO sos_coordination_actions (attempt_id, student_id, kind, status, phu_trach_id, created_at, updated_at) VALUES (?,?,?, 'pending', ?, ?, ?)`).run(a, e.sid, kind, L.gvcn, NOW, NOW);
      conn.prepare(`INSERT INTO sos_cases (student_id, cycle_id, attempt_id, category, status, owner_user_id, created_at, updated_at) VALUES (?,?,?, 'reading', 'open', ?, ?, ?)`).run(e.sid, e.cy, a, L.gvbm, NOW, NOW);
    }
    await vaoNgay(T6, async (goi) => {
      voiXacNhan(() => ktl.ketThucLop(loadPrincipal(GDCN), L.id)); xoaNho();
      for (const u of [HEAD, L.gvcn, L.gvbm, L.bpxl, TVV]) {
        const c = await chuong(goi, u), cua = c.tins.filter((r) => r.title.includes(L.ma) || [x, y, z].some((e) => r.title.includes(e.ten)));
        const gv = u === L.gvcn || u === L.gvbm;   // N606: GV của lớp có tin của lớp, vẫn một tin
        bang(cua.map((r) => r.title), [gv ? `Lớp ${L.ma} đã kết thúc` : `Kết thúc học · 3 HV · ${L.ma}`], `người ${u}`);
        if (!gv) assert(c.cau.includes(`3 HV nghỉ học | ${L.ma}`), `câu người ${u}: ${JSON.stringify(c.cau)}`);
      }
    });
  });

  // ------------------------------------------------------------------ 3 · câu của tin hẹn có tuần
  await checkAsync('D63a-3a · hẹn Lộ trình mới, Học tiếp, Quay lại học: câu trên chuông có "từ W…" ở mọi vai; làm ngay thì như cũ', async () => {
    const CAU: Record<string, (x: Em, l: Lop, tu: string) => string[]> = {
      lo_trinh_moi: (x, l, tu) => [`Lộ trình mới${tu} · ${x.ten} · ${l.ma}`, `Lộ trình mới${tu} · ${x.ten}`], hoc_tiep: (x, l, tu) => [`${x.ten} học tiếp${tu} | ${l.ma}`], quay_lai: (x, l, tu) => [`${x.ten} quay lại học${tu} | ${l.ma}`],
    };
    for (const [loai, hen] of Object.entries({
      lo_trinh_moi: (x: Em, ngay: boolean) => chon(x.cy, { ...LTM, taoViec: false, batDau: ngay ? 'ngay' : BA }),
      hoc_tiep: (x: Em, ngay: boolean) => chon(x.cy, { ...HT, taoViec: false, batDau: ngay ? 'ngay' : BA }),
      quay_lai: (x: Em, ngay: boolean) => quay(x.sid, { cach: 'hoc_tiep', taoViec: false, ...(ngay ? {} : { tuan: BA }) }),
    })) for (const ngay of [false, true]) {
      const L = lop(), x = loai === 'quay_lai' ? await emNghi(L.id) : emThi(L.id);
      await vaoNgay(T6, async (goi) => {
        hen(x, ngay);
        for (const u of new Set(tin(x.sid).map((r: any) => r.user_id as number))) {
          const c = await chuong(goi, u), can = CAU[loai](x, L, ngay ? '' : ` từ ${W(BA)}`);
          assert(can.some((k) => c.cau.some((y) => y === k || y.startsWith(`${k} |`))), `${loai}${ngay ? ' ngay' : ''}, người ${u}: cần ${JSON.stringify(can)}, có ${JSON.stringify(c.cau.filter((y) => y.includes(x.ten)))}`);
        }
      });
    }
  });
  check('D63a-3b · gộp nhiều HV: cùng tuần thì ghi tuần, khác tuần hoặc có HV làm ngay thì không; tin nhiều HV ghi tên HV không bị đọc nhầm; bản Anh đủ chữ', () => {
    let id = 0;
    const m = (ten: string, body: string | null) => ({ id: ++id, title: `Quay lại học · ${ten} · FT 1`, body, dedup_key: `tuyen-le:quay_lai:${id}:gv:1:x`, created_at: '2027-03-05T03:00:00.000Z', read_at: null, danh_dau: 0, loai: 'quay_lai', cua_ban: 0, gop: 'quay_lai', kind: 'hv_moi',
      hv: [{ id, ten }], ten_hv: ten, student_id: id, entity_type: 'student', entity_id: id, lop: 'FT 1' });
    const cau = (...ds: any[]) => d.cauDong(d.gopTin(ds, true)[0], '2027-03-05', '08:00').dau.map((k: any) => k.chu).join('');
    bang(cau(m('A', 'Bắt đầu W4 MAR'), m('B', 'FT 1 · bắt đầu W4 MAR · không tạo việc')), '2 HV quay lại học từ W4 MAR');
    bang(cau(m('A', 'Bắt đầu W4 MAR'), m('B', 'Bắt đầu W1 APR')), '2 HV quay lại học');
    bang(cau(m('A', 'Bắt đầu W2 JAN 2028'), m('B', null)), '2 HV quay lại học');
    bang(cau(m('A', 'Trần Bắt đầu, Lê W4')), 'A quay lại học');
    for (const [vi, en] of [['**{x}** quay lại học từ {tuan}', '**A** back from W4 MAR'], ['**{x}** học tiếp từ {tuan}', '**A** continuing from W4 MAR']]) bang(i18n.dichSang('en', vi, { x: 'A', tuan: 'W4 MAR' }), en);
    bang(i18n.dichMau('en', 'Lộ trình mới từ W4 MAR'), 'New pathway from W4 MAR');
  });

  // ------------------------------------------------------------------ 4 · tới tuần chuyển lớp
  const vaoLop = (sid: number, u: number) => tin(sid, u).filter((r: any) => /chuyển vào lớp|Đã nhận/.test(r.title)).length;
  await checkAsync('D63a-4 · tới tuần chuyển lớp: ai có tin "Sắp nhận" không nhận thêm "chuyển vào lớp"; GV mới của lớp đến vẫn nhận; Chuyển lớp, Học tiếp, Lộ trình mới sang lớp khác', async () => {
    for (const [nhan, hen] of [
      ['Chuyển lớp', async (goi: Goi, x: Em, B: Lop) => { await goi(HEAD, `/students/${x.sid}/transfer`, { huong: 'chuyen_lop', toClassId: B.id, tuan: BA, lyDo: 'Thử' }); }],
      ['Học tiếp', async (_: Goi, x: Em, B: Lop) => { chon(x.cy, { ...HT, lopMoiId: B.id }); }],
      ['Lộ trình mới', async (_: Goi, x: Em, B: Lop) => { chon(x.cy, { ...LTM, lopMoiId: B.id }); }],
    ] as const) {
      const A = lop(), B = lop(), x = nhan === 'Chuyển lớp' ? em(A.id) : emThi(A.id), moi = nguoi('teacher');
      await vaoNgay(T6, async (goi) => { await hen(goi, x, B); });
      for (const u of [B.gvcn, B.gvbm]) assert(all(`SELECT 1 FROM notifications WHERE user_id = ? AND title LIKE 'Sắp nhận 1 HV%'`, u).length === 1, `${nhan}: tiền đề, người ${u} có Sắp nhận`);
      cho(moi, B.id, 0, 'listening');
      await toi(BA);
      bang(one(`SELECT class_id c FROM enrollments WHERE student_id = ? AND status = 'active'`, x.sid).c, B.id, `${nhan}: đã vào lớp`);
      bang([B.gvcn, B.gvbm, moi].map((u) => vaoLop(x.sid, u)), [0, 0, 1], `${nhan}: GVCN, GV bộ môn, GV mới`);
    }
  });
  await checkAsync('D63a-4b · nhiều HV cùng vào một lớp một tuần; quyết định đổi sang "Ngay hôm nay": người có "Sắp nhận" như trước chỉ còn một tin', async () => {
    const A = lop(), B = lop(), x = em(A.id), y = em(A.id), moi = nguoi('teacher');
    await vaoNgay(T6, async (goi) => { for (const e of [x, y]) await goi(HEAD, `/students/${e.sid}/transfer`, { huong: 'chuyen_lop', toClassId: B.id, tuan: BA, lyDo: 'Thử' }); });
    cho(moi, B.id, 0, 'listening');
    await toi(BA);
    bang([B.gvcn, B.gvbm].map((u) => vaoLop(x.sid, u)), [0, 0], 'đã có Sắp nhận 2 HV'); bang(vaoLop(x.sid, moi), 1, 'GV mới');
    const z = em(A.id);
    await vaoNgay(T6, async (goi) => {
      await goi(HEAD, `/students/${z.sid}/transfer`, { huong: 'chuyen_lop', toClassId: B.id, tuan: BA, lyDo: 'Thử' });
      await goi(HEAD, `/students/${z.sid}/transfer`, { huong: 'chuyen_lop', toClassId: B.id, tuan: T6, lyDo: 'Thử' });
      bang([B.gvcn, B.gvbm].map((u) => chu(z.sid, u)), Array(2).fill([`${z.ten} chuyển vào lớp ${B.ma}`]), 'ngay hôm nay');
    });
  });

  // ------------------------------------------------------------------ 5 · tin của GVCN, BPXL
  await checkAsync('D63a-5 · Tạm dừng, Quay lại một HV không giao việc: GVCN, BPXL có tên lớp, bấm mở hồ sơ HV như GV bộ môn', async () => {
    const L = lop(), x = em(L.id);
    await vaoNgay(T6, async () => {
      for (const [ten, lam] of [['Tạm dừng', () => doiTt(x.sid, T6, 'inactive')], ['Quay lại học', () => quay(x.sid, { cach: 'hoc_tiep', taoViec: false })]] as const) {
        lam();
        for (const u of [L.gvcn, L.bpxl, L.gvbm]) {
          const r = tin(x.sid, u).at(-1);
          bang([r?.title, r?.duong, r?.hv], [`${ten} · ${x.ten} · ${L.ma}`, d.duongHoSoHocVien(x.sid), `[${x.sid}]`], `${ten}, người ${u}`);
        }
      }
    });
  });

  // ------------------------------------------------------------------ 6 · Hoàn tác huỷ hẹn
  const BO_CHON = 'đã bỏ chọn bước tiếp';
  await checkAsync('D63a-6 · Huỷ hẹn rồi Hoàn tác (giữ lớp, lớp khác, Học tiếp, Lộ trình mới): TVV không còn tin "đã bỏ chọn bước tiếp"; hẹn khác hoặc đã đọc thì tin giữ', async () => {
    for (const [than, khac] of [[LTM, false], [HT, false], [LTM, true], [HT, true]] as const) {
      const A = lop(), B = lop(), x = emThi(A.id), vao = { ...than, ...(khac ? { lopMoiId: B.id } : {}) };
      const co = () => tin(x.sid, TVV).filter((r: any) => r.title.includes(BO_CHON)).length;
      await vaoNgay(T6, async (goi) => {
        chon(x.cy, vao);
        for (let i = 0; i < 2; i++) {
          const gui = (await goi(HEAD, `/cycles/${x.cy}/buoc-tiep`)).chiTiet.vao;   // web gửi lại đúng lựa chọn đã lưu
          bo(x.cy); bang(co(), 1, 'huỷ');
          chon(x.cy, gui); bang(co(), 0, `${than.chon}${khac ? ' lớp khác' : ''}, lần ${i + 1}`);
        }
        bo(x.cy); chon(x.cy, { ...vao, batDau: BON }); bang(co(), 1, 'hẹn khác: không phải Hoàn tác');
        bo(x.cy); docHet(TVV); chon(x.cy, { ...vao, batDau: BON }); bang(co(), 1, 'đã đọc');
      });
    }
  });

  // ------------------------------------------------------------------ 7 · đổi hẹn sang lớp khác
  await checkAsync('D63a-7 · Học tiếp đổi từ lớp A sang lớp B: GVCN lớp A chưa đọc thì hết tin, đã đọc thì có tin huỷ; TVV, GVCN lớp B thấy đúng lớp; Hoàn tác về như trước', async () => {
    for (const doc of [false, true]) for (const [tu, sang] of [['giu', 'B'], ['B', 'C'], ['B', 'giu']] as const) {
      const G = lop(), B = lop(), C = lop(), x = emThi(G.id), ma = { giu: G, B, C }, lopCua = (k: 'giu' | 'B' | 'C') => (k === 'giu' ? {} : { lopMoiId: ma[k].id });
      await vaoNgay(T6, async () => {
        const than = { ...HT, taoViec: false };
        chon(x.cy, { ...than, ...lopCua(tu) });
        if (doc) for (const u of [ma[tu].gvcn, TVV]) docHet(u);
        const ht = (u: number) => tin(x.sid, u).filter((r: any) => r.title.startsWith('Học tiếp · ')).map((r: any) => r.title), t0 = [ma[tu].gvcn, TVV].map(ht);
        bang(t0[0], [`Học tiếp · ${x.ten} · ${ma[tu].ma}`], 'tiền đề');
        chon(x.cy, { ...than, ...lopCua(sang) });
        const nhan = `${tu} sang ${sang}, ${doc ? 'đã đọc' : 'chưa đọc'}`, A = ma[tu], D = ma[sang];
        /* Đã đọc: đúng một tin nói HV không học tiếp ở lớp đó nữa. */
        if (doc) bang(tin(x.sid, A.gvcn).filter((r: any) => r.title === `Đã huỷ hẹn · Học tiếp · ${x.ten}` || r.title === `${x.ten} không chuyển tới lớp ${A.ma} nữa` || (r.title.startsWith('Cập nhật · ') && r.body.includes(`${A.ma} → ${D.ma}`))).length, 1, `${nhan}: ${JSON.stringify(chu(x.sid, A.gvcn))}`);
        else bang(ht(A.gvcn), [], `${nhan}: GVCN lớp cũ`);
        if (doc) assert(tin(x.sid, TVV).some((r: any) => r.title.startsWith('Cập nhật · ') && r.body.includes(D.ma)), `${nhan}: TVV đã đọc ${JSON.stringify(chu(x.sid, TVV))}`);
        else bang(ht(TVV), [`Học tiếp · ${x.ten} · ${D.ma}`], `${nhan}: TVV`);
        assert(chu(x.sid, D.gvcn).length + all(`SELECT 1 FROM notifications WHERE user_id = ? AND title LIKE 'Sắp nhận%'`, D.gvcn).length > 0, `${nhan}: GVCN lớp mới có tin`);
        bo(x.cy, true);
        bang([ma[tu].gvcn, TVV].map(ht), t0, `${nhan}: Hoàn tác`);
      });
    }
  });

  // ------------------------------------------------------------------ 8 · Hoàn tác lần đổi sau
  await checkAsync('D63a-8 · đổi hẹn hai lần rồi Hoàn tác lần sau: tin Cập nhật của lần đổi trước còn đúng như trước lần sau', async () => {
    /* Tin "Học tiếp" (N257) đi theo lựa chọn Học tiếp, không phải theo hẹn: xem D63a-7. */
    const loi: string[] = [], anh = (sid: number) => tin(sid).filter((r: any) => !String(r.dedup_key).startsWith('hoc_tiep:')).map((r: any) => `${r.user_id}|${r.title}|${r.body}|${r.read_at ? 'đọc' : 'mới'}`).sort();
    const BANG_VIEC = all(`SELECT m.name AS n FROM sqlite_master m WHERE m.type = 'table' AND m.name LIKE 'viec%' AND EXISTS (SELECT 1 FROM pragma_table_info(m.name) c WHERE c.name = 'ref_id') AND EXISTS (SELECT 1 FROM pragma_table_info(m.name) c WHERE c.name = 'loai')`).map((r: any) => r.n) as string[];
    const VIEC = `SELECT t.id FROM tasks t JOIN task_students s ON s.task_id = t.id WHERE s.student_id = ?`;
    const so = (sid: number) => [all(`SELECT id, title, progress, assignee_user_id, due_date, note FROM tasks WHERE id IN (${VIEC}) ORDER BY id`, sid), ...BANG_VIEC.map((b) => [b, one(`SELECT COUNT(*) AS n FROM ${b} WHERE loai = 'van_hanh' AND ref_id IN (${VIEC})`, sid).n]), one(`SELECT COUNT(*) AS n FROM task_history WHERE task_id IN (${VIEC})`, sid).n];
    /* Hẹn giữ lớp, và Quay lại học (đổi được cả lớp). `ve` = đổi về đúng như lúc hẹn. */
    for (const kieu of ['ltm', 'ht', 'ql-ltm', 'ql-ht']) for (const o1 of kieu.startsWith('ql') ? ['tuan', 'lop', 'cach'] : ['tuan', 'cach']) for (const o2 of ['tuan', 've']) for (const doc of ['chưa', 'sau hẹn', 'sau lần đổi đầu']) {
      const ql = kieu.startsWith('ql'), L = lop(), x = ql ? await emNghi(L.id) : emThi(L.id), k = ql ? 'cach' : 'chon';
      const goc: any = { route: 'LT2', tuan: BA, batDau: BA, mucTieu: '7', thiTiep: '2027-09', taoViec: true, [k]: kieu.endsWith('ltm') ? 'lo_trinh_moi' : 'hoc_tiep' };
      const luu = (v: any) => { if (!ql) return chon(x.cy, v); const { batDau: _, ...con } = v; return quay(x.sid, con); };
      const docCa = () => { for (const u of new Set(tin(x.sid).map((r: any) => r.user_id as number))) docHet(u); };
      await vaoNgay(T6, async () => {
        luu(goc); if (doc !== 'chưa') docCa();
        const v1 = { ...goc, ...(o1 === 'tuan' ? { tuan: HAI, batDau: HAI } : o1 === 'lop' ? { lopMoiId: lop().id } : { [k]: goc[k] === 'hoc_tiep' ? 'lo_trinh_moi' : 'hoc_tiep' }) };
        luu(v1); if (doc === 'sau lần đổi đầu') docCa();
        const v1s = so(x.sid), t1 = anh(x.sid), r = luu(o2 === 've' ? goc : { ...v1, tuan: BON, batDau: BON });
        if (ql) suaHen(x.sid, 'hoan_tac', r.luc); else bo(x.cy, true);
        bang(so(x.sid), v1s, `${kieu} ${o1}→${o2}, đọc ${doc}: việc và sổ đi theo việc`);
        const t2 = anh(x.sid), mat = t1.filter((c) => !t2.includes(c)), them = t2.filter((c) => !t1.includes(c));
        if (mat.length || them.length) loi.push(`${kieu} ${o1}→${o2}, đọc ${doc}: mất ${JSON.stringify(mat)} thêm ${JSON.stringify(them)}`);
      });
    }
    assert(!loi.length, `${loi.length} ca:\n      ${loi.slice(0, 14).join('\n      ')}`);
  });

  // ------------------------------------------------------------------ 9 · hạn trong tin
  await checkAsync('D63a-9 · đổi tuần khi GVCN chưa đọc tin "Việc mới": tin ghi hạn mới, không thêm tin; Hoàn tác về hạn cũ; đã đọc thì tin cũ giữ, có Cập nhật', async () => {
    const han = (n: string) => `hạn ${cong(n, -1).slice(8, 10)}/${cong(n, -1).slice(5, 7)}/${cong(n, -1).slice(2, 4)}`;
    for (const than of [LTM, HT]) {
      const L = lop(), x = emThi(L.id), y = emThi(L.id), viecMoi = (sid: number) => tin(sid, L.gvcn).filter((r: any) => r.title.startsWith('Việc mới')).map((r: any) => [r.body, !!r.read_at]);
      await vaoNgay(T6, async () => {
        chon(x.cy, than); bang(viecMoi(x.sid), [[han(BA), false]], 'tiền đề');
        chon(x.cy, { ...than, batDau: BON });
        bang([viecMoi(x.sid), tin(x.sid, L.gvcn).length], [[[han(BON), false]], 1], 'đổi tuần');
        bo(x.cy, true); bang(viecMoi(x.sid), [[han(BA), false]], 'Hoàn tác');
        chon(y.cy, than); docHet(L.gvcn); chon(y.cy, { ...than, batDau: BON });
        bang([viecMoi(y.sid), tin(y.sid, L.gvcn).length], [[[han(BA), true]], 2], 'đã đọc');
      });
    }
  });

  // ------------------------------------------------------------------ 10 · một tên
  const goc = (p: string) => readFileSync(p, 'utf8').replace(/\r\n/g, '\n');
  await checkAsync('D63a-2a · máy chủ không nhận ngày sai: Bước tiếp Kết thúc, Tạm dừng và hàng loạt; HV giữ nguyên', async () => {
    const x = emThi(lop().id), y = em(lop().id);
    const loiCua = (fn: () => unknown) => { try { fn(); } catch (e: any) { return e?.status; } return 'nhận'; };
    await vaoNgay(T6, async () => {
      for (const ngay of ['31/02/2026', '2026-13-01', 'hôm qua', cong(T6, 1)]) for (const quayLai of [true, false]) assert(loiCua(() => chon(x.cy, { chon: quayLai ? 'tam_dung' : 'ket_thuc', date: ngay })) === 400, `Bước tiếp ${ngay}`);
      for (const viec of ['tam-dung', 'ket-thuc']) for (const date of ['31/02/2026', '2026-13-01', 20261201]) assert(loiCua(() => hl.chay(Q(), { viec, studentIds: [y.sid], date })) === 400, `Hàng loạt ${date}`);
    });
    for (const s of [x.sid, y.sid]) assert(one('SELECT status AS s FROM students WHERE id = ?', s).s === 'active', 'HV giữ nguyên');
  });
  check('D63a-2b · ô ngày đang báo lỗi chặn mọi nút lưu cùng hộp; nút lưu phụ cạnh ô ngày đều có dấu; ô mặc định hôm nay thì giữ chữ sai', () => {
    const o = goc('web/src/ui/ONgay.tsx');
    for (const c of ["const NUT_LUU = '.btn-primary, [data-nut-luu]';", "document.addEventListener('click', chan, true);", 'if (loc || disabled || (!loi && !loiGio)) return;', 'if (!vuaSai.current && canDongBoONgay(']) assert(o.includes(c), `ONgay: ${c}`);
    const PHU: Record<string, RegExp> = {
      'web/src/ui/KhuonViec.tsx': /onClick=\{\(\) => luu\(false\)\}/, 'web/src/modules/congViec/PanelSauThi.tsx': /onClick=\{\(\) => void luu\(\)\}/, 'web/src/modules/cases/CapNhatTuan.tsx': /luuNhap\(\)\}/,
      'web/src/modules/yThuc/KhaiBacPanel.tsx': /onClick=\{\(\) => void luu\(\)\}/, 'web/src/modules/yThuc/KhaiBacLoPanel.tsx': /onClick=\{\(\) => void luu\(\)\}/, 'web/src/modules/yThuc/RecordViolationPanel.tsx': /onClick=\{\(\) => void submit\(true\)\}/,
      'web/src/modules/classes/CuoiKhoaLop.tsx': /onClick=\{\(\) => (luuNhap\(\)|chotDong\(r\))\}/, 'web/src/modules/students/ChuyenLopPanel.tsx': /onClick=\{\(\) => void gui\(trung\)\}/,
    };
    for (const [f, re] of Object.entries(PHU)) for (const d of goc(f).split('<button').slice(1)) { const nut = d.slice(0, d.indexOf('</button>')); if (re.test(nut)) assert(/btn-primary|data-nut-luu/.test(nut), `${f}: ${nut.slice(0, 120)}`); }
    for (const [f, c] of [['web/src/modules/students/HopTamDungKetThuc.tsx', 'value={ngay || homNay || null}'], ['web/src/modules/students/hoSo/KhungThiThat.tsx', 'value={x.dung.ngay || homNay || null}'], ['web/src/modules/students/PanelLoTrinhMoi.tsx', 'value={v.ngay || homNay || null}']]) assert(goc(f).includes(c), f);
  });
  check('D63a-10 · form, dòng đọc của Lộ trình mới và Bước tiếp ghi "Môn học" (Đợt 83c, một tên với Hồ sơ, Thêm HV)', () => {
    for (const f of ['web/src/modules/congViec/PanelSauThi.tsx', 'web/src/modules/students/PanelLoTrinhMoi.tsx', 'web/src/modules/students/PanelBuocTiep.tsx', 'web/src/modules/students/hoSo/KhungThiThat.tsx']) assert(!/t\('Kỹ năng học'\)/.test(goc(f)), `${f} còn "Kỹ năng học"`);
  });
}
