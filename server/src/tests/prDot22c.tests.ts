/**
 * PHÉP KIỂM Đợt 22 · phần 22c (`docs/superpowers/specs/2026-12-24-loi-co-san/ke-hoach.md`): Việc 9 hộp GV chấm.
 */
import fs from 'node:fs';
import path from 'node:path';

export async function runPrDot22cTests(t: { check: any; assert: any }) {
  const { check, assert } = t;
  const doc = (f: string) => fs.readFileSync(path.join(process.cwd(), f), 'utf8');
  console.log('\nĐỢT 22c — hộp GV chấm');

  check('22C-9 · GV chấm Speaking: hộp nhỏ neo dưới nút, mở là gõ được ngay, chọn xong lưu và đóng; không panel chồng panel', () => {
    const s = doc('web/src/modules/cham/GvCham.tsx');
    const hop = s.slice(s.indexOf('<HopNeo'), s.indexOf('</HopNeo>'));
    assert(hop.includes('neo={neo}') && hop.includes('onNgoai={() => setMo(false)}'), 'hộp neo vào nút, bấm ra ngoài / Esc thì đóng');
    assert(/<ChonNguoi value=\{null\} onChange=\{\(v\) => \{ onChange\(v\); setMo\(false\); \}\}[^>]*nhom="gv_speaking"[^>]*choNgoai[^>]*tuMo/.test(hop), 'chọn là lưu rồi đóng; danh sách mở sẵn');
    assert(!s.includes('KhungPanel') && !/from '..\/..\/ui\/Drawer/.test(s), 'không còn panel');
    assert((s.match(/ref=\{neo\}/g) ?? []).length >= 1 && s.includes('aria-expanded={mo}'), 'nút có neo + báo đang mở');
  });
}
