/**
 * PHÉP KIỂM NEN-TYPO-MAU — thang chữ 12·13·14·15·17·22·28, 3 token kết quả, hệ trạng thái HTT (04 mục 2, 5, 12, 19).
 * Không mở database: đọc nguồn (`index.css`, `tailwind.config.js`, `web/src`) và đo màu (tương phản WCAG, ΔE mù màu).
 * Kế hoạch: docs/superpowers/plans/2026-10-21-pr-nen-typo-mau.md.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import type { YThucTestKit } from './yThuc.tests.ts';
import type { RGB } from '../../../shared/domain/index.ts';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
const boChuThich = (src: string) => src.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, '')).replace(/(^|[^:\\])\/\/.*$/gm, '$1');
const taiFile = (dir: string, out: string[] = []): string[] => {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) taiFile(p, out); else if (/\.tsx?$/.test(e.name)) out.push(p);
  }
  return out;
};

/** Thang chữ (04 mục 2.2). */
export const THANG_CHU = [12, 13, 14, 16, 20, 26];   // NHẸ HƠN (chủ SP 22/11) — thay 12·13·14·15·17·22·28

export async function runPrNenTypoMauTests(t: YThucTestKit) {
  const { check, assert } = t;
  const d = await import('../../../shared/domain/index.ts');
  console.log('\nNEN-TYPO-MAU · thang chữ, màu kết quả, trạng thái');

  const cssTho = fs.readFileSync(path.join(REPO, 'web/src/index.css'), 'utf8');
  const css = boChuThich(cssTho);
  const cfg = (await import(pathToFileURL(path.join(REPO, 'tailwind.config.js')).href)).default;
  const nguon = taiFile(path.join(REPO, 'web/src')).map((p) => ({ f: path.relative(REPO, p).replace(/\\/g, '/'), text: boChuThich(fs.readFileSync(p, 'utf8')) }));
  const dong = (cb: (f: string, s: string) => string | null) => {
    const hong: string[] = [];
    for (const { f, text } of nguon) text.split('\n').forEach((s, i) => { const x = cb(f, s); if (x) hong.push(`${f}:${i + 1} ${x}`); });
    return hong;
  };
  const tom = (h: string[]) => h.slice(0, 10).join(' · ') + (h.length > 10 ? ` … (${h.length})` : '');
  const ngoai = (n: number) => !THANG_CHU.includes(n);
  /* Phân tích V2 (XM-10, PTA chốt 12/11): số cỡ trình chiếu của báo cáo Chi nhánh — 48 px (đặc tả 3) và 40 px (ô Thi thật / màn thấp); số "Đạt Target" của tab Thi thật 40 px. Chỉ hai tệp này. */
  const ngoaiLe = (f: string, n: number) => (f === 'web/src/modules/phanTich/BaoCao.tsx' && (n === 48 || n === 40)) || (f === 'web/src/modules/phanTich/KetQuaThi.tsx' && n === 40);   // + số "Đạt Target" (đặc tả 5.2)

  // ------------------------------------------------------------------ chữ
  check('NEN · K-CHU-1: mọi cỡ chữ viết tay (text-[Npx], fontSize, font-size) thuộc thang 12·13·14·16·20·26', () => {
    const hong = dong((_f, s) => {
      for (const m of s.matchAll(/text-\[(\d+(?:\.\d+)?)px\]/g)) if (ngoai(Number(m[1])) && !ngoaiLe(_f, Number(m[1]))) return m[0];
      for (const m of s.matchAll(/fontSize:\s*['"]?(\d+(?:\.\d+)?)/g)) if (ngoai(Number(m[1]))) return m[0];
      return /text-\[\d+(?:\.\d+)?r?em\]/.exec(s)?.[0] ?? null;
    });
    for (const m of css.matchAll(/([^{}]+)\{[^}]*?font-size:\s*(\d+(?:\.\d+)?)px/g)) {
      const n = Number(m[2]);
      /* G13 ngoại lệ duy nhất (chủ SP 30/10): `.tvv` 11 px — tên TVV dưới tên HV ở bảng em hồ sơ lớp (BANG-EM-GON). */
      if (n === 11 && m[1].trim().endsWith('.tvv')) continue;
      /* Hồ sơ HV mới (N373, mockup `thiet-ke/v57/ho-so-hv.html` chủ SP duyệt 23/12, "giống mockup càng giống càng tốt"): tên khối 15, điểm mốc 18 / 21, Overall 52. Chỉ lớp `hs-`. */
      if ([15, 18, 21, 52].includes(n) && m[1].split(',').every((x) => /\.hs-/.test(x))) continue;
      /* Tiến độ trên lớp (Đợt 42d-1, khung `thiet-ke/v75` màn 8 chủ SP duyệt): lưới gõ điểm, thẻ kỹ năng, hộp bài 15. Chỉ lớp `btd-`. */
      if (n === 15 && m[1].split(',').every((x) => /\.btd-/.test(x))) continue;
      /* Báo cáo tháng / tuần (Đợt 42d-2, cùng khung màn 8): chữ form 15, tên đợt 17, tên HV 18. Chỉ lớp `bbc-` (dấu phẩy trong `:is()` không tách). */
      if ([15, 17, 18].includes(n) && m[1].split(/,(?![^(]*\))/).every((x) => /\.bbc-/.test(x))) continue;
      /* Mô tả dưới tên lỗi vi phạm (N412, mockup `thiet-ke/v66/ghi-chu-va-mo-ta.html` chủ SP duyệt 24/12): 15. Chỉ `.vp-mo`. */
      if (n === 15 && m[1].trim().endsWith('.vp-mo')) continue;
      /* Lịch sử của Case (N421, mockup `thiet-ke/v67/lich-su-case.html` ① chủ SP chọn 24/12): 15. Chỉ `.lsc` và ghi chú mốc. */
      if (n === 15 && /(^|\s)(\.lsc|\.lsc-moc > \.lsc-duoi)$/.test(m[1].trim())) continue;
      /* Vi phạm bốn tầng (Đợt 40b, khung v75 màn 6, 7, chủ SP duyệt 26/12, N506): dòng và tên tầng 15, tầng Cần xử lý 18, bậc nay 22. Chỉ lớp `vp4-`. */
      if ([15, 18, 22].includes(n) && m[1].split(',').every((x) => /\.vp4-/.test(x))) continue;
      /* 39c (khung v75 màn 8, 9, chủ SP duyệt N506; PTA 26/12: "theo khung, mỗi màn một ngoại lệ hẹp"): số ở dòng kỹ năng 17, ba ô trả lời 22 (chỉ lớp `knl-`), tên khối màn 9 17, nút chi nhánh 15. */
      if ([17, 22].includes(n) && m[1].split(',').every((x) => /\.knl-/.test(x))) continue;
      if ((n === 17 && m[1].trim() === '[data-hd=kn-pa] h2') || (n === 15 && m[1].trim() === '.o-cn:has(> .o-cn-ic)')) continue;
      /* Kết quả PA (Đợt 39b-5, khung v75 màn 4, chủ SP duyệt 26/12): bảng nội dung và đầu kỳ 15. Chỉ `.bang-mau`, `.ky-dau`. */
      if (n === 15 && /(^|\s)\.(bang-mau|ky-dau)$/.test(m[1].trim())) continue;
      /* Trang Test (Đợt 40a-1, khung v75 màn 3, chủ SP duyệt 26/12): chữ ở hàng lớp, đầu nhóm và khối Thiếu điểm 15. Chỉ lớp `lt-`, `.td-h`. */
      if (n === 15 && m[1].split(',').every((x) => /\.lt-|\.td-h$/.test(x.trim()))) continue;
      /* Khối Công việc ở hai hồ sơ (Đợt 41c, khung v75 màn 6, 8, chủ SP duyệt 26/12): đầu cột 15, tên lớp 17. Chỉ `.lcv-dau`, `.tcl-dau`, `.tcl-lop`. */
      if ((n === 15 && /^\.(lcv|tcl)-dau > b$/.test(m[1].trim())) || (n === 17 && m[1].trim() === '.tcl-lop')) continue;
      /* Danh sách Học Viên (Đợt 40c-1, khung v75 màn 1, chủ SP duyệt 26/12): hàng lớp, tab, số trang, dòng HV ở bảng rộng 15; mã lớp 17. */
      if (n === 15 && ['.hl-lop', '.hvl-tab > [role=tab]', '.chan-trang-so > button', '.bang-hv .bang > tbody > tr:not(.hang-dai) > td'].includes(m[1].trim())) continue;
      if (n === 17 && m[1].trim() === '.hvl-ma') continue;
      /* Bàn giao, Nhận Case, Chuyển lớp (Đợt 43b-2, khung v75 màn 11 `y/a-9.css` `.a-dong`, `.a-khoi li`, `.a-bg-hv>header`, chủ SP duyệt): dòng cảnh báo, dòng Case đổi GV, đầu mỗi HV 15. */
      if (n === 15 && ['.cs-dong', '.cl-case', '.bg-hv-dau'].includes(m[1].trim())) continue;
      /* Đợt 77b (khung `thiet-ke/v80` `bao-cao-ph`, `khung-sos`, chủ SP duyệt 31/12, N587): dòng gập Tham khảo và dòng "Bạn cần làm" 15. */
      if (n === 15 && ['.tk-dau', '.can-v'].includes(m[1].trim())) continue;
      /* Phiếu Bàn giao ba nhóm (Đợt 77c, khung `thiet-ke/v80/ban-giao.html`, chủ SP duyệt 31/12, N585 ⑧): đầu nhóm, trường và ô nhận xét 15. Chỉ lớp `bn-`, `bg-`. */
      if (n === 15 && ['.bn-dau', '.bg-tr', '.bg-tr > dd > .field', '.bg-o .nd', '.bg-kh .bg-o textarea.field'].includes(m[1].trim())) continue;
      /* Trang Duyệt (Đợt 42c, khung v75 màn 5 `y/a-9.css` `.a-khung-dy`, `.a-dy2-d>button`, `.a-dy2-ct>header h2`, chủ SP duyệt): khung thẻ, dòng danh sách, bảng Đã xử lý, hạn 15; ô chính 17; tên thẻ 18. */
      if (n === 15 && ['.dyk', '.dyc2-mo', '.dyc-bang > table', '.kgv .dyc-hn'].includes(m[1].trim())) continue;
      if ((n === 17 && m[1].trim() === '.dyk > div > dd > b:first-child') || (n === 18 && m[1].trim() === '.dyc2-ct > header h2')) continue;
      if (ngoai(n)) hong.push(`index.css ${m[1].trim().slice(-40)} ${n}px`);
    }
    assert(hong.length === 0, tom(hong));
  });

  check('NEN · K-CHU-2: Tailwind chỉ có cỡ trong thang (fontSize thay, không extend); không dùng lớp cỡ ngoài cấu hình', () => {
    const co = cfg.theme.fontSize as Record<string, [string, unknown]> | undefined;
    assert(co && !cfg.theme.extend.fontSize, 'tailwind.config.js phải đặt theme.fontSize (thay thang mặc định)');
    for (const [k, v] of Object.entries(co!)) assert(THANG_CHU.includes(parseFloat(v[0])), `text-${k} = ${v[0]} ngoài thang`);
    const hong = dong((_f, s) => {
      for (const m of s.matchAll(/(?<![\w-])text-(xs|sm|base|lg|xl|[2-9]xl)(?![\w-])/g)) if (!(m[1] in co!)) return m[0];
      return null;
    });
    assert(hong.length === 0, tom(hong));
  });

  check('NEN · K-CHU-3: không IN HOA chữ tiếng Việt (chỉ ô nhập mã được uppercase)', () => {
    const MIEN = ['web/src/modules/platform/CatalogAdmin.tsx'];   // ô nhập mã (chữ Latin, ≤ 6 ký tự)
    const hong = dong((f, s) => (MIEN.includes(f) ? null : /(?<![\w:-])uppercase(?![\w-])/.exec(s)?.[0] ?? null));
    if (/text-transform:\s*uppercase/.test(css)) hong.push('index.css text-transform: uppercase');
    assert(hong.length === 0, tom(hong));
  });

  check('NEN · K-CHU-4: chữ một dòng có cắt (truncate) không dùng line-height thấp (xén dấu Việt)', () => {
    const hong = dong((_f, s) => (s.match(/["'`][^"'`]*\btruncate\b[^"'`]*["'`]/g) ?? [])
      .find((x) => /\bleading-(?:none|tight|snug|\[(?:0?\.\d+|1(?:\.[0-4]\d*)?)\])/.test(x)) ?? null);
    assert(hong.length === 0, tom(hong));
  });

  check('NEN · K-CHU-5: lớp nền theo thang — body 14, ô bảng 14, đầu cột 13, nhãn 13, nút nhỏ 13, hàng nhóm 14, hàng con 13', () => {
    const co = (boChon: string) => {
      const m = new RegExp(`(?:^|[\\s}])${boChon.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*\\{([^}]*)\\}`).exec(css);
      return m ? Number(/font-size:\s*(\d+)px/.exec(m[1])?.[1] ?? NaN) : NaN;
    };
    const can: Array<[string, number]> = [['body', 14], ['.td', 14], ['.th', 13], ['.label', 13], ['.btn-sm', 13], ['.hang-lon > td', 14], ['.khoi-nhom-dau', 14], ['.hang-con > td', 13]];
    const hong = can.filter(([b, n]) => co(b) !== n).map(([b, n]) => `${b} = ${co(b)} (cần ${n})`);
    assert(hong.length === 0, hong.join(' · '));
  });

  // ------------------------------------------------------------------ màu kết quả
  const { toi, sang } = d.docMauHaiCheDo(cssTho);
  const goc = d.docKhoiCss(cssTho, ':root');
  const khoiSang = d.docKhoiCss(cssTho, ':root[data-theme="light"]');
  /** Token phủ dạng `rgb(var(--phu-rgb) / .08)` hoặc `rgba(r, g, b, a)` của một chế độ (sáng ghi đè tối) → [màu, độ phủ]. */
  const phu = (ten: string, cheDo: 'toi' | 'sang'): [RGB, number] | null => {
    const tim = (khoi: string) => new RegExp(`--${ten}\\s*:\\s*([^;]+);`).exec(khoi)?.[1].trim();
    const v = (cheDo === 'sang' ? tim(khoiSang) : undefined) ?? tim(goc);
    const mau = cheDo === 'sang' ? sang : toi;
    const a = v ? /rgba\((\d+),\s*(\d+),\s*(\d+),\s*([\d.]+)\)/.exec(v) : null;
    if (a) return [[+a[1], +a[2], +a[3]], +a[4]];
    const b = v ? /rgb\(var\(--([a-z0-9-]+)\)\s*\/\s*([\d.]+)\)/.exec(v) : null;
    if (b) return mau[b[1]] ? [mau[b[1]], +b[2]] : null;
    return mau[ten] ? [mau[ten], 1] : null;   // NEN-V5: token đặc (#hex) = phủ 100 %
  };

  for (const [ten, cheDo, mau] of [['tối', 'toi', toi], ['sáng', 'sang', sang]] as const) {
    check(`NEN · K-MAU-1 (${ten}): kq-vượt / bằng / dưới + chữ chính ≥ 4,5 : 1 trên 9 nền thật`, () => {
      const hong: string[] = [];
      for (const k of ['kq-vuot-rgb', 'kq-bang-rgb', 'kq-duoi-rgb']) if (!mau[k]) hong.push(`thiếu --${k}`);
      const re = phu('phu-re', cheDo), mem = phu('accent-soft', cheDo);
      if (!re) hong.push('thiếu --phu-re');
      if (!mem) hong.push('thiếu --accent-soft');
      assert(hong.length === 0, hong.join(' · '));
      const nen: Record<string, RGB | undefined> = {
        trang: mau.bg, the: mau.surface, 'the-2': mau['surface-2'], 'nut-re': mau['nut-hover'], 'hang-nhom': mau['hang-lon-bg'],
        'hang-con': mau['hang-con-bg'], 'da-thi': mau['da-thi-bg-rgb'], 'noi-bat': d.tronMau(mem![0], mau.surface, mem![1]),
        'hang-re': d.tronMau(re![0], mau.surface, re![1]),
      };
      for (const chu of ['kq-vuot-rgb', 'kq-bang-rgb', 'kq-duoi-rgb', 'text']) for (const [tenNen, n] of Object.entries(nen)) {
        if (!n) { hong.push(`thiếu nền ${tenNen}`); continue; }
        const r = d.tuongPhan(mau[chu], n);
        if (r < 4.5) hong.push(`${chu} trên ${tenNen} = ${r}`);
      }
      assert(hong.length === 0, hong.join(' · '));
    });

    check(`NEN · K-MAU-2 (${ten}): vượt ↔ dưới còn khác khi mù màu đỏ–lục (deutan ΔE ≥ 10); ba token khác nhau`, () => {
      const [v, b, u] = ['kq-vuot-rgb', 'kq-bang-rgb', 'kq-duoi-rgb'].map((k) => mau[k]);
      assert(v && b && u, 'thiếu token kq');
      const e = d.deltaE(d.moPhongMuMau(v, 'deutan'), d.moPhongMuMau(u, 'deutan'));
      assert(e >= 10, `deutan ΔE(vượt, dưới) = ${e}`);
      assert(d.deltaE(v, b) >= 10 && d.deltaE(b, u) >= 10, `ΔE thường: vượt–bằng ${d.deltaE(v, b)} · bằng–dưới ${d.deltaE(b, u)}`);
    });
  }

  check('NEN · K-MAU-3: ký hiệu / số điểm chỉ tô bằng token kq (không ok / bad / doing / rose / emerald)', () => {
    const bt = nguon.find((x) => x.f === 'web/src/ui/BieuTuong.tsx')!.text;
    const than = (ten: string) => { const i = bt.indexOf(`export function ${ten}`); return i < 0 ? '' : bt.slice(i, bt.indexOf('\nexport ', i + 1)); };
    const hong: string[] = [];
    for (const ten of ['lopKq', 'DauKetQua', 'MuiTenKyVong']) {
      const s = than(ten);
      if (!s) hong.push(`thiếu ${ten}`);
      else if (/text-(?:ok|bad|doing|rose|emerald|sky)\b/.test(s)) hong.push(`${ten} còn màu ngoài kq`);
    }
    if (!['vuot', 'bang', 'duoi'].every((k) => than('lopKq').includes(`text-kq-${k}`))) hong.push('lopKq phải trả text-kq-*');
    const lon = nguon.find((x) => x.f === 'web/src/modules/fasttrack/ODiemLon.tsx')!.text;
    if (/text-(?:ok|bad|doing|rose|emerald)\b/.test(lon)) hong.push('ODiemLon còn màu ngoài kq');
    if (!/lopKq\(/.test(lon)) hong.push('ODiemLon chưa tô số bằng lopKq');
    assert(hong.length === 0, hong.join(' · '));
  });

  // ------------------------------------------------------------------ trạng thái HTT
  check('NEN · K-HTT-1: rê chuột chỉ qua .bam / .do-hang (không hover:bg-white tự viết)', () => {
    const hong = dong((_f, s) => /hover:bg-white\/[\d[]/.exec(s)?.[0] ?? null);
    for (const lop of ['.bam', '.do-hang', '.dang-mo']) if (!new RegExp(`\\${lop}[\\s:,{>]`).test(css)) hong.push(`index.css thiếu ${lop}`);
    if (!/--phu-re\s*:/.test(goc) || !/--phu-do\s*:/.test(goc)) hong.push('thiếu --phu-re / --phu-do');
    assert(hong.length === 0, tom(hong));
  });

  check('NEN · K-HTT-2: đang chọn = nền nhấn nhạt + vạch trái 3 px (không viền khung 2 px)', () => {
    const khoi = [...css.matchAll(/([^{}]*(?:\.dang-mo|\.row-active)[^{}]*)\{([^}]*)\}/g)].map((m) => m[2]).join('\n');
    assert(/var\(--accent-soft\)/.test(khoi), 'đang chọn phải có nền --accent-soft');
    assert(/inset 3px 0 0 var\(--accent-strong\)/.test(khoi), 'đang chọn phải có vạch trái 3 px --accent-strong');
    assert(!/inset 0 0 0 2px|inset 0 2px 0/.test(khoi), 'còn viền khung 2 px (trùng vòng focus)');
  });

  /* Chủ SP 14/11 (DESIGN.md V12, #1571 — thay bản "xám"): "✓ Đã lưu" LUÔN XANH, một lớp màu `LOP_DA_LUU` (ui/KhuonViec.tsx) cho mọi nơi báo đã lưu.
     "Đã lưu nháp · chưa chốt" là nháp (màu nháp riêng) — không thuộc luật này. */
  check('NEN · K-HTT-3: "✓ Đã lưu" luôn xanh — một lớp màu LOP_DA_LUU', () => {
    const kv = nguon.find((x) => x.f === 'web/src/ui/KhuonViec.tsx')!.text;
    const hong: string[] = [];
    if (!/export const LOP_DA_LUU = 'text-ok';/.test(kv)) hong.push('KhuonViec thiếu LOP_DA_LUU = text-ok');
    if (!/tt === 'da'\) return <span role="status" className=\{`font-semibold \$\{LOP_DA_LUU\}`\}/.test(kv)) hong.push('ChuLuu "da" không dùng LOP_DA_LUU');
    hong.push(...dong((_f, s) => (/✓[^'`]{0,4}\{?t\('Đã lưu|'✓ Đã lưu|title=\{t\('Đã lưu'\)\}>✓/.test(s) && !/nháp/.test(s)
      && /text-(?:done|dim|faint|slate-\d+)\b/.test(s) && !/LOP_DA_LUU/.test(s) ? 'Đã lưu không xanh (dùng LOP_DA_LUU)' : null)));
    assert(hong.length === 0, tom(hong));
  });
}
