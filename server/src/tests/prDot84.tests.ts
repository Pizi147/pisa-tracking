import { moDomGia } from './domGia.ts';

/** PHÉP KIỂM ĐỢT 84 (N604): Trao đổi với PH Chuyển lớp gộp HV cùng hạn · tên bài Test mở phiếu ở Phân tích, panel · "n/N" từ trang Test. */
export async function runPrDot84Tests(t: any) {
  const { check, checkAsync, assert, conn, P, TODAY, addDays } = t;
  console.log('\nĐợt 84 · gộp cùng hạn, tên MT mở phiếu (N604)');
  const DM: any = await import('../../../shared/domain/index.ts'), { timDongTheoKhoa }: any = await import('../worklist/moViec.ts');
  const json = (x: unknown) => JSON.stringify(x), bang = (co: unknown, can: unknown, ten = '') => assert(json(co) === json(can), `${ten}: có ${json(co)}, cần ${json(can)}`);

  check('84-1 · Trao đổi với PH Chuyển lớp: HV khác hạn là dòng riêng, cộng các nhóm = số đầu trang; link gửi trước (không hạn, kèm tuần, hạn cũ) vẫn mở', () => {
    const mai = addDays(TODAY, 1), tre = addDays(TODAY, -1);
    const viec = (n: number, due: string, urgency: string) => ({ key: `bao_ph:${n}`, group: 'bao_ph_yt', loaiBaoPh: 'chuyen_lop', nhomChuyenLop: { lopId: 3, ma: 'MB BE 1', tuan: '2026-09-21', huy: false }, urgency, due, classId: 3, classCode: 'MB BE 1', studentId: n, studentName: `HV ${n}`,
      ownerId: 7, mine: true, khung: 'thuong', contextLabel: null, count: null, tieuDe: 'Trao đổi với PH', actionLabel: '', href: '/', reason: '', statusLabel: '' });
    const dong = DM.gopViecTheoLop([viec(1, tre, 'overdue'), viec(2, tre, 'overdue'), viec(3, mai, 'normal'), viec(4, mai, 'normal')], () => 'Trao đổi với PH') as any[];
    bang(dong.map((d) => (d.con ?? [d]).map((c: any) => c.studentId)), [[1, 2], [3, 4]], 'dòng');
    const dv = (x: any[]) => DM.donViDem(x), nhom = DM.chiaMoiViec(dong, TODAY).reduce((n: number, m: any) => n + (m.key === 'han-qua' ? DM.quaHanMuc(m.key, dv(m.items), TODAY) : dv(m.items).length), 0);
    bang(nhom, DM.demDongViec(dong, TODAY).n, 'cộng các nhóm');
    const cu = dong[0].key.replace(/\|h[^|]*$/, ''); assert(cu !== dong[0].key, 'khoá không mang hạn');
    for (const k of [cu, `${cu}|t2026-09-21`, `${cu}|h2026-08-01`]) bang(timDongTheoKhoa(dong, k)?.key, dong[0].key, k);
    bang(timDongTheoKhoa(dong, dong[1].key)?.key, dong[1].key, 'khoá đúng');
  });

  const cham: any = await import('../cham/canCham.ts');
  check('84-2 · trang Test: mỗi đợt của lớp gửi đủ lượt của mọi HV trong đợt, mỗi HV một lượt, theo tên', () => {
    const tuan = conn.prepare(`SELECT id FROM report_periods WHERE week_start = ?`).get(DM.mondayOfDate(TODAY)) as { id: number };
    const ds = cham.lichTest(P.mbManager, tuan.id, null, TODAY, { phamVi: 'tat-ca' }).lop.flatMap((l: any) => l.luot) as { dot: string; soHv: number; ids: number[] }[];
    assert(ds.some((x) => x.soHv > 1), 'dữ liệu mẫu cần đợt nhiều HV');
    for (const x of ds) {
      const hv = x.ids.map((id) => conn.prepare('SELECT s.id, s.full_name AS ten FROM assessment_attempts a JOIN students s ON s.id = a.student_id WHERE a.id = ?').get(id) as any);
      assert(x.ids.length === x.soHv && new Set(hv.map((h) => h.id)).size === x.soHv, `${x.dot}: ${x.ids.length} lượt, ${x.soHv} HV`);
      assert(hv.every((h, i) => !i || hv[i - 1].ten <= h.ten), `${x.dot}: sai thứ tự tên`);
    }
    const no = (them: any) => ({ key: 'k', classId: 1, mode: 'ielts_band', kind: 'mock', attemptNo: 1, dotLabel: 'MT1', periodId: 1, weekStart: TODAY, kyNang: [], kyNangLabel: '', conBai: 1, soHv: 2, attemptIds: [5, 6], han: null, quaHan: true, luiLich: null, cuaToi: true, duocCham: true, coDayLop: true, gvNo: [], phan: null, ...them });
    bang(DM.gopNoTheoLop([no({}), no({ attemptIds: [6, 7], soHv: 2 }), no({ dotLabel: 'MT2', attemptIds: [9], soHv: 1 })], 'x')[0].luot.map((x: any) => x.ids), [[5, 6, 7], [9]], 'Quá hạn chấm');
  });

  const { diemTuEval, diemTuStanding }: any = await import('../worklist/diemDong.ts'), { latestAttempts }: any = await import('../worklist/danhGia.ts'), { standingFor }: any = await import('../students/standing.ts');
  check('84-3 · dòng điểm của HV mang đúng lượt đã làm ra điểm (FT và lớp thường)', () => {
    const ids = (conn.prepare("SELECT DISTINCT student_id AS id FROM enrollments WHERE status = 'active'").all() as any[]).map((r) => r.id as number);
    const st = standingFor(ids), loai = new Set<string>(); let n = 0;
    for (const [id, ev] of latestAttempts(ids, 'valid', TODAY)) {
      const d = diemTuEval(ev); n++; loai.add(d.bai.kind);
      const a = conn.prepare('SELECT student_id AS hv, kind FROM assessment_attempts WHERE id = ?').get(d.bai.id) as any;
      bang([a.hv, a.kind], [id, d.bai.kind], `HV ${id}`);
    }
    for (const [id, s] of st) { const d = diemTuStanding(s); if (d) assert((conn.prepare('SELECT student_id AS hv FROM assessment_attempts WHERE id = ?').get(d.bai.id) as any).hv === id, `standing HV ${id}`); }
    assert(n > 0 && loai.has('mock') && loai.size > 1, `dữ liệu mẫu: ${[...loai]}`);
  });

  const { rowsFor }: any = await import('../worklist/metrics.ts'), gv: any = await import('../phanTich/giaoVien.ts'), sap: any = await import('../phanTich/sapThiSos.ts');
  check('84-5 · danh sách ở Phân tích mang đúng lượt của tên MT đang ghi: Case, bài quá hạn của GV, Sắp thi còn SOS', () => {
    const cua = (id: number) => conn.prepare('SELECT student_id AS hv, class_id AS lop, kind, attempt_no AS no FROM assessment_attempts WHERE id = ?').get(id) as any;
    const ca = rowsFor('case', (conn.prepare('SELECT id FROM sos_cases').all() as any[]).map((r) => r.id), undefined, P.admin) as any[]; let n = 0;
    for (const r of ca) for (const [chu, bai] of [[r.luot, r.bai], [r.diemCase?.luot, r.diemCase?.bai]] as [string, any][]) {
      if (!chu) continue;
      const a = cua(bai?.id ?? 0); n++;
      assert(a && a.hv === r.em.id && a.kind === bai.kind && (a.kind !== 'mock' || chu === `MT${a.no}`), `Case ${r.id}: ${chu} → ${json(a)}`);
    }
    assert(n > 0, 'dữ liệu mẫu cần Case có lượt');
    const so = gv.danhSachSoGv(P.admin, { cn: null, ct: 'ft', tu: addDays(DM.mondayOfDate(TODAY), -56), den: DM.mondayOfDate(TODAY) }).rows.map((r: any) => r.dongViec).filter((d: any) => d?.tab === 'cham');
    const chua = so.filter((d: any) => d.trangThai === 'chua'); assert(chua.length > 0 && so.every((d: any) => !!d.bai === (d.trangThai === 'chua')), 'chỉ bài chưa chấm mang lượt');
    for (const d of chua) { const a = cua(d.bai.id); bang([a.hv, a.lop], [d.em.id, d.lop.id], d.ten); }
    const st = sap.oSapThiSos(P.admin, { o: 'sap-thi' }).rows; for (const r of st) bang(cua(r.sos.bai.id).hv, r.em.id, 'Sắp thi');
  });

  await checkAsync('84-4 · React thật: bấm đợt ở hàng lớp mang danh sách HV của đợt; tên bài trong dòng điểm là link phiếu, thi thật thì không', async () => {
    const g = await moDomGia(`
      import { createMemoryRouter, RouterProvider, useLocation } from 'react-router-dom';
      import { ODot } from './modules/test/lichTest/HangLop.tsx';
      import { DongDiem } from './ui/SoLieu.tsx';
      const DIEM = { luot: 'MT3', tuan: null, tam: false, kn: [], overall: null, soVoi: null };
      export const gui = {};
      const Trang = () => { const v = useLocation(); gui.v = v; return <><ODot lop="LOP 1" classId={1} kind="progress" luot={[{ dot: 'Progress Test', soHv: 3, ids: [4, 5, 6] }]} />
        <div id="mt"><DongDiem d={{ ...DIEM, bai: { id: 9, kind: 'mock' } }} /></div><div id="fi"><DongDiem d={{ ...DIEM, luot: 'Final', bai: { id: 8, kind: 'final' } }} /></div><div id="that"><DongDiem d={{ ...DIEM, luot: 'Thi thật' }} /></div></>; };
      const router = createMemoryRouter([{ path: '*', element: <Trang /> }]);
      export const App = () => <RouterProvider router={router} />;`);
    const goc = g.m.createRoot(g.doc.body.appendChild(g.doc.createElement('div'))); goc.render(g.m.R.createElement(g.m.App)); await g.yen();
    const href = (c: string) => g.go1(c)?.querySelector('a')?.getAttribute('href') ?? null;
    bang([href('[id="mt"]'), href('[id="fi"]'), href('[id="that"]')], ['/mock-test/9', '/luot-test/8', null], 'link dòng điểm');
    await g.phat(g.go1('.lt-ma-dot'), 'click'); await g.yen();
    bang([g.m.gui.v.pathname, g.m.gui.v.state.ds], ['/luot-test/4', { loai: 'luot', ids: [4, 5, 6], nhan: 'LOP 1' }], 'đợt');
    goc.unmount();
  });
}
