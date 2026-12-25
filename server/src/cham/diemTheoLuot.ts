/*
 * ĐIỂM THEO LƯỢT CHO CẢ LỚP (PR-DL). Cách nhận diện một lượt — DL-0, chủ sản phẩm chốt 04/10:
 * - FT: lượt = `assessment_attempts.attempt_no` (kind 'mock'); MT lịch sử cũng có số lượt; lượt chưa xếp lịch có tuần NULL.
 * - Lớp thường: bài = `kind` ('progress' | 'final' | 'mt0' — PR-OV1a; MT0 chấm band). OV-6b2: Checkpoint lớp liên tục = `cp:<attempt_no>`. Mỗi lộ trình có đúng MỘT attempt không huỷ cho mỗi kind
 *   (`normal/regular.ts` tạo bài kiểm `cycle_id + kind`). `attempt_no` đánh số theo lộ trình TỪNG EM (em vào sau Giữa khoá có
 *   Cuối khoá số 1, bạn khác số 2) nên KHÔNG là khoá chung của lớp. Không có "bài thêm"/"lần 2": thi lại = dời tuần trên
 *   cùng attempt.
 * - Lịch riêng của lớp nằm ở `planned_period_id` của attempt và `attempt_skills` — bảng chỉ cần chọn attempt, không đọc
 *   bảng lịch nào khác.
 */
import { badRequest, notFound } from '../util.ts';
import { db, docNho, theoLo } from '../db.ts';
import { demoToday } from '../demoConfig.ts';
import { classScopeSql, coTheXemLuotCham, defaultWorkScope, requireXemLuotCham, scopeXemLuotCham, type Principal } from '../permissions.ts';
import { laNguoiCuaKhoa } from '../worklist/viecKhoa.ts';
import { docNoDiemLop, scoreDebtCells } from '../worklist/scoreDebt.ts';
import {
  O_FT_XONG_SQL, docMaLuot, luotMacDinh, mondayOfDate, nhanMaLuot, soSanhLop, vietMaLuot, type AssessedSkill, type MaLuot, type TomTatLuot,
} from '../../../shared/domain/index.ts';
import { oNhapHoc } from '../fasttrack/scoring.ts';
import { cheDoCua, isRatioClass, type CheDo } from '../normal/regular.ts';
import { HV_DANG_HOC_SQL, LUOT_HIEN_TAI_SQL } from '../students/tamDung.ts';
import { chamSheet, docChamSheet, mtLichSuChuaNhap } from './canCham.ts';
import { MT0_THEO_EM_SQL, MT_THEO_EM_SQL } from '../fasttrack/mt0.ts';

/** Tra lớp rồi kiểm quyền — TRƯỚC mọi truy vấn dữ liệu HV. */
/** Đợt 7 · Việc 3: người của việc "Nhập điểm MT cũ" của lớp (phụ trách / theo dõi, kể cả chi nhánh khác) mở các lượt MT của lớp đó — ô sửa theo quyền (`scoreEditPath`).
 *  Một câu, chỉ khi người xem không xem được lớp. */
const quaViecMtCu = (p: Principal, classId: number): boolean => !coTheXemLuotCham(p, { classId }) && laNguoiCuaKhoa(p.userId, 'mt_cu', `lich-su:${classId}`) !== null;
function lopDuocXem(p: Principal, classId: number, kind?: string | null, quaViec = false): CheDo {
  const cls = db().prepare('SELECT programme_code FROM classes WHERE id = ?').get(classId) as any;
  if (!cls) throw notFound('Không tìm thấy lớp');
  if (!quaViec) requireXemLuotCham(p, { classId, kind }, 'Lớp này nằm ngoài phạm vi bạn được xem.');
  return cheDoCua(cls.programme_code);
}

type Gom = TomTatLuot & { classId: number; thuTu: number };

/**
 * Tóm tắt mọi lượt của các lớp — ba câu mỗi lô lớp (không hỏi theo từng lớp/lượt). FT: lượt = `attempt_no` của bài mock;
 * lớp thường: bài = `kind` (DL-0), bỏ em đã lưu trữ như `regularSheet`. Ô trống = ô nhập của kỹ năng bắt buộc chưa huỷ
 * (Writing FT = W1 + W2) không có điểm và không có dấu "-" đúng tuần hiện tại của kỹ năng (G6). OV-11e (TE-10): và ĐÃ TỚI tuần thi của kỹ năng
 * (T19 — chưa tới tuần / chưa xếp tuần thì chưa nhập được, không phải việc).
 */
export function tomTatLop(classIds: number[], today: string, quaHan?: ReadonlyMap<number, string>, coLo?: number): Map<number, TomTatLuot[]> {   // `coLo`: phép kiểm ép lô nhỏ
  const thuHai = mondayOfDate(today);
  /* Mỗi attempt: lượt của nó (theo từng lớp — MT0-THEO-EM: một MT0 có thể ở cả lớp thường cũ lẫn lớp FT) + số ô trống `n`. */
  const luotCua = new Map<number, { g: Gom; ft: boolean; n: number; thieu: number; theoEm: boolean }[]>();
  const gom = new Map<string, Gom>();
  /* Lượt gắn lớp + MT0 em mang sang lớp FT (`MT0_THEO_EM_SQL`, chủ SP 06/11) — hai vế cùng tham số lớp. */
  /* MT-CU-CHUYEN-LOP: + MT em thi ở lớp FT cũ (`MT_THEO_EM_SQL`, chỉ xem — `theo_em`, không ô trống / việc). */
  const LL = (ph: string) => `WITH ll(id, lop) AS (SELECT id, class_id FROM assessment_attempts WHERE class_id IN (${ph}) UNION ${MT0_THEO_EM_SQL(ph)} UNION ${MT_THEO_EM_SQL(ph)})`;
  theoLo(classIds, (lo, ph) => {
    /* TURSO-5: lượt CỦA LÔ NÀY (id → dòng lượt theo lớp của lô) — câu điểm / ô đọc theo id, không dựng lại `ll` (lượt lớp + MT0 theo em) hai lần nữa. Riêng
       mỗi lô (rà PTA #1957): MT0 thuộc lớp ở lô trước và lớp FT ở lô sau được đọc lại ở lô sau, và mỗi lô chỉ cộng `n` / `thieu` vào dòng của chính lô. */
    const cuaLo = new Map<number, { g: Gom; ft: boolean; n: number; thieu: number; theoEm: boolean }[]>();
    for (const a of docNho(   // TOC-DO-2511: đầu hồ sơ lớp + Điểm theo lượt cùng request đọc một lần
      `${LL(ph)}
       SELECT a.id, ll.lop AS class_id, a.class_id != ll.lop AS theo_em, a.kind, a.attempt_no, a.lich_su, CASE WHEN s.status = 'inactive' THEN NULL ELSE s.archived_at END AS archived_at, rp.week_start, c.programme_code
         FROM ll JOIN assessment_attempts a ON a.id = ll.id
         JOIN classes c ON c.id = ll.lop
         JOIN students s ON s.id = a.student_id
         LEFT JOIN report_periods rp ON rp.id = a.planned_period_id
        WHERE a.status != 'cancelled'
          AND (c.status = 'finished' OR ${LUOT_HIEN_TAI_SQL('a', 's', true)})`,   // lỗi chủ SP 28/10: cùng tập hàng bảng điểm lớp (lớp đã kết thúc giữ lịch sử)
      ...lo, ...lo, ...lo)) {
      const ft = cheDoCua(a.programme_code) === 'ielts_band';
      let m: MaLuot;
      if (ft && a.kind === 'mock' && a.attempt_no) m = { loai: 'mt', so: a.attempt_no };
      else if (ft && a.kind === 'mt0') m = { loai: 'mt', so: 0 };   // MT0-THEO-EM: lượt `mt:0` của lớp FT, đứng đầu
      /* PR-OV1a: MT0 của lớp thường là lượt `thuong:mt0` (bảng band, ô nhập W1 + W2). */
      else if (!ft && (a.kind === 'progress' || a.kind === 'final' || a.kind === 'mt0') && a.archived_at === null) m = { loai: 'thuong', kind: a.kind };
      else if (!ft && a.kind === 'checkpoint' && a.attempt_no && a.archived_at === null) m = { loai: 'cp', so: a.attempt_no };   // OV-6b2
      else continue;
      const ma = vietMaLuot(m);
      const khoa = `${a.class_id}|${ma}`;
      const g = gom.get(khoa) ?? gom.set(khoa, {
        classId: a.class_id, ma, nhan: nhanMaLuot(m), tuanStart: null, lichSu: m.loai === 'mt', duDiem: 0, coLich: 0, oTrong: 0,
        thuTu: m.loai !== 'thuong' ? m.so : m.kind === 'progress' ? 1 : m.kind === 'final' ? 2 : 3,
      }).get(khoa)!;
      g.coLich += 1;
      /* Lượt "lịch sử" chỉ khi MỌI attempt không huỷ của lượt là lịch sử (chủ sản phẩm 05/10); lượt lẫn đánh dấu theo từng em. */
      if (!a.lich_su) g.lichSu = false;
      if (a.week_start && (g.tuanStart === null || a.week_start < g.tuanStart)) g.tuanStart = a.week_start;
      const dong = { g, ft: ft || a.kind === 'mt0', n: 0, thieu: 0, theoEm: !!a.theo_em };
      cuaLo.set(a.id, [...(cuaLo.get(a.id) ?? []), dong]);
      luotCua.set(a.id, [...(luotCua.get(a.id) ?? []), dong]);
    }
    if (!cuaLo.size) return;
    const json = JSON.stringify([...cuaLo.keys()]);
    const diem = new Map<string, any>();
    for (const sc of docNho(
      `SELECT sc.attempt_id, sc.skill, sc.band, sc.raw_score, sc.no_show_period_id, CASE WHEN ${O_FT_XONG_SQL('sc', 'a')} THEN 1 ELSE 0 END AS band_xong
         FROM assessment_scores sc
         JOIN assessment_attempts a ON a.id = sc.attempt_id WHERE a.id IN (SELECT value FROM json_each(?1)) AND a.status != 'cancelled'`, json)) diem.set(`${sc.attempt_id}|${sc.skill}`, sc);
    for (const k of docNho(
      `SELECT k.attempt_id, k.skill, k.planned_period_id, k.bo_task, rp.week_start FROM attempt_skills k
         JOIN assessment_attempts a ON a.id = k.attempt_id
         LEFT JOIN report_periods rp ON rp.id = k.planned_period_id
        WHERE a.id IN (SELECT value FROM json_each(?1)) AND a.status != 'cancelled' AND k.required = 1 AND k.sit_status != 'cancelled'`, json)) {
      for (const l of cuaLo.get(k.attempt_id) ?? []) {
        /* OV-11e (T19): ô chưa tới tuần thi / chưa xếp tuần không là ô TRỐNG — nhưng vẫn là chưa đủ điểm (`thieu`). */
        const daToi = !!k.week_start && String(k.week_start).slice(0, 10) <= thuHai;
        for (const nhap of l.ft ? oNhapHoc(k.skill as AssessedSkill, k.bo_task) : [k.skill as string]) {   // P8: task Writing không học không là ô trống
          const sc = diem.get(`${k.attempt_id}|${nhap}`);
          const coDiem = sc && (sc.band !== null || sc.raw_score !== null
            || (sc.no_show_period_id !== null && sc.no_show_period_id === k.planned_period_id));
          /* "Đủ điểm" (`thieu`) = có band (`O_FT_XONG_SQL`, cùng luật `oXongCua`; LUAT-NX-MT: thiếu nhận xét chỉ nhắc); "ô TRỐNG" (`n`, chip / bộ lọc lưới
             `oTrongLuotFt`) là ô chưa có gì. */
          if (!coDiem || (sc.band !== null && !sc.band_xong)) l.thieu += 1;
          /* MT0-THEO-EM: MT0 hiện ở lớp FT không là ô trống / việc của lớp FT (chấm, hạn vẫn ở lớp thường cũ). */
          if (!coDiem && daToi && !l.theoEm) l.n += 1;
        }
      }
    }
  }, coLo);
  for (const [id, ds] of luotCua) for (const { g, n, thieu } of ds) {
    g.oTrong += n;
    const h = quaHan?.get(id);
    if (h && (!g.quaHan || h < g.quaHan)) g.quaHan = h;
    if (thieu === 0) g.duDiem += 1;
  }
  const out = new Map<number, TomTatLuot[]>(classIds.map((id) => [id, []]));
  for (const { classId, thuTu, ...l } of [...gom.values()].sort((x, y) => x.thuTu - y.thuTu)) out.get(classId)!.push(l);
  return out;
}

/** OV-11g (HL-4): tóm tắt lượt một lớp, không kiểm quyền (nơi gọi đã kiểm) — đầu hồ sơ lớp đọc cùng `duDiem / coLich` với khối điểm. */
export const tomTatLuotCuaLop = (classId: number, today: string = demoToday()): TomTatLuot[] => tomTatLop([classId], today).get(classId)!;

/** Quyền xem lớp của `danhSachLuot` (404 / 403) — cũng là cổng `docTruocSauCong` của `GET /classes/:id/diem-theo-luot`. */
export function cuaDsLuot(p: Principal, classId: number): { quaViec: boolean; mode: CheDo } {
  const quaViec = quaViecMtCu(p, classId);
  return { quaViec, mode: lopDuocXem(p, classId, null, quaViec) };
}
/** Các lượt của một lớp + lượt mở sẵn (luật DL-1, sửa DL-6b theo `today`). */
export function danhSachLuot(p: Principal, classId: number, today: string = demoToday()): { classId: number; mode: CheDo; luot: TomTatLuot[]; macDinh: string | null } {
  const { quaViec, mode } = cuaDsLuot(p, classId);
  /* SL1 (V2B-3): ô QUÁ HẠN của người xem (GV = ô mình giữ, QL = mọi ô) — cùng tập nợ điểm của Công việc (`scoreDebtCells`), chỉ lớp này. */
  const cuaToi = defaultWorkScope(p) === 'mine';
  const quaHan = new Map<number, string>();
  for (const c of scoreDebtCells(p, today, null, [classId])) {
    if (!c.overdue || (cuaToi && c.userId !== p.userId)) continue;
    const h = c.han ?? today;
    if (!quaHan.has(c.attemptId) || h < quaHan.get(c.attemptId)!) quaHan.set(c.attemptId, h);
  }
  const luot = tomTatLop([classId], today, quaHan).get(classId)!.filter((l) => !quaViec || /^mt:[1-9]/.test(l.ma));   // qua việc MT cũ: chỉ lượt MT của lớp
  return { classId, mode, luot, macDinh: luotMacDinh(luot, today) };
}

/** Đợt 28b (`docTruoc`): câu đọc của `danhSachLuot` / `bangTheoLuot` không chờ nhau. */
export const docDanhSachLuot = (p: Principal, classId: number, today: string = demoToday()): (() => unknown)[] =>
  [() => tomTatLop([classId], today), ...docNoDiemLop(p, today, [classId])];
export function docBangTheoLuot(p: Principal, classId: number, ma: string, today: string = demoToday()): (() => unknown)[] {
  const m = docMaLuot(ma);
  if (!m || (m.loai === 'mt') === isRatioClass(classId)) return [];
  return [() => tomTatLop([classId], today), ...docChamSheet(p, classId, chonBang(m), today),
    ...(m.loai === 'mt' && m.so ? [() => emChuaCoLich(classId, m.so)] : [])];
}
const chonBang = (m: MaLuot) => (m.loai === 'mt' ? (m.so ? { attemptNo: m.so } : { kind: 'mt0' }) : m.loai === 'cp' ? { kind: 'checkpoint', attemptNo: m.so } : { kind: m.kind });
/** HV đang học ở lớp FT chưa có lượt MT số `so`. */
const emChuaCoLich = (classId: number, so: number) =>
  db().prepare(
      `SELECT DISTINCT s.id AS studentId, s.full_name AS fullName, s.dob, s.student_code AS studentCode
         FROM enrollments e JOIN students s ON s.id = e.student_id AND ${HV_DANG_HOC_SQL('s')}
        WHERE e.class_id = ? AND e.status = 'active'
          AND NOT EXISTS (SELECT 1 FROM assessment_attempts a WHERE a.student_id = s.id   -- MT-CU-CHUYEN-LOP: MT thi ở lớp cũ đã là hàng của bảng
                           AND a.kind = 'mock' AND a.attempt_no = ? AND a.status != 'cancelled' AND ${LUOT_HIEN_TAI_SQL('a', 's')})
        ORDER BY s.full_name`,
    ).all(classId, so) as { studentId: number; fullName: string; dob: string | null; studentCode: string }[];

/** Quyền xem bảng của một lượt (404 / 403) + mã lượt đúng loại lớp (400) — cũng là cổng `docTruocSauCong` của `GET /classes/:id/diem-theo-luot/:luot`. */
export function cuaBangLuot(p: Principal, classId: number, ma: string): MaLuot {
  const m = docMaLuot(ma);
  /* LOP-THUONG-QUYEN: lượt MT0 (`thuong:mt0`, `mt:0`) — GV Speaking chấm S chéo xem được lớp thường cùng chi nhánh. */
  const quaViec = m?.loai === 'mt' && !!m.so && quaViecMtCu(p, classId);
  const mode = lopDuocXem(p, classId, m && ((m.loai === 'thuong' && m.kind === 'mt0') || (m.loai === 'mt' && !m.so)) ? 'mt0' : null, quaViec);
  /* Sai dạng, hoặc đúng dạng nhưng sai họ lớp (`thuong:*` ở lớp FT, `mt:*` ở lớp thường). */
  if (!m || (m.loai === 'mt') !== (mode === 'ielts_band')) throw badRequest('Mã lượt không hợp lệ');
  return m;
}
/** Bảng điểm cả lớp của một lượt: chính `chamSheet` (chọn theo số lượt / theo kind) + tóm tắt lượt + HV chưa có lịch lượt đó (FT). */
export function bangTheoLuot(p: Principal, classId: number, ma: string, today: string = demoToday()) {
  const m = cuaBangLuot(p, classId, ma);
  const luot = tomTatLop([classId], today).get(classId)!.find((l) => l.ma === ma);
  if (!luot) throw notFound('Lớp chưa có lượt này');
  const sheet = chamSheet(p, classId, chonBang(m), today);
  /* Lớp thường không có hàng mờ: em vào sau bài đó không có bài (DL-0). */
  const chuaCoLich = m.loai === 'mt' && m.so   // MT0 chỉ của em lên từ lớp thường — không hàng mờ "chưa có lịch"
    ? emChuaCoLich(classId, m.so)
    : [];
  /*
   * Chip "lịch sử" cạnh tên em (chỉ bảng này — không thêm vào `classScoreSheet` để lưới Nhập điểm cũ không đổi). Chỉ ở lượt LẪN:
   * cả lượt lịch sử thì callout của bảng đã nói, không chip từng em (chủ sản phẩm 05/10).
   */
  const lichSu = new Set(m.loai === 'mt' && sheet.ft && !luot.lichSu
    ? (db().prepare(`SELECT id FROM assessment_attempts WHERE id IN (SELECT value FROM json_each(?)) AND lich_su = 1 AND status != 'cancelled'`)   // hàng của bảng (cả MT thi ở lớp cũ)
      .all(JSON.stringify(sheet.ft.rows.map((r) => r.attemptId))) as { id: number }[]).map((r) => r.id)
    : []);
  const ft = sheet.ft ? { ...sheet.ft, rows: sheet.ft.rows.map((r) => ({ ...r, lichSu: lichSu.has(r.attemptId) })) } : sheet.ft;
  /* RC11 (H1): em của việc "Nhập điểm MT cũ" lượt này — CHÍNH hàm sinh việc (`mtLichSuChuaNhap`), web lọc "MT cũ" theo đây (cả lượt MT cũ, em đã thi thật…).
     +1 câu, chỉ ở lượt có MT cũ. */
  const emMtCu = m.loai === 'mt' && m.so && (luot.lichSu || lichSu.size) ? mtLichSuChuaNhap(p, { classIds: [classId], daKiemLop: true })[0]?.luot.find((l) => l.so === m.so)?.emIds ?? [] : [];
  return { ...sheet, ft, luot, chuaCoLich, emMtCu };
}

/**
 * Lớp của trang Test › "Điểm theo lớp": cùng phạm vi đọc với `requireXemLuotCham` qua `scopeFor(ATTEMPT_VIEW)` +
 * `classScopeSql` (GV/GVCN: lớp được phân công; QL: lớp chi nhánh) + lớp FT GV Speaking chấm S chéo (`lopFtChoGvSpeaking`)
 * — như Lịch Test.
 */
export function lopCuaToi(p: Principal, today: string = demoToday()): { classId: number; classCode: string; mode: CheDo; branchId: number; oTrong: number }[] {
  const scope = scopeXemLuotCham(p);
  if (scope.none) return [];
  const cs = classScopeSql(scope);
  const lop = (db().prepare(`SELECT c.id, c.code, c.programme_code, c.branch_id FROM classes c WHERE ${cs.sql} AND c.status = 'active'`)
    .all(...cs.params) as any[]).sort((a, b) => soSanhLop({ code: a.code }, { code: b.code }));
  const tt = tomTatLop(lop.map((c) => c.id as number), today);
  return lop.map((c) => ({
    classId: c.id as number, classCode: c.code as string, mode: cheDoCua(c.programme_code), branchId: c.branch_id as number,
    oTrong: tt.get(c.id)!.reduce((n, l) => n + l.oTrong, 0),
  }));
}
