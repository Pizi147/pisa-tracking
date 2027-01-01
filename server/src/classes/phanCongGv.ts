/**
 * PHÂN CÔNG GV CÓ HIỆU LỰC (PC-GV-A, đặc tả 2026-10-30-phan-cong-gv-design.md mục 2b). MỌI lần đổi phân công (góc Phân công GV, hồ sơ lớp ›
 * Sửa thông tin, `PUT /classes/:id/teachers` cũ) đi qua `luuPhanCong`: nhiều lớp, một giao dịch. Mỗi ô đổi một dòng `doi_phan_cong`:
 * "Ngay hôm nay" → áp ngay (`da_ap`); "Từ tuần …" → `cho`, quét tới hạn như `lenh_chuyen_lop`. Không ghi `teacher_assignments` tương lai
 * (mọi câu `status = 'active'` sẽ thấy hai người một ô).
 */
import { db, docKhiMo, docTruocGhi, ghiGop, gapLoiTam, tx } from '../db.ts';
import {
  ENTRY_SKILLS, PERMISSIONS, addDaysIso, apDoi, doiTheoO, kiemPhanCong, laCapBanGiao, maTuan, moRongPhanCong, nguoiVietBanGiao, oPhanCong, tenMonNgan, xemDen,
  type DoiChoPc, type DoiO, type GvPc, type HieuLucVao, type LopPc, type SlotPhanCong, type TrangPhanCongGv, type XemTruocLuu, soTenViet, TEN_VIEC_NHAN_TIN } from '../../../shared/domain/index.ts';
import { demoToday } from '../demoConfig.ts';
import { mondayOf, periodById } from '../platform/week.ts';
import { bangLop, can, loadPrincipal, phanCongGvDuoc, require_, type Principal } from '../permissions.ts';
import { notify, notifyLo, quanLyCuaChiNhanh, theoHen, vaiTheoHen, writeAudit } from '../platform/audit.ts';
import { TIN_GOM_SQL, xetDongTinGom, type TinGom } from '../platform/tinNghi.ts';
import { DUNG_GOM, nho, trongBoNho } from '../platform/nguCanhRequest.ts';
import { GhiDao, daoDuocLuot, daoLai, luuGhiDao, timGhiDao, type BanGhiDao } from '../platform/ghiDao.ts';
import { HttpError, badRequest, canXacNhan, conflict, forbidden, loi, notFound, nowIso } from '../util.ts';
import { moLaiLop } from './xoaKetThucLop.ts';
import { allProgrammes, programmeByCode, programmeOfClass } from '../normal/regular.ts';
import { classProgressMany } from './schedule.ts';
import { GVCN_LOP, baoNhanLop, caseThieuSeVe, tenCacO, tieuDeNhanLop, boCotPhu, caseTamCuaLop, caseThieuChuLop, chonViecChuyen, chuyenViecKhiDoi, docViecLo, giuVaTha, roiO, soSang, type GomGiu, type NhanViec, type ViecLop } from '../cases/owner.ts';
import { duoiPhieuBanGiao, duongPhieuBanGiao } from './banGiao.ts';
import { CHUONG_NHAN_CU_SQL, LOAI_CHO_SQL, traVeGiu } from '../cases/hanChuyenLop.ts';
import { theoGvcnCacLop } from '../worklist/giaoViec.ts';
import { headCua } from '../worklist/nguoiNhan.ts';
import { xetLaiHen } from '../worklist/viecHen.ts';
import { docSlots, ghiPhanCong, kiemTruocPhanCong, monGopConCanMany, phienBanPhanCong, teacherCandidatesBranch, type TeacherSlot } from './classes.ts';
import { EM_GV_CU_DA_DAY_SQL, doiMocViecTheoDoi, docBanGiaoLo, hoanTacViecDuoc, dongBoViecBanGiao, huyViecTheoDoi, mangChuBanGiao, viecBanGiaoGv } from './banGiaoGv.ts';
import { ghiSoTheoLop } from '../phanTich/soNghiaVu.ts';
import { HV_DANG_HOC_SQL } from '../students/tamDung.ts';
import { dongBoAdminDoi } from '../worklist/viecAdmin.ts';
import { adminNhan } from '../worklist/nguoiNhan.ts';
import { DAU_ADMIN } from '../worklist/tuyenLe.ts';
import { boChonNhanTin, capCanXet, cvxlCacLop, dongBoNhanTinDoi, sinhNhanTinDoiGv, traHanNhanTin, viecDoiGvMo } from './lienPhongBan.ts';

export type LuuLopVao = { classId: number; slots: TeacherSlot[]; phienBan?: string; banGiao?: Record<string, boolean> };
/** `viec` = số việc bàn giao mới (PR-B). */
export type KetQuaLuu = { lo: number | null; lop: { classId: number; cho: boolean; soO: number; phienBan: string }[]; viec: number };
/** Một lần lưu tối đa bấy nhiêu lớp — vừa ngân sách 10 s một lời gọi Netlify (PTA 30/10; đo `TRAN_GHI_LO.luuPhanCong8Lop`). */
const TOI_DA_LOP = 8;

type DongDoi = { id: number; khoa: string; nguoi_cu: number | null; nguoi_moi: number | null };
/** Người được xếp ở chi nhánh: ứng viên → null; người giữ ô mà không còn là ứng viên → 'nghi' | 'ngoai-cn'. */
export type DuocXep = Map<number, 'nghi' | 'ngoai-cn' | null>;

const inHang = (n: number) => Array.from({ length: n }, () => '?').join(',');
const slotCua = (r: any): SlotPhanCong => ({ userId: r.user_id, skill: r.skill ?? null, isCore: r.is_core === 1 });

/**
 * Người KHÔNG còn là ứng viên của chi nhánh mà vẫn giữ ô: `nghi` = tài khoản không còn hoạt động (xoá / khoá) hoặc hết mọi vai giảng dạy;
 * còn vai ở chi nhánh khác → `ngoai-cn`. Một câu cho cả tập.
 */
export function phanLoaiNguoi(ids: readonly number[]): Map<number, { loai: 'nghi' | 'ngoai-cn'; ten: string; kyNang: string[] }> {
  const m = new Map<number, { loai: 'nghi' | 'ngoai-cn'; ten: string; kyNang: string[] }>();
  if (!ids.length) return m;
  for (const r of db().prepare(
    `SELECT u.id, u.status, u.full_name, (SELECT GROUP_CONCAT(us.skill) FROM user_skills us WHERE us.user_id = u.id) AS skills,
            EXISTS (SELECT 1 FROM user_roles ur JOIN roles r ON r.id = ur.role_id
             WHERE ur.user_id = u.id AND ur.status = 'active' AND r.key IN ('teacher', 'manager')) AS con_vai
       FROM users u WHERE u.id IN (${inHang(ids.length)})`,
  ).all(...ids) as any[]) {
    m.set(r.id, { loai: r.status !== 'active' || !r.con_vai ? 'nghi' : 'ngoai-cn', ten: r.full_name ?? '', kyNang: String(r.skills ?? '').split(',').filter(Boolean) });
  }
  for (const id of ids) if (!m.has(id)) m.set(id, { loai: 'nghi', ten: '', kyNang: [] });
  return m;
}

/** Ứng viên của chi nhánh + người giữ ô không còn là ứng viên (đọc MỘT lần mỗi chi nhánh trong một lần lưu). */
function duocXepCua(nho: Map<number, DuocXep>, branchId: number, nguoiGiu: readonly number[]): DuocXep {
  let m = nho.get(branchId);
  if (!m) {
    m = new Map(teacherCandidatesBranch(branchId).map((u) => [u.id as number, null]));
    nho.set(branchId, m);
  }
  const thieu = [...new Set(nguoiGiu)].filter((id) => !m!.has(id));
  for (const [id, v] of phanLoaiNguoi(thieu)) m.set(id, v.loai);
  return m;
}

/** Ngày hiệu lực: "Ngay hôm nay" → hôm nay; "Từ tuần …" → Thứ Hai tuần đó, phải sau tuần này. */
function ngayHieuLuc(h: HieuLucVao | undefined): { ngay: string; homNay: boolean; hom: string } {
  const homNay = demoToday();
  if (!h || h.loai === 'hom-nay') return { ngay: homNay, homNay: true, hom: homNay };
  if (h.loai !== 'tuan') throw badRequest('Hiệu lực không hợp lệ.');
  const tuan = Number.isInteger(Number(h.tuanId)) ? periodById(Number(h.tuanId)) : null;
  if (!tuan || tuan.week_start <= mondayOf(homNay)) throw badRequest('Chọn tuần sau tuần này hoặc Ngay hôm nay.');
  return { ngay: tuan.week_start as string, homNay: false, hom: homNay };
}

/** Phân công đang chạy + dòng chờ đổi của các lớp — hai câu cho cả tập. */
function docHienTai(ids: readonly number[]) {
  const conn = db();
  const active = new Map<number, any[]>(ids.map((id) => [id, []]));
  const cho = new Map<number, any[]>(ids.map((id) => [id, []]));
  for (const r of conn.prepare(`SELECT rowid AS __r, * FROM teacher_assignments WHERE status = 'active' AND class_id IN (${inHang(ids.length)})`).all(...ids) as any[]) active.get(r.class_id)!.push(r);
  for (const r of conn.prepare(`SELECT id, class_id, khoa, nguoi_cu, nguoi_moi, hieu_luc FROM doi_phan_cong WHERE trang_thai = 'cho' AND class_id IN (${inHang(ids.length)})`).all(...ids) as any[]) cho.get(r.class_id)!.push(r);
  return { active, cho };
}

type LopChuan = { classId: number; code: string; branchId: number; ct: string | null; kyNang: string[]; full: boolean; doi: DoiO[]; vao: LuuLopVao };

/**
 * LƯU PHÂN CÔNG nhiều lớp (`POST /phan-cong/luu`). Quyền mỗi lớp như `setClassTeachers`: QL (`class.assign`) đổi mọi ô; GVCN
 * (`class.assign_subject`) chỉ ô bộ môn — chạm GVCN → 403. Kiểm TẤT CẢ lớp trước (phiên bản → 409 `details.classId`; luật → 400
 * `details.{classId, khoa}`), rồi MỘT giao dịch: kiểm lại phiên bản; ô có lịch đổi chờ → dòng cũ huỷ (thay bằng lần đổi sau); chèn dòng đổi;
 * hôm nay → áp ngay (`apDoiLop`); tuần sau → `cho`. Mọi dòng ghi chụp `ghi_dao` để Hoàn tác (`lo` = khoá).
 */
/** Danh sách lớp gửi lên (lưu / xem trước): 1–8 lớp (`TOI_DA_LOP`), id nguyên dương không trùng, lớp có thật. */
function docLopVao(body: { lop?: unknown }, may = false) {
  const vao = Array.isArray(body?.lop) ? (body.lop as LuuLopVao[]) : null;
  if (!vao?.length) throw badRequest('Chưa có lớp nào để lưu.');
  if (!may && vao.length > TOI_DA_LOP) throw loi(400, 'Mỗi lần lưu tối đa {n} lớp.', { n: TOI_DA_LOP });
  const ids = vao.map((l) => Number(l?.classId));
  if (ids.some((id) => !Number.isInteger(id) || id <= 0) || new Set(ids).size !== ids.length) throw badRequest('Danh sách lớp không hợp lệ.');
  const cls = new Map((db().prepare(`SELECT id, code, branch_id, programme_code, status FROM classes WHERE id IN (${inHang(ids.length)})`).all(...ids) as any[]).map((c) => [c.id as number, c]));
  if (cls.size !== ids.length) throw notFound('Không tìm thấy lớp');
  /* Chương trình của cả lô: bảng chương trình đọc MỘT lần (như `programmeOfClass`, không một lượt mỗi lớp). */
  const progs = allProgrammes();
  return { vao, ids, cls, progCua: (classId: number) => progs.get(cls.get(classId).programme_code) ?? null };
}

/** Đợt 21 (N399): cả lần lưu đi giao dịch gộp (`ghiGop`, db.ts); luật và câu ghi ở `luuPhanCongGop`. */
export const luuPhanCong = (...a: Parameters<typeof luuPhanCongGop>): KetQuaLuu => ghiGop(() => luuPhanCongGop(...a));
/** `may` (Đợt 77e, máy chủ tự gọi, không giới hạn số lớp). `nghi`: người cũ nghỉ nên không phiếu bàn giao, không cho xem lớp tạm (như `baoLopMatGv`), chỉ kiểm ô vừa đổi; `bao`: BPXL, Admin nhận việc và tin. */
function luuPhanCongGop(p: Principal, body: { lop?: unknown; hieuLuc?: HieuLucVao; phienBanBatBuoc?: boolean }, may?: { nghi: boolean; bao: boolean }): KetQuaLuu {
  const nghi = may?.nghi ? may : undefined, { vao, ids, cls, progCua } = docLopVao(body, !!may);
  const { ngay, homNay, hom } = ngayHieuLuc(body.hieuLuc);
  const conn = db();

  const nhieu = vao.length > 1;
  const kiemPhienBan = (l: LuuLopVao, active: any[], cho: any[]) => {
    /* P1-05: đường `PUT /classes/:id/teachers` bắt buộc phiên bản (web gửi từ SUA-NO-RA; lớp chưa ai dạy = chuỗi rỗng, hợp lệ) — kiểm SAU quyền (403 trước 400). */
    if (body.phienBanBatBuoc && l.phienBan == null) throw badRequest('Thiếu phiên bản phân công — mở lại phân công lớp rồi lưu.');
    if (l.phienBan !== undefined && String(l.phienBan) !== phienBanPhanCong(active, cho)) {
      throw loi(409, nhieu ? '{x}: Phân công lớp vừa đổi bởi người khác. Đã tải lại — chọn lại rồi lưu.'
        : 'Phân công lớp vừa đổi bởi người khác. Đã tải lại — chọn lại rồi lưu.', { x: cls.get(l.classId)?.code }, { classId: l.classId });
    }
  };
  /* Kiểm TẤT CẢ trước khi ghi: một lớp sai → không lớp nào được ghi. */
  const truoc = docHienTai(ids);
  const xepNho = new Map<number, DuocXep>();
  /* Kiểm (chỉ đọc) trong bộ nhớ tạm: quyền theo lớp đọc bảng lớp MỘT lần (`bangLop`), không một câu mỗi lớp. */
  const lop: LopChuan[] = trongBoNho(() => vao.map((l) => {
    const classId = Number(l.classId);
    const c = cls.get(classId);
    const full = phanCongGvDuoc(p, { classId });
    if (!full) require_(p, PERMISSIONS.CLASS_ASSIGN_SUBJECT, { classId, branchId: c.branch_id }, 'Chỉ Head, Admin hoặc GVCN của lớp mới phân công giáo viên.');
    /* P1-05 (AUDIT-2111 B1-03): thiếu / sai danh sách → 400 — không coi là "lớp không ai dạy" (từng kết thúc hết phân công của lớp). */
    if (!Array.isArray(l.slots)) throw badRequest('Thiếu danh sách phân công — tải lại phân công lớp rồi lưu.');
    const prog = progCua(classId);
    const ct = prog?.code ?? null;
    const kyNang: string[] = prog?.skills ?? [...ENTRY_SKILLS];
    kiemPhienBan({ ...l, classId }, truoc.active.get(classId)!, truoc.cho.get(classId)!);
    /* Pre FOU: GVCN tự nhận ô môn duy nhất — đổi GVCN thì ô đó đổi theo (T56). */
    const slots = moRongPhanCong(ct, kyNang, docSlots(l.slots));
    const cu = truoc.active.get(classId)!.map(slotCua);
    const doi = doiTheoO(ct, kyNang, cu, slots);
    if (!full && doi.some((d) => d.khoa === 'gvcn')) throw forbidden('GVCN chỉ đổi được GV bộ môn. Đổi GVCN thì nhờ Head chi nhánh.', { classId });
    /* Kiểm NGUYÊN bức tranh gửi lên (như cũ: hai người một môn, môn lạ → 400, không lặng lẽ bỏ). Môn cũ đang có dòng (P13 môn gộp, MON-CT-1311 Quản trị
       đổi môn chương trình — dòng giữ cho lượt cũ) là môn hợp lệ. */
    const monGopCo = [...new Set(cu.map((x) => x.skill).filter((k): k is string => !!k && !kyNang.includes(k)))];
    try {
      kiemTruocPhanCong(classId, c.branch_id, ct, [...kyNang, ...monGopCo], slots, duocXepCua(xepNho, c.branch_id, slots.map((s) => s.userId)), nghi && new Set(doi.map((d) => d.khoa)));
      /* Từ tuần: bức tranh LÚC HIỆU LỰC = hiện tại + lịch chờ khác tới hạn trước / cùng tuần + lần đổi này — hai lịch hợp lệ riêng mà sai khi gộp
         thì báo ngay, không đợi tới hạn mới lỗi. */
      if (!homNay) {
        const khoaDoi = new Set(doi.map((d) => d.khoa));
        const choTruoc = truoc.cho.get(classId)!.filter((r) => r.hieu_luc <= ngay && !khoaDoi.has(r.khoa))
          .map((r): DoiO => ({ khoa: r.khoa, nguoiCu: r.nguoi_cu, nguoiMoi: r.nguoi_moi }));
        if (choTruoc.length) {
          const luc = moRongPhanCong(ct, kyNang, apDoi(cu, [...choTruoc, ...doi], kyNang));
          kiemTruocPhanCong(classId, c.branch_id, ct, kyNang, luc, duocXepCua(xepNho, c.branch_id, luc.map((s) => s.userId)));
        }
      }
    } catch (e) {
      if (e instanceof HttpError && e.status === 400) {
        const khoa = (e.details as any)?.khoa ?? null;
        /* Nhiều lớp: tiền tố mã lớp cho bản Việt; giữ khoá + biến để web Anh dịch phần lỗi, mã lớp ở `details.classCode`. */
        const x = new HttpError(400, nhieu ? `${c.code} · ${e.message}` : e.message, { classId, khoa, classCode: c.code });
        x.khoa = e.khoa; x.bien = e.bien;
        throw x;
      }
      throw e;
    }
    return { classId, code: c.code, branchId: c.branch_id, ct, kyNang, full, doi, vao: l };
  }));

  /* RKC-4b (PTA 07/11): phân công ở lớp đã kết thúc → hỏi "Mở lại lớp để phân công?" rồi Mở lại cùng giao dịch (Mở lại có nhật ký; Kết thúc lại được). */
  const daKetThuc = lop.filter((l) => cls.get(l.classId)?.status === 'finished');
  hoiMoLai(daKetThuc.map((l) => l.code));
  /* Đợt 21: đọc trong giao dịch, gửi cùng `BEGIN` (hàm cuối: người nhận việc Nhận thông tin, `sinhNhanTinDoiGv`). */
  docKhiMo([() => docHienTai(ids), () => docBanGiaoLo(ids), () => viecDoiGvMo(ids), ...(homNay ? [() => nhanTrongNgay(ids, hom)] : []),
    () => { const chon = boChonNhanTin(cvxlCacLop(ids)); for (const l of lop) chon(l.classId, l.branchId); }]);
  return tx(() => {
    for (const l of daKetThuc) moLaiLop(p, l.classId);
    const sau = docHienTai(ids);
    for (const l of lop) kiemPhienBan(l.vao, sau.active.get(l.classId)!, sau.cho.get(l.classId)!);
    const g = new GhiDao(conn);
    const luc = nowIso();
    const moi: number[] = [];
    let viec = 0;
    const trongNgay = homNay ? nhanTrongNgay(ids, hom) : null;
    const sanHn = trongNgay ? sanLo(lop, sau.active, trongNgay.daDay) : null;
    let bgDoc: ReturnType<typeof docBanGiaoLo> | undefined;
    const ntLo: Parameters<typeof sinhNhanTinDoiGv>[1][number][] = []; const ntThay: number[] = [];
    const nham = trongNgay?.nham;   // PR-08 (B3-06): sửa nhầm trong ngày
    const bgLo = () => (bgDoc ??= docBanGiaoLo(ids));   // đọc lười, một lần cho cả lô
    const kq = theoDoiMoi(g, ['ban_giao_gv_mon', 'ban_giao_gv', 'doi_phan_cong', 'teacher_assignments', 'sos_case_history', 'notifications'], () => { const ra = lop.map((l) => {
      const khoa = [...new Set(l.doi.map((d) => d.khoa))].filter((k) => sau.cho.get(l.classId)!.some((c) => c.khoa === k));
      const thay = sau.cho.get(l.classId)!.filter((c) => khoa.includes(c.khoa)).map((c) => c.id as number);
      if (khoa.length) {
        const dk = `class_id = ? AND trang_thai = 'cho' AND khoa IN (${inHang(khoa.length)})`;
        g.sua('doi_phan_cong', dk, l.classId, ...khoa);
        conn.prepare(`UPDATE doi_phan_cong SET trang_thai = 'huy', huy_luc = ?, huy_boi = ?, ly_do_huy = 'thay bằng lần đổi sau' WHERE ${dk}`)
          .run(luc, p.userId, l.classId, ...khoa);
      }
      const rows: (DongDoi & { taoBanGiao: number })[] = l.doi.map((d) => {
        const taoBanGiao = nghi ? (nghi.bao ? 1 : 0) : d.nguoiCu !== null && d.nguoiMoi !== null && (l.vao.banGiao?.[d.khoa] ?? !nham?.has(`${l.classId}|${d.khoa}|${d.nguoiCu}`)) ? 1 : 0;
        const id = Number(conn.prepare(
          `INSERT INTO doi_phan_cong (lo, class_id, khoa, nguoi_cu, nguoi_moi, hieu_luc, trang_thai, tao_ban_giao, xem_den, tao_boi, tao_luc, ap_luc)
           VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`,
        ).run(moi[0] ?? null, l.classId, d.khoa, d.nguoiCu, d.nguoiMoi, ngay, homNay ? 'da_ap' : 'cho', taoBanGiao,
          homNay && !nghi && laCapBanGiao(d) ? xemDen(ngay) : null, p.userId, luc, homNay ? luc : null).lastInsertRowid);
        moi.push(id);
        return { id, khoa: d.khoa, nguoi_cu: d.nguoiCu, nguoi_moi: d.nguoiMoi, taoBanGiao };
      });
      /* PR-B: việc bàn giao theo các dòng vừa chèn (tạo / gộp cột / đổi người nhận / huỷ khi đổi về người cũ). */
      const bg = bgLo();
      viec += dongBoViecBanGiao(p, { classId: l.classId, ct: l.ct, slotsTruoc: sau.active.get(l.classId)!.map(slotCua), thay, duocXep: xepNho.get(l.branchId),
        san: { homNay: hom, cot: bg.cot.get(l.classId)!, viecMo: bg.viecMo.get(l.classId)! },
        doi: rows.map((r) => ({ id: r.id, khoa: r.khoa, nguoiCu: r.nguoi_cu, nguoiMoi: r.nguoi_moi, hieuLuc: ngay, taoBanGiao: !nghi && r.taoBanGiao === 1 })) }, g);
      /* LPB-0 (N73 ②): cặp có tích "Tạo việc bàn giao · báo BPXL" → MỘT việc BPXL "Nhận thông tin · Đổi GV" của lớp (kể cả "Ngay hôm nay") · lịch chờ bị thay → việc cũ theo. */
      ntLo.push({ lop: { id: l.classId, branch_id: l.branchId, ct: l.ct }, doi: rows.filter((r) => r.taoBanGiao === 1).map((r) => ({ id: r.id, hieuLuc: ngay })) });
      ntThay.push(...thay);
      /* Luôn áp ở "hôm nay" (kể cả không ô nào đổi) — đúng đường cũ: dòng môn gộp cũ hết việc thì kết thúc như mọi lần lưu. */
      const r = homNay ? apDoiLop(p, l.classId, rows, ngay, { g, duocXep: xepNho.get(l.branchId), via: l.full ? 'quan_ly' : 'gvcn', chiODoi: !!nghi, san: { lo: sanHn!, active: sau.active.get(l.classId)! },
        lop: { branch_id: l.branchId, code: l.code, ct: l.ct, kyNang: l.kyNang } }) : null;
      {
        /* GVCN đổi GV bộ môn (ngay hoặc lịch từ tuần sau) → QL chi nhánh biết ngay lúc lưu (để biết, không duyệt — G3). */
        if (!l.full && (r ? r.added || r.ended : rows.length)) {
          for (const id of quanLyCuaChiNhanh(l.branchId)) {
            if (id === p.userId) continue;
            notify({ nhom: 'bo', userId: id, kind: 'phan_cong_gvcn', title: `${p.fullName} (GVCN) đã đổi phân công GV bộ môn lớp ${l.code}`,
              entityType: 'class', entityId: l.classId, dedupKey: `phan_cong_gvcn:${l.classId}:${luc}`, duong: `/hoc-vien/lop/${l.classId}` });
          }
        }
      }
      return { classId: l.classId, cho: !homNay && rows.length > 0, soO: rows.length };
    });
    if (sanHn) giuCaLo(g, sanHn.giu, p.userId, luc);   // N140: Case giữ của cả lô — một lần
    if (homNay) traVeGiu(lop.flatMap((l) => capTrong(l.classId, l.doi)), g);
    return ra;
    });
    if (moi.length) mangChuBanGiao(moi, g);
    if (homNay) thuTinNhanLop(ids, g);
    const ntMo: ReturnType<typeof viecDoiGvMo> = ntLo.some((x) => x.doi.length) ? viecDoiGvMo(ntLo.filter((x) => x.doi.length).map((x) => x.lop.id)) : new Map();
    if (ntMo.size) g.sua('viec_nhan_tin', `id IN (SELECT value FROM json_each(?))`, JSON.stringify([...ntMo.values()].map((v) => v.id)));   // D27-10: Hoàn tác trả hạn
    sinhNhanTinDoiGv(p, ntLo, ntMo);   // LPB-0: theo lô cả lần lưu
    /* Đợt 24a mục 5: đổi ngay làm việc Nhận thông tin của lần đổi TRƯỚC ở cùng ô sai người — về GV cũ thì tự đóng, sang người khác thì ghi người đang dạy. */
    dongBoNhanTinDoi(ntThay, p.userId);
    const ntXet = homNay && moi.length ? capCanXet(lop.flatMap((l) => l.doi.map((d) => ({ classId: l.classId, khoa: d.khoa }))), hom, { truoc: moi[0] }) : [];
    const nt = dongBoNhanTinDoi(ntXet, p.userId, { hoanTac: true });
    if (moi.length || ntThay.length) dongBoTinSapNhan(ids, p.userId);   // N539 ㉑: sau `dongBoNhanTinDoi`, nơi đọc ai từng có tin này
    const lo = moi[0] ?? null;
    if (lo !== null) {
      conn.prepare(`UPDATE doi_phan_cong SET lo = ? WHERE id = ?`).run(lo, lo);
      const cotCu = [...bgLo().cot.values()].flat().filter((c) => !ntThay.includes(c.doi_id));
      dongBoTinDoiGv([lo], p.userId, { gui: true, cotCu: cotCu.map((c) => c.id) });   // N367: Hoàn tác lưu gỡ (`hoanTacLuu`) — không vào bản ghi đảo
      if (ntThay.length) dongBoTinDoiGv(loCua(ntThay), p.userId, { g });
      if (nt.mo.length) dongBoTinDoiGv(loCua(nt.mo), p.userId, { gui: true, cotCu: cotCu.map((c) => c.id) });
      dongBoTinDoiGv(loHetViec(cotCu, nt.dong), p.userId, { g });   // đổi về đúng GV cũ: việc bàn giao bị huỷ → gỡ tin "Việc mới" của lần lưu trước
      dongBoTinThoi(ids, p.userId, [...sau.cho.values()].flat().map((c) => c.hieu_luc as string));
      dongBoAdminDoi([...moi, ...ntThay, ...ntXet], p.userId);   // N569: sau mọi tin của lần lưu
      g.boKhongDoi('sos_cases');
      g.boKhongDoi('teacher_assignments');   // Đợt 36b: chụp mọi dòng của lớp — dòng không đổi mà giữ thì ô lưu sau chặn Hoàn tác ô này
      luuGhiDao(conn, { loai: 'phan_cong.luu', bang: 'doi_phan_cong', id: lo, nguoi: p.userId, ghi: g });
    }
    /* Phiên bản sau lưu (2 câu cho cả lô): web sửa lại dòng vừa lưu trước lần khớp lại không bị 409 với chính mình. */
    const xong = docHienTai(ids);
    return { lo, lop: kq.map((x) => ({ ...x, phienBan: phienBanPhanCong(xong.active.get(x.classId)!, xong.cho.get(x.classId)!) })), viec };
  });
}

/**
 * PR-08 (rà 16/12 B3-06): ô người đó vừa nhận HÔM NAY (dòng đổi đã áp, hiệu lực hôm nay) — `lớp|ô|người nhận`. Lần lưu hôm nay đổi người đó đi khỏi chính ô ấy = sửa nhầm
 * trong ngày: mặc định không tạo bàn giao / không báo BPXL lần hai (xem trước trả cờ `suaNham`, hộp bỏ tích sẵn; lưu không gửi `banGiao` cũng theo cờ). Một câu.
 * N407 ③: chỉ người mới nhận LỚP lần đầu hôm nay — người đã dạy lớp từ trước (đổi về rồi đổi lại) thì ô vẫn tích.
 */
const vuaNhanHomNay = (ids: readonly number[], homNay: string): Set<string> => nhanTrongNgay(ids, homNay).nham;
/** `nham`: xem trên. `daDay` (Đợt 25b b3): `lớp|ô|người` rời ô trong hôm nay mà đã dạy ô đó từ trước — đổi về lại trong ngày thì không phải người mới nhận lớp. Một câu cho cả hai. */
function nhanTrongNgay(ids: readonly number[], homNay: string): { nham: Set<string>; daDay: Set<string> } {
  const lop = JSON.stringify(ids), nham = new Set<string>(), daDay = new Set<string>();
  for (const r of db().prepare(`SELECT 1 AS n, d.class_id AS c, d.khoa AS o, d.nguoi_moi AS u FROM doi_phan_cong d WHERE d.trang_thai = 'da_ap' AND d.hieu_luc = ?2 AND d.nguoi_moi IS NOT NULL AND d.class_id IN (SELECT value FROM json_each(?1))
        AND NOT EXISTS (SELECT 1 FROM teacher_assignments t WHERE t.class_id = d.class_id AND t.user_id = d.nguoi_moi AND t.effective_from < ?2)
      UNION ALL SELECT 0, class_id, CASE WHEN is_core = 1 THEN 'gvcn' ELSE COALESCE(skill, '') END, user_id FROM teacher_assignments
       WHERE class_id IN (SELECT value FROM json_each(?1)) AND status = 'ended' AND effective_to = ?2 AND effective_from < ?2`).all(lop, homNay) as { n: number; c: number; o: string; u: number }[]) (r.n ? nham : daDay).add(`${r.c}|${r.o}|${r.u}`);
  return { nham, daDay };
}

/** Đợt 25b b3, TRONG tx sau khi áp: tin "Bạn nhận lớp" CHƯA ĐỌC của người không còn giữ ô nào trong tin → gỡ; còn giữ một phần → tin chỉ ghi các ô còn giữ (bỏ số Case của cả tin cũ). */
function thuTinNhanLop(ids: readonly number[], g?: GhiDao): void {
  const tin = new Map<number, { u: number; lop: number; title: string; code: string; ct: string | null; o: string[]; con: string[] }>(), gom: TinGom[] = [];
  for (const r of db().prepare(`SELECT n.id AS id, n.user_id AS u, d.class_id AS lop, n.title AS title, c.code AS code, c.programme_code AS ct, x.khoa AS khoa,
        EXISTS (SELECT 1 FROM teacher_assignments t WHERE t.class_id = x.class_id AND t.user_id = x.nguoi_moi AND t.status = 'active' AND CASE WHEN x.khoa = 'gvcn' THEN t.is_core = 1 ELSE t.is_core = 0 AND t.skill = x.khoa END) AS con, x.id AS tt, NULL AS body
      FROM doi_phan_cong d JOIN notifications n ON n.dedup_key = 'phan_cong_moi:' || d.id AND n.read_at IS NULL JOIN classes c ON c.id = d.class_id
      JOIN doi_phan_cong x ON x.class_id = d.class_id AND x.trang_thai = 'da_ap' AND x.ap_luc = d.ap_luc AND x.nguoi_moi = n.user_id AND x.nguoi_moi IS NOT x.nguoi_cu
      WHERE d.class_id IN (${inHang(ids.length)}) AND d.trang_thai = 'da_ap'
      UNION ALL SELECT id, user_id, NULL, title, NULL, NULL, NULL, 0, 0, body FROM notifications WHERE ${TIN_GOM_SQL} ORDER BY tt`).all(...ids) as any[]) {
    if (r.lop == null) { gom.push(r); continue; }
    const t = tin.get(r.id) ?? tin.set(r.id, { u: r.u, lop: r.lop, title: r.title, code: r.code, ct: r.ct, o: [], con: [] }).get(r.id)!;
    t.o.push(r.khoa); if (r.con) t.con.push(r.khoa);
  }
  for (const [id, t] of tin) {
    if (t.con.length === t.o.length) continue;
    if (!t.con.length) { g?.xoa('notifications', 'id = ?', id); db().prepare('DELETE FROM notifications WHERE id = ?').run(id); continue; }
    const phieu = t.con.includes('gvcn') ? duoiPhieuBanGiao(t.u, t.lop) : '', title = tieuDeNhanLop(t.code, t.ct, t.con) + phieu;
    if (t.title === title) continue;
    g?.sua('notifications', 'id = ?', id);
    /* Hết phiếu phải viết thì tin thôi mở phiếu: về trang lớp, việc Đổi GV của lớp nối lại sau (`tinMoViecChinh`). */
    db().prepare('UPDATE notifications SET title = ?1, duong = CASE WHEN ?2 THEN ?3 WHEN duong = ?3 THEN ?4 ELSE duong END WHERE id = ?5').run(title, phieu ? 1 : 0, duongPhieuBanGiao(t.lop), `/hoc-vien/lop/${t.lop}`, id);
  }
  xetDongTinGom({ lop: ids }, gom);
}

/**
 * N407 ②, TRONG tx sau mọi thay đổi của lịch chờ: mỗi người mới (khác người đang giữ ô) một tin "Sắp nhận {lớp} · {ô} từ {tuần}" cho mỗi lớp mỗi tuần, khớp với lịch đang chờ. Khoá tin mang đủ nội dung
 * nên lịch không đổi thì không báo lại; tin chưa đọc của lịch đã huỷ / đổi thì gỡ (tin đã đọc giữ). N570 ②: lịch tới hạn mà không có tin "Bạn nhận" thì tin này ở lại, tới khi ô có người khác. Không nằm trong bản ghi đảo: Hoàn tác gọi lại hàm này.
 */
function dongBoTinSapNhan(ids: readonly number[], boi: number | null): void {
  const conn = db(), lop = JSON.stringify([...new Set(ids)]);
  const cu = conn.prepare(`SELECT n.id, n.user_id AS u, n.dedup_key AS k, n.read_at AS doc FROM json_each(?) j JOIN notifications n ON n.dedup_key >= 'sap_day:' || j.value || ':' AND n.dedup_key < 'sap_day:' || j.value || ';'`)
    .all(lop) as { id: number; u: number; k: string; doc: string | null }[];
  const can = new Map<string, { u: number; k: string; lop: number; code: string; ct: string | null; tu: string; o: string[] }>();
  for (const r of conn.prepare(`SELECT d.class_id AS lop, d.khoa, d.nguoi_moi AS u, d.hieu_luc AS tu, c.code, c.programme_code AS ct FROM doi_phan_cong d JOIN classes c ON c.id = d.class_id
      WHERE d.trang_thai = 'cho' AND d.nguoi_moi IS NOT NULL AND d.nguoi_moi IS NOT d.nguoi_cu AND d.class_id IN (SELECT value FROM json_each(?)) ORDER BY d.khoa`).all(lop) as any[]) {
    const n = `${r.lop}|${r.u}|${r.tu}`;
    (can.get(n) ?? can.set(n, { ...r, k: '', o: [] }).get(n)!).o.push(r.khoa);
  }
  for (const x of can.values()) x.k = `sap_day:${x.lop}:${x.tu}:${x.o.join(',')}`;
  const con = new Set([...can.values()].map((x) => `${x.u}|${x.k}`)), co = new Set(cu.map((n) => `${n.u}|${n.k}`));
  const cho = cu.filter((n) => !n.doc && !con.has(`${n.u}|${n.k}`));
  const giu = !cho.length ? new Set<number>() : new Set((conn.prepare(`SELECT j.value ->> 0 AS id FROM json_each(?) j JOIN doi_phan_cong d ON d.class_id = j.value ->> 2 AND d.hieu_luc = j.value ->> 3 AND d.nguoi_moi = j.value ->> 1 AND d.trang_thai = 'da_ap'
      WHERE EXISTS (SELECT 1 FROM teacher_assignments t WHERE t.class_id = d.class_id AND t.user_id = d.nguoi_moi AND t.status = 'active' AND CASE WHEN d.khoa = 'gvcn' THEN t.is_core = 1 ELSE t.is_core = 0 AND t.skill = d.khoa END)
        AND NOT EXISTS (SELECT 1 FROM notifications n JOIN doi_phan_cong x ON n.dedup_key = 'phan_cong_moi:' || x.id WHERE x.class_id = d.class_id AND x.hieu_luc = d.hieu_luc AND n.user_id = d.nguoi_moi)`)
    .all(JSON.stringify(cho.map((n) => { const [, l, tu] = n.k.split(':'); return [n.id, n.u, Number(l), tu]; }))) as { id: number }[]).map((r) => r.id));
  const go = cho.filter((n) => !giu.has(n.id)).map((n) => n.id);
  if (go.length) conn.prepare('DELETE FROM notifications WHERE id IN (SELECT value FROM json_each(?))').run(JSON.stringify(go));
  notifyLo([...can.values()].filter((x) => x.u !== boi && !co.has(`${x.u}|${x.k}`)).map((x) => ({ nhom: 'viec' as const, userId: x.u, kind: 'sap_day', title: `Sắp nhận ${x.code} · ${tenCacO(x.ct, x.o)} từ ${maTuan(x.tu).ma}`,
    entityType: 'class', entityId: x.lop, dedupKey: x.k, duong: `/hoc-vien/lop/${x.lop}` })));
}

/**
 * Đợt 32d (N464), TRONG tx sau `dongBoViecBanGiao`: mỗi (GV cũ, lớp, ngày hiệu lực) một tin "Bạn thôi {lớp} · {ô}" / "Sắp thôi … từ {tuần}", khớp với các dòng đổi còn hiệu lực. Bỏ ô mà việc Bàn giao
 * giao cho chính người đó (đã có tin "Việc mới"; lớp không còn HV phải góp ý thì việc không hiện, không có tin đó, nên vẫn báo ở đây), người tự đổi mình, người đã nghỉ. Khoá mang các ô nên không đổi thì không báo lại; tin CHƯA ĐỌC không còn đúng thì gỡ / sửa, đã đọc thì giữ. Không nằm
 * trong bản ghi đảo: Hoàn tác gọi lại hàm này. `ngayCu` = hiệu lực của các dòng vừa đổi: ngày đã qua ngoài số này không động tới; ngày đã qua chỉ gỡ / sửa, không gửi thêm.
 */
function dongBoTinThoi(ids: readonly number[], boi: number, ngayCu: readonly string[]): void {
  type Dong = { id: number; lop: number; code: string; ct: string | null; khoa: string; u: number | null; moi: number | null; tenMoi: string | null; ngay: string; cho: number; tuDoi: number; lam: number; bg: number; giu: string[] };
  const conn = db(), homNay = demoToday(), lop = JSON.stringify([...new Set(ids)]);
  /* Hai phần nối bằng UNION ALL, không lồng vào nhau: Turso chỉ nhận câu sâu tối đa 100 tầng (`tests/doSau.ts`). */
  const r = conn.prepare(`SELECT
      (SELECT json_group_array(json_object('id', n.id, 'u', n.user_id, 'k', n.dedup_key, 'chu', json_array(n.title, n.body, n.duong), 'doc', n.read_at))
         FROM json_each(?1) j JOIN notifications n ON n.dedup_key >= 'thoi_day:' || j.value || ':' AND n.dedup_key < 'thoi_day:' || j.value || ';') AS tin, NULL AS dong
      UNION ALL SELECT NULL AS tin, json_object('id', d.id, 'lop', d.class_id, 'code', c.code, 'ct', c.programme_code, 'khoa', d.khoa, 'u', d.nguoi_cu, 'moi', d.nguoi_moi, 'tenMoi', um.full_name, 'ngay', d.hieu_luc,
           'cho', d.trang_thai = 'cho', 'tuDoi', d.tao_boi = d.nguoi_cu,
           'lam', u.status = 'active' AND EXISTS (SELECT 1 FROM user_roles ur JOIN roles ro ON ro.id = ur.role_id WHERE ur.user_id = u.id AND ur.status = 'active' AND ro.key IN ('teacher', 'manager')),
           'bg', EXISTS (SELECT 1 FROM ban_giao_gv b JOIN ban_giao_gv_mon m ON m.ban_giao_id = b.id AND m.trang_thai = 'mo'
                LEFT JOIN enrollments e ON b.trang_thai = 'mo' AND e.class_id = b.class_id AND e.status = 'active' LEFT JOIN students s ON s.id = e.student_id
              WHERE b.class_id = d.class_id AND b.nguoi_cu = d.nguoi_cu AND b.nguoi_lam = d.nguoi_cu AND b.hieu_luc = d.hieu_luc AND m.mon = d.khoa
                AND (b.trang_thai = 'xong' OR b.trang_thai = 'mo' AND (${HV_DANG_HOC_SQL('s')} AND ${EM_GV_CU_DA_DAY_SQL('e', 'b.hieu_luc', 'b.tao_luc')}))),
           'giu', json((SELECT json_group_array(CASE WHEN t.is_core = 1 THEN 'gvcn' ELSE t.skill END) FROM teacher_assignments t WHERE t.class_id = d.class_id AND t.user_id = d.nguoi_cu AND t.status = 'active'))) AS dong
         FROM doi_phan_cong d JOIN classes c ON c.id = d.class_id LEFT JOIN users u ON u.id = d.nguoi_cu LEFT JOIN users um ON um.id = d.nguoi_moi
        WHERE d.class_id IN (SELECT value FROM json_each(?1)) AND d.nguoi_moi IS NOT d.nguoi_cu
          AND (d.trang_thai = 'cho' OR d.trang_thai = 'da_ap' AND (d.hieu_luc = ?2 OR d.hieu_luc IN (SELECT value FROM json_each(?3))))`).all(lop, homNay, JSON.stringify(ngayCu)) as { tin: string; dong: string }[];
  const cu = new Map((JSON.parse(r[0].tin) as { id: number; u: number; k: string; chu: (string | null)[]; doc: string | null }[]).map((n) => [`${n.u}|${n.k}`, n]));
  const dong = r.slice(1).map((x) => JSON.parse(x.dong) as Dong).sort((a, b) => a.id - b.id);
  const cuoi = new Map(dong.map((d) => [`${d.lop}|${d.khoa}|${d.ngay}`, d.tenMoi]));   // A → B → C trong ngày: "GV mới" của A là C
  /* Còn mở được Hồ sơ lớp: có người nhận ô thì được xem tiếp (`xemTamCo`), hoặc còn dạy ô không nằm trong lịch chờ. Không thì tin không có đường dẫn. */
  const xemDuoc = new Set(dong.filter((d) => d.moi !== null || d.giu.some((k) => !dong.some((x) => x.cho && x.lop === d.lop && x.u === d.u && x.khoa === k))).map((d) => `${d.lop}|${d.u}`));
  const can = new Map<string, Dong[]>();
  for (const d of dong) {
    if (d.u === null || !d.lam || d.tuDoi || d.bg || (!d.cho && d.giu.includes(d.khoa))) continue;
    const n = `${d.lop}|${d.u}|${d.ngay}`, ds = can.get(n) ?? can.set(n, []).get(n)!;
    if (!ds.some((x) => x.khoa === d.khoa)) ds.push(d);
  }
  const con = new Set<string>(), gui: Parameters<typeof notifyLo>[0][number][] = [];
  for (const ds of can.values()) {
    const { lop: classId, code, ct, ngay } = ds[0], u = ds[0].u!, o = ds.map((d) => d.khoa).sort(), dedupKey = `thoi_day:${classId}:${ngay}:${o.join(',')}`, co = cu.get(`${u}|${dedupKey}`);
    con.add(`${u}|${dedupKey}`);
    const moi = new Map<string, string[]>();
    for (const k of o) { const t = cuoi.get(`${classId}|${k}|${ngay}`); if (t) moi.set(t, [...(moi.get(t) ?? []), k]); }
    const title = ds.some((d) => !d.cho) ? `Bạn thôi ${code} · ${tenCacO(ct, o)}` : `Sắp thôi ${code} · ${tenCacO(ct, o)} từ ${maTuan(ngay).ma}`;
    const body = moi.size ? `GV mới: ${[...moi].map(([t, k]) => (k.length === o.length ? t : `${t} (${tenCacO(ct, k)})`)).join(', ')}` : null;
    const duong = xemDuoc.has(`${classId}|${u}`) ? `/hoc-vien/lop/${classId}` : null;
    if (co ? !co.doc && JSON.stringify(co.chu) !== JSON.stringify([title, body, duong]) : u !== boi && (ngay >= homNay || ds.some((d) => d.cho))) gui.push({ nhom: 'biet', userId: u, kind: 'thoi_day', title, body, entityType: 'class', entityId: classId, dedupKey, duong });
  }
  const go = [...cu].filter(([k, n]) => { const ngay = n.k.split(':')[2]; return !n.doc && !con.has(k) && (ngay >= homNay || ngayCu.includes(ngay)); }).map(([, n]) => n.id);
  if (go.length) conn.prepare('DELETE FROM notifications WHERE id IN (SELECT value FROM json_each(?))').run(JSON.stringify(go));
  notifyLo(gui);
}

const loCua = (ids: readonly number[]): number[] =>
  (db().prepare(`SELECT DISTINCT lo FROM doi_phan_cong WHERE lo IS NOT NULL AND id IN (${inHang(ids.length)})`).all(...ids) as { lo: number }[]).map((r) => r.lo);
/** Lần lưu có cột bàn giao vừa bị huỷ, hoặc việc Nhận thông tin vừa tự đóng (`ntDong`: id lần đổi). Bỏ qua lần lưu có cột khác vừa đổi người nhận (`doi_id` sang lần lưu mới): việc còn mở, tin cũ là tin duy nhất của người viết. */
function loHetViec(cotCu: readonly { id: number; doi_id: number }[], ntDong: readonly number[]): number[] {
  if (!cotCu.length && !ntDong.length) return [];
  const sau = new Map((db().prepare(`SELECT id, doi_id, trang_thai FROM ban_giao_gv_mon WHERE id IN (${inHang(cotCu.length)})`).all(...cotCu.map((c) => c.id)) as { id: number; doi_id: number; trang_thai: string }[]).map((c) => [c.id, c]));
  const huy = cotCu.filter((c) => sau.get(c.id)?.trang_thai === 'huy'), sang = cotCu.filter((c) => sau.get(c.id)?.trang_thai === 'mo' && sau.get(c.id)!.doi_id !== c.doi_id);
  if (!huy.length && !ntDong.length) return [];
  const giu = new Set(sang.length ? loCua(sang.map((c) => c.doi_id)) : []);
  return loCua([...huy.map((c) => c.doi_id), ...ntDong]).filter((lo) => !giu.has(lo));
}
/**
 * N367 TRONG tx: ai nhận việc của một lần lưu đổi GV (Bàn giao · Nhận thông tin) thì có MỘT tin cho cả lần lưu, dù nhiều lớp. `gui` = vừa lưu: gửi tin; không thì chỉ gỡ / sửa tin đã gửi
 * theo việc còn mở của lần lưu đó (Huỷ lịch, lịch bị thay, Hoàn tác). `g`: chụp tin sắp gỡ / sửa cho Hoàn tác. Việc chưa có người viết (GV cũ, GVCN đều nghỉ) → Head chi nhánh.
 * `cotCu`: cột bàn giao đã có trước lần lưu (chỉ đổi người nhận B → C) → người viết đã có tin, không báo lại; cột của lịch chờ vừa bị thay thì tin cũ bị gỡ nên vẫn báo.
 */
export function dongBoTinDoiGv(los: readonly number[], boi: number, o: { gui?: boolean; g?: GhiDao; cotCu?: readonly number[] } = {}): void {
  if (!los.length) return;
  const conn = db(), khoa = (lo: number) => `doi-gv:${lo}`, dau = Math.min(...los), ds = JSON.stringify(los);
  const cu = conn.prepare(`SELECT id, user_id AS u, dedup_key AS k, title FROM notifications WHERE dedup_key IN (SELECT 'doi-gv:' || value FROM json_each(?))`).all(ds) as { id: number; u: number; k: string; title: string }[];
  if (!o.gui && !cu.length) return;
  const bg = conn.prepare(`SELECT DISTINCT d.lo, m.ban_giao_id AS id FROM doi_phan_cong d JOIN ban_giao_gv_mon m ON m.doi_id = d.id AND m.trang_thai = 'mo'
      WHERE d.id >= ? AND d.lo IN (SELECT value FROM json_each(?)) AND m.id NOT IN (SELECT value FROM json_each(?))`).all(dau, ds, JSON.stringify(o.cotCu ?? [])) as { lo: number; id: number }[];
  const nt = conn.prepare(`SELECT DISTINCT d.lo, v.id, v.class_id AS lop, c.code, COALESCE(v.phu_trach_id, v.nguoi_luat) AS u FROM doi_phan_cong d JOIN viec_nhan_tin_dong x ON x.doi_id = d.id
      JOIN viec_nhan_tin v ON v.id = x.viec_id AND v.trang_thai = 'mo' JOIN classes c ON c.id = v.class_id
      WHERE d.id >= ? AND d.trang_thai IN ('cho', 'da_ap') AND d.lo IN (SELECT value FROM json_each(?))`).all(dau, ds) as { lo: number; id: number; lop: number; code: string; u: number | null }[];
  const viec = new Map(bg.length ? viecBanGiaoGv(null, null, [...new Set(bg.map((x) => x.id))]).map((v) => [v.id, v] as const) : []);
  type Dong = { ten: string; lop: number; code: string; duong: string; chu: string | null };
  const can = new Map<string, { u: number; lo: number; ds: Dong[] }>();
  const them = (u: number | null, lo: number, d: Dong) => {
    if (!u || u === boi) return;
    const k = `${u}|${khoa(lo)}`;
    (can.get(k) ?? can.set(k, { u, lo, ds: [] }).get(k)!).ds.push(d);
  };
  for (const x of bg) {
    const v = viec.get(x.id);
    if (v) them(v.userId ?? headCua(bangLop().get(v.lopId)?.branchId), x.lo, { ten: 'Bàn giao', lop: v.lopId, code: v.code, duong: `ban_giao_gv:${v.id}`, chu: `Đổi GV · ${v.monNgan.join(' · ')} → ${v.nguoiMoi}` });
  }
  for (const v of nt) them(v.u, v.lo, { ten: TEN_VIEC_NHAN_TIN.doi_gv, lop: v.lop, code: v.code, duong: `nhan_tin:${v.id}`, chu: null });
  const tin = new Map([...can].map(([k, { u, lo, ds: d }]) => {
    const dong = d.map((x) => `${x.ten} · ${x.code}`);
    return [k, { nhom: 'viec' as const, userId: u, kind: 'giao_viec', title: d.length === 1 ? `Việc mới · ${dong[0]}` : `Việc mới · Đổi GV · ${d.length} việc`,
      body: d.length === 1 ? d[0].chu : dong.length > 3 ? `${dong.slice(0, 3).join('; ')} (+${dong.length - 3})` : dong.join('; '),
      entityType: 'class', entityId: d[0].lop, dedupKey: khoa(lo), duong: d.length === 1 ? `/cong-viec?viec=${d[0].duong}` : '/cong-viec' }];
  }));
  if (o.gui) return notifyLo([...tin.values()]);
  for (const t of cu) {
    const moi = tin.get(`${t.u}|${t.k}`);
    if (!moi) { o.g?.xoa('notifications', 'id = ?', t.id); conn.prepare('DELETE FROM notifications WHERE id = ?').run(t.id); continue; }
    if (moi.title === t.title) continue;
    o.g?.sua('notifications', 'id = ?', t.id);
    conn.prepare('UPDATE notifications SET title = ?, body = ?, duong = ? WHERE id = ?').run(moi.title, moi.body, moi.duong, t.id);
  }
}

/** N140: chụp cho Hoàn tác quanh lần giữ / thả các Case `giuIds` — PA (Case đang chờ khép thì máy khép kèm PA), dòng giữ / chờ nhận cũ (thay) + dòng `viec_han_lan` mới. */
function giuCoDao<T>(g: GhiDao | undefined, giuIds: readonly number[], fn: () => T): T {
  const conn = db();
  if (g) {
    g.sua('case_interventions', `case_id IN (${inHang(giuIds.length)}) AND status IN ('planned', 'started')`, ...giuIds);
    g.xoa('viec_han_lan', `loai IN ${LOAI_CHO_SQL} AND viec_id IN (${inHang(giuIds.length)})`, ...giuIds);
  }
  /* Mốc id KHÔNG tính dòng giữ cũ sắp bị xoá: id của chúng được cấp lại cho dòng mới. */
  const kq = g ? g.theoDoi('viec_han_lan', 'id > ?', [(conn.prepare(`SELECT COALESCE(MAX(id), 0) m FROM viec_han_lan
    WHERE NOT (loai IN ${LOAI_CHO_SQL} AND viec_id IN (${inHang(giuIds.length)}))`).get(...giuIds) as any).m], fn) : fn();
  /* PR-08 (B3-01): chuông "Nhận Case" của người không còn là người nhận (đổi tiếp ô A → B → A / → C, kể cả trong một lô) gỡ. */
  g?.xoa('notifications', CHUONG_NHAN_CU_SQL, JSON.stringify(giuIds));
  conn.prepare(`DELETE FROM notifications WHERE ${CHUONG_NHAN_CU_SQL}`).run(JSON.stringify(giuIds));
  return kq;
}
/** N140 PR-A2 (PTA: gom cả lô, trần lưu 8 lớp giữ 166): giữ + thả MỘT lần mọi Case giữ đã gom của lần lưu nhiều lớp. */
function giuCaLo(g: GhiDao, gom: GomGiu, boi: number, luc: string): void {
  if (!gom.ds.length) return;
  /* PR-08: một Case gom ở hai lớp của lô (HV hai ghi danh), lớp trước chưa có ai nhận → theo lớp sau, như lưu lẻ lần lượt. */
  const ds = [...new Map(gom.ds.map((x) => [x.caseId, x])).values()];
  giuCoDao(g, ds.map((x) => x.caseId), () => giuVaTha(ds, boi, luc, { khongTin: true }));
}

/** Ô vừa để trống (người cũ → không ai) của một lớp. */
const capTrong = (classId: number, doi: readonly DoiO[]) => doi.filter((d) => d.nguoiCu !== null && d.nguoiMoi === null).map((d) => ({ classId, userId: d.nguoiCu! }));

const rowidCuoi = (bang: string) => (db().prepare(`SELECT COALESCE(MAX(rowid), 0) AS m FROM ${bang}`).get() as { m: number }).m;
const docChoTheoDoi = (bang: readonly string[]) => bang.map((b) => () => rowidCuoi(b));
/** Chụp dòng MỚI của các bảng (rowid > rowid lớn nhất lúc bắt đầu) — một lần cho cả thao tác. */
function theoDoiMoi<T>(g: GhiDao, bang: readonly string[], fn: () => T): T {
  if (!bang.length) return fn();
  docTruocGhi(docChoTheoDoi(bang), true);
  const ds = bang.map((b) => ({ bang: b, dk: 'rowid > ?', args: [rowidCuoi(b)], k: 'them' as const }));
  g.docCho(ds);
  return ds.reduceRight<() => T>((f, d) => () => g.theoDoi(d.bang, d.dk, d.args, f), () => { const kq = fn(); g.docChoSau(ds); return kq; })();
}

/**
 * ÁP các dòng đổi của MỘT lớp — gọi TRONG tx (lưu hôm nay, lịch đổi tới hạn, Đổi mốc sang hôm nay). Bức tranh HIỆN TẠI → `apDoi` →
 * `moRongPhanCong` → kiểm ba luật + người xếp được → `ghiPhanCong`. Ném lỗi luật (nơi gọi quyết: lưu → 400; quét → giữ `cho` + lỗi).
 */
export function apDoiLop(p: Principal, classId: number, rows: DongDoi[], ngay: string,
  o: { g?: GhiDao; duocXep?: DuocXep; via?: string; lop?: { branch_id: number; code: string; ct: string | null; kyNang: string[] };
    /** Lưu nhiều lớp: dữ liệu đã đọc cho cả lô (`sanLo`) + dòng phân công đang chạy của lớp (`rowid AS __r, *`). */
    san?: { lo: SanLo; active: any[] }; /** Hiệu lực của lịch vừa tới hạn (`baoNhanLop`). */ toiHan?: string; /** Chỉ kiểm ô vừa đổi (`kiemTruocPhanCong`). */ chiODoi?: boolean } = {}): { added: number; ended: number } {
  const conn = db();
  const c = o.lop ?? conn.prepare('SELECT branch_id, code FROM classes WHERE id = ?').get(classId) as any;
  const prog = o.lop ? null : programmeOfClass(classId);
  const ct: string | null = o.lop ? o.lop.ct : prog?.code ?? null;
  const kyNang: string[] = o.lop ? o.lop.kyNang : prog?.skills ?? [...ENTRY_SKILLS];
  const cu = (o.san?.active ?? conn.prepare(`SELECT user_id, skill, is_core FROM teacher_assignments WHERE class_id = ? AND status = 'active'`).all(classId) as any[]).map(slotCua);
  const doi: DoiO[] = rows.map((r) => ({ khoa: r.khoa, nguoiCu: r.nguoi_cu, nguoiMoi: r.nguoi_moi }));
  const slots = moRongPhanCong(ct, kyNang, apDoi(cu, doi, kyNang));
  kiemTruocPhanCong(classId, c.branch_id, ct, kyNang, slots, o.duocXep ?? duocXepCua(new Map(), c.branch_id, slots.map((s) => s.userId)), o.chiODoi ? new Set(doi.map((d) => d.khoa)) : undefined);
  /* Case / PA của GV cũ ở ô đổi → GV mới (A3). Chụp ĐÚNG các dòng sẽ ghi (+ Case thiếu chủ `ghiPhanCong` có thể gán) trước khi ghi. */
  const daDay = o.san?.lo.daDay ?? nhanTrongNgay([classId], ngay).daDay;
  const conDay = (u: number) => new Set(slots.filter((s) => s.userId === u && !s.isCore && s.skill).map((s) => s.skill!));
  const gvcnSau = slots.find((s) => s.isCore)?.userId ?? null;
  const viec = o.san?.lo.viec().get(classId);
  /* 43b (thay N140): Case của GV cũ ở ô đổi sang người nhận ngay trong lần lưu này (`chonViecChuyen` → `giu` → `giuVaTha`); ô để trống thì chờ người kế. */
  const chon = chonViecChuyen(classId, ct, doi, conDay, gvcnSau, viec, ngay);
  const giuIds = [...chon.values()].flatMap((v) => (v.giu ?? []).map((x) => x.caseId));
  const caseThieu = viec?.cases.filter((r) => r.__khong_chu)   // L1: chủ đã nghỉ = chưa có người;
  if (o.g) {
    const caseIds = [...new Set([...[...chon.values()].flatMap((v) => v.caseIds), ...giuIds, ...(caseThieu ? caseThieu.map((r) => r.id as number) : caseThieuChuLop(classId))])];
    const paIds = [...chon.values()].flatMap((v) => v.paIds);
    if (viec) {
      /* Ảnh chụp từ dòng đã đọc cả lô — cùng dòng, cùng thứ tự rowid như câu `WHERE id IN (…)`. */
      const chup = (rs: any[], ids: number[]) => { const co = new Set(ids); return rs.filter((r) => co.has(r.id)).sort((a, b) => a.__r - b.__r).map(boCotPhu); };
      const daCo = new Set(viec.cases.map((r) => r.id));
      o.g.suaDong('sos_cases', chup([...viec.cases, ...[...(viec.giuNhan ?? []), ...(viec.cho ?? [])].filter((r) => !daCo.has(r.id))], caseIds));
      o.g.suaDong('case_interventions', chup(viec.pas, paIds));
      o.g.suaDong('teacher_assignments', [...o.san!.active].sort((a, b) => a.__r - b.__r));
    } else {
      if (caseIds.length) o.g.sua('sos_cases', `id IN (${inHang(caseIds.length)})`, ...caseIds);
      if (paIds.length) o.g.sua('case_interventions', `id IN (${inHang(paIds.length)})`, ...paIds);
      o.g.sua('teacher_assignments', `class_id = ? AND status = 'active'`, classId);
    }
    const tamIds = caseTamCuaLop(classId);   // N271 d: người phụ trách Case tạm đổi theo phân công — Hoàn tác trả lại
    if (tamIds.length) o.g.sua('sos_cases', `id IN (${inHang(tamIds.length)})`, ...tamIds);
  }
  /* N140: lưu nhiều lớp — Case giữ gom cho cả lô (`giuCaLo` sau vòng lớp: ảnh chụp + giữ + thả một lần). Lớp lẻ: giữ / thả ngay, Hoàn tác đảo dòng giữ cũ (thay) +
     dòng `viec_han_lan` mới. PA đi theo Case. */
  const nhan: NhanViec = new Map();
  const doiId = rows.map((r, i) => ({ ...doi[i], id: r.id }));
  const chay = () => chuyenViecKhiDoi({ classId, ct, doi: doiId, conDay, actorId: p.userId, luc: nowIso(), code: c.code, chon, gvcnSau, nhan,
    ...(o.san ? { ten: o.san.lo.ten, gomGiu: o.san.lo.giu } : {}) });
  const chuyen = giuIds.length && !o.san ? giuCoDao(o.g, giuIds, chay) : chay();
  const tom = (ds: SlotPhanCong[]) => ds.map((x) => `${x.isCore ? 'GVCN' : x.skill}:${x.userId}`).sort();
  const kq = ghiPhanCong(p, classId, slots, ngay,
    { via: o.via ?? 'quan_ly', truoc: tom(cu), sau: tom(slots), doi: rows.map((r) => r.id), chuyen: Object.fromEntries(chuyen) }, c.code,
    o.san ? { active: o.san.active, gopCan: o.san.lo.gop().get(classId)!, ...(caseThieu ? { caseThieu: caseThieu as any } : {}) } : undefined, nhan);
  baoNhanLop({ classId, ct, code: c.code, doi: doiId.filter((d) => !daDay.has(`${classId}|${d.khoa}|${d.nguoiMoi}`)), actorId: p.userId, luc: nowIso(), nhan, toiHan: o.toiHan });
  if (!o.san) traVeGiu(capTrong(classId, doi), o.g);   // lưu nhiều lớp: một lần sau vòng lớp
  return kq;
}

/**
 * Dữ liệu đọc MỘT lần cho cả lô khi lưu nhiều lớp "hôm nay" (thay cho một lượt đọc mỗi lớp): Case / PA (`docViecLo`), môn gộp còn cần, tên người.
 * Đọc lười — lô không có cặp bàn giao thì không đọc Case. Mỗi Case / PA thuộc đúng một lớp, nên đọc trước khi ghi lớp đầu cho cùng kết quả đọc từng lớp.
 */
/**
 * Em hai ghi danh: Case không lượt thuộc MỌI lớp em đang học → lớp ghi trước đổi Case mà dòng đọc sẵn của lớp sau không thấy (UPDATE khớp 0 dòng → 409 mãi).
 * Lớp có Case / PA dùng chung với lớp khác trong lô → bỏ khỏi đọc sẵn, lớp đó đọc tươi từng lớp như lưu lẻ.
 */
function boLopChungCase(m: Map<number, ViecLop>): Map<number, ViecLop> {
  const lopCua = new Map<number, Set<number>>();
  for (const [lop, v] of m) for (const id of [...v.cases.map((r) => r.id as number), ...v.pas.map((r) => r.case_id as number), ...(v.giuNhan ?? []).map((r) => r.id as number), ...(v.cho ?? []).map((r) => r.id as number)]) {
    lopCua.set(id, (lopCua.get(id) ?? new Set()).add(lop));
  }
  for (const lops of lopCua.values()) if (lops.size > 1) for (const lop of lops) m.delete(lop);
  return m;
}
type SanLo = { daDay: ReadonlySet<string>; viec: () => Map<number, ViecLop>; gop: () => Map<number, Set<string>>; ten: (ids: readonly number[]) => ReadonlyMap<number, string>;
  /** N140 PR-A2: Case giữ của mọi lớp — giữ + thả MỘT lần sau vòng lớp (`giuCaLo`). */ giu: GomGiu };
function sanLo(lop: readonly LopChuan[], active: ReadonlyMap<number, any[]>, daDay: ReadonlySet<string>): SanLo {
  const ids = lop.map((l) => l.classId);
  const nguoiCu = [...new Set(lop.flatMap((l) => l.doi.filter(roiO).map((d) => d.nguoiCu!)))];
  let viec: Map<number, ViecLop> | undefined, gop: Map<number, Set<string>> | undefined, ten: Map<number, string> | undefined;
  return {
    daDay, giu: { ds: [] },
    viec: () => (viec ??= boLopChungCase(docViecLo(ids, nguoiCu))),
    gop: () => (gop ??= monGopConCanMany(ids)),
    ten: (can) => {
      if (!ten) {
        const moi = [...new Set([...lop.flatMap((l) => l.doi.flatMap((d) => [d.nguoiCu, d.nguoiMoi])), ...[...active.values()].flat().map((r) => r.user_id as number)])]
          .filter((x): x is number => x !== null);
        ten = new Map((moi.length ? (db().prepare(`SELECT id, full_name FROM users WHERE id IN (${inHang(moi.length)})`).all(...moi) as any[]) : []).map((u) => [u.id as number, u.full_name as string]));
      }
      const thieu = can.filter((id) => !ten!.has(id));
      if (thieu.length) for (const u of db().prepare(`SELECT id, full_name FROM users WHERE id IN (${inHang(thieu.length)})`).all(...thieu) as any[]) ten.set(u.id, u.full_name);
      return ten;
    },
  };
}

/* ================= A4 · lịch đổi tới hạn · Đổi mốc · Huỷ lịch đổi · Hoàn tác ================= */

/** Mỗi lượt quét tối đa bấy nhiêu nhóm (lớp × hiệu lực) — lượt sau làm tiếp (như `lenh_chuyen_lop`). */
const NHOM_TOI_DA = 40;

export const docNhomDoi = (homNay: string, toiDa: number) => db().prepare(
  `SELECT DISTINCT d.class_id, d.hieu_luc FROM doi_phan_cong d JOIN classes c ON c.id = d.class_id AND c.status = 'active'
      WHERE d.trang_thai = 'cho' AND d.hieu_luc <= ? AND (d.thu_ngay IS NULL OR d.thu_ngay < ?) ORDER BY d.hieu_luc, d.class_id LIMIT ?`,
).all(homNay, homNay, toiDa) as any[];

/**
 * ÁP LỊCH ĐỔI TỚI HẠN — cron thứ Hai (`chotVangDinhKy`) + quét khi đọc (`quetDoiDenHan`). Một câu rẻ NGOÀI tx; mỗi nhóm (lớp, hiệu lực) một tx,
 * đọc lại TRONG tx (lượt song song đã áp → 0 dòng). Tác giả = người tạo lịch. Bức tranh lúc đó sai luật → không áp gì: giữ `cho`, ghi `loi`,
 * `thu_ngay` = hôm nay (không thử lại trong ngày), người tạo nhận MỘT thông báo.
 */
export function apDoiDenHan(homNay = demoToday(), o: { toiDa?: number; ms?: number } = {}): { daAp: number; loi: number } {
  const kq = { daAp: 0, loi: 0 };
  const conn = db();
  const batDau = Date.now(), giu = new Set<number>();   // lớp có lịch vừa mất giao dịch: lịch sau của lớp đó đợi, không thì lượt sau lịch cũ đè lên
  const nhom = docNhomDoi(homNay, o.toiDa ?? NHOM_TOI_DA);   // ponytail: 40 nhóm/lượt (quét khi đọc: 5 nhóm, ≤ 1 s), lượt quét sau làm tiếp
  for (const n of nhom) {
    if (o.ms !== undefined && Date.now() - batDau > o.ms) break;
    if (giu.has(n.class_id)) continue;
    /* Áp muộn (cron lỡ, quét khi đọc sau thứ Hai) → hiệu lực ghi từ HÔM NAY, không ghi lùi (trước đó người cũ vẫn dạy thật). */
    const ngayAp = n.hieu_luc < homNay ? homNay : n.hieu_luc;
    try {
      theoHen('Đổi phân công', () => tx(() => {
        const rows = conn.prepare(
          `SELECT * FROM doi_phan_cong WHERE trang_thai = 'cho' AND class_id = ? AND hieu_luc = ? AND (thu_ngay IS NULL OR thu_ngay < ?) ORDER BY id`,
        ).all(n.class_id, n.hieu_luc, homNay) as any[];
        if (!rows.length) return;
        const ids = rows.map((r) => r.id as number);
        const p = vaiTheoHen(loadPrincipal(rows[0].tao_boi));
        try {
          tx(() => apDoiLop(p, n.class_id, rows, ngayAp, { toiHan: n.hieu_luc }));
        } catch (e) {
          if (!(e instanceof HttpError)) throw e;
          conn.prepare(`UPDATE doi_phan_cong SET loi = ?, thu_ngay = ? WHERE id IN (${inHang(ids.length)})`).run(e.message.slice(0, 300), homNay, ...ids);
          const code = (conn.prepare('SELECT code FROM classes WHERE id = ?').get(n.class_id) as any)?.code ?? '';
          notify({ nhom: 'viec', userId: rows[0].tao_boi, kind: 'phan_cong_loi', title: `Chưa đổi được phân công ${code}: ${e.message}`.slice(0, 300),
            entityType: 'class', entityId: n.class_id, dedupKey: `phan_cong_loi:${n.class_id}:${n.hieu_luc}`, duong: `/hoc-vien/lop/${n.class_id}` });
          kq.loi += 1;
          return;
        }
        conn.prepare(`UPDATE doi_phan_cong SET trang_thai = 'da_ap', ap_luc = ?, xem_den = CASE WHEN nguoi_cu IS NULL OR nguoi_moi IS NULL OR nguoi_moi = nguoi_cu THEN NULL ELSE ? END, loi = NULL, thu_ngay = NULL
                       WHERE id IN (${inHang(ids.length)})`).run(nowIso(), xemDen(ngayAp), ...ids);
        thuTinNhanLop([n.class_id]);
        dongBoTinSapNhan([n.class_id], null);
        const nt = dongBoNhanTinDoi(capCanXet(rows.map((r) => ({ classId: n.class_id, khoa: r.khoa })), homNay), null);   // Đợt 24a mục 5: lịch tới hạn về GV cũ / sang người khác
        dongBoAdminDoi([...nt.dong, ...nt.mo], null);
        kq.daAp += ids.length;
      }));
    } catch (e) {
      kq.loi += 1;
      console.error('[phan-cong] áp lịch đổi tới hạn', e);
      const tam = gapLoiTam(e);   // N546: giữ nguyên lịch, lượt quét sau (1 phút) làm lại
      if (tam === 'dung') break;
      if (tam) { giu.add(n.class_id); continue; }
      /* Lỗi lạ (không phải lỗi luật): cũng ghi `thu_ngay` để quét khi đọc không thử lại mỗi request trong ngày (lượt cron / ngày sau thử lại). */
      try {
        conn.prepare(`UPDATE doi_phan_cong SET loi = ?, thu_ngay = ? WHERE trang_thai = 'cho' AND class_id = ? AND hieu_luc = ?`)
          .run(String((e as any)?.message ?? e).slice(0, 300), homNay, n.class_id, n.hieu_luc);
      } catch { /* DB đang lỗi — lượt sau thử lại */ }
    }
  }
  return kq;
}

export const QUET_DOI = { toiDa: 5, ms: 1000 };
/** Quét khi đọc: một lần mỗi request (`nho`). Lỗi không làm hỏng trang đang đọc. Gọi trong `quetLenhDenHan`. */
export function quetDoiDenHan(homNay = demoToday()): void {
  nho(`ap-doi-pc:${homNay}`, () => { try { apDoiDenHan(homNay, QUET_DOI); } catch (e) { if (e === DUNG_GOM) throw e; console.error('[phan-cong] quét khi đọc', e); } return true; });
}

/** Quyền trên các dòng đổi (lịch chờ / một lần lưu): như lưu — QL, Admin chi nhánh mọi ô; GVCN chỉ ô bộ môn lớp mình. */
function kiemQuyenDong(p: Principal, rows: { class_id: number; khoa: string }[]) {
  for (const r of rows) {
    if (phanCongGvDuoc(p, { classId: r.class_id })) continue;
    if (r.khoa !== 'gvcn' && can(p, PERMISSIONS.CLASS_ASSIGN_SUBJECT, { classId: r.class_id })) continue;
    throw forbidden('Chỉ Head, Admin (hoặc GVCN với ô bộ môn lớp mình) mới đổi được phân công này.', { classId: r.class_id });
  }
}

/** Dòng lịch chờ theo id — mọi id phải còn `cho` (người khác vừa áp / huỷ → 409). */
function dongCho(ids: unknown): any[] {
  const ds = Array.isArray(ids) ? ids.map(Number) : [];
  if (!ds.length || ds.some((id) => !Number.isInteger(id) || id <= 0) || ds.length > 200) throw badRequest('Danh sách lịch đổi không hợp lệ.');
  const rows = db().prepare(`SELECT * FROM doi_phan_cong WHERE trang_thai = 'cho' AND id IN (${inHang(ds.length)}) ORDER BY id`).all(...ds) as any[];
  if (rows.length !== new Set(ds).size) throw conflict('Lịch đổi vừa thay đổi — tải lại.');
  return rows;
}

const hoiMoLai = (ma: readonly string[]): void => { if (ma.length) canXacNhan('Lớp {ds} đã kết thúc — Mở lại lớp để phân công?', { ds: ma.join(', ') }, 'Mở lại lớp'); };
/** Đợt 52: đổi mốc, huỷ lịch, Hoàn tác ở lớp đã kết thúc — hỏi và mở lại như lúc lưu. Gọi TRONG giao dịch: chưa đồng ý thì cả thao tác cuộn lại. */
function moLaiDaDong(p: Principal, ids: readonly number[]): void {
  const dong = db().prepare(`SELECT id, code FROM classes WHERE status = 'finished' AND id IN (SELECT value FROM json_each(?)) ORDER BY id`).all(JSON.stringify(ids)) as { id: number; code: string }[];
  hoiMoLai(dong.map((c) => c.code));
  for (const c of dong) moLaiLop(p, c.id);
}

/** ĐỔI MỐC lịch chờ: sang tuần khác, hoặc "Ngay hôm nay" → áp ngay (Case / PA chuyển). `dao` = khoá Hoàn tác. */
export function doiMocCho(p: Principal, ids: unknown, hieuLuc: HieuLucVao | undefined): { lo: number | null; dao: number } {
  if (!hieuLuc) throw badRequest('Hiệu lực không hợp lệ.');
  kiemQuyenDong(p, dongCho(ids));
  const { ngay, homNay } = ngayHieuLuc(hieuLuc);
  const conn = db();
  return tx(() => {
    const rows = dongCho(ids);
    moLaiDaDong(p, rows.map((r) => r.class_id));
    const g = new GhiDao(conn);
    const rid = rows.map((r) => r.id as number);
    const dk = `id IN (${inHang(rid.length)})`;
    g.sua('doi_phan_cong', dk, ...rid);
    doiMocViecTheoDoi(rid, ngay, g);
    if (homNay) {
      theoDoiMoi(g, ['teacher_assignments', 'sos_case_history', 'notifications'], () => {
        for (const classId of new Set(rows.map((r) => r.class_id as number))) {
          apDoiLop(p, classId, rows.filter((r) => r.class_id === classId), ngay, { g, via: phanCongGvDuoc(p, { classId }) ? 'quan_ly' : 'gvcn' });
        }
      });
      conn.prepare(`UPDATE doi_phan_cong SET trang_thai = 'da_ap', hieu_luc = ?, ap_luc = ?, xem_den = CASE WHEN nguoi_cu IS NULL OR nguoi_moi IS NULL OR nguoi_moi = nguoi_cu THEN NULL ELSE ? END, loi = NULL, thu_ngay = NULL
                     WHERE ${dk}`).run(ngay, nowIso(), xemDen(ngay), ...rid);
      thuTinNhanLop([...new Set(rows.map((r) => r.class_id as number))], g);
      g.boKhongDoi('sos_cases');
      g.boKhongDoi('teacher_assignments');
    } else {
      conn.prepare(`UPDATE doi_phan_cong SET hieu_luc = ?, loi = NULL, thu_ngay = NULL WHERE ${dk}`).run(ngay, ...rid);
    }
    dongBoTinSapNhan(rows.map((r) => r.class_id), p.userId);
    const xet = [...rid, ...(homNay ? capCanXet(rows.map((r) => ({ classId: r.class_id, khoa: r.khoa })), ngay) : [])];
    dongBoNhanTinDoi(xet, p.userId);   // LPB-0: việc BPXL đã xác nhận → tin "Cập nhật" hiệu lực mới
    dongBoTinThoi(rows.map((r) => r.class_id), p.userId, rows.map((r) => r.hieu_luc));
    dongBoAdminDoi(xet, p.userId);
    const dao = luuGhiDao(conn, { loai: 'phan_cong.doi_moc', bang: 'doi_phan_cong', id: rid[0], nguoi: p.userId, ghi: g });
    return { lo: rows[0].lo ?? null, dao };
  });
}

/** HUỶ LỊCH ĐỔI (chưa tới hạn): dòng → `huy`. Hoàn tác được (`dao`). */
export function huyCho(p: Principal, ids: unknown): { dao: number } {
  kiemQuyenDong(p, dongCho(ids));
  const conn = db();
  return tx(() => {
    const rows = dongCho(ids);
    moLaiDaDong(p, rows.map((r) => r.class_id));
    const rid = rows.map((r) => r.id as number);
    const dk = `id IN (${inHang(rid.length)})`;
    const g = new GhiDao(conn);
    g.sua('doi_phan_cong', dk, ...rid);
    conn.prepare(`UPDATE doi_phan_cong SET trang_thai = 'huy', huy_luc = ?, huy_boi = ?, ly_do_huy = 'Huỷ lịch đổi' WHERE ${dk}`).run(nowIso(), p.userId, ...rid);
    huyViecTheoDoi(rid, g);   // PR-B: huỷ cả việc bàn giao của lịch đó (góp ý đã viết giữ làm lịch sử)
    dongBoNhanTinDoi(rid, p.userId);   // LPB-0: việc BPXL mở hết cặp → tự đóng · đã xác nhận → tin "Cập nhật"
    dongBoTinSapNhan(rows.map((r) => r.class_id), p.userId);   // N539 ㉑: sau dòng trên
    dongBoTinDoiGv([...new Set(rows.map((r) => r.lo as number | null).filter((x): x is number => x != null))], p.userId, { g });
    dongBoTinThoi(rows.map((r) => r.class_id), p.userId, rows.map((r) => r.hieu_luc));
    dongBoAdminDoi(rid, p.userId);
    return { dao: luuGhiDao(conn, { loai: 'phan_cong.huy', bang: 'doi_phan_cong', id: rid[0], nguoi: p.userId, ghi: g }) };
  });
}

/** Tin BPXL đã đổi người / hạn sau thao tác không chặn Hoàn tác (`traHanNhanTin` lo riêng). */
const boNhanTin = (g: BanGhiDao): BanGhiDao => ({ ...g, du_lieu: JSON.stringify((JSON.parse(g.du_lieu) as { bang: string }[]).filter((m) => m.bang !== 'viec_nhan_tin')) });
/** Đợt 36b: Hoàn tác `g` vướng CHỈ vì lần lưu sau ở cùng lớp (đảo các lần đó trước thì được). Gọi khi đã vướng — không thêm câu đọc lúc bình thường. */
function vuongLuuSau(conn: any, g: BanGhiDao, lop: readonly number[]): boolean {
  const sau = conn.prepare(`SELECT * FROM ghi_dao WHERE bang = 'doi_phan_cong' AND loai = 'phan_cong.luu' AND id > ? AND dao_luc IS NULL
      AND doi_tuong_id IN (SELECT lo FROM doi_phan_cong WHERE class_id IN (${inHang(lop.length)}))`).all(g.id, ...lop) as BanGhiDao[];
  return sau.length > 0 && daoDuocLuot([...sau, g].map(boNhanTin));
}

/**
 * Đợt 36b: phân công sau khi đảo phải còn đúng ba luật lúc lưu (`kiemPhanCong`) — sai thì ném 409, cả giao dịch quay lại. Chỉ khi lớp có lần đổi SAU thao tác
 * này: không có thì Hoàn tác về đúng như trước khi lưu, lớp vốn sai luật từ trước vẫn phải trả về được.
 */
function kiemSauDao(conn: any, g: BanGhiDao, dong: readonly any[], lops: readonly number[]): void {
  const active = conn.prepare(`SELECT c.id, c.code, c.programme_code, ta.user_id, ta.skill, ta.is_core FROM teacher_assignments ta JOIN classes c ON c.id = ta.class_id
     WHERE ta.status = 'active' AND ta.class_id IN (${inHang(lops.length)})`).all(...lops) as any[];
  const progs = allProgrammes();
  for (const id of lops) {
    const cua = active.filter((r) => r.id === id), slots = cua.map(slotCua), prog = progs.get(cua[0]?.programme_code), ct = prog?.code ?? null, mon = prog?.skills ?? [...ENTRY_SKILLS];
    const sai = kiemPhanCong(ct, [...mon, ...slots.flatMap((s) => (s.skill ? [s.skill] : []))], slots)[0];   // môn cũ đang có dòng vẫn hợp lệ (như lúc lưu)
    if (!sai || !conn.prepare(`SELECT 1 FROM doi_phan_cong WHERE class_id = ? AND trang_thai = 'da_ap' AND ap_luc >= ? AND id NOT IN (${inHang(dong.length)}) LIMIT 1`)
      .get(id, g.luc, ...dong.map((d) => d.id))) continue;
    const o = oPhanCong(ct, mon).find((x) => x.khoa === sai.khoa)?.nhan ?? tenMonNgan(ct, sai.khoa);
    throw loi(409, 'Không hoàn tác được — {lop} · {o}: {lyDo}. Hoàn tác ô lưu sau trước.', { lop: cua[0].code, o, lyDo: { chu: sai.lyDo } });
  }
}

/**
 * HOÀN TÁC một lần lưu (`lo`) / Đổi mốc / Huỷ lịch đổi (`dao`): `daoLai` — mọi dòng còn y như sau thao tác, không thì 409 (không đảo nửa chừng).
 * Quyền như lưu trên MỌI lớp, mọi ô của bản ghi (theo dòng `doi_phan_cong` trong bản ghi).
 */
export function hoanTacLuu(p: Principal, o: { lo?: unknown; dao?: unknown }): void {
  const conn = db();
  tx(() => {
    const g: BanGhiDao | null = o.dao !== undefined && o.dao !== null
      ? (conn.prepare(`SELECT * FROM ghi_dao WHERE id = ? AND loai LIKE 'phan_cong.%'`).get(Number(o.dao)) as BanGhiDao | undefined) ?? null
      : timGhiDao(conn, 'phan_cong.luu', 'doi_phan_cong', Number(o.lo));
    if (!g) throw notFound('Không còn bản ghi để hoàn tác.');
    const muc = JSON.parse(g.du_lieu) as { k: string; bang: string; truoc: any[]; sau: any[] }[];
    const dong = muc.filter((m) => m.bang === 'doi_phan_cong').flatMap((m) => (m.k === 'tao' ? m.sau : m.truoc)).filter((d) => d.class_id);
    if (!dong.length) throw notFound('Không còn bản ghi để hoàn tác.');
    kiemQuyenDong(p, dong);
    /* Ô của bản ghi đã có lần đổi MỚI HƠN (lịch chờ hoặc đã áp, lưu sau thao tác này) → đảo sẽ thành hai lịch một ô / lịch lỗi thời — chặn. */
    const oDong = [...new Map(dong.map((d) => [`${d.class_id}|${d.khoa}`, d])).values()];
    if (conn.prepare(`SELECT 1 FROM doi_phan_cong WHERE trang_thai IN ('cho', 'da_ap') AND id > ? AND (${oDong.map(() => '(class_id = ? AND khoa = ?)').join(' OR ')}) LIMIT 1`)
      .get(Math.max(...dong.map((d) => d.id as number)), ...oDong.flatMap((d) => [d.class_id, d.khoa]))) {
      throw conflict('Không hoàn tác được: ô này đã có lần đổi mới hơn — sửa trực tiếp ở bảng phân công.');
    }
    /* PR-B: việc / cột bàn giao vừa tạo đã có góp ý, hoặc việc vừa tạo đã có cột của lần lưu sau → không đảo (không xoá chữ người khác vừa viết). */
    const taoCua = (bang: string) => muc.filter((m) => m.bang === bang && m.k === 'tao').flatMap((m) => m.truoc.map((d) => Number(d.__r)));
    if (!hoanTacViecDuoc(taoCua('ban_giao_gv'), taoCua('ban_giao_gv_mon'), g.luc)) {
      throw conflict('Không hoàn tác được: GV cũ đã viết góp ý bàn giao. Đổi lại ở bảng phân công, góp ý vẫn được giữ.');
    }
    conn.pragma('defer_foreign_keys = ON');   // A → B → C: cột bàn giao trỏ lần đổi này được trả về sau khi xoá lần đổi; khoá ngoại kiểm lúc chốt
    traHanNhanTin(g);
    const lops = [...new Set(dong.map((d) => d.class_id as number))];
    try {
      daoLai(conn, boNhanTin(g), p.userId);
    } catch (e) {
      if (e instanceof HttpError && e.status === 409 && !g.dao_luc && vuongLuuSau(conn, g, lops)) throw conflict('Không hoàn tác được: lớp này có ô lưu sau. Hoàn tác ô lưu sau trước.');
      throw e;
    }
    if (muc.some((m) => m.bang === 'teacher_assignments')) {
      kiemSauDao(conn, g, dong, lops);
      for (const l of lops) ghiSoTheoLop(l);   // sổ nghĩa vụ ghi lại theo phân công vừa trả về (một lô trước COMMIT)
    }
    moLaiDaDong(p, lops);   // sau khi đảo được: vướng thì báo vướng ngay, không hỏi trước
    /* 32f: chỉ ô mà lần đảo này để trống (ô được trả về GV cũ thì lớp vẫn có người, khỏi đọc). */
    const pcMuc = muc.filter((m) => m.bang === 'teacher_assignments'), oCua = (r: any) => `${r.class_id}|${r.skill}|${r.is_core}`;
    const oTraVe = new Set(pcMuc.filter((m) => m.k === 'sua').flatMap((m) => m.truoc).map(oCua));
    traVeGiu(pcMuc.filter((m) => m.k === 'tao').flatMap((m) => m.sau).filter((r) => !oTraVe.has(oCua(r))).map((r) => ({ classId: r.class_id, userId: r.user_id })));
    if (dong.some((d) => d.trang_thai === 'cho')) dongBoTinSapNhan(dong.map((d) => d.class_id), p.userId);
    /* Lúc bắt đầu thao tác đang đảo — việc tự đóng từ lúc đó mới mở lại. */
    const tu = muc.filter((m) => m.bang === 'doi_phan_cong').flatMap((m) => m.sau).map((d) => (d.huy_luc ?? d.ap_luc ?? d.tao_luc) as string | undefined).filter((x): x is string => !!x).sort()[0] ?? g.luc;
    const xet = [...dong.map((d) => d.id as number), ...capCanXet(oDong.map((d) => ({ classId: d.class_id, khoa: d.khoa })), demoToday(), { hoanTac: tu })];
    const nt = dongBoNhanTinDoi(xet, p.userId, { hoanTac: true });   // LPB-0: cặp vừa gỡ / trả về — việc BPXL Đổi GV theo (mở lại / tự đóng / tin Cập nhật)
    dongBoTinDoiGv([...new Set([...dong.map((d) => d.lo as number | null), ...loCua(nt.dong)].filter((x): x is number => x != null))], p.userId);
    dongBoTinThoi(dong.map((d) => d.class_id), p.userId, muc.filter((m) => m.bang === 'doi_phan_cong').flatMap((m) => [...m.truoc, ...m.sau]).flatMap((d) => (d.hieu_luc ? [d.hieu_luc as string] : [])));
    dongBoAdminDoi(xet, p.userId, true);
    /* GV-1 (rà PTA E): người theo dõi `gvcn` không nằm trong bản ghi đảo (không chặn Hoàn tác) — tính lại theo GVCN sau khi đảo. */
    xetDongTinGom({ lop: lops });
    theoGvcnCacLop(lops);   // một lượt cho cả lô (2 câu)
    xetLaiHen(p.userId, { lop: lops });
    writeAudit({ actorUserId: p.userId, action: 'class.assign.hoan_tac', entityType: 'class', entityId: dong[0].class_id,
      after: { loai: g.loai, ghiDao: g.id, lop: lops } });
  });
}

/* ================= A6 · góc Phân công GV (đọc theo chi nhánh) · xem trước hộp Lưu ================= */

/** Thấy góc: QL / Quản trị / Admin chi nhánh (`phanCongGvDuoc` — cũng là quyền sửa, N461) + CX (chỉ xem). GV, TVV không. */
export function quyenPhanCongGv(p: Principal, branchId: number): { xem: boolean; sua: boolean } {
  const sua = phanCongGvDuoc(p, { branchId });
  return { xem: sua || p.grants.some((g) => g.roleKey === 'cx' && (g.branchId === null || g.branchId === branchId)), sua };
}

/** Chi nhánh người xem mở được góc (grant toàn hệ thống → mọi chi nhánh). */
function chiNhanhXem(p: Principal): number[] {
  const gr = p.grants.filter((g) => g.roleKey === 'cx' || g.roleKey === 'office_admin' || (g.roleKey !== 'teacher' && g.permissions.has(PERMISSIONS.CLASS_ASSIGN)));
  if (gr.some((g) => g.branchId === null)) return (db().prepare('SELECT id FROM branches ORDER BY id').all() as any[]).map((r) => r.id as number);
  return [...new Set(gr.map((g) => g.branchId as number))];
}

/**
 * GÓC PHÂN CÔNG GV (`GET /hoc-vien-lop/phan-cong?branchId=`) — tải MỘT lần theo chi nhánh, số câu CỐ ĐỊNH (không theo số lớp): lớp active ·
 * phân công đang chạy · lịch đổi chờ · tiến độ + số HV (`classProgressMany`) · ứng viên chi nhánh · người giữ ô không còn là ứng viên.
 * `gv` = ứng viên ∪ người giữ ô (không ai khác — không lộ GV chi nhánh khác). Web đếm hai bảng tổng hợp bằng `demPhanCong(lop)`.
 */
export function trangPhanCongGv(p: Principal, branchId: number | null): TrangPhanCongGv {
  const homNay = demoToday();
  let cn = branchId;
  if (cn === null) {
    const ds = chiNhanhXem(p);
    if (!ds.length) throw forbidden('Phân công GV dành cho Head và Admin.');
    if (ds.length > 1) return { chiNhanh: null, canChonChiNhanh: true, sua: false, homNay, lop: [], gv: [] };
    cn = ds[0];
  }
  const q = quyenPhanCongGv(p, cn);
  if (!q.xem) throw forbidden('Phân công GV dành cho Head và Admin.');
  quetDoiDenHan(homNay);
  const conn = db();
  const b = conn.prepare('SELECT id, code FROM branches WHERE id = ?').get(cn) as any;
  if (!b) throw notFound('Không tìm thấy chi nhánh');
  const LOP = `SELECT id FROM classes WHERE branch_id = ? AND status = 'active'`;
  const lopRows = conn.prepare(`SELECT id, code, programme_code, is_fast_track, route FROM classes WHERE branch_id = ? AND status = 'active' ORDER BY code`).all(cn) as any[];
  const theoLop = <T>(rows: any[], f: (r: any) => T) => {
    const m = new Map<number, T[]>(lopRows.map((l) => [l.id as number, []]));
    for (const r of rows) m.get(r.class_id)?.push(f(r));
    return m;
  };
  const ta = theoLop(conn.prepare(`SELECT id, class_id, user_id, skill, is_core FROM teacher_assignments WHERE status = 'active' AND class_id IN (${LOP})`).all(cn) as any[], (r) => r);
  /* Hộp Chờ đổi: việc bàn giao đang mở của dòng chờ (cột `ban_giao_gv_mon.doi_id`) — gộp vào câu lịch chờ; tiến độ a/b em chỉ đọc khi có việc. */
  const choRows = conn.prepare(
    `SELECT d.id, d.class_id, d.khoa, d.nguoi_cu, d.nguoi_moi, d.hieu_luc, d.loi,
            (SELECT m.ban_giao_id FROM ban_giao_gv_mon m JOIN ban_giao_gv b ON b.id = m.ban_giao_id
              WHERE m.doi_id = d.id AND m.trang_thai = 'mo' AND b.trang_thai = 'mo' ORDER BY m.ban_giao_id DESC LIMIT 1) AS bg
       FROM doi_phan_cong d WHERE d.trang_thai = 'cho' AND d.class_id IN (${LOP}) ORDER BY d.id`,
  ).all(cn) as any[];
  const bgIds = [...new Set(choRows.map((r) => r.bg as number | null).filter((x): x is number => x != null))];
  const bg = new Map(bgIds.length ? viecBanGiaoGv(null, null, bgIds).map((v) => [v.id, v] as const) : []);
  const cho = theoLop(choRows, (r): DoiChoPc => {
    const v = r.bg != null ? bg.get(r.bg) : undefined;
    return { id: r.id, khoa: r.khoa, nguoiCu: r.nguoi_cu, nguoiMoi: r.nguoi_moi, hieuLuc: r.hieu_luc, loi: r.loi,
      banGiao: v ? { id: v.id, du: v.du, tong: v.tong, han: v.han } : null };
  });
  const tienDo = classProgressMany(lopRows.map((l) => l.id as number));
  const ungVien = teacherCandidatesBranch(cn);
  const laUngVien = new Set(ungVien.map((u) => u.id as number));
  const giu = phanLoaiNguoi([...new Set([...ta.values()].flat().map((r) => r.user_id as number))].filter((id) => !laUngVien.has(id)));
  const lop: LopPc[] = lopRows.map((l) => {
    const prog = programmeByCode(l.programme_code);
    const td = tienDo.get(l.id);
    const ft = l.is_fast_track === 1;
    const dong = ta.get(l.id)!;
    return {
      id: l.id, code: l.code, ct: prog?.code ?? null, ft, route: l.route ?? null, soHv: td?.activeStudents ?? 0,
      tuan: !ft && td?.currentWeek && td.totalWeeks ? { n: td.currentWeek, tong: td.totalWeeks } : null,
      kyNang: prog?.skills ? [...prog.skills] : [...ENTRY_SKILLS], slots: dong.map(slotCua), phienBan: phienBanPhanCong(dong, cho.get(l.id)!), cho: cho.get(l.id)!,
    };
  });
  const gv: GvPc[] = [
    ...ungVien.map((u) => ({ id: u.id as number, ten: u.full_name as string, kyNang: String(u.skills ?? '').split(',').filter(Boolean), nghi: null })),
    ...[...giu].map(([id, v]) => ({ id, ten: v.ten, kyNang: v.kyNang, nghi: v.loai })),
  ].sort((a, b) => soTenViet(a.ten, b.ten));
  return { chiNhanh: { id: b.id, code: b.code }, canChonChiNhanh: false, sua: q.sua, homNay, lop, gv };
}

/**
 * XEM TRƯỚC HỘP LƯU (`POST /phan-cong/xem-truoc`, không ghi): mỗi cặp có người giao + người nhận — số Case / PA sẽ chuyển (`chonViecChuyen`, cùng hàm
 * lúc áp), ai viết bàn giao (`nguoiVietBanGiao`, GVCN của bức tranh hiện tại), số em. Quyền như lưu.
 */
export function xemTruocLuu(p: Principal, body: { lop?: unknown }): XemTruocLuu {
  const { vao, ids, cls, progCua } = docLopVao(body);
  const hienTai = docHienTai(ids);
  const tienDo = classProgressMany(ids);
  const xepNho = new Map<number, DuocXep>();
  /* #8 (G4-15): cột việc bàn giao còn mở của các lớp — MỘT câu; cùng điều kiện "B vừa nhận lớp" của `dongBoViecBanGiao`. */
  const cotMo = db().prepare(
    `SELECT b.class_id, m.mon, m.nguoi_moi, b.nguoi_cu FROM ban_giao_gv_mon m JOIN ban_giao_gv b ON b.id = m.ban_giao_id
      WHERE b.class_id IN (${inHang(ids.length)}) AND b.trang_thai = 'mo' AND m.trang_thai = 'mo'`,
  ).all(...ids) as any[];
  const homNay = demoToday();
  const nham = vuaNhanHomNay(ids, homNay);
  const lop = vao.map((l) => {
    const classId = Number(l.classId);
    const c = cls.get(classId);
    const full = phanCongGvDuoc(p, { classId });
    if (!full) require_(p, PERMISSIONS.CLASS_ASSIGN_SUBJECT, { classId, branchId: c.branch_id }, 'Chỉ Head, Admin hoặc GVCN của lớp mới phân công giáo viên.');
    const prog = progCua(classId);
    const ct = prog?.code ?? null;
    const kyNang: string[] = prog?.skills ?? [...ENTRY_SKILLS];
    const cu = hienTai.active.get(classId)!.map(slotCua);
    const doi = doiTheoO(ct, kyNang, cu, moRongPhanCong(ct, kyNang, docSlots(l.slots)));
    if (!full && doi.some((d) => d.khoa === 'gvcn')) throw forbidden('GVCN chỉ đổi được GV bộ môn. Đổi GVCN thì nhờ Head chi nhánh.', { classId });
    const sau = moRongPhanCong(ct, kyNang, apDoi(cu, doi, kyNang));
    const conDay = (u: number) => new Set(sau.filter((s) => s.userId === u && !s.isCore && s.skill).map((s) => s.skill!));
    return { classId, c, ct, doi, cu, sau, chon: chonViecChuyen(classId, ct, doi, conDay, sau.find((s) => s.isCore)?.userId ?? null) };
  });
  const caseVe = caseThieuSeVe(new Map(lop.map((l) => [l.classId, l.sau])));   // Đợt 25b b10: Case chưa có người về ai, như lúc lưu
  /* Đợt 13 (N367): BPXL nhận việc của từng lớp — chọn như `sinhNhanTinDoiGv`, tên đọc một câu. */
  const coCap = lop.filter((l) => l.doi.some(laCapBanGiao));
  const moNt = viecDoiGvMo(coCap.map((l) => l.classId));   // Đợt 25b b2: lớp còn việc Đổi GV mở → người đang giữ việc đó
  const chonNt = boChonNhanTin(cvxlCacLop(coCap.filter((l) => !moNt.has(l.classId)).map((l) => l.classId)));
  const nhanTin = new Map(coCap.map((l) => [l.classId, moNt.has(l.classId) ? moNt.get(l.classId)!.giu : chonNt(l.classId, l.c.branch_id)]));
  /* N569: Admin nhận việc của từng lớp, chọn như `dongBoAdminDoi`; lớp còn việc Đổi GV mở thì người đang giữ, đã xong thì không việc mới. */
  const giuAd = moNt.size ? new Map((db().prepare(`SELECT v.tuyen_khoa AS k, t.assignee_user_id AS u, t.progress FROM tasks v JOIN tasks t ON t.parent_task_id = v.id AND t.title LIKE '${DAU_ADMIN}%' AND t.progress != 'stopped' WHERE v.tuyen_loai = 'doi_gv' AND v.tuyen_khoa IN (SELECT value FROM json_each(?))`)
    .all(JSON.stringify([...moNt.values()].map((v) => v.id))) as { k: number; u: number | null; progress: string }[]).map((r) => [r.k, r.progress === 'done' ? null : r.u])) : new Map<number, number | null>();
  const adminCn = new Map<number, number>(), admin = new Map(coCap.map((l) => {
    const k = moNt.get(l.classId)?.id ?? 0, cn = l.c.branch_id as number, gvcn = l.cu.find((s) => s.isCore)?.userId;
    if (giuAd.has(k)) return [l.classId, giuAd.get(k) ?? null] as const;
    const u = adminNhan(cn, { tru: [p.userId, nhanTin.get(l.classId), gvcn, ...l.doi.filter(laCapBanGiao).map((d) => d.nguoiCu)], giu: [adminCn.get(cn)] });
    if (u) adminCn.set(cn, u);
    return [l.classId, u] as const;
  }));
  const head = new Map([...new Set(coCap.map((l) => l.c.branch_id as number))].map((cn) => [cn, headCua(cn)]));
  const tenNt = new Map((db().prepare(`SELECT id, full_name FROM users WHERE id IN (SELECT value FROM json_each(?))`).all(JSON.stringify([...nhanTin.values(), ...head.values(), ...admin.values()])) as any[]).map((u) => [u.id as number, u.full_name as string]));
  return {
    lop: lop.map(({ classId, c, ct, doi, cu, sau, chon }) => {
      const gvcn = cu.find((s) => s.isCore)?.userId ?? null;
      const cap = doi.filter(laCapBanGiao);
      const nhanO = (k: string) => (k === 'gvcn' ? 'GVCN' : tenMonNgan(ct, k)), gvcnSau = sau.find((s) => s.isCore)?.userId, paGvcn = chon.get(GVCN_LOP)?.paIds.length ?? 0;
      const xep = duocXepCua(xepNho, c.branch_id, [...cap.map((d) => d.nguoiCu!), ...(gvcn !== null ? [gvcn] : [])]);
      return {
        classId, code: c.code, soEm: tienDo.get(classId)?.activeStudents ?? 0, bpxl: tenNt.get(nhanTin.get(classId) ?? 0) ?? null, admin: tenNt.get(admin.get(classId) ?? 0) ?? null, head: tenNt.get(head.get(c.branch_id) ?? 0) ?? null,
        doiKhac: doi.filter((d) => !laCapBanGiao(d)).map((d) => ({ ...d, nhan: nhanO(d.khoa), soGiu: chon.get(d.khoa)?.giu?.filter((x) => x.nguoiMoi === null && x.u === d.nguoiCu).length ?? 0 })),
        nhanThem: [...new Set(doi.flatMap((d) => (d.nguoiMoi !== null ? [d.nguoiMoi] : [])))]
          .map((u) => {
            const cho = doi.filter((d) => d.nguoiMoi === u && !laCapBanGiao(d)).map((d) => soSang(chon.get(d.khoa)?.giu)), ve = caseVe.get(classId)?.get(u);   // 43b: Case đang chờ ô trống này có GV
            return { nguoi: u, soCase: cho.reduce((n, x) => n + x.soCase, ve?.soCase ?? 0), soPa: cho.reduce((n, x) => n + x.soPa, (ve?.soPa ?? 0) + (u === gvcnSau ? paGvcn : 0)) };
          }).filter((x) => x.soCase || x.soPa),
        cap: cap.map((d) => {
          const v = chon.get(d.khoa);
          const s = soSang(v?.giu);
          return {
            ...d, nhan: nhanO(d.khoa),
            soCase: s.soCase, soPa: s.soPa + (v?.paIds.length ?? 0),
            nguoiViet: nguoiVietBanGiao({ cuNghi: xep.get(d.nguoiCu!) === 'nghi', nguoiCu: d.nguoiCu!, gvcn, gvcnNghi: gvcn !== null && xep.get(gvcn) === 'nghi' }),
            cotMo: ((c) => (c ? { nguoiCuViec: c.nguoi_cu as number, veLai: c.nguoi_cu === d.nguoiMoi } : null))(
              cotMo.find((c) => c.class_id === classId && c.mon === d.khoa && c.nguoi_moi === d.nguoiCu)),
            suaNham: nham.has(`${classId}|${d.khoa}|${d.nguoiCu}`),
          };
        }),
      };
    }),
  };
}
