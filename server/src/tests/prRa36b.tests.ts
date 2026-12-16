/**
 * PHÉP KIỂM PR-36b (chủ SP 17/12, sau PR-36 chân panel một mẫu) — đọc nguồn web (hành vi giao diện, bấm thử ở mô tả PR):
 *  (a) việc tay mang Kết quả vào khối → chân có "Hoàn thành" · (b)(e) ô Kết quả tự lưu: không "Huỷ · Lưu", Esc = lưu, Hoàn thành ẩn "✓ Đã lưu · Hoàn tác" của ô
 *  (c) Mở lại dời hạn → "✓ Đã đổi hạn · Hoàn tác" tại ô Hạn · (f) Hoàn tác ở toast so bản danh sách mới nhất · (g) mặc định CX chốt lúc mở trang
 *  mục 12: chân không làm mờ "Lưu · việc tiếp ›"; panel có form hoàn thành riêng không thêm "Hoàn thành"; Xác nhận xử lý lô ở chân.
 *  (d) `mine` của việc đã xong mở theo khoá: prN251a-2.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const doc = (f: string) => readFileSync(join(process.cwd(), f), 'utf8');

export async function runPrRa36bTests(t: { check: (ten: string, f: () => void) => void; assert: (c: unknown, m: string) => void }) {
  const { check, assert } = t;
  console.log('\nPR-36b · chân panel tiếp');

  check('R36b-a · việc tay mang Kết quả vào khối (chân biết đã ghi → "Hoàn thành")', () => {
    assert(/ketQua: d\.ketQua \?\? null,\n?\s*\};/.test(doc('web/src/modules/worklist/MgmtTasksPage.tsx').replace(/\r/g, '')), 'khoiCua thiếu ketQua');
  });

  check('R36b-b/e · ô chữ tự lưu: không nút Huỷ / Lưu, Esc lưu (không mất chữ), xong thì bỏ Hoàn tác của ô', () => {
    const k = doc('web/src/modules/congViec/KhoiGiaoViec.tsx');
    const o = k.slice(k.indexOf('export function OChu('), k.indexOf('const VUA_GIAO'));
    assert(!/t\('Huỷ'\)/.test(o) && !/t\('Lưu'\)/.test(o), 'OChu còn nút Huỷ / Lưu');
    assert(/e\.key === 'Escape'\) \{ e\.preventDefault\(\); void ghi\(\); \}/.test(o), 'Esc chưa lưu');
    assert(/if \(xong\) setTt\(\(x\) => \(x\?\.k === 'da' \? null : x\)\)/.test(o), 'Hoàn thành chưa ẩn Hoàn tác của ô');
    assert(/<OChu key=\{moKq\} xong=\{!!g\.hoanThanh\?\.xong\}/.test(k), 'ô Kết quả của khối chưa nhận xong');
  });

  check('R36b-c · Mở lại dời hạn → DongHan "Đã đổi hạn · Hoàn tác" (trả hạn trước)', () => {
    const k = doc('web/src/modules/congViec/KhoiGiaoViec.tsx');
    assert(/if \(!xong && moi\.han !== g\.han\) setHanDoi/.test(k) && /doiNgoai=\{hanDoi\}/.test(k), 'khối chưa báo hạn vừa dời');
    const h = doc('web/src/ui/DongHan.tsx');
    assert(/vua\.doi \? t\('Đã đổi hạn'\) : t\('Đã lưu'\)/.test(h), 'DongHan chưa có "Đã đổi hạn"');
  });

  check('R36b-f/g · Công việc: Hoàn tác ở toast dùng bản danh sách mới nhất; mặc định CX chốt lúc mở trang', () => {
    const s = doc('web/src/modules/congViec/HoTroHocVienTab.tsx');
    assert(/setAnCho\(\(m\) => new Map\(m\)\.set\(it\.key, dataNay\.current\)\)/.test(s) && /const data = dataNay\.current;/.test(s), 'closure cũ còn so bản danh sách cũ');
    assert(/macDinhGhim\.current\?\.uid !== uid/.test(s) && /const macDinhCx = macDinhGhim\.current\?\.v \?\? 'toi'/.test(s), 'mặc định CX còn đổi giữa chừng');
  });

  check('R36b-12 · chân: "Lưu · việc tiếp ›" vẫn chính; Đã thực hiện / Khai bậc không thêm "Hoàn thành"; Xác nhận xử lý lô ở chân', () => {
    const kp = doc('web/src/ui/KhungPanel.tsx');
    assert(/endsWith\('›'\) && !x\.props\.children\.includes\(' · '\)/.test(kp), 'haNutPhu còn làm mờ nút Lưu · việc tiếp');
    assert(/!htChan\.xong && !chan\.htRieng \? haNutPhu/.test(kp) && /htChan\.coKq && !chan\.htRieng/.test(kp), 'KhungPanel chưa theo htRieng');
    for (const f of ['web/src/modules/yThuc/DaThucHienPanel.tsx', 'web/src/modules/yThuc/KhaiBacPanel.tsx']) assert(/htRieng: true/.test(doc(f)), `${f}: thiếu htRieng`);
    const lo = doc('web/src/modules/yThuc/LoYThucPanel.tsx');
    assert(!/v3: true/.test(lo) && /chinh: xongHet \? undefined : nutChinh/.test(lo) && !/max-sm:hidden">\{nutChinh\}/.test(lo), 'Xác nhận xử lý lô chưa ở chân');
  });
}
