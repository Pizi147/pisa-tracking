/**
 * N220 (chủ SP 14/12): HỆ VIỆC = một việc chính + mọi việc con. Ai phụ trách / giao / theo dõi (gồm "@") BẤT KỲ việc nào trong hệ thì đọc + viết bình luận ở mọi khu
 * của hệ. CHỈ bình luận — không mở xem / sửa việc. Hệ: cây việc tay · SOS của một lượt · Chuyển lớp · Đổi GV · việc máy kèm việc con giao tay.
 * Chưa phải hệ (không việc chính): Vi phạm, Tình hình học tập, Sửa cấp bậc, Case. Chỉ gọi khi cổng đọc việc đã từ chối — người cũ không tốn thêm câu nào.
 */
import { db } from '../db.ts';
import { chaCuaLuot } from '../yThuc/sosCha.ts';
import { khoaCuaViec, nguoiCuaTuyen } from '../yThuc/tuyen.ts';
import { LENH_VC_SQL, TVV_VC_SQL, tuyenCua } from './tuyenChinh.ts';
import { theoDoiMacDinh } from './theoDoiMacDinh.ts';
import { khungCuaViec, nguoiCuaViec, type LoaiGiao } from './giaoViec.ts';
import type { LoaiBinhLuan } from './binhLuan.ts';

type Khoa = [string, number];
/** `ids` = mọi người trong hệ (còn vai ở chi nhánh `cn` của việc chính); `qua` (N287) = người được CHỌN TAY — phụ trách, thêm tay, "@" — không xét chi nhánh. */
export type He = { ids: ReadonlySet<number>; qua: ReadonlySet<number>; cn: number | null };
type Goc = { sos: number } | { khung: number[] } | { cay: number } | { viec: [LoaiGiao, number] };

function gocCua(loai: LoaiBinhLuan, id: number): Goc | null {
  if (loai === 'case' || loai === 'ky_vong' || loai === 'khai_bac' || loai === 'ngay_thi' || loai === 'bc_ph_dot') return null;   // PR-38c: việc chỉ xem (LOAI_CHI_XEM) + dòng nhắc (Đợt 7) không có hệ việc
  if (loai === 'sos') return { sos: id };
  if (loai === 'van_hanh') {
    const r = db().prepare(`WITH RECURSIVE len_(id) AS (SELECT ?1 UNION SELECT t.parent_task_id FROM tasks t JOIN len_ ON t.id = len_.id WHERE t.parent_task_id IS NOT NULL)
        SELECT t.id, t.cha_loai, t.cha_id, t.tuyen_loai FROM len_ JOIN tasks t ON t.id = len_.id WHERE t.parent_task_id IS NULL`).get(id) as any;
    if (!r) return null;
    if (r.cha_loai === 'khoa') return { cay: r.id };   // Đợt 3 · Việc 9: việc con của dòng nhắc — hệ = cây việc tay (dòng nhắc không có hệ việc)
    if (r.cha_loai) return gocCua(r.cha_loai, r.cha_id);
    return r.tuyen_loai === 'chuyen_lop' || r.tuyen_loai === 'doi_gv' ? { khung: [r.id] } : { cay: r.id };
  }
  if (loai === 'phoi_hop' || loai === 'meeting' || loai === 'bao_ph') {
    const k = khoaCuaViec(loai, id);
    if (k?.loai === 'phoi_hop') return { sos: Number(k.khoa) };
  }
  const khung = khungCuaViec(loai, id);
  return khung.length ? { khung } : { viec: [loai, id] };
}

/* Việc tay dưới các khoá `?1` (cha_loai, cha_id) + các việc `?2` và mọi con / cháu. */
const CAY = `WITH RECURSIVE cay_(id) AS (
    SELECT t.id FROM json_each(?1) j CROSS JOIN tasks t ON t.cha_loai = json_extract(j.value, '$[0]') AND t.cha_id = json_extract(j.value, '$[1]')
    UNION SELECT value FROM json_each(?2)
    UNION SELECT t.id FROM tasks t JOIN cay_ ON t.parent_task_id = cay_.id)
  SELECT t.id, t.assignee_user_id AS a, t.created_by AS b, t.branch_id AS cn FROM cay_ JOIN tasks t ON t.id = cay_.id`;
/* Theo dõi (gồm "@") + người đã giao của mọi việc trong hệ — MỘT câu. N287: `qua` = thêm tay / được nhắc. */
const THEO_DOI = `SELECT t.user_id AS u, t.nguon IN ('tay', 'tag') AS qua FROM json_each(?1) j CROSS JOIN viec_theo_doi t ON t.loai = json_extract(j.value, '$[0]') AND t.ref_id = json_extract(j.value, '$[1]')
  UNION SELECT l.boi, 0 FROM json_each(?1) j CROSS JOIN viec_giao_lan l ON l.loai = json_extract(j.value, '$[0]') AND l.ref_id = json_extract(j.value, '$[1]') AND l.truong = 'phu_trach'
  UNION SELECT h.actor_user_id, 0 FROM json_each(?1) j CROSS JOIN task_history h ON json_extract(j.value, '$[0]') = 'van_hanh' AND h.task_id = json_extract(j.value, '$[1]') AND h.field = 'assignee_user_id'`;

/** Người của hệ chứa việc `(loai, id)`; null = việc không thuộc hệ nào. */
export function heCua(loai: LoaiBinhLuan, id: number): He | null {
  let g = gocCua(loai, id);
  if (!g) return null;
  const ids = new Set<number>(); const qua = new Set<number>();
  const them = (...us: (number | null | undefined)[]) => { for (const u of us) if (u) ids.add(u); };
  const giao = (...us: (number | null | undefined)[]) => { for (const u of us) if (u) { ids.add(u); qua.add(u); } };
  const khoa: Khoa[] = [];
  let cn: number | null = null;
  let goc: number[] = [];   // việc chính là việc tay (cây / khung tuyến)
  if ('sos' in g) {
    const c = chaCuaLuot([g.sos]).get(g.sos);
    if (!c) { if (loai === 'sos' || loai === 'van_hanh') return null; g = { viec: [loai as LoaiGiao, id] }; }
    else {
      cn = c.branchId;
      const tu = nguoiCuaTuyen([{ loai: 'phoi_hop', khoa: String(g.sos) }]);
      giao(c.phuTrach?.id, ...tu.qua); them(...c.theoDoi.map((t) => t.id), ...tu.ids);
      khoa.push(['sos', g.sos], ...tu.viec);
    }
  }
  if ('khung' in g) {
    /* Nhiều khung khi việc hỏi là việc chung của lớp → người = hợp các hệ chứa nó (cùng lớp nguồn nên cùng chi nhánh). Một lô câu, không theo số khung. */
    const ds = db().prepare(`SELECT t.id, t.branch_id AS cn, t.class_id, t.tuyen_loai, t.tuyen_khoa, t.assignee_user_id AS a, ${LENH_VC_SQL('t')} AS lenh, ${TVV_VC_SQL('t')} AS tvv
        FROM tasks t WHERE t.id IN (SELECT value FROM json_each(?))`).all(JSON.stringify(g.khung)) as any[];
    cn = ds[0].cn; goc = g.khung;
    const tu = nguoiCuaTuyen(ds.map((t) => tuyenCua(t.tuyen_loai, t.tuyen_khoa)));
    const lop = [...new Set(ds.flatMap((t) => [t.class_id, ...JSON.parse(t.lenh ?? '[]') as number[]]))];
    giao(...ds.map((t) => t.a), ...tu.qua); them(...tu.ids, ...theoDoiMacDinh({ nhom: 'van_hanh_lop', cn, lop, tvv: ds.flatMap((t) => JSON.parse(t.tvv) as number[]), giu: [], tru: [] }).map((x) => x.u));
    khoa.push(...tu.viec);
    /* Bàn giao môn: bước tuyến mang id LỚP, khu bình luận theo dòng `viec_ban_giao_mon`. */
    if (ds[0].tuyen_loai === 'chuyen_lop') for (const r of db().prepare('SELECT id, phu_trach_id AS pt FROM viec_ban_giao_mon WHERE lop_id IN (SELECT value FROM json_each(?))').all(JSON.stringify(lop)) as { id: number; pt: number | null }[]) { khoa.push(['ban_giao_mon', r.id]); giao(r.pt); }
  }
  if ('cay' in g) goc = [g.cay];
  if ('viec' in g) khoa.push(g.viec);
  const cay = db().prepare(CAY).all(JSON.stringify(khoa), JSON.stringify(goc)) as { id: number; a: number | null; b: number | null; cn: number | null }[];
  if ('viec' in g) {
    if (!cay.length) return null;   // một việc đứng lẻ: cổng đọc việc đã đủ
    const v = nguoiCuaViec(g.viec[0], g.viec[1]);
    cn = v.cn; giao(...v.pt); them(...v.ids);
  }
  for (const r of cay) { giao(r.a); them(r.b); khoa.push(['van_hanh', r.id]); if ('cay' in g && r.id === g.cay) cn = r.cn; }
  for (const r of db().prepare(THEO_DOI).all(JSON.stringify(khoa)) as { u: number | null; qua: number }[]) (r.qua ? giao : them)(r.u);
  return { ids, qua, cn };
}
