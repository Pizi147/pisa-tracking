/**
 * EM CHUYỂN LỚP — ĐẶT LẠI HẠN VIỆC TUYẾN CASE (chủ SP 10/11, spec sổ nghĩa vụ 1.2 b): "GV lớp cũ chịu việc nếu quá hạn thì tính quá hạn, sang GV mới reset lại hạn
 * theo luật và để GV mới làm, còn nếu GV cũ chưa làm mà chưa đến hạn thì thôi không tính, nhưng sang GV mới cũng reset lại hạn".
 * Gọi ngay sau khi Case đổi chủ vì chuyển lớp (ba đường: `doiChuTheoLopMoi` K8, lộ trình `luatLoTrinh`, cuối khoá `cuoiKhoa`). Việc còn mở của Case
 * (cùng điều kiện đặt lại hạn `viecCaseQuaHan`) → hạn MỚI theo luật của loại việc tính từ ngày chuyển:
 *   Xác nhận / Mô tả Case, Xác nhận PA — `hanXacNhan(ngày, mức SOS)` · Thêm PA — `planDueDate(ngày, mức gấp)` · Kết quả PA — `hanKyGhiKetQua(ngày)`.
 * Mỗi việc một dòng `viec_han_lan` (loai `chuyen_lop:<cột>`, hạn cũ → mới, `nguoi_cu`, `ngay`) — sổ nghĩa vụ dựng dòng "GV cũ" từ đây (quá hạn lúc chuyển → Chưa làm,
 * chưa tới hạn → không tính `chuyen-lop`). N83 (chủ SP 02/12): kỳ Kết quả PA đã quá hạn lúc chuyển KHÔNG đặt lại (giữ người lúc hạn). Mini Test không đặt lại (người giữ là GVCN lớp đang học — đi theo em).
 */
import { db } from '../db.ts';
import { nowIso } from '../util.ts';
import { demoToday } from '../demoConfig.ts';
import { CASE_CATEGORY_SKILL, caseTopicLabel, hanKyGhiKetQua, planDueDate, urgencyFromSos } from '../../../shared/domain/index.ts';
import { notify } from '../platform/audit.ts';
import { hanXacNhan } from '../../../shared/domain/sosV4.ts';
import { viecCaseQuaHan } from '../migrate/prResetHanCase.ts';

const COT = {
  'reset_case:han_xac_nhan': ['sos_cases', 'han_xac_nhan', 'chuyen_lop:han_xac_nhan'],
  'reset_case:han_them_pa': ['sos_cases', 'han_them_pa', 'chuyen_lop:han_them_pa'],
  'reset_case:action_due': ['case_interventions', 'action_due', 'chuyen_lop:action_due'],
} as const;

export function datLaiHanKhiChuyenLop(ds: readonly { caseId: number; nguoiCu: number | null }[], ngay: string, boi: number | null, luc = nowIso()): number {
  if (!ds.length) return 0;
  const conn = db();
  const cu = new Map(ds.map((x) => [x.caseId, x.nguoiCu]));
  const ca = new Map((conn.prepare(`SELECT sc.id, sc.sos_level, sc.urgency, COALESCE(cl.is_fast_track, 1) AS ft FROM sos_cases sc
      LEFT JOIN assessment_attempts a ON a.id = sc.attempt_id LEFT JOIN classes cl ON cl.id = a.class_id WHERE sc.id IN (SELECT value FROM json_each(?))`)
    .all(JSON.stringify([...cu.keys()])) as any[]).map((r) => [r.id as number, r]));
  const paCua = new Map((conn.prepare(`SELECT id, case_id, so_buoi FROM case_interventions WHERE case_id IN (SELECT value FROM json_each(?))`)
    .all(JSON.stringify([...cu.keys()])) as any[]).map((r) => [r.id as number, r as { case_id: number; so_buoi: number | null }]));
  /* Theo lô (số câu không theo số Case): gom đổi theo (bảng, cột), một UPDATE mỗi cột + một INSERT nhật ký. */
  const doi = new Map<string, [number, string][]>();
  const nhatKy: unknown[][] = [];
  for (const v of viecCaseQuaHan(conn, ngay, [...cu.keys()])) {
    if (!(v.loai in COT)) continue;
    /* N83 (chủ SP 02/12): kỳ Kết quả PA ĐÃ QUÁ HẠN lúc chuyển giữ hạn cũ — việc của người giữ lúc hạn (`nguoiGiuKetQua`), GV mới không nhận. */
    if (v.loai === 'reset_case:action_due' && v.han < ngay) continue;
    const [bang, cot, loai] = COT[v.loai as keyof typeof COT];
    const caseId = v.loai === 'reset_case:action_due' ? paCua.get(v.id)!.case_id : v.id;
    const c = ca.get(caseId);
    const moi = v.loai === 'reset_case:han_xac_nhan' ? hanXacNhan(ngay, { sosLevel: c?.sos_level ?? null, urgency: c?.urgency ?? null, thuong: c ? !c.ft : false })
      : v.loai === 'reset_case:han_them_pa' ? planDueDate(ngay, c?.urgency ?? urgencyFromSos(c?.sos_level ?? null))
      : hanKyGhiKetQua(ngay, null, paCua.get(v.id)?.so_buoi);   // rà #2561: PA 1 buổi → kỳ 1 tuần
    if (moi === v.han) continue;
    const k = `${bang}.${cot}`;
    (doi.get(k) ?? doi.set(k, []).get(k)!).push([v.id, moi]);
    nhatKy.push([loai, v.id, v.han, moi, boi, luc, cu.get(caseId) ?? null, ngay]);
  }
  for (const [k, ds] of doi) {
    const [bang, cot] = k.split('.');
    conn.prepare(`UPDATE ${bang} SET ${cot} = (SELECT json_extract(j.value, '$[1]') FROM json_each(?1) j WHERE json_extract(j.value, '$[0]') = ${bang}.id)
      WHERE id IN (SELECT json_extract(value, '$[0]') FROM json_each(?1))`).run(JSON.stringify(ds));
  }
  /* N83: mốc chuyển của MỌI Case đổi chủ (`chuyen_lop:moc`, không hạn) — sổ nghĩa vụ chia người theo ngày (`chuLuc`) cả khi không việc nào đặt lại hạn. */
  for (const [caseId, nguoi] of cu) nhatKy.push(['chuyen_lop:moc', caseId, null, ngay, boi, luc, nguoi, ngay]);   // han_moi NOT NULL: ngày chuyển
  if (nhatKy.length) {
    conn.prepare(`INSERT INTO viec_han_lan (loai, viec_id, han_cu, han_moi, mac_dinh, boi, luc, nguoi_cu, ngay)
      SELECT json_extract(value, '$[0]'), json_extract(value, '$[1]'), json_extract(value, '$[2]'), json_extract(value, '$[3]'), 0,
             json_extract(value, '$[4]'), json_extract(value, '$[5]'), json_extract(value, '$[6]'), json_extract(value, '$[7]') FROM json_each(?)`).run(JSON.stringify(nhatKy));
  }
  return nhatKy.filter((x) => x[0] !== 'chuyen_lop:moc').length;
}

/**
 * N83 (chủ SP 02/12, PTA 01/12): Case còn bước tuyến Case (Mô tả / Xác nhận Case, Thêm PA, Xác nhận PA) có hạn TRƯỚC mốc đổi người (`moc`) mà chưa xong —
 * bước đó thuộc người giữ lúc hạn: lần đổi GV không chuyển Case này (quét sau hạn `chuyenCaseSauHan` chuyển khi bước quá hạn đã xong). Một lượt đọc cho cả lô.
 */
export function caseCoBuocQuaHan(caseIds: readonly number[], moc: string): Set<number> {
  if (!caseIds.length) return new Set();
  return new Set(viecCaseQuaHan(db(), moc, caseIds, true).filter((v) => v.han < moc).map((v) => v.id));
}

/**
 * N83 (chủ SP 02/12, PTA 01/12): Case GIỮ ở GV cũ khi chuyển lớp / đổi GV vì còn bước tuyến Case quá hạn trước mốc → một dòng "chờ chuyển" (`viec_han_lan`
 * loai `cho_chuyen`, `viec_id` = Case, `nguoi_cu`, `ngay` = mốc; không hạn — sổ nghĩa vụ không đọc loại này). Một Case một dòng (dòng cũ thay bằng dòng mới).
 */
export function henChuyenCase(ds: readonly { caseId: number; nguoiCu: number; moc: string;
  /** Người nhận CHỌN TAY lúc chuyển lớp (`d.nguoiNhan`, PTA rà #2475) — ưu tiên khi bàn giao; không có → chọn theo lớp. */ nguoiMoi?: number | null }[], boi: number | null, luc = nowIso()): void {
  if (!ds.length) return;
  const j = JSON.stringify(ds.map((x) => [x.caseId, x.nguoiCu, x.moc, x.nguoiMoi ?? null]));
  const conn = db();
  conn.prepare(`DELETE FROM viec_han_lan WHERE loai = 'cho_chuyen' AND viec_id IN (SELECT json_extract(value, '$[0]') FROM json_each(?))`).run(j);
  conn.prepare(`INSERT INTO viec_han_lan (loai, viec_id, han_cu, han_moi, mac_dinh, boi, luc, nguoi_cu, ngay, nguoi_moi)
    SELECT 'cho_chuyen', json_extract(value, '$[0]'), NULL, json_extract(value, '$[2]'), 0, ?, ?, json_extract(value, '$[1]'), json_extract(value, '$[2]'), json_extract(value, '$[3]')
      FROM json_each(?)`).run(boi, luc, j);
}

/**
 * N83: bàn giao Case "chờ chuyển" (`henChuyenCase`) khi KHÔNG còn bước quá hạn trước mốc: chủ mới theo lớp em ĐANG học (`chuTheoLop` = luật `suggestCaseOwner`: GV môn → GVCN — như
 * chuyển lớp K8 / đổi GV), lịch sử + thông báo. Case đã đóng / chủ đã đổi tay / không ai nhận ở lớp mới → bỏ dòng chờ (không giữ mãi). Gọi NGAY trong đường ghi
 * bước Case (`caseIds`) và ở lượt quét khi đọc (không truyền: mọi dòng chờ — chỉ mục `idx_viec_han_lan`, thường 0 dòng). Trả số Case đã chuyển.
 */
export function banGiaoCaseCho(caseIds?: readonly number[], luc = nowIso()): number {
  const conn = db();
  const cho = conn.prepare(`SELECT h.id AS hid, h.viec_id AS case_id, h.nguoi_cu, h.ngay, sc.owner_user_id,
        CASE WHEN EXISTS (SELECT 1 FROM users u JOIN user_roles ur ON ur.user_id = u.id WHERE u.id = h.nguoi_moi AND u.status = 'active' AND u.deleted_at IS NULL
                            AND ur.status = 'active') THEN h.nguoi_moi END AS nguoi_chon, sc.status, sc.category, sc.topic, sc.goc_programme_code, s.full_name,
        (SELECT e.class_id FROM enrollments e WHERE e.student_id = s.id AND e.status IN ('active', 'paused') ORDER BY e.id DESC LIMIT 1) AS lop
      FROM viec_han_lan h JOIN sos_cases sc ON sc.id = h.viec_id LEFT JOIN students s ON s.id = sc.student_id
     WHERE h.loai = 'cho_chuyen'${caseIds ? ' AND h.viec_id IN (SELECT value FROM json_each(?))' : ''}`).all(...(caseIds ? [JSON.stringify(caseIds)] : [])) as any[];
  if (!cho.length) return 0;
  const conQua = new Set<number>();
  const theoMoc = new Map<string, number[]>();
  for (const r of cho) if (r.status !== 'done' && r.owner_user_id === r.nguoi_cu) (theoMoc.get(r.ngay) ?? theoMoc.set(r.ngay, []).get(r.ngay)!).push(r.case_id);
  for (const [moc, ids] of theoMoc) for (const id of caseCoBuocQuaHan(ids, moc)) conQua.add(id);
  let n = 0;
  const bo: number[] = [];
  const doiChu: { caseId: number; nguoiCu: number | null }[] = [];
  for (const r of cho) {
    if (conQua.has(r.case_id)) continue;   // GV cũ chưa làm xong bước quá hạn — còn chờ
    bo.push(r.hid);
    if (r.status === 'done' || r.owner_user_id !== r.nguoi_cu) continue;
    const moi = r.nguoi_chon ?? chuTheoLop(r.lop ?? null, r.category ?? null);   // PTA rà #2475: người nhận chọn tay (còn làm) trước
    if (moi === null || moi === r.owner_user_id) continue;
    if (conn.prepare('UPDATE sos_cases SET owner_user_id = ?, updated_at = ? WHERE id = ? AND owner_user_id = ?').run(moi, luc, r.case_id, r.owner_user_id).changes !== 1) continue;
    conn.prepare(`INSERT INTO sos_case_history (case_id, field, old_value, new_value, actor_user_id, created_at) VALUES (?, 'owner_user_id', ?, ?, NULL, ?)`)
      .run(r.case_id, String(r.owner_user_id), String(moi), luc);
    notify({ userId: moi, kind: 'case_giao', title: `Phụ trách Case ${r.topic ? caseTopicLabel(r.topic, r.goc_programme_code) : ''} · ${r.full_name ?? ''}`,
      entityType: 'sos_case', entityId: r.case_id, dedupKey: `case_giao:${r.case_id}` });
    doiChu.push({ caseId: r.case_id, nguoiCu: r.owner_user_id });
    n += 1;
  }
  if (bo.length) conn.prepare(`DELETE FROM viec_han_lan WHERE id IN (SELECT value FROM json_each(?))`).run(JSON.stringify(bo));
  /* Mốc chuyển cho sổ nghĩa vụ (`chuyen_lop:moc`): việc trước hôm nay của người cũ, việc sau của người mới. Bước chưa tới hạn giữ hạn sẵn có (không đặt lại). */
  if (doiChu.length) conn.prepare(`INSERT INTO viec_han_lan (loai, viec_id, han_cu, han_moi, mac_dinh, boi, luc, nguoi_cu, ngay)
    SELECT 'chuyen_lop:moc', json_extract(value, '$[0]'), NULL, ?, 0, NULL, ?, json_extract(value, '$[1]'), ? FROM json_each(?)`)
    .run(luc.slice(0, 10), luc, luc.slice(0, 10), JSON.stringify(doiChu.map((x) => [x.caseId, x.nguoiCu])));
  return n;
}

/** Cùng luật `suggestCaseOwner` (cases/owner.ts — không nhập để tránh vòng nạp module): GV đúng kỹ năng của hạng mục, không có → GVCN; người có vai còn hiệu lực ở chi nhánh lớp. */
function chuTheoLop(classId: number | null, category: string | null): number | null {
  if (!classId) return null;
  const ds = db().prepare(`SELECT ta.user_id, ta.skill, ta.is_core FROM teacher_assignments ta JOIN classes c ON c.id = ta.class_id
     WHERE ta.class_id = ?1 AND ta.status = 'active' AND ta.effective_from <= ?2 AND (ta.effective_to IS NULL OR ta.effective_to >= ?2)   -- hiệu lực hôm nay (như phanCongDangHieuLuc)
       AND EXISTS (SELECT 1 FROM user_roles ur WHERE ur.user_id = ta.user_id AND ur.status = 'active' AND (ur.branch_id IS NULL OR ur.branch_id = c.branch_id))
     ORDER BY ta.id`).all(classId, demoToday()) as { user_id: number; skill: string | null; is_core: number }[];
  const skill = CASE_CATEGORY_SKILL[category as string] ?? null;
  return ((skill ? ds.find((r) => r.skill === skill) : undefined) ?? ds.find((r) => r.is_core === 1))?.user_id ?? null;
}
