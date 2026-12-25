/**
 * N301 (chủ SP 20/12) — nhắc nhở nằm 3 ngày chưa vào lần xử lý nào → MỘT việc TVV "Trao đổi với PH · Nhắc nhở" mỗi HV; mỗi nhắc nhở là một hàng `viec_bao_ph`
 * (`nhac_nho_id`), các hàng mở cùng HV + cùng loại là nội dung của một việc (N223, N280 ②).
 * MỘT hàm đối chiếu: đọc nhắc nhở + hàng việc của HV rồi đưa hàng về đúng trạng thái. `chotHanXuLy` (sau mọi ghi / sửa / xoá vi phạm, thu hồi, từ chối, Hoàn tác)
 * gọi qua `datDongBoNhacNho`, nên từng đường ghi không phải nhớ đóng / mở việc.
 */
import { DS_JSON, db, tx } from '../db.ts';
import { demoToday } from '../demoConfig.ts';
import { nowIso } from '../util.ts';
import { notifyLo } from '../platform/audit.ts';
import { xoaNho } from '../platform/nguCanhRequest.ts';
import { themTheoDoiDong, theoDoiVaiBaoPh } from '../worklist/giaoViec.ts';
import { KHONG_TVV_SQL, headCua } from '../worklist/nguoiNhan.ts';
import { CHO_MAI_TU_NGAY_GHI, VI_PHAM_TOI_DA_LAN, addDaysIso, duongHoSoHocVien, hanBaoPh, nhanNhomViPham, nhomViPham } from '../../../shared/domain/index.ts';
import { CHI_NHANH_EM, chotLeadBaoPh, type LY_DO_HE_THONG } from './baoPhTvv.ts';
import { dongBoTamDung } from './traLai.ts';
import { datDongBoNhacNho, daVaoLan, trangThaiYThuc, type EmYThuc } from './trangThai.ts';

/** Số ngày nhắc nhở chờ GVCN trước khi thành việc của TVV (ghi ngày 1 → đêm ngày 4). */
const NGAY_CHO = 3;
const ROI = 'system_nhac_roi' satisfies keyof typeof LY_DO_HE_THONG;
const LO_TRINH = 'system_nhac_lo_trinh' satisfies keyof typeof LY_DO_HE_THONG;
/** Việc đóng vì HV vào Lưu trữ: Hoàn tác Tạm dừng tự mở lại (`moLaiViecLuuTru`, hạn cũ); HV Quay lại học thì coi như đã rời → sinh lại với hạn mới. */
const LUU_TRU = 'system_luu_tru' satisfies keyof typeof LY_DO_HE_THONG;
const ngayVN = (cot: string) => `date(${cot}, '+7 hours')`;
/**
 * Ngày bắt đầu đếm 3 ngày = muộn nhất của: ngày ghi · đổi vi phạm thành nhắc nhở · lần xử lý chứa nó bị thu hồi / huỷ / Head từ chối.
 * ponytail: Head từ chối đề xuất ĐỔI BẬC gỡ liên kết nhắc nhở khỏi lần đó nên mốc về ngày ghi; cần đúng tuyệt đối thì lưu mốc thành cột.
 */
const MOC = `MAX(v.reported_on, COALESCE((SELECT ${ngayVN('MAX(h.created_at)')} FROM violation_history h WHERE h.violation_id = v.id AND h.field = 'chi_nhac'), ''),
  COALESCE((SELECT ${ngayVN("MAX(CASE WHEN m.status = 'tu_choi' THEN COALESCE(m.quyet_luc, m.updated_at) ELSE m.updated_at END)")} FROM measure_violations mv JOIN discipline_measures m ON m.id = mv.measure_id
    WHERE mv.violation_id = v.id AND m.status IN ('thu_hoi', 'huy', 'tu_choi')), ''))`;

type Hang = { vp: number; sid: number; cid: number | null; ghi: number | null; duoc: number; luuTru: number; cn: number | null; moc: string | null;
  id: number | null; tt: 'mo' | 'bo' | null; ly: string | null; han: string | null; hanChon: string | null };

/**
 * TRONG tx. `ve`: nhắc nhở vừa được HOÀN TÁC ra khỏi lần xử lý → mở lại hàng cũ, hạn cũ, không tin. `dem`: hàm đêm (được sinh việc mới; chỗ khác chỉ thêm vào việc đang mở).
 * `trang`: trạng thái Ý thức đã tính SAU khi ghi. HV không có hàng nhắc nhở nào: một câu rồi thoát.
 */
export function dongBoNhacNho(sids: readonly number[], o: TuyChon = {}): void {
  if (!sids.length) return;
  doiChieu(sids, o);
  goTinViPhamTvv(sids);   // đã thành nội dung một việc (có tin riêng), đã rút → tin vi phạm thôi
}

type TuyChon = { ve?: readonly number[]; dem?: boolean; homNay?: string; trang?: Map<number, EmYThuc> };
function doiChieu(sids: readonly number[], o: TuyChon): void {
  const conn = db(), homNay = o.homNay ?? demoToday();
  const ds = conn.prepare(`SELECT v.id AS vp, v.student_id AS sid, v.cycle_id AS cid, v.reported_by AS ghi, (v.chi_nhac = 1 AND v.rut_luc IS NULL AND v.reported_on >= ?1) AS duoc,
        (s.archived_at IS NOT NULL) AS luuTru, ${CHI_NHANH_EM} AS cn, CASE WHEN v.chi_nhac = 1 THEN ${MOC} END AS moc,
        b.id AS id, b.trang_thai AS tt, b.bo_ly_do AS ly, b.han AS han, b.han_chon AS hanChon
      FROM violations v JOIN students s ON s.id = v.student_id LEFT JOIN viec_bao_ph b ON b.nhac_nho_id = v.id
      WHERE v.student_id IN (SELECT value FROM json_each(?2)) AND (b.id IS NOT NULL OR (v.chi_nhac = 1 AND v.rut_luc IS NULL AND v.reported_on >= ?1))
        AND (b.id IS NULL OR b.trang_thai = 'mo' OR (b.trang_thai = 'bo' AND b.bo_ly_do IN ('${ROI}', '${LO_TRINH}', '${LUU_TRU}')))   -- đã xong / người bỏ: không đụng
      ORDER BY v.id`).all(CHO_MAI_TU_NGAY_GHI, JSON.stringify([...new Set(sids)])) as Hang[];
  if (!ds.length || (!o.dem && !ds.some((r) => r.id != null))) return;
  if (!o.trang) xoaNho();
  const trang = o.trang ?? trangThaiYThuc([...new Set(ds.map((r) => r.sid))], homNay);
  const theoHv = new Map<number, Hang[]>();
  for (const r of ds) theoHv.set(r.sid, [...(theoHv.get(r.sid) ?? []), r]);
  const luc = nowIso();
  const moi: number[] = [], moLai: number[] = [], emDoi = new Set<number>();
  const dong = conn.prepare(`UPDATE viec_bao_ph SET trang_thai = 'bo', bo_ly_do = ?, bo_luc = ?, tra_lai_id = NULL WHERE id = ? AND trang_thai = 'mo'`);
  for (const [sid, hang] of theoHv) {
    const em = trang.get(sid);
    if (!em) continue;
    const vao = daVaoLan(em);
    const ngoai = (r: Hang) => r.cid != null && em.chuoi.length > 0 && !em.chuoi.includes(r.cid);
    const du = (r: Hang) => !!r.duoc && !vao.has(r.vp) && !ngoai(r);
    for (const r of hang) if (r.tt === 'mo' && !du(r)) { const ly = r.duoc && ngoai(r) ? LO_TRINH : ROI; dong.run(ly, luc, r.id); r.tt = 'bo'; r.ly = ly; }
    let mo = hang.find((r) => r.tt === 'mo');
    for (const r of hang) {
      if (r.tt !== 'bo' || r.luuTru || !du(r) || !(r.ly === LO_TRINH || (r.ly === ROI && o.ve?.includes(r.vp)))) continue;
      /* Về việc cũ với hạn cũ; HV đang có việc nhắc nhở mở thì theo hạn việc đó (một việc một hạn). */
      if (mo) { r.han = mo.han; r.hanChon = mo.hanChon; }
      conn.prepare(`UPDATE viec_bao_ph SET trang_thai = 'mo', bo_ly_do = NULL, bo_luc = NULL, han = ?, han_chon = ? WHERE id = ?`).run(r.han, r.hanChon, r.id);
      r.tt = 'mo'; mo ??= r; moLai.push(r.id!); emDoi.add(sid);
    }
    const cho = hang.filter((r) => r.tt !== 'mo' && !r.luuTru && du(r));
    if (!cho.length || (!mo && !(o.dem && cho.some((r) => r.moc! <= addDaysIso(homNay, -NGAY_CHO))))) continue;
    const han = mo?.han ?? hanBaoPh(homNay, 'nhac_nho'), hanChon = mo?.hanChon ?? null;
    /* N384 (N325): một việc tối đa 8 mục, mục cũ trước; phần dư chờ việc sau. Hàng về do Hoàn tác (trên) không bị giới hạn. */
    for (const r of cho.slice(0, Math.max(0, VI_PHAM_TOI_DA_LAN - hang.filter((x) => x.tt === 'mo').length))) {
      const id = r.id ?? Number(conn.prepare(`INSERT INTO viec_bao_ph (nhac_nho_id, student_id, nhan, han, han_chon, trang_thai, tao_luc) VALUES (?, ?, 'Nhắc nhở', ?, ?, 'mo', ?)`)
        .run(r.vp, sid, han, hanChon, luc).lastInsertRowid);
      /* Hàng đã rời (thu hồi, Head từ chối) dùng lại: giữ bình luận, người theo dõi; hạn và giờ tạo mới. */
      if (r.id) conn.prepare(`UPDATE viec_bao_ph SET trang_thai = 'mo', bo_ly_do = NULL, bo_luc = NULL, han = ?, han_chon = ?, tao_luc = ? WHERE id = ?`).run(han, hanChon, luc, id);
      themTheoDoiDong('bao_ph', id, [em.gvcnId], 'gvcn', null, r.cn);
      themTheoDoiDong('bao_ph', id, [r.ghi], 'gv_ghi', null, r.cn);
      moi.push(id); emDoi.add(sid);
    }
  }
  dongBoTamDung([...moi, ...moLai], null, false);   // GV đang được nhờ sửa nhắc nhở → "Chờ GV sửa"
  chotLeadBaoPh(moi);
  theoDoiVaiBaoPh({ studentIds: [...emDoi] });
}
datDongBoNhacNho((sids, o) => { dongBoNhacNho(sids, o); if (o.ve?.length) tinViPhamTvv(o.ve, true); });

/** Hàm đêm: HV của một chi nhánh đang có nhắc nhở chờ hoặc việc nhắc nhở mở (một câu) → đối chiếu cả lô. */
export function nhacNhoDem(branchId: number, homNay: string): void {
  const sids = (db().prepare(`SELECT DISTINCT v.student_id AS sid FROM violations v JOIN students s ON s.id = v.student_id LEFT JOIN viec_bao_ph b ON b.nhac_nho_id = v.id
      WHERE ((v.chi_nhac = 1 AND v.rut_luc IS NULL AND v.reported_on >= ?) OR b.trang_thai = 'mo') AND COALESCE(b.trang_thai, '') != 'xong' AND ${CHI_NHANH_EM} = ?`)
    .all(CHO_MAI_TU_NGAY_GHI, branchId) as { sid: number }[]).map((r) => r.sid);
  if (sids.length) tx(() => dongBoNhacNho(sids, { dem: true, homNay }));
}

// ---------------------------------------------------------------- tin cho TVV về vi phạm / nhắc nhở mới (N301 phần 1)

const KHOA_TIN = 'vp-tvv:';
/** Vi phạm chưa là nội dung của việc Trao đổi với PH nào (việc đó có tin riêng). */
const CHUA_VAO_VIEC = `v.rut_luc IS NULL AND NOT EXISTS (SELECT 1 FROM viec_bao_ph b WHERE b.nhac_nho_id = v.id AND b.trang_thai != 'bo')
        AND NOT EXISTS (SELECT 1 FROM measure_violations mv JOIN viec_bao_ph b ON b.measure_id = mv.measure_id WHERE mv.violation_id = v.id AND b.trang_thai != 'bo')`;
/** Các dòng tin vi phạm gửi TVV của những người trong mảng JSON `?` (chỉ mục `dedup_key` theo người). */
const TIN_CUA = `json_each(?) u JOIN notifications n ON n.user_id = u.value AND n.dedup_key >= '${KHOA_TIN}' AND n.dedup_key < 'vp-tvv;'`;
/** Người nhận của từng HV: TVV; chưa có TVV → Lead TVV gán chi nhánh (sớm nhất) → Head. ponytail: Lead nhận tin có thể khác Lead được chia việc sau này (chia theo số việc lúc sinh). */
export function nguoiNhanTin(sids: readonly number[]): Map<number, number> {
  const ds = db().prepare(`SELECT s.id, ${CHI_NHANH_EM} AS cn, CASE WHEN ${KHONG_TVV_SQL('s')} THEN NULL ELSE s.consultant_user_id END AS tvv,
        CASE WHEN ${KHONG_TVV_SQL('s')} THEN (SELECT ur.user_id FROM user_roles ur JOIN roles rl ON rl.id = ur.role_id JOIN users lu ON lu.id = ur.user_id WHERE rl.key = 'lead_consultant'
          AND ur.status = 'active' AND lu.status = 'active' AND lu.deleted_at IS NULL AND ur.branch_id = ${CHI_NHANH_EM} ORDER BY ur.created_at, ur.id LIMIT 1) END AS lead
      FROM students s WHERE s.id IN (${DS_JSON})`).all(JSON.stringify([...new Set(sids)])) as { id: number; cn: number | null; tvv: number | null; lead: number | null }[];
  return new Map(ds.flatMap((r) => { const u = r.tvv ?? r.lead ?? headCua(r.cn); return u ? [[r.id, u] as const] : []; }));
}

/**
 * Một lượt ghi → mỗi người nhận MỘT tin để biết (nhiều HV: "n HV", mở tab Ý thức của lớp). Gọi SAU khi ghi cả lượt, ngoài `baoKhiGhiViPham` (hàm đó thoát sớm khi HV Tạm dừng / GVCN tự ghi).
 * Nhắc nhở vừa vào thẳng việc đang mở đã có tin "Nội dung mới" → không báo nữa. Người ghi không tự nhận. HV khác lớp trong một lượt → một tin mỗi lớp (tin mở đúng lớp đó).
 * `lai`: vi phạm vừa được Hoàn tác ra khỏi lần xử lý → tin chưa đọc đã gỡ lúc xử lý trở lại; tin còn (đã đọc) thì thôi.
 */
export function tinViPhamTvv(ids: readonly number[], lai = false): void {
  let ds = db().prepare(`SELECT v.id, v.student_id AS sid, v.class_id AS cid, v.category, v.nhom_ds, v.chi_nhac AS nhac, v.reported_by AS ghi, g.full_name AS ghi_ten, s.full_name AS ten
      FROM violations v JOIN students s ON s.id = v.student_id LEFT JOIN users g ON g.id = v.reported_by
      WHERE v.id IN (${DS_JSON}) AND v.reported_on >= ? AND ${CHUA_VAO_VIEC} ORDER BY v.id`).all(JSON.stringify(ids), CHO_MAI_TU_NGAY_GHI) as any[];
  if (!ds.length) return;
  const nhan = nguoiNhanTin(ds.map((r) => r.sid));
  if (lai) {
    const con = new Set((db().prepare(`SELECT j.value AS id FROM ${TIN_CUA}, json_each(substr(n.dedup_key, ${KHOA_TIN.length + 1})) j`).all(JSON.stringify([...new Set(nhan.values())])) as { id: number }[]).map((r) => r.id));
    ds = ds.filter((r) => !con.has(r.id));
  }
  const nhom = new Map<string, any[]>();
  for (const r of ds) {
    const u = nhan.get(r.sid);
    const k = `${u}|${r.cid}|${r.ghi}|${r.nhac}`;   // nhắc nhở và vi phạm: hai tin, mỗi tin đúng loại
    if (u && u !== r.ghi) nhom.set(k, [...(nhom.get(k) ?? []), r]);
  }
  notifyLo([...nhom.values()].map((rs) => {
    const hv = [...new Map(rs.map((r) => [r.sid as number, r.ten as string])).entries()], mot = hv.length === 1;
    return { nhom: 'biet' as const, userId: nhan.get(rs[0].sid)!, kind: 'discipline_de_biet', entityType: mot ? 'student' : 'class', entityId: mot ? hv[0][0] : rs[0].cid,
      title: `${rs[0].nhac ? 'Nhắc nhở' : 'Vi phạm mới'} · ${mot ? hv[0][1] : `${hv.length} HV`} · ${nhanNhomViPham([...new Set(rs.flatMap((r) => nhomViPham(r)))])} · ${rs[0].ghi_ten} ghi`,
      dedupKey: KHOA_TIN + JSON.stringify(rs.map((r) => r.id)), hv: hv.map(([id]) => id), duong: mot || !rs[0].cid ? duongHoSoHocVien(hv[0][0], { tab: 'y-thuc' }) : `/hoc-vien/lop/${rs[0].cid}?tab=y-thuc` };
  }));
}

/** Tin chưa đọc mà MỌI vi phạm của nó đã xoá / rút / thành nội dung việc Trao đổi với PH (việc đó có tin riêng) → gỡ. */
function goTinViPhamTvv(sids: readonly number[]): void {
  const nguoi = [...new Set(nguoiNhanTin(sids).values())];
  if (!nguoi.length) return;
  db().prepare(`DELETE FROM notifications WHERE id IN (SELECT n.id FROM ${TIN_CUA}
      WHERE n.read_at IS NULL AND NOT EXISTS (SELECT 1 FROM json_each(substr(n.dedup_key, ${KHOA_TIN.length + 1})) j JOIN violations v ON v.id = j.value WHERE ${CHUA_VAO_VIEC}))`).run(JSON.stringify(nguoi));
}
