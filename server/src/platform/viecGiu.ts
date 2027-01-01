/**
 * Đợt 77e, hộp chuyển HV, lớp, việc: đọc MỘT lần lúc mở, CHỈ ĐỌC. Mỗi việc ghi `cho` = chỗ quyết người nhận (HV, phần của lớp, việc riêng) và `san` = ai nhận khi chỗ đó để trống;
 * web tự cộng theo lựa chọn (`tinhViec`). Người nhận khi để trống lấy từ chính hàm luật lúc lưu; luật không chốt được một người thì ghi nhãn chung, không đoán tên.
 * Phép kiểm 77e-40 so với kết quả lưu thật ở bốn cửa: đổi luật người nhận mà quên ở đây thì đỏ.
 */
import { DS_JSON, db } from '../db.ts';
import { TEN_VIEC_NHAN_TIN, hanNhanTin, hanViecBanGiaoGv, kyHieuKyNang, type LopSeGiao, type ViecGiu, type XemChuyen } from '../../../shared/domain/index.ts';
import { demoToday } from '../demoConfig.ts';
import { nhanNhomViec } from '../worklist/mywork.ts';
import { adminNhan, headCua, nguoiO } from '../worklist/nguoiNhan.ts';
import { DAU_ADMIN } from '../worklist/tuyenLe.ts';
import { boChonNhanTin, cvxlCacLop, viecDoiGvMo } from '../classes/lienPhongBan.ts';
import { PA_KHONG_THEO_CHU, chuTheoLopLo, kyCuoiXong } from '../cases/hanChuyenLop.ts';
import { oCuaHangMuc } from '../cases/owner.ts';
import { viecCuaNguoi } from './viecKhiXoa.ts';

export type PhanGiu = { lop: number; ct: string | null; cn: number | null; khoa: string };
type Nguon = { userId: number; hv: readonly { id: number; cn: number | null }[]; phan: readonly PhanGiu[]; /** Đổi TVV, thay GV: người cũ vẫn làm, việc không theo HV, lớp đang đổi thì không kể. */ doi: boolean;
  /** Vai còn lại sau khi lưu phủ chi nhánh. */ con: (vai: ReadonlySet<string>, cn: number | null) => boolean };

const CHUA = 'Chưa có người', LAM_THAY = 'Head làm thay', CHO_MOI = 'Chờ người mới', CUNG_VAI = 'Người cùng vai', CHUNG = 'Head hoặc Lead TVV nhận';
const THEO_HV = new Set(['bao_ph_yt', 'bo_sung_ho_so', 'buoc_tiep', 'phoi_hop_tvv', 'thi_that']);
/** Việc theo lớp để trống thì về ai; không có ở đây = Head. */
const TRONG_LOP: Record<string, string> = { cause: CHUA, ghi_nhan_xet: CHUA, xac_nhan_pa: CHUA, xem_nx_s: CHUA, ghi_ket_qua_pa: LAM_THAY, ban_giao: CHO_MOI, nhan_case: CHO_MOI, bao_cao_ph: 'GV của lớp' };
/** Người viết Báo cáo PH tính theo số tuần dạy của từng GV, không theo ô vừa chọn: chỉ ghi nhãn chung. */
const GV_LOP = TRONG_LOP.bao_cao_ph;
/** Việc của một vai: người giữ vai đó làm, không theo HV, lớp của người nghỉ. */
const THEO_VAI: Record<string, readonly string[]> = { meeting_xep_lich: ['scheduler'], nhan_tin: ['scheduler'], meeting_ket_qua: ['branch_director', 'cx'], bc_ph_dot: ['manager'], chot_len_ft: ['manager'], ky_vong_dau_ra: ['manager'], missing_data: ['manager'] };
/** Thay GV (người cũ vẫn làm): việc người cũ làm nốt, không theo GV mới. */
const LAM_NOT = new Set(['score', 'yt_xu_ly', 'ban_giao', 'bao_cao_ph']);
const VAI_TVV = new Set(['consultant', 'lead_consultant', 'manager', 'system_admin']), VAI_LOP = new Set(['teacher', 'manager', 'system_admin']);
const MOI_VAI = new Set(['manager', 'system_admin', 'teacher', 'consultant', 'lead_consultant', 'branch_director', 'office_admin', 'scheduler', 'cx']), VAI_HEAD = new Set(['manager', 'system_admin']);

export function viecGiu({ userId, hv, phan, doi, con }: Nguon): XemChuyen['viec'] {
  const hvGiu = new Map(hv.map((h) => [h.id, h.cn])), oLop = new Map<number, PhanGiu[]>();
  for (const o of phan) (oLop.get(o.lop) ?? oLop.set(o.lop, []).get(o.lop)!).push(o);
  const tenCan = new Set<number>(), ai = (u: number | null): string => { if (u === null) return CHUA; tenCan.add(u); return `#${u}`; };
  /** Head nhận sau khi người này nghỉ: đúng người `headCua` trả; chính người này đang là người đó thì chỉ chắc khi chi nhánh còn một Head khác. */
  const veHead = (cn: number | null): string => {
    const h = headCua(cn), khac = nguoiO('manager', cn).filter((u) => u !== userId);
    return h !== null && h !== userId ? ai(h) : khac.length === 1 ? ai(khac[0]) : CHUNG;
  };
  const veTvv = (cn: number | null): string => {
    const lead = nguoiO('lead_consultant', cn).filter((u) => u !== userId);
    return lead.length === 1 ? ai(lead[0]) : lead.length ? CHUNG : veHead(cn);
  };
  const veVai = (vai: readonly string[], cn: number | null): string => {
    if (vai[0] === 'manager') return veHead(cn);
    /* Không ai cùng vai ở chi nhánh thì người chi nhánh khác nhận. */
    const ds = [...new Set(vai.flatMap((v) => nguoiO(v, cn)))].filter((u) => u !== userId);
    return ds.length === 1 ? ai(ds[0]) : CUNG_VAI;
  };
  /** Phần đang giữ mà việc thuộc về: đúng ô của kỹ năng `mon`, không biết mã thì theo ký hiệu `kn`, không kỹ năng nào thì GVCN. */
  const khoaPhanCua = (lop: number | null, ds: readonly string[], kn: readonly string[] = []): string[] => {
    const o = lop === null ? [] : oLop.get(lop) ?? [], gvcn = o.filter((x) => x.khoa === 'gvcn');
    const mon = ds.length ? ds.flatMap((s) => { const k = oCuaHangMuc(s).find((q) => o.some((x) => x.khoa === q)); return o.filter((x) => x.khoa === k); })
      : o.filter((x) => x.khoa !== 'gvcn' && kyHieuKyNang(x.ct, x.khoa).some((k) => kn.includes(k)));
    return (mon.length ? mon : gvcn.length || ds.length ? gvcn : o).map((x) => `p:${x.lop}|${x.khoa}`);
  };
  const viec = viecCuaNguoi(userId), idCase = JSON.stringify([...new Set(viec.flatMap((v) => v.caseId ?? []))]);
  const monCase = new Map(idCase === '[]' ? [] : (db().prepare(`SELECT id, category FROM sos_cases WHERE id IN (${DS_JSON}) AND category IS NOT NULL`).all(idCase) as { id: number; category: string }[]).map((r) => [r.id, r.category]));
  /* Lớp có GV khác, kể cả GV cũ: người viết tính theo tuần đã dạy. */
  const coGv = new Set((db().prepare(`SELECT DISTINCT ta.class_id AS l FROM teacher_assignments ta JOIN users u ON u.id = ta.user_id AND u.status = 'active' WHERE ta.class_id IN (${DS_JSON}) AND ta.user_id != ?`).all(JSON.stringify([...new Set(viec.flatMap((v) => (v.group === 'bao_cao_ph' && v.classId ? [v.classId] : [])))]), userId) as { l: number }[]).map((r) => r.l));
  const dong: ViecGiu[] = [], theoHv = new Map<number, number>();
  for (const v of viec) {
    const em = v.studentId ? [v.studentId] : [...v.emIds ?? []], cn = v.cn ?? (em.length ? hvGiu.get(em[0]) ?? null : null);
    for (const id of em) if (hvGiu.has(id)) theoHv.set(id, (theoHv.get(id) ?? 0) + 1);
    const nhan = nhanNhomViec(v.group), tre = v.urgency === 'overdue' ? 1 : 0;
    const them = (cho: string[], san: string, chung?: string) => dong.push({ nhan, so: 1, tre, cho, san, ...(chung ? { chung } : {}) });
    if (THEO_HV.has(v.group)) {
      const cua = em.filter((id) => hvGiu.has(id));
      if (cua.length) them(cua.map((id) => `h:${id}`), doi ? '' : veTvv(hvGiu.get(cua[0]) ?? cn)); else if (!doi && !con(VAI_TVV, cn)) them([], CHUNG);
    } else if (THEO_VAI[v.group]) { if (!doi && !con(new Set([...THEO_VAI[v.group], ...VAI_HEAD]), cn)) them([], v.group === 'bc_ph_dot' ? CUNG_VAI : veVai(THEO_VAI[v.group], cn)); }
    else if (v.group === 'mgmt') { if (!doi && !con(MOI_VAI, cn)) them([`v:${cn ?? ''}`], v.tieuDe.startsWith(DAU_ADMIN) ? 'Dừng' : veHead(cn)); }
    else if (!doi || !(LAM_NOT.has(v.group) || v.key.startsWith('phoi_hop_viec:'))) {
      const cho = khoaPhanCua(v.classId, v.kns ?? (monCase.has(v.caseId ?? 0) ? [monCase.get(v.caseId!)!] : []), v.kyNang);
      const san = v.group === 'no_plan' && nguoiO('manager', cn).filter((u) => u !== userId).length > 1 ? LAM_THAY : v.group === 'bao_cao_ph' && !coGv.has(v.classId ?? 0) ? veHead(cn) : TRONG_LOP[v.group] ?? veHead(cn);
      if (cho.length || (!doi && !con(VAI_LOP, cn))) them(cho, doi ? '' : san, v.group === 'bao_cao_ph' ? GV_LOP : undefined);
    }
  }
  /* Case, PA đứng tên người này, kể cả cái không thành việc hôm nay. PA của Case đang giữ đi theo Case nên không kể; Bổ trợ, Tự học thì có người dạy riêng. */
  const casePa: ViecGiu[] = [], cnEm = `COALESCE(c.branch_id, s.branch_id)`;
  const rows = db().prepare(`WITH d(k, cid, kind, sid, category, giu) AS (
      SELECT 'Case', sc.id, NULL, COALESCE(sc.student_id, a.student_id), sc.category, 1 FROM sos_cases sc LEFT JOIN assessment_attempts a ON a.id = sc.attempt_id WHERE sc.owner_user_id = ?1 AND sc.status != 'done'
      UNION ALL SELECT 'PA', sc.id, iv.kind, COALESCE(sc.student_id, a.student_id), sc.category, sc.owner_user_id = ?1 AND sc.status != 'done' FROM case_interventions iv JOIN sos_cases sc ON sc.id = iv.case_id LEFT JOIN assessment_attempts a ON a.id = sc.attempt_id
        WHERE iv.performer_user_id = ?1 AND iv.status IN ('planned', 'started')
      UNION ALL SELECT 'moi', sc.id, NULL, COALESCE(sc.student_id, a.student_id), sc.category, 0 FROM viec_han_lan h JOIN sos_cases sc ON sc.id = h.viec_id LEFT JOIN assessment_attempts a ON a.id = sc.attempt_id WHERE h.loai IN ('cho_chuyen', 'cho_nhan') AND h.nguoi_moi = ?1 AND sc.status != 'done')
    SELECT d.*, c.id AS lop, ${cnEm} AS cn, h.loai AS giuLoai, h.ngay, h.nguoi_moi AS chon, (SELECT e2.class_id FROM enrollments e2 WHERE e2.student_id = d.sid AND e2.status IN ('active', 'paused') ORDER BY e2.id DESC LIMIT 1) AS lopNhan FROM d LEFT JOIN students s ON s.id = d.sid LEFT JOIN enrollments e ON e.id = (SELECT MAX(id) FROM enrollments WHERE student_id = d.sid AND status = 'active') LEFT JOIN classes c ON c.id = e.class_id
    LEFT JOIN viec_han_lan h ON h.viec_id = d.cid AND h.loai IN ('cho_chuyen', 'cho_khep', 'cho_nhan') AND d.k = 'Case'`)
    .all(userId) as { k: string; cid: number; kind: string | null; category: string | null; giu: number; lop: number | null; cn: number | null; giuLoai: string | null; ngay: string | null; chon: number | null; lopNhan: number | null }[];
  /* Đợt 79c: Case đã xong kỳ cuối thì lúc lưu mời ngay GV đúng môn của lớp, không có thì GVCN (`banGiaoCaseCho`); còn kỳ thì Head làm thay. */
  const caseTha = doi ? [] : rows.filter((r) => r.k === 'Case' && r.giuLoai !== 'cho_khep'), xongKy = kyCuoiXong(caseTha.map((r) => ({ caseId: r.cid, moc: r.ngay ?? demoToday() }))), chuLop = chuTheoLopLo(caseTha.filter((r) => xongKy.has(r.cid)).map((r) => r.lopNhan), userId);
  const veCase = (r: (typeof rows)[number]): { san: string; du?: string } => {
    if (!xongKy.has(r.cid) || !caseTha.includes(r)) return { san: LAM_THAY };
    const mon = (r.giuLoai === 'cho_chuyen' ? r.chon : null) ?? chuLop(r.lopNhan, r.category, true), u = mon ?? chuLop(r.lopNhan, r.category);
    return { san: u === null ? LAM_THAY : ai(u), ...(mon === null ? { du: `p:${r.lopNhan}|gvcn` } : {}) };
  };
  for (const r of rows) {
    if (r.k === 'PA' && r.giu && !PA_KHONG_THEO_CHU.has(r.kind!)) continue;
    const cho = r.k === 'moi' ? [] : khoaPhanCua(r.lop, r.category ? [r.category] : []);
    if (!cho.length && (doi || con(VAI_LOP, r.cn))) continue;
    casePa.push({ nhan: r.k === 'PA' ? 'PA' : 'Case', so: 1, tre: 0, cho, ...(r.k === 'moi' ? { san: CHO_MOI } : doi ? { san: '' } : r.k === 'Case' ? veCase(r) : { san: veHead(r.cn) }) });
  }
  const ten = tenNguoi([...tenCan]), xong = (ds: readonly ViecGiu[]): ViecGiu[] => {
    const m = new Map<string, ViecGiu>();
    for (const d of ds) { const san = d.san.startsWith('#') ? ten.get(Number(d.san.slice(1))) ?? CHUA : d.san, k = JSON.stringify([d.nhan, d.cho, san, d.chung, d.du]), co = m.get(k); if (co) { co.so += d.so; co.tre += d.tre; } else m.set(k, { ...d, san }); }
    return [...m.values()];
  };
  return { ds: xong(dong), casePa: xong(casePa), theoHv: [...theoHv] };
}
const tenNguoi = (ids: readonly number[]) => new Map(ids.length ? (db().prepare(`SELECT id, full_name AS ten FROM users WHERE id IN (${DS_JSON})`).all(JSON.stringify(ids)) as { id: number; ten: string }[]).map((r) => [r.id, r.ten]) : []);

/** Việc BPXL, Admin, người bàn giao sẽ có khi GV của lớp đổi: chọn người như hộp Lưu của Phân công GV (`xemTruocLuu`), chỉ đọc. `nghi`: người cũ nghỉ nên không ai viết bàn giao. */
export function lopSeGiao(boi: number, userId: number, phan: readonly PhanGiu[], nghi: boolean): LopSeGiao[] {
  const lops = [...new Map(phan.map((o) => [o.lop, o])).values()];
  if (!lops.length) return [];
  const homNay = demoToday(), ids = lops.map((l) => l.lop), mo = viecDoiGvMo(ids), chon = boChonNhanTin(cvxlCacLop(ids.filter((l) => !mo.has(l))));
  const adminCn = new Map<number | null, number>(), ds = lops.map((l) => {
    const bpxl = mo.has(l.lop) ? mo.get(l.lop)!.giu : chon(l.lop, l.cn);
    const admin = adminNhan(l.cn, { tru: [boi, bpxl, userId], giu: [adminCn.get(l.cn)] });
    if (admin) adminCn.set(l.cn, admin);
    return { lop: l.lop, bpxl, admin, mot: nguoiO('office_admin', l.cn).length < 2, viet: nghi ? null : userId };
  });
  const ten = tenNguoi([...new Set(ds.flatMap((d) => [d.bpxl, d.admin, d.viet]).filter((u): u is number => u !== null))]), han = hanNhanTin('BPXL', homNay, homNay);
  const dong = (viec: string, vai: string, u: number | null, h: string) => (u !== null && ten.has(u) ? [{ viec, vai, nguoi: [ten.get(u)!], han: h }] : []);
  return ds.map((d) => ({ lop: d.lop, motAdmin: d.mot, doi: [...dong(TEN_VIEC_NHAN_TIN.doi_gv, 'BPXL', d.bpxl, han), ...dong(TEN_VIEC_NHAN_TIN.doi_gv, 'Admin', d.admin, han)], banGiao: dong('Bàn giao', 'GV', d.viet, hanViecBanGiaoGv(homNay, homNay)) }));
}
