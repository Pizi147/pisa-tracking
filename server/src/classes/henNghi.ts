/**
 * N543 ①: hẹn Tạm dừng / Kết thúc học từ tuần sau (quyết định chuyển lớp Bảo lưu, Dừng học đang chờ) báo người NGAY lúc lưu; tới tuần chỉ báo người chưa có tin (`daBaoNghi`).
 * Người nhận như lúc thi hành (`nguoiNhanLo`), một tin mỗi người cho cả lô. Không sinh việc, không đóng việc: việc đóng ở lúc thi hành.
 * Sổ "ai đã được báo gì" chính là khoá tin: `nghi-hen:{lúc}:[huy:]{hướng}:{tuần}:,{id quyết định},…,`.
 */
import { DS_JSON, db } from '../db.ts';
import { demoToday } from '../demoConfig.ts';
import { notifyLo, type TinMoi } from '../platform/audit.ts';
import { laNangCap } from '../platform/nguCanhRequest.ts';
import { nowIso } from '../util.ts';
import { duongHoSoHocVien, tuanLich } from '../../../shared/domain/index.ts';
import { TUYEN_LE, nguoiNhanLo } from '../worklist/tuyenLe.ts';

const DAU = 'nghi-hen:', TEN: Record<string, string> = { bao_luu: 'Tạm dừng', dung_hoc: 'Kết thúc học' };
/** Có tin về quyết định `l` chưa: ghép vào câu đọc quyết định có sẵn. */
export const CO_HEN_NGHI_SQL = (l: string) => `EXISTS (SELECT 1 FROM notifications nh WHERE nh.dedup_key >= '${DAU}' || ${l}.tao_luc AND nh.dedup_key < 'nghi-hen;' AND instr(nh.dedup_key, ',' || ${l}.id || ',') > 0)`;
export const laNghi = (huong: string): boolean => huong in TEN;

type Tin = { id: number; u: number; k: string; doc: number; title: string; huy: boolean; moc: string; lenh: number[] };
type Dong = { id: number; sid: number; ten: string; tvv: number | null; lop: number; code: string; cn: number | null; huong: string; tuan: string; tt: string; tao: string };
/** Tin của các quyết định, cũ trước. Một câu. */
function docTin(ids: readonly number[], tu: string): Tin[] {
  return (db().prepare(`SELECT DISTINCT n.id, n.user_id AS u, n.dedup_key AS k, n.read_at IS NOT NULL AS doc, n.title FROM notifications n JOIN json_each(?) j ON instr(n.dedup_key, ',' || j.value || ',') > 0
      WHERE n.dedup_key >= ? AND n.dedup_key < 'nghi-hen;' ORDER BY n.id`).all(JSON.stringify(ids), DAU + tu) as { id: number; u: number; k: string; doc: number; title: string }[]).flatMap((n) => {
    const m = /:(huy:)?((?:bao_luu|dung_hoc):\d{4}-\d\d-\d\d):,([\d,]+),$/.exec(n.k);
    return m ? [{ ...n, huy: !!m[1], moc: m[2], lenh: m[3].split(',').map(Number) }] : [];
  });
}
const docLenh = (ids: readonly number[]): Dong[] => db().prepare(`SELECT l.id, l.student_id AS sid, s.full_name AS ten, (SELECT u.id FROM users u WHERE u.id = s.consultant_user_id AND u.status = 'active' AND u.deleted_at IS NULL) AS tvv,
    c.id AS lop, c.code, c.branch_id AS cn, l.huong, l.tuan_bat_dau AS tuan, l.trang_thai AS tt, l.tao_luc AS tao
  FROM lenh_chuyen_lop l JOIN students s ON s.id = l.student_id JOIN classes c ON c.id = l.lop_nguon_id WHERE l.id IN (${DS_JSON}) ORDER BY l.id`).all(JSON.stringify(ids)) as Dong[];
const mocCua = (l: Dong) => `${l.huong}:${l.tuan}`;

/** Chữ, HV, khoá của một tin về các quyết định `ds` (cùng lớp). `dau` = "Đổi hẹn · ", "Đã huỷ hẹn · " hoặc trống. */
function chuTin(dau: string, moc: string, ds: readonly Dong[], luc: string) {
  const [huong, tuan] = moc.split(':'), mot = ds.length === 1;
  return { title: `${dau}${TEN[huong]} từ ${tuanLich(tuan, demoToday())} · ${mot ? ds[0].ten : `${ds.length} HV`} · ${ds[0].code}`, body: mot ? null : ds.map((l) => l.ten).join(', ').slice(0, 160),
    entityType: mot ? 'student' : 'class', entityId: mot ? ds[0].sid : ds[0].lop, hv: ds.map((l) => l.sid), duong: mot ? duongHoSoHocVien(ds[0].sid) : `/hoc-vien/lop/${ds[0].lop}`,
    dedupKey: `${DAU}${luc}:${dau === HUY ? 'huy:' : ''}${moc}:,${ds.map((l) => l.id).join(',')},` };
}
const HUY = 'Đã huỷ hẹn · ', DOI = 'Đổi hẹn · ';

/** Bỏ các quyết định `bo` (theo từng tin) khỏi tin chưa đọc: tin hết HV thì xoá, còn HV khác thì viết lại tại chỗ. */
function goKhoi(tin: readonly Tin[], bo: (t: Tin) => ReadonlySet<number>): void {
  if (!tin.length) return;
  const conn = db(), dong = new Map(docLenh([...new Set(tin.flatMap((t) => t.lenh))]).map((l) => [l.id, l]));
  const conLai = new Map(tin.map((t) => [t, t.lenh.flatMap((id) => (bo(t).has(id) ? [] : dong.get(id) ?? []))]));   // HV đã xoá hẳn: quyết định không còn
  const het = tin.filter((t) => !conLai.get(t)!.length), con = tin.filter((t) => !het.includes(t));
  if (het.length) conn.prepare(`DELETE FROM notifications WHERE id IN (${DS_JSON})`).run(JSON.stringify(het.map((t) => t.id)));
  if (!con.length) return;
  const ghi = conn.prepare('UPDATE notifications SET title = ?, body = ?, entity_type = ?, entity_id = ?, hv = ?, duong = ?, dedup_key = ? WHERE id = ?');
  for (const t of con) {
    const m = chuTin([HUY, DOI].find((x) => t.title.startsWith(x)) ?? '', t.moc, conLai.get(t)!, t.k.slice(DAU.length, DAU.length + 24));
    ghi.run(m.title, m.body, m.entityType, m.entityId, JSON.stringify(m.hv), m.duong, m.dedupKey, t.id);
  }
}

/**
 * TRONG tx, SAU khi quyết định đã ghi (`dongBoLienPhongLenh` gọi ở mọi đường ra, sửa, huỷ, khôi phục, Hoàn tác): đưa tin của từng người về đúng hiện trạng.
 * Tin chưa đọc nói điều cũ thì gỡ; người đã đọc điều cũ nhận tin đổi / huỷ; ai đang có đúng tin thì thôi. `tru` = đã có tin riêng của thao tác này.
 */
export function baoHenNghi(ids: readonly number[], boi: number | null, tru: readonly number[] = []): void {
  if (!ids.length || !TUYEN_LE.bat || laNangCap()) return;
  const homNay = demoToday();
  /* Đã tới tuần mà còn chờ (HV đang Tạm dừng, lần trước lỗi): tin đã gửi vẫn đúng, không động tới. */
  const ds = docLenh(ids).filter((l) => !(l.tt === 'cho' && laNghi(l.huong) && l.tuan <= homNay));
  if (!ds.length) return;
  const tin = docTin(ds.map((l) => l.id), ds.map((l) => l.tao).sort()[0]);
  const hen = ds.filter((l) => l.tt === 'cho' && laNghi(l.huong)), nhan = nguoiNhanLo(hen, (l) => l.huong === 'bao_luu', (id) => tin.filter((t) => t.lenh.includes(id)).map((t) => t.u));
  const go = new Map<number, Set<number>>(), gui = new Map<string, { u: number; dau: string; moc: string; ds: Dong[] }>();
  for (const l of ds) {
    const cua = tin.filter((t) => t.lenh.includes(l.id)), dung = hen.includes(l) ? mocCua(l) : null;
    /* Thi hành ngay hôm nay đã có tin của lần đó; máy bỏ hẹn vì HV đã rời lớp: chuyện mới có tin riêng. */
    const im = l.tt === 'da_chuyen' && laNghi(l.huong) || l.tt === 'huy' && boi === null;
    for (const u of new Set([...cua.map((t) => t.u), ...(nhan.get(l.id) ?? [])])) {
      const co = cua.filter((t) => t.u === u), cuoi = co.at(-1);
      if (dung && cuoi && !cuoi.huy && cuoi.moc === dung) continue;
      for (const t of co) if (!t.doc) (go.get(t.id) ?? go.set(t.id, new Set()).get(t.id)!).add(l.id);
      const biet = co.filter((t) => t.doc).at(-1), dangHen = biet && !biet.huy ? biet.moc : null;
      if (u === boi || tru.includes(u) || im || dangHen === dung) continue;
      if (dung && !dangHen && !nhan.get(l.id)!.includes(u)) continue;   // không thuộc người nhận của hướng mới và chưa đọc gì
      const dau = !dung ? HUY : dangHen ? DOI : '', moc = dung ?? dangHen!, k = [u, dau, moc, l.lop].join('|');
      (gui.get(k) ?? gui.set(k, { u, dau, moc, ds: [] }).get(k)!).ds.push(l);
    }
  }
  goKhoi(tin.filter((t) => go.has(t.id)), (t) => go.get(t.id)!);
  const luc = nowIso();
  notifyLo([...gui.values()].map((g): TinMoi => ({ nhom: 'biet', userId: g.u, kind: 'giao_viec', ...chuTin(g.dau, g.moc, g.ds, luc) })));
}

/** Tới tuần: HV → những người đã biết đúng hẹn đang thi hành (có tin hẹn, có tin "đổi quyết định", hoặc chính người quyết). Một câu mỗi loại tin. */
export function daBaoNghi(ls: readonly { id: number; student_id: number; huong: string; tuan_bat_dau: string; tao_luc: string; nguoi_ra_lenh: number }[]): Map<number, number[]> {
  const ds = ls.filter((l) => laNghi(l.huong));
  if (!ds.length) return new Map();
  const tin = docTin(ds.map((l) => l.id), ds.map((l) => l.tao_luc).sort()[0]);
  const doi = db().prepare(`SELECT j.value AS lenh, n.user_id AS u FROM json_each(?) j JOIN notifications n ON n.dedup_key >= 'lenh_doi:' || j.value || ':' AND n.dedup_key < 'lenh_doi:' || j.value || ';'`)
    .all(JSON.stringify(ds.map((l) => l.id))) as { lenh: number; u: number }[];
  return new Map(ds.map((l) => {
    const cuoi = new Map(tin.filter((t) => t.lenh.includes(l.id)).map((t) => [t.u, t]));   // sau đè trước: tin cuối của mỗi người
    /* Chưa ai có tin hẹn (đặt trước bản này): báo đủ như cũ. */
    if (!cuoi.size) return [l.student_id, []];
    return [l.student_id, [l.nguoi_ra_lenh, ...doi.filter((x) => x.lenh === l.id).map((x) => x.u), ...[...cuoi.values()].filter((t) => !t.huy && t.moc === `${l.huong}:${l.tuan_bat_dau}`).map((t) => t.u)]];
  }));
}

/** Hoàn tác Tạm dừng / Kết thúc học đã thi hành theo hẹn: tin hẹn chưa đọc của HV gỡ như tin báo lúc thi hành (`thuChuong`). */
export function goHenNghi(sid: number): void {
  const l = docHenDaChay(sid);
  if (l) goKhoi(docTin([l.id], l.tao).filter((t) => !t.doc), () => new Set([l.id]));
}
/** Riêng một hàm để `thuChuong` đọc chung lượt mạng. */
export const docHenDaChay = (sid: number) => db().prepare(`SELECT id, tao_luc AS tao FROM lenh_chuyen_lop WHERE student_id = ? AND trang_thai = 'da_chuyen' AND huong IN ('bao_luu', 'dung_hoc') ORDER BY id DESC LIMIT 1`).get(sid) as { id: number; tao: string } | undefined;
