/**
 * N251 ① (PR-38a, chủ SP 16/12): `GET /my-work/mo?khoa=` — mở MỘT việc theo khoá dòng Công việc (link chuông, `?viec=`, F5) khi việc không có trong danh sách
 * người xem đã nạp: việc đã xong (mọi ngày), việc người khác mình được xem, việc chỉ thấy qua tuyến. Trả MỘT dòng để mở CÙNG panel việc; không quyền → lỗi
 * (web báo bằng toast, không màn chữ "đã xong hoặc không còn").
 * Thứ tự: (1) việc đã xong của tôi (`daXongCua`, khoá đúng) → (2) việc giao / khung theo khoá, cổng `requireDoc` → (3) 403 thì qua tuyến (N152, chỉ đọc).
 */
import { db } from '../db.ts';
import type { Principal } from '../permissions.ts';
import { notFound } from '../util.ts';
import { giaoCuaDong } from '../../../shared/domain/tongQuan.ts';
import { daXongCua } from '../phanTich/viecDaXong.ts';
import { docViecMo, type LoaiGiao } from './giaoViec.ts';
import { khoaCuaViec, kiemViecQuaTuyen, kiemXemTuyen } from '../yThuc/tuyen.ts';

/** Nhóm dòng theo loại việc — cùng khoá / nhóm dòng `viecCuaBuoc` (web) và `/my-work`. */
const NHOM: Partial<Record<LoaiGiao, string>> = {
  bao_ph: 'bao_ph_yt', nhan_tin: 'nhan_tin', tra_lai: 'yt_tra_lai', phoi_hop: 'phoi_hop_sos', xu_ly: 'yt_xu_ly', da_thuc_hien: 'yt_thuc_hien', tinh_hinh: 'yt_hoi_tinh_hinh',
  buoc_tiep: 'buoc_tiep', thi_that: 'thi_that', ban_giao: 'ban_giao', ban_giao_gv: 'ban_giao',
};
/** Khoá dòng của việc khung (máy chủ `khungViec`): Bước tiếp / Thi thật (id = lộ trình) · Bàn giao lớp (id = lớp nguồn) · Bàn giao đổi GV (id = phiếu). */
const KHOA_KHUNG = /^(buoc_tiep|thi_that|ban_giao|ban_giao_gv):(\d+)$/;
const LOAI_QUA_TUYEN = new Set(['xu_ly', 'da_thuc_hien', 'bao_ph', 'nhan_tin', 'phoi_hop', 'meeting', 'tinh_hinh', 'tra_lai']);

type Dong = Record<string, unknown> & { key: string; group: string };
/* PR-38b: `reason` chuỗi rỗng (không null) — dòng giữ chỗ vừa làm ở danh sách gọi `bacNgan(dich(reason))`; null làm sập trang khi lưu trong panel mở bằng link. */
const dongToiThieu = (key: string, group: string, o: Record<string, unknown>): Dong =>
  ({ key, group, studentId: null, studentName: '', classId: null, classCode: null, tieuDe: '', due: null, reason: '', mine: false, ownerId: null, owner: null, urgency: 'normal', ...o });

/** Lớp em đang học (ghi danh active mới nhất) — một câu; việc của lớp đọc thẳng lớp. */
const lopCua = (em: number | null, lop: number | null): { id: number; code: string } | null => (em == null && lop == null ? null
  : db().prepare(em != null
    ? `SELECT l.id, l.code FROM enrollments e JOIN classes l ON l.id = e.class_id WHERE e.student_id = ? AND e.status = 'active' ORDER BY e.id DESC LIMIT 1`
    : 'SELECT id, code FROM classes WHERE id = ?').get(em ?? lop) as { id: number; code: string } | undefined ?? null);

export function moViecTheoKhoa(p: Principal, khoa: string): Dong {
  const xong = daXongCua(p, { khoa }).ds[0];
  if (xong) return xong as unknown as Dong;
  /* Việc chính "SOS · {HV}" (khoá = lượt): người xem được tuyến Phối hợp → dòng tối thiểu, panel tự đọc tuyến (như `PanelSosTheoDoi`). */
  const sos = /^sos_cha:(\d+)$/.exec(khoa);
  if (sos) {
    kiemXemTuyen(p, { loai: 'phoi_hop', khoa: sos[1] });
    return dongToiThieu(khoa, 'phoi_hop_sos', { attemptId: Number(sos[1]), tieuDe: 'SOS' });
  }
  const k = KHOA_KHUNG.exec(khoa);
  const g = k ? [k[1], Number(k[2])] as const : giaoCuaDong({ key: khoa });
  if (!g || g[0] === 'van_hanh') throw notFound('Không tìm thấy việc.');   // việc tay: web đọc `/mgmt-tasks/:id` (PR-04)
  const loai = g[0] as LoaiGiao, id = g[1];
  try {
    const v = docViecMo(p, loai, id);
    if (loai === 'meeting') {
      return dongToiThieu(khoa, `meeting_${v.row.phan}`, { phoiHopId: v.row.phoi_hop_id, viecId: id, studentId: v.studentId, studentName: v.tenEm,
        classCode: lopCua(v.studentId, null)?.code ?? null });
    }
    const laLop = loai === 'ban_giao' || loai === 'ban_giao_gv' || loai === 'nhan_tin';
    const l = lopCua(laLop ? null : v.studentId, loai === 'ban_giao' ? id : laLop ? v.row.class_id ?? null : null);
    return dongToiThieu(khoa, NHOM[loai] ?? loai, { viecId: loai === 'xu_ly' ? null : id, studentId: v.studentId, studentName: v.tenEm, classId: l?.id ?? null, classCode: l?.code ?? null,
      ...(loai === 'buoc_tiep' || loai === 'thi_that' ? { cycleId: id } : {}),
      ...(k ? { khungViec: { loai, id } } : {}) });
  } catch (e: any) {
    /* N152: không đọc được việc (403) mà xem được tuyến chứa việc → panel CHỈ ĐỌC (`xem_viec:`, máy chủ kiểm lại khi panel đọc). Không qua tuyến → giữ lỗi gốc. */
    if (e?.status !== 403 || !LOAI_QUA_TUYEN.has(loai)) throw e;
    const t = khoaCuaViec(loai as Parameters<typeof khoaCuaViec>[0], id);
    if (!t) throw e;
    let qua: ReturnType<typeof kiemViecQuaTuyen>;
    try { qua = kiemViecQuaTuyen(p, t, loai, id); } catch { throw e; }
    return dongToiThieu(`xem_viec:${t.loai}:${t.khoa}|${loai}:${id}`, 'xem_viec', { viecId: id, studentId: qua.t.em?.id ?? null, studentName: qua.t.em?.ten ?? '',
      classCode: qua.t.em?.lop ?? qua.t.lop?.code ?? null, tieuDe: qua.b.ten });
  }
}
