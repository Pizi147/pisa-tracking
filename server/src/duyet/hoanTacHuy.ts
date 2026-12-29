import { db } from '../db.ts';
import type { DongChup } from '../platform/ghiDao.ts';
import { dongDaoChuyenNgay, theoViec, viecChuaChup } from '../classes/hoanTacChuyenNgay.ts';
import { DOI_TUONG_BO } from '../yThuc/phoiHop.ts';
import { dinhNghiaCua, type YeuCauRow } from './loaiYeuCau.ts';

/**
 * N279 ⑦: dòng mà HUỶ QUYẾT ĐỊNH một thẻ có thể đụng — chụp trước | sau (`chupKhac`) để Hoàn tác trả đúng trạng thái đã quyết. Theo HV của thẻ (mọi đường đảo chỉ đụng hồ sơ em
 * đó): khung sẵn có của Chuyển lớp + phần Ý thức, Case, việc theo em. Thẻ không gắn HV (đề nghị hạn việc tay) chỉ có việc đó.
 */
export function dongHuy(yc: YeuCauRow): DongChup[] {
  const sid = yc.hoc_vien_id, em = (dk: string, bang: string): DongChup => ({ bang, dk, args: [sid], k: 'ca' });
  const cuaThe: DongChup[] = [{ bang: 'yeu_cau_duyet', dk: 'id = ?1 OR hoc_vien_id = ?2', args: [yc.id, sid], k: 'ca' },
    /* Bản ghi đảo của chính quyết định (thẻ hoặc dòng nguồn, vd Bỏ bước Phối hợp SOS; Đợt 54: bản khép Case, Mở lại Case cần nó): huỷ đánh dấu "đã đảo" — trả lại thì mới Huỷ được lần nữa. */
    { bang: 'ghi_dao', dk: `loai != 'huy_quyet_dinh' AND ((bang = 'yeu_cau_duyet' AND doi_tuong_id = ?1) OR (bang = 'sos_coordination_actions' AND ?2 AND doi_tuong_id = ?3)
      OR (bang = 'sos_cases' AND loai = 'hoan_thanh_case' AND ?4 AND doi_tuong_id = ?3))`, args: [yc.id, Number(yc.doi_tuong_loai === DOI_TUONG_BO), yc.doi_tuong_id, Number(yc.loai === 'ket_thuc_case')], k: 'ca' }];
  const khoaTin = JSON.stringify([`duyet_ket_qua:${yc.id}`, `tu_duyet:${yc.id}`, ...(dinhNghiaCua(yc.loai)?.khoaTinKetQua?.(yc as any) ?? [])]);
  const tin: DongChup = { bang: 'notifications', dk: `(entity_type = 'yeu_cau_duyet' AND (entity_id = ?1 OR entity_id IN (SELECT id FROM yeu_cau_duyet WHERE hoc_vien_id = ?2))) OR dedup_key IN (SELECT value FROM json_each(?3))
      OR (entity_type = 'student' AND entity_id = ?2) OR (entity_type = 'sos_case' AND entity_id IN (SELECT id FROM sos_cases WHERE student_id = ?2))
      OR (entity_type = 'discipline_measure' AND entity_id IN (SELECT id FROM discipline_measures WHERE student_id = ?2))`, args: [yc.id, sid, khoaTin], k: 'ca' };
  const viec = (dk: string, args: unknown[]): DongChup[] => [{ bang: 'tasks', dk: `id IN (${dk})`, args, k: 'ca' },
    ...['task_students', 'task_followers', 'task_updates', 'task_history'].map((bang): DongChup => ({ bang, dk: `task_id IN (${dk})`, args, k: 'ca' }))];
  if (!sid) {
    const viecTay = `SELECT id FROM tasks WHERE id = ?1 OR parent_task_id = ?1`;
    return [...cuaThe, ...viec(viecTay, [yc.doi_tuong_id]), { bang: 'viec_han_lan', dk: `loai = 'van_hanh' AND viec_id IN (${viecTay})`, args: [yc.doi_tuong_id], k: 'ca' }, tin];
  }
  const lop = (db().prepare(`SELECT class_id AS id FROM enrollments WHERE student_id = ?1 UNION SELECT lop_nguon_id FROM lenh_chuyen_lop WHERE student_id = ?1
      UNION SELECT lop_dich_id FROM lenh_chuyen_lop WHERE student_id = ?1`).all(sid) as { id: number | null }[]).flatMap((r) => (r.id ? [r.id] : []));
  const bienPhap = 'SELECT id FROM discipline_measures WHERE student_id = ?', ca = 'SELECT id FROM sos_cases WHERE student_id = ?', json = JSON.stringify([sid]);
  return [
    ...cuaThe, ...dongDaoChuyenNgay(sid, lop)
      .filter((d) => d.bang !== 'tasks' && !d.bang.startsWith('task_')).map((d): DongChup => (d.k === 'them' ? { ...d, k: 'ca' } : d)),
    /* Người được giao của mọi loại việc theo em: `dongDaoChuyenNgay` chỉ chụp việc ĐANG giao — huỷ có thể trả người giao về việc đang trống. */
    ...viecChuaChup().map((x): DongChup => ({ bang: x.bang, dk: `id IN (SELECT v.id FROM ${x.bang} v WHERE ${x.sid} IN (SELECT value FROM json_each(?)))`, args: [json], k: 'sua' })),
    em('student_id = ?', 'discipline_measures'), em(`measure_id IN (${bienPhap})`, 'measure_violations'), em('violation_id IN (SELECT id FROM violations WHERE student_id = ?)', 'violation_history'),
    em('student_id = ?', 'vi_pham_tra_lai'), em('student_id = ?', 'y_thuc_khai_bac'), em(`xu_ly_id IN (${bienPhap})`, 'meeting_phan'),
    em('attempt_id IN (SELECT id FROM assessment_attempts WHERE student_id = ?)', 'skill_move_requests'), em('cycle_id IN (SELECT id FROM learning_cycles WHERE student_id = ?)', 'cycle_target_revisions'),
    ...['case_issues', 'case_followups', 'case_intervention_revisions', 'case_milestones', 'sos_case_history'].map((b) => em(`case_id IN (${ca})`, b)),
    em('student_id = ?', 'mini_test'),
    /* Việc của em + việc chính Chuyển lớp của mọi lô ở các lớp liên quan (một việc chung nhiều HV: em vào / ra thì dòng việc phải đã nằm trong ảnh trước). */
    ...viec(`WITH v(id) AS (SELECT task_id FROM task_students WHERE student_id = ?1 UNION SELECT t.id FROM lenh_chuyen_lop l JOIN tasks t ON t.tuyen_loai = 'chuyen_lop' AND t.tuyen_khoa = l.id
      WHERE l.lop_nguon_id IN (SELECT value FROM json_each(?2)) UNION SELECT id FROM tasks WHERE tuyen_loai = 'ket_luan_ft' AND tuyen_khoa = ?1) SELECT id AS id FROM v UNION SELECT c.id FROM tasks c JOIN v ON c.parent_task_id = v.id`, [sid, JSON.stringify(lop)]),
    /* Sổ phụ của việc (hạn, mô tả, tên, kết quả, khẩn, bình luận): việc sinh theo quyết định bị gỡ khi huỷ thì `donViec` dọn theo. */
    ...['viec_mo_ta', 'viec_ten', 'viec_han_gio', 'viec_ket_qua', 'viec_khan', 'viec_binh_luan'].map((bang): DongChup => ({ bang, dk: theoViec(), args: [json], k: 'ca' })),
    /* N360: cảm xúc đi theo bình luận (CASCADE) — khai TRƯỚC bình luận trong thứ tự đảo; chỉ dòng có sẵn. */
    { bang: 'viec_binh_luan_cam_xuc', dk: `binh_luan_id IN (SELECT id FROM viec_binh_luan WHERE ${theoViec()})`, args: [json], k: 'sua' },
    { bang: 'viec_han_lan', args: [json], k: 'ca',   // vế sau (Đợt 62b): huỷ có thể mở lại Case, khôi phục PA → hạn Thêm PA đặt lại hoặc trả về
      dk: `${theoViec().replaceAll('ref_id', 'viec_id')} OR (loai = 'dat_lai:han_them_pa' AND viec_id IN (SELECT id FROM sos_cases WHERE student_id IN (SELECT value FROM json_each(?1))))` },
    /* N434: lịch sử việc chính SOS ("Tự xong theo việc con" khi duyệt bỏ bước cuối) — `theoViec` không có loại 'sos'. */
    { bang: 'viec_giao_lan', dk: `loai = 'sos' AND ref_id IN (SELECT id FROM assessment_attempts WHERE student_id = ?)`, args: [sid], k: 'ca' },
    { bang: 'thung_rac', dk: 'id = ?', args: [Number(JSON.parse(yc.du_lieu ?? '{}').thungRacId) || 0], k: 'ca' },
    tin,
  ];
}
