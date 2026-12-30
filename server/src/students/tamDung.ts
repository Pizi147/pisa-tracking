import { db, theoLo } from '../db.ts';
import { nho } from '../platform/nguCanhRequest.ts';
import { mondayOf } from '../platform/week.ts';
import { CHUONG_TRINH_CO_SAN, CO_DIEM_SQL, LAN_QUAY_LAI_SQL, LUA_CHON_SAU_THI } from '../../../shared/domain/index.ts';
import { MOC_N199_SQL } from '../fasttrack/mocN199.ts';

/** PR-Dọn (Task 9b): dòng `students` của một em, nhớ trong request GET — hồ sơ HV đọc ba lần (đầu hồ sơ, bảng kỹ năng, khối lớp học). */
/* N224 ⑦: `viec_tt_cuoi` = việc trạng thái cuối (`VIEC_CUOI_SQL`) tính trong câu này — cờ Hoàn tác của hồ sơ không thêm câu. */
export const dongHocVien = (id: number): any => nho(`hv:${id}`, () => db().prepare(`SELECT s.*, ${VIEC_CUOI_SQL('s.id')} AS viec_tt_cuoi FROM students s WHERE s.id = ?`).get(id) ?? null);

/**
 * N224 ⑦ (bấm nhầm, chủ SP): VIỆC TRẠNG THÁI CUỐI của em (nhật ký `student.status` / Học lại / Hoàn tác / chuyển lớp) thành MỘT cột JSON trong câu đang đọc
 * (`dongHocVien`, danh sách Lưu trữ) hoặc câu riêng (`viecTrangThaiCuoi`). Đọc lại bằng `docViecCuoi`.
 */
/** Hành động đổi trạng thái học (dòng cuối quyết định Hoàn tác). */
export const HANH_DONG_TRANG_THAI = `'student.status', 'student.rejoin', 'student.rejoin_undo', 'student.finish_undo', 'student.pause_undo', 'student.resume_undo', 'student.transfer'`;
export const VIEC_CUOI_SQL = (sid: string) => `(SELECT json_array(a_.action, a_.actor_user_id, a_.before_json, a_.after_json, a_.created_at) FROM audit_logs a_
  WHERE a_.entity_type = 'student' AND a_.entity_id = ${sid} AND a_.action IN (${HANH_DONG_TRANG_THAI}) ORDER BY a_.id DESC LIMIT 1)`;
/**
 * N539 ①: TRONG tx, HV vừa Hoàn tác Quay lại học (mọi cách) và lại Tạm dừng → các dòng nhật ký trạng thái SAU lần Tạm dừng đánh dấu đã hoàn tác (`…_hoan_tac`, vẫn đọc được) để lần Tạm
 * dừng lại là việc cuối: Hoàn tác tiếp được, trả đủ việc của chính lần đó.
 */
export function veLanTamDung(sid: number): void {
  db().prepare(`UPDATE audit_logs SET action = action || '_hoan_tac' WHERE entity_type = 'student' AND entity_id = ?1 AND action IN (${HANH_DONG_TRANG_THAI})
      AND id > (SELECT MAX(id) FROM audit_logs WHERE entity_type = 'student' AND entity_id = ?1 AND action = 'student.status' AND json_extract(after_json, '$.status') = 'inactive')`).run(sid);
}
export type ViecCuoi = { action: string; actor: number | null; before: any; after: any; luc: string };
export function docViecCuoi(j: string | null | undefined): ViecCuoi | null {
  if (!j) return null;
  try {
    const [action, actor, b, a, luc] = JSON.parse(j) as [string, number | null, string | null, string | null, string];
    return { action, actor: actor ?? null, before: JSON.parse(b ?? 'null'), after: JSON.parse(a ?? 'null'), luc };
  } catch { return null; }
}
export type LoaiHoanTac = 'tam_dung' | 'ket_thuc' | 'quay_lai';
/**
 * Nút Hoàn tác CỐ ĐỊNH (dòng Lưu trữ, hồ sơ — không giới hạn giờ): việc cuối còn đảo được bằng `hoanTacTamDung` / `hoanTacKetThuc` / `hoanTacQuayLai` (cùng điều kiện
 * 409 của chúng). Không cho: việc cuối đã là một lần Hoàn tác, chuyển lớp, việc của Bước tiếp (hoàn tác ở panel Bước tiếp). Quyền: `quyenHoanTac`. Không đọc DB.
 */
export function loaiHoanTac(status: string, c: ViecCuoi | null): LoaiHoanTac | null {
  const a = c?.after; const b = c?.before;
  if (c?.action === 'student.rejoin_undo') return status === 'finished' && a?.veKetThuc ? 'ket_thuc' : null;   // Hoàn tác Học lại đưa em về lần Kết thúc học — vẫn đảo được
  if (!c || c.action.endsWith('_undo') || a?.buocTiep) return null;
  if (c.action === 'student.rejoin') return status === 'active' && a?.quayLai ? 'quay_lai' : null;
  if (c.action !== 'student.status' || a?.status !== status) return null;
  if (status === 'inactive') return a.tuKetThuc || (b?.status === 'active' && Array.isArray(a.ghiDanhDung)) ? 'tam_dung' : null;
  if (status === 'finished') return Array.isArray(a.ghiDanhDong) ? 'ket_thuc' : null;
  return b?.status === 'inactive' ? 'quay_lai' : null;
}

/**
 * PR-S6F-a (Q2): MỘT điều kiện SQL "em ĐANG HỌC" cho nợ điểm và các số tính cho giáo viên — Tạm dừng, Kết thúc học, đã lưu trữ đều
 * không sinh nợ, không vào badge "n bài chờ chấm", Lịch Test, bảng Phân tích GV (Chấm điểm, Xử lý vi phạm). `s` là bí danh `students`.
 */
export const HV_DANG_HOC_SQL = (s: string) => `${s}.status = 'active' AND ${s}.archived_at IS NULL`;
/** `kemTamDung`: thêm em Tạm dừng chưa lưu trữ (dữ liệu trước P7 — bảng điểm lớp, như `LUOT_HIEN_TAI_SQL`). */
const EM_DANG_HOC_SQL = (s: string, kemTamDung: boolean) => `${HV_DANG_HOC_SQL(s)}${kemTamDung ? ` OR (${s}.status = 'inactive' AND ${s}.archived_at IS NULL)` : ''}`;
/**
 * LƯU TRỮ (chủ SP 26/11, THAY ngoại lệ N71 "em dừng vẫn nợ ô thi trước ngày dừng"): em vào Lưu trữ (Tạm dừng / Kết thúc học) → MỌI ô chấm của em thôi là
 * việc, không tính quá hạn, không vào sổ; em Quay lại học / Học lại KHÔNG mở lại ô cũ — chỉ ô thi từ tuần quay lại trở đi. Mốc = lần quay lại gần nhất
 * (`LAN_QUAY_LAI_SQL`). `sid` = biểu thức id em — câu con, không thêm câu.
 */
export const QUAY_LAI_SQL = (sid: string) => LAN_QUAY_LAI_SQL(sid);
/**
 * N539 ①: trong các ô `kyNang` của lượt, ô có điểm TRƯỚC ngày HV quay lại học → điểm cũ, lưu lại hay sửa cũng không sinh Case / việc SOS. Điểm không có ngày = nhập trước khi có cột.
 * Cùng ngày thì tính là mới: tín hiệu đã nối Case cũ vẫn chặn sinh lại. Ô đang có Case mở (HV quay lại trước Đợt 62, Case còn chạy) thì không tính là cũ: chỉ chặn sinh mới.
 */
export const oDiemTruocQuayLai = (a: { id: number; student_id: number }, kyNang: readonly string[]): ReadonlySet<string> => new Set(!kyNang.length ? [] : (db().prepare(
  `SELECT skill FROM assessment_scores WHERE attempt_id = ? AND skill IN (SELECT value FROM json_each(?)) AND COALESCE(nhap_dau_ngay, '') < ${LAN_QUAY_LAI_SQL('?')}
      AND NOT EXISTS (SELECT 1 FROM case_signals g JOIN sos_cases c ON c.id = g.case_id AND c.status != 'done' WHERE g.attempt_id = assessment_scores.attempt_id AND g.skill = assessment_scores.skill)`)
  .all(a.id, JSON.stringify(kyNang), a.student_id) as { skill: string }[]).map((r) => r.skill));
/** Ô có tuần thi `tuan` còn là việc chấm của em: em không trong Lưu trữ, và ô không thi trước tuần em quay lại học (`quayLai` = `QUAY_LAI_SQL`). */
export const oConNoKhiDung = (archivedAt: string | null | undefined, tuan: string | null | undefined, quayLai: string | null | undefined): boolean =>
  !archivedAt && !(quayLai && tuan && tuan.slice(0, 10) < mondayOf(String(quayLai).slice(0, 10)));

/**
 * Lỗi chủ SP 28/10: MỘT điều kiện SQL "LƯỢT HIỆN TẠI" cho mọi danh sách hiện tại (bảng điểm lớp, Lịch / Chấm / Kế hoạch Test, Công việc, Tổng quan…):
 *   · em đang học (`HV_DANG_HOC_SQL` — Tạm dừng, Kết thúc học = Lưu trữ ẩn hết, chủ SP 26/11; `kemTamDung`: bảng điểm lớp giữ em Tạm dừng CHƯA lưu trữ như cũ);
 *   · lượt thuộc lộ trình MỚI NHẤT của em CÙNG LOẠI (học lại = mọi thứ reset; FT `route` có giá trị và khoá lớp thường `route IS NULL` chạy song song được);
 *   · lượt còn là kế hoạch (`LUOT_CON_KE_HOACH_SQL`: MT chưa làm của lộ trình đã có kết quả thi thật không còn).
 * Lượt cũ, em ngừng học chỉ còn ở hồ sơ HV, Lưu trữ, Báo cáo — không xoá / huỷ gì. Ô cũ không mở lại khi quay lại học: lọc từng ô (`oConNoKhiDung`).
 * `a` bí danh `assessment_attempts`, `s` bí danh `students` (cùng em).
 */
export const LUOT_HIEN_TAI_SQL = (a: string, s: string, kemTamDung = false) =>
  `(${EM_DANG_HOC_SQL(s, kemTamDung)}) AND ${LUOT_LO_TRINH_CUOI_SQL(a)} AND ${LUOT_CON_KE_HOACH_SQL(a)}`;
/** Lượt `a` từng có tuần test không muộn hơn `ngay` rồi bị dời: mọi đường dời / bỏ lịch (dời tay, "-", đổi mốc lớp) ghi mã tuần cũ vào nhật ký lịch. */
const DA_TUNG_TOI_SQL = (a: string, ngay: string) => `EXISTS (SELECT 1 FROM attempt_schedule_history hl JOIN report_periods pl ON pl.code = hl.old_value
       WHERE hl.attempt_id = ${a}.id AND pl.week_start <= ${ngay})`;
/** Lúc HV rời lộ trình `cyo` sang `cyn`; N558: `cyn` mở trước `cyo` = HV đã về lộ trình cũ → ngày `cyo` đóng. */
const LUC_ROI_LT_SQL = 'IIF(cyn.id < cyo.id, cyo.ended_at, cyn.started_at)';
/** Phần "lộ trình mới nhất" của `LUOT_HIEN_TAI_SQL` — cho câu đã lọc em đang học bằng ghi danh (LEFT JOIN lượt, không có `students`).
 *  Lượt bị thay khi em có lộ trình `seq` lớn hơn CÙNG LOẠI (FT / lớp thường — em học FT vẫn có thể có khoá lớp thường mở song song, `regular.ts`).
 *  LOP-CU (chủ SP 11/11): lượt khoá LỚP THƯỜNG cũ còn ô chờ điểm từ trước ngày khoá mới bắt đầu (`o_cho_tu` ≤ `started_at`) KHÔNG bị thay — Final /
 *  Progress chưa nhập vẫn là việc của GV lớp lúc thi tới khi nhập xong. N476 (chủ SP 25/12 "Giữ như N476"): lượt đó bị DỜI ra sau ngày khoá mới bắt đầu cũng vậy
 *  (`DA_TUNG_TOI_SQL`). Lượt chưa từng có tuần trước ngày đó vẫn bị thay như trước. N199 (chủ SP 10/12): lộ trình FT cũ cùng luật —
 *  MT đã tới tuần test, chờ điểm, ở lại lộ trình cũ và vẫn là việc (trước: bị thay ngay → GV gõ điểm nhầm vào MT1 lộ trình mới) — trừ lộ trình FT kết thúc
 *  trước mốc deploy N199 (`MOC_N199_SQL`): bị thay như trước.
 *  `chat`: chỉ lộ trình mới nhất, không ngoại lệ — nơi hỏi "bài của khoá hiện tại" (MT sắp tới, em chưa có bài ở Kế hoạch Test). */
export const LUOT_LO_TRINH_CUOI_SQL = (a: string, chat = false) =>
  `NOT EXISTS (SELECT 1 FROM learning_cycles cyo JOIN learning_cycles cyn ON cyn.student_id = cyo.student_id AND cyn.seq > cyo.seq
     AND (cyn.route IS NULL) = (cyo.route IS NULL) WHERE cyo.id = ${a}.cycle_id${chat ? '' : `
     AND (${a}.o_cho_tu IS NULL OR (${a}.o_cho_tu > ${LUC_ROI_LT_SQL} AND NOT (cyo.route IS NULL AND ${DA_TUNG_TOI_SQL(a, LUC_ROI_LT_SQL)})) OR (cyo.route IS NOT NULL AND COALESCE(cyo.ended_at, '') < ${MOC_N199_SQL}))`})`;
/**
 * LOP-CU (chủ SP 11/11): lớp của lượt còn sinh việc nhập điểm — lớp đang học, HOẶC lớp đã kết thúc (em cuối chuyển đi):
 *   · lượt lớp thường (Progress, Final, MT0, Checkpoint): việc của GV lớp lúc thi tới khi có điểm, dời / xếp sang tuần nào cũng vậy (N71, N476 chủ SP 25/12 —
 *     thay câu "lượt xếp từ ngày kết thúc không kéo lại" của 11/11);
 *   · MT của lớp Fast Track (`mock`, `mtp`): chỉ khi còn ô chờ điểm từ trước ngày kết thúc (`o_cho_tu` < ngày `finished_at`).
 * Lượt huỷ, ô "-" (lọc ở `skillCells`), HV ngừng học (`LUOT_HIEN_TAI_SQL`) không kéo lại. `a` bí danh `assessment_attempts`, `c` bí danh `classes` của lượt.
 */
export const LOP_CON_VIEC_SQL = (a: string, c: string) => `(${c}.status = 'active' OR ${a}.o_cho_tu < substr(${c}.finished_at, 1, 10) OR ${a}.kind NOT IN ('mock', 'mtp'))`;
/** Lộ trình FT có kết quả thi thật: đủ 4 kỹ năng, "Không thi", hoặc kết quả CŨ (Overall / kết luận chọn tay) — MỘT điều kiện với Bước tiếp
 *  (`loTrinh/buocTiep.ts` `CO_KET_QUA`, `coKetQuaThi`). `c` bí danh `learning_cycles`. */
export const CO_KET_QUA_THI_SQL = (c: string) => `(${c}.thi_that_khong_thi = 1 OR (${c}.thi_that_l IS NOT NULL AND ${c}.thi_that_r IS NOT NULL AND ${c}.thi_that_w IS NOT NULL AND ${c}.thi_that_s IS NOT NULL)
  OR ${c}.outcome_score IS NOT NULL OR COALESCE(${c}.outcome, 'unknown') != 'unknown')`;
/** Cùng nghĩa `CO_KET_QUA_THI_SQL` trên một dòng `learning_cycles` đã nạp — hồ sơ hỏi trước khi chạy câu Bước tiếp (trần câu SQL của `GET /students/:id`). */
export const coKetQuaThi = (c: any): boolean => !!c && (!!c.thi_that_khong_thi || [c.thi_that_l, c.thi_that_r, c.thi_that_w, c.thi_that_s].every((x) => x !== null && x !== undefined)
  || (c.outcome_score ?? null) !== null || (!!c.outcome && c.outcome !== 'unknown'));
/** Luật "thi thật là kết thúc" (PTA Plan 28/10): lộ trình FT có kết quả thi thật mà bước tiếp chưa chọn hoặc là dừng / lộ trình mới — MT chưa làm không còn
 *  là kế hoạch (`LUA_CHON_SAU_THI`: ket_thuc / tam_dung / lo_trinh_moi). Bước tiếp cũ học tiếp (`hoc_tiep`, `hoc_lai`) giữ MT. Không tự đóng lộ trình, không huỷ lượt. `cy` bí danh `learning_cycles`. */
export const DA_THI_THAT_SQL = (cy: string) =>
  `(${cy}.route IS NOT NULL AND ${CO_KET_QUA_THI_SQL(cy)} AND (${cy}.buoc_tiep IS NULL OR ${cy}.buoc_tiep IN (${LUA_CHON_SAU_THI.map((x) => `'${x}'`).join(', ')})))`;
/**
 * N46 (chủ SP 16/11, audit câu 1): việc Case / PA / Phối hợp SOS của lộ trình FT ĐÃ CÓ KQ thi thật (`DA_THI_THAT_SQL`) ẩn khỏi Công việc mọi vai — như em
 * Tạm dừng, không xoá, không đóng Case. Lộ trình mới: lộ trình cũ vẫn "đã thi thật" → việc cũ không hiện lại. Dời lịch thi (chưa có KQ) → việc giữ nguyên.
 * MỘT điều kiện cho Công việc, hồ sơ HV, Tổng quan (cùng câu). Lộ trình của Case: `sc.cycle_id` → lộ trình của lượt (`sc.attempt_id`) → lộ trình FT của em
 * ĐANG CHẠY lúc tạo Case (seq lớn nhất bắt đầu trước ngày tạo) — KHÔNG lấy "lộ trình mới nhất" (sau Lộ trình mới đó là lộ trình chưa thi → Case cũ hiện lại, rà #1788).
 * Lớp thường song song (lộ trình `route IS NULL`) không bị ẩn. `sc` bí danh `sos_cases`, `sid` cột id em.
 */
export const CASE_SAU_THI_SQL = (sc: string, sid: string) => `EXISTS (SELECT 1 FROM learning_cycles cyx WHERE ${DA_THI_THAT_SQL('cyx')} AND cyx.id = COALESCE(${sc}.cycle_id,
  (SELECT ax.cycle_id FROM assessment_attempts ax WHERE ax.id = ${sc}.attempt_id),
  (SELECT cyz.id FROM learning_cycles cyz WHERE cyz.student_id = ${sid} AND cyz.route IS NOT NULL AND substr(cyz.started_at, 1, 10) <= date(${sc}.created_at, '+7 hours')
    ORDER BY cyz.seq DESC LIMIT 1)))`;
/** N46: như `CASE_SAU_THI_SQL` cho việc gắn LƯỢT (Phối hợp SOS) — lộ trình của lượt đã có KQ thi thật. `a` bí danh `assessment_attempts`. */
export const LUOT_SAU_THI_SQL = (a: string) => `EXISTS (SELECT 1 FROM learning_cycles cyx WHERE cyx.id = ${a}.cycle_id AND ${DA_THI_THAT_SQL('cyx')})`;
/** N539 ㉖: lớp của chương trình Quản trị tự đặt — không có việc Trao đổi với PH về bài Test. `lop` = biểu thức id lớp. */
export const LOP_TU_DAT_SQL = (lop: string) => `EXISTS (SELECT 1 FROM classes td_ WHERE td_.id = ${lop} AND td_.programme_code NOT IN (${CHUONG_TRINH_CO_SAN.map((k) => `'${k}'`).join(', ')}))`;
/** NGHI-HOC-LUU-TRU (chủ SP 05/11): lượt vào tệp Excel — lượt CHƯA THI (planned, chưa có điểm) chỉ của em đang học (như màn Kế hoạch Test);
 *  lượt đã thi luôn giữ (lịch sử thật). Một nguồn cho Xuất điểm Test và Xuất kết quả Test. `a` bí danh `assessment_attempts`, `s` bí danh `students`. */
export const LUOT_XUAT_SQL = (a: string, s: string) => `(${a}.status != 'planned' OR ${CO_DIEM_SQL(a)} OR (${HV_DANG_HOC_SQL(s)}))`;
/** Phần "còn là kế hoạch" của `LUOT_HIEN_TAI_SQL`: lượt chưa làm (planned, chưa có điểm) của lộ trình đã thi thật thì không còn — MT đã làm giữ. */
export const LUOT_CON_KE_HOACH_SQL = (a: string) =>
  `(${a}.status != 'planned' OR NOT EXISTS (SELECT 1 FROM learning_cycles cyt WHERE cyt.id = ${a}.cycle_id AND ${DA_THI_THAT_SQL('cyt')}) OR ${CO_DIEM_SQL(a)})`;

export type KhoangTamDung = { tu: string; den: string | null; lyDo: string | null; boiId: number | null };

/**
 * KHOẢNG TẠM DỪNG của nhiều em — MỘT câu (≤ 900 em) trên nhật ký `pause`/`resume` (`setStudentStatus`), ghép cặp theo ngày.
 * Em chưa từng Tạm dừng thì không có khoá. Khoảng đang dừng có `den: null`. Cùng thân với PR-UXF-a (giao kèo đếm tuần học FT, Q1).
 */
export const khoangTamDung = (ids: readonly number[]): Record<number, KhoangTamDung[]> => nho(`tam-dung:${ids.join()}`, () => {   // Đợt 28b: tab Ý thức hỏi cùng HV ba lần
  const kq: Record<number, KhoangTamDung[]> = {};
  theoLo([...new Set(ids)], (lo, ph) => {
    const rows = db().prepare(
      `SELECT student_id, event_type, event_date, detail, created_by FROM journey_events
        WHERE event_type IN ('pause', 'resume') AND student_id IN (${ph}) ORDER BY student_id, event_date, id`,
    ).all(...lo) as any[];
    for (const r of rows) ghepKhoang((kq[r.student_id] ??= []), r);
  });
  for (const k of Object.keys(kq)) if (!kq[Number(k)].length) delete kq[Number(k)];
  return kq;
});
/** Ghép một sự kiện (đã xếp theo ngày, id) vào các khoảng của một em — một luật cho `khoangTamDung` và `khoangTuSuKien`. */
function ghepKhoang(ds: KhoangTamDung[], r: { event_type: string; event_date: string; detail?: string | null; created_by?: number | null }) {
  const cuoi = ds.at(-1);
  if (r.event_type === 'pause') {
    if (!cuoi || cuoi.den !== null) ds.push({ tu: r.event_date, den: null, lyDo: r.detail ?? null, boiId: r.created_by ?? null });
  } else if (cuoi && cuoi.den === null) cuoi.den = r.event_date;
}

/**
 * R1-L2 (rà 24/11): sự kiện Tạm dừng / Quay lại của em `sid` (biểu thức SQL) thành MỘT cột JSON trong câu đang đọc — hạn Trao đổi với PH ở danh sách (Đang theo dõi,
 * panel Phối hợp, Phân tích) tính cùng khoảng với panel (`khoangTamDung`) mà không thêm câu. Đọc lại bằng `khoangTuSuKien`.
 */
export const SU_KIEN_TAM_DUNG_SQL = (sid: string) =>
  `(SELECT json_group_array(json_array(j_.event_date, j_.id, j_.event_type)) FROM journey_events j_ WHERE j_.event_type IN ('pause', 'resume') AND j_.student_id = ${sid})`;
export function khoangTuSuKien(json: string | null | undefined): KhoangTamDung[] {
  const ds: KhoangTamDung[] = [];
  for (const [ngay, , loai] of docSuKien(json)) ghepKhoang(ds, { event_type: loai, event_date: ngay });
  return ds;
}
/** Sự kiện `[ngày, id, loại]` xếp như ORDER BY event_date, id của `khoangTamDung`. */
const docSuKien = (json: string | null | undefined): [string, number, string][] =>
  ((json ? JSON.parse(json) : []) as [string, number, string][]).sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : a[1] - b[1]));

/** Đợt 56 (N529, N531): như `SU_KIEN_TAM_DUNG_SQL`, thêm Kết thúc học; 'huy' = Hoàn tác Kết thúc học. Đọc bằng `quangThucHoc`. */
export const SU_KIEN_NGHI_SQL = (sid: string) =>
  `(SELECT json_group_array(json_array(j_.event_date, j_.id, CASE WHEN j_.title = 'Hoàn tác Kết thúc học' THEN 'huy' ELSE j_.event_type END)) FROM journey_events j_
    WHERE j_.student_id = ${sid} AND (j_.event_type IN ('pause', 'resume') OR (j_.event_type = 'finish' AND j_.title = 'Kết thúc học')))`;
/** Ghi danh đã xong mà không có ngày hết (`setStudentStatus` không ghi, Học lại sang lớp khác giữ nguyên): hết ở lần Kết thúc học đầu tiên từ ngày vào lớp `tu`, bỏ lần đã Hoàn tác. */
export function ngayKetThucHoc(suKien: string | null | undefined, tu: string): string | null {
  const ketThuc: string[] = [];
  for (const [ngay, , loai] of docSuKien(suKien)) if (loai === 'huy') ketThuc.pop(); else if (loai === 'finish') ketThuc.push(ngay);
  return ketThuc.find((n) => n >= tu) ?? null;
}
/**
 * Quãng THẬT SỰ học trong một ghi danh: bỏ khoảng Tạm dừng, Kết thúc học tới ngày quay lại (dừng chỉ đổi trạng thái, ghi danh không ghi ngày hết).
 * Ghi danh đã xong (`xong`) mà không có ngày hết: `ngayKetThucHoc`.
 */
export function quangThucHoc(q: { tu: string; den: string | null; xong: boolean }, suKien: string | null | undefined): { tu: string; den: string | null }[] {
  const nghi: { tu: string; den: string | null; ketThuc: boolean }[] = [];
  for (const [ngay, , loai] of docSuKien(suKien)) {
    const mo = nghi.at(-1)?.den === null ? nghi.at(-1)! : null;
    if (loai === 'huy') { if (mo?.ketThuc) nghi.pop(); else if (mo) mo.den = ngay; }
    else if (loai === 'resume') { if (mo) mo.den = ngay; }
    else if (!mo) nghi.push({ tu: ngay, den: null, ketThuc: loai === 'finish' });
  }
  const het = q.den ?? (q.xong ? ngayKetThucHoc(suKien, q.tu) : null), out: { tu: string; den: string | null }[] = [];
  const them = (tu: string, den: string | null) => { if (den === null || tu < den) out.push({ tu, den }); };
  let tu = q.tu;
  for (const n of nghi) {
    if (het !== null && n.tu >= het) break;
    if (n.den !== null && n.den <= tu) continue;
    if (n.tu > tu) them(tu, n.tu);
    if (n.den === null) return out;
    tu = n.den;
  }
  them(tu, het);
  return out;
}
