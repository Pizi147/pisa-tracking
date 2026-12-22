/**
 * N348 (chủ SP 22/12): `npm run sua-lich-mt` — lịch MT Monbay theo DSHS, điền điểm Listening / Reading còn trống.
 * Luật 0–15: `docs/superpowers/specs/2026-12-22-lich-mt-monbay/thiet-ke.md`. HV, lớp, ngày sinh ở đây đều BỊA.
 */
import * as XLSX from 'xlsx';
import type { YThucTestKit } from './yThuc.tests.ts';

/** Tệp DSHS giả đúng khuôn: tiêu đề dòng 9, HV từ dòng 11, tên K, lớp I / H, lộ trình U, mười ô MT AQ–AZ. */
type HangGia = { ten: string; sinh?: unknown; lop?: string; lopH?: string; loTrinh?: string; mt?: (string | null)[] };
export function tepDshs(hang: HangGia[], trang = 'THÁNG 12'): Uint8Array {
  const ws: XLSX.WorkSheet = {};
  const o = (dc: string, v: unknown) => { if (v !== undefined && v !== null) ws[dc] = typeof v === 'number' ? { t: 'n', v, z: 'm/d/yy' } : { t: 's', v: String(v) }; };
  o('H9', 'LỚP'); o('I9', 'LINK DSHS'); o('K9', 'HỌ VÀ TÊN'); o('L9', 'NGÀY SINH'); o('U9', 'LỘ TRÌNH');
  hang.forEach((h, i) => {
    const d = 11 + i;
    o(`K${d}`, h.ten); o(`L${d}`, h.sinh); o(`I${d}`, h.lop); o(`H${d}`, h.lopH); o(`U${d}`, h.loTrinh);
    (h.mt ?? []).forEach((c, k) => o(XLSX.utils.encode_col(XLSX.utils.decode_col('AQ') + k) + d, c));
  });
  o(`H${11 + hang.length}`, 'LINK DSHS');
  o(`K${12 + hang.length}`, 'Dòng Sau Bảng');
  ws['!ref'] = `A1:AZ${12 + hang.length}`;
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, trang);
  return new Uint8Array(XLSX.write(wb, { type: 'array', bookType: 'xlsx' }));
}
/** Số ngày kiểu Excel của một ngày. */
const soExcel = (iso: string) => Math.round((Date.parse(`${iso}T00:00:00Z`) - Date.UTC(1899, 11, 30)) / 86_400_000);
type ThiGia = { ten: string; lop: string; l?: number | null; r?: number | null; luc: string; bai?: string };
export const tepThi = (ds: ThiGia[]) => ['\ufeff"ID","Name","Mock Test","School","DOB","L Band","L Score","R Band","R Score","W Band","W Score","Speaking","Result Sent","Registered"',
  ...ds.map((x, i) => [i + 1, x.ten, x.bai ?? 'LT1T Mock Test 1.1', x.lop, 'null', x.l ?? '', '', x.r ?? '', '', '', '', '', '', x.luc].map((v) => `"${String(v).replace(/"/g, '""')}"`).join(','))].join('\n');

export async function runPrSuaLichMtTests(t: YThucTestKit) {
  const { check, assert } = t as any;
  console.log('\nN348 · Sửa lịch MT theo DSHS (sua-lich-mt)');
  const { docDshs, docLuotThi, docTuan, khoaTen, tuanVaoFt } = await import('../ops/suaLichMtDoc.ts');
  const bang = (a: unknown, b: unknown, chu: string) => assert(JSON.stringify(a) === JSON.stringify(b), `${chu}: ${JSON.stringify(a)} ≠ ${JSON.stringify(b)}`);

  check('SLM-1 · đọc mã tuần: gõ lệch chuẩn vẫn ra đúng thứ Hai; W5 của tháng 4 tuần = tuần kế; chữ thường → null', () => {
    bang(docTuan('W1 JNUE 2026'), docTuan('W1 JUN 2026'), 'JNUE');
    bang(docTuan('W1 JUN 2026'), '2026-06-01', 'W1 JUN');
    bang(docTuan('W4 DEC 2026'), '2026-12-21', 'W4 DEC');
    bang(docTuan('W2SEPT 2026'), '2026-09-07', 'W2SEPT');
    bang(docTuan('W3 AUGUST 2026 (chuyển từ W2 AUGUST)'), '2026-08-17', 'lấy mã tuần đầu ô');
    bang(docTuan('W1 FEB  2027'), '2027-02-01', 'hai dấu cách');
    bang(docTuan('W5 JAN 2027'), '2027-02-01', 'tháng chỉ có 4 tuần: W5 = tuần ngay sau W4 (bảng chủ SP đã duyệt)');
    for (const x of ['chờ xếp', '', 'W6 JAN 2027', 'W1 XYZ 2026']) bang(docTuan(x), null, `"${x}"`);
  });

  check('SLM-2 · khoá tên: bỏ dấu, ngoặc kép, đuôi ghi chú', () => {
    const k = khoaTen('Do Van Bia');
    for (const x of ['Đỗ  Văn "Bịa" (Retake Nói)', 'ĐỖ VĂN BỊA\nQuay lại học từ W2 Aug', 'Đỗ Văn Bịa - Refire', 'Đỗ Văn Bịa\r\nHS đã cọc nhưng chưa đi học', 'Đỗ Văn Bịa\nTạm dừng đến hết tháng 12', ' đỗ văn bịa ']) bang(khoaTen(x), k, x);
    assert(khoaTen('Đỗ Văn Bia Hai') !== k, 'tên khác thì khoá khác');
  });

  check('SLM-3 · DSHS: tên, ngày sinh hai cách đọc, lớp I / H, kỹ năng, hết lượt, ô lạ, dừng ở LINK DSHS', () => {
    const ds = docDshs(tepDshs([
      { ten: 'Đỗ Văn Bịa', sinh: soExcel('2009-03-05'), lop: 'MB FT 901', loTrinh: 'FT 5', mt: ['W5 DEC 2026 (W)', 'W1 NOV 2026 - Không có số lần test trong gói', 'W2 DEC 2026 - Học KCK', 'chờ xếp', 'W3 DEC 2026 (S+W)', 'W3 DEC 2026\nL', 'W4 DEC 2026\n(tặng thêm)'] },
      { ten: 'Lê Thị Vờ', sinh: soExcel('2009-03-25'), lopH: 'MB FT 902' },
      { ten: '', mt: ['W1 NOV 2026'] },
    ]), 'THÁNG 12');
    bang(ds.map((d) => d.dong), [11, 12], 'dòng trống tên và dòng sau LINK DSHS không tính');
    bang(ds[0].sinh, ['2009-03-05', '2009-05-03'], 'ngày ≤ 12: hai cách đọc');
    bang(ds[1].sinh, ['2009-03-25'], 'ngày > 12: một cách');
    bang([ds[0].lop, ds[1].lop], ['MB FT 901', 'MB FT 902'], 'lớp cột I, trống thì H');
    bang(ds[0].mt.map((m) => [m.cot, m.tuan, m.kyNang, m.hetLuot]), [
      [1, '2026-12-28', ['writing'], false], [2, '2026-11-02', null, true], [3, '2026-12-07', null, true],
      [5, '2026-12-14', ['speaking', 'writing'], false], [6, '2026-12-14', ['listening'], false], [7, '2026-12-21', null, false]], 'ô MT');
    bang(ds[0].oLa, ['chờ xếp'], 'ô lạ');
    let loi = ''; try { docDshs(tepDshs([]), 'THÁNG 1'); } catch (e: any) { loi = String(e.message); }
    assert(loi.includes('THÁNG 12'), `trang không có → lỗi kể tên các trang: ${loi}`);
  });

  check('SLM-4 · lượt thi: giờ Việt Nam, bỏ Placement, chỉ lớp FT / REFIRE, đuôi dd/mm của tên', () => {
    const m = docLuotThi(tepThi([
      { ten: 'Do Van Bia', lop: 'MB FT 901', l: 5, r: 5.5, luc: '2026-12-20T18:30:00Z' },
      { ten: 'Đỗ Văn Bịa 05/03', lop: 'FT901', l: 6, r: null, luc: '2026-12-01T03:00:00.123+00:00' },
      { ten: 'Đỗ Văn Bịa', lop: 'MB REFIRE 12', l: 0, r: 4, luc: '2026-11-03T03:00:00Z' },
      { ten: 'Đỗ Văn Bịa', lop: 'MB FT 901', l: 7, r: 7, luc: '2026-11-03T03:00:00Z', bai: 'Placement Test 1' },
      { ten: 'Đỗ Văn Bịa', lop: 'MB BE 112', l: 7, r: 7, luc: '2026-11-03T03:00:00Z' },
    ]));
    bang([...m.keys()], [khoaTen('Do Van Bia')], 'một khoá');
    bang(m.get(khoaTen('Do Van Bia')), [
      { tuan: '2026-11-02', lop: 'MB REFIRE 12', duoiNgay: null, listening: 0, reading: 4 },
      { tuan: '2026-11-30', lop: 'FT901', duoiNgay: '05/03', listening: 6, reading: null },
      { tuan: '2026-12-21', lop: 'MB FT 901', duoiNgay: null, listening: 5, reading: 5.5 }], 'cũ → mới');
  });

  check('SLM-5 · tuần vào FT: chỉ khi tuần bắt đầu web = đầu đoạn Normal / Pre Found', () => {
    const lt = 'Tháng 05/2027\r\nPre Found từ tuần 4 tháng 7 - đến hết tuần 1 tháng 8 (3 tuần)\r\nNormal 4 từ tuần 2 tháng 8 - đến hết tuần 2 tháng 12\r\nFT 5 Từ tuần 3 tháng 12 - đến hết tuần 02 tháng 05/2027 (20 tuần)';
    bang(tuanVaoFt(lt, docTuan('W2 AUG 2026')!), '2026-12-14', 'đầu đoạn Normal');
    bang(tuanVaoFt(lt, docTuan('W4 JUL 2026')!), '2026-12-14', 'đầu đoạn Pre Found');
    bang(tuanVaoFt(lt, docTuan('W3 AUG 2026')!), '2026-12-14', 'lệch 1 tuần');
    bang(tuanVaoFt(lt, docTuan('W1 OCT 2026')!), null, 'lệch xa');
    bang(tuanVaoFt('Normal Từ tuần 1 tháng 11 - Hết tuần 3 tháng 3/2027\nFT 5 Từ tuần 4 tháng 3 - hết tuần 1 tháng 8/2027', docTuan('W1 NOV 2026')!), docTuan('W4 MAR 2027'), 'sang năm sau');
    bang(tuanVaoFt('Normal Từ tuần 3 tháng 12 - Hết tuần 5 tháng 4/2027\nFT 5 Từ tuần 1 tháng 5/2027', docTuan('W3 DEC 2026')!), docTuan('W1 MAY 2027'), 'năm ghi rõ');
    bang(tuanVaoFt('Normal từ tuần 1 tháng 10\nFT5 từ W2 Nov - khi thi', docTuan('W1 OCT 2026')!), docTuan('W2 NOV 2026'), 'mã W');
    bang(tuanVaoFt('Normal từ tuần 1 tháng 10\nFT5 từ W5/Tháng 10', docTuan('W1 OCT 2026')!), docTuan('W5 OCT 2026'), 'W5/Tháng 10');
    bang(tuanVaoFt('FT 12 Từ tuần 2 tháng 6\nFT5 Từ tuần 3 tháng 8', docTuan('W2 JUN 2026')!), null, 'không có Normal');
    bang(tuanVaoFt('', '2026-10-05'), null, 'trống');
    bang(tuanVaoFt('Normal  Tuần 5 Tháng 10 đến tuần 4/Tháng 4 - 24 tuần - 96 buổi\nFT 6 Tuần 5/Tháng 4 đến tuần 3 tháng 5\nFT 8 từ W2/T7', docTuan('W5 OCT 2025')!), docTuan('W5 APR 2026'), 'không có chữ "từ"');
    bang(tuanVaoFt('Nomal 4 Từ tuần 3 tháng 3 - đến hết tuần 1 tháng 6 (12 tuần)4 buổi\nNomal 8 Từ tuần 2 tháng 6\nFT 10 Từ tuần 4 tháng 7', docTuan('W3 MAR 2026')!), docTuan('W4 JUL 2026'), 'gõ thiếu chữ Nomal');
    bang(tuanVaoFt('Normal  Tuần 2 tháng 12 đến tuần 1 Tháng 6\nFT12 từ W2 June đến hết W2 Aug\nFT5 Tuần 3 tháng 8', docTuan('W2 DEC 2025')!), docTuan('W2 JUN 2026'), 'tháng tiếng Anh');
  });

  /* ---------------------------------------------------------------- Việc 2: tính kế hoạch sửa. Tuần ghi bằng số: 0 = tuần này, -3 = ba tuần trước. */
  const { conn, P } = t as any;
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  const { demoToday } = await import('../demoConfig.ts');
  const { mondayOf, weekInfo, ensurePeriod } = await import('../platform/week.ts');
  const { addDays } = await import('../util.ts');
  const { apLichMacDinh } = await import('../classes/schedule.ts');
  const S = await import('../ops/suaLichMt.ts');
  type DongDshs = import('../ops/suaLichMtDoc.ts').DongDshs;
  type LuotThi = import('../ops/suaLichMtDoc.ts').LuotThi;

  const T0 = mondayOf(demoToday());
  const w = (n: number) => addDays(T0, 7 * n);
  const n = (iso: string | null | undefined) => (iso ? Math.round((Date.parse(iso) - Date.parse(T0)) / 604_800_000) : null);
  const mot = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const hang = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const bangCo = hang(`SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite\\_%' ESCAPE '\\'`).map((x) => x.name as string);
  const demHet = () => JSON.stringify(bangCo.map((b) => [b, mot(`SELECT COUNT(*) AS n FROM "${b}"`).n]));
  const LUC = `${w(-30)}T02:00:00.000Z`;
  const them = (b: string, o: Record<string, unknown>) => Number(conn.prepare(`INSERT INTO ${b} (${Object.keys(o).join(', ')}) VALUES (${Object.keys(o).map(() => '?').join(', ')})`).run(...Object.values(o)).lastInsertRowid);
  const ky = (k: number | null) => (k === null ? null : ensurePeriod(w(k)).id);
  const KN = ['listening', 'reading', 'writing', 'speaking'] as const;
  /** [hành động, tuần, lý do, có người làm, kỹ năng] */
  type Ls = [string, number | null, string | null, boolean?, string?];
  type MtGia = { so: number; goc: number | null; thi?: number | null; band?: Record<string, number>; kn?: Record<string, Record<string, unknown>>; ls?: Ls[]; tt?: string };
  type HvGia = { ten: string; sinh?: string; cn?: string; lop?: string; batDau?: number; tt?: string; mt?: MtGia[]; lt?: string };
  const MAY: Ls[] = [];
  const tay = (k: number, lyDo = 'Bận thi học kỳ'): Ls[] => KN.map((x): Ls => ['skill_week_set', k, lyDo, true, x]);
  let stt = 0;
  const cnCua = (ma: string) => mot('SELECT id FROM branches WHERE code = ?', ma)?.id ?? them('branches', { code: ma, name: `Chi nhánh ${ma}`, created_at: LUC });
  const lopCua = (cn: number, code: string) => mot('SELECT id FROM classes WHERE code = ?', code)?.id
    ?? them('classes', { code, branch_id: cn, kind: 'fast_track', route: 'LT1', is_fast_track: 1, created_at: LUC });
  const dungHv = (o: HvGia) => {
    const cn = cnCua(o.cn ?? 'SLM'), lop = lopCua(cn, o.lop ?? 'SL FT 901'), ma = ++stt;
    const id = them('students', { student_code: `SLM${ma}`, full_name: o.ten, normalized_name: o.ten.toLowerCase(), dob: o.sinh ?? '2009-03-25', branch_id: cn, status: o.tt ?? 'active', created_at: LUC });
    them('enrollments', { student_id: id, class_id: lop, status: 'active', started_at: w(-30), created_at: LUC });
    const cy = them('learning_cycles', { student_id: id, seq: 1, route: 'LT1', target_score: 5, start_period_id: ky(o.batDau ?? -8), started_at: w(-30), status: 'active', created_at: LUC });
    const luot = (o.mt ?? []).map((m) => {
      const thi = m.thi === undefined ? m.goc : m.thi;
      const a = them('assessment_attempts', { cycle_id: cy, student_id: id, attempt_no: m.so, kind: 'mock', class_id: lop, planned_period_id: ky(thi), plan_source: 'auto', status: m.tt ?? 'planned', target_at_attempt: 5, created_at: LUC, updated_at: LUC });
      conn.prepare('UPDATE assessment_attempts SET tuan_goc_id = ? WHERE id = ?').run(ky(m.goc), a);
      for (const k of KN) {
        const { tuan, ...khac } = (m.kn?.[k] ?? {}) as Record<string, any>;
        const { vang, ...cot } = khac;
        them('attempt_skills', { attempt_id: a, skill: k, planned_period_id: ky(tuan === undefined ? thi : tuan), plan_source: 'auto', sit_status: m.band?.[k] !== undefined ? 'sat' : 'scheduled', created_at: LUC, ...cot });
        if (m.band?.[k] !== undefined) them('assessment_scores', { attempt_id: a, skill: k, band: m.band[k], entered_by: P.admin.userId, entered_at: LUC });
        else if (vang !== undefined) them('assessment_scores', { attempt_id: a, skill: k, no_show_at: LUC, no_show_by: P.admin.userId, no_show_period_id: ky(vang) });
      }
      for (const [action, tuan, reason, nguoi, kyNang] of [['created', m.goc, 'Lịch MT mặc định'] as Ls, ...(m.ls ?? MAY)]) {
        them('attempt_schedule_history', { attempt_id: a, action, field: kyNang ?? 'planned_period', new_value: tuan === null ? null : weekInfo(w(tuan)).code, reason, actor_user_id: nguoi === false ? null : P.admin.userId, created_at: LUC });
      }
      return a;
    });
    return { id, cy, luot, o };
  };
  type HvThu = ReturnType<typeof dungHv>;
  type OGia = number | { k: number; kyNang?: string[]; het?: boolean };
  const dong = (d: number, h: HvThu | HvGia, mt: OGia[], them2: Partial<DongDshs> = {}): DongDshs => {
    const o = 'o' in h ? h.o : h;
    return { dong: d, ten: o.ten, sinh: [o.sinh ?? '2009-03-25'], lop: (o.lop ?? 'SL FT 901'), loTrinh: o.lt ?? '', oLa: [],
      mt: mt.map((x, i) => { const y = typeof x === 'number' ? { k: x } : x; return { cot: i + 1, tuan: w(y.k), kyNang: y.kyNang ?? null, hetLuot: !!y.het, chu: weekInfo(w(y.k)).code }; }), ...them2 };
  };
  const thiCua = (...ds: { ten: string; k: number; l?: number | null; r?: number | null; lop?: string; duoi?: string }[]) => {
    const m = new Map<string, LuotThi[]>();
    for (const x of ds) m.set(khoaTen(x.ten), [...(m.get(khoaTen(x.ten)) ?? []), { tuan: w(x.k), lop: x.lop ?? 'SL FT 901', duoiNgay: x.duoi ?? null, listening: x.l ?? null, reading: x.r ?? null }]);
    return m;
  };
  const thu = (fn: () => void) => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const tinh = (ds: DongDshs[], thi = thiCua()) => { const truoc = demHet(); const kh = S.tinhSuaLichMt('SLM', ds, thi); bang(demHet(), truoc, 'chỉ đọc: số dòng mọi bảng y nguyên'); return kh; };
  /** Rút gọn một HV: đổi [số cũ, số mới, gốc, thi, kỹ năng] · thêm [số, gốc, thi] · huỷ [số]. */
  const gon = (kh: any, h: HvThu, d = 11) => {
    const x = kh.hv.find((y: any) => y.dong === d);
    const so = (id: number) => h.o.mt![h.luot.indexOf(id)]?.so ?? 'máy tạo';
    return { doi: (x?.doi ?? []).map((y: any) => [y.soCu, y.soMoi, n(y.gocMoi), n(y.thiMoi), ...(y.kyNang ? [y.kyNang.join()] : [])]), them: (x?.them ?? []).map((y: any) => [y.so, n(y.goc), n(y.thi)]),
      huy: (x?.huy ?? []).map((y: any) => so(y.attemptId)), yen: kh.deYen.filter((y: any) => y.dong === d).map((y: any) => so(y.attemptId)) };
  };
  const KHONG = { doi: [], them: [], huy: [], yen: [] };
  const mong = (kh: any, h: HvThu, m: Partial<typeof KHONG> | any, chu: string, d = 11) => bang(gon(kh, h, d), { ...KHONG, ...m }, chu);
  const xem = (kh: any, d: number) => kh.canXem.filter((x: any) => x.dong === d).map((x: any) => x.cho);
  const TEN = 'Đỗ Văn Bịa';

  check('SLM-6 · MT dời tay hay máy (luật 0): theo lần chọn cuối của người, tuần đang ghi phải đúng tuần đó', () => thu(() => {
    const loai = (m: Omit<MtGia, 'so'>) => {
      const h = dungHv({ ten: `${TEN} ${stt}`, mt: [{ so: 1, ...m }] });
      const ls = hang(`SELECT action AS action, field AS kyNang, new_value AS moi, reason AS lyDo, actor_user_id AS nguoi FROM attempt_schedule_history WHERE attempt_id = ? ORDER BY id`, h.luot[0]);
      return S.loaiDoi(ls, m.goc === null ? null : w(m.goc), w((m.thi ?? m.goc)!));
    };
    bang(loai({ goc: 3 }), 'may', 'Lịch MT mặc định');
    bang(loai({ goc: 3, ls: tay(3) }), 'tay', 'dời tay');
    bang(loai({ goc: 5, ls: [...tay(3), ['skill_week_set', 5, 'Dời theo MT1']] }), 'may', 'dời tay rồi máy kéo theo MT1');
    bang(loai({ goc: 5, ls: [...tay(3), ['skill_week_set', 5, 'Lùi theo MT1 — giữ thứ tự MT']] }), 'may', 'lùi theo');
    bang(loai({ goc: 3, thi: 5, ls: [...tay(3), ['skill_week_moved_absence', 5, 'Dời do vắng lần 1', false]] }), 'tay', 'dời tay rồi vắng, gốc còn đúng');
    bang(loai({ goc: 1, thi: 3, ls: tay(3) }), 'chi-goc', 'gốc do máy, tuần thi do người');
    bang(loai({ goc: 3, thi: 5, ls: [['skill_week_moved_absence', 5, 'Dời do vắng lần 1', false]] }), 'may', 'mặc định rồi máy dời vì vắng');
    bang(loai({ goc: 3, ls: [['created', 3, null]] }), 'tay', 'tự tạo MT');
    bang(loai({ goc: 3, ls: [...tay(3), ['skill_unscheduled', null, 'Huỷ lịch']] }), 'may', 'dời tay rồi bỏ lịch');
    bang(loai({ goc: 0, ls: [['skill_week_set', 0, 'Nhập điểm sớm — dời về tuần này']] }), 'may', 'nhập điểm sớm');
    bang(loai({ goc: 3, ls: [['skill_week_set', 3, 'Khớp lịch theo DSHS T11']] }), 'tay', 'khớp DSHS T11 là người làm');
    bang(loai({ goc: 3, ls: [['week_set', 3, 'Sửa theo DSHS', false]] }), 'may', 'lệnh này sửa thì không thành dời tay');
    const rieng = (k: number, ...kn: string[]) => kn.map((x): Ls => ['skill_week_set', k, null, true, x]);
    bang(loai({ goc: 4, thi: 4, ls: [...rieng(4, 'writing'), ...rieng(3, 'listening', 'reading', 'speaking')] }), 'tay', 'mỗi kỹ năng một tuần: gốc là tuần muộn, dòng cuối là tuần sớm');
    bang(loai({ goc: 4, thi: 4, ls: [['created', 4, null], ...rieng(3, 'speaking')] }), 'tay', 'tự tạo MT rồi dời riêng Speaking');
    bang(loai({ goc: 4, thi: 4, ls: [...rieng(4, 'writing'), ['skill_unscheduled', null, null, true, 'speaking']] }), 'tay', 'bỏ lịch một kỹ năng, kỹ năng khác vẫn do người xếp');
    bang(loai({ goc: 3, thi: 6, ls: tay(3) }), 'may', 'gốc còn đúng nhưng máy kéo tuần thi, không phải vì vắng (N221)');
    const daSua: Ls = ['week_set', 2, 'Sửa theo DSHS', false];
    bang(loai({ goc: 2, thi: 5, ls: [...tay(3), ['skill_week_moved_absence', 5, 'Dời do vắng lần 1', false], daSua] }), 'tay', 'người chọn, rồi lệnh này sửa gốc: chạy lại vẫn là dời tay');
    bang(loai({ goc: 5, ls: [...tay(3), daSua, ...tay(4), ['skill_week_set', 5, 'Dời theo MT1']] }), 'may', 'người chọn lại sau khi sửa: xét như thường');
  }));

  check('SLM-7 · dời tay rồi đổi tuần bắt đầu kéo cả gốc lẫn tuần thi (N221) → máy, về DSHS', () => thu(() => {
    const h = dungHv({ ten: TEN, batDau: 2, mt: [{ so: 1, goc: 4, ls: tay(4) }] });
    conn.prepare('UPDATE learning_cycles SET start_period_id = ? WHERE id = ?').run(ky(6), h.cy);
    const kq = apLichMacDinh(h.cy, P.admin.userId, { theoMoc: true, khongVeQua: true });
    assert(kq.moved.length === 1, `lịch mặc định phải kéo MT1: ${JSON.stringify(kq)}`);
    const toi = n(kq.moved[0].weekStart)!;
    const kh = tinh([dong(11, h, [toi + 2])]);
    bang(gon(kh, h).doi.filter((x: any) => x[0] === 1), [[1, 1, toi + 2, toi + 2]], 'về tuần DSHS');
    bang(gon(kh, h).yen, [], 'không phải dời tay');
  }));

  check('SLM-8 · ghép HV: tên + ngày sinh; ngày / tháng đảo; hai hồ sơ → nhiều; lệch ngày sinh mà cùng lớp chỉ một → nhận', () => thu(() => {
    const a = dungHv({ ten: TEN, sinh: '2009-03-05', mt: [{ so: 1, goc: 3 }] });
    const b = dungHv({ ten: TEN, sinh: '2010-07-20', lop: 'SL FT 902', mt: [{ so: 1, goc: 3 }] });
    const ai = (d: DongDshs) => { const kh = tinh([d]); return kh.hv[0]?.studentId ?? xem(kh, 11).join(); };
    bang(ai(dong(11, a, [4])), a.id, 'đúng người a'); bang(ai(dong(11, b, [4])), b.id, 'đúng người b');
    bang(ai(dong(11, a, [4], { sinh: ['2009-05-03', '2009-03-05'] })), a.id, 'đảo ngày / tháng');
    bang(ai(dong(11, a, [4], { sinh: ['2019-03-05'], lop: 'SL FT 902' })), b.id, 'lệch ngày sinh, cùng lớp');
    bang(ai(dong(11, a, [4], { sinh: ['2019-03-05'], lop: 'SL REFIRE 902' })), 'Hồ sơ', 'số trùng nhưng loại lớp khác');
    const c = dungHv({ ten: TEN, sinh: '2009-03-05', lop: 'SL FT 902', mt: [{ so: 1, goc: 3 }] });
    bang(ai(dong(11, a, [4])), 'Hồ sơ', 'hai hồ sơ cùng ngày sinh');
    conn.prepare(`UPDATE learning_cycles SET status = 'completed' WHERE id = ?`).run(c.cy);
    bang(ai(dong(11, a, [4])), a.id, 'bỏ một → nhận cái còn lại');
    const hai = tinh([dong(11, a, [4]), dong(12, a, [5])]);
    bang([hai.hv.map((x: any) => x.dong), xem(hai, 12)], [[11], ['Hồ sơ']], 'hai dòng cùng một HV: dòng sau đưa danh sách');
  }));

  check('SLM-9 · lượt thi của ai: đuôi dd/mm khớp ngày sinh; tên trùng (cả chi nhánh khác) thì lớp phải khớp', () => thu(() => {
    const mt = [{ so: 1, goc: -3 }];
    const a = dungHv({ ten: TEN, mt }), b = dungHv({ ten: 'Lê Thị Vờ', mt });
    dungHv({ ten: 'Le Thi Vo', cn: 'SLK', lop: 'SK FT 77' });
    const dien = (h: HvThu, thi: Map<string, LuotThi[]>) => (tinh([dong(11, h, [-3])], thi).hv[0]?.dien ?? []).map((x: any) => x.band);
    bang(dien(a, thiCua({ ten: TEN, k: -3, l: 6, duoi: '25/03' })), [6], 'đuôi khớp');
    bang(dien(a, thiCua({ ten: TEN, k: -3, l: 6, duoi: '26/03' })), [], 'đuôi lệch');
    bang(dien(a, thiCua({ ten: TEN, k: -3, l: 6, lop: 'FT 555' })), [6], 'tên không trùng: lớp nào cũng nhận');
    bang(dien(b, thiCua({ ten: 'Lê Thị Vờ', k: -3, l: 6, lop: 'SK FT 77' })), [], 'điểm của người trùng tên ở chi nhánh khác');
    bang(dien(b, thiCua({ ten: 'Lê Thị Vờ', k: -3, l: 6, lop: 'FT901' })), [6], 'đúng lớp thì nhận');
  }));

  check('SLM-10 · luật 1–6: gốc theo DSHS; có điểm giữ tuần thi; sắp tới theo DSHS; vắng giữ tuần bù; đã qua theo lượt thi thật hoặc DSHS', () => thu(() => {
    const a = dungHv({ ten: TEN, mt: [{ so: 1, goc: -5, band: { listening: 5 } }, { so: 2, goc: -1 }, { so: 3, goc: 3 }] });
    mong(tinh([dong(11, a, [-6, -1, 4])], thiCua({ ten: TEN, k: -5, l: 5 })), a, { doi: [[1, 1, -6, -5], [3, 3, 4, 4]] }, 'luật 1, 2, 3');
    const vang: Ls[] = [['skill_week_moved_absence', 2, 'Dời do vắng lần 1', false]];
    const b = dungHv({ ten: 'Lê Thị Vờ', mt: [{ so: 1, goc: -2, thi: 2, ls: vang }] });
    mong(tinh([dong(11, b, [-3])]), b, { doi: [[1, 1, -3, 2]] }, 'luật 4: vắng, giữ tuần bù');
    const c = dungHv({ ten: 'Lê Thị Vờ Ba', mt: [{ so: 1, goc: -2, thi: 2 }] });
    mong(tinh([dong(11, c, [-3])]), c, { doi: [[1, 1, -3, -3]] }, 'luật 6: không có dấu vắng thì không phải bù');
    const c9 = dungHv({ ten: 'Lê Thị Vờ Chín', batDau: -12, mt: [{ so: 1, goc: -7, thi: 2, ls: vang }] });
    mong(tinh([dong(11, c9, [-7])]), c9, { doi: [[1, 1, -7, -7]] }, 'luật 4: quá 8 tuần thì không phải bù');
    const d = dungHv({ ten: 'Lê Thị Vờ Bốn', mt: [{ so: 1, goc: -5 }] });
    mong(tinh([dong(11, d, [-4])], thiCua({ ten: 'Lê Thị Vờ Bốn', k: -2, l: 5 })), d, { doi: [[1, 1, -4, -2]] }, 'luật 5');
    mong(tinh([dong(11, d, [-4])], thiCua({ ten: 'Lê Thị Vờ Bốn', k: 0, l: 5 })), d, { doi: [[1, 1, -4, -4]] }, 'luật 6: lượt thi cách 4 tuần');
    const e = dungHv({ ten: 'Lê Thị Vờ Năm', mt: [{ so: 1, goc: 3, kn: { speaking: { tuan: 4 } } }] });
    mong(tinh([dong(11, e, [3])]), e, { doi: [[1, 1, 3, 3]] }, 'luật 3: một kỹ năng lệch tuần cũng về DSHS');
  }));

  check('SLM-11 · luật 0b: DSHS từ tuần này về trước → MT dời tay để yên, MT máy kéo theo sau nó về DSHS; chỉ gốc sai thì chỉ sửa gốc; tuần đã có MT dời tay khác → danh sách', () => thu(() => {
    const a = dungHv({ ten: TEN, mt: [{ so: 1, goc: -3, ls: tay(-3) }, { so: 2, goc: 4, ls: [['skill_week_set', 4, 'Dời theo MT1']] }] });
    const kh = tinh([dong(11, a, [-2, 6])]);
    mong(kh, a, { doi: [[2, 2, 6, 6]], yen: [1] }, 'chỉ MT2 đổi');
    bang(kh.deYen.map((x: any) => [n(x.goc), n(x.dshs)]), [[-3, -2]], 'để yên kèm tuần DSHS');
    const b = dungHv({ ten: 'Lê Thị Vờ', mt: [{ so: 1, goc: -3, thi: -1, ls: tay(-1) }] });
    mong(tinh([dong(11, b, [-2])]), b, { doi: [[1, 1, -2, -1]] }, 'chỉ sửa tuần gốc');
    const c = dungHv({ ten: 'Lê Thị Vờ Ba', mt: [{ so: 1, goc: 0, ls: tay(0) }, { so: 2, goc: 5 }] });
    const k3 = tinh([dong(11, c, [-2, 0])]);
    mong(k3, c, { yen: [1] }, 'MT2 không vào tuần của MT1 dời tay'); bang(xem(k3, 11), ['MT2'], 'đưa danh sách');
  }));

  check('SLM-11b · luật 0b: dời tay muộn hơn DSHS đúng 1 tuần → chỉ tuần gốc về DSHS, tuần thi giữ (kể cả đang hẹn tuần sau); muộn 2 tuần, sớm 1 tuần → để yên', () => thu(() => {
    const a = dungHv({ ten: TEN, mt: [{ so: 1, goc: -7, ls: tay(-7) }, { so: 2, goc: -4, ls: tay(-4) }, { so: 3, goc: -3, ls: tay(-3) }, { so: 4, goc: 1, ls: tay(1) }] });
    mong(tinh([dong(11, a, [-8, -6, -2, 0])]), a, { doi: [[1, 1, -8, -7], [4, 4, 0, 1]], yen: [2, 3] }, 'MT1 đã qua, MT4 DSHS ghi tuần này');
    const b = dungHv({ ten: 'Lê Thị Vờ', mt: [{ so: 1, goc: -1, thi: 1, ls: [...tay(-1), ['skill_week_moved_absence', 1, 'Dời do vắng lần 1', false]] }] });
    mong(tinh([dong(11, b, [-2])]), b, { doi: [[1, 1, -2, 1]] }, 'dời tay muộn 1 tuần rồi vắng: gốc về DSHS, giữ tuần bù');
  }));

  check('SLM-11d · luật 0a: DSHS từ tuần sau → MT dời tay theo hết DSHS; có điểm chỉ đổi gốc; DSHS không ghi → huỷ; hai MT nằm ở tuần của nhau đổi được cả hai', () => thu(() => {
    const a = dungHv({ ten: TEN, mt: [{ so: 1, goc: 0, ls: tay(0) }, { so: 2, goc: 3, ls: tay(3), band: { writing: 5 } }, { so: 3, goc: 6, ls: tay(6) }, { so: 4, goc: 8, ls: tay(8) }] });
    mong(tinh([dong(11, a, [1, 4, 5])]), a, { doi: [[1, 1, 1, 1], [2, 2, 4, 3], [3, 3, 5, 5]], huy: [4] }, 'MT4 DSHS không ghi');
    const b = dungHv({ ten: 'Lê Thị Vờ', mt: [{ so: 1, goc: 5, ls: tay(5) }, { so: 2, goc: 3, ls: tay(3) }] });
    const kb = tinh([dong(11, b, [3, 5])]);
    mong(kb, b, { doi: [[1, 1, 3, 3], [2, 2, 5, 5]] }, 'tuần của MT dời tay sắp tới không bị coi là bận'); bang(xem(kb, 11), [], 'hết đảo thứ tự');
    const c = dungHv({ ten: 'Lê Thị Vờ Ba', mt: [{ so: 1, goc: -1, ls: tay(-1) }] });
    mong(tinh([dong(11, c, [{ k: -1, het: true }])]), c, { yen: [1] }, 'đã qua mà DSHS ghi hết lượt: không huỷ');
  }));

  check('SLM-11e · luật 0c: MT dời tay bị thừa nhận tuần DSHS sớm hơn nó 0–4 tuần đang ghép với MT đã xoá / MT máy xếp', () => thu(() => {
    const tat = Object.fromEntries(KN.map((x) => [x, { required: 0 }]));
    const a = dungHv({ ten: TEN, mt: [{ so: 1, goc: 2, ls: tay(2) }, { so: 2, goc: -4, band: { listening: 5 } }, { so: 3, goc: 2, kn: tat, ls: [['skill_skipped', null, 'Xoá MT']] }] });
    const ka = tinh([dong(11, a, [-4, 2])], thiCua({ ten: TEN, k: -4, l: 5 }));
    mong(ka, a, {}, 'MT1 nhận tuần của MT3 đã xoá: không huỷ'); bang(ka.daXoa.map((x: any) => x.dshs), [null], 'MT đã xoá không còn giữ tuần');
    const b = dungHv({ ten: 'Lê Thị Vờ', mt: [{ so: 1, goc: -2 }, { so: 2, goc: -1 }, { so: 3, goc: 0, ls: tay(0) }] });
    const kb = tinh([dong(11, b, [0])]);
    mong(kb, b, { huy: [1, 2], yen: [3] }, 'hai MT máy xếp huỷ, MT3 giữ số'); bang(kb.deYen.map((x: any) => n(x.dshs)), [0], 'MT3 nhận tuần DSHS');
    const c = dungHv({ ten: 'Lê Thị Vờ Ba', mt: [{ so: 1, goc: -6 }, { so: 2, goc: 0, ls: tay(0) }] });
    mong(tinh([dong(11, c, [-5])]), c, { doi: [[1, 1, -5, -5]], yen: [2] }, 'cách quá 4 tuần thì thôi');
  }));

  check('SLM-11c · vắng một kỹ năng, các kỹ năng khác tuần cũ: giữ nguyên từng tuần, không coi là lệch', () => thu(() => {
    const a = dungHv({ ten: TEN, mt: [{ so: 1, goc: -2, kn: { writing: { tuan: 1 } }, ls: [['skill_week_moved_absence', 1, 'Dời do vắng lần 1', false, 'writing']] }] });
    mong(tinh([dong(11, a, [-2])]), a, {}, 'gốc đã đúng: không có gì để đổi');
  }));

  check('SLM-12 · luật 7: thiếu cuối thì thêm; thiếu đầu thì dồn số, kể cả MT dời tay; tuần đã có MT khác → danh sách; số của lượt đã huỷ', () => thu(() => {
    const a = dungHv({ ten: TEN, mt: [{ so: 1, goc: -2, band: { listening: 5 } }, { so: 2, goc: 2, ls: tay(2) }] });
    const kh = tinh([dong(11, a, [-6, -2, 2, 6])], thiCua({ ten: TEN, k: -2, l: 5 }));
    mong(kh, a, { doi: [[1, 2, -2, -2], [2, 3, 2, 2]], them: [[1, -6, -6], [4, 6, 6]] }, 'thêm đầu + cuối');
    const b = dungHv({ ten: 'Lê Thị Vờ', mt: [{ so: 1, goc: 0, ls: tay(0) }] });
    const k2 = tinh([dong(11, b, [-2, 0])]);
    mong(k2, b, { yen: [1] }, 'tuần 0 đã có MT dời tay'); bang(xem(k2, 11), ['Thiếu MT'], 'đưa danh sách');
    const c = dungHv({ ten: 'Lê Thị Vờ Ba', mt: [{ so: 1, goc: -2, band: { listening: 5 } }, { so: 2, goc: 1, tt: 'cancelled' }, { so: 3, goc: 2 }] });
    mong(tinh([dong(11, c, [-6, -2, 2])], thiCua({ ten: 'Lê Thị Vờ Ba', k: -2, l: 5 })), c, { doi: [[1, 3, -2, -2], [3, 4, 2, 2]], them: [[1, -6, -6]] }, 'nhảy qua số 2 của lượt đã huỷ');
    mong(tinh([dong(11, c, [-2, 2])], thiCua({ ten: 'Lê Thị Vờ Ba', k: -2, l: 5 })), c, {}, 'có lượt huỷ ở giữa mà không thêm gì: không đánh lại số');
    const d = dungHv({ ten: 'Lê Thị Vờ Bốn', mt: [{ so: 1, goc: 2 }, { so: 2, goc: 4, tt: 'cancelled' }] });
    mong(tinh([dong(11, d, [2, 5])]), d, { them: [[2, 5, 5]] }, 'dùng lại số của lượt đã huỷ không điểm');
  }));

  check('SLM-13 · luật 8, 9: thừa chưa điểm → huỷ, có điểm / chưa xếp tuần → giữ; hết lượt; ô không đọc được thì không huỷ', () => thu(() => {
    const a = dungHv({ ten: TEN, mt: [{ so: 1, goc: 2 }, { so: 2, goc: 4 }, { so: 3, goc: 6 }, { so: 4, goc: null }] });
    mong(tinh([dong(11, a, [2])]), a, { huy: [2, 3] }, 'huỷ MT2, MT3; MT4 chưa có tuần thì giữ');
    const la = tinh([dong(11, a, [2], { oLa: ['chờ xếp'] })]);
    mong(la, a, {}, 'có ô lạ: không huỷ'); bang(xem(la, 11), ['MT2', 'MT3'], 'ô lạ → danh sách');
    const b = dungHv({ ten: 'Lê Thị Vờ', batDau: -30, mt: [{ so: 1, goc: -24, band: { writing: 5 } }] });
    const kb = tinh([dong(11, b, [2])]);
    mong(kb, b, { them: [[2, 2, 2]] }, 'có điểm, DSHS không ghi: giữ'); bang(xem(kb, 11), ['MT1'], 'đưa danh sách');
    const c = dungHv({ ten: 'Lê Thị Vờ Ba', mt: [{ so: 1, goc: -3, band: { writing: 5 } }, { so: 2, goc: 2 }] });
    mong(tinh([dong(11, c, [{ k: -3, het: true }, { k: 2, het: true }, { k: 5, het: true }])]), c, { huy: [2] }, 'hết lượt: có điểm giữ, chưa điểm huỷ, thiếu không thêm');
    const d = dungHv({ ten: 'Lê Thị Vờ Bốn', mt: [{ so: 1, goc: 2 }, { so: 2, goc: 0, ls: tay(0) }] });
    mong(tinh([dong(11, d, [-6, 2])]), d, { doi: [[1, 1, -6, -6], [2, 2, 2, 2]] }, 'dời tay, DSHS từ tuần sau');
    const e = dungHv({ ten: 'Lê Thị Vờ Năm', mt: [{ so: 1, goc: -6 }, { so: 2, goc: 0, ls: tay(0) }] });
    mong(tinh([dong(11, e, [-6])]), e, { yen: [2] }, 'dời tay đang hẹn tuần này thì không huỷ');
  }));

  check('SLM-14 · luật 10: DSHS ghi kỹ năng → chỉ xếp kỹ năng ấy; đang đúng rồi thì không đổi', () => thu(() => {
    const chi = (k: string) => Object.fromEntries(KN.map((x) => [x, { required: x === k ? 1 : 0 }]));
    const a = dungHv({ ten: TEN, mt: [{ so: 1, goc: 2 }, { so: 2, goc: 4, kn: chi('writing') }] });
    mong(tinh([dong(11, a, [{ k: 2, kyNang: ['writing'] }, { k: 4, kyNang: ['writing'] }, { k: 6, kyNang: ['listening', 'reading'] }])]), a, { doi: [[1, 1, 2, 2, 'writing']], them: [[3, 6, 6]] }, 'chỉ MT1 đổi');
    const b = dungHv({ ten: 'Lê Thị Vờ', mt: [{ so: 1, goc: 2, kn: chi('writing') }] });
    const kb = tinh([dong(11, b, [{ k: 2, kyNang: ['speaking'] }])]);
    mong(kb, b, {}, 'kỹ năng DSHS ghi mà HV không học trên web'); bang(xem(kb, 11), ['MT1'], 'đưa danh sách');
  }));

  check('SLM-15 · luật 11, 12, 13: tuần bắt đầu FT; DSHS chưa ghi MT; HV nghỉ, không hồ sơ', () => thu(() => {
    const doan = (k: number) => { const i = weekInfo(w(k)); return `từ tuần ${i.weekNo} tháng ${i.month}/${i.year}`; };
    const lt = `Normal ${doan(-8)}\nFT 5 ${doan(1)}`;
    const a = dungHv({ ten: TEN, batDau: -8, lt, mt: [{ so: 1, goc: -1 }, { so: 2, goc: 4 }] });
    const kh = tinh([dong(11, a, [3, 6])]);
    bang([n(kh.hv[0].batDau!.cu), n(kh.hv[0].batDau!.moi)], [-8, 1], 'bắt đầu về đầu đoạn FT');
    mong(kh, a, { doi: [[1, 1, 3, 3], [2, 2, 6, 6]] }, 'MT máy xếp theo mốc Normal vẫn là MT của lộ trình này');
    const k2 = tinh([dong(11, a, [-1, 4])]);
    bang([k2.hv.length, xem(k2, 11)], [0, ['Tuần bắt đầu']], 'DSHS có MT trước tuần FT: giữ');
    const k3 = tinh([dong(11, a, [])]);
    bang([k3.chuaCoLich, k3.hv[0]?.doi.length, k3.hv[0]?.huy.length], [[11], 0, 0], 'chưa ghi MT nào: lịch để yên');
    const nghi = dungHv({ ten: 'Lê Thị Vờ', tt: 'inactive', lt, mt: [{ so: 1, goc: 2 }] });
    const k4 = tinh([dong(11, nghi, [5]), dong(12, { ten: 'Không Có Ai' }, [5]), dong(13, { ten: 'Lớp Khác', lop: 'SL BE 112' }, [5])]);
    bang([k4.hv.length, k4.canXem.map((x: any) => [x.dong, x.cho])], [0, [[11, 'Đã nghỉ'], [12, 'Hồ sơ']]], 'nghỉ, không hồ sơ; lớp không FT thì bỏ qua');
  }));

  check('SLM-15b · DSHS ghi W5 mà tháng chỉ có 4 tuần: đọc là tuần kế, đưa danh sách để người soát', () => thu(() => {
    const a = dungHv({ ten: TEN, mt: [{ so: 1, goc: 2 }] });
    const d = dong(11, a, [3]);
    d.mt[0].tuan = '2027-02-01'; d.mt[0].chu = 'W5 JAN 2027';
    const kh = tinh([d]);
    bang(kh.hv[0].doi.map((x: any) => x.gocMoi), ['2027-02-01'], 'về tuần kế'); bang(xem(kh, 11), ['MT1'], 'đưa danh sách');
    d.mt[0].chu = 'W1 FEB 2027'; bang(xem(tinh([d]), 11), [], 'ghi đúng mã thì thôi');
  }));

  check('SLM-16 · lộ trình cũ: tuần DSHS và MT web trước tuần bắt đầu không tính; sớm ≤ 2 tuần mà điểm khớp thì tính', () => thu(() => {
    const a = dungHv({ ten: TEN, batDau: -4, mt: [{ so: 1, goc: -10, band: { listening: 6 } }, { so: 2, goc: 2 }] });
    mong(tinh([dong(11, a, [-10, 3])], thiCua({ ten: TEN, k: -10, l: 6 })), a, { doi: [[2, 2, 3, 3]] }, 'MT1 của lộ trình trước để yên');
    const b = dungHv({ ten: 'Lê Thị Vờ', batDau: -4, mt: [{ so: 1, goc: -4, band: { listening: 6 } }, { so: 2, goc: 2 }] });
    const kb = tinh([dong(11, b, [-5, 2])], thiCua({ ten: 'Lê Thị Vờ', k: -4, l: 6 }));
    mong(kb, b, { doi: [[1, 1, -5, -4]] }, 'sớm 1 tuần nhưng điểm khớp'); bang(xem(kb, 11), ['Tuần bắt đầu'], 'ghi vào danh sách');
  }));

  check('SLM-17 · luật 14: MT đã xoá trên web để yên, không dựng lại, không dời MT khác vào tuần đó', () => thu(() => {
    const tat = Object.fromEntries(KN.map((x) => [x, { required: 0 }]));
    const a = dungHv({ ten: TEN, mt: [{ so: 1, goc: 1, kn: tat, ls: [['skill_skipped', null, 'Xoá MT']] }, { so: 2, goc: 4 }] });
    const kh = tinh([dong(11, a, [1, 5])]);
    mong(kh, a, { doi: [[2, 2, 5, 5]] }, 'chỉ MT2'); bang(kh.daXoa.map((x: any) => [x.attemptId, n(x.dshs)]), [[a.luot[0], 1]], 'danh sách đã xoá');
    const b = dungHv({ ten: 'Lê Thị Vờ', mt: [{ so: 1, goc: 1, kn: tat }] });
    bang(tinh([dong(11, b, [1])]).daXoa, [], 'tắt hết kỹ năng mà không phải Xoá MT thì không tính');
  }));

  check('SLM-18 · luật 15: điền L / R trống; sáu lý do không điền; vắng trước rồi thi bù thì điền', () => thu(() => {
    const lan = (kn: Record<string, unknown>, o: Partial<{ k: number; l: number; r: number | null; band: Record<string, number>; raw: boolean }> = {}) => {
      const h = dungHv({ ten: `${TEN} ${stt}`, mt: [{ so: 1, goc: -3, kn: { listening: kn }, band: o.band }] });
      if (o.raw) them('assessment_scores', { attempt_id: h.luot[0], skill: 'listening', raw_score: 20 });
      const kh = tinh([dong(11, h, [-3])], thiCua({ ten: h.o.ten, k: o.k ?? -3, l: o.l ?? 5, r: o.r ?? null }));
      return [(kh.hv[0]?.dien ?? []).map((x: any) => [x.attemptId === h.luot[0], x.so, x.kyNang, x.band, n(x.tuan)]), kh.khongDien.map((x: any) => [x.so, x.kyNang, x.viSao])];
    };
    bang(lan({}, { r: 6 }), [[[true, 1, 'listening', 5, -3], [true, 1, 'reading', 6, -3]], []], 'ô trống: điền');
    bang(lan({}, { r: 6, band: { listening: 5 } }), [[[true, 1, 'reading', 6, -3]], []], 'chỉ ô còn trống');
    bang(lan({}, { raw: true }), [[], []], 'đã có điểm thô: không phải ô trống');
    bang(lan({ required: 0 })[1], [[1, 'listening', 'kỹ năng HV không học']], 'không học');
    bang(lan({ sit_status: 'cancelled' })[1], [[1, 'listening', 'phần thi đã huỷ trên web']], 'đã huỷ');
    bang(lan({ vang: -3 })[1], [[1, 'listening', 'GV ghi vắng đúng tuần đó hoặc sau đó']], 'vắng đúng tuần');
    bang(lan({ vang: -3 }, { k: -2 })[0], [[true, 1, 'listening', 5, -2]], 'vắng tuần trước rồi thi bù');
    bang(lan({}, { l: 0 })[1], [[1, 'listening', 'điểm 0, HV mở bài nhưng không làm']], 'điểm 0');
    const xa = dungHv({ ten: 'Lê Thị Vờ', batDau: -12, mt: [{ so: 1, goc: -4, thi: -8, band: { reading: 6 } }] });
    conn.prepare('UPDATE assessment_attempts SET planned_period_id = ? WHERE id = ?').run(ky(-9), xa.luot[0]);
    const kx = tinh([dong(11, xa, [-9])], thiCua({ ten: 'Lê Thị Vờ', k: -4, l: 5, r: 6 }));
    bang([kx.hv[0]?.dien ?? [], kx.khongDien.map((x: any) => x.viSao)], [[], ['tuần thi thật cách tuần MT hơn 3 tuần']], 'cách hơn 3 tuần');
    const hai = dungHv({ ten: 'Lê Thị Vờ Hai', mt: [{ so: 1, goc: -4, band: { reading: 6 } }, { so: 2, goc: -2, band: { reading: 6 } }] });
    const kh = tinh([dong(11, hai, [-4, -2])], thiCua({ ten: 'Lê Thị Vờ Hai', k: -3, l: 5, r: 6 }));
    bang([kh.hv.length, kh.khongDien.map((x: any) => [x.so, x.viSao])], [0, [[1, 'một lượt thi, hai MT cùng nhận'], [2, 'một lượt thi, hai MT cùng nhận']]], 'hai MT cùng nhận');
    const moi = dungHv({ ten: 'Lê Thị Vờ Ba', mt: [{ so: 1, goc: -4, band: { listening: 7 } }] });
    const km = tinh([dong(11, moi, [-4, -1])], thiCua({ ten: 'Lê Thị Vờ Ba', k: -4, l: 7 }, { ten: 'Lê Thị Vờ Ba', k: -1, l: 5 }));
    bang(km.hv[0].dien, [{ attemptId: null, so: 2, kyNang: 'listening', band: 5, tuan: w(-1) }], 'MT vừa thêm');
  }));

  check('SLM-19 · chi nhánh không có → báo lỗi; HV chi nhánh khác không đụng', () => thu(() => {
    const h = dungHv({ ten: TEN, cn: 'SLK', lop: 'SK FT 77', mt: [{ so: 1, goc: 2 }] });
    dungHv({ ten: 'Lê Thị Vờ' });
    const kh = tinh([dong(11, h, [5])]);
    bang([kh.hv.length, xem(kh, 11)], [0, ['Hồ sơ']], 'chi nhánh khác');
    let loi = ''; try { S.tinhSuaLichMt('KHONGCO', [], thiCua()); } catch (e: any) { loi = String(e.message); }
    assert(loi.includes('KHONGCO'), `lỗi nêu mã chi nhánh: ${loi}`);
  }));
}
