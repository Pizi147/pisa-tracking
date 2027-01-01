import { capNhatConOCho, capNhatConOChoLop } from '../fasttrack/conOCho.ts';
import { henDienMoc, mtDoiTuan, xaMoc } from '../cases/sosAuto.ts';
import { DS_JSON, THAM_SO_TOI_DA, chenNhieuDong, db, theoLo, theoLoJson, tx } from '../db.ts';
import { HV_DANG_HOC_SQL } from '../students/tamDung.ts';
import {
  khongChiaMon, khongCoTest, docBaiTest, khoaBai, tenBaiRieng, ATTEMPT_KIND_SHORT, ROUTE_KHAC, daysBetween, boMonLich, CLASS_PHASE_LABEL, CO_DIEM_SQL, MOC_KE_TIEP_SQL, PERMISSIONS, docLichMt, kiemSoMtMoi, laMtCu, lichMtGoc, lechThuTuMt, LUOT_DA_XOA_SQL, soMtCan, tuanHocCuaMt, tuanLich,
  NHAN_THIEU_EMAIL, PROGRAMME_TEMPLATES, kyHieuLop, laLienTuc, nextStepsAfter, programmeOf, studyWeekOf,
  type ClassPhase, type ProgrammeCode,
} from '../../../shared/domain/index.ts';
import { addDays, badRequest, forbidden, notFound, nowIso, loi } from '../util.ts';
import { demoToday } from '../demoConfig.ts';
import { can, duocSuaLichLop, lopDayDu, phanCongDaNap, type Principal } from '../permissions.ts';
import { notifyLo, voiNguon, writeAudit, writeAuditLo } from '../platform/audit.ts';
import { adminO, nguoiVaoLop } from '../worklist/nguoiNhan.ts';
import { boOKhongDoi } from '../platform/oVuaDoi.ts';
import { chayCoChup, daoLai, luuGhiDao, type BanGhiDao } from '../platform/ghiDao.ts';
import { dongDaoLoTrinhNhieu, ghiSoTheoDao } from '../fasttrack/doiLoTrinh.ts';
import { requireSuaLichTest } from '../platform/moSuaLichTest.ts';
import { chanLtDong } from '../fasttrack/loTrinhDong.ts';
import { mt0TheoFinal } from '../fasttrack/mt0.ts';
import { ensurePeriod, ensurePeriods, mondayOf, periodById, weekInfo } from '../platform/week.ts';
import { TUAN_BAN_KN_SQL, TUAN_BAN_LUOT_SQL, apMonChoLuotMoi, recomputeCompletionWeek, tinhLaiMtCu, tuanTheoId } from '../fasttrack/skillSchedule.ts';
import { allProgrammes, programmeByCode, taoBaiThuongMacDinh, tenBaiLop, type ProgrammeInfo } from '../normal/regular.ts';
import { coNho, goiY, nho, nhoTheoBang } from '../platform/nguCanhRequest.ts';

/**
 * TUẦN BẮT ĐẦU HỌC → LỊCH MT MẶC ĐỊNH, VÀ TIẾN ĐỘ LỚP.
 *
 * Hai câu hỏi của mục 7.6, và cả hai đều quy về một phép đếm tuần:
 *
 *   Lớp FT     em vào học tuần nào → MT1 tuần thứ 6, MT2 tuần 12, MT3 tuần 16 của em
 *   Lớp thường lớp khai giảng tuần nào → lớp đang ở tuần thứ mấy trên mấy tuần
 *
 * NGUYÊN TẮC LỚN NHẤT CỦA FILE NÀY: hệ thống chỉ ĐỀ XUẤT, không bao giờ ghi đè cái người
 * đã xếp. Owner nói rõ: "Đây là lịch mặc định; Quản lý chủ động xếp lại khi cần, và hệ
 * thống không được ghi đè cái Quản lý đã xếp." Cột `plan_source` là chỗ giữ lời hứa đó.
 */

// ==================================================================== lớp FT

/** Cấu hình tuần MT đang dùng của từng lộ trình (`routes.lich_mt`, Quản trị sửa) — nhớ trong request GET. */
const lichMtTheoRoute = () => nho('lich-mt-route', () => new Map(
  (db().prepare('SELECT code, lich_mt FROM routes').all() as any[]).map((r) => [r.code as string, docLichMt(r.lich_mt)] as const)));

/**
 * TUẦN MT CỦA MỘT LỘ TRÌNH FT (OV-6b1) — bản chụp của lớp em đang học (`classes.lich_mt`, chép lúc tạo lớp: Quản trị sửa sau không đổi
 * lịch lớp đang chạy). Bản chụp là của LỘ TRÌNH LỚP: em khác lộ trình lớp (em RF trong lớp LT), hoặc chưa ở lớp FT nào → cấu hình đang
 * dùng của lộ trình em (như luật cũ theo lộ trình). Không lộ trình (lớp thường) → rỗng.
 */
export function lichMtCua(lop: { lich_mt?: string | null; route?: string | null } | null | undefined, route: string | null | undefined): number[] {
  if (!route || route === ROUTE_KHAC) return [];   // P7 (N12): lộ trình "Khác" = 0 MT — không tạo / không nhắc xếp MT mặc định ("+ MT" ở Kế hoạch Test vẫn dùng được)
  return (lop?.route === route ? docLichMt(lop.lich_mt) : null) ?? lichMtTheoRoute().get(route) ?? lichMtGoc(route);
}

export type SuggestedMock = {
  attemptNo: number;
  studyWeek: number;
  periodId: number;
  weekStart: string;
  code: string;
  /** Đã có lượt này trong hệ thống chưa, và ai xếp nó. */
  existingAttemptId: number | null;
  existingPeriodId: number | null;
  existingSource: 'auto' | 'manual' | null;
  /** Lượt đã làm xong thì KHÔNG được xếp lại — đó là lịch sử, không phải kế hoạch. */
  locked: boolean;
  /** "Áp lịch" sẽ tạo / xếp lượt này (`xepTheoDeXuat`) — panel Lộ trình đếm nút và ghi trạng thái theo đúng cờ này. */
  apDuoc: boolean;
};

/**
 * "ÁP LỊCH" CHỈ XẾP LƯỢT CHƯA CÓ LỊCH (chủ SP 10/11): lượt `planned`, hệ thống tự xếp (`auto`), chưa có tuần, và tuần đề xuất chưa qua.
 * Lượt đã có tuần GIỮ NGUYÊN — chuyển lớp (FT → FT giữ lộ trình, kể cả đổi LT1 → LT2: lịch lớp mới khác thì đề xuất khác), người dời
 * từng kỹ năng, dời do vắng, lớp nghỉ đều để lại tuần thật khác đề xuất, và đó là quyết định, không phải lệch. Không bao giờ kéo một lượt
 * chưa làm về tuần đã qua. Lộ trình mới (chuyển tiếp lộ trình, Lộ trình mới sau thi) có lượt mới → nhánh TẠO, không qua đây. Đổi tuần
 * bắt đầu học (K2-33): chỉ khi người đổi chọn "Dời MT theo" (N351) — `doiMtTheoTuan`; đổi LT ↔ RF luôn theo mốc (`theoMoc`).
 */
function xepTheoDeXuat(had: { status: string; plan_source: string | null; planned_period_id: number | null }, weekStart: string, homNay: string): boolean {
  return had.status === 'planned' && had.plan_source === 'auto' && !had.planned_period_id && weekStart >= mondayOf(homNay);
}

/**
 * LỊCH MT ĐỀ XUẤT cho một lộ trình FT, tính từ tuần bắt đầu học — theo tuần MT của LỚP em đang học (`lichMtCua`, OV-6b1).
 *
 * Chỉ đề xuất lịch mặc định (T33: không tự tạo MT4+); `daThiToiMt` (PR-NHAP, K2-33) kéo dài tới số đó. Lớp thường (không route)
 * và lộ trình chưa khai tuần bắt đầu học → mảng RỖNG — không đoán, vì đoán sai thì cả khoá lệch và không ai biết con số ấy từ đâu ra.
 */
export function suggestedMockWeeks(cycleId: number, daThiToiMt?: number): SuggestedMock[] {
  return goiYLo([{ cycleId, daThiToiMt }]).get(cycleId)?.goiY ?? [];
}

/** Yêu cầu lịch MT cho một lộ trình trong lô. */
export type YeuCauLichMt = { cycleId: number; daThiToiMt?: number; /** N351: tuần bắt đầu GIẢ ĐỊNH (thứ Hai ISO) thay tuần đang lưu — xem trước. */ tuanBd?: string };

/**
 * `suggestedMockWeeks` cho NHIỀU lộ trình (PR-TOC) — số câu SQL không phụ thuộc số lộ trình. Lộ trình không đề xuất được (không route,
 * chưa có tuần bắt đầu) không có trong Map. Kèm dòng `learning_cycles` + lớp đang học (`lopId`) để `apLichMacDinhLo` khỏi đọc lại.
 */
function goiYLo(yc: readonly YeuCauLichMt[], /** N351: xem trước — không tạo tuần trong `report_periods` (`periodId` = 0). */ chiXem = false): Map<number, { cy: any; lopId: number | null; goiY: SuggestedMock[] }> {
  const out = new Map<number, { cy: any; lopId: number | null; goiY: SuggestedMock[] }>();
  if (!yc.length) return out;
  const conn = db();
  const cyOf = new Map<number, any>();
  theoLo([...new Set(yc.map((y) => y.cycleId))], (lo, ph) => {
    for (const r of conn.prepare(`SELECT * FROM learning_cycles WHERE id IN (${ph})`).all(...lo) as any[]) cyOf.set(r.id, r);
  });
  const co = yc.filter((y) => (y.tuanBd || cyOf.get(y.cycleId)?.start_period_id) && cyOf.get(y.cycleId)?.route);
  if (!co.length) return out;
  const startOf = new Map<number, string>();
  for (const [id, r] of tuanTheoId(co.filter((y) => !y.tuanBd).map((y) => cyOf.get(y.cycleId).start_period_id as number))) startOf.set(id, weekInfo(r.week_start).weekStart);   // TOC-DO-2511
  /* Lớp đang học (ghi danh active mới nhất) + bản chụp tuần MT của lớp đó. */
  const lopOf = new Map<number, { id: number; lich_mt: string | null; route: string | null }>();
  theoLo([...new Set(co.map((y) => cyOf.get(y.cycleId).student_id as number))], (lo, ph) => {
    for (const r of conn.prepare(`SELECT e.student_id, e.class_id, c.lich_mt, c.route FROM enrollments e JOIN classes c ON c.id = e.class_id
        WHERE e.student_id IN (${ph}) AND e.status = 'active' ORDER BY e.id DESC`).all(...lo) as any[]) {
      if (!lopOf.has(r.student_id)) lopOf.set(r.student_id, { id: r.class_id, lich_mt: r.lich_mt, route: r.route });
    }
  });

  /* Tuần học thứ 1 là chính tuần bắt đầu, nên lượt ở tuần thứ N cách đó N−1 tuần. */
  const batDau = (y: YeuCauLichMt) => y.tuanBd ?? startOf.get(cyOf.get(y.cycleId).start_period_id);
  const lich = co.filter((y) => batDau(y)).map((y) => {
    const cy = cyOf.get(y.cycleId);
    const start = batDau(y)!;
    const lich = lichMtCua(lopOf.get(cy.student_id), cy.route);
    /* N239: đủ "Số lượng MT" HV mua (`so_mt`, trống = mặc định lộ trình); MT đã thi ngoài web (`daThiToiMt`) luôn tạo. */
    const soLuot = Math.max(soMtCan(cy.so_mt, lich.length), y.daThiToiMt ?? 0);
    return { cy, luot: Array.from({ length: soLuot }, (_, i) => {
      const week = tuanHocCuaMt(lich, i + 1);
      return { no: i + 1, week, monday: addDays(start, 7 * (week - 1)) };
    }) };
  });
  const periods = chiXem ? null : ensurePeriods(lich.flatMap((l) => l.luot.map((x) => x.monday)));
  const existing = new Map<number, any[]>();
  theoLo(lich.map((l) => l.cy.id as number), (lo, ph) => {
    for (const a of conn.prepare(`SELECT a.*, ${LUOT_DA_XOA_SQL('a')} AS daXoa FROM assessment_attempts a WHERE a.cycle_id IN (${ph}) AND a.status != 'cancelled'`).all(...lo) as any[]) {
      if (!existing.has(a.cycle_id)) existing.set(a.cycle_id, []);
      existing.get(a.cycle_id)!.push(a);
    }
  });
  const homNay = demoToday();
  for (const { cy, luot } of lich) {
    out.set(cy.id, { cy, lopId: lopOf.get(cy.student_id)?.id ?? null, goiY: luot.map(({ no, week, monday }) => {
      const period = periods?.get(monday) ?? { id: 0, code: '' };
      const had = existing.get(cy.id)?.find((a) => a.attempt_no === no) ?? null;
      return {
        attemptNo: no,
        studyWeek: week,
        periodId: period.id,
        weekStart: monday,
        code: period.code,
        existingAttemptId: had?.id ?? null,
        existingPeriodId: had?.planned_period_id ?? null,
        existingSource: (had?.plan_source ?? null) as any,
        locked: !!had && had.status === 'done',
        apDuoc: !had || (!had.daXoa && xepTheoDeXuat(had, monday, homNay)),   // Đợt 71a: MT đã xoá chỉ về bằng Khôi phục
      };
    }) });
  }
  return out;
}

export type LuotMacDinh = { attemptId: number; attemptNo: number; weekStart: string; lichSu: boolean };
export type KetQuaLichMacDinh = { created: LuotMacDinh[]; moved: { attemptNo: number; weekStart: string; /** Tuần trước khi dời (null = chưa có tuần). */ tuanCu: string | null }[]; kept: number;
  /** Đợt 71a (K3-L02): số MT chưa có mà KHÔNG tạo, và (N581) MT chưa có tuần mà KHÔNG xếp, vì tuần rơi từ tuần thi trở đi (N239). Không nằm trong `kept`: các lượt này chưa có lịch. */ boThi?: number[];
  /** N365: MT còn ở phía trước mà người xếp tay, tuần đề xuất đã khác — đứng yên khi "Dời MT theo". N539 ⑫: HV có MT dời thì gồm mọi MT đứng yên đang có tuần (đã thi, đã có điểm, xếp tay, đúng tuần sẵn). */ giuTay?: { attemptNo: number; tuanCu: string }[] };

/** Ngày tạo lượt theo lịch nghiệp vụ — chuyển sang `skillSchedule.ts` (PR-LM, dùng chung với `tinhLaiLichSu`). */
export { ngayTaoLuot } from '../fasttrack/skillSchedule.ts';

/**
 * LÕI LỊCH MT MẶC ĐỊNH (M1, M5, T33–T35, K2-33) — một chỗ cho "Áp lịch" của Quản lý, đổi tuần bắt đầu học (chọn "Dời MT theo", N351) và `taoMtMacDinh`.
 * KHÔNG kiểm quyền: nơi gọi đã kiểm (hoặc là luật hệ thống, Q6).
 *
 *   tạo   số còn thiếu (không có dòng nào, kể cả dòng đã huỷ — số huỷ để người tạo lại); giữ đánh số liền mạch (`kiemSoMtMoi`).
 *         `lich_su` = MT cũ: tuần thi cách tuần của `ngayTao` ≥ 2 tuần (mặc định hôm nay; T1 PR-MTa — lưu lúc tạo).
 *   xếp   (trừ khi `chiTao`) chỉ lượt CHƯA CÓ TUẦN (`xepTheoDeXuat`, chủ SP 10/11) và chưa có điểm; `theoMoc` ("Dời MT theo" tuần bắt đầu học N351, đổi LT ↔ RF):
 *         dời mọi lượt `planned` + `plan_source='auto'` CHƯA có điểm nào, mọi kỹ năng 'auto' + 'scheduled' (`giu`: bấm dời ở lưới ghi dấu người xếp ở KỸ NĂNG); rồi tính lại `lich_su` theo
 *         ngày tạo của chính lượt. Lượt người đã chốt / đã có điểm / đã xong đứng yên — đó là toàn bộ
 *         ý nghĩa của `theoMoc`: lịch đề xuất chạy theo mốc, còn cái người đã chốt thì đứng yên.
 */
export function apLichMacDinh(cycleId: number, actorUserId: number | null, o: {
  ngayTao?: string; daThiToiMt?: number; chiTao?: boolean; theoMoc?: boolean; khongVeQua?: boolean; tuTuan?: string;
} = {}): KetQuaLichMacDinh {
  return apLichMacDinhLo([{ cycleId, daThiToiMt: o.daThiToiMt }], actorUserId, o).get(cycleId) ?? { created: [], moved: [], kept: 0 };
}

/**
 * `apLichMacDinh` cho NHIỀU lộ trình (PR-TOC) — Thêm học viên, chuyển cả lớp. Cùng luật; phần TẠO ghi theo lô (một câu cho mọi lượt,
 * một câu cho mọi dòng kỹ năng, nhật ký lịch, hành trình, audit), nên số câu SQL không phụ thuộc số em. Phần DỜI (chỉ khi không
 * `chiTao` — Áp lịch / "Dời MT theo") vẫn đi từng lượt. Kết quả theo `cycleId`; lộ trình không đề xuất được
 * không có trong Map.
 *
 * Tạo sau dời không đổi kết quả: `kiemSoMtMoi` chỉ đọc số lượt, trạng thái và có điểm — thứ phần dời không chạm.
 */
export function apLichMacDinhLo(yc: readonly YeuCauLichMt[], actorUserId: number | null, o: {
  /** LO-TRINH-THEO-HV: với `theoMoc` — chỉ dời lượt còn ở tuần này trở đi, sang tuần này trở đi (lượt tuần đã qua có thể đã thi, chưa nhập điểm). */
  ngayTao?: string; chiTao?: boolean; theoMoc?: boolean; khongVeQua?: boolean;
  /** N351: chỉ tính lượt sẽ dời (`moved`) và MT bỏ vì ngày thi (`boThi`), KHÔNG ghi gì, không mở giao dịch — cùng một đường chọn lượt với lúc ghi. */ chiXem?: boolean;
  /** N254 (PTA 16/12): Học tiếp — MT TẠO mới bắt đầu từ tuần này (MT mới đầu tiên ở đây, các MT sau giữ khoảng cách của lịch lộ trình). */ tuTuan?: string;
} = {}): Map<number, KetQuaLichMacDinh> {
  const conn = db();
  const kqs = new Map<number, KetQuaLichMacDinh>();
  const goi = goiYLo(yc, o.chiXem);
  if (!goi.size) return kqs;
  const ngayTao = (o.ngayTao ?? demoToday()).slice(0, 10);
  const cycleIds = [...goi.keys()];
  const lopOf = new Map<number, number>();
  for (const g of goi.values()) if (g.lopId !== null) lopOf.set(g.cy.student_id, g.lopId);

  const chay = () => {
    const dsOf = new Map<number, any[]>(cycleIds.map((id) => [id, []]));
    const daCo = new Set<number>();
    theoLo(cycleIds, (lo, ph) => {
      for (const a of conn.prepare(
        `SELECT a.id, a.cycle_id, a.attempt_no, a.kind, a.status, a.plan_source, a.planned_period_id, a.created_at, ${CO_DIEM_SQL('a')} AS coDiem,
                (SELECT p.week_start FROM report_periods p WHERE p.id = a.planned_period_id) AS tuan_cu,   -- N239: thứ tự MT (tuần hoàn thành)
                /* N351: cả MT đứng yên khi không kỹ năng bắt buộc nào dời được, hoặc có kỹ năng đã có tuần mà người xếp tay / đang vắng / đã thi. */
                (SELECT COUNT(*) > 0 AND (SUM(k.required = 1 AND k.plan_source = 'auto' AND k.sit_status = 'scheduled') = 0
                        OR SUM(k.required = 1 AND k.sit_status != 'cancelled' AND k.planned_period_id IS NOT NULL AND NOT (k.plan_source = 'auto' AND k.sit_status = 'scheduled')) > 0)
                   FROM attempt_skills k WHERE k.attempt_id = a.id) AS giu,
                EXISTS (SELECT 1 FROM attempt_skills k WHERE k.attempt_id = a.id AND k.required = 1 AND k.plan_source = 'manual' AND k.sit_status = 'scheduled') AS knTay,
                ${LUOT_DA_XOA_SQL('a')} AS daXoa
           FROM assessment_attempts a WHERE a.cycle_id IN (${ph})`).all(...lo) as any[]) {
        dsOf.get(a.cycle_id)!.push(a); daCo.add(a.id);
      }
    });
    /* N130 (rà #2573 ③): tuần bận của mỗi HV (mọi lộ trình, bộ lọc `TUAN_BAN_*`) đọc MỘT lần cho cả lô; dời / tạo xét theo trạng thái CUỐI của cả
       lộ trình (lượt sau đã dời đi thì lượt trước dời vào tuần đó được) — không theo DB trước khi lượt sau dời. */
    const banOf = new Map<number, Map<number, Set<string>>>();
    theoLo([...new Set([...goi.values()].map((g) => g.cy.student_id as number))], (lo, ph) => {
      for (const r of conn.prepare(`SELECT a.student_id sid, a.id, pr.week_start w FROM assessment_attempts a
          JOIN attempt_skills ask ON ask.attempt_id = a.id AND ${TUAN_BAN_KN_SQL('ask')} JOIN report_periods pr ON pr.id = ask.planned_period_id
         WHERE a.student_id IN (${ph}) AND ${TUAN_BAN_LUOT_SQL('a')}`).all(...lo) as any[]) {
        const m = banOf.get(r.sid) ?? banOf.set(r.sid, new Map()).get(r.sid)!;
        (m.get(r.id) ?? m.set(r.id, new Set()).get(r.id)!).add(String(r.w).slice(0, 10));
      }
    });
    const moi: { cy: any; s: SuggestedMock; lichSu: boolean; kq: KetQuaLichMacDinh }[] = [];
    for (const [cycleId, { cy, goiY }] of goi) {
      const kq: KetQuaLichMacDinh = { created: [], moved: [], kept: 0 };
      kqs.set(cycleId, kq);
      const ds = dsOf.get(cycleId)!;
      const banGoc = banOf.get(cy.student_id) ?? new Map<number, Set<string>>();
      const cuoi = new Map<number, Set<string>>(banGoc);   // lượt → tuần sau khi áp (id âm = lượt sắp tạo)
      const ban = (w: string, tru: number) => [...cuoi].some(([id, ws]) => id !== tru && ws.has(w));
      const doi: { had: any; s: SuggestedMock }[] = [];
      const tuanCuCua = (x: any) => (x.tuan_cu ? mondayOf(String(x.tuan_cu).slice(0, 10)) : null);
      const moiCy: { s: SuggestedMock; lichSu: boolean }[] = [];
      /* Mốc chặn = tuần của ngày thi cụ thể (thi thật / dự kiến), không xét tháng thi. */
      const ngayThi = String(cy.thi_that_ngay ?? cy.exam_date ?? '');
      const tuanThi = ngayThi.length === 10 ? mondayOf(ngayThi) : null;
      const daThi = yc.find((y) => y.cycleId === cycleId)?.daThiToiMt ?? 0;
      for (const s of goiY) {
        const had = ds.find((x) => x.attempt_no === s.attemptNo);
        if (!had) {
          if (kiemSoMtMoi(ds.map((x) => ({ attempt_no: x.attempt_no, status: x.status, coDiem: !!x.coDiem })), s.attemptNo)) {
            kq.kept += 1; continue;
          }
          moiCy.push({ s, lichSu: false });
          ds.push({ id: 0, attempt_no: s.attemptNo, status: 'planned', plan_source: 'auto', planned_period_id: s.periodId, coDiem: 0 });
          continue;
        }
        if (had.daXoa) continue;
        const xep = o.theoMoc ? had.status === 'planned' && had.plan_source === 'auto' && !had.giu && tuanCuCua(had) !== s.weekStart
            && (!o.khongVeQua || (s.weekStart >= mondayOf(ngayTao) && (!had.tuan_cu || had.tuan_cu >= mondayOf(ngayTao))))
          : xepTheoDeXuat(had, s.weekStart, ngayTao);
        if (o.chiTao || had.coDiem || !xep) {
          kq.kept += 1;
          const w = tuanCuCua(had);
          if (o.chiXem && !had.coDiem && had.status === 'planned' && (had.plan_source === 'manual' || had.knTay) && w && w !== s.weekStart && w >= mondayOf(ngayTao)) (kq.giuTay ??= []).push({ attemptNo: s.attemptNo, tuanCu: w });
          continue;
        }
        /* N581 câu 23: lượt chưa có tuần mà tuần đề xuất rơi từ tuần thi trở đi → không xếp, báo cùng nhóm vướng ngày thi. */
        if (!had.tuan_cu && tuanThi && s.weekStart >= tuanThi && s.attemptNo > daThi) { (kq.boThi ??= []).push(s.attemptNo); continue; }
        doi.push({ had, s });
        cuoi.set(had.id, new Set([s.weekStart]));
      }
      /* N239: thứ tự MT ở trạng thái cuối — tuần hoàn thành mỗi MT Mock còn hiệu lực (lượt dời: tuần mới). */
      const mtCon = ds.filter((x) => x.id && x.kind === 'mock' && x.status !== 'cancelled');
      const tuanCuoi = (x: any) => doi.find((d) => d.had.id === x.id)?.s.weekStart ?? (x.tuan_cu ? String(x.tuan_cu).slice(0, 10) : null);
      const lechGoc = lechThuTuMt(mtCon.map((x) => ({ no: x.attempt_no, tuan: x.tuan_cu ? String(x.tuan_cu).slice(0, 10) : null })));
      const daoThuTu = (id: number) => {
        const me = mtCon.find((x) => x.id === id);
        if (!me || lechGoc) return false;   // lộ trình lệch sẵn (dữ liệu trước luật): máy không xét — Head chỉnh một lần (chip "Lệch thứ tự MT")
        const w = tuanCuoi(me)!;
        return mtCon.some((x) => x.id !== id && tuanCuoi(x) && (x.attempt_no < me.attempt_no ? tuanCuoi(x)! >= w : tuanCuoi(x)! <= w));
      };
      /* Lượt dời vào tuần còn lượt MT khác ở trạng thái cuối (N130) hay làm đảo thứ tự MT (N239) → giữ nguyên tuần cũ; lặp tới khi ổn định
         (giữ một lượt có thể làm lượt khác vướng). */
      for (let doiNua = true; doiNua;) {
        doiNua = false;
        for (let i = doi.length - 1; i >= 0; i -= 1) {
          if (!ban(doi[i].s.weekStart, doi[i].had.id) && !daoThuTu(doi[i].had.id)) continue;
          cuoi.set(doi[i].had.id, banGoc.get(doi[i].had.id) ?? new Set());
          doi.splice(i, 1); kq.kept += 1; doiNua = true;
        }
      }
      kq.moved = doi.map(({ had, s }) => ({ attemptNo: s.attemptNo, weekStart: s.weekStart, tuanCu: tuanCuCua(had) }));
      if (o.chiXem && doi.length) kq.giuTay = mtCon.filter((x) => tuanCuCua(x) && !doi.some((d) => d.had.id === x.id)).map((x) => ({ attemptNo: x.attempt_no as number, tuanCu: tuanCuCua(x)! }));
      /* N239: MT tạo mới đứng sau mọi MT số nhỏ hơn (tuần hoàn thành + 7); không tạo MT có tuần từ tuần ngày thi trở đi (trừ MT đã thi ngoài web) —
         việc "Xếp lịch MT" ghi lý do (`mocQuyChe`). Chỉ ngày thi cụ thể (thi thật / dự kiến), không xét tháng thi. */
      let truocMoi = mtCon.reduce((m, x) => (tuanCuoi(x) && tuanCuoi(x)! > m ? tuanCuoi(x)! : m), '');
      /* Lượt TẠO mới: tuần gợi ý đã bận (lượt khác của HV, mọi lộ trình) → tuần trống kế tiếp (luật N130, ≤ 12 tuần). */
      const lech = o.tuTuan && moiCy.length ? daysBetween(moiCy[0].s.weekStart, o.tuTuan) : 0;
      moiCy.forEach((m, i) => {
        let w = lech ? addDays(m.s.weekStart, lech) : m.s.weekStart;
        if (truocMoi && w <= truocMoi) w = addDays(truocMoi, 7);
        for (let k = 0; k < 12 && ban(w, -1 - i); k += 1) w = addDays(w, 7);
        if (tuanThi && w >= tuanThi && m.s.attemptNo > daThi) { (kq.boThi ??= []).push(m.s.attemptNo); return; }
        truocMoi = w;
        if (w !== m.s.weekStart && !o.chiXem) { const p = ensurePeriod(w); m.s = { ...m.s, weekStart: w, periodId: p.id, code: p.code }; }
        cuoi.set(-1 - i, new Set([w]));
        moi.push({ cy, s: m.s, lichSu: laMtCu(addDays(w, 6), ngayTao), kq });
      });
      if (o.chiXem) continue;
      for (const { had, s } of doi) {
        conn
          .prepare(`UPDATE assessment_attempts SET planned_period_id = ?1, tuan_goc_id = ?1, plan_source = 'auto', updated_at = ?2 WHERE id = ?3`)   // N204 ①: kế hoạch mới → tuần gốc theo
          .run(s.periodId, nowIso(), had.id);
        /*
         * Lịch GỢI Ý chỉ được đụng vào những kỹ năng chưa ai chốt riêng ('auto'). Kỹ năng
         * nào một người đã xếp tay thì đứng yên — đúng lời hứa "hệ thống không ghi đè cái
         * Quản lý đã xếp" (mục 10.4).
         */
        conn
          .prepare(`UPDATE attempt_skills SET planned_period_id = ?, updated_at = ?
                     WHERE attempt_id = ? AND plan_source = 'auto' AND sit_status = 'scheduled'`)
          .run(s.periodId, nowIso(), had.id);
      }
      /* N239: dời HẾT rồi mới tính lại (tuần các MT khác đã ở trạng thái cuối — không vướng thứ tự giữa chừng); `luiTheo`: máy dời, không chặn lệch sẵn. */
      for (const { had, s } of doi) {
        mtDoiTuan(had.id, s.weekStart);   // tuần đã ghi thẳng ở trên, `recomputeCompletionWeek` không thấy đổi
        henDienMoc({ hv: [cy.student_id] });
        recomputeCompletionWeek(had.id, actorUserId, undefined, { luiTheo: true });
        /* Dời theo tuần bắt đầu → tính lại cờ MT cũ so với NGÀY XẾP (T1, PR-MTa). */
        tinhLaiMtCu(had.id, ngayTao);
      }
    }

    if (o.chiXem) return kqs;
    if (moi.length) {
      const now = nowIso();
      chenNhieuDong(
        `INSERT INTO assessment_attempts (cycle_id, student_id, attempt_no, kind, class_id, planned_period_id, plan_source, status,
                                          target_at_attempt, created_by, created_at, lich_su)`,
        moi.map(({ cy, s, lichSu }) => [cy.id, cy.student_id, s.attemptNo, 'mock', lopOf.get(cy.student_id) ?? null, s.periodId,
          'auto', 'planned', cy.target_score ?? null, actorUserId, now, lichSu ? 1 : 0]));
      /* INSERT nhiều dòng không trả id → đọc lại: lượt mới là lượt của các lộ trình này chưa có trước đó (cùng giao dịch). */
      const idOf = new Map<string, number>();
      theoLo([...new Set(moi.map((m) => m.cy.id as number))], (lo, ph) => {
        for (const a of conn.prepare(`SELECT id, cycle_id, attempt_no FROM assessment_attempts WHERE cycle_id IN (${ph})`).all(...lo) as any[]) {
          if (!daCo.has(a.id)) idOf.set(`${a.cycle_id}:${a.attempt_no}`, a.id);
        }
      });
      const ids = moi.map((m) => {
        const attemptId = idOf.get(`${m.cy.id}:${m.s.attemptNo}`)!;
        m.kq.created.push({ attemptId, attemptNo: m.s.attemptNo, weekStart: m.s.weekStart, lichSu: m.lichSu });
        return attemptId;
      });
      /*
       * = `ensureSkillRows` của lượt mới: bộ môn theo chương trình lớp của lượt (`boMonLich` — FT 4 kỹ năng, lớp thường theo môn,
       * PR-MON), tuần theo lượt; kỹ năng "không mock" của mô hình cũ → không bắt buộc. Một câu cho mỗi chương trình (thường 1).
       */
      const ctOf = new Map<number, string | null>();
      theoLo([...new Set([...lopOf.values()])], (lo, ph) => {
        for (const c of conn.prepare(`SELECT id, programme_code FROM classes WHERE id IN (${ph})`).all(...lo) as any[]) ctOf.set(c.id, c.programme_code);
      });
      /* Mỗi chương trình tính bộ môn MỘT lần — `programmeByCode` đọc bảng mỗi lần gọi ngoài request GET. */
      const theoCt = new Map<string | null, { bo: readonly string[]; ids: number[] }>();
      moi.forEach((m, i) => {
        const lop = lopOf.get(m.cy.student_id);
        const ct = lop == null ? null : ctOf.get(lop) ?? null;
        if (!theoCt.has(ct)) theoCt.set(ct, { bo: boMonLich(ct, programmeByCode(ct)?.skills), ids: [] });
        theoCt.get(ct)!.ids.push(ids[i]);
      });
      for (const { bo, ids: dsId } of theoCt.values()) {
        const mon = bo.map((_, i) => `SELECT ? AS skill, ${i} AS thu`).join(' UNION ALL ');
        theoLo(dsId, (lo, ph) => {
          conn.prepare(
            `INSERT INTO attempt_skills (attempt_id, skill, required, planned_period_id, plan_source, sit_status, created_at)
             SELECT a.id, k.skill,
                    CASE WHEN EXISTS (SELECT 1 FROM attempt_skill_skips x WHERE x.attempt_id = a.id AND x.skill = k.skill) THEN 0 ELSE 1 END,
                    a.planned_period_id, 'auto', 'scheduled', ?
               FROM assessment_attempts a CROSS JOIN (${mon}) k
              WHERE a.id IN (${ph}) ORDER BY a.id, k.thu`).run(now, ...bo, ...lo);   // thứ tự `?` trong câu: now, tên môn, lô
        }, THAM_SO_TOI_DA - bo.length - 1);   // tham số cố định: tên môn + `now`
      }
      apMonChoLuotMoi(ids);   // P8: lượt mới theo môn đăng ký của lộ trình
      capNhatConOCho(ids);   // TD7b: lượt mới + dòng lịch vừa chèn bằng SQL lô
      henDienMoc({ luot: ids });   // mốc PA quy chế theo lượt mới (nhật ký lịch ghi lô, không qua `logSchedule`)
      chenNhieuDong(
        'INSERT INTO attempt_schedule_history (attempt_id, action, field, old_value, new_value, reason, actor_user_id, created_at)',
        moi.map((m, i) => [ids[i], 'created', 'planned_period', null, m.s.code, 'Lịch MT mặc định', actorUserId, now]));
    }

    /* Một dòng hành trình cho cả lộ trình, không một dòng mỗi lượt. */
    chenNhieuDong(
      'INSERT INTO journey_events (student_id, cycle_id, event_type, event_date, title, detail, ref_table, ref_id, created_by, created_at)',
      [...kqs].filter(([, kq]) => kq.created.length).map(([cycleId, kq]) => [goi.get(cycleId)!.cy.student_id, cycleId, 'mock_scheduled', ngayTao,
        `Lịch MT mặc định · ${kq.created.map((x) => `MT${x.attemptNo} ${tuanLich(x.weekStart, ngayTao)}`).join(' · ')}`,
        kq.created.some((x) => x.lichSu) ? 'MT có tuần Test cách ≥ 2 tuần là MT cũ — nhập bù, không tính hạn' : null,
        'learning_cycles', cycleId, actorUserId, nowIso()]));
    chenNhieuDong(
      'INSERT INTO audit_logs (actor_user_id, action, entity_type, entity_id, entity_label, before_json, after_json, created_at)',
      [...kqs].filter(([, kq]) => kq.created.length || kq.moved.length).map(([cycleId, kq]) => [actorUserId, 'schedule.autoplan',
        'learning_cycle', cycleId, null, null, JSON.stringify({ created: kq.created.length, moved: kq.moved.length, kept: kq.kept, ...(kq.boThi ? { boThi: kq.boThi.length } : {}) }), nowIso()]));
    return kqs;
  };
  return o.chiXem ? chay() : tx(chay);
}

/** N351: một MT sẽ dời nếu chọn "Dời MT theo". `tuanCu` null = chưa có tuần. `giu` (N365, N539 ⑫): MT đứng yên ở `tuanCu` — hộp chỉ kể tên. */
export type MtSeDoi = { studentId: number; mt: number; tuanCu: string | null; tuan: string; giu?: true };
/** N351: xem trước "Dời MT theo" — cùng lõi, cùng cờ với `doiMtTheoTuan`, không ghi gì. Không dòng nào ngoài `giu` = không MT nào dời (web lưu luôn, không hỏi). KHÔNG kiểm quyền. */
export function mtSeDoi(ds: readonly { cycleId: number; tuanMoi: string }[]): MtSeDoi[] {
  if (!ds.length) return [];
  const sid = new Map<number, number>();
  theoLo(ds.map((d) => d.cycleId), (lo, ph) => {
    for (const r of db().prepare(`SELECT id, student_id FROM learning_cycles WHERE id IN (${ph})`).all(...lo) as any[]) sid.set(r.id, r.student_id);
  });
  return [...apLichMacDinhLo(ds.map((d) => ({ cycleId: d.cycleId, tuanBd: d.tuanMoi })), null, { theoMoc: true, khongVeQua: true, chiXem: true })]
    .flatMap(([id, kq]): MtSeDoi[] => [
      ...kq.moved.map((m) => ({ studentId: sid.get(id)!, mt: m.attemptNo, tuanCu: m.tuanCu, tuan: m.weekStart })),
      ...(kq.giuTay ?? []).map((m) => ({ studentId: sid.get(id)!, mt: m.attemptNo, tuanCu: m.tuanCu, tuan: m.tuanCu, giu: true as const })),
    ]);
}
/** N351: người đổi Tuần bắt đầu LT chọn "Dời MT theo" — dời theo tuần ĐÃ lưu, một lần cho cả lô, một dòng hành trình mỗi HV có MT dời. KHÔNG kiểm quyền; trong `tx` của nơi gọi. */
export function doiMtTheoTuan(cycleIds: readonly number[], nguoi: number): Map<number, { attemptNo: number; weekStart: string }[]> {
  const out = new Map([...apLichMacDinhLo(cycleIds.map((cycleId) => ({ cycleId })), nguoi, { theoMoc: true, khongVeQua: true })]
    .filter(([, kq]) => kq.moved.length).map(([id, kq]) => [id, kq.moved] as const));
  if (!out.size) return out;
  const homNay = demoToday();
  const sid = new Map((db().prepare('SELECT id, student_id FROM learning_cycles WHERE id IN (SELECT value FROM json_each(?))').all(JSON.stringify([...out.keys()])) as any[]).map((r) => [r.id as number, r.student_id as number]));
  chenNhieuDong(
    'INSERT INTO journey_events (student_id, cycle_id, event_type, event_date, title, detail, ref_table, ref_id, created_by, created_at)',
    [...out].map(([id, m]) => [sid.get(id)!, id, 'cycle_start', homNay, 'Dời MT theo Tuần bắt đầu LT',
      `${m.map((x) => `MT${x.attemptNo}`).join(', ')} dời sang ${m.map((x) => tuanLich(x.weekStart, homNay)).join(', ')}`, 'learning_cycles', id, nguoi, nowIso()]));
  return out;
}

/**
 * ÁP LỊCH ĐỀ XUẤT của Quản lý — kiểm quyền xếp tuần rồi gọi lõi. Trả về số lượt đã tạo và số lượt đã dời, để giao diện nói đúng
 * việc vừa xảy ra thay vì một câu "đã lưu" chung chung.
 */
export function applySuggestedMockWeeks(p: Principal, cycleId: number): { created: number; moved: number; kept: number; /** Bỏ vì tuần rơi từ tuần thi trở đi. */ boThi: number } {
  const cy = db().prepare('SELECT * FROM learning_cycles WHERE id = ?').get(cycleId) as any;
  if (!cy) throw notFound('Không tìm thấy lộ trình');
  requireSuaLichTest(p, { studentId: cy.student_id },
    'Bạn không có quyền xếp tuần MT cho học viên này.');
  chanLtDong(p, cy);   // N198
  if (!suggestedMockWeeks(cycleId).length) {
    throw badRequest('Chưa khai tuần bắt đầu học nên chưa đề xuất được lịch MT.');
  }
  const r = apLichMacDinh(cycleId, p.userId);
  return { created: r.created.length, moved: r.moved.length, kept: r.kept, boThi: r.boThi?.length ?? 0 };
}

// ==================================================================== lớp thường

export type ClassProgress = {
  /** Đợt 50b: tên riêng của Progress / Final ở lớp. */
  tenMoc?: { progress: string | null; final: string | null };
  programmeCode: string | null;
  programmeName: string | null;
  /** Tổng số tuần của chương trình. NULL với lớp FT — FT không có số tuần cố định. */
  totalWeeks: number | null;
  /** Lớp đang ở tuần học mấy. NULL khi chưa khai tuần bắt đầu. */
  currentWeek: number | null;
  startPeriodId: number | null;
  startWeekStart: string | null;
  progressWeek: number | null;
  finalWeek: number | null;
  /** Người đã xếp lại mốc, khác mốc mặc định của chương trình. */
  progressOverridden: boolean;
  finalOverridden: boolean;
  /** B5-14: tuần Progress mặc định của chương trình (gợi ý dưới ô khi đã sửa tay). */
  progressWeekMacDinh: number | null;
  /** Tuần lịch của hai mốc, để hiện "Progress Test tuần này". */
  progressWeekStart: string | null;
  finalWeekStart: string | null;
  /** Đợt 50b: bài tự đặt ngoài Progress / Final, theo tuần học; chỉ có khi chương trình đặt. */
  baiThem?: { so: number; ten: string; tuan: number; weekStart: string | null }[];
  /** 'progress' | 'final' khi CHÍNH TUẦN NÀY là tuần kiểm tra. */
  checkpointThisWeek: 'progress' | 'final' | null;
  /** Chặng của lớp — thứ quyết định lớp có nổi lên màn hình hay không. */
  phase: ClassPhase;
  phaseLabel: string;
  /** Còn mấy tuần nữa hết chương trình. Âm nghĩa là đã quá. */
  weeksLeft: number | null;
  /**
   * LỚP ĐÃ HẾT CHƯƠNG TRÌNH → mọi học viên còn đang học PHẢI được xếp lớp tiếp theo.
   * Hai đường: lên bậc Normal kế tiếp, hoặc lên FT.
   */
  needsPlacement: boolean;
  placementOptions: { code: ProgrammeCode; name: string }[];
  /** Số học viên còn đang học ở lớp này — chính là số em cần xếp lớp khi lớp đã xong. */
  activeStudents: number;
  /**
   * Số em THẬT SỰ cần xếp lớp tiếp ngay (PR-LT, Q9) — `activeStudents` trừ em đã ghi
   * `huong='chua_quyet'` (PR-K26, trước là `xep_sau`) với `ngay_xem_lai` còn ở tương lai. Badge/việc đỏ Hết khoá dùng số này.
   */
  canXepLop: number;
  /** Một dòng đọc được ngay, ví dụ "BE · tuần 5/10 · Progress Test tuần này". */
  label: string | null;
  /** K2-23: chương trình CÓ mốc Giữa khoá — Pre FOU chỉ Cuối khoá nên ô Giữa khoá ở panel Lịch kiểm tra ẩn. */
  coGiuaKhoa: boolean;
  /** OV-6b1: tuần học của từng MT (bản chụp của lớp FT); lớp thường rỗng. */
  lichMt: number[];
  /** OV-6b2: lớp liên tục — Checkpoint mỗi n tuần (bản chụp `classes.moc_lap`); null = lớp có số tuần; 0 = lớp không có Test (Đợt 50a). */
  mocLap: number | null;
  /** Đợt 50a: lớp không có Test mà có số tuần — CHỈ để hiện "tuần 3/12". `totalWeeks` để trống nên mọi nơi hiểu là không hết khoá, không Cuối khoá. */
  soTuan?: number;
};

/**
 * LỚP ĐANG Ở TUẦN THỨ MẤY — mục 7.6.
 *
 * Lớp FT không có số tuần cố định nên chỉ trả về mã chương trình; mọi con số tuần để trống
 * thay vì bịa ra một mẫu số. Với lớp FT, thứ tương đương là lịch MT của TỪNG EM, nằm ở
 * `suggestedMockWeeks`.
 */
export function classProgress(classId: number): ClassProgress {
  const conn = db();
  const c = conn.prepare('SELECT * FROM classes WHERE id = ?').get(classId) as any;
  if (!c) throw notFound('Không tìm thấy lớp');
  const start = c.start_period_id ? periodById(c.start_period_id) : null;
  const row = conn.prepare(CLASS_ACTIVE_COUNT_SQL).get(demoToday(), classId) as any;
  return computeProgress(c, start, row.n, row.can_xep_lop ?? 0, allProgrammes());
}

/**
 * Đếm em `active` của một lớp, và trong đó bao nhiêu em CÒN CẦN xếp lớp tiếp ngay (Q9): trừ
 * em đã ghi `huong='chua_quyet'` mà `ngay_xem_lai` còn ở tương lai — một câu, không N+1.
 */
const CLASS_ACTIVE_COUNT_SQL = `
  SELECT COUNT(*) n,
         SUM(CASE WHEN EXISTS (
           SELECT 1 FROM lo_trinh_tiep_theo lt
            WHERE lt.student_id = e.student_id AND lt.class_id = e.class_id
              AND lt.huong = 'chua_quyet' AND lt.ngay_xem_lai > ?
         ) OR EXISTS (
           SELECT 1 FROM lenh_chuyen_lop lc WHERE lc.student_id = e.student_id AND lc.trang_thai = 'cho'   -- PR-CT: HV đã có quyết định chuyển lớp không còn "cần xếp lớp"
         ) THEN 0 ELSE 1 END) can_xep_lop
    FROM enrollments e
    JOIN students s ON s.id = e.student_id
   WHERE e.class_id = ? AND e.status = 'active'
     AND ${HV_DANG_HOC_SQL('s')}`;

/**
 * TIẾN ĐỘ CỦA NHIỀU LỚP TRONG BA CÂU LỆNH — không phải ba câu MỖI LỚP.
 *
 * Danh sách lớp gọi hàm này cho cả trang. Bản đầu gọi `classProgress` trong vòng lặp và
 * biến một trang mười lớp thành tám mươi câu truy vấn; bài kiểm N+1 của vòng trước bắt
 * đúng chỗ đó. Ở quy mô demo thì không ai thấy chậm — ở quy mô thật thì thấy ngay.
 */
/** Phần tiến độ lớp mà `mocKetKhoa` cần (ClassProgress hoặc dòng tóm tắt lớp — cùng tên trường). */
export type TienDoMoc = { phase?: string | null; finalWeekStart?: string | null; startWeekStart?: string | null; totalWeeks?: number | null } | null | undefined;

/**
 * PR-S5F-a: lớp thường đã tới Cuối khoá chưa / đã hết khoá chưa — so HÔM NAY với tuần Cuối khoá và tuần kết thúc, KHÔNG theo chặng (Quản lý dời
 * Cuối khoá sớm thì các tuần giữa Cuối khoá và tuần kết thúc là chặng `running`, nhưng vẫn là lúc ra quyết định chuyển lớp). Dải, việc, đề xuất đọc chung.
 */
export function mocKetKhoa(pr: TienDoMoc, homNay: string) {
  const tuanKetThuc = pr?.startWeekStart && pr.totalWeeks ? addDays(pr.startWeekStart, (pr.totalWeeks - 1) * 7) : null;
  const thu2 = mondayOf(homNay);
  const hetKhoa = pr?.phase === 'finished' || (!!tuanKetThuc && thu2 >= tuanKetThuc);
  return { tuanCuoiKhoa: pr?.finalWeekStart ?? null, tuanKetThuc, hetKhoa, tuCuoiKhoa: hetKhoa || (!!pr?.finalWeekStart && thu2 >= pr.finalWeekStart) };
}

/**
 * Mốc tuần của MỘT lớp (khai giảng / Progress / Final) KHÔNG đếm em — đếm em là một câu mà đợt Báo cáo PH không dùng (BC-GOP-HANG: bớt một câu mỗi lần lưu).
 * Không qua bộ nhớ `tien-do-lop` (bản không đếm em không được lẫn vào bản đủ); `activeStudents` / `canXepLop` ở đây là 0 — chỉ đọc các mốc tuần.
 */
export function tienDoMocLop(classId: number): ClassProgress | null {
  return tinhTienDoNhieu([classId], true).get(classId) ?? null;
}

/** Tuần Final của lớp (luật N335 hỏi nhiều lần trong một lần chuyển cả lớp): đọc một lần mỗi lớp trong request, kể cả request ghi. */
export function tuanFinalCacLop(classIds: readonly number[]): ReadonlyMap<number, string | null> {
  const da = nhoTheoBang(['classes', 'report_periods', 'programmes', 'programme_checkpoints', 'demo_config'], 'tuan-final-lop', () => new Map<number, string | null>());
  const thieu = [...new Set(classIds)].filter((id) => !da.has(id));
  if (thieu.length) { const td = tinhTienDoNhieu(thieu, true); for (const id of thieu) da.set(id, td.get(id)?.finalWeekStart ?? null); }
  return da;
}

export function classProgressMany(classIds: number[]): Map<number, ClassProgress> {
  if (!coNho()) return tinhTienDoNhieu(classIds);
  /* RA-DOC-0611: hồ sơ lớp thường gọi 2–3 lần cùng tập lớp trong một request — trả bản chép sâu (dữ liệu thuần).
     TD-VIEC-2: nhớ THEO LỚP (mỗi lớp tính độc lập) — /my-work gọi 3 lần với 3 tập lớp chồng nhau; lần sau chỉ tính lớp chưa có. Thứ tự Map như
     `tinhTienDoNhieu` (thứ tự bảng lớp đã nhớ). */
  const da = nho('tien-do-lop', () => new Map<number, ClassProgress>());
  const thieu = classIds.filter((id) => !da.has(id));
  /* PR-21b: thiếu lớp → đọc luôn lớp gợi ý còn thiếu (`/my-work`: Chốt lộ trình + Báo cáo PH chung một câu). */
  if (thieu.length) for (const [id, v] of tinhTienDoNhieu([...new Set([...thieu, ...goiY('lop-bc').filter((id) => !da.has(id))])])) da.set(id, v);
  const can = new Set(classIds);
  const out = new Map<number, ClassProgress>();
  for (const c of lopDayDu().values()) if (can.has(c.id) && da.has(c.id)) out.set(c.id, structuredClone(da.get(c.id)!));
  return out;
}

function tinhTienDoNhieu(classIds: number[], boDemEm = false): Map<number, ClassProgress> {
  const out = new Map<number, ClassProgress>();
  if (!classIds.length) return out;
  const conn = db();
  /* PR-LCb (R-B2): theo lô — Turso nhận tối đa ~900 tham số một câu (ứng viên lớp chuyển đến mọi chi nhánh có thể vượt). S5: một tham số JSON. */
  const classes: any[] = [];
  if (coNho()) { const can = new Set(classIds); classes.push(...[...lopDayDu().values()].filter((c) => can.has(c.id))); }   // TL-VIEC: GET đọc bảng lớp đã nhớ
  else theoLoJson(classIds, (json) => { classes.push(...(conn.prepare(`SELECT * FROM classes WHERE id IN (${DS_JSON})`).all(json) as any[])); });
  const periodIds = [...new Set(classes.map((c) => c.start_period_id).filter(Boolean))];
  const periods = new Map<number, any>();
  /* TQ-QT-NHE: GET đọc tuần qua bộ nhớ theo id của request (`tuanTheoId`, chung với lịch kỹ năng) — tuần đã đọc không đọc lại. */
  if (coNho()) for (const [id, t] of tuanTheoId(periodIds)) periods.set(id, { id, ...weekInfo(t.week_start) });
  else theoLoJson(periodIds, (json) => {
    for (const r of conn.prepare(`SELECT * FROM report_periods WHERE id IN (${DS_JSON})`).all(json) as any[]) {
      periods.set(r.id, { id: r.id, ...weekInfo(r.week_start) });
    }
  });
  const counts = new Map<number, number>();
  const canXepByClass = new Map<number, number>();
  if (!boDemEm) theoLoJson(classes.map((c) => c.id as number), (json) => { for (const r of conn
    .prepare(
      `SELECT e.class_id, COUNT(*) n,
              SUM(CASE WHEN EXISTS (
                SELECT 1 FROM lo_trinh_tiep_theo lt
                 WHERE lt.student_id = e.student_id AND lt.class_id = e.class_id
                   AND lt.huong = 'chua_quyet' AND lt.ngay_xem_lai > ?
              ) OR EXISTS (
                SELECT 1 FROM lenh_chuyen_lop lc WHERE lc.student_id = e.student_id AND lc.trang_thai = 'cho'
              ) THEN 0 ELSE 1 END) can_xep_lop
         FROM enrollments e
         JOIN students s ON s.id = e.student_id
        WHERE e.class_id IN (${DS_JSON}) AND e.status = 'active'
          AND ${HV_DANG_HOC_SQL('s')}
        GROUP BY e.class_id`,
    )
    .all(demoToday(), json) as any[]) {
    counts.set(r.class_id, r.n);
    canXepByClass.set(r.class_id, r.can_xep_lop ?? 0);
  } });

  const progs = allProgrammes();   // nhớ trong request (`nho`) — PR-Dọn Q22: bỏ tham số truyền tay
  for (const c of classes) {
    out.set(c.id, computeProgress(c, c.start_period_id ? periods.get(c.start_period_id) ?? null : null,
      counts.get(c.id) ?? 0, canXepByClass.get(c.id) ?? 0, progs));
  }
  return out;
}

/** Phần TÍNH THUẦN TUÝ — không chạm database, nên gọi hàng loạt được. */
function computeProgress(
  c: any,
  start: { weekStart: string } | null,
  activeStudents: number,
  canXepLop: number,
  programmes: Map<string, ProgrammeInfo>,
): ClassProgress {
  const code = (c.programme_code ?? programmeOf(c.kind)) as ProgrammeCode | null;
  const prog = code ? programmes.get(code) ?? null : null;
  const thisMonday = mondayOf(demoToday());
  const currentWeek = start ? studyWeekOf(start.weekStart, thisMonday) : null;

  /* MỘT NGUỒN (PF1): lớp đã chụp số tuần lúc tạo thì giữ số đó; lớp chưa chụp đọc bảng `programmes`. */
  const chup = c.so_tuan !== null && c.so_tuan !== undefined;
  const khongTest = khongCoTest(c);   // Đợt 50a: không mốc, không hết khoá
  const totalWeeks: number | null = khongTest ? null : chup ? c.so_tuan : prog?.weeks ?? null;
  const defProgress = khongTest ? null : chup ? c.tuan_giua_khoa ?? null : prog?.checkpoints.find((k) => k.kind === 'progress')?.studyWeek ?? null;
  const defFinal = khongTest ? null : chup ? c.tuan_cuoi_khoa ?? c.so_tuan : prog?.checkpoints.find((k) => k.kind === 'final')?.studyWeek ?? null;
  const progressWeek = khongTest ? null : c.progress_week_override ?? defProgress;
  const finalWeek = khongTest ? null : c.final_week_override ?? defFinal;

  const weekStartOf = (n: number | null) =>
    (start && n ? addDays(start.weekStart, 7 * (n - 1)) : null);
  const progressWeekStart = weekStartOf(progressWeek);
  const finalWeekStart = weekStartOf(finalWeek);

  const bt = docBaiTest(c.bai_test);
  const baiThem = khongTest ? [] : bt.bai.flatMap((b) => (b.k === 'checkpoint' && b.so && b.tuan && !b.bo ? [{ so: b.so, ten: b.ten, tuan: b.tuan, weekStart: weekStartOf(b.tuan) }] : []));

  const checkpointThisWeek = finalWeekStart === thisMonday ? 'final'
    : progressWeekStart === thisMonday ? 'progress'
    : null;

  /*
   * CHẶNG CỦA LỚP — owner yêu cầu 13/09/2026: lớp thường phải TỰ BÁO khi đang trong tuần
   * Progress Test, tuần Final Test, và khi đã hết chương trình.
   *
   * Vì sao báo TRƯỚC MỘT TUẦN chứ không chỉ báo trong tuần: đề kiểm tra và lịch phòng phải
   * chuẩn bị trước. Biết vào đúng sáng thứ Hai của tuần thi thì đã muộn.
   *
   * Thứ tự kiểm đi từ MUỘN NHẤT về SỚM NHẤT: một lớp đã hết chương trình thì không còn là
   * "tuần sau Final Test" nữa, dù phép tính tuần vẫn khớp cả hai.
   */
  const nextMonday = addDays(thisMonday, 7);
  const weeksLeft = currentWeek !== null && totalWeeks !== null ? totalWeeks - currentWeek : null;

  let phase: ClassPhase, baiChang: { ten: string } | undefined;
  if (code === 'FT') phase = 'running';
  else if (!start || currentWeek === null) phase = 'unknown';
  else if (currentWeek < 1) phase = 'not_started';
  else if (totalWeeks !== null && currentWeek > totalWeeks) phase = 'finished';
  else if (finalWeekStart === thisMonday) phase = 'final_week';
  else if (finalWeekStart === nextMonday) phase = 'final_soon';
  else if (progressWeekStart === thisMonday) phase = 'progress_week';
  else if ((baiChang = baiThem.find((b) => b.weekStart === thisMonday))) phase = 'progress_week';   // Đợt 50b: "Unit 1 tuần này"
  else if (progressWeekStart === nextMonday) phase = 'progress_soon';
  else if ((baiChang = baiThem.find((b) => b.weekStart === nextMonday))) phase = 'progress_soon';
  else phase = 'running';

  /* Đợt 50b: nhãn chặng đọc tên bài của lớp ("Giữa kỳ tuần này"). */
  const kChang = phase.startsWith('progress') ? 'progress' : phase.startsWith('final') ? 'final' : null;
  const phaseLabel = kChang ? CLASS_PHASE_LABEL[phase].replace(ATTEMPT_KIND_SHORT[kChang], (cu) => baiChang?.ten ?? tenBaiRieng(bt, kChang, null) ?? cu) : CLASS_PHASE_LABEL[phase];

  const needsPlacement = phase === 'finished' && canXepLop > 0;
  const placementOptions = needsPlacement
    ? nextStepsAfter(code).map((c) => ({ code: c, name: programmes.get(c)?.name ?? PROGRAMME_TEMPLATES[c].name }))
    : [];

  /*
   * MỘT DÒNG ĐỌC ĐƯỢC NGAY. Dựng ở máy chủ vì nhiều màn hình cùng cần đúng câu này; để
   * mỗi màn tự ghép thì sẽ có màn ghép thiếu, và hai màn nói khác nhau về cùng một lớp.
   */
  let label: string | null = null;
  if (totalWeeks) {
    const parts: string[] = [kyHieuLop(code, c.route) ?? prog?.name ?? ''];   // ký hiệu, không lộ mã PREFOU (K2-24)
    if (phase === 'finished') {
      parts.push(`đã học xong ${totalWeeks} tuần`);
      if (canXepLop > 0) parts.push(`${canXepLop} học viên cần xếp lớp tiếp`);
    } else {
      parts.push(currentWeek !== null ? `tuần ${currentWeek}/${totalWeeks}` : 'chưa khai tuần bắt đầu');
      if (phase !== 'running' && phase !== 'not_started' && phase !== 'unknown') {
        parts.push(phaseLabel);
      }
    }
    label = parts.join(' · ');
  } else if (code === 'FT') {
    label = c.route ? `Fast Track · ${c.route}` : 'Fast Track';
  } else if (laLienTuc(c)) {
    /* OV-6b2: lớp liên tục — "PET · tuần 6", không "/tổng", không chặng (không bao giờ hết khoá). */
    const tong = khongTest && c.so_tuan && currentWeek !== null && currentWeek <= c.so_tuan ? `/${c.so_tuan}` : '';   // Đợt 50a: có số tuần thì kèm; quá số tuần chỉ còn "tuần 15"
    label = [kyHieuLop(code, null) ?? prog?.name ?? '', currentWeek !== null ? `tuần ${currentWeek}${tong}` : 'chưa khai tuần bắt đầu'].join(' · ');
  }

  return {
    programmeCode: code, programmeName: prog?.name ?? null,
    totalWeeks,
    currentWeek,
    startPeriodId: c.start_period_id ?? null,
    startWeekStart: start?.weekStart ?? null,
    progressWeek, finalWeek,
    progressOverridden: c.progress_week_override !== null && c.progress_week_override !== undefined,
    finalOverridden: c.final_week_override !== null && c.final_week_override !== undefined,
    progressWeekMacDinh: defProgress,
    progressWeekStart, finalWeekStart, ...(baiThem.length ? { baiThem } : {}),
    ...(!khongTest && bt.bai.some((b) => !b.bo) ? { tenMoc: { progress: tenBaiRieng(bt, 'progress', null), final: tenBaiRieng(bt, 'final', null) } } : {}),
    checkpointThisWeek,
    phase, phaseLabel,
    weeksLeft, needsPlacement, placementOptions, activeStudents, canXepLop,
    label,
    coGiuaKhoa: !khongTest && (defProgress !== null || c.progress_week_override !== null && c.progress_week_override !== undefined),
    lichMt: code === 'FT' ? lichMtCua(c, c.route ?? 'LT1') : [],
    mocLap: c.moc_lap ?? null,
    ...(khongTest && c.so_tuan ? { soTuan: c.so_tuan as number } : {}),
  };
}

/**
 * TÓM TẮT MT CỦA MỘT LỚP FT (PR-HVL, K2-22) — dòng `8 em · 6 em có MT sắp tới · 2 em đã xong MT cuối` ở panel Tuần khai giảng. MỘT câu SQL:
 * "MT sắp tới" cùng luật `MOC_KE_TIEP_SQL` (mốc kế tiếp, không lịch sử, từ tuần này); "đã xong MT cuối" = đã có lượt MT có điểm ở số thứ tự
 * ≥ số MT trong lịch của lớp (`classes.lich_mt`, OV-6b1), tính cả MT lịch sử.
 */
export function tomTatMt(classId: number): { soEm: number; coMocSapToi: number; daXongMtCuoi: number } {
  const r = db().prepare(
    `SELECT COUNT(*) AS n, SUM(co_moc) AS co_moc, SUM(xong) AS xong FROM (
       SELECT s.id,
              MAX(CASE WHEN ${CO_MOC_KE_TIEP_SQL('cy')} THEN 1 ELSE 0 END) AS co_moc,
              MAX(CASE WHEN ${XONG_MT_CUOI_SQL('cy', 'c')} THEN 1 ELSE 0 END) AS xong
         FROM enrollments e
         JOIN classes c ON c.id = e.class_id
         JOIN students s ON s.id = e.student_id
         LEFT JOIN learning_cycles cy ON cy.student_id = s.id AND cy.status = 'active'
        WHERE e.class_id = ? AND e.status = 'active' AND ${HV_DANG_HOC_SQL('s')}
        GROUP BY s.id)`,
  ).get(mondayOf(demoToday()), classId) as any;
  return { soEm: r?.n ?? 0, coMocSapToi: r?.co_moc ?? 0, daXongMtCuoi: r?.xong ?? 0 };
}

/**
 * HAI ĐIỀU KIỆN CỦA `tomTatMt`, tách thành hằng SQL (V5 C20 đã bỏ chỉ số `hv-ft-xong-mt-cuoi-chua-mt-ke` dùng chung).
 *   CO_MOC_KE_TIEP  — lộ trình có lượt mốc kế tiếp (`MOC_KE_TIEP_SQL`), MỘT tham số `?` = thứ Hai tuần này.
 *   XONG_MT_CUOI    — đã có lượt MT ĐỦ ĐIỂM bắt buộc (OV-11f Q5) ở số thứ tự ≥ số MT trong lịch của lớp `c` (bản chụp, cùng lộ trình) / của lộ trình em, tính cả MT lịch sử. Không tham số.
 */
export const CO_MOC_KE_TIEP_SQL = (cy: string) => `EXISTS (SELECT 1 FROM assessment_attempts a JOIN report_periods rp ON rp.id = a.planned_period_id
  WHERE a.cycle_id = ${cy}.id AND ${MOC_KE_TIEP_SQL('a', 'rp')})`;
export const XONG_MT_CUOI_SQL = (cy: string, c: string) => `EXISTS (SELECT 1 FROM assessment_attempts a2 WHERE a2.cycle_id = ${cy}.id AND a2.kind = 'mock'
  AND a2.attempt_no >= (CASE WHEN ${c}.route = ${cy}.route THEN json_array_length(${c}.lich_mt)
    ELSE (SELECT json_array_length(r.lich_mt) FROM routes r WHERE r.code = ${cy}.route) END) AND a2.status = 'done')`;   // OV-11f (Q5): "xong" = đủ điểm bắt buộc (lượt `done`), cùng nghĩa Kế hoạch Test

/** Bài của các lớp `?` (JSON) dời được theo mốc: của em ĐANG học lớp, chưa có điểm, chưa kỹ năng nào "đã thi" (đã thi = chờ chấm, coi như có điểm). */
export const BAI_CHO_DOI_SQL = `FROM assessment_attempts a JOIN enrollments e ON e.student_id = a.student_id AND e.class_id = a.class_id AND e.status = 'active'
                WHERE a.class_id IN (${DS_JSON}) AND a.status != 'cancelled'
                  AND NOT EXISTS (SELECT 1 FROM assessment_scores s WHERE s.attempt_id = a.id AND (s.band IS NOT NULL OR s.raw_score IS NOT NULL))
                  AND NOT EXISTS (SELECT 1 FROM attempt_skills s2 WHERE s2.attempt_id = a.id AND s2.sit_status = 'sat')`;

/** B5-06: số bài sẽ dời theo mốc (`doiBaiTheoMoc`) ở mốc hiện tại — panel Thông tin lớp báo "n bài sẽ về tuần đã qua" dưới ô khi mốc mới đã qua. Một câu. */
export function soBaiTheoMoc(classId: number, pr: { progressWeekStart: string | null; finalWeekStart: string | null; baiThem?: ClassProgress['baiThem'] }): { progress: number; final: number; bai?: { tuan: number; n: number }[] } {
  const moc = Object.fromEntries([['progress', pr.progressWeekStart], ['final', pr.finalWeekStart], ...(pr.baiThem ?? []).map((b) => [khoaBai('checkpoint', b.so), b.weekStart])]);
  const n = new Map((db().prepare(
    `SELECT CASE a.kind WHEN 'checkpoint' THEN 'checkpoint:' || a.attempt_no ELSE a.kind END AS khoa, COUNT(*) AS n ${BAI_CHO_DOI_SQL} AND a.kind IN ('progress', 'final', 'checkpoint')
       AND EXISTS (SELECT 1 FROM json_each(?) m JOIN attempt_skills k0 ON k0.attempt_id = a.id AND k0.sit_status != 'cancelled' JOIN report_periods rp ON rp.id = k0.planned_period_id AND rp.week_start = m.value
                    WHERE m.key = CASE a.kind WHEN 'checkpoint' THEN 'checkpoint:' || a.attempt_no ELSE a.kind END) GROUP BY 1`,
  ).all(JSON.stringify([classId]), JSON.stringify(moc)) as { khoa: string; n: number }[]).map((r) => [r.khoa, r.n]));
  const bai = (pr.baiThem ?? []).flatMap((b) => { const so = n.get(khoaBai('checkpoint', b.so)); return so ? [{ tuan: b.tuan, n: so }] : []; });   // Đợt 50b-2: bài tự đặt đi theo khai giảng
  return { progress: n.get('progress') ?? 0, final: n.get('final') ?? 0, ...(bai.length ? { bai } : {}) };
}

/**
 * PR-LTGON (luật 6): đổi mốc Progress/Final của lớp → bài chưa có điểm của các em đang học dời theo, không hỏi. Chỉ kỹ năng đang ở ĐÚNG tuần mốc cũ
 * (đã dời tay / dời do vắng thì giữ), của bài chưa có điểm và chưa kỹ năng nào đã thi; bài đó giữ nguyên cả bài. Ghi `attempt_schedule_history` một câu cho cả lớp. Số câu SQL không phụ thuộc số em. Final: MT0 chưa thi đi theo.
 * Đợt 50b-2: nhiều lớp cùng bài, cùng tuần cũ và mới, cùng tên bài → một lần gọi. `ct` = Quản trị áp cho cả chương trình: bài Head đã xếp tay một môn nào đó giữ nguyên;
 * tuần và tên đã đọc sẵn; nơi gọi tính lại cờ "còn ô chờ" MỘT lần sau mọi bài (`capNhatConOChoLop`).
 */
export function doiBaiTheoMoc(p: Principal, classIds: readonly number[], bai: { k: 'progress' | 'final' | 'checkpoint'; so?: number }, tuCu: string, sangMoi: string, ct?: { ky: ReturnType<typeof ensurePeriods>; ten: string }) {
  const kind = bai.k;
  const conn = db(), lop = JSON.stringify(classIds);
  const cu = (ct?.ky ?? ensurePeriods([tuCu])).get(tuCu)!, moi = (ct?.ky ?? ensurePeriods([sangMoi])).get(sangMoi)!;
  const now = nowIso();
  /* Bài của các em ĐANG học lớp, chưa có điểm và chưa kỹ năng nào "đã thi" (đã thi = chờ chấm, coi như có điểm) → cả bài giữ nguyên nếu không thoả. */
  const cua = `SELECT a.id ${BAI_CHO_DOI_SQL} AND a.kind = ?${bai.so ? ` AND a.attempt_no = ${Number(bai.so)}` : ''}${ct
    ? ` AND NOT EXISTS (SELECT 1 FROM attempt_skills kt WHERE kt.attempt_id = a.id AND kt.plan_source = 'manual' AND kt.sit_status != 'cancelled')` : ''}`;   // Đợt 50b: bài tự đặt theo số
  const ten = ct?.ten ?? tenBaiLop(classIds[0], kind, bai.so) ?? (kind === 'final' ? 'Final' : 'Progress');
  const dangOCu = `EXISTS (SELECT 1 FROM attempt_skills k0 WHERE k0.attempt_id = a.id AND k0.planned_period_id = ? AND k0.sit_status != 'cancelled')`;
  conn.prepare(
    `INSERT INTO attempt_schedule_history (attempt_id, action, field, old_value, new_value, reason, actor_user_id, created_at)
     SELECT a.id, 'week_set', 'planned_period', ?, ?, 'Đổi mốc ' || ? || ' của lớp', ?, ?
       FROM assessment_attempts a WHERE a.id IN (${cua}) AND ${dangOCu}`,
  ).run(cu.code, moi.code, ten, p.userId, now, lop, kind, cu.id);
  /* K5-05 (N237 ③ · N38 ①: dời = reset): kỹ năng dời theo mốc mới coi như chưa vắng lần nào — dấu "-" (cả Không dự thi) của nó bỏ, lần vắng về 0.
     Kỹ năng không ở tuần mốc cũ (đã dời do "-" / dời tay) không dời nên giữ dấu. */
  conn.prepare(
    `UPDATE assessment_scores SET no_show_period_id = NULL, no_show_by = NULL, no_show_at = NULL, no_show_late = 0, no_show_settled_at = NULL, no_show_cu = 0
      WHERE attempt_id IN (${cua}) AND no_show_period_id IS NOT NULL
        AND EXISTS (SELECT 1 FROM attempt_skills k WHERE k.attempt_id = assessment_scores.attempt_id AND k.planned_period_id = ? AND k.sit_status != 'cancelled'
                      AND k.skill = CASE WHEN assessment_scores.skill IN ('writing1', 'writing2') THEN 'writing' ELSE assessment_scores.skill END)`,
  ).run(lop, kind, cu.id);
  const doiKn = conn.prepare(
    `UPDATE attempt_skills SET planned_period_id = ?, plan_source = 'auto', absence_move_count = 0, absent_from_no_show = 0,
            sit_status = CASE WHEN sit_status = 'absent' THEN 'scheduled' ELSE sit_status END, updated_at = ?
      WHERE attempt_id IN (${cua}) AND planned_period_id = ? AND sit_status != 'cancelled'`,
  ).run(moi.id, now, lop, kind, cu.id) as any;
  /* Tuần của bài = tuần muộn nhất của kỹ năng bắt buộc (như `recomputeCompletionWeek`) — tính lại cho MỌI bài trong `cua`, kể cả bài có kỹ năng đã dời do vắng.
     N204 ① (PTA chốt 12/12): đổi mốc = kế hoạch mới (như nguồn `ke-hoach`) → bài có TUẦN GỐC ở mốc cũ đổi gốc sang mốc mới (gốc khác = đã xếp tay, giữ). */
  conn.prepare(
    `UPDATE assessment_attempts SET updated_at = ?, planned_period_id = COALESCE((
       SELECT k.planned_period_id FROM attempt_skills k JOIN report_periods pr ON pr.id = k.planned_period_id
        WHERE k.attempt_id = assessment_attempts.id AND k.required = 1 AND k.sit_status != 'cancelled' ORDER BY pr.week_start DESC LIMIT 1), planned_period_id),
       tuan_goc_id = CASE WHEN tuan_goc_id = ? THEN ? ELSE tuan_goc_id END
      WHERE id IN (${cua})`,
  ).run(now, cu.id, moi.id, lop, kind);
  if (!ct) capNhatConOChoLop(classIds);   // TD7b: tuần của kỹ năng + bài vừa dời cả lớp
  henDienMoc({ lop: classIds });   // mốc PA quy chế (MT kế / MT cuối / Cuối khoá) theo lịch lớp mới
  /* MT0 chưa thi, chưa ai dời tay đi theo Final (N335: luật theo tuần Final MỚI của lớp). */
  if (kind === 'final') mt0TheoFinal(p.userId, (conn.prepare(`SELECT cycle_id FROM assessment_attempts WHERE class_id IN (${DS_JSON}) AND kind = 'final' AND status != 'cancelled'`).all(lop) as any[]).map((r) => r.cycle_id), tuCu);
  writeAuditLo(classIds.map((classId) => ({ actorUserId: p.userId, action: 'class.progress.doi_bai', entityType: 'class', entityId: classId, entityLabel: bai.so ? ten : kind,
    before: { week: cu.code }, after: { week: moi.code, ...(ct ? {} : { kyNang: doiKn.changes ?? 0 }) } })));
}

/**
 * SUA-LICH-LOP: phần gắn mốc mà `classProgress` KHÔNG tự tính lại vì đã LƯU theo ngày — dời theo, cùng giao dịch:
 *  · `bao_cao_ph.dot` = `progress:<thứ Hai>` / `final:<thứ Hai>` (mã đợt Báo cáo PH đợt thường): đổi mã → chữ GV đã viết KHÔNG mồ côi (UNIQUE trùng thì giữ bản ở tuần mới);
 * Hạn bàn giao theo tuần chuyển, không theo Final (N540 ②): không đụng. Bài Progress / Final, MT0: `doiBaiTheoMoc`. Còn lại (đợt Báo cáo PH hiện, hạn Chốt lộ trình, Cuối khoá, kết thúc khoá, Kế hoạch Test) đọc thẳng `classProgress`.
 */
export function doiViecTheoMoc(classIds: readonly number[], kind: 'progress' | 'final', tuCu: string, sangMoi: string) {
  const conn = db(), lop = JSON.stringify(classIds), cua = `class_id IN (${DS_JSON})`;
  conn.prepare(`UPDATE OR IGNORE bao_cao_ph SET dot = ? WHERE ${cua} AND dot = ?`).run(`${kind}:${sangMoi}`, lop, `${kind}:${tuCu}`);
  /* BC-DOT-QL: đợt QL / Admin đã bỏ đi theo tuần thi mới (không thì đợt mới "sống lại"). */
  conn.prepare(`UPDATE OR IGNORE bao_cao_ph_dot SET ma = ? WHERE ${cua} AND loai = 'bo' AND ma = ?`).run(`${kind}:${sangMoi}`, lop, `${kind}:${tuCu}`);
  /* BO-BAO-CAO-PH: em đã bỏ báo cáo đợt cũ vẫn bỏ ở đợt mới (cùng đợt, chỉ dời tuần). */
  conn.prepare(`UPDATE OR IGNORE bao_cao_ph_bo_em SET dot = ? WHERE ${cua} AND dot = ?`).run(`${kind}:${sangMoi}`, lop, `${kind}:${tuCu}`);
  /* N281: hạn đợt đã sửa đi cùng đợt, dời cùng số ngày (ngày mở của đợt dời theo tuần thi). */
  conn.prepare(`UPDATE OR REPLACE bao_cao_ph_han SET ma = ?, han = date(han, (julianday(?) - julianday(?)) || ' days') WHERE ${cua} AND ma = ?`)
    .run(`${kind}:${sangMoi}`, sangMoi, tuCu, lop, `${kind}:${tuCu}`);
  /* N172: lịch sử đi cùng bài (đọc theo mã đợt). */
  conn.prepare(`UPDATE bao_cao_ph_ls SET dot = ? WHERE ${cua} AND dot = ?`).run(`${kind}:${sangMoi}`, lop, `${kind}:${tuCu}`);
  /* Đợt 32b: người viết đã đổi đi cùng đợt. */
  conn.prepare(`UPDATE OR IGNORE bao_cao_ph_nguoi SET dot = ? WHERE ${cua} AND dot = ?`).run(`${kind}:${sangMoi}`, lop, `${kind}:${tuCu}`);
}

/**
 * Đổi tuần bắt đầu và mốc kiểm tra của lớp. Quyền (SUA-LICH-LOP, chủ SP 06/11): QL / Quản trị, Admin chi nhánh, GVCN lớp đó — `duocSuaLichLop`
 * (lớp FT: `class.edit` và Admin chi nhánh). Mốc đổi → mọi thứ gắn mốc dời theo, không hỏi lại (bài, MT0, đợt Báo cáo PH) + báo GV lớp.
 *
 * Đặt mốc về TRỐNG là quay lại mốc mặc định của chương trình — không phải xoá mốc. Cần có
 * đường quay lại, nếu không thì một lần gõ nhầm là lớp đó vĩnh viễn lệch chuẩn.
 */
export function setClassProgress(p: Principal, classId: number, input: {
  startPeriodId?: number | null; progressWeek?: number | null; finalWeek?: number | null;
  /** N351: lớp FT đổi khai giảng — chỉ `true` mới dời MT. */ doiMt?: unknown;
  /** N351: có khoá này = Hoàn tác (đảo đúng cái lần lưu đó đã đổi ở HV; `null` = lần đó không đổi HV nào). */ dao?: number | null;
  /** Đợt 61 ý 84: giá trị lúc mở form. */ cu?: unknown;
}) {
  const conn = db();
  const c = conn.prepare('SELECT * FROM classes WHERE id = ?').get(classId) as any;
  if (!c) throw notFound('Không tìm thấy lớp');
  if (!duocSuaLichLop(p, classId)) throw forbidden('Chỉ GVCN của lớp, Admin chi nhánh hoặc Head mới sửa được lịch lớp.');
  input = boOKhongDoi(input, { startPeriodId: c.start_period_id, progressWeek: c.progress_week_override, finalWeek: c.final_week_override },
    { startPeriodId: 'Tuần khai giảng', progressWeek: 'Tuần Progress Test', finalWeek: 'Tuần Final Test' }, {
      ai: () => (conn.prepare(`SELECT u.full_name AS ten FROM audit_logs a JOIN users u ON u.id = a.actor_user_id WHERE a.entity_type = 'class' AND a.action = 'class.progress' AND a.entity_id = ? ORDER BY a.id DESC LIMIT 1`).get(classId) as any)?.ten,
      hienChu: (k, v) => (k === 'startPeriodId' ? tuanLich(periodById(v)?.weekStart, demoToday()) : String(v)),
    });
  /* RKC-4a (chủ SP 07/11, PTA Q-B1 mở khoá lớp kết thúc): GVCN / Admin chi nhánh sửa lịch lớp đã kết thúc như lớp đang chạy — nhật ký như cũ. */

  const code = (c.programme_code ?? programmeOf(c.kind)) as ProgrammeCode | null;
  const weeks: number | null = c.so_tuan ?? (code ? allProgrammes().get(code)?.weeks ?? null : null);
  const checkWeek = (v: number | null | undefined, label: string) => {
    if (v === null || v === undefined) return null;
    if (!Number.isInteger(v) || v < 1) throw loi(400, '{label} phải là số tuần từ 1 trở lên.', { label });
    if (weeks && v > weeks) throw loi(400, '{label} không thể vượt quá {weeks} tuần của chương trình.', { label, weeks });
    return v;
  };
  /* B1-13 (AUDIT-2111): lớp FT không có Progress / Final của lớp (không trần tuần → từng ghi được 999). Gửi lại đúng giá trị đang lưu (dữ liệu cũ) vẫn qua. */
  if (code === 'FT') {
    const doi = (k: 'progressWeek' | 'finalWeek', cu: number | null) => k in input && input[k] != null && input[k] !== cu;
    if (doi('progressWeek', c.progress_week_override ?? null) || doi('finalWeek', c.final_week_override ?? null)) throw badRequest('Lớp FT không có Progress / Final Test.');
  }
  /* Đợt 50a: lớp không có Test — không có mốc để đặt (gọi thẳng cũng chặn); xoá mốc cũ (null) vẫn qua. */
  if (khongCoTest(c) && (input.progressWeek || input.finalWeek)) throw badRequest('Lớp không có Progress / Final Test.');
  const progress = 'progressWeek' in input ? checkWeek(input.progressWeek, 'Tuần Progress Test') : undefined;
  const final = 'finalWeek' in input ? checkWeek(input.finalWeek, 'Tuần Final Test') : undefined;
  if (progress && c.so_tuan !== null && c.so_tuan !== undefined && (c.tuan_giua_khoa === null || c.tuan_giua_khoa === undefined)) {
    throw badRequest('Chương trình này không có bài Progress Test.');
  }
  if (progress !== undefined && final !== undefined && progress && final && progress >= final) {
    throw badRequest('Progress Test phải ở trước Final Test.');
  }
  if (input.startPeriodId && !periodById(input.startPeriodId)) throw badRequest('Tuần bắt đầu không hợp lệ.');

  const sets: string[] = []; const params: unknown[] = [];
  if ('startPeriodId' in input) { sets.push('start_period_id = ?'); params.push(input.startPeriodId ?? null); }
  /* BC-PH-MOC: khai giảng một nguồn — `start_date` (tuần mặc định thêm HV, vào muộn, Báo cáo PH khi chưa chọn tuần) theo tuần vừa chọn. */
  if (input.startPeriodId) { sets.push('start_date = ?'); params.push(periodById(input.startPeriodId)!.weekStart); }
  if (progress !== undefined) { sets.push('progress_week_override = ?'); params.push(progress); }
  if (final !== undefined) { sets.push('final_week_override = ?'); params.push(final); }
  if (!sets.length) return classProgress(classId);

  params.push(classId);
  const cu = classProgress(classId);
  let hvDoiMt = 0, dao: number | null = null;
  tx(() => {
    conn.prepare(`UPDATE classes SET ${sets.join(', ')} WHERE id = ?`).run(...params);
    const moi = classProgress(classId);
    if (moi.progressWeekStart && moi.finalWeekStart && moi.progressWeekStart >= moi.finalWeekStart) {
      throw badRequest('Progress Test phải ở trước Final Test.');   // tx cuộn lại, không dời gì
    }
    if (moi.finalWeekStart && moi.baiThem?.some((b) => b.weekStart! >= moi.finalWeekStart!)) throw loi(400, '{ten} phải ở sau mọi bài khác.', { ten: tenBaiLop(classId, 'final', null) ?? ATTEMPT_KIND_SHORT.final });
    for (const [kind, tuCu, sangMoi] of [['progress', cu.progressWeekStart, moi.progressWeekStart], ['final', cu.finalWeekStart, moi.finalWeekStart]] as const) {
      if (tuCu && sangMoi && tuCu !== sangMoi) { doiBaiTheoMoc(p, [classId], { k: kind }, tuCu, sangMoi); doiViecTheoMoc([classId], kind, tuCu, sangMoi); }
    }
    /* Đợt 50b: bài tự đặt đi theo khai giảng như Progress / Final. */
    for (const b of moi.baiThem ?? []) {
      const tuCu = cu.baiThem?.find((x) => x.so === b.so)?.weekStart;
      if (tuCu && b.weekStart && tuCu !== b.weekStart) doiBaiTheoMoc(p, [classId], { k: 'checkpoint', so: b.so }, tuCu, b.weekStart);
    }
    /* B5-01 (luật cứng 08/10 "đổi mốc thì bài dời theo"): em vào lớp lúc mốc đã qua chưa có bài đó — mốc mới chưa qua thì có bài (cùng luật lúc vào lớp, không trùng). */
    if (code !== 'FT' && (cu.progressWeekStart !== moi.progressWeekStart || cu.finalWeekStart !== moi.finalWeekStart)) {
      taoBaiThuongMacDinh((conn.prepare(
        `SELECT cy.id FROM enrollments e JOIN students s ON s.id = e.student_id JOIN learning_cycles cy ON cy.student_id = s.id AND cy.status = 'active' AND cy.route IS NULL
          WHERE e.class_id = ? AND e.status = 'active' AND ${HV_DANG_HOC_SQL('s')}`,
      ).all(classId) as any[]).map((r) => r.id as number), p.userId);
    }
    /* A7 (N237): lớp FT đổi khai giảng → HV có Tuần bắt đầu = khai giảng cũ, chưa có điểm MT1 trở lên (N365): Tuần bắt đầu theo khai giảng mới; lịch MT dời theo
       khi người lưu chọn "Dời MT theo" (N351; cùng luật đổi Tuần bắt đầu ở Sửa thông tin). Hoàn tác = khai giảng cũ + `dao`: trả đúng dòng HV đã đổi, không tính lại
       (HV vốn đã bắt đầu đúng tuần khai giảng mới đứng yên). */
    if ('dao' in input) {
      if (input.dao != null) {
        const g = conn.prepare(`SELECT * FROM ghi_dao WHERE id = ? AND loai = ? AND bang = 'classes' AND doi_tuong_id = ?`).get(Number(input.dao), LOAI_DAO_KHAI_GIANG, classId) as BanGhiDao | undefined;
        if (!g) throw notFound('Không còn bản ghi để hoàn tác.');
        daoLai(conn, g, p.userId);
        ghiSoTheoDao(g);
        const lt = (JSON.parse(g.du_lieu) as { bang: string; truoc: any[]; sau: any[] }[]).filter((m) => m.bang === 'learning_cycles');
        ghiTuanTungHv(p, c.code, lt.flatMap((m) => m.truoc.map((d, i) => ({ id: d.id, cu: m.sau[i].start_period_id, moi: d.start_period_id }))), true);
      }
    } else if (code === 'FT' && c.start_period_id && input.startPeriodId && input.startPeriodId !== c.start_period_id) {
      const cys = lopKhaiGiangCu(classId, c.start_period_id);
      if (cys.length) {
        const { g } = chayCoChup(conn, dongDaoLoTrinhNhieu(cys.map((x) => x.id), cys.map((x) => x.sid)), () => {
          conn.prepare('UPDATE learning_cycles SET start_period_id = ? WHERE id IN (SELECT value FROM json_each(?))').run(input.startPeriodId!, JSON.stringify(cys.map((x) => x.id)));
          if (input.doiMt === true) hvDoiMt = doiMtTheoTuan(cys.map((x) => x.id), p.userId).size;
          xaMoc();
        });
        ghiTuanTungHv(p, c.code, cys.map((x) => ({ id: x.id, cu: c.start_period_id, moi: input.startPeriodId! })));
        if (!g.rong) dao = luuGhiDao(conn, { loai: LOAI_DAO_KHAI_GIANG, bang: 'classes', id: classId, nguoi: p.userId, ghi: g });
      }
    }
    /* OV-15g: nhật ký trong CÙNG giao dịch, chỉ khi có trường đổi (Lịch sử thay đổi của lớp không có mục rỗng). */
    const before: Record<string, unknown> = { startPeriodId: c.start_period_id, progressWeek: c.progress_week_override, finalWeek: c.final_week_override };
    if (Object.keys(input).some((k) => k in before && ((input as any)[k] ?? null) !== (before[k] ?? null))) {
      writeAudit({ actorUserId: p.userId, action: 'class.progress', entityType: 'class', entityId: classId, entityLabel: c.code, before, after: { ...Object.fromEntries(Object.entries(input).filter(([k]) => k in before)), ...(hvDoiMt ? { hvDoiMt } : {}) } });
      /* Chuông "đổi lịch lớp" đã tắt (N206 Q5); khai giảng đổi thì Admin chi nhánh (N569), GV của lớp (N606) có tin. */
      if (c.start_period_id && input.startPeriodId && input.startPeriodId !== c.start_period_id) baoKhaiGiang(p, c, periodById(c.start_period_id)!.weekStart, periodById(input.startPeriodId)!.weekStart);
    }
  });
  return { ...classProgress(classId), hvDoiMt, dao };   // A7: toast "n HV dời lịch MT · Hoàn tác"
}

/** N569, N606: mỗi Admin chi nhánh, GVCN và GV bộ môn đang dạy lớp một tin "tuần cũ → tuần mới". Đổi tiếp khi chưa đọc: vẫn một tin, tính từ tuần cũ đầu tiên (ở khoá tin); về tuần cũ thì gỡ. */
function baoKhaiGiang(p: Principal, c: { id: number; code: string; branch_id: number | null }, cu: string, moi: string): void {
  const dau = `khai-giang:${c.id}:`, homNay = demoToday(), luc = nowIso();
  const go = new Map((db().prepare('DELETE FROM notifications WHERE dedup_key >= ? AND dedup_key < ? AND read_at IS NULL RETURNING user_id AS u, dedup_key AS k').all(dau, `khai-giang:${c.id};`) as { u: number; k: string }[]).map((r) => [r.u, r.k.slice(dau.length).split(':')[0]]));
  notifyLo([...new Set([...adminO(c.branch_id), ...nguoiVaoLop(c.id, null).keys()])].filter((u) => u !== p.userId && (go.get(u) ?? cu) !== moi).map((userId) => ({ nhom: 'biet', userId, kind: 'giao_viec', title: `${c.code} · khai giảng ${tuanLich(go.get(userId) ?? cu, homNay)} → ${tuanLich(moi, homNay)}`, body: null,
    entityType: 'class', entityId: c.id, dedupKey: `${dau}${go.get(userId) ?? cu}:${luc}`, duong: `/hoc-vien/lop/${c.id}` })));
}

const LOAI_DAO_KHAI_GIANG = 'lop.khai_giang';
/** Đợt 52: đổi khai giảng kéo Tuần bắt đầu của HV → một dòng ở Lịch sử thay đổi của TỪNG HV (cả lô một câu), như khi đổi ở Sửa thông tin. */
function ghiTuanTungHv(p: Principal, maLop: string, ds: { id: number; cu: number | null; moi: number | null }[], hoan = false): void {
  voiNguon(`Đổi khai giảng ${maLop}`, () => writeAuditLo(ds.filter((x) => x.cu !== x.moi).map((x) => ({ actorUserId: p.userId, action: 'cycle.update', entityType: 'learning_cycle', entityId: x.id,
    before: { start_period_id: x.cu }, after: { start_period_id: x.moi, ...(hoan ? { _hoan: true } : {}) } }))));
}
/** A7 (N237): HV đang học của lớp FT có Tuần bắt đầu = khai giảng `periodId`, lộ trình đang chạy chưa có điểm MT1 trở lên — đi theo khai giảng mới. N365: điểm đầu vào, MT0 không tính là đã học. */
function lopKhaiGiangCu(classId: number, periodId: number): { id: number; sid: number }[] {
  return db().prepare(
    `SELECT cy.id, cy.student_id AS sid FROM enrollments e JOIN students s ON s.id = e.student_id JOIN learning_cycles cy ON cy.student_id = s.id AND cy.status = 'active' AND cy.route IS NOT NULL
      WHERE e.class_id = ? AND e.status = 'active' AND ${HV_DANG_HOC_SQL('s')} AND cy.start_period_id = ?
        AND NOT EXISTS (SELECT 1 FROM assessment_attempts a JOIN assessment_scores sc ON sc.attempt_id = a.id
                         WHERE a.cycle_id = cy.id AND a.kind = 'mock' AND a.attempt_no >= 1 AND (sc.band IS NOT NULL OR sc.raw_score IS NOT NULL))`,
  ).all(classId, periodId) as { id: number; sid: number }[];
}
/** N351 `GET /classes/:id/progress/mt-se-doi?startPeriodId=` — MT nào dời nếu đổi khai giảng lớp FT và chọn "Dời MT theo". Quyền như lưu; không ghi. */
export function xemMtKhaiGiang(p: Principal, classId: number, startPeriodId: number): MtSeDoi[] {
  const c = db().prepare('SELECT programme_code, kind, start_period_id FROM classes WHERE id = ?').get(classId) as any;
  if (!c) throw notFound('Không tìm thấy lớp');
  if (!duocSuaLichLop(p, classId)) throw forbidden('Chỉ GVCN của lớp, Admin chi nhánh hoặc Head mới sửa được lịch lớp.');
  const tuan = periodById(startPeriodId)?.weekStart;
  if (!tuan) throw badRequest('Tuần bắt đầu không hợp lệ.');
  if ((c.programme_code ?? programmeOf(c.kind)) !== 'FT' || !c.start_period_id || c.start_period_id === startPeriodId) return [];
  return mtSeDoi(lopKhaiGiangCu(classId, c.start_period_id).map((x) => ({ cycleId: x.id, tuanMoi: mondayOf(tuan) })));
}

// ==================================================================== thiếu thông tin

export type MissingInfo = {
  /** Mã ngắn để giao diện và bộ lọc dùng chung một từ vựng. */
  key: 'start_week' | 'exam_month' | 'target' | 'dob' | 'email' | 'class_start_week' | 'teachers' | 'core_teacher'
     | 'next_milestone' | 'baseline' | 'so_mt';
  label: string;
  /** Ai là người điền được — để badge nói đúng với đúng vai, không đổ việc lung tung. */
  who: string;
};

const MISSING_LABEL: Record<MissingInfo['key'], { label: string; who: string }> = {
  start_week: { label: 'Tuần bắt đầu LT', who: 'Admin CN · Head · GVCN' },
  exam_month: { label: 'Tháng/năm dự kiến thi', who: 'Admin CN · Head · GVCN' },
  target: { label: 'Target', who: 'Admin CN · Head' },
  dob: { label: 'Ngày sinh', who: 'TVV · Admin CN' },
  email: { label: NHAN_THIEU_EMAIL, who: 'TVV · Admin CN' },   // OV-13f: Cần làm tách việc "Thiếu email" theo nhãn này (`tachThieuEmail`)
  class_start_week: { label: 'Tuần bắt đầu của lớp', who: 'Admin CN · Head' },
  teachers: { label: 'Giáo viên các kỹ năng', who: 'Admin CN · Head' },
  core_teacher: { label: 'Giáo viên chủ nhiệm', who: 'Admin CN · Head' },
  next_milestone: { label: 'Mốc đánh giá tiếp theo', who: 'Admin CN · Head' },
  baseline: { label: 'Điểm đầu vào', who: 'Admin CN · Head' },
  so_mt: { label: 'Số lượng MT', who: 'TVV · Admin CN · Head' },   // N239: nhập HV lớp FT để trống
};

const miss = (key: MissingInfo['key']): MissingInfo => ({ key, ...MISSING_LABEL[key] });

/**
 * BADGE "THIẾU THÔNG TIN" CỦA MỘT HỌC VIÊN — mục 7.5.
 *
 * GOM MỌI THỨ CÒN THIẾU VÀO MỘT BADGE, không phải mỗi thứ một nhãn. Owner nói rõ điều này,
 * và lý do thì nhìn bảng lớp là thấy: bốn nhãn nhỏ trên một dòng học viên thì dòng nào cũng
 * đầy nhãn, và người đọc thôi nhìn chúng.
 *
 * Đây KHÔNG phải việc trong hàng đợi công việc — không có hạn, không ai bị thúc. Nó chỉ cần
 * được nhìn thấy bởi vai có trách nhiệm.
 *
 * Lớp thường KHÔNG bị nhắc tháng thi: các em đó chưa thi IELTS, nhắc là nhắc sai.
 */
/* shortcut: SV-TVV-VIEC chỉ đếm 4 trường — `exam_month`, `baseline`, `hasNextMilestone` nơi gọi vẫn truyền (không đọc nữa); gỡ khỏi nơi gọi khi dọn hồ sơ / bảng lớp. */
export function missingForStudent(input: {
  cycle: {
    start_period_id?: number | null; exam_month?: string | null; target_score?: number | null;
    /** Q29-1: dấu KCK — N128 L11 (02/12, thay OV-9): KCK = đủ, không đòi Target. */
    khong_cam_ket?: number | null;
    baseline?: boolean;
    /** N239: 0 = nhập HV lớp FT để trống (bán bắt buộc) → thiếu; NULL = mặc định lộ trình, đủ. */
    so_mt?: number | null;
  } | null;
  /** Q3 (chủ SP 14/10): ngày sinh + email vào badge — không bắt buộc lúc nhập, TVV bổ sung sau (việc không hạn). */
  student: { dob: string | null; email: string | null } | null;
  isFastTrack: boolean;
  /** Đã có mốc đánh giá nào đang chờ tới chưa. `undefined` = chưa hỏi, thì không nhắc. */
  hasNextMilestone?: boolean;
}): MissingInfo[] {
  const out: MissingInfo[] = [];
  /*
   * THIẾU SÓT CẢN TRỞ CHUYÊN MÔN (mục 5.3) + NGÀY SINH, EMAIL (Q3).
   *
   * Badge này là một CẢNH BÁO HỌC THUẬT, nên nó chỉ được chứa những thứ mà thiếu đi thì
   * không đánh giá, không so kỳ vọng, hoặc không lên kế hoạch tiếp được:
   *
   *   tuần bắt đầu    → không tính được lớp đang ở tuần mấy, không suy được lịch đánh giá
   *   target (FT)     → không có kỳ vọng thì mọi điểm đều không kết luận được
   *   tháng thi (FT)  → không xếp được lịch MT cho cả khoá
   *   mốc tiếp theo   → không biết lần đánh giá sau là khi nào
   *   điểm đầu vào    → không tính được em đã tiến bộ bao nhiêu từ lúc vào học
   *
   *   ngày sinh, email → Q3 (chủ SP 14/10): hồ sơ hành chính, email để phân biệt học viên về sau; không chặn lúc nhập
   *                      danh sách, TVV bổ sung sau — chip / badge / ô Tổng quan TVV-CX cùng đọc hàm này.
   */
  /* SV-TVV-VIEC (Q-D4 ①, 21/10): "Thiếu" chỉ còn 4 trường TVV bổ sung — Ngày sinh · Email · Tuần bắt đầu · Target (FT). Tháng thi có việc riêng
     (Chốt ngày thi), điểm đầu vào / mốc tiếp theo không còn đếm. */
  if (input.student && !input.student.dob) out.push(miss('dob'));
  if (input.student && !input.student.email) out.push(miss('email'));
  if (!input.cycle?.start_period_id) out.push(miss('start_week'));
  /* N128 (PTA chốt 02/12, L11 — thay OV-9): HV đã tích KCK (không cam kết Target) = ĐỦ, không đòi Target / không sinh "Bổ sung hồ sơ · Thiếu: Target". */
  if (input.isFastTrack && !input.cycle?.khong_cam_ket && (input.cycle?.target_score === null || input.cycle?.target_score === undefined)) out.push(miss('target'));
  if (input.isFastTrack && input.cycle?.so_mt === 0) out.push(miss('so_mt'));
  return out;
}

/**
 * BADGE "THIẾU THÔNG TIN" CỦA MỘT LỚP.
 *
 * Khác học viên ở chỗ lớp còn thiếu được cả NGƯỜI: thiếu giáo viên một kỹ năng, hoặc chưa
 * có GVCN. Nhãn nói rõ thiếu kỹ năng nào — "Thiếu GV R, L" (mục 7.7) — vì "thiếu giáo viên"
 * chung chung thì Admin vẫn phải mở lớp ra xem thiếu ai.
 */
export function missingForClass(classId: number): { items: MissingInfo[]; missingSkills: string[] } {
  return missingForClasses([classId]).get(classId) ?? { items: [], missingSkills: [] };
}

/** Bản hàng loạt — hai câu lệnh cho cả trang, không phải hai câu mỗi lớp. */
export function missingForClasses(classIds: number[]): Map<number, { items: MissingInfo[]; missingSkills: string[] }> {
  const out = new Map<number, { items: MissingInfo[]; missingSkills: string[] }>();
  if (!classIds.length) return out;
  const conn = db();
  const ph = DS_JSON, json = JSON.stringify(classIds);   // S5: một tham số JSON

  const can = new Set(classIds);
  const classes = coNho() ? [...lopDayDu().values()].filter((c) => can.has(c.id)) : conn.prepare(`SELECT * FROM classes WHERE id IN (${ph})`).all(json) as any[];   // TL-HVL: GET đọc bảng lớp đã nhớ
  let programmes: Map<string, ProgrammeInfo> | undefined;   // nạp một lần, chỉ khi có lớp cần
  const byClass = new Map<number, any[]>();
  const da = phanCongDaNap();   // TL-HVL: Học viên & Lớp toàn hệ thống đã nạp phân công — lọc đúng WHERE dưới
  for (const a of da ? da.filter((x) => can.has(x.classId)).map((x) => ({ class_id: x.classId, skill: x.skill, is_core: x.isCore })) : conn
    .prepare(
      `SELECT class_id, skill, is_core FROM teacher_assignments
        WHERE class_id IN (${ph}) AND status = 'active'`,
    )
    .all(json) as any[]) {
    if (!byClass.has(a.class_id)) byClass.set(a.class_id, []);
    byClass.get(a.class_id)!.push(a);
  }

  for (const c of classes) {
    const code = (c.programme_code ?? programmeOf(c.kind)) as ProgrammeCode | null;
    const prog = code ? (programmes ??= allProgrammes()).get(code) ?? null : null;
    const items: MissingInfo[] = [];
    /* Lớp FT không cần tuần bắt đầu của LỚP — lịch MT đi theo từng em. */
    if (((c.so_tuan ?? prog?.weeks) || laLienTuc(c)) && !c.start_period_id) items.push(miss('class_start_week'));   // OV-6b2: lớp liên tục cũng cần (Checkpoint đếm từ đây)

    const assigned = byClass.get(c.id) ?? [];
    const have = new Set(assigned.map((a) => a.skill));
    /* Lớp không chia môn (Pre FOU): GVCN dạy luôn — chỉ nhắc thiếu GVCN, không "thiếu GV tong_hop" (K2 §4b). */
    const missingSkills = khongChiaMon(code, prog?.skills) ? []
      : (prog?.skills ?? []).filter((sk) => !have.has(sk));
    if (missingSkills.length) items.push(miss('teachers'));
    if (!assigned.some((a) => a.is_core)) items.push(miss('core_teacher'));

    out.set(c.id, { items, missingSkills: [...missingSkills] });
  }
  return out;
}
