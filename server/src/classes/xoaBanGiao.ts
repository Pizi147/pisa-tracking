/**
 * N153 ③ (chủ SP 07/12): XOÁ việc Bàn giao — như mọi việc giao tay (L05, L07): Thùng rác + Hoàn tác, không xoá cứng.
 * · Bàn giao chuyển lớp (`ban_giao`, id = lớp nguồn): các quyết định của lớp còn phiếu CHƯA xác nhận về "không tạo Bàn giao" (`han_gvcn` NULL — cùng nghĩa ô
 *   "Tạo Bàn giao" tắt, N153 ②) → mất cả việc GVCN lẫn Bàn giao môn của đợt đó. Phiếu đã xác nhận giữ nguyên.
 * · Bàn giao đổi GV (`ban_giao_gv`): phiếu + các môn đang mở → 'huy' (như khi đổi GV bị huỷ).
 * · Bàn giao môn (`ban_giao_mon`, id = khung lớp × môn — N189, chủ SP 10/12): các môn của việc (việc gộp "L · R": mọi môn) bỏ khỏi bàn giao của các em còn chưa
 *   ghi — CHÍNH đường "bỏ môn" của phiếu (L05 c7, `apBoMon`); câu đã ghi giữ nguyên, việc GVCN không đổi.
 * · Bàn giao của MỘT HV (`ban_giao_lenh`, id = quyết định — N540 ③): như `ban_giao` nhưng đúng một quyết định, HV khác của lớp giữ việc.
 * Quyền: như bật Khẩn — Head / Quản trị / CX / GĐCN của chi nhánh lớp (`quanKhanCn`). Khôi phục: cùng quyền + dòng chưa bị đổi sau lúc xoá.
 */
import { db, tx } from '../db.ts';
import { CO_PHIEU_SQL, PHIEU_BAN_GIAO_MO_SQL } from '../../../shared/domain/index.ts';
import type { Principal } from '../permissions.ts';
import { writeAudit } from '../platform/audit.ts';
import { BoChup, ghiThungRac, type DuLieuRac } from '../platform/thungRac.ts';
import { quanKhanCn } from '../worklist/giaoViec.ts';
import { dongBoViecChinh } from '../worklist/tuyenChinh.ts';
import { mocNghiepVu } from '../duyet/yeuCau.ts';
import { boMonBanGiaoCt } from '../normal/regular.ts';
import { apBoMon, docLenhPhieu, monBoCua, suaPhieuDuoc, viecBanGiao } from './banGiao.ts';
import { badRequest, conflict, forbidden, notFound } from '../util.ts';

export type LoaiXoaBanGiao = 'ban_giao' | 'ban_giao_gv' | 'ban_giao_mon' | 'ban_giao_lenh';
export const laXoaBanGiao = (loai: string): loai is LoaiXoaBanGiao => loai === 'ban_giao' || loai === 'ban_giao_gv' || loai === 'ban_giao_mon' || loai === 'ban_giao_lenh';
const CHAN = 'Chỉ Head, Quản trị, CX hoặc GĐCN của chi nhánh lớp xoá được việc Bàn giao.';

function lopCua(loai: LoaiXoaBanGiao, id: number): { id: number; code: string; branch_id: number | null; mon: string | null; hv?: string; sid?: number } {
  const lop = db().prepare(loai === 'ban_giao' ? 'SELECT id, code, branch_id, NULL AS mon FROM classes WHERE id = ?'
    : loai === 'ban_giao_mon' ? 'SELECT c.id, c.code, c.branch_id, v.mon FROM viec_ban_giao_mon v JOIN classes c ON c.id = v.lop_id WHERE v.id = ?'
    : loai === 'ban_giao_lenh' ? 'SELECT c.id, c.code, c.branch_id, NULL AS mon, s.full_name AS hv, s.id AS sid FROM lenh_chuyen_lop l JOIN classes c ON c.id = l.lop_nguon_id JOIN students s ON s.id = l.student_id WHERE l.id = ?'
    : 'SELECT c.id, c.code, c.branch_id, NULL AS mon FROM ban_giao_gv b JOIN classes c ON c.id = b.class_id WHERE b.id = ?').get(id) as any;
  if (!lop) throw notFound('Không tìm thấy việc Bàn giao.');
  return lop;
}

const duocXoa = (p: Principal, loai: LoaiXoaBanGiao, lop: { id: number; branch_id: number | null }) => (loai === 'ban_giao_lenh' ? suaPhieuDuoc(p, lop.id, lop.branch_id) : quanKhanCn(p, lop.branch_id));

export function xoaBanGiao(p: Principal, loai: LoaiXoaBanGiao, id: number): { ok: true; thungRacId: number } {
  const lop = lopCua(loai, id);
  if (!duocXoa(p, loai, lop)) throw forbidden(CHAN);
  const conn = db();
  const chup = new BoChup(conn);
  const luc = mocNghiepVu();
  return tx(() => {
    let n: number;
    if (loai === 'ban_giao_mon') {
      /* Môn + em của việc như Công việc thấy (`viecBanGiao`, việc gộp nhiều môn của một GV) — không đoán lại luật ai giữ môn. */
      const viec = viecBanGiao(null, null, lop.id).flatMap((v) => (v.loai === 'gvbm' && v.mon.split(',').includes(lop.mon!) ? [v] : []));
      const mons = [...new Set(viec.flatMap((v) => v.mon.split(',')))];
      const em = new Set(viec.flatMap((v) => v.emIds));
      const ds = (conn.prepare(`SELECT l.id, l.student_id FROM lenh_chuyen_lop l WHERE l.lop_nguon_id = ? AND l.trang_thai != 'huy' AND ${CO_PHIEU_SQL('l')}`).all(lop.id) as any[])
        .filter((r) => em.has(r.student_id)).map((r) => docLenhPhieu(r.id));
      const daGhi = new Set((conn.prepare(`SELECT lenh_id, mon FROM ban_giao_mon WHERE lam_lai = 0 AND lenh_id IN (SELECT id FROM lenh_chuyen_lop WHERE lop_nguon_id = ?)`)
        .all(lop.id) as any[]).map((r) => `${r.lenh_id}:${r.mon}`));
      const doi = ds.flatMap((l) => mons.filter((m) => boMonBanGiaoCt(l.ct, l.mdk).includes(m) && !monBoCua(l).has(m) && !daGhi.has(`${l.id}:${m}`)).map((m) => [l, m] as const));
      const ids = [...new Set(doi.map(([l]) => l.id as number))];
      chup.chupSua('lenh_chuyen_lop', 'id IN (SELECT value FROM json_each(?))', JSON.stringify(ids));
      n = doi.filter(([l, m]) => apBoMon(p, l, m, true, luc)).length;
      if (n) dongBoViecChinh({ lenh: ids, boi: p.userId });   // như bỏ môn: việc con cuối hết → việc chính tự xong
    } else if (loai === 'ban_giao' || loai === 'ban_giao_lenh') {
      const dk = `${loai === 'ban_giao' ? 'lop_nguon_id' : 'id'} = ? AND ${PHIEU_BAN_GIAO_MO_SQL('lenh_chuyen_lop')}`;
      chup.chupSua('lenh_chuyen_lop', dk, id);
      n = conn.prepare(`UPDATE lenh_chuyen_lop SET han_gvcn = NULL WHERE ${dk}`).run(id).changes;
      if (n && loai === 'ban_giao_lenh') dongBoViecChinh({ lenh: [id], boi: p.userId });   // như bỏ môn: việc con cuối hết → việc chính tự xong
    } else {
      chup.chupSua('ban_giao_gv_mon', `ban_giao_id = ? AND trang_thai = 'mo'`, id);
      chup.chupSua('ban_giao_gv', `id = ? AND trang_thai = 'mo'`, id);
      n = conn.prepare(`UPDATE ban_giao_gv SET trang_thai = 'huy' WHERE id = ? AND trang_thai = 'mo'`).run(id).changes;
      conn.prepare(`UPDATE ban_giao_gv_mon SET trang_thai = 'huy' WHERE ban_giao_id = ? AND trang_thai = 'mo'`).run(id);
    }
    if (!n) throw badRequest('Việc Bàn giao này đã xong hoặc đã xoá — không còn gì để xoá.');
    const nhan = `${loai === 'ban_giao' ? 'Bàn giao' : loai === 'ban_giao_lenh' ? `Bàn giao · ${lop.hv}` : loai === 'ban_giao_mon' ? 'Bàn giao môn' : 'Bàn giao đổi GV'} · ${lop.code}`;
    const thungRacId = ghiThungRac(conn, { loai: 'ban_giao', doiTuongId: id, nhan, hocVienId: lop.sid ?? null, classId: lop.id, branchId: lop.branch_id, nguoi: p.userId, chup, phu: { loai, luc } });
    writeAudit({ actorUserId: p.userId, action: `${loai}.xoa`, entityType: loai, entityId: id, entityLabel: nhan, before: { n }, after: { thungRacId } });
    return { ok: true as const, thungRacId };
  });
}

/** Khôi phục (gọi từ `khoiPhucRac.kiemQuyen`): cùng quyền + dòng còn đúng như lúc xoá (người khác chưa bật lại / sửa quyết định) — ghi đè cả dòng nên phải chặn. */
export function kiemKhoiPhucBanGiao(p: Principal, du: DuLieuRac, doiTuongId: number): void {
  const loai = du.phu?.loai as LoaiXoaBanGiao;
  if (!duocXoa(p, loai, lopCua(loai, doiTuongId))) throw forbidden(CHAN.replace('xoá', 'khôi phục'));
  for (const b of du.ban) {
    for (const d of b.dong as any[]) {
      const r = db().prepare(`SELECT * FROM ${b.bang} WHERE rowid = ?`).get(d.__r) as any;
      /* Bàn giao môn: lúc xoá ghi `sua_luc` = `phu.luc` — còn đúng mốc đó thì chưa ai sửa phiếu sau khi xoá. */
      const vanXoa = b.bang !== 'lenh_chuyen_lop' ? r?.trang_thai === 'huy'
        : loai === 'ban_giao_mon' ? r && r.sua_luc === du.phu?.luc && r.trang_thai === d.trang_thai
        : r && r.han_gvcn == null && r.sua_luc === d.sua_luc && r.trang_thai === d.trang_thai;
      if (!vanXoa) throw conflict('Quyết định / phiếu Bàn giao đã đổi sau khi xoá — không khôi phục được; bật lại "Tạo Bàn giao" ở quyết định nếu cần.');
    }
  }
}
