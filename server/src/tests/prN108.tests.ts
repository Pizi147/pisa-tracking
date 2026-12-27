/**
 * PHÉP KIỂM N108 (chủ SP 01/12, plan.md 1.6) — gọn loại việc: BỎ việc Xuất báo cáo PH (Admin vẫn xuất), BỎ hẳn Xét lại lộ trình (giữ hướng đã chốt, dữ liệu
 * cũ giữ để đọc lịch sử), BỎ việc Chốt ngày thi khỏi Công việc (Lịch thi + hồ sơ HV ghi "Chưa chốt ngày thi", HV đó lên đầu). Thay `prXetLai.tests.ts` (P9a).
 */
export async function runPrN108Tests(t: any) {
  const { check, assert, conn, P } = t;
  console.log('\nN108 · Gọn loại việc (bỏ Xuất báo cáo PH · Xét lại lộ trình · Chốt ngày thi khỏi Công việc)');
  const d: any = await import('../../../shared/domain/index.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  const mw: any = await import('../worklist/mywork.ts');
  const kv: any = await import('../worklist/khungViec.ts');
  const fs: any = await import('node:fs');
  const path: any = await import('node:path');
  const { fileURLToPath } = await import('node:url');
  const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
  const doc = (f: string) => fs.readFileSync(path.join(REPO, f), 'utf8') as string;
  const get = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const viec = (p: any, o: any = {}) => { xoaNho(); return ((mw.myWork(p, o).groups ?? []) as any[]).flatMap((g) => g.items) as any[]; };
  const BO = ['xuat_bc_ph', 'xet_lai_lo_trinh'];
  const laViecBo = (it: any) => BO.includes(it.group) || /^(xuat-bc-ph|xetlai|chot-ngay-thi):/.test(String(it.key));

  check('N108-1 · máy chủ: không nhóm Xuất báo cáo PH / Xét lại lộ trình, không khung giao Chốt ngày thi / Xét lại; xetLai.ts gỡ, bảng xet_lai_lo_trinh GIỮ (lịch sử)', () => {
    for (const g of BO) assert(!(g in mw.GROUP_META), `GROUP_META còn ${g}`);
    for (const l of ['chot_ngay_thi', 'xet_lai']) assert(!kv.LOAI_KHUNG.includes(l), `LOAI_KHUNG còn ${l}`);
    assert(!mw.NHOM_VIEC_TVV.has('missing_data'), 'TVV còn nhóm Thiếu dữ liệu (chỉ có Chốt ngày thi)');
    assert(!fs.existsSync(path.join(REPO, 'server/src/normal/xetLai.ts')), 'còn server/src/normal/xetLai.ts');
    assert(!/xet-lai/.test(doc('server/src/routes/index.ts')), 'routes còn đường /xet-lai');
    assert(get(`SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'xet_lai_lo_trinh'`), 'mất bảng xet_lai_lo_trinh (dữ liệu cũ phải giữ)');
    assert(!/coXetLaiMiniTest|Chuyển sang Xét lại/.test(doc('server/src/normal/cuoiKhoa.ts')), 'Mini Test chưa đạt còn rẽ sang Xét lại (phải báo Head như cũ)');
  });

  check('N108-2 · /my-work thật (seed có lớp MB FOU 25 Final 46 % đã cho lên · HV FT tới tháng thi chưa ngày): Admin · QL · QT · TVV không dòng nào của 3 loại việc', () => {
    const MB = get(`SELECT id FROM branches WHERE code = 'MB'`).id as number;
    const tvv = get(`SELECT ur.user_id AS id FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE r.key = 'consultant' AND ur.status = 'active' AND ur.branch_id = ? ORDER BY ur.user_id LIMIT 1`, MB)?.id;
    const admin = get(`SELECT ur.user_id AS id FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE r.key = 'office_admin' AND ur.status = 'active' AND ur.branch_id = ? ORDER BY ur.user_id LIMIT 1`, MB)?.id;
    assert(tvv && admin, 'seed thiếu TVV / Admin MB');
    for (const [ten, p, o] of [['QL MB', P.mbManager, {}], ['QL MB Tất cả', P.mbManager, { nguoi: 'tat-ca' }], ['Quản trị Tất cả', P.admin, { nguoi: 'tat-ca' }], ['TVV', loadPrincipal(tvv), {}],
      ['Admin', loadPrincipal(admin), {}]] as const) {
      const bo = viec(p, o).filter(laViecBo);
      assert(!bo.length, `${ten}: ${bo.map((x) => x.key).join(', ')}`);
    }
  });

  check('N108-3 · Lịch thi: nhóm theo tháng, đầu mục đếm HV "chưa chốt ngày"; hồ sơ HV: ô Sắp tới ghi "Chưa chốt ngày thi" cả khi còn MT kế', () => {
    const L = (o: any) => ({ trangThai: 'du-kien', ngay: null, thang: null, tuan: null, ...o });
    const ds = [
      { ten: 'A', classCode: 'MB FT 99', buoc: 'da-chot-ngay', lichThi: L({ trangThai: 'da-chot-ngay', ngay: '2026-12-10', thang: '2026-12' }) },
      { ten: 'B', classCode: 'MB FT 101', buoc: 'da-chot-ngay', lichThi: L({ trangThai: 'da-chot-ngay', ngay: '2026-12-02', thang: '2026-12' }) },
      { ten: 'C', classCode: 'MB FT 101', buoc: 'chua-chot-ngay', lichThi: L({ trangThai: 'chua-chot-ngay', thang: '2026-11' }) },
    ];
    /* Đợt 40c-2 (N493): nhóm theo tháng; HV chưa chốt ngày thấy ở số đếm đầu mục + ô tích, không còn nổi lên đầu bằng cách xếp lớp. */
    const ra = d.nhomTheoThang(ds).map((g: any) => g.ds.map((x: any) => x.ten).join('')).join(',');
    assert(ra === 'C,BA' && /t\('chưa chốt ngày'\)/.test(doc('web/src/modules/students/GocLichThi.tsx')), `thứ tự: ${ra}`);
    const o = d.oSapToi({ ketLuan: null, sauCuoiKhoa: null, ratio: false, kck: false, bacKe: null, homNay: '2026-12-01',
      next: { dau: 'MT3', attemptNo: 3, tuan: '2026-12-07', kyVong: null, soPhan: 4, final: false }, thi: L({ trangThai: 'chua-chot-ngay', thang: '2026-11' }) });
    assert(o.thi && /Chưa chốt ngày thi/.test(o.gt) && /MT3/.test(o.phu ?? ''), `ô Sắp tới: ${JSON.stringify(o)}`);
  });

  check('N108-4 · web: không còn panel / chip / tab Xét lại, ô "Báo cáo PH chưa đủ" của Admin, nhánh dòng Chốt ngày thi', () => {
    for (const f of ['web/src/modules/classes/PanelXetLai.tsx', 'web/src/modules/classes/xetLaiChung.tsx']) assert(!fs.existsSync(path.join(REPO, f)), `còn ${f}`);
    const quet = (dir: string): string[] => fs.readdirSync(path.join(REPO, dir), { withFileTypes: true }).flatMap((e: any) =>
      e.isDirectory() ? quet(`${dir}/${e.name}`) : /\.tsx?$/.test(e.name) ? [`${dir}/${e.name}`] : []);
    const sai = quet('web/src').filter((f) => /xet_lai_lo_trinh|xuat_bc_ph['"]|PanelXetLai|XetLaiCtx|'chot-ngay-thi:/.test(doc(f)));
    assert(!sai.length, `còn tham chiếu: ${sai.join(', ')}`);
    assert(!/Báo cáo PH chưa đủ/.test(doc('web/src/modules/worklist/TongQuanVai.tsx')), 'Tổng quan Admin còn ô Báo cáo PH chưa đủ');
  });
}
