import { LOAI_BP_SQL } from '../../../shared/domain/baoPhTvv.ts';

/**
 * N572 (chủ SP 30/12, sửa N223 · N280 ②): mỗi hàng `viec_bao_ph` là MỘT việc, có người giữ riêng. Hai trigger còn lại chỉ nói việc MỚI của HV về ai (`LOAI_BP_SQL` khớp `loaiBaoPh`):
 * (a) việc mới sinh khi HV đang có việc mở cùng loại · (b) việc ĐỔI LOẠI (Chuyển lớp nhập Kết quả Final, tách ra) → chép người giữ của việc mở cũ nhất cùng loại:
 * người đang gọi PH của HV làm luôn. Đổi người, Hoàn thành, Hoàn tác, Khôi phục một việc không đụng người giữ của việc nào khác, kể cả của chính nó.
 * Chạy lặp được: trigger chỉ DROP + CREATE khi định nghĩa trong DB khác bản này; trigger cũ cùng tiền tố thì bỏ. Không đổi hàng dữ liệu nào.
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
  trg_bao_ph_em_doi_loai: `CREATE TRIGGER trg_bao_ph_em_doi_loai AFTER UPDATE OF phoi_hop_id, lenh_chuyen_id ON viec_bao_ph
  WHEN NEW.trang_thai = 'mo' AND ${LOAI_BP_SQL('NEW')} != ${LOAI_BP_SQL('OLD')} AND ${NGUON} IS NOT NULL
BEGIN
  ${CHEP};
END`,
};

/** So định nghĩa không kể khoảng trắng: schema.sql trên Windows là CRLF, chuỗi trong mã là LF. */
const gon = (s: string | undefined) => s?.replace(/\s+/g, ' ').trim();

export function migratePrN223(conn: any, applied: string[]) {
  const cot = (conn.prepare('PRAGMA table_info(viec_bao_ph)').all() as any[]).map((c) => c.name as string);
  if (!cot.includes('phu_trach_id') || !cot.includes('nguoi_luat')) return;
  const co = new Map((conn.prepare(`SELECT name, sql FROM sqlite_master WHERE type = 'trigger' AND name LIKE 'trg_bao_ph_em_%'`).all() as any[]).map((r) => [r.name as string, r.sql as string]));
  const bo = [...co.keys()].filter((ten) => !(ten in TRIGGER_BAO_PH_EM));
  const doi = Object.entries(TRIGGER_BAO_PH_EM).filter(([ten, sql]) => gon(co.get(ten)) !== gon(sql));
  for (const ten of bo) conn.exec(`DROP TRIGGER ${ten}`);
  for (const [ten, sql] of doi) { conn.exec(`DROP TRIGGER IF EXISTS ${ten}`); conn.exec(sql); }
  if (bo.length || doi.length) applied.push(`N572: việc Trao đổi với PH mỗi việc một người giữ — bỏ ${bo.length}, tạo ${doi.length} trigger`);
}
