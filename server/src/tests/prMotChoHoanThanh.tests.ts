/**
 * PHÉP KIỂM N116 (chủ SP duyệt mockup v31): thân Case MỘT chỗ Hoàn thành Case — form Kết quả cuối / Kết thúc PA có ô "Lưu xong thì hoàn thành Case";
 * khi ô đó đang hiện thì Kết luận KHÔNG có nút Hoàn thành Case thứ hai (chỉ chữ "Hoàn thành khi lưu Kết quả cuối"); "Không cần theo dõi…" giữ.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { YThucTestKit } from './yThuc.tests.ts';

export async function runPrMotChoHoanThanhTests(t: YThucTestKit) {
  const { check, assert } = t as any;
  const doc = (p: string) => readFileSync(join(process.cwd(), p), 'utf8').replace(/\r\n/g, '\n');
  console.log('\nN116 · một chỗ Hoàn thành Case');
  check('N116-1 · ô tick hai form đổi tên; Ghi kết quả báo `onCoOHt` khi ô hiện; Kết luận thay nút bằng chữ khi ô mở, giữ Không cần theo dõi', () => {
    const cn = doc('web/src/modules/cases/CapNhatTuan.tsx'), cp = doc('web/src/modules/cases/CasePanel.tsx');
    assert(!/\{t\('Hoàn thành Case'\)\}\n\s*<\/label>/.test(cn + cp), 'không còn ô tick tên "Hoàn thành Case"');
    assert((cn + cp).split("{t('Lưu xong thì hoàn thành Case')}").length === 3, 'hai ô tick (Kết quả cuối, Kết thúc PA) đổi tên');
    assert(/const coOHt = !!hoanThanhCase && ketThucPa;\n\s*useEffect\(\(\) => \{ onCoOHt\?\.\(coOHt\); \}/.test(cn), 'GhiKetQuaPanel báo ô hiện');
    assert(/const oHtMo = \(data\.interventions \?\? \[\]\)\.some\(\(iv: any\) => \(form\[iv\.id\] === 'ket-thuc' && paCuoiHoanThanh\(data, iv\.id\)\) \|\| \(\(form\[iv\.id\] === 'ghi' \|\| form\[iv\.id\] === 'ket-thuc-mt'\) && !!oHtGhi\[iv\.id\]\)\);/.test(cp), 'oHtMo theo form đang mở');
    /* Rà #2542 (mockup d5): ô tick trong form cuối là MỘT chỗ — Kết luận không nút thứ hai, cũng không lặp câu. */
    assert(/\{oHtMo \? null : lyNgan \?/.test(cp), 'Kết luận: không nút, không câu lặp khi ô tick đang hiện');
    assert(cp.includes("{t('Không cần theo dõi…')}"), 'giữ Không cần theo dõi');
  });
}
