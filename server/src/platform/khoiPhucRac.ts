import { laTuGiao } from '../worklist/hieuLuc.ts';
import { db, tx } from '../db.ts';
import { badRequest, conflict, forbidden } from '../util.ts';
import { PERMISSIONS, kyNangViPham, nhanNhomViPham, nhomViPham, tachTenMoTa, tenMon } from '../../../shared/domain/index.ts';
import { can, require_, type Principal } from '../permissions.ts';
import { TOI_DA_PA_CHAY, dongBoTrangThaiCase, soPaDangChay } from '../cases/sosState.ts';
import { thoiChoKhiKhoiPhuc } from '../cases/chonKyNang.ts';
import { type CaseLucXoa, caseChuaDoi, dongLaiCase } from '../cases/hoanTacKetQua.ts';
import { cachXoaCase, caseXoaPhaiXin, kiemXemCase, loadCase, quyenXoaKetQua, quyenXoaPa } from '../cases/cases.ts';
import { EDIT_VIOLATION_MESSAGE, canEditViolation, canManageDiscipline, laLanLoTrinhCu, requireViewStudent } from '../yThuc/access.ts';
import { GHI_CHU_KHOI_PHUC_XU_LY, khoiPhucXuLyHuy } from '../yThuc/tuyenQuaHan.ts';
import { chotHanXuLy } from '../yThuc/trangThai.ts';
import { khoiPhucTraLaiKhiXoa, type TraLaiKhiXoa } from '../yThuc/traLai.ts';
import { veViecBaoPh, type RoiBoSung } from '../yThuc/baoPhTvv.ts';
import { giuMoTaMay } from '../yThuc/xuLy.ts';
import { ownerAccess } from './attachments.ts';
import { quyenXoaViec } from '../worklist/mgmttasks.ts';
import { sauKhoiPhucKhung, suaDuocKhung } from '../worklist/khungLap.ts';
import { khungTuChuoi } from '../migrate/prDot98.ts';
import { dongBoKhungChuyenLop } from '../classes/lienPhongBan.ts';
import { dongBoViecChinh } from '../worklist/tuyenChinh.ts';
import { kiemKhoiPhucBanGiao } from '../classes/xoaBanGiao.ts';
import { moiHanThe } from '../duyet/yeuCau.ts';
import { ghiSoLuot } from '../phanTich/soNghiaVu.ts';
import { datMaTheoLoTrinh } from '../migrate/prDot69.ts';
import { GIU_NGAY, docKetQuaDaXoa, docMucRac, duCot, khoiPhucMuc, kiemGoc, mocRac, theTrongRac, type DuLieuRac, type MucRac } from './thungRac.ts';

/**
 * Q-RL2a — quyền + đồng bộ khi KHÔI PHỤC một mục thùng rác. Quyền như thao tác GỐC, xét theo bản ghi cha HIỆN TẠI (đã so dấu nhận diện — `kiemGoc`):
 * Case / PA: người xoá thẳng được (N37 `cachXoaCase` / `quyenXoaPa` = 'ngay' — Case hệ thống, PA quy chế: chỉ QL); vi phạm: người ghi · GVCN · Quản lý
 * của học viên · người xoá (N406 ②); tệp: quyền gỡ tệp của bản ghi chủ.
 * Danh sách "Đã xoá" (Quản trị) chỉ hiện mục người xem khôi phục được (Quản trị: mọi mục, kể cả đã khôi phục / hết hạn).
 */
const BANG_CHINH: Record<MucRac['loai'], string> = { case: 'sos_cases', pa: 'case_interventions', ket_qua_pa: 'case_followups', vi_pham: 'violations', tep: 'attachments', hoc_vien: 'students', lop: 'classes',
  tutor: 'tutors', nhan_xet_tutor: 'tutor_nhan_xet', viec: 'tasks', xu_ly: 'discipline_measures', ban_giao: 'classes', khung_lap: 'khung_lap' };
const duLieu = (m: MucRac) => JSON.parse(m.du_lieu) as DuLieuRac;
const dongGoc = (m: MucRac, bang: string): any => { const d = duLieu(m).ban.find((b) => b.k === 'xoa' && b.bang === bang)?.dong[0]; return d && duCot(db(), bang, d); };

/** N636: khôi phục được Case đã xoá = xoá ngay được Case đó; xét trên bản chụp: lớp lúc xoá, HV + kỹ năng + nguồn, PA xoá cùng mục. Case phải xin xoá thì chỉ hỏi quyền duyệt (khỏi đọc quyền sửa Case). */
export const khoiPhucDuocCase = (p: Principal, sc: any, pas: readonly any[], lop: number | null, hv: number | null): boolean =>
  caseXoaPhaiXin(sc, pas) ? can(p, PERMISSIONS.CASE_APPROVE, { classId: lop, studentId: sc.student_id ?? hv }) : cachXoaCase(p, { ...sc, eff_student_id: sc.student_id ?? hv, class_id: lop }, pas) === 'ngay';

/** Khung trong bản chụp + người nhận, người theo dõi của việc chính, đủ để xét quyền (`suaDuocKhung`). */
const khungTrongRac = (m: MucRac) => {
  const k = dongGoc(m, 'khung_lap'), { ban } = duLieu(m), dong = (bang: string): any[] => ban.flatMap((b) => (b.bang === bang && b.k === 'xoa' ? b.dong : [])), chinh = dong('khung_lap_viec').find((d) => d.chinh);
  return { ...k, created_by: k.tao_boi, tuyen_loai: null, assignee_user_id: chinh?.assignee_user_id ?? null, theoDoi: dong('khung_lap_nguoi').filter((d) => d.viec_id === chinh?.id).map((d) => d.user_id) as number[] };
};
function kiemQuyen(p: Principal, m: MucRac): void {
  if (m.loai === 'tutor' || m.loai === 'nhan_xet_tutor') {
    /* N472: trang Tutor đã bỏ, mục xoá trước đó vẫn khôi phục được — Quản trị cả hai loại (người ghi nhận xét có thể đã hết vai); N244 ④: Head khôi phục tutor mình đã xoá. */
    if (m.loai === 'tutor' && m.xoa_boi === p.userId && p.roleKeys.includes('manager')) return;
    require_(p, PERMISSIONS.ADMIN_CONFIG, { anyScope: true }, 'Chỉ Quản trị khôi phục được.');
  } else if (m.loai === 'viec') {
    /* R2 C8: như Xoá việc vận hành — người tạo hoặc Head / Quản trị / CX của chi nhánh (`quyenXoaViec`). */
    if (!quyenXoaViec(p, dongGoc(m, 'tasks'))) throw forbidden('Chỉ người giao hoặc Head của chi nhánh khôi phục được việc này.');
  } else if (m.loai === 'khung_lap') {
    /* Đợt 98: như Xoá việc lặp — người giao, lãnh đạo chi nhánh. */
    const k = khungTrongRac(m);
    if (!suaDuocKhung(p, k, k.theoDoi.includes(p.userId))) throw forbidden('Chỉ người giao hoặc Head của chi nhánh khôi phục được việc lặp này.');
  } else if (m.loai === 'ban_giao') {
    kiemKhoiPhucBanGiao(p, duLieu(m), m.doi_tuong_id);   // N153 ③
  } else if (m.loai === 'lop') {
    /* DUONG-LUI-2 (B1-02): như Xoá lớp trống (`class.edit`) — lớp đã không còn nên xét theo chi nhánh lúc xoá. */
    require_(p, PERMISSIONS.CLASS_EDIT, { branchId: m.branch_id }, 'Chỉ Head chi nhánh của lớp này hoặc Quản trị hệ thống mới khôi phục được lớp.');
  } else if (m.loai === 'hoc_vien') {
    /* Q-RL2b: như Xoá học viên (`CYCLE_EDIT` — Quản lý của em / Quản trị); em đã không còn nên xét theo lớp cuối / chi nhánh lúc xoá. */
    require_(p, PERMISSIONS.CYCLE_EDIT, m.class_id ? { classId: m.class_id } : { branchId: m.branch_id }, 'Chỉ Head của học viên này hoặc Quản trị hệ thống mới khôi phục được học viên.');
  } else if (m.loai === 'case') {
    const sc = dongGoc(m, 'sos_cases');
    const pas = duLieu(m).ban.filter((b) => b.k === 'xoa' && b.bang === 'case_interventions').flatMap((b) => b.dong);
    if (!khoiPhucDuocCase(p, sc, pas, m.class_id, m.hoc_vien_id)) {
      throw forbidden('Chỉ Head hoặc người xoá được Case này mới khôi phục được.');
    }
  } else if (m.loai === 'pa') {
    const c = loadCase(dongGoc(m, 'case_interventions').case_id);   // Case HIỆN TẠI (đã so dấu — đúng Case lúc xoá)
    if (quyenXoaPa(p, dongGoc(m, 'case_interventions'), c) !== 'ngay') throw forbidden('Chỉ Head hoặc người xoá được PA này mới khôi phục được.');
  } else if (m.loai === 'ket_qua_pa') {
    /* VIEC-SAU-LOGIC: như Xoá kết quả PA (`quyenXoaKetQua` = 'ngay') theo PA HIỆN TẠI; xoá lần GẦN NHẤT (PA đã về trước) mà PA đã ghi lần mới → không khôi phục (PA đã đi tiếp). */
    const f = dongGoc(m, 'case_followups');
    const iv = db().prepare('SELECT * FROM case_interventions WHERE id = ?').get(f.intervention_id) as any;
    /* Đợt 62b (N539 ⑥): người xoá khôi phục được mục mình xoá, khi còn xem được Case (như vi phạm, N406 ②). */
    if (m.xoa_boi === p.userId) kiemXemCase(p, iv.case_id);
    else if (quyenXoaKetQua(p, iv, loadCase(iv.case_id)) !== 'ngay') throw forbidden('Chỉ Head hoặc người xoá được kết quả PA này mới khôi phục được.');
    const paDaDao = duLieu(m).ban.some((b) => b.k === 'sua' && b.bang === 'case_interventions');   // lần xoá đã đưa PA về trước lần ghi
    /* So theo lúc ghi, không theo id: id đã xoá có thể được lần ghi mới dùng lại (không AUTOINCREMENT). */
    if (paDaDao && db().prepare('SELECT 1 FROM case_followups WHERE intervention_id = ? AND created_at >= ? LIMIT 1').get(iv.id, m.xoa_luc)) {
      throw conflict('PA đã có kết quả ghi sau — không khôi phục được kết quả cũ này.');
    }
    /* Rà bảo mật #957 (P1): PA đã đổi sau lúc xoá (Sửa PA, Kết thúc, huỷ…) → không ghi đè bằng bản lúc xoá. */
    if (paDaDao && iv.updated_at > m.xoa_luc) {
      throw conflict('PA đã thay đổi sau khi xoá kết quả — không khôi phục được; ghi lại kết quả nếu cần.');
    }
  } else if (m.loai === 'xu_ly') {
    /* N125 ②: như sửa lần xử lý — GVCN lớp em / Head (`discipline.manage`) theo em HIỆN TẠI. */
    const x = dongGoc(m, 'discipline_measures');
    requireViewStudent(p, x.student_id);
    if (!canManageDiscipline(p, x.student_id)) throw forbidden('Chỉ GVCN lớp HV đang học hoặc Head khôi phục được lần xử lý này.');
  } else if (m.loai === 'vi_pham') {
    const v = dongGoc(m, 'violations');
    requireViewStudent(p, v.student_id);
    /* N406 ②: người xoá khôi phục được mục mình xoá, khi còn xem được HV. */
    if (m.xoa_boi !== p.userId && !canEditViolation(p, v)) throw forbidden(EDIT_VIOLATION_MESSAGE);
  } else {
    const a = dongGoc(m, 'attachments');
    const q = ownerAccess(a.owner_type, a.owner_id);
    if (q.requireRemove) q.requireRemove(p, a.uploaded_by); else q.requireEdit(p);
  }
}
/** Gốc còn đúng + có quyền (danh sách chỉ đọc — lỗi nào cũng là "không khôi phục được"). */
const coQuyen = (p: Principal, m: MucRac) => { try { kiemGoc(db(), duLieu(m)); kiemQuyen(p, m); return true; } catch { return false; } };

export function khoiPhucRac(p: Principal, id: number): { ok: true; loai: string; doiTuongId: number; ghiChu?: string; maMoi?: string; /** Đợt 53c: kết quả về nhưng Case vẫn mở (đã có thay đổi sau lúc xoá). */ caseMo?: true; /** Vi phạm: người này xoá lại được (Hoàn tác khôi phục). */ xoaLaiDuoc?: boolean } {
  const m = docMucRac(id);
  if (!m.het_han_luc && !m.khoi_phuc_luc) {
    kiemGoc(db(), duLieu(m));   // trước quyền: quyền xét theo bản ghi cha — phải đúng bản ghi lúc xoá
    kiemQuyen(p, m);
  }
  const caseXong = m.loai === 'ket_qua_pa' ? duLieu(m).phu?.caseXong as CaseLucXoa | undefined : undefined;
  /* Hỏi "chưa ai đổi Case" trong CÙNG giao dịch với lúc đóng lại: hỏi trước BEGIN thì người khác sửa Case đúng lúc đó bị ghi đè. */
  const trongTx = <T>(fn: () => T): T => (caseXong ? tx(fn) : fn());
  const moiId = trongTx(() => { const dongDuoc = !!caseXong && caseChuaDoi(caseXong); return khoiPhucMuc(p.userId, m, BANG_CHINH[m.loai], (conn, anh) => {
    const daDong = dongDuoc && dongLaiCase(caseXong!, p.userId);
    moiHanThe(theTrongRac(m, anh));
    ghiSoLuot([...(anh.get('assessment_attempts')?.values() ?? [])] as number[]);   // Đợt 55b: MT về thì dòng ở sổ nghĩa vụ về theo
    if (m.loai === 'case') thoiChoKhiKhoiPhuc(Number(anh.get('sos_cases')?.get(m.doi_tuong_id) ?? m.doi_tuong_id));   // Đợt 41b
    const lanVe = anh.get('discipline_measures');   // Đợt 69: cả khi về theo HV
    if (lanVe?.size) datMaTheoLoTrinh(conn, [...lanVe.values()]);
    if (m.loai === 'xu_ly') khoiPhucXuLyHuy(m.id, Number(anh.get('discipline_measures')?.get(m.doi_tuong_id) ?? m.doi_tuong_id));
    if (m.loai === 'pa') {
      /* K6-05 · A18: cùng phép kiểm Thêm PA (N157 — tối đa 3 PA đang chạy), sau khi chép lại, trong giao dịch: vượt trần → huỷ cả lần khôi phục, nói lý do. */
      const caseId = dongGoc(m, 'case_interventions').case_id;
      if (soPaDangChay(caseId) > TOI_DA_PA_CHAY) throw badRequest(`Đủ ${TOI_DA_PA_CHAY} PA đang chạy — hoàn thành hoặc xoá một PA rồi khôi phục PA này.`);
      dongBoTrangThaiCase(caseId);
      const han = duLieu(m).phu?.hanThemPa as { cu: string | null; moi: string } | undefined;   // Đợt 62b ④: xoá đã đặt hạn Thêm PA từ hôm đó; chưa ai đổi tiếp thì về hạn cũ
      if (han && conn.prepare('UPDATE sos_cases SET han_them_pa = ? WHERE id = ? AND han_them_pa = ?').run(han.cu, caseId, han.moi).changes)
        conn.prepare(`DELETE FROM viec_han_lan WHERE id = (SELECT MAX(id) FROM viec_han_lan WHERE loai = 'dat_lai:han_them_pa' AND viec_id = ? AND han_moi = ?)`).run(caseId, han.moi);
    }
    if (m.loai === 'ket_qua_pa' && !daDong) dongBoTrangThaiCase(dongGoc(m, 'case_followups').case_id);   // N37: Case đã hoàn thành giữ nguyên (xoá PA không chặn Case xong)
    if (m.loai === 'vi_pham') { const v = dongGoc(m, 'violations'); if (!laLanLoTrinhCu(v)) chotHanXuLy([v.student_id], { tinVe: [Number(anh.get('violations')?.get(m.doi_tuong_id) ?? m.doi_tuong_id)] }); }   // N363: lộ trình cũ — không đụng hạn, việc đang có
    if (m.loai === 'ban_giao' && duLieu(m).phu?.loai === 'ban_giao_lenh') dongBoViecChinh({ lenh: [m.doi_tuong_id], hoanTac: true });   // N540 ③: bỏ phiếu cuối đã đóng việc chính → mở lại
    if (m.loai === 'hoc_vien') dongBoKhungChuyenLop([...(anh.get('lenh_chuyen_lop')?.values() ?? [])] as number[], null);   // N569: việc, tin của lần chuyển kể lại cả HV này
    if (m.loai === 'viec') conn.prepare(`DELETE FROM notifications WHERE dedup_key = ?`).run(`xoa-vh:${m.doi_tuong_id}`);   // PR-64: rút tin "đã xoá việc"
    if (m.loai === 'khung_lap') sauKhoiPhucKhung(m.doi_tuong_id, m.xoa_luc);   // Đợt 98: không sinh bù lần đã qua
    if (m.loai === 'viec') khungTuChuoi(conn, [...(anh.get('tasks')?.values() ?? [])] as number[]);   // việc lặp xoá trước Đợt 98 về thì lịch của nó thành khung
    /* P1-03 (AUDIT-2111): yêu cầu trả lại đã về "mở" theo bản chụp → Trao đổi với PH "Chờ GV sửa", hạn như trước, TVV nhận tin. */
    if (m.loai === 'vi_pham') db().prepare('DELETE FROM notifications WHERE dedup_key = ?').run(`vp-xoa:${m.doi_tuong_id}`);
    if (m.loai === 'vi_pham') khoiPhucTraLaiKhiXoa(duLieu(m).phu?.traLai as TraLaiKhiXoa | undefined, p.userId, m.id);
    if (m.loai === 'vi_pham') giuMoTaMay(Number(anh.get('violations')?.get(m.doi_tuong_id) ?? m.doi_tuong_id))();   // Đợt 45: câu máy tự ghi của lần kể lại đủ vi phạm
    if (m.loai === 'vi_pham') veViecBaoPh(duLieu(m).phu?.boSung as RoiBoSung[] | undefined, Number(anh.get('violations')?.get(m.doi_tuong_id) ?? m.doi_tuong_id), m.id);   // N384
  }); });
  const caseMo = !!caseXong && (db().prepare('SELECT status FROM sos_cases WHERE id = ?').get(caseXong.caseId) as { status: string } | undefined)?.status !== 'done';
  /* PR-03 (PTA rà #2982): mã cũ đã có việc khác → việc về với mã mới (`traLai`) — báo mã mới. */
  const maCu = m.loai === 'viec' ? dongGoc(m, 'tasks')?.code as string | undefined : undefined;
  const maSau = maCu ? (db().prepare('SELECT code FROM tasks WHERE id = ?').get(moiId) as { code: string } | undefined)?.code : undefined;
  return { ok: true, loai: m.loai, doiTuongId: moiId, ...(m.loai === 'xu_ly' ? { ghiChu: GHI_CHU_KHOI_PHUC_XU_LY } : {}), ...(maSau && maSau !== maCu ? { maMoi: maSau } : {}), ...(caseMo ? { caseMo: true as const } : {}), ...(m.loai === 'vi_pham' ? { xoaLaiDuoc: canEditViolation(p, dongGoc(m, 'violations')) } : {}) };
}

const TRAN_DS_RAC = 300;

/** K10-L09 (N226): Đã xoá › Việc xét quyền từng việc CẢ với Quản trị — việc tự giao của người khác không hiện (dù đã khôi phục). Đợt 96 (N637): Quản trị tự tay xoá thì thấy để khôi phục. */
const viecAn = (p: Principal, m: MucRac) => {
  if (m.loai !== 'viec' && m.loai !== 'khung_lap') return false;
  const t = m.loai === 'viec' ? dongGoc(m, 'tasks') : khungTrongRac(m);
  return !(m.loai === 'viec' ? quyenXoaViec(p, t) : suaDuocKhung(p, t, t.theoDoi.includes(p.userId))) || (laTuGiao(t ?? {}) && t?.created_by !== p.userId && m.xoa_boi !== p.userId);
};

/** Quản trị › Đã xoá: mục trong `GIU_NGAY` ngày (cả đã khôi phục — lịch sử), mới trước; Quản trị thấy mọi mục, người khác chỉ mục mình khôi phục được. */
export function danhSachRac(p: Principal, loaiVao?: MucRac['loai'] | readonly MucRac['loai'][] | null) {
  const loai = loaiVao == null ? null : typeof loaiVao === 'string' ? [loaiVao] : loaiVao;   // PR-03 (K3-10): một hoặc nhiều loại
  const quanTri = can(p, PERMISSIONS.ADMIN_CONFIG, { anyScope: true });
  /* GD-16 (Lưu trữ › Đã xoá): `loai` lọc trong SQL (chỉ đọc mục học viên); chi nhánh của học viên để chia dải (mockup ⑩ L4).
     RA-2511: Quản trị thấy mọi mục → cắt 300 TRONG câu (không xét quyền mục ngoài 300). */
  const ds = db().prepare(`SELECT t.*, u1.full_name AS ten_xoa, u2.full_name AS ten_khoi_phuc, b.id AS cn_id, b.name AS cn_ten, c.code AS lop_ma FROM thung_rac t
      LEFT JOIN users u1 ON u1.id = t.xoa_boi LEFT JOIN users u2 ON u2.id = t.khoi_phuc_boi
      LEFT JOIN branches b ON b.id = t.branch_id LEFT JOIN classes c ON c.id = t.class_id
      WHERE t.xoa_luc >= ?${loai ? ` AND t.loai IN (${loai.map(() => '?').join(',')})` : ''} ORDER BY t.id DESC${quanTri ? ` LIMIT ${TRAN_DS_RAC}` : ''}`).all(mocRac(), ...(loai ?? [])) as (MucRac & { ten_xoa: string | null; ten_khoi_phuc: string | null; cn_id: number | null; cn_ten: string | null; lop_ma: string | null })[];
  /* Người khác: lọc quyền TRƯỚC, giới hạn 300 SAU — mục của người xem không bị mục ngoài phạm vi đẩy khỏi danh sách; đủ 300 thì dừng xét quyền.
     Quản trị (PTA rà #2176): KHÔNG xét quyền từng mục — mục còn hạn là "Khôi phục" được; lúc bấm máy chủ vẫn kiểm gốc + quyền (`khoiPhucRac`).
     ponytail: người khác xét quyền từng mục (≤ 2 câu / mục) — gộp theo loại nếu Thùng rác của Head hay quá vài trăm mục. */
  const out = [];
  for (const m of ds) {
    if (out.length >= TRAN_DS_RAC) break;
    if (quanTri && viecAn(p, m)) continue;
    const duoc = !m.khoi_phuc_luc && !m.het_han_luc && (quanTri || coQuyen(p, m));
    if (!duoc && !quanTri) continue;
    out.push({ id: m.id, loai: m.loai, nhan: m.nhan, hocVienId: m.hoc_vien_id, xoaBoi: m.ten_xoa, xoaLuc: m.xoa_luc,
      khoiPhucBoi: m.ten_khoi_phuc, khoiPhucLuc: m.khoi_phuc_luc, hetHanLuc: m.het_han_luc,
      xoaHanLuc: new Date(Date.parse(m.xoa_luc) + GIU_NGAY * 86_400_000).toISOString(), khoiPhucDuoc: duoc,
      chiNhanh: m.cn_id != null ? { id: m.cn_id, ten: m.cn_ten ?? '' } : null, lop: m.lop_ma ?? null });
  }
  return out;
}

/** N406 ②: vi phạm đã xoá của một HV mà người xem khôi phục được (dòng "Đã xoá" ở Lịch sử vi phạm) — cùng quyền với lúc bấm. Một câu + quyền từng mục (vài mục / HV). */
export function viPhamDaXoa(p: Principal, studentId: number, loTrinh?: number | null) {
  const ds = db().prepare(`SELECT t.*, u.full_name AS ten_xoa, c.programme_code AS ct FROM thung_rac t LEFT JOIN users u ON u.id = t.xoa_boi LEFT JOIN classes c ON c.id = t.class_id
      WHERE t.loai = 'vi_pham' AND t.hoc_vien_id = ? AND t.khoi_phuc_luc IS NULL AND t.het_han_luc IS NULL AND t.xoa_luc >= ? ORDER BY t.id DESC`).all(studentId, mocRac()) as (MucRac & { ten_xoa: string | null; ct: string | null })[];
  return ds.flatMap((m) => {
    const v = dongGoc(m, 'violations');
    if (!v || (loTrinh != null && v.cycle_id !== loTrinh) || !coQuyen(p, m)) return [];
    return [{ thungRacId: m.id, ngay: v.occurred_on as string, nhom: nhanNhomViPham(nhomViPham(v)), categories: nhomViPham(v), mon: kyNangViPham(v).map((s) => tenMon(m.ct, s)).join(' · ') || null,
      viPham: tachTenMoTa(v.ten, v.description, v.category).ten, chiNhac: !!v.chi_nhac, xoaBoi: m.ten_xoa, xoaLuc: m.xoa_luc }];
  });
}

/** Đợt 62b (N539 ⑥): kết quả PA đã xoá của một Case mà người xem khôi phục được (dòng "Đã xoá kết quả · Khôi phục" ở thẻ PA) — cùng quyền, cùng câu chặn với lúc bấm. */
export function ketQuaDaXoa(p: Principal, caseId: number, studentId: number | null): { thungRacId: number; paId: number; ngay: string }[] {
  return docKetQuaDaXoa(studentId).flatMap((m) => { const f = dongGoc(m, 'case_followups'); return f?.case_id === caseId && coQuyen(p, m) ? [{ thungRacId: m.id, paId: f.intervention_id as number, ngay: f.observed_on as string }] : []; });
}

/** GD-16: số trên tab "Đã xoá" của Lưu trữ — CÙNG tập `danhSachRac` → số tab = số dòng tab. RA-2511: Quản trị đếm bằng MỘT câu; chỉ mục Việc xét quyền từng cái (`viecAn`). `branchId` như ô chi nhánh của tab (web lọc trên 300 mục đã tải). */
export function demRac(p: Principal, loaiVao: MucRac['loai'] | readonly MucRac['loai'][], branchId?: number | null): { n: number } {
  const loai = typeof loaiVao === 'string' ? [loaiVao] : loaiVao;
  if (!can(p, PERMISSIONS.ADMIN_CONFIG, { anyScope: true })) return { n: danhSachRac(p, loai).filter((m) => !branchId || m.chiNhanh?.id === branchId).length };
  const ds = db().prepare(`SELECT branch_id, loai, xoa_boi, CASE WHEN loai IN ('viec', 'khung_lap') THEN du_lieu END AS du_lieu FROM thung_rac WHERE xoa_luc >= ? AND loai IN (${loai.map(() => '?').join(',')}) ORDER BY id DESC LIMIT ${TRAN_DS_RAC}`)
    .all(mocRac(), ...loai) as MucRac[];
  return { n: ds.filter((m) => (!branchId || m.branch_id === branchId) && !viecAn(p, m)).length };
}
