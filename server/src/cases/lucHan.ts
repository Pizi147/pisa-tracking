import { LO_JSON, db } from '../db.ts';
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
  /* N201: lọc ngày hạn + môn ngay trong câu, mỗi bộ (em, ngày hạn, môn) một lần — trước kéo cả lịch sử ghi danh × phân công của em (vài trăm dòng ở /my-work).
     Câu chỉ bớt dòng chắc chắn không khớp; lọc JS dưới giữ nguyên nên người chọn không đổi. */
  const bo = new Map<string, [number, string, string | null]>();
  for (const r of qua) { const t: [number, string, string | null] = [r.sid, r.han.slice(0, 10), r.mon]; bo.set(JSON.stringify(t), t); }
  const khoaBo = [...bo.keys()], dsBo = [...bo.values()], theoBo = new Map<string, any[]>();
  for (let goc = 0; goc < dsBo.length; goc += LO_JSON) {
    for (const d of db().prepare(`SELECT j.key AS i, substr(e.started_at, 1, 10) AS tu, substr(e.ended_at, 1, 10) AS den,
          ta.user_id, ta.skill, ta.is_core, ta.effective_from, ta.effective_to,
          ${HOAT_DONG_O('ta.user_id', 'c.branch_id')} AS con_lam
        FROM json_each(?) j JOIN enrollments e ON e.student_id = json_extract(j.value, '$[0]')
          AND substr(e.started_at, 1, 10) <= json_extract(j.value, '$[1]') AND (COALESCE(e.ended_at, '') = '' OR substr(e.ended_at, 1, 10) > json_extract(j.value, '$[1]'))
        JOIN teacher_assignments ta ON ta.class_id = e.class_id AND ta.status IN ('active', 'ended')
          AND ta.effective_from <= json_extract(j.value, '$[1]') AND (COALESCE(ta.effective_to, '') = '' OR ta.effective_to >= json_extract(j.value, '$[1]'))
          AND (CASE WHEN json_extract(j.value, '$[2]') IS NULL THEN COALESCE(ta.is_core, 0) != 0 ELSE ta.skill IN (json_extract(j.value, '$[2]'), 'writing') END)
        JOIN classes c ON c.id = e.class_id
       ORDER BY ta.id`).all(JSON.stringify(dsBo.slice(goc, goc + LO_JSON))) as any[]) {
      const k = khoaBo[goc + d.i];
      (theoBo.get(k) ?? theoBo.set(k, []).get(k)!).push(d);
    }
  }
  for (const r of qua) {
    const han = r.han.slice(0, 10);
    const ds = (theoBo.get(JSON.stringify([r.sid, han, r.mon])) ?? []).filter((d) => d.tu <= han && (!d.den || d.den > han) && d.effective_from <= han && (!d.effective_to || d.effective_to >= han));
    const w = r.mon === 'writing1' || r.mon === 'writing2';
    const ai = r.mon === null ? ds.find((d) => d.is_core) : ds.find((d) => !d.is_core && d.skill === r.mon) ?? (w ? ds.find((d) => !d.is_core && d.skill === 'writing') : undefined);
    if (ai?.con_lam) out.set(r.k, ai.user_id);
  }
  return out;
}
