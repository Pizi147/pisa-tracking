/** CASE — hạng mục, nhóm nguyên nhân, phương án, phê duyệt và kết quả. */

import { O_TRONG, hanChuNhat, ngayTheoGioVN } from './display.ts';
import { hanTai, lechTuThuHai } from './hanMacDinh.ts';
import { ENTRY_SKILLS } from './skills.ts';
import { CHU_TOI_THIEU } from './khac.ts';
import { chuMotDong } from './chuDinhDang.ts';
import { CHUONG_TRINH_LIEN_TUC_CO_SAN, REGULAR_SKILLS, laMonRieng, programmeOf, tenLoaiBai, tenMon } from './normal.ts';
import { t } from '../i18n/index.ts';
import { benCua, cauHinh, cauHinhPb, tenHien, type MucNguyenNhan, type NhanhNN } from './cauHinhCaseSos.ts';
import { mocHetPa, theoHanDot35 } from './sos.ts';

// ------------------------------------------------ Chủ đề của một Case học thuật

/**
 * CHỦ ĐỀ CASE THEO CHƯƠNG TRÌNH (F07) — MỘT hàm cho cả máy chủ (`reportIssue`,
 * `GET /students/:id/case-topics`) và form (`QuickReport.tsx`), để hai nơi không lệch bộ.
 *
 * `ratio` = lớp thường (chấm theo tỷ lệ đạt/tổng): bốn môn L · R · W · S, đúng thứ tự này.
 * Không phải lớp thường (Fast Track): năm ô L · R · W1 · W2 · S. Pre FOU: một chủ đề "Tổng hợp" (PF6).
 */
export function caseTopicsFor(ratio: boolean, ct?: string | null, /** MON-CT-1311: bộ môn chương trình (`programme_skills`) — Quản trị sửa được. */ boCt?: readonly string[] | null): readonly string[] {
  if (programmeOf(ct) === 'PREFOU') return ['tong_hop'];
  if (ratio && boCt?.length) return boCt;
  const lienTuc = CHUONG_TRINH_LIEN_TUC_CO_SAN.find((x) => x.code === programmeOf(ct));
  if (lienTuc) return lienTuc.skills;   // OV-11h (HV-5): PET / KET — cùng bộ với bảng kỹ năng (`caseCategoriesFor`)
  return ratio ? REGULAR_SKILLS : ENTRY_SKILLS;
}

/*
 * CASE CHỈ CÒN LÀ HỌC THUẬT (chốt 21/09/2026, rule book mục 18).
 *
 * Trước đó mọi việc theo dõi một học viên rơi vào hai đầu mục — Học thuật và Ý thức — và cột `track` của `sos_cases` gọi tên
 * chúng. Ý thức nay là VI PHẠM và BIỆN PHÁP XỬ LÝ (`./yThuc.ts`): mỗi sự việc một dòng độc lập, không còn đợt, không còn hạn, không
 * còn "Case Ý thức". Vì vậy `sos_cases` chỉ chứa Case học thuật và KHÔNG còn cột `track`; nhóm chủ đề "Tham gia trên lớp" cũng đã
 * bỏ (dữ liệu cũ đổi sang "Thái độ / hành vi").
 */

/**
 * Chủ đề của một Case = kỹ năng nhập điểm.
 *
 * Học thuật dùng NĂM ô L · R · W1 · W2 · S chứ không phải bốn kỹ năng có band: một giáo viên chỉ dạy Task 2 thì việc hỗ trợ của họ
 * phải nằm ở W2, không lẫn vào "Writing".
 */
export function caseTopicLabel(topic: string, ct?: string | null): string {
  return tenMon(ct, topic);
}

/**
 * CÁC HẠNG MỤC — ĐƠN VỊ CỦA MỘT CASE TỪ VÒNG 4.
 *
 *     một Case = MỘT HỌC VIÊN × MỘT HẠNG MỤC
 *
 * Đây là thay đổi nền của vòng 4, đảo lại vòng 3a. Trước đây Case gắn với MỘT LƯỢT MT × MỘT KỸ NĂNG: thi ba lần trượt Listening ba
 * lần thì sinh ba Case rời rạc, mở cái nào cũng không biết đã làm gì cho em. Nay một cặp (học viên, hạng mục) chỉ có MỘT Case sống
 * suốt khoá; MT sau trượt lại thì ghi thêm một MỐC vào chính Case đó.
 *
 * Hạng mục là KỸ NĂNG: Fast Track có năm (L · R · W1 · W2 · S), lớp thường có bốn (L · R · W · S). Ý thức KHÔNG có hạng mục ở
 * đây — từ 21/09/2026 nó là vi phạm và biện pháp xử lý, không còn là một loại case.
 */
export const CASE_CATEGORIES = [
  'listening', 'reading', 'writing1', 'writing2', 'writing', 'speaking', 'tong_hop',
  'listening_speaking', 'reading_writing',   // OV-11h (HV-5): môn gộp PET / KET — bảng kỹ năng theo 2 môn của chương trình (vẫn chỉ chip SOS, không tự tạo Case)
] as const;
export type CaseCategory = (typeof CASE_CATEGORIES)[number];

/**
 * PR-UXF-a Q7 (T53 Q2): id ổn định của một BÀI = một ô điểm (lượt × kỹ năng) — cùng id ở ô số Tổng quan, bảng Theo giáo viên, hồ sơ GV.
 * Kỹ năng ngoài danh sách → ném lỗi, không để trùng id.
 * ponytail: ≤ 10 kỹ năng (hệ số 10); thêm kỹ năng thứ 11 thì đổi hệ số.
 */
/** Ô điểm của một bài = các hạng mục (OV-11h: L+S, R+W đã nằm cuối `CASE_CATEGORIES`, đúng chỗ cũ 7, 8). Thứ tự cố định: id đã phát ra không đổi. */
const KY_NANG_BAI: readonly string[] = CASE_CATEGORIES;
/**
 * Đợt 50a: môn tự đặt (`m:<tên>`) nằm ngoài 10 chỗ của id cũ → id = (mã băm tên + 1) × 10¹² + lượt × 10 + 9; id cũ không đổi. Đọc ngược cần nhớ mã → tên trong
 * tiến trình: `baiId` tự nhớ lúc phát id, máy chủ nạp sẵn mọi chương trình (`allProgrammes`).
 * ponytail: 9.000 mã — hai tên trùng mã thì Quản trị phải đặt tên khác (`kiemMon` kiểm lúc lưu chương trình); cần nhiều hơn thì đổi id sang chuỗi.
 */
const TEN_THEO_MA = new Map<number, string>();
export const maMonRieng = (skill: string): number => [...skill].reduce((h, c) => (h * 131 + c.codePointAt(0)!) % 9000, 7);
export function nhoMonRieng(skill: string): number {
  const m = maMonRieng(skill);
  TEN_THEO_MA.set(m, skill);
  return m;
}
export function baiId(attemptId: number, skill: string): number {
  if (laMonRieng(skill)) return (nhoMonRieng(skill) + 1) * 1e12 + attemptId * 10 + 9;
  const k = KY_NANG_BAI.indexOf(skill);
  if (k < 0) throw new Error(t('baiId: kỹ năng lạ "{skill}"', { skill }));
  return attemptId * 10 + k;
}
/** Ngược của `baiId`. */
export const tachBaiId = (id: number): { attemptId: number; skill: string } => (id >= 1e12
  ? { attemptId: Math.floor((id % 1e12) / 10), skill: TEN_THEO_MA.get(Math.floor(id / 1e12) - 1) as string }
  : { attemptId: Math.floor(id / 10), skill: KY_NANG_BAI[id % 10] });

export const CASE_CATEGORY_LABEL: Record<CaseCategory, string> = {
  listening: 'Listening',
  reading: 'Reading',
  writing1: 'Writing Task 1',
  writing2: 'Writing Task 2',
  writing: 'Writing',
  speaking: 'Speaking',
  tong_hop: t('Tổng hợp'),
  listening_speaking: 'L+S',
  reading_writing: 'R+W',
};
/**
 * HẠNG MỤC CASE → KỸ NĂNG ĐƯỢC PHÂN CÔNG.
 *
 * Dùng để gợi ý người phụ trách case: Case Reading thì gợi ý giáo viên đang dạy Reading của lớp đó.
 */
export const CASE_CATEGORY_SKILL: Record<string, string> = {
  listening: 'listening', reading: 'reading', speaking: 'speaking',
  writing1: 'writing1', writing2: 'writing2',
  /* Lớp thường chỉ có MỘT môn Writing, và phân công cũng chỉ có một ô `writing`. */
  writing: 'writing',
  /* Pre FOU: ô duy nhất, GVCN dạy luôn (T56). */
  tong_hop: 'tong_hop',
  listening_speaking: 'listening_speaking', reading_writing: 'reading_writing',
};

/** Ô phân công dạy hạng mục: môn tự đặt là chính nó (Đợt 50a), còn lại theo bảng trên; không có → null (GVCN). */
export const kyNangHangMuc = (category: string | null | undefined): string | null =>
  (category && laMonRieng(category) ? category : CASE_CATEGORY_SKILL[category as string] ?? null);
/** `kyNangHangMuc(cat) != null` bằng SQL. */
export const CO_KY_NANG_HANG_MUC_SQL = (cat: string): string => `(${cat} IN (${Object.keys(CASE_CATEGORY_SKILL).map((k) => `'${k}'`).join(', ')}) OR ${cat} LIKE 'm:%')`;

export const CASE_CATEGORY_SHORT: Record<CaseCategory, string> = {
  listening: 'L', reading: 'R', writing1: 'W1', writing2: 'W2', writing: 'W', speaking: 'S', tong_hop: t('Tổng hợp'),
  listening_speaking: 'L+S', reading_writing: 'R+W',
};

/**
 * HẠNG MỤC HIỆN RA TUỲ CHƯƠNG TRÌNH EM ĐANG HỌC.
 *
 * Fast Track chấm Writing thành hai bài riêng (Task 1 và Task 2, hai giáo viên khác nhau),
 * còn lớp thường chỉ có MỘT môn Writing. Bày cả W1 lẫn W2 trên hồ sơ một em lớp Foundation
 * là bày hai dòng vĩnh viễn trống; bày một dòng W cho em lớp FT thì mất mất một nửa thông tin.
 * Nên mỗi bên thấy đúng bộ của mình.
 */
export const FT_CASE_CATEGORIES = [
  'listening', 'reading', 'writing1', 'writing2', 'speaking',
] as const;
export const NORMAL_CASE_CATEGORIES = [
  'listening', 'reading', 'writing', 'speaking',
] as const;

/** `ratio` = lớp thường. Không rõ chương trình thì lấy bộ của Fast Track. Pre FOU: một hạng mục "Tổng hợp". OV-11h (HV-5): PET / KET hai môn L+S, R+W. */
export function caseCategoriesFor(scoringMode: string | null | undefined, ct?: string | null, /** MON-CT-1311: như `caseTopicsFor`. */ boCt?: readonly string[] | null): readonly CaseCategory[] {
  if (programmeOf(ct) === 'PREFOU') return ['tong_hop'];
  if (scoringMode === 'ratio' && boCt?.length) return boCt as readonly CaseCategory[];
  const lienTuc = CHUONG_TRINH_LIEN_TUC_CO_SAN.find((x) => x.code === programmeOf(ct));
  if (lienTuc) return lienTuc.skills as readonly CaseCategory[];
  return scoringMode === 'ratio' ? NORMAL_CASE_CATEGORIES : FT_CASE_CATEGORIES;
}

/**
 * BỘ TAB CỦA BẢNG PHÂN TÍCH VẤN ĐỀ — mục 13.4: Normal L/R/W/S, Fast Track L/R/W1/W2/S.
 *
 * Giao diện và máy chủ phải bày ĐÚNG MỘT bộ tab; hai nơi tự lọc lấy là cách để một hôm nào đó bảng có một tab mà máy chủ không trả
 * số nào. (Trước 21/09/2026 hàm này còn phải loại nhóm Ý thức ra; nay hạng mục chỉ còn kỹ năng nên nó trùng `caseCategoriesFor`,
 * giữ lại để nơi gọi không phải đổi.)
 */
export function issueBoardCategoriesFor(scoringMode: string | null | undefined): readonly CaseCategory[] {
  return caseCategoriesFor(scoringMode);
}

/**
 * CÁC THÀNH PHẦN CÓ THỂ GHI Ở PHẦN KẾT LUẬN CASE — mục 9.3, và luôn là TUỲ CHỌN.
 *
 * Trước vòng 7, phần kết luận mời người dùng chấm CẢ NĂM kỹ năng, kể cả khi Case chỉ về
 * Listening. Kết quả là bốn ô trống vô nghĩa, hoặc tệ hơn, bốn con số bịa cho đủ form.
 *
 * Nay chỉ hiện đúng thành phần của KỸ NĂNG CASE ĐANG NÓI TỚI, và chỉ phần nào thật sự được
 * đánh giá mới phải điền. Đây là QUAN SÁT của người dạy lúc kết luận: nó KHÔNG ghi đè điểm
 * Test chính thức và không đổi mức SOS.
 *
 * Lớp thường không áp rubric IELTS: W của Normal chấm theo bài của chương trình, nên không
 * có bộ bốn tiêu chí band ở đây.
 */
export const SKILL_COMPONENTS: Record<string, readonly string[]> = {
  listening: ['Section 1', 'Section 2', 'Section 3', 'Section 4'],
  reading: ['Passage 1', 'Passage 2', 'Passage 3'],
  writing1: ['Task Achievement', 'Coherence & Cohesion', 'Lexical Resource', 'Grammatical Range & Accuracy'],
  writing2: ['Task Response', 'Coherence & Cohesion', 'Lexical Resource', 'Grammatical Range & Accuracy'],
  speaking: ['Fluency & Coherence', 'Lexical Resource', 'Grammatical Range & Accuracy', 'Pronunciation'],
};

/**
 * L/R ghi theo ĐƠN VỊ ĐẠT/TỔNG, không phải band.
 *
 * "Section 3: 5/10" là một câu đọc được. "Section 3: 5.0" thì người đọc sau ba tháng sẽ
 * tưởng em được band 5 ở Section 3 — một con số không tồn tại trong IELTS.
 */
export function componentsAreCounts(skill: string | null | undefined): boolean {
  return skill === 'listening' || skill === 'reading';
}

/** Thành phần chấm được của một hạng mục Case; rỗng nghĩa là không có bộ nào để gợi ý. */
export function componentsFor(
  category: string | null | undefined,
  scoringMode?: string | null,
): readonly string[] {
  if (!category) return [];
  if (scoringMode === 'ratio') return componentsAreCounts(category) ? SKILL_COMPONENTS[category] ?? [] : [];
  return SKILL_COMPONENTS[category] ?? [];
}

/**
 * Môn của lớp thường → hạng mục case.
 *
 * W CỦA NORMAL LÀ HẠNG MỤC RIÊNG, KHÔNG PHẢI W2 CỦA FAST TRACK. Vòng 4 từng gộp chúng để
 * bảng tổng hợp bớt một cột; owner bác bỏ ở vòng 5. Hai môn khác nhau: W2 là bài luận IELTS
 * chấm theo bốn tiêu chí band, W là bài viết của lớp thường chấm theo điểm đạt/tổng điểm.
 * Cộng chúng vào một cột thì con số ấy không trả lời được câu hỏi nào.
 *
 * Hai mã dưới cùng là mã CŨ, chỉ để đọc dữ liệu chưa di trú.
 */
const REGULAR_TO_CATEGORY: Record<string, CaseCategory> = {
  listening: 'listening',
  reading: 'reading',
  writing: 'writing',
  speaking: 'speaking',
  prep_writing: 'writing',
  pronunciation: 'speaking',
  tong_hop: 'tong_hop',
};

/** Đưa một chủ đề bất kỳ (kỹ năng FT, kỹ năng lớp thường) về đúng một hạng mục. */
export function categoryOf(topic: string | null | undefined): CaseCategory | null {
  if (!topic) return null;
  if ((CASE_CATEGORIES as readonly string[]).includes(topic) || laMonRieng(topic)) return topic as CaseCategory;   // Đợt 50a: môn tự đặt = chính nó
  return REGULAR_TO_CATEGORY[topic] ?? null;
}

export function caseCategoryLabel(category: string | null | undefined): string {
  return CASE_CATEGORY_LABEL[category as CaseCategory] ?? (category ? tenMon(null, category) : O_TRONG);
}

/**
 * KHOÁ CHỐNG TRÙNG của một Case — MỘT chỉ mục duy nhất, gói mọi quy tắc gộp vào một chuỗi để `ON CONFLICT` không phải chép lại
 * mệnh đề `WHERE` của từng chỉ mục một phần.
 *
 *   a:{học viên}:{lộ trình}:{hạng mục}   Case học thuật — sống suốt khoá
 *   null                                 Case mở SONG SONG có chủ ý (xem cảnh báo Case trùng)
 *
 * (Trước 21/09/2026 còn hai dạng khoá cho Case Ý thức — theo học viên và theo lượt MT; mô hình đó đã bỏ.)
 *
 * `null` không vướng chỉ mục duy nhất vì SQLite coi mỗi NULL là một giá trị khác nhau — đúng thứ cần cho Case song song: hợp lệ,
 * nhưng phải là quyết định có ý thức của người mở.
 */
export function caseDedupKey(input: {
  category: CaseCategory | null;
  studentId: number | null; cycleId: number | null;
  parallel?: boolean;
}): string | null {
  if (input.parallel) return null;
  if (!input.studentId || !input.category) return null;
  return `a:${input.studentId}:${input.cycleId ?? 0}:${input.category}`;
}

/**
 * MỐC trong vòng đời một case. Case sống suốt khoá nên phải đọc được nó đã đi qua những gì.
 *
 * `repeat` và `recurrence` khác nhau ở chỗ Case lúc đó đang mở hay đã đóng — và đó là khác
 * biệt người dùng cần thấy: "vẫn chưa đạt kết quả" khác hẳn "tưởng xong rồi mà hỏng lại".
 */
export const MILESTONE_KINDS = [
  'opened', 'repeat', 'recurrence', 'passed', 'closed', 'extended', 'route_changed',
  /* PR-SOS (K3-21): Xác nhận Case + ba mốc của thẻ Không cần theo dõi. */
  'xac_nhan_case', 'xin_khong_theo_doi', 'ql_duyet_khong_theo_doi', 'ql_tu_choi_khong_theo_doi',
  /* PR-LT2a (T54, M-05): kế hoạch bổ trợ lớp thường — nộp · Quản lý duyệt · Quản lý từ chối. */
  'nop_ke_hoach', 'ke_hoach_duyet', 'ke_hoach_tu_choi',
  /* PR-LUI-a2: Quản lý mở lại Case đã hoàn thành (PR-BV dùng chung mốc này khi nhập lại điểm). */
  'reopened',
  /* OV-1c: Overall ≥ kỳ vọng sau khi kỹ năng dời có điểm — Case đã có người làm giữ, GV tự đóng. */
  'overall_dat',
  /* OV-13a (C): GVCN / QL kết thúc sớm PA theo quy chế — ghi chú = lý do, người = người bấm. */
  'ket_thuc_pa',
] as const;
export type MilestoneKind = (typeof MILESTONE_KINDS)[number];
export const MILESTONE_KIND_LABEL: Record<MilestoneKind, string> = {
  opened: t('Mở Case'),
  repeat: t('Chưa đạt tiếp'),
  recurrence: t('Tái phát'),
  passed: t('Đã đạt kỳ vọng'),
  closed: t('Chốt kết quả'),
  extended: t('Kéo dài theo dõi'),
  route_changed: t('Sang lộ trình mới'),
  xac_nhan_case: t('Xác nhận Case'),
  xin_khong_theo_doi: t('Xin không theo dõi'),
  ql_duyet_khong_theo_doi: t('Head duyệt không theo dõi'),
  ql_tu_choi_khong_theo_doi: t('Head từ chối không theo dõi'),
  nop_ke_hoach: t('Nộp kế hoạch bổ trợ'),
  ke_hoach_duyet: t('Head duyệt kế hoạch'),
  ke_hoach_tu_choi: t('Head từ chối kế hoạch'),
  reopened: t('Mở lại'),
  overall_dat: t('Overall đã đạt'),
  ket_thuc_pa: t('Kết thúc PA'),
};

/**
 * TÊN CASE TỰ SINH, cập nhật theo MỐC MỚI NHẤT.
 *
 * Suy lúc hiển thị chứ không ghi vào database: sửa điểm thì tên đổi theo, không để lại một
 * cái tên cũ nói sai sự thật. Tiền tố (MT{n} với Fast Track, "Giữa khoá"/"Cuối khoá" với
 * lớp thường) là cách nhận ra Case sinh từ điểm; Case do giáo viên tự báo không có tiền tố.
 */
export function caseTitle(c: {
  category: string | null; latestAttemptNo?: number | null;
  /** `mock` | `progress` | `final`. Lớp thường KHÔNG được gọi bài của mình là "MT". */
  latestAttemptKind?: string | null;
  /** Đợt 50b: tên riêng của bài. */
  tenBai?: string | null;
  /** Mã chương trình của lớp (MH2): FOU → "Grammar + Vocabulary", Pre FOU → "Tổng hợp". Không rõ → tên chung. */
  chuongTrinh?: string | null;
}): string {
  const label = c.category ? tenMon(c.chuongTrinh, c.category) : caseCategoryLabel(c.category);
  /*
   * TIỀN TỐ GỌI ĐÚNG TÊN BÀI. Trước vòng 5 mọi Case đều mang tiền tố "MT{n}", kể cả Case
   * sinh từ một bài Progress Test của lớp Foundation — người đọc thấy "MT1" ở một lớp
   * không hề có Mock Test nào.
   */
  const kind = c.latestAttemptKind ?? 'mock';
  const prefix = !c.latestAttemptNo ? ''
    : c.tenBai ? `${c.tenBai} - `
    : kind === 'final' ? 'Final Test - '
    : kind === 'progress' ? 'Progress Test - '
    : kind === 'checkpoint' ? `${tenLoaiBai(kind, c.latestAttemptNo)} - `
    : `MT${c.latestAttemptNo} - `;
  return t('{prefix}{label} dưới kỳ vọng', { prefix, label });
}

/**
 * KẾT QUẢ CHUNG CỦA CẢ CASE — bốn mức bấm nhanh, owner chọn 13/09/2026.
 *
 * Khác với `FOLLOWUP_OUTCOMES` (quan sát sau MỘT phương án), đây là kết luận cho CẢ Case
 * sau khi mọi phương án đã có kết quả. Bốn mức cố định để sau này trả lời được câu hỏi
 * "phương án nào hay ăn thua", thứ mà một ô gõ tự do không bao giờ trả lời được.
 */
export const CASE_OUTCOMES = ['much_better', 'improved', 'unchanged', 'worse'] as const;
export type CaseOutcome = (typeof CASE_OUTCOMES)[number];
export const CASE_OUTCOME_LABEL: Record<CaseOutcome, string> = {
  much_better: t('Tiến bộ rõ'),
  improved: t('Tiến bộ một phần'),
  unchanged: t('Không tiến bộ'),
  worse: t('Kém hơn'),
};
/** U1-L02: cùng tên thì cùng màu với kết quả PA (`OUTCOME_TONE`, khoá khác: `improved` ở đây là "Tiến bộ một phần"). */
export const CASE_OUTCOME_TONE: Record<CaseOutcome, 'ok' | 'warn' | 'danger'> = { much_better: 'ok', improved: 'warn', unchanged: 'warn', worse: 'danger' };

/** Sau khi đã chấm mức độ thành công thì Case đi đâu. */
export const CASE_DECISIONS = ['end', 'extend'] as const;

/**
 * BỘ PHÂN LOẠI NGUYÊN NHÂN — chỉ dùng cho mạch HỌC THUẬT.
 *
 * Mạch nói em vướng ở KỸ NĂNG nào (dữ liệu điểm biết được điều đó). Bộ này nói VÌ SAO, và
 * đó là nhận định của người dạy — hệ thống không tự chẩn đoán. Mỗi nhánh luôn có "Khác" để
 * không ép người ghi chọn bừa.
 *
 * Writing dùng CHUNG một bộ cho cả W1 và W2: bốn tiêu chí chấm là như nhau, chỉ khác đề bài.
 */
export type IssueNode = {
  /** Mã ỔN ĐỊNH. Đổi nhãn hiển thị được, đổi mã thì mất lịch sử. */
  code: string;
  label: string;
  /** Một câu giải thích khi nhãn dễ bị hiểu lẫn với nhãn bên cạnh. */
  hint?: string;
  /** CAU-HINH-CASE-SOS: nhóm Quản trị đã ẩn — chỉ còn hiện khi Case / ô đang gắn nó (`giu`). */
  an?: true;
};

export type IssueBranch = {
  /** Khớp với chủ đề mạch. Writing dùng chung cho `writing1` và `writing2`. FOU: `gv` (G+V), `phat_am` (P); Pre FOU: `tong_hop` (T57). */
  key: 'listening' | 'reading' | 'writing' | 'speaking' | 'gv' | 'phat_am' | 'tong_hop';
  label: string;
  items: IssueNode[];
};

const other = (code: string): IssueNode => ({ code, label: t('Khác') });

/**
 * DANH MỤC PHÂN LOẠI VẤN ĐỀ — bộ của vòng 7 (mục 6.4).
 *
 * Đây là câu trả lời cho "vấn đề của em thuộc loại gì", và nó **bắt buộc** khi mở case:
 * không có phân loại thì Case không vào được bảng tổng hợp nào, và ba tháng sau không ai
 * trả lời được "trung tâm mình hay vướng cái gì nhất".
 *
 * Bộ cũ bị THAY, không phải bổ sung. Để hai bộ cùng sống thì cùng một vấn đề sẽ được đếm
 * dưới hai cái tên và mọi báo cáo đều sai — mục 6.4 nói rõ điều này.
 */
export const ISSUE_TAXONOMY: IssueBranch[] = [
  {
    key: 'listening', label: 'Listening',
    items: [
      { code: 'student.listening.language', label: t('Từ vựng / ngữ pháp') },
      { code: 'student.listening.technique', label: t('Tư duy và kỹ năng làm bài') },
      { code: 'student.listening.focus', label: t('Tâm lý và độ tập trung') },
      {
        code: 'student.listening.sound',
        label: t('Ngôn ngữ'),
        /*
         * "Ngôn ngữ" ở Listening KHÔNG phải vốn từ — nó là chuyện tai nghe ra được gì.
         * Không giải thích thì nó và "Từ vựng / ngữ pháp" sẽ bị chọn lẫn lộn, và hai hạng
         * mục lẫn nhau thì bảng tổng hợp mất nghĩa.
         */
        hint: t('Nhận diện âm, nối âm, trọng âm, tốc độ lời nói — khác với vốn từ và ngữ pháp.'),
      },
      other('student.listening.other'),
    ],
  },
  {
    key: 'reading', label: 'Reading',
    items: [
      { code: 'student.reading.language', label: t('Từ vựng / ngữ pháp') },
      { code: 'student.reading.technique', label: t('Kỹ năng làm bài') },
      { code: 'student.reading.logic', label: t('Tư duy logic') },
      { code: 'student.reading.time', label: t('Quản lý thời gian') },
      other('student.reading.other'),
    ],
  },
  {
    key: 'writing', label: 'Writing',
    items: [
      { code: 'student.writing.task', label: t('Đáp ứng yêu cầu đề') },
      { code: 'student.writing.organisation', label: t('Tổ chức bài / liên kết ý') },
      { code: 'student.writing.lexical', label: t('Từ vựng') },
      { code: 'student.writing.grammar', label: t('Ngữ pháp') },
      other('student.writing.other'),
    ],
  },
  {
    key: 'speaking', label: 'Speaking',
    items: [
      { code: 'student.speaking.fluency', label: t('Trôi chảy / mạch lạc') },
      { code: 'student.speaking.lexical', label: t('Từ vựng') },
      { code: 'student.speaking.grammar', label: t('Ngữ pháp') },
      { code: 'student.speaking.pronunciation', label: t('Phát âm') },
      other('student.speaking.other'),
    ],
  },
  /* T57: nguyên nhân theo MÔN, không theo tiêu chí IELTS. FOU G+V, FOU P, Pre FOU Tổng hợp (mã mới, giữ tiền tố `student.` — Q6). */
  {
    key: 'gv', label: 'Grammar + Vocabulary',
    items: [
      { code: 'student.gv.vocabulary', label: t('Từ vựng') },
      { code: 'student.gv.grammar', label: t('Ngữ pháp') },
      other('student.gv.other'),
    ],
  },
  {
    key: 'phat_am', label: 'Pronunciation',
    items: [
      { code: 'student.phat_am.sound', label: t('Âm') },
      { code: 'student.phat_am.stress', label: t('Trọng âm') },
      { code: 'student.phat_am.intonation', label: t('Ngữ điệu') },
      other('student.phat_am.other'),
    ],
  },
  {
    key: 'tong_hop', label: t('Tổng hợp'),
    items: [
      { code: 'student.tong_hop.language', label: t('Từ vựng / ngữ pháp') },
      { code: 'student.tong_hop.receptive', label: t('Kỹ năng nghe – đọc') },
      { code: 'student.tong_hop.productive', label: t('Kỹ năng nói – viết') },
      { code: 'student.tong_hop.focus', label: t('Tâm lý và độ tập trung') },
      other('student.tong_hop.other'),
    ],
  },
];

const NHANH_KEYS: readonly IssueBranch['key'][] = ['listening', 'reading', 'writing', 'speaking', 'gv', 'phat_am', 'tong_hop'];
const nodeCua = (m: MucNguyenNhan): IssueNode => ({ code: m.ma, label: tenHien(m), ...(m.giaiThich ? { hint: dichGiai(m.giaiThich) } : {}), ...(m.an ? { an: true as const } : {}) });
const dichGiai = (s: string) => tenHien({ ten: s });

/**
 * CAU-HINH-CASE-SOS: nhãn đọc từ cấu hình (Quản trị sửa được). `pb` = phiên bản Case chụp lúc chọn (`case_issues.taxonomy_version`) — đổi tên sau
 * đó Case cũ vẫn ra tên lúc chọn; `ct` chọn bên FT / lớp thường trước, không thấy thì bên kia. Mã không còn trong cấu hình → chính mã (không đoán).
 */
export function issueLabel(code: string | null | undefined, pb?: number | null, ct?: string | null): string {
  if (!code) return t('Chưa phân loại');
  /* `.map(issueLabel)` truyền (chỉ số, mảng) — coi như không có phiên bản / chương trình (tên đang dùng). */
  if (ct != null && typeof ct !== 'string') { ct = null; pb = undefined; }
  const nn = cauHinhPb('nguyen_nhan', pb).du_lieu;
  const k = issueBranchOf(code);
  const ben = benCua(ct);
  const m = (k && (nn[ben][k as NhanhNN]?.find((x) => x.ma === code) ?? nn[ben === 'ft' ? 'thuong' : 'ft'][k as NhanhNN]?.find((x) => x.ma === code)));
  return m ? tenHien(m) : code;
}

/** Nhánh phân loại của một mã — đọc từ chính mã (`student.<nhánh>.…`). NULL nghĩa là mã không thuộc nhánh nào — không đoán bừa. */
export function issueBranchOf(code: string | null | undefined): IssueBranch['key'] | null {
  const k = code?.match(/^student\.([a-z_]+)\./)?.[1];
  return k && (NHANH_KEYS as readonly string[]).includes(k) ? (k as IssueBranch['key']) : null;
}

/**
 * Bộ phân loại dùng được cho một chủ đề.
 *
 * W1 và W2 cùng dùng bộ Writing — hai task chấm riêng nhưng nguyên nhân thì cùng một họ.
 * FOU: ô W là G+V, ô S là P — nguyên nhân theo môn (T57). `ct` không rõ → bộ theo kỹ năng như cũ.
 */
export function nhanhPhanLoai(topic: string, ct?: string | null): IssueBranch['key'] | null {
  const c = programmeOf(ct);
  if (topic === 'tong_hop' || laMonRieng(topic)) return 'tong_hop';
  if (c === 'FOU' && (topic === 'writing' || topic === 'prep_writing')) return 'gv';
  if (c === 'FOU' && (topic === 'speaking' || topic === 'pronunciation')) return 'phat_am';
  const k = topic === 'writing1' || topic === 'writing2' || topic === 'prep_writing' ? 'writing' : topic === 'pronunciation' ? 'speaking' : topic;
  return (['listening', 'reading', 'writing', 'speaking'] as const).includes(k as any) ? (k as IssueBranch['key']) : null;
}
/**
 * CAU-HINH-CASE-SOS: nhóm CHƯA ẨN của bên FT / lớp thường (`benCua(ct)`), đúng thứ tự Quản trị xếp. `giu` = mã đang gắn trên Case / ô — vẫn trả kể cả
 * đã ẩn (`an: true`), để sửa Case cũ không mất nhóm đã chọn.
 */
export function issuesForTopic(topic: string, ct?: string | null, o: { giu?: readonly (string | null | undefined)[] } = {}): IssueNode[] {
  const nn = cauHinh('nguyen_nhan').du_lieu;
  const ben = benCua(ct);
  const giu = new Set(o.giu?.filter(Boolean) as string[] | undefined);
  /* Nhánh chỉ có ở một bên (Tổng hợp, G+V, Pronunciation = lớp thường) mà nơi gọi không biết chương trình → lấy bên có nhánh (như mã cũ). */
  return nhanhCua(topic, ct).flatMap((key) => nn[ben][key] ?? nn[ben === 'ft' ? 'thuong' : 'ft'][key] ?? [])
    .filter((m) => !m.an || giu.has(m.ma)).map(nodeCua);
}

/** N126 ⑳ (#65): môn gộp KET / PET (L+S, R+W) = nhóm của HAI môn thành phần — trước đây trả rỗng nên ô nhóm nguyên nhân không có chip để chọn. */
const MON_GOP_CASE: Record<string, readonly string[]> = { listening_speaking: ['listening', 'speaking'], reading_writing: ['reading', 'writing'] };
function nhanhCua(topic: string, ct?: string | null): IssueBranch['key'][] {
  return (MON_GOP_CASE[topic] ?? [topic]).map((t) => nhanhPhanLoai(t, ct)).filter((k): k is IssueBranch['key'] => !!k);
}

/**
 * Mã nhóm được LƯU cho một kỹ năng: nhóm chưa ẩn của CẢ HAI bên (nơi gọi không phải lúc nào cũng biết chương trình) + mã đang có trên dòng (`giu`).
 * Ô chọn dùng `issuesForTopic` (đúng bên); máy chủ kiểm bằng hàm này để không 400 nhầm.
 */
export function maNhomHopLe(topic: string, ct?: string | null, giu: readonly (string | null | undefined)[] = []): Set<string> {
  const keys = nhanhCua(topic, ct);
  const r = new Set<string>(giu.filter((x): x is string => !!x && (keys.length ? keys.includes(issueBranchOf(x)!) : issueBranchOf(x) === null)));
  for (const key of keys) for (const ben of ['ft', 'thuong'] as const) for (const m of cauHinh('nguyen_nhan').du_lieu[ben][key] ?? []) if (!m.an) r.add(m.ma);
  return r;
}

/**
 * "Hoàn cảnh kèm theo" đã BỎ (owner chốt 10/09/2026) — thay bằng một ô Ghi chú không bắt
 * buộc. Bắt người ghi chọn hoàn cảnh từ một danh sách là thêm một bước cho thứ mà một câu
 * chữ nói rõ hơn nhiều.
 */
export const ISSUE_ROLES = ['primary', 'secondary'] as const;

// ------------------------------------------------ Nguồn Case, hướng xử lý, tác động

/**
 * MỨC ĐỘ GẤP do người báo nhận định. KHÁC HẲN `sos_level`.
 *
 * `sos_level` là số kỹ năng dưới kỳ vọng ở một bài — một con số đo được. Mức độ gấp là
 * cảm nhận của người báo. Nếu để giáo viên gõ thẳng "SOS 2" mà không có bài nào, thì con
 * số SOS trên mọi báo cáo sẽ mang hai nghĩa khác nhau và không cộng được nữa.
 */
/**
 * HAI MỨC, KHÔNG BA (mục 6.3). "Bình thường" đã bỏ.
 *
 * Lý do bỏ: một vấn đề đã được mở thành Case thì tự nó đã là việc phải làm — gắn nhãn "bình
 * thường" cho nó chỉ nói được một điều là người báo không muốn chọn gì cả. Và vì nó là mặc
 * định nên gần như mọi Case đều mang nhãn đó, khiến cột Mức độ không phân biệt được gì.
 *
 * Hai mức còn lại đều DẪN TỚI MỘT HẠN KHÁC NHAU, nên chúng có việc để làm.
 */
/**
 * #4 bản rà 11/11 (G2-11, chủ SP "Theo hết 10 đề xuất"): MỘT ngưỡng chữ tối thiểu cho Mô tả Case · Nội dung PA (cả Xác nhận PA quy chế) · Nhận xét kết quả PA ·
 * Kết luận Chốt Case / Nhập bù. Trước: 15 · 8 / 15 · 8 · 10 — mỗi nơi một số, bị chặn vô cớ. Web + máy chủ dùng chung.
 */
export const CHU_TOI_THIEU_CASE = CHU_TOI_THIEU;   // N50 (6)
export const URGENCY_LEVELS = ['attention', 'urgent'] as const;
export type UrgencyLevel = (typeof URGENCY_LEVELS)[number];

/** Mức mặc định khi người báo không chọn gì — vẫn là một mức có hạn, không phải "không sao". */
export const DEFAULT_URGENCY: UrgencyLevel = 'attention';

/**
 * Nhãn CÓ CẢ MỨC ĐÃ BỎ, để dữ liệu và nhật ký cũ đọc ra được chữ chứ không ra mã thô.
 * Danh sách chọn thì chỉ lấy từ `URGENCY_LEVELS`.
 */
export const URGENCY_LABEL: Record<string, string> = {
  /*
   * ĐỔI TÊN 21/09/2026 (rulebook v3, T7): mức `attention` đổi tên hiển thị thành "Bình thường" (lịch sử tên cũ: xem plan.md mục 14). Chỉ đổi CHỮ:
   * mã `attention` giữ nguyên. Mức cũ `normal` (đã chuyển sang `attention` khi nâng cấp) đọc ra cùng chữ, không ra mã thô.
   */
  normal: t('Bình thường'), attention: t('Bình thường'), urgent: t('Gấp'),
};
export const URGENCY_TONE: Record<string, 'neutral' | 'warn' | 'danger'> = {
  /* PR-N1 A8: "Bình thường" không tô màu cảnh báo — chỉ "Gấp" có màu. */
  normal: 'neutral', attention: 'neutral', urgent: 'danger',
};

// ---------------------------------------------------------------- Ý thức KHÔNG còn nằm ở đây

/*
 * HẾT HIỆU LỰC 21/09/2026: cửa sổ gộp báo cáo Ý thức ba ngày (C03), hạn chốt Case Ý thức 7 ngày, luật "đợt Ý thức đã đóng thì
 * tạo đợt mới liên kết" (C04) và cột `episode_no`. Lý do: rule book mục 18 bỏ hẳn mô hình Case Ý thức — mỗi vi phạm là một dòng
 * độc lập, không còn đợt để gộp hay để đóng. Hằng số C03/C04 ở `policy.ts` được GIỮ kèm chú thích hết hiệu lực, không xoá dấu vết.
 */

/**
 * HƯỚNG XỬ LÝ — khác với TRẠNG THÁI.
 * Trạng thái nói Case đang mở hay đã xong. Hướng xử lý nói định làm gì với nó.
 * "Chỉ theo dõi" là hướng xử lý hợp lệ mà Case vẫn đang mở.
 */
export const DISPOSITIONS = ['monitor', 'offline', 'no_action', 'action', 'other'] as const;
export type Disposition = (typeof DISPOSITIONS)[number];

/**
 * HỆ THỐNG TỰ ĐÓNG CASE — S16 (em kết thúc khoá) và S17 (em đổi chương trình), chủ sản phẩm chốt 21/09/2026 đêm; §3.9 bảng luật lộ
 * trình thêm chiều lớp thường → FT. Case đóng kiểu này KHÔNG có kết quả: việc đóng không phải một kết quả hỗ trợ, và PA bị huỷ vì nó
 * không tính. PA đã xong có kết quả thật trước đó VẪN tính hiệu quả (planning review 22/09, Q7). Lịch sử giữ nguyên.
 * Chữ "lớp thường" thay "Normal" theo đặc tả §2 (không viết "Normal" trên màn).
 */
export const SYSTEM_CLOSE_REASONS = ['course_ended', 'moved_to_normal', 'moved_to_ft', 'luot_da_huy', 'ket_qua_huy', 'doi_quyet_dinh', 'overall_dat', 'cho_chot_sos', 'ket_thuc_lo_trinh', 'khong_con_hoc_mon', 'luu_tru', 'ky_vong_doi', 'qua_han_30', 'don_qua_han'] as const;
export type SystemCloseReason = (typeof SYSTEM_CLOSE_REASONS)[number];
export const SYSTEM_CLOSE_REASON_LABEL: Record<SystemCloseReason, string> = {
  course_ended: t('Học viên kết thúc khoá'),
  moved_to_normal: t('Chuyển sang lớp thường'),
  moved_to_ft: t('Lên FT'),
  /* PR-MT (T67): huỷ cả lượt → Case sinh RIÊNG từ lượt đó đóng theo; không tính thất bại, không vào hiệu quả PA. */
  luot_da_huy: t('Lượt đã huỷ'),
  /* PR-MTa (T2): MT bị dời vượt → kết quả huỷ (lưu ở `ket_qua_huy`), Case sinh riêng từ lượt đó đóng theo. */
  ket_qua_huy: t('Kết quả MT đã huỷ'),
  /* PR-CT2 (§8): đổi / huỷ quyết định lộ trình sau khi bổ trợ Final đã sinh sớm, chưa ai đụng → Case do lần sinh đó mở đóng theo. */
  doi_quyet_dinh: t('Đổi quyết định lộ trình'),
  /* OV-1c (đặc tả 3.2): kỹ năng dời có điểm, Overall ≥ kỳ vọng → xoá SOS — Case tự tạo chưa ai đụng đóng theo. */
  overall_dat: t('Overall đạt'),
  /* OV-1c (migrate `prOv1c`): Case sinh từ điểm đầu tiên theo luật cũ, lượt chưa chốt, chưa ai đụng — tạo lại lúc lượt chốt. */
  cho_chot_sos: t('Chờ chốt SOS'),
  /* P7 (N12, Q2): mở Lộ trình mới sau thi — Case chưa xong của lộ trình cũ đóng; PA đang chạy "Dừng — kết thúc lộ trình", không vào Hiệu quả PA. */
  ket_thuc_lo_trinh: t('Kết thúc lộ trình'),
  /* P8 (N13, Q5): bỏ môn giữa lộ trình — Case mở của môn đó đóng; PA đang chạy "Dừng — không còn học môn", không vào Hiệu quả PA. Bật lại môn không mở lại. */
  khong_con_hoc_mon: t('Không còn học môn'),
  /* Lưu trữ (chủ SP 26/11): em Tạm dừng → Case chưa xong đóng hẳn; Quay lại học không mở lại, Hoàn tác Tạm dừng mở lại. */
  luu_tru: t('Học viên vào Lưu trữ'),
  /* VH3 #5 (PTA chốt 02/12): Kỳ vọng đầu ra đổi (Không đạt · Trung tâm → Đạt / Học viên / bớt kỹ năng) — Case + PA máy tạo chưa có ghi nhận huỷ theo. */
  ky_vong_doi: t('Kỳ vọng đầu ra đã đổi'),
  /* N203 (chủ SP 10/12): việc / Case quá hạn > 30 ngày tự đóng (hàm đêm) · kịch bản dọn lúc deploy. Mở lại được (`worklist/dongQuaHan30.ts`). */
  qua_han_30: t('Quá hạn > 30 ngày — tự đóng'),
  don_qua_han: t('Dọn quá hạn > 30 ngày (10/12)'),
};

/**
 * HAI HỌ VIỆC, TÁCH BẠCH — và chính sự tách bạch đó bỏ được một câu hỏi cho giáo viên.
 *
 * PHƯƠNG ÁN HỖ TRỢ là việc giáo viên tự xoay được. ĐỀ XUẤT là việc phải có Quản lý trả
 * lời — lùi lịch thi, xin nguồn lực ngoài định mức, mời CX/GĐCN vào cuộc. Vì chọn nhóm
 * Đề xuất TỨC LÀ đang xin ý kiến, ô tick "cần Quản lý duyệt" chỉ còn hiện ở nhóm thứ nhất.
 *
 * Đã bỏ: `meeting` và `ops_policy` (owner chốt 10/09/2026; việc lùi lịch thi nay có ô riêng
 * trong nhóm Đề xuất).
 *
 * HỌ THỨ BA (gặp em, gọi phụ huynh, thư cảnh cáo) TỪNG LÀ phương án của Case Ý thức/Khác — HẾT HIỆU LỰC 21/09/2026: Ý thức không
 * còn là Case nên không còn phương án; việc đó nay là BIỆN PHÁP XỬ LÝ (`./yThuc.ts`), một bảng riêng nối nhiều–nhiều với vi phạm.
 *
 * `meeting_cx` và `reschedule_mt` còn ở `PROPOSAL_KINDS` chỉ để ĐỌC dữ liệu cũ; form của Case học thuật không còn cho chọn chúng.
 */
export const SUPPORT_KINDS = ['self_study', 'tutor', 'kem_gv', 'teaching_adjust', 'extra_homework', 'other'] as const;
export const PROPOSAL_KINDS = ['reschedule_mt', 'extra_support', 'meeting_cx', 'other_proposal'] as const;
/** PR-LT2a: PA do HỆ THỐNG tạo (Bổ trợ Giữa khoá) — không nằm trong danh sách chọn Thêm PA / Thay PA, người dùng không tự tạo. */
export const SYSTEM_KINDS = ['bo_tro', 'bo_tro_mien_phi'] as const;
export const INTERVENTION_KINDS = [...SUPPORT_KINDS, ...PROPOSAL_KINDS, ...SYSTEM_KINDS] as const;
export type InterventionKind = (typeof INTERVENTION_KINDS)[number];
/** Nhãn GỐC (mã) — bản gốc của cấu hình + nhãn mã chỉ đọc / mã hệ thống. Nơi hiển thị đọc `INTERVENTION_KIND_LABEL` / `tenLoaiPa`. */
export const NHAN_LOAI_PA_GOC: Record<InterventionKind, string> = {
  self_study: t('Xếp tự học'),
  tutor: t('Học Tutor'),
  /* N634: phương án riêng, GV tự chọn; không mốc SOS nào tự sinh. */
  kem_gv: t('Kèm 1-1 với GV'),
  teaching_adjust: t('Điều chỉnh cách dạy'),
  extra_homework: t('Tăng cường bài tập'),
  /* Mã cũ: "Khác" tự thực hiện đã bỏ khỏi danh sách chọn (mục 8.1), giữ để đọc dữ liệu cũ. */
  other: t('Khác (mục cũ)'),
  reschedule_mt: t('Dời lịch thi'),
  extra_support: t('Hỗ trợ học thuật'),
  /* Giữ ĐÚNG chức danh của trung tâm, không tự đổi thành "Ban giám đốc" hay tên khác. */
  meeting_cx: t('Meeting CX/GĐCN'),
  other_proposal: t('Khác'),
  bo_tro: t('Bổ trợ'),
  /** PR-LT2b (T47, M-05): sau Cuối khoá — miễn phí học viên, không tính lương GV; kết quả cuối là Mini Test. */
  bo_tro_mien_phi: t('Bổ trợ miễn phí'),
};
/** CAU-HINH-CASE-SOS: tên loại PA theo cấu hình (bản `pb` của PA, null → đang dùng); mã hệ thống / mã cũ chỉ đọc → nhãn gốc; mã lạ → "Khác" (N524: không hiện mã). */
export function tenLoaiPa(kind: string, pb?: number | null): string {
  const m = cauHinhPb('phuong_an', pb).du_lieu.muc.find((x) => x.ma === kind);
  return m ? tenHien(m) : NHAN_LOAI_PA_GOC[kind as InterventionKind] ?? t('Khác');
}
/**
 * `INTERVENTION_KIND_LABEL[kind]` giữ nguyên cho ~60 chỗ đọc, nhưng tra cấu hình đang dùng (Quản trị đổi tên → mọi nơi đổi theo).
 * ponytail: Proxy để không sửa 60 chỗ; chỗ nào cần tên theo bản PA (đổi tên sau khi tạo) → `tenLoaiPa(kind, pb)`.
 */
export const INTERVENTION_KIND_LABEL: Record<InterventionKind, string> = new Proxy(NHAN_LOAI_PA_GOC, {
  get: (goc, k) => (typeof k === 'string' ? tenLoaiPa(k) : Reflect.get(goc, k)),
});

/** Đợt 55c (việc 10): dấu bước Phương án ở khung Case. ✓ chỉ khi có PA đã chạy; Case đóng mà PA chưa chạy thì để trống. `cho` = còn PA chờ xác nhận / duyệt / đang thêm. */
export function ttBuocPa(o: { canDong: boolean; ds: readonly { awaitingConfirmation?: boolean; chuaChay?: boolean; approvalState?: string | null }[]; cho: boolean; dangLam: boolean }): 'xong' | 'dang' | 'cho' {
  if (o.ds.some((x) => !x.awaitingConfirmation && !x.chuaChay && x.approvalState !== 'declined') && !(o.canDong && o.cho)) return 'xong';
  return o.canDong && (o.dangLam || o.ds.some((x) => !x.awaitingConfirmation)) ? 'dang' : 'cho';
}

/** Bước Phương án đã ✓ vẫn phải bày đủ thẻ: còn một PA chờ xác nhận, chờ Head, chưa chạy, hoặc Head vừa từ chối đổi. */
export const paCanThay = (x: { status?: string; awaitingConfirmation?: boolean; chuaChay?: boolean; approvalState?: string | null; theXoa?: unknown; theKetThuc?: unknown; yeuCau?: unknown; doiPa?: unknown; xinYKien?: { trangThai?: string } | null }): boolean =>
  !!(x.awaitingConfirmation || x.chuaChay || x.approvalState === 'pending' || x.theXoa || x.theKetThuc || x.yeuCau || x.xinYKien?.trangThai === 'cho' || (x.doiPa && (x.status === 'started' || x.status === 'planned')));

/** PA Head từ chối mà sau đó chưa ai lập PA khác: mở Case thì bày sẵn thẻ PA để người lập thấy lời từ chối. Hệ thống không nối PA mới với PA bị từ chối, nên lấy theo thời điểm. */
export const conPaTuChoi = (ds: readonly { approvalState?: string | null; approvalAt?: string | null; createdAt?: string | null }[]): boolean =>
  ds.some((x) => x.approvalState === 'declined' && !ds.some((y) => y.approvalState !== 'declined' && (y.createdAt ?? '') > (x.approvalAt ?? '')));

/** Số chữ đầu giống nhau của hai câu, lùi về đầu từ. */
function soChuGiong(a: string, b: string): number {
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  if (i === a.length) return i;
  return a.lastIndexOf(' ', i - 1) + 1;
}
const CHU_PB_CHUNG = 16, CHU_PB_GON = 20;
/**
 * PA trùng tên trong một Case → vài chữ nội dung để phân biệt (id → chữ), như Lịch sử Case (N421 a). Nội dung mở đầu giống nhau quá `CHU_PB_CHUNG` chữ
 * thì lấy từ chỗ bắt đầu khác; giống hết thì ngày bắt đầu (`tu`). PA không trùng tên thì không có.
 */
export function chuPhanBietPa(ds: readonly { id: number; ten: string; moTa: string; tu?: string | null }[]): Map<number, string> {
  const ra = new Map<number, string>();
  for (const x of ds) {
    const khac = ds.filter((y) => y.id !== x.id && y.ten === x.ten).map((y) => chuMotDong(y.moTa));
    if (!khac.length) continue;
    const chu = chuMotDong(x.moTa), giong = Math.max(...khac.map((y) => soChuGiong(chu, y)));
    const pb = khac.includes(chu) ? x.tu || chu : giong >= CHU_PB_CHUNG && giong < chu.length ? `… ${chu.slice(giong)}` : chu;
    if (pb) ra.set(x.id, pb);
  }
  return ra;
}
/** Bước Phương án đã ✓ thu một dòng: "2 PA đang chạy · Kèm 1-1, Tự học". PA đang chạy trùng tên: tên nói một lần, kèm vài chữ phân biệt "Kèm 1-1 (…; …)". PA bị Head từ chối đếm riêng, không tính là đã xong; PA huỷ theo Case (Đợt 85) ghi "đã dừng". */
export function tomPaCase(ds: readonly { id: number; ten: string; chay: boolean; tuChoi?: boolean; dung?: boolean }[], pb: ReadonlyMap<number, string>): string {
  const chay = ds.filter((x) => x.chay), xong = ds.filter((x) => !x.chay && !x.tuChoi && !x.dung), dung = ds.filter((x) => x.dung && !x.tuChoi), tuChoi = ds.length - chay.length - xong.length - dung.length;
  const gon = (p: string) => (p.length > CHU_PB_GON ? `${(p.slice(0, CHU_PB_GON + 1).replace(/\s\S*$/, '') || p.slice(0, CHU_PB_GON)).replace(/[\s,.;:+-]+$/, '')}…` : p);
  const ten = [...new Set((chay.length ? chay : xong.length ? xong : dung).map((x) => x.ten))].map((n) => {
    const cung = chay.filter((x) => x.ten === n), chu = cung.length > 1 ? cung.flatMap((x) => (pb.has(x.id) ? [gon(pb.get(x.id)!)] : [])) : [];
    return chu.length ? `${n} (${chu.join('; ')})` : n;
  }).join(', ');
  return [chay.length ? t('{n} PA đang chạy', { n: chay.length }) : xong.length ? t('{n} PA đã xong', { n: xong.length }) : dung.length ? t('{n} PA đã dừng', { n: dung.length }) : '', ten, tuChoi ? t('{n} bị từ chối', { n: tuChoi }) : ''].filter(Boolean).join(' · ');
}

/**
 * Tên PA trong câu VIỆC TIẾP (`Ghi kết quả PA …`): PA do hệ thống tạo nói tên loại ("Bổ trợ", "Bổ trợ miễn phí") — mô tả dài của nó
 * (`1 buổi miễn phí (P) · 1 tuần · Mini Test sau buổi cuối · …`) nằm ở hàng PA, không nhồi vào cột Việc tiếp (PR-S5F-a). PA khác: câu người dạy viết.
 */
export function tenPaViecTiep(kind: string, moTa: string | null | undefined): string {
  const nhan = INTERVENTION_KIND_LABEL[kind as InterventionKind] ?? kind;
  return (SYSTEM_KINDS as readonly string[]).includes(kind) ? nhan : (moTa ?? '').trim() || nhan;
}

/**
 * DANH MỤC PHƯƠNG ÁN CỦA CASE HỌC THUẬT (mục 8.1).
 *
 * Hai họ việc: việc GIÁO VIÊN TỰ LÀM ĐƯỢC, và việc PHẢI CÓ QUẢN LÝ TRẢ LỜI. Chọn một mục ở họ thứ hai TỨC LÀ đang xin ý kiến —
 * không cần tick thêm ô nào. "Khác" chỉ còn ở họ đề xuất: một việc không gọi được tên mà giáo viên tự làm luôn thì không ai biết đã
 * làm gì; nếu nó thật sự cần thiết, nó đáng để Quản lý biết.
 *
 * (Trước 21/09/2026 danh mục còn tách theo nhóm Case và có bộ riêng cho Ý thức — gặp em, gặp phụ huynh, thư cảnh cáo. Bộ đó đã
 * thay bằng chín loại BIỆN PHÁP XỬ LÝ ở `./yThuc.ts`, một bảng riêng, không còn là phương án của case.)
 */
/** Bản GỐC hai họ (thứ tự + nhóm ban đầu của cấu hình). Danh sách chọn thật đọc cấu hình: `interventionKindsFor`. */
export const SELF_SERVE_KINDS: readonly InterventionKind[] = ['self_study', 'tutor', 'kem_gv', 'teaching_adjust', 'extra_homework'];
export const ACADEMIC_PROPOSAL_KINDS: readonly InterventionKind[] = ['extra_support', 'other_proposal'];

/**
 * Toàn bộ phương án chọn được cho một Case học thuật, theo đúng thứ tự bày ra trên form — CAU-HINH-CASE-SOS: mục CHƯA ẨN của cấu hình, theo nhóm
 * Quản trị đặt. `giu` = loại PA đang có (sửa PA cũ không mất loại đã ẩn).
 */
export function interventionKindsFor(giu?: string | null): { selfServe: readonly InterventionKind[]; proposals: readonly InterventionKind[] } {
  const ds = cauHinh('phuong_an').du_lieu.muc.filter((m) => !m.an || m.ma === giu);
  return {
    selfServe: ds.filter((m) => m.nhom === 'gv_tu_lam').map((m) => m.ma as InterventionKind),
    proposals: ds.filter((m) => m.nhom === 'can_ql_duyet').map((m) => m.ma as InterventionKind),
  };
}
/** Cờ của loại PA theo cấu hình (bản `pb`; mã không có → null). */
export const mucPaCua = (kind: string, pb?: number | null) => cauHinhPb('phuong_an', pb).du_lieu.muc.find((m) => m.ma === kind) ?? null;

/**
 * "Lùi lịch thi" phải nói rõ LÙI CÁI GÌ (mục 8.1).
 *
 * Hai thứ hoàn toàn khác nhau cùng được gọi là "lịch thi": kế hoạch thi IELTS thật của em,
 * và một phần thi trong một đợt MT. Chúng có quy tắc khác nhau, người quyết khác nhau, và
 * hệ quả khác nhau. Một đề xuất không nói rõ đối tượng thì người duyệt không biết mình đang
 * đồng ý với chuyện gì.
 */
export const RESCHEDULE_TARGETS = ['real_exam', 'mock_skill'] as const;
export type RescheduleTarget = (typeof RESCHEDULE_TARGETS)[number];
export const RESCHEDULE_TARGET_LABEL: Record<RescheduleTarget, string> = {
  real_exam: t('Kế hoạch thi thật của HV'),
  mock_skill: t('Một kỹ năng trong đợt MT'),
};

/** Chọn một loại trong nhóm Đề xuất TỨC LÀ đang xin ý kiến — không phải tick thêm gì. */
export function isProposalKind(kind: string): boolean {
  if ((PROPOSAL_KINDS as readonly string[]).includes(kind)) return true;   // mã cũ chỉ đọc (reschedule_mt, meeting_cx) vẫn là đề xuất
  return mucPaCua(kind)?.nhom === 'can_ql_duyet';
}

/**
 * QUY ĐỊNH CŨ "SOS 1–2 tự học, SOS 3 tutor" — GIỮ ĐỂ ĐỌC LẠI DỮ LIỆU CŨ, KHÔNG CÒN TỰ SINH.
 *
 * Từ vòng 7, điểm dưới kỳ vọng KHÔNG tự tạo phương án hỗ trợ nào nữa (mục 6.2). Hàm này chỉ
 * còn dùng để giải thích những phương án đã được sinh tự động trước đây, và để bước nâng cấp
 * nhận ra chúng. Đừng gọi nó để tạo phương án mới: quy định này nói em PHẢI được hỗ trợ, chứ
 * không nói ai làm, làm cái gì cụ thể và làm khi nào — ba thứ mà một phương án thật phải có.
 */
export function autoSupportKind(sosLevel: number, attemptNo: number): 'self_study' | 'tutor' {
  if (attemptNo >= 3) return 'tutor';
  return sosLevel >= 3 ? 'tutor' : 'self_study';
}

/**
 * Mức ưu tiên suy ra từ SOS. SUY LÚC HIỂN THỊ, không ghi vào Case — xem Q11.
 *
 * Hạn KHÔNG còn theo ba mức (7/5/3 ngày của vòng 4): từ 08/10 SOS 1–2 → 5 ngày, SOS 3 → 3 ngày — xem `soNgayHanXacNhan`.
 */
export function urgencyFromSos(sosLevel: number | null): 'normal' | 'attention' | 'urgent' {
  if (sosLevel === null || sosLevel <= 0) return 'normal';
  if (sosLevel >= 3) return 'urgent';
  return sosLevel === 2 ? 'attention' : 'normal';
}

/**
 * CHU KỲ XỬ LÝ CỦA PHƯƠNG ÁN HỌC THUẬT: HAI TUẦN.
 *
 * Owner chốt ở vòng 5, và luật này THAY THẾ hẳn luật cũ (hạn 3/5/7 ngày theo mức độ ưu tiên, hạn theo mức SOS, hạn theo lượt MT kế
 * tiếp).
 *
 *   Hạn = CHỦ NHẬT CỦA TUẦN THỨ HAI, tính tuần bắt đầu là tuần thứ nhất.
 *   Ví dụ: bắt đầu 14/09/2026 (thứ Hai) → hạn 27/09/2026. KHÔNG phải 04/10.
 *
 * Đếm theo tuần chứ không phải "cộng 14 ngày" là có lý do: mọi thứ khác của hệ thống — lịch MT, hạn nhập điểm, báo cáo — đều chạy
 * theo tuần thứ Hai→Chủ nhật. Một cái hạn rơi vào giữa tuần thì người ta phải nhớ riêng nó.
 *
 * Quá hạn KHÔNG chặn gì cả — nó là CẢNH BÁO BỔ SUNG, không thay trạng thái của phương án. (Ý thức không có chu kỳ hay hạn nào từ
 * 21/09/2026 — chỉ có một cảnh báo mềm 5 ngày, xem `./yThuc.ts`.)
 */
export const ACADEMIC_CYCLE_WEEKS = 2;

/** Thứ Hai của tuần chứa ngày đó. Chép lại ở đây để `shared/` không phụ thuộc máy chủ. */
function mondayOfIso(date: string): string {
  const d = new Date(`${date.slice(0, 10)}T00:00:00Z`);
  const dow = (d.getUTCDay() + 6) % 7;          // thứ Hai = 0
  d.setUTCDate(d.getUTCDate() - dow);
  return d.toISOString().slice(0, 10);
}

function addDaysIso(date: string, n: number): string {
  const d = new Date(`${date.slice(0, 10)}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** HẠN "n NGÀY" DÙNG CHUNG (T24, T66, M-16): n ngày liên tiếp theo lịch, TÍNH CẢ ngày bắt đầu. Quá hạn khi hôm nay > hạn. */
export function hanTheoNgay(batDau: string, n: number): string {
  if (!Number.isInteger(n) || n < 1) throw new Error(t('hanTheoNgay: số ngày phải ≥ 1 (nhận {n})', { n }));
  return addDaysIso(batDau, n - 1);
}
/** Quản lý trả lời Đề xuất PA / Xin hỗ trợ trong 5 ngày, tính cả ngày gửi (T54, K3-18). */
export const HAN_DUYET_NGAY = 5;
/** QTV2-HAN: hạn QL duyệt đề xuất PA (ngày) — bản tại `moc` (thiếu = bây giờ). `HAN_DUYET_NGAY` = bản gốc. */
export const hanDuyetNgay = (moc?: string | null) => hanTai('ql_duyet_pa', moc).ngay;
/** Hạn thẻ `giu_pa_gv`: số ngày SAU ngày gửi (hết ngày gửi + n) — bản tại `moc`. Quét máy chốt đọc `han_duyet` đã lưu từ số này. */
export const hanGiuPaGvNgay = (moc?: string | null) => hanTai('giu_pa_gv', moc).ngay;

/**
 * Hạn của một chu kỳ xử lý, tính từ ngày chu kỳ BẮT ĐẦU. Phương án cần duyệt thì ngày bắt đầu là NGÀY ĐƯỢC DUYỆT, không phải
 * ngày gửi — thời gian chờ Quản lý không được tính là giáo viên đã có thời gian làm.
 */
export function cycleDeadline(startDate: string): string {
  // Thứ Hai tuần bắt đầu + 13 ngày = Chủ nhật của tuần kế tiếp.
  return addDaysIso(mondayOfIso(startDate), ACADEMIC_CYCLE_WEEKS * 7 - 1);
}

/**
 * Câu giải thích cho giao diện, để người dùng không phải tự đoán luật. PR-N1 (T54, K3 §4c #3): nói hạn Quản lý trả lời theo
 * `HAN_DUYET_NGAY`; `cycleDeadline` ở trên chỉ còn bộ demo dùng.
 */
export function cycleDeadlineHint(): string {
  return t('Hạn Head trả lời: {HAN_DUYET_NGAY} ngày, tính cả ngày gửi.', { HAN_DUYET_NGAY: hanDuyetNgay() });
}

/**
 * TÍN HIỆU — thứ mà một kết quả dưới kỳ vọng sinh ra, và nó KHÔNG phải một Case (mục 6.2).
 *
 * Trước vòng 7, điểm dưới kỳ vọng tự mở ra một Case hoàn chỉnh kèm phương án hỗ trợ. Nghe
 * thì tiện, nhưng nó nói dối ở hai chỗ:
 *
 *   1. Máy KHÔNG chẩn đoán được nguyên nhân. Nó chỉ biết "band 5.5 < kỳ vọng 6.0". Một Case
 *      hoàn chỉnh phải có tên, mô tả và nhóm nguyên nhân — ba thứ chỉ người dạy mới biết.
 *   2. Máy KHÔNG xếp được tutor thay người. Một phương án tự sinh trông như đã có ai đó lo,
 *      trong khi thật ra chưa ai đụng vào.
 *
 * Nên từ nay điểm chỉ sinh TÍN HIỆU: "môn này dưới kỳ vọng, ai đó phải xem". Giáo viên bộ
 * môn xác minh môn mình. Chỉ khi có người xác minh thì mới thành Case — hoặc được ghi nhận là
 * không có vấn đề thật. (Tín hiệu Ý thức/Khác cho GVCN đã bỏ 21/09/2026: SOS chỉ sinh từ Mock Test và chỉ thuộc Học thuật.)
 */
export const SIGNAL_STATUSES = ['pending', 'linked', 'noted', 'withdrawn'] as const;
export type SignalStatus = (typeof SIGNAL_STATUSES)[number];
export const SIGNAL_STATUS_LABEL: Record<SignalStatus, string> = {
  pending: t('Chờ xác nhận nguyên nhân'),
  linked: t('Đã thành Case'),
  /*
   * BỎ QUA (S1, chủ sản phẩm chốt 22/09/2026, đặc tả §3.10 + §5): tín hiệu lớp thường được đóng mà KHÔNG tạo Case, một bấm, lý do
   * KHÔNG bắt buộc. `resolution_note` luôn có chữ (`SIGNAL_DISMISS_NOTE`, kèm lý do nếu có). Dòng `noted` cũ của bộ demo ("đã xem")
   * đọc ra cùng nhãn — cùng nghĩa: đã có người xem và không mở Case.
   */
  noted: t('Đã bỏ qua'),
  withdrawn: t('Đã thu hồi'),
};

/**
 * HẠN XÁC MINH MỘT TÍN HIỆU: **3 ngày, TÍNH CẢ NGÀY ĐẦU** (mục 6.2).
 *
 * Tín hiệu ghi nhận thứ Hai thì hết thứ Tư, không phải hết thứ Năm. Đây là chỗ rất dễ lệch
 * một ngày, nên con số cộng thêm là 2 chứ không phải 3.
 */

/**
 * Hạn xác minh, tính từ NGÀY TÍN HIỆU ĐƯỢC GHI NHẬN — không phải từ thứ Hai của tuần thi.
 *
 * Điều này quan trọng với điểm nhập muộn: một bài thi tuần trước mà hôm nay mới có điểm thì
 * giáo viên vẫn có đủ ba ngày kể từ hôm nay. Neo vào tuần thi sẽ làm họ quá hạn ngay tại
 * giây điểm được công bố — phạt người ta vì việc của người khác.
 */
export function signalVerifyDue(raisedOn: string): string {
  return hanTheoNgay(raisedOn, hanTai('xac_minh_tin_hieu', raisedOn).ngay);   // QTV2-HAN: bản tại ngày ghi tín hiệu
}

/** Lý do chuẩn khi một tín hiệu mất căn cứ vì điểm được sửa lại (mục 9.4). */
export const SIGNAL_WITHDRAW_SCORE_FIXED = 'Không còn hợp lệ do sửa điểm';



/**
 * SỐ NGÀY HẠN XÁC NHẬN — MỘT NƠI QUYẾT (chủ sản phẩm 08/10, đặc tả cuối khoá §4): Xác nhận nguyên nhân Case SOS, Xác nhận PA và
 * hạn phải có PA của Case tạo tay = **5 ngày**; Case **Gấp** hoặc **SOS 3** = **3 ngày**. Tính cả ngày đầu (`hanTheoNgay`).
 * Chỉ áp cho hạn sinh từ nay; Case đang mở giữ `sos_cases.han_xac_nhan` đã ghi.
 * OV-12c (chủ SP 14/10): Xác nhận Case Progress Test lớp thường (`thuong`) = **5 ngày CỐ ĐỊNH**, kể cả SOS 3.
 */
export function soNgayHanXacNhan(muc: { sosLevel?: number | null; urgency?: string | null; thuong?: boolean; moc?: string | null }): number {
  const h = hanTai('xac_nhan_case', muc.moc);   // QTV2-HAN: bản tại mốc Case (thiếu = bây giờ — hạn lưu lúc sinh)
  if (muc.thuong) return h.ngay;
  return muc.urgency === 'urgent' || (muc.sosLevel ?? 0) >= 3 ? h.ngayGap : h.ngay;
}

/**
 * HẠN PHẢI CÓ PHƯƠNG ÁN, tính từ lúc Case được xác định và giao trách nhiệm.
 *
 * Chỉ áp cho Case học thuật (mục 8.3). Ý thức không có hạn nào từ 21/09/2026.
 *
 * Đổi người phụ trách hay chuyển lớp KHÔNG đặt lại hạn này: nơi gọi luôn truyền vào mốc
 * gốc, vì một nghĩa vụ đã phát sinh thì không biến mất khi người giữ nó đổi tên.
 *
 * N479: giao từ ngày lên bản Đợt 35c = Chủ nhật, tối thiểu 4 ngày, không theo mức gấp.
 */
export function planDueDate(assignedOn: string, urgency: string | null | undefined): string {
  return theoHanDot35(assignedOn) ? hanChuNhat(assignedOn, 4) : planDueDateCu(assignedOn, urgency);
}
const planDueDateCu = (ngay: string, urgency: string | null | undefined): string => hanTheoNgay(ngay, soNgayHanXacNhan({ urgency, moc: ngay }));

/**
 * OV-11c (HV-14, Q10): HẠN THÊM PA của Case chưa có PA — MỘT hàm cho Công việc ("Thêm PA học thuật") và hồ sơ HV (việc tiếp của Case), kể cả Case
 * hệ thống mở (Progress Test lớp thường); Case nhẹ KCK / SOS 0 không hạn. Mốc = ngày tạo Case (N479);
 * Case tạo trước ngày lên bản Đợt 35c: ngày phát hiện (thiếu thì ngày tạo), mức gấp = `urgency` của Case, không có thì suy từ SOS.
 */
export function hanThemPa(c: { detected_at?: string | null; created_at: string | null; urgency?: string | null; sos_level?: number | null; kck?: number | boolean | null; han_them_pa?: string | null;
  /** Đợt 62b (N539 ③ ④): ngày Case hết PA (`HET_PA_SQL`) — hạn tính từ đây, không từ ngày mở Case. */ het_pa?: string | null }): string | null {
  if (c.kck || c.sos_level === 0) return null;   // OV-9: Case nhẹ (KCK) không bắt Thêm PA, không hạn — cùng điều kiện việc "Thêm PA" ở Công việc
  if (c.het_pa) {   // hạn đã đặt lại (xoá PA, mở lại Case, đổi lớp) muộn hơn thì theo hạn đó
    const han = planDueDate(mocHetPa(c.het_pa), c.urgency ?? urgencyFromSos(c.sos_level ?? null));
    return c.han_them_pa && c.han_them_pa > han ? c.han_them_pa : han;
  }
  if (c.han_them_pa) return c.han_them_pa;   // RESET-HAN-CASE (06/11): hạn đã đặt lại thắng công thức
  const tao = ngayTheoGioVN(c.created_at), mucGap = c.urgency ?? urgencyFromSos(c.sos_level ?? null);
  if (tao && theoHanDot35(tao)) return planDueDate(tao, mucGap);
  const moc = c.detected_at ?? tao ?? '';
  return moc ? planDueDateCu(String(moc).slice(0, 10), mucGap) : null;
}

/* OV-12a: hạn ghi kết quả PA (hai tuần một lần, hết Thứ Ba) ở `week.ts` — `hanKyGhiKetQua` / `hanKe` (thay `weeklyUpdateDue`). */
/** DỰ KIẾN KẾT THÚC mặc định: Chủ nhật tuần tiếp theo (mục 8.3). Không phải hạn (T53 Q1) — không theo hạn Thứ Hai. */
export function planEndDefault(startDate: string): string {
  return addDaysIso(mondayOfIso(startDate), 13);
}

export const INTERVENTION_STATUSES = ['planned', 'started', 'completed', 'cancelled'] as const;
export type InterventionStatus = (typeof INTERVENTION_STATUSES)[number];
export const INTERVENTION_STATUS_LABEL: Record<InterventionStatus, string> = {
  /* N131 ④ (PTA chốt 03/12): MỘT bộ chữ PA mọi nơi — Đang chạy → Xong (quá hạn = hạn đỏ, không thêm chữ trạng thái); trạng thái TRƯỚC khi chạy giữ. */
  planned: t('Đã lên kế hoạch'), started: t('Đang chạy'), completed: t('Xong'), cancelled: t('Đã huỷ'),
};

/**
 * KẾT QUẢ SAU MỘT CHU KỲ HỖ TRỢ. Là QUAN SÁT, không phải khẳng định phương án gây ra
 * thay đổi — nên nhãn nói "kết quả", không nói "nhờ phương án X".
 *
 * Case học thuật có năm kết quả. (Ý thức không đo kết quả — từ 21/09/2026 nó chỉ ghi nhận việc đã làm và bằng chứng.)
 */
export const FOLLOWUP_OUTCOMES = ['improved', 'partial', 'unchanged', 'worse', 'insufficient'] as const;
export type FollowUpOutcome = (typeof FOLLOWUP_OUTCOMES)[number];
export const FOLLOWUP_OUTCOME_LABEL: Record<FollowUpOutcome, string> = {
  improved: t('Tiến bộ rõ'),
  partial: t('Tiến bộ một phần'),
  unchanged: t('Không tiến bộ'),
  worse: t('Kém hơn'),
  insufficient: t('Chưa đủ dữ liệu'),
};
/** GD-3 (mockup v21 K4c): ký hiệu đứng trước tên mức Tiến triển trên chip. */
export const KY_HIEU_TIEN_TRIEN: Record<FollowUpOutcome, string> = { improved: '✓', partial: '↗', unchanged: '–', worse: '↓', insufficient: '?' };
export function outcomeLabelFor(outcome: string): string {
  return FOLLOWUP_OUTCOME_LABEL[outcome as FollowUpOutcome] ?? outcome;
}

/**
 * MÀU VÀ DẤU CỦA MỘT KẾT QUẢ — owner chốt bảng này ở mục 7.10.
 *
 * TRẠNG THÁI và KẾT QUẢ là hai thông tin khác nhau: một phương án "Đã hoàn thành" với kết
 * quả "Kém hơn" vẫn phải hiện màu đỏ. Tô xanh mọi thứ đã hoàn thành là nói dối.
 */
export const OUTCOME_TONE: Record<string, 'ok' | 'warn' | 'danger' | 'muted'> = {
  improved: 'ok', partial: 'warn', unchanged: 'warn', worse: 'danger', insufficient: 'muted',
};
export const OUTCOME_MARK: Record<string, string> = {
  improved: '✓', partial: '↗', unchanged: '–', worse: '↓', insufficient: '?',
};

/**
 * BƯỚC TIẾP THEO sau khi ghi kết quả — và đây là chỗ luật nghiệp vụ nằm, không phải ở
 * giao diện.
 *
 * Kết quả TỐT thì được phép khép lại hoặc theo dõi thêm. Kết quả CHƯA TỐT thì BẮT BUỘC
 * chọn một trong ba đường đi tiếp — không có đường "ghi nhận rồi thôi". Đó là cả lý do
 * bảng này tồn tại: một kết quả "Kém hơn" mà không ai phải làm gì tiếp là một kết quả sẽ
 * bị quên.
 */
export const NEXT_STEPS = ['complete', 'monitor', 'continue', 'adjust', 'propose', 'ask_manager', 'xin_ket_thuc'] as const;
export type NextStep = (typeof NEXT_STEPS)[number];
export const NEXT_STEP_LABEL: Record<NextStep, string> = {
  complete: t('Kết thúc PA'),
  monitor: t('Theo dõi thêm'),
  continue: t('Tiếp tục'),
  adjust: t('Điều chỉnh'),
  propose: t('Thay PA'),
  ask_manager: t('Xin ý kiến'),
  xin_ket_thuc: t('Xin kết thúc PA'),
};
/** Kết quả tốt được phép khép lại; kết quả chưa tốt BẮT BUỘC đi tiếp. */
const GOOD_OUTCOMES = ['improved', 'partial'];
export function nextStepsFor(outcome: string): NextStep[] {
  return GOOD_OUTCOMES.includes(outcome)
    ? ['complete', 'monitor']
    : ['continue', 'propose', 'ask_manager'];
}

/**
 * HAI TAB CỦA BẢNG CẬP NHẬT KẾT QUẢ (mục 9.1).
 *
 * Trước vòng 7, mọi lần ghi kết quả đều bắt chọn thêm "bước tiếp theo", kể cả khi người
 * dạy chỉ muốn nói "tuần này em có tiến bộ một phần, tôi làm tiếp". Hệ quả là để sang được
 * tuần mới, người ta phải khai một bước đi tiếp không có thật — hoặc tệ hơn, mở một phương
 * án thứ hai giống hệt phương án cũ.
 *
 * Tách làm hai việc rõ ràng:
 *
 *   · THEO DÕI TIẾP — ghi kết quả chu kỳ vừa rồi rồi lưu, hết. Phương án vẫn đang chạy.
 *   · KẾT THÚC PHƯƠNG ÁN — mới cần ngày hoàn thành thật và một bước tiếp theo.
 *
 * Và chỉ hai đường đó khép được một phương án: thao tác kết thúc, hoặc nhập lịch sử "đã
 * xong" có ngày thật. Không còn nút "đánh dấu đã làm" chạy song song mà không hỏi kết quả.
 */
export const RESULT_MODES = ['monitor', 'end'] as const;
export type ResultMode = (typeof RESULT_MODES)[number];
export const RESULT_MODE_LABEL: Record<ResultMode, string> = {
  monitor: t('Theo dõi thêm'),
  end: t('Kết thúc PA'),
};

/**
 * "Chưa đủ dữ liệu" KHÔNG đóng được phương án (mục 9.1).
 *
 * Nó là một câu trung thực khi chưa có bài mới để nhìn, nhưng nó không phải một kết luận.
 * Cho phép nó khép phương án là mở đúng cái cửa mà cả mục này muốn đóng: khép việc lại mà
 * chưa ai biết em khá hơn hay kém đi.
 */
export function canEndWithOutcome(outcome: string): boolean {
  return outcome !== 'insufficient';
}

/**
 * Các bước ở TAB KẾT THÚC. PR-S2 (Q2, planning review 22/09): "Chưa đủ dữ liệu" chỉ đi được bằng THAY (PA cũ Được thay thế, kết quả
 * cuối không xác định nên không vào thống kê và không vào F05). Kết thúc suông và Xin hỗ trợ từ Quản lý với Chưa đủ dữ liệu vẫn không cho.
 */
export function endStepsFor(outcome: string): NextStep[] {
  if (!canEndWithOutcome(outcome)) return ['propose'];
  return GOOD_OUTCOMES.includes(outcome)
    ? ['complete', 'propose', 'ask_manager']
    : ['propose', 'ask_manager'];
}

/** Bước tiếp theo hợp lệ theo tab đang đứng. */
export function stepsForMode(mode: string, outcome: string): NextStep[] {
  return mode === 'end' ? endStepsFor(outcome) : ['continue', 'adjust'];
}

/**
 * QUYẾT ĐỊNH CỦA MỘT LẦN GHI KẾT QUẢ (PR-S2 · S4 · nguồn §8, rulebook §18.2 điểm 4).
 *
 * Tiếp tục / Điều chỉnh / Thay là ba lựa chọn của nguồn; Kết thúc PA giữ theo rulebook §5; Xin hỗ trợ từ Quản lý là
 * đường cũ, hiện thành nút chữ phụ. Mỗi quyết định dịch về đúng MỘT cặp (mode, nextStep) đã có, nên mọi luật của
 * `updateResult` vẫn kiểm như trước. Payload cũ `{ mode, nextStep }` vẫn nhận.
 */
export const PLAN_DECISIONS = ['keep', 'adjust', 'replace', 'end', 'ask_manager', 'xin_ket_thuc'] as const;
export type PlanDecision = (typeof PLAN_DECISIONS)[number];
/** Bốn nút chính, đúng thứ tự nguồn §8. `ask_manager` là nút chữ phụ. */
export const PLAN_DECISION_CHIPS: readonly PlanDecision[] = ['keep', 'adjust', 'replace', 'end'];
export const PLAN_DECISION_LABEL: Record<PlanDecision, string> = {
  keep: t('Tiếp tục'),
  adjust: t('Điều chỉnh'),
  replace: t('Thay PA'),
  end: t('Kết thúc PA'),
  ask_manager: t('Xin ý kiến'),
  xin_ket_thuc: t('Kết thúc PA'),
};
export const PLAN_DECISION_HINT: Record<PlanDecision, string> = {
  keep: t('Phương án chạy tiếp như cũ. Kỳ sau ghi kết quả tiếp.'),
  adjust: t('Cùng phương án, sửa nội dung hoặc người. Bản cũ giữ trong lịch sử.'),
  replace: t('Khép phương án này (Được thay thế) và mở phương án mới. Đổi loại phương án thì chọn ở đây.'),
  end: t('Khép phương án này. Case chỉ hoàn thành được khi mọi phương án đã khép.'),
  ask_manager: t('Kết quả tính như Tiếp tục và gửi câu hỏi cho Head. PA vẫn chạy.'),
  xin_ket_thuc: t('PA kết thúc khi Head duyệt. Chưa duyệt thì PA vẫn chạy.'),
};

/** Bản NGẮN cho danh sách dọc trong panel Ghi kết quả (PR-UX3, mockup 15 §4): tên một dòng + `PLAN_DECISION_NGHIA` một dòng nghĩa. */
export const PLAN_DECISION_NGAN: Record<PlanDecision, string> = {
  keep: t('Tiếp tục'), adjust: t('Điều chỉnh'), replace: t('Thay PA'), end: t('Kết thúc PA'), ask_manager: t('Xin ý kiến'), xin_ket_thuc: t('Kết thúc PA'),
};
export const PLAN_DECISION_NGHIA: Record<PlanDecision, string> = {
  keep: t('Tiếp tục PA này, hẹn kết quả kỳ sau'),
  adjust: t('Cùng PA, sửa nội dung hoặc người'),
  replace: t('Khép PA này, mở PA khác thay vào'),
  end: t('Khép PA này; Case chỉ xong khi mọi PA đã khép'),
  ask_manager: t('Lưu như Tiếp tục, gửi câu hỏi cho Head'),
  xin_ket_thuc: t('Gửi Head duyệt, PA chạy tới khi duyệt'),
};

export function decisionToStep(d: PlanDecision): { mode: ResultMode; nextStep: NextStep } {
  switch (d) {
    case 'keep': return { mode: 'monitor', nextStep: 'continue' };
    case 'adjust': return { mode: 'monitor', nextStep: 'adjust' };
    case 'replace': return { mode: 'end', nextStep: 'propose' };
    case 'end': return { mode: 'end', nextStep: 'complete' };
    case 'ask_manager': return { mode: 'end', nextStep: 'ask_manager' };
    case 'xin_ket_thuc': return { mode: 'monitor', nextStep: 'xin_ket_thuc' };
  }
}

/** Quyết định hợp lệ theo kết quả. Suy từ `endStepsFor`, không viết luật lần hai. */
export function decisionsFor(outcome: string): PlanDecision[] {
  const out: PlanDecision[] = ['keep', 'adjust', 'xin_ket_thuc'];   // Đợt 39b: Kết thúc PA là việc Head duyệt, mức nào cũng xin được
  const steps = endStepsFor(outcome);
  if (steps.includes('propose')) out.push('replace');
  if (steps.includes('complete')) out.push('end');
  if (steps.includes('ask_manager')) out.push('ask_manager');
  return out;
}

/** Vì sao một quyết định đang bị chặn với kết quả này (dùng cho `title` của nút mờ, G-7). `null` = được chọn. */
export function decisionBlockedReason(outcome: string, d: PlanDecision): string | null {
  if (decisionsFor(outcome).includes(d)) return null;
  if (!canEndWithOutcome(outcome)) return t('"Chưa đủ dữ liệu" thì chưa kết thúc phương án được. Chọn Tiếp tục, Điều chỉnh hoặc Thay PA.');
  return t('Kết quả chưa tốt thì chưa khép suông được. Chọn Thay PA hoặc Xin ý kiến.');
}

/** Lý do mặc định khi GV sửa gợi ý tự động ngay lúc xác nhận mà không ghi lý do (PR-S2, Q7). */
export const CONFIRM_EDIT_REASON = 'Chỉnh khi xác nhận gợi ý tự động';

/** Nguồn của điểm xuất phát. Thiếu căn cứ thì để trống, KHÔNG lấy MT1 làm điểm đầu vào. */
export const BASELINE_SOURCES = ['entrance', 'previous_cycle', 'external', 'manual', 'mt0'] as const;
export type BaselineSource = (typeof BASELINE_SOURCES)[number];
export const BASELINE_SOURCE_LABEL: Record<BaselineSource, string> = {
  entrance: t('Bài kiểm tra đầu vào'),
  previous_cycle: t('Kết quả cuối lộ trình trước'),
  external: t('Điểm bên ngoài (IELTS, nơi khác)'),
  manual: t('Nhập tay có ghi chú'),
  mt0: 'MT0',   // PR-MT0: MT0 nối vào lộ trình FT lúc Chuyển tiếp lớp
};

/** Kết thúc hành chính KHÁC đạt Target. */
export const CYCLE_OUTCOMES = ['reached', 'not_reached', 'unknown'] as const;
export type CycleOutcome = (typeof CYCLE_OUTCOMES)[number];
export const CYCLE_OUTCOME_LABEL: Record<CycleOutcome, string> = {
  reached: t('Đạt Target'), not_reached: t('Chưa đạt Target'), unknown: t('Chưa có căn cứ kết luận'),
};

export const CASE_STATUSES = ['open', 'in_progress', 'done'] as const;
export type CaseStatus = (typeof CASE_STATUSES)[number];
export const CASE_STATUS_LABEL: Record<CaseStatus, string> = {
  open: t('Chưa xử lý'), in_progress: t('Đang xử lý'), done: t('Đã xử lý'),
};

/**
 * MỘT ĐỊNH NGHĨA DUY NHẤT CỦA "CASE THIẾU PHƯƠNG ÁN" (hợp đồng số liệu, PR-N).
 *
 * Case đang mở mà CHƯA CÓ HƯỚNG XỬ LÝ và CHƯA CÓ TÁC ĐỘNG NÀO (kể cả tác động đã huỷ). Case đã chọn hướng "chỉ theo dõi
 * thêm" thì cố ý không có phương án — không phải một chỗ thiếu; Case từng có phương án rồi huỷ đã có người bắt tay vào,
 * nên cũng không nằm ở "chưa ai ghi sẽ làm gì". Chỉ số `case-thieu-pa`, cột "Thiếu phương án" của bảng "Việc cần lưu ý"
 * và của bảng phân tích theo kỹ năng đều gọi hàm này — trước PR-N bảng phân tích tự định nghĩa lại và lệch ở hai khe trên.
 */
export function isNoPlanCase(c: { status: string; disposition?: string | null; interventionCount: number; tam?: boolean | number | null }): boolean {
  return c.status !== 'done' && !c.disposition && c.interventionCount === 0 && !c.tam;   // OV-13a: Case tạm (chờ chốt SOS) chưa là "Thiếu PA"
}

/** PR-38c (agent PR-40, N253 ②): + GĐCN, QT (giữ quyền sửa Case). M6 6b-2 (khu K ⑤, luồng ①): câu "ai làm được" khi người xem không có quyền — MỘT câu cho mọi nơi; "Quản lý" là luật quyền cố định. */
export function chuAiLamDuoc(phuTrach: string | null | undefined): string {
  return phuTrach ? t('Chỉ {ten} (phụ trách), Head, GĐCN hoặc QT làm được việc ở Case này.', { ten: phuTrach }) : t('Chỉ Head, GĐCN hoặc QT làm được việc ở Case này (Case chưa có người phụ trách).');
}
