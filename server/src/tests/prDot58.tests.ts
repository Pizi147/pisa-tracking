/** Đợt 58 · lỗi nhỏ còn lại: chữ "HV" viết thẳng ở bản Anh, "1/4 buổi" ngắt dòng. Đầu cột Tiến độ dính: đo trên trình duyệt (bàn giao). */
import { readFileSync, readdirSync } from 'node:fs';

export async function runPrDot58Tests({ check, assert }: { check: any; assert: any }) {
  console.log('\nĐợt 58 · lỗi nhỏ còn lại');
  const d: any = await import('../../../shared/domain/index.ts');
  const goc = 'web/src/modules';

  check('Đ58-2 · không chữ "HV" nào viết thẳng ngoài t(): bản Anh hiện students', () => {
    /* `CuoiKhoaLop.tsx` thuộc 57a; `dev/` là trang mẫu nội bộ. */
    const tep = (readdirSync(goc, { recursive: true }) as string[]).map((f) => f.replace(/\\/g, '/')).filter((f) => f.endsWith('.tsx') && !f.startsWith('dev/') && f !== 'classes/CuoiKhoaLop.tsx');
    assert(tep.length > 100, 'không đọc được web');
    const con = tep.flatMap((f) => readFileSync(`${goc}/${f}`, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').split('\n').map((x) => x.replace(/\/\/ .*$/, ''))
      .filter((x) => /\} HV\b|\/> HV\b|^\s*HV\b|>HV<|`HV ·|(?<!\bt\()'HV'/.test(x.replace(/\b(t|tChu)\('[^']*'/g, ''))).map((x) => `${f}: ${x.trim().slice(0, 90)}`));
    assert(con.length === 0, con.join(' | '));
  });
  check('Đ58-3 · "1/4 buổi" không ngắt giữa số và chữ ở dòng phụ thẻ PA', () => {
    assert(d.daTongBuoi?.(1, 4) === '1/4\u00a0buổi', 'chuỗi hiện');
    assert(/buoi: \[dem \? daTongBuoi\(/.test(readFileSync(`${goc}/cases/CasePanel.tsx`, 'utf8')), 'thẻ PA chưa dùng daTongBuoi');
  });
}
