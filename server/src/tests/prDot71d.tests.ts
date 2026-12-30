/**
 * PHÉP KIỂM ĐỢT 71d (`docs/superpowers/specs/2026-12-30-dot-71-sua-loi-ra/ke-hoach.md`, nhóm 7 và L2-L09):
 * Chờ đổi hai lịch khác tuần (K4-L07) · Xuất "Cả chi nhánh" (K4-L02) · ô Tìm (K4-L04) · lớp chưa có HV (K4-L05) · mô tả việc "HV mới" (K4-L06) ·
 * Quay lại học nhiều HV (K4-L08) · số lớp ở hàng Loại lớp (K4-L13) · kỳ xem ngược (K4-L16) · Lưu trữ › Đã xoá (K4-L18) · tìm trong HV của tôi (L2-L09).
 * Phần web chạy component thật bằng React thật trên DOM giả (`domGia.ts`), dữ liệu giả; chỉ ca K4-L06 gọi máy chủ. Tên trong ca là tên giả.
 */
import { moDomGia } from './domGia.ts';
import { emailThu } from '../seed/emailThu.ts';

const dem = (s: string, x: string) => s.split(x).length - 1;

/* ------------------------------------------------------------------ dữ liệu giả của Danh sách học sinh */
const LOP = (id: number, code: string, soHv: number, mode = 'ft') => ({
  id, code, programmeCode: mode === 'ft' ? 'FT' : 'BE', programmeName: mode === 'ft' ? 'Fast Track' : 'Basic', scoringMode: mode === 'ft' ? 'band' : 'ratio',
  route: mode === 'ft' ? 'LT1' : null, branchId: 1, branchName: 'Monbay', studentCount: soHv, workScope: 'all', phase: 'active', currentWeek: 1, totalWeeks: 20,
  needsPlacement: false, missing: [], missingSkills: [], gvcn: null, soCaseMo: 0, tuanKetThuc: null, soChoDuyet: 0, soEmQuaHan: 0,
  viewer: { coTheSuaHocVien: false, coTheThemHocVien: true, coTheBaoCase: false, coTheGhiViPham: false, coTheNhapDiem: false, coTheChuyenTiep: false },
  canXepLop: 0, soChuaLoTrinhTiep: 0, nhacLoTrinh: false,
});
const CAC_LOP = [LOP(1, 'MB FT 101', 2), LOP(2, 'MB BE 201', 1, 'ratio'), LOP(3, 'MB FT 901', 0)];
/* `tvv`: true = HV của người xem. */
const CAC_HV = [
  { id: 11, classId: 1, ten: 'HV Minh Giả', tvv: true }, { id: 12, classId: 1, ten: 'HV Lan Giả', tvv: false }, { id: 21, classId: 2, ten: 'HV Sơn Giả', tvv: true },
];
/** Máy chủ giả: lọc `q`, `tvv` như `/hoc-vien-lop`. */
function mayHocVien(o: { coThe?: string[]; dangDung?: string; sos?: number[] } = {}) {
  const goi: { m: string; url: string; body?: any }[] = [];
  const api = (m: string, url: string, body?: any) => {
    goi.push({ m, url, body });
    const [duong, qs] = url.split('?');
    const s = new URLSearchParams(qs ?? '');
    if (duong === '/ref/branches') return [{ id: 1, name: 'Monbay', code: 'MB' }];
    if (duong === '/hoc-vien-lop/xuat') return { sheets: [], tenTep: 'x.xlsx', dem: { hocVien: body.ids.length } };
    if (duong !== '/hoc-vien-lop') return null;
    const coThe = o.coThe ?? ['cua-toi', 'chi-nhanh'];
    const tvv = s.get('tvv');
    const dangDung = o.dangDung ?? 'chi-nhanh';
    const q = (s.get('q') ?? '').toLowerCase();
    const maKhop = (c: { code: string }) => !!q && c.code.toLowerCase().replace(/[\s-]/g, '').includes(q.replace(/[\s-]/g, ''));
    const hv = CAC_HV.filter((h) => (tvv !== 'toi' && dangDung !== 'cua-toi') || h.tvv)
      .filter((h) => !q || h.ten.toLowerCase().includes(q) || maKhop(CAC_LOP.find((c) => c.id === h.classId)!));
    const rows = CAC_LOP.filter((c) => !q || maKhop(c) || hv.some((h) => h.classId === c.id));
    const sosRows = (o.sos ?? []).map((id) => { const h = CAC_HV.find((x) => x.id === id)!; return { studentId: id, classId: h.classId, ft: h.classId === 1, tvv: null, sosLevel: 3, kyNang: [], tam: false }; })
      .filter((r) => hv.some((h) => h.id === r.studentId));
    return {
      rows, scopeEmpty: false, phamVi: { coThe, dangDung, chiNhanh: dangDung === 'chi-nhanh' ? 1 : null, tvv: { dang: dangDung === 'cua-toi' || tvv === 'toi' ? 'toi' : null, ds: [] } }, dem: {},
      hocVien: hv.map((h) => ({ id: h.id, classId: h.classId, loc: ['tat-ca'], khung: h.classId === 2 ? 'thuong' : 'ft', ten: h.ten, ma: `MB${h.id}` })),
      coTheTaoLop: false, coTheThemHocVien: true, demLuuTru: { lop: 0, hv: 0 }, lopChiXem: [], sosDem: { rows: sosRows },
    };
  };
  return { api, goi };
}
const TRANG_HV = `
  import { useLocation, useNavigate } from 'react-router-dom';
  import StudentsPage from './modules/students/StudentsPage.tsx';
  export const o = {};
  export const Trang = () => { o.di = useNavigate(); o.loc = useLocation(); return <StudentsPage />; };`;

export async function runPrDot71dTests({ checkAsync, assert, conn, P, TODAY }: any) {
  console.log('\nĐợt 71d · Danh sách học sinh, Phân công GV, Lưu trữ');

  /* `nhanh: 10` — hẹn 300 ms của ô tìm còn 30 ms; `cho` đợi quá đó. */
  const moTrang = async (o: Parameters<typeof mayHocVien>[0] = {}, duong = '/hoc-vien') => {
    const may = mayHocVien(o);
    const g = await moDomGia(TRANG_HV, { api: may.api, nhanh: 10 });
    await g.ve('Trang');
    const cho = () => g.yen(60);
    const di = async (toi: any) => { g.m.o.di(toi); await cho(); };
    await di(duong);
    return {
      ...g, ...may, cho, di,
      tim: g.tim, oTim: () => g.go1('input[aria-label="Tìm"]'),
      go_: async (chu: string) => { await g.go(g.go1('input[aria-label="Tìm"]'), chu); await cho(); },
      url: () => new URLSearchParams(g.m.o.loc.search),
      doan: () => g.go1('[aria-label="Loại lớp"]')?.textContent as string | undefined,
    };
  };

  await checkAsync('71d-L04 · đang tìm mà bấm menu về danh sách (hoặc Back): ô tìm trống theo, chữ cũ không tự đẩy lên lại', async () => {
    const t = await moTrang();
    await t.go_('Minh');
    assert(t.url().get('q') === 'Minh', `gõ xong địa chỉ chưa có chữ tìm: ${t.m.o.loc.search}`);
    await t.di('/hoc-vien');
    assert(!t.url().get('q'), `chữ tìm cũ quay lại địa chỉ: ${t.m.o.loc.search}`);
    assert(t.oTim().value === '', `ô tìm còn "${t.oTim().value}"`);
    await t.di('/hoc-vien?q=Lan');
    assert(t.oTim().value === 'Lan' && t.url().get('q') === 'Lan', `Back / link mang chữ tìm mà ô không theo: "${t.oTim().value}"`);
    await t.go_('Lan G');
    assert(t.url().get('q') === 'Lan G' && t.oTim().value === 'Lan G', 'gõ tiếp bị đè');
  });

  await checkAsync('71d-L05 · tìm hoặc chọn lớp chưa có HV: vẫn hiện hàng lớp 0 HV', async () => {
    const t = await moTrang();
    await t.go_('MB FT 901');
    assert(t.chu().includes('MB FT 901') && !t.chu().includes('Không có học viên nào khớp'), 'tìm mã lớp rỗng mà ra câu "Không có học viên nào khớp"');
    await t.di('/hoc-vien?classId=3');
    assert(t.tim('a', /MB FT 901/).length > 0, 'chọn lớp rỗng ở ô lớp mà không có hàng lớp');
  });

  await checkAsync('71d-L13 · tích ô lọc: số ở Tất cả · Fast Track · Lớp thường theo đúng danh sách đang hiện', async () => {
    const t = await moTrang({ sos: [11] });
    assert(t.doan() === 'Tất cả3Fast Track2Lớp thường1', `chưa lọc: ${t.doan()}`);
    await t.di('/hoc-vien?tich=sos3');
    assert(t.doan() === 'Tất cả1Fast Track1Lớp thường0', `đang lọc SOS 3, chỉ còn 1 lớp mà ghi: ${t.doan()}`);
    await t.di('/hoc-vien?tich=sos3&khung=thuong');
    assert(t.doan() === 'Tất cả1Fast Track1Lớp thường0', `chọn Lớp thường không được đổi số của các nút: ${t.doan()}`);
  });

  await checkAsync('71d-L2-09 · tìm trong "HV của tôi" không thấy: câu nói đúng phạm vi, có nút tìm ở mọi HV và giữ chữ; người không xem rộng hơn thì không có nút', async () => {
    const t = await moTrang({}, '/hoc-vien?tvv=toi');
    await t.go_('Lan');
    assert(t.chu().includes('Không có trong HV của tôi'), 'câu trống không nói đang ở HV của tôi');
    await t.bam('Tìm ở mọi HV Monbay'); await t.cho();
    assert(t.url().get('tvv') === 'tat-ca' && t.url().get('q') === 'Lan', `đổi phạm vi mà mất chữ: ${t.m.o.loc.search}`);
    assert(t.oTim().value === 'Lan' && t.chu().includes('HV Lan Giả'), 'tìm rộng ra mà không thấy HV');
    const h = await moTrang({ coThe: ['cua-toi'], dangDung: 'cua-toi' });
    await h.go_('Lan');
    assert(h.chu().includes('Không có trong HV của tôi') && h.tim('button', /Tìm ở mọi HV/).length === 0, 'người chỉ có HV của tôi mà có nút tìm rộng');
  });

  await checkAsync('71d-L02 · Xuất "Cả chi nhánh" khi đang tìm / lọc TVV: đủ HV của chi nhánh, không theo ô tìm', async () => {
    for (const duong of ['/hoc-vien?q=Minh', '/hoc-vien?tvv=toi']) {
      const t = await moTrang({}, duong);
      const truoc = t.goi.length;
      await t.bam('Xuất Excel'); await t.cho();
      assert(t.chu().includes('Cả chi nhánh · 3'), `${duong}: "Cả chi nhánh" không ghi 3: ${t.chu().match(/Cả chi nhánh[^A-Z]{0,8}/)?.[0]}`);
      const them = t.goi.slice(truoc).filter((x) => x.url.startsWith('/hoc-vien-lop?'));
      assert(them.length === 1 && !new URLSearchParams(them[0].url.split('?')[1]).get('q'), `${duong}: phải đọc lại đúng một lần, không kèm ô tìm: ${JSON.stringify(them.map((x) => x.url))}`);
      await t.tich(t.go1('[aria-label="Phạm vi"]').querySelectorAll('input')[1]); await t.cho();
      await t.bam('Xuất 3 HV'); await t.cho();
      const xuat = t.goi.find((x) => x.url === '/hoc-vien-lop/xuat');
      assert(JSON.stringify([...(xuat?.body.ids ?? [])].sort()) === '[11,12,21]' && xuat?.body.boLoc === 'Cả chi nhánh', `${duong}: gửi ${JSON.stringify(xuat?.body)}`);
    }
    const k = await moTrang();
    const truoc = k.goi.length;
    await k.bam('Xuất Excel'); await k.cho();
    assert(k.chu().includes('Cả chi nhánh · 3') && !k.goi.slice(truoc).some((x) => x.url.startsWith('/hoc-vien-lop?')), 'không lọc gì thì dùng danh sách đang có, không gọi thêm');
  });

  /* ------------------------------------------------------------------ Phân công GV · Chờ đổi */
  const CHO = [
    { id: 1, khoa: 'listening', nguoiCu: 5, nguoiMoi: 6, hieuLuc: '2027-01-04', loi: null },
    { id: 2, khoa: 'reading', nguoiCu: 5, nguoiMoi: 7, hieuLuc: '2027-01-18', loi: null },
  ];
  const moHop = async (cho: typeof CHO) => {
    const goi: { url: string; body: any }[] = [], xong: string[] = [];
    const g = await moDomGia(`export { HopChoDoi } from './modules/classes/HopLuuPhanCong.tsx';`,
      { api: (m, url, body) => { if (m === 'POST') goi.push({ url, body }); return url === '/ref/periods/resolve' ? { id: 99 } : { dao: 1 }; } });
    await g.ve('HopChoDoi', { code: 'MB FT 101', cho, nhanO: (k: string) => k, ten: (id: number) => `GV ${id}`, neoEl: null, onDong: () => {}, onXong: (v: string) => xong.push(v) });
    return { ...g, goi, xong };
  };

  await checkAsync('71d-L07 · hai lịch đổi GV khác tuần: mỗi tuần một dòng; Huỷ và Đổi ngày chỉ gửi mã của tuần đó', async () => {
    const h = await moHop(CHO);
    assert(h.chu().includes('W1 JAN') && h.chu().includes('W3 JAN'), `hộp không ghi đủ hai tuần: ${h.chu()}`);
    assert(h.tim('button', 'Huỷ lịch đổi').length === 2 && h.tim('button', 'Đổi ngày').length === 2, 'mỗi tuần phải có nút riêng');
    await h.bam('Huỷ lịch đổi', 1);
    assert(JSON.stringify(h.goi) === JSON.stringify([{ url: '/phan-cong/cho/huy', body: { ids: [2] } }]), `Huỷ tuần W3 gửi: ${JSON.stringify(h.goi)}`);
    const d = await moHop(CHO);
    await d.bam('Đổi ngày', 0); await d.bam('Lưu');
    const gui = d.goi.find((x) => x.url === '/phan-cong/cho/doi-moc');
    assert(JSON.stringify(gui?.body.ids) === '[1]', `Đổi ngày tuần W1 gửi: ${JSON.stringify(gui?.body)}`);
    assert(d.xong.join() === 'doi-moc', 'không báo đã đổi');
    const m = await moHop([CHO[0], { ...CHO[1], hieuLuc: CHO[0].hieuLuc }]);
    assert(m.tim('button', 'Huỷ lịch đổi').length === 1, 'cùng một tuần thì một cặp nút như cũ');
    await m.bam('Huỷ lịch đổi');
    assert(JSON.stringify(m.goi[0].body.ids) === '[1,2]', `cùng tuần phải gửi cả hai: ${JSON.stringify(m.goi)}`);
  });

  await checkAsync('71d-L07b · dòng lớp ở Phân công GV ghi đủ các tuần đang chờ', async () => {
    const data = { chiNhanh: { id: 1, code: 'MB' }, canChonChiNhanh: false, sua: true, homNay: '2026-12-30', gv: [5, 6, 7].map((id) => ({ id, ten: `GV ${id}`, kyNang: [], nghi: null })),
      lop: [{ id: 1, code: 'MB FT 101', ct: 'FT', ft: true, route: 'LT1', soHv: 2, tuan: null, kyNang: ['listening', 'reading', 'writing', 'speaking'], slots: [], phienBan: 'a', cho: CHO }] };
    const g = await moDomGia(`export { GocPhanCongGv } from './modules/students/GocPhanCongGv.tsx';`, { api: (_m, url) => (url.startsWith('/hoc-vien-lop/phan-cong') ? data : null) });
    await g.ve('GocPhanCongGv', { branchId: 1, khung: 'tat-ca', q: '', onQ: () => {} });
    assert(g.chu().includes('Chờ đổi · W1 JAN 2027,\nW3 JAN 2027'), `nhãn dòng: ${g.chu().match(/Chờ đổi · [^a-z]{0,30}/)?.[0]}`);
  });

  /* ------------------------------------------------------------------ Lưu trữ */
  await checkAsync('71d-L08 · Lưu trữ: tích HV rồi gõ tìm người khác, hộp Quay lại học vẫn ghi tên, không ghi số', async () => {
    const hv = ['Một', 'Hai', 'Ba'].map((ten, i) => ({ id: 590 + i, studentCode: `MB${590 + i}`, fullName: `HV ${ten}`, lopCuoi: 'MB FT 101', lopCuoiId: 1, chiNhanh: 'Monbay', branchId: 1,
      archivedAt: '2026-12-01', cycleIdCuoi: null, trangThai: 'tam-dung', loTrinh: null, coTheQuayLai: true, coTheDoiTrangThai: false, coTheSuaThongTin: false, hoanTac: null }));
    const g = await moDomGia(`import { useNavigate } from 'react-router-dom'; import LuuTruPage from './modules/students/LuuTruPage.tsx';
      export const o = {}; export const Trang = () => { o.di = useNavigate(); return <LuuTruPage />; };`, { nhanh: 10, api: (_m, url) => {
      if (url.startsWith('/hoc-vien-lop/luu-tru')) { const q = new URLSearchParams(url.split('?')[1]).get('q'); return { lop: [], hocVien: q ? hv.filter((x) => x.fullName.includes(q)) : hv, phamVi: { chiNhanh: null } }; }
      if (url.endsWith('/quay-lai')) return { lopCu: null, cycleId: null, chonLop: true, lop: [], goiYId: null, tamDung: true, duoc: false, lyDo: 'Không được', hocTiep: { duoc: false, lyDo: null }, loTrinhMoi: { duoc: false, lyDo: null } };
      return url.startsWith('/thung-rac/dem') ? { n: 0 } : [];
    } });
    await g.ve('Trang'); g.m.o.di('/hoc-vien/luu-tru?tab=hv'); await g.yen(60);
    await g.bam('Chọn nhiều học viên');
    for (const ten of ['HV Một', 'HV Hai']) await g.tich(g.go1(`input[aria-label="Chọn ${ten}"]`));
    await g.go(g.go1('input[aria-label="Tìm"]'), 'Ba'); await g.yen(60);
    assert(!g.go1('input[aria-label="Chọn HV Một"]'), 'dựng ca sai: danh sách chưa lọc');
    await g.phat(g.go1('[role="toolbar"]').querySelectorAll('button')[0], 'click'); await g.yen(60);
    const hop = g.go1('[role="dialog"]')?.textContent as string;
    assert(!!hop && hop.includes('HV Một') && hop.includes('HV Hai') && !/#59\d/.test(hop), `hộp ghi: ${hop?.slice(0, 200)}`);
  });

  await checkAsync('71d-L18 · Lưu trữ › Đã xoá: cột Học viên chỉ tên và mã (lớp đã có cột riêng), tìm theo lớp vẫn ra; Quản trị giữ nguyên', async () => {
    const muc = { id: 1, loai: 'hoc_vien', nhan: 'HV Một · MB590 · MB FT 101', hocVienId: null, xoaBoi: 'Người Xem', xoaLuc: '2026-12-29T01:00:00.000Z', khoiPhucBoi: null, khoiPhucLuc: null, hetHanLuc: null,
      xoaHanLuc: '2027-01-28T01:00:00.000Z', khoiPhucDuoc: true, chiNhanh: { id: 1, ten: 'Monbay' }, lop: 'MB FT 101' };
    const mo = async (p: object) => {
      const g = await moDomGia(`export { DaXoaAdmin } from './modules/platform/DaXoaAdmin.tsx';`, { api: () => [muc] });
      await g.ve('DaXoaAdmin', p);
      return g;
    };
    const g = await mo({ loai: 'hoc_vien', loc: 'mb ft 101' });
    assert(g.chu().includes('HV Một · MB590') && dem(g.chu(), 'MB FT 101') === 1, `lớp ghi ${dem(g.chu(), 'MB FT 101')} lần`);
    const q = await mo({});
    assert(q.chu().includes('HV Một · MB590 · MB FT 101'), 'Quản trị không có cột lớp nên phải giữ lớp trong tên mục');
  });

  /* ------------------------------------------------------------------ Hồ sơ giáo viên */
  await checkAsync('71d-L16 · chọn tuần đầu sau tuần cuối: không khung chờ, không "…" (không giả vờ đang tải)', async () => {
    const hoSo = { gv: { id: 5, ten: 'GV Giả', vai: ['Giáo viên'], chiNhanh: ['MB'], kyNang: [], kyNangMa: [], suaKyNang: false, laChinhMinh: false }, phamVi: { chiNhanh: null, cn: null },
      lop: [], tongHocVien: 0, caseMo: [], yeuCau: { cho: 0, choQuaHan: 0, tuChoi: 0 }, boTro: [], homNay: '2026-12-30' };
    const g = await moDomGia(`import { Routes, Route, useNavigate } from 'react-router-dom'; import { HoSoGiaoVienPage } from './modules/giaoVien/HoSoGiaoVienPage.tsx';
      export const o = {}; export const Trang = () => { o.di = useNavigate(); return <Routes><Route path="/giao-vien/:id" element={<HoSoGiaoVienPage />} /><Route path="*" element={null} /></Routes>; };`,
    { api: (_m, url) => (url === '/giao-vien/5' ? hoSo : url === '/giao-vien/5/viec' ? { viec: [] } : null) });
    await g.ve('Trang'); g.m.o.di('/giao-vien/5?tu=2026-12-28&den=2026-11-30&tab=hoc-thuat'); await g.yen(30);
    assert(g.chu().includes('Tuần đầu phải trước tuần cuối'), 'dựng ca sai');
    assert(!g.go1('[aria-busy="true"]') && !g.chu().includes('…'), `còn giả đang tải: khung chờ ${!!g.go1('[aria-busy="true"]')}, dấu … ${dem(g.chu(), '…')}`);
  });

  /* ------------------------------------------------------------------ máy chủ · việc "HV mới" */
  const intake: any = await import('../classes/intake.ts');
  const week: any = await import('../platform/week.ts');
  await checkAsync('71d-L06 · thêm HV với tháng thi: mô tả việc "HV mới" ghi mm/yyyy, ngày đủ ghi dd/mm/yy', async () => {
    const nam = Number(TODAY.slice(0, 4)) + 1;
    const T2 = week.mondayOf(TODAY) as string;
    const MB = conn.prepare(`SELECT id FROM branches WHERE code = 'MB'`).get().id as number;
    const lop = intake.createClass(P.admin, { code: 'MB D71D-1', branchId: MB, kind: 'FT', isFastTrack: true, route: 'LT1', startDate: T2, startPeriodId: week.ensurePeriod(T2).id }).id as number;
    const hv = (i: number, thi: string) => ({ fullName: `Thử Bảy Một ${i}`, target: 7, dob: '2010-01-01', email: emailThu(), examDate: thi });
    const r = intake.commitIntake(P.admin, { classId: lop, rows: [hv(1, `12/${nam}`), hv(2, `06/${nam}`), hv(3, `12/06/${nam}`)] });
    assert(r.added === 3 && r.nhap, `không thêm được: ${JSON.stringify(r.failed)}`);
    const moTa = conn.prepare(`SELECT note FROM tasks WHERE tuyen_loai = 'hv_moi' AND tuyen_khoa = ?`).get(r.nhap)?.note as string;
    for (const chu of [`Dự kiến thi 12/${nam}`, `Dự kiến thi 06/${nam}`, `Dự kiến thi 12/06/${String(nam).slice(2)}`]) assert(moTa?.includes(chu), `thiếu "${chu}" trong: ${moTa}`);
    assert(!moTa.includes('—'), `còn "—": ${moTa}`);
  });
}
