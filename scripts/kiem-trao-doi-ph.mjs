// N108 ② (chủ SP 01/12) — tên việc "Báo PH" KHÔNG quay lại: mọi chuỗi / JSX người dùng thấy (web/src, shared, server/src) dùng "Trao đổi với PH"
// ("Báo cáo PH" là việc khác, giữ). Cùng phép: không chữ "lệnh / ra lệnh / giữ lệnh" chỉ quyết định chuyển lớp — dùng "chuyển lớp" / "quyết định chuyển"
// (chữ "lệnh" của dòng lệnh máy tính — gõ / chạy lệnh, dòng lệnh, câu lệnh — không tính). Quét chuỗi (không quét chú thích, tên biến); bỏ qua tệp kiểm.
import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';

const BAO_PH = /Báo PH/;
const CACH_N524 = 'Báo PH, không nâng bậc';   // N524 (chủ SP 27/12): tên một cách xử lý vi phạm, không phải tên việc — chỉ đúng cụm này được qua
const LENH = /(?<![\p{L}])[Ll]ệnh(?![\p{L}])/u;
const LENH_MAY = /(dòng|gõ|chạy|câu) lệnh|lệnh này/iu;
const BO_QUA_TEP = /[\\/](tests|node_modules|dist|migrate|ops)[\\/]|\.tests?\./;   // migrate / ops: nhật ký cho người vận hành, không phải màn web

function duyet(d, ra = []) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) { if (e.name !== 'node_modules' && e.name !== 'dist') duyet(p, ra); }
    else if (/\.tsx?$/.test(e.name) && !BO_QUA_TEP.test(p)) ra.push(p);
  }
  return ra;
}
const LOAI = new Set([ts.SyntaxKind.StringLiteral, ts.SyntaxKind.NoSubstitutionTemplateLiteral, ts.SyntaxKind.TemplateHead, ts.SyntaxKind.TemplateMiddle, ts.SyntaxKind.TemplateTail, ts.SyntaxKind.JsxText]);

export function chuoiSai(nguon, ten = 'x.tsx') {
  const sf = ts.createSourceFile(ten, nguon, ts.ScriptTarget.Latest, true, ten.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  const ra = [];
  (function v(n) {
    if (LOAI.has(n.kind)) {
      const t = nguon.slice(n.getStart(sf), n.end).replaceAll(CACH_N524, '');
      /* Chuỗi SQL (backtick có SELECT / UPDATE…) là mã, không phải chữ trên màn. */
      const sql = /\b(SELECT|UPDATE|INSERT|DELETE|WHERE)\b/.test(t);
      if (BAO_PH.test(t) || (!sql && LENH.test(t) && !LENH_MAY.test(t))) ra.push({ dong: sf.getLineAndCharacterOfPosition(n.getStart(sf)).line + 1, chu: t.replace(/\s+/g, ' ').slice(0, 90) });
    }
    ts.forEachChild(n, v);
  })(sf);
  return ra;
}

// Tự kiểm: bắt "Báo PH" và "ra lệnh" trong chuỗi; bỏ qua "Báo cáo PH", chú thích, dòng lệnh máy tính.
if (chuoiSai("const a = t('Báo PH vi phạm'); const b = t('Head ra lệnh chuyển lớp');").length !== 2
  || chuoiSai("// Báo PH · ra lệnh\nconst a = t('Báo cáo PH'); const b = t('Gõ lệnh tạo dữ liệu mẫu'); const c = t('Trao đổi với PH');").length !== 0) {
  console.error('kiem-trao-doi-ph: phép tự kiểm hỏng'); process.exit(1);
}

const loi = [];
for (const d of ['web/src', 'shared', 'server/src']) for (const f of duyet(d)) {
  for (const x of chuoiSai(fs.readFileSync(f, 'utf8'), f)) loi.push(`${f.split(path.sep).join('/')}:${x.dong}  ${x.chu}`);
}
if (loi.length) { console.error(`kiem-trao-doi-ph: còn ${loi.length} chuỗi dùng "Báo PH" / "lệnh" (N108) — đổi thành "Trao đổi với PH" / "chuyển lớp", "quyết định chuyển":\n${loi.join('\n')}`); process.exit(1); }
console.log('kiem-trao-doi-ph: OK — không còn "Báo PH" / "lệnh" (chuyển lớp) trong chuỗi giao diện / máy chủ');
