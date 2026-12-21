/**
 * Đợt 3 (PR-83 · N287 ③): NGƯỜI CỦA một việc TÍNH LÚC ĐỌC (`viec_khoa`) — người phụ trách được giao (ghi đè `phu_trach_id`) hoặc người theo dõi
 * (`viec_theo_doi`, cùng loại). Tệp LÁ (chỉ db): cổng đọc của từng việc gọi CHỈ khi quyền sẵn có đã hỏng, mẫu khoá dựng từ tham số của chính yêu cầu
 * (lớp, đợt, tuần…), không nhận khoá từ web. Case không ở đây (theo dõi Case gắn id Case — `laTheoDoi` ở `theoDoiViec.ts`).
 */
import { db } from '../db.ts';

export type VaiCuaViec = 'phu_trach' | 'theo_doi';

/**
 * Các khoá loại `loai` khớp mẫu GLOB `mau` (vd `score:5|mock|p12|u*`) mà `uid` là người phụ trách / theo dõi. Một câu (chỉ mục `uq_viec_khoa`, tiền tố cố định).
 * Mẫu chỉ ghép số và tên loại của máy chủ — không có `[` / `?` từ người dùng. Theo dõi dòng nhắc (Khai bậc, Kỳ vọng…) lưu loai `k:{loại}` (Việc 8).
 */
export function khoaCuaNguoi(uid: number, loai: readonly string[], mau: string): { loai: string; khoa: string; vai: VaiCuaViec }[] {
  return db().prepare(`SELECT k.loai, k.khoa, CASE WHEN k.phu_trach_id IS ?1 THEN 'phu_trach' ELSE 'theo_doi' END AS vai FROM viec_khoa k
     WHERE k.loai IN (SELECT value FROM json_each(?2)) AND k.khoa GLOB ?3
       AND (k.phu_trach_id IS ?1 OR EXISTS (SELECT 1 FROM viec_theo_doi t WHERE t.loai IN (k.loai, 'k:' || k.loai) AND t.ref_id = k.id AND t.user_id = ?1))`)
    .all(uid, JSON.stringify(loai), mau) as { loai: string; khoa: string; vai: VaiCuaViec }[];
}

/** Vai của `uid` ở đúng một khoá (khoá máy chủ dựng, không ký tự GLOB); người phụ trách thắng người theo dõi. null = không phải người của việc. */
export function laNguoiCuaKhoa(uid: number, loai: string, khoa: string): VaiCuaViec | null {
  return khoaCuaNguoi(uid, [loai], khoa)[0]?.vai ?? null;
}

/** `uid` đang theo dõi Case `caseId` (`viec_theo_doi` loai `case`, ref = id Case). Một câu. */
export const laTheoDoiCase = (uid: number, caseId: number): boolean =>
  !!db().prepare(`SELECT 1 FROM viec_theo_doi WHERE loai = 'case' AND ref_id = ? AND user_id = ?`).get(caseId, uid);

/** Đợt 3 · Việc 10: có dòng `viec_khoa` / cờ Khẩn nào dưới mẫu GLOB (tiền tố cố định do máy chủ dựng) — một câu, theo chỉ mục khoá. */
export const coGanKhoa = (loai: string, mau: string): boolean =>
  !!db().prepare(`SELECT 1 AS c WHERE EXISTS (SELECT 1 FROM viec_khoa WHERE loai = ?1 AND khoa GLOB ?2) OR EXISTS (SELECT 1 FROM viec_khan_dong WHERE khoa GLOB ?2)`).get(loai, mau);

/**
 * Đợt 3 · Việc 10: khoá việc tính lúc đọc đổi (sửa hạn cả dòng Theo dõi BC PH → `bc-dot:{cn}:{hạn}:…`). Theo dõi · Mô tả · lịch sử · việc con gắn `viec_khoa.id`:
 *   · dòng cũ hết, khoá mới chưa có dòng → đổi khoá (giữ id) — Hoàn tác đổi ngược lại;
 *   · khoá mới đã có dòng (hai dòng thành một) → chuyển hết sang đó: theo dõi gộp, Mô tả mới hơn thắng, việc con + lịch sử chuyển;
 *   · dòng cũ còn (Hoàn tác tách lại một phần) → dòng mới nhận bản sao theo dõi + Mô tả, việc con ở lại.
 * Khẩn (`viec_khan_dong`: khoá + hạn lúc bật) theo cùng, với hạn mới. Gọi TRONG giao dịch của việc đổi. `moi` chỉ gọi khi khoá cũ có gắn gì (thường: 1 câu, không gọi).
 */
export function doiKhoa(loai: string, cu: { khoa: string; han: string | null }, moi: () => { khoa: string; han: string | null; cuCon: boolean } | null): 'doi' | 'gop' | 'chep' | null {
  const c = db();
  const r = c.prepare(`SELECT (SELECT id FROM viec_khoa WHERE loai = ?1 AND khoa = ?2) AS id, EXISTS (SELECT 1 FROM viec_khan_dong WHERE khoa = ?2 AND han IS ?3) AS khan`)
    .get(loai, cu.khoa, cu.han) as { id: number | null; khan: number };
  if (!r.id && !r.khan) return null;
  const m = moi();
  if (!m || m.khoa === cu.khoa) return null;
  if (r.khan) {
    c.prepare(`INSERT INTO viec_khan_dong (khoa, han, boi, luc) SELECT ?1, ?2, boi, luc FROM viec_khan_dong WHERE khoa = ?3 ON CONFLICT(khoa) DO NOTHING`).run(m.khoa, m.han, cu.khoa);
    if (!m.cuCon) c.prepare('DELETE FROM viec_khan_dong WHERE khoa = ?').run(cu.khoa);
  }
  if (!r.id) return null;
  const b = (c.prepare('SELECT id FROM viec_khoa WHERE loai = ? AND khoa = ?').get(loai, m.khoa) as { id: number } | undefined)?.id;
  if (!b && !m.cuCon) { c.prepare('UPDATE viec_khoa SET khoa = ? WHERE id = ?').run(m.khoa, r.id); return 'doi'; }
  const den = b ?? (c.prepare(`INSERT INTO viec_khoa (loai, khoa, tao_luc, phu_trach_id, branch_id, giao_boi, giao_luc, nhan, lop_id, hv_id)
    SELECT loai, ?1, tao_luc, phu_trach_id, branch_id, giao_boi, giao_luc, nhan, lop_id, hv_id FROM viec_khoa WHERE id = ?2 RETURNING id`).get(m.khoa, r.id) as { id: number }).id;
  const LOAI = `loai IN (?1, 'k:' || ?1)`;   // theo dõi / Mô tả / lịch sử dòng nhắc lưu loai `k:{loại}`; lịch sử Phụ trách theo loại
  c.prepare(`INSERT INTO viec_theo_doi (loai, ref_id, user_id, nguon, them_boi, luc) SELECT loai, ?3, user_id, nguon, them_boi, luc FROM viec_theo_doi WHERE ${LOAI} AND ref_id = ?2
    ON CONFLICT(loai, ref_id, user_id) DO NOTHING`).run(loai, r.id, den);
  c.prepare(`INSERT INTO viec_mo_ta (loai, ref_id, noi_dung, sua_boi, sua_luc) SELECT loai, ?3, noi_dung, sua_boi, sua_luc FROM viec_mo_ta WHERE ${LOAI} AND ref_id = ?2 AND true
    ON CONFLICT(loai, ref_id) DO UPDATE SET noi_dung = excluded.noi_dung, sua_boi = excluded.sua_boi, sua_luc = excluded.sua_luc WHERE excluded.sua_luc > viec_mo_ta.sua_luc`).run(loai, r.id, den);
  if (m.cuCon) return 'chep';
  c.prepare(`UPDATE tasks SET cha_id = ? WHERE cha_loai = 'khoa' AND cha_id = ?`).run(den, r.id);
  c.prepare(`UPDATE viec_giao_lan SET ref_id = ?3 WHERE ${LOAI} AND ref_id = ?2`).run(loai, r.id, den);
  c.prepare(`DELETE FROM viec_theo_doi WHERE ${LOAI} AND ref_id = ?2`).run(loai, r.id);
  c.prepare(`DELETE FROM viec_mo_ta WHERE ${LOAI} AND ref_id = ?2`).run(loai, r.id);
  c.prepare('DELETE FROM viec_khoa WHERE id = ?').run(r.id);
  return 'gop';
}
