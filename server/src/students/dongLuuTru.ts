/**
 * LƯU TRỮ ĐÓNG HẲN VIỆC (chủ SP 26/11): em vào Lưu trữ (Tạm dừng / Kết thúc học) → việc còn mở của em ĐÓNG — Phối hợp SOS (+ phần Meeting), Trao đổi với PH, Tình hình
 * học tập, Trả lại vi phạm; Tạm dừng đóng cả Case / PA (Kết thúc học đã đóng Case "Học viên kết thúc khoá" ở `setStudentStatus`). Mã hệ thống `system_luu_tru` /
 * lý do Case `luu_tru`, dòng giữ nguyên. N539 ⑨ (thay N273 c1): Case thôi hẳn mà hồ sơ vẫn xem lại được, không vào Thùng rác (Thùng rác xoá hẳn sau 30 ngày); nhật ký Đợt 53
 * tới 61 còn mang `thungRac`, Hoàn tác vẫn trả. Tạm dừng đóng thêm mọi thẻ đang chờ, việc giao tay, việc tuyến và Nhận thông tin Chuyển lớp của HV. Quay lại học KHÔNG mở lại
 * (chỉ việc mới); Hoàn tác Tạm dừng / Kết thúc học trả ĐÚNG các dòng lần đó đóng (`moLaiViecLuuTru`, chỉ dòng còn mang dấu hệ thống). Id lưu ở nhật ký `student.status` của lần đó.
 * Gọi trong giao dịch của nơi gọi. Không đóng: ghi KQ thi thật (chủ SP giữ), quyết định chuyển lớp đã chốt (N273 c1), việc của chính lần Tạm dừng. Việc tính khi đọc (vi phạm, ô
 * chấm, Bàn giao) lọc theo mốc quay lại (`LAN_QUAY_LAI_SQL`); Mini Test ẩn theo Case đã đóng.
 */
import { chenNhieuDong, db, docTruocGhi, theoLo } from '../db.ts';
import { nowIso } from '../util.ts';
import { closeCasesBySystem, moLaiCaseHeThongDong, type ChupCaseDong } from '../cases/systemClose.ts';
import { chinhKyNangCho } from '../cases/chonKyNang.ts';
import { boNguoiNhanMatVai } from '../cases/hanChuyenLop.ts';
import { docChoKhoiPhuc, docMucRac, khoiPhucMuc, theTrongRac } from '../platform/thungRac.ts';
import { moiHanThe } from '../duyet/yeuCau.ts';
import { notifyLo } from '../platform/audit.ts';
import { sauMoLaiHopViPham } from '../worklist/giaoViec.ts';
import { dongBoViecChinh } from '../worklist/tuyenChinh.ts';
import { goTinTuXongSos, moChaTuXong } from '../yThuc/sosCha.ts';
import { ROI } from '../classes/lienPhongBan.ts';
import { headGdcnO, henDaBao, nguoiVaoLop } from '../worklist/nguoiNhan.ts';
import { VIEC_CUA_EM } from './xoaHocVien.ts';
import { LY_DO_CHO_DUYET_BO, caseTopicLabel, duongHoSoHocVien } from '../../../shared/domain/index.ts';

/** N273 (Việc để sau PR-53): chuông GV giữ Case khi Case đóng vì HV Tạm dừng; Hoàn tác gỡ tin chưa đọc. */
const KHOA_CASE_DONG = (caseId: number) => `case-tam-dung:${caseId}:`;
/** Như trên, của các lần Tạm dừng còn bỏ Case vào Thùng rác (trước Đợt 62). */
const KHOA_CASE_RAC = (rac: number) => `case-rac-tam:${rac}`;

export type DongLuuTru = { lyDoCase?: 'luu_tru' | 'course_ended'; case: ChupCaseDong[]; /** Lần Tạm dừng trước Đợt 62: mục Thùng rác của Case. */ thungRac?: number[]; tinHieu: number[]; phoiHop: number[]; meeting: number[]; baoPh: number[]; tinhHinh: number[]; traLai: number[];
  /** Rà #2223 P2-3: đề xuất xử lý Ý thức chờ duyệt / đã duyệt chờ thực hiện → `thu_hoi` (không vào số nào, giữ dòng) + thẻ duyệt chờ đóng. */
  xuLy?: { id: number; status: string }[]; theDuyet?: number[];
  /** BAOPH-0 (4.6): khối giao việc "Xử lý vi phạm" của em (`viec_xu_ly`, id = em) → `bo`; Hoàn tác trả `mo`. */
  giaoXuLy?: number[];
  /** LPB-1 (N73 ⑤): khung việc của em (Chốt ngày thi · Bổ sung hồ sơ · Xếp lịch MT) → `bo`; Hoàn tác trả `mo`. KQ thi thật giữ (chủ SP); Bước tiếp `bo` khi chưa ai được giao làm
   *  (`lam_boi` NULL) — người được giao ĐÃ CHỌN (Tạm dừng / Kết thúc chính là lựa chọn) giữ dòng để Hoàn tác ngắn (rà #2280 v3); lượt quét ngày đóng `xong`. */
  khung?: { bang: string; id: number }[];
  /** N203 (C, N11 · N128): việc tay (`tasks` qua `task_students`) mà MỌI em gắn đều đã rời lớp → `stopped`; Hoàn tác trả tiến độ cũ. Tạm dừng: + việc con, việc chính các tuyến. */
  viecTay?: { id: number; progress: string; review_on?: string | null; stop_reason?: string | null }[];
  /** N539 ①: việc còn HV khác đang học → chỉ gỡ HV này khỏi việc; giữ nguyên dòng để Hoàn tác chèn lại. */ viecRoi?: Record<string, unknown>[];
  /** N539 ①: dòng của HV ở việc Nhận thông tin Chuyển lớp (rời bảng), và việc hết HV vì thế. */ nhanTin?: { id: number; mau: string | null }[]; nhanTinBo?: number[];
  /** N539 ①: đề nghị dời lịch thi đang chờ → `withdrawn`. */ doiLich?: number[];
  /** N539 ①: bước SOS đang chờ duyệt bỏ (N434) — thẻ đóng thì bước là "đã bỏ" của hệ thống, không còn "Chờ duyệt bỏ". */ choBo?: number[];
  /** Đợt 22a: lượt có việc chính SOS còn mở lúc đóng việc con — máy đóng hết việc con thì việc chính tự xong (trigger), Hoàn tác mở lại. */
  sosMo?: number[] };
const MA = 'system_luu_tru';
export const LY_DO_THE = 'Học viên vào Lưu trữ';

const idCua = (sql: string, ...a: unknown[]) => (db().prepare(sql).all(...a) as any[]).map((r) => r.id as number);
const capNhat = (ids: readonly number[], sql: (ph: string) => string, ...truoc: unknown[]) =>
  theoLo([...ids], (lo, ph) => { db().prepare(sql(ph)).run(...truoc, ...lo); });

/** Đóng việc còn mở của em. `lyDoCase`: đóng cả Case — 'luu_tru' (Tạm dừng), 'course_ended' (migrate: em đã Kết thúc học); null = không (Kết thúc học đóng Case ở đường riêng). */
export function dongViecLuuTru(actorUserId: number | null, studentId: number, ngay: string, lyDoCase: 'luu_tru' | 'course_ended' | null,
  /** Migrate LUU-TRU-DONG truyền false: dữ liệu cũ, không báo ai. */ bao = lyDoCase === 'luu_tru'): DongLuuTru {
  const luc = nowIso(), tamDung = lyDoCase === 'luu_tru', ketThuc = lyDoCase === null, json = (x: unknown) => JSON.stringify(x);
  const caseMo = bao ? db().prepare(`SELECT c.id, ou.id AS u, c.topic, s.full_name AS hv FROM sos_cases c JOIN students s ON s.id = c.student_id
      LEFT JOIN users ou ON ou.id = c.owner_user_id AND ou.status = 'active' AND ou.deleted_at IS NULL WHERE c.student_id = ? AND c.status != 'done'`).all(studentId) as { id: number; u: number | null; topic: string | null; hv: string }[] : [];
  /* N539 ⑳: GV, Head, GĐCN của lớp đã có tin "Tạm dừng" của lần này → chỉ báo người giữ Case ngoài lớp. */
  const lop = caseMo.length ? db().prepare(`SELECT c.id, c.branch_id AS cn FROM enrollments e JOIN classes c ON c.id = e.class_id WHERE e.student_id = ? AND e.status IN ('active', 'paused') ORDER BY e.status = 'active' DESC, e.id DESC LIMIT 1`).get(studentId) as { id: number; cn: number | null } | undefined : undefined;
  const coTin = new Set(lop ? [...nguoiVaoLop(lop.id, lop.cn).keys(), ...headGdcnO(lop.cn).map((x) => x.u)] : []);
  notifyLo(caseMo.flatMap((c) => c.u && c.u !== actorUserId && !coTin.has(c.u) ? [{ nhom: 'biet' as const, userId: c.u, kind: 'case_giao', title: `Case ${c.topic ? caseTopicLabel(c.topic) : 'Ý thức'} đã đóng · ${c.hv} · HV Tạm dừng`,
    entityType: 'student', entityId: studentId, dedupKey: KHOA_CASE_DONG(c.id) + luc, duong: duongHoSoHocVien(studentId) }] : []));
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
  /* Việc đang mở gắn HV. Tạm dừng: mọi việc trừ tuyến của chính lần Tạm dừng, kèm việc con giao tay dưới việc của HV (`cha_loai`, thường không gắn HV; dưới dòng nhắc cả lớp thì không) và việc con chưa gắn HV nào của việc sẽ dừng; đường khác: chỉ việc gốc không tuyến + việc của hẹn chưa tới tuần (N543). */
  const CON_HV = (t: string) => `EXISTS (SELECT 1 FROM task_students ts JOIN students s ON s.id = ts.student_id WHERE ts.task_id = ${t}.id AND ts.student_id != ?1 AND s.status = 'active')`;
  const MO = (t: string) => `${t}.progress NOT IN ('done', 'stopped')`;
  /* Đợt 65d (câu 11): Kết thúc học đóng cả việc "Nhận thông tin" của HV (GVCN, BPXL; HV mới, Lộ trình mới, Quay lại học, Học tiếp, Chuyển lớp) và việc chính chỉ còn các việc đó. */
  const NHAN_TT = `(COALESCE(c.tuyen_loai, '') IN ('hv_moi', 'lo_trinh_moi', 'quay_lai', 'hoc_tiep', 'chuyen_lop') AND t.title LIKE '% nhận thông tin%' OR t.tuyen_loai IN ('hv_moi', 'lo_trinh_moi', 'quay_lai', 'hoc_tiep')
      AND NOT EXISTS (SELECT 1 FROM tasks k_ WHERE k_.parent_task_id = t.id AND ${MO('k_')} AND k_.title NOT LIKE '% nhận thông tin%'))`;
  /* Hoàn tác một lần bắt đầu sớm: hẹn trở lại nên việc của nó còn, không đóng theo lần Tạm dừng cũ. */
  const tra = henDaBao()?.tra;
  const docViecTay = () => db().prepare(`WITH RECURSIVE v(id) AS (SELECT t.id FROM tasks t LEFT JOIN tasks c ON c.id = t.parent_task_id WHERE t.id IN (SELECT task_id FROM task_students WHERE student_id = ?1) AND ${MO('t')} AND NOT ${CON_HV('t')}
        AND ${tamDung ? `COALESCE(t.tuyen_loai, c.tuyen_loai, '') != 'tam_dung'` : `(t.tuyen_loai IS NULL AND t.parent_task_id IS NULL AND t.cha_loai IS NULL OR COALESCE(t.tuyen_khoa, c.tuyen_khoa) < 0
          OR COALESCE(t.tuyen_loai, c.tuyen_loai) = 'hoc_tiep' AND EXISTS (SELECT 1 FROM learning_cycles h WHERE h.id = COALESCE(t.tuyen_khoa, c.tuyen_khoa) AND h.buoc_tiep_hen IS NOT NULL)${ketThuc ? ` OR ${NHAN_TT}` : ''})`}
      ${tamDung ? `UNION SELECT t.id FROM tasks t WHERE t.cha_loai IS NOT NULL AND ${VIEC_CUA_EM('t.cha_loai', 't.cha_id')} AND ${MO('t')} AND NOT ${CON_HV('t')}
      UNION SELECT k.id FROM v JOIN tasks k ON k.parent_task_id = v.id WHERE ${MO('k')} AND NOT EXISTS (SELECT 1 FROM task_students e WHERE e.task_id = k.id)` : ''})
      SELECT t.id, t.progress, t.review_on, t.stop_reason FROM tasks t LEFT JOIN tasks c ON c.id = t.parent_task_id WHERE t.id IN (SELECT id FROM v)
        AND (?2 IS NULL OR COALESCE(t.tuyen_loai, c.tuyen_loai) IS NOT ?2 OR COALESCE(t.tuyen_khoa, c.tuyen_khoa) IS NOT ?3) ORDER BY t.id`).all(studentId, tra?.loai ?? null, tra?.khoa ?? null) as { id: number; progress: string; review_on: string | null; stop_reason: string | null }[];
  const docViecRoi = () => (tamDung || ketThuc ? db().prepare(`SELECT e.* FROM task_students e JOIN tasks t ON t.id = e.task_id LEFT JOIN tasks c ON c.id = t.parent_task_id WHERE e.student_id = ?1 AND ${MO('t')} AND ${CON_HV('t')}
      AND ${tamDung ? `COALESCE(t.tuyen_loai, c.tuyen_loai, '') != 'tam_dung'` : NHAN_TT} ORDER BY e.id`).all(studentId) as Record<string, unknown>[] : []);
  const docNhanTin = () => (tamDung || ketThuc ? db().prepare(`SELECT d.id, d.mau, d.viec_id AS v FROM lenh_chuyen_lop l JOIN viec_nhan_tin_dong d ON d.lenh_id = l.id JOIN viec_nhan_tin v ON v.id = d.viec_id AND v.trang_thai = 'mo'
      WHERE l.student_id = ? AND COALESCE(d.mau, '') != '${ROI}'`).all(studentId) as { id: number; mau: string | null; v: number }[] : []);
  const docDoiLich = () => (tamDung ? idCua(`SELECT r.id FROM skill_move_requests r JOIN assessment_attempts a ON a.id = r.attempt_id WHERE a.student_id = ? AND r.status = 'pending'`, studentId) : []);
  const docThe = () => (tamDung ? idCua(`SELECT id FROM yeu_cau_duyet WHERE hoc_vien_id = ? AND trang_thai = 'cho'`, studentId) : []);
  const docXuLy = () => db().prepare(`SELECT id, status FROM discipline_measures WHERE student_id = ? AND status IN ('cho_duyet', 'da_duyet')`).all(studentId) as { id: number; status: string }[];
  const docChoBo = () => (tamDung ? idCua(`SELECT id FROM sos_coordination_actions WHERE student_id = ? AND status = 'removed' AND remove_reason_code = '${LY_DO_CHO_DUYET_BO}'`, studentId) : []);
  docTruocGhi([docPhoiHop, docMeetingXuLy, docBaoPh, docTinhHinh, docTraLai, docGiaoXuLy, docKhung, docViecTay, docXuLy, docViecRoi, docNhanTin, docDoiLich, docThe, docChoBo]);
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
  const viecRoi = docViecRoi(), dongNt = docNhanTin(), doiLich = docDoiLich(), theHv = docThe(), choBo = docChoBo();
  const sosMo = phoiHop.length || baoPh.length || viecTay.length ? idCua(`SELECT l.id FROM (SELECT attempt_id AS id FROM sos_coordination_actions WHERE id IN (SELECT value FROM json_each(?1))
      OR id IN (SELECT phoi_hop_id FROM viec_bao_ph WHERE id IN (SELECT value FROM json_each(?2))) UNION SELECT cha_id FROM tasks WHERE cha_loai = 'sos' AND id IN (SELECT value FROM json_each(?3))) l
      WHERE NOT EXISTS (SELECT 1 FROM viec_sos_cha c WHERE c.attempt_id = l.id AND c.xong_luc IS NOT NULL)`, json(phoiHop), json(baoPh), json(viecTay.map((v) => v.id))) : [];
  /* Việc Nhận thông tin hết HV thì đóng như lúc quyết định cuối bị huỷ. */
  capNhat(dongNt.map((d) => d.id), (ph) => `UPDATE viec_nhan_tin_dong SET mau = '${ROI}' WHERE id IN (${ph})`);
  const nhanTinBo = dongNt.length ? idCua(`UPDATE viec_nhan_tin SET trang_thai = 'bo', bo_ly_do = 'het_em', bo_luc = ?1 WHERE id IN (SELECT value FROM json_each(?2))
      AND NOT EXISTS (SELECT 1 FROM viec_nhan_tin_dong d WHERE d.viec_id = viec_nhan_tin.id AND COALESCE(d.mau, '') != '${ROI}') RETURNING id`, luc, json([...new Set(dongNt.map((d) => d.v))])) : [];
  /* Đề nghị đổi hạn của việc vừa dừng không mang HV: tìm theo việc. */
  const theDuyet = [...new Set([...theHv, ...(xuLy.length || viecTay.length || nhanTinBo.length ? idCua(`SELECT id FROM yeu_cau_duyet WHERE trang_thai = 'cho' AND ((loai = 'y_thuc' AND doi_tuong_loai = 'discipline_measure'
      AND doi_tuong_id IN (SELECT value FROM json_each(?1))) OR (loai = 'doi_han' AND (doi_tuong_loai, doi_tuong_id) IN (SELECT 'viec:van_hanh', value FROM json_each(?2) UNION ALL SELECT 'viec:nhan_tin', value FROM json_each(?3))))`,
    json(xuLy.map((m) => m.id)), json(tamDung ? viecTay.map((v) => v.id) : []), json(nhanTinBo)) : [])])];
  capNhat(doiLich, (ph) => `UPDATE skill_move_requests SET status = 'withdrawn', updated_at = ? WHERE id IN (${ph})`, luc);
  capNhat(viecRoi.map((r) => r.id as number), (ph) => `DELETE FROM task_students WHERE id IN (${ph})`);
  capNhat(phoiHop, (ph) => `UPDATE sos_coordination_actions SET status = 'removed', remove_reason_code = '${MA}', removed_by = NULL, removed_at = ?, updated_at = ? WHERE id IN (${ph})`, ngay, luc);
  capNhat(choBo, (ph) => `UPDATE sos_coordination_actions SET remove_reason_code = '${MA}', updated_at = ? WHERE id IN (${ph})`, luc);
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
  /* Việc chính Chuyển lớp không còn việc con nào mở thì tự xong như thường, không báo. */
  if (ketThuc) dongBoViecChinh({ nhanTin: dongNt.map((d) => d.v), task: viecTay.map((v) => v.id), hoanTac: true });
  capNhat(xuLy.map((m) => m.id), (ph) => `UPDATE discipline_measures SET status = 'thu_hoi', updated_at = ? WHERE id IN (${ph})`, luc);
  capNhat(theDuyet, (ph) => `UPDATE yeu_cau_duyet SET trang_thai = 'tu_dong', ly_do_dong = '${LY_DO_THE}', xu_ly_luc = ? WHERE id IN (${ph}) AND trang_thai = 'cho'`, luc);
  return { ...(lyDoCase ? { lyDoCase } : {}), case: cs?.chup ?? [], tinHieu: cs?.withdrawnSignalIds ?? [], phoiHop, meeting, baoPh, tinhHinh, traLai,
    ...(xuLy.length ? { xuLy } : {}), ...(theDuyet.length ? { theDuyet } : {}), ...(viecRoi.length ? { viecRoi } : {}), ...(dongNt.length ? { nhanTin: dongNt.map((d) => ({ id: d.id, mau: d.mau })), nhanTinBo } : {}), ...(doiLich.length ? { doiLich } : {}), ...(choBo.length ? { choBo } : {}),
    ...(giaoXuLy.length ? { giaoXuLy } : {}), ...(khung.length ? { khung } : {}), ...(viecTay.length ? { viecTay } : {}), ...(sosMo.length ? { sosMo } : {}) };
}

/** TRONG tx: Hoàn tác Học lại đưa HV về Kết thúc học → việc Trao đổi với PH mở từ lúc quay lại đóng như lúc vào Lưu trữ. */
export function dongBaoPhLuuTru(studentId: number): void {
  db().prepare(`UPDATE viec_bao_ph SET trang_thai = 'bo', bo_ly_do = '${MA}', bo_boi = NULL, bo_luc = ? WHERE student_id = ? AND trang_thai = 'mo'`).run(nowIso(), studentId);
}

/**
 * N273 c1: khôi phục Case mà lần Tạm dừng trước Đợt 62 bỏ vào Thùng rác — chỉ Hoàn tác Tạm dừng (N539 ①: Quay lại học không mở lại). Mục đã khôi phục / hết hạn / gốc đổi → bỏ qua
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
  const luc = nowIso(), json = (x: unknown) => JSON.stringify(x);
  khoiPhucCaseRac(actorUserId, d.thungRac);
  if (d.case?.length || d.tinHieu?.length) boNguoiNhanMatVai(moLaiCaseHeThongDong({ actorUserId, studentId, reason: d.lyDoCase ?? 'luu_tru', chup: d.case ?? [], tinHieu: d.tinHieu ?? [], lyDo }).moLai);
  for (const c of d.case ?? []) db().prepare(`DELETE FROM notifications WHERE dedup_key >= ?1 AND dedup_key < ?1 || '~' AND read_at IS NULL`).run(KHOA_CASE_DONG(c.id));
  /* Meeting, Trao đổi với PH mở TRƯỚC dòng phối hợp: mở dòng phối hợp lúc chưa việc con nào mở thì trigger khép việc chính SOS ngay (`trg_sos_cha_ph_doi`). */
  moLaiMeetingDaDong(d.meeting ?? []);
  capNhat(d.baoPh ?? [], (ph) => `UPDATE viec_bao_ph SET trang_thai = 'mo', bo_ly_do = NULL, bo_boi = NULL, bo_luc = NULL WHERE id IN (${ph}) AND trang_thai = 'bo' AND bo_ly_do = '${MA}'`);
  capNhat(d.phoiHop ?? [], (ph) => `UPDATE sos_coordination_actions SET status = 'pending', remove_reason_code = NULL, removed_by = NULL, removed_at = NULL, updated_at = ?
    WHERE id IN (${ph}) AND status = 'removed' AND remove_reason_code = '${MA}'`, luc);
  capNhat(d.choBo ?? [], (ph) => `UPDATE sos_coordination_actions SET remove_reason_code = '${LY_DO_CHO_DUYET_BO}', updated_at = ? WHERE id IN (${ph}) AND status = 'removed' AND remove_reason_code = '${MA}'`, luc);
  for (const { id } of d.sosMo?.length ? db().prepare(`SELECT attempt_id AS id FROM viec_sos_cha WHERE attempt_id IN (SELECT value FROM json_each(?)) AND xong_luc IS NOT NULL AND ly_do = 'tu_xong'`)
    .all(JSON.stringify(d.sosMo)) as { id: number }[] : []) { moChaTuXong(id, actorUserId as number); goTinTuXongSos({ luot: id }); }
  /* Dòng việc chính do chính lần đóng sinh ra (trigger tự xong) nay trống mọi ô: như chưa có dòng. */
  if (d.sosMo?.length) db().prepare(`DELETE FROM viec_sos_cha WHERE attempt_id IN (SELECT value FROM json_each(?)) AND COALESCE(han_chon, xong_luc, xong_boi, ly_do, phu_trach_id) IS NULL`).run(JSON.stringify(d.sosMo));
  capNhat(d.tinhHinh ?? [], (ph) => `UPDATE tinh_hinh_hoc_tap SET trang_thai = 'mo', rut_luc = NULL WHERE id IN (${ph}) AND trang_thai = 'rut' AND rut_boi IS NULL`);
  capNhat(d.traLai ?? [], (ph) => `UPDATE vi_pham_tra_lai SET trang_thai = 'mo', xong_luc = NULL WHERE id IN (${ph}) AND trang_thai = 'rut' AND xong_boi IS NULL`);
  capNhat(d.giaoXuLy ?? [], (ph) => `UPDATE viec_xu_ly SET trang_thai = 'mo' WHERE id IN (${ph}) AND trang_thai = 'bo'`);
  for (const k of d.khung ?? []) if (/^viec_[a-z_]+$/.test(k.bang)) db().prepare(`UPDATE ${k.bang} SET trang_thai = 'mo', xong_luc = NULL WHERE id = ? AND trang_thai = 'bo'`).run(k.id);
  const moViec = (v: { id: number; progress: string; review_on?: string | null; stop_reason?: string | null }) => {
    if (db().prepare(`UPDATE tasks SET progress = ?, stop_reason = ?, review_on = ?, updated_at = ? WHERE id = ? AND progress = 'stopped' AND stop_reason = '${LY_DO_THE}'`).run(v.progress, v.stop_reason ?? null, v.review_on ?? null, luc, v.id).changes)
      db().prepare(`INSERT INTO task_history (task_id, field, old_value, new_value, actor_user_id, created_at) VALUES (?, 'progress', 'stopped', ?, ?, ?)`).run(v.id, v.progress, actorUserId, luc);
  };
  for (const v of d.viecTay ?? []) moViec(v);
  chenNhieuDong('INSERT OR IGNORE INTO task_students (id, task_id, student_id, case_id, intervention_id, created_at)', (d.viecRoi ?? []).filter((r) => db().prepare('SELECT 1 FROM tasks WHERE id = ?').get(r.task_id))
    .map((r) => [r.id, r.task_id, r.student_id, r.case_id, r.intervention_id, r.created_at]));
  /* Việc chung đã dừng vì HV cuối cũng vào Lưu trữ: nay có HV lại thì chạy tiếp, kèm việc con dừng cùng lúc; tiến độ, ngày hẹn đọc ở nhật ký lần đã dừng nó. Người dừng tay thì lý do khác, để nguyên. */
  if (d.viecRoi?.length) for (const v of db().prepare(`WITH RECURSIVE v(id) AS (SELECT id FROM tasks WHERE id IN (SELECT value FROM json_each(?1)) AND progress = 'stopped' AND stop_reason = '${LY_DO_THE}'
        UNION SELECT k.id FROM v JOIN tasks k ON k.parent_task_id = v.id WHERE k.progress = 'stopped' AND k.stop_reason = '${LY_DO_THE}' AND NOT EXISTS (SELECT 1 FROM task_students e WHERE e.task_id = k.id))
      SELECT json_extract(j.value, '$.id') AS id, json_extract(j.value, '$.progress') AS progress, json_extract(j.value, '$.review_on') AS review_on, json_extract(j.value, '$.stop_reason') AS stop_reason
        FROM audit_logs a, json_each(a.after_json, '$.dongLuuTru.viecTay') j WHERE a.entity_type = 'student' AND a.entity_id IN (SELECT student_id FROM task_students WHERE task_id IN (SELECT value FROM json_each(?1)))
          AND json_extract(j.value, '$.id') IN (SELECT id FROM v) ORDER BY a.id DESC`).all(json([...new Set(d.viecRoi.map((r) => r.task_id))])) as { id: number; progress: string }[]) moViec(v);   // lần gần nhất trước; dòng sau của cùng việc không còn "stopped" nên thôi
  for (const x of d.nhanTin ?? []) db().prepare(`UPDATE viec_nhan_tin_dong SET mau = ? WHERE id = ? AND mau = '${ROI}'`).run(x.mau, x.id);
  capNhat(d.nhanTinBo ?? [], (ph) => `UPDATE viec_nhan_tin SET trang_thai = 'mo', bo_ly_do = NULL, bo_luc = NULL WHERE id IN (${ph}) AND trang_thai = 'bo' AND bo_ly_do = 'het_em'`);
  /* Như việc chung: Nhận thông tin đã bỏ khi HV cuối cũng Tạm dừng. */
  capNhat((d.nhanTin ?? []).map((x) => x.id), (ph) => `UPDATE viec_nhan_tin SET trang_thai = 'mo', bo_ly_do = NULL, bo_luc = NULL WHERE trang_thai = 'bo' AND bo_ly_do = 'het_em'
    AND id IN (SELECT viec_id FROM viec_nhan_tin_dong WHERE COALESCE(mau, '') != '${ROI}' AND id IN (${ph}))`);
  if (!d.lyDoCase && (d.nhanTin?.length || d.viecTay?.length)) dongBoViecChinh({ nhanTin: idCua('SELECT viec_id AS id FROM viec_nhan_tin_dong WHERE id IN (SELECT value FROM json_each(?))', json((d.nhanTin ?? []).map((x) => x.id))), task: (d.viecTay ?? []).map((v) => v.id), hoanTac: true });
  capNhat(d.doiLich ?? [], (ph) => `UPDATE skill_move_requests SET status = 'pending', updated_at = ? WHERE id IN (${ph}) AND status = 'withdrawn'`, luc);
  for (const m of d.xuLy ?? []) db().prepare(`UPDATE discipline_measures SET status = ?, updated_at = ? WHERE id = ? AND status = 'thu_hoi'`).run(m.status, luc, m.id);
  capNhat(d.theDuyet ?? [], (ph) => `UPDATE yeu_cau_duyet SET trang_thai = 'cho', ly_do_dong = NULL, xu_ly_luc = NULL WHERE id IN (${ph}) AND trang_thai = 'tu_dong' AND ly_do_dong = '${LY_DO_THE}'`);
  moiHanThe(d.theDuyet ?? []);
  if (d.phoiHop?.length) chinhKyNangCho(actorUserId, studentId);   // Đợt 41b: thẻ đã tự đóng trong lúc nghỉ thì kỹ năng chạy
}
