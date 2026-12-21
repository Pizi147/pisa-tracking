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
