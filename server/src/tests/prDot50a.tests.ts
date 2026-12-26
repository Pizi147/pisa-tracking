/**
 * Đợt 50a (N505, N507): chương trình không có Test, môn tự đặt — phần máy chủ. Mỗi ca trong giao dịch cuộn lại.
 */
import fs from 'node:fs';
import type { YThucTestKit } from './yThuc.tests.ts';

export async function runPrDot50aTests(t: YThucTestKit) {
  const { check, checkAsync, assert, conn, P, TODAY, addDays, classId } = t as any;
  const { xoaNho }: any = await import('../platform/nguCanhRequest.ts');
  const classes: any = await import('../classes/classes.ts');
  const keHoach: any = await import('../keHoach/keHoachTest.ts');
  const diemTheoLuot: any = await import('../cham/diemTheoLuot.ts');
  const mywork: any = await import('../worklist/mywork.ts');
  const profile: any = await import('../students/profile.ts');
  console.log('\nĐỢT 50a — chương trình không có Test, môn tự đặt');

  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const one = (sql: string, ...a: unknown[]) => all(sql, ...a)[0];

  /* ---------------------------------------------------------------- 50a-0 · mốc so
   * `PISA_MOC_50A0=<tệp>`: tệp chưa có → ghi bản chuẩn (chạy ở mã TRƯỚC khi sửa); có rồi → so từng byte. Không đặt biến: chỉ soi lớp cũ không
   * dính chữ của lớp không có Test. Trường mới `khongCoTest` được bỏ khi so. */
  check('50a-0 · lớp cũ (BE, PET, FOU, FT) đọc ra khác 0 byte so với trước Đợt 50a', () => {
    const doc = (): Record<string, unknown> => {
      const ra: Record<string, unknown> = {};
      for (const code of ['MB BE 08', 'MB PET 01', 'MB FOU 12', 'MB FT 101']) {
        const id = classId(code);
        ra[`${code} overview`] = classes.classOverview(P.admin, id);
        ra[`${code} roster`] = classes.classRoster(P.admin, id);
        ra[`${code} lưới`] = code === 'MB FT 101' ? keHoach.luoiFT(P.mbManager, id, TODAY) : keHoach.luoiThuong(P.mbManager, id, TODAY);
        const ds = diemTheoLuot.danhSachLuot(P.admin, id, TODAY);
        ra[`${code} lượt`] = ds;
        for (const l of ds.luot) ra[`${code} bảng ${l.ma}`] = diemTheoLuot.bangTheoLuot(P.admin, id, l.ma, TODAY);
        const sid = one(`SELECT student_id AS id FROM enrollments WHERE class_id = ? AND status = 'active' ORDER BY student_id LIMIT 1`, id)?.id;   // MB PET 01 của bộ thử chưa có HV
        if (sid) ra[`${code} hồ sơ`] = profile.studentProfile(P.admin, sid);
      }
      for (const [ten, p] of [['Head', P.mbManager], ['Admin', P.admin]] as const) ra[`/my-work ${ten}`] = mywork.myWork(p, { nguoi: 'tat-ca' });
      return ra;
    };
    xoaNho();
    const moi = Object.fromEntries(Object.entries(doc()).map(([k, v]) => [k, JSON.stringify(v, (kk, vv) => (kk === 'khongCoTest' ? undefined : vv))
      .replace(/\d{4}-\d\d-\d\dT[\d:.]+Z/g, '<giờ>')]));
    for (const [k, v] of Object.entries(moi)) assert(!/chi-diem|Test mới/.test(v), `${k}: dính chữ của lớp không có Test`);
    const tep = process.env.PISA_MOC_50A0;
    if (!tep) return;
    if (!fs.existsSync(tep)) { fs.writeFileSync(tep, JSON.stringify(moi)); console.log(`    (đã ghi mốc 50a-0: ${Object.keys(moi).length} phần)`); return; }
    const cu = JSON.parse(fs.readFileSync(tep, 'utf8')) as Record<string, string>;
    const lech = [...new Set([...Object.keys(cu), ...Object.keys(moi)])].filter((k) => cu[k] !== moi[k]);
    assert(!lech.length, lech.map((k) => {
      const [a, b] = [cu[k] ?? '', moi[k] ?? '']; let i = 0; while (i < a.length && a[i] === b[i]) i++;
      return `${k}: …${a.slice(Math.max(0, i - 40), i + 60)} → …${b.slice(Math.max(0, i - 40), i + 60)}`;
    }).join('\n      '));
  });
}
