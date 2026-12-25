/**
 * Đợt 35b: máy không sinh việc nhắc nhở của TVV nữa → phép kiểm việc CŨ dựng tay đúng như hàm đêm trước đây: mỗi nhắc nhở một hàng `viec_bao_ph` mở,
 * người theo dõi GVCN + người ghi, chốt Lead TVV, tin "Việc mới". `ngay` = ngày việc sinh, hạn = ngày đó + 4 (như `hanBaoPh`).
 */
import { db } from '../db.ts';
import { nowIso } from '../util.ts';
import { hanBaoPh } from '../../../shared/domain/index.ts';
import { chotLeadBaoPh } from '../yThuc/baoPhTvv.ts';
import { trangThaiYThuc } from '../yThuc/trangThai.ts';
import { xoaNho } from '../platform/nguCanhRequest.ts';
import { themTheoDoiDong, theoDoiVaiBaoPh } from '../worklist/giaoViec.ts';

export function viecNhacCu(sid: number, vps: readonly number[], ngay: string): number[] {
  xoaNho();
  const luc = nowIso(), cn = (db().prepare('SELECT branch_id AS b FROM students WHERE id = ?').get(sid) as any).b as number, gvcn = trangThaiYThuc([sid]).get(sid)!.gvcnId;
  const ids = vps.map((vp) => {
    const id = Number(db().prepare(`INSERT INTO viec_bao_ph (nhac_nho_id, student_id, nhan, han, trang_thai, tao_luc) VALUES (?, ?, 'Nhắc nhở', ?, 'mo', ?)`).run(vp, sid, hanBaoPh(ngay, 'nhac_nho'), luc).lastInsertRowid);
    themTheoDoiDong('bao_ph', id, [gvcn], 'gvcn', null, cn);
    themTheoDoiDong('bao_ph', id, [(db().prepare('SELECT reported_by AS g FROM violations WHERE id = ?').get(vp) as any).g], 'gv_ghi', null, cn);
    return id;
  });
  chotLeadBaoPh(ids);
  theoDoiVaiBaoPh({ studentIds: [sid] });
  xoaNho();
  return ids;
}
