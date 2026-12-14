/**
 * N224 ⑩ (chủ SP 15/12 đêm): Quay lại học "tuần sau" = HẸN — em ở nguyên Lưu trữ tới Thứ Hai đó. `students.hen_quay_lai_tuan` (Thứ Hai; NULL = không hẹn / đã huỷ) +
 * `students.hen_quay_lai` (JSON đầu vào đã kiểm, người hẹn, hẹn trước), chỉ mục cho lượt quét, trigger: em đang học lại bằng BẤT KỲ đường nào → bỏ hẹn.
 * Chỉ thêm; chạy lặp không đổi gì.
 */
export const TRG_HEN_QUAY_LAI = `CREATE TRIGGER trg_hen_quay_lai_het AFTER UPDATE OF status ON students WHEN NEW.status = 'active' AND NEW.hen_quay_lai IS NOT NULL
BEGIN
  UPDATE students SET hen_quay_lai_tuan = NULL, hen_quay_lai = NULL WHERE id = NEW.id;
END`;

export function migratePrN224(conn: any, applied: string[]): void {
  const cot = (conn.prepare(`SELECT name FROM pragma_table_info('students')`).all() as { name: string }[]).map((c) => c.name);
  if (!cot.length) return;
  const them = ['hen_quay_lai_tuan', 'hen_quay_lai'].filter((c) => !cot.includes(c));
  for (const c of them) conn.exec(`ALTER TABLE students ADD COLUMN ${c} TEXT`);
  conn.exec('CREATE INDEX IF NOT EXISTS idx_student_hen_quay_lai ON students(hen_quay_lai_tuan) WHERE hen_quay_lai_tuan IS NOT NULL');
  const coTrg = !!conn.prepare("SELECT 1 FROM sqlite_master WHERE type = 'trigger' AND name = 'trg_hen_quay_lai_het'").get();
  if (!coTrg) conn.exec(TRG_HEN_QUAY_LAI);
  if (them.length || !coTrg) applied.push('N224 ⑩: hẹn Quay lại học tới tuần (cột students.hen_quay_lai_tuan / hen_quay_lai + trigger bỏ hẹn khi HV đang học lại).');
}
