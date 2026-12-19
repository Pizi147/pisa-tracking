import { LOAI_BP_SQL } from '../../../shared/domain/baoPhTvv.ts';

/**
 * N223 (chủ SP 15/12) + N280 ② (chủ SP 19/12): mỗi HV một việc "Trao đổi với PH" đang mở TRONG CÙNG LOẠI (`LOAI_BP_SQL` — một biểu thức, khớp `loaiBaoPh`) — các hàng
 * `viec_bao_ph` đang mở cùng HV + loại là NỘI DUNG của một việc (gom lúc đọc, `gomBaoPhTheoEm`). Người giữ của việc = người giữ của nội dung đầu (id nhỏ nhất).
 * Ba trigger giữ điều đó ở MỌI đường ghi, không lan sang loại khác:
 * (a) nội dung mới khi HV đã có việc mở cùng loại · (b) nội dung mở lại (Hoàn tác / Khôi phục) hoặc ĐỔI LOẠI (Chuyển lớp nhập Kết quả Final, tách ra) → chép người giữ
 * của hàng mở cũ nhất cùng loại; (c) đổi người giữ một hàng đang mở → lan sang các hàng mở cùng loại của HV.
 * Chạy lặp được: trigger chỉ DROP + CREATE khi định nghĩa trong DB khác bản này; đồng bộ dữ liệu chỉ đổi nhóm còn lệch (0 nhóm → không ghi dòng applied). Việc khác loại
 * đang chung người giữ từ trước thì giữ nguyên.
 */
/** Hàng `a` đang mở, cùng HV + cùng loại với `b` (bí danh, tên bảng hoặc NEW). */
const CUNG = (a: string, b: string) => `${a}.student_id = ${b}.student_id AND ${a}.trang_thai = 'mo' AND ${LOAI_BP_SQL(a)} = ${LOAI_BP_SQL(b)}`;
const NGUON = `(SELECT o.id FROM viec_bao_ph o WHERE ${CUNG('o', 'NEW')} AND o.id != NEW.id ORDER BY o.id LIMIT 1)`;
const CHEP = `UPDATE viec_bao_ph SET (phu_trach_id, giao_boi, giao_luc, nguoi_luat) =
    (SELECT o.phu_trach_id, o.giao_boi, o.giao_luc, o.nguoi_luat FROM viec_bao_ph o WHERE o.id = ${NGUON})
  WHERE id = NEW.id`;

export const TRIGGER_BAO_PH_EM: Record<string, string> = {
  trg_bao_ph_em_moi: `CREATE TRIGGER trg_bao_ph_em_moi AFTER INSERT ON viec_bao_ph WHEN NEW.trang_thai = 'mo' AND ${NGUON} IS NOT NULL
BEGIN
  ${CHEP};
END`,
  trg_bao_ph_em_mo_lai: `CREATE TRIGGER trg_bao_ph_em_mo_lai AFTER UPDATE OF trang_thai, phoi_hop_id, lenh_chuyen_id ON viec_bao_ph
  WHEN NEW.trang_thai = 'mo' AND (OLD.trang_thai != 'mo' OR ${LOAI_BP_SQL('NEW')} != ${LOAI_BP_SQL('OLD')}) AND ${NGUON} IS NOT NULL
BEGIN
  ${CHEP};
END`,
  trg_bao_ph_em_doi_nguoi: `CREATE TRIGGER trg_bao_ph_em_doi_nguoi AFTER UPDATE OF phu_trach_id, nguoi_luat ON viec_bao_ph
  WHEN NEW.trang_thai = 'mo' AND (NEW.phu_trach_id IS NOT OLD.phu_trach_id OR NEW.nguoi_luat IS NOT OLD.nguoi_luat)
BEGIN
  UPDATE viec_bao_ph SET phu_trach_id = NEW.phu_trach_id, giao_boi = NEW.giao_boi, giao_luc = NEW.giao_luc, nguoi_luat = NEW.nguoi_luat
   WHERE ${CUNG('viec_bao_ph', 'NEW')} AND id != NEW.id AND (phu_trach_id IS NOT NEW.phu_trach_id OR nguoi_luat IS NOT NEW.nguoi_luat);
END`,
};

const DAU = (v: string) => `(SELECT MIN(x.id) FROM viec_bao_ph x WHERE ${CUNG('x', v)})`;
/** Số HV có ≥ 2 hàng mở cùng loại mà người giữ (phu_trach_id / nguoi_luat) khác hàng id nhỏ nhất của loại đó. */
export const NHOM_LECH_SQL = `SELECT COUNT(DISTINCT v.student_id) AS n FROM viec_bao_ph v JOIN viec_bao_ph d ON d.id = ${DAU('v')}
  WHERE v.trang_thai = 'mo' AND v.id != d.id AND (v.phu_trach_id IS NOT d.phu_trach_id OR v.nguoi_luat IS NOT d.nguoi_luat)`;
const DONG_BO_SQL = `UPDATE viec_bao_ph SET (phu_trach_id, giao_boi, giao_luc, nguoi_luat) =
    (SELECT d.phu_trach_id, d.giao_boi, d.giao_luc, d.nguoi_luat FROM viec_bao_ph d WHERE d.id = ${DAU('viec_bao_ph')})
  WHERE trang_thai = 'mo' AND EXISTS (SELECT 1 FROM viec_bao_ph d WHERE d.id = ${DAU('viec_bao_ph')}
        AND d.id != viec_bao_ph.id AND (viec_bao_ph.phu_trach_id IS NOT d.phu_trach_id OR viec_bao_ph.nguoi_luat IS NOT d.nguoi_luat))`;
/** So định nghĩa không kể khoảng trắng: schema.sql trên Windows là CRLF, chuỗi trong mã là LF. */
const gon = (s: string | undefined) => s?.replace(/\s+/g, ' ').trim();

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
  const co = new Map((conn.prepare(`SELECT name, sql FROM sqlite_master WHERE type = 'trigger' AND name LIKE 'trg_bao_ph_em_%'`).all() as any[]).map((r) => [r.name as string, r.sql as string]));
  const doi = Object.entries(TRIGGER_BAO_PH_EM).filter(([ten, sql]) => gon(co.get(ten)) !== gon(sql));
  for (const [ten, sql] of doi) { conn.exec(`DROP TRIGGER IF EXISTS ${ten}`); conn.exec(sql); }
  if (doi.length) applied.push(`N223 / N280: ${doi.length} trigger giữ một người giữ cho việc Trao đổi với PH cùng loại của mỗi HV`);
}
