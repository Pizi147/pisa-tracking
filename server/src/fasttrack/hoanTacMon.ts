/**
 * Đợt 52 — đổi MÔN HỌC của một HV (Sửa thông tin) có Hoàn tác. `apMonDangKy` chạm rộng (bài, Case, PA, tín hiệu, việc Phối hợp SOS, chuông) nên chụp các dòng của ĐÚNG
 * HV đó, tự so trước | sau (`chupKhac`); Hoàn tác trả y như trước, đã có thay đổi sau đó thì 409. Bảng sót → D52-2 (so cả DB) đỏ.
 * Sửa cả lớp, Bước tiếp, Quay lại học có đường hoàn tác riêng: gọi thẳng `apMonDangKy`.
 */
import { chayHenNgay, db, tx } from '../db.ts';
import { forbidden, notFound } from '../util.ts';
import type { Principal } from '../permissions.ts';
import { writeAudit } from '../platform/audit.ts';
import { chupKhac, daoLai, luuGhiDao, type BanGhiDao } from '../platform/ghiDao.ts';
import { ghiSoHocVien } from '../phanTich/soNghiaVu.ts';
import { dongSos } from '../keHoach/hoanTacSos.ts';
import { goKhepGiuaChung } from '../yThuc/sosCha.ts';
import { chuMon, chuMonCt } from '../../../shared/domain/index.ts';
import { dongDaoDoiLoTrinh } from './doiLoTrinh.ts';
import { apMonDangKy, boMonThuong, duocDoiMon, type TomTatMon } from './monDangKy.ts';

const LOAI = 'lo_trinh.mon';
const loTrinh = (id: number) => db().prepare('SELECT id, student_id, route, programme_code, mon_dang_ky FROM learning_cycles WHERE id = ?').get(id) as any;

export function doiMonCoHoanTac(p: Principal, cycleId: number, mon: Parameters<typeof apMonDangKy>[2], o: { xemTruoc?: boolean } = {}): TomTatMon & { dao?: number } {
  const c = o.xemTruoc ? null : loTrinh(cycleId);
  if (!c) return apMonDangKy(p, cycleId, mon, o);
  const conn = db();
  return tx(() => {
    const { kq, g } = chupKhac(conn, [...dongDaoDoiLoTrinh(cycleId, c.student_id),
      { bang: 'attempt_skill_skips', dk: 'attempt_id IN (SELECT id FROM assessment_attempts WHERE cycle_id = ?)', args: [cycleId], k: 'ca' }, ...dongSos(c.student_id),
      /* Chuông gửi trong lần đổi (Huỷ họp, SOS mới…): nhận theo id, đang giữ khoá ghi nên không lẫn chuông của thao tác khác. */
      { bang: 'notifications', dk: 'id > ?', args: [(conn.prepare('SELECT COALESCE(MAX(id), 0) AS n FROM notifications').get() as { n: number }).n], k: 'them' }],
      () => { const r = apMonDangKy(p, cycleId, mon); chayHenNgay(); return r; });   // việc hẹn trước COMMIT (SOS tự xong + chuông, mốc PA) cũng phải vào bản chụp
    return g.rong ? kq : { ...kq, dao: luuGhiDao(conn, { loai: LOAI, bang: 'learning_cycles', id: cycleId, nguoi: p.userId, ghi: g }) };
  });
}

export function hoanTacMon(p: Principal, cycleId: number, daoId: unknown): { ok: true } {
  const c = loTrinh(cycleId);
  if (!c) throw notFound('Không tìm thấy lộ trình');
  if (!duocDoiMon(p, { studentId: c.student_id })) throw forbidden('Bạn không có quyền đổi môn học của học viên này.');
  const conn = db();
  const chu = (x: any) => (x.route ? chuMon(x.mon_dang_ky) : chuMonCt(x.mon_dang_ky, boMonThuong(x.programme_code), x.programme_code));
  return tx(() => {
    const g = conn.prepare(`SELECT * FROM ghi_dao WHERE id = ? AND loai = ? AND bang = 'learning_cycles' AND doi_tuong_id = ?`).get(Number(daoId), LOAI, cycleId) as BanGhiDao | undefined;
    if (!g) throw notFound('Không còn bản ghi để hoàn tác.');
    /* Bước SOS trả từng dòng: giữa chừng lượt hết việc mở thì trigger khép việc chính, gỡ lần khép đó (như Hoàn tác lịch). */
    const goKhep = goKhepGiuaChung((conn.prepare('SELECT id FROM assessment_attempts WHERE student_id = ?').all(c.student_id) as { id: number }[]).map((a) => a.id));
    daoLai(conn, g, p.userId);
    goKhep();
    ghiSoHocVien([c.student_id]);   // SỔ NGHĨA VỤ: ghi trước COMMIT của lần đổi nên bản chụp không có — tính lại theo bài vừa trả về
    writeAudit({ actorUserId: p.userId, action: 'cycle.mon_dang_ky', entityType: 'learning_cycle', entityId: cycleId, entityLabel: 'Môn học',
      before: { monDangKy: chu(c) }, after: { monDangKy: chu(loTrinh(cycleId)), _hoan: true } });
    return { ok: true as const };
  });
}
