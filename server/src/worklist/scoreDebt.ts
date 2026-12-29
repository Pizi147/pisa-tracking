import { DS_JSON, db, theoLoJson } from '../db.ts';
import { LUOT_TINH_NO_SQL, baiQuaHan30, boMonLich, conPhaiNhap, laChamCheo, boMonTheoLuot, daGhiLuot } from '../../../shared/domain/index.ts';
import { GV_CON_DAY_SQL, activeAt, bangLop, boXemConViec, giuOCu, khopMon, laGvSpeaking, phanCongDaNap, type Principal } from '../permissions.ts';
import { KHOA_CHAM_GIAO, ghiDeHieuLuc, nguoiXemGoc } from './ghiDe.ts';
import { docBundle, loadBundle, regularSkillViews, skillCells } from '../fasttrack/attempts.ts';
import { pendingMovesFor } from '../fasttrack/absence.ts';
import { lan } from '../classes/dongHocVien.ts';
import { scoringModeOf } from '../fasttrack/skillSchedule.ts';
import { LT_DONG_SQL } from '../fasttrack/loTrinhDong.ts';
import { allProgrammes } from '../normal/regular.ts';
import { LOP_CON_VIEC_SQL, LUOT_HIEN_TAI_SQL, QUAY_LAI_SQL, oConNoKhiDung } from '../students/tamDung.ts';
import { goiY, nho, nhoTheoBang, nhoTheoId } from '../platform/nguCanhRequest.ts';
import { nguoiPcLuc, type DongPc } from '../phanTich/luatBai.ts';

/**
 * Ô ĐIỂM CÒN NỢ — một ô = một kỹ năng một lượt, tuần thi đã bắt đầu, người được phân công chưa nhập (S12 + đặc tả §6).
 *
 * KHÔNG tự đếm. Đi qua ĐÚNG hàm mà bảng chấm dùng để vẽ ô: `skillCells` (FT — band, dấu "-", cặp W1/W2) và `regularSkillViews`
 * (lớp thường — số câu đúng, hạn thứ Tư tuần sau tuần thi của CHÍNH môn đó — T19). Trước đây bảng chi nhánh tự viết một câu SQL "ước lượng thô":
 * lớp thường không bao giờ có `band` nên mọi môn treo mãi, hạn tính kiểu FT, và ô "-" bị loại mà không xét cặp W1/W2.
 *
 * `branchIds = null` là không lọc; `[]` là phạm vi rỗng → rỗng (hợp đồng số liệu, luật 3).
 */
/** `userId` null = môn CHƯA PHÂN CÔNG giáo viên — vẫn là nợ (PR-UXF-a Q8: không giấu nợ; bảng Theo giáo viên có hàng "Chưa phân công"). */
export type DebtCell = { attemptId: number; classId: number; skill: string; userId: number | null; overdue: boolean;
  /** PR-VAI-a (Q24): hạn nhập của ô — cột Hạn "quá hạn a–b ngày" ở Cần xử lý đọc từ chính tập này. */
  han: string | null;
  /** T18 (PR-LT3): Speaking Mock — `userId` null nhưng KHÔNG phải "chưa phân công": không nợ của GVBM S / GVCN, QL vẫn thấy ở chỉ số quá hạn. */
  chamCheo?: boolean;
  /** OV-13o: tuần thi của ô (ô chấm chéo; N225: mọi ô khi gọi `noDiemKemTuan`) — `canChamCheo` lọc bài đã tới lượt chấm như Công việc. */
  tuanThi?: string | null;
  /** N480 ⑥: ô quá 30 ngày (`baiQuaHan30`) — không còn là nợ ở đâu, trừ Phân tích. */
  quaMoc?: true };


/**
 * PR-Dọn (Q13): MỘT luật phân công cho "người giữ việc" (Nợ điểm), "GV chấm" (Lịch Test) và "người khác" (Công việc) — phân công
 * `active`, đang hiệu lực tại `ngay`; nhiều dòng cùng (lớp, môn) thì dòng `id` nhỏ nhất thắng (như `teacherOf` cũ). Khoá `lớp|môn`.
 */
export function phanCongDangHieuLuc(classIds: readonly number[], ngay: string): Map<string, NguoiPc> {
  const out = new Map<string, NguoiPc>();
  /* TL-VIEC: Công việc đã nạp mọi phân công một câu — lọc đúng WHERE dưới. */
  const da = phanCongDaNap();
  if (da) {
    const lop = new Set(classIds);
    for (const r of da) {
      if (!lop.has(r.classId) || r.skill === null || !activeAt(r, ngay)) continue;
      const k = `${r.classId}|${r.skill}`;
      if (!out.has(k)) out.set(k, { userId: r.userId, ten: r.ten, tu: r.effectiveFrom });
    }
    return themKhoaW(out);
  }
  /* TD4: nhớ theo lớp trong request GET — Công việc gọi lại cùng tập lớp (danh sách lượt, "Tất cả", người giữ kết quả PA). */
  const theoLop = nhoTheoId(`pc:${ngay}:`, [...new Set(classIds)], (thieu) => {
    const m = new Map<number, any[]>();
    theoLoJson(thieu, (json) => {
      for (const r of db()
        .prepare(`SELECT ta.id, ta.class_id, ta.skill, ta.user_id, u.full_name, ta.effective_from FROM teacher_assignments ta JOIN users u ON u.id = ta.user_id
                   WHERE ta.class_id IN (${DS_JSON}) AND ta.status = 'active' AND ta.skill IS NOT NULL
                     AND ta.effective_from <= ? AND (ta.effective_to IS NULL OR ta.effective_to >= ?) ORDER BY ta.id`)
        .all(json, ngay, ngay) as any[]) (m.get(r.class_id) ?? m.set(r.class_id, []).get(r.class_id)!).push(r);
    });
    return m;
  });
  for (const r of [...theoLop.values()].flat().sort((a, b) => a.id - b.id)) {
    const k = `${r.class_id}|${r.skill}`;
    if (!out.has(k)) out.set(k, { userId: r.user_id, ten: r.full_name, tu: r.effective_from });
  }
  return themKhoaW(out);
}
type NguoiPc = { userId: number; ten: string; tu: string };
/** SUA-N71 (P2-5): lớp thường phân công MỘT môn `writing`, MT0 chấm hai ô W1 / W2 (như `hasAssignment`) — khoá `lớp|writing1`, `lớp|writing2` theo dòng `writing`. */
function themKhoaW(m: Map<string, NguoiPc>): Map<string, NguoiPc> {
  for (const [k, v] of [...m]) {
    if (!k.endsWith('|writing')) continue;
    for (const o of ['writing1', 'writing2']) if (!m.has(`${k.slice(0, -7)}${o}`)) m.set(`${k.slice(0, -7)}${o}`, v);
  }
  return m;
}

/**
 * N71 · Q2 (chủ SP 25/11): NGƯỜI GIỮ một ô ĐÃ THI = người được phân công lớp × môn LÚC THI (thứ Hai tuần thi `tuan`) — đổi GV "Ngay hôm nay" / bỏ phân công
 * sau tuần thi không chuyển bài chưa chấm sang người mới. Ô chưa tới tuần thi, người hiện tại đã nhận từ trước tuần thi, hoặc lúc thi không ai được phân
 * công → người đang hiệu lực hôm nay (`phanCongDangHieuLuc`, như cũ). Dòng đã kết thúc chỉ đọc khi cần (đa số ô: 0 câu thêm). Cùng luật ngày của sổ nghĩa vụ
 * (`nguoiPcLuc`: ngày đổi — người mới). Nợ điểm, Công việc ("Của GV", "của tôi"), Lịch Test, quyền nhập đi qua đây.
 */
export function nguoiGiuO(classIds: readonly number[], today: string): (classId: number, skill: string, tuan: string | null | undefined) => NguoiPc | null {
  const f = nguoiVaLuaChon(classIds, today);
  return (classId, skill, tuan) => f(classId, skill, tuan).giu;
}
/**
 * N225 (chủ SP 17/12): ô đã thi mà GV lúc thi ≠ GV đang dạy môn → chọn được người chấm cả nhóm (lớp × môn × tuần thi). null = không có lựa chọn
 * (chưa thi, cùng một người, lúc thi không ai / hôm nay không ai dạy môn). `theoDangDay` = có dòng `doi_nguoi_cham` (nhóm theo người đang dạy).
 */
export type LuaChonCham = { lucThi: NguoiPc; dangDay: NguoiPc; theoDangDay: boolean };
export function luaChonCham(classIds: readonly number[], today: string): (classId: number, skill: string, tuan: string | null | undefined) => LuaChonCham | null {
  const f = nguoiVaLuaChon(classIds, today);
  return (classId, skill, tuan) => f(classId, skill, tuan).lc;
}
/** N225: khoá môn của nhóm — lớp thường phân công MỘT môn `writing` nên ô W1 / W2 gộp `writing`; FT phân công W1 / W2 riêng (giữ nguyên). 0 câu (`bangLop`). */
export const monNhomCham = (classId: number, skill: string): string =>
  (/^writing[12]$/.test(skill) && bangLop().get(classId)?.isFastTrack === false ? 'writing' : skill);
/** N225: người giữ ô + lựa chọn đổi người chấm trong MỘT lượt tính (sổ nghĩa vụ cần cả hai). */
export function nguoiVaLuaChon(classIds: readonly number[], today: string): (classId: number, skill: string, tuan: string | null | undefined) => { giu: NguoiPc | null; lc: LuaChonCham | null } {
  const nay = phanCongDangHieuLuc(classIds, today);
  let cu: Map<string, (DongPc & { ten: string })[]> | null = null;
  let doi: Map<number, { mon: string; tuan: string }[]> | null = null;
  return (classId, skill, tuan) => {
    const hienTai = nay.get(`${classId}|${skill}`) ?? null;
    const t = tuan ? tuan.slice(0, 10) : null;
    if (!t || t > today || (hienTai && hienTai.tu.slice(0, 10) <= t)) return { giu: hienTai, lc: null };
    cu ??= phanCongDaKetThuc(classIds);
    const ds = [...(cu.get(`${classId}|${skill}`) ?? []), ...(/^writing[12]$/.test(skill) ? cu.get(`${classId}|writing`) ?? [] : [])];
    const g = nguoiPcLuc(ds, t);
    if (g == null) return { giu: hienTai, lc: null };
    const lucThi = { userId: g, ten: ds.find((x) => x.gv === g)!.ten, tu: '' };
    if (!hienTai || hienTai.userId === g) return { giu: lucThi, lc: null };
    /* N225: chỉ nhánh "lúc thi ≠ đang dạy" đọc bảng — một câu cho cả tập lớp, nhớ theo request (quên khi ghi bảng). */
    doi ??= nhoTheoId('doi-cham:', [...new Set(classIds)], (thieu) => {
      const m = new Map<number, { mon: string; tuan: string }[]>();
      theoLoJson(thieu, (json) => {
        for (const r of db().prepare(`SELECT class_id, mon, tuan FROM doi_nguoi_cham WHERE class_id IN (${DS_JSON})`).all(json) as any[])
          (m.get(r.class_id) ?? m.set(r.class_id, []).get(r.class_id)!).push({ mon: r.mon, tuan: r.tuan });
      });
      return m;
    }, ['doi_nguoi_cham']);
    const mon = monNhomCham(classId, skill);
    const theoDangDay = !!doi.get(classId)?.some((r) => r.mon === mon && r.tuan === t);
    return { giu: theoDangDay ? hienTai : lucThi, lc: { lucThi, dangDay: hienTai, theoDangDay } };
  };
}
/**
 * N71 · Q2: ô (lớp, môn, tuần thi) có là VIỆC của `p` không. `nay` = luật cũ (`mySkills` — phân công hôm nay). Chỉ hỏi người lúc thi (`laNguoiGiuO`) khi
 * ô đã thi mà `p` là GV cũ của môn đó (`phanCongCu`) hoặc nhận lớp SAU tuần thi — còn lại giữ `nay` (0 câu thêm). GV cũ: ô thi sau ngày đổi không là của họ.
 */
export function oCuaToi(p: Principal, classId: number | null | undefined, skill: string, tuan: string | null | undefined, today: string, nay: boolean): boolean {
  const t = tuan ? tuan.slice(0, 10) : null;
  if (!classId || !t || t > today) return nay;
  const cu = !!p.phanCongCu?.some((a) => a.classId === classId && khopMon(a.skill, skill));
  if (!nay && !cu) return false;
  if (!cu && !p.assignments.some((a) => a.classId === classId && khopMon(a.skill, skill) && activeAt(a, today) && a.effectiveFrom.slice(0, 10) > t)) return nay;
  return laNguoiGiuO(p, classId, skill, t, today);
}
/** P2-4: người giữ ô nhớ theo request — cả request GHI (`nhoTheoBang`: quên khi ghi vào phân công / tài khoản / vai / lớp): lưới, đường ghi nhiều ô không đọc lại. */
export function laNguoiGiuO(p: Principal, classId: number, skill: string, tuan: string, today: string): boolean {
  return nguoiGiuOId(classId, skill, tuan, today) === p.userId;
}
function nguoiGiuOId(classId: number, skill: string, tuan: string, today: string): number | null {
  const tap = goiY('lop-giu-o');   // PR-21b: danh sách lượt đặt — một câu phân công cũ / đổi người chấm cho cả tập (nhớ theo lớp)
  return nhoTheoBang(['teacher_assignments', 'users', 'user_roles', 'roles', 'classes', 'doi_nguoi_cham'], `giu-o:${classId}|${skill}|${tuan.slice(0, 10)}|${today}`,
    () => nguoiGiuO(tap.includes(classId) ? [...tap] : [classId], today)(classId, skill, tuan)?.userId ?? null);
}

/**
 * Đợt 7 · Việc 2 (N287 ③): NGƯỜI ĐƯỢC GIAO việc Nhập điểm — ghi đè `viec_khoa` loai `cham` (`ghiDe.ts`), khoá `score:{lớp}|{bài}|p{đợt}|u{người giữ theo luật}`.
 * Tra theo ô: (lớp, bài, tuần thi, người giữ theo luật) → người được giao; null = không giao (ô theo luật như cũ). Dùng chung cho Nợ điểm, sổ nghĩa vụ, tên người
 * làm môn, quyền nhập (`duocGiaoO`). Đọc ghi đè cùng câu của Công việc (`ghiDeHieuLuc`, nhớ theo request) + một câu tuần của các đợt khi có giao.
 */
type GiaoCham = { id: number; ten: string | null };
export function giaoCham(): { o: (classId: number, kind: string | null | undefined, tuan: string | null | undefined, luat: number | null) => GiaoCham | null; lop: (uid: number, classId: number) => boolean } {
  /* Nhớ cả request ghi (đường ghi nhiều ô hỏi từng ô — K18): quên khi ghi `viec_khoa` / tài khoản / vai / đợt. */
  const m = nhoTheoBang(['viec_khoa', 'users', 'user_roles', 'report_periods'], 'giao-cham', () => {
    const ds = [...ghiDeHieuLuc().values()].flatMap((g) => { const k = g.loai === 'cham' ? KHOA_CHAM_GIAO.exec(g.khoa) : null; return k ? [{ g, k }] : []; });
    const tuan = ds.length ? new Map((db().prepare(`SELECT id, week_start FROM report_periods WHERE id IN (SELECT value FROM json_each(?))`)
      .all(JSON.stringify([...new Set(ds.map((x) => Number(x.k[3])))])) as any[]).map((r) => [r.id as number, String(r.week_start).slice(0, 10)])) : new Map<number, string>();
    const o = new Map<string, GiaoCham>(), lop = new Set<string>();
    for (const { g, k } of ds) {
      const w = tuan.get(Number(k[3]));
      if (!w) continue;
      o.set(`${k[1]}|${k[2]}|${w}|${Number(k[4])}`, { id: g.pt, ten: g.ten });
      lop.add(`${g.pt}|${k[1]}`);
    }
    return { o, lop };
  });
  return {
    /* Môn chưa phân công: dòng "Tất cả" đứng tên Head chi nhánh của lớp (`gomBaiChuaCham` · `headCn`) → khoá `u{Head}`, không `u0`. */
    o: (classId, kind, tuan, luat) => (m.o.size && tuan ? m.o.get(`${classId}|${kind ?? 'mock'}|${tuan.slice(0, 10)}|${luat ?? nguoiXemGoc(bangLop().get(classId)?.branchId ?? null) ?? 0}`) ?? null : null),
    lop: (uid, classId) => m.lop.has(`${uid}|${classId}`),
  };
}
/** N550: GV cũ còn bài PHẢI chấm ở lớp = còn việc chấm ở Công việc (`scoreDebtCells`): bài đã chuyển (N225), giao người khác (N287), quá 30 ngày (N484) thì không. Tính một lần cho mọi lớp cũ. */
export const conBaiCham = (p: Principal, classId: number, today: string): boolean => nho(`con-bai-cham:${p.userId}:${today}`, () => {
  const lop = [...new Set((p.xemTam ?? []).filter((x) => x.conViec === 'cham').map((x) => x.classId))];
  return new Set(lop.length ? scoreDebtCells(boXemConViec(p), today, null, lop).filter((c) => c.userId === p.userId).map((c) => c.classId) : []);
}).has(classId);
/**
 * 40a-1: GV của từng cột ở lưới trang Test = người giữ ô lúc thi, hoặc người được giao việc Nhập điểm; `null` = chưa có GV. Các hàng khác người (đổi GV giữa hai
 * tuần) → không ghi cột đó. Speaking chấm chéo: không ghi, đã có ô "GV chấm S".
 */
export function gvTheoCot(classId: number, cacO: readonly { mon: string; tuan: string | null | undefined; kind: string }[], today: string): Record<string, { id: number; ten: string } | null> {
  if (!cacO.length) return {};
  const giu = nguoiGiuO([classId], today), giao = giaoCham(), cot = new Map<string, Map<number, { id: number; ten: string } | null>>(), da = new Set<string>();
  for (const { mon, tuan, kind } of cacO) {
    const k = `${mon}|${tuan ?? ''}|${kind}`;
    if (da.has(k) || laChamCheo(kind, mon)) continue;
    da.add(k);
    const luat = giu(classId, mon, tuan), g = giao.o(classId, kind, tuan, luat?.userId ?? null);
    (cot.get(mon) ?? cot.set(mon, new Map()).get(mon)!).set(g?.id ?? luat?.userId ?? 0, g ? { id: g.id, ten: g.ten ?? '' } : luat ? { id: luat.userId, ten: luat.ten } : null);
  }
  return Object.fromEntries([...cot].filter(([, ai]) => ai.size === 1).map(([mon, ai]) => [mon, [...ai.values()][0]]));
}
/** Đợt 7 · Việc 2: `p` là người được giao việc Nhập điểm chứa ô (lớp, môn, tuần thi, bài) — không gồm ô chấm chéo. 0 câu khi `p` không được giao gì ở lớp. */
export function duocGiaoO(p: Principal, classId: number, skill: string, tuan: string | null | undefined, kind: string | null | undefined, today: string): boolean {
  const g = giaoCham();
  if (!tuan || !g.lop(p.userId, classId) || laChamCheo(kind ?? 'mock', skill)) return false;
  return g.o(classId, kind, tuan, nguoiGiuOId(classId, skill, tuan, today))?.id === p.userId;
}
/**
 * Quyền nhập MỘT ô của người giữ KHÔNG qua phân công hôm nay — GV cũ giữ ô lúc thi (N71 · Q2: `giuOCu` + `oCuaToi`) hoặc người được giao việc Nhập điểm (Đợt 7).
 * Lưới FT / lớp thường (`canEdit` từng ô) và đường ghi (`scoreEditPath`) cùng hàm này.
 */
export function giuOGhi(p: Principal, classId: number, skill: string, tuan: string | null | undefined, today: string, kind: string | null | undefined): boolean {
  return (giuOCu(p, classId, skill) && oCuaToi(p, classId, skill, tuan, today, false)) || duocGiaoO(p, classId, skill, tuan, kind, today);
}
/**
 * N484 (Đợt 41a): `p` vốn là người chấm một ô "chưa chấm" (quá 30 ngày) — GV cũ giữ ô lúc thi (dòng phân công đã rời `phanCongCu` vì lượt hết ô chờ), hoặc GV Speaking
 * với MT0 lớp thường (kể cả lớp đã kết thúc; cùng phạm vi `laGvSpeakingSua`). CHỈ hỏi khi đã biết ô mang dấu 3 và chưa có điểm; nơi chưa biết dùng `giuBaiQuaHan`.
 */
export function vaiGiuBaiQuaHan(p: Principal, o: { classId: number; skill: string; kind?: string | null; tuan: string | null | undefined }, today: string): boolean {
  if (o.skill === 'speaking' && o.kind === 'mt0') { const l = bangLop().get(o.classId); return !!l && !l.isFastTrack && l.branchId != null && laGvSpeaking(p, today); }
  return !!o.tuan && !!p.lopPcHet?.includes(o.classId) && !laChamCheo(o.kind ?? 'mock', o.skill) && laNguoiGiuO(p, o.classId, o.skill, o.tuan, today);
}
/** Các ô nhập của MỘT lượt mang dấu 3, chưa có điểm mà `p` vốn là người chấm (`vaiGiuBaiQuaHan`). Không có vai nào ở lớp → 0 câu; còn lại một câu. */
export function oQuaHanCuaToi(p: Principal, o: { classId: number | null; attemptId: number; kind?: string | null }, today: string): string[] {
  const { classId } = o;
  if (!classId || !(p.lopPcHet?.includes(classId) || (o.kind === 'mt0' && laGvSpeaking(p, today)))) return [];
  const ds = db().prepare(`SELECT o.value AS skill, pr.week_start AS tuan FROM attempt_skills k JOIN assessment_attempts a ON a.id = k.attempt_id LEFT JOIN report_periods pr ON pr.id = k.planned_period_id
      JOIN json_each(CASE WHEN k.skill = 'writing' AND a.kind IN ('mock', 'mt0', 'mtp') THEN '["writing1","writing2"]' ELSE json_array(k.skill) END) o
    WHERE k.attempt_id = ? AND a.class_id = ? AND a.status != 'cancelled' AND k.huy_vang = 3 AND k.sit_status = 'cancelled' AND k.required = 1
      AND NOT EXISTS (SELECT 1 FROM assessment_scores s WHERE s.attempt_id = k.attempt_id AND s.skill = o.value AND (s.band IS NOT NULL OR s.raw_score IS NOT NULL))`)
    .all(o.attemptId, classId) as { skill: string; tuan: string | null }[];
  return ds.filter((x) => vaiGiuBaiQuaHan(p, { classId, skill: x.skill, kind: o.kind, tuan: x.tuan }, today)).map((x) => x.skill);
}
/** Một ô (đường ghi điểm — `scoreEditPath`). Chấm xong ô có điểm → hết quyền. */
export const giuBaiQuaHan = (p: Principal, o: { classId: number; attemptId: number; skill: string; kind?: string | null }, today: string): boolean =>
  oQuaHanCuaToi(p, o, today).includes(o.skill);
/** Tuần thi (thứ Hai) của ô nhập `skill` ở lượt — dòng lịch của kỹ năng (W1 / W2 → `writing`), thiếu thì tuần của lượt (như `TUAN_O` của cờ ô chờ). */
export function tuanThiCuaO(attemptId: number, skill: string): string | null {
  const kn = /^writing[12]$/.test(skill) ? 'writing' : skill;
  /* `nho` (GET), không `nhoTheoBang`: `attempt_skills` có trigger ghi (nguCanhRequest) — request ghi đọc lại, chỉ khi người xem là GV cũ (`giuOCu`). */
  return nho(`tuan-thi-o:${attemptId}:${kn}`, () => (db().prepare(`SELECT COALESCE((SELECT MIN(kp.week_start) FROM attempt_skills k JOIN report_periods kp ON kp.id = k.planned_period_id
      WHERE k.attempt_id = a.id AND k.skill = ?), pr.week_start) AS t FROM assessment_attempts a LEFT JOIN report_periods pr ON pr.id = a.planned_period_id WHERE a.id = ?`)
    .get(kn, attemptId) as any)?.t ?? null);
}
/** Dòng phân công môn ĐÃ KẾT THÚC (`ended`) của các lớp — khoá `lớp|môn`. Nhớ theo lớp trong request GET. P1-1 (N69): chỉ người CÒN dạy ở chi nhánh
 *  của lớp (`GV_CON_DAY_SQL`) — GV đã nghỉ / xoá tài khoản / hết vai ở chi nhánh không giữ bài: ô về người đang hiệu lực, không có thì "chưa có người". */
function phanCongDaKetThuc(classIds: readonly number[]): Map<string, (DongPc & { ten: string })[]> {
  const theoLop = nhoTheoId('pc-ket-thuc:', [...new Set(classIds)], (thieu) => {
    const m = new Map<number, any[]>();
    theoLoJson(thieu, (json) => {
      for (const r of db().prepare(`SELECT ta.id, ta.class_id, ta.skill, ta.user_id, u.full_name, ta.effective_from, ta.effective_to FROM teacher_assignments ta
          JOIN users u ON u.id = ta.user_id WHERE ta.class_id IN (${DS_JSON}) AND ta.status = 'ended' AND ta.is_core = 0 AND ta.skill IS NOT NULL AND ta.effective_to IS NOT NULL
            AND ${GV_CON_DAY_SQL('ta')} ORDER BY ta.id`).all(json) as any[]) {
        (m.get(r.class_id) ?? m.set(r.class_id, []).get(r.class_id)!).push(r);
      }
    });
    return m;
  });
  const out = new Map<string, (DongPc & { ten: string })[]>();
  for (const r of [...theoLop.values()].flat()) {
    const k = `${r.class_id}|${r.skill}`;
    (out.get(k) ?? out.set(k, []).get(k)!).push({ id: r.id, gv: r.user_id, ten: r.full_name, tu: r.effective_from, den: r.effective_to ?? null });
  }
  return out;
}

/** TL-TQ: khoá nhớ — lượt nơi gọi muốn nạp cùng lô lịch + điểm với lượt nợ (`napTruocBang`); một lô thay hai. */
export const KEM_NO_DIEM = 'no-diem-kem';

/** `kemQuaHan30`: giữ cả ô quá 30 ngày — chỉ Phân tích (vẫn đếm là bài chưa làm, N81 (3)). Hai lối cùng một lần tính. */
export function scoreDebtCells(p: Principal, today: string, branchIds: number[] | null, classIds?: readonly number[], kemQuaHan30 = false): DebtCell[] {
  const ds = moiONo(p, today, branchIds, classIds);
  return kemQuaHan30 ? ds : ds.filter((c) => !c.quaMoc);
}
function moiONo(p: Principal, today: string, branchIds: number[] | null, classIds?: readonly number[]): DebtCell[] {
  if (Array.isArray(branchIds) && branchIds.length === 0) return [];
  /* SL1 (V2B-3): một lớp (Điểm theo lớp) — lọc ngay trong câu, không quét cả chi nhánh. */
  if (classIds) return nho(`no-diem-lop:${p.userId}:${today}:${classIds.join(',')}`, () => tinhNoDiem(p, today, branchIds, classIds));
  /* OV-15h1: nhớ trong request — Tổng quan QL đọc cùng tập nợ điểm ở "bài trễ chấm", "bài chưa có người chấm", Chưa điểm, Trễ chấm (một lần quét). */
  return nho(`no-diem:${p.userId}:${today}:${branchIds?.join(',') ?? '*'}`, () => tinhNoDiem(p, today, branchIds));
}
/** N225: ô nợ của các lớp KÈM tuần thi mọi ô — POST đổi người chấm đếm bài của nhóm lớp × môn × tuần (không nhớ: request ghi). */
export function noDiemKemTuan(p: Principal, today: string, classIds: readonly number[]): DebtCell[] {
  return tinhNoDiem(p, today, null, classIds, true).filter((c) => !c.quaMoc);
}
/** Lượt còn ô chờ điểm đã tới tuần thi — tập cha của nợ điểm (`tinhNoDiem`). */
function luotNoDiem(today: string, branchIds: number[] | null, classIds?: readonly number[]): any[] {
  const conn = db();
  /* PR-MT (M3, K4-01): MT lịch sử không bao giờ là nợ — bỏ từ câu SQL (phủ Theo giáo viên, bai-qua-han-nhap-diem, Tổng quan). */
  /* PR-UXF-a T65 → PR-S6F-a Q2: em không đang học (Tạm dừng, Kết thúc học, lưu trữ) không sinh nợ điểm. Hồ sơ HV vẫn hiện ô (đường riêng). */
  const where = [`a.status != 'cancelled'`, LOP_CON_VIEC_SQL('a', 'cl'), LUOT_HIEN_TAI_SQL('a', 's'), LUOT_TINH_NO_SQL('a')];   // LOP-CU: lớp kết thúc còn nợ vẫn là nợ
  const args: unknown[] = [];
  /* S5: chi nhánh giữ `?,?,…` (json_each làm `classes` bỏ idx_class_branch); danh sách lớp lọc thẳng trên lượt nên đổi được. */
  if (branchIds) { where.push(`cl.branch_id IN (${branchIds.map(() => '?').join(',')})`); args.push(...branchIds); }
  if (classIds) { where.push(`a.class_id IN (${DS_JSON})`); args.push(JSON.stringify(classIds)); }
  return conn
    .prepare(
      `SELECT a.*, pg.scoring_mode, cl.programme_code, rp.week_start AS period_start, rp.week_end AS period_end, rp.code AS period_code,
              s.archived_at AS hv_archived, ${QUAY_LAI_SQL('s.id')} AS hv_quay_lai,   -- Lưu trữ (chủ SP 26/11): HV dừng không nợ, quay lại không mở ô cũ (oConNoKhiDung)
              (SELECT cy.route FROM learning_cycles cy WHERE cy.id = a.cycle_id) AS route  -- OV-12b: kỳ vọng ô (skillCells) không hỏi lẻ từng lượt
         FROM assessment_attempts a
         JOIN classes cl ON cl.id = a.class_id
         JOIN students s ON s.id = a.student_id
         LEFT JOIN programmes pg ON pg.code = cl.programme_code
         LEFT JOIN report_periods rp ON rp.id = a.planned_period_id
        WHERE ${where.join(' AND ')}
          /*
           * LỌC TRƯỚC, CHỈ BỎ LƯỢT CHẮC CHẮN KHÔNG NỢ (TD7b): lượt còn ô chờ điểm mà tuần thi đã tới — cờ o_cho_tu (fasttrack/conOCho.ts, chỉ mục một phần
           * idx_attempt_o_cho) thay cho hai câu con tương quan trên điểm + lịch của MỌI lượt (trước: mọi lượt chưa đủ điểm từ đầu khoá đều bị nạp mỗi lần mở bảng chi nhánh).
           * Luật "còn nợ" vẫn nằm ở skillCells / regularSkillViews bên dưới — đây chỉ là tập cha an toàn (ô chờ ⊇ ô nợ).
           */
          AND a.o_cho_tu <= ? AND NOT ${LT_DONG_SQL('a')}   -- N198: lộ trình FT đã kết thúc không còn nợ điểm
        ORDER BY a.id`,   // thứ tự cố định (trước không có ORDER BY: phụ thuộc kế hoạch truy vấn, đổi theo chỉ mục)
    )
    .all(...args, today) as any[];
}
/** Đợt 28b (`docTruoc`): câu đọc của `scoreDebtCells` một lớp không chờ nhau. */
export function docNoDiemLop(p: Principal, today: string, classIds: readonly number[]): (() => unknown)[] {
  const ids = lan(() => luotNoDiem(today, null, classIds).map((r) => r.id as number)), khi = (f: () => unknown) => () => { if (ids().length) f(); };
  return [() => scoreDebtCells(p, today, null, classIds), ...docBundle(ids, true), khi(() => giaoCham()), khi(() => pendingMovesFor([]))];
}
/** Đợt 28b (`docTruoc`): như trên cho cả chi nhánh, trừ lịch + điểm — nơi gọi nạp chung lô với lượt của mình (`KEM_NO_DIEM`), `luot` = id các lượt nợ, đúng thứ tự. */
export function docNoDiemCn(today: string, branchIds: number[] | null): { luot: () => number[]; doc: (() => unknown)[] } {
  const rows = lan(() => (branchIds && !branchIds.length ? [] : luotNoDiem(today, branchIds))), khi = (f: () => unknown) => () => { if (rows().length) f(); };
  return { luot: () => rows().map((r) => r.id as number),
    doc: [rows, khi(() => nguoiGiuO([...new Set(rows().map((r) => r.class_id as number))], today)), khi(() => giaoCham()), khi(() => pendingMovesFor([]))] };
}
function tinhNoDiem(p: Principal, today: string, branchIds: number[] | null, classIds?: readonly number[], kemTuan = false): DebtCell[] {
  const rows = luotNoDiem(today, branchIds, classIds);
  if (!rows.length) return [];

  /* PR-UXF-a → PR-Dọn (Q13) → N71 · Q2: người giữ ô = phân công LÚC THI (`nguoiGiuO`; ô chưa thi / không đổi người: đang hiệu lực như cũ). */
  const giu = nguoiGiuO([...new Set(rows.map((r) => r.class_id as number))], today);
  /* Đợt 7 · Việc 2: ô có người được giao việc Nhập điểm → nợ của người được giao (không tính trùng cho người giữ theo luật). */
  const giao = giaoCham();
  const teacherOf = (classId: number, skill: string, tuan: string | null | undefined, kind: string | null) => {
    const luat = giu(classId, skill, tuan)?.userId ?? null;
    return giao.o(classId, kind, tuan, luat)?.id ?? luat;
  };

  const bundle = loadBundle([...rows.map((r) => r.id as number), ...nho<number[]>(KEM_NO_DIEM, () => [])], { boCase: true });   // TL-TQ: không dùng Case
  const programmes = allProgrammes();          // một lần cho cả bảng, không mỗi lượt một câu
  const out: DebtCell[] = [];
  for (const a of rows) {
    const scores = bundle.scores.get(a.id) ?? [];
    const skillRows = bundle.skillRows.get(a.id);
    if (scoringModeOf(a) === 'ratio') {
      const bo = boMonTheoLuot(boMonLich(a.programme_code, programmes.get(a.programme_code)?.skills), daGhiLuot(skillRows, scores), a.bo_mon);   // P13: bộ môn theo lượt
      const views = regularSkillViews(a, skillRows, scores, today, bo);
      for (const skill of bo) {
        const v = views.get(skill);
        if (!v || !conPhaiNhap(v) || !oConNoKhiDung(a.hv_archived, v.weekStart, a.hv_quay_lai)) continue;   // NHAP-DIEM-a: một luật
        out.push({ attemptId: a.id, classId: a.class_id, skill, userId: teacherOf(a.class_id, skill, v.weekStart, a.kind), overdue: v.overdue, han: v.deadline ?? null, ...(baiQuaHan30({ tuan: v.weekStart, han: v.deadline }, today) ? { quaMoc: true as const } : {}),
          ...(kemTuan ? { tuanThi: v.weekStart } : {}) });
      }
    } else {
      /* Không truyền `hoanTat` (R11) có chủ ý: nợ điểm đọc band/noShow/lịch, không đọc canEdit/khoa — đỡ 3 câu SQL. */
      for (const c of skillCells(p, a, scores, bundle.skips.get(a.id) ?? [], today, skillRows, undefined, undefined, true)) {   // TD-HVL: chỉ đếm
        if (!conPhaiNhap({ required: c.required, scored: c.xong, noShow: c.noShow !== null, progress: c.progress })) continue;
        if (!oConNoKhiDung(a.hv_archived, c.weekStart, a.hv_quay_lai)) continue;
        const chamCheo = laChamCheo(a.kind, c.skill);
        out.push({ attemptId: a.id, classId: a.class_id, skill: c.skill, userId: chamCheo ? null : teacherOf(a.class_id, c.skill, c.weekStart, a.kind),
          overdue: c.overdue, han: c.deadline ?? null, ...(baiQuaHan30({ tuan: c.weekStart, han: c.deadline }, today) ? { quaMoc: true as const } : {}), ...(chamCheo ? { chamCheo, tuanThi: c.weekStart } : kemTuan ? { tuanThi: c.weekStart } : {}) });
      }
    }
  }
  return out;
}
