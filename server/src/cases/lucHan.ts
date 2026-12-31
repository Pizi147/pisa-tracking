import { LO_JSON, db } from '../db.ts';
import { HOAT_DONG_O } from '../worklist/hieuLuc.ts';
import { addDays } from '../util.ts';
import { headCua } from '../worklist/nguoiNhan.ts';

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

/**
 * N219 A3 (chủ SP 13/12 "ở lại GV cũ hết", khuôn 1.1): em RỜI lớp gốc của việc (chuyển / lớp kết thúc — `roi` = ngày ghi danh lớp đó kết thúc) TRƯỚC hạn, hoặc việc
 * không hạn → người giữ là người của lớp gốc NGÀY TRƯỚC KHI RỜI (cùng `nguoiLucHan`); hạn trước ngày rời → người lúc hạn như cũ. Không rời → hạn như cũ.
 * Nơi gọi: `nguoiLucHan` không ra ai (mất vai / lớp không ai) mà `roi` có → Head chi nhánh lớp gốc làm thay (`headCua`), không Head → thả (người giữ hôm nay).
 */
export const hanGiu = (han: string | null, roi: string | null | undefined): string | null =>
  roi && (!han || han.slice(0, 10) >= roi.slice(0, 10)) ? addDays(roi.slice(0, 10), -1) : han;
/** Câu con: ngày em rời lớp `lop` (ghi danh chuyển đi / hoàn thành mới nhất), null = vẫn đang ở lớp đó / chưa từng rời. Rà PTA #2914 (5): `ended_at` có giờ (UTC)
 *  → NGÀY GIỜ VN (+7, như `ngayTheoGioVN`) — rời 00:00–06:59 VN không lệch về hôm trước; chỉ ngày thì giữ nguyên. */
/*  PR-63 (N273 24 kèm): Kết thúc học (cả khi lớp kết thúc) đóng ghi danh `completed` mà KHÔNG ghi `ended_at` → ngày rời = ngày em kết thúc học (`students.finished_at`);
 *  trước: không có ngày rời → việc Ý thức của em nhảy về Head thay vì GVCN lớp gốc. */
const NGAY_ROI = `COALESCE(e_r.ended_at, CASE WHEN e_r.status = 'completed' THEN (SELECT s_r.finished_at FROM students s_r WHERE s_r.id = e_r.student_id AND s_r.status = 'finished') END)`;
export const ROI_LOP_SQL = (sid: string, lop: string) => `(SELECT CASE WHEN length(MAX(${NGAY_ROI})) > 10 THEN date(MAX(${NGAY_ROI}), '+7 hours') ELSE MAX(${NGAY_ROI}) END FROM enrollments e_r WHERE e_r.student_id = ${sid} AND +e_r.class_id = ${lop}
  AND e_r.status IN ('transferred', 'completed') AND ${NGAY_ROI} IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM enrollments e_d WHERE e_d.student_id = ${sid} AND +e_d.class_id = ${lop} AND e_d.status IN ('active', 'paused')))`;
/** N219 A3: MỘT hàm người giữ việc GV theo lớp gốc — quá hạn → người lúc hạn; em rời lớp gốc trước hạn → người lớp gốc lúc rời; người đó mất vai / lớp không ai
 *  mà em đã rời → Head chi nhánh lớp gốc làm thay; không Head → không khoá (nơi gọi thả về người giữ hôm nay). Một câu cho cả lô (0 khi không dòng nào cần).
 *  `ngay` của dòng (việc đã xong: ngày xong): người giữ tính tại ngày đó, không phải hôm nay. */
export function nguoiGiuGoc<K>(tatCa: readonly { k: K; sid: number; han: string | null; roi: string | null; cnGoc: number | null; mon?: string | null; ngay?: string }[], homNay: string): Map<K, number> {
  /* rà A3 (3, N81): em rời lớp gốc > 30 ngày → không khoá (danh sách lớp cũ chỉ xét 30 ngày) — nơi gọi thả về người giữ hôm nay, không ai kẹt việc. */
  const rows = tatCa.filter((r) => !r.roi || r.roi.slice(0, 10) >= addDays(r.ngay ?? homNay, -30));
  const luc = nguoiLucHan(rows.flatMap((r) => { const h = hanGiu(r.han, r.roi); return h && h.slice(0, 10) < (r.ngay ?? homNay) ? [{ k: r.k, sid: r.sid, han: h, mon: r.mon ?? null }] : []; }), '9999-12-31');   // đã lọc quá hạn theo ngày của từng dòng
  /* rà A3 (4): Head làm thay chỉ khi mốc giữ đã qua — ngày rời ở tương lai (`ended_at` ≥ mai) thì chưa khoá, người giữ hôm nay làm. */
  for (const r of rows) if (r.roi && !luc.has(r.k) && (hanGiu(r.han, r.roi) ?? '') < (r.ngay ?? homNay)) { const h = headCua(r.cnGoc); if (h) luc.set(r.k, h); }
  return luc;
}
/** N219 A3: ngày em rời lớp (`ROI_LOP_SQL`) + chi nhánh lớp, theo cặp (em, lớp) — khoá `{em}:{lớp}`. Một câu cho cả lô; chỉ giữ cặp đã rời. */
export function roiLop(cap: readonly (readonly [number, number])[]): Map<string, { roi: string; cn: number | null }> {
  const out = new Map<string, { roi: string; cn: number | null }>();
  const ds = [...new Map(cap.map((c) => [`${c[0]}:${c[1]}`, c])).values()];
  for (let goc = 0; goc < ds.length; goc += LO_JSON) {
    for (const r of db().prepare(`SELECT x.sid, x.lop, ${ROI_LOP_SQL('x.sid', 'x.lop')} AS roi, (SELECT c_g.branch_id FROM classes c_g WHERE c_g.id = x.lop) AS cn
        FROM (SELECT json_extract(j.value, '$[0]') AS sid, json_extract(j.value, '$[1]') AS lop FROM json_each(?) j) x`).all(JSON.stringify(ds.slice(goc, goc + LO_JSON))) as any[])
      if (r.roi) out.set(`${r.sid}:${r.lop}`, { roi: r.roi, cn: r.cn ?? null });
  }
  return out;
}
