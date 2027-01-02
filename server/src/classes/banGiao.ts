import { nho, trongBoNho } from '../platform/nguCanhRequest.ts';
import { boMonBanGiaoCt, boMonCt } from '../normal/regular.ts';
import { DS_JSON, chenNhieuDong, db, docKhiMo, docTruocGhi, ghiGop, theoLo, theoLoJson, tx } from '../db.ts';
import { dongBoViecChinh } from '../worklist/tuyenChinh.ts';
import { baoSuaXong, baoTheoDoi, docViec, macDinhNhanTin, mucDaSua, quanKhanCn, thuSuaXong } from '../worklist/giaoViec.ts';
import { headCua } from '../worklist/nguoiNhan.ts';
import { BO_MT_THEM_SQL,
  NHAN_XET_TOI_THIEU, PERMISSIONS, TRAN_CHU_DAI, dotBanGiao, hanBanGiaoLenh, hanLenhTinhLai, ngayNgan, ngayTheoGioVN, tuanDotBanGiao, kindCuaBac, nhanLoaiXuLy, programmeOf, coPhieu, CO_PHIEU_SQL, CO_PHIEU_GOC_SQL, LENH_BI_THAY_SQL, LENH_TRUOC_QUAY_LAI_SQL, kyNangPhuTrach, tenMon, tenMonNgan, trangThaiPhieu,
} from '../../../shared/domain/index.ts';
import { HttpError, addDays, badRequest, chuTuDo, conflict, daHuy, forbidden, isIsoDate, notFound, nowIso, loi } from '../util.ts';
import { GV_CON_DAY_SQL, bangLop, boVaiBpxl, boVaiCx, can, chiXemCaCn, phanCongDaNap, type Principal } from '../permissions.ts';
import { demoToday } from '../demoConfig.ts';
import { ghiNhatKy, notifyLo, writeAudit, writeAuditLo } from '../platform/audit.ts';
import { soTenViet } from '../../../shared/domain/tenViet.ts';
import type { DiemHv, PhieuBanGiaoDto, PhieuEm, PhieuMon, TuDien } from '../../../shared/domain/index.ts';
import { diemHvTuStanding, standingFor, standingLine, type Standing } from '../students/standing.ts';
import { diemCuaLuot } from '../fasttrack/attempts.ts';
import { LUOT_HIEN_TAI_SQL } from '../students/tamDung.ts';
import { chuCuoiKhoaLo } from '../normal/cuoiKhoa.ts';
import { trangThaiYThuc } from '../yThuc/trangThai.ts';
import { nguoiNhanGoiY } from './luatLoTrinh.ts';
import { mocNghiepVu } from '../duyet/yeuCau.ts';
import { HOAN_TAC_PHUT } from '../platform/ghiDao.ts';
import { LOAI_CHO_SQL } from '../cases/hanChuyenLop.ts';
import { coTheRaLenh, phanCongO } from './quyenChuyenLop.ts';
import { duocGiao, ghiNguoiLam, giaoChoNguoi, giaoCua, giaoKhung, goLanHan, hanTayCho, MOC_HAN_LENH_SQL } from '../worklist/khungViec.ts';

/**
 * BÀN GIAO (PR-CT, §3.1f Q30-2): có quyết định chuyển lớp → mỗi GVBM ghi MỘT CÂU mỗi em cho môn mình (cùng hạn với GVCN), GVCN lớp cũ gom lại, viết nhận xét
 * chung rồi Xác nhận (hạn `hanBanGiao` = Hạn mặc định, gốc 7 ngày, tính cả ngày ra lệnh). Quá hạn không chặn việc chuyển — lệnh vẫn chạy đúng tuần. Phiếu = một dòng của
 * `lenh_chuyen_lop` (nhận xét chung + bản chụp phần tự điền + xác nhận) và các dòng `ban_giao_mon`.
 */

/**
 * Quyền trên phiếu theo phân công Ở LỚP NGUỒN của lệnh (không theo ghi danh hiện tại). N64 (chủ SP 22/11, thay Planning 30/09 Câu 1 = A "khi lớp không GVCN
 * hoặc quá hạn 3 ngày"): Quản lý phạm vi lớp nguồn điền thay và xác nhận thay MỌI LÚC, không hỏi. `doc` không tính GV lớp chuyển đến — phần đó cần biết phiếu
 * đã xác nhận/đã chuyển (Q15).
 */
/**
 * N83 (chủ SP 30/11, PTA 30/11): phân công MÔN / GVCN đã KẾT THÚC (người còn dạy — N69) mà có lệnh chuyển lớp (không huỷ) tạo trong thời gian dòng hiệu lực —
 * GV cũ vẫn giữ việc bàn giao (môn / xác nhận phiếu) của các lệnh đó (người giữ ngày ra lệnh; GV mới chỉ làm lệnh ra từ ngày mình nhận lớp). `ta` = bí danh dòng phân công.
 * Ngày tạo lệnh = `ngay_ra_lenh` (ngày nghiệp vụ, cùng hệ ngày với `effective_from/to`) — KHÔNG `tao_luc` (giờ thật: bản demo lệch ngày, plan.md 1.5 mục 11).
 */
export const PC_CU_LENH_SQL = (ta: string) => `${ta}.status = 'ended' AND (${ta}.is_core = 1 OR ${ta}.skill IS NOT NULL) AND ${ta}.effective_to IS NOT NULL AND ${GV_CON_DAY_SQL(ta)}
  AND EXISTS (SELECT 1 FROM lenh_chuyen_lop lx WHERE lx.lop_nguon_id = ${ta}.class_id AND lx.trang_thai != 'huy'
    AND lx.ngay_ra_lenh >= substr(${ta}.effective_from, 1, 10) AND lx.ngay_ra_lenh < substr(${ta}.effective_to, 1, 10) AND ${CO_PHIEU_SQL('lx')})`;
/** Một dòng phân công theo ngày — `core` = dòng GVCN (`skill` null). */
export type DongGiu = { skill: string | null; tu: string; den: string | null; core?: boolean };
/**
 * N80: mốc bật — phiếu GVCN xác nhận TỪ ngày này giữ việc GVBM tới khi ghi; phiếu xác nhận trước đó như cũ (rời việc) — deploy không bật lại việc quá hạn
 * của các lệnh đã xác nhận từ tháng 10 (bản chép 26/11: 15 → 38 việc GVBM nếu không có mốc). Như `MOC_BC_THANG_LIEN_TUC` (#2350).
 */
export const MOC_GVBM_SAU_XAC_NHAN = '2026-12-01';
/** Lệnh còn việc GVBM: chưa xác nhận, hoặc xác nhận từ mốc bật (N80). */
/* Mốc là NGÀY giờ VN; `xac_nhan_luc` là ISO UTC — so theo ngày VN (xác nhận 00:00–07:00 VN ngày mốc vẫn tính từ mốc). */
/* ④c (PTA 03/12): phiếu từng xác nhận rồi MỞ LẠI giữ ngày xác nhận ĐẦU trong `tu_dien.xacNhanCu` (cột `xac_nhan_cu` của câu đọc) — việc GVBM theo ngày đó, mở lại / xác nhận lại không sinh lại việc đã rời. */
const conViecGvbm = (l: { xac_nhan_luc?: string | null; xac_nhan_cu?: string | null }) => {
  const x = l.xac_nhan_cu ?? l.xac_nhan_luc;
  return !x || (ngayTheoGioVN(x) ?? x.slice(0, 10)) >= MOC_GVBM_SAU_XAC_NHAN;
};
/** ④c: cột ngày xác nhận đầu của phiếu đã mở lại (null khi chưa từng mở lại). */
const XAC_NHAN_CU_SQL = (l: string) => `json_extract(${l}.tu_dien, '$.xacNhanCu') AS xac_nhan_cu`;
/** ④c: phiếu TỪNG xác nhận (đang xác nhận, hoặc đã mở lại) — giữ bộ môn cũ (Writing chung, 17.4) như lúc xác nhận. */
const tungXacNhan = (l: { xac_nhan_luc?: string | null; xac_nhan_cu?: string | null }) => !!(l.xac_nhan_luc ?? l.xac_nhan_cu);
/** ④c: giữ `xacNhanCu` qua mọi lần chụp lại `tu_dien` (xác nhận lại · Sửa). */
const giuXacNhanCu = (tuDien: string | null | undefined): { xacNhanCu?: string } => {
  const x = tuDien ? (JSON.parse(tuDien).xacNhanCu as string | undefined) : undefined;
  return x ? { xacNhanCu: x } : {};
};
/** Dòng `r` giữ môn ở ngày `ngay` (dòng kết thúc đúng ngày đó là của người sau). */
const giuNgay = (r: DongGiu, ngay: string) => r.tu <= ngay && (!r.den || r.den > ngay);
/** N83 (PTA 30/11): người giữ MÔN (`m = 'gvcn'`: GVCN) ngày ra lệnh `ngay`; không ai giữ hôm đó (GV đã nghỉ…) → người đang giữ. `ds` = phân công đang chạy + đã hết (`PC_CU_LENH_SQL`) của lớp nguồn. */
export function giuMonLuc(ds: readonly (DongGiu & { userId: number })[], ct: string | null, m: string, ngay: string): Set<number> {
  const kn = kyNangPhuTrach(ct, m);
  const rs = ds.filter((r) => (m === 'gvcn' ? r.core : !r.core && kn.includes(r.skill!)));
  const luc = rs.filter((r) => giuNgay(r, ngay));
  return new Set((luc.length ? luc : rs.filter((r) => !r.den)).map((r) => r.userId));
}
/** Dòng phân công ĐÃ KẾT THÚC của MỘT người ở lớp nguồn (`PC_CU_LENH_SQL`) — một câu nhỏ, nhớ theo request; chỉ đường quyền của người không là GVCN hiện tại. */
function pcCuLenh(userId: number, classId: number): DongGiu[] {
  return nho(`pc-cu-lenh:${userId}:${classId}`, () => (db().prepare(
    `SELECT ta.skill, ta.is_core, substr(ta.effective_from, 1, 10) AS tu, substr(ta.effective_to, 1, 10) AS den FROM teacher_assignments ta
      WHERE ta.user_id = ? AND ta.class_id = ? AND ${PC_CU_LENH_SQL('ta')}`,
  ).all(userId, classId) as any[]).map((r) => ({ skill: r.skill, tu: r.tu, den: r.den, core: !!r.is_core })));
}

export function quyenBanGiao(p: Principal, l: { lop_nguon_id: number; ngay_ra_lenh?: string | null }, mon?: string, o: { ct?: string | null } = {}) {
  const pc = phanCongO(db(), p.userId, l.lop_nguon_id);
  const coHienTai = pc.gvcn || pc.kyNang.size > 0;
  /* N83: GV cũ (phân công đã hết) — làm phần mình đã giữ lúc ra lệnh `l` (GVCN cũ: xác nhận; GVBM cũ: ghi môn). Không nêu lệnh: lệnh bất kỳ của lớp. GVCN hiện tại làm mọi phần → không hỏi. */
  const cu = pc.gvcn ? [] : pcCuLenh(p.userId, l.lop_nguon_id).filter((r) => !l.ngay_ra_lenh || giuNgay(r, l.ngay_ra_lenh.slice(0, 10)));
  /** Quyền GVCN chỉ từ phân công cũ → mỗi lệnh mỗi khác, xét theo ngày ra lệnh (N577). */
  const gvcnCu = cu.some((r) => r.core);
  for (const r of cu) { if (r.core) pc.gvcn = true; else pc.kyNang.add(r.skill!); }
  const ql = coTheRaLenh(boVaiCx(p), l.lop_nguon_id);
  /* RKC-4b → N64 (chủ SP 22/11 "cứ làm luôn"): QL lớp nguồn làm thay mọi lúc, không hỏi, không xét hạn — panel hiện dải "Đang giao cho … — bạn làm thay". */
  const qlThay = ql;
  const dungMon = !!mon && kyNangPhuTrach(o.ct ?? null, mon).some((k) => pc.kyNang.has(k));
  /* LPB-1 (N73 ⑤): người được giao làm được ĐÚNG việc đó — khung GVCN (lớp nguồn): như GVCN của phiếu (ghi mọi môn, xác nhận); khung môn (lớp × môn): ghi môn đó. */
  /* GVCN / QL lớp nguồn đã làm được mọi phần — không hỏi (0 câu). */
  const hoi = !pc.gvcn && !ql;
  const giaoGvcn = hoi && duocGiao(p, 'ban_giao', l.lop_nguon_id);
  const giaoMon = hoi && !!mon && duocGiao(p, 'ban_giao_mon', `${l.lop_nguon_id}:${mon}`);
  /* N287: mọi môn của lớp đang giao cho người này — mở phiếu (`doNguon`) và ghi đúng các môn đó (`monGhi` ở `phieuBanGiao`). */
  const monGiao = hoi ? giaoChoNguoi(p.userId, 'ban_giao_mon').filter((g) => g.lop === l.lop_nguon_id && duocGiao(p, 'ban_giao_mon', `${l.lop_nguon_id}:${g.mon}`)).map((g) => g.mon) : [];
  const giaoMotMon = giaoMon || monGiao.length > 0;
  return {
    ghiMon: !!mon && (pc.gvcn || dungMon || qlThay || giaoGvcn || giaoMon), gvbmDungMon: dungMon || giaoMon,
    xacNhan: pc.gvcn || qlThay || giaoGvcn, xacNhanThay: !pc.gvcn && !giaoGvcn && qlThay,
    doNguon: pc.gvcn || pc.kyNang.size > 0 || giaoGvcn || giaoMotMon || can(boVaiBpxl(p), PERMISSIONS.STUDENT_VIEW, { classId: l.lop_nguon_id }),   // RA-2511 (N57): BPXL không đọc phiếu bàn giao (Case / PA / Ý thức)
    laGvcn: pc.gvcn || giaoGvcn, kyNang: pc.kyNang, monGiao, qlThay,
    /** Rà #2280 P1-A: quyền đến từ việc được giao (không từ vai) — đường ghi ghi người đã làm. */
    quaGiaoGvcn: giaoGvcn && !pc.gvcn && !qlThay, quaGiaoMon: giaoMon && !pc.gvcn && !dungMon && !qlThay,
    /** N83: quyền CHỈ từ phân công cũ → panel chỉ các lệnh ra trong thời gian người này giữ lớp / môn (ngày ra lệnh). */
    gvcnCu,
    chiCu: !coHienTai && !ql && !giaoGvcn && !giaoMotMon && cu.length ? (ngay: string) => cu.some((r) => giuNgay(r, String(ngay).slice(0, 10))) : null,
  };
}

// ==================================================================== MÔN BÀN GIAO (audit 03/11 F05)

/** Môn đăng ký (N13; N155: cả lớp thường) của lộ trình gần nhất của em lệnh `l` — cột đi cùng câu đọc lệnh, không thêm lượt. */
export const MDK_SQL = (l: string) =>
  `(SELECT lc.mon_dang_ky FROM learning_cycles lc WHERE lc.student_id = ${l}.student_id AND lc.created_at <= ${l}.tao_luc ORDER BY lc.seq DESC LIMIT 1)`;   // lộ trình lúc ra lệnh (ở lớp nguồn), không phải lộ trình mới ở lớp đích

/**
 * Môn bàn giao của MỘT lệnh: W1 · W2 riêng, bỏ môn em không học (`boMonBanGiaoCt`). Chủ SP 03/11 (câu 17.4): phiếu ĐÃ XÁC NHẬN chỉ có câu
 * Writing chung cũ (trước khi tách) → giữ bộ môn cũ, không mở lại; phiếu chưa xác nhận → W1 · W2 "chưa có", câu cũ chỉ đọc (`writingCu`).
 * `dong`: môn đã có dòng `ban_giao_mon`.
 */
export function monCuaLenh(ct: string | null, mdk: string | null | undefined, dong: { has(m: string): boolean }, daXacNhan: boolean, bo: ReadonlySet<string> = new Set()): string[] {
  return (daXacNhan && dong.has('writing') && !dong.has('writing1') && !dong.has('writing2') ? [...boMonCt(ct)] : boMonBanGiaoCt(ct, mdk)).filter((m) => !bo.has(m));
}

/** L05 c7 (PTA chốt 09/12): môn GVCN / QL đã bỏ khỏi bàn giao của MỘT lệnh (`lenh_chuyen_lop.mon_bo`, mảng JSON mã môn) — không thành việc, không đếm, không trong phiếu. */
export const monBoCua = (l: { mon_bo?: string | null }): Set<string> => new Set(l.mon_bo ? (JSON.parse(l.mon_bo) as string[]) : []);

// ==================================================================== CÙNG GV (chủ SP 30/10)

/** Phân công đang chạy theo lớp: chương trình + dòng (người, kỹ năng, GVCN). */
export type PhanCongLop = Map<number, { ct: string | null; rows: { user_id: number; skill: string | null; is_core: number }[] }>;
export type CungGv = { mon: Set<string>; gvcn: boolean };

/**
 * CHỦ SP 30/10: kỹ năng ở lớp mới vẫn do ĐÚNG GV cũ dạy → không cần bàn giao (dòng môn "Cùng GV · không cần bàn giao", không tính thiếu, không
 * tạo việc cho GV đó). Môn `m` của lệnh "cùng GV" khi mọi GV dạy `m` ở lớp nguồn cũng dạy `m` ở lớp chuyển đến. [PTA đoán] GVCN lớp cũ = GVCN lớp
 * mới → nhận xét chung không bắt buộc. Thuần — nơi gọi đọc phân công (`docPhanCongLop` hoặc một vế UNION sẵn có).
 */
export function cungGvTuPhanCong(lenh: readonly { id: number; lop_nguon_id: number; lop_dich_id: number | null }[], pc: PhanCongLop): Map<number, CungGv> {
  const out = new Map<number, CungGv>();
  const day = (classId: number, m: string) => {
    const x = pc.get(classId);
    return new Set((x?.rows ?? []).filter((r) => r.skill && kyNangPhuTrach(x!.ct, m).includes(r.skill)).map((r) => r.user_id));
  };
  const gvcn = (classId: number) => pc.get(classId)?.rows.find((r) => !!r.is_core)?.user_id ?? null;
  for (const l of lenh) {
    if (!l.lop_dich_id) continue;
    const mon = new Set(boMonBanGiaoCt(pc.get(l.lop_nguon_id)?.ct ?? null).filter((m) => {
      const a = day(l.lop_nguon_id, m);
      const b = day(l.lop_dich_id!, m);
      return a.size > 0 && [...a].every((u) => b.has(u));
    }));
    const g = gvcn(l.lop_nguon_id);
    out.set(l.id, { mon, gvcn: g !== null && g === gvcn(l.lop_dich_id) });
  }
  return out;
}

/** Phân công đang chạy của các lớp (kể cả lớp chưa ai dạy — để có chương trình). Một câu mỗi lô. */
export function docPhanCongLop(ids: readonly number[]): PhanCongLop {
  const m: PhanCongLop = new Map();
  theoLoJson([...new Set(ids)], (json) => {
    for (const r of db().prepare(
      `SELECT c.id AS class_id, c.programme_code AS ct, ta.user_id, ta.skill, ta.is_core FROM classes c
         LEFT JOIN teacher_assignments ta ON ta.class_id = c.id AND ta.status = 'active' WHERE c.id IN (${DS_JSON})`,
    ).all(json) as any[]) {
      const x = m.get(r.class_id) ?? { ct: (r.ct ?? null) as string | null, rows: [] as { user_id: number; skill: string | null; is_core: number }[] };
      if (r.user_id) x.rows.push({ user_id: r.user_id, skill: r.skill ?? null, is_core: r.is_core });
      m.set(r.class_id, x);
    }
  });
  return m;
}

/**
 * N367: GV bộ môn sẽ có việc Bàn giao môn nếu HV rời lớp `lop` (môn → người) — cùng luật `viecBanGiaoGoc`: môn đã giao tay theo người được giao, GVCN ghi môn mình ngay trong phiếu của mình.
 * Môn HV không học, môn cùng GV ở lớp mới (`cungGvTuPhanCong`): nơi gọi lọc. Không thêm câu (`pc` = `docPhanCongLop`).
 */
export function gvMonBanGiao(lop: number, pc: PhanCongLop, giao: (loai: 'ban_giao' | 'ban_giao_mon', id: number | string) => number | null | undefined = (loai, id) => giaoCua(loai, id)?.pt): Map<string, number[]> {
  const { ct, rows } = pc.get(lop) ?? { ct: null, rows: [] };
  const cn = new Set([...rows.filter((r) => r.is_core).map((r) => r.user_id), giao('ban_giao', lop)]);
  return new Map(boMonBanGiaoCt(ct).map((m) => {
    const pt = giao('ban_giao_mon', `${lop}:${m}`);
    const ds = pt ? [pt] : rows.filter((r) => !r.is_core && !!r.skill && kyNangPhuTrach(ct, m).includes(r.skill)).map((r) => r.user_id);
    return [m, [...new Set(ds)].filter((u) => !cn.has(u))];
  }));
}

export const cungGvTheoLo = (lenh: readonly { id: number; lop_nguon_id: number; lop_dich_id: number | null }[]) =>
  lenh.some((l) => l.lop_dich_id) ? cungGvTuPhanCong(lenh, docPhanCongLop(lenh.flatMap((l) => (l.lop_dich_id ? [l.lop_nguon_id, l.lop_dich_id] : [])))) : new Map<number, CungGv>();

// ==================================================================== phần TỰ ĐIỀN (chỉ đọc) — theo lô

/**
 * PR-S5F-a (T58): dòng "Kết quả" của phiếu. Lớp thường: % Cuối khoá (`chuCuoiKhoaLo` — đọc được cả sau khi em đã chuyển đi); chưa có bài Cuối khoá
 * thì dòng kết quả gần nhất KHÔNG kèm nhãn SOS (lớp thường không dùng mức SOS). FT: dòng kết quả như cũ.
 */
function ketQuaTheoLo(nguon: { id: number; ct: string | null }, sids: readonly number[], giu?: Map<number, Standing>, giuDiem?: Map<number, DiemHv>): Map<number, string> {
  const out = new Map<number, string>();
  const thuong = !!programmeOf(nguon.ct) && programmeOf(nguon.ct) !== 'FT';
  const ck = thuong ? chuCuoiKhoaLo(nguon.id, sids, giuDiem) : new Map<number, string>();
  const con = sids.filter((s) => !ck.has(s));
  const standing = con.length ? standingFor([...con]) : new Map<number, Standing>();
  for (const [k, v] of standing) giu?.set(k, v);
  for (const sid of sids) {
    const st = standing.get(sid);
    out.set(sid, ck.get(sid) ?? (st ? standingLine(thuong && st.sosLevel ? { ...st, sosLevel: 0 } : st) : 'Chưa có kết quả'));
  }
  return out;
}

/** Kết quả gần nhất · Case đang mở + người nhận gợi ý · Ý thức · việc còn dở của MỌI em một lần (không hỏi lại theo em). Mọi lệnh cùng MỘT lớp nguồn. */
export function tuDienTheoLo(nguon: { id: number; ct: string | null }, ds: { id: number; student_id: number; lop_dich_id: number | null }[],
  /** Nơi gọi cần lại `standing` vừa tính (điểm từng môn của phiếu) — giữ vào đây, không tính lại. */
  giuStanding?: Map<number, Standing>,
  /** GD-20b: điểm Cuối khoá có cấu trúc (lớp thường đã thi Final) — cột Kết quả bảng GVBM. */
  giuDiem?: Map<number, DiemHv>): Map<number, TuDien> {
  const out = new Map<number, TuDien>();
  if (!ds.length) return out;
  const conn = db();
  const sids = [...new Set(ds.map((l) => l.student_id))];
  const ketQua = ketQuaTheoLo(nguon, sids, giuStanding, giuDiem);
  const yt = trangThaiYThuc(sids);
  const cases: { id: number; student_id: number; title: string | null; category: string | null; origin_kind: string | null; owner_user_id: number | null; owner: string | null; nhan: string | null; sang_tu: string | null }[] = [];
  theoLo(sids, (lo, ph) => {
    /* PR-08 (B3-05): N140 — Case đang giữ / chờ nhận đã có người nhận (`viec_han_lan.nguoi_moi`, vd GV mới của ô đổi) → gợi ý người đó, không phải chủ hiện tại. */
    cases.push(...conn.prepare(
      `SELECT sc.id, sc.student_id, sc.title, sc.category, sc.origin_kind, sc.owner_user_id, u.full_name AS owner,
          (SELECT un.full_name FROM viec_han_lan h JOIN users un ON un.id = h.nguoi_moi WHERE h.viec_id = sc.id AND h.loai IN ${LOAI_CHO_SQL} LIMIT 1) AS nhan,
          (SELECT h.ngay FROM viec_han_lan h WHERE h.loai = 'chuyen_lop:moc' AND h.viec_id = sc.id AND h.nguoi_cu != sc.owner_user_id ORDER BY h.id DESC LIMIT 1) AS sang_tu
        FROM sos_cases sc LEFT JOIN users u ON u.id = sc.owner_user_id
        WHERE sc.status != 'done' AND sc.student_id IN (${ph}) ORDER BY sc.id`,
    ).all(...lo) as any[]);
  });
  /* N540 (Đợt 62f ý 5): chỉ bài của LỚP NGUỒN đã tới tuần mà còn ô chờ điểm — không phải bài lộ trình mới ở lớp đích, không phải bài tuần sau. */
  const baiChoDiem = new Map<number, number>();
  theoLo(sids, (lo, ph) => {
    for (const r of conn.prepare(
      `SELECT a.student_id, COUNT(*) AS n FROM assessment_attempts a JOIN students s ON s.id = a.student_id AND ${LUOT_HIEN_TAI_SQL('a', 's')}   -- lỗi chủ SP 28/10: chỉ lượt hiện tại
        WHERE a.status = 'planned' AND ${BO_MT_THEM_SQL('a')} AND a.class_id = ? AND a.o_cho_tu <= ? AND a.student_id IN (${ph}) GROUP BY a.student_id`,
    ).all(nguon.id, demoToday(), ...lo) as any[]) baiChoDiem.set(r.student_id, r.n);
  });
  /* PR-S5F-a (planning chốt): PA bổ trợ Giữa khoá CHƯA ghi kết quả cuối không tự khép khi chuyển — người dạy cũ ghi tiếp; phiếu nói rõ. */
  const paDo = new Map<number, string[]>();
  theoLo(sids, (lo, ph) => {
    for (const r of conn.prepare(
      `SELECT sc.student_id, sc.category, COALESCE(u.full_name, iv.performer_name) AS gv FROM case_interventions iv JOIN sos_cases sc ON sc.id = iv.case_id
         LEFT JOIN users u ON u.id = iv.performer_user_id
        WHERE iv.kind = 'bo_tro' AND iv.status IN ('planned', 'started') AND sc.status != 'done' AND sc.student_id IN (${ph}) ORDER BY iv.id`,
    ).all(...lo) as any[]) {
      paDo.set(r.student_id, [...(paDo.get(r.student_id) ?? []), `PA bổ trợ Progress Test ${tenMonNgan(nguon.ct, r.category)} chờ Kết quả cuối${r.gv ? ` (${r.gv})` : ''}`]);
    }
  });
  /* Người nhận gợi ý: MỘT lần mỗi lớp chuyển đến (không mỗi em). */
  const goiYTheoDich = new Map<number, Map<number, { id: number; ten: string } | null>>();
  for (const dich of new Set(ds.map((l) => l.lop_dich_id).filter((x): x is number => !!x))) {
    goiYTheoDich.set(dich, nguoiNhanGoiY(cases, dich));
  }
  for (const l of ds) {
    const em = yt.get(l.student_id);
    const goiY = l.lop_dich_id ? goiYTheoDich.get(l.lop_dich_id) : undefined;
    const bacTen = em && em.bac > 0 ? `Đã qua ${nhanLoaiXuLy(kindCuaBac(em.bac, em.rf))}` : 'Chưa có xử lý';
    const cho = em ? em.soBatBuoc : 0;   // LG-11: vi phạm mới chưa xem không phải "chờ xử lý"
    const n = baiChoDiem.get(l.student_id) ?? 0;
    out.set(l.id, {
      ketQua: ketQua.get(l.student_id) ?? 'Chưa có kết quả',
      caseMo: cases.filter((c) => c.student_id === l.student_id).map((c) => ({
        /* Tên trống: như `caseTitleOf`, bỏ phần MT. */
        id: c.id, ten: c.title ?? (!c.category ? 'Case' : c.origin_kind === 'mock' ? `${tenMon(nguon.ct, c.category)} không đạt` : `Case ${tenMon(nguon.ct, c.category)}`), nguoiNhan: (goiY ? goiY.get(c.id)?.ten : c.nhan) ?? c.owner ?? null,   // 32f: lớp đích chưa có GV → người đang giữ, không phải người nhận của lần trước
        ...(c.sang_tu && c.owner ? { sang: { ten: c.owner, tu: c.sang_tu } } : {}),
      })),
      yThuc: `${bacTen} · ${cho > 0 ? `${cho} vi phạm chờ xử lý` : 'không có vi phạm chờ xử lý'}`,
      viecConDo: [...(n > 0 ? [`${n} bài chờ điểm`] : []), ...(paDo.get(l.student_id) ?? [])].join(' · ') || 'Không có',
    });
  }
  return out;
}

// ==================================================================== đọc phiếu

/**
 * Phía lớp ĐẾN đọc phiếu tới đâu: MỘT luật cho dải Sắp chuyển (`daiChuyenLop.ts`) và phiếu. 'du' = đã xác nhận hoặc đã chuyển, ai xem được lớp đến cũng đọc (Q15).
 * 'truoc' (N532) = còn chờ chuyển, chưa xác nhận: chỉ GV đang phân công ở lớp đến, chỉ phần môn đã ghi. null = không đọc.
 */
export const docPhiaDich = (l: { xacNhanLuc: string | null; trangThai: string }, xemLop: boolean, laGv: boolean): 'du' | 'truoc' | null =>
  (l.xacNhanLuc || l.trangThai === 'da_chuyen' ? (xemLop ? 'du' : null) : l.trangThai === 'cho' && laGv ? 'truoc' : null);

/** N532: ai còn nợ phần nào của phiếu, cùng người với việc Bàn giao (kể cả đã giao tay): khoá `{lệnh}:{môn}`, phần GVCN `gvcn:{HV}`. */
function tenConNo(lopId: number, viec: readonly ViecBanGiao[], daBiet: ReadonlyMap<number, string>): Map<string, string[]> {
  const no = viec.flatMap((v): [string, number][] => (v.loai === 'gvcn'
    ? v.emIds.map((sid) => [`gvcn:${sid}`, giaoCua('ban_giao', lopId)?.pt ?? v.userId])
    : v.lenhEm.map(([lenhId]) => [`${lenhId}:${v.mon}`, giaoCua('ban_giao_mon', `${lopId}:${v.mon}`)?.pt ?? v.userId])));
  const ten = new Map(daBiet), la = [...new Set(no.map(([, u]) => u))].filter((u) => !ten.has(u));   // chỉ hỏi người không đang dạy lớp
  if (la.length) for (const u of db().prepare(`SELECT id, full_name FROM users WHERE id IN (${DS_JSON})`).all(JSON.stringify(la)) as { id: number; full_name: string }[]) ten.set(u.id, u.full_name);
  const out = new Map<string, string[]>();
  for (const [k, u] of no) { const ds = out.get(k) ?? out.set(k, []).get(k)!; if (ten.has(u) && !ds.includes(ten.get(u)!)) ds.push(ten.get(u)!); }
  return out;
}

/**
 * Màn F/G và "Đọc bàn giao": mọi lệnh có phiếu của MỘT lớp nguồn (hoặc một lệnh). Số câu SQL KHÔNG tăng theo số em.
 * Người đọc: GV/QL lớp nguồn; phía lớp chuyển đến theo `docPhiaDich`, đọc trước CHỈ qua đường của dải Sắp chuyển (`dich` + `sap`): đường một lệnh (`lenhId`) còn là cổng
 * quyền của nút Dịch, nơi đọc thẳng cột nhận xét nháp. Còn lại 403.
 */
/** MON-CT-1311 PR 2: một bộ nhớ cho cả lượt gọi (cả NGOÀI request) — bộ môn chương trình (`boMonCt`) đọc một lần, không một câu mỗi lệnh / em. */
/** `chon` (BAN-GIAO-DOT): lệnh người dùng mở thẳng trong panel cả lớp — panel hiện thêm đúng đợt của lệnh đó (Sửa phiếu đã xác nhận của em đợt cũ). */
export function phieuBanGiao(p: Principal, f: { lopNguonId?: number; lenhId?: number; mon?: string; chon?: number | null; chiDot?: boolean; dich?: number | null; sap?: boolean }): PhieuBanGiaoDto { return trongBoNho(() => phieuBanGiaoGoc(p, f)); }
function phieuBanGiaoGoc(p: Principal, f: { lopNguonId?: number; lenhId?: number; mon?: string; chon?: number | null; /** Đợt 71g: việc đã xong — chỉ HV của lần chuyển chứa `chon`. */ chiDot?: boolean; dich?: number | null; sap?: boolean }): PhieuBanGiaoDto {
  const conn = db();
  let lopId = f.lopNguonId ?? 0;
  if (f.lenhId) {
    const r = conn.prepare('SELECT lop_nguon_id FROM lenh_chuyen_lop WHERE id = ?').get(f.lenhId) as any;
    if (!r) throw notFound('Không tìm thấy quyết định chuyển lớp');
    lopId = r.lop_nguon_id;
  }
  const nguon = conn.prepare('SELECT id, code, programme_code, is_fast_track, branch_id FROM classes WHERE id = ?').get(lopId) as any;
  if (!nguon) throw notFound('Không tìm thấy lớp');
  const homNay = demoToday();
  const ct = (nguon.programme_code ?? null) as string | null;

  const rows = (conn.prepare(
    `SELECT l.*, ${MOC_HAN_LENH_SQL('l')} AS moc_han, s.full_name, s.student_code, s.dob, d.code AS dich_code, xn.full_name AS xn_ten, ${MDK_SQL('l')} AS mdk, ${XAC_NHAN_CU_SQL('l')}
       FROM lenh_chuyen_lop l JOIN students s ON s.id = l.student_id
       LEFT JOIN classes d ON d.id = l.lop_dich_id LEFT JOIN users xn ON xn.id = l.xac_nhan_boi
      WHERE l.lop_nguon_id = ? AND l.trang_thai != 'huy' AND ${f.lenhId || f.dich ? '' : `(s.status = 'active' OR l.xac_nhan_luc IS NOT NULL) AND `   /* Đợt 89: HV đã tạm dừng thì phiếu chưa xác nhận thôi luôn (N539 ①), cùng số với việc (viecBanGiaoGoc) */}${f.lenhId ? `${CO_PHIEU_GOC_SQL('l')} AND l.id = ?`
        /* N261 (chủ SP 16/12): mở từ lớp đích (dải Đã nhận / Sắp nhận) — CHỈ em vào đúng lớp đó. N268 ② (chủ SP 17/12): lệnh không có phiếu (hạn rỗng) không hiện — không "chưa ghi". */
        : f.dich ? `l.lop_dich_id = ? AND l.trang_thai = '${f.sap ? 'cho' : 'da_chuyen'}' AND ${CO_PHIEU_SQL('l')}` : CO_PHIEU_SQL('l')}   -- dải Sắp nhận = chờ, Đã nhận = đã chuyển
      ORDER BY l.id`,
  ).all(...(f.lenhId ? [lopId, f.lenhId] : f.dich ? [lopId, f.dich] : [lopId])) as any[]).sort((x, y) => soTenViet(x.full_name, y.full_name));   // L41 (N123); sort ổn định giữ l.id
  /* Hạn GVCN đang hiệu lực (hạn đặt tay cả lớp, hạn sửa riêng) — cùng số với việc ở Công việc và ô sửa hạn (`suaHanLenh`). */
  for (const r of rows) r.han_gvcn = hanGvcnCua(r);

  const gv = conn.prepare(
    `SELECT ta.user_id, ta.is_core, ta.skill, u.full_name FROM teacher_assignments ta JOIN users u ON u.id = ta.user_id
      WHERE ta.class_id = ? AND ta.status = 'active'`,
  ).all(lopId) as any[];
  const coGvcnLop = gv.some((r) => !!r.is_core);

  /* Quyền đọc: phía nguồn xem hết; phía đích chỉ dòng đã xác nhận/đã chuyển của lớp chuyển đến mình có quyền. */
  /* N64: Quản lý lớp nguồn xác nhận thay mọi lúc (không xét hạn — bỏ luật PR-S5F-a theo hạn dòng chưa xác nhận). */
  const q = quyenBanGiao(p, { lop_nguon_id: lopId }, undefined, { ct });
  let thay = (q.chiCu ? rows.filter((r) => q.chiCu!(r.ngay_ra_lenh)) : rows).filter((r) => !f.dich || !f.chon || r.id === f.chon);   // N261: mở từ lớp đích theo một em, chỉ em đó
  /** Đợt 61 ý 27: quyết định có phiếu vừa huỷ → GV lớp nguồn, GV đang phân công ở lớp đến thấy "đã huỷ"; người khác vẫn 403. */
  const khongDoc = (chu: string) => {
    const id = f.lenhId ?? f.chon ?? null;
    const huy = conn.prepare(`SELECT l.ngay_ra_lenh, EXISTS (SELECT 1 FROM teacher_assignments ta WHERE ta.class_id = l.lop_dich_id AND ta.user_id = ? AND ta.status = 'active') AS den
        FROM lenh_chuyen_lop l WHERE l.lop_nguon_id = ? AND l.trang_thai = 'huy' AND ${CO_PHIEU_GOC_SQL('l')}${id ? ' AND l.id = ?' : ''}${f.dich ? ' AND l.lop_dich_id = ?' : ''}`)
      .all(...[p.userId, lopId, id, f.dich].filter((x) => x)) as { ngay_ra_lenh: string; den: number }[];
    return huy.some((l) => l.den || (q.doNguon && (!q.chiCu || q.chiCu(l.ngay_ra_lenh)))) ? daHuy('Quyết định chuyển lớp đã huỷ.') : forbidden(chu);
  };
  const docTruoc = new Set<number>();   // N532: lệnh chỉ được đọc phần môn đã ghi
  if (!q.doNguon) {
    const dich = [...new Set(rows.map((r) => r.lop_dich_id).filter((x): x is number => !!x))];
    const laGvDich = new Set<number>(), xemDich = new Set<number>();
    if (dich.length) {
      theoLo(dich, (lo, ph) => {
        for (const r of conn.prepare(`SELECT DISTINCT class_id FROM teacher_assignments WHERE user_id = ? AND status = 'active' AND class_id IN (${ph})`).all(p.userId, ...lo) as any[]) laGvDich.add(r.class_id);
      });
      for (const id of dich) if (laGvDich.has(id) || can(boVaiBpxl(p), PERMISSIONS.STUDENT_VIEW, { classId: id })) xemDich.add(id);   // RA-2511 (N57)
    }
    thay = rows.filter((r) => {
      if (!r.lop_dich_id || (f.chon && r.id !== f.chon)) return false;   // N261: phía đích mở theo một em (`lenh`) — chỉ em đó, không kéo em khác
      const muc = docPhiaDich({ xacNhanLuc: r.xac_nhan_luc, trangThai: r.trang_thai }, xemDich.has(r.lop_dich_id) || (!!f.lenhId && chiXemCaCn(p, r.student_id, r.lop_dich_id)), !!f.dich && !!f.sap && laGvDich.has(r.lop_dich_id));
      if (muc === 'truoc') docTruoc.add(r.id);
      return !!muc;
    });
    if (!thay.length) throw khongDoc('Bạn không có quyền đọc bàn giao của lớp này.');
  }
  if (f.lenhId && !thay.length) throw khongDoc('Bạn không có quyền đọc bàn giao này.');
  /*
   * BAN-GIAO-DOT (chủ SP 26/11; PTA rà #2249): phía NGUỒN mở cả lớp = các đợt (tuần chuyển) còn em chờ + đợt của lệnh mở thẳng (`chon`); đợt đã xác nhận hết không
   * hiện, không đếm. Phía ĐÍCH lọc theo quyền như cũ, KHÔNG lọc đợt (GV lớp mới vẫn đọc phiếu em đợt cũ sau khi lớp nguồn ra đợt mới). Một phiếu (`lenhId`) đọc thẳng.
   * Đợt mới trên cùng; trong đợt giữ thứ tự tên (sort ổn định).
   */
  const dongMon = new Map<number, Map<string, any>>();
  if (thay.length) {
    theoLo(thay.map((r) => r.id as number), (lo, ph) => {
      for (const m of conn.prepare(
        `SELECT b.*, u.full_name AS ten_ghi FROM ban_giao_mon b JOIN users u ON u.id = b.nguoi_ghi WHERE b.lenh_id IN (${ph})`,
      ).all(...lo) as any[]) {
        if (!dongMon.has(m.lenh_id)) dongMon.set(m.lenh_id, new Map());
        dongMon.get(m.lenh_id)!.set(m.mon, m);
      }
    });
  }
  /* N80: GVBM mở panel (môn của việc, hoặc môn mình) — đợt còn môn đó chưa ghi vẫn hiện dù GVCN đã xác nhận (cùng luật việc GVBM). */
  const monXet = f.mon ? f.mon.split(',') : !q.laGvcn && !q.qlThay ? boMonBanGiaoCt(ct).filter((m) => kyNangPhuTrach(ct, m).some((k) => q.kyNang.has(k))) : [];
  const thieuMon = (r: any) => conViecGvbm(r) && monXet.some((m) => boMonBanGiaoCt(ct, r.mdk).includes(m) && !monBoCua(r).has(m) && (!dongMon.get(r.id)?.get(m) || !!dongMon.get(r.id)!.get(m).lam_lai));
  if (q.doNguon && !f.lenhId && !f.dich) thay = dotBanGiao(thay, f.chon, monXet.length ? (r) => !r.xac_nhan_luc || thieuMon(r) : undefined);
  const lanChon = f.chiDot && f.chon ? thay.find((r) => r.id === f.chon)?.ngay_ra_lenh : null;
  if (lanChon) thay = thay.filter((r) => r.ngay_ra_lenh === lanChon);
  thay = [...thay].sort((a, b) => tuanDotBanGiao(b.tuan_bat_dau).localeCompare(tuanDotBanGiao(a.tuan_bat_dau)));

  const cung = cungGvTheoLo(thay);
  /* PR-39 (chủ SP 16/12): em cần ghi từng môn = ĐÚNG tập của việc GVBM / Tuyến (cùng hàm) — một nguồn cho "a/b HV đã ghi" và "n HV chưa ghi". Chỉ phía nguồn. */
  const canGhiMon = new Map<string, Set<number>>();
  const conCho = thay.some((r) => !r.xac_nhan_luc);
  const viecLop = thay.length && (q.doNguon || conCho) ? viecBanGiaoGoc(null, nguon.branch_id ?? null, [lopId], q.doNguon ? canGhiMon : undefined) : [];   // chi nhánh của lớp: vế GV cũ (N83) chỉ quét lớp cùng chi nhánh
  const conNo = conCho ? tenConNo(lopId, viecLop, new Map(gv.map((r) => [r.user_id as number, r.full_name as string]))) : null;   // ai còn nợ, cùng nguồn với việc Bàn giao
  const chuaXacNhan = thay.filter((r) => !r.xac_nhan_luc && !docTruoc.has(r.id));   // đọc trước: không phần tự điền
  const stEm = new Map<number, Standing>();
  const diemCk = new Map<number, DiemHv>();
  const tuDien = tuDienTheoLo({ id: lopId, ct }, chuaXacNhan, stEm, diemCk);
  /* VH3 (d18): GVBM chỉ có việc SAU khi GVCN xác nhận (N78) → phiếu đã chụp vẫn cần điểm có cấu trúc (khối Final dưới tên). Tính lại cho các em đã
   * xác nhận vào cùng `stEm` / `diemCk`; chữ Kết quả mới chỉ thay cho lớp thường (PR-S5F-a), FT giữ chữ bản chụp. */
  const daXn = thay.filter((r) => r.xac_nhan_luc).map((r) => r.student_id as number);
  const ketQuaXn = daXn.length ? ketQuaTheoLo({ id: lopId, ct }, daXn, stEm, diemCk) : new Map<number, string>();
  /*
   * Cột "Kết quả" của bảng GVBM (mockup v11, chủ SP duyệt 03/11): FT — điểm TỪNG môn (W1 · W2 riêng) của lượt mới nhất có điểm, ✓ / ✗ so kỳ vọng của
   * chính lượt đó. `standing` đã tính ở phần tự điền (cả em đã xác nhận — VH3); thêm MỘT câu đọc điểm các lượt đó cho cả phiếu.
   */
  const luotSt = [...new Set([...stEm.values()].filter((s) => s.mode === 'ielts_band' && s.attemptId).map((s) => s.attemptId as number))];
  const diemLuot = luotSt.length ? diemCuaLuot(luotSt) : new Map<number, { skill: string; band: number | null }[]>();
  const diemMonCua = (sid: number, mons: readonly string[]): DiemHv | null => {
    const st = stEm.get(sid);
    /* GD-20b (chủ SP duyệt #1745: "cho điểm xuống dòng, làm rõ"): lớp thường — lượt + % tổng + % từng môn, ✓ / ✗ theo ngưỡng; từ `standing` đã tính (0 câu thêm). */
    if (diemCk.has(sid)) return diemCk.get(sid)!;   // đã thi Cuối khoá: lượt Final, % tổng + từng môn, ✓ / ✗ theo ngưỡng
    if (st?.mode === 'ratio') return diemHvTuStanding(st);
    const goc = st && st.mode === 'ielts_band' ? diemHvTuStanding(st) : null;
    if (!st || !goc) return null;
    const kv = st.expectation;
    const kn = mons.map((m) => {
      const v = diemLuot.get(st.attemptId as number)?.find((r) => r.skill === m)?.band ?? null;
      /* KCK dưới kỳ vọng: không ✗ (OV-9, như dòng điểm). */
      return { k: tenMonNgan(ct, m), v, dat: v === null || kv === null ? null : v >= kv ? true : st.kckDuoi ? null : false };
    });
    return { ...goc, kn };
  };
  /* PR-S5F-a: phiếu đã chụp vẫn đọc dòng Kết quả MỚI của lớp thường (sửa điểm Cuối khoá sau khi xác nhận) — không giữ chữ cũ. */
  const ketQuaMoi = programmeOf(ct) && programmeOf(ct) !== 'FT' ? ketQuaXn : new Map<number, string>();
  const gvbmCua = (ma: string) => gv.filter((r) => r.skill && kyNangPhuTrach(ct, ma).includes(r.skill)).map((r) => r.full_name as string);
  const monCua = (ma: string) => ({ ma, ten: tenMon(ct, ma), ngan: tenMonNgan(ct, ma) });
  const monDs = boMonBanGiaoCt(ct).map(monCua);

  const tenGvcn = gv.find((r) => !!r.is_core)?.full_name as string | undefined;
  /** `choGvcn` (N532): chỉ có ở phiếu đọc trước, tên người web ghi "Chờ …" ở phần Nhận xét. */
  const xnDuoc = q.xacNhan && q.gvcnCu && !q.qlThay ? quyenTheoNgay(p, thay) : null;   // còn lại: quyền như nhau cho mọi lệnh của lớp
  /* N83: phiếu ra lúc GVCN cũ giữ lớp là việc của GVCN cũ. */
  const hvCua = (toi: boolean) => new Set(viecLop.flatMap((v) => (v.loai === 'gvcn' && (v.userId === p.userId) === toi ? v.emIds : [])));
  const hvToi = hvCua(true), hvKhac = hvCua(false);
  const ds: (PhieuEm & { choGvcn?: string })[] = thay.map((r) => {
    const choTen = r.xac_nhan_luc ? null : conNo!.get(`gvcn:${r.student_id}`)?.[0] ?? tenGvcn ?? null;
    const choGvcn = docTruoc.has(r.id) ? choTen ?? nguon.code as string : undefined;
    const dong = dongMon.get(r.id) ?? new Map();
    const bo = monBoCua(r);
    const monEm = monCuaLenh(ct, r.mdk, dong, tungXacNhan(r), bo);
    const w = dong.get('writing'), cu = monEm.includes('writing') || (choGvcn && (w?.lam_lai || bo.has('writing'))) ? null : w;   // 17.4: câu Writing chung cũ — chỉ đọc
    const mon: PhieuMon[] = monEm.map(monCua).map((m) => {
      const x = choGvcn && dong.get(m.ma)?.lam_lai ? undefined : dong.get(m.ma);   // đọc trước: câu cũ chờ làm lại chưa tính là đã ghi
      return {
        ...m, noiDung: x?.noi_dung ?? null, nguoiGhi: x?.ten_ghi ?? null, ghiLuc: x?.ghi_luc ?? null, dienThay: !!x?.dien_thay,
        /* Đọc trước: môn không là việc của ai thì GVCN viết trong phần của mình; HV tạm dừng (không ai có việc) thì tên GV đang dạy môn. */
        gvbm: choGvcn && (conNo!.has(`gvcn:${r.student_id}`) || !gvbmCua(m.ma).length) ? conNo!.get(`${r.id}:${m.ma}`) ?? [choGvcn] : gvbmCua(m.ma),
        lamLai: !!x?.lam_lai, id: (x?.id ?? null) as number | null, cungGv: !!cung.get(r.id)?.mon.has(m.ma),
        canGhi: !!canGhiMon.get(m.ma)?.has(r.id),
      };
    });
    const daGhi = mon.filter((m) => (m.noiDung && !m.lamLai) || m.cungGv).length;
    const chup0 = r.tu_dien ? (JSON.parse(r.tu_dien) as { tuDien?: TuDien; gvbmChuaBanGiao: string[] }) : null;
    const chup = chup0?.tuDien ? (chup0 as { tuDien: TuDien; gvbmChuaBanGiao: string[] }) : null;   // ④c: phiếu mở lại chỉ còn `xacNhanCu` — đọc tự điền sống
    return {
      lenhId: r.id, studentId: r.student_id, ten: r.full_name, ngaySinh: r.dob ?? null, maHv: r.student_code, huong: r.huong, trangThaiLenh: r.trang_thai,
      lopDich: r.lop_dich_id ? { id: r.lop_dich_id, code: r.dich_code } : null, tuan: r.tuan_bat_dau, ngayXemLai: r.ngay_xem_lai ?? null, dot: tuanDotBanGiao(r.tuan_bat_dau),
      hanGvbm: r.han_gvbm, hanGvcn: r.han_gvcn, hanMacDinh: hanMacDinhCua(r, r.han_gvcn),
      phieu: trangThaiPhieu({ soMonDaGhi: daGhi, soMon: mon.length, daXacNhan: !!r.xac_nhan_luc }), soMonDaGhi: daGhi, soMon: mon.length,
      tuDien: chup ? { ...chup.tuDien, ketQua: ketQuaMoi.get(r.student_id) ?? chup.tuDien.ketQua } : tuDien.get(r.id) ?? null, tuDienDaChup: !!chup,
      mon, writingCu: cu ? { noiDung: cu.noi_dung, nguoiGhi: cu.ten_ghi, ghiLuc: cu.ghi_luc } : null, nhanXetChung: choGvcn ? null : r.nhan_xet_chung ?? null, choGvcn,   // chữ nháp GVCN chưa xác nhận: không ra khỏi máy chủ
      diemMon: diemMonCua(r.student_id, monEm),
      xacNhan: r.xac_nhan_luc ? { boi: r.xn_ten ?? null, luc: r.xac_nhan_luc, thay: !!r.xac_nhan_thay } : null,
      gvbmChuaBanGiao: chup?.gvbmChuaBanGiao ?? mon.filter((m) => (!m.noiDung || m.lamLai) && !m.cungGv).map((m) => m.ngan),
      suaDuoc: false, gvcnCung: !!cung.get(r.id)?.gvcn,
      choTen, xacNhanDuoc: xnDuoc ? xnDuoc(r).xacNhan : q.xacNhan, cuaGvcnCu: q.laGvcn && !q.gvcnCu && hvKhac.has(r.student_id) && !hvToi.has(r.student_id),
      /* L05 c7: môn đã bỏ (dòng mờ "Khôi phục") — chỉ môn em có ở lớp nguồn. */
      monBo: boMonBanGiaoCt(ct, r.mdk).filter((m) => bo.has(m)).map(monCua),
    };
  });

  const monGhi = q.doNguon ? monDs.filter((m) => q.laGvcn || q.qlThay || q.monGiao.includes(m.ma) || kyNangPhuTrach(ct, m.ma).some((k) => q.kyNang.has(k))).map((m) => m.ma) : [];
  /* OV-7a: phiếu đã xác nhận — người ghi được (GVCN / GVBM đúng môn) sửa tới ngày thi hành lệnh; Quản lý lớp nguồn sửa mọi lúc. */
  const ql = coTheRaLenh(boVaiCx(p), lopId);
  /* OV-13h (chủ SP 15/10): không còn khoá theo ngày chuyển lớp — GVBM / GVCN lớp nguồn sửa mọi lúc. */
  for (const e of ds) e.suaDuoc = !!e.xacNhan && e.trangThaiLenh !== 'huy' && (ql || q.xacNhan || monGhi.length > 0);
  /* Lỗi chủ SP 30/10: hạn đầu panel = hạn SỚM NHẤT của em chưa xác nhận — trả kèm tên em đó. */
  const som = thay.filter((r) => !r.xac_nhan_luc && r.han_gvcn).sort((a, b) => a.han_gvcn.localeCompare(b.han_gvcn))[0];
  /* N269 ⑪ (chủ SP 18/12): mở theo MỘT lệnh (việc đã xong, bước Tuyến) → đầu panel đếm HV của khối lệnh đó (cùng đợt × cùng lớp đích) — không "1/4" khi phần của
     việc này đã xong mà lớp nguồn còn em của lần chuyển / lớp đích khác. Danh sách vẫn đủ (GVCN xác nhận tiếp em khác tại chỗ). */
  const lc = f.chon ? thay.find((r) => r.id === f.chon) : undefined;
  const khoi = lc ? ds.filter((_, i) => thay[i].lop_dich_id === lc.lop_dich_id && tuanDotBanGiao(thay[i].tuan_bat_dau) === tuanDotBanGiao(lc.tuan_bat_dau)) : ds;
  return {
    lop: { id: nguon.id, code: nguon.code, ct, ft: !!nguon.is_fast_track, mon: monDs },
    homNay,
    /* #8 (G4-07): `monDay` = môn người xem được phân công dạy ở lớp nguồn — phiếu ghi "Viết" (không "Điền thay") cho môn của chính mình. */
    nguoiXem: { gvcn: q.laGvcn, qlThay: q.qlThay, monGhi, monDay: q.doNguon ? monDs.filter((m) => kyNangPhuTrach(ct, m.ma).some((k) => q.kyNang.has(k))).map((m) => m.ma) : [],
      xacNhan: q.xacNhan, xemTuNguon: q.doNguon, ql, suaPhieu: suaPhieuDuoc(p, lopId, nguon.branch_id ?? null),
      /* N64: Head làm thay GVCN — panel hiện dải "Đang giao cho …" (tên GVCN đã có trong `gv`, không thêm câu). Lớp không GVCN: việc của Head, không dải. */
      lamThay: q.qlThay && !q.laGvcn && coGvcnLop ? { ten: gv.find((r) => !!r.is_core)?.full_name ?? null } : null },
    tong: khoi.length, daXacNhan: khoi.filter((e) => e.xacNhan).length,
    dot: [...new Set(ds.map((e) => e.dot))].map((tuan) => { const cua = ds.filter((e) => e.dot === tuan); return { tuan, tong: cua.length, daXacNhan: cua.filter((e) => e.xacNhan).length }; }),
    hanGvcn: som?.han_gvcn ?? null, hanGvcnEm: som?.full_name ?? null,
    theoMon: monDs.map((m) => ({
      ma: m.ma, daGhi: ds.filter((e) => { const x = e.mon.find((y) => y.ma === m.ma); return (!!x?.noiDung && !x.lamLai) || !!x?.cungGv; }).length,
      tong: ds.filter((e) => e.mon.some((y) => y.ma === m.ma)).length,   // em không học môn này không tính (N13)
      han: ds.filter((e) => e.mon.some((y) => y.ma === m.ma && y.canGhi && (!y.noiDung || y.lamLai))).map((e) => e.hanGvbm).filter(Boolean).sort()[0] ?? null,
    })),
    ds,
  };
}

// ==================================================================== ghi

const LENH_PHIEU_SQL = `SELECT l.*, c.programme_code AS ct, c.code AS nguon_code, s.full_name, s.status AS hv_status, ${MDK_SQL('l')} AS mdk, ${XAC_NHAN_CU_SQL('l')} FROM lenh_chuyen_lop l
       JOIN classes c ON c.id = l.lop_nguon_id JOIN students s ON s.id = l.student_id`;
export function docLenhPhieu(id: number): any {
  const l = db().prepare(`${LENH_PHIEU_SQL} WHERE l.id = ?`).get(id);
  if (!l) throw notFound('Không tìm thấy quyết định chuyển lớp');
  return l;
}

/** Hạn GVCN đang hiệu lực của lệnh (`moc_han` = `MOC_HAN_LENH_SQL`). */
const hanGvcnCua = (l: { lop_nguon_id: number; moc_han: string; han_gvcn: string | null }): string | null => (l.han_gvcn && hanTayCho(giaoCua('ban_giao', l.lop_nguon_id), l.moc_han)) ?? l.han_gvcn;
/** Hạn theo tuần chuyển, không ra ngày đã qua (`hanLenhTinhLai`); đang mang đúng hạn đó mà quá hạn thì vẫn là hạn mặc định (chưa ai sửa). `han` = hạn đang hiệu lực. */
const hanMacDinhCua = (l: { ngay_ra_lenh: string; tuan_bat_dau: string | null }, han: string | null): string => {
  const o = { ngay: l.ngay_ra_lenh.slice(0, 10), tuanVao: l.tuan_bat_dau }, goc = hanBanGiaoLenh(o).gvcn;
  return han === goc ? goc : hanLenhTinhLai({ ...o, homNay: demoToday() });
};
/** N540 ③: sửa hạn, bỏ phiếu của MỘT HV ngay trong panel, mở từ cửa nào cũng vậy — người ra được lệnh ở lớp nguồn, hoặc người xoá được việc Bàn giao (N153 ③). */
export const suaPhieuDuoc = (p: Principal, lopNguonId: number, branchId: number | null): boolean => coTheRaLenh(boVaiCx(p), lopNguonId) || quanKhanCn(p, branchId);

/**
 * N540 ③: sửa hạn bàn giao của MỘT HV (GVCN và GVBM cùng hạn) — `han` null = về hạn theo tuần chuyển; `hanCu` = hạn đang thấy (khác → 409).
 * Mốc "đặt sau cùng" ở `viec_han_lan` (`ban_giao_lenh`: `han_cu` · `ngay` = cột han_gvcn · han_gvbm TRƯỚC lần sửa); HV khác của lớp nguồn không đổi (N261).
 * `hoanTac` = `lan` (id dòng) của lần sửa đầu trong lần mở ô: trả hai cột, gỡ các dòng từ đó → hạn đặt tay cho cả lớp, cho môn lại thắng như trước. Nhật ký vẫn đủ.
 */
export function suaHanLenh(p: Principal, lenhId: number, b: { han?: unknown; hanCu?: unknown; hoanTac?: unknown }): { lan: number | null } {
  if (b.han != null && !isIsoDate(b.han)) throw badRequest('Ngày hạn không hợp lệ.');
  return tx(() => {
    const l = docLenhPhieu(lenhId), v = docViec('ban_giao', l.lop_nguon_id);
    if (!suaPhieuDuoc(p, l.lop_nguon_id, v.branchId)) throw forbidden('Chỉ Head, GĐCN của lớp nguồn hoặc Quản trị sửa được hạn bàn giao.');
    if (l.trang_thai === 'huy') throw badRequest('Quyết định chuyển lớp đã huỷ — không sửa bàn giao được.');
    if (!coPhieu(l.huong) || !l.han_gvcn) throw badRequest('Quyết định này không có phiếu bàn giao.');
    const hieuLuc = (han_gvcn: string) => hanGvcnCua({ ...l, han_gvcn, moc_han: (db().prepare(`SELECT ${MOC_HAN_LENH_SQL('l')} AS m FROM lenh_chuyen_lop l WHERE l.id = ?`).get(lenhId) as any).m });
    const cu = hieuLuc(l.han_gvcn);
    if ((b.hanCu ?? null) !== cu) throw conflict('Hạn vừa được người khác sửa — mở lại để xem hạn mới.');
    const ghi = (gvcn: string, gvbm: string | null) => db().prepare('UPDATE lenh_chuyen_lop SET han_gvcn = ?, han_gvbm = ?, sua_luc = ? WHERE id = ?').run(gvcn, gvbm, mocNghiepVu(), lenhId);
    let han: string | null, lan: number | null = null;
    if (b.hoanTac != null) {
      const truoc = goLanHan('ban_giao_lenh', lenhId, Number(b.hoanTac), p.userId);
      ghi(truoc.han_cu, truoc.ngay);
      han = hieuLuc(truoc.han_cu);
    } else {
      han = (b.han as string | null | undefined) ?? hanMacDinhCua(l, cu);
      if (han === cu) return { lan };
      ghi(han, han);
      lan = Number(db().prepare(`INSERT INTO viec_han_lan (loai, viec_id, han_cu, ngay, han_moi, mac_dinh, boi, luc) VALUES ('ban_giao_lenh',?,?,?,?,?,?,?)`)
        .run(lenhId, l.han_gvcn, l.han_gvbm, han, b.han == null ? 1 : 0, p.userId, nowIso()).lastInsertRowid);
    }
    const aid = writeAudit({ actorUserId: p.userId, action: 'ban_giao.han', entityType: 'student', entityId: l.student_id, entityLabel: l.full_name, before: { lenhId, han: cu }, after: { lenhId, han } });
    baoTheoDoi('ban_giao', l.lop_nguon_id, p.userId, { suKien: 'han', tieuDe: v.tieuDe, chiTiet: `${l.full_name} · Hạn mới: ${ngayNgan(han)}`, khoa: aid, studentId: l.student_id, them: macDinhNhanTin(v) });
    return { lan };
  });
}

/** Lệnh → các môn đã có câu bàn giao (câu chờ làm lại không tính). */
function monDaGhiLo(ids: readonly number[]): Map<number, Set<string>> {
  const ra = new Map<number, Set<string>>(ids.map((id) => [id, new Set()]));
  for (const r of db().prepare(`SELECT lenh_id, mon FROM ban_giao_mon WHERE lam_lai = 0 AND lenh_id IN (${DS_JSON})`).all(JSON.stringify(ids)) as { lenh_id: number; mon: string }[]) ra.get(r.lenh_id)!.add(r.mon);
  return ra;
}
/** Môn chưa có câu bàn giao (tên ngắn; bỏ môn cùng GV — chủ SP 30/10) — ghi vào bản chụp lúc xác nhận / sửa. */
function chuaBanGiaoCua(l: { id: number; lop_nguon_id: number; lop_dich_id: number | null; ct: string | null; mdk?: string | null; xac_nhan_luc?: string | null; xac_nhan_cu?: string | null; mon_bo?: string | null },
  cung = cungGvTheoLo([l]).get(l.id), da: ReadonlySet<string> = monDaGhiLo([l.id]).get(l.id) ?? new Set()): string[] {
  return monCuaLenh(l.ct, l.mdk, da, tungXacNhan(l), monBoCua(l)).filter((m) => !da.has(m) && !cung?.mon.has(m)).map((m) => tenMonNgan(l.ct, m));
}

/**
 * Rà 77c, Đợt 79c: `vuaLuu` = chữ web đang thấy là đã lưu ở ô đó (lưu thường, Hoàn tác). Bản đang lưu đã khác thì 409, không đè, kèm bản đó (cùng dạng 409 của mô tả Case) để người gõ chọn.
 * `moi` = chữ đang gửi: bằng bản đang lưu thì cho qua (lần gửi trước đã vào mà web không nhận được trả lời).
 */
export function giuChuMoi(vuaLuu: unknown, dangLuu: string | null | undefined, moi: string | null, luc?: string | null): void {
  const nay = (dangLuu ?? '').trim();
  if (vuaLuu !== undefined && String(vuaLuu ?? '').trim() !== nay && nay !== (moi ?? '').trim()) throw new HttpError(409, 'Ô này vừa có người sửa, chữ mới được giữ.', { luc: luc ?? null, moTa: nay, nhom: [] });
}

/** Một dòng môn (UPSERT). GVBM đúng môn ghi; GVCN (hoặc Quản lý khi thay được) điền thay → `dien_thay`. OV-7a / OV-13h: sau xác nhận vẫn sửa được, cả sau ngày chuyển lớp (chủ SP 15/10). */
export const ghiMon = (...a: Parameters<typeof ghiMonGoc>): void => ghiGop(() => ghiMonGoc(...a));   // Đợt 28a (N437): giao dịch gộp (db.ts)
function ghiMonGoc(p: Principal, lenhId: number, mon: string, noiDung: string, vuaLuu?: unknown): void {
  docTruocGhi([() => docLenhPhieu(lenhId), () => { const x = docLenhPhieu(lenhId); quyenBanGiao(p, x, mon, { ct: x.ct }); }]);
  const l = docLenhPhieu(lenhId);
  const q = quyenBanGiao(p, l, mon, { ct: l.ct });
  const qlSua = !!l.xac_nhan_luc && coTheRaLenh(boVaiCx(p), l.lop_nguon_id);
  if (!q.ghiMon && !qlSua) throw forbidden('Bạn chỉ ghi được bàn giao cho môn mình được phân công (GVCN viết được mọi môn).');
  if (l.trang_thai === 'huy') throw badRequest('Quyết định chuyển lớp đã huỷ — không ghi bàn giao được.');
  if (!coPhieu(l.huong) || !l.han_gvcn) throw badRequest('Quyết định này không có phiếu bàn giao.');   // N153 ②
  /* W1 · W2 riêng (F05); câu Writing chung cũ chỉ sửa được ở phiếu đã xác nhận giữ bộ môn cũ (17.4). */
  const coCu = mon === 'writing' && !boMonBanGiaoCt(l.ct).includes(mon)
    && !!db().prepare(`SELECT 1 FROM ban_giao_mon WHERE lenh_id = ? AND mon = 'writing'`).get(lenhId) && tungXacNhan(l);
  if (!boMonBanGiaoCt(l.ct).includes(mon) && !coCu) throw badRequest('Môn này không có ở lớp nguồn.');
  const text = String(noiDung ?? '').trim();
  if (!text) throw badRequest('Viết một câu bàn giao.');
  if (text.length > TRAN_CHU_DAI) throw badRequest('Câu bàn giao tối đa 10 000 ký tự.');   // N138
  const docCu = () => db().prepare('SELECT noi_dung, ghi_luc FROM ban_giao_mon WHERE lenh_id = ? AND mon = ?').get(lenhId, mon) as any;
  const docTuDien = () => (db().prepare('SELECT tu_dien FROM lenh_chuyen_lop WHERE id = ?').get(lenhId) as any).tu_dien as string | null;
  docKhiMo([docCu, docTuDien, () => docTuDien() && chuaBanGiaoCua(l)]);
  tx(() => {
    /* Rà #2280 P1-A: người được giao (không vai) đã làm → giữ quyền sửa lại / Hoàn tác. */
    if (q.quaGiaoMon) ghiNguoiLam(p, 'ban_giao_mon', `${l.lop_nguon_id}:${mon}`);
    else if (q.quaGiaoGvcn) ghiNguoiLam(p, 'ban_giao', l.lop_nguon_id);
    const cu = docCu();
    giuChuMoi(vuaLuu, cu?.noi_dung, text, cu?.ghi_luc);
    db().prepare(
      `INSERT INTO ban_giao_mon (lenh_id, mon, noi_dung, nguoi_ghi, dien_thay, ghi_luc) VALUES (?,?,?,?,?,?)
       ON CONFLICT (lenh_id, mon) DO UPDATE SET noi_dung = excluded.noi_dung, nguoi_ghi = excluded.nguoi_ghi, dien_thay = excluded.dien_thay, ghi_luc = excluded.ghi_luc,
         lam_lai = 0`,
    ).run(lenhId, mon, text, p.userId, q.gvbmDungMon ? 0 : 1, mocNghiepVu());   // ngày nghiệp vụ (bản demo: ngày demo + giờ thật)
    const tuDien = docTuDien();   // đọc trong tx: không đè bản chụp mới hơn
    if (tuDien) {
      /* Phiếu đã chụp: "GVBM chưa bàn giao" đếm lại — phần tự điền giữ bản chụp. */
      const chup = JSON.parse(tuDien);
      db().prepare('UPDATE lenh_chuyen_lop SET tu_dien = ?, sua_luc = ? WHERE id = ?').run(JSON.stringify({ ...chup, gvbmChuaBanGiao: chuaBanGiaoCua(l) }), mocNghiepVu(), lenhId);
    }
    ghiNhatKy({ actorUserId: p.userId, action: 'ban_giao.ghi_mon', entityType: 'student', entityId: l.student_id, entityLabel: l.full_name,
      before: cu ? { lenhId, mon, noiDung: cu.noi_dung } : undefined, after: { lenhId, mon, noiDung: text, dienThay: !q.gvbmDungMon } });
    if (!cu) dongBoViecChinh({ lenh: [lenhId], boi: p.userId });   // N204 H3: Bàn giao môn là bước của khung chuyển lớp — môn cuối ghi xong → khung tự xong
  });
}

/**
 * GD-20b (mockup ⑫ B2): "Hoàn tác" 10 giây sau "Chèn cho n em" — gỡ câu môn VỪA chèn (máy chủ không nhận câu rỗng). Cùng quyền `ghiMon`; chỉ xoá khi câu đang lưu
 * đúng bằng `noiDung` (người khác / chính GV đã sửa → giữ, trả false). Có nhật ký; "GVBM chưa bàn giao" của phiếu đã chụp đếm lại.
 */
export function goMonVuaChen(p: Principal, lenhId: number, mon: string, noiDung: string): boolean {
  const l = docLenhPhieu(lenhId);
  const q = quyenBanGiao(p, l, mon, { ct: l.ct });
  const qlSua = !!l.xac_nhan_luc && coTheRaLenh(boVaiCx(p), l.lop_nguon_id);
  if (!q.ghiMon && !qlSua) throw forbidden('Bạn chỉ ghi được bàn giao cho môn mình được phân công (GVCN viết được mọi môn).');
  if (l.trang_thai === 'huy') throw badRequest('Quyết định chuyển lớp đã huỷ — không ghi bàn giao được.');
  const text = String(noiDung ?? '').trim();
  return tx(() => {
    /* Rà 77c: câu đã có lúc phiếu được xác nhận thì không gỡ; câu viết sau xác nhận (việc GVBM, N80) vẫn gỡ được. */
    if (db().prepare('SELECT 1 FROM lenh_chuyen_lop l JOIN ban_giao_mon b ON b.lenh_id = l.id AND b.mon = ? WHERE l.id = ? AND b.ghi_luc <= l.xac_nhan_luc').get(mon, lenhId)) throw conflict('HV đã được xác nhận, câu được giữ. Sửa ngay tại ô.');
    if (!text || !db().prepare('DELETE FROM ban_giao_mon WHERE lenh_id = ? AND mon = ? AND noi_dung = ?').run(lenhId, mon, text).changes) return false;
    const tuDien = (db().prepare('SELECT tu_dien FROM lenh_chuyen_lop WHERE id = ?').get(lenhId) as any).tu_dien as string | null;
    if (tuDien) db().prepare('UPDATE lenh_chuyen_lop SET tu_dien = ?, sua_luc = ? WHERE id = ?').run(JSON.stringify({ ...JSON.parse(tuDien), gvbmChuaBanGiao: chuaBanGiaoCua(l) }), mocNghiepVu(), lenhId);
    writeAudit({ actorUserId: p.userId, action: 'ban_giao.go_chen', entityType: 'student', entityId: l.student_id, entityLabel: l.full_name, before: { lenhId, mon, noiDung: text } });
    return true;
  });
}

/**
 * L05 c7 (PTA chốt 09/12): GVCN lớp nguồn / QL bỏ (✕) hoặc khôi phục MỘT môn khỏi bàn giao của MỘT em — cả phiếu đã xác nhận (ghi Nhật ký). Câu đã ghi giữ nguyên
 * (Khôi phục thì hiện lại). Việc GVBM tính lại từ phiếu (không trạng thái riêng, không chuông); phiếu đã chụp: "GVBM chưa bàn giao" đếm lại.
 */
export function boMonBanGiao(p: Principal, lenhId: number, mon: string, bo: boolean): void {
  const l = docLenhPhieu(lenhId);
  const q = quyenBanGiao(p, l, undefined, { ct: l.ct });
  if (!q.xacNhan && !coTheRaLenh(boVaiCx(p), l.lop_nguon_id)) throw forbidden('Chỉ GVCN lớp nguồn hoặc Head bỏ được môn khỏi bàn giao.');
  if (l.trang_thai === 'huy') throw badRequest('Quyết định chuyển lớp đã huỷ — không sửa bàn giao được.');
  if (!coPhieu(l.huong) || !l.han_gvcn) throw badRequest('Quyết định này không có phiếu bàn giao.');
  if (!boMonBanGiaoCt(l.ct, l.mdk).includes(mon)) throw badRequest('Môn này không có trong bàn giao của học viên.');
  tx(() => {
    if (!apBoMon(p, l, mon, bo, mocNghiepVu())) return;   // bấm lại / Hoàn tác hai lần: không đổi, không ghi thêm
    dongBoViecChinh({ lenh: [lenhId], boi: p.userId });   // việc con Bàn giao môn cuối hết → việc chính Chuyển lớp tự xong (như xác nhận)
  });
}

/** Thân bỏ / khôi phục MỘT môn của MỘT lệnh (`l` = `docLenhPhieu`), gọi trong `tx` — cũng là đường Xoá việc Bàn giao môn (N189, `xoaBanGiao.ts`). false = không đổi. */
export function apBoMon(p: Principal, l: any, mon: string, bo: boolean, luc: string): boolean {
  const lenhId = l.id as number;
  const cu = monBoCua((db().prepare('SELECT mon_bo FROM lenh_chuyen_lop WHERE id = ?').get(lenhId) as any));   // đọc trong tx: không đè lần bỏ môn khác vừa lưu
  if (cu.has(mon) === bo) return false;
  if (bo) cu.add(mon); else cu.delete(mon);
  const monBo = cu.size ? JSON.stringify([...cu].sort()) : null;
  db().prepare('UPDATE lenh_chuyen_lop SET mon_bo = ?, sua_luc = ? WHERE id = ?').run(monBo, luc, lenhId);
  const tuDien = (db().prepare('SELECT tu_dien FROM lenh_chuyen_lop WHERE id = ?').get(lenhId) as any).tu_dien as string | null;
  if (tuDien) db().prepare('UPDATE lenh_chuyen_lop SET tu_dien = ? WHERE id = ?').run(JSON.stringify({ ...JSON.parse(tuDien), gvbmChuaBanGiao: chuaBanGiaoCua({ ...l, mon_bo: monBo }) }), lenhId);
  writeAudit({ actorUserId: p.userId, action: bo ? 'ban_giao.bo_mon' : 'ban_giao.khoi_phuc_mon', entityType: 'student', entityId: l.student_id, entityLabel: l.full_name,
    before: { lenhId, mon, bo: !bo }, after: { lenhId, mon, bo } });
  return true;
}

/** GVCN lớp nguồn (hoặc Quản lý xác nhận thay) chốt phiếu: nhận xét chung ≥ 15 ký tự, chụp phần tự điền, một sự kiện Hành trình. Được cả SAU khi lệnh đã chuyển. */
export function xacNhanBanGiao(p: Principal, lenhId: number, nhanXetChung: string, /** {@link giuChuMoi} */ vuaLuu?: unknown): void {
  const l = docLenhPhieu(lenhId);
  if (l.trang_thai === 'huy') throw badRequest('Quyết định chuyển lớp đã huỷ — không xác nhận bàn giao được.');
  if (!coPhieu(l.huong) || !l.han_gvcn) throw badRequest('Quyết định này không có phiếu bàn giao.');   // N153 ②
  const q = quyenBanGiao(p, l, undefined, { ct: l.ct });
  if (!q.xacNhan) throw forbidden('Chỉ GVCN lớp nguồn xác nhận bàn giao (Head xác nhận được khi lớp không có GVCN hoặc đã quá hạn).');
  if (l.xac_nhan_luc) throw conflict('Phiếu đã được xác nhận.');
  const nx = String(nhanXetChung ?? '').trim();
  const cung = cungGvTheoLo([l]).get(l.id);
  /* Chủ SP 30/10 [PTA đoán]: GVCN lớp mới cũng là GVCN lớp cũ → nhận xét chung không bắt buộc. */
  if (!cung?.gvcn && nx.length < NHAN_XET_TOI_THIEU) throw loi(400, 'Nhận xét chung cần ít nhất {NHAN_XET_TOI_THIEU} ký tự.', { NHAN_XET_TOI_THIEU });
  tx(() => {
    if (vuaLuu !== undefined) giuChuMoi(vuaLuu, (db().prepare('SELECT nhan_xet_chung AS nx FROM lenh_chuyen_lop WHERE id = ?').get(lenhId) as { nx: string | null }).nx, nx);
    chotPhieu(p, [{ l, nx, q, cung }], mocNghiepVu());
  });
}

/** TRONG tx: chốt các phiếu CÙNG lớp nguồn (đã kiểm quyền, nhận xét) — dùng chung cho một HV và cả nhóm (N577). Số câu không theo số HV. */
function chotPhieu(p: Principal, ds: { l: any; nx: string; q: ReturnType<typeof quyenBanGiao>; cung?: CungGv }[], luc: string): void {
  const { lop_nguon_id: lop, ct } = ds[0].l, ids = ds.map((x) => x.l.id as number);
  const tuDien = tuDienTheoLo({ id: lop, ct }, ds.map((x) => x.l)), daGhi = monDaGhiLo(ids);
  const chua = new Map(ds.map(({ l, cung }) => [l.id as number, chuaBanGiaoCua(l, cung, daGhi.get(l.id) ?? new Set())]));
  const r = db().prepare(
    `UPDATE lenh_chuyen_lop SET nhan_xet_chung = j.nx, tu_dien = j.td, xac_nhan_boi = ?, xac_nhan_luc = ?, xac_nhan_thay = j.thay, sua_luc = ?
       FROM (SELECT json_extract(value, '$[0]') AS id, json_extract(value, '$[1]') AS nx, json_extract(value, '$[2]') AS td, json_extract(value, '$[3]') AS thay FROM json_each(?)) j
      WHERE lenh_chuyen_lop.id = j.id AND lenh_chuyen_lop.xac_nhan_luc IS NULL`,
  ).run(p.userId, luc, luc, JSON.stringify(ds.map(({ l, nx, q }) => [l.id, nx || null, JSON.stringify({ tuDien: tuDien.get(l.id)!, gvbmChuaBanGiao: chua.get(l.id), ...giuXacNhanCu(l.tu_dien) }), q.xacNhanThay ? 1 : 0])));
  if (r.changes !== ds.length) throw conflict('Phiếu vừa được xác nhận.');
  writeAuditLo(ds.map(({ l, q }) => ({ actorUserId: p.userId, action: 'ban_giao.xac_nhan', entityType: 'student', entityId: l.student_id, entityLabel: l.full_name, after: { lenhId: l.id, thay: q.xacNhanThay, gvbmChuaBanGiao: chua.get(l.id) } })));
  baoBanGiao(p, ds);
  baoHeadXacNhan(p.userId, p.fullName ?? null, ds.map((x) => x.l), baoGvDich(p.userId, ds.map(({ l }) => ({ l, chua: chua.get(l.id)! }))));   // N268 ③: Head cũng là GV lớp đích → chỉ một tin
  if (ds.some((x) => x.q.quaGiaoGvcn)) ghiNguoiLam(p, 'ban_giao', lop);   // rà #2280 P1-A
  dongBoViecChinh({ lenh: ids, boi: p.userId });   // S3 D1: việc con cuối xong → việc chính Chuyển lớp tự xong
}

/** Danh sách id web gửi (N577): số nguyên dương, không trùng, 1–200. */
export function docIds(x: unknown): number[] {
  if (!Array.isArray(x) || !x.length || x.length > 200 || x.some((i) => !Number.isSafeInteger(i) || i <= 0)) throw badRequest('Danh sách HV không hợp lệ.');
  return [...new Set(x as number[])];
}

/** N577: đọc các phiếu web gửi của MỘT lớp nguồn, kiểm quyền từng HV (GVCN cũ chỉ các quyết định ra lúc mình giữ lớp) TRƯỚC khi làm gì. */
function docPhieuNhieu(p: Principal, lopId: number, x: unknown) {
  const cam = () => forbidden('Chỉ GVCN lớp nguồn xác nhận bàn giao (Head xác nhận được khi lớp không có GVCN hoặc đã quá hạn).');
  if (!quyenBanGiao(p, { lop_nguon_id: lopId }).xacNhan) throw cam();
  const ids = docIds(x);
  const ls = db().prepare(`${LENH_PHIEU_SQL} WHERE l.lop_nguon_id = ? AND l.id IN (${DS_JSON}) ORDER BY l.id`).all(lopId, JSON.stringify(ids)) as any[];
  if (ls.length !== ids.length) throw notFound('Không tìm thấy quyết định chuyển lớp');
  const q = quyenTheoNgay(p, ls);
  if (ls.some((l) => !q(l).xacNhan)) throw cam();
  return ls.map((l) => ({ l, q: q(l) }));
}
/** Quyền trên từng lệnh CÙNG lớp nguồn: chỉ khác nhau theo ngày ra lệnh (N83) nên tính một lần mỗi ngày. */
function quyenTheoNgay(p: Principal, ls: readonly any[]): (l: any) => ReturnType<typeof quyenBanGiao> {
  const ngay = new Map<string, ReturnType<typeof quyenBanGiao>>();
  for (const l of ls) if (!ngay.has(l.ngay_ra_lenh)) ngay.set(l.ngay_ra_lenh, quyenBanGiao(p, l));
  return (l) => ngay.get(l.ngay_ra_lenh)!;
}

/**
 * N577: xác nhận một lần mọi HV web chọn, theo nhận xét ĐÃ LƯU (`nhan_xet_chung`), không nhận chữ từ web. HV thiếu nhận xét, đã có người xác nhận, quyết định vừa huỷ
 * thì bỏ qua, không chặn HV khác. `luc` = dấu của lần bấm, gửi lại cho {@link hoanTacXacNhanNhieu}.
 */
export function xacNhanNhieu(p: Principal, lopId: number, body: { ids?: unknown }): { xacNhan: number[]; thieu: number; daXong: number; luc: string } {
  return ghiGop(() => tx(() => {
    const ds = docPhieuNhieu(p, lopId, body?.ids), luc = mocNghiepVu();
    const cho = ds.filter(({ l }) => !l.xac_nhan_luc && l.trang_thai !== 'huy' && coPhieu(l.huong) && l.han_gvcn);
    const cung = cungGvTheoLo(cho.map((x) => x.l));
    const du = cho.map((x) => ({ ...x, nx: String(x.l.nhan_xet_chung ?? '').trim(), cung: cung.get(x.l.id) })).filter((x) => x.cung?.gvcn || x.nx.length >= NHAN_XET_TOI_THIEU);
    if (du.length) chotPhieu(p, du, luc);
    return { xacNhan: du.map((x) => x.l.id as number), thieu: cho.length - du.length, daXong: ds.filter((x) => x.l.xac_nhan_luc).length, luc };
  }));
}

/** N577: Hoàn tác cả lần bấm — mở lại (như nút Mở lại) đúng các HV chính người này xác nhận ở lần `luc` và từ đó chưa ai sửa phiếu; còn lại giữ nguyên. */
export function hoanTacXacNhanNhieu(p: Principal, lopId: number, body: { ids?: unknown; luc?: unknown }): { traLai: number; giu: number } {
  return ghiGop(() => tx(() => {
    const ds = docPhieuNhieu(p, lopId, body?.ids).map((x) => x.l), truoc = truocQuayLai(ds.map((l) => l.id as number));
    /* HV vừa nghỉ, vừa quay lại học, quyết định vừa huỷ: không mở lại được (như `moLaiBanGiao`) — giữ HV đó, các HV khác vẫn trả lại. */
    const cua = ds.filter((l) => l.xac_nhan_boi === p.userId && l.xac_nhan_luc === body.luc && l.sua_luc === body.luc && l.trang_thai !== 'huy' && l.hv_status === 'active' && !truoc.has(l.id));
    if (cua.length) moLaiPhieu(p, cua);
    return { traLai: cua.length, giu: ds.length - cua.length };
  }));
}

/* N260 (chủ SP 16/12): GVCN xác nhận bàn giao → Head CN của lớp nguồn nhận chuông (Head là người đổi GVCN); người tự bấm không nhận tin của mình.
   Mở lại (cả Hoàn tác xác nhận) thu hồi tin; Hoàn tác Mở lại gửi lại đúng tin xác nhận cũ.
   N631: một lần bấm là MỘT tin. Một HV: khoá `{loại}:{lệnh}`; nhiều HV: `{loại}:{lớp nguồn}:{các lệnh nối '.'}` — thu hồi (`thuTin`) bớt đúng HV. */
const KHOA_TIN_XN = (lenhId: number) => `ban_giao_xn:${lenhId}`;
/** Tin "Mở lại" trong chuông gộp sửa-việc-đã-xong (`baoSuaXong`) — cùng chữ khi thu hồi. */
const MUC_MO_LAI = (ten: string) => `mở lại bàn giao ${ten}`;
function baoHeadXacNhan(boi: number, tenBoi: string | null, ls: readonly any[], daBao: ReadonlyMap<number, ReadonlySet<number>>): void {
  const lop = ls[0].lop_nguon_id as number;   // các lệnh cùng lớp nguồn
  const cn = (db().prepare('SELECT branch_id FROM classes WHERE id = ?').get(lop) as { branch_id: number | null } | undefined)?.branch_id;
  const head = headCua(cn);
  if (!head || head === boi) return;
  const bao = ls.filter((l) => !daBao.get(l.id)?.has(head));
  if (bao.length) notifyLo([{ nhom: 'biet', userId: head, kind: 'giao_viec', title: `${tenBoi ?? 'GVCN'} đã xác nhận bàn giao ${tenHoacSo(bao)} · ${bao[0].nguon_code}`, ...cuaLan(KHOA_TIN_XN, bao), duong: duongPhieuBanGiao(lop) }]);
}

/** Một HV: tên; nhiều HV: "n HV". */
const tenHoacSo = (ls: readonly any[]): string => (ls.length > 1 ? `${ls.length} HV` : ls[0].full_name);
/** Khoá, HV và chỗ gắn của tin một lần bấm (các phiếu cùng lớp nguồn). */
const cuaLan = (khoa: (id: number) => string, ls: readonly any[]) => (ls.length > 1
  ? { entityType: 'class', entityId: ls[0].lop_nguon_id as number, dedupKey: `${khoa(ls[0].lop_nguon_id)}:${ls.map((l) => l.id).join('.')}`, hv: ls.map((l) => l.student_id as number) }
  : { entityType: 'student', entityId: ls[0].student_id as number, dedupKey: khoa(ls[0].id), hv: [ls[0].student_id as number] });
/** TRONG tx: rút các phiếu khỏi tin của chúng. Tin một HV thì gỡ; tin nhiều HV bớt đúng HV đó, không bật lại, hết HV mới gỡ. */
function thuTin(khoa: readonly ((id: number) => string)[], ids: readonly number[]): void {
  const conn = db();
  conn.prepare(`DELETE FROM notifications WHERE dedup_key IN (${DS_JSON})`).run(JSON.stringify(ids.flatMap((id) => khoa.map((k) => k(id)))));
  const lop = (conn.prepare(`SELECT DISTINCT lop_nguon_id AS l FROM lenh_chuyen_lop WHERE id IN (${DS_JSON})`).all(JSON.stringify(ids)) as { l: number }[]).flatMap((r) => khoa.map((k) => `${k(r.l)}:`));
  const tin = conn.prepare(`SELECT n.id, n.dedup_key AS k, n.title FROM json_each(?) j CROSS JOIN notifications n WHERE n.dedup_key >= j.value AND n.dedup_key < substr(j.value, 1, length(j.value) - 1) || ';'`).all(JSON.stringify(lop)) as { id: number; k: string; title: string }[];
  const sua = tin.flatMap((t) => { const cu = t.k.split(':')[2].split('.').map(Number), con = cu.filter((x) => !ids.includes(x)); return con.length < cu.length ? [{ ...t, cu, con }] : []; });
  if (!sua.length) return;
  const hv = new Map((conn.prepare(`SELECT l.id, l.student_id, s.full_name FROM lenh_chuyen_lop l JOIN students s ON s.id = l.student_id WHERE l.id IN (${DS_JSON})`).all(JSON.stringify([...new Set(sua.flatMap((t) => t.con))])) as { id: number; student_id: number; full_name: string }[]).map((r) => [r.id, r]));
  for (const t of sua) {
    const con = t.con.flatMap((x) => hv.get(x) ?? []);   // HV đã xoá hẳn thì quyết định không còn
    if (!con.length) { conn.prepare('DELETE FROM notifications WHERE id = ?').run(t.id); continue; }
    conn.prepare('UPDATE notifications SET title = ?, dedup_key = ?, hv = ? WHERE id = ?').run(t.title.replace(`${t.cu.length} HV`, () => tenHoacSo(con)), `${t.k.split(':').slice(0, 2).join(':')}:${con.map((x) => x.id).join('.')}`, JSON.stringify(con.map((x) => x.student_id)), t.id);
  }
}

/**
 * N268 ③ (chủ SP 17/12, thay N206 Q5): GVCN xác nhận bàn giao → GV lớp đích (GVCN + GVBM các môn HV học ở lớp mới, phân công hiệu lực hôm nay) nhận MỘT chuông,
 * bấm mở hồ sơ lớp đích + phiếu của HV. Sửa không báo lại (`suaBanGiao` không gọi; khoá theo lệnh). Mở lại thu hồi, Hoàn tác Mở lại gửi lại. Câu: 1 đọc + 1 ghi.
 */
const KHOA_TIN_DICH = (lenhId: number) => `ban_giao_xong:${lenhId}`;
/** `chua` = môn chưa có câu bàn giao (N295 ㉗): không chặn xác nhận, tin của GVCN lớp đích nói rõ. Trả: lệnh → người đã nhận tin. */
function baoGvDich(boi: number, ds: readonly { l: any; chua: readonly string[] }[]): Map<number, Set<number>> {
  const ra = new Map<number, Set<number>>(), dich = [...new Set(ds.map(({ l }) => l.lop_dich_id as number | null).filter((x): x is number => !!x))];
  if (!dich.length) return ra;
  const homNay = demoToday();
  const gv = db().prepare(
    `SELECT ta.class_id, ta.user_id, ta.is_core, ta.skill, c.programme_code AS ct, c.code AS dich FROM teacher_assignments ta JOIN classes c ON c.id = ta.class_id
      WHERE ta.class_id IN (${DS_JSON}) AND ta.status = 'active' AND ta.effective_from <= ? AND (ta.effective_to IS NULL OR ta.effective_to >= ?)`,
  ).all(JSON.stringify(dich), homNay, homNay) as { class_id: number; user_id: number; is_core: number; skill: string | null; ct: string | null; dich: string }[];
  /** người × lớp đến → các phiếu của lần bấm (N631: một tin). */
  const tin = new Map<string, { u: number; dich: string; gvcn: boolean; ds: { l: any; chua: readonly string[] }[] }>();
  for (const { l, chua } of ds) {
    const cua = gv.filter((r) => r.class_id === l.lop_dich_id);
    if (!cua.length) continue;
    const hoc = boMonBanGiaoCt(cua[0].ct, l.mdk);   // môn HV học ở lớp mới (N13), dạng kỹ năng GV
    const nhan = new Set(cua.filter((r) => r.is_core || (!!r.skill && hoc.includes(r.skill))).map((r) => r.user_id));
    nhan.delete(boi);
    const gvcn = new Set(cua.filter((r) => r.is_core).map((r) => r.user_id));
    for (const u of nhan) { const k = `${u}|${l.lop_dich_id}`; (tin.get(k) ?? tin.set(k, { u, dich: cua[0].dich, gvcn: gvcn.has(u), ds: [] }).get(k)!).ds.push({ l, chua }); }
    ra.set(l.id, nhan);
  }
  /* Chuông: loại "Đã có bàn giao" · dòng "{nguồn} → {đích}" · HV (một dòng, không lặp — `truongTin`). */
  notifyLo([...tin.values()].map(({ u, dich, gvcn, ds: cua }) => {
    const ls = cua.map((x) => x.l), chu = (x: { chua: readonly string[] }) => (gvcn && x.chua.length ? `Chưa bàn giao: ${x.chua.join(', ')}` : '');
    return { nhom: 'biet' as const, userId: u, kind: 'ban_giao_xong', title: `Đã có bàn giao · ${tenHoacSo(ls)} · ${ls[0].nguon_code} → ${dich}`, ...cuaLan(KHOA_TIN_DICH, ls),
      body: ls.length > 1 ? JSON.stringify({ rieng: Object.fromEntries(cua.map((x) => [x.l.student_id, chu(x)])) }) : chu(cua[0]) || null,
      duong: `/hoc-vien/lop/${ls[0].lop_dich_id}${ls.length > 1 ? '' : `?ban-giao=${ls[0].id}`}` };
  }));
  return ra;
}

/** TRONG tx: huỷ quyết định → gỡ tin "Đã có bàn giao" (GV lớp đích không còn quyền mở); khôi phục → gửi lại nếu phiếu đã xác nhận. */
export const thuTinBanGiao = (lenhIds: readonly number[]): void => thuTin([KHOA_TIN_DICH], lenhIds);
export function guiLaiTinBanGiao(boi: number, lenhId: number): void {
  const l = docLenhPhieu(lenhId);
  if (l.xac_nhan_luc) baoGvDich(boi, [{ l, chua: JSON.parse(l.tu_dien ?? '{}').gvbmChuaBanGiao ?? [] }]);
}

/** Hành trình bàn giao (khoá `ban_giao:{lệnh}`), một câu cho mọi HV. Chuông GV lớp đích: `baoGvDich` (N268 ③). */
function baoBanGiao(p: Principal, ds: readonly { l: any; nx: string }[]): void {
  const homNay = demoToday(), luc = nowIso();
  chenNhieuDong('INSERT INTO journey_events (student_id, event_type, event_date, title, detail, ref_table, ref_id, dedup_key, created_by, created_at)',
    ds.map(({ l, nx }) => [l.student_id, 'handover', homNay, `Bàn giao từ ${l.nguon_code}`, nx, 'lenh_chuyen_lop', l.id, `ban_giao:${l.id}`, p.userId, luc]), ' ON CONFLICT(dedup_key) WHERE dedup_key IS NOT NULL DO NOTHING');
}

/**
 * ④c (PTA 03/12 — bảng rà chặn L5, "không khoá cứng"): GVCN lớp nguồn / Head MỞ LẠI phiếu đã xác nhận — về chưa xác nhận: nhận xét chung giữ làm nháp, phần tự
 * điền đọc sống, việc GVCN hiện lại; việc GVBM KHÔNG sinh lại (ngày xác nhận đầu giữ ở `xacNhanCu`). Hành trình cũ đổi khoá (giữ làm lịch sử, xác nhận lại ghi
 * sự kiện mới); nhật ký ghi người / lúc xác nhận trước. Cùng người được Sửa (`suaBanGiao`).
 */
export function moLaiBanGiao(p: Principal, lenhId: number): void {
  const l = docLenhPhieu(lenhId);
  if (l.trang_thai === 'huy') throw badRequest('Quyết định chuyển lớp đã huỷ — không mở lại bàn giao được.');
  const q = quyenBanGiao(p, l, undefined, { ct: l.ct });
  if (!q.xacNhan && !coTheRaLenh(boVaiCx(p), l.lop_nguon_id)) throw forbidden('Chỉ GVCN lớp nguồn hoặc Head mở lại được bàn giao.');
  if (!l.xac_nhan_luc) throw conflict('Phiếu chưa xác nhận — viết nhận xét chung rồi Xác nhận bàn giao.');
  /* N128 ①: HV đã tạm dừng / nghỉ → không còn việc Bàn giao (viecBanGiao lọc `s.status = 'active'`) — mở lại sẽ thành phiếu chờ không ai thấy. */
  if (l.hv_status !== 'active') throw loi(400, '{ten} không còn học — không mở lại bàn giao được.', { ten: l.full_name });
  /* N539 ⑨: cùng lý do — HV nghỉ rồi quay lại thì phiếu cũ chưa xác nhận không là việc của ai (`CON_PHIEU_SQL`). Phiếu đã xác nhận vẫn đọc và Sửa được. */
  if (truocQuayLai([lenhId]).size) throw loi(400, '{ten} đã nghỉ rồi quay lại học — không mở lại bàn giao được.', { ten: l.full_name });
  tx(() => { moLaiPhieu(p, [l]); });
}
/** Lệnh nào ra trước lần HV nghỉ rồi quay lại học. */
const truocQuayLai = (ids: readonly number[]): Set<number> =>
  new Set((db().prepare(`SELECT l.id FROM lenh_chuyen_lop l WHERE l.id IN (${DS_JSON}) AND ${LENH_TRUOC_QUAY_LAI_SQL('l')}`).all(JSON.stringify(ids)) as { id: number }[]).map((r) => r.id));

/** TRONG tx: mở lại các phiếu đã xác nhận CÙNG lớp nguồn (đã kiểm quyền, kiểm HV còn học) — dùng chung cho Mở lại một HV và Hoàn tác cả nhóm (N577). Số câu không theo số HV. */
function moLaiPhieu(p: Principal, ls: readonly any[]): void {
  const conn = db(), luc = mocNghiepVu(), lucThat = nowIso(), homNay = demoToday(), ids = ls.map((l) => l.id as number), lop = ls[0].lop_nguon_id as number;
  /* Chủ SP 09/12 trưa (thay rà #2578 ②): bỏ xác nhận = về đang làm — hạn giữ; đã qua → hôm nay + 3. */
  const han = (l: any): string => (l.han_gvcn && l.han_gvcn >= homNay ? l.han_gvcn : addDays(homNay, 3));
  /* Rà PTA #2578 ①: giữ nguyên bản đã xác nhận (chụp tự điền, nhận xét, người / lúc / thay) trong `moLai` — Hoàn tác trả lại đúng bản đó, không mất dữ liệu. */
  const chup = (l: any) => JSON.stringify({ xacNhanCu: giuXacNhanCu(l.tu_dien).xacNhanCu ?? l.xac_nhan_luc,
    moLai: { luc, lucThat, boi: p.userId, xacNhanLuc: l.xac_nhan_luc, xacNhanBoi: l.xac_nhan_boi, thay: l.xac_nhan_thay, tuDien: l.tu_dien, nhanXet: l.nhan_xet_chung, hanGvcn: l.han_gvcn } });
  const r = conn.prepare(
    `UPDATE lenh_chuyen_lop SET xac_nhan_boi = NULL, xac_nhan_luc = NULL, xac_nhan_thay = 0, tu_dien = j.td, han_gvcn = j.han, sua_luc = ?
       FROM (SELECT json_extract(value, '$[0]') AS id, json_extract(value, '$[1]') AS td, json_extract(value, '$[2]') AS han, json_extract(value, '$[3]') AS luc FROM json_each(?)) j
      WHERE lenh_chuyen_lop.id = j.id AND lenh_chuyen_lop.xac_nhan_luc = j.luc`,
  ).run(luc, JSON.stringify(ls.map((l) => [l.id, chup(l), han(l), l.xac_nhan_luc])));
  if (r.changes !== ls.length) throw conflict('Phiếu vừa đổi — tải lại rồi thử lại.');
  conn.prepare(`UPDATE journey_events SET dedup_key = dedup_key || ? WHERE dedup_key IN (${DS_JSON})`).run(`:mo_lai:${luc}`, JSON.stringify(ids.map((id) => `ban_giao:${id}`)));
  writeAuditLo(ls.map((l) => ({ actorUserId: p.userId, action: 'ban_giao.mo_lai', entityType: 'student', entityId: l.student_id, entityLabel: l.full_name,
    before: { lenhId: l.id, xacNhanLuc: l.xac_nhan_luc, xacNhanBoi: l.xac_nhan_boi, thay: !!l.xac_nhan_thay, hanGvcn: l.han_gvcn, nhanXetChung: l.nhan_xet_chung, tuDien: l.tu_dien },
    after: { lenhId: l.id, xacNhanLuc: null, hanGvcn: han(l) } })));
  dongBoViecChinh({ lenh: ids, boi: p.userId });   // S3 D1
  thuTin([KHOA_TIN_XN, KHOA_TIN_DICH], ids);   // N260 + N268 ③: thu hồi tin của Head và GV lớp đích
  /* Chủ SP 09/12 trưa; agent PR-38c: chữ "Mở lại" như nút. Nhiều HV: một lần gọi, nối các mục đúng như gọi từng HV; mục tin gộp đã có thì không thêm. */
  const v = docViec('ban_giao', lop), muc = ls.map((l) => MUC_MO_LAI(l.full_name));
  const cu = ls.length > 1 ? new Set((conn.prepare(`SELECT title FROM notifications WHERE dedup_key = ?`).all(`gv:ban_giao:${lop}:sua:${p.userId}:${Math.floor(Date.now() / 1_800_000)}`) as { title: string }[])   // khoá như `khoaSua` (giaoViec.ts)
    .flatMap((t) => mucDaSua(t.title, `${p.fullName ?? 'Ai đó'} đã `, 'ban_giao', v.tieuDe))) : new Set<string>();
  baoSuaXong(v, p, muc.filter((m) => !cu.has(m)).join(', ') || muc[0]);
}

/**
 * Rà PTA #2578 ⑤ ("luôn Hoàn tác ngắn"): người vừa Mở lại, trong {@link HOAN_TAC_PHUT} phút và khi phiếu chưa ai xác nhận lại — trả lại đúng bản đã xác nhận
 * (người / lúc / thay, chụp tự điền, nhận xét, hạn GVCN) và sự kiện Hành trình. Câu GVBM ghi trong lúc mở vẫn giữ (chỉ đếm lại "GVBM chưa bàn giao").
 */
export function hoanTacMoLaiBanGiao(p: Principal, lenhId: number): void {
  const l = docLenhPhieu(lenhId);
  const m = l.tu_dien ? (JSON.parse(l.tu_dien).moLai as Record<string, any> | undefined) : undefined;
  if (l.xac_nhan_luc || !m) throw conflict('Phiếu đã xác nhận lại hoặc không vừa mở lại — không còn gì để hoàn tác.');
  if (m.boi !== p.userId) throw forbidden('Chỉ người vừa mở lại hoàn tác được — người khác dùng Xác nhận.');
  /* Giờ thật (mốc nghiệp vụ bản demo lùi theo ngày demo). */
  if (Date.now() - Date.parse(m.lucThat) > HOAN_TAC_PHUT * 60_000) throw conflict('Đã quá thời gian hoàn tác — dùng Xác nhận bàn giao.');
  tx(() => {
    const conn = db();
    const cu = m.tuDien ? JSON.parse(m.tuDien) : null;
    const chua = chuaBanGiaoCua({ ...l, xac_nhan_luc: m.xacNhanLuc });
    const tuDien = cu ? JSON.stringify({ ...cu, gvbmChuaBanGiao: chua }) : null;
    const r = conn.prepare(
      `UPDATE lenh_chuyen_lop SET xac_nhan_boi = ?, xac_nhan_luc = ?, xac_nhan_thay = ?, tu_dien = ?, nhan_xet_chung = ?, han_gvcn = ?, sua_luc = ?
        WHERE id = ? AND xac_nhan_luc IS NULL AND tu_dien = ?`,
    ).run(m.xacNhanBoi, m.xacNhanLuc, m.thay ? 1 : 0, tuDien, m.nhanXet ?? null, m.hanGvcn ?? null, mocNghiepVu(), lenhId, l.tu_dien);
    if (!r.changes) throw conflict('Phiếu vừa đổi — tải lại rồi thử lại.');
    if (!conn.prepare('SELECT 1 FROM journey_events WHERE dedup_key = ?').get(`ban_giao:${lenhId}`)) {
      conn.prepare('UPDATE journey_events SET dedup_key = ? WHERE dedup_key = ?').run(`ban_giao:${lenhId}`, `ban_giao:${lenhId}:mo_lai:${m.luc}`);
    }
    writeAudit({ actorUserId: p.userId, action: 'ban_giao.hoan_tac_mo_lai', entityType: 'student', entityId: l.student_id, entityLabel: l.full_name,
      before: { lenhId, xacNhanLuc: null }, after: { lenhId, xacNhanLuc: m.xacNhanLuc, xacNhanBoi: m.xacNhanBoi } });
    dongBoViecChinh({ lenh: [lenhId] , boi: p.userId });   // S3 D1
    /* Agent PR-38c · Cần thiết 5: thu hồi tin "Mở lại"; N260: Head nhận lại tin xác nhận cũ (người xác nhận cũ; người đang bấm không nhận tin của mình). */
    thuSuaXong(docViec('ban_giao', l.lop_nguon_id), p, MUC_MO_LAI(l.full_name));
    const daBao = baoGvDich(p.userId, [{ l, chua }]);   // N268 ③: GV lớp đích nhận lại tin
    if (m.xacNhanBoi) {
      const tenXn = (conn.prepare('SELECT full_name FROM users WHERE id = ?').get(m.xacNhanBoi) as { full_name: string } | undefined)?.full_name ?? null;
      if (headCua((conn.prepare('SELECT branch_id FROM classes WHERE id = ?').get(l.lop_nguon_id) as any)?.branch_id) !== p.userId) baoHeadXacNhan(m.xacNhanBoi, tenXn, [l], daBao);
    }
  });
}

/** PR-B: nhận xét chung của GVCN lưu NHÁP khi rời ô (chống mất chữ) — chỉ khi chưa xác nhận, KHÔNG kiểm ≥ 15 (Xác nhận vẫn kiểm). */
export function luuNhapNhanXet(p: Principal, lenhId: number, chu: unknown, vuaLuu?: unknown): void {
  const l = docLenhPhieu(lenhId);
  if (l.trang_thai === 'huy') throw badRequest('Quyết định chuyển lớp đã huỷ — không xác nhận bàn giao được.');
  const qn = quyenBanGiao(p, l, undefined, { ct: l.ct });
  if (!qn.xacNhan) throw forbidden('Chỉ GVCN lớp nguồn xác nhận bàn giao (Head xác nhận được khi lớp không có GVCN hoặc đã quá hạn).');
  const nx = chuTuDo(chu, 'Nhận xét chung', TRAN_CHU_DAI);   // N138
  tx(() => {
    if (vuaLuu !== undefined) giuChuMoi(vuaLuu, (db().prepare('SELECT nhan_xet_chung AS nx FROM lenh_chuyen_lop WHERE id = ?').get(lenhId) as { nx: string | null }).nx, nx);
    if (!db().prepare('UPDATE lenh_chuyen_lop SET nhan_xet_chung = ? WHERE id = ? AND xac_nhan_luc IS NULL').run(nx, lenhId).changes) throw badRequest('Phiếu đã xác nhận — dùng Sửa.');
  });
}

/**
 * OV-7a: SỬA phiếu đã xác nhận — GVCN lớp nguồn (hoặc Quản lý xác nhận thay), mọi lúc (OV-13h, chủ SP 15/10 — bỏ khoá ngày chuyển lớp). Lưu lại = nhận xét chung
 * mới + chụp lại phần tự điền; người / lúc xác nhận đầu giữ. Hành trình: sự kiện cũ đổi khoá (giữ làm lịch sử) rồi ghi sự kiện mới.
 */
export function suaBanGiao(p: Principal, lenhId: number, nhanXetChung: string, vuaLuu?: unknown): void {
  const l = docLenhPhieu(lenhId);
  if (l.trang_thai === 'huy') throw badRequest('Quyết định chuyển lớp đã huỷ — không sửa bàn giao được.');
  if (!l.xac_nhan_luc) throw badRequest('Phiếu chưa xác nhận — viết nhận xét chung rồi Xác nhận bàn giao.');
  const q = quyenBanGiao(p, l, undefined, { ct: l.ct });
  if (!q.xacNhan && !coTheRaLenh(boVaiCx(p), l.lop_nguon_id)) throw forbidden('Chỉ GVCN lớp nguồn hoặc Head sửa được nhận xét chung của bàn giao.');
  const nx = String(nhanXetChung ?? '').trim();
  const cung = cungGvTheoLo([l]).get(l.id);
  if (!cung?.gvcn && nx.length < NHAN_XET_TOI_THIEU) throw loi(400, 'Nhận xét chung cần ít nhất {NHAN_XET_TOI_THIEU} ký tự.', { NHAN_XET_TOI_THIEU });
  tx(() => {
    const conn = db();
    if (vuaLuu !== undefined) giuChuMoi(vuaLuu, (conn.prepare('SELECT nhan_xet_chung AS nx FROM lenh_chuyen_lop WHERE id = ?').get(lenhId) as { nx: string | null }).nx, nx);
    const tuDien = tuDienTheoLo({ id: l.lop_nguon_id, ct: l.ct }, [l]).get(l.id)!;
    conn.prepare('UPDATE lenh_chuyen_lop SET nhan_xet_chung = ?, tu_dien = ?, sua_luc = ? WHERE id = ?')
      .run(nx || null, JSON.stringify({ tuDien, gvbmChuaBanGiao: chuaBanGiaoCua(l, cung), ...giuXacNhanCu(l.tu_dien) }), mocNghiepVu(), lenhId);
    if (nx !== (l.nhan_xet_chung ?? '')) {
      conn.prepare(`UPDATE journey_events SET dedup_key = dedup_key || ? WHERE dedup_key = ?`).run(`:sua:${nowIso()}`, `ban_giao:${lenhId}`);
      baoBanGiao(p, [{ l, nx }]);
      baoSuaXong(docViec('ban_giao', l.lop_nguon_id), p, `sửa bàn giao ${l.full_name}`);   // chủ SP 09/12 trưa
    }
    writeAudit({ actorUserId: p.userId, action: 'ban_giao.sua', entityType: 'student', entityId: l.student_id, entityLabel: l.full_name,
      before: { lenhId, nhanXetChung: l.nhan_xet_chung }, after: { lenhId, nhanXetChung: nx } });
  });
}

// ==================================================================== VIỆC (Công việc › Vận hành) — gộp theo lớp, đọc theo lô

export type ViecBanGiao =
  | { loai: 'gvcn'; userId: number; lopId: number; code: string; n: number; daXacNhan: number; chua: string[]; han: string; motEm: { ten: string; lopDich: string | null } | null; emIds: number[]; /** Tên theo `emIds`. */ tenHv: string[];
      /** N126 ⑩ (mockup b6 "Bàn giao → MB BE 05"): lớp đích của việc (mọi em cùng lớp) — nhiều lớp: nối " · ". */ dich: string | null;
      /** LPB-1 (N73 ⑤): việc đã giao — tên người giao. */ giaoBoi?: string | null }
  | { loai: 'gvbm'; userId: number; lopId: number; code: string; mon: string; monNgan: string; daGhi: number; n: number; han: string; emIds: number[]; tenHv: string[]; dich: string | null;
      /** N269 ⑪: cặp [lệnh, em] còn chưa ghi + hạn của lệnh — Tuyến khung một lần chuyển lọc theo lệnh của lô (không theo id HV). */ lenhEm: [number, number, string][];
      /** LPB-1: id khung Bàn giao môn (lớp × môn) — null khi chưa có dòng; việc gộp nhiều môn: của môn đầu. */ khungId?: number | null; giaoBoi?: string | null; /** N287: môn được giao tay cho người này. */ giaoTay?: boolean;
      /** AUDIT-1611 B3-09: còn đúng một em → tên em + lớp đến (như dòng GVCN). */
      motEm: { ten: string; lopDich: string | null } | null;
      /** Việc gộp nhiều môn của cùng GV (W1 · W2, L · R…): số em từng môn. */
      tung?: { mon: string; monNgan: string; daGhi: number; n: number }[] };

/**
 * Việc bàn giao của MỘT người: GVCN — MỘT việc mỗi lớp nguồn có lệnh (không `huy`, có phiếu, còn phiếu chưa xác nhận); GVBM — MỘT việc mỗi (lớp,
 * môn) còn em chưa ghi. Ba câu đọc cho mọi lớp của người xem (phân công · lệnh · dòng môn), không hỏi lại theo em.
 * OV-11c (CV-8): `userId` null = việc của MỌI người được phân công (Công việc › Của GV) — vẫn ba câu, không hỏi lại theo người.
 */
/** MON-CT-1311 PR 2: một bộ nhớ cho cả lượt gọi (cả NGOÀI request) — bộ môn chương trình (`boMonCt`) đọc một lần, không một câu mỗi lệnh / em. */
/** `lopId` (TD-VIEC, hồ sơ lớp): chỉ việc của lớp nguồn này — việc tính theo từng (người, lớp), lớp khác không ảnh hưởng. */
export function viecBanGiao(userId: number | null, branchId?: number | null, lopVao?: number | readonly number[] | null): ViecBanGiao[] {
  /* Rà #2280: nhiều lớp một lượt (khung Bàn giao môn theo lô). */
  const lopDs = Array.isArray(lopVao) ? lopVao : lopVao ? [lopVao as number] : null;
  const lopId = lopDs?.length === 1 ? lopDs[0] : null;
  return trongBoNho(() => {
    /* LPB-1 (N73 ⑤): khung Bàn giao (GVCN theo lớp nguồn · GVBM theo lớp × môn) — việc đã giao đứng tên người được giao, rời dòng người mặc định; hạn đặt tay thắng.
       Một người: + lớp có việc giao cho người đó (tính như "mọi người" ở các lớp đó rồi lọc). Không có dòng giao → 0 câu thêm. */
    if (!giaoCoBanGiao()) return gopViecMon(viecBanGiaoGoc(userId, branchId, lopDs));
    const ganGiao = (ds: ViecBanGiao[]) => ds.map((v) => {
      const g = v.loai === 'gvcn' ? giaoCua('ban_giao', v.lopId) : giaoCua('ban_giao_mon', `${v.lopId}:${v.mon}`);
      if (!g) return v;
      return { ...v, ...(g.pt ? { userId: g.pt, giaoBoi: g.giaoTen } : {}), ...(v.loai === 'gvbm' ? { khungId: g.id } : {}) } as ViecBanGiao;
    });
    let ds = ganGiao(viecBanGiaoGoc(userId, branchId, lopDs));
    if (userId !== null) {
      const them = [...new Set(giaoChoNguoi(userId, 'ban_giao', 'ban_giao_mon').map((g) => (g.loai === 'ban_giao' ? g.id : g.lop!)))].filter((l) => !lopDs || lopDs.includes(l));
      ds = [...ds, ...(them.length ? ganGiao(viecBanGiaoGoc(null, branchId, them)) : [])].filter((v) => v.userId === userId);
    }
    const da = new Set<string>();
    return gopViecMon(ds.filter((v) => { const k = `${v.loai}:${v.userId}:${v.lopId}:${v.loai === 'gvbm' ? v.mon : ''}`; return da.has(k) ? false : (da.add(k), true); }));
  });
}
/** Đợt 80a câu 16: phần thêm ở tin "Bạn nhận lớp" của GVCN mới khi họ phải viết phiếu bàn giao ở lớp đó (phiếu của GVCN cũ đã nghỉ, N83); không có phiếu nào thì rỗng. */
export function duoiPhieuBanGiao(userId: number, lopId: number): string {
  const v = viecBanGiao(userId, null, lopId).find((x) => x.loai === 'gvcn');
  const n = v?.loai === 'gvcn' ? v.n - v.daXacNhan : 0;
  return n > 0 ? ` · phải viết ${n} phiếu bàn giao, hạn ${ngayNgan(v!.han)}` : '';
}
/** Đợt 81b: bấm tin, dòng tin nhắc phiếu thì mở việc bàn giao của lớp đó (GV bộ môn thì việc môn của mình, `moViecGoc`). */
export const duongPhieuBanGiao = (lopId: number): string => `/cong-viec?viec=ban_giao:${lopId}`;
/** Đợt 61 ý 29: các môn người này phải bàn giao ở lớp nguồn trong đợt còn dở (môn đã ghi vẫn kể, để câu Mô tả đứng yên; hết dở thì đợt mới nhất), mỗi môn kèm lớp đích. */
export function monBanGiaoCua(userId: number, lopId: number): { mon: string; dich: string }[] {
  const can = new Map<string, Set<number>>();
  const viec = trongBoNho(() => viecBanGiaoGoc(userId, null, [lopId], can));
  const lenh = new Map((db().prepare('SELECT l.id, l.tuan_bat_dau AS tuan, c.code FROM lenh_chuyen_lop l LEFT JOIN classes c ON c.id = l.lop_dich_id WHERE l.lop_nguon_id = ?').all(lopId) as { id: number; tuan: string; code: string | null }[])
    .map((r) => [r.id, { dot: tuanDotBanGiao(r.tuan), code: r.code }]));
  const dotCua = (ids: Iterable<number>) => [...ids].map((id) => lenh.get(id)!.dot).sort();
  const dang = dotCua(viec.flatMap((v) => (v.loai === 'gvbm' ? v.lenhEm.map(([id]) => id) : []))), dot = new Set(dang.length ? dang : dotCua([...can.values()].flatMap((x) => [...x])).slice(-1));
  return [...can].map(([mon, ids]) => ({ mon, ds: [...ids].map((id) => lenh.get(id)!).filter((l) => dot.has(l.dot)) })).filter((m) => m.ds.length)
    .map((m) => ({ mon: m.mon, dich: [...new Set(m.ds.flatMap((l) => l.code ?? []))].sort().join(', ') }));
}
/** Có dòng khung Bàn giao (giao / hạn) nào đang mở — bỏ phần tính thêm khi không có (thường). */
const giaoCoBanGiao = () => [...giaoKhung().values()].some((g) => g.loai === 'ban_giao' || g.loai === 'ban_giao_mon');
/** `canOut` (PR-39): ghi lệnh cần ghi từng môn (`mon` → id lệnh, mọi GV) — panel Bàn giao môn đếm đúng tập của việc / Tuyến, kể cả khi đã ghi đủ (việc không còn). */
function viecBanGiaoGoc(userId: number | null, branchId?: number | null, lopIds?: readonly number[] | null, canOut?: Map<string, Set<number>>): ViecBanGiao[] {
  const conn = db();
  const dk = [`ta.status = 'active'`, ...(userId !== null ? ['ta.user_id = ?'] : []), ...(branchId ? ['c.branch_id = ?'] : []), ...(lopIds ? [`ta.class_id IN (${DS_JSON})`] : [])];
  const da = phanCongDaNap();   // TL-VIEC: Công việc đã nạp mọi phân công một câu — lọc đúng WHERE dưới
  let pc = da
    ? da.filter((r) => (userId === null || r.userId === userId) && (!branchId || r.branchId === branchId))
      .map((r) => ({ user_id: r.userId, class_id: r.classId, is_core: r.isCore ? 1 : 0, skill: r.skill, code: r.code, ct: r.ct }))
    : conn.prepare(
      `SELECT ta.user_id, ta.class_id, ta.is_core, ta.skill, c.code, c.programme_code AS ct FROM teacher_assignments ta JOIN classes c ON c.id = ta.class_id
        WHERE ${dk.join(' AND ')}`,
    ).all(...[userId, branchId, lopIds && JSON.stringify(lopIds)].filter((x) => x !== null && x !== undefined)) as any[];
  if (lopIds) pc = pc.filter((r) => lopIds.includes(r.class_id));
  /* LPB-1: lớp có khung Bàn giao giao cho một người KHÔNG phân công ở lớp (vd. GV khác, Head) → dòng giả cho người đó: GVCN (xác nhận) hoặc đúng môn được giao. */
  const gia: { user_id: number; class_id: number; gvcn: boolean; mon: string | null }[] = [];
  for (const g of giaoKhung().values()) {
    if (!g.pt || (g.loai !== 'ban_giao' && g.loai !== 'ban_giao_mon')) continue;
    const lop = g.loai === 'ban_giao' ? g.id : g.lop!;
    if ((lopIds && !lopIds.includes(lop)) || (userId !== null && g.pt !== userId)) continue;
    gia.push({ user_id: g.pt, class_id: lop, gvcn: g.loai === 'ban_giao', mon: g.mon });
  }
  if (gia.length) {
    const lopGia = conn.prepare(`SELECT id, code, programme_code AS ct, branch_id FROM classes WHERE id IN (${DS_JSON})`).all(JSON.stringify([...new Set(gia.map((x) => x.class_id))])) as any[];
    for (const x of gia) {
      const l = lopGia.find((c) => c.id === x.class_id);
      if (!l || (branchId && l.branch_id !== branchId)) continue;
      pc = [...(pc as any[]), { user_id: x.user_id, class_id: x.class_id, is_core: x.gvcn ? 1 : 0, skill: null, code: l.code, ct: l.ct ?? null, chiMon: x.mon, gia: true }];
    }
  }
  const ids = [...new Set(pc.map((r) => r.class_id as number))];
  /*
   * N83 (PTA 30/11): + lớp GV cũ (phân công môn đã hết — `PC_CU_LENH_SQL`) còn lệnh tạo lúc họ giữ môn: vế OR trong CÙNG câu lệnh; `dg_json` = dòng môn đang chạy
   * + đã hết của lớp nguồn (người giữ môn ngày ra lệnh, `giuMon`). Không thêm câu (trần `/my-work`). Không có lớp nào → vẫn chạy một lượt (id 0) cho vế OR.
   */
  const lenhTheoId = new Map<number, any>();
  /* Đợt 88: Turso chỉ nhận câu sâu tối đa 100 tầng (`tests/doSau.ts`) → vế lồng sâu đứng cuối, nối bảng thay vì EXISTS lồng thêm. */
  /* Vế OR theo chỉ mục: có người → `idx_ta_user`; không (QL) → lớp của chi nhánh từ bảng lớp đã nhớ (`bangLop`, 0 câu) rồi `idx_ta_class`. */
  const thamCu = userId !== null ? [userId, ...(branchId ? [branchId] : [])]
    : [JSON.stringify([...bangLop()].filter(([id, c]) => (!branchId || c.branchId === branchId) && (!lopIds || lopIds.includes(id))).map(([id]) => id))];
  theoLoJson(ids.length ? ids : [0], (json) => {
    for (const r of conn.prepare(
      `SELECT l.id, l.student_id, l.lop_nguon_id, l.lop_dich_id, l.han_gvbm, l.han_gvcn, l.xac_nhan_luc, l.tuan_bat_dau, l.ngay_ra_lenh, ${MOC_HAN_LENH_SQL('l')} AS moc_han, l.mon_bo, s.full_name, d.code AS dich,
              n.code AS ma_nguon, n.branch_id AS cn_nguon, n.programme_code AS ct_nguon, d.programme_code AS ct_dich, ${MDK_SQL('l')} AS mdk, ${XAC_NHAN_CU_SQL('l')},
              (SELECT json_group_array(json_array(ta.user_id, ta.skill, substr(ta.effective_from, 1, 10), substr(ta.effective_to, 1, 10), ta.status != 'active', ta.is_core))
                FROM teacher_assignments ta WHERE ta.class_id = l.lop_nguon_id AND (ta.is_core = 1 OR ta.skill IS NOT NULL)
                  AND (ta.status = 'active' OR (${PC_CU_LENH_SQL('ta')}))) AS dg_json,
              CASE WHEN l.lop_dich_id IS NOT NULL THEN (SELECT json_group_array(json_array(ta.class_id, ta.user_id, ta.skill, ta.is_core))
                FROM teacher_assignments ta WHERE ta.status = 'active' AND ta.class_id IN (l.lop_nguon_id, l.lop_dich_id)) END AS pc_json
         FROM lenh_chuyen_lop l JOIN students s ON s.id = l.student_id JOIN classes n ON n.id = l.lop_nguon_id LEFT JOIN classes d ON d.id = l.lop_dich_id
        WHERE s.status = 'active' AND l.trang_thai != 'huy' AND ${CO_PHIEU_SQL('l')} AND NOT ${LENH_TRUOC_QUAY_LAI_SQL('l')}
          AND (l.lop_nguon_id IN (${DS_JSON}) OR l.lop_nguon_id IN (${userId !== null
          ? `SELECT ta.class_id FROM teacher_assignments ta JOIN classes c ON c.id = ta.class_id WHERE ta.user_id = ? AND ${PC_CU_LENH_SQL('ta')}${branchId ? ' AND c.branch_id = ?' : ''}`
          : `SELECT ta.class_id FROM json_each(?) js JOIN teacher_assignments ta ON ta.class_id = js.value WHERE ${PC_CU_LENH_SQL('ta')}`})) ORDER BY s.full_name`,   // rà #2545 ② (N128 ①): HV đã tạm dừng / nghỉ sau khi chuyển → không còn việc Bàn giao; N539 ⑩: quay lại học cũng không (cả môn GV chưa ghi của phiếu đã xác nhận)
    ).all(json, ...thamCu) as any[]) if (!lenhTheoId.has(r.id)) lenhTheoId.set(r.id, r);
  });
  const lenh = [...lenhTheoId.values()].filter((l) => !lopIds || lopIds.includes(l.lop_nguon_id));
  if (!lenh.length) return [];
  /* N83: dòng môn của lớp nguồn (một lần mỗi lớp) + phân công đã hết của GV cũ thành dòng (người, lớp) như phân công đang chạy. */
  const dongLop = new Map<number, (DongGiu & { userId: number })[]>();
  for (const l of lenh) {
    if (dongLop.has(l.lop_nguon_id)) continue;
    const rs = (JSON.parse(l.dg_json ?? '[]') as any[][]).map(([u, skill, tu, den, het, core]) => ({ userId: u as number, skill: skill as string | null, tu: tu as string, den: (den ?? null) as string | null, het: !!het, core: !!core }));
    dongLop.set(l.lop_nguon_id, rs);
    if (branchId && l.cn_nguon !== branchId) continue;
    for (const r of rs) if (r.het && (userId === null || r.userId === userId)) pc.push({ user_id: r.userId, class_id: l.lop_nguon_id, is_core: r.core ? 1 : 0, skill: r.skill, code: l.ma_nguon, ct: l.ct_nguon ?? null });
  }
  /* Khoá (người, lớp). */
  const lop = new Map<string, { userId: number; lopId: number; code: string; ct: string | null; gvcn: boolean; giaoCn: boolean; kyNang: Set<string>; chiMon: Set<string> }>();
  for (const r of pc) {
    const k = `${r.user_id}|${r.class_id}`;
    const x = lop.get(k) ?? { userId: r.user_id as number, lopId: r.class_id as number, code: r.code as string, ct: (r.ct ?? null) as string | null, gvcn: false, giaoCn: false, kyNang: new Set<string>(), chiMon: new Set<string>() };
    if (r.is_core) x.gvcn = true;
    if (r.is_core && r.gia) x.giaoCn = true;   // LPB-1: khung GVCN giao cho người này → mọi lệnh của lớp
    if (r.skill) x.kyNang.add(r.skill);
    if (r.chiMon) x.chiMon.add(r.chiMon);   // LPB-1: môn được giao (không phân công)
    lop.set(k, x);
  }

  const daGhi = new Set<string>();   // `${lenhId}:${mon}`
  theoLoJson(lenh.map((l) => l.id as number), (json) => {
    for (const r of conn.prepare(`SELECT lenh_id, mon FROM ban_giao_mon WHERE lam_lai = 0 AND lenh_id IN (${DS_JSON})`).all(json) as any[]) daGhi.add(`${r.lenh_id}:${r.mon}`);
  });
  /* Chủ SP 30/10: môn ở lớp mới vẫn đúng GV cũ dạy → không cần bàn giao (phân công lớp nguồn + đích đi cùng câu lệnh — không thêm lượt). */
  const pcLop: PhanCongLop = new Map();
  for (const l of lenh.filter((x) => x.pc_json)) {
    if (!pcLop.has(l.lop_nguon_id)) pcLop.set(l.lop_nguon_id, { ct: l.ct_nguon ?? null, rows: [] });
    if (!pcLop.has(l.lop_dich_id)) pcLop.set(l.lop_dich_id, { ct: l.ct_dich ?? null, rows: [] });
    for (const [classId, user_id, skill, is_core] of JSON.parse(l.pc_json) as any[][]) {
      const x = pcLop.get(classId)!;
      if (!x.rows.some((r) => r.user_id === user_id && r.skill === skill && r.is_core === is_core)) x.rows.push({ user_id, skill, is_core });
    }
  }
  /* N80: cả lệnh ĐÃ xác nhận (việc GVBM còn tới khi ghi) — môn cùng GV ở lớp mới vẫn không là việc. */
  const cung = cungGvTuPhanCong(lenh, pcLop);
  const giuMon = (l: any, ct: string | null, m: string): Set<number> => giuMonLuc(dongLop.get(l.lop_nguon_id) ?? [], ct, m, String(l.ngay_ra_lenh ?? '').slice(0, 10));
  /* BAN-GIAO-DOT (chủ SP 26/11): mỗi lớp nguồn chỉ các đợt còn em chờ (cùng hàm với panel) — "a/n đã xác nhận" của việc = của panel. */
  const theoLop = new Map<number, any[]>();
  for (const l of lenh) (theoLop.get(l.lop_nguon_id) ?? theoLop.set(l.lop_nguon_id, []).get(l.lop_nguon_id)!).push(l);
  const dot = new Map([...theoLop].map(([id, ds]) => [id, dotBanGiao(ds)]));
  /* Em không học môn (N13) không thành việc của GV môn đó. */
  /* L05 c7: môn GVCN / QL đã bỏ khỏi bàn giao của em → không thành việc, không đếm (hết em thì việc tự hết; Khôi phục thì hiện lại). */
  const boL = new Map(lenh.map((l) => [l.id as number, monBoCua(l)]));
  const hoc = (l: any, m: string) => boMonBanGiaoCt(l.ct_nguon ?? null, l.mdk).includes(m) && !boL.get(l.id)!.has(m);
  const canMon = (l: any, m: string) => hoc(l, m) && !daGhi.has(`${l.id}:${m}`) && !cung.get(l.id)?.mon.has(m);
  const dichCua = (ds: any[]) => [...new Set(ds.map((l) => l.dich as string | null).filter(Boolean))].join(' · ') || null;
  const hanCn = (l: any): string => hanTayCho(giaoCua('ban_giao', l.lop_nguon_id), l.moc_han) ?? l.han_gvcn;
  const hanMon = (l: any, m: string): string => hanTayCho(giaoCua('ban_giao_mon', `${l.lop_nguon_id}:${m}`), l.moc_han) ?? l.han_gvbm;
  const out: ViecBanGiao[] = [];
  for (const x of lop.values()) {
    const { lopId } = x;
    /* N83 (PTA 30/11): phiếu GVCN của lệnh thuộc GVCN NGÀY RA LỆNH — GVCN mới chỉ lệnh ra từ ngày nhận lớp; khung GVCN giao người: mọi lệnh. */
    const laCn = (l: any) => x.gvcn && (x.giaoCn || giuMon(l, x.ct, 'gvcn').has(x.userId));
    const cua = (dot.get(lopId) ?? []).filter(laCn);
    const chuaXn = cua.filter((l) => !l.xac_nhan_luc);
    const mons = boMonBanGiaoCt(x.ct);
    if (x.gvcn && chuaXn.length) {
      const thieu = mons.filter((m) => chuaXn.some((l) => canMon(l, m))).map((m) => tenMonNgan(x.ct, m));
      out.push({
        loai: 'gvcn', userId: x.userId, lopId, code: x.code, n: cua.length, daXacNhan: cua.length - chuaXn.length, chua: thieu,
        han: chuaXn.map(hanCn).filter(Boolean).sort()[0] ?? '',
        motEm: cua.length === 1 ? { ten: cua[0].full_name, lopDich: cua[0].dich ?? null } : null,
        emIds: cua.map((l) => l.student_id as number), tenHv: cua.map((l) => l.full_name as string), dich: dichCua(chuaXn),
      });
    }
    /* #8 (G4-06, chủ SP 11/11): GVCN dạy luôn môn của em → môn đó viết ngay trong phiếu GVCN (một việc "Bàn giao", không thêm "Bàn giao môn L / R") — lệnh của phiếu
       mình (`laCn`) không thành việc môn; lệnh của GVCN khác (đổi GVCN, N83) thì môn mình dạy vẫn là việc GVBM. */
    /* N80 (chủ SP 28/11): GVCN xác nhận KHÔNG thay phần GVBM — việc môn còn tới khi GVBM ghi, mọi lệnh của lớp (đợt có môn chưa ghi vẫn hiện ở panel — `dotBanGiao`).
       N83: chỉ lệnh tạo lúc người này giữ môn (`giuMon`); môn được giao (khung) thì mọi lệnh. */
    const tat = (theoLop.get(lopId) ?? []).filter((l) => conViecGvbm(l) && !laCn(l));
    for (const m of mons) {
      if (!x.chiMon.has(m) && !kyNangPhuTrach(x.ct, m).some((k) => x.kyNang.has(k))) continue;
      const cuaNguoi = (l: any) => x.chiMon.has(m) || giuMon(l, x.ct, m).has(x.userId);
      const canGhi = tat.filter((l) => hoc(l, m) && !cung.get(l.id)?.mon.has(m) && cuaNguoi(l));   // em cùng GV / không học môn không tính vào việc của GVBM
      if (canOut) for (const l of canGhi) (canOut.get(m) ?? canOut.set(m, new Set()).get(m)!).add(l.id as number);
      const chua = tat.filter((l) => canMon(l, m) && cuaNguoi(l));
      if (!chua.length) continue;
      out.push({
        loai: 'gvbm', userId: x.userId, lopId, code: x.code, ...(x.chiMon.has(m) ? { giaoTay: true } : {}), mon: m, monNgan: tenMonNgan(x.ct, m), daGhi: canGhi.length - chua.length, n: canGhi.length,
        han: chua.map((l) => hanMon(l, m)).filter(Boolean).sort()[0] ?? '',
        emIds: [...new Set(chua.map((l) => l.student_id as number))],   // PR-39: một HV hai lệnh = một HV (như việc gộp nhiều môn)
        tenHv: [...new Map(chua.map((l) => [l.student_id, l.full_name as string])).values()],
        lenhEm: chua.map((l): [number, number, string] => [l.id, l.student_id, hanMon(l, m)]),
        motEm: chua.length === 1 ? { ten: chua[0].full_name, lopDich: chua[0].dich ?? null } : null, dich: dichCua(chua),
      });
    }
  }
  return out;
}

/**
 * Chủ SP 03/11 (mockup v11 đã duyệt) + #8 (G4-06, chủ SP 11/11): MỘT GV nhiều môn của cùng lớp (W1 + W2, L + R…) → MỘT việc "Bàn giao môn L · R" (mở bảng
 * nhiều cột), không mỗi môn một việc / một lần mở. `mon` = "listening,reading" (panel tách theo dấu phẩy, thứ tự môn của lớp); số em từng môn ở `tung`.
 */
function gopViecMon(ds: ViecBanGiao[]): ViecBanGiao[] {
  const out: ViecBanGiao[] = [];
  for (const v of ds) {
    const cap = v.loai === 'gvbm' ? out.find((x) => x.loai === 'gvbm' && x.userId === v.userId && x.lopId === v.lopId) : undefined;
    if (!cap || cap.loai !== 'gvbm' || v.loai !== 'gvbm') { out.push(v); continue; }
    const tung = [...(cap.tung ?? [{ mon: cap.mon, monNgan: cap.monNgan, daGhi: cap.daGhi, n: cap.n }]), { mon: v.mon, monNgan: v.monNgan, daGhi: v.daGhi, n: v.n }];
    Object.assign(cap, {
      mon: tung.map((x) => x.mon).join(','), monNgan: tung.map((x) => x.monNgan).join(' · '),
      daGhi: cap.daGhi + v.daGhi, n: cap.n + v.n,
      han: [cap.han, v.han].filter(Boolean).sort()[0] ?? '', emIds: [...new Set([...cap.emIds, ...v.emIds])], tenHv: [...new Map([...cap.emIds, ...v.emIds].map((id, i) => [id, [...cap.tenHv, ...v.tenHv][i]])).values()], lenhEm: [...cap.lenhEm, ...v.lenhEm], tung,
      dich: [...new Set([cap.dich, v.dich].flatMap((x) => (x ?? '').split(' · ')).filter(Boolean))].join(' · ') || null,
    });
    if (cap.emIds.length !== 1) cap.motEm = null; else cap.motEm ??= v.motEm;
  }
  return out;
}
