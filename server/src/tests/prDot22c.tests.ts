/**
 * PHÉP KIỂM Đợt 22 · phần 22c (`docs/superpowers/specs/2026-12-24-loi-co-san/ke-hoach.md`): Việc 9 hộp GV chấm · Việc 11 hai bảng bị cắt mép phải.
 */
import fs from 'node:fs';
import path from 'node:path';

export async function runPrDot22cTests(t: { check: any; assert: any }) {
  const { check, assert } = t;
  const doc = (f: string) => fs.readFileSync(path.join(process.cwd(), f), 'utf8');
  console.log('\nĐỢT 22c — hộp GV chấm · bảng vừa khung');

  check('22C-9 · GV chấm Speaking: hộp nhỏ neo dưới nút, mở là gõ được ngay, chọn xong lưu và đóng; không panel chồng panel', () => {
    const s = doc('web/src/modules/cham/GvCham.tsx');
    const hop = s.slice(s.indexOf('<HopNeo'), s.indexOf('</HopNeo>'));
    assert(hop.includes('neo={neo}') && hop.includes('onNgoai={() => setMo(false)}'), 'hộp neo vào nút, bấm ra ngoài / Esc thì đóng');
    assert(/<ChonNguoi value=\{null\} onChange=\{\(v\) => \{ onChange\(v\); setMo\(false\); \}\}[^>]*nhom="gv_speaking"[^>]*choNgoai[^>]*tuMo/.test(hop), 'chọn là lưu rồi đóng; danh sách mở sẵn');
    assert(!s.includes('KhungPanel') && !/from '..\/..\/ui\/Drawer/.test(s), 'không còn panel');
    assert((s.match(/ref=\{neo\}/g) ?? []).length >= 1 && s.includes('aria-expanded={mo}'), 'nút có neo + báo đang mở');
  });

  check('22C-11a · Tổng kết lộ trình: ô Kết quả tự xuống dòng khi chật (chip SOS, dòng "Không đạt"), không đẩy bảng tràn khung', () => {
    const s = doc('web/src/modules/students/NganTongKet.tsx');
    const o = s.split('\n').find((x) => x.includes('<Nhan tone={nl.tone}>{nl.chu}</Nhan>{nl.phu')) ?? '';
    assert(o.includes('!whitespace-normal') && o.includes('O_CHIP_XUONG_DONG') && !o.includes('whitespace-nowrap'), 'chip và dòng phụ phải được xuống dòng: ' + o.trim());
  });

  check('22C-11b · Theo dõi Báo cáo PH: cột tên + sáu phần vừa panel 1280 (727 px)', () => {
    const s = doc('web/src/modules/congViec/PanelTheoDoiBc.tsx');
    const ten = Number(/key: 'ten'[^\n]*rong: (\d+)/.exec(s)?.[1]), phan = Number(/b\.phan\.map\(\(p\): CotBang[^\n]*rong: (\d+)/.exec(s)?.[1]);
    assert(ten + 6 * phan <= 727, `${ten} + 6 × ${phan} rộng hơn panel → cột cuối bị khuất`);
    assert(phan >= 90, `cột phần ${phan} px không đủ cho "✕ Chưa viết"`);
  });
}
