import { DS_JSON, THAM_SO_TOI_DA, chenNhieuDong, db, docNho, docTruoc, theoLo, theoLoJson, tx } from '../db.ts';
import { CHO_BAN_GIAO_SQL, datLaiHanKhiChuyenLop, giuVaTha, goChuongNhanCu } from '../cases/hanChuyenLop.ts';
import { LUOT_LO_TRINH_CUOI_SQL } from '../students/tamDung.ts';
import { O_TRONG, chuPhanTram, gioVnHm, ketLuanKyVong, DA_HUY_THAT_SQL, nhanDot, tenMonNgan, type DiemHv, cauHinh, viecKhiChot, CASE_OUTCOME_LABEL, nguongMiniTest, PERMISSIONS, tuanMuonNhatMt0, laLanGhiCuoi, caseDedupKey, categoryOf, chuHopKetLuan, coBaoPhKhiChot, boTroKhiChot, duongHoSoHocVien, tuanLich, chuMonTruot, goiYCuoiKhoa, kyHieuLop, kyNangLopDich, lichBoTro, ngay, tenMon, hanKyGhiKetQua, type BoTroMienPhi, type GoiYCuoiKhoa, type RegularSkill, MON_GOP, boMonTheoLuot, daGhiLuot } from '../../../shared/domain/index.ts';
import { addDays, badRequest, canXacNhan, forbidden, isIsoDate, notFound, nowIso, loi } from '../util.ts';
import { can, isCoreTeacherOf, laAdminCua, type Principal } from '../permissions.ts';
import { demoToday } from '../demoConfig.ts';

/** Rà #2542: HV của Case `sc` — mọi câu theo mã nhóm Mini Test lọc thêm HV (mã nhóm `mt:{bài}` vốn một HV; lọc cho chắc). */
/** N131 (PTA chốt): việc Mini Test (= lần ghi cuối Kết quả PA) có từ NGÀY BUỔI CUỐI — MỘT điều kiện cho Công việc (`mywork`), hồ sơ HV / bảng lớp (`emConMiniTest`); tham số = hôm nay. */
export const MINI_TEST_TOI_LUOT_SQL = (m = 'm') => `${m}.ngay_du_kien <= ?`;

/** % Mini Test để HIỆN — cắt xuống 0,1 (cùng `chuPtMiniTest` ở web): không làm tròn lên qua ngưỡng. */
const chuPtMt = (r: number) => `${String(Math.floor(r * 1000 + 1e-9) / 10).replace('.', ',')}\u00a0%`;

/** N131 PR-2: Mini Test CÒN CHỜ = chưa có tỉ lệ VÀ không ghi "Không làm" — mọi nơi sinh việc / đếm treo dùng chung. */
export const MINI_TEST_CHO_SQL = (m = 'm') => `${m}.ty_le IS NULL AND ${m}.khong_lam IS NULL`;

/**
 * N131 / N128 ③ (PTA chốt): PA Bổ trợ miễn phí kết thúc sớm (vắng không xếp bù, Head kết thúc) → "Không làm Mini Test" + lý do. Mini Test thôi chờ (việc biến mất),
 * Case để mở (như Mini Test dưới ngưỡng — Head quyết; N206 Q1 bỏ thẻ Báo Head). Chạy TRONG tx của `updateResult`.
 */
export function khongLamMiniTestTrongTx(conn: any, p: Principal, mt: any, lyDo: string, ngay: string): void {
  conn.prepare('UPDATE mini_test SET khong_lam = ?, ngay_lam = ?, ghi_boi = ?, ghi_luc = ? WHERE id = ?').run(lyDo, ngay, p.userId, nowIso(), mt.id);
  /* N206 Q1: bỏ thẻ Báo Head (Case để mở — Head xem ở Tổng quan). */
  writeAudit({ actorUserId: p.userId, action: 'cuoi_khoa.mini_test', entityType: 'student', entityId: mt.student_id, entityLabel: 'Không làm Mini Test', after: { miniTestId: mt.id, khongLam: lyDo } });
}

export const HV_CUA_CASE = (sc = 'sc') => `COALESCE(${sc}.student_id, (SELECT a.student_id FROM assessment_attempts a WHERE a.id = ${sc}.attempt_id))`;
import { COT_LOAI, cotLoai, DAT_LOAI, writeAudit } from '../platform/audit.ts';
import { HOAN_TAC_PHUT, chayCoChup, daoLai, luuGhiDao, type BanGhiDao, type DongChup } from '../platform/ghiDao.ts';
import { dongBoViecTvvLuot } from '../yThuc/baoPhTvv.ts';
import { mondayOf } from '../platform/week.ts';
import { addMilestone } from '../cases/sos.ts';
import { dongBoTrangThaiCaseLo } from '../cases/sosState.ts';
import { BO_CON_MO_SQL, chuyenCaseSangLoTrinh, dongCaseHeThongLo, dongMiniTest, giuBoFinalSangFt } from '../cases/systemClose.ts';
import { suggestCaseOwner } from '../cases/owner.ts';
import { chenPa, type DongPa } from '../cases/taoPa.ts';
import { CASE_GIU_MINI_TEST, NGUOI_DAY_NHOM, PA_GIU_MINI_TEST, nguoiGiuKetQua } from '../cases/giuKetQua.ts';
import { phanCongDangHieuLuc } from '../worklist/scoreDebt.ts';
import { nho, nhoTheoId } from '../platform/nguCanhRequest.ts';
import { chotYeuCau } from '../duyet/yeuCau.ts';
import { tuanFinalCacLop } from '../classes/schedule.ts';
import { allProgrammes, evaluateRegular, kemTenBai, maCtCuaLuot, nguongDatLop, tenBaiLop, tenBaiTu } from './regular.ts';
import { tuanFinalCuaKhoa } from '../fasttrack/mt0.ts';
import { KHONG_DAT_KHI_DAT, emDaSangFt, huyCaseKyVongKhongCon, khoaKetLuan, kiemDongKyVong, viecPhKetLuanFt, luuYGiuCaseKyVong, mt0TheoLop, taoCaseKyVong, type DongCaseKyVong } from './kyVong.ts';

/**
 * CUỐI KHOÁ LỚP THƯỜNG — MỘT CỬA phía máy chủ (T47, T49, §6.3). Luật thuần ở `shared/domain/cuoiKhoa.ts`; file này chỉ đọc dữ liệu
 * THEO LÔ và đưa vào luật đó, để lưới, hồ sơ HV, Hành trình, Excel, việc, màn Chuyển lớp (PR-CT) cùng ra MỘT con số % và MỘT hướng gợi ý.
 */

export type TyLeLuot = {
  /** Σ điểm / Σ tổng, CHƯA làm tròn; `null` khi chưa đủ môn. */
  tyLe: number | null; du: boolean; scored: number; required: number;
  ct: string | null; monTruot: string[]; kind: string;
  /** OV-6b1: ngưỡng đạt của lớp của lượt — dải / gợi ý Cuối khoá đọc cùng ngưỡng. */
  nguong: number;
  /** QTV2-BAND: ngày nhập điểm Final đầu (chọn bản Ngưỡng lớp thường). */
  mocNguong: string | null;
  /** % từng môn (chưa làm tròn; null = chưa có điểm) — hộp Kết luận khoá ở hồ sơ HV. */
  /* MOCKUP-1111 màn 3 (chủ SP 11/11): ô môn ghi số câu đúng / tổng câu — cùng câu SQL đã đọc (`raw_score`, `raw_total`), 0 câu thêm. */
  mon: { skill: string; ratio: number | null; dung: number | null; tong: number | null }[];
};

/** % tổng của nhiều lượt lớp thường — 2 câu cho cả lô (lượt + điểm), mỗi lượt qua `evaluateRegular`. Lượt không phải lớp thường → không có trong kết quả. */
const GOP = Object.keys(MON_GOP);
const GOP_PH = GOP.map(() => '?').join(',');

const TY_LE_CHO = 'ty-le-cho';
/** TL-VIEC: hẹn lượt cần tỷ lệ — gộp vào `tyLeTongLo` kế tiếp trong request (như `laMtMoiNhatCuaEm`), Công việc (Trao đổi với PH + Xét lại) đọc một lần. */
export function henTyLe(attemptIds: readonly number[]): void {
  const cho = nho(TY_LE_CHO, () => new Set<number>());
  for (const id of attemptIds) cho.add(id);
}

export function tyLeTongLo(attemptIds: readonly number[]): Map<number, TyLeLuot> {
  const out = new Map<number, TyLeLuot>();
  if (!attemptIds.length) return out;
  const cho = nho(TY_LE_CHO, () => new Set<number>());
  const hoi = cho.size ? [...new Set([...attemptIds, ...cho])] : attemptIds;
  cho.clear();
  const m = nhoTheoId('ty-le:', [...hoi], (ids) => new Map([...tinhTyLeTongLo(ids)].map(([id, t]) => [id, [{ t }]])));
  for (const id of attemptIds) { const t = m.get(id)?.[0].t; if (t) out.set(id, t); }
  return out;
}

const docDiemTyLeLo = (json: string): any[] => { const ph = DS_JSON; return db().prepare(`SELECT attempt_id AS attempt_id, skill AS skill, raw_score AS raw_score, raw_total AS raw_total, no_show_cu AS no_show_cu, 0 AS la_lich FROM assessment_scores WHERE attempt_id IN (${ph})
        UNION ALL SELECT attempt_id, skill, NULL, NULL, NULL, IIF(${DA_HUY_THAT_SQL('attempt_skills')}, 2, 1) FROM attempt_skills WHERE attempt_id IN (${ph}) AND (skill IN (${GOP_PH}) OR ${DA_HUY_THAT_SQL('attempt_skills')})`).all(json, json, ...GOP) as any[]; };
function tinhTyLeTongLo(attemptIds: readonly number[]): Map<number, TyLeLuot> {
  const out = new Map<number, TyLeLuot>();
  const conn = db();
  const luot = new Map<number, { kind: string; ct: string | null; nguong: number | null; tao: string | null; boMon: string | null }>();
  const diem = new Map<number, any[]>();
  const lichGop = new Map<number, any[]>();
  theoLoJson([...new Set(attemptIds)], (json) => {   // S5: một tham số JSON
    const ph = DS_JSON;
    for (const r of conn.prepare(
      `SELECT a.id, a.kind, a.class_id, a.created_at, a.bo_mon, c.programme_code, c.nguong_dat, cy.programme_code AS ct_lo_trinh FROM assessment_attempts a LEFT JOIN classes c ON c.id = a.class_id
         LEFT JOIN learning_cycles cy ON cy.id = a.cycle_id AND a.class_id IS NULL   -- LECH-KHONG-LOP (maCtCuaLuot): chỉ lượt không lớp đọc lộ trình
        WHERE a.id IN (${ph})`,
    ).all(json) as any[]) {
      const ct = maCtCuaLuot(r.class_id, r.programme_code, r.ct_lo_trinh);
      luot.set(r.id, { kind: r.kind, ct, nguong: r.class_id ? r.nguong_dat ?? null : nguongDatLop(null, ct), tao: r.created_at ?? null, boMon: r.bo_mon ?? null });
    }
    /* P13: cùng câu đọc dòng lịch MÔN GỘP cũ (`la_lich` = 1) — bộ môn theo lượt (`daGhiLuot`), vẫn 2 câu cho cả lô. */
    for (const r of docDiemTyLeLo(json)) {
      /* LG-9b: cùng câu lấy thêm dòng lịch môn ĐÃ HUỶ (`la_lich` = 2) — kết quả tính trên môn còn lại (chỉ mục theo lượt: không thêm dòng đọc). */
      const m = r.la_lich ? lichGop : diem;
      if (!m.has(r.attempt_id)) m.set(r.attempt_id, []);
      m.get(r.attempt_id)!.push(r.la_lich ? { ...r, sit_status: r.la_lich === 2 ? 'cancelled' : null } : r);
    }
  });
  const chuongTrinh = allProgrammes();
  for (const [id, l] of luot) {
    const prog = l.ct ? chuongTrinh.get(l.ct) : null;
    if (!prog || prog.scoringMode !== 'ratio') continue;
    const kq = evaluateRegular(boMonTheoLuot(prog.skills, daGhiLuot(lichGop.get(id), diem.get(id)), l.boMon), diem.get(id) ?? [], prog.code, l.nguong ?? undefined, l.tao, lichGop.get(id));   // P13: bộ môn theo lượt   // OV-6b1: ngưỡng lớp đọc cùng câu
    out.set(id, {
      tyLe: kq.tyLeTong, du: kq.complete, nguong: kq.passThreshold, mocNguong: kq.mocNguong, scored: kq.scored, required: kq.required, ct: prog.code, kind: l.kind,
      monTruot: kq.skills.filter((s) => s.outcome === 'fail').map((s) => s.skill),
      mon: kq.skills.map((s) => ({ skill: s.skill, ratio: s.ratio, dung: s.score, tong: s.total })),
    });
  }
  return out;
}

/** Tuần Final của LỚP — chọn luật bổ trợ khi lên FT (N335). */
const tuanFinalCuaLop = (classId: number): string | null => tuanFinalCacLop([classId]).get(classId) ?? null;
const goiYCuaLuot = (t: TyLeLuot, tuanFinalLop: string | null) =>
  goiYCuoiKhoa({ ct: t.ct, tyLe: t.tyLe, monTruot: t.monTruot, nguong: t.nguong, moc: t.mocNguong, tuanFinalLop, mon: t.mon });

/**
 * PR-S5F-a (T58): chữ kết quả Cuối khoá — `Cuối khoá 66% (L 70 · R 58 · G+V 66 · P 62)` — của nhiều em ở MỘT lớp thường, KỂ CẢ em đã chuyển đi
 * (phiếu bàn giao đọc sau khi chuyển, thẻ kết quả ở hồ sơ). Cùng hàm chữ với hộp Kết luận khoá. Em chưa có bài Cuối khoá → không có trong kết quả.
 */
export function chuCuoiKhoaLo(classId: number, sids: readonly number[],
  /** GD-20b (chủ SP duyệt #1745): điểm có cấu trúc của cùng lượt Final (cột Kết quả bảng bàn giao) — từ dữ liệu vừa đọc, 0 câu thêm. */
  giuDiem?: Map<number, DiemHv>): Map<number, string> {
  const out = new Map<number, string>();
  const luot = new Map<number, number>();
  theoLo([...new Set(sids)], (lo, ph) => {
    for (const r of db().prepare(
      `SELECT a.id, a.student_id FROM assessment_attempts a WHERE a.class_id = ? AND a.kind = 'final' AND a.status != 'cancelled' AND a.student_id IN (${ph})
          AND ${LUOT_LO_TRINH_CUOI_SQL('a')} ORDER BY a.id`,   // lỗi chủ SP 28/10: Cuối khoá của lộ trình hiện tại
    ).all(classId, ...lo) as any[]) luot.set(r.student_id, r.id);
  });
  const t = tyLeTongLo([...luot.values()]), ten = kemTenBai(classId, 'final', null);
  for (const [sid, id] of luot) {
    const x = t.get(id);
    if (!x) continue;
    const h = chuHopKetLuan({
      ct: x.ct, tyLe: x.tyLe, scored: x.scored, required: x.required, mon: x.mon,
      goiY: goiYCuoiKhoa({ ct: x.ct, tyLe: x.tyLe, monTruot: x.monTruot, nguong: x.nguong, moc: x.mocNguong }), quyetDinh: null, ketLuanFt: null, ...ten,
    });
    out.set(sid, h.phu ? `${h.chinh} (${h.phu})` : h.chinh);
    giuDiem?.set(sid, {
      luot: tenBaiLop(classId, 'final', null) ?? nhanDot('final', null), tuan: null, tam: false, donVi: '%',
      overall: x.tyLe === null ? null : Math.round(x.tyLe * 100),
      soVoi: { nhan: 'ngưỡng', v: Math.round(x.nguong * 100) },
      kn: x.mon.map((m) => ({ k: tenMonNgan(x.ct, m.skill), v: m.ratio === null ? null : Math.round(m.ratio * 100), dat: m.ratio === null ? null : !x.monTruot.includes(m.skill) })),
    });
  }
  return out;
}

export type EmCuoiKhoa = {
  /** Đợt 50b: tên riêng của bài cuối. */ tenBai?: string;
  attemptId: number | null; tyLe: number | null; scored: number; required: number; monTruot: string[];
  /** SV-LOP (R3a): bài Final đủ điểm mọi môn + ngưỡng đạt của lớp — `danhGiaDauRa`. */
  du: boolean; nguong: number | null; /** N590: bản "Học lại dưới" của lượt (màu điểm). */ mocNguong?: string | null;
  mon: { skill: string; ratio: number | null }[];
  goiY: GoiYCuoiKhoa | null;
  /** Quản lý đã quyết khi thi hành chuyển lớp (`lo_trinh_tiep_theo.quyet_*`); `huong` = hướng đã ghi ở dòng đó. */
  quyetDinh: { huong: string; boiId: number; boi: string | null; luc: string } | null;
  /** T49: kết luận kỳ vọng đầu ra BE/ELE lên FT. */
  ketLuanFt: { dat: boolean | null; nguyenNhan: 'trung_tam' | 'hoc_sinh' | null; mon: string[]; ghiChu: string | null; tutor?: number | null } | null;
};

const jsonMang = (s: string | null): string[] => { try { const v = JSON.parse(s ?? '[]'); return Array.isArray(v) ? v.map(String) : []; } catch { return []; } };

/** `lo_trinh_tiep_theo` → phần kết luận của một em (dùng chung cho lớp và hồ sơ). */
function ketLuanCuaDong(r: any): Pick<EmCuoiKhoa, 'quyetDinh' | 'ketLuanFt'> {
  return {
    quyetDinh: r?.quyet_luc ? { huong: r.huong, boiId: r.quyet_boi, boi: r.quyet_ten ?? null, luc: r.quyet_luc } : null,
    ketLuanFt: r && (r.ky_vong_dat !== null || r.ky_vong_nguyen_nhan)
      ? { dat: r.ky_vong_dat === null ? null : !!r.ky_vong_dat, nguyenNhan: r.ky_vong_nguyen_nhan ?? null, mon: jsonMang(r.ky_vong_mon), ghiChu: r.ky_vong_ghi_chu ?? null, tutor: r.ky_vong_tutor ?? null }
      : null,
  };
}

/** Lượt Final Test của từng em trong lớp (null = chưa có). */
function luotFinalCuaLop(classId: number, sids: readonly number[] | undefined, daRoi: boolean): Map<number, number | null> {
  const conn = db(), o = { daRoi };
  const loc = sids ? ` AND e.student_id IN (${sids.map(() => '?').join(',')})` : '';
  /* `daRoi` (PR-S5F-a): cả em đã chuyển khỏi lớp — hồ sơ HV sau chuyển vẫn thấy % Cuối khoá của lớp cũ. Chủ SP 10/11 (B' 10): cả em đã học
     xong (`completed` — ghi danh của lớp đã kết thúc), để bảng Học viên lớp đã kết thúc có % Final Test cùng số tab Tổng kết. */
  const dong = conn.prepare(
    `SELECT e.student_id, a.id AS attempt_id FROM enrollments e
       LEFT JOIN assessment_attempts a ON a.student_id = e.student_id AND a.class_id = e.class_id AND a.kind = 'final' AND a.status != 'cancelled'${
         o.daRoi ? '' : ` AND ${LUOT_LO_TRINH_CUOI_SQL('a')}`}   -- lỗi chủ SP 28/10: lộ trình mới nhất của HV; hồ sơ (daRoi) giữ lịch sử
      WHERE e.class_id = ? AND e.status ${o.daRoi ? "IN ('active', 'transferred', 'completed')" : "= 'active'"}${loc} ORDER BY a.id`,
  ).all(classId, ...(sids ?? [])) as any[];
  const luotCuaEm = new Map<number, number | null>();
  for (const r of dong) luotCuaEm.set(r.student_id, r.attempt_id ?? luotCuaEm.get(r.student_id) ?? null);   // nhiều bài Final Test → bài id lớn nhất
  return luotCuaEm;
}
const dinhKemCuaLop = (classId: number): any[] => docNho(   // TOC-DO-2511: đầu hồ sơ lớp + bảng Cuối khoá cùng request
    `SELECT lt.*, u.full_name AS quyet_ten FROM lo_trinh_tiep_theo lt LEFT JOIN users u ON u.id = lt.quyet_boi WHERE lt.class_id = ?`, classId);
/** Đợt 28b (`docTruoc`): câu của `cuoiKhoaTheoHocVien` cho em đang học. */
export const docCuoiKhoaHv = (classId: number, sids?: readonly number[]): (() => unknown)[] => {
  const ids = () => [...luotFinalCuaLop(classId, sids, false).values()].filter((x): x is number => x !== null);
  return [() => cuoiKhoaTheoHocVien(classId, sids), () => { const ds = ids(); if (ds.length) docDiemTyLeLo(JSON.stringify([...new Set(ds)].sort((a, b) => a - b))); }, () => dinhKemCuaLop(classId)];
};
/**
 * Mọi em ĐANG học lớp thường `classId` (hoặc chỉ `sids`): bài Cuối khoá mới nhất, % tổng, gợi ý hướng, quyết định, kỳ vọng đầu ra.
 * 4 câu cho cả lớp (em × bài · lượt · điểm · lộ trình tiếp theo). Hướng gợi ý KHÔNG lưu — tính lại mỗi lần đọc nên sửa điểm là đổi theo.
 */
export function cuoiKhoaTheoHocVien(classId: number, sids?: readonly number[], o: { daRoi?: boolean; /** Tuần Final của lớp nơi gọi đã có sẵn → khỏi đọc lại. */ tuanFinal?: string | null } = {}): Map<number, EmCuoiKhoa> {
  const out = new Map<number, EmCuoiKhoa>();
  if (sids && !sids.length) return out;
  const luotCuaEm = luotFinalCuaLop(classId, sids, !!o.daRoi);
  const coBai = [...luotCuaEm.values()].filter((x): x is number => x !== null);
  docTruoc([() => tyLeTongLo(coBai), () => dinhKemCuaLop(classId)]);   // Đợt 86: hai câu không chờ nhau
  const tyLe = tyLeTongLo(coBai);
  const tuanFinalLop = o.tuanFinal !== undefined ? o.tuanFinal : [...tyLe.values()].some((t) => t.monTruot.length) ? tuanFinalCuaLop(classId) : null;   // chỉ bổ trợ khi lên FT cần
  const dinhKem = new Map<number, any>();
  for (const r of dinhKemCuaLop(classId)) dinhKem.set(r.student_id, r);
  const ten = kemTenBai(classId, 'final', null);
  for (const [sid, attemptId] of luotCuaEm) {
    const t = attemptId ? tyLe.get(attemptId) : undefined;
    out.set(sid, {
      attemptId, tyLe: t?.tyLe ?? null, scored: t?.scored ?? 0, required: t?.required ?? 0, monTruot: t?.monTruot ?? [], mon: t?.mon ?? [],
      du: t?.du ?? false, nguong: t?.nguong ?? null, mocNguong: t?.mocNguong ?? null,
      goiY: t ? goiYCuaLuot(t, tuanFinalLop) : null,
      ...ketLuanCuaDong(dinhKem.get(sid)), ...ten,
    });
  }
  return out;
}

// ==================================================================== Sau khi chuyển lớp (T70, M-01, M-21, K2-28, K5-61)

/** Một em vừa được chuyển ở `apDungCaLop` / `apDungMotDong`. Chỉ hướng lên / học lại — tạm dừng học (bảo lưu), dừng học hẳn không đi qua đây. */
export type DongSauChuyen = {
  sid: number; fromClassId: number; toClassId: number; toFt: boolean;
  huong: 'len_lop' | 'fast_track' | 'hoc_lai'; ngay: string;
};

/* N547: không ghi số buổi — số nằm ở cột `so_buoi`. */
const CHU_BO_TRO = (tuan: number, ten: string | null) =>
  `Bổ trợ miễn phí${ten ? ` (${ten})` : ''} · ${tuan} tuần · Mini Test sau buổi cuối · không tính phí học viên, không tính lương giáo viên`;
/**
 * CHẠY TRONG tx của nơi chuyển, SAU khi mở lộ trình mới (và sau `closeCasesOnProgrammeSwitch` nếu sang FT).
 * Thứ tự (Hướng dẫn 1b): (1) lớp thường → lớp thường: Case đang mở (kể cả Case bổ trợ Final đã sinh sớm — PR-CT2) + Mini Test chưa ghi đi theo em sang
 * lộ trình mới TRƯỚC khi tạo Case Cuối khoá, để khoá chống trùng gắn PA vào Case Giữa khoá cùng môn (M-01); (2) lên: Case Cuối khoá + PA Bổ trợ miễn phí
 * + một Mini Test (đã sinh sớm thì thôi — `taoBoTroFinal`); (3) học lại: Trao đổi với PH về kết quả Test cho Quản lý; (4) sang FT có kết luận "Trung tâm": Case Tutor.
 * Em CHƯA đủ điểm Cuối khoá vẫn chuyển (Q30-4) — phần (2)(3) chờ điểm (`capNhatCuoiKhoaSauChuyen`).
 */
export function sauChuyenCuoiKhoa(p: Principal, dongs: readonly DongSauChuyen[]): void {
  if (!dongs.length) return;
  const conn = db();
  const sids = dongs.map((d) => d.sid);

  /* Lộ trình mới (đang chạy) và lộ trình liền trước của từng em — MỘT câu. */
  const moi = new Map<number, number>(), cu = new Map<number, number>();
  theoLo(sids, (lo, ph) => {
    for (const r of conn.prepare(`SELECT id, student_id, status FROM learning_cycles WHERE student_id IN (${ph}) ORDER BY seq`).all(...lo) as any[]) {
      if (r.status === 'active') moi.set(r.student_id, r.id);
      else if (!moi.has(r.student_id)) cu.set(r.student_id, r.id);
    }
  });
  const chuCase = new Map<string, number | null>();
  const nguoiPhuTrach = (classId: number, category: string) => {
    const k = `${classId}:${category}`;
    if (!chuCase.has(k)) chuCase.set(k, suggestCaseOwner({ classId, category }));
    return chuCase.get(k)!;
  };
  /*
   * (1) Case đang mở đi theo em sang lộ trình lớp thường mới, chủ Case = GV đúng môn lớp MỚI (như Giữa khoá, M-04 — PR-S5F-a). Lọc trước MỘT câu: chỉ em
   * còn Case mở ở lộ trình cũ mới đi từng em. PA đang chạy (kể cả PA bổ trợ Giữa khoá chưa ghi kết quả cuối) GIỮ người dạy cũ — người đó ghi tiếp.
   */
  const thuong = dongs.filter((d) => !d.toFt && moi.has(d.sid) && cu.has(d.sid));
  const caseMoCu = new Map<number, { id: number; category: string; owner: number | null; cho: string | null }[]>();
  theoLo(thuong.map((d) => d.sid), (lo, ph) => {
    for (const r of conn.prepare(`SELECT id, student_id, cycle_id, category, topic, owner_user_id, ${CHO_BAN_GIAO_SQL} AS cho FROM sos_cases WHERE status != 'done' AND student_id IN (${ph})`).all(...lo) as any[]) {
      if (r.cycle_id !== cu.get(r.student_id)) continue;
      caseMoCu.set(r.student_id, [...(caseMoCu.get(r.student_id) ?? []), { id: r.id, category: r.category ?? categoryOf(r.topic) ?? '', owner: r.owner_user_id ?? null, cho: r.cho }]);
    }
  });
  const lichSuChu: unknown[][] = [];
  /* Chủ SP 10/11: Case đổi chủ theo ngày chuyển — đặt lại hạn MỘT lần mỗi ngày chuyển sau vòng (không theo từng em). */
  const doiChu = new Map<string, { caseId: number; nguoiCu: number | null }[]>();
  const giu: Parameters<typeof giuVaTha>[0][number][] = [];
  const goChuong: number[] = [], choKhoa: [number, string | null][] = [];   // Đợt 32e: Case đang chờ bàn giao → khoá chống trùng theo lộ trình mới
  for (const d of dongs) {
    const ds = caseMoCu.get(d.sid);
    if (!ds) continue;
    chuyenCaseSangLoTrinh(p.userId, d.sid, cu.get(d.sid)!, moi.get(d.sid)!, null, d.ngay);
    for (const c of ds) {
      const u = nguoiPhuTrach(d.toClassId, c.category);
      if (c.cho) choKhoa.push([c.id, caseDedupKey({ category: c.category as any, studentId: d.sid, cycleId: moi.get(d.sid)! })]);
      if (c.cho === 'cho_nhan') goChuong.push(c.id);
      if (!u || (u === c.owner && !c.cho)) continue;
      /* 43b (thay N140): Case có chủ sang GV lớp mới đúng ngày (`giuVaTha` sau vòng). */
      if (c.owner != null) { giu.push({ caseId: c.id, nguoiCu: c.owner, moc: d.ngay, nguoiMoi: c.cho ? u : null, thang: 1 }); continue; }   // Đợt 32e (N465): chuyển tiếp / về lại → người nhận theo lớp MỚI, không giữ người của lớp vừa rời
      conn.prepare('UPDATE sos_cases SET owner_user_id = ?, updated_at = ? WHERE id = ?').run(u, nowIso(), c.id);
      lichSuChu.push([c.id, 'owner', c.owner, 'bàn giao khi chuyển lớp', p.userId, nowIso()]);
      (doiChu.get(d.ngay) ?? doiChu.set(d.ngay, []).get(d.ngay)!).push({ caseId: c.id, nguoiCu: c.owner });
    }
  }
  chenNhieuDong('INSERT INTO sos_case_history (case_id, field, old_value, new_value, actor_user_id, created_at)', lichSuChu);
  for (const [ngay, ds] of doiChu) datLaiHanKhiChuyenLop(ds, ngay, p.userId);   // chủ SP 10/11: GV lớp mới — hạn tính lại từ ngày chuyển
  /* Khoá nằm ở dòng giữ (`han_cu`) nên `chuyenCaseSangLoTrinh` không đổi được — thả ra phải đúng lộ trình mới. */
  if (choKhoa.length) conn.prepare(`UPDATE viec_han_lan SET han_cu = json_extract(j.value, '$[1]') FROM json_each(?) j
    WHERE viec_han_lan.viec_id = json_extract(j.value, '$[0]') AND viec_han_lan.loai IN ('cho_chuyen', 'cho_nhan') AND viec_han_lan.han_cu IS NOT NULL`).run(JSON.stringify(choKhoa));
  giuVaTha(giu, p.userId);
  goChuongNhanCu(goChuong);
  /* PR-CT2 (§8): Mini Test chưa ghi của bổ trợ Final sinh sớm đi theo Case sang lộ trình mới — một câu mỗi lô (cặp em × lộ trình cũ). */
  theoLo(thuong.map((d) => [d.sid, cu.get(d.sid)!]), (lo) => {
    conn.prepare(`UPDATE mini_test SET cycle_id = (SELECT lc.id FROM learning_cycles lc WHERE lc.student_id = mini_test.student_id AND lc.status = 'active')
       WHERE ty_le IS NULL AND (student_id, cycle_id) IN (VALUES ${lo.map(() => '(?,?)').join(',')})`).run(...lo.flat());
  }, Math.floor(THAM_SO_TOI_DA / 2));
  /* GV-CU-BO-TRO (chủ SP 13/11): PA Bổ trợ miễn phí sinh sớm đi theo em sang lớp mới → chuông Người dạy (GV cũ): vẫn ghi kết quả + Mini Test. Cùng khoá
     với chuông lúc sinh (`taoBoTroFinal`) — đổi chữ, đánh dấu chưa đọc. Một câu mỗi lô em (chỉ em có PA đang chạy mới ra dòng). */
  const denLop = new Map(thuong.map((d) => [d.sid, d]));
  const baoDay: unknown[][] = [];
  theoLo([...denLop.keys()], (lo, ph) => {
    for (const r of conn.prepare(
      `SELECT DISTINCT sc.student_id AS sid, iv.performer_user_id AS u, iv.nhom_bo_tro AS nhom, m.han
         FROM case_interventions iv JOIN sos_cases sc ON sc.id = iv.case_id JOIN mini_test m ON m.nhom_bo_tro = iv.nhom_bo_tro AND m.ty_le IS NULL
        WHERE iv.kind = 'bo_tro_mien_phi' AND iv.status IN ('planned', 'started') AND iv.performer_user_id IS NOT NULL AND sc.student_id IN (${ph})`,
    ).all(...lo) as any[]) {
      const d = denLop.get(r.sid)!;
      baoDay.push([r.u, 'bo_tro_mien_phi', 'HV bổ trợ đã chuyển lớp', `Bạn vẫn ghi kết quả và Mini Test (hạn ${ngay(r.han, d.ngay)}) — mở hồ sơ học viên.`, 'student', r.sid,
        `bo-tro-mien-phi:${String(r.nhom).slice(3)}:day:${r.u}`, nowIso(), null]);
    }
  });
  chenTinBoTro(baoDay, 'body = excluded.body, created_at = excluded.created_at, read_at = NULL');

  /* Bài Cuối khoá của từng em ở lớp nguồn + % (2 câu cho cả lô). */
  const theoLop = new Map<number, number[]>();
  for (const d of dongs) theoLop.set(d.fromClassId, [...(theoLop.get(d.fromClassId) ?? []), d.sid]);
  const luotCua = new Map<number, { id: number; attemptNo: number; cyc: number }>();
  const kyVong = new Map<number, any>();
  for (const [lop, ds] of theoLop) {
    theoLo(ds, (lo, ph) => {
      for (const r of conn.prepare(
        `SELECT id, student_id, attempt_no, cycle_id FROM assessment_attempts WHERE class_id = ? AND kind = 'final' AND status != 'cancelled' AND student_id IN (${ph}) ORDER BY id`,
      ).all(lop, ...lo) as any[]) luotCua.set(r.student_id, { id: r.id, attemptNo: r.attempt_no, cyc: r.cycle_id });
      for (const r of conn.prepare(`SELECT * FROM lo_trinh_tiep_theo WHERE class_id = ? AND student_id IN (${ph})`).all(lop, ...lo) as any[]) kyVong.set(r.student_id, r);
    });
  }
  const tyLe = tyLeTongLo([...luotCua.values()].map((l) => l.id));
  const tuanFinalLop = tuanFinalCacLop(dongs.filter((d) => d.toFt && luotCua.has(d.sid)).map((d) => d.fromClassId));

  const boTro: DongBoTroFinal[] = [], baoPh = new Map<number, { sid: number; viec: readonly string[] }>(), kyVongCase: DongCaseKyVong[] = [];
  for (const d of dongs) {
    const luot = luotCua.get(d.sid), t = luot ? tyLe.get(luot.id) : undefined, toCycle = moi.get(d.sid);
    if (!luot || !t || t.tyLe === null || !toCycle) continue;   // chưa đủ điểm (Q30-4) hoặc không thuộc lớp thường — điểm nhập sau áp ở `capNhatCuoiKhoaSauChuyen`
    const goiY = goiYCuaLuot(t, tuanFinalLop.get(d.fromClassId) ?? null);
    if (!goiY) continue;
    /* (2) lên + có bổ trợ (60–69%, hoặc 50–59% Quản lý cho lên); sang FT theo `boTroLenFt`. */
    const b = boTroKhiChot(d.huong, goiY, d.toFt);
    if (b) {
      boTro.push({
        sid: d.sid, luot, ct: t.ct!, tyLe: t.tyLe, b, fromClassId: d.fromClassId, toClassId: d.toClassId, ngay: d.ngay, cycFinal: luot.cyc,
        /* N335: bộ lên FT luôn thuộc lớp cũ (lộ trình, chủ Case, môn), kể cả khi điểm Final về sau lúc HV đã sang FT. */
        ...(b.buoiMon ? { toFt: false, daSangFt: d.toFt, cycleId: luot.cyc, ownerClassId: d.fromClassId } : { toFt: d.toFt, cycleId: toCycle, ownerClassId: d.toClassId }),
      });
    }
    /* (3) Quản lý báo PH kết quả Test: < 50 % luôn (kể cả cho lên — PTA Plan 25/10), 50–59 % Quản lý quyết học lại (Q6). Cùng luật tóm tắt chân (`tacDongChot`). */
    /* CAU-HINH-CASE-SOS: mọi việc phối hợp của dải (bản gốc chỉ Trao đổi với PH về kết quả Test). */
    const viec = viecKhiChot(d.huong, goiY);
    if (viec.length) baoPh.set(luot.id, { sid: d.sid, viec });
  }
  /* (4) sang FT có kết luận Không đạt kỳ vọng (PR-KV): Trung tâm → Case + Tutor, Học viên → Case + Tutor khi số buổi > 0 (N163), 0 thì không Case. Không cần điểm Final — theo lô.
     KY-VONG-MT0 (chủ SP 14/11): "Không đạt" đã lưu mà MT0 nay đạt mốc (sửa / nhập điểm sau khi chốt) → coi là Đạt, không Case (2 câu mỗi lớp, chỉ khi có em như vậy). */
  const khongDat = dongs.filter((d) => d.toFt && moi.get(d.sid) && kyVong.get(d.sid)?.ky_vong_dat === 0 && kyVong.get(d.sid).ky_vong_nguyen_nhan);
  const datMt0 = new Set<number>();
  for (const lop of new Set(khongDat.map((d) => d.fromClassId))) {
    const ct = (conn.prepare('SELECT programme_code FROM classes WHERE id = ?').get(lop) as any)?.programme_code ?? null;
    for (const [sid, m] of mt0TheoLop(khongDat.filter((d) => d.fromClassId === lop).map((d) => ({ sid: d.sid, lop, ct })))) if (m.goiY?.dat) datMt0.add(sid);
  }
  for (const d of dongs) {
    const kv = kyVong.get(d.sid), toCycle = moi.get(d.sid);
    if (!d.toFt || !toCycle || kv?.ky_vong_dat !== 0 || !kv.ky_vong_nguyen_nhan || datMt0.has(d.sid)) continue;
    kyVongCase.push({ sid: d.sid, dat: false, nguyenNhan: kv.ky_vong_nguyen_nhan, mon: jsonMang(kv.ky_vong_mon) as RegularSkill[], lyDo: kv.ky_vong_ghi_chu ?? null, tutor: kv.ky_vong_tutor ?? null,
      fromClassId: d.fromClassId, ftClassId: d.toClassId, ftCycleId: toCycle, ngay: d.ngay });
  }
  taoCaseKyVong(p, kyVongCase);
  taoBoTroFinal(p, boTro);
  /* PR-DON (CT2, chủ SP 10/10): SAU `taoBoTroFinal` (bộ cũ còn chặn sinh trùng) — em sang FT còn Mini Test chưa ghi ở lộ trình cũ → tự đóng. */
  dongMiniTestSangFt(p, dongs.filter((d) => d.toFt && cu.has(d.sid)).map((d) => [d.sid, cu.get(d.sid)!]));
  if (baoPh.size) {
    const co = new Set<string>();
    theoLo([...baoPh.keys()], (lo, ph) => {
      for (const r of conn.prepare(`SELECT attempt_id, kind FROM sos_coordination_actions WHERE custom_name IS NULL AND attempt_id IN (${ph})`).all(...lo) as any[]) co.add(`${r.attempt_id}|${r.kind}`);
    });
    const pb = cauHinh('moc_sos').id || null;
    chenNhieuDong('INSERT INTO sos_coordination_actions (attempt_id, student_id, kind, custom_name, preset, status, created_at, pb_moc)',
      [...baoPh].flatMap(([attemptId, x]) => x.viec.filter((k) => !co.has(`${attemptId}|${k}`)).map((k) => [attemptId, x.sid, k, null, 1, 'pending', nowIso(), pb])));
    /* BAOPH-0 (N72 ⑤): Trao đổi với PH về kết quả Final là việc TVV (không TVV → Head), người chốt theo dõi — Head thôi giữ việc này. */
    dongBoViecTvvLuot([...baoPh.keys()], p.userId);
  }
}

/**
 * PR-DON (CT2, chủ SP 10/10: TỰ ĐÓNG): bộ bổ trợ Final đã có Kết quả nên không huỷ khi đổi quyết định sang FT; thi hành đóng Case lớp thường
 * (đổi chương trình) → Mini Test chưa ghi ở lộ trình cũ và việc "Ghi Mini Test" tự đóng (xoá dòng chưa ghi — không có điểm nào mất), một dòng
 * lịch sử ở Case của nhóm. `cap` = (em, lộ trình cũ). Theo lô; trong tx nơi gọi.
 */
function dongMiniTestSangFt(p: Principal, cap: readonly [number, number][]): void {
  if (!cap.length) return;
  const conn = db();
  const mts: { id: number; student_id: number; nhom_bo_tro: string; case_id: number | null }[] = [];
  theoLo(cap, (lo) => {
    mts.push(...conn.prepare(
      `SELECT m.id, m.student_id, m.nhom_bo_tro, (SELECT MIN(iv.case_id) FROM case_interventions iv WHERE iv.nhom_bo_tro = m.nhom_bo_tro) AS case_id
         FROM mini_test m WHERE m.ty_le IS NULL AND (m.len_ft = 0 OR NOT ${BO_CON_MO_SQL}) AND (m.student_id, m.cycle_id) IN (VALUES ${lo.map(() => '(?,?)').join(',')})`,
    ).all(...lo.flat()) as any[]);
  }, Math.floor(THAM_SO_TOI_DA / 2));
  dongMiniTest(p.userId, mts);
}

/** Một em cần bổ trợ Final: Case + PA Bổ trợ miễn phí (mỗi môn trượt) + một Mini Test. `cycleId` = lộ trình gắn Case; `ownerClassId` = lớp chọn chủ Case. */
export type DongBoTroFinal = {
  sid: number; luot: { id: number; attemptNo: number }; ct: string; tyLe: number; b: BoTroMienPhi;
  fromClassId: number; toClassId: number; toFt: boolean; cycleId: number; ownerClassId: number; ngay: string;
  /** Tuần bắt đầu của quyết định (sinh sớm) — PA không bắt đầu trước tuần này. */
  tuanBatDau?: string | null;
  /** HV đã sang FT lúc sinh bộ (điểm Final về muộn): giữ Case ở GV cũ tới mốc khép (`giuBoFinalSangFt`). */
  daSangFt?: boolean;
  /** Lộ trình của bài Final — tuần Final của HV đặt ngày bắt đầu của bộ lên FT theo N335 (`b.buoiMon`). */ cycFinal: number;
};

/** Chuông "Bổ trợ miễn phí" theo lô — việc của người nhận. `dong` = [người, kind, chữ, thân, loại đối tượng, id, khoá, lúc, đường]; `doi` = cột đổi khi trùng khoá. */
function chenTinBoTro(dong: readonly unknown[][], doi: string): void {
  chenNhieuDong(`INSERT INTO notifications (user_id, kind, title, body, entity_type, entity_id, dedup_key, created_at, duong, ${COT_LOAI})`,
    dong.map((d) => [...d, ...cotLoai({ nhom: 'viec', kind: d[1] as string, title: d[2] as string, dedupKey: d[6] as string })]),
    ` ON CONFLICT(user_id, dedup_key) DO UPDATE SET title = excluded.title, ${doi}, ${DAT_LOAI}`);
}

/**
 * PR-CT2 (§8): SINH bổ trợ Final — MỘT hàm cho lúc đủ điểm + có quyết định (sinh sớm, `dongBoCheTaiFinal`) và lúc thi hành / điểm về muộn (`sauChuyenCuoiKhoa`).
 * Một lần: em × bài đã có Mini Test hoặc PA còn mang nhóm `mt:{bài}` thì bỏ qua. Người dạy PA = GV cũ dạy môn đó ở lớp của bài Final (phân công hiệu lực ngày `ngay`; không có → NULL).
 * Lên FT theo N335 (`b.buoiMon`): cả bộ nằm trong tuần sau Final của HV (đã qua → từ hôm nay), mỗi PA mang số buổi của chính môn đó.
 * Còn lại: bắt đầu = thứ Hai muộn nhất trong {thứ Hai sau `ngay` (là thứ Hai thì chính nó), tuần khai giảng lớp đích, `tuanBatDau`}. Trong tx nơi gọi.
 */
function taoBoTroFinal(p: Principal, dongs: readonly DongBoTroFinal[]): void {
  if (!dongs.length) return;
  const conn = db();
  /* Pha 1 — tính thuần: mỗi em → các "ô" (em × môn) cần Case + PA bổ trợ. Đọc một lần: Mini Test đã có · khai giảng + GVCN lớp đích · GV cũ. */
  const daCoMt = new Set<string>();
  theoLo([...new Set(dongs.map((x) => x.luot.id))], (lo, ph) => {
    for (const r of conn.prepare(`SELECT student_id, tu_attempt_id FROM mini_test WHERE tu_attempt_id IN (${ph})`).all(...lo) as any[]) daCoMt.add(`${r.student_id}:${r.tu_attempt_id}`);
  });
  /* F02: Mini Test đã đóng khi sang FT (`dongMiniTestSangFt`) nhưng PA của bộ còn giữ nhóm `mt:{bài}` → bộ vẫn có (huỷ bộ thì PA rời nhóm). */
  theoLo([...new Set(dongs.map((x) => `mt:${x.luot.id}`))], (lo, ph) => {
    for (const r of conn.prepare(
      `SELECT DISTINCT sc.student_id, iv.nhom_bo_tro AS nhom FROM case_interventions iv JOIN sos_cases sc ON sc.id = iv.case_id WHERE iv.nhom_bo_tro IN (${ph})`,
    ).all(...lo) as any[]) daCoMt.add(`${r.student_id}:${String(r.nhom).slice(3)}`);
  });
  const lopDich = [...new Set(dongs.map((x) => x.toClassId))];
  const khaiGiang = new Map<number, string | null>(), baiLop = new Map<number, string | null>();   // Đợt 50b: tên riêng của bài cuối đọc chung câu này
  theoLo([...new Set([...lopDich, ...dongs.map((x) => x.fromClassId)])], (lo, ph) => {
    for (const r of conn.prepare(`SELECT c.id, c.bai_test, rp.week_start FROM classes c LEFT JOIN report_periods rp ON rp.id = c.start_period_id WHERE c.id IN (${ph})`).all(...lo) as any[]) { khaiGiang.set(r.id, r.week_start ?? null); baiLop.set(r.id, r.bai_test ?? null); }
  });
  const chuNhiem = new Map<number, number[]>();
  theoLo(lopDich, (lo, ph) => {
    for (const r of conn.prepare(`SELECT DISTINCT class_id, user_id FROM teacher_assignments WHERE class_id IN (${ph}) AND is_core = 1 AND status = 'active'`).all(...lo) as any[]) {
      chuNhiem.set(r.class_id, [...(chuNhiem.get(r.class_id) ?? []), r.user_id]);
    }
  });
  const gvCu = new Map<string, Map<string, { userId: number }>>();
  for (const ng of new Set(dongs.map((x) => x.ngay))) gvCu.set(ng, phanCongDangHieuLuc([...new Set(dongs.map((x) => x.fromClassId))], ng));
  const chuCase = new Map<string, number | null>();
  const nguoiPhuTrach = (classId: number, category: string) => {
    const k = `${classId}:${category}`;
    if (!chuCase.has(k)) chuCase.set(k, suggestCaseOwner({ classId, category }));
    return chuCase.get(k)!;
  };
  const tuanFinal = tuanFinalCuaKhoa(dongs.flatMap((x) => (x.b.buoiMon ? [x.cycFinal] : [])));
  const homNay = demoToday();
  type O = { x: DongBoTroFinal; soBuoi: number; moTa: string; mon: string; skill: string; category: string; batDau: string; lich: { ngayMiniTest: string; hanMiniTest: string }; phanTram: number; ten: string };
  const o: O[] = [];
  const mtRows: unknown[][] = [], nhatKy: unknown[][] = [], thongBao: unknown[][] = [];
  const emCoBoTro: number[] = [];
  for (const x of dongs) {
    if (daCoMt.has(`${x.sid}:${x.luot.id}`)) continue;
    const b = x.b, phanTram = Math.round(x.tyLe * 100), ten = tenBaiTu(baiLop.get(x.fromClassId), 'final', null) ?? 'Final Test';
    const monDay = mondayOf(x.ngay) === x.ngay ? x.ngay : mondayOf(addDays(x.ngay, 7));
    const sauFinal = b.buoiMon ? addDays(mondayOf(tuanFinal.get(x.cycFinal)?.cuoi ?? x.ngay), 7) : null;
    const batDau = sauFinal ? (sauFinal > homNay ? sauFinal : homNay)
      : [monDay, khaiGiang.get(x.toClassId), x.tuanBatDau].filter((v): v is string => !!v).sort().at(-1)!;
    const lich = lichBoTro({ batDau: sauFinal ? mondayOf(batDau) : batDau, soTuan: b.soTuan });
    for (const [i, mon] of b.mon.entries()) {
      const soBuoi = b.buoiMon?.[i] ?? b.soBuoi;
      const moTa = sauFinal ? `Bổ trợ miễn phí · trong tuần ${tuanLich(mondayOf(batDau), homNay)}`
        : CHU_BO_TRO(b.soTuan, b.theoMon ? chuMonTruot(x.ct, b.mon) : null);
      const skill = kyNangLopDich(mon, x.toFt);
      o.push({ x, soBuoi, moTa, mon, skill, category: categoryOf(skill) ?? skill, batDau, lich, phanTram, ten });
    }
    mtRows.push([x.sid, x.cycleId, x.luot.id, `mt:${x.luot.id}`, b.soBuoi, lich.ngayMiniTest, lich.hanMiniTest, sauFinal ? 1 : 0]);
    nhatKy.push([x.sid, x.cycleId, 'intervention', x.ngay, `${ten} ${chuPhanTram(phanTram)} — bổ trợ miễn phí ${b.soBuoi} buổi · Mini Test hạn ${ngay(lich.hanMiniTest, x.ngay)}`, p.userId, nowIso(), `bo-tro-final:${x.sid}:${x.luot.id}`]);
    if (!sauFinal) for (const g of chuNhiem.get(x.toClassId) ?? []) {   // N335: bộ lên FT xong trước khi HV sang, không "Mang theo"
      thongBao.push([g, 'bo_tro_mien_phi', 'Mang theo PA Bổ trợ miễn phí', `${ten} ${chuPhanTram(phanTram)} — Mini Test hạn ${ngay(lich.hanMiniTest, x.ngay)}.`, 'student', x.sid, `bo-tro-mien-phi:${x.luot.id}:${g}`, nowIso(), null]);
    }
    emCoBoTro.push(x.sid);
  }
  if (!o.length) return;

  /* Pha 2 — Case: tìm Case đang mở theo khoá chống trùng MỘT lần; chưa có thì tạo (mỗi Case một câu — cần id). */
  const khoaCua = (y: O) => caseDedupKey({ category: y.category as any, studentId: y.x.sid, cycleId: y.x.cycleId })!;
  const coSan = new Map<string, { id: number; status: string }>();
  theoLo(o.map(khoaCua), (lo, ph) => {
    for (const r of conn.prepare(`SELECT id, status, dedup_key FROM sos_cases WHERE dedup_key IN (${ph})`).all(...lo) as any[]) coSan.set(r.dedup_key, { id: r.id, status: r.status });
  });
  const mocRows: unknown[][] = [], paRows: DongPa[] = [], canDongBo: number[] = [];
  /* Case mới: MỘT câu INSERT nhiều dòng … RETURNING (lô theo trần tham số), không mỗi Case một câu. */
  const caseMoi = o.filter((y) => { const co = coSan.get(khoaCua(y)); return !co || co.status === 'done'; });
  for (const y of caseMoi) {
    const co = coSan.get(khoaCua(y));
    if (co) conn.prepare('UPDATE sos_cases SET dedup_key = NULL, updated_at = ? WHERE id = ?').run(nowIso(), co.id);   // Case cũ đã đóng nhả khoá (hiếm)
  }
  const COT_CASE = 13;
  theoLo(caseMoi, (lo) => {
    /* `attempt_id` NULL: quyền xem/ghi Case theo LỚP ĐANG HỌC của em (không theo lớp cũ của bài Cuối khoá); bài gốc ở mốc `opened` + `mini_test.tu_attempt_id`. */
    const rows = lo.map((y) => [null, y.x.sid, y.x.cycleId, y.skill, y.category, y.x.ngay, khoaCua(y),
      `${y.ten} ${kyHieuLop(y.x.ct, null) ?? y.x.ct} · ${tenMon(y.x.ct, y.mon)} không đạt`, coSan.get(khoaCua(y))?.id ?? null, nguoiPhuTrach(y.x.ownerClassId, y.category), nowIso(), 'chuyen_cap', 'in_progress']);
    for (const r of conn.prepare(
      `INSERT INTO sos_cases (attempt_id, student_id, cycle_id, topic, category, detected_at, dedup_key, title, previous_case_id, owner_user_id, created_at, origin_kind, status)
       VALUES ${rows.map(() => `(${Array(COT_CASE).fill('?').join(',')})`).join(',')} RETURNING id, dedup_key`,
    ).all(...rows.flat()) as any[]) coSan.set(r.dedup_key, { id: r.id, status: 'in_progress' });
  }, Math.floor(THAM_SO_TOI_DA / COT_CASE));
  const daMo = new Set<string>(), daBaoDay = new Set<string>(), canGiu: { caseId: number; nguoiCu: number | null; han: string; ngay: string }[] = [];
  const dayCua = (y: O) => gvCu.get(y.x.ngay)?.get(`${y.x.fromClassId}|${y.mon}`)?.userId ?? null;
  for (const y of o) {
    const khoa = khoaCua(y);
    const caseId = coSan.get(khoa)!.id;
    const laMoi = caseMoi.includes(y);
    /* Case Giữa khoá đi theo em nhận PA mới: lịch sử Case vẫn có mốc Cuối khoá (PR-S5F-a) — `repeat` = trượt lại ở bài sau. */
    if (!daMo.has(khoa)) {
      mocRows.push([caseId, laMoi ? 'opened' : 'repeat', y.x.luot.id, y.x.luot.attemptNo, y.x.ngay, `${y.ten} ${chuPhanTram(y.phanTram)} — bổ trợ miễn phí`, p.userId, nowIso(), `cuoi-khoa:${y.x.luot.id}:${caseId}`]);
      if (!laMoi) canDongBo.push(caseId);
      daMo.add(khoa);
      if (y.x.daSangFt) canGiu.push({ caseId, nguoiCu: nguoiPhuTrach(y.x.ownerClassId, y.category) ?? dayCua(y), han: y.lich.hanMiniTest, ngay: y.x.ngay });
    }
    const nguoiDay = dayCua(y);
    /* GV-CU-BO-TRO: chuông cho Người dạy (một lần mỗi em × người) — khoá cùng tiền tố `bo-tro-mien-phi:{lượt}:` nên huỷ bộ xoá theo (`huyBoTroFinal`). */
    if (nguoiDay && !daBaoDay.has(`${y.x.luot.id}:${nguoiDay}`)) {
      daBaoDay.add(`${y.x.luot.id}:${nguoiDay}`);
      /* PTA 22/12: lớp nhiều GV — tin của bộ lên FT nêu đúng kỹ năng người đó dạy và mở thẳng Case có PA của họ. */
      const mon = y.x.b.buoiMon ? ` · ${chuMonTruot(y.x.ct, o.filter((z) => z.x === y.x && dayCua(z) === nguoiDay).map((z) => z.mon))} · ` : ' — ';
      thongBao.push([nguoiDay, 'bo_tro_mien_phi', 'Bạn dạy PA Bổ trợ miễn phí', `${y.ten} ${chuPhanTram(y.phanTram)}${mon}bạn ghi kết quả từng kỳ và Mini Test (hạn ${ngay(y.lich.hanMiniTest, y.x.ngay)}).`,
        'student', y.x.sid, `bo-tro-mien-phi:${y.x.luot.id}:day:${nguoiDay}`, nowIso(), y.x.b.buoiMon ? duongHoSoHocVien(y.x.sid, { caseId }) : null]);
    }
    paRows.push({
      caseId, kind: 'bo_tro_mien_phi', description: y.moTa, soBuoi: y.soBuoi,
      /* PR-CT2 (§8): Người dạy = GV cũ của môn (lớp của bài Final); GV-CU-BO-TRO: Người dạy giữ việc Kết quả + Mini Test (`nguoiGiuKetQua`). */
      performerUserId: nguoiDay,
      recordedBy: p.userId, status: 'started', startedDate: y.batDau, preset: true, confirmedBy: p.userId, confirmedAt: nowIso(),
      cycleStartedOn: y.batDau, actionDue: y.x.b.buoiMon ? y.lich.hanMiniTest : hanKyGhiKetQua(y.batDau, null, y.soBuoi, y.lich.ngayMiniTest), followupDue: y.lich.ngayMiniTest, mocQuyChe: 'mini_test', nhomBoTro: `mt:${y.x.luot.id}`,
    });
  }

  /* Pha 3 — ghi theo lô. */
  chenNhieuDong('INSERT OR IGNORE INTO case_milestones (case_id, kind, attempt_id, attempt_no, occurred_on, note, created_by, created_at, dedup_key)', mocRows);
  chenPa(conn, paRows);
  dongBoTrangThaiCaseLo(canDongBo);   // SAU chenPa: Case cũ đi theo em (Giữa khoá / Progress Test) nhận PA mới — có thể đổi trạng thái; theo lô (Turso)
  chenNhieuDong('INSERT OR IGNORE INTO mini_test (student_id, cycle_id, tu_attempt_id, nhom_bo_tro, so_buoi, ngay_du_kien, han, len_ft)', mtRows);
  chenTinBoTro(thongBao, 'body = excluded.body, duong = excluded.duong');
  giuBoFinalSangFt(p.userId, canGiu);
  /* PR-CT2: khoá (em, lượt) — huỷ thì xoá, sinh lại thì một dòng với nội dung mới. */
  chenNhieuDong('INSERT INTO journey_events (student_id, cycle_id, event_type, event_date, title, created_by, created_at, dedup_key)', nhatKy,
    ' ON CONFLICT(dedup_key) WHERE dedup_key IS NOT NULL DO NOTHING');
  writeAudit({ actorUserId: p.userId, action: 'cuoi_khoa.bo_tro_tao', entityType: 'class', entityId: dongs[0].fromClassId, after: { hocVien: emCoBoTro, soPa: paRows.length, soCaseMoi: caseMoi.length } });
}

/**
 * PR-CT2 (§8): ĐỒNG BỘ bổ trợ Final của em ĐANG học lớp thường `classId` với điểm + quyết định — gọi ở `refreshRegularOutcome` (bài Final), `raLenh`
 * (Cuối khoá lớp thường, kể cả sửa lệnh), huỷ / khôi phục lệnh. Trong tx nơi gọi, theo lô.
 * Cần = đủ điểm ∧ lệnh `cho` Cuối khoá lên (len_lop / fast_track) ∧ có bổ trợ (`boTroKhiChot`). Lên FT: bộ theo N335 cũng sinh sớm (Case ở lộ trình lớp
 * thường, chủ Case theo lớp cũ); lớp Final trước mốc thì FOU → FT sinh lúc thi hành vì Case phải sống ở lộ trình FT — Quyết định 1. Đổi FT ↔ lớp kế: khác loại bộ → huỷ rồi sinh. Có = dòng `mini_test` của bài.
 * Cần mà chưa có → sinh sớm (lộ trình hiện tại, chủ Case theo lớp cũ). Có mà không còn cần, chưa ai đụng, và (đủ điểm hoặc không còn lệnh) → huỷ
 * (xoá một ô điểm khi còn lệnh thì không huỷ: nhập lại không nhân đôi). Còn lại không làm gì — sửa điểm sau khi sinh không tự sửa số buổi (Quyết định 3).
 */
export function dongBoCheTaiFinal(p: Principal, classId: number, sids?: readonly number[]): void {
  if (sids && !sids.length) return;
  const conn = db();
  /* Em đang học lớp × bài Final mới nhất ĐÃ ĐỦ điểm (`done`) hoặc đã có Mini Test, lộ trình của bài còn chạy — không ai thì dừng sau một câu. */
  /* PR-DON: bài đã HUỶ mà còn Mini Test (huỷ lượt sau khi sinh sớm) cũng vào — đứng trước bài còn hiệu lực cùng em (bài sau ghi đè). */
  const em = new Map<number, { a: number; attemptNo: number; cyc: number; huy: boolean }>();
  const doc = (loc: string, args: readonly unknown[]) => {
    for (const r of conn.prepare(
      `SELECT a.id, a.student_id, a.attempt_no, a.cycle_id, a.status FROM assessment_attempts a
         JOIN enrollments e ON e.student_id = a.student_id AND e.class_id = a.class_id AND e.status = 'active'
         JOIN learning_cycles lc ON lc.id = a.cycle_id AND lc.status = 'active'
        WHERE a.class_id = ? AND a.kind = 'final' AND ((a.status = 'done') OR EXISTS (SELECT 1 FROM mini_test m WHERE m.tu_attempt_id = a.id))${loc}
        ORDER BY a.status != 'cancelled', a.id`,
    ).all(classId, ...args) as any[]) em.set(r.student_id, { a: r.id, attemptNo: r.attempt_no, cyc: r.cycle_id, huy: r.status === 'cancelled' });
  };
  if (sids) theoLo([...new Set(sids)], (lo, ph) => doc(` AND a.student_id IN (${ph})`, lo), THAM_SO_TOI_DA - 1);
  else doc('', []);
  if (!em.size) return;
  const ds = [...em.keys()], luot = [...em.values()].map((x) => x.a);
  const tyLe = tyLeTongLo(luot);
  const lenh = new Map<number, any>();
  theoLo(ds, (lo, ph) => {
    for (const r of conn.prepare(
      `SELECT l.student_id, l.huong, l.lop_dich_id, l.tuan_bat_dau, c.is_fast_track FROM lenh_chuyen_lop l LEFT JOIN classes c ON c.id = l.lop_dich_id
        WHERE l.trang_thai = 'cho' AND l.boi_canh = 'cuoi-khoa' AND l.lop_nguon_id = ? AND l.student_id IN (${ph})`,
    ).all(classId, ...lo) as any[]) lenh.set(r.student_id, r);
  }, THAM_SO_TOI_DA - 1);
  /* "Đã ai đụng": PA của nhóm có Kết quả, hoặc không còn `started` (PA huỷ ở lần đổi quyết định trước đã rời nhóm). Mini Test đã ghi xét ở dưới.
     PR-VN3 (chủ SP 10/10): Sửa PA (bản sửa nguồn `sua_pa`) cũng là "đã đụng" — cột `sua`, cùng một câu. */
  const mt = new Map<number, any>();
  theoLo(luot, (lo, ph) => {
    for (const r of conn.prepare(
      `SELECT m.id, m.student_id, m.tu_attempt_id, m.nhom_bo_tro, m.ty_le, m.len_ft,
              EXISTS (SELECT 1 FROM case_interventions iv WHERE iv.nhom_bo_tro = m.nhom_bo_tro
                        AND (EXISTS (SELECT 1 FROM case_followups f WHERE f.intervention_id = iv.id)
                             OR iv.status != 'started')) AS dung,
              EXISTS (SELECT 1 FROM case_interventions iv JOIN case_intervention_revisions r ON r.intervention_id = iv.id AND r.source = 'sua_pa'
                       WHERE iv.nhom_bo_tro = m.nhom_bo_tro) AS sua,
              (SELECT MIN(iv.case_id) FROM case_interventions iv WHERE iv.nhom_bo_tro = m.nhom_bo_tro) AS case_id
         FROM mini_test m WHERE m.tu_attempt_id IN (${ph})`,
    ).all(...lo) as any[]) mt.set(r.student_id, r);
  });
  const homNay = demoToday();
  const toFt = (l: any) => l.huong === 'fast_track' || !!l.is_fast_track;
  const tuanFinalLop = [...lenh.values()].some(toFt) ? tuanFinalCuaLop(classId) : null;   // chỉ bổ trợ khi lên FT cần
  const sinh: DongBoTroFinal[] = [], huy: any[] = [], giu: any[] = [];
  for (const [sid, x] of em) {
    const t = tyLe.get(x.a), l = lenh.get(sid), m = mt.get(sid);
    const du = !!t && t.tyLe !== null;
    const b = du && l ? boTroKhiChot(l.huong, goiYCuaLuot(t!, tuanFinalLop), toFt(l)) : null;
    const can = !x.huy && !!b && (!!b.buoiMon || !l.is_fast_track);
    const doiLoai = can && !!m && !!m.len_ft !== !!b!.buoiMon;
    const boDuoc = !!m && m.ty_le === null && !m.dung;
    if (can && (!m || (doiLoai && boDuoc && !m.sua))) {
      sinh.push({
        sid, luot: { id: x.a, attemptNo: x.attemptNo }, ct: t!.ct!, tyLe: t!.tyLe!, b: b!, fromClassId: classId, toClassId: l.lop_dich_id, toFt: false,
        cycleId: x.cyc, ownerClassId: classId, ngay: homNay, tuanBatDau: l.tuan_bat_dau, cycFinal: x.cyc,
      });
    }
    if (boDuoc && (doiLoai || (!can && (du || !l || x.huy)))) (m.sua ? giu : huy).push(m);
  }
  huyBoTroFinal(p, classId, huy, homNay);   // trước khi sinh: bộ đổi loại dùng lại khoá `mt:{lượt}`
  taoBoTroFinal(p, sinh);
  ghiGiuBoTro(p, giu);
}

/** PR-VN3: bộ bổ trợ được giữ vì QL đã Sửa PA — MỘT dòng lịch sử Case mỗi bộ (khoá `old_value` = nhóm; gọi lặp không ghi thêm). */
function ghiGiuBoTro(p: Principal, mts: readonly { nhom_bo_tro: string; case_id: number }[]): void {
  if (!mts.length) return;
  const conn = db();
  const co = new Set<string>();
  theoLo(mts.map((m) => m.nhom_bo_tro), (lo, ph) => {
    for (const r of conn.prepare(`SELECT old_value FROM sos_case_history WHERE field = 'giu_bo_tro' AND old_value IN (${ph})`).all(...lo) as any[]) co.add(r.old_value);
  });
  chenNhieuDong('INSERT INTO sos_case_history (case_id, field, old_value, new_value, actor_user_id, created_at)',
    mts.filter((m) => !co.has(m.nhom_bo_tro)).map((m) => [m.case_id, 'giu_bo_tro', m.nhom_bo_tro, 'Giữ bổ trợ: PA đã được sửa', p.userId, nowIso()]));
}

/**
 * PR-CT2 (§8, Quyết định 4): huỷ bổ trợ Final CHƯA AI ĐỤNG (nơi gọi đã lọc) — THEO LÔ, số câu cố định mỗi lô (Turso ≤ 200 câu mỗi lần ghi).
 * Case do lần sinh này mở (mốc `opened`) và không còn PA sống khác → hệ thống đóng ("Đổi quyết định lộ trình", `dongCaseHeThongLo`); Case khác nhận PA
 * (Giữa khoá) → chỉ huỷ PA nhóm + xoá mốc Final `repeat`; Case do lần sinh mở mà còn PA sống khác → huỷ PA nhóm, GIỮ mốc `opened`.
 * Xoá Mini Test, chuông "Mang theo", dòng Hành trình của lần sinh. Trong tx nơi gọi.
 */
function huyBoTroFinal(p: Principal, classId: number, mts: readonly { id: number; student_id: number; tu_attempt_id: number; nhom_bo_tro: string }[], homNay: string): void {
  if (!mts.length) return;
  const conn = db();
  const nhom = mts.map((m) => m.nhom_bo_tro);
  const cs: { id: number; nhom: string; mo: number; khac: number }[] = [];
  theoLo(nhom, (lo, ph) => {
    cs.push(...conn.prepare(
      `SELECT DISTINCT iv.case_id AS id, iv.nhom_bo_tro AS nhom,
              EXISTS (SELECT 1 FROM case_milestones mm WHERE mm.case_id = iv.case_id AND mm.kind = 'opened'
                        AND mm.dedup_key = 'cuoi-khoa:' || substr(iv.nhom_bo_tro, 4) || ':' || iv.case_id) AS mo,
              EXISTS (SELECT 1 FROM case_interventions k WHERE k.case_id = iv.case_id AND k.status IN ('planned', 'started') AND COALESCE(k.nhom_bo_tro, '') != iv.nhom_bo_tro) AS khac
         FROM case_interventions iv WHERE iv.nhom_bo_tro IN (${ph}) AND iv.status = 'started'`,
    ).all(...lo) as any[]);
  });
  const dong = dongCaseHeThongLo({ actorUserId: p.userId, reason: 'doi_quyet_dinh', on: homNay, caseIds: cs.filter((c) => c.mo && !c.khac).map((c) => c.id) });
  theoLo(nhom, (lo, ph) => {
    /* Mọi PA của nhóm (kể cả PA vừa huỷ theo Case đóng ở trên) rời nhóm: sinh lại dùng lại khoá `mt:{lượt}`, việc / thẻ Mini Test lấy MIN Case trên nhóm. */
    conn.prepare(`UPDATE case_interventions SET status = 'cancelled', closed_reason = 'system_closed', nhom_bo_tro = NULL, updated_at = ? WHERE nhom_bo_tro IN (${ph})`)
      .run(nowIso(), ...lo);
    conn.prepare(`DELETE FROM notifications WHERE kind = 'bo_tro_mien_phi' AND (${lo.map(() => 'dedup_key LIKE ?').join(' OR ')})`)
      .run(...lo.map((n) => `bo-tro-mien-phi:${n.slice(3)}:%`));
  }, THAM_SO_TOI_DA - 1);
  const giu = cs.filter((c) => !c.mo);   // Case Giữa khoá nhận PA: mốc `repeat` của lần sinh
  theoLo(giu.map((c) => `cuoi-khoa:${c.nhom.slice(3)}:${c.id}`), (lo, ph) => { conn.prepare(`DELETE FROM case_milestones WHERE dedup_key IN (${ph})`).run(...lo); });
  dongBoTrangThaiCaseLo(cs.filter((c) => !dong.includes(c.id)).map((c) => c.id));   // Case còn mở (Case Giữa khoá / có PA khác) — theo lô
  theoLo(mts.map((m) => m.id), (lo, ph) => { conn.prepare(`DELETE FROM mini_test WHERE id IN (${ph})`).run(...lo); });
  theoLo(mts.map((m) => `bo-tro-final:${m.student_id}:${m.tu_attempt_id}`), (lo, ph) => { conn.prepare(`DELETE FROM journey_events WHERE dedup_key IN (${ph})`).run(...lo); });
  writeAudit({
    actorUserId: p.userId, action: 'cuoi_khoa.bo_tro_huy', entityType: 'class', entityId: classId,
    after: { hocVien: mts.map((m) => m.student_id), miniTest: mts.map((m) => m.id), caseDong: dong },
  });
}

/**
 * Q30-4: điểm Cuối khoá nhập ĐỦ sau khi em đã chuyển đi — áp luật ở lộ trình MỚI của em (PA bổ trợ, Mini Test, Trao đổi với PH). Gọi cuối `refreshRegularOutcome`.
 * Hướng suy từ nơi em đang học: FT → sang FT · cùng chương trình → học lại · còn lại → lên. Chạy lặp không sinh trùng (Mini Test UNIQUE, Case theo khoá).
 */
export function capNhatCuoiKhoaSauChuyen(p: Principal, a: { id: number; student_id: number; class_id: number | null }): void {
  if (!a.class_id) return;
  const conn = db();
  if (conn.prepare(`SELECT 1 FROM enrollments WHERE student_id = ? AND class_id = ? AND status = 'active'`).get(a.student_id, a.class_id)) return;   // còn học lớp này — việc của lúc chuyển
  if (!conn.prepare(`SELECT 1 FROM enrollments WHERE student_id = ? AND class_id = ? AND status = 'transferred'`).get(a.student_id, a.class_id)) return;
  const dang = conn.prepare(
    `SELECT e.class_id, e.started_at, c.is_fast_track, c.programme_code FROM enrollments e JOIN classes c ON c.id = e.class_id
      WHERE e.student_id = ? AND e.status = 'active' ORDER BY e.id DESC LIMIT 1`,
  ).get(a.student_id) as any;
  const tu = conn.prepare('SELECT programme_code FROM classes WHERE id = ?').get(a.class_id) as any;
  if (!dang) return;
  const huong = dang.is_fast_track ? 'fast_track' : dang.programme_code === tu?.programme_code ? 'hoc_lai' : 'len_lop';
  /* PR-S5F-a: điểm nhập muộn → PA bổ trợ + Mini Test tính từ HÔM NAY (không từ ngày chuyển — nếu không thì quá hạn ngay khi vừa tạo). */
  const homNay = demoToday();
  const ngay = dang.started_at && dang.started_at > homNay ? dang.started_at : homNay;
  sauChuyenCuoiKhoa(p, [{ sid: a.student_id, fromClassId: a.class_id, toClassId: dang.class_id, toFt: !!dang.is_fast_track, huong, ngay }]);
}

// ==================================================================== Mini Test (§6.3, T47, T61, M-05, K1-41)


/**
 * OV-11c (CV-4): PA GIỮ Mini Test (`PA_GIU_MINI_TEST`) ở LẦN GHI CUỐI mà Mini Test còn chờ → bỏ dòng Kết quả PA (việc là "Ghi Mini Test", cùng form Kết quả cuối).
 * PA khác của bộ vẫn là việc Kết quả của người dạy PA đó (Đợt 11 · Việc 7).
 * Các tuần giữa vẫn là việc Kết quả PA (Mini Test tạo cùng lúc PA). Một hàm cho Công việc và chỉ số `pa-can-cap-nhat`; chỉ hỏi khi có PA bổ trợ trong tập.
 */
export function boKetQuaChoMiniTest<T extends { id: number; kind: string; nhom_bo_tro: string | null; followup_due?: string | null; action_due: string | null }>(
  rows: readonly T[], today: string,
): (pa: T) => boolean {
  const nhom = [...new Set(rows.filter((r) => r.kind === 'bo_tro_mien_phi' && r.nhom_bo_tro).map((r) => r.nhom_bo_tro as string))];
  if (!nhom.length) return () => false;
  const cho = new Set<number>();
  theoLoJson(nhom, (json) => {
    for (const r of db().prepare(`SELECT ${PA_GIU_MINI_TEST('m.nhom_bo_tro')} AS pa FROM mini_test m WHERE ${MINI_TEST_CHO_SQL()} AND nhom_bo_tro IN (${DS_JSON})`).all(json) as any[]) cho.add(r.pa as number);
  });
  return (r) => cho.has(r.id)
    && laLanGhiCuoi({ preset: true, followupDue: r.followup_due ?? null, actionDue: r.action_due ?? null, mienPhi: r.kind === 'bo_tro_mien_phi' }, today);
}

/** Kiểm đầu vào Mini Test: 0–100 (lưu 0–1), ngày ≤ hôm nay và không trước `ngày dự kiến − 14`. */
export function kiemMiniTest(mt: { ngay_du_kien: string }, x: { tyLe?: unknown; ngay?: unknown; dung?: unknown; tong?: unknown }): { tyLe: number; ngay: string; dung: number | null; tong: number | null } {
  /* N126 ㉓: có số câu (đúng / tổng) thì % tính ở đây từ số câu — không tin % gửi kèm; không có → % như cũ (form Kết quả cuối, web cũ). */
  const coCau = x.dung != null || x.tong != null;
  const nguyen = (v: unknown) => (typeof v === 'number' ? v : typeof v === 'string' && /^\d+$/.test(v.trim()) ? Number(v) : NaN);
  const dung = coCau ? nguyen(x.dung) : null;
  const tong = coCau ? nguyen(x.tong) : null;
  if (coCau && !(Number.isInteger(tong) && tong! >= 1 && tong! <= 500 && Number.isInteger(dung) && dung! >= 0 && dung! <= tong!)) {
    throw badRequest('Mini Test: số câu đúng từ 0 đến tổng số câu (tổng 1–500).');
  }
  const pt = coCau ? null : typeof x.tyLe === 'string' && x.tyLe.trim() !== '' ? Number(x.tyLe.replace(',', '.')) : x.tyLe;
  if (!coCau && (typeof pt !== 'number' || !Number.isFinite(pt) || pt < 0 || pt > 100)) throw badRequest('Mini Test (%) phải là số từ 0 đến 100.');
  if (!isIsoDate(x.ngay)) throw badRequest('Ngày làm Mini Test không hợp lệ.');
  if (x.ngay > demoToday()) throw badRequest('Không ghi được ngày làm Mini Test ở tương lai.');
  /* RKC-4a: ngày làm thật có thể sớm — nhắc + xác nhận, không chặn (ngày tương lai vẫn chặn: dữ liệu không thể đúng). */
  if (x.ngay < addDays(mt.ngay_du_kien, -14)) canXacNhan('Ngày làm Mini Test sớm hơn ngày dự kiến hơn 14 ngày — vẫn lưu?', undefined, 'Vẫn lưu');
  /* rà #2531: tỉ lệ = đúng / tổng TRỰC TIẾP (không qua %) — điểm đúng ngưỡng không lệch 1 ulp khi so `nguongMiniTest`. */
  return { tyLe: coCau ? dung! / tong! : (pt as number) / 100, ngay: x.ngay, dung, tong };
}

/**
 * OV-11c (CV-13): kết quả Case khi Mini Test đạt = ĐÚNG mức GV vừa chọn ở Kết quả cuối — hai bảng mã khác nghĩa: kết quả PA `improved` = "Tiến bộ rõ"
 * → Case `much_better`; PA `partial` → Case `improved` ("Tiến bộ một phần"). Không có mức (ghi Mini Test ở hồ sơ) hay mức khác → "Tiến bộ một phần".
 */
const caseTuMucPa = (muc: string | null | undefined): 'much_better' | 'improved' => (muc === 'improved' ? 'much_better' : 'improved');

/** Chốt Case bằng hệ thống (Mini Test ≥ 70%): chỉ khi MỌI PA của Case đã khép. Trả true nếu đã đóng. */
function hoanThanhCaseMiniTest(conn: any, caseId: number, p: Principal, ghiChu: string, ngayDong: string, mucPa?: string | null): boolean {
  const con = conn.prepare(`SELECT 1 FROM case_interventions WHERE case_id = ? AND status IN ('planned', 'started')`).get(caseId);
  if (con) return false;
  const kq = caseTuMucPa(mucPa);
  conn.prepare(
    `UPDATE sos_cases SET outcome = ?, outcome_note = ?, outcome_decision = 'end', outcome_by = ?, outcome_at = ?, status = 'done', closed_by = ?, closed_at = ?,
            disposition = COALESCE(disposition, 'action'), updated_at = ? WHERE id = ? AND status != 'done'`,
  ).run(kq, ghiChu, p.userId, nowIso(), p.userId, ngayDong, nowIso(), caseId);
  addMilestone({ caseId, kind: 'closed', occurredOn: ngayDong, note: `${CASE_OUTCOME_LABEL[kq]} — ${ghiChu}`, createdBy: p.userId, dedupKey: `outcome:${caseId}:${ngayDong}:end` });
  return true;
}

/**
 * GHI MINI TEST — MỘT hàm cho mọi đường (K1-41). Chạy TRONG tx của nơi gọi (`updateResult` lần ghi cuối, hoặc `ghiMiniTest`).
 * ≥ 70% → mọi Case của nhóm tự Hoàn thành (Q5). < 70% → Case để mở, thẻ Báo QL cho Head (thông báo do `taoYeuCau`; N108 bỏ Xét lại lộ trình). Trả `dat`.
 */
export function ghiMiniTestTrongTx(conn: any, p: Principal, mt: any, x: { tyLe: number; ngay: string; dung?: number | null; tong?: number | null }, mucPa?: string | null): { dat: boolean } {
  const luc = nowIso();
  conn.prepare('UPDATE mini_test SET ty_le = ?, ngay_lam = ?, ghi_boi = ?, ghi_luc = ?, so_cau_dung = ?, so_cau_tong = ? WHERE id = ?')
    .run(x.tyLe, x.ngay, p.userId, luc, x.dung ?? null, x.tong ?? null, mt.id);
  const nguongMt = nguongMiniTest(luc);   // QTV2-BAND: bản tại lúc ghi (cùng `ghi_luc`)
  const dat = x.tyLe >= nguongMt;
  const ptNguong = chuPhanTram(nguongMt * 100);
  const cases = (conn.prepare(
    `SELECT DISTINCT sc.id FROM case_interventions iv JOIN sos_cases sc ON sc.id = iv.case_id WHERE iv.nhom_bo_tro = ? AND sc.status != 'done' AND ${HV_CUA_CASE()} = ?`,
  ).all(mt.nhom_bo_tro, mt.student_id) as any[]).map((r) => r.id as number);
  const phanTram = chuPtMt(x.tyLe);   // rà #2542: cắt 0,1 như web (69,98 % → "69,9", không "70")
  if (dat) {
    for (const id of cases) hoanThanhCaseMiniTest(conn, id, p, `Mini Test ${phanTram} ≥ ${ptNguong}`, x.ngay, mucPa);
    chotYeuCau(conn, { loai: 'bao_len_mini_test', doiTuongLoai: 'mini_test', doiTuongId: mt.id }, 'tu_dong', { lyDo: 'Mini Test đã đạt' });
  }   // < ngưỡng: Case để mở (N206 Q1: bỏ thẻ Báo Head)
  writeAudit({ actorUserId: p.userId, action: 'cuoi_khoa.mini_test', entityType: 'student', entityId: mt.student_id, after: { miniTestId: mt.id, tyLe: x.tyLe, ngay: x.ngay, dat } });
  return { dat };
}

/** Đợt 11 · Việc 7: PA của bộ khép SAU khi Mini Test đã ghi → đạt thì Case của PA này hoàn thành như lúc ghi Mini Test (Case còn PA chạy thì chưa). */
export function hoanThanhCaseMiniTestDaDat(conn: any, p: Principal, iv: { case_id: number; nhom_bo_tro: string }, sid: number, ngay: string, mucPa: string): void {
  const mt = conn.prepare('SELECT ty_le, ghi_luc, ngay_lam FROM mini_test WHERE nhom_bo_tro = ? AND student_id = ? AND ty_le IS NOT NULL').get(iv.nhom_bo_tro, sid) as any;
  const nguong = mt ? nguongMiniTest(mt.ghi_luc ?? mt.ngay_lam) : 1;
  if (mt && mt.ty_le >= nguong) hoanThanhCaseMiniTest(conn, iv.case_id, p, `Mini Test ${chuPtMt(mt.ty_le)} ≥ ${chuPhanTram(nguong * 100)}`, ngay, mucPa);
}

/**
 * Ghi / sửa Mini Test ngoài form "Ghi kết quả cuối" (đường hồ sơ HV). Ghi lần đầu: người dạy của nhóm · GVCN lớp đang học · người giữ việc (PR-CT2) · QL — PA còn
 * chạy giữ nguyên, mỗi người dạy ghi Kết quả PA của mình (Đợt 11 · Việc 7). OV-7a (thay Q12): SỬA Mini Test đã ghi — cùng những người ghi được (`quyenGhiMiniTest`), máy tính lại như lần ghi đầu: PA bổ trợ giữ khép;
 * từ ≥ 70% xuống < 70% thì Case do Mini Test đóng mở lại + thẻ Báo QL; ngược lại Case Hoàn thành + thẻ tự đóng (`ghiMiniTestTrongTx`).
 */
export function ghiMiniTest(p: Principal, miniTestId: number, input: { tyLe?: unknown; ngay?: unknown; dung?: unknown; tong?: unknown; lyDo?: unknown }) {
  const conn = db();
  const mt = conn.prepare('SELECT * FROM mini_test WHERE id = ?').get(miniTestId) as any;
  if (!mt) throw notFound('Không tìm thấy Mini Test.');
  const daGhi = mt.ty_le !== null;
  if (!quyenGhiMiniTest(p, mt)) throw loi(403, 'Bạn không có quyền {x} Mini Test của học viên này — người dạy PA, GVCN, Head hoặc Admin ghi được.', { x: daGhi ? 'sửa' : 'ghi' });
  const v = kiemMiniTest(mt, input);
  const lyDo = String(input.lyDo ?? '').trim();
  /* T7 (PR-MTa): sửa điểm Mini Test đã ghi — lý do tuỳ chọn (như sửa điểm Test). Rà chặn cứng ①: chụp mọi dòng lần lưu đổi (`ghi_dao`) → trả `dao`,
     web có Hoàn tác (`hoanTacMiniTest`): lần ghi đầu về "chưa ghi" (Case / thẻ Báo Head về như trước), lần sửa về số cũ. */
  return tx(() => {
    const { kq, g } = chayCoChup(conn, dongChupMiniTest(mt), () => ghiMiniTestGoc(conn, p, mt, v, daGhi, lyDo));
    return g.rong ? kq : { ...kq, dao: luuGhiDao(conn, { loai: LOAI_MINI_TEST, bang: 'mini_test', id: mt.id, nguoi: p.userId, ghi: g }) };
  });
}

const LOAI_MINI_TEST = 'mini_test';
/** Dòng một lần ghi / sửa Mini Test có thể đổi: Mini Test · PA + Case của bộ (Hoàn thành / mở lại) · mốc Case · thẻ Báo Head + chuông của thẻ. */
function dongChupMiniTest(mt: { id: number; student_id: number; nhom_bo_tro: string }): DongChup[] {
  const caseNhom = `SELECT iv.case_id FROM case_interventions iv JOIN sos_cases sc ON sc.id = iv.case_id WHERE iv.nhom_bo_tro = ? AND ${HV_CUA_CASE()} = ?`;
  const the = `loai = 'bao_len_mini_test' AND doi_tuong_loai = 'mini_test' AND doi_tuong_id = ?`;
  return [
    { bang: 'mini_test', dk: 'id = ?', args: [mt.id], k: 'sua' },
    { bang: 'sos_cases', dk: `id IN (${caseNhom})`, args: [mt.nhom_bo_tro, mt.student_id], k: 'sua' },
    { bang: 'case_interventions', dk: `case_id IN (${caseNhom})`, args: [mt.nhom_bo_tro, mt.student_id], k: 'sua' },
    { bang: 'case_milestones', dk: `case_id IN (${caseNhom})`, args: [mt.nhom_bo_tro, mt.student_id], k: 'ca' },
    { bang: 'sos_case_history', dk: `case_id IN (${caseNhom})`, args: [mt.nhom_bo_tro, mt.student_id], k: 'them' },
    { bang: 'yeu_cau_duyet', dk: the, args: [mt.id], k: 'ca' },
    { bang: 'notifications', dk: `entity_type = 'yeu_cau_duyet' AND entity_id IN (SELECT id FROM yeu_cau_duyet WHERE ${the})`, args: [mt.id], k: 'them' },
  ];
}

/** POST /mini-test/hoan-tac { dao } — rà chặn cứng ①: chỉ người vừa lưu, trong `HOAN_TAC_PHUT` phút; có thay đổi sau đó → 409 nói sửa trực tiếp. */
export function hoanTacMiniTest(p: Principal, daoVao: unknown) {
  const conn = db();
  const g = conn.prepare('SELECT * FROM ghi_dao WHERE id = ? AND loai = ?').get(Number(daoVao), LOAI_MINI_TEST) as BanGhiDao | undefined;
  if (!g) throw notFound('Không còn bản ghi để hoàn tác.');
  if (g.nguoi !== p.userId) throw loi(403, 'Chỉ người vừa lưu Mini Test hoàn tác được — người khác bấm Sửa ở dòng Mini Test.');
  if (Date.now() - Date.parse(g.luc) > HOAN_TAC_PHUT * 60_000) throw loi(409, 'Đã quá {n} phút — bấm Sửa ở dòng Mini Test để đổi lại.', { n: HOAN_TAC_PHUT });
  /* Rà #2601 (PTA): còn quyền ghi / sửa Mini Test này LÚC HOÀN TÁC (vd vừa mất phân công thì không đảo được). */
  const mt = conn.prepare('SELECT id, student_id, nhom_bo_tro FROM mini_test WHERE id = ?').get(g.doi_tuong_id) as any;
  if (!mt || !quyenGhiMiniTest(p, mt)) throw loi(403, 'Bạn không có quyền {x} Mini Test của học viên này — người dạy PA, GVCN, Head hoặc Admin ghi được.', { x: 'sửa' });
  tx(() => {
    daoLai(conn, g, p.userId);
    writeAudit({ actorUserId: p.userId, action: 'cuoi_khoa.mini_test_hoan_tac', entityType: 'mini_test', entityId: g.doi_tuong_id, after: { dao: g.id } });
  });
  return { ok: true as const };
}

/** Phần ghi của `ghiMiniTest` (trong tx + bản chụp của nơi gọi). */
function ghiMiniTestGoc(conn: any, p: Principal, mt: any, v: ReturnType<typeof kiemMiniTest>, daGhi: boolean, lyDo: string) {
  if (daGhi && mt.ty_le >= nguongMiniTest(mt.ghi_luc ?? mt.ngay_lam)) {
    daoCaseMiniTest(conn, p, mt, v);
  }
  const kq = ghiMiniTestTrongTx(conn, p, mt, v);
  if (daGhi) writeAudit({ actorUserId: p.userId, action: 'cuoi_khoa.mini_test', entityType: 'student', entityId: mt.student_id, entityLabel: 'Sửa Mini Test', before: { tyLe: mt.ty_le, ngay: mt.ngay_lam, dung: mt.so_cau_dung, tong: mt.so_cau_tong }, after: { tyLe: v.tyLe, ngay: v.ngay, dung: v.dung, tong: v.tong, lyDo } });
  return { id: mt.id, tyLe: v.tyLe, ngay: v.ngay, dung: v.dung, tong: v.tong, dat: kq.dat };
}

/** Ai ghi / sửa được Mini Test: QL trong phạm vi · Admin chi nhánh (N324) · người dạy của nhóm · GVCN lớp em đang học · người giữ việc (PR-CT2). Hồ sơ HV dùng chung (`coTheSua`). */
export function quyenGhiMiniTest(p: Principal, mt: { id: number; student_id: number; nhom_bo_tro: string }): boolean {
  const conn = db();
  const lop = (conn.prepare(`SELECT class_id FROM enrollments WHERE student_id = ? AND status = 'active' ORDER BY id DESC LIMIT 1`).get(mt.student_id) as any)?.class_id ?? null;
  return can(p, PERMISSIONS.REQUEST_APPROVE, { studentId: mt.student_id, classId: lop ?? undefined })
    || laAdminCua(p, { studentId: mt.student_id, classId: lop ?? undefined })
    || !!conn.prepare(`SELECT 1 FROM case_interventions iv JOIN sos_cases sc ON sc.id = iv.case_id WHERE iv.nhom_bo_tro = ? AND iv.performer_user_id = ? AND ${HV_CUA_CASE()} = ? LIMIT 1`).get(mt.nhom_bo_tro, p.userId, mt.student_id)
    || (lop ? isCoreTeacherOf(p, lop) : false)
    || nguoiGiuMotMiniTest(conn, mt, lop) === p.userId;
}

/**
 * OV-7a: sửa Mini Test đã ĐẠT — đảo hệ quả của lần đạt trước. Vẫn đạt: Case do Mini Test đóng đổi chữ / ngày theo % mới. Xuống dưới 70%: Case đó MỞ LẠI
 * (mốc đóng cũ đổi khoá, thêm mốc mở lại) để `ghiMiniTestTrongTx` tạo thẻ Báo QL như lần ghi đầu. Case đóng vì lý do khác không đụng.
 */
function daoCaseMiniTest(conn: any, p: Principal, mt: any, x: { tyLe: number; ngay: string }): void {
  const ds = conn.prepare(
    `SELECT DISTINCT sc.id, sc.closed_at FROM case_interventions iv JOIN sos_cases sc ON sc.id = iv.case_id
      WHERE iv.nhom_bo_tro = ? AND sc.status = 'done' AND sc.outcome_note LIKE 'Mini Test %≥ %' AND ${HV_CUA_CASE()} = ?`,
  ).all(mt.nhom_bo_tro, mt.student_id) as { id: number; closed_at: string }[];
  if (!ds.length) return;
  const now = nowIso();
  const nguongMt = nguongMiniTest(nowIso());   // sửa = ghi lại bây giờ
  if (x.tyLe >= nguongMt) {
    const ghiChu = `Mini Test ${chuPtMt(x.tyLe)} ≥ ${chuPhanTram(nguongMt * 100)}`;
    for (const c of ds) {
      conn.prepare('UPDATE sos_cases SET outcome_note = ?, closed_at = ?, updated_at = ? WHERE id = ?').run(ghiChu, x.ngay, now, c.id);
      conn.prepare(`UPDATE case_milestones SET note = ?, occurred_on = ?, dedup_key = ? WHERE dedup_key = ?`)
        .run(`Tiến bộ — ${ghiChu}`, x.ngay, `outcome:${c.id}:${x.ngay}:end`, `outcome:${c.id}:${c.closed_at}:end`);
    }
    return;
  }
  for (const c of ds) {
    conn.prepare(`UPDATE sos_cases SET status = 'open', outcome = NULL, outcome_note = NULL, outcome_decision = NULL, outcome_by = NULL, outcome_at = NULL,
                   closed_by = NULL, closed_at = NULL, updated_at = ? WHERE id = ?`).run(now, c.id);
    conn.prepare(`UPDATE case_milestones SET dedup_key = dedup_key || ? WHERE case_id = ? AND kind = 'closed' AND dedup_key IS NOT NULL`).run(`:mo-lai:${now}`, c.id);
    conn.prepare(`INSERT INTO case_milestones (case_id, kind, occurred_on, note, created_by, created_at, dedup_key) VALUES (?, 'reopened', ?, ?, ?, ?, ?)`)
      .run(c.id, demoToday(), `Mini Test sửa còn ${chuPtMt(x.tyLe)}`, p.userId, now, `reopen:${c.id}:${now}`);
    conn.prepare(`INSERT INTO sos_case_history (case_id, field, old_value, new_value, actor_user_id, created_at) VALUES (?, 'status', 'done', 'open', ?, ?)`).run(c.id, p.userId, now);
  }
  dongBoTrangThaiCaseLo(ds.map((c) => c.id));
}

/** Mini Test của các em (theo lộ trình mới), MỘT câu — cho hồ sơ HV, việc, Excel. */
export function miniTestCuaHocVien(sids: readonly number[]): Map<number, { id: number; cycleId: number; nhom: string; soBuoi: number; ngayDuKien: string; han: string; tyLe: number | null; ngayLam: number | string | null; ghiLuc: string | null; dung: number | null; tong: number | null; khongLam: string | null }> {
  const out = new Map<number, any>();
  theoLo([...sids], (lo, ph) => {
    for (const r of db().prepare(`SELECT * FROM mini_test WHERE student_id IN (${ph}) ORDER BY id`).all(...lo) as any[]) {
      out.set(r.student_id, { id: r.id, cycleId: r.cycle_id, nhom: r.nhom_bo_tro, soBuoi: r.so_buoi, ngayDuKien: r.ngay_du_kien, han: r.han, tyLe: r.ty_le, ngayLam: r.ngay_lam, ghiLuc: r.ghi_luc ?? null, dung: r.so_cau_dung ?? null, tong: r.so_cau_tong ?? null, khongLam: r.khong_lam ?? null });
    }
  });
  return out;
}

// ==================================================================== Kết luận lên FT (T49, §6.4)

/**
 * QL đánh dấu Đạt / Không đạt kỳ vọng đầu ra của em BE/ELE lên FT (BE IELTS 4.0 · ELE 4.5–5.0). CHỈ `request.approve` trong phạm vi chi nhánh của em.
 * Ghi ở `lo_trinh_tiep_theo` (em × lớp BE/ELE cũ) — đánh dấu được cả SAU khi đã sang FT; lúc đó `trung_tam` tạo Case Tutor NGAY. Đổi từ `trung_tam`
 * sang khác sau khi đã tạo → KHÔNG xoá Case (GV tự xử lý) — `luuY` nói rõ.
 */
export function ghiKetLuanFt(p: Principal, sid: number, input: { dat?: unknown; nguyenNhan?: unknown; mon?: unknown; ghiChu?: unknown; tutor?: unknown; /** Đợt 71h: kết luận lúc mở. */ cu?: unknown }) {
  const conn = db();
  if (!conn.prepare('SELECT 1 FROM students WHERE id = ?').get(sid)) throw notFound('Không tìm thấy học viên.');
  if (!can(p, PERMISSIONS.REQUEST_APPROVE, { studentId: sid })) throw forbidden('Chỉ Head mới đánh được Kỳ vọng.');
  /*
   * PR-KV (§3): cùng điều kiện với panel cả lớp — em có điểm MT0 ở lớp BE/ELE, và có lệnh Lên FT (chờ / đã chuyển) từ lớp đó hoặc đã lên FT
   * từ lớp đó (Lộ trình tiếp theo đã áp). Không còn đòi bài Final Test. Lớp BE/ELE = lớp nguồn của lệnh Lên FT mới nhất, không có thì lớp BE/ELE
   * của Lộ trình tiếp theo đã áp (em đang ở FT). OV-11d (HV-17): bỏ nhánh "lớp đang học" — em BE → ELE (không lên FT) không có Kết quả đầu ra.
   */
  const nguon = conn.prepare(
    `SELECT x.class_id, x.programme_code, x.ft_class, x.tuan FROM (
       SELECT l.lop_nguon_id AS class_id, c.programme_code, CASE WHEN l.trang_thai = 'da_chuyen' THEN l.lop_dich_id END AS ft_class, 0 AS uu, l.id AS k, l.tuan_bat_dau AS tuan
         FROM lenh_chuyen_lop l JOIN classes c ON c.id = l.lop_nguon_id
        WHERE l.student_id = ? AND l.huong = 'fast_track' AND l.trang_thai IN ('cho', 'da_chuyen') AND c.programme_code IN ('FOU', 'BE', 'ELE')
       UNION ALL
       SELECT lt.class_id, c.programme_code, (SELECT e.class_id FROM enrollments e JOIN classes f ON f.id = e.class_id
                                                WHERE e.student_id = lt.student_id AND e.status = 'active' AND f.is_fast_track = 1 ORDER BY e.id DESC LIMIT 1), 2, lt.id, NULL
         FROM lo_trinh_tiep_theo lt JOIN classes c ON c.id = lt.class_id
        WHERE lt.student_id = ? AND lt.huong = 'fast_track' AND lt.da_ap_dung_luc IS NOT NULL AND c.programme_code IN ('FOU', 'BE', 'ELE')
     ) x ORDER BY x.uu, x.k DESC LIMIT 1`,
  ).get(sid, sid) as any;
  if (!nguon) throw badRequest('Chỉ HV lên FT từ lớp FOU/BE/ELE mới có Kỳ vọng.');
  const lopBeEle = nguon.class_id as number, ftClass = (nguon.ft_class ?? null) as number | null;
  /** Đợt 71h: người khác đã chốt khác đi từ lúc mở (`cu` ≠ bản đang lưu) thì hỏi trước khi ghi đè; trang cũ và Hoàn tác không gửi `cu`. */
  const hoiNeuTrung = (moi: unknown) => {
    if (input.cu === undefined) return;
    const r = conn.prepare(`SELECT lt.*, u.full_name AS ai FROM lo_trinh_tiep_theo lt LEFT JOIN users u ON u.id = lt.updated_by WHERE lt.student_id = ? AND lt.class_id = ?`).get(sid, lopBeEle) as any;
    /* So với cái người dùng đang thấy: MT0 đạt mốc thì là Đạt, dù bản lưu cũ ghi Không đạt. */
    const luu = ketLuanCuaDong(r).ketLuanFt, kl = ketLuanKyVong(luu && luu.dat !== null ? luu : null, goiY), nay = khoaKetLuan(kl);
    if (khoaKetLuan(input.cu) === nay || khoaKetLuan(moi) === nay) return;
    /* Người và giờ chốt đọc ở nhật ký: `updated_by` của dòng đổi cả khi sửa cột khác. Lần chốt cả lớp trước đợt này không ghi HV nào thì mới dùng `updated_by`. */
    const chot = conn.prepare(`SELECT a.actor_user_id AS id, a.created_at AS luc, u.full_name AS ai FROM audit_logs a LEFT JOIN users u ON u.id = a.actor_user_id
       WHERE (a.entity_type = 'student' AND a.entity_id = ?1 AND a.action IN ('cuoi_khoa.ket_luan_ft', 'cuoi_khoa.ky_vong_hoan_tac'))
          OR (a.entity_type = 'class' AND a.entity_id = ?2 AND a.action IN ('cuoi_khoa.ky_vong_lop', 'cuoi_khoa.ky_vong_hoan_tac') AND EXISTS (SELECT 1 FROM json_each(a.after_json, '$.hv') h WHERE h.value = ?1))
       ORDER BY a.id DESC LIMIT 1`).get(sid, lopBeEle) as { id: number | null; luc: string; ai: string | null } | undefined;
    if (chot?.id === p.userId) return;   // chính mình vừa chốt (ở tab khác)
    const kq = !nay ? 'chưa chốt' : kl!.dat ? 'Đạt' : ['Không đạt', kl!.nguyenNhan === 'hoc_sinh' ? 'Học viên' : 'Trung tâm', kl!.mon.map((k) => tenMonNgan(nguon.programme_code, k)).join(', '), kl!.ghiChu].filter(Boolean).join(' · ');
    canXacNhan('{ten} vừa đổi Kỳ vọng lúc {luc}: {kq} — ghi đè bằng kết luận của bạn?', { ten: (chot ?? r)?.ai ?? O_TRONG, luc: chot ? gioVnHm(chot.luc) : r ? gioVnHm(r.updated_at) : '', kq }, 'Ghi đè', { khong: 'Giữ bản đó' });
  };
  /* R2 C11 (rà 24/11): `dat: null` = BỎ kết luận (về "chưa kết luận" như trước lần đánh đầu) — Hoàn tác của Đạt / Không đạt. Case Kỳ vọng đã tạo giữ nguyên (GV tự xử lý). */
  if (input.dat === null) {
    return tx(() => {
      const dong = conn.prepare("SELECT ky_vong_dat FROM lo_trinh_tiep_theo WHERE student_id = ? AND class_id = ?").get(sid, lopBeEle) as any;
      if (!dong || dong.ky_vong_dat === null) return { dat: null, nguyenNhan: null, mon: [], ghiChu: null, taoCaseTutor: 0, luuY: null };
      conn.prepare("UPDATE lo_trinh_tiep_theo SET ky_vong_dat = NULL, ky_vong_nguyen_nhan = NULL, ky_vong_mon = NULL, ky_vong_ghi_chu = NULL, ky_vong_tutor = NULL, updated_by = ?, updated_at = ? WHERE student_id = ? AND class_id = ?")
        .run(p.userId, nowIso(), sid, lopBeEle);
      /* VH3 #5: bỏ kết luận → Case Kỳ vọng máy tạo chưa ghi nhận huỷ theo (đã ghi nhận → giữ, báo). */
      const { huy, giu } = huyCaseKyVongKhongCon(p.userId, [{ sid, dat: true, nguyenNhan: null, mon: [] }]);
      viecPhKetLuanFt(p, lopBeEle, [{ sid, dat: null }]);   // N178: bỏ kết luận → việc Trao đổi với PH còn mở dừng
      writeAudit({ actorUserId: p.userId, action: "cuoi_khoa.ket_luan_ft", entityType: "student", entityId: sid, after: { dat: null, huyCase: huy } });
      return { dat: null, nguyenNhan: null, mon: [], ghiChu: null, taoCaseTutor: 0, huyCase: huy, luuY: luuYGiuCaseKyVong(giu) };
    });
  }
  const goiY = mt0TheoLop([{ sid, lop: lopBeEle, ct: nguon.programme_code }]).get(sid)?.goiY ?? null;
  /* N22 ② (P9b): MT0 quá tuần muộn nhất vẫn < 3 band → QL tự đánh (cùng luật trang Cuối khoá — `emKyVong.moTay`). */
  if (!goiY) {
    /* Một em: tuần muộn nhất theo lệnh Lên FT (em lên FT qua Lộ trình tiếp theo đã áp không có lệnh → theo tuần Final lớp BE/ELE). */
    const muonNhat = tuanMuonNhatMt0({ tuanBatDauFt: nguon.tuan ?? null, tuanCuoiKhoa: tuanFinalCuaLop(lopBeEle) });
    if (!muonNhat || demoToday() <= addDays(muonNhat, 6)) throw badRequest(CHO_MT0);
  }
  if (typeof input.dat !== 'boolean') throw badRequest('Chọn Đạt hoặc Không đạt.');
  if (!input.dat && goiY?.dat) throw loi(400, KHONG_DAT_KHI_DAT, { ten: 'Kỳ vọng' });
  /* Cùng luật dòng với panel (`kiemDongKyVong`): không gửi kỹ năng → kỹ năng MT0 dưới ngưỡng; vẫn rỗng → 400. Học viên: lý do (phương án) bắt buộc, không Case (N17). */
  const coMon = Array.isArray(input.mon) && input.mon.length > 0;
  const dong = kiemDongKyVong({ sid, dat: input.dat, nguyenNhan: input.nguyenNhan, mon: coMon ? input.mon : goiY?.monTruot ?? [], lyDo: input.ghiChu, tutor: input.tutor }, 'Kỳ vọng');
  const { dat, nguyenNhan, mon } = dong, ghiChu = dong.lyDo;
  return tx(() => {
    hoiNeuTrung({ dat, nguyenNhan, mon, ghiChu, tutor: dong.tutor ?? null });
    const now = nowIso();
    conn.prepare(
      `INSERT INTO lo_trinh_tiep_theo (student_id, class_id, huong, ky_vong_dat, ky_vong_nguyen_nhan, ky_vong_mon, ky_vong_ghi_chu, ky_vong_tutor, updated_by, created_at, updated_at)
       VALUES (?,?, 'chua_quyet', ?,?,?,?,?,?,?,?)
       ON CONFLICT(student_id, class_id) DO UPDATE SET ky_vong_dat = excluded.ky_vong_dat, ky_vong_nguyen_nhan = excluded.ky_vong_nguyen_nhan,
         ky_vong_mon = excluded.ky_vong_mon, ky_vong_ghi_chu = excluded.ky_vong_ghi_chu, ky_vong_tutor = excluded.ky_vong_tutor, updated_by = excluded.updated_by, updated_at = excluded.updated_at`,
    ).run(sid, lopBeEle, dat ? 1 : 0, nguyenNhan, mon.length ? JSON.stringify(mon) : null, ghiChu, dong.tutor ?? null, p.userId, now, now);
    const taoMoi = !dat && ftClass ? taoCaseKyVong(p, emDaSangFt([{ ...dong, fromClassId: lopBeEle, ftClassId: ftClass }])).tao : 0;
    const { huy: huyCase, giu } = huyCaseKyVongKhongCon(p.userId, [dong]);   // VH3 #5: Case máy tạo không còn cần + chưa ghi nhận → huỷ
    viecPhKetLuanFt(p, lopBeEle, [dong]);   // N178
    const ftCycle = ftClass ? (conn.prepare(`SELECT id FROM learning_cycles WHERE student_id = ? AND status = 'active' AND route IS NOT NULL ORDER BY id DESC LIMIT 1`).get(sid) as any)?.id ?? null : null;
    const daCo = ftCycle ? (conn.prepare(`SELECT COUNT(*) n FROM sos_cases WHERE student_id = ? AND cycle_id = ? AND origin_kind = 'chuyen_cap' AND title LIKE 'Kỳ vọng đầu ra%'`).get(sid, ftCycle) as any).n as number : 0;
    writeAudit({ actorUserId: p.userId, action: 'cuoi_khoa.ket_luan_ft', entityType: 'student', entityId: sid, after: { dat, nguyenNhan, mon, taoMoi, huyCase } });
    return {
      dat, nguyenNhan, mon, ghiChu, taoCaseTutor: taoMoi, huyCase,
      luuY: luuYGiuCaseKyVong(giu) ?? (!taoMoi && !dat && daCo ? 'Case Kỳ vọng đã tạo trước đó được giữ nguyên — giáo viên tự xử lý.' : null),
    };
  });
}

const CHO_MT0 = 'Chờ MT0: cần ít nhất 3 kỹ năng có điểm.';

/** OV-11d (HV-17): em có lệnh Lên FT (chờ / đã chuyển) từ lớp này, hoặc Lộ trình tiếp theo Lên FT đã áp — cùng hai nhánh nguồn của `ghiKetLuanFt`. */
export function emLenFtTu(sid: number, classId: number): boolean {
  return nho(`len-ft-tu:${sid}:${classId}`, () => !!db().prepare(
    `SELECT 1 FROM lenh_chuyen_lop WHERE student_id = ? AND lop_nguon_id = ? AND huong = 'fast_track' AND trang_thai IN ('cho', 'da_chuyen')
     UNION ALL
     SELECT 1 FROM lo_trinh_tiep_theo WHERE student_id = ? AND class_id = ? AND huong = 'fast_track' AND da_ap_dung_luc IS NOT NULL`,
  ).get(sid, classId, sid, classId));
}

/**
 * Người giữ việc "Ghi Mini Test" = người giữ Kết quả của nhóm `mt:{lượt}` (`nguoiGiuKetQua`): Người dạy của nhóm (GV cũ — GV-CU-BO-TRO, thay PR-CT2) · không có
 * → GVCN lớp em ĐANG học · không có → chủ Case. Theo lô; khoá = id Mini Test.
 */
export function nguoiGiuMiniTest(rows: readonly { id: number; nhom: string; lop: number | null; owner: number | null; nguoiDay?: number | null; chuNghi?: boolean;
  /** N83, N556: Mini Test quá hạn → người giữ LÚC HẠN (chủ Case; chưa có chủ → GVCN lớp em học lúc đó — `nguoiGiuKetQua`). */ han?: string | null; sid?: number | null }[], lucHan?: Set<number>): Map<number, number | null> {
  return nguoiGiuKetQua(rows.map((r) => ({ id: r.id, topic: null, nhomBoTro: r.nhom, classId: r.lop, ownerUserId: r.owner, chuNghi: r.chuNghi, nguoiDay: r.nguoiDay, laMiniTest: true,
    pa: { action_due: r.han ?? null, kind: 'bo_tro_mien_phi', ky_4_tuan_tu: null }, studentId: r.sid ?? null })), demoToday(), lucHan);
}

/** `nguoiGiuMiniTest` cho MỘT Mini Test (`lop` = lớp em đang học): chủ Case = MIN owner trên nhóm. */
function nguoiGiuMotMiniTest(conn: any, mt: { id: number; nhom_bo_tro: string; han?: string | null; student_id?: number | null }, lop: number | null): number | null {
  const owner = (conn.prepare(`SELECT MIN(sc.owner_user_id) AS o FROM case_interventions iv JOIN sos_cases sc ON sc.id = iv.case_id WHERE iv.nhom_bo_tro = ? AND (? IS NULL OR ${HV_CUA_CASE()} = ?)`).get(mt.nhom_bo_tro, mt.student_id ?? null, mt.student_id ?? null) as any)?.o ?? null;
  return nguoiGiuMiniTest([{ id: mt.id, nhom: mt.nhom_bo_tro, lop, owner, han: mt.han, sid: mt.student_id }]).get(mt.id) ?? null;
}

/** Người giữ việc Ghi Mini Test của nhóm `mt:{lượt}` (cùng `emConMiniTest().gv`) — để `updateResult` cho đúng người có nút ở hồ sơ HV lưu được. */
export function laNguoiGiuMiniTestCuaPa(p: Principal, iv: { nhom_bo_tro?: string | null; case_id?: number | null }): boolean {
  if (!iv.nhom_bo_tro?.startsWith('mt:')) return false;
  const conn = db();
  const mt = conn.prepare(`SELECT id, student_id, nhom_bo_tro, han FROM mini_test WHERE nhom_bo_tro = ? AND ty_le IS NULL
      AND (? IS NULL OR student_id = (SELECT ${HV_CUA_CASE()} FROM sos_cases sc WHERE sc.id = ?))`).get(iv.nhom_bo_tro, iv.case_id ?? null, iv.case_id ?? null) as any;
  if (!mt) return false;
  const lop = (conn.prepare(`SELECT class_id FROM enrollments WHERE student_id = ? AND status = 'active' ORDER BY id DESC LIMIT 1`).get(mt.student_id) as any)?.class_id ?? null;
  return nguoiGiuMotMiniTest(conn, mt, lop) === p.userId;
}

/** Em còn Mini Test CHƯA ghi (MỘT câu + người giữ theo lô): hạn, Case + PA để mở form, người giữ việc (`nguoiGiuMiniTest`). */
export function emConMiniTest(sids: readonly number[], o: { /** N131: chỉ Mini Test đã tới ngày buổi cuối (nơi SINH việc: bảng lớp) — hồ sơ HV đọc người giữ thì không lọc. */ toiLuot?: boolean } = {}): Map<number, { han: string; caseId: number | null; paId: number | null; gv: number | null }> {
  const dong: any[] = [];
  theoLoJson([...sids], (json) => {
    dong.push(...db().prepare(
      `SELECT m.id, m.student_id, m.han, m.nhom_bo_tro, ${CASE_GIU_MINI_TEST('m.nhom_bo_tro')} AS case_id, ${PA_GIU_MINI_TEST('m.nhom_bo_tro')} AS pa_id,
              MIN(sc.owner_user_id) AS owner, ${NGUOI_DAY_NHOM('m.nhom_bo_tro')} AS nguoi_day,
              (SELECT e.class_id FROM enrollments e WHERE e.student_id = m.student_id AND e.status = 'active' ORDER BY e.id DESC LIMIT 1) AS lop
         FROM mini_test m LEFT JOIN case_interventions iv ON iv.nhom_bo_tro = m.nhom_bo_tro LEFT JOIN sos_cases sc ON sc.id = iv.case_id
        WHERE ${MINI_TEST_CHO_SQL()}${o.toiLuot ? ` AND ${MINI_TEST_TOI_LUOT_SQL()}` : ''} AND m.student_id IN (${DS_JSON}) GROUP BY m.id ORDER BY m.id`,
    ).all(...(o.toiLuot ? [demoToday()] : []), json) as any[]);
  });
  const giu = nguoiGiuMiniTest(dong.map((r) => ({ id: r.id, nhom: r.nhom_bo_tro, lop: r.lop ?? null, owner: r.owner ?? null, nguoiDay: r.nguoi_day ?? null, han: r.han, sid: r.student_id })));
  return new Map(dong.map((r) => [r.student_id as number, { han: r.han, caseId: r.case_id ?? null, paId: r.pa_id ?? null, gv: giu.get(r.id) ?? null }]));
}

/** Ai thấy việc "Ghi Mini Test" ở cột Việc tiếp theo: người giữ việc (`emConMiniTest().gv` — Người dạy), và GVCN lớp em ĐANG học (theo dõi + làm thay — GV-CU-BO-TRO). */
export function nguoiGhiMiniTest(p: Principal, classId: number, mt: { han: string; caseId: number | null; paId: number | null; gv: number | null } | undefined) {
  if (!mt) return null;
  const laNguoiLam = mt.gv === p.userId || isCoreTeacherOf(p, classId);
  return laNguoiLam ? { han: mt.han, caseId: mt.caseId, paId: mt.paId } : null;
}
