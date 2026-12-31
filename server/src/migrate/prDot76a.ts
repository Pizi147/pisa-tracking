/**
 * Đợt 76a (N582, chủ SP 31/12: TVV cũ xem được hồ sơ của mọi HV mình đã từng phụ trách): bảng `hv_tvv_da_giu` + ba trigger trên `students` (y `schema.sql`), bù một lần từ dữ liệu cũ, chỉ khi bảng chưa có:
 *   ① TVV đang đứng tên HV.
 *   ② Nhật ký thêm, sửa HV: TVV trước và sau. Số HV đã xoá được dùng lại nên chỉ lấy dòng ghi đúng mã HV.
 *   ③ Nhật ký xoá tài khoản: các HV được gỡ TVV lúc đó (HV tạo sau thì là người khác dùng lại số).
 *   ④ Việc Trao đổi với PH ghi tên người giữ, trừ việc giao tay (`giao_boi`: người đó chưa chắc từng phụ trách).
 * Chạy lặp không làm gì. Lùi bản: chạy `LUI_DOT76A`.
 */
export const LUI_DOT76A = `DROP TRIGGER trg_hv_tvv_them; DROP TRIGGER trg_hv_tvv_doi; DROP TRIGGER trg_hv_tvv_xoa; DROP TABLE hv_tvv_da_giu`;
const BANG = `CREATE TABLE hv_tvv_da_giu (
  student_id INTEGER NOT NULL REFERENCES students(id),
  user_id INTEGER NOT NULL,
  tu_luc TEXT NOT NULL,
  PRIMARY KEY (student_id, user_id)
);
CREATE INDEX idx_hv_tvv_da_giu_user ON hv_tvv_da_giu(user_id, student_id)`;
const TRIGGER: Record<string, string> = {
  trg_hv_tvv_them: `CREATE TRIGGER trg_hv_tvv_them AFTER INSERT ON students WHEN NEW.consultant_user_id IS NOT NULL
BEGIN
  INSERT INTO hv_tvv_da_giu (student_id, user_id, tu_luc) VALUES (NEW.id, NEW.consultant_user_id, strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) ON CONFLICT DO NOTHING;
END`,
  trg_hv_tvv_doi: `CREATE TRIGGER trg_hv_tvv_doi AFTER UPDATE OF consultant_user_id ON students WHEN NEW.consultant_user_id IS NOT OLD.consultant_user_id
BEGIN
  INSERT INTO hv_tvv_da_giu (student_id, user_id, tu_luc) SELECT NEW.id, u, strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
    FROM (SELECT OLD.consultant_user_id AS u UNION SELECT NEW.consultant_user_id) WHERE u IS NOT NULL ON CONFLICT DO NOTHING;
END`,
  trg_hv_tvv_xoa: `CREATE TRIGGER trg_hv_tvv_xoa BEFORE DELETE ON students
BEGIN
  DELETE FROM hv_tvv_da_giu WHERE student_id = OLD.id;
END`,
};
const nhatKyHv = (cot: string) => `SELECT s.id, CAST(json_extract(a.${cot}, '$.consultant_user_id') AS INTEGER), a.created_at FROM audit_logs a JOIN students s ON s.id = a.entity_id AND s.student_code = a.entity_label
  WHERE a.entity_type = 'student' AND a.action IN ('student.create', 'student.update') AND json_valid(a.${cot}) AND json_extract(a.${cot}, '$.consultant_user_id') IS NOT NULL`;
const NGUON: [string, string][] = [
  ['TVV đang phụ trách', `SELECT id, consultant_user_id, strftime('%Y-%m-%dT%H:%M:%fZ', 'now') FROM students WHERE consultant_user_id IS NOT NULL`],
  ['nhật ký HV', `${nhatKyHv('before_json')} UNION ALL ${nhatKyHv('after_json')}`],
  ['nhật ký xoá tài khoản', `SELECT s.id, a.entity_id, a.created_at FROM audit_logs a JOIN json_each(a.before_json, '$.hvTvv') j JOIN students s ON s.id = j.value AND s.created_at < a.created_at WHERE a.action = 'user.delete' AND json_valid(a.before_json)`],
  ['việc Trao đổi với PH', `SELECT student_id, phu_trach_id, tao_luc FROM viec_bao_ph WHERE phu_trach_id IS NOT NULL AND giao_boi IS NULL`],
];

export function migratePrDot76a(conn: any, applied: string[]): void {
  const co = (ten: string) => !!conn.prepare('SELECT 1 FROM sqlite_master WHERE name = ?').get(ten);
  if (!['students', 'users', 'audit_logs', 'viec_bao_ph'].every(co)) return;
  const viec: string[] = [], dem = () => (conn.prepare('SELECT COUNT(*) AS n FROM hv_tvv_da_giu').get() as { n: number }).n;
  if (!co('hv_tvv_da_giu')) {
    conn.exec(BANG);
    for (const [ten, sql] of NGUON) {
      const truoc = dem();
      conn.prepare(`INSERT INTO hv_tvv_da_giu (student_id, user_id, tu_luc) SELECT x.sid, x.uid, MIN(x.luc) FROM (SELECT NULL AS sid, NULL AS uid, NULL AS luc WHERE 0 UNION ALL ${sql}) x JOIN users u ON u.id = x.uid GROUP BY x.sid, x.uid
        ON CONFLICT DO UPDATE SET tu_luc = MIN(tu_luc, excluded.tu_luc)`).run();
      viec.push(`${dem() - truoc} cặp từ ${ten}`);
    }
  }
  for (const [ten, sql] of Object.entries(TRIGGER)) if (!co(ten)) { conn.exec(sql); if (!viec.length) viec.push('trigger'); }
  if (viec.length) applied.push(`Đợt 76a: TVV đã từng phụ trách HV (${viec.join(', ')}).`);
}
