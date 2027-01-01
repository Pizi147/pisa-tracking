import { DS_JSON, db, docKhiMo, ghiGop, tx } from '../db.ts';
import { docBaiTest, dsBai, ghiBaiTest, khoaBai, type BaiTest } from '../../../shared/domain/index.ts';
import { DA_DOI_SAU, HOAN_TAC_PHUT, cauDaoLai, chupKhac, daoLai, luuGhiDao, type BanGhiDao, type DongChup } from './ghiDao.ts';
import { BAI_CHO_DOI_SQL, doiBaiTheoMoc, doiViecTheoMoc } from '../classes/schedule.ts';
import { taoBaiThuongMacDinh } from '../normal/regular.ts';
import { huyLuotChuaDiem } from '../fasttrack/mt0.ts';
import { capNhatConOCho, capNhatConOChoLop } from '../fasttrack/conOCho.ts';
import { ghiSoTheoLop } from '../phanTich/soNghiaVu.ts';
import { clearScoringModeCache } from '../fasttrack/skillSchedule.ts';
import { xaMoc } from '../cases/sosAuto.ts';
import { HV_DANG_HOC_SQL } from '../students/tamDung.ts';
import { PERMISSIONS } from '../../../shared/domain/index.ts';
import { require_, type Principal } from '../permissions.ts';
import { writeAudit } from './audit.ts';
import { ensurePeriods, mondayOf } from './week.ts';
import { demoToday } from '../demoConfig.ts';
import { addDays, loi, notFound } from '../util.ts';

/**
 * Đợt 50b-2 (N505, N507): SỬA CHƯƠNG TRÌNH ĐANG CÓ LỚP, "Áp cho".
 *   Lớp mở sau (mặc định)   chỉ bảng chương trình đổi; lớp cũ đọc bản chụp của nó.
 *   Cả n lớp đang chạy      bản chụp của lớp đổi theo NHÓM Ô vừa sửa, bài chưa có điểm dời / thêm / huỷ theo. Bài đã qua tuần (đã thi, chờ chấm), bài có điểm,
 *                           lịch Head sửa tay giữ nguyên.
 * Mỗi lần lưu ghi một bản đảo (`ghi_dao` loại `sua_ct`): Hoàn tác trả đúng từng dòng.
 */
export type CauHinhCt = { weeks: number | null; lap: number | null; nguong: number | null; bai: readonly BaiTest[]; tenLap: string | null };
/** Cấu hình đang có của một chương trình (dòng `programmes`). */
export function cauHinhCt(conn: any, had: any): CauHinhCt {
  const moc = new Map((conn.prepare('SELECT kind, study_week FROM programme_checkpoints WHERE programme_code = ?').all(had.code) as any[]).map((r) => [r.kind as string, r.study_week as number]));
  const bt = docBaiTest(had.bai_test), tuan = kieuMoc(had.lap_moi_tuan) === 'tuan' && had.weeks;
  return { weeks: had.weeks ?? null, lap: had.lap_moi_tuan ?? null, nguong: had.nguong_dat ?? null, bai: tuan ? dsBai(bt, moc.get('progress'), moc.get('final') ?? had.weeks) : [], tenLap: bt.lap };
}
export const chuBai = (bai: readonly BaiTest[]): string => bai.map((b) => `${b.ten} tuần ${b.tuan}`).join(', ');
export const boMonHien = (conn: any, code: string): string[] =>
  (conn.prepare('SELECT skill FROM programme_skills WHERE programme_code = ? ORDER BY seq, skill').all(code) as any[]).map((x) => x.skill as string);
/** Đợt 81c (N598): mọi ô của màn Chương trình lúc này, để nhật ký Sửa và Hoàn tác so trước / sau bằng một nguồn. */
export function anhCt(conn: any, code: string): Record<string, unknown> {
  const r = conn.prepare('SELECT * FROM programmes WHERE code = ?').get(code) as any, c = cauHinhCt(conn, r);
  return { name: r.name, mon: boMonHien(conn, code), weeks: c.weeks, lapMoiTuan: c.lap, bai: chuBai(c.bai) || null, tenLap: c.tenLap, nguongDat: c.nguong, baoCaoPhTu: r.bao_cao_ph_tu ?? null, status: r.status };
}
export function khacAnhCt(truoc: Record<string, unknown>, sau: Record<string, unknown>): { before: Record<string, unknown>; after: Record<string, unknown> } {
  const doi = Object.keys(sau).filter((k) => JSON.stringify(truoc[k]) !== JSON.stringify(sau[k]));
  return { before: Object.fromEntries(doi.map((k) => [k, truoc[k]])), after: Object.fromEntries(doi.map((k) => [k, sau[k]])) };
}
/** Ô ở màn Chương trình: Độ dài · Mốc Test · Đạt từ. Mỗi hộp chỉ áp đúng ô của nó cho lớp đang chạy. */
export type NhomO = 'so-tuan' | 'moc' | 'nguong';
export type KieuMoc = 'khong' | 'lap' | 'tuan';
export const kieuMoc = (lap: number | null | undefined): KieuMoc => (lap === 0 ? 'khong' : lap ? 'lap' : 'tuan');

const COT = ['so_tuan', 'tuan_giua_khoa', 'tuan_cuoi_khoa', 'progress_week_override', 'moc_lap', 'nguong_dat', 'bai_test'] as const;
type DongLop = { id: number; tuan0: string | null; final_week_override: number | null; so_tuan: number | null; tuan_giua_khoa: number | null; tuan_cuoi_khoa: number | null;
  progress_week_override: number | null; moc_lap: number | null; nguong_dat: number | null; bai_test: string | null };
type Doi = { b: BaiTest; tu: string; sang: string };

/**
 * PHẦN TÍNH của MỘT lớp (không đọc, không ghi bảng): bản chụp mới + bài phải dời, thêm, bỏ. `nay` = thứ Hai tuần này; `coDiem` = khoá bài đã có điểm ở lớp.
 * Bài giữ tuần cũ khi tuần cũ hoặc tuần mới đã qua ở lớp này. Head đã đặt riêng tuần Progress / Final của lớp thì tuần đó thắng.
 */
export function tinhLop(l: DongLop, moi: CauHinhCt, nhom: ReadonlySet<NhomO>, nay: string, coDiem: ReadonlySet<string>): { sau: DongLop; doi: Doi[]; them: string[]; bo: string[] } {
  const ra = { sau: { ...l }, doi: [] as Doi[], them: [] as string[], bo: [] as string[] };
  const kieu = kieuMoc(l.moc_lap);
  if (nhom.has('nguong') && kieu !== 'khong' && moi.lap !== 0) ra.sau.nguong_dat = moi.nguong;
  if (kieu !== kieuMoc(moi.lap)) return ra;   // lớp mở lúc chương trình còn kiểu mốc khác: giữ (đổi kiểu mốc chỉ áp lớp mở sau)
  const bt = docBaiTest(l.bai_test), daBo = bt.bai.filter((b) => b.bo);
  if (kieu === 'khong') { if (nhom.has('so-tuan')) ra.sau.so_tuan = moi.weeks; return ra; }
  if (kieu === 'lap') { if (nhom.has('moc')) { ra.sau.moc_lap = moi.lap; ra.sau.bai_test = ghiBaiTest(daBo, moi.tenLap); } return ra; }

  const W = (n: number | null | undefined) => (l.tuan0 && n ? addDays(l.tuan0, 7 * (n - 1)) : null);
  const qua = (n: number | null | undefined) => { const w = W(n); return !!w && w < nay; };
  const cu = dsBai(bt, l.tuan_giua_khoa, l.tuan_cuoi_khoa ?? l.so_tuan);
  let ds = cu;
  if (nhom.has('moc')) {
    const khoa = (b: BaiTest) => khoaBai(b.k, b.so);
    /* Mỗi bài: `o` = chính bài đó ở lớp (không có = bài mới thêm), `head` = tuần Head đặt riêng. Tuần cũ hoặc tuần mới đã qua: giữ tuần cũ, bài mới thì lớp không nhận. */
    const hang = moi.bai.flatMap((b) => {
      const o = cu.find((x) => khoa(x) === khoa(b)), head = b.k === 'progress' ? l.progress_week_override : b.k === 'final' ? l.final_week_override : null;
      if (!o && b.k !== 'final' && qua(b.tuan)) return [];
      return [{ b, o, head, tuan: o && !head && (qua(o.tuan) || qua(b.tuan)) ? o.tuan : b.tuan }];
    });
    /* Có bài đứng lại thì bài kề nó có thể trùng tuần hoặc nhảy lên trước: bài mới thôi thêm, bài vừa dời về tuần cũ, tới khi tuần của lớp tăng dần. */
    for (let vuong = true; vuong;) {
      vuong = false;
      for (let i = 1; i < hang.length && !vuong; i++) {
        const doiMot = [hang[i], hang[i - 1]];
        if ((doiMot[0].head ?? doiMot[0].tuan!) > (doiMot[1].head ?? doiMot[1].tuan!)) continue;
        const them = doiMot.find((x) => !x.o && x.b.k !== 'final'), lui = doiMot.find((x) => !x.head && x.o?.tuan && x.tuan !== x.o.tuan);
        if (them) hang.splice(hang.indexOf(them), 1); else if (lui) lui.tuan = lui.o!.tuan; else continue;
        vuong = true;
      }
    }
    ds = hang.map(({ b, o, head, tuan }) => {
      const x = { ...b, tuan, ten: o && coDiem.has(khoa(b)) ? o.ten : b.ten };
      if (!o && b.k !== 'final') ra.them.push(khoa(b));
      if (o && !head && tuan !== o.tuan && W(o.tuan) && W(tuan)) ra.doi.push({ b: x, tu: W(o.tuan)!, sang: W(tuan)! });
      return x;
    });
    const cuoi = ds.pop()!;   // `kiemBai`: bài cuối luôn đứng cuối
    for (const o of cu) {
      if (o.k === 'final' || moi.bai.some((b) => khoa(b) === khoa(o))) continue;
      if (qua((o.k === 'progress' ? l.progress_week_override : null) ?? o.tuan)) { ds.push(o); continue; }   // lớp đã qua bài này: giữ cả bài
      daBo.push({ ...o, bo: 1 }); ra.bo.push(khoa(o));
      if (o.k === 'progress') ra.sau.progress_week_override = null;
    }
    ds = [...ds.sort((a, b) => a.tuan! - b.tuan!), cuoi];
    ra.sau.tuan_giua_khoa = ds.find((b) => b.k === 'progress')?.tuan ?? null;
    ra.sau.tuan_cuoi_khoa = cuoi.tuan ?? null;
    ra.sau.bai_test = ghiBaiTest([...ds, ...daBo]);
  }
  /* Số tuần của lớp không ngắn hơn bài muộn nhất lớp còn giữ. Chỉ sửa Đạt từ thì đứng yên. */
  if (nhom.has('so-tuan') || nhom.has('moc')) ra.sau.so_tuan = Math.max((nhom.has('so-tuan') ? moi.weeks : l.so_tuan) ?? 0, ...ds.map((b) => b.tuan ?? 0), l.final_week_override ?? 0, ra.sau.progress_week_override ?? 0);
  return ra;
}

const docLop = (conn: any, code: string): DongLop[] => conn.prepare(
  `SELECT c.id, rp.week_start AS tuan0, c.final_week_override, ${COT.map((c) => `c.${c}`).join(', ')} FROM classes c LEFT JOIN report_periods rp ON rp.id = c.start_period_id
    WHERE c.programme_code = ? AND c.status = 'active' ORDER BY c.id`).all(code);

/** Lớp mở trước khi có bản chụp (`so_tuan` trống) đang đọc thẳng bảng chương trình: chụp giá trị CŨ trước khi chương trình đổi. */
export function chupLopChuaCo(conn: any, code: string, cu: CauHinhCt): void {
  if (!cu.weeks || cu.lap != null) return;
  const tuan = (k: string) => cu.bai.find((b) => b.k === k)?.tuan ?? null;
  conn.prepare(`UPDATE classes SET so_tuan = ?, tuan_giua_khoa = ?, tuan_cuoi_khoa = ? WHERE programme_code = ? AND so_tuan IS NULL AND moc_lap IS NULL AND is_fast_track = 0`)
    .run(cu.weeks, tuan('progress'), tuan('final'), code);
}

export const LY_DO_BO_BAI = 'Chương trình bỏ bài này';
const CHU_THEM_BAI = 'Chương trình thêm bài này';

/** GHI "Cả n lớp đang chạy" (trong giao dịch của nơi gọi, sau khi bảng chương trình đã đổi). Số câu theo số (bài, tuần cũ, tuần mới) khác nhau, không theo lớp hay HV. Trả số lớp nhận. */
export function apChoLopDangChay(conn: any, p: Principal, code: string, moi: CauHinhCt, nhom: ReadonlySet<NhomO>): number {
  const lop = docLop(conn, code), nay = mondayOf(demoToday());
  if (!lop.length) return 0;
  const coDiem = new Map<number, Set<string>>();
  if (nhom.has('moc')) for (const r of conn.prepare(
    `SELECT DISTINCT a.class_id AS lop, a.kind, CASE a.kind WHEN 'checkpoint' THEN a.attempt_no END AS so FROM assessment_attempts a
      WHERE a.class_id IN (${DS_JSON}) AND a.kind IN ('progress', 'final', 'checkpoint') AND a.status != 'cancelled'
        AND EXISTS (SELECT 1 FROM assessment_scores s WHERE s.attempt_id = a.id AND s.raw_score IS NOT NULL)`).all(JSON.stringify(lop.map((l) => l.id))) as any[]) {
    (coDiem.get(r.lop) ?? coDiem.set(r.lop, new Set()).get(r.lop)!).add(khoaBai(r.kind, r.so));
  }
  const kq = lop.map((l) => ({ l, ...tinhLop(l, moi, nhom, nay, coDiem.get(l.id) ?? new Set()) }));
  const doi = kq.filter((x) => COT.some((c) => (x.sau[c] ?? null) !== (x.l[c] ?? null)));
  if (doi.length) conn.prepare(`UPDATE classes SET ${COT.map((c, i) => `${c} = json_extract(j.value, '$[${i + 1}]')`).join(', ')} FROM json_each(?) j WHERE classes.id = json_extract(j.value, '$[0]')`)
    .run(JSON.stringify(doi.map((x) => [x.l.id, ...COT.map((c) => x.sau[c] ?? null)])));

  /* Bài đổi tuần: các lớp cùng bài, cùng tên, cùng tuần cũ và mới đi chung một lần gọi. */
  const nhomDoi = new Map<string, Doi & { lop: number[] }>();
  for (const x of kq) for (const d of x.doi) {
    const k = [khoaBai(d.b.k, d.b.so), d.tu, d.sang, d.b.ten].join('|');
    (nhomDoi.get(k) ?? nhomDoi.set(k, { ...d, lop: [] }).get(k)!).lop.push(x.l.id);
  }
  const ky = ensurePeriods([...nhomDoi.values()].flatMap((d) => [d.tu, d.sang]));
  for (const { b, tu, sang, lop: ids } of nhomDoi.values()) {
    doiBaiTheoMoc(p, ids, { k: b.k, so: b.so }, tu, sang, { ky, ten: b.ten });
    if (b.k !== 'checkpoint') doiViecTheoMoc(ids, b.k, tu, sang);
  }
  if (nhomDoi.size) capNhatConOChoLop([...nhomDoi.values()].flatMap((d) => d.lop));

  const khoaLop = (chon: 'bo' | 'them') => kq.flatMap((x) => x[chon].map((k) => `${x.l.id}:${k}`));
  const bo = khoaLop('bo'), them = khoaLop('them');
  if (bo.length) {
    const ids = (conn.prepare(`SELECT a.id ${BAI_CHO_DOI_SQL} AND a.status = 'planned' AND a.class_id || ':' || CASE a.kind WHEN 'checkpoint' THEN 'checkpoint:' || a.attempt_no ELSE a.kind END IN (${DS_JSON})
        AND NOT EXISTS (SELECT 1 FROM attempt_skills kt JOIN report_periods rt ON rt.id = kt.planned_period_id WHERE kt.attempt_id = a.id AND kt.required = 1 AND kt.sit_status NOT IN ('cancelled', 'absent') AND rt.week_start < ?)`)
      .all(JSON.stringify(kq.filter((x) => x.bo.length).map((x) => x.l.id)), JSON.stringify(bo), nay) as any[]).map((r) => r.id as number);
    huyLuotChuaDiem(p.userId, ids, LY_DO_BO_BAI);
    capNhatConOCho(ids);
  }
  if (them.length) taoBaiThuongMacDinh((conn.prepare(
    `SELECT cy.id FROM enrollments e JOIN students s ON s.id = e.student_id JOIN learning_cycles cy ON cy.student_id = s.id AND cy.status = 'active' AND cy.route IS NULL
      WHERE e.class_id IN (${DS_JSON}) AND e.status = 'active' AND ${HV_DANG_HOC_SQL('s')}`).all(JSON.stringify(kq.filter((x) => x.them.length).map((x) => x.l.id))) as any[]).map((r) => r.id as number),
  p.userId, undefined, { chi: new Set(them), chu: CHU_THEM_BAI });
  return kq.filter((x) => nhom.has('nguong') ? kieuMoc(x.l.moc_lap) !== 'khong' : kieuMoc(x.l.moc_lap) === kieuMoc(moi.lap)).length;
}

export const LOAI_DAO_CT = 'sua_ct';
/** Mọi dòng một lần lưu chương trình chạm tới. `chay` = có áp cho lớp đang chạy. */
function dongChup(code: string, lop: string, chay: boolean): DongChup[] {
  const luotCua = `(class_id IN (${DS_JSON}) OR (kind = 'mt0' AND cycle_id IN (SELECT f.cycle_id FROM assessment_attempts f WHERE f.kind = 'final' AND f.class_id IN (${DS_JSON}))))`;
  const con = `attempt_id IN (SELECT id FROM assessment_attempts WHERE ${luotCua})`, luot = [lop, lop], theoLop = `class_id IN (${DS_JSON})`;
  return [
    { bang: 'programmes', dk: 'code = ?', args: [code], k: 'sua' },
    { bang: 'programme_checkpoints', dk: 'programme_code = ?', args: [code], k: 'ca' },
    { bang: 'classes', dk: 'programme_code = ?', args: [code], k: 'sua' },
    ...(!chay ? [] : [
      { bang: 'assessment_attempts', dk: luotCua, args: luot, k: 'ca' },
      { bang: 'attempt_skills', dk: con, args: luot, k: 'ca' },
      { bang: 'attempt_skill_skips', dk: con, args: luot, k: 'ca' },
      { bang: 'assessment_scores', dk: con, args: luot, k: 'sua' },
      { bang: 'attempt_schedule_history', dk: con, args: luot, k: 'them' },
      { bang: 'journey_events', dk: `ref_table = 'assessment_attempts' AND ref_id IN (SELECT id FROM assessment_attempts WHERE ${luotCua})`, args: luot, k: 'them' },
      ...['bao_cao_ph', 'bao_cao_ph_dot', 'bao_cao_ph_han', 'bao_cao_ph_bo_em', 'bao_cao_ph_ls', 'bao_cao_ph_nguoi'].map((bang) => ({ bang, dk: theoLop, args: [lop], k: 'ca' as const })),
      { bang: 'lenh_chuyen_lop', dk: `lop_nguon_id IN (${DS_JSON})`, args: [lop], k: 'sua' },
      { bang: 'case_interventions', dk: `status = 'started' AND case_id IN (SELECT sc.id FROM sos_cases sc JOIN enrollments e ON e.student_id = sc.student_id AND e.status = 'active' WHERE e.class_id IN (${DS_JSON}))`, args: [lop], k: 'sua' },
    ] satisfies DongChup[]),
  ];
}

/** Chạy lần lưu `fn` có chụp để Hoàn tác (trong `tx` của nơi gọi). Không dòng nào đổi thì không có `dao`. */
export function voiHoanTacCt<T extends object>(conn: any, p: Principal, code: string, chay: boolean, fn: () => T): T & { dao?: number } {
  const lop = JSON.stringify(chay ? docLop(conn, code).map((l) => l.id) : []);
  const { kq, g } = chupKhac(conn, dongChup(code, lop, chay), () => { const r = fn(); if (chay) xaMoc(); return r; });   // mốc PA theo tuần Final mới: điền ngay để Hoàn tác trả được
  if (g.rong) return kq;
  const id = (conn.prepare('SELECT rowid AS id FROM programmes WHERE code = ?').get(code) as any).id as number;
  return { ...kq, dao: luuGhiDao(conn, { loai: LOAI_DAO_CT, bang: 'programmes', id, nguoi: p.userId, ghi: g }) };
}

type Muc = { k: string; bang: string; truoc: any[]; sau: any[] };
export const hoanTacChuongTrinh = (...a: Parameters<typeof hoanTacGop>): ReturnType<typeof hoanTacGop> => ghiGop(() => hoanTacGop(...a));
/** POST /admin/programmes/hoan-tac { dao }: chỉ người vừa lưu, trong `HOAN_TAC_PHUT`. Có gì đổi sau đó (kể cả điểm vừa nhập) → 409, không đảo một phần. */
function hoanTacGop(p: Principal, daoVao: unknown): { ok: true; code: string } {
  require_(p, PERMISSIONS.ADMIN_CONFIG, { anyScope: true }, 'Chỉ Quản trị hệ thống sửa được chương trình.');
  const conn = db();
  const g = conn.prepare('SELECT * FROM ghi_dao WHERE id = ? AND loai = ?').get(Number(daoVao), LOAI_DAO_CT) as BanGhiDao | undefined;
  if (!g) throw notFound('Không còn bản ghi để hoàn tác.');
  if (g.nguoi !== p.userId) throw loi(403, 'Chỉ người vừa lưu hoàn tác được.');
  if (Date.now() - Date.parse(g.luc) > HOAN_TAC_PHUT * 60_000) throw loi(409, 'Đã quá {n} phút, sửa trực tiếp ở bảng Chương trình.', { n: HOAN_TAC_PHUT });
  const muc = JSON.parse(g.du_lieu) as Muc[];
  const cua = (bang: string, k?: string) => muc.filter((m) => m.bang === bang && (!k || m.k === k));
  const luot = cua('assessment_attempts').flatMap((m) => m.truoc.map((d) => d.__r as number)), lop = cua('classes').flatMap((m) => m.truoc.map((d) => d.__r as number));
  const doiBai = cua('classes', 'sua').flatMap((m) => m.truoc.filter((d, i) => ['bai_test', 'tuan_giua_khoa', 'tuan_cuoi_khoa'].some((c) => d[c] !== m.sau[i][c])).map((d) => d.__r as number));
  const code = (conn.prepare('SELECT code FROM programmes WHERE rowid = ?').get(g.doi_tuong_id) as any)?.code as string;
  const coDiemSau = () => conn.prepare(`SELECT 1 FROM assessment_scores WHERE attempt_id IN (${DS_JSON}) AND (raw_score IS NOT NULL OR band IS NOT NULL) LIMIT 1`).get(JSON.stringify(luot));
  const coBaiSau = () => conn.prepare(`SELECT 1 FROM assessment_attempts WHERE class_id IN (${DS_JSON}) AND created_at > ? LIMIT 1`).get(JSON.stringify(doiBai), g.luc);
  docKhiMo([coDiemSau, coBaiSau, ...cauDaoLai(conn, g)]);
  try {
    tx(() => {
      /* Mọi lượt lần lưu chạm tới lúc đó đều chưa có điểm: nay có điểm = nhập sau. HV vào lớp sau đó đã nhận bài theo bản mới. */
      if (coDiemSau() || coBaiSau()) throw loi(409, DA_DOI_SAU);
      conn.pragma('defer_foreign_keys = ON');
      clearScoringModeCache();
      const truoc = anhCt(conn, code);
      daoLai(conn, g, p.userId);
      for (const id of lop) if (luot.length) ghiSoTheoLop(id);
      /* Đợt 81c (N598): ghi rõ trả ô nào về đâu. Chưa ai sửa gì từ lần lưu đó nên "Áp cho" là của dòng Sửa mới nhất. */
      const apCho = (conn.prepare(`SELECT json_extract(after_json, '$.apCho') AS a FROM audit_logs WHERE entity_type = 'programmes' AND entity_label = ? AND action = 'programme_updated' ORDER BY id DESC LIMIT 1`).get(code) as any)?.a;
      const { before, after } = khacAnhCt(truoc, anhCt(conn, code));
      writeAudit({ actorUserId: p.userId, action: 'programme_undone', entityType: 'programmes', entityLabel: code, before, after: { ...after, ...(apCho ? { apCho } : {}) } });
    });
  } catch (e: any) {
    if (/constraint/i.test(String(e?.code ?? '') + String(e?.message ?? ''))) throw loi(409, DA_DOI_SAU);   // bài vừa thêm đã có người ghi gì vào
    throw e;
  }
  return { ok: true, code };
}
