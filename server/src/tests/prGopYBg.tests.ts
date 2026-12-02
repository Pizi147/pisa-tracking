/**
 * PHÉP KIỂM GOPY-BG (góp ý GV 03/12 "Bàn giao: một GV của lớp chưa nhập → GV còn lại thấy mình chưa xong"): N80 · N128 ② mỗi người một việc.
 * Mở từ việc "Bàn giao môn" (`mon`) mà người xem ghi được môn đó → bảng môn (✓ / thứ tự theo môn mình), kể cả Head / GVCN lớp khác kiêm dạy môn —
 * không rơi vào phiếu GVCN (✓ theo GVCN xác nhận, xếp theo đủ mọi môn).
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { YThucTestKit } from './yThuc.tests.ts';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..');

export async function runPrGopYBgTests(t: YThucTestKit) {
  const { check, assert } = t as any;
  console.log('\nGOPY-BG · Bàn giao môn: mỗi người một việc');
  check('GOPY-BG · việc "Bàn giao môn" của người ghi được môn → bảng môn, không phụ thuộc vai GVCN / QL', () => {
    const s = fs.readFileSync(path.join(ROOT, 'web/src/modules/classes/BanGiaoPanel.tsx'), 'utf8');
    const m = s.match(/const cheDoG = ([^;]+);/);
    assert(m, 'không thấy cheDoG');
    assert(/monViec\.length > 0 \|\|/.test(m![1]) && /const monViec = \(mon \?\? ''\)\.split\(','\)\.filter\(\(m\) => monToi\.includes\(m\)\)/.test(s),
      `mở kèm môn của mình phải ra bảng môn: ${m![1]}`);
  });
}
