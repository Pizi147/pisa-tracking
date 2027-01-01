/** NORMAL — chương trình FOU/BE/ELE, mốc kiểm tra và cách chấm theo tỷ lệ. */

import { ASSESSED_SKILLS, ENTRY_SKILLS } from './skills.ts';
import { t } from '../i18n/index.ts';
import { chuanMon, type MonVao } from './monDangKy.ts';

// ------------------------------------------------- Chương trình và lớp thường

/**
 * Chương trình học. FT dùng Mock Test và band IELTS; lớp thường (FOU/BE/ELE) dùng
 * bài kiểm tra chấm theo `điểm đạt / tổng điểm`, KHÔNG đi qua bảng quy đổi IELTS.
 *
 * `FOU` là mã canonical của Foundation. `FOUND` là mã đã từng dùng — chỉ ánh xạ khi
 * đọc dữ liệu cũ, KHÔNG tự đổi mã lớp lịch sử.
 */
export const PROGRAMME_CODES = ['FT', 'PREFOU', 'FOU', 'BE', 'ELE'] as const;
export type ProgrammeCode = (typeof PROGRAMME_CODES)[number];
/** PF1: chương trình không chia môn — một ô `tong_hop`, lớp chỉ có GVCN và GVCN dạy luôn (T56). */
export const CHUONG_TRINH_KHONG_CHIA_MON: readonly string[] = ['PREFOU'];
export const LEGACY_PROGRAMME_CODE: Record<string, ProgrammeCode> = { FOUND: 'FOU' };

/** Cách chấm của một chương trình. Tách khỏi chương trình để sau này thêm loại khác. */
export const SCORING_MODES = ['ielts_band', 'ratio'] as const;
export type ScoringMode = (typeof SCORING_MODES)[number];

/**
 * Ngưỡng đạt của cách chấm theo tỷ lệ. Xét trên tỷ lệ CHÍNH XÁC, không làm tròn % rồi mới xét.
 *
 * Gọi là "điểm đạt / tổng điểm" chứ không phải "số câu đúng / tổng số câu": Writing và
 * Speaking của lớp thường chấm theo thang điểm, không đếm câu. Một cái tên chỉ đúng với
 * Listening và Reading thì hai môn kia phải gõ vào một ô mang tên sai.
 *
 * NGƯỠNG MẶC ĐỊNH. OV-6b1: Quản trị đặt "Đạt từ" theo chương trình, chép vào lớp lúc tạo (`classes.nguong_dat`); máy chủ đọc
 * ngưỡng của lớp qua `nguongDatLop` — hằng này là giá trị khi lớp chưa có bản chụp, không nơi nào gõ lại con số.
 */
export const RATIO_PASS_THRESHOLD = 0.7;

/**
 * UX-2 (6): chú thích ⓘ của cột "Dưới kỳ vọng" (Fast Track) / "Chưa đạt" (lớp thường) — MỘT nguồn cho Tổng quan QL (bảng chi nhánh) và
 * Lớp tôi dạy; nói rõ hai cột so với mốc khác nhau.
 */
export const GOI_Y_DUOI_KY_VONG: Record<'ft' | 'thuong', string> = {
  ft: t('Fast Track: HV có ít nhất một kỹ năng có band dưới kỳ vọng của CHÍNH HV ở đợt Test mới nhất hợp lệ (kỳ vọng tính từ Target: MT1 = Target − 1.0, MT2 = Target − 0.5…). Khác "Chưa đạt" của lớp thường: lớp thường so với một ngưỡng chung, không theo Target.'),
  thuong: t('Lớp thường: HV có ít nhất một môn dưới {pct} % số câu đúng ở bài Test mới nhất hợp lệ — ngưỡng chung cho mọi HV, không theo Target. Khác "Dưới kỳ vọng" của Fast Track: FT so band với kỳ vọng riêng từng HV.', { pct: RATIO_PASS_THRESHOLD * 100 }),
};

/**
 * NGƯỠNG CŨ, giữ lại để ĐỌC ĐƯỢC LỊCH SỬ chứ không để tính.
 *
 * Owner nâng ngưỡng đạt của lớp thường từ 60% lên 70% sau PR15. Điểm gốc không bị sửa và
 * kết luận đã ghi không bị xoá, nhưng một bài 62% trước đây đọc là "đạt" thì từ nay đọc là
 * "trượt". Ai đối chiếu với biên bản cũ cần biết vì sao hai bên lệch nhau, nên căn cứ của
 * quy tắc cũ được ghi ở đây và trong nhật ký nâng cấp, thay vì chỉ lặng lẽ biến mất.
 *
 * KHÔNG dùng hằng số này để tính lại bất cứ thứ gì đang chạy: báo cáo hiện hành chỉ có
 * MỘT cách tính, là `RATIO_PASS_THRESHOLD`.
 */
export const RATIO_PASS_THRESHOLD_PREVIOUS = 0.6;

/**
 * Loại lượt đánh giá. `mock` là MT của FT; lớp thường có bài giữa và bài cuối khoá.
 * Vẫn KHÔNG dùng từ "thi" — đây là bài kiểm tra, "thi" dành cho kỳ IELTS chính thức.
 * Đợt 44: `mtp` = MT thêm của FT (MT4.1, `laMtThem`).
 */
export const ATTEMPT_KINDS = ['mock', 'progress', 'final', 'mt0', 'checkpoint', 'mtp'] as const;
export type AttemptKind = (typeof ATTEMPT_KINDS)[number];
/** OV-6b2: `checkpoint` = Test lặp mỗi n tuần của chương trình liên tục; số Checkpoint = `attempt_no` (tuần học n × mỗi-n-tuần của lớp). */
export const ATTEMPT_KIND_LABEL: Record<AttemptKind, string> = {
  mock: 'Mock Test', progress: 'Progress Test', final: 'Final Test', mt0: 'MT0', checkpoint: 'Checkpoint', mtp: 'Mock Test',
};
export const ATTEMPT_KIND_SHORT: Record<AttemptKind, string> = {
  mock: 'MT', progress: 'Progress Test', final: 'Final Test', mt0: 'MT0', checkpoint: 'Checkpoint', mtp: 'MT',
};
/** Khoá "bài" của dòng lưới lớp thường: Progress / Final theo `kind`; Checkpoint kèm số (`checkpoint:2`) — mỗi Checkpoint là một bài riêng. */
export const khoaBai = (kind: string, attemptNo: number | null | undefined): string => (kind === 'checkpoint' ? `checkpoint:${attemptNo ?? 0}` : kind);
/**
 * Dòng lưới lớp thường (khoá `khoaBai`) thuộc bài `kind` không — `checkpoint` trần (việc Nhập điểm, chưa biết số) khớp mọi `checkpoint:n`.
 * MỘT hàm cho panel việc (`thuongTheoBai`) và phép kiểm "việc Nhập điểm ⇔ panel có bài" (TAT-CHECKPOINT: trước so `===` → panel rỗng).
 */
export const dongCuaBai = (khoa: string, kind: string | null | undefined): boolean => !kind || khoa === kind || khoa.startsWith(`${kind}:`);
/**
 * Đợt 50a (N507): bài Head thêm tay ở lớp KHÔNG CÓ TEST = `checkpoint` số từ 101, tên chung "Test". Số trên 100 không bao giờ là Checkpoint của lớp có Test
 * nên tên đọc được từ chính lượt (không cần biết lớp — cả nơi chỉ có mã `cp:101`), và không đụng số Progress / Final HV mang từ lớp cũ (khoá lộ trình + số).
 */
// ponytail: lớp "Checkpoint mỗi 1 tuần" chạy quá 100 tuần sẽ bị đọc thành "Test"; gặp thật thì thêm cột loại bài.
export const SO_TEST_GOC = 100;
/**
 * N564: `attempt_no` = số của HV (duy nhất trong lộ trình, chỉ tăng); lượt của LỚP = cột này, NULL = bằng số của HV. Nơi khớp theo lớp (cột, link `cp:n`, gom việc)
 * dùng `luotLop`; nơi gọi tên cho một HV dùng `attempt_no`. Chỉ Checkpoint số 1–100 có `luot_lop`.
 */
export const luotLop = (a: { attempt_no: number; luot_lop?: number | null }): number => a.luot_lop ?? a.attempt_no;
export const LUOT_LOP_SQL = (a: string): string => `COALESCE(${a}.luot_lop, ${a}.attempt_no)`;
export const laBaiTest = (kind: string | null | undefined, no: number | null | undefined): boolean => kind === 'checkpoint' && (no ?? 0) > SO_TEST_GOC;
/**
 * Đợt 50b (N505): bài tự đặt của chương trình CÓ Test = `checkpoint` số trên 500, tên ở `bai_test`. Số cách nhau 10 để chèn giữa được: 1010, 1020… đứng sau
 * Progress (hoặc chương trình không có Progress), 510, 520… đứng trước Progress — thứ tự đọc được từ số, không cần biết tuần. `laBaiTest` vẫn đúng với chúng:
 * nơi không biết lớp đọc ra "Test".
 */
export const SO_BAI_GOC = 500;
export const laBaiDat = (kind: string | null | undefined, no: number | null | undefined): boolean => kind === 'checkpoint' && (no ?? 0) > SO_BAI_GOC;
/** Bài Head thêm tay ở lớp không có Test (số 101–500). */
export const laTestTay = (kind: string | null | undefined, no: number | null | undefined): boolean => laBaiTest(kind, no) && !laBaiDat(kind, no);
/** Một bài trong `programmes.bai_test` / bản chụp `classes.bai_test`. Tuần của Progress / Final ở cột cũ; `bo` = bài đã bỏ, giữ dòng để đọc được tên. */
export type BaiTest = { k: 'progress' | 'checkpoint' | 'final'; so?: number; ten: string; tuan?: number; bo?: 1 };
export type BoBaiTest = { bai: BaiTest[]; lap: string | null };
/** Trống / JSON hỏng → không bài nào: mọi tên như trước Đợt 50b. */
export function docBaiTest(json: string | null | undefined): BoBaiTest {
  if (!json) return { bai: [], lap: null };
  try { const v = JSON.parse(json); return { bai: Array.isArray(v?.bai) ? v.bai.filter((b: unknown) => b && typeof b === 'object') : [], lap: typeof v?.lap === 'string' && v.lap ? v.lap : null }; } catch { return { bai: [], lap: null }; }
}
/** Tên riêng của bài; null = bài không đặt tên (nơi gọi dùng tên như trước). Tên là dữ liệu, không dịch. */
export const tenBaiRieng = (bt: BoBaiTest, k: string, so: number | null | undefined): string | null =>
  bt.bai.filter((b) => b.k === k && (k !== 'checkpoint' || b.so === so)).sort((a, b) => (a.bo ?? 0) - (b.bo ?? 0))[0]?.ten
  ?? (bt.lap && k === 'checkpoint' && so && so <= SO_TEST_GOC ? `${bt.lap} ${so}` : null);
export const tenBaiTheo = (bt: BoBaiTest, k: string, so: number | null): string => tenBaiRieng(bt, k, so) ?? nhanBai(khoaBai(k, so));
/**
 * Đợt 50b-2: các bài CÒN DÙNG theo thứ tự tuần, kèm tuần của Progress / Final (ở cột cũ) — chương trình hoặc bản chụp của lớp. Không đặt tên bài nào → Progress,
 * Final theo hai cột tuần, tên như trước.
 */
export function dsBai(bt: BoBaiTest, giua: number | null | undefined, cuoi: number | null | undefined): BaiTest[] {
  const con = bt.bai.filter((b) => !b.bo);
  if (con.length) return con.map((b) => (b.k === 'checkpoint' ? b : { ...b, tuan: (b.k === 'progress' ? giua : cuoi) ?? undefined }));
  return [...(giua ? [{ k: 'progress' as const, ten: ATTEMPT_KIND_SHORT.progress, tuan: giua }] : []), ...(cuoi ? [{ k: 'final' as const, ten: ATTEMPT_KIND_SHORT.final, tuan: cuoi }] : [])];
}
/** Ghi `bai_test`: chỉ Progress / Final tên như trước thì không lưu bài; không còn gì để lưu → null. Tuần của Progress / Final ở cột cũ. */
export function ghiBaiTest(bai: readonly BaiTest[], lap: string | null = null): string | null {
  const nhuTruoc = bai.filter((b) => !b.bo).every((b) => b.k !== 'checkpoint' && b.ten === ATTEMPT_KIND_SHORT[b.k]);
  const ds = bai.filter((b) => b.bo || !nhuTruoc).map((b) => ({ k: b.k, ...(b.k === 'checkpoint' ? { so: b.so } : {}), ten: b.ten, ...(b.k === 'checkpoint' ? { tuan: b.tuan } : {}), ...(b.bo ? { bo: 1 } : {}) }));
  return ds.length || lap ? JSON.stringify({ ...(ds.length ? { bai: ds } : {}), ...(lap ? { lap } : {}) }) : null;
}
/** Tên bài theo khoá `khoaBai`: `checkpoint:101` → "Test"; `checkpoint:2` → "Checkpoint 2"; còn lại như `ATTEMPT_KIND_SHORT`. */
export const nhanBai = (khoa: string): string => {
  const cp = /^checkpoint:(\d+)$/.exec(khoa);
  return cp ? (laBaiTest('checkpoint', Number(cp[1])) ? 'Test' : `Checkpoint ${cp[1]}`) : ATTEMPT_KIND_SHORT[khoa as AttemptKind] ?? khoa;
};
/** Tên bài của lớp thường theo `kind` (không phải `final` thì là Progress Test) — một chỗ cho mọi nhãn cứng. */
/**
 * Thứ tự lượt trong MỘT lộ trình: lớp thường Progress → Final → MT0 theo LOẠI (attempt_no chỉ là thứ tự tạo — Final tự tạo khi vào lớp
 * có thể mang số nhỏ hơn Progress xếp sau); cùng hạng (Mock FT) theo attempt_no. Dùng làm hàm so sánh của `sort`.
 * Đợt 50a: lớp đổi giữa chương trình có và không có Test → bài "Test" (số 101–500) so với Progress / Final theo `id` (thứ tự tạo), không theo số.
 * Đợt 50b: bài đặt số trên 1000 đứng giữa Progress và Final, 501–1000 đứng trước Progress.
 */
export const hangLuot = (kind: string | null | undefined, no?: number | null): number =>
  (kind === 'progress' ? 1 : kind === 'final' ? 2 : kind === 'mt0' ? 3 : laBaiDat(kind, no) ? (no! > 1000 ? 1.5 : 0.5) : 0);
export const soThuTuLuot = (a: { kind: string; attempt_no: number; id?: number }, b: { kind: string; attempt_no: number; id?: number }): number => {
  if (a.id && b.id && laTestTay(a.kind, a.attempt_no) !== laTestTay(b.kind, b.attempt_no)) return a.id - b.id;
  const x = hangLuot(a.kind, a.attempt_no), y = hangLuot(b.kind, b.attempt_no);
  return x && y && x !== y ? x - y : a.attempt_no - b.attempt_no;
};
/**
 * "Mới nhất trước" cho kết quả gần nhất: `soThuTuLuot` đảo dấu (lớp thường Final trước Progress dù số nhỏ hơn; FT theo attempt_no như cũ).
 * MT0 (attempt_no 0) vẫn ở CUỐI như trước — MT0 không là kết quả gần nhất (PR-MT0).
 */
export const moiNhatTruoc = (a: { kind: string; attempt_no: number; id?: number }, b: { kind: string; attempt_no: number; id?: number }): number =>
  Number(a.kind === 'mt0') - Number(b.kind === 'mt0') || soThuTuLuot(b, a);
/**
 * Đợt 50b: `ds` đang xếp theo số (cũ → mới). Có bài đặt thì xếp lại theo `soThuTuLuot` (bài cuối đứng cuối dù số nhỏ); không có thì giữ nguyên.
 * Danh sách nhiều lộ trình: lộ trình cũ trước.
 */
export const xepLuot = <T extends { kind: string; attempt_no: number; id?: number; cycle_id?: number | null }>(ds: T[]): T[] =>
  (ds.some((a) => laBaiDat(a.kind, a.attempt_no)) ? [...ds].sort((a, b) => (a.cycle_id ?? 0) - (b.cycle_id ?? 0) || soThuTuLuot(a, b)) : ds);
/** Tên LOẠI bài ("Progress Test"); Checkpoint kèm số đang lưu ("Checkpoint 2", Đợt 66b: một bài một tên), không rõ số → "Checkpoint"; bài của lớp không có Test → "Test" (Đợt 50a). undefined = loại lạ. */
export const tenLoaiBai = (kind: string, no: number | null | undefined): string | undefined => (kind === 'checkpoint' && no ? nhanBai(khoaBai(kind, no)) : ATTEMPT_KIND_SHORT[kind as AttemptKind]);
/** Tên bài của lớp thường theo `kind` (không phải `final` thì là Progress Test) — một chỗ cho mọi nhãn cứng. `no` (có thì đưa): "Checkpoint 2", số trên 100 → "Test". */
export const nhanBaiThuong = (kind: string, no?: number | null): string =>
  (kind === 'final' ? ATTEMPT_KIND_SHORT.final : kind.startsWith('checkpoint') ? tenLoaiBai(kind, no) ?? nhanBai(kind) : ATTEMPT_KIND_SHORT.progress);   // OV-6b2: Checkpoint
/** Một từ cho cột hẹp (ghim Hành trình): `Progress` / `Final`. */
export const ATTEMPT_KIND_NGAN = { progress: 'Progress', final: 'Final' } as const;

/**
 * BỐN Ô MÔN CỦA LỚP THƯỜNG FOU/BE/ELE: L · R · W · S. Pre FOU chỉ một ô `tong_hop` (PF6).
 * FOU giữ 4 ô chuẩn này, chỉ đổi TÊN HIỆN (`tenMon`: W → G+V, S → P — T55).
 *
 * Hai cái tên riêng đã bỏ hẳn từ vòng 5:
 *
 *   `pronunciation` — Foundation trước đây có Pronunciation thay cho Speaking. Hai môn đó
 *                     đo cùng một thứ ở hai cái tên, nên mọi bảng tổng hợp phải cộng hai
 *                     cột lại mới trả lời được "cả trung tâm yếu nói đến đâu".
 *   `prep_writing`  — đã đổi thành `writing` ở vòng 4.
 *
 * Cả hai chỉ còn trong `LEGACY_REGULAR_SKILL_MAP` để dữ liệu cũ đọc ra đúng môn, KHÔNG
 * còn là môn để phân công hay để nhập điểm.
 */
export const REGULAR_SKILLS = ['listening', 'reading', 'writing', 'speaking'] as const;
export type RegularSkill = (typeof REGULAR_SKILLS)[number];
export const REGULAR_SKILL_LABEL: Record<RegularSkill, string> = {
  listening: 'Listening', reading: 'Reading', writing: 'Writing', speaking: 'Speaking',
};

/** Mã kỹ năng cũ → mã mới. Dữ liệu chưa di trú vẫn đọc đúng tên môn. */
export const LEGACY_REGULAR_SKILL_MAP: Record<string, RegularSkill> = {
  prep_writing: 'writing',
  pronunciation: 'speaking',
};

/**
 * Viết tắt dùng trên badge, ví dụ `L R` hay `R W1`.
 * Gộp cả kỹ năng của lớp FT và lớp thường vào một bảng để nơi hiển thị không phải đoán
 * lớp nào dùng bộ nào.
 */
export const SKILL_SHORT: Record<string, string> = {
  listening: 'L', reading: 'R', writing1: 'W1', writing2: 'W2', speaking: 'S',
  writing: 'W',
  tong_hop: t('Tổng hợp'),
  listening_speaking: 'L+S', reading_writing: 'R+W',   // OV-6b2: môn gộp (PET, KET)
  // Hai mã CŨ, chỉ để dữ liệu chưa di trú không hiện mã thô trên giao diện.
  prep_writing: 'W', pronunciation: 'S',
};
export const skillShort = (k: string) => tenMonNgan(null, k);

/** T55: FOU giữ 4 ô chuẩn, chỉ đổi TÊN HIỆN. Pre FOU một ô `tong_hop` (PF6). Chương trình khác: tên chung. */
const TEN_MON_RIENG: Record<string, Record<string, { ten: string; ngan: string }>> = {
  FOU: { writing: { ten: 'Grammar + Vocabulary', ngan: 'G+V' }, speaking: { ten: 'Pronunciation', ngan: 'P' } },
};
const TEN_CHUNG: Record<string, string> = {
  listening: 'Listening', reading: 'Reading', writing1: 'Writing Task 1', writing2: 'Writing Task 2',
  writing: 'Writing', speaking: 'Speaking', tong_hop: t('Tổng hợp'),
  listening_speaking: 'Listening + Speaking', reading_writing: 'Reading + Writing',
};
/** OV-6b2: môn Quản trị chọn được cho chương trình mới — danh sách cố định (không tự đặt môn). L+S / R+W là MỘT ô điểm. */
export const MON_CHON = ['listening', 'reading', 'writing', 'speaking', 'listening_speaking', 'reading_writing'] as const;
/** Đợt 50a: tên môn tự đặt hay dùng, gợi ý sẵn ở ô Môn của chương trình không có Test (tên là dữ liệu, không dịch). */
export const MON_GOI_Y = ['m:Toán', 'm:Văn', 'm:Anh', 'm:Lý', 'm:Hoá'] as const;
/** Môn gộp → hai môn nó đã gồm (không chọn cùng lúc). */
export const MON_GOP: Record<string, readonly string[]> = { listening_speaking: ['listening', 'speaking'], reading_writing: ['reading', 'writing'] };
/**
 * MỘT luật bộ môn chấm của một lượt lớp thường.
 * MON-CT-1311: Quản trị đổi môn chương trình → lượt ĐÃ GHI (điểm / lịch tay) giữ bộ cũ chụp ở `assessment_attempts.bo_mon` (JSON, `boLuot`) — mọi kiểu đổi.
 * P13 (dữ liệu cũ, không có bản chụp): chương trình đã tách môn mà lượt còn dòng lịch / điểm môn gộp → bộ gộp. Còn lại → bộ môn chương trình.
 * `daGhi` = các môn có dòng lịch ∪ dòng điểm của lượt (`daGhiLuot`).
 */
export function boMonTheoLuot(boCt: readonly string[], daGhi: Iterable<string>, boLuot?: string | null): readonly string[] {
  const chup = docBoMonLuot(boLuot);
  if (chup) return chup;
  if (boCt.some((k) => Object.hasOwn(MON_GOP, k))) return boCt;
  for (const k of daGhi) if (Object.hasOwn(MON_GOP, k)) return Object.keys(MON_GOP);
  return boCt;
}
/** MON-CT-1311: bản chụp bộ môn của lượt (`assessment_attempts.bo_mon`, mảng JSON) — hỏng / rỗng → null (theo chương trình). */
export function docBoMonLuot(v: string | null | undefined): string[] | null {
  if (!v) return null;
  try { const ds = JSON.parse(v); return Array.isArray(ds) && ds.length && ds.every((k) => typeof k === 'string') ? ds : null; } catch { return null; }
}
/** P13: đầu vào `daGhi` của `boMonTheoLuot` — môn của dòng lịch (`attempt_skills`) ∪ dòng điểm của MỘT lượt. */
export const daGhiLuot = (lich: readonly { skill: string }[] | null | undefined, diem: readonly { skill: string }[] | null | undefined): string[] =>
  [...(lich ?? []), ...(diem ?? [])].map((x) => x.skill);
export const oChuanMon = (o: string) => LEGACY_REGULAR_SKILL_MAP[o] ?? o;
const oChuan = oChuanMon;       // prep_writing → writing, pronunciation → speaking
/** Đợt 50a: môn Quản trị tự đặt tên — khoá `m:<tên>` (vd `m:Toán`) lưu thẳng cột `skill`; tên hiện = phần sau `m:`. */
export const laMonRieng = (k: string): boolean => k.startsWith('m:');
/**
 * Đợt 50a: chữ Quản trị gõ ở ô Môn → khoá lưu. Trùng tên / mã môn chuẩn (không kể hoa thường) → khoá chuẩn; còn lại → `m:<tên>`. Tên 1–20 ký tự, không
 * `,` `|` `:` `"` hay xuống dòng (các dấu này ngăn khoá ở nơi khác). null = tên không hợp lệ. Nhận cả khoá `m:…` gửi lại nguyên.
 */
export function khoaMonNhap(v: unknown): string | null {
  if (typeof v !== 'string') return null;
  const ten = (laMonRieng(v) ? v.slice(2) : v).normalize('NFC').trim();
  if (!ten || ten.length > 20 || /[,|:"\r\n]/.test(ten)) return null;
  const thuong = ten.toLowerCase();
  return MON_CHON.find((k) => k === thuong || TEN_CHUNG[k].toLowerCase() === thuong || SKILL_SHORT[k]?.toLowerCase() === thuong) ?? `m:${ten}`;
}
/** Đợt 50a: Mã gợi ý từ tên chương trình — một từ lấy 4 chữ đầu, nhiều từ lấy chữ đầu mỗi từ, số giữ nguyên: "Toán" → TOAN, "Ôn vào 10" → OV10. Không ra mã hợp lệ → trống. */
export function maGoiY(ten: string): string {
  const w = ten.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toUpperCase().split(/[^A-Z0-9]+/).filter(Boolean);
  const ma = (w.length > 1 ? w.map((x) => (/^\d+$/.test(x) ? x : x[0])).join('') : (w[0] ?? '').slice(0, 4)).slice(0, 6);
  return MA_CHUONG_TRINH_MOI.test(ma) ? ma : '';
}
/** MH2: MỘT nơi ra tên môn. `ct` = mã chương trình của lớp/lộ trình (null = không rõ → tên chung). */
export function tenMon(ct: string | null | undefined, o: string): string {
  const k = oChuan(o);
  return TEN_MON_RIENG[programmeOf(ct) ?? '']?.[k]?.ten ?? TEN_CHUNG[k] ?? (laMonRieng(o) ? o.slice(2) : o);
}
export function tenMonNgan(ct: string | null | undefined, o: string): string {
  const k = oChuan(o);
  return TEN_MON_RIENG[programmeOf(ct) ?? '']?.[k]?.ngan ?? SKILL_SHORT[k] ?? (laMonRieng(o) ? o.slice(2) : o);
}
/**
 * CV-M1 (N109 ①, chủ SP 01/12): ô kỹ năng trên dòng Công việc — MỘT bộ viết tắt L · R · W · S (việc Case: W1 / W2 → W; môn gộp L+S / R+W → hai ô).
 * Đợt 81c (N598): FOU ghi tên môn của chương trình như bảng điểm (G+V, P). Môn khác (Tổng hợp) không có ô. Nhiều môn: bỏ trùng, xếp theo `THU_KY_HIEU`.
 */
const KY_HIEU: Record<string, string> = { listening: 'L', reading: 'R', writing: 'W', writing1: 'W', writing2: 'W', speaking: 'S' };
export const kyHieuKyNang = (ct: string | null | undefined, ...mon: string[]): string[] => xepKyHieu(ct, mon, 'W');
/** Đợt 81c (N598): việc Nhập điểm ghi đúng bài phải chấm, W1 và W2 là hai bài. */
export const kyHieuCham = (ct: string | null | undefined, ...mon: string[]): string[] => xepKyHieu(ct, mon, null);
function xepKyHieu(ct: string | null | undefined, mon: string[], w12: string | null): string[] {
  const ra = mon.flatMap((o) => { const k = oChuan(o); return MON_GOP[k] ?? [k]; })
    .map((k) => (w12 && (k === 'writing1' || k === 'writing2') ? w12 : KY_HIEU[k] || laMonRieng(k) ? tenMonNgan(ct, k) : null)).filter((x): x is string => !!x);
  /* CV-4 (chủ SP 01/12 "L R" — ô kỹ năng một thứ tự): theo thứ tự chuẩn, không theo thứ tự môn còn thiếu. */
  /* Đợt 50a: môn tự đặt ghi tên môn, đứng sau các ký hiệu, giữ thứ tự vào. */
  return sapKyHieu(ra);
}
export function sapKyHieu(ds: readonly string[]): string[] {
  const thu = (x: string) => { const i = THU_KY_HIEU.indexOf(x); return i < 0 ? THU_KY_HIEU.length : i; };
  return [...new Set(ds)].sort((a, b) => thu(a) - thu(b));
}
const THU_KY_HIEU = ['L', 'R', 'W', 'W1', 'W2', 'G+V', 'S', 'P'];
const TEN_KY_HIEU: Record<string, string> = { L: 'Listening', R: 'Reading', W: 'Writing', W1: 'Writing Task 1', W2: 'Writing Task 2', 'G+V': 'Grammar + Vocabulary', S: 'Speaking', P: 'Pronunciation' };
/**
 * Chủ SP 08/12 (khung lô Case): tên kỹ năng của MỘT việc Case — `kn` (môn, chỉ Mô tả Case có) hoặc ô kỹ năng `kyNang` (mọi việc Case: Kết quả PA, Phương án,
 * Mini Test…). `ngan`: ký hiệu "R" / "L R" cho chip. null khi việc không có kỹ năng (Case Tổng hợp).
 */
export function tenKyNangViec(x: { kn?: string | null; kyNang?: readonly string[] | null }, ngan = false): string | null {
  if (x.kn) return ngan ? tenMonNgan(null, x.kn) : tenMon(null, x.kn);
  if (!x.kyNang?.length) return null;
  return ngan ? x.kyNang.join(' ') : x.kyNang.map((k) => TEN_KY_HIEU[k] ?? k).join(' + ');
}
/**
 * MON-CT-1311 PR 2: bộ môn THẬT của mọi chương trình (`programme_skills`) cho nơi chỉ có mã chương trình — web: phiên mang xuống (`boMonCt`,
 * máy chủ nhớ theo tiến trình, 0 câu thêm), cấp một lần ở `session.tsx`. Máy chủ không đặt (đọc bảng qua `programmeByCode`). null = mẫu.
 */
let nguonBoMon: Readonly<Record<string, readonly string[]>> | null = null;
export function datNguonBoMon(m: Readonly<Record<string, readonly string[]>> | null | undefined): void { nguonBoMon = m ?? null; }
/** Bộ môn xếp lịch của một lượt: FT (hoặc không rõ) → 4 kỹ năng đánh giá; lớp thường → bảng `programme_skills` (truyền vào, hoặc nguồn phiên; hằng số dự phòng). */
export function boMonLich(ct: string | null | undefined, skillsBang?: readonly string[] | null): readonly string[] {
  const c = programmeOf(ct);
  if (!c || c === 'FT') return ASSESSED_SKILLS;                       // FT: lịch theo 4 kỹ năng đánh giá (W = W1 + W2)
  if (!skillsBang?.length && nguonBoMon?.[c]?.length) return nguonBoMon[c];
  return skillsBang?.length ? skillsBang : PROGRAMME_TEMPLATES[c as ProgrammeCode]?.skills
    ?? CHUONG_TRINH_LIEN_TUC_CO_SAN.find((x) => x.code === c)?.skills ?? REGULAR_SKILLS;   // KET-PET-4KN: KET / PET mặc định L · S · R · W
}
/** Đợt 50a: chương trình không chia môn (chỉ GVCN) — Pre FOU, hoặc bộ môn chỉ có `tong_hop` (chương trình 0 môn). Không truyền `skills` → `boMonLich`. */
export const khongChiaMon = (ct: string | null | undefined, skills?: readonly string[] | null): boolean => {
  if (CHUONG_TRINH_KHONG_CHIA_MON.includes(ct ?? '')) return true;
  const bo = skills ?? boMonLich(ct);
  return bo.length > 0 && bo.every((k) => k === 'tong_hop');
};
/** MH6, T55: ô môn của lớp → kỹ năng GV đã khai hợp để dạy ô đó (gợi ý phân công). */
export function kyNangGoiY(_ct: string | null | undefined, o: string): readonly string[] {
  if (o === 'writing') return ['writing1', 'writing2'];               // BE/ELE W, FOU G+V (T55, MH6)
  if (o === 'listening_speaking') return ['listening', 'speaking'];   // OV-6b2: môn gộp — GV dạy một trong hai
  if (o === 'reading_writing') return ['reading', 'writing1', 'writing2'];
  return (ENTRY_SKILLS as readonly string[]).includes(o) ? [o] : [];   // tong_hop: GVCN dạy luôn — không gợi ý
}
/**
 * PR-S5F-a: ô môn của lớp → kỹ năng PHÂN CÔNG (`teacher_assignments.skill`) phụ trách ô đó — khác `kyNangGoiY` (gợi ý khi phân công).
 * Lớp thường phân công đúng ô (`writing` = W / G+V); chỉ lớp FT tách ô W thành W1 + W2.
 */
export function kyNangPhuTrach(ct: string | null | undefined, o: string): readonly string[] {
  const c = programmeOf(ct);
  return (!c || c === 'FT') && o === 'writing' ? ['writing1', 'writing2'] : [o];
}
/**
 * BỘ MÔN BÀN GIAO chuyển lớp (audit 03/11 F05): bộ môn LỊCH của lớp nguồn, FT tách W → W1 + W2 (mỗi GV một câu, không ghi đè nhau);
 * lộ trình FT có môn đăng ký (N13) → bỏ môn em không học. Không đổi bộ môn lịch Test / cách gộp Writing · Overall · SOS.
 */
export function monBanGiao(ct: string | null | undefined, boMon: readonly string[], monDangKy?: MonVao): string[] {
  const ds = boMon.flatMap((m) => kyNangPhuTrach(ct, m));
  const c = programmeOf(ct);
  if (monDangKy == null) return ds;
  /* N155: lớp thường lọc theo môn chương trình (`chuanMonCt`); môn đăng ký không đọc được (lộ trình khác loại) → đủ môn, không bớt nhầm. */
  let hoc: ReadonlySet<string>;
  try { hoc = c && c !== 'FT' ? chuanMonCt(monDangKy, boMon) : chuanMon(monDangKy) as ReadonlySet<string>; } catch { return ds; }
  return ds.filter((m) => hoc.has(m));
}
/** Hai khung: Fast Track (band) và Lớp thường (tỷ lệ). */
export type Khung = 'ft' | 'thuong';
export const khungCua = (scoringMode: string | null | undefined): Khung => (scoringMode === 'ratio' ? 'thuong' : 'ft');

/**
 * Mốc kiểm tra tính theo TUẦN HỌC của lớp, không phải tuần thứ mấy của tháng.
 * Pre FOU 5 tuần: chỉ cuối khoá tuần 5 (một ô Tổng hợp).
 * FOU 8 tuần: giữa khoá tuần 4, cuối khoá tuần 8.
 * BE/ELE 10 tuần: giữa khoá tuần 5, cuối khoá tuần 10.
 */
export type ProgrammeTemplate = {
  code: ProgrammeCode;
  name: string;
  weeks: number | null;
  scoringMode: ScoringMode;
  skills: readonly string[];
  checkpoints: readonly { kind: AttemptKind; studyWeek: number }[];
};

export const PROGRAMME_TEMPLATES: Record<ProgrammeCode, ProgrammeTemplate> = {
  FT: {
    code: 'FT', name: 'Fast Track', weeks: null, scoringMode: 'ielts_band',
    skills: ENTRY_SKILLS,
    checkpoints: [],   // MT theo tuần MT của lộ trình (`routes.lich_mt`, chép vào lớp — OV-6b1)
  },
  PREFOU: {
    code: 'PREFOU', name: 'Pre Foundation', weeks: 5, scoringMode: 'ratio',
    skills: ['tong_hop'],
    checkpoints: [{ kind: 'final', studyWeek: 5 }],
  },
  FOU: {
    code: 'FOU', name: 'Foundation', weeks: 8, scoringMode: 'ratio',
    skills: REGULAR_SKILLS,
    checkpoints: [{ kind: 'progress', studyWeek: 4 }, { kind: 'final', studyWeek: 8 }],
  },
  BE: {
    code: 'BE', name: 'Beginner', weeks: 10, scoringMode: 'ratio',
    skills: REGULAR_SKILLS,
    checkpoints: [{ kind: 'progress', studyWeek: 5 }, { kind: 'final', studyWeek: 10 }],
  },
  ELE: {
    code: 'ELE', name: 'Elementary', weeks: 10, scoringMode: 'ratio',
    skills: REGULAR_SKILLS,
    checkpoints: [{ kind: 'progress', studyWeek: 5 }, { kind: 'final', studyWeek: 10 }],
  },
};

/**
 * OV-6b2: PET, KET — chủ SP 11/10: đúng/tổng · đạt từ 70 % · liên tục · Checkpoint mỗi 6 tuần. Migrate `prOv6b2` + seed chèn
 * khi chưa có; MON-CT-1311 (13/11) gộp thành L+S, R+W; KET-PET-4KN (chủ SP 29/11): mặc định lại BỐN môn L · S · R · W ghi điểm riêng (migrate `prKetPet4Kn`); sau đó là DỮ LIỆU (Quản trị sửa ở Quản trị › Chương trình), không phải mẫu cố định như `PROGRAMME_TEMPLATES`.
 */
export const CHUONG_TRINH_LIEN_TUC_CO_SAN: readonly { code: string; name: string; skills: readonly string[]; nguongDat: number; lapMoiTuan: number }[] = [
  { code: 'PET', name: 'Preliminary English Test', skills: ['listening', 'speaking', 'reading', 'writing'], nguongDat: 0.7, lapMoiTuan: 6 },
  { code: 'KET', name: 'Key English Test', skills: ['listening', 'speaking', 'reading', 'writing'], nguongDat: 0.7, lapMoiTuan: 6 },
];

/**
 * Đưa mã chương trình về mã canonical. Nhận cả mã cũ, nhưng không sửa dữ liệu gốc.
 * OV-6b2: mã Quản trị tạo (PET, KET… — bảng `programmes`, 2–6 chữ in hoa / số) trả CHÍNH mã đó — không còn thành null (null bị đọc là FT).
 */
export function programmeOf(kind: string | null | undefined): string | null {
  if (!kind) return null;
  const k = kind.trim().toUpperCase();
  if ((PROGRAMME_CODES as readonly string[]).includes(k)) return k;
  return LEGACY_PROGRAMME_CODE[k] ?? (MA_CHUONG_TRINH_MOI.test(k) ? k : null);
}
/** OV-6b2: dạng mã chương trình Quản trị tạo — 2–6 chữ in hoa / số (thành ký hiệu tên lớp `{CN} {MÃ} {số}`). */
export const MA_CHUONG_TRINH_MOI = /^[A-Z][A-Z0-9]{1,5}$/;
/** OV-6b2: chương trình có sẵn trong mã (luật riêng FOU/BE/ELE/FT…); còn lại là chương trình Quản trị tạo. */
export const laChuongTrinhGoc = (ct: string | null | undefined): boolean => !!ct && ct in PROGRAMME_TEMPLATES;
/** N539 ㉖: mọi mã có sẵn (kể cả KET, PET và mã cũ); mã khác là chương trình tự đặt. */
export const CHUONG_TRINH_CO_SAN: readonly string[] = [...Object.keys(PROGRAMME_TEMPLATES), ...CHUONG_TRINH_LIEN_TUC_CO_SAN.map((x) => x.code), ...Object.keys(LEGACY_PROGRAMME_CODE)];

/**
 * OV-6b2 — CHƯƠNG TRÌNH LIÊN TỤC (PET, KET…): không số tuần, Test lặp mỗi n tuần (`classes.moc_lap`, chụp lúc tạo lớp). MỘT cổng cho mọi nơi:
 * không Progress / Final, không Lộ trình tiếp theo, KQĐR, Cuối khoá, MT0, Target; lớp không tự kết thúc.
 */
export const laLienTuc = (c: { moc_lap?: number | null } | null | undefined): boolean => c?.moc_lap != null;
/** = `laLienTuc` viết bằng SQL cho bí danh bảng lớp. */
export const LIEN_TUC_SQL = (lop = 'c') => `${lop}.moc_lap IS NOT NULL`;
/** Đợt 50a (N505, N507): lớp KHÔNG CÓ TEST = `moc_lap` 0 (vẫn `laLienTuc`: tắt Final, Cuối khoá, Target…). Head thêm bài tay, tên chung "Test". */
export const khongCoTest = (c: { moc_lap?: number | null } | null | undefined): boolean => c?.moc_lap === 0;
export const CAU_LIEN_TUC = {
  loTrinhTiep: t('Chương trình liên tục không có Lộ trình tiếp theo.'),
  target: t('Chương trình liên tục không có Target.'),
} as const;

/**
 * Kết quả một kỹ năng của lớp thường.
 *
 * Ba trạng thái, KHÔNG hai: thiếu điểm KHÁC trượt. Chưa nhập thì chưa kết luận được,
 * không được đếm thành một môn trượt rồi đẩy học viên lên SOS oan.
 * Đợt 50a: `chi-diem` = có điểm nhưng chương trình không xét đạt (Đạt từ = 0, lớp không có Test) — KHÔNG phải trượt.
 */
export type RatioOutcome = 'pass' | 'fail' | 'missing' | 'chi-diem';

export function ratioResult(score: number | null, total: number | null, nguong: number = RATIO_PASS_THRESHOLD): {
  outcome: RatioOutcome; ratio: number | null;
} {
  if (score === null || total === null) return { outcome: 'missing', ratio: null };
  if (!Number.isFinite(score) || !Number.isFinite(total) || total <= 0 || score < 0 || score > total) {
    return { outcome: 'missing', ratio: null };
  }
  const ratio = score / total;
  if (nguong === 0) return { outcome: 'chi-diem', ratio };
  // Xét trên tỷ lệ chính xác. Làm tròn % để hiển thị rồi mới so là sai:
  // 23/40 = 57.5% hiển thị "58%" nhưng vẫn dưới ngưỡng.
  return { outcome: ratio >= nguong ? 'pass' : 'fail', ratio };
}

/** Số môn trượt → mức SOS. Dùng chung ngưỡng 1/2/≥3 với FT, chỉ khác cách sinh ra "trượt". */
export function sosFromFailCount(failCount: number): SosLevel {
  if (failCount <= 0) return 0;
  return failCount >= 3 ? 3 : (failCount as SosLevel);
}

export type SosLevel = 0 | 1 | 2 | 3;
export const SOS_LABEL: Record<SosLevel, string> = {
  0: t('Đạt kỳ vọng'), 1: 'SOS 1', 2: 'SOS 2', 3: 'SOS 3',
};

/**
 * DÒNG MÔ TẢ của một vấn đề học vụ.
 *
 * Vấn đề do giáo viên báo luôn có một câu do người báo viết. Vấn đề sinh từ điểm thì
 * KHÔNG — không ai gõ gì cả, vì nó sinh ra từ một phép tính. Hiển thị "chưa có tóm tắt"
 * ở đó là đúng sự thật nhưng vô dụng: người đọc vẫn phải mở ra mới biết chuyện gì.
 *
 * Nên với vấn đề sinh từ điểm, dựng một câu TỪ CHÍNH DỮ LIỆU đã có. Đây là suy ra khi
 * hiển thị, không phải một câu được ghi vào database — sửa điểm thì câu này đổi theo.
 */
export function caseHeadline(c: {
  summary?: string | null; originKind?: string | null;
  sosLevel?: number | null; attemptNo?: number | null;
  /** Loại lượt: `mock` (FT) · `progress` / `final` (lớp thường). Bỏ trống thì đọc như FT (dữ liệu cũ). */
  attemptKind?: string | null;
  /** Đợt 50b: tên riêng của bài. */
  tenBai?: string | null;
}): string {
  const written = (c.summary ?? '').trim();
  /*
   * CASE DO NGƯỜI BÁO thì lấy đúng câu người ta viết. Không có thì nói thật là chưa có,
   * chứ không dựng một câu từ dữ liệu mà người báo không hề nói.
   */
  if (c.originKind === 'teacher_report') return written || t('Chưa có tóm tắt');

  /*
   * CASE SINH TỪ ĐIỂM thì PHẦN SUY RA TỪ DỮ LIỆU ĐỨNG TRƯỚC, ghi chú của người dạy đứng sau.
   *
   * Trước đây chỉ cần có ai đó gõ một câu là câu suy ra biến mất — và "Em bỏ trống phần
   * True/False/Not Given" thì hay, nhưng người đọc mất luôn thông tin bài nào và mấy kỹ năng
   * dưới kỳ vọng. Hai thứ không loại trừ nhau: một cái là căn cứ, một cái là quan sát.
   */
  const level = c.sosLevel ?? null;
  /* LỚP THƯỜNG (đặc tả §2, §6): tên bài "Giữa khoá / Cuối khoá", đếm theo MÔN, không "MT{n}", không "kỳ vọng". */
  const ratio = !!c.attemptKind && c.attemptKind !== 'mock';
  const where = ratio
    ? (c.tenBai ?? tenLoaiBai(c.attemptKind!, c.attemptNo) ?? t('Bài kiểm tra'))
    : c.attemptNo ? `MT${c.attemptNo}` : t('Bài kiểm tra');
  const derived = level === null ? t('{where}: chưa đủ căn cứ kết luận', { where })
    : level === 0 ? (ratio ? t('{where}: đạt tất cả các môn', { where }) : t('{where}: đạt kỳ vọng ở mọi kỹ năng', { where }))
    : ratio ? t('{where}: {x} môn chưa đạt', { where, x: level >= 3 ? t('từ 3') : level })
    : t('{where}: {level} kỹ năng dưới kỳ vọng', { where, level });
  return written ? `${derived} — ${written}` : derived;
}

/*
 * N155 (chủ SP 08/12): MÔN ĐĂNG KÝ của lộ trình LỚP THƯỜNG — môn = môn của chương trình (`boMonLich`, khoá như Progress / Final Test: "listening",
 * "writing" = G+V ở FOU…). `mon_dang_ky` = JSON mảng con theo thứ tự chương trình; NULL = chọn hết (mặc định, HV cũ không cần nhập lại).
 */
export function chuanMonCt(mon: MonVao, boMon: readonly string[]): Set<string> {
  if (mon == null || mon === '') return new Set(boMon);
  let ds: unknown = mon;
  if (typeof mon === 'string') { try { ds = JSON.parse(mon); } catch { throw new Error(t('Môn học không hợp lệ.')); } }
  if (!Array.isArray(ds)) throw new Error(t('Môn học không hợp lệ.'));
  if (!ds.length) throw new Error(t('Chọn ít nhất một môn.'));
  for (const k of ds) if (!boMon.includes(k as string)) throw new Error(t('Môn học không hợp lệ: {mon}.', { mon: String(k) }));
  return new Set(ds as string[]);
}
/** Giá trị lưu DB: đủ môn → NULL. */
export function luuMonCt(mon: MonVao, boMon: readonly string[]): string | null {
  const s = chuanMonCt(mon, boMon);
  return boMon.every((k) => s.has(k)) ? null : JSON.stringify(boMon.filter((k) => s.has(k)));
}
/** "L · G+V"; đủ môn → "Đủ môn". Dữ liệu hỏng → "Đủ môn" (không bớt môn nhầm). */
/** Môn HV đang học theo thứ tự chương trình; môn đăng ký không đọc được (lộ trình cũ) → đủ môn. */
export function monHocCua(monDangKy: string | null, boMon: readonly string[]): string[] {
  try { const hoc = chuanMonCt(monDangKy, boMon); return boMon.filter((k) => hoc.has(k)); } catch { return [...boMon]; }
}
export function chuMonCt(mon: MonVao, boMon: readonly string[], ct: string | null | undefined): string {
  let s: Set<string>;
  try { s = chuanMonCt(mon, boMon); } catch { return t('Đủ môn'); }
  return boMon.every((k) => s.has(k)) ? t('Đủ môn') : boMon.filter((k) => s.has(k)).map((k) => tenMonNgan(ct, k)).join(' · ');
}
