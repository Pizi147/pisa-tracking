/**
 * N559 (chủ SP 30/12): LỘ TRÌNH MỚI SANG LỚP KHÁC giao việc như Chuyển lớp: GVCN lớp mới có một việc "GVCN nhận thông tin" (kèm lộ trình, Target, kết quả thi, tuần vào, lớp cũ), GV lớp cũ
 * có tin HV đi đâu, làm ngay hôm nay thì TVV cũng có tin. Chuyển lớp thường không qua đây.
 *  · Việc là việc con giao tay của việc chính Chuyển lớp (làm ngay: của việc chính Lộ trình mới, vì quyết định chạy ngay không có tuyến Chuyển lớp).
 *  · Mỗi lần quyết định đổi (ra, sửa, huỷ, khôi phục, làm ngay) hàm này đưa việc về đúng quyết định hiện tại: đúng MỘT việc còn mở, đổi tại chỗ. Tới tuần không gọi tới đây nên việc để nguyên.
 *  · GVCN lớp đến đã có tin "Sắp nhận" / "chuyển vào lớp" nên việc sinh ra không gửi thêm tin; ai chưa có (Head thay GVCN) thì có "Việc mới".
 * Mọi hàm chạy TRONG tx của `dongBoLienPhongLenh`.
 */
import { DS_JSON, db } from '../db.ts';
import { nowIso } from '../util.ts';
import { demoToday } from '../demoConfig.ts';
import { ngayNgan, duongHoSoHocVien, hanNhanTin, tuanLich } from '../../../shared/domain/index.ts';
import { notifyLo } from '../platform/audit.ts';
import { LY_DO_THE } from '../students/dongLuuTru.ts';
import { baoTheoDoi } from '../worklist/giaoViec.ts';
import { docViecChinh, dongBoViecChinh, goTin, moLaiVaoThem, taoViecChinh, type DongChinh } from '../worklist/tuyenChinh.ts';
import { DAU_GVCN, dungConLe, taoConLe, tvvCua } from '../worklist/tuyenLe.ts';
import { phuTrachChinh } from './lienPhongBan.ts';
import { thongTinLoTrinhMoi } from '../loTrinh/buocTiep.ts';

/**
 * Câu SQL: lộ trình vừa thi mà quyết định `l` là bước "Lộ trình mới · lớp khác" của nó, không phải thì NULL. Lúc đang ra quyết định thì lựa chọn chưa ghi `lenhId`: nhận theo hẹn đang chờ,
 * hoặc theo lớp + ngày khi làm ngay. Hẹn giữ lớp, hẹn của HV Lưu trữ có việc riêng (`viecHen`) nên không tính.
 */
export const LTM_SQL = (l: string, /** N613: 'hoc_tiep' = bước "Học tiếp · lớp khác", cùng cách nhận */ chon: 'lo_trinh_moi' | 'hoc_tiep' = 'lo_trinh_moi') => `(SELECT c_.id FROM learning_cycles c_ WHERE c_.student_id = ${l}.student_id AND c_.buoc_tiep = '${chon}' AND c_.buoc_tiep_json ->> '$.vao.lopMoiId' IS NOT NULL
    AND CASE WHEN c_.buoc_tiep_json ->> '$.lenhId' IS NOT NULL THEN c_.buoc_tiep_json ->> '$.lenhId' = ${l}.id
      WHEN c_.buoc_tiep_hen IS NOT NULL THEN ${l}.trang_thai = 'cho' AND c_.buoc_tiep_json ->> '$.viecHen' IS NULL
      ELSE c_.buoc_tiep_json ->> '$.vao.lopMoiId' = ${l}.lop_dich_id AND c_.buoc_tiep_luc = ${l}.tuan_bat_dau END
  ORDER BY c_.seq DESC LIMIT 1)`;
/** Câu SQL: việc này của HV ở quyết định `l`, tính từ khi HV vào lớp nguồn (việc của lần sang lớp nguồn trước đó thì không). */
const VIEC_SQL = (l: string) => `(SELECT t_.id FROM task_students ts_ JOIN tasks t_ ON t_.id = ts_.task_id JOIN tasks v_ ON v_.id = t_.parent_task_id WHERE ts_.student_id = ${l}.student_id AND t_.title LIKE '${DAU_GVCN}%' AND v_.tuyen_loai = 'chuyen_lop'
    AND t_.created_at >= COALESCE((SELECT MAX(e_.created_at) FROM enrollments e_ WHERE e_.student_id = ${l}.student_id AND e_.class_id = ${l}.lop_nguon_id), ''))`;
export const CO_VIEC_GVCN_SQL = (l: string) => `EXISTS ${VIEC_SQL(l)}`;

type Viec = { id: number; title: string; progress: string; u: number | null; lop: number | null; cha: number; note: string | null; han: string | null; may_dung: number; han_tay: number; giao_tay: number; doc: number };
type Lenh = { id: number; sid: number; hv: string; nguon: number; ma_nguon: string; lop: number; ma: string; cn: number | null; tuan: string; ra: number };
const mo = (v: Viec) => v.progress !== 'done' && v.progress !== 'stopped';
const NHAN = /^- ([^:]+): /;
/** Mô tả: dòng cùng nhãn thay tại chỗ, chữ người dùng thêm giữ nguyên. */
function thayDong(note: string | null, dong: readonly string[]): string {
  const nhan = new Set(dong.map((d) => NHAN.exec(d)?.[1])), ds = (note ?? '').split('\n'), la = (d: string) => nhan.has(NHAN.exec(d)?.[1]) && NHAN.test(d), i = ds.findIndex(la), con = ds.filter((d) => !la(d));
  con.splice(i < 0 ? con.length : i, 0, ...dong);
  return con.join('\n');
}

/** Quyết định còn chờ → đầu vào của `dongBoGvcnMoi` (nơi gọi ngoài `dongBoLienPhongLenh`). */
export const docGvcnMoi = (ids: readonly number[]): Parameters<typeof dongBoGvcnMoi>[0] => (!ids.length ? [] : (db().prepare(`SELECT l.id, ${LTM_SQL('l')} AS ltm, l.han_gvcn IS NULL AS tat FROM lenh_chuyen_lop l WHERE l.id IN (${DS_JSON}) AND l.trang_thai = 'cho'`)
  .all(JSON.stringify(ids)) as { id: number; ltm: number | null; tat: number }[]).map((r) => ({ id: r.id, ltm: r.ltm, trang: r.tat ? 'tat' as const : 'sinh' as const, chiLuu: !!r.tat })));
/** `ltm` = `LTM_SQL`, `trang` = trạng thái sinh việc của quyết định (`trangLenh`), `chiLuu` = làm ngay mà không giao việc. */
export function dongBoGvcnMoi(ds: readonly { id: number; ltm: number | null; trang: 'sinh' | 'ngay' | 'huy' | 'tat'; chiLuu: boolean }[], boi: number | null, hoanTac = false): void {
  if (!ds.length) return;
  const conn = db(), homNay = demoToday();
  const dong = conn.prepare(`SELECT l.id, l.student_id AS sid, s.full_name AS hv, l.lop_nguon_id AS nguon, cn.code AS ma_nguon, l.lop_dich_id AS lop, cd.code AS ma, cd.branch_id AS cn, l.tuan_bat_dau AS tuan, l.nguoi_ra_lenh AS ra
      FROM lenh_chuyen_lop l JOIN students s ON s.id = l.student_id JOIN classes cn ON cn.id = l.lop_nguon_id LEFT JOIN classes cd ON cd.id = l.lop_dich_id WHERE l.id IN (${DS_JSON})`);
  const theo = new Map((dong.all(JSON.stringify(ds.map((d) => d.id))) as Lenh[]).map((l) => [l.id, l]));
  for (const d of ds) {
    const l = theo.get(d.id)!;
    if (d.trang === 'ngay' && !d.ltm) continue;
    const tt = d.ltm && d.trang !== 'huy' ? thongTinLoTrinhMoi(d.ltm, l.tuan, { tuLop: l.ma_nguon, daMo: d.trang === 'ngay' }) : null;
    if (tt) baoGvLopCu(l, tt.lt, boi, homNay);
    if (tt && d.trang === 'ngay' && !hoanTac) baoTvv(l, tt.gon, boi, homNay);
    dongBoViec(l, tt && (d.trang === 'sinh' || (d.trang === 'ngay' && !d.chiLuu)) ? tt.dong : null, d.trang === 'ngay', boi, hoanTac, homNay);
  }
}

function dongBoViec(l: Lenh, dong: string[] | null, ngay: boolean, boi: number | null, hoanTac: boolean, homNay: string): void {
  const conn = db();
  const viec = conn.prepare(`SELECT t.id, t.title, t.progress, t.assignee_user_id AS u, t.class_id AS lop, t.parent_task_id AS cha, t.note, t.due_date AS han,
      t.progress = 'stopped' AND (t.stop_reason = '${LY_DO_THE}' OR (SELECT h.reason FROM task_history h WHERE h.task_id = t.id AND h.field = 'progress' ORDER BY h.id DESC LIMIT 1) = 'he_thong') AS may_dung,
      EXISTS (SELECT 1 FROM task_history h WHERE h.task_id = t.id AND h.field = 'due_date' AND h.actor_user_id IS NOT NULL) AS han_tay,
      EXISTS (SELECT 1 FROM task_history h WHERE h.task_id = t.id AND h.field = 'assignee_user_id' AND h.actor_user_id IS NOT NULL) AS giao_tay,
      EXISTS (SELECT 1 FROM notifications n WHERE n.dedup_key >= 'gv:van_hanh:' || t.id || ':giao:' AND n.dedup_key < 'gv:van_hanh:' || t.id || ':giao;' AND n.user_id = t.assignee_user_id AND n.read_at IS NOT NULL) AS doc
    FROM lenh_chuyen_lop l JOIN tasks t ON t.id IN ${VIEC_SQL('l')} WHERE l.id = ? ORDER BY t.id`).all(l.id) as Viec[];
  const dung = (ds: readonly Viec[], chu: string) => {
    if (!ds.length) return;
    dungConLe(ds.map((v) => ({ id: v.id, title: v.title, progress: v.progress }) as DongChinh), chu, boi ?? 0);
    dongBoViecChinh({ task: ds.map((v) => v.id), boi, hoanTac, dungLai: true });
  };
  const dangMo = viec.filter(mo), xongO = (v: Viec) => v.lop === l.lop && !mo(v) && !v.may_dung;   // đã xong, hoặc người dùng đã dừng tay
  if (!dong) return dung(dangMo, 'Quyết định chuyển lớp đã huỷ hoặc đổi');
  if (viec.some(xongO)) return dung(dangMo, `HV sang ${l.ma}`);
  const gv = phuTrachChinh([l.lop]).get(l.lop), c = gv && { ten: DAU_GVCN, u: gv.id, vai: gv.gvcn ? 'GVCN' : 'Head' };
  const mayDung = viec.filter((v) => v.may_dung);
  let v = dangMo.at(-1) ?? mayDung.filter((x) => x.lop === l.lop).at(-1) ?? mayDung.at(-1);
  /* Người đang giữ đã đọc tin "Việc mới" mà HV sang lớp khác: việc đó dừng (họ có tin), lớp mới việc riêng. */
  if (v && mo(v) && v.lop !== l.lop && v.doc) { dung([v], `HV sang ${l.ma}`); v = undefined; }
  if (!c || (c.u === boi && (!v || v.lop !== l.lop))) return dung(dangMo, `HV sang ${l.ma}`);   // người bấm là GVCN lớp mới: không giao việc cho mình
  const khoa = ngay ? (conn.prepare('SELECT id FROM learning_cycles WHERE student_id = ? ORDER BY seq DESC LIMIT 1').get(l.sid) as { id: number }).id : 0;
  const han = ngay ? homNay : hanNhanTin(c.vai, l.tuan, homNay), nguoiGiao = { userId: boi || l.ra }, lop = { id: l.lop, branch_id: l.cn }, moTa = `**${l.hv}**\n${dong.join('\n')}`;
  const khung = ngay ? undefined : khungCua(l.id);
  if (!ngay && !khung) return;
  const cha = ngay ? taoViecChinh('lo_trinh_moi', [{ khoa, boi: nguoiGiao.userId, tieuDe: `Lộ trình mới · ${l.hv}`, moTa, cn: l.cn, lop: l.lop, hv: [l.sid], han }]).get(khoa) : khung!.id;
  if (!cha) return;
  if (khung) moLaiVaoThem(khung);
  if (!v) return taoConLe(nguoiGiao, 'lo_trinh_moi', lop, cha, [[c.ten, c.u, han]], [{ id: l.sid }], l.hv, moTa, (u) => daCoSapNhan(l, u, ngay));
  /* Việc sẵn có: về đúng quyết định hiện tại. Người dùng đã giao tay, đã sửa hạn thì giữ (đổi lớp thì theo GVCN lớp mới). */
  const luc = nowIso(), doiLop = v.lop !== l.lop, u = v.giao_tay && !doiLop ? v.u : c.u, hanMoi = v.han_tay ? v.han : han, song = !mo(v), note = thayDong(v.note, dong);
  if (song || doiLop || u !== v.u || hanMoi !== v.han || note !== v.note || cha !== v.cha) {
    conn.prepare(`UPDATE tasks SET note = ?, class_id = ?, branch_id = ?, assignee_user_id = ?, due_date = ?, parent_task_id = ?, updated_at = ?${song ? `, progress = 'not_started', stop_reason = NULL` : ''} WHERE id = ?`).run(note, l.lop, l.cn, u, hanMoi, cha, luc, v.id);
    const ghi = conn.prepare(`INSERT INTO task_history (task_id, field, old_value, new_value, reason, actor_user_id, created_at) VALUES (?, ?, ?, ?, ?, NULL, ?)`);
    if (song) ghi.run(v.id, 'progress', 'stopped', 'not_started', 'he_thong', luc);
    if (u !== v.u) ghi.run(v.id, 'assignee_user_id', v.u === null ? null : String(v.u), String(u), 'Theo quyết định chuyển lớp', luc);
  }
  if (u !== v.u) goTin([v.id], 'giao', true);
  /* GVCN vừa thay trong lúc chờ (cùng lớp) không có tin "Sắp nhận": có "Việc mới". */
  if (u && u !== boi && (u !== v.u || song) && !hoanTac && !daCoSapNhan(l, u, ngay)) baoTheoDoi('van_hanh', v.id, nguoiGiao.userId, { suKien: 'giao', nhan: 'Việc mới', tieuDe: v.title.replace(' · ', ' · Lộ trình mới · '), chiTiet: `hạn ${ngayNgan(hanMoi)}`, khoa: `ltm:${luc}` });
}
/** Việc chính của lần chuyển chứa quyết định này. */
function khungCua(lenh: number): DongChinh | undefined {
  const lo = (db().prepare(`SELECT y.id FROM lenh_chuyen_lop x JOIN lenh_chuyen_lop y ON y.lop_nguon_id = x.lop_nguon_id AND y.ngay_ra_lenh = x.ngay_ra_lenh WHERE x.id = ? ORDER BY y.id`).all(lenh) as { id: number }[]).map((r) => r.id);
  const co = docViecChinh('chuyen_lop', lo);
  return lo.map((x) => co.get(x)).filter((x) => !!x).at(-1);
}
/** Đã có tin "Sắp nhận" của lần chuyển này, hoặc tin "chuyển vào lớp" khi làm ngay. */
const daCoSapNhan = (l: Lenh, u: number, ngay: boolean): boolean => !!db().prepare(`SELECT 1 FROM notifications n WHERE n.user_id = ?1 AND ((n.dedup_key >= ?2 AND n.dedup_key < ?3 AND EXISTS (SELECT 1 FROM json_each(n.hv) h WHERE h.value = ?4))
    OR (?5 AND n.dedup_key IN (SELECT 'transfer:' || e.id FROM enrollments e WHERE e.student_id = ?4 AND e.class_id = ?6))) LIMIT 1`).get(u, `sap_nhan:${l.lop}:${l.nguon}:`, `sap_nhan:${l.lop}:${l.nguon};`, l.sid, ngay ? 1 : 0, l.lop);

/** Mỗi GV đang dạy lớp cũ đúng một tin về quyết định này: ai đã có tin Bàn giao / "không cần bàn giao" thì ghi vào chính tin đó. */
function baoGvLopCu(l: Lenh, lt: string, boi: number | null, homNay: string): void {
  const conn = db(), khoa = [`cl-bg:${l.nguon}:${l.id}`, `cl-khong-bg:${l.id}`, `cl-ltm:${l.id}`];
  const gv = (conn.prepare(`SELECT DISTINCT ta.user_id AS u, (SELECT n.dedup_key FROM notifications n WHERE n.user_id = ta.user_id AND n.dedup_key IN (?2, ?3) LIMIT 1) AS co FROM teacher_assignments ta JOIN users x ON x.id = ta.user_id
      WHERE ta.class_id = ?1 AND ta.status = 'active' AND x.status = 'active' AND x.deleted_at IS NULL`).all(l.nguon, khoa[0], khoa[1]) as { u: number; co: string | null }[]).filter((x) => x.u !== boi);
  const tuan = l.tuan > homNay ? tuanLich(l.tuan, homNay) : ngayNgan(l.tuan), chu = `${l.ma_nguon} → ${l.ma} · ${tuan} · Lộ trình mới ${lt}`;
  /* Đổi lớp, đổi tuần: chữ theo quyết định mới, ai đã đọc bản cũ thì tin hiện lại là chưa đọc. */
  conn.prepare(`UPDATE notifications SET body = ?1 || CASE WHEN dedup_key = ?3 THEN ' · không cần bàn giao' ELSE '' END, read_at = NULL WHERE dedup_key IN (?2, ?3, ?4) AND body IS NOT ?1 || CASE WHEN dedup_key = ?3 THEN ' · không cần bàn giao' ELSE '' END`).run(chu, ...khoa);
  conn.prepare(`DELETE FROM notifications WHERE dedup_key = ? AND user_id IN (${DS_JSON})`).run(khoa[2], JSON.stringify(gv.filter((x) => x.co).map((x) => x.u)));
  notifyLo(gv.filter((x) => !x.co).map(({ u }) => ({ nhom: 'biet', userId: u, kind: 'giao_viec', title: `Lộ trình mới · ${l.hv}`, body: chu, entityType: 'student', entityId: l.sid, hv: [l.sid], dedupKey: khoa[2], duong: duongHoSoHocVien(l.sid) })));
}
/** Làm ngay: TVV của HV có tin (hẹn tuần thì đã có việc Trao đổi với PH). */
function baoTvv(l: Lenh, gon: string, boi: number | null, homNay: string): void {
  notifyLo(tvvCua([l.sid]).filter((u) => u !== boi).map((userId) => ({ nhom: 'biet', userId, kind: 'hv_moi', title: `Lộ trình mới · ${l.hv} · ${l.ma}`, body: `Bắt đầu ${tuanLich(l.tuan, homNay)} · ${gon}`,
    entityType: 'student', entityId: l.sid, hv: [l.sid], dedupKey: `cl-ltm:${l.id}`, duong: duongHoSoHocVien(l.sid) })));
}
