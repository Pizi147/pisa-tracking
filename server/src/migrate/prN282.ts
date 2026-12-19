/**
 * N282 (chủ SP 19/12): phần Meeting (Xếp lịch họp · Kết quả meeting) sinh từ lần xử lý vi phạm có Meeting — `meeting_phan.phoi_hop_id` bỏ NOT NULL, thêm
 * `xu_ly_id` (lần xử lý, discipline_measures) + `student_id` (HV — đọc / xoá theo em cho cả hai nguồn). SQLite không bỏ NOT NULL tại chỗ → dựng lại bảng, giữ mọi
 * dòng + id; view `v_sos_cha_dem` + trigger `TRIGGER_SOS_CHA` gỡ trước, tạo lại sau. Cùng định nghĩa trong `schema.sql`. Đã có `xu_ly_id` → không làm gì.
 * Không bảng nào trỏ khoá ngoài vào `meeting_phan`. Lần xử lý có Meeting đã xong trước PR: KHÔNG sinh bù (chủ SP).
 */
import { TRIGGER_SOS_CHA, VIEW_SOS_CHA_DEM } from '../yThuc/sosCha.ts';

export const CHI_MUC_MEETING_PHAN = [
  'CREATE UNIQUE INDEX IF NOT EXISTS uq_meeting_phan ON meeting_phan(phoi_hop_id, phan)',
  'CREATE UNIQUE INDEX IF NOT EXISTS uq_meeting_xu_ly ON meeting_phan(xu_ly_id, phan) WHERE xu_ly_id IS NOT NULL',
  "CREATE INDEX IF NOT EXISTS idx_meeting_phan_mo ON meeting_phan(branch_id) WHERE trang_thai = 'mo'",
  'CREATE INDEX IF NOT EXISTS idx_meeting_phan_giao ON meeting_phan(phu_trach_id) WHERE phu_trach_id IS NOT NULL',
  "CREATE INDEX IF NOT EXISTS idx_meeting_phan_luat ON meeting_phan(nguoi_luat) WHERE trang_thai = 'mo' AND nguoi_luat IS NOT NULL",
  'CREATE INDEX IF NOT EXISTS idx_meeting_phan_xong_boi ON meeting_phan(xong_boi)',
  'CREATE INDEX IF NOT EXISTS idx_meeting_phan_hv ON meeting_phan(student_id)',
];

export function migratePrN282(conn: any, applied: string[]): void {
  const cot = (conn.prepare('PRAGMA table_info(meeting_phan)').all() as { name: string }[]).map((c) => c.name);
  if (!cot.length || cot.includes('xu_ly_id')) return;
  const co = (ten: string) => !!conn.prepare('SELECT 1 FROM sqlite_master WHERE name = ?').get(ten);
  const coView = co('v_sos_cha_dem');
  const trg = Object.keys(TRIGGER_SOS_CHA).filter(co);
  conn.exec('DROP VIEW IF EXISTS v_sos_cha_dem');
  for (const t of trg) conn.exec(`DROP TRIGGER IF EXISTS ${t}`);
  conn.exec(`CREATE TABLE meeting_phan_moi (
  id INTEGER PRIMARY KEY,
  phoi_hop_id INTEGER REFERENCES sos_coordination_actions(id),
  phan TEXT NOT NULL,
  branch_id INTEGER,
  trang_thai TEXT NOT NULL DEFAULT 'mo',
  ngay_gio TEXT,
  ket_qua TEXT,
  xong_boi INTEGER REFERENCES users(id), xong_luc TEXT, nhap_ho_boi INTEGER REFERENCES users(id),
  han_chon TEXT,
  phu_trach_id INTEGER REFERENCES users(id), giao_boi INTEGER REFERENCES users(id), giao_luc TEXT,
  tao_luc TEXT NOT NULL,
  nguoi_luat INTEGER REFERENCES users(id),
  xu_ly_id INTEGER,
  student_id INTEGER
)`);
  const chep = 'id, phoi_hop_id, phan, branch_id, trang_thai, ngay_gio, ket_qua, xong_boi, xong_luc, nhap_ho_boi, han_chon, phu_trach_id, giao_boi, giao_luc, tao_luc, nguoi_luat';
  const n = (conn.prepare('SELECT COUNT(*) AS n FROM meeting_phan').get() as { n: number }).n;
  conn.exec(`INSERT INTO meeting_phan_moi (${chep}, student_id) SELECT ${chep.split(', ').map((c) => `mp.${c}`).join(', ')}, x.student_id
    FROM meeting_phan mp LEFT JOIN sos_coordination_actions x ON x.id = mp.phoi_hop_id`);
  conn.exec('DROP TABLE meeting_phan');
  conn.exec('ALTER TABLE meeting_phan_moi RENAME TO meeting_phan');
  for (const sql of CHI_MUC_MEETING_PHAN) conn.exec(sql);
  if (coView) conn.exec(VIEW_SOS_CHA_DEM);
  for (const t of trg) conn.exec(TRIGGER_SOS_CHA[t]);
  applied.push(`N282: meeting_phan — thêm xu_ly_id + student_id, phoi_hop_id trống được (dựng lại bảng, giữ ${n} dòng).`);
}
