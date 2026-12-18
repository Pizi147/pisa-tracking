// N89 (chủ SP 30/11) — chữ "em" chỉ học viên KHÔNG quay lại trên web: mọi chuỗi / JSX người dùng thấy (web/src, shared, server/src) dùng "HV".
// Quét chuỗi (không quét chú thích, tên biến). Bỏ qua: tệp kiểm (tests), seed dữ liệu mẫu (chữ GV viết sẵn — dữ liệu người dùng), mã nội bộ đúng
// `'em'` (khoá / loại / tham số URL), và "em" dính đường dẫn / tham số / {biến} (xem RE). Ngoại lệ cố ý: thêm vào NGOAI_LE kèm lý do.
// N252 (chủ SP 16/12): chữ "lô" (nhóm HV / lần thêm) cũng không xuất hiện trên web — thay đồng loạt bằng "nhóm" ("Lô" → "Nhóm").
import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';

const RE = /(?<![\p{L}\p{N}_\-/=&?.#$@{[])em(?![\p{L}\p{N}_\-/=}[(]|\.[\p{L}\p{N}_]|:?\$\{|'\s*\|\|)/iu;
/** "tệp:chuỗi bắt đầu bằng" → lý do. Rỗng = không có ngoại lệ. */
const NGOAI_LE = {
  /* PR-67 (N278 ⑧, chủ SP 18/12): lời dặn mô hình dịch Báo cáo PH — bản dịch tiếng Việt cho PH xưng "em"; không phải chữ trên màn. */
  'server/src/dich/dich.ts:Tone: warm and moderate': 'PR-67 lời dặn dịch',
  'server/src/dich/dich.ts:When the teacher speaks ': 'PR-67 lời dặn dịch',
  'server/src/dich/dich.ts:Never replace a placehol': 'PR-67 lời dặn dịch',
};
const RE_LO = /(?<![\p{L}\p{N}_])lô(?![\p{L}\p{N}_])/iu;
/** Như NGOAI_LE, cho chữ "lô". */
const NGOAI_LE_LO = {};
const BO_QUA_TEP = /[\\/](tests|node_modules|dist)[\\/]|\.tests?\.|seed[\\/]students\.ts$/;

function duyet(d, ra = []) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) { if (e.name !== 'node_modules' && e.name !== 'dist') duyet(p, ra); }
    else if (/\.tsx?$/.test(e.name) && !BO_QUA_TEP.test(p)) ra.push(p);
  }
  return ra;
}
const LOAI = new Set([ts.SyntaxKind.StringLiteral, ts.SyntaxKind.NoSubstitutionTemplateLiteral, ts.SyntaxKind.TemplateHead, ts.SyntaxKind.TemplateMiddle, ts.SyntaxKind.TemplateTail, ts.SyntaxKind.JsxText]);

export function chuoiCoEm(nguon, ten = 'x.tsx', re = RE) {
  const sf = ts.createSourceFile(ten, nguon, ts.ScriptTarget.Latest, true, ten.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  const ra = [];
  (function v(n) {
    if (LOAI.has(n.kind)) {
      const t = nguon.slice(n.getStart(sf), n.end);
      if (re === RE ? !/^['"`]em['"`]$/.test(t) && RE.test(t) : re.test(t.normalize('NFC'))) ra.push({ dong: sf.getLineAndCharacterOfPosition(n.getStart(sf)).line + 1, chu: t.replace(/\s+/g, ' ').slice(0, 90) });
    }
    ts.forEachChild(n, v);
  })(sf);
  return ra;
}

// Tự kiểm: phép quét bắt chữ "em" chỉ HV, bỏ qua mã nội bộ.
if (chuoiCoEm("const a = t('Em chăm học');").length !== 1 || chuoiCoEm("const a = `/hoc-vien/lop/7?em=3&x=${y}`; const b = 'em'; const c = t('{em} HV');").length !== 0) {
  console.error('kiem-chu-em: phép tự kiểm hỏng'); process.exit(1);
}
if (chuoiCoEm("t('Đã báo cả lô'); t('Lô gửi trước'); t('cả lo\u0302')", 'x.tsx', RE_LO).length !== 3 || chuoiCoEm("const a = t('lộ trình · lố · lối · lỗ'); const b = 'lo';", 'x.tsx', RE_LO).length !== 0) {
  console.error('kiem-chu-em: phép tự kiểm chữ "lô" hỏng'); process.exit(1);
}

const loi = [], loiLo = [];
for (const d of ['web/src', 'shared', 'server/src']) for (const f of duyet(d)) {
  const nguon = fs.readFileSync(f, 'utf8'), ten = f.split(path.sep).join('/');
  for (const [re, ngoaiLe, ds] of [[RE, NGOAI_LE, loi], [RE_LO, NGOAI_LE_LO, loiLo]]) for (const x of chuoiCoEm(nguon, f, re)) {
    const k = `${ten}:${x.chu.slice(1, 25)}`;
    if (!Object.keys(ngoaiLe).some((n) => k.startsWith(n))) ds.push(`${ten}:${x.dong}  ${x.chu}`);
  }
}
if (loi.length) console.error(`kiem-chu-em: còn ${loi.length} chuỗi dùng "em" chỉ HV (N89) — đổi thành "HV":\n${loi.join('\n')}`);
if (loiLo.length) console.error(`kiem-chu-em: còn ${loiLo.length} chuỗi dùng chữ "lô" (N252) — đổi thành "nhóm":\n${loiLo.join('\n')}`);
if (loi.length || loiLo.length) process.exit(1);
console.log('kiem-chu-em: OK — không còn chữ "em" chỉ HV và chữ "lô" trong chuỗi giao diện / máy chủ');
