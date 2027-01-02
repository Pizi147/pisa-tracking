import { capNhatConOCho } from './conOCho.ts';
import { tinhBaiNhieu } from '../phanTich/soNghiaVu.ts';
import { db, tx } from '../db.ts';
import { O_TRONG, laMtFt, PERMISSIONS, CAU_DA_DOI_VANG, duocHoanTacVang, kiemLyDoThaoTac, laMtCuKyNang, baiQuaHan30, tenMon, tenMonNgan, tuanLich, type AssessedSkill } from '../../../shared/domain/index.ts';
import { assessedSkillOf, entrySkillsOf } from './scoring.ts';
import { addDays, badRequest, canXacNhan, forbidden, notFound, nowIso, loi } from '../util.ts';
import { laLopKetThuc } from './hoanTat.ts';
import { can, isCoreTeacherOf, qlDiem, scoreEditPath, teachesClass, type Principal } from '../permissions.ts';
import { demoToday } from '../demoConfig.ts';
import { writeAudit, notify } from '../platform/audit.ts';
import { nho, nhoTheoBang } from '../platform/nguCanhRequest.ts';
import { chotYeuCau } from '../duyet/yeuCau.ts';
import { ensurePeriod, mondayOf } from '../platform/week.ts';
import {
  baoDoiLichMt, checkSkillWeekMove, laLuotMt, mtKhacCungTuan, ensureSkillRows, kiemVuot, logSchedule, recomputeCompletionWeek, scoringModeOf, tinhLaiMtCu, tuanCuoiSauKhiDoi,
} from './skillSchedule.ts';
import { chamBuBaiCu, kiemTrungVangMt, luotChiGhiDiem, moLaiLuotNeuHuy, refreshOutcome, resultOf, saveScore, setSkillSkip } from './attempts.ts';
import { banMoCuaO, catDiemO, traDiemCat } from './ketQuaHuy.ts';
import { refreshRegularOutcome, reportRegularNoShow } from '../normal/regular.ts';
import { baoVangMoi, capNhatTinVang, tuanDauVang } from '../keHoach/tinVang.ts';
import { chanBpxlCoDiem } from '../platform/moSuaLichTest.ts';

/**
 * VẮNG MOCK TEST — nơi sở hữu DUY NHẤT của luật "-" (N38, chủ SP 05/11 — đặc tả `2026-11-04-luat-mt-thong-nhat-design.md`).
 *
 * Người dùng đoán được web làm gì chỉ từ ba câu, và mã ở đây giữ đúng ba câu đó:
 *
 *   1. GÕ "-" LÀ DỜI SANG TUẦN SAU — tuần ngay sau TUẦN THI của kỹ năng đó (không theo tuần hiện tại: xử lý muộn không âm thầm cho thêm tuần).
 *      Vướng lượt khác / MT0 thì vẫn dời, chỉ cảnh báo như dời tay. "-" không bao giờ sinh thẻ chờ Quản lý (L1, L4).
 *   2. VẮNG 2 LẦN LÀ HUỶ — tính từ lần xếp tay gần nhất. Không chuông, không thẻ, không việc, không "Xin dời"; kỹ năng huỷ là ĐÃ XONG (thiếu),
 *      không chặn đợt (L2). MT cũ của kỹ năng (tuần thi cách ≥ 2 tuần) "-" = Không dự thi: không đếm, không dời (L3).
 *   3. CHỌN TUẦN LÀ XẾP LẠI TỪ ĐẦU — `setSkillWeek` đặt lần vắng về 0, xoá dấu "-" cũ, rút thẻ cũ (L5). Bỏ "-" đã chốt trừ một lần (L7, `goVangDaChot`).
 *
 * Bộ đếm `absence_move_count` là MỘT số: "-" +1 · chọn tuần = 0 · Bỏ vắng −1. Thẻ "Dời lịch Test" cũ còn trong DB (trước N38) vẫn duyệt / từ
 * chối / hết hạn như cũ (`decideAbsenceMove`, `sweepExpiredMoves`) — không tạo thẻ mới.
 */

export type MoveRequest = {
  id: number;
  /** TL-VIEC: mã tuần đích, đọc cùng câu đề nghị đang chờ (`indexOfPending`). */
  to_code?: string | null;
  attempt_id: number;
  skill: AssessedSkill;
  move_no: number;
  from_period_id: number | null;
  to_period_id: number;
  reason: string | null;
  requested_by: number | null;
  requested_on: string;
  decide_by: string;
  status: string;
  decided_by: number | null;
  decided_at: string | null;
  decision_note: string | null;
  cancelled_part: number;
};

const skillName = (s: string) => tenMon(null, s);   // gồm cả tong_hop (Pre FOU) — không hiện mã máy

/** Lớp thường huỷ LỊCH HẸN, Fast Track huỷ PHẦN THI. Hai hệ quả khác nhau (mục 10.6). */
function isRatio(attempt: any): boolean {
  return scoringModeOf(attempt) === 'ratio';
}

function loadAttempt(attemptId: number): any {
  const a = db().prepare('SELECT * FROM assessment_attempts WHERE id = ?').get(attemptId) as any;
  if (!a) throw notFound('Không tìm thấy lượt kiểm tra');
  return a;
}

/**
 * AI ĐƯỢC ĐỀ NGHỊ DỜI DO VẮNG: giáo viên chủ nhiệm của lớp, hoặc người có quyền xếp lịch.
 *
 * Giáo viên bộ môn báo "không thấy bài" là một việc khác — xác minh em vắng hay chưa thi là
 * việc của GVCN (mục 10.6), vì chỉ họ mới biết hôm đó em có đi học không.
 */
export function canRequest(p: Principal, attempt: any): boolean {
  /* BPXL-1 (N57): "-" / huỷ điểm / vắng lớp thường là việc điểm — `qlDiem` (BPXL có plan.week chỉ để xếp lịch). */
  if (qlDiem(p, { classId: attempt.class_id, studentId: attempt.student_id })) return true;
  return !!attempt.class_id && isCoreTeacherOf(p, attempt.class_id);
}

/**
 * N161 (chủ SP 08/12, sửa N57): ghi / gỡ VẮNG lịch MT (Mock, MT0) — người xếp lịch được lượt (`plan.week`: Head, GĐCN, Admin, QT, BPXL / Lead BPXL theo N77).
 * CHỈ vắng: huỷ điểm / sửa điểm vẫn `qlDiem` (`canRequest`); BPXL gặp kỹ năng đã có điểm thì chặn (`chanBpxlCoDiem`). TVV / CX không có `plan.week`.
 */
export const vangLichMt = (p: Principal, a: { class_id: number | null; student_id?: number; kind?: string | null }): boolean =>
  laLuotMt(a.kind) && can(p, PERMISSIONS.PLAN_WEEK, { classId: a.class_id, studentId: a.student_id });

/** Duyệt và khôi phục là việc của QUẢN LÝ — không phải một quyền GVCN có sẵn. */
function canDecide(p: Principal, attempt: any): boolean {
  return can(p, PERMISSIONS.PLAN_WEEK, { classId: attempt.class_id, studentId: attempt.student_id });
}

/*
 * SỔ TRA ĐỀ NGHỊ ĐANG CHỜ — nạp MỘT LẦN cho cả màn hình (bảng lớp vẽ vài trăm ô lịch; hỏi từng ô là N+1).
 * PR-DUYET (K5-28): nhớ THEO REQUEST (`nho`), không còn biến sống suốt tiến trình — trên Netlify nhiều tiến trình chạy song song,
 * sổ của tiến trình này không biết tiến trình kia vừa ghi. `nho` chỉ nhớ trong GET và tự xoá khi request ghi bất cứ gì.
 */
export function indexOfPending(): Map<string, MoveRequest> {
  /* TOC-PUT: request ghi (lưu điểm) nhớ tới câu ghi chạm hai bảng nguồn — trước hỏi lại ở MỖI ô của hàng lưới / sổ nghĩa vụ. */
  return nhoTheoBang(['skill_move_requests', 'report_periods'], 'de-nghi-doi', () => {
    const rows = db()
      .prepare(`SELECT r.*, pr.code AS to_code FROM skill_move_requests r LEFT JOIN report_periods pr ON pr.id = r.to_period_id WHERE r.status = 'pending' ORDER BY r.id`)
      .all() as MoveRequest[];
    const m = new Map<string, MoveRequest>();
    for (const r of rows) m.set(`${r.attempt_id}:${r.skill}`, r);
    return m;
  });
}

/**
 * PR-MT: RÚT đề nghị dời đang chờ — một kỹ năng (Quản lý sửa trạng thái thi KHỎI "vắng") hoặc CẢ LƯỢT (`skill` bỏ trống: huỷ cả lượt,
 * tạo lại số đã huỷ). Không rút thì đề nghị hết hạn sẽ huỷ phần thi (C09) của một bài không còn vắng / của lượt vừa xếp lại.
 * Gọi trong tx của nơi gọi.
 */
export function rutDeNghiDoi(attemptId: number, skill?: string): number {
  const conn = db();
  const ids = (conn.prepare(`SELECT id FROM skill_move_requests WHERE attempt_id = ? AND status = 'pending'${skill ? ' AND skill = ?' : ''}`)
    .all(attemptId, ...(skill ? [skill] : [])) as any[]).map((r) => r.id as number);
  for (const id of ids) {
    conn.prepare(`UPDATE skill_move_requests SET status = 'withdrawn', updated_at = ? WHERE id = ? AND status = 'pending'`).run(nowIso(), id);
    /* Thẻ Lịch thi của đề nghị này (PR-DUYET) đóng cùng lúc — không để thẻ chờ cho một đề nghị đã rút. */
    chotYeuCau(conn, { loai: 'lich_thi', doiTuongLoai: 'skill_move', doiTuongId: id }, 'tu_dong',
      { lyDo: skill ? 'Rút — bài không còn vắng' : 'Rút — lượt đã huỷ' });
  }
  return ids.length;
}

/** Đề nghị đang chờ của một kỹ năng, nếu có. */
export function pendingMove(attemptId: number, skill: string): MoveRequest | null {
  return indexOfPending().get(`${attemptId}:${skill}`) ?? null;
}

/** Đề nghị đang chờ của nhiều đợt cùng lúc — để màn hình không phải hỏi từng dòng. */
export function pendingMovesFor(attemptIds: number[]): Map<string, MoveRequest> {
  const all = indexOfPending();
  const want = new Set(attemptIds);
  const out = new Map<string, MoveRequest>();
  for (const [k, r] of all) if (want.has(r.attempt_id)) out.set(k, r);
  return out;
}

/**
 * TUẦN KẾ TIẾP CỦA LỊCH ĐANG CÓ — không phải tuần kế tiếp của HÔM NAY (mục 10.6).
 *
 * Đây là chỗ một dòng code tưởng vô hại đổi hẳn nghĩa của luật: lấy tuần sau của hôm nay
 * thì một GVCN xử lý muộn ba tuần vừa cho em thêm ba tuần, mà bộ đếm vẫn chỉ nhích một.
 */
function nextWeekOf(weekStart: string): { id: number; code: string; week_start: string } {
  const w = ensurePeriod(addDays(weekStart, 7));
  return { id: w.id, code: w.code, week_start: w.weekStart };
}

/**
 * TUẦN ĐÍCH MẶC ĐỊNH của đề nghị dời lần 2 (K4-04): tuần CHƯA BẮT ĐẦU gần nhất mà luật thứ tự đợt (T15) không chặn — thử tối đa 8
 * tuần; không có → null (Quản lý tự chọn). Xuất cho PR-DUYET (thẻ Lịch thi).
 */
export function tuanDichMacDinh(attemptId: number, skill: string, today: string): { id: number; code: string; week_start: string } | null {
  for (let i = 1; i <= 8; i += 1) {
    const w = ensurePeriod(addDays(mondayOf(today), 7 * i));   // thứ Hai tuần sau trở đi = tuần CHƯA bắt đầu
    const kt = checkSkillWeekMove({ attemptId, skill: skill as AssessedSkill, newWeekStart: w.weekStart });
    if (!kt.thuTu?.length && !kt.blockers.length) {   // tự chọn: né tuần vướng thứ tự + N130 tuần đã có MT khác
      return { id: w.id, code: w.code, week_start: w.weekStart };
    }
  }
  return null;
}

/** Chữ thẻ "Dời lịch MT lần 2" (tiêu đề thẻ Lịch thi ở hộp Chờ duyệt): `Dời S · MT3 · lần 2 · Duyệt = S thi W2 OCT`. Hàm thuần. */
export function chuTheDoiLan2(o: { skill: string; attemptNo: number | null; moveNo: number; tuanDich: string | null; homNay: string; ct?: string | null }): string {
  const k = tenMonNgan(o.ct ?? null, o.skill);   // MH2: tên môn theo chương trình lớp (FOU G+V/P)
  return `Dời ${k} · MT${o.attemptNo ?? '?'} · lần ${o.moveNo} · Duyệt = ${k} làm bài ${o.tuanDich ? tuanLich(o.tuanDich, o.homNay) : O_TRONG}`;
}

export type MoveOutcome = {
  skill: AssessedSkill;
  /** `moved` đã dời tuần sau tuần thi (L1) · `huy-vang` vắng lần 2 → huỷ (L2). */
  result: 'moved' | 'huy-vang';
  toWeek: string | null;
  moveNo: number;
  /** L4: tuần đích vướng lượt khác / MT0 — vẫn dời, câu cảnh báo như dời tay. */
  canhBao: string | null;
  message: string;
};

/**
 * LÕI XỬ LÝ VẮNG MỘT KỸ NĂNG (N38 L1, L2, L4) — máy chạy ngay lúc chốt "-" / nút Vắng. Nơi gọi đã kiểm bài `absent`, có tuần, không phải MT cũ
 * của kỹ năng (L3 đi nhánh Không dự thi trước khi tới đây). Gọi trong tx của nơi gọi. `actor = null` = máy.
 */
function xuLyVangMotKyNang(conn: any, actor: number | null, attempt: any, row: any, o: { lyDo: string | null }): MoveOutcome {
  const skill = row.skill as AssessedSkill;
  const moveNo = row.absence_move_count + 1;
  /* N38 L2: vắng lần 2 huỷ — Mock và MỌI MT0, kể cả MT0 ở lớp thường (chủ SP 15/11: "đã có chữ MT thì tức là Mock test, tính như luật MT
     bình thường" — LG-9, thay ngoại lệ PTA 14/11). Progress / Final lớp thường không qua đây (`reportRegularNoShow`, GV chọn Huỷ môn — `huyTay`). */
  const huy = moveNo >= 2;
  if (huy) return huyVangNoi(conn, actor, attempt, row, moveNo);
  let target = nextWeekOf(row.week_start);
  /* N130: tuần dời rơi vào tuần đã có lượt MT KHÁC của HV → dời tiếp sang tuần trống kế tiếp (tối đa 12 tuần). Rà #2573 ④: 12 tuần đều bận →
     KHÔNG lưu trùng: kỹ năng về "Chưa xếp lịch" (giữ số lần vắng) + việc QL "Xếp lại lịch" (Công việc, `mywork`). */
  const veChuaXep = (lyDo: string, cau: string): MoveOutcome => {
    conn.prepare(`UPDATE attempt_skills SET planned_period_id = NULL, plan_source_truoc_vang = COALESCE(plan_source_truoc_vang, plan_source), plan_source = 'manual',
        sit_status = 'scheduled', sit_note = NULL, absent_from_no_show = 0, huy_vang = 0, absence_move_count = ?, updated_at = ? WHERE id = ?`).run(moveNo, nowIso(), row.id);
    logSchedule(attempt.id, { action: 'skill_unscheduled', field: skill, oldValue: row.period_code, newValue: null, reason: `Vắng lần ${moveNo} — ${lyDo}, chờ Head xếp lại`, actor });
    recomputeCompletionWeek(attempt.id, actor, 'vang');
    return { skill, result: 'moved', toWeek: null, moveNo, canhBao: null, message: `${skillName(skill)}: vắng lần ${moveNo} — ${cau}, chờ Head xếp lại.` };
  };
  if (laLuotMt(attempt.kind)) {
    let i = 0;
    for (; i < 12 && mtKhacCungTuan(attempt.cycle_id, attempt.id, target.week_start).length; i += 1) target = nextWeekOf(target.week_start);
    if (i === 12) return veChuaXep('12 tuần kế đều đã có lượt MT khác', 'không còn tuần trống (mỗi tuần một lượt MT)');
  }
  /* N239 (PTA chốt 18/12): ô vắng LUÔN ghi — MT sau chưa điểm lùi theo, MT sau đã có điểm để lệch (chip), trong `giuThuTuMt` (nguồn 'vang'). */
  /* L4: vướng thứ tự đợt (MT0 trước MT1) hay trùng / sát lượt khác → VẪN dời; câu chặn / cảnh báo của dời tay thành cảnh báo. */
  const check = checkSkillWeekMove({ attemptId: attempt.id, skill, newWeekStart: target.week_start });
  const vuot = kiemVuot(attempt.id, tuanCuoiSauKhiDoi(ensureSkillRows(attempt.id), new Map([[skill, target.week_start]]))!, target.week_start).chan;
  const canhBao = [vuot, ...check.blockers, ...check.warnings].filter(Boolean).join(' · ') || null;   // " · ": web dịch từng câu
  applyMove(conn, actor, attempt, row, target, o.lyDo, moveNo, actor === null);
  return {
    skill, result: 'moved', toWeek: target.code, moveNo, canhBao,
    message: `${skillName(skill)} đã dời sang tuần ${target.code} (vắng lần ${moveNo}).${canhBao ? ` ${canhBao}` : ''}`,
  };
}

/**
 * N38 L2: huỷ một kỹ năng vì vắng lần `moveNo` (≥ 2) — `sit_status = 'cancelled'` + `huy_vang = 1`, giữ tuần cũ để tra lại. Kỹ năng huỷ là
 * ĐÃ XONG (thiếu): không chuông, không thẻ, không việc. Muốn xếp lại thì chọn tuần (L5). Gọi trong tx của nơi gọi.
 */
function huyVangNoi(conn: any, actor: number | null, attempt: any, row: any, moveNo: number, lyDo?: string, quaHan = false): MoveOutcome {
  const skill = row.skill as AssessedSkill;
  /* NHAP-DIEM-b: `huy_vang` 1 = huỷ do vắng 2 lần (N38) · 2 = Huỷ điểm tay (`lyDo`) · 3 = quá hạn chấm > 30 ngày (N81, `huyQuaHan30`) — cùng trạng thái "Đã huỷ", chỉ khác chữ lý do. */
  conn.prepare(`UPDATE attempt_skills SET sit_status = 'cancelled', huy_vang = ?, absent_from_no_show = 0, updated_at = ? WHERE id = ?`).run(quaHan ? 3 : lyDo ? 2 : 1, nowIso(), row.id);
  logSchedule(attempt.id, { action: quaHan ? 'skill_huy_qua_han' : lyDo ? 'skill_huy_tay' : 'skill_cancelled_absence', field: skill, oldValue: row.period_code, newValue: null, reason: lyDo ?? `Vắng lần ${moveNo}`, actor });
  recomputeCompletionWeek(attempt.id, actor, 'vang');
  writeAudit({
    actorUserId: actor, action: quaHan ? 'attempt.huy_qua_han' : lyDo ? 'attempt.huy_tay' : 'attempt.huy_vang', entityType: 'assessment_attempt', entityId: attempt.id,
    entityLabel: `MT${attempt.attempt_no} · ${skill}`, before: { sitStatus: row.sit_status, week: row.period_code }, after: { sitStatus: 'cancelled', lan: moveNo, ...(lyDo ? { lyDo } : {}) },
  });
  return {
    skill, result: 'huy-vang', toWeek: null, moveNo, canhBao: null,
    message: `${skillName(skill)}: vắng ${moveNo} lần — đã huỷ.`,
  };
}

/** N81: số lượt huỷ tối đa mỗi lần chạy (hàm Netlify ~30 s) — phần còn lại lần sau. */
export const TRAN_LUOT_HUY_30 = 50;

/**
 * N81 (2) → N480 ⑥ (chủ SP 25/12): ô chưa chấm quá 30 ngày từ Chủ nhật tuần thi (`baiQuaHan30`; Head dời hạn xa hơn thì chờ hết hạn) → "chưa chấm"
 * (`sit_status = 'cancelled'`, `huy_vang = 3`): hết việc / nợ chấm, vẫn là CÒN THIẾU điểm (`daHuyThat`). KHÔNG `refreshOutcome` — huỷ quá hạn không chốt SOS, không đổi Case, không sinh PA / việc /
 * thông báo (P1-3); kết quả lượt tính lại khi có người ghi điểm. Mọi loại lớp, kể cả lớp đã kết thúc. S chấm chéo cũng huỷ như mọi bài (PTA 30/11, N81 "kể cả chấm" — trước đây bỏ qua → tab Chấm Speaking đỏ
 * mãi). Sổ nghĩa vụ vẫn đếm "Chưa làm" (N81 (3)); GV nhập điểm muộn → `saveScore` đưa kỹ năng về "đã làm bài",
 * cờ huỷ hết (N81 (5)). Chạy ở CẢ năm lần của hàm `doi-chieu-so` mỗi đêm; mỗi lượt một giao dịch, tối đa `TRAN_LUOT_HUY_30` lượt / lần. Trả số kỹ năng huỷ.
 * ponytail: Writing chỉ chấm một task vẫn huỷ cả Writing (kỹ năng là đơn vị huỷ, như Huỷ điểm) — PTA báo chủ SP.
 */
export function huyQuaHan30(homNay = demoToday(), tran = TRAN_LUOT_HUY_30): number {
  const conn = db();
  const moc = addDays(homNay, -36);   // quá 30 ngày từ Chủ nhật tuần thi → thứ Hai trước homNay − 36
  /* Tập cha: lượt còn ô chờ (không huỷ / vắng; kể cả S chấm chéo — PTA 30/11) có tuần thi trước mốc — `idx_attempt_o_cho`. */
  const ung = (conn.prepare(`SELECT DISTINCT a.id FROM assessment_attempts a
      JOIN attempt_skills k ON k.attempt_id = a.id AND k.required = 1 AND k.sit_status NOT IN ('cancelled', 'absent')
      JOIN report_periods rp ON rp.id = k.planned_period_id AND rp.week_start < ?
     WHERE a.status != 'cancelled' AND a.o_cho_tu < ? ORDER BY a.id`).all(moc, moc) as any[]).map((r) => r.id as number);
  let n = 0, luot = 0;
  for (let i = 0; i < ung.length && luot < tran; i += tran) {
    const lo = ung.slice(i, i + tran);
    const bai = tinhBaiNhieu(lo);
    const huy = new Map<number, Set<string>>();
    for (const [id, ds] of bai) {
      const kn = new Set(ds.filter((d) => !d.xongLuc && !d.khongTinh && baiQuaHan30(d, homNay)).map((d) => d.kieu));
      if (kn.size) huy.set(id, kn);
    }
    if (!huy.size) continue;
    /* Lượt + dòng lịch nạp theo lô (hai câu), không đọc lẻ từng lượt. */
    const ids = JSON.stringify([...huy.keys()]);
    const luotCua = new Map((conn.prepare(`SELECT * FROM assessment_attempts WHERE id IN (SELECT value FROM json_each(?))`).all(ids) as any[]).map((a) => [a.id as number, a]));
    const dong = conn.prepare(`SELECT k.id, k.attempt_id, k.skill, k.required, k.sit_status, k.absence_move_count, rp.code AS period_code FROM attempt_skills k
        LEFT JOIN report_periods rp ON rp.id = k.planned_period_id WHERE k.attempt_id IN (SELECT value FROM json_each(?))
          AND NOT EXISTS (SELECT 1 FROM assessment_scores s WHERE s.attempt_id = k.attempt_id AND s.skill = k.skill AND s.no_show_period_id = k.planned_period_id)`).all(ids) as any[];   // lớp thường đã ghi "-": HV không làm bài, không phải chưa chấm
    for (const [id, kns] of huy) {
      if (luot >= tran) break;
      const a = luotCua.get(id);
      if (!a) continue;
      const kn = new Set([...kns].map((k) => (isRatio(a) ? k : assessedSkillOf(k))));
      const rows = dong.filter((r) => r.attempt_id === id && kn.has(r.skill) && r.required && r.sit_status !== 'cancelled' && r.sit_status !== 'absent');
      if (!rows.length) continue;
      /* Một lượt lỗi không chặn các lượt sau — ghi log, đêm sau thử lại. */
      try {
        tx(() => {
          for (const row of rows) {
            rutDeNghiDoi(id, row.skill);
            huyVangNoi(conn, null, a, row, row.absence_move_count, 'Quá hạn chấm > 30 ngày', true);
          }
        });
        n += rows.length; luot += 1;
      } catch (e) { console.error(`[huy-qua-han-30] lượt ${id} lỗi`, e); }
    }
  }
  return n;
}

/** Thẻ dời cũ (trước N38) của kỹ năng huỷ vắng 2 lần bị từ chối = bỏ khỏi đợt, như cũ. */
function khongMockLaiNoi(p: Principal, attemptId: number, skill: string, lyDo?: string | null) {
  rutDeNghiDoi(attemptId, skill);
  setSkillSkip(p, attemptId, skill, true, lyDo?.trim() || 'Không mock lại', { khongMockLai: true });
}

/** Đổi tuần và TĂNG bộ đếm — chỉ đường đi qua đây mới được tính là một lần dời do vắng. */
function applyMove(
  conn: any, actor: number | null, attempt: any, row: any,
  target: { id: number; code: string }, reason: string | null, moveNo: number, mayTuDoi = false,
) {
  conn
    .prepare(
      `UPDATE attempt_skills
          SET planned_period_id = ?, plan_source_truoc_vang = COALESCE(plan_source_truoc_vang, plan_source), plan_source = 'manual', sit_status = 'scheduled',
              sit_note = NULL, absent_from_no_show = 0, huy_vang = 0, absence_move_count = ?, updated_at = ?
        WHERE id = ?`,
    )
    .run(target.id, moveNo, nowIso(), row.id);
  logSchedule(attempt.id, {
    action: 'skill_week_moved_absence', field: row.skill,
    oldValue: row.period_code, newValue: target.code,
    reason: reason ?? `Dời do vắng lần ${moveNo}`, actor,
  });
  recomputeCompletionWeek(attempt.id, actor, 'vang');
  tinhLaiMtCu(attempt.id, demoToday());   // LUAT-34 (T27): mọi lần xếp / dời tính lại cờ MT cũ — cả dời do vắng
  writeAudit({
    actorUserId: actor, action: mayTuDoi ? 'attempt.absence_auto_move' : 'attempt.absence_move', entityType: 'assessment_attempt',
    entityId: attempt.id, entityLabel: `${laMtFt(attempt) ? `MT${attempt.attempt_no}` : attempt.kind} · ${row.skill}`,
    before: { week: row.period_code, moveCount: row.absence_move_count },
    after: { week: target.code, moveCount: moveNo },
  });
}

/**
 * QUẢN LÝ TRẢ LỜI MỘT ĐỀ NGHỊ DỜI.
 *
 * Đồng ý thì lịch đổi ngay và bộ đếm nhích lên — lần dời này là của em, không phải một lượt
 * miễn phí mới của GVCN. Từ chối thì HUỶ phần thi hoặc lịch hẹn, vì để nguyên nghĩa là em
 * còn một lịch mà chính người có quyền vừa nói là không.
 */
export function decideAbsenceMove(p: Principal, requestId: number, input: {
  approve: boolean; note?: string | null; periodId?: number | null;
}) {
  const conn = db();
  const req = conn.prepare('SELECT * FROM skill_move_requests WHERE id = ?').get(requestId) as MoveRequest;
  if (!req) throw notFound('Không tìm thấy đề nghị dời lịch.');
  const attempt = loadAttempt(req.attempt_id);
  if (!canDecide(p, attempt)) throw forbidden('Chỉ Head mới trả lời được đề nghị dời lịch.');
  /* PR-Dọn (VN10): cùng chốt với đường xin dời / báo vắng — đề nghị cũ còn treo trên MT lịch sử cũng không được duyệt. */
  if (attempt.lich_su) throw badRequest('MT cũ không vào luồng vắng — nhập bù điểm, không dời lịch.');
  if (req.status !== 'pending') {
    throw badRequest('Đề nghị này đã được xử lý — không trả lời lại được.');
  }
  if (attempt.status === 'cancelled') throw badRequest('Lượt này đã huỷ — đề nghị dời không còn hiệu lực.');
  const note = (input.note ?? '').trim() || null;
  /* PR-DUYET (§5.5, M8/Q11): từ chối = huỷ phần thi của em — bắt buộc lý do để GVCN biết vì sao. */
  if (!input.approve) { const loi = kiemLyDoThaoTac('tu-choi', note); if (loi) throw badRequest(loi); }

  const today = demoToday();
  const rows = ensureSkillRows(req.attempt_id);
  const row = rows.find((r) => r.skill === req.skill)!;

  return tx(() => {
    if (!input.approve) {
      conn
        .prepare(
          `UPDATE skill_move_requests SET status = 'declined', decided_by = ?, decided_at = ?,
                  decision_note = ?, updated_at = ? WHERE id = ?`,
        )
        .run(p.userId, nowIso(), note, nowIso(), requestId);
      /* T3 (Q3): từ chối "Xin dời" của kỹ năng đã huỷ vì vắng 2 lần = không mock lại (bỏ khỏi đợt). */
      if (row.huy_vang) khongMockLaiNoi(p, req.attempt_id, req.skill, note);
      else cancelPart(conn, p.userId, attempt, row, requestId, 'Head từ chối đề nghị dời lịch.');
      chotYeuCau(conn, { loai: 'lich_thi', doiTuongLoai: 'skill_move', doiTuongId: requestId }, 'tu_choi', { nguoiDuyet: p.userId, lyDo: note });
      refreshOutcome(p, req.attempt_id);   // OV-1c: huỷ phần thi = kỹ năng thiếu đã xong
      return { ok: true, status: 'declined', cancelled: true };
    }

    /*
     * DUYỆT MUỘN VẪN DUYỆT ĐƯỢC, nhưng KHÔNG xếp vào một tuần đã bắt đầu: lúc đó Quản lý
     * phải chọn tuần khác trong chính thao tác này. Đồng ý một lịch đã trôi qua là ghi vào
     * hệ thống một buổi thi không thể diễn ra.
     */
    let target = input.periodId
      ? (conn.prepare('SELECT * FROM report_periods WHERE id = ?').get(input.periodId) as any)
      : (conn.prepare('SELECT * FROM report_periods WHERE id = ?').get(req.to_period_id) as any);
    /* K4-04: không chọn tuần mà tuần đề nghị đã bắt đầu → tuần đích mặc định (tuần chưa bắt đầu gần nhất hợp T15). */
    if (!input.periodId && target && target.week_start <= today) {
      const dich = tuanDichMacDinh(req.attempt_id, req.skill, today);
      if (dich) target = conn.prepare('SELECT * FROM report_periods WHERE id = ?').get(dich.id) as any;
    }
    if (!target) throw notFound('Không tìm thấy tuần.');
    if (target.week_start <= today) {
      throw loi(400, 'Tuần {code} đã bắt đầu. Chọn một tuần chưa tới để lịch mới là một buổi Test có thật.', { code: target.code });
    }
    const check = checkSkillWeekMove({
      attemptId: req.attempt_id, skill: req.skill, newWeekStart: target.week_start,
    });
    if (check.blockers.length) throw badRequest(check.blockers.join(' '));   // N130 (rà #2573): tuần đã có lượt MT khác của HV — chọn tuần khác
    /* RKC: vướng thứ tự lượt → hỏi (người duyệt là QL) thay vì chặn. */
    if (check.thuTu?.length) canXacNhan('{x} Vẫn xếp vào tuần này?', { x: check.thuTu.join(' ') }, 'Vẫn xếp');

    applyMove(conn, p.userId, attempt, row, target, input.note ?? null, req.move_no);
    conn
      .prepare(
        `UPDATE skill_move_requests SET status = 'approved', decided_by = ?, decided_at = ?,
                decision_note = ?, to_period_id = ?, updated_at = ? WHERE id = ?`,
      )
      .run(p.userId, nowIso(), note, target.id, nowIso(), requestId);
    chotYeuCau(conn, { loai: 'lich_thi', doiTuongLoai: 'skill_move', doiTuongId: requestId }, 'duyet', { nguoiDuyet: p.userId, lyDo: note });
    refreshOutcome(p, req.attempt_id);   // OV-1c: dời tuần = kỹ năng thiếu đã xong
    /* S5 (PTA 08/12, XM-a): Head duyệt thẻ dời làm đổi tuần MT → người xếp lịch lớp (CVXL / BPXL CN) nhận chuông — trừ người xin (luồng duyệt đã báo). */
    baoDoiLichMt(p, attempt, target.week_start, today, { chiXepLich: true, tru: [req.requested_by] });
    return { ok: true, status: 'approved', week: target.code, warnings: check.warnings };
  });
}

/**
 * HUỶ QUYẾT ĐỊNH DỜI LỊCH THI (RKC-3c, PTA 07/11 — trước: "Loại này không huỷ quyết định được"). Đường đảo riêng: đề nghị về CHỜ, kỹ năng về đúng trạng thái
 * trước quyết định — vắng (`absent`) ở tuần cũ (`from_period_id`), số lần dời lùi một (đã Duyệt) / phần thi đã huỷ hoặc "không mock lại" mở lại (đã Từ chối).
 * Hạn trả lời lùi ra ít nhất 2 ngày (không tự hết hạn ngay). Kỹ năng đã có điểm sau quyết định → không thể "vắng chờ dời" (D, chỉ đường sửa ô điểm).
 * Gọi TRONG giao dịch của hộp (`khiHuy`); thẻ về chờ do hộp làm. Lịch sử lịch + nhật ký.
 */
export function huyQuyetDinhDoi(p: Principal, requestId: number): void {
  const conn = db();
  const req = conn.prepare('SELECT * FROM skill_move_requests WHERE id = ?').get(requestId) as MoveRequest & { status: string; from_period_id: number | null; cancelled_part: number };
  if (!req) throw notFound('Không tìm thấy đề nghị dời lịch.');
  const attempt = loadAttempt(req.attempt_id);
  if (!canDecide(p, attempt)) throw forbidden('Chỉ Head mới trả lời được đề nghị dời lịch.');
  if (req.status !== 'approved' && req.status !== 'declined') throw badRequest('Đề nghị này chưa có quyết định để huỷ.');
  const row = ensureSkillRows(req.attempt_id).find((r) => r.skill === req.skill)!;
  const diem = conn.prepare(`SELECT 1 FROM assessment_scores WHERE attempt_id = ? AND skill IN (${entrySkillsOf(req.skill as AssessedSkill).map(() => '?').join(',')})
      AND (raw_score IS NOT NULL OR band IS NOT NULL) LIMIT 1`).get(req.attempt_id, ...entrySkillsOf(req.skill as AssessedSkill));
  if (diem) throw loi(400, '{skill} đã có điểm sau quyết định — HV đã thi; sửa ở ô điểm, không đưa về chờ dời được.', { skill: skillName(req.skill) });
  /* Đã Từ chối kỹ năng huỷ vắng 2 lần = "không mock lại" (bỏ khỏi đợt) → trả về phạm vi trước (trước khi đề nghị về chờ, để đường phạm vi không rút nó). */
  if (req.status === 'declined' && !row.required && row.huy_vang) setSkillSkip(p, req.attempt_id, req.skill, false, null);
  const homNay = demoToday();
  const cu = req.from_period_id ? (conn.prepare('SELECT code FROM report_periods WHERE id = ?').get(req.from_period_id) as any)?.code ?? null : null;
  conn.prepare(`UPDATE attempt_skills SET sit_status = 'absent', planned_period_id = COALESCE(?, planned_period_id), plan_source = 'manual',
      absence_move_count = CASE WHEN ? = 'approved' THEN MAX(0, ? - 1) ELSE absence_move_count END, updated_at = ? WHERE id = ?`)
    .run(req.from_period_id, req.status, req.move_no, nowIso(), row.id);
  conn.prepare(`UPDATE skill_move_requests SET status = 'pending', decided_by = NULL, decided_at = NULL, decision_note = NULL, cancelled_part = 0,
      decide_by = MAX(decide_by, ?), updated_at = ? WHERE id = ?`).run(addDays(homNay, 2), nowIso(), requestId);
  logSchedule(attempt.id, { action: 'skill_move_decision_undone', field: req.skill, oldValue: row.period_code, newValue: cu,
    reason: `Huỷ quyết định ${req.status === 'approved' ? 'duyệt' : 'từ chối'} dời lần ${req.move_no}`, actor: p.userId });
  recomputeCompletionWeek(attempt.id, p.userId, 'vang');
  refreshOutcome(p, req.attempt_id);
  writeAudit({ actorUserId: p.userId, action: 'attempt.absence_move_undo', entityType: 'assessment_attempt', entityId: attempt.id,
    entityLabel: `${laMtFt(attempt) ? `MT${attempt.attempt_no}` : attempt.kind} · ${req.skill}`,
    before: { status: req.status, week: row.period_code }, after: { status: 'pending', week: cu } });
}

/**
 * HẾT HẠN MÀ CHƯA AI TRẢ LỜI → HUỶ (mục 10.6).
 *
 * Quét này chạy khi có người mở màn hình liên quan, vì bản demo không có tiến trình nền.
 * Không huỷ ngay lúc vừa gửi đề nghị: khoảng chờ là có thật, và nó là của Quản lý.
 */
/* N134 (thay OV-1c): `absent` chờ Quản lý CHƯA là chốt — hết hạn đưa sang `cancelled` (chốt) nên xét lại lượt ngay (Case / Phối hợp sinh lúc này). */
/** Rà #2629 (3): máy quét — người làm = hệ thống (actor NULL ở nhật ký / lịch sử), KHÔNG quyền nào (`grants` rỗng: mọi `can` đóng). `refreshOutcome` → `raiseSignalsForResult` /
 *  `reconcileCorrectedScores` chỉ đọc `p.userId` (đã kiểm). */
export const HE_THONG = { userId: null, code: '', fullName: 'Hệ thống', title: null, roleKeys: [], assignments: [], grants: [] } as unknown as Principal;
export function sweepExpiredMoves(today = demoToday()): number {   // `today`: ngày của lượt quét (`quetYeuCau(homNay)`), mặc định hôm nay
  const conn = db();
  const doc = () => conn
    .prepare(`SELECT r.* FROM skill_move_requests r JOIN assessment_attempts a ON a.id = r.attempt_id
               WHERE r.status = 'pending' AND r.decide_by < ? AND a.status != 'cancelled'`)   /* lượt đã huỷ: không huỷ phần thi của nó */
    .all(today) as MoveRequest[];
  if (!nho(`doi-lich-het-han:${today}`, doc).length) return 0;   // hai lượt quét của một trang cùng gọi: hỏi một lần

  return tx(() => {
    let n = 0;
    for (const req of doc()) {   // câu đầu có thể đã gửi trước (`quetGop`): đọc lại trong giao dịch
      const attempt = db().prepare('SELECT * FROM assessment_attempts WHERE id = ?').get(req.attempt_id) as any;
      if (!attempt) continue;
      const row = ensureSkillRows(req.attempt_id).find((r) => r.skill === req.skill);
      if (!row) continue;
      conn
        .prepare(
          `UPDATE skill_move_requests SET status = 'expired', updated_at = ? WHERE id = ? AND status = 'pending'`,
        )
        .run(nowIso(), req.id);
      /* T3 (PR-MTa): thẻ "Xin dời" hết hạn → kỹ năng giữ "huỷ (vắng 2 lần)", không huỷ lần hai, không báo Quản lý. */
      if (!row.huy_vang) {
        cancelPart(conn, null, attempt, row, req.id, 'Hết hạn duyệt mà chưa có quyết định.');
        refreshOutcome(HE_THONG, req.attempt_id);   // N134: huỷ phần thi = kỹ năng thiếu đã xong → lượt có thể chốt (vắng chờ QL thì chưa)
      }
      chotYeuCau(conn, { loai: 'lich_thi', doiTuongLoai: 'skill_move', doiTuongId: req.id }, 'tu_dong',
        { lyDo: row.huy_vang ? 'Hết hạn duyệt — giữ huỷ (vắng 2 lần)' : 'Hết hạn duyệt — kỹ năng bị huỷ' });
      n += 1;
    }
    return n;
  });
}

/**
 * HUỶ PHẦN THI (Fast Track) HAY HUỶ LỊCH HẸN (Normal) — hai hệ quả khác nhau (mục 10.6).
 *
 *   · FAST TRACK huỷ phần chưa thi. Điểm các phần đã hoàn thành GIỮ NGUYÊN. Đợt này chưa đủ
 *     kết quả vì phần bị huỷ — KHÔNG tính môn đó 0 điểm, và cũng không coi như môn vốn không
 *     yêu cầu. Không dựng Overall từ những phần còn lại.
 *   · NORMAL huỷ LỊCH HẸN thôi. Nghĩa vụ thi đủ bốn môn vẫn còn, môn đó chuyển sang "chờ
 *     Quản lý xếp lại" — không làm biến mất một môn để đợt trông như đã hoàn tất.
 */
function cancelPart(
  conn: any, actor: number | null, attempt: any, row: any, requestId: number, why: string,
) {
  const ratio = isRatio(attempt);
  if (ratio) {
    /* Bỏ lịch hẹn, giữ phạm vi bắt buộc: môn vẫn phải thi, chỉ là chưa biết tuần nào. */
    conn
      .prepare(
        `UPDATE attempt_skills SET planned_period_id = NULL, plan_source = 'manual',
                sit_status = 'scheduled', absent_from_no_show = 0, updated_at = ? WHERE id = ?`,
      )
      .run(nowIso(), row.id);
  } else {
    conn
      .prepare(`UPDATE attempt_skills SET sit_status = 'cancelled', absent_from_no_show = 0, updated_at = ? WHERE id = ?`)
      .run(nowIso(), row.id);
  }
  conn
    .prepare('UPDATE skill_move_requests SET cancelled_part = 1, updated_at = ? WHERE id = ?')
    .run(nowIso(), requestId);
  logSchedule(attempt.id, {
    action: ratio ? 'skill_appointment_cancelled' : 'skill_part_cancelled',
    field: row.skill, oldValue: row.period_code, newValue: null, reason: why, actor,
  });
  recomputeCompletionWeek(attempt.id, actor, 'vang');
  writeAudit({
    actorUserId: actor, action: ratio ? 'attempt.cancel_appointment' : 'attempt.cancel_part',
    entityType: 'assessment_attempt', entityId: attempt.id,
    entityLabel: `${laMtFt(attempt) ? `MT${attempt.attempt_no}` : attempt.kind} · ${row.skill}`,
    before: { week: row.period_code }, after: { reason: why, ratio },
  });
  notifyPlanners(
    attempt,
    ratio
      ? `Đã huỷ lịch hẹn ${skillName(row.skill)} — ${why}`
      : `Đã huỷ ${skillName(row.skill)} — ${why} Đợt này chưa đủ kết quả cho tới khi được khôi phục.`,
    requestId, actor, {},
    ratio ? `Đã huỷ lịch ${skillName(row.skill)}` : `Khôi phục kỹ năng ${skillName(row.skill)}`,
  );
}

/**
 * KHÔI PHỤC PHẦN ĐÃ HUỶ — chỉ Quản lý, và ĐẶT TUẦN MỚI TRONG CÙNG THAO TÁC (mục 10.6).
 *
 * Tách làm hai bước thì sẽ có những phần được khôi phục mà không có tuần, nằm im ở đúng
 * trạng thái mà cả mục này sinh ra để dọn.
 *
 * LUAT-34 (T14–15): Khôi phục ĐẶT LẠI chuỗi vắng (`absence_move_count = 0`). N38: web chỉ còn dùng ở LỚP THƯỜNG (dữ liệu "đã huỷ" cũ) —
 * Fast Track chọn tuần bằng Dời (`setSkillWeek`, L5) làm cùng việc.
 */
export function restoreCancelledSkill(p: Principal, attemptId: number, skill: string, periodId: number, opts: {
  reason?: string | null;
} = {}) {
  const attempt = loadAttempt(attemptId);
  if (!canDecide(p, attempt)) {
    throw forbidden('Chỉ Head mới khôi phục được kỹ năng đã huỷ và đặt tuần mới.');
  }
  /* N63 ② (B1-05): BPXL (`plan.week` xếp lịch) khôi phục kỹ năng khi CHƯA có điểm — cùng luật Xoá / Khôi phục lượt. */
  chanBpxlCoDiem(p, attempt, entrySkillsOf(skill as AssessedSkill), `${skillName(skill)} đã có điểm — nhờ Head khôi phục.`);
  const rows = ensureSkillRows(attemptId);
  const row = rows.find((r) => r.skill === skill);
  if (!row) throw badRequest('Kỹ năng không hợp lệ.');
  const ratio = isRatio(attempt);
  if (!ratio && row.sit_status !== 'cancelled') {
    throw loi(400, '{skill} chưa bị huỷ — không có gì để khôi phục.', { skill: skillName(skill) });
  }
  if (ratio && row.planned_period_id) {
    throw loi(400, '{skill} đang có lịch hẹn — dùng thao tác đổi lịch thường.', { skill: skillName(skill) });
  }

  const period = db().prepare('SELECT * FROM report_periods WHERE id = ?').get(periodId) as any;
  if (!period) throw notFound('Không tìm thấy tuần.');
  /* PR-MTa T21: Quản lý khôi phục vào tuần này / tuần đã qua được (em đã thi thật) — rồi nhập điểm ngay (T19). */
  const check = checkSkillWeekMove({ attemptId, skill: skill as AssessedSkill, newWeekStart: period.week_start });
  if (check.blockers.length) throw badRequest(check.blockers.join(' '));   // N130 (rà #2573)
  if (check.thuTu?.length) canXacNhan('{x} Vẫn xếp vào tuần này?', { x: check.thuTu.join(' ') }, 'Vẫn xếp');   // RKC: hỏi thay vì chặn

  return tx(() => {
    const conn = db();
    conn
      .prepare(
        `UPDATE attempt_skills SET sit_status = 'scheduled', absent_from_no_show = 0, huy_vang = 0, planned_period_id = ?,
                plan_source = 'manual', absence_move_count = 0, updated_at = ? WHERE id = ?`,
      )
      .run(periodId, nowIso(), row.id);
    /* OV-11a (TE-3): khôi phục = lịch mới, chuỗi mới — mọi dấu "-" cũ (cả Không dự thi) hết nghĩa. */
    if (!ratio) {
      const o = entrySkillsOf(skill as AssessedSkill);
      const tuanTin = laMtFt(attempt) ? tuanDauVang(attemptId, o) : [];   // B5-08
      conn.prepare(
        `UPDATE assessment_scores SET no_show_period_id = NULL, no_show_by = NULL, no_show_at = NULL, no_show_late = 0, no_show_settled_at = NULL, no_show_cu = 0
          WHERE attempt_id = ? AND skill IN (${o.map(() => '?').join(',')}) AND no_show_period_id IS NOT NULL`,
      ).run(attemptId, ...o);
      for (const t of tuanTin) capNhatTinVang(attempt.class_id, t, demoToday());
    }
    /* PR-MTb sau rà (I1): đề nghị dời đang chờ của kỹ năng này rút cùng lúc — không rút thì hết hạn quét huỷ lại kỹ năng vừa khôi phục. */
    rutDeNghiDoi(attemptId, skill);
    logSchedule(attemptId, {
      action: 'skill_part_restored', field: skill,
      oldValue: row.period_code, newValue: period.code,
      reason: opts.reason ?? 'Head khôi phục và đặt tuần mới', actor: p.userId,
    });
    const cw = recomputeCompletionWeek(attemptId, p.userId, 'vang', { xepTay: true });   // N239: tuần do Head chọn — chặn đảo thứ tự MT như xếp tay
    tinhLaiMtCu(attemptId, demoToday());
    refreshOutcome(p, attemptId);   // OV-1c: khôi phục phần thi có thể làm lượt hết chốt (Case đã có giữ nguyên)
    writeAudit({
      actorUserId: p.userId, action: 'attempt.restore_part', entityType: 'assessment_attempt',
      entityId: attemptId, entityLabel: `${attemptId} · ${skill}`,
      before: { sitStatus: row.sit_status, week: row.period_code, moveCount: row.absence_move_count }, after: { week: period.code, moveCount: 0 },
    });
    return { ok: true, completionWeek: cw, warnings: check.warnings };
  });
}

/** Quản lý của CHÍNH chi nhánh của lớp, cộng người có phạm vi toàn hệ thống. */
function quanLyCuaLop(classId: number | null): number[] {
  const conn = db();
  const cls = classId ? (conn.prepare('SELECT branch_id FROM classes WHERE id = ?').get(classId) as any) : null;
  return (conn
    .prepare(
      `SELECT DISTINCT ur.user_id FROM user_roles ur
         JOIN roles r ON r.id = ur.role_id
        WHERE r.key IN ('manager', 'system_admin', 'office_admin')   -- PR-OV2a: Admin xếp / dời lịch MT nên cũng nhận đề nghị dời
          AND ur.status = 'active'
          AND (ur.branch_id IS NULL OR ur.branch_id = ?)`,
    )
    .all(cls?.branch_id ?? -1) as any[]).map((m) => m.user_id).filter(Boolean);
}

/** Báo cho những người xếp lịch của chi nhánh — không gửi cho cả trường. */
function notifyPlanners(
  attempt: any, message: string, refId: number, actor: number | null,
  opts: { entityType?: string; dedupBase?: string } = {},
  /** PR-VAI-a (K1-42, Q20): tiêu đề = việc + em + lớp — không còn một tiêu đề lịch thi chung chung cho mọi trường hợp. */
  viec = 'Đề nghị dời lịch Test',
) {
  const conn = db();
  const ai = conn.prepare('SELECT s.full_name AS hv, (SELECT code FROM classes WHERE id = ?) AS lop FROM students s WHERE s.id = ?')
    .get(attempt.class_id ?? null, attempt.student_id) as any;
  const tieuDe = [viec, [ai?.hv, ai?.lop].filter(Boolean).join(' · ')].filter(Boolean).join(' · ');
  const managers = quanLyCuaLop(attempt.class_id).map((user_id) => ({ user_id }));
  for (const m of managers) {
    if (!m.user_id || m.user_id === actor) continue;
    notify({ nhom: 'biet',
      userId: m.user_id, kind: 'schedule_move', title: tieuDe,
      body: message, entityType: opts.entityType ?? 'skill_move_requests', entityId: refId,
      dedupKey: `${opts.dedupBase ?? `move:${refId}`}:${m.user_id}`,
    });
  }
}

// ================================================================ dấu '-' và chốt không dự thi (PR-G)

/**
 * OV-1b (đặc tả 3.3, thay chốt cuối Chủ nhật `settleNoShows`): "-" TRONG TUẦN THI CHỐT NGAY. Buổi là vắng khi MỌI ô nhập của buổi đều
 * "-" của chính tuần đang xếp và chưa ô nào có điểm (Writing: W1 + W2) — chưa đủ thì ô "-" vẫn là "Không có bài", chờ ô kia. Đủ →
 * `settleGroup`: lần 1 máy dời tuần sau tuần thi, lần 2 huỷ (N38). Gọi trong tx của `saveScore`. Trả kết quả khi vừa chốt, `false` khi chưa.
 */
export function chotVangNgay(conn: any, p: Principal, attempt: any, row: any, today: string): MoveOutcome | false {
  const entry = entrySkillsOf(row.skill as AssessedSkill);
  const o = conn.prepare(
    `SELECT id, skill, band, raw_score, no_show_period_id, no_show_settled_at, no_show_cu FROM assessment_scores
      WHERE attempt_id = ? AND skill IN (${entry.map(() => '?').join(',')})`,
  ).all(attempt.id, ...entry) as any[];
  const coDiem = (d: any) => d.band !== null || d.raw_score !== null;
  const dau = o.filter((d) => !coDiem(d) && d.no_show_period_id === row.planned_period_id && d.no_show_settled_at === null && !d.no_show_cu);
  /* LUAT-34 (T07): Writing — task kia "-" HOẶC đã có điểm thì buổi là vắng (dời cả W, điểm task kia đi theo); task kia còn trống thì chờ. */
  if (!dau.length || !entry.every((k) => o.some((d) => d.skill === k && (coDiem(d) || dau.includes(d))))) return false;
  return settleGroup(conn, attempt.id, row.id, row.skill, row.week_end, row.period_code ?? '', dau.map((d) => d.id), p.userId,
    'Vắng — dấu "-"', today);
}

/**
 * Chốt MỘT buổi. Trả false khi buổi đã được chốt hoặc đã đổi — nên chạy lặp là vô hại; chốt được thì trả kết quả dời / huỷ.
 *
 * CHỐNG CHỐT HAI LẦN (rà #119 mục 4): máy tự dời trả bài về `scheduled` ở TUẦN MỚI, nên "còn scheduled" không đủ — tiến trình thứ hai
 * (Netlify nhiều instance) đọc danh sách trước khi tiến trình đầu ghi sẽ chốt lại và sinh đề nghị "lần 2" giả. Điều kiện thật: dấu "-"
 * đầu buổi CHƯA chốt và vẫn nằm ĐÚNG tuần đang xếp. Xuất ra để phép kiểm dựng lại cuộc đua bằng danh sách cũ.
 */
export function settleGroup(
  conn: any, attemptId: number, schedId: number, assessed: string, weekEnd: string, periodCode: string,
  scoreIds: number[], actor: number | null, reason: string, today: string = demoToday(),
): MoveOutcome | false {
  /* 23:59:59 giờ Việt Nam của Chủ nhật tuần thi = 16:59:59Z (ngày hiệu lực của lần vắng = tuần thi, không phải lúc ghi). */
  const effective = `${weekEnd.slice(0, 10)}T16:59:59.000Z`;
  const changed = conn
    .prepare(
      `UPDATE attempt_skills
          SET sit_status = 'absent', absent_from_no_show = 1, sit_by = ?, sit_at = ?, sit_note = ?, updated_at = ?
        WHERE id = ? AND sit_status IN ('scheduled', 'sat')
          AND EXISTS (SELECT 1 FROM assessment_scores sc WHERE sc.id = ? AND sc.no_show_settled_at IS NULL
                         AND sc.no_show_period_id = attempt_skills.planned_period_id)`,
    )
    .run(actor, effective, reason, nowIso(), schedId, scoreIds[0]).changes;
  if (!changed) return false;
  capNhatConOCho([attemptId]);   // TD7b: ô vừa thành `absent` — không còn chờ điểm (nếu sau đó dời tuần thì recomputeCompletionWeek tính lại)
  conn
    .prepare(`UPDATE assessment_scores SET no_show_settled_at = ? WHERE id IN (${scoreIds.map(() => '?').join(',')}) AND no_show_settled_at IS NULL`)
    .run(nowIso(), ...scoreIds);
  logSchedule(attemptId, {
    action: 'skill_no_show_settled', field: assessed, oldValue: 'scheduled', newValue: 'absent',
    reason: `${reason} (tuần ${periodCode})`, actor,
  });
  const attempt = conn.prepare('SELECT * FROM assessment_attempts WHERE id = ?').get(attemptId) as any;
  writeAudit({
    actorUserId: actor, action: 'attempt.no_show_settled', entityType: 'assessment_attempt', entityId: attemptId,
    entityLabel: `${laMtFt(attempt) ? `MT${attempt.attempt_no}` : attempt.kind} · ${assessed}`,
    before: { sitStatus: 'scheduled' }, after: { sitStatus: 'absent', week: periodCode },
  });
  /* Q-A, K4-03 · N38 — MÁY TỰ XỬ LÝ NGAY TRONG CÙNG GIAO DỊCH: lần 1 dời tuần sau tuần thi, lần 2 huỷ. Lớp thường không qua đây (Mock + MT0). */
  const row = ensureSkillRows(attemptId).find((r) => r.skill === assessed)!;
  const kq = xuLyVangMotKyNang(conn, null, attempt, row, { lyDo: 'Vắng — tự dời' });
  /* BPXL-2 (N57), N629: tin vắng của lần này cho BPXL — chỉ để biết (đã dời / đã huỷ), không việc. */
  if (laMtFt(attempt)) baoVangMoi(attempt.class_id, mondayOf(weekEnd.slice(0, 10)), attemptId, assessed, today);
  if (kq.result === 'moved') {
    /* Báo GVCN + GVBM đúng kỹ năng (W1, W2 là hai người). Trùng thông báo bị chặn bởi dedupKey. Câu nêu ĐÚNG em và MT — danh sách thông báo không có ngữ cảnh. */
    const tuanMoi = tuanLich(ensureSkillRows(attemptId).find((r) => r.skill === assessed)!.week_start, today);
    const em = (conn.prepare('SELECT full_name FROM students WHERE id = ?').get(attempt.student_id) as any)?.full_name ?? 'học viên';
    for (const t of conn
      .prepare(
        `SELECT DISTINCT user_id FROM teacher_assignments
          WHERE class_id = ? AND status = 'active' AND (is_core = 1 OR skill IN (${entrySkillsOf(assessed as AssessedSkill).map(() => '?').join(',')}))`,
      )
      .all(attempt.class_id, ...entrySkillsOf(assessed as AssessedSkill)) as any[]) {
      if (t.user_id === actor) continue;   // OV-1b: người vừa gõ "-" đã thấy kết quả ngay ở ô
      notify({ nhom: 'bo',
        userId: t.user_id, kind: 'tu_doi_lich', title: `Đã dời bài vắng · ${em}`,   // PR-VAI-a (Q19): tin để biết, tách khỏi schedule_move
        body: `Đã tự dời ${skillName(assessed)} của ${em} · MT${attempt.attempt_no} sang ${tuanMoi} (vắng lần ${kq.moveNo}).`,
        entityType: 'assessment_attempt', entityId: attemptId,
        dedupKey: `no_show:${attemptId}:${assessed}:${weekEnd.slice(0, 10)}:${t.user_id}`,
      });
    }
  }
  return kq;
}

// ================================================================ xoá "-" = hết vắng (PR-BV, chủ sản phẩm 06/10 bản 2)

/** Dòng lịch sử lịch là QUYẾT ĐỊNH của người về lịch / trạng thái thi (khi `actor_user_id` có người). */
const QUYET_DINH_LICH = [
  'skill_week_set', 'skill_week_moved_absence', 'skill_move_decision_undone', 'skill_week_restored', 'skill_part_restored', 'skill_part_cancelled', 'skill_appointment_cancelled',
  'skill_skipped', 'skill_restored', 'skill_sit_status', 'skill_unscheduled', 'skill_huy_tay', 'skill_bo_huy_tay',
];

/**
 * SAU LẦN CHỐT VẮNG GẦN NHẤT của (lượt, kỹ năng): `daCong` — lần chốt đó đã được cộng một lần dời do vắng; `giuLich` — đã có QUYẾT ĐỊNH
 * CỦA NGƯỜI về lịch / trạng thái (duyệt, từ chối, khôi phục, xếp lại…; đổi hạn chấm không tính). Dùng chung Bỏ vắng (`goVangDaChot`) và
 * migrate OV-1b (gỡ vắng do "-" nhập bù đã chốt theo luật cũ).
 */
export function sauLanChot(conn: any, attemptId: number, assessed: string): { daCong: boolean; giuLich: boolean } {
  const chot = conn.prepare(`SELECT id FROM attempt_schedule_history WHERE attempt_id = ? AND field = ? AND action = 'skill_no_show_settled' ORDER BY id DESC LIMIT 1`)
    .get(attemptId, assessed) as any;
  const sau = chot ? conn.prepare('SELECT action, actor_user_id FROM attempt_schedule_history WHERE attempt_id = ? AND field = ? AND id > ?')
    .all(attemptId, assessed, chot.id) as any[] : [];
  return {
    daCong: sau.some((h) => h.action === 'skill_week_moved_absence'),
    giuLich: sau.some((h) => h.actor_user_id !== null && QUYET_DINH_LICH.includes(h.action)),
  };
}

/**
 * AI GỠ ĐƯỢC DẤU "-" (Mock đã chốt + lớp thường). `null` = được; chuỗi = câu lỗi 403.
 * Quản lý / Quản trị (xếp lịch được lớp), người được nhập ô đó, GVCN lớp: MỌI LÚC (OV-13h, chủ SP 15/10 — bỏ hạn thứ Tư sau tuần gốc).
 * CV-SUA-1011 (chủ SP 10/11 "lỡ bấm nhầm thành vắng xong bị khoá thì vẫn phải được bấm sửa lại / bỏ vắng"; luật "không khoá cứng" 07/11): cả khi vắng
 * lần 2 đã huỷ phần thi — thay "chỉ Quản lý" (L5). `daHuyPhan` / `hoanTac` giữ trong chữ ký cho nơi gọi, không còn chặn.
 */
export function duocGoDau(p: Principal, o: {
  classId: number; skill: string; today: string;
  /** Loại lượt — B' 6a (chủ SP 10/11): S của MT0 lớp thường là chấm chéo, GV Speaking gỡ được như GV chấm ô đó. */
  kind?: string | null;
  /** Quyền nhập ô đó đã tính sẵn ở nơi gọi (bảng nhiều ô) — bỏ trống thì hỏi `scoreEditPath`. */
  duocNhap?: boolean;
  daHuyPhan?: boolean;
  /** LUAT-34 (T09): Hoàn tác — chính người vừa gõ "-", trong cửa sổ `duocHoanTacVang` — gỡ được cả khi "-" vừa huỷ phần thi (vắng 2 lần). */
  hoanTac?: boolean;
  /** N71 · Q2: lượt của ô — GV cũ gỡ được "-" ở ô mình giữ lúc thi (`scoreEditPath` theo ô). */
  attemptId?: number;
}): string | null {
  if (qlDiem(p, { classId: o.classId })) return null;
  if (vangLichMt(p, { class_id: o.classId, kind: o.kind })) return null;   // N161: BPXL gỡ vắng lịch MT (Mock / MT0); lớp thường không truyền `kind` — giữ BPXL-1
  if (!(o.duocNhap ?? scoreEditPath(p, o.classId, o.skill, { lich_su: 0, kind: o.kind, id: o.attemptId }) !== null) && !isCoreTeacherOf(p, o.classId, o.today)) {
    return teachesClass(p, o.classId, o.today) ? 'Chỉ GV chấm kỹ năng này, GVCN hoặc Head gỡ được dấu "-".' : 'Bạn không có quyền với lớp này.';
  }
  return null;
}

/** Dấu "-" ĐÃ CHỐT của một ô Mock (không phải MT cũ) — dòng điểm, hoặc null. */
export function dauDaChot(attemptId: number, skill: string): any | null {
  return db().prepare(
    `SELECT s.*, rp.week_start AS goc_start FROM assessment_scores s JOIN report_periods rp ON rp.id = s.no_show_period_id
      WHERE s.attempt_id = ? AND s.skill = ? AND s.no_show_settled_at IS NOT NULL AND s.no_show_cu = 0 AND s.band IS NULL AND s.raw_score IS NULL`,
  ).get(attemptId, skill) ?? null;
}

/**
 * XOÁ "-" ĐÃ CHỐT CỦA MOCK = TRẢ NHƯ TRƯỚC KHI GÕ (PR-BV). Gỡ dấu cả buổi (Writing: W1 + W2), rồi:
 *   · lần chốt đó chỉ có MÁY xử lý (tự dời / chờ duyệt / huỷ vắng 2 lần / hết hạn) → về tuần gốc, `scheduled`, `huy_vang = 0`;
 *   · đã có QUYẾT ĐỊNH CỦA NGƯỜI sau lần chốt (duyệt, từ chối, khôi phục, không mock lại, xếp lại…) → giữ lịch + trạng thái (G2).
 * Lần vắng −1 khi lần chốt đó đã được cộng (`skill_week_moved_absence` sau chốt). Đề nghị dời đang chờ rút; thẻ đã quyết ghi "vắng đã gỡ".
 * Không chuông (đã gửi giữ nguyên, không gửi mới), không `tinhLaiMtCu` (trả về lịch đã có, G7).
 */
export function goVangDaChot(p: Principal, attemptId: number, skill: string, dau: any, today: string) {
  const conn = db();
  const a = loadAttempt(attemptId);
  const assessed = assessedSkillOf(skill);
  const hien = ensureSkillRows(attemptId).find((r) => r.skill === assessed)!;
  const hoanTac = dau.no_show_by === p.userId && duocHoanTacVang(dau.no_show_at, Date.now());
  const loi = duocGoDau(p, { classId: a.class_id, skill, today, kind: a.kind, daHuyPhan: hien.sit_status === 'cancelled', hoanTac, attemptId });
  if (loi) throw forbidden(loi);
  const entry = entrySkillsOf(assessed);
  const chiGhi = luotChiGhiDiem(attemptId, entry);   // N363
  return tx(() => {
    const row = ensureSkillRows(attemptId).find((r) => r.skill === assessed)!;
    const { daCong, giuLich: quyetDinh } = sauLanChot(conn, attemptId, assessed);
    /* OV-1b: ô khác của buổi (W1 khi gỡ W2) đã có điểm ở tuần mới → giữ lịch, không kéo điểm đó về tuần cũ. */
    /* LUAT-34 (T07): chỉ điểm ô kia nhập SAU lần chốt (đã thi ở tuần mới) mới giữ lịch — điểm có từ trước (W1 điểm + W2 "-" nhầm) thì trả về tuần cũ. */
    const giuLich = quyetDinh || (conn.prepare(
      `SELECT 1 FROM assessment_scores WHERE attempt_id = ? AND skill IN (${entry.map(() => '?').join(',')}) AND (band IS NOT NULL OR raw_score IS NOT NULL)
          AND entered_at > ?`,
    ).get(attemptId, ...entry, dau.no_show_settled_at) !== undefined);
    const lan = Math.max(0, row.absence_move_count - (daCong ? 1 : 0));
    /* SUA-RA-1311: còn lần vắng trước (`lan` > 0) → chuỗi "-" chưa hết: lịch đang đứng do lần đó (`manual`) — giữ nguồn lịch + bản nhớ. */
    const hetChuoi = lan === 0;
    if (giuLich) {
      /* #1418: giữ lịch (có quyết định của người / điểm tuần mới) — nguồn lịch hiện tại đúng; hết chuỗi thì bỏ bản nhớ. */
      conn.prepare(`UPDATE attempt_skills SET absence_move_count = ?, absent_from_no_show = 0, plan_source_truoc_vang = CASE WHEN ? THEN NULL ELSE plan_source_truoc_vang END,
              updated_at = ? WHERE id = ?`).run(lan, hetChuoi ? 1 : 0, nowIso(), row.id);
    } else {
      /* N130 (rà #2573): tuần gốc đã có lượt MT khác của HV (xếp sau lần "-") → trả về tuần trống kế tiếp, không chồng (≤ 12 tuần). */
      let ve = conn.prepare('SELECT * FROM report_periods WHERE id = ?').get(dau.no_show_period_id) as any;
      if (ve && laLuotMt(a.kind)) for (let i = 0; i < 12 && mtKhacCungTuan(a.cycle_id, attemptId, ve.week_start).length; i += 1) ve = nextWeekOf(ve.week_start);
      conn.prepare(
        /* G1-02: hết chuỗi → trả cả nguồn lịch như trước lần "-" đầu (`plan_source_truoc_vang`, NULL = giữ) — đổi mốc lớp dời được lại kỹ năng `auto`. */
        `UPDATE attempt_skills SET planned_period_id = ?, sit_status = 'scheduled', sit_note = NULL, absent_from_no_show = 0, huy_vang = 0,
                plan_source = CASE WHEN ? THEN COALESCE(plan_source_truoc_vang, plan_source) ELSE plan_source END,
                plan_source_truoc_vang = CASE WHEN ? THEN NULL ELSE plan_source_truoc_vang END,
                absence_move_count = ?, updated_at = ? WHERE id = ?`,
      ).run(ve?.id ?? dau.no_show_period_id, hetChuoi ? 1 : 0, hetChuoi ? 1 : 0, lan, nowIso(), row.id);
    }
    conn.prepare(
      `UPDATE assessment_scores SET no_show_period_id = NULL, no_show_by = NULL, no_show_at = NULL, no_show_late = 0, no_show_settled_at = NULL
        WHERE attempt_id = ? AND skill IN (${entry.map(() => '?').join(',')}) AND no_show_cu = 0`,
    ).run(attemptId, ...entry);
    rutDeNghiDoi(attemptId, assessed);
    /*
     * Gõ lại "-" sau khi gỡ là một lần chốt MỚI. Khoá chống trùng của đề nghị cũ không được nuốt đề nghị mới, và số lần dời của đề nghị
     * đã duyệt / từ chối / hết hạn của lần chốt này phải nhường chỗ (bảng có UNIQUE (attempt, skill, move_no); lần vắng vừa −1).
     * ponytail: "cất" move_no bằng cộng bội 100 (thẻ đọc `move_no % 100`) vì PR này không migrate; có migrate thì đổi UNIQUE thành chỉ mục một
     * phần `WHERE status = 'pending'` và bỏ phép cất này.
     */
    conn.prepare(`UPDATE skill_move_requests SET idempotency_key = NULL WHERE attempt_id = ? AND skill = ? AND status = 'withdrawn'`).run(attemptId, assessed);
    const tran = (conn.prepare('SELECT COALESCE(MAX(move_no), 0) m FROM skill_move_requests WHERE attempt_id = ? AND skill = ?').get(attemptId, assessed) as any).m as number;
    conn.prepare(
      `UPDATE skill_move_requests SET move_no = ? + (move_no % 100), idempotency_key = NULL, updated_at = ?
        WHERE attempt_id = ? AND skill = ? AND status IN ('approved', 'declined', 'expired') AND move_no < 100 AND created_at >= ?`,
    ).run((Math.floor(tran / 100) + 1) * 100, nowIso(), attemptId, assessed, dau.no_show_settled_at);
    conn.prepare(
      `UPDATE yeu_cau_duyet SET ly_do_dong = 'vắng đã gỡ' WHERE doi_tuong_loai = 'skill_move' AND trang_thai IN ('duyet', 'tu_choi')
          AND doi_tuong_id IN (SELECT id FROM skill_move_requests WHERE attempt_id = ? AND skill = ? AND created_at >= ?)`,
    ).run(attemptId, assessed, dau.no_show_settled_at);
    const moi = ensureSkillRows(attemptId).find((r) => r.skill === assessed)!;
    logSchedule(attemptId, {
      action: 'skill_absence_undone', field: assessed, oldValue: row.period_code, newValue: moi.period_code,
      reason: giuLich ? 'Gỡ vắng — giữ lịch (đã có quyết định)' : 'Gỡ vắng — trả lịch như trước khi gõ "-"', actor: p.userId,
    });
    recomputeCompletionWeek(attemptId, p.userId, 'vang');
    writeAudit({
      actorUserId: p.userId, action: 'score.no_show_cleared', entityType: 'assessment_attempt', entityId: attemptId, entityLabel: skill,
      before: { week: row.period_code, moveCount: row.absence_move_count, sitStatus: row.sit_status, huyVang: !!row.huy_vang },
      after: { week: moi.period_code, moveCount: moi.absence_move_count, sitStatus: moi.sit_status, huyVang: !!moi.huy_vang, giuLich },
    });
    if (laMtFt(a)) capNhatTinVang(a.class_id, dau.goc_start, today);   // BPXL-2: tin bớt HV (hết HV → xoá), không hiện lại là mới
    refreshOutcome(p, attemptId, false, chiGhi);
    const fresh = conn.prepare('SELECT * FROM assessment_attempts WHERE id = ?').get(attemptId) as any;
    return {
      score: conn.prepare('SELECT * FROM assessment_scores WHERE attempt_id = ? AND skill = ?').get(attemptId, skill),
      result: resultOf(fresh), attemptStatus: fresh.status,
      goVang: { tuanVe: moi.week_start ? tuanLich(moi.week_start, today) : null, giuLich, lanVang: moi.absence_move_count as number },
    };
  });
}

/**
 * T38 "Báo vắng" (PR-XLMT, K4-28, Q10): ghi "-" cho MỌI ô nhập của kỹ năng (W = W1 + W2) rồi CHỐT NGAY qua `settleGroup` — một luật với "-" ở
 * ô (N38): lần 1 dời tuần sau tuần thi, lần 2 huỷ; MT cũ của KỸ NĂNG (`laMtCuKyNang`) → Không dự thi (dấu `no_show_cu`), không chuông. GVCN / Quản lý.
 */
export function baoVang(p: Principal, attemptId: number, skill: string, lyDo: string | null | undefined, today: string = demoToday(),
  /** Đợt 71e: điểm từng ô lúc mở `{ listening: [số câu, band, 4 tiêu chí] }`. */ diemLucMo?: Record<string, unknown>) {
  /* R1-L5: khôi phục lượt đã huỷ (hỏi RKC) + các bước kiểm + ghi vắng trong MỘT giao dịch — kiểm lỗi thì lượt không bị mở lại mà vắng không ghi. */
  return tx(() => baoVangTrong(p, attemptId, skill, lyDo, today, diemLucMo));
}
function baoVangTrong(p: Principal, attemptId: number, skill: string, lyDo: string | null | undefined, today: string, diemLucMo?: Record<string, unknown>) {
  const conn = db();
  let a = loadAttempt(attemptId);
  /* NHAP-DIEM-a (chủ SP 14/11 "GV nhập có quyền ghi vắng, bỏ vắng"): + người nhập được ô của kỹ năng — như gõ "-" ở ô. */
  const quyenDiem = canRequest(p, a) || (!!a.class_id && entrySkillsOf(skill as AssessedSkill).some((e) => scoreEditPath(p, a.class_id, e, { lich_su: a.lich_su ?? 0, kind: a.kind, id: a.id }) !== null));
  if (!quyenDiem && !vangLichMt(p, a)) throw forbidden('Chỉ người nhập được ô này, GVCN của lớp, Head và người xếp lịch báo vắng được.');
  /* N161: chỉ nhờ quyền xếp lịch (BPXL) thì không đụng điểm — kỹ năng đã có điểm (báo vắng sẽ cất điểm) để GV / Head. */
  if (!quyenDiem) chanBpxlCoDiem(p, a, entrySkillsOf(skill as AssessedSkill), 'Kỹ năng đã có điểm — GV hoặc Head báo vắng.');
  if (isRatio(a)) throw badRequest('Bài lớp thường báo vắng ở bảng điểm lớp thường.');   // chủ SP 14/11: MT0 báo vắng như Mock (N38)
  if (a.status === 'cancelled') { moLaiLuotNeuHuy(p, a); a = loadAttempt(attemptId); }   // RKC: hỏi rồi khôi phục lượt
  const row = ensureSkillRows(attemptId).find((r) => r.skill === skill);
  if (!row?.required) throw loi(400, '{skill} không nằm trong lượt này.', { skill: skillName(skill) });
  const boTask = row.bo_task;
  /* RKC: "đã làm bài" (kể cả còn điểm — huỷ điểm bên dưới, sau khi hỏi) vẫn báo vắng được. */
  if (!['scheduled', 'sat'].includes(row.sit_status) || !row.planned_period_id || !row.week_start || !row.week_end) {
    throw loi(400, '{skill} không còn chờ làm bài (đã làm bài, đang vắng hoặc đã huỷ) — không báo vắng được.', { skill: skillName(skill) });
  }
  if (row.week_start.slice(0, 10) > mondayOf(today) && entrySkillsOf(skill as AssessedSkill).some((e) => dauDaChot(attemptId, e))) {
    throw loi(400, CAU_DA_DOI_VANG, { x: skillName(skill), tuan: tuanLich(row.week_start, today) });   // Đợt 61 ý 47: một luật với gõ "-"
  }
  /* NHAP-DIEM-a (PTA 14/11): chưa tới tuần Test = báo trước — ghi cho đúng tuần Test đó, N38 như gõ "-" (không chặn, không kéo về tuần này). */
  /* N38 L3: MT cũ xét theo tuần thi của KỸ NĂNG (cả lượt `lich_su`) → Không dự thi, không dời, không đếm. Ghi muộn tuần gần → chốt như trong tuần.
     RKC: lớp đã kết thúc (không còn tuần để dời) → Không dự thi. */
  const khongDuThi = laLopKetThuc(a.class_id) || laMtCuKyNang(row.week_start, today);
  const late = today > row.week_end.slice(0, 10);
  const chiGhi = luotChiGhiDiem(attemptId, entrySkillsOf(skill as AssessedSkill));   // N363
  /* NHAP-DIEM-b (PTA 14/11, thay hỏi RKC-B): ô của kỹ năng đã có điểm → cất điểm (Khôi phục được) rồi báo vắng — cùng giao dịch; web báo kèm Hoàn tác (= Khôi phục). */
  const oDiem = entrySkillsOf(skill as AssessedSkill).filter((k) => k !== boTask)
    .map((e) => ({ o: conn.prepare('SELECT * FROM assessment_scores WHERE attempt_id = ? AND skill = ?').get(attemptId, e) as any, lucMo: diemLucMo?.[e], skill: e }))
    .filter(({ o }) => o && ((o.band ?? null) !== null || (o.raw_score ?? null) !== null));
  kiemTrungVangMt(p, attemptId, oDiem, today);
  const coDiem = oDiem.map((x) => x.skill);
  return tx(() => {
    for (const e of coDiem) saveScore(p, attemptId, e, { rawScore: null, criteria: [null, null, null, null], lyDo: 'Báo vắng' });
    const ids: number[] = [];
    const now = nowIso();
    for (const e of entrySkillsOf(skill as AssessedSkill).filter((k) => k !== row.bo_task)) {   // P8: task Writing không học không ghi "-"
      const s = conn.prepare('SELECT * FROM assessment_scores WHERE attempt_id = ? AND skill = ?').get(attemptId, e) as any;
      if (s && ((s.band ?? null) !== null || (s.raw_score ?? null) !== null)) throw loi(400, '{skill} đã có điểm — không báo vắng.', { skill: skillName(skill) });
      if (s) {
        conn.prepare(`UPDATE assessment_scores SET no_show_period_id = ?, no_show_by = ?, no_show_at = ?, no_show_late = ?, no_show_settled_at = ?, no_show_cu = ? WHERE id = ?`)
          .run(row.planned_period_id, p.userId, now, late ? 1 : 0, khongDuThi ? now : null, khongDuThi ? 1 : 0, s.id);
        ids.push(s.id);
      } else {
        ids.push(Number(conn.prepare(`INSERT INTO assessment_scores (attempt_id, skill, no_show_period_id, no_show_by, no_show_at, no_show_late, no_show_settled_at, no_show_cu) VALUES (?,?,?,?,?,?,?,?)`)
          .run(attemptId, e, row.planned_period_id, p.userId, now, late ? 1 : 0, khongDuThi ? now : null, khongDuThi ? 1 : 0).lastInsertRowid));
      }
    }
    if (khongDuThi) {
      writeAudit({
        actorUserId: p.userId, action: 'score.no_show', entityType: 'assessment_attempt', entityId: attemptId, entityLabel: skill,
        before: null, after: { noShow: true, week: row.period_code, late, khongDuThi: true, lyDo: lyDo?.trim() || null },
      });
      refreshOutcome(p, attemptId, false, chiGhi);
      return { daDoi: false, tuanMoi: null, huyVang: false, khongDuThi: true, canhBao: null, daCat: coDiem.length > 0 };
    }
    const kq = settleGroup(conn, attemptId, row.id, skill, row.week_end!, row.period_code ?? '', ids, p.userId, lyDo?.trim() ? `Báo vắng: ${lyDo.trim()}` : 'Báo vắng', today);
    refreshOutcome(p, attemptId, false, chiGhi);   // OV-1c: vắng = kỹ năng thiếu đã xong → lượt có thể chốt
    const sau = ensureSkillRows(attemptId).find((r) => r.skill === skill)!;
    return { daDoi: sau.sit_status === 'scheduled', tuanMoi: sau.week_start, huyVang: !!sau.huy_vang, khongDuThi: false, canhBao: kq ? kq.canhBao : null, daCat: coDiem.length > 0 };
  });
}

/**
 * NHAP-DIEM-a (chủ SP 14/11 "hủy điểm = xoá khỏi danh sách điểm trong kĩ năng MT, coi như không làm - và có thể khôi phục"; "chỉ hủy 1 kĩ năng";
 * đặc tả `2026-11-14-nhap-diem-tu-do-design.md` cách A): HUỶ ĐIỂM / KHÔI PHỤC MỘT KỸ NĂNG của một em — MỘT đường cho Mock, MT0, lớp thường
 * (gộp Huỷ điểm `keHoach.huyDiem` + Huỷ môn LG-9 + Khôi phục điểm `khoiPhucDiem`). `skill` = kỹ năng hoặc ô của nó (W1 / W2 → cả Writing, 6b).
 *  · Huỷ: ô có điểm → cất (`catDiemO`, giữ nhận xét / nhóm / ngày nhập đầu) rồi trống; kỹ năng → "Đã huỷ" (`cancelled` + `huy_vang`, giữ tuần,
 *    `huyVangNoi` — cùng kết cục huỷ vắng 2 lần N38): hết việc / nợ / quá hạn ở mọi nơi (`conPhaiNhap`), kết quả bài tính trên kỹ năng còn lại.
 *  · Khôi phục: kỹ năng về đúng tuần, số lần vắng giữ; "-" của chính tuần đó (lần vắng đã huỷ) gỡ — vắng tiếp lại huỷ theo N38; điểm cất trả đủ
 *    (`traDiemCat`, ô đã có điểm mới → hỏi). Kỹ năng chưa huỷ mà còn điểm cất (xoá ô / "-" đè điểm) → trả điểm, "-" đè lên thì Bỏ vắng trước.
 * Ai: người nhập được ô (GV môn, GV Speaking chéo), GVCN lớp, Quản lý. Không hộp xác nhận (Hoàn tác / Khôi phục), không khoá N15 (thao tác điểm).
 */
export function huyDiemKn(p: Principal, attemptId: number, skill: string, huy: boolean, lyDo?: string | null, today: string = demoToday()) {
  const conn = db();
  const a = loadAttempt(attemptId);
  const thuong = isRatio(a);
  const kn = thuong ? skill : assessedSkillOf(skill);
  const o: string[] = thuong ? [kn] : entrySkillsOf(kn as AssessedSkill);
  const lq = { lich_su: a.lich_su ?? 0, kind: a.kind, id: a.id };
  const duoc = canRequest(p, a) || (!!a.class_id && o.some((e) => scoreEditPath(p, a.class_id, e, lq) !== null
    || can(p, PERMISSIONS.SCORE_EDIT, { classId: a.class_id, studentId: a.student_id, skill: e, attemptId: a.id })));
  if (!duoc) throw loi(403, 'Chỉ người nhập được ô này, GVCN lớp hoặc Head huỷ / khôi phục được điểm.');
  if (a.status === 'cancelled') throw badRequest('Lượt này đã huỷ — khôi phục lượt trước.');
  const chiGhi = thuong ? chamBuBaiCu(a, o) : luotChiGhiDiem(attemptId, o);   // N363: huỷ / khôi phục điểm lộ trình đã kết thúc — không Case; N484: điểm chấm bù cũng vậy
  return tx(() => {
    const row = ensureSkillRows(attemptId).find((r) => r.skill === kn);
    if (!row?.required) throw loi(400, '{skill} không nằm trong bài này.', { skill: skillName(kn) });
    const ly = lyDo?.trim() || null;
    if (huy) {
      if (row.sit_status === 'cancelled') return { ok: true as const, o: [] as string[] };   // bấm lại: vô hại
      const huyO: string[] = [];
      for (const e of o) {
        const s = conn.prepare('SELECT * FROM assessment_scores WHERE attempt_id = ? AND skill = ?').get(attemptId, e) as any;
        if (!s || [s.raw_score, s.band, s.c1, s.c2, s.c3, s.c4].every((v) => v == null)) continue;
        catDiemO(conn, { attemptId, row: s, actor: p.userId, lyDo: ly ?? 'Huỷ điểm' });
        conn.prepare(`UPDATE assessment_scores SET raw_score = NULL, c1 = NULL, c2 = NULL, c3 = NULL, c4 = NULL, band = NULL, entered_by = NULL, entered_at = NULL
                       WHERE id = ?`).run(s.id);
        writeAudit({
          actorUserId: p.userId, action: thuong ? 'regular.score' : 'score.edit', entityType: thuong ? 'assessment_score' : 'assessment_attempt',
          entityId: thuong ? s.id : attemptId, entityLabel: thuong ? `${a.kind} · ${e}` : e,
          before: s, after: { ...s, raw_score: null, c1: null, c2: null, c3: null, c4: null, band: null, entered_by: null, entered_at: null, lyDo: ly ?? 'Huỷ điểm' },
        });
        huyO.push(e);
      }
      rutDeNghiDoi(attemptId, kn);
      huyVangNoi(conn, p.userId, a, row, row.absence_move_count, ly ?? 'Huỷ điểm');   // gồm tính lại tuần hoàn tất + ô chờ
      /* N219 A1 (khuôn điểm 2): lớp thường tính lại theo luật lớp thường — môn huỷ hết điểm thì tín hiệu rút, Case dựng trên điểm đó máy đóng, Trao đổi với PH theo điểm còn lại. */
      if (thuong) refreshRegularOutcome(p, attemptId, chiGhi); else refreshOutcome(p, attemptId, false, chiGhi);
      return { ok: true as const, o: huyO };
    }
    const ban = banMoCuaO(conn, attemptId, o);
    const daHuy = row.sit_status === 'cancelled';
    if (!daHuy && !ban.length) throw loi(400, '{x} không có điểm đã huỷ để khôi phục.', { x: skillName(kn) });
    /* N81 (PTA rà #2349): ô huỷ vì quá hạn chấm mở lại bằng NHẬP ĐIỂM — Khôi phục không điểm thì đêm sau lại huỷ âm thầm. */
    if (daHuy && row.huy_vang === 3 && !ban.length) throw loi(400, 'Nhập điểm để mở lại ô.');
    if (daHuy) {
      /* N38 L2: "-" của CHÍNH tuần đang giữ là lần vắng vừa huỷ — gỡ, không thì gõ "-" lại ở tuần đó "vô hại", không huỷ lại được. */
      if (row.planned_period_id) {
        conn.prepare(
          `UPDATE assessment_scores SET no_show_period_id = NULL, no_show_by = NULL, no_show_at = NULL, no_show_late = 0, no_show_settled_at = NULL
            WHERE attempt_id = ? AND skill IN (${o.map(() => '?').join(',')}) AND no_show_period_id = ? AND no_show_cu = 0 AND band IS NULL AND raw_score IS NULL`,
        ).run(attemptId, ...o, row.planned_period_id);
      }
      conn.prepare(`UPDATE attempt_skills SET sit_status = 'scheduled', huy_vang = 0, absent_from_no_show = 0, updated_at = ? WHERE id = ?`).run(nowIso(), row.id);
      logSchedule(attemptId, { action: 'skill_bo_huy_tay', field: kn, oldValue: null, newValue: row.period_code, reason: ly ?? 'Khôi phục', actor: p.userId });
      writeAudit({
        actorUserId: p.userId, action: 'attempt.restore_part', entityType: 'assessment_attempt', entityId: attemptId,
        entityLabel: `${laMtFt(a) ? `MT${a.attempt_no}` : a.kind} · ${kn}`, before: { sitStatus: 'cancelled', huyVang: !!row.huy_vang },
        after: { sitStatus: 'scheduled', week: row.period_code, lan: row.absence_move_count },
      });
    } else if (thuong) {
      /* "-" đè điểm rồi Khôi phục = như trước khi gõ "-": trả lịch về tuần cũ (gỡ dấu) rồi trả điểm. */
      if ((conn.prepare('SELECT no_show_period_id n FROM assessment_scores WHERE attempt_id = ? AND skill = ?').get(attemptId, kn) as any)?.n) {
        reportRegularNoShow(p, attemptId, kn, false, today);
      }
    } else {
      const dau = o.map((e) => dauDaChot(attemptId, e)).find(Boolean);
      if (dau) goVangDaChot(p, attemptId, dau.skill, dau, today);
    }
    traDiemCat(conn, p, attemptId, ban);
    /* Có điểm thì đã thi (như `saveScore`) — Khôi phục về đúng "đã làm bài" như trước khi huỷ. Lớp thường không dùng `sat`. */
    if (!thuong && ban.some((x) => x.d.band != null)) {
      conn.prepare(`UPDATE attempt_skills SET sit_status = 'sat', updated_at = ? WHERE id = ? AND sit_status = 'scheduled'`).run(nowIso(), row.id);
    }
    recomputeCompletionWeek(attemptId, p.userId, 'vang');
    if (thuong) refreshRegularOutcome(p, attemptId, chiGhi); else refreshOutcome(p, attemptId, false, chiGhi);   // N219 A1: khôi phục điểm → tín hiệu, Case, Trao đổi với PH theo luật lớp thường
    return { ok: true as const, o: ban.map((x) => x.d.skill as string) };
  });
}

