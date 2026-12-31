import { DS_JSON, db, docKhiMo, docTruocGhi, theoLo, theoLoJson, tx } from '../db.ts';
import { boNguoiLucXong, laNguoiLucXong } from '../phanTich/viecDaXong.ts';
import { O_TRONG, fmtBand, mocThuong, cauHinh, maViecCoHan, tenViec, toiThieuGhiChu,
  COORDINATION_KINDS, COORDINATION_KIND_LABEL, COORDINATION_REMOVE_REASON_LABEL, COORDINATION_STATUS_LABEL, loiLyDoBo, nhanLyDoBo,
  khongChiaMon, COORDINATION_SYNC_REVIVE_REASONS, KIND_CHON_BUOC, LY_DO_CHO_DUYET_BO, LY_DO_VE_TAM, laChonBuoc, thiGanBoMeeting, LY_DO_THI_GAN, COORDINATION_USER_REMOVE_REASONS, hanPhoiHop, laMeetingCx, SIGNAL_WITHDRAW_SCORE_FIXED, gopMaHop, maViecHop, coordinationSummary, moTaBoTro, ngayTheoGioVN, nhanDot, nhanKetQuaThuong, noiDungBaoPh, tenMon, tenMonNgan, kiemGhiRoKhac, reasonNeedsText, sosCoordinationFor,
  type CoordinationKind, type CoordinationStatus, type TheSosEm, type TheSosLuot, boMonTheoLuot, daGhiLuot, hanBaoPh, hanBaoPhHieuLuc, type KetQuaBaoPh, buocTvvViec, GHI_CHU_MEETING_TOI_THIEU, VIEC_TVV_BAO_PH, KHONG_VIEC_GVCN_SOS, laViecTvvBaoPh, soTenViet, tuanLich, dsNoiDung, tenNhomMon, datTheSos, nguongThuongTai, dongBiHuy } from '../../../shared/domain/index.ts';
import { chuPhanTram, INTERVENTION_KIND_LABEL, PERMISSIONS, TRAN_CHU_DAI, daHuyThat } from '../../../shared/domain/index.ts';
import { boVaiBpxl, can, chiQuaBpxl, coTheXemLuotCham, lopDayDu, napTruocPhamVi, type Principal } from '../permissions.ts';
import { badRequest, conflict, forbidden, loi, isIsoDate, notFound, nowIso } from '../util.ts';
import { demoToday, getConfig, gioNay, nowNghiepVu } from '../demoConfig.ts';
import { daQuaHan } from '../../../shared/domain/hienThiNgay.ts';
import { gioHan, gioHanLo, gioMoiCua, hanKemGio, hanTin } from '../worklist/hanGio.ts';
import { ROI_LOP_SQL as NGAY_ROI_LOP_SQL, nguoiGiuGoc } from '../cases/lucHan.ts';
import { CHON_DA_MO } from '../cases/sosState.ts';
import { KHOA_LUOT_N166 } from '../migrate/prN166.ts';
import { notify, writeAudit } from '../platform/audit.ts';
import { GhiDao, daoLai, luuGhiDao, timGhiDao } from '../platform/ghiDao.ts';
import { countAttachments } from '../platform/attachments.ts';
import { LOP_TU_DAT_SQL, LUOT_SAU_THI_SQL, SU_KIEN_TAM_DUNG_SQL, khoangTuSuKien } from '../students/tamDung.ts';
import { loadSkillRows } from '../fasttrack/skillSchedule.ts';
import { diemCuaLuot, kckCuaLuot, loadBundle, resultOf, routeCuaLuot, scoresOf } from '../fasttrack/attempts.ts';
import { boTaskTrong, expectationFor } from '../fasttrack/scoring.ts';
import { KHOA_N169, wTronCu } from '../migrate/prN169.ts';
import { KHOA_TU_DUYET } from '../migrate/prDot10Han.ts';
import type { AttemptResult } from '../fasttrack/scoring.ts';
import { allProgrammes, evaluateRegular, nguongDatKhacMacDinh, nguongDatLop, tenBaiLop } from '../normal/regular.ts';
import { branchSql, checkClassInScope, classSql, statScope } from './thongKe.ts';
import { canManageDiscipline, giuQuanYThuc, requireManageDiscipline, requireViewClass, requireViewStudent, xemYThucHv } from './access.ts';
import { LY_DO_MEETING_MO_LAI, NHAN_KET_QUA_BAO_PH, coTheGhi, coTheSuaHan, docSuaHan, doiHanChon, dongBoViecTvvLuot, chotLeadBaoPh, chiGanTvv } from './baoPhTvv.ts';
import { CON_LAM, baoTheoDoi, conLam, docTheoDoiLo, dongPhanMeeting, laNguoiGiao, moPhanMeeting, nguoiMeeting, theoDoiVaiBaoPh } from '../worklist/giaoViec.ts';
import { CN_EM } from '../worklist/hieuLuc.ts';
import { KHONG_TVV_SQL } from '../worklist/nguoiNhan.ts';
import { CASE_LUOT_JSON, CHU_TT_CASE, caseTuJson, docGiuChinhSos, giuChinhSos, goTinTuXongSos, goTuXongSos, khepLuotCu, LUOT_MOCK_TRUOC, mocTuXongSos } from './sosCha.ts';
import { chotLaiSos, loiVeTam } from './sosVeTam.ts';
import { ghiVuaRaSos, nho, trongBoNho } from '../platform/nguCanhRequest.ts';
import { PHOI_HOP_METRIC_IDS } from './chiSoPhoiHop.ts';

/**
 * PHỐI HỢP SOS — việc của GVCN sau một lượt Mock Test Fast Track có SOS (rulebook v3, PR-T; `thiet-ke/SOS_VA_PHOI_HOP_V3.md` §5).
 *
 * BA LUỒNG TÁCH RIÊNG, KHÔNG DÙNG CHUNG BẢNG: Case học thuật · Vi phạm + Biện pháp · Phối hợp SOS. Hoàn thành cái này không đóng cái kia (P08).
 * Không có hạn cứng, không vào "đúng hạn cập nhật", không vào bảng hiệu quả (P10) — cố ý không có cột hạn nào.
 *
 * SOS Event là chính lượt Mock (`assessment_attempts`) có `sos_level ≥ 1`; `attempt_id` là mỏ neo. Trạng thái "Hoàn thành" của một lượt là SUY RA
 * (mọi việc `done` hoặc `removed`), không lưu.
 *
 * Quyền (P04): xem = quyền xem học viên (GVBM xem được); thêm / xác nhận / bỏ = GVCN của lớp em ĐANG học + Quản lý trong phạm vi (`discipline.manage`).
 */

/** Chữ do người dùng nhập: cắt khoảng trắng, và từ chối khi quá dài — không để một ô ghi chú thành kho chứa tuỳ ý. */
function capText(value: string | null | undefined, max: number, label: string): string {
  const text = (value ?? '').trim();
  if (text.length > max) throw loi(400, '{label} quá dài (tối đa {max} ký tự).', { label, max });
  return text;
}

/* PR-S5F-b: dùng chung lượt Mock FT và Giữa khoá lớp thường — không nói "SOS" (lớp thường không có SOS). */
const ACT_MESSAGE = 'Chỉ giáo viên chủ nhiệm của lớp HV đang học và Head trong phạm vi mới xử lý được việc phối hợp — giáo viên bộ môn chỉ xem.';
/** GV-1 (N58): người được giao (`phu_trach_id`) làm được đúng việc này; còn lại = GVCN lớp em + Head (`discipline.manage`). */
/** PR-27 A8: phạm vi TRƯỚC loại / trạng thái — xem được Ý thức của em hoặc làm được việc (người được giao…); ngoài cả hai → 403 như cổng làm, không lộ việc có / loại gì. */
export const kiemPhamVi = (p: Principal, r: Parameters<typeof requireLam>[1]): void => { if (!xemYThucHv(p, r.student_id)) requireLam(p, r); };
export function requireLam(p: Principal, r: { id?: number; student_id: number; phu_trach_id?: number | null; kind?: string; status?: string; created_at?: string; han_chon?: string | null; pb_moc?: number | null }): void {
  if (r.phu_trach_id != null && r.phu_trach_id === p.userId && conLam(p.userId)) return;   // (2) chỉ khi người được giao còn hiệu lực
  if (r.id != null && r.kind && lucHanCuaToi(p, [r as any]).has(r.id)) return;   // N83 (PR-B): GVCN lớp em lúc hạn giữ việc quá hạn
  requireManageDiscipline(p, r.student_id, ACT_MESSAGE);
}
/** Đợt 41b: người xem có làm được việc của tuyến không (`requireLam`), không ném lỗi 403. */
export function duocLamChon(p: Principal, r: any): boolean {
  try { requireLam(p, r); return true; } catch (e: any) { if (e?.status !== 403) throw e; return false; }
}
/**
 * N83 (PR-B, rà #2505 (3), như `giuThucHienLucHan`): việc phối hợp của GVCN đang chờ đã QUÁ HẠN → thuộc GVCN lớp em học LÚC HẠN (`nguoiLucHan`). Trả id các việc
 * người xem giữ theo cách đó. MỘT câu chỉ khi có việc quá hạn (không có → 0 câu). Dòng Công việc hiện cho người này ⇒ làm được.
 */
export function lucHanCuaToi(p: Principal, rows: readonly { id: number; student_id: number; kind: string; status?: string; created_at?: string; han_chon?: string | null; pb_moc?: number | null }[]): Set<number> {
  const homNay = demoToday();
  /* N219 A3: em đã rời lớp của lượt (chuyển / lớp xong) trước hạn → người lớp đó lúc rời / Head làm thay (`nguoiGiuGoc`, cùng hàm Công việc). Chỉ em người xem
     KHÔNG quản lý hôm nay (GVCN / Head hiện tại: 0 câu thêm); một câu ngày rời cho cả lô. */
  const xet = rows.filter((r) => r.status === 'pending' && !laViecTvvBaoPh(r.kind) && !laMeetingCx(r.kind) && !canManageDiscipline(p, r.student_id));
  if (!xet.length) return new Set();
  const goc = new Map((db().prepare(`SELECT x.id, ${NGAY_ROI_LOP_SQL('x.student_id', 'a.class_id')} AS roi, c.branch_id AS cn
      FROM sos_coordination_actions x JOIN assessment_attempts a ON a.id = x.attempt_id LEFT JOIN classes c ON c.id = a.class_id
     WHERE x.id IN (${DS_JSON})`).all(JSON.stringify(xet.map((r) => r.id))) as any[]).map((g) => [g.id as number, g]));
  const luc = nguoiGiuGoc(xet.map((r) => ({ k: r.id, sid: r.student_id, han: hanPhoiHop(r.kind, r.created_at, r.han_chon, r.pb_moc ?? null),
    roi: laChonBuoc(r.kind) ? null : goc.get(r.id)?.roi ?? null,   /* N434: việc chọn theo GVCN lớp đang học */ cnGoc: goc.get(r.id)?.cn ?? null })), homNay);
  const sid = new Map(xet.map((r) => [r.id, r.student_id as number]));
  return new Set([...luc].filter(([k, u]) => giuQuanYThuc(p, sid.get(k)!, u)).map(([k]) => k));
}
export const tieuDeViec = (r: any): string => `${r.kind === 'other' && r.custom_name ? r.custom_name : tenViec(r.kind, r.pb_moc ?? null)}`;

// ---------------------------------------------------------------- điền sẵn và đồng bộ theo mức SOS (P01–P03)

/**
 * ĐỒNG BỘ VIỆC PHỐI HỢP ĐIỀN SẴN với mức SOS hiện tại của lượt. Gọi từ CÙNG điểm với việc tự tạo Case (`cases/sos.ts`), mỗi lần điểm của lượt đổi.
 * Hàm của điểm nhập, nên cho ra cùng kết quả dù gọi bao nhiêu lần (P01):
 *
 *   · việc còn thiếu trong bảng §5.3 → THÊM (P01 lần đầu, P02 khi mức SOS tăng). Khoá duy nhất (lượt, loại, tên) chặn nhân đôi;
 *   · việc bị HỆ THỐNG bỏ trước đó (`system_sos_changed`, `system_bang_doi` của OV-13n) mà bảng lại cần → HỒI LẠI `pending` (điểm sửa qua sửa lại thì việc theo mức SOS thật);
 *   · việc điền sẵn `pending` mà bảng mới không còn → tự `removed · system_sos_changed` (P03). Việc `done` GIỮ NGUYÊN — việc đã làm thật không bị xoá;
 *     việc GVCN tự thêm (`preset = 0`) và việc GVCN đã tự bỏ không bao giờ bị máy đụng.
 */
/**
 * N169 (PTA chốt 08/12, chủ SP "Đúng, không sinh" — áp cả Phối hợp lẫn Case SOS): lượt Mock có W1 / W2 còn ĐÚNG giá trị đã chụp lúc deploy (`KHOA_N169`)
 * → kết quả xét SOS tính bằng W làm tròn CŨ (gần nhất): `raiseSignalsForResult` dùng cho mức SOS, kỹ năng trượt, Phối hợp, Case / PA quy chế, "đã đạt".
 * Sửa ghi chú / ngày / ô khác không đổi gì; nhập W1 / W2 khác → luật mới (null). Hồ sơ / danh sách / Overall luôn mức mới. 0 câu thêm (điểm nhớ trong
 * request; ảnh chụp nhớ theo tiến trình).
 * ponytail: hai cách tròn W cùng tồn tại cho lượt cũ (chỉ ở đây) — gỡ khi mọi lượt đã chụp hết hiệu lực (lộ trình kết thúc / lưu trữ).
 */
let chupN169: { v: string; m: Record<string, [number, number]> } | null = null;
export function ketQuaWCu(attempt: any, result: AttemptResult, diem?: ReturnType<typeof scoresOf>): { result: AttemptResult; rows: any[] } | null {
  if (result.sosLevel === null) return null;
  const v = getConfig(KHOA_N169);
  if (chupN169?.v !== v) { let m = {}; try { const x = JSON.parse(v || '{}'); if (x && typeof x === 'object') m = x; } catch { /* mốc cũ dạng ngày: không ảnh chụp */ } chupN169 = { v, m }; }
  const chup = chupN169.m[attempt.id];
  if (!chup) return null;
  const rows = diem ?? scoresOf(attempt.id);
  const [w1, w2] = (['writing1', 'writing2'] as const).map((k) => rows.find((r) => r.skill === k));
  if (w1?.band !== chup[0] || w2?.band !== chup[1] || boTaskTrong(result.boQua)) return null;
  const wCu = wTronCu(w1.band, w2.band);
  if (wCu === null) return null;
  const cu = rows.map((r) => (r === w1 || r === w2 ? { ...r, band: wCu } : r));   // W1 = W2 = wCu cho ra đúng W cũ qua `writingBand`
  return { result: resultOf(attempt, cu), rows: cu };
}

let n166Cache: { raw: string; ids: Set<number> } | null = null;
const luotDaXoaN166 = (): Set<number> => {
  const raw = getConfig(KHOA_LUOT_N166);
  if (n166Cache?.raw !== raw) n166Cache = { raw, ids: new Set(raw ? JSON.parse(raw) as number[] : []) };
  return n166Cache.ids;
};

/**
 * N434: SOS chốt chỉ sinh việc GVCN "Chọn bước SOS". Seed + bộ kiểm cũ bật cờ này để việc con sinh ngay như trước; máy thật LUÔN tắt (N434-1g).
 */
export const TU_CHON = { bat: false };

type LuotSos = { id: number; student_id: number; attempt_no: number; cycle_id?: number | null };
/** Bước không chạy lúc sinh: mã + chữ lý do; `boi` = người bỏ thẳng (N434 Q8), trống = máy / chờ duyệt. */
export type BuocBo = { code: string; text: string | null; boi?: number | null };
export const cacDong = (attemptId: number): any[] => db().prepare('SELECT * FROM sos_coordination_actions WHERE attempt_id = ?').all(attemptId) as any[];
/** N434: dòng chọn chỉ xong bằng "Mở tuyến" — không Hoàn thành / Bỏ / Mở lại / đổi hạn như một bước thường. */
const CHUA_MO = 'Chọn bước SOS rồi bấm "Mở tuyến" trước.';
const chanChon = (r: { kind: string }): void => { if (laChonBuoc(r.kind)) throw badRequest('Bước này chỉ xong khi bấm "Mở tuyến".'); };
/** N434 Q2: lượt đã mở tuyến = có bước điền sẵn ngoài dòng chọn. */
export const daChonBuoc = (rows: readonly { kind: string; preset: number }[]): boolean => rows.some((r) => r.preset === 1 && !laChonBuoc(r.kind));

/** N434: tóm tắt một lượt theo BƯỚC — dòng chọn không là một bước, nhưng còn chờ (chưa chọn / chờ duyệt bỏ) thì lượt chưa xong. */
const tomTatLuot = (rows: readonly { kind: string; status: string }[]): ReturnType<typeof coordinationSummary> => {
  const buoc = rows.filter((r) => !laChonBuoc(r.kind)), s = coordinationSummary((buoc.length ? buoc : rows).map((r) => r.status));
  return rows.some((r) => laChonBuoc(r.kind) && r.status === 'pending') ? { ...s, complete: false } : s;
};

/** N165 + N170: thi thật ≤ 21 ngày sau lúc SOS chốt → Meeting CX/GĐCN sinh sẵn "Đã bỏ · Thi thật trong 21 ngày" (GVCN Khôi phục = thêm tay). Không có Meeting → 0 câu. */
export function boThiGan(attemptId: number, kinds: readonly string[]): Map<string, BuocBo> {
  const meeting = kinds.filter(laMeetingCx);
  if (!meeting.length) return new Map();
  const ngay = (db().prepare(
    `SELECT CASE WHEN c.thi_that_khong_thi = 1 THEN NULL ELSE COALESCE(c.exam_date, rp.week_start) END AS ngay FROM assessment_attempts a
       JOIN learning_cycles c ON c.id = a.cycle_id LEFT JOIN report_periods rp ON rp.id = c.exam_period_id WHERE a.id = ?`).get(attemptId) as any)?.ngay ?? null;
  return new Map(thiGanBoMeeting(demoToday(), ngay) ? meeting.map((k) => [k, { code: LY_DO_THI_GAN, text: null }]) : []);
}

/**
 * Sinh các bước của bảng còn thiếu (bước trong `bo` sinh sẵn "Đã bỏ"), hồi bước máy đã rút, rồi sinh việc TVV + phần Meeting NGAY cho bước chạy (N91 · N273 c4).
 * TRONG tx. Trả id các bước chạy ngay. Dùng khi mở tuyến (N434) và khi đồng bộ theo mức SOS.
 */
export function sinhBuoc(attempt: LuotSos, sosLevel: number, { bo, coSan }: { bo: ReadonlyMap<string, BuocBo>; /** dòng của lượt đã đọc */ coSan?: any[] }): number[] {
  const conn = db(), existing = coSan ?? cacDong(attempt.id), now = nowIso();
  const pb = pbCuaLuot(existing), want = sosCoordinationFor(attempt.attempt_no, sosLevel, routeCuaLuot(attempt), pb);
  const chay: number[] = [];
  for (const kind of want) {
    /* N509: hai mã họp là một. Có dòng đang mở / đã xong / người đã bỏ thì thôi; chỉ khi mọi dòng đều do máy rút mới hồi. */
    const cung = existing.filter((r) => maViecHop(r.kind) === kind && !(r.custom_name ?? '').length);
    const row = cung.find((r) => r.status !== 'removed' || !COORDINATION_SYNC_REVIVE_REASONS.includes(r.remove_reason_code)) ?? cung[0];
    if (!row) {
      const b = bo.get(kind);
      const moi = conn
        .prepare(
          `INSERT INTO sos_coordination_actions (attempt_id, student_id, kind, custom_name, preset, status, remove_reason_code, remove_reason_text, removed_by, removed_at, created_at, pb_moc)
           VALUES (?,?,?, NULL, 1, ?, ?, ?, ?, ?, ?, ?)`,
        )
        .run(attempt.id, attempt.student_id, kind, b ? 'removed' : 'pending', b?.code ?? null, b?.text ?? null, b?.boi ?? null, b ? now : null, nowNghiepVu(), pbGhi(pb));   // mốc hạn Meeting CX theo ngày nghiệp vụ
      if (!b) chay.push(Number(moi.lastInsertRowid));
    } else if (row.status === 'removed' && COORDINATION_SYNC_REVIVE_REASONS.includes(row.remove_reason_code)) {
      hoiDong(row.id, now);
      chay.push(row.id);
    }
  }
  /* BAOPH-0 (N72 ⑤): Trao đổi gia đình → việc TVV sinh / đóng / mở lại theo dòng nguồn — chỉ khi lượt có loại việc này (0 câu cho lượt khác). */
  if (want.some(laViecTvvBaoPh) || existing.some((r) => laViecTvvBaoPh(r.kind))) dongBoViecTvvLuot([attempt.id]);
  for (const id of chay) dongBoViecTvv(id, null);
  return chay;
}
/** A3 (03-nang-cap #3): hồi việc — hạn = max(hạn gốc, hôm nay + n) qua mốc hạn `created_at` (không đỏ ngay khi bước trước trễ). N541: rút vì SOS về tạm thì bỏ cả hạn chọn tay của lần chốt trước. */
export const hoiDong = (id: number, now: string) => db().prepare(
  `UPDATE sos_coordination_actions SET han_chon = CASE WHEN remove_reason_code = '${LY_DO_VE_TAM}' THEN NULL ELSE han_chon END, status = 'pending', remove_reason_code = NULL, remove_reason_text = NULL,
          removed_by = NULL, removed_at = NULL, updated_at = ?, created_at = MAX(created_at, ?) WHERE id = ?`).run(now, nowNghiepVu(), id);
const rutDong = (id: number, now: string) => db().prepare(
  `UPDATE sos_coordination_actions SET status = 'removed', remove_reason_code = 'system_sos_changed',
          removed_by = NULL, removed_at = ?, updated_at = ? WHERE id = ?`).run(now, now, id);

/** N434: các bước một thẻ "Bỏ bước SOS" đang xin bỏ (`du_lieu.buoc`) + chữ `ly_do` của thẻ (mỗi bước một dòng). */
export type BuocXinBo = { id: number; ten: string; lyDo: string; /** Người sẽ nhận bước (lúc chọn) — Tuyến ghi ở dòng tạm dừng. */ nguoi?: { id: number; ten: string } | null };
export const chuBuocXinBo = (ds: readonly { ten: string; lyDo: string }[]): string => ds.map((b) => `${b.ten}: ${b.lyDo}`).join('\n');
/** Bỏ khỏi thẻ đang chờ của lượt những bước, kỹ năng (Đợt 41b) không còn chờ duyệt; trả số thứ còn lại (0 → thẻ giữ chữ cũ, nơi gọi / lượt quét đóng nó). TRONG tx, SAU khi đã đổi. */
export function goBuocKhoiThe(attemptId: number): number {
  const y = db().prepare(`SELECT y.id, y.du_lieu, (SELECT json_group_array(b.id) FROM sos_coordination_actions b WHERE b.attempt_id = c.attempt_id AND b.status = 'removed' AND b.remove_reason_code = '${LY_DO_CHO_DUYET_BO}') AS ph,
        (SELECT json_group_array(sc.id) FROM sos_cases sc WHERE sc.attempt_id = c.attempt_id AND sc.status != 'done' AND sc.chon_sos = 'xin_bo') AS cs FROM yeu_cau_duyet y JOIN sos_coordination_actions c ON c.id = y.doi_tuong_id AND c.attempt_id = ? WHERE y.loai = 'bo_buoc_sos' AND y.trang_thai = 'cho'`)
    .get(attemptId) as { id: number; du_lieu: string; ph: string; cs: string } | undefined;
  if (!y) return 0;
  const dl = JSON.parse(y.du_lieu) as { buoc: BuocXinBo[]; kyNang?: { caseId: number; ten: string; lyDo: string }[] }, ph = JSON.parse(y.ph) as number[], cs = JSON.parse(y.cs) as number[];
  const buoc = dl.buoc.filter((b) => ph.includes(b.id)), kyNang = dl.kyNang?.filter((k) => cs.includes(k.caseId)), con = [...buoc, ...kyNang ?? []];
  if (con.length) db().prepare('UPDATE yeu_cau_duyet SET du_lieu = ?, ly_do = ? WHERE id = ?').run(JSON.stringify({ ...dl, buoc, ...(kyNang ? { kyNang } : {}) }), chuBuocXinBo(con), y.id);
  return con.length;
}

export function syncSosCoordination(attempt: LuotSos, sosLevel: number | null) {
  if (sosLevel === null) return;
  const existing = cacDong(attempt.id);
  /* Rà #2779 P2-1: lượt N166 đã xoá tuyến (SOS tháng 11 trở về trước) → không sinh lại khi tính lại (cấu hình nhớ theo tiến trình — 0 câu sau lần đầu). */
  if (!existing.length && luotDaXoaN166().has(attempt.id)) return;
  /* CAU-HINH-CASE-SOS: bản mốc SOS CỦA LƯỢT (bản lúc sinh việc đầu — điểm sửa qua lại vẫn theo bản đó); lượt chưa có việc → bản đang dùng. */
  const pb = pbCuaLuot(existing);
  const want = sosCoordinationFor(attempt.attempt_no, sosLevel, routeCuaLuot(attempt), pb);   // T4: RF theo hàng RF
  const now = nowIso();
  let added = 0, revived = 0, removed = 0;
  let hoi: number[] = [];   // bước vừa hồi
  const chon = existing.find((r) => laChonBuoc(r.kind));
  if (chon ? !daChonBuoc(existing) : !existing.length && !TU_CHON.bat) {
    /* N434: chưa chọn → chỉ giữ dòng chọn, không sinh bước. Lượt đã có bước mà không có dòng chọn = tuyến mở trước N434, chạy như cũ (nhánh dưới). */
    if (want.length && !chon) {
      db().prepare(`INSERT INTO sos_coordination_actions (attempt_id, student_id, kind, preset, status, created_at, pb_moc) VALUES (?,?,?, 1, 'pending', ?, ?)`)
        .run(attempt.id, attempt.student_id, KIND_CHON_BUOC, nowNghiepVu(), pbGhi(pb));
      added = 1;
      ghiVuaRaSos(attempt.id);
    } else if (want.length && chon.status === 'removed' && COORDINATION_SYNC_REVIVE_REASONS.includes(chon.remove_reason_code)) { hoiDong(chon.id, now); hoi = [chon.id]; revived = 1; ghiVuaRaSos(attempt.id); }
    else if (!want.length && chon?.status === 'pending') { rutDong(chon.id, now); removed = 1; }
  } else {
    /* Bước cũ rút rồi bước mới mới có việc: giữa hai lúc đó trigger đếm 0 việc con, khép việc chính và N284 không mở lại → cuối hàm gỡ. Chỉ hỏi khi có bước sẽ đổi trạng thái. */
    const can = (r: any) => want.includes(maViecHop(r.kind) as CoordinationKind);
    const dangMo = existing.some((r) => r.status !== 'done' && (r.status === 'pending') !== can(r))
      && !db().prepare('SELECT 1 FROM viec_sos_cha WHERE attempt_id = ? AND xong_luc IS NOT NULL').get(attempt.id);
    for (const row of existing) {
      if (row.preset === 1 && row.status === 'pending' && !can(row) && !laChonBuoc(row.kind)) {   // N434 Q3: dòng chọn chờ duyệt đóng theo thẻ
        rutDong(row.id, now);
        if (laMeetingCx(row.kind)) dongPhanMeeting(row.id);   // N91: phần Meeting sinh lúc lên SOS — mức SOS đổi bỏ việc thì phần đóng theo
        removed += 1;
      } else if (row.status === 'removed' && row.remove_reason_code === LY_DO_CHO_DUYET_BO && !can(row)) {   // N434: điểm đổi, bước hết cần → thôi xin bỏ
        rutDong(row.id, now);
        goBuocKhoiThe(attempt.id);
        removed += 1;
      }
    }
    const thieu = want.filter((k) => !existing.some((r) => maViecHop(r.kind) === k && !(r.custom_name ?? '').length));
    const chay = sinhBuoc(attempt, sosLevel, { bo: boThiGan(attempt.id, thieu), coSan: existing });
    hoi = chay.filter((id) => existing.some((r) => r.id === id));
    added = thieu.length; revived = hoi.length;
    if (dangMo && (removed || revived)) goTuXongSos(attempt.id);
  }
  const tuTam = existing.some((r) => hoi.includes(r.id) && r.remove_reason_code === LY_DO_VE_TAM);
  if (tuTam) chotLaiSos(attempt.id, attempt.student_id, hoi);   // N541 ③
  /* Chốt lại mà lượt không còn cần bước đó: lý do là điểm, không còn "chờ đủ điểm". */
  if (existing.some((r) => r.status === 'removed' && r.remove_reason_code === LY_DO_VE_TAM && !hoi.includes(r.id))) {
    db().prepare(`UPDATE sos_coordination_actions SET remove_reason_code = 'system_sos_changed' WHERE attempt_id = ? AND status = 'removed' AND remove_reason_code = '${LY_DO_VE_TAM}'`).run(attempt.id);
  }
  /* N273 c9 + N331: lượt SOS mới mở → việc chính + việc chưa làm của lượt cũ khép "Thay bởi MTn". Lượt về tạm rồi chốt lại: việc cũ đã được Hoàn tác mở lại thì khép lần nữa, đã khép rồi thì hàm tự thôi. */
  if ((!existing.length && added) || tuTam) dongViecLuotCu(attempt);
  if (added || revived || removed) {
    writeAudit({
      actorUserId: null, action: 'sos_coordination.sync', entityType: 'assessment_attempt', entityId: attempt.id,
      entityLabel: `MT${attempt.attempt_no} SOS ${sosLevel}`, after: { added, revived, removed },
    });
  }
}

/** Đã đóng việc MT cũ cho lượt này (nhật ký trên lượt MỚI) — mỗi MT mới một lần, để việc người dùng Khôi phục không bị đóng lại khi lưu lại điểm. */
export const DA_THAY_MT = 'sos_coordination.thay_mt';
/** Đợt 35d: Hoàn tác lần lưu làm lượt chốt đã mở lại việc của lượt cũ → chốt lại thì đóng lại được. */
const GO_THAY_MT = 'sos_coordination.go_thay_mt';
export function goThayMt(luot: readonly number[], nguoi: number): void {
  for (const id of luot) writeAudit({ actorUserId: nguoi, action: GO_THAY_MT, entityType: 'assessment_attempt', entityId: id });
}
/**
 * N331 (H, I): MT mới sinh việc phối hợp lần đầu, HOẶC đã đủ điểm mà không SOS (`cases/sos.ts`) → việc chính các lượt Mock trước khép "Thay bởi MTn"
 * (`khepLuotCu`), việc con CHƯA LÀM → "Đã bỏ · Thay bởi MTn", phần Meeting + việc TVV đóng theo. Việc đã làm giữ; họp ĐÃ XẾP LỊCH giữ (Kết quả họp còn
 * phải ghi). Lý do `system_thay_mt` không tự hồi theo điểm; người dùng Khôi phục được. TRONG tx. Trả id việc đã đóng.
 */
export function dongViecLuotCu(attempt: { id: number; student_id: number; attempt_no: number; cycle_id?: number | null }): number[] {
  const conn = db();
  if ((conn.prepare(`SELECT action AS a FROM audit_logs WHERE entity_type = 'assessment_attempt' AND action IN (?, ?) AND entity_id = ? ORDER BY id DESC LIMIT 1`).get(DA_THAY_MT, GO_THAY_MT, attempt.id) as any)?.a === DA_THAY_MT) return [];
  const rows = conn.prepare(`SELECT x.id, x.attempt_id, x.kind FROM assessment_attempts a JOIN sos_coordination_actions x ON x.attempt_id = a.id
      WHERE ${LUOT_MOCK_TRUOC} AND x.status = 'pending'
        AND NOT EXISTS (SELECT 1 FROM meeting_phan mp WHERE mp.phoi_hop_id = x.id AND mp.phan = 'xep_lich' AND mp.trang_thai = 'xong')`)
    .all(attempt.student_id, attempt.id, attempt.attempt_no, attempt.cycle_id ?? null) as { id: number; attempt_id: number; kind: string }[];
  khepLuotCu(attempt);   // TRƯỚC việc con: trigger thấy việc chính đã khép nên không ghi "tự xong"
  const luc = nowIso(), ids = rows.map((r) => r.id);
  if (ids.length) {
    conn.prepare(`UPDATE sos_coordination_actions SET status = 'removed', remove_reason_code = 'system_thay_mt', remove_reason_text = ?, removed_by = NULL, removed_at = ?, updated_at = ?
        WHERE id IN (SELECT value FROM json_each(?))`).run(`Thay bởi MT${attempt.attempt_no}`, luc, luc, JSON.stringify(ids));
    dongBoViecTvvLuot([...new Set(rows.map((r) => r.attempt_id))]);
    for (const r of rows) if (!laViecTvvBaoPh(r.kind)) dongBoViecTvv(r.id, 'pending');
  }
  writeAudit({ actorUserId: null, action: DA_THAY_MT, entityType: 'assessment_attempt', entityId: attempt.id, entityLabel: `MT${attempt.attempt_no}`, after: { dong: ids } });
  return ids;
}

/**
 * BÁO PHỤ HUYNH QUA TVV (PR-LT2a N3, T45, K5-10, Q13) — MỘT việc mỗi bài Giữa khoá lớp thường, KHÔNG theo môn, không hạn (M-05), việc của GVCN.
 * Bài có ≥ 1 môn trượt → dòng `bao_ph_tvv` (`preset = 1`, `pending`) + thông báo GVCN MỘT lần. Điểm sửa cho hết môn trượt → dòng chưa làm tự
 * `removed · system_sos_changed` (như P03); trượt lại → hồi. Việc đã `done` không bao giờ bị đụng. Chạy lặp không sinh dòng thứ hai.
 * `monTruot`: mã kỹ năng đang trượt của bài (từ `regularResultOf`).
 */
export function dongBoBaoPh(attempt: { id: number; student_id: number; class_id?: number | null; cycle_id?: number | null }, monTruot: string[]) {
  dongBoNguonBaoPh(attempt, monTruot);
  /* BAOPH-0 (N72 ⑤, thay N6 phần GVCN): việc Trao đổi với PH về kết quả Progress là việc TVV — sinh / đóng / mở lại theo dòng nguồn (thay tin "nhờ TVV" cho GVCN). */
  dongBoViecTvvLuot([attempt.id]);
}
/**
 * N215 (chủ SP 13/12): em đã RỜI lớp của bài (không còn ghi danh đang học / tạm dừng ở lớp đó) hoặc lớp đã kết thúc — Trao đổi với PH về kết quả bài đó
 * không còn là việc (TVV báo PH theo lớp em đang học). Bài không có lớp: không coi là rời.
 */
const ROI_LOP_SQL = (a: string) => `(${a}.class_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM enrollments e JOIN classes c ON c.id = e.class_id
    WHERE e.student_id = ${a}.student_id AND e.class_id = ${a}.class_id AND e.status IN ('active', 'paused') AND c.status != 'finished'))`;

function dongBoNguonBaoPh(attempt: { id: number; student_id: number; class_id?: number | null; cycle_id?: number | null }, monTruot: string[]) {
  const conn = db();
  if (kckCuaLuot(attempt)) monTruot = [];   // OV-9: em KCK — Case nhẹ, không Trao đổi với PH (việc chưa làm tự rút như hết môn trượt)
  /* N215: bài không còn điểm nào (huỷ / xoá hết — tín hiệu cũ không đủ căn cứ) hoặc em đã rời lớp của bài → không sinh / hồi, việc chưa làm rút. Một câu. */
  const hl = conn.prepare(`SELECT EXISTS (SELECT 1 FROM assessment_scores s WHERE s.attempt_id = a.id AND s.raw_score IS NOT NULL) AS co_diem, ${ROI_LOP_SQL('a')} AS roi, ${LOP_TU_DAT_SQL('a.class_id')} AS tu_dat
      FROM assessment_attempts a WHERE a.id = ?`).get(attempt.id) as { co_diem: number; roi: number; tu_dat: number } | undefined;
  const roiLop = !!hl?.roi;
  if (!hl?.co_diem) monTruot = [];
  /* CAU-HINH-CASE-SOS: việc của mốc Progress Test theo bản của bài (bản gốc chỉ Trao đổi với PH về kết quả Test) — việc khác cùng luật sinh / rút / hồi. */
  const coSan = conn.prepare('SELECT * FROM sos_coordination_actions WHERE attempt_id = ? AND preset = 1').all(attempt.id) as any[];
  const pb = pbCuaLuot(coSan);
  const viec = mocThuong(pb).progress.viec;
  dongBoViecKhac(conn, attempt, viec.filter((k) => k !== 'bao_ph_tvv'), coSan, monTruot.length > 0, pb);
  /* Rà PTA #2897 vòng 2: em rời lớp chỉ rút Trao đổi với PH (luật N215) — cùng phạm vi + mã `system_roi_lop` với `rutBaoPhRoiLop`; việc khác của mốc theo điểm như cũ. */
  if (!viec.includes('bao_ph_tvv') || roiLop || hl?.tu_dat) monTruot = [];   // N539 ㉖: chương trình tự đặt không báo PH
  const now = nowIso();
  const row = conn.prepare(`SELECT * FROM sos_coordination_actions WHERE attempt_id = ? AND kind = 'bao_ph_tvv'`).get(attempt.id) as any;
  if (!monTruot.length) {
    if (row?.preset === 1 && row.status === 'pending') {
      conn.prepare(`UPDATE sos_coordination_actions SET status = 'removed', remove_reason_code = ?, removed_by = NULL, removed_at = ?, updated_at = ? WHERE id = ?`)
        .run(roiLop ? 'system_roi_lop' : 'system_sos_changed', now, now, row.id);
    }
    return;
  }
  if (row) {
    if (row.status === 'removed' && (row.remove_reason_code === 'system_sos_changed' || row.remove_reason_code === 'system_roi_lop')) {   // N215: em về lại / Mở lại lớp → hồi
      conn.prepare(`UPDATE sos_coordination_actions SET status = 'pending', remove_reason_code = NULL, remove_reason_text = NULL, removed_by = NULL, removed_at = NULL, updated_at = ? WHERE id = ?`)
        .run(now, row.id);
    }
    return;
  }
  conn.prepare(`INSERT INTO sos_coordination_actions (attempt_id, student_id, kind, custom_name, preset, status, created_at, pb_moc) VALUES (?,?,'bao_ph_tvv', NULL, 1, 'pending', ?, ?)`)
    .run(attempt.id, attempt.student_id, now, pbGhi(pb));
}

/**
 * N215 (chủ SP 13/12): rút Trao đổi với PH về kết quả Progress CHƯA LÀM của bài mà em đã rời lớp / lớp đã kết thúc (`system_roi_lop`) → việc TVV đóng theo.
 * Gọi sau chuyển / lên lớp, kết thúc lớp (`studentIds` / `classIds`); `null` = mọi bài (migrate `prN215`). TRONG tx; một câu đọc + một câu ghi.
 */
export function rutBaoPhRoiLop(o: { studentIds?: readonly number[]; classIds?: readonly number[] } | null): number {
  const conn = db();
  const loc = o ? 'AND (a.student_id IN (SELECT value FROM json_each(?1)) OR a.class_id IN (SELECT value FROM json_each(?2)))' : '';
  const rows = conn.prepare(`SELECT x.id, x.attempt_id FROM sos_coordination_actions x JOIN assessment_attempts a ON a.id = x.attempt_id
      WHERE x.kind = 'bao_ph_tvv' AND x.preset = 1 AND x.status = 'pending' AND a.kind = 'progress' ${loc} AND ${ROI_LOP_SQL('a')}`)
    .all(...(o ? [JSON.stringify(o.studentIds ?? []), JSON.stringify(o.classIds ?? [])] : [])) as { id: number; attempt_id: number }[];
  if (!rows.length) return 0;
  const luc = nowIso();
  conn.prepare(`UPDATE sos_coordination_actions SET status = 'removed', remove_reason_code = 'system_roi_lop', removed_by = NULL, removed_at = ?1, updated_at = ?1
      WHERE id IN (SELECT value FROM json_each(?2))`).run(luc, JSON.stringify(rows.map((r) => r.id)));
  dongBoViecTvvLuot([...new Set(rows.map((r) => r.attempt_id))]);
  return rows.length;
}

/**
 * MÔN BỊ BỎ KHỎI BÁO PHỤ HUYNH (PR-UXF-b R5-4, Câu 2 = A): Trao đổi với PH tính THEO CASE của bài Giữa khoá, không theo môn trượt. Môn nào có Case (nối qua tín hiệu của
 * CHÍNH bài đó) đã được Quản lý duyệt "Không cần theo dõi" hoặc bị rút vì sửa điểm thì không còn trong việc; Case đang mở HOẶC đã xong bình thường vẫn tính.
 * Môn trượt chưa có Case nào (lớp không tự tạo Case) vẫn tính — chỉ bỏ khi nhà trường đã quyết không theo dõi. MỘT câu theo lô 400 cho cả tập bài.
 */
export function monBoKhoiBaoPh(attemptIds: readonly number[]): Map<number, Map<string, string>> {
  const out = new Map<number, Map<string, string>>();
  theoLo(attemptIds, (lo, ph) => {
    for (const r of db().prepare(
      `SELECT cs.attempt_id, cs.skill, COALESCE(c.closed_at, c.updated_at) AS dong FROM case_signals cs JOIN sos_cases c ON c.id = cs.case_id
        WHERE cs.attempt_id IN (${ph}) AND cs.skill IS NOT NULL AND c.status = 'done'
          AND (c.dismiss_reason_code IS NOT NULL OR c.outcome_note LIKE ?)`,
    ).all(...lo, `${SIGNAL_WITHDRAW_SCORE_FIXED}%`) as any[]) {
      const ds = out.get(r.attempt_id) ?? new Map<string, string>(); out.set(r.attempt_id, ds);
      ds.set(r.skill, ngayTheoGioVN(r.dong) ?? String(r.dong ?? '').slice(0, 10));
    }
  });
  return out;
}

/**
 * "Môn tính" của Trao đổi với PH: môn trượt trừ môn đã bỏ (`bo`: môn → ngày đóng Case). Việc ĐÃ LÀM (`daLamNgay`) giữ đúng nội dung đã báo phụ huynh —
 * chỉ trừ môn có Case đóng TRƯỚC ngày làm (rà UXF-b P2: duyệt "Không cần theo dõi" sau đó không viết lại việc đã làm).
 */
export function monTinhBaoPh(monTruot: readonly string[], bo: ReadonlyMap<string, string> | undefined, daLamNgay: string | null): string[] {
  return monTruot.filter((s) => { const dong = bo?.get(s); return dong === undefined || (daLamNgay !== null && dong >= daLamNgay); });
}

export const monBaoPh = (attemptId: number, monTruot: string[]): string[] => monTinhBaoPh(monTruot, monBoKhoiBaoPh([attemptId]).get(attemptId), null);

/**
 * Đồng bộ lại Trao đổi với PH của MỘT bài Giữa khoá sau khi Case của nó đổi trạng thái (Quản lý duyệt "Không cần theo dõi", mở lại). Môn trượt lấy từ tín hiệu còn hiệu lực
 * của chính bài (cùng nguồn `turnsOf`). Bài không phải Giữa khoá lớp thường: không làm gì.
 */
/** N215 (rà PTA #2897): lớp mở lại (Mở lại lớp · Hoàn tác chuyển ngay) → hồi Trao đổi với PH đã rút vì lớp kết thúc (`system_roi_lop`) của em còn ghi danh.
 *  Một câu đọc, chỉ bài có dòng như vậy; em vẫn rời lớp thì `dongBoNguonBaoPh` không hồi. TRONG tx. */
export function hoiBaoPhRoiLop(classIds: readonly number[]) {
  for (const { id } of db().prepare(`SELECT DISTINCT x.attempt_id AS id FROM sos_coordination_actions x JOIN assessment_attempts a ON a.id = x.attempt_id
      WHERE a.class_id IN (SELECT value FROM json_each(?)) AND x.kind = 'bao_ph_tvv' AND x.status = 'removed' AND x.remove_reason_code = 'system_roi_lop'`)
    .all(JSON.stringify(classIds)) as { id: number }[]) dongBoBaoPhCuaBai(id);
}
export function dongBoBaoPhCuaBai(attemptId: number) {
  const conn = db();
  const a = conn.prepare(`SELECT id, student_id, class_id, kind, cycle_id FROM assessment_attempts WHERE id = ?`).get(attemptId) as any;
  if (!a || a.kind !== 'progress') return;
  const mon = (conn.prepare(`SELECT DISTINCT skill FROM case_signals WHERE attempt_id = ? AND status != 'withdrawn' AND skill IS NOT NULL ORDER BY id`).all(attemptId) as any[]).map((r) => r.skill as string);
  dongBoBaoPh(a, monBaoPh(attemptId, mon));
}

/** Những em (trong `studentIds`) còn việc Trao đổi với PH về kết quả Test CHƯA làm — MỘT câu (một tham số JSON — S5) (cột Việc tiếp theo của GVCN, PR-LT2a).
 *  TD6: JOIN lượt thay `attempt_id IN (SELECT … FROM assessment_attempts)` — câu cũ quét cả bảng lượt. */
export function emCoBaoPhChuaLam(studentIds: readonly number[]): Set<number> {
  const out = new Set<number>();
  theoLoJson(studentIds, (json) => {
    for (const r of db().prepare(`SELECT DISTINCT x.student_id FROM sos_coordination_actions x JOIN assessment_attempts a ON a.id = x.attempt_id AND a.kind != 'final' WHERE x.kind = 'bao_ph_tvv' AND x.status = 'pending' AND x.student_id IN (${DS_JSON})`).all(json) as any[]) out.add(r.student_id as number);
  });
  return out;
}

// ---------------------------------------------------------------- đọc

export type CoordinationAction = {
  /** GV-2: người xem làm được việc này (quản lý Ý thức của em, hoặc người được giao còn hiệu lực). */
  lamDuoc?: boolean;
  /** CAU-HINH-CASE-SOS: ghi chú tối thiểu khi xác nhận (0 = không bắt buộc), theo bản chụp của việc. */
  toiThieuGhiChu?: number;
  id: number; kind: CoordinationKind; kindLabel: string; customName: string | null; name: string;
  preset: boolean; status: CoordinationStatus; statusLabel: string;
  performedOn: string | null; performedBy: number | null; performerName: string | null; note: string | null;
  removeReasonCode: string | null; removeReasonLabel: string | null; removeReasonText: string | null; removedAt: string | null;
  /** L3-web: bản panel đã thấy — gửi lại khi xác nhận (`confirmCoordination`) để 409 nếu người khác vừa lưu. */
  updatedAt: string | null;
  attachmentCount: number;
  /** OV-12h: hạn xác nhận (meeting CX / GĐCN: ngày tạo + 5) · quá hạn khi còn Cần xử lý và hôm nay > hạn. Việc khác: null · false. */
  han: string | null; /** N326: giờ của hạn. */ gio: string | null; quaHan: boolean;
  /** HAN-BAO-PH (chủ SP 03/11, 17.2): meeting CX — hạn mặc định (tạo + 5) · hạn người dùng chọn (null = mặc định). Việc khác: null · null. */
  hanMacDinh: string | null; hanChon: string | null;
  /** PR-LT2a (N3): 4 nội dung Trao đổi với PH về kết quả Test (chỉ việc `bao_ph_tvv`) — kết quả · môn khó khăn · nguyên nhân · phương án + khả năng học lại. */
  noiDung: string[] | null;
  /** PR-PHH: true khi việc `bao_ph_tvv` đã xong mà chưa lưu bản chụp (xác nhận trước PR này) — `noiDung` là nội dung HIỆN TẠI, không phải nội dung đã báo. */
  noiDungLaHienTai: boolean;
  /** PHOI-HOP-V2 (chủ SP 11/11): Meeting CX/GĐCN đã xác nhận → việc TVV báo gia đình / sắp họp / báo kết quả (bảng `viec_bao_ph`). null = chưa có / việc khác. */
  tvv: TvvMeeting | null;
  /** NHẸ HƠN PR-6 (N58): hai phần Xếp lịch họp · Kết quả meeting của Meeting CX/GĐCN đã xác nhận (thanh chấm hồ sơ). null = chưa có / việc khác. */
  meeting?: { xepLich: PhanMeetingTom | null; ketQua: PhanMeetingTom | null } | null;
  /** N170: đề nghị bỏ đang chờ Head (còn hạn) — việc vẫn mở; null = không có. */
  deNghiBo?: DeNghiBo | null;
  /** N170: người xem bỏ thẳng được (Head / QT, hoặc việc GVCN tự thêm); false = chỉ "Đề nghị bỏ". */
  boThang?: boolean;
};

/** Một phần Meeting (N58) cho thanh chấm: trạng thái · người làm / người phụ trách · vai mặc định khi chưa giao ('BPXL' · 'CX' · 'TVV' · 'Head'). */
export type PhanMeetingTom = { trangThai: string; ngayGio: string | null; xongLuc: string | null; nguoi: string | null; vai: string };

/**
 * NHẸ HƠN PR-6: hai phần Meeting của một tập hành động — MỘT câu (meeting_phan + tên). Người phụ trách được giao chỉ hiệu lực khi còn hoạt động + còn vai ở
 * trường (N287, `CON_LAM` như `docViec`) — không thì về người theo luật. Người theo luật = `luatMeeting` (bộ nhớ `nguoiGiuVai` của giaoViec.ts,
 * một câu mỗi request, dùng chung với `/my-work`): Xếp lịch = BPXL chi nhánh, không có → TVV của em, không có → Head; Kết quả = GĐCN chi nhánh → CX → Head (luật có từ CV-M1; N164 chỉ đổi tên bước thành "GĐCN/CX ghi kết quả họp").
 */
export function phanMeetingCuaHanhDong(ids: readonly number[]): Map<number, { xepLich: PhanMeetingTom | null; ketQua: PhanMeetingTom | null }> {
  const out = new Map<number, { xepLich: PhanMeetingTom | null; ketQua: PhanMeetingTom | null }>();
  if (!ids.length) return out;
  for (const r of db().prepare(
    `SELECT mp.phoi_hop_id, mp.phan, mp.branch_id, mp.nguoi_luat, mp.trang_thai, mp.ngay_gio, mp.xong_luc, xb.full_name AS xong_ten, tv.full_name AS tvv_ten, s.consultant_user_id AS tvv, ${CN_EM('s.id')} AS cn_em,
            CASE WHEN mp.phu_trach_id IS NOT NULL AND ${CON_LAM('mp.phu_trach_id')} THEN pt.full_name END AS pt_ten
       FROM meeting_phan mp JOIN sos_coordination_actions x ON x.id = mp.phoi_hop_id JOIN students s ON s.id = x.student_id
       LEFT JOIN users xb ON xb.id = mp.xong_boi LEFT JOIN users pt ON pt.id = mp.phu_trach_id LEFT JOIN users tv ON tv.id = s.consultant_user_id
      WHERE mp.phoi_hop_id IN (${DS_JSON})`,
  ).all(JSON.stringify(ids)) as any[]) {
    const xep = r.phan === 'xep_lich';
    const g = nguoiMeeting(r.phan, r.cn_em ?? r.branch_id ?? null, r.nguoi_luat, r.tvv, false);   // QUYỀN-DÒNG: cùng hàm với Công việc / panel / Tuyến (CN HV)
    const luat = g.luat;
    const vaiTen = luat?.ten ?? null;
    const vai = luat ? (xep ? 'CVXL' : luat.vai === 'branch_director' ? 'GĐCN' : 'CX') : g.laTvv ? 'TVV' : 'Head';
    const phan: PhanMeetingTom = { trangThai: r.trang_thai, ngayGio: r.ngay_gio ?? null, xongLuc: r.xong_luc ?? null,
      nguoi: r.trang_thai === 'xong' ? r.xong_ten ?? null : r.pt_ten ?? vaiTen ?? (g.laTvv ? r.tvv_ten ?? null : null), vai };
    const m = out.get(r.phoi_hop_id) ?? { xepLich: null, ketQua: null };
    if (xep) m.xepLich = phan; else m.ketQua = phan;
    out.set(r.phoi_hop_id, m);
  }
  return out;
}

/** Việc TVV sau Meeting CX của một hành động — ô ③ ở panel Công việc, hồ sơ lớp, hồ sơ HV (TVV ghi tại dòng qua `/y-thuc/bao-ph/ghi`). */
export type TvvMeeting = {
  viecId: number; trangThai: 'mo' | 'xong' | 'bo'; han: string; gio: string | null; hanMacDinh: string; hanChon: string | null; quaHan: boolean;
  /** TVV của em; null = em chưa có TVV (việc về Lead TVV, không có thì Head). */
  tvv: string | null;
  /** Đợt 36c: Head đang giữ vì HV chưa có TVV (`chiGanTvv`) → bảng mời "Gán TVV" thay "Ghi kết quả". */
  ganTvv: boolean;
  lan: { ketQua: KetQuaBaoPh; nhan: string; ngay: string; ghiChu: string | null; nguoi: string | null } | null;
  soLan: number; coTheGhi: boolean; coTheSuaHan: boolean;
  /** CAU-HINH-CASE-SOS: Nội dung tối thiểu khi TVV ghi "Đã báo PH" (bước TVV của bản chụp). */
  toiThieu: number;
};

export type CoordinationTurn = {
  attemptId: number; attemptNo: number; studentId: number; studentName: string; studentCode: string;
  classId: number | null; classCode: string | null;
  /** Mức SOS hiện tại của lượt (tính lại từ điểm). Lớp thường KHÔNG có SOS (T58) → null. */
  sosLevel: number | null;
  /** PR-LT2a: lượt lớp thường — `Giữa khoá` / `Cuối khoá` (thay `MT{n}`), null với lượt Mock FT. */
  nhanDot: string | null;
  /** PR-LT2a (T58): chữ kết quả lớp thường qua MỘT hàm `nhanKetQuaThuong` (`2/4 môn đạt` + `Không đạt: G+V P`), null với FT. */
  ketQua: { chinh: string; phu: string | null; pct: string | null; dat: boolean | null } | null;
  /** PHOI-HOP-SOS-INFO: thẻ kết quả (lượt · Overall so kỳ vọng · kỹ năng trượt) — cùng dựng với dòng việc Công việc / hồ sơ lớp (`theSosTuKetQua`). */
  the: TheSosLuot;
  /** Kỹ năng đang trượt ở lượt này (từ tín hiệu còn hiệu lực). */
  skills: string[]; skillLabels: string[];
  /** Chữ ngắn của kỹ năng cho chip SOS ("R", "W"). */
  kyNangNgan: string[];
  summary: ReturnType<typeof coordinationSummary>;
  actions: CoordinationAction[];
  canAct: boolean;
};

/**
 * PHOI-HOP-SOS-INFO (chủ SP 06/11): THẺ KẾT QUẢ của một lượt từ kết quả ĐÃ TÍNH — FT: `resultOf` (Overall, kỳ vọng, kỹ năng ✗ của CHÍNH lượt); lớp thường:
 * `evaluateRegular` (% tổng, ngưỡng lớp, môn không đạt). MỘT hàm cho thẻ Phối hợp (`turnsOf`) và dòng việc (`dongPhoiHopLop`) — cùng chữ ba nơi. 0 câu SQL.
 */
export function theSosTuKetQua(a: any, kq: { ft: AttemptResult } | { thuong: ReturnType<typeof evaluateRegular>; truot: string[] }, rows?: readonly any[]): TheSosLuot {
  if ('ft' in kq) {
    const r = kq.ft;
    const huy = huyCuaLuot(rows, r);
    return { luot: `MT${a.attempt_no}`, ovr: r.overall, moc: r.expectation, tam: r.provisional || !r.chot,
      truot: r.verdicts.filter((v) => v.passed === false).map((v) => tenMonNgan(null, v.skill)), ...(huy.length ? { huy } : {}) };
  }
  const r = kq.thuong;
  return { luot: tenBaiLop(a.class_id, a.kind, a.attempt_no) ?? nhanDot(a.kind, a.attempt_no), ovr: r.tyLeTong === null ? null : r.tyLeTong * 100, moc: r.passThreshold * 100, pt: true, tam: r.provisional,
    truot: kq.truot.map((s) => tenMonNgan(a.programme_code, s)) };
}

/** N314: kỹ năng phải học bị huỷ, không điểm, của một lượt — từ dòng kỹ năng đã nạp, 0 câu. */
const huyCuaLuot = (rows: readonly any[] | undefined, r: AttemptResult): NonNullable<TheSosLuot['huy']> =>
  (rows ?? []).filter((k) => k.required === 1 && daHuyThat(k) && r.verdicts.find((v) => v.skill === k.skill)?.band == null)
    .map((k) => ({ kn: tenMonNgan(null, k.skill), ma: k.huy_vang ?? 0 }));

/** Hàng lượt + tên em + chương trình / lộ trình — MỘT câu cho cả tập (dùng chung `turnsOf` và `dongPhoiHopLop`, không N+1). */
const docLuotTheoId = (ids: readonly number[]): Map<number, any> => nho(`luot-id:${ids.join()}`, () => {   // Đợt 28b: panel Trao đổi với PH đọc cùng lượt ba lần
  const conn = db();
  const luot = new Map<number, any>();
  for (let i = 0; i < ids.length; i += 400) {
    const lo = ids.slice(i, i + 400); const q = lo.map(() => '?').join(',');
    for (const a of conn.prepare(`SELECT a.*, s.full_name, s.student_code, c.code AS class_code, c.programme_code,
        (SELECT cy.route FROM learning_cycles cy WHERE cy.id = a.cycle_id) AS route, (SELECT cy.khong_cam_ket FROM learning_cycles cy WHERE cy.id = a.cycle_id) AS cy_kck FROM assessment_attempts a
        JOIN students s ON s.id = a.student_id LEFT JOIN classes c ON c.id = a.class_id WHERE a.id IN (${q})`).all(...lo) as any[]) luot.set(a.id, a);
  }
  return luot;
});

/** Dòng việc Phối hợp SOS hiện tối đa bấy nhiêu thẻ (còn lại ghi "+n lượt nữa" ở web, mở panel thấy đủ). */
export const THE_SOS_TOI_DA = 3;

/** Thẻ kết quả cho một tập lượt Mock FT (dòng việc chỉ có lượt Mock — PR-S6F-a Q11): một câu lượt + `loadBundle` theo tập, 0 câu theo từng em. */
function theSosCuaLuot(ids: readonly number[]): Map<number, TheSosEm> {
  const out = new Map<number, TheSosEm>();
  if (!ids.length) return out;
  const luot = docLuotTheoId(ids);
  const bundle = loadBundle([...ids], { boCase: true });
  for (const id of ids) {
    const a = luot.get(id);
    if (!a || a.status === 'cancelled') continue;
    out.set(id, { attemptId: id, studentId: a.student_id, studentName: a.full_name,
      the: theSosTuKetQua(a, { ft: resultOf(a, bundle.scores.get(id) ?? [], bundle.skips.get(id) ?? [], bundle.skillRows.get(id) ?? []) }, bundle.skillRows.get(id)) });
  }
  return out;
}

/**
 * N91 (chủ SP 30/11): MÔ TẢ LẬP SẴN của việc chính "SOS · {HV}" — lượt · mức SOS · Overall / kỳ vọng · kỹ năng thiếu bao nhiêu so mức cần, để bộ phận khác biết
 * cần làm gì. Cùng lô điểm với thẻ SOS (`theSosCuaLuot`): một câu lượt + `loadBundle`, 0 câu theo em.
 */
/** S11 (mockup v35 c1): lượt + kết quả điểm của lượt — nhớ theo request, mô tả lập sẵn và bước "Máy báo SOS" của Tuyến (`diemSosLuot`) đọc chung, 0 câu thêm. */
const ketQuaLuotSos = (ids: readonly number[]) => nho(`sos-kq:${[...ids].sort((x, y) => x - y).join(',')}`, () => {
  const luot = docLuotTheoId(ids);
  const bundle = loadBundle([...ids], { boCase: true });
  return new Map([...luot].map(([id, a]) => [id, { a, r: resultOf(a, bundle.scores.get(id) ?? [], bundle.skips.get(id) ?? [], bundle.skillRows.get(id) ?? []), rows: bundle.skillRows.get(id), diem: bundle.scores.get(id) ?? [] }]));
});
/** Kỹ năng bắt buộc dưới kỳ vọng của lượt, thấp trước: tên · mã · band · thiếu — "Máy báo SOS" (`diemSosLuot`) và Mô tả Trao đổi với PH (Đợt 6) CÙNG số. */
const thieuLuot = (a: any, r: AttemptResult) => r.expectation == null ? [] : r.verdicts.filter((v) => v.required && v.band != null && v.passed === false)
  .sort((x, y) => x.band! - y.band!).map((v) => ({ kn: tenMon(a.programme_code, v.skill), skill: v.skill, b: v.band!, x: Number(fmtBand(r.expectation! - v.band!)) }));
/** Đợt 6: "Nhận xét GV" của lượt Mock — chỉ kỹ năng thiếu, người xem được bài chấm (Mô tả việc nhóm và việc con SOS lẻ CÙNG hàm). */
const nhanXetThieu = (p: Principal, a: any, r: AttemptResult, diem: any[]): NhanXetMoTa[] => !coTheXemLuotCham(p, { classId: a.class_id, studentId: a.student_id, kind: a.kind }) ? [] : thieuLuot(a, r).flatMap((v) =>
  /* N314: W thiếu là một kỹ năng (W1 + W2) — nhận xét ghi theo từng task. */
  diem.filter((d: any) => d.skill === v.skill || (v.skill === 'writing' && (d.skill === 'writing1' || d.skill === 'writing2'))).flatMap((d: any) =>
    (['comment', 'nhan_xet_phu_trach'] as const).filter((cot) => d[cot]?.trim())
      .map((cot) => ({ attemptId: a.id, kyNang: d.skill, ten: (d.skill === v.skill ? v.kn : tenMon(a.programme_code, d.skill)) + (cot === 'nhan_xet_phu_trach' ? ' · GV phụ trách' : ''), cot, chu: d[cot] as string }))));
/** Đợt 6b (PTA 22/12): việc con SOS lẻ — dòng "Nhận xét GV" như việc nhóm (Mô tả việc chính đã có điểm). Lô điểm `ketQuaLuotSos` nhớ theo request (Tuyến đã đọc), không nhận xét → null. */
export function nhanXetSosLuot(p: Principal, attemptId: number): MoTaBaoPh | null {
  const k = ketQuaLuotSos([attemptId]).get(attemptId);
  const nx = k && (k.a.kind ?? 'mock') === 'mock' ? nhanXetThieu(p, k.a, k.r, k.diem) : [];
  return nx.length ? { cauDau: '', luot: '', chuaDat: false, dong: [{ nhan: 'Nhận xét GV', nhanXet: nx, du: true }], datMon: null } : null;
}
export type DiemSos = { sos: number; mt: number; overall: number | null; kyVong: number | null; target: number | null; tam: boolean; thieu: { kn: string; x: number }[]; huy: NonNullable<TheSosLuot['huy']> };
/** S11 (mockup v35 c1, L14): trường "Điểm" · "Thiếu" của bước "Máy báo SOS" — CÙNG số với mô tả lập sẵn. Lượt không phải Mock / không SOS → null. */
export function diemSosLuot(id: number): DiemSos | null {
  const k = ketQuaLuotSos([id]).get(id);
  if (!k || (k.a.kind ?? 'mock') !== 'mock' || !k.r.sosLevel) return null;
  const { a, r } = k;
  const thieu = thieuLuot(a, r).map(({ kn, x }) => ({ kn, x }));
  return { sos: r.sosLevel!, mt: a.attempt_no, overall: r.overall, kyVong: r.expectation, target: a.target_at_attempt ?? null, tam: r.provisional || !r.chot, thieu, huy: huyCuaLuot(k.rows, r) };
}

const VAI_SOS = ['GVCN', 'TVV', 'CVXL', 'GĐCN/CX'] as const;
type VaiSos = (typeof VAI_SOS)[number];
/** Lượt có bước Trao đổi với PH, kể cả bước người dùng đã bỏ (N524 ③). Máy rút vì mức SOS / bảng bước đổi thì không tính: chưa ai quyết định không gọi PH. */
const CO_BUOC_PH_SQL = `g.kind = 'talk_family' AND NOT (g.status = 'removed' AND COALESCE(g.remove_reason_code, '') IN (${COORDINATION_SYNC_REVIVE_REASONS.map((x) => `'${x}'`).join(', ')}))`;
/** N524 ③: SOS chỉ có một việc với PH. */
const TVV_SOS = 'báo PH điểm của con và những gì đang hỗ trợ';
export function moTaSosTuDong(ids: readonly number[]): Map<number, string> {
  const out = new Map<number, string>();
  if (!ids.length) return out;
  const kq = ketQuaLuotSos(ids);
  /* N103: việc con của lượt theo vai — MỘT câu cho mọi lượt. Nguồn TVV (`VIEC_TVV_BAO_PH`) → TVV; Meeting CX/GĐCN → BPXL xếp lịch, GĐCN/CX gặp HV (+ TVV báo gia đình khi có bước TVV); còn lại GVCN. N509: mỗi dòng ghi làm gì với ai. */
  const viecTheoVai = new Map<number, Partial<Record<VaiSos, Set<string>>>>();
  /* Chủ SP 03/12 (mockup v30 `MO_TA_SOS`): tuần thi của lượt + tuần lượt kế (cùng lộ trình) đi CÙNG câu (cột con) — 0 câu thêm. */
  const tuan = new Map<number, { w: string | null; wn: string | null }>();
  for (const x of db().prepare(`SELECT x.attempt_id, x.kind, x.custom_name, x.pb_moc, x.status, a.attempt_no, (SELECT rp.week_start FROM report_periods rp WHERE rp.id = a.planned_period_id) AS w,
        (SELECT r2.week_start FROM assessment_attempts n JOIN report_periods r2 ON r2.id = n.planned_period_id
          WHERE n.cycle_id = a.cycle_id AND n.attempt_no = a.attempt_no + 1 AND n.status != 'cancelled' ORDER BY n.id LIMIT 1) AS wn,
        EXISTS (SELECT 1 FROM sos_coordination_actions g WHERE g.attempt_id = x.attempt_id AND ${CO_BUOC_PH_SQL}) AS co_ph
      FROM sos_coordination_actions x JOIN assessment_attempts a ON a.id = x.attempt_id WHERE x.attempt_id IN (SELECT value FROM json_each(?))
        AND (x.status != 'removed' OR x.remove_reason_code = 'system_huy_hop') ORDER BY x.id`)   // huỷ họp: bước TVV báo PH vẫn làm → giữ dòng TVV
    .all(JSON.stringify([...ids])) as any[]) {
    if (!tuan.has(x.attempt_id)) tuan.set(x.attempt_id, { w: x.w ?? null, wn: x.wn ?? null });
    const m = viecTheoVai.get(x.attempt_id) ?? {};
    const them = (k: VaiSos, ten: string) => { (m[k] ??= new Set()).add(ten); };
    const ten = x.kind === 'other' && x.custom_name ? x.custom_name : tenViec(x.kind, x.pb_moc ?? null);
    /* Chủ SP 03/12 (mockup v30 `MO_TA_SOS`): dòng vai là câu đủ ý — ai làm gì với ai (N509). */
    if (laViecTvvBaoPh(x.kind)) them('TVV', TVV_SOS);
    else if (laMeetingCx(x.kind)) {
      if (x.status !== 'removed') { them('CVXL', 'xếp lịch để GĐCN/CX meeting với HV'); them('GĐCN/CX', 'meeting với HV để nắm nguyện vọng, khó khăn và thống nhất định hướng hỗ trợ, ghi kết quả meeting'); }
      if (!x.co_ph && buocTvvViec(x)) them('TVV', TVV_SOS);   // Đợt 61: cùng luật `dongBoViecTvv` — bước Trao đổi với PH đã bỏ thì TVV không có việc
    }
    else if (!laChonBuoc(x.kind)) them('GVCN', x.kind === 'gvcn_meeting' ? `meeting với HV về kết quả MT${x.attempt_no}` : x.kind === 'talk_student' ? ten.charAt(0).toLowerCase() + ten.slice(1) : ten);   // N434: bước chọn ở Tuyến, không phải việc phối hợp để mô tả
    viecTheoVai.set(x.attempt_id, m);
  }
  const homNay = demoToday();
  const ma = (w: string | null | undefined) => (w ? ` · ${tuanLich(w, homNay)}` : '');
  for (const id of ids) {
    const k = kq.get(id);
    if (!k) continue;
    const { a, r } = k;
    const huy = dongBiHuy({ ovr: r.overall, tam: r.provisional || !r.chot, huy: huyCuaLuot(k.rows, r) });   // N314: ngay sau dòng Overall
    /* Mẫu (chủ SP 03/12, mockup v30 `MO_TA_SOS`): câu đầu "**HV** đang ở trạng thái **SOS n** sau **MTn · W…**." + danh sách: Overall **x:** kỹ năng thiếu "Reading **−1.5**",
       kỹ năng đạt "đạt kỳ vọng" · kỳ vọng tiếp theo (MT kế · tuần · **band** · Target **y**) · "**Vai:** việc." — ký hiệu nhẹ (`chuDinhDang`), web hiện đậm / danh sách, không lộ dấu. */
    const kn = r.verdicts.filter((v) => v.required && v.band != null && r.expectation != null)
      .sort((x, y) => (r.expectation! - y.band!) - (r.expectation! - x.band!))   // thiếu nhiều trước, đạt sau (mockup)
      .map((v) => (v.passed === false ? `${tenMon(a.programme_code, v.skill)} **−${fmtBand(r.expectation! - v.band!)}**` : `${tenMon(a.programme_code, v.skill)} đạt kỳ vọng`));
    const kvKe = expectationFor(a.target_at_attempt ?? null, a.attempt_no + 1, a.route, a.created_at);
    const vai = viecTheoVai.get(id);
    const tw = tuan.get(id);
    out.set(id, [`**${a.full_name}** đang ở trạng thái **SOS ${r.sosLevel ?? 0}${r.provisional || !r.chot ? ' (tạm)' : ''}** sau **MT${a.attempt_no}${ma(tw?.w)}**.`,
      kn.length ? (r.overall != null ? `- Overall **${fmtBand(r.overall)}:** ${kn.join(' · ')}` : `- ${kn.join(' · ')}`) : `- Overall **${r.overall != null ? fmtBand(r.overall) : O_TRONG}**`,   // PTA 21/12: không Overall thì không "Overall —:"
      huy ? `- **${huy.nhan}:** ${huy.chu}` : null,
      kvKe != null ? `- Kỳ vọng tiếp theo: MT${a.attempt_no + 1}${ma(tw?.wn)} · **${fmtBand(kvKe)}**${a.target_at_attempt != null ? ` · Target **${fmtBand(a.target_at_attempt)}**` : ''}` : null,
      ...VAI_SOS.filter((k) => vai?.[k]?.size).map((k) => `- **${k}:** ${[...vai![k]!].join(' · ')}.`)].filter(Boolean).join('\n'));
  }
  return out;
}

function shapeAction(r: any, attachments: Map<number, number>): CoordinationAction {
  const han = hanPhoiHop(r.kind, r.created_at, r.han_chon, r.pb_moc ?? null);
  const hanMacDinh = hanPhoiHop(r.kind, r.created_at, null, r.pb_moc ?? null), gio = gioHan('phoi_hop', r.id, han);
  return {
    id: r.id, kind: r.kind, kindLabel: tenViec(r.kind, r.pb_moc ?? null),
    customName: r.custom_name ?? null,
    name: r.kind === 'other' && r.custom_name ? r.custom_name : tenViec(r.kind, r.pb_moc ?? null),
    preset: r.preset === 1, status: r.status, statusLabel: COORDINATION_STATUS_LABEL[r.status as CoordinationStatus] ?? r.status,
    performedOn: r.performed_on ?? null, performedBy: r.performed_by ?? null, performerName: r.performer_name ?? null, note: r.note ?? null,
    removeReasonCode: r.remove_reason_code ?? null,
    removeReasonLabel: r.remove_reason_code === 'system_thay_mt' ? r.remove_reason_text : nhanLyDoBo(r.remove_reason_code, r.remove_reason_text),
    removeReasonText: r.remove_reason_text ?? null, removedAt: r.removed_at ?? null, updatedAt: r.updated_at ?? null,
    attachmentCount: attachments.get(r.id) ?? 0,
    han, gio, quaHan: r.status === 'pending' && daQuaHan(han, gio, demoToday(), gioNay()),
    hanMacDinh, hanChon: r.han_chon ?? null,   // GV-1: việc không hạn có thể có hạn đặt tay
    /* CAU-HINH-CASE-SOS: ghi chú tối thiểu theo bản chụp của việc (web dùng thay hằng số Meeting CX). */
    toiThieuGhiChu: toiThieuGhiChu(r.kind, r.pb_moc ?? null),
    noiDung: null, noiDungLaHienTai: false, tvv: null,
  };
}

/** Bản chụp đã lưu (4 chuỗi). JSON hỏng/sai hình → null: coi như dòng cũ, không làm sập trang. */
function docBanChup(s: string | null): string[] | null {
  try { const v = JSON.parse(s ?? 'null'); return Array.isArray(v) && v.length === 4 && v.every((x) => typeof x === 'string') ? v : null; } catch { return null; }
}

/**
 * PHOI-HOP-V2: việc TVV của một tập hành động Meeting CX — MỘT câu (lần ghi mới nhất + số lần đọc cùng câu), không theo dòng.
 * R1-L2: hạn hiệu lực tính cả Tạm dừng → Quay lại (`hanBaoPhHieuLuc` + khoảng đọc cùng câu — `SU_KIEN_TAM_DUNG_SQL`), khớp panel việc.
 */
export function tvvCuaHanhDong(p: Principal, ids: readonly number[]): Map<number, TvvMeeting> {
  const out = new Map<number, TvvMeeting>();
  if (!ids.length) return out;
  const homNay = demoToday();
  for (const v of db().prepare(
    `SELECT v.id, v.phoi_hop_id, v.trang_thai, v.han, v.han_chon, v.tao_luc, v.student_id, v.phu_trach_id, v.giao_boi, v.nguoi_luat, ${KHONG_TVV_SQL('s')} AS khong_tvv, ${CN_EM('s.id')} AS em_branch, s.consultant_user_id, u.full_name AS tvv_ten, ph.kind AS ph_kind, ph.pb_moc AS ph_pb,
            l.ket_qua, l.ngay, l.ghi_chu, lu.full_name AS l_nguoi, (SELECT COUNT(*) FROM viec_bao_ph_lan x WHERE x.viec_id = v.id) AS so_lan,
            CASE WHEN v.han_chon IS NULL THEN ${SU_KIEN_TAM_DUNG_SQL('v.student_id')} END AS dung
       FROM viec_bao_ph v JOIN students s ON s.id = v.student_id LEFT JOIN users u ON u.id = s.consultant_user_id
       JOIN sos_coordination_actions ph ON ph.id = v.phoi_hop_id
       LEFT JOIN viec_bao_ph_lan l ON l.id = (SELECT MAX(x.id) FROM viec_bao_ph_lan x WHERE x.viec_id = v.id) LEFT JOIN users lu ON lu.id = l.ghi_boi
      WHERE v.phoi_hop_id IN (${DS_JSON})`,
  ).all(JSON.stringify(ids)) as any[]) {
    const han = hanBaoPhHieuLuc(v.han, 'meeting', khoangTuSuKien(v.dung), v.han_chon, v.tao_luc);
    const goc = { consultant_user_id: v.consultant_user_id ?? null, student_id: v.student_id, phoi_hop_id: v.phoi_hop_id, phu_trach_id: v.phu_trach_id ?? null, giao_boi: v.giao_boi ?? null };   // GV-1: người được giao
    const gio = gioHan('bao_ph', v.id, han);
    out.set(v.phoi_hop_id, {
      viecId: v.id, trangThai: v.trang_thai, han, gio, hanMacDinh: v.han, hanChon: v.han_chon ?? null, quaHan: v.trang_thai === 'mo' && daQuaHan(han, gio, homNay, gioNay()),
      tvv: v.tvv_ten ?? null, ganTvv: chiGanTvv(p, v),
      lan: v.ket_qua ? { ketQua: v.ket_qua, nhan: NHAN_KET_QUA_BAO_PH[v.ket_qua as KetQuaBaoPh] ?? v.ket_qua, ngay: v.ngay, ghiChu: v.ghi_chu ?? null, nguoi: v.l_nguoi ?? null } : null,
      soLan: v.so_lan, coTheGhi: coTheGhi(p, goc), coTheSuaHan: v.trang_thai === 'mo' && coTheSuaHan(p, goc),
      toiThieu: laMeetingCx(v.ph_kind) ? buocTvvViec({ kind: v.ph_kind, pb_moc: v.ph_pb ?? null })?.toiThieu ?? GHI_CHU_MEETING_TOI_THIEU : 0,
    });
  }
  return out;
}

/**
 * PHOI-HOP-V2 (chủ SP 11/11: "TVV… báo với gia đình, sắp xếp buổi họp và báo lại kết quả, như phần ý thức") — TRONG tx, sau mọi lần đổi trạng thái một
 * hành động Meeting CX: chuyển sang Xong → có việc TVV (sinh mới, hạn = hôm nay + 4 như Trao đổi với PH; việc hệ thống đóng khi "Đưa lại" thì mở lại); không còn xác nhận
 * (Hoàn tác / Đưa lại / Bỏ) → việc TVV còn mở thành "Đã bỏ" lý do hệ thống (không xoá dòng), đã xong giữ kết quả. Chạy lặp không đổi gì.
 */
/** N91: Meeting CX/GĐCN chưa bỏ của lượt → hai phần mở (chạy lặp không đổi — khoá duy nhất phần). */
export function moPhanMeetingLuot(attemptId: number): void {
  for (const x of db().prepare(`SELECT id, student_id FROM sos_coordination_actions WHERE attempt_id = ? AND status != 'removed' AND kind IN ('cx_meeting_student', 'cx_meeting_family')`)
    .all(attemptId) as { id: number; student_id: number }[]) moPhanMeeting(x.id, x.student_id, null);
}

/**
 * Tuyến quá hạn PR-B (spec 02/12 5.2, rà #2505 (4)): Meeting CX/GĐCN — dòng phối hợp là KHUNG, đi theo hai phần Meeting (TRONG tx của phần Meeting):
 *  · Kết quả meeting XONG → dòng xong (ngày họp, nội dung = kết quả; việc TVV sau Meeting đồng bộ như lúc GVCN xác nhận) · SỬA kết quả → ngày / nội dung / mốc đổi theo;
 *  · Hoàn tác Kết quả → dòng xong SAU lần xong đó về chờ · KHÔI PHỤC họp đã huỷ (dữ liệu cũ, `system_huy_hop`) → dòng về chờ.
 */
export function dongBoPhoiHopTheoKetQuaMeeting(actionId: number, suKien: 'xong' | 'sua' | 'mo_lai' | 'khoi_phuc',
  o: { ngay?: string | null; ketQua?: string | null; boi: number | null; tu?: string | null }): void {
  const r = loadAction(actionId);
  if (!laMeetingCx(r.kind)) return;
  const luc = nowIso();
  if (suKien === 'xong' && r.status === 'pending') {
    db().prepare(`UPDATE sos_coordination_actions SET status = 'done', performed_on = ?, performed_by = ?, performer_name = NULL, note = ?, updated_at = ? WHERE id = ? AND status = 'pending'`)
      .run(o.ngay?.slice(0, 10) || demoToday(), o.boi, o.ketQua ?? null, luc, actionId);
    dongBoViecTvv(actionId, 'pending');
  } else if (suKien === 'sua' && r.status === 'done') {
    db().prepare(`UPDATE sos_coordination_actions SET performed_on = COALESCE(?, performed_on), note = ?, updated_at = ? WHERE id = ? AND status = 'done'`)
      .run(o.ngay?.slice(0, 10) || null, o.ketQua ?? null, luc, actionId);
  } else if (suKien === 'mo_lai' && r.status === 'done' && o.tu && (r.updated_at ?? '') >= o.tu) {
    db().prepare(`UPDATE sos_coordination_actions SET status = 'pending', performed_on = NULL, performed_by = NULL, note = NULL, updated_at = ? WHERE id = ? AND status = 'done'`)
      .run(luc, actionId);
    dongBoViecTvv(actionId, 'done');
  } else if (suKien === 'khoi_phuc' && r.status === 'removed' && r.remove_reason_code === 'system_huy_hop') {
    db().prepare(`UPDATE sos_coordination_actions SET status = 'pending', remove_reason_code = NULL, remove_reason_text = NULL, removed_by = NULL, removed_at = NULL, updated_at = ?,
        created_at = MAX(created_at, ?) WHERE id = ? AND status = 'removed'`).run(luc, nowNghiepVu(), actionId);   // A3: khôi phục — hạn không lùi về mốc cũ
  }
}

const viecTvvCua = (phoiHopId: number) => db().prepare('SELECT id, trang_thai, bo_ly_do FROM viec_bao_ph WHERE phoi_hop_id = ?').get(phoiHopId) as { id: number; trang_thai: string; bo_ly_do: string | null } | undefined;
/**
 * N273 c4 (chủ SP 18/12, tuyến không tuần tự — thay "việc TVV sinh khi GVCN xác nhận / Meeting xong"): TRONG tx, sau mọi lần một dòng phối hợp sinh / đổi trạng thái.
 * Dòng còn hiệu lực (chờ hoặc xong) → việc TVV của bước TVV (cấu hình `buocTvv`) có ngay + hai phần Meeting; dòng bị bỏ → phần chưa xong và việc TVV còn mở "Đã bỏ" (hệ thống),
 * khôi phục → mở lại. Việc đã xong giữ kết quả. Chạy lặp không đổi gì. `truoc` = trạng thái trước (null = dòng vừa sinh).
 */
export function dongBoViecTvv(id: number, truoc: string | null): void {
  const r = loadAction(id);
  if (laViecTvvBaoPh(r.kind)) return;
  const v = viecTvvCua(id);
  if (r.status === 'removed') {
    dongPhanMeeting(id);
    /* Rà PTA (5): không xoá dòng (id có thể bị dùng lại; chuông / bản ghi đảo còn trỏ id) — việc còn mở → "Đã bỏ" lý do hệ thống; việc đã xong / người dùng đã bỏ giữ nguyên. */
    if (v?.trang_thai === 'mo') db().prepare(`UPDATE viec_bao_ph SET trang_thai = 'bo', bo_ly_do = ?, bo_luc = ? WHERE id = ?`).run(LY_DO_MEETING_MO_LAI, nowIso(), v.id);
    return;
  }
  if (truoc === r.status) return;   // Rà PTA (4): "Sửa" việc đã xong (ngày, chữ) không sinh lại việc TVV / chuông
  /* CAU-HINH-CASE-SOS: bước TVV theo bản chụp của dòng (`pb_moc`); không có bước TVV → không sinh việc.
     BAOPH-0 C8 (chủ SP 26/11): lượt đã có Trao đổi gia đình (việc TVV báo PH, nói luôn việc họp) → Meeting KHÔNG sinh việc Trao đổi với PH thứ hai — còn hai phần Meeting.
     Đợt 61: bỏ Trao đổi gia đình (chờ duyệt hoặc đã bỏ) cũng là quyết định không gọi PH ở lượt này: Meeting không sinh thay (N524 ③). */
  const buoc = laMeetingCx(r.kind) && db().prepare(`SELECT 1 FROM sos_coordination_actions g WHERE g.attempt_id = ? AND ${CO_BUOC_PH_SQL}`).get(r.attempt_id)
    ? null : buocTvvViec(r);
  const hanTvv = () => hanBaoPh(demoToday(), 'meeting');
  let bp: number | null = buoc ? v?.id ?? null : null;
  if (buoc && !v) {
    bp = Number(db().prepare(`INSERT INTO viec_bao_ph (measure_id, phoi_hop_id, student_id, nhan, han, trang_thai, tao_luc) VALUES (NULL, ?, ?, ?, ?, 'mo', ?)`)
      .run(id, r.student_id, tenViec(r.kind, r.pb_moc ?? null), hanTvv(), nowIso()).lastInsertRowid);
    chotLeadBaoPh([bp]);   // VAI-0 (N76b)
    theoDoiVaiBaoPh({ studentIds: [r.student_id] });   // N279 ③
  } else if (buoc && v && v.trang_thai === 'bo' && v.bo_ly_do === LY_DO_MEETING_MO_LAI) {
    /* (10) mở lại = hạn mới từ hôm nay, bỏ hạn người dùng chọn của lần trước. */
    db().prepare(`UPDATE viec_bao_ph SET trang_thai = 'mo', bo_ly_do = NULL, bo_ly_do_chu = NULL, bo_boi = NULL, bo_luc = NULL, han = ?, han_chon = NULL WHERE id = ?`).run(hanTvv(), v.id);
  }
  /* GV-1 (N58, B2) · N273 c4: Meeting CX / GĐCN = Xếp lịch họp (BPXL) + Kết quả meeting (CX) + Trao đổi với PH của TVV (khi cấu hình có bước TVV) — sinh cùng lúc. */
  /* Lúc sinh / hồi dòng / sang Xong (chạy lặp không đổi); Đưa lại (Xong → Cần xử lý) giữ nguyên phần Meeting (N91). */
  if (laMeetingCx(r.kind) && (truoc === null || truoc === 'removed' || r.status === 'done')) moPhanMeeting(id, r.student_id, bp);
}

/** Kỹ năng có tín hiệu Case của từng lượt. */
function kyNangTinHieu(ids: readonly number[]): Map<number, string[]> {
  const kyNang = new Map<number, string[]>();
  for (let i = 0; i < ids.length; i += 400) {
    const lo = ids.slice(i, i + 400); const q = lo.map(() => '?').join(',');
    for (const r of db().prepare(`SELECT attempt_id, skill FROM case_signals WHERE attempt_id IN (${q}) AND status != 'withdrawn' AND skill IS NOT NULL
        ORDER BY id`).all(...lo) as any[]) {
      const ds = kyNang.get(r.attempt_id) ?? [];
      if (!ds.includes(r.skill)) ds.push(r.skill);
      kyNang.set(r.attempt_id, ds);
    }
  }
  return kyNang;
}
/** PR-LT2a (N3): nguyên nhân (Mô tả Xác nhận Case) của các em lớp thường — MỘT câu cho cả tập, khớp (học viên, môn). */
function nguyenNhanCase(p: Principal, luot: ReadonlyMap<number, any>): Map<string, string> {
  /* RA-2511 (PTA rà #2176, N63 ⑤): BPXL xem Phối hợp của em nhưng KHÔNG xem nội dung Case — bỏ nguyên nhân (Mô tả Case) khi người xem chỉ có vai BPXL ở em đó. */
  const emThuong = [...new Set([...luot.values()].filter((a) => (a.kind ?? 'mock') !== 'mock').map((a) => a.student_id as number))]
    .filter((sid) => can(boVaiBpxl(p), PERMISSIONS.STUDENT_VIEW, { studentId: sid }));
  const nguyenNhan = new Map<string, string>();
  for (let i = 0; i < emThuong.length; i += 400) {
    const lo = emThuong.slice(i, i + 400);
    for (const r of db().prepare(`SELECT sc.student_id, sc.topic, sc.summary FROM sos_cases sc
        WHERE sc.student_id IN (${lo.map(() => '?').join(',')}) AND sc.origin_kind = 'mock' AND sc.summary IS NOT NULL
          AND EXISTS (SELECT 1 FROM case_issues ci WHERE ci.case_id = sc.id AND ci.role = 'primary') ORDER BY sc.id`).all(...lo) as any[]) {
      nguyenNhan.set(`${r.student_id}:${r.topic}`, r.summary);
    }
  }
  return nguyenNhan;
}

/** Dựng các "lượt" (một lượt = một SOS Event) từ một tập việc phối hợp đã lọc quyền. */
function turnsOf(p: Principal, rows: any[], chiTiet?: Map<number, ChiTietThuong>, kqMock?: Map<number, { a: any; r: AttemptResult; diem: any[] }>): CoordinationTurn[] {
  if (!rows.length) return [];
  const attachments = countAttachments('sos_coordination_action', rows.map((r) => r.id));
  napTruocPhamVi([...new Set(rows.map((r) => r.student_id as number))]);   // `canManageDiscipline` từng em đọc bộ nhớ, không N+1
  const meetingIds = rows.filter((r) => (laMeetingCx(r.kind) && r.status === 'done') || laViecTvvBaoPh(r.kind)).map((r) => r.id as number);   // BAOPH-0: + việc TVV của nguồn
  const tvv = tvvCuaHanhDong(p, meetingIds);   // sau nạp phạm vi: quyền ghi không thêm câu
  const lucToi = lucHanCuaToi(p, rows);   // N83 (PR-B): việc quá hạn của tôi lúc hạn — 0 câu khi không việc nào quá hạn
  const phanMt = phanMeetingCuaHanhDong(meetingIds);   // NHẸ HƠN PR-6: +1 câu khi có Meeting đã xác nhận
  const deNghi = deNghiBoCua(rows.filter(coTheDeNghi).map((r) => r.id));   // N170: +1 câu khi có việc hệ thống sinh còn mở (rà #2779 P3-3: không việc TVV)
  const byAttempt = new Map<number, any[]>();
  for (const r of rows) byAttempt.set(r.attempt_id, [...(byAttempt.get(r.attempt_id) ?? []), r]);
  const out: CoordinationTurn[] = [];
  /* PR-SOS: đọc theo TẬP (lượt, kỹ năng tín hiệu, điểm) — trước đây mỗi lượt 2 câu + `resultOf` tự hỏi điểm (N+1 theo số SOS Event). */
  const ids = [...byAttempt.keys()];
  const luot = docLuotTheoId(ids);
  const kyNang = kyNangTinHieu(ids);
  const bundle = loadBundle(ids);
  const nguyenNhan = nguyenNhanCase(p, luot);
  const chuongTrinh = allProgrammes();
  const nguongKhac = nguongDatKhacMacDinh();
  const boBaoPh = monBoKhoiBaoPh(ids.filter((x) => (luot.get(x)?.kind ?? 'mock') !== 'mock'));
  for (const [attemptId, list] of byAttempt) {
    const a = luot.get(attemptId);
    if (!a || a.status === 'cancelled') continue;     // lượt đã huỷ không còn là SOS Event (khớp với chỉ số)
    const laMock = (a.kind ?? 'mock') === 'mock';
    let skills = kyNang.get(attemptId) ?? [];
    let sosLevel: number | null = null, ketQua: CoordinationTurn['ketQua'] = null;
    let noiDungCua: ((daLamNgay: string | null) => string[]) | null = null;
    let the: TheSosLuot;
    if (laMock) {
      const res = resultOf(a, bundle.scores.get(a.id) ?? [], bundle.skips.get(a.id) ?? [], bundle.skillRows.get(a.id) ?? []);
      sosLevel = res.sosLevel; the = theSosTuKetQua(a, { ft: res }, bundle.skillRows.get(a.id));
      kqMock?.set(attemptId, { a, r: res, diem: bundle.scores.get(a.id) ?? [] });   // Đợt 6: Mô tả Mock của `moTaBaoPhLo` dùng lại, 0 câu thêm
    } else {
      /* Lớp thường: KHÔNG có mức SOS — chữ kết quả qua `nhanKetQuaThuong`, đọc từ điểm đã nạp (không SQL, không `resultOf` FT). */
      const r = evaluateRegular(boMonTheoLuot(chuongTrinh.get(a.programme_code)?.skills ?? [], daGhiLuot(bundle.skillRows.get(a.id), bundle.scores.get(a.id)), a.bo_mon), bundle.scores.get(a.id) ?? [], a.programme_code, nguongDatLop(a.class_id, a.programme_code, nguongKhac), a.created_at, bundle.skillRows.get(a.id));
      skills = r.skills.filter((x) => x.outcome === 'fail').map((x) => x.skill);
      the = theSosTuKetQua(a, { thuong: r, truot: skills });
      const kq = ketQua = nhanKetQuaThuong({
        kind: a.kind, ct: a.programme_code ?? null, scored: r.scored, required: r.required, failedSkills: skills, tyLeTong: r.tyLeTong,
        khongChiaMon: khongChiaMon(a.programme_code, r.skills.map((x) => x.skill)), nguong: r.passThreshold,
      });
      /* R5-4: Trao đổi với PH theo CASE — môn đã "Không cần theo dõi" / rút vì sửa điểm không nằm trong "môn khó khăn". Việc đã làm: chỉ môn đóng trước ngày làm. */
      const truot = skills;
      chiTiet?.set(attemptId, { a, r, truot, bo: boBaoPh.get(attemptId), nguyenNhan, diem: bundle.scores.get(a.id) ?? [] });   // N171: mô tả có cấu trúc (`moTaBaoPhLo`), 0 câu thêm
      noiDungCua = (daLamNgay) => { const tinh = monTinhBaoPh(truot, boBaoPh.get(attemptId), daLamNgay); return noiDungBaoPh({
        ketQua: [kq.chinh, kq.phu && `Không đạt: ${tenNhomMon(a.programme_code, skills)}`].filter(Boolean).join(' · '),   // N156: môn nối dấu phẩy như dòng Kỹ năng (tenNhomMon)
        monTruot: tinh.map((s) => tenMonNgan(a.programme_code, s)),
        nguyenNhan: tinh.map((s) => nguyenNhan.get(`${a.student_id}:${s}`) ?? '').filter(Boolean),
        boTro: tinh[0] ? moTaBoTro(a.programme_code, tinh[0]) : 'chưa có PA bổ trợ',
      }) as string[]; };
    }
    const quanLy = canManageDiscipline(p, a.student_id);
    const xemYt = quanLy || xemYThucHv(p, a.student_id);   // LOI-4: ghi chú GVCN gửi Meeting — ai xem được Ý thức em thì xem (cùng panel Meeting / Tuyến)
    let hl: boolean | null = null;   // một câu khi có việc giao cho người xem
    const duocGiao = () => (hl ??= conLam(p.userId));
    const kinLyDo = chiQuaBpxl(p, a.student_id);   // Đợt 42a: BPXL thấy việc đã bỏ / chờ duyệt bỏ, không nhận lý do (như `xuat` ở tuyen.ts)
    out.push({
      attemptId, attemptNo: a.attempt_no, studentId: a.student_id, studentName: a.full_name, studentCode: a.student_code,
      classId: a.class_id ?? null, classCode: a.class_code ?? null,
      sosLevel, nhanDot: laMock ? null : tenBaiLop(a.class_id, a.kind, a.attempt_no) ?? nhanDot(a.kind, a.attempt_no), ketQua,
      the,
      skills, skillLabels: skills.map((s) => tenMon(a.programme_code, s)), kyNangNgan: skills.map((s) => tenMonNgan(a.programme_code, s)),
      summary: tomTatLuot(list),
      actions: list.filter((r) => !laChonBuoc(r.kind)).map((r) => {
        /* GV-2 (N58): cờ theo TỪNG việc — người được giao (còn hiệu lực) làm đúng việc của mình, không thấy nút việc khác của lượt. */
        const x = { ...shapeAction(r, attachments), ...(laMeetingCx(r.kind) && !xemYt ? { note: null } : {}), tvv: tvv.get(r.id) ?? null, meeting: phanMt.get(r.id) ?? null, lamDuoc: !laViecTvvBaoPh(r.kind) && (quanLy || (r.phu_trach_id === p.userId && duocGiao()) || lucToi.has(r.id)),
          deNghiBo: deNghi.get(r.id) ?? null, boThang: boThang(p, r) };
        if (kinLyDo) Object.assign(x, { removeReasonLabel: null, removeReasonText: null }, x.deNghiBo && { deNghiBo: { ...x.deNghiBo, lyDo: null } });
        if (r.kind !== 'bao_ph_tvv' || !noiDungCua) return x;
        /* PR-PHH: việc đã xong → bản chụp lúc xác nhận; dòng cũ (chưa có bản chụp) → nội dung hiện tại + cờ. */
        const luu = r.status === 'done' ? docBanChup(r.noi_dung_luc_bao) : null;
        return { ...x, noiDung: luu ?? noiDungCua(r.status === 'done' ? r.performed_on ?? null : null), noiDungLaHienTai: r.status === 'done' && !luu };
      }),
      canAct: quanLy,   // việc của lượt (thêm việc, xác nhận lô): người quản lý Ý thức; người được giao dùng `lamDuoc` của từng việc
    });
  }
  return out;
}

/**
 * Sub-tab `Phối hợp SOS` của HỒ SƠ LỚP (§7.2): các lượt của học viên ĐANG học lớp này; lớp đã kết thúc (N71, N550): các lượt thi ở lớp, của mọi HV từng học. Mặc định chỉ lượt CHƯA hoàn thành; `includeDone` hiện cả lượt đã xong.
 * `pendingCount` là số lượt chưa hoàn thành — con số trên nút sub-tab, không phụ thuộc `includeDone`.
 */
export function coordinationOfClass(p: Principal, classId: number, opts: { includeDone?: boolean } = {}) {
  const cls = db().prepare('SELECT id, status FROM classes WHERE id = ?').get(classId) as any;
  if (!cls) throw notFound('Không tìm thấy lớp');
  requireViewClass(p, classId);
  const rows = db()
    .prepare(cls.status === 'finished' ? `SELECT x.* FROM sos_coordination_actions x JOIN assessment_attempts a ON a.id = x.attempt_id AND a.class_id = ? ORDER BY x.attempt_id, x.id`
      : `SELECT x.* FROM sos_coordination_actions x
         JOIN enrollments e ON e.student_id = x.student_id AND e.class_id = ? AND e.status = 'active' JOIN students sl ON sl.id = x.student_id AND sl.archived_at IS NULL
        ORDER BY x.attempt_id, x.id`,
    )
    .all(classId) as any[];
  const all = turnsOf(p, rows).sort((a, b) => soTenViet(a.studentName, b.studentName) || a.attemptNo - b.attemptNo);
  const pending = all.filter((t) => !t.summary.complete);
  return { classId, rows: opts.includeDone ? all : pending, pendingCount: pending.length };
}

/**
 * MỘT DÒNG TRONG VIỆC CẦN LÀM CỦA GVCN (đặc tả §7 mục "Việc cần làm", PR-K): mỗi lớp mình chủ nhiệm mà còn lượt Phối hợp SOS
 * chưa hoàn thành. Cùng tinh thần P10 — không có hạn, không tô như quá hạn. Cùng luật "lượt chưa xong" với `coordinationOfClass`
 * (`coordinationSummary`) nên số ở đây khớp sub-tab `Phối hợp SOS` của chính lớp đó — phép kiểm sosV3 PR-K và VAI-a (6c) so hai đường.
 */
export function myCoordinationLines(p: Principal) {
  const today = demoToday();
  return dongPhoiHopLop([...new Set(p.assignments
    .filter((a) => a.isCore && a.effectiveFrom <= today && (!a.effectiveTo || a.effectiveTo >= today))
    .map((a) => a.classId))]);
}

/** OV-11c (CV-8): cùng dòng Phối hợp SOS cho một tập lớp bất kỳ — "Của GV" của Quản lý dựng dòng của mọi GVCN trong phạm vi, cùng luật đếm. */
export function dongPhoiHopLop(classIds: number[]) {
  /* OV-12h: `han` = hạn sớm nhất của việc meeting CX còn Cần xử lý trong các lượt chưa xong của lớp (null = không có việc có hạn). */
  const lines: Array<{ classId: number; className: string; pendingCount: number; text: string; han: string | null; sos: TheSosEm[] }> = [];
  if (!classIds.length) return lines;
  /* MỘT lượt đọc cho MỌI lớp mình chủ nhiệm (số câu không tăng theo số lớp — PR-LT2a thêm hai lớp demo làm lộ N+1 theo lớp), rồi chia lại theo lớp em đang học.
     Cùng luật đếm với `coordinationOfClass`: lượt chưa hoàn thành. Lớp mình chủ nhiệm nên không cần `requireViewClass`. */
  const conn = db();
  const ph = DS_JSON, json = JSON.stringify(classIds);   // S5: một tham số JSON
  /*
   * PR-VAI-a (K5-10): dòng này nay là VIỆC trong `/my-work` (gọi mỗi lần mở Tổng quan/Công việc) — không dựng cả lượt (`turnsOf`, ~10 câu)
   * chỉ để biết lượt nào chưa xong. CÙNG luật của `turnsOf`: lượt = (lượt Test, các việc của nó), xong theo `coordinationSummary` trên trạng
   * thái các việc, lượt đã huỷ không còn là SOS Event — một câu.
   */
  const rows = conn.prepare(
    `SELECT x.attempt_id, x.status, x.kind, x.created_at, x.han_chon, ${CHON_DA_MO('x')} AS da_mo, e.class_id AS lop_dang_hoc FROM sos_coordination_actions x
       JOIN enrollments e ON e.student_id = x.student_id AND e.class_id IN (${ph}) AND e.status = 'active' JOIN students sl ON sl.id = x.student_id AND sl.archived_at IS NULL
       JOIN assessment_attempts a ON a.id = x.attempt_id AND a.status != 'cancelled'
                                 AND COALESCE(a.kind, 'mock') = 'mock'   -- PR-S6F-a Q11: chỉ lượt Mock FT; lớp thường có việc phoi_hop riêng
      ORDER BY x.attempt_id, x.id`,
  ).all(json) as any[];
  const luot = new Map<number, { lop: number; viec: { kind: string; status: string }[]; han: string[] }>();
  for (const r of rows) {
    if (r.status === 'pending' && laViecTvvBaoPh(r.kind)) continue;   // BAOPH-0: việc TVV — không còn là việc GVCN cần xử lý
    const l = luot.get(r.attempt_id) ?? luot.set(r.attempt_id, { lop: r.lop_dang_hoc, viec: [], han: [] }).get(r.attempt_id)!;
    l.viec.push(r);
    const h = r.status === 'pending' && !r.da_mo ? hanPhoiHop(r.kind, r.created_at, r.han_chon, r.pb_moc ?? null) : null;
    if (h) l.han.push(h);
  }
  const dem = new Map<number, number>();
  const hanLop = new Map<number, string>();
  const chuaXong = new Map<number, number[]>();   // lớp → mã lượt chưa xong (cho thẻ kết quả)
  for (const [attemptId, l] of luot) {
    if (tomTatLuot(l.viec).complete) continue;
    chuaXong.set(l.lop, [...(chuaXong.get(l.lop) ?? []), attemptId]);
    dem.set(l.lop, (dem.get(l.lop) ?? 0) + 1);
    for (const h of l.han) if (!hanLop.has(l.lop) || h < hanLop.get(l.lop)!) hanLop.set(l.lop, h);
  }
  const lop = lopDayDu();
  /* PHOI-HOP-SOS-INFO: thẻ kết quả của tối đa THE_SOS_TOI_DA lượt mới nhất mỗi lớp — MỘT lô (lượt + điểm) cho cả tập lớp, không theo lớp / em. ponytail: lượt mới nhất, không xếp theo mức SOS. */
  const chon = new Map<number, number[]>();
  for (const [classId, ds] of chuaXong) if (lop.has(classId)) chon.set(classId, ds.sort((x, y) => y - x).slice(0, THE_SOS_TOI_DA));
  const the = theSosCuaLuot([...chon.values()].flat());
  for (const classId of classIds) {
    const pendingCount = dem.get(classId) ?? 0;
    if (pendingCount > 0 && lop.has(classId)) {
      const code = lop.get(classId).code as string;
      lines.push({ classId, className: code, pendingCount, text: `Lớp ${code} — ${pendingCount} lượt Phối hợp SOS cần xử lý`, han: hanLop.get(classId) ?? null,
        sos: (chon.get(classId) ?? []).map((id) => the.get(id)).filter((x): x is TheSosEm => !!x).sort((x, y) => soTenViet(x.studentName, y.studentName) || x.attemptId - y.attemptId) });
    }
  }
  return lines;
}

/**
 * PHOI-HOP-V2 (chủ SP 11/11, mockup #1368 K1): Công việc của GVCN — MỘT dòng mỗi (lớp × việc) ("GVCN meeting với HV · 4 em"), không còn một dòng / lớp
 * kèm thẻ điểm. Một câu cho cả tập lớp: việc CÒN Cần xử lý (chỉ mục `idx_sca_cho`) của lượt Mock chưa huỷ, em đang học lớp; tên em đọc cùng câu.
 * Việc "Khác" tách theo tên GVCN đặt. `han` = hạn sớm nhất (chỉ Meeting CX có hạn). Ít câu hơn `dongPhoiHopLop` (không còn lô điểm thẻ SOS).
 */
export type DongPhoiHopViec = { classId: number; className: string; kind: string; ten: string; khoa: string;
  /** YT-3 (N91): `viec` = từng việc (hàng `sos_coordination_actions`) của em, dạng dòng `dongViecGiao` loai 'phoi_hop' — Công việc dựng việc con "phoi_hop_viec:{id}" (0 câu thêm). */
  em: { id: number; ten: string; han?: string | null; viec: any[];
    /** N83 (PTA 03/12): em đã CHUYỂN khỏi lớp này (`o.cuTu`) — việc chỉ thuộc người giữ lúc hạn (`nguoiGiuPhoiHop`), không về người giữ lớp. */ cu?: boolean;
    /** N219 A3: ngày em rời lớp CỦA LƯỢT (+ chi nhánh lớp đó) — việc chưa tới hạn vẫn ở người lớp đó lúc rời (`nguoiGiuGoc`). */ roi?: string | null; cnGoc?: number | null }[]; han: string | null };   // em.han: hạn sớm nhất của em (N83 — tách theo người lúc hạn)
/** `emId`: chỉ việc của một em (thanh "Việc cần làm" hồ sơ HV — P1-04, cùng hàm, cùng khoá với Công việc). */
/** GV-1 (N58): `giao` (tuỳ chọn) nhận dòng ĐÃ GIAO (rời dòng của GVCN) — "Tất cả" / hồ sơ HV dựng việc đứng tên người được giao (`dongViecGiao`), cùng câu. */
/**
 * `o.cuTu` (N83, PTA 03/12): thêm việc của em đã CHUYỂN khỏi các lớp này từ ngày đó (enrollment `transferred`, không còn học lớp nào trong danh sách) — đánh `em.cu`;
 * người giữ chỉ là GVCN lúc hạn (`nguoiGiuPhoiHop`). Không truyền → như cũ (em đang học).
 */
export function dongPhoiHopTheoViec(classIds: number[], emId?: number, giao?: any[], o: { cuTu?: string } = {}): DongPhoiHopViec[] {
  if (!classIds.length) return [];
  const cuTu = o.cuTu ?? null;
  const rows = db().prepare(
    `SELECT x.id, x.attempt_id, a.attempt_no, x.kind, x.custom_name, x.created_at, x.han_chon, x.pb_moc, x.phu_trach_id, x.giao_boi, gu.full_name AS giao_ten, x.student_id, s.full_name, e.class_id, e.status != 'active' AS cu,
            CASE WHEN x.kind != '${KIND_CHON_BUOC}' THEN ${NGAY_ROI_LOP_SQL('x.student_id', 'a.class_id')} END AS roi, (SELECT c_g.branch_id FROM classes c_g WHERE c_g.id = a.class_id) AS cn_goc   -- N219 A3: HV rời lớp của lượt
       FROM sos_coordination_actions x
       JOIN enrollments e ON e.student_id = x.student_id AND e.class_id IN (${DS_JSON}) AND (e.status = 'active' OR (? IS NOT NULL AND e.status IN ('transferred', 'completed') AND e.ended_at >= ?
         AND NOT EXISTS (SELECT 1 FROM enrollments e2 WHERE e2.student_id = x.student_id AND e2.class_id IN (${DS_JSON}) AND e2.status = 'active')))
       JOIN assessment_attempts a ON a.id = x.attempt_id AND a.status != 'cancelled' AND COALESCE(a.kind, 'mock') = 'mock' AND NOT ${LUOT_SAU_THI_SQL('a')}   -- N46
       JOIN students s ON s.id = x.student_id LEFT JOIN users gu ON gu.id = x.giao_boi
      WHERE x.status = 'pending' AND x.kind NOT IN (SELECT value FROM json_each(?)) AND NOT ${CHON_DA_MO('x')}${emId ? ' AND x.student_id = ?' : ''} ORDER BY s.full_name, x.id, e.id DESC`,   // BAOPH-0: việc TVV ở viec_bao_ph
  ).all(JSON.stringify(classIds), cuTu, cuTu, JSON.stringify(classIds), JSON.stringify(KHONG_VIEC_GVCN_SOS), ...(emId ? [emId] : [])) as any[];   // PR-B: Meeting CX/GĐCN không còn dòng "Xác nhận" của GVCN
  const lop = lopDayDu();
  const theoKhoa = new Map<string, DongPhoiHopViec>();
  const daCo = new Set<number>();   // em chuyển qua hai lớp cũ trong danh sách: một việc một dòng (enrollment mới nhất)
  for (const r of rows) {
    if (!lop.has(r.class_id) || daCo.has(r.id)) continue;
    daCo.add(r.id);
    if (r.phu_trach_id != null) {   // GV-1 (N58): việc đã giao rời dòng của GVCN — người được giao thấy riêng; "Tất cả" / hồ sơ HV đứng tên người đó
      giao?.push({ loai: 'phoi_hop', id: r.id, student_id: r.student_id, full_name: r.full_name, class_id: r.class_id, class_code: lop.get(r.class_id).code, kind: r.kind, ten: r.custom_name,
        tao: r.created_at, han_chon: r.han_chon, pb: r.pb_moc, ph_id: r.attempt_id, so_lan: r.attempt_no, phu_trach_id: r.phu_trach_id, giao_boi: r.giao_boi, giao_ten: r.giao_ten });
      continue;
    }
    const ten = r.kind === 'other' && r.custom_name ? r.custom_name : tenViec(r.kind, r.pb_moc ?? null);
    const khoa = r.kind === 'other' ? `other:${encodeURIComponent(r.custom_name ?? '')}` : r.kind;
    const k = `${r.class_id}|${khoa}`;
    const d = theoKhoa.get(k) ?? theoKhoa.set(k, { classId: r.class_id, className: lop.get(r.class_id).code, kind: r.kind, ten, khoa, em: [], han: null }).get(k)!;
    const h = hanPhoiHop(r.kind, r.created_at, r.han_chon, r.pb_moc ?? null);
    const e = d.em.find((x) => x.id === r.student_id) ?? (d.em.push({ id: r.student_id, ten: r.full_name, han: null, viec: [], ...(r.cu ? { cu: true } : {}), ...(r.roi ? { roi: r.roi, cnGoc: r.cn_goc ?? null } : {}) }), d.em.at(-1)!);
    e.viec.push({ loai: 'phoi_hop', id: r.id, student_id: r.student_id, full_name: r.full_name, class_id: r.class_id, class_code: d.className, kind: r.kind, ten: r.custom_name,
      tao: r.created_at, han_chon: r.han_chon, pb: r.pb_moc, ph_id: r.attempt_id, so_lan: r.attempt_no, phu_trach_id: null, giao_boi: null, giao_ten: null });
    if (h && (!e.han || h < e.han)) e.han = h;
    if (h && (!d.han || h < d.han)) d.han = h;
  }
  /* Thứ tự việc trong lớp: có hạn trước (Meeting CX), rồi theo thứ tự bảng §5.3. */
  const thu = (k: string) => { const i = (COORDINATION_KINDS as readonly string[]).indexOf(k); return i < 0 ? 99 : i; };
  return [...theoKhoa.values()].sort((a, b) => a.classId - b.classId || Number(!a.han) - Number(!b.han) || thu(b.kind) - thu(a.kind));
}

/**
 * N83 (PTA 03/12) — NGƯỜI GIỮ việc con Phối hợp của GVCN, MỘT hàm cho Công việc và hồ sơ HV: em có việc QUÁ HẠN → GVCN lớp em học LÚC HẠN (`nguoiLucHan`, một câu chỉ
 * khi có việc quá hạn); còn lại → người giữ lớp (`chuLop`); em đã chuyển khỏi lớp (`em.cu`) không quá hạn → null (không ai ở lớp cũ giữ).
 */
export function nguoiGiuPhoiHop<U>(dong: readonly DongPhoiHopViec[], today: string) {
  /* N219 A3: + em đã rời lớp (`cu`) trước hạn / việc không hạn → người lớp cũ lúc rời; mất vai → Head chi nhánh lớp cũ (`nguoiGiuGoc`). */
  const luc = nguoiGiuGoc(dong.flatMap((l) => l.em.map((e) => ({ k: `${l.classId}|${l.khoa}|${e.id}`, sid: e.id, han: e.han ?? null, roi: e.roi ?? null,
    cnGoc: e.cnGoc ?? null }))), today);
  return (l: DongPhoiHopViec, e: DongPhoiHopViec['em'][number], chuLop: U): number | U | null => luc.get(`${l.classId}|${l.khoa}|${e.id}`) ?? (e.cu ? null : chuLop);
}

/** Sub-tab `Phối hợp SOS` của HỒ SƠ HỌC VIÊN (§7.3): mọi lượt của em, mới nhất trước. */
export function coordinationOfStudent(p: Principal, studentId: number) {
  const st = db().prepare('SELECT id FROM students WHERE id = ?').get(studentId) as any;
  if (!st) throw notFound('Không tìm thấy học viên');
  const chiViec = !can(p, PERMISSIONS.STUDENT_VIEW, { studentId });
  let rows = db()
    .prepare('SELECT * FROM sos_coordination_actions WHERE student_id = ? ORDER BY attempt_id, id')
    .all(studentId) as any[];
  /* GV-2 (N58, PTA rà quyền #1930 A): người được giao làm ĐÚNG việc của mình — không `student.view` thì chỉ nhận lượt + hành động giao cho mình, còn mở,
     lượt chưa huỷ (không mức SOS các lượt khác, không việc / ghi chú / nội dung Trao đổi với PH của việc khác). Không việc nào như vậy (hoặc hết hiệu lực) → 403 như cũ. */
  if (chiViec) {
    const huy = new Set((db().prepare(`SELECT id FROM assessment_attempts WHERE student_id = ? AND status = 'cancelled'`).all(studentId) as any[]).map((a) => a.id));
    /* YT-3 rà PTA (2), N83: GVCN lớp em LÚC HẠN giữ việc quá hạn (đã chuyển lớp) — cũng chỉ nhận đúng việc đó (`lucHanCuaToi`, 0 câu khi không việc nào quá hạn). */
    const luc = lucHanCuaToi(p, rows);
    const giao = conLam(p.userId);
    rows = rows.filter((r) => luc.has(r.id) || (giao && r.phu_trach_id === p.userId && (r.status === 'pending' || r.status === 'done') && !huy.has(r.attempt_id)));   // N287: làm xong vẫn mở xem được
    if (!rows.length) requireViewStudent(p, studentId);
  }
  const turns = turnsOf(p, rows).sort((a, b) => b.attemptNo - a.attemptNo);
  return { studentId, /** Chỉ thấy việc của mình (không xem được HV / lớp) — web ẩn link hồ sơ lớp. */ chiViec, rows: turns, pendingCount: turns.filter((t) => !t.summary.complete).length, canAct: canManageDiscipline(p, studentId) };
}

// ---------------------------------------------------------------- ghi (P05–P07)

export function loadAction(id: number): any {
  const r = db().prepare('SELECT * FROM sos_coordination_actions WHERE id = ?').get(id) as any;
  if (!r) throw notFound('Không tìm thấy việc phối hợp');
  return r;
}

export function viewOf(id: number, p?: Principal): CoordinationAction {
  const r = loadAction(id);
  const x = shapeAction(r, countAttachments('sos_coordination_action', [id]));
  return p ? { ...x, tvv: tvvCuaHanhDong(p, [id]).get(id) ?? null, deNghiBo: deNghiBoCua(coTheDeNghi(r) ? [id] : []).get(id) ?? null, boThang: boThang(p, r) } : x;
}

/**
 * HAN-BAO-PH (chủ SP 03/11, 17.2): sửa hạn meeting CX / GĐCN đang Cần xử lý — GVCN lớp em + QL (cùng quyền xác nhận). Việc xong / bỏ không sửa
 * (không mở lại); việc không hạn (P10) không có hạn để sửa. Lịch sử chung bảng `viec_han_lan` (loại `phoi_hop`).
 */
export function suaHanPhoiHop(p: Principal, id: number, body: { han?: unknown; hanCu?: unknown; gio?: unknown; gioCu?: unknown }, o: { daKiem?: boolean } = {}): CoordinationAction {
  const r = loadAction(id);
  /* GV-1 (N58): + người được giao, người giao; việc không hạn đặt hạn được (sửa N34 ②). N167: `daKiem` = đường /giao-viec đã kiểm khung quyền tuyến. */
  if (!o.daKiem && !laNguoiGiao(p, r)) requireLam(p, r);   // AU-2111 P0-01: người giao còn hoạt động + còn vai
  chanChon(r);
  const { han, hanCu } = docSuaHan(body);   // PR-27 A8: phạm vi trước thân
  if (r.status !== 'pending' && r.status !== 'done') throw badRequest('Việc đã bỏ — không sửa hạn.');   // chủ SP 09/12 chiều: việc đã xong sửa hạn được
  tx(() => {
    /* ponytail: bỏ hạn của việc không hạn ghi `han_moi` = '' (cột NOT NULL) — đọc lại là "không hạn"; tách cột nếu cần. */
    const cu = hanPhoiHop(r.kind, r.created_at, hanCu, r.pb_moc ?? null), moi = hanPhoiHop(r.kind, r.created_at, han, r.pb_moc ?? null) ?? '';
    const { gioCu, gio } = gioMoiCua('phoi_hop', id, body, cu, han);   // N326
    if (doiHanChon({ loai: 'phoi_hop', bang: 'sos_coordination_actions', id, han, hanCu, cuHieuLuc: cu, moiHieuLuc: moi, boi: p.userId, gio, gioCu })) {
      const aid = writeAudit({ actorUserId: p.userId, action: 'sos_coordination.han', entityType: 'sos_coordination_action', entityId: id, entityLabel: r.kind,
        before: { han: hanKemGio(cu, gioCu), hanChon: hanCu }, after: { han: hanKemGio(moi, gio), hanChon: han } });
      if (r.status === 'pending') baoTheoDoi('phoi_hop', id, p.userId, { suKien: 'han', tieuDe: tieuDeViec(r), chiTiet: moi ? `Hạn mới: ${hanTin(moi, gio)}` : 'Bỏ hạn', khoa: aid, studentId: r.student_id });
    }
  });
  return viewOf(id);
}

/** N165 + N170: Khôi phục Meeting CX/GĐCN sinh sẵn "Đã bỏ" vì thi thật gần (`LY_DO_THI_GAN`) = GVCN thêm tay — hạn tính từ hôm nay, hai phần Meeting
 *  (+ việc TVV nếu có) sinh như lúc lên SOS. TRONG tx của nơi gọi. */
function hoiThiGan(p: Principal, r: any): void {
  if (db().prepare(`UPDATE sos_coordination_actions SET status = 'pending', remove_reason_code = NULL, remove_reason_text = NULL, removed_by = NULL, removed_at = NULL,
      created_at = ?, updated_at = ? WHERE id = ? AND status = 'removed' AND remove_reason_code = ?`).run(nowNghiepVu(), nowIso(), r.id, LY_DO_THI_GAN).changes !== 1) {
    throw conflict('Việc vừa được người khác cập nhật — tải lại.');
  }
  dongBoViecTvv(r.id, 'removed');   // N273 c4: hai phần Meeting + việc TVV
  writeAudit({ actorUserId: p.userId, action: 'sos_coordination.reopen', entityType: 'sos_coordination_action', entityId: r.id, entityLabel: r.kind,
    before: { status: 'removed', removeReason: LY_DO_THI_GAN }, after: { status: 'pending' } });
}

/** P05 — GVCN THÊM một việc bất kỳ trong sáu loại. `Khác` bắt buộc có tên. Khoá (lượt, loại, tên) duy nhất — kể cả việc đã bỏ (không hồi sinh ngầm). */
export function addCoordination(p: Principal, attemptId: number, input: { kind?: string | null; customName?: string | null }): CoordinationAction {
  const a = db().prepare('SELECT * FROM assessment_attempts WHERE id = ?').get(attemptId) as any;
  if (!a) throw notFound('Không tìm thấy lượt Mock Test');
  requireManageDiscipline(p, a.student_id, ACT_MESSAGE);
  if (a.status === 'cancelled') throw badRequest('Lượt Mock Test này đã huỷ — không thêm việc phối hợp được.');
  const dong = cacDong(attemptId);
  if (dong.some((r) => laChonBuoc(r.kind)) && !daChonBuoc(dong)) throw conflict(CHUA_MO);
  const kind = maViecHop(String(input.kind ?? ''));   // N509
  if (!(COORDINATION_KINDS as readonly string[]).includes(kind)) {
    throw loi(400, 'Chọn loại việc: {ds}.', { ds: (gopMaHop(COORDINATION_KINDS) as CoordinationKind[]).map((k) => COORDINATION_KIND_LABEL[k]).join(' · ') });
  }
  const name = capText(input.customName, 100, 'Tên việc');
  if (kind === 'other') {
    const sai = kiemGhiRoKhac(name);
    if (sai) throw loi(400, 'Việc loại "Khác": {loi}.', { loi: sai });
  }
  if (kind !== 'other' && name) throw badRequest('Chỉ việc loại "Khác" mới có tên riêng.');
  if ((a.kind ?? 'mock') !== 'mock' || !(resultOf(a).sosLevel && resultOf(a).sosLevel! >= 1)) {
    throw badRequest('Chỉ lượt Mock Test Fast Track có SOS mới có Phối hợp SOS.');
  }
  if (dong.some((r) => maViecHop(r.kind) === kind && (r.custom_name ?? '') === name)) throw badRequest('Việc này đã có ở lượt này — mở việc đó; đã bỏ thì bấm Khôi phục.');
  const id = tx(() => {
    const info = db()
      .prepare(
        `INSERT INTO sos_coordination_actions (attempt_id, student_id, kind, custom_name, preset, status, created_at)
         VALUES (?,?,?,?, 0, 'pending', ?)`,
      )
      .run(attemptId, a.student_id, kind, name || null, nowNghiepVu());
    const newId = Number(info.lastInsertRowid);
    if (laViecTvvBaoPh(kind)) dongBoViecTvvLuot([attemptId], p.userId);   // BAOPH-0: GVCN thêm Trao đổi gia đình → việc TVV, GVCN theo dõi
    dongBoViecTvv(newId, null);   // N91 · N273 c4: phần Meeting + việc TVV hiện ngay
    goTinTuXongSos({ luot: attemptId });   // N298 ④: thêm bước con → tin tự xong chưa đọc không còn đúng
    writeAudit({
      actorUserId: p.userId, action: 'sos_coordination.add', entityType: 'sos_coordination_action', entityId: newId,
      entityLabel: `MT${a.attempt_no} · ${name || COORDINATION_KIND_LABEL[kind as CoordinationKind]}`, after: { kind, name: name || null },
    });
    return newId;
  });
  return viewOf(id);
}

/**
 * P07 — XÁC NHẬN ĐÃ XONG. Bắt buộc NGÀY THỰC HIỆN (không cho ngày tương lai); ghi chú và tệp tuỳ chọn; không hỏi tiến bộ (đó là chuyện của Case
 * học thuật, không phải của Phối hợp). Người thực hiện mặc định là người xác nhận; ghi `performerName` khi việc do người khác làm (CS, GĐCN…).
 * OV-7a: việc ĐÃ XONG lưu lại được (sửa ngày / ghi chú / người) — cùng form, cùng kiểm; Trao đổi với PH chụp lại nội dung; nhật ký giữ bản trước.
 */
export function confirmCoordination(p: Principal, id: number, input: { performedOn?: string | null; note?: string | null; performerName?: string | null;
  /** L3-web: `updatedAt` của bản panel đã thấy (null = việc chưa từng sửa). Không gửi (web cũ) → chỉ so-và-đổi trong giao dịch như R1. */ updatedAt?: string | null }): CoordinationAction {
  ghiXongPhoiHop(p, id, input);
  return viewOf(id, p);
}
/** Đợt 28b: phần ghi của `confirmCoordination` — nút trạng thái tự trả phần đổi nên không dựng lại màn. */
export function ghiXongPhoiHop(p: Principal, id: number, input: Parameters<typeof confirmCoordination>[2]): void {
  const r = loadAction(id);
  trongBoNho(() => {   // ba lần kiểm hỏi cùng một lớp của HV
    kiemPhamVi(p, r);
    if (laViecTvvBaoPh(r.kind)) throw badRequest(NGUON_TVV);
    requireLam(p, r);
    chanChon(r);
  });
  if (input.updatedAt !== undefined && (input.updatedAt ?? null) !== (r.updated_at ?? null)) throw conflict('Việc vừa được người khác cập nhật — tải lại.');
  /* RKC-3a: việc NGƯỜI DÙNG bỏ xác nhận thẳng được — tự khôi phục (xoá lý do bỏ) rồi ghi xong, cùng giao dịch; nhật ký giữ trạng thái trước.
     R1-L3: việc HỆ THỐNG bỏ (mức SOS đổi, lượt huỷ) theo điểm — không xác nhận tay, như `moLaiCoordination`. */
  if (r.status === 'removed' && !(COORDINATION_USER_REMOVE_REASONS as readonly string[]).includes(r.remove_reason_code) && !laTheoCha(r)) {   // PR-68: khép theo việc chính là xong, không phải "bỏ theo điểm"
    if (r.remove_reason_code === LY_DO_VE_TAM) throw loiVeTam();
    throw badRequest('Việc này do hệ thống bỏ theo điểm — không xác nhận tay được; điểm / lượt về như cũ thì việc tự mở lại.');
  }
  if (!input.performedOn) throw badRequest('Cần chọn ngày thực hiện.');
  if (!isIsoDate(input.performedOn)) throw badRequest('Ngày thực hiện không hợp lệ.');
  if (input.performedOn > demoToday()) throw badRequest('Ngày thực hiện không được ở tương lai.');
  const who = capText(input.performerName, 100, 'Tên người thực hiện');
  const note = capText(input.note, TRAN_CHU_DAI, 'Ghi chú');
  /* PHOI-HOP-V2: Nội dung bắt buộc / tuỳ chọn theo cấu hình mốc SOS (bản gốc: việc GVCN bắt buộc, Meeting CX tuỳ chọn — kết quả buổi họp TVV ghi ở bước TVV). */
  const toiThieu = toiThieuGhiChu(r.kind, r.pb_moc ?? null);   // CAU-HINH-CASE-SOS: theo bản chụp của việc
  if (note.length < toiThieu) {
    throw laMeetingCx(r.kind) ? loi(400, 'Meeting CX/GĐCN với HV (sau Mock): ghi chú nói rõ kết quả meeting, ít nhất {n} ký tự.', { n: toiThieu })
      /* YT-3 rà PTA (7): `thieuNoiDung` — panel việc con chỉ chuyển lỗi NÀY thành "Ghi Kết quả trước khi Hoàn thành" (lỗi 400 khác hiện nguyên văn). */
      : toiThieu <= 1 ? badRequest('Ghi Nội dung: đã làm gì, HV / gia đình phản hồi gì.', { thieuNoiDung: true }) : loi(400, 'Cần ít nhất {n} ký tự để lưu', { n: toiThieu }, { thieuNoiDung: true });
  }
  docKhiMo([mocTuXongSos]);
  tx(() => {
    /* PR-PHH: bản chụp 4 nội dung bằng CHÍNH `turnsOf` đang dùng để hiển thị, tính như sau khi xong (ngày thực hiện) — trước UPDATE, cùng giao dịch. */
    const chup = r.kind === 'bao_ph_tvv'
      ? turnsOf(p, [{ ...r, status: 'done', performed_on: input.performedOn, noi_dung_luc_bao: null }])[0]?.actions[0]?.noiDung ?? null : null;
    /* R1-L3: so-và-đổi với dòng đã đọc — hai người bấm cùng lúc thì người sau 409 (không đè ghi chú, không gửi tin hai lần). */
    const doi = db()
      .prepare(
        `UPDATE sos_coordination_actions SET status = 'done', performed_on = ?, performed_by = ?, performer_name = ?, note = ?, noi_dung_luc_bao = ?,
            remove_reason_code = NULL, remove_reason_text = NULL, removed_by = NULL, removed_at = NULL, updated_at = ? WHERE id = ? AND status = ? AND updated_at IS ?`,
      )
      .run(input.performedOn, who ? null : p.userId, who || null, note || null, chup ? JSON.stringify(chup) : null, nowIso(), id, r.status, r.updated_at ?? null).changes;
    if (doi !== 1) throw conflict('Việc vừa được người khác cập nhật — tải lại.');
    if (r.status !== 'done') docTruocGhi([...docGiuChinhSos(id, r.attempt_id), ...docTheoDoiLo('phoi_hop', [id]), () => dongBoViecTvv(id, r.status), () => viecTvvCua(id)]);
    const aid = writeAudit({
      actorUserId: p.userId, action: 'sos_coordination.confirm', entityType: 'sos_coordination_action', entityId: id,
      entityLabel: `${r.kind}${r.custom_name ? ` · ${r.custom_name}` : ''}`,
      before: r.status === 'done' ? { status: r.status, performedOn: r.performed_on, note: r.note, performerName: r.performer_name } : { status: r.status },
      after: { status: 'done', performedOn: input.performedOn, note: note || null, performerName: who || null, ...(r.kind === 'bao_ph_tvv' ? { noiDungLuu: !!chup } : {}) },
    });
    if (r.status !== 'done') baoTheoDoi('phoi_hop', id, p.userId, { suKien: 'ket_qua', tieuDe: tieuDeViec(r), chiTiet: note || 'Xong', khoa: aid, studentId: r.student_id, ...giuChinhSos(id) });   // GV-1: lần xong đầu, không mỗi lần sửa
    dongBoViecTvv(id, r.status);
  });
}

/**
 * P05+P06 — BỎ một việc `pending` kèm LÝ DO gõ tay ngay tại dòng (N434; mã chọn nhanh cũ vẫn nhận). `system_sos_changed` là lý do của HỆ THỐNG — người dùng không chọn
 * được. Lưu vết vào lịch sử (`audit_logs`). Việc đã bỏ tính khỏi mẫu số `{done}/{chưa bỏ}`.
 */
export function removeCoordination(p: Principal, id: number, input: { reasonCode?: string | null; reasonText?: string | null }): CoordinationAction {
  const r = kiemBo(p, id);
  /* N170: việc HỆ THỐNG sinh — chỉ Head / Quản trị bỏ thẳng; GVCN / người được giao gửi "Đề nghị bỏ" (`deNghiBo`). Việc GVCN tự thêm: bỏ thẳng (thêm nhầm). */
  if (!boThang(p, r)) throw forbidden('Việc này hệ thống sinh — bấm "Đề nghị bỏ" để Head duyệt; trong lúc chờ, việc tạm dừng.');
  const { code, text } = kiemLyDoBo(input);
  tx(() => ghiBo(p, r, code, text));
  return viewOf(id, p);
}

/** Đọc + kiểm chung của Bỏ / Đề nghị bỏ: việc TVV chỉ gỡ khi GVCN thêm nhầm; người làm được việc; việc chưa bỏ. */
export function kiemBo(p: Principal, id: number): any {
  const r = loadAction(id);
  kiemPhamVi(p, r);
  if (laViecTvvBaoPh(r.kind) && !themNham(r)) throw badRequest(NGUON_TVV);
  requireLam(p, r);
  chanChon(r);
  /* RKC-3a: việc ĐÃ XONG cũng bỏ được (khỏi "Đưa lại" trước) — bản ghi đảo chụp nguyên dòng xong, Khôi phục trả về xong. Việc đã bỏ: không làm gì thêm. */
  if (r.status === 'removed') throw badRequest('Việc này đã bỏ rồi — bấm Khôi phục nếu cần làm lại.');
  return r;
}
export function kiemLyDoBo(input: { reasonCode?: unknown; reasonText?: unknown }): { code: string; text: string } {
  const code = String(input.reasonCode ?? '');
  if (!(COORDINATION_USER_REMOVE_REASONS as readonly string[]).includes(code)) {
    throw loi(400, 'Chọn một lý do: {ds}.', { ds: COORDINATION_USER_REMOVE_REASONS.map((c) => COORDINATION_REMOVE_REASON_LABEL[c]).join(' · ') });
  }
  const text = capText(input.reasonText as string | null | undefined, 500, 'Lý do');
  if (reasonNeedsText(code)) {
    const sai = loiLyDoBo(text);
    if (sai) throw loi(400, 'Lý do: {loi}.', { loi: sai });
  }
  return { code, text: reasonNeedsText(code) ? text : '' };
}
/** N170: bỏ thẳng được — việc GVCN tự thêm (`preset = 0`) hoặc người xem là Head / Quản trị của em (`request.approve`, cùng quyền duyệt thẻ "Đề nghị bỏ"). */
export const boThang = (p: Principal, r: { preset: number | boolean; student_id: number }): boolean => !r.preset || can(p, PERMISSIONS.REQUEST_APPROVE, { studentId: r.student_id });

/** Ghi "Đã bỏ" (TRONG tx của nơi gọi): bản ghi đảo cho Khôi phục, việc TVV gỡ cùng, theo dõi, nhật ký. `r` = dòng đọc trước. */
export function ghiBo(p: Principal, r: any, code: string, text: string): void {
  const id = r.id as number;
  const g = new GhiDao(db());   // Q-RL2c: chụp dòng trước khi bỏ → Hoàn tác / Khôi phục trả y nguyên (ghi chú, tệp, ngày tạo…)
  g.sua('sos_coordination_actions', 'id = ?', id);
  const doi = db()
    .prepare(
      `UPDATE sos_coordination_actions SET status = 'removed', remove_reason_code = ?, remove_reason_text = ?, removed_by = ?, removed_at = ?, updated_at = ? WHERE id = ? AND status IN ('pending', 'done')`,
    )
    .run(code, text || null, p.userId, nowIso(), nowIso(), id).changes;
  if (!doi) throw badRequest('Việc vừa được cập nhật — mở lại.');
  if (laViecTvvBaoPh(r.kind)) {   // rà #2233 P2-4: GVCN gỡ việc mình thêm nhầm → việc TVV (chưa ghi lần nào) bỏ cùng — bản ghi đảo chụp cả hai
    g.sua('viec_bao_ph', 'phoi_hop_id = ?', id);
    db().prepare(`UPDATE viec_bao_ph SET trang_thai = 'bo', bo_ly_do = ?, bo_ly_do_chu = ?, bo_boi = ?, bo_luc = ? WHERE phoi_hop_id = ? AND trang_thai = 'mo'`)
      .run(code, text || null, p.userId, nowIso(), id);
  }
  luuGhiDao(db(), { loai: LOAI_BO_PHOI_HOP, bang: 'sos_coordination_actions', id, nguoi: p.userId, ghi: g });
  baoTheoDoi('phoi_hop', id, p.userId, { suKien: 'bo', tieuDe: tieuDeViec(r), chiTiet: nhanLyDoBo(code, text), khoa: nowIso(), studentId: r.student_id });   // GV-1
  writeAudit({
    actorUserId: p.userId, action: 'sos_coordination.remove', entityType: 'sos_coordination_action', entityId: id,
    entityLabel: `${r.kind}${r.custom_name ? ` · ${r.custom_name}` : ''}`, before: { status: r.status }, after: { status: 'removed', reason: code, text: text || null },
  });
  dongBoViecTvv(id, r.status);
}

// ---------------------------------------------------------------- N170: "Đề nghị bỏ" — thẻ Chờ duyệt `bo_phoi_hop` (mẫu "Đề nghị đổi hạn" N119)

/** Đối tượng thẻ "Đề nghị bỏ" — một thẻ đang chờ mỗi việc (`ux_ycd_dang_cho`). */
export const DOI_TUONG_BO = 'sos_coordination_action';

/**
 * Đề nghị bỏ đang chờ của các việc — MỘT câu; không id → 0 câu. Quá hạn: thẻ gửi từ ngày áp dụng N334 vẫn là đang chờ (sắp tự duyệt, hoặc chưa làm được và còn lý do);
 * thẻ cũ hơn coi như hết dù lượt quét chưa chạy.
 */
export type DeNghiBo = { id: number; han: string | null; lyDo: string | null; nguoiXin: number | null };
/** Việc có thể đang có thẻ "Đề nghị bỏ" (hệ thống sinh, còn mở; việc TVV chỉ Trao đổi với PH nguồn SOS — N237 ④) — lọc trước để không đọc thẻ thừa. */
const coTheDeNghi = (r: { status: string; preset: number | null; kind: string }): boolean => r.status === 'pending' && !!r.preset && (!laViecTvvBaoPh(r.kind) || r.kind === 'talk_family');
export function deNghiBoCua(ids: readonly number[]): Map<number, DeNghiBo> {
  const out = new Map<number, DeNghiBo>();
  if (!ids.length) return out;
  for (const y of db().prepare(`SELECT id, doi_tuong_id, han_duyet, ly_do, nguoi_xin FROM yeu_cau_duyet WHERE loai = 'bo_phoi_hop' AND trang_thai = 'cho'
      AND doi_tuong_loai = ? AND doi_tuong_id IN (${DS_JSON}) AND (han_duyet IS NULL OR han_duyet >= ?
        OR date(tao_luc, '+7 hours') >= (SELECT value FROM demo_config WHERE key = ?))`).all(DOI_TUONG_BO, JSON.stringify(ids), demoToday(), KHOA_TU_DUYET) as any[]) {
    out.set(y.doi_tuong_id, { id: y.id, han: y.han_duyet ?? null, lyDo: y.ly_do ?? null, nguoiXin: y.nguoi_xin ?? null });
  }
  return out;
}

/** PR-PHH → BAOPH-0: bản chụp 4 nội dung Trao đổi với PH về kết quả Test lúc báo xong (ngày `ngay`) — cùng `turnsOf` đang hiển thị. TRONG tx, trước khi đổi dòng. */
export function banChupBaoPh(p: Principal, id: number, ngay: string): string[] | null {
  return turnsOf(p, [{ ...loadAction(id), status: 'done', performed_on: ngay, noi_dung_luc_bao: null }])[0]?.actions[0]?.noiDung ?? null;
}

/**
 * BAOPH-0 (N72 ⑤): nội dung MÁY điền cho panel việc TVV — kết quả Test lớp thường: 4 nội dung (bản chụp khi đã báo); Trao đổi gia đình: lượt · Overall so kỳ vọng ·
 * kỹ năng trượt. Cùng `turnsOf` của Phối hợp SOS (một số liệu một nguồn). ponytail: Case / PA của em chưa ghép vào — thêm khi TUYEN-2 vẽ mục này.
 */
export function noiDungNguonTvv(p: Principal, id: number): string | null {
  const t = luotNguon(p, [id], () => [loadAction(id)]).turns[0];
  if (!t) return null;
  const a = t.actions[0];
  return a?.noiDung ? dsNoiDung(a.noiDung) : noiDungLuot(t.the);
}

/** Đợt 28b: `turnsOf` của các việc nguồn, nhớ theo request GET — nội dung và Mô tả của CÙNG một việc nguồn dựng một lần. */
const luotNguon = (p: Principal, ids: readonly number[], doc: () => any[]) => nho(`luot-nguon:${p.userId}:${ids.join()}`, () => {
  const ct = new Map<number, ChiTietThuong>(), kqM = new Map<number, { a: any; r: AttemptResult; diem: any[] }>();
  return { turns: turnsOf(p, doc(), ct, kqM), ct, kqM };
});
/** Đợt 28b (`docTruoc`): các câu đọc không chờ nhau của `turnsOf` + Mô tả cho MỘT việc nguồn TVV (`v` = dòng `CAU_VIEC` đã đọc). */
export function docNguonTvv(p: Principal, v: { phoi_hop_id: number; ph_kind: string; ph_luot_id: number }): (() => unknown)[] {
  const id = v.phoi_hop_id, luot = [v.ph_luot_id];
  return [() => deNghiBoCua([loadAction(id)].filter(coTheDeNghi).map((r) => r.id)), () => countAttachments('sos_coordination_action', [id]), () => tvvCuaHanhDong(p, [id]), () => phanMeetingCuaHanhDong([id]),
    () => nguyenNhanCase(p, docLuotTheoId(luot)), () => kyNangTinHieu(luot), () => loadSkillRows(luot), () => diemCuaLuot(luot), () => loadBundle(luot), () => nguongDatKhacMacDinh(),
    () => monBoKhoiBaoPh(luot.filter((x) => (docLuotTheoId(luot).get(x)?.kind ?? 'mock') !== 'mock')),
    ...(v.ph_kind === 'talk_family' ? [] : [() => tuanCuaLuot(luot)])];
}

/** N156: nội dung máy điền theo lượt (Trao đổi gia đình) — danh sách, nhãn đậm: "- **MT2:** Overall **5.5** / kỳ vọng 6 *(tạm)*" · "- **Kỹ năng trượt:** …". */
const noiDungLuot = (s: TheSosLuot) => dsNoiDung([
  `**${s.luot}:** Overall **${s.ovr ?? O_TRONG}**${s.moc != null ? ` / kỳ vọng ${s.moc}` : ''}${s.tam ? ' *(tạm)*' : ''}`,
  ...((h) => (h ? [`**${h.nhan}:** ${h.chu}`] : []))(dongBiHuy(s)),   // N314
  ...(s.truot.length ? [`**Kỹ năng trượt:** ${s.truot.join(', ')}`] : []),
]);

/** Dữ liệu lớp thường `turnsOf` đã tính cho một lượt — `moTaBaoPhLo` dựng mô tả từ đây (không đọc lại điểm). */
type ChiTietThuong = { a: any; r: ReturnType<typeof evaluateRegular>; truot: string[]; bo: ReadonlyMap<string, string> | undefined; nguyenNhan: ReadonlyMap<string, string>; diem: any[] };
/** Nhận xét GV của một môn — web hiện kèm nút Dịch (`ChuDich`, nguồn `assessment_scores` · lượt · môn · cột). */
export type NhanXetMoTa = { attemptId: number; kyNang: string; ten: string; cot: 'comment' | 'nhan_xet_phu_trach'; chu: string };
/** Một mục của Mô tả: nhãn đậm + chữ (ký hiệu nhẹ) · danh sách con · hoặc danh sách nhận xét. */
export type DongMoTa = { nhan: string; chu?: string; con?: string[]; nhanXet?: NhanXetMoTa[];
  /** Đợt 6 (N317 ②): "Thiếu" — kỹ năng · band · thiếu so kỳ vọng (web tô đỏ phần thiếu). */ thieu?: { kn: string; b: number; x: number }[];
  /** Đợt 6 (mockup v48 khung 2): nhận xét đủ chữ, không cắt + "Xem thêm". */ du?: boolean;
  /** N323: trạng thái từng Case của dòng "Case" (cùng thứ tự `con`) — web tóm tắt trên thanh gập. */ tt?: string[] };
/** `luot` + `chuaDat`: dòng 2 đầu lô (mockup v35 p1 "Progress W4 NOV · HV chưa đạt kỳ vọng") — cùng chữ câu đầu, không câu thêm. */
export type MoTaBaoPh = { cauDau: string; luot: string; chuaDat: boolean; dong: DongMoTa[]; datMon: { dat: number; tong: number; truot: string[] } | null;
  /** N314: kỹ năng bị huỷ của lượt Mock ("L", "R") — dòng 2 của lô. */
  huy?: string[] };

/** Tuần của lượt · Final kế tiếp · tuần + Case của lượt Mock — MỘT câu (`moTaBaoPhLo`). */
const tuanCuaLuot = (ids: readonly number[]) => new Map((db().prepare(`SELECT a.id, (SELECT rp.week_start FROM report_periods rp WHERE rp.id = a.planned_period_id) AS w, f.created_at AS fc,
        (SELECT rp.week_start FROM report_periods rp WHERE rp.id = f.planned_period_id) AS fw,
        (SELECT r2.week_start FROM assessment_attempts n JOIN report_periods r2 ON r2.id = n.planned_period_id   -- Đợt 6: tuần lượt Mock kế (Kỳ vọng tiếp theo), cùng câu
          WHERE COALESCE(a.kind, 'mock') = 'mock' AND n.cycle_id = a.cycle_id AND n.attempt_no = a.attempt_no + 1 AND n.status != 'cancelled' ORDER BY n.id LIMIT 1) AS wn,
        CASE WHEN COALESCE(a.kind, 'mock') = 'mock' THEN ${CASE_LUOT_JSON} END AS cs   -- Đợt 6: Case của lượt Mock, cùng câu (0 câu thêm)
      FROM assessment_attempts a LEFT JOIN assessment_attempts f ON f.id = (SELECT n.id FROM assessment_attempts n
        WHERE a.kind = 'progress' AND n.cycle_id = a.cycle_id AND n.kind = 'final' AND n.status != 'cancelled' ORDER BY n.id LIMIT 1)
      WHERE a.id IN (SELECT value FROM json_each(?))`).all(JSON.stringify(ids)) as any[]).map((r) => [r.id as number, r]));

/**
 * N171 (mockup v35 `thanLo`, chủ SP 08/12): MÔ TẢ việc Trao đổi với PH theo khung SOS (`moTaSosTuDong`) — câu đầu + mỗi mục một dòng nhãn đậm, theo LÔ việc nguồn.
 * Lớp thường: Thực trạng (n/N môn đạt · % môn không đạt / ngưỡng) · Kỹ năng gặp khó (Mô tả Case) · Nhận xét GV (môn còn tính, chỉ khi xem được lượt) · Phương án hỗ trợ ·
 * Lưu ý học lại (XM-4: Progress có Final kế tiếp cùng lộ trình — ngưỡng `hocLai` của bản tại Final). Mock: Overall / kỳ vọng · kỹ năng trượt.
 * `turnsOf` một lần + MỘT câu tuần lượt / Final kế tiếp.
 */
export function moTaBaoPhLo(p: Principal, ids: readonly number[]): Map<number, MoTaBaoPh> {
  const ra = new Map<number, MoTaBaoPh>();
  if (!ids.length) return ra;
  const { turns, ct, kqM } = luotNguon(p, ids, () => db().prepare(`SELECT * FROM sos_coordination_actions WHERE id IN (SELECT value FROM json_each(?))`).all(JSON.stringify([...new Set(ids)])) as any[]);
  if (!turns.length) return ra;
  const tuan = tuanCuaLuot(turns.map((t) => t.attemptId));
  const homNay = demoToday();
  const ma = (w: string | null | undefined) => (w ? ` · ${tuanLich(w, homNay)}` : '');
  /* Đợt 6 (N317 ②, mockup v48 khung 2): lượt Mock — điểm từng kỹ năng thiếu · Target · Kỳ vọng tiếp theo · Nhận xét GV · Case. CÙNG lô điểm với mô tả lập sẵn
     (điểm `turnsOf` vừa đọc, cùng `resultOf` với `diemSosLuot`) + Case trong câu tuần ở trên — chỉ người xem được Case (ATTEMPT_VIEW, như khối Case & phương án). */
  for (const t of turns) {
    const w = tuan.get(t.attemptId);
    const c = ct.get(t.attemptId);
    if (!c) {   // Mock FT (Trao đổi gia đình)
      const s = t.the;
      const k = kqM.get(t.attemptId);
      const a = k?.a;
      const th = k ? thieuLuot(k.a, k.r) : [];
      const kvKe = a ? expectationFor(a.target_at_attempt ?? null, a.attempt_no + 1, a.route, a.created_at) : null;
      const nx = a ? nhanXetThieu(p, a, k!.r, k!.diem) : [];
      /* PTA 22/12: chưa có PA thì dòng Case không có phần PA (không "—"); "Chờ mô tả Case" theo nguyên nhân / mô tả, kể cả khi đã có PA. */
      const csL = a && can(boVaiBpxl(p), PERMISSIONS.ATTEMPT_VIEW, { studentId: a.student_id }) ? caseTuJson(w?.cs) : [];
      const cs = csL.map((x) => [`**${tenMon(a?.programme_code ?? null, x.kyNang)}**`, CHU_TT_CASE[x.trangThai], x.nguyenNhan,
        x.cacPa.map((y) => y.ten ?? INTERVENTION_KIND_LABEL[y.loai as keyof typeof INTERVENTION_KIND_LABEL] ?? y.loai).join(', ') || null, x.nguoiGiu].filter(Boolean).join(' · '));
      const moTa: MoTaBaoPh = {
        cauDau: `**${t.studentName}** ${datTheSos(s) ? 'đạt' : 'chưa đạt'} kỳ vọng sau **${s.luot}${ma(w?.w)}**.`,
        luot: `${s.luot}${ma(w?.w)}`, chuaDat: !datTheSos(s),
        dong: [{ nhan: 'Overall', chu: `**${s.ovr ?? O_TRONG}**${s.moc != null ? ` / kỳ vọng ${s.moc}` : ''}${a?.target_at_attempt != null ? ` · Target ${fmtBand(a.target_at_attempt)}` : ''}${s.tam ? ' *(tạm)*' : ''}` },
          ...((h) => (h ? [h] : []))(dongBiHuy(s)),   // N314: sau Overall, trước Thiếu
          ...(th.length ? [{ nhan: 'Thiếu', thieu: th }] : s.truot.length ? [{ nhan: 'Kỹ năng trượt', chu: s.truot.join(', ') }] : []),
          ...(a && kvKe != null ? [{ nhan: 'Kỳ vọng tiếp theo', chu: `MT${a.attempt_no + 1}${ma(w?.wn)} · **${fmtBand(kvKe)}**` }] : []),
          ...(nx.length ? [{ nhan: 'Nhận xét GV', nhanXet: nx, du: true }] : []),
          ...(cs.length ? [{ nhan: 'Case', con: cs, tt: csL.map((x) => x.trangThai) }] : [])],
        datMon: null, ...(s.huy?.length ? { huy: s.huy.map((x) => x.kn) } : {}),
      };
      for (const x of t.actions) ra.set(x.id, moTa);
      continue;
    }
    const { a, r } = c;
    const cts = a.programme_code ?? null;
    const xemNx = coTheXemLuotCham(p, { classId: a.class_id, studentId: a.student_id, kind: a.kind });
    const pc = (x: number | null) => chuPhanTram((x ?? 0) * 100);
    const kd = r.skills.filter((s) => s.outcome === 'fail');
    const datMon = { dat: r.skills.filter((s) => s.outcome === 'pass').length, tong: r.required, truot: c.truot.map((s) => tenMonNgan(cts, s)) };
    for (const x of t.actions) {
      const tinh = monTinhBaoPh(c.truot, c.bo, x.status === 'done' ? x.performedOn ?? null : null);
      const kho = tinh.flatMap((s) => { const n = c.nguyenNhan.get(`${a.student_id}:${s}`); return n ? [`**${tenMon(cts, s)}:** ${n}`] : []; });
      const nx: NhanXetMoTa[] = !xemNx ? [] : tinh.flatMap((s) => {
        const d = c.diem.find((v) => v.skill === s);
        return (['comment', 'nhan_xet_phu_trach'] as const).filter((cot) => d?.[cot]?.trim())
          .map((cot) => ({ attemptId: a.id, kyNang: s, ten: tenMon(cts, s) + (cot === 'nhan_xet_phu_trach' ? ' · GV phụ trách' : ''), cot, chu: d[cot] as string }));
      });
      const hocLai = tinh.length && w?.fw ? `Có nguy cơ — nếu ${tenBaiLop(a.class_id, 'final', null) ?? 'Final'} ${tuanLich(w.fw, homNay)} dưới ${pc(nguongThuongTai(w.fc).hocLai)}, gợi ý học lại ${cts ?? 'trình độ này'}` : null;
      ra.set(x.id, {
        cauDau: `**${t.studentName}** ${datMon.truot.length ? 'chưa đạt' : 'đạt'} kỳ vọng sau **${t.nhanDot ?? t.the.luot}${ma(w?.w)}**.`,
        luot: `${t.nhanDot ?? t.the.luot}${ma(w?.w)}`, chuaDat: datMon.truot.length > 0,
        dong: [
          { nhan: 'Thực trạng', chu: `**${datMon.dat}/${datMon.tong}** môn đạt${datMon.truot.length ? ` · Không đạt **${datMon.truot.join(' ')}**` : ''}${kd.length ? ` (${kd.map((s) => `${tenMon(cts, s.skill)} ${pc(s.ratio)}`).join(', ')} / cần ${pc(r.passThreshold)})` : ''}` },
          ...(kho.length ? [{ nhan: 'Kỹ năng gặp khó', con: kho }] : []),
          ...(nx.length ? [{ nhan: 'Nhận xét / nguyên nhân của GV', nhanXet: nx }] : []),
          ...(tinh.length ? [{ nhan: 'Phương án hỗ trợ', chu: moTaBoTro(cts, tinh[0]) || 'chưa có PA bổ trợ' }] : []),
          ...(hocLai ? [{ nhan: 'Lưu ý', chu: hocLai }] : []),
        ],
        datMon: r.passThreshold === 0 ? null : datMon,
      });
    }
  }
  return ra;
}

/** N171 (mockup v35 c2): % tổng + đạt của các lượt lớp thường (Final của lệnh chuyển lớp) — cùng `evaluateRegular` như `turnsOf`, theo LÔ (lượt + `loadBundle`). */
export function ketQuaLuotThuongLo(ids: readonly number[]): Map<number, { pct: number | null; dat: boolean | null }> {
  const ra = new Map<number, { pct: number | null; dat: boolean | null }>();
  if (!ids.length) return ra;
  const luot = docLuotTheoId(ids);
  const bundle = loadBundle([...ids], { boCase: true });
  const chuongTrinh = allProgrammes();
  const nguongKhac = nguongDatKhacMacDinh();
  for (const [id, a] of luot) {
    const r = evaluateRegular(boMonTheoLuot(chuongTrinh.get(a.programme_code)?.skills ?? [], daGhiLuot(bundle.skillRows.get(id), bundle.scores.get(id)), a.bo_mon), bundle.scores.get(id) ?? [], a.programme_code, nguongDatLop(a.class_id, a.programme_code, nguongKhac), a.created_at, bundle.skillRows.get(id));
    ra.set(id, { pct: r.tyLeTong == null ? null : Math.round(r.tyLeTong * 100), dat: r.complete && r.failedCount !== null ? r.failedCount === 0 : null });
  }
  return ra;
}

/** Loại bản ghi đảo của Bỏ (Khôi phục · PR-10 Huỷ quyết định Đề nghị bỏ). */
export const LOAI_BO_PHOI_HOP = 'bo_phoi_hop';
/** N269 ①: bước khép theo việc chính SOS (`sosCha.hoanThanhCha`) — PR-68: là đã xong (Đã hoàn thành, panel, Mở lại). */
const laTheoCha = (r: { status: string; remove_reason_code?: string | null }) => r.status === 'removed' && r.remove_reason_code === 'system_theo_cha';
const LOAI_MO_THEO_CHA = 'mo_theo_cha';
/**
 * PR-68 (K5): Hoàn tác trên toast sau khi Mở lại bước "theo việc chính" → trả dòng về đúng như trước (không cần Kết quả như Hoàn thành tay). `false` = lần mở lại
 * gần nhất không phải từ "theo việc chính" (nơi gọi Hoàn thành như thường). Dòng đã đổi sau đó → 409 của `daoLai`. Quyền: nơi gọi (`hoanThanhViec`) đã kiểm.
 */
export function hoanTacMoTheoCha(p: Principal, id: number): boolean {
  const g = timGhiDao(db(), LOAI_MO_THEO_CHA, 'sos_coordination_actions', id);
  /* Chỉ khi dòng còn y lúc vừa Mở lại (cùng `updated_at`) — bản chụp cũ của lần mở lại trước không chặn Hoàn tác thường về sau. */
  if (!g || (JSON.parse(g.du_lieu)[0]?.sau?.[0]?.updated_at ?? null) !== (loadAction(id).updated_at ?? null)) return false;
  tx(() => {
    daoLai(db(), g, p.userId);
    dongBoViecTvv(id, 'pending');
    writeAudit({ actorUserId: p.userId, action: 'sos_coordination.hoan_tac_mo_lai', entityType: 'sos_coordination_action', entityId: id, before: { status: 'pending' }, after: { status: 'removed', reason: 'system_theo_cha' } });
  });
  return true;
}
/** BAOPH-0 (N72 ⑤): GVCN / Head thôi bước báo PH — nói lý do + bước tiếp. */
const NGUON_TVV = 'Việc này TVV báo phụ huynh — ghi kết quả, bỏ hay khôi phục ở việc Trao đổi với PH của TVV (GVCN theo dõi).';
/** Rà #2233 P2-4 (không khoá cứng): việc TVV do GVCN THÊM TAY (`preset = 0`) mà TVV chưa ghi lần nào — GVCN tự gỡ / khôi phục được (thêm nhầm). */
const themNham = (r: { id: number; preset: number }): boolean =>
  r.preset === 0 && !db().prepare('SELECT 1 FROM viec_bao_ph_lan l JOIN viec_bao_ph v ON v.id = l.viec_id WHERE v.phoi_hop_id = ?').get(r.id);

/**
 * OV-7a: việc "Đã xong" bấm nhầm → "Đưa lại Cần xử lý" (bỏ ngày / người / bản chụp Trao đổi với PH; ghi chú giữ để lưu lại); việc người dùng đã Bỏ → "Khôi phục".
 * Việc HỆ THỐNG bỏ (mức SOS đổi, lượt huỷ) theo điểm — không khôi phục tay. Số liệu Phối hợp đọc trạng thái hiện tại nên tự đếm lại.
 */
export function moLaiCoordination(p: Principal, id: number): CoordinationAction {
  ghiMoLaiPhoiHop(p, id);
  return viewOf(id, p);
}
export function ghiMoLaiPhoiHop(p: Principal, id: number): void {
  const r = loadAction(id);
  const xong = r.status === 'done' || laTheoCha(r);   // PR-68: bước khép theo việc chính = đã xong
  if (!(xong && laNguoiLucXong(p.userId, `phoi-hop-giao-xong:${id}`, 'phoi_hop'))) kiemPhamVi(p, r);
  if (laViecTvvBaoPh(r.kind) && r.status !== 'pending' && !(themNham(r) && r.status === 'removed')) throw badRequest(NGUON_TVV);   // N434: đang chờ → 409 dưới
  if (!(xong && laNguoiLucXong(p.userId, `phoi-hop-giao-xong:${id}`, 'phoi_hop'))) requireLam(p, r);   // XM-2 N142: người lúc xong
  chanChon(r);
  if (r.status === 'pending') throw conflict('Việc này đang ở trạng thái Cần xử lý.');   // Q-RL2c: bấm lần hai / đã có người mở lại → 409
  if (r.status === 'removed' && r.remove_reason_code === LY_DO_THI_GAN) { tx(() => hoiThiGan(p, r)); return; }   // N165: Khôi phục = thêm tay
  if (r.status === 'removed' && !(COORDINATION_USER_REMOVE_REASONS as readonly string[]).includes(r.remove_reason_code) && r.remove_reason_code !== 'system_thay_mt' && !laTheoCha(r)) {
    if (r.remove_reason_code === LY_DO_VE_TAM) throw loiVeTam();
    throw badRequest('Việc này do hệ thống bỏ theo điểm — không khôi phục tay được; điểm / lượt về như cũ thì việc tự mở lại.');
  }
  tx(() => {
    /* Q-RL2c: việc người dùng bỏ có bản ghi đảo → trả NGUYÊN dòng trước khi bỏ (409 nếu đã có thay đổi sau); việc bỏ trước Q-RL2c → cách cũ. */
    const g = r.status === 'removed' && !laTheoCha(r) ? timGhiDao(db(), LOAI_BO_PHOI_HOP, 'sos_coordination_actions', id) : null;
    /* PR-68 (K5): Mở lại bước "theo việc chính" → chụp dòng, Hoàn tác trên toast (`hoanTacMoTheoCha`) trả về đúng "theo việc chính". */
    const gc = laTheoCha(r) ? new GhiDao(db()) : null;
    gc?.sua('sos_coordination_actions', 'id = ?', id);
    if (g) daoLai(db(), g, p.userId);   // P2-4: bản chụp có cả việc TVV (nếu là việc GVCN thêm nhầm)
    else db().prepare(
      `UPDATE sos_coordination_actions SET status = 'pending', performed_on = NULL, performed_by = NULL, performer_name = NULL, noi_dung_luc_bao = NULL,
              remove_reason_code = NULL, remove_reason_text = NULL, removed_by = NULL, removed_at = NULL, updated_at = ? WHERE id = ?`,
    ).run(nowIso(), id);
    if (gc) luuGhiDao(db(), { loai: LOAI_MO_THEO_CHA, bang: 'sos_coordination_actions', id, nguoi: p.userId, ghi: gc });
    writeAudit({
      actorUserId: p.userId, action: 'sos_coordination.reopen', entityType: 'sos_coordination_action', entityId: id,
      entityLabel: `${r.kind}${r.custom_name ? ` · ${r.custom_name}` : ''}`,
      before: { status: r.status, performedOn: r.performed_on, performerName: r.performer_name, removeReason: r.remove_reason_code, removeText: r.remove_reason_text },
      after: { status: 'pending', ...(g ? { hoanTac: true } : {}) },
    });
    dongBoViecTvv(id, r.status);   // Hoàn tác / Đưa lại / Khôi phục — việc TVV theo trạng thái mới
    boNguoiLucXong(`phoi-hop-giao-xong:${id}`);   // XM-2
    goTinTuXongSos({ phoiHop: [id] });   // N295 ㉑
  });
}

// ---------------------------------------------------------------- chỉ số (đặc tả §8)

export { PHOI_HOP_METRIC_IDS };
export const isPhoiHopMetric = (id: string): boolean => (PHOI_HOP_METRIC_IDS as readonly string[]).includes(id);

/**
 * BA CHỈ SỐ PHỐI HỢP SOS — đơn vị LƯỢT (một lượt Mock FT có SOS), mỗi chỉ số một hàm trả TẬP ID lượt.
 *
 *   phoi-hop-luot-sos      lượt có `sos_level ≥ 1` (tính lại từ điểm — SOS hết thì lượt thôi là SOS Event) và có việc phối hợp
 *   phoi-hop-dang-xu-ly    trong đó, lượt có ≥1 việc `pending`
 *   phoi-hop-hoan-thanh    trong đó, lượt có ≥1 việc và mọi việc `done` hoặc `removed`
 *
 * Phạm vi xem như thống kê Ý thức: chỉ Quản lý (chi nhánh của họ) và Quản trị; GVBM/GVCN nhận tập rỗng có nhãn. Kỳ (`from`/`to`) tính theo TUẦN của lượt.
 *
 * P15 (PR-Pb, Q15): còn trả `byKind` — ba tập con theo mức SOS (1 / 2 / ≥ 3) của CHÍNH `ids`, để dòng phụ "SOS 1 · SOS 2 ·
 * SOS 3" ở web bấm ra đúng từng phần; `kind` lọc `ids` xuống đúng một mức khi bấm số con. Không N+1 (trước đây `resultOf`
 * và một câu SQL trạng thái chạy MỖI LƯỢT — Turso mỗi câu một vòng mạng): nạp điểm bằng `loadBundle` một lần, đọc trạng
 * thái phối hợp bằng một câu theo lô 400.
 */
/**
 * OV-12h: `phoi-hop-qua-han` — lượt có việc meeting CX / GĐCN còn Cần xử lý đã qua hạn 5 ngày (`hanPhoiHop`), HIỆN TRẠNG (không theo kỳ). Cùng tập với
 * dòng Phối hợp SOS quá hạn ở Công việc: lớp em ĐANG học, người giữ việc = GVCN lớp đó. Hai câu.
 */
function meetingQuaHan(branchIds: number[] | null, classId: number | null) {
  const b = branchSql('c.branch_id', branchIds), cl = classSql('e.class_id', classId);
  const homNay = demoToday(), luc = gioNay(), gioHan = gioHanLo();
  const rows = (db().prepare(
    `SELECT x.id, x.attempt_id, x.kind, x.created_at, x.han_chon, x.pb_moc, e.class_id FROM sos_coordination_actions x
       JOIN assessment_attempts a ON a.id = x.attempt_id AND a.status != 'cancelled' AND COALESCE(a.kind, 'mock') = 'mock'
       JOIN enrollments e ON e.student_id = x.student_id AND e.status = 'active' JOIN classes c ON c.id = e.class_id
      WHERE x.status = 'pending' AND x.kind IN (${maViecCoHan().map(() => '?').join(',')}) AND NOT ${CHON_DA_MO('x')} AND ${b.sql} AND ${cl.sql} ORDER BY x.attempt_id`,
  ).all(...maViecCoHan(), ...b.args, ...cl.args) as any[]).filter((r) => !laMeetingCx(r.kind))   // PR-B: Meeting CX/GĐCN là khung — quá hạn tính ở hai phần Meeting
    .map((r) => ({ ...r, han: hanPhoiHop(r.kind, r.created_at, r.han_chon, r.pb_moc ?? null) })).filter((r) => daQuaHan(r.han, gioHan('phoi_hop', r.id, r.han), homNay, luc));
  const lop = [...new Set(rows.map((r) => r.class_id as number))];
  const gvcn = new Map<number, number[]>();
  theoLo(lop, (lo, ph) => {
    for (const t of db().prepare(`SELECT DISTINCT class_id, user_id FROM teacher_assignments WHERE class_id IN (${ph}) AND is_core = 1 AND status = 'active'`).all(...lo) as any[]) {
      gvcn.set(t.class_id, [...(gvcn.get(t.class_id) ?? []), t.user_id]);
    }
  });
  const chiTiet = new Map<number, { nguoi: number[]; han: string[] }>();
  for (const r of rows) {
    const c = chiTiet.get(r.attempt_id) ?? { nguoi: gvcn.get(r.class_id) ?? [], han: [] };
    c.han.push(r.han);
    chiTiet.set(r.attempt_id, c);
  }
  return { none: false, ids: [...chiTiet.keys()], chiTiet };
}

export function phoiHopMetric(
  p: Principal, id: string,
  f: { branchId?: number | null; from?: string | null; to?: string | null; kind?: string | null; classId?: number | null } = {},
): { none: boolean; ids: number[]; byKind?: { sos1: number[]; sos2: number[]; sos3: number[] }; chiTiet?: Map<number, { nguoi: number[]; han: string[] }> } {
  const scope = statScope(p, f.branchId ?? null);
  if (scope.none) return { none: true, ids: [] };
  if (f.classId) checkClassInScope(f.classId, scope.branchIds);
  if (id === 'phoi-hop-qua-han') return meetingQuaHan(scope.branchIds, f.classId ?? null);
  const b = branchSql('c.branch_id', scope.branchIds), cl = classSql('a.class_id', f.classId);
  const period = `${f.from ? ' AND rp.week_start >= ?' : ''}${f.to ? ' AND rp.week_start <= ?' : ''}`;
  const args = [...b.args, ...cl.args, ...(f.from ? [f.from] : []), ...(f.to ? [f.to] : [])];
  const attempts = db()
    .prepare(
      `SELECT DISTINCT a.*, (SELECT cy.route FROM learning_cycles cy WHERE cy.id = a.cycle_id) AS route, (SELECT cy.khong_cam_ket FROM learning_cycles cy WHERE cy.id = a.cycle_id) AS cy_kck FROM assessment_attempts a
         JOIN sos_coordination_actions x ON x.attempt_id = a.id
         LEFT JOIN classes c ON c.id = a.class_id
         LEFT JOIN report_periods rp ON rp.id = a.planned_period_id
        WHERE a.status != 'cancelled' AND ${b.sql} AND ${cl.sql}${period} ORDER BY a.id`,
    )
    .all(...args) as any[];

  const bundle = loadBundle(attempts.map((a) => a.id));
  const statusByAttempt = new Map<number, { kind: string; status: string }[]>();
  for (let i = 0; i < attempts.length; i += 400) {
    const chunk = attempts.slice(i, i + 400).map((a) => a.id);
    if (!chunk.length) continue;
    for (const r of db()
      .prepare(`SELECT attempt_id, kind, status FROM sos_coordination_actions WHERE attempt_id IN (${chunk.map(() => '?').join(',')})`)
      .all(...chunk) as any[]) {
      if (!statusByAttempt.has(r.attempt_id)) statusByAttempt.set(r.attempt_id, []);
      statusByAttempt.get(r.attempt_id)!.push(r);
    }
  }

  const ids: number[] = [];
  const byKind = { sos1: [] as number[], sos2: [] as number[], sos3: [] as number[] };
  for (const a of attempts) {
    const level = resultOf(a, bundle.scores.get(a.id) ?? [], bundle.skips.get(a.id) ?? [], bundle.skillRows.get(a.id) ?? []).sosLevel;
    if (level === null || level < 1) continue;
    const sum = tomTatLuot(statusByAttempt.get(a.id) ?? []);
    const khop = id === 'phoi-hop-luot-sos' || (id === 'phoi-hop-dang-xu-ly' && !sum.complete) || (id === 'phoi-hop-hoan-thanh' && sum.complete);
    if (!khop) continue;
    const kind = level === 1 ? 'sos1' : level === 2 ? 'sos2' : 'sos3';
    if (f.kind && f.kind !== kind) continue;
    ids.push(a.id);
    byKind[kind].push(a.id);
  }
  return { none: false, ids, byKind };
}

/**
 * CAU-HINH-CASE-SOS: bản mốc SOS của một lượt = `pb_moc` nhỏ nhất của việc điền sẵn (có từ lần sinh đầu, kể cả việc đã bỏ); NULL ở dòng cũ = bản gốc.
 * Lượt chưa có việc điền sẵn nào → `undefined` (bản đang dùng).
 * ponytail: lượt có SOS mà ô mốc không có việc nào thì không giữ được bản — đổi PA quy chế sau đó áp cả cho PA chờ xác nhận của lượt đó; thêm cột ở lượt nếu cần.
 */
export function pbCuaLuot(viec: readonly { preset: number; pb_moc?: number | null }[]): number | null | undefined {
  const ds = viec.filter((r) => r.preset === 1);
  if (!ds.length) return undefined;
  const so = ds.map((r) => r.pb_moc).filter((x): x is number => x != null);
  return so.length ? Math.min(...so) : null;
}
/** Giá trị ghi vào `pb_moc` của dòng mới: bản của lượt, hoặc bản đang dùng (bản gốc → NULL). */
export const pbGhi = (pb: number | null | undefined): number | null => (pb === undefined ? cauHinh('moc_sos').id || null : pb);

/** CAU-HINH-CASE-SOS: việc điền sẵn khác của một mốc lớp thường — cần thì sinh (hồi nếu hệ thống đã rút), hết cần thì rút việc chưa làm. Việc đã xong không đụng. */
function dongBoViecKhac(conn: any, attempt: { id: number; student_id: number }, kinds: readonly string[], coSan: any[], can: boolean, pb: number | null | undefined) {
  const now = nowIso();
  for (const k of kinds) {
    const r = coSan.find((x) => maViecHop(x.kind) === k && !(x.custom_name ?? '').length);
    if (can && !r) {
      conn.prepare(`INSERT INTO sos_coordination_actions (attempt_id, student_id, kind, custom_name, preset, status, created_at, pb_moc) VALUES (?,?,?, NULL, 1, 'pending', ?, ?)`)
        .run(attempt.id, attempt.student_id, k, now, pbGhi(pb));
    } else if (can && r?.status === 'removed' && r.remove_reason_code === 'system_sos_changed') {
      conn.prepare(`UPDATE sos_coordination_actions SET status = 'pending', remove_reason_code = NULL, remove_reason_text = NULL, removed_by = NULL, removed_at = NULL, updated_at = ? WHERE id = ?`).run(now, r.id);
    } else if (!can && r?.status === 'pending') {
      conn.prepare(`UPDATE sos_coordination_actions SET status = 'removed', remove_reason_code = 'system_sos_changed', removed_by = NULL, removed_at = ?, updated_at = ? WHERE id = ?`).run(now, now, r.id);
    }
  }
}
