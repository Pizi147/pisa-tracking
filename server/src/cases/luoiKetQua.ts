/**
 * GD-20c LUOI-KET-QUA-PA (mockup ⑫ C2, [XM-7]): dữ liệu lưới "Ghi kết quả PA" của MỘT dòng gộp ở Công việc (cùng lớp + cùng kỳ) — MỘT câu đọc mọi PA (+ một câu phạm vi em)
 * của dòng (id do web gửi, chính các việc `/my-work` đã trả): nội dung PA, người dạy, kỳ, nháp máy chủ, MT gần nhất + kỳ vọng (mốc Case như
 * `ketQuaGanNhat`), hạn kỳ sau khi lưu Giữ nguyên (`hanKe` như máy chủ khi ghi). Lưu từng dòng đi `POST /interventions/:id/result` sẵn có.
 *
 * Quyền đọc = quyền xem Case (`kiemXemCase`): xem lượt của em, hoặc là người giữ việc của PA đang chạy. PA ngoài quyền bị bỏ khỏi kết quả (không 403
 * cả lưới — dòng đó vẫn mở được bằng "Mở đầy đủ", nơi báo đúng lý do).
 * TU2-2: nhận cả PA chưa tới kỳ (khối "PA đang chạy" — không lọc theo hạn) · phần Tutor: "b" điền sẵn (`buoiKy`), tutor kỳ trước (`tutorTruoc`), nháp a / b + dòng Tutor.
 */
import { db, tx } from '../db.ts';
import { boVaiBpxl, can, napTruocPhamVi, type Principal } from '../permissions.ts';
import { demoToday } from '../demoConfig.ts';
import { HttpError, badRequest, loi } from '../util.ts';
import { MOC_QUY_CHE_SOS, PERMISSIONS, coSoBuoiKy, hanKe, kyHieuKyNang, laLanGhiCuoi, type BuoiTutor } from '../../../shared/domain/index.ts';
import { sqlNguoiHopLe } from '../platform/timNguoi.ts';
import { docNhapKetQua, updateResult } from './cases.ts';
import { nguoiGiuKetQua } from './giuKetQua.ts';

/** Một dòng gộp ở Công việc có tối đa vài chục PA (một lớp, một kỳ) — trần chặn chuỗi id quá dài. */
export const TRAN_PA_LUOI = 100;

export type DongLuoiKetQua = {
  id: number; caseId: number; kind: string; description: string | null; topic: string | null;
  performer: string | null; performerUserId: number | null; cycleNo: number;
  /** PA còn chạy (planned / started) — web so với lúc mở để biết dòng đã ghi ở panel đầy đủ (kỳ đổi hoặc PA khép). */
  dangChay: boolean;
  nhap: { outcome: string; note: string; luc: string; boi: string; soBuoi: number | null; buoiDuKien: number | null; buoi: BuoiTutor[] } | null;
  /** TU2-2 (TU11): "b" điền sẵn — b của lần ghi gần nhất CÓ b (dự phòng có chủ ý: lần ghi cũ / web cũ không gửi b thì lấy b trước đó, rà #1864); chưa có thì `so_buoi` cũ của PA quy chế SOS (nhập dưới nhãn "/ 2 tuần"). PA không có ô a / b: null. */
  buoiKy: number | null;
  /** TU2-4: `so_buoi` của PA — web quyết dòng ghi nhanh được (`ghiNhanhDuoc`) từ chính PA (PA chưa tới hạn không có dòng việc). */
  soBuoi: number | null;
  /** TU2-2 (TU4): tutor của lần ghi gần nhất (dòng Tutor cuối) — cùng luật `dienSan` của `/tutors/chon` (tutor ngừng / GV không còn hợp lệ — `laNguoiHopLe`: null); dòng GV mang tên tài khoản hiện tại. PA khác Tutor: null. */
  tutorTruoc: { tutorId: number | null; gvId: number | null; ten: string } | null;
  mt: { attemptNo: number; band: number; expectation: number | null } | null;
  /** Hạn kỳ sau nếu lưu hôm nay với Giữ nguyên (cùng `hanKeSauGhi` của máy chủ). */
  hanKe: string | null;
  /** T2 (rà #1872): lưu hôm nay là "Kết quả cuối" (PA quy chế chạm mốc — cùng `laLanGhiCuoi` của `updateResult`) → web không ghi nhanh, chỉ "Mở đầy đủ". */
  lanCuoi: boolean;
};

export function docIdLuoi(v: unknown): number[] {
  const ids = [...new Set(String(v ?? '').split(',').map((x) => Number(x.trim())).filter((x) => Number.isInteger(x) && x > 0))];
  if (!ids.length) throw badRequest('Thiếu danh sách PA.');
  if (ids.length > TRAN_PA_LUOI) throw loi(400, 'Tối đa {n} PA một lưới.', { n: TRAN_PA_LUOI });
  return ids;
}

export function luoiKetQua(p: Principal, ids: readonly number[]): { ds: DongLuoiKetQua[] } {
  const homNay = demoToday();
  const rows = db().prepare(
    `SELECT iv.id, iv.case_id, iv.kind, iv.description, iv.cycle_no, iv.nhap_ket_qua, iv.performer_user_id, iv.started_date, iv.cycle_started_on,
            iv.action_due, iv.status, iv.nhom_bo_tro, COALESCE(u.full_name, iv.performer_name) AS performer, sc.topic, sc.owner_user_id,
            iv.so_buoi, iv.moc_quy_che, iv.preset, iv.followup_due,
            CASE WHEN iv.kind = 'tutor' OR iv.so_buoi IS NOT NULL THEN (SELECT f.buoi_du_kien FROM case_followups f
              WHERE f.intervention_id = iv.id AND f.buoi_du_kien IS NOT NULL ORDER BY f.id DESC LIMIT 1) END AS b_truoc,
            CASE WHEN iv.kind = 'tutor' THEN (SELECT json_array(b.tutor_id, t.user_id, COALESCE(gu.full_name, t.ten, b.tutor_ten),
                b.tutor_id IS NULL OR (t.id IS NOT NULL AND (t.user_id IS NULL OR ${sqlNguoiHopLe('t.user_id', 'giao_vien')})
                  AND COALESCE((SELECT n.ket_luan FROM tutor_nhan_xet n WHERE n.tutor_id = t.id ORDER BY n.luc DESC, n.id DESC LIMIT 1), '') != 'ngung'))
              FROM case_followup_buoi b JOIN case_followups f ON f.id = b.followup_id LEFT JOIN tutors t ON t.id = b.tutor_id LEFT JOIN users gu ON gu.id = t.user_id
              WHERE f.intervention_id = iv.id ORDER BY f.id DESC, b.buoi_so DESC LIMIT 1) END AS tutor_truoc,
            COALESCE(sc.student_id, a.student_id) AS hv,
            COALESCE((SELECT e.class_id FROM enrollments e WHERE e.student_id = COALESCE(sc.student_id, a.student_id) AND e.status = 'active'
                       ORDER BY e.id DESC LIMIT 1), a.class_id) AS lop,
            (SELECT json_array(m.attempt_no, m.band, m.expectation) FROM case_milestones m
              WHERE m.case_id = iv.case_id AND m.kind IN ('opened', 'repeat') AND m.band IS NOT NULL ORDER BY m.occurred_on DESC, m.id DESC LIMIT 1) AS mt
       FROM case_interventions iv
       JOIN sos_cases sc ON sc.id = iv.case_id
       LEFT JOIN assessment_attempts a ON a.id = sc.attempt_id
       LEFT JOIN users u ON u.id = iv.performer_user_id
      WHERE iv.id IN (${ids.map(() => '?').join(',')}) ORDER BY iv.id`,
  ).all(...ids) as any[];
  /* Người giữ việc không có quyền xem lượt (vd chủ Case, lớp mới chưa phân công môn) — chỉ tính cho dòng trượt quyền xem (hiếm), như `kiemXemCase`. */
  napTruocPhamVi(rows.map((r) => r.hv));   // phạm vi em của cả lưới MỘT câu — `can` dưới không hỏi DB theo từng em
  /* N57 / N63 ⑤: BPXL không xem Case / PA — như `kiemXemCase`. */
  const truot = rows.filter((r) => !can(boVaiBpxl(p), PERMISSIONS.ATTEMPT_VIEW, { classId: r.lop, studentId: r.hv }));
  const giu = truot.length ? nguoiGiuKetQua(truot.filter((r) => r.status === 'planned' || r.status === 'started')
    .map((r) => ({ id: r.id, topic: r.topic ?? null, nhomBoTro: r.nhom_bo_tro ?? null, classId: r.lop ?? null, ownerUserId: r.owner_user_id ?? null, pa: r, studentId: r.hv ?? null })), homNay) : new Map();
  const ngoai = new Set(truot.filter((r) => giu.get(r.id) !== p.userId).map((r) => r.id));
  return {
    ds: rows.filter((r) => !ngoai.has(r.id)).map((r) => {
      const n = docNhapKetQua(r.nhap_ket_qua);
      const m = r.mt ? JSON.parse(r.mt) as [number, number, number | null] : null;
      const tt = r.tutor_truoc ? JSON.parse(r.tutor_truoc) as [number | null, number | null, string, number] : null;
      const quyChe = (MOC_QUY_CHE_SOS as readonly string[]).includes(r.moc_quy_che);
      return {
        id: r.id, caseId: r.case_id, kind: r.kind, description: r.description ?? null, topic: r.topic ?? null,
        performer: r.performer ?? null, performerUserId: r.performer_user_id ?? null, cycleNo: r.cycle_no ?? 1,
        dangChay: r.status === 'planned' || r.status === 'started',
        nhap: n ? { outcome: n.outcome, note: n.note, luc: n.luc, boi: n.boi, soBuoi: n.soBuoi ?? null, buoiDuKien: n.buoiDuKien ?? null, buoi: n.buoi ?? [] } : null,
        soBuoi: r.so_buoi ?? null,
        buoiKy: !coSoBuoiKy({ kind: r.kind, soBuoi: r.so_buoi ?? null }) ? null : r.b_truoc ?? (quyChe ? r.so_buoi ?? null : null),
        tutorTruoc: tt && tt[3] ? { tutorId: tt[0], gvId: tt[1], ten: tt[2] } : null,
        mt: m ? { attemptNo: m[0], band: Number(m[1]), expectation: m[2] == null ? null : Number(m[2]) } : null,
        hanKe: r.kind === 'bo_tro_mien_phi' ? r.action_due ?? null : hanKe(r.started_date ?? r.cycle_started_on ?? homNay, r.action_due ?? null, homNay, r.so_buoi),
        lanCuoi: laLanGhiCuoi({ preset: r.preset === 1, followupDue: r.followup_due ?? null, actionDue: r.action_due ?? null, mienPhi: r.kind === 'bo_tro_mien_phi' }, homNay),
      };
    }),
  };
}

/** Góp ý GV 03/12 B: trần một lô Ghi nhanh (một lời gọi — Netlify cắt lời gọi dài). */
export const TRAN_PA_LO = 40;

/**
 * GHI NHANH KẾT QUẢ PA THEO LÔ (góp ý GV 03/12 B — Tutor cùng lô với PA thường): MỘT lời gọi, MỘT giao dịch; mỗi PA một savepoint chạy đúng đường
 * `POST /interventions/:id/result` (`updateResult`, quyền + luật + ràng buộc Tutor như ghi từng PA, không trả Case). PA lỗi → cuộn lại riêng PA đó,
 * giữ câu lỗi; PA khác vẫn lưu. Thân sai dạng (rỗng, quá trần, id lạ) → 400 trước khi ghi.
 */
export function ghiKetQuaLo(p: Principal, body: { ds?: unknown }): { ok: number[]; loi: Record<string, string> } {
  const ds = body?.ds;
  if (!Array.isArray(ds) || !ds.length) throw badRequest('Thiếu danh sách PA.');
  if (ds.length > TRAN_PA_LO) throw loi(400, 'Tối đa {n} PA một lần lưu.', { n: TRAN_PA_LO });
  const items = ds.map((x: any) => ({ paId: Number(x?.paId), than: x?.than }));
  if (items.some((x) => !Number.isInteger(x.paId) || x.paId <= 0 || !x.than || typeof x.than !== 'object')
    || new Set(items.map((x) => x.paId)).size !== items.length) throw badRequest('Danh sách PA không hợp lệ.');
  /* N259 (chủ SP 16/12): lô chỉ gộp PA cùng lớp + cùng kỹ năng (lớp như `luoiKetQua`, kỹ năng = ô kỹ năng của Case như `/my-work`) — MỘT câu đọc trước khi ghi.
     PA không có (id lạ) để `updateResult` báo lỗi riêng của PA đó. */
  const nhom = db().prepare(
    `SELECT sc.topic, COALESCE((SELECT e.class_id FROM enrollments e WHERE e.student_id = COALESCE(sc.student_id, a.student_id) AND e.status = 'active'
              ORDER BY e.id DESC LIMIT 1), a.class_id) AS lop
       FROM case_interventions iv JOIN sos_cases sc ON sc.id = iv.case_id LEFT JOIN assessment_attempts a ON a.id = sc.attempt_id
      WHERE iv.id IN (${items.map(() => '?').join(',')})`,
  ).all(...items.map((x) => x.paId)) as { topic: string | null; lop: number | null }[];
  if (new Set(nhom.map((r) => `${r.lop ?? ''}|${kyHieuKyNang(null, r.topic ?? '').join(' ')}`)).size > 1) throw badRequest('Ghi nhanh chỉ gộp PA cùng lớp và cùng kỹ năng.');
  const ok: number[] = [];
  const loiCua: Record<string, string> = {};
  tx(() => {
    for (const x of items) {
      try { tx(() => updateResult(p, x.paId, x.than, { khongTraCase: true })); ok.push(x.paId); }
      catch (e) { loiCua[String(x.paId)] = e instanceof HttpError ? e.message : 'Không lưu được'; if (!(e instanceof HttpError)) console.error('[ket-qua-lo]', e); }
    }
  });
  return { ok, loi: loiCua };
}
