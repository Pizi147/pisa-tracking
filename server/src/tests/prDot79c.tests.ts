/** PHÉP KIỂM ĐỢT 79c — sửa lỗi bấm thử: dán Excel, chuyển người, bàn giao, lịch sử. Mỗi ca cuộn lại; tên trong ca là tên giả. */
import { moDomGia } from './domGia.ts';

export async function runPrDot79cTests(t: any) {
  const { check, checkAsync, assert, conn, P, TODAY, classId } = t;
  console.log('\nĐợt 79c · sửa lỗi bấm thử: dán Excel, chuyển người, bàn giao, lịch sử');
  const D: any = await import('../../../shared/domain/danBang.ts');
  const { xoaNho }: any = await import('../platform/nguCanhRequest.ts');
  const json = (x: unknown) => JSON.stringify(x);
  const bang = (co: unknown, can: unknown, ten = '') => assert(json(co) === json(can), `${ten}: có ${json(co)}, cần ${json(can)}`);
  const FT = classId('MB FT 101');

  // ---------------------------------------------------------------- 1 · Dán Excel: ô Họ và tên gộp hai cột
  const o = (...d: string[][]) => d.map((r) => r.join('\t')).join('\r\n') + '\r\n';
  const bc = (luoi: string) => ({ homNay: TODAY, luoi, cot: luoi === 'them' ? D.cotDanThem(false, true) : D.cotDanSua({ lopThuong: false, coMonHoc: true, coTheDoiMon: true, coTheDoiTuan: true, coTheSuaTarget: true, nhapLienHe: true }), tvv: [], mon: null, kyThi: null });
  check('79c-1 · ô Họ và tên gộp hai cột: ghép đủ chữ, vàng để soát; cột sau là số hoặc ngày thì không ghép; hai cột không liền nhau thì không đoán', () => {
    for (const luoi of ['them', 'sua']) {
      const b = bc(luoi), cot = (raw: string[][]) => D.doanCot(raw, true, b).map((c: any) => (c.f ?? '-') + (c.chac ? '' : '?')).join(' ');
      const raw = D.tachBang(o(['Họ và tên', '', 'Target'], ['Người Lạ', 'Thử', '6'], ['Bình', 'Một', '7']));
      bang(cot(raw), 'fullName? fullName? target', luoi);
      const doc = D.docBang(raw, true, ['fullName', 'fullName', 'target'], b);
      bang(doc.map((d: any) => [d[0].v, d[1], d[2].v]), [['Người Lạ Thử', null, '6.0'], ['Bình Một', null, '7.0']], `${luoi}: đọc`);
      bang(D.loiBanDo(['fullName', 'fullName', 'target'], 3, b), null, 'bản đồ cột'); bang(D.loiBanDo(['target', 'target', null], 3, b), 'Hai cột chọn cùng một trường.', 'trường khác vẫn một cột');
      const hv = [{ id: 9, ten: 'Bình Một', dob: null }]; bang(D.khopBang(raw, true, ['fullName', 'fullName', 'target'], b, hv).map((k: any) => k.id), luoi === 'them' ? ['moi', 9] : [null, 9], `${luoi}: ghép theo tên đủ`);
      bang(cot(D.tachBang(o(['Họ và tên', '', 'Target'], ['An Thử', '05/03/2010', '6']))), 'fullName? dob? target', `${luoi}: cột sau là ngày`);
      bang(D.doanCot(D.tachBang(o(['Người Lạ', 'Thử', '6'])), false, b, { truoc: ['fullName', 'fullName', 'target'] }).map((c: any) => c.f), ['fullName', 'fullName', 'target'], `${luoi}: nhớ lần dán trước`);
    }
  });
  await checkAsync('79c-2 · bảng dán: tự chọn Họ và tên cho cột liền sau thì ghép, cột đầu giữ nguyên; cột cách xa thì chỉ một cột', async () => {
    const intake: any = await import('../classes/intake.ts'), l = conn.prepare('SELECT id, code, programme_code, branch_id, start_date, route FROM classes WHERE id = ?').get(FT) as any;
    const g = await moDomGia(`export { IntakePanel } from './modules/students/IntakePanel.tsx';`, { nhanh: 50, api: (_m: string, u: string, b: any) => {
      xoaNho();
      if (u === '/ref/classes') return [{ ...l, scoring_mode: 'ielts_band' }];
      if (u === '/intake/preview') return JSON.parse(json(intake.xemTruocNhap(P.admin, b)));
      if (u === '/intake/parse') return JSON.parse(json(intake.parsePaste(b.text, { classId: b.classId, coTieuDe: b.coTieuDe, cot: b.cot })));
      return null;
    } });
    await g.ve('IntakePanel', { defaultClass: { id: FT, code: l.code }, onClose: () => {}, onDone: () => {} }); await g.yen(30);
    const chu = o(['Người Lạ', 'Thử', '6'], ['Bình', 'Một', '7']);
    await g.phat(g.go1('textarea'), 'paste', { clipboardData: { getData: (k: string) => (k === 'text/html' ? '' : chu) } }); await g.yen(60);
    const cot = () => [1, 2, 3].map((j) => g.go1(`select[aria-label="Cột ${j}: dán vào"]`).value), chon = async (j: number, f: string) => { await g.go(g.go1(`select[aria-label="Cột ${j}: dán vào"]`), f); await g.yen(30); };
    await chon(3, 'target'); await chon(1, 'fullName'); await chon(2, 'fullName'); bang(cot(), ['fullName', 'fullName', 'target'], 'chọn cột liền sau');
    assert(g.chu().includes('Người Lạ Thử'), g.chu().slice(0, 600));
    await chon(2, ''); await chon(3, 'fullName'); bang(cot(), ['', '', 'fullName'], 'cột cách xa'); await chon(3, 'target'); await chon(1, 'fullName'); await chon(2, 'fullName');
    await g.bam(/Dán \d+ cột cho/); await g.yen(60);
    bang(g.doc.body.querySelectorAll('input').filter((x: any) => /^Họ và tên dòng/.test(x.getAttribute('aria-label') ?? '')).map((x: any) => x.value), ['Người Lạ Thử', 'Bình Một'], 'lưới');
    await g.het();
  });
}
