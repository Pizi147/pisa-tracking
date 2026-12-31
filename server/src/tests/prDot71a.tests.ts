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
  const QT = P.admin.userId as number;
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
    const web = async () => (nap.web ??= await napWebThiThat((m, u, b) => goi(HEAD, m, u, b), TODAY, ['students/GocLichThi.tsx:GocLichThi', 'students/StudentPlanPanel.tsx:StudentPlanPanel', 'students/hoSo/DuongToiTarget.tsx:HopSuaLich', 'congViec/PanelSauThi.tsx:PanelChotNgayThi', 'congViec/PanelXetKyVong.tsx:PanelXetKyVong']
      
      .map((x) => { const [f, ten] = x.split(':'); return `export { ${ten} } from './web/src/modules/${f}';`; }).concat(`export { khoRoiNhap } from './web/src/ui/chanRoiNhap.tsx';`).join('\n')));
    /** Vẽ một khối con (trạng thái riêng, không đụng khối cha). */
    const veCon = (S: any, el: any) => { const { h, i } = S; S.h = []; S.i = 0; try { return el.type(el.props); } finally { S.h = h; S.i = i; } };
    /** Khối con giữ trạng thái qua nhiều lần vẽ (chữ đang gõ trong ô). */
    const khoiGiu = (S: any) => { const kho: any[] = []; return (el: any) => { const { h, i } = S; S.h = kho; S.i = 0; try { return el.type(el.props); } finally { S.h = h; S.i = i; } }; };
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

    await checkAsync('71a-4b · web, rời ô thật: người khác vừa đổi thì ô chờ chọn không mở lại, gõ tiếp rồi rời ô không đè; Giữ của tôi gửi chữ mới nhất, Dùng bản mới thì chữ của mình không gửi nữa', async () => {
      const x = await hvThi(), { w, ve } = await manLich(x), g = globalThis as any;
      /** Mở ô Ghi chú (hoặc ô đang mở) và gõ như người dùng: `go` đổi chữ, `roi` = bấm ra ngoài / Tab. */
      const oGo = async () => {
        const giu = khoiGiu(w.S), hop = async () => { const v = await ve(), el = timPt(v.con(v.o('ghi')), (y) => la(y, 'OGoChu'))[0]; assert(el, 'ô chưa mở'); return timPt(giu(el), (y) => y.type === 'textarea')[0]; };
        const roi = async () => { (await hop()).props.onBlur(); };
        await hop();
        return { go: async (c: string) => { (await hop()).props.onChange({ target: { value: c } }); }, hop, roi };
      };
      /** Gõ, rời ô, rồi mở lại ngay khi bản đầu còn đang gửi; người khác đã đổi nên lần gửi đó 409. */
      const dungLuc = async (kia: string, minh: string) => {
        (await ve()).o('ghi').props.onSua();
        const o = await oGo(), v = await ve();
        await ok(KHAC, 'PUT', x.L, { ghiChu: kia });
        await o.go(minh); await o.roi(); v.o('ghi').props.onSua();
        const moi = await oGo();
        assert((await ve()).haiBan(), 'chưa hiện hai bản');
        return moi;
      };
      let o = await dungLuc('Admin 1', 'Head 1');
      await o.go('Head 1 gõ thêm'); await o.roi(); let v = await ve();
      bang([dong(x.cy).g, !!v.haiBan()], ['Admin 1', true], 'rời ô không đè');
      assert(chu(v.con(v.o('ghi'))).startsWith('Head 1 gõ thêm'), 'chữ gõ thêm còn ở ô');
      assert(timPt(v.con(v.o('ghi')), (y) => y.type === 'button' && /lt-o-chu/.test(y.props.className))[0].props.disabled, 'đang chờ chọn thì ô không mở lại');
      v.haiBan().props.onGiu(); v = await ve();
      bang([dong(x.cy).g, !!v.haiBan()], ['Head 1 gõ thêm', false], 'giữ của tôi');
      /* Bấm nút khi con trỏ còn trong ô: nút tự cho ô rời trước. */
      const nho = g.document.activeElement;
      try {
        o = await dungLuc('Admin 2', 'Head 2'); await o.go('Head 2 gõ thêm');
        let hop = await o.hop(); g.document.activeElement = { blur: () => hop.props.onBlur() };
        (await ve()).haiBan().props.onGiu(); await ve();
        bang(dong(x.cy).g, 'Head 2 gõ thêm', 'giữ của tôi khi còn đang gõ');
        o = await dungLuc('Admin 3', 'Head 3'); await o.go('Head 3 gõ thêm');
        hop = await o.hop(); g.document.activeElement = { blur: () => hop.props.onBlur() };
        const n = gui(w).length;
        (await ve()).haiBan().props.onDung(); v = await ve();
        bang([dong(x.cy).g, gui(w).length, !!v.haiBan(), v.o('ghi').props.sua], ['Admin 3', n, false, false], 'dùng bản mới');
        assert(chu(v.con(v.o('ghi'))).startsWith('Admin 3'), 'ô nhận bản mới');
      } finally { g.document.activeElement = nho; }
      /* Sau khi chọn, ô lại sửa được như thường. */
      v.o('ghi').props.onSua(); o = await oGo(); await o.go('Head 4'); await o.roi(); await ve();
      bang(dong(x.cy).g, 'Head 4', 'sửa tiếp');
    });

    await checkAsync('71a-4c · web: ô lưu lỗi hoặc đang chờ chọn còn nguyên khi đổi khoảng tháng, đổi Tìm, lọc lớp, tải lại; rời trang thì hỏi, đổi bộ lọc trong trang thì không', async () => {
      const x = await hvThi(), w = await web(), g = { thang, q: 'MB D71A', loc: true };
      let khoRoi: any;
      const ve = w.mo((m) => { khoRoi = m.khoRoiNhap; return m.GocLichThi({ duongGoc: `?q=${encodeURIComponent(g.q)}`, thangUrl: g.thang, onDoiThang() {}, moUrl: thang, onMoThang() {}, bpxl: false, loc: (id: number) => g.loc && id === FT, tich: new Set(), onTich() {}, dangLoc: false, onBoLoc() {} }); });
      const hang = async () => { const b = timPt(await ve(), (y) => typeof y.props.hangRieng === 'function').flatMap((y) => y.props.hang).find((r: any) => r.studentId === x.sid); return b; };
      const o = async (k: 'ghi') => { const c = await ve(), b = timPt(c, (y) => typeof y.props.hangRieng === 'function').find((y) => y.props.hang.some((r: any) => r.studentId === x.sid)); return timPt(b.props.hangRieng(b.props.hang.find((r: any) => r.studentId === x.sid)), (y) => la(y, 'OChu') && y.props.o === k)[0]; };
      (await o('ghi')).props.onSua(); w.S.loi = (m: string) => m === 'PUT';
      (await o('ghi')).props.onLuu('chữ chưa lưu', false); await ve(); w.S.loi = () => false;
      const xaNhat = addDays(`${thang}-15`, 200).slice(0, 7);
      for (const [ten, doi] of [['đổi tháng', () => { g.thang = xaNhat; }], ['đổi Tìm', () => { g.q = 'không ai tên này'; }], ['lọc lớp', () => { g.loc = false; }], ['tải lại', () => { for (const u of w.S.doc.keys()) w.S.cu.add(u); }]] as [string, () => void][]) {
        doi(); bang((await hang())?.tt?.ghi?.gui, { ghiChu: 'chữ chưa lưu' }, ten);
      }
      const hoi = (toi: string) => !!khoRoi.giu({ pathname: '/hoc-vien', search: '?view=lich-thi' }, new URL(toi, 'http://x'));
      bang([hoi('/cong-viec'), hoi('/hoc-vien?view=sos'), hoi('/hoc-vien?view=lich-thi&q=an')], [true, true, false], 'hỏi khi rời');
      (await o('ghi')).props.r.tt.ghi.lai(); await ve();
      bang([dong(x.cy).g, hoi('/cong-viec')], ['chữ chưa lưu', false], 'Thử lại rồi không hỏi nữa');
      const ve0 = { thang, q: 'MB D71A', loc: true }; Object.assign(g, ve0); await ve();
      (await o('ghi')).props.onSua(); (await o('ghi')).props.onLuu('chữ mới hơn', false); await ve(); g.q = 'không ai tên này'; await ve(); Object.assign(g, ve0);
      bang((await hang())?.luu?.ghiChu, 'chữ mới hơn', 'lưu xong, đổi Tìm rồi quay lại: bản vừa lưu');
    });

    await checkAsync('71a-3b · ô đổi bằng đường khác (Học tiếp, nhập KQ thi thật) thì không coi là bản của mình, dù dòng nhật ký cuối là của mình', async () => {
      const x = await hvThi();
      await ok(HEAD, 'PUT', x.L, { ...O.lich.than(ngayA), noiThi: 'BC' });
      conn.prepare('UPDATE learning_cycles SET exam_date = NULL, exam_month = NULL, exam_period_id = NULL, noi_thi = NULL WHERE id = ?').run(x.cy); xoaNho();   // như `hocTiep`: ghi thẳng, không có nhật ký lịch thi
      for (const [than, cu] of [[O.lich.than(ngayB), { lich: ngayA }], [{ noiThi: 'IDP' }, { noiThi: 'BC' }]] as const) {
        const r = await goi(HEAD, 'PUT', x.L, { ...than, cu });
        bang([r.ma, r.than.error], [409, 'Ô này vừa có người sửa'], JSON.stringify(than));
      }
      conn.prepare('UPDATE learning_cycles SET thi_that_ngay = ? WHERE id = ?').run(addDays(TODAY, -2), x.cy); xoaNho();   // KQ thi thật ghi ngày thi
      bang((await goi(HEAD, 'PUT', x.L, { ...O.lich.than(ngayB), cu: { lich: '' } })).ma, 409, 'ngày thi thật');
    });

    /** Hoàn tác ở thông báo vừa hiện. */
    const hoanTac = async (w: any, ve: any) => { w.S.toast.fn(); await cho(); return ve(); };

    await checkAsync('71a-13 · hồ sơ HV, hộp Lịch thi: người khác vừa đổi ngày / nơi thi → hiện hai bản, không đè, nút Lưu và Enter tắt tới khi chọn; Giữ của tôi lấy chữ đang ở hộp; chỉ sửa Nơi thi không ghi lại lịch; Hoàn tác trả đủ cả tuần, không đè người sửa sau', async () => {
      const w = await web();
      const moHop = async (x: any) => {
        const g = { dong: 0, luu: 0 }, ve0 = w.mo((m) => m.HopSuaLich({ cycleId: x.cy, tenHv: x.ten, cy: { examPlan: null }, chuLich: 'x', homNay: TODAY, onDong: () => { g.dong += 1; }, onDaLuu: () => { g.luu += 1; } })), giu = khoiGiu(w.S);
        const ve = async () => {
          const hop = timPt(await ve0(), (y) => typeof y.props.onHuy === 'function')[0]; assert(hop, 'không có hộp');
          const hinh = giu(hop); return { hop, haiBan: timPt(hinh, (y) => typeof y.props.onDung === 'function')[0], ngay: timPt(hinh, (y) => y.props.kieu === 'ngay-hoac-thang')[0], noi: timPt(hinh, (y) => y.type === 'input')[0], nutLuu: timPt(hinh, (y) => y.type === 'button' && /btn-primary/.test(y.props.className))[0] };
        };
        const go = async (o: { ngay?: string; noi?: string }) => { if (o.ngay) (await ve()).ngay.props.onChange(o.ngay); if (o.noi) (await ve()).noi.props.onChange({ target: { value: o.noi } }); return ve(); };
        return { g, ve, go, luu: async (o: { ngay?: string; noi?: string }) => { (await go(o)).nutLuu.props.onClick(); await cho(); return ve(); } };
      };
      let x = await hvThi(), h = await moHop(x), v = await h.ve();
      bang([v.hop.props.r.noiThi, v.hop.props.r.lichThi.thang], ['IDP', thang], 'hộp mở đúng bản đang lưu');
      await ok(KHAC, 'PUT', x.L, { ...O.lich.than(ngayB), noiThi: 'BC' });
      v = await h.luu({ ngay: ngayA });
      bang([dong(x.cy).d, h.g.dong], [ngayB, 0], 'không đè, hộp còn mở');
      assert(v.haiBan && /^Lịch thi · Admin Thử vừa sửa lúc/.test(v.haiBan.props.bao) && v.haiBan.props.kia === dm.ngayNgan(ngayB), `hai bản: ${JSON.stringify(v.haiBan?.props)}`);
      v = await h.go({ ngay: `${thang}-24` }); v.noi.props.onKeyDown({ key: 'Enter' }); await cho(); v = await h.ve();
      bang([v.nutLuu.props.disabled, dong(x.cy).d], [true, ngayB], 'chưa chọn thì không lưu');
      v.haiBan.props.onGiu(); await cho(); await h.ve();
      bang([dong(x.cy).d, dong(x.cy).n, h.g.dong], [`${thang}-24`, 'BC', 1], 'giữ của tôi = chữ đang ở hộp, nơi thi của người kia còn');
      await hoanTac(w, h.ve);
      bang(dong(x.cy).d, ngayB, 'Hoàn tác về bản của người kia');
      /* Hai ô cùng lệch: nhận nơi thi của họ thì lịch của mình vẫn phải hỏi, không lặng lẽ đè. */
      x = await hvThi(); h = await moHop(x); await h.ve();
      await ok(KHAC, 'PUT', x.L, { ...O.lich.than(ngayB), noiThi: 'BC' });
      v = await h.luu({ ngay: ngayA, noi: 'IDP Hà Nội' });
      assert(/^Nơi thi/.test(v.haiBan.props.bao), 'hỏi nơi thi trước');
      v.haiBan.props.onDung(); await cho(); v = await h.ve();
      bang([/^Lịch thi/.test(v.haiBan?.props.bao), dong(x.cy).d, dong(x.cy).n], [true, ngayB, 'BC'], 'rồi hỏi lịch');
      v.haiBan.props.onDung(); await cho(); await h.ve();
      bang([dong(x.cy).d, dong(x.cy).n, h.g.dong, h.g.luu], [ngayB, 'BC', 1, 1], 'dùng bản mới');
      /* Chỉ sửa Nơi thi: thân không có lịch, ngày người kia vừa đặt còn nguyên. */
      x = await hvThi(); h = await moHop(x); await h.ve();
      await ok(KHAC, 'PUT', x.L, O.lich.than(ngayB)); await h.luu({ noi: 'BC' });
      bang([dong(x.cy).d, dong(x.cy).n], [ngayB, 'BC'], 'chỉ sửa Nơi thi');
      /* Hoàn tác về tuần dự kiến: đủ cả tuần. Người khác sửa tiếp thì Hoàn tác không đè, có câu báo. */
      const tuan = week.mondayOf(`${thang}-15`);
      x = await hvThi(); await ok(HEAD, 'PUT', x.L, { ketLuan: 'chuyen-thang', thang, tuan }); h = await moHop(x);
      await h.luu({ ngay: ngayA }); await hoanTac(w, h.ve);
      bang([dong(x.cy).d, (await ok(HEAD, 'GET', `${x.L}/lich-su`)).nay.lichThi.tuan], [null, tuan], 'Hoàn tác về tuần');
      h = await moHop(x); await h.luu({ ngay: ngayA });
      await ok(KHAC, 'PUT', x.L, O.lich.than(ngayB)); await hoanTac(w, h.ve);
      bang([dong(x.cy).d, w.S.bao.some((b: any) => b.kind === 'error' && /Admin Thử/.test(b.chu))], [ngayB, true], 'Hoàn tác không đè');
    });

    await checkAsync('71a-14 · khung Chốt ngày thi: người khác đặt lịch từ lúc đọc việc → hiện hai bản, không đè, nút Chốt tắt tới khi chọn; HV đã có tháng từ trước thì không hỏi; sửa lại sau khi lưu và Hoàn tác không đè người sửa sau', async () => {
      const w = await web(), x = await hvThi();
      const mt = Number(conn.prepare(`INSERT INTO assessment_attempts (student_id, class_id, cycle_id, kind, attempt_no, status, plan_source, created_at) VALUES (?,?,?, 'mock', 1, 'done', 'auto', ?)`).run(x.sid, FT, x.cy, NOW).lastInsertRowid);
      const ca = Number(conn.prepare(`INSERT INTO sos_cases (student_id, cycle_id, attempt_id, topic, category, origin_kind, detected_at, status, dedup_key, title, created_at) VALUES (?,?,?, 'writing2', 'writing2', 'mock', ?, 'in_progress', ?, 'Case MT', ?)`)
        .run(x.sid, x.cy, mt, TODAY, `d71a-${x.sid}`, NOW).lastInsertRowid);
      const pa = Number(conn.prepare(`INSERT INTO case_interventions (case_id, kind, status, preset, moc_quy_che, created_at) VALUES (?, 'tutor', 'started', 1, 'until_exam', ?)`).run(ca, NOW).lastInsertRowid);
      const viec = () => viecHead().find((i) => i.key === `moc:${pa}`), it = viec();
      bang([it?.kind, it?.lichNay?.lichThi.thang, it?.lichNay?.coNgay], ['thi', thang, false], 'việc mang lịch đang lưu');
      const mo = (lichNay: any) => {
        const g = { xong: 0 }, ve0 = w.mo((m) => m.PanelChotNgayThi({ cycleId: x.cy, em: { id: x.sid, ten: x.ten }, lop: null, duKien: null, lichNay, onDong() {}, onDaLam: () => { g.xong += 1; }, onTiep: null }));
        const ve = async () => { const c = await ve0(), o = timPt(c.props.children, (y) => y.props.kieu === 'ngay' && typeof y.props.onChange === 'function')[0]; return { c, o, chan: c.props.chan, hb: timPt(c.props.children, (y) => typeof y.props.onDung === 'function')[0] }; };
        return { g, ve, chot: async (ngay: string) => { (await ve()).o.props.onChange(ngay); (await ve()).chan.chinh.props.onClick(); await cho(); return ve(); } };
      };
      let k = mo(it.lichNay), v = await k.chot(ngayA);
      bang([dong(x.cy).d, !!v.hb, k.g.xong], [ngayA, false, 1], 'tháng có từ trước: lưu thẳng');
      await hoanTac(w, k.ve);
      bang([dong(x.cy).d, dong(x.cy).m], [null, thang], 'Hoàn tác: về tháng cũ');
      assert(!/Đã lưu/.test(chu((await k.ve()).chan.trai)), 'Hoàn tác rồi không còn ghi Đã lưu');
      /* Người khác chốt trước. */
      k = mo(it.lichNay); await k.ve();
      await ok(KHAC, 'PUT', x.L, O.lich.than(ngayB));
      v = await k.chot(ngayA);
      bang([dong(x.cy).d, v.hb?.props.kia, k.g.xong, v.chan.chinh.props.disabled], [ngayB, dm.ngayNgan(ngayB), 0, true], 'hai bản');
      v.hb.props.onDung(); await cho(); v = await k.ve();
      bang([dong(x.cy).d, v.o.props.value, k.g.xong, /Việc xong/.test(chu(v.chan.trai))], [ngayB, ngayB, 1, true], 'dùng bản mới');
      /* Sửa lại sau khi lưu mà người khác đã đổi: vẫn hỏi; Giữ của tôi lấy ngày đang ở ô. */
      await ok(KHAC, 'PUT', x.L, O.lich.than(ngayA));
      v = await k.chot(`${thang}-24`);
      bang([dong(x.cy).d, !!v.hb], [ngayA, true], 'sửa lại');
      v.o.props.onChange(`${thang}-25`); v = await k.ve(); v.hb.props.onGiu(); await cho(); v = await k.ve();
      bang([dong(x.cy).d, !!v.hb], [`${thang}-25`, false], 'giữ của tôi');
      await ok(KHAC, 'PUT', x.L, O.lich.than(ngayB)); await hoanTac(w, k.ve);
      bang(dong(x.cy).d, ngayB, 'Hoàn tác không đè');
      /* Việc đã xong mở lại (không có lịch kèm): không đè mà không hỏi. */
      v = await mo(undefined).chot(ngayA);
      bang([dong(x.cy).d, !!v.hb], [ngayB, true], 'không có lịch kèm');
    });

    await checkAsync('71a-15 · mọi nơi trên web gọi đường lưu Lịch thi đều gửi kèm giá trị lúc mở', async () => {
      const { readdirSync, readFileSync } = await import('node:fs');
      const goiLuu = (readdirSync('web/src', { recursive: true }) as string[]).filter((f) => /\.tsx?$/.test(f)).flatMap((f) => readFileSync(`web/src/${f}`, 'utf8').split('\n')
        .filter((d) => /api\.(put|patch|post)/.test(d) && d.includes('/hoc-vien-lop/lich-thi/')).map((d) => ({ f, co: /\bcu: \{/.test(d) })));
      bang([goiLuu.length >= 2, goiLuu.filter((x) => !x.co)], [true, []], 'nơi gọi thiếu giá trị lúc mở');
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

    await checkAsync('71a-9b · hai người cùng Xét kỳ vọng: HV người kia vừa chốt khác thì không đè, không tạo Case theo bản cũ, HV còn lại vẫn lưu; khung hiện hai bản để chọn; trang cũ không gửi bản lúc mở thì lưu như trước', async () => {
      const x = await haiLop(), [a, b] = x.em.A, it = x.viec(), k = await moKv(it); let c = await k.ve();
      const kl = (sid: number) => { const r = one('SELECT ky_vong_dat d, ky_vong_nguyen_nhan n, ky_vong_ghi_chu g, ky_vong_tutor t FROM lo_trinh_tiep_theo WHERE student_id = ? AND ky_vong_dat IS NOT NULL', sid); return r ? [r.d, r.n, r.g, r.t] : null; };
      const soCa = (sid: number) => one(`SELECT COUNT(*) c FROM sos_cases WHERE student_id = ? AND origin_kind = 'chuyen_cap'`, sid).c as number;
      const cuaKhac = { sid: a, dat: false, nguyenNhan: 'hoc_sinh', lyDo: 'tự học một tháng', tutor: 0 };
      await ok(QT, 'PUT', `/classes/${x.A}/ky-vong`, { dong: [{ ...cuaKhac, cu: null }] });
      c = await k.luu(c);
      bang([kl(a), soCa(a), soCa(b) > 0, k.g.xong], [[0, 'hoc_sinh', 'tự học một tháng', 0], 0, true, 0], 'không đè, không Case theo bản cũ, HV khác vẫn lưu');
      const hb = () => timPt(c.props.children, (y) => typeof y.props.onDung === 'function');
      bang([hb().length, /vừa sửa lúc \d\d:\d\d/.test(hb()[0]?.props.bao), hb()[0]?.props.kia], [1, true, 'Không đạt · Học viên · Kèm 1-1 với GV 0 buổi · tự học một tháng'], 'hai bản');
      bang(k.chinh(c).props.disabled, true, 'chưa chọn thì không gửi');
      hb()[0].props.onGiu(); c = await k.ve();
      bang([hb().length, chu(k.chinh(c)), soCa(a)], [0, 'Lưu · tạo 3 Case', 0], 'giữ của tôi: nút đếm lại, chưa tạo gì');
      c = await k.luu(c);
      bang([kl(a)?.[1], soCa(a), k.g.xong], ['trung_tam', 3, 1], 'lưu bản của tôi');
      /* Dùng bản mới: bỏ phần mình chọn, việc xong. */
      const y = await haiLop(), k2 = await moKv(y.viec()); c = await k2.ve();
      await ok(QT, 'PUT', `/classes/${y.A}/ky-vong`, { dong: [{ ...cuaKhac, sid: y.em.A[0] }] });   // không gửi `cu`: như trước
      c = await k2.luu(c); hb()[0].props.onDung(); await cho(); await k2.ve();
      bang([kl(y.em.A[0])?.[1], soCa(y.em.A[0]), k2.g.xong, !!y.viec()], ['hoc_sinh', 0, 1, false], 'dùng bản mới');
    });

    await checkAsync('D76c-11 · HV có kỹ năng bị bỏ vì đang có Case: dòng HV ghi "W đang có Case"; HV khác không ghi; đã có Case Kỳ vọng thì không ghi', async () => {
      const x = await haiLop(), [sid, khac] = x.em.A, cy = one(`SELECT id FROM learning_cycles WHERE student_id = ? AND status = 'active'`, sid).id as number;
      conn.prepare(`INSERT INTO sos_cases (student_id, cycle_id, topic, category, origin_kind, detected_at, status, dedup_key, title, created_at) VALUES (?,?, 'writing2', 'writing2', 'mock', ?, 'in_progress', ?, 'Case MT', ?)`)
        .run(sid, cy, TODAY, dm.caseDedupKey({ category: 'writing2', studentId: sid, cycleId: cy }), NOW);
      const k = await moKv(x.viec()); let c = await k.ve();
      bang(chu(c).match(/[LRWS](?: · [LRWS])* đang có Case/g), ['W đang có Case'], 'đúng một dòng, đúng kỹ năng');
      const doc = async () => (await ok(HEAD, 'GET', `/classes/${x.A}/ky-vong`)).em as any[], cua = (ds: any[], id: number) => { const e = ds.find((y) => y.id === id); return [e.dangCo, e.seTao.includes('writing')]; };
      let ds = await doc();
      bang([cua(ds, sid), cua(ds, khac)], [[['writing'], false], [[], true]], 'máy chủ');
      c = await k.luu(c); ds = await doc();
      bang([cua(ds, sid), cua(ds, khac)], [[['writing'], false], [[], false]], 'lưu xong: kỹ năng đã có Case Kỳ vọng không ghi "đang có Case"');
      conn.prepare(`UPDATE sos_cases SET status = 'done', dedup_key = NULL WHERE student_id = ? AND title = 'Case MT'`).run(sid);
      bang(cua(await doc(), sid), [[], true], 'Case kia đã xong: Lưu sẽ mở Case, không còn dòng chữ');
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

    await checkAsync('D76c-13 · MT đã có nhưng CHƯA CÓ TUẦN mà đề xuất rơi từ tuần thi trở đi: Áp lịch không xếp, báo "vướng ngày thi"; tháng thi dự kiến không chặn; MT xếp tay giữ nguyên', async () => {
      const boTuan = (id: number) => { conn.prepare('UPDATE assessment_attempts SET planned_period_id = NULL WHERE id = ?').run(id); conn.prepare('UPDATE attempt_skills SET planned_period_id = NULL WHERE attempt_id = ?').run(id); xoaNho(); };
      const tuanCua = (id: number) => one('SELECT p.week_start w FROM assessment_attempts a LEFT JOIN report_periods p ON p.id = a.planned_period_id WHERE a.id = ?', id).w as string | null;
      const x = hvMt([]), mt3 = x.w.get(3)!, ap = (cy: number) => ok(HEAD, 'POST', `/cycles/${cy}/apply-suggested-mocks`, {});
      boTuan(mt3.id); x.thi(addDays(mt3.w, 2));
      const h3 = (await ok(HEAD, 'GET', `/cycles/${x.cy}/suggested-mocks`)).hang.find((h: any) => h.attemptNo === 3);
      bang([h3.boThi, h3.apDuoc], [true, false], 'bảng lịch');
      const m = await moMt(x.cy), c = await m.ve();
      assert(chu(c).includes('1 lượt vướng ngày thi') && !/Áp lịch cho/.test(chu(c)) && chu(m.hang(c, 3)).includes('Vướng ngày thi'), `màn: ${chu(c).slice(0, 300)} | ${chu(m.hang(c, 3))}`);
      const r = await ap(x.cy);
      bang([r.created, r.moved, r.kept, r.boThi, tuanCua(mt3.id)], [0, 0, 2, 1, null], 'Áp lịch');
      /* Thi thật đã nhập ngày thắng ngày dự kiến. */
      conn.prepare('UPDATE learning_cycles SET exam_date = ?, thi_that_ngay = ? WHERE id = ?').run(addDays(mt3.w, 30), addDays(mt3.w, 1), x.cy); xoaNho();
      bang([(await ap(x.cy)).boThi, tuanCua(mt3.id)], [1, null], 'ngày thi thật');
      /* Chỉ có tháng dự kiến: xếp như trước. */
      conn.prepare('UPDATE learning_cycles SET exam_date = NULL, thi_that_ngay = NULL, exam_month = ? WHERE id = ?').run(mt3.w.slice(0, 7), x.cy); xoaNho();
      const r2 = await ap(x.cy);
      bang([r2.moved, r2.boThi, tuanCua(mt3.id)], [1, 0, mt3.w], 'chỉ có tháng');
      /* MT xếp tay sau ngày thi: Áp lịch không đụng, không tính là vướng. */
      const y = hvMt([]), tay = y.w.get(3)!;
      conn.prepare("UPDATE assessment_attempts SET plan_source = 'manual' WHERE id = ?").run(tay.id); y.thi(addDays(tay.w, 2));
      const r3 = await ap(y.cy);
      bang([r3.moved, r3.boThi, r3.kept, tuanCua(tay.id)], [0, 0, 3, tay.w], 'xếp tay');
    });

    await checkAsync('D76c-18 · MT có sẵn chưa có tuần mà vướng ngày thi: Head có đúng một việc Xếp lịch MT nói rõ lý do, sau khi điền tuần bắt đầu lần đầu và sau khi đổi lộ trình; xếp tay, giảm Số lượng MT, bỏ ngày thi thì hết', async () => {
      const boTuan = (id: number) => { conn.prepare('UPDATE assessment_attempts SET planned_period_id = NULL WHERE id = ?').run(id); conn.prepare('UPDATE attempt_skills SET planned_period_id = NULL WHERE attempt_id = ?').run(id); xoaNho(); };
      const viec = (cy: number) => viecHead().filter((i) => /^(thieu-mt|mt-thi|moc):/.test(i.key) && i.cycleId === cy).map((i) => [i.key, i.reason]);
      const sua = (cy: number, bo: string, ...a: unknown[]) => { conn.prepare(`UPDATE learning_cycles SET ${bo} WHERE id = ?`).run(...a, cy); xoaNho(); };
      const chuMt = (n: number, d: string) => `MT${n} không còn tuần trước ngày thi ${d.slice(8, 10)}/${d.slice(5, 7)}/${d.slice(2, 4)} — xếp tay sớm hơn hoặc giảm Số lượng MT`;
      /* Điền tuần bắt đầu lần đầu. */
      const x = hvMt([]), mt3 = x.w.get(3)!, thi = addDays(mt3.w, 2);
      boTuan(mt3.id); sua(x.cy, 'start_period_id = NULL'); x.thi(thi);
      bang(viec(x.cy), [], 'chưa có tuần bắt đầu: việc là Bổ sung hồ sơ');
      await ok(HEAD, 'PATCH', `/cycles/${x.cy}`, { startWeek: T2 });
      bang([one('SELECT planned_period_id p FROM assessment_attempts WHERE id = ?', mt3.id).p, viec(x.cy)], [null, [[`thieu-mt:${x.cy}`, chuMt(3, thi)]]], 'sau khi điền tuần');
      sua(x.cy, 'so_mt = 2'); bang(viec(x.cy), [], 'giảm Số lượng MT');
      sua(x.cy, 'so_mt = NULL, exam_date = NULL'); bang(viec(x.cy), [], 'bỏ ngày thi');
      sua(x.cy, 'exam_date = ?', addDays(TODAY, -1)); bang(viec(x.cy).map(([k]) => k), [`mt-thi:${x.cy}`], 'đã thi: chỉ việc MT sau ngày thi');
      sua(x.cy, 'exam_date = ?', addDays(mt3.w, 30)); bang(viec(x.cy), [], 'còn tuần: Áp lịch xếp được, không báo vướng');
      sua(x.cy, 'exam_date = ?', thi);
      conn.prepare("UPDATE assessment_attempts SET plan_source = 'manual', planned_period_id = (SELECT id FROM report_periods WHERE week_start < ? ORDER BY week_start DESC LIMIT 1) WHERE id = ?").run(week.mondayOf(thi), mt3.id); xoaNho();
      bang(viec(x.cy), [], 'xếp tay');
      /* HV còn PA chờ MT kế: đủ số MT nên không có việc của PA, vẫn báo MT vướng. */
      const z = hvMt([]), z3 = z.w.get(3)!, zThi = addDays(z3.w, 2); boTuan(z3.id); z.thi(zThi);
      const ca = Number(conn.prepare(`INSERT INTO sos_cases (student_id, cycle_id, attempt_id, topic, category, origin_kind, detected_at, status, dedup_key, title, created_at) VALUES (?,?,?, 'writing2', 'writing2', 'mock', ?, 'in_progress', ?, 'Case MT', ?)`)
        .run(z.sid, z.cy, z.w.get(2)!.id, TODAY, `d76c-${z.sid}`, NOW).lastInsertRowid);
      conn.prepare(`INSERT INTO case_interventions (case_id, kind, status, preset, moc_quy_che, created_at) VALUES (?, 'tutor', 'started', 1, 'until_next_mt', ?)`).run(ca, NOW); xoaNho();
      bang(viec(z.cy), [[`thieu-mt:${z.cy}`, chuMt(3, zThi)]], 'có PA chờ MT kế');
      /* Đổi lộ trình LT → RF. */
      const y = hvMt([]), mt2 = y.w.get(2)!, RF = one("SELECT code FROM routes WHERE code LIKE 'RF%' ORDER BY code LIMIT 1").code as string;
      boTuan(mt2.id); y.thi(addDays(y.w.get(1)!.w, 9));
      await ok(HEAD, 'PATCH', `/cycles/${y.cy}`, { route: RF, lyDo: 'D76c' });
      const v = viec(y.cy);
      assert(one('SELECT planned_period_id p FROM assessment_attempts WHERE id = ?', mt2.id).p === null, 'dựng: MT2 phải còn trống tuần');
      assert(v.length === 1 && (v[0][0] === `mt-thi:${y.cy}` || v[0][1].startsWith('MT2 không còn tuần trước ngày thi')), `sau khi đổi lộ trình: ${JSON.stringify(v)}`);
    });

    await checkAsync('71a-12 · HV đã thi, còn MT sau ngày thi: nói "không cần nữa", nút chính xoá đúng MT đó, việc hết, Hoàn tác trả lại; chưa thi thì vẫn là Dời lịch', async () => {
      const x = hvMt([]), viec = () => viecHead().some((i) => String(i.key).startsWith(`mt-thi:${x.cy}`));
      /* Xoá rồi trả lại phải đúng như trước: tuần của lượt và từng kỹ năng, Case, PA, tin. */
      const khac = (r: any) => Object.fromEntries(Object.entries(r).filter(([k]) => !/_at$|_luc$|^scope_by$/.test(k)));   // `scope_by` = người đổi phạm vi sau cùng
      const chup = () => JSON.stringify([all('SELECT * FROM assessment_attempts WHERE cycle_id = ? ORDER BY id', x.cy), all('SELECT k.* FROM attempt_skills k JOIN assessment_attempts a ON a.id = k.attempt_id WHERE a.cycle_id = ? ORDER BY k.attempt_id, k.skill', x.cy),
        all('SELECT * FROM sos_cases WHERE student_id = ? ORDER BY id', x.sid), all('SELECT i.* FROM case_interventions i JOIN sos_cases c ON c.id = i.case_id WHERE c.student_id = ? ORDER BY i.id', x.sid),
        all('SELECT * FROM notifications WHERE id > ? ORDER BY id', tinDau)].map((ds: any[]) => ds.map(khac)));
      const tinDau = one('SELECT COALESCE(MAX(id), 0) m FROM notifications').m as number;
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
      const ca = Number(conn.prepare(`INSERT INTO sos_cases (student_id, cycle_id, attempt_id, topic, category, origin_kind, detected_at, status, dedup_key, title, created_at) VALUES (?,?,?, 'writing2', 'writing2', 'mock', ?, 'in_progress', ?, 'Case MT', ?)`)
        .run(x.sid, x.cy, x.w.get(2)!.id, TODAY, `d71a-${x.sid}`, NOW).lastInsertRowid);
      conn.prepare(`INSERT INTO case_interventions (case_id, kind, status, preset, moc_quy_che, followup_due, created_at) VALUES (?, 'tutor', 'started', 1, 'until_next_mt', ?, ?)`).run(ca, addDays(x.w.get(3)!.w, 6), NOW);
      const truoc = chup();
      xoa.props.onClick({ currentTarget: {} }); await cho(); c = await m.ve();
      bang([con(3), viec()], [0, false], 'đã xoá');
      assert(!/Áp lịch cho/.test(chu(c)), 'MT đã xoá không được mời Áp lịch');
      const ap = await ok(HEAD, 'POST', `/cycles/${x.cy}/apply-suggested-mocks`, {});
      bang([ap.created, ap.moved, ap.kept], [0, 0, 0], 'Áp lịch bỏ qua MT đã xoá');
      const sau = m.hang(c, 3);
      assert(chu(sau).includes('Đã xoá') && nut(sau, 'Khôi phục') && !/Đã đúng/.test(chu(sau)), `hàng sau khi xoá: ${chu(sau)}`);
      m.w.S.toast.fn(); await cho(); await m.ve();
      bang([con(3), viec()], [4, true], 'Hoàn tác');
      bang(JSON.parse(chup()), JSON.parse(truoc), 'Hoàn tác trả đúng tuần, Case, tin');
      c = await m.ve(); nut(m.hang(c, 3), 'Xoá MT3').props.onClick({ currentTarget: {} }); await cho(); c = await m.ve();
      nut(m.hang(c, 3), 'Khôi phục').props.onClick({ currentTarget: {} }); await cho(); await m.ve();
      bang(JSON.parse(chup()), JSON.parse(truoc), 'Khôi phục trả đúng tuần, Case, tin');
    });
  } finally {
    nap.web?.don();
    may.close();
  }
}
