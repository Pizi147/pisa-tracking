import { LTM_SQL } from './viecGvcnMoi.ts';
import { DS_JSON, THAM_SO_TOI_DA, chayHenNgay, chenNhieuDong, db, docNho, gapLoiTam, laLoiTam, theoLo, theoLoJson, tx } from '../db.ts';
import { banGiaoCaseCho } from '../cases/hanChuyenLop.ts';
import { guiLaiTinBanGiao, thuTinBanGiao } from './banGiao.ts';
import { HV_DANG_HOC_SQL } from '../students/tamDung.ts';
import { ngayTheoGioVN, dauNgayVnUtc, LENH_TU_DUYET_SQL, LO_HANG_LOAT_EM, kyThiCuaChuongTrinh, chuTargetKck, ghepMucTieu, tachMucTieu, laBandLenh, laLienTuc, PERMISSIONS, coPhieu, canLopDich, hanBanGiaoLenh, hanDuyetChuyenLop, hanTruocTuanVao, khacGoiY, finalRoiMt0, mocLoTrinh, kiemDongChuyenTiep, kiemDongLenh, targetLenFt, tuanHopLe, tuanLich, type DemChotLoTrinh, type Huong, type HuongLenh, type MucTieuLenh, type ProgrammeCode } from '../../../shared/domain/index.ts';
import { HttpError, addDays, badRequest, canXacNhan, chuTuDo, conflict, forbidden, notFound, nowIso, loi } from '../util.ts';
import { can, loadPrincipal, lopDayDu, require_, vaiDuocPhep, type Principal } from '../permissions.ts';
import { LOI_LENH_HEAD, conChuyenLop, coTheChotLoTrinh, datKckKhiChuyen, duocChuyenLop, khoaLenhNguoiKhac } from './quyenChuyenLop.ts';
import { nho } from '../platform/nguCanhRequest.ts';
import { quetGop, type ViecQuet } from '../platform/mocHeThong.ts';
import { conLaiMs } from '../platform/hanGio.ts';
import { mondayOf } from '../platform/week.ts';
import { CHI_DAT_KCK, CHI_DOI_KCK, reviseTarget } from '../fasttrack/cycles.ts';
import { demoToday } from '../demoConfig.ts';
import { addJourney, cuaNguoiHen, notify, notifyLo, theoHen, vaiTheoHen, writeAudit, writeAuditLo } from '../platform/audit.ts';
import { xepTin } from '../../../shared/domain/tinChuong.ts';
import { chotYeuCau, taoYeuCau, vaiHeThong } from '../duyet/yeuCau.ts';
import { applyTransition } from './transition.ts';
import { apDungMotDong, huongChuyenMotEm, lopDichHopLe, nguoiNhanGoiY } from './luatLoTrinh.ts';
import { daBietSapNhan, headCua as headNhan, nguoiO, nguoiVaoLop, trongDaSapNhan } from '../worklist/nguoiNhan.ts';
import { classProgressMany, mocKetKhoa } from './schedule.ts';
import { cuoiKhoaTheoHocVien, dongBoCheTaiFinal } from '../normal/cuoiKhoa.ts';
import { LOI_KHAC_CHI_NHANH, dongBoTuLenh } from './loTrinhTiep.ts';
import { batDauHenDenHan, docHenBatDau, thongTinLoTrinhMoi } from '../loTrinh/buocTiep.ts';
import { chayHenQuayLai, docHenQuayLai } from '../students/trangThaiHv.ts';
import { viecQuetLopTrong } from './xoaKetThucLop.ts';
import { dongBoMt0 } from '../fasttrack/mt0.ts';
import { docNhomDoi, QUET_DOI, quetDoiDenHan } from './phanCongGv.ts';
import { CON_BAO_PH_VAO_SQL, baoPhToiTuan, dongBoKhungChuyenLop, dongBoLienPhongLenh, goTinGom, lenhVuaLuu } from './lienPhongBan.ts';
import { goNguoiHetLienQuan, gomChuongViecChinh, tinLenhMoViecChinh } from '../worklist/tuyenChinh.ts';
import { khacQuyetDinh } from './hoanTacLenh.ts';
import { LOAI_DOI_LOP, dongDaoLoTrinhMoi } from './hoanTacChuyenNgay.ts';
import { chayCoChup, luuGhiDao, type GhiDao } from '../platform/ghiDao.ts';
import { kiemMoc } from './mocChuyen.ts';
import { boDongLuot, gomTinLuot } from './tinLuotChuyen.ts';
import { baoHenNghi, daBaoNghi } from './henNghi.ts';
import { trongHenNghi } from '../worklist/tuyenLe.ts';
import { LO_LENH_SQL } from '../worklist/hieuLuc.ts';

/**
 * LỆNH CHUYỂN LỚP do QUẢN LÝ quyết (PR-CT, §3.1f Q30-1): em nào · lớp chuyển đến nào · tuần bắt đầu (Thứ Hai, từ tuần sau trở đi — hoặc
 * OV-13l "Ngay hôm nay": thi hành ngay trong cùng request, không hoàn tác). Task 3: ra / sửa / huỷ quyết định. Tới Thứ Hai tuần bắt đầu mới thi
 * hành (Task 4), bằng đúng luật lộ trình đang có.
 */

export type DongLenhVao = {
  studentId: number; huong: HuongLenh; toClassId?: number | null; tuan?: string | null;
  mucTieu?: MucTieuLenh | null; ngayThi?: string | null; lyDo?: string | null; ngayXemLai?: string | null;
  /** N36: "Reset bậc vi phạm" — GVCN chọn (đề xuất) hoặc Quản lý (ra lệnh / duyệt) — lộ trình mới mở chuỗi đếm thang mới (mặc định giữ bậc). */ resetBac?: boolean;
  /** N153 ② (chủ SP 07/12): ô "Tạo Bàn giao" (mặc định bật). `false` → lệnh không phiếu (hạn bàn giao rỗng — không sinh Bàn giao GVCN / môn); vắng → giữ như lệnh đang chờ. */ banGiao?: boolean;
  /** N50 (7): trang Cuối khoá (`caLop`) — MỘT em sang lớp chi nhánh khác, web đánh dấu rõ và gửi riêng em đó (lời gọi chỉ một dòng). */ khacChiNhanh?: boolean;
};

export type BoiCanhLenh = 'cuoi-khoa' | 'giua-khoa';

/** Hướng nào dùng được ở bối cảnh nào (Q3, Q4): hết khoá lớp thường dùng len_lop/hoc_lai; giữa khoá (một em, FT) dùng chuyen_lop. */
const HUONG_THEO_BOI_CANH: Record<BoiCanhLenh, readonly HuongLenh[]> = {
  'cuoi-khoa': ['len_lop', 'hoc_lai', 'fast_track', 'bao_luu', 'dung_hoc'],
  'giua-khoa': ['chuyen_lop', 'fast_track', 'bao_luu', 'dung_hoc'],
};

/** 403 chuyển lớp (AU-2111 B1-08): vai lấy từ quyền thật + Admin (N143), TVV (N286) chi nhánh. */
export const chanChuyenLop = () => loi(403, 'Chỉ {vai} của chi nhánh lớp này mới ra quyết định chuyển lớp.', { vai: vaiDuocPhep(PERMISSIONS.CLASS_EDIT, ['office_admin', 'consultant']) });

/** GVCN đang hiệu lực (`moiGv`: mọi GV lớp — S5 XM-b, chuông Sắp nhận / Đã nhận) + (khi `ql`) mọi Quản lý của các chi nhánh — cho thông báo. Tối đa ba câu cho cả lô lớp. */
export function nguoiNhanCuaLop(lopIds: readonly number[], chiNhanhQl: readonly number[] = [], moiGv = false): Map<number, Set<number>> {
  const conn = db();
  const out = new Map<number, Set<number>>();
  const them = (k: number, u: number) => { if (!out.has(k)) out.set(k, new Set()); out.get(k)!.add(u); };
  theoLo([...new Set(lopIds)], (lo, ph) => {
    for (const r of conn.prepare(`SELECT class_id, user_id FROM teacher_assignments WHERE class_id IN (${ph}) AND ${moiGv ? '1' : 'is_core = 1'} AND status = 'active'`).all(...lo) as any[]) {
      them(r.class_id, r.user_id);
    }
  });
  if (chiNhanhQl.length) {
    const ql = conn.prepare(`SELECT DISTINCT ur.user_id, ur.branch_id FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE r.key = 'manager' AND ur.status = 'active'`).all() as any[];
    const cnCua = new Map<number, number>();
    theoLo([...new Set(lopIds)], (lo, ph) => {
      for (const r of conn.prepare(`SELECT id, branch_id FROM classes WHERE id IN (${ph})`).all(...lo) as any[]) cnCua.set(r.id, r.branch_id);
    });
    for (const lop of lopIds) {
      const cn = cnCua.get(lop);
      if (cn === undefined || !chiNhanhQl.includes(cn)) continue;
      for (const q of ql) if (q.branch_id === null || q.branch_id === cn) them(lop, q.user_id);
    }
  }
  return out;
}

/**
 * RA LỆNH cho nhiều em một lượt (panel cả lớp B/I và panel một em D đều gọi). Một tx: dòng lỗi vào `failed`, dòng đúng ghi THEO LÔ bằng một
 * câu upsert — em đã có lệnh `cho` thì SỬA lệnh đó, không lệnh thứ hai (Q7, chỉ mục duy nhất một phần).
 */
export function raLenh(p: Principal, v: {
  lopNguonId: number; boiCanh: BoiCanhLenh; tuanChung: string | null; dongs: DongLenhVao[]; tuYeuCauId?: number | null;
  /** N17: chuyển CẢ LỚP ở trang Cuối khoá (POST /classes/:id/transition). N50 (7): dòng một em được sang lớp chi nhánh khác (ô áp chung web giữ cùng chi nhánh). */
  caLop?: boolean;
  /** PR-88 (N295 ㉔): người dùng bấm "Lưu đè" → nhật ký của HV ghi quyết định trước đó. */ luuDe?: boolean;
  /** N334: lệnh do hệ thống ra (thẻ tự duyệt, `p.userId` null) — cột người ra lệnh bắt buộc, ghi NGƯỜI GỬI đề xuất. */ nguoiRaLenh?: number | null;
  /** PR-88 (N295 ㉕): mã lượt của panel nhiều HV (mỗi lần gọi một HV) → tin của HV vào một tin chung mỗi người nhận. */ luot?: string | null;
}): { ok: number[]; failed: { studentId: number; message: string }[]; daChuyen: number[] } {
  const conn = db();
  const nguon = conn.prepare('SELECT * FROM classes WHERE id = ?').get(v.lopNguonId) as any;
  if (!nguon) throw notFound('Không tìm thấy lớp');
  if (!duocChuyenLop(p, v.lopNguonId)) throw chanChuyenLop();   // N143: + Admin vận hành chi nhánh lớp nguồn
  if (!Array.isArray(v.dongs) || !v.dongs.length) throw badRequest('Chưa chọn học viên nào để chuyển.');
  if (v.dongs.length > 500) throw badRequest('Tối đa 500 học viên một lần quyết định.');   // PR-Dọn (Q6, quét #16)
  for (const d of v.dongs) chuTuDo(d?.lyDo, 'Lý do', 2000);   // PR-Dọn (Q4, quét #24)

  return tx(() => {
    const homNay = demoToday(), luc = nowIso();
    const nguonFt = !!nguon.is_fast_track;
    const maTu = (nguon.programme_code ?? null) as ProgrammeCode | null;
    /* Tập em hợp lệ = đúng em còn ghi danh `active` ở lớp NGUỒN (như `applyTransition`). */
    /* N273 c12 (Q2): ngày vào lớp nguồn — cùng câu, không thêm câu. */
    const daHuy = new Set<number>();
    const vaoLop = new Map((conn.prepare(
      `SELECT s.id, substr(e.started_at, 1, 10) AS vao, EXISTS (SELECT 1 FROM lenh_chuyen_lop k WHERE k.student_id = s.id AND k.lop_nguon_id = e.class_id AND k.trang_thai = 'huy') AS da_huy FROM enrollments e JOIN students s ON s.id = e.student_id
        WHERE e.class_id = ? AND e.status = 'active' AND ${HV_DANG_HOC_SQL('s')}`,
    ).all(v.lopNguonId) as any[]).map((r) => { if (r.da_huy) daHuy.add(r.id); return [r.id as number, (r.vao ?? null) as string | null]; }));
    const hopLe = new Set(vaoLop.keys());
    const dongs = [...new Map(v.dongs.map((d) => [d.studentId, d])).values()];
    const daCo = new Map<number, any>();
    theoLo(dongs.map((d) => d.studentId), (lo, ph) => {
      for (const r of conn.prepare(
        `SELECT * FROM lenh_chuyen_lop WHERE trang_thai = 'cho' AND student_id IN (${ph})`,
      ).all(...lo) as any[]) daCo.set(r.student_id, r);
    });
    /*
     * Đợt 53 (N52), 53c hai chiều: người không đặt được KCK gửi Target thêm KCK cho HV chưa có, hoặc Target thường cho HV đang có KCK → dòng đó báo. Đang có = theo quyết định
     * đang chờ (đã ghi Target), không thì theo lộ trình. Lúc thi hành `datKck` không hỏi lại quyền nên chặn ở đây; bỏ trống Target (máy mang KCK theo, dưới) và lệnh máy ra thì không.
     */
    const lenhKck = (sid: number): boolean | null => { const l = daCo.get(sid); return l?.khong_cam_ket ? true : l?.muc_tieu != null ? false : null; };
    const loiKck = new Map<number, string>();
    for (const d of p.userId == null ? [] : dongs) {
      if (d.mucTieu == null || !hopLe.has(d.studentId)) continue;
      const { kck } = tachMucTieu(d.mucTieu);
      if (lenhKck(d.studentId) !== kck) loiKck.set(d.studentId, kck ? CHI_DAT_KCK : CHI_DOI_KCK);
    }
    if (loiKck.size && datKckKhiChuyen(p, nguon)) loiKck.clear();
    const coKck = new Set<number>();
    theoLo([...loiKck.keys()], (lo, ph) => {
      for (const r of conn.prepare(`SELECT student_id FROM learning_cycles WHERE status = 'active' AND khong_cam_ket = 1 AND student_id IN (${ph})`).all(...lo) as any[]) coKck.add(r.student_id);
    });
    for (const [sid, cau] of loiKck) if (cau === CHI_DAT_KCK ? coKck.has(sid) : !(lenhKck(sid) || coKck.has(sid))) loiKck.delete(sid);
    /* Lớp chuyển đến đọc THEO LÔ: đang hoạt động, khác lớp nguồn. */
    const dich = new Map<number, any>();
    theoLo([...new Set(dongs.map((d) => d.toClassId).filter((x): x is number => !!x))], (lo, ph) => {
      for (const c of conn.prepare(
        `SELECT id, code, programme_code, is_fast_track, branch_id FROM classes WHERE id IN (${ph}) AND status = 'active' AND id != ?`,
      ).all(...lo, v.lopNguonId) as any[]) dich.set(c.id, c);
    });

    /*
     * PR-UXF-a Q2 (P0 K2-25): "khác Hệ thống gợi ý" máy chủ TỰ tính từ luật Cuối khoá — một lần cho cả lô, không tin cờ của thân yêu cầu.
     * PR-S6F-a Q23: cả bối cảnh "giữa khoá" (panel một em) khi lớp nguồn là lớp thường đã tới Cuối khoá — em hết khoá vẫn có gợi ý.
     * Chỉ em hợp lệ của lớp nguồn vào `IN (…)` (thân yêu cầu có thể dài hơn 900 dòng).
     */
    const prNguon = nguonFt ? null : classProgressMany([v.lopNguonId]).get(v.lopNguonId);
    const tuCuoiKhoa = v.boiCanh === 'cuoi-khoa' || (!nguonFt && mocKetKhoa(prNguon, homNay).tuCuoiKhoa);
    /* N333: hạn bàn giao theo tuần vào của TỪNG HV ("Từ tuần" → Chủ nhật trước tuần đó). */
    const hanMoi = (tuanVao: string | null) => hanBanGiaoLenh({ ngay: homNay, tuanVao });
    const ck = tuCuoiKhoa ? cuoiKhoaTheoHocVien(v.lopNguonId, dongs.filter((d) => hopLe.has(d.studentId)).map((d) => d.studentId), { tuanFinal: prNguon?.finalWeekStart ?? null }) : null;
    /*
     * PR-LCa: lớp nguồn thường — Lộ trình tiếp theo ở lớp này (Target Lên FT LCa-2 + Hướng cũ cho đồng bộ LCa-1) và khoá lớp thường đang
     * chạy (Target / KCK, LCa-2) của em hợp lệ: một câu mỗi bảng cho cả lô.
     */
    const ltt = new Map<number, { huong: Huong; mucTieu: number | null; thangThi: string | null }>();
    const khoa = new Map<number, { target: number | null; kck: boolean }>();
    /* Khoá chỉ cần khi có dòng Lên FT chưa ghi Target. */
    const canKhoa = dongs.some((d) => d.huong === 'fast_track' && d.mucTieu == null);
    if (!nguonFt) {
      theoLo(dongs.filter((d) => hopLe.has(d.studentId)).map((d) => d.studentId), (lo, ph) => {
        for (const r of conn.prepare(
          `SELECT student_id, huong, muc_tieu, thang_thi FROM lo_trinh_tiep_theo WHERE class_id = ? AND student_id IN (${ph})`,
        ).all(v.lopNguonId, ...lo) as any[]) ltt.set(r.student_id, { huong: r.huong, mucTieu: r.muc_tieu ?? null, thangThi: r.thang_thi ?? null });
        if (canKhoa) for (const r of conn.prepare(
          `SELECT student_id, target_score, khong_cam_ket, programme_code FROM learning_cycles WHERE status = 'active' AND route IS NULL AND student_id IN (${ph})`,
        ).all(...lo) as any[]) if (!kyThiCuaChuongTrinh(r.programme_code)) khoa.set(r.student_id, { target: r.target_score ?? null, kck: !!r.khong_cam_ket });   // P13: Target Cambridge không thành Target FT
      });
    }

    const failed: { studentId: number; message: string }[] = [];
    const daChuyen: number[] = [];
    const hang: any[] = [];
    const daSua = new Set<number>();
    /** OV-3b (mục 5): lệnh Cuối khoá lớp thường đã chốt bị đổi hướng / lớp chuyển đến → phiếu bàn giao cần làm lại. */
    const lamLai: [number, string][] = [];   // HV · hạn mới
    for (let d of dongs) {
      const loi = (message: string) => { failed.push({ studentId: d.studentId, message }); };
      if (!hopLe.has(d.studentId)) { loi('Học viên không thuộc lớp này.'); continue; }
      if (loiKck.has(d.studentId)) { loi(loiKck.get(d.studentId)!); continue; }
      if (!HUONG_THEO_BOI_CANH[v.boiCanh].includes(d.huong)) { loi('Hướng này không dùng được ở bối cảnh chuyển lớp này.'); continue; }
      const canDich = canLopDich(d.huong);
      const lopDich = canDich && d.toClassId ? dich.get(d.toClassId) ?? null : null;
      if (canDich && d.toClassId && !lopDich) { loi('Lớp chuyển đến không hợp lệ.'); continue; }
      const tuan = d.tuan ?? v.tuanChung;
      const cu = daCo.get(d.studentId);
      /* N17 → N50 (7) (chủ SP 16/11): trang Cuối khoá (`caLop`) — cả lớp / lô giữ cùng chi nhánh; MỘT em (dòng đánh dấu `khacChiNhanh`, lời gọi chỉ một dòng)
         sang lớp chi nhánh khác được nếu người ra lệnh có quyền ở lớp đích. Lệnh cũ giữ nguyên lớp đến (chỉ đổi tuần) vẫn được. */
      if (v.caLop && lopDich && lopDich.branch_id !== nguon.branch_id && cu?.lop_dich_id !== lopDich.id) {
        if (!d.khacChiNhanh || dongs.length !== 1) { loi(LOI_KHAC_CHI_NHANH); continue; }
        if (!can(p, PERMISSIONS.CLASS_EDIT, { classId: lopDich.id })) { loi(`Lớp ${lopDich.code} ở chi nhánh khác — cần Head chi nhánh đó hoặc Quản trị chốt HV này.`); continue; }
      }
      /* PR-S5F-a: lệnh còn `cho` luôn sửa được (kể cả đã tới tuần mà chưa chuyển được) — tuần mới: hôm nay hoặc từ tuần sau (`kiemDongLenh`). */
      if (cu && cu.lop_nguon_id !== v.lopNguonId) { loi('HV đã có quyết định chuyển lớp ở lớp khác.'); continue; }
      /* N63 ① (rà PTA #1950 vòng 2): không ghi đè quyết định Cuối khoá của Head (CX) — một em: 403; lô: dòng lỗi. Kiểm TRƯỚC khi ghi. */
      if (cu && khoaLenhNguoiKhac(p, cu)) { if (dongs.length === 1) throw forbidden(LOI_LENH_HEAD); loi(LOI_LENH_HEAD); continue; }
      const khac = khacGoiY(d.huong, ck?.get(d.studentId)?.goiY);
      /* LCa-2 (Q2): Lên FT từ lớp thường không gửi Target → Target LTT → khoá (KCK giữ) — TRƯỚC khi kiểm; không có thì vẫn báo như cũ. */
      if (!nguonFt && d.huong === 'fast_track' && d.mucTieu == null) {
        d = { ...d, mucTieu: targetLenFt({ lt: ltt.get(d.studentId) ?? null, khoa: khoa.get(d.studentId) ?? null }) };
      }
      /* PR-LCb (§7): Lên FT không gửi Dự kiến thi → tháng thi ở LTT; không có thì để trống — thi hành giữ Dự kiến thi của khoá (`moLoTrinhMoi`). */
      if (!nguonFt && d.huong === 'fast_track' && !d.ngayThi && ltt.get(d.studentId)?.thangThi) d = { ...d, ngayThi: ltt.get(d.studentId)!.thangThi };
      const sai = kiemDongLenh({
        huong: d.huong, lopDichId: lopDich?.id ?? null, lopDichFt: !!lopDich?.is_fast_track, nguonFt, tuan: tuan ?? null, homNay,
        lyDo: d.lyDo ?? null, khacGoiY: khac, mucTieu: d.mucTieu ?? null, ngayXemLai: d.ngayXemLai ?? null,
      });
      if (sai) { loi(sai); continue; }
      if (v.boiCanh === 'cuoi-khoa' && (d.huong === 'len_lop' || d.huong === 'hoc_lai' || d.huong === 'fast_track')) {
        /* Hướng ↔ lớp chuyển đến: dùng lại luật cũ; Target/lý do đã kiểm ở trên nên đưa giá trị đã hợp lệ. */
        const lech = kiemDongChuyenTiep({
          huong: d.huong, toClassId: lopDich.id, toClass: { ma: (lopDich.programme_code ?? null) as ProgrammeCode | null, ft: !!lopDich.is_fast_track },
          mucTieu: 5,
        }, { maTu });
        if (lech) { loi(lech); continue; }
      } else if (d.huong === 'fast_track' && !lopDich.is_fast_track) { loi('Lớp chuyển đến phải là Fast Track'); continue; }
      /* N153 ②: tắt "Tạo Bàn giao" → hạn rỗng = không phiếu (`CO_PHIEU_SQL`); không gửi cờ → giữ như lệnh đang chờ (hướng có phiếu mà hạn rỗng = đã tắt). */
      /* N273 c12 (chủ SP 18/12, Q2): HV rời lớp này ngay trong tuần vào lớp → GV lớp này chưa dạy, lệnh không phiếu (lệnh vào lớp đã mất phiếu theo N269 ⑫). */
      const vao = vaoLop.get(d.studentId);
      const roiCungTuan = !!tuan && !!vao && mondayOf(vao) === mondayOf(tuan);
      const taoBanGiao = !roiCungTuan && (d.banGiao ?? !(cu && coPhieu(cu.huong) && cu.han_gvcn == null));
      const han = coPhieu(d.huong) && taoBanGiao ? hanMoi(tuan ?? null) : null;
      const mt = d.mucTieu == null ? null : tachMucTieu(d.mucTieu);   // OV-9: Target + dấu KCK lưu riêng
      if (mt && mt.target !== null && !laBandLenh(mt.target)) { loi('Target phải từ 0 đến 9, bước 0,5.'); continue; }   // VN-1: cả FT → FT
      if (cu) daSua.add(d.studentId);
      if (cu && v.boiCanh === 'cuoi-khoa' && !nguonFt && han && (cu.huong !== d.huong || (cu.lop_dich_id ?? null) !== (lopDich?.id ?? null))) lamLai.push([d.studentId, han.gvcn]);
      hang.push([
        d.studentId, v.lopNguonId, lopDich?.id ?? null, d.huong, v.boiCanh, tuan, mt?.target ?? null, mt?.kck ? 1 : 0,
        d.ngayThi ?? null, d.huong === 'bao_luu' ? d.ngayXemLai ?? null : null, (d.lyDo ?? '').trim() || null, khac ? 1 : 0,
        p.userId ?? v.nguoiRaLenh, homNay, v.tuYeuCauId ?? null, 'cho', han?.gvbm ?? null, han?.gvcn ?? null, nowIso(), nowIso(),
        /* N36: không gửi cờ (panel không hiện ô) → giữ cờ của lệnh đang chờ. */ (d.resetBac ?? !!cu?.reset_bac) ? 1 : 0,
      ]);
    }

    /* OV-13l: "Ngay hôm nay" thi hành trong chính lời gọi này — gần hết giờ (Netlify 10 s) thì em chuyển ngay CHƯA ghi, trả về để web gửi lại. */
    const con = conLaiMs();
    if (con !== null && con < CON_TOI_THIEU_CHUYEN_NGAY_MS) {
      for (let i = hang.length - 1; i >= 0; i--) {
        if (hang[i][5] !== homNay) continue;
        const sid = hang[i][0] as number;
        failed.push({ studentId: sid, message: CHUA_KIP_CHUYEN });
        daSua.delete(sid);
        const k = lamLai.findIndex(([s]) => s === sid);
        if (k >= 0) lamLai.splice(k, 1);
        hang.splice(i, 1);
      }
    }

    if (hang.length) {
      /* N333: đổi tuần khi chưa xác nhận bàn giao → hạn mới; còn lại giữ hạn đang có. */
      const DOI_TUAN = '(lenh_chuyen_lop.xac_nhan_luc IS NULL AND lenh_chuyen_lop.tuan_bat_dau != excluded.tuan_bat_dau)';
      chenNhieuDong(
        `INSERT INTO lenh_chuyen_lop (student_id, lop_nguon_id, lop_dich_id, huong, boi_canh, tuan_bat_dau, muc_tieu, khong_cam_ket, ngay_thi,
           ngay_xem_lai, ly_do, khac_goi_y, nguoi_ra_lenh, ngay_ra_lenh, tu_yeu_cau_id, trang_thai, han_gvbm, han_gvcn, tao_luc, sua_luc, reset_bac)`,
        hang,
        ` ON CONFLICT (student_id) WHERE trang_thai = 'cho' DO UPDATE SET
           lop_dich_id = excluded.lop_dich_id, huong = excluded.huong, boi_canh = excluded.boi_canh, tuan_bat_dau = excluded.tuan_bat_dau,
           muc_tieu = excluded.muc_tieu, khong_cam_ket = excluded.khong_cam_ket, ngay_thi = excluded.ngay_thi,
           ngay_xem_lai = excluded.ngay_xem_lai, ly_do = excluded.ly_do, khac_goi_y = excluded.khac_goi_y,
           nguoi_ra_lenh = excluded.nguoi_ra_lenh, tu_yeu_cau_id = COALESCE(excluded.tu_yeu_cau_id, lenh_chuyen_lop.tu_yeu_cau_id),
           han_gvbm = CASE WHEN excluded.han_gvbm IS NULL OR ${DOI_TUAN} THEN excluded.han_gvbm ELSE COALESCE(lenh_chuyen_lop.han_gvbm, excluded.han_gvbm) END,
           han_gvcn = CASE WHEN excluded.han_gvcn IS NULL OR ${DOI_TUAN} THEN excluded.han_gvcn ELSE COALESCE(lenh_chuyen_lop.han_gvcn, excluded.han_gvcn) END,
           loi = NULL, thu_ngay = NULL, sua_luc = excluded.sua_luc, reset_bac = excluded.reset_bac`,
      );
      mangPhieuCu(v.lopNguonId, hang.flatMap((h) => (daHuy.has(h[0]) && !daSua.has(h[0]) ? [h[0] as number] : [])));
      dongDeXuatCho(hang.map((h) => h[0] as number), p.userId, v.tuYeuCauId);
      const moi = hang.length - daSua.size;
      const theoHuong: Record<string, number> = {};
      for (const h of hang) theoHuong[h[3]] = (theoHuong[h[3]] ?? 0) + 1;
      if (moi) writeAudit({ actorUserId: p.userId, action: 'lenh_chuyen.tao', entityType: 'class', entityId: nguon.id, entityLabel: nguon.code, after: { soEm: moi, theoHuong, boiCanh: v.boiCanh } });
      if (daSua.size) writeAudit({ actorUserId: p.userId, action: 'lenh_chuyen.sua', entityType: 'class', entityId: nguon.id, entityLabel: nguon.code, after: { soEm: daSua.size } });
      if (v.luuDe) ghiLuuDe(p, hang.map((h) => daCo.get(h[0])).filter(Boolean));
      /* OV-3b: chốt = xoá nháp của em đó, cùng giao dịch. */
      if (!nguonFt) theoLo(hang.map((h) => h[0] as number), (lo, ph) => conn.prepare(`DELETE FROM lo_trinh_nhap WHERE class_id = ? AND student_id IN (${ph})`).run(v.lopNguonId, ...lo));
      if (lamLai.length) phieuLamLai(p, nguon, lamLai, v.luot);
      /* LCa-1 (Q1, R4): quyết định Cuối khoá lớp thường → Lộ trình tiếp theo theo quyết định + MT0 ngay, cùng giao dịch (sửa lệnh đi qua đây). */
      if (v.boiCanh === 'cuoi-khoa' && !nguonFt) {
        dongBoTuLenh(p, hang.map((h) => ({
          studentId: h[0], classId: v.lopNguonId, ma: maTu, huong: h[3] as Huong, lopDuKienId: h[2], mucTieu: h[6], ngayXemLai: h[9],
          huongCu: ltt.get(h[0])?.huong ?? null,
          /* R9: Hướng LTT cũ đã là quyết định `cho` của lớp này → của QL, không phải GVCN. */
          cuLaQl: daCo.get(h[0])?.lop_nguon_id === v.lopNguonId && daCo.get(h[0])?.huong === ltt.get(h[0])?.huong,
          doiTuan: doiTuanVao(daCo.get(h[0]), h[5]),
        })));
      } else if (!nguonFt) mt0GiuaKhoa(p, v.lopNguonId, hang.map((h) => ({ sid: h[0], len: h[3] === 'fast_track', tuLen: daCo.get(h[0])?.huong === 'fast_track', mucTieu: h[6], doiTuan: doiTuanVao(daCo.get(h[0]), h[5]) })));
      /* PR-CT2 (§8): quyết định Cuối khoá lớp thường (ra / sửa) → bổ trợ Final sinh ngay nếu đã đủ điểm, đổi hướng thì huỷ phần chưa ai đụng. Cùng giao dịch.
         Mọi bối cảnh: lệnh Giữa khoá ghi đè lệnh Cuối khoá đang chờ cũng phải huỷ bộ sinh sớm (hàm tự lọc lệnh `cuoi-khoa`). */
      if (!nguonFt) dongBoCheTaiFinal(p, v.lopNguonId, hang.map((h) => h[0] as number));
      /* OV-13l: "Ngay hôm nay" → thi hành NGAY trong cùng giao dịch (cùng đường cron); lỗi thì cả request cuộn lại — "chưa chuyển". */
      /* DUONG-LUI-2 (rà PTA ③): chỉ thi hành lệnh "Ngay hôm nay" của ĐÚNG các em lần lưu này (lệnh cũ cùng tuần của em khác giữ cho lượt quét). */
      const daBao = baoNguoiRaCu(p, nguon.id, [...daSua].map((sid) => daCo.get(sid)), 'sua');
      const ngayEm = hang.filter((h) => h[5] === homNay).map((h) => h[0] as number);
      if (ngayEm.length) daChuyen.push(...thiHanhNgay(v.lopNguonId, v.boiCanh, homNay, ngayEm, p.userId == null));
      /* PR-84 (C4): đổi lớp đến → tin "Sắp nhận" của lớp đến CŨ đếm lại / gỡ. Đứng TRƯỚC `thongBaoSapNhan` (Đợt 23): lớp đó có thể vừa nhận thêm HV khác. */
      demLaiSapNhan(p, nguon, hang.flatMap((h) => { const cu = daCo.get(h[0]); return cu?.lop_dich_id && cu.lop_dich_id !== h[2] ? [{ lop: cu.lop_dich_id, lenh: cu.id, sid: h[0] as number }] : []; }), homNay, false);
      thongBaoSapNhan(p, nguon, hang.flatMap((h) => (h[2] ? [{ lop: h[2] as number, sid: h[0] as number }] : [])), dich, homNay, { luot: v.luot });
      /* LPB-0 (N73 ①): việc TVV Trao đổi với PH · Chuyển lớp + việc BPXL Nhận thông tin theo lệnh vừa lưu — SAU thi hành ngay (lệnh "Ngay hôm nay" không sinh việc). Theo lô. */
      dongBoLienPhongLenh(lenhVuaLuu(v.lopNguonId, hang.map((h) => h[0] as number)), p.userId, { daBao, coLuot: !!v.luot });
      if (v.luot && hang.length === 1) gomTinLuot(p.userId, v.luot, hang[0][0] as number, luc, { nguon: nguon.id, dich: hang[0][2] as number | null });
    }
    return { ok: hang.map((h) => h[0] as number), failed, daChuyen };
  });
}

/**
 * Đợt 79c (K5): duyệt lại lần chuyển đã huỷ, cùng lớp cũ và lớp mới: chữ bàn giao của lần huỷ gần nhất (câu từng môn, nhận xét, môn đã bỏ) sang phiếu mới; xác nhận thì không.
 * Chỉ quyết định vừa tạo có phiếu, và chỉ lần huỷ từ khi HV vào lớp nguồn. TRONG tx của `raLenh`.
 */
function mangPhieuCu(lopNguonId: number, sids: readonly number[]): void {
  if (!sids.length) return;
  const cap = `WITH m AS MATERIALIZED (SELECT l.id AS moi, (SELECT k.id FROM lenh_chuyen_lop k WHERE k.student_id = l.student_id AND k.trang_thai = 'huy' AND k.lop_nguon_id = l.lop_nguon_id AND k.lop_dich_id = l.lop_dich_id
      AND k.tao_luc >= COALESCE((SELECT MAX(e.created_at) FROM enrollments e WHERE e.student_id = l.student_id AND e.class_id = l.lop_nguon_id), '') ORDER BY k.id DESC LIMIT 1) AS cu
    FROM lenh_chuyen_lop l WHERE l.trang_thai = 'cho' AND l.lop_nguon_id = ?1 AND l.han_gvcn IS NOT NULL AND l.student_id IN (SELECT value FROM json_each(?2)))`, ds = JSON.stringify(sids);
  db().prepare(`${cap} INSERT INTO ban_giao_mon (lenh_id, mon, noi_dung, nguoi_ghi, dien_thay, ghi_luc, lam_lai) SELECT m.moi, b.mon, b.noi_dung, b.nguoi_ghi, b.dien_thay, b.ghi_luc, b.lam_lai FROM m JOIN ban_giao_mon b ON b.lenh_id = m.cu WHERE 1 ON CONFLICT DO NOTHING`).run(lopNguonId, ds);
  db().prepare(`${cap} UPDATE lenh_chuyen_lop SET nhan_xet_chung = k.nhan_xet_chung, mon_bo = k.mon_bo FROM m JOIN lenh_chuyen_lop k ON k.id = m.cu WHERE lenh_chuyen_lop.id = m.moi`).run(lopNguonId, ds);
}

/** PR-88 (N295 ㉔, PTA c): "Lưu đè" → nhật ký từng HV: ai lưu đè, quyết định trước đó của ai. `cu` = dòng trước khi ghi. */
function ghiLuuDe(p: Principal, cu: readonly any[]): void {
  const doc = db().prepare(`SELECT l.huong, l.tuan_bat_dau AS tuan, s.full_name AS hv, c.code AS lop, (SELECT code FROM classes WHERE id = ?) AS lop_cu, (SELECT full_name FROM users WHERE id = ?) AS ai
    FROM lenh_chuyen_lop l JOIN students s ON s.id = l.student_id LEFT JOIN classes c ON c.id = l.lop_dich_id WHERE l.id = ?`);
  for (const l of cu) {
    const n = doc.get(l.lop_dich_id, l.nguoi_ra_lenh, l.id) as any;
    writeAudit({ actorUserId: p.userId, action: 'lenh_chuyen.sua', entityType: 'student', entityId: l.student_id, entityLabel: n.hv,
      before: { huong: l.huong, lop: n.lop_cu, tuan: l.tuan_bat_dau, nguoiRaLenh: n.ai }, after: { huong: n.huong, lop: n.lop, tuan: n.tuan, _nguon: 'Lưu đè' } });
  }
}

/** Còn ít hơn chừng này ms của lời gọi thì không bắt đầu chuyển ngay (một em ~70–125 câu SQL; web gửi ≤ 2 em một lần). */
export const CON_TOI_THIEU_CHUYEN_NGAY_MS = 4_000;

/** Thi hành ngay các lệnh "Ngay hôm nay" vừa lưu của lớp nguồn (trong tx của `raLenh`). Em không chuyển được → ném lỗi (cuộn lại cả lần lưu). */
function thiHanhNgay(lopNguonId: number, boiCanh: BoiCanhLenh, homNay: string, sids: readonly number[], mayRa: boolean): number[] {
  const r = thiHanhMotNhom({ lop_nguon_id: lopNguonId, tuan_bat_dau: homNay, boi_canh: boiCanh }, homNay, sids, mayRa);
  const hong = [...r.mat.map((l) => ({ l, msg: 'HV không còn học lớp nguồn' })), ...r.giu.map((l) => ({ l, msg: 'HV đang tạm dừng' })), ...r.loiDong.map((x) => ({ l: r.con.find((c) => c.id === x.id)!, msg: x.loi }))];
  if (hong.length) {
    const ten = (db().prepare('SELECT full_name FROM students WHERE id = ?').get(hong[0].l.student_id) as any)?.full_name ?? 'Học viên';
    throw loi(400, 'Chưa chuyển được {ten}: {x}', { ten, x: hong[0].msg });
  }
  return r.con.map((l) => l.student_id as number);
}

/**
 * OV-3b (mục 5): đổi hướng / lớp chuyển đến của lệnh đã chốt → phiếu cần làm lại: bỏ xác nhận GVCN (giữ nhận xét chung), dòng môn GVBM đánh dấu
 * `lam_lai` (giữ chữ để điền sẵn), hạn tính lại; MỘT chuông "Cần làm" cho mỗi GV lớp nguồn (GVCN + GVBM) cho cả lượt sửa (`luot`: web gửi từng HV). Gọi trong tx của `raLenh`.
 */
function phieuLamLai(p: Principal, nguon: any, ds: readonly [number, string][], luot?: string | null) {
  const conn = db();
  const sids = ds.map(([sid]) => sid);
  const luc = nowIso();
  conn.prepare(
    `UPDATE lenh_chuyen_lop SET han_gvbm = json_extract(j.value, '$[1]'), han_gvcn = json_extract(j.value, '$[1]'), xac_nhan_boi = NULL, xac_nhan_luc = NULL, xac_nhan_thay = 0,
        tu_dien = NULL, sua_luc = ?2 FROM json_each(?1) j WHERE trang_thai = 'cho' AND lop_nguon_id = ?3 AND student_id = json_extract(j.value, '$[0]')`,
  ).run(JSON.stringify(ds), luc, nguon.id);
  theoLo(sids, (lo, ph) => {
    conn.prepare(
      `UPDATE ban_giao_mon SET lam_lai = 1 WHERE lenh_id IN (SELECT id FROM lenh_chuyen_lop WHERE trang_thai = 'cho' AND lop_nguon_id = ? AND student_id IN (${ph}))`,
    ).run(nguon.id, ...lo);
  });
  /* N629: mỗi lượt một chuông; web gửi tách lời gọi thì tên / số HV gộp theo nhật ký cùng mã lượt hôm nay. */
  /* Nhật ký đi kèm câu đọc GV nhận tin: không thêm câu SQL (trần PR-CT2). Lớp không còn GV thì cũng không có ai để báo. */
  const gv = conn.prepare(
    `SELECT DISTINCT user_id, (SELECT json_group_array(json(after_json)) FROM audit_logs WHERE entity_type = 'class' AND entity_id = ?1 AND action = 'ban_giao.lam_lai' AND created_at >= ?2 AND after_json ->> 'luot' = ?3) AS da_bao
       FROM teacher_assignments WHERE class_id = ?1 AND status = 'active'`,
  ).all(nguon.id, dauNgayVnUtc(ngayTheoGioVN(luc)!), luot ?? null) as { user_id: number; da_bao: string | null }[];
  const em = [...new Set([...sids, ...(JSON.parse(gv[0]?.da_bao ?? '[]') as { hocVien: number[] }[]).flatMap((r) => r.hocVien)])];
  const ten = em.length === 1 ? (conn.prepare('SELECT full_name FROM students WHERE id = ?').get(em[0]) as any)?.full_name ?? 'học viên' : `${em.length} HV`;
  for (const { user_id: userId } of gv) {
    if (userId === p.userId) continue;
    notify({ nhom: 'viec',
      userId, kind: 'lam_lai_ban_giao', title: `Cần làm lại bàn giao · ${ten} · ${nguon.code}`, body: 'Head đổi lộ trình — phiếu cũ đã điền sẵn',
      entityType: 'class', entityId: nguon.id, dedupKey: `lam_lai_ban_giao:${nguon.id}:${luot ?? luc}`, duong: `/hoc-vien/lop/${nguon.id}?viec=ban-giao`, hv: em,
    });
  }
  writeAudit({ actorUserId: p.userId, action: 'ban_giao.lam_lai', entityType: 'class', entityId: nguon.id, entityLabel: nguon.code, after: { hocVien: sids, ...(luot ? { luot } : {}) } });
}

/**
 * Q18, N629: lớp chuyển đến — GVCN lớp chuyển đến + Quản lý chi nhánh đích nếu khác chi nhánh — MỘT tin mỗi lượt (`luot`: panel nhiều HV gửi từng HV), kể đúng HV của lượt; số và tuần đọc từ bảng.
 * HV đã có tin hôm nay (sửa quyết định trong ngày) → sửa đúng tin đó. OV-13l: lệnh "Ngay hôm nay" đã thi hành → tin đổi thành "Đã nhận". `vao` = HV của lần lưu này.
 */
export function thongBaoSapNhan(p: Principal, nguon: any, vao: readonly { lop: number; sid: number }[], dich: Map<number, any>, homNay: string, o: { hoanTac?: boolean; luot?: string | null } = {}) {
  const lopDichIds = [...new Set(vao.map((x) => x.lop))];
  if (!lopDichIds.length) return;
  const dem = demNhan(nguon.id, lopDichIds, homNay);
  const laiToi = goTinKhongToi(dem), daGui = tinNhanCua(nguon.id, lopDichIds);
  const khacChiNhanh = lopDichIds.filter((id) => dich.get(id)?.branch_id !== nguon.branch_id);
  const cnKhac = [...new Set(khacChiNhanh.map((id) => dich.get(id).branch_id as number))];
  const nhan = nguoiNhanCuaLop(lopDichIds, cnKhac, true);
  /** HV của lần lưu này ở lớp `id`, còn chờ hoặc vừa vào. */
  const cuaLuot = new Map(lopDichIds.map((id) => [id, (dem.get(id)?.dong ?? []).filter((d) => vao.some((x) => x.lop === id && x.sid === d.sid))]));
  /* N268 (agent bấm thử · Cần thiết 3, PTA 17/12): HV đã vào lớp → ai đã có tin "{HV} chuyển vào lớp…" (`thongBaoChuyenVao`; N329: cả GVBM, Head) thì không thêm
     "Đã nhận k HV" (K6 không lặp). Đường không gửi tin đó (Cuối khoá, nhiều HV một lần) → "Đã nhận" là tin duy nhất. Chỉ đọc khi có lớp toàn HV đã vào. */
  const lopVao = [...cuaLuot].filter(([, ds]) => ds.length && ds.every((d) => d.tt !== 'cho')).map(([id]) => id);
  const daBiet = daCoTinVao(nguon.id, lopVao, homNay), tin: Parameters<typeof notifyLo>[0][number][] = [];
  /* N329: HV đã vào lớp → chỉ GVCN lớp đến là việc cho mình (đẩy điện thoại); GV bộ môn, Head để biết. */
  const gvcn = lopVao.length ? nguoiNhanCuaLop(lopDichIds) : new Map<number, Set<number>>();
  /* Tin gửi hôm trước chỉ sửa khi HV đã vào lớp, hoặc Hoàn tác / Khôi phục (Đợt 23: ai còn tin "Sắp nhận" thì sửa đúng tin đó, không gửi thêm); còn lại hôm nay có tin riêng. */
  const conDung = (t: TinNhan) => t.ngay === homNay || (t.sap && (!!o.hoanTac || !demCua(dem.get(t.lop)!, trongTin(t)).n));
  const sua = daGui.filter((t) => conDung(t) && cuaLuot.get(t.lop)!.some(trongTin(t))), them: TinNhan[] = [];
  for (const id of lopDichIds) for (const userId of nhan.get(id) ?? []) {
    if (userId === p.userId) continue;
    const cua = daGui.filter((t) => t.lop === id && t.u === userId && conDung(t)), moi = cuaLuot.get(id)!.filter((d) => !cua.some((t) => trongTin(t)(d)));
    if (!moi.length || (moi.every((d) => d.tt !== 'cho') && moi.every((d) => daBiet.has(`${userId}:${d.lenh}`)))) continue;
    const lenh = moi.map((d) => d.lenh), chung = o.luot ? cua.find((t) => t.luot === o.luot) : undefined;
    if (chung) { them.push({ ...chung, lenh: [...chung.lenh!, ...lenh] }); continue; }   // lượt gửi từng HV: HV vào đúng tin của lượt, không đẩy lại
    const x = demCua(dem.get(id)!, (d) => lenh.includes(d.lenh)), [title, body] = chuNhan(x, nguon.code, homNay);
    tin.push({ nhom: x.n || gvcn.get(id)?.has(userId) ? 'viec' : 'biet',
      userId, kind: 'sap_nhan', title, body,
      entityType: 'class', entityId: id, dedupKey: khoaNhan(id, nguon.id, homNay, o.luot, lenh), duong: `/hoc-vien/lop/${id}`, hv: x.hv,
    });
  }
  if (them.length) db().prepare(`UPDATE notifications SET dedup_key = j.value ->> 1, created_at = ?1, read_at = NULL FROM json_each(?2) j WHERE notifications.id = j.value ->> 0`)
    .run(nowIso(), JSON.stringify(them.map((t) => [t.id, khoaNhan(t.lop, nguon.id, t.ngay, t.luot, t.lenh!)])));
  suaTinNhan(nguon.code, [...sua.filter((t) => !them.some((x) => x.id === t.id)), ...them], dem, daBiet, homNay);
  notifyLo(tin);
  /* HV lại sắp tới: ai chưa đọc tin "không chuyển tới nữa" thì với họ như chưa có gì → "Sắp nhận" của HV đó về đã đọc (chỉ khi tin không có HV nào khác); ai đã đọc thì "Sắp nhận" về chưa đọc. */
  const datDoc = db().prepare(`UPDATE notifications SET read_at = ?1 WHERE user_id = ?2 AND dedup_key >= ?3 AND dedup_key < ?4 AND title LIKE 'Sắp nhận%' AND EXISTS (SELECT 1 FROM json_each(hv) h WHERE h.value IN (SELECT value FROM json_each(?5)))
    AND (?1 IS NULL OR NOT EXISTS (SELECT 1 FROM json_each(hv) h WHERE h.value NOT IN (SELECT value FROM json_each(?5))))`);
  for (const t of laiToi) datDoc.run(t.daDoc ? null : nowIso(), t.u, `sap_nhan:${t.lop}:${nguon.id}:`, `sap_nhan:${t.lop}:${nguon.id};`, JSON.stringify(t.hv));
}

/** `sap_nhan:{lớp đến}:{lớp nguồn}:{ngày}:{lượt}:{các quyết định}` — quyết định nằm trong khoá để huỷ rồi khôi phục thì HV về đúng tin của mình. Tin gửi trước Đợt 92 dừng ở ngày. */
const khoaNhan = (lop: number, nguonId: number, ngay: string, luot: string | null | undefined, lenh: readonly number[]) => `sap_nhan:${lop}:${nguonId}:${ngay}:${luot || '-'}:${lenh.join('.')}`;
type TinNhan = { id: number; u: number; lop: number; ngay: string; luot?: string; lenh?: number[]; hv: number[] | null; sap: boolean };
/** Mọi tin "Sắp nhận / Đã nhận" đã gửi của các lớp đến từ một lớp nguồn. So khoảng để dùng chỉ mục `dedup_key`. */
function tinNhanCua(nguonId: number, lopIds: readonly number[]): TinNhan[] {
  return (db().prepare(`SELECT n.id, n.user_id AS u, j.value AS lop, n.dedup_key AS k, n.hv, n.title LIKE 'Sắp nhận%' AS sap FROM json_each(?1) j CROSS JOIN notifications n
      WHERE n.dedup_key >= 'sap_nhan:' || j.value || ':' || ?2 || ':' AND n.dedup_key < 'sap_nhan:' || j.value || ':' || ?2 || ';' ORDER BY n.id`)
    .all(JSON.stringify(lopIds), String(nguonId)) as { id: number; u: number; lop: number; k: string; hv: string | null; sap: number }[]).map((r) => {
    const [, , , ngay, luot, lenh] = r.k.split(':');
    return { id: r.id, u: r.u, lop: r.lop, ngay, luot, lenh: lenh?.split('.').map(Number), hv: r.hv ? JSON.parse(r.hv) as number[] : null, sap: !!r.sap };
  });
}
/** Tin nói về quyết định này không. Tin cũ không ghi quyết định thì theo HV; không ghi cả HV (trước Đợt 23) thì cả lớp. */
const trongTin = (t: TinNhan) => (d: { lenh: number; sid: number }): boolean => (t.lenh ? t.lenh.includes(d.lenh) : !t.hv || t.hv.includes(d.sid));

/** Đợt 23 (N397): HV đang chờ vào lớp trở lại → gỡ tin "không chuyển tới nữa" của lớp đó về các HV ấy. Trả mỗi (người, lớp): đã đọc tin nào chưa, về những HV nào. */
function goTinKhongToi(dem: ReadonlyMap<number, LopNhan>): { u: number; lop: number; daDoc: boolean; hv: number[] }[] {
  const cho = [...dem].flatMap(([lop, x]) => (x.khongToi ? x.dong.filter((d) => d.tt === 'cho').map((d) => [lop, d.sid]) : []));
  if (!cho.length) return [];
  const theo = new Map<string, { u: number; lop: number; daDoc: boolean; hv: number[] }>();
  for (const r of db().prepare(`DELETE FROM notifications WHERE dedup_key >= 'khong-toi:' AND dedup_key < 'khong-toi;'
      AND (entity_id, hv) IN (SELECT value ->> 0, '[' || (value ->> 1) || ']' FROM json_each(?)) RETURNING user_id AS u, entity_id AS lop, hv, read_at`).all(JSON.stringify(cho)) as { u: number; lop: number; hv: string; read_at: string | null }[]) {
    const k = `${r.u}:${r.lop}`, t = theo.get(k) ?? { u: r.u, lop: r.lop, daDoc: false, hv: [] };
    t.daDoc ||= !!r.read_at; t.hv.push(...(JSON.parse(r.hv) as number[])); theo.set(k, t);
  }
  return [...theo.values()];
}

/**
 * PR-84 (N291 C4): quyết định đổi lớp đến / bị huỷ → đúng tin ĐÃ gửi có HV đó đếm lại từ bảng (cùng cách đếm, cùng chữ với `thongBaoSapNhan`); không còn HV nào thì gỡ.
 * Đợt 23 (N397): ai ĐÃ ĐỌC tin đó thì nhận một tin để biết ghi tên HV không tới nữa (trừ người bấm); chưa đọc thì chỉ thấy số mới. `di` = HV vừa rời lớp đến cũ.
 */
export function demLaiSapNhan(p: Principal, nguon: { id: number; code: string }, di: readonly { lop: number; lenh: number; sid: number }[], homNay: string, /** false: nơi gọi gọi `tinLenhMoViecChinh` sau đó. */ go = true): void {
  if (!di.length) return;
  const ids = [...new Set(di.map((x) => x.lop))], dem = demNhan(nguon.id, ids, homNay);
  /* Đọc TRƯỚC khi sửa tin: `hv` lúc này còn là danh sách người ta đã đọc (tin gửi trước Đợt 23 không có `hv` → tính khi gửi từ ngày ra quyết định trở đi). */
  const daDoc = ![...dem.values()].some((x) => x.daDoc) ? [] : db().prepare(`SELECT DISTINCT n.user_id AS u, j.value ->> 'lop' AS lop, j.value ->> 'lenh' AS lenh, s.id AS sid, s.full_name AS ten, c.code AS ma
      FROM json_each(?1) j CROSS JOIN notifications n JOIN students s ON s.id = j.value ->> 'sid' JOIN classes c ON c.id = j.value ->> 'lop' JOIN lenh_chuyen_lop l ON l.id = j.value ->> 'lenh'
     WHERE n.dedup_key >= 'sap_nhan:' || (j.value ->> 'lop') || ':' || ?2 || ':' AND n.dedup_key < 'sap_nhan:' || (j.value ->> 'lop') || ':' || ?2 || ';'
       AND n.title LIKE 'Sắp nhận%' AND n.read_at IS NOT NULL AND n.user_id IS NOT ?3 AND CASE WHEN n.hv IS NULL THEN substr(n.dedup_key, -10) >= date(l.tao_luc, '+7 hours') ELSE EXISTS (SELECT 1 FROM json_each(n.hv) h WHERE h.value = s.id) END`)
    .all(JSON.stringify(di), String(nguon.id), p.userId) as { u: number; lop: number; lenh: number; sid: number; ten: string; ma: string }[];
  const luc = nowIso(), dinh = tinNhanCua(nguon.id, ids).filter((t) => (t.sap || t.ngay === homNay) && di.some((d) => d.lop === t.lop && trongTin(t)(d)));
  const vaoHet = dinh.filter((t) => !demCua(dem.get(t.lop)!, trongTin(t)).n).map((t) => t.lop);
  suaTinNhan(nguon.code, dinh, dem, daCoTinVao(nguon.id, vaoHet, homNay), homNay);
  notifyLo(daDoc.map((r) => ({ nhom: 'biet', userId: r.u, kind: 'khong_toi', title: `${r.ten} không chuyển tới lớp ${r.ma} nữa`, body: `Từ ${nguon.code}`,
    entityType: 'class', entityId: r.lop, hv: [r.sid], dedupKey: `khong-toi:${r.lenh}:${luc}`, duong: `/hoc-vien/lop/${r.lop}` })));
  if (go) goNguoiHetLienQuan(di.map((x) => x.lenh));   // N570 ③
}

/** HV của lớp nguồn vào từng lớp đến: đang chờ (mọi tuần), hoặc đã vào HÔM NAY và còn ở lớp (như `daCoTinVao`; Đợt 24d).
 * Đợt 23, dò luôn ở đây để lượt không ai cần báo khỏi tốn thêm câu: `khongToi` = lớp đang có tin "không chuyển tới nữa", `daDoc` = có người đã đọc tin "Sắp nhận". Một câu mỗi lô lớp. */
type DongNhan = { lenh: number; sid: number; tt: string; tuan: string; ten: string; /** N559: lộ trình mới của HV */ ltm: number | null };
type LopNhan = { ma: string; dong: DongNhan[]; khongToi: boolean; daDoc: boolean };
function demNhan(nguonId: number, lopIds: readonly number[], homNay: string): Map<number, LopNhan> {
  return new Map((db().prepare(`SELECT c.id, c.code AS ma,
      json_group_array(json_object('lenh', l.id, 'sid', l.student_id, 'tt', l.trang_thai, 'tuan', l.tuan_bat_dau, 'ten', (SELECT s_.full_name FROM students s_ WHERE s_.id = l.student_id), 'ltm', ${LTM_SQL('l')})) FILTER (WHERE l.id IS NOT NULL) AS dong,
      EXISTS (SELECT 1 FROM notifications n WHERE n.dedup_key >= 'khong-toi:' AND n.dedup_key < 'khong-toi;' AND n.entity_id = c.id) AS khong_toi,
      EXISTS (SELECT 1 FROM notifications n WHERE n.dedup_key >= 'sap_nhan:' || c.id || ':' || ?2 || ':' AND n.dedup_key < 'sap_nhan:' || c.id || ':' || ?2 || ';' AND n.title LIKE 'Sắp nhận%' AND n.read_at IS NOT NULL) AS da_doc
      FROM classes c LEFT JOIN lenh_chuyen_lop l ON l.lop_dich_id = c.id AND l.lop_nguon_id = CAST(?2 AS INTEGER) AND (l.trang_thai = 'cho' OR (l.trang_thai = 'da_chuyen' AND l.tuan_bat_dau = ?3
        AND EXISTS (SELECT 1 FROM enrollments e WHERE e.student_id = l.student_id AND e.class_id = l.lop_dich_id AND e.status = 'active')))
     WHERE c.id IN (SELECT value FROM json_each(?1)) GROUP BY c.id`)
    .all(JSON.stringify(lopIds), String(nguonId), homNay) as any[]).map((r) => [r.id as number, { ma: r.ma, dong: JSON.parse(r.dong ?? '[]'), khongToi: !!r.khong_toi, daDoc: !!r.da_doc }]));
}
/** Phần của một tin: `n` chờ, `k` vào hôm nay; `hv` = HV mà chữ tin đang nói tới (còn ai chờ thì những HV chờ); không còn ai: `n` = `k` = 0. */
type DemNhan = { ma: string; n: number; k: number; tuan: string[]; hv: number[]; /** N559: HV Lộ trình mới trong `hv`, "{HV}: LT2 (trước: LT1), Target 7, KQ 6.0". */ ltm: string[] };
function demCua(x: LopNhan, giu: (d: DongNhan) => boolean): DemNhan {
  const ds = x.dong.filter(giu), cho = ds.filter((d) => d.tt === 'cho'), vao = ds.filter((d) => d.tt !== 'cho'), ke = cho.length ? cho : vao, rieng = <T>(a: T[]) => [...new Set(a)];
  return { ma: x.ma, n: cho.length, k: rieng(vao.map((d) => d.sid)).length, tuan: rieng(cho.map((d) => d.tuan)).sort(), hv: rieng(ke.map((d) => d.sid)), ltm: chuLtm(ke.filter((d) => d.ltm)) };
}
/** Ghi rõ ba HV quyết sau cùng, còn lại đếm số: tin đọc được và số câu không theo số HV (mỗi HV ba câu). */
function chuLtm(ds: DongNhan[]): string[] {
  const ro = ds.sort((a, b) => b.lenh - a.lenh).slice(0, 3).map((d) => `${d.ten}: ${thongTinLoTrinhMoi(d.ltm!, d.tuan, { tuLop: '', daMo: d.tt === 'da_chuyen' }).gon}`);
  return ds.length > 3 ? [...ro, `${ds.length - 3} HV khác`] : ro;
}
/** `{người}:{quyết định}` đã có tin "{HV} chuyển vào lớp…" (tin lẻ, hoặc dòng trong tin một lượt) về HV vào các lớp `ids` hôm nay — không thêm "Đã nhận k HV". Chỉ đọc khi có tin toàn HV đã vào. */
const daCoTinVao = (nguonId: number, ids: readonly number[], homNay: string): Set<string> => new Set(!ids.length ? [] : (db().prepare(`SELECT DISTINCT l.id AS lenh, n.user_id AS u FROM lenh_chuyen_lop l
      JOIN enrollments e ON e.student_id = l.student_id AND e.class_id = l.lop_dich_id AND e.status = 'active'
      JOIN notifications n ON n.dedup_key = 'transfer:' || e.id OR (n.dedup_key >= 'cl-luot:' AND n.dedup_key < 'cl-luot;' AND instr(n.body, '"transfer:' || e.id || '"'))
     WHERE l.lop_nguon_id = ? AND l.trang_thai = 'da_chuyen' AND l.tuan_bat_dau = ? AND l.lop_dich_id IN (${DS_JSON})`)
    .all(nguonId, homNay, JSON.stringify([...new Set(ids)])) as { lenh: number; u: number }[]).map((r) => `${r.u}:${r.lenh}`));
/** N329: các HV `hv` cùng vào một lớp trong một lần thi hành → GV bộ môn + Head lớp đến MỘT tin chung (GVCN đã có tin từng HV). Khoá như "Sắp nhận": `raLenh` sửa tiếp đúng tin này. */
function baoDaNhan(p: Principal, nguonId: number, lopId: number, ls: readonly { id: number; student_id: number }[], ngay: string): void {
  const l = db().prepare(`SELECT code, branch_id, (SELECT code FROM classes WHERE id = ?) AS nguon FROM classes WHERE id = ?`).get(nguonId, lopId) as { code: string; branch_id: number; nguon: string };
  const homNay = demoToday(), hv = ls.map((x) => x.student_id);
  notifyLo([...nguoiVaoLop(lopId, l.branch_id)].filter(([u, gvcn]) => !gvcn && u !== p.userId && !hv.every((sid) => daBietSapNhan(sid, u))).map(([userId]) => ({ nhom: 'biet', userId, kind: 'sap_nhan', title: `Đã nhận ${hv.length} HV vào lớp ${l.code}`, hv,
    body: `Từ ${l.nguon} · vào lớp từ ${ngay === homNay ? 'hôm nay' : tuanLich(ngay, homNay)}`, entityType: 'class', entityId: lopId, dedupKey: khoaNhan(lopId, nguonId, homNay, null, ls.map((x) => x.id)), duong: `/hoc-vien/lop/${lopId}` })));
}
const duoiLtm = (x: DemNhan) => x.ltm.map((c) => ` · ${c}`).join('');
const chuNhan = (x: DemNhan, maNguon: string, homNay: string): [string, string] => (x.n
  ? [`Sắp nhận ${x.n} HV vào lớp ${x.ma}`, `Từ ${maNguon} · vào lớp từ ${x.tuan.map((w) => tuanLich(w, homNay)).join(', ')}${x.k ? ` · đã nhận ${x.k} hôm nay` : ''}${duoiLtm(x)}`]
  : [`Đã nhận ${x.k} HV vào lớp ${x.ma}`, `Từ ${maNguon} · vào lớp từ hôm nay${duoiLtm(x)}`]);
/** Sửa / gỡ các tin ĐÃ gửi `tin` theo số đếm hiện tại, mỗi tin chỉ kể HV của mình. Người đã có tin "chuyển vào lớp" của mọi HV trong tin (`daBiet`) thì gỡ. Không bật lại. Tối đa hai câu ghi. */
function suaTinNhan(maNguon: string, tin: readonly TinNhan[], dem: ReadonlyMap<number, LopNhan>, daBiet: ReadonlySet<string>, homNay: string): void {
  if (!tin.length) return;
  const het: number[] = [], doi: unknown[][] = [];
  for (const t of tin) {
    const lop = dem.get(t.lop), cua = (lop?.dong ?? []).filter(trongTin(t)), x = lop && demCua(lop, trongTin(t));
    if (!x || (!x.n && (!x.k || cua.every((d) => daBiet.has(`${t.u}:${d.lenh}`))))) { het.push(t.id); continue; }
    /* Loại đi theo chữ (Đợt 23): còn ai chờ → "Sắp nhận" là việc của mọi người nhận; đã vào hết → chỉ GVCN lớp đến là việc, GV bộ môn và Head để biết (N329). */
    const [title, body] = chuNhan(x, maNguon, homNay), n = { kind: 'sap_nhan', dedupKey: 'sap_nhan:', title };
    const cn = xepTin({ ...n, nhom: 'viec' }), khac = xepTin({ ...n, nhom: x.n ? 'viec' : 'biet' });
    doi.push([t.id, title, body, JSON.stringify(x.hv), cn.loai, khac.loai, cn.cua_ban, khac.cua_ban, cn.gop, khac.gop]);
  }
  if (het.length) db().prepare(`DELETE FROM notifications WHERE id IN (${DS_JSON})`).run(JSON.stringify(het));
  if (!doi.length) return;
  const la = `user_id IN (SELECT user_id FROM teacher_assignments WHERE class_id = notifications.entity_id AND is_core = 1 AND status = 'active')`, o = (i: number) => `j.value ->> ${i}`;
  db().prepare(`UPDATE notifications SET title = ${o(1)}, body = ${o(2)}, hv = ${o(3)}, loai = CASE WHEN ${la} THEN ${o(4)} ELSE ${o(5)} END, cua_ban = CASE WHEN ${la} THEN ${o(6)} ELSE ${o(7)} END, gop = CASE WHEN ${la} THEN ${o(8)} ELSE ${o(9)} END
    FROM json_each(?) j WHERE notifications.id = ${o(0)}`).run(JSON.stringify(doi));
}

/** Lời gọi sắp hết giờ — chưa ghi, gửi lại là được (không phải lỗi luật; lượt tự duyệt N334 thử lại ở lần quét sau). */
export const CHUA_KIP_CHUYEN = 'Chưa kịp chuyển — gửi lại';
/** Đề xuất chuyển lớp của GVCN còn chờ duyệt. */
export const DE_XUAT_CHO = `loai = 'de_xuat_chuyen_lop' AND doi_tuong_loai = 'student:chuyen-lop' AND trang_thai = 'cho'`;
/**
 * TRONG tx (PR-84): HV đã có quyết định từ đường khác (panel, chọn nhiều HV, chốt Cuối khoá) → đề xuất đang chờ đóng ngay trong lượt lưu, không đợi lượt quét —
 * để Hoàn tác trả lại được. `tru` = thẻ đang được duyệt (hộp tự chốt "Đã duyệt").
 */
export function dongDeXuatCho(sids: readonly number[], boi: number | null, tru: number | null = null): void {
  const ds = db().prepare(`SELECT doi_tuong_id AS sid FROM yeu_cau_duyet WHERE ${DE_XUAT_CHO} AND doi_tuong_id IN (${DS_JSON}) AND id IS NOT ?`).all(JSON.stringify(sids), tru) as { sid: number }[];
  for (const { sid } of ds) {
    chotYeuCau(db(), { loai: 'de_xuat_chuyen_lop', doiTuongLoai: 'student:chuyen-lop', doiTuongId: sid }, 'tu_dong', { nguoiDuyet: boi, lyDo: 'Học viên không còn học hoặc đã có quyết định chuyển lớp' });
  }
}

export const KHOA_TIN_DOI = (lenhId: number, luc: string) => `lenh_doi:${lenhId}:${luc}`;
/**
 * PR-84 (N291 B2): người khác sửa / huỷ quyết định → người ra quyết định cũ có MỘT tin (cả lượt, mỗi lớp nguồn); tự sửa của mình, hoặc lưu lại mà không đổi gì → không tin.
 * Chỉ người CÒN chuyển lớp được ở lớp nguồn (`conChuyenLop`) — tin có tên HV. `cu` = dòng quyết định TRƯỚC khi đổi (đã ghi xong, cùng giao dịch). Trả người đã báo (không nhận thêm "Dừng hẳn" của cùng thao tác).
 */
function baoNguoiRaCu(p: Principal, nguonId: number, cu: readonly any[], viec: 'sua' | 'huy'): number[] {
  const khac = cu.filter((l) => l.nguoi_ra_lenh !== p.userId);
  if (!khac.length) return [];
  const nay = new Map((db().prepare(`SELECT l.*, s.full_name AS hv, c.code AS dich, (SELECT code FROM classes WHERE id = l.lop_nguon_id) AS nguon, (SELECT code FROM classes WHERE id = j.value ->> '$[1]') AS dich_cu, u.full_name AS nguoi
      FROM json_each(?) j JOIN lenh_chuyen_lop l ON l.id = j.value ->> '$[0]' JOIN students s ON s.id = l.student_id LEFT JOIN classes c ON c.id = l.lop_dich_id
      LEFT JOIN users u ON u.id = ?`).all(JSON.stringify(khac.map((l) => [l.id, l.lop_dich_id])), p.userId) as any[]).map((r) => [r.id as number, r]));
  const doi = viec === 'huy' ? khac : khac.filter((l) => khacQuyetDinh(l, nay.get(l.id), ['nguoi_ra_lenh']));
  const luc = nowIso(), homNay = demoToday();
  const noi = (ma: string | null, tuan: string) => [ma, tuanLich(tuan, homNay)].filter(Boolean).join(' · ');
  /* Lớp và tuần giữ nguyên → nói ô nào đổi, không ghi "A → A". */
  const than = (l: any, n: any) => (viec === 'huy' ? noi(n.dich_cu, l.tuan_bat_dau)
    : n.lop_dich_id === l.lop_dich_id && n.tuan_bat_dau === l.tuan_bat_dau ? `Chỉ đổi ${[...new Set(COT_NHAN.filter(([c]) => (l[c] ?? null) !== (n[c] ?? null)).map(([, ten]) => ten))].join(', ') || 'bàn giao'} · ${noi(n.dich, n.tuan_bat_dau)}`
      : `${noi(n.dich_cu, l.tuan_bat_dau)} → ${noi(n.dich, n.tuan_bat_dau)}`);
  const nhan = conChuyenLop([...new Set(doi.map((l) => l.nguoi_ra_lenh as number))], nguonId);
  for (const ai of nhan) {
    const ds = doi.filter((l) => l.nguoi_ra_lenh === ai), l = ds[0], n = nay.get(l.id);
    const mot = ds.length === 1;
    notify({ nhom: 'biet', userId: ai, kind: 'lenh_doi',
      title: `${n.nguoi} ${viec === 'huy' ? 'huỷ' : 'đổi'} quyết định chuyển lớp · ${mot ? n.hv : `${n.nguon} · ${ds.length} HV`}`,
      body: mot ? than(l, n) : null,
      ...(mot ? { entityType: 'student', entityId: l.student_id } : { entityType: 'class', entityId: nguonId, duong: `/hoc-vien/lop/${nguonId}` }),
      dedupKey: KHOA_TIN_DOI(l.id, luc) });
  }
  return nhan;
}
const COT_NHAN = [['ly_do', 'lý do'], ['muc_tieu', 'Target'], ['khong_cam_ket', 'Target'], ['ngay_thi', 'ngày thi'], ['huong', 'hướng'], ['ngay_xem_lai', 'ngày xem lại'], ['reset_bac', 'bậc vi phạm']] as const;

export function docLenh(id: number): any {
  const l = db().prepare('SELECT * FROM lenh_chuyen_lop WHERE id = ?').get(id) as any;
  if (!l) throw notFound('Không tìm thấy quyết định chuyển lớp');
  return l;
}

/**
 * Q6 + PR-S5F-a: sửa / huỷ khi lệnh còn `cho`. Lệnh đã tới tuần mà còn `cho` là lệnh CHƯA chuyển được (lớp chuyển đến bị kết thúc, lệch luật…) —
 * Quản lý phải huỷ được hoặc sửa sang tuần mới, không để kẹt. Lệnh không còn `cho` → 409 (vừa thi hành / đã huỷ).
 */
export const quyenLenh = (p: Principal, l: any): boolean => !khoaLenhNguoiKhac(p, l) && duocChuyenLop(p, l.lop_nguon_id);   // N143: + Admin chi nhánh
export { LOI_LENH_HEAD, khoaLenhNguoiKhac };

function kiemConSuaDuoc(l: any) {
  if (l.trang_thai !== 'cho') throw conflict(l.trang_thai === 'huy' ? 'Quyết định chuyển lớp đã được huỷ.' : 'Quyết định chuyển lớp vừa được thi hành.');
}

export function suaLenh(p: Principal, id: number, v: Partial<DongLenhVao>): void {
  const l = docLenh(id);
  if (!duocChuyenLop(p, l.lop_nguon_id)) throw chanChuyenLop();
  if (!quyenLenh(p, l)) throw forbidden(LOI_LENH_HEAD);
  kiemConSuaDuoc(l);
  const gop: DongLenhVao = {
    studentId: l.student_id, huong: (v.huong ?? l.huong) as HuongLenh, toClassId: v.toClassId !== undefined ? v.toClassId : l.lop_dich_id,
    tuan: v.tuan ?? l.tuan_bat_dau, mucTieu: v.mucTieu !== undefined ? v.mucTieu : ghepMucTieu(l.muc_tieu, l.khong_cam_ket),
    ngayThi: v.ngayThi !== undefined ? v.ngayThi : l.ngay_thi, lyDo: v.lyDo !== undefined ? v.lyDo : l.ly_do,
    ngayXemLai: v.ngayXemLai !== undefined ? v.ngayXemLai : l.ngay_xem_lai, resetBac: v.resetBac !== undefined ? v.resetBac : !!l.reset_bac,
    banGiao: v.banGiao,
  };
  const r = raLenh(p, { lopNguonId: l.lop_nguon_id, boiCanh: l.boi_canh, tuanChung: null, dongs: [gop] });
  if (r.failed.length) throw badRequest(r.failed[0].message);
}

/** Huỷ MỘT lệnh còn `cho` trong giao dịch đang mở — không kiểm quyền, không gửi chuông (nơi gọi lo). */
/** N347: tuần vào lớp mới khác quyết định trước (hoặc chưa có quyết định). */
export const doiTuanVao = (cu: { huong: string; tuan_bat_dau: string } | undefined, tuan: string): boolean => cu?.huong !== 'fast_track' || mondayOf(cu.tuan_bat_dau) !== mondayOf(tuan);

/**
 * N347 ④, TRONG tx: quyết định Giữa khoá sang FT của lớp luật mới cũng có MT0; bỏ (huỷ, đổi hướng) thì MT0 về theo Lộ trình tiếp theo. Trong cửa sổ Chốt lộ trình,
 * bỏ "Theo luồng" → không tạo mới. `mo` = quyết định chờ lại (Khôi phục, Hoàn tác). Lớp Final trước 04/01/2027, lớp nguồn FT: không làm gì.
 */
export function mt0GiuaKhoa(p: Principal, lopId: number, hang: readonly { sid: number; len: boolean; tuLen: boolean; mucTieu: number | null; doiTuan: boolean; mo?: boolean }[]): void {
  const can = hang.filter((h) => h.len || h.tuLen);
  const pr = can.length ? classProgressMany([lopId]).get(lopId) : null;
  if (!pr || !finalRoiMt0(pr.finalWeekStart)) return;
  const chiDoi = mondayOf(demoToday()) >= mocLoTrinh(pr.finalWeekStart!).nhacTu;
  const ltt = new Map<number, Huong>();
  theoLo(can.filter((h) => !h.len).map((h) => h.sid), (lo, ph) => {
    for (const r of db().prepare(`SELECT student_id, huong FROM lo_trinh_tiep_theo WHERE class_id = ? AND student_id IN (${ph})`).all(lopId, ...lo) as any[]) ltt.set(r.student_id, r.huong);
  });
  dongBoMt0(p.userId, can.map((h) => ({
    studentId: h.sid, classId: lopId, ma: pr.programmeCode as ProgrammeCode, huong: h.len ? 'fast_track' : ltt.get(h.sid) ?? 'chua_quyet', mucTieu: h.len ? h.mucTieu : null,
    doiTuan: h.doiTuan, chiDoi: chiDoi || !h.len, mo: h.mo,
  })));
}

/** TRONG tx: huỷ các quyết định đang chờ `ls` (một câu mỗi bảng, không theo số HV). KHÔNG tính lại bổ trợ Final / MT0 — nơi gọi tính một lần cho cả lô. */
export function huyCacLenh(p: Principal, ls: readonly any[], why: string | null): void {
  if (!ls.length) return;
  const conn = db(), luc = nowIso(), sids = JSON.stringify(ls.map((l) => l.student_id));
  const r = conn.prepare(
    `UPDATE lenh_chuyen_lop SET trang_thai = 'huy', huy_boi = ?, huy_luc = ?, ly_do_huy = ?, sua_luc = ? WHERE id IN (${DS_JSON}) AND trang_thai = 'cho'`,
  ).run(p.userId, luc, why, luc, JSON.stringify(ls.map((l) => l.id)));
  if (r.changes !== ls.length) throw conflict('Quyết định chuyển lớp vừa được thi hành hoặc đã huỷ.');
  const daXn = ls.filter((l) => l.xac_nhan_luc).map((l) => l.id as number);
  if (daXn.length) thuTinBanGiao(daXn);   // chỉ phiếu đã xác nhận mới có tin gửi GV lớp đến
  /* OV-13m: lệnh của Bước tiếp "Lộ trình mới · Lớp khác" bị huỷ (ở đâu cũng vậy) → lộ trình về "Chọn bước tiếp", không kẹt ở lựa chọn không còn lệnh.
     ponytail: ghi theo từng lộ trình — lệnh loại này ra từng HV một, không ra theo lô Cuối khoá. */
  const cuaLenh = new Map(ls.map((l) => [l.id, l]));
  for (const bt of conn.prepare(`SELECT id, student_id, buoc_tiep, buoc_tiep_hen, buoc_tiep_luc, buoc_tiep_boi, buoc_tiep_json, json_extract(buoc_tiep_json, '$.lenhId') AS lenh FROM learning_cycles WHERE student_id IN (${DS_JSON}) AND (buoc_tiep = 'lo_trinh_moi' OR (buoc_tiep = 'hoc_tiep' AND buoc_tiep_hen IS NOT NULL))`).all(sids) as any[]) {
    if (cuaLenh.get(bt.lenh)?.student_id !== bt.student_id) continue;
    conn.prepare('UPDATE learning_cycles SET buoc_tiep = NULL, buoc_tiep_luc = NULL, buoc_tiep_boi = NULL, buoc_tiep_json = NULL, buoc_tiep_hen = NULL WHERE id = ?').run(bt.id);
    addJourney({ studentId: bt.student_id, cycleId: bt.id, eventType: 'buoc_tiep', eventDate: demoToday(), title: `Sau thi: huỷ hẹn ${bt.buoc_tiep === 'hoc_tiep' ? 'Học tiếp' : 'Lộ trình mới'}`, detail: why,
      refTable: 'learning_cycles', refId: bt.id, createdBy: p.userId, dedupKey: `buoc_tiep:${bt.id}:${nowIso()}` });
    writeAudit({ actorUserId: p.userId, action: 'cycle.buoc_tiep', entityType: 'learning_cycle', entityId: bt.id,
      before: { buocTiep: bt.buoc_tiep, buocTiepHen: bt.buoc_tiep_hen ?? null }, after: { buocTiep: null, buocTiepHen: null, _nguon: 'Huỷ quyết định chuyển lớp', _lenh: bt.lenh, _luu: [bt.buoc_tiep, bt.buoc_tiep_luc, bt.buoc_tiep_boi, bt.buoc_tiep_json, bt.buoc_tiep_hen] } });
  }
  const ten = new Map((conn.prepare(`SELECT id, full_name FROM students WHERE id IN (${DS_JSON})`).all(sids) as any[]).map((h) => [h.id, h.full_name as string]));
  writeAuditLo(ls.map((l) => ({ actorUserId: p.userId, action: 'lenh_chuyen.huy', entityType: 'student', entityId: l.student_id, entityLabel: ten.get(l.student_id) ?? null, before: { huong: l.huong, tuan: l.tuan_bat_dau }, after: { lyDo: why } })));
}

export function huyMotLenh(p: Principal, l: any, why: string | null): void {
  const conn = db();
  huyCacLenh(p, [l], why);
  if (l.boi_canh === 'cuoi-khoa') dongBoCheTaiFinal(p, l.lop_nguon_id, [l.student_id]);   // PR-CT2 (§8): không còn quyết định → huỷ bổ trợ Final chưa ai đụng
  /* N20: huỷ Lên FT Cuối khoá (cả T6–CN — không qua khoá cuối tuần) → MT0 chưa điểm huỷ theo, như khi sửa sang hướng khác (`dongBoMt0`). */
  if (l.boi_canh === 'cuoi-khoa' && l.huong === 'fast_track') {
    const ma = (conn.prepare('SELECT programme_code FROM classes WHERE id = ? AND is_fast_track = 0').get(l.lop_nguon_id) as any)?.programme_code;
    if (ma) dongBoMt0(p.userId, [{ studentId: l.student_id, classId: l.lop_nguon_id, ma, huong: 'chua_quyet', mucTieu: null }]);
  } else if (l.boi_canh === 'giua-khoa') mt0GiuaKhoa(p, l.lop_nguon_id, [{ sid: l.student_id, len: false, tuLen: l.huong === 'fast_track', mucTieu: null, doiTuan: true }]);
}

/** N555: Hoàn tác Kết thúc học trả lại quyết định này được không: đúng quyền, lớp đến còn chạy. */
export const duocHuyLenh = (p: Principal, id: number): boolean => { const l = docLenh(id); return quyenLenh(p, l) && (!l.lop_dich_id || !!db().prepare(`SELECT 1 FROM classes WHERE id = ? AND status = 'active'`).get(l.lop_dich_id)); };
/**
 * Đợt 71l (L1-L03): người đã ĐỌC một tin về quyết định `l` (Bàn giao, Nhận thông tin, Trao đổi với PH, Sắp nhận, Lộ trình mới, việc và tin của Admin, GVCN lớp mới; cả dòng trong tin gộp). Một câu, đi chỉ mục khoá tin.
 */
function daDocTinLenh(l: any): number[] {
  const CO_HV = `(n.hv IS NULL OR EXISTS (SELECT 1 FROM json_each(n.hv) h WHERE h.value = l.student_id))`;
  return (db().prepare(`WITH l AS MATERIALIZED (SELECT * FROM lenh_chuyen_lop WHERE id = ?), v AS MATERIALIZED (SELECT t.id FROM l JOIN tasks t ON t.tuyen_loai = 'chuyen_lop' AND t.tuyen_khoa IN ${LO_LENH_SQL('l.id')}),
      k AS MATERIALIZED (SELECT 'cl-bg:' || lop_nguon_id || ':' || id AS tu, NULL AS den FROM l UNION ALL SELECT 'cl-ltm:' || id, NULL FROM l UNION ALL SELECT 'cl-khong-bg:' || id, NULL FROM l
        UNION ALL SELECT 'cl-nt:' || d.viec_id || ':' || l.id, NULL FROM l JOIN viec_nhan_tin_dong d ON d.lenh_id = l.id UNION ALL SELECT 'bao-ph-moi:' || b.id || ':' || b.tao_luc, NULL FROM l JOIN viec_bao_ph b ON b.lenh_chuyen_id = l.id
        UNION ALL SELECT 'sap_nhan:' || lop_dich_id || ':' || lop_nguon_id || ':', 'sap_nhan:' || lop_dich_id || ':' || lop_nguon_id || ';' FROM l UNION ALL SELECT 'nt-ad:' || id || ':', 'nt-ad:' || id || ';' FROM v
        UNION ALL SELECT 'gv:van_hanh:' || c.id || ':', 'gv:van_hanh:' || c.id || ';' FROM l CROSS JOIN v JOIN tasks c ON c.parent_task_id = v.id JOIN task_students s ON s.task_id = c.id AND s.student_id = l.student_id)
    SELECT n.user_id AS u FROM k CROSS JOIN l JOIN notifications n ON n.dedup_key >= k.tu AND n.dedup_key < COALESCE(k.den, k.tu || '!') WHERE n.read_at IS NOT NULL AND n.created_at >= l.tao_luc AND ${CO_HV}
    UNION SELECT n.user_id FROM l JOIN notifications n ON n.dedup_key >= 'cl-luot:' AND n.dedup_key < 'cl-luot;' WHERE n.read_at IS NOT NULL AND n.created_at >= l.tao_luc AND instr(n.body, '"sid":' || l.student_id || ',')`)
    .all(l.id) as { u: number }[]).map((r) => r.u);
}

export function huyLenh(p: Principal, id: number, lyDo?: string | null, /** Hoàn tác lựa chọn đã ra quyết định này: tin chưa đọc thu lại, ai đã đọc thì đúng một tin (N405 ①). */ hoanTac = false): void {
  const l = docLenh(id);
  if (!duocChuyenLop(p, l.lop_nguon_id)) throw chanChuyenLop();
  if (!quyenLenh(p, l)) throw forbidden(LOI_LENH_HEAD);
  /* #8 (G4-08, chủ SP 11/11): huỷ là một bấm + Hoàn tác — lý do không bắt buộc (có thì ghi vào nhật ký / chuông). */
  const why = String(lyDo ?? '').trim().slice(0, 2000) || null;
  kiemConSuaDuoc(l);
  tx(() => {
    const conn = db();
    const luc = nowIso(), daDoc = hoanTac ? daDocTinLenh(l) : [];
    huyMotLenh(p, l, why);
    const ma = new Map((conn.prepare('SELECT id, code FROM classes WHERE id IN (?, ?)').all(l.lop_nguon_id, l.lop_dich_id ?? l.lop_nguon_id) as any[]).map((r) => [r.id as number, r.code as string]));
    const nguon = { id: l.lop_nguon_id, code: ma.get(l.lop_nguon_id)! };
    const daBao = baoNguoiRaCu(p, l.lop_nguon_id, [l], 'huy');
    if (hoanTac) boDongLuot({ sid: l.student_id, tu: l.tao_luc });
    dongBoLienPhongLenh([l.id], p.userId, { daBao, hoanTac });   // LPB-0: việc mở tự đóng / đã báo → Báo lại PH · đã xác nhận → tin Cập nhật
    if (hoanTac && l.lop_dich_id) demLaiSapNhan(p, nguon, [{ lop: l.lop_dich_id, lenh: l.id, sid: l.student_id }], demoToday());
    const hv = conn.prepare('SELECT full_name FROM students WHERE id = ?').get(l.student_id) as any;
    const nhan = hoanTac ? new Map<number, Set<number>>() : nguoiNhanCuaLop([l.lop_nguon_id, ...(l.lop_dich_id ? [l.lop_dich_id] : [])]);
    /* Hoàn tác: ai vừa có tin của chính lần này ("không chuyển tới lớp … nữa", người ra quyết định cũ) thì thôi. */
    const vuaCo = new Set(!daDoc.length ? [] : (conn.prepare(`SELECT user_id AS u FROM notifications WHERE dedup_key >= ? AND dedup_key < ? AND created_at >= ?`).all(`khong-toi:${id}:`, `khong-toi:${id};`, luc) as { u: number }[]).map((r) => r.u).concat(daBao,
      /* Người vừa có việc "Báo lại · Huỷ": việc đó đã nói quyết định huỷ. */
      (conn.prepare(`SELECT n.user_id AS u FROM viec_bao_ph v JOIN notifications n ON n.dedup_key = 'bao-ph-moi:' || v.id || ':' || v.tao_luc WHERE v.student_id = ? AND v.trang_thai = 'mo' AND v.lenh_mau = 'huy' AND n.created_at >= ?`).all(l.student_id, luc) as { u: number }[]).map((r) => r.u)));
    const tatCa = new Set(hoanTac ? daDoc.filter((u) => !vuaCo.has(u)) : [...(nhan.get(l.lop_nguon_id) ?? []), ...(l.lop_dich_id ? nhan.get(l.lop_dich_id) ?? [] : [])]);
    for (const userId of tatCa) {
      if (userId === p.userId) continue;
      notify({ nhom: hoanTac ? 'biet' : 'bo',
        userId, kind: hoanTac ? 'lenh_huy' : 'huy_lenh', title: `Đã huỷ quyết định chuyển lớp · ${hv?.full_name ?? 'học viên'}`,
        body: `${ma.get(l.lop_nguon_id)}${l.lop_dich_id ? ` → ${ma.get(l.lop_dich_id)}` : ''}${why && !hoanTac ? ` · ${why}` : ''}`,
        entityType: 'student', entityId: l.student_id, dedupKey: `${hoanTac ? 'lenh_huy' : 'huy_lenh'}:${id}`,
      });
    }
    if (!hoanTac && l.lop_dich_id) demLaiSapNhan(p, nguon, [{ lop: l.lop_dich_id, lenh: l.id, sid: l.student_id }], demoToday());
  });
}

export type KetQuaLenhNhieu = { ok: number[]; failed: { id: number; studentId: number; message: string }[] };

function docDanhSachLenh(v: unknown, toiDa = LO_HANG_LOAT_EM): number[] {
  if (!Array.isArray(v) || !v.length) throw badRequest('Chưa chọn quyết định nào.');
  const ds = [...new Set(v.map(Number))];
  if (ds.some((x) => !Number.isInteger(x) || x <= 0)) throw badRequest('Mã quyết định không hợp lệ.');
  if (ds.length > toiDa) throw loi(400, 'Tối đa {LO_HANG_LOAT_EM} quyết định một lần.', { LO_HANG_LOAT_EM });
  return ds;
}

/**
 * HUỶ NHIỀU QUYẾT ĐỊNH CHUYỂN LỚP MỘT LẦN (PR-LUI-b) — một lý do chung (bắt buộc, không tối thiểu ký tự — PR-MTa T7), mỗi lệnh một giao dịch, lệnh lỗi vào `failed`.
 * Chuông: MỘT cho mỗi người nhận và mỗi lớp nguồn ("Đã huỷ n quyết định chuyển lớp · MB FT 101"), không một chuông mỗi học viên. ≤ `LO_HANG_LOAT_EM` lệnh một lần ghi.
 * Không lệnh nào trong phạm vi người gọi → 403 cả lô.
 */
export function huyNhieuLenh(p: Principal, ids: unknown, lyDo: unknown, /** Dừng cả tuyến: mọi quyết định của lô, không theo trần một lần gọi. */ toiDa?: number, /** Đã có tin khác của chính lần này. */ daCoTin: readonly number[] = []): KetQuaLenhNhieu {
  const ds = docDanhSachLenh(ids, toiDa);
  const why = String(lyDo ?? '').trim().slice(0, 2000) || null;   // #8: lý do không bắt buộc
  const kq: KetQuaLenhNhieu = { ok: [], failed: [] };
  const daHuy: any[] = [], tinGo = { khoa: [] as string[], ph: [] as string[], doi: [] as string[] };
  let ngoaiQuyen = 0;
  let loiQuyen: HttpError | null = null;   // cả lô ngoài quyền → ném đúng câu (quyết định Head chốt: nhờ Head, không nói sai là thiếu vai)
  gomChuongViecChinh(() => { for (const id of ds) {   // S5: chuông việc chính Dừng hẳn của cả lượt — một lần, không theo số quyết định
    let l: any = null;
    try {
      l = docLenh(id);
      if (!quyenLenh(p, l)) { ngoaiQuyen += 1; throw (loiQuyen = khoaLenhNguoiKhac(p, l) ? forbidden(LOI_LENH_HEAD) : chanChuyenLop()); }   // N63 ①: lệnh Cuối khoá — CX không
      kiemConSuaDuoc(l);
      const gom = { khoa: [] as string[], ph: [] as string[], doi: [] as string[] };
      tx(() => { huyMotLenh(p, l, why); dongBoLienPhongLenh([l.id], p.userId, { khung: false, gom, henNghi: false }); });   // LPB-0 (rà PTA #2266): đồng bộ CÙNG giao dịch huỷ
      kq.ok.push(id); daHuy.push(l); tinGo.khoa.push(...gom.khoa); tinGo.ph.push(...gom.ph); tinGo.doi.push(...gom.doi);   // chỉ lệnh huỷ XONG: lệnh lỗi giữ nguyên tin
    } catch (e) {
      if (!(e instanceof HttpError)) throw e;
      kq.failed.push({ id, studentId: l?.student_id ?? 0, message: e.message });
    }
  }
  /* N204 H1: khung một lần chuyển đồng bộ MỘT lần cho cả lượt (không dựng lại tuyến lô sau từng lệnh). Lỗi giữa chừng: khung tự khớp lại ở lần đổi lô kế tiếp. */
  if (daHuy.length) tx(() => {
    goTinGom(tinGo);   // các lệnh thường nằm chung một tin lượt → sửa tin một lần, không một lần mỗi lệnh
    const daBao = [...new Set(daHuy.map((x) => x.lop_nguon_id as number))].flatMap((id) => baoNguoiRaCu(p, id, daHuy.filter((x) => x.lop_nguon_id === id), 'huy'));   // PR-84: ai đã có tin "huỷ quyết định" thì không thêm "Dừng hẳn"
    dongBoKhungChuyenLop(daHuy.map((x) => x.id), p.userId, [...daBao, ...daCoTin]);
    baoHenNghi(daHuy.map((x) => x.id), p.userId, daBao);
  });
  });
  if (ngoaiQuyen === ds.length) throw loiQuyen ?? chanChuyenLop();
  guiChuongHuyNhieu(p, daHuy, why);
  return kq;
}

/** Một chuông / người nhận / lớp nguồn. `dedupKey` theo lệnh đầu của nhóm: gọi lại cùng lô không nhân chuông. */
function guiChuongHuyNhieu(p: Principal, ds: any[], why: string | null) {
  if (!ds.length) return;
  const conn = db();
  const theoNguon = new Map<number, any[]>();
  for (const l of ds) { if (!theoNguon.has(l.lop_nguon_id)) theoNguon.set(l.lop_nguon_id, []); theoNguon.get(l.lop_nguon_id)!.push(l); }
  const lopIds = [...new Set(ds.flatMap((l) => [l.lop_nguon_id, ...(l.lop_dich_id ? [l.lop_dich_id] : [])]))];
  const nhan = nguoiNhanCuaLop(lopIds);
  const ma = new Map<number, string>();
  theoLo(lopIds, (lo, ph) => { for (const r of conn.prepare(`SELECT id, code FROM classes WHERE id IN (${ph})`).all(...lo) as any[]) ma.set(r.id, r.code); });
  for (const [nguonId, nhom] of theoNguon) {
    const nguon = { id: nguonId, code: ma.get(nguonId)! };
    demLaiSapNhan(p, nguon, nhom.flatMap((l) => (l.lop_dich_id ? [{ lop: l.lop_dich_id, lenh: l.id, sid: l.student_id }] : [])), demoToday());
    const tatCa = new Set([...(nhan.get(nguonId) ?? []), ...nhom.flatMap((l) => (l.lop_dich_id ? [...(nhan.get(l.lop_dich_id) ?? [])] : []))]);
    for (const userId of tatCa) {
      if (userId === p.userId) continue;
      notify({ nhom: 'bo',
        userId, kind: 'huy_lenh', title: `Đã huỷ ${nhom.length} quyết định chuyển lớp · ${ma.get(nguonId)}`, body: why,
        entityType: 'class', entityId: nguonId, dedupKey: `huy_lenh_lo:${nhom[0].id}`, duong: `/hoc-vien/lop/${nguonId}`,
      });
    }
  }
}

/** TRONG tx: quyết định `l` chờ lại (Khôi phục, Hoàn tác) → phần đi kèm của quyết định Cuối khoá lớp thường như lúc ra lệnh; Giữa khoá: MT0 (N347). */
export function dongBoCuoiKhoa(p: Principal, l: any, doiTuan = true): void {
  const conn = db();
  if (l.boi_canh === 'giua-khoa') return mt0GiuaKhoa(p, l.lop_nguon_id, [{ sid: l.student_id, len: l.huong === 'fast_track', tuLen: false, mucTieu: l.muc_tieu ?? null, doiTuan, mo: true }]);
  /*
   * PR-LCa (I1): quyết định Cuối khoá lớp thường chờ lại → Lộ trình tiếp theo + MT0 theo quyết định như `raLenh` (bất biến lệnh chờ ⇒
   * LTT cùng Hướng). Hướng LTT khác là do ghi SAU khi huỷ — của GVCN (`cuLaQl: false`). Mỗi lệnh một giao dịch nên đọc theo lệnh.
   */
  const nguonThuong = l.boi_canh === 'cuoi-khoa' ? conn.prepare(
    `SELECT c.programme_code, t.huong FROM classes c LEFT JOIN lo_trinh_tiep_theo t ON t.class_id = c.id AND t.student_id = ?
      WHERE c.id = ? AND c.is_fast_track = 0`,
  ).get(l.student_id, l.lop_nguon_id) as any : null;
  if (nguonThuong) {
    dongBoTuLenh(p, [{
      studentId: l.student_id, classId: l.lop_nguon_id, ma: (nguonThuong.programme_code ?? null) as ProgrammeCode | null, huong: l.huong as Huong,
      lopDuKienId: l.lop_dich_id ?? null, mucTieu: l.muc_tieu ?? null, ngayXemLai: l.ngay_xem_lai ?? null,
      huongCu: (nguonThuong.huong ?? null) as Huong | null, cuLaQl: false, doiTuan,
    }]);
    dongBoCheTaiFinal(p, l.lop_nguon_id, [l.student_id]);   // PR-CT2 (§8): quyết định chờ lại → bổ trợ Final như lúc ra lệnh
  }
}

/** N559: khôi phục quyết định của Bước tiếp (Lộ trình mới, Học tiếp sang lớp khác) → lựa chọn mà `huyCacLenh` đã gỡ trở lại cùng quyết định, để tới tuần vẫn mở lộ trình mới. HV đã chọn bước tiếp khác thì giữ lựa chọn đó. */
function traBuocTiep(p: Principal, lenh: number, sid: number, doiTuan: string | null): void {
  const r = db().prepare(`SELECT c.id, a.after_json ->> '$._luu' AS luu FROM learning_cycles c JOIN audit_logs a ON a.id = (SELECT MAX(x.id) FROM audit_logs x WHERE x.entity_type = 'learning_cycle' AND x.entity_id = c.id AND x.action = 'cycle.buoc_tiep')
      WHERE c.student_id = ? AND c.buoc_tiep IS NULL AND a.after_json ->> '$._lenh' = ?`).get(sid, lenh) as { id: number; luu: string | null } | undefined;
  if (!r?.luu) return;
  const [chon, luc, boi, json, hen] = JSON.parse(r.luu) as [string, string | null, number | null, string, string | null], henMoi = doiTuan ?? hen;
  db().prepare(`UPDATE learning_cycles SET buoc_tiep = ?1, buoc_tiep_luc = ?2, buoc_tiep_boi = ?3, buoc_tiep_json = CASE WHEN ?4 IS NULL THEN ?5 ELSE json_set(?5, '$.vao.batDau', ?4) END, buoc_tiep_hen = ?6 WHERE id = ?7`)
    .run(chon, luc, boi, doiTuan, json, henMoi, r.id);
  writeAudit({ actorUserId: p.userId, action: 'cycle.buoc_tiep', entityType: 'learning_cycle', entityId: r.id, before: { buocTiep: null, buocTiepHen: null }, after: { buocTiep: chon, buocTiepHen: henMoi, _nguon: 'Hoàn tác huỷ quyết định chuyển lớp' } });
}

/**
 * KHÔI PHỤC QUYẾT ĐỊNH CHUYỂN LỚP VỪA HUỶ (nút Hoàn tác của huỷ nhiều quyết định). Chỉ lệnh do NGƯỜI huỷ (`huy_boi` có), trong `KHOI_PHUC_LENH_GIO` giờ, học viên còn ghi danh
 * `active` ở lớp nguồn, chưa có lệnh `cho` khác, tuần bắt đầu còn ở tương lai, lớp chuyển đến còn hoạt động. Đưa về `cho`, xoá dấu huỷ.
 */
export function khoiPhucLenh(p: Principal, ids: unknown, toiDa?: number): KetQuaLenhNhieu {
  const ds = docDanhSachLenh(ids, toiDa);
  const conn = db();
  const kq: KetQuaLenhNhieu = { ok: [], failed: [] };
  const homNay = demoToday();
  const khoi: any[] = [];
  let ngoaiQuyen = 0;
  let loiQuyen: HttpError | null = null;   // cả lô ngoài quyền → ném đúng câu (quyết định Head chốt: nhờ Head, không nói sai là thiếu vai)
  /* RKC-4a (chủ SP 07/11 "không chặn cứng"; trước: chặn "quá 24 giờ" / "tuần bắt đầu đã tới" / "do hệ thống huỷ"): khôi phục lúc nào cũng được khi dữ liệu
     còn hợp lệ (em còn ở lớp nguồn, lớp đến còn chạy, chưa có quyết định khác). Tuần bắt đầu đã qua → hỏi MỘT câu, đồng ý = dời sang tuần sau. */
  const tuanSau = mondayOf(addDays(homNay, 7));
  /* D-08: MỘT câu đếm theo lô (trước: một SELECT mỗi lệnh). */
  let quaTuan = 0;
  theoLo(ds, (lo, ph) => { quaTuan += (conn.prepare(`SELECT COUNT(*) AS n FROM lenh_chuyen_lop WHERE id IN (${ph}) AND trang_thai = 'huy' AND tuan_bat_dau <= ?`).get(...lo, homNay) as any).n; });
  if (quaTuan) canXacNhan('{n} quyết định có tuần bắt đầu đã qua — khôi phục với tuần bắt đầu {tuan}?', { n: quaTuan, tuan: tuanLich(tuanSau, homNay) }, 'Khôi phục, dời tuần');
  for (const id of ds) {
    let l: any = null;
    try {
      l = docLenh(id);
      if (!quyenLenh(p, l)) { ngoaiQuyen += 1; throw (loiQuyen = khoaLenhNguoiKhac(p, l) ? forbidden(LOI_LENH_HEAD) : chanChuyenLop()); }   // N63 ①: lệnh Cuối khoá — CX không
      if (l.trang_thai === 'cho') throw conflict('Quyết định đã ở trạng thái chờ.');
      if (l.trang_thai !== 'huy') throw conflict('Quyết định đã thi hành — HV đã sang lớp mới. Muốn đổi: Chuyển lớp lại từ lớp hiện tại của HV.');
      const doiTuan = l.tuan_bat_dau <= homNay ? tuanSau : null;   // đã hỏi ở trên
      const hanDoi = doiTuan && l.han_gvcn && !l.xac_nhan_luc ? hanTruocTuanVao(doiTuan, homNay) : null;   // N333: dời tuần → hạn bàn giao theo tuần mới
      tx(() => {
        const khac = conn.prepare(`SELECT CASE WHEN ${LENH_TU_DUYET_SQL('k')} THEN 'Hệ thống' ELSE u.full_name END AS ten, s.full_name AS hv, c.code AS lop FROM lenh_chuyen_lop k JOIN students s ON s.id = k.student_id
            LEFT JOIN users u ON u.id = k.nguoi_ra_lenh LEFT JOIN classes c ON c.id = k.lop_dich_id WHERE k.student_id = ? AND k.trang_thai = 'cho'`).get(l.student_id) as any;
        if (khac) throw loi(409, '{ten} đã ra quyết định khác cho {hv}{lop}.', { ten: khac.ten ?? 'Người khác', hv: khac.hv, lop: khac.lop ? ` (${khac.lop})` : '' });
        if (!conn.prepare(`SELECT 1 FROM enrollments WHERE student_id = ? AND class_id = ? AND status = 'active'`).get(l.student_id, l.lop_nguon_id)) throw conflict('Học viên không còn học lớp nguồn.');
        if (l.lop_dich_id && !conn.prepare(`SELECT 1 FROM classes WHERE id = ? AND status = 'active'`).get(l.lop_dich_id)) throw conflict('Lớp chuyển đến đã kết thúc.');
        conn.prepare(
          `UPDATE lenh_chuyen_lop SET trang_thai = 'cho', huy_boi = NULL, huy_luc = NULL, ly_do_huy = NULL, thu_ngay = NULL, loi = NULL, sua_luc = ?,
              tuan_bat_dau = COALESCE(?, tuan_bat_dau), han_gvbm = COALESCE(?, han_gvbm), han_gvcn = COALESCE(?, han_gvcn) WHERE id = ? AND trang_thai = 'huy'`,
        ).run(nowIso(), doiTuan, hanDoi, hanDoi, id);
        if (doiTuan) l.tuan_bat_dau = doiTuan;
        traBuocTiep(p, id, l.student_id, doiTuan);
        dongBoLienPhongLenh([id], p.userId, { hoanTac: true, henNghi: false });   // LPB-0: việc đã tự đóng theo lệnh huỷ mở lại
        dongBoCuoiKhoa(p, l);
        /* PR-84 (B2): quyết định về như cũ → gỡ tin "huỷ quyết định" đã gửi người ra. */
        conn.prepare('DELETE FROM notifications WHERE dedup_key GLOB ? AND created_at >= ?').run(KHOA_TIN_DOI(id, '*'), l.huy_luc ?? '');
        guiLaiTinBanGiao(p.userId, id);
        writeAudit({ actorUserId: p.userId, action: 'lenh_chuyen.khoi_phuc', entityType: 'student', entityId: l.student_id, before: { trangThai: 'huy' }, after: { huong: l.huong, tuan: l.tuan_bat_dau } });
      });
      kq.ok.push(id); khoi.push(l);
    } catch (e) {
      if (!(e instanceof HttpError)) throw e;
      kq.failed.push({ id, studentId: l?.student_id ?? 0, message: e.message });
    }
  }
  if (ngoaiQuyen === ds.length) throw loiQuyen ?? chanChuyenLop();
  tx(() => baoHenNghi(kq.ok, p.userId));
  /* HV về đúng tin "Sắp nhận" của lượt đã xếp HV (`thongBaoSapNhan`). */
  const theoNguon = new Map<number, any[]>();
  for (const l of khoi) { if (!theoNguon.has(l.lop_nguon_id)) theoNguon.set(l.lop_nguon_id, []); theoNguon.get(l.lop_nguon_id)!.push(l); }
  for (const [nguonId, nhom] of theoNguon) {
    const nguon = conn.prepare('SELECT * FROM classes WHERE id = ?').get(nguonId) as any;
    const dich = new Map<number, any>();
    for (const l of nhom) if (l.lop_dich_id) dich.set(l.lop_dich_id, conn.prepare('SELECT id, code, programme_code, is_fast_track, branch_id FROM classes WHERE id = ?').get(l.lop_dich_id));
    thongBaoSapNhan(p, nguon, nhom.flatMap((l) => (l.lop_dich_id ? [{ lop: l.lop_dich_id as number, sid: l.student_id as number }] : [])), dich, homNay, { hoanTac: true });
  }
  tinLenhMoViecChinh(kq.ok);
  return kq;
}

// ---------------------------------------------------------------- ranh giới API

/** Ô Target của lệnh: số · "KCK" · "6.5 KCK" (OV-9); sai → null (`kiemDongLenh` báo "Ghi Target"). */
export function soHoacKck(v: unknown): MucTieuLenh | null {
  if (v === null || v === undefined || v === '') return null;
  const t = tachMucTieu(typeof v === 'number' ? v : String(v));
  if (t.target !== null && !Number.isFinite(t.target)) return null;
  return ghepMucTieu(t.target, t.kck);
}

/** Dòng từ web/API (kiểu lỏng) → `DongLenhVao`. Web cũ còn gửi `thangThi` → `ngayThi`. */
export function dongTuBody(x: any): DongLenhVao {
  return {
    studentId: Number(x?.studentId), huong: String(x?.huong ?? '') as HuongLenh, toClassId: x?.toClassId ? Number(x.toClassId) : null,
    tuan: x?.tuan ?? null, mucTieu: soHoacKck(x?.mucTieu), ngayThi: x?.ngayThi ?? x?.thangThi ?? null,
    lyDo: x?.lyDo ?? null, ngayXemLai: x?.ngayXemLai ?? null, resetBac: typeof x?.resetBac === 'boolean' ? x.resetBac : undefined,
    banGiao: typeof x?.banGiao === 'boolean' ? x.banGiao : undefined,
    ...(x?.khacChiNhanh === true ? { khacChiNhanh: true } : {}),
  };
}

/** Q4: panel cả lớp — lớp thường hết khoá (`cuoi-khoa`, thi hành theo lô), lớp FT giữa khoá (thi hành từng em). */
export function boiCanhTheoLop(lopId: number): BoiCanhLenh {
  const c = db().prepare('SELECT is_fast_track, moc_lap FROM classes WHERE id = ?').get(lopId) as any;
  if (!c) throw notFound('Không tìm thấy lớp');
  return c.is_fast_track || laLienTuc(c) ? 'giua-khoa' : 'cuoi-khoa';   // OV-6b2: lớp liên tục không có Cuối khoá — chuyển từng em như FT
}

/** PATCH: chỉ những khoá có trong thân yêu cầu mới ghi đè (khoá vắng = giữ giá trị cũ của lệnh). */
export function suaTuBody(b: any): Partial<DongLenhVao> {
  const d = dongTuBody(b ?? {});
  const v: Record<string, unknown> = {};
  for (const k of ['huong', 'toClassId', 'tuan', 'mucTieu', 'ngayThi', 'lyDo', 'ngayXemLai', 'resetBac', 'banGiao'] as const) if (b && k in b) v[k] = d[k];
  return v as Partial<DongLenhVao>;
}

// ==================================================================== THI HÀNH đúng Thứ Hai tuần bắt đầu (Task 4)

/** Q22: mỗi lượt tối đa 40 nhóm (lớp nguồn × tuần × bối cảnh); phần còn lại lượt quét sau làm. Lời gọi Netlify có hạn giờ. */
export const NHOM_TOI_DA = 40;
/** Placeholder cho lệnh KCK CHƯA có Target: `apDungMotDong`/`applyTransition` chỉ nhận số, KCK đặt ngay sau ở `datKck` (Q29-1) — số tạm không ra Hành trình. */
const TARGET_TAM = 5;

/** Đợt 62h: việc ghi ở Lịch sử khi hệ thống thi hành quyết định tới tuần ("Ngay hôm nay" do người bấm thì không). */
const VIEC_HEN = 'Chuyển lớp';
type KetQuaThiHanh = { daChuyen: number; huy: number; loi: number };

/**
 * Cron Thứ Hai (cùng chot-vang) + quét khi đọc (`quetLenhDenHan`). Chạy 2 lần liền → lần 2 không làm gì: đọc lệnh TRONG tx sau BEGIN IMMEDIATE,
 * đánh dấu `da_chuyen` TRƯỚC khi chuyển, mỗi nhóm một tx. Ngày hiệu lực luôn là Thứ Hai của lệnh, kể cả khi quét muộn (Q5).
 * PR-S5F-a: lệnh lỗi (`thu_ngay` = hôm nay) chỉ thử lại MỘT lần mỗi ngày hoặc khi Quản lý sửa (xoá `thu_ngay`) — đọc trang không ghi DB lặp lại,
 * nhóm lỗi không chiếm chỗ của nhóm khác trong 40 nhóm/lượt. Nhật ký chỉ ghi khi có em được chuyển hoặc lệnh bị huỷ.
 */
export function thiHanhLenhDenHan(homNay = demoToday(), /** Quét khi đọc: quá bấy nhiêu ms thì để nhóm còn lại cho lượt sau (N546). */ ms?: number): KetQuaThiHanh {
  const kq: KetQuaThiHanh = { daChuyen: 0, huy: 0, loi: 0 };
  const batDau = Date.now();
  for (const g of docNhomDenHan(homNay)) {
    if (ms !== undefined && Date.now() - batDau > ms) break;
    try {
      theoHen(VIEC_HEN, () => tx(() => {
        const r = thiHanhMotNhom(g, homNay);
        if (r.mat.length) kq.huy += r.mat.length;
        kq.daChuyen += r.con.length - r.loiDong.length;
        if (r.loiDong.length) traVeCho(r.loiDong, homNay);   // Q8: lệnh lỗi luật về 'cho' + cột loi — không chặn em khác
        baoPhToiTuan(daDi(r));
        thongBaoNguoiRaLenh([
          ...r.mat.map((l) => ({ l, vi: 'huy' as const, msg: 'HV không còn học lớp nguồn lúc thi hành' })),
          ...r.loiDong.map((x) => ({ l: r.con.find((c) => c.id === x.id)!, vi: 'loi' as const, msg: x.loi })),
        ]);
      }));
    } catch (e) {
      kq.loi += 1;
      const tam = gapLoiTam(e);   // N546: giữ hẹn, không ghi lỗi
      if (tam) { console.error('[chuyen-lop] máy bận, lượt sau làm lại', g.lop_nguon_id, e); if (tam === 'dung') break; continue; }
      ghiLoiNhom(g, e, homNay);   // UPDATE loi ngoài tx đã cuộn lại
    }
  }
  return kq;
}

/**
 * MỘT nhóm (lớp nguồn × tuần × bối cảnh) — gọi TRONG tx: cron / quét khi đọc (`thiHanhLenhDenHan`) và "Ngay hôm nay" (`thiHanhNgay`, OV-13l).
 * Đọc lại lệnh trong tx (lượt song song đã làm xong → 0 dòng), huỷ lệnh em đã rời lớp nguồn, đánh dấu `da_chuyen` TRƯỚC khi chuyển. Ngày hiệu
 * lực = `tuan_bat_dau` của lệnh (Thứ Hai, hoặc chính hôm nay khi chuyển ngay). Lệnh bị luật từ chối trả về `loiDong` — nơi gọi quyết.
 */
function thiHanhMotNhom(g: { lop_nguon_id: number; tuan_bat_dau: string; boi_canh: string }, homNay: string, sids?: readonly number[], /** Lệnh đang ra trong lúc tự duyệt: thẻ chưa đóng nên cờ SQL chưa bật. */ mayRa = false): { mat: any[]; giu: any[]; con: any[]; loiDong: { id: number; loi: string }[] } {
  const conn = db();
  /* N273 c1: HV tạm dừng ở lớp nguồn (ghi danh `paused`) → lệnh GIỮ chờ (`giu`, thử lại ngày sau), Quay lại học thi hành (`thiHanhLenhKhiQuayLai`). */
  const ds = conn.prepare(
    `SELECT l.*, e.id AS enr_id, EXISTS (SELECT 1 FROM enrollments p JOIN students s ON s.id = p.student_id WHERE p.student_id = l.student_id
         AND p.class_id = l.lop_nguon_id AND p.status = 'paused' AND s.status = 'inactive') AS tam_dung, (SELECT full_name FROM users WHERE id = l.nguoi_ra_lenh) AS ten_ra, ${LENH_TU_DUYET_SQL('l')} AS tu_duyet,
        (SELECT json_group_array(n.user_id) FROM notifications n WHERE n.dedup_key >= 'sap_nhan:' || l.lop_dich_id || ':' || l.lop_nguon_id || ':' AND n.dedup_key < 'sap_nhan:' || l.lop_dich_id || ':' || l.lop_nguon_id || ';'
          AND n.title LIKE 'Sắp nhận%' AND EXISTS (SELECT 1 FROM json_each(n.hv) h WHERE h.value = l.student_id)) AS sap_nhan, ${CON_BAO_PH_VAO_SQL('l')} AS con_bao_ph FROM lenh_chuyen_lop l
       LEFT JOIN enrollments e ON e.student_id = l.student_id AND e.class_id = l.lop_nguon_id AND e.status = 'active'
      WHERE l.trang_thai = 'cho' AND l.lop_nguon_id = ? AND l.tuan_bat_dau = ? AND l.boi_canh = ? AND (l.thu_ngay IS NULL OR l.thu_ngay < ?)
        ${sids ? `AND l.student_id IN (SELECT value FROM json_each(?))` : ''}`,
  ).all(g.lop_nguon_id, g.tuan_bat_dau, g.boi_canh, homNay, ...(sids ? [JSON.stringify(sids)] : [])) as any[];
  const mat = ds.filter((l) => !l.enr_id && !l.tam_dung), giu = ds.filter((l) => !l.enr_id && l.tam_dung), con = ds.filter((l) => l.enr_id);
  if (mat.length) huyHeThong(mat, 'HV không còn học lớp nguồn lúc thi hành', homNay);   // Q8
  if (giu.length) conn.prepare(`UPDATE lenh_chuyen_lop SET thu_ngay = ? WHERE id IN (${inHang(giu.map((l) => l.id))})`).run(homNay, ...giu.map((l) => l.id));
  if (!con.length) return { mat, giu, con, loiDong: [] };
  danhDau(con.map((l) => l.id as number), nowIso());
  /* Người ra lệnh = tác giả nhật ký. N334: lệnh tự duyệt không có người ra → vai hệ thống, chạy riêng. */
  const may = con.filter((l) => mayRa || l.tu_duyet), nguoi = con.filter((l) => !may.includes(l));
  const phan: [Principal, any[]][] = [];
  if (nguoi.length) phan.push([vaiTheoHen(loadPrincipal(nguoi[0].nguoi_ra_lenh)), nguoi]);
  if (may.length) phan.push([vaiHeThong([lopCn(g.lop_nguon_id)], [PERMISSIONS.CLASS_EDIT]), may]);
  const loiDong: { id: number; loi: string }[] = [];
  phan.forEach(([p, ds], i) => {
    /* Tới tuần (không phải "Ngay hôm nay", Quay lại học: tin của chính thao tác đó): người đã có "Sắp nhận" thì thôi. */
    const daBiet = new Map(sids ? [] : ds.map((l): [number, Set<number>] => [l.student_id, new Set(JSON.parse(l.sap_nhan ?? '[]') as number[])]));
    const hong = trongHenNghi(daBaoNghi(ds), () => trongDaSapNhan(daBiet, () => (g.boi_canh === 'cuoi-khoa' ? thiHanhCuoiKhoa(p, g, ds) : thiHanhGiuaKhoa(p, g, ds))));
    loiDong.push(...hong);
    const huy = i === 0 ? mat.length : 0;
    if (ds.length > hong.length || huy) writeAudit({
      actorUserId: p.userId, action: 'lenh_chuyen.thi_hanh', entityType: 'class', entityId: g.lop_nguon_id,
      after: { tuan: g.tuan_bat_dau, boiCanh: g.boi_canh, daChuyen: ds.length - hong.length, loi: hong.length, huy },
    });
  });
  return { mat, giu, con, loiDong };
}

/**
 * N273 c1 (chủ SP 18/12): HV tạm dừng vừa Quay lại học (đã về lớp nguồn, trong tx của nơi gọi) mà quyết định chuyển lớp chờ đã tới tuần → thi hành ngay với
 * ngày = ngày quay lại (HV vào lớp đích). Lỗi luật → lệnh về chờ + cột lỗi + báo người ra lệnh, như lượt quét. Một câu khi không có lệnh tới tuần.
 */
export function thiHanhLenhKhiQuayLai(sid: number, ngay: string): void {
  const l = db().prepare(`SELECT id, lop_nguon_id, boi_canh, tuan_bat_dau FROM lenh_chuyen_lop WHERE student_id = ? AND trang_thai = 'cho' AND tuan_bat_dau <= ?`).get(sid, ngay) as any;
  if (!l) return;
  db().prepare(`UPDATE lenh_chuyen_lop SET tuan_bat_dau = ?, thu_ngay = NULL, loi = NULL, sua_luc = ? WHERE id = ?`).run(ngay, nowIso(), l.id);
  const r = theoHen(VIEC_HEN, () => thiHanhMotNhom({ lop_nguon_id: l.lop_nguon_id, tuan_bat_dau: ngay, boi_canh: l.boi_canh }, ngay, [sid]));
  if (r.loiDong.length) traVeCho(r.loiDong, ngay);
  baoPhToiTuan(daDi(r));
  thongBaoNguoiRaLenh(r.loiDong.map((x) => ({ l: r.con.find((c) => c.id === x.id)!, vi: 'loi' as const, msg: x.loi })));
}

const DA_QUAY_LAI = 'HV đã quay lại học';
/** Quyết định Bảo lưu / Dừng học đang chờ của HV (mọi tuần). Riêng một hàm để nơi gọi đọc trước cùng lượt mạng (`docChoTrangThai`). */
export const docQuyetDinhNghi = (sid: number) => db().prepare(`SELECT l.*, ${LENH_TU_DUYET_SQL('l')} AS tu_duyet FROM lenh_chuyen_lop l
    WHERE l.student_id = ? AND l.trang_thai = 'cho' AND l.huong IN ('bao_luu', 'dung_hoc')`).get(sid) as any;
/** Đợt 39b-3 (N499): HV quay lại học ngày `ngay` → bỏ quyết định Bảo lưu / Dừng học chờ đã tới tuần (chưa tới tuần thì giữ). Trong tx nơi gọi. Trả id để nhật ký giữ cho Hoàn tác.
 *  Người ra quyết định có tin như mọi lần máy huỷ (N503), trừ khi chính họ (`boi`) cho HV quay lại. */
export function boQuyetDinhNghi(sid: number, ngay: string, boi: number): number | null {
  const l = docQuyetDinhNghi(sid);
  if (!l || l.tuan_bat_dau > ngay) return null;
  huyHeThong([l], DA_QUAY_LAI, ngay);
  thongBaoNguoiRaLenh([{ l, vi: 'huy', msg: DA_QUAY_LAI }], boi);
  return l.id;
}
/** N558: HV về lộ trình cũ → mọi quyết định còn chờ của HV (ra lúc ở lộ trình mới) bỏ, người ra quyết định có tin. TRONG tx của nơi gọi. */
export function boLenhCho(sid: number, lyDo: string, boi: number): void {
  const ls = db().prepare(`SELECT * FROM lenh_chuyen_lop WHERE student_id = ? AND trang_thai = 'cho'`).all(sid) as any[];
  for (const l of ls) huyHeThong([l], lyDo, demoToday());
  thongBaoNguoiRaLenh(ls.map((l) => ({ l, vi: 'huy' as const, msg: lyDo })), boi);
}
/** Hoàn tác Quay lại học: quyết định `boQuyetDinhNghi` đã bỏ thì lại chờ, tin đã gửi gỡ. HV đã có quyết định chờ khác thì thôi (mỗi HV một quyết định chờ). */
export function traQuyetDinhNghi(id: number, boi: number): void {
  if (!db().prepare(`UPDATE lenh_chuyen_lop SET trang_thai = 'cho', huy_luc = NULL, ly_do_huy = NULL, sua_luc = ?1 WHERE id = ?2 AND trang_thai = 'huy' AND ly_do_huy = ?3
      AND NOT EXISTS (SELECT 1 FROM lenh_chuyen_lop k WHERE k.student_id = lenh_chuyen_lop.student_id AND k.trang_thai = 'cho')`).run(nowIso(), id, DA_QUAY_LAI).changes) return;
  dongBoLienPhongLenh([id], boi, { hoanTac: true });
  db().prepare('DELETE FROM notifications WHERE dedup_key = ?').run(`lenh_huy:${id}`);
}

/** Một câu rẻ NGOÀI tx: đường đọc không xin khoá ghi khi không có gì đến hạn. */
const docNhomDenHan = (homNay: string) => db().prepare(
  `SELECT DISTINCT lop_nguon_id, tuan_bat_dau, boi_canh FROM lenh_chuyen_lop
      WHERE trang_thai = 'cho' AND tuan_bat_dau <= ? AND (thu_ngay IS NULL OR thu_ngay < ?) ORDER BY tuan_bat_dau, lop_nguon_id LIMIT ?`,
).all(homNay, homNay, NHOM_TOI_DA) as any[];   // ponytail: 40 nhóm/lượt (Q22), lượt quét sau làm tiếp

/**
 * Quét khi đọc: một lần mỗi request GET — thêm 1 câu khi không có gì đến hạn. Lỗi thi hành không làm hỏng trang đang đọc.
 * TL-NEN: theo mốc DB toàn hệ thống (`quetGop`) — ≥ 60 s, sau một lần ghi qua API, hoặc sang ngày nghiệp vụ (lệnh tới hạn chạy ngay GET đầu ngày).
 * Đợt 28b (N437): `kem` = lượt quét khác mà trang này sẽ làm (`viecQuetCua` của Công việc) — nhận mốc và đọc trước chung một lượt.
 */
export function quetLenhDenHan(homNay = demoToday(), kem: readonly ViecQuet[] = []): void {
  /* LOP-TRONG: lớp trống tự Kết thúc — mỗi ngày một lần (0 câu khi đã quét hôm nay), SAU lệnh tới hạn (lớp vừa nhận / vừa chuyển hết em). */
  quetGop([{ khoa: 'quet:lenh', doc: [() => docNhomDenHan(homNay), () => docHenBatDau(homNay), () => docHenQuayLai(homNay, 3), () => docNhomDoi(homNay, QUET_DOI.toiDa), () => banGiaoCaseCho()], chay: () => {
    try { thiHanhLenhDenHan(homNay, 3_000); } catch (e) { console.error('[chuyen-lop] quét khi đọc', e); }
    /* OV-13m: Lộ trình mới sau thi "Hẹn bắt đầu" tới tuần — cùng lượt quét (lỗi đã bắt trong hàm). */
    batDauHenDenHan(homNay, 3_000);
    /* N224 ⑩: hẹn Quay lại học tới tuần — cùng lượt quét (lỗi từng em đã bắt trong hàm). */
    try { chayHenQuayLai(homNay, 3); } catch (e) { console.error('[quay-lai] quét khi đọc', e); }
    /* PC-GV-A: lịch đổi phân công GV tới tuần hiệu lực — cùng lượt quét (lỗi đã bắt trong hàm). */
    quetDoiDenHan(homNay);
    /* N83: lưới an toàn "Case chờ chuyển" (không giới hạn ngày; chỉ mục `idx_viec_han_lan`, thường 0 dòng) — đường ghi bước Case đã chuyển ngay. */
    try { banGiaoCaseCho(); } catch (e) { console.error('[case-cho-chuyen] quét khi đọc', e); }
  } }, viecQuetLopTrong(homNay), ...kem], homNay);
}

const inHang = (ids: readonly number[]) => ids.map(() => '?').join(',');

/** Máy huỷ (mọi `mat` cùng một lớp nguồn). N405 ③: tin "Sắp nhận" ở lớp đến đếm lại, ai đã đọc nhận "không chuyển tới nữa" — như khi có người bấm huỷ (`huyLenh`). */
function huyHeThong(mat: any[], lyDo: string, homNay: string) {
  const ids = mat.map((l) => l.id as number), lopNguon = mat[0].lop_nguon_id as number;
  db().prepare(`UPDATE lenh_chuyen_lop SET trang_thai = 'huy', huy_luc = ?, ly_do_huy = ?, sua_luc = ? WHERE trang_thai = 'cho' AND id IN (${inHang(ids)})`)
    .run(nowIso(), lyDo, nowIso(), ...ids);
  dongBoLienPhongLenh(ids, null, { henNghi: lyDo !== DA_QUAY_LAI });   // LPB-0 · HV quay lại học: hẹn đã tới tuần, tin "Tạm dừng từ …" vẫn đúng, để nguyên như tin Tạm dừng
  const di = mat.filter((l) => l.lop_dich_id).map((l) => ({ lop: l.lop_dich_id, lenh: l.id, sid: l.student_id }));
  if (!di.length) return;
  const { code, cn } = db().prepare('SELECT code, branch_id AS cn FROM classes WHERE id = ?').get(lopNguon) as { code: string; cn: number };
  demLaiSapNhan(vaiHeThong([cn], []), { id: lopNguon, code }, di, homNay);
}

/** Đánh dấu TRƯỚC khi chuyển; `AND trang_thai = 'cho'` để lượt song song không đánh dấu lần hai. */
function danhDau(ids: readonly number[], luc: string) {
  db().prepare(`UPDATE lenh_chuyen_lop SET trang_thai = 'da_chuyen', thi_hanh_luc = ?, loi = NULL WHERE trang_thai = 'cho' AND id IN (${inHang(ids)})`).run(luc, ...ids);
}

/** Quyết định vừa chạy được mà việc báo PH của lần HV vào lớp cũ còn mở (`baoPhToiTuan`). */
const daDi = (r: { con: any[]; loiDong: { id: number }[] }): number[] => r.con.filter((l) => l.con_bao_ph && !r.loiDong.some((x) => x.id === l.id)).map((l) => l.id as number);
function traVeCho(loi: { id: number; loi: string }[], homNay: string) {
  const conn = db();
  for (const x of loi) conn.prepare(`UPDATE lenh_chuyen_lop SET trang_thai = 'cho', thi_hanh_luc = NULL, loi = ?, thu_ngay = ? WHERE id = ?`).run(x.loi, homNay, x.id);
}

/** PR-47 ⑤: chữ lỗi lưu vào lệnh (Quản lý đọc) / chuông người ra lệnh — lỗi luật (`HttpError`) giữ câu; lỗi kỹ thuật (SQL…) chỉ vào log, người dùng thấy câu chung. */
const LOI_HE_THONG = 'Lỗi hệ thống — thử lại sau hoặc báo Quản trị.';
export function chuLoi(e: unknown, ...nhan: unknown[]): string {
  if (e instanceof HttpError) return e.message.slice(0, 300);
  console.error('[chuyen-lop]', ...nhan, e);
  return LOI_HE_THONG;
}

function ghiLoiNhom(g: any, e: unknown, homNay: string) {
  const msg = chuLoi(e, g.lop_nguon_id, g.tuan_bat_dau);
  try {
    db().prepare(`UPDATE lenh_chuyen_lop SET loi = ?, thu_ngay = ? WHERE trang_thai = 'cho' AND lop_nguon_id = ? AND tuan_bat_dau = ? AND boi_canh = ?`)
      .run(msg, homNay, g.lop_nguon_id, g.tuan_bat_dau, g.boi_canh);
  } catch { /* kết nối hỏng: lượt quét sau thử lại */ }
}

const lopCn = (id: number): number | null => (db().prepare('SELECT branch_id AS cn FROM classes WHERE id = ?').get(id) as { cn: number | null } | undefined)?.cn ?? null;
/** Người nhận tin về một lệnh: người ra lệnh; N334: lệnh tự duyệt = người gửi đề xuất + Head của lớp nguồn (chưa Head nào biết em sẽ chuyển). */
function nguoiNhanTinLenh(l: any): number[] {
  if (!l.tu_duyet) return [l.nguoi_ra_lenh];
  const cn = lopCn(l.lop_nguon_id), head = nguoiO('manager', cn);
  return [...new Set([l.nguoi_ra_lenh as number, ...(head.length ? head : [headNhan(cn)].filter((x): x is number => x != null))])];
}
/** Người ra lệnh biết lệnh nào bị huỷ / chưa chuyển được (dedup theo lệnh: quét lại không nhắc lần hai). */
function thongBaoNguoiRaLenh(ds: { l: any; vi: 'huy' | 'loi'; msg: string }[], /** Người vừa bấm: không tự báo. */ tru?: number) {
  if (!ds.length) return;
  const ten = new Map<number, string>();
  theoLo([...new Set(ds.map((x) => x.l.student_id as number))], (lo, ph) => {
    for (const r of db().prepare(`SELECT id, full_name FROM students WHERE id IN (${ph})`).all(...lo) as any[]) ten.set(r.id, r.full_name);
  });
  for (const { l, vi, msg } of ds) for (const userId of nguoiNhanTinLenh(l)) if (userId !== tru) {
    notify({ nhom: vi === 'huy' ? 'biet' : 'viec',
      userId, kind: vi === 'huy' ? 'lenh_huy' : 'lenh_loi',   // 'huy_lenh' cũ nằm trong `KIND_DA_BO_CHUONG` (N503)
      title: vi === 'huy' ? `Đã huỷ quyết định chuyển lớp · ${ten.get(l.student_id) ?? 'học viên'}` : `Chưa chuyển được · ${ten.get(l.student_id) ?? 'học viên'}`,
      body: msg, entityType: 'student', entityId: l.student_id, dedupKey: `lenh_${vi}:${l.id}`,
    });
  }
}

const soTuKck = (l: any): number | null => l.muc_tieu ?? (l.khong_cam_ket ? TARGET_TAM : null);

/** Phần việc của MỘT quyết định trong nhóm: Lịch sử, tin theo người ra quyết định đó; quyền vẫn của nhóm. */
const trongQuyetDinh = (p: Principal, l: any, fn: (q: Principal) => void): void => (p.userId === null ? fn(p) : cuaNguoiHen(l.nguoi_ra_lenh, () => fn(vaiTheoHen(p, l.ten_ra))));

/**
 * Sau khi chuyển: em có lệnh KCK thì đặt dấu KCK (OV-9: Target của lệnh giữ; lệnh "KCK" không số → Target trống). Lộ trình VỪA MỞ bởi lệnh (bắt đầu
 * đúng Thứ Hai của lệnh, Target = số của lệnh hoặc số tạm) → ghi thẳng, không có sự kiện "Đổi Target 5 → KCK" (số tạm không phải Target thật).
 * Lộ trình giữ nguyên (FT → FT cùng lộ trình) → đường sửa target có Hành trình (Target cũ giữ khi lệnh không số).
 * Không kiểm quyền lại: lệnh đã được kiểm lúc ra — người ra lệnh mất vai sau đó không được làm cả nhóm cuộn lại. Một câu đọc cho cả lô.
 */
function datKck(p: Principal, ds: any[]) {
  const kck = ds.filter((l) => l.khong_cam_ket);
  if (!kck.length) return;
  const conn = db();
  const cyc = new Map<number, any>();
  theoLo(kck.map((l) => l.student_id as number), (lo, ph) => {
    for (const r of conn.prepare(`SELECT id, student_id, started_at, target_score, khong_cam_ket FROM learning_cycles WHERE status = 'active' AND student_id IN (${ph})`).all(...lo) as any[]) cyc.set(r.student_id, r);
  });
  const moiTam: number[] = [], moiCoSo: number[] = [];
  for (const l of kck) {
    const c = cyc.get(l.student_id);
    if (!c || c.khong_cam_ket) continue;
    const tg = (l.muc_tieu ?? null) as number | null;
    if (c.started_at === l.tuan_bat_dau && c.target_score === (tg ?? TARGET_TAM)) (tg === null ? moiTam : moiCoSo).push(c.id);
    /* Đợt 62h: nhóm gồm quyết định của nhiều người — dòng Target của HV ghi theo người ra quyết định đó (như `thiHanhGiuaKhoa`). */
    else trongQuyetDinh(p, l, (q) => reviseTarget(q, c.id, { newTarget: chuTargetKck(tg ?? c.target_score ?? null, true), effectiveFrom: l.tuan_bat_dau, reason: 'Không cam kết (quyết định chuyển lớp)' }, { daDuyet: true }));
  }
  theoLo(moiTam, (lo, ph) => {
    conn.prepare(`UPDATE learning_cycles SET target_score = NULL, khong_cam_ket = 1 WHERE id IN (${ph})`).run(...lo);
    conn.prepare(`UPDATE assessment_attempts SET target_at_attempt = NULL WHERE cycle_id IN (${ph})`).run(...lo);   // lộ trình vừa mở: chưa có điểm
  });
  theoLo(moiCoSo, (lo, ph) => { conn.prepare(`UPDATE learning_cycles SET khong_cam_ket = 1 WHERE id IN (${ph})`).run(...lo); });
}

/** Lớp thường hết khoá: cả nhóm qua MỘT `applyTransition` (theo lô, luật cũ nguyên vẹn, `daDuyet`). Trả các lệnh bị luật từ chối. */
function thiHanhCuoiKhoa(p: Principal, g: any, con: any[]): { id: number; loi: string }[] {
  const byStudent = new Map(con.map((l) => [l.student_id as number, l]));
  const r = applyTransition(p, {
    fromClassId: g.lop_nguon_id, effectiveDate: g.tuan_bat_dau,
    dongs: con.map((l) => ({
      studentId: l.student_id, huong: l.huong, toClassId: l.lop_dich_id, mucTieu: soTuKck(l), thangThi: l.ngay_thi, lyDo: l.ly_do, ngayXemLai: l.ngay_xem_lai,
      resetBac: !!l.reset_bac,
    })),
  }, { daDuyet: true });
  const hong = new Set<number>(r.failed.map((f: any) => f.studentId));
  datKck(p, con.filter((l) => !hong.has(l.student_id)));
  /* PR-LCa (LCa-3): KCK không số đi qua `applyTransition` bằng số tạm — Lộ trình tiếp theo giữ Target thật (trống). OV-9: KCK có số → LTT giữ số đó. */
  theoLo(con.filter((l) => l.khong_cam_ket && l.muc_tieu == null && !hong.has(l.student_id)).map((l) => l.student_id as number), (lo, ph) => {
    db().prepare(`UPDATE lo_trinh_tiep_theo SET muc_tieu = NULL WHERE class_id = ? AND student_id IN (${ph})`).run(g.lop_nguon_id, ...lo);
  });
  return r.failed.map((f: any) => ({ id: byStudent.get(f.studentId)!.id as number, loi: f.message as string }));
}

/**
 * Giữa khoá (một em, FT gộp/tách lớp): từng em qua `apDungMotDong` — ngoại lệ per-em được phép như S17 (hiếm). Tạm dừng học (bảo lưu) / Dừng học hẳn qua
 * `applyTransition` cho cả nhóm (cùng luật, cùng lô). Mỗi em một savepoint nên em lỗi không kéo em khác.
 */
function thiHanhGiuaKhoa(p: Principal, g: any, con: any[]): { id: number; loi: string }[] {
  const conn = db();
  const loi: { id: number; loi: string }[] = [];
  const roi = con.filter((l) => l.huong === 'chuyen_lop' || l.huong === 'fast_track');
  const khac = con.filter((l) => !roi.includes(l));
  if (khac.length) {
    const byStudent = new Map(khac.map((l) => [l.student_id as number, l]));
    const r = applyTransition(p, {
      fromClassId: g.lop_nguon_id, effectiveDate: g.tuan_bat_dau,
      dongs: khac.map((l) => ({ studentId: l.student_id, huong: l.huong, lyDo: l.ly_do, ngayXemLai: l.ngay_xem_lai })),
    }, { daDuyet: true });
    for (const f of r.failed) loi.push({ id: byStudent.get(f.studentId)!.id, loi: f.message });
  }
  if (roi.length) {
    const caseMo = new Map<number, { id: number; category: string | null; owner_user_id: number | null }[]>();
    theoLo(roi.map((l) => l.student_id as number), (lo, ph) => {
      for (const c of conn.prepare(`SELECT id, student_id, category, owner_user_id FROM sos_cases WHERE status != 'done' AND student_id IN (${ph})`).all(...lo) as any[]) {
        caseMo.set(c.student_id, [...(caseMo.get(c.student_id) ?? []), { id: c.id, category: c.category, owner_user_id: c.owner_user_id }]);
      }
    });
    const xong: any[] = [];
    /* N558: quyết định của Bước tiếp Lộ trình mới hẹn tới tuần → chụp như lúc bấm Ngay, để Về lộ trình cũ trả đúng như trước. Lưu sau `datKck`. */
    const cuaBuocTiep = new Map((conn.prepare(`SELECT id, student_id AS sid, json_extract(buoc_tiep_json, '$.lenhId') AS lenh FROM learning_cycles
        WHERE student_id IN (${DS_JSON}) AND buoc_tiep = 'lo_trinh_moi' AND buoc_tiep_hen IS NOT NULL`).all(JSON.stringify(roi.map((l) => l.student_id))) as { id: number; sid: number; lenh: number | null }[]).map((c) => [c.lenh, c]));
    const chup: { cycleId: number; nguoi: number; ghi: GhiDao }[] = [];
    const nhieu = new Set(roi.map((l) => l.lop_dich_id as number).filter((id, i, a) => a.indexOf(id) !== i));   // N329
    for (const l of roi) {
      try {
        const goiY = nguoiNhanGoiY(caseMo.get(l.student_id) ?? [], l.lop_dich_id);
        const nguoiNhan: Record<number, number> = {};
        for (const [caseId, u] of goiY) if (u) nguoiNhan[caseId] = u.id;   // bỏ giá trị null (giữ người cũ)
        /* Đợt 62h: nhóm gồm quyết định của nhiều người — Lịch sử, tin của HV này theo người ra quyết định này; quyền vẫn của nhóm. */
        const chuyen = () => trongQuyetDinh(p, l, (q) => tx(() => {
          if (!lopDichHopLe(l.lop_dich_id, g.lop_nguon_id)) throw badRequest('Lớp chuyển đến không hợp lệ.');
          apDungMotDong(q, {
            sid: l.student_id, toClassId: l.lop_dich_id, ngay: g.tuan_bat_dau, lyDo: l.ly_do, mucTieu: soTuKck(l), thangThi: l.ngay_thi,
            nguoiNhan, boiCanh: 'giua-khoa', resetBac: !!l.reset_bac, nhieu: nhieu.has(l.lop_dich_id),
          });
        }));
        const bt = cuaBuocTiep.get(l.id);
        if (bt?.sid !== l.student_id) chuyen();
        else chup.push({ cycleId: bt!.id, nguoi: l.nguoi_ra_lenh, ghi: chayCoChup(conn, dongDaoLoTrinhMoi(l.student_id, bt!.id, [g.lop_nguon_id, l.lop_dich_id]), () => {
          chuyen();
          conn.prepare('UPDATE learning_cycles SET buoc_tiep_hen = NULL WHERE id = ?').run(bt!.id);   // hẹn đã chạy (`batDauHenDenHan` không còn gì để làm)
          chayHenNgay();
        }).g });
        xong.push(l);
      } catch (e) {
        if (laLoiTam(e)) throw e;   // N546: rớt mạng giữa chừng không phải lỗi của HV này → cả nhóm cuộn lại, giữ hẹn
        loi.push({ id: l.id, loi: chuLoi(e, 'lenh', l.id) });
      }
    }
    datKck(p, xong);
    for (const c of chup) luuGhiDao(conn, { loai: LOAI_DOI_LOP, bang: 'learning_cycles', id: c.cycleId, nguoi: c.nguoi, ghi: c.ghi });
    for (const id of nhieu) { const ls = xong.filter((l) => l.lop_dich_id === id); if (ls.length) baoDaNhan(p, g.lop_nguon_id, id, ls, g.tuan_bat_dau); }
  }
  return loi;
}

// ==================================================================== đếm, đề xuất chuyển lớp (Task 6)

/** Em `active` CHƯA CÓ quyết định chuyển lớp đang chờ của mỗi lớp (chưa quyết = chưa có lệnh, Q3/Q30-4). Em đã có ĐỀ XUẤT chờ Quản lý duyệt không tính (đã có thẻ ở Chờ duyệt). Một câu cho cả lô lớp. */
export function emChuaCoLenh(classIds: readonly number[]): Map<number, number[]> {
  const out = new Map<number, number[]>();
  theoLoJson([...classIds], (json) => {
    for (const r of docNho(   // TOC-DO-2511: hồ sơ lớp đọc hai lần trong một request
      `SELECT e.class_id, e.student_id FROM enrollments e JOIN students s ON s.id = e.student_id
        WHERE e.class_id IN (${DS_JSON}) AND e.status = 'active' AND ${HV_DANG_HOC_SQL('s')}
          AND NOT EXISTS (SELECT 1 FROM lenh_chuyen_lop l WHERE l.student_id = e.student_id AND l.trang_thai = 'cho')
          AND NOT EXISTS (SELECT 1 FROM yeu_cau_duyet y WHERE y.trang_thai = 'cho' AND y.loai = 'de_xuat_chuyen_lop' AND y.doi_tuong_loai = 'student:chuyen-lop' AND y.doi_tuong_id = e.student_id)
        ORDER BY e.class_id, e.student_id`, json)) (out.get(r.class_id) ?? out.set(r.class_id, []).get(r.class_id)!).push(r.student_id);
  });
  return out;
}
/** Em (trong `sids`) có đề xuất chuyển lớp CÒN CHỜ Quản lý duyệt — cột Khoá của danh sách lớp. */
export function emChoDuyetChuyenLop(sids: readonly number[]): Set<number> {
  const out = new Set<number>();
  theoLo([...sids], (lo, ph) => {
    for (const r of db().prepare(
      `SELECT doi_tuong_id AS id FROM yeu_cau_duyet WHERE trang_thai = 'cho' AND loai = 'de_xuat_chuyen_lop' AND doi_tuong_loai = 'student:chuyen-lop' AND doi_tuong_id IN (${ph})`,
    ).all(...lo) as any[]) out.add(r.id);
  });
  return out;
}
/** Số em của `emChuaCoLenh` — một luật (PR-VAI-a), hàm cũ giữ chữ ký. */
export function demChuaCoLenh(classIds: readonly number[]): Map<number, number> {
  return new Map([...emChuaCoLenh(classIds)].map(([id, ds]) => [id, ds.length]));
}

/**
 * VIỆC QUẢN LÝ "Chốt lộ trình · {lớp}" (PR-LCb, đặc tả 08/10 §1 — thay "Chốt lên FT" + "Chuyển tiếp lớp"). MỘT luật cho việc của `myWork`,
 * chỉ số `lop-chua-chot-len-ft` và dòng Cần xử lý. Mọi lớp thường đang mở (Pre FOU, FOU, BE, ELE) người xem sửa được (`class.edit`);
 * N20: hiện từ thứ Hai tuần trước Final, hạn = thứ Năm tuần đó (`mocLoTrinh`, theo `final_week_override`); KHÔNG hết hạn — quá hạn đỏ,
 * không chặn gì. Lớp không có tuần Final mà đã hết khoá → vẫn có việc, `han = null`. Xong khi MỌI em đang học có quyết định chuyển lớp đang chờ
 * (Chốt = ra lệnh); em chỉ có đề xuất GVCN chờ duyệt vẫn là chưa xong (đếm riêng); `deXuat` = em có nháp. Một câu lớp + tiến độ lớp + một câu em theo lô.
 * `lopId`: chỉ một lớp (thanh nhắc ở hồ sơ lớp).
 */
export type ChotLoTrinh = DemChotLoTrinh & { classId: number; code: string; han: string | null; emIds: number[]; tenHv: string[] };

export function lopChoChotLoTrinh(p: Principal, branchId: number | null, today: string, lopId?: number): ChotLoTrinh[] {
  /* Tổng quan gọi hai lần (chỉ số + dòng Cần xử lý) — nhớ trong request. */
  return nho(`chot-lo-trinh:${p.userId}:${branchId ?? ''}:${today}:${lopId ?? ''}`, () => tinhLopChoChotLoTrinh(p, branchId, today, lopId));
}

/** LPB-1 (N73 ⑤): lớp còn việc "Chốt lộ trình" (không xét quyền người xem) — khung việc đọc CÙNG luật với Công việc. */
/* Rà PTA #2280 (tốc độ): tính MỌI lớp một lần mỗi request rồi lọc (Đang theo dõi / quét ngày nhiều lớp không lặp câu theo lớp). */
export const lopChotLoTrinhMo = (lopId: number, today: string, caTap = false): ChotLoTrinh | null =>
  (caTap ? nho(`chot-lo-trinh-mo:${today}`, () => tinhLopChoChotLoTrinh(null, null, today)) : tinhLopChoChotLoTrinh(null, null, today, lopId)).find((x) => x.classId === lopId) ?? null;
function tinhLopChoChotLoTrinh(p: Principal | null, branchId: number | null, today: string, lopId?: number): ChotLoTrinh[] {
  const lop = [...lopDayDu().values()].filter((c) => c.status === 'active' && c.is_fast_track === 0 && (!branchId || c.branch_id === branchId) && (!lopId || c.id === lopId));
  const tienDo = classProgressMany(lop.map((c) => c.id as number));
  const toi = lop.flatMap((c) => {
    const pr = tienDo.get(c.id);
    /* Chương trình theo `classProgress` (programme_code, lớp cũ NULL thì theo `kind`) — như việc `placement` cũ. */
    /* Lớp thường CÓ SỐ TUẦN (mọi mã, cả mã Quản trị tạo); lớp liên tục (PET, KET — OV-6b2) không có Chốt lộ trình. */
    if (!pr || pr.programmeCode === 'FT' || !pr.totalWeeks) return [];
    const moc = pr.finalWeekStart ? mocLoTrinh(pr.finalWeekStart) : null;
    const han = moc?.hanChot ?? null;
    const den = moc ? today >= moc.nhacTu : mocKetKhoa(pr, today).hetKhoa;
    return den && (!p || can(p, PERMISSIONS.CLASS_EDIT, { classId: c.id })) ? [{ classId: c.id as number, code: c.code as string, han }] : [];
  });
  if (!toi.length) return [];
  const dem = demChotTheoLop(toi.map((x) => x.classId));
  return toi.flatMap((x) => { const d = dem.get(x.classId); return d?.chuaLenh ? [{ ...x, ...d }] : []; });
}

/** Đếm em đã / chưa có quyết định lộ trình theo lớp — một câu mỗi lô (dùng chung việc QL "Chốt lộ trình" và dải hồ sơ lớp, GD-6). */
export function demChotTheoLop(ids: number[]): Map<number, DemChotLoTrinh & { emIds: number[]; tenHv: string[] }> {
  const conn = db();
  const dem = new Map<number, DemChotLoTrinh & { emIds: number[]; tenHv: string[] }>();
  theoLo(ids, (lo, ph) => {
    for (const r of docNho(   // TOC-DO-2511: nhớ trong request (Tổng quan kèm hai lượt Công việc)
      `SELECT x.class_id, COUNT(*) AS tong, SUM(NOT x.co_lenh) AS chua_lenh, SUM(NOT x.co_lenh AND x.cho_duyet) AS cho_duyet,
              SUM(NOT x.co_lenh AND NOT x.cho_duyet AND x.co_huong) AS de_xuat,
              GROUP_CONCAT(CASE WHEN NOT x.co_lenh THEN x.student_id END) AS em_chua, GROUP_CONCAT(CASE WHEN NOT x.co_lenh THEN x.full_name END, '|') AS ten_chua   -- OV-11c (CV-1): id HV chưa có quyết định (dòng phạm vi đếm HV riêng)
         FROM (SELECT e.class_id, e.student_id, s.full_name,
                      EXISTS (SELECT 1 FROM lenh_chuyen_lop l WHERE l.student_id = e.student_id AND l.trang_thai = 'cho') AS co_lenh,
                      EXISTS (SELECT 1 FROM yeu_cau_duyet y WHERE y.trang_thai = 'cho' AND y.loai = 'de_xuat_chuyen_lop'
                                AND y.doi_tuong_loai = 'student:chuyen-lop' AND y.doi_tuong_id = e.student_id) AS cho_duyet,
                      EXISTS (SELECT 1 FROM lo_trinh_nhap n WHERE n.student_id = e.student_id AND n.class_id = e.class_id) AS co_huong
                 FROM enrollments e JOIN students s ON s.id = e.student_id
                WHERE e.status = 'active' AND e.class_id IN (${ph}) AND ${HV_DANG_HOC_SQL('s')}) x
        GROUP BY x.class_id`, ...lo)) {
      const chuaLenh = Number(r.chua_lenh), choDuyet = Number(r.cho_duyet), deXuat = Number(r.de_xuat);
      dem.set(r.class_id, { tong: Number(r.tong), chuaLenh, choDuyet, deXuat, chuaHuong: chuaLenh - choDuyet - deXuat, emIds: String(r.em_chua ?? '').split(',').filter(Boolean).map(Number), tenHv: String(r.ten_chua ?? '').split('|').filter(Boolean) });
    }
  });
  return dem;
}

/**
 * GVCN lớp em đang học gửi "Đề xuất chuyển lớp…" (Q14): thẻ Thông tin HV, 5 ngày. Lớp muốn tới và tuần là TUỲ CHỌN (Quản lý sửa được trước khi duyệt).
 * Quản lý duyệt = ra lệnh (`apDungDeXuatChuyenLop` chạy trong tx của hộp).
 */
export function guiDeXuatChuyenLop(p: Principal, sid: number, v: { toClassId?: number | null; tuan?: string | null; lyDo?: unknown; resetBac?: unknown }) {
  const conn = db();
  const { hv, enr, lyDo, toClassId, tuan, resetBac } = kiemDeXuatChuyenLop(p, sid, v);
  return tx(() => {
    const id = taoYeuCau(conn, {
      loai: 'de_xuat_chuyen_lop', doiTuongLoai: 'student:chuyen-lop', doiTuongId: sid, hocVienId: sid, lopId: enr.class_id,
      nguoiXin: p.userId, lyDo, duLieu: { lopDichId: toClassId, tuan, resetBac }, hanDuyet: hanDuyetChuyenLop(tuan, demoToday()),   // N333
    });
    if (id === null) throw badRequest('Đã có một đề xuất chuyển lớp của HV đang chờ Head.');
    writeAudit({ actorUserId: p.userId, action: 'request.create', entityType: 'yeu_cau_duyet', entityId: id, entityLabel: `Đề xuất chuyển lớp · ${hv.full_name}`, after: { toClassId, tuan, lyDo, resetBac } });
    return { ok: true, id };
  });
}

/** Kiểm đề xuất chuyển lớp — dùng chung lúc gửi và lúc người gửi Sửa thẻ còn chờ (OV-7a): cùng quyền, cùng luật lớp / tuần / lý do. */
export function kiemDeXuatChuyenLop(p: Principal, sid: number, v: { toClassId?: unknown; tuan?: unknown; lyDo?: unknown; resetBac?: unknown }) {
  const conn = db();
  const hv = conn.prepare('SELECT id, full_name, status, archived_at FROM students WHERE id = ?').get(sid) as any;
  if (!hv) throw notFound('Không tìm thấy học viên');
  const enr = conn.prepare(`SELECT e.class_id FROM enrollments e WHERE e.student_id = ? AND e.status = 'active' ORDER BY e.id DESC LIMIT 1`).get(sid) as any;
  if (!enr || hv.status !== 'active' || hv.archived_at) throw badRequest('Học viên không đang học lớp nào — không đề xuất chuyển lớp được.');
  /* GVCN của lớp em đang học (`student.edit` ở lớp với vai Giáo viên đã siết về GVCN); Quản lý cũng gửi được → tự duyệt (Q-D). */
  require_(p, PERMISSIONS.STUDENT_EDIT, { classId: enr.class_id }, 'Chỉ GVCN lớp HV đang học mới gửi được đề xuất chuyển lớp.');
  const lyDo = chuTuDo(v.lyDo, 'Lý do', 2000) ?? '';   // rà Dọn-a P2 (Q4): kiểu + trần, không cắt ngầm
  /* N56 ② (chủ SP 20/11): Lý do tuỳ chọn ở mọi kiểu chuyển lớp — cả đề xuất của GVCN. */
  const toClassId = v.toClassId ? Number(v.toClassId) : null;
  if (toClassId && !lopDichHopLe(toClassId, enr.class_id)) throw badRequest('Lớp chuyển đến không hợp lệ.');
  const tuan = typeof v.tuan === 'string' && v.tuan ? v.tuan : null;
  if (tuan && !tuanHopLe(tuan, demoToday())) throw badRequest('Từ tuần phải là hôm nay hoặc Thứ Hai từ tuần sau trở đi.');
  /* Lệnh CHƯA chuyển được (có lỗi) không chặn đề xuất — Quản lý duyệt thì chính lệnh đó được sửa theo đề xuất (cùng lớp nguồn). */
  if (conn.prepare(`SELECT 1 FROM lenh_chuyen_lop WHERE student_id = ? AND trang_thai = 'cho' AND loi IS NULL`).get(sid)) throw badRequest('HV đã có quyết định chuyển lớp đang chờ.');
  /* N36: GVCN chọn "Reset bậc vi phạm" — Quản lý duyệt thấy sẵn, đổi được (`apDungDeXuatChuyenLop` đọc `duLieu.resetBac`). */
  return { hv, enr, lyDo, toClassId, tuan, resetBac: v.resetBac === true };
}

/** OV-13l: đề xuất "Ngay hôm nay" (ngày không phải Thứ Hai) mà QL duyệt ngày sau → "Ngay hôm nay" của ngày duyệt, không báo lỗi tuần. */
function tuanDuyet(tuan: string | null): string | null {
  const homNay = demoToday();
  return tuan && tuan < homNay && mondayOf(tuan) !== tuan ? homNay : tuan;
}

/** `khiDuyet` của thẻ Đề xuất chuyển lớp: `duLieu` là ô của panel D do Quản lý sửa (lớp chuyển đến, tuần, Target…) → RA LỆNH (`tu_yeu_cau_id`). */
export function apDungDeXuatChuyenLop(p: Principal, yc: { id: number; hoc_vien_id: number | null; nguoi_xin?: number | null; ly_do: string | null }, duLieu: unknown): void {
  const mayLam = p.userId == null;   // N334: thẻ tự duyệt — lý do viết cho người đọc thẻ, không cho Head đang bấm
  const d = (duLieu ?? {}) as { lopDichId?: unknown; tuan?: unknown; lyDo?: unknown; mucTieu?: unknown; ngayThi?: unknown; resetBac?: unknown; banGiao?: unknown; moc?: unknown; luuDe?: unknown };
  if (!yc.hoc_vien_id) throw badRequest('Thẻ không có học viên.');
  kiemMoc(p, yc.hoc_vien_id, d.moc);
  const conn = db();
  const enr = conn.prepare(
    `SELECT e.class_id, c.is_fast_track, c.programme_code FROM enrollments e JOIN classes c ON c.id = e.class_id WHERE e.student_id = ? AND e.status = 'active' ORDER BY e.id DESC LIMIT 1`,
  ).get(yc.hoc_vien_id) as any;
  if (!enr) throw badRequest('HV không còn học lớp nào.');
  const lopDich = Number(d.lopDichId);
  if (!lopDich) throw badRequest(mayLam ? 'Chưa chọn lớp chuyển đến.' : 'Chọn lớp chuyển đến trước khi duyệt.');
  const dich = lopDichHopLe(lopDich, enr.class_id);
  if (!dich) throw badRequest(mayLam ? 'Lớp chuyển đến đã đóng.' : 'Lớp chuyển đến không hợp lệ.');
  const tuan = tuanDuyet(typeof d.tuan === 'string' ? d.tuan : null), homNay = demoToday();
  if (mayLam && tuan && tuan < homNay) throw loi(400, 'Tuần vào lớp {tuan} đã qua.', { tuan: tuanLich(tuan, homNay) });
  /*
   * PR-S5F-a (planning chốt): lớp thường đã tới Cuối khoá → hướng CUỐI KHOÁ (lên lớp / học lại / FT) như panel cả lớp, cùng luật lớp chuyển đến.
   * PR-LCa (planning 08/10): từ tuần Final (cùng mốc `tuCuoiKhoa` của raLenh / Chuyển tiếp lớp), không đợi hết khoá — Lên FT duyệt lúc này
   * đi đường cuối khoá (đồng bộ Lộ trình tiếp theo + MT0). PR-CL (B1): MỘT luật với `/transfer` (`huongChuyenMotEm`).
   */
  const { boiCanh, huong } = huongChuyenMotEm(enr, dich);
  const r = raLenh(p, {
    lopNguonId: enr.class_id, boiCanh, tuanChung: null, tuYeuCauId: yc.id, nguoiRaLenh: yc.nguoi_xin, luuDe: d.luuDe === true,
    dongs: [{
      studentId: yc.hoc_vien_id, huong, toClassId: lopDich,
      tuan, mucTieu: soHoacKck(d.mucTieu), ngayThi: typeof d.ngayThi === 'string' ? d.ngayThi : null,
      lyDo: typeof d.lyDo === 'string' && d.lyDo.trim() ? d.lyDo : yc.ly_do, resetBac: typeof d.resetBac === 'boolean' ? d.resetBac : undefined,
      banGiao: typeof d.banGiao === 'boolean' ? d.banGiao : undefined,   // N153 ②
    }],
  });
  if (r.failed.length) throw badRequest(r.failed[0].message);
}
