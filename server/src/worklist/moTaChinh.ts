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
import { lenhDemHv, soTenViet, soSanhLop, tuanLich } from '../../../shared/domain/index.ts';
import { demoToday } from '../demoConfig.ts';
import { CON_LAM, LO_LENH_SQL } from './hieuLuc.ts';
import { xemDuocDongViec } from './mgmttasks.ts';
import { CON_VC_SQL, LENH_VC_SQL, TVV_VC_SQL, theoDoiViecChinh, type ViecChinhTd } from './tuyenChinh.ts';
import type { Principal } from '../permissions.ts';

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

/** Việc giao tay: tệp người giao đính lúc giao (📎, không gắn ô nào) cũng là tệp của Mô tả; tệp người làm đính là của Kết quả. */
export const TEP_MO_TA_VH = (id: string) => `a.owner_type = 'task' AND (a.khoi = 'mo_ta' OR (a.khoi IS NULL AND a.uploaded_by = (SELECT created_by FROM tasks WHERE id = ${id})))`;
/** `mo`: việc chính còn mở (chỉ Xử lý vi phạm cần: đã xong thì chữ nằm ở lần xử lý). */
export function moTaChinhCua(loai: LoaiChinh, id: number, mo = true): MoTaChinh | null {
  const tep = loai === 'van_hanh' ? TEP_MO_TA_VH('?1')
    : `a.owner_type = 'gv_${loai}' AND a.khoi IS NOT 'ket_qua'`;
  const rows = db().prepare(`SELECT c.*, f.* FROM (SELECT 1) LEFT JOIN (${cauChu(loai, mo)}) c ON 1 LEFT JOIN (${TEP_SQL} WHERE a.owner_id = ?1 AND ${tep}) f ON 1 ORDER BY f.id`).all(id) as any[];
  const r = rows[0];
  const chu = r.lan_kind ? chuCuaLan({ kind: r.lan_kind, custom_name: r.lan_ten, note: r.lan_note, tay: r.chu }, (JSON.parse(r.lan_vp) as any[]).map(tenMayViPham)) : r.chu?.trim() || null;
  const ds = rows.filter((x) => x.id != null).map(shape);
  return chu || ds.length ? { chu, tep: ds } : null;
}

/** Mô tả việc chính Chuyển lớp của một lớp cũ: mọi HV của lần chuyển (kể cả HV của TVV khác) + chữ người gõ, tệp ở ô Mô tả. */
export type MoTaChinhLop = MoTaChinh & { lop: string; ds: { ten: string; lopMoi: string; tuan: string }[]; /** Chữ người gõ theo từng việc chính (nút Dịch); không có chữ thì không có. */ viec?: { id: number; chu: string }[] };
type LenhLo = { id: number; sid: number; ten: string; lop: string; tuan: string; cn: number | null; lop_dich_id: number; trang_thai: string; han_gvcn: string | null; huong: string };
/** Bỏ các dòng máy ghi ở Mô tả việc chính Chuyển lớp (`viecChinhLenh`, lienPhongBan.ts), còn lại là chữ người gõ. */
function chuNguoiGo(note: string | null): string | null {
  const ds = (note ?? '').split('\n');
  if (/^\*\*.+( → .+| · \d+ HV)\*\*$/.test(ds[0])) return ds.slice(1).filter((x) => !/^- (Bắt đầu ở lớp mới: |Hướng: |Lý do: |\d+ HV: |.+ → )/.test(x)).join('\n').trim() || null;
  return note?.trim() || null;
}
/**
 * N623 (chủ SP 02/01): dòng gập "Mô tả việc chính" của panel Trao đổi với PH nhiều HV chuyển lớp. Danh sách đọc từ quyết định đang hiệu lực (`lenhDemHv`, cùng tập HV với
 * việc chính), không đọc chữ đã lưu. CHỈ trả cho người mở được việc chính: tên HV ngoài phạm vi không lộ cho người khác. MỘT câu cho mọi lần chuyển; có tệp thì thêm
 * một câu mỗi việc. Người theo dõi mặc định (TVV của HV, GV lớp, Head, GĐCN, Admin) tính từ cột đọc kèm; người khác hỏi đủ các cửa của việc chính.
 */
export function moTaChinhChuyenLop(p: Principal, lenhIds: readonly number[]): MoTaChinhLop[] {
  if (!lenhIds.length) return [];
  const viec = db().prepare(`SELECT t.*, ${CON_VC_SQL('t')} AS con_u, ${LENH_VC_SQL('t')} AS lenh_lop, ${TVV_VC_SQL('t')} AS tvv_hv, k.lop_nguon_id, k.ngay_ra_lenh, c.code AS lop_cu, ${CON_LAM('?2')} AS con_lam,
      EXISTS (SELECT 1 FROM attachments a WHERE a.owner_id = t.id AND ${TEP_MO_TA_VH('t.id')}) AS co_tep,
      (SELECT json_group_array(json_object('id', y.id, 'sid', y.student_id, 'ten', s.full_name, 'lop', d.code, 'cn', d.branch_id, 'tuan', y.tuan_bat_dau, 'lop_dich_id', y.lop_dich_id, 'trang_thai', y.trang_thai, 'han_gvcn', y.han_gvcn, 'huong', y.huong))
        FROM lenh_chuyen_lop y JOIN students s ON s.id = y.student_id JOIN classes d ON d.id = y.lop_dich_id WHERE y.id IN ${LO_LENH_SQL('t.tuyen_khoa')}) AS hv
    FROM (SELECT DISTINCT y.id FROM lenh_chuyen_lop x JOIN lenh_chuyen_lop y ON y.lop_nguon_id = x.lop_nguon_id AND y.ngay_ra_lenh = x.ngay_ra_lenh WHERE x.id IN (SELECT value FROM json_each(?1))) l
    JOIN tasks t ON t.tuyen_loai = 'chuyen_lop' AND t.tuyen_khoa = l.id JOIN lenh_chuyen_lop k ON k.id = l.id JOIN classes c ON c.id = k.lop_nguon_id
    ORDER BY t.progress IN ('done', 'stopped'), t.id DESC`).all(JSON.stringify([...new Set(lenhIds)]), p.userId) as (ViecChinhTd & { con_lam: number; note: string | null; lop_nguon_id: number; ngay_ra_lenh: string; lop_cu: string; co_tep: number; hv: string })[];
  const moDuoc = (t: (typeof viec)[number]) => (t.con_lam === 1 && ((JSON.parse(t.tvv_hv ?? '[]') as number[]).includes(p.userId) || !!theoDoiViecChinh([t], true).get(t.id)?.some((x) => x.u === p.userId))) || xemDuocDongViec(p, t);   // TVV của HV: 0 câu thêm
  const lan = new Set<string>(), theoLop = new Map<number, { lop: string; hv: LenhLo[]; viec: { id: number; chu: string }[]; tep: AttachmentRow[] }>(), homNay = demoToday();
  for (const t of viec) {
    const khoa = `${t.lop_nguon_id}:${t.ngay_ra_lenh}`;   // một lần chuyển một việc chính, như `khungChinh`
    if (lan.has(khoa)) continue;
    lan.add(khoa);
    if (!moDuoc(t)) continue;
    const m = theoLop.get(t.lop_nguon_id) ?? { lop: t.lop_cu, hv: [], viec: [], tep: [] };
    theoLop.set(t.lop_nguon_id, m);
    m.hv.push(...(JSON.parse(t.hv) as LenhLo[]).filter(lenhDemHv));
    const chu = chuNguoiGo(t.note);
    if (chu) m.viec.push({ id: t.id, chu });
    if (t.co_tep) m.tep.push(...(moTaChinhCua('van_hanh', t.id)?.tep ?? []));
  }
  return [...theoLop.values()].filter((m) => m.hv.length || m.viec.length || m.tep.length).map((m) => ({
    lop: m.lop, chu: m.viec.map((x) => x.chu).join('\n') || null, tep: m.tep, ...(m.viec.length ? { viec: m.viec } : {}),
    /* Một HV hai lần chuyển ở cùng lớp cũ: quyết định sau. */
    ds: [...new Map([...m.hv].sort((a, b) => a.id - b.id).map((x) => [x.sid, x])).values()]
      .sort((a, b) => soSanhLop({ code: a.lop, branchId: a.cn }, { code: b.lop, branchId: b.cn }) || soTenViet(a.ten, b.ten)).map((x) => ({ ten: x.ten, lopMoi: x.lop, tuan: tuanLich(x.tuan, homNay) })),
  })).sort((a, b) => a.lop.localeCompare(b.lop, 'vi', { numeric: true }));
}
