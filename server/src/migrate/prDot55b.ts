/**
 * Đợt 55b (N522 ①): dòng BÀI của sổ nghĩa vụ trỏ MT đã xoá. Sổ giữ MT bằng khoá chữ `bai:<số MT>:<kỹ năng>`, không có khoá ngoại, nên xoá MT không kéo dòng theo;
 * SQLite cấp lại số vừa xoá thì dòng cũ dính sang bài của HV khác.
 *   ① Trigger `trg_attempt_xoa_so` (y `schema.sql`): từ nay mọi đường xoá MT đều dọn sổ.
 *   ② Dọn dòng cũ, chép sang `nghia_vu_luu` trước khi xoá. Chỉ xoá dòng CHẮC là thừa: MT không còn, hoặc số MT nay của HV khác và dòng ghi lần cuối trước khi MT đó được tạo.
 *      Lệch HV mà không rõ lúc ghi thì để nguyên, chỉ đếm. `nghia_vu_luu` chỉ có ở database từng có dòng phải dọn.
 * Lùi: `INSERT OR IGNORE INTO nghia_vu (<cột trừ id>) SELECT <cột trừ id> FROM nghia_vu_luu` (id, khoá có thể đã thuộc dòng mới: giữ dòng mới). Lần migrate sau lại dọn.
 * Chạy lặp không làm gì.
 */
export const TRG_XOA_SO = `CREATE TRIGGER trg_attempt_xoa_so AFTER DELETE ON assessment_attempts
BEGIN
  DELETE FROM nghia_vu WHERE khoa >= 'bai:' || OLD.id || ':' AND khoa < 'bai:' || OLD.id || ';';
END`;

const COT = 'id, loai, kieu, khoa, chi_nhanh, lop, hoc_vien, nguoi, s_cheo, han_goc, han, tuan, pc_nhap_sau, xong_luc, nguoi_lam, khong_tinh, cap_nhat';

export function migratePrDot55b(conn: any, applied: string[]): void {
  const co = (loai: string, ten: string) => !!conn.prepare('SELECT 1 FROM sqlite_master WHERE type = ? AND name = ?').get(loai, ten);
  if (!co('table', 'nghia_vu') || !co('table', 'assessment_attempts')) return;
  const viec: string[] = [];
  if (!co('trigger', 'trg_attempt_xoa_so')) { conn.exec(TRG_XOA_SO); viec.push('trigger xoá MT thì xoá dòng sổ'); }

  const ds = conn.prepare(`SELECT n.id, a.id IS NULL OR n.cap_nhat < a.created_at AS chac
      FROM nghia_vu n LEFT JOIN assessment_attempts a ON a.id = CAST(substr(n.khoa, 5, instr(substr(n.khoa, 5), ':') - 1) AS INTEGER)
     WHERE n.loai = 'bai' AND (a.id IS NULL OR n.hoc_vien IS NOT a.student_id)`).all() as { id: number; chac: number | null }[];
  const thua = ds.filter((d) => d.chac).map((d) => d.id), ngo = ds.length - thua.length;
  if (thua.length) {
    const TRONG = 'id IN (SELECT value FROM json_each(?))', j = JSON.stringify(thua);
    conn.exec(`CREATE TABLE IF NOT EXISTS nghia_vu_luu AS SELECT ${COT}, '' AS luu_luc FROM nghia_vu WHERE 0`);
    conn.prepare(`INSERT INTO nghia_vu_luu (${COT}, luu_luc) SELECT ${COT}, ? FROM nghia_vu WHERE ${TRONG}`).run(new Date().toISOString(), j);
    conn.prepare(`DELETE FROM nghia_vu WHERE ${TRONG}`).run(j);
    viec.push(`dọn ${thua.length} dòng sổ của MT đã xoá (chép ở nghia_vu_luu)`);
  }
  if (viec.length) applied.push(`Đợt 55b: ${viec.join(', ')}${ngo ? `; ${ngo} dòng lệch HV không chắc, để nguyên` : ''}.`);
}
