/**
 * N348 (chủ SP 22/12): `npm run sua-lich-mt` — lịch MT Monbay theo DSHS, điền điểm Listening / Reading còn trống.
 * Luật 0–15: `docs/superpowers/specs/2026-12-22-lich-mt-monbay/thiet-ke.md`. HV, lớp, ngày sinh ở đây đều BỊA.
 */
import cp from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import Database from 'libsql';
import * as XLSX from 'xlsx';
import type { YThucTestKit } from './yThuc.tests.ts';

/** Tệp DSHS giả đúng khuôn: tiêu đề dòng 9, HV từ dòng 11, mười ô MT AQ–AZ; các cột khác mỗi chi nhánh xếp một kiểu. */
const COT_MB = { ten: 'K', sinh: 'L', lop: 'I', lopTrai: 'H', loTrinh: 'U', tenLop: 'LINK DSHS', tenLoTrinh: 'LỘ TRÌNH' };
const COT_UB = { ten: 'M', sinh: 'N', lop: 'K', lopTrai: 'J', loTrinh: 'X', tenLop: 'Link DSHS\r\n(chuyển lớp HS thì nhớ update', tenLoTrinh: 'LỘ TRÌNH ĐỀ XUẤT' };
type HangGia = { ten: string; sinh?: unknown; lop?: string; lopH?: string; loTrinh?: string; mt?: (string | null)[] };
export function tepDshs(hang: HangGia[], trang = 'THÁNG 12', cot = COT_MB, boCot = ''): Uint8Array {
  const ws: XLSX.WorkSheet = {};
  const o = (dc: string, v: unknown) => { if (v !== undefined && v !== null) ws[dc] = typeof v === 'number' ? { t: 'n', v, z: 'm/d/yy' } : { t: 's', v: String(v) }; };
  o(`${cot.lop}9`, cot.tenLop); o(`${cot.ten}9`, 'HỌ VÀ TÊN'); o(`${cot.sinh}9`, 'NGÀY SINH'); o(`${cot.loTrinh}9`, cot.tenLoTrinh); o('BA9', 'LỘ TRÌNH ĐỀ XUẤT');
  if (boCot) delete ws[`${boCot}9`];
  hang.forEach((h, i) => {
    const d = 11 + i;
    o(cot.ten + d, h.ten); o(cot.sinh + d, h.sinh); o(cot.lop + d, h.lop); o(cot.lopTrai + d, h.lopH); o(cot.loTrinh + d, h.loTrinh); o(`BA${d}`, 'lộ trình đề xuất');
    (h.mt ?? []).forEach((c, k) => o(XLSX.utils.encode_col(XLSX.utils.decode_col('AQ') + k) + d, c));
  });
  o(`${cot.lopTrai}${11 + hang.length}`, 'LINK DSHS');
  o(`${cot.ten}${12 + hang.length}`, 'Dòng Sau Bảng');
  ws['!ref'] = `A1:BA${12 + hang.length}`;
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

  check('SLM-43 · DSHS xếp cột kiểu Monbay hay Uông Bí đều đọc đúng tên, ngày sinh, lớp, lộ trình (cột lộ trình đầu tiên); thiếu cột thì lỗi nêu tên cột', () => {
    const hv = [{ ten: 'Đỗ Văn Bịa', sinh: soExcel('2009-03-25'), lop: 'UB FT 901', lopH: 'cột trái', loTrinh: 'FT 5', mt: ['W1 NOV 2026'] }, { ten: 'Lê Thị Vờ', sinh: soExcel('2009-04-26'), lopH: 'UB FT 902', loTrinh: 'FT 6' }];
    for (const [kieu, cot] of [['Monbay', COT_MB], ['Uông Bí', COT_UB]] as const) {
      bang(docDshs(tepDshs(hv, 'Tháng 12', cot), 'Tháng 12').map((d) => [d.dong, d.ten, d.sinh, d.lop, d.loTrinh, d.mt.map((m) => [m.cot, m.tuan])]),
        [[11, 'Đỗ Văn Bịa', ['2009-03-25'], 'UB FT 901', 'FT 5', [[1, '2026-11-02']]], [12, 'Lê Thị Vờ', ['2009-04-26'], 'UB FT 902', 'FT 6', []]], kieu);
      for (const [o, ten] of [[cot.ten, 'HỌ VÀ TÊN'], [cot.sinh, 'NGÀY SINH'], [cot.lop, 'LINK DSHS']]) {
        let loi = ''; try { docDshs(tepDshs(hv, 'Tháng 12', cot, o), 'Tháng 12'); } catch (e: any) { loi = String(e.message); }
        bang(loi, `Trang "Tháng 12" không có cột ${ten}.`, `${kieu} thiếu ${ten}`);
      }
    }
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
  const { chepDbKiem } = await import('./banSaoDb.ts');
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

  check('SLM-12 · luật 7: thiếu cuối thì thêm; thiếu đầu thì dồn số, kể cả MT dời tay; MT dời tay chiếm tuần thì về DSHS; số của lượt đã huỷ', () => thu(() => {
    const a = dungHv({ ten: TEN, mt: [{ so: 1, goc: -2, band: { listening: 5 } }, { so: 2, goc: 2, ls: tay(2) }] });
    const kh = tinh([dong(11, a, [-6, -2, 2, 6])], thiCua({ ten: TEN, k: -2, l: 5 }));
    mong(kh, a, { doi: [[1, 2, -2, -2], [2, 3, 2, 2]], them: [[1, -6, -6], [4, 6, 6]] }, 'thêm đầu + cuối');
    const b = dungHv({ ten: 'Lê Thị Vờ', mt: [{ so: 1, goc: 0, ls: tay(0) }] });
    const k2 = tinh([dong(11, b, [-2, 0])]);
    mong(k2, b, { doi: [[1, 1, -2, -2]], them: [[2, 0, 0]] }, 'MT dời tay ở tuần 0 về DSHS, thêm MT thiếu'); bang(xem(k2, 11), [], 'không cần xem');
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
    bang(km.hv[0].dien, [{ attemptId: null, so: 2, kyNang: 'listening', band: 5, tuan: w(-1), tuCu: null }], 'MT vừa thêm');
  }));

  check('SLM-19 · chi nhánh không có → báo lỗi; HV chi nhánh khác không đụng', () => thu(() => {
    const h = dungHv({ ten: TEN, cn: 'SLK', lop: 'SK FT 77', mt: [{ so: 1, goc: 2 }] });
    dungHv({ ten: 'Lê Thị Vờ' });
    const kh = tinh([dong(11, h, [5])]);
    bang([kh.hv.length, xem(kh, 11)], [0, ['Hồ sơ']], 'chi nhánh khác');
    let loi = ''; try { S.tinhSuaLichMt('KHONGCO', [], thiCua()); } catch (e: any) { loi = String(e.message); }
    assert(loi.includes('KHONGCO'), `lỗi nêu mã chi nhánh: ${loi}`);
  }));

  /* ---------------------------------------------------------------- Việc 3: ghi */
  const { saveScore, reopenAttempt, khoiPhucCua } = await import('../fasttrack/attempts.ts');
  const { doiChieuSo } = await import('../ops/doiChieuSo.ts');
  /** Ghi theo bản duyệt (mặc định: duyệt ngay bản vừa tính). */
  const ghi = (ds: DongDshs[], thi = thiCua(), duyet?: any) => { const tinhLai = () => S.tinhSuaLichMt('SLM', ds, thi); return S.ghiSuaLichMt(tinhLai, duyet ?? tinhLai()); };
  /** Lịch của một HV trong DB: [số, trạng thái, gốc, thi, tuần từng kỹ năng còn phải thi]. */
  const lich = (h: HvThu) => hang(`SELECT a.id, a.attempt_no so, a.status tt, g.week_start goc, p.week_start thi FROM assessment_attempts a LEFT JOIN report_periods g ON g.id = a.tuan_goc_id
      LEFT JOIN report_periods p ON p.id = a.planned_period_id WHERE a.cycle_id = ? ORDER BY a.attempt_no`, h.cy).map((a) => [a.so, a.tt, n(a.goc), n(a.thi),
    [...new Set(hang(`SELECT p.week_start w FROM attempt_skills k LEFT JOIN report_periods p ON p.id = k.planned_period_id WHERE k.attempt_id = ? AND k.required = 1 AND k.sit_status != 'cancelled'`, a.id).map((k) => n(k.w)))].join()]);
  const dem = (b: string, dk = '1') => mot(`SELECT COUNT(*) AS n FROM ${b} WHERE ${dk}`).n as number;
  const diemCua = (a: number) => hang('SELECT * FROM assessment_scores WHERE attempt_id = ? ORDER BY id', a);
  const lsMoi = (a: number) => hang(`SELECT action AS action, old_value cu, new_value moi, actor_user_id nguoi FROM attempt_schedule_history WHERE attempt_id = ? AND reason = ? ORDER BY id`, a, S.LY_DO);
  const caseCua = (h: HvThu) => hang('SELECT category, status, tam FROM sos_cases WHERE student_id = ? ORDER BY category', h.id);
  const TOAN = ['assessment_attempts', 'attempt_skills', 'assessment_scores', 'attempt_schedule_history', 'learning_cycles', 'audit_logs', 'journey_events', 'ket_qua_huy', 'sos_cases', 'notifications'];
  const toanBo = () => JSON.stringify(TOAN.map((b) => hang(`SELECT * FROM ${b} ORDER BY id`)));

  check('SLM-20 · ghi khớp từng luật: đổi tuần, chỉ gốc, huỷ, thêm, một kỹ năng, tuần bắt đầu; không chuông, không việc; chạy lại = 0', () => thu(() => {
    const a = dungHv({ ten: TEN, mt: [{ so: 1, goc: -6, band: { listening: 6, reading: 6, writing: 6, speaking: 6 }, tt: 'done' }, { so: 2, goc: 2 }, { so: 3, goc: 6 }, { so: 4, goc: 9 }] });
    const b = dungHv({ ten: 'Lê Thị Vờ', mt: [{ so: 1, goc: 1 }] });
    const c = dungHv({ ten: 'Lê Thị Vờ Hai', mt: [{ so: 1, goc: 5 }], lt: `Normal từ ${weekInfo(w(-8)).code}\nFT5 từ ${weekInfo(w(2)).code}` });
    const ds = [dong(11, a, [-7, 3, 7]), dong(12, b, [{ k: 2, kyNang: ['writing'] }, 5]), dong(13, c, [5])];
    const [chuong, viec, diem] = [dem('notifications'), dem('tasks'), JSON.stringify(diemCua(a.luot[0]))];
    bang(ghi(ds), { daSua: 3, boQua: [] }, 'ba HV');
    bang(lich(a), [[1, 'done', -7, -6, '-6'], [2, 'planned', 3, 3, '3'], [3, 'planned', 7, 7, '7'], [4, 'cancelled', 9, 9, '9']], 'HV thứ nhất');
    bang(lich(b), [[1, 'planned', 2, 2, '2'], [2, 'planned', 5, 5, '5']], 'thêm MT2');
    bang(hang('SELECT skill, required r, scope_reason l FROM attempt_skills WHERE attempt_id = ? ORDER BY skill', b.luot[0]).map((x) => [x.skill, x.r, x.l]),
      [['listening', 0, S.LY_DO], ['reading', 0, S.LY_DO], ['speaking', 0, S.LY_DO], ['writing', 1, null]], 'chỉ thi Writing');
    bang([n(mot('SELECT p.week_start w FROM learning_cycles c JOIN report_periods p ON p.id = c.start_period_id WHERE c.id = ?', c.cy).w), dem('journey_events', `cycle_id = ${c.cy} AND event_type = 'cycle_start' AND title = 'Đổi tuần bắt đầu học'`)], [2, 1], 'tuần bắt đầu');
    bang([mot('SELECT plan_source x FROM assessment_attempts WHERE id = ?', a.luot[1]).x, [...new Set(hang('SELECT plan_source x FROM attempt_skills WHERE attempt_id = ?', a.luot[1]).map((x) => x.x))]], ['manual', ['manual']], 'máy không dời lại');
    bang([mot('SELECT cancel_reason x FROM assessment_attempts WHERE id = ?', a.luot[3]).x, dem('ket_qua_huy', `attempt_id = ${a.luot[3]}`)], [S.LY_DO, 1], 'huỷ có bản cất');
    bang(lsMoi(a.luot[1]), [{ action: 'week_set', cu: weekInfo(w(2)).code, moi: weekInfo(w(3)).code, nguoi: null }], 'lịch sử');
    bang(dem('audit_logs', `entity_type = 'learning_cycle' AND entity_id IN (${a.cy}, ${b.cy}, ${c.cy}) AND actor_user_id IS NULL`), 3, 'một dòng nhật ký mỗi HV');
    bang([dem('notifications'), dem('tasks'), JSON.stringify(diemCua(a.luot[0]))], [chuong, viec, diem], 'không chuông, không việc, điểm y nguyên');
    const ls = dem('attempt_schedule_history');
    bang([ghi(ds).daSua, dem('attempt_schedule_history')], [0, ls], 'chạy lần hai');
  }));

  check('SLM-21 · thêm hai MT ở đầu lộ trình ba MT → số 1–5 liền; điểm và Case theo đúng MT', () => thu(() => {
    const h = dungHv({ ten: TEN, batDau: -20, mt: [{ so: 1, goc: -2 }, { so: 2, goc: 4 }, { so: 3, goc: 8 }] });
    saveScore(P.admin, h.luot[0], 'listening', { band: 2 }, demoToday());
    const cu = hang('SELECT id, attempt_id a FROM sos_cases WHERE student_id = ?', h.id);
    bang(cu.map((x) => x.a), [h.luot[0]], 'có Case của MT1');
    ghi([dong(11, h, [-14, -9, -2, 4, 8])]);
    bang(lich(h).map((x) => x.slice(0, 4)), [[1, 'planned', -14, -14], [2, 'planned', -9, -9], [3, 'planned', -2, -2], [4, 'planned', 4, 4], [5, 'planned', 8, 8]], 'số liền');
    bang([mot('SELECT attempt_no x FROM assessment_attempts WHERE id = ?', h.luot[0]).x, diemCua(h.luot[0]).length], [3, 1], 'MT có điểm nay là MT3');
    bang(hang('SELECT id, attempt_id a FROM sos_cases WHERE student_id = ?', h.id), cu, 'Case vẫn của MT đó');
  }));

  check('SLM-22 · dồn số qua lượt đã huỷ; MT thêm dùng lại số của lượt huỷ không điểm', () => thu(() => {
    const h = dungHv({ ten: TEN, mt: [{ so: 1, goc: 2 }, { so: 2, goc: 3, tt: 'cancelled' }, { so: 3, goc: 6 }] });
    ghi([dong(11, h, [-3, 2, 6])]);
    bang(lich(h).map((x) => x.slice(0, 4)), [[1, 'planned', -3, -3], [2, 'cancelled', 3, 3], [3, 'planned', 2, 2], [4, 'planned', 6, 6]], 'nhảy qua MT2 đã huỷ');
    const k = dungHv({ ten: 'Lê Thị Vờ', mt: [{ so: 1, goc: 2 }, { so: 2, goc: 3, tt: 'cancelled' }] });
    ghi([dong(12, k, [2, 6])]);
    bang([lich(k).map((x) => x.slice(0, 4)), mot('SELECT id FROM assessment_attempts WHERE cycle_id = ? AND attempt_no = 2', k.cy).id], [[[1, 'planned', 2, 2], [2, 'planned', 6, 6]], k.luot[1]], 'dùng lại đúng dòng đã huỷ');
    bang(ghi([dong(12, k, [2, 6])]).daSua, 0, 'chạy lại');
  }));

  check('SLM-23 · điền ô thi hai tuần trước, dưới kỳ vọng → Case, tín hiệu, việc, chuông y như GV nhập', () => thu(() => {
    const a = dungHv({ ten: TEN, mt: [{ so: 1, goc: -2, kn: { listening: { vang: -3 } } }] }), b = dungHv({ ten: 'Lê Thị Vờ', mt: [{ so: 1, goc: -2 }] });
    const sau = (fn: () => void, h: HvThu) => { const t = [dem('notifications'), dem('tasks'), dem('case_signals')]; fn(); return [caseCua(h), dem('notifications') - t[0], dem('tasks') - t[1], dem('case_signals') - t[2]]; };
    const tay2 = sau(() => { saveScore(P.admin, b.luot[0], 'listening', { band: 2 }, demoToday()); saveScore(P.admin, b.luot[0], 'reading', { band: 2 }, demoToday()); }, b);
    assert((tay2[0] as any[]).length === 2, `GV nhập thì có Case: ${JSON.stringify(tay2)}`);
    bang(sau(() => ghi([dong(11, a, [-2])], thiCua({ ten: TEN, k: -2, l: 2, r: 2 })), a), tay2, 'lệnh điền');
    const [l] = diemCua(a.luot[0]).filter((x) => x.skill === 'listening');
    bang([l.band, l.entered_by, l.note, l.nhap_dau_ngay, l.no_show_at, l.no_show_by, l.no_show_period_id, l.no_show_late, l.no_show_settled_at, l.no_show_cu], [2, null, 'Điền từ pisa_students', demoToday(), null, null, null, 0, null, 0], 'dòng điểm');
    bang([mot(`SELECT sit_status x FROM attempt_skills WHERE attempt_id = ? AND skill = 'listening'`, a.luot[0]).x, dem('audit_logs', `action = 'score.edit' AND entity_id = ${a.luot[0]} AND actor_user_id IS NULL`)], ['sat', 2], 'đã thi, có nhật ký');
  }));

  check('SLM-24 · điền ô thi mười tuần trước, dưới kỳ vọng → không Case, không việc, không chuông, kể cả sau hàm quét đêm', () => thu(() => {
    const h = dungHv({ ten: TEN, batDau: -12, mt: [{ so: 1, goc: -10, kn: { writing: { required: 0 }, speaking: { required: 0 } } }] });
    const cua = () => [caseCua(h).length, dem('case_signals', `student_id = ${h.id}`), dem('sos_coordination_actions', `attempt_id = ${h.luot[0]}`), dem('tasks'), dem('notifications')];
    const t = cua();
    ghi([dong(11, h, [-10])], thiCua({ ten: TEN, k: -10, l: 2, r: 2 }));
    bang(cua(), t, 'ngay sau khi ghi'); bang(diemCua(h.luot[0]).filter((x) => x.note).length, 2, 'hai ô đã điền');
    bang(mot('SELECT status x FROM assessment_attempts WHERE id = ?', h.luot[0]).x, 'done', 'đủ điểm → xong');
    doiChieuSo(demoToday());
    bang(cua().slice(0, 3), t.slice(0, 3), 'sau quét đêm');
  }));

  check('SLM-25 · đổi sau bản duyệt: có thêm điểm → vẫn sửa, giữ điểm GV; dời tay / đổi lớp / thêm MT → bỏ qua, HV khác vẫn sửa', () => thu(() => {
    const ds: DongDshs[] = [], hs = ['Một', 'Hai', 'Ba', 'Bốn', 'Năm'].map((x, i) => { const h = dungHv({ ten: `${TEN} ${x}`, mt: [{ so: 1, goc: -2 }, { so: 2, goc: 3 }] }); ds.push(dong(11 + i, h, [-1, 4])); return h; });
    const thi = thiCua({ ten: hs[0].o.ten, k: -1, l: 6 });
    const duyet = S.tinhSuaLichMt('SLM', ds, thi);
    bang(duyet.hv.length, 5, 'năm HV');
    saveScore(P.admin, hs[0].luot[0], 'listening', { band: 7 }, demoToday());
    conn.prepare('UPDATE attempt_skills SET planned_period_id = ? WHERE attempt_id = ?').run(ky(6), hs[1].luot[1]);
    conn.prepare('UPDATE enrollments SET class_id = ? WHERE student_id = ?').run(lopCua(cnCua('SLM'), 'SL FT 902'), hs[2].id);
    them('assessment_attempts', { cycle_id: hs[3].cy, student_id: hs[3].id, attempt_no: 3, kind: 'mock', planned_period_id: ky(8), status: 'planned', created_at: LUC });
    const kq = ghi(ds, thi, duyet);
    bang([kq.daSua, kq.boQua.map((x: any) => x.dong)], [2, [12, 13, 14]], 'bỏ qua ba HV');
    assert(kq.boQua.every((x: any) => x.viSao), 'có lý do');
    bang(lich(hs[0]).map((x) => x.slice(0, 4)), [[1, 'planned', -1, -2], [2, 'planned', 4, 4]], 'vừa có điểm: chỉ đổi gốc, giữ tuần thi');
    bang(diemCua(hs[0].luot[0]).map((x) => [x.skill, x.band]), [['listening', 7]], 'điểm GV giữ nguyên');
    bang(lich(hs[1]).map((x) => x.slice(2, 4)), [[-2, -2], [3, 3]], 'HV bỏ qua y nguyên');
    bang(lich(hs[4]).map((x) => x.slice(2, 4)), [[-1, -1], [4, 4]], 'HV khác vẫn sửa');
    const moi = dungHv({ ten: 'Lê Thị Vờ', mt: [{ so: 1, goc: 2 }] });
    bang(ghi([dong(30, moi, [4])], thiCua(), duyet).boQua.map((x: any) => x.dong).includes(30), true, 'HV chưa có trong bản duyệt');
    bang(lich(moi)[0][3], 2, 'chưa duyệt thì không ghi');
  }));

  check('SLM-26 · kiểm cuối sai → ném lỗi, DB như trước', () => thu(() => {
    const h = dungHv({ ten: TEN, mt: [{ so: 1, goc: -2, band: { reading: 6 } }, { so: 2, goc: 3 }] });
    const ds = [dong(11, h, [-2, 4])], thi = thiCua({ ten: TEN, k: -2, l: 6, r: 6 });
    const hong = (chu: string, fn: () => void) => { const t = toanBo(); let loi = ''; try { fn(); } catch (e: any) { loi = String(e.message); } assert(loi.includes(chu), `${chu}: ${loi || 'không ném'}`); bang(toanBo() === t, true, `${chu}: DB như trước`); };
    const dung = S.tinhSuaLichMt('SLM', ds, thi);
    hong('chưa hết', () => S.ghiSuaLichMt(() => dung, dung));
    conn.exec(`CREATE TEMP TRIGGER slm_hong AFTER INSERT ON assessment_scores BEGIN UPDATE assessment_scores SET note = 'x' WHERE attempt_id = ${h.luot[0]} AND skill = 'reading'; END`);
    hong('điểm đã có', () => ghi(ds, thi));
    conn.exec('DROP TRIGGER slm_hong');
    const y = dungHv({ ten: 'Lê Thị Vờ', mt: [{ so: 1, goc: -3, ls: tay(-3) }, { so: 2, goc: 5 }] });
    conn.exec(`CREATE TEMP TRIGGER slm_hong AFTER UPDATE OF tuan_goc_id ON assessment_attempts WHEN NEW.id = ${y.luot[1]} BEGIN UPDATE attempt_skills SET sit_note = 'x' WHERE attempt_id = ${y.luot[0]}; END`);
    hong('để yên', () => ghi([dong(12, y, [-6, 6])]));
    conn.exec('DROP TRIGGER slm_hong');
    bang(ghi([...ds, dong(12, y, [-6, 6])], thi).daSua, 2, 'hết hỏng thì ghi được');
  }));

  check('SLM-27 · huỷ rồi khôi phục được; lịch mặc định chạy sau đó không dời, không tạo lại', () => thu(() => {
    const h = dungHv({ ten: TEN, mt: [{ so: 1, goc: 2 }, { so: 2, goc: 6 }, { so: 3, goc: 10 }] });
    conn.prepare('UPDATE classes SET lich_mt = ? WHERE code = ?').run('[6,12,16]', 'SL FT 901');
    ghi([dong(11, h, [3, 7])]);
    const t = lich(h);
    bang(t.map((x) => x.slice(0, 3)), [[1, 'planned', 3], [2, 'planned', 7], [3, 'cancelled', 10]], 'MT3 đã huỷ');
    apLichMacDinh(h.cy, null as any, { theoMoc: true }); apLichMacDinh(h.cy, null as any);
    bang(lich(h), t, 'lịch mặc định không đụng');
    const kp = khoiPhucCua(mot('SELECT * FROM assessment_attempts WHERE id = ?', h.luot[2]));
    bang([kp.ban.length, kp.chan], [1, null], 'hộp Khôi phục');
    reopenAttempt(P.admin, h.luot[2]);
    bang(lich(h)[2].slice(0, 4), [3, 'planned', 10, 10], 'khôi phục đúng tuần');
  }));

  /** Từng kỹ năng của một lượt: [kỹ năng, tuần, trạng thái, huỷ vì vắng, số lần vắng, còn dấu vắng]. */
  const kyNangCua = (a: number) => hang(`SELECT k.skill, p.week_start w, k.sit_status s, k.huy_vang h, k.absence_move_count m, EXISTS (SELECT 1 FROM assessment_scores x WHERE x.attempt_id = k.attempt_id AND x.skill = k.skill AND (x.no_show_period_id IS NOT NULL OR x.no_show_at IS NOT NULL)) v
      FROM attempt_skills k LEFT JOIN report_periods p ON p.id = k.planned_period_id WHERE k.attempt_id = ? AND k.required = 1 ORDER BY k.skill`, a).map((x) => [x.skill, n(x.w), x.s, x.h, x.m, x.v]);
  const VANG = { sit_status: 'cancelled', huy_vang: 1, absence_move_count: 2, vang: -2 };

  check('SLM-29 · cả MT dời sang tuần này trở đi → kỹ năng huỷ vì vắng / "đã thi" mà không điểm ở lịch cũ về chờ thi, có lịch sử; MT không dời thì giữ', () => thu(() => {
    const kn = { reading: VANG, writing: { sit_status: 'sat' } }, choThi = (k: number, ds: readonly string[] = [...KN].sort()) => ds.map((x) => [x, k, 'scheduled', 0, 0, 0]);
    const a = dungHv({ ten: TEN, mt: [{ so: 1, goc: -2, kn }] }), b = dungHv({ ten: 'Lê Thị Vờ', mt: [{ so: 1, goc: 4, kn }, { so: 2, goc: 7 }] });
    const c = dungHv({ ten: 'Lê Thị Vờ Hai', mt: [{ so: 1, goc: -1, kn }] }), d = dungHv({ ten: 'Lê Thị Vờ Ba', mt: [{ so: 1, goc: -2, kn }] });
    const cu = kyNangCua(b.luot[0]);
    const ds = [dong(11, a, [4]), dong(12, b, [4, 8]), dong(13, c, [-1]), dong(14, d, [{ k: 4, kyNang: ['reading'] }])], thi = thiCua({ ten: 'Lê Thị Vờ Hai', k: 0, r: 6 });
    bang(ghi(ds, thi), { daSua: 4, boQua: [] }, 'bốn HV');
    bang(kyNangCua(a.luot[0]), choThi(4), 'về chờ thi');
    bang(hang(`SELECT field k, old_value cu, new_value moi FROM attempt_schedule_history WHERE attempt_id = ? AND action = 'skill_sit_status' AND reason = ? ORDER BY field`, a.luot[0], S.LY_DO),
      [{ k: 'reading', cu: 'cancelled', moi: 'scheduled' }, { k: 'writing', cu: 'sat', moi: 'scheduled' }], 'lịch sử');
    bang(kyNangCua(b.luot[0]), cu, 'MT đã đúng tuần: giữ phần huỷ');
    bang([kyNangCua(c.luot[0]).map((x) => x.slice(0, 3)), diemCua(c.luot[0]).filter((x) => x.band !== null).map((x) => [x.skill, x.band])], [[['listening', 0, 'scheduled'], ['reading', 0, 'sat'], ['speaking', 0, 'scheduled'], ['writing', 0, 'scheduled']], [['reading', 6]]], 'thi thật tuần này: xếp lại rồi điền');
    bang(kyNangCua(d.luot[0]), choThi(4, ['reading']), 'DSHS chỉ ghi Reading');
    bang(ghi(ds, thi).daSua, 0, 'chạy lại');
  }));

  check('SLM-30 · MT đã qua, DSHS chỉ ghi một kỹ năng, kỹ năng đó đang ở tuần khác → về tuần DSHS, không hỏng cả lần ghi', () => thu(() => {
    const a = dungHv({ ten: TEN, mt: [{ so: 1, goc: -3, kn: { writing: { tuan: -4 } } }] });
    const b = dungHv({ ten: 'Lê Thị Vờ', mt: [{ so: 1, goc: -3, kn: { writing: { tuan: -4 }, reading: { tuan: 2, vang: -3, absence_move_count: 1 } }, ls: [['absence_move', 2, 'Vắng', true, 'reading']] }] });
    const ds = [dong(11, a, [{ k: -3, kyNang: ['writing'] }]), dong(12, b, [{ k: -3, kyNang: ['writing'] }])];
    bang(ghi(ds).daSua, 2, 'ghi được');
    bang([a, b].map((h) => lich(h)[0]), [[1, 'planned', -3, -3, '-3'], [1, 'planned', -3, -3, '-3']], 'Writing về tuần DSHS');
    bang(ghi(ds).daSua, 0, 'chạy lại');
  }));

  check('SLM-31 · lệnh đã sửa MT máy kéo → vẫn là MT máy: DSHS đổi lần nữa thì theo; MT dời tay chỉ bị sửa gốc → vẫn là dời tay', () => thu(() => {
    const a = dungHv({ ten: TEN, mt: [{ so: 1, goc: 1, ls: tay(-2) }] });
    ghi([dong(11, a, [2])]); bang(lich(a)[0].slice(2, 4), [2, 2], 'về DSHS');
    ghi([dong(11, a, [-1])]); bang(lich(a)[0].slice(2, 4), [-1, -1], 'DSHS đổi lần nữa');
    const b = dungHv({ ten: 'Lê Thị Vờ', mt: [{ so: 1, goc: -2, ls: tay(-2) }] });
    ghi([dong(12, b, [-3])]); bang(lich(b)[0].slice(2, 4), [-3, -2], 'chỉ sửa gốc');
    ghi([dong(12, b, [-6])]); bang(lich(b)[0].slice(2, 4), [-3, -2], 'vẫn là dời tay: để yên');
    const c = dungHv({ ten: 'Lê Thị Vờ Hai', mt: [{ so: 1, goc: -2, thi: 1, ls: [...tay(-2), ['absence_move', 1, 'Vắng', true, 'reading']] }] });
    bang([ghi([dong(13, c, [-3])]).daSua, lich(c)[0].slice(2, 4)], [1, [-3, 1]], 'dời tay rồi vắng: giữ tuần bù');
  }));

  check('SLM-32 · dồn số: mốc Case theo số mới; MT có điểm trong 4 tuần xét lại như GV nhập ở số mới, cũ hơn thì không sinh Case', () => thu(() => {
    const mocLech = () => dem('case_milestones m JOIN assessment_attempts a ON a.id = m.attempt_id', 'm.attempt_no IS NOT a.attempt_no');
    const lam = (truoc: number, k: number, band: number, d: number) => {
      const a = dungHv({ ten: `${TEN} ${d}`, batDau: -20, mt: [{ so: 1, goc: k, ls: tay(k) }] }), b = dungHv({ ten: `Lê Thị Vờ ${d}`, batDau: -20, mt: [{ so: 1, goc: truoc }, { so: 2, goc: k }] });
      if (k > -4) for (const x of [a.luot[0], b.luot[1]]) for (const s of ['listening', 'reading'] as const) saveScore(P.admin, x, s, { band: s === 'reading' ? 2 : band }, demoToday());
      else for (const s of ['listening', 'reading']) them('assessment_scores', { attempt_id: a.luot[0], skill: s, band: s === 'reading' ? 2 : band, entered_at: LUC });
      const cu = caseCua(a);
      ghi([dong(d, a, [truoc, k])]);
      bang(mot('SELECT attempt_no x FROM assessment_attempts WHERE id = ?', a.luot[0]).x, 2, 'nay là MT2');
      return { cu, a: caseCua(a), b: caseCua(b) };
    };
    /* Điểm Listening nằm giữa kỳ vọng MT1 và MT2. */
    const giua = [3, 3.5, 4, 4.5, 5].map((x, i) => lam(-6, -2, x, 20 + i));
    assert(giua.some((x) => x.cu.length < x.b.length), 'có điểm đạt ở MT1 mà trượt ở MT2');
    giua.forEach((x, i) => bang(x.a, x.b, `Case như GV nhập ở MT2 (${i})`));
    bang(mocLech(), 0, 'mốc Case theo số mới');
    const xua = lam(-14, -10, 4, 30); bang(xua.a, xua.cu, 'cũ hơn 4 tuần: không sinh Case');
  }));

  check('SLM-34 · MT thiếu trùng tuần MT đã có điểm → chưa thêm, MT thiếu sau nó cũng chờ người xem; chạy lại = 0', () => thu(() => {
    const h = dungHv({ ten: TEN, mt: [{ so: 1, goc: -6, band: { listening: 6, reading: 6 } }] }), ds = [dong(11, h, [-8, -6, -2])]; const thi = thiCua({ ten: TEN, k: -7, l: 6, r: 6 });
    const kh = tinh(ds, thi); mong(kh, h, { doi: [[1, 1, -8, -6]] }, 'không thêm MT nào'); bang(xem(kh, 11).filter((x: string) => x === 'Thiếu MT').length, 2, 'hai dòng cần xem');
    ghi(ds, thi); bang(ghi(ds, thi).daSua, 0, 'chạy lại');
  }));

  check('SLM-35 · kỹ năng báo vắng đúng tuần DSHS, đang bù tuần khác → giữ tuần bù cùng dấu vắng, kỹ năng kia theo DSHS; vắng tuần khác thì vẫn theo DSHS', () => thu(() => {
    const BU = { tuan: 2, vang: 1, absence_move_count: 1 }, bu = ['reading', 2, 'scheduled', 0, 1, 1], ls: any = [['absence_move', 2, 'Vắng', true, 'reading']];
    const bon = (k: number, r: any) => [['listening', k, 'scheduled', 0, 0, 0], r, ['speaking', k, 'scheduled', 0, 0, 0], ['writing', k, 'scheduled', 0, 0, 0]];
    const mt = (goc: number, r: any = BU) => [{ so: 1, goc, kn: { reading: r }, ls }];
    const a = dungHv({ ten: TEN, mt: [{ so: 1, goc: 1, thi: 2, ls, kn: { listening: { tuan: 1 }, reading: BU, writing: { tuan: 1 }, speaking: { tuan: 1 } } }] }), b = dungHv({ ten: 'Lê Thị Vờ', mt: mt(4) }), c = dungHv({ ten: 'Lê Thị Vờ Hai', mt: mt(4) }), d = dungHv({ ten: 'Lê Thị Vờ Ba', mt: mt(4, { ...BU, vang: -1 }) });
    const nguyen = () => hang(`SELECT * FROM attempt_skills WHERE skill = 'reading' AND attempt_id IN (${[a, b, c].map((h) => h.luot[0]).join(',')}) ORDER BY id`), cu = nguyen();
    const ds = [dong(11, a, [1]), dong(12, b, [1]), dong(13, c, [{ k: 1, kyNang: ['reading'] }]), dong(14, d, [1])];
    const kh = tinh(ds);
    bang(kh.hv.map((h: any) => [h.dong, h.doi.map((x: any) => [n(x.thiCu), n(x.thiMoi)])]), [[12, [[4, 2]]], [13, [[4, 2]]], [14, [[4, 1]]]], 'bản xem trước ghi tuần bù');
    bang(ghi(ds).daSua, 3, 'dòng 11 không đổi');
    bang([a, b, c, d].map((h) => lich(h)[0].slice(2, 4)), [[1, 2], [1, 2], [1, 2], [1, 1]], 'tuần gốc, tuần thi của lượt');
    bang([a, b, c, d].map((h) => kyNangCua(h.luot[0])), [bon(1, bu), bon(1, bu), [bu], bon(1, ['reading', 1, 'scheduled', 0, 0, 0])], 'từng kỹ năng');
    bang(nguyen(), cu, 'kỹ năng đang bù y nguyên');
    bang(ghi(ds).daSua, 0, 'chạy lại');
  }));

  check('SLM-36 · luật 7: MT dời tay chưa điểm chiếm tuần của MT thiếu → về DSHS rồi thêm đủ; dây chuyền; đang bù vắng cũng về DSHS; MT có điểm chặn thì để yên', () => thu(() => {
    const diem = { listening: 5 }, thi = thiCua({ ten: TEN, k: -8, l: 5 }, { ten: 'Lê Thị Vờ', k: -8, l: 5 }, { ten: 'Lê Thị Vờ Bốn', k: -5, l: 5 }, { ten: 'Lê Thị Vờ Sáu', k: 0, l: 5 });
    const a = dungHv({ ten: TEN, batDau: -9, mt: [{ so: 1, goc: -8, band: diem }, { so: 2, goc: -1, ls: tay(-1) }] });
    const b = dungHv({ ten: 'Lê Thị Vờ', batDau: -9, mt: [{ so: 1, goc: -8, band: diem }, { so: 2, goc: -2, ls: tay(-2) }, { so: 3, goc: 0, ls: tay(0) }] });
    const c = dungHv({ ten: 'Lê Thị Vờ Hai', mt: [{ so: 1, goc: -5, ls: tay(-5) }, { so: 2, goc: -1, ls: tay(-1) }] });
    const bu = { so: 1, goc: 0, kn: { listening: { ...VANG, tuan: -1 }, reading: { ...VANG, tuan: -1 }, writing: { tuan: -1, absence_move_count: 1, vang: -2 } }, ls: [...tay(0), ['skill_week_moved_absence', -1, 'Vắng — tự dời', false, 'reading'] as Ls] };
    const d = dungHv({ ten: 'Lê Thị Vờ Ba', mt: [bu] }), f = dungHv({ ten: 'Lê Thị Vờ Năm', mt: [bu] }), g = dungHv({ ten: 'Lê Thị Vờ Sáu', mt: [{ so: 1, goc: 0, ls: tay(0) }] });
    const e = dungHv({ ten: 'Lê Thị Vờ Bốn', mt: [{ so: 1, goc: -3, band: diem }, { so: 2, goc: 0, ls: tay(0) }] });
    const ds = [dong(11, a, [-8, -3, -1, 3]), dong(12, b, [-8, -4, -2, 0]), dong(13, c, [-7, -3, -1]), dong(14, d, [-2, 0]), dong(15, e, [-6, -3, 0, 4]), dong(16, f, [-2, 3]), dong(17, g, [-2, 0])], cu = kyNangCua(d.luot[0]), kh = tinh(ds, thi);
    mong(kh, a, { doi: [[2, 2, -3, -3]], them: [[3, -1, -1], [4, 3, 3]] }, 'về DSHS, thêm đủ hai MT');
    mong(kh, b, { doi: [[2, 2, -4, -4], [3, 3, -2, -2]], them: [[4, 0, 0]] }, 'dây chuyền', 12);
    mong(kh, c, { yen: [1], doi: [[2, 2, -3, -3]], them: [[3, -1, -1]] }, 'MT dời tay khác vẫn để yên', 13);
    mong(kh, d, { doi: [[1, 1, -2, -2]], them: [[2, 0, 0]] }, 'đang bù vắng (như dòng 42): tuần gốc và tuần thi về DSHS', 14); bang(xem(kh, 14), [], 'dòng 14 không cần xem');
    mong(kh, e, { doi: [[1, 1, -6, -3]], yen: [2] }, 'tuần về đã có MT có điểm: để yên, chưa thêm', 15); bang(xem(kh, 15).filter((x: string) => x === 'Thiếu MT').length, 2, 'đưa danh sách');
    mong(kh, f, { yen: [1], them: [[2, 3, 3]] }, 'đang bù vắng, không chiếm tuần của MT nào: giữ tuần bù', 16);
    mong(kh, g, { doi: [[1, 1, -2, -2]], them: [[2, 0, 0]] }, 'lượt thi thật rơi đúng tuần của MT thiếu: vẫn theo DSHS', 17); bang(kh.hv.find((x: any) => x.dong === 17)!.dien, [{ attemptId: null, so: 2, kyNang: 'listening', band: 5, tuan: w(0), tuCu: null }], 'điểm vào MT vừa thêm');
    ghi(ds, thi); bang(kyNangCua(d.luot[0]), cu.map((x) => (x[2] === 'cancelled' ? x : [x[0], -2, ...x.slice(2)])), 'kỹ năng còn thi về DSHS, phần huỷ và dấu vắng đứng yên');
    bang(ghi(ds, thi).daSua, 0, 'chạy lại');
  }));

  check('SLM-37 · luật 15: lượt thi tuần này điền vào MT của tuần này, không vào MT trước chưa có điểm; tuần này chưa có L / R thì không điền; chạy lại = 0', () => thu(() => {
    const thi = thiCua({ ten: TEN, k: 0, l: 5, r: 6 }, { ten: 'Lê Thị Vờ', k: 0, l: 4 }, { ten: 'Lê Thị Vờ Hai', k: 0 });
    const a = dungHv({ ten: TEN, mt: [{ so: 1, goc: 0 }] }), b = dungHv({ ten: 'Lê Thị Vờ', mt: [{ so: 1, goc: -2 }, { so: 2, goc: 0 }] }), c = dungHv({ ten: 'Lê Thị Vờ Hai', mt: [{ so: 1, goc: 0 }] });
    const ds = [dong(11, a, [0]), dong(12, b, [-2, 0]), dong(13, c, [0])], kh = tinh(ds, thi), dien = (d: number) => (kh.hv.find((x: any) => x.dong === d)?.dien ?? []).map((x: any) => [x.so, x.kyNang, x.band, n(x.tuan)]);
    bang([dien(11), dien(12), dien(13)], [[[1, 'listening', 5, 0], [1, 'reading', 6, 0]], [[2, 'listening', 4, 0]], []], 'điền');
    for (const d of [11, 12, 13]) mong(kh, a, {}, 'lịch không đổi', d);
    ghi(ds, thi); bang(ghi(ds, thi).daSua, 0, 'chạy lại');
  }));

  check('SLM-38 · điền điểm khi kỹ năng đang ở tuần sau: đúng kỹ năng đó về tuần này như GV nhập (NHAP-DIEM-a), tuần gốc giữ theo DSHS; tuần này đã có MT khác thì giữ tuần (N130)', () => thu(() => {
    const NGHI = { required: 0 }, thi = thiCua(...[0, 0, -1, 0].map((k, i) => ({ ten: `Lê Thị Vờ ${i}`, k, l: 5, r: 6 })));
    const a = dungHv({ ten: 'Lê Thị Vờ 0', mt: [{ so: 1, goc: 1, ls: tay(1) }] });   // dời tay sang tuần sau, DSHS ghi tuần này: chỉ sửa tuần gốc
    const b = dungHv({ ten: 'Lê Thị Vờ 1', mt: [{ so: 1, goc: 0, thi: 1, ls: tay(1), kn: { writing: NGHI, speaking: NGHI } }] });   // để yên, chỉ học L / R: cả lượt về tuần này
    const c = dungHv({ ten: 'Lê Thị Vờ 2', mt: [{ so: 1, goc: -1, thi: 1, ls: tay(1) }, { so: 2, goc: 0 }] });
    const d = dungHv({ ten: 'Lê Thị Vờ 3', mt: [{ so: 1, goc: -1, thi: 1, ls: tay(1), kn: { writing: NGHI, speaking: NGHI } }] });   // thi tuần này, tuần gốc vẫn là tuần trước
    const ds = [dong(11, a, [0]), dong(12, b, [0]), dong(13, c, [-1, 0]), dong(14, d, [-1])], kh = tinh(ds, thi);
    bang(kh.hv.flatMap((x: any) => x.dien.map((y: any) => [x.dong, y.so, y.kyNang, n(y.tuCu)])), [11, 12, 13, 14].flatMap((x) => ['listening', 'reading'].map((k) => [x, 1, k, x === 13 ? null : 1])), 'bản xem trước ghi kỹ năng nào chuyển tuần');
    ghi(ds, thi);
    const xemMt = (id: number) => { const m = mot(`SELECT g.week_start g, p.week_start p FROM assessment_attempts a LEFT JOIN report_periods g ON g.id = a.tuan_goc_id LEFT JOIN report_periods p ON p.id = a.planned_period_id WHERE a.id = ?`, id);
      return [n(m.g), n(m.p), ...KN.map((k) => { const x = mot(`SELECT p.week_start w, k.sit_status tt, s.band FROM attempt_skills k JOIN report_periods p ON p.id = k.planned_period_id LEFT JOIN assessment_scores s ON s.attempt_id = k.attempt_id AND s.skill = k.skill WHERE k.attempt_id = ? AND k.skill = ?`, id, k); return [n(x.w), x.tt, x.band]; })]; };
    const L = (k: number) => [[k, 'sat', 5], [k, 'sat', 6]], W1 = [1, 'scheduled', null];
    bang(xemMt(a.luot[0]), [0, 1, ...L(0), W1, W1], 'L, R về tuần này; W, S và tuần thi của MT ở tuần sau');
    bang(xemMt(b.luot[0]), [0, 0, ...L(0), W1, W1], 'cả lượt về tuần này');
    bang(xemMt(c.luot[0]), [-1, 1, ...L(1), W1, W1], 'tuần này đã có MT2: giữ tuần');
    bang(xemMt(d.luot[0]), [-1, 0, ...L(0), W1, W1], 'tuần gốc không đổi theo');
    bang(mot(`SELECT COUNT(*) n FROM attempt_schedule_history WHERE attempt_id = ? AND action = 'skill_week_set' AND reason LIKE 'Nhập điểm sớm%' AND actor_user_id IS NULL`, a.luot[0]).n, 2, 'lịch sử');
    bang(ghi(ds, thi).daSua, 0, 'chạy lại');
  }));

  /** HV + tuần (từ tuần này) đang có hai lượt MT, đếm như việc "Xếp lại MT trùng tuần" của web (N130). */
  const trungTuan = () => hang(`SELECT a.student_id hv, p.week_start w FROM assessment_attempts a JOIN attempt_skills k ON k.attempt_id = a.id AND k.required = 1 AND k.sit_status != 'cancelled'
      JOIN report_periods p ON p.id = k.planned_period_id WHERE a.kind = 'mock' AND a.status != 'cancelled' AND p.week_start >= ? GROUP BY 1, 2 HAVING COUNT(DISTINCT a.id) > 1`, T0).map((x) => `${x.hv}:${n(x.w)}`);

  check('SLM-39 · tuần bù được giữ là tuần bận (N130): MT kế giữ nguyên tuần, MT thiếu chưa thêm, đều đưa danh sách; MT bị giữ lại cũng chiếm tuần của nó', () => thu(() => {
    const ls: Ls[] = [['absence_move', 1, 'Vắng', true]], BU = { tuan: 1, vang: -1, absence_move_count: 1 }, caMt = { listening: BU, reading: BU, writing: BU, speaking: BU };
    const mt1 = { so: 1, goc: -1, thi: 1, kn: caMt, ls }, mt2 = { so: 2, goc: 1, thi: 2 }, doc = { tuan: 2, vang: 1, absence_move_count: 1 };
    const a = dungHv({ ten: TEN, mt: [mt1, mt2] });
    const b = dungHv({ ten: 'Lê Thị Vờ', mt: [{ so: 1, goc: 1, thi: 2, kn: { listening: { tuan: 1 }, reading: doc, writing: { tuan: 1 }, speaking: { tuan: 1 } }, ls }, { so: 2, goc: 2, thi: 3 }] });
    const c = dungHv({ ten: 'Lê Thị Vờ Hai', mt: [mt1] });
    const d = dungHv({ ten: 'Lê Thị Vờ Ba', mt: [mt1, mt2, { so: 3, goc: 2, thi: 3 }, { so: 4, goc: 6, thi: 7 }] });
    const e = dungHv({ ten: 'Lê Thị Vờ Bốn', mt: [{ so: 1, goc: 0, thi: 2, kn: { listening: { tuan: 0 }, reading: { ...doc, vang: 0 }, writing: { tuan: 0 }, speaking: { tuan: 0 } }, ls: [...tay(0), ...ls] }] });
    const f = dungHv({ ten: 'Lê Thị Vờ Năm', mt: [mt1, mt2] });
    const g = dungHv({ ten: 'Lê Thị Vờ Sáu', mt: [{ so: 1, goc: 3 }, { so: 2, goc: 4 }] });
    const ds = [dong(11, a, [-1, 1]), dong(12, b, [1, 2]), dong(13, c, [-1, 1, 4]), dong(14, d, [-1, 1, 2, 6]), dong(15, e, [0, 2]), dong(16, f, [-1, 3]), dong(17, g, [4], { oLa: ['ô lạ'] })], kh = tinh(ds);
    mong(kh, a, {}, 'MT1 bù đúng tuần DSHS của MT2: MT2 giữ tuần trên web'); bang(xem(kh, 11), ['MT2'], 'dòng 11');
    mong(kh, b, {}, 'một kỹ năng đang bù cũng chiếm tuần', 12); bang(xem(kh, 12), ['MT2'], 'dòng 12');
    mong(kh, c, {}, 'MT thiếu trùng tuần bù: chưa thêm, MT thiếu sau cũng chờ', 13); bang(xem(kh, 13), ['Thiếu MT', 'Thiếu MT'], 'dòng 13');
    mong(kh, d, { doi: [[4, 4, 6, 6]] }, 'MT2 bị giữ ở tuần 2 nên MT3 cũng giữ; MT4 không vướng thì về DSHS', 14); bang(xem(kh, 14), ['MT2', 'MT3'], 'dòng 14');
    mong(kh, e, { yen: [1] }, 'MT dời tay có kỹ năng đang bù không nhường được tuần cho MT thiếu', 15); bang(xem(kh, 15), ['Thiếu MT'], 'dòng 15');
    mong(kh, f, { doi: [[2, 2, 3, 3]] }, 'không trùng tuần bù thì vẫn theo DSHS', 16); bang(xem(kh, 16), [], 'dòng 16');
    mong(kh, g, {}, 'MT chưa huỷ vì có ô không đọc được vẫn chiếm tuần', 17); bang(xem(kh, 17), ['MT1', 'MT2'], 'dòng 17');
    ghi(ds); bang([trungTuan(), ghi(ds).daSua], [[], 0], 'không HV nào hai MT cùng tuần; chạy lại');
  }));

  check('SLM-40 · hai ô DSHS cùng tuần: giống nhau thì như một ô; khác kỹ năng hoặc hết lượt thì MT giữ nguyên trên web (thiếu thì chưa thêm), đưa danh sách; chạy lại = 0', () => thu(() => {
    const NV = { k: 2, kyNang: ['speaking', 'writing'] }, NĐ = { k: 2, kyNang: ['listening', 'reading'] }, hv = (i: number, ...mt: MtGia[]) => dungHv({ ten: `Lê Thị Vờ ${i}`, mt });
    const a = hv(0, { so: 1, goc: 1 }, { so: 2, goc: 4 }), b = hv(1, { so: 1, goc: 1 }), c = hv(2, { so: 1, goc: 1 }), d = hv(3, { so: 1, goc: -2 });
    const e = hv(4, { so: 1, goc: -3, band: { listening: 6 } }), f = hv(5, { so: 1, goc: 4 }, { so: 2, goc: 6 }), g = hv(6, { so: 1, goc: 1 });
    const ds = [dong(11, a, [NV, NĐ, 5]), dong(12, b, [2, 2]), dong(13, c, [2, { k: 2, het: true }]), dong(14, d, [-2, NV, NĐ, 6]), dong(15, e, [{ ...NV, k: -4 }, { ...NĐ, k: -4 }]), dong(16, f, [NV, NĐ, 4]),
      dong(17, g, [NĐ, { k: 2, kyNang: ['reading', 'listening'] }])], kh = tinh(ds);
    mong(kh, a, { doi: [[2, 2, 5, 5]] }, 'khác kỹ năng: MT1 giữ, MT2 vẫn theo DSHS'); bang(xem(kh, 11), ['MT1'], 'dòng 11');
    mong(kh, b, { doi: [[1, 1, 2, 2]] }, 'giống nhau', 12); bang(xem(kh, 12), [], 'dòng 12');
    mong(kh, c, {}, 'một ô ghi hết lượt', 13); bang(xem(kh, 13), ['MT1'], 'dòng 13');
    mong(kh, d, {}, 'MT thiếu', 14); bang(xem(kh, 14), ['Thiếu MT', 'Thiếu MT'], 'dòng 14');
    mong(kh, e, {}, 'MT có điểm cũng không đổi tuần gốc', 15); bang(xem(kh, 15), ['MT1'], 'dòng 15');
    mong(kh, f, {}, 'MT1 giữ tuần 4 nên MT2 không vào được', 16); bang(xem(kh, 16), ['MT1', 'MT2'], 'dòng 16');
    mong(kh, g, { doi: [[1, 1, 2, 2, 'reading,listening']] }, 'cùng kỹ năng, khác thứ tự gõ', 17); bang(xem(kh, 17), [], 'dòng 17');
    ghi(ds); bang(ghi(ds).daSua, 0, 'chạy lại');
  }));

  check('SLM-41 · luật 15: MT đã có điểm Writing / Speaking vẫn nhận lượt thi; MT hai tuần thi lấy tuần có L / R; lượt có L / R không vào MT nào thì báo; chạy lại = 0', () => thu(() => {
    const hv = (i: number, ...mt: MtGia[]) => dungHv({ ten: `Lê Thị Vờ ${i}`, mt }), t = (i: number, k: number, l?: number, r?: number) => ({ ten: `Lê Thị Vờ ${i}`, k, l, r });
    const a = hv(0, { so: 1, goc: -3, band: { speaking: 6 } }), b = hv(1, { so: 1, goc: -5 }, { so: 2, goc: -3 }), c = hv(2, { so: 1, goc: -4, band: { listening: 5, reading: 5 } });
    const d = hv(3, { so: 1, goc: -5, band: { writing: 6 } }, { so: 2, goc: -4, band: { listening: 7 } }), e = hv(4, { so: 1, goc: -3 }), f = hv(5, { so: 1, goc: 3 });
    const thi = thiCua(t(0, -2, 5, 6), t(1, -3), t(1, -2, 4, 4.5), t(2, -9, 2, 2), t(2, -4, 5, 5), t(2, -3, 3, 3.5), t(3, -3, 5, 6), t(4, -7, 3), t(4, -3, 5, 6), t(5, -1, 4));
    const ds = [dong(11, a, [-3]), dong(12, b, [-5, -3]), dong(13, c, [-4]), dong(14, d, [-5, -4]), dong(15, e, [-3]), dong(16, f, [])], kh = tinh(ds, thi);
    const dien = (d2: number) => (kh.hv.find((x: any) => x.dong === d2)?.dien ?? []).map((x: any) => [x.so, x.kyNang, x.band, n(x.tuan)]);
    bang(dien(11), [[1, 'listening', 5, -2], [1, 'reading', 6, -2]], 'mới có Speaking: vẫn điền L, R'); mong(kh, a, {}, 'MT có điểm giữ tuần thi');
    bang(dien(12), [[2, 'listening', 4, -2], [2, 'reading', 4.5, -2]], 'hai tuần thi: lấy tuần có L / R'); mong(kh, b, { doi: [[2, 2, -3, -2]] }, 'MT1 không nhận buổi chỉ có Writing của MT2', 12);
    bang(dien(14), [[2, 'reading', 6, -3]], 'đã có Listening khác điểm: chỉ điền Reading, giữ Listening');
    const sot = (d2: number) => kh.khongDien.filter((x: any) => x.dong === d2).map((x: any) => [x.so, x.kyNang, x.band, x.viSao]), ma = (k: number) => weekInfo(w(k)).code;
    bang([sot(11), sot(12), sot(14)], [[], [], []], 'vào MT rồi thì không báo');
    bang(sot(13), [[null, 'listening', 3, `thi ${ma(-3)}: MT gần nhất đã có điểm hoặc lượt thi khác`], [null, 'reading', 3.5, `thi ${ma(-3)}: MT gần nhất đã có điểm hoặc lượt thi khác`]], 'MT gần nhất đã có điểm; lượt trước tuần bắt đầu không báo');
    bang(sot(15), [[null, 'listening', 3, `thi ${ma(-7)}: không có MT nào trong 3 tuần trước đó`]], 'không MT nào ở gần');
    bang(sot(16), [[null, 'listening', 4, `thi ${ma(-1)}: DSHS chưa ghi lịch MT`]], 'DSHS chưa ghi lịch');
    ghi(ds, thi); bang(ghi(ds, thi).daSua, 0, 'chạy lại');
    bang(tinh(ds, thi).khongDien, kh.khongDien, 'danh sách không điền như cũ');
  }));

  check('SLM-44 · ghép MT đã có điểm mà các kỹ năng thi rải nhiều tuần: theo tuần gần DSHS nhất, không theo tuần muộn nhất', () => {
    const mt = (id: number, l: string, r: string, wr: string, sp: string, band: number | null = 5): import('../ops/suaLichMt.ts').LuotWeb => ({ id, so: id, huy: false, goc: null, lichSu: [],
      kn: Object.fromEntries(Object.entries({ listening: l, reading: r, writing: wr, speaking: sp }).map(([k, x]) => [k, { tuan: docTuan(x), required: true, huy: false, band, tho: null, vang: null }])) });
    const a = 'W2 JUL 2026', b = 'W3 AUG 2026', c = 'W1 OCT 2026', d = 'W4 OCT 2026';
    const cap = S.ghepMt([a, b, c, d].map((x) => docTuan(x)!), [mt(1, a, a, a, a), mt(2, 'W4 SEP 2026', b, 'W5 OCT 2026', b), mt(3, c, c, c, c)], []);
    bang(cap.map((x) => [x.tuan, x.luot?.id ?? null]), [[docTuan(a), 1], [docTuan(b), 2], [docTuan(c), 3], [docTuan(d), null]], 'MT2 nhận W3 AUG, MT3 nhận W1 OCT, W4 OCT chưa có MT');
  });

  check('SLM-45 · HV không có lượt thi trong tệp: MT đã thi trước tuần DSHS hơn 2 tuần thì không ghép vào tuần đó; có lượt thi thì ghép như cũ', () => {
    const mt = (id: number, x: string, band: number | null): import('../ops/suaLichMt.ts').LuotWeb => ({ id, so: id, huy: false, goc: docTuan(x), lichSu: [],
      kn: Object.fromEntries(KN.map((k) => [k, { tuan: docTuan(x), required: true, huy: false, band, tho: null, vang: null }])) });
    const cap = (dshs: string[], luot: ReturnType<typeof mt>[], thi: LuotThi[] = []) => S.ghepMt(dshs.map((x) => docTuan(x)!), luot, thi).map((x) => [x.tuan, x.luot?.id ?? null]);
    bang(cap(['W4 NOV 2026', 'W3 DEC 2026', 'W2 JAN 2027'], [mt(1, 'W3 OCT 2026', 5), mt(2, 'W4 NOV 2026', 5), mt(3, 'W3 JAN 2027', null)]),
      [[null, 1], [docTuan('W4 NOV 2026'), 2], [docTuan('W3 DEC 2026'), 3], [docTuan('W2 JAN 2027'), null]], 'MT1 không ghép tuần nào');
    bang(cap(['W4 NOV 2026'], [mt(1, 'W2 NOV 2026', 5)]), [[docTuan('W4 NOV 2026'), 1]], 'sớm đúng 2 tuần: vẫn ghép');
    bang(cap(['W4 NOV 2026'], [mt(1, 'W1 NOV 2026', 5), mt(2, 'W2 DEC 2026', null)]), [[null, 1], [docTuan('W4 NOV 2026'), 2]], 'sớm 3 tuần: nhường cho MT chưa thi');
    bang(cap(['W4 NOV 2026'], [mt(1, 'W1 NOV 2026', 5)]), [[docTuan('W4 NOV 2026'), 1]], 'sớm 3 tuần mà không còn MT nào khác: vẫn ghép');
    const khac: LuotThi = { tuan: docTuan('W1 SEP 2026')!, lop: 'SL FT 901', duoiNgay: null, listening: 9, reading: 9 };
    bang(cap(['W4 NOV 2026'], [mt(1, 'W1 NOV 2026', 5), mt(2, 'W2 DEC 2026', null)], [khac]), [[docTuan('W4 NOV 2026'), 1], [null, 2]], 'HV có lượt thi: như cũ');
  });

  check('SLM-46 · lượt thi ghi mã chi nhánh khác thì không dùng (HV trùng tên ở hai chi nhánh); không ghi mã thì vẫn dùng', () => thu(() => {
    const h = dungHv({ ten: TEN, mt: [{ so: 1, goc: -3 }] }), khac = mot(`SELECT code FROM branches WHERE code != 'SLM' ORDER BY id LIMIT 1`).code as string;
    const dien = (lop: string) => tinh([dong(11, h, [-3])], thiCua({ ten: TEN, k: -3, l: 6, r: 5, lop })).hv.flatMap((x) => x.dien.map((y) => [y.kyNang, y.band]));
    for (const lop of [`${khac} FT 531`, `${khac.toLowerCase()} FT 531`]) bang(dien(lop), [], lop);
    for (const lop of ['SLM FT 901', 'FT 32', 'FT550']) bang(dien(lop), [['listening', 6], ['reading', 5]], lop);
  }));

  check('SLM-47 · ghép HV: web thiếu ngày sinh, lớp khác, cả chi nhánh chỉ một HV cùng tên → nhận; có ngày sinh mà khác, hoặc hai HV cùng tên → danh sách', () => thu(() => {
    const thieuSinh = (h: HvThu) => conn.prepare('UPDATE students SET dob = NULL WHERE id = ?').run(h.id);
    const ai = (h: HvThu) => { const kh = tinh([dong(11, h, [4], { lop: 'SL FT 909' })]); return kh.hv[0]?.studentId ?? xem(kh, 11).join(); };
    const a = dungHv({ ten: TEN, mt: [{ so: 1, goc: 3 }] }), b = dungHv({ ten: 'Lê Thị Vờ', mt: [{ so: 1, goc: 3 }] });
    thieuSinh(a);
    bang(ai(a), a.id, 'một HV, thiếu ngày sinh');
    for (const [d1, d2] of [[11, 12], [12, 11]]) {   // DSHS hai dòng cùng tên, một dòng khớp lớp
      const kh = tinh([dong(d1, a, [4], { lop: 'SL FT 909', sinh: ['2010-01-30'] }), dong(d2, a, [5])].sort((x, y) => x.dong - y.dong));
      bang([kh.hv.map((x: any) => [x.dong, x.studentId]), xem(kh, d1)], [[[d2, a.id]], ['Hồ sơ']], `dòng ${d2} khớp lớp thì nhận, dòng ${d1} vào danh sách`);
    }
    bang(tinh([dong(11, a, [4], { lop: 'SL FT 909' }), dong(12, a, [5], { lop: 'SL FT 908' })]).hv, [], 'hai dòng cùng tên, không dòng nào khớp lớp: không nhận');
    bang(tinh([dong(11, a, [4], { lop: 'SL FT 909' }), dong(12, a, [5], { lop: 'SL BE 12' })]).hv.map((x: any) => x.dong), [11], 'dòng lớp khác FT / REFIRE không tính');
    bang(tinh([dong(11, b, [4], { lop: 'SL FT 909', sinh: ['2010-01-30'] })]).hv, [], 'có ngày sinh khác: không nhận');
    const a2 = dungHv({ ten: TEN, sinh: '2010-07-20', lop: 'SL FT 902', mt: [{ so: 1, goc: 3 }] });
    bang(ai(a), 'Hồ sơ', 'hai HV cùng tên, một thiếu ngày sinh');
    thieuSinh(a2);
    bang(ai(a), 'Hồ sơ', 'hai HV cùng tên, đều thiếu ngày sinh');
  }));

  check('SLM-48 · MT dời tay chưa điểm muộn hơn DSHS 51–53 tuần (gõ nhầm năm) → theo DSHS; lệch 50, 54, 40 tuần, sớm hơn một năm hoặc có điểm → để yên', () => thu(() => {
    const mt = (goc: number, them: Partial<MtGia> = {}) => dungHv({ ten: `${TEN} ${stt}`, batDau: -70, mt: [{ so: 1, goc, ls: tay(goc), ...them }] });
    for (const lech of [51, 52, 53]) { const h = mt(lech - 35), kh = tinh([dong(11, h, [-35])]); mong(kh, h, { doi: [[1, 1, -35, -35]] }, `muộn ${lech} tuần`); bang(xem(kh, 11), [], 'hết mục cần xem'); }
    for (const lech of [40, 50, 54]) { const h = mt(lech - 35), kh = tinh([dong(11, h, [-35])]); mong(kh, h, { yen: [1] }, `muộn ${lech} tuần`); bang(xem(kh, 11), ['MT1'], 'vẫn đưa danh sách'); }
    const som = mt(-60); mong(tinh([dong(11, som, [-8])]), som, { yen: [1] }, 'sớm hơn 52 tuần');
    const diem = mt(17, { band: { writing: 5 }, kn: { writing: { tuan: -35 } } }); mong(tinh([dong(11, diem, [-35])]), diem, { yen: [1] }, 'đã có điểm');
    const h = mt(17), ds = [dong(11, h, [-35])];
    bang([ghi(ds).daSua, ghi(ds).daSua], [1, 0], 'ghi rồi chạy lại');
  }));

  check('SLM-49 · MT máy xếp sắp tới mà DSHS không ghi, bị ghép với tuần đã có MT có điểm → huỷ, ghép lại, thêm MT thiếu; DSHS ghi tuần đó, có ô lạ, dời tay, đã có điểm → không huỷ', () => thu(() => {
    const D = { listening: 5, reading: 5, writing: 5, speaking: 5 };
    const hv = (...sau: MtGia[]) => dungHv({ ten: `${TEN} ${stt}`, batDau: -14, mt: [{ so: 1, goc: -12, band: D }, { so: 2, goc: -7, band: D }, ...sau] });
    const a = hv({ so: 3, goc: 4 }), ka = tinh([dong(11, a, [-12, -9, -7])]);
    mong(ka, a, { doi: [[2, 3, -7, -7], [3, 4, 4, 4]], them: [[2, -9, -9]], huy: [3] }, 'thêm MT2, MT2 cũ thành MT3, huỷ MT sắp tới'); bang(xem(ka, 11), [], 'hết mục cần xem');
    const b = hv({ so: 3, goc: 4 }, { so: 4, goc: 8 }), db = [dong(11, b, [-12, -9, -7])];
    mong(tinh(db), b, { doi: [[2, 3, -7, -7], [3, 4, 4, 4], [4, 5, 8, 8]], them: [[2, -9, -9]], huy: [3, 4] }, 'hai MT sắp tới: huỷ cả hai, giữ thứ tự số');
    bang([ghi(db).daSua, ghi(db).daSua], [1, 0], 'ghi rồi chạy lại');
    const c = hv({ so: 3, goc: 4 }, { so: 4, goc: 8 }); bang(gon(tinh([dong(11, c, [-12, -9, -7, 4])]), c).huy, [], 'DSHS có ghi tuần của MT3');
    const d = hv({ so: 3, goc: 4 }); bang(gon(tinh([dong(11, d, [-12, -9, -7], { oLa: ['chờ xếp'] })]), d).huy, [], 'có ô không đọc được');
    const e = hv({ so: 3, goc: 4, ls: tay(4) }); mong(tinh([dong(11, e, [-12, -9, -7])]), e, { doi: [[2, 2, -9, -7]], yen: [3] }, 'MT dời tay');
    const f = hv({ so: 3, goc: 4, band: { writing: 5 } }); bang(gon(tinh([dong(11, f, [-12, -9, -7])]), f).huy, [], 'MT sắp tới đã có điểm');
  }));

  check('SLM-50 · MT liền trước có điểm đã thi đúng tuần sắp thêm hoặc muộn hơn → chưa thêm, MT thiếu sau cũng chờ, không dời MT dời tay; MT trước chưa điểm hoặc thi sớm hơn → thêm', () => thu(() => {
    const mt1 = (thi: number, band?: number): MtGia => ({ so: 1, goc: -12, thi, kn: { writing: { tuan: -12 } }, ...(band ? { band: { listening: band, reading: band, writing: band, speaking: band } } : {}) });
    const hv = (...mt: MtGia[]) => dungHv({ ten: `${TEN} ${stt}`, batDau: -14, mt });
    for (const thi of [-9, -8]) {
      const h = hv(mt1(thi, 5)), kh = tinh([dong(11, h, [-12, -9, -3])], thiCua({ ten: h.o.ten, k: -12, l: 5, r: 5 }));
      mong(kh, h, {}, `MT1 thi tuần ${thi}`); bang(xem(kh, 11), ['Thiếu MT', 'Thiếu MT'], 'đưa danh sách');
      if (thi > -9) assert(kh.canXem[0].noiDung.includes(`MT1 đã thi ${weekInfo(w(thi)).code}`), `nói rõ MT nào thi tuần nào: ${kh.canXem[0].noiDung}`);
    }
    const som = hv(mt1(-10, 5)); mong(tinh([dong(11, som, [-12, -9])]), som, { them: [[2, -9, -9]] }, 'MT1 thi sớm hơn');
    const chua = hv(mt1(-8)); mong(tinh([dong(11, chua, [-12, -9])]), chua, { doi: [[1, 1, -12, -12]], them: [[2, -9, -9]] }, 'MT1 chưa có điểm');
    const bu = hv({ so: 1, goc: -12, band: { writing: 5 }, kn: { listening: { tuan: 1, vang: -12, absence_move_count: 1 } }, ls: [['absence_move', 1, 'Vắng', true, 'listening']] });
    bang(gon(tinh([dong(11, bu, [-12, -9])]), bu).them, [[2, -9, -9]], 'MT1 có điểm tuần sớm hơn, một kỹ năng đang hẹn bù tuần sau: chưa phải đã thi');
    const giu = hv(mt1(-8, 5), { so: 2, goc: -6, thi: -9, ls: tay(-9) }, { so: 3, goc: -3, band: { listening: 5, reading: 5 } });
    mong(tinh([dong(11, giu, [-12, -9, -6, -3])]), giu, { yen: [2] }, 'MT dời tay ở tuần thiếu vẫn để yên');
    const xoaMt: MtGia = { so: 2, goc: -11, kn: Object.fromEntries(KN.map((x) => [x, { required: 0 }])), ls: [['skill_skipped', null, 'Xoá MT']] };
    const giu2 = hv(mt1(-8, 5), xoaMt, { so: 3, goc: -6, thi: -9, ls: tay(-9) }, { so: 4, goc: -3, band: { listening: 5, reading: 5 } });
    mong(tinh([dong(11, giu2, [-12, -11, -9, -6, -3])]), giu2, { yen: [3] }, 'giữa hai MT có một MT đã xoá: MT dời tay vẫn để yên');
  }));

  check('SLM-42 · hai MT cùng đang xếp tuần sau, cùng được điền điểm đã thi: MT đầu lùi về tuần này, MT sau giữ tuần (N130); ghi được, chạy lại = 0', () => thu(() => {
    const h = dungHv({ ten: TEN, mt: [{ so: 1, goc: -2, thi: 1, ls: tay(1) }, { so: 2, goc: 0, thi: 3, ls: tay(3) }] });
    const thi = thiCua({ ten: TEN, k: -1, l: 5, r: 6 }, { ten: TEN, k: 0, l: 4, r: 4.5 }), ds = [dong(11, h, [-2, 0])], kh = tinh(ds, thi);
    bang(kh.hv[0].dien.map((x: any) => [x.so, x.kyNang, x.band, n(x.tuCu)]), [[1, 'listening', 5, 1], [1, 'reading', 6, 1], [2, 'listening', 4, null], [2, 'reading', 4.5, null]], 'bản xem trước');
    ghi(ds, thi);
    const tuanLr = (a: number) => hang(`SELECT p.week_start w FROM attempt_skills k JOIN report_periods p ON p.id = k.planned_period_id WHERE k.attempt_id = ? AND k.skill IN ('listening', 'reading')`, a).map((x) => n(x.w));
    bang([h.luot.map(tuanLr), trungTuan(), ghi(ds, thi).daSua], [[[0, 0], [3, 3]], [], 0], 'tuần L / R; không trùng tuần; chạy lại');
  }));

  check('SLM-33 · 150 HV dựng ngẫu nhiên (hạt cố định): ghi được hoặc từ chối và trả lại hết, không thêm chỗ hai MT cùng tuần (N130), chạy lại = 0', () => thu(() => {
    let hat = 7; const nn = (k: number) => { hat = (hat * 48271) % 2147483647; return hat % k; }, chon = <T>(ds: readonly T[]): T => ds[nn(ds.length)];
    const ds: DongDshs[] = [], thi: { ten: string; k: number; l: number | null; r: number | null }[] = [];
    for (let i = 0; i < 150; i++) {
      const ten = `Đỗ Văn Bịa Số ${i}`, mt: MtGia[] = []; let k = -9 + nn(4);
      for (let so = 1; so <= 1 + nn(4); so++, k += 2 + nn(4)) {
        const kn: Record<string, Record<string, unknown>> = {}, ls: Ls[] = nn(3) ? [] : tay(chon([k, k, k - 1, k + 2])), band: Record<string, number> = {};
        for (const s of KN) {
          if (k < 0 && !nn(5)) { band[s] = 6; continue; }
          const v = nn(12);
          if (v === 0) kn[s] = { ...VANG, vang: k }; else if (v === 1) kn[s] = { sit_status: 'sat' }; else if (v === 2) kn[s] = { tuan: k + chon([-1, 1, 3]) }; else if (v === 3) kn[s] = { required: 0 };
          else if (v === 4) { kn[s] = { tuan: Math.max(k, 0) + 1, vang: k, absence_move_count: 1 }; ls.push(['absence_move', Math.max(k, 0) + 1, 'Vắng', true, s]); }
          else if (v === 5) kn[s] = { tuan: null };
        }
        if (!Object.keys(band).length && !nn(4)) {   // vắng cả MT, đang bù tuần khác
          const bu = Math.max(k, 0) + 1 + nn(3); ls.push(['absence_move', bu, 'Vắng', true]);
          for (const s of KN) kn[s] = { tuan: bu, vang: k, absence_move_count: 1 };
        }
        mt.push({ so, goc: nn(9) ? k : null, thi: k, kn, ls, band, ...(nn(12) ? {} : { tt: 'cancelled' }) });
      }
      const h = dungHv({ ten, batDau: -10, mt }), o: OGia[] = []; let t = -9 + nn(4);
      for (let j = 0; j < 1 + nn(4); j++, t += 2 + nn(4)) o.push(nn(4) ? t : { k: t, kyNang: chon([['writing'], ['reading'], ['listening', 'reading']]) });
      if (!nn(12)) o.splice(1, 0, { k: (o[0] as any).k ?? o[0], kyNang: ['speaking'] });   // hai ô cùng tuần, khác kỹ năng
      ds.push(dong(100 + i, h, o));
      for (let j = nn(3); j > 0; j--) thi.push({ ten, k: -nn(9), ...(nn(5) ? { l: 2 + 2 * j, r: nn(2) ? 2 + 2 * j : null } : { l: null, r: null }) });   // mỗi lượt một điểm: hai lượt cùng điểm thì không biết là lượt nào
    }
    const luot = thiCua(...thi), kh = S.tinhSuaLichMt('SLM', ds, luot), hong: string[] = [], trungCu = trungTuan();
    const cn = mot(`SELECT id FROM branches WHERE code = 'SLM'`).id, hoSo = (id: number) => S.docHoSo(cn).find((x) => x.studentId === id);
    for (const h of kh.hv) {   // từng HV một để biết HV nào hỏng
      const truoc = hoSo(h.studentId);
      try { ghi([ds[h.dong - 100]], luot); } catch (e: any) { hong.push(`${h.dong}: ${e.message}`); bang(hoSo(h.studentId), truoc, `dòng ${h.dong} bị từ chối: trả lại hết`); }
    }
    /* Giới hạn đã biết: điểm vừa điền làm lần tính sau ghép khác → lệnh từ chối, trả lại hết. Cứ 150 HV ngẫu nhiên có 0–3 HV (thử 12 hạt, khoảng 0,5 %); dữ liệu thật Monbay, Uông Bí: 0. */
    bang(hong, ['128: Kiểm cuối: ghi xong vẫn chưa hết chỗ cần sửa ở dòng 128.'], `${kh.hv.length} HV`);
    bang(trungTuan().filter((x) => !trungCu.includes(x)), [], 'hai MT cùng tuần do lệnh gây ra');
    const dung = new Set(kh.hv.flatMap((h: any) => h.doi.filter((x: any) => x.xep || x.kyNang).map((x: any) => x.attemptId)));
    bang(hang(`SELECT a.id, p.week_start luot, (SELECT MAX(q.week_start) FROM attempt_skills k JOIN report_periods q ON q.id = k.planned_period_id WHERE k.attempt_id = a.id AND k.required = 1 AND k.sit_status != 'cancelled') kn
        FROM assessment_attempts a LEFT JOIN report_periods p ON p.id = a.planned_period_id WHERE a.kind = 'mock'`).filter((x) => dung.has(x.id) && x.kn && x.luot !== x.kn), [], 'tuần của lượt = tuần muộn nhất của kỹ năng còn thi');
    bang(ghi(ds.filter((d) => d.dong !== 128), luot).daSua, 0, 'chạy lại');
  }));

  /* ---------------------------------------------------------------- Việc 4: lệnh, chạy bằng tiến trình con trên bản chép tạm */
  check('SLM-28 · lệnh: từ chối thì thoát 1, DB y nguyên; xem trước ra duyet.json + Excel mười trang, DB y nguyên; --lam ghi; chạy lại = 0', () => {
    /* Dữ liệu ghi thẳng (không cuộn lại) để tiến trình con đọc được: ca cuối của tệp, DB của tệp bỏ khi xong. */
    dungHv({ ten: TEN, mt: [{ so: 1, goc: -2 }, { so: 2, goc: 3 }, { so: 3, goc: 9 }] });
    dungHv({ ten: 'Lê Thị Vờ', mt: [{ so: 1, goc: -5, ls: tay(-5) }] });
    const { thuMuc, tep } = chepDbKiem('slm');
    const ma = (k: number) => weekInfo(w(k)).code, tepO = (ten: string) => path.join(thuMuc, ten);
    fs.writeFileSync(tepO('dshs.xlsx'), tepDshs([
      { ten: TEN, sinh: soExcel('2009-03-25'), lop: 'SL FT 901', mt: [ma(-1), ma(4)] },
      { ten: 'Lê Thị Vờ', sinh: soExcel('2009-03-25'), lop: 'SL FT 901', mt: [ma(-3)] }], 'THÁNG 122026'));
    fs.writeFileSync(tepO('thi.csv'), tepThi([{ ten: TEN, lop: 'SL FT 901', l: 6, r: 6, luc: `${w(-1)}T10:00:00Z` }]));
    const ra = tepO('ra'); fs.mkdirSync(ra);
    const soi = () => { const c = new Database(tep); try { return JSON.stringify(bangCo.map((b) => c.prepare(`SELECT * FROM "${b}"`).all())); } finally { c.close(); } };
    const chay = (env: Record<string, string>, ...a: string[]) => {
      const { TURSO_DATABASE_URL: _u, TURSO_AUTH_TOKEN: _t, PISA_DB: _d, ...sach } = process.env;
      const r = cp.spawnSync(process.execPath, [fileURLToPath(new URL('../ops/runSuaLichMt.js', import.meta.url)), ...a], { env: { ...sach, ...env } as any, encoding: 'utf8', timeout: 60_000 });
      return { ma: r.status, chu: r.stdout + r.stderr };
    };
    const DB = { PISA_DB: tep }, nguon = ['SLM', tepO('dshs.xlsx'), tepO('thi.csv')], du = [...nguon, '--trang', 'THÁNG 122026', '--ra', ra];
    const goc = soi();
    fs.writeFileSync(tepO('hong.json'), '{"hv":[{"studentId":1');
    fs.writeFileSync(tepO('la.json'), '{"hv":[{"dong":11}]}');
    const khong = tepO('khong-co.sqlite'), repo = path.dirname(fileURLToPath(import.meta.url));
    for (const [ten, r, chu] of [
      ['Turso', chay({ ...DB, TURSO_DATABASE_URL: 'libsql://x.invalid' }, ...du), /TURSO_DATABASE_URL/],
      ['thiếu PISA_DB', chay({}, ...du), /PISA_DB/],
      ['bản chép không có', chay({ PISA_DB: khong }, ...du), /không có tệp/i],
      ['thiếu --ra', chay(DB, ...nguon, '--trang', 'THÁNG 122026'), /Cách gõ/],
      ['thư mục không có', chay(DB, ...nguon, '--trang', 'THÁNG 122026', '--ra', tepO('khong-co')), /không có thư mục/i],
      ['--ra trong repo', chay(DB, ...nguon, '--trang', 'THÁNG 122026', '--ra', repo), /trong repo/],
      ['không có DSHS', chay(DB, 'SLM', tepO('x.xlsx'), tepO('thi.csv'), '--trang', 'THÁNG 122026', '--ra', ra), /không có tệp/i],
      ['không có trang', chay(DB, ...nguon, '--trang', 'THÁNG 12026', '--ra', ra), /THÁNG 122026/],
      ['tệp duyệt hỏng', chay(DB, ...du, '--lam', tepO('hong.json')), /tệp duyệt/i],
      ['tệp duyệt lạ', chay(DB, ...du, '--lam', tepO('la.json')), /tệp duyệt/i],
    ] as const) assert(r.ma === 1 && chu.test(r.chu) && /Chưa làm gì cả/.test(r.chu), `${ten}: ${r.ma} ${r.chu}`);
    bang([soi() === goc, fs.existsSync(khong), fs.readdirSync(ra)], [true, false, []], 'từ chối: DB y nguyên, không tạo tệp');

    const x = chay(DB, ...du);
    assert(x.ma === 0, `xem trước: ${x.chu}`);
    assert(!x.chu.includes(TEN) && x.chu.includes('Mới xem trước'), `màn hình không in tên HV: ${x.chu}`);
    bang([soi() === goc, fs.readdirSync(ra).sort()], [true, ['duyet.json', 'sua-lich-mt.xlsx']], 'xem trước: DB y nguyên, hai tệp');
    const wb = XLSX.read(fs.readFileSync(path.join(ra, 'sua-lich-mt.xlsx')));
    bang(wb.SheetNames, ['Đổi lịch', 'Để yên (dời tay)', 'Thêm MT', 'Huỷ MT', 'Tuần bắt đầu', 'Cần bạn xem', 'DSHS chưa ghi lịch', 'Điền điểm L R', 'Không điền điểm', 'MT đã xoá trên web'], 'mười trang');
    const trang = (ten: string) => XLSX.utils.sheet_to_json<string[]>(wb.Sheets[ten], { header: 1, defval: '' }).slice(1);
    bang(trang('Đổi lịch').map((r) => r.slice(0, 8)), [[11, TEN, 'SL FT 901', 'MT1', ma(-2), ma(-1), ma(-2), ma(-1)], [11, TEN, 'SL FT 901', 'MT2', ma(3), ma(4), ma(3), ma(4)]], 'trang Đổi lịch');
    bang(trang('Huỷ MT'), [[11, TEN, 'SL FT 901', 'MT3', ma(9), 'DSHS không ghi']], 'trang Huỷ MT');
    bang(trang('Để yên (dời tay)').map((r) => r.slice(0, 8)), [[12, 'Lê Thị Vờ', 'SL FT 901', 'MT1', ma(-5), ma(-3), ma(-5), 'chưa']], 'trang Để yên');
    bang(trang('Điền điểm L R').map((r) => r.slice(3)), [['MT1', ma(-1), 6, 6, '']], 'trang Điền điểm');

    /* Bản duyệt chỉ dùng được với đúng trang, đúng hai tệp nguồn, đúng tuần, đúng chi nhánh đã xem. */
    const tepDuyet = path.join(ra, 'duyet.json'), ban = JSON.parse(fs.readFileSync(tepDuyet, 'utf8')), lam = ['--trang', 'THÁNG 122026', '--ra', ra, '--lam'];
    const luu = (ten: string, o: object) => { fs.writeFileSync(tepO(ten), JSON.stringify(o)); return tepO(ten); };
    const { nguon: _n, ...cu } = ban;
    const wb2 = XLSX.read(fs.readFileSync(tepO('dshs.xlsx'))); wb2.SheetNames.push('THÁNG 112026'); wb2.Sheets['THÁNG 112026'] = wb2.Sheets['THÁNG 122026'];
    fs.writeFileSync(tepO('hai-trang.xlsx'), XLSX.write(wb2, { type: 'buffer', bookType: 'xlsx' }));
    const raHai = tepO('ra-hai'); fs.mkdirSync(raHai);
    const haiTrang = ['SLM', tepO('hai-trang.xlsx'), tepO('thi.csv')], xemHai = chay(DB, ...haiTrang, '--trang', 'THÁNG 122026', '--ra', raHai);
    assert(xemHai.ma === 0, xemHai.chu);
    fs.writeFileSync(tepO('thi2.csv'), fs.readFileSync(tepO('thi.csv'), 'utf8') + '\n');
    for (const [ten, r, chu] of [
      ['đổi trang', chay(DB, ...haiTrang, '--trang', 'THÁNG 112026', '--ra', raHai, '--lam', path.join(raHai, 'duyet.json')), /trang DSHS \(THÁNG 122026 → THÁNG 112026\)/],
      ['đổi tệp DSHS', chay(DB, ...haiTrang, ...lam, tepDuyet), /tệp DSHS/],
      ['đổi tệp lượt thi', chay(DB, 'SLM', tepO('dshs.xlsx'), tepO('thi2.csv'), ...lam, tepDuyet), /tệp lượt thi/],
      ['khác tuần', chay(DB, ...du, '--lam', luu('tuan.json', { ...ban, homNay: w(-1) })), /tuần/],
      ['khác chi nhánh', chay(DB, ...du, '--lam', luu('cn.json', { ...ban, nguon: { ...ban.nguon, ma: 'MB' } })), /chi nhánh \(MB → SLM\)/],
      ['tệp duyệt cũ', chay(DB, ...du, '--lam', luu('cu.json', cu)), /tệp duyệt/i],
    ] as const) assert(r.ma === 1 && chu.test(r.chu) && /xem trước lại/i.test(r.chu) && /Chưa làm gì cả/.test(r.chu), `${ten}: ${r.ma} ${r.chu}`);
    bang(soi() === goc, true, 'bản duyệt không khớp: DB y nguyên');

    /* Chỉ thêm điểm trên web sau khi duyệt → vẫn ghi, giữ điểm GV. */
    const c = new Database(tep); let luotDiem: number;
    try {
      luotDiem = (c.prepare(`SELECT a.id FROM assessment_attempts a JOIN students s ON s.id = a.student_id WHERE s.full_name = ? AND a.attempt_no = 1 AND s.branch_id = (SELECT id FROM branches WHERE code = 'SLM')`).get(TEN) as any).id;
      c.prepare(`INSERT INTO assessment_scores (attempt_id, skill, band, entered_by, entered_at) VALUES (?, 'listening', 7, ?, ?)`).run(luotDiem, P.admin.userId, LUC);
    } finally { c.close(); }
    const g = chay(DB, ...du, '--lam', tepDuyet);
    assert(g.ma === 0 && /Đã sửa 1 HV/.test(g.chu), `ghi: ${g.chu}`);
    assert(/Khác bản duyệt vì vừa có điểm trên web.*dòng 11/.test(g.chu), `báo dòng khác: ${g.chu}`);
    const c2 = new Database(tep); try { bang((c2.prepare(`SELECT band FROM assessment_scores WHERE attempt_id = ? AND skill = 'listening'`).get(luotDiem) as any).band, 7, 'giữ điểm GV'); } finally { c2.close(); }
    const l = chay(DB, ...du);
    assert(l.ma === 0 && /HV cần sửa: 0/.test(l.chu), `chạy lại: ${l.chu}`);
    try { fs.rmSync(thuMuc, { recursive: true, force: true }); } catch { /* Windows còn giữ tệp — run.ts dọn z2- sau 1 giờ */ }
  });
}
