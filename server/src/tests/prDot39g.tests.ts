/**
 * PHÉP KIỂM ĐỢT 39g (N506 ý 1, 2 · `DESIGN.md` T6, T7): trỏ vào chữ và nút mở rộng. Thành phần web không chạy được ở đây → đọc mã nguồn.
 * `CHO_39A2_39B2`: tệp phiên 39a-1, 39b-1 đang sửa cùng lúc, 39g chỉ chạm qua CSS chung. 39a-2, 39b-2 sửa xong tệp nào thì gỡ tệp đó khỏi danh sách.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { YThucTestKit } from './yThuc.tests.ts';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
const doc = (f: string) => fs.readFileSync(path.join(REPO, f), 'utf8').replace(/\r\n/g, '\n');
const boChuThich = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, (c) => c.replace(/[^\n]/g, ''));   // giữ số dòng
const CHO_39A2_39B2 = /modules\/(congViec\/|classes\/(ClassOverviewPage|ThanhVienLop)|yThuc\/(ClassYThucCard|CaseSosControls)|students\/DanhSachHvLop|cases\/(CapNhatTuan|CasePanel|FormPa|TaiCho|QuickReport)|fasttrack\/(HopNhapDiemHop|NhanXet)|duyet\/TheYeuCau)/;

export async function runPrDot39gTests(t: YThucTestKit) {
  const { check, assert } = t;
  console.log('\nĐỢT 39g · T6 gạch chân hay khung · T7 nút mở rộng');
  const tep = (fs.readdirSync(path.join(REPO, 'web/src'), { recursive: true }) as string[]).map((f) => `web/src/${f.replace(/\\/g, '/')}`).filter((f) => f.endsWith('.tsx'));
  const css = boChuThich(doc('web/src/index.css'));
  /** Mọi luật CSS: [bộ chọn, thân]; khối lồng trong @media, @layer vẫn ra đúng luật trong cùng. */
  const luat = [...css.matchAll(/([^{};]+)\{([^{}]*)\}/g)].map((m) => [m[1].trim(), m[2]] as const);

  check('D39g-1 · CSS: đứng yên không gạch chân, không gạch chấm; gạch chỉ ở luật :hover', () => {
    const loi = luat.filter(([bo, than]) => /text-decoration(-line)?:[^;]*underline/.test(than) && !/:hover/.test(bo)).map(([bo]) => bo);
    assert(!loi.length, `còn gạch chân lúc đứng yên: ${loi.join(' | ')}`);
  });

  check('D39g-2 · TSX: không lớp `underline` lúc đứng yên; `hover:underline` chỉ còn ở tệp chờ 39a-2, 39b-2', () => {
    const loi: string[] = [];
    for (const f of tep) {
      if (f.endsWith('ui/ChuDinhDang.tsx')) continue;   // nút Gạch chân của ô soạn: chữ người dùng tự gạch
      boChuThich(doc(f)).split('\n').forEach((dong, i) => {
        const cho = CHO_39A2_39B2.test(f) || f.endsWith('MockDetailPage.tsx');   // 39b-1 cũng sửa tệp này: 39g chỉ đụng hàm MuiMoDong
        if (/(?<![\w:-])!?underline(?![\w-])/.test(dong) && !cho) loi.push(`${f}:${i + 1} underline`);
        if (/hover:!?underline/.test(dong) && !cho) loi.push(`${f}:${i + 1} hover:underline`);
      });
    }
    assert(!loi.length, `${loi.length} chỗ: ${loi.slice(0, 8).join(' · ')}`);
  });

  check('D39g-3 · T6 một chỗ, ngoài @layer: link gạch chân 1 px cách chữ 3 px; tại chỗ là khung vẽ bằng bóng (không đẩy chữ), không gạch', () => {
    const khoi = css.slice(css.lastIndexOf('@layer'));
    const di = luat.find(([bo]) => /\.di-trang/.test(bo) && /:hover/.test(bo)), cho = luat.find(([bo]) => /\.tai-cho/.test(bo) && /:hover/.test(bo));
    assert(di && /underline/.test(di[1]) && /1px/.test(di[1]) && /text-underline-offset: 3px/.test(di[1]) && !/background|box-shadow/.test(di[1]), `luật đi trang: ${di?.join(' → ')}`);
    assert(cho && /text-decoration-line: none/.test(cho[1]) && /background-color: var\(--accent-soft\)/.test(cho[1]) && /box-shadow:/.test(cho[1]) && !/padding|margin|(^|[^-])border:/.test(cho[1]), `luật tại chỗ: ${cho?.join(' → ')}`);
    assert(/\.di-trang/.test(khoi) && /\.tai-cho/.test(khoi), 'hai luật phải đứng sau mọi @layer');
  });

  check('D39g-4 · T7: `--nut-noi` khai ở cả tối và sáng; ba trạng thái; giảm chuyển động thì không xoay', () => {
    assert((css.match(/--nut-noi:/g) ?? []).length === 2 && (css.match(/--nut-noi-vien:/g) ?? []).length === 2 && (css.match(/--nut-noi-bong:/g) ?? []).length === 2, 'token --nut-noi* phải có ở hai giao diện');
    const cua = (re: RegExp) => luat.filter(([bo]) => re.test(bo)).map(([, th]) => th).join(';');
    assert(/width: 26px/.test(cua(/^\.mui-mo,/)) && /var\(--nut-noi\)/.test(cua(/^\.mui-mo,/)) && /var\(--nut-noi-bong\)/.test(cua(/^\.mui-mo,/)), 'đứng yên: 26 px, nền nổi, bóng');
    assert(/width: 22px/.test(cua(/^\.mui-mo\.nho,/)), 'hàng thấp: 22 px');
    assert(/var\(--accent\)/.test(cua(/\.mui-mo:hover/)) && /box-shadow: none/.test(cua(/\.mui-mo:active/)) && /var\(--accent-soft\)/.test(cua(/\.mui-mo\[data-mo\]/)), 'trỏ, bấm, đang mở');
    assert(/prefers-reduced-motion: reduce\) \{\s*\.mui-mo, \.mui-mo > svg \{ transition: none; \}/.test(css), 'giảm chuyển động: mũi đổi chiều ngay, không xoay');
  });

  check('D39g-5 · T7 một thành phần: mũi tên mở vẽ ở `ui/HangNhom.tsx`; SkillBoard, NhanViPham, MockDetailPage, IntakePanel không còn bản riêng', () => {
    const hn = doc('web/src/ui/HangNhom.tsx');
    assert(/noi \? <span aria-hidden className=\{`mui-mo/.test(hn) && /className=\{`mui-mo /.test(hn), 'MuiChev noi / MuiTenMo dùng lớp .mui-mo');
    const ve = tep.filter((f) => f !== 'web/src/ui/HangNhom.tsx' && /className=[^>]*\bmui-mo\b/.test(boChuThich(doc(f))));
    assert(!ve.length, `tự vẽ .mui-mo ngoài HangNhom: ${ve.join(', ')}`);
    for (const [f, ten] of [['cases/SkillBoard', 'MuiTen'], ['yThuc/NhanViPham', 'MuiTenGap'], ['fasttrack/MockDetailPage', 'MuiMoDong']] as const) {
      const s = doc(`web/src/modules/${f}.tsx`);
      assert(new RegExp(`export const ${ten} = \\(\\{ mo \\}: \\{ mo: boolean \\}\\) => <MuiChev noi`).test(s), `${f}: ${ten} phải gọi MuiChev noi`);
    }
    assert(!/function MuiTen\b/.test(doc('web/src/modules/students/IntakePanel.tsx')), 'IntakePanel còn MuiTen riêng');
  });

  check('D39g-6 · mũi mở nội dung bên dưới không còn ký tự ▾ ▴ › xoay hay svg xoay tự vẽ (ngoài tệp chờ)', () => {
    const loi: string[] = [];
    for (const f of tep) {
      if (CHO_39A2_39B2.test(f) || f === 'web/src/ui/HangNhom.tsx' || f === 'web/src/ui/BieuTuong.tsx') continue;   // IconGap: mũi của ô chọn, bộ lọc
      const s = boChuThich(doc(f));
      if (/\? '▴' : '▾'/.test(s)) loi.push(`${f}: ▴ ▾`);
      if (/<span aria-hidden className=[^>]*rotate-90[^>]*>›/.test(s)) loi.push(`${f}: › xoay`);
      if (/<svg[^>]*(mo|m|khay|moNd) \? '(-?rotate|M3)/.test(s)) loi.push(`${f}: svg xoay`);
    }
    assert(!loi.length, loi.join(' · '));
  });
}
