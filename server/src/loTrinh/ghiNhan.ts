/**
 * XEM LẠI LỘ TRÌNH CŨ (chủ SP 29/11, mục 1 CRM): Case đã hoàn thành + ghi nhận có NGÀY của em trong lộ trình, gom theo TUẦN.
 * Chỉ đọc, không bảng mới: Case `done` của lộ trình · vi phạm Ý thức (ngày vi phạm) · nhận xét buổi PA (`case_followup_buoi`, ngày ghi PA) ·
 * nhận xét bài MT (ngày thi). Quyền do nơi gọi (`tongKetLoTrinh`) kiểm như hồ sơ HV. Số câu cố định: 4.
 * ponytail: chưa có ghi chú Tình hình học tập / Trao đổi gia đình / Phối hợp — thêm một nguồn = thêm một câu vào `ghiNhan`.
 */
import { db } from '../db.ts';
import { mondayOfDate, tuanLich } from '../../../shared/domain/index.ts';

export type DongGhiNhan = { ngay: string; loai: 'y-thuc' | 'pa' | 'mt'; noiDung: string; nguoi: string | null };
export type NhomTuan = { tuan: string; tuNgay: string; ds: DongGhiNhan[] };
export type CaseXong = { id: number; ten: string; mucSos: number | null; dongLuc: string | null; ketQua: string | null };

const GON = 160;
const gon = (s: string | null | undefined) => { const x = (s ?? '').replace(/\s+/g, ' ').trim(); return x.length > GON ? `${x.slice(0, GON - 1)}…` : x; };

export function caseVaGhiNhanLoTrinh(cycleId: number, homNay: string): { caseXong: CaseXong[]; ghiNhan: NhomTuan[] } {
  const conn = db();
  const caseXong = (conn.prepare(
    `SELECT c.id, COALESCE(c.title, c.topic, c.category) AS ten, c.sos_level, c.closed_at, COALESCE(c.outcome_note, c.outcome) AS kq
       FROM sos_cases c WHERE c.cycle_id = ? AND c.status = 'done' ORDER BY COALESCE(c.closed_at, c.created_at), c.id`,
  ).all(cycleId) as any[]).map((r) => ({ id: r.id as number, ten: gon(r.ten) || '—', mucSos: (r.sos_level as number | null) ?? null, dongLuc: r.closed_at ? String(r.closed_at).slice(0, 10) : null, ketQua: gon(r.kq) || null }));

  const dong: DongGhiNhan[] = [];
  for (const r of conn.prepare(
    `SELECT v.occurred_on AS ngay, v.ten, v.description, u.full_name AS nguoi FROM violations v LEFT JOIN users u ON u.id = v.reported_by
      WHERE v.cycle_id = ?`,
  ).all(cycleId) as any[]) dong.push({ ngay: r.ngay, loai: 'y-thuc', noiDung: gon([r.ten, r.description].filter(Boolean).join(' — ')), nguoi: r.nguoi ?? null });
  for (const r of conn.prepare(
    `SELECT f.observed_on AS ngay, b.nhan_xet, b.tutor_ten FROM case_followup_buoi b JOIN case_followups f ON f.id = b.followup_id JOIN sos_cases c ON c.id = f.case_id
      WHERE c.cycle_id = ?`,
  ).all(cycleId) as any[]) dong.push({ ngay: r.ngay, loai: 'pa', noiDung: gon(r.nhan_xet), nguoi: r.tutor_ten ?? null });
  for (const r of conn.prepare(
    `SELECT COALESCE(s.result_date, substr(s.entered_at, 1, 10)) AS ngay, s.skill, s.comment, COALESCE(s.examiner_name, eu.full_name) AS nguoi
       FROM assessment_scores s JOIN assessment_attempts a ON a.id = s.attempt_id LEFT JOIN users eu ON eu.id = s.entered_by
      WHERE a.cycle_id = ? AND a.status != 'cancelled' AND s.comment IS NOT NULL AND TRIM(s.comment) != ''`,
  ).all(cycleId) as any[]) dong.push({ ngay: r.ngay, loai: 'mt', noiDung: gon(r.comment), nguoi: r.nguoi ?? null });

  const theoTuan = new Map<string, DongGhiNhan[]>();
  for (const x of dong.filter((d) => d.ngay && d.noiDung).sort((a, b) => a.ngay.localeCompare(b.ngay))) {
    const t = mondayOfDate(x.ngay);
    theoTuan.set(t, [...(theoTuan.get(t) ?? []), x]);
  }
  const ghiNhan = [...theoTuan].sort(([a], [b]) => a.localeCompare(b)).map(([tuNgay, ds]) => ({ tuan: tuanLich(tuNgay, homNay), tuNgay, ds }));
  return { caseXong, ghiNhan };
}
