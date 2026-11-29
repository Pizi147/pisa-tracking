/**
 * KET-PET-4KN (chủ SP 29/11, plan.md mục 4 "(7) KET/PET") — KET, PET mặc định lại BỐN môn L · S · R · W ghi điểm riêng (thay MON-CT-1311 phần mặc định L+S, R+W).
 * MỘT lần (khoá `demo_config` `pr_ket_pet_4kn_at`): chương trình còn đúng bộ L+S, R+W → bộ mặc định qua CHÍNH đường Quản trị đổi môn (`apDoiMon`),
 * kèm `lichTayDoiTheo`: lượt chỉ có lịch tay (chưa điểm) cũng đổi — dòng L / S chép tuần của L+S, R / W chép của R+W. Lượt đã có điểm giữ bộ cũ
 * (`bo_mon`, không xoá điểm — chủ SP cho xoá nhưng bản chép 29/11 có 0 điểm). Quản trị đã sửa khác → không đụng. Nhật ký nguồn "migrate prKetPet4Kn".
 */
import { tx } from '../db.ts';
import { voiNguon, writeAudit } from '../platform/audit.ts';
import { apDoiMon } from '../platform/doiMonCt.ts';
import { demoToday } from '../demoConfig.ts';
import { nowIso } from '../util.ts';
import { CHUONG_TRINH_LIEN_TUC_CO_SAN } from '../../../shared/domain/index.ts';

export const KHOA_PR_KET_PET_4KN = 'pr_ket_pet_4kn_at';
export const NGUON_PR_KET_PET_4KN = 'migrate prKetPet4Kn';
const HAI = ['listening_speaking', 'reading_writing'];

export function migratePrKetPet4Kn(conn: any, applied: string[]) {
  if (!conn.prepare(`SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'ket_qua_huy'`).get()) return;
  if (conn.prepare('SELECT 1 FROM demo_config WHERE key = ?').get(KHOA_PR_KET_PET_4KN)) return;
  tx(() => {
    for (const c of CHUONG_TRINH_LIEN_TUC_CO_SAN) {
      const cu = (conn.prepare('SELECT skill FROM programme_skills WHERE programme_code = ? ORDER BY seq, skill').all(c.code) as any[]).map((r) => r.skill as string);
      if (cu.length !== HAI.length || HAI.some((k) => !cu.includes(k))) continue;
      const kq = voiNguon(NGUON_PR_KET_PET_4KN, () => {
        const r = apDoiMon(conn, { userId: null } as any, c.code, c.skills, demoToday(), { lichTayDoiTheo: true });
        writeAudit({ actorUserId: null, action: 'programme_updated', entityType: 'programmes', entityLabel: c.code, before: { mon: cu }, after: { mon: c.skills } });
        return r;
      });
      if (kq) applied.push(`KET-PET-4KN: ${c.code} — môn L+S, R+W → L · S · R · W; ${kq.lopDangChay} lớp đang học · ${kq.luotDoi} bài Test chưa có điểm đổi môn · ${kq.luotGiu} bài đã có điểm giữ bộ cũ · ${kq.lopChonLaiGv} lớp cần chọn lại GV.`);
    }
    conn.prepare('INSERT INTO demo_config (key, value, updated_at) VALUES (?,?,?)').run(KHOA_PR_KET_PET_4KN, nowIso(), nowIso());
  });
}
