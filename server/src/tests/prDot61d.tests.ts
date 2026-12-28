/** PHÉP KIỂM ĐỢT 61, lô 6 và lô 7 (`docs/superpowers/specs/2026-12-29-dot-61/ke-hoach.md`, ý 46 đến 59). Mỗi ca cuộn lại (`thu`). */
import type { YThucTestKit } from './yThuc.tests.ts';
import { LUOT_LO_TRINH_CUOI_SQL } from '../students/tamDung.ts';

export async function runPrDot61dTests(t: YThucTestKit) {
  const { check, checkAsync, assert, conn, P, classId } = t as any;
  console.log('\nĐợt 61 · lô 6, 7: điểm, Test, vắng, Báo cáo PH');
  const attempts: any = await import('../fasttrack/attempts.ts');
  const regular: any = await import('../normal/regular.ts');
  const ss: any = await import('../fasttrack/skillSchedule.ts');
  const kh: any = await import('../keHoach/keHoachTest.ts');
  const week: any = await import('../platform/week.ts');
  const xb: any = await import('../classes/xuatBaoCaoPh.ts');
  const dom: any = await import('../../../shared/domain/index.ts');
  const { getConfig, setConfig }: any = await import('../demoConfig.ts');
  const { KHOA_MOC_BC_PH_VIEC_GV }: any = await import('../migrate/prBcPhViecGv.ts');
  const { xoaNho }: any = await import('../platform/nguCanhRequest.ts');

  const get = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const bang = (a: unknown, b: unknown, ten: string) => assert(JSON.stringify(a) === JSON.stringify(b), `${ten}: ${JSON.stringify(a)} ≠ ${JSON.stringify(b)}`);
  const thu = (fn: () => void) => () => {
    conn.exec('BEGIN IMMEDIATE');
    try { xoaNho(); fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); }
  };
  const lam = <T>(fn: () => T): T => { xoaNho(); const r = fn(); xoaNho(); return r; };
  const loiCua = (fn: () => unknown) => { try { lam(fn); return null; } catch (e: any) { return e.message as string; } };

  // ---------------------------------------------------------------- ý 47 · Vắng lần nữa khi tuần đã dời tới CHƯA TỚI
  const WS = '2026-11-02', W1S = '2026-11-09', TRONG = '2026-11-04', BU = '2026-11-11';
  const pid = (w: string) => week.ensurePeriod(w).id as number;
  const FT = classId('MB FT 101');
  const luotMt = all(
    `SELECT a.id, a.student_id FROM assessment_attempts a JOIN students s ON s.id = a.student_id AND s.status = 'active' AND s.archived_at IS NULL AND ${LUOT_LO_TRINH_CUOI_SQL('a')}
      JOIN enrollments e ON e.student_id = s.id AND e.class_id = a.class_id AND e.status = 'active'
     WHERE a.class_id = ? AND a.kind = 'mock' AND a.status != 'cancelled' AND a.lich_su = 0
       AND a.attempt_no = (SELECT MAX(x.attempt_no) FROM assessment_attempts x WHERE x.cycle_id = a.cycle_id AND x.kind = 'mock') ORDER BY a.id LIMIT 1`, FT)[0] as { id: number; student_id: number };
  const luotSach = () => {
    const aid = luotMt.id, W = pid(WS);
    ss.ensureSkillRows(aid);
    for (const b of ['assessment_scores', 'skill_move_requests', 'attempt_skill_skips', 'ket_qua_huy']) conn.prepare(`DELETE FROM ${b} WHERE attempt_id = ?`).run(aid);
    conn.prepare(`UPDATE attempt_skills SET planned_period_id = ?, sit_status = 'scheduled', required = 1, absence_move_count = 0, huy_vang = 0, absent_from_no_show = 0, deadline_override = NULL WHERE attempt_id = ?`).run(W, aid);
    conn.prepare(`UPDATE assessment_attempts SET status = 'planned', lich_su = 0, planned_period_id = ?, deadline_override = NULL WHERE id = ?`).run(W, aid);
    conn.prepare('UPDATE attempt_skills SET planned_period_id = NULL WHERE planned_period_id IN (?, ?) AND attempt_id != ?').run(W, pid(W1S), aid);
    return aid;
  };
  const ky = (aid: number, k: string) => get('SELECT k.absence_move_count lan, k.sit_status sit, rp.week_start tuan FROM attempt_skills k LEFT JOIN report_periods rp ON rp.id = k.planned_period_id WHERE k.attempt_id = ? AND k.skill = ?', aid, k);
  const cu = (aid: number) => conn.prepare(`UPDATE assessment_scores SET no_show_at = '2026-11-04T01:00:00.000Z' WHERE attempt_id = ?`).run(aid);
  const oMock = (aid: number, k: string, today: string) => lam(() => attempts.classScoreSheet(P.mbManager, FT, pid(W1S), today)).rows.find((r: any) => r.attemptId === aid)?.cells.find((c: any) => c.skill === k);
  check('D61d-47a · Mock đã dời vì vắng, tuần mới chưa tới: ghi vắng nữa thì máy chủ từ chối, lần vắng 1 còn nguyên; tới tuần mới thì ghi được', thu(() => {
    const aid = luotSach(), ghi = (k: string, today: string) => attempts.saveScore(P.mbManager, aid, k, { noShow: true }, today);
    lam(() => ghi('reading', TRONG)); lam(() => ghi('writing1', TRONG)); cu(aid);
    bang(ky(aid, 'reading'), { lan: 1, sit: 'scheduled', tuan: W1S }, 'vắng 1');
    const truoc = all('SELECT * FROM assessment_scores WHERE attempt_id = ?', aid);
    for (const k of ['reading', 'writing2']) {
      const l = loiCua(() => ghi(k, TRONG));
      assert(!!l && /W2 NOV/.test(l), `${k}: ${l}`);
    }
    bang(all('SELECT * FROM assessment_scores WHERE attempt_id = ?', aid), truoc, 'dòng điểm');
    bang(ky(aid, 'reading'), { lan: 1, sit: 'scheduled', tuan: W1S }, 'sau từ chối');
    lam(() => ghi('reading', BU));
    bang(ky(aid, 'reading').sit, 'cancelled', 'tới tuần: huỷ');
    lam(() => attempts.saveScore(P.mbManager, aid, 'reading', { noShow: false }, BU));
    bang(ky(aid, 'reading'), { lan: 1, sit: 'scheduled', tuan: W1S }, 'Hoàn tác chỉ gỡ lần 2');
  }));
  check('D61d-47b · ô đã dời, tuần mới chưa tới: không có "Vắng → huỷ bài" ở lưới điểm lẫn Kế hoạch Test; tới tuần thì có', thu(() => {
    const aid = luotSach();
    lam(() => attempts.saveScore(P.mbManager, aid, 'reading', { noShow: true }, TRONG));
    const oKh = (today: string) => (Object.values(lam(() => kh.luoiFT(P.mbManager, FT, today)).hang.find((x: any) => x.studentId === luotMt.student_id).dot) as any[]).find((x) => x.attemptId === aid).kn.reading;
    assert(!oMock(aid, 'reading', TRONG).vangRa && !oKh(TRONG).vangRa, JSON.stringify([oMock(aid, 'reading', TRONG).vangRa, oKh(TRONG).vangRa]));
    bang([oMock(aid, 'reading', BU).vangRa?.kq, oKh(BU).vangRa?.kq], ['huy', 'huy'], 'tới tuần');
  }));
  check('D61d-47c · lớp thường cùng luật: đã dời mà tuần mới chưa tới thì từ chối, gửi lặp ngay sau khi ghi thì báo "lặp", không ghi thêm', thu(() => {
    const FOU = classId('MB FOU 12'), now = new Date().toISOString(), W = pid(WS);
    const sid = Number(conn.prepare(`INSERT INTO students (student_code, full_name, normalized_name, branch_id, status, created_at) VALUES ('PISA-D61D', 'Hoc vien D61D', 'hoc vien d61d', (SELECT branch_id FROM classes WHERE id = ?), 'active', ?)`).run(FOU, now).lastInsertRowid);
    conn.prepare(`INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?,?, 'active', '2026-10-05', ?)`).run(sid, FOU, now);
    const cy = Number(conn.prepare(`INSERT INTO learning_cycles (student_id, seq, route, programme_code, started_at, status, created_at) VALUES (?, 1, NULL, 'FOU', '2026-10-05', 'active', ?)`).run(sid, now).lastInsertRowid);
    const aid = Number(conn.prepare(`INSERT INTO assessment_attempts (cycle_id, student_id, attempt_no, kind, class_id, planned_period_id, status, created_at) VALUES (?,?,1,'progress',?,?, 'planned', ?)`).run(cy, sid, FOU, W, now).lastInsertRowid);
    ss.ensureSkillRows(aid);
    const ghi = () => regular.saveRegularScore(P.mbManager, aid, 'listening', { noShow: true }, TRONG);
    assert(lam(ghi).moved, 'vắng 1');
    const l = lam(ghi); assert(l.lapVang && !l.moved, `gửi lặp: ${JSON.stringify(l)}`);
    cu(aid);
    assert(/W2 NOV/.test(loiCua(ghi) ?? ''), 'từ chối');
    bang(ky(aid, 'listening').tuan, W1S, 'tuần giữ');
  }));

  // ---------------------------------------------------------------- Báo cáo PH · HV đổi lớp giữa tháng: đang ở MB FT 105 (B), trước ở MB FT 101 (A)
  const NAY = '2026-12-25', DOT = 'thang:2026-12', A = FT, B = classId('MB FT 105') as number, QL = P.mbManager;
  const HV = get("SELECT student_id AS id FROM enrollments WHERE class_id = ? AND status = 'active' AND ended_at IS NULL ORDER BY student_id", B).id as number;
  const thuBc = (fn: () => void) => () => {
    const cu = [getConfig('demo_date'), getConfig(KHOA_MOC_BC_PH_VIEC_GV)];
    try { thu(() => { setConfig('demo_date', NAY); setConfig(KHOA_MOC_BC_PH_VIEC_GV, '2026-10-01'); xoaNho(); fn(); })(); }
    finally { setConfig('demo_date', cu[0] ?? ''); if (cu[1]) setConfig(KHOA_MOC_BC_PH_VIEC_GV, cu[1]); xoaNho(); }
  };
  const hocHaiLop = () => {
    conn.prepare('DELETE FROM enrollments WHERE student_id = ?').run(HV);
    for (const [lop, tu, den] of [[A, '2026-09-07', '2026-12-21'], [B, '2026-12-21', null]] as const) conn.prepare('INSERT INTO enrollments (student_id, class_id, status, started_at, ended_at, created_at) VALUES (?, ?, ?, ?, ?, ?)').run(HV, lop, den ? 'transferred' : 'active', tu, den, `${tu}T00:00:00.000Z`);
  };
  const gvBc = (lop: number, phan: string): number => get(`SELECT user_id AS u FROM teacher_assignments WHERE class_id = ? AND status = 'active' AND ${phan === 'chung' ? 'is_core = 1' : `is_core = 0 AND skill = '${phan}'`}`, lop).u;
  const ten = (uid: number) => get('SELECT full_name AS t FROM users WHERE id = ?', uid).t as string;
  check('D61d-53 · Báo cáo PH cả lớp, HV đổi lớp giữa tháng: Excel (một lớp, nhiều lớp) và PDF in GV theo từng HV; lớp không ai đổi thì giữ một tên như mẫu', thuBc(() => {
    const hangGv = (r: any) => (r.sheets.find((x: any) => x.aoa[0][0] === get('SELECT code FROM classes WHERE id = ?', B).code).aoa as any[][]).filter((h) => /Teacher\)|Core teacher/i.test(String(h[0])));
    const xuat = (kieu: string) => lam(() => xb.xuatLopBaoCaoPh(QL, B, DOT, null, kieu));
    for (const h of hangGv(xuat('xlsx'))) assert(h.length === 2, `một tên cho cả lớp: ${JSON.stringify(h)}`);
    hocHaiLop();
    const tenHv = get('SELECT full_name AS t FROM students WHERE id = ?', HV).t;
    const nhieu = lam(() => xb.xuatBaoCaoPhNhieu(QL, { ids: all("SELECT student_id AS id FROM enrollments WHERE class_id = ? AND status = 'active'", B).map((x) => x.id), thang: '2026-12' }));
    for (const r of [xuat('xlsx'), nhieu]) {
      const dau = r.sheets.find((x: any) => x.aoa[0].includes(tenHv)).aoa[0] as string[], hang = hangGv(r);
      hang.forEach((h, i) => {
        const phan = ['chung', 'listening', 'reading', 'writing1', 'writing2', 'speaking'][i];
        dau.slice(1).forEach((x, j) => bang(h[j + 1], ten(gvBc(x === tenHv ? A : B, phan)), `${phan} · cột ${j + 1}`));
      });
      assert(hang.length === 6, `số hàng GV ${hang.length}`);
    }
    for (const e of xuat('pdf').ds) for (const p of e.phan) bang(p.gv, ten(gvBc(e.hocVien === tenHv ? A : B, p.khoa)), `PDF ${p.khoa}`);
  }));

  // ---------------------------------------------------------------- ý 55 · GV cũ bấm tin "Việc chuyển sang …"
  const accounts: any = await import('../platform/accounts.ts');
  const bc: any = await import('../classes/baoCaoPh.ts');
  const nvb: any = await import('../classes/nguoiVietBc.ts');
  const { loadPrincipal }: any = await import('../permissions.ts');
  const { moViecTheoKhoa }: any = await import('../worklist/moViec.ts');
  let soTk = 0;
  const gvMoi = (t0: string) => accounts.createAccount(P.admin, { email: `dot61d.${++soTk}${accounts.EMAIL_SUFFIX}`, password: `matkhau-dot61d-${soTk}`, fullName: `DOT61D ${t0}`, roles: [{ role: 'teacher', branches: ['MB'] }] }).userId as number;
  const doi = (phan: string, moi: number | null, nguoiCu: number | null = null, hv: number | null = null) => lam(() => nvb.doiNguoiViet(QL, B, { dot: DOT, phan, studentId: hv, userId: moi, nguoiCu })) as { luot: number };
  const tinCua = (u: number) => all("SELECT id, title, duong, created_at AS luc FROM notifications WHERE user_id = ? AND dedup_key LIKE 'bc-ph-nguoi:%' ORDER BY id", u);
  const khoaTin = (u: number) => decodeURIComponent(tinCua(u).at(-1).duong.split('viec=')[1] ?? '');
  /** Bấm tin như web: mở việc của link → trang theo khoá việc → phần đầu mở được → danh sách HV. */
  const bamTin = (u: number) => {
    const p = () => loadPrincipal(u), d = lam(() => moViecTheoKhoa(p(), khoaTin(u))), dot = d.key.split(':').slice(3).join(':');
    const tr = lam(() => bc.trangBaoCaoPh(p(), B, dot)), cot = tr.phan.filter((x: any) => !x.khongXem && x.gv.some((g: any) => g.id === d.ownerId)).map((x: any) => x.khoa);
    return { chu: d.ownerId, chiXem: d.chiXem, daGiaoCho: d.daGiaoCho, cot, hv: cot.map((k: string) => lam(() => bc.phanBaoCaoPh(p(), B, dot, k)).em.map((e: any) => [e.id, e.viet])), tatCa: tr.em.map((e: any) => e.id) };
  };
  check('D61d-55a · Head giao cả ba cột cho người khác: GV cũ của một HV bấm tin → đúng phần mình từng viết, đúng HV đó, chỉ đọc', thuBc(() => {
    hocHaiLop();
    const X = gvBc(A, 'speaking'), C = gvMoi('C');
    for (const k of ['listening', 'reading', 'speaking']) doi(k, C);
    const r = bamTin(X);
    bang([r.chu, r.chiXem, r.cot, r.hv, r.tatCa], [C, true, ['speaking'], [[[HV, false]]], [HV]], 'mở từ tin');
  }));
  check('D61d-55b · Head đổi thêm lần nữa: tin chưa đọc ghi người đang viết, không thêm tin, link vẫn mở; người vừa thôi cũng mở được', thuBc(() => {
    hocHaiLop();
    const X = gvBc(A, 'speaking'), C = gvMoi('C'), Z = gvMoi('Z');
    for (const k of ['listening', 'reading', 'speaking']) doi(k, C);
    const n = tinCua(X).length, luc = tinCua(X).at(-1).luc;
    for (const k of ['listening', 'reading', 'speaking']) doi(k, Z, C);
    bang([tinCua(X).length, tinCua(X).at(-1).luc], [n, luc], 'không tin mới, không đẩy lên đầu');
    assert(tinCua(X).at(-1).title.startsWith(`Việc chuyển sang ${ten(Z)}:`), tinCua(X).at(-1).title);
    const r = bamTin(X);
    bang([r.chu, r.chiXem, r.cot, r.hv], [Z, true, ['speaking'], [[[HV, false]]]], 'mở từ tin');
    conn.prepare('UPDATE notifications SET read_at = ? WHERE user_id = ?').run(luc, X);
    const W = gvMoi('W'); doi('speaking', W, Z);
    bang([tinCua(X).length, tinCua(X).at(-1).title.startsWith(`Việc chuyển sang ${ten(W)}:`), bamTin(X).chu, get('SELECT COUNT(*) AS n FROM notifications WHERE user_id = ? AND read_at IS NULL', X).n], [n, true, W, 0], 'tin đã đọc: đổi tên, vẫn đã đọc');
  }));
  check('D61d-55c · Đổi tiếp ĐÚNG ô của GV cũ khi người giữa còn cột khác: tin và việc mở theo người đang viết ô đó, không theo người giữa', thuBc(() => {
    hocHaiLop();
    const X = gvBc(A, 'speaking'), C = gvMoi('C'), Z = gvMoi('Z');
    for (const k of ['listening', 'speaking']) doi(k, C);
    doi('speaking', Z, C);
    assert(tinCua(X).at(-1).title.startsWith(`Việc chuyển sang ${ten(Z)}:`), tinCua(X).at(-1).title);
    const r = bamTin(X);
    bang([r.chu, r.chiXem, r.cot, r.hv], [Z, true, ['speaking'], [[[HV, false]]]], 'mở từ tin');
    const y = gvMoi('ngoài');
    assert(loiCua(() => moViecTheoKhoa(loadPrincipal(y), khoaTin(X))) !== null && loiCua(() => bc.phanBaoCaoPh(loadPrincipal(y), B, DOT, 'reading')) !== null, 'người ngoài vẫn bị chặn');
    assert(loiCua(() => bc.phanBaoCaoPh(loadPrincipal(X), B, DOT, 'listening')) !== null, 'phần không phải của mình vẫn bị chặn');
  }));

  // ---------------------------------------------------------------- ý 54 · hộp Đổi người viết đứng ở "Đang tải…"
  await checkAsync('D61d-54 · đang tải lần đầu mà `quenBanXem` bỏ lời gọi: khối chưa có dữ liệu thì tự gọi lại, đã có thì giữ bản đang hiện', async () => {
    const ua: any = await import('../../../web/src/lib/useApi.ts');
    const goc = globalThis.fetch, cho: (() => void)[] = [];
    globalThis.fetch = (() => new Promise((res) => { cho.push(() => res({ ok: true, status: 200, text: async () => '{"v":1}' } as Response)); })) as typeof fetch;
    try {
      for (const co of [false, true]) {
        const log = { data: [] as unknown[], tai: [] as boolean[], lai: 0 }, path = `/d61d/bao-cao-ph/nguoi?co=${co}`;
        ua.batDauTai(path, { latest: { current: 0 }, currentPath: { current: co ? path : null }, coDuLieu: { current: co }, setData: (d: unknown) => log.data.push(d), setFetching: (v: boolean) => log.tai.push(v), setError: () => {}, reload: () => { log.lai += 1; } });
        ua.quenBanXem('/d61d/bao-cao-ph');
        cho.pop()!();
        await new Promise((r) => setTimeout(r, 20));
        assert(!log.data.some((d) => d) && log.lai === (co ? 0 : 1) && log.tai.at(-1) === !co, `${co}: ${JSON.stringify(log)}`);
      }
    } finally { globalThis.fetch = goc; }
  });

  // ---------------------------------------------------------------- ý 56, 57 · trống như chưa viết; ngày xử lý
  check('D61d-56 · xoá hết mức và chữ rồi lưu: ô về "chưa viết" ở bảng lớp và ở số nháp của việc GV; còn một mức tự chọn hoặc "không in điểm" thì vẫn là Nháp', thuBc(() => {
    const dm = B, u = gvBc(B, 'reading'), p = () => loadPrincipal(u);
    const o = () => lam(() => bc.trangBaoCaoPh(QL, dm, DOT)).em.find((e: any) => e.id === HV).o.reading;
    const nhap = () => lam(() => xb.viecBaoCaoPhGv([{ userId: u, ten: '', assignments: p().assignments, lopCu: [] }], NAY)).find((x: any) => x.classId === dm && x.dot === DOT)?.nhap;
    const khoaTc = dom.tieuChiPhan(bc.boPhanCua(bc.docLop(dm)).find((x: any) => x.khoa === 'reading'))[0].khoa as string;
    const luu = (b: object) => lam(() => bc.luuBaoCaoPh(p(), dm, { dot: DOT, phan: 'reading', studentId: HV, muc: {}, datSan: [], chu: '', ...b }));
    conn.prepare('DELETE FROM bao_cao_ph WHERE dot = ? AND class_id = ?').run(DOT, dm);
    bang([o(), nhap()], [null, 0], 'trước');
    luu({ muc: { [khoaTc]: 'kha' } }); bang([o(), nhap()], ['nhap', 1], 'một mức');
    luu({}); bang([o(), nhap()], [null, 0], 'xoá hết');
    luu({ muc: { [khoaTc]: 'kha' }, datSan: [khoaTc] }); bang([o(), nhap()], [null, 0], 'chỉ mức đặt sẵn');
    luu({ boDiem: true }); bang([o(), nhap()], ['nhap', 1], 'không in điểm');
    luu({ chu: 'Ghi thử' }); bang([o(), nhap()], ['du', 0], 'có chữ');
    const r = (x: object) => dom.trongBc({ muc: {}, datSan: [], chu: '', diemSua: null, boDiem: false, ...x });
    bang([r({}), r({ muc: { a: 'kha' } }), r({ muc: { a: 'kha' }, datSan: ['a'] }), r({ boDiem: true }), r({ diemSua: 0 }), r({ chu: ' ' })], [true, false, true, false, false, true], 'web cùng luật');
  }));
  check('D61d-51 · Xếp cả lớp theo đề xuất ở lớp thường chưa có tuần khai giảng: câu báo nói ai nhập, nhập ở đâu', thu(() => {
    const id = classId('MB FOU 12');
    conn.prepare('UPDATE classes SET start_period_id = NULL, start_date = NULL, progress_week_override = NULL, final_week_override = NULL WHERE id = ?').run(id);
    const l = loiCua(() => regular.planRegularTests(P.mbManager, id)) ?? '';
    assert(/tuần khai giảng/.test(l) && /GVCN, Head hoặc Admin/.test(l) && /Thông tin lớp/.test(l), l);
  }));
}
