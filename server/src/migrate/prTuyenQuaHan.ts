/**
 * TUYẾN QUÁ HẠN · PR-A (N125, spec `docs/superpowers/specs/2026-12-02-tuyen-qua-han-design.md` mục 7), chạy lặp không đổi, khớp `schema.sql`:
 *   1. `violations.rut_luc` — vi phạm máy tự rút vì GV không phản hồi trả lại (NULL = không). Chỉ thêm.
 *   2. `vi_pham_tra_lai.rut_khoi_id` — ở `prTraLai` (cùng bảng; phép kiểm TL-14 so bảng sau migrate đó với schema.sql).
 *   3. MỘT LẦN (khoá `demo_config` `KHOA_TRA_LAI_MOC`; DB mới: `napDuLieuNen` đặt sẵn): trả lại đang mở đã QUÁ mốc tự rút (hạn hiệu lực + 2) lúc lên bản →
 *      hạn mới = `hanTheoNgay(ngày lên bản, 3)` (như một lần trả mới — GV có 3 ngày biết luật mới; không tự rút bù), ghi `viec_han_lan` (máy tính lại).
 * Thẻ "GVCN xin thu hồi" đang chờ (N125 ①): không đổi ở đây — lượt quét thẻ (`quetYThucHetHan`) áp theo GVCN ngay lượt đọc / đêm đầu.
 * Nhật ký migrate: chỉ số lượng (không tên).
 */
import { KHOA_TRA_LAI_MOC, NGAY_SAU_HAN_TU_RUT, hanTheoNgay } from '../../../shared/domain/index.ts';
import { demoToday } from '../demoConfig.ts';
import { addDays } from '../util.ts';
import { mocNghiepVu } from '../duyet/yeuCau.ts';

const co = (conn: any, ten: string) => !!conn.prepare('SELECT 1 FROM sqlite_master WHERE name = ?').get(ten);
const coCot = (conn: any, bang: string, cot: string) => !!conn.prepare(`SELECT 1 FROM pragma_table_info('${bang}') WHERE name = ?`).get(cot);

export function migratePrTuyenQuaHan(conn: any, applied: string[]): void {
  if (co(conn, 'violations') && !coCot(conn, 'violations', 'rut_luc')) {
    conn.exec('ALTER TABLE violations ADD COLUMN rut_luc TEXT');
    applied.push('Tuyến quá hạn: thêm violations.rut_luc (vi phạm máy rút vì GV không phản hồi trả lại).');
  }
  if (!co(conn, 'vi_pham_tra_lai')) return;   // cột rut_khoi_id: migrate prTraLai (cùng bảng)
  if (!co(conn, 'demo_config') || conn.prepare('SELECT 1 FROM demo_config WHERE key = ?').get(KHOA_TRA_LAI_MOC)) return;
  const homNay = demoToday();
  const moi = hanTheoNgay(homNay, 3);
  /* Mốc tự rút = hạn hiệu lực + 2 đã qua ⇔ hạn hiệu lực < hôm nay − 2. */
  const ds = conn.prepare(`SELECT id, COALESCE(han_chon, han) AS han FROM vi_pham_tra_lai WHERE trang_thai = 'mo' AND COALESCE(han_chon, han) < ?`)
    .all(addDays(homNay, -NGAY_SAU_HAN_TU_RUT)) as { id: number; han: string }[];
  const luc = new Date().toISOString();
  for (const r of ds) {
    conn.prepare('UPDATE vi_pham_tra_lai SET han_chon = ? WHERE id = ?').run(moi, r.id);
    conn.prepare('INSERT INTO viec_han_lan (loai, viec_id, han_cu, han_moi, mac_dinh, boi, luc) VALUES (?,?,?,?,2,NULL,?)').run('tra_lai', r.id, r.han, moi, luc);
  }
  /* Giá trị = lúc lên bản, cùng thang với `yeu_cau_duyet.tao_luc` (`mocNghiepVu`): thẻ "xin thu hồi" gửi trước mốc → áp theo GVCN (N125 ①, `quetYThucHetHan`). */
  conn.prepare('INSERT OR REPLACE INTO demo_config (key, value, updated_at) VALUES (?,?,?)').run(KHOA_TRA_LAI_MOC, mocNghiepVu(), luc);
  if (ds.length) applied.push(`Tuyến quá hạn: ${ds.length} trả lại đang mở đã quá mốc tự rút → hạn mới ${moi}.`);
}
