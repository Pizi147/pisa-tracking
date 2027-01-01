/** PHÉP KIỂM ĐỢT 83: N601 (môn đạt đếm trên đủ số môn, `chamDiem.tests.ts`) · hồ sơ HV lớp Foundation: tên môn của việc, mốc Progress chấm chưa đủ môn. */
import { moDomGia } from './domGia.ts';

export async function runPrDot83Tests(t: any) {
  const { check, checkAsync, assert, conn, P, TODAY, addDays } = t;
  console.log('\nĐợt 83 · N601');
  const profile: any = await import('../students/profile.ts'), { xoaNho }: any = await import('../platform/nguCanhRequest.ts');

  check('83-1 · hồ sơ HV Foundation: việc chấm ghi G+V, P như bảng điểm và trang Công việc, không ghi W, S', () => {
    const hv = (conn.prepare("SELECT DISTINCT student_id AS id FROM learning_cycles WHERE programme_code = 'FOU' AND status = 'active'").all() as any[]).map((x) => x.id);
    xoaNho();
    const viec = hv.flatMap((id) => { const p = profile.studentProfile(P.admin, id).dauHoSo.viec; return [...p.cuaBan, ...p.nguoiKhac]; }).filter((x: any) => x.loai === 'nhap-diem' && x.goc.kns.some((k: string) => k === 'writing' || k === 'speaking'));
    assert(viec.length > 0, 'dữ liệu mẫu thiếu việc chấm của HV Foundation');
    for (const x of viec) {
      const can = x.goc.kns.map((k: string) => ({ writing: 'G+V', speaking: 'P', listening: 'L', reading: 'R' })[k]);
      assert(JSON.stringify([...(x.goc.kyNang ?? [])].sort()) === JSON.stringify(can.sort()), `${x.goc.kns}: ${JSON.stringify(x.goc.kyNang)}`);
    }
  });

  await checkAsync('83-2 · Đường tới mức đạt: bài đã qua, chấm một phần thì "Chưa đủ điểm"; chưa chấm môn nào mới "Chưa có điểm"', async () => {
    const g = await moDomGia(`
      import { mocDuong } from './modules/students/hoSo/DuongToiTarget.tsx';
      const cy = { id: 1, ratio: true, target: null, targetRevisions: [], monDangKy: null, baseline: null };
      const a = (id, scored) => ({ id, kind: 'progress', status: 'planned', attemptNo: id, weekStart: '${addDays(TODAY, -21)}', tyLeTong: null, scored, required: 4, bands: null, overall: null, expectation: null });
      const ra = [3, 0].map((n) => mocDuong(cy, [a(1, n)], '${TODAY}').find((x) => x.loai === 'mt').cho);
      export const Trang = () => <p id="ra">{JSON.stringify(ra)}</p>;`, { api: async () => ({}) });
    await g.ve('Trang');
    const ra = g.go1('[id="ra"]')!.textContent;
    assert(ra === '["Chưa đủ điểm","Chưa có điểm"]', String(ra));
  });
}
