/**
 * N258 "Dọn một lần" (chủ SP 16/12) — MỘT lần (khoá `demo_config` `pr_n258_don_theo_doi_da_chay`; DB dựng mới ghi sẵn).
 * Xoá dòng `viec_theo_doi` cũ do MÁY tự thêm ở bước con của tuyến SOS (mỗi SOS chỉ còn một dòng "Đang theo dõi" — việc chính, mặc định tính khi đọc):
 *  - Meeting (mọi `meeting_phan` thuộc tuyến SOS): `them_boi` NULL, nguồn vai `tvv` · `gvcn` · `head` (`sinhPhanMeetingMoi`, migrate `prGiaoViec` GV-2);
 *  - Trao đổi với PH sinh từ SOS (`viec_bao_ph.phoi_hop_id` → phối hợp `kind != 'bao_ph_tvv'`; `bao_ph_tvv` = kết quả Progress / Final, ngoài N258):
 *    `them_boi` NULL, nguồn vai `gvcn` · `head` · `cx` · `tvv`; + dòng người tạo bước thêm tay (`nguon` 'tay', `them_boi` = chính người đó, `luc` = `tao_luc`
 *    của việc) mà không có lịch sử tự thêm (`viec_giao_lan` 'theo_doi').
 * Giữ: dòng người dùng tự thêm / được tag; việc chính SOS, Case, PA chưa từng có dòng máy (mặc định luôn tính khi đọc — sosCha / theoDoiMacDinh).
 * Dòng xoá chép nguyên sang `viec_theo_doi_don_n258` (+ `xoa_luc`) → `khoiPhucTheoDoiN258` trả lại (K5).
 */
import { nowIso } from '../util.ts';

export const KHOA_PR_N258_DON = 'pr_n258_don_theo_doi_da_chay';

const DONG_MAY = `(t.loai = 'meeting' AND t.them_boi IS NULL AND t.nguon IN ('tvv', 'gvcn', 'head'))
  OR (t.loai = 'bao_ph' AND EXISTS (SELECT 1 FROM viec_bao_ph v JOIN sos_coordination_actions x ON x.id = v.phoi_hop_id
        WHERE v.id = t.ref_id AND x.kind != 'bao_ph_tvv'
          AND ((t.them_boi IS NULL AND t.nguon IN ('gvcn', 'head', 'cx', 'tvv'))
            OR (t.nguon = 'tay' AND t.them_boi = t.user_id AND t.luc = v.tao_luc
              AND NOT EXISTS (SELECT 1 FROM viec_giao_lan l WHERE l.loai = 'bao_ph' AND l.ref_id = t.ref_id AND l.truong = 'theo_doi' AND l.moi = CAST(t.user_id AS TEXT))))))`;

/** Dọn — không khoá (phép kiểm gọi thẳng). Trả số dòng đã xoá. */
export function donTheoDoiN258(conn: any): number {
  conn.exec(`CREATE TABLE IF NOT EXISTS viec_theo_doi_don_n258 (id INTEGER PRIMARY KEY, loai TEXT NOT NULL, ref_id INTEGER NOT NULL, user_id INTEGER NOT NULL,
    nguon TEXT NOT NULL, them_boi INTEGER, luc TEXT NOT NULL, xoa_luc TEXT NOT NULL)`);
  conn.prepare(`INSERT OR IGNORE INTO viec_theo_doi_don_n258 (id, loai, ref_id, user_id, nguon, them_boi, luc, xoa_luc)
    SELECT t.id, t.loai, t.ref_id, t.user_id, t.nguon, t.them_boi, t.luc, ? FROM viec_theo_doi t WHERE ${DONG_MAY}`).run(nowIso());
  return conn.prepare(`DELETE FROM viec_theo_doi WHERE id IN (SELECT t.id FROM viec_theo_doi t WHERE ${DONG_MAY})`).run().changes as number;
}

/** Khôi phục (chủ SP bảo trả): chép lại mọi dòng đã dọn — dòng trùng (người đã được thêm lại) bỏ qua; bảng lưu giữ nguyên. Trả số dòng đã trả. */
export function khoiPhucTheoDoiN258(conn: any): number {
  return conn.prepare(`INSERT INTO viec_theo_doi (id, loai, ref_id, user_id, nguon, them_boi, luc)
    SELECT d.id, d.loai, d.ref_id, d.user_id, d.nguon, d.them_boi, d.luc FROM viec_theo_doi_don_n258 d
     WHERE NOT EXISTS (SELECT 1 FROM viec_theo_doi t WHERE t.id = d.id OR (t.loai = d.loai AND t.ref_id = d.ref_id AND t.user_id = d.user_id))`).run().changes as number;
}

export function migratePrN258DonTheoDoi(conn: any, applied: string[]): void {
  if (!conn.prepare(`SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'demo_config'`).get()) return;
  if (conn.prepare('SELECT 1 FROM demo_config WHERE key = ?').get(KHOA_PR_N258_DON)) return;
  const n = donTheoDoiN258(conn);
  const luc = nowIso();
  conn.prepare('INSERT INTO demo_config (key, value, updated_at) VALUES (?,?,?)').run(KHOA_PR_N258_DON, luc, luc);
  if (n) applied.push(`N258: xoá ${n} dòng theo dõi máy tự thêm ở bước con tuyến SOS (Meeting · Trao đổi với PH từ SOS); bản lưu viec_theo_doi_don_n258 (khoiPhucTheoDoiN258).`);
}
