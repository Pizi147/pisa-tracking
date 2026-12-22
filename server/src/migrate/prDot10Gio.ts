/**
 * Đợt 10 · Việc 2 (N326): GIỜ của hạn — bảng `viec_han_gio` (một dòng mỗi việc đang có giờ) + 3 trigger `tham-chieu` (đọc qua `nhoThamChieu`, 0 câu mỗi lần mở)
 * · `viec_han_lan` thêm `gio_cu`, `gio_moi`. Việc 6 (N334): `yeu_cau_duyet.loi_tu_duyet`. Chỉ thêm, chạy lặp được; khớp `schema.sql`.
 */
const BANG = `CREATE TABLE IF NOT EXISTS viec_han_gio (
  loai TEXT NOT NULL, ref_id INTEGER NOT NULL, ngay TEXT NOT NULL, gio TEXT NOT NULL, boi INTEGER REFERENCES users(id), luc TEXT NOT NULL,
  PRIMARY KEY (loai, ref_id)
)`;
const co = (conn: any, ten: string) => !!conn.prepare('SELECT 1 FROM sqlite_master WHERE name = ?').get(ten);

export function migratePrDot10Gio(conn: any, applied: string[]) {
  if (!co(conn, 'users') || !co(conn, 'moc_he_thong') || !co(conn, 'viec_han_lan')) return;
  const xong: string[] = [];
  if (!co(conn, 'viec_han_gio')) { conn.exec(BANG); xong.push('bảng viec_han_gio'); }
  for (const [ma, viec] of [['ins', 'INSERT'], ['upd', 'UPDATE'], ['del', 'DELETE']] as const) {
    const ten = `tg_tc_viec_han_gio_${ma}`;
    if (co(conn, ten)) continue;
    conn.exec(`CREATE TRIGGER ${ten} AFTER ${viec} ON viec_han_gio BEGIN UPDATE moc_he_thong SET so = so + 1 WHERE khoa = 'tham-chieu'; END`);
    xong.push(ten);
  }
  const cot = new Set((conn.prepare(`SELECT name FROM pragma_table_info('viec_han_lan')`).all() as any[]).map((c) => c.name));
  for (const c of ['gio_cu', 'gio_moi']) if (!cot.has(c)) { conn.exec(`ALTER TABLE viec_han_lan ADD COLUMN ${c} TEXT`); xong.push(`viec_han_lan.${c}`); }
  if (co(conn, 'yeu_cau_duyet') && !conn.prepare(`SELECT 1 FROM pragma_table_info('yeu_cau_duyet') WHERE name = 'loi_tu_duyet'`).get()) {
    conn.exec('ALTER TABLE yeu_cau_duyet ADD COLUMN loi_tu_duyet TEXT');
    xong.push('yeu_cau_duyet.loi_tu_duyet');
  }
  if (xong.length) applied.push(`Đợt 10 hạn có giờ: ${xong.join(', ')}.`);
}
