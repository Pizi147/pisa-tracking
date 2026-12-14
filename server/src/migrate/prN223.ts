/**
 * N223 (chủ SP 15/12): MỖI EM MỘT việc "Trao đổi với PH" đang mở — các hàng `viec_bao_ph` đang mở của một em là NỘI DUNG của một việc (gom lúc đọc,
 * `gomBaoPhTheoEm`). Người giữ của việc = người giữ của nội dung đầu (id nhỏ nhất); đổi Phụ trách là đổi cả việc. Ba trigger giữ điều đó ở MỌI đường ghi:
 * (a) nội dung mới khi em đã có việc mở · (b) nội dung mở lại (Hoàn tác / Khôi phục / mở lại) → chép người giữ của việc (hàng mở cũ nhất khác nó);
 * (c) đổi người giữ một hàng đang mở → lan sang các hàng mở khác của em. Không chuông (chuông việc đọc từ `/my-work` theo khoá dòng đã gom).
 * Chạy lặp được: trigger chỉ tạo khi chưa có; đồng bộ dữ liệu chỉ đổi nhóm còn lệch (0 nhóm → không ghi dòng applied).
 */
const NGUON = (moi: string) => `(SELECT o.id FROM viec_bao_ph o WHERE o.student_id = ${moi}.student_id AND o.trang_thai = 'mo' AND o.id != ${moi}.id ORDER BY o.id LIMIT 1)`;
const CHEP = (moi: string) => `UPDATE viec_bao_ph SET (phu_trach_id, giao_boi, giao_luc, nguoi_luat) =
    (SELECT o.phu_trach_id, o.giao_boi, o.giao_luc, o.nguoi_luat FROM viec_bao_ph o
      WHERE o.student_id = ${moi}.student_id AND o.trang_thai = 'mo' AND o.id != ${moi}.id ORDER BY o.id LIMIT 1)
  WHERE id = ${moi}.id`;

export const TRIGGER_BAO_PH_EM: Record<string, string> = {
  trg_bao_ph_em_moi: `CREATE TRIGGER trg_bao_ph_em_moi AFTER INSERT ON viec_bao_ph WHEN NEW.trang_thai = 'mo' AND ${NGUON('NEW')} IS NOT NULL
BEGIN
  ${CHEP('NEW')};
END`,
  trg_bao_ph_em_mo_lai: `CREATE TRIGGER trg_bao_ph_em_mo_lai AFTER UPDATE OF trang_thai ON viec_bao_ph
  WHEN NEW.trang_thai = 'mo' AND OLD.trang_thai != 'mo' AND ${NGUON('NEW')} IS NOT NULL
BEGIN
  ${CHEP('NEW')};
END`,
  trg_bao_ph_em_doi_nguoi: `CREATE TRIGGER trg_bao_ph_em_doi_nguoi AFTER UPDATE OF phu_trach_id, nguoi_luat ON viec_bao_ph
  WHEN NEW.trang_thai = 'mo' AND (NEW.phu_trach_id IS NOT OLD.phu_trach_id OR NEW.nguoi_luat IS NOT OLD.nguoi_luat)
BEGIN
  UPDATE viec_bao_ph SET phu_trach_id = NEW.phu_trach_id, giao_boi = NEW.giao_boi, giao_luc = NEW.giao_luc, nguoi_luat = NEW.nguoi_luat
   WHERE student_id = NEW.student_id AND trang_thai = 'mo' AND id != NEW.id AND (phu_trach_id IS NOT NEW.phu_trach_id OR nguoi_luat IS NOT NEW.nguoi_luat);
END`,
};

/** Em có ≥ 2 hàng mở mà người giữ (phu_trach_id / nguoi_luat) khác hàng id nhỏ nhất — số nhóm lệch. */
export const NHOM_LECH_SQL = `SELECT COUNT(DISTINCT v.student_id) AS n FROM viec_bao_ph v
  JOIN viec_bao_ph d ON d.id = (SELECT MIN(x.id) FROM viec_bao_ph x WHERE x.student_id = v.student_id AND x.trang_thai = 'mo')
  WHERE v.trang_thai = 'mo' AND v.id != d.id AND (v.phu_trach_id IS NOT d.phu_trach_id OR v.nguoi_luat IS NOT d.nguoi_luat)`;
const DONG_BO_SQL = `UPDATE viec_bao_ph SET (phu_trach_id, giao_boi, giao_luc, nguoi_luat) =
    (SELECT d.phu_trach_id, d.giao_boi, d.giao_luc, d.nguoi_luat FROM viec_bao_ph d
      WHERE d.id = (SELECT MIN(x.id) FROM viec_bao_ph x WHERE x.student_id = viec_bao_ph.student_id AND x.trang_thai = 'mo'))
  WHERE trang_thai = 'mo' AND EXISTS (SELECT 1 FROM viec_bao_ph d
      WHERE d.id = (SELECT MIN(x.id) FROM viec_bao_ph x WHERE x.student_id = viec_bao_ph.student_id AND x.trang_thai = 'mo')
        AND d.id != viec_bao_ph.id AND (viec_bao_ph.phu_trach_id IS NOT d.phu_trach_id OR viec_bao_ph.nguoi_luat IS NOT d.nguoi_luat))`;

export function migratePrN223(conn: any, applied: string[]) {
  const cot = (conn.prepare('PRAGMA table_info(viec_bao_ph)').all() as any[]).map((c) => c.name as string);
  if (!cot.includes('phu_trach_id') || !cot.includes('nguoi_luat')) return;
  const truoc = (conn.prepare(NHOM_LECH_SQL).get() as any).n as number;
  if (truoc) {
    /* Đồng bộ TRƯỚC khi tạo trigger (c) — trigger lan theo từng hàng sẽ ghi lại nhiều lần cùng giá trị. */
    const doi = (conn.prepare(DONG_BO_SQL).run() as any).changes ?? 0;
    const sau = (conn.prepare(NHOM_LECH_SQL).get() as any).n as number;
    applied.push(`N223: đồng bộ người giữ Trao đổi với PH theo nội dung đầu — ${truoc} HV lệch → ${sau} (${doi} nội dung đổi)`);
  }
  const moi = Object.entries(TRIGGER_BAO_PH_EM).filter(([ten]) => !conn.prepare("SELECT 1 FROM sqlite_master WHERE type = 'trigger' AND name = ?").get(ten));
  for (const [, sql] of moi) conn.exec(sql);
  if (moi.length) applied.push(`N223: ${moi.length} trigger giữ một người giữ cho việc Trao đổi với PH của mỗi HV`);
}
