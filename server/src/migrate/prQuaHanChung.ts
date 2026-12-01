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
import { dongBoPhoiHopTheoKetQuaMeeting } from '../yThuc/phoiHop.ts';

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
  /* Rà #2505 (4): dòng Meeting CX/GĐCN còn chờ mà Kết quả meeting đã xong (GVCN chưa bấm "Xác nhận" — nay bỏ) → xong theo Kết quả (như đường mới). */
  let m = 0;
  if (co(conn, 'meeting_phan')) {
    for (const r of conn.prepare(`SELECT x.id, mp.ngay_gio, mp.ket_qua, mp.xong_boi, mp.xong_luc FROM sos_coordination_actions x
        JOIN meeting_phan mp ON mp.phoi_hop_id = x.id AND mp.phan = 'ket_qua' AND mp.trang_thai = 'xong'
       WHERE x.status = 'pending' AND x.kind IN ('cx_meeting_student', 'cx_meeting_family')`).all() as any[]) {
      dongBoPhoiHopTheoKetQuaMeeting(r.id, 'xong', { ngay: r.ngay_gio ?? String(r.xong_luc ?? '').slice(0, 10) ?? null, ketQua: r.ket_qua ?? null, boi: r.xong_boi ?? null });
      m += 1;
    }
  }
  conn.prepare('INSERT OR REPLACE INTO demo_config (key, value, updated_at) VALUES (?,?,?)').run(KHOA_QUA_HAN_CHUNG, homNay, luc);
  if (n) applied.push(`Tuyến quá hạn PR-B: ${n} việc KQ thi thật đã quá hạn mới lúc lên bản → hạn ${moi}.`);
  if (m) applied.push(`Tuyến quá hạn PR-B: ${m} dòng Meeting CX/GĐCN chờ mà Kết quả meeting đã xong → xong.`);
}
