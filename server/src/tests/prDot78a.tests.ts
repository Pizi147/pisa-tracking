/**
 * PHÉP KIỂM ĐỢT 78a (N589, `docs/superpowers/specs/2026-12-31-dot-78-quy-uoc/ke-hoach.md`): nền của bộ quy ước chung — hàm hiện chữ ở `shared/domain`
 * và thành phần dùng chung ở `web/src/ui`. Chỗ gọi ở từng màn do 78b, 78c, 78d và lệnh `kiem-quy-uoc` lo.
 */
import fs from 'node:fs';
import path from 'node:path';
import { moDomGia } from './domGia.ts';

export async function runPrDot78aTests(t: { check: (ten: string, fn: () => void) => void; checkAsync: (ten: string, fn: () => Promise<void>) => Promise<void>; assert: (ok: unknown, chu: string) => void }) {
  const { check, checkAsync, assert } = t;
  const d: any = await import('../../../shared/domain/index.ts');
  const bang = (a: unknown, b: unknown, chu: string) => assert(JSON.stringify(a) === JSON.stringify(b), `${chu}: ${JSON.stringify(a)}, cần ${JSON.stringify(b)}`);
  const goc = (function tim(p: string): string { return fs.existsSync(path.join(p, 'web', 'src', 'index.css')) ? p : tim(path.dirname(p)); })(process.cwd());
  const doc = (f: string) => fs.readFileSync(path.join(goc, f), 'utf8');
  console.log('\nĐỢT 78a: bộ quy ước chung (N589)');

  check('78a-1 · phần trăm có khoảng cách không ngắt dòng, tỉ số viết liền, không có số thì "–"', () => {
    bang([d.chuPhanTram(66.6), d.chuPhanTram(0), d.chuPhanTram(100)], ['67\u00a0%', '0\u00a0%', '100\u00a0%'], 'phần trăm');
    bang([d.chuPhanTram(null), d.chuPhanTram(undefined), d.chuPhanTram(NaN)], ['–', '–', '–'], 'không có số');
    bang([d.tiSo(4, 7), d.rateText(12, 18, 'PA')], ['4/7', '12/18 PA (67\u00a0%)'], 'tỉ số');
    bang(d.chuDiem(61.4, true), '61\u00a0%', 'điểm lớp thường');
  });
  check('78a-2 · ô chưa có số là "–" ở mọi hàm hiện chữ; điểm 0 vẫn là số; tệp Excel giữ "—"', () => {
    bang([d.fmtBand(null), d.fmtBand(''), d.ngay(null), d.fmtDateGioVn(null), d.tuanLich(null), d.tuanKhoa(0, 8), d.chuMiniKn(null, 6)], Array(7).fill('–'), 'ô trống');
    bang([d.fmtBand(0), d.ngayTep(null)], ['0.0', '—'], 'điểm 0, tệp');
  });
  check('78a-3 · ngày luôn có năm, tháng "01/2027"', () => {
    bang([d.ngay('2026-12-28', '2026-12-31'), d.nhanThang('2027-01')], ['28/12/26', '01/2027'], 'thời gian');
  });
  check('78a-4 · chữ trạng thái: việc, Case chưa chốt, PA; nhãn SOS; màu bậc', () => {
    bang(d.CHU_VIEC, { chuaXong: 'Chưa xong', quaHan: 'Quá hạn', lamMuon: 'Làm muộn' }, 'việc');
    bang([d.CHU_CASE_MO, d.CHU_PA_CHAY], ['Đang mở', 'Đang chạy'], 'Case, PA');
    bang([d.chuNhanSos(3), d.chuNhanSos(2, true)], ['S3', 'S2 tạm'], 'nhãn SOS');
    bang(['RP 1.1', 'Report 2', 'WL1', 'Đình chỉ học tạm thời', 'Meeting CX/GĐCN'].map(d.mauBac), ['rp', 'rp', 'wl', 'wl', ''], 'màu bậc');
  });

  check('78a-8 · N590: màu điểm lớp thường theo ngưỡng của lớp, so trên tỉ lệ chưa làm tròn; đúng bản cấu hình', () => {
    const m = d.mucDiemThuong;
    bang([0.499, 0.5, 0.696, 0.699, 0.7, 0, 1].map((x) => m(x, 0.7)), ['late', 'soon', 'soon', 'soon', 'ok', 'late', 'ok'], 'mép 49,9 · 50 · 69,6 · 69,9 · 70');
    bang(d.chuPhanTram(69.6), '70\u00a0%', '69,6 % hiện tròn lên mà vẫn vàng');
    bang([m(0.7, 0.8), m(0.65, 0.65), m(0.7, null)], ['soon', 'ok', 'ok'], '"Đạt từ" riêng của lớp');
    bang([m(null, 0.7), m(undefined, 0.7), m(NaN, 0.7), m(0.9, 0), m(0.1, 0)], [null, null, null, null, null], 'chưa có điểm, hay lớp chỉ ghi điểm (ngưỡng 0) thì không màu');
    const gocNg = { ...d.NGUONG_THUONG_GOC };
    d.datNguonBand(null, () => [{ id: 0, tu: '', v: gocNg }, { id: 1, tu: '2027-01-10T00:00:00.000Z', v: { ...gocNg, hocLai: 40 } }]);
    try { bang([m(0.45, 0.7, '2027-01-05T08:00:00.000Z'), m(0.45, 0.7, '2027-01-12T08:00:00.000Z')], ['late', 'soon'], 'lượt cũ giữ bản cũ'); }
    finally { d.datNguonBand(null, null); }   /* tệp này đăng ký CUỐI run.ts: sau đó không phép nào cần nguồn của máy chủ */
  });
  check('78a-9 · N590: tiến độ việc — đủ xanh, qua hạn chưa đủ đỏ, còn hạn thường, không có gì để làm thì thường', () => {
    bang([d.mucTienDo(7, 7, false), d.mucTienDo(7, 7, true), d.mucTienDo(4, 7, true), d.mucTienDo(4, 7, false), d.mucTienDo(0, 0, true)], ['ok', 'ok', 'late', null, null], 'mức');
  });

  await checkAsync('78a-5 · thành phần: S3 S2 S1 số ngoài nhãn, kỹ năng là ô riêng, Case "Đang mở", RP vàng / WL đỏ', async () => {
    const g = await moDomGia(`
      import { DemMuc, CaseMo, NhanS, OTrong, BadgeMo } from './ui/Nhan.tsx';
      import { ChipSos } from './ui/ChipSos.tsx';
      import { TyLe, SoTiLe } from './ui/TyLe.tsx';
      import { ODiem } from './ui/ODiem.tsx';
      import { BacVp, BadgeDuKien } from './ui/BadgeDuKien.tsx';
      export const Trang = () => <div>
        <p id="dem"><DemMuc dem={{ 1: 4, 2: 0, 3: 1 }} /></p>
        <p id="sos"><ChipSos muc={3} kyNang={['L', 'R']} tinh /></p>
        <p id="tam"><NhanS muc={2} tam /></p>
        <p id="mo"><CaseMo /></p>
        <p id="bac"><BacVp nhan="RP 1.1" /><BacVp nhan="WL1" /><BadgeDuKien nhan="RP 2.1" /></p>
        <p id="trong"><OTrong /></p><p id="so"><BadgeMo so={12} /></p>
        <p id="tl"><TyLe n={4} N={7} nhan="HV" /></p><p id="tlm"><SoTiLe pt={36} ti="18/50" muc="late" /></p><p id="ti"><SoTiLe ti="7/7 lớp" muc="ok" /></p>
        <p id="od"><ODiem kieu="gon" so="55" kq="duoi" muc="soon" /><ODiem kieu="gon" so="6.5" kq="duoi" /></p>
      </div>;`, { api: async () => ({}) });
    await g.ve('Trang');
    const thay = (id: string) => (function chu(n: any): string { return n.nodeType === 3 ? n.data : n.getAttribute('class')?.includes('sr-only') ? '' : n.childNodes.map(chu).join(''); })(g.go1(`[id="${id}"]`));
    bang([thay('dem'), thay('sos'), thay('tam'), thay('mo'), thay('trong'), thay('so')], ['S31S14', 'S3LR', 'S2 tạm', 'Đang mở', '–', '12'], 'chữ');
    bang([...g.go1('[id="bac"]')!.children].map((x: any) => (x.getAttribute('class') ?? '').trim().split(/\s+/).slice(0, 2).join(' ')), ['chip-bac rp', 'chip-bac wl', 'cv-nhan cv-nhan-dk'], 'lớp bậc');
    assert(g.go1('[id="sos"]')!.querySelectorAll('.cv-kn').length === 2, 'mỗi kỹ năng một ô');
    bang([thay('tl'), thay('tlm'), thay('ti')], ['57\u00a0%·4/7HV', '36\u00a0%·18/50', '7/7 lớp'], 'phần trăm · tỉ số');
    const lop = (id: string) => g.go1(`[id="${id}"]`)!.children[0].getAttribute('class') ?? '';
    assert(!/text-(ok|soon|late)/.test(lop('tl')) && /text-late/.test(lop('tlm')) && /text-ok/.test(lop('ti')), 'màu chỉ khi nơi gọi truyền mức');
    const od = [...g.go1('[id="od"]')!.querySelectorAll('.whitespace-nowrap')].map((x: any) => /text-soon/.test(x.getAttribute('class')) ? 'soon' : /text-kq-duoi/.test(x.getAttribute('class')) ? 'duoi' : '');
    bang([od, thay('od')], [['soon', 'duoi'], '✗ 55✗ 6.5'], 'ô điểm: lớp thường theo mức, band theo kỳ vọng');
    bang(lop('so').includes('so-dem'), true, 'số cạnh tiêu đề');
    assert(/\.muc-h \.dem, \.so-dem \{[^}]*border-radius: 999px;[^}]*var\(--surface-3\)/.test(doc('web/src/index.css')), 'viên tròn nền nhạt');
  });
  await checkAsync('78a-6 · "Xem thêm n": mở tại chỗ, hết dòng thì "Thu gọn", bấm nữa về như đầu', async () => {
    const g = await moDomGia(`
      import { XemThem, useXemThem } from './ui/PhanTrang.tsx';
      export const Trang = () => { const xt = useXemThem(33, 'k'); return <div><span id="n">{xt.cat(Array(33).fill(0)).length}</span><XemThem {...xt} donVi="HV" /></div>; };`, { api: async () => ({}) });
    await g.ve('Trang');
    const nut = () => g.go1('button')!;
    bang([g.go1('[id="n"]')!.textContent, nut().textContent, nut().getAttribute('aria-label'), nut().getAttribute('aria-expanded')], ['20', 'Xem thêm 13', 'Xem thêm 13 HV', 'false'], 'đầu');
    await g.bam('Xem thêm 13 HV');
    bang([g.go1('[id="n"]')!.textContent, nut().textContent, nut().getAttribute('aria-expanded')], ['33', 'Thu gọn', 'true'], 'mở');
    await g.bam('Thu gọn');
    bang([g.go1('[id="n"]')!.textContent, nut().textContent], ['20', 'Xem thêm 13'], 'thu');
  });
  check('78a-10 · N590: máy chủ trả sẵn dải — đổi ra mức; lớp ngưỡng 0 (chỉ ghi điểm) dải luôn "dat" mà không tô', () => {
    bang(['dat', '60_69', '50_59', 'duoi_50'].map((x: any) => d.mucTuDai(x, 0.7)), ['ok', 'soon', 'soon', 'late'], 'bốn dải');
    bang([d.daiCuoiKhoa(0.1, 0), d.mucTuDai(d.daiCuoiKhoa(0.1, 0), 0), d.mucTuDai('dat', null)], ['dat', null, 'ok'], 'ngưỡng 0 không màu; null = ngưỡng chung');
  });
  await checkAsync('78a-11 · Excel Mock Test giữ "—" ở ô thiếu điểm (web "–")', async () => {
    const g = await moDomGia(`
      import { dongMock } from './modules/phanTich/xuatMock.ts';
      const kn = (l) => Object.fromEntries(['listening', 'reading', 'writing', 'speaking'].map((k) => [k, { band: k === 'listening' ? l : null, dat: null }]));
      const r = { ten: 'HV A', lop: 'FT 1', mt: 2, tuan: '2026-12-28', ovr: null, kyVong: 6, kn: kn(5.5), ketQua: 'chua-du', sos: null, sosTam: false, casePa: null, viecTiep: null };
      export const Trang = () => <p id="d">{JSON.stringify(dongMock(r, '2026-12-31'))}</p>;`, { api: async () => ({}) });
    await g.ve('Trang');
    bang(JSON.parse(g.go1('[id="d"]')!.textContent!).slice(4, 10), ['—', '5.5', '—', '—', '—', '6.0'], 'OVR L R W S Kỳ vọng');
  });
  check('78a-7 · mục đang chọn: công tắc không còn gạch dưới, ô xám, tô đặc', () => {
    const css = doc('web/src/index.css');
    for (const s of [".doan > button[aria-pressed='true']", '.hs-doi > button[aria-pressed=true]', '.hs-yt-loc button[aria-pressed=true]']) {
      const luat = css.slice(css.indexOf(s), css.indexOf('}', css.indexOf(s)));
      assert(css.includes(s) && luat.includes('inset 0 0 0 1px var(--accent)') && luat.includes('font-weight: 600'), `${s}: ${luat}`);
    }
    assert(!/\.xl-the button\[aria-pressed/.test(css), '.xl-the còn tô đặc');
    assert(!/inset_0_-2px_0_var\(--accent\)/.test(doc('web/src/ui/ui.tsx')), 'BoLocDoan v8 còn gạch đáy');
  });
}
