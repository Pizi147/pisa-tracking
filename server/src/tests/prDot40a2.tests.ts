/**
 * Đợt 40a-2: ô nhập điểm lưới lớp thường và chân hộp chấm Fast Track. Tệp chạy trên DB riêng, mỗi ca trong giao dịch cuộn lại; phần web soi hàm thuần và nguồn.
 */
import type { YThucTestKit } from './yThuc.tests.ts';

export async function runPrDot40a2Tests(t: YThucTestKit) {
  const { check, assert } = t as any;
  const d: any = await import('../../../shared/domain/index.ts');
  console.log('\nĐỢT 40a-2 — ô nhập điểm, chân hộp chấm');

  // ---------------------------------------------------------------- Việc 8: luật nút tại ô
  check('D40a2-1 · nutTaiO: ô trống ghi vắng được → Vắng; không ghi được, có điểm, đang vắng → ⋯; vừa lưu thắng tất cả; không đứng ô → không nút', () => {
    const n = (o: object) => d.nutTaiO({ dungO: true, coDiem: false, coVang: false, ghiVangDuoc: true, vuaLuu: false, ...o });
    const ca: Array<[string, object, string | null]> = [
      ['ô trống ghi vắng được', {}, 'vang'],
      ['ô trống không ghi vắng được', { ghiVangDuoc: false }, 'ba-cham'],
      ['có điểm', { coDiem: true }, 'ba-cham'],
      ['đang vắng', { coVang: true }, 'ba-cham'],
      ['vừa lưu, đang đứng', { coDiem: true, vuaLuu: true }, 'da-luu'],
      ['vừa lưu, đã sang ô khác', { dungO: false, coDiem: true, vuaLuu: true }, 'da-luu'],
      ['không đứng ô', { dungO: false }, null],
      ['không đứng ô, có điểm', { dungO: false, coDiem: true }, null],
    ];
    for (const [ten, vao, ra] of ca) assert(n(vao) === ra, `${ten}: ${n(vao)}`);
  });
}
