/**
 * TUYẾN QUÁ HẠN · PR-B (spec `docs/superpowers/specs/2026-12-02-tuyen-qua-han-design.md` mục 5.2 + 7) — ĐỔI DỮ LIỆU MỘT LẦN (khoá `demo_config` `KHOA_QUA_HAN_CHUNG`,
 * GIÁ TRỊ = ngày lên bản; DB mới: `napDuLieuNen` đặt sẵn):
 *   KQ thi thật đang chờ mà hạn mới (`hanTheoNgay(ngày thi, 14)`) đã qua lúc lên bản → hạn đặt (`viec_thi_that.han_chon`) = `hanTheoNgay(ngày lên bản, 14)` — không đỏ
 *   đồng loạt vì luật mới. Hạn đặt tay đã có giữ nguyên.
 * Nhật ký migrate: chỉ số lượng.
 */
import { HAN_KQ_THI_THAT_NGAY, KHOA_QUA_HAN_CHUNG, hanTheoNgay } from '../../../shared/domain/index.ts';
import { demoToday } from '../demoConfig.ts';
import { loTrinhChoKetQuaThi } from '../loTrinh/thiThat.ts';

const co = (conn: any, ten: string) => !!conn.prepare('SELECT 1 FROM sqlite_master WHERE name = ?').get(ten);

export function migratePrQuaHanChung(conn: any, applied: string[]): void {
  if (!co(conn, 'demo_config') || !co(conn, 'viec_thi_that') || conn.prepare('SELECT 1 FROM demo_config WHERE key = ?').get(KHOA_QUA_HAN_CHUNG)) return;
  const homNay = demoToday();
  const moi = hanTheoNgay(homNay, HAN_KQ_THI_THAT_NGAY);
  const luc = new Date().toISOString();
  let n = 0;
  for (const { c, s } of loTrinhChoKetQuaThi(homNay)) {
    if (!s.ngayThi || hanTheoNgay(s.ngayThi, HAN_KQ_THI_THAT_NGAY) >= homNay) continue;
    n += conn.prepare(`INSERT INTO viec_thi_that (id, trang_thai, han_chon, tao_luc) VALUES (?, 'mo', ?, ?)
        ON CONFLICT (id) DO UPDATE SET han_chon = excluded.han_chon WHERE viec_thi_that.han_chon IS NULL`).run(c.id, moi, luc).changes;
  }
  conn.prepare('INSERT OR REPLACE INTO demo_config (key, value, updated_at) VALUES (?,?,?)').run(KHOA_QUA_HAN_CHUNG, homNay, luc);
  if (n) applied.push(`Tuyến quá hạn PR-B: ${n} việc KQ thi thật đã quá hạn mới lúc lên bản → hạn ${moi}.`);
}
