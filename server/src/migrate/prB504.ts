/**
 * B5-04 (N237 ⑤, chủ SP 17/12) — MỘT lần (khoá `demo_config` `pr_b504_sos3_ph_da_chay`): bản Mốc SOS đang dùng thiếu "Trao đổi với PH" (`talk_family`)
 * ở ô SOS3 nào (bản 3 · 15/11: MT3–5 / RF chỉ còn Meeting) → thêm MỘT bản cấu hình mới = bản đang dùng + `talk_family` đầu ô đó (như bản gốc §5.3).
 * Bằng cấu hình: Quản trị thấy bản mới trong lịch sử, bỏ lại / Khôi phục bản cũ được; khoá một lần để lần bỏ đó không bị bật lại. Lượt đã sinh việc
 * giữ bản của lượt (`pb_moc`) — chỉ lượt SOS mới dùng bản này. Bảng rỗng (bản gốc) đã có `talk_family` → chỉ ghi khoá; DB dựng mới ghi sẵn khoá (`napDuLieuNen`).
 */
import { thayDoi, type MocSos } from '../../../shared/domain/index.ts';
import { writeAudit } from '../platform/audit.ts';
import { quenNhoCauHinh } from '../platform/cauHinhCaseSos.ts';
import { nowIso } from '../util.ts';

export const KHOA_PR_B504 = 'pr_b504_sos3_ph_da_chay';

/** Bản mới (hoặc null khi mọi ô SOS3 đã có `talk_family`) + tên các ô đã thêm. */
export function themPhSos3(cu: MocSos): { moi: MocSos; o: string[] } | null {
  const moi: MocSos = JSON.parse(JSON.stringify(cu));
  const o = Object.entries(moi.ft).filter(([, h]) => !h['3'].viec.includes('talk_family')).map(([hang, h]) => {
    h['3'].viec.unshift('talk_family');
    return hang;
  });
  return o.length ? { moi, o } : null;
}

export function migratePrB504(conn: any, applied: string[]): void {
  if (!conn.prepare(`SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'demo_config'`).get()) return;
  if (!conn.prepare(`SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'cau_hinh_phien_ban'`).get()) return;
  if (conn.prepare('SELECT 1 FROM demo_config WHERE key = ?').get(KHOA_PR_B504)) return;
  const luc = nowIso();
  const ht = conn.prepare(`SELECT id, du_lieu FROM cau_hinh_phien_ban WHERE loai = 'moc_sos' ORDER BY id DESC LIMIT 1`).get() as { id: number; du_lieu: string } | undefined;
  const doi = ht ? themPhSos3(JSON.parse(ht.du_lieu)) : null;
  if (ht && doi) {
    const id = Math.max(Number((conn.prepare('SELECT MAX(id) AS m FROM cau_hinh_phien_ban').get() as any)?.m ?? 0), 1) + 1;
    conn.prepare('INSERT INTO cau_hinh_phien_ban (id, loai, du_lieu, thay_doi, khoi_phuc_tu, nguoi_id, tao_luc) VALUES (?,?,?,?,?,?,?)')
      .run(id, 'moc_sos', JSON.stringify(doi.moi), JSON.stringify(thayDoi('moc_sos', JSON.parse(ht.du_lieu), doi.moi)), null, null, luc);
    quenNhoCauHinh();
    writeAudit({ actorUserId: null, action: 'cau_hinh_case_sos.sua', entityType: 'cau_hinh_phien_ban', entityId: id,
      entityLabel: 'Case & SOS · Mốc SOS · B5-04 bật Trao đổi với PH ở SOS3', before: { _phienBan: ht.id }, after: { _phienBan: id, o: doi.o } });
    applied.push(`B5-04: Mốc SOS bản ${id} = bản ${ht.id} + Trao đổi với PH ở SOS3 (${doi.o.join(', ')}).`);
  }
  conn.prepare('INSERT INTO demo_config (key, value, updated_at) VALUES (?,?,?)').run(KHOA_PR_B504, luc, luc);
}
