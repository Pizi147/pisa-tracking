/**
 * N301 (chủ SP 20/12), N479 (chủ SP 25/12): máy KHÔNG sinh việc nhắc nhở của TVV nữa. Việc đã sinh trước đó chạy nốt: mỗi nhắc nhở là một hàng `viec_bao_ph`
 * (`nhac_nho_id`), mỗi hàng một việc riêng (N572), không nhận thêm mục.
 * MỘT hàm đối chiếu: đọc hàng việc của HV rồi đóng hàng đã vào lần xử lý / rời lộ trình, mở lại khi Hoàn tác. `chotHanXuLy` (sau mọi ghi / sửa / xoá vi phạm,
 * thu hồi, từ chối, Hoàn tác) gọi qua `datDongBoNhacNho`, nên từng đường ghi không phải nhớ đóng / mở việc.
 */
import { DS_JSON, db } from '../db.ts';
import { demoToday } from '../demoConfig.ts';
import { nowIso } from '../util.ts';
import { notifyLo } from '../platform/audit.ts';
import { xoaNho } from '../platform/nguCanhRequest.ts';
import { theoDoiVaiBaoPh } from '../worklist/giaoViec.ts';
import { KHONG_TVV_SQL, headCua } from '../worklist/nguoiNhan.ts';
import { CHO_MAI_TU_NGAY_GHI, duongHoSoHocVien, nhanNhomViPham, nhomViPham, tachTenMoTa, type TrangThaiViPhamKq } from '../../../shared/domain/index.ts';
import { CHI_NHANH_EM, type LY_DO_HE_THONG } from './baoPhTvv.ts';
import { dongBoTamDung } from './traLai.ts';
import { GVCN_LOP_SQL, datDongBoNhacNho, daVaoLan, trangThaiYThuc, type EmYThuc } from './trangThai.ts';

const ROI = 'system_nhac_roi' satisfies keyof typeof LY_DO_HE_THONG;
const LO_TRINH = 'system_nhac_lo_trinh' satisfies keyof typeof LY_DO_HE_THONG;

type Hang = { vp: number; sid: number; cid: number | null; duoc: number; luuTru: number; id: number; tt: 'mo' | 'bo'; ly: string | null };

/**
 * TRONG tx. `ve`: nhắc nhở vừa được HOÀN TÁC ra khỏi lần xử lý → mở lại hàng cũ, hạn cũ, không tin. `trang`: trạng thái Ý thức đã tính SAU khi ghi.
 * HV không có hàng nhắc nhở nào: một câu rồi thoát.
 */
export function dongBoNhacNho(sids: readonly number[], o: TuyChon = {}): void {
  if (!sids.length) return;
  doiChieu(sids, o);
  goTinViPham(o.nhan ?? nguoiNhanTin(sids), o.trang);   // vi phạm đã xoá / rút / vào việc khác / GVCN đã quyết → tin vi phạm thôi
}

type TuyChon = { ve?: readonly number[]; tinVe?: readonly number[]; trang?: Map<number, EmYThuc>; nhan?: NguoiNhanTin };
function doiChieu(sids: readonly number[], o: TuyChon): void {
  const conn = db();
  const ds = conn.prepare(`SELECT v.id AS vp, v.student_id AS sid, v.cycle_id AS cid, (v.chi_nhac = 1 AND v.rut_luc IS NULL AND v.reported_on >= ?1) AS duoc,
        (s.archived_at IS NOT NULL) AS luuTru, b.id AS id, b.trang_thai AS tt, b.bo_ly_do AS ly
      FROM violations v JOIN students s ON s.id = v.student_id JOIN viec_bao_ph b ON b.nhac_nho_id = v.id
      WHERE v.student_id IN (SELECT value FROM json_each(?2))
        AND (b.trang_thai = 'mo' OR (b.trang_thai = 'bo' AND b.bo_ly_do IN ('${ROI}', '${LO_TRINH}')))   -- đã xong / người bỏ / Lưu trữ: không đụng
      ORDER BY v.id`).all(CHO_MAI_TU_NGAY_GHI, JSON.stringify([...new Set(sids)])) as Hang[];
  if (!ds.length) return;
  if (!o.trang) xoaNho();
  const trang = o.trang ?? trangThaiYThuc([...new Set(ds.map((r) => r.sid))], demoToday());
  const theoHv = new Map<number, Hang[]>();
  for (const r of ds) theoHv.set(r.sid, [...(theoHv.get(r.sid) ?? []), r]);
  const luc = nowIso();
  const moLai: number[] = [], emDoi = new Set<number>();
  const dong = conn.prepare(`UPDATE viec_bao_ph SET trang_thai = 'bo', bo_ly_do = ?, bo_luc = ?, tra_lai_id = NULL WHERE id = ? AND trang_thai = 'mo'`);
  for (const [sid, hang] of theoHv) {
    const em = trang.get(sid);
    if (!em) continue;
    const vao = daVaoLan(em);
    const ngoai = (r: Hang) => r.cid != null && em.chuoi.length > 0 && !em.chuoi.includes(r.cid);
    const du = (r: Hang) => !!r.duoc && !vao.has(r.vp) && !ngoai(r);
    for (const r of hang) if (r.tt === 'mo' && !du(r)) { const ly = r.duoc && ngoai(r) ? LO_TRINH : ROI; dong.run(ly, luc, r.id); r.tt = 'bo'; r.ly = ly; }
    for (const r of hang) {
      if (r.tt !== 'bo' || r.luuTru || !du(r) || !(r.ly === LO_TRINH || (r.ly === ROI && o.ve?.includes(r.vp)))) continue;
      conn.prepare(`UPDATE viec_bao_ph SET trang_thai = 'mo', bo_ly_do = NULL, bo_luc = NULL WHERE id = ?`).run(r.id);   // về việc cũ, hạn cũ của chính nó (N572)
      r.tt = 'mo'; moLai.push(r.id); emDoi.add(sid);
    }
  }
  dongBoTamDung(moLai, null, false);   // GV đang được nhờ sửa nhắc nhở → "Chờ GV sửa"
  theoDoiVaiBaoPh({ studentIds: [...emDoi] });
}
datDongBoNhacNho((sids, o) => { dongBoNhacNho(sids, o); const ve = [...(o.ve ?? []), ...(o.tinVe ?? [])]; if (ve.length) tinViPhamMoi(ve, { lai: true, trang: o.trang, nhan: o.nhan, chiGvcn: !o.ve?.length }); });

// ---------------------------------------------------------------- tin về vi phạm mới: TVV (N301 phần 1) và GVCN / Head (N503)

const KHOA_TVV = 'vp-tvv:', KHOA_GVCN = 'vp-cn:';
/** Vi phạm chưa là nội dung của việc Trao đổi với PH nào (việc đó có tin riêng). */
const CHUA_VAO_VIEC = `v.rut_luc IS NULL AND NOT EXISTS (SELECT 1 FROM viec_bao_ph b WHERE b.nhac_nho_id = v.id AND b.trang_thai != 'bo')
        AND NOT EXISTS (SELECT 1 FROM measure_violations mv JOIN viec_bao_ph b ON b.measure_id = mv.measure_id WHERE mv.violation_id = v.id AND b.trang_thai != 'bo')`;
/** Các dòng tin vi phạm (khoá `khoa` + mảng id) gửi những người trong mảng JSON `?` (chỉ mục `dedup_key` theo người). */
const TIN_CUA = (khoa: string) => `json_each(?) u JOIN notifications n ON n.user_id = u.value AND n.dedup_key >= '${khoa}' AND n.dedup_key < '${khoa.slice(0, -1)};'`;
const VP_CUA_TIN = (khoa: string) => `json_each(substr(n.dedup_key, ${khoa.length + 1})) j`;
/** Còn chờ GVCN quyết (chưa ghi nhận, chưa vào lần xử lý) — cùng cách đếm `soMoi` + `soBatBuoc`. */
const conCho = (x: TrangThaiViPhamKq | undefined): boolean => !!x && (x.t === 'moi' || x.t === 'can_xu_ly' || x.lyDoQuaHan != null);
export type NguoiNhanTin = ReadonlyMap<number, { tvv: number | null; giu: number | null }>;
/** Người nhận của từng HV. `tvv`: TVV; chưa có → Lead TVV gán chi nhánh (sớm nhất) → Head. `giu` (N503): GVCN lớp HV đang học, chưa có → Head — người giữ việc Vi phạm (N74).
 *  ponytail: Lead nhận tin có thể khác Lead được chia việc sau này (chia theo số việc lúc sinh). */
export function nguoiNhanTin(sids: readonly number[]): NguoiNhanTin {
  const homNay = demoToday();
  const ds = db().prepare(`SELECT s.id, ${CHI_NHANH_EM} AS cn, CASE WHEN ${KHONG_TVV_SQL('s')} THEN NULL ELSE s.consultant_user_id END AS tvv,
        CASE WHEN ${KHONG_TVV_SQL('s')} THEN (SELECT ur.user_id FROM user_roles ur JOIN roles rl ON rl.id = ur.role_id JOIN users lu ON lu.id = ur.user_id WHERE rl.key = 'lead_consultant'
          AND ur.status = 'active' AND lu.status = 'active' AND lu.deleted_at IS NULL AND ur.branch_id = ${CHI_NHANH_EM} ORDER BY ur.created_at, ur.id LIMIT 1) END AS lead,
        (SELECT ${GVCN_LOP_SQL('e')} FROM enrollments e WHERE e.student_id = s.id AND e.status IN ('active', 'paused') ORDER BY e.id DESC LIMIT 1) AS gvcn
      FROM students s WHERE s.id IN (${DS_JSON})`).all(homNay, homNay, JSON.stringify([...new Set(sids)])) as { id: number; cn: number | null; tvv: number | null; lead: number | null; gvcn: number | null }[];
  const nho = new Map<number | null, number | null>();   // mỗi chi nhánh hỏi Head một lần, không theo số HV
  const head = (cn: number | null) => { if (!nho.has(cn)) nho.set(cn, headCua(cn)); return nho.get(cn)!; };
  return new Map(ds.map((r) => [r.id, { tvv: r.tvv ?? r.lead ?? head(r.cn), giu: r.gvcn ?? head(r.cn) }]));
}
export const duongXuLy = (sid: number): string => `${duongHoSoHocVien(sid, { tab: 'y-thuc' })}&mo=xu-ly`;

type Dong = { id: number; sid: number; cid: number | null; lop: string | null; category: string; nhom_ds: string | null; nhac: number; ghi: number; ghi_ten: string; ten: string; ten_vp: string | null; mo_ta: string | null; phan_hoi: string | null; tu_moc: number; noi: number };
/**
 * TRONG tx, sau khi ghi cả lượt và chốt hạn: một lượt ghi → mỗi người nhận MỘT tin cho mỗi lớp (nhiều HV: "n HV", mở tab Ý thức của lớp).
 *   · GVCN (chưa có → Head), N503: vi phạm còn chờ người đó quyết → tin việc. HV Tạm dừng, vi phạm đã tự vào lần xử lý: không. `daBao`: HV vừa có tin "Cần xử lý".
 *   · TVV, N301: tin để biết. Trùng người với dòng trên (Head làm thay cả hai) → chỉ tin việc.
 * `chiGvcn`: chỉ tin việc, vi phạm trở lại chờ GVCN quyết (việc Trao đổi với PH của lần đã huỷ, của nhắc nhở cũ không chặn tin).
 * Người ghi (`boi`: người vừa đổi nhắc nhở thành vi phạm) không tự nhận. `lai`: vi phạm vừa được Hoàn tác / khôi phục → tin chưa đọc đã gỡ trở lại; tin còn (đã đọc) thì thôi. `khoa`: khoá gửi của lần lưu nhiều HV.
 */
export function tinViPhamMoi(ids: readonly number[], o: { lai?: boolean; chiGvcn?: boolean; boi?: number; trang?: ReadonlyMap<number, EmYThuc>; nhan?: NguoiNhanTin; daBao?: ReadonlySet<number>; khoa?: string } = {}): void {
  const json = JSON.stringify(ids);
  const ds = db().prepare(`SELECT v.id, v.student_id AS sid, v.class_id AS cid, c.code AS lop, v.category, v.nhom_ds, v.ten AS ten_vp, v.description AS mo_ta, v.chi_nhac AS nhac, v.reported_by AS ghi, g.full_name AS ghi_ten, s.full_name AS ten,
        v.phan_hoi_ngay AS phan_hoi, v.reported_on >= ?3 AS tu_moc, EXISTS (SELECT 1 FROM violations t WHERE t.idempotency_key >= ?2 || ':' AND t.idempotency_key < ?2 || ';' AND t.id NOT IN (SELECT value FROM json_each(?1))) AS noi
      FROM violations v JOIN students s ON s.id = v.student_id LEFT JOIN users g ON g.id = v.reported_by LEFT JOIN classes c ON c.id = v.class_id
      WHERE v.id IN (SELECT value FROM json_each(?1)) AND ${o.chiGvcn ? 'v.rut_luc IS NULL' : CHUA_VAO_VIEC} ORDER BY v.id`).all(json, o.khoa ?? null, CHO_MAI_TU_NGAY_GHI) as Dong[];
  if (!ds.length) return;
  const sids = [...new Set(ds.map((r) => r.sid))];
  const nhan = o.nhan ?? nguoiNhanTin(sids), trang = o.trang ?? trangThaiYThuc(sids, demoToday());
  const giu = (r: Dong): number | null => { const em = trang.get(r.sid); return em && !em.tamDung && conCho(em.viPham.get(r.id)) ? nhan.get(r.sid)?.giu ?? null : null; };
  const con = new Set(!o.lai ? [] : (db().prepare([KHOA_TVV, KHOA_GVCN].map((k) => `SELECT '${k}' || j.value AS k FROM ${TIN_CUA(k)}, ${VP_CUA_TIN(k)}`).join(' UNION ALL '))
    .all(JSON.stringify([...new Set([...nhan.values()].map((x) => x.tvv))]), JSON.stringify([...new Set(ds.map(giu))])) as { k: string }[]).map((r) => r.k));
  const nhom = new Map<string, { u: number; khoa: string; rs: Dong[] }>();
  const xep = (u: number | null | undefined, khoa: string, r: Dong): void => {
    if (!u || u === (o.boi ?? r.ghi) || con.has(khoa + r.id)) return;
    const k = `${khoa}${u}|${r.cid}|${r.ghi}|${r.nhac}`, g = nhom.get(k);   // nhắc nhở và vi phạm: hai tin, mỗi tin đúng loại
    if (g) g.rs.push(r); else nhom.set(k, { u, khoa, rs: [r] });
  };
  for (const r of ds) {
    const u = giu(r), tvv = nhan.get(r.sid)?.tvv;
    /* Hoàn tác: HV còn bắt buộc xử lý thì tin "Cần xử lý" vẫn ở chuông; vi phạm đã phản hồi trước đó thì tin đã xong việc. */
    if (!(o.lai ? trang.get(r.sid)!.soBatBuoc > 0 || r.phan_hoi : o.daBao?.has(r.sid))) xep(u, KHOA_GVCN, r);
    if (!o.chiGvcn && r.tu_moc && tvv !== u) xep(tvv, KHOA_TVV, r);
  }
  notifyLo([...nhom.values()].flatMap(({ u, khoa, rs }) => {
    const hv = [...new Map(rs.map((r) => [r.sid, r.ten])).entries()], mot = hv.length === 1, r0 = rs[0], viec = khoa === KHOA_GVCN;
    if (r0.noi && r0.cid && noiTinLoTruoc(u, khoa, r0, o.khoa!, rs)) return [];
    const dau = `${r0.nhac ? 'Nhắc nhở' : 'Vi phạm mới'} · ${mot ? hv[0][1] : `${hv.length} HV`}`;
    return [{ nhom: viec ? 'viec' as const : 'biet' as const, userId: u, kind: viec ? 'discipline' : 'discipline_de_biet', entityType: mot ? 'student' : 'class', entityId: mot ? hv[0][0] : r0.cid,
      title: viec && !mot ? [dau, r0.lop].filter(Boolean).join(' · ') : `${dau} · ${nhomCua(rs)} · ${r0.ghi_ten} ghi`,
      body: mot ? tenVp(rs) || null : JSON.stringify({ rieng: riengTungHv(rs) }),   // Đợt 40b (N494), N631: đọc được vi phạm nào ngay ở tin, nhiều HV thì từng HV
      dedupKey: khoa + JSON.stringify(rs.map((r) => r.id)), hv: hv.map(([id]) => id),
      duong: mot || !r0.cid ? (viec ? duongXuLy(hv[0][0]) : duongHoSoHocVien(hv[0][0], { tab: 'y-thuc', ...(mot ? { vp: rs.at(-1)!.id } : {}) })) : duongLop(r0.cid) }];
  }));
}
const nhomCua = (rs: readonly Dong[]): string => nhanNhomViPham([...new Set(rs.flatMap((r) => nhomViPham(r)))]);
const tenVp = (rs: readonly Dong[]): string => [...new Set(rs.map((r) => tachTenMoTa(r.ten_vp, r.mo_ta, r.category).ten).filter(Boolean))].join(' · ').slice(0, 160);
/** HV → tên các vi phạm của HV đó trong lần ghi: dòng riêng khi trải tin nhiều HV (`hvCua`, cauTin.ts). */
const riengTungHv = (rs: readonly Dong[]): Record<number, string> => Object.fromEntries([...new Set(rs.map((r) => r.sid))].map((sid) => [sid, tenVp(rs.filter((r) => r.sid === sid))]));
const duongLop = (cid: number) => `/hoc-vien/lop/${cid}?tab=y-thuc`;
/** Web chia lần lưu nhiều HV thành lô 8, cùng khoá gửi: lô sau nối vào tin của lô trước (cùng người nhận, cùng lớp), không đẩy thêm. Tin lô trước không còn → false. */
function noiTinLoTruoc(u: number, loaiTin: string, r0: Dong, khoa: string, rs: readonly Dong[]): boolean {
  const cu = db().prepare(`SELECT n.id, n.dedup_key AS k, n.hv, n.body, (SELECT json_group_array(json_object('category', t.category, 'nhom_ds', t.nhom_ds)) FROM ${VP_CUA_TIN(loaiTin)} JOIN violations t ON t.id = j.value) AS vp
    FROM ${TIN_CUA(loaiTin)} WHERE EXISTS (SELECT 1 FROM ${VP_CUA_TIN(loaiTin)} JOIN violations t ON t.id = j.value
      WHERE t.class_id = ? AND t.reported_by = ? AND t.idempotency_key >= ? AND t.idempotency_key < ?) ORDER BY n.id DESC LIMIT 1`).get(JSON.stringify([u]), r0.cid, r0.ghi, `${khoa}:`, `${khoa};`) as { id: number; k: string; hv: string; body: string | null; vp: string } | undefined;
  if (!cu) return false;
  const cuHv = JSON.parse(cu.hv) as number[], hv = [...new Set([...cuHv, ...rs.map((r) => r.sid)])], viec = loaiTin === KHOA_GVCN;
  const rieng = cuHv.length > 1 ? JSON.parse(cu.body ?? '{}').rieng : { [cuHv[0]]: cu.body ?? '' };   // lô trước chỉ một HV: thân là chữ người gõ, có thể bắt đầu bằng "{"
  db().prepare(`UPDATE notifications SET title = ?, body = ?, dedup_key = ?, hv = ?, entity_type = 'class', entity_id = ?, duong = ? WHERE id = ?`)
    .run([r0.nhac ? 'Nhắc nhở' : 'Vi phạm mới', `${hv.length} HV`, ...(viec ? [r0.lop] : [nhanNhomViPham([...new Set([...JSON.parse(cu.vp) as Dong[], ...rs].flatMap((r) => nhomViPham(r)))]), `${r0.ghi_ten} ghi`])].filter(Boolean).join(' · '),
      JSON.stringify({ rieng: { ...rieng, ...riengTungHv(rs) } }), loaiTin + JSON.stringify([...JSON.parse(cu.k.slice(loaiTin.length)) as number[], ...rs.map((r) => r.id)]), JSON.stringify(hv), r0.cid, duongLop(r0.cid!), cu.id);
  return true;
}

/**
 * Tin chưa đọc mà MỌI vi phạm của nó đã hết việc → gỡ, một câu cho cả hai loại. TVV: đã xoá / rút / thành nội dung việc Trao đổi với PH (việc đó có tin riêng).
 * GVCN: đã xoá / rút / ghi nhận / vào lần xử lý (`phan_hoi_ngay`, hoặc trạng thái vừa tính `trang` không còn chờ).
 * Vi phạm máy rút được khôi phục vẫn giữ `phan_hoi_ngay` cũ nhưng lại chờ GVCN quyết: còn việc hay không do `trang` nói.
 * shortcut: vi phạm bị một lần xử lý bỏ ra chỉ nhận ra ở lượt của chính HV đó; tin nhiều HV có thể còn tới khi đọc — tính thêm trạng thái các HV khác của tin nếu cần.
 */
function goTinViPham(nhanTin: NguoiNhanTin, trang?: ReadonlyMap<number, EmYThuc>): void {
  const nhan = [...nhanTin.values()], ai = (ds: (number | null)[]) => JSON.stringify([...new Set(ds.filter(Boolean))]);
  const het = [...(trang?.values() ?? [])].flatMap((em) => [...em.viPham].filter(([, x]) => !conCho(x)).map(([id]) => id));
  const cau = (khoa: string, con: string) => `SELECT n.id FROM ${TIN_CUA(khoa)} WHERE n.read_at IS NULL AND NOT EXISTS (SELECT 1 FROM ${VP_CUA_TIN(khoa)} JOIN violations v ON v.id = j.value WHERE ${con})`;
  db().prepare(`DELETE FROM notifications WHERE id IN (${cau(KHOA_TVV, CHUA_VAO_VIEC)}
      UNION ALL ${cau(KHOA_GVCN, `(v.phan_hoi_ngay IS NULL OR v.khoi_phuc_luc IS NOT NULL) AND v.rut_luc IS NULL AND v.chi_nhac = 0 AND v.id NOT IN (${DS_JSON})`)})`)
    .run(ai(nhan.map((x) => x.tvv)), ai(nhan.map((x) => x.giu)), JSON.stringify(het));
}
