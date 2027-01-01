import { DS_JSON, THAM_SO_TOI_DA, db, theoLo, theoLoJson } from '../db.ts';
import { banGiaoCaseCho } from './hanChuyenLop.ts';
import { CASE_SAU_THI_SQL, HV_DANG_HOC_SQL, SU_KIEN_TAM_DUNG_SQL, khoangTuSuKien } from '../students/tamDung.ts';
import { nhoTheoId } from '../platform/nguCanhRequest.ts';
import { badRequest, nowIso } from '../util.ts';
import { CASE_DISMISS_REASON_LABEL, KHONG_VIEC_GVCN_SOS, KIND_CHON_BUOC, cotXuLy, hanBaoPhHieuLuc, hanPhanMeeting, hanPhoiHop, hanThemPa, hanViecChinh, ngayTheoGioVN, trangThaiCaseV4, type CaseDismissReason, type ChonSos, type CotXuLy, type TrangThaiCaseV4 } from '../../../shared/domain/index.ts';

/**
 * TRẠNG THÁI CỦA CASE TỪ SOS — chỉ ĐỌC, không import mô-đun nghiệp vụ nào (rulebook v3, đặc tả §3.2 và §8).
 *
 * Tách riêng để `cases.ts`, `effectiveness.ts` và các truy vấn việc cần làm dùng CHUNG một định nghĩa mà không tạo vòng import với
 * `sosAuto.ts` (nơi ghi).
 */

/**
 * Điều kiện SQL "phương án điền sẵn mà chưa ai xác nhận" (Q-V3-3). `alias` là bí danh của `case_interventions` trong truy vấn.
 *
 * MỘT nơi định nghĩa cho hai lời hứa: phương án đó KHÔNG vào hiệu quả (`cases/effectiveness.ts`) và KHÔNG sinh nghĩa vụ cập nhật tuần
 * hay xem lại kết quả (`worklist/*`). Mỗi truy vấn tự viết một kiểu là cách một trong hai lời hứa bị vỡ âm thầm.
 */
/**
 * OV-13a (rà #406): CASE THẬT = không phải Case tạm (`tam = 0`). Case tạm (lượt Mock FT chưa chốt) chỉ hiện ở hồ sơ HV / Ngăn Case / panel một em —
 * KHÔNG vào bất kỳ số đếm nào (Case mở, Đang làm, Thiếu PA, Tổng hợp, Tổng quan, Học viên & Lớp, hồ sơ lớp / GV, Danh sách Case). MỘT điều kiện cho mọi câu đếm.
 */
export const CASE_THAT = (sc = 'sc') => `${sc}.tam = 0`;

export const UNCONFIRMED_PRESET = (alias = 'iv') => `(${alias}.preset = 1 AND ${alias}.confirmed_at IS NULL)`;
export const NOT_UNCONFIRMED_PRESET = (alias = 'iv') => `NOT ${UNCONFIRMED_PRESET(alias)}`;
/**
 * L-1 (PTA 02/12, N92 + N131): MỘT điều kiện "PA còn nợ Kết quả PA" cho Công việc (`cauPaGhiKetQua`) và sổ nghĩa vụ / Bảng vận hành / Phân tích (`obligations`):
 * đang chạy · không chờ duyệt · PA quy chế đã xác nhận · Case chưa xong · HV đang học (Tạm dừng dừng hạn — K3-41) · lộ trình chưa có KQ thi thật (N46 — như Tạm dừng).
 * `iv` / `sc` / `s` = bí danh case_interventions / sos_cases / students của câu gọi.
 */
export const PA_NO_KET_QUA = (iv = 'iv', sc = 'sc', s = 's') => `${iv}.status IN ('planned', 'started') AND COALESCE(${iv}.approval_state, '') != 'pending' AND ${NOT_UNCONFIRMED_PRESET(iv)}
  AND ${sc}.status != 'done' AND ${HV_DANG_HOC_SQL(s)} AND NOT ${CASE_SAU_THI_SQL(sc, `${s}.id`)}`;
/**
 * N157 (chủ SP 09/12): PA ĐANG CHẠY cho trần "tối đa 3 PA / Case" — mở (chưa xong / huỷ), không phải PA máy gán chưa xác nhận (quy chế / Bổ trợ chờ).
 * Đề xuất chờ Head duyệt có tính (duyệt xong là chạy — không vượt trần sau duyệt); PA đang chờ được thay (`superseded_by`: Đổi PA / Giữ PA của tôi chờ Head) không tính — PA thay nó đã chiếm chỗ.
 */
export const PA_DANG_CHAY = (iv = 'iv') => `(${iv}.status IN ('planned', 'started') AND ${iv}.closed_reason IS NULL AND ${iv}.superseded_by IS NULL AND ${NOT_UNCONFIRMED_PRESET(iv)})`;
export const TOI_DA_PA_CHAY = 3;
export const LY_DO_DU_PA = `Đủ ${TOI_DA_PA_CHAY} PA đang chạy — hoàn thành hoặc xoá một PA trước.`;
/** Số PA đang chạy của Case (trừ PA `boQua`) — một câu. */
export function soPaDangChay(caseId: number, boQua: number | null = null): number {
  return (db().prepare(`SELECT COUNT(*) n FROM case_interventions iv WHERE iv.case_id = ? AND iv.id IS NOT ? AND ${PA_DANG_CHAY('iv')}`).get(caseId, boQua) as any).n;
}
/** OV-13b: PA gốc đang chờ Quản lý duyệt "Đề xuất PA khác" — `superseded_by` trỏ PA mới chờ duyệt, PA gốc chưa khép (khép khi duyệt). */
export const CHO_DOI_PA = (alias = 'iv') => `(${alias}.superseded_by IS NOT NULL AND ${alias}.closed_reason IS NULL)`;
export const choDoiPa = (iv: { superseded_by?: number | null; closed_reason?: string | null }) => iv.superseded_by != null && !iv.closed_reason;

/**
 * PA THEO QUY CHẾ DO MÁY GÁN mà CHƯA có kết quả tuần nào (S4-1, S08 bản 28/09). Máy gán ⇔ `preset = 1 AND confirmed_by IS NULL`.
 * Dùng cho: đồng bộ theo mức SOS mới nhất, huỷ khi "Không cần theo dõi", huỷ khi sửa điểm thành đạt. Có kết quả tuần rồi = việc thật.
 */
/**
 * SOS-TAM-PA (chủ SP 11/11): PA CỦA GV đang mở trên Case — không phải PA quy chế / Bổ trợ, đã duyệt (hoặc không cần duyệt), chưa khép. Lúc SOS chốt so loại
 * với PA quy chế: trùng → PA này mang dấu quy chế, không PA mới; khác → việc "Chọn PA". `a` là bí danh `case_interventions`.
 */
export const PA_GV_MO = (a = 'g') => `(${a}.preset = 0 AND ${a}.status IN ('planned', 'started') AND ${a}.closed_reason IS NULL
  AND COALESCE(${a}.approval_state, 'approved') = 'approved' AND ${a}.kind NOT IN ('bo_tro', 'bo_tro_mien_phi'))`;
/**
 * SOS-TAM-PA (Q6): PA trên Case tạm KHÔNG có hạn ghi kết quả tới khi SOS chốt — mọi câu ghi `action_due` của `case_interventions` bọc giá trị bằng biểu thức này
 * (một chỗ, không sót đường: thêm PA, duyệt, ghi kết quả kỳ sau, hoàn tác, sửa ngày bắt đầu). Chốt → `hanKqLucChot` đặt hạn từ ngày chốt.
 */
export const HAN_KQ_NGOAI_TAM = (gt = '?') => `CASE WHEN EXISTS (SELECT 1 FROM sos_cases t_k WHERE t_k.id = case_interventions.case_id AND t_k.tam = 1) THEN NULL ELSE ${gt} END`;

/**
 * N331: PA ĐANG CHẠY mà GV chọn Chạy thêm / Thay / Giữ — đã duyệt, chưa có lý do khép, không PA quy chế chờ, không Bổ trợ. Khác `PA_DANG_CHAY` (trần 3):
 * PA gốc đang chờ Head đổi vẫn tính, đề xuất chờ duyệt thì không.
 */
export const PA_DE_CHON = (a = 'g') => `(${a}.status IN ('planned', 'started') AND ${a}.closed_reason IS NULL AND ${NOT_UNCONFIRMED_PRESET(a)}
  AND COALESCE(${a}.approval_state, 'approved') = 'approved' AND ${a}.kind NOT IN ('bo_tro', 'bo_tro_mien_phi'))`;
/** Bản JS của `PA_DE_CHON` cho nơi đã nạp PA (nhãn "Chờ chọn PA").
 *  ponytail: chỉ PA của chính Case; HV có Case thứ hai cùng kỹ năng thì nhãn ở bảng vẫn là "Chờ xác nhận PA", panel (`duLieuChonPa`) vẫn hỏi ba ô. */
export const laPaDeChon = (iv: { status: string; kind: string; closed_reason?: string | null; preset?: number | null; confirmed_at?: string | null; approval_state?: string | null }): boolean =>
  (iv.status === 'planned' || iv.status === 'started') && !iv.closed_reason && !(iv.preset === 1 && !iv.confirmed_at)
  && (iv.approval_state ?? 'approved') === 'approved' && iv.kind !== 'bo_tro' && iv.kind !== 'bo_tro_mien_phi';
/** N520: phải CHỌN PA (nhãn "Chọn PA") — còn PA đang chạy mà không PA nào cùng loại PA quy chế đang chờ; cùng loại thì chỉ "Xác nhận PA". */
export function phaiChonPa(ivs: readonly Parameters<typeof laPaDeChon>[0][]): boolean {
  const chay = ivs.filter(laPaDeChon), cho = ivs.find((x) => x.status === 'planned' && !x.closed_reason && x.preset === 1 && !x.confirmed_at);
  return chay.length > 0 && !chay.some((x) => x.kind === cho?.kind);
}
/** N331: id mọi Case của cùng HV, cùng kỹ năng với Case `c` (gồm chính nó) — bí danh `k` cho Case kia. */
export const CASE_CUNG_KY_NANG = (c = 'sc') => `(SELECT ${c}.id UNION SELECT k.id FROM sos_cases k WHERE k.student_id = ${c}.student_id AND k.status != 'done' AND COALESCE(k.topic, k.category) = COALESCE(${c}.topic, ${c}.category))`;
/** N331: PA "Được thay" ở MT mới, còn nợ Kết quả cuối — vẫn `started`, đã có lý do khép. Lần ghi kế là lần cuối. */
export const conNoCuoi = (iv: { status: string; closed_reason?: string | null }): boolean => iv.status === 'started' && iv.closed_reason === 'superseded';
/** Mở lại PA đã khép theo Case: PA "Được thay" (trỏ PA quy chế đã xác nhận) giữ dấu, PA khác hết lý do khép. PA quy chế còn chờ chọn trỏ PA GV = đã gửi Head, không phải "Được thay". */
export const LY_DO_KHI_MO_LAI = `CASE WHEN NOT (preset = 1 AND confirmed_at IS NULL) AND EXISTS (SELECT 1 FROM case_interventions m WHERE m.id = case_interventions.superseded_by AND m.preset = 1 AND m.confirmed_at IS NOT NULL) THEN 'superseded' END`;
/** N331: một Case chỉ còn MỘT PA quy chế chờ — PA chờ của MT trước vừa được trả về (rút / từ chối thẻ Head) mà MT sau đã có PA chờ thì thôi. */
export function donPaChoCu(caseId: number): void {
  const cho = (a: string) => `${UNCONFIRMED_PRESET(a)} AND ${a}.status = 'planned' AND ${a}.kind NOT IN ('bo_tro', 'bo_tro_mien_phi') AND NOT ${CHO_DOI_PA(a)}`;
  db().prepare(`UPDATE case_interventions SET status = 'cancelled', closed_reason = 'dismissed', updated_at = ? WHERE case_id = ? AND ${cho('case_interventions')}
    AND EXISTS (SELECT 1 FROM case_interventions m WHERE m.case_id = case_interventions.case_id AND m.id > case_interventions.id AND ${cho('m')})`).run(nowIso(), caseId);
}

export const PA_QUY_CHE_CHUA_GHI = (a = 'iv') => `(${a}.preset = 1 AND ${a}.confirmed_by IS NULL AND ${a}.status IN ('planned', 'started')
  AND NOT EXISTS (SELECT 1 FROM case_followups f_qc WHERE f_qc.intervention_id = ${a}.id))`;

/**
 * Q28-5 (chủ sản phẩm 28/09): Case SINH TỪ SOS (có PA quy chế) chỉ "Đang xử lý" khi ĐÃ xác nhận nguyên nhân VÀ có một PA do
 * NGƯỜI xác nhận (PA quy chế đã bấm Xác nhận — `confirmed_by` có người — hoặc PA GV tự thêm), chưa huỷ. PA máy gán chưa ai xác
 * nhận không tính. `sc` là bí danh `sos_cases`. MỘT điều kiện cho hàm đồng bộ dưới đây và migrate PR-N1.
 */
/* OV-9: Case nhẹ của em KCK (`kck = 1`) là Case từ SOS dù không có PA quy chế — vẫn chờ xác nhận nguyên nhân (không hạn); có nguyên nhân là đang xử lý. */
export const LA_CASE_SOS = (sc = 'sc') =>
  `((EXISTS (SELECT 1 FROM case_interventions p_s WHERE p_s.case_id = ${sc}.id AND p_s.preset = 1) OR ${sc}.kck = 1) AND COALESCE(${sc}.origin_kind, '') != 'chuyen_cap')`;   // PR-LT2b: Case Final Test không chờ nguyên nhân
/** `LA_CASE_SOS` cho dòng đã đọc (danh sách Case đọc PA một lần). */
export const laCaseSos = (coPaQuyChe: boolean, sc: { kck: number | null; origin_kind: string | null }): boolean => (coPaQuyChe || sc.kck === 1) && sc.origin_kind !== 'chuyen_cap';
/** OV-12c: Case theo lượt MOCK TEST (`sc.attempt_id` là lượt `mock`) — nguyên nhân lấy từ nhận xét + nhóm của ô, không có bước Xác nhận Case. */
export const LA_CASE_MT = (sc = 'sc') => `EXISTS (SELECT 1 FROM assessment_attempts a_mt WHERE a_mt.id = ${sc}.attempt_id AND a_mt.kind = 'mock')`;
export const CASE_SOS_DANG_XU_LY = (sc = 'sc') => `(EXISTS (SELECT 1 FROM case_issues ci_s WHERE ci_s.case_id = ${sc}.id AND ci_s.role = 'primary')
  AND (${sc}.kck = 1 OR EXISTS (SELECT 1 FROM case_interventions p_x WHERE p_x.case_id = ${sc}.id AND p_x.status != 'cancelled'
               AND (COALESCE(p_x.preset, 0) = 0 OR p_x.confirmed_by IS NOT NULL))))`;

/**
 * Đặt lại "Chưa xử lý" / "Đang xử lý" của một Case chưa đóng sau mỗi việc có thể đổi trạng thái (thêm PA, ghi kết quả, xác nhận
 * PA quy chế, xác định nguyên nhân). Case GV tự báo: như cũ — có việc là Đang xử lý. Case từ SOS: theo `CASE_SOS_DANG_XU_LY`.
 * Đây là câu GHI duy nhất của mô-đun này.
 */
export function dongBoTrangThaiCase(caseId: number): void {
  const conn = db();
  /* N83: cột `cho` cùng câu (0 câu thêm) — Case "chờ chuyển" mà bước quá hạn GV cũ giữ vừa xong → về GV mới ngay trong đường ghi. */
  const r = conn.prepare(`SELECT sc.status, CASE WHEN NOT ${LA_CASE_SOS()} OR ${CASE_SOS_DANG_XU_LY()} THEN 'in_progress' ELSE 'open' END AS moi,
      EXISTS (SELECT 1 FROM viec_han_lan h WHERE h.loai IN ('cho_chuyen', 'cho_khep') AND h.viec_id = sc.id) AS cho
    FROM sos_cases sc WHERE sc.id = ?`).get(caseId) as any;
  if (r?.cho) banGiaoCaseCho([caseId]);
  if (!r || r.status === 'done' || r.status === r.moi) return;
  conn.prepare('UPDATE sos_cases SET status = ?, updated_at = ? WHERE id = ?').run(r.moi, new Date().toISOString(), caseId);
}

/** `dongBoTrangThaiCase` cho NHIỀU Case theo lô (PR-CT2, Turso): một câu đọc + tối đa hai câu ghi mỗi lô, không theo số Case. Cùng điều kiện. */
export function dongBoTrangThaiCaseLo(caseIds: readonly number[]): void {
  const conn = db(), luc = new Date().toISOString();
  theoLo([...new Set(caseIds)], (lo, ph) => {
    const doi = conn.prepare(`SELECT sc.id, CASE WHEN NOT ${LA_CASE_SOS()} OR ${CASE_SOS_DANG_XU_LY()} THEN 'in_progress' ELSE 'open' END AS moi,
        EXISTS (SELECT 1 FROM viec_han_lan h WHERE h.loai IN ('cho_chuyen', 'cho_khep') AND h.viec_id = sc.id) AS cho
      FROM sos_cases sc WHERE sc.id IN (${ph}) AND sc.status != 'done'`).all(...lo) as { id: number; moi: string; cho: number }[];
    const cho = doi.filter((r) => r.cho).map((r) => r.id);
    if (cho.length) banGiaoCaseCho(cho);   // N83: cột `cho` cùng câu — 0 câu thêm khi không Case nào chờ
    for (const st of ['in_progress', 'open']) {
      const ids = doi.filter((r) => r.moi === st).map((r) => r.id);
      if (ids.length) conn.prepare(`UPDATE sos_cases SET status = ?, updated_at = ? WHERE status NOT IN ('done', ?) AND id IN (${ids.map(() => '?').join(',')})`).run(st, luc, st, ...ids);
    }
  }, THAM_SO_TOI_DA - 3);
}

export type SosCaseState = {
  /** Case do SOS tự tạo: có (hoặc từng có) phương án điền sẵn. Case tạo tay và Case Normal thì không. */
  fromSos: boolean;
  /** Đã có nhóm nguyên nhân (vấn đề chính). */
  hasCause: boolean;
  /** OV-12c: Case theo lượt Mock Test (`LA_CASE_MT`). */
  laMt: boolean;
  /** OV-12c → MO-TA-CASE (N8): Case MT chưa có mô tả (ô không nhận xét — không bắt buộc) — việc "Mô tả Case", không Báo QL, không chỉ số "chờ nguyên nhân". */
  choNhanXet: boolean;
  /**
   * `Chờ xác nhận Case` (S04, S4-2): Case từ SOS đang mở mà chưa có nguyên nhân — OV-12c: CHỈ Case không phải MT (Progress Test lớp thường,
   * Case nhẹ KCK lớp thường). PR-SOS: không tính khi đang có thẻ "Không cần theo dõi" chờ Quản lý duyệt (T23 — việc đã chuyển sang Quản lý).
   * Báo QL (`awaitingCauseCaseIds`) đếm đúng tập này; ô Tổng quan "Case chờ duyệt" nay theo `xuLyCaseMany` (OV-12d).
   */
  awaitingCause: boolean;
  /** Hạn Xác nhận nguyên nhân / Xác nhận PA — `sos_cases.han_xac_nhan` (`hanXacNhan`: 5 ngày, Gấp / SOS 3: 3). Chỉ có với Case từ SOS. */
  dueOn: string | null;
  /** Đóng vì `Không cần theo dõi` (S05). */
  dismissed: { code: string; label: string; text: string | null } | null;
  /** Thẻ "Không cần theo dõi" đang chờ Quản lý duyệt (S4-5) — `hanDuyet` là hạn của thẻ. */
  choDuyetKhongTheoDoi: { hanDuyet: string | null } | null;
  /** Còn PA quy chế chờ xác nhận (Q28-3). PR-LT2a: PA Bổ trợ KHÔNG tính (nó chạy khi Xác nhận Case, không có "Xác nhận PA"). */
  coPaChoXacNhan: boolean;
  /** OV-13b: PA quy chế chưa xác nhận đang chờ duyệt "Đề xuất PA khác" — Case "Chờ duyệt đổi PA". */
  choDoiPa: boolean;
  /** OV-13a (Q2): Case tạm của lượt Mock FT chưa chốt ("Chờ chốt SOS") — không hạn / việc. */
  tam: boolean;
  /** Đợt 41b: kỹ năng chờ GVCN chọn / chờ Head duyệt bỏ / đã bỏ. */
  chonSos: ChonSos | null;
  /** N355 ③: đang có PA bổ trợ sau Final (`bo_tro_mien_phi`, chỉ `normal/cuoiKhoa.ts` tạo) chạy trong Case. */
  boTroFinal: boolean;
};

/** Điều kiện SQL "case `sc` đang có thẻ Không cần theo dõi chờ duyệt" — MỘT chỗ cho `awaitingCauseCaseIds` và thẻ Báo QL. */
export const CO_THE_KHONG_THEO_DOI = (sc = 'sc') => `EXISTS (SELECT 1 FROM yeu_cau_duyet y_k WHERE y_k.loai = 'khong_theo_doi'
  AND y_k.doi_tuong_loai = 'sos_case' AND y_k.doi_tuong_id = ${sc}.id AND y_k.trang_thai = 'cho')`;

const SOS_STATE_RONG: SosCaseState = { fromSos: false, hasCause: false, laMt: false, choNhanXet: false, awaitingCause: false, dueOn: null, dismissed: null, choDuyetKhongTheoDoi: null, coPaChoXacNhan: false, choDoiPa: false, tam: false, chonSos: null, boTroFinal: false };

/**
 * N364 (chủ SP 23/12): Case chưa có Mô tả thì NGƯỜI chưa chọn / thêm / giữ / đề xuất PA — một câu cho mọi đường. Mô tả theo nhận xét MT cũng là có.
 * Đường máy tự làm (thẻ tự duyệt N334, bổ trợ N355, chuyển lên FT) và PA đã chọn từ trước không qua đây.
 */
export const kiemCoMoTa = (st: Pick<SosCaseState, 'hasCause'>): void => { if (!st.hasCause) throw badRequest('Viết Mô tả Case trước rồi mới chọn PA.'); };

/** Case MT còn việc của GV: chưa có mô tả (Mô tả Case), hoặc có PA quy chế chờ (Xác nhận PA / Chọn PA) — như `choNhanXet`, `coPaChoXacNhan` dưới. */
export const CHO_GV_LAM = (sc = 'sc') => `(NOT EXISTS (SELECT 1 FROM case_issues ci_g WHERE ci_g.case_id = ${sc}.id AND ci_g.role = 'primary')
  OR EXISTS (SELECT 1 FROM case_interventions iv_g WHERE iv_g.case_id = ${sc}.id AND ${UNCONFIRMED_PRESET('iv_g')} AND iv_g.status = 'planned' AND iv_g.kind != 'bo_tro' AND NOT ${CHO_DOI_PA('iv_g')}))`;

/** Trạng thái SOS của NHIỀU Case một lượt (PR-HVL): một câu SELECT (một tham số JSON — S5), không hỏi từng Case. Case không tồn tại → trạng thái rỗng. */
export function sosCaseStateMany(caseIds: readonly number[]): Map<number, SosCaseState> {
  const out = new Map<number, SosCaseState>();
  const conn = db();
  theoLoJson(caseIds, (json) => {
    const rows = conn.prepare(`SELECT sc.id, sc.status, sc.dismiss_reason_code, sc.dismiss_reason_text, sc.han_xac_nhan, sc.tam, sc.chon_sos,
      ${LA_CASE_SOS('sc')} AS from_sos, ${LA_CASE_MT('sc')} AS la_mt,
      EXISTS (SELECT 1 FROM case_issues WHERE case_id = sc.id AND role = 'primary') AS has_cause,
      EXISTS (SELECT 1 FROM case_interventions iv WHERE iv.case_id = sc.id AND ${UNCONFIRMED_PRESET('iv')} AND iv.status = 'planned' AND iv.kind != 'bo_tro' AND NOT ${CHO_DOI_PA('iv')}) AS pa_cho,
      EXISTS (SELECT 1 FROM case_interventions iv WHERE iv.case_id = sc.id AND ${UNCONFIRMED_PRESET('iv')} AND iv.status = 'planned' AND ${CHO_DOI_PA('iv')}) AS doi_cho,
      EXISTS (SELECT 1 FROM case_interventions iv WHERE iv.case_id = sc.id AND iv.kind = 'bo_tro_mien_phi' AND iv.status IN ('planned','started')) AS bo_final,
      (SELECT y.han_duyet FROM yeu_cau_duyet y WHERE y.loai = 'khong_theo_doi' AND y.doi_tuong_loai = 'sos_case' AND y.doi_tuong_id = sc.id
          AND y.trang_thai = 'cho' ORDER BY y.id DESC LIMIT 1) AS han_the,
      ${CO_THE_KHONG_THEO_DOI('sc')} AS co_the
    FROM sos_cases sc WHERE sc.id IN (${DS_JSON})`).all(json) as any[];
    for (const c of rows) {
      const fromSos = !!c.from_sos;
      const hasCause = !!c.has_cause;
      const coThe = !!c.co_the && c.status !== 'done';
      const laMt = !!c.la_mt;
      const cho = fromSos && c.status !== 'done' && !hasCause && !coThe;
      out.set(c.id as number, {
        fromSos, hasCause, laMt,
        choNhanXet: cho && laMt,
        awaitingCause: cho && !laMt,
        dueOn: fromSos ? c.han_xac_nhan ?? null : null,
        dismissed: c.dismiss_reason_code
          ? { code: c.dismiss_reason_code, label: CASE_DISMISS_REASON_LABEL[c.dismiss_reason_code as CaseDismissReason] ?? c.dismiss_reason_code, text: c.dismiss_reason_text ?? null }
          : null,
        choDuyetKhongTheoDoi: coThe ? { hanDuyet: c.han_the ?? null } : null,
        coPaChoXacNhan: !!c.pa_cho && c.status !== 'done',
        choDoiPa: !!c.doi_cho && c.status !== 'done',
        tam: !!c.tam && c.status !== 'done',
        chonSos: c.chon_sos ?? null,
        boTroFinal: !!c.bo_final && c.status !== 'done',
      });
    }
  });
  return out;
}

/** Một Case — MỘT định nghĩa với `sosCaseStateMany`. */
export function sosCaseState(caseId: number): SosCaseState {
  return sosCaseStateMany([caseId]).get(caseId) ?? { ...SOS_STATE_RONG };
}

/** Trong tập Case cho trước, những Case đang `Chờ xác nhận Case` (một truy vấn cho cả tập, không hỏi từng Case). MỘT định nghĩa. OV-12c: không Case MT. */
export function awaitingCauseCaseIds(caseIds: number[]): number[] {
  const out: number[] = [];
  theoLoJson(caseIds, (json) => {
    out.push(...(db()
      .prepare(
        `SELECT sc.id FROM sos_cases sc
          WHERE sc.id IN (${DS_JSON}) AND sc.status != 'done'
            AND ${LA_CASE_SOS('sc')} AND NOT ${LA_CASE_MT('sc')}
            AND NOT EXISTS (SELECT 1 FROM case_issues ci WHERE ci.case_id = sc.id AND ci.role = 'primary')
            AND NOT ${CO_THE_KHONG_THEO_DOI('sc')}
          ORDER BY sc.id`,
      )
      .all(json) as any[]).map((r) => r.id as number));
  });
  return out;
}

/**
 * Đợt 62b (N539 ③): ngày Case `sc` hết PA — không PA nào chưa khép; NULL = còn PA, chưa từng có PA, hoặc không phải thêm PA. Đã có PA xong thì chỉ tính khi
 * Case chưa có hướng xử lý, không phải Case nhẹ / tạm, HV đang học và chưa đạt lại (đạt rồi, hoặc PA bổ trợ đã chạy hết khoá, thì việc tiếp là Chốt Case), không thẻ nào của Case hay PA đang chờ Head; chỉ có PA đã huỷ thì như Case chưa có PA.
 * PA huỷ không có `completed_date` → ngày sửa cuối (giờ VN). MỘT định nghĩa cho Công việc, hồ sơ HV, Case, Tổng quan; ghép cột, không thêm câu.
 * Đợt 85b: hỏi "còn PA đang chạy" trước (phần lớn Case dừng ở đó), rồi mới gộp PA.
 */
export const HET_PA_SQL = (sc = 'sc') => `CASE WHEN NOT EXISTS (SELECT 1 FROM case_interventions iv_c WHERE iv_c.case_id = ${sc}.id AND iv_c.status IN ('planned', 'started')) THEN (SELECT CASE WHEN COUNT(*) > 0 AND (SUM(iv_h.status = 'completed') = 0 OR (
      ${sc}.status != 'done' AND ${sc}.kck = 0 AND ${sc}.tam = 0 AND ${sc}.disposition IS NULL AND COALESCE(${sc}.sos_level, 1) > 0
      AND COALESCE(SUM(iv_h.closed_reason = 'het_moc' AND iv_h.moc_quy_che IN ('den_cuoi_khoa', 'mini_test')), 0) = 0
      AND NOT EXISTS (SELECT 1 FROM students s_h WHERE s_h.id = ${sc}.student_id AND s_h.status != 'active')
      AND COALESCE((SELECT m_h.kind FROM case_milestones m_h WHERE m_h.case_id = ${sc}.id AND m_h.kind IN ('opened', 'repeat', 'passed', 'overall_dat') ORDER BY m_h.id DESC LIMIT 1), '') NOT IN ('passed', 'overall_dat')
      AND NOT EXISTS (SELECT 1 FROM yeu_cau_duyet y_h WHERE y_h.trang_thai = 'cho' AND ((y_h.doi_tuong_loai = 'sos_case' AND y_h.doi_tuong_id = ${sc}.id)
        OR (y_h.doi_tuong_loai = 'intervention' AND y_h.doi_tuong_id IN (SELECT i_h.id FROM case_interventions i_h WHERE i_h.case_id = ${sc}.id))))))
    THEN MAX(COALESCE(iv_h.completed_date, date(iv_h.updated_at, '+7 hours'), date(iv_h.created_at, '+7 hours'))) END
  FROM case_interventions iv_h WHERE iv_h.case_id = ${sc}.id) END`;

/**
 * OV-12d: nhóm Xử lý (Chờ duyệt · Đang xử lý · xong / huỷ) — MỘT luật cho cột Tổng hợp và ô Tổng quan "Case chờ duyệt" / "quá hạn". `XU_LY_COT_SQL` là
 * các cột cần (bí danh `sc` = `sos_cases`) để nơi đã có câu SELECT riêng (Tổng hợp) ghép vào câu của mình, không thêm câu; `xuLyCuaDong` tính từ một dòng.
 * Trạng thái theo `trangThaiCaseV4` (cùng đầu vào `sosCaseStateMany`) + PA đang theo dõi (`cotXuLy`). `quaHan` (chỉ khi Chờ duyệt) = việc tiếp có hạn đã
 * qua: hạn Xác nhận Case / Mô tả Case / Xác nhận PA (`han_xac_nhan`), hoặc hạn Thêm PA (`hanThemPa`) khi Case chưa có PA nào hoặc đã hết PA.
 */
export const XU_LY_COT_SQL = `sc.id, sc.status, sc.han_xac_nhan, sc.dismiss_reason_code, sc.system_close_reason, sc.detected_at, sc.created_at, sc.urgency, sc.sos_level, sc.kck, sc.tam, sc.chon_sos, sc.han_them_pa,
  ${LA_CASE_SOS('sc')} AS from_sos, ${LA_CASE_MT('sc')} AS la_mt,
  EXISTS (SELECT 1 FROM case_issues ci WHERE ci.case_id = sc.id AND ci.role = 'primary') AS has_cause,
  EXISTS (SELECT 1 FROM case_interventions iv WHERE iv.case_id = sc.id AND ${UNCONFIRMED_PRESET('iv')} AND iv.status = 'planned' AND iv.kind != 'bo_tro' AND NOT ${CHO_DOI_PA('iv')}) AS pa_cho,
      EXISTS (SELECT 1 FROM case_interventions iv WHERE iv.case_id = sc.id AND ${UNCONFIRMED_PRESET('iv')} AND iv.status = 'planned' AND ${CHO_DOI_PA('iv')}) AS doi_cho,
  EXISTS (SELECT 1 FROM case_interventions iv WHERE iv.case_id = sc.id AND iv.status != 'cancelled') AS co_pa, ${HET_PA_SQL()} AS het_pa,
  EXISTS (SELECT 1 FROM case_interventions iv WHERE iv.case_id = sc.id AND iv.status IN ('planned', 'started') AND ${NOT_UNCONFIRMED_PRESET('iv')}
    AND COALESCE(iv.approval_state, 'approved') = 'approved') AS pa_theo_doi,
  ${CO_THE_KHONG_THEO_DOI('sc')} AS co_the`;

export function xuLyCuaDong(r: any, homNay: string): { cot: CotXuLy; quaHan: boolean; /** UX-2 (2): hạn của việc tiếp (Thêm PA hoặc `han_xac_nhan`). */ han: string | null;
  /** OV-15h1: trạng thái v4 + có PA chưa huỷ (hết PA mà phải thêm = không có, Đợt 62b) — phân rã "Case chưa chốt PA" (C23). */ k: TrangThaiCaseV4; coPa: boolean } {
  const tt = trangThaiCaseV4({
    status: r.status, fromSos: !!r.from_sos, hasCause: !!r.has_cause, laMt: !!r.la_mt, dismissed: !!r.dismiss_reason_code, systemClosed: !!r.system_close_reason,
    choDuyetKhongTheoDoi: !!r.co_the && r.status !== 'done', coPaChoXacNhan: !!r.pa_cho, hanXacNhan: r.han_xac_nhan ?? null, choDoiPa: !!r.doi_cho, tam: !!r.tam, chonSos: r.chon_sos ?? null,
  }, homNay);
  const cot = cotXuLy(tt.k, !!r.pa_theo_doi);
  const hanPa = tt.k === 'dang-lam' && (!r.co_pa || r.het_pa) ? hanThemPa(r) : null;
  return { cot, quaHan: cot === 'choDuyet' && (tt.t === 'qua-han' || (!!hanPa && hanPa < homNay)), han: hanPa ?? r.han_xac_nhan ?? null, k: tt.k, coPa: !!r.co_pa && !r.het_pa };
}

/** `xuLyCuaDong` cho NHIỀU Case — một câu mỗi lô (`theoLo`). */
export function xuLyCaseMany(caseIds: readonly number[], homNay: string): Map<number, ReturnType<typeof xuLyCuaDong>> {
  /* OV-15h1: nhớ theo Case trong request (GET) — Tổng quan QL hỏi lại cùng các Case ở Case chưa chốt PA, quá hạn, phân rã. */
  const dong = nhoTheoId(`xu-ly:${homNay}:`, [...caseIds], (thieu) => {
    const m = new Map<number, ReturnType<typeof xuLyCuaDong>[]>();
    theoLoJson(thieu, (json) => {
      for (const r of db().prepare(`SELECT ${XU_LY_COT_SQL} FROM sos_cases sc WHERE sc.id IN (${DS_JSON})`).all(json) as any[]) m.set(r.id as number, [xuLyCuaDong(r, homNay)]);
    });
    return m;
  });
  return new Map([...dong].map(([id, [x]]) => [id, x]));
}

/** Điểm của lượt sửa thành đạt / Overall đạt khi GV CHƯA chọn → PA chờ của chính lượt đó rút (`score_fixed`), PA đang chạy giữ nguyên. */
export function rutPaChoCuaLuot(caseIds: readonly number[], attemptId: number): void {
  for (const caseId of caseIds) {
    const n = db().prepare(`UPDATE case_interventions SET status = 'cancelled', closed_reason = 'score_fixed', updated_at = ? WHERE case_id = ? AND moc_tu_luot = ?
        AND ${UNCONFIRMED_PRESET('case_interventions')} AND status = 'planned' AND NOT ${CHO_DOI_PA('case_interventions')}`).run(nowIso(), caseId, attemptId).changes;
    if (n) dongBoTrangThaiCase(caseId);
  }
}

/** N434: mốc tính hạn việc chính SOS của lượt `a.id` = lúc bước đầu tiên chạy — không tính dòng chọn và bước đang chờ duyệt bỏ; chưa mở tuyến → lúc SOS chốt.
 *  N541 ③: lượt về tạm rồi chốt lại → lần chốt mới (dòng `chot_lai`). */
export const SOS_LUC = `(SELECT MAX(COALESCE(MIN(CASE WHEN x.kind != 'chon_buoc_sos' AND x.remove_reason_code IS NOT 'cho_duyet_bo' THEN x.created_at END),
    MIN(CASE WHEN x.kind != 'chon_buoc_sos' THEN x.created_at END), MIN(x.created_at)),
    COALESCE((SELECT MAX(l_.luc) FROM viec_giao_lan l_ WHERE l_.loai = 'sos' AND l_.ref_id = a.id AND l_.truong = 'chot_lai'), '')) FROM sos_coordination_actions x WHERE x.attempt_id = a.id)`;
/** N479: mọi bước của lượt `a` (cùng tập `CON_TONG`) `[loại, mã, sinh lúc, hạn chọn, hạn ghi / bản chụp, đã bỏ]` + khoảng Tạm dừng của HV — cho `hanCha`, trong chính câu đang đọc. */
export const BUOC_HAN = `(SELECT json_group_array(json(b_)) FROM (
    SELECT json_array('gvcn', x.kind, x.created_at, x.han_chon, x.pb_moc, x.status = 'removed' AND x.remove_reason_code IS NOT 'system_theo_cha') AS b_ FROM sos_coordination_actions x
      WHERE x.attempt_id = a.id AND x.kind NOT IN (${[...KHONG_VIEC_GVCN_SOS, KIND_CHON_BUOC].map((k) => `'${k}'`).join(', ')})
    UNION ALL SELECT json_array('hop', mp.phan, mp.tao_luc, mp.han_chon, NULL, x.status = 'removed' OR mp.trang_thai = 'bo') FROM sos_coordination_actions x JOIN meeting_phan mp ON mp.phoi_hop_id = x.id WHERE x.attempt_id = a.id
    UNION ALL SELECT json_array('ph', NULL, v.tao_luc, v.han_chon, v.han, v.trang_thai = 'bo') FROM sos_coordination_actions x JOIN viec_bao_ph v ON v.phoi_hop_id = x.id WHERE x.attempt_id = a.id
    UNION ALL SELECT json_array('tay', NULL, NULL, t.due_date, NULL, t.progress = 'stopped') FROM tasks t WHERE t.cha_loai = 'sos' AND t.cha_id = a.id)) AS buoc_han, ${SU_KIEN_TAM_DUNG_SQL('a.student_id')} AS dung`;
/** Hạn mặc định việc chính từ dòng có `SOS_LUC` + `BUOC_HAN`: bước muộn nhất (`hanViecChinh`), từng bước cùng hàm hạn với việc đó. */
export const hanCha = (r: { sos_luc: string | null; buoc_han: string; dung: string | null }): string | null => {
  const khoang = khoangTuSuKien(r.dung);
  return hanViecChinh(r.sos_luc, (JSON.parse(r.buoc_han) as [string, string, string, string | null, any, number][]).map(([loai, ma, tao, chon, them, bo]) => ({ daBo: !!bo,
    han: loai === 'gvcn' ? hanPhoiHop(ma, tao, chon, them) : loai === 'ph' ? hanBaoPhHieuLuc(them, 'sos', khoang, chon, tao) : loai === 'hop' ? chon ?? hanPhanMeeting(ma, ngayTheoGioVN(tao) ?? tao, false) : chon })));
};
/** N434 Q3: dòng `x` là dòng chọn của lượt ĐÃ mở tuyến (còn `pending` chỉ vì chờ duyệt bước bỏ) — không là việc, không hạn, không vào số đếm. */
export const CHON_DA_MO = (x: string): string => `(${x}.kind = 'chon_buoc_sos' AND EXISTS (SELECT 1 FROM sos_coordination_actions bc WHERE bc.attempt_id = ${x}.attempt_id AND bc.preset = 1 AND bc.kind != 'chon_buoc_sos'))`;
/** N434: dòng chọn của lượt `a` CHƯA mở tuyến → `[id, created_at, han_chon]` (JSON), không có → NULL. Lúc đó việc chính = việc chọn bước: cùng hạn, theo GVCN lớp đang học. */
export const CHUA_CHON = `(SELECT json_array(x.id, x.created_at, x.han_chon) FROM sos_coordination_actions x WHERE x.attempt_id = a.id AND x.kind = 'chon_buoc_sos' AND x.status = 'pending' AND NOT ${CHON_DA_MO('x')})`;
