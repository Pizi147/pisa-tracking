import { moDomGia } from './domGia.ts';

/** PHÉP KIỂM ĐỢT 83d: Huỷ hẹn kết thúc lớp (N602 ③) · phiếu tại chỗ cho mọi loại Test (N603). */
export async function runPrDot83dTests(t: any) {
  const { check, checkAsync, assert, conn, P, TODAY, addDays } = t;
  console.log('\nĐợt 83d · phiếu Test tại chỗ, Huỷ hẹn kết thúc lớp');
  const xk: any = await import('../classes/xoaKetThucLop.ts'), { xoaNho, voiXacNhan }: any = await import('../platform/nguCanhRequest.ts');
  const get = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const thu = (fn: () => void) => { conn.exec('BEGIN IMMEDIATE'); xoaNho(); try { fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const ma = (fn: () => unknown) => { try { fn(); return 200; } catch (e: any) { return e.status ?? e.message; } };
  const lam = <R>(fn: () => R): R => { xoaNho(); try { return voiXacNhan(fn); } finally { xoaNho(); } };

  /* ------------------------------------------------------------ Huỷ hẹn kết thúc lớp */
  const lop = get("SELECT id, branch_id FROM classes WHERE code = 'MB FOU 12'") as { id: number; branch_id: number };
  const dich = get("SELECT id FROM classes WHERE code != 'MB FOU 12' AND status = 'active' AND is_fast_track = 0 ORDER BY id LIMIT 1").id as number;
  const ql = () => lam(() => xk.xemXoaKetThuc(P.admin, lop.id));
  const tin = () => get("SELECT COUNT(*) AS n FROM notifications WHERE dedup_key LIKE ? AND read_at IS NULL", `ket-thuc-lop:${lop.id}:%`).n as number;
  const daHen = (fn: () => void) => thu(() => {
    const e = get("SELECT student_id AS id FROM enrollments WHERE class_id = ? AND status = 'active' ORDER BY student_id LIMIT 1", lop.id).id;
    conn.prepare(`INSERT INTO lenh_chuyen_lop (student_id, lop_nguon_id, lop_dich_id, tuan_bat_dau, trang_thai, nguoi_ra_lenh, huong, boi_canh, ngay_ra_lenh, tao_luc)
      VALUES (?, ?, ?, ?, 'cho', ?, 'len_lop', 'cuoi-khoa', ?, ?)`).run(e, lop.id, dich, addDays(TODAY, 21), P.admin.userId, TODAY, TODAY);
    const ad = get("SELECT id FROM users WHERE id != ? ORDER BY id LIMIT 1", P.admin.userId).id;
    const r = lam(() => xk.ketThucLop(P.admin, lop.id)) as any;
    assert(r.hen && r.conCho === 1, `tiền đề: lớp phải ở trạng thái hẹn: ${JSON.stringify(r)}`);
    if (!tin()) conn.prepare(`INSERT INTO notifications (user_id, kind, title, body, dedup_key, created_at) VALUES (?, 'giao_viec', 'Lớp sắp kết thúc', '', ?, ?)`).run(ad, `ket-thuc-lop:${lop.id}:x`, `${TODAY}T00:00:00.000Z`);
    fn();
  });
  const roiHet = () => conn.prepare("UPDATE enrollments SET status = 'transferred', ended_at = ? WHERE class_id = ? AND status IN ('active', 'paused')").run(TODAY, lop.id);
  const trongLop = () => { conn.prepare("UPDATE lenh_chuyen_lop SET trang_thai = 'huy' WHERE lop_nguon_id = ? OR lop_dich_id = ?").run(lop.id, lop.id); roiHet(); xoaNho(); };

  check('83d-1 · lớp đang hẹn kết thúc: đầu trang lớp biết còn mấy HV; Huỷ hẹn gỡ hẹn và tin chưa đọc của Admin, lớp trống thì lượt quét không đóng theo hẹn nữa', () => daHen(() => {
    assert(ql().hen?.conCho === 1, `đang hẹn: ${JSON.stringify(ql().hen)}`);
    assert(tin() > 0, 'tiền đề: có tin');
    lam(() => xk.huyHenKetThuc(P.admin, lop.id));
    assert(!ql().hen, 'huỷ rồi mà còn hẹn'); assert(tin() === 0, 'tin chưa đọc còn');
    trongLop();
    assert(!lam(() => xk.dongLopTrong(TODAY)).includes(lop.id), 'lượt quét vẫn đóng theo hẹn');
  }));
  check('83d-2 · Hoàn tác Huỷ hẹn: hẹn và tin về như trước, HV đi hết thì lớp tự đóng', () => daHen(() => {
    const n = tin(); lam(() => xk.huyHenKetThuc(P.admin, lop.id)); lam(() => xk.hoanTacHuyHen(P.admin, lop.id));
    assert(ql().hen?.conCho === 1 && tin() === n, `hoàn tác: ${JSON.stringify(ql().hen)}, ${tin()}/${n} tin`);
    trongLop();
    assert(lam(() => xk.dongLopTrong(TODAY)).includes(lop.id), 'hẹn trả lại mà lượt quét không đóng');
  }));
  check('83d-3 · Huỷ hẹn: người không kết thúc được lớp thì 403, lớp không hẹn thì 400, Hoàn tác khi lớp đã hẹn lại hoặc đã kết thúc thì 409', () => daHen(() => {
    assert(ma(() => lam(() => xk.huyHenKetThuc(P.normalSubjectTeacher, lop.id))) === 403, 'GV huỷ được hẹn');
    lam(() => xk.huyHenKetThuc(P.admin, lop.id));
    assert(ma(() => lam(() => xk.hoanTacHuyHen(P.normalSubjectTeacher, lop.id))) === 403, 'GV hoàn tác được');
    assert(ma(() => lam(() => xk.huyHenKetThuc(P.admin, lop.id))) === 400, 'huỷ hai lần');
    lam(() => xk.ketThucLop(P.admin, lop.id));
    assert(ma(() => lam(() => xk.hoanTacHuyHen(P.admin, lop.id))) === 409, 'đã hẹn lại mà vẫn hoàn tác');
  }));

  /* ------------------------------------------------------------ Phiếu Test tại chỗ */
  const d: any = await import('../../../shared/domain/index.ts');
  const vt = (pathname: string, search = '', state: unknown = null, key = 'k') => ({ pathname, search, hash: '', state, key });
  check('83d-4 · link Test: trang đang đứng thành nền; đổi HV, đổi bài giữ nền; mở thẳng không có nền; nền đổi ô lọc thì phiếu đứng yên', () => {
    const nen = vt('/hoc-vien/lop/7', '?tab=mock-test'), ds = { loai: 'luot', ids: [1, 2], nhan: 'X' };
    const mo = d.dichPhieu(nen, { pathname: '/mock-test/1' }, { state: { ds } });
    assert(mo.den === null && mo.o.state.ds === ds && mo.o.state.phieu.nen === nen && mo.o.state.phieu.sau === 1, `mở: ${JSON.stringify(mo)}`);
    const o1 = vt('/mock-test/1', '', mo.o.state);
    assert(d.docPhieu(o1).nen === nen && !d.docPhieu(vt('/hoc-vien', '', mo.o.state)), 'đọc nền');
    const thay = d.dichPhieu(o1, { pathname: '/luot-test/2' }, { replace: true, state: { ds } }), them = d.dichPhieu(o1, { pathname: '/luot-test/2' });
    assert(thay.o.state.phieu.sau === 1 && thay.o.state.phieu.nen === nen && them.o.state.phieu.sau === 2, 'phiếu sang phiếu');
    assert(d.dichPhieu(o1, { pathname: '/luot-test/1' }, { replace: true }).o.state.ds === ds, 'tự đổi loại bài (404) mất danh sách HV');
    assert(d.dichPhieu(vt('/mock-test/1'), { pathname: '/mock-test/2' }, { replace: true }) === null, 'trang mở thẳng vẫn là trang');
    const loc = d.dichPhieu(o1, { pathname: '/hoc-vien/lop/7', search: '?tab=sos' }, { replace: true });
    assert(loc.den.pathname === '/mock-test/1' && loc.o.replace && loc.o.state.phieu.nen.search === '?tab=sos' && loc.o.state.ds === ds, 'nền đổi ô lọc');
    assert(d.dichPhieu(o1, { pathname: '/hoc-vien/9' }) === null, 'sang trang khác thì đi thật');
  });
  check('83d-5 · chữ gõ dở: của trang nền không bị hỏi khi mở, đóng phiếu; rời trang nền thì hỏi; của phiếu thì hỏi khi đóng, đổi HV', () => {
    const nen = vt('/hoc-vien/lop/7'), ph = (n: number) => vt(`/mock-test/${n}`, '', { phieu: { nen, sau: 1 } });
    const cua = (trongPhieu?: boolean) => { const k = d.taoKhoRoiNhap(); k.dat('a', { moTa: 'x', trongPhieu, conTrong: (a: any, b: any) => a.pathname === b.pathname }); return (a: any, b: any, kieu = 'PUSH') => !!k.giu(a, b, kieu); };
    const n = cua(), p = cua(true);
    assert(!n(nen, ph(1)) && !n(ph(1), ph(2)) && !n(ph(1), nen, 'POP'), 'nền: mở, đổi, đóng phiếu không hỏi');
    assert(n(ph(1), vt('/hoc-vien')) && n(nen, vt('/hoc-vien')) && n(nen, vt('/mock-test/1')), 'nền: rời trang thì hỏi');
    assert(p(ph(1), nen, 'POP') && p(ph(1), ph(2), 'REPLACE') && !p(ph(1), ph(1)), 'phiếu: đóng, đổi HV thì hỏi');
  });
  await checkAsync('83d-6 · React thật: mở phiếu trang nền không dựng lại, panel nền ẩn mà giữ chữ; đóng về đúng chỗ, giữ ô lọc vừa đổi; panel trong phiếu không đóng panel nền', async () => {
    const g = await moDomGia(`
      import { RouterProvider, createMemoryRouter, useLocation, useNavigate, Link, Routes, Route, useSearchParams } from 'react-router-dom';
      import { useEffect, useState } from 'react';
      import { NenPhieu, DuoiPhieu, TrenNen, useViTriThat, ganPhieu } from './lib/phieuTest.tsx';
      import { KhungPanel, tenPanelDangMo } from './ui/KhungPanel.tsx';
      import { docPhieu } from '@shared/domain/index.ts';
      export const dem = { gan: 0, go: 0, doi: 0, dong: 0 };
      function Nen() {
        const v = useLocation(), [chu, setChu] = useState(''), [, setP] = useSearchParams();
        useEffect(() => { dem.gan++; return () => { dem.go++; }; }, []);
        useEffect(() => { dem.doi++; }, [v]);
        return <><p id="nen">{v.pathname + v.search}</p><button onClick={() => setP({ loc: 'moi' }, { replace: true })}>Lọc nền</button>
          <KhungPanel tieuDe="Panel nền" onDong={() => { dem.dong++; }} chan={{}}><textarea id="go" value={chu} onChange={(e) => setChu(e.target.value)} /><Link id="mo" to="/mock-test/1">MT1</Link></KhungPanel></>;
      }
      function Phieu() {
        const v = useLocation(), navigate = useNavigate(), [ten] = useState(tenPanelDangMo), [con, setCon] = useState(false);
        return <><p id="phieu">{v.pathname}|{ten}</p><KhungPanel tieuDe="Phiếu" onDong={() => navigate(-docPhieu(v).sau)} chan={{}}><button onClick={() => navigate('/luot-test/2', { replace: true })}>HV sau</button><button onClick={() => setCon(true)}>Mở Case</button></KhungPanel>
          {con && <KhungPanel tieuDe="Case" onDong={() => setCon(false)} chan={{}}>…</KhungPanel>}</>;
      }
      function Goc() { const that = useViTriThat(), p = !!docPhieu(that); return <><DuoiPhieu.Provider value={p}><Routes><Route path="/hoc-vien/lop/:id" element={<Nen />} /><Route path="*" element={<p>khác</p>} /></Routes></DuoiPhieu.Provider>{p && <TrenNen><Phieu /></TrenNen>}</>; }
      export const router = ganPhieu(createMemoryRouter([{ path: '*', element: <NenPhieu><Goc /></NenPhieu> }], { initialEntries: ['/hoc-vien/lop/7?tab=x'] }));
      export const App = () => <RouterProvider router={router} />;`);
    const { m, doc } = g, goc = m.createRoot(doc.body.appendChild(doc.createElement('div'))), chu = (c: string) => g.go1(c)?.textContent, an = (c: string) => !!g.go1(c)?.closest('.hidden');
    goc.render(m.R.createElement(m.App)); await g.yen();
    await g.go(g.go1('[id="go"]'), 'dở dang');
    assert(!an('[id="go"]'), 'panel nền phải hiện trước khi mở phiếu');
    await m.router.navigate('/mock-test/1'); await g.yen();
    assert(chu('[id="nen"]') === '/hoc-vien/lop/7?tab=x' && chu('[id="phieu"]') === '/mock-test/1|Panel nền', `mở phiếu: ${chu('[id="nen"]')} ${chu('[id="phieu"]')}`);
    assert(an('[id="go"]') && g.go1('[id="go"]').value === 'dở dang' && m.dem.dong === 0, 'panel nền: ẩn, không đóng, giữ chữ');
    await g.bam('Mở Case'); assert(m.dem.dong === 0, 'khung mở trong phiếu đóng panel nền');
    await g.bam('HV sau'); assert(chu('[id="phieu"]')!.startsWith('/luot-test/2'), 'đổi HV');
    assert(m.dem.gan === 1 && m.dem.go === 0 && m.dem.doi === 1, `nền dựng lại hoặc thấy đổi trang: ${JSON.stringify(m.dem)}`);
    await g.bam('Lọc nền'); assert(chu('[id="nen"]') === '/hoc-vien/lop/7?loc=moi' && chu('[id="phieu"]')!.startsWith('/luot-test/2'), `lọc nền lúc phiếu mở: ${chu('[id="nen"]')}`);
    await m.router.navigate(-1); await g.yen(10);
    const v = m.router.state.location;
    assert(!g.go1('[id="phieu"]') && v.pathname + v.search === '/hoc-vien/lop/7?loc=moi' && chu('[id="nen"]') === '/hoc-vien/lop/7?loc=moi', `đóng: ${v.pathname}${v.search}`);
    assert(!an('[id="go"]') && g.go1('[id="go"]').value === 'dở dang' && m.dem.gan === 1 && m.dem.go === 0, 'đóng phiếu: panel nền về nguyên');
    goc.unmount();
  });
}
