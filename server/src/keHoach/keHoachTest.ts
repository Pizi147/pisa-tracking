/**
 * DỮ LIỆU VÀ THAO TÁC CỦA TAB "KẾ HOẠCH TEST" (spec §3.5 "Kế hoạch Test"; PR-UX2 xếp từng kỹ năng L · R · W · S).
 *
 * CHỈ GỌI LẠI các hàm nghiệp vụ có sẵn — `createAttempt` (tạo đợt FT), `planRegularTests` (tạo bài lớp thường),
 * `setSkillWeek` (đổi tuần MỘT kỹ năng), `setSkillSkip` (bỏ/đưa lại kỹ năng), `checkWeekVsNeighbours` (T15, chặn trùng tuần)
 * — KHÔNG dựng đường ghi lịch thứ hai. Bảng `attempt_skills` vốn đã theo từng kỹ năng nên không đổi bảng. Luật thuần
 * (gộp chip, nhãn tuần khoá, tóm tắt hàng loạt…) nằm ở `shared/domain/keHoachTest.ts`; file này chỉ lo đọc/ghi database.
 *
 * Quyền: MỌI hàm ở đây gọi `require_(PLAN_WEEK, { classId })` TRƯỚC khi đọc gì của lớp/em (QL chi nhánh khác → 403).
 */
import { DA_THI_THAT_SQL, HV_DANG_HOC_SQL, LUOT_CON_KE_HOACH_SQL, LUOT_HIEN_TAI_SQL, LUOT_LO_TRINH_CUOI_SQL, LUOT_XUAT_SQL } from '../students/tamDung.ts';
import { db, docKhiMo, docTruocGhi, ghiGop, theoLo, tx } from '../db.ts';
import { laMtThem, soMtThem, checkpointKe, luotLop, LUOT_LOP_SQL, studyWeekOf, SO_BAI_GOC, SO_TEST_GOC, docBaiTest, laBaiDat, khongCoTest, laBaiTest, laMonRieng, CO_DIEM_SQL, tuanLich, KY_NANG_KE_HOACH, khoaCuoiTuan, finalRoiMt0, khungTuanMt0, oXepMt, soCotMt, LUOT_MT_DA_CO_SQL, thieuMt, lechThuTuMt, viPhamThuTuMt, type MtTuanXong, khoaBai, nhanBai, coMt0, kiemTuanMt0, tuanMt0, O_KE_HOACH, dotMtMoi, PERMISSIONS, boMonLich, kiemTuanXep, viecXepMt, laVaoMuon, luotBiVuot, soMtKeTiep, soSanhLop, tenMon, tenMonNgan, tieuDeKeHoach, tomTatLopFT, trangThaiKyNang, tuanKhoa as tuanKhoaCua, vangSeRa, type BaiXemTruoc, type DongHangLoat, type KetQuaHuy, type KyNangKH, type LuotSo, type LuotXep, type OKyNang, ATTEMPT_KIND_SHORT, bangKeHoachXuat, bangThongTinXuat, chuTep, chuanHoaMaLop, gioVn, soTenVi, type HvKeHoach, type KnLich, LOP_HET_KHOA } from '../../../shared/domain/index.ts';
import { addDays, badRequest, forbidden, normalizeName, notFound, nowIso } from '../util.ts';
import { donKhoaGuiCu } from '../classes/intake.ts';
import { can, classScopeSql, lopFtChoGvSpeaking, lopMt0ChoGvSpeaking, scopeFor, scoreEditPath, teachesClass, type Principal } from '../permissions.ts';
import { boKhoaCuoiTuan, choSuaLichTest, coHopKyNang, requireSuaLichTest, vuotKhoaCuoiTuan } from '../platform/moSuaLichTest.ts';
import { demoToday } from '../demoConfig.ts';
import { entrySkillsOf, expectationFor, oNhapHoc } from '../fasttrack/scoring.ts';
import { createAttempt, docChoSoSauLich, docChoTaoLuot, loadAttempt, loadBundle, oXongCua, refreshOutcome, resultOf, saveScore, scoresOf, setSkillSkip } from '../fasttrack/attempts.ts';
import { henDienMoc } from '../cases/sosAuto.ts';
import { currentCycle, nextAttemptNo, soMtThemCua } from '../fasttrack/cycles.ts';
import {
  TUAN_BAN_KN_SQL, TUAN_BAN_LUOT_SQL, docChoDatTuan, kiemTuanMt0Cho, baoDoiLichMt, cauThuTuMt, docMtTuanXong, HOI_THU_TU_MT, baoDoiLichMtLop, baoGvcnDoiLichThuongLop, chanCuoiTuan, recomputeCompletionWeek, checkWeekVsNeighbours, kiemVuot, laLuotMt, loadSkillRows, scoringModeOf, setSitStatus, setSkillWeek, tinhLaiMtCu, tuanCuoiSauKhiDoi,
} from '../fasttrack/skillSchedule.ts';
import { mt0TheoHocVien } from '../fasttrack/mt0.ts';
import { chanLuotLtDong } from '../fasttrack/loTrinhDong.ts';
import { canRequest, pendingMovesFor, rutDeNghiDoi, vangLichMt } from '../fasttrack/absence.ts';
import { laLopKetThuc } from '../fasttrack/hoanTat.ts';
import { ketQuaHuyCua } from '../fasttrack/ketQuaHuy.ts';
import { effectiveSkillDeadline, ensurePeriod, ensurePeriods, mondayOf } from '../platform/week.ts';
import { VANG_TUAN_SQL, VANG_TUAN_THUONG_SQL, laVangTuan, laVangTuanThuong } from './tinVang.ts';
import { writeAudit, writeAuditLo } from '../platform/audit.ts';
import { chupLichLo, hoanTacXep, xepCoHoanTac } from './hoanTacLich.ts';
import { CO_VIEC_SOS, chupSosMotEm, noiSosLo } from './hoanTacSos.ts';
import { classProgress, classProgressMany, lichMtCua, suggestedMockWeeks, type SuggestedMock, apLichMacDinhLo } from '../classes/schedule.ts';
import { planRegularTests, programmeByCode, programmeOfClass, luotCuaLoTrinh, soSapXep, nhanHvKhacLop, CAU_DA_CO_BAI, CAU_TRUNG_TEST, luotCheckpointLop, sinhCheckpointKeTiep, taoCheckpointTay, kemTenBai, tenBaiLop } from '../normal/regular.ts';
import { sExCuaHv } from '../cham/sExpert.ts';
import { CON_VAI_BPXL } from '../worklist/nguoiNhan.ts';
import { fmtBand } from '../../../shared/domain/display.ts';
import { t as dich } from '../../../shared/i18n/index.ts';
import { dongYThem, nho } from '../platform/nguCanhRequest.ts';

const KIND_NHAN: Record<'progress' | 'final', string> = { progress: ATTEMPT_KIND_SHORT.progress, final: ATTEMPT_KIND_SHORT.final };
/** Tên cột bài của lớp thường (`progress` / `final` / `cp{n}`), theo tên riêng của lớp nếu có (Đợt 50b). */
const tenCot = (classId: number, kind: string): string => {
  const n = /^cp(\d+)$/.exec(kind)?.[1];
  return n ? tenBaiLop(classId, 'checkpoint', Number(n)) ?? nhanBai(khoaBai('checkpoint', Number(n))) : tenBaiLop(classId, kind, null) ?? KIND_NHAN[kind as 'progress' | 'final'];
};
const kemTenCot = (classId: number, kind: string) => { const n = /^cp(\d+)$/.exec(kind)?.[1]; return kemTenBai(classId, n ? 'checkpoint' : kind, n ? Number(n) : null); };
const CAU_XAC_NHAN = 'Xác nhận lại nếu vẫn muốn xếp vào tuần này.';
const PLAN_MSG = 'Chỉ Head xếp được lịch Test.';
const XEM_MSG = 'Bạn không dạy lớp này.';

/**
 * Chủ SP 28/10: GV thấy Kế hoạch Test của MỌI lớp mình dạy (GVCN, GVBM, GV chấm S chéo) — CHỈ XEM. Ghi vẫn theo `PLAN_WEEK` ở từng hàm ghi.
 * Trả hàm kiểm theo lớp (tính `lopFtChoGvSpeaking` một lần).
 */
function xemDuoc(p: Principal): (classId: number) => boolean {
  const lopS = new Set(lopFtChoGvSpeaking(p));
  let mt0: Set<number> | null = null;   // chỉ đọc khi cần (GV không dạy lớp đó)
  return (classId) => can(p, PERMISSIONS.PLAN_WEEK, { classId }) || teachesClass(p, classId) || lopS.has(classId)
    || (mt0 ??= lopMt0CoLuot(p)).has(classId);
}
/**
 * B' 6b (chủ SP 10/11 tối): GV Speaking thấy lớp THƯỜNG có lượt MT0 (S chấm chéo, LOP-THUONG-QUYEN) — chỉ xem, chỉ ô MT0 (`chiMt0Lop`).
 * Một câu cho mọi lớp trong phạm vi (chỉ mục một phần `idx_attempt_mt0`); không phải GV Speaking → không đọc.
 */
function lopMt0CoLuot(p: Principal): Set<number> {
  const ds = lopMt0ChoGvSpeaking(p);
  if (!ds.length) return new Set();
  return new Set((db().prepare(`SELECT DISTINCT a.class_id FROM assessment_attempts a JOIN enrollments e ON e.student_id = a.student_id AND e.class_id = a.class_id AND e.status = 'active'
      WHERE a.kind = 'mt0' AND a.status != 'cancelled' AND a.class_id IN (${phOf(ds.length)})`)
    .all(...ds) as any[]).map((r) => r.class_id as number));
}
/** Người xem chỉ vào lớp thường qua MT0 S chéo: Giữa / Cuối khoá không lộ (chủ SP 08/11 "Final / progress thì vẫn là GV lớp đó thấy thôi"). */
const chiMt0Lop = (p: Principal, classId: number) => !can(p, PERMISSIONS.PLAN_WEEK, { classId }) && !teachesClass(p, classId);
/**
 * VAI-0 (N77, chủ SP 26/11 "Ẩn điểm, chỉ lịch"): BPXL xem / xếp Kế hoạch Test lớp chi nhánh KHÁC (không quyền xem lượt `attempt.view`) — máy chủ bỏ mọi trường điểm
 * (band từng kỹ năng, Overall, kỳ vọng, nhận xét — cả trong lượt S Ex) khỏi các dòng; chỉ còn lịch (tuần, lượt, trạng thái). Người xem được lượt: trả nguyên.
 */
const KHOA_DIEM: ReadonlySet<string> = new Set(['diem', 'diemMo', 'ovr', 'kyVong', 'nhanXet', 'band', 'overall', 'dob']);   // S Ex: giữ lịch (tuần / ngày / trạng thái), bỏ điểm (PTA 26/11)
export const boDiem = (x: unknown): unknown => (Array.isArray(x) ? x.map(boDiem)
  : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).filter(([k]) => !KHOA_DIEM.has(k)).map(([k, v]) => [k, boDiem(v)])) : x);
export function chiLich<T extends { hang: unknown }>(p: Principal, classId: number, kq: T): T {
  return can(p, PERMISSIONS.ATTEMPT_VIEW, { classId }) ? kq : { ...kq, diem: false, hang: boDiem(kq.hang) };
}
export const requireXem = (p: Principal, classId: number) => { if (!xemDuoc(p)(classId)) throw forbidden(XEM_MSG); };
/** Lớp này người xem chỉ xem được, không xếp (không `PLAN_WEEK`, và không phải GVCN lớp đó khi công tắc "Mở sửa lịch Test" BẬT). */
const chiXemLop = (p: Principal, classId: number) => !choSuaLichTest(p, { classId });

/** Bộ môn xếp lịch của lớp thường (bảng `programme_skills`, Pre FOU `tong_hop`) — K4-16. */
const boMonThuong = (prog: { code: string; skills: readonly string[] } | null): KyNangKH[] =>
  boMonLich(prog?.code ?? null, prog?.skills).filter((k): k is KyNangKH => (O_KE_HOACH as readonly string[]).includes(k) || laMonRieng(k));
const cauThieuMon = (bo: readonly KyNangKH[]) => (bo.length === 1 ? 'Cần chọn tuần cho 1 môn.' : `Cần chọn tuần cho cả ${bo.length} môn.`);

const phOf = (n: number) => Array.from({ length: n }, () => '?').join(',');

/* Nhận cả ô `tong_hop` (Pre FOU); môn có thuộc ĐÚNG lượt không thì `setSkillWeek` kiểm bằng `boMonCuaLuot`. */
function chonKyNang(skill: string): KyNangKH {
  if (!(O_KE_HOACH as readonly string[]).includes(skill) && !laMonRieng(skill)) throw badRequest('Kỹ năng không hợp lệ.');
  return skill as KyNangKH;
}

// ---------------------------------------------------------------- danh sách lớp

export function danhSachLop(p: Principal, i: { branchId?: number | null } = {}) {
  const conn = db();
  const params: unknown[] = [];
  let where = "c.status = 'active'";
  if (i.branchId) { where += ' AND c.branch_id = ?'; params.push(i.branchId); }

  const rows = conn
    .prepare(
      `SELECT c.id, c.code, c.branch_id, c.cp_tu_dong, pg.scoring_mode AS mode, br.name AS chi_nhanh,
              (SELECT COUNT(*) FROM enrollments e WHERE e.class_id = c.id AND e.status = 'active') AS so_hv,
              (SELECT u.full_name FROM teacher_assignments ta JOIN users u ON u.id = ta.user_id   -- U05: ô GVCN của hàng lớp (cùng câu, như lopTrongPhamVi)
                WHERE ta.class_id = c.id AND ta.is_core = 1 AND ta.status = 'active' ORDER BY ta.id DESC LIMIT 1) AS gvcn,
              xl.user_id AS xep_lich_id, xu.full_name AS xep_lich_ten   -- VAI-0 (N77): CVXL đã nhận lớp (cùng câu)
         FROM classes c LEFT JOIN programmes pg ON pg.code = c.programme_code
         LEFT JOIN branches br ON br.id = c.branch_id LEFT JOIN lop_xep_lich xl ON xl.class_id = c.id AND ${CON_VAI_BPXL('xl.user_id')} LEFT JOIN users xu ON xu.id = xl.user_id
        WHERE ${where}
        ORDER BY c.code`,
    )
    .all(...params) as any[];
  rows.sort((a, b) => soSanhLop({ code: a.code, branchId: a.branch_id }, { code: b.code, branchId: b.branch_id }));
  const xem = xemDuoc(p);
  const inScope = rows.filter((r) => xem(r.id));

  const ftClassIds = inScope.filter((r) => r.mode !== 'ratio').map((r) => r.id as number);
  const thuongIds = inScope.filter((r) => r.mode === 'ratio').map((r) => r.id as number);

  /* Lớp FT: HV đang học + lượt Mock của họ — hai câu cho MỌI lớp, gom trong JS (Q12). */
  const hvCuaLop = new Map<number, number[]>();
  const luotCuaLop = new Map<number, Array<{ hv: number; no: number; dangTuan: boolean }>>();
  /** `lớp:em` → mọi lượt Mock của lộ trình đang chạy (để `oXepMt`). */
  const luotLoTrinh = new Map<string, LuotSo[]>();
  const chuaCoLichTiep = new Map<number, number>();
  /** BPXL-2 (N57), Đợt 26: em vắng tuần thi này (đã dời / đã huỷ) theo lớp, cả hai loại lớp — chỉ thông tin. */
  const vangTuan = new Map<number, Set<number>>();
  const tuanNay = mondayOf(demoToday());
  /** Số MT mặc định của lịch lớp (`lichMtCua`) — gợi ý "MT{b} chưa xếp" tới đó (P2 MT-DEM, thay hằng 3). */
  const soMacDinh = new Map<number, number>();
  if (ftClassIds.length) {
    for (const r of conn
      .prepare(
        `SELECT e.class_id AS class_id, s.id AS student_id, c.lich_mt, c.route AS lop_route, cy.route, cy.so_mt,
                /* XEP-MT-NHAC (chủ SP 07/11): số MT đã có của lộ trình đang chạy — chưa có lộ trình / đã thi thật (PTA 28/10) → NULL, không nhắc. */
                CASE WHEN cy.id IS NOT NULL AND NOT ${DA_THI_THAT_SQL('cy')}
                  THEN (SELECT COUNT(*) FROM assessment_attempts a WHERE a.cycle_id = cy.id AND ${LUOT_MT_DA_CO_SQL('a')}) END AS so_mt_co
           FROM students s
           JOIN enrollments e ON e.student_id = s.id AND e.status = 'active'
           JOIN classes c ON c.id = e.class_id
           LEFT JOIN learning_cycles cy ON cy.student_id = s.id AND cy.status = 'active'
          WHERE e.class_id IN (${phOf(ftClassIds.length)}) AND ${HV_DANG_HOC_SQL('s')}`,
      )
      .all(...ftClassIds) as any[]) {
      if (!hvCuaLop.has(r.class_id)) hvCuaLop.set(r.class_id, []);
      hvCuaLop.get(r.class_id)!.push(r.student_id);
      if (!soMacDinh.has(r.class_id)) soMacDinh.set(r.class_id, lichMtCua({ lich_mt: r.lich_mt, route: r.lop_route }, r.lop_route).length);
      /* XEP-MT-NHAC: "Chưa đủ MT" = lộ trình thiếu MT (`thieuMt`) — đủ 3 (RF 2) MT đã có thì không nhắc. */
      if (r.so_mt_co != null && thieuMt(r.so_mt_co, lichMtCua({ lich_mt: r.lich_mt, route: r.lop_route }, r.route).length, r.so_mt)) chuaCoLichTiep.set(r.class_id, (chuaCoLichTiep.get(r.class_id) ?? 0) + 1);
    }
    /*
     * MỘT câu lượt cho cả hai số (KHT-GON, trần tocDo): lượt của em đang học ở lớp FT — (1) `luotCuaLop` = lượt ở CHÍNH lớp đó, còn hiệu lực, còn là
     * kế hoạch (PTA 28/10) → "MTn đang làm bài"; (2) `luotLoTrinh` = lượt Mock theo LỘ TRÌNH ĐANG CHẠY (kể cả huỷ, như `luoiFT`) → "MTn chưa xếp k em"
     * đếm đúng ô "Xếp MTn" (`oXepMt`).
     */
    const dangHoc = new Map([...hvCuaLop].map(([lop, ds]) => [lop, new Set(ds)]));
    for (const r of conn
      .prepare(
        /* BPXL-2: `vang_tuan` (tinVang.ts) — cùng lượt đã đọc, cùng lượt quét ô điểm của `co_diem` → "Vắng · n em" không thêm câu. */
        `SELECT e.class_id AS lop, a.class_id AS a_lop, a.kind, a.student_id, a.attempt_no, a.status, a.planned_period_id,
                CASE WHEN ${LUOT_CON_KE_HOACH_SQL('a')} THEN 1 ELSE 0 END AS con_ke_hoach,
                EXISTS (SELECT 1 FROM assessment_scores sc WHERE sc.attempt_id = a.id AND (sc.band IS NOT NULL OR sc.raw_score IS NOT NULL)) AS co_diem,
                CASE WHEN a.kind IN ('mock', 'mtp') THEN EXISTS (SELECT 1 FROM assessment_scores sc WHERE sc.attempt_id = a.id AND ${VANG_TUAN_SQL('sc')}) ELSE 0 END AS vang_tuan,
                /* K5-12: lượt đang làm bài = kế hoạch có tuần, tuần này nằm trong khoảng tuần các kỹ năng bắt buộc (lượt MT cũ chưa chấm không "đang làm"). */
                CASE WHEN a.status = 'planned' AND a.planned_period_id IS NOT NULL AND a.class_id = e.class_id THEN (
                  SELECT MIN(rp.week_start) <= ? AND MAX(rp.week_start) >= ? FROM attempt_skills k JOIN report_periods rp ON rp.id = k.planned_period_id
                   WHERE k.attempt_id = a.id AND k.required = 1 AND k.sit_status != 'cancelled') END AS dang_tuan
           FROM assessment_attempts a
           JOIN learning_cycles cy ON cy.id = a.cycle_id AND cy.status = 'active'
           JOIN enrollments e ON e.student_id = a.student_id AND e.status = 'active'
          WHERE e.class_id IN (${phOf(ftClassIds.length)}) AND (a.kind IN ('mock', 'mtp') OR a.class_id = e.class_id)`,
      )
      .all(tuanNay, tuanNay, tuanNay, ...ftClassIds) as any[]) {
      if (!dangHoc.get(r.lop)?.has(r.student_id) || !r.con_ke_hoach) continue;
      if (r.vang_tuan) (vangTuan.get(r.lop) ?? vangTuan.set(r.lop, new Set()).get(r.lop)!).add(r.student_id);
      if (r.kind === 'mtp') continue;   // Đợt 44: MT thêm chỉ vào số vắng, không vào số cột và "MTn đang làm bài"
      if (r.a_lop === r.lop && r.status !== 'cancelled') {
        if (!luotCuaLop.has(r.lop)) luotCuaLop.set(r.lop, []);
        luotCuaLop.get(r.lop)!.push({ hv: r.student_id, no: r.attempt_no, dangTuan: !!r.dang_tuan });
      }
      if (r.kind === 'mock') {
        const k = `${r.lop}:${r.student_id}`;
        luotLoTrinh.set(k, [...(luotLoTrinh.get(k) ?? []), { attempt_no: r.attempt_no, status: r.status, coDiem: !!r.co_diem }]);
      }
    }
  }
  /* K4-11, Q7 (PR-XLMT): em cần Quản lý xếp lại — kỹ năng vắng CHƯA có đề nghị chờ (PTA 07/11: phần thi đã huỷ không tính), lượt còn chạy, không lịch sử. */
  const canXepLai = new Map([...emCanXepLai(ftClassIds)].map(([lop, em]) => [lop, em.size]));
  /* U05 (mockup V11 hàng lớp): ô đợt đang chạy — "MTn đang làm bài", không thì MT cao nhất đã xong "MTn đã xong"; từ lượt đã đọc (0 câu). */
  const dotChay = (classId: number): string | null => {
    const dang = (luotCuaLop.get(classId) ?? []).filter((l) => l.dangTuan).map((l) => l.no);
    if (dang.length) return `MT${Math.min(...dang)} đang làm bài`;
    const xong = (hvCuaLop.get(classId) ?? []).flatMap((hv) => (luotLoTrinh.get(`${classId}:${hv}`) ?? []).filter((x) => x.status === 'done').map((x) => x.attempt_no));
    return xong.length ? `MT${Math.max(...xong)} đã xong` : null;
  };
  const tomTatFT = (classId: number): string => {
    const hvLop = hvCuaLop.get(classId) ?? [];
    const dsCua = (hv: number) => luotLoTrinh.get(`${classId}:${hv}`) ?? [];
    const soCot = soCotMt(soMacDinh.get(classId) ?? 0, hvLop.flatMap((hv) => dsCua(hv).filter((x) => x.status !== 'cancelled').map((x) => x.attempt_no)));
    const chua = new Map<number, number>();
    for (const hv of hvLop) { const n = oXepMt(dsCua(hv), soCot); if (n !== null) chua.set(n, (chua.get(n) ?? 0) + 1); }
    const luot = luotCuaLop.get(classId) ?? [];
    /* PR-LM: lượt `planned` đã huỷ lịch (chưa có tuần) không "đang thi" — em đó tính vào "chưa xếp". */
    const dangThi = luot.filter((l) => l.dangTuan).map((l) => l.no);
    const a = dangThi.length ? Math.min(...dangThi) : null;
    /* KHT-GON (PTA 28/10): "MTn chưa xếp k em" = đúng các ô "Xếp MTn" của lưới (`oXepMt`, cột theo `soCotMt`) — thay cách đếm "MT kế của lớp". */
    return tomTatLopFT({ dangThi: a, chuaXep: [...chua].sort((x, y) => x[0] - y[0]).map(([dot, soEm]) => ({ dot, soEm })), canXepLai: canXepLai.get(classId) ?? 0 });
  };

  /* Lớp thường: tiến độ (một lượt gom) + số em chưa có bài và HV vắng tuần này (một câu).
     Đợt 26 (N410): vắng — cùng tập lượt với `luoiThuong`; đi từ dấu của tuần (chỉ mục `idx_scores_no_show`), không quét lượt. */
  const progressAll = classProgressMany(thuongIds);
  const hvChuaCoLich = new Map<number, number>();
  if (thuongIds.length) {
    for (const r of conn
      .prepare(
        `SELECT e.class_id AS class_id, COUNT(*) AS n, NULL AS hv_vang
           FROM students s JOIN enrollments e ON e.student_id = s.id AND e.status = 'active'
          WHERE e.class_id IN (${phOf(thuongIds.length)}) AND ${HV_DANG_HOC_SQL('s')}
            AND NOT EXISTS (
              SELECT 1 FROM assessment_attempts a
               WHERE a.student_id = s.id AND a.class_id = e.class_id AND a.kind IN ('progress', 'final', 'checkpoint') AND a.status != 'cancelled'
                 AND ${LUOT_HIEN_TAI_SQL('a', 's')} AND ${LUOT_LO_TRINH_CUOI_SQL('a', true)})   -- lỗi chủ SP 28/10: bài lộ trình cũ (cả bài nợ — LOP-CU) không tính là "đã có lịch"
          GROUP BY e.class_id
         UNION ALL
         SELECT DISTINCT a.class_id, 0, a.student_id
           FROM assessment_scores sc
           JOIN attempt_skills k ON k.attempt_id = sc.attempt_id AND k.skill = sc.skill
           JOIN report_periods rp ON rp.id = k.planned_period_id
           JOIN assessment_attempts a ON a.id = sc.attempt_id
           JOIN students s ON s.id = a.student_id
           JOIN enrollments e ON e.student_id = s.id AND e.class_id = a.class_id AND e.status = 'active'
          WHERE ${VANG_TUAN_THUONG_SQL('sc', 'rp.week_start')} AND a.class_id IN (${phOf(thuongIds.length)})
            AND a.kind IN ('progress', 'final', 'checkpoint') AND a.status != 'cancelled' AND ${LUOT_HIEN_TAI_SQL('a', 's')}`,
      )
      .all(...thuongIds, tuanNay, tuanNay, ...thuongIds) as Array<{ class_id: number; n: number; hv_vang: number | null }>) {
      if (r.hv_vang === null) hvChuaCoLich.set(r.class_id, progressAll.get(r.class_id)?.mocLap === 0 ? 0 : r.n);   // Đợt 50a: lớp không có Test, chưa có bài là bình thường
      /* GV Speaking chỉ thấy MT0 của lớp: không lộ vắng Progress / Final (`chiMt0Lop`). */
      else if (!chiMt0Lop(p, r.class_id)) (vangTuan.get(r.class_id) ?? vangTuan.set(r.class_id, new Set()).get(r.class_id)!).add(r.hv_vang);
    }
  }
  /** Lớp thường: `đang tuần 8/8` (chương trình đi riêng ở `chuongTrinh`, hiện cạnh chi nhánh). */
  const tomTatThuong = (classId: number): string => {
    const pr = progressAll.get(classId);
    if (pr?.mocLap != null && pr.currentWeek) return pr.currentWeek < 1 ? 'chưa khai giảng' : `đang tuần ${pr.currentWeek}`;   // OV-6b2: lớp liên tục
    if (!pr?.currentWeek || !pr.totalWeeks) return 'chưa có ngày khai giảng';
    if (pr.currentWeek < 1) return 'chưa khai giảng';
    if (pr.currentWeek > pr.totalWeeks) return LOP_HET_KHOA;
    return `đang ${tuanKhoaCua(pr.currentWeek, pr.totalWeeks)}`;
  };

  const coFT = inScope.some((r) => r.mode !== 'ratio');
  const coThuong = inScope.some((r) => r.mode === 'ratio');
  return {
    tieuDe: tieuDeKeHoach(coFT, coThuong),
    lop: inScope.map((r) => {
      const loai = (r.mode === 'ratio' ? 'thuong' : 'ft') as 'ft' | 'thuong';
      return {
        id: r.id as number, code: r.code as string, loai, chiNhanh: (r.chi_nhanh ?? '') as string,
        chuongTrinh: loai === 'thuong' ? (progressAll.get(r.id)?.programmeCode ?? null) : null,
        soHv: r.so_hv as number,
        chuaCoLichTiep: chuaCoLichTiep.get(r.id) ?? 0,
        vangTuanNay: vangTuan.get(r.id)?.size ?? 0,
        hvChuaCoLich: hvChuaCoLich.get(r.id) ?? 0,
        canXepLai: canXepLai.get(r.id) ?? 0,
        tomTat: loai === 'ft' ? tomTatFT(r.id) : tomTatThuong(r.id),
        gvcn: (r.gvcn ?? null) as string | null,
        xepLich: r.xep_lich_id ? { userId: r.xep_lich_id as number, ten: r.xep_lich_ten as string } : null,   // VAI-0 (N77): CVXL đã nhận lớp
        dotChay: loai === 'ft' ? dotChay(r.id) : tomTatThuong(r.id),
        chiXem: chiXemLop(p, r.id),
        /** N557: công tắc "Tự xếp Checkpoint"; null = lớp không có Checkpoint. */
        cpTuDong: progressAll.get(r.id)?.mocLap ? !!r.cp_tu_dong : null,
        /* KIEM-TAY-1011 (2): mã lớp là link chỉ khi người xem mở được hồ sơ lớp (cùng quyền `classOverview`; bảng lớp đã nhớ trong request GET — không thêm câu). */
        xemHoSo: can(p, PERMISSIONS.ATTEMPT_VIEW, { classId: r.id }),
      };
    }),
  };
}

// ---------------------------------------------------------------- đọc một kỹ năng của một đợt

type CheDo = 'ft' | 'thuong';

/**
 * Một kỹ năng đã có ĐỦ điểm chưa: FT cần mọi ô nhập XONG (Writing = W1 + W2; LUAT-NX-MT: có band, thiếu nhận xét chỉ nhắc — `oXongCua` của lượt `a`, cùng hàm
 * với `skillCells`); lớp thường có `raw_score`. Không dự thi tính là xong.
 */
function xongKyNang(cheDo: CheDo, skill: string, scores: any[], periodId: number | null, a: any, boTask: string | null = null): boolean {
  if (cheDo === 'thuong') {
    return scores.some((s) => s.skill === skill && s.raw_score !== null && s.raw_score !== undefined) || khongDuThiCua(cheDo, skill, scores, periodId);
  }
  return oNhapHoc(skill as any, boTask).every(oXongCua(a, scores).xong) || khongDuThiCua(cheDo, skill, scores, periodId);   // P8: bỏ task Writing không học
}

/**
 * PR-MTb sau rà (I2): MT cũ ghi "-" (`assessment_scores.no_show_cu`) ở MỌI ô nhập của kỹ năng, chưa có điểm = không dự thi → xong / không yêu cầu.
 * OV-11a (Q1): lớp thường cùng luật `regularSkillViews` — "-" Không dự thi ở CHÍNH tuần đang xếp của môn (`periodId`), chưa có điểm.
 */
function khongDuThiCua(cheDo: CheDo, skill: string, scores: any[], periodId: number | null): boolean {
  if (cheDo === 'thuong') {
    return scores.some((r) => r.skill === skill && r.no_show_cu === 1 && r.no_show_period_id === periodId && (r.raw_score ?? null) === null);
  }
  return entrySkillsOf(skill as any).every((k) => scores.some((r) => r.skill === k && r.no_show_cu === 1
    && (r.band ?? null) === null && (r.raw_score ?? null) === null));
}

/** Lý do dòng chỉ đọc: `đã huỷ phần thi` › `đã có điểm` (có điểm ở BẤT KỲ ô nhập nào, như `setSkillWeek`) › `đã thi`. */
function khoaCua(cheDo: CheDo, row: any, scores: any[]): OKyNang['khoa'] {
  if (row.sit_status === 'cancelled') return 'đã huỷ';
  const ten = cheDo === 'thuong' ? [row.skill] : entrySkillsOf(row.skill);
  const coDiem = scores.some((s) => (ten as string[]).includes(s.skill)
    && ((s.band !== null && s.band !== undefined) || (s.raw_score !== null && s.raw_score !== undefined)));
  if (coDiem) return 'đã có điểm';
  if (row.sit_status === 'sat') return 'đã làm bài';
  return null;
}

/** Điểm đã có của một kỹ năng để vẽ ở hộp một đợt: FT các band (W1 / W2) một số lẻ; lớp thường `raw/tổng` (thiếu tổng → chỉ raw). */
function diemChu(cheDo: CheDo, row: any, scores: any[]): string | undefined {
  if (cheDo === 'thuong') {
    const s = scores.find((x) => x.skill === row.skill && x.raw_score !== null && x.raw_score !== undefined);
    return s ? `${s.raw_score}${s.raw_total != null ? `/${s.raw_total}` : ''}` : undefined;
  }
  const ds = (entrySkillsOf(row.skill) as string[]).map((k) => scores.find((x) => x.skill === k)?.band).filter((b) => b !== null && b !== undefined);
  return ds.length ? ds.map((b) => fmtBand(b)).join(' / ') : undefined;
}

/** Đợt 83a: số thô từng ô nhập, để ghi vắng so với bản lúc mở (`kiemChamTrung`): lớp thường [điểm, tổng], FT mỗi ô [số câu, band, 4 tiêu chí]. */
function diemMoCua(cheDo: CheDo, row: any, scores: any[]): OKyNang['diemMo'] {
  const so = (k: string, cot: readonly string[]) => { const s = scores.find((x) => x.skill === k); return cot.map((c) => (s?.[c] ?? null) as number | null); };
  return cheDo === 'thuong' ? so(row.skill, ['raw_score', 'raw_total'])
    : Object.fromEntries((entrySkillsOf(row.skill) as string[]).map((k) => [k, so(k, ['raw_score', 'band', 'c1', 'c2', 'c3', 'c4'])]));
}

/**
 * Đợt 26 (N410): người xem ghi vắng được lượt này ở Kế hoạch Test không (GVCN, người có quyền điểm; lịch MT thêm người xếp lịch — N161), kèm lớp đã kết thúc.
 * Hỏi một lần mỗi lớp trong request.
 */
type GhiVang = { ketThuc: boolean };
const ghiVangCua = (p: Principal, a: { class_id: number | null; kind: string }): GhiVang | null =>
  nho(`ghi-vang:${a.class_id}:${a.kind}`, () => (canRequest(p, { class_id: a.class_id }) || vangLichMt(p, { class_id: a.class_id, kind: a.kind }) ? { ketThuc: laLopKetThuc(a.class_id) } : null));

/**
 * `them` (PR-XLMT, K4-11 — chỉ lưới FT truyền): chờ duyệt dời, lượt lịch sử, ngày nghiệp vụ → chip vắng · chờ duyệt · trễ · đã huỷ.
 * Trễ = tuần thi đã hết (Chủ nhật < hôm nay), chưa đủ điểm, không vắng/huỷ, lượt không lịch sử.
 * `hanCham` (PR-MTb, T6 — chỉ khi có `them`, tức lưới FT): hạn chấm hiệu lực (`effectiveSkillDeadline`: hạn riêng kỹ năng › hạn cả
 * đợt `attemptOverride` › thứ Tư tuần kế tuần thi); không bắt buộc / MT cũ / đã huỷ phần thi / chưa có tuần → null.
 * OV-11e (TE-12): lớp thường truyền `chiTre` — chỉ thêm chip trễ như FT (không vắng / chờ duyệt / hạn chấm).
 */
function oKyNangCua(cheDo: CheDo, a: any, row: any, scores: any[], daDoi: boolean, doiTu: string | null,
  them?: { choDuyet: boolean; lichSu: boolean; homNay: string; attemptOverride?: string | null; mt0?: boolean; chiTre?: boolean; ghiVang?: GhiVang | null }): OKyNang {
  const batBuoc = row.required === 1;
  const xong = xongKyNang(cheDo, row.skill, scores, row.planned_period_id ?? null, a, row.bo_task ?? null);
  const choDuyet = !!them?.choDuyet;
  const tre = !!them && !xong && !them.lichSu && !!row.week_end && row.sit_status !== 'absent' && row.sit_status !== 'cancelled'
    && String(row.week_end).slice(0, 10) < them.homNay;
  const co = them?.chiTre ? { tre } : them ? {
    choDuyet,
    vang: row.sit_status === 'absent' && !choDuyet,
    huy: row.sit_status === 'cancelled',
    tre,
  } : {};
  const diem = diemChu(cheDo, row, scores);
  const khoa = khoaCua(cheDo, row, scores);
  /* Đợt 26 (N410): kết quả ghi vắng, như ô Nhập điểm — đã dời mà tuần mới chưa tới hay đã có dấu ở chính tuần này thì ghi nữa cũng vô hại. */
  const dauO = scores.filter((s) => (cheDo === 'thuong' ? [row.skill] : entrySkillsOf(row.skill) as string[]).includes(s.skill) && s.no_show_period_id).map((s) => s.no_show_period_id as number);
  const vangRa = them?.ghiVang && batBuoc && (khoa === null || khoa === 'đã làm bài') && row.sit_status !== 'absent' && !dauO.includes(row.planned_period_id)
    && !(dauO.length && (row.week_start ?? '') > them.homNay)
    ? vangSeRa({ thuong: cheDo === 'thuong', lan: row.absence_move_count ?? 0, tuanThi: row.week_start ?? null, homNay: them.homNay, ketThuc: them.ghiVang.ketThuc }) : null;
  return {
    trangThai: trangThaiKyNang({ batBuoc, tuan: row.week_start ?? null, xong, daDoi, ...co }),
    tuan: row.week_start ?? null, periodId: row.planned_period_id ?? null, doiTu: daDoi ? doiTu : null, batBuoc,
    khoa,
    sit: row.sit_status ?? null, tuanKetThuc: row.week_end ?? null, choDuyet,
    ...(row.huy_vang === 1 ? { huyVang: true } : row.huy_vang === 2 ? { huyTay: true } : row.huy_vang === 3 ? { huyQuaHan: true } : {}),   // NHAP-DIEM-b: 2 = Huỷ điểm tay · N81: 3 = quá hạn chấm
    ...(khongDuThiCua(cheDo, row.skill, scores, row.planned_period_id ?? null) ? { khongDuThi: true } : {}),
    ...(diem ? { diem } : {}),
    ...(khoa === 'đã có điểm' ? { diemMo: diemMoCua(cheDo, row, scores) } : {}),
    ...(vangRa ? { vangRa } : {}),
    hanCham: them && !them.chiTre && batBuoc && !them.lichSu && row.sit_status !== 'cancelled'
      ? effectiveSkillDeadline({ mode: 'band', weekStart: row.week_start ?? null, skillOverride: row.deadline_override ?? null, attemptOverride: them.attemptOverride ?? null, mt0: them.mt0 }).date
      : null,
  };
}

// ---------------------------------------------------------------- lưới Fast Track

/** `do` (PR-XLMT): có kỹ năng xong và còn kỹ năng phải thi · `huyPhan`: có phần thi đã huỷ. */
export type DotFT = {
  attemptId: number | null; trangThaiDot: string | null; kn: Partial<Record<KyNangKH, OKyNang>>; lichSu?: boolean;
  do?: boolean; huyPhan?: boolean;
  /** PR-OV4a: số MT này chỉ có lượt ĐÃ HUỶ (id) — ô "MT2 · Đã huỷ", bấm mở hộp Khôi phục. `attemptId` vẫn null (ô chưa có đợt). */
  huy?: number;
  /** UI-CHAM-TEST: đợt xong — Overall + kỳ vọng của lượt (null: lượt không có kỳ vọng). */
  ovr?: number; kyVong?: number | null;
  /** N204 ①: Thứ Hai tuần gốc của lượt (chip MT ở Ngăn xếp lịch MT: gốc đậm + tuần bù). */
  goc?: string | null;
};

/** Một đợt đã có của lưới (MT1… và MT0 — N340): trạng thái, Overall, cờ dở dang. MT0 không có kỳ vọng. */
function dotCuaLuot(a: any, kn: DotFT['kn'], bundle: ReturnType<typeof loadBundle>, skillRows: Map<number, unknown[]>): DotFT {
  const batBuoc = Object.values(kn).filter((o) => o && o.trangThai !== 'khong-yeu-cau') as OKyNang[];
  const xongCa = batBuoc.length > 0 && batBuoc.every((o) => o.trangThai === 'xong');
  /* UI-CHAM-TEST (dieu-chinh-cuoi khu a): ô xong ghi Overall + kỳ vọng của lượt — cùng `resultOf` mọi màn, điểm đã nạp sẵn. */
  const kq = xongCa ? resultOf(a, bundle.scores.get(a.id) ?? [], bundle.skips.get(a.id) ?? [], (skillRows.get(a.id) ?? []) as any[]) : null;
  return {
    attemptId: a.id, trangThaiDot: a.status === 'done' || xongCa ? 'xong' : a.status, kn, lichSu: !!a.lich_su, goc: a.goc_start ?? null,
    ...(kq && kq.overall !== null ? { ovr: kq.overall, kyVong: a.kind === 'mt0' ? null : kq.expectation ?? null } : {}),
    do: batBuoc.some((o) => o.trangThai === 'xong') && batBuoc.some((o) => o.trangThai !== 'xong' && o.trangThai !== 'da-huy'),
    huyPhan: batBuoc.some((o) => o.sit === 'cancelled'),
  };
}

/** N340: đợt MT0 của một HV ở lưới — như mọi MT; `khongDung` = khoá thường đã chọn đường khác. MT0 đã huỷ chỉ giữ `huy` (hộp Khôi phục). */
export type DotMt0 = DotFT & { khongDung: boolean };
const dotMt0 = (a: any, dot: () => DotFT, khongDung: boolean): DotMt0 =>
  ({ ...(a.status === 'cancelled' ? { attemptId: null, trangThaiDot: null, kn: {}, huy: a.id as number } : dot()), khongDung });

export function luoiFT(p: Principal, classId: number, today: string = demoToday()) {
  const conn = db();
  requireXem(p, classId);
  const cls = conn.prepare('SELECT * FROM classes WHERE id = ?').get(classId) as any;
  if (!cls) throw notFound('Không tìm thấy lớp');

  const students = conn
    .prepare(
      `SELECT s.id, s.full_name, s.dob, s.student_code, s.status, e.started_at,
              (SELECT cy.id FROM learning_cycles cy WHERE cy.student_id = s.id AND cy.status = 'active' ORDER BY cy.id DESC LIMIT 1) AS cycle_id,
              /* XEP-MT-NHAC: lộ trình cho cờ thieuMt — đã thi thật → NULL (không nhắc), như danhSachLop. */
              (SELECT CASE WHEN ${DA_THI_THAT_SQL('cy')} THEN NULL ELSE cy.route END FROM learning_cycles cy
                WHERE cy.student_id = s.id AND cy.status = 'active' ORDER BY cy.id DESC LIMIT 1) AS route_nhac,
              (SELECT cy.so_mt FROM learning_cycles cy WHERE cy.student_id = s.id AND cy.status = 'active' ORDER BY cy.id DESC LIMIT 1) AS so_mt   -- N239
         FROM students s JOIN enrollments e ON e.student_id = s.id AND e.status = 'active'
        WHERE e.class_id = ? AND ${HV_DANG_HOC_SQL('s')}
        ORDER BY s.full_name`,
    )
    .all(classId) as any[];
  const studentIds = students.map((s) => s.id);

  /* Q12 (PR-XLMT): lượt theo LỘ TRÌNH ĐANG CHẠY của em, không theo lớp — em chuyển lớp FT giữ lộ trình vẫn thấy MT cũ. */
  let attempts = studentIds.length
    ? (conn
        .prepare(
          `SELECT a.*, cy.route AS route, cy.khong_cam_ket AS cy_kck,   -- V5 SV-SO1 / UI-CHAM-TEST: kỳ vọng + Overall (\`resultOf\`) không hỏi lộ trình lẻ từng lượt
                  pg.week_start AS goc_start   -- N204 ①: tuần gốc nối cùng câu
             FROM assessment_attempts a
             JOIN learning_cycles cy ON cy.id = a.cycle_id AND cy.status = 'active'
             LEFT JOIN report_periods pg ON pg.id = a.tuan_goc_id
            WHERE a.kind IN ('mock', 'mt0', 'mtp') AND a.student_id IN (${phOf(studentIds.length)}) AND ${LUOT_CON_KE_HOACH_SQL('a')}   -- PTA 28/10: MT chưa làm sau thi thật không còn là kế hoạch
            ORDER BY a.attempt_no`,
        )
        .all(...studentIds) as any[])
    : [];
  /* MT0-THEO-EM (chủ SP 06/11), N340: MT0 của lộ trình FT là cột riêng trước MT1 (`cotMt0`), không vào `cot` / số MT / thứ tự MT. */
  const mt0s = attempts.filter((a) => a.kind === 'mt0');
  /* Đợt 44: MT thêm (MT4.1) là hàng nhỏ dưới HV, không vào cột, số MT, thứ tự MT. */
  const mtps = attempts.filter(laMtThem);
  attempts = attempts.filter((a) => a.kind === 'mock');

  const attemptIds = [...attempts, ...mt0s, ...mtps].map((a) => a.id);
  const skillRows = loadSkillRows(attemptIds);
  const bundle = loadBundle(attemptIds);
  const choDuyet = pendingMovesFor(attemptIds);
  /* Các lần dời vì vắng của từng kỹ năng (cũ → mới; lần cuối = `doiTu`, N204 ① chuỗi hiện tại = `vangTu`) — một câu cho cả lớp (Q5). */
  const dsDoiVang = new Map<string, string[]>();
  if (attemptIds.length) {
    for (const r of conn
      .prepare(
        `SELECT h.attempt_id, h.field, h.old_value FROM attempt_schedule_history h
          WHERE h.attempt_id IN (${phOf(attemptIds.length)}) AND h.action = 'skill_week_moved_absence'
          ORDER BY h.id`,
      )
      .all(...attemptIds) as any[]) if (r.old_value) dsDoiVang.set(`${r.attempt_id}:${r.field}`, [...(dsDoiVang.get(`${r.attempt_id}:${r.field}`) ?? []), r.old_value]);
  }

  /* Lượt huỷ: tính "MT kế tiếp" (số huỷ còn điểm giữ số — T36) và ô "Đã huỷ" khi số đó không có lượt đang chạy (PR-OV4a). */
  const tatCaCua = new Map<number, any[]>();
  for (const a of attempts) tatCaCua.set(a.student_id, [...(tatCaCua.get(a.student_id) ?? []), a]);
  const attemptsByStudent = new Map<number, any[]>();
  for (const a of attempts.filter((x) => x.status !== 'cancelled')) {
    if (!attemptsByStudent.has(a.student_id)) attemptsByStudent.set(a.student_id, []);
    attemptsByStudent.get(a.student_id)!.push(a);
  }

  const knCua = (a: any): Partial<Record<KyNangKH, OKyNang>> => {
    const scores = bundle.scores.get(a.id) ?? [];
    const kn: Partial<Record<KyNangKH, OKyNang>> = {};
    for (const r of (skillRows.get(a.id) ?? []) as any[]) {
      if (!(KY_NANG_KE_HOACH as readonly string[]).includes(r.skill)) continue;
      const lan = r.absence_move_count ?? 0;
      const ds = lan > 0 ? dsDoiVang.get(`${a.id}:${r.skill}`) ?? [] : [];
      const o = oKyNangCua('ft', a, r, scores, lan > 0, ds.at(-1) ?? null,
        { choDuyet: choDuyet.has(`${a.id}:${r.skill}`), lichSu: !!a.lich_su, homNay: today, attemptOverride: a.deadline_override ?? null, mt0: a.kind === 'mt0', ghiVang: ghiVangCua(p, a) });
      kn[r.skill as KyNangKH] = lan > 1 && ds.length > 1 ? { ...o, vangTu: ds.slice(-lan) } : o;   // N204 ①: vắng ≥ 2 lần — đủ tuần vắng cho ô
    }
    return kn;
  };

  const luotSo = (a: any): LuotSo => ({
    attempt_no: a.attempt_no, status: a.status,
    coDiem: (bundle.scores.get(a.id) ?? []).some((x: any) => (x.band ?? null) !== null || (x.raw_score ?? null) !== null),
  });
  const soKeTiepCua = new Map<number, number>(students.map((s) => [s.id as number, soMtKeTiep((tatCaCua.get(s.id) ?? []).map(luotSo))]));
  const dongKn = (a: any) => (skillRows.get(a.id) ?? []) as any[];
  const mtpCua = (sid: number) => mtps.filter((a) => a.student_id === sid && a.status !== 'cancelled' && dongKn(a).some((r) => r.required));   // đã bỏ thì không hiện
  /** Số của MT thêm kế (`soMtThem`, cùng luật `luotSoCuaLoTrinh`), tính trên dòng đã đọc. */
  const soThemCua = (sid: number) => soMtThem([...(tatCaCua.get(sid) ?? []), ...mtpCua(sid)].map((a) => ({ ...luotSo(a), daThi: dongKn(a).some((r) => r.sit_status === 'sat') })));
  /* T37 → UI-CHAM-TEST (C20, T04): cột 1 … min(MT8, max(số lớn nhất còn hiệu lực, lịch mặc định của lộ trình lớp)) — MT kế tiếp không mở cột
     (không cột MT4 trống "chưa xếp"); Quản lý thêm MT4+ tay qua "Xếp nhiều MT…", có lượt thì cột hiện. */
  const soCot = soCotMt(lichMtCua(cls, cls.route).length, attempts.filter((a) => a.status !== 'cancelled').map((a) => a.attempt_no as number));
  const cot = Array.from({ length: soCot }, (_, i) => i + 1);

  const mt0Cua = new Map(mt0s.map((a) => [a.student_id as number, dotMt0(a, () => dotCuaLuot(a, knCua(a), bundle, skillRows), false)]));
  const hang = students.map((s) => {
    const dot: Record<number, DotFT> = {};
    const mine = attemptsByStudent.get(s.id) ?? [];
    for (const n of cot) {
      const a = mine.find((x) => x.attempt_no === n);
      if (!a) {
        const huy = (tatCaCua.get(s.id) ?? []).find((x) => x.attempt_no === n && x.status === 'cancelled');
        dot[n] = { attemptId: null, trangThaiDot: null, kn: {}, ...(huy ? { huy: huy.id as number } : {}) };
        continue;
      }
      dot[n] = dotCuaLuot(a, knCua(a), bundle, skillRows);
    }
    /* LUAT-NX-MT (`10` mục 7.3): giữa các MT không chặn thứ tự — kỹ năng làm bài cùng / sau tuần đầu của MT sau mang `sauMt` (ô ghi "W sau MT3"). */
    const conHieuLuc = (o: OKyNang | undefined): o is OKyNang & { tuan: string } => !!o?.batBuoc && !!o.tuan && o.sit !== 'cancelled';
    const ds = cot.filter((n) => dot[n].attemptId).map((n) => ({
      attemptId: dot[n].attemptId!, attemptNo: n, kind: 'mock', coDiem: false, daThi: false, huy: false,
      tuanDau: Object.values(dot[n].kn).filter(conHieuLuc).map((o) => o.tuan.slice(0, 10)).sort()[0] ?? null,
    }));
    for (const n of cot) {
      for (const o of Object.values(dot[n].kn)) {
        if (!conHieuLuc(o)) continue;
        const m = luotBiVuot(ds, { attemptNo: n, tuanCuoiMoi: o.tuan }).biVuot[0];
        if (m) o.sauMt = m.attemptNo;
      }
    }
    return {
      studentId: s.id as number, ten: s.full_name as string, dob: (s.dob ?? null) as string | null, ma: s.student_code as string,
      /* PR-XTHV: lộ trình đang chạy — tab "Xếp theo học viên" đọc `/cycles/:id/suggested-mocks` (lịch gợi ý, kỳ vọng). */
      cycleId: (s.cycle_id ?? null) as number | null,
      vaoMuon: laVaoMuon(s.started_at ?? null, cls.start_date ?? null), dot,
      /* K4-08: chỉ ô MT kế tiếp có "+ xếp" (Q11) — tính trên cả lộ trình của em (Q12). */
      soKeTiep: soKeTiepCua.get(s.id)!,
      soThem: s.cycle_id ? soThemCua(s.id) : null, mtThem: mtpCua(s.id).map((a) => ({ ...dotCuaLuot(a, knCua(a), bundle, skillRows), attemptNo: a.attempt_no as number })),
      /* XEP-MT-NHAC: lọc "Chưa đủ MT" của lưới — cùng `thieuMt` với `chuaCoLichTiep` (MT đã có = mọi lượt Mock, `LUOT_MT_DA_CO_SQL`). */
      thieuMt: thieuMt((tatCaCua.get(s.id) ?? []).length, lichMtCua(cls, s.route_nhac).length, s.so_mt),
      /* N239: lộ trình đang lệch thứ tự MT (dữ liệu trước luật chặn) — chip "Lệch thứ tự MT" để Head chỉnh một lần; tuần hoàn thành = muộn nhất kỹ năng bắt buộc. */
      ...(lechThuTuMt(cot.filter((n) => dot[n].attemptId).map((n) => ({ no: n,
        tuan: Object.values(dot[n].kn).filter(conHieuLuc).map((o) => o.tuan.slice(0, 10)).sort().at(-1) ?? null }))) ? { lechThuTu: true } : {}),
      /* BPXL-2: lọc "Vắng tuần này" của lưới — cùng luật `laVangTuan` với số "Vắng · n em" (`danhSachLop`), trên điểm đã nạp (0 câu). */
      ...([...(tatCaCua.get(s.id) ?? []), ...mtpCua(s.id)].some((a) => (bundle.scores.get(a.id) ?? []).some((sc: any) => laVangTuan(sc, mondayOf(today)))) ? { vangTuan: true } : {}),
      mt0: mt0Cua.get(s.id) ?? null,
    };
  });

  /* OV-15c (C21): ghi chú lịch thi — một câu cho cả lớp. */
  const gc = docGhiChu(classId, students.map((s) => ({ id: s.id as number, cycleId: (s.cycle_id ?? null) as number | null })), true);
  const sEx = sExCuaHv(p, studentIds, today);   // SV-S-EXPERT: lượt S Ex của em, tách khỏi ô MT
  return { classId, classCode: cls.code as string, chiXem: chiXemLop(p, classId), ...coHopKyNang(p, { classId }), cot, cotMt0: mt0s.length ? { deXuat: null as string | null } : null, hang: hang.map((h) => ({ ...h, ghiChu: gc.theoEm.get(h.studentId) ?? {}, sEx: sEx.get(h.studentId) ?? [] })), ghiChuLop: gc.lop };
}

// ---------------------------------------------------------------- PR-LM: bảng lịch MT ở panel Lộ trình

/** Trạng thái một lượt ở bảng lịch MT của panel Lộ trình — quyết định nút chính của hàng (Xếp lịch / Dời lịch / Nhập điểm). */
export type TrangThaiLuotMt = 'chua-xep' | 'da-xep' | 'co-diem' | 'lich-su' | 'huy';
export type LuotLichMt = {
  attemptId: number; trangThai: TrangThaiLuotMt; lichSu: boolean;
  kyNang: Array<{ skill: KyNangKH; periodId: number | null; weekStart: string | null; coDiem: boolean; daThi: boolean; batBuoc: boolean }>;
  /** D5: kỳ vọng CỦA LƯỢT (Target − 1.0 ở MT1, − 0.5 ở MT2, − 0 từ MT3; RF = Target). */
  kyVong: number | null;
  /** Ô từng kỹ năng đúng như lưới Kế hoạch Test — hộp xếp lịch (`HopKyNang`) dùng thẳng. */
  kn: Partial<Record<KyNangKH, OKyNang>>;
  /** T2 (PR-MTa): kết quả đã huỷ do dời vượt, chưa khôi phục — Quản lý thấy nút Khôi phục (PR-MTb). */
  ketQuaHuy: KetQuaHuy | null;
  /** N204 ①: Thứ Hai tuần gốc của lượt (chip MT ghi gốc đậm + tuần bù khi khác). */
  goc: string | null;
};
/** Một hàng: đề xuất của lịch mặc định (nếu lượt nằm trong lịch mặc định) + lượt thật (nếu đã có). */
export type HangLichMt = Omit<SuggestedMock, 'studyWeek' | 'periodId' | 'weekStart' | 'code'> & {
  studyWeek: number | null; periodId: number | null; weekStart: string | null; code: string | null;
  luot: LuotLichMt | null;
  /** PR-OV4a: số MT này chỉ có lượt ĐÃ HUỶ — hàng "MT2 · Đã huỷ", Quản lý bấm Khôi phục. */
  huy: { attemptId: number } | null;
  /** Đợt 71a (K3-L02), 76c (N581): chưa có hoặc chưa có tuần, và Áp lịch không tạo / xếp vì tuần rơi từ tuần thi trở đi. */ boThi?: true;
};

/**
 * BẢNG LỊCH MT của một lộ trình FT (panel Lộ trình, PR-LM mục 2/3): lịch mặc định đề xuất (`suggestedMockWeeks`, giữ nguyên cho
 * "Áp lịch") GHÉP với mọi lượt MT còn hiệu lực — kể cả MT4+ xếp tay. Mỗi lượt kèm trạng thái, tuần từng kỹ năng, kỳ vọng, ô Kế
 * hoạch Test. `soKeTiep` = số MT cho nút "+ Thêm MT" (đánh số liền mạch, T36). Chỉ đọc.
 */
export function lichMtLoTrinh(cycleId: number, today: string = demoToday()): {
  hang: HangLichMt[]; soKeTiep: number; classId: number | null; studentId: number;
} {
  const conn = db();
  const cy = conn.prepare('SELECT * FROM learning_cycles WHERE id = ?').get(cycleId) as any;
  if (!cy) throw notFound('Không tìm thấy lộ trình');
  const goiY = suggestedMockWeeks(cycleId);
  /* PR-MT0 (mockup ⑦): MT0 đã nối vào lộ trình FT là hàng đầu (số 0) — khoá với Áp lịch gợi ý / Huỷ lịch hàng loạt; số MT kế tiếp chỉ đếm Mock. */
  const tatCa = conn.prepare(`SELECT a.*, pg.week_start AS goc_start FROM assessment_attempts a LEFT JOIN report_periods pg ON pg.id = a.tuan_goc_id
                               WHERE a.cycle_id = ? AND a.kind IN ('mock', 'mt0') ORDER BY a.attempt_no`).all(cycleId) as any[];   // N204 ①: tuần gốc nối cùng câu
  const con = tatCa.filter((a) => a.status !== 'cancelled');
  const ids = con.map((a) => a.id as number);
  const rows = loadSkillRows(ids);
  const bundle = loadBundle(ids);
  const choDuyet = pendingMovesFor(ids);
  const daHuy = ketQuaHuyCua(ids);

  const luotCua = (a: any): LuotLichMt => {
    const scores = bundle.scores.get(a.id) ?? [];
    const ds = ((rows.get(a.id) ?? []) as any[]).filter((r) => (KY_NANG_KE_HOACH as readonly string[]).includes(r.skill));
    const kn: Partial<Record<KyNangKH, OKyNang>> = {};
    const kyNang = ds.map((r) => {
      const daDoi = (r.absence_move_count ?? 0) > 0;
      const o = oKyNangCua('ft', a, r, scores, daDoi, null, { choDuyet: choDuyet.has(`${a.id}:${r.skill}`), lichSu: !!a.lich_su, homNay: today, attemptOverride: a.deadline_override ?? null, mt0: a.kind === 'mt0' });
      kn[r.skill as KyNangKH] = o;
      return { skill: r.skill as KyNangKH, periodId: r.planned_period_id ?? null, weekStart: r.week_start ?? null,
        coDiem: o.khoa === 'đã có điểm', daThi: r.sit_status === 'sat', batBuoc: !!r.required };
    });
    const coDiem = scores.some((x: any) => (x.band ?? null) !== null || (x.raw_score ?? null) !== null);
    const batBuoc = kyNang.filter((k) => k.batBuoc);
    const trangThai: TrangThaiLuotMt = a.status === 'cancelled' ? 'huy' : coDiem ? 'co-diem' : a.lich_su ? 'lich-su'
      : batBuoc.length && batBuoc.every((k) => !k.weekStart) || (!ds.length && !a.planned_period_id) ? 'chua-xep' : 'da-xep';
    return {
      attemptId: a.id, trangThai, lichSu: !!a.lich_su, kyNang, kn,
      kyVong: a.kind === 'mt0' ? null : expectationFor(a.target_at_attempt ?? null, a.attempt_no, a.route_at_attempt ?? cy.route ?? null, a.created_at),
      ketQuaHuy: daHuy.get(a.id) ?? null,
      goc: a.goc_start ?? null,
    };
  };

  /* PR-OV4a: số MT chỉ có lượt đã huỷ → hàng "Đã huỷ" (`huy`; `luot` vẫn null — Áp lịch / Xếp theo học viên không coi là lượt có sẵn). */
  const huyCua = (n: number) => tatCa.find((x) => x.attempt_no === n && x.status === 'cancelled' && x.kind === 'mock') ?? null;
  const so = [...new Set([...goiY.map((g) => g.attemptNo), ...tatCa.filter((a) => a.status !== 'cancelled' || a.kind === 'mock').map((a) => a.attempt_no as number)])]
    .sort((x, y) => x - y);
  /* Đợt 71a: có ngày thi cụ thể mà còn lượt sẽ tạo / xếp → chạy thử đúng đường của Áp lịch, biết lượt nào bị bỏ vì ngày thi. Không thì 0 câu thêm. */
  const boThi = String(cy.thi_that_ngay ?? cy.exam_date ?? '').length === 10 && goiY.some((g) => g.apDuoc && !huyCua(g.attemptNo))
    ? apLichMacDinhLo([{ cycleId }], null, { chiXem: true }).get(cycleId)?.boThi ?? [] : [];
  const hang: HangLichMt[] = so.map((n) => {
    const g = goiY.find((x) => x.attemptNo === n);
    const a = con.find((x) => x.attempt_no === n) ?? null;
    const huy = a ? null : huyCua(n);
    return {
      attemptNo: n, studyWeek: g?.studyWeek ?? null, periodId: g?.periodId ?? null, weekStart: g?.weekStart ?? null, code: g?.code ?? null,
      existingAttemptId: a?.id ?? null, existingPeriodId: a?.planned_period_id ?? null, existingSource: (a?.plan_source ?? null) as any,
      locked: n === 0 || (g?.locked ?? (!!a && a.status === 'done')),
      apDuoc: !!g?.apDuoc && !huy && !boThi.includes(n),   // số đã huỷ: Áp lịch không tạo lại (số huỷ để người tạo lại)
      luot: a ? luotCua(a) : null,
      huy: huy ? { attemptId: huy.id as number } : null,
      ...(boThi.includes(n) ? { boThi: true as const } : {}),
    };
  });
  const soKeTiep = soMtKeTiep(tatCa.filter((a) => a.kind === 'mock').map((a) => ({
    attempt_no: a.attempt_no, status: a.status,
    coDiem: (conn.prepare(`SELECT ${CO_DIEM_SQL('a')} AS c FROM assessment_attempts a WHERE a.id = ?`).get(a.id) as any).c === 1,
  })));
  const lop = conn.prepare(`SELECT class_id FROM enrollments WHERE student_id = ? AND status = 'active' ORDER BY id DESC`).get(cy.student_id) as any;
  return { hang, soKeTiep, classId: lop?.class_id ?? null, studentId: cy.student_id };
}

// ---------------------------------------------------------------- kiểm + lưu một đợt, từng kỹ năng

/** `xepLai` (N38 L5): Dời chọn ĐÚNG tuần đang có — vẫn là xếp lại từ đầu (không "giữ nguyên"). */
type YeuCauKyNang = { skill: KyNangKH; periodId: number; xepLai?: boolean };

/**
 * Kiểm từng kỹ năng của một đợt đã có — KHÔNG ghi. `duaLai` = kỹ năng đang bị bỏ mà lần lưu này đưa lại (bỏ qua "không thi").
 * `pre` (PR-XLMT): dữ liệu đã đọc theo lô (hàng loạt nhiều em) — không đọc lại. `canLyDo` luôn false (G17, T7 — giữ trường cho web cũ).
 * Tuần đích đã qua không chặn: mọi nơi gọi đều đã đòi PLAN_WEEK (T4 — Quản lý xếp được tuần đã qua).
 * Dời vượt lượt sau: LUAT-NX-MT không chặn giữa các MT (chỉ MT0 trước MT1). Kỹ năng đã huỷ được chọn tuần = xếp lại từ đầu (N38 L5).
 * `pre.choHuyLich` (chỉ hộp một đợt): đổi tuần được kể cả kỹ năng đã có điểm / đã thi — điểm đi theo (D3 MT cũ, PR-MTa T20 mọi lượt).
 */
function kiemDotNoi(a: any, kyNang: YeuCauKyNang[], duaLai: Set<KyNangKH> = new Set(),
  pre: {
    rows?: any[]; scores?: any[]; periods?: Map<number, any>; homNay?: string; choHuyLich?: boolean; theoLo?: boolean;
    /** PR-MT0: tuần muộn nhất của MT0 cùng lộ trình (đường theo lô — `theoLo`) — MT1 phải sau tuần này. */
    tuanMt0?: string | null;
    /** N340: câu nhắc tuần của chính MT0 (đường theo lô). */
    kiemMt0?: (tuanDau: string, tuanCuoi: string) => string | null;
    /** P6 N15: vai gốc Quản trị hệ thống — miễn khoá đổi lịch MT T6 → CN. */
    quanTri?: boolean;
    /** GÓP Ý GV F: lượt sau dời theo cùng lần lưu — không so lân cận / N130 với tuần CŨ của chúng (`luotSau` kiểm lịch sau khi dời). */
    boQua?: readonly number[];
    /** N239 (PTA 18/12): CHỈ xem trước (hộp Xếp đợt, Xếp hàng loạt) — tuần hoàn thành các MT khác + vai gốc Quản trị: báo trước vi phạm thứ tự
     *  tại dòng (vai thường `chan` = đúng câu 400 lúc lưu; Quản trị `canh-bao` = câu hỏi — lưu kèm `force` coi là đã đồng ý, `dongYThuTuQt`). Đường lưu để `giuThuTuMt` chốt. */
    thuTu?: { ds: MtTuanXong[]; quanTri: boolean };
  } = {},
): { bai: BaiXemTruoc[]; canLyDo: boolean } {
  const conn = db();
  const cheDo: CheDo = laLuotMt(a.kind) ? 'ft' : 'thuong';
  const rows = pre.rows ?? (loadSkillRows([a.id]).get(a.id) ?? []) as any[];
  const scores = pre.scores ?? loadBundle([a.id]).scores.get(a.id) ?? [];
  const periods = new Map<number, any>();
  for (const id of new Set(kyNang.map((k) => k.periodId))) {
    const pr = pre.periods?.get(id) ?? conn.prepare('SELECT * FROM report_periods WHERE id = ?').get(id) as any;
    if (!pr) throw notFound('Không tìm thấy tuần');
    periods.set(id, pr);
  }
  const bai: BaiXemTruoc[] = [];
  /* Vòng 1: bài giữ nguyên / bị khoá. Bài còn lại là bài DỜI — kiểm vượt và lượt lân cận ở vòng 2 (cần đủ bộ tuần mới). */
  const doi: Array<{ i: number; k: YeuCauKyNang; row: any; pr: any }> = [];
  const canLyDo = false;   // G17 (PR-MTa T7): dời lịch không còn đòi lý do — giữ trường cho web cũ, PR-MTb bỏ
  for (const k of kyNang) {
    const row = rows.find((r) => r.skill === k.skill);
    const tu = row?.week_start ?? null;
    const pr = periods.get(k.periodId);
    if (!row || (!row.required && !duaLai.has(k.skill))) {
      bai.push({ skill: k.skill, tu, den: tu, ghiChu: 'giu', cau: 'Đợt này không có kỹ năng này.' });
      continue;
    }
    const khoa = khoaCua(cheDo, row, scores);
    if (khoa && khoa !== 'đã huỷ' && !pre.choHuyLich) { bai.push({ skill: k.skill, tu, den: tu, ghiChu: 'giu', cau: khoa }); continue; }
    if (row.planned_period_id === k.periodId && row.sit_status !== 'cancelled' && row.required && !k.xepLai) { bai.push({ skill: k.skill, tu, den: tu, ghiChu: 'giu', cau: null }); continue; }
    doi.push({ i: bai.length, k, row, pr });
    bai.push({ skill: k.skill, tu, den: pr.week_start, ghiChu: 'doi', cau: null });
  }

  const tuanCuoi = doi.length ? tuanCuoiSauKhiDoi(rows, new Map(doi.map((d) => [d.k.skill, d.pr.week_start])))! : '';
  const tuanDau = doi.map((d) => String(d.pr.week_start)).sort()[0] ?? '';
  /* PR-MT0: đường theo lô kiểm "MT1 sau MT0" trên dữ liệu đã đọc; đường lẻ để `kiemVuot` tự đọc. */
  const chanMt0 = doi.length && pre.theoLo && a.kind === 'mock' && a.attempt_no === 1 && pre.tuanMt0
    ? kiemTuanMt0({ tuanMoi: pre.tuanMt0, tuanMuonNhat: null, tuanMt1: tuanDau }) : doi.length && a.kind === 'mt0' ? pre.kiemMt0?.(tuanDau, tuanCuoi) ?? null : null;
  const vuot = !doi.length ? { chan: null }
    : chanMt0 ? { chan: chanMt0 }
    : pre.theoLo ? { chan: null } : kiemVuot(a.id, tuanCuoi, tuanDau);
  const checks = new Map<string, { blockers: string[]; warnings: string[] }>();
  const homNay = pre.homNay ?? demoToday();
  for (const d of doi) {
    const b = bai[d.i];
    const khoa = cheDo === 'ft' ? khoaCuoiTuan({ tuan: [d.row.week_start, d.pr.week_start], homNay, quanTri: !!pre.quanTri }) : null;
    if (khoa) { b.ghiChu = 'chan'; b.cau = khoa; continue; }
    let c = checks.get(d.pr.week_start);
    if (!c) {
      c = checkWeekVsNeighbours({ cycleId: a.cycle_id, attemptNo: a.attempt_no, excludeAttemptId: a.id, newWeekStart: d.pr.week_start, kind: a.kind, boQua: pre.boQua });
      checks.set(d.pr.week_start, c);
    }
    if (c.blockers.length) { b.ghiChu = 'chan'; b.cau = c.blockers.join(' '); }   // N130 trùng tuần xét trước: không để câu MT0 che mất
    else if (vuot.chan) { b.ghiChu = 'canh-bao'; b.cau = vuot.chan; }   // RKC: luật MT0 cảnh báo cần xác nhận, không chặn
    else if (c.warnings.length) { b.ghiChu = 'canh-bao'; b.cau = c.warnings.join(' '); }
  }
  if (pre.thuTu && a.kind === 'mock' && doi.length) {
    const ds = pre.thuTu.ds.filter((x) => !pre.boQua?.includes(x.id));   // lượt kéo theo cùng lần lưu không so tuần cũ
    const v = viPhamThuTuMt(ds, { no: a.attempt_no, tuan: tuanCuoi });
    if (v.truoc || v.sau.length) {
      const c = cauThuTuMt(a.attempt_no, v.truoc, v.sau, tuanCuoi);
      const [ghiChu, cau] = pre.thuTu.quanTri ? ['canh-bao', dich(c.hoi[0], c.hoi[1])] as const : ['chan', dich(c.chan[0], c.chan[1])] as const;
      for (const d of doi) { const b = bai[d.i]; if (b.ghiChu !== 'chan') { b.ghiChu = ghiChu; b.cau = cau; } }
    }
  }
  return { bai, canLyDo };
}

function docDot(attemptId: number) {
  const a = db().prepare('SELECT * FROM assessment_attempts WHERE id = ?').get(attemptId) as any;
  if (!a) throw notFound('Không tìm thấy đợt kiểm tra');
  return a;
}

/** Số tuần kéo lượt sau (GÓP Ý GV F): số nguyên ≠ 0, |n| ≤ 52; khác → không kéo. */
function soTuanKeo(n: unknown): number {
  return Number.isInteger(n) && n !== 0 && Math.abs(n as number) <= 52 ? n as number : 0;
}

type LuotSau = { id: number; no: number; dong: Array<{ skill: KyNangKH; tu: string; den: string; kid: number; ma: string; sit: string; amc: number }> };

/**
 * GÓP Ý GV F (chủ SP duyệt 03/12, `2026-12-03-gop-y-gv-design.md` mục F): dời cả lượt MT kéo các lượt SAU cùng lộ trình CHƯA có điểm `n` tuần.
 * Đi từ lượt kế tiếp; gặp lượt có điểm (dù một kỹ năng) → nó và mọi lượt sau đứng yên (không vượt qua). Trên `rows` (lịch MT của HV, `chuanBiKeo`):
 * chọn lượt kéo, kiểm N130 trên lịch SAU khi dời (lượt kéo vs mọi lượt MT khác, gồm lượt đang dời `tuanChinh`) và khoá N15. Không đọc thêm.
 * Lượt chưa xếp tuần không có gì để dời.
 */
function luotSau(a: any, n: number, rows: readonly any[], tuanChinh: ReadonlyMap<string, string>, o: { homNay: string; quanTri: boolean }): { sau: LuotSau[]; chan: string[] } {
  const sau: LuotSau[] = [];
  const cuaLo = rows.filter((r) => r.cycle_id === a.cycle_id && r.kind === 'mock' && r.attempt_no > a.attempt_no).sort((x, y) => x.attempt_no - y.attempt_no);
  for (const r of cuaLo) {
    if (r.co_diem) break;
    let l = sau[sau.length - 1];
    if (l?.id !== r.id) sau.push(l = { id: r.id, no: r.attempt_no, dong: [] });
    l.dong.push({ skill: r.skill, tu: r.w, den: addDays(r.w, 7 * n), kid: r.kid, ma: r.ma, sit: r.sit, amc: r.amc });
  }
  /* Lịch sau khi dời: lượt kéo → tuần mới; lượt đang dời → kỹ năng đổi lấy `tuanChinh`, còn lại giữ. */
  const keo = new Map(sau.map((l) => [l.id, l]));
  const tuanSau = new Map<number, { no: number; w: Set<string> }>();
  for (const r of rows) {
    const w = keo.has(r.id) ? null : r.id === a.id ? tuanChinh.get(r.skill) ?? r.w : r.w;
    if (!w) continue;
    const g = tuanSau.get(r.id) ?? { no: r.attempt_no, w: new Set<string>() };
    g.w.add(w); tuanSau.set(r.id, g);
  }
  for (const l of sau) tuanSau.set(l.id, { no: l.no, w: new Set(l.dong.map((d) => d.den)) });
  const chan: string[] = [];
  for (const l of sau) {
    for (const w of [...tuanSau.get(l.id)!.w].sort()) {
      const khac = [...tuanSau].filter(([id, g]) => id !== l.id && g.w.has(w)).map(([, g]) => g.no).sort((x, y) => x - y);
      if (khac.length) chan.push(`MT${l.no}: ${tuanLich(w)} đã có ${khac.map((x) => `MT${x}`).join(', ')}`);
    }
    const khoa = khoaCuoiTuan({ tuan: l.dong.flatMap((d) => [d.tu, d.den]), homNay: o.homNay, quanTri: o.quanTri });
    if (khoa) chan.push(`MT${l.no}: ${khoa}`);
  }
  return { sau, chan };
}

/**
 * Kéo lượt sau khi lưu / xem trước: `n` = 0 (trừ `xem`: xem trước vẫn kê lượt sẽ dời, Đợt 36b) hoặc không phải Mock → không kéo (0 câu thêm). MỘT câu: lịch MT mọi lộ trình của HV (bộ lọc tuần bận N130) —
 * gọi trước `kiemDotNoi` (biết lượt kéo để nó bỏ khỏi phép so) rồi lại sau (N130 với tuần mới của lượt đang dời) trên cùng dòng đã đọc.
 */
function chuanBiKeo(a: any, n: number, xem = false) {
  if ((!n && !xem) || a.kind !== 'mock') return null;
  const rows = db().prepare(
    `SELECT a.id, a.cycle_id, a.kind, a.attempt_no, ask.id AS kid, ask.skill, ask.sit_status AS sit, ask.absence_move_count AS amc, pr.code AS ma,
            substr(pr.week_start, 1, 10) AS w, ${CO_DIEM_SQL('a')} AS co_diem
       FROM assessment_attempts a JOIN attempt_skills ask ON ask.attempt_id = a.id AND ${TUAN_BAN_KN_SQL('ask')}
       JOIN report_periods pr ON pr.id = ask.planned_period_id
      WHERE a.student_id = ? AND ${TUAN_BAN_LUOT_SQL('a')}`,
  ).all(a.student_id) as any[];
  return (tuanChinh: ReadonlyMap<string, string>, o: { homNay: string; quanTri: boolean }) => luotSau(a, n, rows, tuanChinh, o);
}

const quanTriCua = (p: Principal, a: any) => boKhoaCuoiTuan(p, { classId: a.class_id, studentId: a.student_id }) || vuotKhoaCuoiTuan(p, { classId: a.class_id, studentId: a.student_id });

/** Tuần mới của từng kỹ năng lượt đang dời (bài `doi` / `canh-bao` của xem trước). */
const tuanMoiCua = (bai: readonly BaiXemTruoc[]) => new Map(bai.filter((b) => b.ghiChu !== 'giu' && b.den).map((b) => [b.skill as string, String(b.den).slice(0, 10)]));

type DongDoiLo = { a: number; no: number; kid: number; k: KyNangKH; p: number; tuMa: string | null; denMa: string; sit: string; amc: number; ly: string | null };

/**
 * GÓP Ý GV F (PTA rà #2631: 515 câu → ghi theo lô): đặt tuần mới cho NHIỀU kỹ năng của nhiều lượt Mock trong vài câu — cùng kết quả `setSkillWeek` (N38 L5
 * xếp lại từ đầu: vắng / huỷ → đã xếp, lần vắng về 0, dấu "-" cũ xoá, thẻ dời chờ tự rút; lịch sử `skill_week_set`; tuần hoàn tất + ô chờ + cờ MT cũ;
 * kết quả đợt tính lại khi có gì được xếp lại; nhật ký). Chỉ gọi sau khi nơi gọi đã kiểm quyền, N130, N15 (`luuDot`). Trong `tx` của nơi gọi.
 */
function ghiDoiTheoLo(p: Principal, dong: readonly DongDoiLo[], homNay: string): void {
  const conn = db();
  const luot = [...new Set(dong.map((d) => d.a))];
  const jLuot = JSON.stringify(luot);
  const khoa = new Set(dong.map((d) => `${d.a}:${d.k}`));
  /* Thẻ dời cũ đang chờ (trước N38, hiếm): rút đúng kỹ năng — như `setSkillWeek`. */
  for (const r of conn.prepare(`SELECT DISTINCT attempt_id AS a, skill AS k FROM skill_move_requests WHERE status = 'pending' AND attempt_id IN (SELECT value FROM json_each(?))`).all(jLuot) as any[]) {
    if (khoa.has(`${r.a}:${r.k}`)) rutDeNghiDoi(r.a, r.k);
  }
  const luc = nowIso();
  const jDong = JSON.stringify(dong.map((d) => ({ kid: d.kid, p: d.p })));
  conn.prepare(
    `UPDATE attempt_skills SET planned_period_id = (SELECT json_extract(j.value, '$.p') FROM json_each(?) j WHERE json_extract(j.value, '$.kid') = attempt_skills.id),
            plan_source = 'manual', sit_status = CASE WHEN sit_status IN ('absent', 'cancelled') THEN 'scheduled' ELSE sit_status END,
            huy_vang = 0, absent_from_no_show = 0, absence_move_count = 0, updated_at = ?
      WHERE id IN (SELECT json_extract(value, '$.kid') FROM json_each(?))`,
  ).run(jDong, luc, jDong);
  const oNhap = dong.flatMap((d) => entrySkillsOf(d.k as any).map((e) => `${d.a}:${e}`));
  const xoaDau = new Set((conn.prepare(
    `UPDATE assessment_scores SET no_show_period_id = NULL, no_show_by = NULL, no_show_at = NULL, no_show_late = 0, no_show_settled_at = NULL, no_show_cu = 0
      WHERE attempt_id IN (SELECT value FROM json_each(?)) AND no_show_period_id IS NOT NULL AND (attempt_id || ':' || skill) IN (SELECT value FROM json_each(?))
      RETURNING attempt_id`,
  ).all(jLuot, JSON.stringify(oNhap)) as any[]).map((r) => r.attempt_id as number));
  const xepLai = new Set([...xoaDau, ...dong.filter((d) => d.amc > 0 || d.sit === 'absent' || d.sit === 'cancelled').map((d) => d.a)]);
  conn.prepare(
    `INSERT INTO attempt_schedule_history (attempt_id, action, field, old_value, new_value, reason, actor_user_id, created_at)
     SELECT json_extract(value, '$.a'), 'skill_week_set', json_extract(value, '$.k'), json_extract(value, '$.tu'), json_extract(value, '$.den'), json_extract(value, '$.ly'), ?, ?
       FROM json_each(?)`,
  ).run(p.userId, luc, JSON.stringify(dong.map((d) => ({ a: d.a, k: d.k, tu: d.tuMa, den: d.denMa, ly: d.ly ?? (xepLai.has(d.a) ? 'Xếp lại từ đầu' : null) }))));
  henDienMoc({ luot });
  for (const id of luot) {
    recomputeCompletionWeek(id, p.userId);
    tinhLaiMtCu(id, homNay);
    if (xepLai.has(id)) refreshOutcome(p, id);
  }
  writeAuditLo(dong.map((d) => ({
    actorUserId: p.userId, action: 'attempt.skill_week', entityType: 'assessment_attempt', entityId: d.a, entityLabel: `MT${d.no} · ${d.k}`,
    before: { week: d.tuMa }, after: { week: d.denMa, ...(d.ly?.startsWith('Dời theo') ? { theo: d.ly } : {}) },
  })));
}

/** N239: vai gốc Quản trị hệ thống — cùng điều kiện `giuThuTuMt` cho vượt thứ tự MT qua hộp xác nhận. */
const laQuanTriGoc = (p: Principal) => (p.vaiGoc ?? p.roleKeys).includes('system_admin');
/** N239 (PTA 18/12): xem trước (hộp Xếp đợt, Xếp hàng loạt, Xếp nhiều MT) đã báo Quản trị vượt thứ tự MT tại dòng; gửi `force` = đã đồng ý cảnh báo đó
 *  ("Vẫn xếp vào tuần này") → lúc lưu `giuThuTuMt` không hỏi lại lần hai. Không `force` → vẫn hộp 409 như trước. */
const dongYThuTuQt = (p: Principal, force?: boolean) => { if (force && laQuanTriGoc(p)) dongYThem(HOI_THU_TU_MT); };

/** `luotSau` (Đợt 36b, chỉ Mock): các lượt SẼ dời nếu tích "Dời các lượt sau", `tu` = thứ Hai từng tuần đang xếp. `sau`: chỉ khi tích (`doiSau`). */
export function kiemDot(p: Principal, i: { attemptId: number; kyNang: YeuCauKyNang[]; doiSau?: number }) {
  const a = docDot(i.attemptId);
  requireSuaLichTest(p, { classId: a.class_id, studentId: a.student_id }, PLAN_MSG);
  for (const k of i.kyNang) chonKyNang(k.skill);
  const quanTri = quanTriCua(p, a);
  const n = soTuanKeo(i.doiSau);
  const keo = chuanBiKeo(a, n, true);
  const thuTu = a.kind === 'mock' ? { ds: docMtTuanXong(a.cycle_id, a.id), quanTri: laQuanTriGoc(p) } : undefined;   // N239: báo trước vi phạm thứ tự
  if (!keo) return kiemDotNoi(a, i.kyNang, new Set(), { choHuyLich: true, quanTri, thuTu });
  /* Lượt kéo cần biết trước để bỏ khỏi phép so — đọc với lịch chính chưa đổi, rồi kiểm N130 lại với tuần mới của lượt đang dời (cùng dòng đã đọc, 0 câu thêm). */
  const truoc = keo(new Map(), { homNay: demoToday(), quanTri });
  const luotSau = truoc.sau.map((l) => ({ no: l.no, tu: [...new Set(l.dong.map((d) => d.tu))].sort() }));
  const kq = kiemDotNoi(a, i.kyNang, new Set(), { choHuyLich: true, quanTri, ...(n ? { boQua: truoc.sau.map((l) => l.id) } : {}), thuTu });
  if (!n) return { ...kq, luotSau };
  const { sau, chan } = keo(tuanMoiCua(kq.bai), { homNay: demoToday(), quanTri });
  return { ...kq, luotSau, sau: { nhan: sau.map((l) => `MT${l.no}`), chan } };
}

/** Đợt 28a: các câu đọc của `luuDot` đứng trước giao dịch — gửi gộp (`docTruocGhi`, db.ts). */
const docChoLuuDot = (p: Principal, i: { attemptId: number; kyNang: readonly { skill: string; periodId?: number | null; bo?: boolean }[]; doiSau?: number }): (() => unknown)[] => {
  const id = i.attemptId, luot = () => docDot(id), pid = [...new Set(i.kyNang.flatMap((k) => (k.periodId && !k.bo ? [k.periodId] : [])))];
  const tuan = (x: number) => db().prepare('SELECT * FROM report_periods WHERE id = ?').get(x) as any;
  return [luot, () => demoToday(), () => chanLuotLtDong(p, id), () => loadSkillRows([id]), () => loadBundle([id]), () => scoringModeOf(luot()),
    () => { const a = luot(); choSuaLichTest(p, { classId: a.class_id, studentId: a.student_id }); }, () => { const a = luot(); chuanBiKeo(a, soTuanKeo(i.doiSau)); },
    ...pid.flatMap((x) => [() => tuan(x), () => kiemVuot(id, String(tuan(x)?.week_start)),
      () => { const a = luot(); checkWeekVsNeighbours({ cycleId: a.cycle_id, attemptNo: a.attempt_no, excludeAttemptId: id, newWeekStart: String(tuan(x)?.week_start), kind: a.kind }); }])];
};

/** Lưu MỘT ĐỢT (hộp chip bấm Lưu một lần): kiểm hết rồi mới ghi, một `tx` — chặn một kỹ năng thì cả lần lưu không đổi gì. */
export function luuDot(p: Principal, i: {
  attemptId: number; kyNang: Array<{ skill: KyNangKH; periodId?: number | null; bo?: boolean; xepLai?: boolean }>;
  lyDoBo?: string | null; force?: boolean; reason?: string | null;
  /** Lượt vừa tạo trong cùng lần xếp (`xepMoiThuong`) — đặt tuần, không phải dời (K4-15). */
  khiTao?: boolean;
  /** T11: xếp hàng loạt lớp thường báo GVCN một chuông cả lớp, không từng em. */
  khongBaoGvcn?: boolean;
  /** S5 L43: hàng loạt MT tự báo Head + BPXL một chuông cả lớp. */
  khongBaoMt?: boolean;
  /** GÓP Ý GV F: tick "Dời các lượt sau cùng số tuần" — số tuần (±) kéo các lượt sau chưa có điểm; tất cả hoặc không. */
  doiSau?: number;
}): { ok: true; doi: KyNangKH[]; keoTheo?: string[] } {
  docTruocGhi(docChoLuuDot(p, i));
  const a = docDot(i.attemptId);
  requireSuaLichTest(p, { classId: a.class_id, studentId: a.student_id }, PLAN_MSG);
  chanLuotLtDong(p, i.attemptId);   // N198
  for (const k of i.kyNang) chonKyNang(k.skill);
  dongYThuTuQt(p, i.force);

  const duaLai = new Set(i.kyNang.filter((k) => k.bo === false).map((k) => k.skill));
  const datTuan = i.kyNang.filter((k) => k.periodId && !k.bo) as YeuCauKyNang[];
  const quanTri = quanTriCua(p, a);
  const n = soTuanKeo(i.doiSau);
  const keo = chuanBiKeo(a, n);
  const homNay = demoToday();   // S5: đọc một lần trước khi ghi — chuông L43 sau ghi không đọc lại mốc (0 câu)
  const truoc = keo?.(new Map(), { homNay, quanTri });
  const kiem = kiemDotNoi(a, datTuan, duaLai, { choHuyLich: !i.khiTao, quanTri, boQua: truoc?.sau.map((l) => l.id) });
  const theo = keo?.(tuanMoiCua(kiem.bai), { homNay, quanTri });
  if (theo?.chan.length) throw badRequest(theo.chan.join(' · '));
  const chan = kiem.bai.filter((b) => b.ghiChu === 'chan');
  if (chan.length) {
    const ct = (db().prepare('SELECT programme_code FROM classes WHERE id = ?').get(a.class_id) as any)?.programme_code ?? null;
    throw badRequest(chan.map((b) => `${tenMonNgan(ct, b.skill)}: ${b.cau}`).join(' '));
  }
  const cb = kiem.bai.filter((b) => b.ghiChu === 'canh-bao');
  if (cb.length && !i.force) throw badRequest(`${[...new Set(cb.map((b) => b.cau))].join(' ')} ${CAU_XAC_NHAN}`);

  const rows = (loadSkillRows([i.attemptId]).get(i.attemptId) ?? []) as any[];
  const thuong = scoringModeOf(a) === 'ratio';
  const sau = theo?.sau ?? [];
  const doi = kiem.bai.filter((b) => b.ghiChu === 'doi' || b.ghiChu === 'canh-bao');
  /* GÓP Ý GV F: có lượt kéo theo → lượt đang dời + lượt theo ghi THEO LÔ (`ghiDoiTheoLo`); N130 / thứ tự đã kiểm trên lịch sau khi dời ở trên.
     N15 hỏi / chặn MỘT lần cho mọi tuần gốc + đích (như `setSkillWeek` từng kỹ năng). */
  const lo = sau.length ? (() => {
    const tuan = ensurePeriods([...new Set([...doi.map((b) => String(b.den).slice(0, 10)), ...sau.flatMap((l) => l.dong.map((d) => d.den))])]);
    chanCuoiTuan(p, a, [...doi.flatMap((b) => [b.tu, b.den]), ...sau.flatMap((l) => l.dong.flatMap((d) => [d.tu, d.den]))]);
    return (rs = loadSkillRows([i.attemptId]).get(i.attemptId)! as any[]): DongDoiLo[] => [   // đọc SAU vòng `bo` (kỹ năng đưa lại đã bắt buộc)
      ...doi.map((b) => {
        const r0 = rs.find((r) => r.skill === b.skill)!;
        return { a: a.id, no: a.attempt_no, kid: r0.id, k: b.skill, p: datTuan.find((k) => k.skill === b.skill)!.periodId, tuMa: r0.period_code ?? null,
          denMa: tuan.get(String(b.den).slice(0, 10))!.code, sit: r0.sit_status, amc: r0.absence_move_count ?? 0, ly: i.reason ?? null };
      }),
      ...sau.flatMap((l) => l.dong.map((d) => ({ a: l.id, no: l.no, kid: d.kid, k: d.skill, p: tuan.get(d.den)!.id, tuMa: d.ma, denMa: tuan.get(d.den)!.code,
        sit: d.sit, amc: d.amc, ly: `Dời theo MT${a.attempt_no}` }))),
    ];
  })() : null;
  /* S5 L43: MỘT chuông Head + BPXL cho cả đợt (mọi kỹ năng, cả lượt kéo theo) — tuần của kỹ năng dời đầu tiên. */
  docKhiMo([...docChoDatTuan(p, a, [...doi.map((b) => ({ skill: b.skill, periodId: datTuan.find((k) => k.skill === b.skill)!.periodId, tuan: String(b.den).slice(0, 10) })),
    ...i.kyNang.filter((k) => k.bo !== undefined && !k.periodId).map((k) => ({ skill: k.skill, periodId: 0, tuan: homNay }))], homNay),
  ...(i.kyNang.some((k) => k.bo) ? [() => resultOf(loadAttempt(i.attemptId))] : []),   // Đợt 35d: `setSkillSkip` hỏi lượt đã chốt chưa
  ...docChoSoSauLich(a, i.kyNang.map((k) => k.skill), homNay)]);
  const baoDot = () => { if (!i.khiTao && !i.khongBaoMt && doi.length) baoDoiLichMt(p, a, String(doi[0].den).slice(0, 10), homNay); };
  const xong = <T>(kq: T): T => { docTruocGhi(docChoSoSauLich(a, i.kyNang.map((k) => k.skill), homNay)); return kq; };   // các bảng nguồn vừa đổi: đọc lại một lượt cho phần chạy trước COMMIT
  return tx(() => {
    /* Đợt 35d: đưa lại, đặt tuần, rồi mới xoá (kỹ năng có điểm trước, trống sau) — xét chốt lượt trên kết quả CUỐI của lần lưu, không hỏi / mở Case ở bước giữa. */
    const diem = i.kyNang.some((k) => k.bo) ? scoresOf(i.attemptId) : [];
    const thuTuBo = (k: { skill: string }) => (entrySkillsOf(k.skill as any).some((e) => diem.some((x) => x.skill === e && (x.band != null || x.raw_score != null))) ? 0 : 1);
    const doiBo = (bo: boolean) => {            // bo=true: đang bắt buộc → bỏ; bo=false: đang bỏ → đưa lại
      for (const k of i.kyNang.filter((x) => x.bo === bo).sort((x, y) => thuTuBo(x) - thuTuBo(y))) {
        const r = rows.find((x) => x.skill === k.skill);
        if (r && !!r.required === bo) setSkillSkip(p, i.attemptId, k.skill, bo, i.lyDoBo ?? undefined);
      }
    };
    doiBo(false);
    if (lo) {
      ghiDoiTheoLo(p, lo(), demoToday());
      doiBo(true);
      baoDot();
      return xong({ ok: true as const, doi: doi.map((b) => b.skill), keoTheo: sau.map((l) => `MT${l.no}`) });
    }
    for (const b of doi) {
      const periodId = datTuan.find((k) => k.skill === b.skill)!.periodId;
      /* N38 L5, L6: Mock — kỹ năng đã huỷ / vắng / bỏ khỏi đợt (vòng `bo` ở trên đã đưa lại) → `setSkillWeek` xếp lại từ đầu, kể cả đúng tuần cũ.
         Lớp thường giữ PR-MTGON luật 5: "đã huỷ" (dữ liệu cũ) đưa lại rồi đặt tuần; đưa lại vào đúng tuần cũ thì thôi. */
      const r0 = rows.find((r) => r.skill === b.skill);
      if (thuong && r0?.sit_status === 'cancelled') {
        setSkillSkip(p, i.attemptId, b.skill, false);
        if (loadSkillRows([i.attemptId]).get(i.attemptId)!.find((r: any) => r.skill === b.skill)?.planned_period_id === periodId) continue;
      }
      setSkillWeek(p, i.attemptId, b.skill, periodId, { reason: i.reason ?? null, force: true, khiTao: i.khiTao, khongBaoGvcn: i.khongBaoGvcn, khongBaoMt: true });
    }
    doiBo(true);
    baoDot();
    return xong({ ok: true as const, doi: doi.map((b) => b.skill) });
  });
}


/**
 * THI LẠI (T37 "ép vào đợt trùng", §5.5, Q13 — chủ sản phẩm chốt 29/09 câu 1 = A): Quản lý cho em thi lại kỹ năng ĐÃ CÓ ĐIỂM ở
 * chính đợt đó — xoá ô (RB-5 ghi lý do, lịch sử điểm giữ giá trị cũ) → "chờ thi" → tuần mới. Mọi ô của kỹ năng (W1 + W2). Một `tx`.
 */
export const THI_LAI_MSG = 'Thi lại huỷ điểm đã có — Head hoặc GV kỹ năng đó làm.';
export function thiLai(p: Principal, i: { attemptId: number; skills: string[]; periodId: number; lyDo?: string | null; force?: boolean }) {
  const a = docDot(i.attemptId);
  requireSuaLichTest(p, { classId: a.class_id, studentId: a.student_id }, PLAN_MSG);
  chanLuotLtDong(p, i.attemptId);   // N198
  if (a.kind !== 'mock' || a.lich_su || a.status === 'cancelled') throw badRequest('Chỉ thi lại được ở lượt Mock đang chạy.');
  if (!i.skills?.length) throw badRequest('Chưa chọn kỹ năng thi lại.');
  /* RKC (PTA quyết định 4 — thay T4 "thi lại cần tuần từ tuần này"): thi lại vào tuần đã qua được (ghi bù buổi thi lại đã diễn ra), có nhật ký. */
  const lyDo = i.lyDo?.trim() ? `Thi lại: ${i.lyDo.trim()}` : 'Thi lại';   // T7: lý do tuỳ chọn
  /* Rà #126: thi lại chỉ cho kỹ năng ĐÃ CÓ ĐIỂM — vắng / đã huỷ thì Dời (N38), không qua đây. */
  const diem = scoresOf(i.attemptId);
  for (const k of i.skills.map(chonKyNang)) {
    if (!entrySkillsOf(k as any).some((e) => diem.some((x) => x.skill === e && (x.band != null || x.raw_score != null)))) {
      throw badRequest(`${tenMon(null, k)} chưa có điểm — không thi lại. HV vắng hoặc kỹ năng đã huỷ thì chọn tuần mới (Dời).`);
    }
    /* BPXL-1 (N57, PTA rà #1923): thi lại huỷ điểm đã có — chặn TRƯỚC giao dịch người không sửa được điểm (BPXL), không 403 giữa chừng. */
    if (entrySkillsOf(k as any).some((e) => !scoreEditPath(p, a.class_id, e, { lich_su: 0, kind: a.kind, id: a.id }))) throw forbidden(THI_LAI_MSG);
  }
  return tx(() => {
    for (const k of i.skills.map(chonKyNang)) {
      for (const e of entrySkillsOf(k as any)) {
        const s = scoresOf(i.attemptId).find((x) => x.skill === e);
        if (s && (s.band != null || s.raw_score != null)) {
          saveScore(p, i.attemptId, e, { rawScore: null, criteria: [null, null, null, null], lyDo }, undefined, { thiLai: true });
        }
      }
      setSitStatus(p, i.attemptId, k, 'scheduled', lyDo);
      setSkillWeek(p, i.attemptId, k, i.periodId, { reason: lyDo, force: !!i.force });
    }
    return { ok: true as const };
  });
}

// ---------------------------------------------------------------- xếp mới

function docTuan(ids: number[]): Map<number, any> {
  const out = new Map<number, any>();
  const uniq = [...new Set(ids)];
  if (!uniq.length) return out;
  for (const r of db().prepare(`SELECT * FROM report_periods WHERE id IN (${phOf(uniq.length)})`).all(...uniq) as any[]) out.set(r.id, r);
  for (const id of uniq) if (!out.has(id)) throw notFound('Không tìm thấy tuần');
  return out;
}

/** Bốn tuần cho một đợt CHƯA CÓ: thiếu kỹ năng không `bo` → lỗi. Trả tuần theo từng kỹ năng. */
function tuanDayDu(
  tuan: Partial<Record<KyNangKH, number>>, bo: KyNangKH[] = [],
  /** Bộ phải đủ: FT 4 kỹ năng; lớp thường = bộ môn chương trình (K4-16 — Pre FOU 1 môn). */
  ds: readonly KyNangKH[] = KY_NANG_KE_HOACH, cauThieu = 'Cần chọn tuần cho cả 4 kỹ năng.',
): Record<KyNangKH, number | null> {
  const out = {} as Record<KyNangKH, number | null>;
  for (const k of ds) {
    if (bo.includes(k)) { out[k] = null; continue; }
    const id = tuan[k];
    if (!id) throw badRequest(cauThieu);
    out[k] = id;
  }
  return out;
}

/** T15 cho một đợt chưa tạo: mỗi tuần khác nhau qua `checkWeekVsNeighbours`. */
function kiemTuanMoi(cycleId: number | null, attemptNo: number, weeks: string[], kind?: string): { blockers: string[]; warnings: string[]; theoTuan: Map<string, { blockers: string[]; warnings: string[] }> } {
  const blockers = new Set<string>();
  const warnings = new Set<string>();
  const theoTuan = new Map<string, { blockers: string[]; warnings: string[] }>();
  for (const w of new Set(weeks)) {
    const c = cycleId === null ? { blockers: [], warnings: [] }
      : checkWeekVsNeighbours({ cycleId, attemptNo, excludeAttemptId: null, newWeekStart: w, kind });
    theoTuan.set(w, c);
    c.blockers.forEach((b) => blockers.add(b));
    c.warnings.forEach((x) => warnings.add(x));
  }
  return { blockers: [...blockers], warnings: [...warnings], theoTuan };
}

const TUAN_HOP_THEM = 12;
/**
 * Đợt 44: hộp "+ MT" (Hồ sơ HV, Kế hoạch Test) — số và các tuần xếp được của MT kế và MT thêm. MT kế: sau mọi MT đã xếp. MT thêm: từ tuần này tới trước MT kế đã xếp.
 * Tuần đã có MT thì bỏ (N130); `sat` = MT cách đúng một tuần (chỉ báo, không chặn).
 */
export function chonThemMt(p: Principal, studentId: number) {
  requireSuaLichTest(p, { classId: lopDangHocCua(studentId), studentId }, PLAN_MSG);
  const cycle = currentCycle(studentId);
  if (!cycle || cycle.status !== 'active') throw badRequest('Học viên chưa có lộ trình đang chạy.');
  const them = soMtThemCua(cycle), ke = nextAttemptNo(cycle.id), nay = mondayOf(demoToday());
  const lich = db().prepare(
    `SELECT DISTINCT a.attempt_no AS so, a.kind, a.cycle_id AS lt, rp.week_start AS tuan FROM assessment_attempts a
       JOIN attempt_skills k ON k.attempt_id = a.id AND ${TUAN_BAN_KN_SQL('k')} JOIN report_periods rp ON rp.id = k.planned_period_id
      WHERE a.student_id = ? AND ${TUAN_BAN_LUOT_SQL('a')} ORDER BY rp.week_start`).all(studentId) as { so: number; kind: string; lt: number; tuan: string }[];
  const mt = lich.filter((x) => x.kind === 'mock' && x.lt === cycle.id), sauCung = mt.at(-1)?.tuan ?? '', truoc = mt.find((x) => x.so > them && x.tuan >= nay)?.tuan ?? '9999';
  const tuan: string[] = [];
  for (let w = nay, i = 0; i < 80 && tuan.filter((x) => x > sauCung).length < TUAN_HOP_THEM; i += 1, w = addDays(w, 7)) if (!lich.some((x) => x.tuan === w)) tuan.push(w);
  const ky = ensurePeriods(tuan);
  const chon = (so: number, ds: string[]) => ({ so, tuan: ds.slice(0, TUAN_HOP_THEM).map((w) => ({
    periodId: ky.get(w)!.id, weekStart: w, sat: [...new Set(lich.filter((x) => x.tuan === addDays(w, 7) || x.tuan === addDays(w, -7)).map((x) => `MT${x.so}`))],
  })) });
  return { ke: chon(ke, tuan.filter((w) => w > sauCung)), them: chon(them, tuan.filter((w) => w < truoc)) };
}

/** Lớp đang học của em (để kiểm quyền khi chưa có đợt nào). */
function lopDangHocCua(studentId: number): number | null {
  const r = db()
    .prepare(`SELECT class_id FROM enrollments WHERE student_id = ? AND status = 'active' ORDER BY id DESC LIMIT 1`)
    .get(studentId) as any;
  return r?.class_id ?? null;
}

export function xepMoi(p: Principal, i: {
  studentId: number; attemptNo?: number; tuan: Partial<Record<KyNangKH, number>>; bo?: KyNangKH[];
  lyDoBo?: string | null; force?: boolean;
  /** Đợt 44: xếp MT thêm (MT4.1), số do máy chọn. */ them?: boolean;
}) {
  const conn = db();
  docTruocGhi([() => choSuaLichTest(p, { classId: lopDangHocCua(i.studentId), studentId: i.studentId }), () => { const c = currentCycle(i.studentId); if (c) nextAttemptNo(c.id); },
    () => docTuan(KY_NANG_KE_HOACH.flatMap((k) => i.tuan[k] ?? [])), () => demoToday()]);
  requireSuaLichTest(p, { classId: lopDangHocCua(i.studentId), studentId: i.studentId }, PLAN_MSG);
  dongYThuTuQt(p, i.force);
  const bo = (i.bo ?? []).map(chonKyNang);
  const tuan = tuanDayDu(i.tuan, bo);
  /* CÙNG CÁCH CHỌN LỘ TRÌNH VỚI `createAttempt` (ưu tiên `active`, không có thì lộ trình gần nhất). */
  const cycle = currentCycle(i.studentId);
  if (!cycle) throw badRequest('Học viên chưa có lộ trình đang chạy.');
  const them = i.them === true, attemptNo = them ? soMtThemCua(cycle) : i.attemptNo ?? nextAttemptNo(cycle.id);   // T36: cùng luật đánh số với `createAttempt` (chốt ở đó)
  const dungTuan = KY_NANG_KE_HOACH.filter((k) => tuan[k] !== null);
  if (!dungTuan.length) throw badRequest('Cần ít nhất một kỹ năng trong đợt.');
  const periods = docTuan(dungTuan.map((k) => tuan[k]!));
  /* T1/T4 (PR-MTa): Quản lý xếp được tuần đã qua (kể cả trộn qua / tới), không chặn theo ngày em vào web. Cờ MT cũ tính sau khi đặt
   * đủ tuần, theo tuần MUỘN NHẤT (`tinhLaiMtCu`). `require_` PLAN_WEEK ở trên nên `kiemTuanXep` không bao giờ chặn ở đây. */

  const homNay = demoToday(), thuHai = dungTuan.map((k) => String(periods.get(tuan[k]!).week_start));
  const loai = attemptNo === 0 ? 'mt0' : them ? 'mtp' : 'mock';
  docKhiMo([() => kiemTuanMoi(cycle.id, attemptNo, thuHai, loai),
    ...docChoTaoLuot(p, { studentId: i.studentId, cycleId: cycle.id, attemptNo, periodId: tuan[dungTuan[thuHai.indexOf([...thuHai].sort()[0])]]! })]);
  return tx(() => {
    const mt0 = attemptNo === 0;   // N340: MT0 xếp tay có luật tuần riêng, kiểm sau khi đặt đủ tuần (`kiemTuanMt0Cho`)
    const kiem = kiemTuanMoi(cycle.id, attemptNo, dungTuan.map((k) => periods.get(tuan[k]!).week_start), loai);   // LUAT-NX-MT: MT ↔ MT không chặn thứ tự
    if (kiem.blockers.length) throw badRequest(kiem.blockers.join(' '));   // N130: gồm cả MT0
    if (!mt0 && kiem.warnings.length && !i.force) throw badRequest(`${kiem.warnings.join(' ')} ${CAU_XAC_NHAN}`);

    const som = dungTuan.map((k) => periods.get(tuan[k]!)).sort((x, y) => x.week_start.localeCompare(y.week_start))[0];
    const created = createAttempt(p, { studentId: i.studentId, cycleId: cycle.id, attemptNo, periodId: som.id, them }) as any;
    conn.prepare(`UPDATE assessment_attempts SET plan_source = 'manual' WHERE id = ?`).run(created.id);
    for (const k of dungTuan) {
      if (tuan[k] !== som.id) setSkillWeek(p, created.id, k, tuan[k]!, { force: true, khiTao: true });
    }
    for (const k of bo) setSkillSkip(p, created.id, k, true, i.lyDoBo ?? undefined, { khiTao: true });
    tinhLaiMtCu(created.id, demoToday());
    if (mt0) {
      conn.prepare(`UPDATE attempt_skills SET plan_source = 'manual' WHERE attempt_id = ?`).run(created.id);
      const ws = dungTuan.map((k) => String(periods.get(tuan[k]!).week_start)).sort();
      const cau = i.force ? null : kiemTuanMt0Cho(created.id, ws[0], ws.at(-1)!);
      if (cau) throw badRequest(`${cau} ${CAU_XAC_NHAN}`);   // cuộn lại cả lượt vừa tạo
    }
    docTruocGhi([() => docDot(created.id), ...docChoSoSauLich(created, KY_NANG_KE_HOACH, homNay)]);
    return conn.prepare('SELECT * FROM assessment_attempts WHERE id = ?').get(created.id);
  });
}

// ---------------------------------------------------------------- lớp thường: lưới theo học viên × kỹ năng

/** `nhanHv` (N564): tên bài theo số của HV, chỉ khi khác lượt của lớp. */
export type DotThuong = { attemptId: number | null; nhanHv?: string; kn: Partial<Record<KyNangKH, OKyNang>> };
/** Khoá cột của một bài lớp thường: `progress` / `final`; OV-6b2: Checkpoint n → `cp{n}`, n = lượt của lớp (N564). */
const cotCua = (a: { kind: string; attempt_no: number; luot_lop?: number | null }) => (a.kind === 'checkpoint' ? `cp${luotLop(a)}` : a.kind);

function docLopThuong(classId: number) {
  const cls = db().prepare('SELECT * FROM classes WHERE id = ?').get(classId) as any;
  if (!cls) throw notFound('Không tìm thấy lớp');
  const prog = programmeOfClass(classId);
  if (!prog || prog.scoringMode !== 'ratio') throw badRequest('Lớp này là Fast Track.');
  return { cls, prog };
}

export function luoiThuong(p: Principal, classId: number, today: string = demoToday()) {
  const conn = db();
  requireXem(p, classId);
  const { cls, prog } = docLopThuong(classId);
  const progress = classProgress(classId);
  const bo = boMonThuong(prog);
  /* K4-16, PF6: cột theo MỐC của chương trình — Pre FOU chỉ Cuối khoá. */
  const kinds: string[] = prog.checkpoints.map((c) => c.kind).filter((k) => k === 'progress' || k === 'final');
  /* Đợt 50b: lớp có bài tự đặt — cột theo bản chụp của lớp, thứ tự tuần. */
  const baiLop = docBaiTest(cls.bai_test).bai.filter((b) => !b.bo);
  if (baiLop.length) kinds.splice(0, kinds.length, ...baiLop.map((b) => (b.k === 'checkpoint' ? `cp${b.so}` : b.k)));

  const khongTest = progress.mocLap === 0;
  /* Đợt 50a: lớp không có Test — số bài Test lớn nhất của lớp và của HV trong lớp (kể cả bài đã huỷ, bài ở lớp cũ), đọc kèm câu HV. */
  const testCuoi = khongTest ? `, (SELECT MAX(x.attempt_no) FROM assessment_attempts x WHERE x.kind = 'checkpoint'
            AND x.attempt_no <= ${SO_BAI_GOC} AND (x.class_id = e.class_id OR x.student_id IN (SELECT y.student_id FROM enrollments y WHERE y.class_id = e.class_id AND y.status = 'active'))) AS test_cuoi` : '';
  const students = conn
    .prepare(
      `SELECT s.id, s.full_name, s.dob, s.student_code${testCuoi}
         FROM students s JOIN enrollments e ON e.student_id = s.id AND e.status = 'active'
        WHERE e.class_id = ? AND ${HV_DANG_HOC_SQL('s')}
        ORDER BY s.full_name`,
    )
    .all(classId) as any[];
  const attempts = conn
    .prepare(
      `SELECT a.* FROM assessment_attempts a
         JOIN enrollments e ON e.student_id = a.student_id AND e.status = 'active' AND e.class_id = a.class_id
         JOIN students s ON s.id = a.student_id AND ${LUOT_HIEN_TAI_SQL('a', 's')}   -- lỗi chủ SP 28/10: chỉ lượt hiện tại
        WHERE a.class_id = ? AND a.kind IN ('progress', 'final', 'checkpoint') AND a.status != 'cancelled'
        ORDER BY a.attempt_no DESC`,
    )
    .all(classId) as any[];
  /* PR-MT0 (mockup ④), N340: MT0 của HV đang học lớp (kể cả đã huỷ) — cột sau Final. Không đổi đếm "chưa có lịch" (chỉ Giữa/Cuối khoá). */
  const mt0s = conn.prepare(
    `SELECT a.* FROM assessment_attempts a
       JOIN enrollments e ON e.student_id = a.student_id AND e.status = 'active' AND e.class_id = a.class_id
       JOIN students s ON s.id = a.student_id AND ${LUOT_HIEN_TAI_SQL('a', 's')}
      WHERE a.class_id = ? AND a.kind = 'mt0'`,
  ).all(classId) as any[];
  const attemptIds = [...attempts, ...mt0s].map((a) => a.id);
  const skillRows = loadSkillRows(attemptIds);
  const bundle = loadBundle(attemptIds);

  /* Tuần gốc của các dấu "-" đã dời (Q14) — một câu cho cả lớp. */
  const tuanDau = new Map<number, string>();
  const idsDau = [...new Set([...bundle.scores.values()].flat().map((s: any) => s.no_show_period_id).filter(Boolean))] as number[];
  if (idsDau.length) {
    for (const r of conn.prepare(`SELECT id, week_start FROM report_periods WHERE id IN (${phOf(idsDau.length)})`).all(...idsDau) as any[]) {
      tuanDau.set(r.id, r.week_start);
    }
  }

  /* Đợt 50b-2: bài không còn trong lịch lớp (đổi chương trình, chương trình bỏ bài) mà HV còn lượt → vẫn có cột để Head xem, dời, xoá. */
  const cotBo = docBaiTest(cls.bai_test).bai.filter((b) => b.bo && attempts.some((a) => a.kind === b.k && (b.k !== 'checkpoint' || a.attempt_no === b.so)))
    .map((b) => (b.k === 'checkpoint' ? `cp${b.so}` : b.k)).filter((k) => !kinds.includes(k));
  const laCotBo = (a: any) => cotBo.includes(cotCua(a));
  const dotCua = (a: any): DotThuong => {
    const scores = bundle.scores.get(a.id) ?? [];
    const kn: Partial<Record<KyNangKH, OKyNang>> = {};
    for (const r of (skillRows.get(a.id) ?? []) as any[]) {
      if (!(bo as readonly string[]).includes(r.skill) && !laCotBo(a)) continue;
      const sc = scores.find((s: any) => s.skill === r.skill);
      const daDoi = !!sc?.no_show_period_id && sc.no_show_period_id !== r.planned_period_id;
      kn[r.skill as KyNangKH] = oKyNangCua('thuong', a, r, scores, daDoi, daDoi ? tuanDau.get(sc.no_show_period_id as number) ?? null : null,
        { choDuyet: false, lichSu: false, homNay: today, chiTre: true, ghiVang: ghiVangCua(p, a) });
    }
    return { attemptId: a.id, ...((nhanHv) => (nhanHv ? { nhanHv } : {}))(nhanHvKhacLop(classId, a)), kn };
  };

  const theoEm = new Map<string, any>();
  for (const a of attempts) { const key = `${a.student_id}:${cotCua(a)}`; if (!theoEm.has(key)) theoEm.set(key, a); }
  /* OV-6b2: lớp liên tục — mỗi Checkpoint đã có của lớp một cột (số chung cả lớp); không Progress / Final. */
  const homNay = demoToday();
  const lienTuc = progress.mocLap != null;
  /* N557: thêm cột Checkpoint KẾ (`checkpointKe`, cùng hàm với tự xếp) để Head xếp tay bằng ô "Xếp {tuần}"; cột đã có đề xuất đúng tuần của lượt. */
  const luotCp = progress.mocLap ? luotCheckpointLop([classId]).get(classId) ?? [] : [];
  const cpKe = progress.mocLap ? checkpointKe({ mocLap: progress.mocLap, khaiGiang: progress.startWeekStart, luot: luotCp, homNay }) : null;
  const tuanCp = (n: number) => (n === cpKe?.no ? cpKe.tuan : luotCp.find((l) => l.no === n)?.tuan ?? null);
  /* Đợt 50a: lớp không có Test → luôn có cột "Test mới" (Head tự chọn tuần, không cần tuần khai giảng); số mới lớn hơn `test_cuoi` nên không đụng khoá (lộ trình, số). */
  const cpTay = lienTuc;
  const nKe = cpKe?.no ?? 1 + Math.max(SO_TEST_GOC, students[0]?.test_cuoi ?? 0);
  const soCp = lienTuc
    ? [...new Set([...attempts.filter((a) => a.kind === 'checkpoint' && !laCotBo(a)).map((a) => luotLop(a)), ...(cpTay ? [nKe] : [])])].sort((x, y) => x - y) : [];
  /* Đợt 50a: tuần của cột "Test" = tuần nhiều ô nhất của bài đó; cột xếp theo tuần, "Test mới" cuối. */
  const tuanTest = new Map<number, string | null>();
  if (khongTest) {
    for (const n of soCp) {
      const dem = new Map<string, number>();
      for (const a of attempts) if (a.kind === 'checkpoint' && a.attempt_no === n) for (const r of (skillRows.get(a.id) ?? []) as any[]) if (r.week_start && r.required) dem.set(r.week_start, (dem.get(r.week_start) ?? 0) + 1);
      tuanTest.set(n, [...dem].sort((x, y) => y[1] - x[1] || x[0].localeCompare(y[0]))[0]?.[0] ?? null);
    }
    const khoa = (n: number) => (n === nKe ? '9' : tuanTest.get(n) ?? '8');
    soCp.sort((x, y) => khoa(x).localeCompare(khoa(y)) || x - y);
  }
  if (lienTuc) kinds.splice(0, kinds.length, ...soCp.map((n) => `cp${n}`));
  const ttMt0 = mt0TheoHocVien(mt0s.map((a) => a.student_id as number));
  const knMt0 = (a: any) => Object.fromEntries(((skillRows.get(a.id) ?? []) as any[]).map((r) => [r.skill, oKyNangCua('ft', a, r, bundle.scores.get(a.id) ?? [], (r.absence_move_count ?? 0) > 0, null,
    { choDuyet: false, lichSu: false, homNay, attemptOverride: a.deadline_override ?? null, mt0: true, ghiVang: ghiVangCua(p, a) })])) as DotFT['kn'];
  const mt0Cua = new Map(mt0s.map((a) => [a.student_id as number, dotMt0(a, () => dotCuaLuot(a, knMt0(a), bundle, skillRows), ttMt0.get(a.student_id)?.trangThai === 'khong_dung')]));
  /* Đợt 26 (N410): lọc "Vắng tuần này" — cùng luật `laVangTuanThuong` với số "Vắng · n HV" của hàng lớp (`danhSachLop`), trên điểm đã nạp (0 câu). */
  const chiMt0 = chiMt0Lop(p, classId);
  const hvVang = new Set<number>(chiMt0 ? [] : attempts.filter((a) => (bundle.scores.get(a.id) ?? []).some((sc: any) => laVangTuanThuong({
    cu: !!sc.no_show_cu, tuanDau: tuanDau.get(sc.no_show_period_id) ?? null,
    tuanMon: ((skillRows.get(a.id) ?? []) as any[]).find((r) => r.skill === sc.skill)?.week_start ?? null,
  }, mondayOf(today)))).map((a) => a.student_id as number));
  const cotMt0 = coMt0(progress.programmeCode, 'fast_track') ? { deXuat: tuanMt0({ tuanFinalLop: progress.finalWeekStart, tuanFinalCuoi: null }), tuanFinalLop: progress.finalWeekStart } : null;
  const hang = students.map((s) => {
    const dot: Record<string, DotThuong> = {};
    for (const kind of [...kinds, ...cotBo]) {
      const a = theoEm.get(`${s.id}:${kind}`);
      dot[kind] = a ? dotCua(a) : { attemptId: null, kn: {} };
    }
    return { studentId: s.id as number, ten: s.full_name as string, dob: (s.dob ?? null) as string | null, ma: s.student_code as string, dot, mt0: mt0Cua.get(s.id) ?? null, ...(hvVang.has(s.id) ? { vangTuan: true } : {}) };
  });

  const gc = docGhiChu(classId, students.map((s) => ({ id: s.id as number, cycleId: null })), false);   // OV-15c (C21)
  const sExTheoEm = sExCuaHv(p, students.map((s) => s.id as number), today);
  /* B' 6b: GV S chỉ-MT0 — chỉ em có MT0, ô Giữa / Cuối khoá trống, không ghi chú theo đợt. */
  const hangXem = chiMt0
    ? hang.filter((h) => h.mt0?.attemptId).map((h) => ({ ...h, dot: Object.fromEntries(Object.keys(h.dot).map((k) => [k, { attemptId: null, kn: {} }])) as Record<string, DotThuong> }))
    : hang;
  const nhanKhoa = (n: number | null) => (n && progress.totalWeeks ? tuanKhoaCua(n, progress.totalWeeks) : null);
  const hvChuaCoLich = khongTest ? 0 : students.filter((s) => [...kinds, ...cotBo].every((k) => !theoEm.has(`${s.id}:${k}`))).length;
  const cw = progress.currentWeek;
  return {
    classId, classCode: cls.code as string, chiXem: chiXemLop(p, classId), ...coHopKyNang(p, { classId }), chuongTrinh: progress.programmeCode as string | null,
    /** B' 6b: người xem chỉ thấy ô MT0 (GV Speaking chấm chéo) — web vẽ "—" ở Giữa / Cuối khoá. */
    ...(chiMt0 ? { chiMt0: true } : {}),
    /** Lớp liên tục: ô Checkpoint / Test HV chưa có → nút "Xếp {tuần}" thay "—". */
    cpTay,
    /** N340: lớp có đường Lên FT (FOU, BE, ELE) → cột MT0 sau Final, `deXuat` = tuần MT0 của lớp. */
    cotMt0,
    khaiGiang: progress.startWeekStart, tongTuan: progress.totalWeeks,
    tuanHienTai: lienTuc ? (cw && cw >= 1 ? `tuần ${cw}` : null)
      : cw && progress.totalWeeks ? (cw > progress.totalWeeks ? 'sau khoá' : cw >= 1 ? tuanKhoaCua(cw, progress.totalWeeks) : null) : null,
    hvChuaCoLich,
    cot: [...(khongTest
      ? soCp.map((n) => { const w = tuanTest.get(n) ?? null; return { kind: `cp${n}`, nhan: n === nKe ? 'Test mới' : [tenCot(classId, `cp${n}`), w && tuanLich(w, homNay)].filter(Boolean).join(' · '), deXuat: w, nhanDeXuat: null as string | null }; })
      : lienTuc
      ? soCp.map((n) => ({ kind: `cp${n}`, nhan: tenCot(classId, `cp${n}`), ...kemTenCot(classId, `cp${n}`), deXuat: tuanCp(n), nhanDeXuat: ((w) => (w && w >= 1 ? `tuần ${w}` : null))(studyWeekOf(progress.startWeekStart, tuanCp(n))) }))
      : kinds.map((kind) => (kind.startsWith('cp') ? (() => {   // Đợt 50b
        const b = progress.baiThem?.find((x) => `cp${x.so}` === kind);
        return { kind, nhan: tenCot(classId, kind), ...kemTenCot(classId, kind), deXuat: b?.weekStart ?? null, nhanDeXuat: nhanKhoa(b?.tuan ?? null) };
      })() : kind === 'progress'
        ? { kind, nhan: tenCot(classId, kind), ...kemTenCot(classId, kind), deXuat: progress.progressWeekStart, nhanDeXuat: nhanKhoa(progress.progressWeek) }
        : { kind, nhan: tenCot(classId, kind), ...kemTenCot(classId, kind), deXuat: progress.finalWeekStart, nhanDeXuat: nhanKhoa(progress.finalWeek) }))),
      ...cotBo.map((kind) => ({ kind, nhan: tenCot(classId, kind), ...kemTenCot(classId, kind), deXuat: null, nhanDeXuat: null, bo: true as const }))],
    /** Bộ môn của chương trình (Pre FOU `tong_hop`) — hộp kỹ năng lặp đúng bộ này. */
    boMon: bo,
    /** SV-S-EXPERT: `sEx` = lượt S Expert của em (tách khỏi ô MT). */
    hang: hangXem.map((h) => ({ ...h, ghiChu: chiMt0 ? {} : gc.theoEm.get(h.studentId) ?? {}, sEx: sExTheoEm.get(h.studentId) ?? [] })),
    /** OV-15c (C21): ghi chú lớp dưới bảng. */
    ghiChuLop: gc.lop,
  };
}

/** Đợt 50a: lớp không có Test chỉ nhận bài "Test" (số trên 100); lớp có Test không nhận số đó. Chỉ xét lúc TẠO bài — dời bài đã có thì không. */
function kiemLoaiBai(cls: { moc_lap?: number | null; bai_test?: string | null }, kind: string): void {
  const cp = /^cp(\d+)$/.exec(kind);
  if (cp && laBaiDat('checkpoint', Number(cp[1]))) {   // Đợt 50b: chỉ bài có trong bản chụp của lớp
    if (docBaiTest(cls.bai_test).bai.some((b) => b.so === Number(cp[1]) && !b.bo)) return;
    throw badRequest('Lớp này không có bài Test đó.');
  }
  if (khongCoTest(cls) !== (!!cp && Number(cp[1]) > SO_TEST_GOC)) throw badRequest(khongCoTest(cls) ? 'Lớp không có Progress / Final Test, xếp ở cột Test mới.' : 'Lớp này không có bài Test đó.');
}

/** Xếp MỚI một bài Giữa/Cuối khoá cho MỘT em: tạo bằng `planRegularTests` rồi đặt tuần từng kỹ năng — hỏng thì cuộn lại cả. */
export function xepMoiThuong(p: Principal, i: {
  classId: number; studentId: number; kind: string; tuan: Partial<Record<KyNangKH, number>>; force?: boolean;
  /** Chỉ MT0: kỹ năng bỏ khỏi lượt, như `xepMoi`. */
  bo?: KyNangKH[]; lyDoBo?: string | null;
}) {
  const conn = db();
  requireSuaLichTest(p, { classId: i.classId }, PLAN_MSG);
  const { cls: lopXep, prog } = docLopThuong(i.classId);
  if (i.kind === 'mt0') {   // N340: MT0 xếp như một MT (4 kỹ năng), trên khoá lớp thường của HV
    if (!conn.prepare(`SELECT 1 FROM enrollments WHERE class_id = ? AND student_id = ? AND status = 'active'`).get(i.classId, i.studentId)) throw badRequest('Học viên không thuộc lớp này.');
    return xepMoi(p, { studentId: i.studentId, attemptNo: 0, tuan: i.tuan, bo: i.bo, lyDoBo: i.lyDoBo, force: i.force });
  }
  /* TAT-CHECKPOINT: QL xếp tay Checkpoint n (`taoCheckpointTay`), cả khi lớp đang tự xếp (N557). */
  const cp = /^cp([1-9]\d{0,4})$/.exec(i.kind);
  kiemLoaiBai(lopXep, i.kind);
  if (!cp && i.kind !== 'progress' && i.kind !== 'final') throw badRequest('Cần chọn Progress Test hoặc Final Test.');
  const bo = boMonThuong(prog);
  const dangHoc = conn
    .prepare(`SELECT 1 FROM enrollments WHERE class_id = ? AND student_id = ? AND status = 'active'`)
    .get(i.classId, i.studentId);
  if (!dangHoc) throw badRequest('Học viên không thuộc lớp này.');
  const tuan = tuanDayDu(i.tuan, [], bo, cauThieuMon(bo)) as Record<KyNangKH, number>;
  const periods = docTuan(bo.map((k) => tuan[k]));

  return tx(() => {
    const cycle = cycleThuong(i.studentId);
    if (cp) {
      const n = Number(cp[1]);
      if (!cycle) throw badRequest('Học viên chưa có lộ trình lớp thường.');
      const ds = luotCuaLoTrinh(cycle.id);
      const kiem = kiemTuanMoi(cycle.id, n > SO_TEST_GOC ? n : soSapXep(ds, i.classId, n, periods.get(tuan[bo[0]]).week_start), bo.map((k) => periods.get(tuan[k]).week_start), 'checkpoint');
      if (kiem.blockers.length) throw badRequest(kiem.blockers.join(' '));
      if (kiem.warnings.length && !i.force) throw badRequest(`${kiem.warnings.join(' ')} ${CAU_XAC_NHAN}`);
      const id = taoCheckpointTay(i.classId, cycle.id, i.studentId, n, periods.get(tuan[bo[0]]).week_start, p.userId, ds);
      luuDot(p, { attemptId: id, kyNang: bo.map((k) => ({ skill: k, periodId: tuan[k] })), force: true, khiTao: true });
      return { id };
    }
    if (cycle && conn.prepare('SELECT 1 FROM assessment_attempts WHERE cycle_id = ? AND kind = ?').get(cycle.id, i.kind)) {
      throw badRequest(CAU_DA_CO_BAI);
    }
    if (cycle) {
      const nextNo = ((conn.prepare(`SELECT MAX(attempt_no) m FROM assessment_attempts WHERE cycle_id = ? AND attempt_no <= ${SO_TEST_GOC}`).get(cycle.id) as any)?.m ?? 0) + 1;
      const kiem = kiemTuanMoi(cycle.id, nextNo, bo.map((k) => periods.get(tuan[k]).week_start), i.kind);
      if (kiem.blockers.length) throw badRequest(kiem.blockers.join(' '));
      if (kiem.warnings.length && !i.force) throw badRequest(`${kiem.warnings.join(' ')} ${CAU_XAC_NHAN}`);
    }
    const ket = planRegularTests(p, i.classId, { studentIds: [i.studentId], kinds: [i.kind as 'progress' | 'final'] });
    if (!ket.created) throw badRequest(CAU_DA_CO_BAI);
    const moi = conn
      .prepare(
        `SELECT a.id FROM assessment_attempts a WHERE a.student_id = ? AND a.class_id = ? AND a.kind = ?
          ORDER BY a.id DESC LIMIT 1`,
      )
      .get(i.studentId, i.classId, i.kind) as any;
    luuDot(p, { attemptId: moi.id, kyNang: bo.map((k) => ({ skill: k, periodId: tuan[k] })), force: true, khiTao: true });
    return { id: moi.id as number };
  });
}

/** Lộ trình lớp thường đang chạy của em (`route IS NULL`) — cùng cách `planRegularTests` chọn. */
function cycleThuong(studentId: number) {
  return (db()
    .prepare(`SELECT * FROM learning_cycles WHERE student_id = ? AND status = 'active' AND route IS NULL ORDER BY seq DESC LIMIT 1`)
    .get(studentId) as any) ?? null;
}

// ---------------------------------------------------------------- xếp lịch hàng loạt (R9, R9b) — theo từng kỹ năng

/** `progress` | `final`; OV-6b2: `cp{n}` = Checkpoint n. */
type KindThuong = string;

/** Lớp thường: phân loại MỘT em cho xem trước — KHÔNG ghi gì. Trả kèm `attemptId` (nếu đã có bài) để lưu. */
function xetMotEmThuong(i: {
  studentId: number; ten: string; kind: KindThuong; tuan: Partial<Record<KyNangKH, number>>; periods: Map<number, any>;
  /** Bộ phải đủ khi tạo bài mới = bộ môn chương trình. */
  bo: readonly KyNangKH[];
  /** Lớp đang xếp (Đợt 50a: loại bài lớp nhận, bài trùng số của lớp cũ). */
  lop: { id: number; moc_lap?: number | null; bai_test?: string | null };
}): { dong: DongHangLoat; attemptId: number | null } {
  const conn = db();
  const nhanDot = tenCot(i.lop.id, i.kind);
  const co = i.bo.filter((k) => i.tuan[k]);
  const loi = (cau: string, bai: BaiXemTruoc[] = []) => ({
    dong: { studentId: i.studentId, ten: i.ten, hanhDong: 'loi' as const, bai, loi: cau }, attemptId: null as number | null,
  });

  const cycle = cycleThuong(i.studentId);
  const cp = /^cp(\d+)$/.exec(i.kind), n = cp ? Number(cp[1]) : 0, cpLop = !!cp && n <= SO_TEST_GOC;   // N564: Checkpoint khớp theo lượt của lớp, bài khác theo số
  const existing = !cycle ? null : cpLop
    ? conn.prepare(`SELECT a.* FROM assessment_attempts a WHERE a.cycle_id = ? AND a.kind = 'checkpoint' AND a.attempt_no <= ${SO_TEST_GOC} AND a.class_id = ? AND ${LUOT_LOP_SQL('a')} = ? AND a.status != 'cancelled'`).get(cycle.id, i.lop.id, n) as any
    : cp ? conn.prepare(`SELECT * FROM assessment_attempts WHERE cycle_id = ? AND kind = 'checkpoint' AND attempt_no = ? AND status != 'cancelled'`).get(cycle.id, n) as any
    : conn.prepare(`SELECT * FROM assessment_attempts WHERE cycle_id = ? AND kind = ?`).get(cycle.id, i.kind) as any;

  if (existing && laBaiTest(existing.kind, existing.attempt_no) && existing.class_id !== i.lop.id) return loi(laBaiDat(existing.kind, existing.attempt_no) ? CAU_DA_CO_BAI : CAU_TRUNG_TEST);   // Đợt 50a: bài của lớp cũ, không dời từ đây
  if (!existing) {
    try { kiemLoaiBai(i.lop, i.kind); } catch (e) { return loi((e as Error).message); }
    /* Em chưa có bài: bài mới luôn tạo đủ dòng lịch (Q2) nên cần đủ bộ môn. */
    if (co.length < i.bo.length) return loi(`HV chưa có ${nhanDot} — ${cauThieuMon(i.bo).replace(/^C/, 'c')}`);
    /* N564: Checkpoint luôn có số trống cho HV (`soSapXep`); bài "Test", bài tự đặt trùng số thì chặn như `taoCheckpointTay`. */
    const ds = cp && cycle ? luotCuaLoTrinh(cycle.id) : [];
    if (cp) {
      const trung = cpLop ? null : ds.find((a) => a.attempt_no === n);
      if (!cycle) return loi('Học viên chưa có lộ trình lớp thường.');
      if (trung && (trung.kind !== 'checkpoint' || trung.status !== 'cancelled')) return loi(laBaiDat('checkpoint', n) ? CAU_DA_CO_BAI : CAU_TRUNG_TEST);
    }
    const attemptNo = cp ? (cpLop ? soSapXep(ds, i.lop.id, n, i.periods.get(i.tuan[i.bo[0]]!).week_start) : n) : cycle ? ((conn.prepare(`SELECT MAX(attempt_no) m FROM assessment_attempts WHERE cycle_id = ? AND attempt_no <= ${SO_TEST_GOC}`).get(cycle.id) as any)?.m ?? 0) + 1 : 1;
    const kiem = kiemTuanMoi(cycle?.id ?? null, attemptNo, co.map((k) => i.periods.get(i.tuan[k]!).week_start), cp ? 'checkpoint' : i.kind);
    const bai = baiMoi(co, i.tuan, i.periods, kiem);
    if (kiem.blockers.length) return loi(kiem.blockers.join(' '), bai);
    return { dong: { studentId: i.studentId, ten: i.ten, hanhDong: 'tao', bai, loi: null }, attemptId: null };
  }

  const { bai } = kiemDotNoi(existing, co.map((k) => ({ skill: k, periodId: i.tuan[k]! })), new Set(), { periods: i.periods });
  const chan = bai.filter((b) => b.ghiChu === 'chan');
  if (chan.length) return { dong: { studentId: i.studentId, ten: i.ten, hanhDong: 'loi', bai, loi: [...new Set(chan.map((b) => b.cau))].join(' ') }, attemptId: existing.id };
  const doi = bai.some((b) => b.ghiChu !== 'giu');
  return { dong: { studentId: i.studentId, ten: i.ten, hanhDong: doi ? 'doi' : 'giu', bai, loi: null }, attemptId: existing.id };
}

/** Bài của một đợt SẮP TẠO: chặn / cảnh báo theo tuần (T15 đã tính sẵn ở `kiem`). */
function baiMoi(co: readonly KyNangKH[], tuan: Partial<Record<KyNangKH, number>>, periods: Map<number, any>,
  kiem: ReturnType<typeof kiemTuanMoi>): BaiXemTruoc[] {
  return co.map((k) => {
    const w = periods.get(tuan[k]!).week_start as string;
    const c = kiem.theoTuan.get(w)!;
    return c.blockers.length ? { skill: k, tu: null, den: w, ghiChu: 'chan', cau: c.blockers.join(' ') }
      : c.warnings.length ? { skill: k, tu: null, den: w, ghiChu: 'canh-bao', cau: c.warnings.join(' ') }
        : { skill: k, tu: null, den: w, ghiChu: 'moi', cau: null };
  });
}

/** Dữ liệu FT của cả danh sách em, đọc MỘT LẦN (không mỗi em một lượt câu): lộ trình hiện tại, lượt, lịch kỹ năng, điểm, đề nghị chờ. */
export function docFtTheoLo(studentIds: number[]) {
  const conn = db();
  /* PR-DON: mọi `IN (…)` chia lô ≤ 900 tham số (Turso) — 500 em × nhiều lượt vượt trần. Lô theo em / lộ trình nên thứ tự trong từng em giữ nguyên. */
  const cycleCua = new Map<number, any>();
  theoLo(studentIds, (lo, ph) => {
    for (const c of conn
      .prepare(`SELECT * FROM learning_cycles WHERE student_id IN (${ph}) ORDER BY (status = 'active') DESC, seq DESC`)
      .all(...lo) as any[]) if (!cycleCua.has(c.student_id)) cycleCua.set(c.student_id, c);   // cùng cách chọn với `currentCycle`
  });
  const cycleIds = [...cycleCua.values()].map((c) => c.id as number);
  const luot: any[] = [];
  theoLo(cycleIds, (lo, ph) => { luot.push(...conn.prepare(`SELECT *, ${CO_VIEC_SOS} AS co_sos FROM assessment_attempts a WHERE cycle_id IN (${ph}) ORDER BY attempt_no`).all(...lo) as any[]); });
  const ids = luot.map((a) => a.id as number);
  const rows = loadSkillRows(ids);
  const diem = new Map<number, any[]>();
  theoLo(ids, (lo, ph) => {
    for (const s of conn.prepare(`SELECT * FROM assessment_scores WHERE attempt_id IN (${ph})`).all(...lo) as any[]) {
      diem.set(s.attempt_id, [...(diem.get(s.attempt_id) ?? []), s]);
    }
  });
  return { cycleCua, luot, rows, diem, choDuyet: pendingMovesFor(ids) };
}

const coDiemO = (scores: any[], skill: string) => scores.some((s) => (entrySkillsOf(skill as any) as string[]).includes(s.skill)
  && ((s.band ?? null) !== null || (s.raw_score ?? null) !== null));

/**
 * Khung FT (K4-17 · T37 · M9): máy chọn VIỆC ĐÚNG cho một em qua `viecXepMt` — tạo MT kế tiếp · dời · xếp nốt · thi lại · chặn.
 * KHÔNG ghi gì. `ep` = Quản lý bấm chip riêng cho em; `thiLai` = kỹ năng Quản lý đồng ý cho thi lại (đợt đã đủ).
 * T13b (PR-MTb): đúng đợt `chon` — không tự sang đợt khác; `'moi'` = mỗi em một "MT mới" (`dotMtMoi`). `kyChon` = kỹ năng được tick
 * (mặc định cả 4): `i.tuan` đã chỉ còn kỹ năng đó; đợt tạo mới chỉ cần đủ tuần cho kỹ năng được tick.
 */
function xetMotEmFT(i: {
  studentId: number; ten: string; chon: number | 'moi'; ep: boolean; thiLai?: KyNangKH[];
  tuan: Partial<Record<KyNangKH, number>>; periods: Map<number, any>; homNay: string;
  lo: ReturnType<typeof docFtTheoLo>; kyChon?: readonly KyNangKH[]; quanTri: boolean;
  /** N239: vai gốc Quản trị — vi phạm thứ tự MT là cảnh báo (hỏi lúc lưu), không phải lỗi dòng. */
  laQt: boolean;
  /** N340: lớp thường xếp MT0 — tuần Final của lớp. */
  tuanFinalLop?: string | null;
  /** N347: tuần vào FT của quyết định đang chờ. */
  tuanVao?: string | null;
}): { dong: DongHangLoat; attemptId: number | null; tuan?: Partial<Record<KyNangKH, number>> } {
  const dong = (x: Partial<DongHangLoat>): DongHangLoat => ({ studentId: i.studentId, ten: i.ten, hanhDong: 'loi', bai: [], loi: null, ...x });
  const cycle = i.lo.cycleCua.get(i.studentId);
  if (!cycle) return { dong: dong({ loi: 'Học viên chưa có lộ trình đang chạy.' }), attemptId: null };
  const cuaEm = i.lo.luot.filter((a) => a.cycle_id === cycle.id);
  const rowsCua = (a: any) => (i.lo.rows.get(a.id) ?? []) as any[];
  const diemCua = (a: any) => i.lo.diem.get(a.id) ?? [];
  const so: LuotSo[] = cuaEm.map((a) => ({
    attempt_no: a.attempt_no, status: a.status, coDiem: diemCua(a).some((s) => (s.band ?? null) !== null || (s.raw_score ?? null) !== null),
    daThi: rowsCua(a).some((r) => r.sit_status === 'sat'),
  }));
  const laMt0 = i.chon === 0;
  /* N340: luật tuần của MT0 (sau Final, trước MT1) — chỉ hỏi lại, cùng khung với xếp một HV (`khungTuanMt0`); tính từ lô đã nạp (0 câu). */
  const tuanFinal = cuaEm.filter((x) => x.kind === 'final' && x.status !== 'cancelled')
    .flatMap((x) => rowsCua(x).filter((r) => r.required && r.sit_status !== 'cancelled' && r.week_start).map((r) => String(r.week_start).slice(0, 10))).sort();
  const kiemMt0 = (tuanDau: string, tuanCuoi: string) => kiemTuanMt0({ tuanMoi: tuanCuoi, tuanDau, ...khungTuanMt0(i.tuanFinalLop ?? null, tuanFinal.length ? { dau: tuanFinal[0], cuoi: tuanFinal.at(-1)! } : null, i.tuanVao),
    tuanMt1: cuaEm.filter((x) => x.kind === 'mock' && x.attempt_no === 1 && x.status !== 'cancelled')
      .flatMap((x) => rowsCua(x).filter((r) => r.required && r.sit_status !== 'cancelled' && r.week_start).map((r) => String(r.week_start).slice(0, 10))).sort()[0] ?? null });
  const ds: LuotXep[] = cuaEm.filter((a) => (laMt0 ? a.kind === 'mt0' : a.kind === 'mock')).map((a) => ({
    no: a.attempt_no, huy: a.status === 'cancelled', lichSu: !!a.lich_su,
    kn: rowsCua(a).filter((r) => (KY_NANG_KE_HOACH as readonly string[]).includes(r.skill)).map((r) => ({
      skill: r.skill as KyNangKH, batBuoc: r.required === 1, coDiem: coDiemO(diemCua(a), r.skill), daThi: r.sit_status === 'sat',
      huyPhan: r.sit_status === 'cancelled', choDuyet: i.lo.choDuyet.has(`${a.id}:${r.skill}`),
      coTuan: r.planned_period_id != null,
    })),
  }));
  /* N130 (rà #2573): tuần chọn cho cả lô đã có lượt MT khác của HV → nhảy sang tuần trống kế (≤ 12) cho RIÊNG em đó, không báo lỗi.
     Tuần bận đọc từ lô đã nạp (lượt của lộ trình đang chạy — 0 câu); lưu vẫn qua `checkWeekVsNeighbours` (mọi lộ trình). */
  const tuanBan = (tru: number | null) => new Set(cuaEm.filter((x) => laLuotMt(x.kind) && x.status !== 'cancelled' && x.id !== tru)
    .flatMap((x) => rowsCua(x).filter((r) => r.required && r.sit_status !== 'cancelled' && r.week_start).map((r) => String(r.week_start).slice(0, 10))));
  const nhayTuan = (ban: Set<string>, ks: readonly KyNangKH[]) => {
    const t2: Partial<Record<KyNangKH, number>> = { ...i.tuan };
    if (laMt0) return t2;   // MT0 giữ đúng tuần đã chọn: nhảy tới là vượt qua MT1
    for (const k of ks) {
      let pr = i.periods.get(t2[k]!);
      for (let n = 0; n < 12 && pr && ban.has(String(pr.week_start).slice(0, 10)); n += 1) {
        /* Tuần kế đã có trong `periods` (dùng chung cả lô) → không đọc lại; chưa có thì tạo / đọc MỘT lần cho cả lô. */
        const w2 = addDays(String(pr.week_start).slice(0, 10), 7);
        pr = [...i.periods.values()].find((x) => String(x.week_start).slice(0, 10) === w2) ?? (() => {
          const e = ensurePeriod(w2);
          const r = db().prepare('SELECT * FROM report_periods WHERE id = ?').get(e.id) as any;
          i.periods.set(e.id, r);
          return r;
        })();
      }
      if (pr) t2[k] = pr.id;
    }
    return t2;
  };
  /* N239: tuần hoàn thành các MT khác của em — từ lô đã nạp (0 câu), cùng định nghĩa `docMtTuanXong` (muộn nhất kỹ năng bắt buộc chưa huỷ). */
  const mtKhac = (tru: number | null): MtTuanXong[] => cuaEm.filter((x) => x.kind === 'mock' && x.status !== 'cancelled' && x.id !== tru).map((x) => ({
    id: x.id, no: x.attempt_no,
    tuan: rowsCua(x).filter((r) => r.required && r.sit_status !== 'cancelled' && r.week_start).map((r) => String(r.week_start).slice(0, 10)).sort().pop() ?? null,
  }));
  const viec = viecXepMt(ds, i.chon === 'moi' ? dotMtMoi(ds, so) : i.chon, so, i.ep);
  const attemptNo = viec.no;
  if (viec.loai === 'chan') return { dong: dong({ loi: viec.cau, viec: 'chan', attemptNo }), attemptId: null };

  const co = KY_NANG_KE_HOACH.filter((k) => i.tuan[k]);
  if (viec.loai === 'tao') {
    const kyChon = i.kyChon ?? KY_NANG_KE_HOACH;
    if (kyChon.some((k) => !i.tuan[k])) {
      const cho = kyChon.length === KY_NANG_KE_HOACH.length ? 'cả 4 kỹ năng' : 'kỹ năng đã chọn';
      return { dong: dong({ loi: `HV chưa có MT${attemptNo} — cần chọn tuần cho ${cho}.`, viec: 'tao', attemptNo }), attemptId: null };
    }
    const tuanEm = nhayTuan(tuanBan(null), co);
    /* T1/T4 (PR-MTa): Quản lý xếp được tuần đã qua — `mtCu` báo trước lượt sẽ là MT cũ (tuần muộn nhất cách ≥ 2 tuần). */
    const qua = kiemTuanXep({ ketThuc: co.map((k) => i.periods.get(tuanEm[k]!).week_end), homNay: i.homNay, quanLy: true });
    const wCo = co.map((k) => String(i.periods.get(tuanEm[k]!).week_start)).sort();
    const kiem = kiemTuanMoi(cycle.id, attemptNo, wCo, laMt0 ? 'mt0' : 'mock');   // LUAT-NX-MT
    if (laMt0) {   // N340: thứ tự của MT0 theo luật riêng (chỉ hỏi); hai MT một tuần vẫn chặn (N130)
      const cau = kiemMt0(wCo[0], wCo.at(-1)!);
      for (const c of kiem.theoTuan.values()) c.warnings = cau ? [cau] : [];
    }
    const bai = baiMoi(co, tuanEm, i.periods, kiem);
    const khoa = khoaCuoiTuan({ tuan: co.map((k) => i.periods.get(tuanEm[k]!).week_start), homNay: i.homNay, quanTri: i.quanTri });
    if (khoa) return { dong: dong({ loi: khoa, bai, viec: 'tao', attemptNo }), attemptId: null };
    if (kiem.blockers.length) return { dong: dong({ loi: kiem.blockers.join(' '), bai, viec: 'tao', attemptNo }), attemptId: null };
    /* N239: MT tạo mới đứng sai thứ tự với MT đã có → báo trước tại dòng (vai thường: lỗi dòng; Quản trị: cảnh báo, lưu thì hỏi). */
    const wTao = co.map((k) => String(i.periods.get(tuanEm[k]!).week_start).slice(0, 10)).sort().pop()!;
    const vTao = viPhamThuTuMt(laMt0 ? [] : mtKhac(null), { no: attemptNo, tuan: wTao });
    if (vTao.truoc || vTao.sau.length) {
      const c = cauThuTuMt(attemptNo, vTao.truoc, vTao.sau, wTao);
      if (!i.laQt) return { dong: dong({ loi: dich(c.chan[0], c.chan[1]), bai, viec: 'tao', attemptNo }), attemptId: null };
      const cau = dich(c.hoi[0], c.hoi[1]);
      for (const b of bai) if (b.ghiChu !== 'chan') { b.ghiChu = 'canh-bao'; b.cau = cau; }
    }
    return { dong: dong({ hanhDong: 'tao', bai, viec: 'tao', attemptNo, lichSu: !laMt0 && qua.mtCu }), attemptId: null, tuan: tuanEm };
  }

  const a = cuaEm.find((x) => x.attempt_no === attemptNo && x.status !== 'cancelled')!;
  if (viec.loai === 'da-du') {
    const thi = (i.thiLai ?? []).filter((k) => viec.coDiem.includes(k));
    if (!thi.length) return { dong: dong({ hanhDong: 'giu', viec: 'da-du', attemptNo, coDiem: viec.coDiem }), attemptId: a.id };
    const thieu = thi.filter((k) => !i.tuan[k]);
    if (thieu.length) return { dong: dong({ loi: 'Chọn tuần cho kỹ năng thi lại.', viec: 'thi-lai', attemptNo, coDiem: viec.coDiem }), attemptId: a.id };
    const bai: BaiXemTruoc[] = thi.map((k) => {
      const pr = i.periods.get(i.tuan[k]!);
      const tu = rowsCua(a).find((r) => r.skill === k)?.week_start ?? null;
      const khoa = khoaCuoiTuan({ tuan: [tu, pr.week_start], homNay: i.homNay, quanTri: i.quanTri });
      return khoa ? { skill: k, tu, den: pr.week_start, ghiChu: 'chan', cau: khoa }
        : { skill: k, tu, den: pr.week_start, ghiChu: 'doi', cau: 'Thi lại — điểm cũ giữ trong Lịch sử.' };
    });
    const chan = bai.filter((b) => b.ghiChu === 'chan');
    if (chan.length) return { dong: dong({ loi: chan[0].cau, bai, viec: 'thi-lai', attemptNo, coDiem: viec.coDiem }), attemptId: a.id };
    return { dong: dong({ hanhDong: 'doi', bai, viec: 'thi-lai', attemptNo, canLyDo: false, coDiem: viec.coDiem }), attemptId: a.id };
  }

  /* `doi` → mọi kỹ năng đã chọn tuần; `xep-not` → CHỈ kỹ năng còn thiếu. */
  const ks = viec.loai === 'xep-not' ? viec.kyNang.filter((k) => i.tuan[k]) : co;
  if (!ks.length) return { dong: dong({ loi: 'Chưa chọn tuần cho kỹ năng còn thiếu.', viec: viec.loai, attemptNo }), attemptId: a.id };
  /* Rà #282: lượt không còn kỹ năng bắt buộc nào (mọi kỹ năng đã "Huỷ kỹ năng") → các kỹ năng đã chọn được đưa lại (luật 5). */
  const duaLai = new Set<KyNangKH>(rowsCua(a).some((r) => r.required && (KY_NANG_KE_HOACH as readonly string[]).includes(r.skill)) ? [] : ks);
  const tuanEm = nhayTuan(tuanBan(a.id), ks);
  const kiem = kiemDotNoi(a, ks.map((k) => ({ skill: k, periodId: tuanEm[k]! })), duaLai,
    {
      rows: rowsCua(a), scores: diemCua(a), periods: i.periods, homNay: i.homNay, theoLo: true, quanTri: i.quanTri, kiemMt0, thuTu: { ds: mtKhac(a.id), quanTri: i.laQt },
      tuanMt0: cuaEm.filter((x) => x.kind === 'mt0' && x.status !== 'cancelled')
        .flatMap((x) => rowsCua(x).filter((r) => r.required && r.sit_status !== 'cancelled' && r.week_start).map((r) => String(r.week_start))).sort().pop() ?? null,
    });
  const chan = kiem.bai.filter((b) => b.ghiChu === 'chan');
  const chung = { bai: kiem.bai, viec: viec.loai, attemptNo, canLyDo: kiem.canLyDo };
  if (chan.length) return { dong: dong({ ...chung, loi: [...new Set(chan.map((b) => b.cau))].join(' ') }), attemptId: a.id };
  return { dong: dong({ ...chung, hanhDong: kiem.bai.some((b) => b.ghiChu !== 'giu') ? 'doi' : 'giu' }), attemptId: a.id, tuan: tuanEm };
}

export function xepHangLoat(p: Principal, i: {
  /** `'moi'` (PR-MTb, T13b): mỗi em xếp "MT mới" của riêng em — chỉ Fast Track. */
  /** Lớp thường: `progress` | `final`; OV-6b2 lớp liên tục: `cp{n}` (Checkpoint n). */
  classId: number; attemptNo?: number | 'moi'; kind?: string; studentIds: number[];
  tuan: Partial<Record<KyNangKH, number>>; force?: boolean; xemTruoc?: boolean;
  /** PR-MTb (Q3, chỉ Fast Track; thiếu = cả 4): kỹ năng được tick. Đợt TẠO MỚI: kỹ năng bỏ tick bị bỏ khỏi đợt (`required = 0`); đợt đã có: không xếp kỹ năng đó. */
  kyNang?: KyNangKH[];
  /** PR-XLMT (khung FT): Quản lý bấm chip đợt riêng cho em (`ep`) · kỹ năng cho thi lại · lý do (dời bài tuần đã bắt đầu, thi lại). */
  dotTheoEm?: Record<string, number>; thiLai?: Record<string, KyNangKH[]>; lyDo?: string | null;
  /** RA-LUONG-17: khoá chống gửi lặp của MỘT lần bấm Lưu (web giữ khoá khi lỗi mạng, đổi khoá khi đã nhận phản hồi). */
  idempotencyKey?: string;
}, today: string = demoToday()): { dong: DongHangLoat[]; daLuu: number; dao?: number } {
  const conn = db();
  requireSuaLichTest(p, { classId: i.classId }, PLAN_MSG);
  if (!i.xemTruoc) dongYThuTuQt(p, i.force);
  if (i.attemptNo !== undefined && i.attemptNo !== 'moi' && !Number.isInteger(i.attemptNo)) throw badRequest('Đợt không hợp lệ.');
  if ((i.attemptNo !== undefined ? 1 : 0) + (i.kind ? 1 : 0) !== 1) throw badRequest('Cần chọn đúng một đợt để xếp.');
  const cls = conn
    .prepare(`SELECT c.id, c.moc_lap, pg.scoring_mode AS mode, c.programme_code AS ct FROM classes c LEFT JOIN programmes pg ON pg.code = c.programme_code WHERE c.id = ?`)
    .get(i.classId) as any;
  if (!cls) throw notFound('Không tìm thấy lớp');
  const laThuong = cls.mode === 'ratio';
  if (i.attemptNo !== undefined && laThuong) throw badRequest('Lớp này là lớp thường — chọn Progress Test hoặc Final Test.');
  if (i.kind && !laThuong) throw badRequest('Lớp này là Fast Track — chọn MT.');
  /* N340: MT0 của lớp thường xếp như một MT (khung FT, 4 kỹ năng); lớp FT gửi `attemptNo: 0`. */
  const mt0 = i.attemptNo === 0 || i.kind === 'mt0';
  if (i.kind === 'mt0' && !coMt0(cls.ct, 'fast_track')) throw badRequest('Lớp này không có MT0.');
  const theoBai = laThuong && !mt0;
  if (i.kind && !mt0 && i.kind !== 'progress' && i.kind !== 'final' && !/^cp[1-9]\d{0,4}$/.test(i.kind)) throw badRequest('Cần chọn Progress Test hoặc Final Test.');
  if (typeof i.attemptNo === 'number' && (!Number.isInteger(i.attemptNo) || i.attemptNo < 0)) throw badRequest('Số MT không hợp lệ.');   // RKC: không trần (N14)
  if (i.kyNang !== undefined && !theoBai && (!Array.isArray(i.kyNang) || !i.kyNang.length)) throw badRequest('Chưa chọn kỹ năng nào.');

  const tuan: Partial<Record<KyNangKH, number>> = {};
  const bo: readonly KyNangKH[] = theoBai ? boMonThuong(programmeByCode(cls.ct)) : KY_NANG_KE_HOACH;
  /* Fast Track: chỉ kỹ năng được tick; thiếu `kyNang` = cả 4. Lớp thường bỏ qua `kyNang` (lớp thường xếp đủ bộ môn). */
  const kyChon: readonly KyNangKH[] = theoBai || !i.kyNang ? bo : bo.filter((k) => i.kyNang!.includes(k));
  for (const k of kyChon) if (i.tuan?.[k]) tuan[k] = i.tuan[k];
  if (!Object.keys(tuan).length) throw badRequest('Chưa chọn kỹ năng nào.');
  if (!Array.isArray(i.studentIds) || !i.studentIds.length) throw badRequest('Chưa chọn học viên nào.');
  /* PR-Dọn (Q6, quét #14): bỏ trùng rồi mới đặt trần — mảng id trong thân yêu cầu tối đa 500 em; câu `IN` chia lô (Turso ≤ 900 tham số). */
  const idsGui = [...new Set(i.studentIds)];
  if (idsGui.length > 500) throw badRequest('Tối đa 500 học viên một lần xếp.');
  const periods = docTuan(Object.values(tuan) as number[]);

  /* Chỉ nhận HV đang học ĐÚNG lớp này — id ngoài lớp bị bỏ qua âm thầm, không trả tên (tránh lộ tên HV ngoài phạm vi). */
  const inClassIds = new Set<number>();
  theoLo(idsGui, (lo, ph) => {
    for (const r of conn.prepare(`SELECT student_id FROM enrollments WHERE class_id = ? AND status = 'active' AND student_id IN (${ph})`)
      .all(i.classId, ...lo) as any[]) inClassIds.add(r.student_id);
  });
  const studentIds = idsGui.filter((id) => inClassIds.has(id));
  if (!studentIds.length) throw badRequest('Chưa chọn học viên nào.');
  const hv = new Map<number, { ten: string }>(
    (conn.prepare(`SELECT id, full_name FROM students WHERE id IN (${phOf(studentIds.length)})`)
      .all(...studentIds) as any[]).map((s) => [s.id, { ten: s.full_name }]),
  );

  const lo = theoBai ? null : docFtTheoLo(studentIds);
  const tuanFinalLop = mt0 && laThuong ? classProgress(i.classId).finalWeekStart : null;
  /* N347: tuần vào FT Head chọn — một câu cho cả lớp, chỉ lớp luật mới. */
  const vaoFt = new Map((finalRoiMt0(tuanFinalLop) ? conn.prepare(`SELECT student_id, tuan_bat_dau FROM lenh_chuyen_lop WHERE lop_nguon_id = ? AND trang_thai = 'cho' AND huong = 'fast_track'`)
    .all(i.classId) as any[] : []).map((r) => [r.student_id as number, r.tuan_bat_dau as string]));
  const laQt = laQuanTriGoc(p);
  const boKhoa = theoBai ? false : (boKhoaCuoiTuan(p, { classId: i.classId }) || vuotKhoaCuoiTuan(p, { classId: i.classId }));   // một lần cho cả lô — không một câu đọc công tắc mỗi em
  const xet = studentIds.map((studentId) => {
    const ten = hv.get(studentId)?.ten ?? '';
    if (theoBai) return xetMotEmThuong({ studentId, ten, kind: i.kind!, tuan, periods, bo, lop: cls });
    const rieng = Number(i.dotTheoEm?.[studentId]) || 0;
    return xetMotEmFT({
      studentId, ten, chon: rieng || (mt0 ? 0 : i.attemptNo!), ep: !!rieng, thiLai: (i.thiLai?.[studentId] ?? []).map(chonKyNang),
      tuan, periods, homNay: today, lo: lo!, kyChon, quanTri: boKhoa, laQt, tuanFinalLop, tuanVao: vaoFt.get(studentId) ?? null,
    });
  });
  if (i.xemTruoc) return { dong: xet.map((x) => x.dong), daLuu: 0 };

  /*
   * RA-LUONG-17 (K30): CHỐNG GỬI LẶP như Thêm HV / Sửa cả lớp — mất phản hồi rồi bấm Lưu lại (cùng khoá, cùng nội dung) → trả kết quả lần trước, không
   * xét lại "MT mới" (đã tạo MT n thì lần hai thành MT n+1). Nội dung khác (đổi em / tuần) cùng khoá → làm như lần mới. Khoá theo người gửi + lớp.
   */
  const k = typeof i.idempotencyKey === 'string' ? i.idempotencyKey.trim().slice(0, 100) : '';
  const khoaGui = k ? `xephl:${p.userId}:${i.classId}:${k}` : null;
  const dauGui = JSON.stringify([i.attemptNo ?? null, i.kind ?? null, studentIds, tuan, i.kyNang ?? null, i.dotTheoEm ?? null, i.thiLai ?? null, !!i.force]);
  if (khoaGui) {
    const cu = conn.prepare('SELECT value FROM demo_config WHERE key = ?').get(khoaGui) as any;
    const da = cu ? JSON.parse(cu.value) : null;
    if (da && da.dau === dauGui) return da.ketQua;
  }

  /* Đợt 53: khoá cuối tuần (N15) hỏi TRƯỚC khi ghi HV nào. Hỏi giữa lô thì HV đã lưu nằm ngoài bản ghi Hoàn tác của lần gửi lại, bấm Đóng thì vẫn mất điểm. */
  if (!theoBai) chanCuoiTuan(p, { kind: 'mock', class_id: i.classId }, xet.filter((x) => x.dong.hanhDong === 'doi' || x.dong.hanhDong === 'tao')
    .flatMap((x) => x.dong.bai.filter((b) => b.ghiChu !== 'giu').flatMap((b) => [b.tu, b.den])));

  let daLuu = 0;
  let soEmDoi = 0;
  const sosLo: number[] = [];
  /* R2 C2: chụp lịch từng em của lô (`ghi_dao`) — Hoàn tác cả lô trả về y như trước (`hoanTacLich.ts`). */
  const chup = chupLichLo(p, i.classId);
  const luuLo = () => xet.map(({ dong, attemptId, ...x }) => {
    const tuanDung = (('tuan' in x && x.tuan) || tuan) as typeof tuan;   // N130: tuần riêng của em (đã nhảy khỏi tuần bận)
    if (dong.hanhDong === 'giu' || dong.hanhDong === 'loi') return dong;
    const canhBao = [...new Set(dong.bai.filter((b) => b.ghiChu === 'canh-bao').map((b) => b.cau))];
    if (canhBao.length && !i.force) return { ...dong, hanhDong: 'loi' as const, loi: `${canhBao.join(' ')} ${CAU_XAC_NHAN}` };
    const doi = dong.bai.filter((b) => b.ghiChu !== 'giu' && b.ghiChu !== 'chan');
    try {
      /* Mỗi em một `tx` riêng (`motEm`): lỗi của em này không huỷ các em khác (R9b, Q1). */
      let sos: number | null = null;
      const coSos = !!lo?.luot.find((a) => a.id === attemptId)?.co_sos;   // N541 ⑤
      const luuEm = () => {
      if (dong.hanhDong === 'tao') {
        if (theoBai) xepMoiThuong(p, { classId: i.classId, studentId: dong.studentId, kind: i.kind!, tuan, force: true });
        else xepMoi(p, { studentId: dong.studentId, attemptNo: dong.attemptNo, tuan: tuanDung, bo: bo.filter((k) => !kyChon.includes(k)), force: true });   // Q3: kỹ năng bỏ tick → bỏ khỏi đợt mới
      } else if (dong.viec === 'thi-lai') {
        const theoTuan = new Map<number, KyNangKH[]>();
        for (const b of doi) theoTuan.set(tuan[b.skill]!, [...(theoTuan.get(tuan[b.skill]!) ?? []), b.skill]);
        /* Đợt 53: Thi lại đóng Case, PA, việc SOS của HV — chụp kèm để Hoàn tác trả lại (như Xoá kỹ năng ở hộp MT). */
        sos = chupSosMotEm(p, dong.studentId, () => { for (const [periodId, skills] of theoTuan) thiLai(p, { attemptId: attemptId!, skills, periodId, lyDo: i.lyDo ?? '', force: true }); });
      } else {
        const luu = () => luuDot(p, {
          attemptId: attemptId!, force: true, reason: i.lyDo?.trim() || null, khongBaoGvcn: theoBai, khongBaoMt: true,
          /* Kỹ năng đang bỏ khỏi đợt mà vẫn có bài dời (rà #282: lượt đã huỷ hết kỹ năng) → `bo: false` = đưa lại rồi đặt tuần. */
          kyNang: doi.map((b) => ({ skill: b.skill, periodId: tuanDung[b.skill]!,
            ...(lo?.rows.get(attemptId!)?.some((r: any) => r.skill === b.skill && !r.required) ? { bo: false } : {}) })),
        });
        if (coSos) sos = chupSosMotEm(p, dong.studentId, luu); else luu();
      }
      };
      chup.motEm(dong.studentId, luuEm, dong.viec === 'thi-lai' || coSos);
      if (sos) sosLo.push(sos);
      if (dong.hanhDong === 'doi' && dong.viec !== 'thi-lai') soEmDoi += 1;   // T11 (lớp thường) · S5 L43 (MT): một chuông cả lớp
      daLuu += 1;
      return dong;
    } catch (e: any) {
      /* RKC: câu hỏi xác nhận (vd QL vượt khoá N15) KHÔNG thành lỗi dòng — đẩy lên cả request để web hỏi một lần; đồng ý thì gửi lại cả lô, dòng đã lưu
         tính lại thành "giữ". */
      if (e?.details?.canXacNhan) throw e;
      /* AN-5: `chanGiaoDichNeuSapHetGio` (db.ts) có thể từ chối một `tx` khi sắp hết giờ — lỗi đó cũng rơi vào đúng dòng
       * này, không làm hỏng cả lô. Người dùng bấm Lưu lại cho các dòng còn lỗi (R9b). */
      return { ...dong, hanhDong: 'loi' as const, loi: e?.message ?? 'Không lưu được.' };
    }
  });
  /* Gộp lượt mạng: mỗi HV chụp lịch riêng (Đợt 53c), Thi lại chụp thêm phần SOS (Đợt 53). */
  const { dong: ketQua, dao } = ghiGop(() => { const dong = luuLo(); return { dong, dao: chup.luu() }; });
  if (dao) noiSosLo(dao, sosLo);

  const nhanMt = i.attemptNo === 'moi' ? 'MT mới' : `MT${mt0 ? 0 : i.attemptNo}`;
  if (theoBai) baoGvcnDoiLichThuongLop(p, i.classId, i.kind!.replace(/^cp(\d+)$/, 'checkpoint:$1'), soEmDoi, today);   // T11: một chuông cả lớp (bài mới tạo không tính)
  else baoDoiLichMtLop(p, i.classId, nhanMt, soEmDoi, today);   // S5 L43: Head + BPXL, một chuông cả lớp
  writeAudit({
    actorUserId: p.userId, action: 'ke_hoach.hang_loat', entityType: 'class', entityId: i.classId,
    entityLabel: theoBai ? tenCot(i.classId, i.kind!) : nhanMt,
    before: null, after: { daLuu, loi: ketQua.filter((d) => d.hanhDong === 'loi').map((d) => ({ studentId: d.studentId, loi: d.loi })) },
  });
  if (khoaGui) {
    donKhoaGuiCu(conn, nowIso());
    conn.prepare('INSERT OR REPLACE INTO demo_config (key, value, updated_at) VALUES (?,?,?)')
      .run(khoaGui, JSON.stringify({ dau: dauGui, ketQua: { dong: ketQua, daLuu, ...(dao ? { dao } : {}) } }), nowIso());
  }
  return { dong: ketQua, daLuu, ...(dao ? { dao } : {}) };
}

// ---------------------------------------------------------------- N557: Checkpoint của lớp liên tục

/**
 * Bật / tắt "Tự xếp Checkpoint" của một lớp liên tục. Bật: xếp luôn lượt kế cho HV đã qua lượt gần nhất (trả `dao`); tắt: lượt đã xếp giữ nguyên.
 * `dao` (Hoàn tác lần bật): gỡ các lượt lần đó xếp rồi đặt lại công tắc, một giao dịch.
 */
export function datCpTuDong(p: Principal, i: { classId: number; bat: boolean; dao?: number | null }, homNay: string = demoToday()): { cpTuDong: boolean; daXep: number; dao?: number } {
  requireSuaLichTest(p, { classId: i.classId }, PLAN_MSG);
  const conn = db();
  const lop = conn.prepare('SELECT code, moc_lap FROM classes WHERE id = ?').get(i.classId) as any;
  if (!lop) throw notFound('Không tìm thấy lớp');
  if (!lop.moc_lap) throw badRequest('Lớp này không có Checkpoint.');
  return tx(() => {
    if (i.dao) hoanTacXep(p, i.dao);
    conn.prepare('UPDATE classes SET cp_tu_dong = ? WHERE id = ?').run(i.bat ? 1 : 0, i.classId);
    writeAudit({ actorUserId: p.userId, action: 'ke_hoach.cp_tu_dong', entityType: 'class', entityId: i.classId, entityLabel: lop.code, before: null, after: { bat: i.bat } });
    if (!i.bat || i.dao) return { cpTuDong: i.bat, daXep: 0 };
    const hv = (conn.prepare(`SELECT student_id FROM enrollments WHERE class_id = ? AND status = 'active'`).all(i.classId) as any[]).map((r) => r.student_id as number);
    const { so, dao } = xepCoHoanTac(p, { bang: 'classes', id: i.classId }, hv, () => ({ so: sinhCheckpointKeTiep([i.classId], homNay, p.userId).length }), (r) => r.so > 0);
    return { cpTuDong: true, daXep: so, ...(dao ? { dao } : {}) };
  });
}

/** "Xếp cả lớp theo đề xuất" của lớp liên tục: lớp đang có lượt sắp tới → chỉ HV chưa có vào đúng lượt đó; không thì cả lớp vào lượt kế (`checkpointKe`). Ghi bằng `xepHangLoat`. */
export function xepCaLopDeXuat(p: Principal, classId: number, today: string = demoToday()): ReturnType<typeof xepHangLoat> {
  requireSuaLichTest(p, { classId }, PLAN_MSG);
  const { prog } = docLopThuong(classId);
  const { mocLap, startWeekStart } = classProgress(classId);
  if (!mocLap) throw badRequest('Lớp này không có Checkpoint.');
  const luot = luotCheckpointLop([classId]).get(classId) ?? [];
  const toi = luot.find((l) => l.tuan && addDays(l.tuan, 6) >= today);
  const { no, tuan } = toi ? { no: toi.no, tuan: toi.tuan! } : checkpointKe({ mocLap, khaiGiang: startWeekStart, luot, homNay: today });
  const hv = (db().prepare(`SELECT s.id FROM students s JOIN enrollments e ON e.student_id = s.id AND e.class_id = ?1 AND e.status = 'active'
      WHERE ${HV_DANG_HOC_SQL('s')} AND NOT EXISTS (SELECT 1 FROM assessment_attempts a WHERE a.student_id = s.id AND a.class_id = ?1 AND a.kind = 'checkpoint' AND ${LUOT_LOP_SQL('a')} = ?2 AND a.status != 'cancelled')`)
    .all(classId, no) as any[]).map((r) => r.id as number);
  if (!hv.length) return { dong: [], daLuu: 0 };
  const ky = ensurePeriod(tuan).id;
  return xepHangLoat(p, { classId, kind: `cp${no}`, studentIds: hv, tuan: Object.fromEntries(boMonThuong(prog).map((k) => [k, ky])), force: true }, today);
}

// ---------------------------------------------------------------- OV-15c: ghi chú lịch thi (C21)

/** Một ghi chú hiện tại: chữ · ai · lúc (ISO). */
export type GhiChuLich = { noiDung: string; ai: string | null; luc: string };
const GHI_CHU_TOI_DA = 500;
const DOT_GHI_CHU = /^(mt\d{1,2}(\.[1-9])?|progress|final|cp\d{1,3})$/;

/**
 * Ghi chú HIỆN TẠI của các em một lớp (dòng mới nhất của mỗi khoá, chữ trống = đã xoá) + ghi chú lớp — MỘT câu. FT khớp theo LỘ TRÌNH đang chạy
 * của em (MT đánh số theo lộ trình — Q12), lớp thường theo lớp. Khoá đợt = `mt4` / `progress` / `final` / `cp2` (như `khoaDot` phía web).
 */
function docGhiChu(classId: number, em: readonly { id: number; cycleId: number | null }[], ft: boolean): {
  theoEm: Map<number, Record<string, GhiChuLich>>; lop: GhiChuLich | null;
} {
  const theoEm = new Map<number, Record<string, GhiChuLich>>();
  let lop: GhiChuLich | null = null;
  const lt = new Map(em.map((e) => [e.id, e.cycleId]));
  const doc = (ids: number[], ph: string) => db().prepare(
    `SELECT g.student_id, g.cycle_id, g.class_id, g.dot, g.noi_dung, g.created_at, u.full_name AS ai
       FROM ghi_chu_lich_thi g LEFT JOIN users u ON u.id = g.created_by
      WHERE ${ids.length ? `g.student_id IN (${ph}) OR ` : ''}(g.class_id = ? AND g.student_id IS NULL)
      ORDER BY g.id`).all(...ids, classId) as any[];
  for (const r of doc(em.map((e) => e.id), em.map(() => '?').join(','))) {
    const g: GhiChuLich | null = r.noi_dung ? { noiDung: r.noi_dung, ai: r.ai ?? null, luc: r.created_at } : null;
    if (r.student_id === null) { lop = g; continue; }
    if (ft ? r.cycle_id !== lt.get(r.student_id) : r.class_id !== classId) continue;
    const m = theoEm.get(r.student_id) ?? {};
    if (g) m[r.dot] = g; else delete m[r.dot];
    theoEm.set(r.student_id, m);
  }
  return { theoEm, lop };
}

/** Khoá ghi chú của một em × đợt (hoặc cả lớp) sau khi kiểm quyền, lớp, em, đợt. */
function khoaGhiChu(p: Principal, i: { classId: number; studentId?: number | null; dot?: string | null }) {
  requireSuaLichTest(p, { classId: i.classId }, PLAN_MSG);
  const conn = db();
  const lop = conn.prepare(`SELECT c.id, pg.scoring_mode AS mode FROM classes c LEFT JOIN programmes pg ON pg.code = c.programme_code WHERE c.id = ?`).get(i.classId) as any;
  if (!lop) throw notFound('Không tìm thấy lớp');
  if (!i.studentId) return { classId: i.classId, studentId: null, cycleId: null, dot: null };
  const dot = String(i.dot ?? '');
  const ft = lop.mode !== 'ratio';
  if (!DOT_GHI_CHU.test(dot) || (dot !== 'mt0' && ft !== dot.startsWith('mt'))) throw badRequest('Đợt không hợp lệ.');
  const em = conn.prepare(
    `SELECT e.student_id, (SELECT cy.id FROM learning_cycles cy WHERE cy.student_id = e.student_id AND cy.status = 'active' ORDER BY cy.id DESC LIMIT 1) AS cycle_id
       FROM enrollments e WHERE e.class_id = ? AND e.student_id = ? AND e.status = 'active'`).get(i.classId, i.studentId) as any;
  if (!em) throw badRequest('Học viên không thuộc lớp này.');
  if (ft && !em.cycle_id) throw badRequest('Học viên chưa có lộ trình đang chạy.');
  return { classId: i.classId, studentId: i.studentId, cycleId: ft ? em.cycle_id as number : null, dot };
}

const DK_KHOA = `g.student_id IS ? AND g.dot IS ? AND (CASE WHEN g.student_id IS NULL OR g.cycle_id IS NULL THEN g.class_id = ? ELSE g.cycle_id = ? END)`;

type GhiChuVao = { classId: number; studentId?: number | null; dot?: string | null; noiDung: unknown };

/** Kiểm ghi chú (quyền, lớp, em, đợt, độ dài) — TRƯỚC khi ghi bất cứ gì. */
function kiemGhiChu(p: Principal, i: GhiChuVao) {
  const k = khoaGhiChu(p, i);
  const noiDung = String(i.noiDung ?? '').trim();
  if (noiDung.length > GHI_CHU_TOI_DA) throw badRequest(`Ghi chú tối đa ${GHI_CHU_TOI_DA} ký tự.`);
  return { ...k, noiDung };
}

/** POST /ke-hoach-test/ghi-chu — lưu ghi chú (chữ trống = xoá). Mỗi lần lưu THÊM một dòng (lịch sử). CHỈ ghi chú, không đụng lịch. */
export function luuGhiChu(p: Principal, i: GhiChuVao): { ghiChu: GhiChuLich | null } {
  return ghiGhiChu(p, kiemGhiChu(p, i));
}

/**
 * OV-15h2 (ý 5): lưu lịch (`/dot`, `/xep-moi`) KÈM ghi chú lịch thi trong MỘT giao dịch — ghi chú sai thì 400 trước khi đụng lịch, lỗi giữa chừng cuộn
 * lại cả hai; web không phải gửi lịch lần hai khi ghi chú lỗi. `ghi` null = chỉ lịch.
 */
export function luuLichKemGhiChu<T>(p: Principal, ghi: GhiChuVao | null, luuLich: () => T): T {
  if (!ghi) return luuLich();
  const k = kiemGhiChu(p, ghi);
  return tx(() => ({ ...(luuLich() as object), ...ghiGhiChu(p, k) }) as T);
}

function ghiGhiChu(p: Principal, k: ReturnType<typeof kiemGhiChu>): { ghiChu: GhiChuLich | null } {
  const noiDung = k.noiDung;
  const conn = db();
  const cu = conn.prepare(`SELECT g.noi_dung FROM ghi_chu_lich_thi g WHERE ${DK_KHOA} ORDER BY g.id DESC LIMIT 1`)
    .get(k.studentId, k.dot, k.classId, k.cycleId) as any;
  const luc = nowIso();
  if ((cu?.noi_dung ?? '') !== noiDung) {
    conn.prepare(`INSERT INTO ghi_chu_lich_thi (class_id, student_id, cycle_id, dot, noi_dung, created_by, created_at) VALUES (?,?,?,?,?,?,?)`)
      .run(k.classId, k.studentId, k.cycleId, k.dot, noiDung, p.userId, luc);
  }
  return { ghiChu: noiDung ? { noiDung, ai: p.fullName, luc } : null };
}

/** GET /ke-hoach-test/ghi-chu/lich-su — mọi lần lưu của một ghi chú, mới nhất trước. */
export function lichSuGhiChu(p: Principal, i: { classId: number; studentId?: number | null; dot?: string | null }): { dong: GhiChuLich[] } {
  const k = khoaGhiChu(p, i);
  return {
    dong: (db().prepare(
      `SELECT g.noi_dung, g.created_at, u.full_name AS ai FROM ghi_chu_lich_thi g LEFT JOIN users u ON u.id = g.created_by
        WHERE ${DK_KHOA} ORDER BY g.id DESC LIMIT 50`).all(k.studentId, k.dot, k.classId, k.cycleId) as any[])
      .map((r) => ({ noiDung: r.noi_dung, ai: r.ai ?? null, luc: r.created_at })),
  };
}

// ---------------------------------------------------------------- OV-15c: tìm lớp, học viên hoặc email (C18)

/** Lớp đang hoạt động trong phạm vi Kế hoạch Test, lọc chi nhánh — một câu, kèm GVCN và số em. `xem`: cả lớp GV chỉ xem (tìm); trống = lớp xếp được (xuất). */
function lopTrongPhamVi(p: Principal, branchId: number | null, xem = false) {
  const duoc = xem ? xemDuoc(p) : (id: number) => can(p, PERMISSIONS.PLAN_WEEK, { classId: id });
  if (!xem && !can(p, PERMISSIONS.PLAN_WEEK, { anyScope: true })) throw forbidden(PLAN_MSG);
  return (db().prepare(
    `SELECT c.id, c.code, c.branch_id, pg.scoring_mode AS mode, br.name AS chi_nhanh,
            (SELECT COUNT(*) FROM enrollments e WHERE e.class_id = c.id AND e.status = 'active') AS so_hv,
            (SELECT u.full_name FROM teacher_assignments ta JOIN users u ON u.id = ta.user_id
              WHERE ta.class_id = c.id AND ta.is_core = 1 AND ta.status = 'active' ORDER BY ta.id DESC LIMIT 1) AS gvcn
       FROM classes c LEFT JOIN programmes pg ON pg.code = c.programme_code LEFT JOIN branches br ON br.id = c.branch_id
      WHERE c.status = 'active'${branchId ? ' AND c.branch_id = ?' : ''}`).all(...(branchId ? [branchId] : [])) as any[])
    .filter((r) => duoc(r.id))
    .sort((a, b) => soSanhLop({ code: a.code, branchId: a.branch_id }, { code: b.code, branchId: b.branch_id }));
}

const TIM_TOI_DA = 8;
/** GET /ke-hoach-test/tim?q= — Lớp (mã, bỏ khoảng / gạch) và Học viên đang học (tên có / không dấu, email không phân biệt hoa thường). */
export function timKeHoach(p: Principal, i: { q: string; branchId: number | null }) {
  const lop = lopTrongPhamVi(p, i.branchId, true);
  const q = i.q.trim();
  if (!q) return { lop: [], hocVien: [] };
  const qMa = chuanHoaMaLop(q);
  const theoId = new Map(lop.map((l) => [l.id as number, l]));
  const loai = (l: any) => (l.mode === 'ratio' ? 'thuong' : 'ft') as 'ft' | 'thuong';
  const thoat = (s: string) => `%${s.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
  /* shortcut: 60 em khớp đầu tiên của chi nhánh rồi mới lọc phạm vi lớp — đủ khi chọn chi nhánh (web luôn gửi); Quản trị không chọn chi nhánh mà tên quá
     phổ biến có thể thiếu em ở lớp mình xem, khi đó lọc lớp trong SQL. */
  const hv = theoId.size ? (db().prepare(
    `SELECT s.id, s.full_name, s.email, e.class_id FROM students s
       JOIN enrollments e ON e.student_id = s.id AND e.status = 'active'
       JOIN classes c ON c.id = e.class_id AND c.status = 'active'${i.branchId ? ' AND c.branch_id = ?' : ''}
      WHERE ${HV_DANG_HOC_SQL('s')} AND (s.normalized_name LIKE ? ESCAPE '\\' OR LOWER(s.email) LIKE ? ESCAPE '\\')
      ORDER BY s.normalized_name LIMIT 60`).all(...(i.branchId ? [i.branchId] : []), thoat(normalizeName(q)), thoat(q.toLowerCase())) as any[])
    .filter((r) => theoId.has(r.class_id)) : [];
  return {
    lop: lop.filter((l) => chuanHoaMaLop(l.code).includes(qMa)).slice(0, TIM_TOI_DA)
      .map((l) => ({ id: l.id as number, code: l.code as string, loai: loai(l), chiNhanh: (l.chi_nhanh ?? '') as string, soHv: l.so_hv as number, gvcn: (l.gvcn ?? null) as string | null })),
    hocVien: hv.slice(0, TIM_TOI_DA).map((r) => {
      const l = theoId.get(r.class_id)!;
      return { studentId: r.id as number, ten: r.full_name as string, email: (r.email ?? null) as string | null, classId: l.id as number, classCode: l.code as string, loai: loai(l) };
    }),
  };
}

// ---------------------------------------------------------------- OV-15c: xuất Excel Kế hoạch Test 13 cột (C17) + Xuất điểm Test

type SheetXuat = { ten: string; aoa: (string | number | null)[][] };

/** Lớp FT trong phạm vi để xuất: chi nhánh + lớp đang lọc (trống = mọi lớp FT); lớp ngoài phạm vi → 403. */
/** Lớp FT xếp lịch được trong chi nhánh (`tat`) và phần đã chọn (`lop`; không chọn = tất cả). */
function lopFtXuat(p: Principal, branchId: number | null, classIds: readonly number[]) {
  const tat = lopTrongPhamVi(p, branchId).filter((l) => l.mode !== 'ratio');
  if (classIds.some((id) => !tat.some((l) => l.id === id))) throw forbidden('Có lớp nằm ngoài phạm vi bạn được xuất.');
  return { tat, lop: classIds.length ? tat.filter((l) => classIds.includes(l.id)) : tat };
}
const tenChiNhanh = (lop: readonly any[]) => [...new Set(lop.map((l) => l.chi_nhanh).filter(Boolean))].join(', ') || 'Mọi chi nhánh';
const ngayTep = (iso: string) => `${iso.slice(8, 10)}-${iso.slice(5, 7)}-${iso.slice(0, 4)}`;

/**
 * Lớp đã qua của từng lộ trình (theo số MT tăng dần) — em học 2 lớp trong kỳ ghi "A → B".
 * OV-15i2: có `p` → chỉ lớp trong phạm vi xem của người đó (tệp xuất không in mã lớp chi nhánh khác).
 */
export function lopTheoLoTrinh(cycleIds: readonly number[], p?: Principal): Map<number, string[]> {
  const out = new Map<number, string[]>();
  const pv = p ? classScopeSql(scopeFor(p, PERMISSIONS.ATTEMPT_VIEW)) : { sql: '1=1', params: [] };
  theoLo([...new Set(cycleIds)], (lo, ph) => {
    for (const r of db().prepare(
      `SELECT a.cycle_id, c.code FROM assessment_attempts a JOIN classes c ON c.id = a.class_id
        WHERE a.cycle_id IN (${ph}) AND a.kind = 'mock' AND a.status != 'cancelled' AND ${pv.sql} ORDER BY a.attempt_no, a.id`).all(...lo, ...pv.params) as any[]) {
      out.set(r.cycle_id, [...(out.get(r.cycle_id) ?? []), r.code]);
    }
  });
  return out;
}

/** Em có kỹ năng vắng chưa dời theo lớp (K4-11, Q7; `canXepLai` — tên trong mã, không hiện ra màn — N38) — một câu. */
function emCanXepLai(classIds: readonly number[]): Map<number, Set<number>> {
  const out = new Map<number, Set<number>>();
  theoLo([...classIds], (lo, ph) => {
    for (const r of db()
      .prepare(
        /* Tìm lượt có kỹ năng vắng TRƯỚC (vài lượt), rồi mới xét lộ trình / em đang học. */
        `SELECT DISTINCT a.class_id, a.student_id FROM assessment_attempts a
           JOIN enrollments e ON e.student_id = a.student_id AND e.class_id = a.class_id AND e.status = 'active'
           JOIN students s ON s.id = a.student_id AND ${LUOT_HIEN_TAI_SQL('a', 's')}   -- lỗi chủ SP 28/10: chỉ lượt hiện tại
          WHERE a.id IN (SELECT k.attempt_id FROM assessment_attempts av JOIN attempt_skills k ON k.attempt_id = av.id
            WHERE av.class_id IN (${ph}) AND av.status = 'planned' AND av.lich_su = 0 AND av.kind = 'mock'
              AND k.required = 1 AND k.sit_status = 'absent'   -- N38 L2: huỷ vắng 2 lần = đã xong · PTA 07/11 (XEP-MT-NHAC): môn Head tự huỷ = chủ động, không nhắc
              AND NOT EXISTS (SELECT 1 FROM skill_move_requests r WHERE r.attempt_id = k.attempt_id AND r.skill = k.skill AND r.status = 'pending'))`,
      )
      .all(...lo) as any[]) (out.get(r.class_id) ?? out.set(r.class_id, new Set()).get(r.class_id)!).add(r.student_id);
  });
  return out;
}

/** POST /ke-hoach-test/xuat — tệp Kế hoạch Test 13 cột theo bộ lọc đang xem (chỉ Fast Track). `xemTruoc` không ghi nhật ký. */
export function xuatKeHoach(p: Principal, i: { branchId: number | null; classIds: number[]; xemTruoc: boolean }, luc = nowIso()) {
  const { tat, lop } = lopFtXuat(p, i.branchId, i.classIds);
  const conn = db();
  const em: any[] = [];
  theoLo(lop.map((l) => l.id as number), (lo, ph) => {
    em.push(...conn.prepare(
      `SELECT s.id, s.full_name, s.email, e.class_id,
              (SELECT cy.id FROM learning_cycles cy WHERE cy.student_id = s.id AND cy.status = 'active' ORDER BY cy.id DESC LIMIT 1) AS cycle_id
         FROM students s JOIN enrollments e ON e.student_id = s.id AND e.status = 'active'
        WHERE e.class_id IN (${ph}) AND ${HV_DANG_HOC_SQL('s')}`).all(...lo) as any[]);
  });
  const maLop = new Map(lop.map((l) => [l.id as number, l.code as string]));
  /* OV-15h2 (ý 6): em học cùng lúc hai lớp FT = MỘT hàng; mọi lớp đang học vào cột Lớp (theo thứ tự lớp). */
  const lopDangHoc = new Map<number, string[]>();
  for (const e of em) lopDangHoc.set(e.id, [...(lopDangHoc.get(e.id) ?? []), maLop.get(e.class_id)!]);
  for (const ds of lopDangHoc.values()) ds.sort((a, b) => soSanhLop({ code: a }, { code: b }));
  const gap = new Set<number>();
  em.splice(0, em.length, ...em.filter((e) => !gap.has(e.id) && !!gap.add(e.id)));
  em.sort((a, b) => soSanhLop({ code: lopDangHoc.get(a.id)![0] }, { code: lopDangHoc.get(b.id)![0] }) || soTenVi(a.full_name, b.full_name) || a.id - b.id);
  const cycleIds = em.map((e) => e.cycle_id).filter((x): x is number => !!x);
  const luot: any[] = [];
  theoLo([...new Set(cycleIds)], (lo, ph) => {
    luot.push(...conn.prepare(
      `SELECT a.id, a.cycle_id, a.attempt_no, a.status, c.code FROM assessment_attempts a LEFT JOIN classes c ON c.id = a.class_id
        WHERE a.cycle_id IN (${ph}) AND a.kind = 'mock' AND ${LUOT_CON_KE_HOACH_SQL('a')} ORDER BY a.attempt_no, a.id`).all(...lo) as any[]);   // PTA 28/10
  });
  const skill = loadSkillRows(luot.filter((a) => a.status !== 'cancelled').map((a) => a.id));
  const hv: HvKeHoach[] = em.map((e) => {
    const cua = luot.filter((a) => a.cycle_id === e.cycle_id);
    const m = new Map<number, { huy: true } | { kn: KnLich[] }>();
    for (const a of cua) {
      if (a.status === 'cancelled') { if (!m.has(a.attempt_no)) m.set(a.attempt_no, { huy: true }); continue; }
      m.set(a.attempt_no, { kn: (skill.get(a.id) ?? []).map((r: any) => ({ skill: r.skill, tuan: r.week_start ?? null, sit: r.huy_vang === 3 ? null : r.sit_status ?? null, batBuoc: r.required === 1 })) });   // N484: "chưa chấm" là đã thi, không phải huỷ
    }
    const daQua = cua.filter((a) => a.status !== 'cancelled').map((a) => a.code);
    const dang = lopDangHoc.get(e.id)!;
    return { email: e.email ?? null, ten: e.full_name, lop: [...daQua.filter((c) => !dang.includes(c)), ...dang], luot: m };
  });
  const bang = bangKeHoachXuat(hv);
  const chiNhanh = tenChiNhanh(lop);
  const boLoc = `Fast Track · ${lop.length === 1 ? lop[0].code : `${lop.length} lớp`} · ${hv.length} học viên`;
  const sheets: SheetXuat[] = [
    { ten: 'Kế hoạch Test', aoa: bang.aoa },
    { ten: 'Thông tin xuất', aoa: bangThongTinXuat({ chiNhanh, boLoc, luc: gioVn(luc), nguoi: p.fullName, ngoai: bang.ngoai }) },
  ];
  if (!i.xemTruoc) {
    writeAudit({ actorUserId: p.userId, action: 'ke_hoach.xuat_excel', entityType: 'xuat_ke_hoach', entityLabel: `${hv.length} học viên · ${boLoc}`, after: { branchId: i.branchId, classIds: i.classIds } });
  }
  return {
    sheets, tenTep: `Ke-hoach-Test_${chuTep(chiNhanh)}_${ngayTep(demoToday())}.xlsx`, dem: { hocVien: hv.length, lop: lop.length }, boLoc,
    /* G1-08: ngăn Xuất Excel › Lịch Test thu hẹp lớp ngay trong ngăn — danh sách lấy từ CÙNG câu phạm vi trên (không thêm câu). */
    ...(i.xemTruoc ? { chiNhanh, lopCo: tat.map((l) => ({ id: l.id as number, ma: l.code as string, chiNhanh: (l.chi_nhanh ?? '') as string, soHv: l.so_hv as number })) } : {}),
  };
}

