/**
 * N167 tên ghi đè (PTA 08/12): bảng `viec_ten` — tên người dùng đặt lại cho việc có khối giao việc (chỉ dòng đã đổi; về tên máy = xoá dòng)
 * + 3 trigger `tham-chieu` (đọc qua `nhoThamChieu`, 0 câu). Trigger ở đây, KHÔNG ở `BANG_THAM_CHIEU` của prTlNen: prTlNen chạy trước khi bảng có.
 * Chỉ thêm, chạy lặp được; khớp `schema.sql`.
 */
const BANG = `CREATE TABLE IF NOT EXISTS viec_ten (
  loai TEXT NOT NULL, ref_id INTEGER NOT NULL, ten TEXT NOT NULL, sua_boi INTEGER REFERENCES users(id), sua_luc TEXT NOT NULL,
  PRIMARY KEY (loai, ref_id)
)`;
export const TRIGGER_VIEC_TEN = ([['ins', 'INSERT'], ['upd', 'UPDATE'], ['del', 'DELETE']] as const).map(([ma, viec]) => ({
  ten: `tg_tc_viec_ten_${ma}`,
  sql: `CREATE TRIGGER tg_tc_viec_ten_${ma} AFTER ${viec} ON viec_ten BEGIN UPDATE moc_he_thong SET so = so + 1 WHERE khoa = 'tham-chieu'; END`,
}));

const co = (conn: any, ten: string) => !!conn.prepare('SELECT 1 FROM sqlite_master WHERE name = ?').get(ten);

export function migratePrTenGhiDe(conn: any, applied: string[]) {
  if (!co(conn, 'users') || !co(conn, 'moc_he_thong')) return;
  const xong: string[] = [];
  if (!co(conn, 'viec_ten')) { conn.exec(BANG); xong.push('bảng viec_ten'); }
  for (const t of TRIGGER_VIEC_TEN) if (!co(conn, t.ten)) { conn.exec(t.sql); xong.push(t.ten); }
  if (xong.length) applied.push(`N167 tên ghi đè: ${xong.join(', ')}.`);
}
