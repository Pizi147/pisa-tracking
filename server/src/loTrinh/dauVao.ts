import { assessedBands, evaluateAttempt } from '../fasttrack/scoring.ts';

/** F09: `writing` = band W (tính từ W1 + W2, hoặc W gộp cũ khi W1 / W2 trống); `grammar` chữ tự do, không phải band. */
export type DauVaoFt = {
  overall: number | null; listening: number | null; reading: number | null; writing: number | null; speaking: number | null;
  writing1: number | null; writing2: number | null; grammar: string | null;
  /** Số lấy từ MT0 của lộ trình → nơi hiện kèm nhãn "MT0". */ mt0?: true;
};

/** N539 ㉓: MT0 có điểm của chính lộ trình FT `cy` (kể cả khi lộ trình có số nhập tay, `baseline_attempt_id` trống). Cột con đặt tên `mt0_dau_vao`, đi chỉ mục theo `cycle_id`. */
export const MT0_DAU_VAO_SQL = (cy: string): string => `(SELECT m.id FROM assessment_attempts m WHERE m.cycle_id = ${cy}.id AND ${cy}.route IS NOT NULL AND m.kind = 'mt0' AND m.status != 'cancelled'
  AND EXISTS (SELECT 1 FROM assessment_scores b WHERE b.attempt_id = m.id AND b.band IS NOT NULL) ORDER BY m.id DESC LIMIT 1)`;
/** Lượt làm đầu vào của lộ trình: MT0 của lộ trình trước, rồi tới bài liên kết. */
export const luotDauVao = (s: any): number | null => s.mt0_dau_vao ?? s.baseline_attempt_id ?? null;

/**
 * ĐIỂM ĐẦU VÀO của một lộ trình — MỘT hàm cho Hồ sơ lớp, Danh sách HV, Hồ sơ HV, Đang SOS, Xuất, bản chụp lộ trình.
 * N539 ㉓ (chủ SP 29/12): MT0 có điểm thì lấy MT0, không thì số nhập tay (cột `baseline_*`, vẫn giữ và vẫn sửa được). `mt` = điểm của `luotDauVao(s)` (`skill` → band).
 * N153 ④: MT liên kết cũng thắng cột đã có chữ; Grammar luôn lấy từ cột. Bài chưa đủ kỹ năng để có Overall mà có Overall nhập tay → giữ số nhập tay.
 */
export function dauVaoCua(s: any, mt?: Record<string, number | null>): DauVaoFt | null {
  const grammar: string | null = s.baseline_grammar ?? null;
  if (luotDauVao(s) && mt) {
    const b = assessedBands(mt);
    const d: DauVaoFt = { overall: evaluateAttempt(null, 1, mt).overall, listening: b.listening, reading: b.reading, writing: b.writing, speaking: b.speaking,
      writing1: mt.writing1 ?? null, writing2: mt.writing2 ?? null, grammar };
    if (Object.values(d).some((v) => v !== null) && (d.overall !== null || s.baseline_score == null)) return s.mt0_dau_vao ? { ...d, mt0: true } : d;
  }
  const d: DauVaoFt = {
    overall: s.baseline_score ?? null, listening: s.baseline_listening ?? null, reading: s.baseline_reading ?? null,
    writing: s.baseline_writing ?? null, speaking: s.baseline_speaking ?? null,
    writing1: s.baseline_writing1 ?? null, writing2: s.baseline_writing2 ?? null, grammar,
  };
  return Object.values(d).some((v) => v !== null) ? d : null;
}
