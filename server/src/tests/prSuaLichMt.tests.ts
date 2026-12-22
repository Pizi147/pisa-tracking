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

  check('SLM-1 · đọc mã tuần: gõ lệch chuẩn vẫn ra đúng thứ Hai; tuần không có thật và chữ thường → null', () => {
    bang(docTuan('W1 JNUE 2026'), docTuan('W1 JUN 2026'), 'JNUE');
    bang(docTuan('W1 JUN 2026'), '2026-06-01', 'W1 JUN');
    bang(docTuan('W4 DEC 2026'), '2026-12-21', 'W4 DEC');
    bang(docTuan('W2SEPT 2026'), '2026-09-07', 'W2SEPT');
    bang(docTuan('W3 AUGUST 2026 (chuyển từ W2 AUGUST)'), '2026-08-17', 'lấy mã tuần đầu ô');
    bang(docTuan('W1 FEB  2027'), '2027-02-01', 'hai dấu cách');
    for (const x of ['chờ xếp', '', 'W5 FEB 2027', 'W1 XYZ 2026']) bang(docTuan(x), null, `"${x}"`);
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
  });
}
