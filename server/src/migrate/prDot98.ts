import { cacLan, lapDay, type LichLap } from '../../../shared/domain/index.ts';
import { DS_JSON } from '../db.ts';
import { demoToday } from '../demoConfig.ts';
import { TEP_MO_TA_VH } from '../worklist/moTaChinh.ts';

/** Bảng của Đợt 98, y `schema.sql` (phép kiểm so hai nơi). */
export const BANG_KHUNG_LAP = `
CREATE TABLE khung_lap (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  kieu TEXT NOT NULL, ngay TEXT NOT NULL,
  bat_dau TEXT NOT NULL, gio TEXT NOT NULL,
  lan_toi TEXT, lan_cuoi TEXT,
  dung_luc TEXT, dung_boi INTEGER REFERENCES users(id), dung_luot TEXT, dung_lan TEXT,
  branch_id INTEGER REFERENCES branches(id), hang_muc TEXT, group_id INTEGER REFERENCES task_groups(id),
  parent_task_id INTEGER REFERENCES tasks(id) ON DELETE CASCADE, cha_loai TEXT, cha_id INTEGER,
  tao_boi INTEGER NOT NULL REFERENCES users(id), tao_luc TEXT NOT NULL,
  ban INTEGER NOT NULL DEFAULT 1,
  idempotency_key TEXT
);
CREATE INDEX idx_khung_lap_toi ON khung_lap(lan_toi) WHERE lan_toi IS NOT NULL;
CREATE INDEX idx_khung_lap_tao ON khung_lap(tao_boi);
CREATE INDEX idx_khung_lap_cha ON khung_lap(parent_task_id) WHERE parent_task_id IS NOT NULL;
CREATE UNIQUE INDEX ux_khung_lap_khoa_gui ON khung_lap(tao_boi, idempotency_key) WHERE idempotency_key IS NOT NULL;
CREATE TABLE khung_lap_viec (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  khung_id INTEGER NOT NULL REFERENCES khung_lap(id) ON DELETE CASCADE,
  chinh INTEGER NOT NULL DEFAULT 0,
  title TEXT NOT NULL, note TEXT,
  assignee_user_id INTEGER REFERENCES users(id), assignee_name TEXT,
  han_so REAL, han_dv TEXT, han_gio TEXT,
  khan INTEGER NOT NULL DEFAULT 0,
  class_id INTEGER REFERENCES classes(id) ON DELETE SET NULL,
  bo_luc TEXT
);
CREATE INDEX idx_khung_lap_viec ON khung_lap_viec(khung_id);
CREATE INDEX idx_khung_lap_viec_lop ON khung_lap_viec(class_id) WHERE class_id IS NOT NULL;
CREATE TABLE khung_lap_nguoi (
  viec_id INTEGER NOT NULL REFERENCES khung_lap_viec(id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users(id),
  nguon TEXT NOT NULL DEFAULT 'tay',
  PRIMARY KEY (viec_id, user_id)
);
CREATE TABLE khung_lap_hv (
  viec_id INTEGER NOT NULL REFERENCES khung_lap_viec(id) ON DELETE CASCADE,
  student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  PRIMARY KEY (viec_id, student_id)
);
CREATE INDEX idx_khung_lap_hv ON khung_lap_hv(student_id);
`;
export const CHI_MUC_TASKS_KHUNG = 'CREATE UNIQUE INDEX ux_tasks_khung ON tasks(khung_id, lap_ky) WHERE khung_id IS NOT NULL';

/**
 * Đợt 98 (N640), một lần: dựng bảng khung, rồi mỗi chuỗi việc lặp đang có thành một khung (`khungTuChuoi`). Việc cũ giữ nguyên, chỉ thêm `khung_id`.
 * Cột `tasks.lap_kieu`, `lap_ngay`, `lap_goc_id`, `lap_dung_luc`, `lap_tu` giữ, thôi đọc. Đã có bảng thì không làm gì: chạy lại không đổi.
 */
export function migratePrDot98(conn: any, applied: string[]): void {
  if (conn.prepare(`SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'khung_lap'`).get()) return;
  conn.exec(BANG_KHUNG_LAP);
  if (!(conn.prepare('SELECT name FROM pragma_table_info(?)').all('tasks') as any[]).some((c) => c.name === 'khung_id')) conn.exec('ALTER TABLE tasks ADD COLUMN khung_id INTEGER');
  conn.exec(CHI_MUC_TASKS_KHUNG);
  const n = khungTuChuoi(conn);
  applied.push(`Đợt 98: việc lặp có khung riêng (bảng khung_lap, khung_lap_viec, khung_lap_nguoi, khung_lap_hv, cột tasks.khung_id); ${n} chuỗi đang có thành khung.`);
}

/**
 * Mỗi chuỗi lặp kiểu cũ → một khung, nội dung đúng như hàm đêm trước đây chép: việc đầu chuỗi + việc con của nó, người, người theo dõi, HV, hạn = số ngày từ kỳ tới hạn (+ giờ).
 * Giờ hiện 07:00. Lần tới = lần đầu tiên sau kỳ cuối đã có bản; chuỗi dày thì từ hôm nay (kỳ đã qua mà không có bản là do việc trước còn mở, không bù). Chuỗi của việc con nằm dưới một việc CŨNG lặp không thành khung riêng: nó là việc con trong khung của việc chính
 * (lịch trùng nhau, bản mới của việc chính đã mang nó theo). Khẩn không chuyển: hàm đêm cũ không chép Khẩn sang bản mới.
 * `ids`: chỉ các việc này (việc cũ khôi phục từ Đã xoá). Trả số khung.
 */
export function khungTuChuoi(conn: any, ids?: readonly number[]): number {
  const goc = conn.prepare(`SELECT g.*, (SELECT MAX(x.lap_ky) FROM tasks x WHERE x.id = g.id OR x.lap_goc_id = g.id) AS ky_cuoi FROM tasks g LEFT JOIN tasks c ON c.id = g.parent_task_id
     WHERE g.lap_kieu IS NOT NULL AND g.lap_goc_id IS NULL AND g.khung_id IS NULL AND g.progress != 'stopped' AND g.created_by IS NOT NULL
       AND (c.id IS NULL OR (c.lap_kieu IS NULL AND c.lap_goc_id IS NULL AND c.khung_id IS NULL)) ${ids ? `AND g.id IN (${DS_JSON})` : ''} ORDER BY g.id`).all(...(ids ? [JSON.stringify(ids)] : [])) as any[];
  for (const g of goc) {
    const ky = g.lap_ky ?? String(g.created_at).slice(0, 10), cuoi = [g.ky_cuoi ?? ky, ky].sort().pop()!;
    const lich: LichLap = { kieu: g.lap_kieu, ngay: String(g.lap_ngay).split(',').map(Number), batDau: ky, gio: '07:00' };
    const sau = [cuoi, g.lap_tu ?? ''].sort().pop()!;
    const khung = Number(conn.prepare(`INSERT INTO khung_lap (kieu, ngay, bat_dau, gio, lan_toi, lan_cuoi, dung_luc, branch_id, hang_muc, group_id, parent_task_id, cha_loai, cha_id, tao_boi, tao_luc)
        VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(lich.kieu, g.lap_ngay, ky, lich.gio, g.lap_dung_luc ? null : cacLan(lich, { tuNgay: lapDay(lich) ? [ky, demoToday()].sort().pop()! : ky, boNgay: sau })[0], `${cuoi} ${lich.gio}`, g.lap_dung_luc,
      g.branch_id, g.hang_muc, g.group_id, g.parent_task_id, g.cha_loai, g.cha_id, g.created_by, g.created_at).lastInsertRowid);
    for (const v of [g, ...(g.parent_task_id || g.cha_loai ? [] : conn.prepare('SELECT * FROM tasks WHERE parent_task_id = ? AND lap_goc_id IS NULL ORDER BY id').all(g.id) as any[])]) {
      const gio = v.due_date && (conn.prepare(`SELECT gio FROM viec_han_gio WHERE loai = 'van_hanh' AND ref_id = ? AND ngay = ?`).get(v.id, String(v.due_date).slice(0, 10)) as any)?.gio;
      const id = Number(conn.prepare(`INSERT INTO khung_lap_viec (khung_id, chinh, title, note, assignee_user_id, assignee_name, han_so, han_dv, han_gio, class_id)
          VALUES (?1, ?2, ?3, ?4, ?5, ?6, MAX(0, julianday(substr(?7, 1, 10)) - julianday(?8)), CASE WHEN ?7 IS NOT NULL THEN 'ngay' END, ?9, ?10)`)
        .run(khung, v === g ? 1 : 0, v.title, v.note, v.assignee_user_id, v.assignee_name, v.due_date ?? null, ky, gio || null, v.class_id).lastInsertRowid);
      conn.prepare(`INSERT INTO khung_lap_nguoi (viec_id, user_id, nguon) SELECT ?, user_id, nguon FROM viec_theo_doi WHERE loai = 'van_hanh' AND ref_id = ? AND nguon != 'qua_han'`).run(id, v.id);
      conn.prepare(`INSERT INTO khung_lap_hv (viec_id, student_id) SELECT ?, student_id FROM task_students WHERE task_id = ? AND case_id IS NULL`).run(id, v.id);
      conn.prepare(`INSERT INTO attachments (owner_type, owner_id, kind, url, display_name, mime_type, size_bytes, uploaded_by, created_at, khoi)
          SELECT 'khung_viec', ?1, kind, url, display_name, mime_type, size_bytes, uploaded_by, created_at, khoi FROM attachments a WHERE a.owner_id = ?2 AND ${TEP_MO_TA_VH('a.owner_id')}`).run(id, v.id);
    }
    conn.prepare('UPDATE tasks SET khung_id = ?1 WHERE id = ?2 OR lap_goc_id = ?2').run(khung, g.id);
  }
  return goc.length;
}
