/**
 * PHÉP KIỂM ĐỢT 26 (N410, mockup `thiet-ke/v65/ghi-vang.html`) — ghi vắng bằng dấu "-":
 *  V1 `vangSeRa` nói trước ĐÚNG kết quả ghi thật; máy chủ gắn `vangRa` cho người ghi được, không cho người chỉ xem · `oVang` ô trống ở tuần mới.
 *  V3 Hộp nhập điểm Mock: nút "Vắng → …" thấy ngay trong hộp, ⋯ "Bỏ vắng, về …" ở cả tuần thi bù và đúng tuần về thật.
 *  V2 Ô lớp thường: gõ / xoá ra lệnh gì (`lenhDau`), ô tuần khác, các số "còn trống" khớp nhau; web vẽ theo `oVang`, nút nổi `NutVangNoi`.
 * Mỗi ca dựng trạng thái bằng hàm máy chủ thật trong một giao dịch rồi cuộn lại.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { YThucTestKit } from './yThuc.tests.ts';
import { LUOT_LO_TRINH_CUOI_SQL } from '../students/tamDung.ts';

export async function runDot26VangTests(t: YThucTestKit) {
  const { check, assert, conn, P, classId } = t;
  const d: any = await import('../../../shared/domain/index.ts');
  console.log('\nĐợt 26 · ghi vắng bằng dấu "-" (N410)');

  /* W1 NOV 2026 (02–08/11) là tuần thi; TRONG / BU / QUA = thứ Tư của W, W+1, W+2. */
  const WS = '2026-11-02', W1S = '2026-11-09', W2S = '2026-11-16', W3S = '2026-11-23';
  const TRONG = '2026-11-04', BU = '2026-11-11', QUA = '2026-11-18';

  const docWeb = (f: string) => fs.readFileSync(path.join(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..'), f), 'utf8').replace(/\r\n/g, '\n');

  check('D26-1a · vangSeRa: chưa có tuần → null · lớp đã kết thúc → không dự thi · lớp thường dời mãi · Mock lần 2 huỷ; chữ nút nói trước kết quả', () => {
    const v = (o: object) => d.vangSeRa({ thuong: false, lan: 0, tuanThi: WS, homNay: TRONG, ketThuc: false, ...o });
    const ca: Array<[object, unknown]> = [
      [{ tuanThi: null }, null],
      [{}, { kq: 'doi', tuanMoi: W1S }],
      [{ lan: 1 }, { kq: 'huy', tuanMoi: null }],
      [{ homNay: QUA }, { kq: 'khong-du-thi', tuanMoi: null }],
      [{ ketThuc: true }, { kq: 'khong-du-thi', tuanMoi: null }],
      [{ thuong: true, lan: 3 }, { kq: 'doi', tuanMoi: W1S }],
      [{ thuong: true, homNay: QUA }, { kq: 'khong-du-thi', tuanMoi: null }],
      [{ thuong: true, ketThuc: true }, { kq: 'khong-du-thi', tuanMoi: null }],
    ];
    for (const [vao, ra] of ca) assert(JSON.stringify(v(vao)) === JSON.stringify(ra), `${JSON.stringify(vao)} → ${JSON.stringify(v(vao))}`);
    assert(d.chuNutVang(v({}), TRONG) === 'Vắng → W2 NOV' && d.chuNutVang(v({ lan: 1 }), TRONG) === 'Vắng → huỷ bài'
      && d.chuNutVang(v({ homNay: QUA }), QUA) === 'Vắng → huỷ bài' && d.chuNutVang(null, TRONG) === 'Vắng', 'chữ nút');
  });

  check('D26-1b · oVang: tuần mới = ô trống + "vắng W…", tuần có dấu = "-" + "→ W…"; vắng nối W → W+1 → W+2 xem ở W+1 và W+2', () => {
    const o = (x: object) => JSON.stringify(d.oVang({ noShow: true, khongDuThi: false, movedFromStart: WS, weekStart: W1S, tuanXem: W1S, ...x }));
    assert(o({ noShow: false, movedFromStart: null }) === JSON.stringify({ hienDau: false, duoi: null }), `không vắng ${o({ noShow: false })}`);
    assert(o({ khongDuThi: true, movedFromStart: WS, weekStart: WS }) === JSON.stringify({ hienDau: true, duoi: null }), 'không dự thi');
    assert(o({ tuanXem: WS }) === JSON.stringify({ hienDau: true, duoi: { chieu: 'den', tuan: W1S } }), `xem tuần cũ ${o({ tuanXem: WS })}`);
    assert(o({}) === JSON.stringify({ hienDau: false, duoi: { chieu: 'tu', tuan: WS } }), `xem tuần mới ${o({})}`);
    /* Vắng nối: dòng điểm chỉ giữ dấu của lần cuối (W+1 → W+2). */
    const noi = { movedFromStart: W1S, weekStart: W2S };
    assert(o({ ...noi, tuanXem: W1S }) === JSON.stringify({ hienDau: true, duoi: { chieu: 'den', tuan: W2S } }), 'nối, xem W+1');
    assert(o({ ...noi, tuanXem: W2S }) === JSON.stringify({ hienDau: false, duoi: { chieu: 'tu', tuan: W1S } }), 'nối, xem W+2');
    /* Dời tay về đúng tuần có dấu (lớp thường giữ dấu): "-" nhưng không "→" chính tuần đó. */
    assert(o({ weekStart: WS, tuanXem: WS }) === JSON.stringify({ hienDau: true, duoi: null }), `dời về tuần có dấu ${o({ weekStart: WS, tuanXem: WS })}`);
  });

  check('D26-2a · lenhDau: ô trống ở tuần mới, xoá trống không ra lệnh gỡ; "-" lần đầu / vắng tiếp là ghi; đã dời mà tuần mới chưa tới thì thôi; tuần có dấu xoá "-" là gỡ', () => {
    const l = (o: object) => d.lenhDau({ chu: '', hienDau: false, daDoi: false, chuaToiTuan: false, goLai: true, ...o });
    const ca: Array<[string, object, unknown]> = [
      ['ô chưa vắng, xoá trống', {}, null],
      ['ô chưa vắng, gõ "-"', { chu: '-' }, 'ghi'],
      ['ô chưa vắng, chưa tới tuần: báo trước', { chu: '-', chuaToiTuan: true }, 'ghi'],
      ['tuần mới, xoá trống', { daDoi: true }, null],
      ['tuần mới, gõ "-"', { daDoi: true, chu: '-' }, 'ghi'],
      ['tuần mới chưa tới, gõ "-"', { daDoi: true, chu: '-', chuaToiTuan: true }, 'thoi'],
      ['tuần có dấu, xoá "-"', { daDoi: true, hienDau: true, chuaToiTuan: true }, 'go'],
      ['tuần có dấu, "-" không gõ lại', { daDoi: true, hienDau: true, chu: '-', goLai: false }, 'thoi'],
      ['không dự thi, xoá "-"', { hienDau: true }, 'go'],
      ['gõ số', { daDoi: true, chu: '30' }, null],
    ];
    for (const [ten, vao, ra] of ca) assert(l(vao) === ra, `${ten}: ${l(vao)}`);
  });

  check('D26-2b · web: ô lớp thường vẽ theo oVang, ra lệnh theo lenhDau; nút nổi giữ con trỏ, ngoài thứ tự Tab; lưới và màn một kỹ năng đếm "đã nhập" / ô tuần khác đúng', () => {
    const se = docWeb('web/src/modules/fasttrack/ScoreEntry.tsx'), lt = docWeb('web/src/modules/cham/LuoiThuong.tsx'), mk = docWeb('web/src/modules/cham/MotKyNang.tsx');
    const nut = docWeb('web/src/modules/fasttrack/NutVangNoi.tsx');
    assert(/oVang\(/.test(lt) && /lenhDau\(/.test(se) && !/cell\.dau \?\? cell\.tuanDoiTu/.test(se), 'ô vẽ theo oVang, lệnh theo lenhDau');
    assert(/tabIndex=\{[^}]*-1\}/.test(nut) && /onMouseDown=\{\(e\) => e\.preventDefault\(\)\}/.test(nut) && /chuNutVang\(/.test(nut) && /<NutVangNoi/.test(se), 'nút nổi');
    assert(/oTrongTuanThuong\(/.test(lt), '"Còn trống" của lưới đi qua oTrongTuanThuong');
    assert(/cell\.diem === null && !cell\.dau\)/.test(lt), 'ô của tuần khác tính cả HV vắng đã dời sang tuần thứ ba');
    assert(/daNhap: rs\.filter\(\(r\) => ketQuaCua\(r, k\)\?\.score != null \|\| !!lichCua\(r, k\)\?\.khongDuThi\)/.test(mk), 'lớp thường: chỉ "không dự thi" là xong');
    /* Fast Track giữ nguyên: "-" ở lượt MT là xong ở tuần đó. */
    assert(/daNhap: cs\.filter\(\(c\) => c\.band !== null \|\| !!c\.noShow\)/.test(mk), 'Fast Track không đổi');
  });

  check('D26-2d · web: hàng có ô ghi "→ W3 SEP" / "vắng W2 SEP" thì ô môn khác cùng hàng chừa đúng chỗ dòng đó — các ô nhập đứng thẳng hàng (bảng canh giữa dọc, NH9)', () => {
    const css = docWeb('web/src/index.css');
    assert(/\.luoi-thuong:not\(\[data-pn\] \*\) \.bang > tbody > tr:has\(> td\[data-kieu="diem-ti-le"\] \[data-phu-odiem\]:not\(:empty\)\) > td\[data-kieu="diem-ti-le"\]:not\(:has\(\[data-phu-odiem\]:not\(:empty\)\)\) \{ padding-bottom: \d+px; \}/.test(css), 'luật chừa chỗ dòng phụ');
  });

  check('D26-2e · web: bảng nửa màn, ô vừa lưu (✓ ở lại tới khi tải lại) vẫn mở được ⋯ khi rê / Tab vào ô — chỉ giấu ⋯ lúc không đụng tới ô, để ✓ không bị che', () => {
    const css = docWeb('web/src/index.css');
    assert(/\.luoi-thuong-pn td\[data-luu\]:not\(\[data-luu="da-luu"\]:is\(:hover, :focus-within\)\) \.o-ba \{ visibility: hidden; \}/.test(css), 'ô đã lưu mở được ⋯');
    assert(!/\.luoi-thuong-pn td\[data-luu\] \.o-ba/.test(css), 'không giấu ⋯ vô điều kiện');
  });

  check('D26-2f · web: bảng nửa màn, cột môn chỉ đọc có dòng "vắng W2 SEP" rộng 90 (cột 78 cắt mất chữ cuối); cột không có dòng đó giữ 78', () => {
    assert(/cotSuaDuoc\(k\) \? \(bonMonSua \? 100 : 106\) : cotCoVang\(k\) \? 90 : 78/.test(docWeb('web/src/modules/cham/LuoiThuong.tsx')), 'cột chỉ đọc nới khi có dòng vắng');
    assert(/\.luoi-thuong-pn td\[data-kn\] span:has\(> \[data-phu-odiem\]\) > span:first-child:not\(:has\(input\)\) \{ line-height: 42px; \}/.test(docWeb('web/src/index.css')), 'dòng "vắng" ở ô chỉ đọc ngang hàng ô nhập');
    assert(/\.luoi-thuong:not\(\[data-pn\] \*\) td\[data-kn\] span:has\(> \[data-phu-odiem\]\) > span:first-child:not\(:has\(input\)\) \{ line-height: 36px; \}/.test(docWeb('web/src/index.css')), 'cả hồ sơ lớp và Lịch Test');
  });

  check('D26-3a · web: hộp Mock có nút "Vắng → …" ngay dưới ô, ⋯ không lặp "Vắng"; "Bỏ vắng, về …" ở ⋯ của cả ô tuần cũ và ô thi bù', () => {
    const hop = docWeb('web/src/modules/fasttrack/HopNhapDiemHop.tsx');
    assert(d.chuBoVang('W2 SEP') === 'Bỏ vắng, về W2 SEP' && d.chuBoVang(null) === 'Bỏ vắng', 'chữ Bỏ vắng');
    assert(/<NutVangNoi trongHop/.test(hop), 'nút trong hộp');
    assert(/nhanVang && !nutVang \? \[\{ key: 'vang'/.test(hop), '⋯ không lặp "Vắng" khi hộp có nút');
    assert(/\(vang \|\| thiBu\) && cell\.daChot!\.goDuoc \? \[\{ key: 'bo-vang', nhan: chuBoVang\(/.test(hop), '"Bỏ vắng" ở ⋯ cả tuần thi bù');
    assert((hop.match(/t\('Bỏ vắng'\)/g) ?? []).length === 0, 'không còn nút "Bỏ vắng" thứ hai trong thân hộp');
    /* ⋯ bỏ mục "Vắng" khi hộp có nút → nút phải tới được bằng Tab; nút nổi ở lưới thì ngoài thứ tự Tab (bàn phím gõ "-"). */
    assert(/tabIndex=\{trongHop \? undefined : -1\}/.test(docWeb('web/src/modules/fasttrack/NutVangNoi.tsx')), 'nút trong hộp dùng được bằng bàn phím');
    /* Bấm "Vắng → …" khi đã gõ nhận xét / chọn người chấm: gửi tiếp như gõ "-" rồi Lưu, không mất chữ. */
    const gv = hop.slice(hop.indexOf('const ghiVang ='), hop.indexOf('const boKhongDuThi'));
    assert(/loiNx/.test(gv) && /them = themCua\(false\)/.test(gv) && /\[\{ noShow: true \}, \.\.\.\(Object\.keys\(them\)\.length \? \[them\] : \[\]\)\]/.test(gv), 'nhận xét đi cùng "Vắng"');
    assert((hop.match(/themCua\(/g) ?? []).length === 2 && !/them\.nhanXet =/.test(hop), 'Lưu và Vắng dựng phần ngoài điểm bằng một hàm');
  });

  check('D26-3c · web: ô Mock chưa có điểm trong lưới điểm để TRỐNG ở mọi chỗ (chủ SP 24/12 "Để trống ô Mock") — "–" mờ giống dấu vắng "-"; ô nhập được, ô chỉ xem, ô W tổng', () => {
    const o = docWeb('web/src/modules/fasttrack/HopNhapDiem.tsx'), l = docWeb('web/src/modules/cham/LuoiFT.tsx');
    assert(!/'–'|>–</.test(o), 'ô kỹ năng không vẽ "–"');
    assert(/h\.kieu === 'trong' \? <span className="sr-only">\{t\('Chưa có'\)\}<\/span>/.test(o), 'ô chỉ xem: trống, máy đọc màn hình vẫn nghe "Chưa có"');
    assert(/: <span className="sr-only">\{t\('Chưa có'\)\}<\/span>\}\s*<\/OBang>/.test(l), 'ô W tổng trống');
    assert((l.match(/>–</g) ?? []).length === 1, 'trong lưới chỉ còn "–" của cột Kết quả');
  });

  check('D26-5c · web: đang gõ Lý do trong hộp nhỏ mà bấm ra ngoài — hộp kỹ năng không đóng theo; lưới trong panel hỏi trước khi bỏ chữ', () => {
    const kn = docWeb('web/src/modules/test/keHoach/HopKyNang.tsx'), hop = docWeb('web/src/modules/fasttrack/HopThaoTacMt.tsx');
    assert(/useBamNgoai\(true, \(e\) => \{ if \(thaoTac\?\.t !== 'bao-vang' && /.test(kn), 'hộp kỹ năng đứng yên khi hộp nhỏ mở');
    assert(/useBaoDangSua\(!!neo && thaoTac === 'bao-vang' && !!lyDo\.trim\(\)\)/.test(hop), 'hộp nhỏ báo "còn chữ" cho panel chứa lưới');
    assert(hop.indexOf('useBaoDangSua(!!neo') < hop.indexOf('if (!thaoTac) return null'), 'hook trước mọi `return`');
  });

  check('D26-4d · web: ⋯ lớp thường ghi "Vắng → …" + "Bỏ vắng, về …" (lưới và hồ sơ lượt cùng một hàm), Bỏ vắng có Hoàn tác; hộp "Ghi vắng" nhỏ tại ô; Kết quả không nói "dời sang" chính tuần đang xem; nửa màn đủ cột', () => {
    const luoi = docWeb('web/src/modules/cham/LuoiThuong.tsx'), mot = docWeb('web/src/modules/cham/MotKyNang.tsx');
    const luot = docWeb('web/src/modules/fasttrack/LuotThuongPage.tsx'), hop = docWeb('web/src/modules/fasttrack/HopThaoTacMt.tsx');
    /* ⋯: một hàm dựng mục cho cả hai nơi. */
    const muc = luoi.slice(luoi.indexOf('export function mucThaoTacO('));
    assert(/x === 'bao-vang' && s\?\.vangRa \? chuNutVang\(s\.vangRa, homNay\) : CHU_THAO_TAC\[x\]/.test(muc), 'chữ "Vắng → …"');
    assert(/s\?\.noShow && s\.goDau && !s\.khongDuThi/.test(muc) && /key: 'bo-vang', nhan: chuBoVang\(/.test(muc), '"Bỏ vắng" cho người gỡ được dấu');
    assert(/mucThaoTacO\(/.test(luot) && /luu\.dau\(k, false\)/.test(luot), 'hồ sơ lượt dùng cùng hàm');
    assert(/useMenuOThuong\(row, sheet, onReload, dau\)/.test(luoi) && /useMenuOThuong\(row, sheet, onReload, dau\)/.test(mot), 'lưới và màn một kỹ năng truyền `dau`');
    /* Hoàn tác của "Đã bỏ vắng … về …" gửi cờ trả lại dấu; giữ lịch / khôi phục thì không có nút. */
    assert(/traLai \? \{ noShow: true, hoanTac: true \} : \{ noShow: bat \}/.test(luoi), 'cờ hoanTac');
    assert(/key: `vang:\$\{attemptId\}:\$\{skill\}`, ms: HOAN_TAC_VANG_MS, demLui: true,\s*hanhDong: \{ nhan: t\('Hoàn tác'\), onBam: \(\) => void dau\(skill, true, undefined, true\) \}/.test(luoi), 'nút Hoàn tác của Bỏ vắng');
    /* Hộp nhỏ tại ô, dùng lại đúng đường lưu của hộp cũ; panel vẫn còn cho nơi không có ô neo. */
    assert(/if \(neo && tt === 'bao-vang'\) return \(\s*<HopNeo /.test(hop) && /<KhungPanel /.test(hop), 'HopNeo cho Vắng, KhungPanel cho việc khác');
    assert(/onSubmit=\{\(e\) => \{ e\.preventDefault\(\); void luu\(\); \}\}/.test(hop) && /t\('Ghi vắng'\)/.test(hop), 'nút Ghi vắng = đường lưu cũ');
    for (const [ten, src] of [['lưới', luoi], ['hồ sơ lượt', luot]]) assert(/<HopThaoTacMt[\s\S]{0,400}?neo=\{/.test(src), `${ten}: truyền ô neo`);
    /* Cột Kết quả. */
    assert(/tuan = mondayOfDate\(sheet\.today\)/.test(luoi) && /s\.weekStart === tuan\b/.test(luoi), 'bỏ "dời sang" khi tuần mới là tuần đang xem');
    assert((luoi.match(/<KetQua row=\{row\} sheet=\{sheet\} tuan=\{tuanDangXem \?\? undefined\}/g) ?? []).length === 2, 'lưới truyền tuần đang xem');
    /* Nửa màn: bề rộng cột do lưới đặt, luật chia đều của panel không đè. */
    const css = docWeb('web/src/index.css');
    assert(/luoi-thuong-pn/.test(luoi) && /col:where\(:not\(\.luoi-thuong-pn col\)\) \{ width: auto !important; \}/.test(css), 'lưới nửa màn tự đặt bề rộng');
  });
  check('D26-5a · web: hộp kỹ năng Kế hoạch Test — Vắng mở hộp nhỏ ngay dưới nút vừa bấm, dưới chip tuần có "vắng W…"; hồ sơ Mock đưa cùng kết quả vào hộp', () => {
    const hop = docWeb('web/src/modules/test/keHoach/HopKyNang.tsx'), hs = docWeb('web/src/modules/fasttrack/MockDetailPage.tsx');
    assert(/onClick=\{\(e\) => \{ if \(m\.duoc && !busy\) onMuc\(m\.muc, e\.currentTarget\); \}\}/.test(hop), 'nút đưa chính nó làm ô neo');
    assert(/cauHeQua\(tt, tenMonNgan\(ct, skill\), laThuong, row, homNay\)/.test(docWeb('web/src/modules/fasttrack/HopThaoTacMt.tsx')), 'mockup: "huỷ bài L", không "Listening"');
    assert(/setThaoTac\(\{ t: muc, k, neo: nut \}\)/.test(hop) && /<HopThaoTacMt[\s\S]{0,500}?neo=\{thaoTac\.neo\}/.test(hop), 'chuyền ô neo tới HopThaoTacMt');
    assert(/o\?\.doiTu && !daDoiTuan/.test(hop) && /chuDoiVang\(o\.doiTu, homNay\)/.test(hop), '"vắng W…" dưới chip tuần');
    /* Quyền giữ nguyên: còn thay đổi chưa lưu thì Vắng mờ. */
    assert(/coSua && m\.duoc && \(m\.muc === 'bao-vang'/.test(hop), 'coSua như cũ');
    assert(/vangRa: o\.find\(\(c\) => c\.vangRa\)\?\.vangRa/.test(hs), 'hồ sơ Mock: hộp kỹ năng cũng nói đúng kết quả');
  });

  check('D26-6a · web: hàng lớp thường có "Vắng · n HV", bấm lọc đúng lưới; dải số, tổng và danh sách cùng một loại lớp đang xem', () => {
    const lop = docWeb('web/src/modules/test/keHoach/LopKeHoach.tsx'), luoi = docWeb('web/src/modules/test/keHoach/LuoiKeHoach.tsx'), tab = docWeb('web/src/modules/test/KeHoachTestTab.tsx');
    assert(lop.includes("{lop.vangTuanNay > 0 && (!loc || loc === 'vang') && ("), 'hàng lớp: không chặn theo loại lớp');
    assert(luoi.includes("loc === 'vang' ? (h: HangFT | HangThuong) => !!h.vangTuan"), 'lưới lọc theo cờ của cả hai loại');
    assert(tab.includes("const locSo = so && (loai === 'ft' || so === 'vang') ? so : null;"), 'lọc "vang" có hiệu lực ở lớp thường');
    assert(tab.includes("next.set('loai', k === 'vang' ? loai : 'ft');"), 'bấm số vắng giữ loại lớp đang xem');
    assert(tab.includes("{ k: 'vang', n: lopLoai.reduce((n, l) => n + l.vangTuanNay, 0) }"), 'số ở dải = tổng của danh sách đang xem');
  });
  if (!conn) return;

  const attempts: any = await import('../fasttrack/attempts.ts');
  const absence: any = await import('../fasttrack/absence.ts');
  const regular: any = await import('../normal/regular.ts');
  const ss: any = await import('../fasttrack/skillSchedule.ts');
  const kh: any = await import('../keHoach/keHoachTest.ts');
  const week: any = await import('../platform/week.ts');
  const cham: any = await import('../cham/canCham.ts');
  const dcfg: any = await import('../demoConfig.ts');
  const debt: any = await import('../worklist/scoreDebt.ts');
  const vg: any = await import('../keHoach/tinVang.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  const thu = <T>(fn: () => T): T => {
    conn.exec('BEGIN IMMEDIATE');
    try { return fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); }
  };
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const one = (sql: string, ...a: unknown[]) => all(sql, ...a)[0];
  const pid = (w: string) => week.ensurePeriod(w).id as number;
  const W = pid(WS), W1 = pid(W1S), W2 = pid(W2S), W3 = pid(W3S);
  const QL = P.mbManager;
  const FT = classId('MB FT 101'), FOU = classId('MB FOU 12');
  const ky = (aid: number, s: string) => one(
    `SELECT k.*, rp.week_start FROM attempt_skills k LEFT JOIN report_periods rp ON rp.id = k.planned_period_id WHERE k.attempt_id = ? AND k.skill = ?`, aid, s);

  let dem = 0;
  /** Bài Giữa khoá (hoặc Cuối khoá) của một HV mới ở MB FOU 12, bốn môn ở tuần W. */
  const baiThuong = (kind = 'progress') => {
    const tag = `D26-T${++dem}`;
    const now = new Date().toISOString();
    const branch = one('SELECT branch_id b FROM classes WHERE id = ?', FOU).b;
    const sid = Number(conn.prepare(`INSERT INTO students (student_code, full_name, normalized_name, branch_id, status, created_at) VALUES (?,?,?,?, 'active', ?)`)
      .run(`PISA-${tag}`, `Học viên ${tag}`, `hoc vien ${tag.toLowerCase()}`, branch, now).lastInsertRowid);
    conn.prepare(`INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?,?, 'active', '2026-10-05', ?)`).run(sid, FOU, now);
    const cy = Number(conn.prepare(`INSERT INTO learning_cycles (student_id, seq, route, programme_code, started_at, status, created_at) VALUES (?, 1, NULL, 'FOU', '2026-10-05', 'active', ?)`)
      .run(sid, now).lastInsertRowid);
    const aid = Number(conn.prepare(`INSERT INTO assessment_attempts (cycle_id, student_id, attempt_no, kind, class_id, planned_period_id, status, created_at) VALUES (?,?,1,?,?,?, 'planned', ?)`)
      .run(cy, sid, kind, FOU, W, now).lastInsertRowid);
    ss.ensureSkillRows(aid);
    xoaNho();
    return { sid, aid };
  };
  const luotMt = all(
    `SELECT a.id, a.student_id FROM assessment_attempts a JOIN students s ON s.id = a.student_id AND s.status = 'active' AND s.archived_at IS NULL AND ${LUOT_LO_TRINH_CUOI_SQL('a')}
      JOIN enrollments e ON e.student_id = s.id AND e.class_id = a.class_id AND e.status = 'active'
     WHERE a.class_id = ? AND a.kind = 'mock' AND a.status != 'cancelled' AND a.lich_su = 0
       AND a.attempt_no = (SELECT MAX(x.attempt_no) FROM assessment_attempts x WHERE x.cycle_id = a.cycle_id AND x.kind = 'mock')
     ORDER BY a.id LIMIT 1`, FT)[0] as { id: number; student_id: number };
  /** Lượt MT sạch: bốn kỹ năng ở tuần W, chưa điểm, chưa vắng; lượt khác rời các tuần dựng ca. */
  const luotSach = () => {
    const aid = luotMt.id;
    ss.ensureSkillRows(aid);
    for (const b of ['assessment_scores', 'skill_move_requests', 'attempt_skill_skips', 'ket_qua_huy']) conn.prepare(`DELETE FROM ${b} WHERE attempt_id = ?`).run(aid);
    conn.prepare(`UPDATE attempt_skills SET planned_period_id = ?, sit_status = 'scheduled', required = 1, absence_move_count = 0, huy_vang = 0,
      absent_from_no_show = 0, deadline_override = NULL WHERE attempt_id = ?`).run(W, aid);
    conn.prepare(`UPDATE assessment_attempts SET status = 'planned', lich_su = 0, planned_period_id = ?, deadline_override = NULL WHERE id = ?`).run(W, aid);
    conn.prepare('UPDATE attempt_skills SET planned_period_id = NULL WHERE planned_period_id IN (?, ?, ?, ?) AND attempt_id != ?').run(W, W1, W2, W3, aid);
    xoaNho();
    return aid;
  };
  const ketThucLop = (cid: number) => { conn.prepare(`UPDATE classes SET status = 'finished' WHERE id = ?`).run(cid); xoaNho(); };

  const oThuong = (p: any, aid: number, s: string, today: string) => {
    xoaNho();
    return regular.regularSheet(p, FOU, undefined, today).rows.find((r: any) => r.attemptId === aid)?.skillSchedule.find((x: any) => x.skill === s);
  };
  const oMock = (p: any, aid: number, s: string, today: string) => {
    xoaNho();
    return attempts.classScoreSheet(p, FT, ky(aid, s).planned_period_id, today).rows.find((r: any) => r.attemptId === aid)?.cells.find((c: any) => c.skill === s);
  };
  const oKh = (p: any, thuong: boolean, sid: number, s: string, today: string) => {
    xoaNho();
    const h = (thuong ? kh.luoiThuong(p, FOU, today) : kh.luoiFT(p, FT, today)).hang.find((x: any) => x.studentId === sid);
    const aid = thuong ? null : luotMt.id;
    return thuong ? h.dot.progress.kn[s] : (Object.values(h.dot) as any[]).find((x) => x.attemptId === aid)?.kn[s];
  };

  check('D26-1c · lớp thường: `vangRa` của ô (Nhập điểm, Kế hoạch Test) = kết quả ghi thật — lần 1, lần 2 vẫn dời, tuần thi đã qua 2 tuần, lớp đã kết thúc', () => thu(() => {
    const thuc = (b: { sid: number; aid: number }, s: string, today: string) => {
      const truoc = { o: oThuong(QL, b.aid, s, today)?.vangRa, k: oKh(QL, true, b.sid, s, today)?.vangRa };
      const r = regular.reportRegularNoShow(QL, b.aid, s, true, today);
      const that = r.khongDuThi ? { kq: 'khong-du-thi', tuanMoi: null } : { kq: r.moved ? 'doi' : '?', tuanMoi: ky(b.aid, s).week_start };
      assert(JSON.stringify(truoc.o) === JSON.stringify(that) && JSON.stringify(truoc.k) === JSON.stringify(that), `${s} ${today}: nói ${JSON.stringify(truoc)} · thật ${JSON.stringify(that)}`);
      return that.kq + (that.tuanMoi ?? '');
    };
    const b = baiThuong();
    assert(thuc(b, 'listening', TRONG) === `doi${W1S}`, 'lần 1');
    assert(thuc(b, 'listening', BU) === `doi${W2S}`, 'lần 2 vẫn dời');
    assert(thuc(b, 'reading', QUA) === 'khong-du-thi', 'tuần thi đã qua 2 tuần');
    const c = baiThuong();
    ketThucLop(FOU);
    const n = oThuong(QL, c.aid, 'listening', TRONG)?.vangRa;
    const r = regular.reportRegularNoShow(QL, c.aid, 'listening', true, TRONG);
    assert(r.khongDuThi === true && n?.kq === 'khong-du-thi', `lớp đã kết thúc: ${JSON.stringify(n)}`);
  }));

  check('D26-1d · Mock: `vangRa` (Nhập điểm, Kế hoạch Test) = kết quả ghi thật — lần 1 dời, lần 2 huỷ và bài thật sự huỷ, MT cũ, lớp đã kết thúc; "Vắng" của Kế hoạch Test (baoVang) cùng luật', () => thu(() => {
    const thuc = (aid: number, s: string, today: string, bao = false) => {
      const truoc = { o: oMock(QL, aid, s, today)?.vangRa, k: oKh(QL, false, luotMt.student_id, s, today)?.vangRa };
      if (bao) absence.baoVang(QL, aid, s, null, today); else attempts.saveScore(QL, aid, s, { noShow: true }, today);
      const k = ky(aid, s);
      const sc = one('SELECT no_show_cu FROM assessment_scores WHERE attempt_id = ? AND skill = ?', aid, s);
      const that = sc.no_show_cu ? { kq: 'khong-du-thi', tuanMoi: null } : k.sit_status === 'cancelled' ? { kq: 'huy', tuanMoi: null } : { kq: 'doi', tuanMoi: k.week_start };
      assert(JSON.stringify(truoc.o) === JSON.stringify(that) && JSON.stringify(truoc.k) === JSON.stringify(that), `${s} ${today}: nói ${JSON.stringify(truoc)} · thật ${JSON.stringify(that)}`);
      return that.kq + (that.tuanMoi ?? '');
    };
    const a = luotSach();
    assert(thuc(a, 'listening', TRONG) === `doi${W1S}`, 'lần 1');
    assert(d.chuNutVang(oMock(QL, a, 'listening', BU).vangRa, BU) === 'Vắng → huỷ bài', 'nút lần 2');
    assert(thuc(a, 'listening', BU) === 'huy' && ky(a, 'listening').huy_vang === 1, 'lần 2 huỷ thật');
    assert(thuc(a, 'reading', TRONG, true) === `doi${W1S}` && thuc(a, 'reading', BU, true) === 'huy', 'nút Vắng ở Kế hoạch Test');
    assert(thuc(a, 'speaking', QUA) === 'khong-du-thi', 'MT cũ');
    const b = luotSach();
    ketThucLop(FT);
    const n = oMock(QL, b, 'listening', TRONG)?.vangRa;
    attempts.saveScore(QL, b, 'listening', { noShow: true }, TRONG);
    assert(n?.kq === 'khong-du-thi' && one(`SELECT no_show_cu c FROM assessment_scores WHERE attempt_id = ? AND skill = 'listening'`, b).c === 1, `lớp đã kết thúc: ${JSON.stringify(n)}`);
  }));

  check('D26-1e · người chỉ xem, ô đã có điểm, ô đã huỷ / đã ghi vắng ở chính tuần này: không có `vangRa` (không gửi khoá rỗng)', () => thu(() => {
    const a = luotSach();   // dọn lịch các tuần dựng ca trước, rồi mới dựng bài lớp thường
    const b = baiThuong();
    let xem = 0, nhap = 0;
    for (const p of [QL, P.normalSubjectTeacher, P.normalCoreTeacher]) {
      for (const s of ['listening', 'reading', 'writing', 'speaking']) {
        const o = oThuong(p, b.aid, s, TRONG);
        assert('vangRa' in o === o.canEdit, `lớp thường ${s}: canEdit ${o.canEdit} · vangRa ${JSON.stringify(o.vangRa)}`);
        if (o.canEdit) nhap++; else xem++;
      }
    }
    for (const p of [QL, P.lrTeacher, P.sTeacher]) {
      xoaNho();
      for (const c of attempts.classScoreSheet(p, FT, W, TRONG).rows.find((r: any) => r.attemptId === a).cells) {
        assert('vangRa' in c === c.canEdit, `Mock ${c.skill}: canEdit ${c.canEdit} · vangRa ${JSON.stringify(c.vangRa)}`);
        if (c.canEdit) nhap++; else xem++;
      }
    }
    assert(xem > 0 && nhap > 0, `phép kiểm không nhạy: chỉ xem ${xem}, nhập được ${nhap}`);
    /* Kế hoạch Test: GV bộ môn xem được lưới, không ghi vắng được ở đó. */
    assert(!('vangRa' in oKh(P.subjectTeacher, false, luotMt.student_id, 'listening', TRONG)), 'GV bộ môn ở Kế hoạch Test');
    regular.saveRegularScore(QL, b.aid, 'listening', { score: 30, total: 40 }, TRONG);
    assert(!('vangRa' in oThuong(QL, b.aid, 'listening', TRONG)) && !('vangRa' in oKh(QL, true, b.sid, 'listening', TRONG)), 'đã có điểm');
    regular.reportRegularNoShow(QL, b.aid, 'reading', true, QUA);
    assert(!('vangRa' in oThuong(QL, b.aid, 'reading', QUA)), 'đã ghi không dự thi ở chính tuần này');
    regular.reportRegularNoShow(QL, b.aid, 'writing', true, TRONG);
    assert(!('vangRa' in oThuong(QL, b.aid, 'writing', TRONG)), 'dời sang tuần chưa tới: gõ "-" là vô hại, không hứa dời tiếp');
    assert(oThuong(QL, b.aid, 'writing', BU).vangRa?.tuanMoi === W2S, 'tới tuần mới thì vắng tiếp được');
    absence.huyDiemKn(QL, a, 'listening', true, null, TRONG);
    assert(!('vangRa' in oMock(QL, a, 'listening', TRONG)) && !('vangRa' in oKh(QL, false, luotMt.student_id, 'listening', TRONG)), 'đã huỷ');
  }));

  check('D26-2c · vắng W, dời W+1: tuần mới là ô trống (xoá trống không gỡ vắng, tuần môn và dòng điểm đứng yên), xem W+2 là ô của tuần khác; Lịch Test = Còn trống = Chỉ ô còn trống = bài chờ chấm', () => thu(() => {
    luotSach();   // dọn lịch các tuần dựng ca
    const b = baiThuong();
    regular.reportRegularNoShow(QL, b.aid, 'listening', true, TRONG);
    for (const s of ['reading', 'writing', 'speaking']) regular.saveRegularScore(QL, b.aid, s, { score: 30, total: 40 }, TRONG);
    /* `regularSheet` lấy tiến độ môn theo ngày của máy, không theo `today` truyền vào. */
    const toi = (today: string) => { dcfg.setConfig('demo_date', today); xoaNho(); };
    const o = (tuanXem: string, today: string) => {
      toi(today);
      const s = oThuong(QL, b.aid, 'listening', today);
      return { s, v: d.oVang({ noShow: s.noShow, khongDuThi: s.khongDuThi, movedFromStart: s.movedFromStart, weekStart: s.weekStart, tuanXem }) };
    };
    const lenh = (tuanXem: string, today: string, chu: string) => {
      const { s, v } = o(tuanXem, today);
      return d.lenhDau({ chu, hienDau: v.hienDau, daDoi: s.noShow && !s.khongDuThi, chuaToiTuan: s.progress === 'upcoming', goLai: true });
    };
    const dong = () => JSON.stringify([ky(b.aid, 'listening').week_start, one(`SELECT no_show_period_id, raw_score FROM assessment_scores WHERE attempt_id = ? AND skill = 'listening'`, b.aid)]);
    const truoc = dong();
    assert(!o(W1S, BU).v.hienDau && lenh(W1S, BU, '') === null && lenh(W1S, BU, '-') === 'ghi', `tuần mới ${JSON.stringify([o(W1S, BU), lenh(W1S, BU, ''), lenh(W1S, BU, '-')])}`);
    assert(o(WS, BU).v.hienDau && lenh(WS, BU, '') === 'go', 'tuần cũ');
    assert(!o(W2S, BU).v.hienDau && o(W2S, BU).s.weekStart === W1S, 'xem tuần thứ ba: ô của tuần khác');
    assert(dong() === truoc && ky(b.aid, 'listening').week_start === W1S, 'không lệnh thì không đổi gì');

    /* Bốn chỗ đếm cùng một số ở mỗi tuần. */
    const so = (tuan: string, tuanId: number, today: string) => {
      toi(today);
      const lich = (cham.lichTest(QL, tuanId, null, today, { classId: FOU }).lop as any[]).filter((x) => x.classId === FOU).reduce((n, x) => n + x.conBai, 0);
      xoaNho();
      const rows = regular.regularSheet(QL, FOU, undefined, today).rows as any[];
      const cua = (r: any) => r.skillSchedule.filter((s: any) => d.oTrongTuanThuong(s, r.result.skills.find((x: any) => x.skill === s.skill)?.score ?? null, tuan)).length;
      const luoi = rows.reduce((n, r) => n + cua(r), 0);
      const h = rows.find((r) => r.attemptId === b.aid);
      const no = debt.scoreDebtCells(QL, today, null, [FOU]).filter((c: any) => c.attemptId === b.aid).length;
      return { lich, luoi, oHv: cua(h), hang: d.hangThuongConTrong(h), no };
    };
    const w1 = so(W1S, W1, BU);
    assert(w1.lich === 1 && w1.luoi === 1 && w1.oHv === 1 && w1.hang === true && w1.no === 1, `tuần mới ${JSON.stringify(w1)}`);
    assert(so(WS, W, BU).lich === 0 && so(WS, W, BU).luoi === 0, `tuần cũ ${JSON.stringify(so(WS, W, BU))}`);
    regular.reportRegularNoShow(QL, b.aid, 'listening', true, BU);   // vắng tiếp: W+1 hết ô trống, W+2 chưa tới
    const w1b = so(W1S, W1, BU);
    assert(w1b.lich === 0 && w1b.luoi === 0 && w1b.hang === false && w1b.no === 0, `vắng tiếp ${JSON.stringify(w1b)}`);
    const w2 = so(W2S, W2, QUA);
    assert(w2.lich === 1 && w2.luoi === 1 && w2.hang === true && w2.no === 1, `tới W+2 ${JSON.stringify(w2)}`);
    regular.saveRegularScore(QL, b.aid, 'listening', { score: 20, total: 40 }, QUA);
    const xong = so(W2S, W2, QUA);
    assert(xong.lich === 0 && xong.luoi === 0 && xong.hang === false && xong.no === 0, `có điểm ${JSON.stringify(xong)}`);
  }));

  check('D26-3b · Mock: vắng lần 1 rồi "Bỏ vắng, về W1 NOV" ở tuần thi bù về đúng tuần đó; vắng lần 2 nút nói huỷ, ghi xong bài huỷ thật, Bỏ vắng không hứa đổi tuần', () => thu(() => {
    const a = luotSach();
    assert(d.chuNutVang(oMock(QL, a, 'reading', TRONG).vangRa, TRONG) === 'Vắng → W2 NOV', 'lần 1');
    attempts.saveScore(QL, a, 'reading', { noShow: true }, TRONG);
    let o = oMock(QL, a, 'reading', BU);
    assert(o.daChot.goDuoc && o.daChot.doiSang === 'W2 NOV' && d.chuBoVang(o.daChot.tuTuan) === 'Bỏ vắng, về W1 NOV', `ô thi bù ${JSON.stringify(o.daChot)}`);
    attempts.saveScore(QL, a, 'reading', { noShow: false }, BU);
    assert(ky(a, 'reading').planned_period_id === W && ky(a, 'reading').absence_move_count === 0, 'về đúng tuần đã nói');
    attempts.saveScore(QL, a, 'reading', { noShow: true }, TRONG);
    assert(d.chuNutVang(oMock(QL, a, 'reading', BU).vangRa, BU) === 'Vắng → huỷ bài', 'lần 2');
    attempts.saveScore(QL, a, 'reading', { noShow: true }, BU);
    o = oMock(QL, a, 'reading', BU);
    assert(ky(a, 'reading').sit_status === 'cancelled' && !o.vangRa && o.daChot.goDuoc && o.daChot.doiSang === null, `huỷ thật ${JSON.stringify(o.daChot)}`);
  }));

  /* Việc 4: Hoàn tác "Bỏ vắng" — so nguyên trạng lịch + dấu của ô trước khi gỡ. */
  const nguyen = (aid: number, s: string) => JSON.stringify([
    one('SELECT planned_period_id, sit_status, plan_source, plan_source_truoc_vang FROM attempt_skills WHERE attempt_id = ? AND skill = ?', aid, s),
    one('SELECT no_show_period_id, no_show_late, no_show_cu, no_show_settled_at IS NOT NULL chot, raw_score, raw_total FROM assessment_scores WHERE attempt_id = ? AND skill = ?', aid, s)]);
  const soLan = (aid: number, s: string) => one(`SELECT COUNT(CASE WHEN action = 'regular.no_show' THEN 1 END) - COUNT(CASE WHEN action = 'regular.no_show_cleared' THEN 1 END) n
    FROM audit_logs WHERE entity_type = 'assessment_attempt' AND entity_id = ? AND entity_label = ?`, aid, s).n;
  const vang = (p: any, aid: number, s: string, today: string) => regular.saveRegularScore(p, aid, s, { noShow: true }, today);
  const boVang = (p: any, aid: number, s: string, today: string) => regular.saveRegularScore(p, aid, s, { noShow: false }, today);
  const traLai = (p: any, aid: number, s: string, today: string) => regular.saveRegularScore(p, aid, s, { noShow: true, hoanTac: true }, today);
  const loiCua = (fn: () => unknown): string => { try { fn(); return ''; } catch (e: any) { return e.message || 'lỗi'; } };

  check('D26-4a · lớp thường: Bỏ vắng rồi Hoàn tác trả đủ dấu, tuần môn, nguồn lịch, số lần vắng — cả khi tuần cũ đã qua 2 tuần và khi đã vắng nối hai lần', () => thu(() => {
    const b = baiThuong();
    conn.prepare(`UPDATE attempt_skills SET plan_source = 'auto' WHERE attempt_id = ?`).run(b.aid);
    for (const [s, today] of [['listening', BU], ['reading', QUA]] as const) {
      vang(QL, b.aid, s, TRONG);
      const truoc = nguyen(b.aid, s);
      assert(boVang(QL, b.aid, s, today).moved && ky(b.aid, s).week_start === WS && ky(b.aid, s).plan_source === 'auto', `${s}: gỡ về tuần cũ`);
      const r = traLai(QL, b.aid, s, today);
      assert(r.moved && !r.khongDuThi && r.tuanMoi === 'W2 NOV', `${s}: máy chủ trả ${JSON.stringify([r.moved, r.khongDuThi, r.tuanMoi])}`);
      assert(nguyen(b.aid, s) === truoc && soLan(b.aid, s) === 1, `${s}: ${nguyen(b.aid, s)} ≠ ${truoc} · lần ${soLan(b.aid, s)}`);
    }
    vang(QL, b.aid, 'writing', TRONG); vang(QL, b.aid, 'writing', BU);
    const truoc = nguyen(b.aid, 'writing');
    const tin = () => one('SELECT COUNT(*) n FROM notifications WHERE dedup_key = ?', `vang-thuong:${b.aid}:writing:2`).n;
    const tinTruoc = tin();
    boVang(QL, b.aid, 'writing', QUA);
    assert(ky(b.aid, 'writing').week_start === W1S && soLan(b.aid, 'writing') === 1, 'vắng nối: gỡ về tuần trước đó');
    traLai(QL, b.aid, 'writing', QUA);
    assert(nguyen(b.aid, 'writing') === truoc && soLan(b.aid, 'writing') === 2 && tin() === tinTruoc && tinTruoc > 0, `vắng nối: ${nguyen(b.aid, 'writing')} · tin ${tinTruoc} → ${tin()}`);
  }));

  check('D26-4b · Hoàn tác của người khác, hoặc quá giờ: bị từ chối, không đổi gì (không thành một lần vắng mới); GVCN gỡ được thì Hoàn tác được', () => thu(() => {
    const b = baiThuong();
    const tuChoi = (p: any, s: string, ten: string) => {
      const truoc = nguyen(b.aid, s), lan = soLan(b.aid, s), l = loiCua(() => traLai(p, b.aid, s, QUA));
      assert(l === 'Không hoàn tác được nữa.', `${ten}: "${l}"`);
      assert(nguyen(b.aid, s) === truoc && soLan(b.aid, s) === lan, `${ten}: không đổi gì`);
    };
    const bon = ['listening', 'reading', 'writing', 'speaking'];
    const cuaGv = bon.find((s) => oThuong(P.normalSubjectTeacher, b.aid, s, TRONG).canEdit)!;
    const [quaGio, cuaGvcn] = [bon.find((s) => s !== cuaGv)!, bon.find((s) => !oThuong(P.normalCoreTeacher, b.aid, s, TRONG).canEdit) ?? cuaGv];
    vang(QL, b.aid, cuaGv, TRONG); boVang(QL, b.aid, cuaGv, QUA);
    tuChoi(P.normalSubjectTeacher, cuaGv, 'người khác');
    vang(QL, b.aid, quaGio, TRONG); boVang(QL, b.aid, quaGio, QUA);
    conn.prepare(`UPDATE audit_logs SET created_at = ? WHERE action = 'regular.no_show_cleared' AND entity_id = ? AND entity_label = ?`)
      .run(new Date(Date.now() - 20_000).toISOString(), b.aid, quaGio);
    tuChoi(QL, quaGio, 'quá 15 giây');
    const c = baiThuong();
    vang(QL, c.aid, cuaGvcn, TRONG);
    const truoc = nguyen(c.aid, cuaGvcn);
    boVang(P.normalCoreTeacher, c.aid, cuaGvcn, QUA);
    traLai(P.normalCoreTeacher, c.aid, cuaGvcn, QUA);
    assert(nguyen(c.aid, cuaGvcn) === truoc, `GVCN (${cuaGvcn}, không nhập được ô)`);
  }));

  check('D26-4c · tuần mới đã có điểm: Bỏ vắng giữ lịch và điểm; Hoàn tác lúc đó, hoặc khi lịch / điểm đã đổi sau lần gỡ, bị từ chối và không đổi gì', () => thu(() => {
    const b = baiThuong();
    const tuChoi = (s: string, ten: string) => {
      const truoc = nguyen(b.aid, s), lan = soLan(b.aid, s);
      assert(loiCua(() => traLai(QL, b.aid, s, BU)) !== '', `${ten}: phải từ chối`);
      assert(nguyen(b.aid, s) === truoc && soLan(b.aid, s) === lan, `${ten}: không đổi gì`);
    };
    vang(QL, b.aid, 'listening', TRONG);
    conn.prepare(`UPDATE assessment_scores SET raw_score = 30, raw_total = 40 WHERE attempt_id = ? AND skill = 'listening'`).run(b.aid);
    const r = boVang(QL, b.aid, 'listening', BU);
    assert(r.giuLich === true && !r.moved && ky(b.aid, 'listening').week_start === W1S, 'giữ lịch');
    assert(one(`SELECT raw_score d FROM assessment_scores WHERE attempt_id = ? AND skill = 'listening'`, b.aid).d === 30, 'giữ điểm');
    tuChoi('listening', 'đã có điểm');
    vang(QL, b.aid, 'reading', TRONG); boVang(QL, b.aid, 'reading', BU);
    ss.setSkillWeek(QL, b.aid, 'reading', W3, { reason: 'Quản lý dời', force: true, today: BU });
    tuChoi('reading', 'lịch đã đổi');
    vang(QL, b.aid, 'writing', TRONG); boVang(QL, b.aid, 'writing', BU);
    regular.saveRegularScore(QL, b.aid, 'writing', { score: 20, total: 40 }, BU);
    tuChoi('writing', 'vừa có điểm');
  }));

  check('D26-4f · môn đã vắng rồi bị Huỷ điểm: Bỏ vắng → Hoàn tác trả lại "Đã huỷ" — nguyên dòng lịch, dòng điểm, lượt và ô lưới; môn vừa bị huỷ sau lần gỡ thì từ chối', () => thu(() => {
    const b = baiThuong();
    const dong = (sql: string, ...x: any[]) => { const { updated_at, no_show_at, ...con } = one(sql, ...x); return con; };   // hai mốc giờ là của lần ghi, không phải trạng thái
    const het = (s: string) => JSON.stringify([
      dong('SELECT * FROM attempt_skills WHERE attempt_id = ? AND skill = ?', b.aid, s),
      dong('SELECT * FROM assessment_scores WHERE attempt_id = ? AND skill = ?', b.aid, s),
      dong('SELECT * FROM assessment_attempts WHERE id = ?', b.aid), oThuong(QL, b.aid, s, BU)]);
    vang(QL, b.aid, 'listening', TRONG);
    absence.huyDiemKn(QL, b.aid, 'listening', true, null, BU);
    assert(ky(b.aid, 'listening').sit_status === 'cancelled' && ky(b.aid, 'listening').huy_vang === 2 && oThuong(QL, b.aid, 'listening', BU).sitStatus === 'cancelled', 'dựng ca: đã huỷ, dấu "-" còn');
    const truoc = het('listening');
    assert(boVang(QL, b.aid, 'listening', BU).moved && ky(b.aid, 'listening').sit_status === 'scheduled', 'bỏ vắng: môn mở lại');
    assert(!traLai(QL, b.aid, 'listening', BU).moved, 'Đợt 45: môn về "Đã huỷ" thì câu báo không ghi "dời sang …"');
    assert(het('listening') === truoc, `sau Hoàn tác\n${het('listening')}\n≠ trước\n${truoc}`);
    vang(QL, b.aid, 'reading', TRONG); boVang(QL, b.aid, 'reading', BU);
    absence.huyDiemKn(QL, b.aid, 'reading', true, null, BU);
    const huy = het('reading');
    assert(loiCua(() => traLai(QL, b.aid, 'reading', BU)) !== '' && het('reading') === huy, 'môn vừa bị huỷ sau lần gỡ: không mở lại');
  }));

  check('D26-4g · lớp thường, vắng lần nữa ở tuần mới rồi Hoàn tác: dấu của lần vắng trước trở lại (người, giờ, tuần) — ô vẫn "vắng W1 NOV", vẫn "Bỏ vắng, về W1 NOV"; cả khi lần sau là "Không dự thi"', () => thu(() => {
    const b = baiThuong();
    const het = (s: string) => JSON.stringify([
      one('SELECT planned_period_id, sit_status, plan_source, plan_source_truoc_vang FROM attempt_skills WHERE attempt_id = ? AND skill = ?', b.aid, s),
      one('SELECT no_show_period_id, no_show_by, no_show_at, no_show_late, no_show_cu, no_show_settled_at, raw_score FROM assessment_scores WHERE attempt_id = ? AND skill = ?', b.aid, s),
      oThuong(QL, b.aid, s, BU)]);
    for (const [s, lanHai] of [['listening', BU], ['reading', '2026-12-07']] as const) {
      vang(P.admin, b.aid, s, TRONG);
      const mot = het(s);
      const r = vang(QL, b.aid, s, lanHai), hai = het(s);
      assert(!!r.khongDuThi === (s === 'reading') && hai !== mot, `${s}: dựng ca lần hai ${JSON.stringify(r.khongDuThi)}`);
      boVang(QL, b.aid, s, BU);
      assert(het(s) === mot && soLan(b.aid, s) === 1, `${s}: Hoàn tác lần hai\n${het(s)}\n≠\n${mot}`);
    }
    /* ⋯ "Bỏ vắng" lần hai rồi Hoàn tác, và gỡ nốt lần đầu: chuỗi về đúng từng nấc. */
    vang(QL, b.aid, 'listening', BU);
    const hai = nguyen(b.aid, 'listening');
    boVang(QL, b.aid, 'listening', BU); traLai(QL, b.aid, 'listening', BU);
    assert(nguyen(b.aid, 'listening') === hai && soLan(b.aid, 'listening') === 2, `Hoàn tác "Bỏ vắng" khi dấu cũ đã trở lại: ${nguyen(b.aid, 'listening')} ≠ ${hai}`);
    boVang(QL, b.aid, 'listening', BU); boVang(QL, b.aid, 'listening', BU);
    assert(ky(b.aid, 'listening').week_start === WS && one(`SELECT no_show_period_id x FROM assessment_scores WHERE attempt_id = ? AND skill = 'listening'`, b.aid).x === null
      && soLan(b.aid, 'listening') === 0, 'gỡ hết: về tuần đầu, không còn dấu');
  }));

  check('D26-4e · Mock: nhận xét gửi ngay sau "-" được giữ — lần 1 dời, lần 2 huỷ, cả khi mọi kỹ năng đã huỷ; "-" không bị gỡ', () => thu(() => {
    const a = luotSach();
    const nx = (s: string) => one('SELECT comment c, no_show_period_id p FROM assessment_scores WHERE attempt_id = ? AND skill = ?', a, s);
    const ghi = (s: string, today: string, chu: string) => { attempts.saveScore(QL, a, s, { noShow: true }, today); attempts.saveScore(QL, a, s, { nhanXet: chu }, today); };
    const o = ['listening', 'reading', 'writing1', 'speaking'];
    for (const s of o) {
      ghi(s, TRONG, `${s} lần 1`);
      assert(nx(s).c === `${s} lần 1` && nx(s).p === W, `${s} lần 1: ${JSON.stringify(nx(s))}`);
    }
    for (const s of o) {
      ghi(s, BU, `${s} lần 2`);
      assert(nx(s).c === `${s} lần 2` && ky(a, s === 'writing1' ? 'writing' : s).sit_status === 'cancelled', `${s} lần 2: ${JSON.stringify([nx(s), ky(a, s === 'writing1' ? 'writing' : s).sit_status])}`);
    }
  }));

  check('D26-5b · Admin ở Kế hoạch Test: dòng đầu hộp ghi vắng đúng ba câu — dời, vắng lần 2 huỷ, tuần thi đã qua 2 tuần', () => thu(() => {
    const a = luotSach();
    const cau = (today: string) => { const o = oKh(P.admin, false, luotMt.student_id, 'listening', today); return d.cauVangRa('L', o.vangRa, o.tuan, today); };
    assert(cau(TRONG) === 'Dời L sang W2 NOV', cau(TRONG));
    absence.baoVang(P.admin, a, 'listening', null, TRONG);
    assert(oKh(P.admin, false, luotMt.student_id, 'listening', BU).doiTu !== null, 'có `doiTu` để vẽ "vắng W1 NOV"');
    assert(cau(BU) === 'Vắng lần 2: huỷ bài L', cau(BU));
    luotSach();
    assert(cau(QUA) === 'Đã qua 2 tuần: huỷ bài L', cau(QUA));
  }));

  check('D26-6b · Kế hoạch Test lớp thường: số "Vắng" ở hàng lớp = số cờ trong lưới — một môn, hai môn (1 HV), dấu cũ, không dự thi, dời tay về tuần có dấu, dừng học, chuyển lớp; không thêm tin', () => thu(() => {
    const [truocTin, W0] = [one(`SELECT COUNT(*) n FROM notifications WHERE kind = 'vang_lop'`).n, pid('2026-10-26')];
    const dem = (today: string, ten: string, mong: number[]) => {
      dcfg.setConfig('demo_date', today); xoaNho();
      const so = kh.danhSachLop(QL, {}).lop.find((l: any) => l.id === FOU).vangTuanNay as number;
      xoaNho();
      const co = kh.luoiThuong(QL, FOU, today).hang.filter((h: any) => h.vangTuan).map((h: any) => h.studentId as number);
      assert(so === mong.length && JSON.stringify([...co].sort()) === JSON.stringify([...mong].sort()), `${ten}: hàng lớp ${so}, lưới ${JSON.stringify(co)}, phải là ${JSON.stringify(mong)}`);
    };
    const datTuan = (b: { aid: number }, s: string, tuan: number) => conn.prepare('UPDATE attempt_skills SET planned_period_id = ? WHERE attempt_id = ? AND skill = ?').run(tuan, b.aid, s);
    const a = baiThuong(), b = baiThuong('final');
    dem(TRONG, 'chưa ai vắng', []);
    vang(QL, a.aid, 'listening', TRONG);
    dem(TRONG, 'vắng một môn', [a.sid]);
    vang(QL, a.aid, 'reading', TRONG);
    dem(TRONG, 'vắng hai môn là một HV', [a.sid]);
    vang(QL, b.aid, 'writing', TRONG);
    dem(TRONG, 'hai HV', [a.sid, b.sid]);
    datTuan(b, 'writing', W0);
    dem(TRONG, 'dấu muộn hơn tuần môn là dấu cũ', [a.sid]);
    datTuan(b, 'writing', W);
    dem(TRONG, 'dời tay về đúng tuần có dấu', [a.sid]);
    datTuan(b, 'writing', W1);
    conn.prepare(`UPDATE students SET status = 'inactive' WHERE id = ?`).run(b.sid);
    dem(TRONG, 'HV dừng học', [a.sid]);
    conn.prepare(`UPDATE students SET status = 'active' WHERE id = ?`).run(b.sid);
    conn.prepare(`UPDATE enrollments SET status = 'transferred' WHERE student_id = ?`).run(b.sid);
    dem(TRONG, 'HV chuyển lớp', [a.sid]);
    dem(BU, 'sang tuần sau, chưa vắng lại', []);
    vang(QL, a.aid, 'listening', BU);
    dem(BU, 'vắng tiếp ở tuần bù', [a.sid]);
    const c = baiThuong();
    vang(QL, c.aid, 'speaking', QUA);
    dem(QUA, 'không dự thi', []);
    dem(TRONG, 'không dự thi không đếm ở chính tuần thi (chỉ còn môn R của HV đầu)', [a.sid]);
    assert(vg.laVangTuanThuong({ cu: true, tuanDau: WS, tuanMon: W1S }, WS) === false && vg.laVangTuanThuong({ cu: false, tuanDau: WS, tuanMon: null }, WS) === false, 'luật: không dự thi / môn chưa có tuần');
    assert(one(`SELECT COUNT(*) n FROM notifications WHERE kind = 'vang_lop'`).n === truocTin, 'lớp thường không có tin chuông vắng');
  }));
}
