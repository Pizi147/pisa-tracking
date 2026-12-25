/**
 * ĐỢT 33b (N469, chủ SP 25/12) — MỘT lần (khoá `demo_config` `pr_dot33b_ngay_ap_dung` = NGÀY ÁP DỤNG): thêm MỘT bản Hạn mặc định, Kết quả PA 2 → 4 tuần một
 * lần, hiệu lực 00:00 giờ VN NGÀY HÔM SAU ngày lên bản ⇒ PA bắt đầu tới hết ngày lên bản giữ kỳ 2 tuần tới hết PA (`hanTai` tra theo ngày bắt đầu).
 * Không sửa dòng PA nào. Ô Quản trị đã tự đổi khỏi 2 thì giữ số của Quản trị. Bản này nằm trong lịch sử Hạn mặc định, Khôi phục được.
 */
import { addDaysIso, nhanTruongHan } from '../../../shared/domain/index.ts';
import { demoToday } from '../demoConfig.ts';
import { writeAudit } from '../platform/audit.ts';
import { dsBanHan, xoaNhoHan } from '../platform/cauHinh.ts';
import { nowIso } from '../util.ts';

export const KHOA_PR_DOT33B = 'pr_dot33b_ngay_ap_dung';
/** Công việc · Ghi kết quả PA mở theo mốc PA (`cauPaGhiKetQua` nhánh `quaMoc`) — cùng câu trong schema.sql. */
const CHI_MUC_GHI_MOC = "CREATE INDEX IF NOT EXISTS idx_iv_ghi_moc ON case_interventions(followup_due) WHERE status IN ('planned', 'started') AND action_due IS NOT NULL";

/** Thêm bản hạn 4 tuần trên `cu` + khoá. Chỉ dùng `conn` như `themHanDot10`: DB mới áp ngay từ ngày khởi tạo, DB đang chạy áp từ hôm sau. */
export function themHanDot33b(conn: any, cu: any, taoLuc: string, apDung: string) {
  const doi = cu.ghi_kq_pa.kyTuan === 2 ? [{ ma: 'ghi_kq_pa' as const, truong: 'kyTuan', truoc: 2, sau: 4 }] : [];
  const id = Math.max(Number((conn.prepare('SELECT MAX(id) AS m FROM cau_hinh_phien_ban').get() as any)?.m ?? 0), 1) + 1;
  if (doi.length) conn.prepare('INSERT INTO cau_hinh_phien_ban (id, loai, du_lieu, thay_doi, khoi_phuc_tu, nguoi_id, tao_luc) VALUES (?,?,?,?,?,?,?)')
    .run(id, 'han_mac_dinh', JSON.stringify({ ...cu, ghi_kq_pa: { ...cu.ghi_kq_pa, kyTuan: 4 } }), JSON.stringify(doi), null, null, taoLuc);
  conn.prepare('INSERT OR IGNORE INTO demo_config (key, value, updated_at) VALUES (?,?,?)').run(KHOA_PR_DOT33B, apDung, nowIso());
  return { id, doi };
}

export function migratePrDot33bKqPa(conn: any, applied: string[]): void {
  for (const bang of ['demo_config', 'cau_hinh_phien_ban']) if (!conn.prepare(`SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = ?`).get(bang)) return;
  if (!conn.prepare("SELECT 1 FROM sqlite_master WHERE type = 'index' AND name = 'idx_iv_ghi_moc'").get()) {
    conn.exec(CHI_MUC_GHI_MOC);
    applied.push('Đợt 33b: thêm chỉ mục idx_iv_ghi_moc');
  }
  if (conn.prepare('SELECT 1 FROM demo_config WHERE key = ?').get(KHOA_PR_DOT33B)) return;
  const homNay = demoToday();
  const apDung = addDaysIso(homNay, 1);
  xoaNhoHan();
  const { id, doi } = themHanDot33b(conn, dsBanHan().at(-1)!.v, `${homNay}T17:00:00.000Z`, apDung);
  for (const x of doi) {
    const nhan = nhanTruongHan(x.ma, x.truong);
    writeAudit({ actorUserId: null, action: 'cau_hinh.han_mac_dinh.sua', entityType: 'cau_hinh.han_mac_dinh', entityId: id, entityLabel: 'hạn mặc định', before: { [nhan]: x.truoc }, after: { [nhan]: x.sau } });
    applied.push(`Đợt 33b: Hạn mặc định bản ${id}, ${nhan} ${x.truoc} → ${x.sau}, áp PA bắt đầu từ ${apDung}.`);
  }
  xoaNhoHan();
}
