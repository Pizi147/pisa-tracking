/**
 * Số tham số một câu SQL cần, theo luật SQLite: `?` = số lớn nhất đã dùng + 1, `?n` = n. Bỏ qua chữ trong nháy, tên trong ngoặc và chú thích.
 * Chỉ phép kiểm dùng (`PISA_KIEM_THAM_SO=1`, db.ts): Turso từ chối câu thừa tham số còn tệp cục bộ thì bỏ qua.
 */
const BO_QUA = /'(?:[^']|'')*'|"(?:[^"]|"")*"|`(?:[^`]|``)*`|\[[^\]]*\]|--[^\n]*|\/\*[\s\S]*?(?:\*\/|$)|\?(\d*)/g;
export function demThamSo(sql: string): number {
  let max = 0;
  for (const m of sql.matchAll(BO_QUA)) if (m[0][0] === '?') max = m[1] ? Math.max(max, Number(m[1])) : max + 1;
  return max;
}
