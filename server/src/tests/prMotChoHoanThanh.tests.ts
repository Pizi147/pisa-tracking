/**
 * PHÉP KIỂM N116 (chủ SP duyệt mockup v31), Đợt 39b (N494, khung v75): thân Case MỘT chỗ kết thúc Case — form Kết quả cuối đang mở có Kết thúc Case · Tiếp tục
 * theo dõi thì Kết luận KHÔNG có nút Hoàn thành Case thứ hai (chỉ chữ "Chọn ở kết quả cuối"); "Không cần theo dõi…" giữ.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { YThucTestKit } from './yThuc.tests.ts';

export async function runPrMotChoHoanThanhTests(t: YThucTestKit) {
  const { check, assert } = t as any;
  const doc = (p: string) => readFileSync(join(process.cwd(), p), 'utf8').replace(/\r\n/g, '\n');
  console.log('\nN116 · một chỗ Hoàn thành Case');
  check('N116-1 · form Kết quả cuối đang mở: Kết luận thay nút bằng chữ, giữ Không cần theo dõi; không còn ô tick hoàn thành Case', () => {
    const cn = doc('web/src/modules/cases/CapNhatTuan.tsx'), cp = doc('web/src/modules/cases/CasePanel.tsx');
    assert(!/thì hoàn thành Case|onCoOHt|oHtMo/.test(cn + cp), 'còn ô tick');
    assert(/const chonOCuoi = \(data\.interventions \?\? \[\]\)\.some\(\(iv: any\) => form\[iv\.id\] === 'ghi' && iv\.lanCuoi && iv\.kind !== 'bo_tro_mien_phi' && !iv\.gvCuCuoi && paCuoiHoanThanh\(data, iv\.id\)\);/.test(cp), 'cùng điều kiện với hai nút trong form');
    assert(/\{chonOCuoi \? <span [^>]+>\{t\('Chọn ở kết quả cuối'\)\}<\/span> : lyNgan \?/.test(cp), 'Kết luận: chữ thay nút');
    assert(cp.includes("{t('Không cần theo dõi…')}"), 'giữ Không cần theo dõi');
  });
}
