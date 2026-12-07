/**
 * N153 ③ (chủ SP 07/12): XOÁ việc Bàn giao — như mọi việc giao tay (L05, L07): Thùng rác + Hoàn tác, không xoá cứng.
 * · Bàn giao chuyển lớp (`ban_giao`, id = lớp nguồn): các quyết định của lớp còn phiếu CHƯA xác nhận về "không tạo Bàn giao" (`han_gvcn` NULL — cùng nghĩa ô
 *   "Tạo Bàn giao" tắt, N153 ②) → mất cả việc GVCN lẫn Bàn giao môn của đợt đó. Phiếu đã xác nhận giữ nguyên.
 * · Bàn giao đổi GV (`ban_giao_gv`): phiếu + các môn đang mở → 'huy' (như khi đổi GV bị huỷ).
 * Bàn giao môn không xoá riêng (sinh từ cùng quyết định) — xoá ở việc Bàn giao của lớp.
 * Quyền: như bật Khẩn — Head / Quản trị / CX / GĐCN của chi nhánh lớp (`quanKhanCn`). Khôi phục: cùng quyền + dòng chưa bị đổi sau lúc xoá.
 */
import { db, tx } from '../db.ts';
import { PHIEU_BAN_GIAO_MO_SQL } from '../../../shared/domain/index.ts';
import type { Principal } from '../permissions.ts';
import { writeAudit } from '../platform/audit.ts';
import { BoChup, ghiThungRac, type DuLieuRac } from '../platform/thungRac.ts';
import { quanKhanCn } from '../worklist/giaoViec.ts';
import { badRequest, conflict, forbidden, notFound } from '../util.ts';

export type LoaiXoaBanGiao = 'ban_giao' | 'ban_giao_gv';
export const laXoaBanGiao = (loai: string): loai is LoaiXoaBanGiao => loai === 'ban_giao' || loai === 'ban_giao_gv';
const CHAN = 'Chỉ Head, Quản trị, CX hoặc GĐCN của chi nhánh lớp xoá được việc Bàn giao.';

function lopCua(loai: LoaiXoaBanGiao, id: number): { id: number; code: string; branch_id: number | null } {
  const lop = db().prepare(loai === 'ban_giao' ? 'SELECT id, code, branch_id FROM classes WHERE id = ?'
    : 'SELECT c.id, c.code, c.branch_id FROM ban_giao_gv b JOIN classes c ON c.id = b.class_id WHERE b.id = ?').get(id) as any;
  if (!lop) throw notFound('Không tìm thấy việc Bàn giao.');
  return lop;
}

export const coTheXoaBanGiao = (p: Principal, branchId: number | null) => quanKhanCn(p, branchId);

export function xoaBanGiao(p: Principal, loai: LoaiXoaBanGiao, id: number): { ok: true; thungRacId: number } {
  const lop = lopCua(loai, id);
  if (!coTheXoaBanGiao(p, lop.branch_id)) throw forbidden(CHAN);
  const conn = db();
  const chup = new BoChup(conn);
  return tx(() => {
    let n: number;
    if (loai === 'ban_giao') {
      const dk = `lop_nguon_id = ? AND ${PHIEU_BAN_GIAO_MO_SQL('lenh_chuyen_lop')}`;
      chup.chupSua('lenh_chuyen_lop', dk, id);
      n = conn.prepare(`UPDATE lenh_chuyen_lop SET han_gvcn = NULL WHERE ${dk}`).run(id).changes;
    } else {
      chup.chupSua('ban_giao_gv_mon', `ban_giao_id = ? AND trang_thai = 'mo'`, id);
      chup.chupSua('ban_giao_gv', `id = ? AND trang_thai = 'mo'`, id);
      n = conn.prepare(`UPDATE ban_giao_gv SET trang_thai = 'huy' WHERE id = ? AND trang_thai = 'mo'`).run(id).changes;
      conn.prepare(`UPDATE ban_giao_gv_mon SET trang_thai = 'huy' WHERE ban_giao_id = ? AND trang_thai = 'mo'`).run(id);
    }
    if (!n) throw badRequest('Việc Bàn giao này đã xong hoặc đã xoá — không còn gì để xoá.');
    const nhan = `${loai === 'ban_giao' ? 'Bàn giao' : 'Bàn giao đổi GV'} · ${lop.code}`;
    const thungRacId = ghiThungRac(conn, { loai: 'ban_giao', doiTuongId: id, nhan, classId: lop.id, branchId: lop.branch_id, nguoi: p.userId, chup, phu: { loai } });
    writeAudit({ actorUserId: p.userId, action: `${loai}.xoa`, entityType: loai, entityId: id, entityLabel: nhan, before: { n }, after: { thungRacId } });
    return { ok: true as const, thungRacId };
  });
}

/** Khôi phục (gọi từ `khoiPhucRac.kiemQuyen`): cùng quyền + dòng còn đúng như lúc xoá (người khác chưa bật lại / sửa quyết định) — ghi đè cả dòng nên phải chặn. */
export function kiemKhoiPhucBanGiao(p: Principal, du: DuLieuRac, doiTuongId: number): void {
  const loai = du.phu?.loai as LoaiXoaBanGiao;
  if (!coTheXoaBanGiao(p, lopCua(loai, doiTuongId).branch_id)) throw forbidden(CHAN.replace('xoá', 'khôi phục'));
  for (const b of du.ban) {
    for (const d of b.dong as any[]) {
      const r = db().prepare(`SELECT * FROM ${b.bang} WHERE rowid = ?`).get(d.__r) as any;
      const vanXoa = b.bang === 'lenh_chuyen_lop' ? r && r.han_gvcn == null && r.sua_luc === d.sua_luc && r.trang_thai === d.trang_thai : r?.trang_thai === 'huy';
      if (!vanXoa) throw conflict('Quyết định / phiếu Bàn giao đã đổi sau khi xoá — không khôi phục được; bật lại "Tạo Bàn giao" ở quyết định nếu cần.');
    }
  }
}
