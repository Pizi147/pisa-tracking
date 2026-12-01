/**
 * TUYẾN QUÁ HẠN · PR-A (N125, chủ SP 02/12; spec `docs/superpowers/specs/2026-12-02-tuyen-qua-han-design.md` mục 4) — phần MÁY làm ở hàm đêm (`doiChieuSo`,
 * mỗi chi nhánh ngay sau `ghiSoViecChiNhanh`, để sổ ghi trễ trước):
 *  1. Trả lại vi phạm (việc con của Trao đổi với PH) im lặng quá 2 ngày sau hạn (`mocTuRut`):
 *     · MỘT vi phạm → máy rút: yêu cầu đóng `tu_rut` (người làm NULL), vi phạm rời lần xử lý + "không tính" (`chi_nhac = 1`, `rut_luc` — nhãn lịch sử
 *       "Đã rút · GV không phản hồi"); lần xử lý giữ bậc; Trao đổi với PH hoãn hạn một kiểu (`dongBoTamDung`). Lần còn 0 vi phạm → huỷ (mục 2).
 *     · CẢ lần xử lý → máy thu hồi qua `apDungThuHoi` (không thẻ Head). HV đã có lần sau → bậc tính lại, Head + GVCN một chuông "bậc cũ → mới" (N125 ③).
 *  2. Lần xử lý hết vi phạm (do máy rút) → `huy` (không tính bậc — N125 ②), Trao đổi với PH ĐÓNG BĂNG (`bo` · `system_huy`, chỉ xem).
 *  3. Lần `huy` quá 3 ngày (`hanTheoNgay(ngày huỷ, 3)` đã qua) → Thùng rác loại `xu_ly` (lần + Trao đổi với PH + trả lại + thẻ + tệp), giữ 30 ngày.
 *     Khôi phục: lần về như trước huỷ, Trao đổi với PH mở lại hạn `hanTheoNgay(ngày khôi phục, 3)`; vi phạm đã rút KHÔNG tự về (muốn tính thì ghi lại).
 * Mỗi mục một savepoint + try/catch — một mục lỗi không chặn mục khác, không làm hỏng đối chiếu sổ.
 */
import { DS_JSON, db, tx } from '../db.ts';
import { NGAY_HOAN_VIEC_CON, NGAY_SAU_HAN_TU_RUT, duongHoSoHocVien, hanTheoNgay, ngayTheoGioVN, nhanLoaiXuLy } from '../../../shared/domain/index.ts';
import { addDays, nowIso } from '../util.ts';
import { demoToday } from '../demoConfig.ts';
import { notify, writeAudit } from '../platform/audit.ts';
import { xoaNho } from '../platform/nguCanhRequest.ts';
import { BoChup, ghiThungRac } from '../platform/thungRac.ts';
import { purgeAttachmentsOf } from '../platform/attachments.ts';
import { headCua } from '../worklist/nguoiNhan.ts';
import { chotYeuCau } from '../duyet/yeuCau.ts';
import { CHI_NHANH_EM, dongViecTheoXuLy } from './baoPhTvv.ts';
import { NHAN_MAY_THU_HOI, dong, load } from './traLai.ts';
import { apDungThuHoi } from './xuLy.ts';
import { chotHanXuLy, trangThaiYThuc } from './trangThai.ts';
import { noteMeasureChange } from './violations.ts';

const XU_LY_CON = `('done', 'da_duyet', 'cho_duyet')`;
const tenBac = (b: number) => (b > 0 ? `bậc ${b}` : 'chưa có bậc');

/** MÁY rút một vi phạm bị trả lại (TRONG tx). */
function mayRutViPham(r: any): void {
  const vid = r.violation_id as number;
  const mids = (db().prepare(`SELECT mv.measure_id AS id FROM measure_violations mv JOIN discipline_measures m ON m.id = mv.measure_id
      WHERE mv.violation_id = ? AND m.status IN ${XU_LY_CON} ORDER BY mv.measure_id`).all(vid) as any[]).map((x) => x.id as number);
  dong(r, null, { trangThai: 'xong', ketQua: 'tu_rut' });   // Trao đổi với PH hết dừng + hoãn hạn · lịch sử · tin TVV · người theo dõi
  for (const mid of mids) {
    db().prepare('DELETE FROM measure_violations WHERE measure_id = ? AND violation_id = ?').run(mid, vid);
    noteMeasureChange(vid, mid, null, null);
  }
  db().prepare('UPDATE vi_pham_tra_lai SET rut_khoi_id = ? WHERE id = ?').run(mids[0] ?? null, r.id);
  db().prepare('UPDATE violations SET chi_nhac = 1, rut_luc = ?, updated_at = ? WHERE id = ?').run(nowIso(), nowIso(), vid);
  chotHanXuLy([r.student_id]);
  for (const mid of mids) huyNeuHetViPham(mid);
}

/** N125 ② (TRONG tx): lần xử lý (đã duyệt / đã thực hiện) không còn vi phạm nào → `huy`; Trao đổi với PH đóng băng. */
export function huyNeuHetViPham(mid: number): boolean {
  const m = db().prepare(`SELECT * FROM discipline_measures WHERE id = ? AND status IN ('done', 'da_duyet')
      AND NOT EXISTS (SELECT 1 FROM measure_violations WHERE measure_id = ?)`).get(mid, mid) as any;
  if (!m || !db().prepare(`UPDATE discipline_measures SET status = 'huy', updated_at = ? WHERE id = ? AND status = ?`).run(nowIso(), mid, m.status).changes) return false;
  dongViecTheoXuLy(mid, 'system_huy', 'Hết vi phạm — máy rút vì GV không phản hồi trả lại', null);
  chotHanXuLy([m.student_id]);
  const hv = db().prepare('SELECT student_code FROM students WHERE id = ?').get(m.student_id) as any;
  writeAudit({ actorUserId: null, action: 'discipline.huy_het_vi_pham', entityType: 'discipline_measure', entityId: mid,
    entityLabel: `${hv?.student_code ?? ''} · huỷ ${nhanLoaiXuLy(m.kind, m.custom_name)} (hết vi phạm)`, before: { status: m.status }, after: { status: 'huy' } });
  return true;
}

/** MÁY thu hồi cả lần xử lý bị trả lại (TRONG tx) — N125 ③: HV đã có lần sau → Head + GVCN một chuông bậc cũ → mới. */
function mayThuHoi(r: any, cn: number): void {
  const m = db().prepare('SELECT * FROM discipline_measures WHERE id = ?').get(r.measure_id) as any;
  const coLanSau = !!db().prepare(`SELECT 1 FROM discipline_measures WHERE student_id = ? AND id > ? AND status IN ${XU_LY_CON} LIMIT 1`).get(m.student_id, m.id);
  const bac = () => { xoaNho(); return trangThaiYThuc([m.student_id], demoToday()).get(m.student_id); };
  const truoc = coLanSau ? bac() : null;
  apDungThuHoi(null, m, r, `${NHAN_MAY_THU_HOI} trả lại`, true, 'may');   // đóng trả lại "thu hồi" (người làm NULL), Trao đổi với PH đóng / Báo lại PH
  /* Thẻ thu hồi cũ còn chờ (trước N125) của lần này — đóng theo. */
  chotYeuCau(db(), { loai: 'thu_hoi_y_thuc', doiTuongLoai: 'discipline_measure', doiTuongId: m.id }, 'tu_dong', { lyDo: NHAN_MAY_THU_HOI });
  if (!truoc) return;
  const sau = bac()!;
  const chu = `${tenBac(truoc.bac)} → ${tenBac(sau.bac)}`;
  for (const uid of new Set([headCua(cn), sau.gvcnId].filter((x): x is number => !!x))) {
    notify({ userId: uid, kind: 'discipline_de_biet', title: `Bậc Ý thức tính lại · ${r.full_name} · ${chu}`, body: `${NHAN_MAY_THU_HOI} trả lại ${nhanLoaiXuLy(m.kind, m.custom_name)}`,
      entityType: 'student', entityId: m.student_id, dedupKey: `bac-tinh-lai:${m.id}`, duong: duongHoSoHocVien(m.student_id, { tab: 'y-thuc' }) });
  }
}

/** N125 ②: lần `huy` (cùng chi nhánh) quá 3 ngày → Thùng rác loại `xu_ly` (TRONG tx). */
function vaoThungRac(m: any, cn: number): void {
  const chup = new BoChup(db());
  chup.ghiGoc('students', m.student_id);
  const ids = (sql: string, ...a: unknown[]) => JSON.stringify((db().prepare(sql).all(...a) as any[]).map((x) => x.id as number));
  const bp = ids('SELECT id FROM viec_bao_ph WHERE measure_id = ? OR bao_lai_cua = ?', m.id, m.id);
  const tl = ids('SELECT id FROM vi_pham_tra_lai WHERE measure_id = ?', m.id);
  for (const [loai, ds, bang] of [['bao_ph', bp, 'viec_bao_ph'], ['tra_lai', tl, 'vi_pham_tra_lai']] as const) {
    for (const [b, cot] of [['viec_theo_doi', 'ref_id'], ['viec_giao_lan', 'ref_id'], ['viec_han_lan', 'viec_id'], ['viec_mo_ta', 'ref_id'], ['viec_ket_qua', 'ref_id'], ['viec_khan', 'ref_id']] as const) {
      chup.chay(`DELETE FROM ${b} WHERE loai = '${loai}' AND ${cot} IN (${DS_JSON})`, ds);
    }
    chup.chay(`DELETE FROM ghi_dao WHERE loai = 'giao_viec' AND bang = '${bang}' AND doi_tuong_id IN (${DS_JSON})`, ds);
  }
  chup.chay(`DELETE FROM viec_bao_ph_lan WHERE viec_id IN (${DS_JSON})`, bp);
  chup.chay(`DELETE FROM viec_bao_ph WHERE id IN (${DS_JSON})`, bp);
  chup.chay(`DELETE FROM vi_pham_tra_lai WHERE id IN (${DS_JSON})`, tl);
  chup.chay(`DELETE FROM yeu_cau_duyet WHERE doi_tuong_loai = 'discipline_measure' AND doi_tuong_id = ?`, m.id);
  chup.chupXoa('attachments', `owner_type = 'discipline_measure' AND owner_id = ?`, m.id);
  purgeAttachmentsOf('discipline_measure', m.id, null, chup.tep);
  chup.chay('DELETE FROM measure_violations WHERE measure_id = ?', m.id);
  chup.chay(`DELETE FROM discipline_measures WHERE id = ? AND status = 'huy'`, m.id);
  const hv = db().prepare('SELECT full_name, student_code FROM students WHERE id = ?').get(m.student_id) as any;
  const nhan = [nhanLoaiXuLy(m.kind, m.custom_name), hv?.full_name, hv?.student_code].filter(Boolean).join(' · ');
  const rac = ghiThungRac(db(), { loai: 'xu_ly', doiTuongId: m.id, nhan, hocVienId: m.student_id, branchId: cn, nguoi: null, chup });
  writeAudit({ actorUserId: null, action: 'discipline.vao_thung_rac', entityType: 'discipline_measure', entityId: m.id, entityLabel: `${hv?.student_code ?? ''} · ${nhan}`,
    before: { status: 'huy' }, after: { thungRacId: rac } });
}

/**
 * Khôi phục lần `huy` từ Thùng rác (TRONG tx của `khoiPhucMuc`, `id` = id sau ánh xạ): lần về đã thực hiện / đã duyệt chờ thực hiện; Trao đổi với PH đóng băng mở lại
 * với hạn `hanTheoNgay(hôm nay, 3)` (ghi `viec_han_lan` — máy tính lại). Vi phạm đã rút không tự về.
 */
export function khoiPhucXuLyHuy(id: number, nguoi: number): void {
  const m = db().prepare('SELECT student_id FROM discipline_measures WHERE id = ?').get(id) as any;
  if (!m) return;
  db().prepare(`UPDATE discipline_measures SET status = CASE WHEN performed_on IS NOT NULL THEN 'done' ELSE 'da_duyet' END, updated_at = ? WHERE id = ? AND status = 'huy'`).run(nowIso(), id);
  const han = hanTheoNgay(demoToday(), NGAY_HOAN_VIEC_CON);
  for (const b of db().prepare(`SELECT id, COALESCE(han_chon, han) AS cu FROM viec_bao_ph WHERE measure_id = ? AND trang_thai = 'bo' AND bo_ly_do = 'system_huy'`).all(id) as any[]) {
    db().prepare(`UPDATE viec_bao_ph SET trang_thai = 'mo', bo_ly_do = NULL, bo_ly_do_chu = NULL, bo_boi = NULL, bo_luc = NULL, han_chon = ? WHERE id = ?`).run(han, b.id);
    db().prepare('INSERT INTO viec_han_lan (loai, viec_id, han_cu, han_moi, mac_dinh, boi, luc) VALUES (?,?,?,?,2,?,?)').run('bao_ph', b.id, b.cu, han, nguoi, nowIso());
  }
  chotHanXuLy([m.student_id]);
}
export const GHI_CHU_KHOI_PHUC_XU_LY = 'Vi phạm đã rút không tự về — muốn tính thì ghi lại vi phạm.';

/**
 * Hàm đêm, MỘT chi nhánh (`doiChieuSo`, sau `ghiSoViecChiNhanh`). Hai câu chọn (trả lại quá mốc · lần `huy` quá 3 ngày) + ghi theo mục. Trả số mục.
 */
export function tuyenQuaHanChiNhanh(cn: number, homNay = demoToday()): { rut: number; thuHoi: number; rac: number; loi: number } {
  const kq = { rut: 0, thuHoi: 0, rac: 0, loi: 0 };
  const traLai = db().prepare(`SELECT t.id FROM vi_pham_tra_lai t JOIN students s ON s.id = t.student_id
      WHERE t.trang_thai = 'mo' AND COALESCE(t.han_chon, t.han) < ? AND ${CHI_NHANH_EM} = ? ORDER BY t.id`).all(addDays(homNay, -NGAY_SAU_HAN_TU_RUT), cn) as { id: number }[];
  for (const x of traLai) {
    try {
      tx(() => {
        const r = load(x.id);
        if (r.trang_thai !== 'mo') return;
        if (r.violation_id) { mayRutViPham(r); kq.rut += 1; } else { mayThuHoi(r, cn); kq.thuHoi += 1; }
      });
    } catch (e) { kq.loi += 1; console.error('[tuyen-qua-han] trả lại', x.id, e); }
  }
  /* Ngày huỷ = `updated_at` (lần `huy` chỉ xem — không đường nào sửa) theo giờ VN; quá 3 ngày ⇔ ngày huỷ + 2 < hôm nay. Lọc ngày ở JS (ít dòng `huy`). */
  const huy = (db().prepare(`SELECT m.* FROM discipline_measures m JOIN students s ON s.id = m.student_id WHERE m.status = 'huy' AND ${CHI_NHANH_EM} = ?`).all(cn) as any[])
    .filter((m) => hanTheoNgay(ngayTheoGioVN(m.updated_at) ?? m.updated_at.slice(0, 10), 3) < homNay);
  for (const m of huy) {
    try { tx(() => vaoThungRac(m, cn)); kq.rac += 1; } catch (e) { kq.loi += 1; console.error('[tuyen-qua-han] thùng rác', m.id, e); }
  }
  return kq;
}
