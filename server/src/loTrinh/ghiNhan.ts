/**
 * XEM LẠI LỘ TRÌNH CŨ (chủ SP 29/11, mục 1 CRM): Case đã hoàn thành + ghi nhận có NGÀY của em trong lộ trình, gom theo TUẦN.
 * Chỉ đọc, không bảng mới: Case `done` của lộ trình · vi phạm Ý thức (ngày vi phạm) · nhận xét buổi PA (`case_followup_buoi`, ngày ghi PA) ·
 * nhận xét bài MT (ngày thi) · Tình hình học tập (ghi chú GVCN) · Phối hợp xong (ghi chú) · Trao đổi gia đình (các lần TVV báo PH) trong khoảng ngày của lộ trình.
 * QUYỀN: quyền xem hồ sơ HV do nơi gọi kiểm; Ý thức / Tình hình / Phối hợp / Trao đổi gia đình chỉ trả khi `xemYThucHv` (luật (7) 28/11) — người không xem được Ý thức chỉ thấy MT + PA.
 * Số câu: 2 (Case, MT, PA = 3) + 4 khi được xem Ý thức.
 */
import { db } from '../db.ts';
import type { Principal } from '../permissions.ts';
import { xemYThucHv } from '../yThuc/access.ts';
import { O_TRONG, BO_MT_THEM_SQL, mondayOfDate, tuanLich } from '../../../shared/domain/index.ts';

export type DongGhiNhan = { ngay: string; loai: 'y-thuc' | 'pa' | 'mt' | 'tinh-hinh' | 'phoi-hop' | 'gia-dinh'; noiDung: string; nguoi: string | null };
export type NhomTuan = { tuan: string; tuNgay: string; ds: DongGhiNhan[] };
export type CaseXong = { id: number; ten: string; mucSos: number | null; dongLuc: string | null; ketQua: string | null };

const GON = 160;
const gon = (s: string | null | undefined) => { const x = (s ?? '').replace(/\s+/g, ' ').trim(); return x.length > GON ? `${x.slice(0, GON - 1)}…` : x; };

export function caseVaGhiNhanLoTrinh(p: Principal, studentId: number, cycleId: number, tu: string | null, den: string | null, homNay: string): { caseXong: CaseXong[]; ghiNhan: NhomTuan[] } {
  const conn = db();
  const caseXong = (conn.prepare(
    `SELECT c.id, COALESCE(c.title, c.topic, c.category) AS ten, c.sos_level, c.closed_at, COALESCE(c.outcome_note, c.outcome) AS kq
       FROM sos_cases c WHERE c.cycle_id = ? AND c.status = 'done' ORDER BY COALESCE(c.closed_at, c.created_at), c.id`,
  ).all(cycleId) as any[]).map((r) => ({ id: r.id as number, ten: gon(r.ten) || O_TRONG, mucSos: (r.sos_level as number | null) ?? null, dongLuc: r.closed_at ? String(r.closed_at).slice(0, 10) : null, ketQua: gon(r.kq) || null }));

  const dong: DongGhiNhan[] = [];
  /* Khoảng ngày của lộ trình (bản chụp) — nguồn không có `cycle_id` lọc theo ngày; thiếu đầu / cuối = mở. */
  const trong = (ngay: string | null) => !!ngay && (!tu || ngay >= tu) && (!den || ngay <= den);
  if (xemYThucHv(p, studentId)) {
    for (const r of conn.prepare(
      `SELECT v.occurred_on AS ngay, v.ten, v.description, u.full_name AS nguoi FROM violations v LEFT JOIN users u ON u.id = v.reported_by
        WHERE v.cycle_id = ?`,
    ).all(cycleId) as any[]) dong.push({ ngay: r.ngay, loai: 'y-thuc', noiDung: gon([r.ten, r.description].filter(Boolean).join(' — ')), nguoi: r.nguoi ?? null });
    for (const r of conn.prepare(
      `SELECT substr(h.tao_luc, 1, 10) AS ngay, h.noi_dung, h.tra_loi, u.full_name AS nguoi FROM tinh_hinh_hoc_tap h LEFT JOIN users u ON u.id = h.nguoi_gui
        WHERE h.student_id = ? AND h.trang_thai != 'rut'`,
    ).all(studentId) as any[]) if (trong(r.ngay)) dong.push({ ngay: r.ngay, loai: 'tinh-hinh', noiDung: gon([r.noi_dung, r.tra_loi].filter(Boolean).join(' → ')), nguoi: r.nguoi ?? null });
    for (const r of conn.prepare(
      `SELECT x.performed_on AS ngay, x.note, COALESCE(x.performer_name, u.full_name) AS nguoi FROM sos_coordination_actions x
         JOIN assessment_attempts a ON a.id = x.attempt_id LEFT JOIN users u ON u.id = x.performed_by
        WHERE a.cycle_id = ? AND x.status = 'done' AND x.note IS NOT NULL AND TRIM(x.note) != ''`,
    ).all(cycleId) as any[]) dong.push({ ngay: r.ngay, loai: 'phoi-hop', noiDung: gon(r.note), nguoi: r.nguoi ?? null });
    for (const r of conn.prepare(
      `SELECT l.ngay, l.ket_qua, l.ghi_chu, u.full_name AS nguoi FROM viec_bao_ph_lan l JOIN viec_bao_ph v ON v.id = l.viec_id LEFT JOIN users u ON u.id = l.ghi_boi
        WHERE v.student_id = ?`,
    ).all(studentId) as any[]) if (trong(r.ngay)) dong.push({ ngay: r.ngay, loai: 'gia-dinh', noiDung: gon(r.ghi_chu) || (r.ket_qua === 'da_bao' ? 'Đã báo phụ huynh' : 'Chưa liên hệ được'), nguoi: r.nguoi ?? null });
  }
  for (const r of conn.prepare(
    `SELECT f.observed_on AS ngay, b.nhan_xet, b.tutor_ten FROM case_followup_buoi b JOIN case_followups f ON f.id = b.followup_id JOIN sos_cases c ON c.id = f.case_id
      WHERE c.cycle_id = ?`,
  ).all(cycleId) as any[]) dong.push({ ngay: r.ngay, loai: 'pa', noiDung: gon(r.nhan_xet), nguoi: r.tutor_ten ?? null });
  for (const r of conn.prepare(
    `SELECT COALESCE(s.result_date, substr(s.entered_at, 1, 10)) AS ngay, s.skill, s.comment, COALESCE(s.examiner_name, eu.full_name) AS nguoi
       FROM assessment_scores s JOIN assessment_attempts a ON a.id = s.attempt_id LEFT JOIN users eu ON eu.id = s.entered_by
      WHERE a.cycle_id = ? AND a.status != 'cancelled' AND ${BO_MT_THEM_SQL('a')} AND s.comment IS NOT NULL AND TRIM(s.comment) != ''`,
  ).all(cycleId) as any[]) dong.push({ ngay: r.ngay, loai: 'mt', noiDung: gon(r.comment), nguoi: r.nguoi ?? null });

  const theoTuan = new Map<string, DongGhiNhan[]>();
  for (const x of dong.filter((d) => d.ngay && d.noiDung).sort((a, b) => a.ngay.localeCompare(b.ngay))) {
    const t = mondayOfDate(x.ngay);
    theoTuan.set(t, [...(theoTuan.get(t) ?? []), x]);
  }
  const ghiNhan = [...theoTuan].sort(([a], [b]) => a.localeCompare(b)).map(([tuNgay, ds]) => ({ tuan: tuanLich(tuNgay, homNay), tuNgay, ds }));
  return { caseXong, ghiNhan };
}
