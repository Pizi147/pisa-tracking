/**
 * PHÉP KIỂM HV-LOP-VIEC (PANEL-V10 khung `#hvl`): Học viên & Lớp — cột Việc 300 px mép phải, tối đa 2 nút việc một dòng + "+n việc" mở panel một em,
 * điểm mini ✓ / ✗ (đạt / không đạt, không nền đỏ ô). Thành phần web không chạy được ở đây → quét nguồn + hàm thuần `chuMiniKn`.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { YThucTestKit } from './yThuc.tests.ts';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
const doc = (f: string) => fs.readFileSync(path.join(REPO, f), 'utf8').replace(/\r\n/g, '\n');
const than = (src: string, mo: string) => {
  const i = src.indexOf(mo);
  if (i < 0) return '';
  const het = src.indexOf('\n}\n', i);
  return src.slice(i, het < 0 ? undefined : het);
};

export async function runPrHvLopViecTests(t: YThucTestKit) {
  const { check, assert } = t;
  console.log('\nHV-LOP-VIEC · Danh sách học sinh: cột Việc hẹp mép phải');
  const d: any = await import('../../../shared/domain/index.ts');
  const ds = doc('web/src/modules/students/DanhSachHvLop.tsx');
  const trang = doc('web/src/modules/students/StudentsPage.tsx');

  /* N186 (chủ SP 10/12): hàng lớp không còn nút "Case · n / Ý thức · n" (chỉ mở việc đầu); việc của lớp ở cột Công việc của hồ sơ lớp (đợt 41c).
     N185: khối đầu panel việc cùng một kiểu — panel hộp 720 dùng lưới như Công việc; thân 560–639 giữ ô trạng thái bên trái. */
  check('N185 + N186 · hàng lớp không chip việc · khối đầu panel việc một kiểu theo bề rộng panel', () => {
    const dau = than(trang, 'function DauLop');
    assert(dau && !/NutChipViec|onChip/.test(dau) && !/chipViecLop/.test(trang), 'hàng lớp còn chip việc');
    assert(/<CotViecLop /.test(doc('web/src/modules/classes/ClassOverviewPage.tsx')), 'hồ sơ lớp phải có cột Công việc (đợt 41c thay dải chip)');
    const css = doc('web/src/index.css');
    assert(!css.includes('@container pn (max-width: 719px)'), 'panel 720 lại xếp dọc');
    const giua = /@container pn \(max-width: 639px\) \{([\s\S]*?)\n  \}/.exec(css)?.[1] ?? '';
    assert(/\.kgv\.co-ht \{ grid-template-columns: max-content minmax\(0, 1fr\); \}/.test(giua) && /\.kgv-ht \{ grid-row: 1 \/ span 3; \}/.test(giua), 'panel 560–639: ô trạng thái phải ở bên trái');
  });

  /* N438 (mockup v71): đang xem thì không khung, đang điền thì có. Cột Hạn đứng một chỗ ở mọi việc. */
  check('N438 · khối đầu panel việc: ô bấm không viền, cột Hạn 256 px từ 640, việc nháp giữ khung', () => {
    const css = doc('web/src/index.css');
    const rong = [...css.matchAll(/@container pn \(min-width: 640px\) \{([\s\S]*?)\n  \}/g)].map((x) => x[1]).join('\n');
    assert(rong.includes('.kgv:not(.vt-kgv) { grid-template-columns: minmax(0, 1fr) 256px; }') && rong.includes('.kgv.co-ht { grid-template-columns: max-content minmax(max-content, 1fr) minmax(0, 256px); }'), 'cột Hạn phải 256 px');
    assert(!/@container pn \(min-width: 640px\) and \(max-width: (?:7[2-9]|[89]\d)\dpx\) \{[^@]*?\.kgv[^{]*\{[^}]*grid-template-columns/.test(css), 'còn luật đổi cột Hạn theo bề rộng panel');
    assert(/\n  \.kgv:not\(\.vt-kgv\) :is\(button\.o-bam, \.sd, \.cvA-pt-bam, \.nut-khan\) \{[^}]*border: 0;/.test(css), 'ô bấm trong khối đầu còn viền');
    assert(/\n\.o-bam \{[^}]*border: 1px solid var\(--line-strong\)/.test(css) && !/\.vt-kgv \.o-bam \{[^}]*border: 0/.test(css), 'việc nháp (và ô bấm chỗ khác) phải còn viền');
  });

  /* Đợt 40c-1 (N493, N497, khung v75) thay U04: mọi cột có bề ngang ít nhất, phần dư chia đều; tổng vừa 1280 khi cột lọc đang mở (1040). */
  check('40c1 · COT_HV: Việc của bạn ngay trước ⋯ (cột cuối), rộng nhất; tổng bề ngang ít nhất ≤ 1040 (vừa 1280)', () => {
    const m = /const COT_HV: CotBang\[\] = \[([\s\S]*?)\n\];/.exec(ds);
    assert(m, 'thiếu COT_HV');
    const keys = [...m![1].matchAll(/key: '(\w+)'/g)].map((x) => x[1]);
    assert(keys.at(-1) === 'nut' && keys.at(-2) === 'viec', `thứ tự cột ${keys.join(',')}`);
    const rong = [...m![1].matchAll(/rong: (\d+)/g)].map((x) => Number(x[1]));
    assert(rong.length === keys.length && Math.max(...rong) === rong[keys.indexOf('viec')], 'cột nào cũng có bề ngang ít nhất, Việc rộng nhất');
    assert(rong.reduce((a, b) => a + b, 0) <= 1040, `tổng ${rong} > 1040`);
  });

  /* Đợt 40c-1 (N493, khung v75) thay GD-13a: chip việc gấp nhất ghi TÊN việc, việc thứ hai trở đi gộp "+n" mở menu; dải dưới dòng vẫn liệt kê từng việc. */
  check('40c1 · OViecCan: chip việc gấp nhất mở tại chỗ, panel đi hết việc của HV; "+n" là menu các việc còn lại', () => {
    const o = than(ds, 'export function OViecCan');
    assert(o.length > 150, 'thiếu OViecCan');
    assert(o.includes('<ChipViec') && /onMo\(hien\[0\]\.it, ds\)/.test(o) && /<MenuDong/.test(o) && /onMo\(x\.it, ds\)/.test(o), 'chip mở việc đầu, "+n" mở từng việc còn lại');
    assert(!o.includes("'+{n} việc'") && !o.includes("'Xem thêm {n}'"), 'còn "+n việc" / Xem thêm');
    assert((ds.match(/key: 'viec', nhan: t\('Việc của bạn'\)/g) ?? []).length === 2 && !/t\('Việc (tiếp|cần làm)'\), kieu/.test(ds), 'một tên cột "Việc của bạn" ở Tất cả + Đang SOS');
    assert(!/function HanViec/.test(ds), 'bỏ HanViec');
  });

  check('U04-5 · cột Việc chỉ việc của tôi (mọi vai) — cùng nguồn /my-work, không ?nguoi=tat-ca', () => {
    assert(/if \(!it\.mine\) continue;/.test(trang) && !/nguoi=tat-ca/.test(trang), 'chỉ việc mine');
  });

  check('H1 · chuMiniKn: ✗ khi dưới kỳ vọng, ✓ khi đạt, — khi chưa có; KCK dưới không ✗', () => {
    assert(d.chuMiniKn(5.0, 6.0) === '✗ 5.0', String(d.chuMiniKn(5.0, 6.0)));
    assert(d.chuMiniKn(6.5, 6.5) === '✓ 6.5', String(d.chuMiniKn(6.5, 6.5)));
    assert(d.chuMiniKn(7.0, 6.5) === '✓ 7.0', 'vượt = đạt');
    assert(d.chuMiniKn(null, 6.0) === '–', 'null');
    assert(d.chuMiniKn(6.0, null) === '6.0', 'không kỳ vọng → không ký hiệu');
    assert(d.chuMiniKn(5.0, 6.0, true) === '5.0', 'KCK dưới kỳ vọng không tô / không ✗');
  });

  check('H1 · "+n việc" không mất việc ngoài Case: PanelMotEm có khối "Việc khác" từ việc trang đã nạp, làm tại chỗ (PanelViec thay nội dung, ← tên HV)', () => {
    const pm = doc('web/src/modules/students/PanelMotEm.tsx');
    assert(pm.includes("t('Việc khác')") && /viecTrang \?\?/.test(pm), 'thiếu khối Việc khác dùng viecTrang');
    assert(/!\(x\.caseId && VIEC_CUA_NHOM\[x\.group\]\)/.test(pm), 'Việc khác phải gồm mọi việc ngoài khối Case');
    assert(/<QuayLaiPanel\.Provider value=\{\{ nhan: ten/.test(pm) && pm.includes('<PanelViec it={viecKhacMo}'), 'PanelViec thay nội dung + ← tên HV');
    assert(/lamTaiCho\(v\)[\s\S]{0,500}to=\{v\.href\}/.test(pm), 'việc không làm tại chỗ → link trang của việc');
    assert(/viecTrang=\{viecHien\.get\(panelEm\.id\)/.test(trang), 'StudentsPage truyền việc đã nạp (0 câu thêm)');
    const kp = doc('web/src/ui/KhungPanel.tsx');
    assert(/quayLaiRieng \?\? quayLaiNgoai/.test(kp) && /<QuayLaiPanel\.Provider value=\{null\}>/.test(kp), 'KhungPanel: ← từ nơi mở chỉ cho panel ngoài cùng');
  });

  check('H1 · dải mở hàng Lịch thi: ô kỹ năng ✓ / ✗ qua datKv, HV KCK dưới kỳ vọng không ✗ (truyền kck)', () => {
    const hang = doc('web/src/modules/students/HangLichThi.tsx');
    const mo = than(hang, 'export function VungMo');   // Đợt 40c-2: bảng điểm trong vùng mở thay lưới ô `OKn`
    assert((mo.match(/datKv\([^()]*(\[[^\]]*\])?[^()]*, kv, r\.kck\)/g) ?? []).length >= 2, 'VungMo thiếu datKv(…, kv, r.kck) ở ô Overall / kỹ năng');
    assert(!hang.includes('bg-bad-bg'), 'còn nền đỏ ô');
  });

  check('N493 · Tất cả / Fast Track / Lớp thường: luôn một mục chọn, mặc định Tất cả, URL khung + nhớ phiên', () => {
    const sp = doc('web/src/modules/students/StudentsPage.tsx');
    assert(/const khung = coHaiKhung \? khungMuon \?\? 'tat-ca' : 'tat-ca';/.test(sp), 'mặc định Tất cả');
    assert(/aria-pressed=\{khung === k\} onClick=\{\(\) => \{ if \(khung !== k\)/.test(sp), 'bấm mục đang chọn không bỏ chọn (không còn "cả hai")');
    assert(/laKhung\(khungUrl\) \? khungUrl : docKhungDaNho\(\)/.test(sp) && sp.includes('sessionStorage.setItem(KHOA_KHUNG'), 'URL khung trước, rồi lần chọn trong phiên');
  });

  check('H1 · OMtGan: Overall ODiem', () => {
    assert(/<ODiem so=\{chuSo\(m\.ovr\)\}[^>]*nhan="Overall"/.test(ds), 'OMtGan Overall chưa ODiem');
  });
}
