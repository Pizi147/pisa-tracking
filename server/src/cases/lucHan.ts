import { DS_JSON, db, theoLoJson } from '../db.ts';
import { HOAT_DONG_O } from '../worklist/hieuLuc.ts';

/**
 * N83 — HÀM CHUNG "người giữ lúc hạn" (PTA 01/12: Kết quả PA, Mini Test, Ý thức, Hỏi tình hình): việc có hạn TRƯỚC `ngay` (chưa xong) thuộc GV môn `mon`
 * (null = GVCN; `writing1/2` → ô `writing` khi lớp không tách) của lớp em học NGÀY HẠN, theo phân công hiệu lực ngày đó (cả dòng đã kết thúc). Người đó không
 * còn vai Ở CHI NHÁNH CỦA LỚP LÚC HẠN (nghỉ, hoặc đã sang chi nhánh khác — PTA rà #2499, như `HOAT_DONG_O`) / lớp lúc hạn không ai → không có khoá (nơi gọi giữ người hôm nay — N69). Hạn chưa tới → bỏ qua. Một câu mỗi lô em, chỉ khi có việc quá hạn.
 */
export function nguoiLucHan<K>(rows: readonly { k: K; sid: number; han: string; mon: string | null }[], ngay: string): Map<K, number> {
  const out = new Map<K, number>();
  const qua = rows.filter((r) => r.han.slice(0, 10) < ngay);
  if (!qua.length) return out;
  const theoEm = new Map<number, any[]>();
  theoLoJson([...new Set(qua.map((x) => x.sid))], (json) => {
    for (const d of db().prepare(`SELECT e.student_id, e.class_id, substr(e.started_at, 1, 10) AS tu, substr(e.ended_at, 1, 10) AS den,
          ta.user_id, ta.skill, ta.is_core, ta.effective_from, ta.effective_to,
          ${HOAT_DONG_O('ta.user_id', 'c.branch_id')} AS con_lam
        FROM enrollments e JOIN teacher_assignments ta ON ta.class_id = e.class_id AND ta.status IN ('active', 'ended') JOIN classes c ON c.id = e.class_id
       WHERE e.student_id IN (${DS_JSON}) ORDER BY ta.id`).all(json) as any[]) (theoEm.get(d.student_id) ?? theoEm.set(d.student_id, []).get(d.student_id)!).push(d);
  });
  for (const r of qua) {
    const han = r.han.slice(0, 10);
    const ds = (theoEm.get(r.sid) ?? []).filter((d) => d.tu <= han && (!d.den || d.den > han) && d.effective_from <= han && (!d.effective_to || d.effective_to >= han));
    const w = r.mon === 'writing1' || r.mon === 'writing2';
    const ai = r.mon === null ? ds.find((d) => d.is_core) : ds.find((d) => !d.is_core && d.skill === r.mon) ?? (w ? ds.find((d) => !d.is_core && d.skill === 'writing') : undefined);
    if (ai?.con_lam) out.set(r.k, ai.user_id);
  }
  return out;
}
