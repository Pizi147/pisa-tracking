/**
 * N555 (chủ SP 30/12): HV KẾT THÚC HỌC thì mọi hẹn đang chờ (Bước tiếp giữ lớp / sang lớp khác, Quay lại học) bỏ ngay trong cùng giao dịch: việc còn mở dừng, tin chưa đọc gỡ,
 * ai đã biết nhận MỘT tin (người nhận tin Kết thúc học thì tin đó nói luôn). Hoàn tác Kết thúc học: đảo đúng bản chụp; tuần hẹn đã tới thì thôi, chọn lại. Hẹn đặt SAU khi
 * Kết thúc học (N224) không đi qua đây. Mọi hàm chạy TRONG tx của nơi gọi.
 */
import { chayHenNgay, db, tx, DS_JSON } from '../db.ts';
import { HttpError, nowIso } from '../util.ts';
import { demoToday } from '../demoConfig.ts';
import { DUOI_HUY_KT, NHAN_SAU_THI, duongHoSoHocVien, tuanLich, type LuaChonSauThi } from '../../../shared/domain/index.ts';
import { chupKhac, daoLai, luuGhiDao, type BanGhiDao, type DongChup } from '../platform/ghiDao.ts';
import { addJourney, notifyLo, writeAudit } from '../platform/audit.ts';
import { dongDaoChuyenNgay } from '../classes/hoanTacChuyenNgay.ts';
import { dongBoViecHen, dongChupHen, thoiHen, vaoCuaHen, type ViecHen } from '../worklist/viecHen.ts';
import { TIN_TU } from '../worklist/tuyenLe.ts';
import { khoiPhucLenh } from '../classes/lenhChuyen.ts';
import type { Principal } from '../permissions.ts';

type Hang = { id: number; buoc_tiep: string; buoc_tiep_luc: string | null; buoc_tiep_boi: number | null; buoc_tiep_json: string | null; buoc_tiep_hen: string };
/** Ghi trong nhật ký lần Kết thúc học (`henBo`). `chu` = "Lộ trình mới, W3 JAN". */
export type HenBo = { dao: number; tuan: string; chu: string; hang: Hang[]; lenh?: number; ql?: { t: string; j: string } };
type HvHen = { hen_quay_lai_tuan: string | null; hen_quay_lai: string | null };
export type HuyLenhCho = { id: number; huy: () => void };

export const docHenCho = (sid: number) => db().prepare(`SELECT id, buoc_tiep, buoc_tiep_luc, buoc_tiep_boi, buoc_tiep_json, buoc_tiep_hen FROM learning_cycles
  WHERE student_id = ? AND buoc_tiep IN ('lo_trinh_moi', 'hoc_tiep') AND buoc_tiep_hen IS NOT NULL ORDER BY id`).all(sid) as Hang[];
const LOAI = 'ket_thuc.hen', LY_DO = 'HV kết thúc học';
const viecCua = (j: string | null): ViecHen | null => (j ? (JSON.parse(j) as { viecHen?: ViecHen | null }).viecHen ?? null : null);
const TIN_N257 = (id: number): [string, string] => [`hoc_tiep:${id}:`, `hoc_tiep:${id};`];
/** Bảng mà huỷ một quyết định chuyển lớp của HV lớp FT chạm tới. */
const BANG_LENH = new Set(['learning_cycles', 'lenh_chuyen_lop', 'viec_bao_ph', 'viec_theo_doi', 'viec_nhan_tin', 'viec_nhan_tin_dong', 'tasks', 'task_history', 'notifications']);

/** `lenh` = quyết định chuyển lớp đang chờ, `huy` = cách huỷ nó. Không có hẹn → null. Tin huỷ trùng với tin Kết thúc học: `baoLo` gỡ. */
export function boHenKetThuc(p: Pick<Principal, 'userId'>, sid: number, s: HvHen, lenh?: HuyLenhCho): HenBo | null {
  const conn = db(), hang = docHenCho(sid), qlTuan = s.hen_quay_lai_tuan;
  if (!hang.length && !qlTuan && !lenh) return null;
  const luc = nowIso();
  const cuaLenh = lenh && hang.find((h) => (JSON.parse(h.buoc_tiep_json ?? '{}') as { lenhId?: number }).lenhId === lenh.id);
  if (lenh && !cuaLenh) lenh.huy();   // quyết định không đi từ Bước tiếp: Hoàn tác bằng `traLaiLenhDaHuy`
  if (!hang.length && !qlTuan) return null;
  const l = cuaLenh ? conn.prepare('SELECT lop_nguon_id AS n, lop_dich_id AS d FROM lenh_chuyen_lop WHERE id = ?').get(lenh!.id) as { n: number; d: number | null } : null;
  const viec = [...hang.map((h) => viecCua(h.buoc_tiep_json)), qlTuan ? viecCua(s.hen_quay_lai) : null].filter((h): h is ViecHen => !!h && !h.huy);
  const ids = JSON.stringify(hang.map((h) => h.id));
  const ds: DongChup[] = [{ bang: 'learning_cycles', dk: `id IN (${DS_JSON})`, args: [ids], k: 'sua' }, ...(viec.length ? dongChupHen(viec) : []),
    ...hang.filter((h) => h.buoc_tiep === 'hoc_tiep').map((h): DongChup => ({ bang: 'notifications', dk: 'dedup_key >= ? AND dedup_key < ?', args: TIN_N257(h.id), k: 'sua' })),
    { bang: 'notifications', dk: `${TIN_TU} AND dedup_key NOT GLOB 'gv:*:sua:*'`, args: [luc], k: 'them' },
    ...(l ? dongDaoChuyenNgay(sid, [l.n, ...(l.d ? [l.d] : [])]).filter((d) => BANG_LENH.has(d.bang)) : [])];
  const homNay = demoToday(), ten = (conn.prepare('SELECT full_name AS t FROM students WHERE id = ?').get(sid) as { t: string }).t;
  const bao = (us: readonly (number | null)[], loai: string, tuan: string, khoa: string) => notifyLo([...new Set(us)].filter((u): u is number => !!u && u !== p.userId).map((userId) => ({ nhom: 'biet', userId, kind: 'giao_viec',
    title: `Đã huỷ hẹn · ${loai} · ${ten}`, body: `Bắt đầu: ${tuanLich(tuan, homNay)}`, entityType: 'student', entityId: sid, dedupKey: `hen-huy:${khoa}:${luc}${DUOI_HUY_KT}`, duong: duongHoSoHocVien(sid) })));
  const { g } = chupKhac(conn, ds, () => {
    if (cuaLenh) lenh!.huy();   // cũng đưa lộ trình về "Chọn bước tiếp" (`huyCacLenh`)
    for (const h of viec) thoiHen(p, sid, h, LY_DO, false, DUOI_HUY_KT);
    for (const h of hang) {
      const nhanBt = NHAN_SAU_THI[h.buoc_tiep as LuaChonSauThi], daDoc = h.buoc_tiep !== 'hoc_tiep' ? [] : (conn.prepare('SELECT DISTINCT user_id AS u FROM notifications WHERE read_at IS NOT NULL AND dedup_key >= ? AND dedup_key < ?').all(...TIN_N257(h.id)) as { u: number }[]).map((r) => r.u);
      if (h.buoc_tiep === 'hoc_tiep') conn.prepare('DELETE FROM notifications WHERE read_at IS NULL AND dedup_key >= ? AND dedup_key < ?').run(...TIN_N257(h.id));
      if (h === cuaLenh) continue;
      if (!viecCua(h.buoc_tiep_json)) bao([h.buoc_tiep_boi, ...daDoc], nhanBt, h.buoc_tiep_hen, `bt:${h.id}`);
      conn.prepare('UPDATE learning_cycles SET buoc_tiep = NULL, buoc_tiep_luc = NULL, buoc_tiep_boi = NULL, buoc_tiep_json = NULL, buoc_tiep_hen = NULL WHERE id = ?').run(h.id);
      addJourney({ studentId: sid, cycleId: h.id, eventType: 'buoc_tiep', eventDate: homNay, title: `Sau thi: huỷ hẹn ${nhanBt}`, detail: LY_DO, refTable: 'learning_cycles', refId: h.id, createdBy: p.userId || null, dedupKey: `buoc_tiep:${h.id}:${luc}` });
      ghiLog(p, h.id, h, null, 'Kết thúc học');
    }
    if (qlTuan) {
      if (!viecCua(s.hen_quay_lai)) bao([(JSON.parse(s.hen_quay_lai ?? '{}') as { nguoi?: number }).nguoi ?? null], 'Quay lại học', qlTuan, `ql:${sid}`);
      conn.prepare('UPDATE students SET hen_quay_lai_tuan = NULL, hen_quay_lai = NULL WHERE id = ?').run(sid);
      writeAudit({ actorUserId: p.userId || null, action: 'student.hen_quay_lai', entityType: 'student', entityId: sid, before: { henQuayLai: qlTuan }, after: { henQuayLai: null, _nguon: 'Kết thúc học' } });
    }
    chayHenNgay();
  });
  const cho: [string, string][] = [...hang.map((h): [string, string] => [NHAN_SAU_THI[h.buoc_tiep as LuaChonSauThi], h.buoc_tiep_hen]), ...(qlTuan ? [['Quay lại học', qlTuan] as [string, string]] : [])];
  return { dao: luuGhiDao(conn, { loai: LOAI, bang: 'students', id: sid, nguoi: p.userId || null, ghi: g }), tuan: cho.map((x) => x[1]).sort()[0], chu: cho.map(([a, t]) => `${a}, ${tuanLich(t, homNay)}`).join('; '), hang,
    ...(cuaLenh ? { lenh: lenh!.id } : {}), ...(qlTuan ? { ql: { t: qlTuan, j: s.hen_quay_lai! } } : {}) };
}
const ghiLog = (p: Pick<Principal, 'userId'>, id: number, truoc: Hang | null, sau: Hang | null, nguon: string) => writeAudit({ actorUserId: p.userId || null, action: 'cycle.buoc_tiep', entityType: 'learning_cycle', entityId: id,
  before: { buocTiep: truoc?.buoc_tiep ?? null, buocTiepHen: truoc?.buoc_tiep_hen ?? null }, after: { buocTiep: sau?.buoc_tiep ?? null, buocTiepHen: sau?.buoc_tiep_hen ?? null, _nguon: nguon } });

/**
 * Hoàn tác Kết thúc học, sau khi HV đã về trạng thái trước: hẹn, việc, tin trở lại. Trả câu báo khi không trả được. `duocLenh` = người bấm có quyền với quyết định chuyển lớp đó.
 * Đã có thay đổi sau (việc bị sửa…) → hẹn trở lại với việc sinh mới. `undefined` = không giữ quyết định chuyển lớp nào ở đây, nơi gọi xét `traLaiLenhDaHuy`.
 */
export function traHenKetThuc(p: Principal, sid: number, b: HenBo, duocLenh: (id: number) => boolean): string | null | undefined {
  const conn = db(), homNay = demoToday();
  if (b.lenh && !duocLenh(b.lenh)) return undefined;
  const chua = (vi: string) => `Chưa trả lại hẹn ${b.chu} (${vi}), chọn lại bước tiếp.`;
  if (b.tuan <= homNay) return chua('tuần bắt đầu đã qua');
  /* Đã chọn bước tiếp khác sau khi Kết thúc học: giữ lựa chọn mới. */
  if (docHenCho(sid).length || b.hang.some((h) => (conn.prepare('SELECT buoc_tiep FROM learning_cycles WHERE id = ?').get(h.id) as { buoc_tiep: string | null } | undefined)?.buoc_tiep)) return chua('đã chọn bước tiếp khác');
  const g = conn.prepare('SELECT * FROM ghi_dao WHERE id = ? AND loai = ? AND dao_luc IS NULL').get(b.dao, LOAI) as BanGhiDao | undefined;
  const dao = () => { try { return !!g && tx(() => { conn.pragma('defer_foreign_keys = ON'); daoLai(conn, g, p.userId); return true; }); } catch (e) { if (e instanceof HttpError && e.status === 409) return false; throw e; } };
  const nguyen = dao();
  if (!nguyen && b.lenh && khoiPhucLenh(p, [b.lenh]).failed.length) return undefined;
  if (!nguyen) for (const h of b.hang) {
    const v = viecCua(h.buoc_tiep_json);
    const moi = v ? dongBoViecHen(p, sid, null, vaoCuaHen(v), { chu: 'Hoàn tác Kết thúc học', dat: v.dat }) : null;
    conn.prepare('UPDATE learning_cycles SET buoc_tiep = ?, buoc_tiep_luc = ?, buoc_tiep_boi = ?, buoc_tiep_json = CASE WHEN ? IS NULL THEN ? ELSE json_set(?, \'$.viecHen\', json(?)) END, buoc_tiep_hen = ? WHERE id = ?')
      .run(h.buoc_tiep, h.buoc_tiep_luc, h.buoc_tiep_boi, moi ? 1 : null, h.buoc_tiep_json, h.buoc_tiep_json, moi ? JSON.stringify(moi) : null, h.buoc_tiep_hen, h.id);
  }
  for (const h of b.hang) ghiLog(p, h.id, null, h, 'Hoàn tác Kết thúc học');
  if (b.ql && conn.prepare(`UPDATE students SET hen_quay_lai_tuan = ?, hen_quay_lai = ? WHERE id = ? AND status = 'inactive'`).run(b.ql.t, b.ql.j, sid).changes) {
    const v = nguyen ? null : viecCua(b.ql.j);
    if (v) conn.prepare(`UPDATE students SET hen_quay_lai = json_set(hen_quay_lai, '$.viecHen', json(?)) WHERE id = ?`).run(JSON.stringify(dongBoViecHen(p, sid, null, vaoCuaHen(v), { chu: 'Hoàn tác Kết thúc học', dat: v.dat })), sid);
    writeAudit({ actorUserId: p.userId, action: 'student.hen_quay_lai', entityType: 'student', entityId: sid, before: { henQuayLai: null }, after: { henQuayLai: b.ql.t, _nguon: 'Hoàn tác' } });
  }
  return b.lenh ? null : undefined;
}

/** HV đã Kết thúc học SAU lúc đặt hẹn này (hẹn có từ trước N555) → tới tuần bỏ hẹn, không đưa HV về học. Không rõ lúc Kết thúc học (không có nhật ký) → như cũ. */
export const ketThucSau = (sid: number, luc: string): boolean => !!db().prepare(`SELECT 1 FROM audit_logs WHERE entity_type = 'student' AND entity_id = ? AND action = 'student.status' AND created_at > ? AND json_extract(after_json, '$.status') = 'finished' LIMIT 1`).get(sid, luc);
/** Lúc đặt (sửa) hẹn Bước tiếp gần nhất. */
export const lucHenBuocTiep = (cycleId: number, ngay: string | null): string => (db().prepare(`SELECT created_at AS l FROM audit_logs WHERE entity_type = 'learning_cycle' AND entity_id = ? AND action = 'cycle.buoc_tiep' AND json_extract(after_json, '$.buocTiepHen') IS NOT NULL
  ORDER BY id DESC LIMIT 1`).get(cycleId) as { l: string } | undefined)?.l ?? ngay ?? '';
