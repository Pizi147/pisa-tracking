/**
 * SỔ NGHĨA VỤ (chủ SP 09/11 — spec `docs/superpowers/specs/2026-11-09-so-nghia-vu-design.md`, plan `docs/superpowers/plans/2026-11-09-so-nghia-vu.md`).
 * Mỗi bài phải chấm / việc có hạn = một dòng `nghia_vu`. Tệp này TÍNH dòng từ dữ liệu gốc bằng chính hàm luật đang có (`skillCells`,
 * `regularSkillViews`, `mocTreNhapDiem`, `kyNangPhuTrach`, `luatBai.ts`) rồi ghi sổ (`ghiSo`). Trạng thái (Đúng hạn / Làm muộn / Chưa làm) tính lúc đọc.
 */
import { DS_JSON, db, docTruocGhi, ghiNhe, henTruocCommit } from '../db.ts';
import { demoToday, getConfig } from '../demoConfig.ts';
import { diemCuaLuot, loadBundle, regularSkillViews, skillCells } from '../fasttrack/attempts.ts';
import { loadSkillRows, scoringModeOf } from '../fasttrack/skillSchedule.ts';
import { assessedSkillOf } from '../fasttrack/scoring.ts';
import { allProgrammes } from '../normal/regular.ts';
import { pendingMovesFor } from '../fasttrack/absence.ts';
import { mocTreNhapDiem } from '../platform/week.ts';
import { LOP_CON_VIEC_SQL, LUOT_CON_KE_HOACH_SQL, LUOT_LO_TRINH_CUOI_SQL, QUAY_LAI_SQL, khoangTamDung, oConNoKhiDung } from '../students/tamDung.ts';
import { giaoCham, nguoiVaLuaChon } from '../worklist/scoreDebt.ts';
import { layMoc, trongBoNho } from '../platform/nguCanhRequest.ts';
import type { MocHeThong } from '../platform/mocHeThong.ts';
import { lopDayDu, type Principal } from '../permissions.ts';
import { boMonLich, boMonTheoLuot, daGhiLuot, kyNangPhuTrach, laChamCheo } from '../../../shared/domain/index.ts';
import { dangHocLuc, lopLucThi, nguoiPcLuc, nguoiPcSau, type DongPc, type GhiDanh } from './luatBai.ts';
import { myWork, type WorkItem } from '../worklist/mywork.ts';
import { nghiaVuKetQuaPa, parseObligation, type CtNghiaVuPa } from '../worklist/metrics.ts';
import { khoaLanThemPa } from './lanThemPa.ts';
import { chotNguoiXong, chuLucTheoSuKien, viecXongCn, type ViecXong } from './viecDaXong.ts';
import { VIEC_CO_HAN, quanLyCn, quanLyNhieuCn } from './viecCoHan.ts';
import { LA_CASE_MT } from '../cases/sosState.ts';
import { nghiaVuBcPh } from '../classes/xuatBaoCaoPh.ts';
import { KHOA_MOC_BC_PH_VIEC_GV } from '../migrate/prBcPhViecGv.ts';

/** Một dòng sổ (chưa có trạng thái — trạng thái so `han` với hôm nay lúc đọc). */
export type DongNv = {
  /** `bcph` (N231): Báo cáo PH của (người, lớp, đợt) — loại riêng: không vào quá hạn / tự đóng 30 ngày của việc; số Việc (Phân tích GV, hồ sơ GV) đếm cùng `viec` (N234, `docKy`). */
  loai: 'bai' | 'viec' | 'bcph'; kieu: string; khoa: string; chiNhanh: number; lop: number | null; hocVien: number | null;
  /** Người chịu trách nhiệm (spec 1.2); null = chưa phân công, hoặc S chéo chưa ai nhận (`sCheo`). */
  nguoi: number | null; sCheo: boolean;
  /** Phân công lấy từ dòng hiệu lực SAU hạn (phân công nhập muộn — spec 1.2 a). */
  pcNhapSau: boolean;
  /** Hạn hiện tại (bài: mốc trễ `mocTreNhapDiem`); null = ô không còn hạn (huỷ, MT lịch sử). */
  han: string | null;
  /** Bài: Thứ Hai tuần thi (mốc W4 OCT xét theo tuần thi — spec 1.6); việc: null. */
  tuan: string | null;
  xongLuc: string | null; nguoiLam: number | null;
  /** Mã lý do không tính (spec 1.4): vang · dau-tru · huy · cho-doi · lich-su · nghi-truoc-han · nguoi-ngoai · khong-ghi-nguoi-cham
   *  · khong-con-viec (N46 · N71: Công việc không còn giữ ô chưa xong — lộ trình cũ / đã có KQ thi thật / lớp kết thúc). */
  khongTinh: string | null;
};

export const khoaBai = (attemptId: number, skill: string) => `bai:${attemptId}:${skill}`;

/** Người xem "hệ thống" cho `skillCells` (chỉ cần tiến độ / hạn / dấu "-", không cần quyền sửa ô). */
const HE_THONG: Principal = { userId: 0, code: '', fullName: '', title: null, roleKeys: [], assignments: [], grants: [] };

const KHONG_TINH_TIEN_DO: Record<string, string> = { cancelled: 'huy', lich_su: 'lich-su', absent: 'vang', reschedule_pending: 'cho-doi' };

/** Mọi ô BẮT BUỘC có tuần thi của một lượt (spec 1.1 · 1.2 · 1.4). */
export function tinhBai(attemptId: number): DongNv[] {
  return tinhBaiNhieu([attemptId]).get(attemptId) ?? [];
}

const docGhiDanh = (sids: readonly number[]): any[] => db().prepare(
  `SELECT student_id, class_id, substr(started_at, 1, 10) AS tu, substr(ended_at, 1, 10) AS den FROM enrollments WHERE student_id IN (${DS_JSON})`).all(JSON.stringify(sids)) as any[];

/** Đợt 21: các hàm đọc mà lần ghi sổ một lượt sẽ gọi trước COMMIT — nơi ghi điểm gửi trước (`docKhiMo`, db.ts). */
export const docChoSoNghiaVu = (attemptId: number, studentId: number): (() => unknown)[] =>
  [() => tinhBaiNhieu([attemptId]), () => docGhiDanh([studentId]), () => khoangTamDung([studentId])];

/** Như `tinhBai` cho nhiều lượt — nạp theo lô (lượt, điểm, lịch, ghi danh, tạm dừng, phân công, lớp): số câu không theo số lượt. */
export function tinhBaiNhieu(ids: readonly number[]): Map<number, DongNv[]> {
  /* Bộ nhớ tạm cho lời gọi (đề nghị dời, quyền theo lớp… `skillCells` hỏi mỗi lượt) — trong request ghi `nho` không mở, không có thì mỗi lượt một câu. */
  return trongBoNho(() => {
  const out = new Map<number, DongNv[]>();
  if (!ids.length) return out;
  const conn = db();
  const rows = conn.prepare(
    `SELECT a.*, pg.scoring_mode, cl.programme_code, rp.week_start AS period_start, rp.week_end AS period_end, rp.code AS period_code,
            (SELECT cy.route FROM learning_cycles cy WHERE cy.id = a.cycle_id) AS route,
            s.status AS hv_status, s.finished_at AS hv_finished, s.archived_at AS hv_archived, ${QUAY_LAI_SQL('s.id')} AS hv_quay_lai,
            /* N46 · N71 (rà 25/11): CÙNG bộ lọc Công việc / nợ điểm (scoreDebt.ts) — lượt lộ trình cũ, lượt chưa làm của lộ trình đã có KQ thi thật,
               lượt lớp đã kết thúc không còn sinh việc (LOP_CON_VIEC_SQL): ô chưa xong không còn là việc → không tính "Chưa làm". */
            (${LOP_CON_VIEC_SQL('a', 'cl')} AND ${LUOT_LO_TRINH_CUOI_SQL('a')} AND ${LUOT_CON_KE_HOACH_SQL('a')}) AS con_viec
       FROM assessment_attempts a JOIN classes cl ON cl.id = a.class_id JOIN students s ON s.id = a.student_id
       LEFT JOIN programmes pg ON pg.code = cl.programme_code LEFT JOIN report_periods rp ON rp.id = a.planned_period_id
      WHERE a.id IN (${DS_JSON})`,
  ).all(JSON.stringify(ids)) as any[];
  if (!rows.length) return out;
  const today = demoToday();
  const sids = [...new Set(rows.map((r) => r.student_id as number))];
  /* Đợt 21, 28a: câu đọc không chờ nhau đi một lượt (chỉ trong giao dịch gộp; câu đã gửi trước thì không gửi lại). */
  const luotCo = rows.map((r) => r.id as number);
  docTruocGhi([() => loadSkillRows(luotCo), () => diemCuaLuot(luotCo), () => loadBundle(luotCo, { boCase: true }), () => allProgrammes(), () => docGhiDanh(sids), () => lopDayDu(), () => khoangTamDung(sids), () => giaoCham(),
    () => pendingMovesFor(luotCo)]);
  const bundle = loadBundle(rows.map((r) => r.id as number), { boCase: true });
  const programmes = allProgrammes();
  const ghiDanh = new Map<number, GhiDanh[]>();
  for (const e of docGhiDanh(sids)) (ghiDanh.get(e.student_id) ?? ghiDanh.set(e.student_id, []).get(e.student_id)!).push({ lop: e.class_id, tu: e.tu, den: e.den });
  const lopCo = [...new Set([...rows.map((r) => r.class_id as number), ...[...ghiDanh.values()].flat().map((g) => g.lop)])];
  const lop = new Map<number, { cn: number; ct: string | null }>();
  const bangLopNho = lopDayDu();   // TOC-PUT: bảng lớp đã nhớ (tiến trình / request) thay một câu mỗi lần ghi sổ
  for (const id of lopCo) { const c = bangLopNho.get(id); if (c) lop.set(id, { cn: c.branch_id, ct: c.programme_code ?? null }); }
  /* Phân công theo ô `lớp|kỹ năng` — chỉ kỹ năng (GVCN không giữ bài). Cả dòng đã kết thúc: gán người theo ngày. */
  const pc = new Map<string, DongPc[]>();
  const docPc = () => conn.prepare(`SELECT id, user_id, class_id, skill, effective_from, effective_to FROM teacher_assignments
      WHERE class_id IN (${DS_JSON}) AND status IN ('active', 'ended') AND skill IS NOT NULL`).all(JSON.stringify(lopCo)) as any[];
  docTruocGhi([docPc, () => nguoiVaLuaChon(lopCo, today)]);
  for (const a of docPc()) {
    const k = `${a.class_id}|${a.skill}`;
    (pc.get(k) ?? pc.set(k, []).get(k)!).push({ id: a.id, gv: a.user_id, tu: a.effective_from, den: a.effective_to ?? null });
  }
  const tamDung = khoangTamDung(sids);
  const giu = nguoiVaLuaChon(lopCo, today);
  const giao = giaoCham();   // N225: cùng lượt tính trả cả lựa chọn đổi người chấm (ô đã xong của nhóm đã chuyển)
  for (const a of rows) {
    const scores = bundle.scores.get(a.id) ?? [];
    const skillRows = bundle.skillRows.get(a.id);
    const o: { skill: string; weekStart: string | null; deadline: string | null; progress: string; noShow: boolean }[] = [];
    if (scoringModeOf(a) === 'ratio') {
      const bo = boMonTheoLuot(boMonLich(a.programme_code, programmes.get(a.programme_code)?.skills), daGhiLuot(skillRows, scores), a.bo_mon);
      const views = regularSkillViews(a, skillRows, scores, today, bo);
      for (const skill of bo) { const v = views.get(skill); if (v?.required) o.push({ skill, weekStart: v.weekStart, deadline: v.deadline, progress: v.progress, noShow: false }); }
    } else {
      for (const x of skillCells(HE_THONG, a, scores, bundle.skips.get(a.id) ?? [], today, skillRows)) {
        if (x.required) o.push({ skill: x.skill, weekStart: x.weekStart, deadline: x.deadline, progress: x.progress, noShow: x.noShow !== null });
      }
    }
    const ds: DongNv[] = [];
    for (const x of o) {
      if (!x.weekStart) continue;   // chưa xếp tuần: chưa là nghĩa vụ
      const tuan = x.weekStart.slice(0, 10);
      const l = lopLucThi(ghiDanh.get(a.student_id) ?? [], tuan, a.class_id);
      const li = lop.get(l) ?? lop.get(a.class_id)!;
      const row = scores.find((s: any) => s.skill === x.skill) as any;
      /* NHAP-DIEM-a: ô xoá điểm giữ `nhap_dau_ngay` (nhập lại không tính muộn) — chỉ ô CÒN điểm mới là xong. */
      const xongLuc = row && (row.band != null || row.raw_score != null) ? row.nhap_dau_ngay ?? null : null;
      const cheo = laChamCheo(a.kind, x.skill);
      /* N71 · Q2 (chủ SP 25/11): người chịu bài = phân công LÚC THI (thứ Hai tuần thi) — cùng luật `nguoiGiuO` của Công việc (thay "lúc hạn").
         Lưu trữ (chủ SP 26/11): ô chưa xong của em đang Lưu trữ / thi trước tuần em quay lại học không tính (`oConNoKhiDung`, như nợ điểm). */
      let nguoi: number | null = null, pcNhapSau = false;
      if (cheo) nguoi = xongLuc ? row?.examiner_user_id ?? null : null;
      else {
        /* SUA-N71 (P2-5): MT0 lớp thường — ô W1 / W2 thuộc phân công `writing` của lớp (như `hasAssignment`). */
        const ks = [...kyNangPhuTrach(li.ct, x.skill), ...(/^writing[12]$/.test(x.skill) ? ['writing'] : [])];
        nguoi = ks.map((k) => nguoiPcLuc(pc.get(`${l}|${k}`) ?? [], tuan)).find((g) => g != null) ?? null;
        if (nguoi == null) {
          nguoi = ks.map((k) => nguoiPcSau(pc.get(`${l}|${k}`) ?? [], tuan)).find((g) => g != null) ?? null;
          pcNhapSau = nguoi != null;
        }
        /* N71 (P2-5): ô CHƯA xong là việc đang mở — đúng người Công việc giao (`nguoiGiuO`: người lúc thi còn dạy ở chi nhánh, không có thì người đang
           hiệu lực / chưa có người). Ô đã xong giữ người theo lịch sử phân công ở trên. */
        if (!xongLuc && tuan <= today) {
          const luat = giu(l, x.skill, tuan).giu?.userId ?? null;
          nguoi = giao.o(l, a.kind, tuan, luat)?.id ?? luat;   // Đợt 7 · Việc 2: ô có người được giao việc Nhập điểm → của người được giao
        }
        /* N225: ô đã xong của nhóm đã chuyển cho GV đang dạy mà chính GV đang dạy nhập → tính cho người nhập (bài đã chuyển là việc của họ).
           ponytail: so GV đang dạy HÔM NAY — đổi GV thêm lần nữa thì ô người giữa đã nhập về người lúc thi; cần lưu người giữ lúc xong nếu chủ SP muốn giữ. */
        else if (xongLuc && row?.entered_by != null) {
          const lc = giu(l, x.skill, tuan).lc;
          if (lc?.theoDangDay && lc.dangDay.userId === row.entered_by) nguoi = row.entered_by;
          else if (giao.o(l, a.kind, tuan, giu(l, x.skill, tuan).giu?.userId ?? null)?.id === row.entered_by) nguoi = row.entered_by;   // Đợt 7: người được giao đã nhập
        }
      }
      /* N81 (3): ô huỷ vì quá hạn chấm > 30 ngày (`huy_vang = 3`) vẫn là bài GV chưa làm — không loại như ô huỷ khác. */
      const huy30 = x.progress === 'cancelled' && skillRows?.find((k: any) => k.skill === (scoringModeOf(a) === 'ratio' ? x.skill : assessedSkillOf(x.skill)))?.huy_vang === 3;
      const khongTinh = a.status === 'cancelled' ? 'huy'
        : (huy30 ? null : KHONG_TINH_TIEN_DO[x.progress]) ?? (x.noShow ? 'dau-tru'
          : !xongLuc && !a.con_viec && !huy30 ? 'khong-con-viec'   // N81 (PTA rà #2349): ô huỷ quá hạn vẫn là bài chưa làm (lớp không còn ô chờ vì chính ô đó đã huỷ)
          : !dangHocLuc(a, tamDung[a.student_id] ?? [], tuan) || (!xongLuc && !oConNoKhiDung(a.hv_archived, tuan, a.hv_quay_lai)) ? 'nghi-truoc-han'
          : cheo && xongLuc && nguoi == null ? (row?.examiner_name ? 'nguoi-ngoai' : 'khong-ghi-nguoi-cham') : null);
      ds.push({
        loai: 'bai', kieu: x.skill, khoa: khoaBai(a.id, x.skill), chiNhanh: li.cn, lop: l, hocVien: a.student_id, nguoi, sCheo: cheo, pcNhapSau,
        han: x.deadline ? mocTreNhapDiem(x.deadline, tuan) : null, tuan, xongLuc, nguoiLam: row?.entered_by ?? null, khongTinh,
      });
    }
    out.set(a.id, ds);
  }
  return out;
  });
}

// ------------------------------------------------------------------ ghi sổ

const COT = ['loai', 'kieu', 'khoa', 'chi_nhanh', 'lop', 'hoc_vien', 'nguoi', 's_cheo', 'pc_nhap_sau', 'han_goc', 'han', 'tuan', 'xong_luc', 'nguoi_lam', 'khong_tinh', 'cap_nhat'] as const;
const DOI = COT.filter((c) => c !== 'khoa' && c !== 'han_goc' && c !== 'cap_nhat');
/* Upsert MỘT câu theo `khoa` (dòng gửi dạng JSON — một tham số, không chia lô theo trần tham số): `han_goc` giữ lần đầu (spec 1.5); chỉ ghi dòng có cột đổi
   (đỡ ghi Turso, `cap_nhat` = lần đổi cuối). `WHERE true`: SQLite cần để tách SELECT khỏi ON CONFLICT. */
const UPSERT = `INSERT INTO nghia_vu (${COT.join(', ')})
  SELECT ${COT.map((_, i) => `json_extract(j.value, '$[${i}]')`).join(', ')} FROM json_each(?) j WHERE true
  ON CONFLICT (khoa) DO UPDATE SET ${DOI.map((c) => `${c} = excluded.${c}`).join(', ')}, han_goc = COALESCE(nghia_vu.han_goc, excluded.han_goc), cap_nhat = excluded.cap_nhat
  WHERE ${DOI.map((c) => `nghia_vu.${c} IS NOT excluded.${c}`).join(' OR ')} OR (nghia_vu.han_goc IS NULL AND excluded.han_goc IS NOT NULL)`;

/** Ghi các dòng (một câu). `hanGoc` của dòng (việc đã đặt lại hạn) thắng `han` cho lần ghi đầu. */
export function ghiDong(ds: readonly (DongNv & { hanGoc?: string | null })[], luc = new Date().toISOString()): void {
  if (!ds.length) return;
  db().prepare(UPSERT).run(JSON.stringify(ds.map((d) => [d.loai, d.kieu, d.khoa, d.chiNhanh, d.lop, d.hocVien, d.nguoi, d.sCheo ? 1 : 0, d.pcNhapSau ? 1 : 0,
    d.hanGoc ?? d.han, d.han, d.tuan, d.xongLuc, d.nguoiLam, d.khongTinh, luc])));
}

/**
 * Ghi sổ KHÔNG BAO GIỜ làm hỏng thao tác của người dùng (nhập điểm, đổi lịch…): lỗi tính / ghi sổ chỉ ghi log — đối chiếu đêm (`doiChieuSo`) sửa lại.
 * Trong phép kiểm (`PISA_SO_NEM=1`) thì ném để thấy lỗi.
 */
function anToan(ten: string, fn: () => void): void {
  try { if (process.env.PISA_SO_NEM) fn(); else ghiNhe(ten, fn); } catch (e) {
    if (process.env.PISA_SO_NEM) throw e;
    console.error(`[nghia_vu] ${ten} lỗi:`, (e as Error)?.message ?? e);
  }
}

/* Chờ ghi trong giao dịch đang mở: lượt · lớp (lượt của lớp + của em từng ghi danh lớp) · em. Ghi MỘT lô ngay trước COMMIT (`henTruocCommit`). */
const cho = { luot: new Set<number>(), lop: new Set<number>(), hv: new Set<number>() };
function hen(): void {
  if (!henTruocCommit('nghia-vu', xaCho)) xaCho();
}
function xaCho(): void {
  const luot = [...cho.luot], lop = [...cho.lop], hv = [...cho.hv];
  cho.luot.clear(); cho.lop.clear(); cho.hv.clear();
  if (!luot.length && !lop.length && !hv.length) return;
  anToan('ghi sổ bài', () => {
    const ids = new Set(luot);
    if (lop.length || hv.length) {
      const docLuot = () => db().prepare(`SELECT a.id AS id FROM assessment_attempts a WHERE a.class_id IN (SELECT value FROM json_each(?)) OR a.student_id IN (SELECT value FROM json_each(?))
          UNION SELECT a.id AS id FROM assessment_attempts a JOIN enrollments e ON e.student_id = a.student_id WHERE e.class_id IN (SELECT value FROM json_each(?))`)
        .all(JSON.stringify(lop), JSON.stringify(hv), JSON.stringify(lop)) as any[];
      if (hv.length) docTruocGhi([docLuot, () => docGhiDanh(hv), () => khoangTamDung(hv), () => allProgrammes(), () => lopDayDu(), () => giaoCham()]);   // Đợt 28a
      for (const r of docLuot()) ids.add(r.id);
    }
    ghiBaiNgay([...ids]);
  });
}

/** Tính lại + ghi mọi ô của các lượt NGAY; ô không còn (ô thôi bắt buộc / chưa xếp tuần) → giữ dòng, `khong_tinh = 'da-xoa'`. Lượt bị xoá: trigger `trg_attempt_xoa_so` xoá dòng (Đợt 55b). */
function ghiBaiNgay(ds: number[]): void {
  if (!ds.length) return;
  const luc = new Date().toISOString();
  const moi = [...tinhBaiNhieu(ds).values()].flat();
  ghiDong(moi, luc);
  db().prepare(`UPDATE nghia_vu SET khong_tinh = 'da-xoa', cap_nhat = ? WHERE khong_tinh IS NOT 'da-xoa' AND khoa NOT IN (SELECT value FROM json_each(?))
      AND khoa IN (SELECT n.khoa FROM json_each(?) j JOIN nghia_vu n ON n.khoa >= 'bai:' || j.value || ':' AND n.khoa < 'bai:' || j.value || ';')`)
    .run(luc, JSON.stringify(moi.map((d) => d.khoa)), JSON.stringify(ds));
}

/** Ghi sổ các lượt (trong giao dịch `tx`: một lô trước COMMIT; ngoài giao dịch: ngay). */
export function ghiSoLuot(ids: readonly (number | null | undefined)[]): void {
  for (const x of ids) if (typeof x === 'number') cho.luot.add(x);
  if (cho.luot.size) hen();
}

/** Một khoá sổ (`bai:<lượt>:<kỹ năng>` · `viec:<khoá Công việc>`). */
export function ghiSo(khoa: string): void {
  const m = /^bai:(\d+):/.exec(khoa);
  if (m) return ghiSoLuot([Number(m[1])]);
  /* Việc: ghi lại cả chi nhánh của dòng (một lượt Công việc — xem `ghiSoViecChiNhanh`). */
  const cn = khoa.startsWith('viec:') ? (db().prepare('SELECT chi_nhanh FROM nghia_vu WHERE khoa = ?').get(khoa) as any)?.chi_nhanh : null;
  if (cn != null) ghiSoViecChiNhanh(cn);
}

/**
 * Đổi phân công / mốc lớp: mọi lượt của lớp + của em từng ghi danh lớp (lớp lúc thi có thể là lớp này). Ghi lại MỌI dòng, không chỉ từ `tuNgay`:
 * phân công mới cũng lấp người cho ô cũ chưa có phân công (spec 1.2 a, `pcNhapSau`). Upsert chỉ ghi dòng đổi.
 */
export function ghiSoTheoLop(lop: number): void {
  cho.lop.add(lop);
  hen();
}

/** Đổi trạng thái em (Tạm dừng, Kết thúc, Lưu trữ, Quay lại học…): mọi lượt của em. */
export function ghiSoHocVien(sids: readonly number[]): void {
  for (const s of sids) cho.hv.add(s);
  if (cho.hv.size) hen();
}

// ------------------------------------------------------------------ VIỆC (spec 1.1 · 1.2 b · 1.3 · 1.5)

/**
 * Mốc bắt đầu tính trễ (chủ SP 09/11, spec 1.6): hạn gốc (bài: tuần thi) TRƯỚC thứ Hai W4 OCT 2026 mà đã xong = Đúng hạn. Một hằng; đọc ở `truocMoc`.
 * Phép kiểm trên seed (ngày 2026-09) đặt `ngay = ''` để tắt, bật lại với ngày riêng khi kiểm luật này.
 */
export const MOC_TINH_TRE = { ngay: '2026-10-19' };
export const truocMoc = (ngay: string | null | undefined): boolean => !!MOC_TINH_TRE.ngay && !!ngay && ngay.slice(0, 10) < MOC_TINH_TRE.ngay;

export const khoaViec = (khoaCongViec: string) => `viec:${khoaCongViec}`;

/**
 * NGƯỜI CHỊU MỘT VIỆC (spec 1.2 b) — MỘT chỗ chọn: hiện = người Công việc giao (việc mở) / người giữ lúc hạn (`viecDaXong`, việc xong) / chủ Case (Kết quả PA).
 * PTA 09/11: luật có thể đổi sang "chốt lúc việc sinh ra" — chỉ sửa ở đây.
 */
export function nguoiChiuViec(nguon: { ownerId: number | null | undefined }): number | null {
  return nguon.ownerId != null && nguon.ownerId > 0 ? nguon.ownerId : null;
}

/** Hạn gốc từ nhật ký đặt lại hạn (`viec_han_lan`, lần đầu): theo loại việc. */
function hanGocCn(): (loai: string, id: number | null | undefined) => string | null {
  const m = new Map<string, string>();
  for (const r of db().prepare(`SELECT h.loai, h.viec_id, h.han_cu FROM viec_han_lan h WHERE h.han_cu IS NOT NULL
      AND h.id IN (SELECT MIN(id) FROM viec_han_lan GROUP BY loai, viec_id)`).all() as any[]) m.set(`${r.loai}|${r.viec_id}`, String(r.han_cu).slice(0, 10));
  return (loai, id) => (id == null ? null : m.get(`${loai}|${id}`) ?? null);
}

/** Loại viec_han_lan + id của một khoá Công việc / việc đã xong (Case: id Case; Trao đổi với PH: id việc; Phối hợp: id hành động). */
const NHAT_KY_HAN: [RegExp, string][] = [
  [/^(?:cause|ghi_nhan_xet|xnpa-case):(\d+)$/, 'reset_case:han_xac_nhan'],
  [/^support:(\d+)$/, 'reset_case:han_them_pa'],
  [/^(?:baoph|bao-ph):(\d+)$/, 'bao_ph'],
  [/^phoi-hop-xong:(\d+)(?::.*)?$/, 'phoi_hop'],
  [/^(?:phoi_hop_viec|phoi-hop-giao-xong):(\d+)$/, 'phoi_hop'],   // GV-1: việc Phối hợp đã giao — hạn gốc theo hành động
  /* N92: loại `viec_han_lan` của khối giao việc (`suaHan`). */
  [/^yt_thuc_hien:(\d+)$/, 'da_thuc_hien'], [/^yt_tra_lai:(\d+)$/, 'tra_lai'], [/^yt_hoi_tinh_hinh:(\d+)$/, 'tinh_hinh'],
  [/^meeting_(?:xep_lich|ket_qua):(\d+)$/, 'meeting'], [/^nhan_tin:(\d+)$/, 'nhan_tin'],
];

/**
 * EM CHUYỂN LỚP (chủ SP 10/11, spec 1.2 b) — từ nhật ký `viec_han_lan` loai `chuyen_lop:*` (`cases/hanChuyenLop.ts`, ghi lúc Case đổi chủ theo lớp mới):
 *   · dòng "GV cũ" mỗi việc còn mở lúc chuyển (`viec:chuyen:<id>`): hạn cũ, người cũ; đã quá hạn lúc chuyển → Chưa làm (giữ), chưa tới hạn → `chuyen-lop`;
 *   · phân đoạn khoá việc Case: sau n lần chuyển, việc của GV mới mang khoá `…~c<n>` (việc mới, hạn gốc = hạn tính lại);
 *   · người theo ngày: việc xong / Kết quả PA có ngày trước lần chuyển → người giữ cũ.
 * Lần chuyển trước khi có nhật ký này không tách (không biết hạn lúc chuyển).
 */
/** TOC-DO-2511c: mọi chi nhánh `cns` MỘT câu, chia theo chi nhánh của em (thứ tự `h.ngay, h.id` giữ trong từng chi nhánh). */
function chuyenLopCn(cns: readonly number[]): Map<number, ReturnType<typeof chuyenLop1Cn>> {
  const theoCn = new Map<number, any[]>(cns.map((cn) => [cn, []]));
  for (const r of db().prepare(`SELECT h.id, h.loai, h.viec_id, h.han_cu, h.han_moi, h.nguoi_cu, h.ngay, h.luc, sc.id AS case_id, sc.student_id, ${LA_CASE_MT('sc')} AS mt, sc.mo_ta_luc, s.branch_id AS cn_
      FROM viec_han_lan h LEFT JOIN case_interventions iv ON h.loai = 'chuyen_lop:action_due' AND iv.id = h.viec_id
      JOIN sos_cases sc ON sc.id = COALESCE(iv.case_id, h.viec_id) JOIN students s ON s.id = sc.student_id
     WHERE h.loai LIKE 'chuyen_lop:%' AND s.branch_id IN (SELECT value FROM json_each(?)) ORDER BY h.ngay, h.id`).all(JSON.stringify(cns)) as any[]) theoCn.get(r.cn_)!.push(r);
  return new Map(cns.map((cn) => [cn, chuyenLop1Cn(cn, theoCn.get(cn)!)]));
}
function chuyenLop1Cn(cn: number, rows: any[]) {
  const suKien = new Map<number, { luc: string; ngay: string; nguoiCu: number | null }[]>();
  const hanMoi = new Map<string, string>();
  for (const r of rows) {
    const ds = suKien.get(r.case_id) ?? suKien.set(r.case_id, []).get(r.case_id)!;
    if (!ds.some((x) => x.luc === r.luc)) ds.push({ luc: r.luc, ngay: r.ngay, nguoiCu: r.nguoi_cu ?? null });
    if (r.loai !== 'chuyen_lop:moc') hanMoi.set(`${r.loai}|${r.case_id}`, r.han_moi);
  }
  const cot = (loai: string, r: any) => (loai === 'chuyen_lop:han_them_pa' ? 'no_plan' : loai === 'chuyen_lop:action_due' ? 'ghi_ket_qua_pa'
    : r.mo_ta_luc && String(r.mo_ta_luc).slice(0, 10) <= r.ngay ? 'xac_nhan_pa' : r.mt ? 'ghi_nhan_xet' : 'cause');
  /* N83: `chuyen_lop:moc` chỉ là mốc chuyển (người theo ngày), không là việc. */
  /* Đợt 62b (N539 ⑧): việc đã quá hạn, đổi GV rồi về lại người cũ trong ngày (hạn về hạn cũ) → chính việc đang mở nói Chưa làm, không thêm dòng "GV cũ". */
  const daVe = (r: any) => r.han_cu < r.ngay && rows.some((x) => x.id > r.id && x.loai === r.loai && x.viec_id === r.viec_id && x.ngay === r.ngay && x.han_moi === r.han_cu);
  const cu: (DongNv & { hanGoc: string | null })[] = rows.filter((r) => r.loai !== 'chuyen_lop:moc' && !daVe(r)).map((r) => ({
    loai: 'viec', kieu: cot(r.loai, r), khoa: khoaViec(`chuyen:${r.id}`), chiNhanh: cn, lop: null, hocVien: r.student_id ?? null,
    nguoi: nguoiChiuViec({ ownerId: r.nguoi_cu }), sCheo: false, pcNhapSau: false, han: r.han_cu, tuan: null, xongLuc: null, nguoiLam: null,
    khongTinh: r.han_cu < r.ngay ? null : 'chuyen-lop', hanGoc: null,
  }));
  /** Số lần chuyển của Case tới ngày `d` (phân đoạn khoá). */
  const doan = (caseId: number | null, d: string) => (caseId == null ? 0 : (suKien.get(caseId) ?? []).filter((x) => x.ngay <= d).length);
  /** Người giữ Case tại ngày `d`: trước lần chuyển đầu SAU `d` là người cũ của lần đó; không có → người hiện tại. */
  const chuLuc = (caseId: number | null, d: string, hienTai: number | null | undefined) => chuLucTheoSuKien(suKien, caseId, d, hienTai);
  return { cu, doan, chuLuc, hanMoi: (loai: string, caseId: number | null) => (caseId == null ? null : hanMoi.get(`${loai}|${caseId}`) ?? null) };
}

/** Case + cột hạn của một khoá việc tuyến Case (`xnpa:<PA>` lấy Case từ dòng Công việc). */
const CASE_KHOA = /^(cause|ghi_nhan_xet|support|xnpa-case):(\d+)(?::\d+)?$/;
function caseCua(key: string, caseId?: number | null): { caseId: number | null; loai: string } {
  const m = CASE_KHOA.exec(key);
  if (m) return { caseId: Number(m[2]), loai: m[1] === 'support' ? 'chuyen_lop:han_them_pa' : 'chuyen_lop:han_xac_nhan' };
  return key.startsWith('xnpa:') ? { caseId: caseId ?? null, loai: 'chuyen_lop:han_xac_nhan' } : { caseId: null, loai: '' };
}

/** Writing của Bàn giao môn: W1, W2, W chung và việc gộp "W1 · W2" (`gopViecW`) là một môn — việc GV giữ cả hai task là MỘT việc như Công việc. */
const monDonVi = (mon: string) => (/^writing/.test(mon) ? 'w' : mon);

/**
 * KHOÁ ĐƠN VỊ (PTA 10/11, PR-2 mục 2): một khoá = một việc như Công việc, CÙNG khoá lúc mở và lúc xong — việc xong nối tiếp dòng việc mở (giữ hạn gốc),
 * không thành dòng mới. Bàn giao theo lệnh (GVCN: lớp nguồn + hạn · GVBM: lớp + môn + GV + hạn · đổi GV: id) · Phối hợp SOS theo lớp + hạn ·
 * Xác nhận PA theo Case · Xử lý vi phạm theo em + hạn. Việc theo em khác (Mô tả / Xác nhận Case, Thêm PA, Mini Test, Trao đổi với PH, bước tiếp) giữ khoá Công việc.
 */
export function khoaDonVi(key: string, it: { due?: string | null; caseId?: number | null; classId?: number | null; studentId?: number | null; ownerId?: number | null }): string {
  const han = it.due ?? '';
  let m: RegExpExecArray | null;
  if ((m = /^xnpa:\d+$/.exec(key)) && it.caseId != null) return `xnpa-case:${it.caseId}`;
  if ((m = /^ban_giao:(\d+)$/.exec(key))) return `ban_giao:${m[1]}:${han}`;
  if ((m = /^ban-giao-xong:gvcn:\d+$/.exec(key))) return `ban_giao:${it.classId}:${han}`;
  if ((m = /^ban_giao_mon:(\d+):(.+)$/.exec(key))) return `ban_giao_mon:${m[1]}:${monDonVi(m[2])}:${it.ownerId ?? ''}:${han}`;
  if ((m = /^ban-giao-xong:gvbm:\d+:(.+)$/.exec(key))) return `ban_giao_mon:${it.classId}:${monDonVi(m[1])}:${it.ownerId ?? ''}:${han}`;
  if ((m = /^ban-giao-xong:gv:(\d+)$/.exec(key))) return `ban_giao_gv:${m[1]}`;
  /* GV-1 (N58): việc Phối hợp đã giao — MỘT khoá theo hành động từ mở (`phoi_hop_viec:`) tới xong (`phoi-hop-giao-xong:`), đứng tên người được giao. */
  if ((m = /^(?:phoi_hop_viec|phoi-hop-giao-xong):(\d+)$/.exec(key))) return `phoi_hop_viec:${m[1]}`;
  /* N91 (30/11): mọi việc phối hợp SOS có hạn (5 ngày) → đơn vị lớp × VIỆC × hạn, khớp dòng Công việc (trước: lớp + hạn — chỉ Meeting có hạn nên không gộp nhầm). */
  if ((m = /^phoi_hop_sos:(\d+):(.+)$/.exec(key))) return `phoi_hop_sos:${m[1]}:${m[2]}:${han}`;
  if ((m = /^phoi-hop-xong:\d+:(.+)$/.exec(key))) return `phoi_hop_sos:${it.classId}:${m[1]}:${han}`;
  if (/^phoi-hop-xong:\d+$/.test(key)) return `phoi_hop_sos:${it.classId}:${han}`;   // rà #2387: việc xong trước mốc N91 — đơn vị cũ lớp × hạn (lịch sử sổ giữ nguyên)
  if ((m = /^yt_xu_ly:(\d+)$/.exec(key))) return `yt_xu_ly:${m[1]}:${han}`;
  if (/^yt-xong:\d+:/.test(key)) return `yt_xu_ly:${it.studentId}:${han}`;
  return key;
}

/**
 * Mọi việc có hạn của MỘT chi nhánh (spec 1.1):
 *   CÒN MỞ   — CHÍNH dòng Công việc "Tất cả" của QL chi nhánh (`myWork`, nhóm `VIEC_CO_HAN`, có hạn): người giữ + hạn như Công việc đang giao.
 *   ĐÃ XONG  — CHÍNH `viecXongCn` (ngày xong, người giữ lúc hạn). Không có ngày xong: hạn trước mốc → coi xong đúng hạn; sau mốc → `thieu-ngay-xong`.
 *   Kết quả PA — CHÍNH nghĩa vụ `dung-han-cap-nhat` (`nghiaVuKetQuaPa`), mỗi kỳ một dòng, người = chủ Case.
 * Hạn gốc: lần đặt lại hạn đầu (`viec_han_lan`).
 */
/** `chot`: việc đã xong của dòng (khoá `viecXongCn`, người giữ, ngày xong) — `ghiSoViecDaTinh` chốt người lúc xong (`chotNguoiXong`). */
type DongViec = DongNv & { hanGoc: string | null; chot?: ViecXong[] };
export function tinhViecChiNhanh(cn: number): DongViec[] {
  return tinhViecNhieuChiNhanh([cn]).get(cn)!;
}

/**
 * Việc mở (Công việc "Tất cả" của QL chi nhánh, nhóm `VIEC_CO_HAN`) theo chi nhánh. Một chi nhánh: như cũ (`branchId`). Nhiều chi nhánh (TOC-DO-2511c): MỘT lượt
 * Công việc của QL mọi chi nhánh đó, chia theo `it.cn` (chi nhánh lớp của việc — mọi nhánh lọc `branchId` của Công việc lọc theo lớp / Case cùng chi nhánh đó).
 * Việc có `cn` ngoài tập → tính lại từng chi nhánh như cũ.
 * Chia theo chi nhánh LỚP: em ở chi nhánh khác chi nhánh lớp đang học → `tinhViecNhieuChiNhanh` đã chuyển sang tính từng chi nhánh trước khi tới đây.
 */
function viecMoTheoCn(cns: readonly number[]): Map<number, WorkItem[]> {
  const lay = (p: Principal, branchId: number | null) => ((myWork(p, { branchId, nguoi: 'tat-ca', chiNhom: VIEC_CO_HAN, kemQuaHan30: true }) as { items?: WorkItem[] }).items ?? []);
  const rieng = () => new Map(cns.map((cn) => [cn, lay(quanLyCn(cn), cn)]));
  if (cns.length < 2) return rieng();
  const out = new Map<number, WorkItem[]>(cns.map((cn) => [cn, []]));
  for (const it of lay(quanLyNhieuCn(cns), null)) {
    const ds = it.cn == null ? undefined : out.get(it.cn);
    if (!ds) return rieng();
    ds.push(it);
  }
  return out;
}

/** `tinhViecChiNhanh` cho nhiều chi nhánh — số câu không theo số chi nhánh (TOC-DO-2511c; trước ~40 câu × chi nhánh). Từng chi nhánh ra Y HỆT gọi riêng. */
export function tinhViecNhieuChiNhanh(dsCn: readonly number[]): Map<number, DongViec[]> {
  const cns = [...new Set(dsCn)];
  /*
   * Rà #2154: việc mở chia theo chi nhánh LỚP, việc xong / chuyển lớp theo chi nhánh EM — em đang học lớp ở chi nhánh khác chi nhánh của em (trong tập) thì một việc
   * có thể tách sang hai chi nhánh. Có em như vậy → tính từng chi nhánh như cũ (một câu kiểm; bản chép 12/11: 0 em).
   */
  if (cns.length > 1 && db().prepare(`SELECT 1 FROM enrollments e JOIN students s ON s.id = e.student_id JOIN classes c ON c.id = e.class_id
      WHERE e.status = 'active' AND c.branch_id IS NOT s.branch_id AND (c.branch_id IN (SELECT value FROM json_each(?)) OR s.branch_id IN (SELECT value FROM json_each(?))) LIMIT 1`)
    .all(JSON.stringify(cns), JSON.stringify(cns)).length) return new Map(cns.map((cn) => [cn, tinhViecNhieuChiNhanh([cn]).get(cn)!]));
  const homNay = demoToday();
  const hanGoc = hanGocCn();
  const goc = (key: string, caseId?: number | null) => {
    for (const [re, loai] of NHAT_KY_HAN) { const m = re.exec(key); if (m) return hanGoc(loai, Number(m[1])); }
    return key.startsWith('xnpa:') ? hanGoc('reset_case:han_xac_nhan', caseId) : null;
  };
  const chs = chuyenLopCn(cns);
  const xongCn = viecXongCn({ cns, khung: 'ft', tu: '2000-01-01', cuoi: '2100-12-31', homNay }, true);
  const moCn = viecMoTheoCn(cns);
  const { ct: pa, cnCase } = nghiaVuKetQuaPa(cns.length === 1 ? quanLyCn(cns[0]) : quanLyNhieuCn(cns), cns, homNay);
  const chu = new Map<number, { owner: number | null; hv: number | null; lop: number | null; caseId: number }>();
  for (const r of db().prepare(`SELECT iv.id, sc.id AS case_id, sc.owner_user_id, sc.student_id, COALESCE((SELECT e.class_id FROM enrollments e WHERE e.student_id = sc.student_id AND e.status = 'active'
        ORDER BY e.id DESC LIMIT 1), a.class_id) AS lop
      FROM case_interventions iv JOIN sos_cases sc ON sc.id = iv.case_id LEFT JOIN assessment_attempts a ON a.id = sc.attempt_id WHERE iv.id IN (SELECT value FROM json_each(?))`)
    .all(JSON.stringify([...new Set([...pa.values()].map((x) => x.iv))])) as any[]) chu.set(r.id, { owner: r.owner_user_id ?? null, hv: r.student_id ?? null, lop: r.lop ?? null, caseId: r.case_id });
  const paCn = new Map<number, [number, CtNghiaVuPa][]>(cns.map((cn) => [cn, []]));
  for (const [id, x] of pa) paCn.get(cnCase.get(x.caseId)!)!.push([id, x]);
  /* A3 (N140 spec A mục 3, T25): Case chờ người nhận chọn (`cho_nhan`) — GV cũ đã xong kỳ cuối; việc còn mở là của khoảng chờ, không tính cho ai tới lúc nhận. */
  const choNhan = new Set((db().prepare(`SELECT viec_id FROM viec_han_lan WHERE loai = 'cho_nhan'`).all() as any[]).map((r) => r.viec_id as number));
  /* N231: Báo cáo PH — CÙNG hàm việc GV ở Công việc (`nghiaVuBcPh` ⊃ `capNguoiDot`), khoá như khoá Công việc (`bc-ph:<người>:<lớp>:<đợt>`). */
  const bc = new Map<number, DongViec[]>(cns.map((cn) => [cn, []]));
  for (const v of nghiaVuBcPh(cns, homNay, getConfig(KHOA_MOC_BC_PH_VIEC_GV) || homNay)) {
    bc.get(v.cn)?.push({ loai: 'bcph', kieu: 'bao_cao_ph', khoa: khoaViec(`bc-ph:${v.userId}:${v.classId}:${v.dot}`), chiNhanh: v.cn, lop: v.classId, hocVien: null,
      nguoi: v.userId, sCheo: false, pcNhapSau: false, han: v.han, tuan: null, xongLuc: v.xong, nguoiLam: null, khongTinh: null, hanGoc: null });
  }
  return new Map(cns.map((cn) => [cn, [...motChiNhanh(cn, chs.get(cn)!, xongCn.get(cn)!, moCn.get(cn)!, paCn.get(cn)!, chu, goc, hanGoc, homNay, choNhan), ...bc.get(cn)!]]));
}

function motChiNhanh(cn: number, ch: ReturnType<typeof chuyenLop1Cn>, dsXong: readonly ViecXong[], items: readonly WorkItem[], pa: readonly [number, CtNghiaVuPa][],
  chu: Map<number, { owner: number | null; hv: number | null; lop: number | null; caseId: number }>,
  goc: (key: string, caseId?: number | null) => string | null, hanGoc: ReturnType<typeof hanGocCn>, homNay: string, choNhan: ReadonlySet<number>): DongViec[] {
  const out = new Map<string, DongViec>();
  for (const d of ch.cu) out.set(d.khoa, d);
  /* Khoá + hạn gốc theo phân đoạn chuyển lớp (ngày `d`: hôm nay cho việc mở, ngày xong cho việc xong). */
  /* `khoaGoc`: khoá Công việc / việc đã xong trước khi đổi sang khoá đơn vị — tra nhật ký đặt lại hạn. */
  const theoDoan = (key: string, d: string, caseId: number | null | undefined, khoaGoc: string) => {
    const c = caseCua(key, caseId);
    const n = ch.doan(c.caseId, d);
    return { khoa: khoaViec(key) + (n ? `~c${n}` : ''), hanGoc: n ? ch.hanMoi(c.loai, c.caseId) : goc(khoaGoc, caseId), caseId: c.caseId };
  };
  /*
   * ĐÃ XONG trước, CÒN MỞ sau (ghi đè): việc gộp (Bàn giao cả lớp, Phối hợp SOS theo lớp) đã xong một phần vẫn là việc mở — một khoá một việc (PR-2 mục 2).
   * Việc gộp: xong = ngày xong MUỘN NHẤT của các phần; một phần thiếu ngày xong → cả việc thiếu.
   */
  const xong = new Map<string, { it: ViecXong; xong: string; luc: string; thieu: boolean; khoaGoc: string; ds: ViecXong[] }>();
  for (const it of dsXong) {
    const k = khoaDonVi(it.key, it);
    const cu = xong.get(k);
    const luc = it.xongGio ?? it.xong;   // N326: trễ trong ngày hạn → ghi kèm giờ
    if (!cu) xong.set(k, { it, xong: it.xong, luc, thieu: !it.xong, khoaGoc: it.key, ds: [it] });
    else { cu.thieu ||= !it.xong; if (it.xong > cu.xong) cu.xong = it.xong; if (luc > cu.luc) cu.luc = luc; cu.ds.push(it); }
  }
  for (const [k, x] of xong) {
    const it = x.it, thieu = x.thieu;
    const { khoa, hanGoc: hg, caseId } = theoDoan(k, x.xong || it.due!, null, x.khoaGoc);
    const truoc = truocMoc(goc(x.khoaGoc) ?? it.due);
    out.set(khoa, { loai: 'viec', kieu: it.group, khoa, chiNhanh: cn, lop: it.classId ?? null, hocVien: it.studentId ?? null,
      nguoi: nguoiChiuViec({ ownerId: ch.chuLuc(caseId, x.xong || it.due!, it.ownerId) }),
      sCheo: false, pcNhapSau: false, han: it.due, tuan: null,
      xongLuc: thieu ? (truoc ? it.due : null) : x.luc, nguoiLam: null,
      khongTinh: thieu && !truoc ? 'thieu-ngay-xong' : null, hanGoc: hg, chot: x.ds });
  }
  /* Đợt 62b: Thêm PA lần thứ n của Case, khoá lúc mở = khoá lúc xong (`lanThemPa`). */
  const lanPa = new Map<number, number>();
  for (const x of dsXong) if (x.group === 'no_plan' && x.caseId != null) lanPa.set(x.caseId, (lanPa.get(x.caseId) ?? 0) + 1);
  for (const it of items) {
    if (!it.due || !VIEC_CO_HAN.has(it.group)) continue;
    if (it.key.startsWith('sos_cha:')) continue;   // N91: việc chính SOS — việc con đã tính (không nhân đôi nghĩa vụ)
    if (it.choGvSua) continue;   // TL-1 (rà #1927 (3)): Trao đổi với PH "Chờ GV sửa" — hạn tạm dừng, không là việc tới hạn / quá hạn (cùng luật `quaHanBaoPh`)
    /* PR-B (rà #2505 (5)): Khai bậc HV cũ — dòng Công việc gộp lớp, sổ ghi THEO EM (cùng khoá với lúc khai xong — `viecXongCn` mục 9). */
    const hanEm = (it as { hanEm?: Record<string, string> }).hanEm;
    if (it.group === 'khai_bac' && hanEm) {
      for (const [sid, han] of Object.entries(hanEm)) {
        const khoa = khoaViec(`khai_bac_em:${sid}`);
        out.set(khoa, { loai: 'viec', kieu: it.group, khoa, chiNhanh: cn, lop: it.classId ?? null, hocVien: Number(sid), nguoi: nguoiChiuViec(it), sCheo: false, pcNhapSau: false,
          han, tuan: null, xongLuc: null, nguoiLam: null, khongTinh: null, hanGoc: null });
      }
      continue;
    }
    const key = it.group === 'no_plan' && it.caseId != null ? khoaLanThemPa(it.caseId, lanPa.get(it.caseId) ?? 0) : it.key;
    const { khoa, hanGoc: hg, caseId } = theoDoan(khoaDonVi(key, it), homNay, it.caseId, key);
    out.set(khoa, { loai: 'viec', kieu: it.group, khoa, chiNhanh: cn, lop: it.classId ?? null, hocVien: it.studentId ?? null,
      nguoi: nguoiChiuViec(it), sCheo: false, pcNhapSau: false, han: it.due, tuan: null,
      xongLuc: null, nguoiLam: null, khongTinh: caseId != null && choNhan.has(caseId) ? 'cho-ban-giao' : null, hanGoc: hg });
  }
  for (const [id, x] of pa) {
    const c = chu.get(x.iv);
    const khoa = khoaViec(`ket_qua_pa:${id}`);
    out.set(khoa, { loai: 'viec', kieu: 'ghi_ket_qua_pa', khoa, chiNhanh: cn, lop: c?.lop ?? null, hocVien: c?.hv ?? null, nguoi: nguoiChiuViec({ ownerId: ch.chuLuc(c?.caseId ?? null, x.han, c?.owner) }),
      sCheo: false, pcNhapSau: false, han: x.han, tuan: null, xongLuc: x.ghi, nguoiLam: null, khongTinh: !x.ghi && c && choNhan.has(c.caseId) ? 'cho-ban-giao' : null,
      hanGoc: parseObligation(id).k === 0 ? hanGoc('reset_case:action_due', x.iv) : null });
  }
  return [...out.values()];
}

/**
 * Ghi lại mọi việc của một chi nhánh; việc không còn (Case xoá, việc rời Công việc mà không có ngày xong…) → giữ dòng, `khong_tinh = 'da-xoa'`.
 * Ruling PR-1: việc ghi theo CHI NHÁNH (nạp, đối chiếu đêm, `ghiSo(viec:…)`) — một lượt Công việc cho cả chi nhánh; gắn từng đường ghi việc để PR-2.
 */
export function ghiSoViecChiNhanh(cn: number): void {
  /* Bộ nhớ tạm cho lời gọi: ngoài request GET (ghi, đêm, phép kiểm) Công việc không nhớ tra cứu lặp → hàng trăm câu (bản chép UB 1 329); có nhớ ~50 câu. */
  anToan('ghiSoViecChiNhanh', () => trongBoNho(() => {
    const luc = new Date().toISOString();
    ghiSoViecDaTinh(cn, tinhViecChiNhanh(cn), luc);
  }));
}
function ghiSoViecDaTinh(cn: number, ds: ReturnType<typeof tinhViecChiNhanh>, luc: string): void {
  ghiDong(ds, luc);
  chotNguoiXong(new Map([[cn, ds.flatMap((d) => d.chot ?? [])]]));
  db().prepare(`UPDATE nghia_vu SET khong_tinh = 'da-xoa', cap_nhat = ? WHERE loai IN ('viec', 'bcph') AND chi_nhanh = ? AND khong_tinh IS NOT 'da-xoa'
      AND khoa NOT IN (SELECT value FROM json_each(?))`).run(luc, cn, JSON.stringify(ds.map((d) => d.khoa)));
}

/**
 * TASK 7a (PTA 10/11 "số hằng ngày không trễ một đêm"): GẮN MỌI ĐƯỜNG GHI VIỆC bằng một chỗ — mọi lần ghi thành công qua API tăng bộ đếm `so-viec`
 * (`luiMocQuetSauGhi`, cùng câu sẵn có: 0 câu thêm). Nơi ĐỌC sổ việc (Phân tích GV, hồ sơ GV) gọi hàm này trước: chi nhánh có lần ghi mới từ lần ghi sổ
 * trước, hoặc sang ngày nghiệp vụ mới (việc tới hạn theo ngày) → ghi lại sổ việc chi nhánh đó (~50 câu, như cách đếm cũ mỗi lần mở); không đổi → 0 câu
 * (mốc đọc kèm câu phiên); lần ghi sổ trước < 5 phút (`LAM_MOI_VIEC_MS`) → đọc sổ đang có. Không đường ghi nào bị quên (Case, PA, Kết quả PA, Mini Test, Trao đổi với PH, bước tiếp, bàn giao, vi phạm, phối hợp, đặt lại hạn…),
 * thao tác ghi không chậm thêm. Nhận lượt bằng upsert có điều kiện: nhiều tiến trình không ghi trùng. Ngoài request có phiên (phép kiểm, ops) → ghi luôn.
 * ponytail: đếm MỌI lần ghi (cả nhập điểm, sửa hồ sơ…) — đọc sổ sau một lần ghi bất kỳ ghi lại sổ việc; tách theo bảng nếu đọc Turso tăng.
 */
/**
 * Giãn cách (đo bản chép 07/11, một chi nhánh: ghi lại sổ việc +~50 câu; giờ làm việc gần như luôn có lần ghi mới): đã ghi sổ việc trong 5 phút thì đọc sổ
 * đang có — số việc trễ tối đa 5 phút, đọc ≈ cách cũ chia ~2 khi nhiều người mở trong 5 phút.
 */
export const LAM_MOI_VIEC_MS = 5 * 60_000;
export function lamMoiViec(cns: readonly number[], homNay = demoToday()): void {
  const m = layMoc() as MocHeThong | undefined;
  const lam: number[] = [];
  for (const cn of new Set(cns)) {
    if (!m) { lam.push(cn); continue; }
    const ghi = m.soViec.ghi ?? -1, da = m.soViec.cn.get(cn);
    if (da && da.ngay === homNay && (da.so === ghi || (da.luc && Date.now() - Date.parse(da.luc) < LAM_MOI_VIEC_MS))) continue;
    const r = db().prepare(`INSERT INTO moc_he_thong (khoa, so, luc, ngay) VALUES (?, ?, ?, ?)
        ON CONFLICT (khoa) DO UPDATE SET so = excluded.so, luc = excluded.luc, ngay = excluded.ngay WHERE so IS NOT excluded.so OR ngay IS NOT excluded.ngay RETURNING khoa`)
      .all(`so-viec:${cn}`, ghi, new Date().toISOString(), homNay) as unknown[];
    if (r.length === 1) lam.push(cn);   // khác 1: tiến trình khác vừa nhận lượt
  }
  /*
   * TOC-DO-2511: nhận lượt mọi chi nhánh TRƯỚC, rồi TÍNH sổ việc mọi chi nhánh trong CÙNG bộ nhớ (chưa câu ghi nào xen giữa → tra cứu không theo chi nhánh —
   * quyền vai, nhật ký hạn, bảng lớp… — đọc một lần), rồi mới GHI. Trước: ghi xen từng chi nhánh xoá bộ nhớ → hồ sơ GV dạy 4 chi nhánh 195 câu.
   */
  /* Chi nhánh đã nhận lượt mà KHÔNG ghi xong (tính / ghi lỗi — kể cả lỗi `anToan` nuốt, hoặc dừng giữa chừng) → trả lượt (`ngay = NULL`): request sau tính lại. */
  const traLuot = (cn: number) => { if (m) db().prepare(`UPDATE moc_he_thong SET ngay = NULL WHERE khoa = ?`).run(`so-viec:${cn}`); };
  const tinh = new Map<number, { luc: string; ds: ReturnType<typeof tinhViecChiNhanh> }>();
  const xong = new Set<number>();
  let loi: unknown = null;
  try {
    trongBoNho(() => {
      /* TOC-DO-2511c: nhiều chi nhánh → MỘT lượt tính (`tinhViecNhieuChiNhanh`); lỗi → tính lại từng chi nhánh bên dưới (lỗi một chi nhánh chỉ trả lượt của nó). */
      if (lam.length > 1 && lamMoiViecKhiKiem.nem == null) {
        try {
          anToan('ghiSoViecChiNhanh', () => {
            const luc = new Date().toISOString();
            for (const [cn, ds] of tinhViecNhieuChiNhanh(lam)) tinh.set(cn, { luc, ds });
          });
        } catch (e) { loi ??= e; tinh.clear(); }
      }
      for (const cn of lam) {
        if (tinh.has(cn)) continue;
        try {
          anToan('ghiSoViecChiNhanh', () => {
            if (lamMoiViecKhiKiem.nem === cn) throw new Error(`phép kiểm: tính sổ việc chi nhánh ${cn} lỗi`);
            tinh.set(cn, { luc: new Date().toISOString(), ds: tinhViecChiNhanh(cn) });
          });
        } catch (e) { loi ??= e; }
      }
    });
    for (const [cn, { luc, ds }] of tinh) {
      try { anToan('ghiSoViecChiNhanh', () => { ghiSoViecDaTinh(cn, ds, luc); xong.add(cn); }); } catch (e) { loi ??= e; }
    }
  } finally {
    for (const cn of lam) if (!xong.has(cn)) traLuot(cn);
  }
  if (loi) throw loi;
}
/** CHỈ phép kiểm: `nem` = chi nhánh mà bước tính sổ việc của `lamMoiViec` ném lỗi. */
export const lamMoiViecKhiKiem: { nem: number | null } = { nem: null };
