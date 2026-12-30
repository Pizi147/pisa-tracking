/**
 * Đợt 63d (N167: "Bỏ = Dừng hẳn cả tuyến + Mở lại, lệnh còn"): việc chính Chuyển lớp / Đổi GV dừng tay → mọi bước chưa xong của tuyến dừng theo; quyết định chuyển lớp, lịch đổi GV
 * chạy như thường. Dòng vừa đổi chụp vào `ghi_dao` (30 ngày): Hoàn tác, Mở lại trả đúng các dòng đó. Mọi hàm chạy TRONG tx của `updateMgmtTask`, sau khi việc chính đã đổi.
 */
import { DS_JSON, db } from '../db.ts';
import { LENH_BI_THAY_SQL, LENH_TRUOC_QUAY_LAI_SQL, PHIEU_BAN_GIAO_MO_SQL } from '../../../shared/domain/index.ts';
import type { Principal } from '../permissions.ts';
import { GhiDao, chupKhac, luuGhiDao, timGhiDao, type DongChup } from '../platform/ghiDao.ts';
import { LO_LENH_SQL } from '../worklist/hieuLuc.ts';
import { dungViecChinh, type DongChinh } from '../worklist/tuyenChinh.ts';
import { DAU_ADMIN, DAU_GVCN } from '../worklist/tuyenLe.ts';
import { demoToday } from '../demoConfig.ts';
import { writeAudit } from '../platform/audit.ts';
import { conflict, nowIso } from '../util.ts';
import { apBoMon, docLenhPhieu, viecBanGiao } from './banGiao.ts';
import { huyViecTheoDoi } from './banGiaoGv.ts';
import { huyNhieuLenh, khoiPhucLenh, quyenLenh } from './lenhChuyen.ts';
import { CON_DONG, ROI, dongBoLienPhongLenh, dongBoNhanTinDoi, tachBaoPh } from './lienPhongBan.ts';

type Khung = { id: number; tuyen_loai: string; tuyen_khoa: number };
const LOAI = 'dung_tuyen', J = (x: unknown) => JSON.stringify(x), DS = `(${DS_JSON})`;
const doiCua = (v: number) => (db().prepare('SELECT doi_id AS id FROM viec_nhan_tin_dong WHERE viec_id = ? AND doi_id IS NOT NULL').all(v) as { id: number }[]).map((r) => r.id);

/** Dừng mọi bước chưa xong của các quyết định `ls` (Về lộ trình cũ gọi thẳng, N558). */
export function dungChuyenLop(p: Principal, ls: readonly number[]): void {
  const conn = db(), ds = J(ls), luc = nowIso();
  /* Bàn giao: như xoá việc Bàn giao (`xoaBanGiao`) — phiếu đã xác nhận giữ, môn GVBM còn nợ của phiếu đó bỏ theo đường "bỏ môn". */
  conn.prepare(`UPDATE lenh_chuyen_lop SET han_gvcn = NULL WHERE id IN ${DS} AND ${PHIEU_BAN_GIAO_MO_SQL('lenh_chuyen_lop')}`).run(ds);
  const xn = conn.prepare(`SELECT id, lop_nguon_id AS lop FROM lenh_chuyen_lop WHERE id IN ${DS} AND xac_nhan_luc IS NOT NULL`).all(ds) as { id: number; lop: number }[];
  if (xn.length) for (const v of viecBanGiao(null, null, xn[0].lop)) if (v.loai === 'gvbm') {
    for (const [id] of v.lenhEm) if (xn.some((l) => l.id === id)) for (const m of v.mon.split(',')) apBoMon(p, docLenhPhieu(id), m, true, luc);
  }
  /* Trao đổi với PH: việc gộp Kết quả Final chỉ bỏ phần chuyển lớp; "Báo lại · Huỷ chuyển lớp" không thuộc tuyến này. */
  const bp = conn.prepare(`SELECT id, phoi_hop_id AS ph FROM viec_bao_ph WHERE lenh_chuyen_id IN ${DS} AND trang_thai = 'mo' AND lenh_mau != 'huy'`).all(ds) as { id: number; ph: number | null }[];
  tachBaoPh(bp.filter((v) => v.ph).map((v) => v.id));
  conn.prepare(`UPDATE viec_bao_ph SET trang_thai = 'bo', bo_ly_do = 'system_dung_tuyen', bo_boi = ?, bo_luc = ? WHERE id IN ${DS}`).run(p.userId, luc, J(bp.filter((v) => !v.ph).map((v) => v.id)));
  /* Nhận thông tin: hết HV thì đóng (dòng giữ để tuyến còn bước "Đã bỏ"); còn HV của lần chuyển khác thì chỉ rời bảng. */
  const nt = (conn.prepare(`SELECT DISTINCT v.id, EXISTS (SELECT 1 FROM viec_nhan_tin_dong k WHERE k.viec_id = v.id AND ${CON_DONG('k')} AND k.lenh_id NOT IN ${DS}) AS con
      FROM viec_nhan_tin v JOIN viec_nhan_tin_dong d ON d.viec_id = v.id WHERE v.trang_thai = 'mo' AND ${CON_DONG('d')} AND d.lenh_id IN ${DS}`).all(ds, ds) as { id: number; con: number }[]);
  if (!nt.length) return;
  conn.prepare(`UPDATE viec_nhan_tin_dong SET mau = json_extract(j.value, '$[1]') FROM json_each(?) j WHERE viec_id = json_extract(j.value, '$[0]') AND ${CON_DONG('viec_nhan_tin_dong')} AND lenh_id IN ${DS}`)
    .run(J(nt.map((v) => [v.id, v.con ? ROI : 'tat'])), ds);
  conn.prepare(`UPDATE viec_nhan_tin SET trang_thai = 'bo', bo_ly_do = 'dung_tuyen', bo_luc = ? WHERE id IN ${DS}`).run(luc, J(nt.filter((v) => !v.con).map((v) => v.id)));
}

/** Dừng mọi bước chưa xong của tuyến. Việc chính loại khác: không làm gì. */
export function dungTuyen(p: Principal, t: Khung): void {
  const conn = db();
  const sua = (bang: string, dk: string, x: readonly number[]): DongChup => ({ bang, dk: `${dk} IN ${DS}`, args: [J(x)], k: 'sua' });
  let ds: DongChup[], fn: () => void;
  if (t.tuyen_loai === 'chuyen_lop') {
    const ls = (conn.prepare(`SELECT id FROM lenh_chuyen_lop WHERE id IN ${LO_LENH_SQL('?')} AND trang_thai != 'huy'`).all(t.tuyen_khoa) as { id: number }[]).map((r) => r.id);
    ds = [sua('lenh_chuyen_lop', 'id', ls), sua('viec_bao_ph', 'lenh_chuyen_id', ls), sua('viec_nhan_tin_dong', 'lenh_id', ls),
      { ...sua('viec_nhan_tin', 'id', ls), dk: `id IN (SELECT viec_id FROM viec_nhan_tin_dong WHERE lenh_id IN ${DS})` }];
    fn = () => dungChuyenLop(p, ls);
  } else if (t.tuyen_loai === 'doi_gv') {
    const doi = doiCua(t.tuyen_khoa);
    ds = [sua('viec_nhan_tin', 'id', [t.tuyen_khoa]), sua('ban_giao_gv_mon', 'doi_id', doi), { ...sua('ban_giao_gv', 'id', doi), dk: `id IN (SELECT ban_giao_id FROM ban_giao_gv_mon WHERE doi_id IN ${DS})` }];
    fn = () => {
      huyViecTheoDoi(doi, new GhiDao(conn));
      conn.prepare(`UPDATE viec_nhan_tin SET trang_thai = 'bo', bo_ly_do = 'dung_tuyen', bo_luc = ? WHERE id = ? AND trang_thai = 'mo'`).run(nowIso(), t.tuyen_khoa);
    };
  } else return;
  const { g } = chupKhac(conn, ds, fn);
  if (!g.rong) luuGhiDao(conn, { loai: LOAI, bang: 'tasks', id: t.id, nguoi: p.userId, ghi: g });
}

/** N560 ⑩: quyết định của lần chuyển này còn huỷ được khi dừng việc chính: chưa tới tuần, người này huỷ được (cùng luật `huyLenh`). */
export const lenhHuyDuoc = (p: Principal, t: Khung): number[] => (t.tuyen_loai !== 'chuyen_lop' ? []
  : (db().prepare(`SELECT * FROM lenh_chuyen_lop WHERE id IN ${LO_LENH_SQL('?')} AND trang_thai = 'cho' AND tuan_bat_dau > ? ORDER BY id`).all(t.tuyen_khoa, demoToday()) as any[])
    .filter((l) => quyenLenh(p, l)).map((l) => l.id as number));

const HUY = 'mgmt_task.dung_huy_chuyen', TRA = 'mgmt_task.mo_lai_chuyen';
/** Quyết định đã huỷ (`HUY`) / trả lại (`TRA`) cùng LẦN ĐỔI TIẾN ĐỘ CUỐI của việc chính; gọi trước khi đổi tiến độ. */
const lenhLanCuoi = (id: number, action: string): number[] => {
  const r = db().prepare(`SELECT after_json AS x FROM audit_logs WHERE entity_type = 'task' AND entity_id = ?1 AND action = ?2
      AND created_at >= (SELECT created_at FROM task_history WHERE task_id = ?1 AND field = 'progress' ORDER BY id DESC LIMIT 1) ORDER BY id DESC LIMIT 1`).get(id, action) as { x: string } | undefined;
  return r ? JSON.parse(r.x).lenh : [];
};
export const lenhDaHuyCung = (id: number): number[] => lenhLanCuoi(id, HUY);
export const lenhDaTraCung = (id: number): number[] => lenhLanCuoi(id, TRA);

/** Huỷ quyết định bằng đúng đường Huỷ nhiều quyết định, sau `dungTuyen` (các bước đã chụp, đã dừng): người ra quyết định đã có tin huỷ thì không thêm tin dừng (`tinDung`). Một quyết định không huỷ được → cả lần dừng không lưu. */
export function huyChuyenCung(p: Principal, t: Khung, ids: number[], lyDo: string | null, tinDung: string): void {
  if (!ids.length) return;
  /* N569: ai vừa có tin "Dừng hẳn" của việc chính hay việc con thì không thêm "Đã huỷ". */
  const daCo = (db().prepare(`SELECT user_id AS u FROM notifications WHERE dedup_key = ?1 UNION SELECT n.user_id FROM tasks c CROSS JOIN notifications n ON n.dedup_key >= 'gv:van_hanh:' || c.id || ':dung:' AND n.dedup_key < 'gv:van_hanh:' || c.id || ':dung;'
      WHERE c.parent_task_id = ?2`).all(tinDung, t.id) as { u: number }[]).map((x) => x.u);
  const r = huyNhieuLenh(p, ids, lyDo, ids.length, daCo);
  if (r.failed.length) throw conflict(r.failed[0].message);
  db().prepare(`DELETE FROM notifications WHERE dedup_key = ? AND EXISTS (SELECT 1 FROM notifications n JOIN json_each(?) j ON n.dedup_key GLOB 'lenh_doi:' || j.value || ':*' WHERE n.user_id = notifications.user_id AND n.id > notifications.id)`)
    .run(tinDung, J(ids));
  writeAudit({ actorUserId: p.userId, action: HUY, entityType: 'task', entityId: t.id, after: { lenh: ids } });
}
/** Trả lại các quyết định đã huỷ cùng lần dừng, bằng đường Khôi phục, sau `moLaiTuyen` (các bước đã mở lại nên không sinh việc mới). Hoàn tác (`nhanh`): một quyết định không trả được thì không đổi gì. Mở lại: bỏ qua quyết định đã tới tuần hoặc không còn hợp lệ. */
export function traChuyenCung(p: Principal, t: Khung, ids: number[], nhanh: boolean): void {
  const ds = nhanh ? [] : db().prepare(`SELECT * FROM lenh_chuyen_lop WHERE id IN ${DS} AND trang_thai = 'huy' AND tuan_bat_dau > ? ORDER BY id`).all(J(ids), demoToday()) as any[];
  /* Không trả được quyết định nào (Head chốt, CX mở lại): lần chuyển còn HV khác thì mở phần của họ; không còn ai thì để `khoiPhucLenh` báo "nhờ Head", không báo xong suông. */
  const boQua = ds.length > 0 && !ds.some((l) => quyenLenh(p, l)) && !!db().prepare(`SELECT 1 FROM lenh_chuyen_lop WHERE id IN ${LO_LENH_SQL('?')} AND trang_thai != 'huy' LIMIT 1`).get(t.tuyen_khoa);
  const can = nhanh ? ids : boQua ? [] : ds.map((l) => l.id as number);
  if (boQua) dongBoLienPhongLenh(ds.map((l) => l.id), p.userId, { hoanTac: true });
  if (!can.length) return;
  const r = khoiPhucLenh(p, can, can.length);
  if (nhanh && r.failed.length) throw conflict(r.failed[0].message);
  dongBoLienPhongLenh(r.failed.map((f) => f.id), p.userId, { hoanTac: true });   // không trả được thì việc của HV đó đóng lại
  if (r.ok.length) writeAudit({ actorUserId: p.userId, action: TRA, entityType: 'task', entityId: t.id, after: { lenh: r.ok } });
}

/**
 * Hoàn tác / Mở lại: trả từng dòng lần dừng đã đổi, CHỈ các ô nó đổi và chỉ khi các ô đó còn nguyên (đã có người sửa tiếp thì giữ). Quyết định, lịch đổi GV đã huỷ và HV đã nghỉ sau khi dừng
 * thì việc của họ không trở lại.
 */
export function moLaiTuyen(p: Principal, t: Khung, /** Quyết định huỷ cùng lần dừng, sắp được trả lại. */ seTra: readonly number[] = []): void {
  const conn = db(), g = timGhiDao(conn, LOAI, 'tasks', t.id);
  /* N559, N569: việc GVCN lớp mới, việc Admin khép cùng việc chính vừa mở lại; quyết định của mọi HV ở đó đã huỷ trong lúc dừng thì dừng tiếp. */
  if (t.tuyen_loai === 'chuyen_lop') dungViecChinh(conn.prepare(`SELECT v.id, v.title, v.progress FROM tasks v WHERE v.parent_task_id = ? AND (v.title LIKE '${DAU_GVCN}%' OR v.title LIKE '${DAU_ADMIN}%') AND v.progress NOT IN ('done', 'stopped')
      AND NOT EXISTS (SELECT 1 FROM task_students s JOIN lenh_chuyen_lop l ON l.student_id = s.student_id WHERE s.task_id = v.id AND l.id IN ${LO_LENH_SQL('?')} AND (l.trang_thai != 'huy' OR l.id IN ${DS} AND l.tuan_bat_dau > ?))`).all(t.id, t.tuyen_khoa, J(seTra), demoToday()) as DongChinh[], 'Quyết định chuyển lớp đã huỷ', null);
  if (!g) return;
  const muc = JSON.parse(g.du_lieu) as { bang: string; truoc: Record<string, unknown>[]; sau: Record<string, unknown>[] }[];
  const dong = (bang: string) => muc.find((m) => m.bang === bang)?.truoc ?? [];
  const lenhCua = (bang: string, d: Record<string, unknown>) => (bang === 'lenh_chuyen_lop' ? d.id : bang === 'viec_bao_ph' ? d.lenh_chuyen_id : d.lenh_id) as number | null | undefined;
  const lenh = [...new Set(muc.flatMap((m) => m.truoc.map((d) => lenhCua(m.bang, d))).filter((x): x is number => x != null))];
  const con = new Set((conn.prepare(`SELECT l.id FROM lenh_chuyen_lop l JOIN students s ON s.id = l.student_id
      WHERE l.id IN ${DS} AND (l.trang_thai != 'huy' OR l.id IN ${DS} AND l.tuan_bat_dau > ?) AND s.status = 'active' AND NOT ${LENH_BI_THAY_SQL('l')} AND NOT ${LENH_TRUOC_QUAY_LAI_SQL('l')}`).all(J(lenh), J(seTra), demoToday()) as { id: number }[]).map((r) => r.id));
  const mat = (bang: string, d: Record<string, unknown>) => { const l = lenhCua(bang, d); return l != null && !con.has(l); };
  const dongNt = dong('viec_nhan_tin_dong'), hetNt = (id: unknown) => { const x = dongNt.filter((d) => d.viec_id === id); return x.length > 0 && x.every((d) => mat('viec_nhan_tin_dong', d)); };
  for (const m of muc) for (const [i, d] of m.truoc.entries()) {
    if (m.bang === 'viec_nhan_tin' ? hetNt(d.id) : mat(m.bang, d) && m.bang !== 'viec_nhan_tin_dong') continue;
    const sau = m.sau[i], cot = Object.keys(d).filter((c) => d[c] !== sau[c]);
    /* HV không trở lại mà việc Nhận thông tin mở lại vì HV khác: HV đó rời bảng. */
    const ve = mat(m.bang, d) ? { mau: ROI } as Record<string, unknown> : d;
    if (cot.length) conn.prepare(`UPDATE ${m.bang} SET ${cot.map((c) => `${c} = ?`).join(', ')} WHERE rowid = ? AND ${cot.map((c) => `${c} IS ?`).join(' AND ')}`)
      .run(...cot.map((c) => ve[c]), d.__r, ...cot.map((c) => sau[c]));
  }
  conn.prepare('UPDATE ghi_dao SET dao_luc = ?, dao_boi = ? WHERE id = ?').run(nowIso(), p.userId, g.id);
  if (t.tuyen_loai !== 'doi_gv') return;
  const huy = (conn.prepare(`SELECT id FROM doi_phan_cong WHERE id IN ${DS} AND trang_thai = 'huy'`).all(J(doiCua(t.tuyen_khoa))) as { id: number }[]).map((r) => r.id);
  huyViecTheoDoi(huy, new GhiDao(conn));
  dongBoNhanTinDoi(huy, p.userId, { hoanTac: true });
}
