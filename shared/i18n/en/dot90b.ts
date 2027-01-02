/** Đợt 90b (N623): Mô tả nói đủ. */
import type { Dich } from '../en.ts';

const hv = (n: unknown) => `${n} ${Number(n) === 1 ? 'student' : 'students'}`;
const chuyen = (b: Record<string, unknown>) => `${hv(b.n)} ${Number(b.n) === 1 ? 'moves' : 'move'} ${b.lop} → **${b.lopMoi}**`;
const nhac = (b: Record<string, unknown>, ten: string) => `${b.ai} reminds the teachers to finish the ${ten} for ${b.n} ${Number(b.n) === 1 ? 'class' : 'classes'}.`;
export const EN_DOT90B = {
  /* Trao đổi với PH · Chuyển lớp, nhiều HV */
  '{n} HV chuyển {lop} → **{lopMoi}**': chuyen,
  '{n} HV chuyển {lop} → **{lopMoi}** từ {tuan}': (b) => `${chuyen(b)} from ${b.tuan}`,
  '{ai} báo PH: {cum}.': '{ai} tells the parents: {cum}.',
  '{ai} báo PH: {cum}, từ {tuan}.': '{ai} tells the parents: {cum}, from {tuan}.',
  /* năm việc trước đây trống Mô tả */
  '{ai} chọn bậc vi phạm của HV trước khi có trên web, để lần tiếp theo xử lý vi phạm được nâng đúng bậc.': '{ai} picks the level each student had before joining the web, so the next incident moves up to the right level.',
  '{ai} chọn Đạt hay Không đạt kỳ vọng đầu ra cho {n} HV đã lên **{lop}**, theo điểm MT0.': (b) => `${b.ai} marks Met or Not met on the exit expectation for ${hv(b.n)} now in **${b.lop}**, based on MT0 scores.`,
  '{ai} chọn Đạt hay Không đạt kỳ vọng đầu ra cho {n} HV đã lên **{lop}**, theo điểm MT0. {so} HV chờ điểm MT0.': (b) => `${b.ai} marks Met or Not met on the exit expectation for ${hv(b.n)} now in **${b.lop}**, based on MT0 scores. ${hv(b.so)} waiting for MT0 scores.`,
  '{ai} chọn Đạt hay Không đạt kỳ vọng đầu ra cho {n} HV lớp **{lop}** sắp lên FT, theo điểm MT0.': (b) => `${b.ai} marks Met or Not met on the exit expectation for ${hv(b.n)} of **${b.lop}** about to join FT, based on MT0 scores.`,
  '{ai} chọn Đạt hay Không đạt kỳ vọng đầu ra cho {n} HV lớp **{lop}** sắp lên FT, theo điểm MT0. {so} HV chờ điểm MT0.': (b) => `${b.ai} marks Met or Not met on the exit expectation for ${hv(b.n)} of **${b.lop}** about to join FT, based on MT0 scores. ${hv(b.so)} waiting for MT0 scores.`,
  '{ai} xếp {mt} cho HV lớp **{lop}**.': '{ai} schedules {mt} for the student in **{lop}**.',
  '{ai} xếp {mt} cho HV.': '{ai} schedules {mt} for the student.',
  '{ai} dời {mt} của HV lớp **{lop}** về trước ngày thi, hoặc xoá {mt}.': '{ai} moves {mt} of the student in **{lop}** to before the exam date, or deletes {mt}.',
  '{ai} dời {mt} của HV về trước ngày thi, hoặc xoá {mt}.': '{ai} moves {mt} of the student to before the exam date, or deletes {mt}.',
  '{ai} nhắc GV viết đủ Báo cáo Checkpoint {ten} của {n} lớp.': (b) => nhac(b, `Checkpoint ${b.ten} reports`),
  '{ai} nhắc GV viết đủ Báo cáo {ten} của {n} lớp.': (b) => nhac(b, `${b.ten} reports`),
  '{ai} nhắc GV viết đủ {ten} của {n} lớp.': (b) => nhac(b, `${b.ten}`),
} satisfies Record<string, Dich>;
