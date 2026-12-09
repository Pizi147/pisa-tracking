import { assessedBands, evaluateAttempt } from '../fasttrack/scoring.ts';

/** F09: `writing` = band W (tính từ W1 + W2, hoặc W gộp cũ khi W1 / W2 trống); `grammar` chữ tự do, không phải band. */
export type DauVaoFt = {
  overall: number | null; listening: number | null; reading: number | null; writing: number | null; speaking: number | null;
  writing1: number | null; writing2: number | null; grammar: string | null;
};

/**
 * ĐIỂM ĐẦU VÀO của một lộ trình — MỘT hàm cho danh sách lớp (`classes.ts`) và hồ sơ HV (`profile.ts`).
 * N153 ④ / PTA 09/12: lộ trình có MT liên kết (`baseline_attempt_id`) + điểm của bài đó (`mt`, theo `skill` → band) → điểm bài đó, kể cả khi cột `baseline_*` đã có chữ
 * (vd chỉ Grammar — Grammar ghi riêng, không gỡ MT); Grammar luôn lấy từ cột. Không có MT / bài chưa có điểm → các cột `baseline_*`.
 */
export function dauVaoCua(s: any, mt?: Record<string, number | null>): DauVaoFt | null {
  const grammar: string | null = s.baseline_grammar ?? null;
  if (s.baseline_attempt_id && mt) {
    const b = assessedBands(mt);
    const d: DauVaoFt = { overall: evaluateAttempt(null, 1, mt).overall, listening: b.listening, reading: b.reading, writing: b.writing, speaking: b.speaking,
      writing1: mt.writing1 ?? null, writing2: mt.writing2 ?? null, grammar };
    if (Object.values(d).some((v) => v !== null)) return d;
  }
  const d: DauVaoFt = {
    overall: s.baseline_score ?? null, listening: s.baseline_listening ?? null, reading: s.baseline_reading ?? null,
    writing: s.baseline_writing ?? null, speaking: s.baseline_speaking ?? null,
    writing1: s.baseline_writing1 ?? null, writing2: s.baseline_writing2 ?? null, grammar,
  };
  return Object.values(d).some((v) => v !== null) ? d : null;
}
