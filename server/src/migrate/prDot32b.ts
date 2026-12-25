/**
 * Đợt 32b (N459, chủ SP 25/12): người viết Báo cáo PH theo CỘT và theo HV — bảng `bao_cao_ph_nguoi`, khớp `schema.sql`.
 * Ghi đè cũ (`viec_khoa` loai `bc_ph`, khoá `bc-ph:{GV}:{lớp}:{đợt}` = mọi cột của GV đó) còn hiệu lực → một dòng cho từng cột GV đó giữ theo luật ở đúng lớp × đợt; ghi đè
 * khép lại (`phu_trach_id` NULL), người theo dõi / Mô tả / lịch sử theo sang khoá việc của người viết. Không gửi tin. Chạy lại: không còn ghi đè nào nên không làm gì.
 * Hai GV cùng cột mà một người đã được thay: người thay giữ cả cột (kế hoạch 32b mục 6); hai người cùng cột đều đã được thay: lần giao sau thắng.
 */
import { dongPcBc, docLop, dotCuaLop, nguoiPhanDot } from '../classes/baoCaoPh.ts';
import { demoToday } from '../demoConfig.ts';
import { CON_LAM } from '../worklist/hieuLuc.ts';
import { doiKhoa } from '../worklist/viecKhoa.ts';

export const SQL_BCPH_NGUOI = `CREATE TABLE bao_cao_ph_nguoi (
  class_id INTEGER NOT NULL REFERENCES classes(id),
  dot TEXT NOT NULL,
  phan TEXT NOT NULL,
  student_id INTEGER REFERENCES students(id),
  user_id INTEGER NOT NULL REFERENCES users(id),
  giao_boi INTEGER REFERENCES users(id),
  luc TEXT NOT NULL
)`;

export function migratePrDot32b(conn: any, applied: string[]) {
  const co = (t: string) => conn.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = ?").get(t);
  if (!co('bao_cao_ph_nguoi')) {
    conn.exec(SQL_BCPH_NGUOI);
    conn.exec('CREATE UNIQUE INDEX uq_bcph_nguoi ON bao_cao_ph_nguoi(class_id, dot, phan, COALESCE(student_id, 0))');
    conn.exec('CREATE INDEX idx_bcph_nguoi_user ON bao_cao_ph_nguoi(user_id, dot)');
    applied.push('Đợt 32b: thêm bảng bao_cao_ph_nguoi — người viết Báo cáo PH theo cột, theo HV.');
  }
  if (!co('viec_khoa')) return;
  const cu = conn.prepare(`SELECT id, khoa, phu_trach_id AS pt, giao_boi, COALESCE(giao_luc, tao_luc) AS luc, ${CON_LAM('phu_trach_id')} AS con
      FROM viec_khoa WHERE loai = 'bc_ph' AND phu_trach_id IS NOT NULL ORDER BY COALESCE(giao_luc, tao_luc) DESC, id DESC`).all() as
    { id: number; khoa: string; pt: number; giao_boi: number | null; luc: string; con: number }[];
  if (!cu.length) return;
  const homNay = demoToday();
  const chen = conn.prepare('INSERT INTO bao_cao_ph_nguoi (class_id, dot, phan, student_id, user_id, giao_boi, luc) VALUES (?, ?, ?, NULL, ?, ?, ?) ON CONFLICT DO NOTHING');
  let cot = 0;
  for (const g of cu) {
    conn.prepare('UPDATE viec_khoa SET phu_trach_id = NULL, giao_boi = NULL WHERE id = ?').run(g.id);
    const [, gv, lop, ...d] = g.khoa.split(':'), ma = d.join(':');
    if (!g.con || !conn.prepare('SELECT 1 FROM classes WHERE id = ?').get(Number(lop))) continue;
    const lich = dotCuaLop(docLop(Number(lop)), homNay);
    const dot = lich && [...lich.ds, ...lich.daBo, ...lich.sapMo].find((x) => x.ma === ma);
    if (!dot || g.pt === Number(gv)) continue;
    let n = 0;
    for (const [phan, ds] of nguoiPhanDot(dongPcBc([Number(lop)]), dot, homNay)) if (ds.some((x) => x.id === Number(gv))) n += chen.run(Number(lop), ma, phan, g.pt, g.giao_boi, g.luc).changes;
    if (!n) continue;
    cot += n;
    conn.prepare('UPDATE viec_khoa SET lop_id = COALESCE(lop_id, ?) WHERE id = ?').run(Number(lop), g.id);
    doiKhoa('bc_ph', { khoa: g.khoa, han: dot.han }, () => ({ khoa: `bc-ph:${g.pt}:${lop}:${ma}`, han: dot.han, cuCon: false }));
  }
  applied.push(`Đợt 32b: ${cu.length} lần đổi người Báo cáo PH cũ → ${cot} cột ở bao_cao_ph_nguoi; ghi đè cũ khép lại, lịch sử giữ.`);
}
