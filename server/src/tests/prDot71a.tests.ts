/**
 * PHÉP KIỂM ĐỢT 71a (`docs/superpowers/specs/2026-12-30-dot-71-sua-loi-ra/ke-hoach.md`, nhóm 1 và 5):
 * Lịch thi hai người cùng sửa một ô (K4-L01, L03, L21) · Xét kỳ vọng gom hai lớp cũ, số Case trên nút (K3-L01, L03) · Áp lịch MT vướng ngày thi, đã thi thì xoá (K3-L02, L11).
 * Máy chủ gọi thẳng API bằng hai người; web chạy thật bằng khung React giả của Đợt 40c-2.
 */
import type { YThucTestKit } from './yThuc.tests.ts';
import { napWebThiThat, timPt } from './prDot40c2.tests.ts';
import { emailThu } from '../seed/emailThu.ts';

export async function runPrDot71aTests(t: YThucTestKit) {
  const { checkAsync, assert, conn, TODAY, P, addDays } = t as any;
  const { xoaNho }: any = await import('../platform/nguCanhRequest.ts');
  const intake: any = await import('../classes/intake.ts');
  const week: any = await import('../platform/week.ts');
  const lenh: any = await import('../classes/lenhChuyen.ts');
  const mywork: any = await import('../worklist/mywork.ts');
  const accounts: any = await import('../platform/accounts.ts');
  const { getConfig, setConfig } = await import('../demoConfig.ts');
  const { createApp } = await import('../app.ts');
  const dm: any = await import('../../../shared/domain/index.ts');
  console.log('\nĐỢT 71a: Lịch thi hai người cùng sửa, Xét kỳ vọng hai lớp cũ, lịch MT vướng ngày thi');

  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const one = (sql: string, ...a: unknown[]) => all(sql, ...a)[0];
  const bang = (a: unknown, b: unknown, ten: string) => assert(JSON.stringify(a) === JSON.stringify(b), `${ten}: ${JSON.stringify(a)} ≠ ${JSON.stringify(b)}`);
  const MB = one(`SELECT id FROM branches WHERE code = 'MB'`).id as number;
  const NOW = new Date().toISOString(), T2 = week.mondayOf(TODAY) as string, HEAD = P.mbManager.userId as number;
  let so = 0;
  const nguoi = (role: string, ten: string) => accounts.createAccount(P.admin, { email: `d71a.${++so}${accounts.EMAIL_SUFFIX}`, password: 'matkhau-d71a', fullName: ten, roles: [{ role, branches: ['MB'] }] }).userId as number;
  const KHAC = nguoi('office_admin', 'Admin Thử');   // sửa được Lịch thi như Head
  const tenHead = one('SELECT full_name t FROM users WHERE id = ?', HEAD).t as string;
  const lop = (kind: string, start: string) => intake.createClass(P.admin, { code: `MB D71A-${++so}`, branchId: MB, kind, isFastTrack: kind === 'FT', route: kind === 'FT' ? 'LT1' : null, startDate: start, startPeriodId: week.ensurePeriod(start).id }).id as number;
  const maLop = (id: number) => one('SELECT code FROM classes WHERE id = ?', id).code as string;

  const may = createApp().listen(0);
  const nap: { web: Awaited<ReturnType<typeof napWebThiThat>> | null } = { web: null };
  try {
    const cong = (may.address() as any).port as number, phien = new Map<number, string>();
    const goi = async (u: number, method: string, url: string, body?: unknown): Promise<{ ma: number; than: any }> => {
      if (!phien.has(u)) {
        const s = await fetch(`http://127.0.0.1:${cong}/api/demo/session`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ userId: u }) });
        phien.set(u, (s.headers.get('set-cookie') ?? '').split(';')[0]);
      }
      const r = await fetch(`http://127.0.0.1:${cong}/api${url}`, { method, headers: { 'content-type': 'application/json', cookie: phien.get(u)! }, ...(body === undefined ? {} : { body: JSON.stringify(body) }) });
      xoaNho();
      return { ma: r.status, than: await r.json().catch(() => null) };
    };
    const ok = async (...a: Parameters<typeof goi>) => { const r = await goi(...a); if (r.ma !== 200) throw new Error(`${a[1]} ${a[2]} ${JSON.stringify(a[3] ?? '')}: ${r.ma} ${JSON.stringify(r.than).slice(0, 300)}`); return r.than; };
    const web = async () => (nap.web ??= await napWebThiThat((m, u, b) => goi(HEAD, m, u, b), TODAY, ['students/GocLichThi.tsx:GocLichThi', 'students/StudentPlanPanel.tsx:StudentPlanPanel', 'congViec/PanelXetKyVong.tsx:PanelXetKyVong']
      .map((x) => { const [f, ten] = x.split(':'); return `export { ${ten} } from './web/src/modules/${f}';`; }).join('\n')));
    /** Vẽ một khối con (trạng thái riêng, không đụng khối cha). */
    const veCon = (S: any, el: any) => { const { h, i } = S; S.h = []; S.i = 0; try { return el.type(el.props); } finally { S.h = h; S.i = i; } };
    const chu = (x: any): string => (x == null || typeof x === 'boolean' ? '' : Array.isArray(x) ? x.map(chu).join('') : typeof x === 'object' ? chu(x.props?.children) : String(x));
    /** Phần tử của khối `ten` (esbuild thêm số khi trùng tên). */
    const la = (y: any, ten: string) => typeof y.type === 'function' && y.type.name.replace(/\d+$/, '') === ten;
    const nut = (cay: any, ten: string) => timPt(cay, (y) => y.type === 'button' && chu(y) === ten)[0];
    const viecHead = () => { xoaNho(); return mywork.myWork(P.mbManager, {}).items as any[]; };
    const cho = () => new Promise((r) => setTimeout(r, 0));

    // ================================================================ Nhóm 1 · Lịch thi
    const FT = lop('FT', addDays(T2, -70)), thang = addDays(TODAY, 40).slice(0, 7), ngayA = `${thang}-20`, ngayB = `${thang}-22`;
    /** HV ở lớp FT, tháng thi và ba ô đã có giá trị do Head ghi. */
    const hvThi = async () => {
      const bd = addDays(T2, -70), ten = `Học viên D71A ${++so}`;
      const sid = Number(conn.prepare(`INSERT INTO students (student_code, full_name, normalized_name, branch_id, status, created_at) VALUES (?,?,?,?, 'active', ?)`).run(`PISA-D71A-${so}`, ten, ten.toLowerCase(), MB, NOW).lastInsertRowid);
      conn.prepare(`INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?,?, 'active', ?, ?)`).run(sid, FT, bd, NOW);
      const cy = Number(conn.prepare(`INSERT INTO learning_cycles (student_id, seq, route, programme_code, target_score, start_period_id, started_at, status, created_at) VALUES (?,1,'LT1','FT',6.5,?,?, 'active', ?)`).run(sid, week.ensurePeriod(bd).id, bd, NOW).lastInsertRowid);
      const L = `/hoc-vien-lop/lich-thi/${cy}`;
      await ok(HEAD, 'PUT', L, { ketLuan: 'chuyen-thang', thang, ghiChu: 'gốc', noiThi: 'IDP' });
      return { sid, cy, L, ten };
    };
    const dong = (cy: number) => one('SELECT lich_thi_ghi_chu g, noi_thi n, exam_date d, exam_month m FROM learning_cycles WHERE id = ?', cy);
    /** Ba ô: thân gửi khi ghi giá trị `v`, giá trị gốc, hai giá trị khác nhau. */
    const O = {
      ghiChu: { than: (v: string) => ({ ghiChu: v }), goc: 'gốc', a: 'chữ của Head', b: 'chữ của Admin', doc: (cy: number) => dong(cy).g, hien: (v: string) => v },
      noiThi: { than: (v: string) => ({ noiThi: v }), goc: 'IDP', a: 'BC', b: 'IDP Hà Nội', doc: (cy: number) => dong(cy).n, hien: (v: string) => v },
      lich: { than: (v: string) => ({ ketLuan: 'chot-ngay', ngay: v }), goc: thang, a: ngayA, b: ngayB, doc: (cy: number) => dong(cy).d, hien: (v: string) => dm.ngayNgan(v) },
    } as const;

    await checkAsync('71a-1 · Ghi chú, Nơi thi, ngày thi: người sau nhận 409 kèm giá trị mới, dữ liệu người trước còn nguyên, không dòng nhật ký nào thêm; gửi lại với giá trị mới thì lưu', async () => {
      const nk = (cy: number) => one(`SELECT COUNT(*) c FROM audit_logs WHERE entity_id = ? AND entity_type IN ('lich_thi', 'learning_cycle')`, cy).c;
      for (const [k, o] of Object.entries(O)) {
        const x = await hvThi();
        await ok(HEAD, 'PUT', x.L, { ...o.than(o.a), cu: { [k]: o.goc } });
        const n = nk(x.cy), r = await goi(KHAC, 'PUT', x.L, { ...o.than(o.b), cu: { [k]: o.goc } }), d = r.than?.details ?? {};
        bang([r.ma, o.doc(x.cy), nk(x.cy)], [409, o.a, n], `${k}: người sau`);
        bang([d.truong, d.hien, d.ai, d.chu], [k, o.a, tenHead, o.hien(o.a)], `${k}: chi tiết`);
        assert(r.than.error.startsWith(`${tenHead} vừa sửa lúc `), `${k}: câu báo ${r.than.error}`);
        bang([d.moi.luu?.ghiChu ?? null, d.moi.noiThi, d.moi.lichThi.ngay ?? d.moi.lichThi.thang], [dong(x.cy).g, dong(x.cy).n, dong(x.cy).d ?? dong(x.cy).m], `${k}: hàng mới nhất`);
        await ok(KHAC, 'PUT', x.L, { ...o.than(o.b), cu: { [k]: o.a } });
        bang(o.doc(x.cy), o.b, `${k}: giữ của tôi`);
      }
    });

    await checkAsync('71a-2 · Hoàn tác của người trước sau khi người sau đã lưu: 409, không đè; người kia xoá trắng thì báo "trống"', async () => {
      for (const [k, o] of Object.entries(O)) {
        const x = await hvThi();
        await ok(HEAD, 'PUT', x.L, { ...o.than(o.a), cu: { [k]: o.goc } });
        await ok(KHAC, 'PUT', x.L, { ...o.than(o.b), cu: { [k]: o.a } });
        const lui = k === 'lich' ? { ketLuan: 'chuyen-thang', thang } : o.than(o.goc);
        const r = await goi(HEAD, 'PUT', x.L, { ...lui, cu: { [k]: o.a } });
        bang([r.ma, r.than?.details?.ai, o.doc(x.cy)], [409, 'Admin Thử', o.b], `${k}: Hoàn tác`);
        await ok(KHAC, 'PUT', x.L, k === 'lich' ? { boLich: true } : o.than(''));
        const s = await goi(HEAD, 'PUT', x.L, { ...o.than(o.a), cu: { [k]: o.b } });
        bang([s.ma, s.than?.details?.hien, s.than?.details?.chu, o.doc(x.cy)], [409, null, 'trống', null], `${k}: người kia vừa xoá`);
      }
    });

    await checkAsync('71a-3 · Một người sửa hai lần liền không bị hỏi; không gửi giá trị cũ thì lưu như trước; ô khác vừa đổi không chặn; giá trị trùng bản đang lưu không chặn', async () => {
      for (const [k, o] of Object.entries(O)) {
        const x = await hvThi();
        await ok(KHAC, 'PUT', x.L, { ...o.than(o.a), cu: { [k]: o.goc } });
        await ok(KHAC, 'PUT', x.L, { ...o.than(o.b), cu: { [k]: o.goc } });   // lần đầu còn đang gửi, ô còn giữ giá trị lúc mở
        await ok(HEAD, 'PUT', x.L, { ...o.than(o.b), cu: { [k]: o.goc } });
        bang(o.doc(x.cy), o.b, `${k}: hai lần liền`);
        await ok(KHAC, 'PUT', x.L, o.than(o.a));
        for (const cu of [undefined, null, 'x', ['x']]) await ok(HEAD, 'PUT', x.L, { ...o.than(o.b), cu });
        bang(o.doc(x.cy), o.b, `${k}: không gửi giá trị cũ`);
        await ok(KHAC, 'PUT', x.L, k === 'ghiChu' ? { noiThi: 'BC' } : { ghiChu: 'ô khác' });
        await ok(HEAD, 'PUT', x.L, { ...o.than(o.a), cu: { [k]: o.b } });
        bang(o.doc(x.cy), o.a, `${k}: ô khác vừa đổi`);
      }
      /* Một thân hai ô, một ô lệch: không ghi ô nào. */
      const x = await hvThi();
      await ok(KHAC, 'PUT', x.L, { noiThi: 'BC' });
      const r = await goi(HEAD, 'PUT', x.L, { ghiChu: 'mới', noiThi: 'IDP Hà Nội', cu: { ghiChu: 'gốc', noiThi: 'IDP' } });
      bang([r.ma, dong(x.cy).g, dong(x.cy).n], [409, 'gốc', 'BC'], 'hai ô, một ô lệch');
      /* Lịch theo tuần dự kiến: giữ nguyên tuần thì không lệch. */
      const tuan = week.mondayOf(`${thang}-15`);
      await ok(KHAC, 'PUT', x.L, { ketLuan: 'chuyen-thang', thang, tuan });
      await ok(HEAD, 'PUT', x.L, { ...O.lich.than(ngayA), cu: { lich: tuan } });
      bang(dong(x.cy).d, ngayA, 'đang ở tuần dự kiến');
    });

    /** Màn Lịch thi của Head, lọc còn đúng một HV. */
    const manLich = async (x: { sid: number }) => {
      const w = await web(), g = { moUrl: thang as string | null };
      const ve = w.mo((m) => m.GocLichThi({ duongGoc: `?q=${encodeURIComponent('MB D71A')}`, thangUrl: thang, onDoiThang() {}, moUrl: g.moUrl, onMoThang: (v: string) => { g.moUrl = v; }, bpxl: false, loc: (id: number) => id === FT, tich: new Set(), onTich() {}, dangLoc: false, onBoLoc() {} }));
      return { w, ve: async () => {
        const cay = await ve(), b = timPt(cay, (y) => typeof y.props.hangRieng === 'function').find((y) => y.props.hang.some((r: any) => r.studentId === x.sid));
        assert(b, 'không thấy hàng HV');
        const hang = b.props.hangRieng(b.props.hang.find((r: any) => r.studentId === x.sid));
        const o = (k: 'noi' | 'ghi') => timPt(hang, (y) => la(y, 'OChu') && y.props.o === k)[0];
        return { hang, o, oLich: () => timPt(hang, (y) => la(y, 'OLich'))[0], oGoLich: () => timPt(hang, (y) => la(y, 'OGoLich'))[0], haiBan: () => timPt(hang, (y) => typeof y.props.onGiu === 'function')[0], con: (el: any) => veCon(w.S, el) };
      } };
    };
    const gui = (w: any) => w.S.gui.filter((g: any) => g.m === 'PUT');

    await checkAsync('71a-4 · web: người khác vừa đổi Ghi chú → chữ đang gõ còn ở ô, hiện bản của họ, "Giữ của tôi" lưu và "Dùng bản mới" nhận bản kia; Hoàn tác không đè người sau', async () => {
      const x = await hvThi(), { w, ve } = await manLich(x);
      let v = await ve();
      v.o('ghi').props.onSua(); v = await ve();
      await ok(KHAC, 'PUT', x.L, { ghiChu: 'chữ của Admin' });
      for (const u of w.S.doc.keys()) w.S.cu.add(u); v = await ve();   // danh sách vừa tải lại giữa lúc gõ: vẫn gửi giá trị LÚC MỞ
      v.o('ghi').props.onLuu('chữ của Head', false); v = await ve();
      bang(gui(w)[0]?.b, { ghiChu: 'chữ của Head', cu: { ghiChu: 'gốc' } }, 'thân gửi');
      bang(dong(x.cy).g, 'chữ của Admin', 'không đè');
      let hb = v.haiBan();
      assert(hb && /Admin Thử vừa sửa lúc/.test(hb.props.bao) && hb.props.kia === 'chữ của Admin', `khối hai bản: ${JSON.stringify(hb?.props)}`);
      assert(chu(v.con(v.o('ghi'))).startsWith('chữ của Head'), 'chữ đang gõ phải còn ở ô');
      assert(/whitespace-pre-line/.test(timPt(v.con(hb), (y) => y.type === 'span')[0].props.className), 'chữ nhiều đoạn phải giữ xuống dòng');
      hb.props.onGiu(); v = await ve();
      bang([dong(x.cy).g, !!v.haiBan()], ['chữ của Head', false], 'giữ của tôi');
      const hoan = nut(v.con(timPt(v.con(v.o('ghi')), (y) => la(y, 'BaoLuu'))[0]), 'Hoàn tác');
      await ok(KHAC, 'PUT', x.L, { ghiChu: 'Admin sửa tiếp' });
      hoan.props.onClick(); v = await ve();
      bang(dong(x.cy).g, 'Admin sửa tiếp', 'Hoàn tác không đè');
      assert(chu(v.con(v.o('ghi'))).startsWith('Admin sửa tiếp') && w.S.bao.some((b: any) => b.kind === 'error' && /Admin sửa tiếp/.test(b.chu)), `nhận bản mới + báo: ${JSON.stringify(w.S.bao)}`);
      /* Nhận bản mới: không gửi gì thêm. */
      v.o('ghi').props.onSua(); v = await ve();
      await ok(KHAC, 'PUT', x.L, { ghiChu: 'Admin lần ba' });
      v.o('ghi').props.onLuu('Head lần ba', false); v = await ve();
      const n = gui(w).length;
      v.haiBan().props.onDung(); v = await ve();
      bang([dong(x.cy).g, gui(w).length, !!v.haiBan()], ['Admin lần ba', n, false], 'dùng bản mới');
      assert(chu(v.con(v.o('ghi'))).startsWith('Admin lần ba'), 'ô nhận bản mới');
      /* Ngày thi đi cùng đường. */
      v.oLich().props.onSua(); v = await ve();
      await ok(KHAC, 'PUT', x.L, O.lich.than(ngayB));
      v.oGoLich().props.onLuu(O.lich.than(ngayA), false); v = await ve();
      hb = v.haiBan();
      bang([gui(w).at(-1).b.cu, hb?.props.kia, dong(x.cy).d], [{ lich: thang }, dm.ngayNgan(ngayB), ngayB], 'ngày thi');
      hb.props.onGiu(); await ve();
      bang(dong(x.cy).d, ngayA, 'ngày thi: giữ của tôi');
    });

    await checkAsync('71a-5 · web: lưu Ghi chú hỏng → ô giữ chữ vừa gõ, sửa tiếp Nơi thi không làm mất, mở lại còn chữ, Thử lại lưu được; dấu Đã lưu của Nơi thi nằm ở ô Nơi thi', async () => {
      const x = await hvThi(), { w, ve } = await manLich(x);
      let v = await ve();
      v.o('ghi').props.onSua(); v = await ve();
      w.S.loi = (m: string) => m === 'PUT';
      v.o('ghi').props.onLuu('chữ vừa gõ', false); v = await ve();
      w.S.loi = () => false;
      v.o('noi').props.onSua(); v = await ve();
      v.o('noi').props.onLuu('BC', false); v = await ve();
      const bao = (k: 'noi' | 'ghi') => { const b = timPt(v.con(v.o(k)), (y) => la(y, 'BaoLuu'))[0]; return b ? v.con(b) : null; };
      assert(chu(v.con(v.o('ghi'))).startsWith('chữ vừa gõ') && nut(bao('ghi'), 'Thử lại'), 'lỗi ở Ghi chú phải còn, cả chữ và nút Thử lại');
      assert(nut(bao('noi'), 'Hoàn tác'), 'dấu Đã lưu · Hoàn tác nằm ở ô Nơi thi');
      const lich = timPt(v.con(v.oLich()), (y) => la(y, 'BaoLuu'))[0];
      assert(!lich || !v.con(lich), 'ô Lịch thi không nhận dấu của Nơi thi');
      v.o('ghi').props.onSua(); v = await ve();
      const go = timPt(v.con(v.o('ghi')), (y) => la(y, 'OGoChu'))[0];
      bang(timPt(v.con(go), (y) => y.type === 'textarea')[0].props.value, 'chữ vừa gõ', 'mở lại ô');
      v.o('ghi').props.onDong(); v = await ve();
      nut(bao('ghi'), 'Thử lại').props.onClick(); await ve();
      bang([dong(x.cy).g, dong(x.cy).n], ['chữ vừa gõ', 'BC'], 'Thử lại');
    });

    // ================================================================ Nhóm 5 · Xét kỳ vọng
    const thuHai = (dm.tuanChonDuoc(TODAY) as string[])[0];
    const hvThuong = (cid: number, ct: string) => {
      const ten = `Học viên KV ${++so}`;
      const sid = Number(conn.prepare(`INSERT INTO students (student_code, full_name, normalized_name, branch_id, status, created_at) VALUES (?,?,?,?, 'active', ?)`).run(`PISA-D71A-${so}`, ten, ten.toLowerCase(), MB, NOW).lastInsertRowid);
      conn.prepare(`INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?,?, 'active', ?, ?)`).run(sid, cid, TODAY, NOW);
      conn.prepare(`INSERT INTO learning_cycles (student_id, seq, route, programme_code, target_score, started_at, status, created_at) VALUES (?, 1, NULL, ?, NULL, ?, 'active', ?)`).run(sid, ct, TODAY, NOW);
      return sid;
    };
    /** Hai lớp cũ ELE (mốc 4.5) và BE (mốc 4.0), mỗi lớp hai HV không đạt (ELE trượt R, W, S; BE trượt W, S), cùng lên một lớp FT; trả việc "Xét kỳ vọng" của Head. */
    const haiLop = async () => {
      const A = lop('ELE', addDays(T2, -70)), B = lop('BE', addDays(T2, -70)), F = lop('FT', T2);
      const em = { A: [hvThuong(A, 'ELE'), hvThuong(A, 'ELE')], B: [hvThuong(B, 'BE'), hvThuong(B, 'BE')] };
      for (const [cid, ds] of [[A, em.A], [B, em.B]] as const) {
        const r = lenh.raLenh(P.mbManager, { lopNguonId: cid, boiCanh: 'cuoi-khoa', tuanChung: null, dongs: ds.map((studentId) => ({ studentId, huong: 'fast_track', toClassId: F, tuan: thuHai, mucTieu: 6 })) });
        assert(r.ok.length === 2, `raLenh: ${JSON.stringify(r.failed)}`);
      }
      const cu = getConfig('demo_date');
      setConfig('demo_date', thuHai);
      try { lenh.thiHanhLenhDenHan(thuHai); } finally { setConfig('demo_date', cu); }
      for (const sid of [...em.A, ...em.B]) {
        const a = one(`SELECT id FROM assessment_attempts WHERE student_id = ? AND kind = 'mt0' AND status != 'cancelled'`, sid);
        for (const [k, b] of [['listening', 4.5], ['reading', 4], ['writing1', 3], ['writing2', 3], ['speaking', 3]] as const) conn.prepare('INSERT INTO assessment_scores (attempt_id, skill, band, entered_at) VALUES (?,?,?,?)').run(a.id, k, b, NOW);
      }
      xoaNho();
      return { A, B, F, em, viec: () => viecHead().find((i) => i.group === 'ky_vong_dau_ra' && i.classId === F) };
    };
    const moKv = async (it: any) => {
      const w = await web(), g = { xong: 0 }, ve = w.mo((m) => m.PanelXetKyVong({ it, onDong() {}, onDaLam: () => { g.xong += 1; }, onTiep: null }));
      const chinh = (c: any) => c.props.chan.chinh;
      return { w, g, ve, chinh, soHv: (c: any) => timPt(c.props.children, (y) => y.props.className === 'kv-nhom').length, luu: async (c: any) => { chinh(c).props.onClick(); await cho(); return ve(); } };
    };
    const daCo = (sid: number) => one('SELECT COUNT(*) c FROM lo_trinh_tiep_theo WHERE student_id = ? AND ky_vong_dat IS NOT NULL', sid).c as number;

    await checkAsync('71a-6 · việc gom hai lớp cũ: panel đủ HV của cả hai, một nút Lưu ghi cả hai lớp, việc xong hẳn', async () => {
      const x = await haiLop(), it = x.viec();
      bang([it?.count, [...it.lopNguon].sort()], [4, [x.A, x.B].sort()], 'dòng việc');
      const k = await moKv(it); let c = await k.ve();
      bang([k.soHv(c), chu(k.chinh(c))], [4, 'Lưu · tạo 10 Case'], 'panel');
      assert(c.props.dau.dong2[0].includes(maLop(x.A)) && c.props.dau.dong2[0].includes(maLop(x.B)), `đầu panel: ${c.props.dau.dong2}`);
      c = await k.luu(c);
      bang([...x.em.A, ...x.em.B].map(daCo), [1, 1, 1, 1], 'mọi HV đã có kết luận');
      bang([gui(k.w).map((g: any) => g.u).sort(), k.g.xong], [[x.A, x.B].map((id) => `/classes/${id}/ky-vong`).sort(), 1], 'mỗi lớp một lần gửi');
      assert(!(x.viec()), 'việc còn ở Công việc');
    });

    await checkAsync('71a-7 · lớp thứ hai lưu lỗi: nói đúng lớp nào, việc chưa xong; bấm Lưu lần nữa chỉ gửi lớp đó', async () => {
      const x = await haiLop(), it = x.viec(), sau = it.lopNguon[1] as number, truoc = it.lopNguon[0] as number;
      const k = await moKv(it); let c = await k.ve();
      k.w.S.loi = (m: string, u: string) => m === 'PUT' && u.includes(`/classes/${sau}/`);
      c = await k.luu(c);
      const loi = chu(c.props.chan.trai);
      assert(loi.includes(maLop(sau)) && !loi.includes(maLop(truoc)) && /chưa lưu/.test(loi), `câu lỗi: ${loi}`);
      bang([k.g.xong, chu(k.chinh(c))], [0, 'Lưu · tạo 4 Case'], 'còn đúng lớp hỏng');
      k.w.S.loi = () => false; k.w.S.gui = [];
      await k.luu(c);
      bang([gui(k.w).map((g: any) => g.u), k.g.xong], [[`/classes/${sau}/ky-vong`], 1], 'chỉ gửi lại lớp hỏng');
      bang([...x.em.A, ...x.em.B].map(daCo), [1, 1, 1, 1], 'đủ HV');
    });

    await checkAsync('71a-8 · HV có lệnh Lên FT ở cả hai lớp cũ chỉ hiện một lần', async () => {
      const x = await haiLop(), cot = (all('PRAGMA table_info(lenh_chuyen_lop)').map((c) => c.name) as string[]).filter((c) => c !== 'id' && c !== 'lop_nguon_id').join(', ');
      conn.prepare(`INSERT INTO lenh_chuyen_lop (id, lop_nguon_id, ${cot}) SELECT -id, ?, ${cot} FROM lenh_chuyen_lop WHERE student_id = ? AND lop_nguon_id = ?`).run(x.A, x.em.B[0], x.B);
      const it = x.viec(), k = await moKv(it);
      bang([it.count, k.soHv(await k.ve())], [4, 4], 'số HV');
    });

    await checkAsync('71a-9 · HV đang có Case cùng kỹ năng: nút ghi đúng số Case sẽ tạo, lưu xong nói HV nào không tạo thêm; máy chủ tạo đúng số đó', async () => {
      const x = await haiLop(), [sid] = x.em.A, cy = one(`SELECT id FROM learning_cycles WHERE student_id = ? AND status = 'active'`, sid).id as number;
      conn.prepare(`INSERT INTO sos_cases (student_id, cycle_id, topic, category, origin_kind, detected_at, status, dedup_key, title, created_at) VALUES (?,?, 'writing2', 'writing2', 'mock', ?, 'in_progress', ?, 'Case MT', ?)`)
        .run(sid, cy, TODAY, dm.caseDedupKey({ category: 'writing2', studentId: sid, cycleId: cy }), NOW);
      const n = one('SELECT COUNT(*) c FROM sos_cases').c as number, k = await moKv(x.viec()); let c = await k.ve();
      bang(chu(k.chinh(c)), 'Lưu · tạo 9 Case', 'nút');
      c = await k.luu(c);
      bang([one('SELECT COUNT(*) c FROM sos_cases').c - n, k.w.S.bao.at(-1)?.chu], [9, 'Đã lưu 4 HV · tạo 9 Case · 1 HV đang có Case'], 'sau khi lưu');
    });

    // ================================================================ Nhóm 5 · Lịch MT và ngày thi
    /** HV FT vào học tuần này, có MT mặc định; bỏ hẳn các MT `bo` (như chưa từng tạo). */
    const hvMt = (bo: number[]) => {
      const cid = lop('FT', T2);
      const r = intake.commitIntake(P.admin, { classId: cid, rows: [{ fullName: `HV MT ${++so}`, target: 6.5, startWeek: T2, email: emailThu(), dob: '2010-01-01' }] });
      assert(r.added === 1, JSON.stringify(r.failed));
      const sid = r.studentIds[0] as number, cy = one(`SELECT id FROM learning_cycles WHERE student_id = ? AND status = 'active'`, sid).id as number;
      const tuan = (mt: number) => one('SELECT a.id, p.week_start w FROM assessment_attempts a JOIN report_periods p ON p.id = a.planned_period_id WHERE a.cycle_id = ? AND a.attempt_no = ?', cy, mt) as { id: number; w: string };
      const w = new Map([1, 2, 3].map((n) => [n, tuan(n)]));
      for (const n of bo) { const { id } = w.get(n)!; conn.prepare('DELETE FROM attempt_schedule_history WHERE attempt_id = ?').run(id); conn.prepare('DELETE FROM attempt_skills WHERE attempt_id = ?').run(id); conn.prepare('DELETE FROM assessment_attempts WHERE id = ?').run(id); }
      return { sid, cy, w, thi: (d: string) => { conn.prepare('UPDATE learning_cycles SET exam_date = ?, exam_month = ? WHERE id = ?').run(d, d.slice(0, 7), cy); xoaNho(); } };
    };
    const soMt = (cy: number) => one('SELECT COUNT(*) c FROM assessment_attempts WHERE cycle_id = ?', cy).c as number;
    const moMt = async (cy: number) => {
      const w = await web(), ve = w.mo((m) => m.StudentPlanPanel({ cycleId: cy, studentName: 'HV MT', ratio: false, onClose() {}, onDone() {} }));
      return { w, ve, hang: (c: any, n: number) => veCon(w.S, timPt(c, (y) => la(y, 'HangLichMt') && y.props.h.attemptNo === n)[0]) };
    };

    await checkAsync('71a-10 · Áp lịch MT với lượt rơi sau ngày thi: báo "vướng ngày thi", không tính vào "đã có lịch"; bảng lịch nói trước, không hứa sẽ tạo, đọc bảng không ghi gì', async () => {
      const x = hvMt([3]);
      x.thi(addDays(x.w.get(3)!.w, 2));
      const n = soMt(x.cy), b = await ok(HEAD, 'GET', `/cycles/${x.cy}/suggested-mocks`), h3 = b.hang.find((h: any) => h.attemptNo === 3);
      bang([h3.boThi, h3.apDuoc, soMt(x.cy)], [true, false, n], 'bảng lịch');
      const r = await ok(HEAD, 'POST', `/cycles/${x.cy}/apply-suggested-mocks`, {});
      bang([r.created, r.moved, r.kept, r.boThi, soMt(x.cy)], [0, 0, 2, 1, n], 'Áp lịch');
      const m = await moMt(x.cy), c = await m.ve(), ca = chu(c), hang = chu(m.hang(c, 3));
      assert(ca.includes('1 lượt vướng ngày thi') && !/Áp lịch cho|Lịch đã đúng/.test(ca), `đầu bảng: ${ca.slice(0, 300)}`);
      assert(hang.includes('Vướng ngày thi') && !/sẽ tạo|Áp lịch để tạo/.test(hang), `hàng MT3: ${hang}`);
    });

    await checkAsync('71a-11 · Áp lịch tạo một lượt, bỏ một lượt vì ngày thi: nút đếm đúng một, câu báo nói cả hai; không có ngày thi thì tạo đủ như trước', async () => {
      const x = hvMt([2, 3]);
      x.thi(addDays(x.w.get(3)!.w, 2));
      const m = await moMt(x.cy); let c = await m.ve();
      const ap = nut(c, 'Áp lịch cho 1 lượt');
      assert(ap, `nút Áp lịch: ${chu(c).slice(0, 300)}`);
      ap.props.onClick(); await cho(); c = await m.ve();
      bang([soMt(x.cy), m.w.S.toast?.chu], [2, 'Đã lên lịch: thêm 1 lượt, xếp 0 lượt, giữ nguyên 1 lượt đã có lịch, 1 lượt vướng ngày thi'], 'câu báo');
      const y = hvMt([2, 3]), r = await ok(HEAD, 'POST', `/cycles/${y.cy}/apply-suggested-mocks`, {});
      bang([r.created, r.boThi, soMt(y.cy)], [2, 0, 3], 'không có ngày thi');
    });

    await checkAsync('71a-12 · HV đã thi, còn MT sau ngày thi: nói "không cần nữa", nút chính xoá đúng MT đó, việc hết, Hoàn tác trả lại; chưa thi thì vẫn là Dời lịch', async () => {
      const x = hvMt([]), viec = () => viecHead().some((i) => String(i.key).startsWith(`mt-thi:${x.cy}`));
      const con = (mt: number) => one('SELECT COUNT(*) c FROM attempt_skills WHERE attempt_id = ? AND required = 1', x.w.get(mt)!.id).c as number;
      x.thi(addDays(x.w.get(3)!.w, -3));
      let m = await moMt(x.cy), c = await m.ve();
      assert(nut(m.hang(c, 3), 'Dời lịch') && /dời về trước hoặc xoá/.test(chu(c)), 'chưa thi: như trước');
      x.thi(addDays(TODAY, -3));
      for (const mt of [1, 2]) await ok(HEAD, 'POST', `/attempts/${x.w.get(mt)!.id}/xoa`, {});
      assert(viec(), 'chưa có việc MT sau ngày thi');
      m = await moMt(x.cy); c = await m.ve();
      assert(chu(c).includes('1 MT không cần nữa') && !/dời về trước/.test(chu(c)), `đầu bảng: ${chu(c).slice(0, 300)}`);
      const h = m.hang(c, 3), xoa = nut(h, 'Xoá MT3');
      assert(xoa && !nut(h, 'Dời lịch') && !/Cần dời/.test(chu(h)), `hàng MT3: ${chu(h)}`);
      assert(timPt(h, (y) => Array.isArray(y.props.muc))[0].props.muc.some((k: any) => k.nhan === 'Dời lịch'), 'Dời lịch phải còn trong ⋯');
      xoa.props.onClick({ currentTarget: {} }); await cho(); c = await m.ve();
      bang([con(3), viec()], [0, false], 'đã xoá');
      assert(!/Áp lịch cho/.test(chu(c)), 'MT đã xoá không được mời Áp lịch');
      const ap = await ok(HEAD, 'POST', `/cycles/${x.cy}/apply-suggested-mocks`, {});
      bang([ap.created, ap.moved, ap.kept], [0, 0, 0], 'Áp lịch bỏ qua MT đã xoá');
      const sau = m.hang(c, 3);
      assert(chu(sau).includes('Đã xoá') && nut(sau, 'Khôi phục') && !/Đã đúng/.test(chu(sau)), `hàng sau khi xoá: ${chu(sau)}`);
      m.w.S.toast.fn(); await cho(); await m.ve();
      bang([con(3), viec()], [4, true], 'Hoàn tác');
    });
  } finally {
    nap.web?.don();
    may.close();
  }
}
