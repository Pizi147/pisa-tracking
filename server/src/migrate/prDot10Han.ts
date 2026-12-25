/**
 * ĐỢT 10 (N325, chủ SP 22/12) — MỘT lần (khoá `demo_config` `pr_dot10_ngay_ap_dung` = NGÀY ÁP DỤNG): thêm MỘT bản Hạn mặc định với bảy số mới, hiệu lực
 * 00:00 giờ VN NGÀY HÔM SAU ngày lên bản ⇒ mọi việc sinh tới hết ngày lên bản giữ hạn cũ (`hanTai` tra theo ngày sinh). Không sửa dòng việc nào.
 * Chỉ đổi ô còn đúng số gốc — ô Quản trị đã tự sửa giữ số của Quản trị. Quản trị thấy bản này trong lịch sử, Khôi phục được.
 * Khoá `tu_duyet_tu` (N334, cùng ngày): thẻ duyệt gửi từ ngày này quá hạn thì làm theo người gửi; không có khoá = không tự duyệt thẻ nào.
 */
import { HAN_MAC_DINH_GOC, addDaysIso, nhanTruongHan, type MaHan } from '../../../shared/domain/index.ts';
import { demoToday } from '../demoConfig.ts';
import { writeAudit } from '../platform/audit.ts';
import { dsBanHan, xoaNhoHan } from '../platform/cauHinh.ts';
import { nowIso } from '../util.ts';

export const KHOA_PR_DOT10 = 'pr_dot10_ngay_ap_dung';
export const KHOA_TU_DUYET = 'tu_duyet_tu';

const SO_MOI: readonly (readonly [MaHan, string, number])[] = [
  ['xu_ly_vi_pham', 'ngay', 3], ['bao_ph_vi_pham', 'ngay', 3], ['ql_duyet_pa', 'ngay', 3], ['xep_lich_vi_pham', 'ngay', 3], ['sos_chinh', 'ngay', 7], ['ghi_kq_pa', 'thu', 5],
];

/** Thêm bản hạn bảy số mới trên `cu` + hai khoá. Chỉ dùng `conn`: `initBanChinh` gọi với DB mới (áp ngay từ ngày khởi tạo), migrate gọi với DB đang chạy. */
export function themHanDot10(conn: any, cu: unknown, taoLuc: string, apDung: string) {
  const moi = JSON.parse(JSON.stringify(cu)) as Record<string, Record<string, number>>;
  const doi = SO_MOI.filter(([ma, truong]) => moi[ma][truong] === (HAN_MAC_DINH_GOC[ma] as Record<string, number>)[truong])
    .map(([ma, truong, sau]) => { const truoc = moi[ma][truong]; moi[ma][truong] = sau; return { ma, truong, truoc, sau }; });
  const id = Math.max(Number((conn.prepare('SELECT MAX(id) AS m FROM cau_hinh_phien_ban').get() as any)?.m ?? 0), 1) + 1;
  if (doi.length) conn.prepare('INSERT INTO cau_hinh_phien_ban (id, loai, du_lieu, thay_doi, khoi_phuc_tu, nguoi_id, tao_luc) VALUES (?,?,?,?,?,?,?)')
    .run(id, 'han_mac_dinh', JSON.stringify(moi), JSON.stringify(doi), null, null, taoLuc);
  for (const khoa of [KHOA_PR_DOT10, KHOA_TU_DUYET]) conn.prepare('INSERT OR IGNORE INTO demo_config (key, value, updated_at) VALUES (?,?,?)').run(khoa, apDung, nowIso());
  return { id, doi, moi };
}

export function migratePrDot10Han(conn: any, applied: string[]): void {
  for (const bang of ['demo_config', 'cau_hinh_phien_ban']) if (!conn.prepare(`SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = ?`).get(bang)) return;
  if (conn.prepare('SELECT 1 FROM demo_config WHERE key = ?').get(KHOA_PR_DOT10)) return;
  const homNay = demoToday();
  const apDung = addDaysIso(homNay, 1);
  xoaNhoHan();
  const { id, doi } = themHanDot10(conn, dsBanHan().at(-1)!.v, `${homNay}T17:00:00.000Z`, apDung);
  if (doi.length) {
    writeAudit({ actorUserId: null, action: 'cau_hinh.han_mac_dinh.sua', entityType: 'cau_hinh.han_mac_dinh', entityId: id, entityLabel: 'hạn mặc định',
      before: Object.fromEntries(doi.map((x) => [nhanTruongHan(x.ma, x.truong), x.truoc])), after: Object.fromEntries(doi.map((x) => [nhanTruongHan(x.ma, x.truong), x.sau])) });
    applied.push(`Đợt 10: Hạn mặc định bản ${id}, áp việc sinh từ ${apDung} (${doi.map((x) => `${nhanTruongHan(x.ma, x.truong)} ${x.truoc} → ${x.sau}`).join(' · ')}).`);
  }
  xoaNhoHan();
}
