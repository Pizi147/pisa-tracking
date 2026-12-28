/**
 * PHÉP KIỂM CV-5c (mockup v30 d26, PTA duyệt): Bổ sung hồ sơ — form Sửa thông tin có chế độ `tiep.chiThieu` (HV trái, chỉ ô còn thiếu, ô khác gập
 * "Thông tin khác"). Hồ sơ HV (không truyền `chiThieu`) phải Y HỆT trước: không ô nào bị ẩn / đổi chỗ, cùng tiêu đề, cùng chân.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { YThucTestKit } from './yThuc.tests.ts';

export async function runPrBoSungHoSoTests(t: YThucTestKit) {
  const { check, assert } = t as any;
  const doc = (p: string) => readFileSync(join(process.cwd(), p), 'utf8').replace(/\r\n/g, '\n');
  console.log('\nBổ sung hồ sơ (CV-5c d26)');

  check('BS-1 · không chiThieu → `an` luôn false (thieuLucMo rỗng), form đầy đủ giữ thứ tự ô và đường cũ', () => {
    const s = doc('web/src/modules/students/StudentManagePanel.tsx');
    assert(/const ct = tiep\?\.chiThieu \?\? null;/.test(s) && /useState<string\[\]>\(\(\) => !ct \? \[\] :/.test(s), 'thieuLucMo rỗng khi không chiThieu');
    assert(/const an = \(k: string\) => \(chiO \?\? thieuLucMo\)\.includes\(k\);/.test(s) && /const chiO = quyen\.chiO \?\? null;/.test(s), 'an chỉ đọc thieuLucMo (N287: người được giao — đọc chiO máy chủ trả)');
    /* Form thường: tiêu đề + quy chế + chân như cũ, thân = phanDay. */
    assert(/<KhungPanel hd="sua-thong-tin" tieuDe=\{tiep && tiep\.tong > 1 \? [^\n]*hocVien=\{studentName\} lop=\{lop\} onDong=\{onClose\}\n\s*\/\*[^\n]*\*\/\n\s*quyChe=\{tiep \? quyCheBoSungHoSo\(\) : null\}\n\s*chan=\{chanForm\}>\n\s*\{phanDay\}\n\s*\{hop\}\n\s*<\/KhungPanel>/.test(s), 'return thường giữ nguyên');
    const than = s.slice(s.indexOf('const phanDay = ('), s.indexOf('if (ct) {'));
    const thuTu = ["<Khoi tieuDe={t('Học viên')}>", "nhan={t('Họ tên')}", "{!an('ngay-sinh') && oNgaySinh}", "{!an('email') && oEmail}", "nhan={t('TVV')}", "nhan={t('Ghi chú')}",
      "<Khoi tieuDe={t('Liên hệ')}>", "<Khoi tieuDe={t('Lộ trình đang học')}", "{!an('tuan') && oTuan}", "nhan={t('Dự kiến thi')}", "{!an('target') && oTarget}", "{coMon && (", '{coDauVao && ('];
    let i = 0;
    for (const x of thuTu) { const j = than.indexOf(x, i); assert(j >= 0, `phanDay thiếu / sai thứ tự: ${x}`); i = j; }
    /* Bốn ô dùng chung có đủ nội dung cũ (con trỏ, kiểm lỗi, lý do đổi Target, đề xuất). */
    for (const x of ["id={lf.oId('ngay-sinh')}", "{...lf.o(loi, 'email')}", "id={lf.oId('tuan')}", "{...lf.o(loi, 'target')}", "{...lf.o(loi, 'ly-do-target')}", '{targetDeXuat && onDeXuatSua && (']) {
      assert(s.includes(x), `ô dùng chung thiếu ${x}`);
    }
    /* Lưu: một hàm `luu` cho cả hai chế độ (không đường lưu riêng). */
    assert((s.match(/chan=\{chanForm\}/g) ?? []).length === 2 && /onClick=\{luu\} disabled=\{busy\}/.test(s), 'chân + lưu dùng chung');
  });

  check('BS-2 · chỉ Bổ sung hồ sơ (PanelViec) truyền chiThieu; danh sách HV lấy emBoSung (không request thêm)', () => {
    const pv = doc('web/src/modules/congViec/PanelViec.tsx');
    assert(/chiThieu: \{ tieuDe: t\('Bổ sung hồ sơ · \{n\} HV'/.test(pv), 'PanelBoSungHoSo truyền chiThieu');
    assert(/thieu=\{\(id\) => it\.emBoSung\?\.find\(\(e\) => e\.id === id\)\?\.thieu \?\? ''\}/.test(pv), 'trường thiếu từ emBoSung');
    for (const f of ['web/src/modules/students/StudentsPage.tsx', 'web/src/modules/students/PanelMotEm.tsx', 'web/src/modules/classes/thaoTacDongHocVien.tsx']) {
      assert(!doc(f).includes('chiThieu'), `${f} không bật chiThieu`);
    }
  });
}
