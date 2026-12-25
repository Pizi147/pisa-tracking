/**
 * ĐỢT 37b (N489, `docs/superpowers/specs/2026-12-26-dot-37/ke-hoach.md` Việc 2): câu lỗi phần Vi phạm (`server/src/yThuc`) mà GV gặp phải có bản Anh.
 * Quét nguồn đúng cách `loiMayChuGv` (prEn.tests.ts) — `${...}` thay bằng 7. Đổi chữ ở `yThuc` mà thiếu bản Anh thì đỏ: thêm bản Anh, không nới phép.
 */
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const TEP = ['xuLy', 'traLai', 'tinhHinh', 'deNghiBo', 'access'];
const VIET = /[àáảãạăằắẳẵặâầấẩẫậèéẻẽẹêềếểễệìíỉĩịòóỏõọôồốổỗộơờớởỡợùúủũụưừứửữựỳýỷỹỵđ]/i;

export async function runPrDot37bTests(t: { check: any; assert: any }) {
  const { check, assert } = t;
  console.log('\nĐợt 37b (N489) — GV dùng tiếng Anh: câu lỗi phần Vi phạm có bản Anh');
  const { dichMau } = await import('../../../shared/i18n/index.ts');
  const { napTuDienEn } = await import('../../../shared/i18n/tuDien.ts');
  await napTuDienEn();
  const ts = createRequire(import.meta.url)('typescript');
  const goc = fileURLToPath(new URL('../../../../server/src/yThuc/', import.meta.url));   // chạy từ dist-server
  check('EN-LOI-YT · mọi câu lỗi chữ Việt ở yThuc (xuLy, traLai, tinhHinh, deNghiBo, access) dịch hết sang tiếng Anh', () => {
    const con: string[] = [];
    for (const f of TEP) {
      const sf = ts.createSourceFile(f, fs.readFileSync(`${goc}${f}.ts`, 'utf8'), ts.ScriptTarget.Latest, true);
      (function duyet(n: any) {
        if ((ts.isCallExpression(n) || ts.isNewExpression(n)) && /^(badRequest|forbidden|notFound|conflict|HttpError)$/.test(n.expression.getText())) {
          const m = n.arguments?.[n.expression.getText() === 'HttpError' ? 1 : 0];
          const chu = !m ? null : ts.isStringLiteral(m) || ts.isNoSubstitutionTemplateLiteral(m) ? m.text
            : ts.isTemplateExpression(m) ? m.head.text + m.templateSpans.map((s: any) => '7' + s.literal.text).join('') : null;
          if (chu && VIET.test(chu) && VIET.test(dichMau('en', chu))) con.push(`${f}:${sf.getLineAndCharacterOfPosition(n.getStart()).line + 1} ${chu}`);
        }
        ts.forEachChild(n, duyet);
      })(sf);
    }
    assert(con.length === 0, `${con.length} câu còn chữ Việt:\n      ` + con.join('\n      '));
  });
}
