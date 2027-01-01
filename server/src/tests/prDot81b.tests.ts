/** PHÉP KIỂM ĐỢT 81b (N598): khung Case mở từ Tuyến SOS, số ở menu khi đổi HV, tin nhận lớp mở đúng việc, số quá hạn, tuyến giả, phiếu bàn giao tại hồ sơ HV, hộp Nhắc việc, tên bước, tin trả việc. Tên trong ca là tên giả. */
import { moDomGia } from './domGia.ts';

export async function runPrDot81bTests(t: any) {
  const { check, checkAsync, assert, conn, TODAY, addDays } = t;
  console.log('\nĐợt 81b · khung việc, Công việc, Nhắc việc, tuyến, chuông');
  const { xoaNho }: any = await import('../platform/nguCanhRequest.ts'), { loadPrincipal }: any = await import('../permissions.ts');
  const mw: any = await import('../worklist/mywork.ts'), { createApp }: any = await import('../app.ts');
  const json = (x: unknown) => JSON.stringify(x), bang = (co: unknown, can: unknown, ten = '') => assert(json(co) === json(can), `${ten}: có ${json(co)}, cần ${json(can)}`);
  const all = (q: string, ...a: any[]) => conn.prepare(q).all(...a) as any[], one = (q: string, ...a: any[]) => all(q, ...a)[0];
  const lam = <T>(fn: () => T): T => { xoaNho(); try { return fn(); } finally { xoaNho(); } };

  // ---------------------------------------------------------------- máy chủ thật sau `fetch` giả
  const may = createApp().listen(0), goc = `http://127.0.0.1:${(may.address() as any).port}/api`;
  const vao = async (u: number) => (await fetch(`${goc}/demo/session`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ userId: u }) })).headers.get('set-cookie')?.split(';')[0] ?? '';
  const noi = (ck: string) => async (m: string, url: string, b?: any) => { xoaNho(); const r = await fetch(goc + url, { method: m, headers: { cookie: ck, 'content-type': 'application/json' }, body: b === undefined ? undefined : JSON.stringify(b) }), than = await r.json().catch(() => null); xoaNho(); return r.ok ? than : { ma: r.status, than }; };
  /** Trang thật trong DOM giả, đứng ở `duong` như người dùng `u`. */
  const TRANG = `import { Suspense, useEffect } from 'react'; import { Route, Routes, useLocation, useNavigate } from 'react-router-dom'; import { SessionCtx as Ctx } from './lib/session.tsx';
    import HoSo from './modules/students/StudentDetailPage.tsx'; import Lop from './modules/classes/ClassOverviewPage.tsx'; import TongQuan from './modules/worklist/OverviewPage.tsx'; import { NhacViec } from './modules/platform/NhacViec.tsx';
    const Toi = ({ duong, children }) => { const di = useNavigate(), o = useLocation(); useEffect(() => { di(duong); }, [duong]); return o.pathname === '/' && !duong.startsWith('/?') ? null : children; };
    export const Trang = ({ phien, duong, dong }) => <Ctx.Provider value={{ session: phien }}><Toi duong={duong}><Suspense fallback={null}>
      {dong ? <NhacViec dong={dong} tinMoi={undefined} dem={null} /> : <Routes><Route path="/" element={<TongQuan />} /><Route path="/hoc-vien/lop/:classId" element={<Lop />} /><Route path="/hoc-vien/:id" element={<HoSo />} /></Routes>}
    </Suspense></Toi></Ctx.Provider>;`;
  const moTrang = async (u: number, duong: string, p: any = {}) => {
    const api = noi(await vao(u)), g = await moDomGia(TRANG, { api, toi: u });
    await g.ve('Trang', { phien: await api('GET', '/demo/session'), duong, ...p }); await g.yen(400); return { ...g, api };
  };
  /** Khung (`role="dialog"`) đang hiện, không tính khung ẩn. */
  const hien = (g: any) => g.doc.body.querySelectorAll('[role="dialog"]').filter((x: any) => x.hasAttribute('tabindex') || x.querySelector('[data-pn]')).filter((x: any) => !/(^| )hidden( |$)/.test(x.getAttribute('class') ?? '')), khung = (g: any) => hien(g).map((x: any) => x.getAttribute('aria-label') as string);

  try {
    // -------------------------------------------------------------- mục 1
    await checkAsync('81b-1 · bấm tên kỹ năng ở Tuyến SOS: khung Case mở tại chỗ, có nút về việc SOS, bấm về thì còn nguyên khung SOS; ở Nhắc việc, hồ sơ HV, hồ sơ lớp, Tổng quan', async () => {
      const u = 7, khoa = 'phoi_hop_viec:9', hanCu = one('SELECT han_chon h FROM sos_coordination_actions WHERE id = 9').h, dat = (h: string) => { conn.prepare('UPDATE sos_coordination_actions SET han_chon = ? WHERE id = 9').run(h); xoaNho(); };
      const x = lam(() => mw.myWork(loadPrincipal(u))).dong.find((d: any) => d.con?.some((c: any) => c.key === khoa)), loi: string[] = [];
      const bamKhoa = (g: any, a: string, k: string) => async () => { const o = g.go1(`[${a}="${k}"]`), b = o?.nodeName === 'BUTTON' ? o : o?.querySelector('button'); if (!b) throw new Error(`không thấy ${k}: ${g.doc.body.querySelectorAll(`[${a}]`).map((z: any) => z.getAttribute(a))}`); await g.phat(b, 'click'); };
      const thu = async (noiMo: string, g: any, mo: () => Promise<unknown>) => {
        await mo(); await g.yen(300); const dau = khung(g); assert(dau.length === 1, `${noiMo}, dựng: ${json(dau)}`);
        for (const lan of [1, 2]) {
          await g.bam('Mở Case Reading ›'); await g.yen(300); const c = khung(g);
          if (c.length !== 1 || !/^Case /.test(c[0])) { loi.push(`${noiMo} lần ${lan}: bấm Reading còn ${json(c)}`); break; }
          if (g.doc.body.style.overflow !== 'hidden') loi.push(`${noiMo}: trang sau cuộn được khi Case mở`);
          const ve = hien(g)[0].querySelectorAll('button').filter((b: any) => /^Quay lại /.test(b.getAttribute('aria-label') ?? '')); if (ve.length !== 1) { loi.push(`${noiMo}: nút về ${ve.length}`); break; }
          await g.phat(ve[0], 'click'); await g.yen(100); bang(khung(g), dau, `${noiMo}, bấm về`);
        }
        if (khung(g).length) { await g.bam('Mở Case Reading ›').catch(() => {}); await g.yen(300); await g.bam('Đóng').catch(() => {}); await g.yen(100); if (khung(g).some((k: string) => k !== 'Nhắc việc') || g.doc.body.style.overflow === 'hidden') loi.push(`${noiMo}: ✕ ở Case còn ${json(khung(g))}, cuộn "${g.doc.body.style.overflow}"`); }
        await g.het();
      };
      const g = await moTrang(u, '/cong-viec', { dong: [x] }); await thu('Nhắc việc', g, async () => { await g.bam(/^Nhắc việc/); await g.phat(g.go1('.nv-hop .nv-dong'), 'click'); });
      const h = await moTrang(u, `/hoc-vien/${x.studentId}`); await thu('hồ sơ HV', h, bamKhoa(h, 'data-khoa', khoa));
      const l = await moTrang(u, `/hoc-vien/lop/${x.classId}`); for (let i = 0; i < 3 && !l.go1(`[data-khoa="${x.key}"]`); i++) await l.bam(/Xem thêm/); await thu('hồ sơ lớp', l, bamKhoa(l, 'data-khoa', x.key));
      dat(addDays(TODAY, -2)); try { const q = await moTrang(2, '/?khung-tq=qh'); await thu('Tổng quan', q, bamKhoa(q, 'data-viec', khoa)); } finally { dat(hanCu); }
      bang(loi, [], 'lỗi');
    });
    await checkAsync('81b-2 · khung mở từ bên trong một khung đang mở (Tổng quan › Chờ duyệt › + Thêm PA): khung ngoài ở lại, đóng khung trong thì về khung ngoài; khung khác mở thì đóng cả hai', async () => {
      const g = await moDomGia(`import { useState } from 'react'; import { KhungPanel } from './ui/KhungPanel.tsx';
        export const Hai = () => { const [a, setA] = useState(false), [b, setB] = useState(false), [c, setC] = useState(false); return <><button onClick={() => setA(true)}>mở A</button><button onClick={() => setC(true)}>mở C</button>
          {a && <KhungPanel tieuDe="A" onDong={() => setA(false)}><button onClick={() => setB(true)}>mở B</button>{b && <KhungPanel tieuDe="B" onDong={() => setB(false)}>thân B</KhungPanel>}</KhungPanel>}
          {c && <KhungPanel tieuDe="C" onDong={() => setC(false)}>thân C</KhungPanel>}</>; };`);
      await g.ve('Hai'); await g.bam('mở A'); await g.bam('mở B'); bang(khung(g), ['A', 'B'], 'mở B'); await g.bam('Đóng', 1); bang(khung(g), ['A'], 'đóng B');
      await g.bam('mở B'); await g.bam('mở C'); bang(khung(g), ['C'], 'mở C'); await g.bam('Đóng'); bang(khung(g), [], 'đóng C'); await g.het();
    });

    // -------------------------------------------------------------- mục 2
    /** Cả app thật (menu, Nhắc việc, thông báo) ở `duong`. `cho(m, url)` trả lời hứa thì lần gọi đó đợi. */
    const moApp = async (u: number, duong: string, cho: (m: string, url: string) => unknown = () => null) => {
      const that = noi(await vao(u)), goiLen: string[] = [], g = await moDomGia(`import { RouterProvider, createMemoryRouter } from 'react-router-dom'; import App from './App.tsx'; import { SessionProvider } from './lib/session.tsx';
        export const moApp = (o, el, duong) => { const r = createMemoryRouter([{ path: '*', element: <ToastProvider><SessionProvider><App /></SessionProvider></ToastProvider> }], { initialEntries: [duong], future: { v7_fetcherPersist: true, v7_normalizeFormMethod: true, v7_partialHydration: true, v7_relativeSplatPath: true, v7_skipActionErrorRevalidation: true } }); el(<RouterProvider router={r} future={{ v7_startTransition: true }} />); return r; };`,
        { toi: u, api: async (m, url, b) => { goiLen.push(`${m} ${url}`); await cho(m, url); return that(m, url, b); } });
      const goc2 = g.m.createRoot(g.doc.body.appendChild(g.doc.createElement('div'))), r = g.m.moApp(null, (x: any) => goc2.render(x), duong); await g.yen(900);
      /* số ở menu */ const so = () => Number(/(\d+) việc cần làm ngay/.exec(g.chu())?.[1] ?? 0);
      return { ...g, r, so, goiLen, di: async (d: string) => { r.navigate(d); await g.yen(600); }, het: async () => { goc2.unmount(); await g.yen(); } };
    };
    await checkAsync('81b-3 · số ở menu và nút Nhắc việc theo lần lưu, không theo hồ sơ đang mở: mạng chậm, bấm Hoàn thành rồi sang HV khác; Hoàn tác trên thông báo khi đã ở HV khác; làm và Hoàn tác tại chỗ thì không tải thêm', async () => {
      const hanCu = one('SELECT han_chon h FROM sos_coordination_actions WHERE id = 9').h; conn.prepare(`UPDATE sos_coordination_actions SET han_chon = ?, note = 'Đã trao đổi với HV, hẹn làm bù bài' WHERE id = 9`).run(addDays(TODAY, -2)); xoaNho();
      let tha: (() => void) | null = null, cham = false;
      const a = await moApp(7, '/hoc-vien/50', (m) => (cham && m !== 'GET' ? new Promise<void>((r) => { tha = r; }) : null)); const soTai = () => a.goiLen.filter((x) => /^GET \/my-work/.test(x)).length;
      try {
        const { so } = a, dau = so(); assert(dau > 1, `dựng: ${dau}`);
        const moViec = async () => { await a.phat(a.go1('[data-khoa="phoi_hop_viec:9"]').querySelector('button'), 'click'); await a.yen(300); };
        /* Tại chỗ: hồ sơ tự so, không tải `/my-work`. */
        await moViec(); let n = soTai(); await a.bam('Chưa hoàn thành'); await a.yen(500); bang([so(), soTai() - n], [dau - 1, 0], 'làm tại chỗ'); await a.bam(/^\|?Hoàn tác \(/); await a.yen(500); bang([so(), soTai() - n], [dau, 0], 'Hoàn tác tại chỗ');
        /* Lưu xong lúc đã ở HV khác, rồi bấm Hoàn tác ngay ở đó. */
        cham = true; await a.bam('Chưa hoàn thành'); await a.di('/hoc-vien/51'); bang(so(), dau, 'chưa lưu xong'); cham = false; tha!(); await a.yen(500); bang(so(), dau - 1, 'mạng chậm: lưu xong lúc đã ở HV khác');
        await a.bam(/^\|?Hoàn tác \(/); await a.yen(500); bang(so(), dau, 'Hoàn tác thông báo của lần lưu trễ');
        /* Làm xong rồi mới sang HV khác, Hoàn tác ở đó. */
        await a.di('/hoc-vien/50'); await moViec(); await a.bam('Chưa hoàn thành'); await a.yen(300); await a.di('/hoc-vien/51'); bang(so(), dau - 1, 'sang HV khác'); await a.bam(/^\|?Hoàn tác \(/); await a.yen(500); bang(so(), dau, 'Hoàn tác khi đã sang HV khác');
      } finally { await a.het(); conn.prepare(`UPDATE sos_coordination_actions SET han_chon = ?, note = NULL, status = 'pending' WHERE id = 9`).run(hanCu); xoaNho(); }
    });

    // -------------------------------------------------------------- mục 4
    await checkAsync('81b-6 · Công việc của GVCN có dòng của người khác: số đầu trang = số ở menu = tổng số các nhóm, mục Quá hạn = số quá hạn đầu trang; dòng đó vẫn hiện, nhóm chỉ có dòng của người khác thì không ghi số', async () => {
      const w = lam(() => mw.myWork(loadPrincipal(7))), khac = w.dong.filter((d: any) => !d.mine && !(d.con ?? []).some((c: any) => c.mine)); assert(khac.length > 0, 'dựng: không có dòng của người khác');
      const a = await moApp(7, '/cong-viec'); try {
        const [n, qh] = a.go1('.cv-dem').querySelectorAll('b').map((x: any) => Number(x.textContent)), muc = a.doc.body.querySelectorAll('section[data-muc]').map((x: any) => [x.getAttribute('data-muc'), Number(/\d+/.exec((x.querySelector('h2 button .sr-only') ?? x.querySelector('h2 button')).textContent)?.[0] ?? 0)]);
        const cot = Number(/(\d+) việc/.exec(a.doc.body.querySelectorAll('button').map((b: any) => b.getAttribute('aria-label') ?? '').find((x: string) => /^Mọi việc · /.test(x)) ?? '')?.[1]);
        bang([muc.reduce((t: number, m: any) => t + m[1], 0), cot, Object.fromEntries(muc)['han-qua']], [n, n, qh], json(muc)); bang(n, w.summary.viec, 'số máy chủ');
      } finally { await a.het(); }
    });
    // -------------------------------------------------------------- mục 5
    /* Người 10 dạy Reading ở lớp đến (MB BE 09): người 8 ở lớp đi (MB FOU 22) phải bàn giao môn Reading (câu cũ trả lại), người 10 là GV bộ môn lớp đến. */
    const doiGvDen = (tu: number, sang: number) => { conn.prepare(`UPDATE teacher_assignments SET user_id = ? WHERE class_id = 20 AND skill = 'reading' AND status = 'active' AND user_id = ?`).run(sang, tu); conn.prepare(`UPDATE ban_giao_mon SET lam_lai = ? WHERE lenh_id = 1 AND mon = 'reading'`).run(sang === 10 ? 1 : 0); xoaNho(); };
    doiGvDen(8, 10);
    await checkAsync('81b-7 · việc chính có Tuyến mà người xem không được đọc (GV ngoài lớp đến, việc Chuyển lớp): không vẽ khối Tuyến giả "Giao việc › Thực hiện"; GV bộ môn lớp đến (N600), Head thấy Tuyến thật; việc giao tay không Tuyến vẫn có "Giao việc › Thực hiện"', async () => {
      const r: any[] = [], cha = (t: any) => ({ id: 16, ten: 'Chuyển lớp', tuyen: t, giaoBoi: 'Head', giaoLuc: null, lam: 'Head', han: null, xong: false, con: [] }), lo = { loai: 'chuyen_lop_lo', khoa: '1' };
      const ngoai = one(`SELECT t.user_id AS id FROM teacher_assignments t JOIN user_roles r ON r.user_id = t.user_id AND r.status = 'active' JOIN roles v ON v.id = r.role_id AND v.key = 'teacher' WHERE t.status = 'active' AND t.user_id NOT IN (SELECT user_id FROM teacher_assignments WHERE class_id IN (SELECT lop_nguon_id FROM lenh_chuyen_lop UNION SELECT lop_dich_id FROM lenh_chuyen_lop)) ORDER BY t.user_id LIMIT 1`).id as number;
      for (const [u, t] of [[ngoai, lo], [10, lo], [2, lo], [10, null]] as const) {
        const g = await moDomGia(`export { TuyenViecChinh } from './modules/congViec/MucViecCon.tsx';`, { toi: u, api: noi(await vao(u)) }); await g.ve('TuyenViecChinh', { cha: cha(t) }); await g.yen(300);
        r.push([/Tuyến/.test(g.chu()), /Giao việc/.test(g.chu()), /Bàn giao|bàn giao/.test(g.chu())]); await g.het();
      }
      bang(r, [[false, false, false], [true, false, true], [true, false, true], [true, true, false]], 'khối Tuyến, bước Giao việc, bước Bàn giao');
    });
    // -------------------------------------------------------------- mục 6
    await checkAsync('81b-8 · hồ sơ HV, thẻ Bàn giao chuyển lớp: GVCN và GV bộ môn bấm thì phiếu mở tại chỗ trong khung việc, đúng HV; không đổi trang; đóng thì về hồ sơ', async () => {
      for (const u of [7, 8]) {
        const a = await moApp(u, '/hoc-vien/103'); try {
          const the = a.go1('button.tcl'); assert(the, `dựng ${u}: ${a.chu().slice(0, 200)}`); await a.phat(the, 'click'); await a.yen(500);
          bang([a.r.state.location.pathname, khung(a).length], ['/hoc-vien/103', 1], `người ${u}: ${json(khung(a))}`); const chu = hien(a)[0].textContent, ten = one('SELECT full_name t FROM students WHERE id = 103').t;
          assert((u === 7 ? /^.*GVCN bàn giao/ : /Reading|R/).test(chu) && chu.includes(ten) && hien(a)[0].querySelector('textarea, [contenteditable]'), `người ${u}: ${chu.slice(0, 300)}`);
          await a.bam('Đóng'); bang([a.r.state.location.pathname, khung(a)], ['/hoc-vien/103', []], `người ${u}, đóng`);
        } finally { await a.het(); }
      }
    });
    await checkAsync('81b-11 · tốc độ: GET /students/:id/phoi-hop-sos thêm một câu cho số việc còn chờ (trước Đợt 81b: 19, 20 câu), không theo số Case; chỉ còn Case thì thêm vài câu đọc hạn', async () => {
      const { soCauSql }: any = await import('../platform/nguCanhRequest.ts'), ra: number[] = [];
      const dem = async (u: number, h: number) => { const g = noi(await vao(u)), url = `/students/${h}/phoi-hop-sos`; await g('GET', url); const c = soCauSql(); await g('GET', url); return soCauSql() - c; };
      for (const [u, h] of [[7, 50], [2, 58], [7, 58], [7, 46]]) ra.push(await dem(u, h));
      conn.prepare(`UPDATE sos_coordination_actions SET status = 'done', performed_by = 7, performed_on = ? WHERE id = 31`).run(TODAY); try { ra.push(await dem(7, 58)); } finally { conn.prepare(`UPDATE sos_coordination_actions SET status = 'pending', performed_by = NULL, performed_on = NULL WHERE id = 31`).run(); xoaNho(); }
      console.log('    · câu:', json(ra)); assert(ra.slice(0, 4).every((n) => n <= 23) && ra[4] <= 32, `câu ${json(ra)}`);
    });
    doiGvDen(10, 8);
    // -------------------------------------------------------------- mục 7
    await checkAsync('81b-9 · hộp Nhắc việc: số ở tab, ở đầu mục chỉ đếm việc, cùng số với nút; thẻ chờ duyệt có dòng riêng ghi số yêu cầu; mục chỉ có thẻ chờ duyệt thì không ghi số', async () => {
      const g = await moDomGia(`import { NhacViec } from './modules/platform/NhacViec.tsx'; import { SessionCtx } from './lib/session.tsx';
        export const Hop = (p) => <SessionCtx.Provider value={{ session: { authenticated: true, nav: { work: true, workApprove: true }, user: { id: 7, fullName: 'Người Mẫu' } } }}><NhacViec tinMoi={undefined} {...p} /></SessionCtx.Provider>;`);
      const v = (key: string, o: any) => ({ key, studentId: 1, studentName: 'HV Mẫu', mine: true, group: 'cause', tieuDe: key, statusLabel: '', actionLabel: '', href: '', ...o }), so = (x: any) => Number(/\d+/.exec((x?.querySelector('.sr-only') ?? x)?.textContent ?? '')?.[0] ?? 0);
      await g.ve('Hop', { dong: [1, 2].map((i) => v(`m${i}`, { urgency: 'overdue', due: addDays(TODAY, -i) })), dem: { cho: 6, quaHan: 1, homNay: 2, toi: 3 } }); await g.bam(/^Nhắc việc/); await g.yen(100);
      const nut = g.doc.body.querySelector('.nv-so').textContent, tab = g.doc.body.querySelectorAll('.nv-hop [role="tab"]').map(so), muc = g.doc.body.querySelectorAll('.nv-hop section').map((s: any) => [s.getAttribute('aria-label'), so(s.querySelector('h3 .so-dem') ?? s.querySelector('h3 .sr-only')), /(\d+) yêu cầu/.exec(s.textContent)?.[1]]);
      bang([nut, tab, muc], ['2', [2, 0, 2], [['Hôm nay', 0, '2'], ['Quá hạn', 2, '1'], ['Sắp tới', 0, '3']]], 'số'); await g.het();
    });
    // -------------------------------------------------------------- mục 8
    await checkAsync('81b-10 · bước SOS một tên: tiêu đề khung việc con, dòng "Chờ {tên}" ở khung việc chính, tab hồ sơ HV đều dùng tên ở Tuyến, không đuôi "· Phối hợp SOS · MT2"; số "+n" ở hồ sơ bằng số ở khung việc chính', async () => {
      const sach = (x: any) => x.textContent.replace(/\s+/g, ' ').trim(), loi: string[] = [], da = new Set<string>();
      /* Người · HV · lượt: GVCN còn bước của mình và Case; Head không có việc nào ở lượt (mọi dòng là "Chờ …"); GVCN chỉ còn Case; TVV. */
      for (const [u, h, luot] of [[7, 50, 133], [2, 58, 152], [7, 58, 152], [7, 46, 121], [2, 46, 121]]) {
        const a = await moApp(u, `/hoc-vien/${h}?tab=tinh-hinh`); try {
          await a.yen(500); const dong = a.doc.body.querySelectorAll('.hs-yt-ds li').map(sach).find((x: string) => /, \+\d+ |Chờ /.test(x)) ?? ''; const nut = a.go1('.hs-yt-ds [aria-expanded]'); assert(nut, `dựng ${u}, ${h}: ${a.chu().slice(-300)}`); await a.phat(nut, 'click'); await a.yen(500);
          const t: any = await noi(await vao(u))('GET', `/tuyen/phoi_hop/${luot}`), tenBuoc = a.doc.body.querySelectorAll('.hs-yt-ds .tb-ten').map((x: any) => sach(x).replace(/^[^:]+: /, ''));
          if (/Phối hợp SOS · MT/.test(dong)) loi.push(`hồ sơ ${u}, ${h} còn đuôi: ${dong}`);
          for (const b of t.buoc.filter((x: any) => x.viec && x.trangThai === 'dang' && !x.khongQuyen)) {
            const nutB = a.doc.body.querySelectorAll('.hs-yt-ds button.tb-lk').find((x: any) => sach(x) === b.ten.split(' · ')[0]); if (!nutB) continue;
            await a.phat(nutB, 'click'); await a.yen(500); da.add(sach(nutB)); if (khung(a)[0] !== sach(nutB)) loi.push(`khung ${u}, ${h}: "${khung(a)[0]}", Tuyến "${sach(nutB)}"`);
            const c = hien(a)[0].querySelectorAll('button.tb-lk').find((x: any) => /^Mở Case /.test(x.getAttribute('aria-label') ?? '')); if (c && h === 50) { await a.phat(c, 'click'); await a.yen(400); const ve = hien(a)[0].querySelectorAll('button').find((x: any) => /^Quay lại /.test(x.getAttribute('aria-label') ?? '')); if (!ve?.getAttribute('aria-label').endsWith(sach(nutB))) loi.push(`nút về ở Case: "${ve?.getAttribute('aria-label')}", Tuyến "${sach(nutB)}"`); }
            await a.phat(hien(a)[0].querySelectorAll('button').find((x: any) => x.getAttribute('aria-label') === 'Đóng' || sach(x) === 'Đóng'), 'click'); await a.yen(200);
          }
          const con = a.go1('.hs-yt-ds button.tb-lk'); await a.phat(con, 'click'); await a.yen(500); const ve = hien(a)[0].querySelectorAll('button').find((x: any) => /^Quay lại /.test(x.getAttribute('aria-label') ?? '') || /Quay lại việc chính/.test(sach(x))); assert(ve, `${u}, ${h}: không có nút về việc chính`);
          await a.phat(ve, 'click'); await a.yen(700); const k = a.go1('.kgv-can'); assert(k, `không có thanh ở việc chính ${luot} với ${u}: ${json(khung(a))} ${hien(a)[0]?.textContent.slice(0, 200)}`);
          const can = k.querySelectorAll('.can-v').map(sach), them = Number(/\d+/.exec(k.querySelector('.can-them')?.textContent ?? '')?.[0] ?? 0), hs = Number(/\+(\d+) /.exec(dong)?.[1] ?? 0);
          if (can.some((x: string) => /Phối hợp SOS/.test(x))) loi.push(`thanh còn đuôi: ${can}`);
          const ten = /^(?:.*?)(?:Chờ|chờ) ([^:]+): ([^,]+)/.exec(dong)?.[2]; if (!ten || !(tenBuoc.includes(ten) || /Case|PA/.test(ten))) loi.push(`hồ sơ ${u}, ${h}: "${dong}" không có tên ở Tuyến ${json(tenBuoc)}`);
          if (them !== hs) loi.push(`+n ${u}, ${h}: hồ sơ ${hs} (${dong}), khung ${them} (${can})`);
        } finally { await a.het(); }
      }
      /* GVCN đã xong bước của mình, chỉ còn Case: tab ghi Case, nút mở đúng Case tại chỗ. */
      const cu31 = one('SELECT status, performed_by pb, performed_on po FROM sos_coordination_actions WHERE id = 31'), dat31 = (x: any) => { conn.prepare('UPDATE sos_coordination_actions SET status = ?, performed_by = ?, performed_on = ? WHERE id = 31').run(x.status, x.pb, x.po); xoaNho(); };
      dat31({ status: 'done', pb: 7, po: TODAY });
      const a = await moApp(7, '/hoc-vien/58?tab=tinh-hinh'); try {
        await a.yen(500); const d = a.go1('.hs-yt-ds li'); assert(/Chờ bạn: Mô tả Case [LR], hạn \d\d\/\d\d\/\d\d, \+1 việc/.test(sach(d)), `chỉ còn Case: ${sach(d)}`);
        await a.phat(d.querySelectorAll('button').find((b: any) => sach(b) === 'Mở việc'), 'click'); await a.yen(600); assert(/^Case (Listening|Reading)/.test(khung(a)[0] ?? ''), `nút mở ${json(khung(a))}`);
      } finally { await a.het(); dat31(cu31); }
      assert(da.size >= 3, `chỉ mở được ${[...da]}`); bang(loi, [], 'lệch');
    });
    // -------------------------------------------------------------- mục 3, 9
    const { voiXacNhan }: any = await import('../platform/nguCanhRequest.ts'), { P }: any = { P: t.P }, xoa: any = await import('../platform/xoaTaiKhoan.ts'), moViec: any = await import('../worklist/moViec.ts');
    const thu = (fn: () => void) => () => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
    const LOP = one(`SELECT id FROM classes WHERE code = 'MB FOU 23'`).id as number, LOP2 = one(`SELECT id FROM classes WHERE code = 'MB FOU 24'`).id as number, NHAN = 10, CU = 8;
    const ca = (l: number, u: number) => [[l, 'gvcn', u], [l, 'listening', u]], xoaTk = (phan: any[]) => lam(() => voiXacNhan(() => xoa.xoaTaiKhoan(P.admin, CU, { chia: { hv: [], phan, viec: null } })));
    const tinCua = (u: number) => all('SELECT title, body, duong, dedup_key AS k FROM notifications WHERE user_id = ? ORDER BY id DESC', u), moRa = (u: number, duong: string) => { const k = /viec=([^&]+)/.exec(duong)?.[1]; return k ? lam(() => moViec.moViecTheoKhoa(loadPrincipal(u), decodeURIComponent(k))) : null; };
    check('81b-4 · tin nhận lớp ghi "phải viết n phiếu bàn giao" thì bấm mở việc GVCN bàn giao của lớp đó, cả tin lẻ và tin gom; dòng "Bàn giao 1 việc" cũng vậy; lớp không có phiếu vẫn mở việc Đổi GV', thu(() => {
      const mo = `/cong-viec?viec=ban_giao:${LOP}`, loai = (d: string) => { const v = moRa(NHAN, d); return v && [v.group, v.classId]; };
      conn.exec('SAVEPOINT a'); xoaTk(ca(LOP, NHAN)); const le = tinCua(NHAN)[0]; conn.exec('ROLLBACK TO a'); xoaNho();
      conn.exec('SAVEPOINT b'); xoaTk(ca(LOP2, NHAN)); const khong = tinCua(NHAN)[0]; conn.exec('ROLLBACK TO b'); xoaNho();
      xoaTk([...ca(LOP, NHAN), ...ca(LOP2, NHAN)]); const ds = JSON.parse(tinCua(NHAN)[0].body).ds, cua = (ten: string) => ds.find((x: any) => x.ten === ten).duong;
      assert(/ phải viết 2 phiếu bàn giao/.test(le.title) && !/phiếu/.test(khong.title), `dựng: ${le.title} | ${khong.title}`);
      bang([le.duong, cua('MB FOU 23'), cua('Bàn giao')], [mo, mo, mo], 'mở phiếu'); bang(loai(mo), ['ban_giao', LOP], 'việc mở ra');
      assert([khong.duong, cua('MB FOU 24')].every((d) => /theo-doi=van_hanh:/.test(d)), `lớp không có phiếu: ${khong.duong} ${cua('MB FOU 24')}`);
    }));
    check('81b-5 · Khôi phục người đã xoá: tin báo người đã đọc tin nhận việc chỉ nói việc được trả lại, không kèm cách bấm', thu(() => {
      xoaTk([...ca(LOP, NHAN), ...ca(LOP2, NHAN)]); conn.prepare('UPDATE notifications SET read_at = created_at WHERE user_id = ?').run(NHAN); xoaNho();
      lam(() => voiXacNhan(() => xoa.khoiPhucTaiKhoan(P.admin, CU))); bang(tinCua(NHAN).filter((x) => /^tra_lai_nguoi_nghi:/.test(x.k)).map((x) => x.title), ['Lê Minh Khoa được trả lại việc đã chuyển cho bạn'], 'tin');
    }));
  } finally { may.close(); }
}
