/**
 * LƯU TRỮ ĐÓNG HẲN VIỆC (chủ SP 26/11): em vào Lưu trữ (Tạm dừng / Kết thúc học) → việc còn mở của em ĐÓNG — Phối hợp SOS (+ phần Meeting), Trao đổi với PH, Tình hình
 * học tập, Trả lại vi phạm; Tạm dừng đóng cả Case / PA (Kết thúc học đã đóng Case "Học viên kết thúc khoá" ở `setStudentStatus`). Mã hệ thống `system_luu_tru` /
 * lý do Case `luu_tru`, dòng giữ nguyên. N273 c1 (chủ SP 18/12): Tạm dừng đưa Case còn mở vào Thùng rác (`thungRac`, khôi phục được) thay vì đóng `luu_tru`;
 * nhật ký cũ (`case`) vẫn mở lại theo đường cũ. Quay lại học KHÔNG mở lại (chỉ việc mới); Hoàn tác Tạm dừng / Kết thúc học trả ĐÚNG các dòng lần đó đóng
 * (`moLaiViecLuuTru`, chỉ dòng còn mang dấu hệ thống). Id lưu ở nhật ký `student.status` của lần đó. Gọi trong giao dịch của nơi gọi.
 * Không đóng (luật / dữ liệu): ghi KQ thi thật (chủ SP giữ); vi phạm chưa xử lý và Mini Test chưa có trạng thái để đóng — ẩn khỏi việc khi em Lưu trữ như cũ.
 */
import { db, docTruocGhi, theoLo } from '../db.ts';
import { nowIso } from '../util.ts';
import { closeCasesBySystem, moLaiCaseHeThongDong, type ChupCaseDong } from '../cases/systemClose.ts';
import { boCaseTamVaoThungRac, docChoXoaCase } from '../cases/cases.ts';
import { chinhKyNangCho } from '../cases/chonKyNang.ts';
import { boNguoiNhanMatVai } from '../cases/hanChuyenLop.ts';
import { docChoKhoiPhuc, docMucRac, khoiPhucMuc, theTrongRac } from '../platform/thungRac.ts';
import { moiHanThe } from '../duyet/yeuCau.ts';
import { notifyLo } from '../platform/audit.ts';
import { sauMoLaiHopViPham } from '../worklist/giaoViec.ts';
import { goTinTuXongSos, moChaTuXong } from '../yThuc/sosCha.ts';
import { caseTopicLabel, duongHoSoHocVien } from '../../../shared/domain/index.ts';

/** N276 · N273 (Việc để sau PR-53): chuông GV giữ Case khi Case vào Thùng rác lúc HV Tạm dừng — khoá theo mục Thùng rác; khôi phục gỡ tin chưa đọc. */
const KHOA_CASE_RAC = (rac: number) => `case-rac-tam:${rac}`;

export type DongLuuTru = { lyDoCase?: 'luu_tru' | 'course_ended'; case: ChupCaseDong[]; /** N273 c1: mục Thùng rác của Case lần Tạm dừng này bỏ. */ thungRac?: number[]; tinHieu: number[]; phoiHop: number[]; meeting: number[]; baoPh: number[]; tinhHinh: number[]; traLai: number[];
  /** Rà #2223 P2-3: đề xuất xử lý Ý thức chờ duyệt / đã duyệt chờ thực hiện → `thu_hoi` (không vào số nào, giữ dòng) + thẻ duyệt chờ đóng. */
  xuLy?: { id: number; status: string }[]; theDuyet?: number[];
  /** BAOPH-0 (4.6): khối giao việc "Xử lý vi phạm" của em (`viec_xu_ly`, id = em) → `bo`; Hoàn tác trả `mo`. */
  giaoXuLy?: number[];
  /** LPB-1 (N73 ⑤): khung việc của em (Chốt ngày thi · Bổ sung hồ sơ · Xếp lịch MT) → `bo`; Hoàn tác trả `mo`. KQ thi thật giữ (chủ SP); Bước tiếp `bo` khi chưa ai được giao làm
   *  (`lam_boi` NULL) — người được giao ĐÃ CHỌN (Tạm dừng / Kết thúc chính là lựa chọn) giữ dòng để Hoàn tác ngắn (rà #2280 v3); lượt quét ngày đóng `xong`. */
  khung?: { bang: string; id: number }[];
  /** N203 (C, N11 · N128): việc tay (`tasks` qua `task_students`, không phải việc chính tuyến / việc con — chúng theo việc chính) mà MỌI em gắn đều đã rời lớp → `stopped`; Hoàn tác trả tiến độ cũ. */
  viecTay?: { id: number; progress: string }[];
  /** Đợt 22a: lượt có việc chính SOS còn mở lúc đóng việc con — máy đóng hết việc con thì việc chính tự xong (trigger), Hoàn tác mở lại. */
  sosMo?: number[] };
const MA = 'system_luu_tru';
const LY_DO_THE = 'Học viên vào Lưu trữ';

const idCua = (sql: string, ...a: unknown[]) => (db().prepare(sql).all(...a) as any[]).map((r) => r.id as number);
const capNhat = (ids: readonly number[], sql: (ph: string) => string, ...truoc: unknown[]) =>
  theoLo([...ids], (lo, ph) => { db().prepare(sql(ph)).run(...truoc, ...lo); });

/** Đóng việc còn mở của em. `lyDoCase`: đóng cả Case — 'luu_tru' (Tạm dừng), 'course_ended' (migrate: em đã Kết thúc học); null = không (Kết thúc học đóng Case ở đường riêng). */
export function dongViecLuuTru(actorUserId: number | null, studentId: number, ngay: string, lyDoCase: 'luu_tru' | 'course_ended' | null,
  /** N273 c1: Case còn mở vào Thùng rác (Tạm dừng); migrate cũ truyền false để giữ đường đóng `luu_tru` (Q1). */ caseVaoRac = lyDoCase === 'luu_tru'): DongLuuTru {
  const luc = nowIso();
  /* Một câu đọc + một lần bỏ mỗi Case; sau đó `closeCasesBySystem` chỉ còn rút tín hiệu chờ (không còn Case mở). */
  const caseMo = caseVaoRac ? db().prepare(`SELECT c.id, ou.id AS u, c.topic, s.full_name AS hv FROM sos_cases c JOIN students s ON s.id = c.student_id
      LEFT JOIN users ou ON ou.id = c.owner_user_id AND ou.status = 'active' AND ou.deleted_at IS NULL WHERE c.student_id = ? AND c.status != 'done'`).all(studentId) as { id: number; u: number | null; topic: string | null; hv: string }[] : [];
  docTruocGhi(caseMo.flatMap((c) => docChoXoaCase(c.id, studentId)));   // Đợt 28a: mọi Case đọc chung lượt
  const thungRac = caseMo.map((c) => boCaseTamVaoThungRac(c.id));
  notifyLo(caseMo.flatMap((c, i) => c.u && c.u !== actorUserId ? [{ nhom: 'biet' as const, userId: c.u, kind: 'case_giao', title: `Case ${c.topic ? caseTopicLabel(c.topic) : 'Ý thức'} vào Thùng rác · ${c.hv} · HV Tạm dừng`,
    entityType: 'student', entityId: studentId, dedupKey: KHOA_CASE_RAC(thungRac[i]), duong: duongHoSoHocVien(studentId) }] : []));
  const cs = lyDoCase ? closeCasesBySystem({ actorUserId, studentId, reason: lyDoCase, on: ngay }) : null;
  /* Đợt 28a: câu đọc không chờ nhau đi một lượt (chỉ trong giao dịch gộp). */
  const docPhoiHop = () => idCua(`SELECT id FROM sos_coordination_actions WHERE student_id = ? AND status = 'pending'`, studentId);
  const docMeetingXuLy = () => idCua(`SELECT id FROM meeting_phan WHERE trang_thai = 'mo' AND xu_ly_id IS NOT NULL AND student_id = ?`, studentId);   // N282: Meeting của lần xử lý vi phạm
  const docBaoPh = () => idCua(`SELECT id FROM viec_bao_ph WHERE student_id = ? AND trang_thai = 'mo'`, studentId);
  const docTinhHinh = () => idCua(`SELECT id FROM tinh_hinh_hoc_tap WHERE student_id = ? AND trang_thai = 'mo'`, studentId);
  const docTraLai = () => idCua(`SELECT id FROM vi_pham_tra_lai WHERE student_id = ? AND trang_thai = 'mo'`, studentId);
  const docGiaoXuLy = () => idCua(`SELECT id FROM viec_xu_ly WHERE id = ? AND trang_thai = 'mo'`, studentId);
  const docKhung = () => db().prepare(`SELECT 'viec_chot_ngay_thi' AS bang, id AS id FROM viec_chot_ngay_thi WHERE trang_thai = 'mo' AND id IN (SELECT id FROM learning_cycles WHERE student_id = ?1)
      UNION ALL SELECT 'viec_buoc_tiep', id FROM viec_buoc_tiep WHERE trang_thai = 'mo' AND lam_boi IS NULL AND id IN (SELECT id FROM learning_cycles WHERE student_id = ?1)   -- rà #2280 v3
      UNION ALL SELECT 'viec_bo_sung_ho_so', id FROM viec_bo_sung_ho_so WHERE trang_thai = 'mo' AND id = ?1
      UNION ALL SELECT 'viec_xep_lich_mt', id FROM viec_xep_lich_mt WHERE trang_thai = 'mo' AND id IN (SELECT iv.id FROM case_interventions iv JOIN sos_cases sc ON sc.id = iv.case_id
        WHERE sc.student_id = ?1)`).all(studentId) as { bang: string; id: number }[];
  const docViecTay = () => db().prepare(`SELECT t.id, t.progress FROM tasks t WHERE t.progress NOT IN ('done', 'stopped') AND t.tuyen_loai IS NULL AND t.parent_task_id IS NULL AND t.cha_loai IS NULL
      AND t.id IN (SELECT task_id FROM task_students WHERE student_id = ?1)
      AND NOT EXISTS (SELECT 1 FROM task_students ts JOIN students s ON s.id = ts.student_id WHERE ts.task_id = t.id AND ts.student_id != ?1 AND s.status = 'active')`)
    .all(studentId) as { id: number; progress: string }[];
  const docXuLy = () => db().prepare(`SELECT id, status FROM discipline_measures WHERE student_id = ? AND status IN ('cho_duyet', 'da_duyet')`).all(studentId) as { id: number; status: string }[];
  docTruocGhi([docPhoiHop, docMeetingXuLy, docBaoPh, docTinhHinh, docTraLai, docGiaoXuLy, docKhung, docViecTay, docXuLy]);
  const phoiHop = docPhoiHop();
  const meeting = [...(phoiHop.length ? idCua(`SELECT id FROM meeting_phan WHERE trang_thai = 'mo' AND phoi_hop_id IN (SELECT value FROM json_each(?))`, JSON.stringify(phoiHop)) : []),
    ...docMeetingXuLy()];
  const baoPh = docBaoPh();
  const tinhHinh = docTinhHinh();
  const traLai = docTraLai();
  const giaoXuLy = docGiaoXuLy();
  const khung = docKhung();
  const viecTay = docViecTay();
  const xuLy = docXuLy();
  const theDuyet = xuLy.length ? idCua(`SELECT id FROM yeu_cau_duyet WHERE loai = 'y_thuc' AND trang_thai = 'cho' AND doi_tuong_loai = 'discipline_measure'
      AND doi_tuong_id IN (SELECT value FROM json_each(?))`, JSON.stringify(xuLy.map((m) => m.id))) : [];
  const sosMo = phoiHop.length || baoPh.length ? idCua(`SELECT DISTINCT x.attempt_id AS id FROM sos_coordination_actions x WHERE (x.id IN (SELECT value FROM json_each(?1))
      OR x.id IN (SELECT phoi_hop_id FROM viec_bao_ph WHERE id IN (SELECT value FROM json_each(?2)))) AND NOT EXISTS (SELECT 1 FROM viec_sos_cha c WHERE c.attempt_id = x.attempt_id AND c.xong_luc IS NOT NULL)`,
    JSON.stringify(phoiHop), JSON.stringify(baoPh)) : [];
  capNhat(phoiHop, (ph) => `UPDATE sos_coordination_actions SET status = 'removed', remove_reason_code = '${MA}', removed_by = NULL, removed_at = ?, updated_at = ? WHERE id IN (${ph})`, ngay, luc);
  capNhat(meeting, (ph) => `UPDATE meeting_phan SET trang_thai = 'bo' WHERE id IN (${ph})`);
  capNhat(baoPh, (ph) => `UPDATE viec_bao_ph SET trang_thai = 'bo', bo_ly_do = '${MA}', bo_boi = NULL, bo_luc = ? WHERE id IN (${ph})`, luc);
  /* Tình hình / Trả lại không có cột lý do: "rút" với người rút / người xong trống = hệ thống (người dùng rút luôn ghi người). */
  capNhat(tinhHinh, (ph) => `UPDATE tinh_hinh_hoc_tap SET trang_thai = 'rut', rut_boi = NULL, rut_luc = ? WHERE id IN (${ph})`, luc);
  capNhat(traLai, (ph) => `UPDATE vi_pham_tra_lai SET trang_thai = 'rut', xong_boi = NULL, xong_luc = ? WHERE id IN (${ph})`, luc);
  capNhat(giaoXuLy, (ph) => `UPDATE viec_xu_ly SET trang_thai = 'bo' WHERE id IN (${ph})`);
  for (const k of khung) db().prepare(`UPDATE ${k.bang} SET trang_thai = 'bo', xong_luc = ? WHERE id = ?`).run(luc, k.id);
  for (const v of viecTay) {
    db().prepare(`UPDATE tasks SET progress = 'stopped', stop_reason = '${LY_DO_THE}', review_on = NULL, completed_at = NULL, updated_at = ? WHERE id = ?`).run(luc, v.id);
    db().prepare(`INSERT INTO task_history (task_id, field, old_value, new_value, actor_user_id, created_at) VALUES (?, 'progress', ?, 'stopped', NULL, ?)`).run(v.id, v.progress, luc);
  }
  capNhat(xuLy.map((m) => m.id), (ph) => `UPDATE discipline_measures SET status = 'thu_hoi', updated_at = ? WHERE id IN (${ph})`, luc);
  capNhat(theDuyet, (ph) => `UPDATE yeu_cau_duyet SET trang_thai = 'tu_dong', ly_do_dong = '${LY_DO_THE}', xu_ly_luc = ? WHERE id IN (${ph}) AND trang_thai = 'cho'`, luc);
  return { ...(lyDoCase ? { lyDoCase } : {}), case: cs?.chup ?? [], ...(thungRac.length ? { thungRac } : {}), tinHieu: cs?.withdrawnSignalIds ?? [], phoiHop, meeting, baoPh, tinhHinh, traLai,
    ...(xuLy.length ? { xuLy, theDuyet } : {}), ...(giaoXuLy.length ? { giaoXuLy } : {}), ...(khung.length ? { khung } : {}), ...(viecTay.length ? { viecTay } : {}), ...(sosMo.length ? { sosMo } : {}) };
}

/**
 * N273 c1 · N276: khôi phục Case lần Tạm dừng bỏ vào Thùng rác — Hoàn tác Tạm dừng và Quay lại học (Học tiếp). Mục đã khôi phục / hết hạn / gốc đổi → bỏ qua
 * (mục vẫn ở Quản trị › Đã xoá). Trả id Case đã về. Gọi trong giao dịch của nơi gọi.
 */
export function khoiPhucCaseRac(actorUserId: number | null, ids: readonly number[] | undefined): number[] {
  const ve: number[] = [];
  docTruocGhi((ids ?? []).flatMap(docChoKhoiPhuc));   // Đợt 28a
  for (const id of ids ?? []) {
    try { const m = docMucRac(id); ve.push(khoiPhucMuc(actorUserId as number, m, 'sos_cases', (_, anh) => moiHanThe(theTrongRac(m, anh)))); } catch { /* savepoint đã cuộn phần của mục này */ }
    db().prepare('DELETE FROM notifications WHERE dedup_key = ? AND read_at IS NULL').run(KHOA_CASE_RAC(id));
  }
  boNguoiNhanMatVai(ve);
  return ve;
}

/**
 * Phần Meeting hệ thống đóng (Lưu trữ · quá hạn 30 ngày) → mở lại; trả số phần đã mở. N282: phần của lần xử lý vi phạm không còn hiệu lực (thu hồi trong lúc đóng) giữ
 * "Đã bỏ" và ghi dấu `system_thu_hoi` để Khôi phục / Hoàn tác thu hồi còn mở lại được (`moLaiViecTheoXuLy`).
 */
export function moLaiMeetingDaDong(ids: readonly number[]): number {
  if (!ids.length) return 0;
  const json = JSON.stringify(ids);
  db().prepare(`INSERT INTO viec_giao_lan (loai, ref_id, truong, cu, moi, boi, luc) SELECT 'meeting', mp.id, 'he_thong_bo', 'system_thu_hoi', 'Lần xử lý đã thu hồi', NULL, ?2
      FROM meeting_phan mp JOIN discipline_measures m ON m.id = mp.xu_ly_id WHERE mp.id IN (SELECT value FROM json_each(?1)) AND mp.trang_thai = 'bo' AND m.status = 'thu_hoi'`).run(json, nowIso());
  const n = db().prepare(`UPDATE meeting_phan SET trang_thai = 'mo' WHERE id IN (SELECT value FROM json_each(?)) AND trang_thai = 'bo'
      AND (xu_ly_id IS NULL OR EXISTS (SELECT 1 FROM discipline_measures m WHERE m.id = meeting_phan.xu_ly_id AND m.status IN ('done', 'da_duyet')))`).run(json).changes;
  sauMoLaiHopViPham(ids);
  return n;
}

/** Hoàn tác: trả đúng các dòng lần đóng đó — chỉ dòng còn mang dấu hệ thống (người đã sửa sau thì giữ). */
export function moLaiViecLuuTru(actorUserId: number | null, studentId: number, d: Partial<DongLuuTru> | null | undefined, lyDo = 'Hoàn tác Tạm dừng'): void {
  if (!d) return;
  const luc = nowIso();
  khoiPhucCaseRac(actorUserId, d.thungRac);   // N273 c1: Case lần đó bỏ vào Thùng rác
  if (d.case?.length || d.tinHieu?.length) moLaiCaseHeThongDong({ actorUserId, studentId, reason: d.lyDoCase ?? 'luu_tru', chup: d.case ?? [], tinHieu: d.tinHieu ?? [], lyDo });
  /* Meeting, Trao đổi với PH mở TRƯỚC dòng phối hợp: mở dòng phối hợp lúc chưa việc con nào mở thì trigger khép việc chính SOS ngay (`trg_sos_cha_ph_doi`). */
  moLaiMeetingDaDong(d.meeting ?? []);
  capNhat(d.baoPh ?? [], (ph) => `UPDATE viec_bao_ph SET trang_thai = 'mo', bo_ly_do = NULL, bo_boi = NULL, bo_luc = NULL WHERE id IN (${ph}) AND trang_thai = 'bo' AND bo_ly_do = '${MA}'`);
  capNhat(d.phoiHop ?? [], (ph) => `UPDATE sos_coordination_actions SET status = 'pending', remove_reason_code = NULL, removed_by = NULL, removed_at = NULL, updated_at = ?
    WHERE id IN (${ph}) AND status = 'removed' AND remove_reason_code = '${MA}'`, luc);
  for (const { id } of d.sosMo?.length ? db().prepare(`SELECT attempt_id AS id FROM viec_sos_cha WHERE attempt_id IN (SELECT value FROM json_each(?)) AND xong_luc IS NOT NULL AND ly_do = 'tu_xong'`)
    .all(JSON.stringify(d.sosMo)) as { id: number }[] : []) { moChaTuXong(id, actorUserId as number); goTinTuXongSos({ luot: id }); }
  capNhat(d.tinhHinh ?? [], (ph) => `UPDATE tinh_hinh_hoc_tap SET trang_thai = 'mo', rut_luc = NULL WHERE id IN (${ph}) AND trang_thai = 'rut' AND rut_boi IS NULL`);
  capNhat(d.traLai ?? [], (ph) => `UPDATE vi_pham_tra_lai SET trang_thai = 'mo', xong_luc = NULL WHERE id IN (${ph}) AND trang_thai = 'rut' AND xong_boi IS NULL`);
  capNhat(d.giaoXuLy ?? [], (ph) => `UPDATE viec_xu_ly SET trang_thai = 'mo' WHERE id IN (${ph}) AND trang_thai = 'bo'`);
  for (const k of d.khung ?? []) if (/^viec_[a-z_]+$/.test(k.bang)) db().prepare(`UPDATE ${k.bang} SET trang_thai = 'mo', xong_luc = NULL WHERE id = ? AND trang_thai = 'bo'`).run(k.id);
  for (const v of d.viecTay ?? []) {
    if (db().prepare(`UPDATE tasks SET progress = ?, stop_reason = NULL, updated_at = ? WHERE id = ? AND progress = 'stopped' AND stop_reason = '${LY_DO_THE}'`).run(v.progress, luc, v.id).changes)
      db().prepare(`INSERT INTO task_history (task_id, field, old_value, new_value, actor_user_id, created_at) VALUES (?, 'progress', 'stopped', ?, ?, ?)`).run(v.id, v.progress, actorUserId, luc);
  }
  for (const m of d.xuLy ?? []) db().prepare(`UPDATE discipline_measures SET status = ?, updated_at = ? WHERE id = ? AND status = 'thu_hoi'`).run(m.status, luc, m.id);
  capNhat(d.theDuyet ?? [], (ph) => `UPDATE yeu_cau_duyet SET trang_thai = 'cho', ly_do_dong = NULL, xu_ly_luc = NULL WHERE id IN (${ph}) AND trang_thai = 'tu_dong' AND ly_do_dong = '${LY_DO_THE}'`);
  moiHanThe(d.theDuyet ?? []);
  if (d.phoiHop?.length) chinhKyNangCho(actorUserId, studentId);   // Đợt 41b: thẻ đã tự đóng trong lúc nghỉ thì kỹ năng chạy
}
