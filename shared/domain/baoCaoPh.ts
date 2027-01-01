/**
 * BÁO CÁO PH (đặc tả `docs/superpowers/specs/2026-11-05-bao-cao-ph/de-xuat.md`, mockup `thiet-ke/v15/bao-cao-ph.html`, chủ SP duyệt 06/11).
 * Báo cáo gửi phụ huynh: lớp FT mỗi tháng (mở ngày 20, hạn 30 — tháng 2 hạn 28); lớp thường tuần Progress / Final (mở thứ Hai tuần Test, hạn thứ Ba tuần sau — chủ SP 13/11).
 * Phần, tiêu chí, thang là DỮ LIỆU ở đây (đặc tả §3, §11) — đổi chữ không sửa màn. Chữ tiêu chí chép hai mẫu (CP FT 131.xlsx, NORMAL.pdf), cả EN.
 */
import { NGON_NGU, t } from '../i18n/index.ts';
import { addDaysIso } from './sos.ts';
import { chuanMonCt, khongCoTest, laLienTuc, programmeOf, tenMon, tenMonNgan } from './normal.ts';
import { tuanLich } from './hienThiNgay.ts';
import { soKyVong } from './chipSos.ts';
import { chuDiem } from './diemDong.ts';
import { chuanMon, type MonVao } from './monDangKy.ts';
import { nhanThang } from './lichThiOv15f.ts';

/** Thang mọi tiêu chí (đặc tả §3; chủ SP 30/11 thêm "Trung bình" giữa Khá và Yếu → 5 nấc). Excel ghi "Khá (Sound)". */
export const MUC_BC = ['xuat_sac', 'tot', 'kha', 'trung_binh', 'yeu'] as const;
export type MucBc = (typeof MUC_BC)[number];
export const MUC_BC_VI: Record<MucBc, string> = { xuat_sac: 'Xuất sắc', tot: 'Tốt', kha: 'Khá', trung_binh: 'Trung bình', yeu: 'Yếu' };
export const MUC_BC_EN: Record<MucBc, string> = { xuat_sac: 'Outstanding', tot: 'Good', kha: 'Sound', trung_binh: 'Fair', yeu: 'Basic' };
export const nhanMucBc = (m: MucBc): string => (NGON_NGU === 'en' ? MUC_BC_EN[m] : MUC_BC_VI[m]);
/** Ô mức trong Excel — song ngữ như mẫu: "Khá (Sound)". */
export const chuMucExcel = (m: MucBc): string => `${MUC_BC_VI[m]} (${MUC_BC_EN[m]})`;

export type TieuChiBc = { khoa: string; vi: string; en: string };
export type NhomTieuChi = { vi: string | null; en: string | null; ds: readonly TieuChiBc[] };
/** Chữ tiêu chí / đầu mục theo tiếng của trang (dữ liệu song ngữ, không qua từ điển). */
export const chuBc = (x: { vi: string | null; en: string | null }): string => (NGON_NGU === 'en' ? x.en ?? x.vi ?? '' : x.vi ?? '');

const tc = (khoa: string, vi: string, en: string): TieuChiBc => ({ khoa, vi, en });

const CHUNG: readonly NhomTieuChi[] = [
  { vi: 'Trách nhiệm học tập', en: 'Learning profile', ds: [
    tc('i1', 'Chuyên cần & Đúng giờ', 'Attendance & Punctuality'),
    tc('i2', 'Chuẩn bị trước khi đến lớp', 'Preparation for class'),
    tc('i3', 'Hoàn thành bài tập về nhà', 'Homework completion'),
  ] },
  { vi: 'Thái độ học tập', en: 'Learning attitude', ds: [
    tc('ii1', 'Thể hiện sự tôn trọng', 'Respect'),
    tc('ii2', 'Hứng thú học tập & Làm việc nhóm', 'Engagement and Cooperation'),
    tc('ii3', 'Động lực học tập', 'Motivation'),
    tc('ii4', 'Sự kiên trì khi gặp khó khăn trong học tập', 'Persistence'),
  ] },
];
/* Chính tả EN của mẫu (lexcial, acccuracy, "t increase", cohension) sửa khi chép — tệp gửi phụ huynh. */
const L: readonly NhomTieuChi[] = [{ vi: null, en: null, ds: [
  tc('c1', 'Nghe hiểu từ vựng và ngôn ngữ diễn đạt theo ngữ cảnh', 'Comprehends lexical resources and expressions according to spoken context.'),
  tc('c2', 'Nắm bắt các thông tin cụ thể trong bài', 'Grasps specific information in the recording'),
  tc('c3', 'Nhận biết các âm trong bài', 'Identifies phonemes'),
  tc('c4', 'Nghe hiểu đại ý chung của bài', 'Understands the main ideas in the recording'),
] }];
const R: readonly NhomTieuChi[] = [{ vi: null, en: null, ds: [
  tc('c1', 'Đọc hiểu ý chính trong bài, nắm bắt suy luận và ý nghĩa ngụ ý', 'Reads for gist to understand inferences and implied meaning.'),
  tc('c2', 'Định vị từ khoá trong bài và câu hỏi', 'Locates keywords in reading passage and questions.'),
  tc('c3', 'Từ vựng và ngữ pháp', 'Vocabulary and grammar'),
  tc('c4', 'Kĩ năng làm bài', 'Exam techniques.'),
] }];
const W_CHUNG = [
  tc('c1', 'Áp dụng ngữ pháp đa dạng với sự linh hoạt và chính xác', 'Applies diverse grammatical range with flexibility and accuracy'),
  tc('c2', 'Sử dụng ngôn ngữ phù hợp và chính xác', 'Uses appropriate language with accuracy.'),
  tc('c3', 'Sử dụng đa dạng cụm từ nối để tăng tính liên kết và mạch lạc', 'Uses a variety of linking devices to increase coherence and cohesion.'),
];
const W1: readonly NhomTieuChi[] = [{ vi: null, en: null, ds: [...W_CHUNG,
  tc('c4', 'Sắp xếp, trình bày và so sánh dữ liệu và thông tin theo yêu cầu của đề bài', 'Organises, presents and compares data and information as required by the tasks.')] }];
const W2: readonly NhomTieuChi[] = [{ vi: null, en: null, ds: [...W_CHUNG,
  tc('c4', 'Xác định chủ đề và phân tích yêu cầu của đề bài', 'Identifies topics and analyses requirements in the tasks.')] }];
const PREP: readonly NhomTieuChi[] = [{ vi: null, en: null, ds: [
  tc('c1', 'Sử dụng đa dạng cấu trúc ngữ pháp với độ chính xác ngày càng cao, nắm được các điểm ngữ pháp quan trọng',
    'Uses a range of grammar structures with increasing accuracy and shows awareness of key grammar points.'),
  tc('c2', 'Trả lời đúng yêu cầu đề bài, bám sát chủ đề và phản hồi đầy đủ các phần', 'Addresses the prompt clearly, stays on topic, and responds to all parts of the task.'),
  tc('c3', 'Kết nối ý mạch lạc bằng cách sử dụng từ nối và phương tiện liên kết phù hợp', 'Connects ideas clearly using appropriate linking words and cohesive devices.'),
  tc('c4', 'Sử dụng chính xác, đa dạng từ vựng học thuật và theo đúng dạng từ, cụm từ',
    'Uses a variety of academic and topic-related vocabulary accurately, with awareness of word forms and collocations.'),
  tc('c5', 'Sắp xếp ý tưởng hợp lý với câu chủ đề và thông tin hỗ trợ rõ ràng', 'Organizes ideas logically with clear topic sentences and supporting details.'),
] }];
const S: readonly NhomTieuChi[] = [{ vi: null, en: null, ds: [
  tc('c1', 'Độ trôi chảy và mạch lạc', 'Fluency and coherence'),
  tc('c2', 'Sử dụng từ ngữ đa dạng và chính xác', 'Lexical Resource'),
  tc('c3', 'Sử dụng linh hoạt chính xác cấu trúc ngữ pháp', 'Grammatical Range and Accuracy'),
  tc('c4', 'Phát âm', 'Pronunciation'),
] }];

/**
 * MỘT PHẦN của báo cáo. `khoa` = kỹ năng phân công (`teacher_assignments.skill`) — GV phân công đúng kỹ năng viết phần đó; 'chung' = GVCN.
 * Điểm tự điền đọc ô điểm cùng `khoa` của lượt (FT `writing1` / `writing2`; lớp thường `writing` = W / G+V, `speaking` = S / P).
 * `ngan` / `ten`: tên trên web; `excelVi` / `excelEn`: dòng "Giáo viên … (… Teacher)" của tệp.
 */
export type PhanBc = {
  khoa: string; ngan: string; ten: string; coDiem: boolean; nhom: readonly NhomTieuChi[];
  excelVi: string; excelEn: string;
};
const phan = (khoa: string, ngan: string, ten: string, nhom: readonly NhomTieuChi[], excelVi: string, excelEn: string, coDiem = true): PhanBc =>
  ({ khoa, ngan, ten, coDiem, nhom, excelVi, excelEn });
const P_CHUNG = phan('chung', 'Chung', 'Nhận xét chung', CHUNG, 'Giáo viên chủ nhiệm', 'Core teacher', false);
const P_L = phan('listening', 'L', 'Listening', L, 'Giáo viên nghe', 'Listening Teacher');
const P_R = phan('reading', 'R', 'Reading', R, 'Giáo viên đọc', 'Reading Teacher');
const P_S = phan('speaking', 'S', 'Speaking', S, 'Giáo viên nói', 'Speaking Teacher');

/** Bộ phần theo chương trình (đặc tả §11: FOU = L · R · G+V (tiêu chí PREP-Writing; Đợt 81c: tên môn như bảng điểm, tệp gửi PH giữ chữ mẫu) · P — P chưa có tiêu chí; BE, ELE = L · R · W · S). Chương trình khác: chưa có mẫu → null. */
const BO_PHAN: Record<string, readonly PhanBc[]> = {
  FT: [P_CHUNG, P_L, P_R,
    phan('writing1', 'W1', 'Writing 1', W1, 'Giáo viên viết 1', 'Writing 1 Teacher'),
    phan('writing2', 'W2', 'Writing 2', W2, 'Giáo viên viết 2', 'Writing 2 Teacher'), P_S],
  FOU: [P_CHUNG, P_L, P_R,
    phan('writing', 'G+V', 'Grammar + Vocabulary', PREP, 'Giáo viên viết · PREP - Writing task', 'Writing Teacher'),
    phan('speaking', 'P', 'Pronunciation', [], 'Giáo viên phát âm', 'Pronunciation Teacher')],
  BE: [P_CHUNG, P_L, P_R, phan('writing', 'W', 'Writing', PREP, 'Giáo viên viết · PREP - Writing task', 'Writing Teacher'), P_S],
};
BO_PHAN.ELE = BO_PHAN.BE;
/* KET-PET-BC (chủ SP 29/11, PTA chốt): KET / PET dùng ĐÚNG bộ phần + tiêu chí BE / ELE (chưa có tiêu chí riêng — có thì thay). Lớp liên tục → đợt tháng. */
BO_PHAN.KET = BO_PHAN.BE;
BO_PHAN.PET = BO_PHAN.BE;

/** Đợt 50a: bộ phần của chương trình không có Test — Nhận xét chung (GVCN) + mỗi môn một phần chưa có tiêu chí (như Pronunciation của FOU); 0 môn → chỉ Nhận xét chung. */
export const boPhanMon = (ct: string | null | undefined, skills: readonly string[]): readonly PhanBc[] =>
  [P_CHUNG, ...skills.filter((k) => k !== 'tong_hop').map((k) => { const ten = tenMon(ct, k); return phan(k, tenMonNgan(ct, k), ten, [], `Giáo viên ${ten}`, `${ten} Teacher`); })];
export function boPhanBc(ct: string | null | undefined): readonly PhanBc[] | null {
  return BO_PHAN[programmeOf(ct) ?? ''] ?? null;
}
/** Vai ĐỌC mọi lớp + XUẤT Excel báo cáo PH ở chi nhánh lớp (QL · QT · Admin · TVV — chủ SP 05/11). Một nguồn cho máy chủ (`quyenBc`) và web (mẫu Xuất Excel). */
export const VAI_XUAT_BC: readonly string[] = ['manager', 'system_admin', 'office_admin', 'consultant', 'cx'];   // N52: CX như TVV
export const tieuChiPhan = (p: PhanBc): TieuChiBc[] => p.nhom.flatMap((n) => n.ds);
/** Ô chữ của phần: GVCN "Nhận xét chung", kỹ năng "Đề xuất cải thiện". */
export const nhanOChu = (p: Pick<PhanBc, 'khoa'>): string => (p.khoa === 'chung' ? t('Nhận xét chung') : t('Đề xuất cải thiện'));

/**
 * Bản ghi một (đợt, em, phần). `datSan`: tiêu chí còn mức đặt sẵn theo đợt trước (GV chưa đổi) — vẽ viền đứt.
 * `diemSua`: điểm sửa tay — số, hoặc (FT, chủ SP 07/11) CHỮ tự do như mẫu PDF ("6.5 - 7.0"); cột REAL của SQLite giữ chữ dạng TEXT.
 */
/** `boDiem` (BC-PH-KY-NANG, chủ SP 28/11): GV chọn "Không ghi điểm" — tệp xuất để trống ô điểm phần này; điểm gốc / sửa tay giữ để bật lại. */
export type BanGhiBc = { muc: Record<string, MucBc>; datSan: string[]; chu: string; diemSua: number | string | null; boDiem?: boolean; /** N120: id dòng `bao_cao_ph` — nguồn nút Dịch. */ id?: number };

/**
 * Em ĐỦ ở một phần: ô chữ không trống. BC-PH-KY-NANG (chủ SP 28/11 "GV cũng có quyền lựa chọn không chọn mức độ tiêu chí, nhưng vẫn cần thể hiện là nên chọn"):
 * mức tiêu chí KHÔNG bắt buộc — ô chưa chọn chỉ nhắc "nên chọn" ở panel. Điểm không bắt buộc. `p` giữ cho nơi gọi (mọi phần cùng luật).
 */
export function phanDu(_p: PhanBc, b: Pick<BanGhiBc, 'muc' | 'chu'> | null | undefined): boolean {
  return !!b && !!b.chu.trim();
}

/**
 * Đợt 65b câu 13: ô còn trống của một phần ĐÃ bắt đầu viết — khoá tiêu chí chưa có mức, `chu` = chưa có nhận xét. Chỉ để xem, không đổi cách tính đủ (`phanDu`).
 * Phần chưa viết gì → rỗng (danh sách HV, bảng lớp đã ghi "Chưa viết").
 */
export const oTrongBc = (p: PhanBc, b: BanGhiBc | null | undefined): string[] =>
  !b || trongBc(b) ? [] : [...tieuChiPhan(p).map((x) => x.khoa).filter((k) => !b.muc[k]), ...(b.chu.trim() ? [] : ['chu'])];
/** Tên các ô trống; trống mọi tiêu chí thì "Cả n tiêu chí". */
export function tenOTrong(p: PhanBc, o: readonly string[]): string[] {
  const tc = tieuChiPhan(p), thieu = tc.filter((x) => o.includes(x.khoa));
  return [...(thieu.length > 1 && thieu.length === tc.length ? [t('Cả {n} tiêu chí', { n: tc.length })] : thieu.map(chuBc)), ...(o.includes('chu') ? [t('Nhận xét cho PH')] : [])];
}

/** Đợt 71g: HV đã viết dở ở một phần còn thiếu gì, một câu ngắn cho dòng HV; đủ hoặc chưa viết → null. Đợt 80b (N596): mức không bắt buộc (`phanDu`) nên không nhắc ở dòng HV. */
export const thieuBc = (p: PhanBc, b: BanGhiBc | null | undefined): string | null => (oTrongBc(p, b).includes('chu') ? t('Thiếu nhận xét') : null);

/** Đợt 61 (ý 56): bản ghi không có gì do người viết đặt (mức đặt sẵn từ đợt trước không tính) → như chưa viết, không phải "Nháp". Máy chủ: `CO_NHAP_SQL`. */
export const trongBc = (b: BanGhiBc | null | undefined): boolean => !b || (!b.chu.trim() && b.diemSua == null && !b.boDiem && Object.keys(b.muc).every((k) => b.datSan.includes(k)));

/**
 * BC-PH-KY-NANG (chủ SP 28/11): phần KHÔNG cần làm của MỘT em trong một đợt — `khong_hoc`: kỹ năng em không học (lớp FT, môn đăng ký của lộ trình — N13;
 * N518: lớp của chương trình không có Test cũng vậy, `hocTheo` = 'mon'; lớp thường khác không chia môn, em không có dữ liệu môn → đủ); `bo`: Head / Quản trị / Admin bỏ kỹ năng đó. Kỹ năng "không học" mà Head / QT / Admin chọn
 * "Cần báo cáo" (`q.can`, PTA chốt 28/11) → vẫn cần. "Nhận xét chung" luôn cần (bỏ cả em là việc khác).
 * MỘT hàm cho mọi nơi đếm (tab, n/N, việc GV, việc Admin / QL, chip, xuất) — đi cùng `emDuDot`.
 */
export type KhongCan = Record<string, 'khong_hoc' | 'bo'>;
/** Quyết định theo kỹ năng của một em × đợt (`bao_cao_ph_bo_em.phan`): `bo` = không cần · `can` = cần dù không học. */
export type QuyetKyNang = { bo: string[]; can: string[] };
export function phanKhongCan(bo: readonly Pick<PhanBc, 'khoa'>[], hocTheo: boolean | 'mon', mon: MonVao, q: Partial<QuyetKyNang> | null | undefined): KhongCan {
  const out: KhongCan = {};
  let hoc: ReadonlySet<string> | null = null;
  if (hocTheo && mon) { try { hoc = hocTheo === 'mon' ? chuanMonCt(mon, bo.map((p) => p.khoa)) : chuanMon(mon); } catch { hoc = null; } }   // dữ liệu môn hỏng → coi như đủ môn (không bớt việc nhầm)
  for (const p of bo) {
    if (p.khoa === 'chung') continue;
    if (q?.bo?.includes(p.khoa)) out[p.khoa] = 'bo';
    else if (hoc && !hoc.has(p.khoa) && !q?.can?.includes(p.khoa)) out[p.khoa] = 'khong_hoc';
  }
  return out;
}
/** Phần em phải làm (bộ phần − `phanKhongCan`). */
export const phanCanLam = <T extends Pick<PhanBc, 'khoa'>>(bo: readonly T[], khong: KhongCan): T[] => bo.filter((p) => !khong[p.khoa]);
/** Em đủ cả đợt: mọi phần cần làm đã đủ (`du(khoa)`). */
export const emDuDot = (bo: readonly Pick<PhanBc, 'khoa'>[], khong: KhongCan, du: (khoa: string) => boolean): boolean => phanCanLam(bo, khong).every((p) => du(p.khoa));
/**
 * Cột `bao_cao_ph_bo_em` của em (máy chủ ghép `đợt` hoặc `đợt={"bo":[…],"can":[…]}`, cách nhau "|") → quyết định cho đợt `ma`:
 * 'em' = bỏ cả em · `QuyetKyNang` = theo kỹ năng · null = chưa quyết.
 */
export function boCuaDot(bo: string | null | undefined, ma: string): 'em' | QuyetKyNang | null {
  if (!bo) return null;
  const ds = (v: unknown) => (Array.isArray(v) ? v.filter((k): k is string => typeof k === 'string') : []);
  for (const x of bo.split('|')) {
    const i = x.indexOf('=');
    if ((i < 0 ? x : x.slice(0, i)) !== ma) continue;
    if (i < 0) return 'em';
    try { const v = JSON.parse(x.slice(i + 1)); return Array.isArray(v) ? { bo: ds(v), can: [] } : { bo: ds(v?.bo), can: ds(v?.can) }; } catch { return null; }
  }
  return null;
}
/**
 * bcph 30/11: phần của MỘT việc "Viết Báo cáo PH" (`bc-ph:{người}:{lớp}:{đợt}`). Việc của chính người xem (hoặc không rõ chủ) → phần mình
 * (`cuaToi`, máy chủ tính theo đợt — gồm GV cũ N83); việc của GV khác (Head / QT ở "Tất cả") → đúng phần người đó đứng tên ở đợt (`gv`, cùng `nguoiPhanDot`).
 */
export function phanCuaViecBc<T extends { gv: readonly { id: number }[]; cuaToi: boolean }>(phan: readonly T[], nguoi: number | null, toi: number | null): T[] {
  return nguoi == null || nguoi === toi ? phan.filter((p) => p.cuaToi) : phan.filter((p) => p.gv.some((g) => g.id === nguoi));
}

/** N388 ①: cột người xem tự viết ở tab lớp — phần của mình (`cuaToi`) hoặc của việc đang được giao (`duocGiao`, máy chủ tính). `phanCuaViecBc` vẫn chỉ xét `cuaToi`: việc của mình không gồm phần được giao thêm. */
export const cotMinhViet = (p: { cuaToi: boolean; duocGiao: boolean }): boolean => p.cuaToi || p.duocGiao;
/** Đợt 32b: người viết MỘT ô ở trang — riêng HV đó (`em.nguoi`), không có thì người của cột. */
export const nguoiCuaO = (p: { khoa: string; nguoi: readonly NguoiViet[] }, em: { nguoi: Record<string, NguoiViet> }): readonly NguoiViet[] => (em.nguoi[p.khoa] ? [em.nguoi[p.khoa]] : p.nguoi);
/** Đợt 32b: ô người `uid` tự viết — hẹp hơn `cotMinhViet` khi cột có HV đổi người riêng. */
export const oMinhViet = (p: { khoa: string; nguoi: readonly NguoiViet[]; duocGiao: boolean }, em: { nguoi: Record<string, NguoiViet> }, uid: number | null): boolean => p.duocGiao || nguoiCuaO(p, em).some((g) => g.id === uid);

/**
 * Đợt 42d-2: "Lưu, sang HV kế" — HV còn thiếu kế tiếp ở phần đang mở (vòng lại đầu) → hết thì phần kế của mình còn thiếu → hết cả thì null.
 * `thieu` do nơi gọi quyết (HV không cần phần đó, đã đủ, giao người khác viết riêng = không thiếu); `phanToi` rỗng (Head) thì chỉ đi trong phần đang mở.
 */
export function keTiepBc(o: { phan: string; em: number }, phanToi: readonly string[], em: readonly number[], thieu: (phan: string, em: number) => boolean): { phan: string; em: number } | null {
  const vong = <T>(ds: readonly T[], x: T): T[] => { const i = ds.indexOf(x); return i < 0 ? [...ds] : [...ds.slice(i + 1), ...ds.slice(0, i)]; };
  const ke = vong(em, o.em).find((e) => thieu(o.phan, e));
  if (ke !== undefined) return { phan: o.phan, em: ke };
  for (const p of vong(phanToi, o.phan)) { const e = em.find((x) => thieu(p, x)); if (e !== undefined) return { phan: p, em: e }; }
  return null;
}

/** Đợt 42d-2: "T9" của đợt tháng 9, lấy từ chính đợt (hạn dời sang tháng sau vẫn là T9); đợt thêm, Progress, Final → ''. */
export const thangCuaDot = (ma: string): string => { const m = /^thang:(\d{4}-\d{2})$/.exec(ma); return m ? nhanThang(m[1]) : ''; };

/** Đợt 32b (N459): một dòng `bao_cao_ph_nguoi` của đúng lớp × đợt. `hv` null = cả cột. Nơi đọc đã bỏ người nghỉ việc. */
export type NguoiViet = { id: number; ten: string };
export type DoiNguoiViet = NguoiViet & { phan: string; hv: number | null };
/**
 * Người viết MỘT ô (phần × HV) của Báo cáo PH: đổi riêng HV → đổi của cột → luật N359 / N368 / N388 (`luat`, `nguoiPhanDot`). `hv` null = người của cả cột.
 * Đợt 56 (N529): `theoHv` = ô của HV đổi lớp trong tháng, xét trước `luat`; dòng `tay` (đã đổi riêng HV đó ở lớp cũ) xét như đổi riêng, trước cả đổi của cột.
 * Hàm duy nhất: đầu cột, dòng Công việc, quyền viết, Theo dõi, Phân tích GV đều gọi ở đây.
 */
export function nguoiVietO(luat: ReadonlyMap<string, readonly NguoiViet[]>, doi: readonly DoiNguoiViet[], phan: string, hv: number | null,
  theoHv: readonly (DoiNguoiViet & { tay?: boolean })[] = []): readonly NguoiViet[] {
  const cua = hv == null ? [] : theoHv.filter((x) => x.phan === phan && x.hv === hv);
  const d = (hv != null && doi.find((x) => x.phan === phan && x.hv === hv)) || cua.find((x) => x.tay) || doi.find((x) => x.phan === phan && x.hv == null);
  return d ? [{ id: d.id, ten: d.ten }] : cua.length ? cua.map(({ id, ten }) => ({ id, ten })) : luat.get(phan) ?? [];
}

// ---------------------------------------------------------------- đợt

export type LoaiDotBc = 'thang' | 'progress' | 'final' | 'them';
/**
 * `ma`: 'thang:2026-11' · 'progress:2026-11-16' · 'final:2026-12-07' (thứ Hai tuần thi) · 'them:12' (đợt QL / Admin thêm bất chợt, BC-DOT-QL).
 * `mo` / `han`: ngày ISO (hạn = cuối ngày đó, giờ VN). `ten`: tên ngắn của đợt 'them' (trống → "Đợt {mã tuần}").
 */
export type DotBc = { ma: string; loai: LoaiDotBc; mo: string; han: string; ten?: string | null;
  /** N281: hạn tính theo lịch khi Head / GĐCN / Admin / QT đã sửa hạn đợt này ở lớp (`han` = hạn sửa); không có = hạn đang là hạn tính. */
  hanGoc?: string };
/** Quyết định của QL / Admin cho MỘT lớp (bảng `bao_cao_ph_dot`): `bo` = mã đợt tính không cần báo cáo; `them` = đợt thêm (chưa xoá);
 *  `han` (N281, bảng `bao_cao_ph_han`) = mã đợt tính → hạn đã sửa. */
export type TuyChinhDot = { bo: ReadonlySet<string>; them: readonly DotBc[]; han?: ReadonlyMap<string, string> };

const pad = (n: number) => String(n).padStart(2, '0');
/** Đợt tháng FT (chủ SP 05/11): mở ngày 20, hạn ngày 30; tháng 2 hạn ngày 28 (cả năm nhuận). */
export function dotThang(nam: number, thang: number): DotBc {
  const ym = `${nam}-${pad(thang)}`;
  return { ma: `thang:${ym}`, loai: 'thang', mo: `${ym}-20`, han: `${ym}-${thang === 2 ? '28' : '30'}` };
}
/** Đợt Progress / Final lớp thường: mở thứ Hai tuần thi, hạn thứ Ba tuần kế tiếp (+ 8 ngày — chủ SP 13/11, LG-1). */
export const dotTuan = (loai: 'progress' | 'final', thuHai: string): DotBc => ({ ma: `${loai}:${thuHai}`, loai, mo: thuHai, han: addDaysIso(thuHai, 8) });

export function docMaDot(ma: string): DotBc | null {
  const m = /^thang:(\d{4})-(\d{2})$/.exec(ma);
  if (m) { const th = Number(m[2]); return th >= 1 && th <= 12 ? dotThang(Number(m[1]), th) : null; }
  const w = /^(progress|final):(\d{4}-\d{2}-\d{2})$/.exec(ma);
  return w ? dotTuan(w[1] as 'progress' | 'final', w[2]) : null;
}

/** "Tháng 11" (khác năm hôm nay: "Tháng 11/2025") · "Progress · W3 NOV" · "Final · W2 DEC" · đợt thêm: tên QL đặt hoặc "Đợt W3 NOV". */
export function nhanDotBc(d: Pick<DotBc, 'loai' | 'mo'> & { ten?: string | null }, homNay: string): string {
  if (d.loai === 'them') return d.ten?.trim() || t('Đợt {tuan}', { tuan: tuanLich(d.mo, homNay) });
  if (d.loai === 'thang') {
    const [y, m] = d.mo.split('-').map(Number);
    return y === Number(homNay.slice(0, 4)) ? t('Tháng {m}', { m }) : t('Tháng {m}', { m: nhanThang(d.mo) });
  }
  return `${d.loai === 'progress' ? 'Progress' : 'Final'} · ${tuanLich(d.mo, homNay)}`;
}

/** N234 A2: loại lớp cho tên báo cáo — FT · lớp liên tục KET / PET (`laLienTuc`: có `moc_lap`) = Checkpoint · còn lại lớp thường. */
export type KieuLopBc = 'ft' | 'thuong' | 'checkpoint' | 'thang';
export const kieuLopBc = (c: { programme_code?: string | null; is_fast_track?: unknown; moc_lap?: number | null }): KieuLopBc =>
  (c.programme_code ?? '') === 'FT' || !!c.is_fast_track ? 'ft' : khongCoTest(c) ? 'thang' : laLienTuc(c) ? 'checkpoint' : 'thuong';   // Đợt 50a: không có Test → báo cáo tháng
/** N234 A2: tên tab Báo cáo PH ở hồ sơ lớp theo loại lớp. */
export const tenTabBaoCaoPh = (kieu: KieuLopBc): string =>
  kieu === 'ft' ? t('Báo cáo tháng/tuần') : kieu === 'checkpoint' ? t('Báo cáo Checkpoint') : kieu === 'thang' ? t('Báo cáo tháng') : t('Báo cáo');
/**
 * N234 A2: TÊN báo cáo (tên việc GV, panel Phân tích, dòng Admin) — "Báo cáo tháng · Tháng 12" · "Báo cáo tuần · W3 DEC" (FT, đợt thêm) ·
 * "Báo cáo Checkpoint · Tháng 12" · "Báo cáo Progress · W3 NOV"; đợt thêm có tên → tên QL đặt. `nhanDotBc` giữ cho PDF / chọn đợt.
 */
export function tenBaoCaoPh(d: Pick<DotBc, 'loai' | 'mo'> & { ten?: string | null }, kieu: KieuLopBc, homNay: string): string {
  if (d.loai === 'them' && d.ten?.trim()) return d.ten.trim();
  if (d.loai === 'progress' || d.loai === 'final') return `${d.loai === 'progress' ? t('Báo cáo Progress') : t('Báo cáo Final')} · ${tuanLich(d.mo, homNay)}`;
  const dau = kieu === 'checkpoint' ? t('Báo cáo Checkpoint') : kieu === 'thuong' ? t('Báo cáo') : d.loai === 'thang' ? t('Báo cáo tháng') : t('Báo cáo tuần');
  return `${dau} · ${d.loai === 'thang' ? nhanDotBc(d, homNay) : tuanLich(d.mo, homNay)}`;
}

/** N551: tên đợt gọn cho dòng Theo dõi Báo cáo PH, panel, tin: "Báo cáo tháng · Tháng 12" → "Báo cáo tháng 12". Nhận cả tên đã lưu từ trước ("Theo dõi …"). Khoá dòng vẫn dùng `tenBaoCaoPh`. */
export const tenDotBcPh = (ten: string): string => ten.replace(/^Theo dõi (?=Báo cáo )/, '').replace(/^(Báo cáo(?: Checkpoint)?)(?: tháng)? · Tháng /, '$1 tháng ');

/** Lịch của lớp đủ để tính đợt: `ft` = đợt THÁNG (FT, và lớp liên tục KET / PET — KET-PET-BC) từ ngày khai giảng; lớp thường thứ Hai tuần Progress / Final (`classProgress`). */
export type LichLopBc = { ft: boolean; batDau: string | null; progress: string | null; final: string | null };

/**
 * MỌI đợt của lớp (tính khi đọc, không lưu — đặc tả §10: dời tuần thi thì đợt dời theo), MỚI NHẤT TRƯỚC, kèm đợt đầu chưa mở.
 * FT: mỗi tháng từ tháng có hạn ≥ ngày khai giảng tới tháng đã mở gần nhất (tối đa 12 tháng gần nhất). Lớp thường: Progress, Final đã tới thứ Hai.
 */
export function dsDotLop(l: LichLopBc, homNay: string, tc?: TuyChinhDot): { ds: DotBc[]; dau: DotBc | null; daBo: DotBc[]; sapMo: DotBc[] } {
  const r0 = dsDotTinh(l, homNay);
  /* N281: hạn đã sửa thay hạn tính (ngày mở giữ) — MỌI nơi đọc đợt (tab, việc GV, theo dõi Admin, Phân tích, chuông) đi qua đây. */
  const r = tc?.han?.size ? { ...r0, ds: r0.ds.map((d) => { const h = tc.han!.get(d.ma); return h && h !== d.han ? { ...d, han: h, hanGoc: d.han } : d; }) } : r0;
  if (!tc || (!tc.bo.size && !tc.them.length)) return { ...r, daBo: [], sapMo: [] };
  /* LG-2 (chủ SP 14/11): đợt thêm có ngày mở ở tương lai = "sắp mở" (gần nhất trước) — chưa vào `ds` (chưa viết, chưa chip / việc); tới ngày mở tự vào `ds`. */
  const sapMo = tc.them.filter((d) => d.mo > homNay).sort((a, b) => a.mo.localeCompare(b.mo));
  /* BC-DOT-QL: đợt tính + đợt thêm (đã tới ngày mở) − đợt QL / Admin bỏ; mới nhất trước. `daBo` = đợt bỏ (để khôi phục). */
  const tatCa = [...r.ds, ...tc.them.filter((d) => d.mo <= homNay)];
  const theoMo = (a: DotBc, b: DotBc) => b.mo.localeCompare(a.mo);
  const ds = tatCa.filter((d) => !tc.bo.has(d.ma)).sort(theoMo);
  const daBo = tatCa.filter((d) => tc.bo.has(d.ma)).sort(theoMo);
  return { ds, dau: ds.length || daBo.length ? null : r.dau, daBo, sapMo };
}

/** Đợt TÍNH từ lịch lớp (chưa qua quyết định của QL / Admin). */
function dsDotTinh(l: LichLopBc, homNay: string): { ds: DotBc[]; dau: DotBc | null } {
  if (l.ft) {
    let y = Number(homNay.slice(0, 4)), m = Number(homNay.slice(5, 7));
    if (homNay < dotThang(y, m).mo) { m -= 1; if (!m) { m = 12; y -= 1; } }
    const ds: DotBc[] = [];
    while (ds.length < 12) {
      const d = dotThang(y, m);
      if (l.batDau && d.han < l.batDau) break;
      ds.push(d);
      m -= 1; if (!m) { m = 12; y -= 1; }
    }
    if (ds.length) return { ds, dau: null };
    const b = l.batDau ?? homNay;
    let by = Number(b.slice(0, 4)), bm = Number(b.slice(5, 7));
    if (dotThang(by, bm).han < b) { bm += 1; if (bm > 12) { bm = 1; by += 1; } }
    return { ds, dau: dotThang(by, bm) };
  }
  const tat = [l.progress && dotTuan('progress', l.progress), l.final && dotTuan('final', l.final)].filter((d): d is DotBc => !!d);
  const ds = tat.filter((d) => d.mo <= homNay).sort((a, b) => b.mo.localeCompare(a.mo));
  const dau = ds.length ? null : tat.sort((a, b) => a.mo.localeCompare(b.mo))[0] ?? null;
  return { ds, dau };
}

/** Đợt mở sẵn ở tab: đợt đang mở (mở ≤ hôm nay ≤ hạn), không có thì đợt gần nhất. */
export const dotMacDinh = (ds: readonly DotBc[], homNay: string): DotBc | null => ds.find((d) => d.mo <= homNay && homNay <= d.han) ?? ds[0] ?? null;
/** Đợt ngay trước `d` (đặt sẵn tiêu chí "như {đợt trước}"): FT tháng trước; lớp thường đợt cũ hơn kế tiếp trong danh sách. */
export function dotTruoc(d: DotBc, ds: readonly DotBc[]): DotBc | null {
  if (d.loai === 'thang') {
    const y = Number(d.mo.slice(0, 4)), m = Number(d.mo.slice(5, 7));
    return m === 1 ? dotThang(y - 1, 12) : dotThang(y, m - 1);
  }
  const i = ds.findIndex((x) => x.ma === d.ma);
  return i >= 0 ? ds[i + 1] ?? null : null;
}
/** Số ngày quá hạn (0 = chưa quá). */
export function soNgayQuaHan(d: Pick<DotBc, 'han'>, homNay: string): number {
  return homNay <= d.han ? 0 : Math.round((Date.parse(homNay) - Date.parse(d.han)) / 86_400_000);
}

// ---------------------------------------------------------------- điểm tự điền

/**
 * ĐIỂM GỐC của một phần (đặc tả §6, §10): FT = band kỹ năng của lượt Mock gần nhất có điểm trong tháng; lớp thường = điểm / tổng của lượt Progress / Final.
 * `kyVong` (FT) / `nguong` (lớp thường, 0–1): để tô ✓ / ✗ cả điểm sửa tay bằng CÙNG luật. `luot` "MT4" · "Progress"; `tuan` thứ Hai tuần thi.
 */
export type DiemGocBc = { so: number; tong: number | null; kyVong: number | null; nguong: number | null; luot: string; tuan: string | null };

/** Kết quả tô màu (cùng `ODiem`): FT so kỳ vọng của lượt (`soKyVong`); lớp thường đạt / dưới ngưỡng. */
export function kqDiemBc(so: number | null, g: Pick<DiemGocBc, 'tong' | 'kyVong' | 'nguong'> | null): 'vuot' | 'bang' | 'dat' | 'duoi' | null {
  if (so == null || !g) return null;
  if (g.tong != null) return g.nguong == null || !g.tong ? null : so / g.tong >= g.nguong ? 'dat' : 'duoi';
  return soKyVong(so, g.kyVong);
}
/** Tối đa ký tự điểm FT sửa thành chữ ("6.5 - 7.0"). */
export const DIEM_CHU_TOI_DA = 20;
/**
 * Đọc ô điểm sửa tay (web + máy chủ cùng luật): trống → null; chữ số ("6,5", "7") → số và kiểm như `loiDiemSua`;
 * chữ khác → chỉ FT (`ft`), ≤ 20 ký tự. Trả { gt, loi }.
 */
export function docDiemSua(v: unknown, ft: boolean, tong: number | null): { gt: number | string | null; loi: string | null } {
  if (v == null) return { gt: null, loi: null };
  const s = String(v).trim().replace(',', '.');
  if (!s) return { gt: null, loi: null };
  if (/^\d+(\.\d+)?$/.test(s)) { const so = Number(s); return { gt: so, loi: loiDiemSua(so, ft ? null : tong) }; }
  if (!ft) return { gt: null, loi: t('Điểm không hợp lệ') };
  const chu = String(v).trim();
  return chu.length > DIEM_CHU_TOI_DA ? { gt: null, loi: t('Tối đa {n} ký tự', { n: DIEM_CHU_TOI_DA }) } : { gt: chu, loi: null };
}
/** Chữ điểm in PDF như mẫu: FT band ("6.5") hoặc chữ sửa ("6.5 - 7.0"); lớp thường "29/40 - ĐẠT" / "20/40 - CHƯA ĐẠT". Không điểm → null. */
export function chuDiemPdf(sua: number | string | null, goc: DiemGocBc | null): string | null {
  if (typeof sua === 'string') return sua;
  const so = sua ?? goc?.so ?? null;
  if (so == null) return null;
  if (goc?.tong == null) return chuDiem(so);
  const kq = kqDiemBc(so, goc);
  return `${so}/${goc.tong}${kq === 'dat' ? ' - ĐẠT' : kq === 'duoi' ? ' - CHƯA ĐẠT' : ''}`;
}

/**
 * NỘI DUNG PDF MỘT EM (BCPH-PDF) — máy chủ dựng cùng nguồn Excel (`xuatBaoCaoPh.ts`), web vẽ (`pdfBaoCaoPh.ts`).
 * `ngan`: Chung · L · R · W1 · W2 · W · S · P (tiêu đề khối). `diem`: chữ đã định dạng (`chuDiemPdf`). `muc`: null = chưa chọn.
 */
export type BaoCaoPdf = {
  ft: boolean; diaChi: string | null; soDienThoai: string | null; hocVien: string; lop: string;
  phan: {
    khoa: string; ngan: string; gv: string; chu: string; diem: string | null;
    nhom: { vi: string | null; en: string | null; ds: { vi: string; en: string; muc: MucBc | null }[] }[];
  }[];
};

/** Kiểm điểm sửa tay (ghi chú mockup mục 5): FT band 0–9 bước 0.5; lớp thường số nguyên 0 → tổng. Trả câu lỗi hoặc null. */
export function loiDiemSua(so: number, tong: number | null): string | null {
  if (!Number.isFinite(so) || so < 0) return t('Điểm không hợp lệ');
  if (tong != null) return Number.isInteger(so) && so <= tong ? null : t('Điểm từ 0 đến {tong}', { tong });
  return so <= 9 && Math.round(so * 2) === so * 2 ? null : t('Band từ 0 đến 9, bước 0.5');
}
