/**
 * PHÉP KIỂM ĐỢT 32b (N459, N463 ③ — chủ SP 25/12): người viết Báo cáo PH theo cột, theo HV. Mỗi ca ghi trong một giao dịch rồi cuộn lại (`thu`).
 */
import type { YThucTestKit } from './yThuc.tests.ts';

export async function runPrDot32bTests(t: YThucTestKit) {
  const { check, assert } = t as any;
  console.log('\nĐợt 32b · người viết Báo cáo PH theo cột, theo HV');
  const dm: any = await import('../../../shared/domain/index.ts');

  // ---------------------------------------------------------------- 1 · luật một ô
  check('D32b-1 · Luật một ô: đổi riêng HV → đổi của cột → theo luật; phần khác và HV khác không động', () => {
    const A = { id: 1, ten: 'A' }, B = { id: 2, ten: 'B' }, C = { id: 3, ten: 'C' }, D = { id: 4, ten: 'D' };
    const luat = new Map([['L', [A, B]], ['W2', [A]]]);
    const ai = (doi: unknown[], phan: string, hv: number | null) => dm.nguoiVietO(luat, doi, phan, hv).map((x: any) => x.id).join();
    const cot = { ...C, phan: 'L', hv: null }, rieng = { ...D, phan: 'L', hv: 7 };
    assert(ai([], 'L', null) === '1,2' && ai([], 'L', 7) === '1,2', 'chưa đổi: hai GV cùng cột như luật');
    assert(ai([cot], 'L', null) === '3' && ai([cot], 'L', 7) === '3' && ai([cot], 'W2', 7) === '1', 'đổi cột L: một người giữ cả cột, W2 không đổi');
    assert(ai([rieng], 'L', 7) === '4' && ai([rieng], 'L', 8) === '1,2' && ai([rieng], 'L', null) === '1,2', 'đổi riêng HV 7: cột không đổi');
    assert(ai([cot, rieng], 'L', 7) === '4' && ai([rieng, cot], 'L', 8) === '3', 'có cả hai mức: riêng thắng cột, không theo thứ tự dòng');
    assert(ai([{ ...D, phan: 'chung', hv: null }], 'chung', 7) === '4' && ai([], 'chung', 7) === '', 'phần luật không có ai: vẫn giao được');
  });
}
