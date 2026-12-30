/**
 * N573 (chủ SP 30/12): "Mô tả việc chính" của việc con giao tay — chữ NGƯỜI gõ ở ô Mô tả của việc chính ngay trên nó + tệp đính ở ô đó, MỘT câu SQL.
 * Câu máy tự điền không tính; không chữ, không tệp → null (web không vẽ dòng). Kết quả, Bình luận, việc con khác không đọc ở đây.
 * Nơi gọi kiểm người xem (`mgmtTaskDetail`); tệp mở qua cửa của việc chính hoặc `docTepQuaViecCon`.
 */
import { db } from '../db.ts';
import { TEP_SQL, shape, type AttachmentRow } from '../platform/attachments.ts';
import { tenMayViPham } from '../yThuc/baoPhTvv.ts';
import { LAN_VIEC_XONG_SQL, chuCuaLan } from '../yThuc/xuLy.ts';
import type { LoaiGiao } from './giaoViec.ts';

export type MoTaChinh = { chu: string | null; tep: AttachmentRow[] };
type LoaiChinh = LoaiGiao | 'sos' | 'khoa' | 'van_hanh';

/** Chữ của lần xử lý `m` (việc Xử lý vi phạm đã xong · Đã thực hiện): kèm tên vi phạm để nhận ra câu máy tự ghi (`chuCuaLan`). */
const COT_LAN = `m.kind AS lan_kind, m.custom_name AS lan_ten, m.note AS lan_note, (SELECT json_group_array(json_object('ten', x.ten, 'description', x.description, 'category', x.category))
  FROM measure_violations mv JOIN violations x ON x.id = mv.violation_id WHERE mv.measure_id = m.id) AS lan_vp`;
function cauChu(loai: LoaiChinh, mo: boolean): string {
  if (loai === 'van_hanh') return `SELECT CASE WHEN source_type IS NOT 'tuyen' AND tuyen_loai IS NULL THEN note END AS chu FROM tasks WHERE id = ?1`;   // việc chính máy sinh: `note` là câu máy
  if (loai === 'khoa') return `SELECT mt.noi_dung AS chu FROM viec_khoa k JOIN viec_mo_ta mt ON mt.loai = 'k:' || k.loai AND mt.ref_id = k.id WHERE k.id = ?1`;
  if (loai === 'tinh_hinh') return 'SELECT noi_dung AS chu FROM tinh_hinh_hoc_tap WHERE id = ?1';   // N137: Mô tả = câu hỏi
  if (loai === 'xu_ly' && !mo) return `SELECT m.tay AS chu, ${COT_LAN} FROM (${LAN_VIEC_XONG_SQL('?1')}) m WHERE m.status = 'done' AND NOT m.dot_sau`;
  const go = `(SELECT noi_dung FROM viec_mo_ta WHERE loai = '${loai}' AND ref_id = ?1) AS chu`;
  return loai === 'da_thuc_hien' ? `SELECT ${go}, ${COT_LAN} FROM discipline_measures m WHERE m.id = ?1` : `SELECT ${go}`;
}

/** `mo`: việc chính còn mở (chỉ Xử lý vi phạm cần: đã xong thì chữ nằm ở lần xử lý). */
export function moTaChinhCua(loai: LoaiChinh, id: number, mo = true): MoTaChinh | null {
  /* Việc giao tay: tệp người giao đính lúc giao (📎, không gắn ô nào) cũng là tệp của Mô tả; tệp người làm đính là của Kết quả. */
  const tep = loai === 'van_hanh' ? `a.owner_type = 'task' AND (a.khoi = 'mo_ta' OR (a.khoi IS NULL AND a.uploaded_by = (SELECT created_by FROM tasks WHERE id = ?1)))`
    : `a.owner_type = 'gv_${loai}' AND a.khoi IS NOT 'ket_qua'`;
  const rows = db().prepare(`SELECT c.*, f.* FROM (SELECT 1) LEFT JOIN (${cauChu(loai, mo)}) c ON 1 LEFT JOIN (${TEP_SQL} WHERE a.owner_id = ?1 AND ${tep}) f ON 1 ORDER BY f.id`).all(id) as any[];
  const r = rows[0];
  const chu = r.lan_kind ? chuCuaLan({ kind: r.lan_kind, custom_name: r.lan_ten, note: r.lan_note, tay: r.chu }, (JSON.parse(r.lan_vp) as any[]).map(tenMayViPham)) : r.chu?.trim() || null;
  const ds = rows.filter((x) => x.id != null).map(shape);
  return chu || ds.length ? { chu, tep: ds } : null;
}
